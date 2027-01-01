// Axolotl.js: the player's axolotl and how it moves.
//
// It is always in one "mode":
//   water  - swimming, or sinking slowly when no one is guiding it
//   floor  - walking on the pond floor
//   air    - jumped out of the water and falling back
//   land   - walking slowly on land: the floating dock, or the shore past the
//            right end of the tank (design doc, section 9, "The shore and the bubble helmet")
//   flop   - out of energy on land, flopping back into the water
//   dash   - a small dart from a quick tap (or the escape dash after a scare)
//   launch - a big dart from a flick or a double tap
//   hide   - tucked in behind a cover (a hiding plant), facing you, tail out the side
//            (design doc, section 9, "Hiding plants"); PlayScene puts it there
//
// PlayScene tells it where to go (guide), and when to dart.
// It asks PlayScene for energy with scene.spendEnergy(amount).

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { GROWTH, LEVEL, MOVE, ENERGY, THREAT, PLANT, SNEAK, WIGGLE, SHORE, HELMET, GILLS, TAIL_SWIM } from '../config.js';
import { BANK_X } from '../levels/level1.js';
import { scaleFor, moveBoosts, stageIndex } from '../systems/growth.js';
import { sfx } from '../systems/sounds.js';
import { RESTING, HIDE_FACE, restingKey, swimKey, walkingKey, sideKey, hideFaceKey, hideBodyKey } from '../art/drawAxolotl.js';

// The big gulp (design doc, section 4): how long it lasts, in seconds.
const GULP_TIME = 0.6;
const TURN_TIME = 0.3;  // seconds to turn between swimming and resting
const FLIP_TIME = 0.2;  // seconds to turn around left and right

// Hiding behind a cover (a plant, for now; see hiding.js), it faces you: its
// face (a straight-on head, drawn by drawAxolotl.js) peeks out in front of the
// cover, and its body and tail (the side picture with no head) go behind it,
// the tail sticking out to one side. The cover's own picture hides whatever
// part of the body it overlaps.
const HIDE = {
  tailOut: 30,                    // the tail tip sticks out past the cover's side this far (at baby size; more when bigger)
};
const HEAD_DEPTH = 20.7; // the face, just in front of the cover (covers are 20.5 while hidden behind)

// How much of the way to close in one frame, for a smoothing rate per second.
// The same feel at 30, 60 or 120 frames a second.
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export default class Axolotl {
  constructor(scene, x, y, growthStep) {
    this.scene = scene;
    this.sprite = scene.add.image(x, y, ART.axolotlSwim).setDepth(20);

    this.mode = 'water';
    this.vel = new Phaser.Math.Vector2(0, 0);
    this.facing = 1;              // 1 = facing right, -1 = facing left
    this.guiding = false;         // is the player holding to guide it?
    this.target = new Phaser.Math.Vector2(x, y);     // where it swims to (smoothed)
    this.rawTarget = new Phaser.Math.Vector2(x, y);  // the finger or mouse itself

    this.front = false;           // true when it has turned to face the player
    this.turn = 1;                // 0..1, used to animate the turn to face you
    this.prevFront = false;       // the pose it is turning from
    this.faceShown = 1;           // facing as drawn: slides from 1 to -1 so turns aren't instant
    this.shapeX = 1;              // body stretch as drawn, eased toward each mode's shape
    this.shapeY = 1;
    this.lean = 0;                // tilt as drawn, eased toward the tilt it wants
    this.tailPhase = 0;           // where the swimming tail wiggle is (0 to 1, repeating)
    this.walkPhase = 0;           // where the walking step is (0 to 1, repeating)
    this.walkAmount = 0;          // 0 to 1: how much of the walking bob and sway to show
    this.idleTime = 0;            // seconds since it was last guided
    this.faceKey = null;          // a short-lived face (gulp or sour)
    this.faceTime = 0;
    this.modeTime = 0;            // seconds in the current mode
    this.jumpCooldown = 0;
    this.trailTimer = 0;
    this.aim = new Phaser.Math.Vector2(1, 0); // big dart direction
    this.strong = false;          // is this big dart strong enough to break the pot plug?
    this.wiggleTime = 0;          // a little wiggle (a power gulp with too little energy)
    this.gulpTime = 0;            // counts down during a big gulp
    this.soundTimer = 0;          // counts down to the next swim blip, step or bubble
    this.sneaking = false;        // guided slower than SNEAK.quietSpeed for a moment (see updateSneak)
    this.creeping = false;        // the finger is close to it (PlayScene sets this): it creeps (SNEAK.creepSpeed)
    this.slowFor = 0;             // seconds it has been that slow
    this.gillAmount = 0;          // gills as drawn: 0 natural (her drawing), 1 tucked back (eases toward sneaking)
    this.gillFlick = 0;           // the forward gill flick as drawn: 0 none, 1 all the way (see updateGillFlick)
    this.flickTime = -1;          // seconds into the current flick (-1: no flick going)
    this.flickPulses = 0;         // pulses left in this flick (sometimes two in a row)
    this.nextFlick = Phaser.Math.FloatBetween(GILLS.flickFirst, GILLS.flickMax); // seconds of resting until the next one
    this.tailAmp = 0;             // how wide the swimming tail sweeps, eased toward its speed's width
    this.happy = null;            // a happy wiggle after a rare catch: { kind, t, time } (see happyWiggle)

    // The lump that slides down its throat after a gulp.
    this.bulge = scene.add.image(x, y, ART.gulpBulge).setDepth(21).setVisible(false);

    // Hiding behind a cover: what it hides behind, where its body sits (behind
    // the cover) and its face, drawn in front of the cover.
    this.cover = null;
    this.tailSide = -1;           // which side the tail sticks out: -1 left, 1 right
    this.hideAt = new Phaser.Math.Vector2(x, y);
    this.hideHead = new Phaser.Math.Vector2(x, y);
    this.face = scene.add.image(x, y, ART.axolotlIdle).setDepth(HEAD_DEPTH).setVisible(false);
    this.powerTime = 0;           // counts down during a power gulp (only while hiding)

    this.setGrowth(growthStep, false);
  }

  // ---------- size ----------

  setGrowth(step, animate) {
    this.step = step;
    // (levelSize: how far it has grown in this level run, LEVEL_GROWTH.sizes)
    this.baseScale = scaleFor(step) * GROWTH.playSize * (this.levelSize ?? 1);
    this.size = stageIndex(step); // 0 baby, 1 juvenile, 2 adult (turtles and hatchlings react to it)
    // Moves each size unlocks (systems/growth.js): a juvenile's super dash goes
    // farther; an adult's big gulp reaches farther (Foods.js uses gulpReach and gulpPull).
    const boost = moveBoosts(step);
    this.dashTime = MOVE.dashTime * boost.dashTime;
    this.launchTime = MOVE.launchTime * boost.launchTime;
    this.gulpReach = boost.gulpReach;
    this.gulpPull = boost.gulpPull;
    if (animate) {
      this.popScale = 1.35; // a happy little puff when it grows
    }
  }

  // Growing within the level (PlayScene.levelGrow): a share of its full size.
  // animate: it grows up to the new size in three little bouncy steps.
  setLevelSize(share, animate) {
    const before = this.baseScale;
    this.levelSize = share;
    this.setGrowth(this.step, false);
    if (animate && before) this.growAnim = { from: before / this.baseScale, t: 0, time: 1.0 };
  }

  // The growing animation's size, as a share of the new size (1 when done).
  growShare(dt) {
    const g = this.growAnim;
    if (!g) return 1;
    g.t += dt;
    if (g.t >= g.time) {
      this.growAnim = null;
      return 1;
    }
    // Three steps up, each with a little overshoot, like a puff of growing.
    const p = (g.t / g.time) * 3;
    const i = Math.min(2, Math.floor(p));
    const k = Phaser.Math.Easing.Back.Out(p - i);
    const a = g.from + (1 - g.from) * (i / 3);
    const b = g.from + (1 - g.from) * ((i + 1) / 3);
    return a + (b - a) * k;
  }

  // At its full size for this level? (Only then do snapping turtles leave it
  // alone; levelGrowthOn is false in Learn to play and the practice tanks.)
  get atLevelMax() {
    return Boolean(this.levelGrowthOn) && (this.levelSize ?? 1) >= 1;
  }

  get halfWidth() { return 100 * this.baseScale; }
  get bottom() { return 48 * this.baseScale; }       // from its middle down to its feet
  get floorTop() { return this.scene.floorAt(this.x) - this.bottom; }
  // Where its middle sits when it stands on land: on the dock, or on the shore's ground.
  get landTop() {
    if (this.x > SHORE.startX) return this.scene.floorAt(this.x) - this.bottom;
    return LEVEL.bankTopY - this.bottom;
  }
  // Is it on (or over) the shore, rather than the dock?
  get atShore() { return this.x > SHORE.startX; }
  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  // The highest its middle can be while swimming here: just under the waterline,
  // or just under the floating dock.
  get swimTop() {
    if (this.x - this.halfWidth * 0.6 < LEVEL.bankEndX) return LEVEL.dockBottomY + this.bottom + 6;
    return LEVEL.waterY + 18;
  }

  // Keep it under the water (and under the dock), easing in so it never jumps.
  stayUnderwater(dt) {
    const top = this.swimTop;
    if (this.y < top) {
      this.sprite.y += (top - this.y) * Math.min(1, 14 * dt);
      if (this.y < top - 60) this.sprite.y = top - 60;
      if (this.vel.y < 0) this.vel.y = 0;
    }
  }

  // Where its mouth is right now, in the world.
  mouth() {
    const s = this.baseScale;
    if (this.mode === 'hide') {
      // Hiding: the face looks out at you; the mouth is under the eyes.
      return new Phaser.Math.Vector2(this.hideHead.x, this.hideHead.y + 20 * s);
    }
    if (this.front && !this.faceKey) {
      // Resting pose: the head is nearest you, in the middle of the picture.
      const dx = (RESTING.head.x - RESTING.width / 2) * this.facing;
      const dy = RESTING.head.y + 19 - RESTING.originY * RESTING.height;
      return new Phaser.Math.Vector2(this.x + dx * s, this.y + dy * s);
    }
    const lx = 107 * s * this.facing;
    const ly = 13 * s;
    const r = this.sprite.rotation;
    return new Phaser.Math.Vector2(
      this.x + lx * Math.cos(r) - ly * Math.sin(r),
      this.y + lx * Math.sin(r) + ly * Math.cos(r)
    );
  }

  // The middle of its head right now (side view), for a tap on the head.
  headPoint() {
    const s = this.baseScale;
    if (this.mode === 'hide') return new Phaser.Math.Vector2(this.hideHead.x, this.hideHead.y);
    const lx = 80 * s * this.facing;
    const ly = 0;
    const r = this.sprite.rotation;
    return new Phaser.Math.Vector2(
      this.x + lx * Math.cos(r) - ly * Math.sin(r),
      this.y + lx * Math.sin(r) + ly * Math.cos(r)
    );
  }

  // Where the bubble helmet sits (design doc, section 9, "The shore and the
  // bubble helmet"): over the head and gills, wherever the head is right now.
  helmetPoint() {
    const s = this.baseScale;
    if (this.mode === 'hide') return new Phaser.Math.Vector2(this.hideHead.x, this.hideHead.y - 6 * s);
    if (this.front && !this.faceKey) {
      const dx = (RESTING.head.x - RESTING.width / 2) * this.facing;
      const dy = RESTING.head.y - 8 - RESTING.originY * RESTING.height;
      return new Phaser.Math.Vector2(this.x + dx * s, this.y + dy * s);
    }
    const lx = 78 * s * this.faceShown;
    const ly = -6 * s;
    const r = this.sprite.rotation;
    return new Phaser.Math.Vector2(
      this.x + lx * Math.cos(r) - ly * Math.sin(r),
      this.y + lx * Math.sin(r) + ly * Math.cos(r)
    );
  }

  // How wide the bubble helmet is drawn right now, in pixels.
  helmetSize() {
    const front = this.mode === 'hide' || (this.front && !this.faceKey);
    return (front ? 150 : 132) * HELMET.size * this.baseScale;
  }

  // ---------- what PlayScene calls ----------

  guide(x, y) {
    // A new press starts right at the finger; after that the aim point glides
    // after it, so a jumpy finger or mouse doesn't make a jumpy axolotl.
    if (!this.guiding) this.target.set(x, y);
    this.guiding = true;
    this.rawTarget.set(x, y);
  }

  // Turn around only when clearly heading the other way, so it doesn't
  // flicker left and right when swimming nearly straight up or down.
  faceToward(dx, threshold) {
    if (Math.abs(dx) > threshold && Math.sign(dx) !== this.facing) this.facing = Math.sign(dx);
  }

  stopGuiding() {
    this.guiding = false;
  }

  canDash() {
    return this.mode === 'water' || this.mode === 'floor';
  }

  // A small dart (a quick tap) toward a spot. Returns true if it went.
  dash(x, y) {
    if (!this.canDash()) return false;
    const dir = new Phaser.Math.Vector2(x - this.x, y - this.y);
    if (dir.length() < 5) return false;
    dir.normalize();
    // With no energy it still does a small, free dash, so it's never stuck.
    const paid = this.scene.spendEnergy(ENERGY.tapDash);
    const speed = (paid ? MOVE.dashSpeed : MOVE.dashSpeed * 0.5) * this.speedBoost();
    this.vel.set(dir.x * speed, dir.y * speed);
    if (Math.abs(dir.x) > 0.1) this.facing = Math.sign(dir.x);
    this.setMode('dash');
    this.lastDashPaid = paid;
    sfx.dash();
    return true;
  }

  // Can it start a big dart now? In the water or on the sand, or in the middle
  // of a small dart (the second tap of a double tap turns it into a big one).
  canBigDart() {
    return this.mode === 'water' || this.mode === 'floor' || this.mode === 'dash';
  }

  // How fast a big dart goes right now: faster with more energy.
  launchSpeed() {
    const energyShare = Math.min(1, this.scene.energy / ENERGY.baseMax);
    return (MOVE.launchMinSpeed + (MOVE.launchMaxSpeed - MOVE.launchMinSpeed) * energyShare) * this.speedBoost();
  }

  // About how far a big dart would carry it (full speed for most of the dart,
  // easing off at the end: about 83% of speed x time).
  launchReach() {
    return this.launchSpeed() * this.launchTime * 0.83;
  }

  // A big dart (a flick or a double tap) the way this.aim points. PlayScene
  // checks the energy first; with the bar past the flag it breaks the pot plug.
  launch() {
    const energyBefore = this.scene.energy;
    const speed = this.launchSpeed();
    this.strong = energyBefore >= ENERGY.finaleNeeded || this.scene.frenzyOn();
    this.scene.spendEnergy(Math.min(ENERGY.chargedDash, energyBefore));
    this.vel.set(this.aim.x * speed, this.aim.y * speed);
    if (Math.abs(this.aim.x) > 0.1) this.facing = Math.sign(this.aim.x);
    this.setMode('launch');
    sfx.launch();
  }

  // Bump into the pot plug without enough power: bounce off it.
  bounceBack(dirX, dirY) {
    this.vel.set(dirX * 340, dirY * 340);
    this.setMode('water');
    sfx.bonk();
  }

  // A threat got almost touching (a bite): startle and dash away on its own.
  // (dirX, dirY) is the safe way to go. It costs no energy: a bite costs a
  // quarter heart instead (PlayScene.hurt), so the escape dash always happens.
  scare(dirX, dirY) {
    this.showFace(ART.axolotlStartle, 0.9);
    if (this.mode === 'land' || this.mode === 'air' || this.mode === 'flop') return;
    this.strong = false;
    this.vel.set(dirX * THREAT.escapeSpeed, dirY * THREAT.escapeSpeed);
    if (Math.abs(dirX) > 0.1) this.facing = Math.sign(dirX);
    this.setMode('dash');
    sfx.dash();
  }

  // A big gulp: the head puffs out as it sucks the food in, squashes as it
  // swallows, then a lump slides down its throat.
  gulp() {
    this.gulpTime = GULP_TIME;
    this.showFace(ART.axolotlEat, 0.4); // mouth open through the suck and the swallow
  }

  // A happy wiggle after catching something rare (design doc, section 16,
  // "Happy wiggle"). kind: 'rare' (a happy little wiggle) or 'superRare' (an
  // extra special one: bigger, longer, with a twirl). It starts just after the
  // gulp, and it's only for looks: guiding, dashing and eating all carry on.
  // It works at any size and in any colors, since it only tilts and stretches
  // the axolotl's own picture.
  happyWiggle(kind = 'rare') {
    const w = kind === 'superRare' ? WIGGLE.superRare : WIGGLE.rare;
    // A new catch during a wiggle starts it over (a super rare one wins).
    if (this.happy && this.happy.kind === 'superRare' && kind !== 'superRare' && this.happy.t < this.happy.time) return;
    this.happy = { kind, t: -WIGGLE.delay, time: w.time, ...w };
  }

  // How far along the happy wiggle is: tilt (radians), stretch across (sx),
  // stretch up (sy) and twirl (1 = facing as usual, -1 = turned around).
  happyPose() {
    const h = this.happy;
    if (!h || h.t < 0 || h.t >= h.time) return null;
    const p = h.t / h.time;                       // 0 to 1
    const env = Math.sin(p * Math.PI);            // grows, then settles
    const wave = Math.sin(p * h.wiggles * Math.PI * 2);
    let twirl = 1;
    // The extra special one twirls around and back in the middle third.
    if (h.twirl && p > 0.33 && p < 0.67) twirl = Math.cos(((p - 0.33) / 0.34) * Math.PI * 2);
    return {
      tilt: h.swing * env * wave,
      // A bouncy squash and stretch, twice as fast as the tilt.
      sx: 1 - h.bounce * env * Math.sin(p * h.wiggles * Math.PI * 4) * 0.5,
      sy: 1 + h.bounce * env * Math.sin(p * h.wiggles * Math.PI * 4),
      twirl,
    };
  }

  // ---------- hiding behind a plant (PlayScene decides when) ----------

  // Tuck in behind a cover (see hiding.js), facing you. The tail sticks out on
  // the side it came from.
  hideIn(cover) {
    this.guiding = false;
    this.strong = false;
    this.vel.set(0, 0);
    this.cover = cover;
    this.tailSide = Math.sign(this.x - cover.x) || -1;
    this.facing = -this.tailSide; // the side picture's head end points at the face
    this.updateCover();
    this.setMode('hide');
  }

  // Where the face and body go, behind the cover as it is right now (a plant
  // sways). The tail must stick out past the cover's side, so a small axolotl
  // behind a wide cover sits nearer that side.
  updateCover() {
    if (!this.cover) return;
    const spot = this.cover.hideSpot();
    const sc = this.baseScale;
    const side = this.tailSide;
    const tailLength = 144 * sc;           // from the face to the tail tip (side picture: shoulder x 150 to tip x 6)
    const reach = this.cover.width / 2 + HIDE.tailOut * (sc / 0.5);
    const shift = Math.max(0, reach - tailLength);
    this.hideHead.set(spot.x + side * shift, spot.y - 8 * sc);
    // The side picture's shoulder (x 150, 22 px in front of its middle) sits behind the face.
    this.hideAt.set(this.hideHead.x + side * 22 * sc, this.hideHead.y + 16 * sc);
  }

  // Come out from behind the cover, swimming off toward (dirX, dirY).
  leaveHide(dirX, dirY) {
    if (this.mode !== 'hide') return;
    this.powerTime = 0;
    this.guiding = false;
    this.cover = null;
    const swim = MOVE.swimSpeed * this.speedBoost();
    this.vel.set(dirX * swim, dirY * swim);
    if (Math.abs(dirX) > 0.1) this.facing = Math.sign(dirX);
    this.setMode('water');
  }

  // The power gulp: a big, long suck that pulls in everything good in range
  // (Foods.js does the pulling). One at a time.
  // dir: null for a round gulp around the mouth, or a unit vector to aim it in a cone.
  powerGulp(dir = null) {
    if (this.mode !== 'hide' || this.powerTime > 0) return false;
    this.powerTime = PLANT.powerTime;
    this.powerDir = dir;
    this.showFace(ART.axolotlEat, PLANT.powerTime);
    return true;
  }

  updateHide(dt) {
    // Glide in behind the cover, then move along with it (a plant sways).
    this.vel.set(0, 0);
    this.updateCover();
    const k = ease(12, dt);
    this.sprite.x += (this.hideAt.x - this.x) * k;
    this.sprite.y += (this.hideAt.y - this.y) * k;
  }

  showFace(key, seconds) {
    this.faceKey = key;
    this.faceTime = seconds;
  }

  // ---------- every frame ----------

  update(dt, time) {
    this.modeTime += dt;
    this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
    this.wiggleTime = Math.max(0, this.wiggleTime - dt);
    this.gulpTime = Math.max(0, this.gulpTime - dt);
    this.powerTime = Math.max(0, this.powerTime - dt);
    if (this.happy) {
      this.happy.t += dt;
      if (this.happy.t >= this.happy.time) this.happy = null;
    }
    if (this.faceTime > 0) {
      this.faceTime -= dt;
      if (this.faceTime <= 0) this.faceKey = null;
    }
    this.idleTime = this.guiding ? 0 : this.idleTime + dt;
    if (this.guiding) {
      const k = ease(MOVE.aimSmoothing, dt);
      this.target.x += (this.rawTarget.x - this.target.x) * k;
      this.target.y += (this.rawTarget.y - this.target.y) * k;
    }

    switch (this.mode) {
      case 'water': this.updateWater(dt); break;
      case 'floor': this.updateFloor(dt); break;
      case 'air': this.updateAir(dt); break;
      case 'land': this.updateLand(dt); break;
      case 'flop': break; // a tween moves it; see startFlop()
      case 'dash': this.updateDash(dt, this.dashTime); break;
      case 'launch': this.updateDash(dt, this.launchTime); break;
      case 'hide': this.updateHide(dt); break;
    }

    this.keepInBounds(dt);
    this.animate(dt, time);
    this.movementSounds(dt);
  }

  // Quiet sounds that come with moving: a bubble blip now and then while
  // swimming, soft steps on the floor or the dock, bubbles while sinking.
  movementSounds(dt) {
    this.soundTimer -= dt;
    if (this.soundTimer > 0) return;
    const speed = this.vel.length();
    if (this.mode === 'water' && this.guiding && speed > SNEAK.quietSpeed) {
      sfx.swim();
      this.soundTimer = Phaser.Math.FloatBetween(0.5, 1.0);
    } else if (this.mode === 'water' && !this.guiding && this.vel.y > 10) {
      sfx.sinkBubble();
      this.soundTimer = Phaser.Math.FloatBetween(1.2, 2.0);
    } else if ((this.mode === 'floor' || this.mode === 'land') && Math.abs(this.vel.x) > 30) {
      sfx.step(this.mode === 'land' && !this.atShore ? 'dock' : 'sand');
      this.soundTimer = this.mode === 'land' ? 0.36 : 0.28;
    } else {
      this.soundTimer = 0.1;
    }
  }

  setMode(mode) {
    this.mode = mode;
    this.modeTime = 0;
    this.soundTimer = 0;
  }

  // 20% faster during a feeding frenzy (PlayScene.speedBoost); 1 anywhere else.
  speedBoost() {
    return this.scene.speedBoost ? this.scene.speedBoost() : 1;
  }

  move(dt) {
    this.sprite.x += this.vel.x * dt;
    this.sprite.y += this.vel.y * dt;
  }

  // Swim toward the target, with a little lag, or sink slowly when let go.
  swimToward(dt) {
    const desired = new Phaser.Math.Vector2(this.target.x - this.x, this.target.y - this.y).scale(3);
    // Creeping (the finger close to it): slow and quiet, and it settles into
    // the slow pace quickly, so it's sneaking almost at once.
    const swim = this.creeping ? SNEAK.creepSpeed : MOVE.swimSpeed * this.speedBoost();
    if (desired.length() > swim) desired.setLength(swim);
    const catchUp = ease(this.creeping ? MOVE.swimLag * 2 : MOVE.swimLag, dt);
    this.vel.x += (desired.x - this.vel.x) * catchUp;
    this.vel.y += (desired.y - this.vel.y) * catchUp;
  }

  updateWater(dt) {
    if (this.guiding) {
      this.swimToward(dt);
      this.faceToward(this.vel.x, 45);

      // Next to the dock and guided onto it: climb out.
      const nearSurface = this.y < LEVEL.waterY + 45;
      if (nearSurface && this.target.x < LEVEL.bankEndX && this.x < LEVEL.bankEndX + this.halfWidth + 40) {
        this.climbOntoBank();
        return;
      }
      // Next to the shore's bank, near the top, and guided onto the land: climb out.
      if (this.x > BANK_X - this.halfWidth - 60 && this.target.x > this.x + 10 &&
          (nearSurface || this.scene.floorAt(this.x) < LEVEL.waterY + 120)) {
        this.climbOntoShore();
        return;
      }
      // Guided past the waterline near the surface: jump!
      if (nearSurface && this.target.y < LEVEL.waterY - 20 && this.jumpCooldown === 0) {
        this.jump();
        return;
      }
    } else {
      // Let go: slow down and sink gently. No harm.
      this.vel.x *= Math.exp(-3 * dt);
      this.vel.y += (MOVE.sinkSpeed - this.vel.y) * ease(2, dt);
    }

    this.move(dt);

    // Stay just under the surface (and under the dock).
    this.stayUnderwater(dt);
    // Touching the floor: walk instead of swim.
    if (this.y >= this.floorTop) {
      this.sprite.y = this.floorTop;
      this.vel.y = 0;
      const wantsUp = this.guiding && this.target.y < this.floorTop - MOVE.floorBuffer;
      if (!wantsUp) this.setMode('floor');
    }
  }

  updateFloor(dt) {
    // Walked up the shore's bank to the top of the water, still heading for the
    // land: climb out onto it.
    if (this.x > BANK_X && this.guiding && this.target.x > this.x - 5) {
      this.climbOntoShore();
      return;
    }
    // Follow the ground up and down the sand's little hills, smoothly.
    this.sprite.y += (this.floorTop - this.y) * ease(14, dt);
    if (this.guiding) {
      // The buffer: only lift off when guided clearly above the floor,
      // so it doesn't flicker between walking and swimming.
      if (this.target.y < this.floorTop - MOVE.floorBuffer) {
        this.vel.y = -90;
        this.setMode('water');
        return;
      }
      const dx = this.target.x - this.x;
      const walk = this.creeping ? SNEAK.creepSpeed : MOVE.floorWalkSpeed * this.speedBoost();
      const want = Phaser.Math.Clamp(dx * 3, -walk, walk);
      this.vel.x += (want - this.vel.x) * ease(6, dt);
      this.faceToward(dx, 20);
    } else {
      this.vel.x *= Math.exp(-6 * dt);
    }
    this.vel.y = 0;
    this.move(dt);
  }

  jump() {
    // How high depends on energy. With no energy it's a small, free hop.
    const share = Math.min(1, this.scene.energy / ENERGY.baseMax);
    const paid = this.scene.spendEnergy(ENERGY.jump);
    const height = paid
      ? MOVE.jumpMinHeight + (MOVE.jumpMaxHeight - MOVE.jumpMinHeight) * share
      : MOVE.jumpMinHeight;
    const startY = this.y;
    const peakAboveStart = (startY - LEVEL.waterY) + height;
    this.vel.y = -Math.sqrt(2 * MOVE.gravity * peakAboveStart);
    this.vel.x = Phaser.Math.Clamp(this.vel.x, -260, 260);
    this.setMode('air');
    this.scene.effects.splash(this.x, LEVEL.waterY);
    sfx.whoop();
  }

  updateAir(dt) {
    this.vel.y += MOVE.gravity * dt;
    if (this.guiding) {
      // A little steering in the air.
      const dx = this.target.x - this.x;
      this.vel.x += Phaser.Math.Clamp(dx, -300, 300) * dt;
      this.faceToward(this.vel.x, 45);
    }
    this.move(dt);

    // Landed on the dock?
    if (this.vel.y > 0 && this.x < LEVEL.bankEndX && this.y >= this.landTop) {
      this.sprite.y = this.landTop;
      this.vel.set(0, 0);
      this.setMode('land');
      sfx.flop();
      return;
    }
    // Landed on the shore?
    if (this.vel.y > 0 && this.x > SHORE.edgeX && this.y >= this.landTop) {
      this.sprite.y = this.landTop;
      this.vel.set(0, 0);
      this.setMode('land');
      sfx.flop();
      return;
    }
    // Back in the water?
    if (this.vel.y > 0 && this.y > LEVEL.waterY + 10 && this.x >= LEVEL.bankEndX && this.x <= SHORE.edgeX) {
      this.vel.y *= 0.3;
      this.jumpCooldown = 0.6;
      this.setMode('water');
      this.scene.effects.splash(this.x, LEVEL.waterY);
    }
  }

  climbOntoBank() {
    this.setMode('flop'); // borrow 'flop' so nothing else moves it during the hop
    this.vel.set(0, 0);
    this.facing = -1;
    this.scene.tweens.add({
      targets: this.sprite,
      x: LEVEL.bankEndX - this.halfWidth * 0.8,
      y: this.landTop,
      duration: 380,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.setMode('land');
        sfx.flop();
      },
    });
    this.scene.effects.splash(LEVEL.bankEndX + 20, LEVEL.waterY);
  }

  // At the shore's bank: crawl up out of the water onto the land.
  climbOntoShore() {
    this.setMode('flop'); // (as with the dock: nothing else moves it during the climb)
    this.vel.set(0, 0);
    this.facing = 1;
    const x = SHORE.edgeX + this.halfWidth * 0.9;
    this.scene.tweens.add({
      targets: this.sprite,
      x,
      y: this.scene.floorAt(x) - this.bottom,
      duration: 520,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.setMode('land');
        sfx.flop();
      },
    });
    this.scene.effects.splash(SHORE.edgeX - 40, LEVEL.waterY);
  }

  updateLand(dt) {
    if (this.atShore) {
      this.updateShore(dt);
      return;
    }
    this.sprite.y = this.landTop;
    if (this.guiding) {
      const dx = this.target.x - this.x;
      if (Math.abs(dx) > 10) {
        // Slow walking on land drains energy gently.
        this.faceToward(dx, 10);
        this.vel.x += (this.facing * MOVE.landWalkSpeed * this.speedBoost() - this.vel.x) * ease(8, dt);
        this.scene.drainEnergy(ENERGY.landWalkPerSec * dt);
        if (this.scene.energy <= 0) {
          this.startFlop();
          return;
        }
      } else {
        this.vel.x *= Math.exp(-10 * dt);
      }
    } else {
      this.vel.x *= Math.exp(-10 * dt);
    }
    this.move(dt);

    // Walked off the edge of the dock: drop back into the water.
    if (this.x > LEVEL.bankEndX + 2) {
      this.vel.set(120, -100);
      this.setMode('air');
    }
  }

  // Walking on the shore's land: like the dock, but there's more of it. Out of
  // energy far from the water it keeps crawling slowly (it can't flop all the
  // way back); near the water's edge it flops back in, as on the dock.
  updateShore(dt) {
    this.sprite.y += (this.landTop - this.y) * ease(16, dt);
    if (this.guiding) {
      const dx = this.target.x - this.x;
      if (Math.abs(dx) > 10) {
        this.faceToward(dx, 10);
        const tired = this.scene.energy <= 0;
        if (tired && this.x - SHORE.edgeX < SHORE.flopReach) {
          this.startFlop();
          return;
        }
        const speed = SHORE.walkSpeed * this.speedBoost() * (tired ? SHORE.tiredSpeed : 1);
        this.vel.x += (this.facing * speed - this.vel.x) * ease(8, dt);
        if (!tired) this.scene.drainEnergy(ENERGY.landWalkPerSec * dt);
      } else {
        this.vel.x *= Math.exp(-10 * dt);
      }
    } else {
      this.vel.x *= Math.exp(-10 * dt);
    }
    this.move(dt);
    // Walked back off the land: slide down the bank into the water.
    if (this.x < SHORE.edgeX - 4) this.slideIntoWater();
  }

  // From the shore's edge, slide down the bank and back into the water.
  slideIntoWater() {
    this.setMode('flop');
    this.vel.set(0, 0);
    this.facing = -1;
    this.scene.tweens.add({
      targets: this.sprite,
      x: BANK_X - 60 - this.halfWidth * 0.3,
      y: LEVEL.waterY + 70,
      duration: 450,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.vel.set(-120, 40);
        this.setMode('water');
      },
    });
    this.scene.time.delayedCall(250, () => this.scene.effects.splash(SHORE.edgeX - 80, LEVEL.waterY));
  }

  // Out of energy on land: flop back into the water on its own. No penalty.
  startFlop() {
    if (this.atShore) {
      // Flop back down the shore toward the water's edge, and in.
      this.setMode('flop');
      this.vel.set(0, 0);
      this.facing = -1;
      sfx.flop();
      const x = SHORE.edgeX + 10;
      this.scene.tweens.add({
        targets: this.sprite,
        x,
        y: this.scene.floorAt(x) - this.bottom,
        duration: Math.max(500, (this.x - x) * 4),
        ease: 'Sine.easeInOut',
        onComplete: () => this.slideIntoWater(),
      });
      return;
    }
    this.setMode('flop');
    this.vel.set(0, 0);
    this.facing = 1;
    sfx.flop();
    this.scene.tweens.add({
      targets: this.sprite,
      x: LEVEL.bankEndX - 10,
      duration: 900,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.vel.set(140, -160);
        this.setMode('air');
      },
    });
  }

  updateDash(dt, length) {
    // Ease off toward the end of the dash, down to about a third of the speed,
    // so it glides back into swimming instead of braking all at once.
    const t = this.modeTime / length;
    if (t > 0.55) this.vel.scale(Math.exp(-Math.log(1 / 0.35) / (0.45 * length) * dt));
    this.move(dt);
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = 0.04;
      const tail = this.x - this.facing * this.halfWidth * 0.9;
      this.scene.effects.trail(tail, this.y, this.mode === 'launch');
    }
    // Stay in the water.
    this.stayUnderwater(dt);
    if (this.y > this.floorTop) { this.sprite.y = this.floorTop; this.vel.y = 0; }
    if (this.modeTime >= length) {
      this.strong = false;
      this.setMode('water');
    }
  }

  keepInBounds(dt) {
    if (this.mode === 'flop') return; // a tween is moving it
    const s = this.sprite;
    const left = this.halfWidth;
    const right = LEVEL.width - this.halfWidth;
    if (s.x < left) { s.x = left; if (this.vel.x < 0) this.vel.x = 0; }
    if (s.x > right) { s.x = right; if (this.vel.x > 0) this.vel.x = 0; }
    // In the water, the shore's bank is a wall: it climbs out only when guided onto the land.
    const inWater = this.mode !== 'air' && this.mode !== 'land' && this.mode !== 'hide';
    if (inWater && s.x > BANK_X + 10) { s.x = BANK_X + 10; if (this.vel.x > 0) this.vel.x = 0; }
    // Never below the sand (it can happen for a moment on a hill).
    if (this.mode !== 'air' && this.mode !== 'land' && s.y > this.floorTop + 2) {
      s.y += (this.floorTop - s.y) * ease(14, dt);
    }
  }

  // ---------- how it looks this frame ----------

  // Sneaking (design doc, section 16, "Sneaking up on shrimp"): guided slower
  // than SNEAK.quietSpeed, swimming or walking on the sand, for a moment. The
  // gills ease toward tucked back while it sneaks (or creeps, the finger close)
  // and back to their natural pose, as she drew them, otherwise.
  updateSneak(dt, speed) {
    const slow = this.guiding && (this.mode === 'water' || this.mode === 'floor') && speed < SNEAK.quietSpeed;
    this.slowFor = slow ? this.slowFor + dt : 0;
    this.sneaking = this.slowFor >= SNEAK.sneakAfter;
    const tuck = this.sneaking || this.creeping;
    // In a dart the rushing water sweeps them most of the way back (January 1,
    // 2027), and while sneaking they stay tucked but give a small pulse now and
    // then, easing a little way out and back (see updateSneakPulse).
    const dart = this.mode === 'dash' || this.mode === 'launch';
    let want = tuck ? 1 - this.updateSneakPulse(dt) : dart ? GILLS.dartDrag : 0;
    if (!tuck) this.sneakPulseIn = Math.max(this.sneakPulseIn || 0, GILLS.sneakPulseMin);
    this.gillAmount += (want - this.gillAmount) * ease(dart ? GILLS.dartEase : SNEAK.gillEase, dt);
  }

  // While sneaking: every GILLS.sneakPulseMin to sneakPulseMax seconds the
  // tucked gills ease part way out and back over GILLS.sneakPulseTime. Returns
  // how far out right now (0 to GILLS.sneakPulse), so they always read as tucked.
  updateSneakPulse(dt) {
    if (this.sneakPulseT === undefined) { this.sneakPulseT = -1; this.sneakPulseIn = GILLS.sneakPulseMin; }
    if (this.sneakPulseT < 0) {
      this.sneakPulseIn -= dt;
      if (this.sneakPulseIn <= 0) this.sneakPulseT = 0;
      return 0;
    }
    this.sneakPulseT += dt;
    const p = this.sneakPulseT / GILLS.sneakPulseTime;
    if (p >= 1) {
      this.sneakPulseT = -1;
      this.sneakPulseIn = Phaser.Math.FloatBetween(GILLS.sneakPulseMin, GILLS.sneakPulseMax);
      return 0;
    }
    return GILLS.sneakPulse * Math.sin(p * Math.PI);
  }

  // The forward gill flick (December 30, 2026; design doc, section 3): resting
  // with nothing to do (let go, in the water or on the ground, still or
  // drifting slowly), now and then the gills give a quick pulse forward and
  // settle, like a real axolotl's, every GILLS.flickMin to flickMax seconds,
  // sometimes twice in a row. Anything else going on stops it at once and
  // starts the wait over.
  updateGillFlick(dt, speed) {
    const idle = !this.guiding && this.idleTime > GILLS.idleAfter && speed < SNEAK.quietSpeed && !this.faceKey &&
      this.gulpTime <= 0 && this.wiggleTime <= 0 && !this.happy && this.gillAmount < 0.1 &&
      (this.mode === 'water' || this.mode === 'floor' || this.mode === 'land');
    if (!idle) {
      this.flickTime = -1;
      this.flickPulses = 0;
      if (this.nextFlick < GILLS.flickFirst) this.nextFlick = Phaser.Math.FloatBetween(GILLS.flickFirst, GILLS.flickMax);
      this.gillFlick += (0 - this.gillFlick) * ease(20, dt);
      return;
    }
    if (this.flickTime < 0) {
      // Waiting: for the next flick, or (between two pulses) for the second.
      this.nextFlick -= dt;
      if (this.nextFlick <= 0) {
        this.flickTime = 0;
        if (this.flickPulses <= 0) this.flickPulses = Math.random() < GILLS.doubleChance ? 2 : 1;
      }
      this.gillFlick = 0;
      return;
    }
    // One pulse: snap forward over GILLS.flickOut, ease back over GILLS.flickBack.
    this.flickTime += dt;
    const t = this.flickTime;
    if (t < GILLS.flickOut) {
      this.gillFlick = Math.sin((t / GILLS.flickOut) * Math.PI / 2);
    } else if (t < GILLS.flickOut + GILLS.flickBack) {
      const b = (t - GILLS.flickOut) / GILLS.flickBack;
      this.gillFlick = 1 - b * b * (3 - 2 * b);
    } else {
      this.gillFlick = 0;
      this.flickTime = -1;
      this.flickPulses -= 1;
      this.nextFlick = this.flickPulses > 0 ? GILLS.doubleGap : Phaser.Math.FloatBetween(GILLS.flickMin, GILLS.flickMax);
    }
  }

  animate(dt, time) {
    const s = this.sprite;
    const speed = this.vel.length();
    this.updateSneak(dt, speed);
    this.updateGillFlick(dt, speed);
    let sx = 1;
    let sy = 1;
    let angle = 0;

    // Turn to face the player after a moment of being let go.
    const settled = !this.guiding && this.idleTime > 0.4 && speed < 60 &&
      (this.mode === 'water' || this.mode === 'floor' || this.mode === 'land');
    if (settled !== this.front) {
      // Turning between swimming and resting: the old pose narrows, then the
      // new one widens, so the pictures never swap with a snap.
      // If it was partway through a turn, carry on from there.
      this.prevFront = this.turn < 0.5 ? this.prevFront : this.front;
      this.front = settled;
      if (settled) sfx.settle();
      this.turn = 1 - this.turn;
    }
    this.turn = Math.min(1, this.turn + dt / TURN_TIME);
    const showFront = this.turn < 0.5 ? this.prevFront : this.front;
    // 1 when fully showing a pose, down to 0.35 halfway through the turn.
    const half = this.turn < 0.5 ? this.turn / 0.5 : (1 - this.turn) / 0.5;
    const turnSquash = 1 - 0.65 * Math.sin(Math.min(1, half) * Math.PI / 2);

    // Walking on the sand or the dock: the legs step, the body bobs and sways.
    // Swimming: the tail sweeps side to side (see below).
    const onGround = this.mode === 'floor' || this.mode === 'land';
    const walking = onGround && !showFront && Math.abs(this.vel.x) > 12;
    if (walking) {
      // About one step cycle per 90 px walked (at full size), so the feet keep up.
      this.walkPhase = (this.walkPhase + Math.min(3.5, Math.abs(this.vel.x) / (90 * this.baseScale)) * dt) % 1;
    }
    this.walkAmount += ((walking ? 1 : 0) - this.walkAmount) * ease(10, dt);
    const swimming = !onGround && this.mode !== 'flop';
    // The tail sweeps side to side faster and wider the faster it swims
    // (December 30, 2026): barely moving while sneaking, quickest in a dart.
    if (swimming) {
      const hz = Math.min(TAIL_SWIM.maxBeats, TAIL_SWIM.minBeats + speed / TAIL_SWIM.speedPerBeat);
      this.tailPhase = (this.tailPhase + hz * dt) % 1;
    }
    const wantAmp = this.sneaking || this.creeping || speed < SNEAK.quietSpeed ? 0 : 1;
    this.tailAmp += (wantAmp - this.tailAmp) * ease(8, dt);

    if (this.faceKey) {
      s.setTexture(this.faceKey);
    } else if (showFront) {
      // Resting: a small stir of the gills every couple of seconds (January 1,
      // 2027), under the bigger flick now and then.
      const breath = Math.sin((time / 1000) * Math.PI * 2 / GILLS.breathEvery) > 0.55 ? GILLS.breath : 0;
      s.setTexture(restingKey(time, this.scene, Math.max(this.gillFlick, breath)));
    } else if (walking) {
      s.setTexture(walkingKey(this.walkPhase, this.scene, this.gillAmount));
    } else if (swimming && !(this.gillFlick > 0.05 && speed < 25)) {
      s.setTexture(swimKey(this.tailPhase, this.scene, this.gillAmount, this.tailAmp, this.gillFlick));
    } else {
      s.setTexture(sideKey(this.scene, this.gillAmount, this.gillFlick));
    }
    // The resting picture is taller; line its feet up with the side view's.
    const resting = showFront && !this.faceKey;
    s.setOrigin(0.5, resting ? RESTING.originY : 0.5);

    // Turning around left and right: the picture narrows through the middle
    // and widens the other way, over about a fifth of a second.
    s.setFlipX(false);
    const toward = this.facing;
    const step = dt / FLIP_TIME * 2;
    if (Math.abs(toward - this.faceShown) <= step) this.faceShown = toward;
    else this.faceShown += Math.sign(toward - this.faceShown) * step;
    const facingScale = Math.sign(this.faceShown || toward) * Math.max(0.12, Math.abs(this.faceShown));

    if (showFront) {
      // Breathing, gills waving.
      sy = 1 + Math.sin(time / 400) * 0.03;
    } else if (this.wiggleTime > 0) {
      // Startled wiggle: a quick shiver in place.
      angle = Math.sin(time / 25) * 0.12;
      sx = 1 + Math.sin(time / 30) * 0.05;
    } else if (this.mode === 'dash' || this.mode === 'launch') {
      sx = 1.25;
      sy = 0.85;
      angle = Phaser.Math.Clamp(Math.atan2(this.vel.y, Math.abs(this.vel.x) + 1), -0.9, 0.9) * this.facing;
    } else if (onGround) {
      // Walking: the bob and sway are added below, in step with the legs.
    } else {
      // Swimming: body-and-tail wiggle, faster when swimming faster.
      const tilt = Phaser.Math.Clamp(Math.atan2(this.vel.y, Math.abs(this.vel.x) + 1), -0.6, 0.6);
      angle = tilt * this.facing * 0.7 + Math.sin(this.tailPhase * Math.PI * 2 + 1) * 0.05;
      sx = 1 + Math.sin(time / 120) * 0.03 * Math.min(1, speed / 150);
    }

    // Ease the body's stretch toward this mode's shape, so going from a dash
    // back to swimming (or any change of mode) doesn't pop.
    const shapeK = ease(14, dt);
    this.shapeX += (sx - this.shapeX) * shapeK;
    this.shapeY += (sy - this.shapeY) * shapeK;
    sx = this.shapeX;
    sy = this.shapeY;
    // Walking: the body rises a little on each step and sways with the legs.
    const stepA = this.walkPhase * Math.PI * 2;
    sy *= 1 + this.walkAmount * 0.06 * (1 - Math.cos(stepA * 2)) / 2;
    sx *= 1 - this.walkAmount * 0.02 * (1 - Math.cos(stepA * 2)) / 2;
    const sway = this.walkAmount * 0.07 * Math.sin(stepA);

    // The big gulp: puff up while sucking in, squash to swallow, then settle.
    if (this.gulpTime > 0) {
      const p = 1 - this.gulpTime / GULP_TIME; // 0 to 1
      let puff;
      if (p < 0.25) puff = Math.sin((p / 0.25) * Math.PI / 2) * 0.2;                 // inhale: puff up
      else if (p < 0.45) puff = 0.2 - ((p - 0.25) / 0.2) * 0.3;                      // swallow: squash
      else puff = -0.1 * (1 - (p - 0.45) / 0.55) * Math.cos((p - 0.45) * 25);       // settle with a wobble
      sx *= 1 + puff * 0.8;
      sy *= 1 + puff;
    } else if (this.faceKey === ART.axolotlEat) {
      sx *= 1.06; sy *= 1.08; // mouth open, sucking
    }
    this.popScale = this.popScale ? Phaser.Math.Linear(this.popScale, 1, ease(4, dt)) : 1;

    // The happy wiggle after a rare catch, on top of everything else.
    const happy = this.happyPose();
    if (happy) {
      sx *= happy.sx;
      sy *= happy.sy;
    }

    const scale = this.baseScale * this.popScale * this.growShare(dt);
    s.setScale(scale * sx * turnSquash * facingScale * (happy ? happy.twirl : 1), scale * sy);
    // Lean and wobble ease toward their new angle rather than jumping to it.
    const wantAngle = showFront ? 0 : angle;
    this.lean += Phaser.Math.Angle.Wrap(wantAngle - this.lean) * ease(16, dt);
    s.rotation = this.lean + (showFront ? 0 : sway) + (happy ? happy.tilt : 0);

    this.updateBulge(scale);
    this.updatePeek();
  }

  // Hiding: the body and tail (the side picture without its head) behind the
  // cover, and the face (the resting picture's head) in front of it, looking out.
  updatePeek() {
    const hiding = this.mode === 'hide';
    this.face.setVisible(hiding);
    if (!hiding) return;
    const s = this.sprite;
    s.setTexture(hideBodyKey(this.tailPhase, this.scene));
    const t = this.scene.time ? this.scene.time.now : 0;
    const puff = this.powerTime > 0 ? 1.1 : 1;         // cheeks puffed for the power gulp
    const breathe = 1 + Math.sin(t / 400) * 0.03;
    const scale = this.baseScale * (this.popScale || 1) * puff;
    // Mouth open while it sucks or gulps, and wide open for a power gulp.
    const eating = this.gulpTime > 0 || this.faceKey === ART.axolotlEat;
    const key = hideFaceKey(this.powerTime > 0 ? 'big' : eating ? 'open' : 'smile', this.scene);
    const H = key === ART.axolotlIdle ? { width: RESTING.width, height: RESTING.height, head: RESTING.head } : HIDE_FACE;
    this.face.setTexture(key)
      .setOrigin(H.head.x / H.width, H.head.y / H.height)
      .setPosition(this.hideHead.x, this.hideHead.y)
      .setScale(scale, scale * breathe)
      .setRotation(this.happy ? (this.happyPose() || { tilt: 0 }).tilt : 0)
      .setAlpha(s.alpha);
  }

  // The lump slides from the head down the body during the second half of a gulp.
  updateBulge(scale) {
    const p = 1 - this.gulpTime / GULP_TIME;
    const showing = this.gulpTime > 0 && p > 0.35 && !(this.front && !this.faceKey) && this.mode !== 'hide';
    this.bulge.setVisible(showing);
    if (!showing) return;
    const t = (p - 0.35) / 0.65;                       // 0 at the throat, 1 down in the tummy
    const lx = (40 - t * 55) * this.facing * scale;    // along the body, in the picture's pixels
    const ly = 6 * scale;
    const r = this.sprite.rotation;
    this.bulge.setPosition(
      this.x + lx * Math.cos(r) - ly * Math.sin(r),
      this.y + lx * Math.sin(r) + ly * Math.cos(r)
    );
    this.bulge.setScale(scale * (0.9 - t * 0.4));
    this.bulge.setAlpha(t < 0.8 ? 0.9 : 0.9 * (1 - (t - 0.8) / 0.2));
  }
}
