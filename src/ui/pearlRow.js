// pearlRow.js: a row showing a level's shiny things to collect (design doc,
// section 16, "Pearl clams"): one ring for each, filled once found, and, if
// asked, the black pearl count after it. Used on the level start screen, the
// end-of-level screen and the home tank.

import { CLAM } from '../config.js';
import { drawingKey, fitImage } from '../art/drawings.js';
import { treasureOf, treasureSlots } from '../systems/pearls.js';

const FONT = 'Arial Rounded MT Bold, Arial, sans-serif';

// Returns a container (or null if the level has nothing to collect), centered on x.
//   opts: { size (ring radius, default 20), black (show the black pearl count) }
export function treasureRow(scene, x, y, save, levelId, opts = {}) {
  const t = treasureOf(levelId);
  const r = opts.size || 20;
  const gap = r * 2.5;
  const found = t ? treasureSlots(save, levelId) : [];
  const blackN = save.blackPearls || 0;
  const showBlack = opts.black && blackN > 0;
  if (!t && !showBlack) return null;
  const parts = [];
  const count = found.length + (showBlack ? 1.6 : 0);
  let px = -((count - 1) * gap) / 2;
  found.forEach((has) => {
    parts.push(scene.add.circle(px, 0, r, 0x0b2a3a, 0.35).setStrokeStyle(3, 0xffffff, 0.85));
    if (has) parts.push(fitImage(scene.add.image(px, 0, drawingKey(scene, t.picture)), r * 1.9, r * 1.9));
    px += gap;
  });
  if (showBlack) {
    const bx = px + gap * 0.1;
    parts.push(fitImage(scene.add.image(bx, 0, drawingKey(scene, 'Find_BlackPearl')), r * 1.7, r * 1.7));
    parts.push(scene.add.text(bx + r * 1.1, 0, blackN < CLAM.blackGoal ? `${blackN}/${CLAM.blackGoal}` : String(blackN), {
      fontFamily: FONT, fontSize: `${Math.round(r * 1.25)}px`, color: '#ffffff', stroke: '#0b2a3a', strokeThickness: 5,
    }).setOrigin(0, 0.5));
  }
  return scene.add.container(x, y, parts);
}
