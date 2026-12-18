// drawAxolotl.js: draws the stand-in axolotl from a "look" (see axolotlLook.js),
// so the customizing screen's choices show up in the game.
//
// Three views:
//   side     256 x 128, facing right: swimming, eating, sour, startled
//   resting  256 x 200: the head nearest you, looking out, with the body, legs
//            and tail slanting back from it at about 45 degrees (design doc, section 3)
//   portrait 160 x 128: just the head, gills and eyes, for the customizing buttons
//
// When real art is drawn for an axolotl picture, the game uses that instead
// (see artList.js), and the customizing choices won't change it.

import { ART, REAL_ART } from './artList.js';
import { normalizeLook } from './axolotlLook.js';

const INK = 0x3a2430;

// The resting view's frame, and where things are in it. Axolotl.js uses these
// to line the resting pose up with the side view.
export const RESTING = {
  width: 256,
  height: 200,
  head: { x: 150, y: 128 },   // center of the head
  tailTip: { x: 46, y: 28 },  // 45 degrees up and back from the head, room for a wide tail
  feetY: 186,                 // the bottom of the front feet
};
// Put the sprite's middle 48 px above the feet, like the side view.
RESTING.originY = (RESTING.feetY - 48) / RESTING.height;

// ---------- color helpers ----------

function rgb(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
function toInt(r, g, b) { return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b); }
export function mix(a, b, t) {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return toInt(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
function shade(c, f) { const [r, g, b] = rgb(c); return toInt(r * f, g * f, b * f); }
function lightness(c) { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }

// Every color the drawing needs, worked out from the three chosen colors.
function palette(look) {
  const dark = lightness(look.body) < 0.32;
  return {
    body: look.body,
    shadow: dark ? mix(look.body, 0x000000, 0.25) : shade(look.body, 0.84),
    belly: mix(look.body, 0xffffff, dark ? 0.18 : 0.45),
    gill: look.gills,
    gillTip: mix(look.gills, 0xffffff, 0.3),
    eye: look.eyes,
    eyeRim: dark ? mix(look.body, 0xffffff, 0.35) : shade(look.body, 0.7),
    blush: mix(look.gills, look.body, 0.35),
    line: dark ? 0xf3e4ec : INK,
    mark: dark ? mix(look.body, 0xffffff, 0.3) : shade(look.body, 0.62),
  };
}

const GILL_SIZE = { small: 0.72, medium: 1, big: 1.32 };
const EYE_SIZE = { small: 0.75, medium: 1, big: 1.35 };

// A tiny repeatable random number maker, so freckles land in the same place every time.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// Points around an ellipse, turned by an angle (Graphics can't turn ellipses).
function ellipsePoints(cx, cy, rx, ry, angle = 0, steps = 20) {
  const pts = [];
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push({ x: cx + x * ca - y * sa, y: cy + x * sa + y * ca });
  }
  return pts;
}

// ---------- parts ----------

// One gill from (x, y) going out at an angle. Three shapes.
function drawGill(g, x, y, angle, length, look, P) {
  const L = length * GILL_SIZE[look.gillSize];
  const k = Math.sqrt(GILL_SIZE[look.gillSize]);
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  if (look.gillShape === 'round') {
    // Puffy, rounded lobes.
    for (let i = 0; i < 4; i++) {
      const t = 0.15 + i * 0.26;
      g.fillStyle(i % 2 ? P.gillTip : P.gill, 1);
      g.fillCircle(x + ux * L * t, y + uy * L * t, (9.5 - i * 1.6) * k);
    }
    g.fillStyle(P.gill, 1);
    g.fillCircle(x + ux * L * 0.95, y + uy * L * 0.95, 4.5 * k);
  } else if (look.gillShape === 'spiky') {
    // A thin stalk with long, pointed fronds.
    g.lineStyle(4 * k, P.gill, 1);
    g.lineBetween(x, y, x + ux * L, y + uy * L);
    g.lineStyle(2.2 * k, P.gillTip, 1);
    for (let i = 1; i <= 6; i++) {
      const t = i / 7;
      const px = x + ux * L * t;
      const py = y + uy * L * t;
      const f = (10 - i) * k;
      for (const side of [0.9, -0.9]) {
        const a = angle + side;
        g.lineBetween(px, py, px + Math.cos(a) * f, py + Math.sin(a) * f);
      }
    }
  } else {
    // Feathery: a row of dots with little side tufts.
    const steps = 7;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x + ux * L * t;
      const py = y + uy * L * t;
      g.fillStyle(P.gill, 1);
      g.fillCircle(px, py, (6 - t * 3) * k);
      const side = (7 - t * 3) * k;
      g.fillStyle(P.gillTip, 1);
      g.fillCircle(px + Math.cos(angle + 1.57) * side, py + Math.sin(angle + 1.57) * side, 2.6 * k);
      g.fillCircle(px + Math.cos(angle - 1.57) * side, py + Math.sin(angle - 1.57) * side, 2.6 * k);
    }
  }
}

// One eye. mood: 'happy', 'eat', 'sour' or 'startle'.
function drawEye(g, x, y, look, P, mood, scale = 1) {
  const m = EYE_SIZE[look.eyeSize] * scale;
  if (mood === 'sour') {
    g.lineStyle(4 * scale, P.line, 1);
    g.lineBetween(x - 8 * m, y - 4 * m, x + 8 * m, y + 3 * m);
    g.lineBetween(x - 8 * m, y + 8 * m, x + 8 * m, y + 1 * m);
    return;
  }
  if (mood === 'startle') {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x, y, 12 * m);
    g.fillStyle(P.eye, 1);
    g.fillCircle(x, y, 5 * m);
    return;
  }
  const r = 7.5 * m;
  g.fillStyle(P.eyeRim, 1);
  g.fillCircle(x, y, r + 2 * scale);
  g.fillStyle(P.eye, 1);
  g.fillCircle(x, y, r);
  if (look.eyeShape === 'sleepy' && mood !== 'eat') {
    // A relaxed, half-closed lid.
    g.fillStyle(P.body, 1);
    g.fillEllipse(x, y - r * 0.95, r * 2.7, r * 1.5);
    g.lineStyle(2.5 * scale, P.line, 1);
    g.lineBetween(x - r, y - r * 0.25, x + r, y - r * 0.25);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(x + r * 0.35, y + r * 0.25, 1.8 * m);
  } else if (look.eyeShape === 'sparkly') {
    // Big shine plus a small one, for a bright, happy look.
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x + r * 0.35, y - r * 0.35, r * 0.42);
    g.fillCircle(x - r * 0.4, y + r * 0.35, r * 0.2);
    g.fillCircle(x + r * 0.55, y + r * 0.45, r * 0.12);
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x + r * 0.3, y - r * 0.35, r * 0.3);
  }
}

// Freckles, spots or gold flecks, scattered inside an ellipse.
function drawPattern(g, look, P, cx, cy, rx, ry, count, seed) {
  if (look.pattern === 'none') return;
  const rand = seeded(seed);
  const n = look.pattern === 'spots' ? Math.ceil(count * 0.45) : count;
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 0.85;
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    if (look.pattern === 'freckles') {
      g.fillStyle(P.mark, 0.9);
      g.fillCircle(x, y, 1.6 + rand() * 1.4);
    } else if (look.pattern === 'spots') {
      g.fillStyle(P.mark, 0.85);
      g.fillEllipse(x, y, 7 + rand() * 7, 5 + rand() * 5);
    } else {
      g.fillStyle(0xf2cf5b, 0.95); // gold flecks, like a wild type's shiny spots
      g.fillCircle(x, y, 1.2 + rand() * 1.2);
    }
  }
}

// ---------- side view, facing right, 256 x 128 ----------

function drawSideTail(g, look, P) {
  if (look.tail === 'round') {
    g.fillStyle(P.shadow, 1);
    g.fillEllipse(54, 68, 100, 46);
    g.fillStyle(P.body, 1);
    g.fillEllipse(62, 68, 76, 28);
  } else if (look.tail === 'fan') {
    g.fillStyle(P.shadow, 1);
    g.fillPoints([
      { x: 6, y: 38 }, { x: 22, y: 46 }, { x: 50, y: 50 }, { x: 95, y: 52 },
      { x: 95, y: 86 }, { x: 50, y: 86 }, { x: 22, y: 90 }, { x: 6, y: 98 },
      { x: 14, y: 68 },
    ], true);
    g.fillStyle(P.body, 1);
    g.fillPoints([{ x: 24, y: 56 }, { x: 95, y: 58 }, { x: 95, y: 78 }, { x: 24, y: 80 }], true);
  } else {
    g.fillStyle(P.shadow, 1);
    g.fillPoints([
      { x: 8, y: 66 }, { x: 40, y: 50 }, { x: 95, y: 52 },
      { x: 95, y: 86 }, { x: 40, y: 82 },
    ], true);
    g.fillStyle(P.body, 1);
    g.fillPoints([{ x: 20, y: 66 }, { x: 95, y: 58 }, { x: 95, y: 78 }], true);
  }
}

function drawSide(g, look, mood) {
  const P = palette(look);
  drawSideTail(g, look, P);

  // Back legs, then body, then front legs
  g.fillStyle(P.shadow, 1);
  g.fillEllipse(100, 96, 16, 24);
  g.fillEllipse(150, 98, 16, 24);
  g.fillStyle(P.body, 1);
  g.fillEllipse(128, 70, 150, 54);
  g.fillStyle(P.belly, 1);
  g.fillEllipse(130, 82, 120, 22);
  drawPattern(g, look, P, 118, 64, 66, 18, 22, 11);
  drawPattern(g, look, P, 60, 66, 30, 9, 6, 5);
  g.fillStyle(P.body, 1);
  g.fillEllipse(112, 100, 16, 24);
  g.fillEllipse(162, 100, 16, 24);

  // Gills behind the head: three up, one down
  drawGill(g, 172, 44, -2.2, 34, look, P);
  drawGill(g, 176, 46, -1.75, 38, look, P);
  drawGill(g, 181, 50, -1.3, 32, look, P);
  drawGill(g, 174, 86, 2.2, 28, look, P);

  // Head: much puffier for the big gulp
  const puff = mood === 'eat' ? 16 : 0;
  g.fillStyle(P.body, 1);
  g.fillEllipse(192 + puff * 0.2, 66, 92 + puff, 74 + puff);
  drawPattern(g, look, P, 184, 52, 22, 12, 6, 23);
  g.fillStyle(P.blush, 0.7);
  g.fillCircle(205, 84, 8 + puff / 3); // cheek blush

  drawEye(g, 210, 52, look, P, mood);

  // Mouth
  if (mood === 'startle') {
    g.fillStyle(0x7a2a45, 1);
    g.fillCircle(226, 78, 6);
  } else if (mood === 'eat') {
    // Wide open, sucking the food in.
    g.fillStyle(0x5a1a32, 1);
    g.fillEllipse(232, 76, 30, 30);
    g.fillStyle(0xd9667f, 1);
    g.fillEllipse(230, 84, 18, 9);
    g.lineStyle(3, P.line, 0.8);
    g.strokeEllipse(232, 76, 30, 30);
  } else if (mood === 'sour') {
    g.lineStyle(3, P.line, 1);
    g.beginPath();
    g.moveTo(216, 76);
    g.lineTo(222, 72);
    g.lineTo(228, 78);
    g.lineTo(234, 72);
    g.strokePath();
    g.fillStyle(0x9ccc4a, 0.8); // a little green on the cheek
    g.fillCircle(205, 84, 7);
  } else {
    g.lineStyle(3, P.line, 1);
    g.beginPath();
    g.arc(222, 70, 10, 0.25, 1.5);
    g.strokePath();
  }
}

// ---------- front-facing head (used by the resting view and the portraits) ----------

function drawFrontHead(g, look, P, cx, cy, s = 1) {
  // Gills fan out on both sides of the head
  const gl = (dx, dy, angle, length) => drawGill(g, cx + dx * s, cy + dy * s, angle, length * s, look, P);
  gl(-38, -14, -2.6, 40); gl(-36, -2, 3.1, 44); gl(-38, 12, 2.6, 38);
  gl(38, -14, -0.55, 40); gl(36, -2, 0.05, 44); gl(38, 12, 0.55, 38);

  // Big round head
  g.fillStyle(P.body, 1);
  g.fillEllipse(cx, cy, 116 * s, 88 * s);
  drawPattern(g, look, P, cx, cy - 22 * s, 40 * s, 14 * s, 8, 31);
  g.fillStyle(P.blush, 0.7);
  g.fillCircle(cx - 34 * s, cy + 14 * s, 9 * s);
  g.fillCircle(cx + 34 * s, cy + 14 * s, 9 * s);

  // Eyes
  drawEye(g, cx - 24 * s, cy - 8 * s, look, P, 'happy', s);
  drawEye(g, cx + 24 * s, cy - 8 * s, look, P, 'happy', s);

  // Wide smile
  g.lineStyle(3 * s, P.line, 1);
  g.beginPath();
  g.arc(cx, cy + 6 * s, 22 * s, 0.35, Math.PI - 0.35);
  g.strokePath();
}

// ---------- resting view, 256 x 200 ----------
// The head is nearest the viewer. The body, legs and tail slant back from it
// at about 45 degrees (up and to the left here; the game flips it when the
// axolotl last swam left).

function drawResting(g, look) {
  const P = palette(look);
  const H = RESTING.head;
  const T = RESTING.tailTip;
  const dx = T.x - H.x;
  const dy = T.y - H.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy; // across the body
  const ny = ux;
  const at = (t) => ({ x: H.x + dx * t, y: H.y + dy * t });
  const angle = Math.atan2(dy, dx);

  // Tail: from the end of the body to the tip, narrowing with distance.
  const tailStart = 0.6;
  const width = (t) => {
    const u = (t - tailStart) / (1 - tailStart); // 0 at the body, 1 at the tip
    if (look.tail === 'fan') return 16 + u * 10 - (u > 0.85 ? (u - 0.85) * 120 : 0);
    if (look.tail === 'round') return 17 - u * 4;
    return 18 * (1 - u) + 1;
  };
  const left = [];
  const right = [];
  for (let i = 0; i <= 12; i++) {
    const t = tailStart + (1 - tailStart) * (i / 12);
    const p = at(t);
    const w = Math.max(1, width(t));
    left.push({ x: p.x + nx * w, y: p.y + ny * w });
    right.unshift({ x: p.x - nx * w, y: p.y - ny * w });
  }
  g.fillStyle(P.shadow, 1);
  g.fillPoints(left.concat(right), true);
  if (look.tail === 'round') {
    const tip = at(0.96);
    g.fillPoints(ellipsePoints(tip.x, tip.y, 16, 13, angle), true);
  }
  // The soft see-through fin along the middle of the tail
  g.fillStyle(P.body, 0.55);
  const finL = [];
  const finR = [];
  for (let i = 0; i <= 8; i++) {
    const t = tailStart + (0.95 - tailStart) * (i / 8);
    const p = at(t);
    const w = Math.max(0.5, width(t) * 0.45);
    finL.push({ x: p.x + nx * w, y: p.y + ny * w });
    finR.unshift({ x: p.x - nx * w, y: p.y - ny * w });
  }
  g.fillPoints(finL.concat(finR), true);

  // Back legs, partway along the body, splayed out to each side
  const hip = at(0.47);
  g.fillStyle(P.shadow, 1);
  g.fillPoints(ellipsePoints(hip.x + nx * 26 - 4, hip.y + ny * 26 + 10, 8, 14, angle + 0.9), true);
  g.fillPoints(ellipsePoints(hip.x - nx * 26 + 4, hip.y - ny * 26 + 8, 8, 14, angle - 0.9), true);

  // Body: a chain of circles, bigger toward the viewer
  for (let i = 0; i <= 16; i++) {
    const t = 0.62 - (0.62 - 0.12) * (i / 16);
    const p = at(t);
    const r = 20 + (1 - t / 0.62) * 18;
    g.fillStyle(i < 3 ? mix(P.body, P.shadow, 0.5) : P.body, 1);
    g.fillCircle(p.x, p.y, r);
  }
  // A paler stripe along the back catches the light
  const back0 = at(0.55);
  const back1 = at(0.2);
  g.lineStyle(6, P.belly, 0.45);
  g.lineBetween(back0.x, back0.y, back1.x, back1.y);
  const mid = at(0.36);
  drawPattern(g, look, P, mid.x, mid.y, 22, 22, 12, 41);

  // Front arms reaching down from under the head, with little fingers
  g.fillStyle(P.body, 1);
  for (const side of [-1, 1]) {
    const ax = H.x + side * 40;
    const ay = H.y + 40;
    g.fillPoints(ellipsePoints(ax, ay, 11, 17, side * -0.35), true);
    g.fillStyle(P.shadow, 1);
    for (let f = -1; f <= 1; f++) g.fillCircle(ax + side * 3 + f * 7, ay + 15, 4);
    g.fillStyle(P.body, 1);
  }

  drawFrontHead(g, look, P, H.x, H.y, 1);
}

// ---------- portrait, 160 x 128, for the customizing buttons ----------

function drawPortrait(g, look) {
  const P = palette(look);
  g.fillStyle(P.body, 1);
  g.fillEllipse(80, 116, 70, 28); // a bit of body below the head
  drawFrontHead(g, look, P, 80, 66, 0.82);
}

// ---------- making textures ----------

function generate(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

export const VIEWS = {
  side: { width: 256, height: 128 },
  resting: { width: RESTING.width, height: RESTING.height },
  portrait: { width: 160, height: 128 },
};

// Draw one view of a look as a texture with any key (the customizing screen
// uses this for its preview and buttons).
export function makeLookTexture(scene, key, look, view, mood = 'happy') {
  const L = normalizeLook(look);
  const size = VIEWS[view];
  generate(scene, key, size.width, size.height, (g) => {
    if (view === 'side') drawSide(g, L, mood);
    else if (view === 'resting') drawResting(g, L);
    else drawPortrait(g, L);
  });
}

// (Re)draw the game's own axolotl pictures in this look. Pictures that have
// real art are left alone.
export function makeAxolotlTextures(scene, look) {
  const L = normalizeLook(look);
  const keep = (key) => REAL_ART.includes(key) && scene.textures.exists(key);
  const sides = [
    [ART.axolotlSwim, 'happy'], [ART.axolotlEat, 'eat'],
    [ART.axolotlSour, 'sour'], [ART.axolotlStartle, 'startle'],
  ];
  for (const [key, mood] of sides) {
    if (!keep(key)) makeLookTexture(scene, key, L, 'side', mood);
  }
  if (!keep(ART.axolotlIdle)) makeLookTexture(scene, ART.axolotlIdle, L, 'resting');

  // The bulge that slides down the throat after a gulp, in the body's color.
  generate(scene, ART.gulpBulge, 48, 48, (g) => {
    const P = palette(L);
    g.fillStyle(P.shadow, 0.5);
    g.fillCircle(24, 26, 20);
    g.fillStyle(P.body, 1);
    g.fillCircle(24, 24, 18);
    g.fillStyle(P.belly, 0.8);
    g.fillCircle(24, 30, 10);
  });
}
