// share.js: picture cards to save or send (design doc, section 16, "Sharing").
//
// The "Meet my axolotl" card and the fact cards are drawn into an ordinary
// picture (PNG) right here on the device. Then either:
//   - Share: opens the phone's or computer's own share menu (messages, mail,
//     save to photos...). The game itself never posts or uploads anything.
//   - Save: downloads the picture (good for printing, too).
// There are no accounts and nothing is sent anywhere by the game.

import { ART } from '../art/artList.js';
import { stageFor, scaleFor, LAST_STEP } from '../systems/growth.js';
import { MORPHS, normalizeLook, glows } from '../art/axolotlLook.js';
import { RARE_MORPHS } from '../content/collection.js';

export const GAME_ADDRESS = 'jamead-cmyk.github.io/axolotl-game';
export const MADE_BY = 'Made by a 9-year-old and her dad';
export const CARD_FRAMES = ['Card_Frame_Bubbles', 'Card_Frame_Plants', 'Card_Frame_Stars'];

const FONT = '"Arial Rounded MT Bold", Arial, sans-serif';

const MORPH_NAMES = {
  sunny: 'Sunny', leucistic: 'Leucistic', wildType: 'Wild type', goldenAlbino: 'Golden albino',
  whiteAlbino: 'White albino', melanoid: 'Melanoid', copper: 'Copper',
  axanthic: 'Axanthic', lavender: 'Lavender',
};

export function morphName(look) {
  const L = normalizeLook(look);
  if (MORPH_NAMES[L.morph]) return MORPH_NAMES[L.morph];
  const rare = RARE_MORPHS.find((m) => m.id === L.morph);
  if (rare) return rare.name;
  return MORPHS.some((m) => m.id === L.morph) ? L.morph : 'One of a kind';
}

// The picture behind a texture (a canvas for drawn ones, an image for files).
function source(scene, key) {
  if (!scene.textures.exists(key)) return null;
  const img = scene.textures.get(key).getSourceImage();
  return img && img.width ? img : null;
}

// Draw a picture into a box, centered, keeping its shape.
function drawFit(ctx, img, cx, cy, w, h) {
  const k = Math.min(w / img.width, h / img.height);
  ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
}

function text(ctx, str, x, y, size, fill, stroke, strokeWidth = 0) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

// The biggest font size, up to size, at which str fits in maxWidth.
function fitSize(ctx, str, size, maxWidth) {
  ctx.font = `${size}px ${FONT}`;
  const w = ctx.measureText(str).width;
  return w > maxWidth ? Math.max(40, Math.floor((size * maxWidth) / w)) : size;
}

// Wrap words into lines no wider than maxWidth. Returns the lines.
function wrap(ctx, str, size, maxWidth) {
  ctx.font = `${size}px ${FONT}`;
  const lines = [];
  let line = '';
  for (const word of str.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function water(ctx, w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#9fe0f5');
  grad.addColorStop(0.75, '#2f8fae');
  grad.addColorStop(1, '#1b6f8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function footer(ctx, w, y) {
  text(ctx, MADE_BY, w / 2, y, 38, '#ffffff', '#0b2a3a', 8);
  text(ctx, GAME_ADDRESS, w / 2, y + 52, 32, '#ffe9a8', '#0b2a3a', 7);
}

// The "Meet my axolotl" card, 1080 x 1350. info: { name, look, growthStep, found, total, frame }.
export function drawAxolotlCard(scene, info) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  water(ctx, W, H);

  // Sand along the bottom.
  ctx.fillStyle = '#e8d3a0';
  ctx.beginPath();
  ctx.moveTo(0, 1120);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 1120 + Math.sin(x / 90) * 14);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();

  // The frame goes under the words and the axolotl, so nothing in it hides them.
  const frame = source(scene, CARD_FRAMES[info.frame % CARD_FRAMES.length]);
  if (frame) ctx.drawImage(frame, 0, 0, W, H);

  // "Meet Albus" (or whatever the player named it). A long name is drawn
  // smaller so it stays inside the card.
  const name = (info.name || '').trim() || 'Albus';
  text(ctx, 'Meet', W / 2, 190, 64, '#ffffff', '#0b2a3a', 10);
  text(ctx, name, W / 2, 300, fitSize(ctx, name, 120, 880), '#ffd6e6', '#e0538a', 18);

  // A soft light behind the axolotl (a green glow for a GFP axolotl).
  const cx = W / 2;
  const cy = 660;
  const light = ctx.createRadialGradient(cx, cy, 40, cx, cy, 380);
  light.addColorStop(0, glows(info.look) ? 'rgba(160,255,120,0.75)' : 'rgba(255,255,255,0.55)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 250, W, 820);
  // The axolotl at its size: a baby is drawn smaller than an adult (visible growth).
  const grown = 0.62 + 0.38 * ((scaleFor(info.growthStep) - scaleFor(0)) / (scaleFor(LAST_STEP) - scaleFor(0)));
  const axo = source(scene, ART.axolotlIdle);
  if (axo) drawFit(ctx, axo, cx, cy + (1 - grown) * 200, 800 * grown, 620 * grown);

  // Its size's badge, beside the words below.
  const stage = stageFor(info.growthStep);
  const badge = source(scene, stage.badge);
  if (badge) drawFit(ctx, badge, 140, 1042, 150, 150);
  text(ctx, `${morphName(info.look)}  ·  ${stage.name}`, W / 2, 1010, 50, '#ffffff', '#0b2a3a', 9);
  text(ctx, `Foods found: ${info.found} of ${info.total}`, W / 2, 1075, 44, '#ffffff', '#0b2a3a', 9);
  footer(ctx, W, 1205);
  return canvas;
}

// A fact card, 1080 x 1080: the fact's picture and its words.
export function drawFactCard(scene, fact) {
  const W = 1080;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  water(ctx, W, H);
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(60, 60, W - 120, H - 230, 48);
  else ctx.rect(60, 60, W - 120, H - 230);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#e0538a';
  ctx.stroke();

  text(ctx, 'Axolotl fact', W / 2, 140, 66, '#e0538a');
  const pic = source(scene, fact.picture);
  if (pic) drawFit(ctx, pic, W / 2, 380, 560, 380);
  const lines = wrap(ctx, fact.text, 50, W - 240);
  const size = lines.length > 4 ? 42 : 50;
  const fitted = size === 50 ? lines : wrap(ctx, fact.text, size, W - 240);
  fitted.forEach((line, i) => text(ctx, line, W / 2, 640 + i * size * 1.25, size, '#3a2430'));
  footer(ctx, W, 935);
  return canvas;
}

// Turn a card into a PNG file (do this before the Share button is pressed,
// because browsers only open the share menu straight after a tap).
export function cardToFile(canvas, fileName) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob ? new File([blob], fileName, { type: 'image/png' }) : null);
    }, 'image/png');
  });
}

// Can this device share a picture through its own share menu?
export function canSharePicture(file) {
  try {
    return Boolean(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
  } catch (err) {
    return false;
  }
}

// Open the device's share menu with the picture. Call this straight from a tap.
// Falls back to saving the picture. Returns a promise of 'shared', 'saved' or 'cancelled'.
export function sharePicture(file, title) {
  if (canSharePicture(file)) {
    return navigator.share({ files: [file], title }).then(
      () => 'shared',
      (err) => (err && err.name === 'AbortError' ? 'cancelled' : savePicture(file)),
    );
  }
  return Promise.resolve(savePicture(file));
}

// Download the picture to the device.
export function savePicture(file) {
  if (!file) return 'cancelled';
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'saved';
}

// Share a link to the game itself (the About page's button). Uses the share
// menu where there is one; otherwise copies the address. Call it from a tap.
export function shareGameLink() {
  const url = `https://${GAME_ADDRESS}/`;
  const data = { title: 'Axolotl!', text: 'A chill axolotl game made by a 9-year-old and her dad.', url };
  if (navigator.share) {
    return navigator.share(data).then(() => 'shared', () => 'cancelled');
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(url).then(() => 'copied', () => 'failed');
  }
  return Promise.resolve('failed');
}
