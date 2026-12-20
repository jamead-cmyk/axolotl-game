// CustomizeScene.js: the customizing screen (design doc, section 7).
//
// Pictures only, no reading. On the left, a live preview of the axolotl
// (swimming above, resting below) that changes as you pick. On the right, a row
// of picture tabs and the choices for the chosen tab:
//   morph    real axolotl color morphs (sets body, gill and eye colors together),
//            plus a row of rare morphs to earn (design doc, section 16): piebald,
//            GFP and mosaic. Until earned, each shows its badge with a lock.
//   gills    three shapes, three sizes
//   pattern  none, freckles, spots, gold flecks
//   tail     three tail shapes
//   eyes     three shapes, three sizes
//   colors   body, gill and eye colors, each on its own
//   growth   the growth chart (design doc, section 16, "Visible growth"): the
//            axolotl as a baby, a juvenile and an adult, side by side at their
//            sizes, with the move each size unlocks and how far it is to the next
// At the bottom: a die (Surprise me), skip (start with the default look) or,
// when opened from the title screen's paintbrush, home (keep the old look),
// and the check mark (keep this look). The look saves in the browser and the
// game's axolotl is redrawn in it.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import {
  MORPHS, RARE_MORPHS, CHOICES, COLORS, DEFAULT_LOOK, normalizeLook, withMorph, randomLook,
} from '../art/axolotlLook.js';
import { DRAW, addDrawingButton, drawingKey, fitImage, shadowKey } from '../art/drawings.js';
import {
  STAGES, MOVES, LAST_STEP, scaleFor, stageIndex, stageProgress, foodsToReach,
} from '../systems/growth.js';
import { askName } from '../ui/nameInput.js';
import { makeLookTexture, makeAxolotlTextures, restingFrame, VIEWS } from '../art/drawAxolotl.js';
import { loadSave, writeSave, axolotlName } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { onResize } from '../ui/layout.js';

const TABS = [
  { id: 'morph', icon: ART.tabMorph },
  { id: 'gills', icon: ART.tabGills },
  { id: 'pattern', icon: ART.tabPattern },
  { id: 'tail', icon: ART.tabTail },
  { id: 'eyes', icon: ART.tabEyes },
  { id: 'colors', icon: ART.tabColors },
  { id: 'growth', drawing: DRAW.growthTab },
];

let textureCount = 0; // gives every picture this screen draws its own name

export default class CustomizeScene extends Phaser.Scene {
  constructor() {
    super('CustomizeScene');
  }

  // data.next: the scene to open afterwards. data.first: true for a new game.
  create(data = {}) {
    initSounds(this);
    music.play('menu');
    this.next = data.next || 'LevelStartScene';
    this.first = Boolean(data.first);
    const saved = loadSave().look;
    this.look = normalizeLook(data.look || saved || DEFAULT_LOOK);
    this.tab = data.tab || 'morph';
    this.openNameBox = Boolean(data.askName); // ?show=name (play-testing shortcut)
    this.myTextures = [];   // pictures this screen drew; removed when it closes
    this.optionItems = [];  // the current tab's buttons

    const W = this.scale.width;
    const H = this.scale.height;

    // The aquarium painting, darkened, behind everything.
    if (this.textures.exists(ART.level1Painting)) {
      const bg = this.add.image(W / 2, H / 2, ART.level1Painting);
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    }
    this.add.rectangle(0, 0, W, H, 0x0b2a3a, 0.55).setOrigin(0);

    // ---------- live preview (left) ----------
    const lx = W * 0.25;
    const stage = this.add.graphics();
    stage.fillStyle(0xffffff, 0.12).fillRoundedRect(lx - W * 0.21, 40, W * 0.42, H - 80, 36);
    this.previewSwim = this.add.image(lx, H * 0.3, '__DEFAULT').setScale(1.35);
    this.previewRest = this.add.image(lx, H * 0.68, '__DEFAULT').setScale(1.15);
    this.swimBaseY = H * 0.3;
    this.drawPreview();

    // The axolotl's name, with a pencil to change it (design doc, section 16).
    this.earned = loadSave().morphs;
    this.nameText = this.add.text(lx, 78, '', {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '34px',
      color: '#ffd6e6', stroke: '#e0538a', strokeThickness: 7,
    }).setOrigin(0.5);
    this.showName();
    const editName = () => askName(axolotlName(loadSave()), (name) => {
      const save = loadSave();
      save.name = name;
      writeSave(save);
      sfx.ready();
      this.showName();
    });
    addDrawingButton(this, lx + W * 0.17, 78, DRAW.buttonName, 0.62, () => {
      sfx.tap();
      editName();
    });
    if (this.openNameBox) {
      this.openNameBox = false;
      editName();
    }

    // ---------- tabs (top right) ----------
    // The full-screen button has the top-right corner, so the tabs stop short of it.
    const px0 = W * 0.48;
    const px1 = W - 90;
    this.panel = { x0: px0, x1: W - 24, y0: 150, y1: H - 160 };
    const step = Math.min(112, (px1 - px0) / TABS.length);
    this.tabButtons = TABS.map((t, i) => {
      const x = px0 + step * (i + 0.5);
      const ring = this.add.circle(x, 76, step * 0.47, 0xffd23f, 1);
      const icon = t.drawing
        ? fitImage(this.add.image(x, 76, drawingKey(this, t.drawing)), step * 0.8, step * 0.8)
        : this.add.image(x, 76, t.icon).setScale((step * 0.8) / 96);
      icon.setInteractive({ useHandCursor: true });
      icon.on('pointerdown', () => {
        if (this.tab === t.id) return;
        this.tab = t.id;
        sfx.tap();
        this.showTab();
      });
      return { id: t.id, ring, icon };
    });

    // ---------- bottom buttons ----------
    const by = H - 82;
    const surprise = this.add.image(px0 + 70, by, ART.buttonSurprise).setScale(0.85)
      .setInteractive({ useHandCursor: true });
    surprise.on('pointerdown', () => {
      this.setLook(randomLook(), 'dice');
      this.tweens.add({ targets: surprise, angle: surprise.angle + 360, duration: 400, ease: 'Cubic.easeOut' });
    });

    // New game: skip starts right away with the default look.
    // From the title screen's paintbrush: home goes back, keeping the old look.
    const leaveKey = this.first ? ART.buttonSkip : ART.buttonHome;
    const leave = this.add.image((px0 + W - 24) / 2, by, leaveKey).setScale(0.85)
      .setInteractive({ useHandCursor: true });
    leave.on('pointerdown', () => {
      if (this.first) this.finish(DEFAULT_LOOK);
      else {
        sfx.tap();
        this.scene.start('TitleScene');
      }
    });

    const done = this.add.image(W - 110, by, ART.buttonDone).setScale(1.05)
      .setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: done, scale: 1.13, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    done.on('pointerdown', () => this.finish(this.look));

    this.showTab();

    // The screen changed size (a phone was turned): lay it out again, keeping the choices.
    onResize(this, () => this.scene.restart({ next: this.next, first: this.first, look: this.look, tab: this.tab }));
    this.events.once('shutdown', () => this.cleanUp());
  }

  // The name (Albus until the player picks one), made smaller if a long one
  // would run into the pencil.
  showName() {
    const W = this.scale.width;
    const room = Math.max(160, 2 * (W * 0.17 - 50));
    this.nameText.setFontSize(34).setText(axolotlName(loadSave()));
    if (this.nameText.width > room) {
      this.nameText.setFontSize(Math.max(18, Math.floor((34 * room) / this.nameText.width)));
    }
  }

  update(time) {
    // The preview swims in place with a body-and-tail wiggle, and the resting one breathes.
    this.previewSwim.y = this.swimBaseY + Math.sin(time / 600) * 10;
    this.previewSwim.rotation = Math.sin(time / 180) * 0.06;
    this.previewRest.scaleY = this.previewRest.scaleX * (1 + Math.sin(time / 400) * 0.03);
    // ...and its tail tip wiggles.
    if (this.previewRestKeys) this.previewRest.setTexture(restingFrame(time, this.previewRestKeys));
  }

  // ---------- the look ----------

  // sound: the choice's place in its row (each plays a different note), or 'dice'.
  setLook(look, sound = 0) {
    this.look = normalizeLook(look);
    if (sound === 'dice') sfx.dice();
    else sfx.pick(sound);
    this.drawPreview();
    this.showTab();
    // A happy little hop so the change is easy to see.
    for (const img of [this.previewSwim, this.previewRest]) {
      const base = img === this.previewSwim ? 1.35 : 1.15;
      this.tweens.add({ targets: img, scale: base * 1.12, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
    }
  }

  // Keep the look, redraw the game's axolotl in it, and go on.
  finish(look) {
    const save = loadSave();
    save.look = normalizeLook(look);
    writeSave(save);
    makeAxolotlTextures(this, save.look);
    sfx.ready();
    this.scene.start(this.next);
  }

  // A new picture of a look, with a name of its own.
  picture(look, view, mood) {
    textureCount += 1;
    const key = `Customize_${view}_${textureCount}`;
    makeLookTexture(this, key, look, view, mood);
    this.myTextures.push(key);
    return key;
  }

  forget(key) {
    if (!key) return;
    this.myTextures = this.myTextures.filter((k) => k !== key);
    if (this.textures.exists(key)) this.textures.remove(key);
  }

  drawPreview() {
    const oldSwim = this.previewSwimKey;
    const oldRest = this.previewRestKeys || [];
    this.previewSwimKey = this.picture(this.look, 'side');
    // Three resting pictures (tail tip bent one way, straight, the other way).
    this.previewRestKeys = [-1, 0, 1].map((bend) => this.picture(this.look, 'resting', bend));
    this.previewSwim.setTexture(this.previewSwimKey);
    this.previewRest.setTexture(this.previewRestKeys[1]);
    this.forget(oldSwim);
    oldRest.forEach((k) => this.forget(k));
  }

  // ---------- tabs and choices ----------

  showTab() {
    for (const t of this.tabButtons) t.ring.setVisible(t.id === this.tab);
    // Remove the old choices and their pictures.
    for (const item of this.optionItems) {
      this.tweens.killTweensOf(item.objects);
      item.objects.forEach((o) => o.destroy());
      this.forget(item.key);
    }
    this.optionItems = [];

    const L = this.look;
    const same = (patch) => Object.keys(patch).every((k) => L[k] === patch[k]);
    const option = (patch, view) => ({ look: { ...L, ...patch }, view, selected: same(patch) });

    switch (this.tab) {
      case 'morph': {
        const pick = (m) => {
          if (RARE_MORPHS.includes(m) && !this.earned.includes(m.id)) return { locked: m, view: 'portrait' };
          const look = withMorph(L, m.id);
          return { look, view: 'portrait', selected: L.body === m.body && L.gills === m.gills && L.eyes === m.eyes };
        };
        this.grid([MORPHS.slice(0, 4), MORPHS.slice(4), RARE_MORPHS].map((row) => row.map(pick)));
        break;
      }
      case 'gills':
        this.grid([
          CHOICES.gillShape.map((v) => option({ gillShape: v }, 'portrait')),
          ['small', 'medium', 'big'].map((v) => option({ gillSize: v }, 'portrait')),
        ]);
        break;
      case 'pattern':
        this.grid([
          CHOICES.pattern.slice(0, 2).map((v) => option({ pattern: v }, 'side')),
          CHOICES.pattern.slice(2).map((v) => option({ pattern: v }, 'side')),
        ]);
        break;
      case 'tail':
        this.grid([
          CHOICES.tail.slice(0, 2).map((v) => option({ tail: v }, 'side')),
          CHOICES.tail.slice(2).map((v) => option({ tail: v }, 'side')),
        ]);
        break;
      case 'eyes':
        this.grid([
          CHOICES.eyeShape.map((v) => option({ eyeShape: v }, 'portrait')),
          ['small', 'medium', 'big'].map((v) => option({ eyeSize: v }, 'portrait')),
        ], 1.25);
        break;
      case 'growth':
        this.growthChart();
        break;
      default:
        this.colorRows();
    }
  }

  // ---------- the growth chart ----------

  // Baby, juvenile and adult side by side, each drawn at its size in this look.
  // Sizes not reached yet are dark shadows with a lock. A worm slides along the
  // bar at the bottom as the axolotl eats its way to the next size.
  growthChart() {
    const { x0, x1, y0, y1 } = this.panel;
    const w = x1 - x0;
    const h = y1 - y0;
    const save = loadSave();
    const step = save.growthStep;
    const now = stageIndex(step);
    const progress = stageProgress(save);
    const eatenSoFar = foodsToReach(STAGES[now].id) + progress.eaten;
    const objects = [];
    const add = (o) => { objects.push(o); return o; };

    const bg = add(this.add.image((x0 + x1) / 2, (y0 + y1) / 2, drawingKey(this, DRAW.growthChart)));
    fitImage(bg, w, h);

    const colW = w / STAGES.length;
    const baseline = y0 + h * 0.66;
    const sideKey = this.picture(this.look, 'side');
    const shadow = shadowKey(this, sideKey);
    const full = scaleFor(LAST_STEP);

    STAGES.forEach((stage, i) => {
      const cx = x0 + colW * (i + 0.5);
      const reached = i <= now;
      if (i === now) {
        const glow = add(this.add.graphics());
        glow.fillStyle(0xffd23f, 0.35).fillRoundedRect(cx - colW / 2 + 6, y0 + 6, colW - 12, h - 52, 22);
      }
      // The badge for this size.
      const badgeSize = Math.min(86, h * 0.2);
      const badge = add(this.add.image(cx, y0 + badgeSize / 2 + 12, drawingKey(this, stage.badge)));
      fitImage(badge, badgeSize, badgeSize);
      if (!reached) badge.setAlpha(0.45);

      // The axolotl at this size (for the size it's at now: its size right now),
      // standing on the line.
      const atStep = i === now ? step : stage.fromStep;
      const scale = ((colW * 0.94) / 256) * (scaleFor(atStep) / full);
      const feetY = baseline - 48 * scale;
      const ax = add(this.add.image(cx, feetY, reached ? sideKey : shadow).setScale(scale));
      if (!reached && shadow === sideKey) ax.setTint(0x274a5a).setAlpha(0.6);
      if (i === now) {
        this.tweens.add({ targets: ax, scale: scale * 1.05, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      if (!reached) {
        const lock = add(this.add.image(cx, feetY, drawingKey(this, DRAW.morphLock)));
        fitImage(lock, 40, 40);
      }

      // The move this size unlocks, under the line.
      const move = stage.move && MOVES[stage.move];
      if (move) {
        const iconSize = Math.min(58, h * 0.14);
        const icon = add(this.add.image(cx, baseline + h * 0.11, drawingKey(this, move.picture)));
        fitImage(icon, iconSize, iconSize);
        if (!reached) icon.setAlpha(0.45);
      }

      // Tap a size: what its move does, or how many more good foods to get there.
      const hit = add(this.add.zone(cx, y0 + (h - 40) / 2, colW, h - 40).setInteractive({ useHandCursor: true }));
      hit.on('pointerdown', () => {
        sfx.pick(i);
        let words = stage.name;
        if (!reached) words = `${stage.name}: ${foodsToReach(stage.id) - eatenSoFar} more good foods`;
        else if (move) words = `${move.name} ${move.how}${stage.world ? `. ${stage.world}` : ''}`;
        this.chartHint(cx, y0 + 4, words);
      });
    });

    // The bar along the bottom: from baby to adult, filled as far as it has grown.
    const barY = y1 - 22;
    const left = x0 + colW * 0.5;
    const right = x1 - colW * 0.5;
    const share = progress.done ? 1 : (now + progress.share) / (STAGES.length - 1);
    const fillX = left + (right - left) * share;
    const bar = add(this.add.graphics());
    bar.fillStyle(0x0b2a3a, 0.35).fillRoundedRect(left - 10, barY - 11, right - left + 20, 22, 11);
    bar.fillStyle(progress.done ? 0xffd23f : 0x7fe0a0, 1).fillRoundedRect(left - 10, barY - 11, fillX - left + 20, 22, 11);
    STAGES.forEach((stage, i) => {
      const x = left + ((right - left) * i) / (STAGES.length - 1);
      add(this.add.circle(x, barY, 14, i <= now ? 0xffd23f : 0xffffff).setStrokeStyle(4, 0x0b2a3a, 0.5));
    });
    if (!progress.done) {
      const worm = add(this.add.image(fillX, barY - 24, ART.bloodworm).setScale(0.8));
      this.tweens.add({ targets: worm, y: barY - 32, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    this.optionItems.push({ key: sideKey, objects });
    if (shadow !== sideKey) this.optionItems.push({ key: shadow, objects: [] });
  }

  // A few words over the chart for a couple of seconds.
  chartHint(x, y, words) {
    if (this.hint) this.hint.destroy();
    this.hint = this.add.text(x, y, words, {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '22px', color: '#3a2430',
      backgroundColor: '#ffe9a8', padding: { x: 10, y: 6 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(10);
    const { x0, x1 } = this.panel;
    this.hint.x = Math.max(x0 + this.hint.width / 2, Math.min(x1 - this.hint.width / 2, x));
    const hint = this.hint;
    this.time.delayedCall(2400, () => hint.destroy());
  }

  // Rows of picture cards. zoom > 1 shows the head closer (for eyes).
  grid(rows, zoom = 1) {
    const { x0, x1, y0, y1 } = this.panel;
    const cols = Math.max(...rows.map((r) => r.length));
    const gap = 16;
    const rowH = Math.min(200, (y1 - y0 - gap * (rows.length - 1)) / rows.length);
    rows.forEach((row, r) => {
      const wide = row[0].view === 'side';
      const cardW = Math.min(wide ? 300 : 170, (x1 - x0 - gap * (cols - 1)) / cols);
      const rowW = row.length * cardW + (row.length - 1) * gap;
      const startX = (x0 + x1) / 2 - rowW / 2;
      const cy = y0 + rowH * (r + 0.5) + gap * r;
      row.forEach((opt, i) => {
        const cx = startX + cardW * (i + 0.5) + gap * i;
        this.card(cx, cy, cardW, rowH, opt, zoom);
      });
    });
  }

  // A rare morph that isn't earned yet: its badge, dimmed, with a lock.
  // Tapping it shows how to earn it.
  lockedCard(cx, cy, w, h, morph) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.35).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
    const badge = this.add.image(cx, cy, drawingKey(this, morph.badge)).setAlpha(0.45);
    fitImage(badge, w - 16, h - 16);
    const lock = this.add.image(cx + w / 2 - 24, cy + h / 2 - 24, drawingKey(this, DRAW.morphLock));
    fitImage(lock, 36, 36);
    const hit = this.add.zone(cx, cy, w, h).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      sfx.tap();
      this.tweens.add({ targets: lock, angle: { from: -15, to: 15 }, duration: 80, yoyo: true, repeat: 2 });
      if (this.hint) this.hint.destroy();
      this.hint = this.add.text(cx, cy - h / 2 - 6, morph.how, {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '22px', color: '#3a2430',
        backgroundColor: '#ffe9a8', padding: { x: 10, y: 6 },
      }).setOrigin(0.5, 1).setDepth(10);
      const hint = this.hint;
      this.time.delayedCall(2200, () => hint.destroy());
    });
    this.optionItems.push({ key: null, objects: [g, badge, lock, hit] });
  }

  card(cx, cy, w, h, opt, zoom) {
    if (opt.locked) {
      this.lockedCard(cx, cy, w, h, opt.locked);
      return;
    }
    const g = this.add.graphics();
    g.fillStyle(0xffffff, opt.selected ? 0.95 : 0.7);
    g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
    if (opt.selected) {
      g.lineStyle(7, 0xffd23f, 1);
      g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
    }
    const key = this.picture(opt.look, opt.view);
    const size = VIEWS[opt.view];
    const fit = Math.min((w - 16) / size.width, (h - 16) / size.height) * zoom;
    const img = this.add.image(cx, cy, key).setScale(fit);
    if (zoom > 1) img.setCrop(size.width * 0.1, size.height * 0.1, size.width * 0.8, size.height * 0.8);
    const hit = this.add.zone(cx, cy, w, h).setInteractive({ useHandCursor: true });
    const index = this.optionItems.length;
    hit.on('pointerdown', () => { if (!opt.selected) this.setLook(opt.look, index); });
    this.optionItems.push({ key, objects: [g, img, hit] });
  }

  // Three rows of color dots: body, gills, eyes, each led by its picture.
  colorRows() {
    const { x0, x1, y0, y1 } = this.panel;
    const rows = [
      { part: 'body', icon: ART.tabPattern },
      { part: 'gills', icon: ART.tabGills },
      { part: 'eyes', icon: ART.tabEyes },
    ];
    const rowH = (y1 - y0) / rows.length;
    rows.forEach((row, r) => {
      const cy = y0 + rowH * (r + 0.5);
      const iconSize = Math.min(80, rowH * 0.8);
      const icon = this.add.image(x0 + iconSize / 2, cy, row.icon).setScale(iconSize / 96);
      const objects = [icon];
      const colors = COLORS[row.part];
      const left = x0 + iconSize + 20;
      const step = (x1 - left) / colors.length;
      const radius = Math.min(30, step * 0.4, rowH * 0.36);
      colors.forEach((color, i) => {
        const x = left + step * (i + 0.5);
        const chosen = this.look[row.part] === color;
        if (chosen) objects.push(this.add.circle(x, cy, radius + 8, 0xffd23f));
        const dot = this.add.circle(x, cy, radius, color).setStrokeStyle(3, 0xffffff, 0.9)
          .setInteractive({ useHandCursor: true });
        dot.on('pointerdown', () => {
          if (!chosen) this.setLook({ ...this.look, [row.part]: color, morph: null }, i);
        });
        objects.push(dot);
      });
      this.optionItems.push({ key: null, objects });
    });
  }

  cleanUp() {
    for (const item of this.optionItems) item.objects.forEach((o) => o.destroy());
    this.optionItems = [];
    this.previewSwim.destroy();
    this.previewRest.destroy();
    for (const key of this.myTextures) {
      if (this.textures.exists(key)) this.textures.remove(key);
    }
    this.myTextures = [];
  }
}
