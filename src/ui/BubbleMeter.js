// BubbleMeter.js: the bubble helmet's meter, one bubble just right of the four
// hearts (design doc, section 9, "The shore and the bubble helmet").
// - It shows while the axolotl wears a bubble helmet. Like a heart, it counts
//   in quarters, emptying clockwise from the top: each hit out of the water
//   takes a quarter, and the helmet pops when the last one goes.
// - Without a helmet on the shore, the same spot shows a popped, dry bubble
//   with the seconds left to get back to the water.
// The pictures are drawn here (canvas), so they need no drawing file.

import { AFTER_HEARTS_X } from './Hearts.js';
import { HUD_ROW_Y } from './EnergyMeter.js';

const X = AFTER_HEARTS_X;  // just right of the fourth heart
const Y = HUD_ROW_Y;
const SIZE = 46;
const DRAW = SIZE * 2;

export function bubbleKey(quarters) {
  return `UI_Bubble_${quarters}of4`;
}
export const DRY_KEY = 'UI_Bubble_Dry';

function drawBubble(ctx, quarters) {
  const w = DRAW;
  const c = w / 2;
  const r = w / 2 - 8;
  // Empty: a dark inside, like an empty heart.
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(11, 42, 58, 0.8)';
  ctx.fill();
  if (quarters > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    if (quarters >= 4) {
      ctx.rect(0, 0, w, w);
    } else {
      ctx.moveTo(c, c);
      ctx.arc(c, c, w, -Math.PI / 2, -Math.PI / 2 + (quarters / 4) * Math.PI * 2);
      ctx.closePath();
    }
    const water = ctx.createLinearGradient(0, 0, 0, w);
    water.addColorStop(0, '#9fe3ff');
    water.addColorStop(1, '#3fa9e6');
    ctx.fillStyle = water;
    ctx.fill();
    ctx.restore();
    if (quarters < 4) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(11, 42, 58, 0.9)';
      ctx.lineWidth = 3;
      const a = -Math.PI / 2 + (quarters / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * w, c + Math.sin(a) * w);
      ctx.moveTo(c, c);
      ctx.lineTo(c, -w);
      ctx.stroke();
      ctx.restore();
    }
  }
  // The bubble's shine and its white rim.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.68, Math.PI * 1.1, Math.PI * 1.45);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.stroke();
}

// A popped, dry bubble: a broken orange ring.
function drawDry(ctx) {
  const w = DRAW;
  const c = w / 2;
  const r = w / 2 - 8;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(11, 42, 58, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(c, c, r, a + 0.12, a + (Math.PI * 2) / 5 - 0.12);
    ctx.stroke();
  }
}

export function makeBubbleTextures(scene) {
  for (let q = 0; q <= 4; q++) {
    const key = bubbleKey(q);
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, DRAW, DRAW);
    drawBubble(tex.getContext(), q);
    tex.refresh();
  }
  if (!scene.textures.exists(DRY_KEY)) {
    const tex = scene.textures.createCanvas(DRY_KEY, DRAW, DRAW);
    drawDry(tex.getContext());
    tex.refresh();
  }
}

export default class BubbleMeter {
  constructor(scene) {
    this.scene = scene;
    makeBubbleTextures(scene);
    this.icon = scene.add.image(X, Y, bubbleKey(4)).setDisplaySize(SIZE, SIZE)
      .setScrollFactor(0).setDepth(100).setVisible(false);
    this.baseScale = this.icon.scaleX;
    this.count = scene.add.text(X, Y + 1, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#0b2a3a', strokeThickness: 5,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101).setVisible(false);
    this.quarters = -1;
    this.seconds = -1;
  }

  // The helmet's quarters left (0 to 4), or null for no helmet.
  setHelmet(quarters) {
    if (quarters === null) {
      if (this.seconds < 0) this.icon.setVisible(false);
      this.quarters = -1;
      return;
    }
    const lost = this.quarters >= 0 && quarters < this.quarters;
    const gained = this.quarters < 0 || quarters > this.quarters;
    this.quarters = quarters;
    this.icon.setTexture(bubbleKey(quarters)).setVisible(true);
    if (lost || gained) this.pop(lost);
  }

  // Without a helmet on the shore: whole seconds left to reach water (null to hide).
  setDry(seconds) {
    if (seconds === null) {
      if (this.seconds >= 0) {
        this.count.setVisible(false);
        if (this.quarters < 0) this.icon.setVisible(false);
      }
      this.seconds = -1;
      return;
    }
    if (seconds === this.seconds) return;
    const first = this.seconds < 0;
    this.seconds = seconds;
    this.icon.setTexture(DRY_KEY).setVisible(true);
    // (At 0 it's drying out: the dry bubble stays, with no number.)
    this.count.setText(seconds > 0 ? String(seconds) : '').setVisible(true)
      .setColor(seconds <= 3 ? '#ffd23f' : '#ffffff');
    if (first) this.pop(true);
    // Each second ticks with a little beat.
    this.scene.tweens.add({ targets: this.count, scale: { from: 1.35, to: 1 }, duration: 260, ease: 'Sine.easeOut' });
  }

  pop(lost) {
    const s = this.baseScale;
    const icon = this.icon;
    this.scene.tweens.killTweensOf(icon);
    icon.setScale(s).setAngle(0).setAlpha(1);
    this.scene.tweens.add({ targets: icon, scale: s * 1.45, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
    if (lost) {
      this.scene.tweens.add({ targets: icon, angle: { from: -14, to: 14 }, duration: 60, yoyo: true, repeat: 2,
        onComplete: () => icon.setAngle(0) });
    }
  }
}
