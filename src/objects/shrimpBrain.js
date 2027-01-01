// shrimpBrain.js: how the two shrimp move (design doc, section 4, "Shrimp").
//
// A shrimp watches what's in front of its face. When the axolotl comes at it
// head-on, it flicks its tail and shoots BACKWARD, tail first, like a real
// shrimp. Coming up from behind or from the side doesn't startle it.
//
// Being fair to a 9-year-old:
//   - It notices a head-on approach (SHRIMP.noticeRadius) well before the food
//     would be sucked in (EAT.suctionRadius), so suction never grabs one from
//     the front.
//   - After a dart it rests a moment before it can dart again.
//   - It never turns around on its own while the axolotl is close, so a
//     player sneaking up from behind isn't suddenly faced.
//
// Two ways of living:
//   walker - on the sand: walks slowly, picking at the sand, turning back now and then
//   hover  - placed up in the water: hovers and paddles slowly back and forth
//
// No Phaser here (plain math), so it can be tested on its own.

import { SHRIMP, SNEAK } from '../config.js';

// How high its middle sits above the sand (a bigger shrimp stands a little higher).
function standOf(item) {
  return (item.info && item.info.stand) || SHRIMP.standHeight;
}

function rand(a, b) {
  return a + Math.random() * (b - a);
}

// Set up a food item as a shrimp. floorY: the sand's height under its spot.
export function initShrimp(item, floorY) {
  item.walker = item.home.y > floorY - 50;
  item.dir = Math.random() < 0.5 ? 1 : -1;   // 1 = facing right, -1 = facing left
  item.dirShown = item.dir;                  // eases toward dir, so a turn isn't a snap
  item.tilt = 0;                             // leans with the slope of the sand
  item.dartVel = { x: 0, y: 0 };
  item.dartLeft = 0;                         // seconds left in the current dart
  item.rest = 0;                             // seconds before it can dart again
  item.turnIn = rand(SHRIMP.turnEvery[0], SHRIMP.turnEvery[1]);
  item.hoverY = item.home.y;
  if (item.walker) item.pos.y = floorY - standOf(item);
}

// After being eaten and coming back.
export function resetShrimp(item, floorY) {
  item.dartVel.x = 0;
  item.dartVel.y = 0;
  item.dartLeft = 0;
  item.rest = 0;
  item.pos.x = item.home.x;
  item.pos.y = item.walker ? floorY - standOf(item) : item.home.y;
  item.hoverY = item.home.y;
}

// Which way its head points, as a unit vector.
export function headingOf(item) {
  return { x: item.dir * Math.cos(item.tilt), y: item.dir * Math.sin(item.tilt) };
}

// How far off the shrimp's face this point is, in degrees: 0 right in front
// of its face, 90 at its side, 180 right behind it.
export function angleOffFace(item, point) {
  const dx = point.x - item.pos.x;
  const dy = point.y - item.pos.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const h = headingOf(item);
  const c = Math.max(-1, Math.min(1, (dx * h.x + dy * h.y) / d));
  return (Math.acos(c) * 180) / Math.PI;
}

// Is this point (the axolotl's mouth) in front of the shrimp's face?
export function inFrontOfShrimp(item, mouth) {
  const dx = mouth.x - item.pos.x;
  const dy = mouth.y - item.pos.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const h = headingOf(item);
  return (dx * h.x + dy * h.y) / d >= Math.cos((SHRIMP.frontAngle * Math.PI) / 180);
}

// Is the axolotl's mouth coming at this shrimp head-on?
//   mouth: {x, y}; axVel: the axolotl's velocity {x, y}; reach: grows with the axolotl
export function seesHeadOn(item, mouth, axVel, reach = 1) {
  const dx = mouth.x - item.pos.x;
  const dy = mouth.y - item.pos.y;
  const d = Math.hypot(dx, dy) || 0.001;
  if (d > SHRIMP.noticeRadius * reach) return false;
  const h = headingOf(item);
  const ahead = (dx * h.x + dy * h.y) / d;      // 1 = straight in front, -1 = straight behind
  if (ahead < Math.cos((SHRIMP.frontAngle * Math.PI) / 180)) return false;
  const closing = -(axVel.x * dx + axVel.y * dy) / d; // > 0: coming toward it
  return closing > SHRIMP.minApproach || d < SHRIMP.closeRadius * reach;
}

// Start a dart: backward along its body, nudged a little away from the axolotl's mouth.
export function startDart(item, mouth) {
  const dx = mouth.x - item.pos.x;
  const dy = mouth.y - item.pos.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const h = headingOf(item);
  let ux = -h.x * 0.75 - (dx / dist) * 0.25;
  let uy = -h.y * 0.75 - (dy / dist) * 0.25;
  const len = Math.hypot(ux, uy) || 1;
  item.dartVel.x = (ux / len) * SHRIMP.dartSpeed;
  item.dartVel.y = (uy / len) * SHRIMP.dartSpeed;
  item.dartLeft = SHRIMP.dartTime;
  item.rest = SHRIMP.dartTime + SHRIMP.restAfterDart;
}

// Move one shrimp for one frame. Returns true on the frame a dart starts.
//   env: { mouth, axVel, reach, sneaking, now, floorAt(x), waterY, minX, maxX }
export function updateShrimp(item, dt, time, env) {
  const p = item.pos;
  let darted = false;
  item.rest = Math.max(0, item.rest - dt);

  const dx = env.mouth.x - p.x;
  const dy = env.mouth.y - p.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const axolotlNear = dist < SHRIMP.noticeRadius * env.reach * 1.4;

  // ----- the tail flick -----
  // A sneaking axolotl gets closer before it's noticed (SNEAK.shrimpNotice),
  // and a pounce freezes it until it's caught (design doc, section 2, "Sneak").
  const notice = env.sneaking ? env.reach * SNEAK.shrimpNotice : env.reach;
  const pounced = item.pouncedUntil && env.now < item.pouncedUntil;
  if (item.dartLeft <= 0 && item.rest <= 0 && !pounced && seesHeadOn(item, env.mouth, env.axVel, notice)) {
    const h = headingOf(item);
    // Backward along its body, nudged a little away from the axolotl.
    let ux = -h.x * 0.75 - (dx / dist) * 0.25;
    let uy = -h.y * 0.75 - (dy / dist) * 0.25;
    const len = Math.hypot(ux, uy) || 1;
    ux /= len;
    uy /= len;
    item.dartVel.x = ux * SHRIMP.dartSpeed;
    item.dartVel.y = uy * SHRIMP.dartSpeed;
    item.dartLeft = SHRIMP.dartTime;
    item.rest = SHRIMP.dartTime + SHRIMP.restAfterDart;
    darted = true;
  }

  if (item.dartLeft > 0) {
    item.dartLeft -= dt;
    p.x += item.dartVel.x * dt;
    p.y += item.dartVel.y * dt;
    const slow = Math.exp(-SHRIMP.dartSlowdown * dt);
    item.dartVel.x *= slow;
    item.dartVel.y *= slow;
    if (!item.walker) item.hoverY = p.y;
  } else if (item.walker) {
    // ----- walking on the sand -----
    item.turnIn -= dt;
    const farOut = (p.x - item.home.x) * item.dir > SHRIMP.paceRange;
    const atWall = (p.x < env.minX + 10 && item.dir < 0) || (p.x > env.maxX - 10 && item.dir > 0);
    if ((item.turnIn <= 0 || farOut || atWall) && !axolotlNear) {
      item.dir = -item.dir;
      item.turnIn = rand(SHRIMP.turnEvery[0], SHRIMP.turnEvery[1]);
    }
    // Walk in little steps, stopping to pick at the sand.
    const stepping = Math.sin(time * 1.7 + item.phase) > -0.2;
    if (stepping && !atWall) p.x += item.dir * SHRIMP.walkSpeed * dt;
    // Settle back down onto the sand after a dart.
    const ground = env.floorAt(p.x) - standOf(item);
    if (p.y < ground) p.y = Math.min(ground, p.y + 70 * dt);
    else p.y = ground;
  } else {
    // ----- hovering in the water -----
    item.turnIn -= dt;
    const farOut = (p.x - item.home.x) * item.dir > SHRIMP.paceRange * 0.6;
    if ((item.turnIn <= 0 || farOut) && !axolotlNear) {
      item.dir = -item.dir;
      item.turnIn = rand(SHRIMP.turnEvery[0], SHRIMP.turnEvery[1]);
    }
    p.x += item.dir * SHRIMP.walkSpeed * 0.7 * dt;
    const bob = item.hoverY + Math.sin(time * 1.3 + item.phase) * 5;
    p.y += (bob - p.y) * Math.min(1, 1.2 * dt);
    // Drift back toward its own height after a dart.
    item.hoverY += (item.home.y - item.hoverY) * Math.min(1, 0.4 * dt);
  }

  // ----- stay in the tank -----
  if (p.x < env.minX) { p.x = env.minX; item.dartVel.x = Math.max(0, item.dartVel.x); }
  if (p.x > env.maxX) { p.x = env.maxX; item.dartVel.x = Math.min(0, item.dartVel.x); }
  const top = env.waterY + 30;
  const bottom = env.floorAt(p.x) - standOf(item);
  if (p.y < top) { p.y = top; item.dartVel.y = Math.max(0, item.dartVel.y); }
  if (p.y > bottom) { p.y = bottom; item.dartVel.y = Math.min(0, item.dartVel.y); }
  if (!item.walker) item.hoverY = Math.min(Math.max(item.hoverY, top), bottom);

  // ----- lean with the sand -----
  if (item.walker && p.y >= bottom - 1) {
    const slope = (env.floorAt(p.x + 6) - env.floorAt(p.x - 6)) / 12;
    item.tilt += (Math.atan(slope) - item.tilt) * Math.min(1, 6 * dt);
  } else {
    item.tilt += (0 - item.tilt) * Math.min(1, 4 * dt);
  }
  item.dirShown += (item.dir - item.dirShown) * Math.min(1, 9 * dt);
  return darted;
}
