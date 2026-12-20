// FoodBookScene.js: the food book (design doc, sections 8 and 16, "Coming back").
//
// Five picture tabs: good foods, don't eat, rare finds, daily visitors and
// fact cards. Each page shows a card for every entry:
//   - not found yet: a dark shadow of it (or a "?" for a fact), so kids can see what's left
//   - found: its picture; tap it to see it big, hear its sound and read one fact
//   - eaten 10 times: a gold frame
//   - new since the book was last opened: it bounces and has a sparkle
// Fact cards can be shared or saved as a picture.
//
// All the book's own pictures are swap-in drawings (public/assets/drawings/).

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { DRAW, addDrawing, addDrawingButton, drawingKey, fitImage, shadowKey } from '../art/drawings.js';
import { BOOK_PAGES, GOOD_FOODS, BAD_FOODS } from '../content/collection.js';
import { isFound } from '../systems/progress.js';
import { loadSave, writeSave } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { onResize } from '../ui/layout.js';
import { drawFactCard, cardToFile, sharePicture, savePicture, canSharePicture } from '../ui/share.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';
const INK = '#3a2430';

export default class FoodBookScene extends Phaser.Scene {
  constructor() {
    super('FoodBookScene');
  }

  create(data = {}) {
    initSounds(this);
    music.play('menu');
    this.back = data.back || 'TitleScene';
    this.save = loadSave();
    this.page = data.page || 'good';
    this.pageObjects = [];
    this.detailObjects = [];
    const W = this.scale.width;
    const H = this.scale.height;

    this.add.rectangle(0, 0, W, H, 0x2a6f8a).setOrigin(0);
    const book = addDrawing(this, W / 2, H / 2, DRAW.bookBackground);
    fitImage(book, W * 0.99, H * 0.99);

    // Home (or back to the home tank), top left.
    const homeKey = this.back === 'TitleScene' ? ART.buttonHome : DRAW.buttonHomeTank;
    const home = this.add.image(56, 56, this.textures.exists(homeKey) ? homeKey : drawingKey(this, homeKey))
      .setInteractive({ useHandCursor: true });
    fitImage(home, 76, 76);
    home.on('pointerdown', () => this.leave());

    // The tabs along the top (the top-right corner has the full-screen button).
    const x0 = 150;
    const x1 = W - 110;
    const step = Math.min(120, (x1 - x0) / BOOK_PAGES.length);
    const start = (x0 + x1) / 2 - (step * BOOK_PAGES.length) / 2;
    this.tabs = BOOK_PAGES.map((p, i) => {
      const x = start + step * (i + 0.5);
      const ring = this.add.circle(x, 56, step * 0.46, 0xffd23f);
      const icon = addDrawing(this, x, 56, p.tab);
      fitImage(icon, step * 0.82, step * 0.82).setInteractive({ useHandCursor: true });
      icon.on('pointerdown', () => {
        if (this.page === p.id) return;
        sfx.page();
        this.showPage(p.id);
      });
      const dot = this.add.circle(x + step * 0.3, 56 - step * 0.3, 10, 0xe0538a).setStrokeStyle(3, 0xffffff);
      return { id: p.id, ring, icon, dot };
    });

    this.area = { x0: W * 0.08, x1: W * 0.92, y0: 120, y1: H - 40 };
    this.showPage(this.page);

    onResize(this, () => {
      writeSave(this.save);
      this.scene.restart({ back: this.back, page: this.page });
    });
  }

  leave() {
    sfx.tap();
    writeSave(this.save);
    this.scene.start(this.back);
  }

  pageEntries(id) {
    return BOOK_PAGES.find((p) => p.id === id).entries;
  }

  // ---------- a page ----------

  showPage(id) {
    // Leaving a page: its entries aren't new any more.
    this.page = id;
    this.pageObjects.forEach((o) => o.destroy());
    this.pageObjects = [];
    this.closeDetail();
    const entries = this.pageEntries(id);
    const fresh = new Set(this.save.fresh);
    for (const e of entries) {
      const i = this.save.fresh.indexOf(e.id);
      if (i >= 0) this.save.fresh.splice(i, 1);
    }
    writeSave(this.save);
    this.updateTabs();

    const { x0, x1, y0, y1 } = this.area;
    const perRow = entries.length <= 4 ? entries.length : Math.ceil(entries.length / 2);
    const rows = Math.ceil(entries.length / perRow);
    const gap = 18;
    const cardW = Math.min(240, (x1 - x0 - gap * (perRow - 1)) / perRow);
    const cardH = Math.min(rows === 1 ? 300 : 230, (y1 - y0 - gap * (rows - 1)) / rows);
    entries.forEach((entry, i) => {
      const r = Math.floor(i / perRow);
      const inRow = Math.min(perRow, entries.length - r * perRow);
      const rowW = inRow * cardW + (inRow - 1) * gap;
      const cx = (x0 + x1) / 2 - rowW / 2 + (i % perRow) * (cardW + gap) + cardW / 2;
      const totalH = rows * cardH + (rows - 1) * gap;
      const cy = (y0 + y1) / 2 - totalH / 2 + r * (cardH + gap) + cardH / 2;
      this.card(cx, cy, cardW, cardH, entry, fresh.has(entry.id));
    });
  }

  updateTabs() {
    const fresh = new Set(this.save.fresh);
    for (const t of this.tabs) {
      t.ring.setVisible(t.id === this.page);
      t.dot.setVisible(this.pageEntries(t.id).some((e) => fresh.has(e.id)));
    }
  }

  card(cx, cy, w, h, entry, isNew) {
    const found = isFound(this.save, entry.id);
    const objects = [];
    const g = this.add.graphics();
    g.fillStyle(0xffffff, found ? 0.95 : 0.55).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
    g.lineStyle(4, 0xd9c7a5, 1).strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
    objects.push(g);

    const isFact = this.page === 'facts';
    const picKey = isFact && !found ? DRAW.unknown : entry.picture;
    const key = drawingKey(this, picKey);
    const pic = this.add.image(cx, cy - h * 0.08, !found && !isFact ? shadowKey(this, key) : key);
    fitImage(pic, w * 0.8, h * 0.62);
    if (!found && !isFact) pic.setAlpha(0.75);
    objects.push(pic);

    // Its name under it once found; "?" until then.
    const label = found ? (entry.name || '') : '?';
    if (label) {
      objects.push(this.add.text(cx, cy + h * 0.36, label, {
        fontFamily: FONT, fontSize: `${Math.round(Math.min(26, w / 8))}px`, color: INK, align: 'center',
        wordWrap: { width: w - 14 }, // a long name (on a full page of small cards) goes onto two lines
      }).setOrigin(0.5));
    }

    // Eaten 10 times or more: a gold frame and the count.
    const count = this.save.book[entry.id] || 0;
    if (count >= 10) {
      const frame = addDrawing(this, cx, cy, DRAW.goldFrame);
      frame.setDisplaySize(w + 14, h + 14);
      objects.push(frame);
    }
    if (count > 0 && this.page !== 'visitors') {
      objects.push(this.add.text(cx + w / 2 - 14, cy - h / 2 + 12, `×${count}`, {
        fontFamily: FONT, fontSize: '22px', color: '#e0538a',
      }).setOrigin(1, 0));
    }

    if (isNew && found) {
      const star = this.add.image(cx - w / 2 + 22, cy - h / 2 + 22, ART.eatSparkle).setScale(1.6);
      this.tweens.add({ targets: star, angle: 360, duration: 2400, repeat: -1 });
      this.tweens.add({ targets: pic, y: pic.y - 10, duration: 400, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' });
      objects.push(star);
    }

    const hit = this.add.zone(cx, cy, w, h).setInteractive({ useHandCursor: true });
    hit.on('pointerup', () => {
      if (this.detailObjects.length) return;
      if (!found) {
        sfx.tap();
        this.tweens.add({ targets: pic, x: cx + 6, duration: 50, yoyo: true, repeat: 2 });
        return;
      }
      this.showDetail(entry);
    });
    objects.push(hit);
    this.pageObjects.push(...objects);
  }

  // ---------- one entry, big ----------

  playSound(entry) {
    if (GOOD_FOODS.some((e) => e.id === entry.id) || this.page === 'rare') {
      sfx.gulp();
      sfx.yum(this.page === 'rare' ? 'shiny' : 'water');
    } else if (BAD_FOODS.some((e) => e.id === entry.id)) {
      if (entry.id === 'hydra') sfx.sting();
      else if (entry.id === 'bottleCap') sfx.clink();
      else if (entry.id === 'trumpetSnail') sfx.shellKnock();
      else sfx.prickle();
      sfx.sour();
    } else {
      sfx.found();
    }
  }

  showDetail(entry) {
    const W = this.scale.width;
    const H = this.scale.height;
    const objects = this.detailObjects;
    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x0b2a3a, 0.5).setInteractive();
    objects.push(shade);
    const pw = Math.min(980, W - 60);
    const ph = Math.min(520, H - 80);
    const g = this.add.graphics();
    g.fillStyle(0xfff8ea, 1).fillRoundedRect(W / 2 - pw / 2, H / 2 - ph / 2, pw, ph, 36);
    g.lineStyle(7, 0xe0538a, 1).strokeRoundedRect(W / 2 - pw / 2, H / 2 - ph / 2, pw, ph, 36);
    objects.push(g);
    // Tap anywhere (but the buttons, which go on top) to close.
    shade.on('pointerup', () => { sfx.tap(); this.closeDetail(); });
    const close = this.add.zone(W / 2, H / 2, pw, ph).setInteractive();
    close.on('pointerup', () => { sfx.tap(); this.closeDetail(); });
    objects.push(close);

    const isFact = this.page === 'facts';
    const pic = this.add.image(W / 2 - pw * 0.24, H / 2 - 10, drawingKey(this, entry.picture));
    fitImage(pic, pw * 0.42, ph * 0.7);
    objects.push(pic);
    const startScale = pic.scale;
    pic.setScale(startScale * 0.5);
    this.tweens.add({ targets: pic, scale: startScale, duration: 350, ease: 'Back.easeOut' });

    const tx = W / 2 + pw * 0.04;
    const tw = pw * 0.42;
    if (entry.name) {
      objects.push(this.add.text(tx, H / 2 - ph / 2 + 50, entry.name, {
        fontFamily: FONT, fontSize: '42px', color: '#e0538a', wordWrap: { width: tw },
      }));
    }
    objects.push(this.add.text(tx, H / 2 - ph / 2 + (entry.name ? 120 : 50), entry.fact || entry.text || '', {
      fontFamily: FONT, fontSize: '28px', color: INK, wordWrap: { width: tw }, lineSpacing: 8,
    }));
    if (this.page === 'visitors' && this.save.visitors[entry.id]) {
      objects.push(this.add.text(tx, H / 2 + ph / 2 - 60, `Met on ${this.save.visitors[entry.id]}`, {
        fontFamily: FONT, fontSize: '22px', color: '#6a7f8c',
      }));
    }
    this.playSound(entry);

    // Fact cards can go out as a picture.
    if (isFact) this.factButtons(entry, tx, H / 2 + ph / 2 - 70);
  }

  factButtons(entry, x, y) {
    const file = { ready: null };
    cardToFile(drawFactCard(this, entry), `axolotl-fact-${entry.id}.png`).then((f) => { file.ready = f; });
    const share = addDrawingButton(this, x + 50, y, DRAW.buttonShare, 0.75, () => {
      if (!file.ready) return;
      sharePicture(file.ready, 'Axolotl fact');
    });
    const save = addDrawingButton(this, x + 160, y, DRAW.buttonSave, 0.75, () => {
      if (file.ready) savePicture(file.ready);
    });
    // No share menu on this device (most computers): just the save button.
    this.time.delayedCall(200, () => {
      if (file.ready && !canSharePicture(file.ready) && share.active) share.setVisible(false).disableInteractive();
    });
    this.detailObjects.push(share, save);
  }

  closeDetail() {
    this.detailObjects.forEach((o) => o.destroy());
    this.detailObjects = [];
  }
}
