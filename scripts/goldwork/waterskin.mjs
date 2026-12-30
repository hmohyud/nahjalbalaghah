/**
 * Raḍī's introduction, beside its eighth section, where he names the book: in it are "expositions that assuage thirst, cure
 * sickness, and dispel doubt" (Nahj al-Balāghah, 0.8). A waterskin of the Arabs, hung in the shade from three poles tied
 * together, and under it a wooden bowl, for whoever comes by.
 */
import { add, between, cell, draw, f, fill, flow, go, group, lift, mix, picture, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable, hatched, plain } from './bands.mjs';
import { tassel } from './keys.mjs';
import { vessel } from './vessels.mjs';

/** A pole from `a` over the place where they are tied, `o`, and `past` beyond it */
function pole(a, o, past, w, v, line) {
  const l = Math.hypot(o[0] - a[0], o[1] - a[1]);
  const b = between(a, o, (l + past) / l);
  const path = trace([a, add(between(a, b, 0.4), [w * 0.16, 0]), add(between(a, b, 0.7), [-w * 0.12, 0]), b], 6);
  const d = shapes([ribbon(path, (s) => mix(w, w * 0.72, s))], { corner: 20 });
  const { at } = ruler(path);
  const grain = [[0.06, 0.3, 0.2], [0.24, 0.52, -0.22], [0.46, 0.66, 0.18], [0.12, 0.2, -0.24]].map(([s, t, o1]) => steps(8, s, t).map((u) => at(u, o1 * w).p));
  const knots = [0.2, 0.55].map((s) => { const p = at(s, w * 0.05).p; return shapes([steps(12, 0, 330).map((x) => go(p, x, w * 0.16))]); });
  return { ground: d, paint: cell(d, v, line) + draw(flow(grain) + knots.join(''), line * 0.55, 0.85) };
}

/** The skin: its mouth is tied, and it hangs by two loops from 0, 0; z times its size, which is 118 wide and 196 high */
function skin(z, line) {
  const thin = line * 0.72;
  const P = ([x, y]) => [x * z, y * z];
  const side = (q) => trace([[q * 9, 62], [q * 11, 70], [q * 26, 83], [q * 43, 106], [q * 54, 136], [q * 55, 163], [q * 38, 186], [0, 196]].map(P), 2);
  const [l, r] = [side(-1), side(1)];
  const out = shapes([[...l, ...r.slice(0, -1).reverse()]], { corner: 30 });
  // the mouth above the string, gathered like cloth
  const frill = shapes([[...trace([[-7, 60], [-15, 46], [-19, 36]].map(P), 1.5), ...times(5, (i) => { const x = -19 + i * 7.6; return trace([[x, 36], [x + 3.8, 32.4 - (i % 2) * 1.6], [x + 7.6, 36]].map(P), 1.2).slice(1); }).flat(), ...trace([[19, 36], [15, 46], [7, 60]].map(P), 1.5)]], { corner: 30 });
  const pleats = [-13, -6.5, 0, 6.5, 13].map((x) => trace([[x * 0.45, 59], [x * 0.85, 48], [x * 1.2, 38.5]].map(P), 2));
  const folds = [-38, -24, -11, 3, 16, 29, 41].map((x, i) => trace([[x * 0.2, 73], [x * 0.62, 86 + (i % 2) * 3], [x * 0.92, 103 + (i % 3) * 6]].map(P), 2));
  // a band sewn on round it, and the strips of leather that hang from its lower edge
  const round = (y, dip, half) => trace([[-half, y - dip * 0.4], [-half * 0.55, y + dip * 0.62], [0, y + dip], [half * 0.55, y + dip * 0.62], [half, y - dip * 0.4]].map(P), 2);
  const belt = round(130, 9, 56);
  const low = ruler(round(143, 10, 57));
  const strips = times(15, (i) => (i + 0.5) / 15).map((s) => { const p = low.at(s).p; const h = (17 + 5 * Math.cos((s - 0.5) * 5)) * z; const x = (s - 0.5) * 5 * z; return straight([[p[0] - 2.5 * z, p[1]], [p[0] + 2.5 * z, p[1]], [p[0] + 1.6 * z + x, p[1] + h], [p[0] - 1.6 * z + x, p[1] + h]], true); });
  const seam = ruler(trace([[0, 168], [2, 180], [0, 194]].map(P), 2));
  const t = [tassel(46, 0.62 * z, thin), P([0, 193])];
  // the loops it hangs by, through its two ears
  const hung = [-1, 1].map((q) => trace([[0, 0], [q * 16, 30], [q * 32, 66], [q * 36, 92]].map(P), 3));
  // each ear a tongue of leather sewn on, with an eye for the rope
  const ears = [-1, 1].map((q) => shapes([[...trace([[q * 30, 88], [q * 34, 84], [q * 41, 86], [q * 43, 94]].map(P), 1), ...trace([[q * 43, 94], [q * 42, 104], [q * 35, 109]].map(P), 1), ...trace([[q * 35, 109], [q * 29, 100], [q * 30, 88]].map(P), 1)]], { corner: 30 }));
  const eyes = [-1, 1].map((q) => shapes([steps(16, 0, 337).map((a) => go(P([q * 36.4, 93]), a, 2.7 * z))]));
  return {
    ground: [out, frill, ...hung.map((h) => shapes([ribbon(h, 4 * z)])), ...ears, { d: t[0].ground, t: `transform='translate(${f(t[1][0])} ${f(t[1][1])})'` }],
    paint: [
      group(`transform='translate(${f(t[1][0])} ${f(t[1][1])})'`, [t[0].paint].flat(9).join('')),
      cell(out, 0.2, line), `<clipPath id='skin'><path d='${out}'/></clipPath>`,
      group("clip-path='url(#skin)'",
        [0.2, 0.52, 0.78].map((k) => wash(shapes([[...r, ...r.map(([x, y]) => [x * k, y]).reverse()]]), 0.07)).join(''),
        cell(strips.join(''), 0.4, thin * 0.8), hatched(belt, 21 * z, { long: 19 * z, lines: 3, ground: 0.05, rule: thin, thin: thin * 0.8 }), plain(round(116, 8, 54), 3.6 * z, { gold: 0.46, rule: thin }), plain(round(143, 10, 57), 3.6 * z, { gold: 0.46, rule: thin }),
        draw(flow(folds), thin * 0.85, 0.9)),
      draw(times(6, (i) => (i + 0.5) / 6).map((s) => straight([seam.at(s, 3 * z).p, seam.at(s, -3 * z).p])).join('') + flow([steps(8).map((s) => seam.at(s).p)]), thin * 0.8),
      draw(out, line), cell(frill, 0.3, line * 0.9), draw(flow(pleats), thin * 0.8), cable(trace([[-10, 61], [0, 63.4], [10, 61]].map(P), 1.5), 7 * z, { long: 4.4 * z, ground: 0.4, rule: thin, thin: thin * 0.8 }),
      cell(ears.join(''), 0.42, thin), cell(eyes.join(''), 0.8, thin * 0.7), hung.map((h) => cable(h, 4.4 * z, { long: 5 * z, ground: 0.2, rule: thin, thin: thin * 0.8 })),
    ],
  };
}

export const wide = () => {
  const line = 1.05;
  const thin = line * 0.72;
  const o = [-112, 46]; // where the poles are tied
  const far = pole([-80, 304], o, 30, 7.6, 0.44, line);
  const near = [pole([-206, 324], o, 40, 9.4, 0.22, line), pole([-14, 326], o, 38, 9.4, 0.22, line)];
  const s = skin(1, line);
  const bowl = vessel({
    line, k: 0.26, water: 5, tone: 0.14,
    knots: [[27, 40], [23, 41], [14, 37], [5, 25], [2, 17], [0, 18]],
    dress: ({ v, band, ruled }) => [band(hatched, 15, 9, 9), ruled(21.4, 2.4), ruled(8.6, 2.4)],
  });
  const at = ([x, y]) => `transform='translate(${f(x)} ${f(y)})'`;
  const tie = [[-9, 7], [-3, 6.4], [3, 6.4], [9, 7]].map(([y, w]) => cable(trace([[o[0] - 13, o[1] + y + 1.6], [o[0], o[1] + y + 3], [o[0] + 13, o[1] + y - 1.4]], 2), w, { long: 5.4, ground: 0.24, rule: thin, thin: thin * 0.8 }));
  const [cx, cy] = [-122, 330];
  const drops = [[-112, 288, 0.9]].map(([x, y, q]) => shapes([[...trace([[x, y - 6 * q], [x + 2.4 * q, y], [x, y + 2.7 * q]], 0.8), ...trace([[x, y + 2.7 * q], [x - 2.4 * q, y], [x, y - 6 * q]], 0.8)]]));
  const ground = [[-226, -150, 332, 1.4], [-88, -2, 333, 1.4], [-196, -168, 326, 0.8], [-60, -30, 327, 0.8]].map(([a, b, y, h]) => trace([[a, y], [mix(a, b, 0.35), y - h], [mix(a, b, 0.7), y + h * 0.4], [b, y - h * 0.2]], 4));
  const tufts = [[-219, 330, -100, 17], [-216, 330, -78, 21], [-213, 330, -62, 14], [-30, 331, -112, 15], [-26, 331, -88, 21], [-22, 331, -70, 16]].map(([x, y, a, l]) => { const p = go([x, y], a, l); const n = go([0, 0], a + 90, 1.7); return shapes([[...trace([add([x, y], n), add(between([x, y], p, 0.55), n, 0.8), p], 2), ...trace([p, add(between([x, y], p, 0.55), n, -0.8), add([x, y], n, -1)], 2)]], { corner: 30 }); });
  const put = (g, t) => [g].flat(9).map((q) => (typeof q === 'string' ? `<path ${t} d='${q}'/>` : `<g ${t}><path ${q.t} d='${q.d}'/></g>`)).join('');
  return {
    moves: { skin: { sway: 0.9, at: [o[0], o[1] + 6], every: 6.4 }, drop: { fall: [0, 17], every: 3.6, late: 1.2 } },
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-228 0 228 340' width='228' height='340'><path d='${far.ground}${near.map((q) => q.ground).join('')}'/>${lift('skin', put(s.ground, at([o[0], o[1] + 6])))}${put(bowl.ground, at([cx, cy]))}</svg>`,
    gold: picture([-228, 0, 228, 340], [far.paint, draw(flow(ground), thin), near.map((q) => q.paint), lift('skin', group(at([o[0], o[1] + 6]), s.paint.flat(9).join(''))), tie, group(at([cx, cy]), [bowl.paint].flat(9).join('')), lift('drop', cell(drops.join(''), 0.2, thin * 0.8)), cell(tufts.join(''), 0.24, thin * 0.8)], { veils: [{ from: [-170, 0], to: [-228, 0], stops: [[0, 1], [1, 0.6]] }] }),
  };
};
