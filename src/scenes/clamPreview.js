// clamPreview.js: the ?show=clams play-testing shortcut (design doc, section 16,
// "Pearl clams"). A practice tank by a pearl clam, with no turtles; nothing is saved.
//   1. It opens all the way; the axolotl sneaks up slowly from behind and takes the pearl.
//   2. From the front, slowly: the clam snaps shut.
//   3. From behind, but rushing in (a dash): it flinches, then snaps shut.
//   4. A black-pearl clam: sneaking down from above takes the black pearl.
// A line at the bottom says what each part shows.

import { HEALTH } from '../config.js';
import { open, snap, pearlAt } from '../objects/clamBrain.js';

const CAPTION_STYLE = {
  fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', fontSize: '30px', color: '#ffffff',
  stroke: '#0b2a3a', strokeThickness: 6,
};

export function clamPreview(scene) {
  const ax = scene.axolotl;
  const clam = scene.clams.list.find((c) => !c.black);
  const black = scene.clams.list.find((c) => c.black);
  scene.setEnergy(60);
  scene.setHealth(HEALTH.hearts * 4 - 6); // (some hearts missing, to see pearls give them back)
  const caption = scene.add.text(scene.scale.width / 2, scene.scale.height - 60, '', CAPTION_STYLE)
    .setOrigin(0.5).setScrollFactor(0).setDepth(120);

  // Keep a clam shut until the script opens it.
  const hold = (c) => { c.state = 'closed'; c.angle = 0; c.timer = 999; c.hasPearl = true; };
  hold(clam);
  if (black) hold(black);

  // Put the axolotl somewhere and look there.
  const place = (x, y, facing) => {
    ax.stopGuiding();
    ax.vel.set(0, 0);
    ax.sprite.setPosition(x, y);
    ax.setMode('water');
    ax.facing = facing;
    scene.cameras.main.stopFollow();
    scene.cameras.main.centerOn(x + 120 * facing, y - 60);
    scene.time.delayedCall(400, () => scene.followAxolotl());
  };

  // Guide the axolotl from where it is toward (x, y), the guide point moving at speed.
  let glide = null;
  const glideTo = (x, y, speed) => {
    glide = { x: ax.x, y: ax.y, toX: x, toY: y, speed };
  };
  const onUpdate = (time, delta) => {
    if (!glide) return;
    const dt = Math.min(delta, 50) / 1000;
    const dx = glide.toX - glide.x;
    const dy = glide.toY - glide.y;
    const d = Math.hypot(dx, dy);
    const step = glide.speed * dt;
    if (d <= step) { glide.x = glide.toX; glide.y = glide.toY; } else { glide.x += (dx / d) * step; glide.y += (dy / d) * step; }
    ax.guide(glide.x, glide.y);
  };
  scene.events.on('update', onUpdate);
  scene.events.once('shutdown', () => scene.events.off('update', onUpdate));
  const stop = () => { glide = null; ax.stopGuiding(); };

  const at = (seconds, fn) => scene.time.delayedCall(seconds * 1000, fn);
  const p = pearlAt(clam);
  // The mouth is ahead of the axolotl's middle, so the guide point stops a little short.
  const mouthAhead = Math.abs(ax.mouth().x - ax.x);

  // 1. Sneak up from behind, slowly.
  place(p.x - 320 * clam.dir, p.y - 50, clam.dir);
  caption.setText('Open all the way: sneak up from behind, slowly');
  at(0.8, () => open(clam, true));
  at(1.8, () => glideTo(p.x - mouthAhead * clam.dir, p.y, 85));
  at(7.5, () => {
    stop();
    snap(clam);
    clam.closedFor = 999;
  });

  // 2. From the front: it snaps shut.
  at(8.5, () => {
    hold(clam);
    place(p.x + 340 * clam.dir, p.y - 50, -clam.dir);
    caption.setText('From the front: it snaps shut');
  });
  at(9.3, () => open(clam, true));
  at(10.3, () => glideTo(p.x, p.y, 85));
  at(14.5, () => stop());

  // 3. From behind, rushing in: a flinch, then it snaps shut.
  at(15.5, () => {
    hold(clam);
    place(p.x - 340 * clam.dir, p.y - 50, clam.dir);
    caption.setText('From behind, but rushing in: it snaps shut');
  });
  at(16.3, () => open(clam, true));
  at(17.3, () => ax.dash(p.x, p.y));
  at(17.6, () => glideTo(p.x, p.y, 320));
  at(20.5, () => stop());

  // 4. A rare black-pearl clam, from above.
  if (!black) return;
  const b = pearlAt(black);
  at(21.5, () => {
    place(b.x - 150 * black.dir, b.y - 190, black.dir);
    caption.setText('A rare black-pearl clam: sneak down from above');
  });
  at(22.3, () => open(black, true));
  at(23.3, () => glideTo(b.x - mouthAhead * black.dir * 0.5, b.y - 8, 70));
  at(30, () => { stop(); caption.setText(''); });
}
