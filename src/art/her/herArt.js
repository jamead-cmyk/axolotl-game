// herArt.js: draws the axolotl from her drawings (front.svg, side.svg and
// tails.svg in this folder), in any look picked on the customizing screen.
//
// Her drawings were traced into smooth vector shapes. Each shape keeps its
// part's name (head, gill, leg, tail...) and a paint role, so the game can:
//   - fill each part with the chosen body, gill and eye colors,
//   - lay her marker shading over it (darker and lighter patches, worked out
//     from the chosen color, so a pink or a dark axolotl keeps her shading),
//   - outline it in her black marker,
//   - and move the parts for each animation frame (tail wiggle, walking legs,
//     gills slicking back, eyes and mouth for each mood).
//
// No Phaser in here, so the same code can draw onto any canvas.

import { parseShapes, shadesOf, bounds } from './shapes.js';

const INK = 0x161214;
const LINE = 3;        // outline width, in picture pixels
const HAIR = 0.9;      // the fuzzy hairs on the gills

const GILL_SIZE = { small: 0.75, medium: 1, big: 1.3 };
const EYE_SIZE = { small: 0.78, medium: 1, big: 1.3 };
// Gill shapes, made from her gills: [length, width, taper toward the tip, hair length]
const GILL_SHAPE = {
  feathery: { len: 1, wide: 1, taper: 0, hair: 3.6 },   // her gills, with their fuzz
  round: { len: 0.82, wide: 1.28, taper: 0, hair: 0 },  // short, puffy and smooth
  spiky: { len: 1.12, wide: 0.78, taper: 0.75, hair: 6 }, // long and pointed, long fuzz
};
// Each tail's length, as a share of her side drawing's tail, and its height.
const TAIL_SIZE = {
  classic: { len: 1, tall: 1 },
  leaf: { len: 1.02, tall: 0.92 },
  wavy: { len: 1.08, tall: 1 },
  round: { len: 0.95, tall: 1 },
  fan: { len: 0.98, tall: 1 },
};

// ---------- colors ----------

function rgb(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
function toInt(r, g, b) { return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b); }
export function mix(a, b, t) {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return toInt(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
function shade(c, f) { const [r, g, b] = rgb(c); return toInt(r * f, g * f, b * f); }
export function lightness(c) { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
const css = (c, a = 1) => {
  const [r, g, b] = rgb(c);
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
};

// Every color the drawing needs, from the three chosen colors. In her drawing
// the darker patches on the yellow body are orange (a little of the gills'
// pink mixed in) and the darker patches on the pink gills are orange too (a
// little of the body's yellow mixed in), so the shading does the same here.
export function palette(look) {
  const dark = lightness(look.body) < 0.32;
  const body = look.body;
  const bodyDark = dark ? mix(body, 0x000000, 0.35) : mix(shade(body, 0.84), look.gills, 0.22);
  const bodyLight = mix(body, 0xffffff, dark ? 0.22 : 0.5);
  const fin = mix(body, bodyDark, 0.35);
  return {
    body,
    'body-dark': bodyDark,
    'body-light': bodyLight,
    fin,
    'fin-dark': mix(fin, bodyDark, 0.7),
    'fin-light': mix(fin, 0xffffff, dark ? 0.2 : 0.45),
    gill: look.gills,
    'gill-dark': mix(look.gills, body, 0.55),
    'gill-light': mix(look.gills, 0xffffff, 0.45),
    eye: look.eyes,
    shine: 0xffffff,
    ink: INK,
    // lines inside the body (mouth, lid) show up on a dark body in a light color
    line: dark ? 0xf3e4ec : INK,
    mark: dark ? mix(body, 0xffffff, 0.3) : shade(body, 0.62),
    farLeg: mix(body, bodyDark, 0.6),
  };
}

// ---------- moving points ----------

const ident = (x, y) => [x, y];
function chain(...fs) { return (x, y) => fs.reduce((p, f) => f(p[0], p[1]), [x, y]); }
function rotateAbout(cx, cy, a) {
  const c = Math.cos(a); const s = Math.sin(a);
  return (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}
function scaleAbout(cx, cy, sx, sy = sx) { return (x, y) => [cx + (x - cx) * sx, cy + (y - cy) * sy]; }
function move(dx, dy) { return (x, y) => [x + dx, y + dy]; }

// ---------- painting ----------

function outline(ctx, shape, T) {
  ctx.beginPath();
  for (const p of shape.pieces) {
    const [x, y] = T(p.x, p.y);
    ctx.moveTo(x, y);
    for (const s of p.segs) {
      const a = T(s[0], s[1]); const b = T(s[2], s[3]); const c = T(s[4], s[5]);
      ctx.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
    }
    if (p.closed) ctx.closePath();
  }
}

// Points along a shape's outline (for the gill fuzz), each with its direction.
function samples(shape, T, every = 3) {
  const out = [];
  for (const p of shape.pieces) {
    let prev = T(p.x, p.y);
    for (const s of p.segs) {
      const a = T(s[0], s[1]); const b = T(s[2], s[3]); const c = T(s[4], s[5]);
      const len = Math.hypot(c[0] - prev[0], c[1] - prev[1]) + 1;
      const n = Math.max(1, Math.round(len / every));
      for (let i = 0; i < n; i++) {
        const t = i / n; const u = 1 - t;
        const x = u * u * u * prev[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * c[0];
        const y = u * u * u * prev[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * c[1];
        const dx = 3 * u * u * (a[0] - prev[0]) + 6 * u * t * (b[0] - a[0]) + 3 * t * t * (c[0] - b[0]);
        const dy = 3 * u * u * (a[1] - prev[1]) + 6 * u * t * (b[1] - a[1]) + 3 * t * t * (c[1] - b[1]);
        out.push({ x, y, dx, dy });
      }
      prev = c;
    }
  }
  return out;
}

// A tiny repeatable random number maker, so hairs and freckles land in the same place every time.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// Fill a part in its color, lay her shading over it, then outline it.
// opts: { color, role, shades: false, inside(ctx), line, lineColor }
function paint(ctx, art, id, P, T = ident, opts = {}) {
  const shape = art.shapes[id];
  if (!shape) return;
  const role = opts.role || shape.paint;
  outline(ctx, shape, T);
  ctx.fillStyle = css(opts.color !== undefined ? opts.color : P[role]);
  ctx.fill();
  const shades = opts.shades === false ? [] : shadesOf(art.shapes, id);
  if (shades.length || opts.inside) {
    ctx.save();
    outline(ctx, shape, T);
    ctx.clip();
    for (const sh of shades) {
      const kind = sh.paint.endsWith('dark') ? 'dark' : 'light';
      outline(ctx, sh, T);
      ctx.fillStyle = css(P[`${role}-${kind}`], kind === 'dark' ? 0.62 : 0.55);
      ctx.fill();
    }
    if (opts.inside) opts.inside(ctx);
    ctx.restore();
  }
  if (opts.line !== 0) {
    outline(ctx, shape, T);
    ctx.lineWidth = opts.line || LINE;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = css(opts.lineColor !== undefined ? opts.lineColor : P.ink);
    ctx.stroke();
  }
}

// Her thin lines (eyelashes, the smile), drawn as smooth strokes.
function stroke(ctx, art, id, color, T = ident, width) {
  const shape = art.shapes[id];
  if (!shape) return;
  ctx.beginPath();
  for (const p of shape.pieces) {
    const pts = [[p.x, p.y], ...p.segs.map((s) => [s[4], s[5]])].map(([x, y]) => T(x, y));
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2; const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }
  ctx.lineWidth = width || shape.width || 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = css(color);
  ctx.stroke();
}

// ---------- the parts' pivots ----------

// Where a gill grows from and which way it points, from its shape: the root is
// the end nearest the head (a fifth of the way in, since her gills tuck under
// the head's outline), and the axis runs from there to the tip.
function gillAxis(shape, headX, headY) {
  const pts = [];
  for (const p of shape.pieces) { pts.push([p.x, p.y]); for (const s of p.segs) pts.push([s[4], s[5]]); }
  let mx = 0; let my = 0;
  for (const [x, y] of pts) { mx += x; my += y; }
  mx /= pts.length; my /= pts.length;
  // main direction
  let sxx = 0; let sxy = 0; let syy = 0;
  for (const [x, y] of pts) { const dx = x - mx; const dy = y - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  let ux = Math.cos(ang); let uy = Math.sin(ang);
  // point it away from the head
  if ((mx - headX) * ux + (my - headY) * uy < 0) { ux = -ux; uy = -uy; }
  let lo = Infinity; let hi = -Infinity;
  for (const [x, y] of pts) { const a = (x - mx) * ux + (y - my) * uy; lo = Math.min(lo, a); hi = Math.max(hi, a); }
  const len = hi - lo;
  const rootA = lo + len * 0.2;
  return { rx: mx + ux * rootA, ry: my + uy * rootA, ux, uy, len: hi - rootA };
}

// The top middle of a leg (its hip), where it joins the body.
function legHip(shape) {
  const b = bounds(shape);
  return { x: b.cx, y: b.y0 + 4 };
}

// ---------- building ----------

export function buildArt({ front, side, tails }) {
  const F = { shapes: parseShapes(front) };
  const S = { shapes: parseShapes(side) };
  const TL = { shapes: parseShapes(tails) };

  const headF = bounds(F.shapes.head);
  F.gills = ['gillL1', 'gillL2', 'gillL3', 'gillR1', 'gillR2', 'gillR3']
    .map((id) => ({ id, ...gillAxis(F.shapes[id], headF.cx, headF.cy) }));
  F.eyes = ['eyeL', 'eyeR'].map((id) => ({ id, shine: id === 'eyeL' ? 'shineL' : 'shineR', ...bounds(F.shapes[id]) }));
  F.lashes = Object.keys(F.shapes).filter((k) => k.startsWith('lash'));
  F.head = headF;
  F.smile = bounds(F.shapes.smile);

  const headS = bounds(S.shapes.head);
  S.head = headS;
  // Her side gills fan back from the neck. Each turns around its root (radians):
  // up is how far it turns to stand right up (the forward flick goes past
  // that); tuck is how far it turns to lie in a slim bunch along the neck and
  // back (sneaking). See sideGill below.
  S.gills = [
    { id: 'gill3', up: 0.85, tuck: -0.2 },
    { id: 'gill2', up: 0.58, tuck: -0.06 },
    { id: 'gill1', up: 0.32, tuck: 0.08 },
  ].map((g) => ({ ...g, ...gillAxis(S.shapes[g.id], headS.cx, headS.cy) }));
  S.eye = bounds(S.shapes.eye);
  S.legs = {
    nearFront: { id: 'legF1', ...legHip(S.shapes.legF1) },
    farFront: { id: 'legF2', ...legHip(S.shapes.legF2) },
    farBack: { id: 'legB1', ...legHip(S.shapes.legB1) },
    nearBack: { id: 'legB2', ...legHip(S.shapes.legB2) },
  };
  const bodyS = bounds(S.shapes.body);
  S.body = bodyS;
  S.tailRoot = { x: bodyS.x0 + 9, y: 69 };
  S.tailLength = 69;

  return { F, S, TL };
}

// ---------- shared parts ----------

// A gill, shaped and sized for the look, turned by rot (radians) around its root.
// T moves the whole drawing (for example to the resting frame).
function gillTransform(g, look, rot, T = ident, lenK = 1, wideK = 1) {
  const shape = GILL_SHAPE[look.gillShape] || GILL_SHAPE.feathery;
  const size = GILL_SIZE[look.gillSize] || 1;
  const L = shape.len * size * lenK;
  const W = shape.wide * Math.sqrt(size) * wideK;
  const base = Math.atan2(g.uy, g.ux) + rot;
  const c = Math.cos(base); const s = Math.sin(base);
  return (x, y) => {
    const dx = x - g.rx; const dy = y - g.ry;
    let a = dx * g.ux + dy * g.uy;
    let b = -dx * g.uy + dy * g.ux;
    if (a > 0) {
      const t = Math.min(1, a / g.len);
      b *= W * (1 - shape.taper * t * t);
      a *= L;
    } else {
      b *= W;
    }
    return T(g.rx + a * c - b * s, g.ry + a * s + b * c);
  };
}

function drawGill(ctx, art, g, look, P, rot, T = ident, opts = {}) {
  const GT = gillTransform(g, look, rot, T, opts.lenK || 1, opts.wideK || 1);
  paint(ctx, art, g.id, P, GT, opts);
  const shape = GILL_SHAPE[look.gillShape] || GILL_SHAPE.feathery;
  if (!shape.hair || opts.noHair) return;
  // Her fuzz: little hairs standing out from the gill's edge, away from the root.
  const size = GILL_SIZE[look.gillSize] || 1;
  const [rx, ry] = GT(g.rx, g.ry);
  const tip = GT(g.rx + g.ux * g.len, g.ry + g.uy * g.len);
  const ax = tip[0] - rx; const ay = tip[1] - ry;
  const alen = Math.hypot(ax, ay) || 1;
  const rand = seeded(g.id.length * 977 + g.id.charCodeAt(g.id.length - 1) * 31);
  ctx.beginPath();
  for (const p of samples(art.shapes[g.id], GT, 2.6)) {
    const along = ((p.x - rx) * ax + (p.y - ry) * ay) / (alen * alen);
    if (along < 0.42) continue;
    let nx = p.dy; let ny = -p.dx;
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    // outward: away from the gill's middle line
    const cx = rx + ax * along; const cy = ry + ay * along;
    if ((p.x - cx) * nx + (p.y - cy) * ny < 0) { nx = -nx; ny = -ny; }
    if (rand() < 0.25) continue;
    const lean = (rand() - 0.5) * 0.7;
    const l = shape.hair * (0.6 + rand() * 0.6) * Math.sqrt(size);
    const hx = nx * Math.cos(lean) - ny * Math.sin(lean);
    const hy = nx * Math.sin(lean) + ny * Math.cos(lean);
    ctx.moveTo(p.x + nx * 0.8, p.y + ny * 0.8);
    ctx.lineTo(p.x + hx * l, p.y + hy * l);
  }
  ctx.lineWidth = HAIR;
  ctx.lineCap = 'round';
  ctx.strokeStyle = css(P.ink, 0.85);
  ctx.stroke();
}

// One of her eyes, in the eye color and size, for a mood.
// e: the eye's bounds; shineId: her white shine; lashes: her lash strokes near it.
function drawEye(ctx, art, e, shineId, lashes, look, P, mood, T = ident) {
  const k = EYE_SIZE[look.eyeSize] || 1;
  const ES = chain(scaleAbout(e.cx, e.cy, k), T);
  const [cx, cy] = T(e.cx, e.cy);
  const s = Math.hypot(...(() => { const a = T(0, 0); const b = T(1, 0); return [b[0] - a[0], b[1] - a[1]]; })());
  const r = (Math.max(e.w, e.h) / 2) * k * s;
  if (mood === 'sour') {
    // squeezed shut: a sideways V
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.9, cy - r * 0.7);
    ctx.lineTo(cx + r * 0.6, cy);
    ctx.lineTo(cx - r * 0.9, cy + r * 0.7);
    ctx.lineWidth = 2.6 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = css(P.line);
    ctx.stroke();
    return;
  }
  if (mood === 'startle') {
    // wide open: a big white eye with a small dot
    paint(ctx, art, e.id, P, chain(scaleAbout(e.cx, e.cy, 1.3 * k), T), { color: 0xffffff, line: 2.2 });
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = css(P.eye);
    ctx.fill();
    return;
  }
  const lightEye = lightness(look.eyes) > 0.35;
  paint(ctx, art, e.id, P, ES, { role: 'eye', shades: false, line: lightEye ? 1.6 : 0 });
  for (const id of lashes) stroke(ctx, art, id, P.ink, ES);
  if (look.eyeShape === 'sleepy' && mood !== 'eat') {
    // a relaxed, half-shut lid in the body color, with a line along its edge
    ctx.save();
    outline(ctx, art.shapes[e.id], ES);
    ctx.clip();
    ctx.fillStyle = css(P.body);
    ctx.fillRect(cx - r * 2, cy - r * 2.2, r * 4, r * 2.05);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.95, cy - r * 0.12);
    ctx.quadraticCurveTo(cx, cy + r * 0.05, cx + r * 0.95, cy - r * 0.12);
    ctx.lineWidth = 2.2 * s;
    ctx.lineCap = 'round';
    ctx.strokeStyle = css(P.ink);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 0.3, cy + r * 0.35, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    return;
  }
  paint(ctx, art, shineId, P, ES, { role: 'shine', shades: false, line: 0 });
  if (look.eyeShape === 'sparkly') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - r * 0.35, cy + r * 0.38, r * 0.2, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.42, cy + r * 0.45, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Freckles, spots or gold flecks, or a rare morph's patches, scattered over an
// ellipse. Drawn inside a part (the part's outline clips them).
function drawPattern(ctx, look, P, cx, cy, rx, ry, count, seed) {
  if (!look.pattern || look.pattern === 'none') return;
  const rand = seeded(seed);
  if (look.pattern === 'patches' || look.pattern === 'mosaic') {
    const blobs = Math.max(3, Math.ceil(count * 0.22));
    for (let i = 0; i < blobs; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * 0.7;
      const color = look.pattern === 'patches'
        ? (lightness(look.body) < 0.4 ? 0xf3ece6 : 0x3a3036)
        : (i % 2 === 0 ? 0xf2cf5b : 0xf7d3de);
      ctx.fillStyle = css(color, 0.92);
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d,
        rx * (0.18 + rand() * 0.15), ry * (0.15 + rand() * 0.15), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const n = look.pattern === 'spots' ? Math.ceil(count * 0.45) : count;
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 0.85;
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    ctx.beginPath();
    if (look.pattern === 'freckles') {
      ctx.fillStyle = css(P.mark, 0.9);
      ctx.arc(x, y, 0.9 + rand() * 0.8, 0, Math.PI * 2);
    } else if (look.pattern === 'spots') {
      ctx.fillStyle = css(P.mark, 0.85);
      ctx.ellipse(x, y, 3.5 + rand() * 3.5, 2.5 + rand() * 2.5, 0, 0, Math.PI * 2);
    } else {
      ctx.fillStyle = css(0xf2cf5b, 0.95);
      ctx.arc(x, y, 0.7 + rand() * 0.7, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

// A tail in tail units (root at 0,0, tip at x 100) moved into a picture by T.
function drawTail(ctx, art, look, P, T) {
  const name = TAIL_SIZE[look.tail] ? look.tail : 'classic';
  paint(ctx, art.TL, `tail-${name}`, P, T, { role: 'fin' });
  paint(ctx, art.TL, `tail-${name}Band`, P, T, { role: 'body', line: 2.4 });
}

// ---------- side view, facing right, 256 x 128 ----------

// The side gills' pose (December 30, 2026; design doc, section 3):
//   natural (tuck 0, flick 0): about as she drew them, lifted a touch;
//   tucked (tuck 1, sneaking): pressed back in a slim, shorter bunch along
//     the neck and back, like slicked-back hair;
//   flick (flick 1): snapped up and forward, a little longer, for the quick
//     pulse a resting axolotl gives now and then.
// Returns [turn, length, width] for drawGill.
const SIDE_GILL = { natural: 0.3, flickPast: 0.15, tuckLen: 0.72, tuckWide: 0.72, flickLen: 1.12 };
// In the water (January 1, 2027): drag (0 to 1) pushes them back a little,
// like the start of a tuck, and wave (radians) sways each one, the lower
// gills a moment behind the top one, so they ripple in the water it swims
// through (see the swimming pictures in drawAxolotl.js).
function sideGill(g, tuck, flick, wave = null, i = 0) {
  const nat = g.up * SIDE_GILL.natural;
  const fl = g.up + SIDE_GILL.flickPast;
  let rot = nat + tuck * (g.tuck - nat) + flick * (fl - nat);
  if (wave) rot += wave.size * Math.sin(wave.phase * Math.PI * 2 - 1.3 - i * 0.7);
  const len = 1 + tuck * (SIDE_GILL.tuckLen - 1) + flick * (SIDE_GILL.flickLen - 1);
  const wide = 1 + tuck * (SIDE_GILL.tuckWide - 1);
  return [rot, len, wide];
}

// The swimming tail (December 30, 2026; design doc, section 3): real axolotls
// swim like sharks, sweeping the tail from side to side, not up and down. Seen
// from the side, a wave runs down the tail toward the tip: where the tail
// swings toward you it looks shorter (it points partly at you), a little
// bigger and lower; where it swings away, shorter, a little smaller and higher.
// swing is where it is in one sweep (0 to 1, repeating), amp how wide (0 to 1).
const TAIL_WAVE = { maxTurn: 1.35, lag: 2.4, near: 0.006, drop: 0.3, steps: 40 };
function tailWave(swing, amp) {
  // Each bit of the tail turns toward (+) or away from (-) you by turn(u),
  // more toward the tip; the tip lags behind the root (a wave running back).
  const turn = (u) => amp * TAIL_WAVE.maxTurn * Math.pow(u / 100, 0.9) *
    Math.sin(swing * Math.PI * 2 - TAIL_WAVE.lag * (u / 100));
  const n = TAIL_WAVE.steps;
  const along = [0]; const toward = [0];
  for (let i = 1; i <= n; i++) {
    const t = turn(((i - 0.5) / n) * 100);
    along.push(along[i - 1] + Math.cos(t) * (100 / n));
    toward.push(toward[i - 1] + Math.sin(t) * (100 / n));
  }
  return (u) => {
    const f = Math.max(0, Math.min(n, (u / 100) * n));
    const i = Math.min(n - 1, Math.floor(f)); const r = f - i;
    // past the tip (the fin's far edge), carry on straight
    const extra = u > 100 ? u - 100 : 0;
    return [along[i] + (along[i + 1] - along[i]) * r + extra, toward[i] + (toward[i + 1] - toward[i]) * r];
  };
}

// pose: { swing: null or 0..1, amp: 0..1, walk: null or 0..1, gills: 0..1,
// flick: 0..1, drag: 0..1, flutter, noHead }. swing is where the tail is in one side-to-side sweep
// and amp how wide it sweeps (the swimming wave, see tailWave); walk is where
// it is in a step (the legs swing in pairs, lifting as they step forward; the
// tail sways gently in time); gills is how far they're tucked back for
// sneaking, flick how far through a forward gill flick, drag how far the water
// pushes them back and flutter how much they sway with each beat (see sideGill).
export function drawSide(ctx, art, look, mood = 'happy', pose = {}) {
  const S = art.S;
  const P = palette(look);
  const walk = typeof pose.walk === 'number' ? pose.walk : null;
  const a = walk === null ? 0 : walk * Math.PI * 2;
  let swing = null; let amp = 0;
  if (walk !== null) { swing = walk; amp = 0.3; }
  else if (typeof pose.swing === 'number') { swing = pose.swing; amp = typeof pose.amp === 'number' ? pose.amp : 1; }

  // Legs: near front with far back, then near back with far front.
  const step = (pair) => {
    if (walk === null) return [0.28, 0]; // swimming: tucked back a little
    const t = pair === 0 ? a : a + Math.PI;
    return [-Math.sin(t) * 0.7, Math.max(0, Math.cos(t)) * 7];
  };
  const leg = (L, pair, far) => {
    const [swing, lift] = step(pair);
    const T = chain(rotateAbout(L.x, L.y, swing), move(0, -lift));
    paint(ctx, S, L.id, P, T, far ? { color: P.farLeg, shades: false } : {});
  };

  // far legs, far gills, tail, near legs, body, near gills, head
  leg(S.legs.farFront, 1, true);
  leg(S.legs.farBack, 0, true);

  const k = Math.max(0, Math.min(1, pose.gills || 0));
  const drag = Math.max(0, Math.min(1, pose.drag || 0));
  const kd = k + (1 - k) * drag; // the tuck, plus the water pushing them back
  const fk = Math.max(0, Math.min(1, pose.flick || 0)) * (1 - k);
  // The sway: in time with the tail (or the step), a little after it.
  const gwPhase = typeof pose.swing === 'number' ? pose.swing : walk;
  const wave = pose.flutter && gwPhase !== null ? { size: pose.flutter * (1 - k * 0.6), phase: gwPhase } : null;
  if (!pose.noHead) {
    // The far side's gills peek out behind the near ones, a little darker.
    const far = move(-5, -5);
    S.gills.forEach((g, i) => {
      const [rot, lenK, wideK] = sideGill(g, kd, fk, wave, i + 0.5);
      drawGill(ctx, S, g, look, P, rot + 0.12 * (1 - k), far, { color: P['gill-dark'], shades: false, noHair: true, lenK, wideK });
    });
  }

  // The tail: tail units -> pointing left from the body's back end, bending
  // up or down most at the tip.
  const tsize = TAIL_SIZE[look.tail] || TAIL_SIZE.classic;
  const tk = (S.tailLength / 100) * tsize.len;
  const R = S.tailRoot;
  if (swing === null || amp <= 0) {
    drawTail(ctx, art, look, P, (u, v) => [R.x - u * tk, R.y + v * tk * tsize.tall]);
  } else {
    const wave = tailWave(swing, amp);
    drawTail(ctx, art, look, P, (u, v) => {
      const [x, z] = wave(Math.max(0, u));
      const near = 1 + z * tk * TAIL_WAVE.near; // closer to you: a little bigger
      const ux = u < 0 ? u : x;                 // (the band's root end, inside the body)
      return [R.x - ux * tk, R.y + v * tk * tsize.tall * near + z * tk * TAIL_WAVE.drop];
    });
  }

  leg(S.legs.nearBack, 1, false);
  leg(S.legs.nearFront, 0, false);

  const B = S.body;
  paint(ctx, S, 'body', P, ident, {
    inside: (c) => {
      drawPattern(c, look, P, B.cx - 6, B.cy - 6, B.w * 0.45, B.h * 0.32, 26, 11);
    },
  });
  if (pose.noHead) return;

  S.gills.forEach((g, i) => {
    const [rot, lenK, wideK] = sideGill(g, kd, fk, wave, i);
    drawGill(ctx, S, g, look, P, rot, ident, { lenK, wideK });
  });

  // Head: puffed out for the big gulp
  const H = S.head;
  const HT = mood === 'eat' ? scaleAbout(H.cx - 8, H.cy, 1.14, 1.16) : ident;
  paint(ctx, S, 'head', P, HT, {
    inside: (c) => drawPattern(c, look, P, H.cx - 6, H.cy - 10, H.w * 0.35, H.h * 0.22, 7, 23),
  });

  // Her front drawing's eye (the right one), made the size of the side drawing's eye.
  const F = art.F;
  const eR = F.eyes[1];
  const se = (S.eye.h * 1.35) / eR.h;
  const ET = chain(scaleAbout(eR.cx, eR.cy, se), move(S.eye.cx - eR.cx - 1, S.eye.cy - eR.cy), HT);
  const lashes = F.lashes.filter((id) => Math.abs(bounds(F.shapes[id]).cx - eR.cx) < eR.w);
  drawEye(ctx, F, eR, eR.shine, lashes, look, P, mood, ET);
  drawSideMouth(ctx, look, P, mood, HT, H);
}

function drawSideMouth(ctx, look, P, mood, HT, H) {
  // The mouth is at the front of the head, low down.
  const [mx, my] = HT(H.x1 - 8, H.cy + 13);
  if (mood === 'startle') {
    ctx.beginPath();
    ctx.ellipse(mx - 2, my, 4, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(0x5a1a32);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = css(P.ink);
    ctx.stroke();
  } else if (mood === 'eat') {
    // wide open, sucking the food in
    ctx.beginPath();
    ctx.ellipse(mx, my, 13, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(0x5a1a32);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mx - 1, my + 6, 8, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(0xd9667f);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mx, my, 13, 13, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = css(P.ink);
    ctx.stroke();
  } else if (mood === 'sour') {
    ctx.beginPath();
    ctx.moveTo(mx - 12, my + 1);
    ctx.lineTo(mx - 7, my - 3);
    ctx.lineTo(mx - 2, my + 2);
    ctx.lineTo(mx + 3, my - 3);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = css(P.line);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx - 22, my + 4, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(156,204,74,0.8)'; // a little green on the cheek
    ctx.fill();
  } else {
    // her small smile
    ctx.beginPath();
    ctx.arc(mx - 6, my - 6, 8, 0.45, 1.75);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = css(P.line);
    ctx.stroke();
  }
}

// ---------- front: her front drawing ----------
// Head center at 0,0, about 118 wide. T moves it into a picture.

// The forward gill flick, straight on (December 30, 2026): the gills flare,
// fanning wider apart and reaching a little longer, then settle back.
const FRONT_FLICK = { fan: 0.42, len: 0.14 };

function drawFrontHead(ctx, art, look, P, T, mouth = 'smile', flick = 0) {
  const F = art.F;
  const f = Math.max(0, Math.min(1, flick));
  for (const g of F.gills) {
    // Turn away from level: up-pointing gills turn up, down-pointing ones down.
    const fan = f * FRONT_FLICK.fan * 2 * g.ux * g.uy;
    drawGill(ctx, F, g, look, P, fan, T, { lenK: 1 + f * FRONT_FLICK.len });
  }
  const H = F.head;
  paint(ctx, F, 'head', P, T, {
    inside: (c) => {
      const [x, y] = T(H.cx, H.cy - 22);
      const s = scaleOf(T);
      drawPattern(c, look, P, x, y, 40 * s, 14 * s, 8, 31);
    },
  });
  for (const e of F.eyes) {
    const lashes = F.lashes.filter((id) => {
      const b = bounds(F.shapes[id]);
      return Math.abs(b.cx - e.cx) < e.w;
    });
    drawEye(ctx, F, e, e.shine, lashes, look, P, 'happy', T);
  }
  const sm = F.smile;
  if (mouth === 'open' || mouth === 'big') {
    const k = mouth === 'big' ? 1.55 : 1;
    const [x, y] = T(sm.cx, sm.cy + 2);
    const s = scaleOf(T);
    ctx.beginPath();
    ctx.ellipse(x, y, 13 * k * s, 9.5 * k * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(0x5a1a32);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + 5 * k * s, 8 * k * s, 3.5 * k * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(0xd9667f);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 13 * k * s, 9.5 * k * s, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2.6 * s;
    ctx.strokeStyle = css(P.ink);
    ctx.stroke();
    return;
  }
  stroke(ctx, F, 'smile', P.line, T, 2.4 * scaleOf(T));
}

function scaleOf(T) {
  const a = T(0, 0); const b = T(1, 0);
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

// The whole front drawing: tail peeking out behind, back legs, gills, body,
// arms and head. bend (-1 to 1) swings the tail tip.
function drawFrontBody(ctx, art, look, P, T, bend = 0, withTail = true) {
  const F = art.F;
  const body = bounds(F.shapes.body);
  if (withTail) {
    // The tail lies behind the body, poking out on the right, going away from
    // you (so it's drawn shorter), and its tip swings from side to side.
    const tsize = TAIL_SIZE[look.tail] || TAIL_SIZE.classic;
    const root = { x: body.cx + 10, y: body.cy + 4 };
    const ang = 0.32 + bend * 0.28;
    const k = 0.52 * tsize.len;
    const c = Math.cos(ang); const s = Math.sin(ang);
    drawTail(ctx, art, look, P, (u, v) => {
      const x = u * k; const y = v * k * 0.8 * tsize.tall;
      return T(root.x + x * c - y * s, root.y + x * s + y * c);
    });
  }
  // Back legs, farther away: her arms again, a bit smaller and darker, lower down.
  for (const [id, dx] of [['armL', -6], ['armR', 6]]) {
    const b = bounds(F.shapes[id]);
    const BT = chain(scaleAbout(b.cx, b.y0, 0.8), move(dx, 12), T);
    paint(ctx, F, id, P, BT, { color: P.farLeg, shades: false });
  }
  paint(ctx, F, 'body', P, T, {
    inside: (c) => {
      const [x, y] = T(body.cx, body.cy);
      const s = scaleOf(T);
      drawPattern(c, look, P, x, y, body.w * 0.4 * s, body.h * 0.35 * s, 8, 41);
    },
  });
  paint(ctx, F, 'armL', P, T);
  paint(ctx, F, 'armR', P, T);
}

// ---------- the views ----------

// Resting (straight on, facing you): her front drawing. Frame and head spot
// are in drawAxolotl.js (RESTING).
// pose.flick (0 to 1) is how far through a forward gill flick.
export function drawResting(ctx, art, look, R, bend = 0, pose = {}) {
  const P = palette(look);
  const T = move(R.head.x, R.head.y);
  drawFrontBody(ctx, art, look, P, T, bend, true);
  drawFrontHead(ctx, art, look, P, T, 'smile', pose.flick || 0);
}

// Just the head and gills, straight on, for hiding behind a plant.
export function drawHideFace(ctx, art, look, H, mouth = 'smile') {
  const P = palette(look);
  drawFrontHead(ctx, art, look, P, move(H.head.x, H.head.y), mouth);
}

// Head, gills, body and arms, a little smaller, for the customizing buttons.
export function drawPortrait(ctx, art, look, w, h) {
  const P = palette(look);
  const T = chain(scaleAbout(0, 0, 0.8), move(w / 2, h * 0.47));
  drawFrontBody(ctx, art, look, P, T, 0, false);
  drawFrontHead(ctx, art, look, P, T, 'smile');
}

// The lump that slides down the throat after a gulp, in the body color.
export function drawBulge(ctx, look) {
  const P = palette(look);
  ctx.beginPath();
  ctx.arc(24, 24, 17, 0, Math.PI * 2);
  ctx.fillStyle = css(P.body);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(24, 30, 9, 0, Math.PI * 2);
  ctx.fillStyle = css(P['body-light'], 0.8);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(24, 24, 17, 0, Math.PI * 2);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = css(P.ink, 0.7);
  ctx.stroke();
}
