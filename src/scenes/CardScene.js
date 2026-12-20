// CardScene.js: the "Meet my axolotl" picture card (design doc, section 16, "Sharing").
//
// One tap makes a picture of the player's named, dressed-up axolotl: its name,
// morph, size and how many foods it has found, in a frame of their choice.
//   - Arrows: pick a frame (bubbles, plants or stars).
//   - Pencil: name (or rename) the axolotl.
//   - Share: the device's own share menu (messages, mail, photos...).
//     Hidden on devices without one (most computers).
//   - Save: download the picture, for keeping or printing.
// The picture is made on the device. The game never posts or uploads it.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { DRAW, addDrawingButton } from '../art/drawings.js';
import { loadSave, writeSave, axolotlName } from '../systems/save.js';
import { bookCount } from '../systems/progress.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { onResize } from '../ui/layout.js';
import { askName } from '../ui/nameInput.js';
import {
  drawAxolotlCard, cardToFile, sharePicture, savePicture, canSharePicture, CARD_FRAMES,
} from '../ui/share.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';
const PREVIEW = 'CardPreview';

export default class CardScene extends Phaser.Scene {
  constructor() {
    super('CardScene');
  }

  create(data = {}) {
    initSounds(this);
    music.play('menu');
    this.back = data.back || 'TitleScene';
    this.save = loadSave();
    const W = this.scale.width;
    const H = this.scale.height;

    if (this.textures.exists(ART.level1Painting)) {
      const bg = this.add.image(W / 2, H / 2, ART.level1Painting);
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    }
    this.add.rectangle(0, 0, W, H, 0x0b2a3a, 0.6).setOrigin(0);

    const home = this.add.image(56, 56, ART.buttonHome).setScale(0.6).setInteractive({ useHandCursor: true });
    home.on('pointerdown', () => { sfx.tap(); this.scene.start(this.back); });

    // The card itself, as big as fits, a little left of the middle.
    this.cardH = H - 60;
    this.cardX = Math.min(W / 2, W - 300 - (this.cardH * 0.8) / 2);
    this.preview = this.add.image(this.cardX, H / 2, '__DEFAULT');

    // Frame arrows on either side of the card.
    const half = (this.cardH * 0.8) / 2;
    addDrawingButton(this, this.cardX - half - 60, H / 2, DRAW.buttonPrev, 0.8, () => this.changeFrame(-1));
    addDrawingButton(this, this.cardX + half + 60, H / 2, DRAW.buttonNext, 0.8, () => this.changeFrame(1));

    // On the right: name, share, save.
    const rx = Math.min(W - 110, this.cardX + half + 200);
    addDrawingButton(this, rx, H / 2 - 170, DRAW.buttonName, 1, () => {
      sfx.tap();
      askName(axolotlName(this.save), (name) => {
        this.save.name = name;
        writeSave(this.save);
        sfx.ready();
        this.render();
      });
    });
    this.shareButton = addDrawingButton(this, rx, H / 2, DRAW.buttonShare, 1, () => this.share());
    this.saveButton = addDrawingButton(this, rx, H / 2 + 160, DRAW.buttonSave, 1, () => this.download());
    this.note = this.add.text(rx, H / 2 + 250, '', {
      fontFamily: FONT, fontSize: '24px', color: '#ffe9a8', align: 'center',
    }).setOrigin(0.5);

    this.render();
    onResize(this, () => this.scene.restart({ back: this.back }));
    this.events.once('shutdown', () => {
      if (this.textures.exists(PREVIEW)) this.textures.remove(PREVIEW);
    });
  }

  changeFrame(dir) {
    sfx.pick(this.save.cardFrame + dir);
    this.save.cardFrame = (this.save.cardFrame + dir + CARD_FRAMES.length) % CARD_FRAMES.length;
    writeSave(this.save);
    this.render();
  }

  // Draw the card, show it, and get its picture file ready for sharing.
  render() {
    const count = bookCount(this.save);
    const canvas = drawAxolotlCard(this, {
      name: axolotlName(this.save),
      look: this.save.look,
      growthStep: this.save.growthStep,
      found: count.found,
      total: count.total,
      frame: this.save.cardFrame,
    });
    this.preview.setTexture('__DEFAULT');
    if (this.textures.exists(PREVIEW)) this.textures.remove(PREVIEW);
    this.textures.addCanvas(PREVIEW, canvas);
    this.preview.setTexture(PREVIEW).setScale(this.cardH / canvas.height);
    this.note.setText('');

    this.file = null;
    this.shareButton.setAlpha(0.4);
    this.saveButton.setAlpha(0.4);
    const name = axolotlName(this.save).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'my-axolotl';
    cardToFile(canvas, `meet-${name}.png`).then((file) => {
      if (!this.scene.isActive()) return;
      this.file = file;
      this.saveButton.setAlpha(1);
      // No share menu here (most computers): only the save button shows.
      const canShare = canSharePicture(file);
      this.shareButton.setAlpha(1).setVisible(canShare);
      if (canShare) this.shareButton.setInteractive(); else this.shareButton.disableInteractive();
    });
  }

  share() {
    if (!this.file) return;
    sfx.tap();
    sharePicture(this.file, `Meet ${axolotlName(this.save)}`).then((result) => {
      if (result === 'saved') this.note.setText('Saved!');
    });
  }

  download() {
    if (!this.file) return;
    sfx.ready();
    savePicture(this.file);
    this.note.setText('Saved!');
  }
}
