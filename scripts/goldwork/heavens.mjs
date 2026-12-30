/**
 * Oration 1, on the creation of the heavens and the earth: "God molded seven skies—the lowest of them a frozen wave, and the
 * loftiest a well-preserved canopy … Then he ornamented the sky with beautiful stars and bright lights. He set therein a
 * radiant sun and a glowing moon, gliding in that spinning sphere." In the middle the earth as al-Idrīsī drew it in 1154, south
 * above and the Encircling Sea all round it, held fast by its mountains ("he pegged the earth with massive rocks"); about it
 * the seven skies, which go out over the page.
 */
import { add, cell, chance, dist, draw, ease, fill, flow, go, group, mix, moving, RAD, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { star } from './bands.mjs';
import { MIDDLE, SMALL, WIDE, onPage, thinning } from './page.mjs';

/** The map, in parts of its radius from its middle: x to the right, which is west, and y down, which is north */
const LAND = {
  // the southern sea, from China on the left to the coast of the Zanj, with the gulfs of Persia and al-Qulzum
  sea: [[-1.05, -0.24], [-0.9, -0.17], [-0.74, -0.22], [-0.58, -0.15], [-0.42, -0.2], [-0.26, -0.14], [-0.1, -0.2], [0.04, -0.14], [0.16, -0.16], [0.25, -0.08], [0.27, 0.0], [0.33, 0.1], [0.37, 0.2], [0.33, 0.22], [0.27, 0.12], [0.21, 0.03], [0.13, 0.05], [0.05, 0.02], [-0.02, 0.06], [-0.05, 0.13], [-0.02, 0.2], [-0.06, 0.26], [-0.12, 0.22], [-0.14, 0.12], [-0.2, 0.06], [-0.29, 0.07], [-0.35, -0.02], [-0.42, 0.05], [-0.5, 0.12], [-0.58, 0.06], [-0.68, 0.11], [-0.78, 0.05], [-0.9, 0.12], [-1.05, 0.08]],
  // the sea of the Romans, from its end in Syria on towards the west
  west: [[1.05, 0.2], [0.7, 0.26], [0.52, 0.3], [0.44, 0.34], [0.42, 0.42], [0.5, 0.45], [0.62, 0.42], [0.74, 0.48], [1.05, 0.44]],
  // and the sea of Pontus above it
  pontus: [[0.2, 0.55], [0.3, 0.5], [0.42, 0.55], [0.5, 0.64], [0.4, 0.68], [0.3, 0.65], [0.22, 0.62]],
  caspian: [[-0.12, 0.46], [-0.06, 0.41], [0.02, 0.43], [0.05, 0.51], [0.0, 0.57], [-0.08, 0.57], [-0.14, 0.52]],
  aral: [[-0.36, 0.43], [-0.31, 0.4], [-0.27, 0.43], [-0.29, 0.48], [-0.35, 0.48]],
  lakes: [[[0.38, -0.5], [0.43, -0.52], [0.45, -0.47], [0.4, -0.45]], [[0.52, -0.5], [0.57, -0.51], [0.58, -0.46], [0.53, -0.45]], [[0.44, -0.33], [0.5, -0.35], [0.53, -0.3], [0.46, -0.28]], [[-0.7, 0.52], [-0.65, 0.5], [-0.63, 0.54], [-0.68, 0.56]]],
  // Sarandīb and the other islands
  islands: [[-0.3, -0.085, 0.062, 0.036], [-0.45, -0.05, 0.036, 0.022], [-0.63, -0.055, 0.085, 0.034], [-0.8, -0.04, 0.04, 0.026], [-0.74, -0.12, 0.034, 0.02], [-0.13, -0.09, 0.032, 0.02], [-0.92, -0.06, 0.03, 0.036], [-0.53, 0.035, 0.026, 0.018], [0.07, -0.07, 0.028, 0.018]],
  rivers: [
    [[-0.02, 0.36], [-0.09, 0.32], [-0.08, 0.24]], [[0.13, 0.4], [0.06, 0.34], [-0.03, 0.31], [-0.075, 0.27]], // the Euphrates and the Tigris
    [[-0.44, 0.26], [-0.43, 0.35], [-0.35, 0.42]], [[-0.55, 0.38], [-0.46, 0.43], [-0.36, 0.46]], // Jayḥūn and Sayḥūn
    [[-0.24, 0.26], [-0.28, 0.16], [-0.27, 0.07]], [[-0.4, 0.22], [-0.46, 0.18], [-0.48, 0.11]], [[-0.7, 0.34], [-0.66, 0.24], [-0.7, 0.1]], [[-0.84, 0.34], [-0.86, 0.22], [-0.82, 0.07]],
    [[-0.16, 0.84], [-0.06, 0.74], [-0.08, 0.64], [-0.04, 0.57]], [[0.1, 0.8], [0.02, 0.7], [-0.07, 0.67]], // Itil
    [[0.42, -0.46], [0.45, -0.4], [0.47, -0.33]], [[0.54, -0.46], [0.52, -0.4], [0.49, -0.33]], [[0.48, -0.28], [0.44, -0.16], [0.47, -0.04], [0.42, 0.08], [0.46, 0.2], [0.44, 0.34]], // the Nile, out of the Mountain of the Moon
    [[-0.68, 0.56], [-0.7, 0.68], [-0.64, 0.8]],
  ],
  mountains: [
    [[-0.88, 0.3], [-0.8, 0.44], [-0.68, 0.44], [-0.56, 0.52], [-0.52, 0.64], [-0.4, 0.74], [-0.3, 0.8]], // Qūqāyā, behind which are Gog and Magog
    [[-0.62, 0.3], [-0.5, 0.25], [-0.38, 0.28], [-0.24, 0.3], [-0.16, 0.36]], [[0.18, 0.42], [0.1, 0.46], [0.12, 0.54]], [[0.28, -0.6], [0.4, -0.62], [0.52, -0.64], [0.64, -0.6]],
    [[-0.66, -0.34], [-0.52, -0.42], [-0.4, -0.4]], [[-0.16, -0.36], [-0.04, -0.44], [0.1, -0.4]], [[0.1, 0.12], [0.16, 0.2], [0.22, 0.28]], [[-0.22, 0.6], [-0.3, 0.64]], [[0.16, 0.74], [0.28, 0.78], [0.4, 0.8]], [[-0.28, -0.66], [-0.14, -0.72], [0.02, -0.7]],
  ],
};

/** The earth: its middle at 0, 0, the Encircling Sea reaching R */
function earth(R, line, { fine = true } = {}) {
  const thin = line * 0.72;
  const any = chance(1154);
  const P = ([x, y]) => [x * R, y * R];
  const L = (l) => l.map(P);
  const loop = (l) => { const m = trace(L([l.at(-2), l.at(-1), ...l, l[0], l[1]]), 2); const [a, b] = [P(l[0]), P(l[0])]; const i = m.findIndex((p) => dist(p, a) < 1.6); const j = m.length - 1 - [...m].reverse().findIndex((p) => dist(p, b) < 1.6); return m.slice(i, j + 1); };
  const disc = shapes([steps(96, 0, 360).map((a) => go([0, 0], a, R))]);
  // the coast of the land against the outer sea, with its bays
  const coast = steps(180, 0, 360).map((a) => go([0, 0], a, R * (0.885 + 0.012 * Math.sin(a * 0.21 + 1) + 0.014 * Math.sin(a * 0.09) + 0.008 * Math.sin(a * 0.47) - (Math.abs(((a - 118 + 540) % 360) - 180) < 9 ? 0.07 * (1 - Math.abs(((a - 118 + 540) % 360) - 180) / 9) : 0) - (Math.abs(((a - 232 + 540) % 360) - 180) < 7 ? 0.05 * (1 - Math.abs(((a - 232 + 540) % 360) - 180) / 7) : 0))));
  const land = shapes([coast]);
  const seas = [LAND.sea, LAND.west].map((l) => shapes([trace(L(l), 2)]));
  const inner = [LAND.pontus, LAND.caspian, LAND.aral, ...LAND.lakes].map((l) => shapes([loop(l)]));
  const water = [...seas, ...inner].join('');
  // waves, as small arcs in rows
  const row = (y, x0, x1, w) => { const n = Math.max(1, Math.round((x1 - x0) / w)); return steps(n * 6).map((t) => { const x = mix(x0, x1, t); return [x, y + 1.5 * Math.sin((x / w) * Math.PI * 2 + y)]; }); };
  const gap = fine ? 5 : 6.4;
  const waves = flow(times(Math.ceil((0.98 * R) / gap), (i) => row(-0.27 * R + i * gap, -R, R * 0.8, 11)), { near: 0.25 });
  const outer = flow((fine ? [0.915, 0.94, 0.966] : [0.93, 0.965]).map((k, j) => steps(420, 0, 360).map((a) => go([0, 0], a, R * k + 1.1 * Math.sin(a * (R / 11) * 0.11 * Math.PI + j * 2)))), { near: 0.25 });
  const river = (l) => trace(L(l), 2);
  // mountains: small peaks close together along each range, the nearer ones over the farther
  const peak = ([x, y], s, k) => { const top = [x + s * 0.1 * k, y - s * 0.95]; const l = [...trace([[x - s * 0.72, y + s * 0.1], [x - s * 0.34, y - s * 0.52], top], 1.2), ...trace([top, [x + s * 0.42, y - s * 0.44], [x + s * 0.72, y + s * 0.1]], 1.2)]; const shade = [top, ...trace([top, [x + s * 0.42, y - s * 0.44], [x + s * 0.72, y + s * 0.1]], 1.2), [x + s * 0.12, y + s * 0.1], [x + s * 0.18, y - s * 0.4]]; return cell(shapes([[...l, l[0]]]), 0.05, thin * 0.9) + fill(shapes([shade]), 0.62) + draw(flow([l], { corner: 30 }), thin * 0.9); };
  const s = R * (fine ? 0.054 : 0.075);
  const peaks = LAND.mountains.flatMap((l) => { const r = ruler(river(l)); const n = Math.max(2, Math.round(r.total / (s * 0.92))); return times(n + 1, (i) => [r.at(i / n).p, s * mix(0.8, 1.15, any()), mix(-1, 1, any())]); }).sort((a, b) => a[0][1] - b[0][1]);
  const isle = ([x, y, a, b]) => shapes([steps(28, 0, 360).map((t) => P([x + a * Math.cos(t * RAD) * (1 + 0.08 * Math.sin(t * 0.09 + x * 40)), y + b * Math.sin(t * RAD) * (1 + 0.12 * Math.cos(t * 0.07 + x * 30))]))]);
  const clip = `e${Math.round(R)}`;
  return {
    ground: disc,
    paint: [
      `<clipPath id='${clip}'><path d='${land}'/></clipPath><clipPath id='${clip}s'><path d='${water}'/></clipPath>`,
      cell(disc, 0.34, line * 1.2), draw(outer, thin * 0.8, 0.95), cell(land, 0.05, line),
      group(`clip-path='url(#${clip})'`, cell(water, 0.34, line), group(`clip-path='url(#${clip}s)'`, draw(waves, thin * 0.75, 0.95)), draw(water, line), draw(flow(LAND.rivers.map(river)), line * 1.25)),
      cell(LAND.islands.map(isle).join(''), 0.04, thin), peaks.map((q) => peak(...q)).join(''),
      draw(disc, line * 1.2),
    ],
  };
}

/** A ring of the skies round c, between the radii r0 and r1, from the angle a0 to a1 */
const band = (c, r0, r1, a0, a1) => [...steps(Math.ceil((a1 - a0) / 2), a0, a1).map((a) => go(c, a, r1)), ...steps(Math.ceil((a1 - a0) / 2), a1, a0).map((a) => go(c, a, r0))];
const line2 = (c, r, a0, a1) => steps(Math.ceil((a1 - a0) / 2), a0, a1).map((a) => go(c, a, r));

/** The lowest sky, "a frozen wave": breakers that follow one another round it, each turning over at its head */
const frozen = (c, r0, r1, a0, a1, line) => {
  const h = r1 - r0;
  const n = Math.round(((a1 - a0) * RAD * r0) / (h * 1.5));
  const step = (a1 - a0) / n;
  const at = (a, k) => go(c, a, r0 + h * k);
  const crest = (i) => { const u = (x) => a0 + (i + x) * step; return [...trace([[-0.34, 0.06], [0.1, 0.2], [0.42, 0.56], [0.72, 0.86], [1.06, 0.8], [1.18, 0.52], [1.02, 0.34], [0.86, 0.42], [0.88, 0.56]].map(([x, k]) => at(u(x), k)), 1.2)]; };
  const all = times(n, crest);
  return { ground: shapes([band(c, r0, r1, a0, a1)]), paint: [fill(shapes([band(c, r0, r1, a0, a1)]), 0.1), draw(flow(all, { near: 0.12 }), line), draw(flow(all.map((l) => { const m = ruler(l); return steps(14, 0.02, 0.42).map((s) => m.at(s, -h * 0.13).p); }), { near: 0.12 }), line * 0.6, 0.8), draw(flow([line2(c, r0, a0, a1), line2(c, r1, a0, a1)]), line)] };
};
/** The loftiest, "a well-preserved canopy": a hanging that is gathered up at even distances, its edge turned inwards */
const canopy = (c, r0, r1, a0, a1, line, each = 26) => {
  const n = Math.round(((a1 - a0) * RAD * r0) / each);
  const step = (a1 - a0) / n;
  const swag = (i) => steps(10).map((t) => go(c, a0 + (i + t) * step, r0 + (r1 - r0) * 0.52 - (r1 - r0) * 0.5 * Math.sin(Math.PI * t)));
  const cloth = shapes([[...line2(c, r1, a0, a1), ...times(n, swag).flat().reverse()]], { corner: 30 });
  const folds = times(n, (i) => [0.3, 0.5, 0.7].map((t) => trace([go(c, a0 + (i + mix(0.5, t, 0.3)) * step, r1 - (r1 - r0) * 0.14), go(c, a0 + (i + t) * step, r0 + (r1 - r0) * (0.6 - 0.44 * Math.sin(Math.PI * t)))], 3))).flat();
  return { ground: cloth, paint: [cell(cloth, 0.14, line), draw(flow(folds), line * 0.6, 0.75), draw(flow([line2(c, r1 - (r1 - r0) * 0.14, a0, a1)]), line * 0.7)] };
};
const sun = (p, r, line) => {
  const rays = times(16, (i) => { const a = i * 22.5; const long = r * (i % 2 ? 1.62 : 1.95); return shapes([[...trace([go(p, a - 8, r * 1.04), go(p, a - 3, mix(r, long, 0.6)), go(p, a, long)], 1), ...trace([go(p, a, long), go(p, a + 3, mix(r, long, 0.6)), go(p, a + 8, r * 1.04)], 1)]], { corner: 30 }); });
  const d = shapes([steps(48, 0, 360).map((a) => go(p, a, r))]);
  return { ground: d + rays.join(''), paint: [cell(rays.join(''), 0.42, line * 0.8), cell(d, 0.12, line), cell(shapes([steps(48, 0, 360).map((a) => go(p, a, r * 0.76))]), 0.3, line * 0.7), cell(star(r * 0.56, (q) => add(p, q)), 0.05, line * 0.7)] };
};
/** The moon a few days old, its hollow towards `deg` */
const moon = (p, r, deg, line) => {
  const c = go(p, deg, r * 0.42);
  const out = steps(60, deg + 62, deg + 298).map((a) => go(p, a, r));
  const [e, b] = [out.at(-1), out[0]];
  const r2 = dist(c, b);
  const [a0, a1] = [Math.atan2(e[1] - c[1], e[0] - c[0]) / RAD, Math.atan2(b[1] - c[1], b[0] - c[0]) / RAD];
  const turn = ((a1 - a0) % 360) - ((a1 - a0) % 360 > 0 ? 360 : 0);
  const d = shapes([[...out, ...steps(40, 0, turn).map((t) => go(c, a0 + t, r2)).slice(1)]], { corner: 30 });
  return { ground: d, paint: [cell(d, 0.4, line), wash(d, 0.05)] };
};
/** Stars with eight points, [the angle, the radius they lie at, how large] */
const stars = (c, list, line) => list.map(([a, r, s], i) => { const p = go(c, a, r); return cell(straight(times(16, (k) => go(p, k * 22.5 + i * 9, k % 2 ? s * 0.4 : s * (k % 4 ? 0.78 : 1))), true), 0.55, line * 0.6); });

/** The seven skies about c, from the radius R outwards, each `w` broad */
const skies = (c, R, w, [a0, a1], line, { sunAt, moonAt, list, each }) => {
  const r = (i) => R + w * i;
  // "in a revolving orbit": the stars of one sky go one way and those of the next the other, the sun and the moon further
  const lit = stars(c, list.map(([a, i, s]) => [a, r(i + 0.45), s]), line);
  const going = [1, 0].map((odd) => moving(`stars-${odd}`, { sway: odd ? 1.6 : -1.3, at: c, every: odd ? 19 : 23 }, { paint: lit.filter((_, k) => list[k][1] % 2 === odd) }));
  return [
    frozen(c, r(0.16), r(1), a0, a1, line * 0.85),
    { paint: draw(flow([2, 3, 4, 5, 6].map((i) => line2(c, r(i), a0, a1))), line * 0.8, 0.9) + draw(flow([2, 3, 4, 5, 6].map((i) => line2(c, r(i) - 2.6, a0, a1))), line * 0.5, 0.8) },
    canopy(c, r(6.1), r(7.1), a0, a1, line * 0.85, each),
    going, moving('moon', { sway: 5, at: c, every: 27 }, moon(go(c, moonAt, r(1.45)), w * 0.36, moonAt + 200, line * 0.9)), moving('sun', { sway: -4.4, at: c, every: 33 }, sun(go(c, sunAt, r(3.45)), w * 0.3, line * 0.9)),
  ];
};

export const wide = () => {
  const line = 1.05;
  const c = [-58, 336];
  return onPage(WIDE, [
    skies(c, 184, 31, [58, 294], line, { sunAt: 231, moonAt: 252, each: 30, list: [[222, 1, 6], [236, 1, 4.6], [268, 1, 6], [282, 1, 4.6], [208, 1, 4.6], [244, 2, 5], [214, 2, 6.4], [262, 2, 4.4], [278, 2, 6], [198, 2, 5], [246, 3, 4.6], [216, 3, 4.6], [262, 3, 6], [202, 3, 4.6], [226, 4, 5], [240, 4, 6.4], [254, 4, 4.6], [210, 4, 4.6], [270, 4, 5], [232, 5, 4.6], [248, 5, 5.4], [218, 5, 5.4], [204, 5, 4.4], [262, 5, 4.4], [150, 1, 5], [128, 1, 6], [100, 1, 5], [80, 1, 5], [116, 2, 5], [138, 2, 5]] }),
    { ...earth(184, line), at: c },
  ], [{ from: [-190, 200], to: [-470, 40], stops: [[0, 1], [1, 0.3]] }, { from: [0, 520], to: [0, 604], stops: [[0, 1], [1, 0]] }]);
};
/** On a smaller window they come up over the line, like the morning */
export const middle = () => {
  const line = 0.92;
  const c = [-178, -12];
  return onPage(MIDDLE, [
    skies(c, 70, 13.6, [168, 372], line, { sunAt: 236, moonAt: 285, each: 15, list: [[212, 1, 2.8], [250, 1, 3.2], [318, 1, 3.2], [340, 1, 2.6], [228, 2, 3], [268, 2, 3.4], [302, 2, 2.8], [330, 2, 3.2], [206, 3, 2.6], [262, 3, 2.8], [288, 3, 3.2], [316, 3, 2.8], [348, 3, 2.8], [222, 4, 3], [250, 4, 3.2], [276, 4, 2.8], [306, 4, 3.4], [334, 4, 2.8], [212, 5, 2.8], [238, 5, 3], [262, 5, 3.2], [292, 5, 2.8], [322, 5, 3.2], [344, 5, 2.8]] }),
    { ...earth(70, line, { fine: false }), at: c },
  ], [thinning(-190, -350, 0.3)], { above: 0 });
};
export const small = () => {
  const line = 0.8;
  const c = [-22, 48];
  return onPage(SMALL, [
    skies(c, 38, 7.8, [170, 340], line, { sunAt: 236, moonAt: 262, each: 10, list: [[216, 2, 3.1], [286, 2, 3], [254, 3, 3.1], [208, 4, 3], [278, 4, 3.3], [222, 5, 3.2], [250, 5, 3.3]] }),
    { ...earth(38, line, { fine: false }), at: c },
    { paint: draw('M-216 60H0', line * 0.9, 0.8) },
  ], [thinning(-70, -230, 0.25)], { above: 60 });
};
