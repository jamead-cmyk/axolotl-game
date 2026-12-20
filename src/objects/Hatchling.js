// Hatchling.js: a small, light-colored baby turtle that just paddles around (design doc,
// section 9, "Snapping turtles"). It's harmless: it never chases, strikes,
// scares or eats anything, and the axolotl can swim right past it. Now and then
// it paddles up to the top for a breath of air, like a real turtle. Once the
// axolotl is a juvenile, a hatchling it comes close to paddles quickly out of
// its way for a moment (farther for an adult; design doc, section 16, "Visible growth").
//
// It swims with a breaststroke of its webbed feet, like the snapping turtles
// (art/swimLegs.js). Its pictures are swap-in drawings in public/assets/drawings/
// (see DRAWINGS.md), facing right: Critter_Hatchling (body and head, no legs,
// 96 x 64 box) and Critter_Hatchling_FrontLeg and _BackLeg (a leg hanging down
// from its hip at the top middle, webbed foot at the bottom).

import Phaser from 'phaser';
import { LEVEL, HATCHLING, GROWN } from '../config.js';
import { drawingKey } from '../art/drawings.js';
import SwimLegs from '../art/swimLegs.js';

export const HATCHLING_DRAWING = 'Critter_Hatchling';
const BOX = { w: 96, h: 64 };             // the body drawing's box
const FRONT_HIP = { x: 58, y: 45 };       // where the legs join, in that box
const BACK_HIP = { x: 30, y: 45 };

export default class Hatchling {
  constructor(scene, cfg) {
    this.scene = scene;
    this.area = cfg; // minX, maxX, minY, maxY: where it paddles about
    const key = drawingKey(scene, HATCHLING_DRAWING);
    const tex = scene.textures.get(key).getSourceImage();
    const unit = HATCHLING.size / BOX.w;   // screen pixels per drawing pixel
    this.body = scene.add.image(0, 0, key);
    this.body.setScale(Math.min(HATCHLING.size / Math.max(tex.width, 1), (BOX.h * unit) / Math.max(tex.height, 1)));
    this.legs = new SwimLegs(scene, {
      front: { name: `${HATCHLING_DRAWING}_FrontLeg`, hip: FRONT_HIP, box: { w: 28, h: 32 } },
      back: { name: `${HATCHLING_DRAWING}_BackLeg`, hip: BACK_HIP, box: { w: 30, h: 30 } },
    }, BOX, unit);
    this.sprite = scene.add.container(cfg.x, cfg.y, [...this.legs.far, this.body, ...this.legs.near]).setDepth(17);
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

  update(dt, time, ax) {
    const s = this.sprite;
    const t = time / 1000 + this.phase;
    // A big axolotl close by: paddle out of its way.
    const shy = ax ? GROWN.hatchlingShy[ax.size || 0] : 0;
    if (shy && !this.fleeLeft && Phaser.Math.Distance.Between(s.x, s.y, ax.x, ax.y) < shy) {
      this.fleeLeft = GROWN.hatchlingFleeTime;
      this.breathLeft = 0;
      this.flee = new Phaser.Math.Vector2(s.x - ax.x, s.y - ax.y);
      if (this.flee.lengthSq() < 1) this.flee.set(1, 0);
      this.flee.setLength(GROWN.hatchlingFleeSpeed);
    }
    if (this.fleeLeft > 0) {
      this.fleeLeft = Math.max(0, this.fleeLeft - dt);
      const k = Math.min(1, 4 * dt);
      this.vel.x += (this.flee.x - this.vel.x) * k;
      this.vel.y += (this.flee.y - this.vel.y) * k;
      if (this.fleeLeft === 0) this.pickGoal();
    } else if (this.breathLeft > 0) {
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
    // Breaststroke with its webbed feet (slow treading while it floats for a
    // breath), a little bob with each push, nose up at the surface.
    this.legs.advance(dt, this.vel.length(), this.breathLeft > 0 ? 0.4 : undefined);
    const surge = this.legs.surgePx();
    this.body.x = surge;
    this.legs.layout(surge);
    const noseUp = this.breathLeft > 0 ? -0.35 : 0;
    s.rotation = this.facing * (noseUp + Math.atan2(this.vel.y, Math.abs(this.vel.x) + 40) * 0.5) + Math.sin(t * 2) * 0.03;
    s.setScale(this.facing, 1);
  }
}
