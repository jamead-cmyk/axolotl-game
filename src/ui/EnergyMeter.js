// EnergyMeter.js: the energy bar in the very top-left corner, with the four
// hearts (ui/Hearts.js) in a row just to its right.
// - The fill shows energy now.
// - The little flag shows how much energy the finale needs.
// - The bar turns gold and glows once there is enough.
// The bar (lightning bolt included) is as long as the row of hearts beside it.
// As the axolotl grows its maximum energy grows, so the same bar
// holds more: each bit of energy takes a little less room, and the flag moves left.

import { ART } from '../art/artList.js';
import { ENERGY } from '../config.js';
import { sfx } from '../systems/sounds.js';

export const HUD_ROW_Y = 34;          // middle of the top row: energy bar, then hearts
const BOLT_LEFT = 22;                // the lightning bolt starts near the left edge
const LENGTH = 185;                  // bolt to frame end: as long as the row of four hearts
const LEFT = BOLT_LEFT + 34;         // where the bar's fill starts (room for the bolt)
export const BAR_RIGHT = BOLT_LEFT + LENGTH;  // the frame's right end (the hearts start after it)
const WIDTH = BAR_RIGHT - 4 - LEFT;  // the fill's full length
const HEIGHT = 30;
const TOP = HUD_ROW_Y - HEIGHT / 2;

export default class EnergyMeter {
  constructor(scene) {
    this.scene = scene;
    this.ready = false;

    // The glow sits behind the bar and pulses when there is enough energy.
    this.glow = scene.add.image(0, TOP + HEIGHT / 2, ART.energyGlow)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(99).setAlpha(0);
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(100);
    // (The flag pole sits a little high so it stays on screen at the very top.)
    this.marker = scene.add.image(LEFT + WIDTH * 0.7, HUD_ROW_Y - 4, ART.energyMarker)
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
      { x: BOLT_LEFT + 12, y: TOP - 8 }, { x: BOLT_LEFT, y: TOP + 18 }, { x: BOLT_LEFT + 10, y: TOP + 18 },
      { x: BOLT_LEFT + 4, y: TOP + 36 }, { x: BOLT_LEFT + 22, y: TOP + 8 }, { x: BOLT_LEFT + 12, y: TOP + 8 },
      { x: BOLT_LEFT + 18, y: TOP - 8 },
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

    // (A little narrower than the bar's surroundings, so it doesn't spill far onto the hearts.)
    this.glow.setDisplaySize(width + 100, 100).setX(LEFT - 50);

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
