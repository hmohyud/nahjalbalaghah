/**
 * Raḍī's conclusion. "I come here to the end of my selection from the words of the Commander of the Faithful", and he
 * leaves "blank pages at the end of each chapter" for what may still be found. The book, finished: closed, with the flap
 * of its cover folded over, as bindings of that time have it, and beside it the leaves left blank; their ruled lines
 * run out along the foot of the page.
 */
import { add, cell, draw, flow, picture, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { star } from './bands.mjs';
import { laid, parts } from './palmette.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/**
 * The closed book: `w` along its near edge, `deep` away from us, `h` thick; the left corner of its near edge at `at`.
 * It lies on its back cover, and its spine is on the right, as Arabic books have it
 */
function closed({ at: [x, y], w, deep, h, lean = [0.4, 0.5], line = 1.1 }) {
  const thin = line * 0.72;
  const fine = line * 0.55;
  const p = (a, b, c) => [x + a + c * lean[0], y - b - c * lean[1]];
  const board = Math.max(2.4, h * 0.11);
  const quad = (...c) => straight(c, true);
  const slab = (b) => ({ front: quad(p(0, b, 0), p(w, b, 0), p(w, b + board, 0), p(0, b + board, 0)), side: quad(p(w, b, 0), p(w, b, deep), p(w, b + board, deep), p(w, b + board, 0)), top: quad(p(0, b + board, 0), p(w, b + board, 0), p(w, b + board, deep), p(0, b + board, deep)) });
  const [low, high] = [slab(0), slab(h - board)];
  // the leaves stand back a little from the boards
  const inn = w * 0.018;
  const block = quad(p(inn, board, inn), p(w, board, inn), p(w, h - board, inn), p(inn, h - board, inn));
  const leaves = steps(Math.max(4, Math.round(h / 3)), board, h - board).slice(1, -1).map((b, i) => straight([p(inn + (i % 3), b, inn), p(w - 1, b, inn)])).join('');
  // the spine: the leather bends round, and the cords under it stand out
  const spine = quad(p(w, 0, 0), p(w, 0, deep), p(w, h, deep), p(w, h, 0));
  const cords = [0.16, 0.38, 0.62, 0.84].map((c) => quad(p(w, 0, deep * c - 2.6), p(w, 0, deep * c + 2.6), p(w, h, deep * c + 2.6), p(w, h, deep * c - 2.6))).join('');
  const t = (u, v) => p(w * u, h, deep * v); // on the cover: u from the fore-edge to the spine, v from the near edge
  const rect = (d, e) => quad(t(d, e), t(1 - d, e), t(1 - d, 1 - e), t(d, 1 - e));
  const k = w / deep;
  // the middle: a rosette, with a palmette above and below it that stands away from it
  const [cu, cv, r] = [0.6, 0.5, 0.17];
  const round = ([a, b]) => t(cu + (a * r) / k / 1, cv + b * r);
  const bud = (q) => laid(BUD, ([a, b]) => t(cu + (a * 0.0032) / k, cv + q * (r * 1.02 + (117 - b) * 0.0022)), { line: thin, dark: 0.5, edge: 0.1, near: 0.1 });
  const corner = (q, s) => { const c = (a, b) => t(q > 0 ? 0.045 + a / k : 0.955 - a / k, s > 0 ? 0.07 + b : 0.93 - b); return shapes([[...trace([c(0, 0.3), c(0.06, 0.22), c(0.12, 0.2)], 1.5), ...trace([c(0.12, 0.2), c(0.13, 0.13), c(0.2, 0.12)], 1.5), ...trace([c(0.2, 0.12), c(0.22, 0.06), c(0.3, 0)], 1.5), c(0, 0)]]); };
  // the flap comes over from the fore-edge and ends in a point
  const flap = [t(0, 0), t(0.2, 0), t(0.36, 0.5), t(0.2, 1), t(0, 1)];
  const inner = [t(0.03, 0.06), t(0.187, 0.06), t(0.328, 0.5), t(0.187, 0.94), t(0.03, 0.94)];
  const leaf = laid(BUD, ([a, b]) => t(0.055 + ((117 - b) / 104) * 0.225, 0.5 + a * 0.0033), { line: thin, dark: 0.5, edge: 0.1, near: 0.1 });
  const body = [spine, low.front, block, high.front, high.top].join('');
  return {
    ground: body, p, top: h,
    paint: [
      cell(spine, 0.42, line), cell(cords, 0.56, thin), cell(low.front, 0.46, thin), cell(block, 0.04, thin), draw(leaves, fine, 0.9), wash(quad(p(inn, h - board, inn), p(w, h - board, inn), p(w, h - board * 2.4, inn), p(inn, h - board * 2.4, inn)), 0.16), cell(high.front, 0.46, thin),
      cell(high.top, 0.2, line), draw(rect(0.018, 0.035) + rect(0.04, 0.065), thin * 0.9), [1, -1].map((s) => cell(corner(-1, s), 0.4, thin)).join(''),
      bud(1), bud(-1), cell(star(1, round), 0.42, line), cell(star(0.7, round), 0.06, thin), cell(star(0.36, round), 0.6, thin),
      // the flap and its shadow
      wash(quad(...flap.slice(1, 4).map((q) => add(q, [w * 0.022, h * 0.05])), t(0.2, 1), t(0.36, 0.5), t(0.2, 0)), 0.2),
      cell(quad(...flap), 0.32, line), draw(quad(...inner), thin * 0.9), leaf,
      draw(quad(p(0, h - board, 0), p(w, h - board, 0), p(w, h, 0), p(0, h, 0)), thin),
    ],
  };
}

/** The blank leaves: `n` of them, one on another and none quite straight; their lines run on to the left */
function blank({ at: [x, y], w, deep, lean = [0.4, 0.5], n = 3, rows = 5, run, line = 1 }) {
  const p = (a, c, d = [0, 0]) => [x + a + c * lean[0] + d[0], y - c * lean[1] + d[1]];
  const sheets = times(n, (i) => { const d = [(n - 1 - i) * -7 + (i % 2) * 5, (i - n + 1) * -2.2]; return straight([p(0, 0, d), p(w, 0, d), p(w, deep, d), p(0, deep, d)], true); });
  const lines = steps(rows - 1, 0.18, 0.84).map((v, i) => straight([p(w * 0.92, deep * v), p(-run * [0.62, 1, 0.8, 0.94, 0.55, 0.86][i], deep * v)]));
  return { ground: sheets.join(''), paint: [...sheets.map((d) => cell(d, 0.045, line)), draw(lines.join(''), line * 0.62, 0.85)] };
}

const scene = (frame, { book, leaves, floor, line, veils }) => {
  const [b, l] = [closed({ ...book, line }), blank({ ...leaves, line })];
  const [[x, y], w] = [book.at, book.w];
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${l.ground}${b.ground}'/></svg>`,
    gold: picture(frame, [draw(flow(floor.map((q) => trace(q, 6))), line * 0.8), l.paint, wash(straight([[x - w * 0.07, y + 1], [x, y - book.h * 0.7], [x, y + 1]], true), 0.14), b.paint], { veils }),
  };
};

/** In the margin beside the end of the page and under it; 0, 0 is the foot of the page at the window's edge */
export const wide = () =>
  scene([-560, -160, 560, 162], {
    line: 1.1, book: { at: [-236, -9], w: 172, deep: 132, h: 36 }, leaves: { at: [-372, -10], w: 116, deep: 92, rows: 6, run: 150 },
    floor: [[[2, -26], [-120, -24], [-400, -20], [-560, -17]]],
    veils: [{ from: [-300, 0], to: [-560, 0], stops: [[0, 1], [0.35, 0.66], [0.72, 0.26], [1, 0]] }],
  });

/** On smaller windows, in the strip under the page */
export const small = () =>
  scene([-390, -78, 390, 80], {
    line: 1, book: { at: [-154, -5], w: 118, deep: 88, h: 20, lean: [0.36, 0.44] }, leaves: { at: [-250, -6], w: 84, deep: 62, lean: [0.36, 0.44], rows: 5, run: 120 },
    floor: [[[2, -14], [-120, -13], [-300, -10], [-390, -9]]],
    veils: [{ from: [-190, 0], to: [-385, 0], stops: [[0, 1], [0.35, 0.66], [0.72, 0.26], [1, 0]] }],
  });
