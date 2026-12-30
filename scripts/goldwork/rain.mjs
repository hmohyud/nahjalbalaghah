/**
 * The prayer for rain (Nahj al-Balāghah, Oration 112): "Unfold your mercy for us with torrential clouds, abundant herbage, and
 * wondrous vegetation. Send us rain in a heavy downpour that revives what had died." Clouds roll in from the window's edge
 * and thin out over the page; under them the rain falls in the margin, and what grows from it stands on the ground there.
 */
import { add, blade, cell, chance, draw, ease, fill, flow, go, mix, moving, ribbon, ruler, shapes, steps, times, trace } from './tools.mjs';
import { laid, parts } from './palmette.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/**
 * A bank of cloud out of billows, [x, y, radius, which way it winds: 1 clockwise or -1], drawn as the painters of books
 * drew it: one mass with a lobed edge, and in every lobe the line of the edge goes on inside and winds itself up.
 */
const bank = (list, line, tone = 0.09) => {
  const hidden = ([x, y], but) => list.some(([a, b, r], i) => i !== but && Math.hypot(x - a, y - b) < r - 0.05);
  const edges = list.flatMap(([x, y, r], i) => {
    const n = Math.round(r * 2.4) + 24;
    const dots = steps(n, 0, 360).slice(0, -1).map((a) => go([x, y], a, r));
    const seen = dots.map((p) => !hidden(p, i));
    if (seen.every(Boolean)) return [[...dots, dots[0]]];
    const first = seen.findIndex((v, k) => v && !seen[(k + n - 1) % n]);
    if (first < 0) return [];
    const runs = [[]];
    times(n, (k) => (first + k) % n).forEach((k) => (seen[k] ? runs.at(-1).push(dots[k]) : runs.at(-1).length && runs.push([])));
    return runs.filter((q) => q.length > 2);
  });
  const mass = list.map(([x, y, r]) => shapes([steps(40, 0, 360).map((a) => go([x, y], a, r))])).join('');
  // the winding of each lobe: from its edge, where that is free, inwards; broad at first and going thin
  const curls = list.map(([x, y, r, o = 1, from = o === 1 ? 160 : 20]) => {
    const all = 520;
    const curl = steps(Math.round(50 + r), 0, all).map((t) => { const k = t / all; return go([x, y + r * 0.1 * k], from + o * t, r * (0.94 - 0.84 * k ** 0.8)); });
    return shapes([ribbon(curl, (s) => line * mix(2.6, 0.7, s) * ease(-0.02, 0.08, s))], { near: 0.2 });
  });
  // a second line inside the edge of the larger ones, on the side the light comes from
  const shine = list.filter(([, , r]) => r > 20).map(([x, y, r, o = 1]) => steps(24, o === 1 ? 200 : 340, o === 1 ? 292 : 248).map((a) => go([x, y], a, r * 0.86)));
  return moving('cloud', { heave: [3.4, 0.7], every: 21 }, { ground: mass, paint: [fill(mass, tone), draw(flow(shine), line * 0.6, 0.6), fill(curls.join(''), 0.8), draw(flow(edges, { near: 0.2 }), line * 1.1)] });
};

/** Rain: long strokes that fall aslant, from the cloud's lower edge `top(x)` to `foot(x)`, thicker below like a drop drawn out */
const rain = (x0, x1, n, top, foot, any, line, lean = -0.16) => {
  const drops = times(n, (i) => {
    const x = mix(x0, x1, (i + any()) / n);
    const [a, b] = [top(x), foot(x)];
    return times(Math.max(1, Math.round((b - a) / 86)), (k, m = Math.max(1, Math.round((b - a) / 86))) => {
      const y = mix(a, b, (k + any() * 0.7) / m);
      const long = Math.min(b - y, mix(24, 62, any()));
      if (long < 10) return '';
      const p = [x + lean * (y - a), y];
      const q = [p[0] + lean * long, y + long];
      const s = 0.6 + long * 0.007;
      return blade(p, [mix(p[0], q[0], 0.72) - s, mix(p[1], q[1], 0.72)], q, [mix(p[0], q[0], 0.72) + s, mix(p[1], q[1], 0.72)]);
    });
  }).flat();
  return moving(`rain${Math.round(x0)}`, { stream: [lean * 104, 104], every: 1.7 }, { paint: cell(drops.join(''), 0.3, line * 0.45) });
};

/** Blades of new grass from p: [degrees, how long, how far the tip hangs over] */
const grass = (p, list, line, w = 0.07) => moving(`grass${p[0]}`, { lean: 3, at: p, every: 4.6 + ((p[0] * -0.013) % 1.6) }, list.map(([deg, long, hang, tone = 0.3]) => { const e = add(go(p, deg, long), [Math.cos((deg * Math.PI) / 180) * hang, hang]); const c = go(p, deg, long * 0.62); const n = go([0, 0], deg + 90, long * w); const d = blade(p, add(c, n), e, add(c, n, -1)); return { ground: d, paint: [cell(d, tone, line * 0.8), draw(flow([trace([p, c, e], 4)]), line * 0.45, 0.7)] }; }));

/** A plant of the kind that grows in Ibn al-Bawwāb's margins: a stem with a palmette at its head and leaves in pairs */
const plant = (points, z, pairs, line) => {
  const l = trace(points, 3);
  const r = ruler(l);
  const grown = (list, p, deg, size, q = 1, foot = 141) => { const t = ((deg + 90) * Math.PI) / 180; const [c, s] = [Math.cos(t) * size, Math.sin(t) * size]; const put = ([x, y]) => { const [a, b] = [q * x, y - foot]; return [p[0] + a * c - b * s, p[1] + a * s + b * c]; }; return { ground: shapes(list.map((o) => o.edge.map(put)), { near: 0.3 }), paint: laid(list, put, { line: line * 0.75, dark: 0.42, near: 0.12 }) }; };
  const stem = shapes([ribbon(l, (s) => mix(3.4, 1.8, s) * (0.5 + z))]);
  const end = r.at(1);
  return moving(`plant${points[0][0]}`, { sway: 1.5, at: points[0], every: 6 + ((points[0][0] * -0.017) % 2) }, ...pairs.flatMap(([s, size]) => [-1, 1].map((q) => { const m = r.at(s); return grown(parts.wing, m.p, m.deg + q * 16, size * z, q); })), { ground: stem, paint: cell(stem, 0.3, line * 0.85) }, grown(BUD, add(end.p, go([0, 0], end.deg, -3)), end.deg, 0.4 * z, 1, 116));
};

/** The ground: a hill's line, with strokes under it */
const hill = (points, any, line, n = 14) => { const l = trace(points, 4); const r = ruler(l); return { paint: [draw(flow([l]), line), draw(flow(times(n, () => { const s = any() * 0.92; const d = 3 + 9 * any(); const w = 0.03 + 0.07 * any(); return steps(6, s, s + w).map((q) => add(r.at(q).p, [0, d])); })), line * 0.6, 0.7)] }; };

export const wide = () => {
  const any = chance(112);
  const line = 1.05;
  const low = (x) => 40 + 66 * ease(-420, -20, x);
  const foot = (x) => (x > -236 ? 548 : mix(120, 236, ease(-560, -250, x)));
  return onPage(WIDE, [
    rain(-560, -240, 13, (x) => low(x) - 16, foot, any, line * 0.9), rain(-222, 34, 17, (x) => low(x) - 20, foot, any, line),
    bank([
      [-606, 4, 10, -1], [-586, -4, 15, 1], [-560, 8, 15, -1], [-536, -8, 22, 1], [-506, 10, 18, -1], [-474, -12, 29, 1], [-436, 14, 22, -1], [-398, -14, 36, 1], [-352, 18, 28, -1], [-304, -12, 44, 1], [-252, 26, 33, -1], [-196, -6, 54, 1], [-134, 40, 42, -1], [-70, 2, 64, 1], [4, -20, 60, -1],
      [-560, -14, 14, 1], [-456, 28, 14, 1], [-372, 40, 18, 1], [-272, 52, 22, 1], [-176, 70, 30, 1], [-84, 84, 38, -1], [-8, 62, 50, 1],
    ], line),
    hill([[-240, 574], [-196, 566], [-140, 570], [-80, 560], [-30, 556], [8, 560]], any, line),
    plant([[-50, 560], [-55, 508], [-46, 452]], 0.96, [[0.26, 0.44], [0.6, 0.36]], line), plant([[-150, 570], [-144, 534], [-152, 498]], 0.66, [[0.34, 0.42]], line), plant([[-4, 558], [3, 526], [-2, 496]], 0.66, [[0.4, 0.4]], line),
    grass([-102, 564], [[-122, 44, 8, 0.14], [-60, 40, 7, 0.24], [-104, 60, 3, 0.36], [-78, 52, 4, 0.18]], line), grass([-198, 567], [[-128, 26, 6, 0.16], [-58, 28, 6, 0.28], [-96, 38, 2, 0.36]], line), grass([-24, 558], [[-124, 34, 7, 0.2], [-88, 46, 2, 0.34], [-62, 32, 6, 0.16]], line),
    hill([[-250, 594], [-180, 588], [-110, 594], [-40, 586], [8, 588]], any, line * 0.9, 8),
  ], [thinning(-180, -620, 0.25)]);
};

export const middle = () => {
  const any = chance(113);
  const line = 0.92;
  return onPage(MIDDLE, [
    rain(-350, -16, 20, (x) => -146 + 24 * ease(-300, -100, x) - 16 * ease(-70, -20, x), (x) => -8 - 40 * ease(-150, -360, x), any, line * 0.9),
    bank([
      [-410, -178, 7, -1], [-396, -182, 10, 1], [-378, -174, 10, -1], [-360, -184, 14, 1], [-338, -172, 13, -1], [-312, -186, 20, 1], [-282, -170, 16, -1], [-248, -186, 26, 1], [-212, -166, 20, -1], [-172, -184, 32, 1], [-132, -160, 25, -1], [-86, -180, 39, 1], [-46, -168, 25, -1], [-21, -161, 15, 1], [-9, -155, 7, -1],
      [-298, -160, 10, 1], [-226, -152, 13, 1], [-154, -142, 18, 1], [-96, -137, 21, -1], [-60, -146, 14, 1],
    ], line),
    plant([[-54, -1], [-57, -28], [-50, -56]], 0.58, [[0.32, 0.44]], line), plant([[-150, -1], [-146, -18], [-150, -36]], 0.42, [[0.4, 0.42]], line),
    grass([-92, 0], [[-124, 24, 5, 0.16], [-60, 24, 5, 0.26], [-96, 36, 2, 0.36]], line), grass([-22, 0], [[-120, 20, 4, 0.2], [-86, 30, 1, 0.34], [-58, 20, 4, 0.16]], line), grass([-196, 0], [[-126, 15, 3, 0.18], [-62, 16, 3, 0.28], [-94, 22, 1, 0.36]], line),
  ], [thinning(-170, -410, 0.35)]);
};

/** On a phone the cloud alone, and its rain */
export const small = () => {
  const any = chance(114);
  const line = 0.8;
  return onPage(SMALL, [
    rain(-206, 4, 15, (x) => -8 + 22 * ease(-200, 0, x), (x) => 56 - 22 * ease(-90, -220, x), any, line * 0.9),
    bank([
      [-236, -30, 6, -1], [-223, -33, 9, 1], [-206, -26, 9, -1], [-186, -34, 14, 1], [-162, -22, 12, -1], [-134, -34, 20, 1], [-104, -16, 16, -1], [-68, -30, 27, 1], [-28, -10, 22, -1], [6, -26, 30, 1],
      [-146, -14, 9, 1], [-84, -4, 12, 1], [-46, 4, 14, -1], [-6, 6, 16, 1],
    ], line),
  ], [thinning(-90, -236, 0.35)]);
};
