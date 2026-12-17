// main.js: the starting point of the game.
// It sets up Phaser and lists the scenes (screens) the game uses.

import Phaser from 'phaser';
import PlayScene from './scenes/PlayScene.js';

const config = {
  type: Phaser.AUTO,          // use WebGL if the device has it, otherwise Canvas
  parent: 'game',             // the <div id="game"> in index.html
  backgroundColor: '#1b6f8a', // water blue
  width: 1280,                // the game is designed at 1280 x 720...
  height: 720,
  scale: {
    mode: Phaser.Scale.FIT,               // ...and shrinks or grows to fit any screen
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [PlayScene],         // add new scenes to this list, e.g. [TitleScene, PlayScene]
};

new Phaser.Game(config);
