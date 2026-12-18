// TitleScene.js: the title screen. One big play button and a paintbrush
// for the customizing screen, no reading needed.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { GROWTH } from '../config.js';
import { onResize } from '../ui/layout.js';
import { loadSave } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { addSoundButtons } from '../ui/soundButtons.js';
import { restingKey } from '../art/drawAxolotl.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    initSounds(this);
    music.play('menu');
    const save = loadSave();
    const W = this.scale.width;
    const H = this.scale.height;
    const cx = W / 2;
    // On a tall screen, push everything down a bit so it stays in the middle.
    const top = Math.max(0, (H - 720) / 2);

    // The aquarium painting fills the screen behind everything.
    if (this.textures.exists(ART.level1Painting)) {
      const bg = this.add.image(cx, H / 2, ART.level1Painting);
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    } else {
      this.add.tileSprite(0, 0, W, H, ART.bgFar).setOrigin(0);
    }

    // Logo (the working title until the game has a name)
    if (this.textures.exists('UI_Logo')) {
      this.add.image(cx, top + 130, 'UI_Logo');
    } else {
      this.add.text(cx, top + 130, 'Axolotl!', {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontSize: '110px',
        color: '#ffd6e6',
        stroke: '#e0538a',
        strokeThickness: 14,
      }).setOrigin(0.5);
    }

    // The axolotl, at the size it has grown to, bobbing happily.
    const scale = GROWTH.scales[Math.min(save.growthStep, GROWTH.scales.length - 1)] * 1.6;
    const axo = this.add.image(cx, top + 400, ART.axolotlIdle).setScale(scale);
    this.tweens.add({ targets: axo, y: top + 420, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // The tail tip wiggles.
    this.time.addEvent({ delay: 100, loop: true, callback: () => axo.setTexture(restingKey(this.time.now, this)) });

    // A golden star if level 1 is finished.
    if (save.levelsDone.includes(1)) {
      this.add.image(cx + 170, top + 330, ART.eatSparkle).setScale(2.2);
    }

    // Big play button
    const play = this.add.image(cx, top + 600, ART.buttonPlay).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: play, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // A new game opens the customizing screen first (it has a skip button).
    play.on('pointerdown', () => {
      sfx.start();
      // Level 1's start screen comes next, with Play and Learn to play.
      if (save.look) this.scene.start('LevelStartScene');
      else this.scene.start('CustomizeScene', { next: 'LevelStartScene', first: true });
    });

    // The paintbrush reopens the customizing screen to change the look.
    const brush = this.add.image(cx + 190, top + 610, ART.buttonCustomize).setScale(0.7)
      .setInteractive({ useHandCursor: true });
    brush.on('pointerdown', () => {
      sfx.tap();
      this.scene.start('CustomizeScene', { next: 'TitleScene' });
    });

    // Music and sound on or off, bottom left.
    addSoundButtons(this);

    // The screen changed size (a phone was turned): lay it out again.
    onResize(this, () => this.scene.restart());
  }
}
