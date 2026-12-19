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
  // Coming back and sharing (design doc, section 16). See systems/progress.js.
  name: '',            // the axolotl's name (dress-up screen); stays on this device
  book: {},            // food type -> how many eaten (good and rare foods)
  seen: {},            // bad food type -> true once seen up close
  decor: [],           // decorations found (ids from content/collection.js)
  tank: [],            // decorations placed in the home tank: { id, x, y }
  visitors: {},        // daily visitor id -> the date first met ("2026-12-19")
  morphs: [],          // rare morphs earned
  facts: [],           // fact cards unlocked
  fresh: [],           // food book entries found since the book was last opened
  playSinceRare: 0,    // seconds of level play since the last rare food
  cardFrame: 0,        // the frame last picked for the picture card
  announce: [],        // new things still to show in a pop-up: { kind: 'morph' | 'fact' | 'decor', id }
};

export function loadSave() {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    if (!text) return tidy({ ...EMPTY });
    return tidy({ ...EMPTY, ...JSON.parse(text) });
  } catch (err) {
    // Private browsing or a broken save: just start fresh.
    return tidy({ ...EMPTY });
  }
}

// Give each save its own lists and objects (never shared with EMPTY), and
// replace anything broken with an empty one.
function tidy(save) {
  for (const key of Object.keys(EMPTY)) {
    const empty = EMPTY[key];
    if (Array.isArray(empty)) save[key] = Array.isArray(save[key]) ? [...save[key]] : [];
    else if (empty && typeof empty === 'object') {
      save[key] = save[key] && typeof save[key] === 'object' && !Array.isArray(save[key]) ? { ...save[key] } : {};
    }
  }
  if (typeof save.name !== 'string') save.name = '';
  if (!Number.isFinite(save.playSinceRare)) save.playSinceRare = 0;
  return save;
}

export function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) {
    // If the browser won't save, the game still plays.
  }
}
