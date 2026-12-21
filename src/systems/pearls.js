// pearls.js: each level's shiny things to collect (design doc, section 16,
// "Pearl clams"). Plain functions on the save object, with no Phaser, so they're
// easy to test. They change the save; the caller writes it.
//
//   - Each level has its own kind of shiny thing (levels.js, treasure): pearls in
//     the aquarium, something else in later levels. Level 1 hides 3 pearls, one in
//     each of its pearl clams. Each one found is kept for good (like a star coin),
//     so they can be found over several runs.
//   - Finding all of a level's shiny things earns a decoration for the home tank
//     (for the aquarium, a pearl clam).
//   - Now and then a rare black-pearl clam turns up (CLAM.blackChance per run).
//     Black pearls add to one running tally across every level and run; the
//     third earns a black pearl clam for the home tank. The tally keeps counting.

import { LEVELS, levelInfo } from '../levels/levels.js';
import { CLAM } from '../config.js';
import { awardDecor } from './progress.js';

// The level's shiny thing ({ id, name, names, picture, goal, unlock }), or null.
export function treasureOf(levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  return (level && level.treasure) || null;
}

// Which of the level's shiny things are found: [true, false, true].
export function treasureSlots(save, levelId) {
  const t = treasureOf(levelId);
  if (!t) return [];
  const found = new Set((save.treasures && save.treasures[levelId]) || []);
  return Array.from({ length: t.goal }, (_, i) => found.has(i));
}

export function treasureCount(save, levelId) {
  return treasureSlots(save, levelId).filter(Boolean).length;
}

// One of the level's shiny things was found (slot: 0, 1, 2...). Returns
//   { isNew, count, goal, done, unlock }
//   isNew: this one wasn't found before; done: all are found now;
//   unlock: the decoration earned just now (the first time all are found), or null.
export function takeTreasure(save, levelId, slot) {
  const t = treasureOf(levelId);
  if (!t) return { isNew: false, count: 0, goal: 0, done: false, unlock: null };
  if (!save.treasures || typeof save.treasures !== 'object') save.treasures = {};
  const list = Array.isArray(save.treasures[levelId]) ? save.treasures[levelId] : [];
  const isNew = slot != null && slot >= 0 && slot < t.goal && !list.includes(slot);
  if (isNew) list.push(slot);
  save.treasures[levelId] = list;
  const count = list.length;
  const done = count >= t.goal;
  const unlock = done && t.unlock && awardDecor(save, t.unlock) ? t.unlock : null;
  return { isNew, count, goal: t.goal, done, unlock };
}

// A black pearl was found. Returns { count, unlock }: unlock is 'blackPearlClam'
// the first time the tally reaches CLAM.blackGoal.
export function takeBlackPearl(save) {
  save.blackPearls = (save.blackPearls || 0) + 1;
  const unlock = save.blackPearls >= CLAM.blackGoal && awardDecor(save, 'blackPearlClam') ? 'blackPearlClam' : null;
  return { count: save.blackPearls, unlock };
}

// Does a rare black-pearl clam turn up in this level run?
export function blackClamThisRun(rand = Math.random) {
  return rand() < CLAM.blackChance;
}

// Every level's progress, for the home tank: [{ id, name, treasure, slots }].
export function allTreasures(save) {
  return LEVELS.filter((l) => l.treasure).map((l) => ({
    id: l.id, name: levelInfo(l.id).name, treasure: l.treasure, slots: treasureSlots(save, l.id),
  }));
}
