// HomeTankScene.js: the home tank (design doc, section 16, "Coming back").
//
// The player's own axolotl lives here, a reason to open the game even without
// playing a level:
//   - It swims about on its own, and now and then rests on the sand facing you.
//   - Tap the water (or the worm button) to drop a treat; it swims over and gulps it.
//   - Decorations found in gift bubbles in the levels wait in the tray at the top.
//     Tap one to put it in the tank, drag it to move it, drag it back up to the
//     tray to take it out. Where they sit is saved.
//   - Each day one visitor comes by (the same one all day). Tap it to meet it;
//     it goes in the food book. No streaks: missing a day costs nothing.
//   - At night (by the device's clock) the tank gets dark, and a GFP axolotl glows.
//   - Treats are the foods found so far in the food book (worms, shrimp, snails,
//     even rare finds), a different one each drop; bloodworms before anything is found.
//   - Pearls (design doc, section 16, "Pearl clams"): next to the growth badge, each
//     level's pearls found so far and the black pearl count. Tap it for what they earn.
//     Clams earned with pearls wait in the tray like any decoration.
//   - Continue (a play button with the next level's number, bottom middle) goes
//     to the next level's start screen. Coming straight from a finished level
//     ({ fromLevel }), it bounces: finish a level, visit the tank, then go on.
//
// The tank's own pictures are swap-in drawings (public/assets/drawings/).

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { DRAW, addDrawing, addDrawingButton, drawingKey, drawingSize, fitImage } from '../art/drawings.js';
import { swimKey, restingKey } from '../art/drawAxolotl.js';
import { glows } from '../art/axolotlLook.js';
import { DECORATIONS, GOOD_FOODS, RARE_FOODS } from '../content/collection.js';
import { nextLevel } from '../levels/levels.js';
import { TANK } from '../config.js';
import { scaleFor, stageFor, stageProgress } from '../systems/growth.js';
import { visitorFor, meetVisitor, checkMorphs, dayKey } from '../systems/progress.js';
import { loadSave, writeSave, axolotlName } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { onResize } from '../ui/layout.js';
import { showNewThing, showNewThings, describeNew } from '../ui/newThing.js';
import { treasureRow } from '../ui/pearlRow.js';
import { allTreasures } from '../systems/pearls.js';

const TRAY_H = 112;       // the decoration tray along the top
const SAND_TOP = 610 / 720; // where the sand starts in the tank picture (share of its height)

export default class HomeTankScene extends Phaser.Scene {
  constructor() {
    super('HomeTankScene');
  }

  create(data = {}) {
    initSounds(this);
    music.play('menu');
    this.save = loadSave();
    this.fromLevel = data.fromLevel || null;
    const W = this.scale.width;
    const H = this.scale.height;

    // The tank picture covers the screen; the sand line follows it.
    const bg = this.add.image(W / 2, H / 2, drawingKey(this, DRAW.tankBackground));
    const cover = Math.max(W / bg.width, H / bg.height);
    bg.setScale(cover);
    this.sandY = H / 2 + (SAND_TOP - 0.5) * bg.height * cover + 8;
    this.waterTop = TRAY_H + 20;

    // Night: darker water, by the device's own clock.
    const hour = new Date().getHours();
    this.night = hour >= TANK.nightFrom || hour < TANK.nightTo;
    this.nightShade = this.add.rectangle(0, 0, W, H, 0x0b1a3a, this.night ? 0.45 : 0).setOrigin(0).setDepth(30);

    // Bubbles drifting up.
    for (let i = 0; i < 12; i++) {
      const x = Phaser.Math.Between(40, W - 40);
      const b = this.add.image(x, this.sandY, ART.bubble).setDepth(5).setAlpha(0.7)
        .setScale(Phaser.Math.FloatBetween(0.4, 1));
      this.tweens.add({ targets: b, y: this.waterTop, duration: Phaser.Math.Between(6000, 11000),
        delay: Phaser.Math.Between(0, 6000), repeat: -1 });
    }

    this.placed = [];
    this.buildTray();
    for (const spot of this.save.tank) this.placeDecor(spot.id, spot.fx * W, false);
    this.layoutTray();

    this.buildAxolotl();
    this.treats = [];
    this.buildVisitor();

    // Buttons: home (top left), treat and picture card (bottom right).
    const home = this.add.image(56, 56, ART.buttonHome).setScale(0.6).setDepth(60)
      .setInteractive({ useHandCursor: true });
    home.on('pointerdown', () => { sfx.tap(); this.scene.start('TitleScene'); });
    addDrawingButton(this, W - 80, H - 80, DRAW.buttonFeed, 0.8, () => this.dropTreat(Phaser.Math.Between(140, W - 140)))
      .setDepth(60);
    addDrawingButton(this, W - 190, H - 80, DRAW.buttonCard, 0.8, () => {
      sfx.tap();
      this.scene.start('CardScene', { back: 'HomeTankScene' });
    }).setDepth(60);
    addDrawingButton(this, W - 300, H - 80, DRAW.buttonFoodBook, 0.8, () => {
      sfx.page();
      this.scene.start('FoodBookScene', { back: 'HomeTankScene' });
    }).setDepth(60);
    this.buildGrowthBadge(H);
    this.buildPearls(H);
    this.buildContinue(W, H);

    // Tap open water: a treat drops there.
    this.input.on('pointerup', (pointer, over) => {
      if (over.length || this.dragging) return;
      if (pointer.y < TRAY_H || pointer.y > this.sandY) return;
      this.dropTreat(pointer.x, pointer.y);
    });

    // Dragging decorations.
    this.input.on('dragstart', (pointer, obj) => {
      this.dragging = true;
      obj.setDepth(50);
      sfx.pick(1);
    });
    this.input.on('drag', (pointer, obj, x, y) => obj.setPosition(x, y));
    this.input.on('dragend', (pointer, obj) => {
      this.time.delayedCall(0, () => { this.dragging = false; });
      this.dropDecor(obj);
    });

    onResize(this, () => { writeSave(this.save); this.scene.restart({ fromLevel: this.fromLevel }); });
  }

  // ---------- continue to the next level ----------

  // A play button with the next level's number on it, bottom middle.
  buildContinue(W, H) {
    const level = nextLevel(this.save);
    const x = W / 2;
    const y = H - 84;
    const button = this.add.image(x, y, ART.buttonPlay).setScale(0.72).setDepth(60)
      .setInteractive({ useHandCursor: true });
    const badge = this.add.circle(x + 44, y - 44, 22, 0xffffff).setStrokeStyle(4, 0xe0538a).setDepth(61);
    const num = this.add.text(x + 44, y - 44, String(level), {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '28px', color: '#e0538a',
    }).setOrigin(0.5).setDepth(62);
    // Coming straight from a level: it bounces, the next step after a visit.
    if (this.fromLevel) {
      this.tweens.add({ targets: button, scale: 0.8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    button.on('pointerdown', () => {
      sfx.start();
      writeSave(this.save);
      this.scene.start('LevelStartScene', { level });
    });
    this.continueParts = [button, badge, num];
  }

  // ---------- treats: the foods found so far ----------

  // The foods to drop: every good or rare food in the food book, in book order.
  treatFoods() {
    const found = [...GOOD_FOODS, ...RARE_FOODS].filter((f) => this.save.book[f.id] && f.id !== 'shiny');
    return found.length ? found : GOOD_FOODS.filter((f) => f.id === 'bloodworm');
  }

  // The next treat's picture: a different found food each drop, in turn.
  nextTreatPicture() {
    const foods = this.treatFoods();
    this.treatTurn = ((this.treatTurn ?? -1) + 1) % foods.length;
    return drawingKey(this, foods[this.treatTurn].picture);
  }

  // ---------- decorations ----------

  buildTray() {
    const W = this.scale.width;
    this.trayBg = this.add.graphics().setDepth(40);
    this.trayBg.fillStyle(0xffffff, 0.35).fillRoundedRect(120, 10, W - 240, TRAY_H - 20, 26);
    this.trayItems = [];
  }

  // The decorations found but not in the tank sit in the tray.
  layoutTray() {
    const W = this.scale.width;
    this.trayItems.forEach((o) => o.destroy());
    this.trayItems = [];
    const inTank = new Set(this.save.tank.map((t) => t.id));
    const waiting = DECORATIONS.filter((d) => this.save.decor.includes(d.id) && !inTank.has(d.id));
    // Nothing waiting: a faint gift bubble hints that the levels hide decorations.
    if (!waiting.length) {
      const hint = this.add.image(W / 2, TRAY_H / 2, drawingKey(this, DRAW.giftBubble)).setDepth(41).setAlpha(0.45);
      fitImage(hint, 70, 70);
      this.trayItems.push(hint);
    }
    const step = Math.min(110, (W - 280) / Math.max(1, waiting.length));
    waiting.forEach((d, i) => {
      const x = 160 + step * (i + 0.5);
      const img = this.add.image(x, TRAY_H / 2, drawingKey(this, d.picture)).setDepth(41);
      fitImage(img, step * 0.85, TRAY_H - 36).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: img, y: TRAY_H / 2 - 4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 120 });
      img.on('pointerup', () => {
        if (this.dragging) return;
        sfx.found();
        const spot = Phaser.Math.Between(180, W - 180);
        this.placeDecor(d.id, spot, true);
        this.saveTank();
        this.layoutTray();
      });
      this.trayItems.push(img);
    });
  }

  placeDecor(id, x, drop) {
    const d = DECORATIONS.find((e) => e.id === id);
    if (!d) return;
    const size = drawingSize(d.picture);
    const img = this.add.image(x, this.sandY, drawingKey(this, d.picture)).setOrigin(0.5, 0.92).setDepth(10);
    fitImage(img, size.width, size.height);
    img.setInteractive({ useHandCursor: true, draggable: true });
    img.decorId = id;
    if (drop) {
      img.y = this.waterTop;
      this.tweens.add({ targets: img, y: this.sandY, duration: 900, ease: 'Bounce.easeOut' });
    }
    this.placed.push(img);
  }

  dropDecor(img) {
    img.setDepth(10);
    if (img.y < TRAY_H + 30) {
      // Back into the tray.
      sfx.tap();
      this.placed = this.placed.filter((o) => o !== img);
      img.destroy();
      this.saveTank();
      this.layoutTray();
      return;
    }
    // Settle onto the sand.
    const W = this.scale.width;
    img.x = Phaser.Math.Clamp(img.x, 40, W - 40);
    this.tweens.add({ targets: img, y: this.sandY, duration: 500, ease: 'Bounce.easeOut' });
    this.saveTank();
  }

  saveTank() {
    const W = this.scale.width;
    this.save.tank = this.placed.map((o) => ({ id: o.decorId, fx: Phaser.Math.Clamp(o.x / W, 0, 1) }));
    writeSave(this.save);
  }

  // How big it has grown (design doc, section 16, "Visible growth"): its size's
  // badge at the bottom left, ringed by how far it is to the next size.
  // Tapping it opens the growth chart on the dress-up screen.
  buildGrowthBadge(H) {
    const x = 80;
    const y = H - 80;
    const progress = stageProgress(this.save);
    const ring = this.add.graphics().setDepth(60);
    ring.lineStyle(10, 0x0b2a3a, 0.35).strokeCircle(x, y, 58);
    ring.lineStyle(10, progress.done ? 0xffd23f : 0x7fe0a0, 1);
    ring.beginPath();
    ring.arc(x, y, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, progress.share), false);
    ring.strokePath();
    const badge = addDrawingButton(this, x, y, stageFor(this.save.growthStep).badge, 0.55, () => {
      sfx.tap();
      this.scene.start('CustomizeScene', { tab: 'growth', next: 'HomeTankScene' });
    }).setDepth(61);
    return badge;
  }

  // ---------- pearls (design doc, section 16, "Pearl clams") ----------

  // A little shelf next to the growth badge: each level's pearls (filled once
  // found) and the black pearl count. Tapping it says what they earn.
  buildPearls(H) {
    const levels = allTreasures(this.save);
    if (!levels.length) return;
    const x = 290;
    const rowH = 44;
    const rows = levels.map((l, i) => treasureRow(this, x, H - 80 - (levels.length - 1 - i) * rowH, this.save, l.id,
      { size: 16, black: i === levels.length - 1 })).filter(Boolean);
    const top = H - 80 - (levels.length - 1) * rowH - 28;
    const width = 250;
    const shelf = this.add.graphics().setDepth(59);
    shelf.fillStyle(0xffffff, 0.3).fillRoundedRect(x - width / 2, top, width, H - 80 + 28 - top, 22);
    rows.forEach((r) => r.setDepth(60));
    const hit = this.add.zone(x, (top + H - 52) / 2, width, H - 52 - top).setInteractive({ useHandCursor: true }).setDepth(61);
    hit.on('pointerup', () => {
      sfx.tap();
      if (this.pearlTip) this.pearlTip.destroy();
      const t = levels[0].treasure;
      const text = `Find all ${t.goal} ${t.names} in a level to get a clam for your tank.\nFind 3 black pearls for a rare black pearl clam.`;
      this.pearlTip = this.add.text(Math.max(20, x - width / 2), top - 12, text, {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '20px', color: '#0b2a3a',
        backgroundColor: '#fff8ea', padding: { x: 12, y: 8 }, wordWrap: { width: 420 },
      }).setOrigin(0, 1).setDepth(70);
      const tip = this.pearlTip;
      this.time.delayedCall(4000, () => { if (tip.active) tip.destroy(); });
    });
  }

  // ---------- the axolotl ----------

  buildAxolotl() {
    const W = this.scale.width;
    this.axScale = scaleFor(this.save.growthStep) * 1.5;
    this.glow = this.add.image(0, 0, ART.chargeGlow).setDepth(19).setTint(0x8dff6a)
      .setBlendMode(Phaser.BlendModes.ADD).setVisible(glows(this.save.look));
    this.ax = this.add.image(W / 2, (this.waterTop + this.sandY) / 2, ART.axolotlSwim).setDepth(20).setScale(this.axScale);
    this.axState = { mode: 'swim', target: new Phaser.Math.Vector2(W / 2, this.sandY - 120), timer: 4, phase: 0, facing: 1 };
    this.newWanderTarget();
  }

  newWanderTarget() {
    const W = this.scale.width;
    this.axState.target.set(Phaser.Math.Between(120, W - 120), Phaser.Math.Between(this.waterTop + 60, this.sandY - 50));
    this.axState.timer = Phaser.Math.FloatBetween(3, 6);
  }

  dropTreat(x, y = this.waterTop + 10) {
    if (this.treats.length >= TANK.maxTreats) return;
    sfx.tap();
    // One of the foods found so far, about the size of a worm.
    const treat = this.add.image(x, y, this.nextTreatPicture()).setDepth(18);
    fitImage(treat, 56, 40);
    this.treats.push(treat);
    if (this.axState.mode === 'rest') this.axState.mode = 'swim';
  }

  updateAxolotl(dt, time) {
    const s = this.axState;
    const ax = this.ax;
    // Treats sink to the sand and wiggle.
    for (const t of this.treats) {
      t.y = Math.min(this.sandY - 12, t.y + TANK.treatSink * dt);
      t.rotation = Math.sin(time / 160 + t.x) * 0.35;
    }
    const treat = this.treats.reduce((best, t) => (!best || Phaser.Math.Distance.Between(ax.x, ax.y, t.x, t.y)
      < Phaser.Math.Distance.Between(ax.x, ax.y, best.x, best.y) ? t : best), null);

    if (s.mode === 'rest' && !treat) {
      s.timer -= dt;
      ax.setTexture(restingKey(time, this));
      ax.setScale(this.axScale);
      if (s.timer <= 0) { this.tweens.killTweensOf(ax); s.mode = 'swim'; this.newWanderTarget(); }
    } else {
      if (s.mode === 'rest') this.tweens.killTweensOf(ax);
      s.mode = 'swim';
      const target = treat ? new Phaser.Math.Vector2(treat.x - s.facing * 75 * this.axScale, treat.y) : s.target;
      const dx = target.x - ax.x;
      const dy = target.y - ax.y;
      const dist = Math.hypot(dx, dy);
      const speed = TANK.swimSpeed * (treat ? 2.2 : 1);
      if (dist > 4) {
        const k = Math.min(1, (speed * dt) / dist);
        ax.x += dx * k;
        ax.y += dy * k;
      }
      if (Math.abs(dx) > 12) s.facing = dx > 0 ? 1 : -1;
      s.phase += dt * (1.2 + speed / 150);
      ax.setTexture(swimKey(s.phase, this));
      ax.setScale(this.axScale * s.facing, this.axScale);
      ax.rotation = Phaser.Math.Clamp(Math.atan2(dy, Math.abs(dx) + 1) * 0.4, -0.35, 0.35) * s.facing;
      if (treat) {
        // The mouth is at the front of the head.
        const mouthX = ax.x + s.facing * 75 * this.axScale;
        if (Phaser.Math.Distance.Between(mouthX, ax.y, treat.x, treat.y) < 40) this.eatTreat(treat);
      } else {
        s.timer -= dt;
        if (dist < 10 || s.timer <= 0) {
          // Sometimes settle on the sand to rest, facing you.
          if (Math.random() < 0.4) {
            s.mode = 'rest';
            s.timer = Phaser.Math.FloatBetween(3, 6);
            this.tweens.add({ targets: ax, y: this.sandY - 40 * this.axScale, rotation: 0, duration: 900, ease: 'Sine.easeInOut' });
            sfx.settle();
          } else {
            this.newWanderTarget();
          }
        }
      }
    }
    this.glow.setPosition(ax.x, ax.y).setScale(this.axScale * (this.night ? 1.5 : 1.1))
      .setAlpha((this.night ? 0.75 : 0.35) + Math.sin(time / 400) * 0.1);
  }

  eatTreat(treat) {
    this.treats = this.treats.filter((t) => t !== treat);
    this.tweens.add({
      targets: treat, x: this.ax.x + this.axState.facing * 75 * this.axScale, y: this.ax.y, scale: 0.1,
      duration: 160, onComplete: () => treat.destroy(),
    });
    sfx.gulp();
    sfx.yum('water');
  }

  // ---------- today's visitor ----------

  buildVisitor() {
    const W = this.scale.width;
    this.visitorInfo = visitorFor(dayKey());
    const v = this.visitorInfo;
    const size = drawingSize(v.picture);
    const y = v.crawls ? this.sandY - size.height * 0.35 : v.flies ? this.waterTop + 50 : Phaser.Math.Between(this.waterTop + 120, this.sandY - 120);
    this.visitor = this.add.image(W * 0.25, y, drawingKey(this, v.picture)).setDepth(15);
    fitImage(this.visitor, size.width, size.height).setInteractive({ useHandCursor: true });
    this.visitorBase = this.visitor.scale;
    this.visitorDir = 1;
    this.visitorSpeed = v.crawls ? 14 : 40;
    this.visitorY = y;
    // A gentle sparkle until it's been met today.
    this.visitorStar = this.add.image(this.visitor.x, y - 50, ART.eatSparkle).setDepth(16).setScale(1.6)
      .setVisible(!this.save.visitors[v.id]);
    this.tweens.add({ targets: this.visitorStar, angle: 360, duration: 2400, repeat: -1 });
    this.visitor.on('pointerup', () => this.meet());
  }

  updateVisitor(dt, time) {
    const W = this.scale.width;
    const v = this.visitor;
    v.x += this.visitorDir * this.visitorSpeed * dt;
    if (v.x > W - 100) this.visitorDir = -1;
    if (v.x < 100) this.visitorDir = 1;
    v.setScale(this.visitorBase * this.visitorDir, this.visitorBase);
    if (!this.visitorInfo.crawls) v.y = this.visitorY + Math.sin(time / 600) * 12;
    this.visitorStar.setPosition(v.x, v.y - 50);
  }

  meet() {
    const v = this.visitorInfo;
    const first = meetVisitor(this.save, v.id);
    this.visitorStar.setVisible(false);
    const earned = checkMorphs(this.save);
    writeSave(this.save);
    this.tweens.add({ targets: this.visitor, y: this.visitor.y - 30, duration: 200, yoyo: true });
    showNewThing(this, {
      picture: v.picture,
      title: first ? `A visitor for ${axolotlName(this.save)}: ${v.name}!` : `The ${v.name.toLowerCase()} came back to see ${axolotlName(this.save)}!`,
      text: v.fact,
    }, () => showNewThings(this, earned.map((id) => describeNew({ kind: 'morph', id }))));
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.updateAxolotl(dt, time);
    this.updateVisitor(dt, time);
  }
}
