// Turtle.js: a baby snapping turtle, the threat in level 1.
//
// It's cartoony and a bit grumpy, never scary, and it can't hurt the axolotl.
// It follows the design's threat rules (design doc, section 9):
//   - Fair warning: when it notices the axolotl, it stops, makes ripple rings
//     and a two-note "uh-oh" sound before it swims over. A quick player can
//     swim away or hide first.
//   - The strike: like a real snapping turtle, it pulls its head back for a
//     moment, then shoots its neck out with its jaws open and snaps them shut.
//     Pulling back is the tell, so a quick player can still dodge.
//   - The scare: if the snap reaches the axolotl, or the turtle gets almost
//     touching, the axolotl startles and dashes away on its own, losing a
//     little energy (PlayScene.onScare does this).
//   - Short reset: after a scare it swims away for a few seconds.
//   - Hiding: inside a flower pot, or behind a hiding plant, the axolotl
//     can't be seen. Behind a plant, nearby turtles also swim away.
//   - Size (design doc, section 16, "Visible growth"): a juvenile axolotl gets
//     a slower, shorter chase; an adult gets the warning, then the turtle swims
//     off instead of chasing (it never strikes at an adult; bumping into it
//     still startles the axolotl).
//   - Food: it also goes after good and bad foods that come close enough, and
//     snaps them up (they come back later, like any eaten food). The axolotl
//     comes first: if it notices the axolotl, it forgets the food.
//   - The "?" (December 22, 2026): before it notices the axolotl, a "?" over it
//     fills up, faster the closer the axolotl is; full, it notices ("!" during
//     the warning). A sneaking axolotl is noticed from only half as far, and
//     the "?" fills much more slowly (design doc, section 2, "Sneak").
//   - Fighting back: a big dart (a flick or a double tap) that rams it anywhere but its
//     face (underneath, behind or from the side) is a hit. It gets knocked along, goes a shade darker and
//     swims off for a moment; the third hit sends it away for good (for the
//     rest of that level run). Head-on is no hit: that's the usual bite.
//
// Its "moods" (states):
//   patrol  - paddling around its part of the tank
//   hunt    - going after a food it noticed
//   warn    - noticed the axolotl: ripples and sound, not moving yet
//   chase   - swimming toward the axolotl (slower than the axolotl)
//   backoff - swimming away after a scare or after giving up (or after a hit)
//   leave   - hit three times: swimming away for good

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { LEVEL, THREAT, EAT, BAD, GROWN, SNEAK } from '../config.js';
import { sfx } from '../systems/sounds.js';
import TurtleLook from '../art/turtleLook.js';

const SCALE = 0.8;        // the drawings' boxes are drawn at this size
const RADIUS = 52;        // roughly how big its body is, for "almost touching"
const ST = THREAT.strike;
const DH = THREAT.dashHit;

// Can a turtle go after this food? Foods in the water only, and never a rare
// find, the gift bubble, anything found once or a food in a trap bubble.
export function turtleCanEat(item) {
  if (!item.alive || item.captured || item.trapped) return false; // (a food in a trap bubble is the axolotl's)
  const info = item.info;
  if (info.rare || info.gift || info.once || info.land) return false;
  if (!item.sprite.visible) return false;
  return item.sprite.y > LEVEL.waterY + 30;
}

export default class Turtle {
  constructor(scene, cfg) {
    this.scene = scene;
    this.area = cfg; // minX, maxX, minY, maxY: where it likes to be
    this.look = new TurtleLook(scene, cfg.x, cfg.y, SCALE, 18);
    this.look.neckLen = ST.restNeck;
    this.vel = new Phaser.Math.Vector2(0, 0);
    this.goal = new Phaser.Math.Vector2(cfg.x, cfg.y);
    this.state = 'patrol';
    this.timer = 0;
    this.ringTimer = 0;
    this.scanTimer = Math.random() * 0.3;
    this.facing = 1;
    this.prey = null;        // the food it's going after
    this.strike = null;      // the strike under way, if any
    this.strikeWait = 0;     // seconds before it can strike again
    this.hits = 0;           // big dart hits anywhere but head-on (three and it leaves)
    this.hitWait = 0;        // seconds before it can be hit again
    this.ouch = 0;           // the wobble after a hit (1 = just hit, fades to 0)
    this.gone = false;       // swam away for good: PlayScene takes it out of the level
    this.hold = false;       // (?show=dashhit only: stay put, facing holdFacing, unless knocked or leaving)
    this.aware = 0;          // 0..1: the "?" filling up; at 1 it notices the axolotl
    this.mark = scene.add.graphics().setDepth(31);       // the "?" bubble over it
    this.markText = scene.add.text(0, 0, '?', {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '40px', color: '#ffffff',
      stroke: '#3b2a12', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(32).setVisible(false);
    this.pickGoal();
  }

  get x() { return this.look.x; }
  get y() { return this.look.y; }
  get radius() { return RADIUS; }
  get striking() { return Boolean(this.strike); }

  setState(state, seconds = 0) {
    this.state = state;
    this.timer = seconds;
    if (state !== 'hunt') this.prey = null;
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
    if (ax.x < a.minX - THREAT.lookAround || ax.x > a.maxX + THREAT.lookAround) return false;
    return true;
  }

  // The gap between the turtle and the axolotl, edge to edge.
  gapTo(ax) {
    return Phaser.Math.Distance.Between(this.x, this.y, ax.x, ax.y) - RADIUS - ax.halfWidth * 0.6;
  }

  update(dt, time, ax, hidden) {
    this.timer -= dt;
    this.strikeWait -= dt;
    this.hitWait -= dt;
    this.ouch = Math.max(0, this.ouch - dt * 1.6);
    if (this.state === 'leave') {
      this.updateLeave(dt, time);
      return false;
    }
    const dist = Phaser.Math.Distance.Between(this.x, this.y, ax.x, ax.y);
    const sees = this.canSee(ax, hidden);
    this.sees = sees;
    let scared = false;

    // Noticing the axolotl beats everything but a strike under way. First the
    // "?" fills up (faster the closer it is); full, it notices. A sneaking
    // axolotl is noticed from only half as far, and the "?" fills slowly.
    const range = THREAT.noticeRadius * (ax.sneaking ? SNEAK.turtleNotice : 1);
    const looking = (this.state === 'patrol' || this.state === 'hunt') && !this.strike && !this.hold;
    if (looking && sees && dist < range) {
      const fill = ax.sneaking ? THREAT.awareFillSneak : THREAT.awareFill;
      const near = 1 + 2 * (1 - dist / range); // up to 3 times faster right next to it
      this.aware = Math.min(1, this.aware + (dt / fill) * near);
    } else if (looking || this.state === 'backoff' || this.state === 'leave') {
      this.aware = Math.max(0, this.aware - dt / THREAT.awareFade);
    }
    const notice = () => {
      if (sees && dist < range && this.aware >= 1) {
        this.setState('warn', THREAT.warnTime);
        this.ringTimer = 0;
        this.facing = Math.sign(ax.x - this.x) || 1;
        sfx.warn();
        return true;
      }
      return false;
    };

    // (?show=dashhit: it waits in place so big darts can be aimed at it.)
    const held = this.hold && this.state !== 'backoff';
    if (held) {
      this.vel.scale(Math.exp(-6 * dt));
      this.move(dt);
      this.facing = this.holdFacing || 1;
    }

    if (!held) switch (this.state) {
      case 'patrol':
        if (!this.strike) this.swimTo(this.goal.x, this.goal.y, THREAT.patrolSpeed, dt);
        if (Phaser.Math.Distance.Between(this.x, this.y, this.goal.x, this.goal.y) < 30) this.pickGoal();
        if (!this.strike && !notice()) this.lookForFood(dt);
        break;

      case 'hunt': {
        const item = this.prey;
        if (!this.strike) {
          if (notice()) break;
          if (!item || !turtleCanEat(item) || this.timer <= 0 || !this.inReachOfHome(item.sprite.x)) {
            this.pickGoal();
            this.setState('patrol');
            break;
          }
          // Swim to where the food would be just ahead of its beak.
          const side = Math.sign(item.sprite.x - this.x) || this.facing;
          const ahead = this.look.attach.x + ST.restNeck + this.look.headLen * 0.6;
          this.swimTo(item.sprite.x - side * ahead, item.sprite.y - this.look.attach.y, THREAT.chaseSpeed, dt);
          if (this.inStrikeReach(item.sprite.x, item.sprite.y)) this.startStrike({ item });
        }
        break;
      }

      case 'warn':
        this.vel.scale(Math.exp(-6 * dt));
        this.move(dt);
        this.ringTimer -= dt;
        if (this.ringTimer <= 0) {
          this.ringTimer = 0.3;
          this.ripple();
        }
        if (!sees) this.setState('patrol');
        else if (this.timer <= 0) {
          // Too big to bother with: at its full size for the level (December 30,
          // 2026), the axolotl just gets a look, then the turtle swims off.
          if (ax.atLevelMax) this.backOff(ax, 2.5, THREAT.patrolSpeed * 1.4);
          else this.setState('chase', THREAT.giveUpTime * this.chaseShare(ax, 'giveUp'));
        }
        break;

      case 'chase':
        if (!this.strike) {
          this.swimTo(ax.x, ax.y, THREAT.chaseSpeed * this.chaseShare(ax, 'speed'), dt);
          if (sees && this.inStrikeReach(ax.x, ax.y)) this.startStrike({ axolotl: ax });
        }
        // A soft paddling pulse that gets louder as it gets closer.
        this.paddleTimer = (this.paddleTimer || 0) - dt;
        if (this.paddleTimer <= 0) {
          this.paddleTimer = 0.5;
          sfx.paddle(Phaser.Math.Clamp(1 - dist / (THREAT.noticeRadius * 1.5), 0, 1));
        }
        // Gives up if the axolotl hides, gets away, or after a while: it goes back
        // to paddling about its own part of the tank (not racing away, which read
        // as running from the axolotl; December 30, 2026). Only a dart hit, a bite
        // or hiding sends it swimming off.
        if (!this.strike && (!sees || dist > THREAT.noticeRadius * 1.5 || this.timer <= 0)) {
          this.pickGoal();
          this.setState('patrol');
          this.aware = 0.3; // (still close: it can notice again, after a moment)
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

    if (this.strike) {
      // It stays nearly still while it strikes.
      this.vel.scale(Math.exp(-6 * dt));
      this.move(dt);
      if (this.updateStrike(dt, ax)) scared = true;
    }

    this.keepInArea(dt);
    this.animate(time, dt);

    // Almost touching? (Only while it's paying attention, and never during the reset.)
    if ((this.state === 'chase' || this.state === 'warn' || this.state === 'patrol' || this.state === 'hunt') &&
      sees && this.gapTo(ax) < THREAT.scareDistance) scared = true;
    return scared;
  }

  // Patrolling: every so often, look for the nearest food that's close enough.
  lookForFood(dt) {
    this.scanTimer -= dt;
    if (this.scanTimer > 0 || this.strikeWait > 0) return;
    this.scanTimer = 0.3;
    const foods = this.scene.foods;
    if (!foods) return;
    let best = null;
    let bestD = THREAT.foodNotice;
    for (const item of foods.items) {
      if (!turtleCanEat(item) || !this.inReachOfHome(item.sprite.x)) continue;
      const d = Phaser.Math.Distance.Between(this.x, this.y, item.sprite.x, item.sprite.y);
      if (d < bestD) { best = item; bestD = d; }
    }
    if (best) {
      this.setState('hunt', THREAT.huntTime);
      this.prey = best;
    }
  }

  inReachOfHome(x) {
    return x > this.area.minX - 300 && x < this.area.maxX + 300;
  }

  // Where its neck would have to point (and how far) to reach a spot, from where it is now.
  aimAt(tx, ty) {
    const a = this.look.attachWorld();
    const dx = (tx - a.x) * this.facing;
    const dy = ty - a.y;
    const angle = Math.atan2(dy, dx);
    const need = Math.hypot(dx, dy) - this.look.headLen * 0.85;
    return { dx, angle, need };
  }

  // In front of it, not too far up or down, and close enough for the neck to reach?
  inStrikeReach(tx, ty) {
    if (this.strikeWait > 0) return false;
    const aim = this.aimAt(tx, ty);
    return aim.dx > 0 && Math.abs(aim.angle) <= ST.maxAngle && aim.need <= ST.maxNeck;
  }

  // target: { item } for a food, or { axolotl } for the axolotl.
  startStrike(target) {
    this.strike = { t: 0, target, need: ST.restNeck, angle: 0, hit: null, checked: false };
  }

  // The strike, step by step. Returns true at the moment the snap reaches the axolotl.
  updateStrike(dt, ax) {
    const s = this.strike;
    const look = this.look;
    // (The ?show=turtles preview plays strikes slowly, so a screenshot can catch them.)
    s.t += dt / (this.strikeSlowdown || 1);
    const t1 = ST.cock;
    const t2 = t1 + ST.shoot;
    const t3 = t2 + ST.snap;
    const t4 = t3 + ST.hold;
    const t5 = t4 + ST.back;
    const target = s.target ? (s.target.item ? s.target.item.sprite : s.target.axolotl) : null;
    let scared = false;

    if (s.t < t1) {
      // Pull the head back in and aim (still following the target).
      if (target) {
        const aim = this.aimAt(target.x, target.y);
        s.angle = Phaser.Math.Clamp(aim.angle, -ST.maxAngle, ST.maxAngle);
        s.need = Phaser.Math.Clamp(aim.need, ST.restNeck, ST.maxNeck);
      }
      const k = s.t / t1;
      look.neckLen = Phaser.Math.Linear(ST.restNeck, 0, k);
      look.angle = Phaser.Math.Linear(0, s.angle, k * 0.5);
      look.lean = -5 * k;
      look.open = false;
    } else if (s.t < t2) {
      // Shoot! The neck flies out with the jaws open.
      if (!s.shot) {
        s.shot = true;
        sfx.lunge();
      }
      const k = Phaser.Math.Easing.Quadratic.Out((s.t - t1) / ST.shoot);
      look.neckLen = Phaser.Math.Linear(0, s.need, k);
      look.angle = s.angle;
      look.lean = Phaser.Math.Linear(-5, 6, k);
      look.open = true;
    } else if (s.t < t3) {
      // Snap the jaws shut: did it get what it went for?
      look.neckLen = s.need;
      look.angle = s.angle;
      look.lean = 6;
      look.open = false;
      if (!s.checked) {
        s.checked = true;
        scared = this.checkBite(ax);
      }
    } else if (s.t < t4) {
      look.neckLen = s.need + Math.sin((s.t - t3) * 60) * 1.5; // a little shake, neck out
    } else if (s.t < t5) {
      // Slowly pull the head back in.
      const k = Phaser.Math.Easing.Sine.InOut((s.t - t4) / ST.back);
      look.neckLen = Phaser.Math.Linear(s.need, ST.restNeck, k);
      look.angle = Phaser.Math.Linear(s.angle, 0, k);
      look.lean = Phaser.Math.Linear(6, 0, k);
    } else {
      look.neckLen = ST.restNeck;
      look.angle = 0;
      look.lean = 0;
      this.strike = null;
      this.strikeWait = ST.cooldown;
      if (this.state === 'hunt') {
        this.pickGoal();
        this.setState('patrol');
      }
    }
    return scared;
  }

  // The jaws just snapped shut at the beak tip.
  checkBite(ax) {
    const s = this.strike;
    const mouth = this.look.mouthWorld();
    const scene = this.scene;
    const onScreen = scene.cameras.main.worldView.contains(mouth.x, mouth.y);
    if (onScreen) sfx.snap();
    if (!s.target) return false;
    if (s.target.item) {
      const item = s.target.item;
      if (!turtleCanEat(item)) return false;
      const d = Phaser.Math.Distance.Between(mouth.x, mouth.y, item.sprite.x, item.sprite.y);
      if (d > ST.bite) return false;
      // Gulp! It's gone for now and comes back later, like any eaten food.
      let wait = EAT.badRespawn;
      if (item.info.good) wait = scene.foods.goodRespawnTime();
      if (item.type === 'bottleCap') wait = Phaser.Math.FloatBetween(...BAD.capRespawn);
      scene.foods.eat(item, wait);
      if (scene.effects) scene.effects.foodPop(mouth.x, mouth.y);
      if (this.prey === item) this.prey = null;
      return false;
    }
    // At the axolotl: it only counts if it can still see it (not hidden) and the
    // beak tip reached it.
    if (!this.sees) return false;
    const d = Phaser.Math.Distance.Between(mouth.x, mouth.y, ax.x, ax.y);
    return d < ax.halfWidth * 0.7 + 18;
  }

  // Is the axolotl's big dart ramming it right now, and from
  // where? 'below', 'behind' or 'side' is a hit; 'front' isn't (head-on, the
  // usual bite rules apply). null: not touching, not coming at it, or just hit.
  dashHitFrom(ax) {
    if (this.state === 'leave' || this.hitWait > 0) return null;
    const dx = ax.x - this.x;
    const dy = ax.y - this.y;
    // (A little farther than "almost touching", so a hit anywhere but head-on
    // counts before the bite check does.)
    const reach = RADIUS + ax.halfWidth * 0.6 + THREAT.scareDistance + DH.reach;
    if (Math.hypot(dx, dy) > reach) return null;
    // It has to be coming at the turtle, not dashing away from it.
    if (ax.vel.x * -dx + ax.vel.y * -dy <= 0) return null;
    const speed = ax.vel.length();
    const ahead = dx * this.facing; // + means the axolotl is in front of it
    if (dy > RADIUS * DH.below && ax.vel.y < -0.25 * speed) return 'below';
    if (ahead < -RADIUS * DH.behind) return 'behind';
    if (this.inFrontOf(ax.x, ax.y)) return 'front';
    return 'side'; // from above or below its side, or square on the middle of its shell
  }

  // A hit (anywhere but head-on): knocked along the dash, a shade darker, and a
  // short swim away. Returns true on the third hit, when it leaves for good.
  takeDashHit(ax) {
    this.hits += 1;
    this.hitWait = DH.cooldown;
    this.ouch = 1;
    this.look.setShade(DH.shades[Math.min(this.hits, DH.shades.length - 1)]);
    const push = ax.vel.clone();
    if (push.length() < 1) push.set(-this.facing, 0);
    push.setLength(DH.shove);
    if (this.hits >= DH.hitsToLeave) {
      this.swimAway(ax);
      return true;
    }
    this.backOff(ax, DH.stunTime);
    // Knocked the way the axolotl was dashing, then it paddles off from there.
    this.vel.copy(push);
    if (Math.abs(push.x) > 1) this.facing = Math.sign(push.x);
    return false;
  }

  // The third hit: it turns tail and paddles off, out of sight, for good.
  swimAway(ax) {
    if (this.strike) {
      this.strike.target = null;
      this.strike.checked = true;
    }
    const side = Math.sign(this.x - ax.x) || this.facing;
    this.facing = side;
    this.vel.set(side * DH.leaveSpeed, -40);
    this.setState('leave', DH.leaveTime);
    this.fading = false;
  }

  updateLeave(dt, time) {
    // Finish pulling the head back in if it was mid-strike.
    if (this.strike) this.updateStrike(dt, this.scene.axolotl);
    this.vel.x += (this.facing * DH.leaveSpeed - this.vel.x) * Math.min(1, 2 * dt);
    this.vel.y *= Math.exp(-1.5 * dt);
    this.move(dt);
    // Stay in the water, above the sand (but it may leave its own part of the tank).
    const top = LEVEL.waterY + 50;
    const bottom = this.scene.floorAt(Phaser.Math.Clamp(this.x, 0, LEVEL.width)) - 40;
    this.look.setPosition(this.x, Phaser.Math.Clamp(this.y, top, bottom));
    this.animate(time, dt);
    // Gone once it's well out of sight, or (if the axolotl follows it, or it
    // reaches the end of the tank) it fades away after a few seconds.
    const view = this.scene.cameras.main.worldView;
    const out = this.x < view.x - 260 || this.x > view.right + 260;
    const atEnd = this.x < LEVEL.bankEndX + 120 || this.x > LEVEL.width - 40;
    if (out) this.finishLeaving();
    else if ((this.timer <= 0 || atEnd) && !this.fading) {
      this.fading = true;
      this.scene.tweens.add({
        targets: this.look.container, alpha: 0, duration: 600,
        onComplete: () => this.finishLeaving(),
      });
    }
  }

  finishLeaving() {
    if (this.gone) return;
    this.gone = true;
    this.look.setVisible(false);
    this.mark.clear();
    this.markText.setVisible(false);
  }

  // How a turtle chases this size of axolotl: a share of its usual speed or
  // chase time (design doc, section 16, "Visible growth").
  chaseShare(ax, what) {
    if (ax.size === 1) return what === 'speed' ? GROWN.juvenileChaseSpeed : GROWN.juvenileGiveUp;
    if (ax.size >= 2) return what === 'speed' ? GROWN.adultChaseSpeed : GROWN.adultGiveUp;
    return 1;
  }

  // After a dart hit or a recovery: swim away for a few seconds (speed: how
  // fast; a quick retreat by default).
  backOff(ax, seconds, speed = THREAT.chaseSpeed * 1.2) {
    if (this.state === 'leave') return; // (already leaving for good)
    const away = new Phaser.Math.Vector2(this.x - ax.x, this.y - ax.y);
    if (away.length() < 1) away.set(1, 0);
    away.setLength(speed);
    this.vel.copy(away);
    if (Math.abs(away.x) > 1) this.facing = Math.sign(away.x);
    if (this.strike) {
      // A strike under way finishes pulling back, but can't catch anything now.
      this.strike.target = null;
      this.strike.checked = true;
    }
    this.setState('backoff', seconds);
  }

  // The axolotl hid in a plant (design doc, section 9, "Hiding plants"): it
  // loses track of it and paddles off, out of the area, for a while.
  leave(ax, seconds, speed) {
    if (this.state === 'leave') return;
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
    this.look.setPosition(this.x + this.vel.x * dt, this.y + this.vel.y * dt);
  }

  // Stay in the water, above the sand, and not too far from home.
  keepInArea() {
    const a = this.area;
    let x = Phaser.Math.Clamp(this.x, a.minX - 300, a.maxX + 300);
    x = Phaser.Math.Clamp(x, LEVEL.bankEndX + 150, LEVEL.width - 60);
    const top = LEVEL.waterY + 50;
    const bottom = this.scene.floorAt(x) - 40;
    const y = Phaser.Math.Clamp(this.y, top, bottom);
    this.look.setPosition(x, y);
  }

  // The warning cue: a ring that spreads out and fades.
  ripple() {
    const ring = this.scene.add.image(this.x, this.y, ART.warning).setDepth(17).setScale(0.5).setAlpha(0.9);
    this.scene.tweens.add({
      targets: ring, scale: 2.2, alpha: 0, duration: 700, ease: 'Sine.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  animate(time, dt) {
    const look = this.look;
    // Breaststroke: faster strokes the faster it swims; slow treading while it
    // warns or drifts; legs held still while it strikes.
    let rate;
    if (this.strike) rate = 0;
    else if (this.state === 'warn') rate = 0.5;
    look.swim(dt, this.vel.length(), rate);
    // Facing doesn't flip in the middle of a strike.
    if (!this.strike) look.setFacing(this.facing);
    // Paddling bob; a nervous little shake while it warns.
    const bob = Math.sin(time / 260) * 0.05;
    let tilt = this.state === 'warn' ? Math.sin(time / 40) * 0.06 : bob * (this.strike ? 0.2 : 1);
    if (this.ouch > 0) tilt += Math.sin(time / 30) * 0.18 * this.ouch; // knocked: a dizzy wobble
    const puff = this.state === 'warn' ? 1.08 : 1;
    look.setBodyPose(tilt, puff, 1 + Math.sin(time / 200) * 0.02);
    if (!this.strike) {
      // The head bobs gently in and out while it paddles.
      look.neckLen = ST.restNeck + Math.sin(time / 300) * 2;
      look.angle = Math.sin(time / 420) * 0.08;
      look.open = false;
      look.lean = 0;
    }
    look.layout();
    if (this.state !== 'leave') look.setAlpha(this.state === 'backoff' ? 0.75 : 1);
    this.drawMark(time);
  }

  // The "?" over the turtle, filling up from the bottom as it's about to
  // notice the axolotl; a red "!" while it warns.
  drawMark(time) {
    const g = this.mark;
    g.clear();
    const warning = this.state === 'warn';
    const show = !this.gone && this.state !== 'leave' && (warning || ((this.state === 'patrol' || this.state === 'hunt') && this.aware > 0.02));
    this.markText.setVisible(show);
    if (!show) return;
    const w = 52;
    const h = 60;
    const x = this.x + this.facing * 10;
    const y = this.y - RADIUS - 52 + (warning ? Math.sin(time / 60) * 2 : 0);
    const share = warning ? 1 : this.aware;
    // The bubble: dark, with a fill that rises (gold, then orange near full).
    g.fillStyle(0x1d3442, 0.55).fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    const fillH = (h - 6) * share;
    const color = warning ? 0xe8463c : share > 0.7 ? 0xff9a3c : 0xffd23f;
    if (fillH > 1) g.fillStyle(color, 0.95).fillRoundedRect(x - w / 2 + 3, y + h / 2 - 3 - fillH, w - 6, fillH, Math.min(9, fillH / 2));
    g.lineStyle(3, 0xffffff, 0.9).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    // A little tail pointing down at the turtle.
    g.fillStyle(0xffffff, 0.9).fillTriangle(x - 8, y + h / 2, x + 8, y + h / 2, x, y + h / 2 + 10);
    this.markText.setText(warning ? '!' : '?').setPosition(x, y + 1);
  }

  // Take the "?" away (the turtle left the level for good).
  destroyMark() {
    this.mark.destroy();
    this.markText.destroy();
  }

  // The weak spot: the back of its shell, where a big dart hit lands best.
  // It glows faintly while a big dart is ready (PlayScene.drawSpots), and the
  // aim help nudges a big dart aimed close to it right onto it.
  weakSpot() {
    return { x: this.x - this.facing * RADIUS * 0.8, y: this.y - RADIUS * 0.3 };
  }

  // Would a big dart from (x, y) come at its face? (Head-on is never a hit.)
  inFrontOf(x, y) {
    const ahead = (x - this.x) * this.facing;
    if (ahead <= 0) return false;
    return Math.atan2(Math.abs(y - this.y), ahead) < (DH.frontAngle * Math.PI) / 180;
  }
}
