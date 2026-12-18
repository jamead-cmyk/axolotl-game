// artList.js: the names of every picture the game uses.
//
// The names match the "File name" column of the art asset list sheet
// (AxolotlGame_ArtAssetList_v01 in the 02_Art folder), without ".png".
// A few newer names (earthworm, snapping turtle, startle face, dock, room,
// level 1 painting) aren't on the sheet yet; they follow the same pattern.
//
// Right now the game draws simple placeholder shapes for all of them
// (see placeholders.js). When a real drawing is ready:
//   1. Save it as public/assets/sprites/<name>.png, for example
//      public/assets/sprites/Food_Bloodworm_01.png
//   2. Add its name to REAL_ART below.
// The game then uses the drawing instead of the placeholder. Nothing else changes.

export const REAL_ART = [
  // 'Food_Bloodworm_01',
];

// Every picture name, grouped like the sheet. Handy as a checklist.
export const ART = {
  // Axolotl (one picture per pose for now; animation frames come later)
  axolotlSwim: 'Axolotl_Swim_01',   // side view, facing right
  axolotlIdle: 'Axolotl_Idle_01',   // facing the player
  axolotlEat: 'Axolotl_Eat_01',     // mouth open for the gulp
  axolotlSour: 'Axolotl_Sour_01',   // sour face after a bad food
  axolotlStartle: 'Axolotl_Startle_01', // wide-eyed, after a scare
  // The resting pose: straight on, head nearest you, body and tail going
  // straight back behind it. Its frame is 256 x 200 (see RESTING in
  // drawAxolotl.js). The stand-in also makes two extra pictures with the tail
  // tip bent left and right (Axolotl_Idle_01_WagL and _WagR) for the wiggle.
  // The axolotl pictures are drawn from the look chosen on the customizing screen.
  gulpBulge: 'FX_GulpBulge_01',     // the lump that slides down after a big gulp

  // Foods
  bloodworm: 'Food_Bloodworm_01',   // good: red, wiggly, drifts
  shrimp: 'Food_Shrimp_01',         // good: pale, darts in short bursts (not used in level 1)
  // The two shrimp (design doc, section 4). Each also has a "_Flick" picture
  // (tail curled under) for the moment it shoots backward. Drawn facing right.
  cherryShrimp: 'Food_CherryShrimp_01',     // good: bright red, smooth, long feelers
  cherryShrimpFlick: 'Food_CherryShrimp_01_Flick',
  spinyShrimp: 'Food_Bad_SpinyShrimp_01',   // bad: light gray, dark outline and stripes, spiny
  spinyShrimpFlick: 'Food_Bad_SpinyShrimp_01_Flick',
  earthworm: 'Food_Earthworm_01',   // good: long, pink-brown, slowly wriggles
  // The tank's bad foods (design doc, section 4, "Hydra, bottle caps and pebbles").
  // The hydra also has four arm-sway pictures, "_Sway0", "_Sway1", "_Sway3" and
  // "_Sway4" (see drawBadFoods.js); its own name is the middle one.
  hydra: 'Food_Bad_Hydra_01',         // bad: green stalk on the sand, bumpy stinging arms sway
  bottleCap: 'Food_Bad_BottleCap_01', // bad, rare: blue plastic cap, tumbles as it sinks
  pebbles: 'Food_Bad_Pebbles_01',     // bad by accident: gray gravel lying still on the sand
  cricket: 'Food_Cricket_01',       // good: a bug on land (not used in level 1)
  shiny: 'Shiny_Marble_01',         // a shiny find on land

  // Threats
  turtle: 'Threat_SnappingTurtle_01',   // a baby snapping turtle, seen from the side
  warning: 'FX_Warning_01',             // the ripple ring a threat makes before it comes close
  startle: 'FX_Startle_01',             // the little burst when the axolotl gets a scare

  // Level 1: the aquarium. The painting is a photo-sized picture, not a sprite;
  // it lives in public/assets/backgrounds/ (see BootScene.js).
  level1Painting: 'Level01_Aquarium_BG',
  room: 'BG_Room_01',                   // the room above the tank, behind the waterline
  dock: 'Level_Dock_01',                // the floating dock: the "land" in the tank

  // Level (older pond pieces, still used on the title screen)
  bgSky: 'BG_Pond_Sky',
  bgFar: 'BG_Pond_Far',
  bgMid: 'BG_Pond_Mid',
  waterSurface: 'Water_Surface_01',
  eelgrass: 'Plant_Eelgrass_01',
  log: 'Decor_Log_01',
  rock: 'Decor_Rock_01',
  bubble: 'Bubble_01',
  finish: 'Level_Finish_01',
  logJam: 'Level_Obstacle_LogJam_01', // the pile of sticks plugging the big pot

  // UI
  energyMarker: 'UI_EnergyMarker',
  energyGlow: 'UI_EnergyGlow_01',
  // The hand that shows each move in Learn to play (design doc, section 2).
  hintGuide: 'UI_Hint_Guide_01',          // a pointing finger (phones and tablets)
  hintTap: 'UI_Hint_Tap_01',
  hintSlingshot: 'UI_Hint_Slingshot_01',
  hintMouse: 'UI_Hint_Mouse_01',          // a mouse pointer (computers)
  hintNo: 'UI_Hint_No_01',                // a red circle with a slash, over a bad food
  buttonLearn: 'UI_Button_Learn',         // a hand: Learn to play, on level 1's start screen
  buttonPlay: 'UI_Button_Play',
  buttonRestart: 'UI_Button_Restart',
  buttonHome: 'UI_Button_Home',
  pause: 'UI_Pause',
  levelComplete: 'UI_LevelComplete',
  finishArrow: 'UI_FinishArrow',

  // Customizing screen (design doc, section 7). Pictures only, no words.
  buttonSurprise: 'UI_Button_Surprise',   // a die: random look
  buttonSkip: 'UI_Button_Skip',           // fast-forward: start with the default look
  buttonDone: 'UI_Button_Done',           // a check mark: keep this look
  buttonCustomize: 'UI_Button_Customize', // a paintbrush, on the title screen
  buttonMusic: 'UI_Button_Music',         // a music note: music on or off
  buttonSound: 'UI_Button_Sound',         // a speaker: sound effects on or off
  buttonOff: 'UI_Button_Off',             // a slash laid over either one when it's off
  tabMorph: 'UI_Tab_Morph',
  tabGills: 'UI_Tab_Gills',
  tabPattern: 'UI_Tab_Pattern',
  tabTail: 'UI_Tab_Tail',
  tabEyes: 'UI_Tab_Eyes',
  tabColors: 'UI_Tab_Colors',
  selectRing: 'UI_SelectRing',            // the gold ring around the chosen option

  // Effects
  dashTrail: 'FX_DashTrail_01',
  chargeGlow: 'FX_ChargeGlow_01',
  chargeDot: 'FX_ChargeDot_01',
  eatSparkle: 'FX_EatSparkle_01',
  suction: 'FX_Suction_01',
  spitPuff: 'FX_SpitPuff_01',
  splash: 'FX_Splash_01',
  breakPiece: 'FX_Break_01',
  foodPop: 'FX_FoodPop_01',
};
