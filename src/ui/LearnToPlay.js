// LearnToPlay.js: Learn to play (design doc, section 2).
//
// PlayScene runs this when the level is started with { learn: true }.
// A cartoon hand (a finger on phones and tablets, a mouse pointer on
// computers) does each move on the real axolotl, one after another, while a
// banner at the top shows a picture and a few words. Then the player gets
// 10 seconds to try anything, and the level starts fresh.
//
// The moves, in order:
//   swim   - hold and move
//   rest   - let go
//   floor  - guide it down to walk on the sand
//   eat    - swim into worms and little snails; skip hydra, bottle caps and big pointy snails
//   creep  - keep the finger close and it creeps quietly (sneaking); tap a close shrimp to pounce
//   dash   - a quick tap
//   jump   - guide it up past the water
//   land   - onto the dock, walk, and flop back when energy runs out
//   hide   - into a pot while a turtle looks around
//   plant  - double-tap a plant's middle to hide behind it, tap the head for
//            a power gulp, double-tap outside to come out
//   sling  - press the glowing ring around the axolotl, pull back, let go
//
// Each move is a little script (a generator function) that moves the hand
// and presses or lets go, exactly like a finger would. While the hand is
// pressed, the axolotl is guided toward it with the same code as a real
// finger, so what you see is what the game really does.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { LEVEL, ENERGY, MOVE, SNEAK } from '../config.js';
import { LEVEL1 } from '../levels/level1.js';
import { sfx } from '../systems/sounds.js';
import { drawingKey } from '../art/drawings.js';
import { loadSave, axolotlName } from '../systems/save.js';
import { onResize } from './layout.js';
import TurtleLook from '../art/turtleLook.js';

const PRACTICE_SECONDS = 10;
const STEP_TIMEOUT = 18;        // a move that gets stuck moves on after this many seconds
const GAP = 0.6;                // seconds between moves
const FULL = ENERGY.finaleNeeded + 10;  // energy for the demos: past the flag
const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';

// Phones and tablets get a finger; computers get a mouse pointer.
function usesTouch(scene) {
  try {
    if (window.matchMedia('(pointer: fine)').matches) return false;
    if (window.matchMedia('(pointer: coarse)').matches) return true;
  } catch (err) {
    // Older browser: fall through.
  }
  return Boolean(scene.sys.game.device.input.touch);
}

// What each move's banner says and shows. The words differ for touch and mouse
// only where the gesture is named.
const STEPS = [
  {
    id: 'swim', icons: [ART.axolotlSwim], keepHold: true, // the next move is letting go
    touch: 'Hold your finger down and move it. The axolotl swims after it.',
    mouse: 'Hold the mouse button down and move. The axolotl swims after it.',
  },
  {
    id: 'rest', icons: [ART.axolotlIdle],
    touch: 'Let go and it rests, looking at you.',
    mouse: 'Let go of the button and it rests, looking at you.',
  },
  {
    id: 'floor', icons: [ART.axolotlSwim],
    touch: 'Guide it down to the sand to walk.',
    mouse: 'Guide it down to the sand to walk.',
  },
  {
    // (The snails are swap-in drawings, public/assets/drawings/.)
    id: 'eat', icons: [ART.bloodworm, ART.earthworm, 'Food_Snail_Bladder', ART.hydra, ART.bottleCap, 'Food_Bad_Snail_Trumpet'],
    bad: [false, false, false, true, true, true],
    touch: 'Eat worms and little snails. Skip hydra, bottle caps and big pointy snails.',
    mouse: 'Eat worms and little snails. Skip hydra, bottle caps and big pointy snails.',
  },
  {
    id: 'creep', icons: [ART.axolotlSwim, ART.cherryShrimp],
    touch: 'Keep your finger close and it creeps quietly. Turtles barely notice, and shrimp let you get close. Then tap on one to pounce!',
    mouse: 'Keep the mouse close and it creeps quietly. Turtles barely notice, and shrimp let you get close. Then click on one to pounce!',
  },
  {
    id: 'dash', icons: [ART.dashTrail],
    touch: 'Tap quickly to dash there. It uses a little energy.',
    mouse: 'Click quickly to dash there. It uses a little energy.',
  },
  {
    id: 'jump', icons: [ART.splash],
    touch: 'Guide it up past the water to jump.',
    mouse: 'Guide it up past the water to jump.',
  },
  {
    id: 'land', icons: [ART.dock],
    touch: 'Guide it onto the dock to walk on land. When energy runs out, it flops back.',
    mouse: 'Guide it onto the dock to walk on land. When energy runs out, it flops back.',
  },
  {
    id: 'hide', icons: [ART.turtle],
    touch: 'A turtle! Hide in a pot. It can\'t see you in there.',
    mouse: 'A turtle! Hide in a pot. It can\'t see you in there.',
  },
  {
    id: 'plant', icons: ['Plant_AnubiasBarteri'], // a swap-in drawing (public/assets/drawings/)
    touch: 'Double-tap the middle of a plant to hide behind it. Tap its head for a power gulp, or near it to aim. Double-tap away to come out.',
    mouse: 'Double-click the middle of a plant to hide behind it. Click its head for a power gulp, or near it to aim. Double-click away to come out.',
  },
  {
    id: 'sling', icons: [ART.logJam],
    touch: 'Bar past the flag? Press the glowing ring, pull back and let go to smash the sticks. The dots show where it goes.',
    mouse: 'Bar past the flag? Click and hold the glowing ring, pull back and let go to smash the sticks. The dots show where it goes.',
  },
];

export default class LearnToPlay {
  constructor(scene) {
    this.scene = scene;
    this.ax = scene.axolotl;
    this.touch = usesTouch(scene);
    this.demo = true;          // true while the hand is showing moves (real input waits)
    this.dt = 0;
    this.pressed = false;
    this.charging = false;

    // The hand (or mouse pointer), in the level, above everything in the water.
    this.hand = scene.add.image(0, 0, this.touch ? ART.hintGuide : ART.hintMouse)
      .setDepth(96).setAlpha(0);
    // The fingertip (or pointer tip) is the image's origin.
    if (this.touch) this.hand.setOrigin(0.5, 0.08);
    else this.hand.setOrigin(14 / 96, 8 / 96);
    // A soft ring under the tip while it presses.
    this.ring = scene.add.graphics().setDepth(95);

    this.buildBanner();
    this.script = this.run();
  }

  // ---------- the banner at the top ----------

  buildBanner() {
    const scene = this.scene;
    this.banner = scene.add.container(0, 0).setScrollFactor(0).setDepth(110);
    this.panel = scene.add.graphics();
    this.iconBox = scene.add.container(0, 0);
    this.words = scene.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '28px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 5,
      lineSpacing: 2,
    }).setOrigin(0, 0.5);
    this.dots = scene.add.graphics();
    this.countRing = scene.add.graphics();
    this.countText = scene.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '46px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 7,
    }).setOrigin(0.5);
    this.banner.add([this.panel, this.iconBox, this.words, this.dots, this.countRing, this.countText]);
    this.layout();
    onResize(scene, () => this.layout());
    this.banner.setAlpha(0);
  }

  layout() {
    const W = this.scene.scale.width;
    this.panelW = Math.min(760, W - 120);
    this.panelH = 96;
    // High up, so the hand stays in view when it shows a jump or the dock.
    this.banner.setPosition(W / 2, 120);
    const w = this.panelW;
    const h = this.panelH;
    this.panel.clear();
    this.panel.fillStyle(0x0b2a3a, 0.72).fillRoundedRect(-w / 2, -h / 2, w, h, 26);
    this.panel.lineStyle(4, 0xffffff, 0.8).strokeRoundedRect(-w / 2, -h / 2, w, h, 26);
    this.iconBox.setPosition(-w / 2 + 58, 0);
    this.countRing.setPosition(-w / 2 + 58, 0);
    this.countText.setPosition(-w / 2 + 58, 0);
    this.words.setPosition(-w / 2 + 114, 0);
    this.words.setWordWrapWidth(w - 140);
    if (this.stepIndex !== undefined) this.drawDots(this.stepIndex);
  }

  // One dot per move, plus one for the practice.
  drawDots(current) {
    const count = STEPS.length + 1;
    const gap = 26;
    const y = this.panelH / 2 + 18;
    this.dots.clear();
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * gap;
      this.dots.fillStyle(0x0b2a3a, 0.6).fillCircle(x, y, 9);
      this.dots.fillStyle(i < current ? 0xffd6e6 : i === current ? 0xffd23f : 0xffffff, i <= current ? 1 : 0.35)
        .fillCircle(x, y, i === current ? 8 : 6);
    }
  }

  showBanner(index, text, icons, bad = []) {
    this.stepIndex = index;
    this.words.setText(text);
    // Shrink long lines a little so they fit in two lines.
    this.words.setFontSize(text.length > 70 ? 22 : 26);
    this.iconBox.removeAll(true);
    const scene = this.scene;
    const n = icons.length;
    icons.forEach((key, i) => {
      const img = scene.add.image(0, 0, drawingKey(scene, key));
      // One big picture, or a grid: 2 across (up to 4 pictures) or 3 across (5 or 6).
      const cols = n > 4 ? 3 : 2;
      const rows = Math.ceil(n / cols);
      const step = n > 4 ? 33 : 42;
      const box = n > 4 ? 30 : n > 1 ? 38 : 80;
      img.setScale(Math.min(box / img.width, box / img.height));
      if (n > 1) img.setPosition(((i % cols) - (cols - 1) / 2) * step, (Math.floor(i / cols) - (rows - 1) / 2) * step);
      this.iconBox.add(img);
      if (bad[i]) this.iconBox.add(scene.add.image(img.x, img.y, ART.hintNo).setScale(0.42 * box / 38));
    });
    this.countRing.clear();
    this.countText.setText('');
    this.drawDots(index);
    // A little pop as each new move comes up.
    this.banner.setAlpha(1).setScale(0.92);
    scene.tweens.add({ targets: this.banner, scale: 1, duration: 260, ease: 'Back.easeOut' });
    sfx.pick(index);
  }

  // ---------- the hand ----------

  get tip() { return { x: this.hand.x, y: this.hand.y }; }

  clampPoint(x, y) {
    return {
      x: Phaser.Math.Clamp(x, 40, LEVEL.width - 40),
      y: Phaser.Math.Clamp(y, LEVEL.waterY - 220, LEVEL.height - 20),
    };
  }

  *showHand(x, y) {
    const p = this.clampPoint(x, y);
    this.hand.setPosition(p.x, p.y + 30).setScale(1);
    for (let t = 0; t < 0.3; t += this.dt) {
      const k = t / 0.3;
      this.hand.setAlpha(k).setY(p.y + 30 * (1 - k));
      yield;
    }
    this.hand.setAlpha(1).setPosition(p.x, p.y);
  }

  *hideHand() {
    const y = this.hand.y;
    for (let t = 0; t < 0.3; t += this.dt) {
      const k = t / 0.3;
      this.hand.setAlpha(1 - k).setY(y - 30 * k);
      yield;
    }
    this.hand.setAlpha(0);
  }

  // Glide the hand to a spot (or to a moving spot, given as a function) over some seconds.
  *move(to, seconds) {
    const from = { x: this.hand.x, y: this.hand.y };
    for (let t = 0; t < seconds; t += this.dt) {
      const goal = typeof to === 'function' ? to() : to;
      const p = this.clampPoint(goal.x, goal.y);
      const k = Phaser.Math.Easing.Sine.InOut(Math.min(1, t / seconds));
      this.hand.setPosition(Phaser.Math.Linear(from.x, p.x, k), Phaser.Math.Linear(from.y, p.y, k));
      yield;
    }
    const goal = typeof to === 'function' ? to() : to;
    const p = this.clampPoint(goal.x, goal.y);
    this.hand.setPosition(p.x, p.y);
  }

  // Walk the hand along a path: path(t) gives the spot for t from 0 to 1.
  *along(path, seconds) {
    for (let t = 0; t < seconds; t += this.dt) {
      const q = path(Math.min(1, t / seconds));
      const p = this.clampPoint(q.x, q.y);
      this.hand.setPosition(p.x, p.y);
      yield;
    }
  }

  *wait(seconds) {
    for (let t = 0; t < seconds; t += this.dt) yield;
  }

  *until(test, maxSeconds) {
    for (let t = 0; t < maxSeconds && !test(); t += this.dt) yield;
  }

  press() {
    this.pressed = true;
    this.hand.setScale(0.85);
    this.scene.effects.burst(ART.foodPop, this.hand.x, this.hand.y, { scale: 1.6, alpha: 0, duration: 400 }, 95)
      .setScale(0.4);
  }

  release() {
    this.pressed = false;
    this.hand.setScale(1);
    if (this.charging) {
      this.charging = false;
      this.scene.setSlowMo(1);
    }
    this.ax.stopGuiding();
  }

  // ---------- the moves ----------

  *swim() {
    const ax = this.ax;
    const p0 = { x: ax.x, y: ax.y };
    yield* this.showHand(p0.x + 170, p0.y + 30);
    this.press();
    yield* this.move({ x: p0.x + 330, y: p0.y - 60 }, 1.3);
    yield* this.move({ x: p0.x + 250, y: p0.y + 120 }, 1.0);
    yield* this.move({ x: p0.x + 90, y: p0.y + 40 }, 1.1);
    yield* this.wait(0.3);
  }

  *rest() {
    this.release();
    yield* this.hideHand();
    yield* this.until(() => this.ax.front, 2.5);
    yield* this.wait(1.4);
  }

  *floor() {
    const ax = this.ax;
    const scene = this.scene;
    yield* this.showHand(ax.x + 120, ax.y + 40);
    this.press();
    const x1 = ax.x + 200;
    yield* this.move({ x: x1, y: scene.floorAt(x1) - 20 }, 1.3);
    yield* this.until(() => ax.mode === 'floor', 2.5);
    yield* this.along((t) => {
      const x = x1 + 260 * t;
      return { x, y: scene.floorAt(x) - 20 };
    }, 2.2);
    this.release();
    yield* this.hideHand();
  }

  *eat() {
    const ax = this.ax;
    const items = this.scene.foods.items;
    const near = (good) => items
      // (Shrimp are left out: they dart away from a hand that comes at them head-on.)
      .filter((it) => it.alive && it.info.good === good && !it.info.dart && it.type !== 'shiny' && it.sprite.y > LEVEL.waterY + 60)
      .map((it) => ({ it, d: Phaser.Math.Distance.Between(ax.x, ax.y, it.sprite.x, it.sprite.y) }))
      .filter((o) => o.d < 1000)
      .sort((a, b) => a.d - b.d)[0];

    const food = near(true);
    if (food) {
      const s = food.it.sprite;
      yield* this.showHand(ax.x + ax.facing * 90, ax.y - 50);
      this.press();
      yield* this.move(() => ({ x: s.x, y: s.y }), Phaser.Math.Clamp(food.d / 320, 1.0, 2.6));
      yield* this.until(() => !food.it.alive, 2.5);
      yield* this.wait(0.4);
      this.release();
      yield* this.hideHand();
    }

    // A bad food nearby gets a "not this one" sign for a moment.
    const bad = near(false);
    if (bad) {
      const s = bad.it.sprite;
      const no = this.scene.add.image(s.x, s.y, ART.hintNo).setDepth(96).setScale(0.2);
      this.scene.tweens.add({ targets: no, scale: 0.9, duration: 300, ease: 'Back.easeOut' });
      for (let t = 0; t < 1.8; t += this.dt) {
        no.setPosition(s.x, s.y);
        yield;
      }
      no.destroy();
    }
    yield* this.wait(0.3);
  }

  *dash() {
    const ax = this.ax;
    // Tap toward the open water, heading back toward the dock for later.
    const dir = ax.x > LEVEL.bankEndX + 700 ? -1 : 1;
    for (let i = 0; i < 2; i++) {
      const spot = this.clampPoint(ax.x + dir * 280, Math.max(LEVEL.waterY + 120, ax.y - 60));
      yield* this.showHand(spot.x, spot.y);
      yield* this.wait(0.25);
      this.press();
      yield* this.wait(0.1);
      this.release();
      if (ax.canDash()) ax.dash(this.hand.x, this.hand.y);
      yield* this.wait(0.35);
      yield* this.hideHand();
      yield* this.wait(0.5);
    }
  }

  *jump() {
    const ax = this.ax;
    // Jump out in open water, away from the dock.
    const dir = ax.x < LEVEL.bankEndX + 500 ? 1 : -1;
    yield* this.showHand(ax.x + dir * 80, ax.y - 30);
    this.press();
    yield* this.move(() => ({ x: ax.x + dir * 160, y: LEVEL.waterY - 70 }), 1.4);
    yield* this.until(() => ax.mode === 'air', 3);
    yield* this.wait(0.2);
    this.release();
    yield* this.hideHand();
    yield* this.until(() => ax.mode === 'water' && ax.modeTime > 0.4, 3);
  }

  *land() {
    const ax = this.ax;
    const scene = this.scene;
    // Swim to just off the end of the dock, under the water...
    const off = { x: LEVEL.bankEndX + 75, y: LEVEL.waterY + 50 };
    yield* this.showHand(ax.x - 120, ax.y - 30);
    this.press();
    const dist = Phaser.Math.Distance.Between(ax.x, ax.y, off.x, off.y);
    yield* this.move(off, Phaser.Math.Clamp(dist / 360, 0.8, 2.6));
    yield* this.until(() => Phaser.Math.Distance.Between(ax.x, ax.y, off.x, off.y) < 60, 4);
    // ...then up onto it.
    yield* this.move({ x: LEVEL.bankEndX - 90, y: LEVEL.waterY - 40 }, 0.6);
    yield* this.until(() => ax.mode === 'land', 2);
    if (ax.mode === 'water') {
      ax.climbOntoBank();
      yield* this.until(() => ax.mode === 'land', 1);
    }
    // Walk along the dock. Walking on land uses energy...
    yield* this.move({ x: 70, y: LEVEL.bankTopY - 30 }, 1.6);
    yield* this.wait(0.4);
    // ...and when it runs out, it flops back into the water.
    scene.setEnergy(1);
    const goal = { x: LEVEL.bankEndX - 60, y: LEVEL.bankTopY - 30 };
    const from = { x: this.hand.x, y: this.hand.y };
    for (let t = 0; t < 2.5 && ax.mode === 'land'; t += this.dt) {
      const k = Phaser.Math.Easing.Sine.InOut(Math.min(1, t / 1.4));
      this.hand.setPosition(Phaser.Math.Linear(from.x, goal.x, k), Phaser.Math.Linear(from.y, goal.y, k));
      yield;
    }
    // Let go as soon as it flops, so it isn't guided straight back up.
    this.release();
    yield* this.hideHand();
    yield* this.until(() => ax.mode === 'water' && ax.modeTime > 0.6, 3.5);
  }

  *hide() {
    const ax = this.ax;
    const scene = this.scene;
    // The nearest pot.
    const pot = LEVEL1.hideSpots.slice()
      .sort((a, b) => Phaser.Math.Distance.Between(ax.x, ax.y, a.x, a.y) - Phaser.Math.Distance.Between(ax.x, ax.y, b.x, b.y))[0];
    yield* this.showHand(ax.x + 100, ax.y + 40);
    this.press();
    const dist = Phaser.Math.Distance.Between(ax.x, ax.y, pot.x, pot.y);
    yield* this.move(pot, Phaser.Math.Clamp(dist / 330, 1.0, 2.6));
    yield* this.until(() => scene.isHidden() && ax.vel.length() < 80, 4);

    // A turtle paddles over with its "uh-oh", looks around, and gives up.
    const turtle = new TurtleLook(scene, pot.x + 640, pot.y - 260, 0.8, 18).setFacing(-1);
    const stop = { x: pot.x + 250, y: pot.y - 160 };
    const start = { x: turtle.x, y: turtle.y };
    sfx.warn();
    scene.effects.burst(ART.warning, start.x, start.y, { scale: 1.6, alpha: 0, duration: 700 }, 17).setScale(0.5);
    for (let t = 0; t < 1.6; t += this.dt) {
      const k = Phaser.Math.Easing.Sine.Out(Math.min(1, t / 1.6));
      turtle.setPosition(Phaser.Math.Linear(start.x, stop.x, k), Phaser.Math.Linear(start.y, stop.y, k) + Math.sin(t * 6) * 4);
      yield;
    }
    const huh = scene.add.text(stop.x, stop.y - 80, '?', {
      fontFamily: FONT, fontSize: '56px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 7,
    }).setOrigin(0.5).setDepth(19);
    for (let t = 0; t < 1.6; t += this.dt) {
      turtle.setFacing(Math.floor(t / 0.4) % 2 === 0 ? -1 : 1); // looking left and right
      yield;
    }
    huh.destroy();
    turtle.setFacing(1);
    for (let t = 0; t < 1.3; t += this.dt) {
      const k = t / 1.3;
      turtle.setPosition(stop.x + 420 * k, stop.y - 40 * k).setAlpha(1 - k);
      yield;
    }
    turtle.destroy();
    yield* this.wait(0.3);
  }

  // Two quick presses where the hand is (a double tap or double click).
  *doubleTap() {
    for (let i = 0; i < 2; i++) {
      this.press();
      yield* this.wait(0.08);
      this.release();
      yield* this.wait(0.12);
    }
  }

  *plant() {
    const ax = this.ax;
    const scene = this.scene;
    const plant = scene.plants.nearest(ax.x, ax.y);
    if (!plant) return;
    // Swim up beside the plant, close enough for a dash to reach it.
    const side = ax.x < plant.x ? -1 : 1;
    const mid = plant.hideSpot();
    const beside = { x: plant.x + side * (plant.width * 0.5 + 90), y: mid.y - 20 };
    yield* this.showHand(ax.x + side * -60, ax.y - 30);
    this.press();
    const dist = Phaser.Math.Distance.Between(ax.x, ax.y, beside.x, beside.y);
    yield* this.move(beside, Phaser.Math.Clamp(dist / 330, 0.8, 2.6));
    yield* this.until(() => Phaser.Math.Distance.Between(ax.x, ax.y, beside.x, beside.y) < 70, 3);
    this.release();
    yield* this.wait(0.3);

    // Double-tap the plant's middle: it tucks in behind, head and tail tip out.
    yield* this.move(() => plant.hideSpot(), 0.7);
    yield* this.doubleTap();
    scene.hideBehind(plant);
    yield* this.wait(0.3);
    yield* this.hideHand();
    yield* this.wait(1.0);

    // Two worms drift by, a little way off...
    const head = ax.headPoint();
    const reach = 58 * (ax.baseScale / 0.5) * (ax.gulpReach || 1) * 1.5;
    scene.foods.add('bloodworm', head.x + ax.facing * reach * 0.75, head.y - reach * 0.35);
    scene.foods.add('bloodworm', head.x + ax.facing * reach * 0.55, head.y + reach * 0.45);
    yield* this.wait(0.8);
    // ...and a tap on the head pulls them in with a power gulp.
    yield* this.showHand(head.x + 40, head.y + 60);
    yield* this.move(() => ax.headPoint(), 0.5);
    this.press();
    yield* this.wait(0.1);
    this.release();
    scene.powerGulp();
    yield* this.wait(1.6);

    // Double-tap out in the open water to come out.
    const out = { x: plant.x + side * (plant.width * 0.5 + 160), y: mid.y - 120 };
    yield* this.move(out, 0.8);
    yield* this.doubleTap();
    scene.leaveCover(out.x, out.y);
    yield* this.wait(0.3);
    yield* this.hideHand();
    yield* this.wait(0.8);
  }

  // Creeping: press right by the axolotl and move the finger slowly, staying
  // close. The ring around it turns a soft blue: it's sneaking.
  *creep() {
    const ax = this.ax;
    const dir = ax.x > LEVEL.width - 900 ? -1 : 1;
    yield* this.showHand(ax.x + dir * 40, ax.y + 20);
    this.press();
    const from = { x: ax.x + dir * 40, y: ax.y + 20 };
    const k = ax.baseScale / 0.5;
    // Slowly, so the finger stays inside the ring (it creeps at SNEAK.creepSpeed).
    const go = SNEAK.creepSpeed * 3.2;
    yield* this.along((t) => ({ x: from.x + dir * go * t, y: from.y - 20 * k * Math.sin(t * Math.PI) }), 3.2);
    yield* this.wait(0.5);
    this.release();
    yield* this.hideHand();
  }

  *sling() {
    const ax = this.ax;
    const scene = this.scene;
    scene.setEnergy(FULL);
    yield* this.until(() => ax.canCharge(), 2);
    yield* this.wait(0.6); // (so the glowing ring shows first)
    // Press on the glowing ring, on the side away from where it will go...
    const dir = ax.x > LEVEL.width - 600 ? -1 : 1;
    const k = ax.baseScale / 0.5;
    const onRing = () => ({ x: ax.x - dir * (MOVE.slingRingInner + MOVE.slingRingOuter) / 2 * k, y: ax.y + 15 * k });
    if (this.hand.alpha < 1) yield* this.showHand(onRing().x - dir * 60, onRing().y + 40);
    yield* this.move(onRing, 0.6);
    if (!ax.canCharge()) return;
    this.press();
    this.charging = true;
    this.slingFrom = { x: this.hand.x, y: this.hand.y };
    ax.startCharge();
    scene.setSlowMo(MOVE.chargeSlowMo);
    // ...pull back (down and away from where it will go)...
    const anchor = this.slingFrom;
    yield* this.move({ x: anchor.x - dir * 150, y: anchor.y + 60 }, 1.3);
    yield* this.wait(0.6);
    // ...and let go.
    const ready = ax.mode === 'charge' && ax.power > 0.15;
    this.release();
    if (ready) scene.launchSling();
    else ax.cancelCharge();
    yield* this.hideHand();
    yield* this.wait(1.2);
  }

  // ---------- the whole lesson ----------

  *run() {
    yield* this.wait(0.6);
    for (let i = 0; i < STEPS.length; i++) {
      const step = STEPS[i];
      this.scene.setEnergy(step.id === 'land' ? Math.max(this.scene.energy, 30) : FULL);
      // "The axolotl" in the words becomes the player's axolotl's name (Albus until named).
      const words = (this.touch ? step.touch : step.mouse).replace(/\bthe axolotl\b/gi, axolotlName(loadSave()));
      this.showBanner(i, words, step.icons, step.bad);
      this.stepTime = 0;
      const moves = this[step.id]();
      while (!moves.next().done) {
        if (this.stepTime > STEP_TIMEOUT) break; // stuck: move on
        yield;
      }
      if (step.keepHold && this.stepTime <= STEP_TIMEOUT) continue;
      // Tidy up between moves.
      if (this.pressed) this.release();
      if (this.scene.hideCover) this.scene.leaveCover(this.ax.x + this.ax.facing * 120, this.ax.y - 60);
      if (this.ax.mode === 'charge') this.ax.cancelCharge();
      this.scene.setSlowMo(1);
      if (this.hand.alpha > 0) yield* this.hideHand();
      yield* this.wait(GAP);
    }
    yield* this.practice();
  }

  // Ten seconds to try everything, with a countdown, then the real level.
  *practice() {
    const scene = this.scene;
    this.demo = false;
    scene.setEnergy(FULL);
    this.showBanner(STEPS.length, this.touch ? 'Your turn! Try them all.' : 'Your turn! Try them all with the mouse.', []);
    sfx.ready();
    let shown = -1;
    for (let t = 0; t < PRACTICE_SECONDS; t += this.dt) {
      const left = Math.ceil(PRACTICE_SECONDS - t);
      if (left !== shown) {
        shown = left;
        this.countText.setText(String(left)).setScale(1.25);
        scene.tweens.add({ targets: this.countText, scale: 1, duration: 250, ease: 'Sine.easeOut' });
        if (left <= 3) sfx.tap();
      }
      // A ring that empties as the time runs out.
      const share = 1 - t / PRACTICE_SECONDS;
      this.countRing.clear();
      this.countRing.lineStyle(10, 0xffffff, 0.25).strokeCircle(0, 0, 36);
      this.countRing.lineStyle(10, 0xffd23f, 1).beginPath()
        .arc(0, 0, 36, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2, false).strokePath();
      // Keep enough energy to try every move.
      if (scene.energy < 30 && this.ax.mode !== 'land') scene.setEnergy(FULL);
      yield;
    }
    this.countRing.clear();
    this.countText.setText('');
    this.done = true;
    scene.endLearn(true);
  }

  // ---------- every frame (PlayScene calls this before the axolotl moves) ----------

  update(realDt) {
    if (this.done) return;
    this.dt = realDt;
    this.stepTime = (this.stepTime || 0) + realDt;
    this.script.next();

    // While pressed, the hand guides the axolotl like a finger does,
    // or pulls the slingshot back.
    if (this.pressed) {
      const ax = this.ax;
      if (this.charging) {
        // (pulled from where the hand pressed the ring, like a finger)
        const from = this.slingFrom || ax;
        if (ax.mode === 'charge') ax.setPull(this.hand.x - from.x, this.hand.y - from.y);
      } else {
        ax.guide(this.hand.x, this.hand.y);
      }
    }
    this.ring.clear();
    if (this.pressed && this.hand.alpha > 0) {
      this.ring.fillStyle(0xffffff, 0.35).fillCircle(this.hand.x, this.hand.y, 20);
      this.ring.lineStyle(3, 0xffffff, 0.8).strokeCircle(this.hand.x, this.hand.y, 20);
    }
  }
}
