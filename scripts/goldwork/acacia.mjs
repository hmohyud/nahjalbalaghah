/**
 * The letter to ʿUthmān ibn Ḥunayf (Nahj al-Balāghah, Letter 45): "Your leader is satisfied for his share of the world with his
 * two shabby garments and his two pieces of bread … Hark! A tree in the wilderness is made of stronger wood." An acacia of the
 * Ḥijāz, which lives on rain alone, its flat crown spread over the page; on its bough hang the two garments, and at its foot
 * the two loaves lie on a cloth.
 */
import { add, blade, cell, chance, draw, ease, fill, flow, go, mix, moving, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

/** Old wood along `points`, from w0 broad to w1, its edge uneven, with the lines of its bark. `foot`: how much broader it is
 *  where it comes out of the ground */
const wood = (points, w0, w1, any, line, { bark = 1, tone = 0.24, foot = 0, by = 0.75 } = {}) => {
  const l = trace(points, 3);
  const r = ruler(l);
  const [p1, p2] = [any() * 6, any() * 6];
  const w = (s) => mix(w0, w1, s ** by) * (1 + 0.05 * Math.sin(s * r.total * 0.09 + p1) + 0.04 * Math.sin(s * r.total * 0.21 + p2)) * (1 + foot * ease(0.1, 0, s) ** 1.6);
  const d = shapes([ribbon(l, w)], { near: 0.25 });
  const lines = times(Math.round(bark * w0 * 1.5), () => { const [s, v, k] = [any() ** 1.3 * 0.84, (any() - 0.5) * 0.76, 0.04 + 0.1 * any()]; const q = any() * 6; return steps(8, s, Math.min(0.97, s + k)).map((t) => r.at(t, (v + 0.05 * Math.sin(t * 40 + q)) * w(t)).p); });
  return { line: l, at: r.at, ground: d, paint: [cell(d, tone, line), wash(shapes([[...steps(60).map((s) => r.at(s, -w(s) * 0.12).p), ...steps(60, 1, 0).map((s) => r.at(s, -w(s) * 0.5).p)]], { near: 0.25 }), 0.12), draw(flow(lines, { near: 0.25 }), line * 0.6, 0.85)] };
};

/** A layer of the crown: a flat cushion about x, y, w broad and h high, its small leaves as strokes that all grow outwards */
const cushion = ([x, y, w, h], any, line, tone = 0.09) => {
  const top = (u) => -h * (1 - Math.abs(u) ** 2.2) ** 0.75;
  const [p, q] = [any() * 6, any() * 6];
  const lobes = (u, k) => 1 + 0.07 * Math.sin(u * k + p) + 0.05 * Math.sin(u * k * 2.3 + q);
  const upper = steps(Math.round(w / 3), -1, 1).map((u) => [x + (u * w) / 2, y + top(u) * lobes(u, w / 14)]);
  const lower = steps(Math.round(w / 5), 1, -1).slice(1, -1).map((u) => [x + (u * w) / 2, y + h * 0.14 * (1 - u * u) * lobes(u, w / 9)]);
  const mass = shapes([[...upper, ...lower, upper[0]]], { corner: 70, near: 0.4 });
  const strokes = (n, v0, v1, long) => straightRuns(times(n, () => { const u = mix(-0.98, 0.98, any()); const v = mix(v0, v1, any()); const a = -90 + u * 66 + mix(-28, 28, any()); const c = [x + (u * w) / 2, y + top(u) * v * 0.96]; return [c, go(c, a, long * mix(0.7, 1.15, any()))]; }));
  const area = w * h;
  return { ground: mass, paint: [fill(mass, tone), draw(strokes(Math.round(area / 34), 0, 0.42, 4.2), line * 1.05, 0.62), draw(strokes(Math.round(area / 46), 0.36, 0.78, 4.6), line * 0.95, 0.8), draw(strokes(Math.round(area / 60), 0.76, 0.98, 5), line * 0.85)] };
};
const straightRuns = (list) => list.map((l) => straight(l)).join('');

/** A garment of wool that hangs over a bough: its fold at the height y0 from x0 to x1, its fringe at about y1; stripes
 *  across it near the hem, [how far down, how broad, how dark], and a patch */
const garment = (it, any, line) => moving(`garment${it.x0}`, { lean: 2.2, at: [(it.x0 + it.x1) / 2, it.y0], every: 5 + ((it.x0 * -0.011) % 1.4), late: (it.x0 * -0.007) % 1.1 }, cloth(it, any, line));
const cloth = ({ x0, x1, y0, y1, flare = 10, stripes = [], patch, tone = 0.1, waves = 2.6, slope = 0 }, any, line) => {
  const w = x1 - x0;
  const p = any() * 6;
  const hang = (u) => (w / 14) * Math.sin(u * waves * Math.PI * 2 + p) + (w / 20) * Math.sin(u * waves * 4.4 + 2 * p) + slope * u;
  const at = (u, v) => { const k = ease(0, 1, v); return [mix(mix(x0, x0 - flare, k), mix(x1, x1 + flare * 0.7, k), u) + (w / 30) * Math.sin(v * 5 + p) * v, mix(y0 - 5 * Math.sin(Math.PI * u) ** 0.8, y1 + hang(u), v)]; };
  const d = shapes([[...steps(30, 0, 1).map((v) => at(0, v)), ...steps(40).map((u) => at(u, 1)), ...steps(30, 1, 0).map((v) => at(1, v)), ...steps(16, 1, 0).map((u) => at(u, 0))]], { corner: 40 });
  const n = Math.round(w / 7);
  const pleats = times(n, (i) => { const u = (i + 0.3 + 0.4 * any()) / n; const [a, b] = [mix(0.01, 0.35, any() ** 1.5), mix(0.66, 1, any())]; return steps(16, a, b).map((v) => at(u + 0.025 * Math.sin(v * 5 + i), v)); });
  const dark = times(3, (i) => { const u = (i + mix(0.4, 0.8, any())) / 3; const k = mix(0.7, 1.2, any()); return shapes([[...steps(14, 0.1, 0.995).map((v) => at(u - (0.01 + 0.06 * v) * k, v)), ...steps(14, 0.995, 0.1).map((v) => at(Math.min(0.995, u + (0.01 + 0.05 * v) * k), v))]]); });
  const band = ([v, h, g]) => cell(shapes([[...steps(40).map((u) => at(u, v)), ...steps(40, 1, 0).map((u) => at(u, v + h))]], { near: 0.2 }), g, line * 0.6);
  const fringe = times(Math.round(w / 2.6), (i, m = Math.round(w / 2.6)) => { const q = at((i + 0.5) / m, 1); return [q, add(q, [mix(-1.4, 1, any()), (w / 7.5) * mix(0.8, 1.1, any())])]; });
  const sewn = patch ? (() => { const [u, v, a, b] = patch; const q = [[u, v], [u + a, v + 0.01], [u + a * 0.96, v + b], [u - 0.02, v + b * 0.94], [u, v]].map(([s, t]) => at(s, t)); const r = ruler(q); const m = Math.round(r.total / 5); return [cell(straight(q, true), 0.3, line * 0.7), draw(times(m, (i) => straight([r.at((i + 0.5) / m, 1.8).p, r.at((i + 0.5) / m, -1.8).p])).join(''), line * 0.65)]; })() : '';
  return { ground: d, paint: [draw(flow(fringe), line * 0.75, 0.9), cell(d, tone, line), wash(dark.join(''), 0.13), stripes.map(band), draw(flow(pleats, { near: 0.25 }), line * 0.65, 0.85), sewn, draw(d, line)] };
};

/** A cloth on the ground with the two loaves */
const meal = ([x, y], z, line) => {
  const loaf = ([a, b], r) => {
    const ring = (q, dy = 0) => steps(48, 0, 360).map((t) => [x + (a + q * r * Math.cos((t * Math.PI) / 180)) * z, y + (b + dy + q * r * 0.36 * Math.sin((t * Math.PI) / 180)) * z]);
    const body = shapes([[...ring(1).slice(0, 25).map((p) => add(p, [0, r * 0.17 * z])), ...ring(1).slice(24)]]);
    const cut = [35, 125, 215, 305].map((t) => { const c = [x + a * z, y + b * z]; const p = (q, k) => [c[0] + r * z * q * Math.cos(((t + k) * Math.PI) / 180), c[1] + r * z * 0.36 * q * Math.sin(((t + k) * Math.PI) / 180)]; return blade(p(0.12, 0), p(0.42, 16), p(0.7, 0), p(0.42, -10)); });
    return [cell(body, 0.4, line), cell(shapes([ring(1)]), 0.14, line), draw(shapes([ring(0.86)]), line * 0.6, 0.75), cell(cut.join(''), 0.5, line * 0.6)];
  };
  const q = [[-62, 2], [-20, -13], [58, -9], [66, 6], [22, 19], [-50, 16]].map(([a, b]) => [x + a * z, y + b * z]);
  const cloth = shapes([[...trace([q[0], add(q[0], [20 * z, -9 * z]), q[1]], 3), ...trace([q[1], [x + 20 * z, y - 9 * z], q[2]], 3), ...trace([q[2], q[3]], 3), ...trace([q[3], [x + 46 * z, y + 13 * z], q[4]], 3), ...trace([q[4], [x - 14 * z, y + 15 * z], q[5]], 3), ...trace([q[5], q[0]], 3)]], { corner: 30 });
  return { ground: cloth, paint: [cell(cloth, 0.05, line), loaf([-20, 0], 25), loaf([26, 0], 25)] };
};

const stones = (list, any, line) => ({ paint: list.map(([x, y, w]) => { const h = w * 0.5; const e = [[x - w / 2, y], [x - w * 0.44, y - h * mix(0.4, 0.6, any())], [x - w * 0.12, y - h], [x + w * 0.24, y - h * 0.86], [x + w * 0.46, y - h * 0.36], [x + w / 2, y]]; const d = shapes([[...e, e[0]]], { corner: 12 }); return cell(d, 0.2, line * 0.8) + draw(flow([[[x + w * 0.02, y - h * 0.9], [x + w * 0.12, y - h * 0.4], [x + w * 0.08, y - 1]]]), line * 0.55, 0.7); }).join('') });
const ground = (lines, line) => ({ paint: draw(flow(lines.map((l) => trace(l, 5))), line * 0.8, 0.8) });

/** The bank the tree stands on: it hides the foot of the trunk */
const bank = (points, y, line) => { const l = trace(points, 4); const d = shapes([[...l, [l.at(-1)[0], y], [l[0][0], y]]]); return { paint: [fill(d, 0), draw(flow([l]), line)] }; };

export const wide = () => {
  const any = chance(45);
  const line = 1.05;
  // the trunk goes on as the great bough that reaches over the page
  const trunk = wood([[-30, 604], [-44, 536], [-28, 462], [-52, 384], [-42, 312], [-62, 250], [-102, 204], [-160, 168], [-238, 140], [-330, 118], [-440, 104]], 38, 2.6, any, line, { foot: 0.7, by: 0.8, bark: 1.6 });
  const mid = wood([[-56, 268], [-86, 184], [-130, 126], [-196, 84], [-274, 58]], 14, 2.4, any, line);
  const right = wood([[-46, 296], [-34, 206], [-6, 160], [26, 132]], 16, 6, any, line);
  const up = wood([[-54, 280], [-62, 172], [-40, 104], [-34, 50]], 12, 4, any, line);
  const low = wood([[-40, 340], [-88, 309], [-140, 301], [-196, 306], [-232, 322]], 12, 1.2, any, line);
  return onPage(WIDE, [
    cushion([-44, 50, 200, 44], any, line, 0.05), cushion([-256, 64, 200, 36], any, line, 0.05),
    up, mid, cushion([-150, 104, 190, 38], any, line), right, cushion([14, 126, 160, 44], any, line), cushion([-30, 10, 150, 36], any, line), cushion([-206, 34, 130, 30], any, line),
    low,
    garment({ x0: -198, x1: -150, y0: 306, y1: 446, flare: 9, stripes: [[0.8, 0.035, 0.42], [0.86, 0.012, 0.42]], tone: 0.07, slope: 5 }, any, line),
    garment({ x0: -138, x1: -90, y0: 304, y1: 476, flare: 10, stripes: [[0.86, 0.012, 0.36]], patch: [0.46, 0.5, 0.3, 0.13], tone: 0.2, waves: 2.2, slope: -8 }, any, line),
    trunk, cushion([-106, 178, 100, 24], any, line), cushion([-330, 122, 150, 30], any, line), cushion([-440, 106, 150, 30], any, line), cushion([-552, 112, 96, 20], any, line, 0.05),
    bank([[-250, 586], [-196, 580], [-140, 583], [-88, 578], [-50, 584], [-10, 580], [10, 583]], 606, line), ground([[[-236, 599], [-150, 602], [-60, 597], [8, 601]]], line),
    stones([[-226, 585, 16], [-2, 590, 20], [-78, 585, 13]], any, line), meal([-160, 584], 0.98, line),
  ], [thinning(-200, -610, 0.28)]);
};

export const middle = () => {
  const any = chance(451);
  const line = 0.92;
  const trunk = wood([[-46, 6], [-52, -30], [-44, -62], [-60, -96], [-92, -122], [-146, -138], [-214, -146], [-290, -146]], 17, 1.6, any, line, { foot: 0.7, bark: 1.4 });
  const right = wood([[-52, -84], [-46, -122], [-36, -146]], 8, 3, any, line);
  const up = wood([[-60, -92], [-78, -138], [-114, -168]], 7, 2, any, line);
  const low = wood([[-48, -58], [-84, -80], [-126, -84], [-164, -78]], 5.4, 1, any, line);
  return onPage(MIDDLE, [
    up, cushion([-116, -166, 120, 22], any, line, 0.06), right, cushion([-46, -146, 84, 27], any, line),
    low, garment({ x0: -154, x1: -128, y0: -83, y1: -22, flare: 5, stripes: [[0.8, 0.05, 0.42]], tone: 0.07, slope: 2 }, any, line * 0.9), garment({ x0: -120, x1: -94, y0: -84, y1: -10, flare: 5, patch: [0.44, 0.5, 0.36, 0.18], tone: 0.2, waves: 2, slope: -3 }, any, line * 0.9),
    trunk, cushion([-204, -148, 116, 24], any, line), cushion([-296, -144, 96, 18], any, line), cushion([-128, -134, 70, 14], any, line),
    bank([[-120, -1], [-86, -4], [-50, -2], [-18, -4], [-3, -1]], 9, line), meal([-196, -7], 0.56, line * 0.9), stones([[-20, -2, 13]], any, line),
  ], [thinning(-170, -370, 0.35)]);
};

/** On a phone a bough with the two garments reaches in from the window's edge */
export const small = () => {
  const any = chance(452);
  const line = 0.8;
  const bough = wood([[14, 6], [-24, -6], [-72, -4], [-122, -14], [-178, -14], [-214, -20]], 9.4, 1, any, line, { bark: 2 });
  return onPage(SMALL, [
    cushion([-20, -14, 104, 24], any, line, 0.06), cushion([-150, -20, 90, 17], any, line, 0.06),
    garment({ x0: -92, x1: -66, y0: -4, y1: 40, flare: 4, stripes: [[0.76, 0.06, 0.42]], tone: 0.07, slope: 2 }, any, line * 0.9), garment({ x0: -58, x1: -32, y0: -5, y1: 48, flare: 4, patch: [0.44, 0.44, 0.38, 0.22], tone: 0.2, waves: 2, slope: -2 }, any, line * 0.9),
    bough, cushion([-206, -17, 62, 13], any, line), cushion([-108, -11, 52, 12], any, line),
  ], [thinning(-90, -236, 0.35)]);
};
