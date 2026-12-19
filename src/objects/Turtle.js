// Turtle.js: a baby snapping turtle, the threat in level 1.
//
// It's cartoony and a bit grumpy, never scary, and it can't hurt the axolotl.
// It follows the design's threat rules:
//   - Fair warning: when it notices the axolotl, it stops, makes ripple rings
//     and a two-note "uh-oh" sound before it swims over. A quick player can
//     swim away or hide first.
//   - The scare: if it gets almost touching, the axolotl startles and dashes
//     away on its own, losing a little energy (PlayScene.onScare does this).
//   - Short reset: after a scare it swims away for a few seconds.
//   - Hiding: inside a flower pot, or behind a hiding plant, the axolotl
//     can't be seen. Behind a plant, nearby turtles also swim away.
//
// Its "moods" (states):
//   patrol  - paddling slowly around its part of the tank
//   warn    - noticed the axolotl: ripples and sound, not moving yet
//   chase   - swimming toward the axolotl (much slower than the axolotl)
//   backoff - swimming away after a scare or after giving up

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { LEVEL, THREAT } from '../config.js';
import { sfx } from '../systems/sounds.js';

const SCALE = 0.8;        // the placeholder picture is 200 x 120
const RADIUS = 52;        // roughly how big its body is, for "almost touching"

export default class Turtle {
  constructor(scene, cfg) {
    this.scene = scene;
    this.area = cfg; // minX, maxX, minY, maxY: where it likes to be
    this.sprite = scene.add.image(cfg.x, cfg.y, ART.turtle).setScale(SCALE).setDepth(18);
    this.vel = new Phaser.Math.Vector2(0, 0);
    this.goal = new Phaser.Math.Vector2(cfg.x, cfg.y);
    this.state = 'patrol';
    this.timer = 0;
    this.ringTimer = 0;
    this.facing = 1;
    this.pickGoal();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
  get radius() { return RADIUS; }

  setState(state, seconds = 0) {
    this.state = state;
    this.timer = seconds;
  }

  pickGoal() {
    const a = this.area;
    this.goal.set(Phaser.Math.Between(a.minX, a.maxX), Phaser.Math.Between(a.minY, a.maxY));
  }

  // Can it see the axolotl? Not when it's hiding in a pot or out of the water.
  canSee(ax, hidden) {
    if (hidden) return false;
    if (ax.mode === 'land' || ax.mode === 'air' || ax.mode === 'flop') return false;
    if (ax.y < LEVEL.waterY) return false;
    // Only around its own part of the tank.
    const a = this.area;
    if (ax.x < a.minX - 250 || ax.x > a.maxX + 250) return false;
    return true;
  }

  // The gap between the turtle and the axolotl, edge to edge.
  gapTo(ax) {
    return Phaser.Math.Distance.Between(this.x, this.y, ax.x, ax.y) - RADIUS - ax.halfWidth * 0.6;
  }

  update(dt, time, ax, hidden) {
    this.timer -= dt;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, ax.x, ax.y);
    const sees = this.canSee(ax, hidden);

    switch (this.state) {
      case 'patrol':
        this.swimTo(this.goal.x, this.goal.y, THREAT.patrolSpeed, dt);
        if (Phaser.Math.Distance.Between(this.x, this.y, this.goal.x, this.goal.y) < 30) this.pickGoal();
        if (sees && dist < THREAT.noticeRadius) {
          // Fair warning first.
          this.setState('warn', THREAT.warnTime);
          this.ringTimer = 0;
          this.facing = Math.sign(ax.x - this.x) || 1;
          sfx.warn();
        }
        break;

      case 'warn':
        this.vel.scale(Math.exp(-6 * dt));
        this.move(dt);
        this.ringTimer -= dt;
        if (this.ringTimer <= 0) {
          this.ringTimer = 0.3;
          this.ripple();
        }
        if (!sees) this.setState('patrol');
        else if (this.timer <= 0) this.setState('chase', THREAT.giveUpTime);
        break;

      case 'chase':
        this.swimTo(ax.x, ax.y, THREAT.chaseSpeed, dt);
        // A soft paddling pulse that gets louder as it gets closer.
        this.paddleTimer = (this.paddleTimer || 0) - dt;
        if (this.paddleTimer <= 0) {
          this.paddleTimer = 0.5;
          sfx.paddle(Phaser.Math.Clamp(1 - dist / (THREAT.noticeRadius * 1.5), 0, 1));
        }
        // Gives up if the axolotl hides, gets away, or after a while.
        if (!sees || dist > THREAT.noticeRadius * 1.5 || this.timer <= 0) {
          this.backOff(ax, 2.5);
        }
        break;

      case 'backoff':
        this.move(dt);
        this.vel.scale(Math.exp(-0.6 * dt));
        if (this.timer <= 0) {
          this.pickGoal();
          this.setState('patrol');
        }
        break;
    }

    this.keepInArea(dt);
    this.animate(time);

    // Almost touching? (Only while it's paying attention, and never during the reset.)
    const scared = (this.state === 'chase' || this.state === 'warn' || this.state === 'patrol') &&
      sees && this.gapTo(ax) < THREAT.scareDistance;
    return scared;
  }

  // After a scare (or giving up): swim away for a few seconds.
  backOff(ax, seconds) {
    const away = new Phaser.Math.Vector2(this.x - ax.x, this.y - ax.y);
    if (away.length() < 1) away.set(1, 0);
    away.setLength(THREAT.chaseSpeed * 1.2);
    this.vel.copy(away);
    if (Math.abs(away.x) > 1) this.facing = Math.sign(away.x);
    this.setState('backoff', seconds);
  }

  // The axolotl hid in a plant (design doc, section 9, "Hiding plants"): it
  // loses track of it and paddles off, out of the area, for a while.
  leave(ax, seconds, speed) {
    this.backOff(ax, seconds);
    this.vel.setLength(speed);
  }

  swimTo(tx, ty, speed, dt) {
    const want = new Phaser.Math.Vector2(tx - this.x, ty - this.y);
    if (want.length() > speed) want.setLength(speed);
    const catchUp = Math.min(1, 2 * dt);
    this.vel.x += (want.x - this.vel.x) * catchUp;
    this.vel.y += (want.y - this.vel.y) * catchUp;
    if (Math.abs(this.vel.x) > 8) this.facing = Math.sign(this.vel.x);
    this.move(dt);
  }

  move(dt) {
    this.sprite.x += this.vel.x * dt;
    this.sprite.y += this.vel.y * dt;
  }

  // Stay in the water, above the sand, and not too far from home.
  keepInArea() {
    const s = this.sprite;
    const a = this.area;
    s.x = Phaser.Math.Clamp(s.x, a.minX - 300, a.maxX + 300);
    s.x = Phaser.Math.Clamp(s.x, LEVEL.bankEndX + 150, LEVEL.width - 60);
    const top = LEVEL.waterY + 50;
    const bottom = this.scene.floorAt(s.x) - 40;
    s.y = Phaser.Math.Clamp(s.y, top, bottom);
  }

  // The warning cue: a ring that spreads out and fades.
  ripple() {
    const ring = this.scene.add.image(this.x, this.y, ART.warning).setDepth(17).setScale(0.5).setAlpha(0.9);
    this.scene.tweens.add({
      targets: ring, scale: 2.2, alpha: 0, duration: 700, ease: 'Sine.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  animate(time) {
    const s = this.sprite;
    s.setFlipX(this.facing < 0);
    // Paddling bob; a nervous little shake while it warns.
    const bob = Math.sin(time / 260) * 0.05;
    s.rotation = this.state === 'warn' ? Math.sin(time / 40) * 0.06 : bob;
    const puff = this.state === 'warn' ? 1.08 : 1;
    s.setScale(SCALE * puff, SCALE * (1 + Math.sin(time / 200) * 0.02));
    s.setAlpha(this.state === 'backoff' ? 0.75 : 1);
  }
}
