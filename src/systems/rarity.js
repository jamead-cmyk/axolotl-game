// rarity.js: how rare a catch is, for the happy wiggle (design doc, section 16,
// "Happy wiggle"). Pure rules, no drawing.
//
//   rare       a rare food (it has info.rare): a happy little wiggle
//   superRare  a rare food whose chance of turning up is under WIGGLE.superRareBelow
//              (1%): an extra special wiggle
//
// The chance of turning up is worked out from the same numbers the game uses
// to make them appear, so if those change, the wiggles follow:
//   blue, yellow, green cherry shrimp: SHRIMP.rareColorChance each, every time a
//     cherry shrimp appears (0.4%), so super rare
//   the six very rare morphs (orange sakura, black rose, chocolate, snowball,
//     red rili, carbon rili): SHRIMP.veryRareColorChance each (0.1%), so super rare
//   golden bloodworm, blackworm, daphnia: RARE.chance per level run, split
//     between the three (about 12% each), so rare
//   black pearl (from a rare black-pearl clam, design doc section 16, "Pearl
//     clams"): CLAM.blackChance per level run (20%), so rare. White pearls aren't
//     rare catches: three are in every run, like the gift bubble.
// A new rare food can give its own chance as info.odds (0 to 1); one with none
// counts as rare.

import { SHRIMP, RARE, WIGGLE, CLAM } from '../config.js';
import { RARE_FOOD_IDS } from '../content/collection.js';

const RARE_COLORS = ['blueCherryShrimp', 'yellowCherryShrimp', 'greenCherryShrimp'];
const VERY_RARE_COLORS = ['orangeCherryShrimp', 'blackRoseShrimp', 'chocolateShrimp',
  'snowballShrimp', 'redRiliShrimp', 'carbonRiliShrimp'];

// The chance (0 to 1) that this food turns up, or null if it isn't known.
export function chanceOf(type, info = {}) {
  if (typeof info.odds === 'number') return info.odds;
  if (RARE_COLORS.includes(type)) return SHRIMP.rareColorChance;
  if (VERY_RARE_COLORS.includes(type)) return SHRIMP.veryRareColorChance;
  if (RARE_FOOD_IDS.includes(type)) return RARE.chance / RARE_FOOD_IDS.length;
  if (type === 'blackPearl') return CLAM.blackChance;
  return null;
}

// 'superRare', 'rare', or null (not a rare catch: common foods, bad foods,
// the shiny marble on the dock and gift bubbles, which turn up every run).
export function catchRarity(type, info = {}) {
  if (!info.rare || !info.good || info.gift) return null;
  const chance = chanceOf(type, info);
  return chance !== null && chance < WIGGLE.superRareBelow ? 'superRare' : 'rare';
}
