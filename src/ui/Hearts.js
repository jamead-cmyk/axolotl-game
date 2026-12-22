// Hearts.js: the axolotl's health, four red hearts across the top, just right
// of the energy bar in the top-left corner (design doc, section 9, "Health").
// - Health counts in quarter hearts: 4 hearts = 16 quarters.
// - A heart loses its quarters one at a time, clockwise from the top, like a
//   pie: the lost part shows dark, so a quarter-heart loss is easy to see.
// - The heart that changes pops; the last heart left beats gently.
// The heart pictures are drawn here (canvas), so they need no drawing file.

import Phaser from 'phaser';
import { HEALTH } from '../config.js';
import { BAR_RIGHT, HUD_ROW_Y } from './EnergyMeter.js';

const SIZE = 44;        // shown size of a heart (drawn twice as big, for sharp edges)
const DRAW = SIZE * 2;
const INSET = (SIZE * 9) / DRAW;  // the drawn heart starts this far inside its picture (pad 9 of 88)
const SPACE = 18;       // from the energy bar's end to the first heart's edge
const LEFT = BAR_RIGHT + SPACE - INSET + SIZE / 2;  // middle of the first heart
const TOP = HUD_ROW_Y;  // middle of the hearts (in line with the energy bar)
const GAP = 50;         // from one heart's middle to the next

// The middle of the spot just right of the last heart (the bubble meter goes there).
export const AFTER_HEARTS_X = LEFT + HEALTH.hearts * GAP;

export function heartKey(quarters) {
  return `UI_Heart_${quarters}of4`;
}

// The five heart pictures: 0, 1, 2, 3 or 4 quarters filled.
export function makeHeartTextures(scene) {
  for (let q = 0; q <= 4; q++) {
    const key = heartKey(q);
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, DRAW, DRAW);
    const ctx = tex.getContext();
    drawHeart(ctx, q);
    tex.refresh();
  }
}

function heartPath(ctx, w, h, pad) {
  const x = w / 2;
  const L = pad;
  const R = w - pad;
  const top = pad + h * 0.06;
  const bottom = h - pad;
  const half = (R - L) / 2;
  ctx.beginPath();
  ctx.moveTo(x, top + h * 0.2);
  ctx.bezierCurveTo(x, top + h * 0.02, L, top - h * 0.04, L, top + h * 0.27);
  ctx.bezierCurveTo(L, top + h * 0.5, x - half * 0.3, top + h * 0.62, x, bottom);
  ctx.bezierCurveTo(x + half * 0.3, top + h * 0.62, R, top + h * 0.5, R, top + h * 0.27);
  ctx.bezierCurveTo(R, top - h * 0.04, x, top + h * 0.02, x, top + h * 0.2);
  ctx.closePath();
}

function drawHeart(ctx, quarters) {
  const w = DRAW;
  const h = DRAW;
  const pad = 9;
  // Empty heart: a dark inside (like the energy bar's frame).
  heartPath(ctx, w, h, pad);
  ctx.fillStyle = 'rgba(11, 42, 58, 0.8)';
  ctx.fill();

  // The red part: a pie slice from the top, clockwise, one quarter per filled quarter.
  if (quarters > 0) {
    ctx.save();
    heartPath(ctx, w, h, pad);
    ctx.clip();
    const cx = w / 2;
    const cy = h * 0.47;
    ctx.beginPath();
    if (quarters >= 4) {
      ctx.rect(0, 0, w, h);
    } else {
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, w, -Math.PI / 2, -Math.PI / 2 + (quarters / 4) * Math.PI * 2);
      ctx.closePath();
    }
    ctx.fillStyle = '#e8343c';
    ctx.fill();
    // A soft shine at the top left.
    ctx.beginPath();
    ctx.ellipse(w * 0.33, h * 0.33, w * 0.1, h * 0.07, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();
    ctx.restore();
    // Thin dark lines between the quarters still there and the lost ones.
    if (quarters < 4) {
      ctx.save();
      heartPath(ctx, w, h, pad);
      ctx.clip();
      ctx.strokeStyle = 'rgba(11, 42, 58, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const a = -Math.PI / 2 + (quarters / 4) * Math.PI * 2;
      ctx.moveTo(w / 2, h * 0.47);
      ctx.lineTo(w / 2 + Math.cos(a) * w, h * 0.47 + Math.sin(a) * w);
      ctx.moveTo(w / 2, h * 0.47);
      ctx.lineTo(w / 2, -h);
      ctx.stroke();
      ctx.restore();
    }
  }

  // White outline, like the energy bar's.
  heartPath(ctx, w, h, pad);
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.stroke();
}

export default class Hearts {
  constructor(scene) {
    this.scene = scene;
    makeHeartTextures(scene);
    this.icons = [];
    for (let i = 0; i < HEALTH.hearts; i++) {
      const icon = scene.add.image(LEFT + i * GAP, TOP, heartKey(4))
        .setDisplaySize(SIZE, SIZE).setScrollFactor(0).setDepth(100);
      icon.baseScale = icon.scaleX;
      this.icons.push(icon);
    }
    this.quarters = HEALTH.hearts * 4;
    this.beat = null;
  }

  // quarters: health left, in quarter hearts (0 to 16).
  set(quarters) {
    const before = this.quarters;
    this.quarters = quarters;
    if (before === quarters) return;
    // Stop the beat while a heart pops (it's started again just below if still low).
    if (this.beat) {
      this.beat.stop();
      this.beat = null;
      this.icons[0].setScale(this.icons[0].baseScale);
    }
    this.icons.forEach((icon, i) => {
      const q = Phaser.Math.Clamp(quarters - i * 4, 0, 4);
      const was = Phaser.Math.Clamp(before - i * 4, 0, 4);
      icon.setTexture(heartKey(q));
      if (q !== was) this.pop(icon, q < was);
    });
    this.updateBeat();
  }

  // The heart that changed: a quick pop (and a little shake when it went down).
  pop(icon, lost) {
    const s = icon.baseScale;
    this.scene.tweens.killTweensOf(icon);
    icon.setScale(s).setAngle(0);
    this.scene.tweens.add({ targets: icon, scale: s * 1.45, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
    if (lost) {
      this.scene.tweens.add({ targets: icon, angle: { from: -14, to: 14 }, duration: 60, yoyo: true, repeat: 2,
        onComplete: () => icon.setAngle(0) });
      icon.setAlpha(0.35);
      this.scene.tweens.add({ targets: icon, alpha: 1, duration: 260, ease: 'Sine.easeIn' });
    }
  }

  // The last heart beats gently when it's all that's left.
  updateBeat() {
    const low = this.quarters > 0 && this.quarters <= 4;
    const icon = this.icons[0];
    if (low && !this.beat) {
      this.beat = this.scene.tweens.add({
        targets: icon, scale: icon.baseScale * 1.15, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: 400,
      });
    } else if (!low && this.beat) {
      this.beat.stop();
      this.beat = null;
      icon.setScale(icon.baseScale);
    }
  }
}
