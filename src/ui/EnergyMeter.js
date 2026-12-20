// EnergyMeter.js: the energy bar in the top-left corner, under the hearts (ui/Hearts.js).
// - The fill shows energy now.
// - The little flag shows how much energy the finale needs.
// - The bar turns gold and glows once there is enough.
// The bar (lightning bolt included) is exactly as long as the row of hearts
// above it. As the axolotl grows its maximum energy grows, so the same bar
// holds more: each bit of energy takes a little less room, and the flag moves left.

import { ART } from '../art/artList.js';
import { ENERGY } from '../config.js';
import { ROW_LEFT, ROW_RIGHT } from './Hearts.js';
import { sfx } from '../systems/sounds.js';

const BOLT_LEFT = ROW_LEFT;          // the lightning bolt starts where the first heart starts
const LEFT = ROW_LEFT + 34;          // where the bar's fill starts (room for the bolt)
const WIDTH = ROW_RIGHT - 4 - LEFT;  // the fill's full length: the frame ends where the last heart ends
const TOP = 72;    // under the four hearts
const HEIGHT = 30;

export default class EnergyMeter {
  constructor(scene) {
    this.scene = scene;
    this.ready = false;

    // The glow sits behind the bar and pulses when there is enough energy.
    this.glow = scene.add.image(0, TOP + HEIGHT / 2, ART.energyGlow)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(99).setAlpha(0);
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(100);
    this.marker = scene.add.image(LEFT + WIDTH * 0.7, TOP + HEIGHT / 2 - 6, ART.energyMarker)
      .setScrollFactor(0).setDepth(101);

    this.glowTween = scene.tweens.add({
      targets: this.glow, alpha: { from: 0.4, to: 1 }, duration: 600, yoyo: true, repeat: -1, paused: true,
    });
  }

  set(energy, max) {
    const g = this.graphics;
    g.clear();

    // Energy icon: a little lightning bolt.
    g.fillStyle(0xffd23f, 1);
    g.fillPoints([
      { x: BOLT_LEFT + 12, y: 64 }, { x: BOLT_LEFT, y: 90 }, { x: BOLT_LEFT + 10, y: 90 },
      { x: BOLT_LEFT + 4, y: 108 }, { x: BOLT_LEFT + 22, y: 80 }, { x: BOLT_LEFT + 12, y: 80 }, { x: BOLT_LEFT + 18, y: 64 },
    ], true);

    // Frame
    const width = WIDTH;
    const perEnergy = WIDTH / max;
    this.marker.setX(LEFT + Math.min(1, ENERGY.finaleNeeded / max) * WIDTH);
    g.fillStyle(0x0b2a3a, 0.75);
    g.fillRoundedRect(LEFT - 4, TOP - 4, width + 8, HEIGHT + 8, 12);

    // Fill
    const ready = energy >= ENERGY.finaleNeeded;
    const fillWidth = Math.max(0, Math.min(energy, max) * perEnergy);
    if (fillWidth > 2) {
      g.fillStyle(ready ? 0xffd23f : 0x4fd1c5, 1);
      g.fillRoundedRect(LEFT, TOP, fillWidth, HEIGHT, 9);
    }
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeRoundedRect(LEFT - 4, TOP - 4, width + 8, HEIGHT + 8, 12);

    this.glow.setDisplaySize(width + 140, 110).setX(LEFT - 70);

    // Glow on, with a happy chime, the moment there is enough.
    if (ready && !this.ready) {
      sfx.ready();
      this.glowTween.resume();
    } else if (!ready && this.ready) {
      this.glowTween.pause();
      this.glow.setAlpha(0);
    }
    this.ready = ready;
  }

  // Wiggle the flag, to point out that the finale needs more energy.
  flashMarker() {
    this.scene.tweens.add({ targets: this.marker, scale: 1.6, duration: 150, yoyo: true, repeat: 2 });
  }
}
