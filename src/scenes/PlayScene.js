// PlayScene.js: a first test scene.
// Move the mouse (or drag a finger) and the axolotl swims after it.
// Click or tap to make it chomp. Food pellets near its mouth get eaten.
//
// Everything here is drawn with simple shapes, so no art files are needed yet.
// Later, swap the shapes for real sprites from public/assets/sprites.

import Phaser from 'phaser';

const WIDTH = 1280;
const HEIGHT = 720;

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('PlayScene');
  }

  // preload() is where real art and sounds will be loaded later, for example:
  //   this.load.image('axolotl', 'assets/sprites/axolotl.png');
  //   this.load.tilemapTiledJSON('level1', 'assets/maps/level1.json');
  preload() {}

  create() {
    this.drawWater();
    this.makePlaceholderTextures();

    // The axolotl starts in the middle of the screen.
    this.axolotl = this.add.image(WIDTH / 2, HEIGHT / 2, 'axolotl');
    this.target = new Phaser.Math.Vector2(WIDTH / 2, HEIGHT / 2);

    // Food pellets that slowly sink.
    this.foods = [];
    this.time.addEvent({ delay: 1200, loop: true, callback: () => this.dropFood() });

    // Score text in the corner.
    this.eaten = 0;
    this.scoreText = this.add.text(20, 16, 'Snacks: 0', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '32px',
      color: '#ffffff',
    });

    this.add.text(WIDTH / 2, HEIGHT - 30, 'Move to swim. Click or tap to eat.', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '24px',
      color: '#d8f3ff',
    }).setOrigin(0.5);

    // Pointer = mouse on a PC, finger on a phone.
    this.input.on('pointermove', (pointer) => this.target.set(pointer.x, pointer.y));
    this.input.on('pointerdown', (pointer) => {
      this.target.set(pointer.x, pointer.y);
      this.chomp();
    });
  }

  // update() runs about 60 times a second.
  update(time, delta) {
    // Swim a little of the way toward the target each frame, so it glides.
    const ax = this.axolotl;
    const dx = this.target.x - ax.x;
    const dy = this.target.y - ax.y;
    const ease = 1 - Math.pow(0.02, delta / 1000); // smooth, same speed on any device
    ax.x += dx * ease;
    ax.y += dy * ease;

    // Face left or right depending on which way it is swimming.
    if (Math.abs(dx) > 2) {
      ax.setFlipX(dx < 0);
    }

    // A gentle wiggle so it looks alive.
    ax.angle = Math.sin(time / 300) * 4;

    // Sink the food, and remove any that fall off the bottom.
    for (const food of this.foods) {
      food.y += 0.04 * delta;
      food.x += Math.sin((time + food.wobble) / 400) * 0.3;
    }
    this.foods = this.foods.filter((food) => {
      if (food.y > HEIGHT + 20) {
        food.destroy();
        return false;
      }
      return true;
    });
  }

  dropFood() {
    const x = Phaser.Math.Between(60, WIDTH - 60);
    const food = this.add.image(x, -20, 'food');
    food.wobble = Phaser.Math.Between(0, 1000);
    this.foods.push(food);
  }

  chomp() {
    // A quick squash-and-stretch so you can see the bite.
    this.tweens.add({
      targets: this.axolotl,
      scaleX: 1.15,
      scaleY: 0.85,
      duration: 90,
      yoyo: true,
    });

    // The mouth is at the front of the head (which side depends on facing).
    const facingLeft = this.axolotl.flipX;
    const mouthX = this.axolotl.x + (facingLeft ? -70 : 70);
    const mouthY = this.axolotl.y;

    this.foods = this.foods.filter((food) => {
      const close = Phaser.Math.Distance.Between(mouthX, mouthY, food.x, food.y) < 60;
      if (close) {
        food.destroy();
        this.eaten += 1;
        this.scoreText.setText(`Snacks: ${this.eaten}`);
      }
      return !close;
    });
  }

  drawWater() {
    // A darker band at the bottom for the tank floor, and a few bubbles.
    const g = this.add.graphics();
    g.fillStyle(0x15586e, 1);
    g.fillRect(0, HEIGHT - 90, WIDTH, 90);
    g.fillStyle(0xc9b38a, 1);
    g.fillRect(0, HEIGHT - 40, WIDTH, 40); // sand

    for (let i = 0; i < 12; i++) {
      const bubble = this.add.circle(
        Phaser.Math.Between(0, WIDTH),
        Phaser.Math.Between(HEIGHT, HEIGHT + 400),
        Phaser.Math.Between(4, 10),
        0xffffff,
        0.35
      );
      this.tweens.add({
        targets: bubble,
        y: -20,
        duration: Phaser.Math.Between(6000, 11000),
        repeat: -1,
        delay: Phaser.Math.Between(0, 5000),
      });
    }
  }

  makePlaceholderTextures() {
    // Draw a cartoon axolotl with shapes and save it as a texture called 'axolotl'.
    // It faces right. The texture is 200 x 120 pixels.
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    const pink = 0xf6a6c1;
    const darkPink = 0xe07aa0;

    // Tail
    g.fillStyle(darkPink, 1);
    g.fillTriangle(10, 60, 70, 40, 70, 80);
    // Body
    g.fillStyle(pink, 1);
    g.fillEllipse(95, 62, 110, 50);
    // Legs
    g.fillEllipse(80, 88, 16, 22);
    g.fillEllipse(120, 88, 16, 22);
    // Gills (three on top, three on the bottom)
    g.fillStyle(darkPink, 1);
    g.fillEllipse(140, 22, 14, 34);
    g.fillEllipse(128, 26, 12, 30);
    g.fillEllipse(152, 24, 12, 30);
    g.fillEllipse(140, 100, 14, 30);
    // Head
    g.fillStyle(pink, 1);
    g.fillCircle(150, 60, 34);
    // Eyes
    g.fillStyle(0x222222, 1);
    g.fillCircle(162, 50, 5);
    // Smile
    g.lineStyle(3, 0x9b4a6a, 1);
    g.beginPath();
    g.arc(166, 66, 10, 0.2, 1.4);
    g.strokePath();
    g.generateTexture('axolotl', 200, 120);
    g.destroy();

    // A small round food pellet called 'food'.
    const f = this.make.graphics({ x: 0, y: 0 }, false);
    f.fillStyle(0x8a5a2b, 1);
    f.fillCircle(10, 10, 9);
    f.fillStyle(0xb07a45, 1);
    f.fillCircle(7, 7, 3);
    f.generateTexture('food', 20, 20);
    f.destroy();
  }
}
