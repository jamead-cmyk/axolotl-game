// turtleLook.js: how a baby snapping turtle is drawn, from four swap-in drawings.
//
// The turtle is put together from parts, so its neck can shoot out when it
// strikes and its webbed legs can swim with a breaststroke (design doc,
// section 9, "Snapping turtles"):
//   Threat_SnappingTurtle_Body     shell and tail, no head or legs (200 x 120 box)
//   Threat_SnappingTurtle_FrontLeg a front leg hanging down, webbed foot at the bottom (56 x 64)
//   Threat_SnappingTurtle_BackLeg  a back leg, the same way (60 x 60)
//   Threat_SnappingTurtle_Neck     a wrinkly piece of neck, stretched as long as needed (64 x 28)
//   Threat_SnappingTurtle_Head     the head, jaws shut (84 x 60)
//   Threat_SnappingTurtle_HeadOpen the head, jaws wide open (84 x 60)
// All four are in public/assets/drawings/ (see DRAWINGS.md). They face right;
// the game turns the whole turtle around when it swims left.
//
// Where the parts join, in the drawings' own boxes:
//   - the neck comes out of the body at NECK_AT (the front of the shell);
//   - the neck's left end goes into the shell, its right end into the head;
//   - the back of the head (HEAD_BACK, as a share of its box) sits on the neck's end;
//   - the beak tip is at HEAD_TIP across the head's box;
//   - the legs hang from FRONT_HIP and BACK_HIP (the middle of each leg's top edge).

import { drawingKey, drawingSize } from './drawings.js';
import SwimLegs from './swimLegs.js';
import { SWIM } from '../config.js';

export const TURTLE_PARTS = {
  body: 'Threat_SnappingTurtle_Body',
  neck: 'Threat_SnappingTurtle_Neck',
  head: 'Threat_SnappingTurtle_Head',
  headOpen: 'Threat_SnappingTurtle_HeadOpen',
  frontLeg: 'Threat_SnappingTurtle_FrontLeg',
  backLeg: 'Threat_SnappingTurtle_BackLeg',
};

const FRONT_HIP = { x: 128, y: 86 };      // in the body's box
const BACK_HIP = { x: 68, y: 86 };

const BODY_BOX = { w: 200, h: 120 };
const NECK_AT = { x: 156, y: 66 };       // where the neck leaves the shell, in the body's box
const NECK_THICK = 0.9;                  // the neck's thickness, as a share of its box height
const HEAD_SIZE = 0.9;                   // the head is drawn this share of its box
const HEAD_BACK = { x: 0.14, y: 0.55 };  // the back of the head (where the neck joins)
const HEAD_TIP = 0.97;                   // the beak tip, across the head's box

function fit(scene, img, name, w, h) {
  const tex = scene.textures.get(drawingKey(scene, name)).getSourceImage();
  return Math.min(w / Math.max(tex.width, 1), h / Math.max(tex.height, 1));
}

export default class TurtleLook {
  // scale: how big compared with the drawings' boxes (0.8 in the level).
  constructor(scene, x, y, scale = 0.8, depth = 18) {
    this.scene = scene;
    this.scale = scale;
    this.facing = 1;
    this.neckLen = 0;    // how far the neck sticks out, in pixels on screen
    this.angle = 0;      // where the neck points, in radians (0 = straight ahead, + = down)
    this.open = false;   // jaws open?

    const box = (name) => drawingSize(name);
    this.neck = scene.add.image(0, 0, drawingKey(scene, TURTLE_PARTS.neck)).setOrigin(0, 0.5);
    this.body = scene.add.image(0, 0, drawingKey(scene, TURTLE_PARTS.body));
    this.head = scene.add.image(0, 0, drawingKey(scene, TURTLE_PARTS.head)).setOrigin(HEAD_BACK.x, HEAD_BACK.y);
    this.legs = new SwimLegs(scene, {
      front: { name: TURTLE_PARTS.frontLeg, hip: FRONT_HIP, box: { w: 56, h: 64 } },
      back: { name: TURTLE_PARTS.backLeg, hip: BACK_HIP, box: { w: 60, h: 60 } },
    }, BODY_BOX, scale);
    this.container = scene.add.container(x, y,
      [...this.legs.far, this.neck, this.body, ...this.legs.near, this.head]).setDepth(depth);

    // Sizes on screen.
    this.bodyScale = fit(scene, this.body, TURTLE_PARTS.body, BODY_BOX.w * scale, BODY_BOX.h * scale);
    this.body.setScale(this.bodyScale);
    const nb = box(TURTLE_PARTS.neck);
    const neckTex = scene.textures.get(drawingKey(scene, TURTLE_PARTS.neck)).getSourceImage();
    this.neckTexW = Math.max(neckTex.width, 1);
    this.neckScaleY = (nb.height * scale * NECK_THICK) / Math.max(neckTex.height, 1);
    const hb = box(TURTLE_PARTS.head);
    this.headScale = fit(scene, this.head, TURTLE_PARTS.head, hb.width * scale * HEAD_SIZE, hb.height * scale * HEAD_SIZE);
    this.head.setScale(this.headScale);
    this.headOpenScale = fit(scene, this.head, TURTLE_PARTS.headOpen, hb.width * scale * HEAD_SIZE, hb.height * scale * HEAD_SIZE);
    // From the back of the head to the beak tip, on screen.
    this.headLen = hb.width * scale * HEAD_SIZE * (HEAD_TIP - HEAD_BACK.x);
    this.attach = {
      x: (NECK_AT.x - BODY_BOX.w / 2) * scale,
      y: (NECK_AT.y - BODY_BOX.h / 2) * scale,
    };
    this.lean = 0;       // the whole turtle leans back (-) or lunges forward (+) a little, in pixels
    this.layout();
  }

  // Swim a stroke on: speed is how fast it's moving; rate (strokes a second)
  // overrides it, and 0 holds the legs still (as when it strikes).
  swim(dt, speed, rate) {
    this.legs.advance(dt, speed, rate);
  }

  get x() { return this.container.x; }
  get y() { return this.container.y; }

  setPosition(x, y) {
    this.container.setPosition(x, y);
    return this;
  }

  setFacing(dir) {
    this.facing = dir < 0 ? -1 : 1;
    this.container.scaleX = this.facing;
    return this;
  }

  setAlpha(a) {
    this.container.setAlpha(a);
    return this;
  }

  setVisible(v) {
    this.container.setVisible(v);
    return this;
  }

  // Darker or lighter: 1 is its own colors, 0.6 is 60% as bright. Every part
  // gets the same shade (the far-side legs stay a step darker, as always).
  // Used when the axolotl's slingshot hits it (design doc, section 9).
  setShade(k) {
    const mul = (color) => {
      const r = Math.round(((color >> 16) & 255) * k);
      const g = Math.round(((color >> 8) & 255) * k);
      const b = Math.round((color & 255) * k);
      return (r << 16) | (g << 8) | b;
    };
    for (const part of [this.neck, this.body, this.head]) part.setTint(mul(0xffffff));
    for (const leg of this.legs.legs) leg.img.setTint(mul(leg.far ? SWIM.farTint : 0xffffff));
    this.shade = k;
    return this;
  }

  destroy() {
    this.container.destroy();
  }

  // The body's own wobble: a tilt (radians) and a puff (1 = normal size).
  setBodyPose(tilt, puffX = 1, puffY = 1) {
    this.body.rotation = tilt;
    this.body.setScale(this.bodyScale * puffX, this.bodyScale * puffY);
    return this;
  }

  // Where the neck leaves the shell, and where the beak tip is now, in the level.
  attachWorld() {
    return { x: this.x + this.facing * (this.attach.x + this.shift()), y: this.y + this.attach.y };
  }

  mouthWorld() {
    const reach = this.neckLen + this.headLen;
    const a = this.attachWorld();
    return { x: a.x + this.facing * Math.cos(this.angle) * reach, y: a.y + Math.sin(this.angle) * reach };
  }

  // How far forward the body sits now: the strike's lean plus the stroke's surge.
  shift() {
    return this.lean + this.legs.surgePx();
  }

  // Puts the neck and head where neckLen, angle and open say, and the legs where the stroke is.
  layout() {
    const shift = this.shift();
    this.legs.layout(shift);
    const ax = this.attach.x + shift;
    const ay = this.attach.y;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    // A little of the neck always stays inside the shell, so there's never a gap.
    const inside = 10 * this.scale;
    const len = this.neckLen + inside;
    this.neck.setPosition(ax - cos * inside, ay - sin * inside);
    this.neck.rotation = this.angle;
    this.neck.setScale(len / this.neckTexW, this.neckScaleY);
    this.body.x = shift;
    this.head.setPosition(ax + cos * this.neckLen, ay + sin * this.neckLen);
    this.head.rotation = this.angle;
    const key = drawingKey(this.scene, this.open ? TURTLE_PARTS.headOpen : TURTLE_PARTS.head);
    if (this.head.texture.key !== key) this.head.setTexture(key);
    this.head.setScale(this.open ? this.headOpenScale : this.headScale);
  }
}
