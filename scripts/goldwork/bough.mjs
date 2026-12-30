/**
 * The three parts of the book, on the home page. "His family is the best family, his tree is the best tree, its
 * branches straight and tall, its fruits hanging low" (Nahj al-Balāghah, Oration 159, on the Prophet); and al-Raḍī
 * opens the book with praise of him as "the leafy, fruit-bearing bough of grandeur". A bough of a pomegranate tree
 * comes in from the window's edge, over the cards and behind them, and its fruits hang beside and below them.
 */
import { add, beside, cell, chance, draw, fill, flow, go, group, mix, moved, moving, painted, picture, ribbon, ruler, shapes, steps, times, trace, wash } from './tools.mjs';

/** One leaf from `p` at the angle `deg`, `long`, bent by `bend` (a part of its length) to one side: its two halves meet
 *  in the rib, one in the light and one in the shade */
export function leaf(p, deg, long, bend, line, { fat = 0.15, light = 0.08, dark = 0.36, veins = true } = {}) {
  const [n, tip] = [go([0, 0], deg + 90, 1), go(p, deg, long)];
  const rib = trace([p, add(go(p, deg, long * 0.5), n, bend * long * 0.9), add(tip, n, -bend * long * 0.5)], 3);
  const w = (s) => long * fat * Math.sin(Math.PI * Math.min(1, s ** 0.86 * 1.0)) ** 0.82;
  const [a, b] = [beside(rib, w), beside(rib, (s) => -w(s))];
  const half = (side) => shapes([[...rib, ...side.slice(1, -1).reverse()]]);
  const { at } = ruler(rib);
  const cuts = veins && long > 26 ? steps(Math.round(long / 9), 0.2, 0.76).map((s) => [at(s).p, at(s + 0.1, w(s + 0.1) * 0.74).p]) : [];
  return { ground: shapes([[...a, ...b.slice(1, -1).reverse()]]), paint: cell(half(a), light, line * 0.8) + cell(half(b), dark, line * 0.8) + (cuts.length ? draw(cuts.map(([u, v]) => flow([[u, v]])).join(''), line * 0.5, 0.75) : '') };
}

/** Leaves in pairs along a twig, and one at its end. `size`: of the largest; `n` pairs; `from`: where they begin */
export function spray(twig, n, size, any, line, { from = 0.12, droop = 0.25, end = true, spread = [38, 66], light = [0.04, 0.14], dark = [0.26, 0.46] } = {}) {
  const { at } = ruler(twig);
  const one = (s, q, k) => {
    const { p, deg } = at(s);
    // gravity turns them down
    const a = deg + q * mix(spread[0], spread[1], any());
    const down = ((90 - a + 540) % 360) - 180;
    return leaf(p, a + down * droop * any(), size * k * mix(0.78, 1.06, any()), mix(-0.1, 0.1, any()) + q * 0.05, line, { light: mix(...light, any()), dark: mix(...dark, any()) });
  };
  const pairs = times(n, (i) => mix(from, 0.94, n > 1 ? i / (n - 1) : 0)).flatMap((s, i) => [-1, 1].map((q) => one(s + 0.015 * q, q, mix(0.72, 1, Math.sin(Math.PI * mix(0.25, 0.85, (i + 1) / (n + 1)))))));
  return end ? [...pairs, one(0.995, 0.08, 0.96)] : pairs;
}

/** A pomegranate that hangs at `c`, its crown pointing `turn` degrees from straight down; `r`: how large it is */
export function fruit(c, r, turn, line) {
  const thin = line * 0.72;
  const put = ([x, y]) => add(c, go([0, 0], Math.atan2(y, x) * (180 / Math.PI) + turn, Math.hypot(x, y)));
  // rounder at the shoulders, a little drawn in towards the crown, and not quite even, as they grow
  const edge = (a, k = 1) => { const t = a * (Math.PI / 180); const m = r * k * (1 + 0.035 * Math.cos(3 * t + 0.5) - 0.05 * Math.sin(t) ** 8 * (Math.sin(t) > 0 ? -1 : 0.6)); return [m * Math.cos(t) * 1.03, m * Math.sin(t) * 0.97]; };
  const skin = shapes([steps(72, 0, 360).map((a) => put(edge(a)))]);
  // the crown: a short neck and five sepals, of which three are seen from the front
  const [y0, neck] = [r * 0.9, r * 0.24];
  const crown = shapes([[...trace([[-neck * 1.25, y0], [-neck, y0 + r * 0.13], [-neck * 1.1, y0 + r * 0.26], [-neck * 1.95, y0 + r * 0.52]], 1.5), ...trace([[-neck * 1.95, y0 + r * 0.52], [-neck * 0.98, y0 + r * 0.36]], 1.5), ...trace([[-neck * 0.98, y0 + r * 0.36], [-neck * 0.9, y0 + r * 0.6]], 1.5), ...trace([[-neck * 0.9, y0 + r * 0.6], [-neck * 0.34, y0 + r * 0.36]], 1.5), ...trace([[-neck * 0.34, y0 + r * 0.36], [neck * 0.08, y0 + r * 0.64]], 1.5), ...trace([[neck * 0.08, y0 + r * 0.64], [neck * 0.46, y0 + r * 0.35]], 1.5), ...trace([[neck * 0.46, y0 + r * 0.35], [neck * 1.08, y0 + r * 0.57]], 1.5), ...trace([[neck * 1.08, y0 + r * 0.57], [neck * 0.98, y0 + r * 0.33]], 1.5), ...trace([[neck * 0.98, y0 + r * 0.33], [neck * 1.9, y0 + r * 0.46]], 1.5), ...trace([[neck * 1.9, y0 + r * 0.46], [neck * 1.12, y0 + r * 0.24], [neck, y0 + r * 0.12], [neck * 1.25, y0]], 1.5)].map(put)], { corner: 30 });
  // the round of it: lines from the stalk to the crown, more and longer on the side in the shade
  const round = (u, a, b) => steps(16, a, b).map((v) => { const t = v * Math.PI; return put([Math.sin(t) * r * 1.0 * u, -Math.cos(t) * r * 0.95]); });
  const lines = [[0.93, 0.12, 0.9], [0.84, 0.1, 0.92], [0.73, 0.2, 0.93], [0.6, 0.34, 0.9], [0.45, 0.55, 0.88], [-0.9, 0.3, 0.74], [-0.76, 0.62, 0.9], [-0.55, 0.74, 0.92]].map((q) => round(...q));
  const crescent = (u) => [...steps(24, 0.03, 0.97).map((v) => put([Math.sin(v * Math.PI) * r * 1.0, -Math.cos(v * Math.PI) * r * 0.95])), ...steps(24, 0.97, 0.03).map((v) => put([Math.sin(v * Math.PI) * r * u, -Math.cos(v * Math.PI) * r * 0.95]))];
  const gleam = shapes([[...steps(12, 200, 250).map((a) => put(edge(a, 0.8))), ...steps(12, 250, 200).map((a) => put(edge(a, 0.66)))]]);
  return {
    top: put([0, -r * 0.93]),
    ground: skin + crown,
    paint: cell(crown, 0.5, line * 0.9) + cell(skin, 0.24, line) + `<clipPath id='f${Math.round(c[0])}'><path d='${skin}'/></clipPath>` + group(`clip-path='url(#f${Math.round(c[0])})'`, [0.02, 0.4, 0.68].map((u) => wash(shapes([crescent(u)]), 0.075)).join(''), draw(flow(lines), thin * 0.9, 0.85)) + fill(gleam, 0.03) + draw(skin, line),
  };
}

/** A blossom at the end of a twig, opening towards `deg`; z times its size */
export function blossom(p, deg, z, any, line) {
  const put = ([x, y]) => add(p, go([0, 0], Math.atan2(y, x) * (180 / Math.PI) + deg, Math.hypot(x, y) * z));
  const cup = shapes([[...trace([[0, -2.4], [7, -5.6], [15, -7.6], [22, -9]], 1.5), ...trace([[22, -9], [26.5, -12.5]], 1.5), ...trace([[26.5, -12.5], [23.4, -4.4]], 1.5), ...trace([[23.4, -4.4], [29, 0]], 1.5), ...trace([[29, 0], [23.4, 4.4]], 1.5), ...trace([[23.4, 4.4], [26.5, 12.5]], 1.5), ...trace([[26.5, 12.5], [22, 9]], 1.5), ...trace([[22, 9], [15, 7.6], [7, 5.6], [0, 2.4]], 1.5)].map(put)], { corner: 30 });
  // the petals are crumpled like silk
  const petal = (a, l, w) => { const e = steps(14, -1, 1).map((u) => { const m = l * (1 - 0.32 * u * u) + (any() - 0.5) * 3.4; const q = go([21, 0], a + u * w, m); return q; }); return shapes([[[20, a * 0.12 - 3], ...e, [20, a * 0.12 + 3]].map(put)], { corner: 60, near: 0.3 }); };
  const petals = [petal(-44, 25, 25), petal(44, 25, 25), petal(-14, 30, 24), petal(20, 28, 23)];
  const folds = [-46, -36, -20, -8, 8, 22, 40, 50].map((a) => trace([go([23, 0], a, 6), go([22, 0], a + (any() - 0.5) * 7, 13 + 7 * any())].map(put), 2));
  return { ground: petals.join('') + cup, paint: cell(petals.join(''), 0.07, line * 0.85) + draw(flow(folds), line * 0.6, 0.8) + cell(cup, 0.46, line * 0.9) + draw(flow([-4.2, 0, 4.2].map((y) => trace([[4, y * 0.5], [14, y * 0.95], [21, y * 1.1]].map(put), 2))), line * 0.6) };
}

/** Wood that grows thinner from w0 to w1, with a few lines of its bark */
export function wood(points, w0, w1, any, line) {
  const l = trace(points, 4);
  const w = (s) => mix(w0, w1, s ** 0.8);
  const { at } = ruler(l);
  const d = shapes([ribbon(l, w)]);
  const bark = w0 > 5 ? times(Math.round(w0 * 1.3), () => { const [s, v, n] = [any() * 0.8, (any() - 0.5) * 0.7, 0.05 + 0.1 * any()]; return steps(6, s, Math.min(0.96, s + n)).map((t) => at(t, v * w(t)).p); }) : [];
  return { line: l, ground: d, paint: cell(d, 0.3, line) + draw(flow(bark), line * 0.6, 0.85) };
}

/** A fruit on its stalk, which leaves the branch `on` at s and bends down to it */
function hung(on, s, c, r, turn, w, any, line, shoulders = true) {
  const { p, d } = ruler(on).at(s);
  const f = fruit(c, r, turn, line);
  const stalk = wood([add(p, d, -3), add(p, d, r * 0.16), add([mix(p[0], f.top[0], 0.72), mix(p[1], f.top[1], 0.42)], d, r * 0.1), add(f.top, [0, r * 0.05])], w, w * 0.8, any, line * 0.9);
  // two leaves at its foot lie over the shoulders of the fruit
  const over = shoulders ? [[-44, 0.13], [38, -0.13]].map(([a, bend]) => leaf(add(f.top, [0, r * 0.03]), 90 + a * 1.5, r * mix(1, 1.2, any()), bend, line, { light: 0.06, dark: 0.42 })) : [];
  // it swings a little on its stalk
  return { stalk, over: moving(`fruit${c[0]}`, { sway: 2.2, at: p, every: 5 + r * 0.05, late: (r * 0.07) % 1.2 }, f, over) };
}

const scene = (frame, list, veils) => ({
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${list.map((q) => q.ground).join('')}'/></svg>`,
  moves: moved(list),
  gold: picture(frame, [painted(list)], { veils }),
});
const pale = { light: [0.02, 0.08], dark: [0.16, 0.3] };
/** A twig with its leaves, which stir about the place it grows from */
const twig = (points, w, n, size, any, line, options) => { const q = wood(points, w, w * 0.45, any, line); return moving(`twig${points[0][0]}`, { sway: 1.5, at: points[0], every: 7 + ((points[0][0] * -0.017) % 2), late: (points[0][0] * -0.011) % 1.3 }, spray(q.line, n, size, any, line, { from: 0.3, ...options }), q); };

/** For a wide window; 0, 0 is the band's upper corner at the window's right edge. On a window of 1440 the last card ends
 *  at x = -176; the cards reach from y = 139 to 406 */
export const wide = () => {
  const any = chance(159);
  const line = 1.05;
  const stem = wood([[16, 142], [-34, 95], [-92, 64], [-168, 50], [-262, 53], [-372, 78]], 13, 2.2, any, line);
  const bend = wood([[-30, 98], [-64, 134], [-93, 184], [-104, 244], [-99, 300]], 7.4, 3.2, any, line);
  const low = wood([[-101, 262], [-122, 332], [-164, 402], [-232, 450], [-318, 474]], 4.6, 1.6, any, line);
  const near = wood([[4, 128], [-12, 178], [-21, 236], [-25, 290]], 5.2, 2.8, any, line);
  const up = wood([[-128, 55], [-168, 68], [-206, 72]], 3.2, 1.8, any, line);
  const fruits = [hung(bend.line, 0.32, [-59, 224], 36, 6, 3.2, any, line), hung(bend.line, 0.97, [-124, 350], 32, -8, 3, any, line), hung(near.line, 0.96, [-41, 362], 40, 4, 3.4, any, line), hung(up.line, 0.86, [-218, 106], 18, 10, 2.2, any, line, false)];
  const bloom = [blossom([-300, 60], 118, 0.92, any, line), blossom([-252, 456], 102, 1, any, line)];
  return scene([-560, 0, 560, 566], [
    ...spray(stem.line, 11, 54, any, line, { from: 0.16, ...pale }), ...spray(bend.line, 6, 54, any, line, { from: 0.2, end: false, ...pale }), ...spray(near.line, 4, 50, any, line, { from: 0.16, end: false, ...pale }), ...spray(low.line, 9, 50, any, line, { from: 0.14 }),
    ...fruits.map((q) => q.stalk), near, low, bend, up, stem, ...bloom,
    ...twig([[-46, 84], [-78, 102], [-122, 110]], 3, 3, 50, any, line), ...twig([[-86, 168], [-112, 188], [-142, 226]], 3, 3, 46, any, line), ...twig([[-10, 168], [-30, 184], [-44, 212]], 2.8, 2, 38, any, line, { end: false }),
    ...fruits.flatMap((q) => q.over),
  ], [{ from: [-170, 0], to: [-430, 0], stops: [[0, 1], [0.5, 0.62], [1, 0]] }]);
};

/** On a tablet the cards reach almost to the window's edge: the bough is seen above them, goes behind the last one, and
 *  comes out under it with its fruits */
export const middle = () => {
  const any = chance(57);
  const line = 1;
  const stem = wood([[14, 120], [-18, 92], [-60, 74], [-116, 68], [-176, 80]], 9, 1.8, any, line);
  const bend = wood([[-14, 104], [-52, 190], [-70, 300], [-74, 420]], 6, 3.4, any, line);
  const low = wood([[-74, 384], [-92, 448], [-132, 500], [-196, 528], [-276, 534]], 4.2, 1.5, any, line);
  const near = wood([[4, 330], [-10, 380], [-20, 420]], 4.4, 2.6, any, line);
  const fruits = [hung(stem.line, 0.42, [-72, 108], 15.5, 8, 2, any, line, false), hung(near.line, 0.98, [-34, 472], 27, 5, 2.8, any, line), hung(bend.line, 0.98, [-92, 470], 22, -8, 2.6, any, line)];
  return scene([-380, 0, 380, 566], [
    ...spray(stem.line, 6, 36, any, line, { from: 0.2, ...pale }), ...spray(low.line, 8, 40, any, line, { from: 0.2 }), ...spray(near.line, 3, 38, any, line, { from: 0.4, end: false, ...pale }),
    ...fruits.map((q) => q.stalk), near, low, bend, stem, blossom([-222, 531], 78, 0.74, any, line * 0.95),
    ...twig([[-80, 408], [-120, 428], [-160, 436]], 2.4, 3, 34, any, line),
    ...fruits.flatMap((q) => q.over),
  ], [{ from: [-76, 0], to: [-300, 0], stops: [[0, 1], [0.45, 0.5], [1, 0.12]] }]);
};

/** On a phone a twig reaches in under the last card */
export const small = () => {
  const any = chance(16);
  const line = 0.95;
  const stem = wood([[8, 8], [-28, 16], [-76, 18], [-126, 25], [-168, 38]], 4.2, 1.2, any, line);
  const fruits = [hung(stem.line, 0.22, [-33, 41], 13.5, 5, 1.8, any, line, false)];
  // all of it moves about the window's edge, and the fruit moves on it
  const whole = moving('bough', { sway: 0.8, at: [8, 8], every: 8 }, spray(stem.line, 7, 27, any, line, { from: 0.1 }), fruits.map((q) => q.stalk), stem);
  return scene([-200, 0, 200, 68], [...whole, ...fruits.flatMap((q) => q.over).map((q) => ({ ...q, move: { ...q.move, sway: 3, in: 'bough' } }))], [{ from: [-70, 0], to: [-196, 0], stops: [[0, 1], [0.5, 0.7], [1, 0.1]] }]);
};
