// clamBrain.js: how a pearl clam behaves (design doc, section 16, "Pearl clams").
//
// A clam sits on the sand with its opening facing one way (dir 1 = right,
// -1 = left); its hinge is at the back. It opens and closes on its own, every
// 7 to 15 seconds (CLAM.closedTime and CLAM.openTime). Each time it opens there's
// a chance (CLAM.pearlChance) that it opens all the way and shows its pearl;
// otherwise it opens partway, so only its colorful lips show.
//
// Taking the pearl is about sneaking:
//   - Come at it from the front (the way its opening faces) and it snaps shut.
//   - Rush in (faster than CLAM.sneakSpeed, from any side, a dash included) and
//     it snaps shut before you get there. It puts up with a moment of speed
//     (CLAM.rushGrace) and gives a little flinch first, as a warning.
//   - Come up slowly from behind or above while it's all the way open, and the
//     mouth can take the pearl (CLAM.grabRadius).
// After snapping shut it stays shut its usual closed time. A clam whose pearl was
// taken this run keeps opening and closing, but only partway (it's empty).
//
// No Phaser here (plain math), so it can be tested on its own.

import { CLAM } from '../config.js';

// Where things sit in the clam drawings (200 x 140), in drawing pixels.
export const CLAM_FRAME = {
  width: 200,
  height: 140,
  baseY: 133,              // the bottom of the shell (the clam stands on the sand here)
  pearl: { x: 113, y: 60 },// the middle of the pearl
  hinge: { x: 14, y: 78 }, // the top shell swings open around this point
};

function rand(range, random) {
  return range[0] + random() * (range[1] - range[0]);
}

// Set up a clam. cfg: { x, y (the sand), dir, black }. random: a 0..1 function.
export function newClam(cfg, random = Math.random) {
  return {
    x: cfg.x,
    y: cfg.y,
    dir: cfg.dir === -1 ? -1 : 1,
    black: Boolean(cfg.black),
    slot: cfg.slot ?? null,   // which of the level's pearls this is (0, 1, 2), or null
    hasPearl: true,
    state: 'closed',          // closed, opening, open, closing
    full: false,              // this time it's opening all the way (the pearl shows)
    angle: 0,                 // how far the top shell is open, in degrees
    timer: rand(CLAM.firstOpen, random),
    swing: 0,                 // seconds the current swing takes
    from: 0,                  // the angle the current swing started at
    rush: 0,                  // seconds the axolotl has been rushing in
    flinched: false,          // gave its warning flinch during this rush
    snapped: false,           // the last close was a snap
  };
}

// Where the pearl sits, in level positions.
export function pearlAt(clam) {
  const s = CLAM.scale;
  return {
    x: clam.x + clam.dir * (CLAM_FRAME.pearl.x - CLAM_FRAME.width / 2) * s,
    y: clam.y - (CLAM_FRAME.baseY - CLAM_FRAME.pearl.y) * s,
  };
}

// The way its opening faces: forward and a little up.
export function frontOf(clam) {
  const x = clam.dir;
  const y = -0.35;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

// Is the mouth in front of the clam's opening (and close enough to be noticed)?
export function inFront(clam, mouth, reach = 1) {
  const p = pearlAt(clam);
  const dx = mouth.x - p.x;
  const dy = mouth.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > CLAM.noticeRadius * reach || d < CLAM.grabRadius * 0.6) return false;
  const f = frontOf(clam);
  return (dx * f.x + dy * f.y) / d > Math.cos((CLAM.frontAngle * Math.PI) / 180);
}

function startSwing(clam, state, target, seconds) {
  clam.state = state;
  clam.from = clam.angle;
  clam.target = target;
  clam.swing = seconds;
  clam.timer = seconds;
}

// Snap shut now (startled). Returns true if it was open at all.
export function snap(clam, random = Math.random) {
  if (clam.state === 'closed' || (clam.state === 'closing' && clam.snapped)) return false;
  startSwing(clam, 'closing', 0, CLAM.snapSwing);
  clam.snapped = true;
  clam.rush = 0;
  clam.flinched = false;
  clam.closedFor = rand(CLAM.closedTime, random);
  return true;
}

// Open now: all the way (full, showing the pearl) or partway.
export function open(clam, full) {
  clam.full = Boolean(full && clam.hasPearl);
  startSwing(clam, 'opening', clam.full ? CLAM.fullAngle : CLAM.halfAngle, CLAM.openSwing);
}

// Can the pearl be seen right now (all the way open, or nearly)?
export function pearlShowing(clam) {
  return clam.hasPearl && clam.full && clam.angle >= CLAM.fullAngle * 0.6 &&
    (clam.state === 'open' || clam.state === 'opening');
}

// One frame. env: { mouth: {x, y}, axVel: {x, y}, reach, active }
//   active: false while the axolotl can't take part (hiding, out of hearts, the level is over).
// Returns what happened this frame (or null):
//   'opened'  it started to open (partway or, with clam.full, all the way)
//   'flinch'  a warning: something is rushing in
//   'snap'    it snapped shut (startled); reason in clam.snapWhy: 'front' or 'rush'
//   'closed'  it finished closing
//   'grab'    the mouth took the pearl
export function updateClam(clam, dt, env, random = Math.random) {
  clam.timer -= dt;
  let event = null;

  // ----- swinging open or shut -----
  if (clam.state === 'opening' || clam.state === 'closing') {
    const t = clam.swing > 0 ? Math.min(1, 1 - clam.timer / clam.swing) : 1;
    const eased = clam.state === 'opening' ? 1 - (1 - t) * (1 - t) : t * t;
    clam.angle = clam.from + (clam.target - clam.from) * eased;
    if (clam.timer <= 0) {
      clam.angle = clam.target;
      if (clam.state === 'opening') {
        clam.state = 'open';
        clam.timer = rand(CLAM.openTime, random);
      } else {
        clam.state = 'closed';
        clam.timer = clam.closedFor ?? rand(CLAM.closedTime, random);
        clam.closedFor = null;
        event = 'closed';
      }
    }
  } else if (clam.timer <= 0) {
    if (clam.state === 'closed') {
      clam.snapped = false;
      open(clam, clam.hasPearl && random() < CLAM.pearlChance);
      return 'opened';
    }
    // Open long enough: close slowly on its own.
    startSwing(clam, 'closing', 0, CLAM.closeSwing);
    clam.snapped = false;
    clam.closedFor = rand(CLAM.closedTime, random);
  }

  // ----- watching for the axolotl -----
  if (clam.state !== 'open' && clam.state !== 'opening') return event;
  if (!env || !env.active) { clam.rush = 0; return event; }
  const reach = env.reach || 1;
  const p = pearlAt(clam);
  const d = Math.hypot(env.mouth.x - p.x, env.mouth.y - p.y);
  if (d > CLAM.noticeRadius * reach) {
    clam.rush = 0;
    clam.flinched = false;
    return event;
  }
  if (inFront(clam, env.mouth, reach)) {
    snap(clam, random);
    clam.snapWhy = 'front';
    return 'snap';
  }
  const speed = Math.hypot(env.axVel.x, env.axVel.y);
  if (speed > CLAM.sneakSpeed) {
    clam.rush += dt;
    if (clam.rush > CLAM.rushGrace) {
      snap(clam, random);
      clam.snapWhy = 'rush';
      return 'snap';
    }
    if (!clam.flinched) {
      clam.flinched = true;
      event = 'flinch';
    }
  } else {
    clam.rush = Math.max(0, clam.rush - dt);
    if (clam.rush === 0) clam.flinched = false;
  }
  if (pearlShowing(clam) && d < CLAM.grabRadius * reach && speed <= CLAM.grabSpeed) {
    clam.hasPearl = false;
    return 'grab';
  }
  return event;
}
