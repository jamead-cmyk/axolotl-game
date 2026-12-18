// drawShrimp.js: stand-in pictures for the two shrimp (design doc, section 4, "Shrimp").
//
// Both are drawn facing RIGHT (head on the right, tail on the left) in a
// 64 x 40 frame. The game turns them to face the way they're heading.
// Each has a second picture, "_Flick", with the tail curled under: the
// moment it flicks its tail and shoots backward.
//
// The two are told apart by more than color, so color-blind players can too:
//   cherry shrimp (good) - bright red, smooth round outline, no spikes,
//                          long sweeping feelers, darker overall
//   spiny shrimp  (bad)  - LIGHT gray with a thick dark outline, dark stripes,
//                          a row of sharp spines on its back, a long spiky horn
//                          and spiky tail (prickly means "don't eat", like the hydra's bumpy arms)
//
// These functions only call Graphics drawing methods, so they don't need Phaser.

export const SHRIMP_W = 64;
export const SHRIMP_H = 40;

// Points along the shrimp's back, from tail (t = 0) to head (t = 1).
// flick: 0 = stretched out, 1 = tail curled under.
function spine(t, flick) {
  const x = 12 + t * 36;
  // A gentle hump; with a flick, the tail end bends down and forward.
  let y = 22 - Math.sin(t * Math.PI) * 5;
  if (flick) {
    const bend = Math.max(0, 0.6 - t) / 0.6; // 1 at the tail, 0 past the middle
    y += bend * bend * 9;
    return { x: x + bend * bend * 12, y };
  }
  return { x, y };
}

function segments(flick) {
  const list = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const p = spine(t, flick);
    list.push({ x: p.x, y: p.y, r: 4 + t * 4.5 });
  }
  return list;
}

function tailFan(g, flick, color) {
  const p = spine(0, flick);
  if (flick) {
    // Curled under the belly.
    g.fillStyle(color, 1);
    g.fillTriangle(p.x - 2, p.y - 2, p.x + 8, p.y + 6, p.x - 6, p.y + 7);
  } else {
    g.fillStyle(color, 1);
    g.fillTriangle(p.x + 2, p.y, p.x - 10, p.y - 7, p.x - 8, p.y + 1);
    g.fillTriangle(p.x + 2, p.y, p.x - 10, p.y + 7, p.x - 8, p.y - 1);
  }
}

// ---------- red cherry shrimp (good) ----------

export function drawCherryShrimp(g, flick = false) {
  const RED = 0xd8202b;
  const DEEP = 0xa8141d;
  const SHINE = 0xff7b6e;
  const segs = segments(flick);
  const head = { x: 47, y: 19 };

  // Long feelers, sweeping back over the body.
  g.lineStyle(1.5, DEEP, 1);
  g.beginPath();
  g.moveTo(head.x + 6, head.y - 3);
  g.lineTo(head.x + 10, head.y - 9);
  g.lineTo(head.x + 2, head.y - 15);
  g.lineTo(head.x - 22, head.y - 17);
  g.strokePath();
  g.beginPath();
  g.moveTo(head.x + 7, head.y - 1);
  g.lineTo(head.x + 14, head.y - 5);
  g.lineTo(head.x + 16, head.y - 12);
  g.strokePath();

  // Little legs under the body.
  g.lineStyle(1.5, DEEP, 1);
  for (let i = 0; i < 5; i++) {
    const x = 26 + i * 5;
    g.lineBetween(x, 25, x - 2, 32);
  }

  tailFan(g, flick, DEEP);
  // The tail and body: smooth, round segments.
  g.fillStyle(RED, 1);
  for (const s of segs) g.fillCircle(s.x, s.y, s.r);
  // The head shell and a small, smooth point in front.
  g.fillEllipse(head.x, head.y, 22, 15);
  g.fillTriangle(head.x + 8, head.y - 4, head.x + 16, head.y - 2, head.x + 8, head.y + 1);
  // A shiny stripe down the back.
  g.fillStyle(SHINE, 0.9);
  for (const s of segs) g.fillCircle(s.x, s.y - s.r * 0.55, s.r * 0.3);
  g.fillEllipse(head.x - 1, head.y - 4, 12, 3);
  // Eye with a glint.
  g.fillStyle(0x1a0d10, 1);
  g.fillCircle(head.x + 6, head.y - 2, 2.4);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(head.x + 6.7, head.y - 2.8, 0.8);
}

// ---------- spiny shrimp (bad) ----------

export function drawSpinyShrimp(g, flick = false) {
  const GRAY = 0xc9ced3;
  const INKY = 0x2a2f34;
  const segs = segments(flick);
  const head = { x: 47, y: 19 };

  // Stiff, spiky legs.
  g.lineStyle(2, INKY, 1);
  for (let i = 0; i < 5; i++) {
    const x = 26 + i * 5;
    g.lineBetween(x, 25, x - 3, 33);
    g.lineBetween(x - 3, 33, x - 1, 35);
  }
  // Short, stiff feelers.
  g.lineBetween(head.x + 7, head.y - 3, head.x + 15, head.y - 10);
  g.lineBetween(head.x + 7, head.y, head.x + 16, head.y - 4);

  // Sharp spines along the back (drawn first, so they stick out of the outline).
  g.fillStyle(INKY, 1);
  for (const s of segs) {
    const tipX = s.x - 3;
    const tipY = s.y - s.r - 6;
    g.fillTriangle(s.x - 3, s.y - s.r + 2, s.x + 3, s.y - s.r + 2, tipX, tipY);
  }
  g.fillTriangle(head.x - 6, head.y - 6, head.x, head.y - 7, head.x - 5, head.y - 14);
  g.fillTriangle(head.x + 1, head.y - 7, head.x + 6, head.y - 6, head.x + 3, head.y - 13);

  // A long, saw-toothed horn in front.
  g.fillTriangle(head.x + 6, head.y - 4, head.x + 6, head.y + 1, head.x + 19, head.y - 3);
  for (let i = 0; i < 3; i++) {
    const x = head.x + 8 + i * 3.5;
    g.fillTriangle(x, head.y - 3, x + 3, head.y - 3, x + 0.5, head.y - 7);
  }

  // Spiky tail: pointed blades.
  const tp = spine(0, flick);
  if (flick) {
    g.fillTriangle(tp.x - 2, tp.y - 2, tp.x + 10, tp.y + 6, tp.x - 8, tp.y + 9);
  } else {
    g.fillTriangle(tp.x + 2, tp.y - 2, tp.x - 14, tp.y - 9, tp.x - 6, tp.y);
    g.fillTriangle(tp.x + 2, tp.y + 2, tp.x - 14, tp.y + 9, tp.x - 6, tp.y);
    g.fillTriangle(tp.x, tp.y - 1, tp.x - 15, tp.y, tp.x, tp.y + 1);
  }

  // Thick dark outline: dark shapes a little bigger, then the light body on top.
  g.fillStyle(INKY, 1);
  for (const s of segs) g.fillCircle(s.x, s.y, s.r + 1.8);
  g.fillEllipse(head.x, head.y, 25.5, 18.5);
  g.fillStyle(GRAY, 1);
  for (const s of segs) g.fillCircle(s.x, s.y, s.r);
  g.fillEllipse(head.x, head.y, 22, 15);

  // Dark stripes across the body.
  g.lineStyle(2.5, INKY, 1);
  for (let i = 1; i < segs.length; i++) {
    const a = segs[i - 1];
    const b = segs[i];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const r = (a.r + b.r) / 2;
    g.lineBetween(mx, my - r * 0.9, mx + 1, my + r * 0.9);
  }
  g.lineBetween(head.x - 6, head.y - 6, head.x - 5, head.y + 6);

  // A plain dark eye, no glint.
  g.fillStyle(INKY, 1);
  g.fillCircle(head.x + 6, head.y - 2, 2.4);
}
