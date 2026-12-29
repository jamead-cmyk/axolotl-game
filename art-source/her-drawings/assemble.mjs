// Builds src/art/her/{front,side,tails}.svg from the traced path fragments.
import fs from 'fs';
import { parseShapes, parseD, bounds } from '../../src/art/her/shapes.js';
const OUT = '../../src/art/her/';
const T = 'out/';
// Her colors (the photo's colors, brightened back to how markers look on paper).
const HER = {
  body: '#f6c22f', 'body-dark': '#ee9233', 'body-light': '#fde98c',
  fin: '#f2ae2c', 'fin-dark': '#e98a2c', 'fin-light': '#fbe08a',
  gill: '#f2709a', 'gill-dark': '#f6914a', 'gill-light': '#fcc6d5',
  eye: '#161214', shine: '#ffffff', ink: '#161214',
};
const fmt = (n) => (Math.round(n * 10) / 10).toString();
function dOf(shape, f = (x, y) => [x, y]) {
  return shape.pieces.map((p) => {
    const [x, y] = f(p.x, p.y);
    return `M${fmt(x)} ${fmt(y)}` + p.segs.map((s) => {
      const a = f(s[0], s[1]); const b = f(s[2], s[3]); const c = f(s[4], s[5]);
      return `C${fmt(a[0])} ${fmt(a[1])} ${fmt(b[0])} ${fmt(b[1])} ${fmt(c[0])} ${fmt(c[1])}`;
    }).join('') + (p.closed ? 'Z' : '');
  }).join('');
}
function el(s, d, colors, lw, extraId) {
  const id = extraId || s.id;
  const attrs = [`id="${id}"`, `data-paint="${s.paint}"`];
  if (s.clip) attrs.push(`data-clip="${s.clip}"`);
  if (s.paint === 'ink-line') {
    attrs.push(`data-width="${s.width.toFixed(2)}"`, `fill="none"`, `stroke="${HER.ink}"`, `stroke-width="${s.width.toFixed(2)}"`, `stroke-linecap="round"`);
  } else if (s.clip) {
    attrs.push(`fill="${colors[s.paint] || '#888'}"`, `fill-opacity="${s.paint.endsWith('dark') ? 0.6 : 0.55}"`);
  } else if (s.paint === 'eye' || s.paint === 'shine') {
    attrs.push(`fill="${colors[s.paint]}"`);
  } else {
    attrs.push(`fill="${colors[s.paint]}"`, `stroke="${HER.ink}"`, `stroke-width="${lw}"`, `stroke-linejoin="round"`);
  }
  return `  <path ${attrs.join(' ')} d="${d}"/>`;
}
function svgDoc(title, desc, viewBox, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">
  <title>${title}</title>
  <desc>${desc}</desc>
${body.join('\n')}
</svg>
`;
}
const read = (n) => parseShapes('<svg>' + fs.readFileSync(T + n + '_paths.svg', 'utf8') + '</svg>');

// ---------- front ----------
{
  const s = read('front');
  const body = [];
  // shading goes right after the part it shades
  const order = ['gillL3', 'gillR3', 'gillL2', 'gillR2', 'gillL1', 'gillR1', 'armL', 'armR', 'body', 'head', 'eyeL', 'eyeR', 'shineL', 'shineR'];
  for (const id of order) {
    body.push(el(s[id], dOf(s[id]), HER, 3));
    for (const sh of Object.values(s).filter((x) => x.clip === id)) body.push(el(sh, dOf(sh), HER, 3));
  }
  let lash = 0;
  for (const x of Object.values(s).filter((x) => x.paint === 'ink-line')) {
    const id = x.id.startsWith('smile') ? 'smile' : `lash${++lash}`;
    body.push(el({ ...x, id }, dOf(x), HER, 3, id));
  }
  fs.writeFileSync(OUT + 'front.svg', svgDoc('Axolotl, front (from her drawing)',
    'Traced from the front drawing. The middle of the head is at 0,0 and the head is about 118 wide. Each path has an id the game looks for and a data-paint role: the game fills body, gill and eye with the colors picked on the customizing screen, and the -dark and -light shapes are her marker shading, laid over the part named in data-clip.',
    '-120 -75 240 150', body));
}

// ---------- side and the classic tail ----------
let classic = null;
{
  const s = read('side');
  const body = [];
  // The tail goes to tails.svg (in tail units), so all tails work the same way.
  const tb = bounds(s.tail);
  const root = { x: tb.x1, y: 69 };
  const k = 100 / (tb.x1 - tb.x0);
  const toTail = (x, y) => [(root.x - x) * k, (y - root.y) * k];
  classic = [];
  for (const id of ['tail', 'tailBand']) {
    const nid = id === 'tail' ? 'tail-classic' : 'tail-classicBand';
    classic.push(el({ ...s[id] }, dOf(s[id], toTail), HER, 4, nid));
    for (const sh of Object.values(s).filter((x) => x.clip === id)) {
      classic.push(el({ ...sh, clip: nid }, dOf(sh, toTail), HER, 4, sh.id.replace(id, nid)));
    }
  }
  const order = ['legF2', 'legB1', 'legF1', 'legB2', 'body', 'gill1', 'gill2', 'gill3', 'head', 'eye', 'shine'];
  for (const id of order) {
    body.push(el(s[id], dOf(s[id]), HER, 3));
    for (const sh of Object.values(s).filter((x) => x.clip === id)) body.push(el(sh, dOf(sh), HER, 3));
  }
  for (const x of Object.values(s).filter((x) => x.paint === 'ink-line')) body.push(el({ ...x, id: 'lash' }, dOf(x), HER, 3, 'lash'));
  fs.writeFileSync(OUT + 'side.svg', svgDoc('Axolotl, side (from her drawing)',
    'Traced from the side drawing and turned to face right, in the game\'s 256 x 128 side frame. The gills are drawn lying back along the neck, as she drew them: that is the sneaking pose, and the game turns them up and out for swimming. The tail is in tails.svg.',
    '0 0 256 128', body));
}

// ---------- tails ----------
{
  const s = read('tails');
  const body = [...classic];
  const colors = {
    leaf: { ...HER, fin: '#3f9f4c', 'fin-dark': '#2f7f3c', 'fin-light': '#a8dc95', body: '#6cc75f', 'body-dark': '#3f9f4c', 'body-light': '#c4ecb0' },
    wavy: { ...HER, fin: '#2a7fc0', 'fin-dark': '#1f5f9a', 'fin-light': '#8ec3ea', body: '#2fa6a6', 'body-dark': '#1f7f86', 'body-light': '#9edfd8' },
  };
  for (const name of ['leaf', 'wavy']) {
    for (const id of [`tail-${name}`, `tail-${name}Band`]) {
      body.push(el(s[id], dOf(s[id]), colors[name], 4));
      for (const sh of Object.values(s).filter((x) => x.clip === id)) body.push(el(sh, dOf(sh), colors[name], 4));
    }
  }
  // Two more in the same style, drawn by hand here: a round paddle and a fan.
  const round = 'M0 -15C22 -18 52 -24 74 -22C92 -20 101 -8 100 2C99 13 90 23 72 24C50 25 22 19 0 15Z';
  const roundBand = 'M0 -7C22 -8 46 -10 64 -8C78 -6 84 -2 84 1C84 5 77 8 63 9C45 10 21 8 0 7Z';
  const fan = 'M0 -14C24 -15 52 -22 78 -31C86 -34 94 -34 98 -30C95 -14 93 12 98 30C94 34 86 34 78 31C52 22 24 15 0 14Z';
  const fanBand = 'M0 -7C26 -7 52 -8 76 -5C84 -4 88 -2 88 0C88 2 84 4 76 5C52 8 26 7 0 7Z';
  for (const [id, d, paint] of [['tail-round', round, 'fin'], ['tail-roundBand', roundBand, 'body'], ['tail-fan', fan, 'fin'], ['tail-fanBand', fanBand, 'body']]) {
    body.push(el({ id, paint, pieces: parseD(d) }, d, HER, 4));
  }
  fs.writeFileSync(OUT + 'tails.svg', svgDoc('Axolotl tails (from her drawings)',
    'Every tail is drawn with its root (where it joins the body) at 0,0 and its tip at x 100, pointing right. tail-classic is the tail from her side drawing, tail-leaf is her green tail and tail-wavy her blue one, kept here in the colors she drew them; tail-round and tail-fan are drawn in the same style. In the game, a tail takes the body color: the fin (data-paint fin) a little darker, and the middle band (data-paint body) the body color.',
    '-5 -45 110 90', body));
}
console.log('ok');
