/**
 * Search. "God has placed in your hands the keys to his treasury", by letting you ask of him (Nahj al-Balāghah,
 * Letter 31); "knowledge is treasuries, and its keys are questions" (hadith, in Tuḥaf al-ʿuqūl).
 * Three keys of the kinds those doors had, on one ring: a long one of brass, pierced and inlaid, like the keys that
 * were made for the Kaʿba; a wooden one, whose pegs lift the pins of the bolt; and a small one with a twisted shank.
 * Their cord comes in from the window's edge, sags under them and runs out in a thread over the title.
 */
import { add, beside, cell, draw, f, flow, go, group, lift, mix, part, picture, ribbon, shapes, steps, straight, times, trace } from './tools.mjs';
import { cable, hatched, plait, star } from './bands.mjs';
import { box, mirror } from './build.mjs';
import { inset, laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);
const circle = ([x, y], r, n = 48) => steps(n, 0, 360).map((a) => go([x, y], a, r));
const whole = (side) => [...side, ...mirror(side).reverse()];
const round = (knots) => turned(knots, 0.24);
const all = (q) => shapes([q.outline()]);

/* A key hangs from the middle of its eye, at 0, 0; it is painted, and `ground` covers what is behind it */

/** The eye that the ring goes through, and its hole */
const eye = (r, line) => ({ ground: shapes([circle([0, 0], r)]), paint: `<path fill-rule='evenodd' d='${shapes([circle([0, 0], r)])}${shapes([circle([0, 0], r * 0.56)])}' fill='#5c5c5c' stroke-width='${line}'/>` });
/** A knop with petals between two hoops, from y0 down; r: how thick */
function knop(y0, r, line) {
  const thin = line * 0.72;
  const [a, b, c] = [round([[y0, r * 0.62], [y0 + r * 0.2, r * 0.86], [y0 + r * 0.42, r * 0.66]]), round([[y0 + r * 0.42, r * 0.56], [y0 + r * 1.05, r], [y0 + r * 1.75, r * 0.92], [y0 + r * 2.2, r * 0.58]]), round([[y0 + r * 2.2, r * 0.7], [y0 + r * 2.42, r * 0.84], [y0 + r * 2.62, r * 0.66]])];
  return { end: y0 + r * 2.62, ground: [a, b, c].map(all).join(''), paint: cell(all(a), 0.42, thin) + cell(all(b), 0.12, line) + cell(b.tongues(7, y0 + r * 2.12, y0 + r * 0.62).join(''), 0.36, thin * 0.8) + draw(all(b), line) + cell(all(c), 0.42, thin) };
}
/** The end of a shank, a bud that points down */
const tip = (y, w, h, line) => { const side = (q) => trace([[q * w * 0.3, y], [q * w * 0.5, y + h * 0.3], [q * w * 0.28, y + h * 0.66], [0, y + h]], 1.5); return cell(shapes([[...side(-1), ...side(1).reverse()]]), 0.42, line * 0.8); };

/** The long one; z times its size, its shank `long` */
function brass(long, z = 1, line = 1.15) {
  const thin = line * 0.72;
  const at = (p) => p.map(([x, y]) => [x * z, y * z]);
  const frame = whole([...trace(at([[0, 5], [-3.5, 14], [-15, 23], [-30, 35], [-38, 53]]), 1.5), ...trace(at([[-38, 53], [-36, 68], [-25, 82], [-10, 91], [0, 94]]), 1.5).slice(1)]);
  const inner = inset(frame, 6.6 * z, z);
  const bow = eye(10 * z, line);
  const k1 = knop(92 * z, 11.4 * z, line);
  const [y0, y1] = [k1.end, k1.end + long * z];
  const w = 7 * z;
  const k2 = knop(mix(y0, y1, 0.44), 9.8 * z, line);
  const shank = box(-w, y0, w, y1 + 58 * z);
  const [t, u] = [y1 + 4 * z, 5.6 * z];
  // the bit: a plate on the shank with five teeth, long and short by turns, as the bolt inside wants them
  const teeth = [34, 25, 34, 20, 34].map((l) => l * z);
  const bit = straight([[-w, t], ...teeth.flatMap((l, i) => { const a = t + i * 2 * u; return [...(i ? [[-w - 9 * z, a]] : []), [-w - l, a], [-w - l, a + u], ...(i < 4 ? [[-w - 9 * z, a + u]] : [])]; }), [-w, t + 9 * u]], true);
  const heads = teeth.map((l, i) => box(-w - l - 3.4 * z, t + i * 2 * u - 1.2 * z, -w - l, t + (i * 2 + 1) * u + 1.2 * z)).join('');
  return {
    ground: bow.ground + shapes([frame]) + k1.ground + k2.ground + shank + bit + heads,
    paint: [
      bow.paint, cell(shapes([frame]), 0.4, line), cell(shapes(inner), 0, thin),
      laid(BUD, ([x, y]) => [x * 0.62 * z, (y - 13) * 0.59 * z + 25 * z], { line: thin, dark: 0.5, edge: 0.16 }),
      draw(shapes(inset(frame, 2.8 * z, z)), thin * 0.9),
      cell(bit, 0.3, line), cell(heads, 0.5, thin), cell(shank, 0.22, line),
      plait([[0, y0 + 2 * z], [0, k2.end - 20 * z]], w * 1.36, { long: w * 2.1, strand: w * 0.27, gold: 0.62, ground: 0.05, rule: thin * 0.8, thin: thin * 0.8 }),
      hatched([[0, k2.end - 1], [0, y1]], w * 1.36, { long: w * 1.5, lines: 4, ground: 0.05, rule: thin * 0.8, thin: thin * 0.7 }),
      draw(straight([[-w * 0.5, t], [-w * 0.5, t + 9 * u]]) + straight([[w * 0.5, t], [w * 0.5, t + 9 * u]]), thin * 0.8),
      k1.paint, k2.paint, tip(y1 + 58 * z, 17 * z, 17 * z, line),
    ],
  };
}

/** The wooden one: a flat bar, carved, with pegs at its end */
function wood(long, z = 1, line = 1.1) {
  const thin = line * 0.72;
  const w = 9.4 * z;
  const L = long * z;
  const bend = (y) => 7 * z * Math.sin((y / L) * Math.PI);
  const side = (q) => [[0, -13 * z], [q * w * 0.7, -10 * z], [q * w, -2 * z], [q * w * 0.98, L * 0.14], [q * w * 0.72, L * 0.22], [q * w * 0.76, L * 0.6], [q * w, L * 0.69], [q * w, L]].map(([x, y]) => [x + bend(Math.max(0, y)), y]);
  const body = shapes([[...trace(side(-1), 2), ...trace(side(1), 2).reverse()]]);
  const grain = [-0.42, 0.06, 0.46].map((u, i) => trace([[u * w * 0.8, L * (0.25 + 0.03 * i)], [u * w * 0.66, L * 0.42], [u * w * 0.76, L * (0.6 - 0.04 * i)]].map(([x, y]) => [x + bend(y), y]), 3));
  const pegs = [0.725, 0.775, 0.86, 0.91, 0.96].map((t, i) => { const y = t * L; const [x, l, h] = [w + bend(y), (i % 2 ? 13 : 17) * z, 2.5 * z]; return shapes([[...trace([[x - 1, y - h], [x + l, y - h]], 2), ...trace([[x + l, y - h], [x + l + 2.6 * z, y], [x + l, y + h]], 1), ...trace([[x + l, y + h], [x - 1, y + h]], 2)]]); });
  const middle = steps(12, L * 0.7, L * 0.985).map((y) => [bend(y), y]);
  return {
    ground: body + pegs.join(''),
    paint: [cell(pegs.join(''), 0.5, thin), `<path fill-rule='evenodd' d='${body}${shapes([circle([0, 0], 5 * z)])}' fill='#292929' stroke-width='${line}'/>`, draw(flow(grain), thin * 0.8, 0.7), hatched(steps(6, L * 0.075, L * 0.17).map((y) => [bend(y), y]), w * 1.5, { long: w * 1.3, lines: 4, ground: 0.06, rule: thin, thin: thin * 0.8 }), cell(star(w * 0.72, ([a, b]) => [a + bend(L * 0.655), b + L * 0.655]), 0.6, thin * 0.8), draw(flow([beside(middle, w * 0.6), beside(middle, -w * 0.6)]), thin * 0.8)],
  };
}

/** The small one, with a star in the ring of its bow */
function starred(long, z = 1, line = 1.1) {
  const thin = line * 0.72;
  const c = [0, 31 * z];
  const bow = eye(8.4 * z, line);
  const k = knop(54 * z, 9 * z, line);
  const [y0, y1] = [k.end, k.end + long * z];
  const w = 5 * z;
  const plate = straight([[-w, y1], [-w - 20 * z, y1], [-w - 20 * z, y1 + 9 * z], [-w - 13 * z, y1 + 9 * z], [-w - 13 * z, y1 + 15 * z], [-w - 20 * z, y1 + 15 * z], [-w - 20 * z, y1 + 28 * z], [-w, y1 + 28 * z]], true);
  return {
    ground: bow.ground + shapes([circle(c, 24 * z)]) + k.ground + box(-w, y0, w, y1 + 32 * z) + plate,
    paint: [
      bow.paint, cell(shapes([circle(c, 24 * z)]), 0.4, line), cell(shapes([circle(c, 18.6 * z)]), 0, thin),
      cell(star(18.4 * z, (p) => add(c, p)), 0.3, thin), cell(star(11.6 * z, (p) => add(c, p)), 0.04, thin), cell(star(6 * z, (p) => add(c, p)), 0.72, thin * 0.8),
      cell(plate, 0.34, line), cell(box(-w, y1 - 2, w, y1 + 32 * z), 0.24, line), cable([[0, y0], [0, y1 - 1]], w * 2, { long: w * 1.15, ground: 0.18, rule: line, thin }),
      cell(box(-w * 1.3, y1 - 5 * z, w * 1.3, y1 - 1), 0.5, thin), k.paint, tip(y1 + 32 * z, 13 * z, 13 * z, line),
    ],
  };
}

/** A tassel, `long`, on the end of its cord */
export function tassel(long, z = 1, line = 0.8) {
  const k = knop(12 * z, 7 * z, line * 1.2);
  const n = 13;
  const hair = times(n, (i) => ((i + 0.5) / n) * 2 - 1).map((u) => trace([[u * 4 * z, k.end - 1], [u * 8.6 * z, mix(k.end, long * z, 0.3)], [u * 9.6 * z, mix(k.end, long * z, 0.7)], [u * 9 * z, long * z * (1 - 0.05 * u * u)]], 2));
  const body = shapes([[...hair[0], ...hair.at(-1).slice().reverse()]]);
  return { ground: k.ground + body, paint: [cable([[0, -2], [0, 13 * z]], 4 * z, { long: 3.6 * z, ground: 0.3, rule: line, thin: line * 0.9 }), cell(body, 0.16, line), draw(flow(hair.slice(1, -1)), line * 0.9), k.paint] };
}

/** The bunch: a ring round `c`, `r` wide, and on it `hung`: [what, degrees from straight down], from the back to the
 *  front. `cord`: the line of its cord and where on it, 0 to 1, the ring hangs; `more`: what else hangs, [what, x, y];
 *  `lying`: it does not hang, and nothing swings */
function scene(frame, { c, r, w, cord, more = [], hung, veils, line = 1.1, lying }) {
  const band = (from, to) => ribbon(steps(60, from, to).map((a) => go(c, a, r)), r * 0.2);
  const hoop = shapes([circle(c, r * 1.1)]) + shapes([circle(c, r * 0.9).reverse()]);
  const things = hung.map(([q, deg]) => { const p = go(c, 90 + deg, r); return [`transform='translate(${f(p[0])} ${f(p[1])})rotate(${deg})'`, q, deg]; });
  const others = more.map(([q, x, y]) => [`transform='translate(${x} ${y})'`, q]);
  const rope = (points) => cable(points, w, { long: w * 0.95, ground: 0.26, rule: line * 0.75, thin: line * 0.7 });
  const l = cord && trace(cord[0], 3);
  const swing = (name, ...paint) => (lying ? paint.flat(9).join('') : lift(name, paint));
  return {
    moves: lying ? undefined : Object.fromEntries([...hung.map(([, deg], i) => [`key-${i}`, { sway: 2.4 - i * 0.4, at: go(c, 90 + deg, r), every: 5.4 + i * 0.9, late: i * 0.5 }]), ...more.map(([, x, y], i) => [`more-${i}`, { sway: 2.6, at: [x, y], every: 5, late: 0.8 }])]),
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${hoop}'/>${[...others, ...things].map(([t, q]) => `<path ${t} d='${q.ground}'/>`).join('')}</svg>`,
    gold: picture(frame, [
      // the cord goes through the ring: before it on the left, behind it on the right
      cord ? rope(part(l, cord[1], 1)) : '', cell(hoop, 0.36, line), cord ? rope(part(l, 0, cord[1])) : '',
      others.map(([t, q], i) => swing(`more-${i}`, group(t, ...q.paint.flat(9)))),
      things.map(([t, q, deg], i) => swing(`key-${i}`, group(t, ...q.paint.flat(9))) + cell(shapes([band(90 + deg + 1, 90 + deg + 17)]), 0.36, line)),
    ], { veils }),
  };
}

/** Beside the search on a wide window the bunch hangs on its cord; 0, 0 is where the site's header meets the window's edge */
export const wide = () =>
  scene([-460, 0, 460, 480], {
    c: [-152, 107], r: 30, w: 6.4, cord: [[[-470, -14], [-384, 20], [-282, 52], [-190, 78], [-150, 84], [-114, 74], [-58, 44], [6, 14]], 0.68], more: [[tassel(104, 1.2), -76, 52]],
    hung: [[starred(66, 1.1), -34], [wood(196, 1.14), 31], [brass(112, 1.05), -3]],
    veils: [{ from: [-176, 0], to: [-440, 0], stops: [[0, 1], [0.35, 0.72], [1, 0]] }],
  });

/** On a tablet the room between the header and the form is low and wide: there it lies at the window's edge, spread out */
export const middle = () =>
  scene([-300, 0, 300, 172], {
    c: [-26, 52], r: 21, w: 4.6, line: 1.05, lying: true,
    hung: [[starred(52, 0.84), 99], [wood(146, 0.84), 40], [brass(84, 0.8), 70]],
    veils: [{ from: [-150, 0], to: [-290, 0], stops: [[0, 1], [0.5, 0.6], [1, 0.12]] }],
  });

/** On a phone two of them lie beside the title */
export const small = () =>
  scene([-130, 0, 130, 172], {
    c: [-20, 14], r: 15, w: 3.8, line: 1,
    hung: [[wood(118, 0.72), 29], [brass(46, 0.55), 1]],
    veils: [{ from: [-52, 0], to: [-92, 0], stops: [[0, 1], [1, 0.25]] }],
  });
