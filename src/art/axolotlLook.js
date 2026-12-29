// axolotlLook.js: the choices on the customizing screen (design doc, section 7).
//
// A "look" is a small object saved in the browser, for example:
//   { morph: 'sunny', body: 0xf6c22f, gills: 0xf2709a, eyes: 0x161214,
//     gillShape: 'feathery', gillSize: 'medium', pattern: 'none',
//     tail: 'classic', eyeShape: 'round', eyeSize: 'medium' }
//
// The colors start from common real axolotl morphs. Picking a morph sets the
// body, gill and eye colors together; each part can then be changed on its own.

import { RARE_MORPHS } from '../content/collection.js';

// Common axolotl morphs: [body, gills, eyes].
export const MORPHS = [
  // Her drawing's own colors: golden yellow, pink gills (with orange in them), dark eyes.
  { id: 'sunny',        body: 0xf6c22f, gills: 0xf2709a, eyes: 0x161214 },
  { id: 'leucistic',    body: 0xf7d3de, gills: 0xe8537f, eyes: 0x2a1c22 }, // pink-white, dark eyes, red gills
  { id: 'wildType',     body: 0x6d6b3c, gills: 0x5a3a4c, eyes: 0x1d1b12 }, // olive brown (gold flecks look nice here)
  { id: 'goldenAlbino', body: 0xf2c14e, gills: 0xf49a78, eyes: 0xe6a3a0 }, // golden yellow, peach gills, pale eyes
  { id: 'whiteAlbino',  body: 0xfbf5ee, gills: 0xf4b3c2, eyes: 0xd8506a }, // white, pale pink gills, pink-red eyes
  { id: 'melanoid',     body: 0x2c2a30, gills: 0x43304a, eyes: 0x0f0f12 }, // dark, nearly black
  { id: 'copper',       body: 0xc8875a, gills: 0xdc8c8c, eyes: 0xb2404e }, // copper brown, reddish eyes
  { id: 'axanthic',     body: 0x70757b, gills: 0x4e4c5a, eyes: 0x16171b }, // gray
  { id: 'lavender',     body: 0xb9a5cc, gills: 0xc98db0, eyes: 0x2c2234 }, // silvery purple
];

// Rare morphs to earn (design doc, section 16): piebald, GFP, mosaic and firefly.
// Their colors, patterns and how to earn them are in content/collection.js.
export { RARE_MORPHS };

// The shapes and sizes. Each list's first entry is the default.
export const CHOICES = {
  gillShape: ['feathery', 'round', 'spiky'],
  gillSize: ['medium', 'small', 'big'],
  pattern: ['none', 'freckles', 'spots', 'flecks'],
  // classic: the tail in her side drawing; leaf and wavy: her green and blue
  // tail drawings; round and fan: drawn in the same style.
  tail: ['classic', 'leaf', 'wavy', 'round', 'fan'],
  eyeShape: ['round', 'sleepy', 'sparkly'],
  eyeSize: ['medium', 'small', 'big'],
};

// Patterns that come only with a rare morph (not on the pattern tab).
export const RARE_PATTERNS = ['patches', 'mosaic'];
const ALL_PATTERNS = [...CHOICES.pattern, ...RARE_PATTERNS];

// The three color rows on the screen: every morph's color for that part.
export const COLORS = {
  body: MORPHS.map((m) => m.body),
  gills: MORPHS.map((m) => m.gills),
  eyes: MORPHS.map((m) => m.eyes),
};

// The starting look is her drawing, colors and all.
export const DEFAULT_LOOK = Object.freeze({
  morph: 'sunny',
  body: MORPHS[0].body,
  gills: MORPHS[0].gills,
  eyes: MORPHS[0].eyes,
  gillShape: 'feathery',
  gillSize: 'medium',
  pattern: 'none',
  tail: 'classic',
  eyeShape: 'round',
  eyeSize: 'medium',
});

// Make sure a saved look has every part (an older or broken save gets defaults).
export function normalizeLook(saved) {
  const look = { ...DEFAULT_LOOK };
  if (!saved || typeof saved !== 'object') return look;
  // Older saves: the stand-in's pointy tail is now her own (classic) tail.
  if (saved.tail === 'pointy') saved = { ...saved, tail: 'classic' };
  for (const key of Object.keys(CHOICES)) {
    const allowed = key === 'pattern' ? ALL_PATTERNS : CHOICES[key];
    if (allowed.includes(saved[key])) look[key] = saved[key];
  }
  for (const key of ['body', 'gills', 'eyes']) {
    if (Number.isInteger(saved[key]) && saved[key] >= 0 && saved[key] <= 0xffffff) look[key] = saved[key];
  }
  if (MORPHS.some((m) => m.id === saved.morph) || RARE_MORPHS.some((m) => m.id === saved.morph)) look.morph = saved.morph;
  else look.morph = null;
  return look;
}

// Pick a morph: sets all three colors at once.
// A rare morph also sets its pattern (piebald patches, mosaic patches).
export function withMorph(look, morphId) {
  const rare = RARE_MORPHS.find((x) => x.id === morphId);
  if (rare) return { ...look, morph: rare.id, body: rare.body, gills: rare.gills, eyes: rare.eyes, pattern: rare.pattern };
  const m = MORPHS.find((x) => x.id === morphId) || MORPHS[0];
  const pattern = RARE_PATTERNS.includes(look.pattern) ? 'none' : look.pattern;
  return { ...look, morph: m.id, body: m.body, gills: m.gills, eyes: m.eyes, pattern };
}

// GFP and firefly axolotls glow (a soft green light around them): any rare
// morph marked glow in content/collection.js.
export function glows(look) {
  return Boolean(look && RARE_MORPHS.some((m) => m.glow && m.id === look.morph));
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// "Surprise me": a random morph and random shapes. Mostly real morph colors,
// sometimes one part swapped for fun.
export function randomLook() {
  let look = withMorph(DEFAULT_LOOK, pick(MORPHS).id);
  for (const key of Object.keys(CHOICES)) look[key] = pick(CHOICES[key]);
  if (Math.random() < 0.3) look = { ...look, gills: pick(COLORS.gills), morph: null };
  return look;
}
