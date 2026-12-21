// drawings.js: the swap-in drawings (the "Coming back" and sharing pictures).
//
// Every one of these pictures is a real PNG file in public/assets/drawings/,
// listed in public/assets/drawings/manifest.json. The game loads whatever file
// is there, so to use a new drawing you just save it over the old file with the
// same name. No code changes. DRAWINGS.md (in the top folder) lists each file,
// its size and what it shows.
//
// Any size works: the game fits each picture into the width and height given in
// the manifest, keeping its shape. A see-through (transparent) background looks best.

export const DRAWINGS_FOLDER = 'assets/drawings/';
export const MANIFEST_KEY = 'drawingsManifest';
const MISSING = '__missingDrawing';

// The names, so code can't misspell them. Each one is a file name without ".png".
export const DRAW = {
  // food book
  buttonFoodBook: 'Button_FoodBook',
  bookBackground: 'Book_Background',
  tabGood: 'Book_Tab_Good',
  tabDontEat: 'Book_Tab_DontEat',
  tabRare: 'Book_Tab_Rare',
  tabVisitors: 'Book_Tab_Visitors',
  tabFacts: 'Book_Tab_Facts',
  goldFrame: 'Book_GoldFrame',
  unknown: 'Book_Unknown',
  // rare finds in the levels
  giftBubble: 'Find_GiftBubble',
  // home tank
  buttonHomeTank: 'Button_HomeTank',
  tankBackground: 'Tank_Background',
  buttonFeed: 'Button_Feed',
  // rare morphs
  morphLock: 'Morph_Lock',
  // pop-ups
  popup: 'Popup_NewThing',
  // sharing
  buttonCard: 'Button_Card',
  buttonShare: 'Button_Share',
  buttonSave: 'Button_Save',
  buttonAbout: 'Button_About',
  buttonName: 'Button_Name',
  buttonPrev: 'Button_Prev',
  buttonNext: 'Button_Next',
  aboutDrawings: ['About_Drawing_1', 'About_Drawing_2', 'About_Drawing_3'],
  // growing up (visible growth; the size badges and move pictures are named in systems/growth.js)
  growthTab: 'Growth_Tab',
  growthChart: 'Growth_Chart',
  growthRays: 'Growth_Rays',
};

let sizes = {}; // name -> { width, height } from the manifest

// Boot step 1: queue the manifest.
export function queueManifest(scene) {
  // Always fetch a fresh copy (it's tiny): a browser that kept an older list
  // wouldn't load drawings added since, and would show "?" bubbles instead.
  scene.load.json(MANIFEST_KEY, `${DRAWINGS_FOLDER}manifest.json?t=${Date.now()}`);
}

// Boot step 2: queue every picture the manifest lists. Returns how many.
export function queueDrawings(scene) {
  const manifest = scene.cache.json.get(MANIFEST_KEY);
  const list = (manifest && manifest.pictures) || [];
  sizes = {};
  for (const pic of list) {
    sizes[pic.name] = { width: pic.width, height: pic.height };
    if (!scene.textures.exists(pic.name)) scene.load.image(pic.name, DRAWINGS_FOLDER + pic.file);
  }
  return list.length;
}

// A stand-in for a drawing whose file is missing: a pale bubble with a "?".
export function makeMissingDrawing(scene) {
  if (scene.textures.exists(MISSING)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xcfe9f5, 0.9).fillCircle(64, 64, 60);
  g.lineStyle(10, 0x4a7a8c, 1);
  g.beginPath();
  g.arc(64, 50, 20, Math.PI * 1.1, Math.PI * 2.2);
  g.strokePath();
  g.lineBetween(70, 68, 64, 82);
  g.fillStyle(0x4a7a8c, 1).fillCircle(64, 100, 6);
  g.generateTexture(MISSING, 128, 128);
  g.destroy();
}

// The texture to use for a drawing (the "?" if its file didn't load).
export function drawingKey(scene, name) {
  return scene.textures.exists(name) ? name : MISSING;
}

// The box a drawing is shown in (from the manifest).
export function drawingSize(name) {
  return sizes[name] || { width: 128, height: 128 };
}

// Scale an image so it fits inside a w x h box, keeping its shape.
export function fitImage(img, w, h) {
  const fw = img.frame ? img.frame.realWidth : img.width;
  const fh = img.frame ? img.frame.realHeight : img.height;
  img.setScale(Math.min(w / fw, h / fh));
  return img;
}

// Add a drawing at (x, y), sized to its manifest box times `scale`,
// whatever size the file itself is.
export function addDrawing(scene, x, y, name, scale = 1) {
  const size = drawingSize(name);
  const img = scene.add.image(x, y, drawingKey(scene, name));
  return fitImage(img, size.width * scale, size.height * scale);
}

// A tappable drawing. onTap runs when the finger or mouse button lifts, which
// browsers count as the player's own tap (needed for sharing and saving).
// Not drawn as a button? Any drawing works.
export function addDrawingButton(scene, x, y, name, scale, onTap) {
  const img = addDrawing(scene, x, y, name, scale).setInteractive({ useHandCursor: true });
  const base = img.scale;
  img.on('pointerdown', () => img.setScale(base * 0.92));
  img.on('pointerout', () => img.setScale(base));
  img.on('pointerup', () => {
    img.setScale(base);
    onTap(img);
  });
  return img;
}

// A dark shadow of any picture (for things not found yet), made once and kept.
// Drawn into a canvas, so it looks the same with WebGL or without it.
// A darker copy of a drawing: k is how bright (1 = as drawn, 0.6 = 60%).
// Made with a canvas, not a tint, so it shows on every device (some draw
// without tints). Used for a snapping turtle after slingshot hits.
export function shadeKey(scene, key, k) {
  if (k >= 0.999) return key;
  const name = `${key}__shade${Math.round(k * 100)}`;
  if (scene.textures.exists(name)) return name;
  if (!scene.textures.exists(key)) return key;
  const src = scene.textures.get(key).getSourceImage();
  if (!src || !src.width) return key;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = src.width;
    canvas.height = src.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(0, 0, 0, ${1 - k})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    scene.textures.addCanvas(name, canvas);
    return name;
  } catch (err) {
    return key;
  }
}

export function shadowKey(scene, key, color = '#274a5a') {
  const name = `${key}__shadow`;
  if (scene.textures.exists(name)) return name;
  if (!scene.textures.exists(key)) return key;
  const src = scene.textures.get(key).getSourceImage();
  if (!src || !src.width) return key;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = src.width;
    canvas.height = src.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    scene.textures.addCanvas(name, canvas);
    return name;
  } catch (err) {
    return key; // a picture that can't be copied: the caller dims it instead
  }
}
