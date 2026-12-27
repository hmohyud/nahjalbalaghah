/**
 * Privacy. "You protect your own secret best" (Nahj al-Balāghah, Letter 31, to his son). A shanāshīl, the bay window of
 * the old houses of Baghdad and Basra: whoever sits behind its lattice sees the street, and nobody sees them. It stands
 * out from the wall at the window's edge, on its carved brackets.
 */
import { add, cell, draw, fill, go, mix, picture, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable, hatched, plait, star } from './bands.mjs';
import { apex, archHalf, mirror } from './build.mjs';
import { laid, parts } from './palmette.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/**
 * One face of the bay, from 0 to `w`, for `put` to lay on the picture. `Y`: the heights where its parts end, from the top:
 * the crest, the cornice, the leaves that hang from it, the spring of the arches, the transom, the lattice, the sill, the
 * carved panels, the base. `n` windows; `z`: its scale; `mesh`: how wide a star of the lattice is
 */
function face({ w, n, put, Y, z, line, shade = 0, near = 1, mesh = 17 }) {
  const thin = line * 0.72;
  const pitch = w / n;
  const post = 4.4 * z;
  const box = (x0, y0, x1, y1) => straight([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(put), true);
  const row = (y, x0 = 0, x1 = w) => [put([x0, y]), put([x1, y])];
  const out = [];
  // the boards behind everything
  out.push(cell(box(0, Y.crest, w, Y.base), 0.16 + shade, line));
  // the crest: leaves standing side by side
  const leaves = (y0, y1, size, gold, bend = 0.5) => { const m = Math.max(1, Math.round(w / size)); const u = w / m; return cell(times(m, (i) => shapes([[...trace([[0, y0], [u * 0.06, mix(y0, y1, 0.42)], [u * 0.3, mix(y0, y1, 0.62)], [u * bend, y1]], 1.4), ...trace([[u * bend, y1], [u * 0.7, mix(y0, y1, 0.62)], [u * 0.94, mix(y0, y1, 0.42)], [u, y0]], 1.4)].map(([x, y]) => put([i * u + x, y]))], { corner: 28 })).join(''), gold, thin) + draw(times(m, (i) => straight([[i * u + u / 2, mix(y0, y1, 0.12)], [i * u + u / 2, mix(y0, y1, 0.66)]].map(put))).join(''), thin * 0.7); };
  if (Y.crest > Y.top) out.push(leaves(Y.crest, Y.top, 11 * z * near, 0.3 + shade));
  // windows
  times(n, (i) => {
    const c = pitch * (i + 0.5);
    const half = pitch / 2 - post - 1.4 * z;
    const A = { half, lean: half * 0.5, spring: 0 };
    const at = (points, y) => points.map(([x, q]) => put([c + x, y + q]));
    const head = (d) => [...archHalf(A, d), ...mirror(archHalf(A, d).slice(0, -1).reverse())];
    // the arch and the wall round it
    out.push(cell(box(c - pitch / 2, Y.leaves, c + pitch / 2, Y.transom), 0.1 + shade, thin));
    out.push([-1, 1].map((q) => { const m = at([[q * half * 0.99, -apex(A, 0) * 0.97]], Y.spring)[0]; const l = 7.6 * z; return cell(shapes([[...trace([m, add(m, [-q * l * 0.62 * near, l * 0.2]), add(m, [-q * l * 0.86 * near, l * 1.1])], 1.2), ...trace([add(m, [-q * l * 0.86 * near, l * 1.1]), add(m, [-q * l * 0.1 * near, l * 0.96]), m], 1.2)]]), 0.36, thin * 0.8); }).join(''));
    out.push(cell(shapes([[...at(head(2.6 * z), Y.spring), ...at([[half + 2.6 * z, 0]], Y.transom), ...at([[-half - 2.6 * z, 0]], Y.transom)]]), 0.44, thin));
    const glass = shapes([[...at(head(0), Y.spring), ...at([[half, 0]], Y.transom), ...at([[-half, 0]], Y.transom)]]);
    out.push(cell(glass, 0.03, thin));
    // the fan of its fretwork: petals from the middle of the transom to the arch
    const hub = Y.transom - 0.4 * z;
    const reach = (deg) => { // how far from the hub to the arch that way
      let r = 0; const inside = (x, y) => { const u = Math.abs(x); if (y > Y.spring) return u < half; const h = Y.spring - y; return (u + A.lean) ** 2 + h * h < (half + A.lean) ** 2; };
      while (r < 200 && inside(...go([0, hub], deg, r))) r += 0.5; return r; };
    const m = 7;
    const petals = times(m, (k) => 180 + (180 / m) * (k + 0.5)).map((deg) => { const s = 90 / m; const [r0, r1] = [5.4 * z, reach(deg) - 1.8 * z]; const e = (q) => trace([go([c, hub], deg + q * s * 0.35, r0), go([c, hub], deg + q * s * 0.72, mix(r0, r1, 0.5)), go([c, hub], deg + q * s * 0.66, mix(r0, r1, 0.8)), go([c, hub], deg, r1)], 1.5); return shapes([[...e(-1), ...e(1).reverse()].map(put)]); });
    out.push(cell(petals.filter((_, k) => k % 2 === 0).join(''), 0.46, thin * 0.85) + cell(petals.filter((_, k) => k % 2).join(''), 0.18, thin * 0.85) + cell(shapes([steps(18, 180, 360).map((a) => put(go([c, hub], a, 4.4 * z)))]), 0.6, thin * 0.8));
    // the lattice: laths that make eight-pointed stars, and crosses between them
    const [x0, x1, y0, y1] = [c - half, c + half, Y.transom + 5 * z, Y.lattice];
    out.push(cell(box(x0 - 2.6 * z, Y.transom, x1 + 2.6 * z, Y.lattice + 2.6 * z), 0.44, thin) + cell(box(x0, y0, x1, y1), 0.72, thin));
    const across = Math.max(1, Math.round((x1 - x0) / (mesh * z)));
    const p = (x1 - x0) / across;
    const down = Math.max(1, Math.round((y1 - y0) / (17 * z)));
    const q = (y1 - y0) / down;
    const stars = times(across * down, (k) => [x0 + ((k % across) + 0.5) * p, y0 + (Math.floor(k / across) + 0.5) * q]).map(([x, y]) => star(1, ([a, b]) => put([x + a * p * 0.5, y + b * q * 0.5])));
    const ties = [...times((across + 1) * (down + 1), (k) => [x0 + (k % (across + 1)) * p, y0 + Math.floor(k / (across + 1)) * q])].flatMap(([x, y]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([a, b]) => x + a > x0 && x + a < x1 && y + b > y0 && y + b < y1).map(([a, b]) => straight([[x, y], [x + a * p * 0.147, y + b * q * 0.147]].map(put))));
    const laths = [...stars, ...ties].join('');
    out.push(draw(laths, 3.1 * z ** 0.5, 1) + draw(laths, 1.7 * z ** 0.5, 0.05) + draw(box(x0, y0, x1, y1), thin));
  });
  // posts between them, turned like a rope
  times(n + 1, (i) => pitch * i).forEach((x) => { const u = Math.min(w - post * 0.6, Math.max(post * 0.6, x)); out.push(cable([put([u, Y.leaves]), put([u, Y.lattice + 2 * z])], post * 1.3 * Math.max(0.6, near), { long: 5 * z, ground: 0.12 + shade, rule: thin, thin: thin * 0.85 })); });
  // the leaves that hang from the cornice, then the cornice itself
  out.push(leaves(Y.cornice - z, Y.leaves + 7 * z, 9 * z * near, 0.26 + shade));
  const lip = 4 * z * near;
  const moulding = (y0, y1, over, gold) => cell(straight([[-over, y0], [w + over, y0], [w + over, y1], [-over, y1]].map(put), true), gold + shade, line * 0.9);
  const [a, b] = [Y.crest, Y.cornice];
  out.push(moulding(mix(a, b, 0.2), mix(a, b, 0.82), lip * 0.4, 0.05), plait(row(mix(a, b, 0.51)), (b - a) * 0.5, { long: (b - a) * 0.56 * near, ground: 0.03, gold: 0.44 + shade * 0.5, rule: thin, thin: thin * 0.9 }), moulding(a, mix(a, b, 0.22), lip, 0.4), moulding(mix(a, b, 0.8), b, lip * 0.8, 0.4));
  // the sill
  const [s0, s1] = [Y.lattice + 2.6 * z, Y.sill];
  out.push(moulding(s0, s1, lip * 0.3, 0.05), hatched(row((s0 + s1) / 2 + 0.8 * z), (s1 - s0) * 0.62, { long: 12 * z * near, lines: 3, ground: 0.02, rule: thin, thin: thin * 0.8 }), moulding(s0, s0 + 3.4 * z, lip, 0.42));
  // carved panels
  if (Y.panel > Y.sill) times(n, (i) => {
    const c = pitch * (i + 0.5);
    const [y0, y1, h] = [Y.sill + 4.6 * z, Y.panel - 4 * z, pitch / 2 - 5 * z];
    out.push(cell(box(c - h, y0, c + h, y1), 0.04, thin), draw(box(c - h + 2.4 * z, y0 + 2.4 * z, c + h - 2.4 * z, y1 - 2.4 * z), thin * 0.7));
    const k = (y1 - y0 - 8 * z) / 108;
    out.push(laid(BUD, ([x, y]) => put([c + x * k * near, y0 + 3.6 * z + (y - 13) * k]), { line: thin * 0.9, dark: 0.46, edge: 0.14, near: 0.1 }));
  });
  out.push(moulding(Y.panel, Y.base, lip * 0.9, 0.36), draw(straight(row(mix(Y.panel, Y.base, 0.42), -lip, w + lip)), thin));
  return out;
}

/** A bracket under the bay, seen from the front: it draws in below in three swells, and ends in a bud */
function bracket(x, y, w, h, put, line, shade = 0) {
  const thin = line * 0.72;
  const side = (q) => trace([[x + q * w * 0.5, y], [x + q * w * 0.52, y + h * 0.14], [x + q * w * 0.36, y + h * 0.26], [x + q * w * 0.42, y + h * 0.42], [x + q * w * 0.25, y + h * 0.54], [x + q * w * 0.3, y + h * 0.68], [x + q * w * 0.1, y + h * 0.8]], 1.5).map(put);
  const body = shapes([[...side(-1), ...side(1).reverse()]]);
  const bud = shapes([[...trace([[x - w * 0.1, y + h * 0.79], [x - w * 0.22, y + h * 0.87], [x, y + h]], 1.2).map(put), ...trace([[x, y + h], [x + w * 0.22, y + h * 0.87], [x + w * 0.1, y + h * 0.79]], 1.2).map(put)]]);
  const rings = [0.26, 0.54].map((t, i) => straight([put([x - w * [0.36, 0.25][i], y + h * t]), put([x + w * [0.36, 0.25][i], y + h * t])]));
  const veins = [[0.03, 0.22, 0.24], [0.3, 0.5, 0.2], [0.58, 0.74, 0.12]].flatMap(([a, b, u]) => [-1, 0, 1].map((q) => straight([put([x + q * w * u, y + h * a]), put([x + q * w * u * 0.8, y + h * b])])));
  return { ground: body + bud, paint: cell(body, 0.26 + shade, line) + draw(rings.join(''), thin) + draw(veins.join(''), thin * 0.75, 0.85) + cell(bud, 0.5, thin) };
}

/**
 * The bay, from the window's edge at 0 to `w`, with its short side turned away beyond it, `deep` as we see it; `n`
 * windows, of which the first may be cut by the edge; `from`: where its front begins
 */
function bay({ from, w, n, deep, Y, corbel, z, line = 1.05 }) {
  const mid = mix(Y.top, Y.base, 0.55);
  const front = ([x, y]) => [from + x, y];
  const full = deep * 2.1;
  const side = ([x, y]) => { const t = x / full; return [from + w + t * deep, mid + (y - mid) * (1 - 0.05 * t)]; };
  const brackets = [...times(n + 1, (i) => bracket(Math.min(w - 6 * z, Math.max(6 * z, (w / n) * i)), Y.base, 17 * z, corbel, front, line)), bracket(full - 9 * z, Y.base, 17 * z, corbel * 0.9, side, line, 0.12)];
  // the boards under the floor go back to the wall
  const soffit = steps(5, 0, 1).slice(1).map((t) => { const y = Y.base + corbel * 0.62 * (1 - (1 - t) ** 2); const in_ = 12 * z * t ** 1.6; return [put2(front, [0, y]), put2(front, [w - in_ * 0.4, y]), put2(side, [full - in_ * 2, y - 3 * z])]; });
  const under = straight([front([0, Y.base]), front([w, Y.base]), side([full, Y.base]), soffit.at(-1)[2], soffit.at(-1)[1], soffit.at(-1)[0]], true);
  const sideWall = straight([[0, Y.crest], [full, Y.crest], [full, Y.base], [0, Y.base]].map(side), true);
  const [F, S] = [face({ w, n, put: front, Y, z, line }), face({ w: full, n: 1, put: side, Y, z, line, shade: 0.14, near: 0.8, mesh: 28 })];
  const top = straight([front([-4 * z, Y.top]), front([w + 4 * z, Y.top]), side([full + 4 * z, Y.top]), side([full + 4 * z, Y.cornice]), side([full, Y.base]), front([w, Y.base]), front([0, Y.base])], true);
  return {
    right: from + w + deep,
    ground: top + under + brackets.map((q) => q.ground).join(''),
    paint: [cell(under, 0.3, line), draw(soffit.map((p) => straight(p)).join(''), line * 0.6), brackets.map((q) => q.paint), fill(sideWall, 0.2), S, F, wash(sideWall, 0.05)],
  };
}
const put2 = (put, p) => put(p);

/** The bricks of the wall beside it, laid in courses: patches of it, where the light catches them. `here(x, y)`: how much
 *  of the wall there is at a place, 0 to 1 */
function wall(x0, x1, y0, y1, course, line, here) {
  const out = [];
  const long = course * 2.6;
  times(Math.floor((y1 - y0) / course), (i) => {
    for (let [x, k] = [x0 - (i % 2 ? long / 2 : 0), 0]; x < x1; x += long, k++) {
      const [y, m] = [y0 + i * course, [x + long / 2, y0 + (i + 0.5) * course]];
      if (here(...m) > 0.5) out.push({ d: straight([[x + 0.8, y + 0.8], [x + long - 0.8, y + 0.8], [x + long - 0.8, y + course - 0.8], [x + 0.8, y + course - 0.8]], true), v: [0.03, 0.14, 0.07, 0.2, 0.05][(i * 2 + k * 3) % 5] });
    }
  });
  return [0.03, 0.05, 0.07, 0.14, 0.2].map((v) => cell(out.filter((q) => q.v === v).map((q) => q.d).join(''), v, line * 0.55)).join('');
}

const scene = (frame, b, extra, veils) => ({
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${b.ground}'/></svg>`,
  gold: picture(frame, [extra, b.paint], { veils }),
});

/** In the margin of a wide window, at its left edge; 0, 0 is where the site's header ends */
export const wide = () => {
  const b = bay({ from: -26, w: 192, n: 3, deep: 32, z: 1, corbel: 104, Y: { top: 34, crest: 50, cornice: 78, leaves: 84, spring: 142, transom: 164, lattice: 300, sill: 322, panel: 392, base: 408 } });
  const bricks = wall(-10, 300, 60, 620, 11, 1, (x, y) => 1.05 - Math.max(0, x - 190) / 150 - Math.max(0, y - 500) / 190 + 0.36 * Math.sin(y / 31 + 1.1) * Math.sin(x / 47 + y / 90) - 0.12);
  return scene([0, 0, 300, 620], b, bricks, [{ from: [196, 0], to: [292, 0], stops: [[0, 1], [0.12, 0.6], [1, 0.08]] }, { from: [0, 500], to: [0, 616], stops: [[0, 1], [1, 0.1]] }]);
};

/** For a tablet, where there is room only above the text, left of the title */
export const middle = () => {
  const b = bay({ from: -18, w: 158, n: 3, deep: 27, z: 0.72, line: 1, corbel: 52, Y: { top: 5, crest: 17, cornice: 38, leaves: 43, spring: 80, transom: 94, lattice: 142, sill: 157, panel: 157, base: 167 } });
  const bricks = wall(-10, 262, 20, 220, 9, 0.95, (x, y) => 1.02 - Math.max(0, x - 162) / 130 - Math.max(0, y - 190) / 80 + 0.34 * Math.sin(y / 23 + 0.4) * Math.sin(x / 41 + y / 70) - 0.06);
  return scene([0, 0, 260, 222], b, bricks, [{ from: [166, 0], to: [252, 0], stops: [[0, 1], [0.12, 0.62], [1, 0.08]] }]);
};

/** For a phone: the end of the bay, beside the title */
export const small = () => {
  const b = bay({ from: -20, w: 84, n: 2, deep: 17, z: 0.62, line: 0.95, corbel: 44, Y: { top: 4, crest: 14, cornice: 32, leaves: 36, spring: 66, transom: 77, lattice: 131, sill: 143, panel: 143, base: 151 } });
  const bricks = wall(-10, 112, 14, 200, 8, 0.9, (x, y) => 0.98 - Math.max(0, x - 80) / 60 - Math.max(0, y - 176) / 50 + 0.3 * Math.sin(y / 17 + 0.9) - 0.02);
  return scene([0, 0, 104, 198], b, bricks, [{ from: [82, 0], to: [104, 0], stops: [[0, 1], [0.1, 0.6], [1, 0.08]] }]);
};
