// BubbleTrap.js: the bubble trap (design doc, section 9, "Hiding plants").
//
// While the axolotl hides in a plant, a tap out in the water blows a bubble
// (PlayScene.hiddenTap). The bubble drifts slowly that way about two body
// lengths and pops on its own. A food it touches (a shrimp, a worm, a snail,
// even a bad food) is trapped in a floating bubble that rises slowly and pops
// after about 3 seconds, letting the food go, so the axolotl has to leave
// cover and eat it in time. A trapped shrimp can't dart away. Bubbles pass
// right through turtles and hatchlings: a hunting tool, not a weapon.
//
// One bubble at a time, with a short wait before the next (TRAP in config.js).
// The bubble is a soap bubble with a rainbow rim, drawn here, so it looks
// different from the gift bubble and any other bubbles in the game.

import Phaser from 'phaser';
import { TRAP, LEVEL } from '../config.js';
import { sfx } from '../systems/sounds.js';

export const TRAP_BUBBLE = 'trapBubble';
const R = 64; // the picture's radius; sprites are scaled to the size they need

// The soap bubble: almost clear inside, a thin rim that runs through the
// rainbow, a white outline, and a shine up at the top left.
export function makeTrapBubbleTexture(scene) {
  if (scene.textures.exists(TRAP_BUBBLE)) return;
  const size = R * 2 + 8;
  const c = size / 2;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xeaf6ff, 0.16).fillCircle(c, c, R);
  g.fillStyle(0xf3e6ff, 0.14).fillCircle(c + R * 0.12, c + R * 0.15, R * 0.78);
  const colors = [0xff8fcf, 0xffc46b, 0xfff17a, 0x8ff0b8, 0x7fd0ff, 0xb59bff];
  const step = (Math.PI * 2) / colors.length;
  colors.forEach((col, i) => {
    g.lineStyle(6, col, 0.8);
    g.beginPath();
    g.arc(c, c, R - 4, i * step - 0.02, (i + 1) * step + 0.02);
    g.strokePath();
  });
  g.lineStyle(2, 0xffffff, 0.85).strokeCircle(c, c, R - 0.5);
  g.fillStyle(0xffffff, 0.8).fillEllipse(c - R * 0.36, c - R * 0.46, R * 0.5, R * 0.22);
  g.fillStyle(0xffffff, 0.6).fillCircle(c - R * 0.62, c - R * 0.12, R * 0.07);
  g.fillStyle(0xffffff, 0.5).fillCircle(c + R * 0.48, c + R * 0.46, R * 0.09);
  g.generateTexture(TRAP_BUBBLE, size, size);
  g.destroy();
}

// Can a bubble trap this food? Foods in the water that move about; not a
// hydra (it's stuck to the sand), not the gift bubble, not one being sucked
// in by a power gulp, and not one already trapped.
export function canTrap(item) {
  if (!item.alive || item.captured || item.trapped) return false;
  const info = item.info;
  if (info.gift || info.land || item.type === 'hydra') return false;
  if (!item.sprite.visible) return false;
  return item.sprite.y > LEVEL.waterY + 20;
}

export default class BubbleTrap {
  constructor(scene) {
    this.scene = scene;
    this.blown = null;    // the bubble drifting out now, if any
    this.trapped = [];    // floating bubbles with a food inside
    this.readyAt = 0;     // scene time (ms) when the next bubble can be blown
    makeTrapBubbleTexture(scene);
  }

  // One at a time, with a short wait between.
  canBlow() {
    return !this.blown && this.scene.time.now >= this.readyAt;
  }

  // Blow a bubble from the mouth, drifting along dir (a unit vector).
  // grow: the axolotl's size compared with a baby's (1 for a baby).
  blow(mouth, dir, grow = 1) {
    const scene = this.scene;
    const radius = TRAP.radius * Math.sqrt(grow);
    const sprite = scene.add.image(mouth.x, mouth.y, TRAP_BUBBLE).setDepth(22).setScale(0.05);
    const full = radius / R;
    scene.tweens.add({ targets: sprite, scale: full, duration: 220, ease: 'Back.easeOut' });
    this.blown = {
      sprite,
      from: new Phaser.Math.Vector2(mouth.x, mouth.y),
      dir: dir.clone(),
      dist: TRAP.distance * 256 * 0.5 * grow, // two body lengths
      t: 0,
      radius,
      full,
      x: mouth.x,
      y: mouth.y,
    };
    this.readyAt = scene.time.now + TRAP.wait * 1000;
    sfx.bubbleBlow();
    return this.blown;
  }

  update(dt, foods) {
    const b = this.blown;
    if (b) {
      b.t += dt;
      const p = Math.min(1, b.t / TRAP.travelTime);
      const eased = 1 - (1 - p) * (1 - p); // slows down as it goes
      const wob = Math.sin(b.t * 7) * 4;
      b.x = b.from.x + b.dir.x * b.dist * eased - b.dir.y * wob;
      b.y = b.from.y + b.dir.y * b.dist * eased + b.dir.x * wob - 10 * b.t; // floats up a touch
      b.sprite.setPosition(b.x, b.y);
      if (b.t > 0.22) b.sprite.setScale(b.full * (1 + Math.sin(b.t * 9) * 0.05), b.full * (1 - Math.sin(b.t * 9) * 0.05));
      b.sprite.rotation = Math.sin(b.t * 2) * 0.2;
      // Touching a food traps it (turtles and hatchlings: nothing happens).
      const hit = foods ? this.foodTouching(foods, b) : null;
      if (hit) {
        this.trap(hit, b);
        this.blown = null;
      } else if (b.t > TRAP.travelTime + TRAP.linger || b.y < LEVEL.waterY + 20) {
        this.pop(b.sprite, b.x, b.y);
        this.blown = null;
      }
    }

    for (const tr of this.trapped) {
      const item = tr.item;
      tr.left -= dt;
      tr.t += dt;
      if (!item.alive || !item.trapped) {
        // Eaten (or gone): the bubble bursts.
        this.pop(tr.sprite, tr.sprite.x, tr.sprite.y, true);
        tr.done = true;
        continue;
      }
      // Floats up slowly, stopping a little below the surface.
      if (!item.captured && item.pos.y + item.pull.y > LEVEL.waterY + TRAP.topGap) item.pull.y -= TRAP.rise * dt;
      item.pull.x += Math.sin(tr.t * 2.2) * 6 * dt;
      const x = item.pos.x + item.pull.x;
      const y = item.pos.y + item.pull.y;
      item.sprite.setPosition(x, y);
      const wob = Math.sin(tr.t * 6) * 0.04;
      tr.sprite.setPosition(x, y).setScale(tr.full * (1 + wob), tr.full * (1 - wob));
      // Flickers at the end, so the pop isn't a surprise.
      tr.sprite.setAlpha(tr.left < TRAP.flashFor ? (Math.sin(tr.t * 30) > 0 ? 1 : 0.35) : 1);
      if (tr.left <= 0) {
        this.release(item);
        this.pop(tr.sprite, x, y);
        tr.done = true;
      }
    }
    this.trapped = this.trapped.filter((tr) => !tr.done);
  }

  // The first food the drifting bubble touches, if any.
  foodTouching(foods, b) {
    for (const item of foods.items) {
      if (!canTrap(item)) continue;
      const fx = item.pos.x + item.pull.x;
      const fy = item.pos.y + item.pull.y;
      if (Phaser.Math.Distance.Between(fx, fy, b.x, b.y) < b.radius + TRAP.catchSlack) return item;
    }
    return null;
  }

  // The drifting bubble wraps around the food and starts to float up.
  trap(item, b) {
    item.trapped = true;
    item.dartLeft = 0;
    if (item.dartVel) item.dartVel.set(0, 0);
    const full = TRAP.trappedRadius / R;
    b.sprite.setPosition(item.pos.x + item.pull.x, item.pos.y + item.pull.y);
    this.scene.tweens.add({ targets: b.sprite, scale: full, duration: 180, ease: 'Back.easeOut' });
    this.trapped.push({ item, sprite: b.sprite, left: TRAP.holdTime, t: 0, full });
    sfx.bubbleTrap();
  }

  // Let the food go: it eases back to where it was (Foods.js drifts it home).
  release(item) {
    item.trapped = false;
  }

  pop(sprite, x, y, quiet = false) {
    const scene = this.scene;
    scene.tweens.killTweensOf(sprite);
    scene.tweens.add({
      targets: sprite, scale: sprite.scaleX * 1.35, alpha: 0, duration: 140,
      onComplete: () => sprite.destroy(),
    });
    // A few droplets fly off.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const dot = scene.add.circle(x, y, 3, 0xffffff, 0.85).setDepth(22);
      scene.tweens.add({
        targets: dot, x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, alpha: 0, scale: 0.4,
        duration: 260, onComplete: () => dot.destroy(),
      });
    }
    if (this.onScreen(x, y)) sfx.bubblePop(quiet);
  }

  onScreen(x, y) {
    return this.scene.cameras.main.worldView.contains(x, y);
  }

  // Leaving the level: let everything go.
  clear() {
    if (this.blown) this.blown.sprite.destroy();
    this.blown = null;
    for (const tr of this.trapped) {
      tr.item.trapped = false;
      tr.sprite.destroy();
    }
    this.trapped = [];
  }
}
