// progress.js: the rules for collecting (design doc, section 16, "Coming back").
// Plain functions on the save object (see save.js), with no Phaser, so they're
// easy to test. They change the save; the caller writes it.
//
//   - Food book: good and rare foods go in when eaten; bad foods when seen up close.
//   - Rare foods: one turns up now and then, and always after a while without one.
//   - Decorations: one gift bubble hides in each level run until all are found.
//   - Daily visitor: one per calendar day (the same for everyone), no streaks.
//   - Rare morphs: earned by milestones.
//   - Fact cards: one new card each time a level is finished, plus milestone cards.
//   - Sneak streak rewards: see sneak.js.

import {
  GOOD_FOODS, BAD_FOODS, RARE_FOODS, RARE_FOOD_IDS, RARE_SHRIMP_IDS, DECORATIONS, VISITORS, RARE_MORPHS, FACTS,
} from '../content/collection.js';
import { RARE } from '../config.js';

// The date on this device as "2026-12-19" (local time, so a new day starts at midnight).
export function dayKey(date = new Date()) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

// Today's visitor: picked from the date, so it's the same all day (and the same
// on every device), and it changes at midnight.
export function visitorFor(key = dayKey()) {
  // Days in a row never repeat: step through the list one visitor per day.
  const [y, mo, d] = key.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(y, mo - 1, d) / 86400000);
  return VISITORS[((dayNumber % VISITORS.length) + VISITORS.length) % VISITORS.length];
}

export function metVisitorToday(save, key = dayKey()) {
  const v = visitorFor(key);
  return Boolean(save.visitors[v.id]);
}

function addFresh(save, id) {
  if (!save.fresh.includes(id)) save.fresh.push(id);
}

// A good or rare food was eaten. Returns true the first time ever.
export function recordEaten(save, type) {
  const first = !save.book[type];
  save.book[type] = (save.book[type] || 0) + 1;
  if (first) addFresh(save, type);
  return first;
}

// A bad food was seen up close. Returns true the first time.
export function recordSeen(save, type) {
  if (save.seen[type]) return false;
  save.seen[type] = true;
  addFresh(save, type);
  return true;
}

// Is a food book entry found yet?
export function isFound(save, id) {
  if (BAD_FOODS.some((f) => f.id === id)) return Boolean(save.seen[id] || save.book[id]);
  if (VISITORS.some((v) => v.id === id)) return Boolean(save.visitors[id]);
  if (FACTS.some((f) => f.id === id)) return save.facts.includes(id);
  if (id === 'shiny') return save.shinyFinds > 0 || Boolean(save.book.shiny);
  return Boolean(save.book[id]);
}

// How many of the food pages (good, don't eat, rare) are found, out of how many.
export function bookCount(save) {
  const all = [...GOOD_FOODS, ...BAD_FOODS, ...RARE_FOODS];
  return { found: all.filter((e) => isFound(save, e.id)).length, total: all.length };
}

// Which rare food (if any) turns up in this level run. rand: a 0..1 random function.
export function rareForRun(save, rand = Math.random) {
  const due = save.playSinceRare >= RARE.guaranteeAfter;
  if (!due && rand() >= RARE.chance) return null;
  const notFound = RARE_FOOD_IDS.filter((id) => !save.book[id]);
  const pool = notFound.length ? notFound : RARE_FOOD_IDS;
  return pool[Math.floor(rand() * pool.length) % pool.length];
}

// Seconds of level play go toward the guaranteed rare find.
export function addPlayTime(save, seconds) {
  save.playSinceRare = Math.min(RARE.guaranteeAfter * 2, save.playSinceRare + seconds);
}

export function rareEaten(save) {
  save.playSinceRare = 0;
}

// The decoration a gift bubble holds this run (null once all are found).
export function giftForRun(save, rand = Math.random) {
  const left = DECORATIONS.filter((d) => !d.sneak && !d.pearls && !save.decor.includes(d.id));
  if (!left.length) return null;
  return left[Math.floor(rand() * left.length) % left.length].id;
}

export function awardDecor(save, id) {
  if (save.decor.includes(id)) return false;
  save.decor.push(id);
  return true;
}

// Meet today's visitor in the home tank. Returns true the first time ever.
export function meetVisitor(save, id, key = dayKey()) {
  if (save.visitors[id]) return false;
  save.visitors[id] = key;
  addFresh(save, id);
  return true;
}

// Unlock the next fact card (after finishing a level). Returns its id, or null.
export function unlockNextFact(save) {
  const next = FACTS.find((f) => !f.milestone && !save.facts.includes(f.id));
  if (!next) return null;
  save.facts.push(next.id);
  addFresh(save, next.id);
  return next.id;
}

// Unlock one particular fact card (a milestone card). Returns true the first time.
export function unlockFact(save, id) {
  if (save.facts.includes(id) || !FACTS.some((f) => f.id === id)) return false;
  save.facts.push(id);
  addFresh(save, id);
  return true;
}

// The rules for the rare morphs.
const EARN = {
  piebald: (s) => s.levelsDone.includes(1),
  gfp: (s) => [...RARE_FOOD_IDS, ...RARE_SHRIMP_IDS].some((id) => s.book[id]),
  mosaic: (s) => Object.keys(s.visitors).length >= 3,
  firefly: (s) => (s.sneakBest || 0) >= 10,
};

// Earn any rare morphs whose rule is now met. Returns the newly earned ids.
export function checkMorphs(save) {
  const earned = [];
  for (const m of RARE_MORPHS) {
    if (!save.morphs.includes(m.id) && EARN[m.id] && EARN[m.id](save)) {
      save.morphs.push(m.id);
      earned.push(m.id);
    }
  }
  return earned;
}
