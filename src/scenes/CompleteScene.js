// CompleteScene.js: the happy "you made it" screen, with no words.
// Shows the time taken as numbers, then buttons to play again or go home.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { keepCentered } from '../ui/layout.js';
import { sfx } from '../systems/sounds.js';
import { loadSave, writeSave } from '../systems/save.js';
import { showAnnouncements } from '../ui/newThing.js';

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

    const again = this.add.image(90, 150, ART.buttonRestart).setScale(0.8).setInteractive({ useHandCursor: true });
    again.on('pointerdown', () => {
      sfx.tap();
      this.scene.stop();
      this.scene.get('PlayScene').scene.restart({}); // the real level, not Learn to play
    });
    const home = this.add.image(-90, 150, ART.buttonHome).setScale(0.8).setInteractive({ useHandCursor: true });
    home.on('pointerdown', () => {
      sfx.tap();
      this.scene.stop('PlayScene');
      this.scene.start('TitleScene');
    });

    keepCentered(this, this.add.container(0, 0, [shade, panel, time, again, home]));

    // Then anything new: the fact card this level unlocked, a rare morph earned
    // (design doc, section 16).
    this.time.delayedCall(700, () => showAnnouncements(this, loadSave, writeSave));
  }
}
