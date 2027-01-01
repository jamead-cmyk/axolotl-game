// PlayScene.js: the first level, the aquarium.
//
// How to play (taught by Learn to play on level 1's start screen; see LearnToPlay.js):
//   - Press and hold to guide the axolotl: it swims after the finger. Hold the
//     finger close to it (inside a faint ring) and it sneaks. Let go and it rests.
//   - It eats food it touches. Red bloodworms and pink-brown earthworms are good.
//     Bad foods (bottle caps, spiny shrimp, trumpet snails; hydra in later levels) cost a quarter heart.
//   - The energy bar in the top-left corner, four hearts just right of it.
//     Bad food and bites cost a quarter heart each; a rare find gives a whole heart back. Out of hearts,
//     it looks worried, swims to the nearest plant and hides there 15 seconds
//     while its hearts fill back up; then the player has control again.
//   - A quick tap makes a small dart toward that spot (pouncing on a close shrimp).
//   - A quick flick, or a double tap, makes a big dart: farther and faster, it
//     costs more energy and drives snapping turtles off when it hits them
//     anywhere but the face.
//   - Guide it above the water to jump. Climb onto the floating dock (far left)
//     for earthworms and a shiny find.
//   - Baby snapping turtles paddle about. When one notices you it makes ripples
//     and an "uh-oh" sound; swim away or hide in a flower pot. If it gets almost
//     touching, or its strike reaches, the axolotl gets bitten (a quarter heart) and dashes off.
//   - Light green plants (Anubias and Java fern) sway on the sand. The axolotl
//     swims in front of them. Double-tap a plant's middle, close enough that a
//     dash would reach it, and it hides behind it, head and tail tip showing.
//     Turtles can't see it there and swim away. Tap its head for a power gulp,
//     which sucks in everything close by, bad foods too. Tap out in the water to
//     blow a trap bubble that way: food it touches floats up in a bubble for a
//     few seconds, so dart out and eat it. Double-tap outside the plant to
//     come out.
//   - Past the big pot, a pirate chest bubbles on the sand at the foot of the
//     shore. Every 20 seconds its lid pops open and lets out a big bubble: swim
//     through it for a water-filled bubble helmet, then climb out onto the shore.
//     Out of the water, hits (red claw crab pinches) cost a quarter of the
//     helmet's bubble meter instead of hearts, and the helmet pops when it's
//     empty. Without one, the axolotl has 10 seconds to get back to the water,
//     then loses a quarter heart every 5 seconds (design doc, section 9).
//   - Fill the energy bar past the flag, then big-dart (flick or double tap)
//     into the sticks plugging the big pot at the far right, and swim into the glow.
//
// The level is wider than the screen; the camera follows the axolotl
// like a 2D Mario game. The screen can be any shape (see main.js).
//
// Learn to play: started with { learn: true }, the same level becomes a
// practice tank. There are no turtles and no look at the finish, nothing
// eaten counts toward growing or gets saved, and a cartoon hand shows each
// move before 10 seconds of practice. Then the level restarts for real.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { GROWTH, LEVEL_GROWTH, LEVEL, PAINT, ENERGY, MOVE, EAT, RARE, PLANT, HEALTH, SNEAK, FRENZY, TRAP, THREAT, WIGGLE, SHORE, HELMET, SHRIMP } from '../config.js';
import { LEVEL1, floorAt, BANK_X } from '../levels/level1.js';
import { addSand } from '../art/drawSand.js';
import Chest from '../objects/Chest.js';
import Crab from '../objects/Crab.js';
import BubbleMeter from '../ui/BubbleMeter.js';
import { makeShoreTextures, SHORE_ART, SHORE_TOP, SHORE_BLEND } from '../art/drawShore.js';
import Axolotl from '../objects/Axolotl.js';
import Turtle from '../objects/Turtle.js';
import Hatchling from '../objects/Hatchling.js';
import Foods from '../objects/Foods.js';
import { angleOffFace } from '../objects/shrimpBrain.js';
import Plants from '../objects/Plants.js';
import BubbleTrap from '../objects/BubbleTrap.js';
import { coverAt, powerGulpArea } from '../objects/hiding.js';
import EnergyMeter from '../ui/EnergyMeter.js';
import Hearts, { heartKey } from '../ui/Hearts.js';
import LearnToPlay from '../ui/LearnToPlay.js';
import Effects from '../systems/effects.js';
import { loadSave, writeSave } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { onResize } from '../ui/layout.js';
import { foundBanner } from '../ui/newThing.js';
import { catchRarity } from '../systems/rarity.js';
import {
  rareForRun, giftForRun, addPlayTime, rareEaten, recordEaten, recordSeen, awardDecor,
  checkMorphs, unlockNextFact, unlockFact,
} from '../systems/progress.js';
import { sneakShrimpEaten } from '../systems/sneak.js';
import {
  newFrenzy, frenzyEat, frenzyBadFood, frenzyStop, frenzyActive, frenzyLeft,
} from '../systems/frenzy.js';
import {
  BAD_FOODS, RARE_FOODS, DECORATIONS, GOOD_FOODS, FACTS, RARE_MORPHS,
} from '../content/collection.js';
import { glows } from '../art/axolotlLook.js';
import { eatGood, scaleFor } from '../systems/growth.js';
import { showGrowUp } from '../ui/growUp.js';
import Clams from '../objects/Clams.js';
import { blackClamThisRun } from '../systems/pearls.js';
import { clamPreview } from './clamPreview.js';

// How far the pause button is from the right edge (the full-screen button is in the corner).
const PAUSE_FROM_RIGHT = 130;

// The movement guide at the start of a level run: fully shown for a moment,
// then fading away over 5 seconds.
const MOVE_GUIDE_HOLD = 1.5;
const MOVE_GUIDE_FADE = 5;

// A bright color at a point around the rainbow (turns: 0 to 1 is once round),
// as a 0xRRGGBB number for a tint; sat 0 to 1.
function hueColor(turns, sat = 1) {
  const h = ((turns % 1) + 1) % 1 * 6;
  const f = (n) => {
    const k = (n + h) % 6;
    const c = Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(255 * (1 - sat * c));
  };
  return (f(5) << 16) | (f(3) << 8) | f(1);
}

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('PlayScene');
  }

  create(data = {}) {
    // Which level this is (levels/levels.js). Only level 1 is built so far.
    this.levelId = data.level || 1;
    // Play-testing shortcut ?show=hide (BootScene): a practice tank, like Learn
    // to play but with no lesson, hiding behind a plant and power gulping.
    this.hidePreviewOn = Boolean(data.hidePreview);
    // ?show=turtles: a practice tank that follows a snapping turtle, dropping
    // food in front of it and, now and then, the axolotl (nothing is saved).
    this.turtlePreviewOn = Boolean(data.turtlePreview);
    // ?show=shrimp: every cherry shrimp color in a row (just to look: nothing is saved).
    this.shrimpPreviewOn = Boolean(data.shrimpPreview);
    // ?show=hearts: a practice tank where the axolotl eats bad foods and gets
    // bitten until its hearts run out, then wakes up (nothing is saved).
    this.heartsPreviewOn = Boolean(data.heartsPreview);
    // ?show=frenzy: a practice tank where the axolotl eats good food quickly, to
    // see a feeding frenzy start, glow and end (nothing is saved).
    this.frenzyPreviewOn = Boolean(data.frenzyPreview);
    // ?show=sneak: a practice tank where the axolotl eats cherry shrimp one after
    // another, to see the sneak streak's bonuses, milestones and unlocks, and a
    // startle ending it (nothing is saved).
    this.sneakPreviewOn = Boolean(data.sneakPreview);
    // ?show=gills: a practice tank where the axolotl swims back and forth,
    // sneaking slowly, then swimming fast, to see the gills slick back and
    // stand up again (nothing is saved).
    this.gillsPreviewOn = Boolean(data.gillsPreview);
    // ?show=wiggle: a practice tank where the axolotl catches rare and super rare
    // foods one after another, growing between rounds, to see the happy
    // wiggles (nothing is saved).
    this.wigglePreviewOn = Boolean(data.wigglePreview);
    // ?show=bubbletrap: a practice tank where the axolotl hides in a plant and
    // blows trap bubbles at shrimp and worms, then darts out to eat one (nothing is saved).
    this.trapPreviewOn = Boolean(data.trapPreview);
    // ?show=dashhit: a practice tank where big darts hit a snapping turtle
    // from behind and from below (it darkens), once head-on (the usual bite),
    // then a third hit sends it away for good (nothing is saved).
    this.dashHitPreviewOn = Boolean(data.dashHitPreview);
    // ?show=clams: a practice tank by a pearl clam: sneaking up from behind takes the
    // pearl, the front or rushing in makes it snap shut, then a black pearl (nothing is saved).
    this.clamPreviewOn = Boolean(data.clamPreview);
    // ?show=helmet: a practice tank at the shore: the pirate chest opens, the
    // axolotl catches the big bubble's helmet, climbs out, gets pinched until
    // the helmet pops, dries out and hops back in (nothing is saved).
    // ?show=helmetwater: the same, but it stays in the water with the helmet on:
    // the 5-second count runs out and the helmet pops; then it starts over.
    this.helmetStayPreview = Boolean(data.helmetWaterPreview);
    this.helmetPreviewOn = Boolean(data.helmetPreview) || this.helmetStayPreview;
    // ?show=far: out of hearts more than a screen from the water, the level
    // starts over (here the practice starts over; nothing is saved).
    this.farPreviewOn = Boolean(data.farPreview);
    // ?show=creep: creeping up on a turtle (its "?" fills slowly), then swimming
    // at it (the "?" fills fast), then creeping head-on at a shrimp (it doesn't
    // dart away). ?show=controls: each one-finger move in turn (swim, sneak,
    // small dart, big dart by flick, big dart by double tap), with a pretend
    // finger and a label (nothing is saved).
    this.creepPreviewOn = Boolean(data.creepPreview);
    this.controlsPreviewOn = Boolean(data.controlsPreview);
    // ?show=pounce: catching a cherry shrimp with a dart from close by: head-on
    // a small dart misses (it darts away), head-on a double tap catches it, and
    // from its side a small dart catches it (nothing is saved).
    this.pouncePreviewOn = Boolean(data.pouncePreview);
    // ?show=levelgrow: the energy bar fills quickly so the axolotl grows from half
    // size to full in two steps, then a turtle swims off from it (nothing is saved).
    this.levelGrowPreviewOn = Boolean(data.levelGrowPreview);
    this.startData = data;
    this.learnMode = Boolean(data.learn) || this.hidePreviewOn || this.turtlePreviewOn || this.shrimpPreviewOn ||
      this.heartsPreviewOn || this.sneakPreviewOn || this.frenzyPreviewOn || this.gillsPreviewOn ||
      this.trapPreviewOn || this.dashHitPreviewOn || this.wigglePreviewOn || this.clamPreviewOn ||
      this.helmetPreviewOn || this.farPreviewOn || this.creepPreviewOn || this.controlsPreviewOn || this.pouncePreviewOn || this.levelGrowPreviewOn;
    initSounds(this);
    music.play('level');
    // Leaving the level (restart, home, finish): take away the "hiding in a pot" muffle.
    this.events.once('shutdown', () => {
      music.muffle('hide', false);
    });
    this.save = loadSave();
    this.effects = new Effects(this);

    // Level state
    this.obstacleBroken = false;
    this.finished = false;
    this.elapsed = 0;
    this.goodEaten = 0;
    this.sneak = 0;                          // the sneak streak: cherry shrimp eaten in a row without startling one (systems/sneak.js)
    this.guideTime = 0;
    this.leaving = false;
    this.slowMo = 1;
    this.ceremony = false;                   // the growing-up celebration is showing (the level stands still)
    this.press = null;                       // the finger or mouse button being held
    this.leadDir = new Phaser.Math.Vector2(1, 0);

    // Health (design doc, section 9, "Health"): four hearts, counted in quarters.
    this.health = HEALTH.hearts * 4;
    this.knockedOut = false;                 // out of hearts: it hides on its own while its hearts fill back up
    this.recovery = null;                    // what it's doing while out of hearts (worried, swim, hide)

    // The bubble helmet (design doc, section 9, "The shore and the bubble helmet").
    this.helmet = null;                      // { quarters, water } while it wears one (water: seconds left in the water before it pops)
    this.dry = null;                         // { left, drip }: on the shore without a helmet

    // Energy
    this.maxEnergy = ENERGY.baseMax + this.save.growthStep * ENERGY.maxPerGrowth;
    this.energy = ENERGY.start;
    // In Learn to play the bar starts past the flag, so every move works.
    if (this.learnMode) this.energy = Math.min(this.maxEnergy, ENERGY.finaleNeeded + 10);

    this.buildWorld();
    // Hiding plants (design doc, section 9): behind the axolotl until it hides in one.
    this.plants = new Plants(this, LEVEL1.plants);
    // Everything the axolotl can hide behind (objects/hiding.js): the plants for now.
    this.covers = [...this.plants.list];
    this.hideCover = null;                   // the cover it's hiding behind, if any
    this.lastTap = null;                     // the last quick tap, for double taps

    this.axolotl = new Axolotl(this, LEVEL1.start.x, LEVEL1.start.y, this.save.growthStep);
    // Growing within the level (design doc, section 5): a level run starts at
    // half size and grows each time the energy bar fills (not while learning to
    // play or in the practice tanks, except ?show=levelgrow).
    this.levelGrowthOn = !this.learnMode || this.levelGrowPreviewOn;
    this.levelStage = 0;
    this.axolotl.levelGrowthOn = this.levelGrowthOn;
    if (this.levelGrowthOn) this.axolotl.setLevelSize(LEVEL_GROWTH.sizes[0], false);
    // A GFP axolotl (a rare morph, design doc section 16) has a soft green glow.
    this.gfpGlow = glows(this.save.look)
      ? this.add.image(0, 0, ART.chargeGlow).setDepth(19).setTint(0x8dff6a).setBlendMode(Phaser.BlendModes.ADD)
      : null;
    // The feeding frenzy (design doc, section 16): a rippling rainbow over the
    // axolotl (frenzyWash, redrawn each frame from its picture) and a glow
    // behind it that cycles through the rainbow, while it lasts.
    this.frenzy = newFrenzy();
    this.frenzyGlow = this.add.image(0, 0, ART.chargeGlow).setDepth(19).setTint(0xffe066)
      .setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.frenzyWash = this.add.image(0, 0, ART.axolotlSwim).setDepth(20.5).setVisible(false);
    this.frenzySparkleAt = 0;
    this.foods = new Foods(this, LEVEL1.foods);
    // The bubble trap (design doc, section 9): blown from a hiding plant.
    this.bubbleTrap = new BubbleTrap(this);
    this.pendingBubble = null; // a tap waiting to see if it's half of a double tap
    // The turtles and hatchlings stay away while learning to play.
    const withTurtles = !this.learnMode || this.turtlePreviewOn || this.heartsPreviewOn || this.dashHitPreviewOn ||
      this.creepPreviewOn || this.levelGrowPreviewOn;
    this.turtles = withTurtles ? LEVEL1.turtles.map((cfg) => new Turtle(this, cfg)) : [];
    this.hatchlings = withTurtles ? LEVEL1.hatchlings.map((cfg) => new Hatchling(this, cfg)) : [];
    // The pirate chest bubbler, and red claw crabs on the shore (not while learning to play).
    this.chests = (LEVEL1.chests || []).map((cfg) => new Chest(this, cfg));
    const withCrabs = !this.learnMode || this.helmetPreviewOn || this.farPreviewOn;
    this.crabs = withCrabs ? (LEVEL1.crabs || []).map((cfg) => new Crab(this, cfg)) : [];
    this.helmetImage = this.add.image(0, 0, SHORE_ART.helmet).setDepth(20.8).setVisible(false);
    this.dryText = this.add.text(0, 0, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '34px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#0b2a3a', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(32).setVisible(false);
    // The bubble helmet's countdown in the water (5 seconds to get onto land).
    this.helmetText = this.add.text(0, 0, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '34px', fontStyle: 'bold', color: '#bfe6ff',
      stroke: '#0b2a3a', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(32).setVisible(false);
    this.hidden = false;
    this.scares = 0;

    // Pearl clams (design doc, section 16, "Pearl clams"): the level's pearls, and now
    // and then a rare black-pearl clam. Not while learning to play.
    this.clams = null;
    if (LEVEL1.clams && (!this.learnMode || this.clamPreviewOn)) {
      this.clams = new Clams(this, {
        levelId: this.levelId,
        clams: this.clamPreviewOn ? LEVEL1.clams.filter((c) => c.slot === 2) : LEVEL1.clams,
        blackSpots: LEVEL1.blackClamSpots,
        black: this.clamPreviewOn || blackClamThisRun(),
        preview: this.clamPreviewOn,
      });
    }

    // Coming back (design doc, section 16): now and then a rare food, and a
    // gift bubble holding a decoration for the home tank. Not while learning.
    this.seenTimer = 0;
    if (!this.learnMode) {
      const rare = rareForRun(this.save);
      if (rare) {
        const spot = Phaser.Utils.Array.GetRandom(LEVEL1.rareSpots);
        this.foods.add(rare, spot.x, spot.y);
      }
      const gift = giftForRun(this.save);
      if (gift) {
        const spot = Phaser.Utils.Array.GetRandom(LEVEL1.giftSpots);
        this.foods.add('gift', spot.x, spot.y).decorId = gift;
      }
      // Leaving the level any way at all: keep the play time toward the next rare find.
      this.events.once('shutdown', () => {
        const save = loadSave();
        save.playSinceRare = this.save.playSinceRare;
        writeSave(save);
      });
    }

    this.buildHud();
    this.setupInput();
    if (this.learnMode) {
      this.intro = false;
      this.cameras.main.centerOn(LEVEL1.start.x, LEVEL1.start.y);
      this.followAxolotl();
      this.coach = this.hidePreviewOn || this.turtlePreviewOn || this.shrimpPreviewOn || this.heartsPreviewOn
        || this.sneakPreviewOn || this.frenzyPreviewOn || this.gillsPreviewOn || this.trapPreviewOn || this.dashHitPreviewOn || this.wigglePreviewOn || this.clamPreviewOn || this.helmetPreviewOn || this.farPreviewOn
        || this.creepPreviewOn || this.controlsPreviewOn || this.pouncePreviewOn || this.levelGrowPreviewOn
        ? null : new LearnToPlay(this);
      if (this.creepPreviewOn) this.time.delayedCall(300, () => this.creepPreview());
      if (this.controlsPreviewOn) this.time.delayedCall(300, () => this.controlsPreview());
      if (this.pouncePreviewOn) this.time.delayedCall(300, () => this.pouncePreview());
      if (this.levelGrowPreviewOn) this.time.delayedCall(300, () => this.levelGrowPreview());
      if (this.wigglePreviewOn) this.time.delayedCall(300, () => this.wigglePreview());
      if (this.gillsPreviewOn) this.time.delayedCall(300, () => this.gillsPreview());
      if (this.trapPreviewOn) this.time.delayedCall(300, () => this.trapPreview());
      if (this.dashHitPreviewOn) this.time.delayedCall(300, () => this.dashHitPreview());
      if (this.clamPreviewOn) this.time.delayedCall(300, () => clamPreview(this));
      if (this.helmetPreviewOn) this.time.delayedCall(300, () => this.helmetPreview());
      if (this.farPreviewOn) this.time.delayedCall(300, () => this.farPreview());
      if (this.frenzyPreviewOn) this.time.delayedCall(300, () => this.frenzyPreview());
      if (this.sneakPreviewOn) this.time.delayedCall(300, () => this.sneakPreview());
      if (this.heartsPreviewOn) this.time.delayedCall(300, () => this.heartsPreview());
      if (this.shrimpPreviewOn) this.time.delayedCall(300, () => this.shrimpPreview());
      if (this.hidePreviewOn) this.time.delayedCall(300, () => this.hidePreview());
      if (this.turtlePreviewOn) this.time.delayedCall(300, () => this.turtlePreview());
    } else {
      this.coach = null;
      this.playIntro();
    }
  }

  // Learn to play is over (or skipped): start the real level from the beginning.
  endLearn(finished) {
    if (this.leaving) return;
    this.leaving = true;
    this.press = null;
    this.axolotl.stopGuiding();
    this.setSlowMo(1);
    if (finished) {
      const save = loadSave();
      save.learnedToPlay = true;
      writeSave(save);
    }
    this.cameras.main.fadeOut(400, 11, 42, 58);
    this.time.delayedCall(420, () => this.scene.restart({ level: this.levelId }));
  }

  // ---------- building the level ----------

  buildWorld() {
    const W = LEVEL.width;
    this.cameras.main.setBounds(0, 0, W, LEVEL.height);

    // The room above the tank, with the tank's black rim along the bottom.
    this.add.tileSprite(0, PAINT.top - 270, W, 300, ART.room).setOrigin(0).setDepth(0);

    // The painted aquarium, repeated side by side; every other copy is flipped
    // so the edges meet without a seam.
    const panelW = PAINT.width * PAINT.scale;
    const panelH = PAINT.height * PAINT.scale;
    PAINT.panels.forEach((kind, i) => {
      const cx = i * panelW + panelW / 2;
      const cy = PAINT.top + panelH / 2;
      if (this.textures.exists(ART.level1Painting)) {
        this.add.image(cx, cy, ART.level1Painting)
          .setDisplaySize(panelW, panelH).setFlipX(kind === 'flipped').setDepth(1);
      } else {
        // The painting didn't load: plain water and sand so the level still works.
        const g = this.add.graphics().setDepth(1);
        g.fillStyle(0x2f8fae, 1).fillRect(i * panelW, PAINT.top, panelW, panelH);
      }
    });
    // The front of the sand, with its small rolling hills, in front of the
    // painted rocks and pots (design doc, section 5, "The sand floor").
    addSand(this);

    // The floating dock on the far left: the "land" in this tank.
    this.add.image(-10, LEVEL.bankTopY, ART.dock).setOrigin(0, 8 / 90).setDepth(12);

    // The shore past the right end of the tank (design doc, section 9): a bank
    // rising out of the water onto mossy land.
    makeShoreTextures(this);
    this.add.image(SHORE.startX - SHORE_BLEND, SHORE_TOP, SHORE_ART.shore).setOrigin(0).setDepth(2);

    // Bubbles drifting up (in the painted tank)
    for (let i = 0; i < 26; i++) {
      const x = Phaser.Math.Between(LEVEL.bankEndX + 40, SHORE.startX - 40);
      const bubble = this.add.image(x, floorAt(x) - 10, ART.bubble)
        .setDepth(8).setScale(Phaser.Math.FloatBetween(0.4, 1)).setAlpha(0.7);
      this.tweens.add({
        targets: bubble,
        y: LEVEL.waterY + 10,
        duration: Phaser.Math.Between(7000, 12000),
        delay: Phaser.Math.Between(0, 6000),
        repeat: -1,
      });
    }

    // The finish: a warm glow inside the big pot at the far right.
    const f = LEVEL1.finish;
    this.finishGlow = this.add.image(f.x, f.y, ART.chargeGlow).setDepth(9).setTint(0xfff2a0).setScale(1.1);
    this.tweens.add({ targets: this.finishGlow, alpha: { from: 0.5, to: 1 }, scale: 1.3, duration: 900, yoyo: true, repeat: -1 });
    this.finish = this.add.image(f.x, f.y, ART.finish).setDepth(10).setScale(0.8);

    // A pile of sticks plugging the pot's mouth. It glows once there's enough energy.
    const o = LEVEL1.obstacle;
    this.obstacleReadyGlow = this.add.image(o.x, o.y, ART.chargeGlow)
      .setDepth(17).setTint(0xffd23f).setDisplaySize(o.radius * 3.2, o.radius * 3.2).setAlpha(0);
    this.obstacle = this.add.image(o.x, o.y, ART.logJam)
      .setDisplaySize(o.radius * 2.1, o.radius * 2.1).setDepth(18);

    // The water surface, drawn over everything underwater.
    // (It stops where the shore's land begins.)
    this.surface = this.add.tileSprite(0, LEVEL.waterY - 16, SHORE.edgeX - 40, 32, ART.waterSurface).setOrigin(0).setDepth(22);
  }

  // The ground height at any x (the axolotl, foods and turtles ask for this).
  floorAt(x) {
    return floorAt(x);
  }

  buildHud() {
    // The energy bar in the very top-left corner, with the four hearts just right of it.
    this.hearts = new Hearts(this);
    // The bubble helmet's meter, just right of the hearts (only while it's needed).
    this.bubbleMeter = new BubbleMeter(this);
    this.meter = new EnergyMeter(this);
    this.meter.set(this.energy, this.maxEnergy);

    // Shiny finds collected (all time), with a picture instead of words.
    this.shinyIcon = this.add.image(44, 92, ART.shiny).setScrollFactor(0).setDepth(100).setScale(0.7);
    this.shinyText = this.add.text(68, 92, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '28px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 5,
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);
    this.updateShinyCount();

    // The sneak streak (design doc, section 16): a cherry shrimp and how many in
    // a row, shown from 2 in a row. It glows gold from 5 on, when the bonuses start.
    this.sneakIcon = this.add.image(46, 146, ART.cherryShrimp).setScrollFactor(0).setDepth(100)
      .setScale(0.62).setVisible(false);
    this.sneakText = this.add.text(76, 146, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '28px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 5,
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);

    // Pause button, top right.
    // The pause button sits left of the full-screen button, which has the top-right corner.
    // In Learn to play, a skip (fast-forward) button takes its place and starts the level.
    this.pauseButton = this.add.image(this.scale.width - PAUSE_FROM_RIGHT, 56,
      this.learnMode ? ART.buttonSkip : ART.pause)
      .setScrollFactor(0).setDepth(100).setInteractive({ useHandCursor: true });
    if (this.learnMode) this.pauseButton.setScale(0.7);
    this.pauseButton.on('pointerdown', () => {
      if (this.learnMode) {
        sfx.tap();
        this.endLearn(false);
        return;
      }
      this.press = null;
      this.axolotl.stopGuiding();
      sfx.tap();
      music.muffle('pause', true);
      this.scene.launch('PauseScene');
      this.scene.pause();
    });

    // An arrow at the right edge of the screen that points to the finish while it's off screen.
    this.finishArrow = this.add.image(this.scale.width - 44, this.scale.height / 2, ART.finishArrow)
      .setScrollFactor(0).setDepth(95);
    this.arrowNudge = 0;

    // The screen changed size (a phone was turned, a window resized): move the corner pieces.
    onResize(this, (w) => this.pauseButton.setX(w - PAUSE_FROM_RIGHT));

    // The creep ring around the axolotl while guiding, and the turtles' weak
    // spots while a big dart is ready (design doc, section 2).
    this.ringGfx = this.add.graphics().setDepth(19);
    this.spotGfx = this.add.graphics().setDepth(19.5);

    this.suctionFx = this.add.image(0, 0, ART.suction).setDepth(21).setVisible(false).setScale(0.6);
  }

  // ---------- the sneak streak (design doc, section 16, "Sneaking up on shrimp") ----------

  // Show the streak counter: hidden below 2 in a row, gold from 5 on.
  updateSneakCount(pop = false) {
    const n = this.sneak;
    const show = n >= SNEAK.showFrom;
    this.sneakIcon.setVisible(show);
    this.sneakText.setText(show ? `x${n}` : '');
    this.sneakText.setColor(n >= SNEAK.bonusFrom ? '#ffd23f' : '#ffffff');
    if (show && pop) {
      this.tweens.killTweensOf([this.sneakIcon, this.sneakText]);
      this.sneakIcon.setScale(0.62).setAlpha(1).setX(46);
      this.sneakText.setScale(1).setAlpha(1).setX(76);
      this.tweens.add({ targets: this.sneakIcon, scale: 0.8, duration: 120, yoyo: true, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: this.sneakText, scale: 1.3, duration: 120, yoyo: true, ease: 'Sine.easeOut' });
    }
  }

  // A cherry shrimp (any color) was eaten: one more in the streak.
  // The save the streak uses: a scratch one in the ?show=sneak preview (nothing is saved).
  sneakSave() {
    if (!this.sneakPreviewOn) return this.save;
    if (!this.sneakScratch) this.sneakScratch = { sneakBest: 0, decor: [], facts: [], fresh: [], morphs: [], announce: [] };
    return this.sneakScratch;
  }

  sneakShrimp() {
    const r = sneakShrimpEaten(this.sneakSave(), this.sneak);
    this.sneak = r.count;
    this.updateSneakCount(true);
    const ax = this.axolotl;
    if (r.milestone) {
      // Every 5 in a row: a whole heart back, more energy, a fanfare and a big "x5!".
      this.heal(SNEAK.milestoneHeal);
      this.setEnergy(this.energy + SNEAK.milestoneEnergy);
      sfx.sneakMilestone();
      this.effects.sparkle(ax.x, ax.y);
      this.time.delayedCall(150, () => this.effects.sparkle(ax.x, ax.y));
      this.showSneakMilestone(r.count);
    } else if (r.bonus) {
      // 5 in a row and up: a quarter heart back and a little extra energy.
      this.heal(SNEAK.bonusHeal);
      this.setEnergy(this.energy + SNEAK.bonusEnergy);
      sfx.sneakBonus(r.count);
    }
    if (r.unlock) this.time.delayedCall(1600, () => this.sneakUnlock(r.unlock));
    if (!this.sneakPreviewOn) writeSave(this.save);
  }

  // A big gold "x10!" with a cherry shrimp, in the middle near the top, for a moment.
  showSneakMilestone(count) {
    const W = this.scale.width;
    const box = this.add.container(W / 2, 170).setScrollFactor(0).setDepth(890).setScale(0.3).setAlpha(0);
    const icon = this.add.image(-70, 0, ART.cherryShrimp).setScale(1.1);
    const text = this.add.text(-20, 0, `x${count}!`, {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '64px', color: '#ffd23f',
      stroke: '#7a3a10', strokeThickness: 8,
    }).setOrigin(0, 0.5);
    box.add([icon, text]);
    this.tweens.add({
      targets: box, scale: 1, alpha: 1, duration: 300, ease: 'Back.easeOut',
      onComplete: () => this.tweens.add({
        targets: box, y: 140, alpha: 0, delay: 900, duration: 400, ease: 'Sine.easeIn',
        onComplete: () => box.destroy(),
      }),
    });
  }

  // The first time ever the streak reaches 5, 10, 15 or 20: something to keep.
  sneakUnlock(u) {
    if (this.sneakPreviewOn) {
      // The preview only shows the banner (nothing is saved).
      const pic = u.kind === 'decor' ? DECORATIONS.find((e) => e.id === u.id).picture
        : u.kind === 'morph' ? RARE_MORPHS.find((e) => e.id === u.id).badge : FACTS.find((e) => e.id === u.id).picture;
      foundBanner(this, pic, { decor: 'For your tank!', morph: 'New morph!', fact: 'New fact card!' }[u.kind]);
      return;
    }
    if (u.kind === 'decor' && awardDecor(this.save, u.id)) {
      const d = DECORATIONS.find((e) => e.id === u.id);
      foundBanner(this, d.picture, 'For your tank!');
    } else if (u.kind === 'morph') {
      this.earnMorphs(); // (checkMorphs reads save.sneakBest; the pop-up comes after the level)
      const m = RARE_MORPHS.find((e) => e.id === u.id);
      if (m && this.save.morphs.includes(m.id)) foundBanner(this, m.badge, 'New morph!');
    } else if (u.kind === 'fact' && unlockFact(this.save, u.id)) {
      const f = FACTS.find((e) => e.id === u.id);
      this.save.announce.push({ kind: 'fact', id: u.id });
      foundBanner(this, f.picture, 'New fact card!');
    }
    writeSave(this.save);
  }

  // A cherry shrimp darted away (Foods calls this): the streak ends. No other cost.
  onShrimpStartled() {
    if ((this.learnMode && !this.sneakPreviewOn) || this.finished || this.sneak === 0) return;
    const shown = this.sneak >= SNEAK.showFrom;
    this.sneak = 0;
    if (shown) {
      sfx.sneakBreak();
      // The counter gives a little shake and fades away.
      const parts = [this.sneakIcon, this.sneakText];
      this.tweens.killTweensOf(parts);
      this.tweens.add({
        targets: parts, x: '+=6', duration: 50, yoyo: true, repeat: 3,
        onComplete: () => this.tweens.add({
          targets: parts, alpha: 0, duration: 300,
          onComplete: () => { parts.forEach((o) => o.setAlpha(1)); this.updateSneakCount(); },
        }),
      });
    } else this.updateSneakCount();
  }

  updateShinyCount() {
    const n = this.save.shinyFinds;
    this.shinyIcon.setVisible(n > 0);
    this.shinyText.setText(n > 0 ? String(n) : '');
  }

  // At the start the camera shows the glowing finish, then glides back to the axolotl.
  playIntro() {
    const cam = this.cameras.main;
    this.intro = true;
    cam.centerOn(LEVEL1.finish.x, LEVEL1.finish.y);
    this.introTimer = this.time.delayedCall(1300, () => {
      cam.pan(LEVEL1.start.x, LEVEL1.start.y, 2400, 'Sine.easeInOut', false, (camera, progress) => {
        if (progress === 1) this.endIntro();
      });
    });
  }

  endIntro() {
    if (!this.intro) return;
    this.intro = false;
    this.introTimer.remove();
    this.cameras.main.panEffect.reset();
    this.followAxolotl();
    this.showMoveGuide();
  }

  // ---------- the movement guide (design doc, section 2) ----------

  // At the start of a level run, once: rings and arrows around the axolotl
  // that show roughly where each move happens (sneak close in, swim farther
  // out, how far a small dart and a big dart go): fully shown for a moment and
  // then fading away over 5 seconds.
  // It doesn't come back during the run.
  showMoveGuide() {
    if (this.moveGuide) this.moveGuide.parts.forEach((p) => p.destroy());
    const style = (color) => ({
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '25px', color,
      stroke: '#0b2a3a', strokeThickness: 6, align: 'center',
    });
    const gfx = this.add.graphics().setDepth(22);
    const sneak = this.add.text(0, 0, 'Sneak:\nhold close', style('#bfe6ff')).setOrigin(0.5).setDepth(22);
    const swim = this.add.text(0, 0, 'Swim: hold farther out', style('#ffffff')).setOrigin(0.5).setDepth(22);
    const small = this.add.text(0, 0, 'Tap: small dart', style('#ffd23f')).setOrigin(0, 0.5).setDepth(22);
    const big = this.add.text(0, 0, 'Flick or double-tap: big dart', style('#ff9db8')).setOrigin(0, 0.5).setDepth(22);
    this.moveGuide = { time: 0, gfx, sneak, swim, small, big, parts: [gfx, sneak, swim, small, big] };
  }

  updateMoveGuide(realDt) {
    const guide = this.moveGuide;
    if (!guide || guide.done) return;
    guide.time += realDt;
    const t = Math.max(0, guide.time - MOVE_GUIDE_HOLD) / MOVE_GUIDE_FADE;
    if (t >= 1 || this.finished) {
      guide.parts.forEach((p) => p.destroy());
      guide.done = true;
      return;
    }
    // Clear at first, then fading faster toward the end.
    const alpha = 1 - t * t;
    const ax = this.axolotl;
    const k = this.ringScale();
    const g = guide.gfx;
    g.clear();
    const sneakR = SNEAK.creepRadius * k;
    const swimR = sneakR * 2.2;
    // Sneak zone: a soft blue disk. Swim zone: a wider white ring around it.
    g.fillStyle(0x8fd3ff, 0.16).fillCircle(ax.x, ax.y, sneakR);
    g.lineStyle(4 * Math.sqrt(k), 0x8fd3ff, 0.85).strokeCircle(ax.x, ax.y, sneakR);
    g.fillStyle(0xffffff, 0.06).fillCircle(ax.x, ax.y, swimR);
    g.lineStyle(3 * Math.sqrt(k), 0xffffff, 0.6).strokeCircle(ax.x, ax.y, swimR);
    guide.sneak.setPosition(ax.x, ax.y - sneakR * 0.62);
    guide.swim.setPosition(ax.x, ax.y - (sneakR + swimR) / 2);
    // The darts: arrows as long as each one goes, the way it faces.
    const dir = ax.facing || 1;
    const arrow = (y, len, color) => {
      const x0 = ax.x + dir * ax.halfWidth * 0.6;
      const x1 = x0 + dir * len;
      g.lineStyle(11, 0x0b2a3a, 0.7).lineBetween(x0, y, x1, y);
      g.fillStyle(0x0b2a3a, 0.7).fillTriangle(x1 + dir * 24, y, x1 - dir * 3, y - 17, x1 - dir * 3, y + 17);
      g.lineStyle(6, color, 1).lineBetween(x0, y, x1, y);
      g.fillStyle(color, 1).fillTriangle(x1 + dir * 19, y, x1, y - 13, x1, y + 13);
      return x1;
    };
    const ySmall = ax.y + 55 * k;
    const yBig = ax.y + 115 * k;
    const smallEnd = arrow(ySmall, this.dashReach(), 0xffd23f);
    const bigEnd = arrow(yBig, ax.launchReach(), 0xff9db8);
    guide.small.setOrigin(dir > 0 ? 1 : 0, 1).setPosition(smallEnd, ySmall - 8);
    guide.big.setOrigin(dir > 0 ? 1 : 0, 1).setPosition(bigEnd, yBig - 8);
    guide.parts.forEach((p) => p.setAlpha(alpha));
  }

  followAxolotl() {
    // Follow the axolotl side to side (and up and down a little), like a 2D Mario game.
    // The dead zone lets it move a bit before the camera slides.
    const cam = this.cameras.main;
    // No pixel rounding, so the axolotl and the painting glide instead of stepping.
    cam.startFollow(this.axolotl.sprite, false, 0.08, 0.06);
    cam.setDeadzone(160, 160);
  }

  // ---------- input ----------

  setupInput() {
    this.input.on('pointerdown', (pointer, over) => {
      if (over.length > 0 || this.finished || this.leaving) return; // pressed a button, not the game
      if (this.coach && this.coach.demo) return; // the hand is showing a move: watch first
      if (this.intro) this.endIntro();
      this.onPress(pointer);
    });
    this.input.on('pointermove', (pointer) => this.onMove(pointer));
    this.input.on('pointerup', (pointer) => this.onRelease(pointer));
    this.input.on('pointerupoutside', (pointer) => this.onRelease(pointer));
    this.input.on('gameout', () => this.onLeave()); // pointer left the game area = let go
  }

  worldPoint(pointer) {
    return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
  }

  onPress(pointer) {
    if (this.knockedOut) return;
    const ax = this.axolotl;
    const p = this.worldPoint(pointer);
    this.press = {
      pointer,
      startTime: this.time.now,
      startX: pointer.x,
      startY: pointer.y,
      // Where the finger was lately (screen pixels, with times), to tell a flick.
      trail: [{ t: this.time.now, x: pointer.x, y: pointer.y }],
      hiding: Boolean(this.hideCover), // hiding behind a cover: taps and flicks only (no guiding)
    };
    if (this.press.hiding) return;
    // Start guiding. The lead point starts out past the finger, away from the axolotl.
    this.leadDir.set(p.x - ax.x, p.y - ax.y).normalize();
  }

  onMove(pointer) {
    const press = this.press;
    if (!press || press.pointer.id !== pointer.id) return;
    this.rememberFinger(press, pointer);
    if (press.hiding) return;

    // Remember which way the finger is moving, so the axolotl aims just ahead of it.
    const dx = pointer.x - pointer.prevPosition.x;
    const dy = pointer.y - pointer.prevPosition.y;
    if (Math.hypot(dx, dy) > 2) {
      const len = Math.hypot(dx, dy);
      this.leadDir.x = Phaser.Math.Linear(this.leadDir.x, dx / len, 0.25);
      this.leadDir.y = Phaser.Math.Linear(this.leadDir.y, dy / len, 0.25);
      this.leadDir.normalize();
    }
  }

  // Keep the finger's last fraction of a second, for telling a flick.
  rememberFinger(press, pointer) {
    const now = this.time.now;
    press.trail.push({ t: now, x: pointer.x, y: pointer.y });
    while (press.trail.length > 2 && now - press.trail[1].t > MOVE.flickWindow * 2) press.trail.shift();
  }

  // Was this press a flick (design doc, section 2, "Big dart")? A short press
  // that moved a fair way and was still moving fast when it let go. Returns
  // the flick's direction on screen, or null.
  flickOf(press, pointer) {
    const now = this.time.now;
    if (now - press.startTime > MOVE.flickMaxTime) return null;
    const moved = Phaser.Math.Distance.Between(pointer.x, pointer.y, press.startX, press.startY);
    if (moved < MOVE.flickMinMove) return null;
    // Speed over the last moment before letting go (or the whole press, if shorter).
    let from = press.trail[0];
    for (const p of press.trail) if (now - p.t <= MOVE.flickWindow) { from = p; break; }
    const ms = Math.max(16, now - from.t);
    const dx = pointer.x - from.x;
    const dy = pointer.y - from.y;
    const speed = Math.hypot(dx, dy) / ms;
    if (speed < MOVE.flickMinSpeed) return null;
    // The direction of the whole swipe, which is steadier than its last few pixels.
    const wx = pointer.x - press.startX;
    const wy = pointer.y - press.startY;
    const len = Math.hypot(wx, wy);
    return { x: wx / len, y: wy / len };
  }

  onRelease(pointer) {
    const press = this.press;
    if (!press || press.pointer.id !== pointer.id) return;
    this.press = null;
    this.rememberFinger(press, pointer);
    const ax = this.axolotl;
    const quick = this.time.now - press.startTime < MOVE.tapMaxTime;
    const still = Phaser.Math.Distance.Between(pointer.x, pointer.y, press.startX, press.startY) < MOVE.tapMaxMove;
    const flick = this.flickOf(press, pointer);

    if (press.hiding) {
      if (!this.hideCover) return;
      // A flick while hiding: burst out from the plant with a big dart that way.
      if (flick) {
        this.lastTap = null;
        this.leaveCover(ax.x + flick.x * 200, ax.y + flick.y * 200);
        this.bigDart(flick.x, flick.y);
        return;
      }
      this.hiddenTap(pointer, quick && still);
      return;
    }

    ax.stopGuiding();

    // A flick: a big dart the way the finger flicked.
    if (flick) {
      this.lastTap = null;
      this.bigDart(flick.x, flick.y, { swipeFrom: this.worldPoint({ x: press.startX, y: press.startY }) });
      return;
    }

    // A quick tap: a small dart toward that spot; the second tap of a double
    // tap turns it into a big dart (or hides behind a plant).
    if (quick && still) this.onTap(pointer);
  }

  // ---------- hiding behind a cover: the plants for now (design doc, section 9;
  // objects/hiding.js says what a cover is) ----------

  // Is this tap the second of a double tap? (Remembers it if not.)
  isDoubleTap(pointer, from) {
    const now = this.time.now;
    const prev = this.lastTap;
    const double = prev && now - prev.time < PLANT.doubleTapTime &&
      Phaser.Math.Distance.Between(pointer.x, pointer.y, prev.x, prev.y) < PLANT.doubleTapMove;
    if (double) {
      this.lastTap = null;
      return prev;
    }
    const ax = this.axolotl;
    this.lastTap = { time: now, x: pointer.x, y: pointer.y, axX: from ? from.x : ax.x, axY: from ? from.y : ax.y };
    return null;
  }

  // A quick tap while swimming (design doc, section 2). The first tap is a small
  // dart toward it at once, so a tap never waits. A second tap close by, quickly
  // (a double tap), doesn't make a second small dart: on a plant's middle that a
  // dash would reach, it hides there; anywhere else the small dart turns into a
  // big dart toward the tap, and the small dart's energy is given back.
  onTap(pointer) {
    if (this.finished || this.ceremony || this.knockedOut) return;
    const ax = this.axolotl;
    const from = { x: ax.x, y: ax.y };
    const first = this.isDoubleTap(pointer, from);
    const p = this.worldPoint(pointer);
    if (!first) {
      const went = this.tapDash(p.x, p.y);
      if (this.lastTap) this.lastTap.paid = went && ax.lastDashPaid && !this.frenzyOn();
      return;
    }
    const cover = coverAt(this.covers, p.x, p.y);
    if (cover) {
      if (this.canReachCover(cover, first.axX, first.axY)) {
        this.hideBehind(cover);
        return;
      }
      cover.rustle(); // too far to hide: the leaves shake (and it still darts)
    }
    const dir = new Phaser.Math.Vector2(p.x - ax.x, p.y - ax.y);
    if (dir.length() < 5) dir.set(ax.facing, 0);
    dir.normalize();
    this.bigDart(dir.x, dir.y, { refund: first.paid ? ENERGY.tapDash : 0, tapAt: p });
  }

  // ---------- the big dart (design doc, section 2) ----------

  // Is there energy for a big dart (any energy during a feeding frenzy, when moves are free)?
  bigDartReady() {
    return this.energy >= ENERGY.chargedDash || this.frenzyOn();
  }

  // A big dart (a flick or a double tap) the way (dirX, dirY) points. Aimed close
  // to a turtle's weak spot, it's nudged onto it. Without enough energy it just
  // wiggles, and the energy bar gives a little shake. Returns true if it went.
  bigDart(dirX, dirY, opts = {}) {
    const ax = this.axolotl;
    if (!ax.canBigDart() || this.hideCover || this.knockedOut || this.finished || this.ceremony) return false;
    // A double tap: the first tap's small dart is given back before paying for the big one.
    if (opts.refund) {
      this.setEnergy(Math.min(this.maxEnergy, this.energy + opts.refund));
      this.energySpent = (this.energySpent || 0) - opts.refund;
    }
    if (!this.bigDartReady()) {
      ax.wiggleTime = 0.45;
      sfx.wiggle();
      this.meter.flashMarker();
      return false;
    }
    const len = Math.hypot(dirX, dirY) || 1;
    ax.aim.set(dirX / len, dirY / len);
    // Close to a shrimp and aimed roughly at it (or tapped on it): a big dart
    // pounces from any side, even head-on (design doc, section 2, "Sneak").
    const aimAt = opts.tapAt || { x: ax.x + ax.aim.x * 120, y: ax.y + ax.aim.y * 120 };
    let prey = this.foods.pounceTarget(ax, aimAt.x, aimAt.y, true);
    // Head-on (January 1, 2027): even from close, it often shoots away at the last moment.
    if (prey && angleOffFace(prey, ax.mouth()) < SNEAK.pounceFront && Math.random() >= SNEAK.pounceHeadOnChance) {
      this.foods.escape(prey, ax.mouth());
      prey = null;
    }
    const help = prey ? null : this.assistAim();
    if (prey) {
      this.foods.pounce(prey);
      ax.aim.set(prey.pos.x + prey.pull.x - ax.x, prey.pos.y + prey.pull.y - ax.y).normalize();
    } else if (help) ax.aim.copy(help.dir);
    ax.launch();
    this.showDartMark(ax.aim, help, opts);
    this.dartCount = (this.dartCount || 0) + 1;
    return true;
  }

  // A quick mark so the player sees which way the big dart went: a short swoosh
  // where a flick swiped, or the double tap's rings; green rings on a weak spot
  // the aim locked onto.
  showDartMark(dir, help, opts) {
    if (opts.tapAt) this.tapHint(opts.tapAt.x, opts.tapAt.y, 2);
    if (opts.swipeFrom) {
      const g = this.add.graphics().setDepth(94);
      const ax = this.axolotl;
      const len = 90 * this.ringScale();
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        g.fillStyle(0xffffff, 0.15 + 0.6 * t).fillCircle(ax.x - dir.x * len * (1 - t), ax.y - dir.y * len * (1 - t), 4 + 4 * t);
      }
      this.tweens.add({ targets: g, alpha: 0, duration: 380, onComplete: () => g.destroy() });
    }
    if (help) {
      const g = this.add.graphics().setDepth(94);
      g.lineStyle(4, 0x8dff6a, 0.9).strokeCircle(help.spot.x, help.spot.y, 24);
      g.lineStyle(2, 0xffffff, 0.7).strokeCircle(help.spot.x, help.spot.y, 34);
      this.tweens.add({ targets: g, alpha: 0, duration: 600, onComplete: () => g.destroy() });
    }
  }

  // How far a tap dash goes (the juvenile's super dash goes farther), about.
  dashReach() {
    // Full speed for most of the dash, easing off at the end: about 83% of speed x time.
    return MOVE.dashSpeed * this.axolotl.dashTime * 0.83;
  }

  canReachCover(cover, fromX, fromY) {
    const ax = this.axolotl;
    if (!['water', 'floor', 'dash', 'hide'].includes(ax.mode)) return false;
    const reach = this.dashReach() + PLANT.reachExtra;
    // From where it was at the first tap, or from where it is now (the first tap's dash moved it closer).
    const d = Math.min(cover.distanceToMiddle(fromX, fromY), cover.distanceToMiddle(ax.x, ax.y));
    return d <= reach;
  }

  // Tuck in behind a cover, facing you, tail sticking out to the side.
  hideBehind(cover) {
    const ax = this.axolotl;
    if (this.hideCover && this.hideCover !== cover) this.hideCover.setInFront(false);
    this.press = null;
    this.lastTap = null;
    this.cancelBubble();
    ax.hideIn(cover);
    cover.setInFront(true);
    cover.rustle();
    this.hideCover = cover;
    sfx.rustle();
  }

  // Come out, swimming off toward (x, y).
  leaveCover(x, y) {
    const cover = this.hideCover;
    if (!cover) return;
    const ax = this.axolotl;
    this.hideCover = null;
    this.lastTap = null;
    this.cancelBubble();
    cover.setInFront(false);
    cover.rustle();
    const dir = new Phaser.Math.Vector2(x - ax.x, y - ax.y);
    if (dir.length() < 1) dir.set(ax.facing, -0.3);
    dir.normalize();
    ax.leaveHide(dir.x, dir.y);
    sfx.rustle();
  }

  // The power gulp: sucks in everything, good and bad, within 50% more than its
  // usual gulp: in a circle around the mouth, or, aimed (dir), in a cone with
  // about half the circle's area (objects/hiding.js). It costs energy.
  powerGulp(dir = null) {
    const ax = this.axolotl;
    if (ax.mode !== 'hide' || ax.powerTime > 0) return;
    // It costs energy. Not enough: a little wiggle and no gulp.
    if (!this.spendEnergy(ENERGY.powerGulp)) {
      ax.wiggleTime = 0.5;
      sfx.wiggle();
      return;
    }
    if (!ax.powerGulp(dir)) return;
    sfx.powerGulp();
    const mouth = ax.mouth();
    const r = EAT.suctionRadius * (ax.baseScale / 0.5) * (ax.gulpReach || 1) * PLANT.powerReach * this.gulpBoost();
    const area = powerGulpArea(mouth, r, dir, PLANT.coneAngle, PLANT.coneSize);
    const duration = PLANT.powerTime * 1000;
    if (!area.cone) {
      // A swirl ring as wide as its reach, shrinking into the mouth.
      const ring = this.add.image(mouth.x, mouth.y, ART.suction).setDepth(21).setAlpha(0.85)
        .setDisplaySize(r * 2, r * 2);
      this.tweens.add({
        targets: ring, scale: ring.scale * 0.15, alpha: 0, angle: -220,
        duration, ease: 'Sine.easeIn', onComplete: () => ring.destroy(),
      });
      return;
    }
    // A pale cone pointing where it was aimed, shrinking back into the mouth.
    const angle = Math.atan2(dir.y, dir.x);
    const cone = this.add.graphics({ x: mouth.x, y: mouth.y }).setDepth(21);
    const pts = [{ x: 0, y: 0 }];
    for (let i = 0; i <= 16; i++) {
      const a = angle - area.half + (2 * area.half * i) / 16;
      pts.push({ x: Math.cos(a) * area.reach, y: Math.sin(a) * area.reach });
    }
    cone.fillStyle(0xdff6ff, 0.35).fillPoints(pts, true);
    cone.lineStyle(3, 0xffffff, 0.7);
    cone.beginPath();
    cone.moveTo(0, 0);
    for (const q of pts) cone.lineTo(q.x, q.y);
    cone.closePath();
    cone.strokePath();
    this.tweens.add({
      targets: cone, scale: 0.1, alpha: 0, duration, ease: 'Sine.easeIn', onComplete: () => cone.destroy(),
    });
  }

  // A tap or press while hiding: on or near the head is a power gulp; a double tap
  // outside the cover comes out (or, on another cover's middle in reach,
  // moves behind that one). A single tap anywhere else blows a trap bubble that
  // way, once it's clear the tap wasn't the first half of a double tap. A long
  // press gets a little "tap tap" hint.
  hiddenTap(pointer, quick) {
    const ax = this.axolotl;
    const p = this.worldPoint(pointer);
    if (!quick) {
      this.tapHint(p.x, p.y, 2);
      return;
    }
    // Right on the head: a round power gulp. Near the head: aimed that way, in a cone.
    const head = ax.headPoint();
    const grow = ax.baseScale / 0.5;
    const d = Phaser.Math.Distance.Between(p.x, p.y, head.x, head.y);
    if (d < PLANT.headOn * grow) {
      this.lastTap = null;
      this.powerGulp();
      return;
    }
    if (d < PLANT.headNear * grow) {
      this.lastTap = null;
      const mouth = ax.mouth();
      const dir = new Phaser.Math.Vector2(p.x - mouth.x, p.y - mouth.y);
      if (dir.length() < 1) dir.set(p.x - head.x, p.y - head.y);
      this.powerGulp(dir.normalize());
      return;
    }
    const first = this.isDoubleTap(pointer);
    if (!first) {
      // Maybe a bubble: wait just long enough to know it isn't a double tap.
      this.cancelBubble();
      this.pendingBubble = this.time.delayedCall(PLANT.doubleTapTime, () => {
        this.pendingBubble = null;
        this.blowBubble(p.x, p.y);
      });
      return;
    }
    this.cancelBubble();
    const cover = this.hideCover;
    if (cover.contains(p.x, p.y)) {
      cover.rustle();
      return;
    }
    const other = coverAt(this.covers, p.x, p.y);
    if (other && other !== cover && this.canReachCover(other, head.x, head.y)) this.hideBehind(other);
    else this.leaveCover(p.x, p.y);
  }

  // The bubble trap (design doc, section 9): blow a bubble from the mouth toward
  // (x, y). One at a time with a short wait between, and a small energy cost
  // (free in a feeding frenzy). BubbleTrap.js does the rest.
  blowBubble(x, y) {
    const ax = this.axolotl;
    if (!this.hideCover || ax.mode !== 'hide' || this.knockedOut || this.finished) return;
    if (!this.bubbleTrap.canBlow()) {
      this.tapHint(x, y, 1); // still blowing the last one, or catching its breath
      return;
    }
    if (!this.spendEnergy(ENERGY.bubbleTrap)) {
      ax.wiggleTime = 0.5;
      sfx.wiggle();
      return;
    }
    const mouth = ax.mouth();
    const dir = new Phaser.Math.Vector2(x - mouth.x, y - mouth.y);
    if (dir.length() < 1) dir.set(-ax.tailSide, -0.2);
    dir.normalize();
    ax.showFace(ART.axolotlEat, 0.3); // lips out for the blow
    this.bubbleTrap.blow(mouth, dir, ax.baseScale / 0.5);
  }

  cancelBubble() {
    if (this.pendingBubble) this.pendingBubble.remove(false);
    this.pendingBubble = null;
  }

  // ?show=bubbletrap: hide behind the second plant; every few seconds a cherry
  // shrimp (or a worm) turns up out in the water and the axolotl blows a trap
  // bubble at it. Every other time it darts out, eats the trapped food and
  // hides again; otherwise the bubble lets the food go (and now and then a
  // bubble misses and pops on its own). Just to look: nothing is saved.
  trapPreview() {
    const ax = this.axolotl;
    const cover = this.covers[1] || this.covers[0];
    if (!cover) return;
    const hide = () => {
      ax.sprite.setPosition(cover.x + cover.width / 2 + 120, cover.hideSpot().y);
      ax.vel.set(0, 0);
      ax.setMode('water');
      this.hideBehind(cover);
    };
    hide();
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(cover.x, cover.hideSpot().y - 60);
    let n = 0;
    let last = null;
    const round = () => {
      if (this.hideCover !== cover || ax.mode !== 'hide') hide();
      // Clear away the last round's food, so they don't pile up.
      if (last && last.alive && !last.trapped) this.foods.eat(last, Infinity);
      this.setEnergy(this.maxEnergy);
      const kind = n % 4;
      n += 1;
      const away = -ax.tailSide;
      const m = ax.mouth();
      const fx = m.x + away * 190;
      const fy = m.y - 70;
      let item = null;
      if (kind !== 3) {
        item = this.foods.add(kind === 1 ? 'bloodworm' : 'cherryShrimp', fx, fy);
        // A preview shrimp hovers right there (no walking off).
        if (item.info.dart) { item.pos.set(fx, fy); item.home.set(fx, fy); item.walker = false; }
        item.sprite.setPosition(fx, fy);
        last = item;
      }
      // Aim at the food (or, the miss, up and away from any food).
      this.time.delayedCall(500, () => {
        const target = kind === 3 ? { x: m.x + away * 120, y: m.y - 260 } : { x: item.pos.x + item.pull.x, y: item.pos.y + item.pull.y };
        this.blowBubble(target.x, target.y);
      });
      // Every other catch: dart out and eat it while it's trapped, then hide again.
      if (kind === 0 || kind === 1) {
        this.time.delayedCall(2400, () => {
          if (!item || !item.alive || !item.trapped) return;
          const tx = item.pos.x + item.pull.x;
          const ty = item.pos.y + item.pull.y;
          this.leaveCover(tx, ty);
          this.time.delayedCall(150, () => { if (item.alive) ax.dash(tx, ty); });
        });
      }
    };
    this.time.delayedCall(200, round);
    this.time.addEvent({ delay: 5200, loop: true, callback: round });
  }

  // ?show=hide: hide behind the second plant and, every couple of seconds, do a
  // power gulp (round, then aimed up and away), then a plain gulp, with worms
  // to suck in. Just to look: nothing is saved. Tapping still works as usual.
  hidePreview() {
    const ax = this.axolotl;
    const cover = this.covers[1] || this.covers[0];
    if (!cover) return;
    ax.sprite.setPosition(cover.x + cover.width / 2 + 120, cover.hideSpot().y);
    ax.setMode('water');
    this.hideBehind(cover);
    this.cameras.main.centerOn(cover.x, cover.hideSpot().y);
    let n = 0;
    this.time.addEvent({
      delay: 2400,
      loop: true,
      callback: () => {
        if (this.hideCover !== cover || ax.mode !== 'hide') return;
        this.setEnergy(this.maxEnergy);
        const m = ax.mouth();
        const kind = n % 3;
        n += 1;
        const away = -ax.tailSide;
        if (kind === 0) {
          this.foods.add('bloodworm', m.x + away * 70, m.y - 30);
          this.powerGulp();
        } else if (kind === 1) {
          this.foods.add('bloodworm', m.x + away * 110, m.y - 90);
          this.powerGulp(new Phaser.Math.Vector2(away, -1).normalize());
        } else {
          this.foods.add('bloodworm', m.x + away * 20, m.y + 10);
        }
      },
    });
  }

  // ?show=turtles: the camera follows the first snapping turtle. Every few
  // seconds a bloodworm or a snail lands in front of it (it goes after it and
  // strikes), and every fourth time the axolotl turns up in front of it
  // instead (it warns, chases and strikes). Strikes play 6 times slower here.
  // A hatchling paddles nearby.
  // Just to look: nothing is saved. Tapping still works as usual.
  turtlePreview() {
    const turtle = this.turtles[0];
    if (!turtle) return;
    const ax = this.axolotl;
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.startFollow(turtle.look.container, false, 0.1, 0.1);
    // Strikes play 6 times slower here, so they can be seen (and screenshotted) step by step.
    for (const t of this.turtles) t.strikeSlowdown = 6;
    // ...and the breaststroke 3 times slower, for every turtle and hatchling.
    for (const t of this.turtles) t.look.legs.slowdown = 3;
    this.time.delayedCall(10, () => { for (const h of this.hatchlings) h.legs.slowdown = 3; });
    const a = turtle.area;
    this.hatchlings.push(new Hatchling(this, { x: turtle.x - 220, y: turtle.y - 80, minX: a.minX, maxX: a.maxX, minY: a.minY, maxY: a.maxY }));
    let n = 0;
    this.time.addEvent({
      delay: 3200,
      loop: true,
      callback: () => {
        this.setEnergy(this.maxEnergy);
        if (turtle.striking || turtle.state === 'warn' || turtle.state === 'chase') return;
        n += 1;
        const side = turtle.facing;
        if (n % 4 === 0) {
          // The axolotl, out in the open in front of it.
          ax.sprite.setPosition(turtle.x + side * 330, turtle.y - 20);
          ax.setMode('water');
          ax.vel.set(0, 0);
        } else {
          const x = turtle.x + side * 170;
          if (n % 4 === 2) this.foods.add('bladderSnail', x, this.floorAt(x) - 20);
          else this.foods.add('bloodworm', x, turtle.y + 10);
        }
      },
    });
  }

  // ?show=shrimp: a red cherry shrimp, every rare and very rare color and a
  // spiny shrimp, hovering in two rows in open water, with the axolotl resting
  // on the sand below. Just to look: nothing is saved.
  shrimpPreview() {
    const types = [
      'cherryShrimp', 'blueCherryShrimp', 'yellowCherryShrimp', 'greenCherryShrimp', 'spinyShrimp', 'orangeCherryShrimp',
      'blackRoseShrimp', 'chocolateShrimp', 'snowballShrimp', 'redRiliShrimp', 'carbonRiliShrimp',
    ];
    const cx = 1100;
    types.forEach((type, i) => {
      const row = i < 6 ? 0 : 1;
      const inRow = row === 0 ? 6 : types.length - 6;
      const col = row === 0 ? i : i - 6;
      const x = cx + (col - (inRow - 1) / 2) * 150;
      const item = this.foods.add(type, x, 470 + row * 150);
      // Keep the red one red (a cherry shrimp spot can roll a rare color).
      if (type === 'cherryShrimp' && item.type !== 'cherryShrimp') {
        item.cherrySpot = false;
        item.type = 'cherryShrimp';
        item.info = this.foods.infoFor('cherryShrimp');
        item.sprite.setTexture(item.info.key);
      }
    });
    const ax = this.axolotl;
    ax.sprite.setPosition(cx, this.floorAt(cx) - 30);
    ax.setMode('water');
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(cx, 590);
  }

  // Little rings where the finger tapped (twice for "double tap").
  tapHint(x, y, times) {
    for (let i = 0; i < times; i++) {
      this.time.delayedCall(i * 180, () => {
        this.effects.burst(ART.foodPop, x, y, { scale: 1.6, alpha: 0, duration: 400 }, 95).setScale(0.4);
      });
    }
  }

  onLeave() {
    if (!this.press) return;
    if (this.press.hiding) { this.press = null; return; }
    this.press = null;
    this.axolotl.stopGuiding();
  }

  // A quick tap: a small dart toward that spot. Close to a shrimp (or any prey
  // that darts away), tapping on it or toward it pounces: the dart goes straight
  // at it, and it's caught before it can dart (design doc, section 2, "Sneak").
  // Returns true if it went.
  tapDash(x, y) {
    const ax = this.axolotl;
    if (!ax.canDash()) return false;
    const prey = this.foods.pounceTarget(ax, x, y);
    if (prey) {
      this.foods.pounce(prey);
      return ax.dash(prey.pos.x + prey.pull.x, prey.pos.y + prey.pull.y);
    }
    return ax.dash(x, y);
  }

  // ---------- aim help and the creep ring (design doc, section 2) ----------

  // How big things around the axolotl are drawn: they grow with it.
  ringScale() {
    return this.axolotl.baseScale / 0.5;
  }

  // Aim help: the turtle weak spot (the back of its shell) a big dart is aimed
  // close to (ax.aim), within reach, if any: { dir, spot, turtle }. Never head-on.
  assistAim() {
    const ax = this.axolotl;
    const reach = ax.launchReach() + MOVE.aimAssistExtra;
    const maxAngle = (MOVE.aimAssistAngle * Math.PI) / 180;
    let best = null;
    let bestAngle = maxAngle;
    for (const turtle of this.turtles) {
      if (turtle.state === 'leave' || turtle.gone) continue;
      if (turtle.inFrontOf(ax.x, ax.y)) continue; // head-on is never a hit: no help there
      const spot = turtle.weakSpot();
      const v = new Phaser.Math.Vector2(spot.x - ax.x, spot.y - ax.y);
      const d = v.length();
      if (d < 1 || d > reach) continue;
      v.scale(1 / d);
      const angle = Math.acos(Phaser.Math.Clamp(v.x * ax.aim.x + v.y * ax.aim.y, -1, 1));
      if (angle < bestAngle) {
        bestAngle = angle;
        best = { dir: v, spot, turtle };
      }
    }
    return best;
  }

  // Where the finger (or the Learn to play hand, or a preview's pretend finger)
  // is guiding from, in the level; null when nobody is guiding.
  guideFinger() {
    const press = this.press;
    if (press && !press.hiding) return this.worldPoint(press.pointer);
    if (this.coach && this.coach.pressed) return { x: this.coach.hand.x, y: this.coach.hand.y };
    if (this.previewFinger) return this.previewFinger;
    return null;
  }

  // Creeping: the finger close to the axolotl (inside the creep ring) while it
  // swims or walks slowly. It stays creeping until the finger gets clearly
  // farther away (so the edge doesn't flicker).
  updateCreep() {
    const ax = this.axolotl;
    const finger = ax.guiding ? this.guideFinger() : null;
    if (!finger || (ax.mode !== 'water' && ax.mode !== 'floor')) {
      ax.creeping = false;
      return;
    }
    const r = SNEAK.creepRadius * this.ringScale();
    const d = Phaser.Math.Distance.Between(finger.x, finger.y, ax.x, ax.y);
    if (ax.creeping) ax.creeping = d < r * SNEAK.creepExit;
    else ax.creeping = d < r && ax.vel.length() < SNEAK.quietSpeed * 1.5;
  }

  // The creep ring around the axolotl while guiding (faint; it dims to a soft
  // blue hush while sneaking).
  drawRings(time) {
    const g = this.ringGfx;
    g.clear();
    g.setAlpha(1);
    const ax = this.axolotl;
    const k = this.ringScale();
    const busy = this.hideCover || this.knockedOut || this.finished || this.intro || this.ceremony;
    if (busy) return;
    const inWater = ax.mode === 'water' || ax.mode === 'floor';
    if (ax.guiding && inWater) {
      const r = SNEAK.creepRadius * k;
      if (ax.sneaking) {
        // Quiet: a soft shadow inside and a calm blue edge that breathes slowly.
        const breathe = 0.5 + Math.sin(time / 500) * 0.12;
        g.fillStyle(0x0b2233, 0.16).fillCircle(ax.x, ax.y, r);
        g.lineStyle(4 * Math.sqrt(k), 0x8fd3ff, breathe).strokeCircle(ax.x, ax.y, r);
      } else {
        g.lineStyle(2.5 * Math.sqrt(k), 0xffffff, ax.creeping ? 0.4 : 0.22).strokeCircle(ax.x, ax.y, r);
      }
    }
  }

  // The turtles' weak spots: a faint glowing spot on the back of each nearby
  // shell whenever there's energy for a big dart and nobody is guiding.
  drawSpots(time) {
    const g = this.spotGfx;
    g.clear();
    const ax = this.axolotl;
    const show = !ax.guiding && !this.press && !this.hideCover && !this.knockedOut && !this.finished &&
      !this.intro && !this.ceremony && this.bigDartReady();
    if (!show) return;
    const view = this.cameras.main.worldView;
    const pulse = 0.5 + Math.sin(time / 180) * 0.5;
    for (const turtle of this.turtles) {
      if (turtle.state === 'leave' || turtle.gone) continue;
      const spot = turtle.weakSpot();
      if (!Phaser.Geom.Rectangle.Contains(view, spot.x, spot.y)) continue;
      const strength = 0.55;
      const r = 15;
      g.fillStyle(0xffe066, 0.22 * strength).fillCircle(spot.x, spot.y, r * (1.6 + pulse * 0.4));
      g.fillStyle(0xffe066, 0.5 * strength).fillCircle(spot.x, spot.y, r);
      g.fillStyle(0xffffff, 0.85 * strength).fillCircle(spot.x, spot.y, r * 0.45);
    }
  }

  // The game's speed (1 = normal; the tweens follow it).
  setSlowMo(factor) {
    this.slowMo = factor;
    this.tweens.timeScale = factor;
  }

  // ---------- energy (Axolotl calls these) ----------

  // During a feeding frenzy every move that costs energy is free (design doc,
  // section 16): it works as if paid, and the meter doesn't go down.
  spendEnergy(amount) {
    if (this.frenzyOn()) return true;
    if (this.energy < amount) return false;
    this.setEnergy(this.energy - amount);
    this.energySpent = (this.energySpent || 0) + amount; // (?show=controls reports what each move cost)
    return true;
  }

  drainEnergy(amount) {
    if (this.frenzyOn()) return;
    this.setEnergy(this.energy - amount);
  }

  // Is a feeding frenzy going on right now?
  frenzyOn() {
    return Boolean(this.frenzy) && frenzyActive(this.frenzy, this.time.now / 1000);
  }

  // How much farther the gulp reaches right now (Foods.js): 20% during a frenzy.
  gulpBoost() {
    return this.frenzyOn() ? FRENZY.gulpReach : 1;
  }

  // How much faster the axolotl moves right now (Axolotl.js): 20% during a frenzy.
  speedBoost() {
    return this.frenzyOn() ? FRENZY.speed : 1;
  }

  setEnergy(value) {
    this.energy = Phaser.Math.Clamp(value, 0, this.maxEnergy);
    this.meter.set(this.energy, this.maxEnergy);
    // A full bar grows it a step within the level (checked next frame, in update).
    if (this.levelGrowthOn && this.levelStage < LEVEL_GROWTH.sizes.length - 1 && this.energy >= this.maxEnergy) {
      this.levelGrowDue = true;
    }
  }

  // ---------- growing within the level (design doc, section 5) ----------

  // The energy bar filled up: grow a step (half size, then three quarters, then
  // full size for the level), and the bar drops back to 20%. At full size the
  // snapping turtles leave it alone.
  levelGrow() {
    this.levelGrowDue = false;
    if (this.finished || this.ceremony || this.levelStage >= LEVEL_GROWTH.sizes.length - 1) return;
    const ax = this.axolotl;
    this.levelStage += 1;
    const full = this.levelStage === LEVEL_GROWTH.sizes.length - 1;
    ax.setLevelSize(LEVEL_GROWTH.sizes[this.levelStage], true);
    this.effects.growBurst(ax.x, ax.y);
    // Happy about it: a happy wiggle and little hearts floating up from its head.
    ax.happyWiggle('rare');
    this.floatHearts(full ? 7 : 5);
    this.setEnergy(this.maxEnergy * LEVEL_GROWTH.resetTo);
    // A word near the top, for a moment.
    const W = this.scale.width;
    const text = this.add.text(W / 2, 250, full ? 'Full size!\nTurtles leave you alone' : 'Growing!', {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: full ? '46px' : '56px', color: '#8dff6a',
      stroke: '#14421f', strokeThickness: 8, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(890).setScale(0.3).setAlpha(0);
    this.tweens.add({
      targets: text, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut',
      onComplete: () => this.tweens.add({
        targets: text, y: 220, alpha: 0, delay: full ? 1400 : 700, duration: 400, ease: 'Sine.easeIn',
        onComplete: () => text.destroy(),
      }),
    });
  }

  // Little pink hearts float up from the axolotl's head, swaying, and fade
  // (drawn as shapes, so they show on every device).
  floatHearts(count) {
    const ax = this.axolotl;
    for (let i = 0; i < count; i++) {
      this.time.delayedCall(i * 110, () => {
        if (!ax.sprite.active) return;
        const head = ax.headPoint();
        const r = Phaser.Math.Between(9, 14);
        const g = this.add.graphics().setDepth(31);
        g.fillStyle(0x7a2140, 0.55);
        g.fillCircle(-r * 0.5, 0, r * 0.62).fillCircle(r * 0.5, 0, r * 0.62).fillTriangle(-r * 1.08, r * 0.2, r * 1.08, r * 0.2, 0, r * 1.35);
        g.fillStyle(0xff8fc1, 1);
        g.fillCircle(-r * 0.5, 0, r * 0.5).fillCircle(r * 0.5, 0, r * 0.5).fillTriangle(-r * 0.95, r * 0.15, r * 0.95, r * 0.15, 0, r * 1.15);
        g.fillStyle(0xffffff, 0.85).fillCircle(-r * 0.6, -r * 0.15, r * 0.16);
        const x0 = head.x + Phaser.Math.Between(-30, 30);
        g.setPosition(x0, head.y - 20).setScale(0.3);
        const sway = Phaser.Math.Between(18, 34) * (Math.random() < 0.5 ? -1 : 1);
        this.tweens.add({ targets: g, scale: 1, duration: 220, ease: 'Back.easeOut' });
        this.tweens.add({ targets: g, y: head.y - 130 - Phaser.Math.Between(0, 50), duration: 1300, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: g, x: x0 + sway, duration: 650, yoyo: true, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: g, alpha: 0, delay: 850, duration: 450, onComplete: () => g.destroy() });
      });
    }
  }

  // ?show=levelgrow: the bar fills every few seconds so the axolotl grows from
  // half size to three quarters to full; then a turtle comes by and swims off
  // from it. Then it starts over. Nothing is saved.
  levelGrowPreview() {
    const ax = this.axolotl;
    const label = this.previewLabel();
    const turtle = this.turtles[0];
    for (const other of this.turtles) if (other !== turtle) other.look.container.setPosition(LEVEL.width - 200, 700);
    const cx = 2300;
    ax.sprite.setPosition(cx, 560);
    ax.setMode('water');
    if (turtle) turtle.look.container.setPosition(cx + 1400, 600);
    const show = () => label.setText(`Size: ${Math.round(LEVEL_GROWTH.sizes[this.levelStage] * 100)}% of full` +
      (ax.atLevelMax ? ' (turtles leave it alone)' : ''));
    show();
    let n = 0;
    this.time.addEvent({
      delay: 2500,
      loop: true,
      callback: () => {
        n += 1;
        if (n <= 2) this.setEnergy(this.maxEnergy);
        if (n === 3 && turtle) turtle.look.container.setPosition(ax.x + 420, ax.y);
        this.time.delayedCall(100, show);
        if (n === 7) this.scene.restart({ levelGrowPreview: true });
      },
    });
  }

  // ---------- eating (Foods calls these) ----------

  // ---------- health (design doc, section 9, "Health") ----------

  // Lose some quarter hearts (a bad food, a bite). Right after waking up,
  // nothing takes a heart for a few seconds.
  hurt(quarters, cause = 'hit') {
    if (this.knockedOut || this.finished) return;
    // Out of the water with a bubble helmet on, a hit costs a quarter of the
    // helmet's bubble meter instead (design doc, section 9). Drying out doesn't.
    if (this.helmet && cause !== 'dry' && this.outOfWater()) {
      this.hitHelmet();
      return;
    }
    const ax = this.axolotl;
    this.setHealth(this.health - quarters);
    // A little piece of heart pops out of the axolotl and floats away.
    const chip = this.add.image(ax.x, ax.y - ax.bottom - 10, heartKey(1)).setDepth(31).setDisplaySize(30, 30);
    this.tweens.add({
      targets: chip, y: chip.y - 70, alpha: 0, angle: 40, duration: 900, ease: 'Cubic.easeOut',
      onComplete: () => chip.destroy(),
    });
    if (this.health <= 0) this.knockOut();
  }

  // Get some quarter hearts back (a rare find), up to four full hearts.
  heal(quarters) {
    if (this.knockedOut || this.health >= HEALTH.hearts * 4) return;
    this.setHealth(this.health + quarters);
  }

  setHealth(quarters) {
    this.health = Phaser.Math.Clamp(quarters, 0, HEALTH.hearts * 4);
    this.hearts.set(this.health);
  }

  // Out of hearts (design doc, section 9, "Health"): it looks surprised and
  // worried, then swims on its own to the nearest thing it can hide behind and
  // stays there 15 seconds while its hearts fill back up. Then the player has
  // control again (it's still hiding; double-tap outside to come out). Energy,
  // growing and everything found are kept: mistakes never end the game.
  knockOut() {
    const ax = this.axolotl;
    if (this.learnMode && !this.heartsPreviewOn && !this.helmetPreviewOn && !this.farPreviewOn) {
      // Learning to play: just fill the hearts back up.
      this.time.delayedCall(500, () => this.setHealth(HEALTH.hearts * 4));
      return;
    }
    if (this.onShore()) {
      this.knockOutOnShore();
      return;
    }
    this.knockedOut = true;                 // the player has no control until it's better
    this.press = null;
    this.lastTap = null;
    ax.stopGuiding();
    sfx.worried();
    // Turtles nearby give it room.
    for (const turtle of this.turtles) {
      if (Phaser.Math.Distance.Between(turtle.x, turtle.y, ax.x, ax.y) < 700) turtle.backOff(ax, 5);
    }
    // Surprised and worried: wide eyes, a little tremble and a drop of sweat.
    this.recovery = { phase: 'worried', time: HEALTH.worriedTime, cover: null, refill: 0 };
    ax.showFace(ART.axolotlStartle, HEALTH.worriedTime + 0.5);
    ax.vel.scale(0.2);
    this.tweens.add({
      targets: ax.sprite, angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 6,
      onComplete: () => ax.sprite.setAngle(0),
    });
    this.sweatDrop();
  }

  // A light blue drop of sweat beside its head, sliding down.
  sweatDrop() {
    const ax = this.axolotl;
    const g = this.add.graphics().setDepth(32);
    g.fillStyle(0xbfe9ff, 1);
    g.lineStyle(2, 0x0b2a3a, 0.8);
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(7.5, 1);
    g.arc(0, 4, 8, -0.4, Math.PI + 0.4, false);
    g.closePath();
    g.fillPath();
    g.strokePath();
    const top = ax.sprite.getBounds().top;
    g.setPosition(ax.x + 34 * ax.facing, top + 18);
    this.tweens.add({
      targets: g, y: g.y + 26, alpha: { from: 1, to: 0 }, duration: HEALTH.worriedTime * 1000 + 300, ease: 'Sine.easeIn',
      onComplete: () => g.destroy(),
    });
  }

  // The nearest thing it can hide behind (a plant, for now).
  nearestCover() {
    const ax = this.axolotl;
    let best = null;
    let bestD = Infinity;
    for (const cover of this.covers) {
      const spot = cover.hideSpot();
      const d = Phaser.Math.Distance.Between(ax.x, ax.y, spot.x, spot.y);
      if (d < bestD) { bestD = d; best = cover; }
    }
    return best;
  }

  // Every frame while out of hearts: worried, then swimming to cover, then
  // hiding while the hearts fill back up.
  updateRecovery(dt) {
    const r = this.recovery;
    if (!r || r.phase === 'hop') return; // (hopping back into the water: a tween moves it)
    const ax = this.axolotl;
    r.time -= dt;
    if (r.phase === 'worried') {
      ax.vel.scale(Math.max(0, 1 - 6 * dt));
      if (r.time > 0) return;
      if (this.hideCover) {
        r.phase = 'hide';
        r.time = HEALTH.recoverTime;
        return;
      }
      r.cover = this.nearestCover();
      r.phase = r.cover ? 'swim' : 'hide';
      r.time = r.cover ? HEALTH.swimMax : HEALTH.recoverTime;
      return;
    }
    if (r.phase === 'swim') {
      const spot = r.cover.hideSpot();
      ax.guide(spot.x, spot.y);
      const close = Phaser.Math.Distance.Between(ax.x, ax.y, spot.x, spot.y) < HEALTH.arriveDistance;
      // (If it can't get there quickly, say from the dock, it slips in anyway.)
      if (close || r.time <= 0) {
        ax.stopGuiding();
        if (ax.mode !== 'water' && ax.mode !== 'floor' && ax.mode !== 'hide') ax.setMode('water');
        this.hideBehind(r.cover);
        r.phase = 'hide';
        r.time = HEALTH.recoverTime;
      }
      return;
    }
    // Hiding: a quarter heart comes back at a steady pace, full after 15 seconds.
    const total = HEALTH.hearts * 4;
    const step = HEALTH.recoverTime / total;
    r.refill += dt;
    while (r.refill >= step && this.health < total) {
      r.refill -= step;
      this.setHealth(this.health + 1);
    }
    if (r.time <= 0) {
      this.setHealth(total);
      this.recovery = null;
      this.knockedOut = false;
      sfx.ready();
    }
  }

  // ---------- the shore and the bubble helmet (design doc, section 9) ----------

  // Is the axolotl out of the water right now (on land, or above the waterline)?
  outOfWater() {
    const ax = this.axolotl;
    if (ax.mode === 'land') return true;
    return (ax.mode === 'air' || ax.mode === 'flop') && ax.y < LEVEL.waterY - 4;
  }

  // Is it on the shore's land (not the little dock)?
  onShore() {
    const ax = this.axolotl;
    return (ax.mode === 'land' || ax.mode === 'flop' || ax.mode === 'air') && ax.x > SHORE.edgeX - 10 &&
      ax.y < LEVEL.waterY;
  }

  updateShore(dt, time) {
    const ax = this.axolotl;
    // The chest builds up, rattles and opens; its bubbles rise.
    for (const chest of this.chests) {
      chest.update(dt, time);
      // Swimming through a bubble pops it; the big one becomes a bubble helmet.
      if (ax.mode === 'land' || this.knockedOut) continue;
      const head = ax.helmetPoint();
      for (const b of chest.bubbles) {
        if (!b.alive || b.age < 0.15) continue;
        const touchBody = Phaser.Math.Distance.Between(b.x, b.y, ax.x, ax.y) < b.r + ax.halfWidth * 0.45;
        const touchHead = Phaser.Math.Distance.Between(b.x, b.y, head.x, head.y) < b.r + ax.helmetSize() * 0.3;
        if (!touchBody && !touchHead) continue;
        chest.pop(b, true);
        if (b.kind === 'big') this.giveHelmet();
      }
    }

    // Red claw crabs scuttle about the shore and pinch an axolotl that comes close.
    const canSee = this.onShore() && !this.knockedOut && !this.finished && !this.leaving;
    for (const crab of this.crabs) {
      if (crab.update(dt, time, ax, canSee && !crab.parked)) this.onPinch(crab);
    }

    // The helmet sits over the head, wobbling a little like water in a bubble.
    if (this.helmet) {
      const p = ax.helmetPoint();
      // (A new helmet pops into place with a little overshoot.)
      this.helmetPop = Math.min(1, (this.helmetPop ?? 1) + dt / 0.35);
      const k = this.helmetPop;
      const grow = k < 1 ? 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2) : 1;
      const size = ax.helmetSize() * Math.max(0.05, grow);
      // In its last moments in the water it wobbles hard and flickers, so the pop isn't a surprise.
      const ending = this.helmet && this.helmet.water < 1.5 && !this.outOfWater() ? 1 - this.helmet.water / 1.5 : 0;
      const wobble = Math.sin(time / (260 - 180 * ending)) * (0.025 + 0.07 * ending);
      const flicker = ending > 0 && Math.sin(time / 60) > 0.3 ? 0.55 : 1;
      this.helmetImage.setPosition(p.x, p.y).setDisplaySize(size * (1 + wobble), size * (1 - wobble))
        .setAlpha(ax.sprite.alpha * flicker);
    }

    this.updateHelmetWater(dt);
    this.updateDry(dt);
  }

  // Swam through a big bubble: a water-filled bubble helmet (or a full one again).
  giveHelmet() {
    const ax = this.axolotl;
    const had = Boolean(this.helmet);
    this.helmet = { quarters: HELMET.quarters, water: HELMET.waterTime, shown: -1 };
    this.bubbleMeter.setHelmet(this.helmet.quarters);
    sfx.helmetOn();
    this.effects.sparkle(ax.helmetPoint().x, ax.helmetPoint().y);
    if (!had) {
      // It pops into place with a little wobble (see updateShore).
      this.helmetImage.setVisible(true);
      this.helmetPop = 0;
    }
  }

  // A hit out of the water with the helmet on: a quarter of the bubble meter.
  hitHelmet() {
    const ax = this.axolotl;
    this.helmet.quarters = Math.max(0, this.helmet.quarters - HELMET.hit);
    this.bubbleMeter.setHelmet(this.helmet.quarters);
    const p = ax.helmetPoint();
    // A few drops of water splash out of the helmet.
    for (let i = 0; i < 4; i++) {
      const d = this.add.image(p.x, p.y, ART.bubble).setDepth(31).setScale(0.22);
      this.tweens.add({ targets: d, x: p.x + Phaser.Math.Between(-50, 50), y: p.y - Phaser.Math.Between(10, 50),
        alpha: 0, duration: 420, onComplete: () => d.destroy() });
    }
    if (this.helmet.quarters <= 0) this.popHelmet();
    else sfx.helmetHit();
  }

  // A bubble helmet in the water (December 30, 2026): it lasts 5 seconds there,
  // with a count over the head, so it's for carrying up onto the shore. On land
  // the count stops; back in the water it starts over from 5.
  updateHelmetWater(dt) {
    const helmet = this.helmet;
    const ax = this.axolotl;
    const inWater = helmet && !this.outOfWater() && !this.onShore() && !this.knockedOut && !this.finished;
    if (!inWater) {
      if (helmet) { helmet.water = HELMET.waterTime; helmet.shown = -1; }
      this.helmetText.setVisible(false);
      return;
    }
    helmet.water -= dt;
    if (helmet.water <= 0) {
      this.helmetText.setVisible(false);
      this.popHelmet();
      return;
    }
    const secs = Math.ceil(helmet.water);
    if (secs !== helmet.shown) {
      helmet.shown = secs;
      this.helmetText.setText(String(secs)).setColor(secs <= 2 ? '#ffd23f' : '#bfe6ff').setVisible(true);
      this.tweens.add({ targets: this.helmetText, scale: { from: 1.4, to: 1 }, duration: 260, ease: 'Sine.easeOut' });
      if (secs < HELMET.waterTime) sfx.dryTick(secs <= 2);
    }
    const top = Math.min(ax.sprite.getBounds().top, ax.helmetPoint().y - ax.helmetSize() / 2);
    this.helmetText.setPosition(ax.x, top - 22);
  }

  // The bubble meter is empty (or its time in the water ran out): the helmet pops.
  popHelmet() {
    const ax = this.axolotl;
    const p = ax.helmetPoint();
    const size = ax.helmetSize();
    this.helmet = null;
    this.helmetImage.setVisible(false);
    this.bubbleMeter.setHelmet(null);
    sfx.helmetPop();
    const ring = this.add.image(p.x, p.y, SHORE_ART.bigBubble).setDepth(31).setDisplaySize(size, size);
    this.tweens.add({ targets: ring, scale: ring.scaleX * 1.6, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const d = this.add.image(p.x, p.y, ART.bubble).setDepth(31).setScale(0.25);
      this.tweens.add({ targets: d, x: p.x + Math.cos(a) * size * 0.8, y: p.y + Math.sin(a) * size * 0.8 + 20,
        alpha: 0, duration: 450, ease: 'Cubic.easeOut', onComplete: () => d.destroy() });
    }
    ax.showFace(ART.axolotlStartle, 1.0);
  }

  // A crab's pinch: a quarter of the helmet's meter (or, without one, a quarter heart).
  onPinch(crab) {
    const ax = this.axolotl;
    crab.backOff(ax);
    sfx.pinch();
    this.effects.startle(ax.x, ax.y - ax.bottom);
    ax.showFace(ART.axolotlStartle, 0.9);
    if (ax.mode === 'land') ax.vel.x = Math.sign(ax.x - crab.x || 1) * 280; // a little hop away
    this.hurt(HEALTH.bite);
  }

  // On the shore without a helmet: 10 seconds to get back to the water, with a
  // countdown over its head and in the bubble meter's spot; then a quarter heart
  // every 5 seconds until it's back in. Back in the water, it all stops.
  updateDry(dt) {
    const ax = this.axolotl;
    const drying = !this.helmet && !this.knockedOut && !this.finished && this.onShore();
    if (!drying) {
      if (this.dry) {
        this.dry = null;
        this.bubbleMeter.setDry(null);
        this.dryText.setVisible(false);
      }
      return;
    }
    if (!this.dry) {
      this.dry = { left: HELMET.dryTime, drip: 0, shown: -1 };
      ax.showFace(ART.axolotlStartle, 0.8);
      sfx.dryTick(false);
    }
    const d = this.dry;
    const top = ax.sprite.getBounds().top;
    if (d.left > 0) {
      d.left -= dt;
      const secs = Math.max(0, Math.ceil(d.left));
      if (secs !== d.shown) {
        d.shown = secs;
        this.bubbleMeter.setDry(secs);
        if (secs > 0) {
          this.dryText.setText(String(secs)).setColor(secs <= 3 ? '#ffd23f' : '#ffffff').setVisible(true);
          this.tweens.add({ targets: this.dryText, scale: { from: 1.4, to: 1 }, duration: 260, ease: 'Sine.easeOut' });
          if (secs < HELMET.dryTime) sfx.dryTick(secs <= 3);
        }
      }
      if (d.left <= 0) {
        // Time's up: it starts drying out, a quarter heart now and every 5 seconds.
        this.dryText.setVisible(false);
        this.dryOut();
      }
    } else {
      d.drip += dt;
      if (d.drip >= HELMET.dryEvery) {
        d.drip -= HELMET.dryEvery;
        this.dryOut();
      }
    }
    this.dryText.setPosition(ax.x, top - 26);
  }

  // Drying out: a quarter heart, a worried look and a dry little puff.
  dryOut() {
    const ax = this.axolotl;
    sfx.dryOut();
    this.effects.burst(ART.spitPuff, ax.x, ax.y - ax.bottom, { scale: 1.3, alpha: 0, y: ax.y - ax.bottom - 40, duration: 600 }, 31)
      .setScale(0.5).setAlpha(0.7);
    if (this.health > HELMET.hit) ax.showFace(ART.axolotlStartle, 0.6);
    this.hurt(HELMET.hit, 'dry');
  }

  // Out of hearts on the shore: if the water is within a screen, it hops back
  // in (and hides to get its hearts back, as anywhere); farther than that, the
  // level starts over.
  knockOutOnShore() {
    const ax = this.axolotl;
    this.knockedOut = true;
    this.press = null;
    this.lastTap = null;
    ax.stopGuiding();
    sfx.worried();
    this.dry = null;
    this.bubbleMeter.setDry(null);
    this.dryText.setVisible(false);
    ax.showFace(ART.axolotlStartle, 1.4);
    this.sweatDrop();
    const far = ax.x - SHORE.edgeX > SHORE.screen;
    if (far) {
      // Too far from the water: the level starts over.
      this.recovery = { phase: 'hop' };
      this.tweens.add({
        targets: ax.sprite, angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 6,
        onComplete: () => ax.sprite.setAngle(0),
      });
      this.time.delayedCall(900, () => {
        if (this.leaving) return;
        this.leaving = true;
        this.cameras.main.fadeOut(600, 11, 42, 58);
        this.time.delayedCall(620, () => this.scene.restart(this.learnMode ? this.startData : { level: this.levelId }));
      });
      return;
    }
    // Within a screen of the water: a big, worried hop back in.
    this.recovery = { phase: 'hop' };
    ax.setMode('flop');
    ax.vel.set(0, 0);
    ax.facing = -1;
    const from = { x: ax.x, y: ax.y };
    const to = { x: BANK_X - 140, y: LEVEL.waterY + 110 };
    const peak = Math.min(from.y, LEVEL.waterY) - 180;
    const hop = { t: 0 };
    this.tweens.add({
      targets: hop,
      t: 1,
      delay: 500,
      duration: 700 + (from.x - to.x) * 0.35,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const t = hop.t;
        const x = from.x + (to.x - from.x) * t;
        // Up over a peak and down into the water.
        const y = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * peak + t * t * to.y;
        ax.sprite.setPosition(x, y);
      },
      onComplete: () => {
        this.effects.splash(ax.x, LEVEL.waterY);
        ax.setMode('water');
        ax.vel.set(-60, 40);
        // Then the usual: worried a moment, swim to the nearest plant and hide
        // there while the hearts fill back up.
        this.recovery = { phase: 'worried', time: HEALTH.worriedTime * 0.5, cover: null, refill: 0 };
      },
    });
  }

  // ?show=dashhit: the first snapping turtle waits in open water while the
  // axolotl big-darts into it: from behind (hit 1, a shade darker), from
  // underneath (hit 2, darker again), head-on (no hit: the usual bite), then
  // from behind once more (hit 3), and the turtle swims away for good. The
  // camera follows the turtle, then stays put while it leaves; then it all
  // starts over. Nothing is saved.
  dashHitPreview() {
    const turtle = this.turtles[0];
    if (!turtle) return;
    const ax = this.axolotl;
    const cx = 2300;
    const cy = 640;
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.startFollow(turtle.look.container, false, 0.1, 0.1);
    turtle.hold = true;
    turtle.holdFacing = 1;
    // The other turtle stays out of the way.
    for (const other of this.turtles) if (other !== turtle) other.look.container.setPosition(LEVEL.width - 200, 700);
    const ready = () => {
      turtle.look.container.setPosition(cx, cy);
      turtle.vel.set(0, 0);
      turtle.facing = 1;
      turtle.setState('patrol');
    };
    ready();
    // (from: where the axolotl starts, next to the turtle; aim: which way it launches)
    const plan = [
      { from: [-300, 0], aim: [1, 0] },      // behind
      { from: [-10, 260], aim: [0, -1] },    // underneath
      { from: [330, 0], aim: [-1, 0] },      // head-on: no hit, a bite
      { from: [-300, -10], aim: [1, 0] },    // behind: the third hit
    ];
    const gap = 4000;
    plan.forEach((step, i) => {
      this.time.delayedCall(800 + i * gap, () => {
        if (i < plan.length - 1 || turtle.state !== 'leave') ready();
        this.setEnergy(this.maxEnergy);
        this.setHealth(HEALTH.hearts * 4);
        ax.sprite.setPosition(cx + step.from[0], cy + step.from[1]);
        ax.setMode('water');
        ax.vel.set(0, 0);
        ax.aim.set(step.aim[0], step.aim[1]);
        if (step.aim[0]) ax.facing = Math.sign(step.aim[0]);
        // (a short pause where it starts, so a screenshot can see the setup)
        this.time.delayedCall(500, () => this.bigDart(step.aim[0], step.aim[1]));
      });
    });
    // Once it's leaving, the camera stays put and watches it swim off; then
    // the preview starts over, with a fresh turtle.
    const watch = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        if (turtle.state === 'leave') cam.stopFollow();
        if (turtle.gone) {
          watch.remove();
          this.time.delayedCall(1500, () => this.scene.restart({ dashHitPreview: true }));
        }
      },
    });
  }

  // ?show=helmet: a practice tank at the shore. The chest opens soon, the axolotl
  // swims through the big bubble (helmet on), climbs out onto the shore and lets
  // a crab pinch it until the helmet pops; then the dry countdown runs out, it
  // dries out a quarter heart at a time and hops back into the water. Nothing is saved.
  helmetPreview() {
    const ax = this.axolotl;
    const chest = this.chests[0];
    if (!chest) return;
    ax.sprite.setPosition(chest.x - 330, 760);
    ax.setMode('water');
    this.setEnergy(60);
    chest.openIn(2.5);
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(chest.x, 640);
    this.time.delayedCall(400, () => this.followAxolotl());
    // Crabs: one waits on the land near the water; the other stays far off.
    const [crab, other] = this.crabs;
    if (crab) {
      crab.sprite.x = SHORE.edgeX + 640;
      crab.minX = SHORE.edgeX + 560;
      crab.maxX = SHORE.edgeX + 720;
      crab.backOffTime = 1.2;
    }
    if (other) this.parkCrab(other, SHORE.endX - 60);
    this.preview = { step: 'wait', time: 0, pinches: 0, stay: this.helmetStayPreview };
  }

  // ?show=far: on the shore, more than a screen from the water, with no helmet
  // and half a heart left: the countdown runs out, and out of hearts the
  // practice starts over (in a real level, the level does). Nothing is saved.
  farPreview() {
    const ax = this.axolotl;
    const x = SHORE.edgeX + SHORE.screen + 250;
    ax.sprite.setPosition(x, floorAt(x) - ax.bottom);
    ax.setMode('land');
    this.setEnergy(40);
    this.setHealth(2);
    // (The crabs stay out of the way here, to watch the countdown.)
    this.parkCrab(this.crabs[0], SHORE.edgeX + 200);
    this.parkCrab(this.crabs[1], SHORE.endX - 40);
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(x, 300);
    this.time.delayedCall(300, () => this.followAxolotl());
  }

  // A preview's crab that stays put, out of the way, and never chases.
  parkCrab(crab, x) {
    if (!crab) return;
    crab.sprite.x = x;
    crab.minX = x;
    crab.maxX = x;
    crab.parked = true;
  }

  // Each frame of the ?show=helmet preview: what the axolotl does next.
  updatePreview(dt) {
    const pv = this.preview;
    if (!pv || this.knockedOut) return;
    const ax = this.axolotl;
    pv.time += dt;
    const chest = this.chests[0];
    if (pv.step === 'wait') {
      // Swim over to the chest and wait for the big bubble.
      ax.guide(chest.x - 200, 700);
      const big = chest.bubbles.find((b) => b.kind === 'big' && b.alive);
      if (big) { pv.step = 'catch'; pv.time = 0; }
    } else if (pv.step === 'catch') {
      const big = chest.bubbles.find((b) => b.kind === 'big' && b.alive);
      if (big && !this.helmet) ax.guide(big.x, big.y - 20);
      if (this.helmet) { pv.step = pv.stay ? 'stay' : 'climb'; pv.time = 0; }
      else if (!big) { pv.step = 'wait'; chest.openIn(1); }
    } else if (pv.step === 'stay') {
      // Paddle about in the water with the helmet on until it pops; then start over.
      ax.guide(chest.x - 260 + Math.sin(pv.time) * 120, 640);
      if (!this.helmet && !pv.popped) {
        pv.popped = true;
        this.time.delayedCall(2000, () => this.scene.restart({ helmetWaterPreview: true }));
      }
    } else if (pv.step === 'climb') {
      // Up the bank and onto the shore, toward the crab.
      ax.guide(SHORE.edgeX + 430, LEVEL.waterY - 80);
      if (ax.mode === 'land' && ax.x > SHORE.edgeX + 400) { ax.stopGuiding(); pv.step = 'pinch'; pv.time = 0; }
    } else if (pv.step === 'pinch') {
      // Stand still and let the crab pinch until the helmet pops.
      if (!this.helmet) {
        pv.step = 'dry';
        pv.time = 0;
        this.setHealth(2); // (half a heart, so drying out doesn't take long to watch)
        for (const crab of this.crabs) { crab.backOff(ax); crab.backOffTime = 999; }
      }
    } else if (pv.step === 'dry') {
      // Stay on the land while the countdown runs out and it dries out.
      if (ax.mode === 'land' && ax.x < SHORE.edgeX + 250) ax.guide(ax.x + 200, ax.y);
      else ax.stopGuiding();
    }
  }

  // ?show=frenzy: the axolotl eats worms quickly until a frenzy starts, keeps
  // eating for a while, then stops so the glow flickers and ends; then it eats
  // slowly (no frenzy) and quickly again. Energy starts low, to see moves stay free during a frenzy. Nothing is saved.
  frenzyPreview() {
    const ax = this.axolotl;
    const cx = 2200;
    ax.sprite.setPosition(cx, 520);
    ax.setMode('water');
    this.setEnergy(5);
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(cx, 520);
    this.time.delayedCall(600, () => this.followAxolotl());
    // (seconds to wait before each worm)
    const waits = [0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 1, 1, 12, 4, 4, 4, 1, 1, 1, 1, 1, 1];
    let at = 1;
    waits.forEach((w) => {
      at += w;
      this.time.delayedCall(at * 1000, () => {
        const m = ax.mouth();
        const item = this.foods.add('bloodworm', m.x, m.y);
        if (item) {
          this.onGoodFood(item);
          item.respawnIn = Infinity; // (the preview's extra worms don't come back)
        }
      });
    });
  }

  // ?show=gills: the axolotl swims back and forth in open water: 4 seconds
  // sneaking (guided slowly, under SNEAK.quietSpeed) with its gills tucked
  // back and its tail sweeping gently, then 2.5 seconds swimming fast with the
  // gills as she drew them and the tail sweeping quickly, then 6 seconds let go
  // and resting, when its gills give their forward flick, then the same the
  // other way. A label at the top says which it is. Touching the screen still
  // guides it as usual. Nothing is saved.
  gillsPreview() {
    const ax = this.axolotl;
    const cx = 2200;
    const y = 470;
    ax.sprite.setPosition(cx - 300, y);
    ax.setMode('water');
    this.setEnergy(this.maxEnergy);
    const label = this.add.text(this.scale.width / 2, 120, '', {
      fontFamily: 'sans-serif', fontSize: '34px', color: '#ffffff', stroke: '#22404f', strokeThickness: 6,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
    const plan = [
      { lead: 24, dir: 1, secs: 4 }, { lead: 260, dir: 1, secs: 2.5 }, { rest: true, secs: 6 },
      { lead: 24, dir: -1, secs: 4 }, { lead: 260, dir: -1, secs: 2.5 }, { rest: true, secs: 6 },
    ];
    let i = 0;
    let left = plan[0].secs;
    const onUpdate = (time, delta) => {
      if (!ax.sprite.active) return;
      left -= delta / 1000;
      if (left <= 0) {
        i = (i + 1) % plan.length;
        left = plan[i].secs;
        this.setHealth(HEALTH.hearts * 4); // (bumping into a bad food doesn't wear the preview down)
        if (plan[i].rest) ax.nextFlick = 1.4; // (the first flick comes soon, so the preview shows one)
      }
      const p = plan[i];
      if (p.rest) {
        if (!this.input.activePointer.isDown) ax.stopGuiding();
        label.setText(ax.gillFlick > 0.05 ? 'Resting: gill flick!' : 'Resting: gills as she drew them');
        return;
      }
      // Keep to open water: turn early near the ends of the stretch. (After
      // resting it has sunk a little: it rises back gently, so the climb
      // doesn't make it too quick to sneak.)
      const x = Phaser.Math.Clamp(ax.x + p.dir * p.lead, cx - 700, cx + 700);
      ax.guide(x, ax.y + Phaser.Math.Clamp(y - ax.y, -p.lead, p.lead));
      label.setText(ax.sneaking ? 'Sneaking: gills tucked, tail slow' : 'Swimming: tail sweeping fast');
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => this.events.off('update', onUpdate));
  }

  // A big label at the top, for the play-testing previews.
  previewLabel() {
    return this.add.text(this.scale.width / 2, 120, '', {
      fontFamily: 'sans-serif', fontSize: '30px', color: '#ffffff', stroke: '#22404f', strokeThickness: 6,
      align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
  }

  // ?show=creep: (1) creeping up on a snapping turtle: the ring turns blue, the
  // turtle's "?" fills slowly and only from half as far; (2) swimming at it:
  // the "?" fills fast from far off; (3) creeping head-on at a cherry shrimp and
  // not stopping: it lets the axolotl get closer, then darts; (4) creeping in
  // head-on again, then a quick tap on it: the pounce catches it. Then it
  // starts over. Nothing is saved.
  creepPreview() {
    const ax = this.axolotl;
    const turtle = this.turtles[0];
    if (!turtle) return;
    for (const other of this.turtles) if (other !== turtle) other.look.container.setPosition(LEVEL.width - 200, 700);
    const tx = 2500;
    const ty = 600;
    const label = this.previewLabel();
    let stage = -1;
    let left = 0;
    let shrimp = null;
    let pounced = false;
    const start = (n) => {
      stage = n;
      this.setHealth(HEALTH.hearts * 4);
      this.setEnergy(30);
      turtle.look.container.setPosition(tx, ty);
      turtle.vel.set(0, 0);
      turtle.setState('patrol');
      turtle.aware = 0;
      ax.setMode('water');
      ax.vel.set(0, 0);
      if (n === 0 || n === 1) {
        ax.sprite.setPosition(tx - 760, ty);
        left = n === 0 ? 11 : 5;
      } else {
        if (shrimp && shrimp.alive) this.foods.eat(shrimp, Infinity);
        pounced = false;
        turtle.look.container.setPosition(LEVEL.width - 200, 700);
        const sx = tx;
        const sy = 520;
        shrimp = this.foods.add('cherryShrimp', sx, sy);
        if (shrimp) {
          shrimp.respawnIn = Infinity;
          shrimp.dir = -1; // facing the axolotl, which comes from the left: head-on
          shrimp.tilt = 0;
        }
        ax.sprite.setPosition(sx - 330, sy);
        left = 8;
      }
    };
    start(0);
    const onUpdate = (time, delta) => {
      if (!ax.sprite.active) return;
      left -= delta / 1000;
      // Stay put while it looks around (so it's the "?" that does the work).
      if (stage < 2 && (turtle.state === 'patrol' || turtle.state === 'hunt')) {
        turtle.look.container.setPosition(tx, ty);
        turtle.vel.set(0, 0);
        turtle.facing = -1;
      }
      if (stage === 0 || stage === 1) {
        const lead = stage === 0 ? 45 : 260;
        this.previewFinger = stage === 0 ? { x: ax.x + lead, y: ty } : null;
        ax.guide(ax.x + lead, ty);
        const r = Math.round(THREAT.noticeRadius * (ax.sneaking ? SNEAK.turtleNotice : 1));
        label.setText(stage === 0
          ? `Creeping (finger close): noticed from ${r} px, the ? fills slowly`
          : `Swimming: noticed from ${r} px, the ? fills fast`);
        const noticed = turtle.state !== 'patrol' && turtle.state !== 'hunt';
        if (noticed && left > 1.2) left = 1.2;
        if (left <= 0) start(stage + 1);
      } else if (stage === 2 || stage === 3) {
        const m = ax.mouth();
        const gap = shrimp ? Phaser.Math.Distance.Between(m.x, m.y, shrimp.pos.x, shrimp.pos.y) : 0;
        // Stage 3: close enough and head-on, a big dart (a double tap) on it pounces.
        if (stage === 3 && !pounced && shrimp && shrimp.alive && gap < 140 * this.ringScale()) {
          pounced = true;
          this.previewFinger = null;
          ax.stopGuiding();
          this.bigDart(shrimp.pos.x - ax.x, shrimp.pos.y - ax.y, { tapAt: { x: shrimp.pos.x, y: shrimp.pos.y } });
        }
        if (!pounced) {
          this.previewFinger = { x: ax.x + 45, y: 520 };
          ax.guide(ax.x + 45, 520);
        }
        const darted = shrimp && shrimp.dartLeft > 0;
        if (stage === 2) {
          label.setText(darted ? 'Kept creeping at its face: it darted away' : 'Creeping head-on: it lets you get closer...');
        } else {
          label.setText(shrimp && !shrimp.alive ? 'Pounced: caught!' : pounced ? 'Close and head-on: a big dart pounces' : 'Creeping in head-on again...');
        }
        if ((shrimp && !shrimp.alive) || darted) left = Math.min(left, 1.5);
        if (left <= 0 && stage === 2) {
          start(3);
        } else if (left <= 0) {
          this.events.off('update', onUpdate);
          this.previewFinger = null;
          this.scene.restart({ creepPreview: true });
        }
      }
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => { this.events.off('update', onUpdate); this.previewFinger = null; });
  }

  // ?show=pounce: a cherry shrimp hovers in open water, facing left, and the
  // axolotl comes at it from close by, three ways, through the same tap code as
  // a finger: (1) head-on, one tap (a small dart): it darts away; (2) head-on, a
  // double tap (a big dart): caught about 4 times in 10; (3) from straight above (90 degrees off its
  // face), one tap: caught. A label says what happened. Then it starts over.
  pouncePreview() {
    const ax = this.axolotl;
    const cam = this.cameras.main;
    const label = this.previewLabel();
    const sx = 2300;
    const sy = 600;
    let dt = 0;
    let shrimp = null;
    const self = this;
    const pointerAt = (wx, wy) => ({ id: 'pretend', x: wx - cam.worldView.x, y: wy - cam.worldView.y });
    function* wait(sec) { for (let t = 0; t < sec; t += dt) yield; }
    function* tap(wx, wy) {
      self.onTap(pointerAt(wx, wy));
      self.tapHint(wx, wy, 1);
      yield* wait(0.08);
    }
    const plan = [
      // (from: where the axolotl's middle starts, next to the shrimp; it faces right)
      { name: 'Head-on, one tap (small dart)', from: [-150, 0], gap: true, taps: 1 },
      { name: 'Head-on, double tap (big dart, about 4 in 10)', from: [-150, 0], gap: true, taps: 2 },
      { name: 'From its side, one tap (small dart)', from: [-60, -110], taps: 1 },
    ];
    function* script() {
      for (;;) {
        for (const [i, step] of plan.entries()) {
          if (shrimp && shrimp.alive) self.foods.eat(shrimp, Infinity);
          self.setEnergy(60);
          self.lastTap = null;
          shrimp = self.foods.add('cherryShrimp', sx, sy);
          if (!shrimp) return;
          shrimp.respawnIn = Infinity;
          shrimp.dir = -1; // facing left
          shrimp.tilt = 0;
          ax.sprite.setPosition(sx + step.from[0], sy + step.from[1]);
          ax.setMode('water');
          ax.vel.set(0, 0);
          ax.facing = 1;
          label.setText(`${i + 1}/3 ${step.name}`);
          // Hold still beside it, side on (kept from turning to face you and
          // resting, and not moving, so the shrimp isn't startled), then tap.
          // Head-on, keep the mouth a set gap from the shrimp, whatever the
          // axolotl's size: it's drawn bigger since January 1, 2027.
          const holdAt = () => {
            ax.sprite.setPosition(sx + step.from[0], sy + step.from[1]);
            if (step.gap) {
              // Halfway between where a still axolotl startles it and the
              // farthest a head-on big dart pounces, at this axolotl's size.
              const k = ax.baseScale / 0.5;
              const gap = (SHRIMP.closeRadius * Math.sqrt(k) + SNEAK.pounceReach * k * SNEAK.pounceHeadOnReach) / 2;
              ax.sprite.x += shrimp.pos.x - gap - ax.mouth().x;
            }
          };
          for (let t = 0; t < 1.2; t += dt) {
            holdAt();
            ax.vel.set(0, 0);
            ax.facing = 1;
            ax.idleTime = 0;
            shrimp.dir = -1;
            yield;
          }
          const at = { x: shrimp.pos.x, y: shrimp.pos.y };
          const m = ax.mouth();
          const off = Math.round(angleOffFace(shrimp, m));
          const gap = Math.round(Phaser.Math.Distance.Between(m.x, m.y, shrimp.pos.x, shrimp.pos.y));
          yield* tap(at.x, at.y);
          if (step.taps === 2) {
            yield* wait(0.1);
            yield* tap(at.x, at.y);
          }
          for (let t = 0; t < 1.2 && shrimp.alive; t += dt) yield;
          const how = shrimp.alive ? (shrimp.dartLeft > 0 || shrimp.rest > 0 ? 'missed, it darted away' : 'missed') : 'caught!';
          step.tries = (step.tries || 0) + 1;
          if (!shrimp.alive) step.caught = (step.caught || 0) + 1;
          label.setText(`${i + 1}/3 ${step.name}: ${how}\n(${off} degrees off its face, ${gap} px away; caught ${step.caught || 0} of ${step.tries} so far)`);
          yield* wait(3.5);
        }
      }
    }
    const run = script();
    const onUpdate = (time, delta) => {
      if (!ax.sprite.active) return;
      dt = delta / 1000;
      run.next();
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => this.events.off('update', onUpdate));
  }

  // ?show=controls: each one-finger move in turn, done by a pretend finger that
  // goes through the same press, move and let-go code as a real finger:
  // (1) hold far ahead: it swims after the finger; (2) hold close, inside the
  // ring: it sneaks; (3) a quick tap: a small dart; (4) a flick: a big dart;
  // (5) a double tap: a big dart too (not two small darts). A label says what
  // the game saw and how far each dart went. Then it starts over. Nothing is saved.
  controlsPreview() {
    const ax = this.axolotl;
    const cam = this.cameras.main;
    const label = this.previewLabel();
    const hand = this.add.image(0, 0, ART.hintGuide).setOrigin(0.5, 0.08).setDepth(96).setAlpha(0);
    const finger = { id: 'pretend', x: 0, y: 0, prevPosition: { x: 0, y: 0 }, wasTouch: true };
    const screen = (wx, wy) => ({ x: wx - cam.worldView.x, y: wy - cam.worldView.y });
    let dt = 0;
    // The pretend finger, in level coordinates.
    const put = (wx, wy) => {
      const p = screen(wx, wy);
      finger.prevPosition = { x: finger.x, y: finger.y };
      finger.x = p.x;
      finger.y = p.y;
      hand.setPosition(wx, wy).setAlpha(1);
    };
    const down = (wx, wy) => { put(wx, wy); finger.prevPosition = { x: finger.x, y: finger.y }; hand.setScale(0.85); this.onPress(finger); };
    const move = (wx, wy) => { put(wx, wy); this.onMove(finger); };
    const up = () => { hand.setScale(1); this.onRelease(finger); };
    function* wait(sec) { for (let t = 0; t < sec; t += dt) yield; }
    const self = this;
    // How far a dart carries it: from where it starts until it's back to swimming.
    // spent0: what had been spent before the gesture (scene.energySpent).
    function* measure(what, x0, y0, spent0) {
      yield;
      const mode = ax.mode;
      for (let t = 0; t < 1.5 && (ax.mode === 'dash' || ax.mode === 'launch'); t += dt) yield;
      const d = Math.round(Phaser.Math.Distance.Between(x0, y0, ax.x, ax.y));
      const kind = mode === 'launch' ? 'big dart' : mode === 'dash' ? 'small dart' : 'no dart';
      const line = `${what}: ${kind}, about ${d} px, cost ${Math.round((self.energySpent || 0) - spent0)} energy`;
      results.push(line);
      label.setText(line);
    }
    let results = [];
    function* script() {
      for (;;) {
        results = [];
        // Set up in open water, heading right.
        self.setEnergy(60);
        self.setHealth(HEALTH.hearts * 4);
        ax.sprite.setPosition(1300, 560);
        ax.setMode('water');
        ax.vel.set(0, 0);
        self.lastTap = null;
        label.setText('The movement guide (shown once as a level starts, then fades)');
        self.showMoveGuide();
        yield* wait(6.9);

        // 1. Hold far ahead: it swims after the finger.
        label.setText('Hold and move: it swims after your finger');
        down(ax.x + 260, ax.y);
        for (let t = 0; t < 2.6; t += dt) {
          move(ax.x + 260, 560 + Math.sin(t * 2) * 60);
          yield;
        }
        // 2. Hold close, inside the ring: it sneaks.
        for (let t = 0; t < 3.2; t += dt) {
          move(ax.x + 55 * self.ringScale(), ax.y);
          label.setText(ax.sneaking ? 'Finger close (inside the ring): sneaking' : 'Finger close (inside the ring): slowing to sneak...');
          yield;
        }
        up();
        yield* wait(0.9);

        // 3. A quick tap just ahead: a small dart.
        label.setText('Quick tap just ahead: small dart');
        let at = { x: ax.x + 170, y: ax.y };
        let start = [ax.x, ax.y, self.energySpent || 0];
        down(at.x, at.y);
        yield* wait(0.08);
        up();
        yield* measure('Tap', ...start);
        yield* wait(1.4);
        hand.setAlpha(0);

        // 4. A flick: a big dart the way the finger flicked (up and to the right).
        label.setText('Quick flick: big dart');
        const f0 = { x: ax.x + 30, y: ax.y + 90 };
        start = [ax.x, ax.y, self.energySpent || 0];
        down(f0.x, f0.y);
        for (let t = 0; t < 0.12; t += dt) {
          const k = Math.min(1, t / 0.12);
          move(f0.x + 150 * k, f0.y - 80 * k);
          yield;
        }
        move(f0.x + 150, f0.y - 80);
        up();
        yield* measure('Flick', ...start);
        yield* wait(1.4);
        hand.setAlpha(0);

        // 5. A double tap: a big dart too, and only one dart.
        label.setText('Double tap: big dart');
        ax.vel.set(0, 0);
        yield* wait(0.5);
        at = { x: ax.x + 180, y: Math.max(LEVEL.waterY + 150, ax.y + 40) };
        const xStart = ax.x;
        const yStart = ax.y;
        const spent0 = self.energySpent || 0;
        down(at.x, at.y);
        yield* wait(0.07);
        up();
        yield* wait(0.12);
        put(at.x, at.y);
        down(at.x, at.y);
        yield* wait(0.07);
        up();
        const mode = ax.mode;
        for (let t = 0; t < 1.5 && (ax.mode === 'dash' || ax.mode === 'launch'); t += dt) yield;
        const dd = Math.round(Phaser.Math.Distance.Between(xStart, yStart, ax.x, ax.y));
        results.push(`Double tap: ${mode === 'launch' ? 'big dart' : mode} (no second small dart), about ${dd} px, cost ${Math.round((self.energySpent || 0) - spent0)} energy`);
        label.setText(results.join('\n'));
        yield* wait(4);
        hand.setAlpha(0);

        // 6. A double tap with too little energy: a wiggle, and the bar's flag shakes.
        self.setEnergy(6);
        label.setText('Double tap without enough energy: just a wiggle');
        yield* wait(0.6);
        at = { x: ax.x + 160, y: ax.y };
        down(at.x, at.y);
        yield* wait(0.07);
        up();
        yield* wait(0.12);
        down(at.x, at.y);
        yield* wait(0.07);
        up();
        yield* wait(2);
        hand.setAlpha(0);
      }
    }
    const run = script();
    const onUpdate = (time, delta) => {
      if (!ax.sprite.active) return;
      dt = delta / 1000;
      run.next();
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => this.events.off('update', onUpdate));
  }

  // ?show=sneak: every 1.1 seconds the axolotl eats a cherry shrimp. At 12 in a
  // row a shrimp is startled and the streak ends; then it goes on to 20, so every
  // bonus, milestone and unlock banner shows once. Nothing is saved.
  sneakPreview() {
    const ax = this.axolotl;
    const cx = 2200;
    ax.sprite.setPosition(cx, 520);
    ax.setMode('water');
    this.setEnergy(30);
    this.setHealth(HEALTH.hearts * 4 - 6); // (some hearts missing, to see them come back)
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(cx, 520);
    this.time.delayedCall(600, () => this.followAxolotl());
    const plan = [...Array(12).fill('eat'), 'startle', 'pause', ...Array(20).fill('eat')];
    let n = 0;
    this.time.addEvent({
      delay: 1100,
      repeat: plan.length - 1,
      callback: () => {
        const step = plan[n++];
        if (step === 'startle') {
          const m = ax.mouth();
          const item = this.foods.add('cherryShrimp', m.x + 160, m.y);
          if (item) {
            item.respawnIn = Infinity;
            sfx.shrimpFlick();
            this.effects.shrimpFlick(item.pos.x, item.pos.y, item.dir);
            this.onShrimpStartled(item);
            this.time.delayedCall(500, () => this.foods.eat(item, Infinity));
          }
        } else if (step === 'eat') {
          const m = ax.mouth();
          const item = this.foods.add('cherryShrimp', m.x, m.y);
          if (item) {
            this.onGoodFood(item);
            item.respawnIn = Infinity; // (the preview's extra shrimp don't come back)
          }
        }
      },
    });
  }

  // ?show=hearts: a practice tank with a snapping turtle. Every 1.6 seconds the
  // axolotl eats a bad food or the turtle bites it, a quarter heart each time,
  // until the hearts run out; then it hides on its own until they're full. Energy stays put
  // (bad foods and bites don't cost energy). Nothing is saved.
  heartsPreview() {
    const ax = this.axolotl;
    const cx = 1500;
    ax.sprite.setPosition(cx, 520);
    ax.setMode('water');
    this.setEnergy(50);
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(cx, 520);
    this.time.delayedCall(600, () => this.followAxolotl());
    const bad = ['hydra', 'spinyShrimp', 'trumpetSnail', 'bottleCap'];
    let n = 0;
    this.time.addEvent({
      delay: 1600,
      loop: true,
      callback: () => {
        if (this.knockedOut) return;
        // Hiding (after the hearts came back): come out to carry on.
        if (this.hideCover) {
          this.leaveCover(ax.x + 200, ax.y - 120);
          return;
        }
        n += 1;
        const turtle = this.turtles[0];
        if (n % 3 === 0 && turtle) {
          // The turtle turns up beside it and bites.
          turtle.look.container.setPosition(ax.x + 130, ax.y);
          turtle.facing = -1;
          this.onScare(turtle);
        } else {
          const m = ax.mouth();
          const type = bad[n % bad.length];
          const item = this.foods.add(type, m.x, m.y);
          if (item) {
            this.onBadFood(item);
            item.respawnIn = Infinity; // (the preview's extra bad foods don't come back)
          }
        }
      },
    });
  }

  onGoodFood(item) {
    const ax = this.axolotl;
    const mouth = ax.mouth();
    let gain = item.info.energy ?? ENERGY.goodFood;
    if (item.info.land || item.sprite.y < LEVEL.waterY) gain = ENERGY.landBug;
    if (item.info.gift) {
      gain = 0;
      if (!this.learnMode) this.foundGift(item);
    } else if (!this.learnMode) {
      this.foundFood(item);
    }
    // A quick chain of good food starts a feeding frenzy (gift bubbles don't
    // count). Food gives the usual energy and growth during one.
    let f = null;
    if (!item.info.gift && (!this.learnMode || this.frenzyPreviewOn)) {
      f = frenzyEat(this.frenzy, this.time.now / 1000);
      if (f.started) this.startFrenzy();
    }
    if (item.type === 'shiny') {
      gain = ENERGY.shinyFind;
      // Practice finds don't count.
      if (!this.learnMode) {
        this.save.shinyFinds += 1;
        this.updateShinyCount();
        writeSave(this.save);
      }
    }
    // The big gulp: the food is sucked into the wide-open mouth.
    const s = item.sprite;
    this.effects.suckIn(item.info.key, s.x, s.y, s.scaleX, mouth.x, mouth.y, ax.facing);
    this.foods.eat(item, this.foods.goodRespawnTime());
    this.setEnergy(this.energy + gain);
    ax.gulp();
    this.time.delayedCall(200, () => this.effects.sparkle(ax.mouth().x, ax.mouth().y));
    // The slurp-and-gulp, then a happy chime (or a frenzy chain sound; see below).
    sfx.gulp();
    if (item.info.dart || item.info.snail) sfx.crunch(); // (a cherry shrimp, or a bladder snail's thin shell)
    const sparkly = item.type === 'shiny' || item.info.gift || item.info.rare || Boolean(f && f.active);
    // A rare find gives back a whole heart.
    if (item.info.rare) this.heal(HEALTH.rareFind);
    // ...and a happy wiggle; a super rare one (under 1%) gets an extra special one.
    const rarity = catchRarity(item.type, item.info);
    if (rarity) this.happyWiggle(rarity);
    // A cherry shrimp of any color adds to the sneak streak.
    if (item.info.dart && (!this.learnMode || this.sneakPreviewOn)) this.sneakShrimp();
    // The chime after the gulp. While a frenzy chain builds (2 to 4 in a row),
    // a rising chain sound plays instead, a step higher each time, so the chime
    // and the chain don't climb on top of each other; the 5th food plays the
    // frenzy's payoff sound (startFrenzy). Outside a chain the chime stays on its
    // first note; during a frenzy it rings high and sparkly.
    const kind = sparkly ? 'shiny' : gain === ENERGY.landBug ? 'land' : 'water';
    if (!f) sfx.yum(kind);
    else if (f.started) { /* the payoff sound plays instead */ }
    else if (f.active) sfx.yum('shiny', 5);
    else if (f.chain >= 2) sfx.frenzyChain(f.chain, FRENZY.startAt);
    else sfx.yum(kind, 0);

    if (item.type !== 'shiny' && !item.info.gift && !this.learnMode) {
      this.goodEaten += 1;
      // (A bloodworm from a bundle counts 1/2 or 1/3: the whole bundle is one food.)
      this.growTick(item.growthShare ?? 1);
    }
  }

  // ---------- the feeding frenzy (design doc, section 16, "Feeding frenzy") ----------

  startFrenzy() {
    const ax = this.axolotl;
    sfx.frenzyStart();
    this.effects.sparkle(ax.x, ax.y);
    this.frenzyGlow.setVisible(true).setAlpha(0);
    // A big gold "Frenzy!" near the top, for a moment.
    const W = this.scale.width;
    const text = this.add.text(W / 2, 250, 'Frenzy!', {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '60px', color: '#ffd23f',
      stroke: '#7a3a10', strokeThickness: 8,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(890).setScale(0.3).setAlpha(0);
    this.tweens.add({
      targets: text, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut',
      onComplete: () => this.tweens.add({
        targets: text, y: 220, alpha: 0, delay: 700, duration: 400, ease: 'Sine.easeIn',
        onComplete: () => text.destroy(),
      }),
    });
  }

  // Every frame: the gold glow follows the axolotl and pulses quickly, with a
  // sparkle now and then; it flickers near the end, then the frenzy is over.
  updateFrenzy(time) {
    const now = time / 1000;
    const glow = this.frenzyGlow;
    if (!glow.visible) return;
    const ax = this.axolotl;
    if (!frenzyActive(this.frenzy, now)) {
      glow.setVisible(false);
      this.frenzyWash.setVisible(false);
      sfx.frenzyEnd();
      return;
    }
    const left = frenzyLeft(this.frenzy, now);
    const fading = left < FRENZY.fadeFor;
    const flicker = fading ? (Math.sin(time / 60) > 0 ? 1 : 0.35) : 1;
    glow.setPosition(ax.x, ax.y).setScale(ax.baseScale * FRENZY.glowSize + Math.sin(time / 120) * FRENZY.glowPulse)
      .setAlpha((0.95 + Math.sin(time / 150) * 0.05) * flicker)
      .setTint(hueColor((time / 1000) * FRENZY.glowHueSpeed, 0.55));
    this.drawFrenzyWash(time, flicker);
    if (time > this.frenzySparkleAt) {
      this.frenzySparkleAt = time + 350;
      this.effects.sparkle(ax.x + (Math.random() - 0.5) * 60, ax.y + (Math.random() - 0.5) * 40);
    }
  }

  // The rainbow over the axolotl during a frenzy (December 30, 2026; design
  // doc, section 16, "Feeding frenzy"): its own picture this frame, filled
  // with bright rainbow bands that slide diagonally across it in a rippling
  // wave, with quick bright shimmers running through, laid over the axolotl
  // see-through so its face and outline still show. Works with any look, tail
  // and size, since it's made from whatever picture the axolotl shows.
  drawFrenzyWash(time, strength) {
    const s = this.axolotl.sprite;
    const wash = this.frenzyWash;
    const img = s.texture && s.texture.getSourceImage ? s.texture.getSourceImage() : null;
    if (!img || !img.width || !s.visible) { wash.setVisible(false); return; }
    const w = img.width; const h = img.height;
    const key = `FrenzyWash_${w}x${h}`;
    if (!this.textures.exists(key)) this.textures.createCanvas(key, w, h);
    const tex = this.textures.get(key);
    const ctx = tex.getContext();
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    const t = time / 1000;
    const D = Math.hypot(w, h) / 2 + 8;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.5);
    const step = 5;
    for (let x = -D; x < D; x += step) {
      // a ripple bends the bands as they slide
      const ripple = Math.sin(x / 22 - t * 7) * 28;
      const hue = ((x * FRENZY.washBands + t * FRENZY.washSpeed + ripple) % 360 + 360) % 360;
      ctx.fillStyle = `hsl(${hue.toFixed(0)}, 100%, 58%)`;
      ctx.fillRect(x, -D, step + 0.8, 2 * D);
      // bright shimmers running through, faster than the bands
      const shine = Math.max(0, Math.sin(x / 15 - t * 11));
      if (shine > 0.6) {
        ctx.fillStyle = `rgba(255, 255, 255, ${((shine - 0.6) * 1.6).toFixed(2)})`;
        ctx.fillRect(x, -D, step + 0.8, 2 * D);
      }
    }
    ctx.restore();
    tex.refresh();
    const pulse = 1 + Math.sin(t * 9) * 0.12;
    wash.setTexture(key).setVisible(true)
      .setPosition(s.x, s.y).setOrigin(s.originX, s.originY)
      .setScale(s.scaleX, s.scaleY).setRotation(s.rotation).setFlipX(s.flipX)
      .setAlpha(Math.min(1, FRENZY.washAlpha * pulse) * strength);
  }

  // ---------- the happy wiggle (design doc, section 16, "Happy wiggle") ----------

  // A rare catch: the axolotl wiggles happily, with sparkles and a giggly
  // sound. kind 'superRare' (a food with under a 1% chance of turning up): a
  // bigger, longer wiggle with a twirl, rainbow sparkles in three puffs and
  // its own sound. The player keeps control the whole time.
  happyWiggle(kind) {
    const ax = this.axolotl;
    const superRare = kind === 'superRare';
    ax.happyWiggle(kind);
    sfx.happyWiggle(superRare);
    const puffs = superRare ? [0, 450, 900] : [0];
    puffs.forEach((ms) => this.time.delayedCall(WIGGLE.delay * 1000 + ms, () => {
      if (ax.sprite.active) this.effects.happySparkle(ax.x, ax.y, ax.halfWidth, superRare);
    }));
  }

  // ?show=wiggle: the axolotl swims slowly in open water and catches a rare food,
  // then a super rare one, every 2.5 seconds, going through every rare food;
  // after each round it grows a size (baby, juvenile, adult, then baby again).
  // A label at the top names each catch and how rare it is. Nothing is saved.
  wigglePreview() {
    const ax = this.axolotl;
    const cx = 2200;
    ax.sprite.setPosition(cx, 470);
    ax.setMode('water');
    this.setEnergy(this.maxEnergy);
    const label = this.add.text(this.scale.width / 2, 160, '', {
      fontFamily: 'sans-serif', fontSize: '30px', color: '#ffffff', stroke: '#22404f', strokeThickness: 6, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
    const order = ['goldenBloodworm', 'blueCherryShrimp', 'blackworm', 'blackRoseShrimp', 'daphnia',
      'yellowCherryShrimp', 'goldenBloodworm', 'snowballShrimp', 'blackworm', 'carbonRiliShrimp',
      'daphnia', 'greenCherryShrimp', 'goldenBloodworm', 'orangeCherryShrimp', 'blackworm', 'chocolateShrimp',
      'daphnia', 'redRiliShrimp'];
    const sizes = [0, 3, 6];        // growth steps: baby, juvenile, adult
    let i = 0;
    // It swims slowly back and forth, side on (the usual way it catches things).
    let dir = 1;
    const onUpdate = () => {
      if (!ax.sprite.active) return;
      if (ax.x > cx + 300) dir = -1;
      if (ax.x < cx - 300) dir = 1;
      ax.guide(ax.x + dir * 60, 470);
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => this.events.off('update', onUpdate));
    const next = () => {
      if (!ax.sprite.active) return;
      // A new size every 6 catches.
      if (i % 6 === 0) ax.setGrowth(sizes[Math.floor(i / 6) % sizes.length], true);
      const type = order[i % order.length];
      i += 1;
      const m = ax.mouth();
      const item = this.foods.add(type, m.x, m.y);
      if (item) {
        const rarity = catchRarity(item.type, item.info);
        const entry = RARE_FOODS.find((e) => e.id === type);
        const name = entry ? entry.name : type;
        label.setText(rarity === 'superRare' ? `${name}\nSuper rare (under 1%): extra special wiggle` : `${name}\nRare: happy wiggle`);
        if (entry) foundBanner(this, entry.picture, rarity === 'superRare' ? 'Super rare!' : 'Rare find!');
        this.onGoodFood(item);
        item.respawnIn = Infinity; // (the preview's foods don't come back)
      }
      this.time.delayedCall(2500, next);
    };
    this.time.delayedCall(800, next);
  }

  // ---------- collecting (design doc, section 16, "Coming back") ----------

  // A good or rare food: into the food book. A banner the first time.
  foundFood(item) {
    const first = recordEaten(this.save, item.type);
    if (item.info.rare) {
      // (A rare shrimp color doesn't reset the clock toward a rare food.)
      if (!item.info.rareShrimp) rareEaten(this.save);
      const entry = RARE_FOODS.find((e) => e.id === item.type);
      foundBanner(this, entry.picture, catchRarity(item.type, item.info) === 'superRare' ? 'Super rare!' : 'Rare find!');
    } else if (first) {
      const entry = [...GOOD_FOODS, ...RARE_FOODS].find((e) => e.id === item.type);
      if (entry) foundBanner(this, entry.picture, 'New!');
    }
    this.earnMorphs();
    writeSave(this.save);
  }

  // A gift bubble: a decoration for the home tank.
  foundGift(item) {
    const id = item.decorId;
    if (!id || !awardDecor(this.save, id)) return;
    const decor = DECORATIONS.find((d) => d.id === id);
    foundBanner(this, decor.picture, 'For your tank!');
    writeSave(this.save);
  }

  // Rare morphs earned along the way wait for a pop-up after the level.
  earnMorphs() {
    for (const id of checkMorphs(this.save)) this.save.announce.push({ kind: 'morph', id });
  }

  // Bad foods go in the book's "don't eat" page once the axolotl gets close.
  checkSeen(dt) {
    this.seenTimer -= dt;
    if (this.seenTimer > 0) return;
    this.seenTimer = 0.3;
    const ax = this.axolotl;
    for (const item of this.foods.items) {
      if (!item.alive || item.info.good || this.save.seen[item.type]) continue;
      const d = Phaser.Math.Distance.Between(ax.x, ax.y, item.sprite.x, item.sprite.y);
      if (d < RARE.seeBadFoodRadius && recordSeen(this.save, item.type)) {
        const entry = BAD_FOODS.find((e) => e.id === item.type);
        if (entry) foundBanner(this, entry.picture, "Don't eat!");
        writeSave(this.save);
      }
    }
  }

  onBadFood(item) {
    const ax = this.axolotl;
    const mouth = ax.mouth();
    frenzyBadFood(this.frenzy); // (a bad food starts the frenzy chain over)
    this.foods.eat(item, EAT.badRespawn);
    // A bad food costs a quarter heart (not energy).
    this.hurt(HEALTH.badFood);
    ax.showFace(ART.axolotlSour, 1.0);
    // Spit it out: the bad food flies back out of the mouth with a puff.
    this.effects.spitPuff(mouth.x, mouth.y, ax.facing);
    this.effects.burst(item.info.key, mouth.x, mouth.y, {
      x: mouth.x + ax.facing * 140,
      y: mouth.y - 50,
      angle: 360,
      alpha: 0,
      duration: 700,
    });
    // Each bad food's own little sound, then the "wah-wahh" and the "ptoo".
    if (item.info.dart) sfx.prickle();
    else if (item.type === 'hydra') sfx.sting();
    else if (item.type === 'bottleCap') sfx.clink();
    else if (item.type === 'trumpetSnail') sfx.shellKnock();
    sfx.sour();
    sfx.spit();
  }

  // Small growth steps tied to good food eaten (systems/growth.js). Saved right away.
  // A new size (juvenile, adult) gets a little celebration first.
  growTick(amount = 1) {
    const result = eatGood(this.save, amount);
    writeSave(this.save);
    if (!result.grew) return;
    this.maxEnergy = ENERGY.baseMax + this.save.growthStep * ENERGY.maxPerGrowth;
    this.meter.set(this.energy, this.maxEnergy);
    if (result.newStage) {
      this.growUp(result.newStage);
      return;
    }
    this.axolotl.setGrowth(this.save.growthStep, true);
    this.effects.growBurst(this.axolotl.x, this.axolotl.y);
  }

  // The celebration for a new size. The level stands still until it's over,
  // then the axolotl puffs up to its new size, with the new move unlocked.
  growUp(stage) {
    const ax = this.axolotl;
    this.ceremony = true;
    this.press = null;
    ax.stopGuiding();
    this.setSlowMo(1);
    showGrowUp(this, {
      stage,
      fromScale: ax.baseScale,
      toScale: scaleFor(this.save.growthStep) * GROWTH.playSize * (ax.levelSize ?? 1),
      onDone: () => {
        this.ceremony = false;
        ax.setGrowth(this.save.growthStep, true);
        this.effects.growBurst(ax.x, ax.y);
      },
    });
  }

  // ---------- the finale ----------

  // The pot plug is round: it blocks the axolotl until a strong big dart breaks it.
  checkObstacle() {
    if (this.obstacleBroken) return;
    const ax = this.axolotl;
    const o = LEVEL1.obstacle;
    const reach = o.radius + ax.halfWidth * 0.45;
    const dx = ax.x - o.x;
    const dy = ax.y - o.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= reach) return;

    if (ax.mode === 'launch' && ax.strong) {
      this.obstacleBroken = true;
      this.effects.breakApart(o.x, o.y, o.radius * 2);
      this.obstacle.destroy();
      this.obstacleReadyGlow.destroy();
      this.cameras.main.shake(300, 0.01);
      sfx.crash();
      return;
    }

    // Push it back out to the edge of the plug.
    const nx = dist > 0.1 ? dx / dist : -1;
    const ny = dist > 0.1 ? dy / dist : 0;
    ax.sprite.x = o.x + nx * reach;
    ax.sprite.y = o.y + ny * reach;
    if (ax.mode === 'launch' || ax.mode === 'dash') {
      // Not enough power: a soft bonk, and the flag on the meter wiggles.
      ax.bounceBack(nx, ny);
      this.meter.flashMarker();
      this.tweens.add({ targets: this.obstacle, x: o.x + 8, duration: 60, yoyo: true, repeat: 2 });
    } else {
      // Just swimming into it: stop the push inward.
      const inward = ax.vel.x * nx + ax.vel.y * ny;
      if (inward < 0) { ax.vel.x -= inward * nx; ax.vel.y -= inward * ny; }
    }
  }

  // ---------- threats ----------

  // Is the axolotl tucked inside a flower pot, or behind a hiding plant?
  // Turtles can't see it there.
  isHidden() {
    return this.inPot() || Boolean(this.hideCover);
  }

  inPot() {
    const ax = this.axolotl;
    if (ax.mode === 'land' || ax.mode === 'air' || ax.mode === 'flop') return false;
    return LEVEL1.hideSpots.some((pot) =>
      Phaser.Math.Distance.Between(ax.x, ax.y, pot.x, pot.y) < pot.r * 0.85);
  }

  // A turtle got almost touching: startle, then dash toward safe, open water.
  onScare(turtle) {
    const ax = this.axolotl;
    const dir = this.safeEscape(turtle);
    ax.scare(dir.x, dir.y);
    // After a bite the turtle just eases back for a moment, then can come again
    // (it used to race away for 4 seconds, which read as running away).
    turtle.backOff(ax, THREAT.biteBackOff, THREAT.patrolSpeed * 1.4);
    this.effects.startle(ax.x, ax.y - ax.bottom);
    sfx.startle();
    this.scares += 1;
    // A bite costs a quarter heart (not energy).
    this.hurt(HEALTH.bite);
  }

  // A big dart rammed a turtle anywhere but head-on (design doc,
  // section 9, "Snapping turtles"): it's knocked along and goes a shade darker;
  // the axolotl bounces back a little. The third hit sends it away for good.
  onDashHit(turtle) {
    const ax = this.axolotl;
    const at = { x: (ax.x + turtle.x) / 2, y: (ax.y + turtle.y) / 2 };
    const leaving = turtle.takeDashHit(ax);
    ax.vel.scale(-THREAT.dashHit.bounce);
    ax.setMode('water');
    this.effects.bump(at.x, at.y, leaving);
    this.cameras.main.shake(leaving ? 220 : 140, leaving ? 0.008 : 0.005);
    sfx.dashHit(turtle.hits);
    if (leaving) this.time.delayedCall(250, () => sfx.turtleLeave());
  }

  // Which way to escape: away from the turtle, but toward open water, so one scare
  // doesn't lead to another (away from the sand, the surface, the dock, bad foods,
  // the walls and any other turtle).
  safeEscape(turtle) {
    const ax = this.axolotl;
    const dir = new Phaser.Math.Vector2(ax.x - turtle.x, ax.y - turtle.y).normalize().scale(1.5);
    const away = (fromX, fromY, range, weight) => {
      const dx = ax.x - fromX;
      const dy = ax.y - fromY;
      const d = Math.hypot(dx, dy);
      if (d < range && d > 0.1) {
        const push = (1 - d / range) * weight;
        dir.x += (dx / d) * push;
        dir.y += (dy / d) * push;
      }
    };
    if (ax.y > this.floorAt(ax.x) - 140) dir.y -= 0.9;   // off the sand
    if (ax.y < LEVEL.waterY + 90) dir.y += 0.8;           // not out of the water
    if (ax.x < LEVEL.bankEndX + 260) dir.x += 0.9;        // away from the dock (land)
    if (ax.x < 300) dir.x += 0.8;                         // away from the walls
    if (ax.x > LEVEL.width - 300) dir.x -= 0.8;
    for (const item of this.foods.items) {
      if (item.alive && !item.info.good) away(item.sprite.x, item.sprite.y, 260, 1.2);
    }
    for (const other of this.turtles) {
      if (other !== turtle) away(other.x, other.y, 500, 1.2);
    }
    if (!this.obstacleBroken) away(LEVEL1.obstacle.x, LEVEL1.obstacle.y, LEVEL1.obstacle.radius + 200, 1);
    if (dir.length() < 0.1) dir.set(ax.facing, -0.3);
    return dir.normalize();
  }

  checkFinish() {
    const ax = this.axolotl;
    const f = LEVEL1.finish;
    if (!this.obstacleBroken || this.finished || this.learnMode) return;
    if (Phaser.Math.Distance.Between(ax.x, ax.y, f.x, f.y) > f.radius) return;

    this.finished = true;
    frenzyStop(this.frenzy);
    this.frenzyGlow.setVisible(false);
    this.frenzyWash.setVisible(false);
    this.press = null;
    ax.stopGuiding();
    ax.setMode('flop'); // let the tween below move it
    this.tweens.add({ targets: ax.sprite, x: f.x, y: f.y + 10, scale: ax.baseScale * 0.7, duration: 700, ease: 'Sine.easeInOut' });
    this.effects.growBurst(f.x, f.y);
    sfx.win();

    // Save: level done, best time, growth.
    const seconds = Math.round(this.elapsed);
    const id = this.levelId;
    if (!this.save.levelsDone.includes(id)) this.save.levelsDone.push(id);
    const best = this.save.bestTimes[id];
    if (!best || seconds < best) this.save.bestTimes[id] = seconds;
    // A new fact card each time, and any rare morph this earned (shown on the next screen).
    const fact = unlockNextFact(this.save);
    if (fact) this.save.announce.push({ kind: 'fact', id: fact });
    this.earnMorphs();
    writeSave(this.save);

    this.time.delayedCall(1200, () => {
      this.scene.launch('CompleteScene', { seconds, best: this.save.bestTimes[id], level: id });
      this.scene.pause();
    });
  }

  // ---------- every frame ----------

  update(time, delta) {
    const realDt = Math.min(delta, 50) / 1000; // cap, so a slow frame doesn't teleport anything
    const dt = realDt * this.slowMo;
    const ax = this.axolotl;
    const cam = this.cameras.main;
    // The camera catches up the same amount each second at any frame rate.
    const frames = realDt * 60;
    cam.setLerp(1 - Math.pow(1 - 0.08, frames), 1 - Math.pow(1 - 0.06, frames));

    // Growing up: everything stands still while the celebration shows.
    if (this.ceremony) return;

    if (!this.finished) this.elapsed += realDt;
    if (!this.learnMode && !this.finished) {
      addPlayTime(this.save, realDt);
      this.checkSeen(realDt);
    }

    // Learn to play: the hand moves the axolotl (before it moves this frame).
    if (this.coach) this.coach.update(realDt);

    // Guiding: aim at the finger (just ahead of it on touch), every frame,
    // so holding still at the screen edge keeps it swimming as the camera moves.
    const press = this.press;
    if (press && !press.hiding && !this.finished) {
      const p = this.worldPoint(press.pointer);
      if (press.pointer.wasTouch) {
        p.x += this.leadDir.x * MOVE.touchLead;
        p.y += this.leadDir.y * MOVE.touchLead;
      }
      ax.guide(p.x, p.y);
      this.guideTime += realDt;
    }


    // ?show=helmet: the preview moves the axolotl.
    if (this.preview) this.updatePreview(realDt);

    // Out of hearts: it moves on its own (the player has no control).
    this.updateRecovery(dt);

    // The finger close to the axolotl: it creeps (design doc, section 2, "Sneak").
    this.updateCreep();
    if (this.levelGrowDue) this.levelGrow();
    ax.update(dt, time);
    if (this.gfpGlow) {
      this.gfpGlow.setPosition(ax.x, ax.y).setScale(ax.baseScale * 1.4).setAlpha(0.45 + Math.sin(time / 400) * 0.1);
    }
    this.updateFrenzy(time);
    const sucking = this.foods.update(dt, time, ax);
    this.bubbleTrap.update(dt, this.foods);

    // The pirate chest, its bubbles and the bubble helmet; the shore's crabs and
    // drying out (design doc, section 9, "The shore and the bubble helmet").
    this.updateShore(dt, time);

    // Hiding plants sway; a hiding axolotl moves along with its cover.
    this.plants.update(dt, time);
    if (this.hideCover) {
      if (ax.mode === 'hide') ax.updateCover();
      else { this.hideCover.setInFront(false); this.hideCover = null; } // (something moved it out)
    }

    // Turtles: they warn, chase, and give a scare if they get almost touching.
    const wasHidden = this.hidden;
    this.hidden = this.isHidden();
    if (this.hidden !== wasHidden) {
      if (this.hidden) sfx.hideIn();
      else sfx.hideOut();
      music.muffle('hide', this.hidden);
    }
    ax.sprite.setAlpha(this.inPot() && !this.hideCover ? 0.75 : 1); // a little dimmer inside a pot
    for (const hatchling of this.hatchlings) hatchling.update(dt, time, this.hidden ? null : ax);
    // A big dart rams a turtle anywhere but its face: a hit (head-on is no hit).
    if (ax.mode === 'launch' && !this.hidden && !this.knockedOut) {
      for (const turtle of this.turtles) {
        const from = turtle.dashHitFrom(ax);
        if (from && from !== 'front') this.onDashHit(turtle);
      }
    }
    for (const turtle of this.turtles) {
      const scared = turtle.update(dt, time, ax, this.hidden || this.intro || this.finished || this.knockedOut);
      if (scared) this.onScare(turtle);
      // Hiding in a plant: turtles nearby lose track of it and swim out of the area.
      if (this.hideCover && turtle.state !== 'backoff' &&
          Phaser.Math.Distance.Between(turtle.x, turtle.y, ax.x, ax.y) < PLANT.predatorRadius) {
        turtle.leave(ax, PLANT.predatorLeave, PLANT.predatorLeaveSpeed);
      }
    }

    // A turtle hit three times has swum away for good (for the rest of this run).
    if (this.turtles.some((t) => t.gone)) {
      for (const t of this.turtles) if (t.gone) { t.look.destroy(); t.destroyMark(); }
      this.turtles = this.turtles.filter((t) => !t.gone);
    }

    // Pearl clams: they open, close, snap shut and give up pearls (objects/Clams.js).
    if (this.clams) {
      this.clams.update(dt, time, ax, !this.hidden && !this.knockedOut && !this.finished && !this.intro);
    }

    this.checkObstacle();
    this.checkFinish();

    // Sucking: the mouth opens wide while good food is being pulled in.
    if (sucking && (!ax.faceKey || ax.faceKey === ART.axolotlEat)) ax.showFace(ART.axolotlEat, 0.15);

    // Suction swirl at the mouth.
    const mouth = ax.mouth();
    this.suctionFx.setVisible(sucking).setPosition(mouth.x, mouth.y);
    this.suctionFx.rotation -= 6 * dt;

    this.drawAim(time);

    // The log jam glows once there's enough energy to break it.
    if (!this.obstacleBroken) {
      const ready = this.energy >= ENERGY.finaleNeeded;
      this.obstacleReadyGlow.setAlpha(ready ? 0.35 + Math.sin(time / 250) * 0.2 : 0);
    }

    // Ripple the water surface.
    this.surface.tilePositionX += 20 * dt;

    // Point at the finish while it's off the right side of the screen,
    // level with it (but kept on screen).
    const view = cam.worldView;
    const f = LEVEL1.finish;
    const showArrow = !this.intro && !this.learnMode && f.x > view.right + 40;
    this.finishArrow.setVisible(showArrow);
    if (showArrow) {
      this.arrowNudge += realDt;
      const y = Phaser.Math.Clamp(f.y - view.y, 90, this.scale.height - 60);
      this.finishArrow.setPosition(this.scale.width - 44 + Math.sin(this.arrowNudge * 6) * 8, y);
    }
    this.finishArrow.setTint(this.energy >= ENERGY.finaleNeeded ? 0xffffff : 0xbbbbbb);
  }

  drawAim(time = this.time.now) {
    this.updateMoveGuide(this.game.loop.delta / 1000);
    this.drawRings(time);
    this.drawSpots(time);
  }
}
