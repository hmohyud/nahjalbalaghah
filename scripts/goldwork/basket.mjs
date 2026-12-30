/**
 * Oration 158, on the prophets' few needs: "David would plait palm fronds with his own two hands and say to his associates,
 * 'Who will sell these for me?' then he would eat a coarse loaf of barley purchased with its sale." The Arabic has safāʾif:
 * the long bands that the leaflets of a palm frond are plaited into, and that are then sewn, round upon round, into mats
 * and baskets. Here is such a band wound up, its end still loose strands that go out over the page; below it a basket
 * made of one, and the loaf.
 */
import { add, beside, cell, clamp, draw, ease, fill, flow, go, group, mix, ribbon, ruler, shapes, steps, straight, times, trace, wash, way } from './tools.mjs';
import { turned } from './vessel.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

/** A plaited band laid by `put`, which takes (how far along, 0 to n; across, -1 to 1) to a point: strands that slant one
 *  way in one lane and the other way in the next, each over the edge of the one beside it. `lanes`; `slant`: how many units
 *  along a strand takes to cross a lane; `tone(i, j)`: how dark it is */
const weave = (put, n, { lanes = 4, slant = 1.5, tone = (i, j) => (j % 2 ? 0.34 : 0.1), line = 0.8, from = 0, to = n } = {}) => {
  const shades = new Map();
  for (let j = 0; j < lanes; j++)
    for (let i = Math.floor(from - slant); i < to; i++) {
      const [y0, y1] = [mix(-1, 1, j / lanes), mix(-1, 1, (j + 1) / lanes)];
      const lean = j % 2 ? slant : 0;
      const [a, b] = [i + lean, i + slant - lean];
      const c = (v) => clamp(v, from, to);
      if (Math.max(a, b) + 1 <= from || Math.min(a, b) >= to) continue;
      const d = straight([put(c(a), y0), put(c(a + 1), y0), put(c(b + 1), y1), put(c(b), y1)], true);
      const v = tone(i, j);
      shades.set(v, `${shades.get(v) || ''}${d}`);
    }
  return [...shades].map(([v, d]) => cell(d, v, line)).join('');
};

/** A band along `points`, w broad */
const band = (points, w, long, line, o = {}) => {
  const r = ruler(points);
  const n = Math.round(r.total / long);
  const put = (i, y) => r.at(i / n, (y * w) / 2).p;
  const d = shapes([ribbon(points, w)], { near: 0.3 });
  return { ground: d, paint: [fill(d, 0.06), weave(put, n, { line: line * 0.7, ...o }), draw(flow([beside(points, w / 2), beside(points, -w / 2)]), line)] };
};

/** The basket, its foot's middle at 0, 0; 190 wide and 150 high at z = 1. The band goes round it five times */
function basket(z, line, rounds = 5) {
  const S = (l) => l.map((q) => q.map((v) => v * z));
  const v = turned(S([[-150, 78], [-146, 80], [-112, 90], [-74, 95], [-36, 90], [-8, 76], [0, 70]]), 0.2);
  const [top, foot] = [v.top, v.foot];
  const out = shapes([v.outline()]);
  const mouth = steps(48, 0, 360).map((a) => v.at(a, top));
  const rim = mouth.map(([x, y]) => [x * 0.93, top + (y - top) * 0.86]);
  const n = Math.round(150 / 7.4);
  const row = (j) => { const [y0, y1] = [mix(top, foot, j / rounds), mix(top, foot, (j + 1) / rounds)]; return weave((i, y) => v.at(-90 + (180 * i) / n, mix(y0, y1, (y + 1) / 2)), n, { lanes: 4, line: line * 0.6, tone: (i, l) => (l % 2 ? 0.36 : 0.09) }) + draw(flow([v.ring(y1 - 1.2 * z), v.ring(y1)]), line * 0.9); };
  const clip = `b${Math.round(z * 100)}`;
  // its two handles, ropes of palm fibre
  const ear = (q) => { const l = trace(S([[q * 80, -128], [q * 99, -140], [q * 104, -164], [q * 92, -180], [q * 77, -168], [q * 76, -146]]), 2); const d = shapes([ribbon(l, 6.4 * z)]); const r = ruler(l); return { ground: d, paint: cell(d, 0.24, line * 0.9) + draw(times(Math.round(r.total / (4.4 * z)), (i, m = Math.round(r.total / (4.4 * z))) => straight([r.at(i / m, -3 * z).p, r.at((i + 0.8) / m, 3 * z).p])).join(''), line * 0.6) }; };
  const ears = [ear(-1), ear(1)];
  return {
    ground: [out, shapes([mouth]), ...ears.map((q) => q.ground)],
    paint: [
      `<clipPath id='${clip}'><path d='${out}'/></clipPath>`, group(`clip-path='url(#${clip})'`, times(rounds, row).join(''), wash(shapes([[...v.side(1), ...v.side(1).reverse().map(([x, y]) => [x * 0.55, y])]]), 0.1), wash(shapes([[...v.side(1), ...v.side(1).reverse().map(([x, y]) => [x * 0.82, y])]]), 0.09)),
      draw(out, line), cell(shapes([mouth]), 0.3, line), cell(shapes([rim]), 0.52, line * 0.8),
    ],
    ears, rim: (deg, k = 1) => { const [x, y] = v.at(deg, top); return [x * k, top + (y - top) * k]; },
  };
}

/** A round loaf of barley, r broad, lying (k: how much of its round is seen) or leaning, its crust scored across */
function loaf([x, y], r, k, line, turn = 0) {
  const put = ([a, b]) => { const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]; return [x + a * r * c - b * r * k * s, y + a * r * s + b * r * k * c]; };
  const ring = (q, dy = 0) => steps(48, 0, 360).map((a) => add(put([q * Math.cos((a * Math.PI) / 180), q * Math.sin((a * Math.PI) / 180)]), [0, dy]));
  const thick = r * 0.2;
  const body = shapes([[...ring(1).slice(0, 25).map((p) => add(p, [0, thick])), ...ring(1).slice(24)]]);
  const cut = (a) => trace([put(go([0, 0], a, 0.7)), add(put(go([0, 0], a + 6, 0.34)), [0, -r * 0.02]), put(go([0, 0], a, 0.06))], 2);
  return { ground: body, paint: [cell(body, 0.34, line), cell(shapes([ring(1)]), 0.13, line), draw(shapes([ring(0.86)]), line * 0.6, 0.7), cell(shapes([0, 90, 180, 270].map((a) => { const l = cut(a + 38); return ribbon(l, (s) => r * 0.075 * Math.sin(Math.PI * mix(0.1, 0.95, s))); })), 0.5, line * 0.7)] };
}

/** The strands at the end of a band: leaflets that are not plaited yet. They come out from under its end and bow over */
function strands(points, w, list, line) {
  const m = ruler(points);
  const e = m.at(1 - (w * 0.7) / m.total);
  const n = go([0, 0], e.deg - 90, 1);
  return list.map(([off, turn, long, bow, v = 0.1], i) => {
    const s = w * 0.13;
    const p = add(e.p, n, off * (w / 2 - s));
    const l = way(p, e.deg - turn * 0.35, [[0, 0], [long * 0.35, bow * 0.7], [long, bow]].map(([a, b]) => [a, -b - (turn * 12) / long]), 4);
    const r = ruler(l);
    const half = (q) => s * ease(1.02, 0.55, q) + 0.2;
    const d = shapes([ribbon(l, (q) => 2 * half(q))], { near: 0.3 });
    return { name: `strand-${i}`, move: { sway: 1.7, at: p, every: 5 + ((i * 1.7) % 2.3), late: (i * 0.7) % 1.9 }, ground: d, paint: cell(d, v, line * 0.8) + draw(flow([steps(30, 0, 0.9).map((q) => r.at(q, 0).p)], { near: 0.3 }), line * 0.5, 0.75) };
  });
}
/** The way of a band wound up round `c`, out to the radius R, which leaves it at the top towards the left; `bends`: how it
 *  goes on from there (way) */
function wound(c, R, w, rounds, bends) {
  const whole = Math.round(rounds * 360);
  const spiral = times(Math.floor(whole / 3) + 1, (i) => i * 3).map((a) => go(c, -90 + (whole - a), R - (w * (whole - a)) / 360));
  return [...spiral, ...way(spiral.at(-1), 180, bends, 3).slice(1)];
}

export const wide = () => {
  const line = 1.05;
  const b = basket(0.96, line);
  const at = [-104, 574];
  const put = (q) => ({ ...q, at });
  const l = wound([-44, 130], 128, 25, 4.3, [[0, -40], [40, -14], [100, 4], [180, 16], [260, 2], [330, -14]]);
  return onPage(WIDE, [
    strands(l, 25, [[-0.9, -36, 150, 14, 0.08], [-0.62, -22, 196, 20, 0.2], [-0.36, -12, 176, -8, 0.08], [-0.1, -4, 226, 16, 0.26], [0.14, 4, 184, -20, 0.1], [0.4, 12, 206, -10, 0.2], [0.66, 22, 164, -36, 0.08], [0.9, 36, 136, -30, 0.16]], line * 0.9),
    band(l, 25, 8.4, line),
    b.ears.map(put), put(b), loaf([-186, 566], 41, 0.36, line),
    { paint: draw(flow([[[-240, 590], [-160, 593], [-60, 590]], [[-196, 599], [-120, 601], [-30, 598.6]], [[-14, 590], [-4, 589], [4, 590]]].map((q) => trace(q, 4))), line * 0.8, 0.8) },
  ], [thinning(-190, -560, 0.3)]);
};

export const middle = () => {
  const line = 0.95;
  const b = basket(0.46, line * 0.9);
  const at = [-212, -1];
  const put = (q) => ({ ...q, at });
  const l = wound([-92, -82], 80, 17, 3.9, [[0, -66], [40, -34], [90, 6], [140, 26], [176, 0]]);
  return onPage(MIDDLE, [
    strands(l, 17, [[-0.86, -34, 80, 20, 0.08], [-0.5, -17, 108, 10, 0.2], [-0.16, -5, 96, -14, 0.08], [0.18, 6, 118, 6, 0.24], [0.52, 18, 96, -26, 0.1], [0.86, 34, 74, -30, 0.18]], line * 0.85),
    band(l, 17, 5.8, line * 0.9), b.ears.map(put), put(b), loaf([-152, -9], 24, 0.36, line * 0.9),
  ], [thinning(-170, -380, 0.4)]);
};

/** On a phone the band comes in from the window's edge, off its roll */
export const small = () => {
  const line = 0.85;
  const l = wound([-10, 8], 44, 14.5, 2.3, [[0, -80], [26, -46], [60, 4], [118, 40]]);
  return onPage(SMALL, [
    strands(l, 14.5, [[-0.86, -32, 58, 20, 0.08], [-0.5, -16, 80, 10, 0.2], [-0.16, -5, 72, -14, 0.08], [0.18, 6, 88, 6, 0.24], [0.52, 18, 72, -26, 0.1], [0.86, 34, 56, -30, 0.18]], line * 0.85),
    band(l, 14.5, 5.2, line * 0.95),
  ], [thinning(-100, -230, 0.4)]);
};
