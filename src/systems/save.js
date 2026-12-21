// save.js: keeps progress in the browser (localStorage), so it is still there
// next time. Nothing leaves the device. There is no data collection.

import { SAVE_KEY } from '../config.js';
import { upgradeGrowth, clampStep, GROWTH_VERSION } from './growth.js';

const EMPTY = {
  growthStep: 0,       // how many growth steps the axolotl has taken (see systems/growth.js)
  foodTowardNext: 0,   // good foods eaten toward the next growth step
  growthVersion: GROWTH_VERSION, // older saves had five steps; loadSave moves them to the new ones
  levelsDone: [],      // finished level numbers, e.g. [1]
  bestTimes: {},       // best finish time per level, in seconds
  shinyFinds: 0,       // shiny things found on land, all time
  look: null,          // the axolotl's look from the customizing screen (null = not chosen yet)
  learnedToPlay: false, // been through Learn to play once (then the play button bounces instead)
  // Coming back and sharing (design doc, section 16). See systems/progress.js.
  name: '',            // the axolotl's name (dress-up screen); '' means not named yet, shown as Albus; stays on this device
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
  sneakBest: 0,        // the longest sneak streak ever: cherry shrimp eaten in a row without startling one (systems/sneak.js)
  announce: [],        // new things still to show in a pop-up: { kind: 'morph' | 'fact' | 'decor', id }
  // Each level's shiny things to collect (design doc, section 16, "Pearl clams"; systems/pearls.js).
  treasures: {},       // level number -> which of its shiny things are found, e.g. { 1: [0, 2] } (pearls 1 and 3)
  blackPearls: 0,      // black pearls found, all time, across every level
};

// The name a player's axolotl gets until they pick one (design doc, section 7).
export const DEFAULT_NAME = 'Albus';

// The player's axolotl's name: the one they picked, or Albus if they haven't.
// Use this everywhere the game names the player's axolotl.
export function axolotlName(save) {
  const name = save && typeof save.name === 'string' ? save.name.trim() : '';
  return name || DEFAULT_NAME;
}

// "Albus's", "Noodle's": for words like "Albus's home tank".
export function axolotlNames(save) {
  return `${axolotlName(save)}'s`;
}

export function loadSave() {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    if (!text) return tidy({ ...EMPTY });
    const raw = JSON.parse(text);
    return tidy(upgradeGrowth({ ...EMPTY, ...raw }, raw));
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
  if (!Number.isFinite(save.sneakBest) || save.sneakBest < 0) save.sneakBest = 0;
  if (!Number.isFinite(save.blackPearls) || save.blackPearls < 0) save.blackPearls = 0;
  save.growthStep = clampStep(save.growthStep);
  if (!Number.isFinite(save.foodTowardNext) || save.foodTowardNext < 0) save.foodTowardNext = 0;
  return save;
}

export function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) {
    // If the browser won't save, the game still plays.
  }
}
