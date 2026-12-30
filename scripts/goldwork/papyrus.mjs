/**
 * The testament for Mālik al-Ashtar (Nahj al-Balāghah, Letter 53), "when he appointed him governor of Egypt and its
 * provinces". Papyrus on the bank of the Nile, in the wind: the plant of that country, and what a governor's letters
 * were written on in those days.
 */
import { add, blade, cell, chance, draw, ease, extra, flow, go, mix, ribbon, ruler, shapes, steps, times, trace } from './tools.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

/** One stalk along `way`, from its foot up to its head. The head is a mop of fine rays, `r` long, that set out within `open`
 *  degrees to either side of the way it points and fall over in a bow; w: how broad its foot is */
function stalk(way, { r, w, n, open = 104, sag = 0.4 }, any, line) {
  const l = trace(way, 4);
  const { at } = ruler(l);
  const wide = (s) => mix(w, w * 0.42, s);
  const body = shapes([ribbon(l, wide)]);
  // a head that leans still turns half of itself up
  const top = { ...at(1), deg: mix(at(1).deg, -90, 0.5) };
  const ray = (a, k, wind) => {
    const long = r * k;
    // those that set out to the side hang lower
    const fall = sag * long * mix(0.55, 1, Math.abs(a) / open);
    return steps(7).map((t) => add(go(top.p, top.deg + a, long * (t - 0.12 * t * t)), [wind * long * t * t, fall * t * t]));
  };
  const some = (m, k0, k1) => times(m, (i) => ray(mix(-open, open, (i + 0.15 + 0.7 * any()) / m), mix(k0, k1, any()), mix(-0.05, 0.05, any())));
  const [back, front] = [some(Math.round(n * 0.8), 0.62, 0.9), some(n, 0.84, 1.04)];
  // towards its end each carries a slender ear, and it goes out in two hairs
  const ear = (list) => list.map((q) => { const m = ruler(q); const s = r * 0.0085; return blade(m.at(0.6).p, m.at(0.78, s).p, m.at(0.97).p, m.at(0.78, -s).p); }).join('');
  const hairs = (list) => flow(list.flatMap((q) => { const m = ruler(q).at(1); return [-13, 12].map((a) => [m.p, go(m.p, m.deg + a, r * 0.055), add(go(m.p, m.deg + a * 1.5, r * 0.11), [0, r * 0.01])]); }));
  // the leaves that held the head while it was shut
  const bracts = [-74, 70, -44, 40, -14, 12].map((a, i) => { const k = r * [0.3, 0.3, 0.36, 0.35, 0.4, 0.39][i]; const e = add(go(top.p, top.deg + a * 1.1, k), [0, k * 0.1]); const c = go(top.p, top.deg + a * 0.8, k * 0.5); const n1 = go([0, 0], top.deg + a + 90, k * 0.15); return blade(top.p, add(c, n1), e, add(c, n1, -1)); });
  const fan = shapes([[top.p, ...steps(40, -open, open).map((a) => { const q = ray(a, 0.8, 0); return q.at(-1); })]]);
  return {
    // the longer it is the less it leans in the wind
    name: `stalk${way[0][0]}`,
    move: { sway: 0.62 + 90 / ruler(l).total, at: way[0], every: 7 + ((way[0][0] * -0.031 + 9) % 2.4), late: ((way[0][0] * -0.017 + 9) % 1.7) },
    ground: body + fan,
    paint: [
      draw(flow(back), line * 0.55, 0.42), cell(ear(back), 0.24, line * 0.4), draw(flow(front), line * 0.66, 0.85), cell(ear(front), 0.3, line * 0.45), draw(hairs(front), line * 0.45, 0.7),
      cell(body, 0.16, line), draw(flow([steps(40, 0, 0.985).map((s) => at(s, -wide(s) * 0.16).p)]), line * 0.65, 0.8), cell(bracts.join(''), 0.36, line * 0.8),
    ],
  };
}

/** The sheaths at the foot of the stalks: blades out of one place */
const sheaths = (p, list, line) => list.map(([deg, long, bend, v]) => { const e = add(go(p, deg, long), [bend, 0]); const s = long * 0.075 + 1.6; const c = go(p, deg, long * 0.42); const d = blade(add(p, [0, 1]), add(c, go([0, 0], deg + 90, s)), e, add(c, go([0, 0], deg - 90, s))); return { ground: d, paint: cell(d, v, line * 0.85) + draw(flow([trace([p, go(p, deg, long * 0.5), e], 4)]), line * 0.5, 0.7) }; });

/** The river: lines one below the other that rise into small waves, longer towards the viewer. `rows`: [y, from, to] */
const water = (rows, any, line, high = 3) => {
  const lines = rows.map(([y, x0, x1], j) => {
    const n = Math.max(3, Math.round((x1 - x0) / 7));
    const [p, q] = [any() * 6, any() * 6];
    return steps(n * 2).map((t) => { const x = mix(x0, x1, t); const amp = high * ease(0, 0.1, t) * ease(1, 0.9, t); return [x, y + amp * (Math.sin(x / (15 + 3 * j) + p) * 0.6 + Math.sin(x / (6.5 + j) + q) * 0.35)]; });
  });
  return { paint: draw(flow(lines), line * 0.85, 0.85) + extra('running', draw(flow(lines), line * 2.6)) };
};
/** and goes by to the left */
const running = { running: { flow: [-70, 0], every: 5.5, deep: 0.6 } };

export const wide = () => {
  const any = chance(53);
  const line = 1.05;
  return onPage(WIDE, [
    stalk([[-190, 584], [-206, 420], [-232, 262], [-300, 142], [-392, 92]], { r: 78, w: 5.6, n: 46 }, any, line * 0.9),
    stalk([[-96, 586], [-100, 480], [-122, 372], [-158, 306]], { r: 66, w: 5.8, n: 44 }, any, line * 0.9),
    stalk([[-140, 588], [-148, 420], [-172, 270], [-226, 146]], { r: 98, w: 7.6, n: 60 }, any, line),
    stalk([[-18, 588], [-8, 480], [-14, 360], [-40, 262]], { r: 88, w: 8.4, n: 60 }, any, line),
    stalk([[-62, 592], [-58, 400], [-70, 220], [-108, 74]], { r: 122, w: 10, n: 82 }, any, line),
    sheaths([-188, 584], [[-112, 62, -4, 0.16], [-78, 74, 3, 0.3]], line), sheaths([-138, 588], [[-118, 86, -8, 0.24], [-70, 70, 5, 0.12], [-96, 104, 2, 0.34]], line),
    sheaths([-22, 588], [[-108, 92, -4, 0.14], [-74, 112, 4, 0.3]], line), sheaths([-64, 592], [[-126, 96, -10, 0.16], [-64, 84, 6, 0.28], [-101, 134, -3, 0.36], [-83, 108, 3, 0.2]], line),
    water([[582, -236, -196], [584.6, -180, -150], [586, -128, -104], [588, -90, -72], [589, -44, 6], [593.6, -248, -102], [597, -92, 6], [600.6, -214, -30]], any, line, 2.6),
  ], [thinning(-150, -460, 0.42)], { moves: running });
};

export const middle = () => {
  const any = chance(531);
  const line = 0.95;
  return onPage(MIDDLE, [
    stalk([[-190, -2], [-200, -46], [-224, -84], [-262, -106]], { r: 52, w: 4, n: 38 }, any, line * 0.88),
    stalk([[-54, -2], [-48, -44], [-50, -78], [-62, -104]], { r: 58, w: 4.8, n: 42 }, any, line * 0.88),
    stalk([[-122, 0], [-124, -56], [-134, -100], [-156, -134]], { r: 76, w: 6, n: 56 }, any, line * 0.95),
    sheaths([-188, -1], [[-114, 30, -3, 0.2], [-74, 34, 2, 0.32]], line), sheaths([-54, -1], [[-112, 38, -3, 0.16], [-72, 44, 3, 0.32]], line), sheaths([-120, 0], [[-124, 42, -5, 0.18], [-66, 36, 4, 0.28], [-96, 56, 0, 0.36]], line),
    water([[-3.4, -216, -148], [-1.6, -96, -20], [1.4, -232, -6], [4.2, -176, -46]], any, line, 1.4),
  ], [thinning(-150, -330, 0.45)], { moves: running });
};

/** On a phone they bend in from the window's edge */
export const small = () => {
  const any = chance(532);
  const line = 0.8;
  return onPage(SMALL, [
    stalk([[-40, 72], [-72, 50], [-116, 28], [-170, 14]], { r: 40, w: 3, n: 32 }, any, line * 0.9),
    stalk([[24, 64], [16, 40], [4, 14], [-14, -4]], { r: 44, w: 4.6, n: 36 }, any, line),
    stalk([[16, 78], [-8, 48], [-42, 20], [-88, 0]], { r: 54, w: 4.6, n: 44 }, any, line),
  ], [thinning(-90, -220, 0.45), { from: [0, 26], to: [0, 60], stops: [[0, 1], [1, 0]] }]);
};
