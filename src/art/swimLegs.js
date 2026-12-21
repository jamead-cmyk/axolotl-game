// swimLegs.js: four webbed legs that swim with a breaststroke, for the turtles
// (design doc, section 9, "Snapping turtles").
//
// Each leg is a swap-in drawing that hangs straight down from its hip (the
// middle of its top edge) with a fan-shaped webbed foot at the bottom. The game
// swings each leg around its hip:
//   - power stroke: all four legs sweep from forward to back together, feet
//     spread wide (webbing open), and the turtle surges forward a little;
//   - glide: legs held back along the body, streamlined;
//   - recovery: legs fold (feet narrow, webbing closed) and swing forward again.
// The back legs follow the front ones a moment later, like a frog-kick after the
// arm pull. The far-side legs are the same drawings, drawn behind the body and
// a little darker. Strokes come faster the faster the turtle swims.

import Phaser from 'phaser';
import { drawingKey } from './drawings.js';
import { SWIM } from '../config.js';

const POWER = 0.35;  // share of each stroke spent pushing back
const GLIDE = 0.55;  // ...then gliding with the legs back, until here; then recovery
const FORWARD = -0.95; // leg angle at the start of the push (radians; foot forward)
const BACK = 1.15;     // leg angle at the end of the push (foot back)
const STREAM = 1.35;   // leg angle while gliding (tucked back along the body)
const LEG_TOP = 0.12;  // the hip is this far down the leg drawing

// The pose for a point in the stroke (phase 0 to 1).
export function breaststroke(phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < POWER) {
    const k = Phaser.Math.Easing.Quadratic.Out(p / POWER);
    return { rot: Phaser.Math.Linear(FORWARD, BACK, k), spread: 1.15, tuck: 1, surge: k };
  }
  if (p < GLIDE) {
    const k = (p - POWER) / (GLIDE - POWER);
    return {
      rot: Phaser.Math.Linear(BACK, STREAM, k),
      spread: Phaser.Math.Linear(1.15, 0.75, k),
      tuck: Phaser.Math.Linear(1, 0.8, k),
      surge: 1 - 0.3 * k,
    };
  }
  const k = Phaser.Math.Easing.Sine.InOut((p - GLIDE) / (1 - GLIDE));
  return {
    rot: Phaser.Math.Linear(STREAM, FORWARD, k),
    spread: k < 0.8 ? 0.7 : Phaser.Math.Linear(0.7, 1.15, (k - 0.8) / 0.2),
    tuck: k < 0.7 ? 0.8 : Phaser.Math.Linear(0.8, 1, (k - 0.7) / 0.3),
    surge: 0.7 * (1 - k),
  };
}

// How many strokes a second at a swimming speed (pixels a second).
export function strokeRate(speed) {
  return Phaser.Math.Clamp(SWIM.restRate + speed / SWIM.speedPerStroke, SWIM.restRate, SWIM.maxRate);
}

export default class SwimLegs {
  // spec: { front: { name, hip: {x, y}, box: {w, h} }, back: { ... } }, hips and
  // boxes in the body drawing's own pixels, from its top left; bodyBox: {w, h};
  // unit: how many screen pixels one drawing pixel is.
  constructor(scene, spec, bodyBox, unit) {
    this.unit = unit;
    this.phase = Math.random();
    this.legs = [];
    const make = (part, lag, far) => {
      const key = drawingKey(scene, part.name);
      const img = scene.add.image(0, 0, key).setOrigin(0.5, LEG_TOP);
      const tex = scene.textures.get(key).getSourceImage();
      const fit = Math.min((part.box.w * unit) / Math.max(tex.width, 1), (part.box.h * unit) / Math.max(tex.height, 1));
      if (far) img.setTint(SWIM.farTint);
      const leg = {
        img, fit, lag, far, key,
        hipX: (part.hip.x - bodyBox.w / 2) * unit + (far ? SWIM.farShift.x * unit : 0),
        hipY: (part.hip.y - bodyBox.h / 2) * unit + (far ? SWIM.farShift.y * unit : 0),
      };
      this.legs.push(leg);
      return img;
    };
    // Far side first (behind the body), then the near side (in front of it).
    this.far = [make(spec.back, SWIM.backLag, true), make(spec.front, 0, true)];
    this.near = [make(spec.back, SWIM.backLag, false), make(spec.front, 0, false)];
    this.surge = 0;
    this.layout(0);
  }

  // Move the stroke on. speed: how fast it's swimming; rate: strokes a second
  // to use instead (0 holds the pose still).
  advance(dt, speed, rate) {
    // (slowdown: the ?show=turtles preview plays strokes slower, to watch them.)
    this.phase += dt * (rate ?? strokeRate(speed)) / (this.slowdown || 1);
    this.surge = breaststroke(this.phase).surge;
  }

  // How far forward the body surges now, in screen pixels.
  surgePx() {
    return this.surge * SWIM.surge * this.unit;
  }

  // Put the legs in place. shiftX: how far the body has moved forward (lean and surge).
  layout(shiftX) {
    for (const leg of this.legs) {
      const pose = breaststroke(this.phase - leg.lag);
      leg.img.setPosition(leg.hipX + shiftX, leg.hipY);
      leg.img.rotation = pose.rot;
      leg.img.setScale(leg.fit * pose.spread, leg.fit * pose.tuck);
    }
  }
}
