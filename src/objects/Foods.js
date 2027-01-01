// Foods.js: good foods, bad foods and things to find on land.
//
// Good and bad foods look different in color, shape AND movement,
// so colorblind kids can tell them apart:
//   bloodworm (good)  thin red wiggly line, drifts in little loops; comes in
//                     bundles of 2 or 3 (WORM.bundle)
//   earthworm (good)  long, chunky, pink-brown; sinks slowly and wriggles on the
//                     sand (in the water) or creeps about (on the dock)
//   shrimp    (good)  pale, curled, darts in short bursts (not in level 1)
//   cherry shrimp (good) bright red, smooth, long feelers; walks on the sand or
//                     hovers, and shoots backward if you come at it head-on
//                     (sneak up from behind). See shrimpBrain.js.
//   blue / yellow / green cherry shrimp (good, rare): the same shrimp in a rare
//                     color. Each cherry shrimp that appears has a small chance
//                     (SHRIMP.rareColorChance per color) of being one, and a
//                     smaller one (SHRIMP.veryRareColorChance) of being a very
//                     rare morph: orange sakura, black rose, chocolate,
//                     snowball, red rili or carbon rili; they
//                     twinkle now and then and go on the food book's rare page
//   spiny shrimp  (bad)  LIGHT gray with a dark outline, dark stripes and spines;
//                     darts away head-on just like the cherry shrimp
//   hydra     (bad)   green stalk standing on the sand, bumpy stinging arms that
//                     sway; it never swims (design doc, section 4)
//   bottleCap (bad, rare) red plastic cap that tumbles down from the top, lies on
//                     the sand a few seconds, then is gone for a long while
//   bladderSnail (good) SMALL snail with a round, LIGHT honey shell; crawls slowly
//                     on the sand (thin shell: safe to eat)
//   trumpetSnail (bad) BIG snail with a long, DARK, pointy shell and a near-black
//                     outline; crawls even more slowly (hard shell: don't eat)
//   cricket   (good)  a bug that hops about on land (not in level 1)
//   shiny             a shiny marble on land (found once)
//   goldenBloodworm, blackworm, daphnia (good, rare): turn up now and then
//                     (design doc, section 16); found once per run, worth more energy
//   gift              a shiny bubble hiding a decoration for the home tank (once per run)
// The rare foods and the gift bubble are swap-in drawings (public/assets/drawings/).

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { LEVEL, EAT, ENERGY, SHRIMP, BAD, RARE, PLANT, WORM, SNAIL, SNEAK } from '../config.js';
import { DRAW, drawingKey, drawingSize } from '../art/drawings.js';
import { initShrimp, resetShrimp, updateShrimp, inFrontOfShrimp, angleOffFace, startDart } from './shrimpBrain.js';
import { powerGulpArea } from './hiding.js';
import { hydraFrameKey, HYDRA_SWAY, HYDRA_H } from '../art/drawBadFoods.js';
import { sfx } from '../systems/sounds.js';

const TYPES = {
  bloodworm: { key: ART.bloodworm, good: true, scale: WORM.bloodwormScale },
  earthworm: { key: ART.earthworm, good: true, scale: WORM.earthwormScale },
  shrimp: { key: ART.shrimp, good: true, scale: 0.9 },
  cricket: { key: ART.cricket, good: true, scale: 0.9, land: true },
  shiny: { key: ART.shiny, good: true, scale: 0.8, land: true, once: true },
  // onSand: placed on the sand, its middle this many pixels above it (before scaling).
  hydra: { key: ART.hydra, good: false, scale: 1, onSand: HYDRA_H / 2 - 3 },
  bottleCap: { key: ART.bottleCap, good: false, scale: 1.19 }, // 40% bigger than at first (0.85)
  // dart: shoots backward when approached head-on (flick: its tail-flick picture)
  cherryShrimp: { key: ART.cherryShrimp, flick: ART.cherryShrimpFlick, good: true, dart: true, scale: SHRIMP.scale, energy: ENERGY.cherryShrimp },
  spinyShrimp: { key: ART.spinyShrimp, flick: ART.spinyShrimpFlick, good: false, dart: true, scale: SHRIMP.spinyScale, stand: SHRIMP.standHeight * SHRIMP.spinyScale / SHRIMP.scale },
  // Rare cherry shrimp colors: swap-in drawings, one picture each (no "_Flick"
  // picture: the shrimp squeezes and tips for the flick instead).
  blueCherryShrimp: { key: 'Rare_CherryShrimp_Blue', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  yellowCherryShrimp: { key: 'Rare_CherryShrimp_Yellow', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  greenCherryShrimp: { key: 'Rare_CherryShrimp_Green', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  // Very rare cherry shrimp morphs (real color varieties keepers have bred), 1% each.
  orangeCherryShrimp: { key: 'Rare_CherryShrimp_Orange', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  blackRoseShrimp: { key: 'Rare_CherryShrimp_BlackRose', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  chocolateShrimp: { key: 'Rare_CherryShrimp_Chocolate', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  snowballShrimp: { key: 'Rare_CherryShrimp_Snowball', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  redRiliShrimp: { key: 'Rare_CherryShrimp_RedRili', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  carbonRiliShrimp: { key: 'Rare_CherryShrimp_CarbonRili', good: true, dart: true, rare: true, rareShrimp: true, energy: RARE.energy, size: 54 },
  // Snails (design doc, section 4, "Snails"): swap-in drawings that crawl on the
  // sand. snail: its crawling speed and how far it wanders.
  bladderSnail: { key: 'Food_Snail_Bladder', good: true, snail: { speed: SNAIL.goodSpeed, pace: SNAIL.goodPace }, size: SNAIL.goodSize },
  trumpetSnail: { key: 'Food_Bad_Snail_Trumpet', good: false, snail: { speed: SNAIL.badSpeed, pace: SNAIL.badPace }, size: SNAIL.badSize },
  // Rare finds and the gift bubble (design doc, section 16). size: the box (in pixels)
  // the drawing is fitted into, whatever size its file is.
  goldenBloodworm: { key: 'Rare_GoldenBloodworm', good: true, rare: true, once: true, energy: RARE.energy, size: 56 },
  blackworm: { key: 'Rare_Blackworm', good: true, rare: true, once: true, energy: RARE.energy, size: 60 },
  daphnia: { key: 'Rare_Daphnia', good: true, rare: true, once: true, energy: RARE.energy, size: 46 },
  gift: { key: DRAW.giftBubble, good: true, gift: true, once: true, energy: 0, size: 72 },
};

// Which color a cherry shrimp turns up in: usually red, now and then a rare one
// (blue, yellow, green), and once in a long while a very rare one.
export const SHRIMP_COLORS = [
  ['blueCherryShrimp', SHRIMP.rareColorChance],
  ['yellowCherryShrimp', SHRIMP.rareColorChance],
  ['greenCherryShrimp', SHRIMP.rareColorChance],
  ['orangeCherryShrimp', SHRIMP.veryRareColorChance],
  ['blackRoseShrimp', SHRIMP.veryRareColorChance],
  ['chocolateShrimp', SHRIMP.veryRareColorChance],
  ['snowballShrimp', SHRIMP.veryRareColorChance],
  ['redRiliShrimp', SHRIMP.veryRareColorChance],
  ['carbonRiliShrimp', SHRIMP.veryRareColorChance],
];
export function cherryShrimpColor(rand = Math.random) {
  let roll = rand();
  for (const [type, chance] of SHRIMP_COLORS) {
    if (roll < chance) return type;
    roll -= chance;
  }
  return 'cherryShrimp';
}

export default class Foods {
  constructor(scene, layout) {
    this.scene = scene;
    this.items = [];
    for (const spot of layout) {
      if (spot.type === 'bloodworm') this.addBundle(spot.x, spot.y);
      else this.add(spot.type, spot.x, spot.y);
    }
  }

  // A little bundle of 2 or 3 bloodworms that drift together.
  addBundle(x, y) {
    const n = Phaser.Math.Between(WORM.bundle[0], WORM.bundle[1]);
    const r = WORM.bundleSpread;
    const spots = n === 2 ? [[-0.6, -0.3], [0.6, 0.3]] : [[-0.8, -0.2], [0.7, -0.5], [0, 0.7]];
    const phase = Math.random() * 10;
    return spots.map(([dx, dy], i) => {
      const item = this.add('bloodworm', x + dx * r, y + dy * r);
      item.phase = phase + i * 0.5; // (drift together, wiggle a little apart)
      item.growthShare = 1 / n;     // the whole bundle counts as one food toward growing up
      return item;
    });
  }

  // A food type's settings; a swap-in drawing is fitted into its box, whatever size its file is.
  infoFor(type) {
    const info = TYPES[type];
    if (!info.size) return info;
    const key = drawingKey(this.scene, info.key);
    const tex = this.scene.textures.get(key).getSourceImage();
    const box = drawingSize(info.key);
    const fit = Math.min(info.size / Math.max(tex.width, 1), (info.size * box.height / box.width) / Math.max(tex.height, 1));
    return { ...info, key, scale: fit };
  }

  add(type, x, y) {
    // A cherry shrimp spot can hold a rare blue, yellow or green one (rolled
    // again each time it comes back). Learn to play leaves shrimp alone.
    const cherrySpot = type === 'cherryShrimp';
    if (cherrySpot) type = cherryShrimpColor();
    const info = this.infoFor(type);
    if (info.onSand) y = this.scene.floorAt(x) - info.onSand * info.scale;
    // On the shore (y: 'shore'): resting on the ground there.
    if (y === 'shore') y = this.scene.floorAt(x) - (type === 'shiny' ? 18 : 10);
    const sprite = this.scene.add.image(x, y, info.key).setScale(info.scale).setDepth(15);
    const item = {
      type,
      info,
      sprite,
      home: new Phaser.Math.Vector2(x, y),
      pos: new Phaser.Math.Vector2(x, y),   // where its own movement puts it
      pull: new Phaser.Math.Vector2(0, 0),  // extra nudge from suction
      alive: true,
      respawnIn: 0,
      phase: Math.random() * 10,
      dartTimer: Math.random() * 2,
      dartVel: new Phaser.Math.Vector2(0, 0),
      cherrySpot,
      twinkleIn: 0.5 + Math.random(),
    };
    if (info.dart) {
      initShrimp(item, this.scene.floorAt(x));
      sprite.setPosition(item.pos.x, item.pos.y);
    }
    if (info.snail) {
      item.crawlDir = Math.random() < 0.5 ? -1 : 1;
      item.turnIn = Phaser.Math.FloatBetween(...SNAIL.turnEvery);
      this.placeSnail(item, x);
      item.home.copy(item.pos);
      sprite.setPosition(item.pos.x, item.pos.y);
    }
    if (type === 'hydra') {
      // Each hydra sways on its own beat; the pictures it can use:
      item.frames = HYDRA_SWAY.map((_, i) => hydraFrameKey(info.key, i))
        .filter((key) => this.scene.textures.exists(key));
    }
    if (type === 'bottleCap') {
      // Rare: it first drifts down a while into the level, from the top.
      item.alive = false;
      sprite.setVisible(false);
      item.respawnIn = Phaser.Math.FloatBetween(...BAD.capFirstDelay);
      item.spotX = x; // it drifts down near here each time
    }
    this.items.push(item);
    return item;
  }

  // Remove a food for a while (it was eaten), then bring it back at home.
  eat(item, seconds) {
    item.alive = false;
    item.sprite.setVisible(false);
    item.pull.set(0, 0);
    item.captured = false;
    item.trapped = false;
    item.pouncedUntil = 0;
    item.respawnIn = item.info.once ? Infinity : seconds;
  }

  goodRespawnTime() {
    return Phaser.Math.FloatBetween(EAT.goodRespawnMin, EAT.goodRespawnMax);
  }

  // The pounce (design doc, section 2, "Sneak"): the prey (a good food that
  // darts away, like a cherry shrimp) the axolotl would pounce on for a quick
  // dart toward (x, y), or null. It has to be close to the mouth, and the dart
  // aimed right on it or roughly toward it. Which dart works depends on the side
  // the axolotl comes from (December 30, 2026): from in front of its face (within
  // SNEAK.pounceFront degrees) only a big dart pounces; from 90 degrees or more
  // off its face a small dart does too; in between a small dart only from very
  // close. big: is this a big dart (a flick or a double tap)?
  pounceTarget(axolotl, x, y, big = false) {
    const mouth = axolotl.mouth();
    const k = axolotl.baseScale / 0.5;
    const tapDir = Math.atan2(y - axolotl.y, x - axolotl.x);
    let best = null;
    let bestD = SNEAK.pounceReach * k;
    for (const item of this.items) {
      if (!item.alive || !item.info.dart || !item.info.good || item.captured || item.trapped) continue;
      // Already darting away: only a big dart right as it starts (a double tap's second tap).
      if (item.dartLeft > 0 && !(big && item.dartLeft > SHRIMP.dartTime - SNEAK.pounceStartled)) continue;
      const px = item.pos.x + item.pull.x;
      const py = item.pos.y + item.pull.y;
      const d = Phaser.Math.Distance.Between(mouth.x, mouth.y, px, py);
      if (d > bestD) continue;
      const off = angleOffFace(item, mouth);
      if (!big) {
        if (off < SNEAK.pounceFront) continue;
        if (off < SNEAK.pounceSide && d > SNEAK.pounceReach * k * SNEAK.pounceMidReach) continue;
      } else if (off < SNEAK.pounceFront && d > SNEAK.pounceReach * k * SNEAK.pounceHeadOnReach) continue;
      const onIt = Phaser.Math.Distance.Between(x, y, px, py) < SNEAK.pounceTapNear * k;
      const toward = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(py - axolotl.y, px - axolotl.x) - tapDir)) <
        (SNEAK.pounceAngle * Math.PI) / 180;
      if (!onIt && !toward) continue;
      best = item;
      bestD = d;
    }
    return best;
  }

  // A head-on big dart it got away from: it shoots off backward right now.
  escape(item, mouth) {
    if (item.dartLeft > 0) return;
    startDart(item, mouth);
    item.pull.set(0, 0);
    if (item.info.good && this.scene.onShrimpStartled) this.scene.onShrimpStartled(item);
    if (this.onScreen(item.pos.x, item.pos.y)) {
      sfx.shrimpFlick();
      this.scene.effects.shrimpFlick(item.pos.x, item.pos.y, item.dir);
    }
  }

  // Pounce on it: it freezes (can't dart) until it's caught or a moment passes.
  pounce(item) {
    item.pouncedUntil = (this.now || 0) + SNEAK.pounceTime;
    // (A big dart can catch one that just started to dart: it stops right there.)
    if (item.dartLeft > 0) {
      item.dartLeft = 0;
      item.dartVel.x = 0;
      item.dartVel.y = 0;
    }
  }

  update(dt, time, axolotl) {
    this.now = time / 1000;
    const mouth = axolotl.mouth();
    let sucking = false;
    // Suction and eating reach a bit further as the axolotl grows.
    const sizeBoost = axolotl.baseScale / 0.5;
    // During a feeding frenzy the gulp sucks good food in from 20% farther
    // (PlayScene.gulpBoost); food still has to touch the mouth to be eaten, so
    // bad food is no easier to swallow by accident.
    const suctionR = EAT.suctionRadius * sizeBoost * (this.scene.gulpBoost ? this.scene.gulpBoost() : 1);
    const mouthR = EAT.mouthRadius * sizeBoost;
    const canEat = axolotl.mode !== 'flop';
    // A power gulp (hiding in a plant, design doc section 9): it reaches 75% as
    // far as the axolotl's gulp does now (halved from 150%, December 21, 2026) (an adult's big gulp included)
    // and sucks in everything in range, good and bad, shrimp too: in a circle
    // around the mouth, or aimed in a cone about half its area (hiding.js).
    const powerR = axolotl.powerTime > 0 ? suctionR * (axolotl.gulpReach || 1) * PLANT.powerReach : 0;
    const powerArea = powerR > 0 ? powerGulpArea(mouth, powerR, axolotl.powerDir, PLANT.coneAngle, PLANT.coneSize) : null;
    // What the shrimp see: the mouth, and which way the axolotl is moving.
    const shrimpEnv = {
      mouth,
      axVel: axolotl.vel,
      reach: Math.sqrt(sizeBoost),
      sneaking: Boolean(axolotl.sneaking), // a sneaking axolotl gets closer before a shrimp notices it
      now: time / 1000,                    // (a pounced shrimp stays frozen until then)
      floorAt: (x) => this.scene.floorAt(x),
      waterY: LEVEL.waterY,
      minX: 40,
      maxX: LEVEL.width - 40,
    };

    for (const item of this.items) {
      if (!item.alive) {
        item.respawnIn -= dt;
        if (item.respawnIn <= 0) this.respawn(item);
        continue;
      }

      // Caught by a power gulp: it stops moving on its own and is pulled in.
      if (powerR > 0 && !item.captured && canEat) {
        if (powerArea.contains(item.pos.x + item.pull.x, item.pos.y + item.pull.y)) item.captured = true;
      }
      if (item.captured && !canEat) item.captured = false; // (flopping back to the water: let it go)
      // The pounce (PlayScene.pounce): once the dashing mouth gets close, it's caught.
      if (item.pouncedUntil && !item.captured && canEat && time / 1000 < item.pouncedUntil &&
          Phaser.Math.Distance.Between(mouth.x, mouth.y, item.pos.x + item.pull.x, item.pos.y + item.pull.y) < suctionR * SNEAK.pounceGrab) {
        item.captured = true;
      }

      if (item.captured || item.trapped) {
        // (Its own movement waits; a shrimp's dart stops. A food in a trap
        // bubble floats with it: BubbleTrap.js moves it.)
        item.dartLeft = 0;
      } else if (item.info.dart) this.moveShrimp(item, dt, time, shrimpEnv);
      else this.moveItem(item, dt, time);
      if (!item.alive) continue; // (a bottle cap can leave the sand this frame)

      // Suction: near misses on GOOD foods get pulled into the mouth.
      const fx = item.pos.x + item.pull.x;
      const fy = item.pos.y + item.pull.y;
      const dist = Phaser.Math.Distance.Between(mouth.x, mouth.y, fx, fy);
      if (item.captured) {
        const pullDir = new Phaser.Math.Vector2(mouth.x - fx, mouth.y - fy);
        const step = Math.min(dist, EAT.suctionPull * PLANT.powerPull * dt);
        if (dist > 0.1) {
          pullDir.scale(step / dist);
          item.pull.x += pullDir.x;
          item.pull.y += pullDir.y;
        }
        item.sprite.setPosition(item.pos.x + item.pull.x, item.pos.y + item.pull.y);
        sucking = true;
        const left = Phaser.Math.Distance.Between(mouth.x, mouth.y, item.sprite.x, item.sprite.y);
        if (canEat && left < mouthR) {
          if (item.info.good) this.scene.onGoodFood(item);
          else this.scene.onBadFood(item);
        }
        continue;
      }
      // (A shrimp mid-dart is too quick to be sucked in.)
      const darting = item.info.dart && item.dartLeft > 0;
      // A cherry shrimp facing the mouth (within SNEAK.pounceFront of its face)
      // can't be sucked in or bumped into and eaten (January 1, 2027): head-on it
      // takes a pounce (a big dart from close), a power gulp or a trap bubble.
      const pouncedNow = item.pouncedUntil && time / 1000 < item.pouncedUntil;
      const guarded = item.info.dart && item.info.good && !pouncedNow && angleOffFace(item, mouth) < SNEAK.pounceFront;
      // An adult's big gulp (systems/growth.js) reaches farther and pulls harder,
      // but not on shrimp: they're still caught by sneaking up from behind.
      // Sneaking up on a shrimp, the suction reaches it from farther and pulls
      // harder, so a catch from behind always works (design doc, section 2, "Sneak").
      const sneakShrimp = item.info.dart && axolotl.sneaking && !inFrontOfShrimp(item, mouth);
      const gulp = item.info.dart ? (sneakShrimp ? SNEAK.shrimpReach : 1) : axolotl.gulpReach || 1;
      const pull = item.info.dart ? (sneakShrimp ? SNEAK.shrimpPull : 1) : axolotl.gulpPull || 1;
      if (item.info.good && canEat && !darting && !guarded && dist < suctionR * gulp) {
        const pullDir = new Phaser.Math.Vector2(mouth.x - fx, mouth.y - fy).normalize();
        item.pull.x += pullDir.x * EAT.suctionPull * pull * dt;
        item.pull.y += pullDir.y * EAT.suctionPull * pull * dt;
        sucking = true;
      } else if (!item.trapped) {
        item.pull.scale(Math.exp(-3 * dt)); // drift back home (a food let out of a trap bubble eases back too)
      }

      item.sprite.setPosition(item.pos.x + item.pull.x, item.pos.y + item.pull.y);

      // Eaten on contact with the mouth. A cherry shrimp mid-dart can't be run
      // down and bumped into (January 1, 2027): a long big dart from far off
      // used to overtake one that fled a head-on approach. A pounce still stops it.
      const fleeing = darting && item.info.good && !pouncedNow;
      if (canEat && !guarded && !fleeing && dist < mouthR) {
        if (item.info.good) this.scene.onGoodFood(item);
        else this.scene.onBadFood(item);
      }
    }
    return sucking;
  }

  // The two shrimp: shrimpBrain.js moves them; this draws them.
  moveShrimp(item, dt, time, env) {
    const t = time / 1000 + item.phase;
    if (updateShrimp(item, dt, time / 1000, env)) {
      item.pull.set(0, 0);
      // A startled cherry shrimp ends the sneak streak (systems/sneak.js).
      if (item.info.good && this.scene.onShrimpStartled) this.scene.onShrimpStartled(item);
      if (this.onScreen(item.pos.x, item.pos.y)) {
        sfx.shrimpFlick();
        this.scene.effects.shrimpFlick(item.pos.x, item.pos.y, item.dir);
      }
    }
    const s = item.sprite;
    const base = item.info.scale;
    const flicking = item.dartLeft > SHRIMP.dartTime * 0.45;
    const key = flicking && item.info.flick ? item.info.flick : item.info.key;
    if (s.texture.key !== key) s.setTexture(key);
    // A shrimp with no flick picture squeezes and tips back for the flick instead.
    const squeeze = flicking && !item.info.flick ? 0.75 : 1;
    // A rare color twinkles now and then, so it's easy to spot.
    if (item.info.rareShrimp) {
      item.twinkleIn -= dt;
      if (item.twinkleIn <= 0) {
        item.twinkleIn = Phaser.Math.FloatBetween(...SHRIMP.rareTwinkleEvery);
        if (this.onScreen(item.pos.x, item.pos.y)) this.scene.effects.twinkle(item.pos.x, item.pos.y - 8);
      }
    }
    // Turning around squeezes it thin for a moment instead of snapping.
    const face = Math.sign(item.dirShown || item.dir) * Math.max(0.2, Math.abs(item.dirShown));
    // Little steps (on the sand) or a gentle paddle (hovering).
    const busy = item.dartLeft > 0 ? 0 : 1;
    const wobble = item.walker ? Math.sin(t * 14) * 0.03 : Math.sin(t * 3) * 0.05;
    s.rotation = item.tilt + wobble * busy + (squeeze < 1 ? -0.35 * Math.sign(face) : 0);
    s.setScale(base * face * squeeze * (1 + Math.sin(t * 9) * 0.03 * busy), base * (squeeze < 1 ? 1.1 : 1));
  }

  onScreen(x, y) {
    const view = this.scene.cameras.main.worldView;
    return view.contains(x, y);
  }

  // A snail sits on the sand at level x, leaning with the slope.
  placeSnail(item, x) {
    const floor = (fx) => this.scene.floorAt(fx);
    const slope = Math.atan2(floor(x + 12) - floor(x - 12), 24);
    const tilt = Phaser.Math.Clamp(slope, -SNAIL.maxTilt, SNAIL.maxTilt);
    const tex = item.sprite.frame;
    const half = (tex ? tex.realHeight : 40) * item.info.scale * 0.5 - 2;
    item.tilt = tilt;
    item.pos.set(x + Math.sin(tilt) * half, floor(x) - Math.cos(tilt) * half);
  }

  // Crawls slowly back and forth along the ground near its spot.
  moveSnail(item, dt, t) {
    const s = item.sprite;
    const { speed, pace } = item.info.snail;
    item.turnIn -= dt;
    if (item.turnIn <= 0) {
      item.turnIn = Phaser.Math.FloatBetween(...SNAIL.turnEvery);
      item.crawlDir *= -1;
    }
    const groundX = item.groundX ?? item.home.x;
    let x = groundX + item.crawlDir * speed * dt;
    if (Math.abs(x - item.home.x) > pace) item.crawlDir = Math.sign(item.home.x - x);
    x = Phaser.Math.Clamp(x, 40, LEVEL.width - 40);
    item.groundX = x;
    this.placeSnail(item, x);
    // A slow stretch and squeeze as it crawls; drawings face right.
    const stretch = 1 + Math.sin(t * 2.4) * 0.04;
    s.rotation = item.tilt;
    s.setScale(item.info.scale * item.crawlDir * stretch, item.info.scale * (2 - stretch));
  }

  moveItem(item, dt, time) {
    const t = time / 1000 + item.phase;
    const s = item.sprite;
    const base = item.info.scale;
    if (item.info.snail) {
      this.moveSnail(item, dt, t);
      return;
    }
    switch (item.type) {
      case 'bloodworm':
      case 'goldenBloodworm':
      case 'blackworm':
        // Drifts in a lazy loop around home and wiggles.
        item.pos.set(item.home.x + Math.sin(t * 0.6) * 30, item.home.y + Math.sin(t * 0.9) * 14);
        s.rotation = Math.sin(t * 6) * 0.35;
        s.setScale(base * (1 + Math.sin(t * 8) * 0.08), base);
        break;
      case 'earthworm':
        if (item.home.y < LEVEL.waterY) {
          // On the dock: creeps slowly back and forth.
          item.pos.set(item.home.x + Math.sin(t * 0.4) * 24, item.home.y);
          s.setFlipX(Math.cos(t * 0.4) < 0);
        } else {
          // In the water: sinks slowly, then rests on the sand.
          const rest = this.scene.floorAt(item.pos.x) - 12;
          if (item.pos.y < rest) {
            item.pos.y = Math.min(rest, item.pos.y + 14 * dt);
            item.pos.x = item.home.x + Math.sin(t * 0.7) * 10;
          }
        }
        // A slow, stretchy wriggle.
        s.rotation = Math.sin(t * 2.2) * 0.25;
        s.setScale(base * (1 + Math.sin(t * 3) * 0.12), base * (1 - Math.sin(t * 3) * 0.06));
        break;
      case 'shrimp':
        // Rests, then darts in a short burst to a nearby spot.
        item.dartTimer -= dt;
        if (item.dartTimer <= 0) {
          item.dartTimer = Phaser.Math.FloatBetween(1.2, 2.4);
          const tx = item.home.x + Phaser.Math.Between(-90, 90);
          const ty = Phaser.Math.Clamp(item.home.y + Phaser.Math.Between(-60, 60), LEVEL.waterY + 40, this.scene.floorAt(tx) - 30);
          item.dartVel.set((tx - item.pos.x) * 3, (ty - item.pos.y) * 3);
          s.setFlipX(tx > item.pos.x);
        }
        item.pos.x += item.dartVel.x * dt;
        item.pos.y += item.dartVel.y * dt;
        item.dartVel.scale(Math.exp(-4 * dt));
        break;
      case 'hydra': {
        // Stuck to the sand: it never moves, but its arms sway slowly.
        item.pos.copy(item.home);
        const n = item.frames.length;
        if (n > 1) {
          const sway = Math.sin(t * BAD.hydraSway * Math.PI * 2 * 0.5); // -1..1
          const key = item.frames[Math.round((sway + 1) / 2 * (n - 1))];
          if (s.texture.key !== key) s.setTexture(key);
        }
        s.rotation = Math.sin(t * 0.9) * 0.03;
        break;
      }
      case 'bottleCap': {
        // Tumbles slowly as it drifts down, lies on the sand a few seconds, then is gone.
        const rest = this.scene.floorAt(item.pos.x) - 14;
        if (item.pos.y < rest) {
          item.pos.y = Math.min(rest, item.pos.y + BAD.capSinkSpeed * dt);
          item.pos.x = item.home.x + Math.sin(t * 0.8) * 22;
          s.rotation += BAD.capTumble * Math.PI * 2 * dt * (0.6 + 0.4 * Math.sin(t * 1.7));
          item.restLeft = BAD.capRestTime;
        } else {
          // Settle flat on its side on the sand.
          s.rotation += (Phaser.Math.Angle.Wrap(0.25 - s.rotation)) * Math.min(1, 6 * dt);
          item.restLeft -= dt;
          if (item.restLeft <= 0) {
            this.eat(item, Phaser.Math.FloatBetween(...BAD.capRespawn));
            this.scene.effects.foodPop(item.pos.x, item.pos.y);
          }
        }
        break;
      }
      case 'cricket':
        // Hops along the land bank now and then.
        item.dartTimer -= dt;
        if (item.dartTimer <= 0) {
          item.dartTimer = Phaser.Math.FloatBetween(1.5, 3);
          const tx = Phaser.Math.Clamp(item.pos.x + Phaser.Math.Between(-80, 80), 40, LEVEL.bankEndX - 40);
          s.setFlipX(tx > item.pos.x);
          this.scene.tweens.add({ targets: item.pos, x: tx, duration: 400 });
          this.scene.tweens.add({ targets: item.pos, y: item.home.y - 40, duration: 200, yoyo: true, ease: 'Sine.easeOut' });
        }
        break;
      case 'daphnia':
        // Hops up in little jerks, then sinks slowly, like a real water flea.
        item.dartTimer -= dt;
        if (item.dartTimer <= 0) {
          item.dartTimer = Phaser.Math.FloatBetween(0.5, 0.9);
          item.dartVel.set(Phaser.Math.Between(-30, 30), -150);
        }
        item.dartVel.y += 260 * dt;
        item.dartVel.scale(Math.exp(-2.5 * dt));
        item.pos.x = Phaser.Math.Clamp(item.pos.x + item.dartVel.x * dt, item.home.x - 60, item.home.x + 60);
        item.pos.y = Phaser.Math.Clamp(item.pos.y + item.dartVel.y * dt, item.home.y - 70, item.home.y + 70);
        s.rotation = Math.sin(t * 2) * 0.1;
        break;
      case 'gift':
        // Bobs gently and twinkles.
        item.pos.set(item.home.x, item.home.y + Math.sin(t * 1.6) * 8);
        s.rotation = Math.sin(t * 0.8) * 0.08;
        s.setScale(base * (1 + Math.sin(t * 3) * 0.05));
        break;
      case 'shiny':
        item.pos.copy(item.home);
        s.rotation = Math.sin(t * 2) * 0.15;
        break;
    }
  }

  respawn(item) {
    item.alive = true;
    item.pull.set(0, 0);
    item.pos.copy(item.home);
    if (item.type === 'bottleCap') {
      // Drifts down again from the top of the water, somewhere near its spot.
      item.home.x = Phaser.Math.Clamp(item.spotX + Phaser.Math.Between(-120, 120), 400, LEVEL.width - 400);
      item.pos.set(item.home.x, LEVEL.waterY + 20);
      item.restLeft = BAD.capRestTime;
    }
    if (item.cherrySpot) {
      // Each time a cherry shrimp comes back, it might be a rare color (or red again).
      item.type = cherryShrimpColor();
      item.info = this.infoFor(item.type);
      item.sprite.setTexture(item.info.key).setScale(item.info.scale);
    }
    if (item.info.dart) resetShrimp(item, this.scene.floorAt(item.home.x));
    if (item.info.snail) item.groundX = item.home.x;
    item.sprite.setPosition(item.pos.x, item.pos.y).setVisible(true);
    this.scene.effects.foodPop(item.pos.x, item.pos.y);
  }
}
