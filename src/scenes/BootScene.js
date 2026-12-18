// BootScene.js: loads any real art that is ready, then draws placeholders
// for everything else, then opens the title screen.

import Phaser from 'phaser';
import { REAL_ART, ART } from '../art/artList.js';
import { makePlaceholders } from '../art/placeholders.js';
import { makeAxolotlTextures } from '../art/drawAxolotl.js';
import { loadSave } from '../systems/save.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // A simple loading bar, so the painting's download doesn't look like a frozen screen.
    const W = this.scale.width;
    const H = this.scale.height;
    const bar = this.add.graphics();
    this.load.on('progress', (p) => {
      bar.clear();
      bar.fillStyle(0xffffff, 0.3).fillRoundedRect(W / 2 - 200, H / 2 - 12, 400, 24, 12);
      bar.fillStyle(0xf6a6c1, 1).fillRoundedRect(W / 2 - 200, H / 2 - 12, 400 * p, 24, 12);
    });

    // Level 1's painted aquarium (James's picture, ready for his daughter's version).
    this.load.image(ART.level1Painting, 'assets/backgrounds/Level01_Aquarium_BG_v01.jpg');

    for (const name of REAL_ART) {
      this.load.image(name, `assets/sprites/${name}.png`);
    }
  }

  create() {
    makePlaceholders(this);
    // The axolotl is drawn in the look chosen on the customizing screen.
    makeAxolotlTextures(this, loadSave().look);
    this.scene.start('TitleScene');
  }
}
