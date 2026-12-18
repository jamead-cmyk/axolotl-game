// music.js: the game's calm music loop (design doc, section 11, "Music").
//
// Made in code with Web Audio, like the sound effects: no music files,
// nothing copyrighted. It's a slow, warm loop (76 beats a minute) in C:
//   chords  soft electric-piano chords: Fmaj7, Em7, Dm7, Cmaj7, one bar each
//   melody  a gentle kalimba-like tune with a soft echo, from the C pentatonic
//           scale, picked a phrase at a time so it doesn't repeat exactly
//   bass    a soft, round bass (levels only)
//   beat    a light, brushed beat (levels only)
// Everything goes through a soft muffle, as if heard underwater. The muffle
// closes further while the game is paused or the axolotl hides in a pot.
//
// Menus play chords and melody; a level fades in the bass and beat:
//   music.play('menu') or music.play('level').
// Browsers allow sound only after the first tap, so it fades in then.

import { audioContext, musicOut, echoIn, hz, canPlay } from './sounds.js';

const BPM = 76;
const BEAT = 60 / BPM;          // one beat, in seconds
const EIGHTH = BEAT / 2;
const SWING = 0.08 * BEAT;      // off-beats land a touch late, for a relaxed feel
const VOLUME = 0.27;            // the whole music, a little under a third of full volume

// The four chords (note numbers; 60 = middle C), with their bass notes.
const CHORDS = [
  { keys: [53, 57, 60, 64], bass: 41 }, // Fmaj7
  { keys: [52, 55, 59, 62], bass: 40 }, // Em7
  { keys: [50, 53, 57, 60], bass: 38 }, // Dm7
  { keys: [55, 59, 60, 64], bass: 36 }, // Cmaj7
];

// Melody phrases: one bar each, eight eighth-notes; null is a rest.
// Notes are from C pentatonic (C D E G A) so they fit every chord.
const PHRASES = [
  [76, null, 79, null, 81, null, 79, null],
  [null, null, 76, 74, 72, null, null, null],
  [81, null, null, 79, 76, null, 74, null],
  [null, 72, 74, null, 76, null, null, null],
  [79, null, 76, null, null, 74, 72, null],
  [84, null, 81, null, 79, null, null, null],
  [null, null, 79, 81, 79, null, 76, null],
  [74, null, null, null, 72, null, null, null],
  [null, null, null, null, null, null, null, null], // a resting bar
];

const LAYERS = ['keys', 'melody', 'bass', 'beat'];
const MOODS = {
  menu: { keys: 1, melody: 1, bass: 0, beat: 0 },
  level: { keys: 0.85, melody: 0.9, bass: 1, beat: 1 },
};

const state = {
  built: false,
  mood: 'menu',
  step: 0,            // which eighth-note we're on (8 per bar)
  bar: 0,
  nextTime: 0,        // when the next eighth-note starts, in audio-context time
  timer: null,
  playing: false,     // has it started making sound (after the first tap)?
  muffles: new Set(), // reasons the music is muffled right now ('pause', 'hide')
  phrase: PHRASES[0],
};
const node = {};

function build() {
  const ctx = audioContext();
  if (!ctx) return false;
  if (state.built === ctx) return true;
  state.built = ctx; // rebuilt only if the audio context changes (tests)
  noise = null;

  // Fade-in, then the underwater muffle, then the music bus.
  node.volume = ctx.createGain();
  node.volume.gain.value = 0;
  node.muffle = ctx.createBiquadFilter();
  node.muffle.type = 'lowpass';
  node.muffle.frequency.value = 3800;
  node.muffle.Q.value = 0.5;
  node.volume.connect(node.muffle).connect(musicOut());

  // Each layer has its own volume knob, so a level can fade the bass and beat in.
  node.layer = {};
  for (const name of LAYERS) {
    node.layer[name] = ctx.createGain();
    node.layer[name].gain.value = MOODS[state.mood][name];
    node.layer[name].connect(node.volume);
  }

  // The melody's soft echo: a repeat a dotted eighth later, a little duller each time.
  node.delay = ctx.createDelay(2);
  node.delay.delayTime.value = BEAT * 0.75;
  node.feedback = ctx.createGain();
  node.feedback.gain.value = 0.32;
  const dull = ctx.createBiquadFilter();
  dull.type = 'lowpass';
  dull.frequency.value = 1800;
  node.melodyIn = ctx.createGain();
  node.melodyIn.connect(node.layer.melody);
  node.melodyIn.connect(node.delay);
  node.delay.connect(dull).connect(node.feedback).connect(node.delay);
  node.feedback.connect(node.layer.melody);

  // A little of the chords and melody goes into the shared underwater echo.
  node.toEcho = ctx.createGain();
  node.toEcho.gain.value = 0.12;
  node.volume.connect(node.toEcho).connect(echoIn());
  return true;
}

// ---------- the instruments ----------

// One soft electric-piano note.
function keyNote(note, at, length, volume) {
  const ctx = audioContext();
  const f = hz(note);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.015);
  env.gain.exponentialRampToValueAtTime(volume * 0.35, at + 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  env.connect(node.layer.keys);
  const body = ctx.createOscillator();
  body.frequency.value = f;
  body.connect(env);
  // A gentle bell-like shimmer on top, which fades first.
  const bell = ctx.createOscillator();
  bell.frequency.value = f * 2;
  const bellGain = ctx.createGain();
  bellGain.gain.setValueAtTime(0.25, at);
  bellGain.gain.exponentialRampToValueAtTime(0.01, at + 0.5);
  bell.connect(bellGain).connect(env);
  // A slow wobble, like an old electric piano.
  body.detune.value = (Math.random() - 0.5) * 6;
  for (const o of [body, bell]) {
    o.start(at);
    o.stop(at + length + 0.05);
  }
}

// One kalimba-like melody note.
function melodyNote(note, at, volume) {
  const ctx = audioContext();
  const f = hz(note);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
  env.connect(node.melodyIn);
  const a = ctx.createOscillator();
  a.frequency.value = f;
  a.connect(env);
  const tinkGain = ctx.createGain();
  tinkGain.gain.setValueAtTime(0.12, at);
  tinkGain.gain.exponentialRampToValueAtTime(0.001, at + 0.07);
  const tink = ctx.createOscillator();
  tink.frequency.value = f * 5.4;
  tink.connect(tinkGain).connect(env);
  for (const o of [a, tink]) {
    o.start(at);
    o.stop(at + 1.15);
  }
}

function bassNote(note, at, length, volume) {
  const ctx = audioContext();
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.03);
  env.gain.exponentialRampToValueAtTime(volume * 0.5, at + length * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  env.connect(node.layer.bass);
  const o = ctx.createOscillator();
  o.frequency.value = hz(note);
  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = hz(note + 12);
  const g2 = ctx.createGain();
  g2.gain.value = 0.15; // a touch of edge so phone speakers can hear the bass
  o.connect(env);
  o2.connect(g2).connect(env);
  for (const x of [o, o2]) {
    x.start(at);
    x.stop(at + length + 0.05);
  }
}

let noise = null;
function noiseHit(at, length, volume, kind, freq, q = 1) {
  const ctx = audioContext();
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = kind;
  f.frequency.value = freq;
  f.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(f).connect(env).connect(node.layer.beat);
  src.start(at, Math.random() * 0.5);
  src.stop(at + length + 0.05);
}

function kick(at, volume) {
  const ctx = audioContext();
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(120, at);
  o.frequency.exponentialRampToValueAtTime(45, at + 0.18);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
  o.connect(env).connect(node.layer.beat);
  o.start(at);
  o.stop(at + 0.35);
}

// ---------- the beat-by-beat plan ----------

// Is a layer heard (or fading in) right now? Silent layers aren't played.
function heard(name) {
  return node.layer[name].gain.value > 0.01 || MOODS[state.mood][name] > 0;
}

function playStep(step, bar, at) {
  const chord = CHORDS[bar % CHORDS.length];
  const beatInBar = step / 2;
  const offBeat = step % 2 === 1;
  const t = offBeat ? at + SWING : at;

  if (heard('keys')) {
    // The chord on beat 1, rolled gently; a softer touch on the "and" of 3.
    if (step === 0) chord.keys.forEach((n, i) => keyNote(n, t + i * 0.018, BEAT * 3.6, 0.05));
    if (step === 5) chord.keys.slice(1).forEach((n, i) => keyNote(n, t + i * 0.012, BEAT * 1.4, 0.025));
  }

  if (heard('melody')) {
    if (step === 0) state.phrase = pickPhrase(bar);
    const note = state.phrase[step];
    if (note) melodyNote(note, t, 0.06);
  }

  if (heard('bass')) {
    if (step === 0) bassNote(chord.bass, t, BEAT * 1.8, 0.16);
    if (step === 5) bassNote(chord.bass + (bar % 2 ? 7 : 12), t, BEAT * 0.9, 0.1);
  }

  if (heard('beat')) {
    if (beatInBar === 0 || step === 5) kick(t, beatInBar === 0 ? 0.16 : 0.09);
    if (beatInBar === 1 || beatInBar === 3) noiseHit(t, 0.22, 0.045, 'bandpass', 1800, 0.8); // brush
    if (offBeat) noiseHit(t, 0.05, 0.016, 'highpass', 7000);                              // soft hat
  }
}

// A melody phrase for this bar: a tune for 8 bars, then a resting bar now and
// then, so it never feels busy.
function pickPhrase(bar) {
  if (bar % 8 === 7) return PHRASES[PHRASES.length - 1];
  return PHRASES[Math.floor(Math.random() * (PHRASES.length - 1))];
}

function schedule() {
  const ctx = audioContext();
  if (!canPlay() || !build()) return;
  const now = ctx.currentTime;
  if (!state.playing) {
    // The first tap has happened: fade in.
    state.playing = true;
    state.nextTime = now + 0.1;
    state.step = 0;
    node.volume.gain.cancelScheduledValues(now);
    node.volume.gain.setValueAtTime(0, now);
    node.volume.gain.linearRampToValueAtTime(targetVolume(), now + 3);
  }
  // Came back after a long pause (another tab, a locked phone): start on a fresh bar.
  if (state.nextTime < now - 0.05) {
    state.nextTime = now + 0.05;
    state.step = 0;
  }
  while (state.nextTime < now + 0.3) {
    playStep(state.step, state.bar, state.nextTime);
    state.nextTime += EIGHTH;
    state.step += 1;
    if (state.step === 8) {
      state.step = 0;
      state.bar += 1;
    }
  }
}

// The music's volume: quieter while paused, a little quieter while hiding.
function targetVolume() {
  if (state.muffles.has('pause')) return VOLUME * 0.6;
  if (state.muffles.has('hide')) return VOLUME * 0.85;
  return VOLUME;
}

// ---------- what the scenes call ----------

export const music = {
  // Start (or keep) the music, in a mood: 'menu' or 'level'.
  play(mood = 'menu') {
    if (!audioContext()) return;
    build();
    if (mood !== state.mood) {
      state.mood = mood;
      const now = audioContext().currentTime;
      for (const name of LAYERS) {
        const g = node.layer[name].gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(MOODS[mood][name], now + 2.5);
      }
    }
    if (!state.timer) state.timer = setInterval(schedule, 90);
    schedule();
  },

  // Muffle the music (quieter and duller) for a reason, or stop muffling it.
  //   reason: 'pause' (the game is paused) or 'hide' (hiding in a pot)
  muffle(reason, on) {
    if (on) state.muffles.add(reason); else state.muffles.delete(reason);
    if (!state.built) return;
    const now = audioContext().currentTime;
    const paused = state.muffles.has('pause');
    const hidden = state.muffles.has('hide');
    const cutoff = paused ? 650 : hidden ? 1100 : 3800;
    node.muffle.frequency.cancelScheduledValues(now);
    node.muffle.frequency.setValueAtTime(node.muffle.frequency.value, now);
    node.muffle.frequency.exponentialRampToValueAtTime(cutoff, now + 0.6);
    if (state.playing) {
      const g = node.volume.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(targetVolume(), now + 0.6);
    }
  },
};

// For tests that render the music to a file: play n bars into the context's
// timeline from time 0, without waiting for real time to pass.
export function renderBars(mood, bars) {
  build();
  state.mood = mood;
  for (const name of LAYERS) node.layer[name].gain.value = MOODS[mood][name];
  node.volume.gain.value = VOLUME;
  let t = 0.05;
  for (let bar = 0; bar < bars; bar++) {
    for (let step = 0; step < 8; step++) {
      playStep(step, bar, t);
      t += EIGHTH;
    }
  }
}
