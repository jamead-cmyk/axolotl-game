// Hints.js: a cartoon hand that shows each gesture, so no reading is needed.
//   guide - press, hold and drag
//   tap   - two quick taps
//   sling - press on the axolotl, pull back, let go
// A hint goes away once the player has done that gesture.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';

const CYCLE = { guide: 2.4, tap: 1.8, sling: 2.8 }; // seconds per loop

export default class Hints {
  constructor(scene, axolotl) {
    this.scene = scene;
    this.axolotl = axolotl;
    this.current = null;
    this.learned = new Set();
    this.clock = 0;

    // The fingertip is near the top of the hand picture, so put the origin there.
    this.hand = scene.add.image(0, 0, ART.hintGuide).setOrigin(0.5, 0.08).setDepth(90).setVisible(false);
    this.arrow = scene.add.image(0, 0, ART.finishArrow).setDepth(89).setVisible(false);
  }

  show(name) {
    if (this.learned.has(name) || this.current === name) return;
    this.current = name;
    this.clock = 0;
    this.anchor = null;
    const keys = { guide: ART.hintGuide, tap: ART.hintTap, sling: ART.hintSlingshot };
    this.hand.setTexture(keys[name]).setVisible(true);
  }

  hide() {
    this.current = null;
    this.hand.setVisible(false);
    this.arrow.setVisible(false);
  }

  // The player did it: stop showing this hint for the rest of the level.
  learn(name) {
    this.learned.add(name);
    if (this.current === name) this.hide();
  }

  update(dt) {
    if (!this.current) return;
    const cycle = CYCLE[this.current];
    const before = this.clock % cycle;
    this.clock += dt;
    const p = (this.clock % cycle) / cycle;          // 0..1 through the loop
    const newLoop = (this.clock % cycle) < before || !this.anchor;
    const ax = this.axolotl;
    const hand = this.hand;
    const lerp = Phaser.Math.Linear;

    if (this.current === 'guide') {
      // Press near the axolotl, hold, drag up and to the right, let go.
      if (newLoop) this.anchor = new Phaser.Math.Vector2(ax.x + 70, ax.y + 30);
      const a = this.anchor;
      const move = Phaser.Math.Clamp((p - 0.15) / 0.6, 0, 1);
      hand.setPosition(lerp(a.x, a.x + 230, move), lerp(a.y, a.y - 60, move));
      hand.setScale(p < 0.15 ? lerp(1, 0.85, p / 0.15) : p < 0.75 ? 0.85 : 1);
      hand.setAlpha(p > 0.85 ? lerp(1, 0, (p - 0.85) / 0.15) : 1);
    }

    if (this.current === 'tap') {
      // Two quick taps a little in front of the axolotl, with a ripple each time.
      if (newLoop) {
        this.anchor = new Phaser.Math.Vector2(ax.x + 240, ax.y - 40);
        this.tapped = [false, false];
      }
      const a = this.anchor;
      hand.setPosition(a.x, a.y).setAlpha(p > 0.8 ? 0 : 1);
      const down = (p > 0.1 && p < 0.18) || (p > 0.35 && p < 0.43);
      hand.setScale(down ? 0.8 : 1);
      [0.12, 0.37].forEach((at, i) => {
        if (p > at && !this.tapped[i]) {
          this.tapped[i] = true;
          this.scene.effects.burst(ART.foodPop, a.x, a.y, { scale: 1.6, alpha: 0, duration: 400 }, 89).setScale(0.4);
        }
      });
    }

    if (this.current === 'sling') {
      // Press on the axolotl, pull back away from the finish, let go. An arrow shows where it goes.
      const pull = Phaser.Math.Clamp((p - 0.15) / 0.45, 0, 1);
      hand.setPosition(ax.x - 170 * pull, ax.y + 40 * pull);
      hand.setScale(p < 0.15 ? lerp(1, 0.85, p / 0.15) : p < 0.62 ? 0.85 : 1);
      hand.setAlpha(p > 0.62 && p < 0.9 ? 0.3 : p >= 0.9 ? 0 : 1);
      this.arrow.setVisible(pull > 0 && p < 0.75)
        .setPosition(ax.x + 90 + 90 * pull, ax.y)
        .setScale(0.6 + pull * 0.8)
        .setAlpha(p < 0.62 ? 1 : 0.5);
    } else {
      this.arrow.setVisible(false);
    }
  }
}
