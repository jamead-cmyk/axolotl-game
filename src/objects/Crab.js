// Crab.js: a red claw crab on the shore (design doc, section 9, "The shore and
// the bubble helmet"). Real red claw crabs are kept in paludariums, tanks that
// are half water, half land.
// - It scuttles sideways about its own stretch of land.
// - When the axolotl walks on the land close by, it raises its red claws (the
//   warning) for a moment, then scuttles over.
// - If its claws reach the axolotl, it pinches (PlayScene.onPinch): with a bubble
//   helmet on, that costs a quarter of the bubble meter; without one, a quarter heart.
// - After a pinch it scuttles off for a few seconds. It never goes in the water,
//   and the axolotl walks faster, so it can always get away.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { SHORE, CRAB } from '../config.js';
import { SHORE_ART, CRAB_H, CRAB_SCALE } from '../art/drawShore.js';
import { sfx } from '../systems/sounds.js';

export default class Crab {
  constructor(scene, cfg) {
    this.scene = scene;
    this.minX = Math.max(cfg.minX, SHORE.edgeX + 120);
    this.maxX = cfg.maxX;
    this.sprite = scene.add.image(cfg.x, 0, SHORE_ART.crab).setScale(CRAB_SCALE).setDepth(19).setOrigin(0.5, 1);
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.state = 'walk';     // walk, warn, chase, back
    this.stateTime = 0;
    this.turnIn = Phaser.Math.FloatBetween(2, 5);
    this.pauseLeft = 0;
    this.stepTime = 0;
    this.backOffTime = CRAB.backOff; // seconds it scuttles off after a pinch
    this.place();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y - CRAB_H * CRAB_SCALE * 0.4; }

  // Stand on the ground wherever it is.
  place() {
    this.sprite.y = this.scene.floorAt(this.sprite.x) + 3;
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
  }

  // After a pinch: scuttle away from the axolotl for a few seconds.
  backOff(ax) {
    this.dir = this.x < ax.x ? -1 : 1;
    this.setState('back');
  }

  // canSee: the axolotl is on the shore's land, and nothing protects it right now.
  // Returns true when its claws reach the axolotl (a pinch).
  update(dt, time, ax, canSee) {
    this.stateTime += dt;
    let speed = 0;
    const dx = ax.x - this.x;
    const near = canSee && Math.abs(dx) < CRAB.notice;
    let pinch = false;

    if (this.state === 'walk') {
      // Scuttle back and forth, with little pauses, like a real crab.
      this.turnIn -= dt;
      if (this.pauseLeft > 0) {
        this.pauseLeft -= dt;
      } else {
        speed = CRAB.walkSpeed;
        if (this.turnIn <= 0) {
          this.turnIn = Phaser.Math.FloatBetween(2, 5);
          this.pauseLeft = Phaser.Math.FloatBetween(0.4, 1.4);
          this.dir *= -1;
        }
      }
      if (near) {
        this.setState('warn');
        this.sprite.setTexture(SHORE_ART.crabUp);
        if (this.onScreen()) sfx.crabWarn();
        this.scene.effects.burst(ART.warning, this.x, this.y - 20, { scale: 1.2, alpha: 0, duration: 700 }, 17).setScale(0.4);
      }
    } else if (this.state === 'warn') {
      // Claws up, shaking a little: the warning.
      this.sprite.setAngle(Math.sin(time / 40) * 4);
      if (this.stateTime >= CRAB.warnTime) {
        this.sprite.setAngle(0);
        this.setState(canSee ? 'chase' : 'walk');
        this.sprite.setTexture(SHORE_ART.crab);
      }
    } else if (this.state === 'chase') {
      if (!canSee || this.stateTime > CRAB.chaseTime) {
        this.setState('walk');
      } else {
        this.dir = Math.sign(dx) || 1;
        speed = CRAB.chaseSpeed;
        // Close enough to pinch: its claws reach the axolotl's body.
        if (Math.abs(dx) < ax.halfWidth * 0.75 + CRAB.reach && Math.abs(ax.y - this.y) < 90) pinch = true;
      }
    } else if (this.state === 'back') {
      speed = CRAB.chaseSpeed * 0.8;
      if (this.stateTime >= this.backOffTime) this.setState('walk');
    }

    // Move sideways along the ground, inside its stretch of land.
    let x = this.x + this.dir * speed * dt;
    const minX = this.state === 'walk' ? this.minX : SHORE.edgeX + 60;
    const maxX = this.state === 'walk' ? this.maxX : SHORE.endX - 40;
    if (x < minX) { x = minX; this.dir = 1; }
    if (x > maxX) { x = maxX; this.dir = -1; }
    this.sprite.x = x;
    this.place();

    // Legs step while it moves.
    if (this.state !== 'warn') {
      if (speed > 0) {
        this.stepTime += dt * (speed / 18);
        this.sprite.setTexture(Math.floor(this.stepTime * 2) % 2 === 0 ? SHORE_ART.crab : SHORE_ART.crabStep);
        this.sprite.y -= Math.abs(Math.sin(this.stepTime * Math.PI)) * 2;
      } else {
        this.sprite.setTexture(SHORE_ART.crab);
      }
    }
    return pinch;
  }

  onScreen() {
    const view = this.scene.cameras.main.worldView;
    return this.x > view.left - 100 && this.x < view.right + 100;
  }
}
