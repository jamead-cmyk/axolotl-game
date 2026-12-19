// AboutScene.js: the About page (design doc, section 16, "Sharing").
//
// The game's origin story (made by a 9-year-old and her dad), three of her
// drawings, the privacy promise, a button to share a link to the game through
// the device's own share menu, and a link to the page for teachers and parents.
// The words are in content/collection.js (ABOUT); the drawings are swap-in
// files About_Drawing_1 to _3 in public/assets/drawings/.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { DRAW, addDrawing, addDrawingButton } from '../art/drawings.js';
import { ABOUT } from '../content/collection.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { onResize } from '../ui/layout.js';
import { shareGameLink } from '../ui/share.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';

export default class AboutScene extends Phaser.Scene {
  constructor() {
    super('AboutScene');
  }

  create() {
    initSounds(this);
    music.play('menu');
    const W = this.scale.width;
    const H = this.scale.height;
    const cx = W / 2;
    const top = Math.max(0, (H - 720) / 2);

    if (this.textures.exists(ART.level1Painting)) {
      const bg = this.add.image(cx, H / 2, ART.level1Painting);
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    }
    this.add.rectangle(0, 0, W, H, 0x0b2a3a, 0.6).setOrigin(0);

    const home = this.add.image(56, 56, ART.buttonHome).setScale(0.6).setInteractive({ useHandCursor: true });
    home.on('pointerdown', () => { sfx.tap(); this.scene.start('TitleScene'); });

    const wide = Math.min(1000, W - 80);
    this.add.text(cx, top + 60, ABOUT.title, {
      fontFamily: FONT, fontSize: '48px', color: '#ffd6e6', stroke: '#e0538a', strokeThickness: 8,
    }).setOrigin(0.5);
    this.add.text(cx, top + 110, ABOUT.story, {
      fontFamily: FONT, fontSize: '26px', color: '#ffffff', align: 'center', wordWrap: { width: wide }, lineSpacing: 6,
    }).setOrigin(0.5, 0);

    // Three of her drawings, each a little tilted like photos on a fridge.
    const dw = Math.min(300, (wide - 60) / 3);
    DRAW.aboutDrawings.forEach((name, i) => {
      const x = cx + (i - 1) * (dw + 30);
      const pic = addDrawing(this, x, top + 360, name, dw / 360);
      pic.setAngle([-4, 2, -2][i]);
    });

    this.add.text(cx, top + 500, ABOUT.privacy, {
      fontFamily: FONT, fontSize: '22px', color: '#cfe9f5', align: 'center', wordWrap: { width: wide },
    }).setOrigin(0.5, 0);

    // Share a link to the game (the device's own share menu, or the address is copied).
    const note = this.add.text(cx - 110, top + 665, '', {
      fontFamily: FONT, fontSize: '22px', color: '#ffe9a8',
    }).setOrigin(0.5);
    addDrawingButton(this, cx - 110, top + 610, DRAW.buttonShare, 0.65, () => {
      sfx.tap();
      shareGameLink().then((result) => {
        if (result === 'copied') note.setText('Link copied!');
        else if (result === 'failed') note.setText('Couldn\'t share here');
      });
    });

    // The page for teachers and parents (opens in a new tab).
    const teach = this.add.text(cx + 120, top + 610, 'For teachers\nand parents', {
      fontFamily: FONT, fontSize: '24px', color: '#ffffff', align: 'center',
      backgroundColor: '#3c8dc4', padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    teach.on('pointerup', () => {
      sfx.tap();
      window.open('teachers.html', '_blank', 'noopener');
    });

    onResize(this, () => this.scene.restart());
  }
}
