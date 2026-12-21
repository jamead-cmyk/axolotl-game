// CompleteScene.js: the happy "you made it" screen, with no words.
// Shows the time taken as numbers, then three buttons: the home tank in the
// middle (bouncing: it's the cozy way to end a session, design doc section 16,
// "Coming back"), play again on the right and the title screen on the left.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { DRAW, drawingKey, drawingSize, fitImage } from '../art/drawings.js';
import { keepCentered } from '../ui/layout.js';
import { sfx } from '../systems/sounds.js';
import { loadSave, writeSave } from '../systems/save.js';
import { showAnnouncements } from '../ui/newThing.js';
import { treasureRow } from '../ui/pearlRow.js';

function clock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default class CompleteScene extends Phaser.Scene {
  constructor() {
    super('CompleteScene');
  }

  create(data) {
    // Everything sits in one box in the middle of the screen.
    const shade = this.add.rectangle(0, 0, 6000, 6000, 0x000000, 0.35).setInteractive();
    const panel = this.add.image(0, 0, ART.levelComplete).setScale(0.2);
    this.tweens.add({ targets: panel, scale: 1, duration: 500, ease: 'Back.easeOut' });

    // Time for this run (a clock face would also work once there's art for it).
    const time = this.add.text(0, 50, clock(data.seconds), {
      fontFamily: 'Arial, sans-serif', fontSize: '56px', color: '#ffffff',
    }).setOrigin(0.5);

    const level = data.level || 1;
    const again = this.add.image(170, 150, ART.buttonRestart).setScale(0.8).setInteractive({ useHandCursor: true });
    again.on('pointerdown', () => {
      sfx.tap();
      this.scene.stop();
      this.scene.get('PlayScene').scene.restart({ level }); // the real level, not Learn to play
    });
    // The home tank: feed the axolotl, place what you found, and Continue from there.
    const tank = this.add.image(0, 150, drawingKey(this, DRAW.buttonHomeTank)).setInteractive({ useHandCursor: true });
    const size = drawingSize(DRAW.buttonHomeTank);
    fitImage(tank, size.width * 1.05, size.height * 1.05);
    const tankScale = tank.scale;
    this.tweens.add({ targets: tank, scale: tankScale * 1.1, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    tank.on('pointerdown', () => {
      sfx.tap();
      this.scene.stop('PlayScene');
      this.scene.start('HomeTankScene', { fromLevel: level });
    });
    const home = this.add.image(-170, 150, ART.buttonHome).setScale(0.8).setInteractive({ useHandCursor: true });
    home.on('pointerdown', () => {
      sfx.tap();
      this.scene.stop('PlayScene');
      this.scene.start('TitleScene');
    });

    // The level's pearls found so far (design doc, section 16, "Pearl clams"), and black pearls.
    const pearls = treasureRow(this, 0, 240, loadSave(), level, { size: 20, black: true });

    keepCentered(this, this.add.container(0, 0, [shade, panel, time, again, tank, home, ...(pearls ? [pearls] : [])]));

    // Then anything new: the fact card this level unlocked, a rare morph earned
    // (design doc, section 16).
    this.time.delayedCall(700, () => showAnnouncements(this, loadSave, writeSave));
  }
}
