// sounds.js: placeholder sound effects made with the browser's built-in
// synthesizer (Web Audio), so no sound files are needed yet.
// Later, real sounds can be loaded with this.load.audio(...) and played instead.

let ctx = null;

// Phaser unlocks audio after the first tap or click; we borrow its audio context.
export function initSounds(scene) {
  if (scene.sound && scene.sound.context) ctx = scene.sound.context;
}

// One short beep that slides from one pitch to another.
function tone(fromHz, toHz, seconds, type = 'sine', volume = 0.15) {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromHz, now);
  osc.frequency.exponentialRampToValueAtTime(toHz, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

// A puff of noise, for splashes and whooshes.
function noise(seconds, volume = 0.12, filterHz = 1200) {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterHz;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
}

export const sfx = {
  gulp: () => tone(520, 180, 0.14),
  sour: () => { tone(180, 120, 0.3, 'square', 0.06); },
  spit: () => noise(0.12, 0.1, 2500),
  dash: () => noise(0.18, 0.08, 900),
  launch: () => { noise(0.3, 0.12, 700); tone(200, 500, 0.25, 'triangle', 0.08); },
  splash: () => noise(0.35, 0.12, 1500),
  bonk: () => tone(140, 90, 0.18, 'triangle', 0.15),
  crash: () => { noise(0.6, 0.2, 600); tone(120, 50, 0.5, 'triangle', 0.15); },
  pop: () => tone(900, 1300, 0.06, 'sine', 0.05),
  grow: () => { tone(400, 800, 0.2); setTimeout(() => tone(600, 1200, 0.25), 150); },
  ready: () => { tone(660, 660, 0.12); setTimeout(() => tone(880, 880, 0.18), 130); },
  // A threat's warning: two low, bubbly "uh-oh" notes, before it comes close.
  warn: () => { tone(300, 260, 0.18, 'triangle', 0.12); setTimeout(() => tone(240, 190, 0.25, 'triangle', 0.12), 200); },
  // The axolotl's startle: a quick squeak.
  startle: () => { tone(900, 1500, 0.08, 'sine', 0.1); noise(0.15, 0.06, 2000); },
  win: () => [523, 659, 784, 1046].forEach((hz, i) => setTimeout(() => tone(hz, hz, 0.25, 'triangle', 0.12), i * 140)),
};
