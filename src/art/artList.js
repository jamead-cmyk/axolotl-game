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

  // Foods
  bloodworm: 'Food_Bloodworm_01',   // good: red, wiggly, drifts
  shrimp: 'Food_Shrimp_01',         // good: pale, darts in short bursts (not used in level 1)
  earthworm: 'Food_Earthworm_01',   // good: long, pink-brown, slowly wriggles
  slime: 'Food_Bad_Slime_01',       // bad: lumpy yellow-green blob, wobbles in place
  seedPod: 'Food_Bad_SeedPod_01',   // bad: dark spiky pod, spins as it sinks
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
  hintGuide: 'UI_Hint_Guide_01',
  hintTap: 'UI_Hint_Tap_01',
  hintSlingshot: 'UI_Hint_Slingshot_01',
  buttonPlay: 'UI_Button_Play',
  buttonRestart: 'UI_Button_Restart',
  buttonHome: 'UI_Button_Home',
  pause: 'UI_Pause',
  levelComplete: 'UI_LevelComplete',
  finishArrow: 'UI_FinishArrow',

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
