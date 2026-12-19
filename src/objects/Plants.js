// Plants.js: the hiding plants (design doc, section 9, "Hiding plants").
//
// Light green plants that grow on the sand and the stone piles and sway a
// little in the water: two kinds of Anubias (a small, round-leaved nana and a
// taller barteri with broad leaves) and a Java fern with long, narrow leaves.
// The axolotl swims in front of them. A double tap on a plant's middle (the
// middle 50% of its height), when a dash would reach it, tucks the axolotl in
// behind it with its head and tail tip showing (PlayScene does the tapping;
// Axolotl.js draws the peeking head and tail).
//
// Each plant is a swap-in drawing (public/assets/drawings/, see DRAWINGS.md):
// save a new picture over the file with the same name and the game uses it.

import Phaser from 'phaser';
import { PLANT } from '../config.js';
import { addDrawing } from '../art/drawings.js';

// The drawing for each kind of plant.
export const PLANT_KINDS = {
  anubiasNana: 'Plant_AnubiasNana',
  anubiasBarteri: 'Plant_AnubiasBarteri',
  javaFern: 'Plant_JavaFern',
};

const DEPTH_BEHIND = 14;   // behind the foods, turtles and axolotl
const DEPTH_HIDING = 20.5; // in front of the hiding axolotl (its head and tail are drawn on top, see Axolotl.js)
const SINK = 6;            // the root sits this far down into the sand

export class Plant {
  constructor(scene, cfg, index) {
    this.scene = scene;
    this.kind = cfg.kind;
    this.x = cfg.x;
    this.rootY = scene.floorAt(cfg.x) + SINK;
    this.image = addDrawing(scene, this.x, this.rootY, PLANT_KINDS[cfg.kind] || PLANT_KINDS.anubiasNana, PLANT.size)
      .setOrigin(0.5, 1).setDepth(DEPTH_BEHIND);
    this.baseScaleX = this.image.scaleX;
    this.baseScaleY = this.image.scaleY;
    this.phase = index * 1.7;   // each plant sways on its own beat
    this.rustleTime = 0;
  }

  get width() { return Math.abs(this.image.displayWidth); }
  get height() { return Math.abs(this.image.displayHeight); }

  // The middle 50% of its height, as a box (sway left out: it's only a few degrees).
  middleBox() {
    const h = this.height;
    const halfW = this.width * 0.5;
    return {
      left: this.x - halfW,
      right: this.x + halfW,
      top: this.rootY - h * PLANT.middleTo,
      bottom: this.rootY - h * PLANT.middleFrom,
    };
  }

  // Is this spot on the plant's middle?
  onMiddle(x, y) {
    const b = this.middleBox();
    return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  }

  // Is this spot anywhere on the plant?
  contains(x, y) {
    const halfW = this.width * 0.5;
    return x >= this.x - halfW && x <= this.x + halfW && y >= this.rootY - this.height && y <= this.rootY;
  }

  // How far a spot is from the plant's middle (0 when it's on it).
  distanceToMiddle(x, y) {
    const b = this.middleBox();
    const dx = Math.max(b.left - x, 0, x - b.right);
    const dy = Math.max(b.top - y, 0, y - b.bottom);
    return Math.hypot(dx, dy);
  }

  // Where a hiding axolotl sits: the plant's middle, moving with the sway.
  hideSpot() {
    const up = this.height * PLANT.hideSpot;
    const r = this.image.rotation;
    return new Phaser.Math.Vector2(this.x + Math.sin(r) * up, this.rootY - Math.cos(r) * up);
  }

  // In front of the axolotl (it's hiding here) or behind it.
  setInFront(front) {
    this.image.setDepth(front ? DEPTH_HIDING : DEPTH_BEHIND);
  }

  // A quick shake of the leaves (something pushed through them).
  rustle() {
    this.rustleTime = 0.5;
  }

  update(dt, time) {
    this.rustleTime = Math.max(0, this.rustleTime - dt);
    const t = time / 1000;
    const sway = Math.sin(t * Math.PI * 2 * PLANT.swaySpeed + this.phase) * PLANT.swayAngle;
    const shake = this.rustleTime > 0 ? Math.sin(t * 40) * 4 * (this.rustleTime / 0.5) : 0;
    this.image.setAngle(sway + shake);
    // The leaves breathe a little wider and narrower as they sway.
    const breathe = 1 + Math.sin(t * Math.PI * 2 * PLANT.swaySpeed * 0.8 + this.phase + 1) * 0.015;
    this.image.setScale(this.baseScaleX * breathe, this.baseScaleY);
  }
}

export default class Plants {
  constructor(scene, layout = []) {
    this.list = layout.map((cfg, i) => new Plant(scene, cfg, i));
  }

  update(dt, time) {
    for (const plant of this.list) plant.update(dt, time);
  }

  // The plant whose middle is at this spot (the nearest one if two overlap).
  middleAt(x, y) {
    const hits = this.list.filter((p) => p.onMiddle(x, y));
    hits.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    return hits[0] || null;
  }

  // The plant nearest a spot.
  nearest(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.list) {
      const d = p.distanceToMiddle(x, y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }
}
