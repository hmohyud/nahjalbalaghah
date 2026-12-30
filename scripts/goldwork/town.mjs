/**
 * The index of names and places. "Live in large towns, for that is where Muslims gather" (Nahj al-Balāghah, Letter 69, to
 * al-Ḥārith al-Hamdānī). A town on its river, as the towns of the book are, Kufa and Basra, Anbar and Madāʾin: flat
 * roofs one above another, the mosque's dome and its minaret, date palms, the wall with its gate. Its roofs go on along
 * the box in which one looks for a place, fewer and fainter.
 */
import { add, blade, cell, chance, draw, extra, f, flow, go, lift, mix, picture, ribbon, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { apex, archHalf, box, finial, merlon } from './build.mjs';
import { hatched, plait } from './bands.mjs';
import { turned } from './vessel.mjs';

/** An opening with a pointed head, its foot in the middle at x, y */
const opening = (x, y, w, h) => {
  const n = (v) => f(v).replace(/^(-?)0\./, '$1.');
  const [r, s] = [w / 2, h - w * 0.78];
  return `M${n(x - r)} ${n(y)}V${n(y - s)}Q${n(x - r)} ${n(y - s - w * 0.46)} ${n(x)} ${n(y - h)}Q${n(x + r)} ${n(y - s - w * 0.46)} ${n(x + r)} ${n(y - s)}V${n(y)}z`;
};

/** A dome on its drum: r wide from its middle, its foot at x, y; `ribs`: how many of its melon's ribs are seen */
function dome(x, y, r, line, { ribs = 7, drum = r * 0.34, tone = 0.12, tip = r * 0.34 } = {}) {
  const thin = line * 0.7;
  const A = { half: r, lean: r * 0.16, spring: 0 };
  const half = archHalf(A, 0);
  const top = -apex(A, 0);
  const curve = (k) => half.map(([a, b]) => [x + a * k, y - drum + b]);
  const body = shapes([[...curve(1), ...curve(-1).reverse()]]);
  const lines = times(ribs - 1, (i) => Math.sin((((i + 1) / ribs) * 2 - 1) * 1.45)).map((k) => curve(-k));
  return [
    cell(box(x - r * 1.03, y - drum, x + r * 1.03, y), tone, line), draw(times(Math.max(3, Math.round(r / 3.2)), (i) => straight([[x - r + ((i + 0.5) / Math.max(3, Math.round(r / 3.2))) * 2 * r, y - drum * 0.78], [x - r + ((i + 0.5) / Math.max(3, Math.round(r / 3.2))) * 2 * r, y - drum * 0.22]])).join(''), line * 1.6, 0.8),
    cell(body, tone, line), draw(flow(lines), thin, 0.85), wash(shapes([[...curve(-1), ...curve(-0.35).reverse()]]), 0.13),
    finial([x, y - drum + top + 1], tip * 0.52, tip * 1.5, thin),
  ].join('');
}

/** A house seen from the front and a little from above, its foot from x to x + w at y */
function house({ x, y, w, h, deep = 26, tone = 0.06, roof = 'flat', holes = [], any, line = 0.8 }) {
  const thin = line * 0.75;
  const [dx, dy] = [deep * 0.5, -deep * 0.3];
  const t = y - h;
  const lay = (u, v) => [x + u * w + v * dx, t + v * dy]; // on the roof: u along the front, v towards the back
  const out = [
    cell(straight([[x + w, y], [x + w + dx, y + dy], [x + w + dx, t + dy], [x + w, t]], true), 0.34, line),
    cell(straight([lay(0, 0), lay(1, 0), lay(1, 1), lay(0, 1)], true), 0.02, line),
    cell(straight([lay(0.08, 0.2), lay(0.92, 0.2), lay(0.92, 0.84), lay(0.08, 0.84)], true), 0.2, thin * 0.8),
  ];
  const mid = (u) => add(lay(u, 0.55), [0, 1]);
  if (roof === 'dome') { const [cx, cy] = mid(0.5); out.push(dome(cx, cy, Math.min(w * 0.36, deep * 0.62), line, { ribs: 5, tone: 0.1 })); }
  if (roof === 'stair') { const [cx, cy] = mid(0.24); out.push(cell(box(cx - 6, cy - 13, cx + 6, cy), 0.08, thin), cell(straight([[cx + 6, cy], [cx + 11, cy - 3], [cx + 11, cy - 16], [cx + 6, cy - 13]], true), 0.34, thin), cell(straight([[cx - 6, cy - 13], [cx + 6, cy - 13], [cx + 11, cy - 16], [cx - 1, cy - 16]], true), 0.04, thin), cell(opening(cx, cy, 5, 8.6), 0.62, thin * 0.7)); }
  if (roof === 'wind') { const [cx, cy] = mid(0.72); out.push(cell(box(cx - 6, cy - 24, cx + 6, cy), 0.08, thin), cell(straight([[cx + 6, cy], [cx + 11, cy - 3], [cx + 11, cy - 27], [cx + 6, cy - 24]], true), 0.36, thin), cell(box(cx - 7, cy - 26, cx + 7, cy - 23.4), 0.3, thin), draw([-3, 0, 3].map((q) => straight([[cx + q, cy - 20.6], [cx + q, cy - 11]])).join(''), 1.5, 0.75)); }
  out.push(cell(box(x, t, x + w, y), tone, line));
  if (roof === 'merlon') { const n = Math.max(3, Math.round(w / 7)); out.push(cell(times(n, (i) => merlon(x + ((i + 0.5) / n) * w, t + 0.4, (w / n) * 0.82, 6) + 'z').join(''), tone + 0.02, thin)); }
  else out.push(draw(straight([[x, t + 3.4], [x + w, t + 3.4]]), thin * 0.8));
  for (const [kind, u, v, a = 1] of holes) {
    const [cx, cy] = [x + u * w, t + v * h];
    if (kind === 'arch') out.push(cell(opening(cx, cy, 6.4 * a, 11 * a), 0.62, thin));
    if (kind === 'pair') out.push(cell(opening(cx - 3.6 * a, cy, 5.4 * a, 10 * a) + opening(cx + 3.6 * a, cy, 5.4 * a, 10 * a), 0.62, thin));
    if (kind === 'slit') out.push(draw(straight([[cx, cy], [cx, cy - 5.4 * a]]), 1.7, 0.75));
    if (kind === 'door') out.push(cell(opening(cx, y, 11 * a, 19 * a), 0.16, thin), cell(opening(cx, y, 7.4 * a, 14.6 * a), 0.62, thin * 0.8));
    if (kind === 'bay') {
      const [bw, bh] = [15 * a, 17 * a];
      out.push(cell(straight([[cx - bw / 2, cy], [cx + bw / 2, cy], [cx + bw * 0.3, cy + 5 * a], [cx - bw * 0.3, cy + 5 * a]], true), 0.42, thin), cell(box(cx - bw / 2, cy - bh, cx + bw / 2, cy), 0.5, thin), draw(times(4, (i) => straight([[cx - bw / 2 + ((i + 1) / 5) * bw, cy - bh * 0.92], [cx - bw / 2 + ((i + 1) / 5) * bw, cy - 1]])).join('') + [0.34, 0.66].map((q) => straight([[cx - bw / 2, cy - bh * q], [cx + bw / 2, cy - bh * q]])).join(''), thin, 0.04), cell(box(cx - bw * 0.58, cy - bh - 2.4 * a, cx + bw * 0.58, cy - bh), 0.2, thin));
    }
    if (kind === 'band') out.push(hatched([[x + 1.4, cy], [x + w - 1.4, cy]], 5.6 * a, { long: 7 * a, lines: 2, ground: 0.02, rule: thin * 0.7, thin: thin * 0.75 }));
  }
  return out.join('');
}

/** A date palm seen from afar: its foot at x, y, `h` high; r: how far its fronds reach */
function palmTree(x, y, h, r, lean, any, line) {
  const thin = line * 0.72;
  const stem = trace([[x, y], [x + lean * 0.2, y - h * 0.5], [x + lean, y - h]], 2);
  const c = [x + lean, y - h];
  const body = shapes([ribbon(stem, (s) => mix(4.2, 2.8, s))]);
  const fronds = [[-172, 0.92, 0.6], [-8, 0.95, 0.6], [-196, 0.86, 0.72], [16, 0.88, 0.72], [-152, 1, 0.46], [-28, 1, 0.46], [-130, 1, 0.34], [-50, 1, 0.34], [-108, 0.94, 0.2], [-72, 0.94, 0.2]].map(([a, k, sag]) => {
    const l = r * k * (0.92 + 0.16 * any());
    const [ex, ey] = go([0, 0], a, l);
    const rib = steps(10).map((t) => [c[0] + ex * t * (1 - 0.08 * t), c[1] + ey * t + sag * l * t * t]);
    const w = (s) => r * 0.27 * Math.sin(Math.PI * mix(0.1, 0.96, s)) ** 0.8;
    const edge = (q) => rib.map((p, i) => { const s = i / 10; const d = go([0, 0], a + 90 * q, w(s) / 2); return add(p, d); });
    const [o1, o2] = [edge(1), edge(-1)];
    const teeth = [1.5, 3.5, 5.5, 7.5].flatMap((i) => [o1, o2].map((o) => straight([rib[Math.floor(i)], o[Math.min(10, Math.floor(i) + 2)]])));
    return cell(shapes([[...o1, ...o2.slice().reverse()]]), 0.3, thin) + draw(teeth.join('') + flow([rib]), thin * 0.75, 0.9);
  });
  const rings = times(Math.round(h / 4.4), (i) => { const s = (i + 0.5) / Math.round(h / 4.4); const p = stem[Math.round(s * (stem.length - 1))]; const w = mix(4.2, 2.8, s) / 2; return straight([[p[0] - w, p[1] - 0.7], [p[0], p[1] + 0.6], [p[0] + w, p[1] - 0.7]]); });
  return cell(body, 0.22, thin) + draw(rings.join(''), thin * 0.7) + fronds.join('') + cell(blade([c[0] - 2, c[1] + 1], [c[0] - 6, c[1] + 5], [c[0] - 3.6, c[1] + 11], [c[0] - 1, c[1] + 6]) + blade([c[0] + 2, c[1] + 1], [c[0] + 6, c[1] + 5], [c[0] + 3.6, c[1] + 11], [c[0] + 1, c[1] + 6]), 0.5, thin * 0.8);
}

/** The minaret: its foot at x, y, h high to its tip */
function minaret(x, y, h, w, line) {
  const thin = line * 0.72;
  const top = y - h;
  const Y = (t) => mix(y, top, t);
  // from below: a square foot, the shaft with its bands, the gallery on its brackets, the upper shaft, and its cap
  const part = (knots) => turned(knots.map(([t, r]) => [Y(t), r * w]).sort((a, b) => a[0] - b[0]), 0.1);
  const lower = part([[0.18, 0.44], [0.4, 0.41], [0.66, 0.37]]);
  const upper = part([[0.72, 0.26], [0.8, 0.25], [0.88, 0.24]]);
  const all = (q) => shapes([q.outline()]);
  const flare = part([[0.655, 0.37], [0.672, 0.43], [0.69, 0.53], [0.702, 0.6]]);
  const cap = part([[0.88, 0.25], [0.895, 0.31], [0.92, 0.3], [0.945, 0.17], [0.965, 0.02]]);
  const rail = turned([[Y(0.73), 0.6 * w], [Y(0.702), 0.6 * w]], 0.1);
  const bands = [[0.24, 'plait'], [0.36, 'hatch'], [0.47, 'plait'], [0.58, 'hatch']].map(([t, kind]) => (kind === 'plait' ? plait(lower.ring(Y(t)), w * 0.21, { turned: true, long: w * 0.2, ground: 0.02, gold: 0.4, rule: thin, thin: thin * 0.8 }) : hatched(lower.ring(Y(t)), w * 0.16, { turned: true, long: w * 0.2, lines: 2, ground: 0.02, rule: thin, thin: thin * 0.8 })));
  const slits = [0.3, 0.415, 0.525].map((t) => cell(opening(0, Y(t) + 6, w * 0.12, h * 0.034), 0.62, thin * 0.8));
  const shade = (q) => wash(shapes([[...q.side(1), ...q.side(0.45).reverse()]]), 0.14);
  const inner = [
    cell(box(-w * 0.52, Y(0.18), w * 0.52, y), 0.08, line), cell(box(w * 0.52, Y(0.185), w * 0.72, y), 0.34, line), cell(box(-w * 0.58, Y(0.192), w * 0.6, Y(0.176)), 0.2, thin),
    cell(all(lower), 0.07, line), bands, slits, shade(lower),
    cell(all(flare), 0.1, line), cell(flare.tongues(9, Y(0.7), Y(0.662)).join(''), 0.3, thin * 0.9),
    cell(all(upper), 0.07, line), cell(opening(0, Y(0.735), w * 0.17, h * 0.07), 0.62, thin), shade(upper), hatched(upper.ring(Y(0.862)), w * 0.1, { turned: true, long: w * 0.14, lines: 2, ground: 0.02, rule: thin, thin: thin * 0.8 }),
    cell(all(rail), 0.06, line), draw(times(9, (i) => -80 + 20 * i).map((a) => straight([rail.at(a, Y(0.727)), rail.at(a, Y(0.705))])).join(''), thin), shade(rail),
    cell(all(cap), 0.14, line), draw(flow([-52, -18, 18, 52].map((a) => steps(14, Y(0.962), Y(0.9)).map((q) => cap.at(a, q)))), thin * 0.8, 0.85), shade(cap),
    finial([0, Y(0.963)], w * 0.16, h * 0.037, thin),
  ].flat(3).join('');
  return `<g transform='translate(${x} 0)'>${inner}</g>`;
}

/** The town's wall from x0 to x1, its foot at y, with round towers at `towers` and a gate at `gate` */
function wall({ x0, x1, y, h, towers, gate, line }) {
  const thin = line * 0.72;
  const t = y - h;
  const crown = (a, b, top, size) => { const n = Math.max(2, Math.round((b - a) / size)); return cell(times(n, (i) => `${merlon(a + ((i + 0.5) / n) * (b - a), top + 0.5, ((b - a) / n) * 0.84, size * 0.82)}z`).join(''), 0.09, thin); };
  const courses = (a, b, from, to, gap) => { const out = []; for (let [v, i] = [from, 0]; v < to; v += gap, i++) for (let u = a + ((i * 7.3) % 11); u < b - 6; u += 17 + ((i * 5) % 7)) out.push(straight([[u, v], [Math.min(b - 1, u + 7), v]])); return draw(out.join(''), thin * 0.75, 0.75); };
  const out = [cell(box(x0, t, x1, y), 0.12, line), crown(x0, x1, t, 9), draw(straight([[x0, t + 4], [x1, t + 4]]), thin), courses(x0, x1, t + 11, y - 2, 7.4)];
  towers.forEach(([c, r, more]) => {
    const v = turned([[t - more, r], [y, r * 1.12]], 0.1);
    out.push(cell(shapes([v.outline()]), 0.14, line), cell(shapes([v.ring(t - more, 0, 360, 40)]), 0.05, thin), crown(c * 0 - r, r, t - more + 1.4, 8.4), draw(flow([v.ring(t - more + 6)]), thin), wash(shapes([[...v.side(1), ...v.side(0.3).reverse()]]), 0.16), cell(opening(0, t - more + 24, 3.4, 9), 0.62, thin * 0.8));
    const last = out.splice(-6).join('');
    out.push(`<g transform='translate(${c} 0)'>${last}</g>`);
  });
  if (gate) {
    const [c, w, up] = gate;
    const top = t - up;
    const arch = (k, tall) => opening(c, y, w * k, tall);
    out.push(cell(box(c - w * 0.82, top, c + w * 0.82, y), 0.06, line), crown(c - w * 0.82, c + w * 0.82, top, 9), hatched([[c - w * 0.8, top + 9], [c + w * 0.8, top + 9]], 8, { long: 9, lines: 3, ground: 0.02, rule: thin, thin: thin * 0.8 }), cell(arch(1.16, (y - top) * 0.76), 0.3, line), cell(arch(0.98, (y - top) * 0.69), 0.04, thin), cell(arch(0.8, (y - top) * 0.6), 0.62, thin));
  }
  return out.join('');
}

/** The river before it: long strokes, the further the fewer */
const river = (x0, x1, y0, y1, any, line) => {
  let out = '';
  for (let [y, i] = [y0, 0]; y < y1; y += 5.4 + i * 0.7, i++)
    for (let x = x0 + any() * 60; x < x1; ) { const n = 2 + Math.floor(any() * 4); const l = 13 + any() * 5; const a = 1.6 + any() * 1.4; out += `M${f(x)} ${f(y)}q${f(l / 2)}-${f(a)} ${f(l)} 0${`t${f(l)} 0`.repeat(n)}`; x += l * (n + 1) + 14 + any() * 46; }
  return draw(out, line * 0.8, 0.85) + extra('running', draw(out, line * 2.4));
};
/** Palms that stir, by the place of their foot, [x, y]; z: how large the whole is drawn */
const stirring = (list, z = 1) => Object.fromEntries(list.map(([x, y], i) => [`palm${x}`, { sway: 1.7, at: [x * z, y * z], every: 6 + ((i * 1.3) % 2.2), late: i * 0.4 }]));
const palm = (x, ...rest) => lift(`palm${x}`, palmTree(x, ...rest));

const pick = (any, list) => list[Math.floor(any() * list.length) % list.length];
const WINDOWS = [
  [['arch', 0.27, 0.42], ['arch', 0.72, 0.42], ['door', 0.5, 1]], [['bay', 0.36, 0.52], ['slit', 0.78, 0.34], ['slit', 0.78, 0.6]], [['band', 0, 0.2], ['pair', 0.5, 0.52], ['door', 0.3, 1, 0.9]],
  [['slit', 0.22, 0.4], ['slit', 0.5, 0.4], ['slit', 0.78, 0.4], ['arch', 0.32, 0.8]], [['pair', 0.3, 0.44], ['bay', 0.7, 0.62, 0.9]], [['arch', 0.5, 0.44, 1.2], ['slit', 0.2, 0.36], ['slit', 0.8, 0.36], ['door', 0.62, 1]],
];

/** Rows of houses up the bank: `rows`, from the highest to the lowest: { from, to, y(x), tall } */
function houses(rows, any, line, skip = () => false, doors = false) {
  return rows.flatMap(({ from, to, y, tall, wide = [34, 54], first }) => {
    const row = [];
    for (let [x, i] = [from, 0]; x < to; i++) {
      const w = mix(...wide, any());
      const h = tall * (0.78 + 0.46 * any());
      const roof = pick(any, ['flat', 'flat', 'stair', 'dome', 'merlon', 'wind', 'flat']);
      if (!skip(x, w)) row.push([x, house({ x, y: y(x + w / 2), w, h, deep: 22 + 10 * any(), tone: 0.03 + 0.11 * any(), roof: first?.[i] ?? roof, holes: pick(any, WINDOWS).filter(([kind]) => doors || kind !== 'door'), any, line })]);
      x += w * (0.9 + 0.3 * any());
    }
    // from the left to the right, so that each one stands before the side of the last
    return row.sort((a, b) => b[0] - a[0]).map((q) => q[1]);
  });
}

const flat = (frame, ground, parts, veils, moves) => ({
  moves,
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${ground}'/></svg>`,
  gold: picture(frame, parts, { veils }),
});

/** The mosque: its hall with a row of arches, and the great dome over it; the hall's foot from x at y */
const mosque = (x, y, z, any, line) => [
  dome(x + 72 * z, y - 50 * z, 37 * z, line, { ribs: 9, drum: 13 * z, tone: 0.1, tip: 13 * z }),
  house({ x, y, w: 128 * z, h: 46 * z, deep: 34 * z, tone: 0.05, roof: 'merlon', holes: [['band', 0, 0.2, 1.1 * z], ...[0.12, 0.31, 0.5, 0.69, 0.88].map((u) => ['arch', u, 0.86, 1.7 * z])], any, line }),
];

/** From the header's end down at the right edge of a tablet's or a wide window: 0, 0 is that corner. The box begins 110
 *  lower and hides what is behind it: on a window of 1440 it reaches to x = -176 */
export const wide = () => {
  const any = chance(12);
  const line = 0.85;
  const hill = (up) => (x) => up + 44 * (1 - Math.min(1, Math.max(0, (x + 760) / 640))) ** 1.2;
  const parts = [
    palm(-522, 124, 60, 30, 6, any, line), palm(-300, 88, 62, 31, -7, any, line), palm(-22, 92, 66, 32, -5, any, line),
    houses([{ from: -742, to: 6, y: hill(80), tall: 38 }], any, line * 0.9, (x, w) => x + w > -272 && x < -138),
    mosque(-272, 130, 1, any, line),
    palmTree(-432, 158, 66, 32, 5, any, line),
    houses([{ from: -660, to: -276, y: hill(126), tall: 42 }, { from: -138, to: 6, y: hill(126), tall: 42 }], any, line),
    houses([{ from: -580, to: 6, y: hill(170), tall: 44 }], any, line, (x, w) => x + w > -84 && x < -52),
    minaret(-68, 226, 220, 38, line),
    palmTree(-226, 226, 76, 37, -8, any, line),
    houses([{ from: -520, to: 6, y: hill(216), tall: 45 }], any, line),
    houses([{ from: -480, to: 6, y: hill(262), tall: 46 }], any, line),
    palm(-30, 312, 84, 40, -9, any, line), palm(-360, 314, 80, 38, 7, any, line),
    houses([{ from: -450, to: 6, y: hill(308), tall: 46 }], any, line, undefined, true),
    wall({ x0: -452, x1: 12, y: 380, h: 46, towers: [[-196, 17, 10], [-344, 16, 10], [-10, 18, 10]], gate: [-104, 44, 26], line }),
    draw(straight([[-510, 380], [12, 380]]), line), river(-550, 10, 388, 446, any, line),
  ];
  return flat([-760, 0, 760, 450], box(-560, 100, 0, 380) + box(-272, 72, -120, 110), parts, [
    { from: [-330, 0], to: [-745, 0], stops: [[0, 1], [0.45, 0.62], [1, 0.1]] }, { from: [0, 384], to: [0, 450], stops: [[0, 1], [1, 0.15]] },
  ], { ...stirring([[-522, 124], [-300, 88], [-22, 92], [-30, 312], [-360, 314]]), running: { flow: [-58, 0], every: 5.6, deep: 0.62 } });
};

/** For a phone: along the page's foot, on the edge of what follows it; drawn at twice its size */
export const small = () => {
  const any = chance(8);
  const line = 1.5;
  const parts = [
    palm(-650, 0, 52, 26, 6, any, line * 0.8), palm(-400, -4, 66, 31, -6, any, line * 0.85), palm(-16, -4, 64, 28, -8, any, line * 0.85),
    houses([{ from: -744, to: -330, y: () => -10, tall: 34 }, { from: -128, to: 8, y: () => -14, tall: 40 }], any, line * 0.8),
    mosque(-300, 0, 0.68, any, line * 0.92),
    minaret(-104, 4, 91, 24, line * 0.8),
    houses([{ from: -590, to: -330, y: () => 4, tall: 26 }, { from: -62, to: 8, y: () => 4, tall: 24 }], any, line * 0.8, undefined, true),
  ];
  const q = flat([-390, -48, 390, 50], box(-290, -20, 0, 2), [`<g transform='scale(.5)'>${parts.flat(9).join('')}</g>`], [{ from: [-150, 0], to: [-378, 0], stops: [[0, 1], [0.5, 0.55], [1, 0.08]] }], stirring([[-650, 0], [-400, -4], [-16, -4]], 0.5));
  return q;
};
