/**
 * The timeline. "He set the two in motion within their orbits and ordained their passage within their tracks. By
 * their movements, he distinguished night from day, and by their measure, he showed the reckoning and calculation
 * of years" (Nahj al-Balāghah, Oration 88, of the sun and the moon). An astrolabe at the foot of the page, and the
 * tracks of the sun and the moon going round it. It is a true one: its plate is laid out for the latitude of Kufa,
 * and the points of its net stand where these stars stood in the Imam's time.
 */
import { add, cell, dist, dot, draw, f, flow, go, group, lift, mix, picture, RAD, ribbon, shapes, steps, straight, sub, times, trace, unit, wash } from './tools.mjs';
import { plain, star } from './bands.mjs';
import { laid, parts } from './palmette.mjs';

const tan = (deg) => Math.tan(deg * RAD);
const sin = (deg) => Math.sin(deg * RAD);
const cos = (deg) => Math.cos(deg * RAD);
/** Counterclockwise from the right, as the sky is counted on an astrolabe */
const pole = (r, deg) => [r * cos(deg), -r * sin(deg)];
const round = ([x, y], r, way = 0) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 ${way} ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 ${way} ${f(-2 * r)} 0z`;
/** A ring, w wide; its inner side runs the other way, so that it stays open */
const hoop = (c, r, w) => round(c, r) + round(c, r - w, 1);

/* The sky, projected from the south pole onto the plane of the equator; 1 is the Tropic of Capricorn */
const TILT = 23.6;
const EQUATOR = 1 / tan((90 + TILT) / 2);
const out = (declination) => EQUATOR * tan((90 - declination) / 2);
const KUFA = 32;

/** Longitude and latitude of the stars for the year 2000; [the name on the astrolabes, longitude, latitude] */
const STARS = [
  ['al-dabarān', 69.8, -5.5], ['rijl al-jawzāʾ', 76.8, -31.1], ['al-ʿayyūq', 81.9, 22.9], ['al-shiʿrā al-yamāniya', 104.1, -39.6], ['al-shiʿrā al-shaʾāmiya', 115.8, -16],
  ['qalb al-asad', 149.8, 0.5], ['al-simāk al-aʿzal', 203.8, -2.1], ['al-simāk al-rāmiḥ', 204.2, 30.7], ['al-fakka', 222.3, 44.3], ['qalb al-ʿaqrab', 249.8, -4.6], ['raʾs al-ḥawwāʾ', 262.5, 35.8],
  ['al-nasr al-wāqiʿ', 285.3, 61.7], ['al-nasr al-ṭāʾir', 301.8, 29.3], ['al-ridf', 335.3, 59.9], ['mankib al-faras', 353.5, 19.4], ['janāḥ al-ghurāb', 190.7, -14.5], ['raʾs al-ghūl', 56.2, 22.4],
].map(([name, longitude, latitude]) => {
  // the sky has turned by a degree in about 72 years since his caliphate
  const l = longitude - 18.7;
  const [x, y, z] = [cos(latitude) * cos(l), cos(latitude) * sin(l) * cos(TILT) - sin(latitude) * sin(TILT), cos(latitude) * sin(l) * sin(TILT) + sin(latitude) * cos(TILT)];
  return { name, ascension: Math.atan2(y, x) / RAD, declination: Math.asin(z) / RAD };
});

/** A point of the net: a flame from its root to the star, bent a little to one side, out of a cup of two small leaves */
function flame(root, tip, w, bend, line) {
  const d = sub(tip, root);
  const l = Math.hypot(...d);
  const n = [-d[1] / l, d[0] / l];
  const at = (s, o) => add(add(root, d, s), n, o);
  const spine = trace([root, at(0.36, bend * l), at(0.72, -bend * 0.4 * l), tip], 1);
  const blade = ribbon(spine, (s) => 0.16 + w * (s < 0.34 ? 0.55 + 0.45 * Math.sin((s / 0.34) * 90 * RAD) : Math.pow(1 - (s - 0.34) / 0.66, 0.85)));
  const cup = (q) => { const [u, v] = [(a) => (a * w) / l, (o) => q * o * w]; return shapes([[...trace([at(0, 0), at(u(0.5), v(0.9)), at(u(1.7), v(1.15)), at(u(2.7), v(1.75))], 0.8), ...trace([at(u(2.7), v(1.75)), at(u(1.9), v(0.55)), at(u(1.2), 0)], 0.8).slice(1)]]); };
  return cell(shapes([blade]), 0.55, line) + cell(cup(-1), 0.36, line) + cell(cup(1), 0.36, line);
}

let id = 0;
/** The astrolabe, its pin at 0, 0 and its throne upwards. `turn`: how far the net has turned. */
function astrolabe(R, { line = 1.1, turn = 14, almucantars = 10, seen = () => true } = {}) {
  const thin = line * 0.72;
  const fine = line * 0.55;
  const P = R * 0.862;
  const k = (id += 1);
  const [eq, can] = [EQUATOR * P, out(TILT) * P];
  const sky = (declination, ascension) => pole(out(declination) * P, ascension - 180 + turn);
  // the circle of a height above the horizon of Kufa
  const height = (a, way) => { const [top, foot] = [eq / tan((KUFA + a) / 2), eq * tan((a - KUFA) / 2)]; return round([0, -(top + foot) / 2], (top - foot) / 2, way); };
  const azimuth = (a) => round([(eq * tan(a)) / cos(KUFA), eq * tan(KUFA)], eq / cos(KUFA) / cos(a));
  // the crooked hours of the night, under the horizon: each of the three circles' share, cut in twelve
  const night = (declination) => { const h = Math.acos(-tan(KUFA) * tan(declination)) / RAD; return (n) => pole(out(declination) * P, 90 + h + ((360 - 2 * h) * n) / 12); };
  const hours = times(11, (n) => trace([-TILT, 0, TILT].map((d) => night(d)(n + 1)), 4));
  const ticks = (n, r0, r1, skip) => times(n, (i) => (i * 360) / n).filter((a, i) => !(skip && i % skip === 0) && seen(pole(R, a))).map((a) => straight([pole(r0, a), pole(r1, a)])).join('');
  // the net: the ring of the zodiac, touching both tropics, and the bars it hangs on
  const [ring, centre] = [(P + can) / 2, pole((P - can) / 2, 270 - 180 + turn)];
  const wide = P * 0.075;
  const signs = (step) => times(360 / step, (i) => { const l = i * step; const [a, d] = [Math.atan2(sin(l) * cos(TILT), cos(l)) / RAD, Math.asin(sin(l) * sin(TILT)) / RAD]; const p = sky(d, a); const u = unit(sub(centre, p)); return [p, u]; });
  const mark = (step, a, b) => signs(step).map(([p, u]) => straight([add(p, u, a), add(p, u, b)])).join('');
  const bar = (deg, r0, r1, w) => shapes([ribbon([pole(r0, deg), pole(r1, deg)], w)]);
  // from the pin into the ring
  const reach = (deg) => { const b = dot(pole(1, deg), centre); return b + Math.sqrt(b * b - dot(centre, centre) + (ring - wide / 2) ** 2); };
  const beam = P * 0.036;
  const flames = STARS.filter((s) => s.declination > -TILT + 2).map((s, i) => {
    const tip = sky(s.declination, s.ascension);
    // it grows from the ring or from a bar, whichever is nearer, and not straight at the star but from a little beside it
    const u = unit(sub(tip, centre));
    const within = dist(tip, centre) < ring - wide / 2;
    const from = [[Math.abs(dist(tip, centre) - (within ? ring - wide : ring)), (o) => add(centre, pole(within ? ring - wide + 1 : ring - 1, Math.atan2(-u[1], u[0]) / RAD + o / 2.6))]];
    if (within) for (const deg of [turn, turn + 90]) { const [e, n] = [pole(1, deg), pole(1, deg + 90)]; const [t, o] = [dot(tip, e), dot(tip, n)]; from.push([Math.abs(o) - beam / 2, (q) => add([e[0] * (t + q), e[1] * (t + q)], n, (Math.sign(o) * beam) / 2 - Math.sign(o))]); }
    const [near, root] = from.sort((a, b) => a[0] - b[0])[0];
    const side = i % 2 ? 1 : -1;
    return near < P * 0.05 ? '' : flame(root(side * Math.min(26, near * 0.42)), tip, P * 0.022 + Math.min(1.6, near * 0.014), side * 0.09, thin);
  });

  /* the throne, with its shackle and its ring */
  const crest = (d) => { const side = (q) => [[0.4, 0.908], [0.36, 0.985], [0.3, 1.02], [0.235, 1.028]].map(([x, y]) => [q * x * R, -y * R]); const up = (q) => [[0.235, 1.028], [0.2, 1.1], [0.14, 1.135], [0.082, 1.14]].map(([x, y]) => [q * x * R, -y * R]); const tip = (q) => [[0.082, 1.14], [0.066, 1.2], [0.03, 1.235], [0, 1.242]].map(([x, y]) => [q * x * R, -y * R]); const half = (q) => [side, up, tip].flatMap((s) => trace(s(q), 2)); const all = [...half(-1), ...half(1).reverse()]; return d ? all.map(([x, y]) => [x * (1 - d / (0.4 * R)), -R * 0.96 + (y + R * 0.96) * (1 - (d * 1.5) / (0.28 * R))]) : all; };
  const loop = [0, -R * 1.262];
  const link = [0, -R * 1.372];

  const paint = [
    // the ring first, the throne stands before it
    cell(hoop(link, R * 0.094, R * 0.026), 0.5, line), cell(hoop(loop, R * 0.05, R * 0.021), 0.6, thin),
    cell(shapes([crest(0)]), 0.3, line), draw(shapes([crest(R * 0.018)]), thin),
    laid([...parts.crown, ...parts.wing], ([a, b]) => [a * R * 0.00158, -R * 1.03 + (b - 105) * R * 0.00152], { line: thin, dark: 0.55, near: 0.14 }),
    // the body, and its rim with the degrees
    cell(round([0, 0], R), 0.24, line * 1.25), wash(hoop([0, 0], R, R * 0.018), 0.16), draw(round([0, 0], R * 0.982) + round([0, 0], R * 0.934) + round([0, 0], R * 0.885), thin),
    draw(ticks(360, R * 0.934, R * 0.958, 5), fine), draw(ticks(72, R * 0.885, R * 0.982), thin),
    cell(times(36, (i) => i * 10 + 2.5).filter((a) => seen(pole(R, a))).map((a) => shapes([[...steps(3, a - 2.5, a + 2.5).map((b) => pole(R * 0.934, b)), ...steps(3, a + 2.5, a - 2.5).map((b) => pole(R * 0.885, b))]])).join(''), 0.5, fine),
    // the plate
    cell(round([0, 0], P), 0.035, thin),
    `<clipPath id='p${k}'><path d='${round([0, 0], P)}'/></clipPath><clipPath id='h${k}'><path d='${height(0)}'/></clipPath>`,
    group(`clip-path='url(#p${k})'`,
      wash(round([0, 0], P) + height(0, 1), 0.1),
      draw(flow(hours), fine, 0.7), draw(round([0, 0], eq) + round([0, 0], can), fine, 0.8),
      draw(times(Math.ceil(90 / almucantars) - 1, (i) => height((i + 1) * almucantars)).join(''), fine, 0.62), draw(height(0), thin),
      group(`clip-path='url(#h${k})'`, draw(times(8, (i) => azimuth(-70 + i * 20)).join(''), fine, 0.42)),
      draw(straight([[0, -P], [0, P]]) + straight([[-P, 0], [P, 0]]), fine, 0.7),
    ),
    // the net over it
    lift('net', cell(bar(turn, -reach(turn + 180), reach(turn), beam) + bar(turn + 90, -reach(turn + 270), reach(turn + 90), beam), 0.42, thin),
    flames.join(''),
    cell(hoop(centre, ring, wide), 0.36, line), draw(round(centre, ring - wide * 0.38), fine), draw(mark(30, 0, wide), thin), draw(mark(5, 0, wide * 0.38), fine)),
    // the pin
    cell(round([0, 0], P * 0.062), 0.1, thin), cell(star(P * 0.052, (p) => p), 0.7, thin), cell(round([0, 0], P * 0.014), 0.05, fine),
  ];
  return { paint: paint.join(''), ground: round([0, 0], R) + shapes([crest(0)]) + round(link, R * 0.094) };
}

/** The sun, as the rosettes in the margins of the old Korans are drawn: a star in a ring, tongues, and long rays */
const sun = (r, line) => {
  const thin = line * 0.72;
  const ray = (a, r0, r1, half) => shapes([[...trace([pole(r0, a - half), pole(mix(r0, r1, 0.5), a - half * 0.72), pole(r1, a)], 1), ...trace([pole(r1, a), pole(mix(r0, r1, 0.5), a + half * 0.72), pole(r0, a + half)], 1).slice(1)]]);
  return [
    draw(times(16, (i) => straight([pole(r * 0.9, i * 22.5 + 11.25), pole(r * 1.62, i * 22.5 + 11.25)])).join(''), thin),
    cell(times(16, (i) => ray(i * 22.5, r * 0.66, r * (i % 2 ? 1.2 : 1.5), 9)).join(''), 0.42, thin),
    cell(round([0, 0], r * 0.72), 0.12, line), plain(steps(48, 0, 360).map((a) => pole(r * 0.62, a)), r * 0.13, { gold: 0.5, rule: thin }),
    cell(star(r * 0.46, (p) => p), 0.5, thin), cell(star(r * 0.2, (p) => p), 0.05, thin),
  ].join('');
};

/** The new moon, lying on its back, as it is looked for at the beginning of a month */
const moon = (r, line) => {
  const horn = (c, q, a0, a1) => steps(40, a0, a1).map((a) => add(c, pole(q, a)));
  const inner = [r * 0.3, 0];
  const s = r * 0.83;
  const a = Math.acos((inner[0] ** 2 + r * r - s * s) / (2 * inner[0] * r)) / RAD;
  const b = 180 - Math.acos((inner[0] ** 2 + s * s - r * r) / (2 * inner[0] * s)) / RAD;
  const body = [...horn([0, 0], r, a, 360 - a), ...horn(inner, s, 360 - b, b)];
  return cell(shapes([body]), 0.46, line) + draw(flow([horn([r * 0.045, 0], r * 0.9, a + 16, 344 - a)]), line * 0.6);
};

const at = ([x, y], turn, ...inner) => group(`transform='translate(${f(x)} ${f(y)})${turn ? `rotate(${turn})` : ''}'`, ...inner);

/** Everything round the pin at `c`: its throne lies at the angle `lean`; `tracks`: [radius, from, to, width] */
function sky(frame, { c, R, lean, line = 1.1, tracks, day, night, veils, ...rest }) {
  const [x, y, w, h] = frame;
  const seen = (p) => { const q = add(c, go([0, 0], Math.atan2(p[1], p[0]) / RAD + lean + 90, Math.hypot(...p))); return q[0] > x - 8 && q[0] < x + w + 8 && q[1] > y - 8 && q[1] < y + h + 8; };
  const a = astrolabe(R, { line, seen, ...rest });
  const thin = line * 0.72;
  const arc = (r, from, to) => steps(Math.ceil(((to - from) * RAD * r) / 9), from, to).map((d) => go(c, d, r));
  return {
    // the net goes round the pin, as the stars do; the sun and the moon keep to their tracks
    moves: { net: { turn: 1, at: c, every: 210 }, sun: { sway: 2.6, at: c, every: 36 }, moon: { sway: -3.4, at: c, every: 30, late: 1 } },
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${w}' height='${h}'><path fill-rule='nonzero' transform='translate(${c.map(f).join(' ')})rotate(${lean + 90})' d='${a.ground}'/></svg>`,
    gold: picture(frame, [
      tracks.map(([r, from, to, width]) => draw(flow([arc(r, from, to), arc(r - width, from, to)]), thin) + draw(steps(Math.round((to - from) / 1.25), from, to).map((d, i) => straight([go(c, d, r - width), go(c, d, r - width * (i % 4 ? 0.62 : 0))])).join(''), line * 0.5, 0.8)).join(''),
      lift('sun', at(go(c, day[1], day[0]), day[1] + 90, sun(day[2], line))),
      lift('moon', at(go(c, night[1], night[0]), night[3] ?? night[1], moon(night[2], line))),
      at(c, lean + 90, a.paint),
    ], { veils }),
  };
}

/** For a wide window; 0, 0 is the foot of the page at the window's right edge. What reaches up goes behind the box. */
export const wide = () =>
  sky([-900, -560, 900, 560], {
    c: [-215, 26], R: 286, lean: 222,
    tracks: [[446, 176, 300, 9], [566, 177, 292, 11]], day: [560.5, 203, 25], night: [441.5, 190, 24, 236],
    veils: [{ from: [-520, 0], to: [-900, 0], stops: [[0, 1], [0.5, 0.72], [1, 0]] }, { from: [0, -330], to: [0, -560], stops: [[0, 1], [1, 0]] }],
  });

/** On a tablet held upright there is more room, and it is higher than it is wide */
export const middle = () =>
  sky([-820, -640, 820, 640], {
    c: [-186, -34], R: 306, lean: 230,
    tracks: [[470, 174, 300, 9], [596, 174, 296, 11]], day: [590.5, 214, 27], night: [465.5, 194, 25, 240],
    veils: [{ from: [-520, 0], to: [-820, 0], stops: [[0, 1], [0.55, 0.7], [1, 0]] }, { from: [0, -400], to: [0, -640], stops: [[0, 1], [1, 0]] }],
  });

export const small = () =>
  sky([-390, -300, 390, 300], {
    c: [-96, -2], R: 150, lean: 224, line: 1, almucantars: 15,
    tracks: [[232, 180, 300, 6], [294, 180, 292, 7]], day: [290.5, 216, 15], night: [229, 189, 14, 236],
    veils: [{ from: [-270, 0], to: [-396, 0], stops: [[0, 1], [0.6, 0.7], [1, 0.1]] }, { from: [0, -190], to: [0, -300], stops: [[0, 1], [1, 0]] }],
  });
