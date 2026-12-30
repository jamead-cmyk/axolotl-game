// drawAxolotl.js: draws the axolotl from her drawings (art/her/: front.svg,
// side.svg and tails.svg, traced into smooth vector shapes) in a "look" (see
// axolotlLook.js), so the customizing screen's choices show up in the game.
// The drawing itself is in art/her/herArt.js; this file makes the game's
// pictures (textures) from it, one for each animation frame.
//
// Views:
//   side     256 x 128, facing right: swimming, eating, sour, startled
//   resting  256 x 170: her front drawing: straight on, the head nearest you,
//            looking out, the body and arms below it and the tail peeking out
//            behind, its tip wiggling (design doc, section 3)
//   hideFace 240 x 170: just the head and gills, straight on, for hiding
//   portrait 160 x 128: head, gills, body and arms, for the customizing buttons
//
// When real art is drawn for an axolotl picture, the game uses that instead
// (see artList.js), and the customizing choices won't change it.

import { ART, REAL_ART } from './artList.js';
import { normalizeLook } from './axolotlLook.js';
import { buildArt, mix } from './her/herArt.js';
import * as her from './her/herArt.js';
import frontSvg from './her/front.svg?raw';
import sideSvg from './her/side.svg?raw';
import tailsSvg from './her/tails.svg?raw';

// The resting view's frame, and where things are in it. Axolotl.js uses these
// to line the resting pose up with the side view.
export const RESTING = {
  width: 256,
  height: 170,
  head: { x: 128, y: 62 },     // center of the head, in the middle
  feetY: 132,                  // where it rests on the ground (the bottom of its feet)
};
// Put the sprite's middle 48 px above where it rests, like the side view.
RESTING.originY = (RESTING.feetY - 48) / RESTING.height;

// The tail tip wiggles by cycling these pictures: straight, bent one way,
// straight, bent the other way.
const WAG = [0, 1, 0, -1];
const WAG_MS = 200;
const wagKey = (bend) => (bend === 0 ? ART.axolotlIdle : `${ART.axolotlIdle}_Wag${bend > 0 ? 'L' : 'R'}`);

// The forward gill flick (December 30, 2026; design doc, section 3): now and
// then while it rests, the gills give a quick pulse forward and settle back.
// The resting pictures and the plain side picture each come in FLICK_STEPS
// in-between flick poses; flick runs from 0 (as drawn) to 1 (flicked).
export const FLICK_STEPS = 3;
const flickName = (key, n) => (n > 0 ? `${key}_Flick${n}` : key);
const flickStep = (flick) => Math.round(Math.max(0, Math.min(1, flick || 0)) * FLICK_STEPS);

// Which resting picture to show at this moment, so the tail tip wiggles, with
// the gills flick of the way through a flick.
// Real art (when drawn) has no wiggle frames, so it always shows the one picture.
export function restingKey(time, scene, flick = 0) {
  const bend = WAG[Math.floor(time / WAG_MS) % WAG.length];
  const key = wagKey(bend);
  if (scene && !scene.textures.exists(key)) return ART.axolotlIdle;
  const n = flickStep(flick);
  return n > 0 && (!scene || scene.textures.exists(flickName(key, n))) ? flickName(key, n) : key;
}

// Side view, moving (design doc, section 3). Swimming sweeps the tail from
// side to side like a shark (December 30, 2026): TAIL_FRAMES pictures through
// one sweep, in two widths, a gentle one for creeping along and a full one;
// walking cycles the legs through WALK_FRAMES steps.
const TAIL_FRAMES = 8;
const TAIL_AMPS = [0.28, 1];
const tailKey = (a, i) => `${ART.axolotlSwim}_Tail${a}_${i}`;
const tailFrames = () => TAIL_AMPS.flatMap((amp, a) =>
  Array.from({ length: TAIL_FRAMES }, (_, i) => [tailKey(a, i), { swing: i / TAIL_FRAMES, amp }]));
const WALK_FRAMES = 6;
const walkKey = (i) => `${ART.axolotlSwim}_Walk${i}`;

// Sneaking (design doc, section 16, "Sneaking up on shrimp"): while it creeps
// along slowly, the gills slick back along its head; at any other time they
// stand up and out. Each side-view swimming and walking picture also comes in
// GILL_STEPS in-between gill poses, so Axolotl.js can blend from one pose to
// the other a step at a time. gill runs from 0 (natural, as she drew them) to
// 1 (tucked back).
export const GILL_STEPS = 3;
const gillName = (key, n) => (n > 0 ? `${key}_Sneak${n}` : key);
function withGills(key, gill, scene) {
  const n = Math.round(Math.max(0, Math.min(1, gill || 0)) * GILL_STEPS);
  if (n > 0 && scene.textures.exists(gillName(key, n))) return gillName(key, n);
  return scene.textures.exists(key) ? key : ART.axolotlSwim;
}

// The swimming picture for a point in the tail's sweep (phase 0 to 1,
// repeating), with the gills gill of the way to tucked back. amp is how wide
// the sweep is (0 to 1): under about two thirds, the gentle creeping sweep.
export function swimKey(phase, scene, gill = 0, amp = 1) {
  const i = ((Math.floor(phase * TAIL_FRAMES) % TAIL_FRAMES) + TAIL_FRAMES) % TAIL_FRAMES;
  return withGills(tailKey(amp < 0.64 ? 0 : 1, i), gill, scene);
}

// The walking picture for a point in its step (phase 0 to 1, repeating).
export function walkingKey(phase, scene, gill = 0) {
  const i = ((Math.floor(phase * WALK_FRAMES) % WALK_FRAMES) + WALK_FRAMES) % WALK_FRAMES;
  return withGills(walkKey(i), gill, scene);
}

// The plain side picture (not swimming or walking), with the gills as above,
// or flick of the way through a forward flick (when not tucked).
export function sideKey(scene, gill = 0, flick = 0) {
  const n = flickStep(flick);
  if (n > 0 && gill < 0.5 / GILL_STEPS && scene.textures.exists(flickName(ART.axolotlSwim, n))) {
    return flickName(ART.axolotlSwim, n);
  }
  return withGills(ART.axolotlSwim, gill, scene);
}

// The same, for a set of three pictures made for one look (the customizing preview).
export function restingFrame(time, keys) {
  return keys[WAG[Math.floor(time / WAG_MS) % WAG.length] + 1];
}

// ---------- drawing (her drawings, see art/her/herArt.js) ----------

let art = null;
function herArt() {
  if (!art) art = buildArt({ front: frontSvg, side: sideSvg, tails: tailsSvg });
  return art;
}

export { mix };

function drawSide(ctx, look, mood, pose) { her.drawSide(ctx, herArt(), look, mood, pose); }
function drawResting(ctx, look, bend, pose) { her.drawResting(ctx, herArt(), look, RESTING, bend, pose); }
function drawHideFace(ctx, look, mouth) { her.drawHideFace(ctx, herArt(), look, HIDE_FACE, mouth); }
function drawPortrait(ctx, look) { her.drawPortrait(ctx, herArt(), look, VIEWS.portrait.width, VIEWS.portrait.height); }

// ---------- hiding face, 240 x 170 ----------
// Just the head and gills, straight on, for hiding behind a cover (Axolotl.js):
// it peeks out in front of the cover while the body hides behind it.
export const HIDE_FACE = { width: 240, height: 170, head: { x: 120, y: 80 } };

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

// The hiding body (no head) for a point in the tail's sweep, like swimKey.
export function hideBodyKey(phase, scene) {
  const i = ((Math.floor(phase * TAIL_FRAMES) % TAIL_FRAMES) + TAIL_FRAMES) % TAIL_FRAMES;
  const key = hideBodyName(i);
  return scene.textures.exists(key) ? key : swimKey(phase, scene);
}

// ---------- making textures ----------

function generate(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, width, height);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, width, height);
  draw(ctx);
  tex.refresh();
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
    else if (view === 'resting') drawResting(g, L, typeof mood === 'number' ? mood : 0, pose);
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
  // The moving side-view pictures: tail sweep and walking steps.
  const moving = [
    ...tailFrames(),
    ...Array.from({ length: WALK_FRAMES }, (_, i) => [walkKey(i), { walk: i / WALK_FRAMES }]),
  ];
  for (const [key, pose] of moving) {
    if (!keep(ART.axolotlSwim)) makeLookTexture(scene, key, L, 'side', 'happy', pose);
    else if (scene.textures.exists(key)) scene.textures.remove(key);
  }
  // The same swimming and walking pictures (and the plain one) with the gills
  // part way and all the way tucked back, for sneaking.
  const sneaky = [
    [ART.axolotlSwim, {}],
    ...tailFrames(),
    ...Array.from({ length: WALK_FRAMES }, (_, i) => [walkKey(i), { walk: i / WALK_FRAMES }]),
  ];
  for (const [key, pose] of sneaky) {
    for (let n = 1; n <= GILL_STEPS; n++) {
      const name = gillName(key, n);
      if (!keep(ART.axolotlSwim)) makeLookTexture(scene, name, L, 'side', 'happy', { ...pose, gills: n / GILL_STEPS });
      else if (scene.textures.exists(name)) scene.textures.remove(name);
    }
  }
  // The forward gill flick: the plain side picture and the resting ones.
  for (let n = 1; n <= FLICK_STEPS; n++) {
    const name = flickName(ART.axolotlSwim, n);
    if (!keep(ART.axolotlSwim)) makeLookTexture(scene, name, L, 'side', 'happy', { flick: n / FLICK_STEPS });
    else if (scene.textures.exists(name)) scene.textures.remove(name);
  }
  if (!keep(ART.axolotlIdle)) {
    for (const bend of [0, 1, -1]) {
      makeLookTexture(scene, wagKey(bend), L, 'resting', bend);
      for (let n = 1; n <= FLICK_STEPS; n++) makeLookTexture(scene, flickName(wagKey(bend), n), L, 'resting', bend, { flick: n / FLICK_STEPS });
    }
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
  for (let i = 0; i < TAIL_FRAMES; i++) {
    if (!keep(ART.axolotlSwim)) makeLookTexture(scene, hideBodyName(i), L, 'side', 'happy', { swing: i / TAIL_FRAMES, amp: 1, noHead: true });
    else if (scene.textures.exists(hideBodyName(i))) scene.textures.remove(hideBodyName(i));
  }

  // The bulge that slides down the throat after a gulp, in the body's color.
  generate(scene, ART.gulpBulge, 48, 48, (ctx) => her.drawBulge(ctx, L));
}
