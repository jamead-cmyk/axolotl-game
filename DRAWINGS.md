# Drawings to replace

Every picture for the "Coming back", sharing and growing-up parts of the game (design doc, section 16), the hiding plants and the turtles (section 9) and the snails (section 4) is a real PNG file in
`public/assets/drawings/`. The game loads whatever file is there, so a new drawing needs **no code change**:

1. Draw the picture (any size; the sizes below are what the stand-in uses and how big it shows on a 1280 x 720 screen).
2. Save it as a PNG with **exactly the same file name**, over the old one, in `public/assets/drawings/`.
3. Commit and push to `main`. The site updates by itself in a few minutes.

Tips:

- The game fits each picture into its width and height and keeps its shape, so a different size is fine. Matching the shape (wide, tall or square) looks best.
- Use a see-through (transparent) background for everything except the two backgrounds and the link preview.
- Draw creatures facing right; the game turns them around when they swim the other way.
- Frames (`Card_Frame_...`, `Book_GoldFrame`) need a see-through middle. The card frames are stretched over the whole 1080 x 1350 card, so keep that shape.
- `Share_LinkPreview.png` (the picture a link to the game shows in messages) should stay exactly 1200 x 630.
- `Tank_Background`: keep the sand in the bottom sixth of the picture; decorations and resting axolotls sit on it.
- The list the game reads is `public/assets/drawings/manifest.json`. Only change it to add a brand-new picture.
- A missing or broken file shows a pale "?" bubble instead, and the game keeps working.

The art asset sheet (AxolotlGame_ArtAssetList_v01 in the Drive folder) has a row for each of these too.


## Food book

| File | Size (pixels) | What it shows |
|---|---|---|
| `Button_FoodBook.png` | 128 x 128 | Round button with a book on it. Opens the food book (title screen). |
| `Book_Background.png` | 1280 x 720 | The open food book: two cream pages, seen from above. Fills the screen behind the book. |
| `Book_Tab_Good.png` | 96 x 96 | Tab: good foods (a worm with a green check mark). |
| `Book_Tab_DontEat.png` | 96 x 96 | Tab: don't eat (a red circle with a slash). |
| `Book_Tab_Rare.png` | 96 x 96 | Tab: rare finds (a gold star). |
| `Book_Tab_Visitors.png` | 96 x 96 | Tab: daily visitors (a little snail). |
| `Book_Tab_Facts.png` | 96 x 96 | Tab: fact cards (a card with a light bulb). |
| `Book_GoldFrame.png` | 200 x 200 | Gold border around a food the axolotl has eaten 10 times. Keep the middle empty (see-through). |
| `Book_Unknown.png` | 160 x 160 | A question mark bubble, shown for a page that hasn't been found yet. |

## Rare finds

| File | Size (pixels) | What it shows |
|---|---|---|
| `Rare_GoldenBloodworm.png` | 64 x 48 | Rare food: a golden, sparkly bloodworm. Facing right. |
| `Rare_Blackworm.png` | 72 x 40 | Rare food: a thin, dark blackworm. Facing right. |
| `Rare_Daphnia.png` | 64 x 64 | Rare food: a tiny see-through water flea (daphnia), drawn big. |
| `Rare_CherryShrimp_Blue.png` | 128 x 80 | Rare food: a blue cherry shrimp, the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough: it squeezes for the tail flick. |
| `Rare_CherryShrimp_Yellow.png` | 128 x 80 | Rare food: a yellow cherry shrimp, the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough: it squeezes for the tail flick. |
| `Rare_CherryShrimp_Green.png` | 128 x 80 | Rare food: a green cherry shrimp, the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough: it squeezes for the tail flick. |
| `Rare_CherryShrimp_Orange.png` | 128 x 80 | Very rare food: an orange sakura cherry shrimp (soft peach to bright tangerine), the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough. |
| `Rare_CherryShrimp_BlackRose.png` | 128 x 80 | Very rare food: a black rose cherry shrimp (deep, velvety black), the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough. |
| `Rare_CherryShrimp_Chocolate.png` | 128 x 80 | Very rare food: a chocolate cherry shrimp (rich dark brown), the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough. |
| `Rare_CherryShrimp_Snowball.png` | 128 x 80 | Very rare food: a snowball cherry shrimp (bright white, no dark outline or stripes), the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough. |
| `Rare_CherryShrimp_RedRili.png` | 128 x 80 | Very rare food: a red rili cherry shrimp (red head and tail, see-through middle), the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough. |
| `Rare_CherryShrimp_CarbonRili.png` | 128 x 80 | Very rare food: a carbon rili cherry shrimp (glossy black head and tail, see-through middle), the same shape as the red one (smooth, curved back, long feelers, fan tail, no spikes). Facing right. One picture is enough. |
| `Find_GiftBubble.png` | 80 x 80 | A big shiny bubble with a sparkle, hiding a decoration somewhere in a level. |

## Snails

Level foods that crawl on the sand (design doc, section 4, "Snails"). Keep the good one small and light and the bad one big, dark and pointy, so they're easy to tell apart, even for color-blind players.

| File | Size (pixels) | What it shows |
|---|---|---|
| `Food_Snail_Bladder.png` | 96 x 72 | Good food: a small bladder snail with a round, light honey-colored shell (a little speckled), a pale foot and two thin feelers. Facing right. Shown small, about 40 pixels wide. |
| `Food_Bad_Snail_Trumpet.png` | 192 x 112 | Bad food: a big trumpet snail with a long, pointy, dark brown shell with tan flecks and a near-black outline, a gray foot and feelers. Facing right. Shown big, about 86 pixels wide. |

## Turtles

The snapping turtles in level 1 are put together from pictures, so the neck can shoot out when one strikes and the webbed legs can swim with a breaststroke (design doc, section 9, "Snapping turtles"). The hatchlings are put together the same way, with their own body and legs. Keep the parts lined up the way the stand-ins are: the neck comes out of the shell's front, the back of the head is at the head picture's left edge, and each leg hangs straight down from the middle of its top edge (the hip), with the webbed foot at the bottom.

| File | Size (pixels) | What it shows |
|---|---|---|
| `Threat_SnappingTurtle_Body.png` | 200 x 120 | Snapping turtle: the body with no head and no legs: shell with ridges and the pointy tail. Facing right. The neck comes out of the front of the shell at about 156, 66, and the legs hang from about 128, 86 (front) and 68, 86 (back); keep those spots there. |
| `Threat_SnappingTurtle_Neck.png` | 64 x 28 | Snapping turtle: a piece of wrinkly neck, drawn sideways. The game stretches it as long as the neck needs to be (short at rest, long when it strikes), so keep it simple: an even tube. |
| `Threat_SnappingTurtle_Head.png` | 84 x 60 | Snapping turtle: the head with its jaws shut, hooked beak, grumpy eye. Facing right. The back of the head (where the neck joins) is at the left edge, the beak tip at the right edge. |
| `Threat_SnappingTurtle_HeadOpen.png` | 84 x 60 | Snapping turtle: the same head with its jaws wide open, for the strike. Keep the back of the head and the eye in the same place as in the shut one. |
| `Critter_Hatchling.png` | 96 x 64 | Hatchling: a small, cute baby turtle with a round shell, big head and big eye, but no legs (they're separate pictures), in light colors (pale tan shell, light green skin) so it's easy to tell from the dark snapping turtles. Harmless; just paddles around. Facing right. Shown about 65 pixels wide. Its legs hang from about 58, 45 (front) and 30, 45 (back). |
| `Threat_SnappingTurtle_FrontLeg.png` | 56 x 64 | Snapping turtle: a front leg hanging straight down, with a big webbed foot (claws spread, skin between the toes) at the bottom. The hip, where it joins the body, is the middle of the top edge. The game swings it for the breaststroke. |
| `Threat_SnappingTurtle_BackLeg.png` | 60 x 60 | Snapping turtle: a back leg hanging straight down, with a wide webbed foot at the bottom. The hip is the middle of the top edge. |
| `Critter_Hatchling_FrontLeg.png` | 28 x 32 | Hatchling: a little front leg hanging straight down, with a webbed foot at the bottom, in the hatchling's light colors. The hip is the middle of the top edge. |
| `Critter_Hatchling_BackLeg.png` | 30 x 30 | Hatchling: a little back leg hanging straight down, with a webbed foot at the bottom. The hip is the middle of the top edge. |

## Home tank

| File | Size (pixels) | What it shows |
|---|---|---|
| `Button_HomeTank.png` | 128 x 128 | Round button with a little fish tank on it. Opens the home tank (title screen). |
| `Tank_Background.png` | 1280 x 720 | The home tank: water, a sandy bottom along the bottom 120 pixels, a few plants at the sides. |
| `Button_Feed.png` | 128 x 128 | Round button with a worm on it. Drops a treat into the home tank. |
| `Decor_Anubias.png` | 160 x 200 | Decoration: a leafy green water plant in a clump. Sits on the sand. |
| `Decor_Shell.png` | 100 x 76 | Decoration: a big spiral seashell. |
| `Decor_Castle.png` | 180 x 200 | Decoration: a little castle with a doorway to swim through. |
| `Decor_Driftwood.png` | 260 x 120 | Decoration: a twisty piece of driftwood. |
| `Decor_MossBall.png` | 90 x 90 | Decoration: a round, fuzzy green moss ball. |
| `Decor_TreasureChest.png` | 150 x 120 | Decoration: a treasure chest with the lid open and gold inside. |
| `Decor_SmoothStone.png` | 150 x 90 | Decoration: a big smooth stone (too big to swallow, so it's safe). |
| `Decor_ChollaWood.png` | 110 x 90 | Decoration: a hollow piece of cholla wood full of holes, with a little red shrimp peeking out. Earned by sneaking up on 5 shrimp in a row. |
| `Decor_GoldShrimp.png` | 100 x 100 | Decoration: a golden cherry shrimp trophy on a little stand. Earned by sneaking up on 20 shrimp in a row. |

## Rare morphs

| File | Size (pixels) | What it shows |
|---|---|---|
| `Morph_Piebald.png` | 160 x 128 | Badge for the piebald morph: a white axolotl head with dark patches. Earned by finishing level 1. |
| `Morph_GFP.png` | 160 x 128 | Badge for the GFP morph: a pale green axolotl head that glows. Earned by finding a rare food. |
| `Morph_Mosaic.png` | 160 x 128 | Badge for the mosaic morph: an axolotl head with dark and gold patches. Earned by meeting 3 daily visitors. |
| `Morph_Firefly.png` | 160 x 128 | Badge for the firefly morph: a dark axolotl head with green gills and a soft green glow. Earned by sneaking up on 10 shrimp in a row. |
| `Morph_Lock.png` | 64 x 64 | A small padlock, shown over a rare morph that isn't earned yet. |

## Daily visitors

| File | Size (pixels) | What it shows |
|---|---|---|
| `Visitor_RamshornSnail.png` | 110 x 90 | Visitor: a ramshorn snail (flat, round, red-brown shell). Facing right. |
| `Visitor_MysterySnail.png` | 110 x 100 | Visitor: a mystery snail (tall golden shell, long feelers). Facing right. |
| `Visitor_GhostShrimp.png` | 120 x 64 | Visitor: a ghost shrimp (see-through, with a little dot inside). Facing right. |
| `Visitor_Tadpole.png` | 120 x 64 | Visitor: a tadpole (round body, wiggly tail). Facing right. |
| `Visitor_WaterBoatman.png` | 110 x 70 | Visitor: a water boatman bug with oar-like back legs. Facing right. |
| `Visitor_Damselfly.png` | 140 x 80 | Visitor: a blue damselfly resting above the water. Facing right. |
| `Visitor_Froglet.png` | 110 x 90 | Visitor: a tiny froglet with a little tail stub. Facing right. |

## Pop-ups

| File | Size (pixels) | What it shows |
|---|---|---|
| `Popup_NewThing.png` | 640 x 440 | The panel behind "you found something new": a rounded card with bubbles around the edge. Keep the middle plain. |

## Sharing

| File | Size (pixels) | What it shows |
|---|---|---|
| `Button_Card.png` | 128 x 128 | Round button with a camera on it. Makes the "Meet my axolotl" picture card. |
| `Button_Share.png` | 128 x 128 | Round button with a share arrow. Opens the phone's own share menu. |
| `Button_Save.png` | 128 x 128 | Round button with a down arrow. Saves the picture to the device. |
| `Button_About.png` | 96 x 96 | Round button with an "i". Opens the About page. |
| `Button_Name.png` | 96 x 96 | Round button with a pencil. Names the axolotl (dress-up screen). |
| `Button_Prev.png` | 96 x 96 | Round button with an arrow pointing left. |
| `Button_Next.png` | 96 x 96 | Round button with an arrow pointing right. |
| `Card_Frame_Bubbles.png` | 1080 x 1350 | Picture card frame 1: bubbles around the edge. Keep the middle see-through (about 860 x 900). |
| `Card_Frame_Plants.png` | 1080 x 1350 | Picture card frame 2: water plants around the edge. Keep the middle see-through. |
| `Card_Frame_Stars.png` | 1080 x 1350 | Picture card frame 3: stars and sparkles around the edge. Keep the middle see-through. |
| `Fact_Gravel.png` | 240 x 180 | Fact card picture: a pile of pebbles with a red X, next to smooth sand. |
| `Fact_Home.png` | 240 x 180 | Fact card picture: canals and a lake, with a tiny axolotl (wild home near Mexico City). |
| `Fact_Endangered.png` | 240 x 180 | Fact card picture: an axolotl with a heart (critically endangered in the wild). |
| `Fact_Gills.png` | 240 x 180 | Fact card picture: an axolotl head with its feathery gills. |
| `Fact_Regrow.png` | 240 x 180 | Fact card picture: an axolotl leg with sparkles (they can regrow a lost leg). |
| `Fact_CoolWater.png` | 240 x 180 | Fact card picture: a thermometer in cool blue water. |
| `Fact_Name.png` | 240 x 180 | Fact card picture: a speech bubble (where the name axolotl comes from). |
| `Fact_Suction.png` | 240 x 180 | Fact card picture: an open mouth sucking in a worm. |
| `Fact_Hydra.png` | 240 x 180 | Fact card picture: a hydra next to a jellyfish (they're relatives). |
| `Fact_Lungs.png` | 240 x 180 | Fact card picture: an axolotl at the surface with an air bubble. |
| `Fact_ShrimpFlick.png` | 240 x 180 | Fact card picture: a cherry shrimp shooting backward, tail first, with speed lines. Earned by sneaking up on 15 shrimp in a row. |

## About page

| File | Size (pixels) | What it shows |
|---|---|---|
| `About_Drawing_1.png` | 360 x 270 | One of her drawings, shown on the About page. |
| `About_Drawing_2.png` | 360 x 270 | Another of her drawings, shown on the About page. |
| `About_Drawing_3.png` | 360 x 270 | Another of her drawings, shown on the About page. |

## Sharing

| File | Size (pixels) | What it shows |
|---|---|---|
| `Share_LinkPreview.png` | 1200 x 630 | The picture shown when someone sends a link to the game (in messages and chats). |

## Growing up

| File | Size (pixels) | What it shows |
|---|---|---|
| `Growth_Stage_Baby.png` | 180 x 180 | Size badge: baby (a small axolotl face and 1 star). Shown in the growing-up celebration, the growth chart, the home tank and the picture card. |
| `Growth_Stage_Juvenile.png` | 180 x 180 | Size badge: juvenile (a bigger face and 2 stars). |
| `Growth_Stage_Adult.png` | 180 x 180 | Size badge: adult, fully grown (the biggest face, big gills and 3 stars). |
| `Growth_Move_SuperDash.png` | 160 x 160 | Move a juvenile unlocks, the super dash: a fast arrow with speed lines. |
| `Growth_Move_BigGulp.png` | 160 x 160 | Move an adult unlocks, the big gulp: a wide-open mouth pulling in a worm. |
| `Growth_Rays.png` | 512 x 512 | Burst of light that turns slowly behind the axolotl in the growing-up celebration. See-through between the rays. |
| `Growth_Chart.png` | 640 x 400 | The growth chart page on the dress-up screen: a height chart with lines, sand along the bottom third (the axolotls stand on the line where the sand starts, about two thirds down). |
| `Growth_Tab.png` | 96 x 96 | Tab for the growth chart on the dress-up screen (a ruler and an up arrow). |

## Hiding plants

Light green plants in level 1 that the axolotl can hide behind (design doc, section 9). Draw each one
standing up, with its root at the **bottom middle** of the picture: the game plants that spot on the sand
and sways the plant around it. The axolotl hides behind the middle of the picture, facing you, with its
tail sticking out one side. Its body shows through any see-through gaps, so leafy middles hide it best.
Its face and body come from the axolotl's own pictures, so no extra "hiding" drawing is needed. The game draws each plant 25% bigger than the size in the table (`PLANT.size` in `src/config.js`).

| File | Size (pixels) | What it shows |
|---|---|---|
| `Plant_AnubiasNana.png` | 150 x 130 | A small Anubias nana: round leaves on short stems growing from a brown rhizome (the creeping stem along the bottom). Light green. |
| `Plant_AnubiasBarteri.png` | 180 x 210 | A taller Anubias barteri: broad, heart-shaped leaves on long stems. Light green. |
| `Plant_JavaFern.png` | 160 x 260 | A Java fern: long, pointed leaves arching up and out from the rhizome. Light green. |

## Pearl clams

Pretty saltwater clams in level 1 (design doc, section 16, "Pearl clams"). Each clam in the level is two
drawings, a bottom half and a top half (the lid), drawn in the **same 200 x 140 box** so they line up when
shut. Draw them from the side with the opening facing **right** and the hinge at the **left**; the game
flips them for clams that face left. Keep these spots: the lid swings open around the hinge at x 14, y 78;
the pearl rests on the lips at x 113, y 60; the bottom of the shell is at y 133 (it stands on the sand there).
The lips (the colorful wavy part) should show along the top edge of the bottom half, and the shut lid should
cover them.

| File | Size (pixels) | What it shows |
|---|---|---|
| `Clam_Bottom.png` | 200 x 140 | Pearl clam, bottom half: a wavy cream shell with colorful lips (blue, teal, purple and green, with little dots) along its top edge. |
| `Clam_Top.png` | 200 x 140 | Pearl clam, top half: the lid, drawn shut. |
| `Clam_Black_Bottom.png` | 200 x 140 | Rare black-pearl clam, bottom half: a dark shell with purple and pink lips and gold dots. |
| `Clam_Black_Top.png` | 200 x 140 | Rare black-pearl clam, top half: the dark lid, drawn shut. |
| `Find_Pearl.png` | 64 x 64 | A shiny white pearl with a pink sheen. Also the pearl count at the top of the screen, the end-of-level screen and the home tank. |
| `Find_BlackPearl.png` | 64 x 64 | A shiny black pearl with a green and purple sheen. Also the black pearl count. |
| `Decor_Clam.png` | 150 x 136 | Decoration: an open pearl clam holding a white pearl. Earned by finding all 3 pearls in level 1. |
| `Decor_BlackPearlClam.png` | 150 x 136 | Decoration: an open black-pearl clam holding a black pearl. Earned by finding 3 black pearls, from any levels. |

## The axolotl (from her drawings)

The axolotl itself is not a PNG: it's drawn from her three drawings (front, side and the two tails), traced into smooth vector shapes in `src/art/her/`:

| File | What it holds |
|---|---|
| `front.svg` | The front drawing: head, six gills, eyes with their shines and lashes, smile, body and both arms. Used for resting, hiding and the dress-up pictures. |
| `side.svg` | The side drawing, turned to face right: head, body, three gills (lying back along the neck, the way she drew them, which is the sneaking pose), four legs. |
| `tails.svg` | The tails, each with its root at 0,0 and its tip at x 100: hers from the side drawing (`classic`), her green tail (`leaf`), her blue tail (`wavy`), and `round` and `fan` drawn in the same style. |

They open in any drawing program (Inkscape is free). Each shape has an `id` the game looks for and a `data-paint` role: the game fills `body`, `fin`, `gill` and `eye` shapes with the colors picked on the dress-up screen, and the shapes ending in `-dark` and `-light` are her marker shading, laid over the part named in `data-clip`. To change a part, edit its shape and keep its `id`. The game makes every animation frame (tail wiggle, walking, gills slicking back, eating, sour, startled, tail wag) by moving these parts, so no extra frames need drawing. `?show=art` shows them all.

A tail drawn the same way (root at the left, tip at the right) can be added to `tails.svg` as `tail-NAME` (its outer fin) and `tail-NAMEBand` (the stripe down the middle), with NAME added to the tail list in `src/art/axolotlLook.js` and `TAIL_SIZE` in `src/art/her/herArt.js`.
