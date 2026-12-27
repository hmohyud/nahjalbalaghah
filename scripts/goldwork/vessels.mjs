/**
 * The sayings. "Kumayl, these hearts are like vessels, and the best are those that best receive and store" (Nahj
 * al-Balāghah, Saying 133). Vessels of the kind the potters and coppersmiths of Iraq made, on the line where the
 * chapter's heading begins: the great water jar at the window's edge, full to its brim, a ewer, a footed bowl and
 * a cup, each smaller and more lightly drawn than the last, towards the words.
 */
import { cell, draw, ease, f, fill, go, group, mix, picture, ribbon, shapes, steps, trace, wash } from './tools.mjs';
import { cable, fronds, hatched, plain, plait, star } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';

let id = 0;
/**
 * One vessel, its foot's middle at 0, 0. `knots`: [height above the foot, radius] from the rim down; `dress(v)`: what
 * is on it; `behind` and `before`: its handles and spout; `water`: how far below the rim it is filled, and `full`, how
 * dark that is; `light`: how much of it is drawn, for the ones that are going.
 */
export function vessel({ knots, k = 0.15, line = 1.1, tone = 0.12, behind = () => [], before = () => [], dress = () => '', water, full = 0.03, light = 1 }) {
  const v = turned(knots.map(([h, r]) => [-h, r]), k);
  const thin = line * 0.72;
  const clip = `v${(id += 1)}`;
  const band = (kind, h, w, long) => kind(v.ring(-h), w, { turned: true, long, thin: 0.66, rule: thin });
  const ruled = (h, w, gold = 0.46) => plain(v.ring(-h), w, { gold, rule: thin });
  const petals = (n, h0, h1, first, second) => v.tongues(n, -h0, -h1).map((d, i) => cell(d, i % 2 ? second : first, thin)).join('');
  const sprig = (deg, h, size, list = parts.crown, middle = 77) => laid(list, ([a, b]) => v.lay(deg, -h, size)([a, b - middle]), { line: thin, dark: 0.42, near: 0.1 });
  const put = (deg, h, size = 1, turn = 0) => v.lay(deg, -h, size, turn);
  const out = shapes([v.outline()]);
  const mouth = steps(48, 0, 360).map((a) => v.at(a, v.top));
  const within = mouth.map(([x, y]) => [x * 0.9, v.top + (y - v.top) * 0.82]);
  const level = water && mouth.map(([x, y]) => [x * 0.86, v.top + water + (y - v.top) * 0.74]);
  const [back, front] = [behind(v, thin), before(v, thin)];
  return {
    ground: out + shapes([mouth]) + [...back, ...front].map((q) => q.d).join(''),
    paint: group(
      light === 1 ? '' : `opacity='${light}'`,
      back.map((q) => q.paint).join(''),
      `<clipPath id='${clip}'><path d='${out}'/></clipPath>`,
      fill(out, tone),
      // the side turned from the light
      wash(shapes([[...v.side(1), ...v.side(1).reverse().map(([x, y]) => [x * 0.62, y])]]), 0.07),
      group(`clip-path='url(#${clip})'`, dress({ v, band, ruled, petals, sprig, put, thin })),
      draw(out, line),
      cell(shapes([mouth]), 0.5, thin), cell(shapes([within]), 0.2, thin),
      level ? `<clipPath id='${clip}w'><path d='${shapes([within])}'/></clipPath>` + group(`clip-path='url(#${clip}w)'`, fill(shapes([level]), full), draw([0.9, 0.62, 0.34].map((q) => shapes([level.map(([x, y]) => [x * q, v.top + water + (y - v.top - water) * q])])).join(''), thin * 0.8)) : '',
      front.map((q) => q.paint).join(''),
    ),
  };
}

/** A handle or a spout: a line that narrows from w to w1 */
export const arm = (points, w, w1, line, gold = 0.4) => { const d = shapes([ribbon(trace(points, 2), (s) => mix(w, w1, ease(0, 1, s)))]); return { d, paint: cell(d, gold, line) }; };

const jar = (z, line) => vessel({
  line, k: 0.16, water: 3.4 * z,
  knots: [[214, 47], [208, 45], [196, 38], [182, 37], [170, 45], [148, 72], [118, 90], [86, 86], [48, 60], [16, 37], [6, 36], [0, 40]].map((q) => q.map((n) => n * z)),
  // its two ears, from the neck to the shoulder
  behind: (v, thin) => [-1, 1].map((q) => arm([[34, -186], [52, -194], [70, -186], [77, -166], [74, -146]].map(([a, b]) => [q * a * z, b * z]), 7 * z, 6 * z, thin, 0.42)),
  dress: ({ band, ruled, petals, sprig }) => [
    petals(15, 20 * z, 62 * z, 0.3, 0.06), ruled(66 * z, 4.4 * z), ruled(146 * z, 4.4 * z), band(plait, 73 * z, 10 * z, 14 * z), band(cable, 153.4 * z, 9 * z, 8 * z),
    [-68, -23, 23, 68].map((d) => sprig(d, 111 * z, 0.41 * z)).join(''), [-45.5, 0, 45.5].map((d) => sprig(d, 128 * z, 0.2 * z, [4, 0, 1, 2, 3, 7].map((i) => parts.crown[i]), 65)).join(''),
    petals(17, 182 * z, 160 * z, 0.06, 0.3), ruled(186 * z, 5 * z, 0.5), band(hatched, 200 * z, 10 * z, 11 * z), ruled(8 * z, 5 * z, 0.5),
  ],
});

const ewer = (z, line, reach = 1) => vessel({
  line, k: 0.15,
  knots: [[176, 21], [170, 17], [150, 12.6], [122, 11.4], [106, 15], [88, 34], [64, 47], [42, 44], [22, 27], [13, 19], [7, 22], [0, 31]].map((q) => q.map((n) => n * z)),
  behind: (v, thin) => [arm([[15, -167], [37, -176], [58, -162], [62, -130], [54, -98], [38, -78]].map(([a, b]) => [a * z, b * z]), 6.4 * z, 4.4 * z, thin), arm([[-36, -58], [-52, -66], [-62, -88], [-68, -116], [-82, -140], [-93, -143]].map(([a, b]) => [(-36 + (a + 36) * reach) * z, b * z]), 15 * z, 5 * z, thin, 0.24)],
  dress: ({ band, ruled, petals, put, thin }) => [
    petals(11, 22 * z, 46 * z, 0.08, 0.32), petals(9, 100 * z, 76 * z, 0.32, 0.08), ruled(103 * z, 4 * z), ruled(120 * z, 4.6 * z, 0.5), band(cable, 134 * z, 7 * z, 6 * z), band(hatched, 163 * z, 9 * z, 8 * z), ruled(152 * z, 3.6 * z),
    cell(shapes([steps(40, 0, 360).map((a) => put(0, 62 * z)(go([0, 0], a, 16 * z)))]), 0.05, thin), cell(star(13 * z, put(0, 62 * z)), 0.42, thin), cell(star(6 * z, put(0, 62 * z)), 0.04, thin),
    [-52, 52].map((d) => cell(star(8 * z, put(d, 62 * z)), 0.34, thin)).join(''), ruled(14 * z, 3.4 * z), ruled(3 * z, 4 * z, 0.5),
  ],
});

const bowl = (z, line, light) => vessel({
  line, light, k: 0.24, tone: 0.09, water: 3 * z,
  knots: [[56, 58], [48, 56], [32, 45], [20, 27], [13, 14], [8, 14], [0, 24]].map((q) => q.map((n) => n * z)),
  dress: ({ band, ruled, petals }) => [petals(13, 15 * z, 33 * z, 0.28, 0.04), ruled(36 * z, 3.4 * z), band(fronds1, 46 * z, 10 * z, 7 * z), ruled(3 * z, 3.4 * z)],
});
const fronds1 = (ring, w, o) => fronds([ring], w, { long: o.long, rule: o.rule, thin: o.thin });

const cup = (z, line, light) => vessel({
  line, light, k: 0.2, tone: 0.05,
  knots: [[44, 21], [30, 19.6], [14, 16], [5, 12], [0, 13]].map((q) => q.map((n) => n * z)),
  dress: ({ band, ruled }) => [band(hatched, 34 * z, 8 * z, 9 * z), ruled(26 * z, 2.6 * z), ruled(8 * z, 2.6 * z)],
});

function standing(frame, list, { veils, floor = 1.1 }) {
  const [x, y, w, h] = frame;
  const put = ([a, b], d) => `<path transform='translate(${f(a)} ${f(b)})' d='${d}'/>`;
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${w}' height='${h}'>${list.map(([v, p]) => put(p, v.ground)).join('')}</svg>`,
    gold: picture(frame, [list.map(([v, p]) => group(`transform='translate(${f(p[0])} ${f(p[1])})'`, v.paint)).join(''), draw(`M${x} .4H0`, floor)], { veils }),
  };
}

/** For a wide window: 0, 0 is where the line under the heading meets the window's edge; the header ends 254 above it */
export const wide = () =>
  standing([-640, -300, 640, 302], [[jar(1.04, 1.15), [-72, -7]], [ewer(0.96, 1.1), [-216, -5]], [bowl(0.98, 1, 0.8), [-356, -6]], [cup(0.94, 0.95, 0.55), [-468, -3]]], {
    veils: [{ from: [-300, 0], to: [-640, 0], stops: [[0, 1], [0.45, 0.72], [0.8, 0.2], [1, 0]] }],
  });

/** On a tablet, in the room to the right of the words; the header ends 197 above the line */
export const middle = () =>
  standing([-460, -230, 460, 232], [[jar(0.8, 1), [-26, -5]], [ewer(0.6, 0.9, 0.86), [-94, -3]], [bowl(0.64, 0.85, 0.75), [-196, -4]], [cup(0.6, 0.8, 0.5), [-268, -2]]], {
    veils: [{ from: [-146, 0], to: [-420, 0], stops: [[0, 1], [0.06, 0.6], [0.5, 0.34], [1, 0]] }],
  });

/** On a phone the jar and the ewer rise clear beside the title, and stand behind the words (faint from there: globals.css) */
export const small = () =>
  standing([-250, -230, 250, 232], [[jar(0.9, 1), [6, -5]], [ewer(0.9, 0.95, 0.72), [-79, -3]]], {
    veils: [{ from: [-190, 0], to: [-250, 0], stops: [[0, 1], [1, 0]] }],
  });
