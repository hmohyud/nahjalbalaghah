/**
 * The index of religious and ethical concepts. "Justice means balanced behavior" (Nahj al-Balāghah, Saying 216); "scales
 * are balanced", as he wrote to his governor of what is sold in the market (Letter 53). A balance of engraved brass,
 * level, its tongue upright between the cheeks it hangs in: one pan is beside the page, and what hangs from its other arm
 * is the index.
 */
import { add, cell, draw, f, flow, go, group, lift, mix, picture, ribbon, shapes, steps, straight, times, trace } from './tools.mjs';
import { cable, hatched, plain, plait, star } from './bands.mjs';
import { flatten } from './build.mjs';
import { tassel } from './keys.mjs';
import { turned } from './vessel.mjs';

const ring = (r, n = 72) => steps(n, 0, 360).map((a) => go([0, 0], a, r));

/** A pan: its rim's middle at 0, 0, r wide, seen with `k` of its round; engraved inside in rings round a star */
function pan(r, k, line, { fine = true, deep = r * 0.34 } = {}) {
  const thin = line * 0.72;
  const bowl = turned([[0, r], [deep * 0.4, r * 0.9], [deep * 0.75, r * 0.66], [deep, r * 0.3]], k);
  // from this high up its outline is the lowest that any ring of it reaches
  const lowest = (x) => Math.max(...steps(24, 0, deep).filter((y) => bowl.r(y) >= Math.abs(x)).map((y) => y + k * Math.sqrt(bowl.r(y) ** 2 - x * x)));
  const body = shapes([[...steps(48, -r, r).map((x) => [x, lowest(x)]), ...steps(30, 0, -180).map((a) => { const [x, y] = go([0, 0], a, r); return [x, y * k]; })]], { corner: 60 });
  // inside, a ring lies the deeper the nearer it is to the middle
  const low = (q) => deep * 0.26 * (1 - q * q);
  const lay = (q, paint) => group(`transform='translate(0 ${f(low(q))})'`, flatten(paint, k));
  const petals = (n, r0, r1, v, w) => cell(times(n, (i) => (i * 360) / n).map((a) => { const h = 180 / n; const side = (q) => trace([go([0, 0], a + q * h * 0.5, r0), go([0, 0], a + q * h * 0.86, mix(r0, r1, 0.45)), go([0, 0], a, r1)], 1.5); return shapes([[...side(-1), ...side(1).reverse()]]); }).join(''), v, w);
  const inside = [
    lay(1, cell(shapes([ring(r)]), 0.42, line)), lay(0.95, cell(shapes([ring(r * 0.93)]), 0.08, thin)),
    fine ? lay(0.86, plait(ring(r * 0.84), r * 0.13, { long: r * 0.15, ground: 0.02, gold: 0.42, rule: thin, thin: thin * 0.9 })) : lay(0.86, plain(ring(r * 0.8), r * 0.1, { gold: 0.36, rule: thin })),
    fine ? lay(0.7, petals(20, r * 0.5, r * 0.74, 0.26, thin * 0.85)) : '',
    lay(0.5, cell(shapes([ring(r * 0.5)]), 0.4, thin)), lay(0.45, cell(shapes([ring(r * 0.45)]), 0.04, thin)),
    lay(0.3, petals(12, r * 0.08, r * 0.41, 0.34, thin * 0.8)), lay(0.1, cell(star(r * 0.12, (p) => p), 0.5, thin * 0.8)),
  ];
  return { ground: body, under: cell(body, 0.3, line), inside: inside.join(''), at: (deg, q = 1) => { const [x, y] = go([0, 0], deg, r * q); return [x, y * k]; } };
}

/** A cord, w thick */
const cord = (from, to, w, line) => cell(shapes([ribbon(trace([from, to], 6), w)]), 0.34, line * 0.6);

/**
 * A balance, level: its pivot at c, each arm `half` long, the pans r wide and `drop` below the ends of the beam; `up`:
 * where what it hangs from begins, above the pivot; z: the size of its beam
 */
function balance({ c: [cx, cy], half, drop, r, k = 0.28, z = 1, up, line = 1, fine = true, tassels = true, tip = 2 }) {
  const thin = line * 0.72;
  const P = (x, y) => [cx + x * z, cy + y * z];
  const L = half / z;
  // the beam: a high middle, arms that grow thinner, and a bud at each end
  const h = (t) => 2.7 + 5.6 * (1 - t) ** 1.7 + 1.5 * Math.exp(-(((t - 0.8) / 0.07) ** 2));
  const edge = (q, v, from = 0, to = 1, n = 40) => steps(n, from, to).map((t) => P(q * t * L, -v * h(t)));
  const beam = shapes([[...edge(-1, 1, 1, 0), ...edge(1, 1).slice(1), ...edge(1, -1, 1, 0), ...edge(-1, -1).slice(1)]], { corner: 60 });
  const lines = flow([-1, 1].flatMap((v) => [-1, 1].map((q) => edge(q, v * 0.62, 0.1, 0.76))));
  const n = Math.round((L * 0.62) / 5.4);
  const teeth = [-1, 1].flatMap((q) => times(n, (i) => mix(0.12, 0.75, i / n)).map((t) => { const d = 0.63 / n; return straight([P(q * t * L, 0.62 * h(t)), P(q * (t + d / 2) * L, -0.62 * h(t + d / 2)), P(q * (t + d) * L, 0.62 * h(t + d))], true); }));
  const bud = [-1, 1].map((q) => shapes([[...trace([P(q * L, -2.7), P(q * (L + 5), -4.4), P(q * (L + 12), 0)], 1.2), ...trace([P(q * (L + 12), 0), P(q * (L + 5), 4.4), P(q * L, 2.7)], 1.2)]]));
  // the cheeks it hangs in, the tongue between them, and the ring above
  const cheek = (w, y0, y1) => shapes([[...trace([P(-w * 0.7, y0), P(-w, mix(y0, y1, 0.36)), P(-w * 0.72, mix(y0, y1, 0.74)), P(0, y1)], 1.2), ...trace([P(0, y1), P(w * 0.72, mix(y0, y1, 0.74)), P(w, mix(y0, y1, 0.36)), P(w * 0.7, y0)], 1.2)]], { corner: 40 });
  const tongue = straight([P(-1.7, -8), P(0, -32), P(1.7, -8)], true);
  const eye = (y, w) => shapes([steps(24, 0, 360).map((a) => P(...add(go([0, 0], a, w), [0, y])))]);
  const boss = [cell(eye(0, 7.4), 0.4, thin), cell(eye(0, 5.2), 0.04, thin * 0.8), cell(star(4.4, ([x, y]) => P(x, y)), 0.44, thin * 0.7)];
  const hung = tassel(54, 0.62 * z, 0.72);
  const pans = [-1, 1].map((q) => {
    const at = P(q * (L - 5), 0);
    const [ring1, ring2] = [add(at, [0, 7.6 * z]), add(at, [0, 13.4 * z])];
    const m = [at[0], at[1] + drop];
    const bowl = pan(r, k, line, { fine });
    const rim = [[204, 'back'], [336, 'back'], [82, 'front']].map(([a, kind]) => ({ kind, p: add(m, bowl.at(a, 0.965)), t: add(m, add(bowl.at(a, 1), [0, 1])) }));
    const put = (p) => `transform='translate(${p.map(f).join(' ')})'`;
    const [cords, ends] = [(kind) => rim.filter((o) => o.kind === kind).map((o) => cord(ring2, o.p, 2 * Math.max(0.7, z), line)).join(''), (kind) => (tassels ? rim.filter((o) => o.kind === kind).map((o) => group(put(o.t), hung.paint.flat(9).join(''))).join('') : '')];
    const links = [[ring1, 3.6], [ring2, 3]].map(([p, w]) => `<path fill-rule='evenodd' d='${shapes([steps(20, 0, 360).map((a) => { const o = go([0, 0], a, w * z); return [p[0] + o[0] * 0.72, p[1] + o[1] * 1.3]; })])}${shapes([steps(16, 0, 360).map((a) => { const o = go([0, 0], a, w * z * 0.5); return [p[0] + o[0] * 0.72, p[1] + o[1] * 1.3]; })])}' fill='#5c5c5c' stroke-width='${f(thin * 0.9)}'/>`).join('');
    return {
      ground: `<path ${put(m)} d='${bowl.ground}'/>${tassels ? rim.map((o) => `<path ${put(o.t)} d='${hung.ground}'/>`).join('') : ''}`,
      paint: [ends('back'), cords('back'), group(put(m), bowl.under, bowl.inside), cords('front'), ends('front'), links],
    };
  });
  const rope = [[cx, up], P(0, -47)];
  return {
    ground: `<path d='${beam}${bud.join('')}${cheek(8.4, 9, -42)}'/>${pans.map((q) => q.ground).join('')}`,
    paint: [
      cable(rope, 4.2 * z, { long: 4 * z, ground: 0.3, rule: thin * 0.9, thin: thin * 0.8 }), `<path fill-rule='evenodd' d='${eye(-45, 5)}${eye(-45, 2.7)}' fill='#5c5c5c' stroke-width='${f(thin)}'/>`,
      pans.map((q, i) => lift(['left', 'right'][i], q.paint)), lift('beam', cell(bud.join(''), 0.46, thin), cell(beam, 0.1, line), draw(lines, thin * 0.9), cell(teeth.join(''), 0.42, thin * 0.75)),
      cell(cheek(8.4, 9, -42), 0.28, thin), cell(cheek(4.6, -8.4, -34), 0.02, thin * 0.9), lift('tongue', cell(tongue, 0.62, thin * 0.7)), boss,
    ],
    // the beam tips to one side and the other, and the pans keep level
    moves: { beam: { sway: tip, at: [cx, cy], every: 8 }, tongue: { sway: tip, at: [cx, cy], every: 8 }, ...Object.fromEntries([-1, 1].map((q) => [q < 0 ? 'left' : 'right', { heave: [0, q * (half - 5 * z) * Math.sin((tip * Math.PI) / 180)], every: 8 }])) },
  };
}

const scene = (frame, q, veils, extra = []) => ({
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${q.ground}</svg>`,
  gold: picture(frame, [extra, q.paint], { veils }),
  moves: q.moves,
});

/** For a wide window: 0, 0 is where the site's header ends at the window's right edge. The box begins 137 lower and
 *  reaches to x = -176 on a window of 1440 */
export const wide = () => scene([-430, 0, 430, 380], balance({ c: [-214, 62], half: 134, drop: 226, r: 76, k: 0.3, up: -4 }), []);

/** On a tablet, whole, in the room above the box; the middle of it at 0 */
export const middle = () => scene([-140, 0, 280, 137], balance({ c: [0, 42], half: 92, drop: 62, r: 35, k: 0.24, z: 0.78, up: -4, line: 0.9, fine: false, tassels: false }), []);

/** For a phone: along the page's foot, standing: beside it a measure for grain and the weights of brass */
export const small = () => {
  const line = 0.8;
  const thin = line * 0.72;
  const put = (x, y = 0) => `transform='translate(${f(x)} ${f(y)})'`;
  const all = (q) => shapes([q.outline()]);
  const q = balance({ c: [-116, -30], half: 47, drop: 14, r: 16, k: 0.2, z: 0.37, up: -31, line, fine: false, tassels: false });
  const stand = [turned([[-30, 1.5], [-20, 1.5], [-9, 1.7]], 0.3), turned([[-9, 1.8], [-7.4, 3.6], [-5.6, 1.9]], 0.3), turned([[-5.6, 2], [-3.4, 5], [0, 12]], 0.2)];
  // the measure: a cylinder with a handle, heaped level
  const m = turned([[-37, 18], [-35, 17.3], [-27, 17.2], [-18, 17.2], [-9, 17.2], [-3, 17.4], [0, 18.6]], 0.2);
  const ringed = [-31, -18.5, -6].map((y) => plain(m.ring(y), 2.2, { gold: 0.44, rule: thin }));
  const measure = [cell(all(m), 0.1, line), plait(m.ring(-24.6), 7.6, { turned: true, long: 7, ground: 0.02, gold: 0.4, rule: thin, thin: thin * 0.9 }), hatched(m.ring(-12.4), 7, { turned: true, long: 7, lines: 2, ground: 0.02, rule: thin, thin: thin * 0.8 }), ringed, cell(shapes([m.ring(-37, 0, 360, 48)]), 0.4, line), cell(shapes([m.ring(-37, 0, 360, 48).map(([x, y]) => [x * 0.86, (y + 37) * 0.86 - 37])]), 0.16, thin)];
  const weight = (r, h) => { const w = turned([[-h, r * 0.62], [-h * 0.86, r * 0.96], [-h * 0.5, r * 1.06], [-h * 0.16, r * 0.96], [0, r * 0.7]], 0.24); return { ground: all(w), paint: [cell(all(w), 0.26, thin), draw(flow([w.ring(-h * 0.3), w.ring(-h * 0.7)]), thin * 0.8), cell(shapes([w.ring(-h, 0, 360, 30)]), 0.08, thin)] }; };
  const weights = [[weight(7.6, 14), -46], [weight(5.6, 10.4), -186], [weight(4, 7.4), -201], [weight(2.9, 5.2), -212]];
  const drawn = { ground: `${q.ground}<path ${put(-116)} d='${stand.map(all).join('')}'/><path ${put(-14)} d='${all(m)}'/>${weights.map(([w, x]) => `<path ${put(x, -0.6)} d='${w.ground}'/>`).join('')}`, paint: [group(put(-116), stand.map((o, i) => cell(all(o), [0.3, 0.44, 0.3][i], thin)).join('')), q.paint, group(put(-14), measure.flat(9).join('')), weights.map(([w, x]) => group(put(x, -0.6), w.paint.join('')))], moves: q.moves };
  return scene([-250, -48, 250, 50], drawn, [{ from: [-170, 0], to: [-230, 0], stops: [[0, 1], [1, 0.35]] }]);
};
