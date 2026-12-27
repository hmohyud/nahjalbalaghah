/**
 * The orations. "It is said that ʿAlī rarely ascended the pulpit to deliver an oration without opening with
 * these lines: People, be conscious of God at all times!" (Nahj al-Balāghah, Saying 351). A minbar stands at
 * the window's edge, on the line where the chapter's heading begins. It is of the kind of the oldest one that is
 * left, at Kairouan, whose teak came from Baghdad about 862: a plain flight of steps, its side built up of small
 * panels, each carved its own way. The arcade of the mosque goes on from it and is gone before the title.
 */
import { add, cell, draw, group, picture, shapes, steps, straight, times, trace } from './tools.mjs';
import { hatched, plain, plait, star } from './bands.mjs';
import { arcade, box, finial } from './build.mjs';
import { laid, parts } from './palmette.mjs';

/** The palmette's bud, without its wide lower leaves */
const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/** What a panel w by h, with its middle at x, y, is carved with */
const CARVED = [
  ([x, y], w, h, line) => { const r = Math.min(w, h) * 0.45; return cell(star(r, ([a, b]) => [x + a, y + b]), 0.46, line) + cell(star(r * 0.46, ([a, b]) => [x + a, y + b]), 0.06, line) + draw([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => straight([[x + a * w * 0.5, y + b * h * 0.5], [x + a * r * 0.78, y + b * r * 0.78]])).join(''), line); },
  ([x, y], w, h, line) => laid(BUD, ([a, b]) => [x + a * (h / 108), y + (b - 65) * (h / 108)], { line, dark: 0.44, near: 0.1 }),
  ([x, y], w, h, line) => plait([[x - w / 2, y], [x + w / 2, y]], h, { long: w / 1.5, strand: h * 0.2, gold: 0.46, rule: 0, thin: line }),
  ([x, y], w, h, line) => hatched([[x - w / 2, y], [x + w / 2, y]], h * 1.1, { long: w / 1.5, lines: 4, rule: 0, thin: line }),
];

let id = 0;
/** Only what lies between two uprights, at x0 and x1 */
const between = (x0, x1, ...inner) => `<clipPath id='m${(id += 1)}'><path d='${box(x0, -400, x1, 0)}'/></clipPath>` + group(`clip-path='url(#m${id})'`, ...inner);

/**
 * The minbar, its back's foot at 0, 0. n steps, each `rise` high and `run` deep; `seat`: how deep the place at the
 * top is, `back`: how high the wall behind it; `deep`: how its width runs away from us; `open`: how many of its
 * lower steps keep their panels bare.
 */
function minbar({ n = 7, rise = 22, run = 29, seat = 62, back = 74, deep = [-42, -20], line = 1.1, open = 1 }) {
  const thin = line * 0.72;
  const x = (i) => -seat - (n - i) * run;
  const top = -n * rise;
  const far = (p, k = 1) => add(p, deep, k);
  const quad = (a, b) => straight([a, b, far(b), far(a)], true);
  // a rail at the height `up` over the steps; it goes on past the posts, and is cut off there
  const pitch = (up) => [[x(1) - run, -up], [x(n) + run, top - rise - up]];
  const post = ([a, b], h, w = 7) => cell(box(a - w / 2, b - h, a + w / 2, b), 0.2, line) + draw(straight([[a, b - 3], [a, b - h + 4]]), thin * 0.8) + cell(box(a - w * 0.72, b - h - 3, a + w * 0.72, b - h), 0.4, thin) + finial([a, b - h - 3], w * 1.35, w * 2, thin);
  const rail = (up) => pitch(up).map((p) => far(p));

  /* the steps, lit from above; the wall behind the seat, and what is carved on it */
  const risers = times(n, (i) => quad([x(i + 1), -i * rise], [x(i + 1), -(i + 1) * rise]));
  const treads = times(n, (i) => quad([x(i + 1), -(i + 1) * rise], [i === n - 1 ? 0 : x(i + 2), -(i + 1) * rise]));
  const wall = (s, v) => [deep[0] * s, top - v + deep[1] * s];
  const arch = (d) => { const side = (q) => [wall(0.5 + q * (0.5 - d), d * 40), wall(0.5 + q * (0.5 - d), back * 0.56), ...trace([[0.5 - d, 0.56], [0.42 - d, 0.74], [0.24 - d * 0.6, 0.9], [0, 1.06 - d * 0.7]].map(([s, v]) => [q * s, v]), 0.03).slice(1).map(([s, v]) => wall(0.5 + s, back * v))]; return [...side(-1), ...side(1).reverse().slice(1)]; };

  /* the side: a column of panels under every step, and under the seat a doorway */
  const m = 2.6;
  const panels = times(n - 1, (i) => times(i + 1, (j) => ({ c: [x(i + 1) + run / 2, -(j + 0.5) * rise], w: run - 2 * m, h: rise - 2 * m, kind: (i + 2 * j) % CARVED.length, bare: i < open }))).flat();
  const frame = [[x(1), 0], ...times(n, (i) => [[x(i + 1), -i * rise], [x(i + 1), -(i + 1) * rise]]).flat(), [0, top], [0, 0]];
  const door = (d) => { const [l, r, c] = [-seat * 0.86 + d, -seat * 0.14 - d, -seat / 2]; const s = top * 0.52; const side = (q) => trace([[q < 0 ? l : r, s], [c + q * (r - l) * 0.44, s - seat * 0.23], [c + q * (r - l) * 0.24, s - seat * 0.44], [c, s - seat * 0.58 + d * 1.4]], 2); return [[l, 0], ...side(-1), ...side(1).reverse().slice(1), [r, 0]]; };

  const paint = [
    /* the far side */
    between(x(1) + deep[0] + 3.5, -seat + deep[0] - 3.5, plait(rail(20), rise * 0.86, { long: rise * 1.15, strand: rise * 0.2, gold: 0.34, ground: 0.05, rule: thin, thin }), plain(rail(33), 4, { gold: 0.4, rule: thin })),
    post(far([x(1), 0]), rise + 36), post(far([-seat, top]), 36),
    cell(quad([-seat, top], [0, top]), 0.05, thin), cell(straight([far([-seat, top]), far([0, top]), far([0, top - 26]), far([-seat, top - 26])], true), 0.12, thin),
    cell(shapes([arch(0)]), 0.18, line), draw(shapes([arch(0.09)]), thin),
    laid(parts.crown, ([a, b]) => wall(0.5 - a / 330, back * (0.12 + (141 - b) * 0.0054)), { line: thin, dark: 0.42, near: 0.1 }),
    /* the flight */
    treads.map((d) => cell(d, 0.03, thin)).join(''), risers.map((d) => cell(d, 0.24, line)).join(''),
    draw(risers.map((_, i) => straight([[x(i + 1), -(i + 0.5) * rise], far([x(i + 1), -(i + 0.5) * rise])])).join(''), thin * 0.8),
    /* the side */
    cell(straight(frame, true), 0.2, line),
    panels.map(({ c, w, h, kind, bare }) => cell(box(c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2), 0.02, thin) + (bare ? '' : CARVED[kind](c, w, h, thin * 0.85))).join(''),
    cell(box(-seat + m, top + m, -m, -m), 0.1, thin), cell(shapes([door(0)]), 0.3, line), cell(shapes([door(4.5)]), 0.02, thin),
    draw(straight([[-seat / 2, 0], [-seat / 2, top * 0.12]]), line * 1.4), laid(parts.crown, ([a, b]) => [-seat / 2 - a * (seat - 29) * 0.0041, top * 0.1 + (b - 141) * -top * 0.0031], { line: thin, dark: 0.42, near: 0.1 }),
    [-1, 1].map((q) => cell(star(1, ([a, b]) => [-seat / 2 + (q * 0.3 + a * 0.1) * seat, top * 0.86 + b * 0.1 * seat]), 0.44, thin)).join(''),
    /* the near rail */
    plait([[-seat, top - 14], [0, top - 14]], 20, { long: 24, strand: 4.4, gold: 0.42, ground: 0.08, rule: thin, thin }), plain([[-seat, top - 27], [0, top - 27]], 4, { gold: 0.44, rule: thin }),
    draw(times(n - 1, (i) => straight([[x(i + 1) + run * 0.5, -(i + 1) * rise], [x(i + 1) + run * 0.5, -(i + 1.5) * rise - 31]])).join(''), line),
    between(x(1) + 4.2, -seat - 3.5, plain(pitch(33), 4.4, { gold: 0.5, rule: line * 0.9 })),
    post([-seat, top], 38), post([0, top], 38), post([x(1), 0], rise + 40, 8.4),
  ];
  const ground = straight(frame, true) + quad([x(1), 0], [x(1), -rise]) + straight([far([x(1), 0]), far([x(1), -rise - 38]), far([-seat, top - 38]), far([-seat, top]), [-seat, top], [x(1), 0]], true) + straight([[-seat, top], far([-seat, top - 30]), far([0, top - 30]), [0, top - 30], [0, top]], true) + shapes([arch(0)]);
  return { paint: paint.join(''), ground, foot: x(1) + deep[0] };
}

const at = (x, y, ...inner) => group(`transform='translate(${x} ${y})'`, ...inner);
const under = ([x, y, w, h], d, place) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${x} ${y} ${w} ${h}' width='${w}' height='${h}'><path transform='translate(${place})' d='${d}'/></svg>`;

/** The arcade of the mosque with the ruled band over it, standing at `xs` */
const hall = (xs, A, w, { band, line = 0.9 }) => {
  const [l, r] = [xs[0], xs.at(-1)];
  return arcade(xs, A, w, { line, shaft: A.half * 0.15 }) + plain([[l, -band], [r, -band]], 5, { gold: 0.2, rule: 0.7 }) + hatched([[l, -band - 10], [r, -band - 10]], 12, { long: 16, rule: 0.7, thin: 0.6 });
};

/** For a wide window: 0, 0 is where the line under the heading meets the window's edge; the header ends 254 above it */
export const wide = () => {
  const m = minbar({});
  const box = [-640, -300, 640, 302];
  return {
    under: under(box, m.ground, '-10 0'),
    gold: picture(box, [group("opacity='0.62'", hall(steps(6, -648, 30), { half: 49, lean: 10, spring: 112 }, 13, { band: 192 })), at(-10, 0, m.paint), draw('M-640 .4H0', 1.1)], {
      veils: [{ from: [-250, 0], to: [-632, 0], stops: [[0, 1], [0.35, 0.62], [0.72, 0.24], [1, 0]] }],
    }),
  };
};

/** On a tablet, steeper, in the room to the right of the words; the header ends 197 above the line */
export const middle = () => {
  const m = minbar({ n: 6, rise: 19, run: 14.8, seat: 42, back: 56, deep: [-25, -13], line: 1 });
  const box = [-460, -230, 460, 232];
  return {
    under: under(box, m.ground, '-4 0'),
    gold: picture(box, [group("opacity='0.6'", hall(steps(5, -438, 22), { half: 40, lean: 8, spring: 82 }, 10, { band: 150, line: 0.8 })), at(-4, 0, m.paint), draw('M-460 .4H0', 1)], {
      veils: [{ from: [-146, 0], to: [-440, 0], stops: [[0, 1], [0.1, 0.5], [0.5, 0.26], [1, 0]] }],
    }),
  };
};

/** On a phone the seat stands clear beside the title, and the steps go down behind the words (faint from there: globals.css) */
export const small = () => {
  const m = minbar({ rise: 16.6, run: 15, seat: 42, back: 54, deep: [-27, -13], line: 1 });
  const box = [-250, -230, 250, 232];
  return {
    under: under(box, m.ground, '-4 0'),
    gold: picture(box, [group("opacity='0.5'", hall(steps(3, -262, 23), { half: 42, lean: 8, spring: 82 }, 10, { band: 150, line: 0.8 })), at(-4, 0, m.paint), draw('M-250 .4H0', 1)], {
      veils: [{ from: [-160, 0], to: [-250, 0], stops: [[0, 1], [1, 0]] }],
    }),
  };
};
