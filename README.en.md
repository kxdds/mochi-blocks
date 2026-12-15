# Mochi Blocks · 团子方块

**[Play in your browser](https://kxdds.github.io/mochi-blocks/)** · [Download the offline HTML](https://github.com/kxdds/mochi-blocks/releases/latest/download/mochi-blocks.html) · [50-second gameplay video](https://github.com/kxdds/mochi-blocks/releases/latest/download/mochi-blocks-demo.mp4) · [中文](README.md)

Leave a column open for a four-line clear, or summon a little whale to eat the top three layers of your stack. Mochi Blocks is a single-player falling-block puzzle game with a Chinese interface, six themes and two modes. The offline file includes all artwork, sound effects and music.

[![Mochi Blocks in the strawberry meadow, with the score, hold slot and next three pieces visible](docs/media/home.webp)](https://kxdds.github.io/mochi-blocks/)

## How to play

Choose a mode at the top, then press **开始游戏** to start.

- **经典模式 · Classic** uses a 10 × 20 board. Clear full rows, hold a piece for later and plan ahead with three previews on wide screens or two on narrow screens. Every ten cleared rows increase the speed until level 20.
- **现代模式 · Modern** adds stars, chain reactions and six spells. Clear a row containing a star to remove every block of that color. After three stars, the next five pieces break into individual blocks that settle into gaps. Once the meter fills, press **F** to choose one of three spells.

Use the arrow keys to move, rotate and soft drop. Press **Z** to turn counterclockwise, **Space** to hard drop, **C** to hold, **P** to pause and **M** to mute. On touchscreens, tap to rotate, drag sideways to move, swipe up to hold and swipe down quickly to hard drop.

Tap **切换皮肤** to open the theme picker. On wide screens, you can also choose any of the six portraits to switch themes mid-game. The browser stores each mode's progress and high score locally. The online and offline versions have separate saves.

| Strawberry meadow | 3D candy | Pixel night |
| :---: | :---: | :---: |
| ![Clearing four rows](docs/media/meadow.webp) | ![Rounded candy blocks](docs/media/cream.webp) | ![Pixel castle](docs/media/pixel.webp) |
| **Crystal bay** | **Knitted forest** | **Ink garden** |
| ![Whale spell](docs/media/ocean.webp) | ![Cherry spell](docs/media/wool.webp) | ![Meteor shower](docs/media/ink.webp) |

## Build and test

Open [团子方块.html](团子方块.html) directly in a browser. Rebuilding the file and running the simulation tests take only Node.js. CI uses Node.js 22.

```sh
git clone https://github.com/kxdds/mochi-blocks.git
cd mochi-blocks
node 开发/build.cjs
node --test 开发/tests/*.test.js
node 开发/tests/long-games.cjs
```

The [rules](开发/src/core.js) run in Node.js and the browser. The [renderer](开发/src/render.js) and [tile artwork](开发/src/tiles.js) use Canvas. [Web Audio](开发/src/sound.js) synthesizes the music and effects. The [development guide](开发/README.md) covers browser tests and recording the gameplay video.

## Credits and license

[MIT](LICENSE). The six backgrounds and character atlas were generated with an image tool. The [prompts](开发/assets/prompts.json) are included. The embedded [GenSen Rounded](https://github.com/ButTaiwan/gensen-font) font subset is distributed under the [SIL Open Font License 1.1](开发/assets/GenSen-OFL.txt).
