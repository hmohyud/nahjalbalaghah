/**
 * Bands that go over and under one another by turns, as in the interlace of the same Qurʾān. A strand is the
 * line a band runs along: { points, closed }.
 */
import { between, cross, dist, sub } from './tools.mjs';

/** Every place p where strands cross: which two (a, b), and how far along each (ta, tb), in points */
function crossings(strands) {
  const found = [];
  const all = strands.map(({ points, closed }) => points.map((p, i) => [p, points[(i + 1) % points.length]]).slice(0, closed ? undefined : -1));
  const apart = (p, q, r, s, i) => Math.max(r[i], s[i]) < Math.min(p[i], q[i]) || Math.min(r[i], s[i]) > Math.max(p[i], q[i]);
  for (let a = 0; a < all.length; a++)
    for (let b = a; b < all.length; b++)
      all[a].forEach(([p, q], i) => {
        for (let j = a === b ? i + 2 : 0; j < all[b].length; j++) {
          if (a === b && strands[a].closed && !i && j === all[b].length - 1) continue; // the last step of a ring joins its first
          const [r, s] = all[b][j];
          if (apart(p, q, r, s, 0) || apart(p, q, r, s, 1)) continue;
          const [d1, d2] = [sub(q, p), sub(s, r)];
          const den = cross(d1, d2);
          if (Math.abs(den) < 1e-12) continue;
          const [t, u] = [cross(sub(r, p), d2) / den, cross(sub(r, p), d1) / den];
          if (t >= 0 && t < 1 && u >= 0 && u < 1) found.push({ p: between(p, q, t), a, ta: i + t, b, tb: j + u });
        }
      });
  return found;
}

/** Who lies on top at each crossing, so that every strand goes over, under, over, under: [{ p, on, t, under }] */
export function weave(strands, first = true) {
  const found = crossings(strands);
  const visits = strands.map((_, k) => found.flatMap((x, i) => [x.a === k && { i, t: x.ta, first: true }, x.b === k && { i, t: x.tb, first: false }].filter(Boolean)).sort((m, n) => m.t - n.t));
  const firstOnTop = [];
  const over = ({ i, first: f }) => (firstOnTop[i] === undefined ? undefined : firstOnTop[i] === f);
  const done = new Set();
  const follow = (k) => {
    if (done.has(k)) return;
    done.add(k);
    const start = Math.max(0, visits[k].findIndex((v) => over(v) !== undefined));
    const way = [...visits[k].slice(start), ...visits[k].slice(0, start)];
    const begin = way.length ? over(way[0]) ?? first : first;
    way.forEach((v, m) => {
      const want = m % 2 ? !begin : begin;
      // where two strands cannot take turns, the first decision stands
      if (over(v) === undefined) firstOnTop[v.i] = want === v.first;
    });
    for (const { i } of way) [found[i].a, found[i].b].forEach(follow);
  };
  strands.forEach((_, k) => follow(k));
  return found.map(({ p, a, ta, b, tb }, i) => (firstOnTop[i] ? { p, on: a, t: ta, under: b } : { p, on: b, t: tb, under: a }));
}

/** The piece of a strand that reaches `near` to both sides of a place t along it */
export function piece({ points, closed }, t, near) {
  const n = points.length;
  const at = (i) => points[((i % n) + n) % n];
  const walk = (from, step) => {
    const out = [];
    let last = between(at(Math.floor(t)), at(Math.floor(t) + 1), t - Math.floor(t));
    for (let i = from, left = near; left > 0 && out.length < n && (closed || (i >= 0 && i < n)); i += step) {
      const p = at(i);
      const l = dist(p, last);
      out.push(l > left ? between(last, p, left / l) : p);
      left -= l;
      last = p;
    }
    return out;
  };
  const middle = between(at(Math.floor(t)), at(Math.floor(t) + 1), t - Math.floor(t));
  return [...walk(Math.floor(t), -1).reverse(), middle, ...walk(Math.floor(t) + 1, 1)].filter((p, i, all) => !i || dist(p, all[i - 1]) > 0.05);
}

/** All the strands drawn by `band(points)`, then again, short, wherever one lies on top of another */
export const woven = (strands, band, near, first) => strands.map((s) => band(s.closed ? [...s.points, s.points[0]] : s.points)).join('') + weave(strands, first).map((x) => band(piece(strands[x.on], x.t, near), true)).join('');
