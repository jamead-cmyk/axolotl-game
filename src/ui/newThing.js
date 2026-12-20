// newThing.js: "You found something new!" (design doc, section 16, "Coming back").
//
// showNewThing: a big card in the middle of the screen with the new thing's
// picture and a few words. Tap anywhere to close it. Several in a row wait their turn.
// foundBanner: a small, quick banner at the top during a level, so play goes on.

import { DRAW, addDrawing, drawingKey, fitImage } from '../art/drawings.js';
import { sfx } from '../systems/sounds.js';
import { RARE_MORPHS, FACTS, DECORATIONS } from '../content/collection.js';
import { loadSave, axolotlName, axolotlNames } from '../systems/save.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';
const DEPTH = 900;

// things: [{ picture, title, text, glow }]. onDone runs after the last one closes.
export function showNewThings(scene, things, onDone) {
  const list = things.filter(Boolean);
  if (!list.length) { if (onDone) onDone(); return; }
  const [first, ...rest] = list;
  showNewThing(scene, first, () => showNewThings(scene, rest, onDone));
}

export function showNewThing(scene, thing, onClose) {
  const W = scene.scale.width;
  const H = scene.scale.height;
  const fit = Math.min(1, (W - 40) / 640, (H - 40) / 440);
  const objects = [];
  const keep = (o) => { o.setScrollFactor(0).setDepth(DEPTH + objects.length); objects.push(o); return o; };

  const shade = keep(scene.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x0b2a3a, 0.55).setInteractive());
  const panel = keep(addDrawing(scene, W / 2, H / 2, DRAW.popup, fit));
  if (thing.glow) keep(scene.add.circle(W / 2, H / 2 - 40 * fit, 95 * fit, 0x9bff7a, 0.35));
  const pic = keep(scene.add.image(W / 2, H / 2 - 40 * fit, drawingKey(scene, thing.picture)));
  fitImage(pic, 260 * fit, 200 * fit);
  const title = keep(scene.add.text(W / 2, H / 2 + 100 * fit, thing.title || '', {
    fontFamily: FONT, fontSize: `${Math.round(40 * fit)}px`, color: '#e0538a', align: 'center',
  }).setOrigin(0.5));
  if (title.width > 560 * fit) title.setScale((560 * fit) / title.width); // a long name: smaller
  if (thing.text) {
    keep(scene.add.text(W / 2, H / 2 + 150 * fit, thing.text, {
      fontFamily: FONT, fontSize: `${Math.round(24 * fit)}px`, color: '#3a2430', align: 'center',
      wordWrap: { width: 540 * fit },
    }).setOrigin(0.5, 0));
  }

  // Pop in, with a twinkle.
  const startScale = pic.scale;
  pic.setScale(startScale * 0.3);
  scene.tweens.add({ targets: pic, scale: startScale, duration: 450, ease: 'Back.easeOut' });
  panel.setAlpha(0);
  scene.tweens.add({ targets: panel, alpha: 1, duration: 200 });
  sfx.found();

  // Close on a tap (after a moment, so the tap that found it doesn't close it).
  let ready = false;
  scene.time.delayedCall(350, () => { ready = true; });
  shade.on('pointerup', () => {
    if (!ready) return;
    sfx.tap();
    objects.forEach((o) => o.destroy());
    if (onClose) onClose();
  });
}

// A small banner at the top of the screen for a second or two (used in a level).
export function foundBanner(scene, picture, title) {
  const W = scene.scale.width;
  const box = scene.add.container(W / 2, -70).setScrollFactor(0).setDepth(DEPTH);
  const bg = scene.add.graphics();
  bg.fillStyle(0xfff8ea, 0.95).fillRoundedRect(-170, -42, 340, 84, 30);
  bg.lineStyle(5, 0xe0538a, 1).strokeRoundedRect(-170, -42, 340, 84, 30);
  const pic = fitImage(scene.add.image(-115, 0, drawingKey(scene, picture)), 90, 66);
  const text = scene.add.text(-55, 0, title, {
    fontFamily: FONT, fontSize: '28px', color: '#e0538a',
  }).setOrigin(0, 0.5);
  box.add([bg, pic, text]);
  sfx.found();
  scene.tweens.add({
    targets: box, y: 70, duration: 350, ease: 'Back.easeOut',
    onComplete: () => scene.tweens.add({
      targets: box, y: -80, delay: 1800, duration: 300, ease: 'Sine.easeIn',
      onComplete: () => box.destroy(),
    }),
  });
}

// What a saved announcement looks like in a pop-up ({ kind, id } from save.announce).
export function describeNew(item) {
  if (item.kind === 'morph') {
    const m = RARE_MORPHS.find((x) => x.id === item.id);
    return m && { picture: m.badge, title: `New morph: ${m.name}!`, text: `Try it on ${axolotlName(loadSave())} on the dress-up screen.`, glow: m.glow };
  }
  if (item.kind === 'fact') {
    const f = FACTS.find((x) => x.id === item.id);
    return f && { picture: f.picture, title: 'New fact card!', text: f.text };
  }
  if (item.kind === 'decor') {
    const d = DECORATIONS.find((x) => x.id === item.id);
    return d && { picture: d.picture, title: `For ${axolotlNames(loadSave())} home tank!`, text: d.name };
  }
  return null;
}

// Show everything waiting in save.announce, then empty it. loadSave/writeSave are
// passed in so this file doesn't need the save system.
export function showAnnouncements(scene, loadSave, writeSave, onDone) {
  const save = loadSave();
  const items = save.announce || [];
  if (!items.length) { if (onDone) onDone(); return; }
  save.announce = [];
  writeSave(save);
  showNewThings(scene, items.map(describeNew), onDone);
}
