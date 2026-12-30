/**
 * "Begin your journey", at the end of the introduction. "So where do you go, and how are you deluded, when banners
 * are raised, waymarks are clear, and beacons are lit?" (Nahj al-Balāghah, Oration 84). A beacon at the window's
 * edge, of the kind that stood along the road of the pilgrims from Kufa to Mecca: a tower of patterned brick with
 * its light above, a banner on its gallery, and cairns by the road, which goes on under the words and is lost.
 */
import { add, beside, cell, chance, draw, f, fill, flow, group, lift, mix, picture, ribbon, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { hatched, plain, plait, star } from './bands.mjs';
import { finial, rock } from './build.mjs';
import { light } from './lamp.mjs';
import { turned } from './vessel.mjs';

/** Seen from the ground: at its foot the courses lie level, and higher up they bend like arches */
const seen = (y) => mix(0.04, -0.2, Math.min(1, -y / 340));

/** The tower, z times its size: 352 high, the middle of its foot at 0, 0 */
function tower(z, { line = 1.1, columns = 10, rows = 6 } = {}) {
  const thin = line * 0.72;
  const fine = line * 0.55;
  const part = (knots) => turned(knots.map(([y, r]) => [-y * z, r * z]), (y) => seen(y / z));
  const base = part([[58, 45], [30, 46.5], [10, 48], [0, 53]]);
  const shaft = part([[204, 29], [130, 34], [66, 39.5]]);
  const upper = part([[290, 17.5], [262, 19.5], [240, 21]]);
  const lantern = part([[332, 13], [304, 13.6]]);
  const flare = (h0, r0, h1, r1) => part([[h1, r1], [mix(h0, h1, 0.55), mix(r0, r1, 0.62)], [h0, r0]]);
  const [low, high] = [flare(214, 30, 227, 41), flare(293, 18.4, 303, 26.5)];
  const Y = (h) => -h * z;
  const whole = (p) => shapes([p.outline()]);
  // a band round it, from one height and radius to another, cut off along its sides
  let belts = 0;
  const belt = (kind, h0, r0, h1, r1, long) => { const q = part([[h1, r1], [h0, r0]]); const id = `b${(belts += 1)}`; return `<clipPath id='${id}'><path d='${whole(q)}'/></clipPath>` + group(`clip-path='url(#${id})'`, kind(q.ring(Y((h0 + h1) / 2)), (h1 - h0) * z * 1.04, { turned: true, long: long * z, rule: fine, thin: fine })) + draw(whole(q), thin); };
  const hoop = (r, h0, h1, v) => { const q = part([[h1, r], [h0, r]]); return cell(whole(q), v, thin); };

  /* brick laid in lozenges: two sets of courses that climb round the shaft; every other row of them stands out */
  const cellAt = (i, j) => { const [h0, dh, da] = [66, 138 / rows, 360 / (2 * columns)]; return [[i, j], [i + 1, j + 0.5], [i, j + 1], [i - 1, j + 0.5]].map(([a, b]) => shaft.at(a * da, Y(h0 + b * dh))); };
  const net = times(rows + 1, (j) => j - 0.5).flatMap((j) => times(columns + 1, (i) => i - columns / 2).flatMap((i) => [[i, j]])).filter(([i]) => Math.abs(i) * (360 / (2 * columns)) < 96);
  const lozenge = ([i, j], k) => { const c = cellAt(i, j); const m = [c.reduce((s, p) => s + p[0], 0) / 4, c.reduce((s, p) => s + p[1], 0) / 4]; return straight(c.map((p) => [mix(m[0], p[0], k), mix(m[1], p[1], k)]), true); };
  const [rowA, rowB] = [net.filter(([i]) => (i + columns / 2) % 2 === 0), net.filter(([i]) => (i + columns / 2) % 2 !== 0).map(([i, j]) => [i, j + 0.5])];

  /* the courses of the foot, and its door */
  const courses = steps(4, 8, 55).slice(1, -1);
  const joints = steps(4, 8, 55).slice(0, -1).flatMap((h, j) => times(9, (i) => -80 + i * 20 + (j % 2 ? 10 : 0)).filter((a) => Math.abs(a) < 88).map((a) => straight([base.at(a, Y(h)), base.at(a, Y(h + 11.75))])));
  const arch = (p, deg, h0, h1, half) => { const side = (q) => trace([[q * half, mix(h0, h1, 0.5)], [q * half * 0.82, mix(h0, h1, 0.76)], [q * half * 0.4, mix(h0, h1, 0.92)], [0, h1]], 1).map(([a, h]) => p.at(deg + a, Y(h))); return [p.at(deg - half, Y(h0)), ...side(-1), ...side(1).reverse().slice(1), p.at(deg + half, Y(h0))]; };
  const niches = (p, n, h0, h1, half) => times(n, (i) => -90 + (180 * (i + 0.5)) / n).map((a) => arch(p, a, h0, h1, half));

  const dome = (() => { const r = (t) => 14.5 * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + 0.18 * Math.sin(Math.PI * Math.min(1, t * 1.5))) * (1 - 0.12 * t); const at = (a, t) => [Math.sin((a * Math.PI) / 180) * r(t) * z, Y(337 + 17 * t + (t > 0.8 ? 16 * (t - 0.8) ** 2 : 0)) + r(t) * z * -0.2 * Math.cos((a * Math.PI) / 180) * (1 - t)]; return { line: (a) => steps(20).map((t) => at(a, t)), foot: steps(24, 90, -90).map((a) => at(a, 0)) }; })();

  const paint = [
    // the foot
    cell(whole(base), 0.16, line), draw(flow(courses.map((h) => base.ring(Y(h)))), fine), draw(joints.join(''), fine), cell(whole(part([[8, 48.4], [0, 53]])), 0.36, line),
    cell(shapes([arch(base, -14, 8, 47, 21)]), 0.34, thin), cell(shapes([arch(base, -14, 8, 40, 15.5)]), 0.92, thin),
    // the shaft
    cell(whole(shaft), 0.07, line),
    `<clipPath id='s'><path d='${whole(shaft)}'/></clipPath>`,
    group("clip-path='url(#s)'", draw(rowA.map((c) => lozenge(c, 1)).join('') + rowB.map((c) => lozenge(c, 1)).join(''), fine), fill(rowA.map((c) => lozenge(c, 0.74)).join(''), 0.5), fill(rowB.map((c) => lozenge(c, 0.36)).join(''), 0.42), wash(shapes([[...shaft.side(1), ...shaft.side(1).reverse().map(([x, y]) => [x * 0.45, y])]]), 0.1)),
    draw(whole(shaft), line),
    belt(plait, 57, 45.4, 68, 41.4, 12), belt(hatched, 203, 30.4, 213, 30.4, 9),
    // the gallery
    cell(whole(low), 0.12, thin), low.tongues(11, Y(214), Y(227)).map((d, i) => cell(d, i % 2 ? 0.08 : 0.4, fine)).join(''),
    hoop(41.5, 227, 230.5, 0.4), belt(plait, 230.5, 40, 242.5, 40, 10), hoop(41.5, 242.5, 246, 0.42),
    // the upper shaft, with blind arches
    cell(whole(upper), 0.1, line), draw(whole(upper), line), cell(shapes(niches(upper, 7, 250, 282, 9.5)), 0.34, fine), hoop(18.6, 286, 291, 0.42),
    cell(whole(high), 0.12, thin), high.tongues(9, Y(293), Y(303)).map((d, i) => cell(d, i % 2 ? 0.08 : 0.4, fine)).join(''), hoop(27, 303, 306.5, 0.42),
    // the lantern: what is open is full of light
    cell(whole(lantern), 0.2, line), cell(shapes(niches(lantern, 5, 308, 329, 13)), 1, fine), hoop(16, 332, 336, 0.42),
    cell(shapes([[...dome.line(-90), ...dome.line(90).reverse(), ...dome.foot]]), 0.2, line), draw(flow([-58, -28, 0, 28, 58].map(dome.line)), fine),
    finial([0, Y(353.6)], 6 * z, 13 * z, thin),
  ];
  return { paint: paint.join(''), ground: [base, shaft, low, upper, high, lantern].map(whole).join('') + shapes([[...dome.line(-90), ...dome.line(90).reverse()]]) + whole(part([[246, 41.5], [227, 41.5]])), light: [0, Y(319)], gallery: (x) => [x * z, Y(246)], top: (x) => [x * z, Y(306)] };
}

/** A banner on its pole: the pole's foot at `at`; it blows to the left, `long` out and `wide` high */
function banner(at, pole, long, wide, line = 1) {
  const thin = line * 0.72;
  const top = add(at, [0, -pole]);
  const sway = (u) => Math.sin(u * 5.2) * wide * 0.2 * u ** 0.7;
  const p = (u, v) => [top[0] - u * long, top[1] + 3 + sway(u) + (v + (u * 0.16 * (0.5 - v))) * wide];
  const l = (v, a = 0, b = 1) => steps(24, a, b).map((u) => p(u, v));
  const cloth = [...l(0), p(0.8, 0.5), ...l(1).reverse()];
  return {
    ground: shapes([cloth]),
    // it stirs about its pole
    move: { sway: 2.4, at: add(top, [0, 3 + wide / 2]), every: 4.6 },
    paint: draw(straight([at, top]), line * 2.2) + draw(straight([at, top]), line * 0.8, 0.2) + lift('banner', cell(shapes([cloth]), 0.24, line) + plain(l(0.13, 0, 0.93), wide * 0.13, { gold: 0.5, rule: thin }) + plain(l(0.87, 0, 0.93), wide * 0.13, { gold: 0.5, rule: thin }) + hatched([p(0.06, 0.22), p(0.06, 0.78)], wide * 0.2, { long: wide * 0.28, rule: thin, thin: thin * 0.8 }) +
      cell(star(wide * 0.2, ([a, b]) => add(p(0.4, 0.5), [a, b])), 0.06, thin) + cell(star(wide * 0.1, ([a, b]) => add(p(0.4, 0.5), [a, b])), 0.7, thin)) + finial(add(top, [0, 1]), wide * 0.14, wide * 0.3, thin),
  };
}

/** A cairn, the pile of stones that marks a way through the desert: flat stones laid on one another, h high, with one
 *  stood up on top; the middle of its foot is at `at` */
function cairn([x, y], h, seed, line = 1) {
  const any = chance(seed);
  const stone = (l, r, b, t) => rock(l, r, b, t, any, ([u, v]) => [x + u, y - v]);
  const rows = [[0, 0.21, 0.62, 3], [0.2, 0.39, 0.5, 2], [0.38, 0.55, 0.36, 2], [0.54, 0.69, 0.23, 1]];
  const stones = rows.flatMap(([b, t, w, n], j) => {
    const cut = [0, ...times(n - 1, (i) => (i + 1) / n + (any() - 0.5) * 0.26), 1].map((u) => (mix(-w, w, u) + (j % 2 ? 0.03 : -0.03)) * h);
    return times(n, (i) => ({ d: stone(cut[i] + 0.012 * h, cut[i + 1] - 0.012 * h, b * h, (t - 0.03 * any()) * h), v: 0.1 + 0.32 * any() }));
  });
  const [u, v] = [0.66 * h, h];
  stones.push({ d: shapes([[[-0.08, u], [-0.11, mix(u, v, 0.5)], [-0.045, v * 0.985], [0.05, v], [0.1, mix(u, v, 0.55)], [0.075, u]].map(([a, c]) => [x + a * h, y - c])], { corner: 12 }), v: 0.3 });
  return { ground: stones.map((q) => q.d).join(''), paint: stones.map((q) => cell(q.d, q.v, line * 0.8)).join('') };
}

/** The road, along `line`, `w0` broad where it begins and `w1` where it is lost; and the ridges behind it */
function road(line, w0, w1, ridges, thin) {
  const l = trace(line, 4);
  const w = (s) => mix(w0, w1, s ** 0.8);
  const at = (q) => beside(l, (s) => q * w(s));
  return draw(flow(ridges.map((r) => trace(r, 5))), thin * 0.8) + fill(shapes([ribbon(l, w)]), 0.1) + draw(flow([at(0.5), at(-0.5)]), thin * 1.4) + draw(flow([at(0.24), at(-0.2)]), thin * 0.7);
}

const at = ([x, y], ...inner) => group(`transform='translate(${f(x)} ${f(y)})'`, ...inner);
function scene(frame, { foot, z, line, rays, r, flag, stones, way, veils, columns, rows }) {
  const t = tower(z, { line, columns, rows });
  const b = banner(flag.on(t), ...flag.size, line);
  const s = stones.map(([p, h], i) => cairn(p, h, 7 + i, line));
  const [x, y, w, h] = frame;
  const lit = add(foot, t.light);
  return {
    moves: { light: { breathe: 0.5, every: 6 }, banner: { ...b.move, at: add(foot, b.move.at) } },
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${w}' height='${h}'><path transform='translate(${foot.join(' ')})' d='${t.ground}${b.ground}'/>${s.map((q) => `<path d='${q.ground}'/>`).join('')}</svg>`,
    gold: picture(frame, [
      lift('light', `<circle cx='${f(lit[0])}' cy='${f(lit[1])}' r='${f(r * 4)}' fill='url(#g)' stroke='none'/>`, light(lit, r, rays)),
      road(...way, line * 0.72), s.map((q) => q.paint).join(''), at(foot, b.paint, t.paint),
    ], { veils, defs: `<radialGradient id='g'><stop stop-color='#fff' stop-opacity='.34'/><stop offset='.45' stop-color='#fff' stop-opacity='.1'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient>` }),
  };
}

const hill = (a, c, wide) => Math.exp(-(((a - c) / wide) ** 2));

/** For a wide window; 0, 0 is the section's foot at the window's right edge, and it is 394 high */
export const wide = () =>
  scene([-1000, -450, 1000, 452], {
    foot: [-172, -34], z: 0.91, line: 1.1, r: 26,
    rays: { from: 142, to: 398, every: 6, needle: 2.4, reach: (a) => 26 + 150 * hill(a, 196, 26) + 60 * hill(a, 262, 34) + 70 * hill(a, 336, 26) },
    flag: { on: (t) => t.gallery(-37), size: [66, 74, 33] },
    stones: [[[-322, -36], 25], [[-526, -31], 36], [[-800, -13], 48]],
    way: [[[-158, -33], [-206, -27], [-282, -22], [-392, -25], [-508, -19], [-650, -9], [-820, -5], [-1010, -4]], 11, 40, [[[0, -46], [-90, -37], [-190, -36], [-300, -40], [-430, -37], [-560, -29], [-700, -24]], [[0, -28], [-80, -20], [-170, -14], [-280, -10], [-400, -4]], [[-470, -39], [-600, -45], [-740, -40], [-900, -28]]]],
    veils: [{ from: [-330, 0], to: [-1000, 0], stops: [[0, 1], [0.35, 0.66], [0.7, 0.3], [1, 0]] }],
  });

/** On a tablet; the section is 330 high there */
export const middle = () =>
  scene([-720, -376, 720, 378], {
    foot: [-88, -28], z: 0.79, line: 1, r: 23, columns: 8, rows: 5,
    rays: { from: 142, to: 398, every: 7, needle: 2.2, reach: (a) => 20 + 96 * hill(a, 200, 24) + 50 * hill(a, 262, 34) + 40 * hill(a, 336, 26) },
    flag: { on: (t) => t.gallery(-37), size: [54, 58, 27] },
    stones: [[[-196, -28], 22], [[-352, -23], 30], [[-560, -10], 38]],
    way: [[[-78, -27], [-116, -22], [-178, -18], [-262, -20], [-350, -14], [-460, -7], [-590, -4], [-730, -3]], 9, 30, [[[0, -37], [-60, -30], [-140, -30], [-230, -33], [-330, -28], [-430, -21]], [[0, -22], [-60, -15], [-140, -10], [-220, -4]], [[-330, -30], [-440, -35], [-560, -28]]]],
    veils: [{ from: [-190, 0], to: [-720, 0], stops: [[0, 1], [0.35, 0.6], [0.7, 0.3], [1, 0]] }],
  });

/** On a phone half of it stands at the window's edge, beside the ends of the lines */
export const small = () =>
  scene([-390, -370, 390, 372], {
    foot: [1, -24], z: 0.8, line: 1, r: 23, columns: 8, rows: 5,
    rays: { from: 150, to: 270, every: 7, needle: 2.2, reach: (a) => 16 + 84 * hill(a, 204, 15) + 34 * hill(a, 244, 20) },
    flag: { on: (t) => t.gallery(-37), size: [22, 17, 15] },
    stones: [[[-84, -22], 22], [[-214, -15], 29]],
    way: [[[2, -23], [-26, -18], [-70, -14], [-128, -15], [-190, -10], [-262, -5], [-400, -3]], 9, 24, [[[0, -30], [-40, -25], [-100, -25], [-170, -26], [-240, -20]], [[0, -14], [-40, -10], [-90, -6], [-130, -2]]]],
    // the end of the title, where it reaches that far, lies over the banner
    veils: [{ from: [-110, 0], to: [-390, 0], stops: [[0, 1], [0.4, 0.6], [1, 0]] }, { c: [-128, -250], r: [86, 46], stops: [[0, 0.24], [0.62, 0.3], [1, 1]] }],
  });
