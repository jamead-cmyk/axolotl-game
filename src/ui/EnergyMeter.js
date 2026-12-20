// EnergyMeter.js: the energy bar in the top-left corner, under the hearts (ui/Hearts.js).
// - The fill shows energy now.
// - The little flag shows how much energy the finale needs.
// - The bar turns gold and glows once there is enough.
// The bar gets longer as the axolotl grows (its maximum energy grows).

import { ART } from '../art/artList.js';
import { ENERGY } from '../config.js';
import { sfx } from '../systems/sounds.js';

const LEFT = 70;   // where the bar starts (room for the icon on the left)
const TOP = 72;    // under the four hearts
const HEIGHT = 30;
const PX_PER_ENERGY = 3.2;

export default class EnergyMeter {
  constructor(scene) {
    this.scene = scene;
    this.ready = false;

    // The glow sits behind the bar and pulses when there is enough energy.
    this.glow = scene.add.image(0, TOP + HEIGHT / 2, ART.energyGlow)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(99).setAlpha(0);
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(100);
    this.marker = scene.add.image(LEFT + ENERGY.finaleNeeded * PX_PER_ENERGY, TOP + HEIGHT / 2 - 6, ART.energyMarker)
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
      { x: 40, y: 64 }, { x: 28, y: 90 }, { x: 38, y: 90 },
      { x: 32, y: 108 }, { x: 50, y: 80 }, { x: 40, y: 80 }, { x: 46, y: 64 },
    ], true);

    // Frame
    const width = max * PX_PER_ENERGY;
    g.fillStyle(0x0b2a3a, 0.75);
    g.fillRoundedRect(LEFT - 4, TOP - 4, width + 8, HEIGHT + 8, 12);

    // Fill
    const ready = energy >= ENERGY.finaleNeeded;
    const fillWidth = Math.max(0, energy * PX_PER_ENERGY);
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
