// config.js: every number you might want to tweak while play-testing lives here.
// Change a number, save, and the game picks it up. No other file needs to change.

// The screen size the game is designed around. The game fills the whole
// screen: on wider or taller screens you simply see more of the level
// (see main.js), so nothing is squashed and there are no black bars.
export const SCREEN_W = 1280;
export const SCREEN_H = 720;

// Level 1 is an aquarium built from the painting in
// public/assets/backgrounds/Level01_Aquarium_BG_v01.jpg.
// The painting is shown at PAINT.scale size and repeated side by side
// (every other copy flipped, so the edges match) to make a long level
// that scrolls like a 2D Mario game.
export const PAINT = {
  width: 1920,            // the painting's own size in pixels
  height: 1080,
  scale: 0.85,            // how big it is drawn in the level
  top: 260,               // the room above the tank takes this much space
  panels: ['normal', 'flipped', 'normal'], // left to right
};

const panelW = PAINT.width * PAINT.scale;

// The shore (design doc, section 9, "The shore and the bubble helmet"): past the
// right end of the painted tank, a rocky bank rises out of the water onto land,
// like the land part of a paludarium (a tank that's half water, half land).
// x positions are measured from where the painting ends (4896).
export const SHORE = {
  flat: 170,             // flat sand at the foot of the bank first (the pirate chest sits here)...
  slope: 560,            // ...then the bank rises this far to the water's edge...
  land: 2000,            // ...then this much land, mossy and gently rolling, to the end of the level
  landY: 236,            // the land's height (the waterline is at 280), give or take its bumps
  walkSpeed: 110,        // walking on the shore (firmer than the little dock, so a bit faster than MOVE.landWalkSpeed)
  tiredSpeed: 0.5,       // out of energy on the shore, it keeps crawling at this share of its speed (no flop: water may be far)
  flopReach: 260,        // ...unless the water's edge is this close: then it flops back in, as on the dock
  screen: 1280,          // "a screen": out of hearts this close to the water, it hops back in; farther, the level starts over
};
SHORE.startX = panelW * PAINT.panels.length;          // 4896: where the painting ends
SHORE.edgeX = SHORE.startX + SHORE.flat + SHORE.slope; // 5626: the water's edge
SHORE.endX = SHORE.edgeX + SHORE.land;                 // 7626: the end of the level

// y grows downward.
export const LEVEL = {
  width: SHORE.endX,                                 // 7626: the painted tank (4896, about four screens) plus the shore
  height: PAINT.top + PAINT.height * PAINT.scale,    // 1178
  waterY: 280,     // the waterline, near the top of the painting
  bankEndX: 320,   // the floating dock ("land") runs from x = 0 to here...
  bankTopY: 258,   // ...its top sits just above the water...
  dockBottomY: 320, // ...and it floats down to here. You can swim under it.
};

// The sand floor of the painted tank (design doc, section 5, "The sand floor").
// The axolotl walks along the front of the sand, in front of every painted rock
// and pot, so nothing blocks the way along the bottom. The sand rolls in small,
// gentle hills (two waves added together) instead of one flat line.
export const SAND = {
  base: 1115,           // the middle height of the walking line (y; the level is 1178 tall)
  hills: [              // [how high (pixels up and down), how long one hill is (pixels across), where it starts]
    [16, 900, 0.6],     // long, low swells...
    [8, 380, 2.1],      // ...with smaller bumps on them: about 24 pixels up and down in all
  ],
};

// Energy: one meter powers dashes, jumps and walking on land.
const GOOD_FOOD = 4;      // energy from a good food (a worm); the power gulp's cost follows it
export const ENERGY = {
  start: 15,             // energy at the start of the level
  baseMax: 100,          // meter size when small; it grows with each growth step
  maxPerGrowth: 7,       // how much bigger the meter gets per growth step (142 when fully grown)
  finaleNeeded: 70,      // the marker on the meter: energy needed to break the log jam
  goodFood: GOOD_FOOD,   // gained from a good food (4)
  cherryShrimp: 6,       // gained from a red cherry shrimp (a little more: it's harder to catch)
  landBug: 10,           // gained from an earthworm (or bug) found on land
  shinyFind: 8,          // gained from a shiny find on land
  tapDash: 4,            // cost of a small dart (a quick tap)
  jump: 3,               // cost of jumping out of the water
  landWalkPerSec: 3,     // cost per second while walking on land
  chargedDash: 15,       // cost of a big dart (a flick or a double tap); with less, it just wiggles
  powerGulp: GOOD_FOOD * 0.75, // cost of a power gulp while hiding: 75% of a good food's energy (3); with less, it can't do one (design doc, section 9)
  bubbleTrap: GOOD_FOOD * 0.25, // cost of blowing a trap bubble while hiding: 25% of a good food's energy (1)
};

// Health (design doc, section 9, "Health"): four hearts, counted in quarters.
// Bad food and predator bites cost health, not energy. Mistakes never end the
// game: out of hearts, the axolotl hides on its own until its hearts are full.
export const HEALTH = {
  hearts: 4,             // hearts at the start of every level run (4 hearts = 16 quarters)
  badFood: 1,            // quarters lost for each bad food eaten (a quarter heart)
  bite: 1,               // quarters lost for each predator bite (a quarter heart)
  rareFind: 4,           // quarters given back by a rare find (a whole heart)
  worriedTime: 1.0,      // out of hearts: seconds it looks surprised and worried before swimming off
  swimMax: 6,            // ...seconds it may take to reach cover before it just slips in
  arriveDistance: 120,   // ...how close to the cover's hiding spot counts as there
  recoverTime: 15,       // ...seconds hidden while the hearts fill back up; then the player has control
};

// The pirate chest bubbler (design doc, section 9, "The shore and the bubble
// helmet"): an aquarium ornament on the sand that bubbles all the time and now
// and then pops its lid, letting out one big bubble and two medium ones.
export const CHEST = {
  cycle: 20,             // seconds of pressure building between one opening and the next
  rattle: 3,             // the lid rattles for the last this-many seconds, as a warning
  openTime: 1.6,         // seconds the lid stays open
  smallEvery: [0.25, 0.6], // seconds between the little bubbles that always leak out
  smallRise: [70, 110],  // how fast the little bubbles rise (pixels per second)
  bigSize: 96,           // the big bubble's width in pixels
  mediumSize: 50,        // the two medium bubbles' width
  bigRise: 52,           // how fast the big bubble rises: slowly, so there's time to catch it (about 15 seconds to the top)
  mediumRise: 70,
  wobble: 16,            // how far the big bubbles sway side to side as they rise
};

// The bubble helmet (design doc, section 9, "The shore and the bubble helmet"):
// swim through a big bubble and it becomes a water-filled bubble over the
// axolotl's head, so it can go on land. It lasts until it breaks.
export const HELMET = {
  quarters: 4,           // the bubble meter: one bubble, in quarters (like a heart)
  hit: 1,                // quarters lost for each hit while out of the water
  waterTime: 5,          // in the water with a helmet on: seconds to get onto land before it pops (December 30, 2026);
                         // the countdown starts over each time it's back in the water, and stops on land
  dryTime: 10,           // without a helmet on the shore: seconds to get back to water...
  dryEvery: 5,           // ...then a quarter heart is lost every this-many seconds until it's back in
  size: 1.25,            // the helmet's width, as a share of the side-view head's (with gills)
};

// Red claw crabs (design doc, section 9, "The shore and the bubble helmet"):
// they scuttle about on the shore and pinch an axolotl that walks too close.
export const CRAB = {
  size: 74,              // drawn about this many pixels wide
  walkSpeed: 34,         // scuttling about (pixels per second)
  chaseSpeed: 92,        // scuttling after the axolotl (it walks 110 on the shore, so it can get away)
  notice: 300,           // it notices an axolotl on land this close
  warnTime: 0.7,         // seconds it holds its claws up (the warning) before it comes over
  chaseTime: 5,          // seconds it chases before giving up
  reach: 34,             // a pinch lands when its claws get this close to the axolotl's body
  backOff: 3,            // seconds it scuttles away after a pinch
};

// Movement speeds are in pixels per second.
export const MOVE = {
  swimSpeed: 330,        // top swimming speed while guided
  swimLag: 4,            // how quickly it catches up (bigger = less lag)
  aimSmoothing: 12,      // how quickly the aim point glides after the finger (bigger = snappier)
  sinkSpeed: 35,         // how fast it sinks when no one is guiding it
  floorWalkSpeed: 170,   // walking on the pond floor
  floorBuffer: 60,       // guide this far above the floor before it lifts off and swims
  landWalkSpeed: 75,     // slow walking on land
  touchLead: 70,         // on touch, it follows a point this far ahead of the finger
  // One-finger controls (December 30, 2026; design doc, section 2): touch and
  // hold to swim after the finger (close to the axolotl, it sneaks), a quick tap
  // for a small dart, and a quick flick or a double tap for a big dart.
  dashSpeed: 700,        // small dart speed
  dashTime: 0.33,        // small dart length in seconds (about 190 pixels, 1.5 body lengths at baby size)
  tapMaxTime: 220,       // a press shorter than this (milliseconds) is a tap
  tapMaxMove: 24,        // ...and it must move less than this many pixels
  // A flick: a quick swipe, let go while the finger is still moving fast.
  flickMaxTime: 320,     // the whole press is shorter than this (milliseconds)...
  flickMinMove: 50,      // ...the finger moved at least this far (pixels on screen)...
  flickMinSpeed: 0.55,   // ...and was moving at least this fast (pixels per millisecond) over...
  flickWindow: 90,       // ...its last this many milliseconds before letting go
  // (A double tap uses PLANT.doubleTapTime and PLANT.doubleTapMove: two taps
  // closer together than 350 ms and 60 pixels. On a plant's middle within reach
  // it hides there; anywhere else it's a big dart toward the second tap.)
  jumpMinHeight: 40,     // jump height with no energy
  jumpMaxHeight: 230,    // jump height with a full meter
  gravity: 1300,         // pulls it down when out of the water
  // Aim help: a big dart aimed close to a turtle's weak spot (the glowing spot
  // on the back of its shell) is nudged onto it.
  aimAssistAngle: 22,    // degrees: aimed within this of the spot, it locks on
  aimAssistExtra: 60,    // ...and the spot can be this much past the dart's reach
  launchMinSpeed: 900,   // big dart speed with little energy (about 370 pixels)
  launchMaxSpeed: 1300,  // big dart speed with a full meter (about 540 pixels)
  launchTime: 0.5,       // big dart length in seconds
};

// Eating.
export const EAT = {
  mouthRadius: 30,       // food this close to the mouth gets eaten
  suctionRadius: 58,     // good food this close gets sucked toward the mouth
  suctionPull: 420,      // how hard suction pulls (pixels per second)
  goodRespawnMin: 9,     // seconds before an eaten good food comes back...
  goodRespawnMax: 15,
  badRespawn: 8,         // seconds before a bad food comes back
};

// The tank's bad foods (design doc, section 4, "Hydra and bottle caps").
export const BAD = {
  hydraSway: 1.3,        // how fast a hydra's arms sway (back-and-forth per second, roughly)
  capFirstDelay: [12, 30], // seconds before each bottle cap first drifts down
  capSinkSpeed: 38,      // how fast a bottle cap sinks (pixels per second)
  capTumble: 1.6,        // how fast it tumbles as it sinks (turns per second, roughly)
  capRestTime: 5,        // seconds it lies on the sand before it's gone
  capRespawn: [40, 60],  // seconds before it drifts down again (rare)
};

// Shrimp (design doc, section 4, "Shrimp"): the red cherry shrimp (good) and the
// spiny shrimp (bad). Coming at one head-on makes it flick its tail and shoot
// backward; coming up from behind or from the side doesn't.
export const SHRIMP = {
  noticeRadius: 150,     // it sees the axolotl's mouth this close in front (well past the suck-in distance)
  closeRadius: 85,       // this close in front, it darts even if the axolotl isn't moving
  frontAngle: 70,        // "in front" means within this many degrees of straight ahead
  minApproach: 25,       // the axolotl must be coming toward it at least this fast (pixels per second)
  dartSpeed: 1000,       // the tail flick's starting speed
  dartSlowdown: 4,       // how quickly the dart slows (bigger = shorter dart); about 210 pixels in all
  dartTime: 0.45,        // seconds a dart lasts
  restAfterDart: 0.1,    // seconds after a dart before it can dart again (short: a head-on chase in open water never catches one)
  walkSpeed: 18,         // slow walk along the sand while it picks at it
  paceRange: 130,        // walks at most this far from its spot before turning back
  turnEvery: [3, 7],     // seconds between turning around on its own (never while the axolotl is close)
  standHeight: 11,       // its middle sits this far above the sand
  scale: 0.85,           // drawn size
  spinyScale: 1.02,      // the spiny shrimp (bad) is drawn 20% bigger than the cherry shrimp
  // Rare colors (design doc, section 4, "Shrimp"): each cherry shrimp that
  // appears has this chance of being blue, the same of being yellow and the same
  // of being green (4 in 1,000 each). Lowered December 20, 2026 so rare finds
  // feel rare: all nine rare colors together are about 1.8% of cherry shrimp.
  rareColorChance: 0.004,
  // Very rare morphs (real color varieties): orange sakura, black rose, chocolate,
  // snowball, red rili and carbon rili, each this chance (1 in 1,000 shrimp).
  veryRareColorChance: 0.001,
  rareTwinkleEvery: [1.2, 2.2], // seconds between a rare one's twinkles
};

// Threats: the baby snapping turtle.
export const THREAT = {
  // December 20, 2026: the snapping turtles got 50% more aggressive. Each
  // "how keen" number below went up by half (or, for the warning, the wait
  // went down by a third): they notice from 50% farther, paddle and chase 50%
  // faster, keep chasing 50% longer and look around a wider part of the tank.
  // The axolotl still swims faster (MOVE.swimSpeed 330), the warning still
  // comes first, and the short reset after a scare is the same.
  noticeRadius: 570,     // it notices the axolotl this close (was 380; not while it's hiding)
  warnTime: 0.6,         // seconds of warning (ripple and sound) before it swims over (was 0.9)
  patrolSpeed: 90,       // paddling while it looks around (was 60)
  chaseSpeed: 225,       // swimming toward the axolotl or a food (was 150)
  scareDistance: 25,     // "almost touching": the gap between them that sets off a scare
  backOffTime: 4,        // seconds it swims away after a scare, so the player can recover
  giveUpTime: 10.5,      // seconds of chasing before it loses interest (was 7)
  biteBackOff: 1.5,      // seconds it eases back after a bite before it can come again (was a 4-second dash away)
  lookAround: 375,       // how far past its own part of the tank it watches (was 250)
  // The "?" (December 22, 2026): before it notices the axolotl, a "?" over the
  // turtle fills up. It fills faster the closer the axolotl is (up to 3 times),
  // and empties again once the axolotl is out of range. Full: it notices ("!").
  awareFill: 0.35,       // seconds to fill at the edge of its range, for a swimming axolotl...
  awareFillSneak: 1.8,   // ...and for a sneaking one (which it also notices from only half as far)
  awareFade: 0.8,        // seconds for a full "?" to empty again
  escapeSpeed: 820,      // the axolotl's own escape dash

  // Going after food (design doc, section 9, "Snapping turtles"): good and bad
  // foods in the water alike, but never rare finds or the gift bubble.
  foodNotice: 260,       // it goes after a food this close to it ("close enough")
  huntTime: 6,           // seconds it goes after one food before giving up

  // The strike, like a real snapping turtle's: it pulls its head back a moment
  // (the tell), shoots its neck out with its jaws open, snaps them shut, holds,
  // and pulls its head back in slowly.
  strike: {
    cock: 0.22,          // seconds pulling the head back (the axolotl can still dodge)
    shoot: 0.07,         // seconds for the neck to shoot out
    snap: 0.08,          // seconds the jaws take to snap shut
    hold: 0.18,          // seconds it holds still, neck out
    back: 0.45,          // seconds to pull the head back in
    restNeck: 6,         // how far the neck sticks out normally, in pixels
    maxNeck: 64,         // how far it can shoot out, in pixels (about two thirds of the shell)
    maxAngle: 1.0,       // how far up or down it can aim, in radians (about 57 degrees)
    bite: 34,            // a food this close to the beak tip when the jaws snap is eaten
    cooldown: 0.9,       // seconds before it can strike again
  },

  // Fighting back (design doc, section 9, "Snapping turtles"): a big dart
  // (a flick or a double tap) that rams a snapping turtle anywhere but its face is a hit:
  // from underneath, from behind or from the side (December 22, 2026: side hits
  // count too). Each hit makes it a shade darker; the third sends it swimming
  // away for good (for the rest of that level run). Ramming it head-on is no
  // hit: if it gets almost touching, that's the usual bite.
  dashHit: {
    frontAngle: 40,      // head-on: the axolotl is in front of its face, within this many degrees of straight ahead
    hitsToLeave: 3,
    shades: [1, 0.78, 0.6, 0.45], // brightness after 0, 1, 2 and 3 hits (1 = its own colors)
    reach: 10,           // extra pixels of contact, past "almost touching" (so a hit counts before a bite)
    below: 0.35,         // "underneath": the axolotl's middle is this share of the shell's size below the turtle's
    behind: 0.2,         // "behind": the axolotl's middle is this share of the shell's size behind the turtle's middle
    cooldown: 0.6,       // seconds before the same turtle can be hit again (one hit per big dart)
    shove: 300,          // the turtle is knocked this fast along the dash
    stunTime: 3,         // ...and then swims off for this long (the usual short reset)
    bounce: 0.3,         // the axolotl bounces back at this share of its dash speed
    leaveSpeed: 420,     // after the third hit it swims away this fast...
    leaveTime: 4,        // ...and if it's still on screen after this long, it fades out
  },
};

// Turtle swimming (design doc, section 9, "Snapping turtles"): both kinds of
// turtle swim with a breaststroke of their webbed feet (art/swimLegs.js).
export const SWIM = {
  restRate: 0.35,        // strokes a second when hardly moving (slow treading)
  speedPerStroke: 160,   // ...plus one more stroke a second for every this many pixels a second of speed
  maxRate: 1.8,          // the fastest stroking
  surge: 4,              // how far the body lunges forward on each push, in drawing pixels
  backLag: 0.08,         // the back legs push this share of a stroke after the front ones
  farTint: 0x9a9a9a,     // the far-side legs are drawn this much darker, behind the body
  farShift: { x: 6, y: -5 }, // ...and this far forward and up, in drawing pixels
};

// Hatchlings (design doc, section 9, "Snapping turtles"): tiny baby turtles that
// just paddle around their part of the tank. They're harmless: they never chase,
// strike, scare or eat anything.
export const HATCHLING = {
  size: 65,              // drawn about this many pixels wide (30% bigger than at first, 50, on Dec 20 2026)
  speed: [35, 55],       // paddling speed, pixels a second (each one picks its own)
  breathChance: 0.3,     // when it picks a new spot, the chance it goes up for air instead
  breathTime: [1.5, 3],  // seconds it floats at the top for a breath
};

// Hiding plants (design doc, section 9, "Hiding plants"): light green Anubias and
// Java fern plants on the sand. The axolotl swims in front of them; a double tap
// on a plant's middle (when a dash would reach it) tucks it in behind, with its
// head and tail tip showing. Turtles can't see it there and swim away.
export const PLANT = {
  middleFrom: 0.25,      // the plant's "middle" for the double tap: from this far up its height...
  middleTo: 0.75,        // ...to this far up (the middle 50%)
  doubleTapTime: 350,    // milliseconds: two taps closer together than this are a double tap
  doubleTapMove: 60,     // ...and less than this many pixels apart on screen
  reachExtra: 20,        // pixels of slack on "a dash would reach it"
  hideSpot: 0.5,         // the axolotl hides at this height up the plant (its middle)
  size: 1.25,            // plants are drawn this much bigger than their drawing's box in the manifest (25% bigger)
  swayAngle: 2.2,        // how far a plant sways, in degrees each way
  swaySpeed: 0.55,       // sways per second, roughly
  headOn: 45,            // a tap this close to the face (at baby size; more when bigger) is "on the head": a round power gulp
  headNear: 140,         // ...and out to this far is "near the head": a power gulp aimed that way, in a cone
  coneAngle: 90,         // the cone's width in degrees
  coneSize: 0.49,        // the cone's area, as a share of the round gulp's (30% smaller, twice: 0.7 x 0.7); with 90 degrees it reaches 1.4 x the circle's radius
  powerReach: 0.75,      // the power gulp reaches 75% as far as the axolotl's gulp does now (was 1.5; halved December 21, 2026, for both the round and the aimed gulp, so sneaking up matters more)
  powerPull: 2.5,        // ...and pulls this much harder, so things in range arrive in time
  powerTime: 0.75,       // seconds a power gulp sucks
  predatorRadius: 560,   // turtles this close swim away while the axolotl hides in a plant
  predatorLeave: 5,      // ...for this many seconds at a time (again if they come back)
  predatorLeaveSpeed: 240, // how fast they swim off
};

// The bubble trap (design doc, section 9, "Hiding plants"): while hiding in a
// plant, a tap out in the water (past the near-head zone) blows a bubble that
// drifts that way. Food it touches is trapped in a floating bubble that rises
// slowly and pops, letting the food go, so the axolotl has to dart out and eat
// it in time. Bubbles do nothing to turtles.
export const TRAP = {
  distance: 2,           // how far a bubble drifts, in body lengths (256 x the drawn size; 256 pixels at baby size)
  travelTime: 1.6,       // seconds it takes to drift that far (slowing down as it goes)
  linger: 0.35,          // seconds it hangs at the end before popping on its own
  radius: 26,            // the bubble's radius in pixels at baby size (a bit bigger as the axolotl grows)
  catchSlack: 10,        // pixels of slack on "touches a food"
  holdTime: 3,           // seconds a trapped food stays in its bubble before it pops
  trappedRadius: 34,     // a trapped food's bubble, in pixels (any size axolotl)
  rise: 22,              // how fast a trapped food floats up (pixels per second)
  topGap: 60,            // ...but it stops this far below the surface
  flashFor: 0.8,         // the trapped bubble flickers for the last this-many seconds, so the pop isn't a surprise
  wait: 2,               // seconds after blowing one before the next can be blown
};

// Worms (design doc, section 4). Sizes are how big each is drawn (earthworms
// 25% bigger and bloodworms 25% smaller than at first, December 19, 2026).
// Each bloodworm spot in the level holds a little bundle of 2 or 3 bloodworms.
export const WORM = {
  earthwormScale: 1.125, // was 0.9
  bloodwormScale: 0.675, // was 0.9
  bundle: [2, 3],        // bloodworms in each bundle (picked at random for each spot when the level starts);
                         // a whole bundle counts as one food toward growing up (each worm still gives energy)
  bundleSpread: 16,      // how far apart the worms in a bundle sit (pixels)
};

// Snails (design doc, section 4, "Snails"): they crawl slowly along the sand.
// The bladder snail (good) is small, with a light honey
// shell; the trumpet snail (bad) is big, with a dark, hard, pointy shell.
export const SNAIL = {
  goodSize: 40,          // the bladder snail is drawn this many pixels wide (smaller than a cherry shrimp)
  badSize: 86,           // the trumpet snail, more than twice as wide
  goodSpeed: 11,         // crawling speed (pixels per second)
  badSpeed: 6,           // the big trumpet snail is slower
  goodPace: 70,          // crawls at most this far from its spot before turning back
  badPace: 50,
  turnEvery: [6, 12],    // seconds between turning around on its own
  maxTilt: 0.55,         // leans with the slope of the sand and rocks, up to this much (radians)
};

// Rare finds and gifts (design doc, section 16, "Coming back").
export const RARE = {
  chance: 0.35,          // chance that a rare food turns up somewhere in a level run
  guaranteeAfter: 240,   // ...but after this many seconds of level play without one, one always turns up
  energy: 10,            // energy from eating a rare food
  giftEveryRun: true,    // a gift bubble (a decoration for the home tank) hides in each run, until all are found
  seeBadFoodRadius: 260, // a bad food goes in the food book's "don't eat" page once the axolotl gets this close
};

// Growing changes the tank (design doc, section 16, "Visible growth"): the
// bigger the axolotl, the less the snapping turtles bother it, and the
// hatchlings paddle out of its way.
// Growing within a level (December 30, 2026; design doc, section 5, "Growing
// in the level"): each level run starts at half its full size for that level.
// Each time the energy bar fills right up, it grows a step and the bar drops
// back to 20%; the second step is its full size for the level. Only at full size
// do snapping turtles leave it alone.
export const LEVEL_GROWTH = {
  sizes: [0.5, 0.75, 1],  // share of its full size: at the start, after the first full bar, after the second
  resetTo: 0.2,           // the energy bar drops back to this share of full each time it grows
};

export const GROWN = {
  juvenileChaseSpeed: 0.8,  // a juvenile: turtles chase at this share of their speed...
  juvenileGiveUp: 0.5,      // ...and give up after this share of the time
  adultChaseSpeed: 0.8,     // an adult: turtles chase at this share of their speed...
  adultGiveUp: 0.5,         // ...and give up after this share of the time
  hatchlingShy: [0, 160, 260], // baby, juvenile, adult: hatchlings paddle away from it this close (0: they don't)
  hatchlingFleeTime: 1.4,   // seconds a hatchling paddles away
  hatchlingFleeSpeed: 170,  // how fast (their usual paddle is slower)
};

// The feeding frenzy (design doc, section 16, "Feeding frenzy"): eat good foods
// quickly, one after another, and the axolotl glows gold for a few seconds;
// while it glows, every good food counts double toward energy and growing.
export const FRENZY = {
  chainGap: 2.5,      // seconds allowed between one food and the next to keep the chain going
  startAt: 5,         // this many good foods in a quick chain starts a frenzy
  seconds: 4,         // how long a frenzy lasts...
  addPerFood: 1,      // ...plus this many seconds for each food eaten during it...
  maxLeft: 6,         // ...but never more than this many seconds left
  // While a frenzy lasts, moves that cost energy are free, and (food gives the
  // usual energy and growth):
  gulpReach: 1.2,     // good food is sucked in from this much farther (20%)
  speed: 1.2,         // the axolotl swims, walks, dashes and launches this much faster (20%)
  fadeFor: 1.5,       // the glow flickers for the last this-many seconds, so the end isn't a surprise
  glowSize: 1.26,     // the gold glow's size, times the axolotl's size (was 2.1; 40% smaller)
  glowPulse: 0.07,    // how much the glow's size pulses (was 0.12; 40% smaller)
  // The rippling rainbow over the axolotl (December 30, 2026):
  glowHueSpeed: 1.2,  // the glow behind goes round the rainbow this many times a second
  washBands: 2.2,     // how tightly packed the rainbow bands are (hue degrees per pixel across)
  washSpeed: 420,     // how fast they slide across (hue degrees a second)
  washAlpha: 0.48,    // how strongly the rainbow covers the axolotl (it pulses a little around this)
};

// Gills (December 30, 2026; design doc, section 3): at rest they sit as she
// drew them; sneaking tucks them back (SNEAK.gillEase); and resting with
// nothing to do, now and then they give a quick forward flick and settle,
// like a real axolotl's.
export const GILLS = {
  idleAfter: 0.6,        // seconds let go (still, or drifting slower than sneaking speed) before it can flick
  flickFirst: 1.5,       // the first flick after settling comes at least this long after...
  flickMin: 3,           // ...and after that, every 3 to 7 seconds (a random wait each time)
  flickMax: 7,
  flickOut: 0.08,        // seconds to snap forward...
  flickBack: 0.24,       // ...and to settle back
  doubleChance: 0.3,     // sometimes two quick pulses in a row
  doubleGap: 0.12,       // seconds between the two
  // (January 1, 2027) More small gill movement:
  breath: 0.15,          // resting, a small stir of the gills (a share of a full flick)...
  breathEvery: 2.6,      // ...for a moment in every 2.6 seconds
  sneakPulseMin: 4,      // sneaking, the tucked gills ease part way out and back every 4...
  sneakPulseMax: 8,      // ...to 8 seconds...
  sneakPulse: 0.45,      // ...this share of the way out (so they still read as tucked)...
  sneakPulseTime: 0.5,   // ...over half a second
  dartDrag: 0.67,        // in a dart, the water sweeps them this far toward tucked...
  dartEase: 14,          // ...quickly (they come back at the usual pace after)
  // Swimming, the water pushes them back a little and they sway with each tail
  // beat; those are drawn into the swimming pictures (art/drawAxolotl.js, TAIL_GILLS).
};

// The swimming tail (December 30, 2026; design doc, section 3): it sweeps side
// to side like a shark's, more beats a second the faster it goes. Gentle and
// slow while sneaking (a narrow sweep), full and quick swimming, quickest in
// a dart.
export const TAIL_SWIM = {
  minBeats: 0.4,         // sweeps a second when barely moving (sneaking at a stop)...
  speedPerBeat: 95,      // ...plus one more for each 95 pixels a second of speed...
  maxBeats: 7,           // ...up to this (about 1.3 creeping, 3.9 at top swimming speed, 7 in a dart)
};

// The sneak streak (design doc, section 16, "Sneaking up on shrimp"): cherry
// shrimp (any color) eaten in a row in one level run without startling one.
// A cherry shrimp darting away from a head-on approach ends the streak; a spiny
// shrimp darting away doesn't (you're meant to stay away from those).
export const SNEAK = {
  bonusFrom: 5,          // from this many in a row on, every streak shrimp is a little bonus...
  bonusHeal: 1,          // ...a quarter heart back (up to four hearts)
  bonusEnergy: 3,        // ...and this much extra energy
  milestoneEvery: 5,     // every 5 in a row (5, 10, 15, ...) is a big moment...
  milestoneHeal: 4,      // ...a whole heart back
  milestoneEnergy: 10,   // ...and this much extra energy
  showFrom: 2,           // the streak counter (top left) shows from this many in a row
  // Sneak speed (December 21, 2026): guided slower than this, in the water or
  // walking on the sand, the axolotl is sneaking. It swims silently (no swim
  // bubble sound) and its gills slick back along its head; faster, the gills
  // stand up and out again. Other things that care about a slow approach should
  // use this same number (or Axolotl's sneaking flag).
  quietSpeed: 120,       // pixels a second (top swimming speed is 330)
  sneakAfter: 0.2,       // seconds it must stay that slow before it counts, so a quick start or turn doesn't flicker the gills
  gillEase: 7,           // how quickly the gills move between natural and tucked back (under half a second)
  // Creeping (December 22, 2026; design doc, section 2, "Sneak"): keep the finger
  // (or mouse) close to the axolotl and it creeps: slowly, silently, sneaking.
  // A faint ring around it shows how close is close, and dims when it's quiet.
  creepRadius: 78,       // the finger within this of the axolotl's middle (at baby size before it was drawn 20% bigger; grows with it):
                         // 94 pixels for the baby (was 140 until play testing on December 30, 2026; 78 since the January 1, 2027 size change, so the ring stays 94)...
  creepExit: 1.25,       // ...and it keeps creeping until the finger is this many times farther
  creepSpeed: 85,        // creeping speed (pixels per second; sneaking is anything under quietSpeed)
  // What sneaking does:
  turtleNotice: 0.5,     // turtles notice a sneaking axolotl from only this share as far
  shrimpReach: 1.5,      // a sneaking axolotl's suction reaches shrimp from behind or the side this much farther...
  shrimpPull: 1.6,       // ...and pulls them in this much harder, so a catch from behind always works
  shrimpNotice: 0.55,    // shrimp notice a sneaking axolotl coming head-on only this close (a share of the usual
                         // distances), so creeping gets closer, but keep creeping at one's face and it still darts
  // The pounce (December 22, 2026): close to a shrimp (or any prey that darts
  // away), a quick tap toward it dashes straight at it and catches it, from any
  // side, before it can dart (design doc, section 2, "Sneak").
  pounceReach: 170,      // the prey's this close to the mouth (at baby size; grows with the axolotl)...
  pounceAngle: 45,       // ...and the tap is within this many degrees of it (or right on it)
  pounceTapNear: 90,     // a tap this close to the prey counts as "right on it"
  pounceGrab: 1.6,       // during the pounce, the prey is caught once the mouth is this many suction radii away
  pounceTime: 0.6,       // seconds the prey stays frozen, waiting to be caught, before it can dart again
  // Which pounce works depends on where the axolotl is, seen from the shrimp's
  // face (December 30, 2026, play testing; 0 degrees = right in front of its face):
  pounceFront: 60,       // within this of its face (the 120-degree front): only a big dart pounces
  pounceSide: 90,        // this far or more off its face (the sides and behind): a small dart pounces too
  pounceMidReach: 0.5,   // in between (60 to 90 degrees): a small dart pounces only from this share of pounceReach
  pounceHeadOnReach: 0.6, // head-on (January 1, 2027, harder): a big dart pounces only from this share of pounceReach...
  pounceHeadOnChance: 0.4, // ...and even then catches it this often; otherwise the shrimp shoots away at the last moment
  pounceStartled: 0.2,   // a big dart can still pounce on a shrimp that started darting this many seconds ago (was 0.3)
                         // (so a double tap works: its first tap's small dart startles a shrimp head-on)
};

// The home tank (design doc, section 16, "Coming back").
export const TANK = {
  swimSpeed: 90,         // how fast the axolotl swims about on its own
  treatSink: 60,         // how fast a treat sinks (pixels per second)
  maxTreats: 3,          // treats in the water at once
  nightFrom: 20,         // the tank turns to night from this hour (8 PM)...
  nightTo: 7,            // ...until this hour (7 AM), by the device's own clock
};

// Growth (design doc, sections 5 and 16, "Visible growth"): the axolotl gets a
// little bigger every few good foods, in small steps. The steps make three sizes,
// baby, juvenile and adult; each new size has a little celebration and unlocks a
// move. The names, pictures and rules are in systems/growth.js.
export const GROWTH = {
  foodPerStep: [6, 8, 10, 10, 12, 14],   // good foods to grow from each step to the next
  scales: [0.5, 0.54, 0.58, 0.63, 0.68, 0.73, 0.8], // drawn size at each step (times playSize in a level)
  playSize: 1.2,         // in a level, every size is drawn 20% bigger (January 1, 2027); catch, bite and hide ranges grow with it
  juvenileFrom: 3,       // the step where it becomes a juvenile (24 good foods in)
  adultFrom: 6,          // the step where it becomes an adult, fully grown (60 good foods in)
  superDash: { dashTime: 1.25, launchTime: 1.35 }, // juvenile: small and big darts last this much longer, so they go farther
  bigGulp: { reach: 1.3, pull: 1.5 },    // adult: suction reaches this much farther and pulls this much harder (not on shrimp: sneak up on them as before)
};

// Happy wiggle (design doc, section 16, "Happy wiggle"): catching a rare food
// makes the axolotl do a happy little wiggle; catching a super rare one (a
// food with under a 1% chance of turning up) gets an extra special wiggle with
// a twirl, rainbow sparkles and its own sound. It's only for looks: the player
// keeps control the whole time, so it never gets in the way of play.
export const WIGGLE = {
  superRareBelow: 0.01,  // a catch whose chance of turning up is under this (1%) is super rare
  delay: 0.3,            // seconds after the gulp starts, so the gulp shows first
  rare: { time: 0.8, swing: 0.2, wiggles: 3, bounce: 0.08 },
  // The extra special one is longer and bigger, with a twirl (a quick turn
  // around and back) in the middle.
  superRare: { time: 1.4, swing: 0.28, wiggles: 4, bounce: 0.14, twirl: true },
};

// Where progress is saved in the browser.
export const SAVE_KEY = 'axolotlGame.save.v1';

// Where the sound buttons' choices (music on or off, sounds on or off) are saved.
export const SOUND_KEY = 'axolotlGame.sound.v1';

// Pearl clams (design doc, section 16, "Pearl clams"): pretty saltwater clams
// with colorful lips sit on the sand. Now and then one opens all
// the way and shows a pearl; sneak up from behind, slowly, to take it.
export const CLAM = {
  scale: 0.8,            // drawn size (the drawings are 200 x 140)
  closedTime: [7, 15],   // seconds it stays shut before opening again (a new random time each time)
  openTime: [7, 15],     // seconds it stays open before closing on its own
  pearlChance: 0.5,      // each time it opens: the chance it opens all the way and shows its pearl
  halfAngle: 16,         // how far the top shell lifts when it opens partway (degrees; lips show, no pearl)
  fullAngle: 40,         // ...and all the way (the pearl shows)
  openSwing: 0.9,        // seconds to swing open
  closeSwing: 0.7,       // seconds to close on its own
  snapSwing: 0.12,       // seconds to snap shut when startled
  noticeRadius: 230,     // it notices the axolotl's mouth this close (from the pearl, grows a little with the axolotl)
  frontAngle: 65,        // "in front" means within this many degrees of the way its opening faces
  sneakSpeed: SNEAK.quietSpeed, // faster than this (pixels per second) anywhere near it is "rushing in": the same speed
                         // at which the gills stand up out of their slicked-back sneaking pose, so the gills show it
  rushGrace: SNEAK.sneakAfter, // seconds of rushing it puts up with before it snaps (so one wobble doesn't count)
  grabRadius: 48,        // the mouth this close to the pearl takes it...
  grabSpeed: 150,        // ...if it isn't moving faster than this
  firstOpen: [1, 9],     // seconds before each clam first opens in a level run (so they don't all open together)
  pearlEnergy: 8,        // a pearl gives this much energy...
  pearlHeal: 2,          // ...and this many quarter hearts back (half a heart)
  blackEnergy: 10,       // a black pearl gives this much energy...
  blackHeal: 4,          // ...and a whole heart back
  blackChance: 0.2,      // chance that a rare black-pearl clam turns up in a level run
  blackGoal: 3,          // black pearls (all time) that earn the black pearl clam for the home tank
};
