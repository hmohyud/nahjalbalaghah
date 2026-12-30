/**
 * The saying of the day. "Light your lamp from the flame of one who gives counsel and heeds it" (Nahj
 * al-Balāghah, Oration 102): a glass lamp hangs in the dark band, of the kind that hung in the mosques of
 * Cairo and Damascus, and its light goes out from it in fine rays, like those of a shamsa, the little sun that
 * opens a manuscript, and is gone before the words.
 */
import { dots, draw, ease, f, fill, go, group, lift, mix, picture, ribbon, shapes, steps, straight, times, trace } from './tools.mjs';
import { cable, hatched, plain, plait } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';

/** The leaves of the palmette that stay clear when it is small */
const SPRIG = parts.crown.slice(4);

/**
 * The lamp by itself, `z` times its size: 176 wide, its rim at y = 0 and its foot at 228. `paint`: the gold of
 * it, `ground`: its silhouette, `hold`: where its chains take hold.
 */
export function lamp(z = 1, { line = 1.15 } = {}) {
  const k = 0.13;
  const sized = (list) => list.map((p) => p.map((v) => v * z));
  const neck = turned(sized([[0, 82], [14, 74], [40, 60], [66, 49.6], [84, 46], [90, 46.6]]), k);
  const belly = turned(sized([[91, 49], [98, 62], [112, 78], [130, 87], [146, 88], [164, 80], [182, 63], [196, 45], [205, 36]]), k);
  const foot = turned(sized([[203, 35], [210, 36], [219, 42], [228, 50]]), k);
  const thin = line * 0.72;
  const clip = (id, part) => `<clipPath id='${id}'><path d='${shapes([part.outline()])}'/></clipPath>`;
  const sprig = (part, deg, y, size, drop) => laid(SPRIG, ([u, v]) => part.lay(deg, y * z, size * z)([u, v - drop]), { line: thin, dark: 0.42, near: 0.1 });
  const petal = (put, half) => shapes([[...half.map(put), ...sized(half).map(([x, y]) => [-x / z, y / z]).reverse().map(put)]]);

  /* tongues round the shoulder and under the belly */
  const tongues = (part, n, y0, y1) => part.tongues(n, y0 * z, y1 * z);

  /* the front of the belly: a ring tied to the rules above and below it, a palmette standing to either side */
  const heart = 139;
  const ring = steps(48, 0, 360).map((a) => belly.lay(0, heart * z, z)(go([0, 0], a, 20)));
  const petals = times(8, (i) => petal(belly.lay(0, heart * z, z, i * 45), trace([[0, -3.2], [4.8, -8.6], [3.6, -13], [0, -16.4]], 1.5)));

  const mouth = steps(48, 0, 360).map((a) => neck.at(a, 0));
  const inside = mouth.map(([x, y]) => [x * 0.94, y * 0.84 + 0.4 * z]);
  const drop = (left, right) => sized([...trace(left, 2), ...trace(right, 2).slice(1)]);
  const flame = drop([[0, 7], [-9.6, 1], [-13, -10], [-9, -22], [-2.6, -33], [2.6, -50]], [[2.6, -50], [5.4, -36], [11, -23], [13, -11], [9.6, 1], [0, 7]]);
  const core = drop([[0.4, 4], [-4.2, -1], [-5.4, -8], [-1.8, -16], [1, -26]], [[1, -26], [3.6, -16.6], [5.8, -8], [4.4, -1], [0.4, 4]]);

  /* the handles: glass drawn out into a loop, with a tail that runs down the belly */
  const handles = [-1, 1].map((q) => {
    const loop = trace(sized([[74, 107], [84, 101], [93.5, 104], [96, 113], [92, 122], [86.4, 130], [84.6, 142], [87, 151]].map(([x, y]) => [q * x, y])), 2);
    return { d: shapes([ribbon(loop, (s) => mix(4.8, 2, ease(0.62, 1, s)) * z)]), hold: [q * 90.5 * z, 101.5 * z] };
  });

  const band = (kind, part, y, w, long) => kind(part.ring(y * z), w * z, { turned: true, long: long * z, thin: 0.72, rule: thin });
  const ruled = (part, y, w, gold) => plain(part.ring(y * z), w * z, { gold, rule: thin });
  const glass = (part, light) => { const d = shapes([part.outline()]); return fill(d, 0.1) + `<path d='${d}' fill='url(#${light})' stroke='none'/>`; };
  const edge = (part) => draw(shapes([part.outline()]), line);
  const petalled = (list, first, second) => list.map((d, i) => fill(d, i % 2 ? second : first) + draw(d, thin)).join('');

  const paint = [
    clip('a', neck), clip('b', belly), clip('c', foot),
    glass(foot, 'l'), group("clip-path='url(#c)'", band(hatched, foot, 217, 10, 13)), ruled(foot, 226.6, 3.6, 0.5), edge(foot),
    glass(belly, 'l'),
    group("clip-path='url(#b)'", petalled(tongues(belly, 13, 168, 202), 0.32, 0.08), petalled(tongues(belly, 13, 111, 92), 0.08, 0.32), sprig(belly, -47, heart, 0.29, 74), sprig(belly, 47, heart, 0.29, 74), ruled(belly, 114, 5, 0.46), ruled(belly, 164, 5, 0.46)),
    fill(shapes([ring]), 0.05), plain(ring, 4.2 * z, { gold: 0.5, rule: thin }), petalled(petals, 0.55, 0.14), dots([[...belly.at(0, heart * z), 2 * z]]), edge(belly),
    glass(neck, 'n'),
    group("clip-path='url(#a)'", sprig(neck, -64, 44, 0.44, 82), sprig(neck, 64, 44, 0.44, 82), sprig(neck, 0, 44, 0.44, 82), band(cable, neck, 8, 9, 7), band(plait, neck, 77, 10, 12), ruled(neck, 87, 6, 0.5)),
    edge(neck),
    /* its mouth, and the flame in it */
    fill(shapes([mouth]), 0.52), fill(shapes([inside]), 0.16), draw(shapes([mouth, inside]), thin), lift('flame', fill(shapes([flame]), 0.42), fill(shapes([core]), 0.95), draw(shapes([flame]), line)), ruled(neck, 0.4, 2.6, 0.7),
    handles.map(({ d }) => fill(d, 0.5) + draw(d, thin)).join(''),
  ].join('');

  const ground = [foot, belly, neck].map((part) => shapes([part.outline()])).join('') + shapes([mouth, flame]) + handles.map((h) => h.d).join('');
  const glow = (id, y, r, a) => round(id, [0, y * z], r * z, [[0, a], [1, 0]]);
  return { paint, ground, hold: handles.map((h) => h.hold), defs: glow('n', 4, 84, 0.55) + glow('l', 112, 96, 0.36) };
}
const round = (id, [x, y], r, stops) => `<radialGradient id='${id}' gradientUnits='userSpaceOnUse' cx='${f(x)}' cy='${f(y)}' r='${f(r)}'>${stops.map(([o, a]) => `<stop offset='${+o.toFixed(3)}' stop-color='#fff' stop-opacity='${a}'/>`).join('')}</radialGradient>`;

/** A chain of long slender links, from the lamp upwards: one seen from the front, the next from its edge. Each kind
 *  is a single dashed line, so a chain may be as long as it likes. */
function links(from, to, { long = 13, edge = 8, wide = 3.2, line = 0.8 } = {}) {
  const d = straight([from, to]);
  const dashed = (w, dash, start, stroke = '') => `<path d='${d}' stroke-width='${w}' stroke-dasharray='${f(dash)} ${f(long + edge - dash)}' stroke-dashoffset='${f(-start)}'${stroke}/>`;
  return {
    gold: dashed(wide, long - wide, wide / 2) + dashed(f(wide - 2 * line), long - wide, wide / 2, " stroke='#000'") + dashed(f(line * 1.5), edge + 2, long - 1),
    ground: `<path d='${d}' stroke='#000' stroke-width='${wide + 3}'/>`,
  };
}

/**
 * The light, from `r` out: rays like needles, and hairlines between them, as round a shamsa. A ray thins into dashes, and the dashes grow short and far between. `reach(deg)`: how far it goes;
 * `needle`: how broad a ray is where it is broadest.
 */
export function light(c, r, { from, to, every, reach, needle = 2.6, line = 0.8 }) {
  const [needles, lines] = [[], []];
  steps(Math.round((to - from) / every), from, to).forEach((a, i) => {
    const long = i % 2 === 0;
    const l = reach(a) * (long ? 1 : 0.55);
    if (reach(a) < 14) return;
    const at = (d) => go(c, a, r + d);
    const [root, end] = [long ? 2 : 4, mix(2, l, 0.5)];
    if (long) needles.push(ribbon(steps(16, root, end).map(at), (s) => (s < 0.2 ? needle * ease(-0.06, 0.2, s) : mix(needle, line * 0.7, ((s - 0.2) / 0.8) ** 0.7))));
    else lines.push(straight([at(root), at(end)]));
    for (let d = end + 5, dash = long ? 12 : 8, gap = 5; d + dash < l + 4; d += dash + gap, dash = Math.max(3, dash * 0.76), gap *= 1.2) lines.push(straight([at(d), at(d + dash)]));
  });
  return draw(lines.join(''), line) + fill(shapes(needles), 0.9);
}

/* ------------------------------------------------------------------ the three pictures */

/**
 * The lamp hung with its rim at `at`, k times its size, its chains going up to `top`; round `c`, `r` out, its
 * light. `strong` and `weak`: how clear the rays are where they begin and `far` from the middle.
 */
function hung(box, { at: [x, y], k, top, lean = 10, c, r, sway, every, rays, strong = 0.85, weak = 0.16, far, glow = 150, bright = 0.2 }) {
  const body = lamp(k);
  const swing = { sway, at: [x, top], every };
  const put = `translate(${f(x)} ${f(y)})`;
  const chains = body.hold.map(([a, b], i) => { const h = [x + a, y + b]; return links(h, [h[0] + (i ? -lean : lean), top]); });
  const [X, Y, W, H] = box.map(f);
  const whole = `M${X} ${Y}h${W}v${H}h-${W}z`;
  return {
    gold: picture(
      box,
      [
        lift('light', `<circle cx='${f(x)}' cy='${f(y - 8)}' r='${glow}' fill='url(#h)' stroke='none'/>`, group("mask='url(#q)'", light(c, r, rays))),
        lift('lamp', chains.map((q) => q.gold).join(''), group(`transform='${put}'`, body.paint)),
      ],
      { defs: body.defs + round('h', [x, y - 8], glow, [[0, bright], [0.4, bright * 0.45], [1, 0]]) + round('f', c, far, [[r / far, strong], [1, weak]]) + `<mask id='q' maskUnits='userSpaceOnUse' x='${X}' y='${Y}' width='${W}' height='${H}'><path d='${whole}' fill='url(#f)' stroke='none'/></mask>` },
    ),
    under:
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${X} ${Y} ${W} ${H}' width='${W}' height='${H}'>` +
      `${lift('lamp', chains.map((q) => q.ground).join(''), `<path transform='${put}' d='${body.ground}' stroke='#000' stroke-width='6' stroke-linejoin='round'/>`)}</svg>`,
    moves: { light: { ...swing, breathe: 0.5, pulse: 5.2 }, lamp: swing, flame: { flicker: 0.07, at: [x, y + 7 * k], every: 4.6, in: 'lamp' } },
  };
}

const hill = (a, at, wide) => Math.exp(-(((a - at) / wide) ** 2));

/** Beside the words on a wide window, its middle at [245, 443], which is the middle of the band. The rays go out all
 *  round, short towards the words and long above and below them. (The chains go on far above it, for a long saying
 *  in a tall band.) */
export const wide = () =>
  hung([0, -400, 800, 1686], {
    at: [246, 373], k: 0.67, top: -400, lean: 16, c: [245, 443], r: 114, far: 520, weak: 0.1, sway: 0.8, every: 9,
    rays: { from: -180, to: 175, every: 5, reach: (a) => 44 * hill(a, 0, 34) + 316 * hill(Math.abs(a), 47, 15) + 17 * hill(Math.abs(a), 90, 20) + 130 * hill(Math.abs(a), 130, 20) + 44 * hill(Math.abs(a), 180, 30) },
  });

/** On a tablet there is no room beside the words: the lamp hangs from the top of the band beside its heading, and
 *  lights the room above them */
export const middle = () =>
  hung([0, -60, 460, 260], {
    at: [102, 46], k: 0.47, top: -60, lean: 7, c: [102, 98], r: 79, far: 340, weak: 0.12, sway: 2.2, every: 7, glow: 120, bright: 0.24,
    rays: { from: -102, to: 36, every: 6, needle: 2.4, reach: (a) => 10 + 216 * hill(a, -32, 21) + 16 * hill(a, -84, 26) + 14 * hill(a, 14, 16) },
  });

/** On a phone, smaller, close to the edge */
export const small = () =>
  hung([0, -60, 390, 240], {
    at: [55, 40], k: 0.45, top: -60, lean: 6, c: [55, 88], r: 69, far: 300, weak: 0.1, sway: 2, every: 7, glow: 110, bright: 0.24,
    rays: { from: -102, to: -6, every: 6, needle: 2.3, reach: (a) => 8 + 196 * hill(a, -41, 17) + 14 * hill(a, -86, 24) },
  });
