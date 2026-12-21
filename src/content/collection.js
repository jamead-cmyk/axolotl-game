// collection.js: everything there is to find and collect (design doc,
// section 16, "Coming back" and "Sharing"): the food book's pages, rare foods,
// decorations for the home tank, daily visitors, rare morphs and fact cards.
//
// Pictures: names starting with ART come from the game's own art (artList.js);
// plain names are swap-in drawings in public/assets/drawings/ (see DRAWINGS.md).
// The words are short, so a parent can read them aloud.

import { ART } from '../art/artList.js';

// ---------- the food book ----------

// Good foods. "id" is the food's type in the level (Foods.js).
export const GOOD_FOODS = [
  { id: 'bloodworm', picture: ART.bloodworm, name: 'Bloodworm',
    fact: 'Bloodworms are tiny red baby midges. Axolotls love them.' },
  { id: 'earthworm', picture: ART.earthworm, name: 'Earthworm',
    fact: 'Earthworms are one of the best everyday foods for a pet axolotl.' },
  { id: 'cherryShrimp', picture: ART.cherryShrimp, name: 'Cherry shrimp',
    fact: 'Cherry shrimp shoot backward with a flick of the tail. Sneak up from behind!' },
  { id: 'bladderSnail', picture: 'Food_Snail_Bladder', name: 'Bladder snail',
    fact: 'Bladder snails are tiny, with thin, soft shells. Keepers say they are one of the safest snails for an axolotl to eat.' },
];

// Bad foods ("don't eat"). These go in the book when the axolotl gets close
// to one, so nobody has to eat a bad food to find it.
export const BAD_FOODS = [
  { id: 'hydra', picture: ART.hydra, name: 'Hydra',
    fact: 'Hydra sting with their little arms. Axolotl keepers try to get them out of the tank.' },
  { id: 'bottleCap', picture: ART.bottleCap, name: 'Bottle cap',
    fact: 'Plastic does not belong in the water. Litter can hurt animals that try to eat it.' },
  { id: 'spinyShrimp', picture: ART.spinyShrimp, name: 'Spiny shrimp',
    fact: 'Prickly means do not eat! Spines can hurt to swallow.' },
  { id: 'trumpetSnail', picture: 'Food_Bad_Snail_Trumpet', name: 'Trumpet snail',
    fact: 'A trumpet snail\'s shell is hard and pointy. Swallowed, it can get stuck inside an axolotl. Big, hard snails are not food!' },
];

// Rare finds: rare foods that turn up now and then in a level, plus the shiny marble.
export const RARE_FOODS = [
  { id: 'goldenBloodworm', picture: 'Rare_GoldenBloodworm', name: 'Golden bloodworm',
    fact: 'A golden bloodworm! This one is made up, just for the game.' },
  { id: 'blackworm', picture: 'Rare_Blackworm', name: 'Blackworm',
    fact: 'Blackworms are thin worms that wiggle in a ball. Many keepers feed them to axolotls.' },
  { id: 'daphnia', picture: 'Rare_Daphnia', name: 'Daphnia',
    fact: 'Daphnia, or water fleas, hop through the water. Baby axolotls eat them.' },
  // Rare cherry shrimp colors: now and then a cherry shrimp turns up in one of these.
  { id: 'blueCherryShrimp', picture: 'Rare_CherryShrimp_Blue', name: 'Blue cherry shrimp',
    fact: 'Keepers call blue ones blue dream shrimp. They are the same kind as red cherry shrimp.' },
  { id: 'yellowCherryShrimp', picture: 'Rare_CherryShrimp_Yellow', name: 'Yellow cherry shrimp',
    fact: 'Cherry shrimp come in many colors. Keepers bred this sunny yellow one.' },
  { id: 'greenCherryShrimp', picture: 'Rare_CherryShrimp_Green', name: 'Green cherry shrimp',
    fact: 'Green ones are called green jade shrimp. They hide well among water plants.' },
  // Very rare cherry shrimp morphs: real color varieties that keepers have bred.
  { id: 'orangeCherryShrimp', picture: 'Rare_CherryShrimp_Orange', name: 'Orange sakura shrimp',
    fact: 'Orange sakura shrimp can be soft peach or bright tangerine.' },
  { id: 'blackRoseShrimp', picture: 'Rare_CherryShrimp_BlackRose', name: 'Black rose shrimp',
    fact: 'Black rose shrimp are a deep, velvety black.' },
  { id: 'chocolateShrimp', picture: 'Rare_CherryShrimp_Chocolate', name: 'Chocolate shrimp',
    fact: 'Chocolate shrimp are a rich brown, like dark chocolate.' },
  { id: 'snowballShrimp', picture: 'Rare_CherryShrimp_Snowball', name: 'Snowball shrimp',
    fact: 'Snowball shrimp are bright white. They are the same kind as cherry shrimp.' },
  { id: 'redRiliShrimp', picture: 'Rare_CherryShrimp_RedRili', name: 'Red rili shrimp',
    fact: 'Rili shrimp have a see-through middle between a colored head and tail.' },
  { id: 'carbonRiliShrimp', picture: 'Rare_CherryShrimp_CarbonRili', name: 'Carbon rili shrimp',
    fact: 'Carbon rili shrimp are glossy black, with a see-through middle.' },
  { id: 'shiny', picture: ART.shiny, name: 'Shiny marble',
    fact: 'A shiny marble from the dock. Too big to swallow, so it is a treasure to keep.' },
];

// The rare foods that can appear in a level (not the marble, which sits on the dock).
export const RARE_FOOD_IDS = ['goldenBloodworm', 'blackworm', 'daphnia'];

// The rare cherry shrimp colors (a cherry shrimp turns up in one now and then).
export const RARE_SHRIMP_IDS = ['blueCherryShrimp', 'yellowCherryShrimp', 'greenCherryShrimp',
  'orangeCherryShrimp', 'blackRoseShrimp', 'chocolateShrimp', 'snowballShrimp', 'redRiliShrimp', 'carbonRiliShrimp'];

// ---------- the home tank ----------

// Decorations, found in gift bubbles in the levels, placed in the home tank.
// sand: true sits on the sand; false can float anywhere.
// sneak: earned by a sneak streak of this many shrimp (systems/sneak.js), never
// found in a gift bubble.
export const DECORATIONS = [
  { id: 'anubias', picture: 'Decor_Anubias', name: 'Water plant', sand: true },
  { id: 'shell', picture: 'Decor_Shell', name: 'Seashell', sand: true },
  { id: 'castle', picture: 'Decor_Castle', name: 'Castle', sand: true },
  { id: 'driftwood', picture: 'Decor_Driftwood', name: 'Driftwood', sand: true },
  { id: 'mossBall', picture: 'Decor_MossBall', name: 'Moss ball', sand: true },
  { id: 'chest', picture: 'Decor_TreasureChest', name: 'Treasure chest', sand: true },
  { id: 'stone', picture: 'Decor_SmoothStone', name: 'Smooth stone', sand: true },
  { id: 'chollaWood', picture: 'Decor_ChollaWood', name: 'Cholla wood', sand: true, sneak: 5 },
  { id: 'goldShrimp', picture: 'Decor_GoldShrimp', name: 'Golden shrimp trophy', sand: true, sneak: 20 },
  // Earned with pearls (design doc, section 16, "Pearl clams"; systems/pearls.js), never in gift bubbles.
  { id: 'clam', picture: 'Decor_Clam', name: 'Pearl clam', sand: true, pearls: 'level 1' },
  { id: 'blackPearlClam', picture: 'Decor_BlackPearlClam', name: 'Black pearl clam', sand: true, pearls: 'black' },
];

// Daily visitors: one comes to the home tank each day (the same one for everyone
// on a given date). Meeting one adds it to the food book's visitor page.
// There's no streak: missing a day costs nothing.
export const VISITORS = [
  { id: 'ramshornSnail', picture: 'Visitor_RamshornSnail', name: 'Ramshorn snail', crawls: true,
    fact: 'Ramshorn snails have flat, curled shells and help keep tanks clean.' },
  { id: 'mysterySnail', picture: 'Visitor_MysterySnail', name: 'Mystery snail', crawls: true,
    fact: 'Mystery snails stick a little breathing tube up to the surface for air.' },
  { id: 'ghostShrimp', picture: 'Visitor_GhostShrimp', name: 'Ghost shrimp',
    fact: 'Ghost shrimp are so clear you can see their insides.' },
  { id: 'tadpole', picture: 'Visitor_Tadpole', name: 'Tadpole',
    fact: 'Tadpoles are baby frogs. Axolotls keep a tadpole-like shape all their lives.' },
  { id: 'waterBoatman', picture: 'Visitor_WaterBoatman', name: 'Water boatman',
    fact: 'Water boatmen row through the water with their back legs, like oars.' },
  { id: 'damselfly', picture: 'Visitor_Damselfly', name: 'Damselfly', flies: true,
    fact: 'Damselflies start life underwater, then climb out and grow wings.' },
  { id: 'froglet', picture: 'Visitor_Froglet', name: 'Froglet',
    fact: 'A froglet is a young frog that still has a little bit of tail left.' },
];

// ---------- rare morphs ----------

// Rare axolotl morphs to earn (the common ones on the dress-up screen are free).
// badge: the picture shown when it's earned and on the dress-up screen.
export const RARE_MORPHS = [
  { id: 'piebald', badge: 'Morph_Piebald', name: 'Piebald',
    how: 'Finish level 1', body: 0xfbf5ee, gills: 0xe8537f, eyes: 0x2a1c22, pattern: 'patches' },
  { id: 'gfp', badge: 'Morph_GFP', name: 'GFP (glows)',
    how: 'Find a rare food', body: 0xdcef9a, gills: 0x9fdc6a, eyes: 0x2a3a1c, pattern: 'none', glow: true },
  { id: 'mosaic', badge: 'Morph_Mosaic', name: 'Mosaic',
    how: 'Meet 3 daily visitors', body: 0x6d6b3c, gills: 0xc98db0, eyes: 0x1d1b12, pattern: 'mosaic' },
  { id: 'firefly', badge: 'Morph_Firefly', name: 'Firefly (glows)',
    how: 'Sneak up on 10 shrimp in a row', body: 0x3a3340, gills: 0x9fdc6a, eyes: 0x15101a, pattern: 'none', glow: true },
];

// ---------- fact cards ----------

// One new card after each finished level (in this order), plus a few for
// milestones. Each can be shared as a picture.
export const FACTS = [
  { id: 'gravel', picture: 'Fact_Gravel',
    text: 'Axolotls can swallow small pebbles by accident, and the pebbles can get stuck inside. Sand or a bare tank bottom is safer.' },
  { id: 'home', picture: 'Fact_Home',
    text: 'Wild axolotls live in only one place: the canals of Lake Xochimilco and what is left of Lake Chalco, near Mexico City.' },
  { id: 'endangered', picture: 'Fact_Endangered',
    text: 'In the wild, axolotls are critically endangered. Very few are left.' },
  { id: 'gills', picture: 'Fact_Gills',
    text: 'The feathery things on an axolotl\'s head are its gills. It keeps them its whole life and stays in the water.' },
  { id: 'regrow', picture: 'Fact_Regrow',
    text: 'An axolotl can grow back a lost leg or tail.' },
  { id: 'coolWater', picture: 'Fact_CoolWater',
    text: 'Axolotls like cool water. Warm water stresses them and can make them sick.' },
  { id: 'name', picture: 'Fact_Name',
    text: 'The name axolotl comes from Nahuatl, the language of the Aztecs.' },
  { id: 'suction', picture: 'Fact_Suction',
    text: 'Axolotls don\'t chew. They open their mouths fast and suck their food in, like a vacuum.' },
  { id: 'hydra', picture: 'Fact_Hydra',
    text: 'Hydra are tiny animals related to jellyfish. They sting with their little arms.' },
  { id: 'lungs', picture: 'Fact_Lungs',
    text: 'Axolotls have lungs as well as gills, and sometimes swim up for a gulp of air.' },
  // Milestone cards (milestone: true) aren't handed out for finishing levels.
  { id: 'shrimpFlick', picture: 'Fact_ShrimpFlick', milestone: true,
    text: 'A scared shrimp flicks its tail and shoots backward. That\'s why sneaking up from behind works.' },
];

// Every food book entry in one list, with its page.
export const BOOK_PAGES = [
  { id: 'good', tab: 'Book_Tab_Good', entries: GOOD_FOODS },
  { id: 'dontEat', tab: 'Book_Tab_DontEat', entries: BAD_FOODS },
  { id: 'rare', tab: 'Book_Tab_Rare', entries: RARE_FOODS },
  { id: 'visitors', tab: 'Book_Tab_Visitors', entries: VISITORS },
  { id: 'facts', tab: 'Book_Tab_Facts', entries: FACTS },
];

// ---------- the About page (design doc, section 16, "Sharing") ----------

// Change these words any time. Her name is left out on purpose: the site is public.
export const ABOUT = {
  title: 'About this game',
  story: 'A 9-year-old and her dad are making this game together, about the pet axolotl '
    + 'they keep at home. Her drawings are going into the game one by one.',
  privacy: 'No accounts, no ads, no chat. Your progress stays on this device. '
    + 'Picture cards are saved or shared by you, never posted by the game.',
};
