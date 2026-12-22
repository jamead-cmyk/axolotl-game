// effects.js: little one-off visual effects (splashes, sparkles, puffs).
// Each one adds a picture, animates it with a tween, then removes it.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { sfx } from './sounds.js';

export default class Effects {
  constructor(scene) {
    this.scene = scene;
  }

  // Add an image, animate it, and remove it when done.
  burst(key, x, y, tween, depth = 30) {
    const img = this.scene.add.image(x, y, key).setDepth(depth);
    this.scene.tweens.add({
      targets: img,
      ...tween,
      onComplete: () => img.destroy(),
    });
    return img;
  }

  splash(x, y) {
    this.burst(ART.splash, x, y - 30, { scaleX: 1.3, scaleY: 1.2, alpha: 0, duration: 450 }).setScale(0.5);
    sfx.splash();
  }

  trail(x, y, strong) {
    const img = this.burst(ART.dashTrail, x, y, {
      scale: strong ? 1.6 : 1.1,
      alpha: 0,
      duration: 350,
    }, 19).setScale(0.5);
    if (strong) img.setTint(0xffd23f);
  }

  // A rare shrimp's twinkle: one little sparkle that pops up and fades.
  twinkle(x, y) {
    const img = this.burst(ART.eatSparkle, x + Phaser.Math.Between(-14, 14), y + Phaser.Math.Between(-6, 6), {
      scale: 0.9,
      angle: 90,
      alpha: 0,
      y: y - 22,
      duration: 650,
      ease: 'Sine.easeOut',
    }, 16);
    img.setScale(0.25);
  }

  sparkle(x, y) {
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      this.burst(ART.eatSparkle, x, y, {
        x: x + Math.cos(angle) * 40,
        y: y + Math.sin(angle) * 40,
        angle: 90,
        alpha: 0,
        scale: 0.4,
        duration: 400,
      }).setScale(0.8);
    }
  }

  // The big gulp: the food shrinks and swirls into the mouth, and a ring of
  // little bubbles rushes in after it.
  suckIn(key, x, y, scale, mouthX, mouthY, facing) {
    const food = this.scene.add.image(x, y, key).setDepth(22).setScale(scale);
    this.scene.tweens.add({
      targets: food,
      x: mouthX,
      y: mouthY,
      scale: scale * 0.15,
      angle: 540 * facing,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => food.destroy(),
    });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const r = 70 + Math.random() * 30;
      const b = this.scene.add.image(mouthX + Math.cos(angle) * r, mouthY + Math.sin(angle) * r, ART.bubble)
        .setDepth(22).setScale(0.5).setAlpha(0.85);
      this.scene.tweens.add({
        targets: b,
        x: mouthX,
        y: mouthY,
        scale: 0.1,
        alpha: 0.2,
        duration: 240 + Math.random() * 60,
        ease: 'Quad.easeIn',
        onComplete: () => b.destroy(),
      });
    }
  }

  spitPuff(x, y, facing) {
    this.burst(ART.spitPuff, x + facing * 20, y, {
      x: x + facing * 60,
      scale: 1.2,
      alpha: 0,
      duration: 600,
    }).setScale(0.5);
  }

  // A shrimp's tail flick: a few tiny bubbles left behind where its tail was.
  shrimpFlick(x, y, dir) {
    for (let i = 0; i < 3; i++) {
      const bx = x - dir * (6 + i * 7);
      const by = y + (i - 1) * 5;
      this.burst(ART.bubble, bx, by, {
        y: by - 18 - i * 6,
        scale: 0.45,
        alpha: 0,
        duration: 450 + i * 80,
      }, 14).setScale(0.25);
    }
  }

  foodPop(x, y) {
    this.burst(ART.foodPop, x, y, { scale: 1.4, alpha: 0, duration: 300 }, 14).setScale(0.3);
    sfx.respawn();
  }

  growBurst(x, y) {
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      this.burst(ART.eatSparkle, x, y, {
        x: x + Math.cos(angle) * 110,
        y: y + Math.sin(angle) * 110,
        angle: 180,
        alpha: 0,
        duration: 800,
      }).setTint(i % 2 ? 0xff9ec4 : 0xfff3a0);
    }
    sfx.grow();
  }

  // The happy wiggle's sparkles (design doc, section 16, "Happy wiggle"):
  // little stars that hop off the axolotl. radius: about the axolotl's half
  // width, so they fit any size. superRare: more of them, in rainbow colors,
  // and they fly farther. Each color's star is drawn here once, in that color
  // (not tinted), so the colors come out clean on every device.
  happySparkle(x, y, radius, superRare) {
    const n = superRare ? 12 : 7;
    const colors = superRare
      ? [0xff6b6b, 0xffa94d, 0xffe14d, 0x6bea8a, 0x58c8ff, 0xb98cff]
      : [0xffe066, 0xff8fc0];
    const turn = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2;
      const from = radius * 0.45;
      const to = radius * (superRare ? 1.5 : 1.15);
      this.burst(happyStarKey(this.scene, colors[i % colors.length]), x + Math.cos(a) * from, y + Math.sin(a) * from * 0.7, {
        x: x + Math.cos(a) * to,
        y: y + Math.sin(a) * to * 0.7 - 20,
        angle: 180,
        alpha: 0,
        scale: superRare ? 0.85 : 0.65,
        duration: superRare ? 800 : 600,
        ease: 'Sine.easeOut',
      }, 22).setScale(0.35);
    }
  }

  // The log jam flies apart.
  breakApart(x, y, height) {
    for (let i = 0; i < 16; i++) {
      const startY = y - height / 2 + Math.random() * height;
      const piece = this.scene.add.image(x, startY, ART.breakPiece).setDepth(25);
      piece.rotation = Math.random() * Math.PI;
      this.scene.tweens.add({
        targets: piece,
        x: x + Phaser.Math.Between(60, 380),
        y: startY + Phaser.Math.Between(-160, 220),
        rotation: piece.rotation + Phaser.Math.FloatBetween(-6, 6),
        alpha: 0,
        duration: Phaser.Math.Between(700, 1300),
        ease: 'Cubic.easeOut',
        onComplete: () => piece.destroy(),
      });
    }
  }

  // A white burst when the axolotl gets a scare.
  // The slingshot hit a turtle (anywhere but head-on): a white ring that
  // pops out and a few little stars spinning off. Bigger when it's the third hit.
  bump(x, y, big) {
    const scene = this.scene;
    const ring = scene.add.graphics().setDepth(27).setPosition(x, y);
    ring.lineStyle(big ? 7 : 5, 0xffffff, 0.95);
    ring.strokeCircle(0, 0, 26);
    ring.setScale(0.5);
    scene.tweens.add({
      targets: ring, scale: big ? 2.6 : 1.9, alpha: 0, duration: big ? 520 : 380, ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    const n = big ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const dist = (big ? 90 : 60) + Math.random() * 20;
      this.burst(ART.eatSparkle, x, y, {
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        angle: 180,
        alpha: 0,
        scale: 0.5,
        duration: 480,
        ease: 'Sine.easeOut',
      }, 27).setScale(0.3).setTint(0xfff2a8);
    }
  }

  startle(x, y) {
    const fx = this.scene.add.image(x, y, ART.startle).setDepth(26).setScale(0.4);
    this.scene.tweens.add({
      targets: fx, scale: 1.3, alpha: 0, duration: 450, ease: 'Cubic.easeOut',
      onComplete: () => fx.destroy(),
    });
  }
}

// The happy wiggle's star: a four-point star in one color with a soft white
// halo, drawn in code the first time it's needed (FX_HappyStar_01_<color>).
function happyStarKey(scene, color) {
  const key = `FX_HappyStar_01_${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const star = (outer, inner) => {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: 24 + Math.cos(a) * r, y: 24 + Math.sin(a) * r });
    }
    return pts;
  };
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff, 0.35);
  g.fillPoints(star(23, 9), true);
  g.fillStyle(color, 1);
  g.fillPoints(star(18, 5), true);
  g.fillStyle(0xffffff, 0.9);
  g.fillPoints(star(7, 2), true);
  g.generateTexture(key, 48, 48);
  g.destroy();
  return key;
}
