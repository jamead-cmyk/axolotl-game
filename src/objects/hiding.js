// hiding.js: hiding behind things (design doc, section 9, "Hiding plants").
//
// The axolotl can hide behind a "cover": for now the hiding plants
// (objects/Plants.js), and later anything else that gets the same few
// methods, such as a rock, a log or a castle. While it hides it faces you:
// its face peeks out in front of the cover, its body goes behind it, and its
// tail sticks out to one side. The cover is drawn over the body, so only the
// parts of the axolotl that really overlap the cover's picture are hidden
// (a gap between leaves shows the body through it). Axolotl.js draws the pose.
//
// A cover needs:
//   x, width, height    where it is and how big it's drawn
//   hideSpot()          where the hiding axolotl's face goes (a point that can move, e.g. with a sway)
//   onMiddle(x, y)      is this spot where a double tap hides behind it?
//   contains(x, y)      is this spot anywhere on it? (a double tap here doesn't come out)
//   distanceToMiddle(x, y)  how far a spot is from onMiddle's area (0 on it), for "a dash would reach"
//   setInFront(front)   drawn in front of the axolotl (it's hiding here) or behind it
//   rustle()            a little shake when the axolotl goes in or comes out
//
// To add a new kind of cover, give it these and add it to PlayScene's covers list.

// The power gulp's shape (design doc, section 9). With no direction it's a
// circle around the mouth with radius r. Aimed (dir is a unit vector), it's a
// cone from the mouth whose area is `size` times the circle's (1 = the same):
// a cone coneAngle degrees wide reaches r x sqrt(size x pi / half the angle in
// radians), so 2r for a 90-degree cone of the same area, 1.67r at 70% of it.
export function powerGulpArea(mouth, r, dir, coneAngle, size = 1) {
  if (!dir) {
    return { cone: false, reach: r, contains: (x, y) => Math.hypot(x - mouth.x, y - mouth.y) < r };
  }
  const half = (coneAngle / 2) * Math.PI / 180;
  const reach = r * Math.sqrt((size * Math.PI) / half);
  const cosHalf = Math.cos(half);
  return {
    cone: true,
    reach,
    half,
    contains: (x, y) => {
      const dx = x - mouth.x;
      const dy = y - mouth.y;
      const d = Math.hypot(dx, dy);
      if (d >= reach) return false;
      if (d < 1) return true;
      return (dx * dir.x + dy * dir.y) / d >= cosHalf;
    },
  };
}

// The cover whose middle is at this spot (the nearest one if two overlap).
export function coverAt(covers, x, y) {
  const hits = covers.filter((c) => c.onMiddle(x, y));
  hits.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  return hits[0] || null;
}

// The cover nearest a spot.
export function nearestCover(covers, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const c of covers) {
    const d = c.distanceToMiddle(x, y);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}
