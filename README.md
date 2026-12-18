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
- **Eat:** swim near food and the axolotl gulps it in with a big slurp. Red bloodworms and pink-brown earthworms are good. Stinging hydra on the sand and the odd blue bottle cap drifting down are bad and cost a little energy. Gray pebbles on the sand are only swallowed by accident, when the axolotl gulps a food right next to them. Further along, red cherry shrimp are good and light gray spiny shrimp are bad; both shoot backward if you swim at their faces, so sneak up on a cherry shrimp from behind.
- **Tap dash:** a quick tap dashes toward that spot.
- **Bottom and jumping:** on the sand it walks. Guide it above the waterline to jump, as high as its energy allows.
- **The dock (land):** at the far left, climb onto the floating dock for two earthworms and a shiny marble. Walking there slowly uses energy; at zero it flops back into the water.
- **Turtles:** two baby snapping turtles paddle about. When one notices you it shakes, makes yellow ripple rings and an "uh-oh" sound, then swims over slowly. Swim away, or hide inside a flower pot. If it gets almost touching, the axolotl startles and dashes off on its own, losing a little energy, and the turtle backs off for a few seconds.
- **Finale:** fill the energy bar past the flag (it turns gold). Then press on the axolotl, pull back and let go like a slingshot to smash the sticks plugging the big pot at the far right, and swim into the glow.

Progress (growth, shiny finds, best time, your axolotl's look) saves in the browser by itself.

## Changing the numbers

Every speed, cost and size you might want to tweak while play-testing is in `src/config.js`,
with a note next to each one. For example, `ENERGY.finaleNeeded` is how full the bar must be
for the finale, `ENERGY.scare` is what a turtle scare costs, and `THREAT.chaseSpeed` is how fast
the turtles swim. Food and turtle positions are in `src/levels/level1.js`.

## The level 1 painting

The aquarium painting is `public/assets/backgrounds/Level01_Aquarium_BG_v01.jpg` (a 1920 x 1080
copy; the full-size original is in Drive under 02_Art/Concept). The level shows it three times side by side,
normal, flipped, normal, so it scrolls about four screens wide. How it maps to the game:

- **Sand:** the walkable ground. The axolotl walks along the sand and up over the stone piles.
- **Flower pots:** hiding spots. Inside a pot's mouth the turtles can't see the axolotl.
- **The big pot in the last copy:** the finish. A pile of sticks (drawn by the game) plugs it until the finale.
- **Plants and the painted bubbles:** decoration only.
- **Top edge:** the waterline. The room wall above the tank and the floating dock are drawn by the game.

To use a new painting, save it with the same name (1920 x 1080, JPG, ideally under 500 KB).
If the sand, stones or pots move, update the `GROUND` and `POTS` lists at the top of `src/levels/level1.js`,
which are written in the painting's own pixels.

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
                        Learn to play), Play (level 1, and its Learn to play mode), Pause, Complete
  objects/              the axolotl, the foods and the turtle
  levels/level1.js      where things go in level 1
  ui/                   the energy bar, Learn to play, screen-size helpers, the full-screen,
                        music and sound buttons
  systems/              saving, music and sound effects (made in code), little visual effects
  art/                  picture names and the stand-in drawings
public/assets/          art, maps and sounds the game loads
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

Free play, the food book, bonus stars, a save code, real animations, recorded
sounds, and levels made in Tiled. The music and sound effects are made in code
by the browser (Web Audio) for now; the design doc has the plan for each sound.

## How it gets published

Every change that lands on the `main` branch is built and published to GitHub Pages automatically
by `.github/workflows/deploy.yml`. Check progress on the repository's **Actions** tab.

Code lives here on GitHub. Design documents and art work-in-progress live in the Google Drive folder "Axolotl Game".
The game collects no data and has no analytics.
