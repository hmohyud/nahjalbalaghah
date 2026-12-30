/**
 * The index of terms. "A bottomless ocean, an overwhelming torrent": so al-Raḍī calls ʿAlī's words in his introduction, and
 * the Arabic word for a dictionary, qāmūs, is a word for the ocean. A sewn ship of the Arab seas crosses it, "like a Dārī
 * sail hoisted by a boatman" (Nahj al-Balāghah, Oration 163; Dārīn was a harbour of Bahrain).
 */
import { add, beside, between, cell, chance, draw, f, fill, flow, go, group, lift, mix, part, picture, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { hatched } from './bands.mjs';

/** One row of waves from x1 leftwards to x0, their troughs at y: each swells to a crest that rolls in on itself, and the
 *  next one begins where it falls. `long` and `high`: of one wave; `shut`: how far down it hides what is behind it;
 *  `under`: how many lines follow its back */
function waves({ x0, x1, y, long, high, any, line, shut = high * 3, rolled = 0.8, under = 3 }) {
  const [edge, lines, inner] = [[], [], []];
  for (let x = x1; x > x0; ) {
    const roll = any() < rolled;
    const [L, A] = [long * (0.8 + 0.45 * any()), high * (roll ? 0.82 + 0.4 * any() : 0.5 + 0.25 * any())];
    const T = [x - L, y - A];
    const back = trace([[x, y], [mix(x, T[0], 0.3), y - A * 0.12], [mix(x, T[0], 0.62), y - A * 0.55], [mix(x, T[0], 0.86), y - A * 0.93], T], 2);
    const r = A * 0.36;
    const c = add(T, [-A * 0.05, r]);
    const turn = (from, to, k = 1) => steps(18, 0, 1).map((t) => go(c, mix(from, to, t), r * mix(1, k, t)));
    const last = [T[0] - A * 1.15, y];
    const fall = roll
      ? trace([go(c, 112, r * 0.66), [T[0] + A * 0.17, y - A * 0.2], [T[0] - A * 0.28, y - A * 0.01], last], 1.5)
      : trace([T, [T[0] - A * 0.62, y - A * 0.72], [T[0] - A * 1.1, y - A * 0.2], [T[0] - A * 1.9, y]], 1.5);
    if (roll) lines.push([...back, ...turn(-90, -395, 0.3)], fall);
    else lines.push([...back, ...fall.slice(1)]);
    edge.push(...back, ...(roll ? turn(-90, -256) : []), ...fall);
    const m = Math.round(under * (roll ? 1 : 0.6));
    for (let k = 1; k <= m; k++) inner.push(part(beside(back, (u) => A * 0.19 * k * (1 - 0.4 * u)), 0.12 + 0.11 * k + 0.1 * any(), (roll ? 0.97 : 0.9) - 0.055 * k));
    x = fall.at(-1)[0];
  }
  if (!edge.length) return '';
  return fill(straight([...edge.filter((_, i) => i % 2 === 0), edge.at(-1), [edge.at(-1)[0], y + shut], [edge[0][0], y + shut]], true), 0) + draw(flow(lines), line) + draw(flow(inner), line * 0.7, 0.85);
}

/**
 * The ship, sailing to the left; its water line at 0, 0, z times its size, which is 200 long and 124 high: planks sewn
 * together with cord, a raised stern with its windows, two masts, and long yards that carry a sail of three corners.
 * `fine`: whether it is large enough for the cords and the ropes
 */
function ship(z, line, fine = true) {
  const thin = line * 0.7;
  const s = (p) => p.map(([x, y]) => [x * z, y * z]);
  const sheer = trace(s([[-112, -41], [-86, -28], [-46, -18], [0, -15.4], [44, -20], [70, -29], [88, -40]]), 2);
  const keel = trace(s([[-112, -41], [-98, -24], [-80, -4], [-64, 9], [0, 13], [58, 11], [76, 5], [84, -14], [88, -40]]), 2);
  const hull = shapes([[...sheer, ...keel.slice().reverse()]]);
  // the lines of its planks lie between the two edges
  const [top, low] = [ruler(sheer), ruler(keel)];
  const plank = (t) => steps(40, 0.03, 0.985).map((u) => between(top.at(u).p, low.at(u).p, t));
  const seams = fine ? [0.3, 0.46, 0.62, 0.78] : [0.36, 0.64];
  const stitches = seams.slice(0, 3).flatMap((t, i) => { const l = ruler(plank(t)); return times(22, (k) => (k + 0.5 + (i % 2) * 0.5) / 23).map((u) => straight([l.at(u, 1.7 * z).p, l.at(u, -1.7 * z).p])); });
  const rail = beside2(sheer, 3.4 * z);
  const wale = plank(0.13);
  // the stern: a gallery of arched windows, and the rudder hung behind it
  const stern = shapes([[...trace(s([[56, -24], [72, -30], [88, -40]]), 1.5), ...trace(s([[88, -40], [96, -58], [93, -60]]), 1.5), ...trace(s([[93, -60], [76, -49], [58, -43]]), 1.5), ...trace(s([[58, -43], [55.4, -34], [56, -24]]), 1.5)]], { corner: 30 });
  const lights = [0, 1, 2, 3].map((i) => { const [x, y] = [62 + i * 7.6, -29.6 - i * 3.4 - i * i * 0.35]; const h = 9; return straight(s([[x, y], [x + 0.5, y - h * 0.62], [x + 2.6, y - h], [x + 4.6, y - h * 0.74], [x + 4.8, y - 1.8]]), true); });
  const rudder = shapes([[...trace(s([[88, -34], [97, -31], [99, -8], [97, 10]]), 1.5), ...trace(s([[97, 10], [84, 11], [85, -8], [88, -34]]), 1.5)]], { corner: 30 });
  // masts and yards. A yard bends under its sail
  const spar = (a, b, bend, w) => { const m = add(between(...s([a, b]), 0.5), go([0, 0], Math.atan2(b[1] - a[1], b[0] - a[0]) * (180 / Math.PI) - 90, bend * z)); return { line: trace([a.map((n) => n * z), m, b.map((n) => n * z)], 2), w }; };
  const wood = ({ line: l, w }, v = 0.46) => cell(shapes([ribbon(l, (t) => w * z * (0.45 + 0.55 * Math.sin(Math.PI * mix(0.12, 0.88, t))))]), v, thin);
  const sail = ({ tack, peak, clew, bend, belly, n }) => {
    const yard = spar(tack, peak, bend, 3.4);
    const [T, P, C] = s([tack, peak, clew]);
    const leech = trace([P, add(between(P, C, 0.5), [belly * z, 0]), C], 2);
    const foot = trace([T, add(between(T, C, 0.45), [0, belly * 0.7 * z]), C], 2);
    const body = shapes([[...yard.line, ...leech.slice(1), ...foot.slice().reverse().slice(1)]], { corner: 30 });
    const [Y, F, E] = [ruler(yard.line), ruler(foot), ruler(leech)];
    // its cloths run down from the yard, beside the edge that is free
    const cloths = times(n - 1, (i) => (i + 1) / n).map((u) => { const a = Y.at(mix(0.06, 1, u)).p; const b = F.at(mix(0.1, 1, u)).p; return trace([a, add(between(a, b, 0.5), [belly * z * (0.4 + 0.6 * u), 0]), b], 3); });
    const hem = trace([Y.at(0.03).p, ...[0.25, 0.5, 0.75].map((u) => add(F.at(u).p, [0, -4.6 * z])), add(C, [-1 * z, -4.8 * z])], 3);
    const shade = shapes([[...cloths.at(-2), ...leech.slice().reverse()]]);
    return { ground: body, paint: cell(body, 0.05, line) + wash(shade, 0.12) + draw(flow(cloths), thin * 0.85, 0.85) + draw(flow([hem]), thin * 0.8) + wood(yard) + (fine ? draw(times(Math.round(n * 1.6), (i) => (i + 0.7) / (n * 1.6)).map((u) => straight([Y.at(u, 1.9 * z).p, Y.at(u, -2.6 * z).p])).join(''), thin * 1.1) : '') };
  };
  const masts = [spar([4, -12], [-12, -112], 0, 5), spar([56, -36], [48, -86], 0, 3.8)];
  const main = sail({ tack: [-101, -36], peak: [50, -121], clew: [47, -31], bend: 7, belly: 9, n: fine ? 9 : 6 });
  const after = sail({ tack: [20, -52], peak: [100, -100], clew: [98, -58], bend: 4, belly: 5, n: fine ? 6 : 4 });
  const ropes = [[[-12, -110], [-88, -31]], [[-12, -110], [-34, -20]], [[-12, -110], [22, -20]], [[-12, -110], [40, -24]], [[47, -31], [72, -44]], [[48, -84], [80, -52]], [[48, -84], [30, -22]]].map((q) => straight(s(q)));
  const pennant = shapes([[...trace(s([[-12, -114], [-26, -119], [-40, -112], [-56, -117]]), 1.5), ...trace(s([[-56, -117], [-46, -112.4], [-52, -108.6]]), 1.5), ...trace(s([[-52, -108.6], [-40, -106.4], [-26, -112], [-12, -108.6]]), 1.5)]], { corner: 40 });
  return {
    ground: hull + main.ground + after.ground + stern + rudder,
    paint: [
      cell(rudder, 0.4, line), draw(ropes.slice(3).join(''), thin * 0.8), wood(masts[1], 0.4), after.paint, draw(ropes.slice(0, 3).join(''), thin * 0.8),
      wood(masts[0], 0.4), cell(pennant, 0.4, thin), main.paint,
      cell(stern, 0.16, line), cell(lights.join(''), 0.62, thin * 0.8),
      cell(hull, 0.14, line), wash(shapes([[...plank(0.55), ...keel.slice().reverse()]]), 0.14), draw(flow(seams.map(plank)), thin), fine ? draw(stitches.join(''), thin * 0.9) : '',
      fine ? hatched(wale, 6 * z, { long: 7.6 * z, lines: 2, ground: 0.03, rule: thin, thin: thin * 0.8 }) : '', cell(shapes([rail]), 0.44, thin),
      cell(shapes([ribbon(trace(s([[-112, -41], [-117, -47], [-123, -48]]), 1.2), (t) => mix(5, 2.4, t) * z)]), 0.44, thin),
    ],
  };
}
/** A strip above a line */
const beside2 = (l, w) => ribbon(l.map(([x, y]) => [x, y - w * 0.4]), w);

const scene = (frame, at, z, line, parts, veils, fine = true) => {
  const q = ship(z, line, fine);
  const put = `transform='translate(${f(at[0])} ${f(at[1])})rotate(-1.5)'`;
  const rows = parts(lift('ship', group(put, q.paint.flat(9).join(''))));
  const n = rows.flat(9).length - 1;
  return {
    // she rides on the water, and the nearer a row of waves, the further it goes
    moves: { ship: { sway: 1.1, heave: [0, 1.6 * z], at, every: 6.4 }, ...Object.fromEntries(times(n, (i) => [`wave-${i}`, { heave: [(i % 2 ? -1 : 1) * (3 + i * 0.9) * z ** 0.5, 0], every: 7.4 + ((i * 1.7) % 3), late: (i * 0.4) % 1.5 }])) },
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${lift('ship', `<path ${put} d='${q.ground}'/>`)}</svg>`,
    gold: picture(frame, rows, { veils }),
  };
};

/** For a wide window: 0, 0 is where the site's header ends at the window's right edge. The box begins 137 lower, and
 *  reaches to x = -176 on a window of 1440; beside it the sea goes on down */
export const wide = () => {
  const any = chance(21);
  const far = [[119, 30, 4.6], [126, 36, 6.4]];
  const near = [];
  for (let [y, long, high] = [136, 42, 9]; y < 540; y += high * 1.28, long *= 1.11, high *= 1.135) near.push([y, long, high]);
  const row = ([y, long, high], i) => lift(`wave-${i}`, waves({ x0: -640, x1: 30 + long * any(), y, long, high, any, line: 0.72 + 0.03 * i, under: i < 2 ? 1 : i < 5 ? 2 : 4 }));
  return scene([-640, 0, 640, 540], [-158, 126], 0.97, 1, (boat) => [far.map(row), boat, near.map((r, i) => row(r, i + 2))], [
    { from: [-270, 0], to: [-600, 0], stops: [[0, 1], [0.4, 0.62], [1, 0.08]] }, { from: [0, 160], to: [0, 536], stops: [[0, 1], [0.5, 0.6], [1, 0.05]] },
  ]);
};

/** For a phone or a tablet: along the page's foot, on the edge of what follows it */
export const small = () => {
  const any = chance(9);
  const row = ([y, long, high], i) => lift(`wave-${i}`, waves({ x0: -390, x1: 12 + long * any(), y, long, high, any, line: 0.7, under: i ? 2 : 1 }));
  return scene([-390, -48, 390, 50], [-84, -6], 0.335, 0.8, (boat) => [[[-8, 17, 3], [-5.4, 20, 3.8]].map(row), boat, row([-1, 24, 5.2], 2), row([3.4, 28, 6.4], 3)], [{ from: [-150, 0], to: [-386, 0], stops: [[0, 1], [0.5, 0.55], [1, 0.08]] }], false);
};
