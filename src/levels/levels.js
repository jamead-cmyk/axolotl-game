// levels.js: the list of levels, in order, and which one to play next
// (design doc, section 16, "Coming back": finish a level, visit the home tank,
// continue to the next level).
//
// Only level 1 is built so far. Add each new level here as it's made; the
// home tank's Continue button and the level start screen read this list.

// Each level has its own shiny thing to collect (design doc, section 16, "Pearl
// clams"): pearls in the aquarium, something else in later levels. Finding all
// of them (goal) earns a decoration for the home tank (unlock, an id from
// content/collection.js). The level's own file says where they hide.
//   id: what it is (systems/pearls.js); picture: its swap-in drawing;
//   name / names: one, and more than one.
export const LEVELS = [
  {
    id: 1,
    name: 'The Aquarium',
    treasure: { id: 'pearl', name: 'pearl', names: 'pearls', picture: 'Find_Pearl', goal: 3, unlock: 'clam' },
  },
];

export function levelInfo(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}

// The level to play next: the first one not finished yet. Once every level is
// finished, the last one (so Continue still has somewhere to go).
export function nextLevel(save) {
  const done = new Set(save.levelsDone || []);
  const next = LEVELS.find((l) => !done.has(l.id));
  return next ? next.id : LEVELS[LEVELS.length - 1].id;
}

// True once every level there is has been finished (Continue then means "play again").
export function allLevelsDone(save) {
  const done = new Set(save.levelsDone || []);
  return LEVELS.every((l) => done.has(l.id));
}
