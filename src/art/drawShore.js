// drawShore.js: stand-in pictures for the shore, the pirate chest bubbler, the
// bubble helmet and the red claw crabs (design doc, section 9, "The shore and
// the bubble helmet"). They're drawn here with the canvas, in the same simple,
// bright style as the other placeholders, so they need no drawing file.
// Each is saved as a texture under its name in artList.js (SHORE_ART), unless
// a real drawing with that name was already loaded.

import { LEVEL, SHORE, CRAB } from '../config.js';
import { shoreGroundAt, floorAt } from '../levels/level1.js';

export const SHORE_ART = {
  shore: 'Level_Shore_01',                   // the bank and the land (one big picture, drawn from the ground line)
  chest: 'Decor_PirateChest_01',             // the chest's box (with gold coins inside)
  chestLid: 'Decor_PirateChest_Lid_01',      // its lid, which rattles and pops open
  bigBubble: 'FX_BigBubble_01',              // a big (or medium) bubble from the chest
  helmet: 'FX_BubbleHelmet_01',              // the water-filled bubble helmet
  crab: 'Threat_RedClawCrab_01',             // a red claw crab, claws down...
  crabStep: 'Threat_RedClawCrab_01_Step',    // ...its legs in the other half of a step...
  crabUp: 'Threat_RedClawCrab_01_ClawsUp',   // ...and claws up (its warning)
};

// The chest's sizes, in pixels (also where the lid's hinge sits on the box).
export const CHEST_W = 132;
export const CHEST_H = 84;
export const LID_W = 138;
export const LID_H = 58;
export const CRAB_W = 112;
export const CRAB_H = 84;

function canvasTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext(), w, h);
  tex.refresh();
}

// A rounded rectangle path (ctx.roundRect is missing on older phones).
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A tiny random generator, so the shore looks the same every time.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ---------- the shore ----------

// The shore picture covers from where the painting ends to the end of the
// level, from TOP down to the bottom of the level.
export const SHORE_TOP = 120;
// It starts this far left of the painting's end, fading in over the painting
// so the seam between them doesn't show.
export const SHORE_BLEND = 220;

function drawShorePicture(ctx, w, h) {
  const B = SHORE_BLEND;
  const x0 = SHORE.startX - B;
  const ground = (lx) => (lx < B ? floorAt(x0 + lx) : shoreGroundAt(x0 + lx)) - SHORE_TOP;
  const waterY = LEVEL.waterY - SHORE_TOP;
  const edge = SHORE.edgeX - x0;
  const rand = seeded(7);

  // The water in front of the bank, colored like the painting's right edge.
  const water = ctx.createLinearGradient(0, waterY, 0, h);
  water.addColorStop(0, '#2f6f92');
  water.addColorStop(0.3, '#285f7c');
  water.addColorStop(0.55, '#5b5a92');
  water.addColorStop(0.75, '#3f6684');
  water.addColorStop(1, '#3a5f7a');
  ctx.fillStyle = water;
  ctx.fillRect(B, waterY, edge + 20 - B, h - waterY);
  // Over the end of the painting, the same water fades in (above its sand).
  for (let lx = 0; lx < B; lx += 4) {
    const k = lx / B;
    ctx.globalAlpha = k * k * (3 - 2 * k);
    ctx.fillRect(lx, waterY, 4, ground(lx) - 14 - waterY);
  }
  ctx.globalAlpha = 1;
  // A few light rays and specks, like the painting.
  for (let i = 0; i < 4; i++) {
    const rx = B + 60 + i * 150;
    const ray = ctx.createLinearGradient(rx, waterY, rx + 80, waterY + 500);
    ray.addColorStop(0, 'rgba(190, 240, 255, 0.16)');
    ray.addColorStop(1, 'rgba(190, 240, 255, 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, waterY);
    ctx.lineTo(rx + 40, waterY);
    ctx.lineTo(rx + 170, waterY + 520);
    ctx.lineTo(rx + 90, waterY + 520);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(220, 245, 255, ${0.15 + rand() * 0.25})`;
    ctx.beginPath();
    ctx.arc(B + rand() * (edge - B), waterY + 30 + rand() * (h - waterY - 60), 1.5 + rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // The ground: one outline from the sand, up the bank and along the land.
  const groundPath = () => {
    ctx.beginPath();
    ctx.moveTo(B, h);
    for (let lx = B; lx <= w; lx += 8) ctx.lineTo(lx, ground(lx));
    ctx.lineTo(w, h);
    ctx.closePath();
  };
  // Soil and rock under everything.
  groundPath();
  const soil = ctx.createLinearGradient(0, 100, 0, h);
  soil.addColorStop(0, '#7a5a3a');
  soil.addColorStop(0.35, '#68503c');
  soil.addColorStop(1, '#4e4038');
  ctx.fillStyle = soil;
  ctx.fill();

  // Rocks set into the bank and the soil.
  ctx.save();
  groundPath();
  ctx.clip();
  for (let i = 0; i < 70; i++) {
    const lx = B + rand() * (w - B);
    const top = ground(lx);
    const ry = top + 30 + rand() * (h - top);
    const rw = 26 + rand() * 60;
    const rh = rw * (0.5 + rand() * 0.3);
    const shade = 95 + Math.floor(rand() * 50);
    ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 18})`;
    ctx.beginPath();
    ctx.ellipse(lx, ry, rw / 2, rh / 2, rand() - 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.ellipse(lx - rw * 0.12, ry - rh * 0.18, rw * 0.28, rh * 0.18, rand() - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Under the water, the bank is sandy: a sand layer along the top of the ground.
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let lx = B; lx <= edge; lx += 8) {
    const y = ground(lx);
    if (lx === B) ctx.moveTo(lx, y); else ctx.lineTo(lx, y);
  }
  ctx.strokeStyle = '#cdc4b2';
  ctx.lineWidth = 34;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160, 150, 130, 0.6)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Pebbles on the sandy bank.
  for (let i = 0; i < 26; i++) {
    const lx = B + rand() * (edge - B);
    const y = ground(lx) + 4 + rand() * 6;
    const shade = 120 + Math.floor(rand() * 80);
    ctx.fillStyle = `rgb(${shade}, ${shade - 10}, ${shade - 25})`;
    ctx.beginPath();
    ctx.ellipse(lx, y, 4 + rand() * 6, 3 + rand() * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moss along the top of the land, with a darker edge.
  ctx.beginPath();
  for (let lx = edge - 30; lx <= w; lx += 6) {
    const y = ground(lx);
    if (lx === edge - 30) ctx.moveTo(lx, y); else ctx.lineTo(lx, y);
  }
  ctx.strokeStyle = '#3f7a2c';
  ctx.lineWidth = 26;
  ctx.stroke();
  ctx.strokeStyle = '#6fb04a';
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = '#94cf63';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Grass tufts and little ferns on the land (behind the axolotl).
  for (let i = 0; i < 46; i++) {
    const lx = edge + 40 + rand() * (w - edge - 60);
    const y = ground(lx) - 4;
    const fern = rand() < 0.3;
    const blades = fern ? 7 : 5;
    const tall = fern ? 46 + rand() * 30 : 16 + rand() * 18;
    ctx.strokeStyle = rand() < 0.5 ? '#4f9a35' : '#3d7f2a';
    ctx.lineWidth = fern ? 5 : 3;
    ctx.lineCap = 'round';
    for (let b = 0; b < blades; b++) {
      const a = -Math.PI / 2 + (b - (blades - 1) / 2) * (fern ? 0.32 : 0.28);
      const len = tall * (0.7 + rand() * 0.4);
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.quadraticCurveTo(lx + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.6,
        lx + Math.cos(a) * len * (fern ? 1.1 : 0.9), y + Math.sin(a) * len);
      ctx.stroke();
    }
  }

}

// ---------- the pirate chest ----------

function drawChest(ctx, w, h) {
  const ink = '#3a2418';
  // Gold coins heaped inside (the lid hides most of them while it's shut).
  ctx.fillStyle = '#f2c230';
  ctx.strokeStyle = '#9a6a10';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const cx = 22 + i * 11;
    const cy = 14 + Math.abs(4 - i) * 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // The wooden box.
  const top = 16;
  ctx.fillStyle = '#8a5530';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  roundRect(ctx, 4, top, w - 8, h - top - 4, 8);
  ctx.fill();
  ctx.stroke();
  // Planks.
  ctx.strokeStyle = 'rgba(58, 36, 24, 0.55)';
  ctx.lineWidth = 2;
  for (let y = top + 18; y < h - 10; y += 16) {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(w - 8, y);
    ctx.stroke();
  }
  // Gold bands and corners.
  ctx.fillStyle = '#d9a72a';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  for (const bx of [22, w - 36]) {
    ctx.beginPath();
    ctx.rect(bx, top, 14, h - top - 4);
    ctx.fill();
    ctx.stroke();
  }
  // The lock plate and keyhole.
  roundRect(ctx, w / 2 - 14, top + 6, 28, 30, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(w / 2, top + 18, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w / 2 - 2, top + 18, 4, 11);
  // A little green algae at the bottom, like a real tank ornament.
  ctx.fillStyle = 'rgba(80, 140, 60, 0.6)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(16 + i * 20, h - 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawChestLid(ctx, w, h) {
  const ink = '#3a2418';
  // A rounded lid; its hinge is at the bottom left (the origin used in the game).
  ctx.fillStyle = '#9a6236';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(4, h - 4);
  ctx.lineTo(4, h * 0.55);
  ctx.quadraticCurveTo(4, 4, w / 2, 4);
  ctx.quadraticCurveTo(w - 4, 4, w - 4, h * 0.55);
  ctx.lineTo(w - 4, h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(58, 36, 24, 0.5)';
  ctx.lineWidth = 2;
  for (const y of [h * 0.42, h * 0.7]) {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(w - 10, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#d9a72a';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  for (const bx of [25, w - 39]) {
    ctx.beginPath();
    ctx.rect(bx, 10, 14, h - 14);
    ctx.fill();
    ctx.stroke();
  }
  // The lid's lip, where the little bubbles leak out.
  ctx.fillStyle = '#d9a72a';
  ctx.beginPath();
  ctx.rect(4, h - 12, w - 8, 8);
  ctx.fill();
  ctx.stroke();
}

// ---------- bubbles ----------

function drawBigBubble(ctx, w, h) {
  const r = w / 2 - 3;
  const c = w / 2;
  const inside = ctx.createRadialGradient(c - r * 0.3, c - r * 0.3, r * 0.1, c, c, r);
  inside.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  inside.addColorStop(0.75, 'rgba(170, 230, 255, 0.12)');
  inside.addColorStop(1, 'rgba(200, 245, 255, 0.45)');
  ctx.fillStyle = inside;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 252, 255, 0.95)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // A bright shine at the top left and a smaller one at the bottom right.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.72, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(c + r * 0.45, c + r * 0.5, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function drawHelmet(ctx, w, h) {
  const r = w / 2 - 4;
  const c = w / 2;
  // Filled with water: a see-through blue, a little deeper at the bottom.
  const water = ctx.createLinearGradient(0, c - r, 0, c + r);
  water.addColorStop(0, 'rgba(150, 220, 255, 0.22)');
  water.addColorStop(1, 'rgba(70, 160, 230, 0.34)');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();
  // The water's wavy top inside the bubble, near the top.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = c - r * 0.75; x <= c + r * 0.75; x += 4) {
    const y = c - r * 0.62 + Math.sin(x / 7) * 2;
    if (x === c - r * 0.75) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // A clear rim, like a spacesuit helmet.
  ctx.strokeStyle = 'rgba(235, 252, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.78, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  // Two tiny bubbles inside.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2;
  for (const [bx, by, br] of [[0.42, 0.4, 0.07], [0.5, 0.18, 0.045]]) {
    ctx.beginPath();
    ctx.arc(c + r * bx, c + r * by, r * br, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------- the red claw crab ----------

// pose: 'down', 'step' (legs in the other half of a step) or 'up' (claws raised).
function drawCrab(ctx, w, h, pose) {
  const ink = '#2a1a14';
  const cx = w / 2;
  const cy = h * 0.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Legs: four on each side, bent, tips on the ground.
  const step = pose === 'step' ? 1 : -1;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hipX = cx + side * (14 + i * 6);
      const hipY = cy + 4 + i * 2;
      const lift = (i % 2 === 0 ? step : -step) * 3;
      const kneeX = cx + side * (34 + i * 7);
      const kneeY = cy - 6 + i * 3 + lift;
      const footX = cx + side * (40 + i * 8);
      const footY = h - 4 + Math.min(0, lift);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = '#7a5a32';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
  }
  // The shell: wide and rounded, olive brown.
  ctx.fillStyle = '#6e6236';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 30, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.ellipse(cx - 8, cy - 8, 14, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eyes on little stalks.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + side * 8, cy - 16);
    ctx.lineTo(cx + side * 11, cy - 28);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + side * 11, cy - 30, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(cx + side * 11.5, cy - 30, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // The big red claws (the "red claw" in its name): resting low, or raised up as a warning.
  const up = pose === 'up';
  for (const side of [-1, 1]) {
    const elbowX = cx + side * 30;
    const elbowY = cy - (up ? 14 : 2);
    const clawX = cx + side * (up ? 40 : 44);
    const clawY = up ? cy - 46 : cy - 12;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx + side * 18, cy - 4);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(clawX, clawY + 8);
    ctx.stroke();
    ctx.strokeStyle = '#d8302a';
    ctx.lineWidth = 5;
    ctx.stroke();
    // The pincer: a red mitten shape with a notch, open when raised.
    ctx.fillStyle = '#e2362c';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(clawX, clawY, 11, 14, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(clawX, clawY - 14);
    ctx.lineTo(clawX + side * (up ? 2 : 1), clawY - (up ? 2 : 6));
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(clawX - side * 3, clawY - 5, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Make every picture above (once per game).
export function makeShoreTextures(scene) {
  const height = LEVEL.height - SHORE_TOP;
  canvasTexture(scene, SHORE_ART.shore, Math.ceil(SHORE.endX - SHORE.startX + SHORE_BLEND), height, drawShorePicture);
  canvasTexture(scene, SHORE_ART.chest, CHEST_W, CHEST_H, drawChest);
  canvasTexture(scene, SHORE_ART.chestLid, LID_W, LID_H, drawChestLid);
  canvasTexture(scene, SHORE_ART.bigBubble, 128, 128, drawBigBubble);
  canvasTexture(scene, SHORE_ART.helmet, 160, 160, drawHelmet);
  canvasTexture(scene, SHORE_ART.crab, CRAB_W, CRAB_H, (c, w, h) => drawCrab(c, w, h, 'down'));
  canvasTexture(scene, SHORE_ART.crabStep, CRAB_W, CRAB_H, (c, w, h) => drawCrab(c, w, h, 'step'));
  canvasTexture(scene, SHORE_ART.crabUp, CRAB_W, CRAB_H, (c, w, h) => drawCrab(c, w, h, 'up'));
}

// The crab's drawn scale, for CRAB.size pixels wide.
export const CRAB_SCALE = CRAB.size / CRAB_W;
