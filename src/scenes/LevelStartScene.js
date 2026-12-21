// LevelStartScene.js: a level's start screen (design doc, section 2, Learn to play).
// Opened with { level } (levels/levels.js); level 1 when none is given.
//
// Two big buttons: Learn to play (a hand) and Play. Learn to play bounces
// until the player has been through it once; after that, Play bounces.
// Learn to play opens the level in its practice mode (PlayScene with
// { learn: true }): a hand shows each move, then 10 seconds to try them,
// then the level starts fresh.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { onResize } from '../ui/layout.js';
import { loadSave } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { addSoundButtons } from '../ui/soundButtons.js';
import { levelInfo } from '../levels/levels.js';
import { DRAW, addDrawingButton } from '../art/drawings.js';
import { treasureRow } from '../ui/pearlRow.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';

export default class LevelStartScene extends Phaser.Scene {
  constructor() {
    super('LevelStartScene');
  }

  create(data = {}) {
    const level = levelInfo(data.level || 1);
    initSounds(this);
    music.play('menu');
    const save = loadSave();
    const W = this.scale.width;
    const H = this.scale.height;
    const cx = W / 2;
    const top = Math.max(0, (H - 720) / 2);

    // The aquarium painting behind everything, a little darker.
    if (this.textures.exists(ART.level1Painting)) {
      const bg = this.add.image(cx, H / 2, ART.level1Painting);
      bg.setScale(Math.max(W / bg.width, H / bg.height));
    } else {
      this.add.rectangle(0, 0, W, H, 0x2f8fae).setOrigin(0);
    }
    this.add.rectangle(0, 0, W, H, 0x0b2a3a, 0.35).setOrigin(0);

    // The level's number in a bubble.
    const bubble = this.add.graphics();
    bubble.fillStyle(0xffffff, 0.9).fillCircle(cx, top + 150, 92);
    bubble.lineStyle(8, 0xe0538a, 1).strokeCircle(cx, top + 150, 92);
    this.add.text(cx, top + 150, String(level.id), {
      fontFamily: FONT, fontSize: '120px', color: '#e0538a',
    }).setOrigin(0.5);
    this.add.text(cx, top + 270, `Level ${level.id}: ${level.name}`, {
      fontFamily: FONT, fontSize: '38px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 7,
    }).setOrigin(0.5);

    // The level's pearls to find (design doc, section 16, "Pearl clams"): filled once found.
    treasureRow(this, cx, top + 336, save, level.id, { size: 18 });

    // The two big buttons, each with a word or two under it.
    const button = (x, key, label, action) => {
      const b = this.add.image(x, top + 440, key).setScale(1.25).setInteractive({ useHandCursor: true });
      this.add.text(x, top + 540, label, {
        fontFamily: FONT, fontSize: '32px', color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 6,
      }).setOrigin(0.5);
      b.on('pointerdown', action);
      return b;
    };
    const learn = button(cx - 160, ART.buttonLearn, 'Learn to play', () => {
      sfx.start();
      this.scene.start('PlayScene', { learn: true, level: level.id });
    });
    const play = button(cx + 160, ART.buttonPlay, 'Play', () => {
      sfx.start();
      this.scene.start('PlayScene', { level: level.id });
    });

    // The button to press next bounces gently.
    const suggested = save.learnedToPlay ? play : learn;
    this.tweens.add({ targets: suggested, scale: 1.38, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Home, top left.
    const home = this.add.image(56, 56, ART.buttonHome).setScale(0.6).setInteractive({ useHandCursor: true });
    home.on('pointerdown', () => {
      sfx.tap();
      this.scene.start('TitleScene');
    });

    // The home tank, next to home: visit it between levels to see what you've found.
    addDrawingButton(this, 150, 56, DRAW.buttonHomeTank, 0.55, () => {
      sfx.tap();
      this.scene.start('HomeTankScene');
    });

    addSoundButtons(this);
    onResize(this, () => this.scene.restart({ level: level.id }));
  }
}
