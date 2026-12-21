// level1.js: where things go in the first level, the aquarium.
//
// The level is built from James's painting, repeated three times side by side
// (normal, flipped, normal). Things that line up with the painting (the sand,
// the stone piles, the pots) are written in the painting's own pixels
// (0..1920 across, 0..1080 down) and turned into level positions by the helpers
// below. Everything else (foods, turtles, the start) is in level positions:
// x runs 0 to 4896 left to right, y runs down; the waterline is at 280.
//
// Later this can come from a map made in Tiled; for now it is a simple list.

import { PAINT, LEVEL, SHORE } from '../config.js';

const PANEL_W = PAINT.width * PAINT.scale;

// ---------- the painting, in its own pixels ----------

// The top of the walkable ground across the painting: the sand, rising over
// the stone piles. Pairs of [x, y]. The axolotl walks along this line.
const GROUND = [
  [0, 975], [150, 960], [230, 925], [330, 932], [400, 962],
  [640, 955], [700, 840], [790, 828], [850, 885], [880, 940],
  [1110, 945], [1150, 885], [1200, 895], [1240, 962],
  [1500, 962], [1545, 885], [1700, 872], [1800, 885], [1860, 952], [1920, 975],
];

// The open mouths of the three pots (centre and radius). Inside a pot
// the axolotl is hidden from the turtle.
const POTS = [
  { x: 540, y: 760, r: 140 },   // left pot
  { x: 962, y: 770, r: 100 },   // small middle pot
  { x: 1350, y: 775, r: 160 },  // big right pot
];

// Turn a painting x into level x for one copy (panel) of the painting.
function panelX(panel, px) {
  const flipped = PAINT.panels[panel] === 'flipped';
  return panel * PANEL_W + (flipped ? PAINT.width - px : px) * PAINT.scale;
}
function paintY(py) {
  return PAINT.top + py * PAINT.scale;
}

// ---------- helpers the game uses ----------

// ---------- the shore (design doc, section 9, "The shore and the bubble helmet") ----------

// The sand at the right end of the painting, where the shore begins.
const SHORE_FOOT_Y = paintY(GROUND[GROUND.length - 1][1]);
// The bank tops out just above the waterline at the water's edge.
const EDGE_Y = LEVEL.waterY - 4;

// The shore's ground height (y) at a level x past the painting: flat sand, the
// bank rising out of the water (a smooth S-curve), then rolling, mossy land.
export function shoreGroundAt(x) {
  const bankFrom = SHORE.startX + SHORE.flat;
  if (x <= bankFrom) return SHORE_FOOT_Y;
  if (x <= SHORE.edgeX) {
    const t = (x - bankFrom) / SHORE.slope;
    return SHORE_FOOT_Y + (EDGE_Y - SHORE_FOOT_Y) * (1 - Math.cos(Math.PI * t)) / 2;
  }
  // Up from the water's edge onto the land over the first 160 pixels, then gentle bumps.
  const d = x - SHORE.edgeX;
  const rise = Math.min(1, d / 160);
  const ease = rise * rise * (3 - 2 * rise);
  const bumps = 9 * Math.sin(d / 170) + 5 * Math.sin(d / 61 + 1.3);
  return EDGE_Y + (SHORE.landY + bumps * ease - EDGE_Y) * ease;
}

// Where the bank comes within 50 pixels of the waterline: past this, walking up
// the bank means climbing out of the water.
export const BANK_X = (() => {
  for (let x = SHORE.startX + SHORE.flat; x < SHORE.edgeX; x += 2) {
    if (shoreGroundAt(x) < LEVEL.waterY + 50) return x;
  }
  return SHORE.edgeX;
})();

// Is this spot on the shore's land (above the water, past the water's edge)?
export function onShoreLand(x) {
  return x > SHORE.edgeX;
}

// The ground height (y) at any level x.
export function floorAt(x) {
  if (x > SHORE.startX) return shoreGroundAt(x);
  const panel = Math.max(0, Math.min(PAINT.panels.length - 1, Math.floor(x / PANEL_W)));
  const flipped = PAINT.panels[panel] === 'flipped';
  let px = (x - panel * PANEL_W) / PAINT.scale;
  if (flipped) px = PAINT.width - px;
  for (let i = 1; i < GROUND.length; i++) {
    const [x0, y0] = GROUND[i - 1];
    const [x1, y1] = GROUND[i];
    if (px <= x1) {
      const t = (px - x0) / (x1 - x0);
      return paintY(y0 + (y1 - y0) * Math.max(0, Math.min(1, t)));
    }
  }
  return paintY(GROUND[GROUND.length - 1][1]);
}

// Every pot in the level, in level positions.
function allPots() {
  const pots = [];
  PAINT.panels.forEach((_, panel) => {
    for (const pot of POTS) {
      pots.push({ x: panelX(panel, pot.x), y: paintY(pot.y), r: pot.r * PAINT.scale, panel });
    }
  });
  return pots;
}

// The big pot in the last copy of the painting holds the finish.
const BIG_POT = { x: panelX(2, 1350), y: paintY(775), r: 160 * PAINT.scale };

export const LEVEL1 = {
  start: { x: 700, y: 560 },

  // The finish glows inside the big pot at the far right, plugged by a pile of
  // sticks that only a strong charged dash can break.
  finish: { x: BIG_POT.x, y: BIG_POT.y, radius: BIG_POT.r * 0.75 },
  obstacle: { x: BIG_POT.x, y: BIG_POT.y, radius: BIG_POT.r },

  // Pots the axolotl can hide in (all of them except the plugged one).
  hideSpots: allPots().filter((pot) => Math.abs(pot.x - BIG_POT.x) > 5),

  // Two baby snapping turtles, each paddling around its own part of the tank.
  // They start well away from the start, so there's time to learn to swim first.
  turtles: [
    { x: 2300, y: 700, minX: 1750, maxX: 2900, minY: 480, maxY: 900 },
    { x: 3700, y: 620, minX: 3300, maxX: 4150, minY: 450, maxY: 880 },
  ],

  // A few hatchlings (design doc, section 9, "Snapping turtles"): tiny baby
  // turtles that just paddle around their part of the tank. Harmless.
  hatchlings: [
    { x: 1350, y: 560, minX: 1100, maxX: 1700, minY: 420, maxY: 820 },
    { x: 2600, y: 800, minX: 2350, maxX: 3050, minY: 450, maxY: 880 },
    { x: 4350, y: 520, minX: 4150, maxX: 4650, minY: 420, maxY: 820 },
  ],

  // Rare finds (design doc, section 16, "Coming back"). Now and then one rare
  // food turns up at one of these spots (a different one each time).
  rareSpots: [
    { x: 1650, y: 420 }, { x: 2240, y: 640 }, { x: 2900, y: 860 },
    { x: 3380, y: 560 }, { x: 4020, y: 740 }, { x: 4380, y: 420 },
  ],

  // A gift bubble (a decoration for the home tank) hides in one of these spots
  // each run: tucked inside a flower pot or up by the waterline.
  giftSpots: [
    ...allPots().filter((pot) => Math.abs(pot.x - BIG_POT.x) > 5 && pot.x > 700)
      .map((pot) => ({ x: pot.x, y: pot.y + pot.r * 0.25 })),
    { x: 1900, y: 320 }, { x: 3520, y: 320 },
  ],

  // Pearl clams (design doc, section 16, "Pearl clams"): the aquarium's three
  // pearls, one in each clam (slot: which pearl it holds). x is the middle of the
  // clam; it sits on the sand or stone pile there. dir: the way its opening faces
  // (1 = right, -1 = left); sneak up from the other side. The first faces away
  // from where the player comes from, so it's the easy one; the second faces
  // them, so they have to swim around it. All are past the first stretch, kept
  // clear of the pots, the hydra and the plants.
  clams: [
    { x: 1640, dir: 1, slot: 0 },
    { x: 2610, dir: -1, slot: 1 },
    { x: 3270, dir: 1, slot: 2 },
  ],
  // Where a rare black-pearl clam turns up, in the runs it does (config.js CLAM.blackChance).
  blackClamSpots: [
    { x: 4140, dir: -1 },  // on the sand between the small pot and the big pot, fully in view; sneak up from the right or from above
  ],

  // Hiding plants (design doc, section 9, "Hiding plants"): light green Anubias
  // and Java fern growing on the sand and the stone piles (like real ones, tied
  // to rocks). kind picks the drawing (see objects/Plants.js); x is the level
  // position of its root. They're spaced 900 to 960 apart, so one or two are
  // on screen at any time (on screens up to about 1600 wide; the game is
  // 1280 wide) at their size (config.js PLANT.size), and kept clear of the hydra.
  plants: [
    { kind: 'javaFern', x: 100 },          // under the dock, by the start
    { kind: 'anubiasNana', x: 1000 },      // between two pots (Learn to play uses this one)
    { kind: 'anubiasBarteri', x: 1910 },   // the first turtle's part
    { kind: 'javaFern', x: 2870 },
    { kind: 'anubiasNana', x: 3830 },      // the second turtle's part
    { kind: 'anubiasBarteri', x: 4730 },   // past the big pot
  ],

  // Good foods: bloodworms and earthworms (half as many as at first, December 19,
  // 2026), plus the cherry shrimp and bladder snails below. Bad foods are few.
  // Each bloodworm spot holds a bundle of 2 or 3 small bloodworms (config.js WORM).
  // Earthworms in the water slowly sink to the sand and wriggle there.
  foods: [
    // first copy of the painting: learning to swim and eat
    { type: 'bloodworm', x: 560, y: 440 },
    { type: 'earthworm', x: 820, y: 520 },
    { type: 'bloodworm', x: 1100, y: 640 },
    { type: 'bloodworm', x: 1520, y: 420 },
    // second copy: the first turtle lives here
    { type: 'earthworm', x: 1700, y: 560 },
    { type: 'bloodworm', x: 2000, y: 720 },
    { type: 'bloodworm', x: 2480, y: 400 },
    { type: 'earthworm', x: 2650, y: 600 },
    { type: 'bloodworm', x: 2950, y: 460 },
    // third copy: the second turtle, then the big pot
    { type: 'bloodworm', x: 3480, y: 700 },
    { type: 'earthworm', x: 3650, y: 440 },
    { type: 'bloodworm', x: 4700, y: 520 },
    { type: 'earthworm', x: 4800, y: 400 },

    // Bad foods (design doc, section 4, "Hydra and bottle caps").
    // Hydra stand on the sand (the y doesn't matter: they're placed on it),
    // outside the pots so a hiding axolotl never bumps one.
    // (The first one is past the sand that Learn to play walks along, x 990 to 1250.)
    { type: 'hydra', x: 1440, y: 2000 },
    { type: 'hydra', x: 2300, y: 2000 },
    { type: 'hydra', x: 3000, y: 2000 },
    { type: 'hydra', x: 3560, y: 2000 },
    { type: 'hydra', x: 3960, y: 2000 },
    // Bottle caps are rare: two of them, drifting down now and then from the top.
    { type: 'bottleCap', x: 2560, y: 0 },
    { type: 'bottleCap', x: 3900, y: 0 },

    // shrimp (design doc, section 4): from the second copy on, after the
    // player has learned to swim and eat. A y deep in the sand means "walks on
    // the sand" (it's placed on the sand); otherwise it hovers in the water.
    // Cherry shrimp (good) dart away head-on: sneak up from behind. Now and then
    // one turns up in a rare color: blue, yellow or green (see Foods.js).
    // 11 cherry and 5 spiny (25% more than the first 7 and 3, then 20% more again,
    // December 19, 2026).
    { type: 'cherryShrimp', x: 1960, y: 2000 },
    { type: 'cherryShrimp', x: 2100, y: 2000 },
    { type: 'cherryShrimp', x: 2420, y: 2000 },
    { type: 'cherryShrimp', x: 2780, y: 640 },
    { type: 'cherryShrimp', x: 3050, y: 560 },
    { type: 'cherryShrimp', x: 3200, y: 2000 },
    { type: 'cherryShrimp', x: 3760, y: 2000 },
    { type: 'cherryShrimp', x: 4250, y: 560 },
    { type: 'cherryShrimp', x: 4650, y: 2000 },
    { type: 'cherryShrimp', x: 3600, y: 640 },
    { type: 'cherryShrimp', x: 4450, y: 2000 },
    // Spiny shrimp (bad): light gray, striped and spiky. They dart too.
    { type: 'spinyShrimp', x: 2150, y: 780 },
    { type: 'spinyShrimp', x: 2620, y: 2000 },
    { type: 'spinyShrimp', x: 3450, y: 720 },
    { type: 'spinyShrimp', x: 3980, y: 2000 },
    { type: 'spinyShrimp', x: 4100, y: 640 },

    // Snails (design doc, section 4, "Snails"): they crawl slowly along the sand
    // and over the stone piles (the y doesn't matter: they're placed on the ground).
    // Bladder snails (good): small, light honey shells. From the end of the first
    // copy of the painting, past the sand Learn to play walks along (x 990 to 1250).
    { type: 'bladderSnail', x: 1600, y: 2000 },
    { type: 'bladderSnail', x: 1800, y: 2000 },   // on the stone pile
    { type: 'bladderSnail', x: 2620, y: 2000 },   // on the stone pile
    { type: 'bladderSnail', x: 3150, y: 2000 },
    { type: 'bladderSnail', x: 3840, y: 2000 },   // on the stone pile
    { type: 'bladderSnail', x: 4620, y: 2000 },   // on the stone pile
    // Trumpet snails (bad): big, dark, hard, pointy shells. Kept clear of the hydra.
    { type: 'trumpetSnail', x: 2040, y: 2000 },
    { type: 'trumpetSnail', x: 2760, y: 2000 },
    { type: 'trumpetSnail', x: 3380, y: 2000 },
    { type: 'trumpetSnail', x: 4260, y: 2000 },   // on the stone pile

    // on the floating dock: earthworms and a shiny find, worth the trip
    { type: 'earthworm', x: 170, y: 244 },
    { type: 'shiny', x: 40, y: 238 },

    // On the shore (design doc, section 9): earthworms in the moss, worth the
    // walk, and a shiny find at the far end, more than a screen from the water.
    // (The y doesn't matter: they're placed on the ground.)
    { type: 'earthworm', x: 6060, y: 'shore' },
    { type: 'earthworm', x: 6620, y: 'shore' },
    { type: 'earthworm', x: 7180, y: 'shore' },
    { type: 'shiny', x: 7480, y: 'shore' },
  ],

  // The pirate chest bubbler (design doc, section 9, "The shore and the bubble
  // helmet"): on the sand at the foot of the shore, so a big bubble's helmet
  // can be taken straight up onto the land. firstIn: seconds before it first opens.
  chests: [
    { x: SHORE.startX + 88, firstIn: 12 },
  ],

  // Red claw crabs on the shore: each scuttles about its own stretch of land.
  crabs: [
    { x: 6300, minX: 5950, maxX: 6650 },
    { x: 7000, minX: 6750, maxX: 7400 },
  ],
};

// For checking the layout: the level is this wide and tall.
export const LEVEL_SIZE = { width: LEVEL.width, height: LEVEL.height };
