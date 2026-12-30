// BootScene.js: loads any real art that is ready, then draws placeholders
// for everything else, then opens the title screen.

import Phaser from 'phaser';
import { REAL_ART, ART } from '../art/artList.js';
import { makePlaceholders } from '../art/placeholders.js';
import { makeAxolotlTextures } from '../art/drawAxolotl.js';
import { loadSave } from '../systems/save.js';
import { queueManifest, queueDrawings, makeMissingDrawing } from '../art/drawings.js';

// Play-testing shortcut: add ?show=book (or tank, about, card) to the web
// address to open that screen straight away (or dress, for the dress-up screen,
// or growth, for its growth chart, or name, for the dress-up screen with the
// name box open). ?show=juvenile or ?show=adult plays that
// size's growing-up celebration over the title screen (just to look: nothing is saved).
// ?show=learn starts Learn to play (the same as its button on level 1's start screen).
// ?show=hide opens a practice tank hiding behind a plant, doing power gulps (nothing is saved).
// ?show=turtles follows a snapping turtle as it goes after food and the axolotl, its strikes and swim strokes slowed down to watch (nothing is saved).
// ?show=shrimp lines up every cherry shrimp color with a spiny shrimp, to look at (nothing is saved).
// ?show=hearts eats bad foods and gets bitten until the hearts run out, then wakes up (nothing is saved).
// ?show=sneak eats cherry shrimp one after another to show the sneak streak, its bonuses and milestones (nothing is saved).
// ?show=gills swims back and forth, sneaking slowly with the gills tucked back and the tail sweeping gently, then fast, then rests so the gills flick (nothing is saved).
// ?show=frenzy eats worms quickly to start a feeding frenzy, then lets it run out (nothing is saved).
// ?show=bubbletrap hides in a plant and blows trap bubbles at shrimp and worms, darting out to eat some (nothing is saved).
// ?show=dashhit big-darts into a snapping turtle from behind and below (it darkens), once head-on (a bite), then a third hit sends it away (nothing is saved).
// ?show=wiggle catches rare and super rare foods one after another to show the happy wiggles, growing a size every 6 (nothing is saved).
// ?show=clams sneaks up on a pearl clam from behind for its pearl, then shows it snapping shut at the front and when rushed, then a black pearl (nothing is saved).
// ?show=helmet shows the pirate chest bubbler at the foot of the shore: the axolotl catches the big
// bubble's helmet, climbs out, gets pinched by a crab until the helmet pops, then dries out and hops back in (nothing is saved).
// ?show=helmetwater catches the helmet and stays in the water: the 5-second count runs out and it pops (nothing is saved).
// ?show=far stands on the shore more than a screen from the water with no helmet and half a heart:
// the dry countdown runs out and the practice starts over, as the level would (nothing is saved).
// ?show=creep creeps up on a snapping turtle (its "?" fills slowly, from half as far), swims at it (the "?" fills fast),
// then creeps head-on at a cherry shrimp until it darts, then creeps in again and pounces on one with a tap (nothing is saved).
// ?show=levelgrow fills the energy bar to grow from half size to full in two steps, then a turtle swims off from it (nothing is saved).
// ?show=pounce darts at a cherry shrimp from close by: head-on with one tap (it darts away), head-on with a double tap
// (caught), and from its side with one tap (caught) (nothing is saved).
// ?show=controls shows each one-finger move with a pretend finger: hold far to swim, hold close to sneak,
// tap for a small dart, flick for a big dart, double-tap for a big dart, and a double tap without enough
// energy (just a wiggle); a label says what the game saw and how far each dart went (nothing is saved).
// (?show=sling, from before the slingshot was taken out, opens the same.)
// ?show=done opens the end-of-level screen, to try its home tank, play again and home buttons.
// ?show=art lays out every axolotl picture drawn from her drawings, in the saved look; tap for a random look (nothing is saved).
const SHORTCUTS = {
  book: 'FoodBookScene', tank: 'HomeTankScene', about: 'AboutScene', card: 'CardScene',
  dress: 'CustomizeScene', name: 'CustomizeScene', growth: 'CustomizeScene', juvenile: 'TitleScene', adult: 'TitleScene',
  hide: 'PlayScene', bubbletrap: 'PlayScene', turtles: 'PlayScene', learn: 'PlayScene', shrimp: 'PlayScene', hearts: 'PlayScene', sneak: 'PlayScene', frenzy: 'PlayScene', gills: 'PlayScene', dashhit: 'PlayScene', wiggle: 'PlayScene', clams: 'PlayScene',
  helmet: 'PlayScene', helmetwater: 'PlayScene', far: 'PlayScene', creep: 'PlayScene', pounce: 'PlayScene', levelgrow: 'PlayScene', controls: 'PlayScene', sling: 'PlayScene',
  done: 'CompleteScene', art: 'ArtSheetScene',
};
const SHORTCUT_DATA = {
  dress: { next: 'TitleScene' },
  name: { next: 'TitleScene', askName: true },
  growth: { next: 'TitleScene', tab: 'growth' },
  juvenile: { growUpPreview: 'juvenile' },
  adult: { growUpPreview: 'adult' },
  hide: { hidePreview: true },
  bubbletrap: { trapPreview: true },
  learn: { learn: true },
  turtles: { turtlePreview: true },
  shrimp: { shrimpPreview: true },
  hearts: { heartsPreview: true },
  sneak: { sneakPreview: true },
  frenzy: { frenzyPreview: true },
  gills: { gillsPreview: true },
  dashhit: { dashHitPreview: true },
  wiggle: { wigglePreview: true },
  clams: { clamPreview: true },
  helmet: { helmetPreview: true },
  helmetwater: { helmetWaterPreview: true },
  far: { farPreview: true },
  creep: { creepPreview: true },
  controls: { controlsPreview: true },
  pounce: { pouncePreview: true },
  levelgrow: { levelGrowPreview: true },
  sling: { controlsPreview: true }, // (the slingshot is gone: its old link shows the new controls)
  done: { seconds: 300, level: 1 },
};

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

    // The list of swap-in drawings (public/assets/drawings/manifest.json).
    queueManifest(this);
  }

  create() {
    // Now load every swap-in drawing the list names, then carry on.
    // (A missing or broken file just shows a "?" bubble instead.)
    if (queueDrawings(this) > 0) {
      this.load.once('complete', () => this.ready());
      this.load.start();
    } else {
      this.ready();
    }
  }

  ready() {
    makePlaceholders(this);
    makeMissingDrawing(this);
    // The axolotl is drawn in the look chosen on the customizing screen.
    makeAxolotlTextures(this, loadSave().look);
    const show = new URLSearchParams(window.location.search).get('show');
    this.scene.start(SHORTCUTS[show] || 'TitleScene', SHORTCUT_DATA[show] || {});
  }
}
