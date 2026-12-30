/**
 * What every drawing in this folder is made with. A line is a row of close points until it is written;
 * then it becomes the fewest smooth curves that keep to it. A picture is painted in white and grey from
 * the back to the front inside a mask: white is full gold, black is the bare ground, so what is painted
 * later hides what lies behind it. The file that comes out holds only transparency, and the page lays it
 * as a CSS mask over a gold made of its own colours (GOLDWORK in app/globals.css).
 */

/* ------------------------------------------------------------------ numbers and points */

export const RAD = Math.PI / 180;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
/** 0 below a, 1 above b, and a soft slope between them (b may lie below a) */
export const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** n + 1 numbers from one to another */
export const steps = (n, from = 0, to = 1) => Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n));
export const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

export const add = (a, d, k = 1) => [a[0] + d[0] * k, a[1] + d[1] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
export const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const unit = (d) => {
  const l = Math.hypot(...d) || 1;
  return [d[0] / l, d[1] / l];
};
/** The point `d` away from another, in degrees clockwise from the right */
export const go = ([x, y], deg, d) => [x + d * Math.cos(deg * RAD), y + d * Math.sin(deg * RAD)];
export const bezier = ([a, b, c, d], t) => [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]);

/** Chance that falls the same way on every run */
export const chance = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ------------------------------------------------------------------ lines */

/** A way made of its turning: from p, setting out towards `deg`; `bends`: [how far along, degrees it turns per 100] */
export function way(p, deg, bends, step = 2) {
  const turn = through(bends);
  const long = bends.at(-1)[0];
  const out = [p];
  for (let [s, a] = [0, deg]; s < long; s += step) { a += (turn(s) * step) / 100; out.push(go(out.at(-1), a, step)); }
  return out;
}

/** The smooth function through some [x, y] (a natural cubic spline) */
export function through(knots) {
  const n = knots.length - 1;
  const h = knots.slice(1).map((k, i) => k[0] - knots[i][0]);
  const [c, l, z, mu] = [new Array(n + 1).fill(0), [1], [0], [0]];
  for (let i = 1; i < n; i++) {
    const a = 3 * ((knots[i + 1][1] - knots[i][1]) / h[i] - (knots[i][1] - knots[i - 1][1]) / h[i - 1]);
    l[i] = 2 * (knots[i + 1][0] - knots[i - 1][0]) - h[i - 1] * mu[i - 1];
    mu[i] = h[i] / l[i];
    z[i] = (a - h[i - 1] * z[i - 1]) / l[i];
  }
  for (let i = n - 1; i > 0; i--) c[i] = z[i] - mu[i] * c[i + 1];
  return (x) => {
    let i = knots.findIndex((k) => k[0] > x) - 1;
    if (i < 0) i = x < knots[0][0] ? 0 : n - 1;
    const d = x - knots[i][0];
    const b = (knots[i + 1][1] - knots[i][1]) / h[i] - (h[i] * (c[i + 1] + 2 * c[i])) / 3;
    return knots[i][1] + d * (b + d * (c[i] + (d * (c[i + 1] - c[i])) / (3 * h[i])));
  };
}
/** A smooth line through some points, itself a row of points about `step` apart */
export function trace(knots, step = 3) {
  if (knots.length < 3) {
    const n = Math.max(1, Math.ceil(dist(...knots) / step));
    return steps(n).map((t) => between(knots[0], knots[1], t));
  }
  const way = [0];
  for (let i = 1; i < knots.length; i++) way.push(way[i - 1] + dist(knots[i], knots[i - 1]) ** 0.5); // centripetal: no overshoot at uneven knots
  const [x, y] = [0, 1].map((k) => through(way.map((w, i) => [w, knots[i][k]])));
  const long = knots.slice(1).reduce((s, p, i) => s + dist(p, knots[i]), 0);
  return steps(Math.max(4, Math.ceil(long / step)), 0, way.at(-1)).map((w) => [x(w), y(w)]);
}
/** Several smooth lines that follow each other, with a corner where they meet */
export const traced = (runs, step = 2) => runs.flatMap((r) => trace(r, step));
/** Each point of a line with the way it runs there, and how far along it lies: s from 0 to 1, of `total` */
export function run(points) {
  const way = [0];
  for (let i = 1; i < points.length; i++) way.push(way[i - 1] + dist(points[i], points[i - 1]));
  const total = way.at(-1);
  return points.map((p, i) => ({ p, d: unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])), s: way[i] / total, total }));
}
/** What finds the point at s, 0 to 1, along a line and `off` to its left; past its ends the line runs straight on */
export function ruler(points) {
  const r = run(points);
  const total = r[0].total;
  const at = (s, off = 0) => {
    let i = r.findIndex((q) => q.s >= s);
    if (i < 1) i = s <= 0 ? 1 : r.length - 1;
    const [a, b] = [r[i - 1], r[i]];
    const t = (s - a.s) / (b.s - a.s || 1);
    const d = unit(between(a.d, b.d, clamp(t)));
    return { p: add(between(a.p, b.p, t), [d[1], -d[0]], off), d, deg: Math.atan2(d[1], d[0]) / RAD };
  };
  return { total, at, put: (way, off = 0) => at(way / total, off).p };
}
/** The part of a line between two places, 0 to 1 */
export const part = (points, from, to) => {
  const { at } = ruler(points);
  return [at(from).p, ...run(points).filter((q) => q.s > from && q.s < to).map((q) => q.p), at(to).p];
};
/** The line beside a line, `off`, or off(s), to its left; round a corner it keeps its distance on both sides */
export const beside = (points, off) => {
  const r = run(points);
  return r.map(({ p, s }, i) => {
    const [a, b] = [i ? unit(sub(p, points[i - 1])) : null, i < points.length - 1 ? unit(sub(points[i + 1], p)) : null];
    const d = unit(a && b ? add(a, b) : (a ?? b));
    const k = a && b ? 1 / Math.max(0.5, dot(d, a)) : 1;
    return add(p, [d[1], -d[0]], (typeof off === 'number' ? off : off(s)) * k);
  });
};
/** A line `width`, or width(s), broad, as one closed shape */
export const ribbon = (points, width) => {
  const half = (s) => (typeof width === 'number' ? width : width(s)) / 2;
  return [...beside(points, half), ...beside(points, (s) => -half(s)).reverse()];
};
export const arc = (c, r, from, to, step = 3) => steps(Math.max(2, Math.ceil((Math.abs(to - from) * RAD * r) / step)), from, to).map((a) => go(c, a, r));

/** The fewest cubic curves that stay within `near` of every point (P. J. Schneider, 1990) */
function fit(pts, t1, t2, near) {
  const [first, last] = [pts[0], pts.at(-1)];
  const whole = dist(last, first);
  if (pts.length === 2) return [[...add(first, t1, whole / 3), ...add(last, t2, whole / 3), ...last]];
  const way = [0];
  for (let i = 1; i < pts.length; i++) way.push(way[i - 1] + dist(pts[i], pts[i - 1]));
  let u = way.map((w) => w / way.at(-1));
  let worst = Math.floor(pts.length / 2);
  for (let turn = 0; turn < 6; turn++) {
    let [c00, c01, c11, x0, x1] = [0, 0, 0, 0, 0];
    u.forEach((t, i) => {
      const [b0, b1, b2, b3] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const [a1, a2] = [[t1[0] * b1, t1[1] * b1], [t2[0] * b2, t2[1] * b2]];
      const rest = [0, 1].map((k) => pts[i][k] - first[k] * (b0 + b1) - last[k] * (b2 + b3));
      c00 += dot(a1, a1);
      c01 += dot(a1, a2);
      c11 += dot(a2, a2);
      x0 += dot(a1, rest);
      x1 += dot(a2, rest);
    });
    const det = c00 * c11 - c01 * c01;
    let [h1, h2] = [(x0 * c11 - x1 * c01) / det, (c00 * x1 - c01 * x0) / det];
    if (!(h1 > whole * 0.01 && h2 > whole * 0.01 && h1 < whole * 4 && h2 < whole * 4)) h1 = h2 = whole / 3;
    const b = [first, add(first, t1, h1), add(last, t2, h2), last];
    let most = 0;
    u.forEach((t, i) => {
      const off = dist(bezier(b, t), pts[i]);
      if (off > most && i > 0 && i < pts.length - 1) [most, worst] = [off, i];
    });
    if (most < near) return [[...b[1], ...b[2], ...b[3]]];
    if (most > near * 8) break;
    u = u.map((t, i) => {
      const d = sub(bezier(b, t), pts[i]);
      const s1 = [0, 1].map((k) => 3 * ((1 - t) ** 2 * (b[1][k] - b[0][k]) + 2 * t * (1 - t) * (b[2][k] - b[1][k]) + t * t * (b[3][k] - b[2][k])));
      const s2 = [0, 1].map((k) => 6 * ((1 - t) * (b[2][k] - 2 * b[1][k] + b[0][k]) + t * (b[3][k] - 2 * b[2][k] + b[1][k])));
      const den = dot(s1, s1) + dot(d, s2);
      return Math.abs(den) < 1e-9 ? t : clamp(t - dot(d, s1) / den);
    });
  }
  const t = unit(sub(pts[worst - 1], pts[worst + 1]));
  return [...fit(pts.slice(0, worst + 1), t1, t, near), ...fit(pts.slice(worst), [-t[0], -t[1]], t2, near)];
}

/* ------------------------------------------------------------------ writing */

export const f = (n) => {
  const r = Math.round(n * 10) / 10;
  return Object.is(r, -0) ? '0' : String(r);
};
const short = (v) => f(v).replace(/^(-?)0\./, '$1.');
const tight = (d) => d.replace(/ -/g, '-');
/** Straight lines through some points */
export const straight = (points, close = false) => tight(`M${points.map(([x, y]) => `${short(x)} ${short(y)}`).join('L')}${close ? 'z' : ''}`);
/** Lines of points as smooth curves in one path; a line keeps a corner where it turns by more than `corner` degrees */
export function flow(lines, { near = 0.16, corner = 35, close = false } = {}) {
  let [px, py] = [0, 0];
  const tenth = (v) => Math.round(v * 10) / 10;
  const to = (x, y) => `${short(x - px)} ${short(y - py)}`;
  return tight(
    lines
      .map((line) => {
        const pts = line.filter((p, i) => !i || dist(p, line[i - 1]) > 0.02);
        if (pts.length < 2) return '';
        const start = pts[0].map(tenth);
        let d = `M${start.map(short).join(' ')}`;
        [px, py] = start;
        const write = (from, end) => {
          const piece = pts.slice(from, end + 1);
          for (const [x1, y1, x2, y2, x, y] of fit(piece, unit(sub(piece[1], piece[0])), unit(sub(piece.at(-2), piece.at(-1))), near)) {
            d += `c${to(x1, y1)} ${to(x2, y2)} ${to(tenth(x), tenth(y))}`;
            [px, py] = [tenth(x), tenth(y)];
          }
        };
        let from = 0;
        for (let i = 1; i < pts.length; i++) {
          const end = i === pts.length - 1;
          if (!end && Math.acos(clamp(dot(unit(sub(pts[i], pts[i - 1])), unit(sub(pts[i + 1], pts[i]))), -1)) / RAD < corner) continue;
          write(from, i);
          from = i;
        }
        return d + (close ? 'z' : '');
      })
      .join(''),
  );
}
/** A slender leaf from one point to another, of two curves drawn out to `a` and `b`: for where there are hundreds */
export const blade = (from, a, to, b) => tight(`M${from.map((v) => short(v)).join(' ')}q${[sub(a, from), sub(to, from)].flat().map(short).join(' ')} ${[sub(b, to), sub(from, to)].flat().map(short).join(' ')}z`);
/** Closed shapes, each one a row of points */
export const shapes = (list, options) => flow(list, { ...options, close: true });

/* ------------------------------------------------------------------ painting */

/** Everything lies in one mask, so a grey is a wash of gold: 0 bare ground, 1 full gold */
export const grey = (v) => `#${Math.round(clamp(v) * 255).toString(16).padStart(2, '0').repeat(3)}`;
/** Fill a path; what is behind it goes */
export const fill = (d, v = 1) => (d ? `<path d='${d}' fill='${grey(v)}' stroke='none'/>` : '');
/** Gold laid over what is there already */
export const wash = (d, a) => (d ? `<path d='${d}' fill='#fff' fill-opacity='${+a.toFixed(3)}' stroke='none'/>` : '');
export const draw = (d, w = 1.3, v = 1) => (d ? `<path d='${d}' stroke-width='${+w.toFixed(2)}'${v === 1 ? '' : ` stroke='${grey(v)}'`}/>` : '');
/** Both at once: a shape filled, v, and its outline, w wide */
export const cell = (d, v, w = 1.2) => (d ? `<path d='${d}' fill='${grey(v)}' stroke-width='${+w.toFixed(2)}'/>` : '');
/** Dots, { p, r } or [x, y, r]: strokes of no length, one path for each size */
export function dots(list, v = 1, step = 0.1) {
  const sizes = new Map();
  for (const d of list) {
    const [p, r] = Array.isArray(d) ? [d, d[2]] : [d.p, d.r];
    const k = Math.max(step, Math.round(r / step) * step);
    sizes.set(k, `${sizes.get(k) || ''}M${short(p[0])} ${short(p[1])}h0`);
  }
  return [...sizes].map(([r, d]) => `<path d='${tight(d)}' stroke-width='${f(r * 2)}'${v === 1 ? '' : ` stroke='${grey(v)}'`}/>`).join('');
}
export const group = (attributes, ...parts) => `<g ${attributes}>${parts.join('')}</g>`;
/** What moves in a picture, under a name (moving.mjs says how); the still picture is the same with it and without */
export const lift = (name, ...parts) => `\u0001${name}\u0002${parts.flat(9).join('')}\u0003`;
/** Things (`{ ground, paint }`) that move together, under a name, and how */
export const moving = (name, move, ...things) => things.flat(9).map((q) => ({ ...q, name, move }));
/** What a list of things is painted with, and how those of them move that do (`moves`: of parts marked in their paint) */
export const painted = (things) => things.map((q) => (q.move ? lift(q.name, q.paint) : [q.paint].flat(9).join('')));
export const moved = (things) => Object.assign({}, ...things.map((q) => ({ ...(q.move && { [q.name]: q.move }), ...q.moves })));
/** What is there only when it moves */
export const extra = (name, ...parts) => `\u0005${name}\u0002${parts.flat(9).join('')}\u0006`;

/** A gradient of black laid over what is painted so far, so that it thins out: from one point to another, with
 *  how much is left at each place between them. `over`: the box it covers. */
export const veil = (id, [x, y, w, h], from, to, stops) =>
  `<linearGradient id='${id}' gradientUnits='userSpaceOnUse' x1='${f(from[0])}' y1='${f(from[1])}' x2='${f(to[0])}' y2='${f(to[1])}'>${stops.map(([o, left]) => `<stop offset='${+o.toFixed(3)}' stop-opacity='${+(1 - left).toFixed(3)}'/>`).join('')}</linearGradient>\u0004<path d='M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z' fill='url(#${id})' stroke='none'/>`;

/** A picture as the file the page uses. `veils`: gradients that thin it out at the end, each
 *  { from: [x, y], to: [x, y], stops: [[place, how much is left], …] }, or with `c` and `r`, a round one */
export function picture([x, y, w, h], parts, { defs = '', veils = [] } = {}) {
  const stops = (list) => list.map(([o, left]) => `<stop offset='${+o.toFixed(3)}' stop-opacity='${+(1 - left).toFixed(3)}'/>`).join('');
  const gradients = veils
    .map((v, i) =>
      v.c
        ? `<radialGradient id='v${i}' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='1' gradientTransform='translate(${f(v.c[0])} ${f(v.c[1])})rotate(${f(v.turn ?? 0)})scale(${f([v.r].flat()[0])} ${f([v.r].flat().at(-1))})'>${stops(v.stops)}</radialGradient>`
        : `<linearGradient id='v${i}' gradientUnits='userSpaceOnUse' x1='${f(v.from[0])}' y1='${f(v.from[1])}' x2='${f(v.to[0])}' y2='${f(v.to[1])}'>${stops(v.stops)}</linearGradient>`,
    )
    .join('');
  const whole = `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${[x, y, w, h].map(f).join(' ')}' width='${f(w)}' height='${f(h)}'><defs>${gradients}${defs}` +
    `<mask id='m' maskUnits='userSpaceOnUse' x='${f(x)}' y='${f(y)}' width='${f(w)}' height='${f(h)}'><g fill='none' stroke='#fff' stroke-linecap='round' stroke-linejoin='round'>${parts.flat(9).join('')}` +
    `${veils.map((_, i) => `\u0004<path d='${whole}' fill='url(#v${i})' stroke='none'/>`).join('')}</g></mask></defs><path d='${whole}' mask='url(#m)'/></svg>`
  );
}
