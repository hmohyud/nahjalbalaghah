/**
 * About us, at its foot, beside what is still to come. "As you sow, so shall you reap" (Nahj al-Balāghah, Oration 151), and
 * those who know keep God's proofs "sowing it in the hearts of their peers" (Saying 133). Barley, the grain of ʿAlī's own
 * bread: from the first blades that come up out of the furrow to the ripe ears that bend with their weight.
 */
import { add, blade, cell, chance, draw, flow, go, group, mix, moved, painted, picture, ribbon, ruler, shapes, steps, times, way } from './tools.mjs';

/** An ear along `spine`: grains in three rows, each with its long beard */
function ear(spine, w, line, { awn = 1, dark = 0 } = {}) {
  const thin = line * 0.72;
  const { at, total } = ruler(spine);
  const n = Math.max(5, Math.round(total / (w * 0.62)));
  const grain = (s, q, k) => {
    const { p, deg } = at(s);
    const a = deg + q * 21;
    const from = add(p, go([0, 0], deg + q * 90, Math.abs(q) * w * 0.1));
    const to = go(from, a, w * 1.28 * k);
    const [m, o] = [go(from, a, w * 0.5 * k), go([0, 0], a - 90, w * 0.4 * k)];
    return { d: blade(from, add(m, o), to, add(m, o, -1)), to, a, deg, s, q };
  };
  const rows = times(n, (i) => n - 1 - i).map((i) => { const s = (i + 0.2) / n; const k = 1 - 0.32 * (i / n) ** 2.4; return { sides: [grain(s, -1, k), grain(s, 1, k)], front: grain(Math.min(0.98, s + 0.4 / n), 0, k * 0.96) }; });
  const last = at(0.98).deg;
  const beard = rows.flatMap(({ sides, front }) => [...sides, front]).map(({ to, a, deg, s, q }) => {
    const long = w * mix(8.8, 5, s) * awn;
    // stiff, and all but side by side
    const out = mix(deg, last, 0.55) + q * 9;
    return [to, go(to, mix(a, out, 0.6), long * 0.45), go(to, out, long)];
  });
  return {
    ground: shapes([ribbon(spine, (s) => w * 1.7 * Math.min(1, 0.45 + s * 3) * (1 - 0.3 * s ** 3))]),
    paint: [
      draw(beard.map(([a, b, c]) => { const m = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2]; return flow([steps(6).map((t) => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * m[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * m[1] + t * t * c[1]])]); }).join(''), thin * 0.86),
      rows.map(({ sides, front }) => cell(sides.map((g) => g.d).join(''), 0.34 + dark, thin) + cell(front.d, 0.1 + dark, thin)),
    ],
  };
}

/** A leaf from `p` that sets out towards `deg` and goes over, `long` and `w` broad; `turn`: how far it goes over */
function leaf(p, deg, long, w, turn, line, gold = 0.2) {
  const rib = way(p, deg, [[0, turn * 0.25], [long * 0.4, turn * 0.8], [long * 0.75, turn * 1.7], [long, turn * 0.8]].map(([l, t]) => [l, (t * 100) / long]), Math.max(1.2, long / 60));
  const d = shapes([ribbon(rib, (s) => w * Math.min(1, 0.5 + s * 2.6) * (1 - s ** 2.6) + 0.3)]);
  const at = ruler(rib).at;
  return { ground: d, paint: cell(d, gold, line) + draw(flow([steps(24, 0.02, 0.84).map((s) => at(s, w * 0.05).p)]), line * 0.75) };
}

/** A stalk that comes up at x and is `h` long to its ear; `lean`: where it sets out to, from upright; `nod`: how far it
 *  bends over; `size`: of the ear; `leaves`: [where, to which side, long, how far over] */
function stalk({ x, y = 0, h, lean = 0, nod = 60, size = 74, w = 9.4, leaves = [], line = 1, dark = 0, awn = 1 }) {
  const thin = line * 0.72;
  const bend = (l) => (nod * l * 100) / h;
  const stem = way([x, y], -90 + lean, [[0, bend(0.06)], [h * 0.5, bend(0.2)], [h * 0.8, bend(1.3)], [h, bend(2.5)]], 2);
  const [a, b] = [stem.at(-3), stem.at(-1)];
  const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const e = ear(way(b, deg, [[0, (nod * 60) / size], [size, (nod * 24) / size]], 1.5), w, line, { dark, awn });
  const { at } = ruler(stem);
  const thick = w * 0.42;
  const d = shapes([ribbon(stem, (s) => mix(thick, thick * 0.52, s))]);
  const nodes = [0.24, 0.52].map((s) => { const q = at(s).p; return shapes([steps(16, 0, 360).map((t) => add(q, [Math.cos((t * Math.PI) / 180) * thick * 0.72, Math.sin((t * Math.PI) / 180) * thick * 0.5]))]); });
  const l = leaves.map(([s, q, long, over]) => { const g = at(s); return leaf(g.p, g.deg + q * 24, long, w * 0.92, q * over, thin, 0.16 + dark + (q > 0 ? 0.08 : 0)); });
  // the wind: the taller one is the less it leans, and each keeps its own time
  const move = { sway: 0.9 + 62 / h, at: [x, y], every: 6.4 + ((h * 0.013) % 2.2), late: ((x + 40) * 0.013) % 1.6 };
  return { name: `stalk${x}`, move, ground: d + l.map((g) => g.ground).join('') + e.ground, paint: [l.map((g) => g.paint), cell(d, 0.22 + dark, thin), cell(nodes.join(''), 0.44, thin * 0.8), e.paint] };
}

/** Young barley from x0 to x1, blade beside blade, up to h0 high at x0 and h1 at x1 */
function field(x0, x1, h0, h1, any, line) {
  const out = [];
  for (let x = x0; x < x1; ) {
    const t = (x - x0) / (x1 - x0);
    const h = mix(h0, h1, t ** 0.8);
    const n = 2 + Math.floor(any() * 2.6);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;
      const long = h * (0.52 + 0.5 * any());
      const side = u + 0.24 * (any() - 0.35) > 0 ? 1 : -1;
      out.push({ ...leaf([x + u * h * 0.12, 1], -90 + u * 40 + 16 * (any() - 0.4), long, Math.max(1.3, h ** 0.7 * 0.24), side * (18 + 74 * any() ** 1.4), line * 0.72, 0.08 + 0.28 * any()), long });
    }
    x += h * (0.2 + 0.5 * any()) + 2.6;
  }
  // the tall ones stand behind
  out.sort((p, q) => q.long * (0.8 + 0.4 * any()) - p.long);
  return { ground: out.map((q) => q.ground).join(''), paint: out.map((q) => q.paint) };
}

const scene = (frame, things, veils) => ({
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${things.map((q) => q.ground).join('')}'/></svg>`,
  moves: moved(things),
  gold: picture(frame, painted(things).map((paint) => group('', paint)), { veils }),
});

/** In the margin of a wide window; 0, 0 is the section's foot at the window's left edge. The page begins at x = 240 on a
 *  window of 1440, and ends 80 above its foot */
export const wide = () => {
  const any = chance(5);
  const things = [
    field(150, 600, 82, 8, any, 1),
    stalk({ x: 18, h: 356, lean: -4, nod: 58, size: 78, dark: 0.1, leaves: [[0.3, 1, 120, 130], [0.55, -1, 110, 120]] }),
    stalk({ x: 116, h: 300, lean: 2, nod: 74, size: 74, dark: 0.1, leaves: [[0.34, -1, 116, 120], [0.6, 1, 96, 120]] }),
    stalk({ x: 58, h: 398, lean: -1, nod: 66, size: 84, w: 10, leaves: [[0.22, 1, 150, 130], [0.44, -1, 130, 130], [0.68, 1, 104, 110]] }),
    stalk({ x: -10, h: 262, lean: 4, nod: 86, size: 76, leaves: [[0.4, 1, 128, 140]] }),
    stalk({ x: 88, h: 236, lean: -3, nod: 96, size: 72, leaves: [[0.24, 1, 110, 130], [0.5, -1, 100, 130]] }),
    stalk({ x: 150, h: 172, lean: 4, nod: 92, size: 62, w: 8.4, leaves: [[0.3, 1, 92, 120], [0.52, -1, 80, 120]] }),
    stalk({ x: 34, h: 150, lean: 2, nod: 104, size: 66, w: 9, leaves: [[0.3, -1, 80, 120], [0.45, 1, 96, 130]] }),
  ];
  return scene([0, -520, 620, 522], things, [{ from: [250, 0], to: [590, 0], stops: [[0, 1], [1, 0.45]] }]);
};

/** On a smaller window: along the foot, below the page */
export const middle = () => {
  const any = chance(8);
  const small = (q) => stalk({ size: 34, w: 5, line: 0.86, awn: 0.86, ...q });
  return scene([0, -110, 560, 112], [
    field(84, 548, 50, 7, any, 0.86),
    small({ x: 8, h: 44, lean: 4, nod: 64, dark: 0.08 }), small({ x: 74, h: 40, lean: 6, nod: 74, dark: 0.08, leaves: [[0.3, 1, 36, 110]] }), small({ x: 34, h: 48, lean: -2, nod: 70, leaves: [[0.28, 1, 42, 120], [0.4, -1, 34, 110]] }), small({ x: 112, h: 34, lean: 6, nod: 80, leaves: [[0.3, -1, 30, 110]] }),
    small({ x: -8, h: 28, lean: 6, nod: 84, leaves: [[0.3, 1, 34, 120]] }), small({ x: 54, h: 24, lean: 4, nod: 88, size: 32, leaves: [[0.26, 1, 32, 120]] }),
  ], [{ from: [180, 0], to: [540, 0], stops: [[0, 1], [1, 0.45]] }]);
};

/** On a phone: the same, in less room */
export const small = () => {
  const any = chance(8);
  const small = (q) => stalk({ size: 32, w: 4.8, line: 0.84, awn: 0.84, ...q });
  return scene([0, -110, 390, 112], [
    field(76, 380, 42, 7, any, 0.84),
    small({ x: 6, h: 43, lean: 4, nod: 64, dark: 0.08 }), small({ x: 66, h: 38, lean: 6, nod: 76, dark: 0.08, leaves: [[0.3, 1, 34, 110]] }), small({ x: 32, h: 47, lean: -2, nod: 70, leaves: [[0.28, 1, 40, 120], [0.4, -1, 32, 110]] }),
    small({ x: -8, h: 27, lean: 6, nod: 84, leaves: [[0.3, 1, 32, 120]] }), small({ x: 50, h: 23, lean: 4, nod: 88, size: 30, leaves: [[0.26, 1, 30, 120]] }),
  ], [{ from: [130, 0], to: [375, 0], stops: [[0, 1], [1, 0.45]] }]);
};
