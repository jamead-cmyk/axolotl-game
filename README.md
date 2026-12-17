# axolotl-game
A chill axolotl game I am creating with my daughter.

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

## Where things go

```
index.html              the web page that holds the game
src/
  main.js               game settings and the list of scenes
  scenes/               one file per screen (title, play, level, ...)
    PlayScene.js        the current test scene
public/assets/          art, maps and sounds the game loads
  sprites/              characters, food, UI pictures
  tilesets/             tile pictures used by Tiled maps
  maps/                 Tiled levels
  audio/                music and sound effects
.github/workflows/      the robot that publishes the site
```

Naming and file types:

- **Tiled maps:** save the editable `.tmx` and also export a `.json` (File > Export As > JSON) to `public/assets/maps`. The game loads the `.json`.
- **Sprite sheets:** pack frames into one `.png` plus its `.json` atlas, and put both in `public/assets/sprites`.
- **Tilesets:** the tile `.png` goes in `public/assets/tilesets`. In Tiled, embed the tileset in the map before exporting.
- Use lowercase names with dashes, like `axolotl-swim.png` or `level-01.json`.

In code, load files by their path inside `public`, for example:

```js
this.load.image('axolotl', 'assets/sprites/axolotl.png');
this.load.tilemapTiledJSON('level-01', 'assets/maps/level-01.json');
```

## How it gets published

Every change that lands on the `main` branch is built and published to GitHub Pages automatically
by `.github/workflows/deploy.yml`. Check progress on the repository's **Actions** tab.

Code lives here on GitHub. Design documents and art work-in-progress live in the Google Drive folder "Axolotl Game".
The game collects no data and has no analytics.
