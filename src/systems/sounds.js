// sounds.js: every sound effect in the game (design doc, section 11, "Action sounds").
//
// All sounds are made right here with the browser's built-in synthesizer
// (Web Audio), so there are no sound files and nothing copyrighted.
// Later, a recorded sound can replace any of these: load it with
// this.load.audio(...) in BootScene and play it from the matching sfx entry.
//
// How the sound is wired:
//   each sound -> sfx bus ----------------\
//   music (music.js) -> music bus ---------+-> master -> gentle limiter -> speakers
//   a little underwater echo (reverb) ----/
// The sfx and music buses each have an on/off switch (the sound buttons on the
// title and pause screens), saved in the browser.
//
// Loudness (design doc, "Volume and sound buttons"): sounds that happen often
// (swimming, steps, food coming back) are barely there; rarer, important ones
// (food, the turtle's warning, the finale) are a little louder. Every note is
// picked from the music's key (C major pentatonic: C D E G A) so it blends in.

import { SOUND_KEY } from '../config.js';

let ctx = null;
let offline = false;     // true only in tests that render sound to a file
const bus = {};          // the audio wiring, built once
let noiseBuffer = null;  // two seconds of hiss, shared by every noisy sound
const lastPlayed = {};   // to keep a sound from stacking up when it fires a lot

// ---------- settings (the sound buttons) ----------

export const settings = loadSettings();

function loadSettings() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SOUND_KEY) || '{}');
    return { music: saved.music !== false, sfx: saved.sfx !== false };
  } catch (err) {
    return { music: true, sfx: true };
  }
}

function saveSettings() {
  try {
    window.localStorage.setItem(SOUND_KEY, JSON.stringify(settings));
  } catch (err) {
    // The browser won't save: the buttons still work until the page closes.
  }
}

export function setMusicOn(on) {
  settings.music = on;
  saveSettings();
  if (bus.musicSwitch) fadeTo(bus.musicSwitch.gain, on ? 1 : 0, 0.4);
}

export function setSfxOn(on) {
  settings.sfx = on;
  saveSettings();
  if (bus.sfxSwitch) fadeTo(bus.sfxSwitch.gain, on ? 1 : 0, 0.1);
}

// ---------- starting up ----------

// Phaser makes the audio context and unlocks it after the first tap or click
// (browsers, phones especially, allow sound only after one). Every scene calls
// this in create(); only the first call does anything.
export function initSounds(scene) {
  if (ctx) return;
  const c = scene.sound && scene.sound.context;
  if (!c) return; // no Web Audio here (very old browser): the game stays silent
  attachContext(c, false);
  listenForFirstTap();
}

// Build the wiring on an audio context. Tests pass an offline context.
export function attachContext(c, isOffline) {
  ctx = c;
  offline = Boolean(isOffline);
  for (const name of Object.keys(lastPlayed)) delete lastPlayed[name];
  hum.osc = null;

  // Gentle limiter, so many sounds at once never get harsh or loud.
  bus.limiter = ctx.createDynamicsCompressor();
  bus.limiter.threshold.value = -14;
  bus.limiter.knee.value = 12;
  bus.limiter.ratio.value = 4;
  bus.limiter.attack.value = 0.005;
  bus.limiter.release.value = 0.25;
  bus.limiter.connect(ctx.destination);

  bus.master = gain(0.9, bus.limiter);

  // A soft "underwater room" echo, made from a burst of fading hiss.
  bus.reverb = ctx.createConvolver();
  bus.reverb.buffer = makeReverb(2.2);
  bus.reverbReturn = gain(0.55, bus.master);
  bus.reverb.connect(bus.reverbReturn);

  bus.sfxSwitch = gain(settings.sfx ? 1 : 0, bus.master);
  bus.sfx = gain(0.7, bus.sfxSwitch);
  bus.sfxEcho = gain(0.18, bus.reverb); // how much of each sound goes into the echo

  bus.musicSwitch = gain(settings.music ? 1 : 0, bus.master);
  bus.music = gain(1, bus.musicSwitch); // music.js connects here (and sets its own volume)

  noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}

// A backup for Phaser's own unlock: wake the sound on any tap, click or key,
// which also brings it back after an iPhone call or alarm interrupts it.
let wokeAt = -1e9;
function listenForFirstTap() {
  const wake = () => {
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) {
      wokeAt = performance.now();
      ctx.resume().catch(() => {});
    }
  };
  for (const type of ['pointerdown', 'touchend', 'keydown']) {
    document.addEventListener(type, wake, { capture: true, passive: true });
  }
}

export function audioContext() { return ctx; }
export function musicOut() { return bus.music; }
export function echoIn() { return bus.reverb; }

// Can sounds play right now? Also yes during the tap that is waking the
// sound up, so the very first button tap is heard once the sound starts.
export function canPlay() {
  if (!ctx) return false;
  if (offline || ctx.state === 'running') return true;
  return ctx.state === 'suspended' && performance.now() - wokeAt < 300;
}

// ---------- building blocks ----------

function gain(value, to) {
  const g = ctx.createGain();
  g.gain.value = value;
  if (to) g.connect(to);
  return g;
}

function fadeTo(param, value, seconds) {
  if (!ctx) return;
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(value, now + seconds);
}

function makeReverb(seconds) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const fade = Math.pow(1 - i / length, 3);
      d[i] = (Math.random() * 2 - 1) * fade * 0.5;
    }
  }
  return buffer;
}

// Musical note number (60 = middle C) to pitch in Hz.
export function hz(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// The music's key, C major pentatonic, from C5 up. Good-food chimes climb it.
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];

// Where a sound should go: the sfx bus, plus a little into the echo.
function out(node, echo = 1) {
  node.connect(bus.sfx);
  if (echo > 0) {
    const send = gain(echo, bus.sfxEcho);
    node.connect(send);
  }
}

// One tone that slides from one pitch to another, with a quick fade-in and a
// smooth fade-out.
//   opts: type ('sine', 'triangle', 'square', 'sawtooth'), attack, echo,
//         filter (low-pass Hz, softens buzzy tones), vibrato {rate, depth}
function tone(fromHz, toHz, at, seconds, volume, opts = {}) {
  const osc = ctx.createOscillator();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(fromHz, at);
  if (toHz !== fromHz) osc.frequency.exponentialRampToValueAtTime(toHz, at + seconds);
  if (opts.vibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = opts.vibrato.rate;
    const depth = gain(opts.vibrato.depth);
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(at);
    lfo.stop(at + seconds + 0.05);
  }
  const env = envelope(at, seconds, volume, opts.attack || 0.008);
  let head = osc;
  if (opts.filter) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = opts.filter;
    head.connect(f);
    head = f;
  }
  head.connect(env);
  out(env, opts.echo ?? 1);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
  return osc;
}

function envelope(at, seconds, volume, attack) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(volume, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  return env;
}

// A puff of filtered hiss, for splashes, whooshes and clacks.
//   opts: kind ('lowpass', 'bandpass', 'highpass'), from/to (filter Hz, sliding),
//         q, attack, echo
function hiss(at, seconds, volume, opts = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = opts.kind || 'lowpass';
  f.Q.value = opts.q ?? 1;
  const from = opts.from || 1200;
  f.frequency.setValueAtTime(from, at);
  if (opts.to && opts.to !== from) f.frequency.exponentialRampToValueAtTime(opts.to, at + seconds);
  const env = envelope(at, seconds, volume, opts.attack || 0.005);
  src.connect(f).connect(env);
  out(env, opts.echo ?? 1);
  src.start(at, Math.random() * 1.5);
  src.stop(at + seconds + 0.05);
}

// A soft plucked note, like a kalimba or a glass marimba.
function pluck(note, at, volume, ring = 0.9) {
  const f = hz(note);
  tone(f, f, at, ring, volume, { attack: 0.004, echo: 1.6 });
  tone(f * 2, f * 2, at, ring * 0.45, volume * 0.25, { attack: 0.004, echo: 1.6 });
  tone(f * 5.4, f * 5.4, at, 0.08, volume * 0.08, { attack: 0.001, echo: 0 }); // the "tink"
}

// A single bubble: a tiny tone that pops upward.
function bubble(at, volume, low = 500, high = 1100) {
  const f = low + Math.random() * (high - low);
  tone(f, f * 1.9, at, 0.07, volume, { attack: 0.004, echo: 0.6 });
}

// Play a sound, unless sound is off or it just played (some fire very often).
function play(name, gap, fn) {
  if (!canPlay() || !settings.sfx) return;
  const now = ctx.currentTime;
  if (gap && lastPlayed[name] !== undefined && now - lastPlayed[name] < gap) return;
  lastPlayed[name] = now;
  fn(now + 0.005);
}

// ---------- the slingshot's stretchy hum (it lasts while you pull back) ----------

const hum = { osc: null, lfo: null, depth: null, env: null, strong: false };

function startHum() {
  if (!canPlay() || !settings.sfx || hum.osc) return;
  const now = ctx.currentTime;
  hum.osc = ctx.createOscillator();
  hum.osc.type = 'triangle';
  hum.osc.frequency.value = 130;
  hum.lfo = ctx.createOscillator();
  hum.lfo.frequency.value = 5;
  hum.depth = gain(6);
  hum.lfo.connect(hum.depth).connect(hum.osc.frequency);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 900;
  hum.env = gain(0);
  hum.env.gain.setValueAtTime(0, now);
  hum.env.gain.linearRampToValueAtTime(0.02, now + 0.08);
  hum.osc.connect(soft).connect(hum.env);
  out(hum.env, 0.6);
  hum.osc.start(now);
  hum.lfo.start(now);
  hum.strong = false;
}

// power: 0..1, how far back it's pulled. strong: enough to break the sticks.
function updateHum(power, strong) {
  if (!hum.osc) return;
  const now = ctx.currentTime;
  hum.osc.frequency.setTargetAtTime(130 + 230 * power, now, 0.05);
  hum.lfo.frequency.setTargetAtTime(5 + 7 * power, now, 0.05);
  hum.env.gain.setTargetAtTime(0.02 + 0.03 * power, now, 0.05);
  if (strong && !hum.strong) {
    // A tiny chime the moment the aim turns gold.
    pluck(81, now + 0.005, 0.05, 0.5);
    pluck(88, now + 0.06, 0.04, 0.6);
  }
  hum.strong = strong;
}

function stopHum() {
  if (!hum.osc) return;
  const now = ctx.currentTime;
  hum.env.gain.cancelScheduledValues(now);
  hum.env.gain.setValueAtTime(hum.env.gain.value, now);
  hum.env.gain.linearRampToValueAtTime(0, now + 0.06);
  hum.osc.stop(now + 0.1);
  hum.lfo.stop(now + 0.1);
  hum.osc = null;
}

// ---------- good-food chimes climb the scale when eaten close together ----------

let streak = 0;
let lastYum = -10;

// ---------- every sound in the game ----------

export const sfx = {
  // ----- eating -----

  // The big gulp (design doc, section 4): a slurp as the food is sucked in,
  // then a deep "gulp".
  gulp: () => play('gulp', 0.05, (t) => {
    hiss(t, 0.2, 0.12, { kind: 'bandpass', q: 4, from: 350, to: 2200, attack: 0.12, echo: 0.5 });
    tone(260, 70, t + 0.17, 0.22, 0.2);
    tone(700, 300, t + 0.17, 0.05, 0.05);
  }),

  // Right after the gulp of a good food: a bright little chime. Several in a
  // row climb a happy scale. kind: 'water' (worms), 'land' (bugs), 'shiny'.
  // step: which note of the scale to start on, instead of climbing (the level
  // uses it, since there the frenzy chain sound does the climbing).
  yum: (kind = 'water', step) => play('yum', 0.05, (t) => {
    const now = ctx.currentTime;
    streak = now - lastYum < 3 ? Math.min(streak + 1, SCALE.length - 3) : 0;
    lastYum = now;
    if (step !== undefined) streak = Math.min(step, SCALE.length - 3);
    const note = SCALE[streak];
    const at = t + 0.3;
    pluck(note, at, 0.1);
    pluck(note + 12, at + 0.02, 0.03, 0.6);
    if (kind === 'land') pluck(SCALE[streak + 2], at + 0.09, 0.07);
    if (kind === 'shiny') {
      [0, 1, 2].forEach((k) => pluck(SCALE[streak + k] + 12, at + 0.08 + k * 0.07, 0.05, 0.7));
    }
  }),

  // A cherry shrimp: a crisp little crunch, between the gulp and the chime.
  crunch: () => play('crunch', 0.1, (t) => {
    hiss(t + 0.2, 0.035, 0.07, { kind: 'bandpass', q: 6, from: 3200, echo: 0.2 });
    hiss(t + 0.25, 0.03, 0.055, { kind: 'bandpass', q: 6, from: 2600, echo: 0.2 });
  }),

  // A spiny shrimp: a prickly "tsk-tsk" before the "wah-wahh".
  prickle: () => play('prickle', 0.2, (t) => {
    [0, 0.07, 0.12].forEach((at, i) => {
      hiss(t + at, 0.025, 0.06 - i * 0.01, { kind: 'highpass', q: 2, from: 5000, echo: 0.2 });
    });
  }),

  // A hydra: a gentle, fizzy little sting, before the "wah-wahh".
  sting: () => play('sting', 0.2, (t) => {
    [0, 0.028, 0.056, 0.084, 0.112].forEach((at, i) => {
      hiss(t + at, 0.03, 0.05 - i * 0.007, { kind: 'bandpass', q: 9, from: 5200 + i * 260, echo: 0.3 });
    });
    tone(hz(93), hz(88), t, 0.2, 0.018, { type: 'triangle', echo: 0.5, vibrato: { rate: 30, depth: 40 } });
  }),

  // A bottle cap: a hollow plastic "tok", and a smaller one as it rattles.
  clink: () => play('clink', 0.2, (t) => {
    [{ at: 0, v: 1 }, { at: 0.085, v: 0.55 }].forEach(({ at, v }) => {
      tone(hz(86), hz(86) * 0.92, t + at, 0.06, 0.06 * v, { type: 'triangle', echo: 0.4 });
      tone(hz(93), hz(93) * 0.96, t + at, 0.035, 0.025 * v, { type: 'sine', echo: 0.3 });
      hiss(t + at, 0.02, 0.04 * v, { kind: 'bandpass', q: 3, from: 2600, echo: 0.2 });
    });
  }),

  // A trumpet snail: a dull, stony "knock-knock" on its hard shell.
  shellKnock: () => play('shellKnock', 0.2, (t) => {
    [{ at: 0, v: 1 }, { at: 0.09, v: 0.6 }].forEach(({ at, v }) => {
      tone(hz(64), hz(64) * 0.85, t + at, 0.05, 0.07 * v, { type: 'triangle', echo: 0.3 });
      hiss(t + at, 0.025, 0.05 * v, { kind: 'bandpass', q: 2.5, from: 1100, echo: 0.2 });
    });
  }),

  // A shrimp darting away: a tiny, quiet "flick" and a whisk of water.
  shrimpFlick: () => play('shrimpFlick', 0.15, (t) => {
    hiss(t, 0.02, 0.04, { kind: 'bandpass', q: 5, from: 3500, echo: 0.1 });
    hiss(t + 0.01, 0.12, 0.025, { kind: 'bandpass', q: 1.5, from: 1800, to: 700, attack: 0.01, echo: 0.4 });
  }),

  // A bad food, part 1: "ptoo!" as it's spat right back out.
  spit: () => play('spit', 0.05, (t) => {
    tone(420, 240, t, 0.05, 0.06, { type: 'triangle' });
    hiss(t + 0.02, 0.12, 0.07, { kind: 'bandpass', q: 2, from: 2400, to: 1200 });
  }),

  // A bad food, part 2: a droopy "wah-wahh" that slides down, like
  // "oops, that was a mistake". A muted, trombone-like sound.
  sour: () => play('sour', 0.3, (t) => {
    const at = t + 0.14;
    const notes = [
      { from: 233, to: 226, start: 0, len: 0.2 },    // wah
      { from: 220, to: 212, start: 0.22, len: 0.2 }, // wah
      { from: 208, to: 178, start: 0.44, len: 0.62, wobble: true }, // wahhh (sliding down)
    ];
    for (const n of notes) {
      const s = at + n.start;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.from, s);
      osc.frequency.exponentialRampToValueAtTime(n.to, s + n.len);
      if (n.wobble) {
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 6;
        const depth = gain(5);
        lfo.connect(depth).connect(osc.frequency);
        lfo.start(s);
        lfo.stop(s + n.len + 0.05);
      }
      // The "wah": a muffle that opens and closes on each note, like a mute in a horn.
      const wah = ctx.createBiquadFilter();
      wah.type = 'lowpass';
      wah.Q.value = 3;
      wah.frequency.setValueAtTime(300, s);
      wah.frequency.linearRampToValueAtTime(1100, s + n.len * 0.35);
      wah.frequency.linearRampToValueAtTime(380, s + n.len);
      const env = envelope(s, n.len, 0.1, 0.03);
      osc.connect(wah).connect(env);
      out(env, 0.7);
      osc.start(s);
      osc.stop(s + n.len + 0.05);
    }
  }),

  // ----- moving -----

  // A tiny bubble blip now and then while swimming.
  swim: () => play('swim', 0.25, (t) => bubble(t, 0.035)),

  // Let go: a soft two-bubble "blub" as it turns to face you.
  settle: () => play('settle', 0.6, (t) => {
    tone(520, 820, t, 0.09, 0.04, { echo: 0.8 });
    tone(390, 640, t + 0.13, 0.11, 0.035, { echo: 0.8 });
  }),

  // A faint bubble now and then while it sinks.
  sinkBubble: () => play('sinkBubble', 0.6, (t) => bubble(t, 0.02, 700, 1300)),

  // One soft step. ground: 'sand' (the tank floor) or 'dock' (wet little pats).
  step: (ground = 'sand') => play('step', 0.12, (t) => {
    if (ground === 'dock') {
      hiss(t, 0.07, 0.12, { kind: 'bandpass', q: 3, from: 900, to: 500, echo: 0.3 });
    } else {
      hiss(t, 0.06, 0.13, { kind: 'lowpass', from: 450, to: 250, echo: 0.2 });
    }
  }),

  // Jumping out of the water: a small rising "whoop" (the splash plays too).
  whoop: () => play('whoop', 0.2, (t) => tone(330, 700, t, 0.2, 0.04, { type: 'sine', attack: 0.03 })),

  // A splash, in or out of the water: a soft whoosh of water and two bubbles.
  splash: () => play('splash', 0.15, (t) => {
    hiss(t, 0.32, 0.08, { kind: 'bandpass', q: 0.8, from: 1800, to: 500, attack: 0.01 });
    bubble(t + 0.12, 0.03);
    bubble(t + 0.2, 0.025);
  }),

  // Landing on the dock, or flopping back toward the water: a soft, wet "flop".
  flop: () => play('flop', 0.15, (t) => {
    tone(150, 80, t, 0.12, 0.08);
    hiss(t, 0.1, 0.06, { kind: 'lowpass', from: 700, to: 300, echo: 0.4 });
  }),

  // Tap dash: a short swoosh.
  dash: () => play('dash', 0.08, (t) => {
    hiss(t, 0.22, 0.12, { kind: 'bandpass', q: 1.5, from: 600, to: 1800, attack: 0.03 });
  }),

  // The slingshot: a hum while pulling back (with a tiny chime when it turns
  // gold), then a "fwoomp" on release.
  chargeStart: () => startHum(),
  chargeUpdate: (power, strong) => updateHum(power, strong),
  chargeStop: () => stopHum(),
  launch: () => play('launch', 0.1, (t) => {
    tone(90, 200, t, 0.12, 0.12, { attack: 0.01 });
    tone(200, 70, t + 0.12, 0.25, 0.08);
    hiss(t, 0.35, 0.08, { kind: 'bandpass', q: 1.2, from: 400, to: 2500, attack: 0.02 });
    tone(220, 330, t, 0.14, 0.03, { type: 'triangle' }); // the rubber-band "twang"
  }),

  // Not enough power at the sticks: a soft "boing".
  bonk: () => play('bonk', 0.2, (t) => {
    tone(260, 150, t, 0.3, 0.08, { vibrato: { rate: 14, depth: 25 } });
  }),

  // Breaking the sticks: woody clacks and a low thump.
  crash: () => play('crash', 0.5, (t) => {
    tone(110, 40, t, 0.45, 0.22, { echo: 1.2 });
    for (let i = 0; i < 7; i++) {
      const at = t + i * 0.045 + Math.random() * 0.03;
      hiss(at, 0.05, 0.09 - i * 0.008, { kind: 'bandpass', q: 9, from: 900 + Math.random() * 1100, echo: 1 });
    }
  }),

  // ----- growing and the finale -----

  // Growing a step: a rising sparkle.
  grow: () => play('grow', 0.3, (t) => {
    [72, 76, 79, 84, 88].forEach((n, i) => pluck(n, t + i * 0.07, 0.07, 0.7));
  }),

  // Growing into a new size (baby to juvenile, juvenile to adult): a little fanfare.
  growUp: () => play('growUp', 1, (t) => {
    const tune = [[67, 0], [72, 0.12], [76, 0.24], [79, 0.36], [84, 0.56]];
    tune.forEach(([n, at], i) => {
      const last = i === tune.length - 1;
      pluck(n, t + at, last ? 0.11 : 0.08, last ? 1.8 : 0.7);
    });
    pluck(60, t + 0.56, 0.06, 1.8);
    pluck(64, t + 0.56, 0.05, 1.8);
    pluck(67, t + 0.56, 0.05, 1.8);
    bubble(t + 0.2, 0.03);
  }),

  // Enough energy for the finale (and the dress-up check mark): a two-note chime.
  ready: () => play('ready', 0.3, (t) => {
    pluck(79, t, 0.09);
    pluck(84, t + 0.14, 0.1, 1.2);
  }),

  // Finishing the level: a short, happy tune.
  win: () => play('win', 1, (t) => {
    const tune = [[72, 0], [76, 0.14], [79, 0.28], [81, 0.42], [79, 0.6], [84, 0.78]];
    tune.forEach(([n, at], i) => pluck(n, t + at, i === tune.length - 1 ? 0.12 : 0.09, i === tune.length - 1 ? 1.6 : 0.8));
    pluck(60, t + 0.78, 0.06, 1.6);
    pluck(67, t + 0.78, 0.05, 1.6);
  }),

  // ----- turtles and scares -----

  // A turtle's warning: two low, bubbly "uh-oh" notes, before it comes close.
  warn: () => play('warn', 0.5, (t) => {
    tone(300, 270, t, 0.2, 0.1, { type: 'triangle', filter: 900, vibrato: { rate: 18, depth: 8 } });
    tone(240, 196, t + 0.22, 0.3, 0.1, { type: 'triangle', filter: 900, vibrato: { rate: 18, depth: 8 } });
  }),

  // While a turtle chases: one soft paddle stroke. closeness: 0 (far) to 1 (near).
  paddle: (closeness) => play('paddle', 0.3, (t) => {
    const v = 0.012 + 0.05 * Math.max(0, Math.min(1, closeness));
    tone(95, 65, t, 0.2, v, { attack: 0.03, echo: 0.6 });
    hiss(t, 0.15, v * 0.5, { kind: 'lowpass', from: 500, to: 250, attack: 0.03, echo: 0.3 });
  }),

  // A turtle's strike: a short watery whoosh as its neck shoots out...
  lunge: () => play('lunge', 0.15, (t) => {
    hiss(t, 0.1, 0.05, { kind: 'bandpass', q: 2, from: 400, to: 1400, attack: 0.01 });
  }),

  // ...and a hollow "chomp" as its jaws snap shut. Not loud: it's a cartoon turtle.
  snap: () => play('snap', 0.15, (t) => {
    tone(520, 180, t, 0.07, 0.08, { type: 'triangle', filter: 1800, attack: 0.003 });
    tone(140, 90, t, 0.12, 0.05, { attack: 0.003, echo: 0.4 });
    hiss(t, 0.04, 0.04, { kind: 'highpass', from: 2500, to: 1800, attack: 0.002 });
  }),

  // The slingshot hits a turtle anywhere but head-on: a soft, rubbery "bonk"
  // on its shell with a little bubble burst; each hit lands a step lower
  // (G, then E, then C in the music's key), so you can hear it's one closer.
  dashHit: (hits) => play('dashHit', 0.2, (t) => {
    const note = [67, 64, 60][Math.min(Math.max(hits, 1), 3) - 1];
    tone(hz(note), hz(note) * 0.7, t, 0.22, 0.11, { type: 'triangle', filter: 1400, attack: 0.003, echo: 0.6 });
    tone(150, 80, t, 0.16, 0.08, { attack: 0.003, echo: 0.3 });
    hiss(t, 0.06, 0.05, { kind: 'bandpass', q: 3, from: 1400, to: 700, attack: 0.002 });
    for (let i = 0; i < 3; i++) bubble(t + 0.05 + i * 0.04, 0.03);
  }),

  // The third hit: the turtle gives up and paddles off for good, a quick,
  // bubbly run down ("blub-blub-blub") fading away.
  turtleLeave: () => play('turtleLeave', 1, (t) => {
    [76, 72, 69, 67, 64].forEach((n, i) => {
      tone(hz(n), hz(n) * 0.85, t + i * 0.09, 0.12, 0.05 - i * 0.007, { type: 'sine', echo: 1.2 });
    });
    hiss(t, 0.6, 0.035, { kind: 'bandpass', q: 1.2, from: 1800, to: 400, attack: 0.05 });
  }),

  // The scare: a quick squeak, and a whoosh as it darts away.
  startle: () => play('startle', 0.3, (t) => {
    tone(900, 1500, t, 0.09, 0.07);
    hiss(t + 0.04, 0.25, 0.06, { kind: 'bandpass', q: 1.5, from: 700, to: 2200, attack: 0.02 });
  }),

  // Out of hearts: a surprised, worried "uh-oh" (up, then down, shaky).
  worried: () => play('worried', 1, (t) => {
    tone(660, 880, t, 0.16, 0.05, { vibrato: { rate: 14, depth: 30 } });
    tone(587, 440, t + 0.2, 0.4, 0.05, { vibrato: { rate: 10, depth: 35 } });
  }),

  // A little shaky squeak (a power gulp with too little energy).
  wiggle: () => play('wiggle', 0.3, (t) => {
    tone(800, 950, t, 0.3, 0.04, { vibrato: { rate: 22, depth: 40 } });
  }),

  // Hiding in a pot: a hollow "thoonk" going in...
  hideIn: () => play('hideIn', 0.4, (t) => {
    tone(196, 165, t, 0.35, 0.07, { echo: 1.5 });
    hiss(t, 0.3, 0.05, { kind: 'bandpass', q: 14, from: 330, to: 300, echo: 1.5 });
  }),
  // ...and a little pop coming out.
  hideOut: () => play('hideOut', 0.4, (t) => tone(600, 1000, t, 0.07, 0.035)),

  // Hiding plants (design doc, section 9): the leaves rustle when the axolotl
  // tucks in behind them or comes out...
  rustle: () => play('rustle', 0.15, (t) => {
    hiss(t, 0.22, 0.04, { kind: 'bandpass', q: 3, from: 2400, to: 1700, echo: 0.6 });
    hiss(t + 0.09, 0.2, 0.03, { kind: 'bandpass', q: 3, from: 1900, to: 2700, echo: 0.6 });
  }),
  // ...and the power gulp: a long, deep suck that slides down, then a pop.
  powerGulp: () => play('powerGulp', 0.3, (t) => {
    hiss(t, 0.6, 0.13, { kind: 'bandpass', q: 5, from: 2600, to: 260, attack: 0.08, echo: 0.8 });
    tone(340, 90, t, 0.6, 0.12, { attack: 0.05 });
    tone(520, 1100, t + 0.62, 0.07, 0.05);
  }),

  // The bubble trap (design doc, section 9): a soft "pfff" of breath and a
  // round, rising "bloop" as the bubble comes out...
  bubbleBlow: () => play('bubbleBlow', 0.2, (t) => {
    hiss(t, 0.18, 0.05, { kind: 'bandpass', q: 1.5, from: 900, to: 1600, attack: 0.03, echo: 0.4 });
    tone(330, 620, t + 0.08, 0.16, 0.06, { echo: 0.8 });
    bubble(t + 0.2, 0.025, 700, 900);
  }),
  // ...a springy "boing-oing" when it wraps around a food...
  bubbleTrap: () => play('bubbleTrap', 0.2, (t) => {
    tone(520, 780, t, 0.1, 0.06, { echo: 0.8, vibrato: { rate: 18, depth: 25 } });
    tone(780, 1040, t + 0.1, 0.16, 0.045, { echo: 1, vibrato: { rate: 14, depth: 30 } });
  }),
  // ...and a bright little "pip!" when a bubble pops (quieter when the axolotl bursts it eating).
  bubblePop: (quiet = false) => play('bubblePop', 0.08, (t) => {
    const v = quiet ? 0.5 : 1;
    tone(1300, 2100, t, 0.04, 0.05 * v);
    hiss(t, 0.05, 0.04 * v, { kind: 'highpass', q: 1, from: 3000, echo: 0.3 });
  }),

  // A food coming back: a very faint pop.
  respawn: () => play('respawn', 0.2, (t) => tone(900, 1300, t, 0.06, 0.018, { echo: 0.5 })),

  // ----- buttons and the dress-up screen -----

  // Any button: a soft, bubbly tap.
  tap: () => play('tap', 0.05, (t) => tone(480, 820, t, 0.08, 0.06, { echo: 0.6 })),

  // The play button: a bubble that rises.
  start: () => play('start', 0.2, (t) => {
    tone(420, 760, t, 0.09, 0.06);
    tone(560, 1050, t + 0.1, 0.1, 0.06);
  }),

  // Picking an option on the dress-up screen: each one a slightly different bubble note.
  pick: (i = 0) => play('pick', 0.04, (t) => {
    const note = SCALE[Math.abs(i) % 6];
    pluck(note, t, 0.06, 0.5);
    bubble(t, 0.02);
  }),

  // "Surprise me": a little dice rattle and a sparkle.
  dice: () => play('dice', 0.2, (t) => {
    for (let i = 0; i < 5; i++) {
      hiss(t + i * 0.05 + Math.random() * 0.02, 0.03, 0.05, { kind: 'bandpass', q: 6, from: 2500 + Math.random() * 1500, echo: 0.3 });
    }
    pluck(84, t + 0.3, 0.05, 0.6);
    pluck(88, t + 0.36, 0.05, 0.6);
    pluck(91, t + 0.42, 0.05, 0.8);
  }),

  // ----- the feeding frenzy (design doc, section 16, "Feeding frenzy") -----

  // A step of the frenzy chain (2, 3 or 4 good foods in a quick row, of 5): a
  // rising "bwip" that lands on a higher note each step, a bell on that note,
  // and a shimmer that gets brighter as the frenzy gets close. It plays in
  // place of the good-food chime.
  frenzyChain: (step = 2, of = 5) => play('frenzyChain', 0.05, (t) => {
    const at = t + 0.3;
    const notes = [72, 76, 79, 84, 88];               // C5 E5 G5 C6 E6 (in the music's key)
    const k = Math.max(0, Math.min(step - 1, notes.length - 1));
    const n = notes[k];
    const close = (step - 1) / Math.max(1, of - 2);   // 0.33, 0.67, 1 for steps 2, 3, 4
    tone(hz(n - 5), hz(n), at, 0.11, 0.07 + close * 0.03, { type: 'triangle', filter: 3000, echo: 0.5 });
    pluck(n + 12, at + 0.09, 0.06 + close * 0.03, 0.5 + close * 0.3);
    pluck(n + 19, at + 0.12, 0.02 + close * 0.02, 0.4);
    hiss(at + 0.05, 0.15 + close * 0.1, 0.012 + close * 0.012,
      { kind: 'bandpass', q: 3, from: 2500 + close * 1500, to: 5000 + close * 2000, echo: 0.3 });
  }),

  // A frenzy starts, the payoff: a quick run up to the top of the chain, then a
  // big, bright chord that rings, a low "whump" under it, a sparkly shimmer
  // and a fizz of bubbles.
  frenzyStart: () => play('frenzyStart', 0.8, (t) => {
    const at = t + 0.3;
    [88, 91, 96].forEach((n, i) => pluck(n, at + i * 0.05, 0.07, 0.35));
    const hit = at + 0.17;
    tone(110, 220, hit, 0.35, 0.12, { type: 'triangle', filter: 900, echo: 0.6 });
    [84, 88, 91, 96].forEach((n) => pluck(n, hit, 0.075, 1.6));
    pluck(100, hit + 0.02, 0.04, 1.2);
    [96, 100, 103, 108].forEach((n, i) => pluck(n, hit + 0.12 + i * 0.06, 0.03, 0.6));
    hiss(hit, 0.7, 0.03, { kind: 'bandpass', q: 2, from: 2000, to: 7000, attack: 0.02, echo: 0.6 });
    for (let i = 0; i < 6; i++) bubble(hit + 0.05 + i * 0.07, 0.025, 700, 1500);
  }),

  // A frenzy ends: a soft settle back down (not a scold).
  frenzyEnd: () => play('frenzyEnd', 0.8, (t) => {
    [84, 79, 76].forEach((n, i) => pluck(n, t + i * 0.08, 0.04, 0.6));
  }),

  // ----- the sneak streak (design doc, section 16, "Sneaking up on shrimp") -----

  // A streak shrimp from 5 in a row on: a quick sparkly two-note lift that
  // starts a step higher each time (in the music's key).
  sneakBonus: (count = 5) => play('sneakBonus', 0.2, (t) => {
    const i = Math.min(Math.max(count - 5, 0), SCALE.length - 3);
    pluck(SCALE[i] + 12, t + 0.45, 0.05, 0.5);
    pluck(SCALE[i + 2] + 12, t + 0.52, 0.06, 0.8);
  }),

  // Every 5 in a row: a short, bright fanfare with a shimmer on top.
  sneakMilestone: () => play('sneakMilestone', 0.8, (t) => {
    const at = t + 0.4;
    [[72, 0], [76, 0.1], [79, 0.2], [84, 0.3], [88, 0.48]].forEach(([n, d], i, all) => {
      const last = i === all.length - 1;
      pluck(n, at + d, last ? 0.1 : 0.07, last ? 1.6 : 0.6);
    });
    [91, 93, 96].forEach((n, i) => pluck(n, at + 0.55 + i * 0.06, 0.03, 0.6));
    bubble(at + 0.2, 0.03);
  }),

  // The streak ends (a cherry shrimp was startled): a soft, falling "poof". Not a scold.
  sneakBreak: () => play('sneakBreak', 0.5, (t) => {
    tone(hz(79), hz(72), t, 0.25, 0.05, { type: 'triangle', echo: 0.6 });
    hiss(t, 0.18, 0.03, { kind: 'bandpass', q: 1.5, from: 1600, to: 500, echo: 0.4 });
  }),

  // ----- the shore and the bubble helmet (design doc, section 9) -----

  // The pirate chest's lid rattling as the pressure builds: a wooden "tk-tk",
  // quicker and a little higher as it gets close (k: 0 to 1).
  chestRattle: (k = 0) => play('chestRattle', 0.1, (t) => {
    [0, 0.05].forEach((at, i) => {
      tone(hz(62 + Math.round(k * 4)), hz(60), t + at, 0.04, 0.05 - i * 0.015, { type: 'triangle', filter: 1600, echo: 0.3 });
      hiss(t + at, 0.025, 0.035, { kind: 'bandpass', q: 3, from: 1400, echo: 0.2 });
    });
  }),

  // The lid pops open: a hollow "thunk", then a big, deep "bloop" of air rushing out.
  chestOpen: () => play('chestOpen', 0.5, (t) => {
    tone(hz(55), hz(48), t, 0.12, 0.07, { type: 'triangle', filter: 900, echo: 0.6 });
    hiss(t + 0.03, 0.35, 0.06, { kind: 'bandpass', q: 1.2, from: 500, to: 1600, attack: 0.02, echo: 0.8 });
    tone(220, 520, t + 0.1, 0.22, 0.06, { echo: 1.2 });
    bubble(t + 0.3, 0.035, 400, 700);
    bubble(t + 0.42, 0.03);
  }),

  // A bubble pops: a soft "plip" (a deeper "plop" for a big one).
  chestBubblePop: (big = false) => play('chestBubblePop', 0.08, (t) => {
    const f = big ? 380 : 700;
    tone(f, f * 2.6, t, 0.06, big ? 0.05 : 0.035, { attack: 0.003, echo: 0.6 });
    hiss(t, 0.04, 0.02, { kind: 'highpass', from: 3000, echo: 0.2 });
  }),

  // The bubble helmet goes on: a "bloop" that settles, then a sparkly little run up.
  helmetOn: () => play('helmetOn', 0.5, (t) => {
    tone(300, 900, t, 0.18, 0.06, { echo: 1 });
    tone(900, 640, t + 0.16, 0.18, 0.04, { echo: 1 });
    [79, 84, 88, 91].forEach((n, i) => pluck(n, t + 0.22 + i * 0.06, 0.04, 0.6));
  }),

  // A hit while wearing the helmet: a glassy "tink" with a wobble.
  helmetHit: () => play('helmetHit', 0.15, (t) => {
    tone(hz(96), hz(94), t, 0.12, 0.05, { type: 'triangle', echo: 0.6, vibrato: { rate: 16, depth: 30 } });
    hiss(t, 0.05, 0.03, { kind: 'highpass', from: 4000, echo: 0.3 });
  }),

  // The helmet pops: a bright "pop" and a splash of water.
  helmetPop: () => play('helmetPop', 0.5, (t) => {
    tone(600, 1800, t, 0.05, 0.08, { attack: 0.002, echo: 0.6 });
    hiss(t + 0.02, 0.3, 0.07, { kind: 'bandpass', q: 0.9, from: 2000, to: 600, echo: 0.6 });
    bubble(t + 0.12, 0.03);
  }),

  // A tick for each second of the dry countdown (higher for the last three).
  dryTick: (urgent = false) => play('dryTick', 0.3, (t) => {
    tone(hz(urgent ? 88 : 81), hz(urgent ? 88 : 81), t, 0.08, urgent ? 0.05 : 0.03, { type: 'triangle', echo: 0.4 });
  }),

  // Drying out costs a quarter heart: a dry, papery little crackle.
  dryOut: () => play('dryOut', 0.4, (t) => {
    [0, 0.04, 0.09].forEach((at, i) => {
      hiss(t + at, 0.03, 0.05 - i * 0.012, { kind: 'bandpass', q: 4, from: 2600 - i * 300, echo: 0.2 });
    });
    tone(hz(76), hz(72), t + 0.05, 0.25, 0.03, { type: 'triangle', echo: 0.5 });
  }),

  // A red claw crab raises its claws: a quick "click-click".
  crabWarn: () => play('crabWarn', 0.5, (t) => {
    [0, 0.09].forEach((at) => {
      tone(hz(91), hz(84), t + at, 0.03, 0.06, { type: 'square', filter: 3000, echo: 0.3 });
      hiss(t + at, 0.02, 0.04, { kind: 'highpass', from: 3500, echo: 0.1 });
    });
  }),

  // A crab's pinch: a sharp "snip".
  pinch: () => play('pinch', 0.2, (t) => {
    tone(hz(96), hz(84), t, 0.05, 0.07, { type: 'square', filter: 3500, attack: 0.002, echo: 0.3 });
    hiss(t, 0.03, 0.05, { kind: 'highpass', from: 3000, echo: 0.2 });
  }),

  // ----- the happy wiggle (design doc, section 16, "Happy wiggle") -----

  // A rare catch: a bouncy, giggly "bwee-dee-dee" as it wiggles (after the gulp
  // and its chime). superRare: the extra special one, a sparkly run all the way
  // up, a ringing chord and a shimmer on top.
  happyWiggle: (superRare = false) => play('happyWiggle', 0.5, (t) => {
    const at = t + 0.55;
    if (!superRare) {
      [[79, 0], [84, 0.09], [79, 0.18], [86, 0.27]].forEach(([n, d], i) => pluck(n, at + d, i === 3 ? 0.07 : 0.055, 0.5));
      tone(hz(88), hz(91), at + 0.05, 0.3, 0.02, { type: 'triangle', vibrato: { rate: 14, depth: 30 }, echo: 0.8 });
      return;
    }
    [72, 74, 76, 79, 81, 84, 86, 88, 91].forEach((n, i) => pluck(n, at + i * 0.05, 0.05, 0.5));
    const top = at + 0.5;
    [84, 88, 91].forEach((n) => pluck(n, top, 0.06, 1.8));
    pluck(96, top + 0.02, 0.07, 1.8);
    pluck(60, top, 0.05, 1.8);
    [96, 93, 98, 96, 100].forEach((n, i) => pluck(n, top + 0.25 + i * 0.07, 0.025, 0.6));
    tone(hz(91), hz(96), top + 0.05, 0.6, 0.018, { type: 'triangle', vibrato: { rate: 12, depth: 40 }, echo: 1.2 });
    bubble(at + 0.1, 0.03);
    bubble(top + 0.3, 0.03);
  }),

  // ----- collecting (design doc, section 16) -----

  // Something new for the food book, the home tank or a rare morph: a twinkly run up and a bell.
  found: () => play('found', 0.4, (t) => {
    [76, 79, 83, 86, 91].forEach((n, i) => pluck(n, t + i * 0.06, 0.06, 0.6));
    pluck(88, t + 0.36, 0.09, 1.6);
    bubble(t + 0.1, 0.03);
  }),

  // Turning a page of the food book: a soft papery whisk.
  page: () => play('page', 0.12, (t) => {
    hiss(t, 0.14, 0.05, { kind: 'bandpass', q: 1.2, from: 1800, to: 3200, attack: 0.03, echo: 0.2 });
  }),

  // ----- pearl clams (design doc, section 16, "Pearl clams") -----

  // A clam opening (only when it's on screen): a slow, soft creak and a couple of bubbles.
  clamOpen: () => play('clamOpen', 0.4, (t) => {
    tone(hz(55), hz(60), t, 0.5, 0.035, { type: 'triangle', attack: 0.15, filter: 700, echo: 0.6 });
    bubble(t + 0.25, 0.02, 400, 800);
    bubble(t + 0.45, 0.015, 500, 900);
  }),

  // A clam closing slowly on its own: a soft, low "clop".
  clamClose: () => play('clamClose', 0.3, (t) => {
    tone(hz(52), hz(47), t, 0.12, 0.05, { type: 'triangle', echo: 0.4 });
    hiss(t, 0.06, 0.025, { kind: 'lowpass', from: 900, echo: 0.3 });
  }),

  // Startled: it snaps shut with a quick, woody "clack!" and a puff of bubbles. Not a scold.
  clamSnap: () => play('clamSnap', 0.2, (t) => {
    tone(hz(60), hz(50), t, 0.07, 0.09, { type: 'triangle', echo: 0.4 });
    hiss(t, 0.04, 0.08, { kind: 'bandpass', q: 3, from: 1400, echo: 0.3 });
    bubble(t + 0.05, 0.03, 600, 1200);
    bubble(t + 0.1, 0.025, 700, 1300);
  }),

  // A warning: something is rushing in. A tiny shiver.
  clamFlinch: () => play('clamFlinch', 0.5, (t) => {
    tone(hz(67), hz(66), t, 0.15, 0.02, { type: 'triangle', vibrato: { rate: 30, depth: 12 }, echo: 0.3 });
  }),

  // A pearl taken: a shimmering run up on glassy plucks, ending on a bright bell.
  pearl: () => play('pearl', 0.3, (t) => {
    [79, 83, 86, 91, 95].forEach((n, i) => pluck(n, t + i * 0.05, 0.05, 0.7));
    pluck(98, t + 0.3, 0.07, 1.8);
    bubble(t + 0.05, 0.02);
  }),

  // A black pearl: the same shimmer, lower and richer, with a deep bell under it.
  blackPearl: () => play('blackPearl', 0.3, (t) => {
    [67, 71, 74, 79, 83].forEach((n, i) => pluck(n, t + i * 0.06, 0.06, 0.9));
    pluck(86, t + 0.36, 0.08, 2.2);
    pluck(55, t + 0.36, 0.06, 2.2);
  }),

  // Older name for the soft tap (kept so nothing breaks).
  pop: () => sfx.tap(),
};
