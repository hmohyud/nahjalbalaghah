/**
 * The oration called al-Qāṣiʿah (Nahj al-Balāghah, Oration 190), on the Kaʿba: God placed His House "in the most rugged, most
 * rocky region of the earth … in the narrowest, steepest cleft of a valley, between rough mountains", and called people to it
 * out of far deserts and deep ravines. The House in its covering, seen towards the corner of the Black Stone, with the door's
 * hanging to the right of it and the low round wall of the Ḥijr beyond; the bare mountains of Mecca about it; and the roads
 * that come to it from far away, over the page.
 */
import { add, beside, cell, chance, draw, extra, fill, flow, group, mix, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

const A = (36 * Math.PI) / 180;
const [C, S] = [Math.cos(A), Math.sin(A)];
/** How wide the two walls that are seen are, and how high, in metres: the door's to the right of the corner, and the other */
const [DOOR, SIDE, HIGH] = [11.7, 10.2, 13.1];

/** The House, the foot of the corner of the Black Stone at x, y, a metre `m` long there */
export function house({ x, y, m, fine = true }, any, line) {
  const thin = line * 0.72;
  const [D, H] = [58, 21];
  const P = (a, b, c) => { const k = D / (D + b); return [x + m * a * k, y + m * ((H - c) * k - H)]; };
  const R = (u, z, out = 0) => P(u * C + out * S, u * S - out * C, z);
  const L = (u, z, out = 0) => P(-u * S - out * C, u * C - out * S, z);
  const wall = (W, u0, u1, z0, z1, n = 1) => shapes([[...steps(n, u0, u1).map((u) => W(u, z0)), ...steps(n, u1, u0).map((u) => W(u, z1))].concat([W(u0, z0)])], { corner: 10 });
  const flat = (W, list, close = true) => straight(list.map(([u, z]) => W(u, z)), close);
  const foot = P(S * 0.45 - C * 0.45, -C * 0.45 - S * 0.45, 0);
  const round = [L(SIDE, 0, 0.5), foot, R(DOOR, 0, 0.5), R(DOOR, HIGH), P(DOOR * C - SIDE * S, DOOR * S + SIDE * C, HIGH), L(SIDE, HIGH)];
  // the covering hangs in long, shallow folds
  const folds = (W, wide, n) => times(n, (i) => { const u = (wide * (i + 0.25 + 0.5 * any())) / n; const [a, b] = [mix(0.7, 4, any()), mix(HIGH - 5, HIGH - 0.8, any())]; return steps(10, a, b).map((z) => W(u + 0.07 * Math.sin(z * 0.9 + i), z)); });
  // its belt, woven in triangles that stand and hang by turns; nothing is written on it
  const [Z0, Z1] = [8.7, 9.95];
  const belt = (W, wide, n) => {
    const g = wide / n;
    const [a, b] = [Z0 + 0.2, Z1 - 0.2];
    return [
      cell(wall(W, 0, wide, Z0, Z1), 0.06, line * 0.8), cell(times(n, (i) => flat(W, [[g * i, a], [g * (i + 0.5), b], [g * (i + 1), a]])).join(''), 0.5, thin * 0.6),
      draw([a, b].map((z) => flat(W, [[0, z], [wide, z]], false)).join(''), thin * 0.6),
    ].join('');
  };
  // the hanging of the door: a frame, an arch in it, and under the arch the two leaves of the door
  const [u0, u1, z0, z1] = [1.55, 5.05, 2.15, 8.3];
  const mid = (u0 + u1) / 2;
  const arch = (d) => { const [a, b, s, t] = [u0 + d, u1 - d, 5.3, 7.1 - d * 0.4]; return [[a, z0 + d * 0.5], [a, s], ...steps(9, 0.1, 0.95).map((k) => [mix(a, mid, 1 - Math.cos((k * Math.PI) / 2) ** 0.85), mix(s, t, Math.sin((k * Math.PI) / 2) ** 0.9)]), [mid, t + 0.12], ...steps(9, 0.95, 0.1).map((k) => [mix(b, mid, 1 - Math.cos((k * Math.PI) / 2) ** 0.85), mix(s, t, Math.sin((k * Math.PI) / 2) ** 0.9)]), [b, s], [b, z0 + d * 0.5]]; };
  const loz = (u, z, w, h, g) => cell(flat(R, [[u - w, z], [u, z + h], [u + w, z], [u, z - h]]), g, thin * 0.75);
  const door = [
    cell(wall(R, u0, u1, z0, z1), 0.05, line), draw(wall(R, u0 + 0.2, u1 - 0.2, z0 + 0.2, z1 - 0.2), thin * 0.7),
    cell(flat(R, arch(0.5)), 0.36, thin), cell(flat(R, arch(0.86)), 0.08, thin * 0.8),
    draw(flat(R, [[mid, z0 + 0.4], [mid, 6.6]], false), thin * 0.8),
    fine ? [mid - 0.42, mid + 0.42].map((u) => loz(u, 4.1, 0.28, 0.95, 0.42)).join('') + [u0 + 0.74, u1 - 0.74].map((u) => loz(u, 7.45, 0.26, 0.36, 0.5)).join('') : '',
  ].join('');
  // the Black Stone in its silver, at the corner
  const stone = (r, g) => cell(shapes([[...steps(14, -90, 90).map((t) => R(r * 0.8 * Math.cos((t * Math.PI) / 180), 1.75 + r * Math.sin((t * Math.PI) / 180))), ...steps(14, 90, 270).map((t) => L(-r * 0.8 * Math.cos((t * Math.PI) / 180), 1.75 + r * Math.sin((t * Math.PI) / 180)))]], { corner: 60 }), g, thin * 0.8);
  // the low wall of the Ḥijr, half a round, at the far end
  const hijr = (r, z) => steps(30, -90, 90).map((t) => { const [p, q] = [DOOR + 1.2 + r * Math.cos((t * Math.PI) / 180), SIDE / 2 + r * Math.sin((t * Math.PI) / 180)]; return P(p * C - q * S, p * S + q * C, z); });
  const [out, inn] = [7.6, 6.2];
  return {
    ground: straight(round, true),
    paint: [
      cell(shapes([[...hijr(out, 0), ...hijr(out, 1.35).reverse()]], { corner: 40 }), 0.2, line * 0.9), cell(straight([hijr(out, 0)[0], hijr(inn, 0)[0], hijr(inn, 1.35)[0], hijr(out, 1.35)[0]], true), 0.32, line * 0.9), cell(shapes([[...hijr(out, 1.35), ...hijr(inn, 1.35).reverse()]], { corner: 40 }), 0.05, line * 0.9),
      cell(straight([L(SIDE, HIGH), P(0, 0, HIGH), R(DOOR, HIGH), P(DOOR * C - SIDE * S, DOOR * S + SIDE * C, HIGH)], true), 0.1, line),
      draw(straight([L(SIDE - 0.7, HIGH, -0.7), P(0, 1.02, HIGH), R(DOOR - 0.7, HIGH, -0.7), P((DOOR - 0.7) * C - (SIDE - 0.7) * S, (DOOR - 0.7) * S + (SIDE - 0.7) * C, HIGH)], true), thin * 0.8),
      cell(wall(L, 0, SIDE, 0, HIGH), 0.52, line), cell(wall(R, 0, DOOR, 0, HIGH), 0.38, line),
      draw(flow(folds(L, SIDE, fine ? 9 : 5)), thin * 0.75, 0.95), draw(flow(folds(R, DOOR, fine ? 12 : 6)), thin * 0.75, 0.9),
      wash(wall(R, 0, 0.8, 0.5, HIGH), 0.08), belt(L, SIDE, fine ? 10 : 6), belt(R, DOOR, fine ? 11 : 7), door,
      // the sloping foot of marble that the covering is tied to
      cell(straight([L(SIDE, 0.6), L(0, 0.6), foot, L(SIDE, 0, 0.5)], true), 0.16, line), cell(straight([R(0, 0.6), R(DOOR, 0.6), R(DOOR, 0, 0.5), foot], true), 0.06, line),
      stone(0.62, 0.05), stone(0.34, 0.85),
    ],
    /** The ground about it: the rounds that are walked there, r metres from its middle, in strokes of uneven length */
    rounds: (list) => {
      const [p, q] = [DOOR / 2, SIDE / 2];
      const way = (r) => (t) => { const [a, b] = [p + r * Math.cos(t), q + r * Math.sin(t)]; return P(a * C - b * S, a * S + b * C, 0); };
      const all = list.map((r) => { const runs = []; for (let t = any(); t < 6.4 + 0.3; ) { const l = mix(0.25, 0.9, any()); runs.push(steps(Math.ceil(l * 24), t, t + l).map(way(r))); t += l + mix(0.05, 0.16, any()); } return flow(runs); });
      // lights go round on them, the way the rounds are walked, with the House on the left
      const last = steps(72, 0, 2 * Math.PI).map(way(list.at(-1)));
      const [[x0, x1], [y0, y1]] = [0, 1].map((k) => [Math.min(...last.map((m) => m[k])), Math.max(...last.map((m) => m[k]))]);
      return {
        paint: all.map((d, j) => draw(d, thin * mix(1, 0.8, j / list.length), 0.75)).join('') + extra('rounds', draw(all.join(''), thin * 3.2)),
        moves: { rounds: { round: -7, at: [(x0 + x1) / 2, (y0 + y1) / 2], flat: +((y1 - y0) / (x1 - x0)).toFixed(3), every: 46, deep: 0.72 } },
      };
    },
  };
}

/**
 * A bare mountain: its crest through `points`, going down to about `base`; folds run down from the crest, each with its dark
 * side, and lean away from the summit. It hides what is behind it, and towards its foot it is lost in the light.
 */
let made = 0;
const mountain = (points, base, { n = 9, tone = 0.14, v = 1, w = 9 } = {}, any, line) => {
  const id = `m${(made += 1)}`;
  const l = trace(points, 4).map((p, i) => add(p, [0, 1.5 * Math.sin(i * 1.7 + 2.2 * Math.sin(i * 0.47))]));
  const r = ruler(l);
  const top = Math.min(...l.map((p) => p[1]));
  const peak = l.find((p) => p[1] === top)[0];
  const half = Math.max(peak - Math.min(l[0][0], l.at(-1)[0]), Math.max(l[0][0], l.at(-1)[0]) - peak);
  const body = shapes([[...l, [l.at(-1)[0], base], [l[0][0], base]]], { corner: 40, near: 0.3 });
  const folds = times(n, (i) => {
    const s = (i + 0.15 + 0.7 * any()) / n;
    const p = r.at(s).p;
    const lean = ((p[0] - peak) / half) * 0.6 + mix(-0.07, 0.07, any());
    const long = (base - p[1]) * mix(0.42, 0.94, any());
    const j = () => mix(-1, 1, any()) * long * 0.05;
    const line_ = trace([add(p, [0, 1.5]), add(p, [lean * long * 0.18 + j(), long * 0.24]), add(p, [lean * long * 0.5 + j(), long * 0.52]), add(p, [lean * long * 0.84 + j(), long * 0.78]), add(p, [lean * long * 1.1, long])], 4);
    const dark = shapes([[...line_, ...beside(line_, (t) => -w * mix(0.5, 1, Math.abs(Math.sin(i * 2.4))) * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.8).reverse()]], { near: 0.3 });
    // and a shorter fold that branches off it
    const m = ruler(line_).at(mix(0.2, 0.45, any())).p;
    const k = lean + (p[0] > peak ? 0.42 : -0.42);
    const twig = trace([m, add(m, [k * long * 0.1, long * 0.1]), add(m, [k * long * 0.22, long * 0.24])], 4);
    return { line_, dark, twig };
  });
  return {
    ground: body,
    paint: [
      `<linearGradient id='${id}' gradientUnits='userSpaceOnUse' x1='0' y1='${top.toFixed(0)}' x2='0' y2='${base.toFixed(0)}'><stop stop-color='#fff' stop-opacity='${(tone * v).toFixed(2)}'/><stop offset='.9' stop-color='#fff' stop-opacity='0'/></linearGradient>`,
      `<clipPath id='${id}c'><path d='${body}'/></clipPath>`, fill(body, 0), `<path d='${body}' fill='url(#${id})' stroke='none'/>`,
      group(`clip-path='url(#${id}c)'`, wash(folds.map((q) => q.dark).join(''), 0.2 * v), draw(flow(folds.flatMap((q) => [q.line_, q.twig]), { near: 0.3 }), line * 0.62, 0.75 * v)), draw(flow([l], { corner: 40, near: 0.2 }), line, v),
    ],
  };
};

/** A road along `points`, from w0 broad to w1 */
const road = (points, w0, w1, line, v = 0.85) => { const l = trace(points, 3); const w = (s) => mix(w0, w1, s ** 1.5); return { paint: [fill(shapes([ribbon(l, w)], { near: 0.25 }), 0), draw(flow([beside(l, (s) => w(s) / 2), beside(l, (s) => -w(s) / 2)], { near: 0.25 }), line * 0.7, v)] }; };

export const wide = () => {
  const any = chance(190);
  const line = 1.05;
  const h = house({ x: -120, y: 548, m: 9.3 }, any, line);
  return onPage(WIDE, [
    mountain([[-640, 150], [-610, 118], [-580, 98], [-548, 102], [-514, 72], [-484, 78], [-450, 60], [-414, 82], [-376, 100], [-350, 140]], 165, { n: 13, w: 5, v: 0.8 }, any, line * 0.85),
    mountain([[-466, 164], [-430, 116], [-396, 78], [-366, 76], [-330, 40], [-298, 44], [-262, 62], [-226, 104], [-200, 150]], 186, { n: 13, w: 7, v: 0.9 }, any, line * 0.9),
    mountain([[-318, 204], [-278, 132], [-240, 84], [-202, 72], [-164, 30], [-130, 14], [-98, 30], [-62, 44], [-24, 70], [10, 78]], 236, { n: 14, w: 9 }, any, line),
    road([[-628, 150], [-560, 140], [-500, 156], [-440, 146], [-380, 166], [-320, 158], [-262, 184], [-210, 178], [-172, 204], [-128, 208], [-104, 236]], 1.5, 6, line),
    mountain([[-372, 398], [-334, 322], [-298, 262], [-266, 206], [-236, 184], [-208, 152], [-180, 172], [-158, 230], [-140, 284], [-124, 350]], 404, { n: 13, w: 12 }, any, line),
    mountain([[-112, 340], [-90, 270], [-64, 222], [-40, 178], [-14, 164], [10, 132]], 404, { n: 9, w: 13 }, any, line),
    road([[-104, 236], [-92, 258], [-104, 286], [-122, 304], [-112, 336], [-92, 360], [-102, 392], [-130, 420]], 5, 15, line),
    mountain([[-392, 486], [-346, 428], [-306, 376], [-270, 350], [-238, 306], [-212, 314], [-186, 362], [-164, 412], [-146, 470]], 500, { n: 12, w: 12 }, any, line),
    mountain([[-90, 470], [-68, 404], [-40, 360], [-16, 312], [10, 296]], 500, { n: 8, w: 13 }, any, line),
    h.rounds([11.6, 14, 16.5, 19.2]), h,
  ], [thinning(-230, -620, 0.3)]);
};

export const middle = () => {
  const any = chance(191);
  const line = 0.9;
  const h = house({ x: -104, y: -13, m: 6.3 }, any, line);
  return onPage(MIDDLE, [
    mountain([[-430, 0], [-404, -24], [-376, -44], [-344, -42], [-312, -70], [-284, -66], [-252, -46], [-224, -14]], 2, { n: 11, w: 5, v: 0.85 }, any, line * 0.9),
    mountain([[-318, 0], [-284, -48], [-252, -84], [-224, -92], [-192, -134], [-162, -152], [-132, -144], [-106, -118], [-70, -96], [-36, -52], [-4, 0]], 2, { n: 17, w: 8 }, any, line),
    road([[-424, -6], [-380, -14], [-336, -8], [-296, -20], [-262, -18], [-226, -36], [-190, -44], [-170, -62], [-146, -70], [-140, -88]], 1.2, 3.6, line),
    mountain([[-258, 0], [-230, -46], [-204, -78], [-182, -98], [-162, -88], [-146, -54], [-130, -14]], 2, { n: 9, w: 8 }, any, line),
    mountain([[-122, -14], [-104, -58], [-80, -86], [-58, -108], [-36, -96], [-16, -48], [-1, 0]], 2, { n: 9, w: 8 }, any, line),
    h.rounds([10.6, 12.8]), h,
  ], [thinning(-200, -410, 0.35)]);
};

/** On a phone the House alone with the mountains behind it */
export const small = () => {
  const any = chance(192);
  const line = 0.8;
  const h = house({ x: -62, y: 50, m: 4.6, fine: false }, any, line);
  return onPage(SMALL, [
    mountain([[-236, 60], [-214, 38], [-190, 22], [-168, 26], [-142, 4], [-118, 10], [-92, 40]], 62, { n: 9, w: 4, v: 0.85 }, any, line * 0.9),
    mountain([[-176, 60], [-150, 22], [-128, -4], [-104, -14], [-78, -36], [-54, -28], [-30, -40], [4, -30]], 62, { n: 11, w: 6 }, any, line),
    h.rounds([10.8]), h,
  ], [thinning(-110, -236, 0.3)]);
};
