// PauseScene.js: shown over the level when the pause button is pressed.
// Three picture buttons: keep playing, start the level over, go home.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { keepCentered } from '../ui/layout.js';
import { sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { addSoundButtons } from '../ui/soundButtons.js';

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create() {
    // A dark see-through layer that blocks taps behind it. It's made huge so
    // it covers any screen size.
    const shade = this.add.rectangle(0, 0, 6000, 6000, 0x0b2a3a, 0.6).setInteractive();
    const box = this.add.container(0, 0, [shade]);

    const button = (x, key, action) => {
      const b = this.add.image(x, 0, key).setInteractive({ useHandCursor: true });
      b.on('pointerdown', () => {
        sfx.tap();
        music.muffle('pause', false); // the music comes back up as the pause screen closes
        action();
      });
      box.add(b);
      return b;
    };

    button(-180, ART.buttonHome, () => {
      this.scene.stop('PlayScene');
      this.scene.start('TitleScene');
    });
    button(0, ART.buttonPlay, () => {
      this.scene.resume('PlayScene');
      this.scene.stop();
    }).setScale(1.3);
    button(180, ART.buttonRestart, () => {
      this.scene.stop();
      this.scene.get('PlayScene').scene.restart({ level: this.scene.get('PlayScene').levelId }); // the real level, not Learn to play
    });

    keepCentered(this, box);
    addSoundButtons(this);
  }
}
