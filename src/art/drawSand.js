// drawSand.js: the front of the sand in the painted tank (design doc, section 5,
// "The sand floor"). A strip of light sand is drawn over the bottom of the
// painting, its top edge following the walking line (levels/level1.js
// tankFloorAt), so the small rolling hills show and every painted rock and pot
// sits behind the sand. It's drawn with the canvas in pieces 1024 pixels wide
// (some phones can't hold one picture as wide as the whole tank), and each
// piece carries on from the last, so there are no seams.

import { LEVEL, SAND, SHORE } from '../config.js';
import { tankFloorAt, floorAt } from '../levels/level1.js';

const PIECE_W = 1024;
const HILL = SAND.hills.reduce((sum, [height]) => sum + height, 0);
// The strip starts a little above the highest hilltop and runs to the bottom of the level.
const TOP = Math.floor(SAND.base - HILL - 8);
const DEPTH = 3;   // in front of the painting (1) and the shore's picture (2), behind everything that moves
// Past the painting, the strip carries on over the flat sand at the foot of the shore,
// then fades out where the bank starts to rise, so the tank's sand runs into the shore's.
const FADE_FROM = SHORE.startX + SHORE.flat - 110;
const FADE_TO = SHORE.startX + SHORE.flat + 50;

// A tiny random generator, so the sand looks the same every time.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Soft pastel streaks in the sand, like the painting's (pink, lilac, gold, aqua).
// [color, how far below the surface, how thick, how wavy, how long a wave]
const STREAKS = [
  ['rgba(236, 180, 205, 0.30)', 9, 3, 3, 210],
  ['rgba(196, 180, 236, 0.28)', 17, 4, 4, 330],
  ['rgba(222, 186, 110, 0.32)', 26, 2, 3, 170],
  ['rgba(170, 220, 225, 0.22)', 34, 4, 5, 420],
  ['rgba(236, 180, 205, 0.22)', 45, 3, 4, 260],
  ['rgba(196, 180, 236, 0.22)', 57, 5, 5, 380],
];

function drawPiece(ctx, x0, w, h) {
  const surface = (lx) => Math.max(0, floorAt(x0 + lx) - TOP);
  const sandPath = () => {
    ctx.beginPath();
    ctx.moveTo(-2, h);
    for (let lx = -2; lx <= w + 2; lx += 4) ctx.lineTo(lx, surface(lx));
    ctx.lineTo(w + 2, h);
    ctx.closePath();
  };

  // The sand: light cream at the top, a little warmer and darker at the front glass.
  const fill = ctx.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, '#f7f0e2');
  fill.addColorStop(0.45, '#eee2cb');
  fill.addColorStop(0.8, '#e0cfb4');
  fill.addColorStop(1, '#cdb99d');
  sandPath();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  sandPath();
  ctx.clip();
  // Pastel streaks that follow the hills.
  for (const [color, below, thick, wave, length] of STREAKS) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.beginPath();
    for (let lx = -4; lx <= w + 4; lx += 6) {
      const gx = x0 + lx;
      const y = surface(lx) + below + wave * Math.sin(gx / length + below);
      if (lx === -4) ctx.moveTo(lx, y); else ctx.lineTo(lx, y);
    }
    ctx.stroke();
  }
  // Sand grains and a few gold glints.
  const rand = seeded(1 + Math.round(x0));
  for (let i = 0; i < w * 0.35; i++) {
    const lx = rand() * w;
    const y = surface(lx) + 3 + rand() * (h - surface(lx));
    const gold = rand() < 0.12;
    ctx.fillStyle = gold ? `rgba(214, 170, 70, ${0.45 + rand() * 0.4})` : `rgba(150, 125, 100, ${0.12 + rand() * 0.18})`;
    ctx.fillRect(lx, y, gold ? 2 : 1.5, gold ? 2 : 1.5);
  }
  ctx.restore();

  // The top edge: a soft shadow just under a bright lip, so the hills read clearly.
  const edge = (dy) => {
    ctx.beginPath();
    for (let lx = -2; lx <= w + 2; lx += 4) {
      if (lx === -2) ctx.moveTo(lx, surface(lx) + dy); else ctx.lineTo(lx, surface(lx) + dy);
    }
  };
  edge(5);
  ctx.strokeStyle = 'rgba(150, 118, 88, 0.16)';
  ctx.lineWidth = 4;
  ctx.stroke();
  edge(1);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Fade out at the foot of the shore's bank.
  if (x0 + w > FADE_FROM) {
    const fade = ctx.createLinearGradient(FADE_FROM - x0, 0, FADE_TO - x0, 0);
    fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = fade;
    ctx.fillRect(Math.max(0, FADE_FROM - x0), 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Draw the sand strip across the painted tank and the flat sand at the foot of the shore.
export function addSand(scene) {
  const end = FADE_TO;
  const h = LEVEL.height - TOP;
  for (let x0 = 0, i = 0; x0 < end; x0 += PIECE_W, i++) {
    const w = Math.min(PIECE_W, end - x0);
    const key = `Level01_SandFront_${i}`;
    if (!scene.textures.exists(key)) {
      const tex = scene.textures.createCanvas(key, w, h);
      drawPiece(tex.getContext(), x0, w, h);
      tex.refresh();
    }
    scene.add.image(x0, TOP, key).setOrigin(0).setDepth(DEPTH);
  }
}
