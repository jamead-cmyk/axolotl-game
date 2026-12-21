// Clams.js: the pearl clams in a level, and the pearl count at the top of the
// screen (design doc, section 16, "Pearl clams"). How each clam opens, closes,
// snaps shut and gives up its pearl is in clamBrain.js; what pearls are worth
// and what they earn is in systems/pearls.js.
//
//   - Each level hides its own kind of shiny thing (levels.js, treasure). In the
//     aquarium they're pearls, one in each pearl clam (the level file lists the
//     clams and which pearl each one holds).
//   - Now and then (CLAM.blackChance) a rare black-pearl clam turns up too: dark,
//     with purple lips, and it twinkles so it can be spotted.
//   - Sneak up slowly from behind while a clam is open all the way to take its
//     pearl: half a heart back and a little energy (a black pearl: a whole heart).
//   - Top middle of the screen: one ring for each of the level's pearls, filled
//     once found (in any run), and the black pearl count once there's one.
//
// Preview mode (?show=clams): nothing is saved; a scratch save is used instead.

import Phaser from 'phaser';
import { CLAM } from '../config.js';
import { drawingKey, fitImage } from '../art/drawings.js';
import { newClam, updateClam, pearlAt, pearlShowing, CLAM_FRAME } from './clamBrain.js';
import { treasureOf, treasureSlots, takeTreasure, takeBlackPearl } from '../systems/pearls.js';
import { DECORATIONS } from '../content/collection.js';
import { writeSave } from '../systems/save.js';
import { sfx } from '../systems/sounds.js';
import { foundBanner } from '../ui/newThing.js';
import { onResize } from '../ui/layout.js';
import { catchRarity } from '../systems/rarity.js';

const DEPTH = 13;          // behind the plants (14), foods (15) and the axolotl
const HUD_Y = 38;          // the pearl count's height on screen
const SLOT_GAP = 46;       // space between the pearl rings
const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';

export default class Clams {
  // scene: PlayScene. opts: { levelId, clams: [{ x, dir, slot }], blackSpots: [{ x, dir }],
  //   black: whether a black-pearl clam turns up this run, preview: nothing is saved }
  constructor(scene, opts) {
    this.scene = scene;
    this.levelId = opts.levelId;
    this.preview = Boolean(opts.preview);
    this.treasure = treasureOf(this.levelId);
    this.save = this.preview ? { treasures: {}, blackPearls: 0, decor: [] } : scene.save;
    this.list = [];
    for (const cfg of opts.clams || []) this.add(cfg);
    this.blackHere = false;
    if (opts.black && opts.blackSpots && opts.blackSpots.length) {
      const spot = Phaser.Utils.Array.GetRandom(opts.blackSpots);
      this.add({ ...spot, black: true });
      this.blackHere = true;
    }
    this.twinkleAt = 0;
    this.buildHud();
  }

  // ---------- the clams ----------

  add(cfg) {
    const scene = this.scene;
    const y = cfg.y ?? scene.floorAt(cfg.x) + 4; // (sunk a little into the sand)
    const c = newClam({ ...cfg, y });
    const pre = c.black ? 'Clam_Black' : 'Clam';
    const F = CLAM_FRAME;
    const bottom = scene.add.image(0, 0, drawingKey(scene, `${pre}_Bottom`)).setOrigin(0.5, F.baseY / F.height);
    const pearl = scene.add.image(F.pearl.x - F.width / 2, F.pearl.y - F.baseY,
      drawingKey(scene, c.black ? 'Find_BlackPearl' : 'Find_Pearl'));
    fitImage(pearl, 30, 30);
    const top = scene.add.image(F.hinge.x - F.width / 2, F.hinge.y - F.baseY, drawingKey(scene, `${pre}_Top`))
      .setOrigin(F.hinge.x / F.width, F.hinge.y / F.height);
    // Drawings are made at 200 x 140; any size swapped in is fitted to that box.
    fitImage(bottom, F.width, F.height);
    fitImage(top, F.width, F.height);
    c.sprite = scene.add.container(c.x, c.y, [bottom, pearl, top]).setDepth(DEPTH)
      .setScale(c.dir * CLAM.scale, CLAM.scale);
    c.top = top;
    c.pearlImg = pearl;
    c.flinchLeft = 0;
    this.list.push(c);
    return c;
  }

  // Is this clam on screen (so its sounds play)?
  onScreen(c) {
    const view = this.scene.cameras.main.worldView;
    return c.x > view.x - 80 && c.x < view.right + 80 && c.y > view.y - 40 && c.y < view.bottom + 120;
  }

  // One frame. ax: the axolotl; active: false while it can't take part
  // (hiding, out of hearts, the intro, the level is over).
  update(dt, time, ax, active) {
    const mouth = ax.mouth();
    const reach = Math.sqrt(ax.baseScale / 0.5); // a bigger axolotl reaches a little farther
    const env = { mouth, axVel: ax.vel, reach, active };
    for (const c of this.list) {
      const event = updateClam(c, dt, env);
      if (event) this.onEvent(c, event);
      // The lid: its angle, plus a little shiver after a flinch.
      c.flinchLeft = Math.max(0, c.flinchLeft - dt);
      const shiver = c.flinchLeft > 0 ? Math.sin(time / 18) * 3 * (c.flinchLeft / 0.4) : 0;
      c.top.setAngle(-(c.angle + shiver));
      c.pearlImg.setVisible(c.hasPearl && c.full && c.state !== 'closed');
    }
    // A glint on each pearl that's showing, and a twinkle over a black-pearl clam now and then.
    if (time > this.twinkleAt) {
      this.twinkleAt = time + 900;
      for (const c of this.list) {
        const p = pearlAt(c);
        if (pearlShowing(c) || (c.black && c.hasPearl)) this.scene.effects.twinkle(p.x, p.y - (c.state === 'closed' ? 20 : 0));
      }
    }
  }

  onEvent(c, event) {
    const heard = this.onScreen(c);
    if (event === 'opened' && heard) sfx.clamOpen();
    else if (event === 'closed' && heard && !c.snapped) sfx.clamClose();
    else if (event === 'snap') {
      if (heard) sfx.clamSnap();
      const p = pearlAt(c);
      this.scene.effects.foodPop(p.x, p.y);
    } else if (event === 'flinch') {
      c.flinchLeft = 0.4;
      if (heard) sfx.clamFlinch();
    } else if (event === 'grab') this.grab(c);
  }

  // The pearl was taken.
  grab(c) {
    const scene = this.scene;
    const p = pearlAt(c);
    scene.effects.sparkle(p.x, p.y);
    if (c.black) {
      const r = takeBlackPearl(this.save);
      scene.heal(CLAM.blackHeal);
      scene.setEnergy(scene.energy + CLAM.blackEnergy);
      sfx.blackPearl();
      // A rare catch: a happy wiggle (systems/rarity.js sorts it by how often black-pearl clams turn up).
      const rarity = catchRarity('blackPearl', { rare: true, good: true });
      if (rarity && scene.happyWiggle) scene.happyWiggle(rarity);
      this.flyToHud(p, 'Find_BlackPearl', this.screenOf(this.blackIcon), () => this.updateHud(true));
      foundBanner(scene, 'Find_BlackPearl', r.count < CLAM.blackGoal ? `Black pearl! ${r.count} of ${CLAM.blackGoal}` : 'Black pearl!');
      if (r.unlock) this.unlockBanner(r.unlock);
    } else {
      const r = takeTreasure(this.save, this.levelId, c.slot);
      scene.heal(CLAM.pearlHeal);
      scene.setEnergy(scene.energy + CLAM.pearlEnergy);
      sfx.pearl();
      const ring = this.slots[c.slot] || this.slots[0];
      this.flyToHud(p, this.treasure.picture, ring ? this.screenOf(ring.ring) : null, () => this.updateHud(true));
      // (A pearl found in an earlier run is still worth its heart and energy, but no banner.)
      if (r.isNew) foundBanner(scene, this.treasure.picture, `Pearl ${r.count} of ${r.goal}!`);
      if (r.unlock) this.unlockBanner(r.unlock);
    }
    if (!this.preview) writeSave(this.save);
  }

  // A decoration earned for the home tank, after the pearl's own banner.
  unlockBanner(id) {
    const d = DECORATIONS.find((e) => e.id === id);
    if (d) this.scene.time.delayedCall(2600, () => foundBanner(this.scene, d.picture, 'For your tank!'));
  }

  // A pearl floats up from the clam to its place at the top of the screen.
  flyToHud(from, picture, target, done) {
    const scene = this.scene;
    const cam = scene.cameras.main;
    const x = (from.x - cam.worldView.x) * cam.zoom;
    const y = (from.y - cam.worldView.y) * cam.zoom;
    const img = scene.add.image(x, y, drawingKey(scene, picture)).setScrollFactor(0).setDepth(101);
    fitImage(img, 30, 30);
    const to = target || { x: scene.scale.width / 2, y: HUD_Y };
    scene.tweens.add({
      targets: img, x: to.x, y: to.y, scale: img.scale * 1.2, duration: 750, ease: 'Sine.easeInOut',
      onComplete: () => { img.destroy(); done(); },
    });
  }

  // ---------- the pearl count, top middle ----------

  buildHud() {
    const scene = this.scene;
    this.hud = scene.add.container(scene.scale.width / 2, HUD_Y).setScrollFactor(0).setDepth(100);
    this.slots = [];
    const goal = this.treasure ? this.treasure.goal : 0;
    const left = -((goal - 1) * SLOT_GAP) / 2;
    for (let i = 0; i < goal; i++) {
      const x = left + i * SLOT_GAP;
      const ring = scene.add.circle(x, 0, 18, 0x0b2a3a, 0.35).setStrokeStyle(3, 0xffffff, 0.85);
      const pic = scene.add.image(x, 0, drawingKey(scene, this.treasure.picture));
      fitImage(pic, 34, 34);
      this.hud.add([ring, pic]);
      this.slots.push({ ring, pic, x });
    }
    // The black pearl count, to the right of the rings.
    const bx = left + goal * SLOT_GAP + 14;
    this.blackIcon = scene.add.image(bx, 0, drawingKey(scene, 'Find_BlackPearl'));
    fitImage(this.blackIcon, 30, 30);
    this.blackText = scene.add.text(bx + 20, 0, '', {
      fontFamily: FONT, fontSize: '24px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 5,
    }).setOrigin(0, 0.5);
    this.hud.add([this.blackIcon, this.blackText]);
    this.updateHud(false);
    onResize(scene, (w) => this.hud.setX(w / 2));
  }

  updateHud(pop) {
    const found = this.treasure ? treasureSlots(this.save, this.levelId) : [];
    this.slots.forEach((s, i) => s.pic.setVisible(Boolean(found[i])));
    const n = this.save.blackPearls || 0;
    const showBlack = n > 0 || this.blackHere;
    this.blackIcon.setVisible(showBlack);
    this.blackText.setVisible(showBlack).setText(n < CLAM.blackGoal ? `${n}/${CLAM.blackGoal}` : String(n));
    this.hud.setVisible(this.slots.length > 0 || showBlack);
    if (pop) {
      this.scene.tweens.add({ targets: this.hud, scale: 1.15, duration: 140, yoyo: true, ease: 'Sine.easeOut' });
    }
  }

  // Where a HUD part is on screen (the HUD sits in a container).
  screenOf(part) {
    return { x: this.hud.x + part.x, y: this.hud.y + part.y };
  }
}
