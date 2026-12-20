// growth.js: visible growth (design doc, section 16, "More fun", and section 5).
//
// The axolotl grows in small steps as it eats good foods (the numbers are in
// config.js, GROWTH). The steps make three sizes:
//   baby      steps 0-2   where everyone starts
//   juvenile  steps 3-5   unlocks the super dash: tap dashes and slingshot dashes go farther
//   adult     step 6      fully grown; unlocks the big gulp: suction reaches farther
// Reaching a new size plays a little celebration (ui/growUp.js), and the
// dress-up screen's growth chart shows all three.
//
// Plain functions on the save object (see save.js), with no Phaser, so they're
// easy to test. They change the save; the caller writes it.

import { GROWTH } from '../config.js';

export const LAST_STEP = GROWTH.scales.length - 1;

// The three sizes. badge and picture are swap-in drawings (public/assets/drawings/).
export const STAGES = [
  { id: 'baby', name: 'Baby', fromStep: 0, badge: 'Growth_Stage_Baby' },
  // world: how the tank treats it at this size (design doc, section 16, "Visible growth").
  { id: 'juvenile', name: 'Juvenile', fromStep: GROWTH.juvenileFrom, badge: 'Growth_Stage_Juvenile', move: 'superDash',
    world: 'Turtles give up sooner' },
  { id: 'adult', name: 'Adult', fromStep: GROWTH.adultFrom, badge: 'Growth_Stage_Adult', move: 'bigGulp',
    world: 'Turtles leave you alone' },
];

// The moves a new size unlocks.
export const MOVES = {
  superDash: { id: 'superDash', name: 'Super dash!', picture: 'Growth_Move_SuperDash', how: 'Dashes go farther' },
  bigGulp: { id: 'bigGulp', name: 'Big gulp!', picture: 'Growth_Move_BigGulp', how: 'Sucks food in from farther' },
};

export function clampStep(step) {
  const n = Number.isFinite(step) ? Math.floor(step) : 0;
  return Math.max(0, Math.min(LAST_STEP, n));
}

// How big the axolotl is drawn at a step.
export function scaleFor(step) {
  return GROWTH.scales[clampStep(step)];
}

// Which size (0 baby, 1 juvenile, 2 adult) a step belongs to.
export function stageIndex(step) {
  const s = clampStep(step);
  let index = 0;
  STAGES.forEach((stage, i) => { if (s >= stage.fromStep) index = i; });
  return index;
}

export function stageFor(step) {
  return STAGES[stageIndex(step)];
}

// Good foods needed to grow from this step to the next (Infinity when fully grown).
export function foodForStep(step) {
  const s = clampStep(step);
  if (s >= LAST_STEP) return Infinity;
  const list = GROWTH.foodPerStep;
  return list[Math.min(s, list.length - 1)];
}

// Has the axolotl unlocked this move (by this step)?
export function hasMove(step, moveId) {
  return STAGES.slice(0, stageIndex(step) + 1).some((stage) => stage.move === moveId);
}

// How the unlocked moves change things, as multipliers (1 = no change).
export function moveBoosts(step) {
  const dash = hasMove(step, 'superDash') ? GROWTH.superDash : { dashTime: 1, launchTime: 1 };
  const gulp = hasMove(step, 'bigGulp') ? GROWTH.bigGulp : { reach: 1, pull: 1 };
  return { dashTime: dash.dashTime, launchTime: dash.launchTime, gulpReach: gulp.reach, gulpPull: gulp.pull };
}

// A good food was eaten. Returns what happened:
//   { grew: true/false, step, newStage: the size just reached (or null) }
// amount: how much this food counts (1; a bloodworm from a bundle of 2 or 3
// counts 1/2 or 1/3, so a whole bundle counts as one food).
export function eatGood(save, amount = 1) {
  const before = clampStep(save.growthStep);
  save.growthStep = before;
  if (before >= LAST_STEP) {
    save.foodTowardNext = 0;
    return { grew: false, step: before, newStage: null };
  }
  save.foodTowardNext = (Number.isFinite(save.foodTowardNext) ? save.foodTowardNext : 0) + amount;
  if (save.foodTowardNext < foodForStep(before) - 1e-6) return { grew: false, step: before, newStage: null };
  save.foodTowardNext = 0;
  save.growthStep = before + 1;
  const newStage = stageIndex(before + 1) !== stageIndex(before) ? stageFor(before + 1) : null;
  return { grew: true, step: before + 1, newStage };
}

// How far along it is toward the next size.
//   { stage: 0..2, eaten, needed, share (0..1), done (true when fully grown) }
export function stageProgress(save) {
  const step = clampStep(save.growthStep);
  const index = stageIndex(step);
  const next = STAGES[index + 1];
  if (!next) return { stage: index, eaten: 0, needed: 0, share: 1, done: true };
  let needed = 0;
  let eaten = 0;
  for (let s = STAGES[index].fromStep; s < next.fromStep; s++) {
    needed += foodForStep(s);
    if (s < step) eaten += foodForStep(s);
  }
  eaten += Math.max(0, Math.min(foodForStep(step) - 1, Math.floor((save.foodTowardNext || 0) + 1e-6)));
  return { stage: index, eaten, needed, share: needed ? eaten / needed : 1, done: false };
}

// Good foods in all from a baby to the start of each size (for the design doc and tests).
export function foodsToReach(stageId) {
  const stage = STAGES.find((s) => s.id === stageId);
  let total = 0;
  for (let s = 0; s < stage.fromStep; s++) total += foodForStep(s);
  return total;
}

// Saves made before the three sizes had five steps (sizes 0.5, 0.57, 0.64, 0.71
// and 0.78). Move each to the step nearest its size, so nobody shrinks, and a
// fully grown axolotl stays fully grown.
const OLD_TO_NEW = [0, 2, 3, 5, 6];
export const GROWTH_VERSION = 2;

export function upgradeGrowth(save, raw) {
  if (raw && raw.growthVersion === GROWTH_VERSION) return save;
  const old = Number.isFinite(save.growthStep) ? Math.max(0, Math.floor(save.growthStep)) : 0;
  save.growthStep = OLD_TO_NEW[Math.min(old, OLD_TO_NEW.length - 1)];
  const need = foodForStep(save.growthStep);
  const toward = Number.isFinite(save.foodTowardNext) ? save.foodTowardNext : 0;
  save.foodTowardNext = need === Infinity ? 0 : Math.max(0, Math.min(need - 1, toward));
  save.growthVersion = GROWTH_VERSION;
  return save;
}
