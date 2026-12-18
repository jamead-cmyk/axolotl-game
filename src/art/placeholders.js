// placeholders.js: draws simple stand-in pictures with shapes, so the game
// works before the real art is drawn. Each picture is saved as a texture under
// its name from artList.js. If a real drawing with that name was loaded,
// the placeholder is skipped.

import Phaser from 'phaser';
import { ART } from './artList.js';
import { drawCherryShrimp, drawSpinyShrimp, SHRIMP_W, SHRIMP_H } from './drawShrimp.js';

// Colors used across the placeholders.
const INK = 0x3a2430;

// Draw one texture with a Graphics object, unless real art already has that name.
function makeTexture(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g, width, height);
  g.generateTexture(key, width, height);
  g.destroy();
}

// A five-point (or any number) star made of points.
function starPoints(cx, cy, points, outer, inner) {
  const list = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    list.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return list;
}

// A cartoon hand with a pointing finger, used by the gesture hints.
function drawHand(g) {
  g.fillStyle(0xffffff, 1);
  g.lineStyle(4, 0x2b4a5a, 1);
  // finger (pointing up; the fingertip is at the top center, 64, 10)
  g.fillRoundedRect(52, 8, 24, 60, 12);
  g.strokeRoundedRect(52, 8, 24, 60, 12);
  // palm
  g.fillRoundedRect(36, 52, 64, 62, 20);
  g.strokeRoundedRect(36, 52, 64, 62, 20);
  // folded fingers and thumb
  g.lineBetween(76, 70, 98, 70);
  g.lineBetween(76, 86, 98, 86);
  g.fillEllipse(34, 78, 22, 34);
  g.strokeEllipse(34, 78, 22, 34);
}

// A round button with a picture on it.
function drawButton(g, color, drawIcon) {
  g.fillStyle(0x000000, 0.25);
  g.fillCircle(64, 68, 58);
  g.fillStyle(color, 1);
  g.fillCircle(64, 62, 58);
  g.lineStyle(6, 0xffffff, 1);
  g.strokeCircle(64, 62, 52);
  g.fillStyle(0xffffff, 1);
  drawIcon(g);
}

// Horizontal color bands, used to fake a smooth gradient.
function bands(g, width, y0, y1, top, bottom, steps = 24) {
  const c0 = Phaser.Display.Color.IntegerToColor(top);
  const c1 = Phaser.Display.Color.IntegerToColor(bottom);
  for (let i = 0; i < steps; i++) {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(c0, c1, steps - 1, i);
    g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
    const h = (y1 - y0) / steps;
    g.fillRect(0, y0 + i * h, width, h + 1);
  }
}

export function makePlaceholders(scene) {
  const make = (key, w, h, draw) => makeTexture(scene, key, w, h, draw);

  // ---------- Axolotl ----------
  // Drawn from the chosen look by drawAxolotl.js (BootScene and the customizing screen).

  // ---------- Good foods (warm colors, smooth round shapes, they move about) ----------
  make(ART.bloodworm, 48, 48, (g) => {
    g.lineStyle(7, 0xd12a3c, 1);
    g.beginPath();
    for (let i = 0; i <= 12; i++) {
      const x = 6 + i * 3;
      const y = 24 + Math.sin(i * 0.9) * 9;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
    g.fillStyle(0xd12a3c, 1);
    g.fillCircle(6, 24, 3.5);
    g.fillCircle(42, 24 + Math.sin(10.8) * 9, 3.5);
  });
  make(ART.earthworm, 64, 40, (g) => {
    // a long, chunky pink-brown worm with rings and a pale band
    g.lineStyle(9, 0xb8676b, 1);
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const x = 6 + i * 3.7;
      const y = 20 + Math.sin(i * 0.55) * 8;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
    g.fillStyle(0xb8676b, 1);
    g.fillCircle(6, 20, 4.5);
    g.fillCircle(58, 20 + Math.sin(7.7) * 8, 4.5);
    g.fillStyle(0xe2a0a0, 1);
    g.fillCircle(17, 20 + Math.sin(3 * 0.55) * 8, 5.5); // the pale band near the head
    g.lineStyle(1.5, 0x8a4448, 0.8);
    for (let i = 5; i <= 13; i += 2) {
      const x = 6 + i * 3.7;
      const y = 20 + Math.sin(i * 0.55) * 8;
      g.lineBetween(x, y - 4, x, y + 4);
    }
  });
  make(ART.shrimp, 48, 48, (g) => {
    g.fillStyle(0xffd2b0, 1);
    for (let i = 0; i < 6; i++) {
      g.fillCircle(14 + i * 5, 26 - Math.sin(i * 0.5) * 6, 7 - i * 0.6);
    }
    g.fillStyle(0xffb48a, 1);
    g.fillTriangle(40, 18, 47, 12, 47, 26); // tail fan
    g.lineStyle(2, 0xe0946a, 1);
    g.lineBetween(10, 22, 2, 10); // feelers
    g.lineBetween(10, 24, 2, 30);
    g.fillStyle(INK, 1);
    g.fillCircle(11, 23, 2);
  });
  // The two shrimp: see drawShrimp.js.
  make(ART.cherryShrimp, SHRIMP_W, SHRIMP_H, (g) => drawCherryShrimp(g, false));
  make(ART.cherryShrimpFlick, SHRIMP_W, SHRIMP_H, (g) => drawCherryShrimp(g, true));
  make(ART.spinyShrimp, SHRIMP_W, SHRIMP_H, (g) => drawSpinyShrimp(g, false));
  make(ART.spinyShrimpFlick, SHRIMP_W, SHRIMP_H, (g) => drawSpinyShrimp(g, true));
  make(ART.cricket, 48, 48, (g) => {
    g.lineStyle(3, 0x4f3a1c, 1);
    g.lineBetween(14, 30, 6, 42);  // legs
    g.lineBetween(26, 32, 22, 44);
    g.lineBetween(30, 28, 44, 42); // big jumping leg
    g.lineBetween(10, 20, 2, 6);   // antenna
    g.fillStyle(0x7a5a2a, 1);
    g.fillEllipse(26, 26, 34, 18);
    g.fillStyle(0x5a4020, 1);
    g.fillCircle(11, 23, 8);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(9, 21, 2.5);
  });
  make(ART.shiny, 48, 48, (g) => {
    g.fillStyle(0x4aa8ff, 1);
    g.fillCircle(24, 24, 17);
    g.fillStyle(0x9fd6ff, 1);
    g.fillCircle(20, 20, 9);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(17, 16, 4);
    g.fillPoints(starPoints(38, 10, 4, 8, 2), true);
  });

  // ---------- Bad foods (cold or murky colors, bumpy or spiky shapes) ----------
  make(ART.slime, 48, 48, (g) => {
    g.fillStyle(0xb5c437, 1);
    g.fillCircle(24, 28, 15);
    g.fillCircle(14, 22, 9);
    g.fillCircle(33, 19, 10);
    g.fillCircle(22, 14, 8);
    g.fillCircle(36, 33, 8);
    g.fillStyle(0x7f8c1e, 1);
    g.fillCircle(18, 30, 3);
    g.fillCircle(30, 24, 4);
    g.fillCircle(27, 36, 2.5);
  });
  make(ART.seedPod, 48, 48, (g) => {
    g.fillStyle(0x4a1f5c, 1);
    g.fillPoints(starPoints(24, 24, 9, 23, 11), true);
    g.fillStyle(0x6e3487, 1);
    g.fillCircle(24, 24, 10);
    g.lineStyle(2, 0x2a0f36, 1);
    g.strokeCircle(24, 24, 10);
  });

  // ---------- Level pieces ----------
  make(ART.bgSky, 1280, 260, (g, w) => {
    bands(g, w, 0, 260, 0x8fd3ff, 0xd8f2ff, 16);
    // distant tree line
    g.fillStyle(0x6fae6a, 1);
    for (let x = -20; x < w + 40; x += 70) {
      g.fillCircle(x, 236, 42);
      g.fillCircle(x + 35, 226, 34);
    }
    // a few clouds
    g.fillStyle(0xffffff, 0.9);
    for (const [cx, cy] of [[200, 70], [640, 50], [1050, 90]]) {
      g.fillEllipse(cx, cy, 120, 40);
      g.fillEllipse(cx + 40, cy - 14, 80, 40);
      g.fillEllipse(cx - 40, cy - 8, 70, 30);
    }
  });
  make(ART.bgFar, 1280, 720, (g, w) => {
    bands(g, w, 0, 720, 0x3fa7c6, 0x0d4a63, 24);
    // soft far-away weeds
    g.fillStyle(0x1f6f7f, 0.6);
    for (let x = 0; x < w; x += 90) {
      g.fillEllipse(x + 30, 640, 40, 180);
      g.fillEllipse(x + 70, 660, 30, 130);
    }
  });
  make(ART.bgMid, 1280, 720, (g, w) => {
    g.fillStyle(0x1a5e6e, 0.7);
    for (let x = 0; x < w; x += 320) {
      g.fillEllipse(x + 80, 690, 220, 120);  // far rocks
      g.fillEllipse(x + 240, 700, 160, 90);
    }
  });
  make(ART.waterSurface, 128, 32, (g) => {
    g.fillStyle(0xbff0ff, 0.55);
    g.beginPath();
    g.moveTo(0, 32);
    for (let x = 0; x <= 128; x += 4) {
      g.lineTo(x, 14 + Math.sin((x / 128) * Math.PI * 2) * 5);
    }
    g.lineTo(128, 32);
    g.closePath();
    g.fillPath();
    g.lineStyle(3, 0xffffff, 0.9);
    g.beginPath();
    for (let x = 0; x <= 128; x += 4) {
      const y = 14 + Math.sin((x / 128) * Math.PI * 2) * 5;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
  });
  make(ART.eelgrass, 64, 200, (g) => {
    g.fillStyle(0x3f9a4e, 1);
    g.fillPoints([{ x: 18, y: 200 }, { x: 8, y: 60 }, { x: 22, y: 0 }, { x: 28, y: 200 }], true);
    g.fillStyle(0x56b863, 1);
    g.fillPoints([{ x: 30, y: 200 }, { x: 40, y: 40 }, { x: 52, y: 70 }, { x: 40, y: 200 }], true);
    g.fillStyle(0x2f7f3c, 1);
    g.fillPoints([{ x: 40, y: 200 }, { x: 58, y: 100 }, { x: 62, y: 120 }, { x: 48, y: 200 }], true);
  });
  make(ART.log, 160, 60, (g) => {
    g.fillStyle(0x7a5232, 1);
    g.fillRoundedRect(4, 10, 150, 44, 20);
    g.fillStyle(0xc89a64, 1);
    g.fillEllipse(140, 32, 26, 40);
    g.lineStyle(2, 0x7a5232, 1);
    g.strokeEllipse(140, 32, 14, 24);
  });
  make(ART.rock, 120, 70, (g) => {
    g.fillStyle(0x6b7b80, 1);
    g.fillEllipse(60, 44, 116, 52);
    g.fillStyle(0x8a9a9f, 1);
    g.fillEllipse(48, 34, 60, 24);
  });
  make(ART.bubble, 24, 24, (g) => {
    g.lineStyle(2, 0xffffff, 0.8);
    g.strokeCircle(12, 12, 10);
    g.fillStyle(0xffffff, 0.8);
    g.fillCircle(8, 8, 2.5);
  });
  make(ART.finish, 256, 256, (g) => {
    // a warm, cozy light: the end of the level, glowing inside the big pot
    for (let r = 120; r > 20; r -= 10) {
      g.fillStyle(0xfff2a0, 0.1);
      g.fillCircle(128, 128, r);
    }
    g.fillStyle(0xffffff, 0.9);
    g.fillPoints(starPoints(128, 128, 5, 40, 18), true);
  });
  make(ART.logJam, 256, 256, (g) => {
    // a round pile of sticks and little logs, stuffed into the pot's mouth
    g.fillStyle(0x4a2e1a, 1);
    g.fillCircle(128, 128, 118);
    const sticks = [
      [30, 90, 220, 70], [24, 150, 230, 170], [50, 210, 200, 120], [60, 40, 190, 230],
      [20, 120, 236, 120], [90, 20, 150, 240], [40, 60, 220, 200], [200, 40, 50, 190],
    ];
    for (const [x1, y1, x2, y2] of sticks) {
      g.lineStyle(20, 0x6b4428, 1);
      g.lineBetween(x1, y1, x2, y2);
      g.lineStyle(8, 0x9a6a40, 1);
      g.lineBetween(x1, y1, x2, y2);
    }
    for (const [x, y] of [[80, 100], [160, 90], [120, 170], [180, 160], [70, 170]]) {
      g.fillStyle(0x6b4428, 1);
      g.fillCircle(x, y, 22);
      g.fillStyle(0xc0905a, 1);
      g.fillCircle(x, y, 16);
      g.lineStyle(2, 0x8a5e38, 1);
      g.strokeCircle(x, y, 8);
    }
  });

  // ---------- Threats ----------
  make(ART.turtle, 200, 120, (g) => {
    // a baby snapping turtle facing right: cartoony, round, a bit grumpy
    g.fillStyle(0x5d6b3a, 1);
    g.fillTriangle(8, 70, 40, 58, 40, 82);          // pointy tail
    g.fillEllipse(70, 98, 26, 22);                  // back leg
    g.fillEllipse(130, 100, 26, 22);                // front leg
    g.fillStyle(0x6f5a2e, 1);
    g.fillEllipse(96, 64, 130, 76);                 // shell
    g.fillStyle(0x87703c, 1);
    for (const [x, y] of [[66, 50], [96, 42], [126, 50], [80, 72], [112, 72]]) {
      g.fillPoints(starPoints(x, y, 3, 14, 9), true); // little ridges on the shell
    }
    g.fillStyle(0x8a9a52, 1);
    g.fillEllipse(96, 92, 120, 18);                 // belly edge
    g.fillStyle(0x6f7f40, 1);
    g.fillEllipse(166, 70, 50, 40);                 // head
    g.fillTriangle(176, 74, 198, 80, 176, 88);      // hooked beak
    g.fillStyle(0xffe066, 1);
    g.fillCircle(172, 62, 7);                       // eye
    g.fillStyle(INK, 1);
    g.fillCircle(174, 62, 3.5);
    g.lineStyle(3, INK, 1);
    g.lineBetween(163, 54, 178, 56);                // grumpy brow
  });
  make(ART.warning, 128, 128, (g) => {
    g.lineStyle(6, 0xffe066, 0.9);
    g.strokeCircle(64, 64, 56);
    g.lineStyle(3, 0xffffff, 0.7);
    g.strokeCircle(64, 64, 42);
  });
  make(ART.startle, 128, 128, (g) => {
    g.fillStyle(0xffffff, 0.9);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillTriangle(
        64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30,
        64 + Math.cos(a + 0.15) * 60, 64 + Math.sin(a + 0.15) * 60,
        64 + Math.cos(a - 0.15) * 60, 64 + Math.sin(a - 0.15) * 60
      );
    }
  });

  // ---------- Level 1: the aquarium ----------
  make(ART.room, 512, 300, (g, w) => {
    // a soft room wall above the tank, with the tank's rim at the bottom
    bands(g, w, 0, 270, 0xf3e6d0, 0xe2cfb2, 12);
    g.fillStyle(0xd8c3a2, 1);
    for (let x = 30; x < w; x += 128) g.fillRect(x, 0, 6, 270); // wallpaper stripes
    g.fillStyle(0x2b2f36, 1);
    g.fillRect(0, 270, w, 30);                                  // the tank's black rim
    g.fillStyle(0x4a505a, 1);
    g.fillRect(0, 270, w, 6);
  });
  make(ART.dock, 340, 90, (g) => {
    // a floating cork-and-wood dock, like a turtle dock in a real tank
    g.fillStyle(0x7a5232, 1);
    g.fillRoundedRect(0, 18, 340, 56, 14);
    g.fillStyle(0xa0703f, 1);
    for (let x = 6; x < 330; x += 56) g.fillRoundedRect(x, 22, 50, 20, 6); // planks
    g.fillStyle(0xc8a070, 1);
    for (let x = 20; x < 330; x += 34) g.fillCircle(x, 60, 5);              // cork bumps
    g.fillStyle(0x5fb34a, 1);
    g.fillRoundedRect(0, 8, 340, 16, 8);                                    // moss on top
    for (let x = 10; x < 330; x += 22) g.fillTriangle(x, 12, x + 6, 0, x + 12, 12);
  });

  // ---------- UI ----------
  make(ART.energyMarker, 32, 64, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRect(14, 4, 4, 58);
    g.fillStyle(0xffd23f, 1);
    g.fillTriangle(18, 4, 32, 12, 18, 20); // a little flag
  });
  make(ART.energyGlow, 64, 64, (g) => {
    for (let r = 32; r > 4; r -= 4) {
      g.fillStyle(0xfff08a, 0.12);
      g.fillCircle(32, 32, r);
    }
  });
  make(ART.hintGuide, 128, 128, (g) => drawHand(g));
  make(ART.hintTap, 128, 128, (g) => drawHand(g));
  make(ART.hintSlingshot, 128, 128, (g) => drawHand(g));
  // A mouse pointer; its tip is at (14, 8).
  make(ART.hintMouse, 96, 96, (g) => {
    const arrow = [[14, 8], [14, 74], [31, 59], [43, 86], [56, 80], [44, 54], [66, 54]]
      .map(([x, y]) => ({ x, y }));
    g.fillStyle(0xffffff, 1);
    g.fillPoints(arrow, true);
    g.lineStyle(4, 0x2b4a5a, 1);
    g.strokePoints(arrow, true, true);
  });
  // "Not this one": a red ring with a slash, laid over a bad food.
  make(ART.hintNo, 96, 96, (g) => {
    g.lineStyle(9, 0xff5a5a, 1);
    g.strokeCircle(48, 48, 38);
    g.lineBetween(22, 22, 74, 74);
  });
  // Learn to play: a hand tapping, with two little tap ripples.
  make(ART.buttonLearn, 128, 128, (g) => drawButton(g, 0xf08a3c, (b) => {
    b.fillRoundedRect(58, 40, 16, 34, 8);            // finger
    b.fillRoundedRect(44, 64, 42, 34, 12);           // palm
    b.fillEllipse(43, 80, 14, 22);                   // thumb
    b.lineStyle(5, 0xffffff, 1);
    b.beginPath();
    b.arc(66, 36, 14, Math.PI * 1.15, Math.PI * 1.85);
    b.strokePath();
    b.beginPath();
    b.arc(66, 36, 24, Math.PI * 1.2, Math.PI * 1.8);
    b.strokePath();
  }));
  make(ART.buttonPlay, 128, 128, (g) => drawButton(g, 0x3cb371, (b) => {
    b.fillTriangle(48, 34, 48, 90, 94, 62);
  }));
  make(ART.buttonRestart, 128, 128, (g) => drawButton(g, 0x3c8dc4, (b) => {
    b.lineStyle(10, 0xffffff, 1);
    b.beginPath();
    b.arc(64, 62, 26, -0.9, 4.0);
    b.strokePath();
    b.fillTriangle(78, 22, 96, 44, 70, 48); // arrow head
  }));
  make(ART.buttonHome, 128, 128, (g) => drawButton(g, 0xe0a030, (b) => {
    b.fillTriangle(30, 64, 64, 30, 98, 64); // roof
    b.fillRect(42, 62, 44, 32);              // house
    b.fillStyle(0xe0a030, 1);
    b.fillRect(58, 74, 12, 20);              // door
  }));
  make(ART.pause, 96, 96, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillCircle(48, 50, 40);
    g.fillStyle(0x2b6f8a, 1);
    g.fillCircle(48, 46, 40);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(32, 28, 12, 36, 4);
    g.fillRoundedRect(52, 28, 12, 36, 4);
  });
  // ---------- Customizing screen ----------
  make(ART.buttonSurprise, 128, 128, (g) => drawButton(g, 0x9b6bd6, (b) => {
    b.fillRoundedRect(36, 34, 56, 56, 12);           // a die
    b.fillStyle(0x9b6bd6, 1);
    for (const [x, y] of [[50, 48], [78, 48], [64, 62], [50, 76], [78, 76]]) b.fillCircle(x, y, 5);
  }));
  make(ART.buttonSkip, 128, 128, (g) => drawButton(g, 0x3c8dc4, (b) => {
    b.fillTriangle(34, 38, 34, 86, 64, 62);           // fast-forward
    b.fillTriangle(64, 38, 64, 86, 94, 62);
  }));
  make(ART.buttonDone, 128, 128, (g) => drawButton(g, 0x3cb371, (b) => {
    b.lineStyle(14, 0xffffff, 1);                     // a check mark
    b.beginPath();
    b.moveTo(38, 64);
    b.lineTo(56, 82);
    b.lineTo(92, 42);
    b.strokePath();
  }));
  make(ART.buttonCustomize, 128, 128, (g) => drawButton(g, 0xe0538a, (b) => {
    b.lineStyle(12, 0xffffff, 1);                     // a paintbrush handle...
    b.lineBetween(84, 34, 56, 70);
    b.fillStyle(0xffd23f, 1);                         // ...and a painted tip
    b.fillCircle(50, 78, 13);
    b.fillTriangle(38, 84, 46, 98, 58, 86);
  }));
  // ---------- Music and sound buttons (title and pause screens) ----------
  make(ART.buttonMusic, 128, 128, (g) => drawButton(g, 0x2b8f8a, (b) => {
    b.fillEllipse(48, 84, 26, 20);                    // a music note
    b.fillEllipse(84, 76, 26, 20);
    b.fillRect(57, 36, 7, 48);
    b.fillRect(93, 28, 7, 48);
    b.fillTriangle(57, 36, 100, 26, 100, 40);
    b.fillTriangle(57, 36, 57, 48, 100, 40);
  }));
  make(ART.buttonSound, 128, 128, (g) => drawButton(g, 0x2b8f8a, (b) => {
    b.fillRect(32, 50, 18, 24);                       // a speaker...
    b.fillTriangle(48, 50, 70, 30, 70, 94);
    b.fillTriangle(48, 74, 70, 94, 48, 50);
    b.lineStyle(6, 0xffffff, 1);                      // ...and two sound waves
    b.beginPath();
    b.arc(72, 62, 14, -0.8, 0.8);
    b.strokePath();
    b.beginPath();
    b.arc(72, 62, 26, -0.8, 0.8);
    b.strokePath();
  }));
  make(ART.buttonOff, 128, 128, (g) => {
    g.lineStyle(16, 0x2b8f8a, 1);                     // a slash, with an edge
    g.lineBetween(28, 26, 100, 98);
    g.lineStyle(9, 0xff6b6b, 1);
    g.lineBetween(28, 26, 100, 98);
  });
  const tab = (key, drawIcon) => make(key, 96, 96, (g) => {
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(48, 48, 44);
    drawIcon(g);
  });
  tab(ART.tabMorph, (g) => {                         // four morph color dots
    [[0xf7d3de, 34, 34], [0xf2c14e, 62, 34], [0x6d6b3c, 34, 62], [0xb9a5cc, 62, 62]].forEach(([c, x, y]) => {
      g.fillStyle(c, 1); g.fillCircle(x, y, 13);
      g.lineStyle(2, INK, 0.5); g.strokeCircle(x, y, 13);
    });
  });
  tab(ART.tabGills, (g) => {                          // three feathery gills
    g.fillStyle(0xe8538f, 1);
    for (const a of [-2.3, -1.57, -0.84]) {
      for (let i = 0; i < 6; i++) g.fillCircle(48 + Math.cos(a) * i * 7, 74 + Math.sin(a) * i * 7, 6 - i * 0.6);
    }
  });
  tab(ART.tabPattern, (g) => {                        // a freckled body
    g.fillStyle(0xf6a6c1, 1); g.fillEllipse(48, 50, 70, 40);
    g.fillStyle(0xb5607e, 1);
    for (const [x, y] of [[30, 44], [42, 56], [54, 40], [62, 58], [70, 46], [38, 36]]) g.fillCircle(x, y, 3.5);
  });
  tab(ART.tabTail, (g) => {                           // a tail fin
    g.fillStyle(0xe07aa0, 1);
    g.fillPoints([{ x: 14, y: 48 }, { x: 40, y: 30 }, { x: 82, y: 38 }, { x: 82, y: 58 }, { x: 40, y: 66 }], true);
    g.fillStyle(0xf6a6c1, 1);
    g.fillPoints([{ x: 26, y: 48 }, { x: 82, y: 42 }, { x: 82, y: 54 }], true);
  });
  tab(ART.tabEyes, (g) => {                           // an eye
    g.fillStyle(0xf6a6c1, 1); g.fillEllipse(48, 48, 64, 44);
    g.fillStyle(INK, 1); g.fillCircle(48, 48, 15);
    g.fillStyle(0xffffff, 1); g.fillCircle(53, 42, 5);
  });
  tab(ART.tabColors, (g) => {                         // a paint palette
    g.fillStyle(0xe9c99a, 1); g.fillEllipse(48, 50, 72, 56);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(60, 64, 8);
    [[0xe8538f, 30, 44], [0xf2c14e, 44, 32], [0x6d6b3c, 62, 32], [0xb9a5cc, 72, 48]].forEach(([c, x, y]) => {
      g.fillStyle(c, 1); g.fillCircle(x, y, 8);
    });
  });
  make(ART.selectRing, 64, 64, (g) => {
    g.lineStyle(6, 0xffd23f, 1);
    g.strokeCircle(32, 32, 28);
  });

  make(ART.levelComplete, 600, 380, (g) => {
    g.fillStyle(0x0b2a3a, 0.85);
    g.fillRoundedRect(0, 0, 600, 380, 40);
    g.lineStyle(8, 0xffd23f, 1);
    g.strokeRoundedRect(4, 4, 592, 372, 36);
    // a big happy star
    g.fillStyle(0xffd23f, 1);
    g.fillPoints(starPoints(300, 120, 5, 90, 40), true);
    g.fillStyle(INK, 1);
    g.fillCircle(282, 112, 6);
    g.fillCircle(318, 112, 6);
    g.lineStyle(5, INK, 1);
    g.beginPath();
    g.arc(300, 124, 18, 0.3, Math.PI - 0.3);
    g.strokePath();
  });
  make(ART.finishArrow, 64, 64, (g) => {
    g.fillStyle(0xfff2a0, 0.35);
    g.fillCircle(32, 32, 30);
    g.fillStyle(0xffd23f, 1);
    g.fillTriangle(18, 14, 52, 32, 18, 50);
  });

  // ---------- Effects ----------
  make(ART.dashTrail, 32, 32, (g) => {
    g.lineStyle(3, 0xffffff, 0.8);
    g.strokeCircle(16, 16, 11);
  });
  make(ART.chargeGlow, 256, 256, (g) => {
    for (let r = 128; r > 8; r -= 8) {
      g.fillStyle(0xffffff, 0.07);
      g.fillCircle(128, 128, r);
    }
  });
  make(ART.chargeDot, 16, 16, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 6);
  });
  make(ART.eatSparkle, 32, 32, (g) => {
    g.fillStyle(0xfff3a0, 1);
    g.fillPoints(starPoints(16, 16, 4, 15, 4), true);
  });
  make(ART.suction, 96, 96, (g) => {
    g.lineStyle(4, 0xffffff, 0.7);
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(48, 48, 14 + i * 12, i * 2, i * 2 + 2.2);
      g.strokePath();
    }
  });
  make(ART.spitPuff, 96, 96, (g) => {
    g.fillStyle(0xc7d39a, 0.9);
    g.fillCircle(48, 52, 22);
    g.fillCircle(30, 44, 16);
    g.fillCircle(66, 42, 18);
    g.fillCircle(50, 30, 14);
  });
  make(ART.splash, 192, 128, (g) => {
    g.fillStyle(0xdff8ff, 0.9);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      g.fillEllipse(96 + Math.cos(a) * 60, 100 + Math.sin(a) * 70, 14, 26);
    }
    g.fillEllipse(96, 110, 150, 24);
  });
  make(ART.breakPiece, 64, 32, (g) => {
    g.fillStyle(0x6b4428, 1);
    g.fillRoundedRect(2, 4, 60, 24, 10);
    g.fillStyle(0xc0905a, 1);
    g.fillEllipse(54, 16, 12, 20);
  });
  make(ART.foodPop, 64, 64, (g) => {
    g.lineStyle(4, 0xffffff, 0.9);
    g.strokeCircle(32, 32, 24);
  });
}
