// Hatchling.js: a small, light-colored baby turtle that just paddles around (design doc,
// section 9, "Snapping turtles"). It's harmless: it never chases, strikes,
// scares or eats anything, and the axolotl can swim right past it. Now and then
// it paddles up to the top for a breath of air, like a real turtle.
//
// Its picture is a swap-in drawing, public/assets/drawings/Critter_Hatchling.png
// (see DRAWINGS.md), facing right.

import Phaser from 'phaser';
import { LEVEL, HATCHLING } from '../config.js';
import { drawingKey, drawingSize } from '../art/drawings.js';

export const HATCHLING_DRAWING = 'Critter_Hatchling';

export default class Hatchling {
  constructor(scene, cfg) {
    this.scene = scene;
    this.area = cfg; // minX, maxX, minY, maxY: where it paddles about
    const key = drawingKey(scene, HATCHLING_DRAWING);
    const box = drawingSize(HATCHLING_DRAWING);
    const tex = scene.textures.get(key).getSourceImage();
    this.baseScale = Math.min(HATCHLING.size / Math.max(tex.width, 1),
      (HATCHLING.size * box.height / box.width) / Math.max(tex.height, 1));
    this.sprite = scene.add.image(cfg.x, cfg.y, key).setScale(this.baseScale).setDepth(17);
    this.speed = Phaser.Math.Between(HATCHLING.speed[0], HATCHLING.speed[1]);
    this.vel = new Phaser.Math.Vector2(0, 0);
    this.goal = new Phaser.Math.Vector2(cfg.x, cfg.y);
    this.facing = 1;
    this.breathLeft = 0;
    this.phase = Math.random() * 10;
    this.pickGoal();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  pickGoal() {
    const a = this.area;
    if (Math.random() < HATCHLING.breathChance) {
      // Up for air.
      this.goal.set(Phaser.Math.Clamp(this.x + Phaser.Math.Between(-120, 120), a.minX, a.maxX), LEVEL.waterY + 22);
      this.goingUp = true;
    } else {
      this.goal.set(Phaser.Math.Between(a.minX, a.maxX), Phaser.Math.Between(a.minY, a.maxY));
      this.goingUp = false;
    }
  }

  update(dt, time) {
    const s = this.sprite;
    const t = time / 1000 + this.phase;
    if (this.breathLeft > 0) {
      // Floating at the top for a breath, nose up.
      this.breathLeft -= dt;
      this.vel.scale(Math.exp(-4 * dt));
      if (this.breathLeft <= 0) this.pickGoal();
    } else {
      const want = new Phaser.Math.Vector2(this.goal.x - s.x, this.goal.y - s.y);
      const d = want.length();
      if (d < 14) {
        if (this.goingUp) this.breathLeft = Phaser.Math.FloatBetween(...HATCHLING.breathTime);
        else this.pickGoal();
      }
      if (d > this.speed) want.setLength(this.speed);
      const k = Math.min(1, 1.5 * dt);
      this.vel.x += (want.x - this.vel.x) * k;
      this.vel.y += (want.y - this.vel.y) * k;
    }
    if (Math.abs(this.vel.x) > 5) this.facing = Math.sign(this.vel.x);
    let x = s.x + this.vel.x * dt;
    let y = s.y + this.vel.y * dt;
    y = Phaser.Math.Clamp(y, LEVEL.waterY + 18, this.scene.floorAt(x) - 26);
    s.setPosition(x, y);
    // Busy little paddling: a quick wobble and squish, nose up at the surface.
    const paddle = Math.sin(t * 11);
    const noseUp = this.breathLeft > 0 ? -0.35 : 0;
    s.rotation = this.facing * (noseUp + Math.atan2(this.vel.y, Math.abs(this.vel.x) + 40) * 0.5) + paddle * 0.05;
    s.setScale(this.baseScale * this.facing * (1 + paddle * 0.03), this.baseScale * (1 - paddle * 0.03));
  }
}
