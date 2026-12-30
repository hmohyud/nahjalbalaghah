/**
 * ʿAlī's letter of counsel to his son al-Ḥasan (Nahj al-Balāghah, Letter 31): "A young heart is like untilled land—it accepts
 * whatever is sown." A gourd vine, the yaqṭīn of the gardens of Arabia, from the seed to the fruit: along a furrow it opens,
 * bends up and unfolds, then climbs at the window's edge and runs out over the page, its gourds hanging from it.
 */
import { add, beside, blade, cell, chance, draw, fill, flow, go, mix, moving, ribbon, ruler, shapes, steps, times, trace, wash } from './tools.mjs';
import { turned } from './vessel.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

/** The outline of a leaf round the place where its stalk ends: [degrees from its middle, how far] */
const EDGE = [[0, 1], [15, 0.85], [31, 0.75], [48, 0.82], [62, 0.85], [78, 0.69], [94, 0.57], [112, 0.61], [130, 0.56], [150, 0.36], [170, 0.13]];

/** A leaf at p towards `deg`, `size` long, `q` of its breadth seen, one side dark */
const leaf = (p, deg, size, { q = 0.92, tone = 0.12, side = 1, lean = 0 } = {}, line, fine = true) => {
  const d = go([0, 0], deg, 1);
  const n = [-d[1], d[0]];
  const put = (a, r) => { const [x, y] = [Math.cos((a * Math.PI) / 180) * r * size, Math.sin((a * Math.PI) / 180) * r * size * q]; return [p[0] + d[0] * x + n[0] * (y + lean * x), p[1] + d[1] * x + n[1] * (y + lean * x)]; };
  const half = (k) => trace(EDGE.map(([a, r]) => put(a * k, r)), 2);
  const [one, two] = [half(1), half(-1)];
  const edge = [...one.slice().reverse(), ...two.slice(1)];
  const body = shapes([[...edge, put(0, 0.05), edge[0]]], { corner: 50 });
  const mid = steps(8, 0.04, 0.97).map((r) => put(0, r));
  const dark = shapes([[...(side > 0 ? one : two), ...mid.slice()]], { corner: 50 });
  const main = [[0, 0.97], [60, 0.8], [-60, 0.8], [118, 0.54], [-118, 0.54]].map(([a, r]) => steps(8, 0.03, r).map((t) => put(a * (0.86 + 0.14 * (t / r)), t)));
  const twigs = fine ? main.slice(0, 3).flatMap((l, i) => { const r = ruler(l); return (i ? [0.42, 0.66] : [0.34, 0.54, 0.74]).flatMap((s) => [-1, 1].map((k) => { const m = r.at(s); const long = size * (i ? 0.2 : 0.27) * (1.25 - s); return trace([m.p, go(m.p, m.deg + k * 38, long * 0.55), go(m.p, m.deg + k * 48, long)], 2); })); }) : [];
  return { ground: body, paint: [cell(body, tone, line), wash(dark, 0.12), draw(flow(main), line * 0.8, 0.9), draw(flow(twigs), line * 0.5, 0.8), draw(body, line)] };
};

/** A bottle gourd hanging from p, 100 long at z = 1, its stalk above it */
const gourd = (p, z, turn, any, line) => {
  const v = turned([[0, 4.4], [8, 6.6], [18, 8.8], [28, 9], [38, 8.4], [48, 12], [60, 22], [74, 28.6], [87, 26], [96, 15], [100, 1]].map(([y, r]) => [y * z, r * z]), 0.2);
  const d = shapes([v.outline()]);
  const cap = shapes([[[-5.6, -1], [-6.6, 6], [-3, 3.6], [0, 8], [3, 3.6], [6.6, 6], [5.6, -1], [0, -4], [-5.6, -1]].map(([x, y]) => [x * z, y * z])], { corner: 20 });
  const shade = [14, 44].map((a) => wash(shapes([[...steps(26, 1 * z, 99 * z).map((y) => v.at(a, y)), ...steps(26, 99 * z, 1 * z).map((y) => v.at(89, y))]]), 0.1)).join('');
  const streaks = times(Math.round(15 * z), (i) => { const a = mix(-78, 78, (i + any()) / Math.round(15 * z)); const [y0, y1] = [mix(8, 56, any()), mix(62, 93, any())]; return steps(14, y0 * z, y1 * z).map((y) => v.at(a, y)); });
  const inner = [cell(d, 0.16, line), shade, draw(flow(streaks, { near: 0.3 }), line * 0.5, 0.6), draw(d, line), cell(cap, 0.42, line * 0.8)].join('');
  return { ground: '', paint: `<g transform='translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})rotate(${turn})'>${fill(d, 0)}${inner}</g>` };
};

/** A flower with five petals, seen a little from the side */
const flower = (p, r, deg, line) => {
  const petals = times(5, (i) => { const a = deg + i * 72; const at = (t, k) => { const [x, y] = go([0, 0], a + t, r * k); return [p[0] + x, p[1] + y * 0.86]; }; return trace([p, at(-26, 0.5), at(-33, 0.86), at(-17, 1.02), at(0, 0.92), at(17, 1.02), at(33, 0.86), at(26, 0.5), p], 1.4); });
  return { ground: petals.map((l) => shapes([l])).join(''), paint: petals.map((l, i) => cell(shapes([l]), 0.05, line * 0.8) + draw(flow([-9, 0, 9].map((t) => { const q = (k) => { const [x, y] = go([0, 0], deg + i * 72 + t, r * k); return [p[0] + x, p[1] + y * 0.86]; }; return [q(0.3), q(0.74)]; })), line * 0.5, 0.75)).join('') + cell(shapes([steps(16, 0, 360).map((a) => { const [x, y] = go([0, 0], a, r * 0.17); return [p[0] + x, p[1] + y * 0.86]; })]), 0.6, line * 0.6) };
};

/** A tendril: it sets out from p towards deg and winds itself up at its end, `turns` times, to the side k */
const tendril = (p, deg, long, turns, k, line, w = 1.6) => {
  const l = [p];
  let a = deg;
  times(24, (i) => { a += k * (i < 12 ? -1.1 : 1.9); l.push(go(l.at(-1), a, (long * 0.62) / 24)); });
  const n = Math.round(turns * 30);
  times(n, (i) => { a += k * 12; l.push(go(l.at(-1), a, mix(long * 0.115, long * 0.026, (i / n) ** 0.7) * 12 * (Math.PI / 180))); });
  return { paint: fill(shapes([ribbon(l, (s) => mix(w, 0.8, s))], { near: 0.15 }), 0.95) };
};
/** A flower on a stalk of its own, from the place s of the vine to p */
const bloom = (v, s, p, r, deg, line) => { const m = v.at(s).p; const l = trace([m, add(m, [(p[0] - m[0]) * 0.3, (p[1] - m[1]) * 0.6]), p], 2); const d = shapes([ribbon(l, r * 0.13 + 0.5)]); return [{ ground: d, paint: cell(d, 0.3, line * 0.8) }, flower(p, r, deg, line)]; };

/** The stem along `points`, w0 broad at the root and w1 at its tip */
const stem = (points, w0, w1, line) => { const l = trace(points, 3); const w = (s) => mix(w0, w1, s ** 0.8); const d = shapes([ribbon(l, w)], { near: 0.25 }); return { ...ruler(l), ground: d, paint: [cell(d, 0.3, line), draw(flow([beside(l, (s) => w(s) * 0.16)], { near: 0.25 }), line * 0.55, 0.8)] }; };

/** Its leaves, each on a stalk: [where, which side, degrees from the way it grows, stalk, size, options] */
const leaves = (v, list, line, fine) => list.map(([s, k, deg, long, size, o]) => {
  const m = v.at(s);
  const e = go(m.p, m.deg + k * deg, long);
  const bend = add(go(m.p, m.deg + k * (deg - 24), long * 0.55), [0, -long * 0.08]);
  const stalk = trace([m.p, bend, e], 2);
  const d = shapes([ribbon(stalk, (t) => mix(size * 0.055, size * 0.04, t) + 0.6)]);
  return [{ ground: d, paint: cell(d, 0.3, line * 0.8) }, leaf(e, (o?.to ?? ruler(stalk).at(1).deg), size, { side: k, ...o }, line, fine)];
});
/** Where a gourd hangs: a stalk down from the vine, on which it swings, the larger the more slowly */
const hanging = (v, s, [x, y], z, turn, any, line) => { const m = v.at(s).p; const l = trace([m, add(m, [(x - m[0]) * 0.75, (y - m[1]) * 0.35]), [x, y]], 2); const d = shapes([ribbon(l, 2.6 * z + 0.8)]); return moving(`gourd${x}`, { sway: 2.1, at: m, every: 5 + 2.2 * z, late: 1.4 - z }, { ground: d, paint: cell(d, 0.34, line * 0.8) }, gourd([x, y], z, turn, any, line)); };

/** From the seed to the first leaf, along a furrow: at x, y, the size z */
const seed = ([x, y], z, line) => { const d = shapes([[[-9, 0], [-5, -4.4], [3, -4.6], [8, -2.6], [9, 0], [8, 2.6], [3, 4.6], [-5, 4.4], [-9, 0]].map(([a, b]) => [x + a * z, y + b * z])]); return { ground: d, paint: [cell(d, 0.3, line), draw(flow([[[x - 6.4 * z, y], [x + 6 * z, y]]]), line * 0.6)] }; };
const shoot = (points, w, line) => { const l = trace(points, 2); const d = shapes([ribbon(l, (s) => mix(w, w * 0.6, s))]); return { ground: d, paint: cell(d, 0.24, line * 0.85) }; };
const lobe = (p, deg, long, line, tone = 0.24) => { const e = go(p, deg, long); const [a, b] = [go(go(p, deg, long * 0.5), deg + 90, long * 0.34), go(go(p, deg, long * 0.5), deg - 90, long * 0.34)]; const d = blade(p, a, e, b); return { ground: d, paint: [cell(d, tone, line * 0.85), draw(flow([[p, go(p, deg, long * 0.82)]]), line * 0.55, 0.8)] }; };
/** The four of them, `x`: where each stands on the ground at height y(x) */
const growing = ([a, b, c, d], y, z, line, fine) => [
  shoot([[a - 6 * z, y(a) + 3 * z], [a - 13 * z, y(a) + 8 * z], [a - 11 * z, y(a) + 14 * z]], 2.4 * z, line), seed([a, y(a) + 1 * z], z, line),
  shoot([[b, y(b) + 3 * z], [b - 1 * z, y(b) - 11 * z], [b + 6 * z, y(b) - 17 * z], [b + 11 * z, y(b) - 11 * z]], 3 * z, line), lobe([b + 10 * z, y(b) - 12 * z], 76, 13 * z, line),
  shoot([[c, y(c) + 3 * z], [c + 2 * z, y(c) - 12 * z], [c, y(c) - 25 * z]], 3.2 * z, line), lobe([c, y(c) - 25 * z], -152, 20 * z, line), lobe([c, y(c) - 25 * z], -26, 20 * z, line),
  shoot([[d, y(d) + 3 * z], [d - 3 * z, y(d) - 20 * z], [d + 1 * z, y(d) - 42 * z]], 3.8 * z, line), lobe([d - 2 * z, y(d) - 22 * z], -166, 20 * z, line), lobe([d - 2 * z, y(d) - 22 * z], -12, 19 * z, line),
  leaf([d + 1 * z, y(d) - 42 * z], -78, 25 * z, { q: 0.96 }, line, fine),
];

/** The furrow: a low ridge of loose earth, y(x) its top */
const earth = (x0, x1, y, deep, any, line, n) => { const top = trace(steps(Math.round((x1 - x0) / 9), x0, x1).map((x) => [x, y(x) + mix(-1.3, 1.3, any())]), 2); return { paint: [draw(flow([top], { corner: 50 }), line), draw(flow(times(n, () => { const x = mix(x0 + 6, x1 - 20, any()); const w = mix(8, 26, any()); const q = mix(5, deep, any()); return steps(5, x, Math.min(x1, x + w)).map((a) => [a, y(a) + q + 1.2 * Math.sin(a * 0.12)]); })), line * 0.6, 0.7)] }; };

export const wide = () => {
  const any = chance(31);
  const line = 1.05;
  const y = (x) => 573 - 4.5 * Math.sin((x + 250) / 31) + (x + 120) * 0.012;
  const v = stem([[-28, 580], [-18, 520], [-38, 440], [-16, 350], [-34, 262], [-14, 172], [-36, 88], [-94, 34], [-166, 22], [-240, 44], [-312, 30], [-384, 52], [-452, 42], [-520, 62], [-580, 56], [-622, 70]], 9, 1.6, line);
  // a side shoot that carries the second fruit
  const w = stem([[-22, 312], [-58, 296], [-104, 300], [-146, 318], [-176, 312], [-204, 326]], 4.4, 1.4, line);
  const pale = { tone: 0.06 };
  return onPage(WIDE, [
    leaves(v, [[0.31, -1, 60, 34, 66, pale], [0.415, -1, 62, 50, 70, pale], [0.5, -1, 88, 40, 58, pale], [0.625, 1, 62, 24, 42, pale]], line, true),
    tendril(w.at(1).p, 160, 62, 2.2, -1, line, 1.3), tendril(v.at(0.115).p, 196, 104, 2.5, 1, line), tendril(v.at(0.715).p, 128, 84, 2.4, -1, line, 1.4), tendril(v.at(0.865).p, 140, 60, 2.2, -1, line, 1.2), tendril(v.at(1).p, 168, 44, 1.7, 1, line, 1.2),
    leaves(v, [[0.13, -1, 66, 50, 80], [0.23, 1, 40, 18, 58], [0.36, -1, 80, 56, 84], [0.455, -1, 84, 38, 62], [0.585, 1, 78, 24, 44]], line, true),
    leaves(w, [[0.5, 1, 74, 16, 42], [0.86, 1, 60, 12, 28]], line, true), w, hanging(w, 0.68, [-148, 350], 0.92, 4, any, line),
    hanging(v, 0.578, [-176, 58], 1.12, 3, any, line), hanging(v, 0.735, [-306, 62], 0.6, -4, any, line), hanging(v, 0.862, [-452, 60], 0.34, 5, any, line),
    leaves(v, [[0.55, 1, 78, 20, 48], [0.615, -1, 66, 18, 38], [0.665, 1, 66, 24, 44], [0.7, -1, 70, 14, 32], [0.76, 1, 62, 20, 37], [0.8, -1, 72, 16, 31], [0.845, 1, 60, 16, 29], [0.9, -1, 66, 12, 23], [0.94, 1, 58, 10, 20], [0.975, -1, 60, 8, 14]], line, true),
    bloom(v, 0.575, [-196, 5], 15, -80, line), bloom(w, 0.42, [-120, 266], 17, -100, line), bloom(v, 0.815, add(v.at(0.822).p, [-2, 24]), 9.5, 80, line), v,
    earth(-250, 8, y, 22, any, line, 26), growing([-222, -186, -146, -104], y, 0.94, line, true),
  ], [thinning(-190, -620, 0.28)]);
};

export const middle = () => {
  const any = chance(311);
  const line = 0.92;
  const y = () => -1;
  const v = stem([[-24, 2], [-17, -34], [-31, -72], [-16, -112], [-30, -148], [-68, -170], [-116, -168], [-162, -152], [-208, -160], [-254, -148], [-300, -154], [-346, -146], [-392, -150]], 5.6, 1.2, line);
  const pale = { tone: 0.06 };
  return onPage(MIDDLE, [
    leaves(v, [[0.24, -1, 60, 20, 36, pale], [0.44, 1, 64, 12, 24, pale]], line, false),
    tendril(v.at(0.17).p, 200, 54, 2.3, 1, line, 1.2), tendril(v.at(0.64).p, 130, 46, 2.2, -1, line, 1.1), tendril(v.at(1).p, 176, 30, 1.6, 1, line, 1),
    leaves(v, [[0.075, -1, 68, 26, 40], [0.31, -1, 74, 26, 40]], line, true),
    hanging(v, 0.5, [-124, -150], 0.8, 3, any, line), hanging(v, 0.67, [-216, -144], 0.44, -4, any, line), hanging(v, 0.84, [-312, -140], 0.24, 5, any, line),
    leaves(v, [[0.4, 1, 60, 8, 26], [0.415, -1, 84, 16, 34], [0.545, -1, 62, 10, 25], [0.6, 1, 62, 10, 24], [0.72, 1, 62, 10, 21], [0.77, -1, 70, 9, 18], [0.87, 1, 60, 8, 16], [0.92, -1, 62, 7, 13], [0.965, 1, 58, 5, 9]], line, false),
    bloom(v, 0.545, [-150, -178], 9, -80, line * 0.9), v, growing([-196, -170, -141, -110], y, 0.66, line, false),
  ], [thinning(-150, -390, 0.35)]);
};

/** On a phone the vine reaches in from the window's edge with its fruit */
export const small = () => {
  const any = chance(312);
  const line = 0.8;
  const v = stem([[8, -6], [-22, -22], [-58, -18], [-94, -6], [-128, -18], [-164, -12], [-198, -20], [-228, -16]], 4.6, 1.1, line);
  const pale = { tone: 0.06 };
  return onPage(SMALL, [
    leaves(v, [[0.17, -1, 78, 10, 32, pale]], line, false), tendril(v.at(0.56).p, 130, 34, 2.1, -1, line, 1), tendril(v.at(1).p, 176, 20, 1.5, 1, line, 0.9),
    hanging(v, 0.24, [-50, -8], 0.62, 3, any, line), hanging(v, 0.5, [-112, -2], 0.36, -4, any, line),
    leaves(v, [[0.09, -1, 84, 16, 34], [0.3, 1, 72, 8, 24], [0.385, -1, 74, 9, 23], [0.45, 1, 60, 8, 18], [0.63, 1, 60, 7, 17], [0.7, -1, 70, 7, 15], [0.8, 1, 60, 6, 13], [0.88, -1, 62, 6, 11], [0.95, 1, 58, 4, 8]], line, false),
    bloom(v, 0.36, [-84, 16], 8, -80, line * 0.9), v,
  ], [thinning(-90, -240, 0.35)]);
};
