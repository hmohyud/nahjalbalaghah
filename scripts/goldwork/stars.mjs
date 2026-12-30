/**
 * Page not found. "He made its stars waymarks through which those lost in the myriad valleys of the earth's provinces
 * are guided" (Nahj al-Balāghah, Oration 180). The north, as the Arabs found it at night: the seven stars of Banāt
 * Naʿsh (the Great Bear) stand low over the sands, the two at the front of the bier point to al-Jady, the Pole Star,
 * and by it are the two calves, al-Farqadān. The stars are in their true places; round the pole goes the turning of the
 * night, in fine lines that run out behind the words.
 */
import { add, arc, blade, cell, draw, fill, flow, go, group, lift, mix, moved, moving, painted, part, picture, ruler, shapes, straight, sub, times, trace, wash } from './tools.mjs';
import { star } from './bands.mjs';
import { light } from './lamp.mjs';

/** Right ascension and declination in degrees, and brightness (2000.0) */
const BEAR = { dubhe: [165.93, 61.75, 1.8], merak: [165.46, 56.38, 2.4], phecda: [178.46, 53.69, 2.4], megrez: [183.86, 57.03, 3.3], alioth: [193.51, 55.96, 1.8], mizar: [200.98, 54.93, 2.3], alkaid: [206.89, 49.31, 1.9] };
const CALVES = { yildun: [263.05, 86.59, 4.4], epsilon: [251.49, 82.04, 4.2], zeta: [236.01, 77.79, 4.3], eta: [244.38, 75.76, 5], kochab: [222.68, 74.16, 2.1], pherkad: [230.18, 71.83, 3] };

/** A star: eight points of two squares, and eight needles of light, the upright ones longest; r: of its body */
function sparkle([x, y], r, line, turn = 0) {
  const put = ([a, b]) => { const p = go([0, 0], turn, 1); return [x + a * p[0] - b * p[1], y + a * p[1] + b * p[0]]; };
  const needles = times(8, (i) => { const [a, l, w] = [i * 45, r * (i % 2 ? 2.1 : 3.3), r * 0.2]; const m = go([0, 0], a, r * 1.05); const side = go([0, 0], a + 90, w); return blade(put(go([0, 0], a, r * 0.8)), put(add(m, side)), put(go([0, 0], a, l)), put(add(m, side, -1))); });
  return fill(needles.join(''), 0.85) + cell(star(r, put), 0.5, line) + (r > 3.4 ? cell(star(r * 0.5, put), 0.05, line * 0.8) : '');
}

/**
 * The sky: `pole`, the place of the Pole Star; `deg`, how many pixels a degree is; `down`, which way from the pole the
 * front of the Bear stands (90: straight down); `size`: of a star of the second magnitude. In parts: the turning of the
 * night, the Bear, the calves, and the way from the Bear to the pole
 */
function sky({ pole, deg, down, size, trails, line = 1 }) {
  const place = ([ra, dec]) => go(pole, down + ra - BEAR.dubhe[0], (90 - dec) * deg);
  const [bear, calves] = [BEAR, CALVES].map((list) => Object.fromEntries(Object.entries(list).map(([n, s]) => [n, { p: place(s), r: size * 10 ** ((2 - s[2]) * 0.13) }])));
  const short = (a, b) => { const l = Math.hypot(...sub(b.p, a.p)); const gap = (q) => Math.min(l * 0.3, q.r * 2.1); return straight([add(a.p, sub(b.p, a.p), gap(a) / l), add(b.p, sub(a.p, b.p), gap(b) / l)]); };
  const chain = (list) => list.slice(1).map((q, i) => short(list[i], q)).join('');
  const b = bear;
  const c = calves;
  const north = { p: pole, r: size * 1.9 };
  // from the front of the Bear to the pole: a line of dashes that grow longer on the way
  // each star twinkles in its own time
  const twinkling = (list, k) => Object.entries(list).map(([n, { p, r }], i) => moving(n, { breathe: 0.4, grow: 0.84, at: p, every: 3.8 + ((i * 1.9 + k) % 3.1), late: (i * 1.3 + k) % 2.6 }, { paint: sparkle(p, r * (k ? 1 : 1.16), line * (k ? 0.7 : 0.8)) })).flat();
  const [seven, six] = [twinkling(b, 0), twinkling(c, 0.7)];
  const way = trace([bear.dubhe.p, pole], 2);
  const { total, at } = ruler(way);
  const [from, to] = [bear.dubhe.r * 3.6, total - size * 7];
  const n = Math.max(4, Math.round((to - from) / (size * 3.4)));
  const dashes = times(n, (i) => { const [s0, s1] = [mix(from, to, (i + 0.14) / n), mix(from, to, (i + 0.66) / n)]; return straight([at(s0 / total).p, at(s1 / total).p]); });
  return {
    night: trails.map(([r, a0, a1, w]) => draw(flow([arc(pole, r, a0, a1, 6)]), w * line)).join(''),
    bear: draw(chain([b.dubhe, b.merak, b.phecda, b.megrez, b.dubhe]) + chain([b.megrez, b.alioth, b.mizar, b.alkaid]), line) + painted(seven).join(''),
    calves: draw(chain([north, c.yildun, c.epsilon, c.zeta, c.kochab, c.pherkad, c.eta, c.zeta]), line * 0.75, 0.75) + painted(six).join(''),
    way: draw(dashes.join(''), line * 1.1),
    moves: { bear: moved(seven), calves: moved(six) },
  };
}
/** The Pole Star, with its light */
const jady = (pole, size, beams, line) => [lift('beams', light(pole, size * 2.6, { from: 0, to: 360, every: 7.5, reach: () => beams, needle: 1.5, line: line * 0.8 })), sparkle(pole, size * 1.75, line)];
const BEAMS = { beams: { breathe: 0.4, every: 6.8 } };

/**
 * Dunes, the farthest first. `ridge`: from the window's edge to where it runs out on the left; `top`: where along it,
 * 0 to 1, the sharp edge between its two sides begins, and `edge`, how that comes down from there; what lies on the
 * window's side of it is in the shade, and on the other side the wind has left its ripples
 */
function sands(dunes, foot, line = 1) {
  const ground = [];
  const paint = dunes.map(({ ridge, top, edge, ripples = 5, tone = 0.1, shade = 0.2 }, k) => {
    const l = trace(ridge, 4);
    const body = shapes([[...l, [l.at(-1)[0], foot], [l[0][0], foot]]]);
    ground.push(body);
    const { at, total } = ruler(l);
    const p = at(top).p;
    const knife = trace([p, ...edge.map((d) => add(p, d))], 3);
    const dark = shapes([[...part(l, 0, top), ...knife.slice(1), [knife.at(-1)[0], foot], [l[0][0], foot]]]);
    // ripples follow the back of the dune and die out one after another
    const waves = times(ripples, (i) => {
      const [s0, s1] = [top + (16 + 13 * i) / total, top + (1 - top) * (0.5 + 0.16 * ((i * 2) % 3))];
      const deep = 7 + 9.5 * i;
      return part(l, s0, s1).map(([x, y], j, q) => { const u = j / (q.length - 1); return [x, y + deep * (1 - 0.62 * u) + Math.sin(u * 13 + i * 1.7) * 1.2]; });
    });
    return `<clipPath id='d${k}'><path d='${body}'/></clipPath>` + cell(body, tone, line) + group(`clip-path='url(#d${k})'`, wash(dark, shade), draw(flow(waves), line * 0.6, 0.8), draw(flow([knife]), line * 0.9));
  });
  return { ground: ground.join(''), paint };
}

const scene = (frame, { pole, size, beams, heaven, earth, veils, line }) => ({
  moves: { ...heaven.moves.calves, ...heaven.moves.bear, ...BEAMS },
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${earth.ground}'/></svg>`,
  gold: picture(frame, [heaven.night, heaven.calves, heaven.bear, heaven.way, jady(pole, size, beams, line), earth.paint], { veils }),
});

/** For a wide window; 0, 0 is the foot of the page at the window's edge. The words stand between x = -960 and -480 */
export const wide = () => {
  const [pole, size] = [[-196, -372], 5.6];
  return scene([-1100, -458, 1100, 460], {
    pole, size, beams: 62, line: 1,
    heaven: sky({ pole, deg: 7.7, down: 84, size, line: 1, trails: [[96, 128, 216, 0.6], [121, -20, 66, 0.6], [150, 158, 232, 0.6], [178, 20, 78, 0.6], [262, 140, 186, 0.7], [292, 150, 208, 0.6], [372, 136, 196, 0.6], [424, 128, 186, 0.7], [470, 142, 176, 0.6], [540, 132, 184, 0.6], [612, 138, 188, 0.6], [690, 144, 182, 0.6], [770, 150, 186, 0.6], [850, 154, 182, 0.6]] }),
    earth: sands([
      { ridge: [[8, -66], [-50, -80], [-96, -84], [-170, -66], [-280, -36], [-420, -22], [-580, -14], [-760, -4], [-860, 2]], top: 0.112, edge: [[14, 14], [16, 32], [40, 52], [52, 78]], tone: 0.07, ripples: 4 },
      { ridge: [[8, -22], [-70, -30], [-170, -48], [-240, -55], [-330, -36], [-470, -13], [-600, 2]], top: 0.4, edge: [[16, 9], [34, 14], [48, 26], [92, 38], [128, 58]], tone: 0.1, ripples: 3 },
    ], 4),
    veils: [{ from: [-440, 0], to: [-1100, 0], stops: [[0, 1], [0.08, 0.42], [0.55, 0.24], [0.79, 0], [1, 0]] }],
  });
};

/** On a tablet the Bear stands on its tail beside the words, as it does on winter evenings */
export const middle = () => {
  const [pole, size] = [[-148, -350], 4.2];
  return scene([-820, -400, 820, 402], {
    pole, size, beams: 40, line: 0.95,
    heaven: sky({ pole, deg: 4.9, down: 44, size, line: 0.95, trails: [[70, 110, 200, 0.6], [92, -30, 26, 0.6], [240, 60, 128, 0.6], [270, 98, 160, 0.6], [330, 104, 168, 0.6], [392, 112, 172, 0.6], [456, 118, 170, 0.6], [530, 126, 176, 0.6], [610, 138, 178, 0.6]] }),
    earth: sands([
      { ridge: [[8, -54], [-44, -68], [-84, -70], [-150, -52], [-240, -30], [-360, -18], [-520, -10], [-640, 2]], top: 0.13, edge: [[12, 12], [14, 27], [32, 44], [40, 66]], tone: 0.07, ripples: 4 },
      { ridge: [[8, -16], [-60, -24], [-140, -38], [-196, -43], [-270, -27], [-380, -9], [-460, 2]], top: 0.43, edge: [[13, 7], [28, 11], [40, 21], [74, 31], [100, 46]], tone: 0.1, ripples: 2 },
    ], 4),
    veils: [{ from: [-156, 0], to: [-820, 0], stops: [[0, 1], [0.06, 0.4], [0.6, 0.22], [1, 0]] }],
  });
};

/* On a phone it goes round the words, the Pole Star over the end of the title and the Bear along the foot of the page.
   The words between them take more lines on one phone than on another, so these are two pictures, and the way from the
   Bear to the pole fades out in the middle */
const PHONE = { deg: 9.5, down: 82.5, size: 4, line: 0.95 };

/** The top; 0, 0 is where the site's header meets the window's edge */
export const small = () => {
  const pole = [-50, 38];
  const { night, calves, way, moves } = sky({ ...PHONE, pole, trails: [[58, 100, 190, 0.6], [84, 108, 168, 0.6], [150, 84, 128, 0.6]] });
  return { moves: { ...moves.calves, ...BEAMS }, gold: picture([-390, 0, 390, 230], [night, calves, way, jady(pole, PHONE.size, 32, PHONE.line)], { veils: [{ c: [-250, 120], r: [250, 90], stops: [[0, 0.2], [0.6, 0.24], [1, 1]] }, { from: [0, 100], to: [0, 228], stops: [[0, 1], [0.4, 0.5], [1, 0]] }] }) };
};

/** The foot; 0, 0 is the foot of the page at the window's edge */
export const foot = () => {
  const { bear, way } = sky({ ...PHONE, pole: [-41, -356], trails: [] });
  const earth = sands([{ ridge: [[8, -21], [-16, -24], [-34, -17], [-62, -9], [-130, -5], [-230, -3], [-330, 2]], top: 0.075, edge: [[3, 5], [3, 10], [9, 16], [12, 26]], tone: 0.09, ripples: 1 }], 4);
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-390 -210 390 212' width='390' height='212'><path d='${earth.ground}'/></svg>`,
    gold: picture([-390, -210, 390, 212], [bear, way, earth.paint], { veils: [{ from: [0, -120], to: [0, -206], stops: [[0, 1], [0.4, 0.5], [1, 0]] }] }),
  };
};
