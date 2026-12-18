// save.js: keeps progress in the browser (localStorage), so it is still there
// next time. Nothing leaves the device. There is no data collection.

import { SAVE_KEY } from '../config.js';

const EMPTY = {
  growthStep: 0,       // how many growth steps the axolotl has taken
  foodTowardNext: 0,   // good foods eaten toward the next growth step
  levelsDone: [],      // finished level numbers, e.g. [1]
  bestTimes: {},       // best finish time per level, in seconds
  shinyFinds: 0,       // shiny things found on land, all time
  look: null,          // the axolotl's look from the customizing screen (null = not chosen yet)
  learnedToPlay: false, // been through Learn to play once (then the play button bounces instead)
};

export function loadSave() {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    if (!text) return { ...EMPTY };
    return { ...EMPTY, ...JSON.parse(text) };
  } catch (err) {
    // Private browsing or a broken save: just start fresh.
    return { ...EMPTY };
  }
}

export function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) {
    // If the browser won't save, the game still plays.
  }
}
