/**
 * About us. "Wealth decreases with spending, whereas knowledge increases when you distribute it" (Nahj al-Balāghah,
 * Saying 133): a date palm full of dates, and at its foot the offshoots that are given away and grow into palms
 * themselves. It stands in the margin beside the page, its crown next to the title.
 */
import { add, beside, blade, cell, draw, ease, fill, flow, go, group, lift, mix, picture, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';

/** One frond: from `c` it sets out at the angle `a`, `long`, and its weight draws it down by `sag`; `leaf`: how long its
 *  leaves are where they are longest; `n` pairs of them, each over the foot of the next */
function frond(c, a, long, sag, { leaf = 34, n = 24, line = 0.7, gold = 0.32, bare = 0.12 } = {}) {
  const [dx, dy] = go([0, 0], a, long);
  const rib = steps(26).map((t) => [c[0] + dx * t * (1 - 0.1 * t), c[1] + dy * t + sag * t * t]);
  const { at } = ruler(rib);
  const leaves = times(n, (i) => n - 1 - i).flatMap((i) => [-1, 1].map((q) => {
    const s = bare + (1 - bare) * ((i + 0.6) / n);
    const l = leaf * Math.sin(Math.PI * mix(0.2, 0.9, (i + 0.5) / n)) ** 0.75;
    const { p, deg } = at(s);
    const way = deg + q * mix(58, 20, s);
    const tip = add(go(p, way, l), [0, l * 0.1]);
    const [m, w] = [go(p, way + q * 4, l * 0.42), Math.max(1.5, l * 0.075)];
    const n1 = go([0, 0], way - 90, w);
    return blade(p, add(m, n1), tip, add(m, n1, -1));
  }));
  const spine = shapes([ribbon(rib, (s) => mix(leaf * 0.12, 0.9, s))]);
  return { paint: cell(leaves.join(''), gold, line) + cell(spine, 0.62, line), ground: shapes([ribbon(rib, (s) => leaf * 1.3 * Math.sin(Math.PI * mix(0.12, 0.93, s)) ** 0.8)]) };
}

/** A bunch of dates: from its bent stalk the strands hang down like a broom, `w` wide and `h` long, and along each one,
 *  from a third of the way on, the fruit sits in pairs that point downwards */
function bunch(from, to, w, h, line = 0.8) {
  const stalk = trace([from, [mix(from[0], to[0], 0.62), Math.min(from[1], to[1]) - 7], to], 2);
  const n = 9;
  // the outer strands first, the middle ones hang before them
  const strands = times(n, (i) => ((i + 0.5) / n) * 2 - 1).sort((p, q) => Math.abs(q) - Math.abs(p)).map((u) => {
    const l = h * (1 - 0.2 * u * u);
    const way = trace([to, [to[0] + u * w * 0.36, to[1] + l * 0.3], [to[0] + u * w * 0.5, to[1] + l * 0.66], [to[0] + u * w * 0.44, to[1] + l]], 1.5);
    const { at, total } = ruler(way);
    const size = w * 0.21;
    const pairs = Math.round((total * 0.7) / (size * 0.72));
    const fruit = times(pairs, (i) => pairs - 1 - i).flatMap((i) => [-1, 1].map((q) => {
      const { p, deg } = at(0.28 + (0.7 * i) / pairs);
      const tip = go(p, deg + q * 27, size);
      const m = go(p, deg + q * 27, size * 0.55);
      const o = go([0, 0], deg + q * 27 - 90, size * 0.42);
      return blade(p, add(m, o), tip, add(m, o, -1));
    }));
    return draw(flow([way]), line * 0.8) + cell(fruit.join(''), 0.3 + 0.16 * (1 - Math.abs(u)), line * 0.7);
  });
  return draw(flow([stalk]), line * 3.2) + draw(flow([stalk]), line * 1.5, 0.4) + strands.join('');
}

/** The trunk along `line`, from the crown down, with the feet of the fronds that were cut away, year upon year */
function trunk(line, w0, w1, row, thin) {
  const l = trace(line, 3);
  const { total, at } = ruler(l);
  const w = (s) => mix(w0, w1, ease(0.55, 1, s) * 0.6 + s * 0.4);
  const p = (s, v) => at(s, (-v * w(s)) / 2).p;
  const n = Math.round(total / row);
  const out = shapes([ribbon(l, w)]);
  const scars = times(n, (j) => {
    const [a, b, c] = [j / n, (j + 1) / n, (j + 2) / n];
    const edges = j % 2 ? [-1, -0.5, 0.05, 0.6, 1] : [-1, -0.75, -0.22, 0.34, 0.85, 1];
    return edges.slice(1).map((v, i) => { const u = edges[i]; const m = (u + v) / 2; return { d: straight([p(a, u), p(a, v), p(mix(a, b, 0.55), mix(v, m, 0.12)), p(Math.min(1, mix(b, c, 0.24)), m), p(mix(a, b, 0.55), mix(u, m, 0.12))], true), v: 0.1 + 0.26 * ((i + j * 2) % 3) / 2 + 0.12 * Math.max(0, m) }; });
  }).reverse().flat();
  return { ground: out, paint: `<clipPath id='t'><path d='${out}'/></clipPath>` + fill(out, 0.2) + group("clip-path='url(#t)'", scars.map((q) => cell(q.d, q.v, thin)).join(''), wash(shapes([ribbon(beside(l, (s) => -w(s) * 0.36), (s) => w(s) * 0.3)]), 0.12)) + draw(out, thin * 1.5) };
}

/** A palm: its crown at `c`; `fronds`: [angle, long, sag] from the back to the front; `bunches`: [to, w, h] */
function palm({ c, fronds, bunches, stem, w = [24, 40], row = 11, leaf, n, line = 1, young = [] }) {
  const thin = line * 0.72;
  const drawn = fronds.map(([a, l, g]) => frond(c, a, l, g, { leaf: leaf * Math.min(1, l / fronds[0][1]), n: Math.round(n * Math.min(1, 0.25 + (0.75 * l) / fronds[0][1])), line: thin * 0.9 }));
  const t = stem && trunk(stem, ...w, row, thin);
  const half = Math.ceil(drawn.length * 0.62);
  const shoots = young.map(({ at, size, spread }) => spread.map(([a, k]) => frond(at, a, size * k, size * 0.34, { leaf: size * 0.27, n: Math.max(8, Math.round(size / 6.4)), line: thin * 0.8, bare: 0.2 })));
  // the feet of the living fronds, folded over the top of the trunk
  const heart = times(5, (i) => [-2, 2, -1, 1, 0][i]).map((i) => { const [x, y] = [c[0] + i * w[0] * 0.24, c[1] + Math.abs(i) * 2.4]; const h = w[0] * 0.95; return shapes([[...trace([[x - w[0] * 0.24, y - h * 0.1], [x - w[0] * 0.2, y + h * 0.5], [x, y + h]], 1.5), ...trace([[x, y + h], [x + w[0] * 0.2, y + h * 0.5], [x + w[0] * 0.24, y - h * 0.1]], 1.5)]]); });
  return {
    ground: [...drawn, ...shoots.flat()].map((q) => q.ground).join('') + (t?.ground ?? ''),
    paint: [
      drawn.slice(0, half).map((q, i) => lift(`back-${i % 3}`, q.paint)), t?.paint ?? '', lift('dates', bunches.map(([to, bw, bh]) => bunch([c[0] + Math.sign(to[0] - c[0]) * w[0] * 0.2, c[1] + 6], to, bw, bh, thin))),
      drawn.slice(half).map((q, i) => lift(`front-${i % 3}`, q.paint)), heart.map((d) => cell(d, 0.4, thin)), shoots.map((list, i) => lift(`young-${i}`, list.map((q) => q.paint))),
    ],
    // the wind in the crown: its fronds go by threes, one after the other, and the dates more slowly
    moves: {
      ...Object.fromEntries([0, 1, 2].flatMap((i) => [[`back-${i}`, { sway: 0.9, at: c, every: 7.6 + i * 0.9, late: i * 0.7 }], [`front-${i}`, { sway: 1.2, at: c, every: 6.6 + i * 0.8, late: 0.3 + i * 0.6 }]])),
      dates: { sway: 1.1, at: [c[0], c[1] + 6], every: 8.4, late: 0.5 },
      ...Object.fromEntries(young.map((q, i) => [`young-${i}`, { sway: 1.3, at: q.at, every: 6.2 + i, late: 0.4 + i * 0.5 }])),
    },
  };
}

const scene = (frame, parts, { ground, moves }, veils) => ({
  moves,
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${ground}'/></svg>`,
  gold: picture(frame, parts, { veils }),
});

/** In the margin of a wide window; 0, 0 is where the site's header ends at the window's right edge */
export const wide = () => {
  const tree = palm({
    c: [-126, 158], leaf: 37, n: 25, line: 1.05, w: [25, 42],
    fronds: [[-96, 178, 34], [-66, 182, 52], [-122, 188, 52], [-44, 184, 78], [-146, 194, 82], [-82, 150, 26], [-108, 156, 30], [-24, 176, 104], [-166, 196, 112], [-4, 158, 128], [-186, 184, 138], [16, 128, 138], [-204, 150, 150]],
    bunches: [[[-172, 206], 38, 62], [[-84, 212], 36, 58], [[-138, 222], 34, 60]],
    stem: [[-126, 172], [-122, 300], [-110, 470], [-104, 640], [-109, 800], [-116, 902]],
    young: [{ at: [-168, 906], size: 92, spread: [[-60, 0.86], [-92, 1], [-122, 0.98], [-150, 0.8], [-34, 0.62]] }, { at: [-66, 910], size: 78, spread: [[-120, 0.7], [-88, 1], [-58, 1], [-30, 0.82]] }],
  });
  return scene([-460, 0, 460, 960], [
    draw(flow([[[-300, 926], [-230, 912], [-150, 906], [-60, 908], [2, 902]], [[-250, 940], [-160, 926], [-70, 926], [2, 920]], [[-170, 951], [-90, 943], [2, 938]]].map((l) => trace(l, 5))), 0.8),
    tree.paint,
  ], tree, [{ from: [-250, 0], to: [-340, 0], stops: [[0, 1], [1, 0.5]] }, { from: [0, 900], to: [0, 958], stops: [[0, 1], [1, 0]] }]);
};

/** On a tablet the crown stands beside the title, and the trunk goes down behind the page */
export const middle = () => {
  const tree = palm({
    c: [-66, 116], leaf: 27, n: 19, line: 1, w: [18, 20], row: 9,
    fronds: [[-96, 122, 24], [-66, 124, 36], [-122, 128, 36], [-44, 122, 52], [-146, 132, 56], [-82, 104, 18], [-108, 108, 22], [-24, 114, 70], [-166, 134, 74], [-4, 100, 84], [-186, 126, 92], [16, 84, 92], [-204, 104, 100]],
    bunches: [[[-98, 150], 27, 44], [[-36, 154], 26, 42], [[-74, 160], 25, 44]],
    stem: [[-66, 128], [-64, 200], [-60, 300]],
  });
  return scene([-300, 0, 300, 300], [tree.paint], tree, [{ from: [-150, 0], to: [-214, 0], stops: [[0, 1], [1, 0.4]] }]);
};

/** On a phone it stands in the corner over the end of the title, and is faint where the title goes on */
export const small = () => {
  const tree = palm({
    c: [-26, 84], leaf: 23, n: 16, line: 0.95, w: [15, 17], row: 8,
    fronds: [[-98, 88, 16], [-68, 88, 24], [-124, 96, 26], [-46, 84, 36], [-148, 100, 40], [-84, 76, 12], [-110, 80, 14], [-168, 100, 54], [-188, 94, 66], [-206, 78, 74]],
    bunches: [[[-50, 110], 22, 35], [[-8, 112], 21, 34], [[-32, 117], 20, 36]],
    stem: [[-26, 92], [-24, 160], [-20, 270]],
  });
  return scene([-200, 0, 200, 270], [tree.paint], tree, [{ from: [0, 104], to: [0, 128], stops: [[0, 1], [1, 0.26]] }, { from: [-58, 0], to: [-98, 0], stops: [[0, 1], [1, 0.28]] }]);
};
