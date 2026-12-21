// drawAxolotl.js: draws the stand-in axolotl from a "look" (see axolotlLook.js),
// so the customizing screen's choices show up in the game.
//
// Three views:
//   side     256 x 128, facing right: swimming, eating, sour, startled
//   resting  256 x 200: straight on, the head nearest you, looking out, with the
//            body, legs and tail going straight back behind it in perspective and
//            the tail tip wiggling (design doc, section 3)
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
  head: { x: 128, y: 66 },     // center of the head, in the middle
  tailTip: { x: 128, y: 196 }, // straight back behind the head (down on screen)
  feetY: 186,                  // where it rests on the ground
};
// Put the sprite's middle 48 px above where it rests, like the side view.
RESTING.originY = (RESTING.feetY - 48) / RESTING.height;

// The tail tip wiggles by cycling these pictures: straight, bent one way,
// straight, bent the other way.
const WAG = [0, 1, 0, -1];
const WAG_MS = 200;
const wagKey = (bend) => (bend === 0 ? ART.axolotlIdle : `${ART.axolotlIdle}_Wag${bend > 0 ? 'L' : 'R'}`);

// Which resting picture to show at this moment, so the tail tip wiggles.
// Real art (when drawn) has no wiggle frames, so it always shows the one picture.
export function restingKey(time, scene) {
  const bend = WAG[Math.floor(time / WAG_MS) % WAG.length];
  const key = wagKey(bend);
  return scene && !scene.textures.exists(key) ? ART.axolotlIdle : key;
}

// Side view, moving (design doc, section 3). Swimming cycles the tail up and
// down through these bends; walking cycles the legs through WALK_FRAMES steps.
const TAIL_BENDS = [-1, -0.5, 0, 0.5, 1];
const tailKey = (i) => (TAIL_BENDS[i] === 0 ? ART.axolotlSwim : `${ART.axolotlSwim}_Tail${i}`);
const WALK_FRAMES = 6;
const walkKey = (i) => `${ART.axolotlSwim}_Walk${i}`;

// Sneaking (design doc, section 16, "Sneaking up on shrimp"): while it creeps
// along slowly, the gills slick back along its head; at any other time they
// stand up and out. Each side-view swimming and walking picture also comes in
// GILL_STEPS in-between gill poses, so Axolotl.js can blend from one pose to
// the other a step at a time. gill runs from 0 (up and out) to 1 (slicked back).
export const GILL_STEPS = 4;
const gillName = (key, n) => (n > 0 ? `${key}_Sneak${n}` : key);
function withGills(key, gill, scene) {
  const n = Math.round(Math.max(0, Math.min(1, gill || 0)) * GILL_STEPS);
  if (n > 0 && scene.textures.exists(gillName(key, n))) return gillName(key, n);
  return scene.textures.exists(key) ? key : ART.axolotlSwim;
}

// The swimming picture for a point in the tail's wiggle (phase 0 to 1, repeating),
// with the gills gill of the way to slicked back.
export function swimKey(phase, scene, gill = 0) {
  const bend = Math.sin(phase * Math.PI * 2);
  return withGills(tailKey(Math.round((bend + 1) * 2)), gill, scene);
}

// The walking picture for a point in its step (phase 0 to 1, repeating).
export function walkingKey(phase, scene, gill = 0) {
  const i = ((Math.floor(phase * WALK_FRAMES) % WALK_FRAMES) + WALK_FRAMES) % WALK_FRAMES;
  return withGills(walkKey(i), gill, scene);
}

// The plain side picture (not swimming or walking), with the gills as above.
export function sideKey(scene, gill = 0) {
  return withGills(ART.axolotlSwim, gill, scene);
}

// The same, for a set of three pictures made for one look (the customizing preview).
export function restingFrame(time, keys) {
  return keys[WAG[Math.floor(time / WAG_MS) % WAG.length] + 1];
}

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

// Freckles, spots or gold flecks, scattered inside an ellipse (or a rare morph's patches).
function drawPattern(g, look, P, cx, cy, rx, ry, count, seed) {
  if (look.pattern === 'none') return;
  const rand = seeded(seed);
  // Rare morph patterns (design doc, section 16): a few big patches.
  if (look.pattern === 'patches' || look.pattern === 'mosaic') {
    const blobs = Math.max(3, Math.ceil(count * 0.22));
    for (let i = 0; i < blobs; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * 0.7;
      const x = cx + Math.cos(a) * rx * d;
      const y = cy + Math.sin(a) * ry * d;
      const color = look.pattern === 'patches'
        ? (lightness(look.body) < 0.4 ? 0xf3ece6 : 0x3a3036)   // piebald: dark patches on a pale body
        : (i % 2 === 0 ? 0xf2cf5b : 0xf7d3de);                  // mosaic: gold and pale pink patches
      g.fillStyle(color, 0.92);
      g.fillEllipse(x, y, rx * (0.35 + rand() * 0.3), ry * (0.3 + rand() * 0.3));
    }
    return;
  }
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

// Bend the tail up or down: nothing at its root (x 95), most at the tip.
// bend runs from -1 to 1.
function bendTail(bend) {
  return (pt) => {
    const u = Math.max(0, Math.min(1, (95 - pt.x) / 89));
    return { x: pt.x, y: pt.y + bend * 24 * u * u };
  };
}

function drawSideTail(g, look, P, bend = 0) {
  const b = bendTail(bend);
  const poly = (pts) => g.fillPoints(pts.map(b), true);
  if (look.tail === 'round') {
    g.fillStyle(P.shadow, 1);
    poly(ellipsePoints(54, 68, 50, 23, 0, 28));
    g.fillStyle(P.body, 1);
    poly(ellipsePoints(62, 68, 38, 14, 0, 24));
  } else if (look.tail === 'fan') {
    g.fillStyle(P.shadow, 1);
    poly([
      { x: 6, y: 38 }, { x: 22, y: 46 }, { x: 50, y: 50 }, { x: 95, y: 52 },
      { x: 95, y: 86 }, { x: 50, y: 86 }, { x: 22, y: 90 }, { x: 6, y: 98 },
      { x: 14, y: 68 },
    ]);
    g.fillStyle(P.body, 1);
    poly([{ x: 24, y: 56 }, { x: 60, y: 57 }, { x: 95, y: 58 }, { x: 95, y: 78 }, { x: 60, y: 79 }, { x: 24, y: 80 }]);
  } else {
    g.fillStyle(P.shadow, 1);
    poly([
      { x: 8, y: 66 }, { x: 24, y: 58 }, { x: 40, y: 50 }, { x: 68, y: 51 }, { x: 95, y: 52 },
      { x: 95, y: 86 }, { x: 68, y: 84 }, { x: 40, y: 82 }, { x: 24, y: 74 },
    ]);
    g.fillStyle(P.body, 1);
    poly([{ x: 20, y: 66 }, { x: 58, y: 62 }, { x: 95, y: 58 }, { x: 95, y: 78 }, { x: 58, y: 72 }]);
  }
}

// One leg hanging from its hip. swing turns it forward (+) or back (-), in
// radians; lift raises the foot off the ground while it steps.
function drawLeg(g, color, hipX, hipY, swing, lift) {
  g.fillStyle(color, 1);
  const cx = hipX + Math.sin(swing) * 12;
  const cy = hipY + Math.cos(swing) * 12 - lift;
  g.fillPoints(ellipsePoints(cx, cy, 8, 12, -swing, 16), true);
}

// pose: { tail: -1..1, walk: null or 0..1, gills: 0..1 }. tail bends the tail
// up or down (the swimming wiggle). walk is where it is in a step: the legs
// swing in pairs (near front with far back, then near back with far front),
// lifting as they step forward, and the tail sways a little. gills is how far
// the gills are slicked back for sneaking: 0 up and out, 1 flat along the head.
function drawSide(g, look, mood, pose = {}) {
  const P = palette(look);
  const walk = typeof pose.walk === 'number' ? pose.walk : null;
  const a = walk === null ? 0 : walk * Math.PI * 2;
  const tail = walk === null ? (pose.tail || 0) : Math.sin(a) * 0.4;
  drawSideTail(g, look, P, tail);

  // Legs: [hip x, hip y, which pair]. Pair 0 steps while pair 1 pushes back.
  const step = (pair) => {
    if (walk === null) return [0, 0];
    const t = pair === 0 ? a : a + Math.PI;
    return [Math.sin(t) * 0.75, Math.max(0, Math.cos(t)) * 9];
  };
  const leg = (color, x, y, pair) => {
    const [swing, lift] = step(pair);
    drawLeg(g, color, x, y, swing, lift);
  };

  // Back legs, then body, then front legs
  leg(P.shadow, 100, 84, 0);
  leg(P.shadow, 150, 86, 1);
  g.fillStyle(P.body, 1);
  g.fillEllipse(128, 70, 150, 54);
  g.fillStyle(P.belly, 1);
  g.fillEllipse(130, 82, 120, 22);
  drawPattern(g, look, P, 118, 64, 66, 18, 22, 11);
  drawPattern(g, look, P, 60, 66, 30, 9, 6, 5);
  leg(P.body, 112, 88, 1);
  leg(P.body, 162, 88, 0);

  // Hiding behind a cover only needs the body and tail: the face is drawn
  // separately, looking out at you (see drawHideFace).
  if (pose.noHead) return;

  // Gills behind the head: three up, one down. Sneaking slicks them back:
  // their roots slide to the back of the head and each one swings round to
  // lie flat, pointing back along the body like slicked-back hair.
  const k = Math.max(0, Math.min(1, pose.gills || 0));
  const to = (a, b) => a + (b - a) * k;
  const len = to(1, 0.95);
  drawGill(g, to(172, 158), to(44, 38), to(-2.2, -2.92), 34 * len, look, P);
  drawGill(g, to(176, 157), to(46, 47), to(-1.75, -3.0), 38 * len, look, P);
  drawGill(g, to(181, 159), to(50, 56), to(-1.3, -3.08), 32 * len, look, P);
  drawGill(g, to(174, 162), to(86, 86), to(2.2, 2.95), 28 * len, look, P);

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

function drawFrontHead(g, look, P, cx, cy, s = 1, mouth = 'smile') {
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

  // Wide smile, or the mouth wide open for a gulp ('open'), wider still for a
  // power gulp ('big').
  if (mouth === 'open' || mouth === 'big') {
    const k = mouth === 'big' ? 1.55 : 1;
    const my = cy + (mouth === 'big' ? 25 : 24) * s;
    g.fillStyle(0x5a1a32, 1);
    g.fillEllipse(cx, my, 30 * k * s, 22 * k * s);
    g.fillStyle(0xd9667f, 1);
    g.fillEllipse(cx, my + 6 * k * s, 18 * k * s, 8 * k * s);
    g.lineStyle(3 * s, P.line, 0.85);
    g.strokeEllipse(cx, my, 30 * k * s, 22 * k * s);
    return;
  }
  g.lineStyle(3 * s, P.line, 1);
  g.beginPath();
  g.arc(cx, cy + 6 * s, 22 * s, 0.35, Math.PI - 0.35);
  g.strokePath();
}

// ---------- hiding face, 240 x 170 ----------
// Just the head and gills, straight on, for hiding behind a cover (Axolotl.js):
// it peeks out in front of the cover while the body hides behind it.
export const HIDE_FACE = { width: 240, height: 170, head: { x: 120, y: 80 } };

function drawHideFace(g, look, mouth) {
  drawFrontHead(g, look, palette(look), HIDE_FACE.head.x, HIDE_FACE.head.y, 1, mouth);
}

// The hiding pictures' names: the face (smiling, or mouth open, or wide open)
// and the body with no head, one for each tail bend.
const HIDE_MOUTHS = ['smile', 'open', 'big'];
const hideFaceName = (mouth) => `Axolotl_HideFace_01${mouth === 'smile' ? '' : mouth === 'open' ? '_Open' : '_OpenBig'}`;
const hideBodyName = (i) => `${ART.axolotlSwim}_Body${i}`;

// The hiding face for a mouth ('smile', 'open' or 'big'). With real art for
// the resting picture and no hiding face, the resting picture is used.
export function hideFaceKey(mouth, scene) {
  const key = hideFaceName(mouth);
  if (scene.textures.exists(key)) return key;
  return scene.textures.exists(hideFaceName('smile')) ? hideFaceName('smile') : ART.axolotlIdle;
}

// The hiding body (no head) for a point in the tail's wiggle, like swimKey.
export function hideBodyKey(phase, scene) {
  const bend = Math.sin(phase * Math.PI * 2);
  const key = hideBodyName(Math.round((bend + 1) * 2));
  return scene.textures.exists(key) ? key : swimKey(phase, scene);
}

// ---------- resting view, 256 x 200 ----------
// Straight on: the head is nearest you, in the middle. The body and tail go
// straight back behind it, which shows on screen as going down and getting
// narrower, like looking at it from the front and a little above. Legs stick
// out on both sides. bend (-1 to 1) curls the tail tip to one side.

function drawResting(g, look, bend = 0) {
  const P = palette(look);
  const H = RESTING.head;
  const T = RESTING.tailTip;
  // Center line: straight down, with only the tail tip bending sideways.
  const y0 = H.y + 30;                 // where the body starts, under the chin
  const yTail = 150;                   // where the tail starts
  const xAt = (y) => {
    if (y <= yTail) return H.x;
    const u = (y - yTail) / (T.y - yTail); // 0 at the tail's start, 1 at the tip
    return H.x + bend * 14 * u * u;
  };

  // Tail: narrows to the tip (or ends in a fan or a round paddle).
  const half = (u) => {
    if (look.tail === 'fan') return 13 + u * 8 - (u > 0.85 ? (u - 0.85) * 100 : 0);
    if (look.tail === 'round') return 13 - u * 3;
    return 14 * (1 - u) + 1;
  };
  const left = [];
  const right = [];
  for (let i = 0; i <= 14; i++) {
    const y = yTail - 6 + (T.y - (yTail - 6)) * (i / 14);
    const u = Math.max(0, (y - yTail) / (T.y - yTail));
    const w = Math.max(1, half(u));
    left.push({ x: xAt(y) - w, y });
    right.unshift({ x: xAt(y) + w, y });
  }
  g.fillStyle(P.shadow, 1);
  g.fillPoints(left.concat(right), true);
  if (look.tail === 'round') g.fillEllipse(xAt(T.y - 8), T.y - 8, 26, 18);
  // The soft see-through fin down the middle of the tail
  g.fillStyle(P.body, 0.55);
  const finL = [];
  const finR = [];
  for (let i = 0; i <= 10; i++) {
    const y = yTail + (T.y - 6 - yTail) * (i / 10);
    const u = (y - yTail) / (T.y - yTail);
    const w = Math.max(0.5, half(u) * 0.4);
    finL.push({ x: xAt(y) - w, y });
    finR.unshift({ x: xAt(y) + w, y });
  }
  g.fillPoints(finL.concat(finR), true);

  // Back legs, farther away, so smaller and darker
  g.fillStyle(P.shadow, 1);
  for (const side of [-1, 1]) {
    g.fillPoints(ellipsePoints(H.x + side * 30, 138, 13, 6, side * 0.35), true);
    for (let f = -1; f <= 1; f++) g.fillCircle(H.x + side * (42 + f * 1), 138 + f * 5, 2.5);
  }

  // Body: getting narrower as it goes back
  for (let i = 0; i <= 12; i++) {
    const y = yTail + 2 - (yTail + 2 - y0) * (i / 12);
    const r = 15 + (i / 12) * 15;
    g.fillStyle(i < 3 ? mix(P.body, P.shadow, 0.45) : P.body, 1);
    g.fillEllipse(H.x, y, r * 2, r * 1.5);
  }
  // A paler stripe down the back catches the light
  g.lineStyle(6, P.belly, 0.45);
  g.lineBetween(H.x, y0 + 4, H.x, yTail - 4);
  drawPattern(g, look, P, H.x, (y0 + yTail) / 2, 18, 22, 10, 41);

  // Front legs, nearer, sticking out to both sides just behind the head
  for (const side of [-1, 1]) {
    const lx = H.x + side * 40;
    const ly = 112;
    g.fillStyle(P.body, 1);
    g.fillPoints(ellipsePoints(lx, ly, 17, 8, side * 0.3), true);
    g.fillStyle(P.shadow, 1);
    for (let f = -1; f <= 1; f++) g.fillCircle(lx + side * 15, ly + f * 6 + side * 3, 3.5);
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
  hideFace: { width: HIDE_FACE.width, height: HIDE_FACE.height },
};

// Draw one view of a look as a texture with any key (the customizing screen
// uses this for its preview and buttons). For the resting view, mood is how far
// the tail tip bends (-1 to 1).
// For the side view, pose can bend the tail or set a walking step (see drawSide).
export function makeLookTexture(scene, key, look, view, mood = 'happy', pose = {}) {
  const L = normalizeLook(look);
  const size = VIEWS[view];
  generate(scene, key, size.width, size.height, (g) => {
    if (view === 'side') drawSide(g, L, mood, pose);
    else if (view === 'resting') drawResting(g, L, typeof mood === 'number' ? mood : 0);
    else if (view === 'hideFace') drawHideFace(g, L, mood);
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
  // The moving side-view pictures: tail wiggle and walking steps.
  const moving = [
    ...TAIL_BENDS.map((bend, i) => [tailKey(i), { tail: bend }]).filter(([k]) => k !== ART.axolotlSwim),
    ...Array.from({ length: WALK_FRAMES }, (_, i) => [walkKey(i), { walk: i / WALK_FRAMES }]),
  ];
  for (const [key, pose] of moving) {
    if (!keep(ART.axolotlSwim)) makeLookTexture(scene, key, L, 'side', 'happy', pose);
    else if (scene.textures.exists(key)) scene.textures.remove(key);
  }
  // The same swimming and walking pictures (and the plain one) with the gills
  // part way and all the way slicked back, for sneaking.
  const sneaky = [
    ...TAIL_BENDS.map((bend, i) => [tailKey(i), { tail: bend }]),
    ...Array.from({ length: WALK_FRAMES }, (_, i) => [walkKey(i), { walk: i / WALK_FRAMES }]),
  ];
  for (const [key, pose] of sneaky) {
    for (let n = 1; n <= GILL_STEPS; n++) {
      const name = gillName(key, n);
      if (!keep(ART.axolotlSwim)) makeLookTexture(scene, name, L, 'side', 'happy', { ...pose, gills: n / GILL_STEPS });
      else if (scene.textures.exists(name)) scene.textures.remove(name);
    }
  }
  if (!keep(ART.axolotlIdle)) {
    for (const bend of [0, 1, -1]) makeLookTexture(scene, wagKey(bend), L, 'resting', bend);
  } else {
    for (const bend of [1, -1]) if (scene.textures.exists(wagKey(bend))) scene.textures.remove(wagKey(bend));
  }

  // Hiding behind a cover (Axolotl.js): the face, looking out, with its mouth
  // shut, open or wide open, and the body with no head, for each tail bend.
  if (!keep(ART.axolotlIdle)) {
    for (const mouth of HIDE_MOUTHS) makeLookTexture(scene, hideFaceName(mouth), L, 'hideFace', mouth);
  } else {
    for (const mouth of HIDE_MOUTHS) if (scene.textures.exists(hideFaceName(mouth))) scene.textures.remove(hideFaceName(mouth));
  }
  TAIL_BENDS.forEach((bend, i) => {
    if (!keep(ART.axolotlSwim)) makeLookTexture(scene, hideBodyName(i), L, 'side', 'happy', { tail: bend, noHead: true });
    else if (scene.textures.exists(hideBodyName(i))) scene.textures.remove(hideBodyName(i));
  });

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
