// drawBadFoods.js: stand-in pictures for the tank's bad foods
// (design doc, section 4, "Hydra, bottle caps and pebbles").
//
// Each is told apart from the good foods by shape and movement, not just color,
// so color-blind players can too:
//   hydra      - a thin, see-through green stalk standing on the sand, with six
//                long arms at the top dotted with dark bumps (its stinging cells).
//                The bumpy arms read as prickly, like the spiny shrimp's spines.
//                It never swims; its arms sway (five pictures, see HYDRA_SWAY).
//   bottle cap - a bright blue plastic cap with ridges around its side, seen at
//                a slant. It tumbles as it sinks.
//   pebbles    - three gray gravel stones in a little pile. They lie still.
//
// These functions only call Graphics drawing methods, so they don't need Phaser.

// Hydra: 56 x 72, the bottom of the stalk at the bottom middle (28, 71).
export const HYDRA_W = 56;
export const HYDRA_H = 72;
// The arm-sway pictures: sway goes from -1 (arms bent left) to 1 (bent right).
// Picture 2 (sway 0) is the hydra's own name; the others add "_Sway0", "_Sway1"...
export const HYDRA_SWAY = [-1, -0.5, 0, 0.5, 1];
export function hydraFrameKey(base, i) {
  return i === 2 ? base : `${base}_Sway${i}`;
}

export const CAP_W = 36;
export const CAP_H = 36;
export const PEBBLES_W = 40;
export const PEBBLES_H = 24;

// ---------- hydra ----------

export function drawHydra(g, sway = 0) {
  const BODY = 0xa6cf7f;   // pale green, a little see-through
  const EDGE = 0x557a3a;   // darker green outline
  const BUMP = 0x34501f;   // the stinging bumps on the arms
  const foot = { x: 28, y: 69 };
  const top = { x: 28 + sway * 3, y: 30 };

  // The stalk: thin at the foot, a little fatter near the top, leaning with the sway.
  const left = [];
  const right = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 at the foot, 1 at the top
    const x = foot.x + (top.x - foot.x) * t * t;
    const y = foot.y + (top.y - foot.y) * t;
    const half = 1.6 + 2.4 * t;
    left.push({ x: x - half, y });
    right.push({ x: x + half, y });
  }
  const outline = left.concat(right.reverse());
  g.fillStyle(BODY, 0.72);
  g.fillPoints(outline, true);
  g.lineStyle(1.5, EDGE, 0.95);
  g.strokePoints(outline, true);

  // A little sticky foot holding on to the sand.
  g.fillStyle(EDGE, 0.9);
  g.fillEllipse(foot.x, foot.y + 1, 9, 4);

  // Six long arms, fanned out from the top, bending with the sway.
  for (let k = 0; k < 6; k++) {
    const spread = -Math.PI / 2 + (k - 2.5) * 0.36; // fan from up-left to up-right
    const len = 19 + (k % 2) * 4;
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const a = spread + sway * 0.55 * t * t + (k - 2.5) * 0.1 * t; // tips droop outward
      const prev = pts.length ? pts[pts.length - 1] : { x: top.x, y: top.y - 1 };
      pts.push(i === 0 ? prev : { x: prev.x + Math.cos(a) * (len / 6), y: prev.y + Math.sin(a) * (len / 6) });
    }
    g.lineStyle(2.2, EDGE, 0.95);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();
    g.lineStyle(1.1, BODY, 1);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();
    // Dark bumps along each arm: the stinging cells. This is what reads as "prickly".
    g.fillStyle(BUMP, 1);
    for (let i = 2; i < pts.length; i += 1) g.fillCircle(pts[i].x, pts[i].y, 1.3);
  }

  // The little dome mouth in the middle of the arms.
  g.fillStyle(BODY, 1);
  g.fillCircle(top.x, top.y, 4);
  g.lineStyle(1.5, EDGE, 1);
  g.strokeCircle(top.x, top.y, 4);
}

// ---------- bottle cap ----------

export function drawBottleCap(g) {
  const SIDE = 0x2f7fe0;   // bright plastic blue
  const RIDGE = 0x1b56a8;
  const TOP = 0x74b4f7;
  const RING = 0x4a92e6;
  const EDGE = 0x10325f;
  const cx = 18;
  const topY = 13;
  const bottomY = 26;
  const w = 24;
  const h = 9;

  // Bottom rim, then the side, then the top: a short plastic cylinder at a slant.
  g.fillStyle(SIDE, 1);
  g.fillEllipse(cx, bottomY, w, h);
  g.fillRect(cx - w / 2, topY, w, bottomY - topY);
  g.lineStyle(1.5, EDGE, 1);
  g.strokeEllipse(cx, bottomY, w, h);
  // The ridges you grip to turn it.
  g.lineStyle(1.5, RIDGE, 1);
  for (let x = cx - w / 2 + 3; x <= cx + w / 2 - 2; x += 3) {
    const dy = Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / (w / 2), 2))) * (h / 2);
    g.lineBetween(x, topY + 2, x, bottomY + dy - 1);
  }
  g.lineStyle(1.5, EDGE, 1);
  g.lineBetween(cx - w / 2, topY, cx - w / 2, bottomY);
  g.lineBetween(cx + w / 2, topY, cx + w / 2, bottomY);
  // The flat top with a ring pressed into it.
  g.fillStyle(TOP, 1);
  g.fillEllipse(cx, topY, w, h);
  g.lineStyle(1.5, EDGE, 1);
  g.strokeEllipse(cx, topY, w, h);
  g.lineStyle(1.2, RING, 1);
  g.strokeEllipse(cx, topY, w * 0.62, h * 0.6);
  // A shiny streak: it's plastic, not food.
  g.lineStyle(2, 0xffffff, 0.85);
  g.lineBetween(cx - w / 2 + 2.5, topY + 4, cx - w / 2 + 2.5, bottomY - 1);
  g.fillStyle(0xffffff, 0.9);
  g.fillEllipse(cx - 5, topY - 1.5, 6, 2);
}

// ---------- pebbles ----------

export function drawPebbles(g) {
  const EDGE = 0x404246;
  const stones = [
    { x: 11, y: 16, w: 16, h: 11, color: 0x8b8d92 },
    { x: 27, y: 16, w: 18, h: 12, color: 0x6f7277 },
    { x: 19, y: 9, w: 13, h: 10, color: 0xa7a49c },
  ];
  for (const s of stones) {
    g.fillStyle(s.color, 1);
    g.fillEllipse(s.x, s.y, s.w, s.h);
    g.lineStyle(1.5, EDGE, 1);
    g.strokeEllipse(s.x, s.y, s.w, s.h);
    // A dull shine on top.
    g.fillStyle(0xffffff, 0.45);
    g.fillEllipse(s.x - s.w * 0.15, s.y - s.h * 0.22, s.w * 0.35, s.h * 0.22);
  }
  // A few grains of grit.
  g.fillStyle(EDGE, 1);
  g.fillCircle(4, 20, 1.2);
  g.fillCircle(36, 21, 1.2);
  g.fillCircle(33, 9, 1);
}
