/**
 * About the text. "I am the city of knowledge and ʿAlī is its gate" (hadith); "homes should be entered only
 * through doors" (Nahj al-Balāghah, Oration 152); and nahj means an open way. So a gate stands open at the
 * window's edge, built from the bands of Ibn al-Bawwāb's page, and its way runs out from the threshold along
 * the foot of the section, under the words. Beyond it grows the page's own tree.
 */
import { between, cell, chance, draw, f, fill, go, group, mix, part, picture, ruler, shapes, steps, straight, times, trace, veil, RAD } from './tools.mjs';
import { fronds, plain, plait, star } from './bands.mjs';
import { apex, archHalf, archLine, box, merlon, mirror } from './build.mjs';
import { laid, parts, TREE } from './palmette.mjs';
import { woven } from './weave.mjs';

/** The strand of the arch: at both springings and over its point it ties itself round the frame, in a ring r wide */
function knotted(A, d, F, T, r) {
  const x = -A.half - d;
  const s = -A.spring;
  const left = archHalf(A, d);
  const side = [-F - r * 0.2, s];
  const top = [0, -T - r * 0.14];
  const ring = (c, from, to) => steps(6, from, to).map((a) => go(c, a, r));
  const knot = [x + 0.36 * (side[0] + r - x), s];
  const point = [0, -apex(A, d) - r * 0.25];
  const start = [
    ...steps(24).map((t) => [x, t * (s + r * 3.4)]),
    ...trace([[x, s + r * 3.2], [x, s + r * 2.7], [x - r * 0.02, s + r * 2.1], [mix(x, knot[0], 0.35), s + r * 1.05], knot, ...ring(side, -48, -312), knot, [mix(x, knot[0], 0.35), s - r * 1.05], ...left.filter((p) => -p[1] > A.spring + r * 2.4 && -p[1] < apex(A, d) - r * 0.75), point], 2),
  ];
  const cap = trace([start.at(-2), point, ...ring(top, 42, -222), point, [-start.at(-2)[0], start.at(-2)[1]]], 2);
  return [...start.slice(0, -1), ...cap.slice(2, -2), ...mirror(start.slice(0, -1).reverse())];
}


/** The gate, z times its size, with the origin in the middle of its threshold. `plainer`: with less on it, for a small one */
function gate(z, { plainer = false, line = 1.15 } = {}) {
  const A = { half: 76 * z, lean: 26 * z, spring: 200 * z };
  const { half, lean, spring } = A;
  const [inner, leafy, strand, gap, squares, outer] = [8, 15, 8.5, 17, 15, 8].map((v) => v * z);
  const fine = line * 0.8;
  const mid = inner + leafy + strand / 2;
  const wide = half + inner + leafy + strand + gap; // to the inside of the frame
  const high = apex(A, inner + leafy + strand) + gap;
  const [F, T] = [wide + strand / 2, high + strand / 2];
  const frame = (d) => [[-wide - d, 0], [-wide - d, -high - d], [wide + d, -high - d], [wide + d, 0]];
  const body = { wide: wide + strand + squares + outer, high: high + strand + squares + outer };

  /* the doors, standing open inwards; the eye is at a man's height */
  const [far, eye, swing] = [620 * z, 150 * z, 66 * RAD];
  const seen = (x, up, deep) => { const s = far / (far + deep); return [x * s, -(eye + (up - eye) * s)]; };
  const leaf = (q) => {
    const put = (u, v) => seen(q * (half - u * Math.cos(swing)), v, u * Math.sin(swing));
    const H = spring - 4 * z;
    const field = (u0, v0, u1, v1) => straight([put(u0, v0), put(u1, v0), put(u1, v1), put(u0, v1)], true);
    const [s, low] = [7 * z, 30 * z];
    const panels = [[s, low], [2 * s + low, H - 4 * s - 2 * low], [H - s - low, low]];
    const middle = panels[1][0] + panels[1][1] / 2;
    const k = (panels[1][1] / 2 - 4 * z) / 104;
    const stars = [panels[0], panels[2]].map(([v, h]) => star(1, ([a, b]) => put(half / 2 + a * (half / 2 - s) * 0.76, v + h / 2 + b * h * 0.4))).join('');
    return (
      cell(field(0, 0, half, H), 0.16, line) + cell(panels.map(([v, h]) => field(s, v, half - s, v + h)).join(''), 0, fine) +
      [1, -1].map((up) => laid(parts.crown.filter((_, i) => i !== 5 && i !== 6), ([x, y]) => put(half / 2 + x * k * 1.15, middle + up * (117 - y) * k), { line: fine, near: 0.1 })).join('') +
      cell(stars, 0.4, fine)
    );
  };
  /* the threshold, two slabs deep, running in under the doors */
  const floor = [[-0.12, 0.55], [-0.5, 0.22]].map(([a, b], i) => {
    const [d0, d1] = [i * 26 * z, (i + 1) * 26 * z];
    const cuts = [-1, a, b, 1];
    return cuts.slice(1).map((c, j) => straight([seen(cuts[j] * half, 0, d0), seen(c * half, 0, d0), seen(c * half, 0, d1), seen(cuts[j] * half, 0, d1)], true)).join('');
  });

  const opening = archLine(A, 0);
  const tree = laid(TREE, ([x, y]) => [x * 0.54 * z, -11 * z - (483 - y) * 0.54 * z], { line: fine, dark: 0.32, near: 0.12 });
  /* in each corner over the arch a palmette leans into the angle of the frame, its two leaves along the curve */
  const spandrel = (q) => {
    const way = Math.atan2(spring - high, wide + lean);
    const k = 0.45 * z;
    const c = go([-lean, -spring], way / RAD, half + lean + inner + leafy + strand + 7 * z);
    return ([x, y]) => { const v = x * k * 0.96; const u = (141 - y) * k - (v * v) / (250 * z); return [q * (c[0] + Math.cos(way) * u - Math.sin(way) * v), c[1] + Math.sin(way) * u + Math.cos(way) * v]; };
  };
  const row = strand + squares / 2;
  const corners = [-1, 1].map((q) => [q * (wide + row), -(high + row)]);
  const strands = [{ points: frame(strand / 2) }, { points: knotted(A, mid, F, T, 14.5 * z) }];
  const units = { long: squares * (plainer ? 1.25 : 1), rule: fine, thin: fine * 0.9 };

  /* a palm frond grows up each side of the arch, and one leaf stands where they meet */
  const leaves = leafy * (plainer ? 0.72 : 0.56);
  const rib = [[-half - inner - leafy / 2, 0], ...archHalf(A, inner + leafy / 2)];
  const side = part(rib, 0, 1 - (leaves * 1.35) / ruler(rib).total);
  const [tip, root] = [-apex(A, inner + leafy) + 2.4 * z, -apex(A, inner) - 1.6 * z];
  const bud = shapes([[...trace([[0, root], [-leafy * 0.2, mix(root, tip, 0.38)], [0, tip]], 1), ...trace([[0, tip], [leafy * 0.2, mix(root, tip, 0.38)], [0, root]], 1)]]);

  const paint =
    fill(straight(frame(strand + squares + outer), true), 0) +
    `<clipPath id='o'><path d='${straight(opening, true)}'/></clipPath>` +
    group("clip-path='url(#o)'", tree, floor.map((d, i) => cell(d, i ? 0.06 : 0.14, fine)).join(''), leaf(-1), leaf(1)) +
    [-1, 1].map((q) => laid(parts.crown, spandrel(q), { line: line * 0.9, near: 0.12 })).join('') +
    [-1, 1].map((q) => plait([[q * (wide + row), 0], [q * (wide + row), -(high + strand)]], squares, units)).join('') +
    plait([[-(wide + strand), -(high + row)], [wide + strand, -(high + row)]], squares, units) +
    cell(corners.map(([x, y]) => box(x - squares / 2, y - squares / 2, x + squares / 2, y + squares / 2)).join(''), 0, fine) + cell(corners.map(([x, y]) => star(squares * 0.4, ([a, b]) => [x + a, y + b])).join(''), 0.4, fine * 0.9) +
    plain(frame(strand + squares + outer / 2), outer, { gold: 0.42, rule: line }) +
    fronds([side, mirror(side)], leafy, { bedded: archLine(A, inner + leafy / 2), rule: fine, thin: fine * 0.9, long: leaves }) + cell(bud, 0.5, fine * 0.9) +
    woven(strands, (p) => plain(p, strand, { gold: 0.34, rule: line * 0.95 }), 10 * z);
  /* the crest, flush with the frame on both sides */
  const n = 9;
  const [w, step] = [26 * z, (2 * body.wide - 26 * z) / (n - 1)];
  const crest = cell(times(n, (i) => merlon((i - (n - 1) / 2) * step, -body.high, w, 21 * z)).join(''), 0.12, line * 0.95);
  const ground = straight(frame(strand + squares + outer), true) + times(n, (i) => merlon((i - (n - 1) / 2) * step, -body.high, w, 21 * z)).join('');
  return { paint: crest + paint, ground, body, A, inner };
}

/** The wall on both sides of it: courses with their joints, and steps along the top */
function wall(body, z, { left, right, top = 262 }) {
  const [H, h, w] = [top * z, 17.4 * z, 36 * z];
  const courses = times(Math.ceil(H / h), (r) => `M${f(left)} ${f(-r * h)}H${f(right)}`).join('');
  const joints = times(Math.floor(H / h), (r) => {
    let d = '';
    for (let x = body.wide + (r % 2 ? 0.5 : 1) * w; x < Math.max(-left, right); x += w) for (const q of [-1, 1]) if (q * x > left && q * x < right) d += `M${f(q * x)} ${f(-r * h)}v${f(-(r === Math.floor(H / h) - 1 ? H - r * h : h))}`;
    return d;
  }).join('');
  let steps = '';
  for (let x = body.wide + 25 * z; x < Math.max(-left, right); x += 38 * z) for (const q of [-1, 1]) if (q * x > left && q * x < right) steps += merlon(q * x, -H, 27 * z, 21 * z);
  return draw(courses + joints, 0.8, 0.72) + draw(steps, 1) + draw(`M${f(left)} ${f(-H)}H${f(right)}`, 1.1);
}

/**
 * The way: the band round the opening does not stop at the ground. On both sides it turns and runs out to the
 * left as the kerbs of a road, `low` below the threshold and `near` below it, and between them lie its flags,
 * three rows of them, round the bend and on.
 */
function road(A, w, { low, near, reach, slab, until, seed = 4 }) {
  const e = A.half + w / 2;
  const u = low / 58;
  const far = trace([[-e, -40 * u], [-e, -26 * u], [-e - 0.6 * u, -14 * u], [-e - 4 * u, -2 * u], [-e - 13 * u, near - 3.4 * u], [-e - 28 * u, near], [-e - 60 * u, near + 0.6], [-e - 120 * u, near + 0.8], [-reach, near + 1]], 3);
  const close = trace([[e, -40 * u], [e, -24 * u], [e - 1 * u, -6 * u], [e - 7 * u, low * 0.26], [e - 24 * u, low * 0.54], [e - 54 * u, low * 0.78], [e - 96 * u, low * 0.93], [e - 150 * u, low * 0.99], [e - 230 * u, low], [-reach, low + 1]], 3);
  /* where a joint of the paving falls on each kerb: first the threshold, then rays round the bend, then straight across */
  const pivot = [-e - 26 * u, -4 * u];
  const meet = (line, deg) => {
    const d = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const [m, n] = [[b[0] - a[0], b[1] - a[1]], [a[0] - pivot[0], a[1] - pivot[1]]];
      const den = d[0] * m[1] - d[1] * m[0];
      const [t, v] = [(n[0] * m[1] - n[1] * m[0]) / den, (n[0] * d[1] - n[1] * d[0]) / den];
      if (t > 0 && v >= 0 && v <= 1) return between(a, b, v);
    }
    return null;
  };
  const joints = [[[-A.half, 0], [A.half, 0]]];
  const bend = close.filter((p) => p[1] > 0 && p[0] > pivot[0] + slab * 0.2);
  const turns = Math.round(ruler(bend).total / (slab * 1.02));
  steps(turns, 0, 1).slice(1).forEach((s) => { const p = ruler(bend).at(s).p; joints.push([meet(far, Math.atan2(p[1] - pivot[1], p[0] - pivot[0]) / RAD) ?? pivot, p]); });
  for (let x = pivot[0] - slab * 0.55, step = slab * 0.8; x > -until; x -= step, step = Math.min(slab, step * 1.12)) joints.push([[x, near], [x - low * 0.13, low]]);
  const at = (k, t) => { const i = Math.min(joints.length - 2, Math.floor(k)); const [a, b] = [joints[i], joints[i + 1]]; return between(between(a[0], a[1], t), between(b[0], b[1], t), k - i); };
  const rnd = chance(seed);
  const rows = [0, 0.3, 0.63, 1];
  const last = joints.length - 1;
  const flags = [];
  rows.slice(1).forEach((t1, r) => {
    const t0 = rows[r];
    // near the pivot a course is so short that two make one flag
    const cuts = [0];
    for (let k = r % 2 ? 0.5 : 1; k < last; k += r === 0 && k < turns ? 2 : 1) cuts.push(k);
    cuts.push(last);
    cuts.slice(1).forEach((k, i) => { const from = cuts[i]; const way = steps(k < turns + 1 ? 4 : 1, from, k); flags.push({ d: straight([...way.map((q) => at(q, t0)), ...way.map((q) => at(q, t1)).reverse()], true), v: 0.03 + 0.2 * rnd() ** 1.6 }); });
  });
  return { far, close, flags: flags.map(({ d, v }) => cell(d, v, 0.8)).join('') };
}

/** The whole scene: the gate, the wall it stands in, and its way running out to the left until it is gone */
function scene(z, { left, right, up, low, near, reach, slab, wallFrom, wallTo, flagsTo, kerbsTo, plainer }) {
  const g = gate(z, { plainer });
  const w = g.inner;
  const field = [left, -up, right - left, up + low + w + 2];
  const { far, close, flags } = road(g.A, w, { low, near, reach, slab, until: -flagsTo[0] });
  const kerb = (l) => plain(l, w, { gold: 0.36, rule: 1.1 });
  const cut = -39 * (low / 58);
  // the opening's own band, one line from kerb to kerb
  const band = [...far.filter((p) => p[1] > cut).reverse(), ...archLine(g.A, w / 2).slice(1, -1), ...close.filter((p) => p[1] > cut)];
  const before = [left, -up, -g.body.wide - left, up];
  const under = [left, 0.6, -g.A.half - left, low + w + 2];
  return {
    // the bare ground of the gate and its road, so that the page's backdrop does not run through them
    under:
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${field.map(f).join(' ')}' width='${f(field[2])}' height='${f(field[3])}'><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='${kerbsTo[0]}' x2='${kerbsTo[1]}'><stop stop-opacity='0'/><stop offset='1'/></linearGradient>` +
      `<path d='${g.ground}'/><path d='${straight([...band, band[0]], true)}' fill='url(#g)'/></svg>`,
    gold: picture(field, [
      wall(g.body, z, { left: wallFrom, right }), veil('a', before, [wallFrom, 0], [wallTo, 0], [[0, 0], [0.5, 0.2], [1, 1]]),
      right > g.body.wide + 60 ? veil('b', [g.body.wide, -up, right, up], [g.body.wide + 40, 0], [right, 0], [[0, 1], [1, 0]]) : '',
      g.paint,
      flags, veil('c', under, [flagsTo[0], 0], [flagsTo[1], 0], [[0, 0], [0.5, 0.4], [1, 1]]),
      kerb(band), draw(`M${f(g.A.half + w)} 0H${f(right)}`, 1.1), veil('d', under, [kerbsTo[0], 0], [kerbsTo[1], 0], [[0, 0], [0.55, 0.42], [1, 1]]),
    ]),
  };
}

/** Beside the words on a wide window: its middle 185 from the window's edge, and the wall goes on past it for wider ones */
export const wide = () =>
  scene(1, { left: -930, right: 620, up: 408, low: 58, near: 11, reach: 900, slab: 46, wallFrom: -330, wallTo: -160, flagsTo: [-640, -250], kerbsTo: [-880, -330] });

/** On a tablet, beside the text and with the quotation over its road */
export const middle = () =>
  scene(0.86, { left: -640, right: 420, up: 352, low: 50, near: 9.6, reach: 640, slab: 40, wallFrom: -262, wallTo: -140, flagsTo: [-470, -170], kerbsTo: [-610, -230] });

/** On a phone, a smaller gate with less on it, and its road under the quotation */
export const small = () =>
  scene(0.55, { left: -300, right: 420, up: 228, low: 33, near: 6.4, reach: 300, slab: 27, wallFrom: -128, wallTo: -86, flagsTo: [-236, -100], kerbsTo: [-296, -120], plainer: true });
