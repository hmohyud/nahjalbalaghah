/**
 * Raḍī's introduction. "The Commander of the Faithful is the fountainhead of elocution and its wellspring, the cradle of
 * eloquence and its birthplace" (al-Sharīf al-Raḍī, in his introduction to the Nahj al-Balāghah). In the margin beside
 * these words a spring comes out of the rock, falls from ledge to ledge, and runs away behind the page; reeds, of which
 * pens are cut, grow where it gathers.
 */
import { add, blade, cell, chance, draw, ease, extra, fill, flow, go, lift, mix, moved, moving, painted, picture, ribbon, ruler, shapes, steps, straight, through, times, trace } from './tools.mjs';
import { rock } from './build.mjs';

/** The rock at the window's edge, in courses of rough stones from the top at y0 to y1, each course over the foot of the one
 *  below it; `reach(y)`: how far it stands out */
function cliff(y0, y1, reach, course, any, line) {
  const out = [];
  for (let y = y0; y < y1; ) {
    const h = course * (0.75 + 0.6 * any());
    const w = Math.max(6, reach(y + h * 0.6) * (0.95 + 0.1 * any()));
    const n = Math.max(1, Math.round((w + 16) / (h * 1.55)));
    const cuts = [0, ...times(n - 1, (i) => (i + 1 + (any() - 0.5) * 0.5) / n), 1].map((u) => mix(-w, 16, u));
    times(n, (i) => {
      const [l, r] = [cuts[i], cuts[i + 1]];
      const crack = times(1 + Math.round(any()), () => { const [v, u] = [y + h * (0.32 + 0.3 * any()), any() * 0.4]; return trace([[mix(l, r, 0.08 + u), v], [mix(l, r, 0.3 + u), v + (any() - 0.5) * 3], [mix(l, r, 0.5 + u * 0.8), v + (any() - 0.5) * 3]], 3); });
      const d = rock(l, r, -(y + h), -y - h * 0.04 * any(), any, ([a, b]) => [a, -b]);
      // the stones at the window's edge are the darkest
      out.push({ d, paint: cell(d, 0.1 + 0.14 * any() + 0.22 * ease(-100, 0, mix(l, r, 0.5)), line) + draw(flow(crack), line * 0.6, 0.85) });
    });
    y += h * 0.72;
  }
  return out.reverse();
}

/** A ledge: a slab that stands out of the rock to x, its upper face at y, with the water that gathers on it; `at`: where it falls in */
function ledge(x, y, thick, at, any, line) {
  const w = 14 - x;
  const p = (u, v) => [x + u * w, y + v];
  const front = trace([p(0, 1), p(0.12, 7), p(0.36, 9.6), p(0.62, 8.4), p(1, 9.4)], 3);
  const back = trace([p(1, -8), p(0.7, -8.6), p(0.4, -7), p(0.14, -5.4), p(0, 1)], 3);
  const under = straight([...front, p(1, thick), p(0.74, thick * 1.08), p(0.55, thick * 0.92), p(0.34, thick * 1.04), p(0.16, thick * 0.78), p(0.05, thick * 0.46)], true);
  const top = shapes([[...front, ...back]]);
  const [c, rx] = [mix(x, 14, 0.42), w * 0.36];
  const oval = (k, from, to, mid) => steps(36, from, to).map((t) => { const q = go([0, 0], t, 1); return [mix(mid, c, k) + q[0] * rx * k, y + 0.8 + q[1] * 5.6 * k]; });
  const cracks = times(3, (i) => { const u = 0.2 + 0.26 * i; return trace([p(u, thick * (0.5 + 0.12 * any())), p(u + 0.1, thick * (0.52 + 0.1 * any())), p(u + 0.17, thick * (0.5 + 0.14 * any()))], 3); });
  return { ground: under + top, paint: cell(under, 0.3, line) + draw(flow(cracks), line * 0.6, 0.85) + cell(top, 0.14, line) + cell(shapes([oval(1, 0, 360, at)]), 0.02, line * 0.8) + draw(flow([oval(0.76, 15, 165, at), oval(0.7, 195, 340, at), oval(0.46, 0, 140, at)]), line * 0.65) };
}

/** Water that falls from one place to another, w0 broad at first and w1 below, in strands */
function fall([x0, y0], [x1, y1], w0, w1, n, any, line) {
  const at = (t, u) => [mix(x0, x1, 1 - (1 - t) ** 2.2) + u * mix(w0, w1, t ** 0.7) * 0.5, mix(y0, y1, t ** 1.12)];
  const strand = (u, a, b) => steps(30, a, b).map((t) => add(at(t, u), [Math.sin(t * 7 + u * 5) * 0.9 * t, 0]));
  const [l, r] = [strand(-1, 0, 1), strand(1, 0, 1)];
  const body = shapes([[...l, ...r.slice().reverse()]]);
  const inner = times(n, (i) => ((i + 1) / (n + 1)) * 2 - 1).map((u, i) => strand(u, i % 2 ? 0.02 : 0.1 * any(), i % 3 === 1 ? 0.7 + 0.2 * any() : 0.98));
  const name = `fall${Math.round(y0)}`;
  return { ground: body, name, move: { flow: [((x1 - x0) * 50) / (y1 - y0), 50], every: 1.7, deep: 0.8 }, paint: fill(body, 0.02) + draw(flow([l, r]), line) + draw(flow(inner), line * 0.7, 0.9) + extra(name, draw(flow([l, r, ...inner]), line * 2.4)) };
}

/** A reed: from its foot at x, y up to `h`, leaning by `lean` at its top; joints, long leaves, and a plume */
function cane([x, y], h, lean, w, any, line) {
  const stem = trace([[x, y], [x + lean * 0.14, y - h * 0.4], [x + lean * 0.5, y - h * 0.76], [x + lean, y - h]], 3);
  const { at, total } = ruler(stem);
  const joints = steps(5, 0.14, 0.86);
  const leaves = joints.slice(1).map((s, i) => {
    const q = i % 2 ? 1 : -1;
    const { p, deg } = at(s);
    const l = h * (0.34 - 0.03 * i) * (0.85 + 0.3 * any());
    const tip = add(go(p, deg + q * (34 + 10 * any()), l), [0, l * 0.3]);
    const m = go(p, deg + q * 20, l * 0.58);
    return blade(p, add(m, go([0, 0], deg + 90, w * 0.9 * -q)), tip, add(m, go([0, 0], deg + 90, w * 0.9 * q)));
  });
  const { p, deg } = at(1);
  const plume = times(9, (i) => (i - 4) / 4).map((u) => trace([at(0.9).p, go(p, deg + u * 40, h * 0.07), add(go(p, deg + u * 26 + lean * 0.12, h * (0.19 - 0.05 * Math.abs(u))), [lean * 0.05, 0])], 2));
  const body = shapes([ribbon(stem, (s) => mix(w, w * 0.55, s))]);
  return {
    ground: body + leaves.join(''),
    paint: draw(flow(plume), line * 0.8) + cell(body, 0.3, line * 0.9) + draw(flow(joints.map((s) => [-1, 0, 1].map((v) => add(at(s, v * mix(w, w * 0.55, s) * 0.6).p, [0, (1 - v * v) * 0.8])))), line * 1.1) + cell(leaves.join(''), 0.34, line * 0.8),
    total,
  };
}

/** Beside the third section of the introduction, in the margin of a wide window: 0 is the window's edge, and the card
 *  begins at x = -233 on a window of 1440. The water passes behind it and is lost on its other side */
export const wide = () => {
  const any = chance(41);
  const line = 1.05;
  const reach = through([[0, -4], [30, 34], [70, 84], [130, 108], [190, 92], [250, 74], [320, 92], [380, 86], [450, 66], [530, 88], [600, 96], [680, 78], [760, 92], [840, 126], [900, 150]]);
  const rocks = cliff(6, 846, reach, 40, any, line);
  const ledges = [ledge(-134, 334, 34, -100, any, line), ledge(-168, 574, 40, -138, any, line)];
  const falls = [fall([-64, 184], [-100, 336], 15, 25, 4, any, line), fall([-122, 339], [-139, 576], 24, 34, 6, any, line), fall([-154, 580], [-164, 842], 32, 46, 8, any, line)];
  // the stream: from the foot of the last fall to the left
  const [upper, lower] = [trace([[8, 838], [-90, 826], [-200, 822], [-300, 832], [-446, 822]], 5), trace([[8, 912], [-80, 916], [-180, 898], [-290, 890], [-446, 878]], 5)];
  const [u, l] = [ruler(upper), ruler(lower)];
  const stream = shapes([[...upper, ...lower.slice().reverse()]]);
  const waves = steps(8, 0.1, 0.92).map((v, i) => { const [a, b] = [[0.62, 0.02, 0.58, 0.05, 0.56, 0.03, 0.5, 0.4, 0.1][i], [0.94, 0.2, 1, 0.24, 0.98, 0.26, 1, 0.92, 0.8][i]]; return steps(40, a, b).map((s) => add([mix(u.at(s).p[0], l.at(s).p[0], v), mix(u.at(s).p[1], l.at(s).p[1], v)], [0, Math.sin(s * 24 + i * 1.3) * 1.6])); });
  // the rings that go out from where it falls in
  const foot = [-164, 846];
  const rings = [[34, 8, -200, 20], [52, 14, 14, 172], [70, 20, -172, -150], [74, 21, 28, 160], [98, 28, 40, 134], [98, 28, -14, 12], [126, 37, 58, 122]].map(([rx, ry, a, b]) => steps(40, a, b).map((t) => { const q = go([0, 0], t, 1); return [foot[0] + q[0] * rx, foot[1] + q[1] * ry]; }));
  const canes = [[[-34, 902], 214, -44, 5.4], [[-64, 910], 170, -22, 4.8], [[-14, 896], 262, -26, 5.6], [[-90, 908], 122, -38, 4]].flatMap(([p, h, lean, w], i) => moving(`cane-${i}`, { sway: 1.5, at: p, every: 5.4 + i * 0.7, late: i * 0.4 }, cane(p, h, lean, w, any, line * 0.9)));
  const feet = [[-34, 902], [-64, 910], [-14, 896], [-90, 908]].map(([x, y]) => fill(shapes([steps(20, 0, 360).map((t) => { const q = go([0, 0], t, 1); return [x + q[0] * 9, y + 1 + q[1] * 2.6]; })]), 0.03) + draw(flow([steps(16, 8, 172).map((t) => { const q = go([0, 0], t, 1); return [x + q[0] * 9, y - 1 + q[1] * 2.8]; })]), line * 0.8));
  const sprigs = [[[-24, 330], 104, -28, 3.4], [[-10, 328], 74, -10, 3], [[-26, 570], 124, -34, 3.6], [[-8, 568], 150, -16, 3.8]].flatMap(([p, h, lean, w], i) => moving(`sprig-${i}`, { sway: 1.8, at: p, every: 4.4 + i * 0.6, late: i * 0.5 }, cane(p, h, lean, w, any, line * 0.8)));
  const cleft = shapes([trace([[-44, 192], [-50, 166], [-66, 154], [-82, 168], [-88, 194]], 1.5)]);
  const ground = [...rocks.map((q) => q.d), stream, ...[...falls, ...ledges, ...canes, ...sprigs].map((q) => q.ground)].join('');
  return {
    moves: { ...moved([...sprigs, ...falls, ...canes]), running: { flow: [-62, 3], every: 5, deep: 0.6 }, rings: { spread: 0.24, at: foot, every: 5.2 } },
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-440 0 440 940' width='440' height='940'><path d='${ground}'/></svg>`,
    gold: picture([-440, 0, 440, 940], [
      rocks.map((q) => q.paint), cell(cleft, 0.92, line), fill(stream, 0.03), draw(flow([upper, lower]), line), draw(flow(waves), line * 0.7), extra('running', draw(flow(waves), line * 2.2)), lift('rings', draw(flow(rings), line * 0.7)),
      ledges.map((q) => q.paint), painted(sprigs), falls.map((q) => q.paint), painted(canes), feet,
    ], { veils: [{ from: [-225, 0], to: [-440, 0], stops: [[0, 1], [0.5, 0.55], [1, 0]] }, { from: [0, 906], to: [0, 938], stops: [[0, 1], [1, 0]] }] }),
  };
};
