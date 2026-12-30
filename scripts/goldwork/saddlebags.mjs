/**
 * An entry of an index, where all the places of one word are gathered. "Wisdom is his own lost camel that he seeks, his own
 * missing saddlebags about which he inquires" (Nahj al-Balāghah, Oration 180). A camel saddle of the Arabs, set down on the
 * sand, and on it the bags, woven in bands as the women of the tents weave them; the halter lies empty.
 */
import { add, between, cell, draw, f, flow, go, group, lift, mix, picture, ribbon, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable } from './bands.mjs';
import { tassel } from './keys.mjs';
import { vessel } from './vessels.mjs';

/** A cloth woven in bands: put(u, v) lays 0..1 across and 0..1 down on it. Each band: [from, to, how many figures, kind] */
function woven(put, bands, line, n = 24) {
  const thin = line * 0.72;
  const strip = (v0, v1) => straight([...steps(n).map((u) => put(u, v0)), ...steps(5, v0, v1).slice(1, -1).map((v) => put(1, v)), ...steps(n, 1, 0).map((u) => put(u, v1)), ...steps(5, v1, v0).slice(1, -1).map((v) => put(0, v))], true);
  const at = (v0, v1) => (u, t) => put(u, mix(v0, v1, t));
  const kinds = {
    stripe: (p, k, v0, v1) => cell(strip(v0, v1), 0.46, thin * 0.8),
    pale: (p, k, v0, v1) => cell(strip(v0, v1), 0.06, thin * 0.8),
    // "horses' teeth": triangles, dark ones from above between light ones from below
    teeth: (p, k, v0, v1) => cell(strip(v0, v1), 0.08, thin * 0.8) + cell(times(k, (i) => straight([p(i / k, 0), p((i + 1) / k, 0), p((i + 0.5) / k, 0.92)], true)).join(''), 0.5, thin * 0.7),
    // lozenges, one in the other, and between them the halves of others
    lozenges: (p, k, v0, v1) => {
      const one = (c, w, h) => straight([p(c - w, 0.5), p(c, 0.5 - h), p(c + w, 0.5), p(c, 0.5 + h)], true);
      const mids = times(k, (i) => (i + 0.5) / k);
      const half = (c, top, w, h) => { const [a, b] = [Math.max(0, c - w), Math.min(1, c + w)]; return straight([p(a, top), p(b, top), p(Math.min(1, Math.max(0, c)), top ? 1 - h : h)], true); };
      return cell(strip(v0, v1), 0.2, thin * 0.8) + cell(mids.map((c) => one(c, 0.5 / k, 0.5)).join(''), 0.03, thin * 0.8) + cell(mids.map((c) => one(c, 0.34 / k, 0.34)).join(''), 0.5, thin * 0.7) + cell(mids.map((c) => one(c, 0.17 / k, 0.17)).join(''), 0.05, thin * 0.7)
        + cell(times(k + 1, (i) => half(i / k, 0, 0.22 / k, 0.22) + half(i / k, 1, 0.22 / k, 0.22)).join(''), 0.5, thin * 0.7);
    },
    // a zigzag, three threads deep
    zigzag: (p, k, v0, v1) => cell(strip(v0, v1), 0.05, thin * 0.8) + [0.5, 0.16, 0.5].map((g, j) => { const e = (d) => times(2 * k + 1, (i) => p(i / (2 * k), (i % 2 ? 0.08 : 0.6) + d)); const [a, b] = [j * 0.12, j * 0.12 + 0.12]; return cell(straight([...e(a), ...e(b).reverse()], true), g, thin * 0.6); }).join(''),
  };
  return bands.map(([v0, v1, k, kind]) => kinds[kind](at(v0, v1), k, v0, v1)).join('');
}

/** One of the saddle's two horns, turned from wood: from its foot at 0, 0 upwards */
const horn = (z, line, fine) => vessel({
  line, k: 0.2, tone: 0.12,
  knots: [[122, 1.6], [119, 7], [111, 12.6], [101, 11], [94, 6], [90, 8.6], [85, 6.4], [72, 8], [50, 11.4], [26, 12.4], [0, 13]].map((q) => q.map((v) => v * z)),
  dress: ({ ruled, petals }) => fine ? [petals(9, 98 * z, 116 * z, 0.4, 0.08), ruled(90 * z, 5 * z, 0.5), ruled(78 * z, 2.6 * z), ruled(46 * z, 4 * z, 0.5), ruled(38 * z, 2.6 * z)] : [ruled(90 * z, 8 * z, 0.5), ruled(46 * z, 7 * z, 0.5)],
});

/** The saddle with its bags, the middle of the ground under it at 0, 0; z times its size, which is 246 wide and 292 high */
function load(z, line, fine = true) {
  const thin = line * 0.72;
  const P = ([x, y]) => [x * z, y * z];
  const out = { ground: [], paint: [] };
  // the ends of the boards the saddle stands on, crossed under each horn; the far ones are darker
  for (const [a, b, w, v] of [[[-66, -150], [-44, -12], 14, 0.46], [[66, -150], [44, -12], 14, 0.46], [[-78, -170], [-114, 0], 17, 0.24], [[78, -170], [114, 0], 17, 0.24]]) {
    const l = [P(a), P(b)];
    const d = shapes([ribbon(l, w * z)], { corner: 20 });
    out.ground.push(d);
    out.paint.push(cell(d, v, line));
    if (fine) out.paint.push(draw([-0.22, 0.16].map((o) => straight([add(between(...l, 0.1), [w * z * o, 0]), add(between(...l, 0.95), [w * z * o, 0])])).join(''), thin * 0.8));
  }
  for (const q of [-1, 1]) {
    const h = horn(z, line, fine);
    const t = `transform='translate(${f(q * 84 * z)} ${f(-168 * z)}) rotate(${q * 5})'`;
    out.ground.push({ d: h.ground, t });
    out.paint.push(group(t, [h.paint].flat(9).join('')));
  }
  // the cloth that joins the two bags: it lies in the seat between the horns
  const over = (u, v) => P([mix(-74, 74, u) * mix(1, 1.05, v), mix(-222 + 20 * Math.sin(Math.PI * u), -172 + 6 * Math.sin(Math.PI * u), v)]);
  const seat = straight([...steps(20).map((u) => over(u, 0)), ...steps(20, 1, 0).map((u) => over(u, 1))], true);
  out.ground.push(seat);
  out.paint.push(woven(over, fine ? [[0, 0.14, 1, 'stripe'], [0.14, 0.42, 13, 'teeth'], [0.42, 0.52, 1, 'stripe'], [0.52, 1, 10, 'zigzag']] : [[0, 0.3, 1, 'stripe'], [0.3, 1, 6, 'teeth']], line), draw(seat, line));
  // the bag: heavy, it bellies out, and its lower edge sags
  const bag = (u, v) => { const w = 108 + 11 * Math.sin(Math.PI * v ** 0.8); return P([mix(-w, w, u), mix(-174 + 5 * Math.sin(Math.PI * u), -46 + 11 * Math.sin(Math.PI * u), v)]); };
  const edge = straight([...steps(24).map((u) => bag(u, 0)), ...steps(20).map((v) => bag(1, v)), ...steps(24, 1, 0).map((u) => bag(u, 1)), ...steps(20, 1, 0).map((v) => bag(0, v))], true);
  // its tassels, on plaited cords, down to the sand
  const n = fine ? 9 : 5;
  const hung = times(n, (i) => bag((i + 0.5) / n, 0.98));
  const t = tassel(fine ? 54 : 40, (fine ? 0.74 : 1.1) * z, thin);
  out.ground.push(...hung.map((p) => ({ d: t.ground, t: `transform='translate(${f(p[0])} ${f(p[1])})'` })));
  const tassels = hung.map((p) => group(`transform='translate(${f(p[0])} ${f(p[1])})'`, [t.paint].flat(9).join('')));
  // (in the smallest they are too small to be seen moving)
  out.paint.push(...(fine ? tassels.map((q, i) => lift(`tassel-${i}`, q)) : tassels));
  if (fine) out.moves = ([x, y]) => Object.fromEntries(hung.map((p, i) => [`tassel-${i}`, { sway: 3.6, at: add(p, [x, y]), every: 4.2 + ((i * 1.7) % 2.1), late: (i * 0.9) % 1.7 }]));
  out.ground.push(edge);
  out.paint.push(woven(bag, fine
    ? [[0, 0.05, 1, 'stripe'], [0.05, 0.15, 19, 'teeth'], [0.15, 0.19, 1, 'pale'], [0.19, 0.23, 1, 'stripe'], [0.23, 0.46, 8, 'lozenges'], [0.46, 0.5, 1, 'stripe'], [0.5, 0.63, 15, 'zigzag'], [0.63, 0.67, 1, 'stripe'], [0.67, 0.86, 10, 'lozenges'], [0.86, 0.9, 1, 'pale'], [0.9, 1, 19, 'teeth']]
    : [[0, 0.1, 1, 'stripe'], [0.1, 0.28, 8, 'teeth'], [0.28, 0.36, 1, 'stripe'], [0.36, 0.76, 4, 'lozenges'], [0.76, 0.84, 1, 'stripe'], [0.84, 1, 8, 'teeth']], line));
  // the weight in it: shade towards its sides
  out.paint.push(wash(straight([...steps(20).map((v) => bag(1, v)), ...steps(20, 1, 0).map((v) => bag(0.82 - 0.05 * Math.sin(Math.PI * v), v))], true), 0.12), wash(straight([...steps(20).map((v) => bag(0, v)), ...steps(20, 1, 0).map((v) => bag(0.05, v))], true), 0.08), draw(edge, line));
  // the lacing along its mouth
  out.paint.push(cable(steps(24).map((u) => bag(u, -0.01)), 7.4 * z, { long: 7.4 * z, ground: 0.2, rule: thin, thin: thin * 0.8 }));
  return out;
}

/** The empty halter: rope laid in rounds, `r` wide, the lowest round's middle at x, y, and its end that runs out over
 *  `end`, where it has a tassel */
function halter([x, y], r, w, line, end, { rounds = 4, k = 0.27, tuft = 0.6 } = {}) {
  const thin = line * 0.72;
  const from = 152;
  const at = (a) => { const t = (a - from) / 360; const p = go([0, 0], a, r * (1 - 0.035 * Math.sin(t * 7))); return [x + p[0], y - w * 0.66 * t + p[1] * k]; };
  const loops = times(rounds, (i) => steps(70, from + i * 360, from + (i + 1) * 360).map(at));
  const tail = trace([at(from), ...end], 2.5);
  const rope = (l) => cable(l, w, { long: w * 1.25, ground: 0.24, rule: thin, thin: thin * 0.85 });
  const q = tassel(50, tuft, thin);
  const [a, b] = [tail.at(-4), tail.at(-1)];
  const t = `transform='translate(${f(b[0])} ${f(b[1])}) rotate(${f((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90)})'`;
  // tied together where the rounds begin and end
  const ties = [-6, 7].map((d) => shapes([ribbon(trace([add(at(from + d), [-w * 0.2, w * 0.7]), add(at(from + d), [-w * 0.5, 0]), add(at(from + d + rounds * 360), [-w * 0.3, -w * 0.2]), add(at(from + d + rounds * 360), [w * 0.7, -w * 0.5])], 1.5), w * 0.5)]));
  return { ground: [...[...loops, tail].map((l) => shapes([ribbon(l, w)])), { d: q.ground, t }], paint: [group(t, [q.paint].flat(9).join('')), rope(tail), loops.map(rope), cell(ties.join(''), 0.5, thin)] };
}

/** The sand: [x0, x1, y] and how much it swells */
const sand = (list, w) => draw(flow(list.map(([a, b, y, s = 2]) => trace([[a, y], [mix(a, b, 0.3), y - s], [mix(a, b, 0.62), y - s * 0.2], [b, y - s * 0.6]], 5))), w, 0.85);

function scene(frame, things, extra, veils) {
  const [load, at] = things[0];
  const layer = (g, t) => [g].flat(9).map((q) => (typeof q === 'string' ? `<path ${t} d='${q}'/>` : `<g ${t}><path ${q.t} d='${q.d}'/></g>`)).join('');
  return {
    moves: load.moves?.(at),
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${things.map(([q, [x, y]]) => layer(q.ground, `transform='translate(${f(x)} ${f(y)})'`)).join('')}</svg>`,
    gold: picture(frame, [extra, things.map(([q, [x, y]]) => group(`transform='translate(${f(x)} ${f(y)})'`, [q.paint].flat(9).join('')))], { veils }),
  };
}

/** For a wide window: in the margin beside the entries, and the end of the halter in the room below them; 0, 0 is the
 *  page's foot at the window's right edge */
export const wide = () => scene([-640, -300, 640, 302], [
  [load(1, 1.05), [-146, -6]],
  [halter([0, 0], 36, 6.4, 1, [[-70, 13], [-108, 4], [-156, 11], [-208, 3], [-250, 9]]), [-318, -17]],
], sand([[-300, -30, -1.6, 3], [-430, -290, -3, 2], [-600, -470, -2, 2]], 0.8), [{ from: [-330, 0], to: [-620, 0], stops: [[0, 1], [1, 0.4]] }]);

/** Where there is less room, below a few entries */
export const middle = () => scene([-330, -176, 330, 178], [
  [load(0.58, 0.9), [-86, -4]],
  [halter([0, 0], 23, 4.4, 0.8, [[-42, 7], [-62, 2], [-88, 6], [-114, 2]], { tuft: 0.42 }), [-192, -11]],
], sand([[-180, -16, -1.2, 2], [-262, -172, -2, 1.4], [-322, -280, -1.4, 1.2]], 0.7), [{ from: [-190, 0], to: [-325, 0], stops: [[0, 1], [1, 0.45]] }]);

/** Below many entries: in the page's last margin */
export const small = () => scene([-200, -48, 200, 50], [
  [load(0.158, 0.56, false), [-30, -1]],
  [halter([0, 0], 11, 2.4, 0.5, [[-20, 3.4], [-34, 1], [-50, 3], [-64, 1.4]], { tuft: 0.24, rounds: 3 }), [-72, -5]],
], sand([[-60, -2, -0.7, 1], [-150, -66, -0.8, 1]], 0.55), [{ from: [-70, 0], to: [-160, 0], stops: [[0, 1], [1, 0.5]] }]);
