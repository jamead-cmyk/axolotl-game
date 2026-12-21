// Chest.js: the pirate chest bubbler (design doc, section 9, "The shore and the
// bubble helmet"), an aquarium ornament on the sand.
// - Little bubbles leak out from under its lid all the time, so you can see it's bubbling.
// - Pressure builds for CHEST.cycle seconds; for the last few the lid rattles (a warning).
// - Then the lid pops open and out come one big bubble and two medium ones.
//   They rise slowly, swaying, and pop when they reach the top of the water.
// - Swimming through the big bubble before it pops gives the axolotl a bubble
//   helmet (PlayScene.giveHelmet). Swimming through a medium one just pops it.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { LEVEL, CHEST } from '../config.js';
import { SHORE_ART, CHEST_W, CHEST_H, LID_W, LID_H } from '../art/drawShore.js';
import { sfx } from '../systems/sounds.js';

const DEPTH = 9;          // on the sand, behind the foods and the axolotl
const SCALE = 1;

export default class Chest {
  constructor(scene, cfg) {
    this.scene = scene;
    this.x = cfg.x;
    this.groundY = scene.floorAt(cfg.x);
    const left = this.x - (CHEST_W / 2) * SCALE;
    const top = this.groundY + 6 - CHEST_H * SCALE;  // sunk a little into the sand
    this.box = scene.add.image(this.x, this.groundY + 6, SHORE_ART.chest).setOrigin(0.5, 1).setScale(SCALE).setDepth(DEPTH);
    // The lid hinges at the back (its bottom left corner), on top of the box.
    this.hinge = { x: left - 3 * SCALE, y: top + 18 * SCALE };
    this.lid = scene.add.image(this.hinge.x, this.hinge.y, SHORE_ART.chestLid)
      .setOrigin(0, 1).setScale(SCALE).setDepth(DEPTH + 0.1);
    this.lidW = LID_W * SCALE;
    this.lidH = LID_H * SCALE;
    // Where the bubbles come out: the gap under the lid's front.
    this.mouth = { x: this.x, y: this.hinge.y - 6 };

    this.timer = cfg.firstIn ?? CHEST.cycle;  // seconds until it next opens
    this.openLeft = 0;                        // seconds the lid stays open
    this.smallIn = 0.2;
    this.rattleSoundIn = 0;
    this.bubbles = [];                        // big and medium bubbles on their way up
  }

  // Seconds until the lid opens (the ?show=helmet preview can set it).
  openIn(seconds) {
    this.timer = seconds;
  }

  update(dt, time) {
    const t = time / 1000;
    const rattling = this.openLeft <= 0 && this.timer <= CHEST.rattle;

    // Little bubbles leak out all the time (more of them while it rattles).
    this.smallIn -= dt;
    if (this.smallIn <= 0) {
      this.smallIn = Phaser.Math.FloatBetween(...CHEST.smallEvery) * (rattling ? 0.35 : 1);
      this.smallBubble();
    }

    if (this.openLeft > 0) {
      this.openLeft -= dt;
      if (this.openLeft <= 0) this.close();
    } else {
      this.timer -= dt;
      if (rattling) {
        // The lid rattles harder as it gets close: a shake and little hops.
        const k = 1 - Math.max(0, this.timer) / CHEST.rattle;
        this.lid.setAngle(Math.sin(t * 46) * (1.5 + 4 * k) - 2 * k * Math.abs(Math.sin(t * 9)));
        this.box.setX(this.x + Math.sin(t * 53) * (0.6 + 1.4 * k));
        this.rattleSoundIn -= dt;
        if (this.rattleSoundIn <= 0) {
          this.rattleSoundIn = 0.42 - 0.22 * k;
          if (this.onScreen()) sfx.chestRattle(k);
        }
      }
      if (this.timer <= 0) this.open();
    }

    // The big and medium bubbles rise, swaying, and pop at the top of the water.
    for (const b of this.bubbles) {
      b.age += dt;
      b.y -= b.rise * dt;
      b.x = b.baseX + Math.sin(b.phase + b.age * 1.3) * b.wobble * Math.min(1, b.age);
      const breathe = 1 + Math.sin(b.age * 5 + b.phase) * 0.04;
      b.img.setPosition(b.x, b.y).setScale(b.scale * Math.min(1, 0.3 + b.age * 2.5) * breathe, b.scale * Math.min(1, 0.3 + b.age * 2.5) / breathe);
      if (b.y - b.r < LEVEL.waterY + 4) this.pop(b, false);
    }
    this.bubbles = this.bubbles.filter((b) => b.alive);
  }

  onScreen() {
    const view = this.scene.cameras.main.worldView;
    return this.x > view.left - 200 && this.x < view.right + 200;
  }

  // One little bubble that wobbles up to the top and pops there.
  smallBubble() {
    const scene = this.scene;
    const x = this.mouth.x + Phaser.Math.Between(-48, 48);
    const y = this.mouth.y;
    const img = scene.add.image(x, y, ART.bubble).setDepth(DEPTH + 0.2)
      .setScale(Phaser.Math.FloatBetween(0.25, 0.55)).setAlpha(0.85);
    const rise = Phaser.Math.FloatBetween(...CHEST.smallRise);
    const duration = ((y - LEVEL.waterY - 10) / rise) * 1000;
    scene.tweens.add({ targets: img, y: LEVEL.waterY + 10, duration, ease: 'Linear', onComplete: () => img.destroy() });
    scene.tweens.add({ targets: img, x: x + Phaser.Math.Between(-14, 14), duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // The lid pops open and lets out one big bubble and two medium ones.
  open() {
    this.openLeft = CHEST.openTime;
    this.box.setX(this.x);
    this.scene.tweens.killTweensOf(this.lid);
    this.scene.tweens.add({ targets: this.lid, angle: -78, duration: 260, ease: 'Back.easeOut' });
    if (this.onScreen()) sfx.chestOpen();
    this.addBubble('big', this.x, 0);
    this.addBubble('medium', this.x - 34, 0.18);
    this.addBubble('medium', this.x + 36, 0.32);
    // A glint of the gold inside.
    this.scene.effects.sparkle(this.x, this.hinge.y - 4);
  }

  close() {
    this.timer = CHEST.cycle;
    this.scene.tweens.killTweensOf(this.lid);
    this.scene.tweens.add({ targets: this.lid, angle: 0, duration: 340, ease: 'Bounce.easeOut' });
  }

  addBubble(kind, x, delay) {
    const big = kind === 'big';
    const size = big ? CHEST.bigSize : CHEST.mediumSize;
    const scale = size / 128;
    const img = this.scene.add.image(x, this.mouth.y - size / 2, SHORE_ART.bigBubble)
      .setDepth(DEPTH + 9).setScale(scale * 0.3);
    this.bubbles.push({
      kind, img, alive: true, scale, r: size / 2,
      x, baseX: x, y: this.mouth.y - size / 2 + 10,
      rise: big ? CHEST.bigRise : CHEST.mediumRise,
      wobble: big ? CHEST.wobble : CHEST.wobble * 0.6,
      phase: Math.random() * 6,
      age: -delay,
    });
  }

  // A bubble pops: at the top of the water, or when the axolotl swims through it.
  pop(b, byAxolotl) {
    if (!b.alive) return;
    b.alive = false;
    const scene = this.scene;
    const img = b.img;
    if (byAxolotl && b.kind === 'big') {
      // It shrinks onto the axolotl's head (the helmet takes its place).
      const head = scene.axolotl.helmetPoint();
      scene.tweens.add({ targets: img, x: head.x, y: head.y, scale: b.scale * 0.6, alpha: 0, duration: 220,
        onComplete: () => img.destroy() });
      return;
    }
    // A ring that spreads and fades, and a few droplets.
    scene.tweens.add({ targets: img, scale: b.scale * 1.5, alpha: 0, duration: 200, onComplete: () => img.destroy() });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.random();
      const d = scene.add.image(b.x, b.y, ART.bubble).setDepth(DEPTH + 9).setScale(0.18);
      scene.tweens.add({ targets: d, x: b.x + Math.cos(a) * b.r * 1.1, y: b.y + Math.sin(a) * b.r * 1.1 - 8,
        alpha: 0, duration: 320, onComplete: () => d.destroy() });
    }
    if (this.onScreen() || byAxolotl) sfx.chestBubblePop(b.kind === 'big');
  }
}
