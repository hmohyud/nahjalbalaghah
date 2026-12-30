/**
 * Raḍī's introduction, beside its fifth section: ʿAlī's words "revolve around three poles", the orations, the letters and
 * the sayings (Nahj al-Balāghah, 0.5). A noria, the great wheel of the rivers of Syria and Iraq that the stream itself
 * turns: it lifts the water in the boxes of its rim. The stream is that of the spring beside the third section.
 */
import { add, cell, chance, draw, extra, f, fill, flow, go, lift, mix, picture, ribbon, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { plain } from './bands.mjs';
import { woven } from './weave.mjs';

/** The wheel, its axle at 0, 0, R wide to the ends of its `n` boards; `depth`: how far its other side stands behind it */
function wheel(R, line, depth, { n = 36, fine = true } = {}) {
  const thin = line * 0.72;
  const o = [0, 0];
  const ring = (r, at = o) => steps(120, 0, 360).map((a) => go(at, a, r));
  /** What lies between two rounds */
  const hoop = (r0, r1, at = o) => straight(ring(r1, at), true) + straight(ring(r0, at).reverse(), true);
  const sector = (a0, a1, r0, r1, at = o) => straight([...steps(4, a0, a1).map((a) => go(at, a, r1)), ...steps(4, a1, a0).map((a) => go(at, a, r0))], true);
  const [out, box, low, mid] = [R * 0.92, R * 0.9, R * 0.79, R * 0.5];
  const back = [depth, -depth * 0.2];
  const angles = times(n, (i) => (i * 360) / n + 3);
  // the boards the stream pushes against: from this side of the wheel to the other
  const boards = angles.map((a) => { const [p, q] = [go(o, a, out), go(o, a, R)]; return straight([p, q, add(q, back), add(p, back)], true); });
  const edges = angles.map((a) => straight([go(go(o, a, low), a + 90, 1.3), go(go(o, a, R), a + 90, 1.3), go(go(o, a, R), a - 90, 1.3), go(go(o, a, low), a - 90, 1.3)], true));
  // the boxes, each with the mouth it draws and pours by
  const boxes = angles.map((a) => [sector(a + 1, a + 360 / n - 1, low, box), sector(a + 2.6, a + 5.4, low + (box - low) * 0.3, box - 3)]);
  // beams go past the axle on both its sides, over one another by turns
  const reach = R * 0.77;
  const beams = times(fine ? 6 : 4, (i) => (i * 180) / (fine ? 6 : 4) + 8).flatMap((a) => [-1, 1].map((q) => { const c = go(o, a + 90, q * R * 0.135); return { points: steps(12, -1, 1).map((t) => go(c, a, t * Math.sqrt(reach ** 2 - (R * 0.135) ** 2))), closed: false }; }));
  const beam = (p, top) => plain(p, R * 0.042, { gold: 0.14, rule: line * 0.85 }) + (top || !fine ? '' : draw(flow([p]), thin * 0.6, 0.7));
  return {
    ground: straight(ring(R * 1.0), true) + straight(ring(R * 1.0, back), true),
    paint: [
      `<g fill-rule='evenodd'>${cell(hoop(out - R * 0.05, out, back), 0.5, thin)}${cell(hoop(low - R * 0.03, low, back), 0.5, thin)}</g>`,
      cell(boards.join(''), 0.36, thin), `<g fill-rule='evenodd'>${cell(hoop(low, box), 0.3, thin)}</g>`, cell(boxes.map((b) => b[0]).join(''), 0.12, thin), fine ? cell(boxes.map((b) => b[1]).join(''), 0.62, thin * 0.8) + cell(edges.join(''), 0.42, thin * 0.8) : '',
      `<g fill-rule='evenodd'>${cell(hoop(box, out + 1), 0.24, line)}${cell(hoop(low - R * 0.035, low), 0.24, line)}</g>`,
      woven(beams, beam, R * 0.05),
      `<g fill-rule='evenodd'>${cell(hoop(mid, mid + R * 0.035), 0.3, line)}</g>`,
      cell(straight(ring(R * 0.1), true), 0.4, line), cell(straight(ring(R * 0.072), true), 0.08, thin), cell(straight(ring(R * 0.036), true), 0.6, thin),
    ],
  };
}

export const wide = () => {
  const any = chance(3);
  const line = 1;
  const [R, c, level] = [196, [8, 0], 150];
  const w = wheel(R, line, 9);
  const put = `transform='translate(${f(c[0])} ${f(c[1])})'`;
  // the pier its axle rests on
  const stones = [];
  for (let [y, i] = [14, 0]; y < level + 30; i++) {
    const h = 15 + 4 * any();
    const half = mix(20, 46, (y - 14) / (level + 16));
    for (const [a, b] of i % 2 ? [[-1, 0.1], [0.1, 1]] : [[-1, -0.35], [-0.35, 0.5], [0.5, 1]]) stones.push(cell(straight([[c[0] + a * half + 0.5, y + 0.5], [c[0] + b * half - 0.5, y + 0.5], [c[0] + b * half * 1.03 - 0.5, y + h - 0.5], [c[0] + a * half * 1.03 + 0.5, y + h - 0.5]], true), 0.14 + 0.18 * any(), line * 0.7));
    y += h;
  }
  // what the boxes lose on their way up falls back into the stream, clear of the wheel
  const falls = times(22, (i) => -8 + i * 2.35 + 1.4 * any()).flatMap((a) => {
    const p = go(c, a, R * (0.965 + 0.05 * any()));
    const down = level - 1 - p[1];
    const at = (t) => [p[0] + 5 * (1 - Math.exp(-t * 4)), p[1] + down * t * t];
    const [m, e] = [0.45 + 0.3 * any(), 0.72 + 0.3 * any()];
    return down < 14 ? [] : [steps(14, 0.06, m).map(at), ...(e < 0.96 ? [steps(8, Math.max(e, m + 0.08), 1).map(at)] : [])];
  });
  const drops = [[-37, 1.075], [-31, 1.12], [-17, 1.1], [-12, 1.15], [3, 1.12], [13, 1.16]].map(([a, r]) => { const [p, s] = [go(c, a, R * r), 0.75 + 0.5 * any()]; return shapes([[...trace([[p[0], p[1] - 5 * s], [p[0] + 1.8 * s, p[1]], [p[0], p[1] + 2.2 * s]], 0.7), ...trace([[p[0], p[1] + 2.2 * s], [p[0] - 1.8 * s, p[1]], [p[0], p[1] - 5 * s]], 0.7)]]); });
  // the stream
  const flowing = (y, x0, x1, a, l) => steps(60, x0, x1).map((x) => [x, y + a * Math.sin((x / l) * Math.PI * 2 + y)]);
  const enter = c[0] + R * 0.93; // where most of it falls in
  const rings = [[16, 3.4], [30, 6.4], [46, 10]].flatMap(([rx, ry], i) => [[200 - i * 8, 345 + i * 6], [16, 165 - i * 12]].map(([a, b]) => steps(30, a, b).map((t) => { const q = go([0, 0], t, 1); return [enter + 4 + q[0] * rx, level + 2 + q[1] * ry]; })));
  const water = straight([...flowing(level, -4, 340, 1.4, 70), [340, 240], [-4, 240]], true);
  const lines = [[level, -4, 340, 1.4, 70], [level + 13, -4, 84, 1.5, 60], [level + 14, 176, 300, 1.5, 64], [level + 25, 30, 150, 1.6, 66], [level + 27, 190, 322, 1.6, 70], [level + 38, -4, 96, 1.7, 72], [level + 41, 128, 250, 1.7, 70], [level + 53, 40, 172, 1.8, 76], [level + 56, 214, 316, 1.8, 74], [level + 68, -4, 118, 1.8, 80], [level + 71, 150, 262, 1.8, 80]].map((q) => flowing(...q));
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 -204 340 436' width='340' height='436'><path ${put} d='${w.ground}'/><path d='${water}'/></svg>`,
    moves: { wheel: { turn: -1, at: c, every: 110 }, falling: { flow: [0, 54], every: 1.9, deep: 0.8 }, ...Object.fromEntries([2.9, 3.7, 4.3].map((every, i) => [`drops-${i}`, { fall: [2, 70], every, late: i * 0.9 }])), running: { flow: [96, 0], every: 5, deep: 0.6 } },
    gold: picture([0, -204, 340, 436], [stones, lift('wheel', `<g ${put}>${w.paint.join('')}</g>`), draw(flow(falls), line * 0.75, 0.9), extra('falling', draw(flow(falls), line * 2.4)), [0, 1, 2].map((i) => lift(`drops-${i}`, cell(drops.filter((_, k) => k % 3 === i).join(''), 0.2, line * 0.6))), fill(water, 0), draw(flow([...lines, ...rings]), line * 0.8), extra('running', draw(flow(lines), line * 2.4))], { veils: [{ from: [0, 176], to: [0, 230], stops: [[0, 1], [1, 0.1]] }, { from: [230, 0], to: [334, 0], stops: [[0, 1], [1, 0.2]] }] }),
  };
};

/** On a phone, at the page's foot: the upper half of it, and the stream that runs off to the left */
export const foot = () => {
  const line = 0.5;
  const [R, c] = [42, [-43, 0]];
  const w = wheel(R, line, 2.4, { n: 24, fine: false });
  const put = `transform='translate(${f(c[0])} ${f(c[1])})'`;
  const flowing = ([y, x0, x1, a, l]) => steps(40, x0, x1).map((x) => [x, y + a * Math.sin((x / l) * Math.PI * 2 + y)]);
  const lines = [[-8.8, -214, 0, 0.6, 34], [-5.2, -168, -72, 0.6, 30], [-5.4, -26, 0, 0.5, 26], [-2, -122, 0, 0.6, 32], [-2.2, -206, -150, 0.6, 30]].map(flowing);
  const water = straight([...flowing([-8.8, -214, 0, 0.6, 34]), [0, 4], [-214, 4]], true);
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-216 -46 216 48' width='216' height='48'><path ${put} d='${w.ground}'/><path d='${water}'/></svg>`,
    moves: { wheel: { turn: -1, at: c, every: 110 }, running: { flow: [-60, 0], every: 5, deep: 0.6 } },
    gold: picture([-216, -46, 216, 48], [lift('wheel', `<g ${put}>${w.paint.join('')}</g>`), fill(water, 0), draw(flow(lines), line * 1.1), extra('running', draw(flow(lines), line * 3))], { veils: [{ from: [-96, 0], to: [-214, 0], stops: [[0, 1], [1, 0.2]] }] }),
  };
};
