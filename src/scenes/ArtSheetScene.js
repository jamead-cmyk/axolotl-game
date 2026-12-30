// ArtSheetScene.js: a play-testing page (?show=art) that lays out every
// picture the game draws of the axolotl from her drawings, in one look: the
// side view's moods, the gills going from up to slicked back, the tail wiggle,
// the walking steps, the resting pose's tail wag, the hiding faces and the
// five tails. Tap anywhere for a random look; the house button goes home.
// Nothing is saved.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { makeLookTexture, VIEWS } from '../art/drawAxolotl.js';
import { normalizeLook, randomLook, CHOICES } from '../art/axolotlLook.js';
import { loadSave } from '../systems/save.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';

export default class ArtSheetScene extends Phaser.Scene {
  constructor() {
    super('ArtSheetScene');
  }

  create() {
    this.keys = [];
    this.items = [];
    this.look = normalizeLook(loadSave().look);
    this.cameras.main.setBackgroundColor('#9fd3e6');
    const home = this.add.image(44, 44, ART.buttonHome).setScale(0.45).setDepth(5)
      .setInteractive({ useHandCursor: true });
    home.on('pointerdown', (p, x, y, e) => { e.stopPropagation(); this.scene.start('TitleScene'); });
    this.input.on('pointerdown', () => { this.look = randomLook(); this.draw(); });
    this.events.once('shutdown', () => this.clear());
    this.draw();
  }

  clear() {
    this.items.forEach((o) => o.destroy());
    this.items = [];
    for (const k of this.keys) if (this.textures.exists(k)) this.textures.remove(k);
    this.keys = [];
  }

  pic(view, mood, pose, look = this.look) {
    const key = `ArtSheet_${this.keys.length}`;
    makeLookTexture(this, key, look, view, mood, pose);
    this.keys.push(key);
    return key;
  }

  row(y, label, cells, scale) {
    const tall = Math.max(...cells.map((c) => VIEWS[c.view].height)) * scale;
    this.items.push(this.add.text(84, y - tall / 2 - 24, label, { fontFamily: FONT, fontSize: '18px', color: '#0b2a3a' }));
    let x = 84;
    for (const c of cells) {
      const size = VIEWS[c.view];
      const img = this.add.image(x, y, this.pic(c.view, c.mood, c.pose, c.look)).setOrigin(0, 0.5).setScale(scale);
      this.items.push(img);
      x += size.width * scale + 10;
    }
  }

  draw() {
    this.clear();
    const s = { view: 'side' };
    this.row(92, 'Moods: happy, eating, sour, startled; gills halfway and tucked back (sneaking), forward flick', [
      { ...s, mood: 'happy' }, { ...s, mood: 'eat' }, { ...s, mood: 'sour' },
      { ...s, mood: 'startle' }, { ...s, pose: { gills: 0.5 } }, { ...s, pose: { gills: 1 } }, { ...s, pose: { flick: 1 } },
    ], 0.62);
    this.row(218, 'Swimming: one side-to-side sweep of the tail (the first two: the gentle sneaking sweep)', [
      { ...s, pose: { swing: 0.25, amp: 0.28 } }, { ...s, pose: { swing: 0.75, amp: 0.28 } },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ ...s, pose: { swing: i / 6, amp: 1 } })),
    ], 0.54);
    this.row(344, 'Walking: six steps', [0, 1, 2, 3, 4, 5].map((i) => ({ ...s, pose: { walk: i / 6 } })), 0.72);
    this.row(488, 'Resting (tail wag, gill flick), hiding faces and the dress-up picture', [
      { view: 'resting', mood: -1 }, { view: 'resting', mood: 0 }, { view: 'resting', mood: 0, pose: { flick: 1 } },
      { view: 'hideFace', mood: 'smile' }, { view: 'hideFace', mood: 'open' }, { view: 'hideFace', mood: 'big' },
      { view: 'portrait' },
    ], 0.62);
    this.row(648, 'Tails: hers, leaf (green), wavy (blue), round, fan', CHOICES.tail.map((t) => ({ ...s, look: { ...this.look, tail: t } })), 0.72);
    this.items.push(this.add.text(this.scale.width - 20, this.scale.height - 16, 'Tap for a new look', { fontFamily: FONT, fontSize: '20px', color: '#0b2a3a' }).setOrigin(1, 1));
  }
}
