// soundButtons.js: the music and sound buttons on the title and pause screens
// (design doc, section 11, Volume and sound buttons).
//
// A music note turns the music on or off, and a speaker turns the action
// sounds on or off. A red slash shows when one is off. The choice is saved in
// the browser, so it stays the same next time.

import { ART } from '../art/artList.js';
import { settings, setMusicOn, setSfxOn, sfx } from '../systems/sounds.js';
import { onResize } from './layout.js';

const SIZE = 0.6;   // the buttons are smaller than the main ones
const GAP = 86;     // from one button's middle to the next

// Puts both buttons in the bottom-left corner of the scene's screen.
export function addSoundButtons(scene, depth = 100) {
  const make = (key, isOn, setOn) => {
    const button = scene.add.image(0, 0, key).setScale(SIZE).setDepth(depth)
      .setScrollFactor(0).setInteractive({ useHandCursor: true });
    const slash = scene.add.image(0, 0, ART.buttonOff).setScale(SIZE).setDepth(depth + 1)
      .setScrollFactor(0);
    const show = () => {
      slash.setVisible(!isOn());
      button.setAlpha(isOn() ? 1 : 0.75);
    };
    button.on('pointerdown', () => {
      setOn(!isOn());
      sfx.tap(); // silent when the sounds were just turned off
      show();
    });
    show();
    return [button, slash];
  };

  const music = make(ART.buttonMusic, () => settings.music, setMusicOn);
  const sound = make(ART.buttonSound, () => settings.sfx, setSfxOn);

  const place = (w, h) => {
    const y = h - 56;
    music.forEach((o) => o.setPosition(56, y));
    sound.forEach((o) => o.setPosition(56 + GAP, y));
  };
  place(scene.scale.width, scene.scale.height);
  onResize(scene, place);
}
