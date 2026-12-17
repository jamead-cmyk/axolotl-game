// Foods.js: good foods, bad foods and things to find on land.
//
// Good and bad foods look different in color, shape AND movement,
// so colorblind kids can tell them apart:
//   bloodworm (good)  thin red wiggly line, drifts in little loops
//   earthworm (good)  long, chunky, pink-brown; sinks slowly and wriggles on the
//                     sand (in the water) or creeps about (on the dock)
//   shrimp    (good)  pale, curled, darts in short bursts (not in level 1)
//   slime     (bad)   lumpy yellow-green blob, wobbles in place, never swims
//   seedPod   (bad)   dark spiky star, spins slowly as it sinks
//   cricket   (good)  a bug that hops about on land (not in level 1)
//   shiny             a shiny marble on land (found once)

import Phaser from 'phaser';
import { ART } from '../art/artList.js';
import { LEVEL, EAT } from '../config.js';

const TYPES = {
  bloodworm: { key: ART.bloodworm, good: true, scale: 0.9 },
  earthworm: { key: ART.earthworm, good: true, scale: 0.9 },
  shrimp: { key: ART.shrimp, good: true, scale: 0.9 },
  cricket: { key: ART.cricket, good: true, scale: 0.9, land: true },
  shiny: { key: ART.shiny, good: true, scale: 0.8, land: true, once: true },
  slime: { key: ART.slime, good: false, scale: 1 },
  seedPod: { key: ART.seedPod, good: false, scale: 0.9 },
};

export default class Foods {
  constructor(scene, layout) {
    this.scene = scene;
    this.items = [];
    for (const spot of layout) {
      this.add(spot.type, spot.x, spot.y);
    }
  }

  add(type, x, y) {
    const info = TYPES[type];
    const sprite = this.scene.add.image(x, y, info.key).setScale(info.scale).setDepth(15);
    const item = {
      type,
      info,
      sprite,
      home: new Phaser.Math.Vector2(x, y),
      pos: new Phaser.Math.Vector2(x, y),   // where its own movement puts it
      pull: new Phaser.Math.Vector2(0, 0),  // extra nudge from suction
      alive: true,
      respawnIn: 0,
      phase: Math.random() * 10,
      dartTimer: Math.random() * 2,
      dartVel: new Phaser.Math.Vector2(0, 0),
    };
    this.items.push(item);
    return item;
  }

  // Remove a food for a while (it was eaten), then bring it back at home.
  eat(item, seconds) {
    item.alive = false;
    item.sprite.setVisible(false);
    item.pull.set(0, 0);
    item.respawnIn = item.info.once ? Infinity : seconds;
  }

  goodRespawnTime() {
    return Phaser.Math.FloatBetween(EAT.goodRespawnMin, EAT.goodRespawnMax);
  }

  update(dt, time, axolotl) {
    const mouth = axolotl.mouth();
    let sucking = false;
    // Suction and eating reach a bit further as the axolotl grows.
    const sizeBoost = axolotl.baseScale / 0.5;
    const suctionR = EAT.suctionRadius * sizeBoost;
    const mouthR = EAT.mouthRadius * sizeBoost;
    const canEat = axolotl.mode !== 'charge' && axolotl.mode !== 'flop';

    for (const item of this.items) {
      if (!item.alive) {
        item.respawnIn -= dt;
        if (item.respawnIn <= 0) this.respawn(item);
        continue;
      }

      this.moveItem(item, dt, time);

      // Suction: near misses on GOOD foods get pulled into the mouth.
      const fx = item.pos.x + item.pull.x;
      const fy = item.pos.y + item.pull.y;
      const dist = Phaser.Math.Distance.Between(mouth.x, mouth.y, fx, fy);
      if (item.info.good && canEat && dist < suctionR) {
        const pullDir = new Phaser.Math.Vector2(mouth.x - fx, mouth.y - fy).normalize();
        item.pull.x += pullDir.x * EAT.suctionPull * dt;
        item.pull.y += pullDir.y * EAT.suctionPull * dt;
        sucking = true;
      } else {
        item.pull.scale(Math.exp(-3 * dt)); // drift back home
      }

      item.sprite.setPosition(item.pos.x + item.pull.x, item.pos.y + item.pull.y);

      // Eaten on contact with the mouth.
      if (canEat && dist < mouthR) {
        if (item.info.good) this.scene.onGoodFood(item);
        else this.scene.onBadFood(item);
      }
    }
    return sucking;
  }

  moveItem(item, dt, time) {
    const t = time / 1000 + item.phase;
    const s = item.sprite;
    const base = item.info.scale;
    switch (item.type) {
      case 'bloodworm':
        // Drifts in a lazy loop around home and wiggles.
        item.pos.set(item.home.x + Math.sin(t * 0.6) * 30, item.home.y + Math.sin(t * 0.9) * 14);
        s.rotation = Math.sin(t * 6) * 0.35;
        s.setScale(base * (1 + Math.sin(t * 8) * 0.08), base);
        break;
      case 'earthworm':
        if (item.home.y < LEVEL.waterY) {
          // On the dock: creeps slowly back and forth.
          item.pos.set(item.home.x + Math.sin(t * 0.4) * 24, item.home.y);
          s.setFlipX(Math.cos(t * 0.4) < 0);
        } else {
          // In the water: sinks slowly, then rests on the sand.
          const rest = this.scene.floorAt(item.pos.x) - 12;
          if (item.pos.y < rest) {
            item.pos.y = Math.min(rest, item.pos.y + 14 * dt);
            item.pos.x = item.home.x + Math.sin(t * 0.7) * 10;
          }
        }
        // A slow, stretchy wriggle.
        s.rotation = Math.sin(t * 2.2) * 0.25;
        s.setScale(base * (1 + Math.sin(t * 3) * 0.12), base * (1 - Math.sin(t * 3) * 0.06));
        break;
      case 'shrimp':
        // Rests, then darts in a short burst to a nearby spot.
        item.dartTimer -= dt;
        if (item.dartTimer <= 0) {
          item.dartTimer = Phaser.Math.FloatBetween(1.2, 2.4);
          const tx = item.home.x + Phaser.Math.Between(-90, 90);
          const ty = Phaser.Math.Clamp(item.home.y + Phaser.Math.Between(-60, 60), LEVEL.waterY + 40, this.scene.floorAt(tx) - 30);
          item.dartVel.set((tx - item.pos.x) * 3, (ty - item.pos.y) * 3);
          s.setFlipX(tx > item.pos.x);
        }
        item.pos.x += item.dartVel.x * dt;
        item.pos.y += item.dartVel.y * dt;
        item.dartVel.scale(Math.exp(-4 * dt));
        break;
      case 'slime':
        // Wobbles in place like jelly. It never swims.
        item.pos.copy(item.home);
        s.setScale(base * (1 + Math.sin(t * 5) * 0.12), base * (1 - Math.sin(t * 5) * 0.12));
        break;
      case 'seedPod':
        // Spins slowly as it sinks, then fades on the floor and starts again at the top.
        item.pos.y += 32 * dt;
        item.pos.x = item.home.x + Math.sin(t * 1.3) * 12;
        s.rotation += 1.2 * dt;
        if (item.pos.y > this.scene.floorAt(item.pos.x) - 18) {
          this.eat(item, 3);
        }
        break;
      case 'cricket':
        // Hops along the land bank now and then.
        item.dartTimer -= dt;
        if (item.dartTimer <= 0) {
          item.dartTimer = Phaser.Math.FloatBetween(1.5, 3);
          const tx = Phaser.Math.Clamp(item.pos.x + Phaser.Math.Between(-80, 80), 40, LEVEL.bankEndX - 40);
          s.setFlipX(tx > item.pos.x);
          this.scene.tweens.add({ targets: item.pos, x: tx, duration: 400 });
          this.scene.tweens.add({ targets: item.pos, y: item.home.y - 40, duration: 200, yoyo: true, ease: 'Sine.easeOut' });
        }
        break;
      case 'shiny':
        item.pos.copy(item.home);
        s.rotation = Math.sin(t * 2) * 0.15;
        break;
    }
  }

  respawn(item) {
    item.alive = true;
    item.pull.set(0, 0);
    item.pos.copy(item.home);
    if (item.type === 'seedPod') item.pos.y = LEVEL.waterY + 30;
    item.sprite.setPosition(item.pos.x, item.pos.y).setVisible(true);
    this.scene.effects.foodPop(item.pos.x, item.pos.y);
  }
}
