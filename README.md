# axolotl-game
A chill axolotl game I am creating with my daughter.

> **Design spec:** The single source of truth for the game's design is the Google Doc
> [AxolotlGame_GDD_v01](https://docs.google.com/document/d/1KqmfPBToEJiiYS83fsrPkMcBPZ0XoEtRA0ApqeNsrtM/edit)
> (in the "Axolotl Game" folder on Google Drive). Read it before making any change,
> build from it, and update that doc rather than keeping design notes anywhere else.

Play it here: https://jamead-cmyk.github.io/axolotl-game/

Made with [Phaser 4](https://phaser.io) in plain JavaScript, built with [Vite](https://vite.dev).
Levels are drawn in [Tiled](https://www.mapeditor.org).

## Run it on your own computer

You need [Node.js](https://nodejs.org) (the LTS version) installed once.

```bash
npm install      # first time only: downloads Phaser and Vite
npm run dev      # starts the game at http://localhost:5173
```

Leave `npm run dev` running and the page reloads by itself every time you save a file.
To try it on a phone, connect the phone to the same Wi-Fi and open the "Network" address that `npm run dev` prints.

Other commands:

```bash
npm run build    # makes the finished website in the dist folder
npm run preview  # opens that finished website to check it
```

## How to play level 1

After Play (and dressing up the first time), level 1's start screen has two buttons: **Learn to play** (a hand) and **Play**. Learn to play shows each move with a cartoon hand (a finger on phones, a mouse pointer on computers), gives you 10 seconds to try them, then starts the level. The fast-forward button at the top right skips straight to the level. The level itself has no hand hints.

- **Dress up first:** the first time you press Play, you pick your axolotl's look: a color morph (leucistic, wild type, golden albino and more), gill shape and size, spots, tail and eyes, or tap the dice for a surprise. Done saves it; Skip uses the pink one. The paintbrush on the title screen opens it again.
- **Full screen:** the button at the top right fills the screen, and the same corner gets you out again. iPhones don't let web pages do this, so the button hides there; add the game to the Home Screen instead.

- **Guide:** press and hold (mouse or finger) and the axolotl swims after it. On a phone it follows a point just ahead of your finger. Let go and it rests, turns to face you straight on with its body and tail going back behind its head (the tail tip wiggles), and slowly sinks.
- **Eat:** swim near food and the axolotl gulps it in with a big slurp. Little red bloodworms (in bundles of 2 or 3; a whole bundle counts as one food toward growing up) and big pink-brown earthworms are good. Snails crawl along the sand: small bladder snails with light honey shells are good, and big trumpet snails with dark, pointy, hard shells are bad. Stinging hydra on the sand and the odd red bottle cap drifting down are bad and cost a little energy. Further along, red cherry shrimp are good and light gray spiny shrimp are bad; both shoot backward if you swim at their faces, so sneak up on a cherry shrimp from behind. Now and then a cherry shrimp turns up blue, yellow or green (about 4 in 1,000 for each color), and once in a long while as a very rare orange sakura, black rose, chocolate, snowball, red rili or carbon rili shrimp (about 1 in 1,000 each); those are rare finds and twinkle so you can spot them. Spiny shrimp are drawn a little bigger than cherry shrimp. Sneak up on cherry shrimp several in a row without startling one and a shrimp counter appears at the top left: from 5 in a row on, each one gives back a quarter heart and a little energy, and every 5 in a row (5, 10, 15, ...) gives a whole heart, more energy and a fanfare. The first time you reach 5, 10, 15 and 20 in a row you also earn cholla wood for the home tank, the glowing firefly morph, a shrimp fact card and a golden shrimp trophy. Startling a cherry shrimp just starts the count over. Eat five good foods quickly, one after another, and the axolotl goes into a feeding frenzy: it glows gold for about six seconds (a little longer for each food you eat during it), and while it glows every good food counts double toward energy and growing.
- **Sneak:** keep your finger close to the axolotl (inside the faint ring around it, about three quarters of a body length) and it creeps slowly and quietly; move the finger farther away and it swims normally again.
- **Small dart:** a quick tap just ahead makes a short dart toward it (about one and a half body lengths). Next to a shrimp, a tap on it pounces.
- **Big dart:** a quick flick of the finger, or a double tap, makes a long, fast dart that uses more energy. Ramming a snapping turtle anywhere but its face bumps it away.
- **Bottom and jumping:** on the sand it walks, along small rolling hills in front of the rocks and pots, so nothing blocks the way. Guide it above the waterline to jump, as high as its energy allows.
- **The dock (land):** at the far left, climb onto the floating dock for an earthworm and a shiny marble. Walking there slowly uses energy; at zero it flops back into the water.
- **Turtles:** two baby snapping turtles paddle about. When one notices you it shakes, makes yellow ripple rings and an "uh-oh" sound, then swims over. Turtles swim with a breaststroke of their webbed feet. Close up, it pulls its head back for a moment and shoots its neck out to snap, like a real snapping turtle. Swim away, or hide inside a flower pot or behind a plant. If the snap reaches you, or it gets almost touching, the axolotl startles and dashes off on its own, losing a little energy, and the turtle backs off for a few seconds. Turtles also go after good and bad foods that come close and snap them up (never rare finds). A few tiny hatchlings just paddle around and are harmless.
- **Hiding plants:** light green Anubias and Java fern plants sway on the sand; the axolotl swims in front of them. Double-tap (or double-click) the middle half of a plant when it's close enough that a dash would reach, and the axolotl tucks in behind it, facing you: its face peeks out in front, its tail sticks out the side it came from, and the plant hides whatever part of its body the plant's picture covers. Turtles can't see it there and swim away. Tap right on its head for a power gulp in a circle around the mouth that reaches 75% as far as its usual gulp (an adult's big gulp included; halved from 150% so sneaking up matters more). Tap near the head instead (out to about three heads away) to aim it: it sucks in a 90-degree cone that way with about half the circle's area (49%), reaching about 1.4 times the circle's radius. Each power gulp costs 3 energy, 75% of what a worm gives; with less, the axolotl just wiggles. The mouth opens on every gulp, and opens wider for a power gulp. Either way it sucks in everything, good and bad (shrimp, snails, hydra and bottle caps too). Hiding works for any "cover" (see `src/objects/hiding.js`), so rocks or logs can be added later. Tap out in the water (farther than the near-head zone) to blow a trap bubble that way: it drifts about two body lengths and pops, and any food it touches floats up inside a bubble for about 3 seconds, so the axolotl has to dart out and eat it before it pops. One bubble at a time, 2 seconds apart, 1 energy each; bubbles do nothing to turtles (`src/objects/BubbleTrap.js`, numbers under `TRAP`). Double-tap outside the plant to come out (or on another plant in reach to move behind that one). The numbers are in `src/config.js` under `PLANT`; the plants' places are in `src/levels/level1.js`.
- **Pirate chest and the shore:** past the big pot, a pirate chest sits on the sand at the foot of a bank, and little bubbles always leak out of it. About every 20 seconds its lid rattles for a few seconds, then pops open and lets out one big bubble and two medium ones, which rise slowly and pop at the top. Swim through the big one and the axolotl gets a water-filled bubble helmet, with a bubble meter just right of the hearts. In the water the helmet lasts only 5 seconds (a count shows over its head), so climb out quickly; on land the count stops. Up the bank is the shore: mossy land with earthworms and a shiny marble at the far end, and two red claw crabs that raise their claws, then scuttle over and pinch. Out of the water, each hit takes a quarter of the bubble meter instead of a heart, and the helmet pops when the meter is empty. On the shore without a helmet, a 10-second countdown shows over the axolotl and in the meter's spot; then it loses a quarter heart every 5 seconds until it's back in the water. Out of hearts on the shore, it hops back into the water if the water is within a screen (and hides to get its hearts back, as anywhere); farther than that, the level starts over. Walking on the shore uses energy like the dock; out of energy it keeps crawling slowly, or flops back in if the water is close. The dock at the far left works as before, with no countdown. The numbers are in `src/config.js` under `SHORE`, `CHEST`, `HELMET` and `CRAB`; the places are in `src/levels/level1.js`.
- **Finale:** fill the energy bar past the flag (it turns gold). Then big-dart (flick or double-tap) into the sticks plugging the big pot at the far right, and swim into the glow.

Progress (growth, shiny finds, best time, your axolotl's look, everything collected) saves in the browser by itself.

## Growing up

Every few good foods the axolotl gets a little bigger (shiny finds, gifts and Learn to play don't count). The small steps make three sizes:

- **Baby:** where everyone starts.
- **Juvenile** (after 24 good foods): unlocks the **super dash**. Small and big darts last longer, so they go farther.
- **Adult** (after 60 good foods, fully grown): unlocks the **big gulp**. Suction pulls worms in from farther away and faster. Shrimp still have to be caught by sneaking up from behind.

Reaching a new size stops the level for a few seconds for a little celebration: the axolotl grows in three bounces in front of a burst of light, the new size's badge pops in, then the move it unlocks, with a fanfare. Tap to go on.

- **Growth chart:** the last tab on the dress-up screen (a ruler) shows your axolotl as a baby, a juvenile and an adult side by side at their sizes, with each size's badge and move. Sizes not reached yet are dark shadows with a lock. A worm on the bar at the bottom shows how far it is to the next size. Tap a size to see its move, or how many more good foods to get there.
- **Growing changes the tank:** once it's a juvenile, the snapping turtles chase it more slowly and give up sooner, and hatchlings paddle out of its way when it comes close. An adult gets the same slower, shorter chase, and hatchlings scatter from farther away. The growing-up celebration says so under the new move.
- **Home tank:** the axolotl is its real size there too, and its size's badge sits at the bottom left, ringed by how far it is to the next size. Tap it to open the growth chart.
- **Picture card:** shows the size by name with its badge, and a baby is drawn smaller than an adult.

The numbers (good foods per step, sizes, how much farther the dashes go and the gulp reaches) are in `src/config.js` under `GROWTH`; the rules are in `src/systems/growth.js`. Saves from before the three sizes move to the nearest new step, so nobody shrinks.

## Coming back and sharing

These are the ideas from section 16 of the design doc. On the title screen, left of Play: the home tank and the food book; right: the paintbrush and the camera (picture card); top left: the "i" (About).

- **Food book:** a page for good foods, "don't eat" foods, rare finds, daily visitors and fact cards. Unfound ones show as a dark shadow (or a "?"). Tap a found one to see it big, hear its sound and read one fact. Eat a food 10 times for a gold frame. Bad foods go in the book when the axolotl gets close, so nobody has to eat one. A pink dot means something new.
- **Rare finds:** about one level run in three has a rare food (golden bloodworm, blackworm or daphnia) somewhere, and one always turns up after 4 minutes of play without one. A "Rare find!" banner shows when it's eaten. Blue, yellow and green cherry shrimp and the very rare morphs (above) are rare finds too and go on the same page.
- **Gift bubbles:** each run hides one shiny bubble (in a flower pot or up by the waterline) with a decoration for the home tank, until all seven are found.
- **Home tank:** your axolotl swims about and rests on its own. Tap the water (or the worm button) to drop a treat: each one is a different food you've found in the food book (worms, shrimp, snails, even rare finds), or a bloodworm before you've found anything. The play button in the middle, with a number on it, continues to the next level's start screen (the first level not finished yet; once every level is finished, the last one again). After finishing a level, the end screen's middle button (the tank, bouncing) brings you here, and the play button bounces too. Decorations you've found wait in the tray at the top: tap one to put it in, drag it to move it, drag it back up to take it out. At night (by the device's clock) the tank gets dark.
- **Daily visitor:** one creature visits the home tank each day (a snail, a ghost shrimp, a tadpole and so on). Tap it to meet it and add it to the food book. There's no streak, so missing a day costs nothing.
- **Rare morphs:** piebald (finish level 1), GFP, which glows (find a rare food), and mosaic (meet 3 daily visitors). They show as a third row on the dress-up screen's morph tab, locked until earned.
- **Fact cards:** each finished level unlocks the next real axolotl fact. They're in the food book and can be shared or saved as a picture.
- **Naming and the picture card:** the pencil on the dress-up screen (or on the card screen) names the axolotl. The camera makes a "Meet my axolotl" picture with its name, morph, size (baby, juvenile or adult) and foods found, in one of three frames. Share opens the device's own share menu (phones and tablets); Save downloads it, for keeping or printing.
- **About page:** the story in one line on the title screen, and on the About page with three of her drawings, the privacy promise, a button to share a link to the game, and a page for teachers and parents (`public/teachers.html`).
- **Link preview:** sending a link to the game shows the picture `Share_LinkPreview.png` and a short description.

Kids' privacy: no accounts, chat or ads; nothing leaves the device unless the player shares a picture themselves through the device's menu. The words on the About page are in `src/content/collection.js` (`ABOUT`), and her name is left out on purpose.

### Her drawings

Every picture these features use is a PNG in `public/assets/drawings/`, listed in `public/assets/drawings/manifest.json`. **To use her drawing, save it over the file with the same name.** No code changes. [DRAWINGS.md](DRAWINGS.md) lists every file, its size and what it shows.

### Play-testing shortcuts

Add `?show=book`, `?show=tank`, `?show=about`, `?show=card`, `?show=dress` or `?show=growth` (the growth chart) to the web address to open that screen straight away. `?show=juvenile` or `?show=adult` plays that size's growing-up celebration over the title screen, just to look; nothing is saved. `?show=wiggle` opens a practice tank where the axolotl catches rare and super rare foods one after another, to see the happy wiggle and the extra special one, growing a size every six catches; nothing is saved. `?show=hide` opens a practice tank with the axolotl hiding behind a plant, doing a round power gulp, an aimed one and a plain gulp in turn; nothing is saved. `?show=bubbletrap` hides it in a plant and blows trap bubbles at a shrimp or a worm (now and then a miss), darting out to eat every other catch; nothing is saved. `?show=helmet` starts at the pirate chest: the axolotl catches the big bubble's helmet, climbs onto the shore, gets pinched by a crab until the helmet pops, then dries out and hops back into the water. `?show=far` stands on the shore more than a screen from the water with no helmet and half a heart, so the countdown runs out and it starts over, as the level would. Nothing is saved in either.

`?show=controls` shows each touch move with a pretend finger (swim, sneak, small dart, big dart by flick, big dart by double tap, and a double tap without enough energy), with a label saying what the game saw and how far each dart went.

## Changing the numbers

Every speed, cost and size you might want to tweak while play-testing is in `src/config.js`,
with a note next to each one. For example, `ENERGY.finaleNeeded` is how full the bar must be
for the finale, `ENERGY.scare` is what a turtle scare costs, and `THREAT.chaseSpeed` is how fast
the turtles swim. Food and turtle positions are in `src/levels/level1.js`.

## The level 1 painting

The aquarium painting is `public/assets/backgrounds/Level01_Aquarium_BG_v01.jpg` (a 1920 x 1080
copy; the full-size original is in Drive under 02_Art/Concept). The level shows it three times side by side,
normal, flipped, normal, so it scrolls about four screens wide. How it maps to the game:

- **Sand:** the walkable ground. The axolotl walks along the front of the sand, in front of every painted rock and pot, so nothing blocks the way along the bottom. The game draws a strip of light sand over the bottom of the painting with small rolling hills (`src/art/drawSand.js`); its height and hills are in `src/config.js` under `SAND`.
- **Rocks and stone piles:** background only, behind the sand you walk on.
- **Flower pots:** hiding spots. Inside a pot's mouth the turtles can't see the axolotl.
- **The big pot in the last copy:** the finish. A pile of sticks (drawn by the game) plugs it until the finale.
- **The painted plants and bubbles:** decoration only. (The light green hiding plants are drawn by the game, from the drawings in `public/assets/drawings/`.)
- **Top edge:** the waterline. The room wall above the tank and the floating dock are drawn by the game.

To use a new painting, save it with the same name (1920 x 1080, JPG, ideally under 500 KB).
If the pots move, update the `POTS` list at the top of `src/levels/level1.js`,
which is written in the painting's own pixels.

## Swapping in real art

Right now the game draws simple stand-in shapes for every picture (see `src/art/placeholders.js`; the axolotl itself is drawn in `src/art/drawAxolotl.js` from the chosen look).
Each picture has a name from the art asset sheet, listed in `src/art/artList.js`. When a real drawing is ready:

1. Save it as `public/assets/sprites/<name>.png`, for example `public/assets/sprites/Food_Bloodworm_01.png`.
2. Add the name to the `REAL_ART` list at the top of `src/art/artList.js`.

The game uses the drawing instead of the stand-in. Draw characters facing right; the game flips them.

## Where things go

```
index.html              the web page that holds the game (and the "turn your phone" picture)
src/
  main.js               game settings and the list of scenes
  config.js             all the numbers to tweak
  scenes/               one file per screen: Boot (loading), Title, Customize (dress up), LevelStart (Play or
                        Learn to play), Play (level 1, and its Learn to play mode), Pause, Complete,
                        FoodBook, HomeTank, About, Card (the "Meet my axolotl" picture)
  content/collection.js everything to collect: foods, decorations, visitors, rare morphs, fact cards, About words
  objects/              the axolotl, the foods, the turtle, the pirate chest and the crabs
  levels/level1.js      where things go in level 1
  ui/                   the energy bar, Learn to play, screen-size helpers, the full-screen,
                        music and sound buttons, pop-ups, the growing-up celebration, the name box, picture cards and sharing
  systems/              saving, collecting rules (progress.js), growing up (growth.js), music and sound effects (made in code), little visual effects
  art/                  picture names and the stand-in drawings (drawShore.js: the shore, chest, bubbles, helmet and crabs)
public/assets/          art, maps and sounds the game loads
  drawings/             the swap-in drawings for the food book, home tank, sharing... (see DRAWINGS.md)
  backgrounds/          level paintings
  sprites/              characters, food, UI pictures
  tilesets/             tile pictures used by Tiled maps
  maps/                 Tiled levels
  audio/                music and sound effects
.github/workflows/      the robot that publishes the site
```

The game fills the whole screen on any device: a wider screen shows more of the level instead of black bars.
On a phone held upright, a picture asks you to turn it sideways.

Naming and file types:

- **Pictures:** use the file names from the art asset sheet, like `Food_Bloodworm_01.png`.
- **Tiled maps:** save the editable `.tmx` and also export a `.json` (File > Export As > JSON) to `public/assets/maps`. The game loads the `.json`.
- **Sprite sheets:** pack frames into one `.png` plus its `.json` atlas, and put both in `public/assets/sprites`.
- **Tilesets:** the tile `.png` goes in `public/assets/tilesets`. In Tiled, embed the tileset in the map before exporting.

## Not built yet

Free play, bonus stars, a save code, real animations, recorded
sounds, and levels made in Tiled. The music and sound effects are made in code
by the browser (Web Audio) for now; the design doc has the plan for each sound.

## How it gets published

Every change that lands on the `main` branch is built and published to GitHub Pages automatically
by `.github/workflows/deploy.yml`. Check progress on the repository's **Actions** tab.

Code lives here on GitHub. Design documents and art work-in-progress live in the Google Drive folder "Axolotl Game".
The game collects no data and has no analytics.
`public/teachers.html` is a plain page for teachers and parents with the facts and the privacy promise.
