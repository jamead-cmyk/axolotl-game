// shapes.js: reads the vector drawings in this folder (front.svg, side.svg,
// tails.svg) into plain lists of points, so the game can draw, bend and turn
// them. Every shape in those files is a <path> with an id and a data-paint
// role (which color it takes from the chosen look). The paths use only
// M (move), C (curve), L (line) and Z (close), in absolute numbers, so they are
// easy to read here and still open in any drawing program.

// One path's "d" text -> a list of pieces: { x, y, segs: [[c1x, c1y, c2x, c2y, x, y], ...], closed }.
// An L becomes a straight curve, so everything is curves.
export function parseD(d) {
  const tokens = d.match(/[MCLZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  const pieces = [];
  let cur = null;
  let i = 0;
  let cmd = null;
  const num = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    const t = tokens[i];
    if (/^[MCLZ]$/i.test(t)) { cmd = t.toUpperCase(); i++; if (cmd !== 'Z') continue; }
    if (cmd === 'M') {
      cur = { x: num(), y: num(), segs: [], closed: false };
      pieces.push(cur);
      cmd = 'L';
    } else if (cmd === 'C') {
      cur.segs.push([num(), num(), num(), num(), num(), num()]);
    } else if (cmd === 'L') {
      const x = num(); const y = num();
      const s = cur.segs.length ? cur.segs[cur.segs.length - 1] : null;
      const px = s ? s[4] : cur.x; const py = s ? s[5] : cur.y;
      cur.segs.push([px + (x - px) / 3, py + (y - py) / 3, px + (x - px) * 2 / 3, py + (y - py) * 2 / 3, x, y]);
    } else if (cmd === 'Z') {
      if (cur) cur.closed = true;
      cmd = null;
    } else {
      i++;
    }
  }
  return pieces;
}

// The whole file -> { id: { id, paint, clip, width, pieces } } in file order.
export function parseShapes(svgText) {
  const shapes = {};
  const re = /<path\b([^>]*)\/?>/g;
  let m;
  while ((m = re.exec(svgText))) {
    const attrs = {};
    m[1].replace(/([\w-]+)="([^"]*)"/g, (_, k, v) => { attrs[k] = v; return ''; });
    if (!attrs.id || !attrs.d) continue;
    shapes[attrs.id] = {
      id: attrs.id,
      paint: attrs['data-paint'] || 'body',
      clip: attrs['data-clip'] || null,
      width: attrs['data-width'] ? parseFloat(attrs['data-width']) : null,
      pieces: parseD(attrs.d),
    };
  }
  return shapes;
}

// The shading shapes drawn over a part (the ones whose data-clip names it).
export function shadesOf(shapes, id) {
  return Object.values(shapes).filter((s) => s.clip === id);
}

// A shape's middle and size (over all its points), handy for pivots.
export function bounds(shape) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const p of shape.pieces) {
    for (const [x, y] of [[p.x, p.y], ...p.segs.map((s) => [s[4], s[5]])]) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
