/**
 * "Faith stands on four pillars: forbearance, conviction, justice, and struggle against evil" (Nahj al-Balāghah, Saying 26).
 * Four pillars of a hall as in the first great mosques, at Kūfa, Baṣra and Damascus: columns brought from older buildings,
 * beams from capital to capital, arches of light and dark stones, and smaller ones above them. The row begins at the
 * window's edge and goes away from it towards the words.
 */
import { RAD, add, between, cell, draw, fill, flow, group, mix, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { archHalf, archLine } from './build.mjs';
import { plain, star } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/** One pillar, the middle of its foot at 0, 0; h high to the top of its capital, r half as broad as its shaft */
function pillar(h, r, line, { fine = true, tone = 0.1 } = {}) {
  const thin = line * 0.72;
  const k = 0.3;
  const S = (l) => l.map(([y, q]) => [y * r, q * r]);
  const H = h / r;
  const base = turned(S([[-2.3, 1.16], [-2, 1.42], [-1.7, 1.42], [-1.5, 1.2], [-1.25, 1.24], [-0.95, 1.7], [-0.5, 1.78], [0, 1.7]]), k);
  const shaft = turned(S([[-H + 4.4, 0.86], [-H * 0.62, 0.98], [-H * 0.3, 1.02], [-2.3, 1.04]]), k);
  // the capital: a basket that opens upwards, leaves on it
  const cap = turned(S([[-H, 1.72], [-H + 0.5, 1.68], [-H + 1.4, 1.34], [-H + 2.6, 1.06], [-H + 3.8, 0.96], [-H + 4.4, 1]]), k);
  const all = (v) => shapes([v.outline()]);
  const side = (v, a, y0 = v.top, y1 = v.foot) => wash(shapes([[...steps(12, a, 90).map((q) => v.at(q, y0)), ...steps(12, 90, a).map((q) => v.at(q, y1))]]), 0.1);
  const slab = shapes([steps(40, 0, 360).map((a) => [1.95 * r * Math.cos(a * RAD), -h - 0.2 * r + 1.95 * r * k * Math.sin(a * RAD)])]);
  const plinth = straight([[-2.1, 0.1], [2.1, 0.1], [2.1, 1.2], [-2.1, 1.2]].map(([x, y]) => [x * r, y * r]), true);
  const leaf = (deg, y, size) => laid(BUD, ([a, b]) => cap.lay(deg, y * r, size * r)([a, b - 77]), { line: thin, dark: 0.44, near: 0.1 });
  return {
    ground: [all(base), all(shaft), all(cap), slab, plinth],
    paint: [
      cell(plinth, 0.26, line), cell(all(base), 0.2, line), side(base, 25), side(base, 55), draw(all(base), line), plain(base.ring(-1.58 * r), 0.34 * r, { gold: 0.5, rule: thin * 0.8 }),
      cell(all(shaft), tone, line), side(shaft, 18), side(shaft, 48), draw(all(shaft), line), plain(shaft.ring((-H + 5) * r), 0.5 * r, { gold: 0.46, rule: thin * 0.8 }), fine ? plain(shaft.ring(-3 * r), 0.4 * r, { gold: 0.4, rule: thin * 0.8 }) : '',
      cell(all(cap), 0.16, line), side(cap, 30), fine ? [-58, 58, 0].map((d) => leaf(d, -H + 2.3, 0.0245)).join('') : leaf(0, -H + 2.3, 0.028), draw(all(cap), line),
      cell(slab, 0.3, line),
    ],
  };
}

/** How far one pillar stands from the next, and what is above the capitals, in units of which a pillar is 300 high */
const BAY = 142;
const [CAP, IMPOST, FIRST, SECOND] = [300, 318, 424, 440];

/** The hall's row of four. The first pillar stands at x, y, `z` times its size; the row goes away towards the point `far`,
 *  each bay by `q` smaller. `tall`: with the smaller arches above, and going on past the first pillar; `fine`: with
 *  everything on it */
function hall({ x, y, z, far, q, tall = true, fine = true }, line) {
  const TOP = tall ? 560 : 446;
  const size = (u) => 1 / (1 + (q * u) / BAY);
  /** The place u along the row, h above the floor, and `deep` into the wall */
  const P = ([u, h], deep = 0) => { const s = size(u); return [far[0] + (x - far[0] + deep * z) * s, far[1] + (y - h * z - far[1]) * s]; };
  const L = (points, deep) => points.map((p) => P(p, deep));
  const thin = line * 0.72;
  const [u0, u1] = [tall ? -60 : -20, 3 * BAY + 20];
  const out = { ground: [], paint: [] };
  const face = straight(L([[u0, IMPOST], [u0, TOP], ...steps(30, u0, u1).map((u) => [u, TOP]), [u1, IMPOST], ...steps(30, u1, u0).map((u) => [u, IMPOST])]), true);
  const A = { half: 53, lean: 15, spring: 0 };
  const B = { half: 25, lean: 8, spring: 42 };
  const move = (points, u, h) => points.map(([a, b]) => [a + u, h - b]);
  /** An arch through the wall: what is seen of its inside, on the far side, and its ring of stones */
  const arch = (S, u, h, w, n, clip) => {
    const [open, back] = [shapes([L(move(archLine(S, 0), u, h))], { corner: 25 }), shapes([L(move(archLine(S, 0), u, h), 26)], { corner: 25 })];
    const [inner, outer] = [archHalf(S, 0), archHalf(S, w)];
    const at = (l, t) => { const j = t * (l.length - 1); const o = Math.min(l.length - 2, Math.floor(j)); return between(l[o], l[o + 1], j - o); };
    const stones = [-1, 1].flatMap((side) => times(n, (k) => ({ dark: k % 2 === 0, d: straight(L(move([at(inner, k / n), at(outer, k / n), at(outer, (k + 1) / n), at(inner, (k + 1) / n)].map(([a, b]) => [-side * a, b]), u, h)), true) })));
    return [
      cell(stones.filter((o) => o.dark).map((o) => o.d).join(''), 0.4, thin), cell(stones.filter((o) => !o.dark).map((o) => o.d).join(''), 0.04, thin),
      cell(open, 0.46, line), `<clipPath id='${clip}'><path d='${open}'/></clipPath>`, group(`clip-path='url(#${clip})'`, cell(back, 0, line * 0.9)), draw(open, line),
    ];
  };
  out.ground.push(face);
  out.paint.push(cell(face, 0.09, line));
  // the bands of the wall: under and over the smaller arches, and its edge
  const strip = (h, w, gold) => cell(straight([...L(steps(30, u0, u1).map((u) => [u, h])), ...L(steps(30, u1, u0).map((u) => [u, h + w]))], true), gold, thin);
  for (const i of [2, 1, 0, -1]) {
    const u = (i + 0.5) * BAY;
    if (i >= 0 || tall) {
      out.paint.push(arch(A, u, IMPOST, 14, fine ? 7 : 5, `p${i + 2}`));
      if (tall) for (const [k, d] of [[0, 33], [1, -33]]) out.paint.push(arch(B, u + d, SECOND, 7, fine ? 4 : 3, `q${i + 2}${k}`));
    }
    // between two arches, a star in a round
    if (fine) {
      const c = [i * BAY + BAY, 384];
      const put = ([a, b]) => P([c[0] + a, c[1] - b]);
      if (i < 2 && (i >= 0 || tall)) out.paint.push(cell(shapes([steps(32, 0, 360).map((a) => put([15 * Math.cos(a * RAD), 15 * Math.sin(a * RAD)]))]), 0.04, thin), cell(star(12.4, put), 0.44, thin * 0.8), cell(star(5.6, put), 0.05, thin * 0.7));
    }
  }
  out.paint.push(strip(FIRST, 9, 0.34), tall ? strip(TOP - 26, 6, 0.3) : '', strip(TOP - 8, 8, 0.42));
  // merlons in steps along the top
  const merlons = steps(Math.round((u1 - u0) / 30) - 1, u0 + 15, u1 - 15).map((u) => straight(L([[-13, 0], [-13, 9], [-8, 9], [-8, 18], [-3.4, 18], [-3.4, 27], [3.4, 27], [3.4, 18], [8, 18], [8, 9], [13, 9], [13, 0]].map(([a, b]) => [u + a, TOP + b])), true)).join('');
  out.ground.push(merlons);
  out.paint.push(cell(merlons, 0.18, thin), draw(face, line));
  // the beams, and the pillars from the farthest to the nearest, each with its block above the capital
  const pillars = [3, 2, 1, 0].map((i) => {
    const s = size(i * BAY) * z;
    const p = pillar(CAP * s, 14 * s, line * mix(1, 0.8, i / 3), { fine: fine && i < 3, tone: mix(0.06, 0.14, i / 3) });
    const [a, b] = [i * BAY - 17, i * BAY + 17];
    const block = [straight(L([[a, CAP], [a, IMPOST], [b, IMPOST], [b, CAP]]), true), straight([P([b, CAP]), P([b, IMPOST]), P([b, IMPOST], 26), P([b, CAP], 26)], true)];
    const beam = i < 3 ? straight(L([[i * BAY + 17, CAP + 4], [i * BAY + 17, CAP + 13], [(i + 1) * BAY - 17, CAP + 13], [(i + 1) * BAY - 17, CAP + 4]]), true) : '';
    return [{ ground: [beam, ...block], paint: [cell(beam, 0.36, thin), cell(block[0], 0.16, line * 0.9)] }, { ...p, at: P([i * BAY, 0]) }];
  });
  // the edge of the floor they stand on
  const floor = { paint: draw(flow([-30, 26].map((d) => steps(30, u0, u1 + 60).map((u) => P([u, -14], d)))), line * 0.8, 0.7) };
  return [floor, { ground: out.ground, paint: out.paint }, pillars];
}

export const wide = () => onPage(WIDE, [hall({ x: -40, y: 578, z: 1.02, far: [-336, 262], q: 0.52 }, 1.05)], [thinning(-120, -236, 0.5)]);
export const middle = () => onPage(MIDDLE, [hall({ x: -34, y: -7, z: 0.41, far: [-386, -96], q: 0.22, tall: false }, 0.9)], [thinning(-80, -230, 0.4)]);
export const small = () => onPage(SMALL, [hall({ x: -26, y: 57, z: 0.215, far: [-290, 12], q: 0.13, tall: false, fine: false }, 0.75)], [thinning(-50, -140, 0.45)]);
