/**
 * Get in touch. "Offer hospitality in it to guests, use it to foster ties with kin" (Nahj al-Balāghah, Oration 207, of a
 * house that is too large for one man). What an Arab house sets before whoever comes to its door: a coffee pot, its
 * beak turned to the guest, and small cups, poured, on an engraved tray. The tray is cut off by the window's edge.
 */
import { add, beside, cell, draw, f, fill, flow, go, group, lift, mix, picture, ribbon, shapes, steps, times, trace, wash } from './tools.mjs';
import { cable, fronds, hatched, plain, plait, star } from './bands.mjs';
import { flatten } from './build.mjs';
import { arm, vessel } from './vessels.mjs';
import { turned } from './vessel.mjs';
import { woven } from './weave.mjs';

const ring = (r, n = 90) => steps(n, 0, 360).map((a) => go([0, 0], a, r));

/** The pot, its foot's middle at 0, 0, its beak to the left; z times its size, which is 198 high */
function pot(z, line) {
  const thin = line * 0.72;
  const at = (p) => p.map(([x, y]) => [x * z, y * z]);
  const beak = shapes([[...trace(at([[-18, -92], [-34, -93], [-55, -104], [-74, -126], [-93, -141]]), 1.5), ...trace(at([[-93, -141], [-76, -140], [-52, -136], [-24, -131]]), 1.5)]], { corner: 30 });
  // the plate that covers the back half of the beak
  const cover = shapes([[...trace(at([[-62, -138.4], [-50, -145], [-36, -143.6], [-24, -136]]), 1.5), ...trace(at([[-24, -131], [-44, -135], [-62, -138.4]]), 1.5)]], { corner: 30 });
  const inner = [trace(at([[-22, -99], [-37, -100], [-55, -110.5], [-72, -129], [-82, -136.6]]), 1.5), trace(at([[-23, -106], [-37, -107], [-52, -115], [-66, -130]]), 1.5)];
  const vein = trace(at([[-24, -121], [-40, -121.6], [-56, -128]]), 1.5);
  const body = vessel({
    line, k: 0.15,
    knots: [[130, 27], [124, 25], [112, 21.4], [100, 20], [91, 21.4], [79, 30], [62, 45], [44, 52.6], [26, 49], [12, 39.6], [5, 36], [0, 41]].map((q) => q.map((n) => n * z)),
    behind: (v, t) => [
      arm(at([[20, -125], [42, -135], [66, -126], [76, -102], [68, -74], [46, -57]]), 8.6 * z, 6 * z, t, 0.42),
      { d: beak, paint: cell(beak, 0.24, line) + draw(flow(inner), t * 0.9) + draw(flow([vein]), t * 0.8, 0.8) },
      { d: cover, paint: cell(cover, 0.42, t) },
    ],
    dress: ({ v, band, ruled, petals, sprig, thin: t2 }) => [
      petals(13, 8 * z, 24 * z, 0.34, 0.08), ruled(26 * z, 3 * z), ruled(63 * z, 3 * z), band(cable, 31 * z, 6 * z, 6 * z),
      [-62, -21, 21, 62].map((d) => sprig(d, 47 * z, 0.2 * z)).join(''),
      petals(13, 90 * z, 67 * z, 0.32, 0.06), ruled(93 * z, 4 * z, 0.5), hatched(v.ring(-108 * z), 8 * z, { turned: true, long: 11 * z, lines: 3, rule: t2, thin: 0.6 }), ruled(101 * z, 2.4 * z), ruled(115 * z, 2.4 * z), band(plait, 122.6 * z, 8 * z, 9 * z), ruled(3 * z, 4 * z, 0.5),
    ],
  });
  // the lid: a dome with leaves round it, a knop, and a point like a minaret's
  const part = (knots) => turned(knots.map(([h, r]) => [-h * z, r * z]), 0.15);
  const dome = part([[157, 6.4], [153, 11], [146, 19], [138, 25.6], [130, 29]]);
  const stack = [part([[162, 5.2], [159.5, 9], [157, 6]]), part([[177, 3], [170, 7.4], [162, 4]]), part([[180, 3], [178.4, 5], [177, 3.4]])];
  const point = shapes([[...trace(at([[-2.6, -180], [-3.4, -185], [0, -200]]), 1.2), ...trace(at([[0, -200], [3.4, -185], [2.6, -180]]), 1.2)]]);
  const all = (q) => shapes([q.outline()]);
  const knob = shapes([ring(4.4 * z, 24).map((p) => add(p, [49 * z, -141 * z]))]);
  return {
    ground: body.ground + all(dome) + stack.map(all).join('') + point + knob,
    paint: [cell(knob, 0.42, thin), body.paint, cell(all(dome), 0.12, line), cell(dome.tongues(11, -133 * z, -152 * z).join(''), 0.34, thin * 0.8), plain(dome.ring(-131 * z), 3.6 * z, { gold: 0.5, rule: thin }), draw(all(dome), line), stack.map((q, i) => cell(all(q), [0.5, 0.2, 0.5][i], thin)).join(''), cell(stack[1].tongues(5, -163 * z, -173 * z).join(''), 0.4, thin * 0.7), draw(all(stack[1]), thin), cell(point, 0.5, thin)],
  };
}

/** A cup, a third full, as good manners want it */
const cup = (z, line, light = 1) => vessel({
  line, light, k: 0.27, tone: 0.06, water: 5 * z, full: 0.62,
  knots: [[29, 19], [20, 17.4], [9, 11.6], [4, 8.4], [0, 10]].map((q) => q.map((n) => n * z)),
  dress: ({ ruled, petals }) => [petals(9, 4 * z, 15 * z, 0.32, 0.06), ruled(21.6 * z, 5.6 * z, 0.4)],
});

/** A wisp that sets out from `p` upwards, sways, and winds itself up at its end: its way is made of its turning, so that it
 *  is smooth to the last. `h`: how long; `lean`: where it drifts to, in degrees; `side`: which way it winds */
export function wisp(p, h, lean, side, sway = 34, coil = 1) {
  const n = 90;
  const [out, d] = [[p], (h * 1.12) / n];
  let [x, y] = p;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const deg = -90 + lean * t + side * sway * Math.sin(t * Math.PI * 2.7 + 0.4) * (0.45 + 0.55 * t) + side * coil * 470 * Math.max(0, (t - 0.72) / 0.28) ** 2.1;
    const step = d * (1 - 0.72 * Math.max(0, (t - 0.72) / 0.28));
    [x, y] = go([x, y], deg, step);
    out.push([x, y]);
  }
  return out;
}
/** Steam: two wisps, the second shorter */
const steam = (p, h, lean, side = 1) =>
  [wisp(add(p, [-2, 0]), h, lean, side), wisp(add(p, [3, 0]), h * 0.66, lean * 0.6, -side, 30, 0)].map((l, i) => lift(`steam${p[0]}-${i}`, fill(shapes([ribbon(l, (s) => 0.5 + 1.5 * Math.sin(Math.PI * Math.min(1, s * 0.86 + 0.06)) ** 1.1)]), 0.6))).join('');
/** Over the cups at `list` the steam wavers and thins out; q: -1 where the picture is mirrored */
const rising = (list, q = 1) => Object.fromEntries(list.flatMap(([x, y], k) => [0, 1].map((i) => [`steam${x}-${i}`, { lean: 4.4 - i, at: [q * x, y], every: 5.6 + k * 0.9 + i * 1.3, late: k * 0.8 + i * 0.5, breathe: 0.42, pulse: 6.6 + k + i * 1.7 }])));

/** The tray, `r` wide from its middle, seen with `k` of its round */
function tray(r, k, line) {
  const thin = line * 0.72;
  const flat = [
    cell(shapes([ring(r)]), 0.46, line), cell(shapes([ring(r * 0.955)]), 0.1, thin),
    plait(ring(r * 0.875), r * 0.115, { long: r * 0.13, ground: 0.03, gold: 0.42, rule: thin, thin: thin * 0.9 }), plain(ring(r * 0.795), r * 0.03, { gold: 0.44, rule: thin }),
    fronds([ring(r * 0.72)], r * 0.1, { long: r * 0.07, ground: 0.02, gold: 0.34, rule: thin * 0.9, thin: thin * 0.8 }), plain(ring(r * 0.65), r * 0.028, { gold: 0.44, rule: thin }),
    // two squares, one turned on the other, plaited into a star, and a rosette in the middle
    cell(star(r * 0.55, (p) => p), 0.18, thin * 0.8),
    woven([0, 45].map((turn) => ({ points: [0, 1, 2, 3].flatMap((i) => { const [a, b] = [i, i + 1].map((j) => go([0, 0], turn + j * 90, r * 0.52)); const c = go([0, 0], turn + (i + 2) * 90, r * 0.52); const m = (u, v, t) => [mix(u[0], v[0], t), mix(u[1], v[1], t)]; return [...steps(6, 0.5, 1).slice(0, -1).map((t) => m(a, b, t)), ...steps(6, 0, 0.5).slice(0, -1).map((t) => m(b, c, t))]; }), closed: true })), (p) => plain(p, r * 0.05, { gold: 0.06, rule: thin }), r * 0.055),
    cell(times(16, (i) => i * 22.5).map((a) => { const [n1, n2] = [go([0, 0], a - 11, r * 0.2), go([0, 0], a + 11, r * 0.2)]; return shapes([[...trace([[0, 0], n1, go([0, 0], a, r * 0.31)], 2), ...trace([go([0, 0], a, r * 0.31), n2, [0, 0]], 2)]]); }).join(''), 0.32, thin * 0.8),
    cell(shapes([ring(r * 0.1)]), 0.04, thin), cell(star(r * 0.075, (p) => p), 0.46, thin * 0.7),
  ].flat().join('');
  const edge = (y) => ring(r).map(([a, b]) => [a, b * k + y]);
  const under = shapes([[...steps(60, 0, 180).map((a) => go([0, 0], a, r)).map(([a, b]) => [a, b * k + r * 0.034]), ...steps(60, 180, 0).map((a) => go([0, 0], a, r)).map(([a, b]) => [a, b * k])]]);
  return { ground: under + shapes([edge(0)]), paint: cell(under, 0.6, line) + flatten(flat, k) };
}

/** What stands on the ground at a place throws a little shade there */
const shade = ([x, y], w, k, a) => wash(shapes([steps(40, 0, 360).map((t) => { const q = go([0, 0], t, w); return [x + q[0] + w * 0.16, y + q[1] * k]; })]), a);

function scene(frame, { at, r, k, things, veils, moves, mirrored = false, line = 1.05 }) {
  const t = tray(r, k, line);
  const put = ([x, y]) => `transform='translate(${f(x)} ${f(y)})'`;
  // a wide window has it at its left edge, the beak to the right
  const flip = mirrored ? "transform='scale(-1 1)'" : '';
  return {
    moves,
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><g ${flip}><path ${put(at)} d='${t.ground}'/>${things.map(([q, p]) => (q.ground ? `<path ${put(p)} d='${q.ground}'/>` : '')).join('')}</g></svg>`,
    gold: picture(frame, [group(flip, group(put(at), t.paint), things.map(([q, p, w]) => (w ? shade(p, w, 0.24, 0.16) : '')).join(''), things.map(([q, p]) => group(put(p), [q.paint].flat(9).join(''))).join(''))], { veils }),
  };
}

/** For a wide window, at the foot of the section and the window's left edge: 0, 0 is that corner, mirrored. The words end
 *  232 above it */
export const wide = () =>
  scene([0, -250, 520, 252], {
    mirrored: true, at: [-150, -62], r: 226, k: 0.235, moves: rising([[-236, -111], [-282, -85]], -1),
    things: [[cup(1, 1), [-236, -84], 11], [{ paint: steam([-236, -111], 84, -20) }, [0, 0]], [pot(0.86, 1.1), [-98, -58], 37], [cup(1.06, 1), [-206, -44], 11], [cup(1.02, 1, 0.94), [-282, -58], 11], [{ paint: steam([-282, -85], 92, -26) }, [0, 0]]],
    veils: [{ from: [290, 0], to: [392, 0], stops: [[0, 1], [1, 0.12]] }],
  });

/** On a tablet, at the window's right edge beside the reasons to write */
export const middle = () =>
  scene([-400, -250, 400, 252], {
    at: [-86, -56], r: 206, k: 0.235, moves: rising([[-184, -104]]),
    things: [[cup(0.96, 1), [-184, -78], 11], [{ paint: steam([-184, -104], 84, -20) }, [0, 0]], [pot(0.86, 1.1), [-60, -52], 37], [cup(1.02, 1), [-160, -40], 11], [cup(0.96, 1, 0.94), [-228, -56], 11]],
    veils: [{ from: [-250, 0], to: [-310, 0], stops: [[0, 1], [1, 0.3]] }],
  });

/** On a phone the pot stands beside the address, on as much of the tray as there is room for */
export const small = () =>
  scene([-150, -200, 150, 202], {
    at: [-6, -30], r: 124, k: 0.22, line: 1,
    things: [[pot(0.76, 1.05), [-38, -31], 33], [cup(0.8, 0.95), [-92, -23], 9]],
    veils: [{ from: [-104, 0], to: [-136, 0], stops: [[0, 1], [1, 0.4]] }],
  });
