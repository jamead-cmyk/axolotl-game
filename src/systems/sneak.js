// sneak.js: the sneak streak (design doc, section 16, "Sneaking up on shrimp").
// Plain functions with no Phaser, so they're easy to test.
//
//   - The streak counts cherry shrimp (any color) eaten in a row in one level
//     run without startling one. Startling a cherry shrimp (it darts away from a
//     head-on approach) ends it. Each level run starts at zero.
//   - From 5 in a row on, every streak shrimp is a little bonus: a quarter heart
//     back and a bit of extra energy.
//   - Every 5 in a row (5, 10, 15, ...) is a big moment: a whole heart back,
//     more energy, a banner and a fanfare. The first time ever the streak
//     reaches 5, 10, 15 and 20, it also unlocks something to keep (SNEAK_UNLOCKS).
//   - The best streak ever is saved (save.sneakBest).

import { SNEAK } from '../config.js';

// What each milestone unlocks the first time it's reached.
//   decor: a decoration for the home tank; morph: a rare morph (earned through
//   progress.js's checkMorphs, which reads save.sneakBest); fact: a fact card.
export const SNEAK_UNLOCKS = [
  { at: 5, kind: 'decor', id: 'chollaWood' },
  { at: 10, kind: 'morph', id: 'firefly' },
  { at: 15, kind: 'fact', id: 'shrimpFlick' },
  { at: 20, kind: 'decor', id: 'goldShrimp' },
];

export function isMilestone(count) {
  return count > 0 && count % SNEAK.milestoneEvery === 0;
}

// A cherry shrimp was eaten while the streak was `count`. Returns what happens:
//   { count, bonus, milestone, unlock, best }
//   bonus: the small streak bonus (5 in a row and up, milestones included)
//   milestone: a multiple of 5
//   unlock: the SNEAK_UNLOCKS entry reached for the first time ever, or null
// It updates save.sneakBest; the caller writes the save.
export function sneakShrimpEaten(save, count) {
  const next = count + 1;
  const before = save.sneakBest || 0;
  if (next > before) save.sneakBest = next;
  const unlock = next > before ? SNEAK_UNLOCKS.find((u) => u.at === next) || null : null;
  return {
    count: next,
    bonus: next >= SNEAK.bonusFrom,
    milestone: isMilestone(next),
    unlock,
    best: save.sneakBest,
  };
}
