// TitleScene.js: the title screen. One big play button and a paintbrush
// for the customizing screen, no reading needed. Beside them: the food book,
// the home tank and the picture card; the "i" opens the About page.

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { scaleFor, STAGES } from '../systems/growth.js';
import { showGrowUp } from '../ui/growUp.js';
import { onResize } from '../ui/layout.js';
import { loadSave, writeSave } from '../systems/save.js';
import { initSounds, sfx } from '../systems/sounds.js';
import { music } from '../systems/music.js';
import { addSoundButtons } from '../ui/soundButtons.js';
import { restingKey } from '../art/drawAxolotl.js';
import { DRAW, addDrawingButton } from '../art/drawings.js';
import { glows } from '../art/axolotlLook.js';
import { metVisitorToday } from '../systems/progress.js';
import { showAnnouncements } from '../ui/newThing.js';
import { MADE_BY } from '../ui/share.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create(data = {}) {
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

    // The origin story in one line (design doc, section 16, Sharing). The About
    // page (the "i", top left) tells the rest.
    this.add.text(cx, top + 222, MADE_BY, {
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontSize: '28px',
      color: '#ffffff',
      stroke: '#0b2a3a',
      strokeThickness: 6,
    }).setOrigin(0.5);
    addDrawingButton(this, 56, 56, DRAW.buttonAbout, 0.7, () => {
      sfx.tap();
      this.scene.start('AboutScene');
    });

    // The axolotl, at the size it has grown to, bobbing happily.
    const scale = scaleFor(save.growthStep) * 1.6;
    // A GFP axolotl glows (design doc, section 16, rare morphs).
    if (glows(save.look)) {
      const glow = this.add.image(cx, top + 400, ART.chargeGlow).setTint(0x8dff6a).setScale(scale * 1.3).setAlpha(0.6);
      this.tweens.add({ targets: glow, alpha: 0.35, duration: 1400, yoyo: true, repeat: -1 });
    }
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

    // Coming back and sharing (design doc, section 16): the food book and the
    // home tank on the left, the picture card on the right. A pink dot means
    // something new is waiting there.
    const side = (x, name, scene, dot) => {
      const b = addDrawingButton(this, cx + x, top + 610, name, 0.7, () => {
        sfx.tap();
        this.scene.start(scene, { back: 'TitleScene' });
      });
      if (dot) {
        const d = this.add.circle(cx + x + 32, top + 610 - 32, 11, 0xe0538a).setStrokeStyle(3, 0xffffff);
        this.tweens.add({ targets: d, scale: 1.25, duration: 600, yoyo: true, repeat: -1 });
      }
      return b;
    };
    side(-190, DRAW.buttonFoodBook, 'FoodBookScene', save.fresh.length > 0);
    side(-320, DRAW.buttonHomeTank, 'HomeTankScene', !metVisitorToday(save));
    side(320, DRAW.buttonCard, 'CardScene', false);

    // Anything new that hasn't had its pop-up yet (a rare morph, a fact card).
    this.time.delayedCall(400, () => showAnnouncements(this, loadSave, writeSave));

    // Play-testing shortcut (?show=juvenile or ?show=adult): just show that
    // size's growing-up celebration. Nothing is saved.
    const preview = STAGES.find((s) => s.id === data.growUpPreview);
    if (preview) {
      this.time.delayedCall(600, () => showGrowUp(this, {
        stage: preview, fromScale: scaleFor(preview.fromStep - 1), toScale: scaleFor(preview.fromStep),
      }));
    }

    // Music and sound on or off, bottom left.
    addSoundButtons(this);

    // The screen changed size (a phone was turned): lay it out again.
    onResize(this, () => this.scene.restart());
  }
}
