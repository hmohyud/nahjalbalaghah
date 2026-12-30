/**
 * The oration called al-Shiqshiqiyyah (Nahj al-Balāghah, Oration 3): "I am the pivot to its grinding stone—its stream flows
 * from my summit and no soaring bird can reach my heights." The hand-mill of the houses of Arabia, its upper stone turning
 * on the pivot, on the hide that is spread under it for the flour; and behind it the mountain, with the stream that comes
 * down from it, its ridges going away over the page.
 */
import { add, beside, cell, chance, draw, ease, extra, fill, flow, go, mix, ribbon, ruler, shapes, steps, times, trace, wash } from './tools.mjs';
import { turned } from './vessel.mjs';
import { plain } from './bands.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

const K = 0.4;

/** The mill, the middle of its foot at 0, 0; 200 wide and 150 high at z = 1 */
export function mill(z, line, any, { fine = true, hide = 1 } = {}) {
  const thin = line * 0.72;
  const S = (l) => l.map(([y, r]) => [y * z, r * z]);
  const P = ([x, y]) => [x * z, y * z];
  const at = (r, a, h) => [r * z * Math.cos((a * Math.PI) / 180), (h + r * K * Math.sin((a * Math.PI) / 180)) * z];
  const ring = (r, h, a0 = 0, a1 = 360, n = 60) => steps(n, a0, a1).map((a) => at(r, a, h));
  const lower = turned(S([[-26, 92], [-20, 95], [-4, 95], [0, 92]]), K);
  const upper = turned(S([[-56, 80], [-52, 84], [-34, 85], [-29, 83]]), K);
  // the hide under it, its edge as it was cut from the beast
  const edge = steps(72, 0, 360).map((a) => at(hide * (118 + 7 * Math.sin((a * Math.PI) / 60 + 1) + 5 * Math.sin((a * Math.PI) / 26)), a, 6));
  const cloth = shapes([edge]);
  // flour, fallen from between the stones: short strokes that lie round them
  const flour = fine ? times(150, () => { const a = any() * 360; const r = mix(97, 108, any() ** 1.4) * hide; return flow([[at(r, a, 3), at(r + 2, a + mix(2, 5, any()), 3)]]); }).join('') : '';
  // the furrows of the upper stone: eight fields, in each of them lines side by side with its own first one
  const gap = fine ? 13 : 24;
  const furrows = times(8, (i) => i * 45).flatMap((a) => times(fine ? 4 : 2, (j) => {
    const [d, off] = [go([0, 0], a, 1), go([0, 0], a + 90, gap * j)];
    return [j ? gap * j + 5 : 21, Math.sqrt(76 ** 2 - (gap * j) ** 2)].map((t) => { const [x, y] = add(off, d, t); return P([x, -56 - 4 * (1 - Math.hypot(x, y) / 80) + y * K]); });
  }));
  const [out0, out1] = [shapes([lower.outline()]), shapes([upper.outline()])];
  const top = shapes([ring(80, -56)]);
  const eye = [shapes([ring(17, -60)]), shapes([ring(13.4, -58.6)])];
  // the pivot, a post turned on a lathe, that stands up through the eye
  const post = turned(S([[-126, 0.6], [-121, 3], [-114, 4.6], [-107, 4.4], [-90, 4.6], [-72, 5.4], [-59, 6.6]]), 0.3);
  const pivot = shapes([post.outline()]);
  // and the handle: a peg set in the stone near its edge
  const h = at(63, 146, -57);
  const peg = turned(S([[-54, 3], [-52, 5.4], [-46, 6], [-40, 4.4], [-24, 4.2], [-4, 5], [0, 5]]), 0.3);
  const move = (l) => l.map((p) => add(p, h));
  const handle = shapes([move(peg.outline())]);
  const shade = (v, y0, y1) => [30, 58].map((a) => wash(shapes([[...steps(16, a, 90).map((q) => v.at(q, y0 * z)), ...steps(16, 90, a).map((q) => v.at(q, y1 * z))]]), 0.1)).join('');
  // the stones are rough: strokes of the pick on their sides
  const picks = (v, y0, y1, n) => times(n, () => { const a = mix(-84, 84, any()); const y = mix(y0, y1, any()) * z; return flow([[v.at(a, y), v.at(a + mix(1.4, 3, any()), y + mix(2, 5, any()) * z)]]); }).join('');
  return {
    ground: [cloth, out0, out1, top, pivot, handle],
    paint: [
      cell(cloth, 0.12, line), draw(shapes([edge.map(([x, y]) => [x * 0.955, 6 * z + (y - 6 * z) * 0.955])]), thin * 0.8, 0.7), draw(flour, thin, 0.9),
      cell(out0, 0.3, line), shade(lower, -25, -1), draw(picks(lower, -20, -4, fine ? 46 : 14), thin * 0.8, 0.85), draw(out0, line),
      cell(shapes([ring(92, -26)]), 0.12, line),
      fill(shapes([ring(86, -28)]), 0.55), cell(out1, 0.24, line), shade(upper, -55, -30), draw(picks(upper, -50, -34, fine ? 40 : 12), thin * 0.8, 0.85), draw(out1, line),
      cell(top, 0.07, line), draw(shapes([ring(76, -56.6)]), thin * 0.9), draw(flow(furrows), thin, 0.95),
      cell(eye[0], 0.42, thin), cell(eye[1], 0.62, thin),
      cell(pivot, 0.5, line), [-106, -84].map((y) => plain(post.ring(y * z), 3 * z, { gold: 0.85, rule: thin * 0.8 })).join(''),
      cell(shapes([steps(24, 0, 360).map((a) => add(h, [8 * z * Math.cos((a * Math.PI) / 180), 3.2 * z * Math.sin((a * Math.PI) / 180)]))]), 0.5, thin), cell(handle, 0.36, line),
    ],
  };
}

/** A mountain's crest along `points`, hatched down from it on the side away from the light. `deep`: how far the strokes go */
const ridge = (points, { n, deep, v = 1 }, any, line) => {
  const l = trace(points, 3);
  const r = ruler(l);
  // rough at the edge, as rock is
  const rough = l.map((p, i) => add(p, [0, 1.7 * Math.sin(i * 1.9 + 2 * Math.sin(i * 0.61))]));
  const hatch = times(n, (i) => {
    const s = (i + 0.2 + 0.6 * any()) / n;
    const { p, d } = r.at(s);
    // longer where the crest goes down to the left, which is the shaded side
    const long = deep * mix(0.3, 1, any()) * (d[1] * Math.sign(d[0]) < 0 ? 1 : 0.55);
    const lean = mix(-0.55, -0.15, any());
    return trace([add(p, [0, 2.4]), add(p, [lean * long * 0.34, long * 0.5]), add(p, [lean * long * 0.8, long])], 4);
  });
  return { paint: [draw(flow(hatch, { near: 0.3 }), line * 0.62, 0.6 * v), draw(flow([rough], { corner: 40, near: 0.2 }), line, v)] };
};

/** The stream: strands of water side by side along `points`, w(s) broad */
const stream = (points, broad, n, any, line, way, gold = 0.05) => {
  const l = trace(points, 3);
  // it runs out to a point, like the end of a brush stroke
  const w = (s) => broad(s) * ease(1.01, 0.7, s) + 0.01;
  const { at } = ruler(l);
  const d = shapes([ribbon(l, w)], { near: 0.3 });
  const strands = times(n, (i) => { const q = mix(-0.4, 0.4, (i + 0.5) / n); const [a, b] = [any() * 0.12, 1 - any() * 0.08]; const p = any() * 6; return steps(60, a, b).map((s) => at(s, q * w(s) + Math.sin(s * 26 + p) * w(s) * 0.035).p); });
  const banks = [beside(l, (s) => w(s) / 2), beside(l, (s) => -w(s) / 2)];
  return { ground: d, paint: [fill(d, gold), draw(flow(strands, { near: 0.25 }), line * 0.7, 0.85), draw(flow(banks, { near: 0.25 }), line * 0.9), extra('running', draw(flow([...strands, ...banks], { near: 0.25 }), line * 2.4))], moves: { running: { flow: way, every: 2.6, deep: 0.75 } } };
};

export const wide = () => {
  const any = chance(3);
  const line = 1.05;
  return onPage(WIDE, [
    ridge([[6, 26], [-22, -8], [-52, -34], [-78, -14], [-104, 14], [-140, 22], [-176, 50], [-222, 64], [-262, 92], [-318, 98], [-372, 124], [-448, 132], [-520, 152], [-610, 160]], { n: 120, deep: 78 }, any, line),
    ridge([[6, 176], [-20, 150], [-44, 160], [-70, 196]], { n: 20, deep: 60 }, any, line),
    ridge([[-128, 172], [-152, 158], [-178, 184], [-206, 214], [-248, 240]], { n: 28, deep: 66 }, any, line),
    stream([[-64, -14], [-72, 26], [-64, 74], [-86, 128], [-108, 178], [-96, 236], [-110, 300], [-146, 362], [-200, 414], [-280, 454], [-380, 474]], (s) => mix(3, 64, s ** 1.4), 9, any, line, [-30, 56]),
    ridge([[6, 330], [-16, 296], [-42, 306], [-62, 344], [-78, 392]], { n: 24, deep: 64 }, any, line),
    ridge([[-160, 316], [-184, 292], [-206, 310], [-228, 346], [-262, 366]], { n: 22, deep: 50 }, any, line),
    { ...mill(1, line, any), at: [-121, 556] },
  ], [thinning(-230, -600, 0.3)]);
};
export const middle = () => {
  const any = chance(33);
  const line = 0.95;
  return onPage(MIDDLE, [
    ridge([[-4, -110], [-26, -150], [-50, -184], [-78, -164], [-112, -140], [-146, -118], [-178, -112], [-214, -84], [-256, -72], [-296, -44], [-340, -30], [-388, -8]], { n: 76, deep: 50 }, any, line),
    stream([[-60, -168], [-72, -146], [-68, -122], [-100, -98], [-150, -74], [-176, -46], [-226, -26], [-300, -12], [-372, -6]], (s) => mix(2, 24, s ** 1.4), 6, any, line, [-44, 24]),
    { ...mill(0.7, line, any), at: [-96, -36] },
  ], [thinning(-170, -385, 0.35)]);
};
/** On a phone the mill stands at the window's edge, the ridges behind it */
export const small = () => {
  const any = chance(34);
  const line = 0.8;
  return onPage(SMALL, [
    ridge([[6, -30], [-26, -36], [-54, -42], [-80, -30], [-108, -20], [-134, 0], [-166, 10], [-200, 30], [-238, 42]], { n: 50, deep: 34 }, any, line),
    { ...mill(0.48, line, any, { fine: false }), at: [-58, 32] },
  ], [thinning(-110, -236, 0.3)]);
};
