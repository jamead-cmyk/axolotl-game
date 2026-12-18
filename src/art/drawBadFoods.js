// drawBadFoods.js: stand-in pictures for the tank's bad foods
// (design doc, section 4, "Hydra, bottle caps and pebbles").
//
// Each is told apart from the good foods by shape and movement, not just color,
// so color-blind players can too:
//   hydra      - a green stalk standing on the sand, outlined in near-black with
//                a pale halo, and six long arms at the top dotted with pale bumps
//                ringed in black (its stinging cells).
//                The bumpy arms read as prickly, like the spiny shrimp's spines.
//                It never swims; its arms sway (five pictures, see HYDRA_SWAY).
//   bottle cap - a bright blue plastic cap with ridges around its side, seen at
//                a slant. It tumbles as it sinks.
//   pebbles    - three speckled gray stones in a little pile, outlined in near-black
//                with a pale rim and a shadow. They lie still.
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
export const PEBBLES_W = 44;
export const PEBBLES_H = 30;

// ---------- hydra ----------

// Drawn to stand out on both the pale sand and the blue water: a light halo,
// then a near-black outline around a mid-green body, so it reads by brightness,
// not only by color.
export function drawHydra(g, sway = 0) {
  const BODY = 0x4f9a2c;   // mid green
  const CORE = 0x9be05e;   // lighter stripe down the middle (it's a bit see-through)
  const EDGE = 0x13220a;   // near-black outline
  const HALO = 0xf6ffe6;   // pale glow around the outline
  const BUMP = 0xf8ffd0;   // the stinging bumps: pale dots ringed in black
  const foot = { x: 28, y: 68 };
  const top = { x: 28 + sway * 3, y: 30 };

  // The stalk: thin at the foot, a little fatter near the top, leaning with the sway.
  const left = [];
  const right = [];
  const mid = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 at the foot, 1 at the top
    const x = foot.x + (top.x - foot.x) * t * t;
    const y = foot.y + (top.y - foot.y) * t;
    const half = 2.2 + 2.6 * t;
    left.push({ x: x - half, y });
    right.push({ x: x + half, y });
    mid.push({ x, y });
  }
  const outline = left.concat(right.reverse());

  // Six long arms, fanned out from the top, bending with the sway.
  const arms = [];
  for (let k = 0; k < 6; k++) {
    const spread = -Math.PI / 2 + (k - 2.5) * 0.36; // fan from up-left to up-right
    const len = 19 + (k % 2) * 4;
    const pts = [{ x: top.x, y: top.y - 1 }];
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const a = spread + sway * 0.55 * t * t + (k - 2.5) * 0.1 * t; // tips droop outward
      const prev = pts[pts.length - 1];
      pts.push({ x: prev.x + Math.cos(a) * (len / 6), y: prev.y + Math.sin(a) * (len / 6) });
    }
    arms.push(pts);
  }
  const line = (pts) => {
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();
  };

  // 1. The pale halo behind everything.
  g.lineStyle(5, HALO, 0.75);
  g.strokePoints(outline, true);
  for (const pts of arms) line(pts);
  g.fillStyle(HALO, 0.75);
  g.fillEllipse(foot.x, foot.y + 1, 14, 7);
  g.fillCircle(top.x, top.y, 6.5);

  // 2. The arms: black outline with a bright green core.
  for (const pts of arms) {
    g.lineStyle(3.2, EDGE, 1);
    line(pts);
    g.lineStyle(1.4, CORE, 1);
    line(pts);
  }

  // 3. The stalk and its sticky foot.
  g.fillStyle(EDGE, 1);
  g.fillEllipse(foot.x, foot.y + 1, 11, 5);
  g.fillStyle(BODY, 1);
  g.fillPoints(outline, true);
  g.lineStyle(1.6, CORE, 0.9);
  g.strokePoints(mid.slice(1, -1), false);
  g.lineStyle(2.2, EDGE, 1);
  g.strokePoints(outline, true);

  // 4. Bumps along each arm: the stinging cells. This is what reads as "prickly".
  for (const pts of arms) {
    for (let i = 2; i < pts.length; i += 2) {
      g.fillStyle(EDGE, 1);
      g.fillCircle(pts[i].x, pts[i].y, 2);
      g.fillStyle(BUMP, 1);
      g.fillCircle(pts[i].x, pts[i].y, 1);
    }
  }

  // 5. The little dome mouth in the middle of the arms.
  g.fillStyle(BODY, 1);
  g.fillCircle(top.x, top.y, 4.2);
  g.lineStyle(2, EDGE, 1);
  g.strokeCircle(top.x, top.y, 4.2);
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

// Speckled gray stones with a near-black outline, a pale rim and a shadow on the
// sand, so they stand out from both the pale sand and the painting's dark rocks.
export function drawPebbles(g) {
  const EDGE = 0x17181b;
  const HALO = 0xfff8e6;
  const stones = [
    { x: 13, y: 18, w: 17, h: 12, color: 0x8e9197 },
    { x: 30, y: 18, w: 19, h: 13, color: 0x6c7077 },
    { x: 21, y: 10, w: 14, h: 11, color: 0xb3afa5 },
  ];
  // A soft shadow on the sand under the pile.
  g.fillStyle(0x000000, 0.32);
  g.fillEllipse(22, 25, 40, 7);
  // A pale rim around each stone, so the outline pops on dark ground too.
  g.lineStyle(4, HALO, 0.8);
  for (const s of stones) g.strokeEllipse(s.x, s.y, s.w, s.h);
  for (const [i, s] of stones.entries()) {
    g.fillStyle(s.color, 1);
    g.fillEllipse(s.x, s.y, s.w, s.h);
    // Speckles, like granite gravel.
    const dots = [[-0.25, 0.1], [0.2, -0.15], [0.05, 0.25], [0.3, 0.2], [-0.1, -0.2]];
    dots.forEach(([dx, dy], j) => {
      g.fillStyle((i + j) % 2 ? 0x2b2c30 : 0xf2efe6, 1);
      g.fillCircle(s.x + dx * s.w, s.y + dy * s.h, 1.1);
    });
    g.lineStyle(2, EDGE, 1);
    g.strokeEllipse(s.x, s.y, s.w, s.h);
    // A dull shine on top.
    g.fillStyle(0xffffff, 0.55);
    g.fillEllipse(s.x - s.w * 0.15, s.y - s.h * 0.22, s.w * 0.35, s.h * 0.2);
  }
}
