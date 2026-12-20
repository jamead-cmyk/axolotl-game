// growUp.js: the little celebration when the axolotl grows into a new size
// (design doc, section 16, "Visible growth"): baby to juvenile, juvenile to adult.
//
// The level stands still for a moment. The player's own axolotl grows in three
// bounces in front of a turning burst of light, the new size's badge pops in,
// then the move it unlocks. A fanfare plays. Tap to go on (or it goes on by itself).
//
// The burst, the badges and the move pictures are swap-in drawings
// (public/assets/drawings/, see DRAWINGS.md).

import { ART } from '../art/artList.js';
import { DRAW, addDrawing, drawingSize } from '../art/drawings.js';
import { MOVES } from '../systems/growth.js';
import { sfx } from '../systems/sounds.js';
import { loadSave, axolotlName } from '../systems/save.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';
const DEPTH = 950;
const AUTO_CLOSE = 4600;  // milliseconds before it goes on by itself
const TAP_AFTER = 1500;   // a tap can close it after this long (so a tap in play doesn't skip it)

// stage: from systems/growth.js. fromScale, toScale: the axolotl's size before and after.
export function showGrowUp(scene, { stage, fromScale, toScale, onDone }) {
  const W = scene.scale.width;
  const H = scene.scale.height;
  const fit = Math.min(1, (W - 40) / 760, (H - 30) / 620);
  const cx = W / 2;
  const cy = H / 2 - 10 * fit;
  const objects = [];
  const keep = (o) => { o.setScrollFactor(0).setDepth(DEPTH + objects.length); objects.push(o); return o; };

  const shade = keep(scene.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x0b2a3a, 0).setInteractive());
  scene.tweens.add({ targets: shade, fillAlpha: 0.6, duration: 300 });

  // A burst of light turning slowly behind the axolotl.
  const rays = keep(addDrawing(scene, cx, cy, DRAW.growthRays, fit * 1.15));
  const raysScale = rays.scale;
  rays.setAlpha(0).setScale(raysScale * 0.6);
  scene.tweens.add({ targets: rays, alpha: 0.95, scale: raysScale, duration: 500, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: rays, angle: 360, duration: 14000, repeat: -1 });

  // The player's own axolotl, growing in three bounces.
  const big = 2.3 * fit;
  const ax = keep(scene.add.image(cx, cy, ART.axolotlSwim).setScale(fromScale * big));
  for (let i = 1; i <= 3; i++) {
    const to = (fromScale + (toScale - fromScale) * (i / 3) * 1.25) * big; // a little past, then settle
    scene.tweens.add({ targets: ax, scale: to, delay: 250 + i * 320, duration: 200, ease: 'Back.easeOut' });
  }
  scene.tweens.add({ targets: ax, scale: toScale * big, delay: 1300, duration: 260, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: ax, y: cy - 10 * fit, delay: 1600, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.time.delayedCall(250, () => sfx.grow());

  // The new size's badge pops in on top, with its name.
  const badge = keep(addDrawing(scene, cx, cy - 205 * fit, stage.badge, fit));
  const badgeScale = badge.scale;
  badge.setScale(0);
  // "Albus is a juvenile!" with the player's axolotl's name, smaller if it's long.
  const words = `${axolotlName(loadSave())} is ${stage.id === 'adult' ? 'an' : 'a'} ${stage.name.toLowerCase()}!`;
  const title = keep(scene.add.text(cx, cy + 128 * fit, words, {
    fontFamily: FONT, fontSize: `${Math.round(58 * fit)}px`, color: '#ffd6e6',
    stroke: '#e0538a', strokeThickness: Math.round(10 * fit),
  }).setOrigin(0.5).setAlpha(0));
  if (title.width > W - 60) title.setScale((W - 60) / title.width);
  scene.time.delayedCall(1150, () => {
    sfx.growUp();
    scene.tweens.add({ targets: badge, scale: badgeScale, duration: 450, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: title, alpha: 1, duration: 250 });
    confetti(scene, cx, cy, fit, keep);
  });

  // The move it unlocks, below.
  const move = stage.move && MOVES[stage.move];
  if (move) {
    const size = drawingSize(move.picture);
    const iconW = 92 * fit;
    const label = keep(scene.add.text(0, cy + 212 * fit, move.name, {
      fontFamily: FONT, fontSize: `${Math.round(38 * fit)}px`, color: '#ffffff',
      stroke: '#0b2a3a', strokeThickness: Math.round(8 * fit),
    }).setOrigin(0, 0.5).setAlpha(0));
    const total = iconW + 16 * fit + label.width;
    const icon = keep(addDrawing(scene, cx - total / 2 + iconW / 2, cy + 212 * fit, move.picture, iconW / size.width));
    label.x = cx - total / 2 + iconW + 16 * fit;
    const iconScale = icon.scale;
    icon.setScale(0);
    scene.time.delayedCall(1700, () => {
      sfx.ready();
      scene.tweens.add({ targets: icon, scale: iconScale, duration: 400, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: label, alpha: 1, duration: 250 });
    });
  }
  // How the tank treats it now, in a smaller line under the move.
  if (stage.world) {
    const world = keep(scene.add.text(cx, cy + 266 * fit, stage.world, {
      fontFamily: FONT, fontSize: `${Math.round(28 * fit)}px`, color: '#ffe9a8',
      stroke: '#0b2a3a', strokeThickness: Math.round(6 * fit),
    }).setOrigin(0.5).setAlpha(0));
    scene.time.delayedCall(2300, () => scene.tweens.add({ targets: world, alpha: 1, duration: 300 }));
  }

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    scene.tweens.add({
      targets: objects, alpha: 0, duration: 260,
      onComplete: () => {
        scene.tweens.killTweensOf(objects);
        objects.forEach((o) => o.destroy());
        if (onDone) onDone();
      },
    });
  };
  let ready = false;
  scene.time.delayedCall(TAP_AFTER, () => { ready = true; });
  shade.on('pointerup', () => { if (ready) { sfx.tap(); close(); } });
  scene.time.delayedCall(AUTO_CLOSE, close);
}

// Sparkles flying out from the middle of the screen.
function confetti(scene, cx, cy, fit, keep) {
  const colors = [0xff9ec4, 0xfff3a0, 0xa8f0ff, 0xb9ffb0];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2 + Math.random() * 0.2;
    const dist = (220 + Math.random() * 140) * fit;
    const s = keep(scene.add.image(cx, cy, ART.eatSparkle).setScale(0.5 + Math.random() * 0.5).setTint(colors[i % colors.length]));
    scene.tweens.add({
      targets: s,
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      angle: 270,
      alpha: 0,
      duration: 900 + Math.random() * 400,
      ease: 'Cubic.easeOut',
    });
  }
}
