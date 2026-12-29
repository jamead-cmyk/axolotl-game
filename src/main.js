// main.js: the starting point of the game.
// It sets up Phaser and lists the scenes (screens) the game uses.

import Phaser from 'phaser';
import { SCREEN_W, SCREEN_H } from './config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import PlayScene from './scenes/PlayScene.js';
import PauseScene from './scenes/PauseScene.js';
import CompleteScene from './scenes/CompleteScene.js';
import CustomizeScene from './scenes/CustomizeScene.js';
import LevelStartScene from './scenes/LevelStartScene.js';
import FoodBookScene from './scenes/FoodBookScene.js';
import HomeTankScene from './scenes/HomeTankScene.js';
import AboutScene from './scenes/AboutScene.js';
import CardScene from './scenes/CardScene.js';
import ArtSheetScene from './scenes/ArtSheetScene.js';
import { setupFullscreen } from './ui/fullscreen.js';

const config = {
  type: Phaser.AUTO,          // use WebGL if the device has it, otherwise Canvas
  parent: 'game',             // the <div id="game"> in index.html
  backgroundColor: '#1b6f8a', // water blue
  width: SCREEN_W,            // the game is designed around 1280 x 720...
  height: SCREEN_H,
  scale: {
    // ...and EXPAND makes it fill the whole screen of any shape: it scales to
    // fit, then shows more of the level on a wider or taller screen instead
    // of adding black bars. The level camera follows the axolotl, so a wider
    // phone simply sees further ahead.
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 2,        // a second finger won't confuse the first
  },
  // The first scene in the list starts first.
  scene: [BootScene, TitleScene, CustomizeScene, LevelStartScene, PlayScene, PauseScene, CompleteScene,
    FoodBookScene, HomeTankScene, AboutScene, CardScene, ArtSheetScene],
};

const game = new Phaser.Game(config);

// While developing (npm run dev), the game is reachable from the browser console as window.game.
if (import.meta.env.DEV) window.game = game;

// The full-screen button in the top-right corner.
setupFullscreen();

// Play-testing shortcuts (?show=...): show any error on the page itself, so a
// test browser that can't open the console can still read it.
if (new URLSearchParams(window.location.search).has('show')) {
  const showError = (text) => {
    const box = document.createElement('pre');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;left:8px;bottom:8px;max-width:90vw;max-height:40vh;overflow:auto;'
      + 'background:#300;color:#fdd;font:12px monospace;padding:6px;z-index:9999;white-space:pre-wrap';
    box.textContent = text;
    document.body.appendChild(box);
  };
  window.addEventListener('error', (e) => showError(`${e.message}\n${e.error && e.error.stack ? e.error.stack : ''}`));
  window.addEventListener('unhandledrejection', (e) => showError(`Promise: ${e.reason && (e.reason.stack || e.reason)}`));
}
