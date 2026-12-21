// frenzy.js: the feeding frenzy (design doc, section 16, "Feeding frenzy").
// Plain functions with no Phaser, so they're easy to test.
//
//   - Good foods eaten one after another, each within 2.5 seconds of the last,
//     make a chain. A chain of 5 starts a frenzy. Each step of the chain plays
//     a rising sound, and the frenzy starts with a payoff sound.
//   - A frenzy lasts 4 seconds, plus 1 second for each good food eaten during
//     it (never more than 6 seconds left). While it lasts, moves that cost
//     energy are free, the gulp sucks good food in from 20% farther, and the
//     axolotl moves 20% faster. Food gives the usual energy and growth.
//   - Eating a bad food starts the chain over (a frenzy already going keeps going).
//   - When a frenzy ends, the chain starts from zero again.

import { FRENZY } from '../config.js';

export function newFrenzy() {
  return { chain: 0, lastEat: -Infinity, until: -Infinity };
}

export function frenzyActive(f, now) {
  return now < f.until;
}

// Seconds of frenzy left (0 when there's none).
export function frenzyLeft(f, now) {
  return Math.max(0, f.until - now);
}

// A good food was eaten at `now` (seconds). Returns { active, started, chain }:
// active: a frenzy is on (or just started); started: this food started it;
// chain: how long the chain is with this food (1 to 5; 0 during a frenzy).
export function frenzyEat(f, now) {
  if (frenzyActive(f, now)) {
    f.until = Math.min(f.until + FRENZY.addPerFood, now + FRENZY.maxLeft);
    f.lastEat = now;
    return { active: true, started: false, chain: 0 };
  }
  f.chain = now - f.lastEat <= FRENZY.chainGap ? f.chain + 1 : 1;
  f.lastEat = now;
  const chain = f.chain;
  if (chain >= FRENZY.startAt) {
    f.chain = 0;
    f.until = now + FRENZY.seconds;
    return { active: true, started: true, chain };
  }
  return { active: false, started: false, chain };
}

// A bad food was eaten: the chain starts over.
export function frenzyBadFood(f) {
  f.chain = 0;
  f.lastEat = -Infinity;
}

// End a frenzy right away (the level is over).
export function frenzyStop(f) {
  f.until = -Infinity;
  f.chain = 0;
}
