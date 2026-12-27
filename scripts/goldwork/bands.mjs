/**
 * The bands that run round the circles and frames of the same Qurʾān, and round gates and lamps of its world:
 * plain gold ruled on both sides, the interlace of two strands, palm fronds, a twisted rope and hatched
 * triangles (ff. 8v–9r). Each follows any line, `w` broad, and hides what is behind it.
 */
import { beside, between, cell, clamp, draw, f, fill, flow, go, ribbon, ruler, shapes, steps, straight, times, trace } from './tools.mjs';

/** Plain gold between two ruled lines */
export const plain = (line, w, { gold = 0.34, rule = 1.2 } = {}) => fill(shapes([ribbon(line, w)]), gold) + draw(flow([beside(line, w / 2), beside(line, -w / 2)]), rule);
/** Bare ground between two ruled lines, for what goes into it */
const bed = (line, w, ground, rule) => fill(shapes([ribbon(line, w)]), ground) + draw(flow([beside(line, w / 2), beside(line, -w / 2)]), rule);

/** Where the units of a pattern fall: so many whole ones, as near to `long` as the line allows. `turned`: the
 *  line runs round the front of a vessel, so they crowd together towards its sides */
const units = (line, long, turned = false) => {
  const { total, at } = ruler(line);
  const n = Math.max(1, Math.round((turned ? Math.PI / 2 : 1) * (total / long)));
  const place = turned ? (s) => (1 + Math.sin((s - 0.5) * Math.PI)) / 2 : (s) => s;
  return { n, long: total / n, put: (way, off) => at(place(way / total), off).p };
};

/**
 * Two strands bent into points, which go over and under one another by turns. A strand is cut where it goes
 * under, along the edge of the one above it, so every piece is one closed shape. `strand`: how broad they are.
 */
export function plait(line, w, { long = w * 0.95, strand = w * 0.2, gold = 0.4, ground = 0, rule = 0.9, thin = 0.8, turned } = {}) {
  const { n, long: l, put } = units(line, long, turned);
  // a: how far the middle of a strand swings out, c: half a strand, measured straight across the band
  let [a, c] = [w * 0.3, strand / 2];
  for (let i = 0; i < 8; i++) { c = (strand / 2) * Math.hypot(1, (2 * a) / l); a = w * 0.43 - c; }
  const cut = c / (2 * a);
  // along a curve its edges are bent too
  const bent = (p) => (line.length < 3 ? p : p.flatMap((q, i) => { const to = p[(i + 1) % p.length]; return steps(3).slice(0, -1).map((t) => between(q, to, t)); }));
  const pieces = [0, 1].flatMap((j) =>
    times(n + 1, (i) => i - 1).filter((k) => (k + j) % 2 !== 0).map((k) => {
      // from where it goes under, at k, over the next crossing to where it goes under again; the ends of the band cut it short
      const q = (((k % 2) + 2) % 2 === j ? -1 : 1);
      const [first, last] = [k >= 0, k + 2 <= n];
      return bent([
        ...(first ? [[k, q * c], [k + 0.5, q * (a + c)]] : [[0, q * c]]),
        ...(last ? [[k + 1.5, -q * (a - c)], [k + 2 - cut, 0], [k + 2, -q * c], [k + 1.5, -q * (a + c)]] : [[n, q * c], [n, -q * c]]),
        ...(first ? [[k + 0.5, q * (a - c)], [k + cut, 0]] : [[0, -q * c]]),
      ]).map(([s, y]) => put(s * l, y));
    }),
  );
  return bed(line, w, ground, rule) + cell(pieces.map((p) => straight(p, true)).join(''), gold, thin);
}

/**
 * Palm fronds, which grow along the lines from their beginning to their end, where the last leaves reach a little
 * past it: slender leaves in pairs from one rib, each over the foot of the next. `bedded`: the line of the band
 * they lie in, if that is not their own.
 */
export function fronds(lines, w, { bedded = lines[0], long = w * 0.54, reach = 1.85, ground = 0, gold = 0.4, rule = 0.9, thin = 0.8 } = {}) {
  const h = w * 0.43;
  const leaves = lines.flatMap((line) => {
    const { n, long: l, put } = units(line, long);
    // from the last pair back to the first, so that a leaf lies over the foot of the next
    return times(n, (i) => n - 1 - i).flatMap((i) => [1, -1].map((q) => {
      const [a, ...way] = [[0, 0], [0.12, 0.52], [0.5, 0.92], [1, 1], [0.72, 0.52], [0.4, 0.16], [0.26, 0]].map(([x, y]) => put((i + x * reach) * l, q * y * h).map(f).join(' '));
      return `M${a}C${way.slice(0, 3).join(' ')}C${way.slice(3).join(' ')}z`;
    }));
  });
  return bed(bedded, w, ground, rule) + cell(leaves.join(''), gold, thin);
}

/** A rope, twisted */
export function cable(line, w, { long = w * 0.6, ground = 0.22, rule = 0.9, thin = 0.8, turned } = {}) {
  const h = w * 0.46;
  const { n, long: l, put } = units(line, long, turned);
  const turns = times(n + 1, (i) => trace([[-0.9, -1], [-0.5, -0.78], [0.5, 0.78], [0.9, 1]].map(([x, y]) => put(clamp((i + x) * l, 0, n * l), y * h)), 1.2));
  return bed(line, w, ground, rule) + draw(flow(turns), thin);
}

/** The eight-pointed star that marks the parts of a Qurʾān: one square turned on another. `put` lays it in its place */
export const star = (r, put) => straight(times(16, (i) => put(go([0, 0], i * 22.5, i % 2 ? r * 0.765 : r))), true);

/** Triangles that point up and down by turns, each hatched along one of its sides */
export function hatched(line, w, { long = w * 1.25, ground = 0, rule = 0.9, thin = 0.7, lines = 5, turned } = {}) {
  const h = w * 0.42;
  const { n, long: l, put } = units(line, long, turned);
  const strokes = times(n, (i) => {
    const s = i * l;
    // the one that stands on the lower edge, and the one that hangs from the upper edge between it and the next
    const up = times(lines, (k) => { const t = (k + 0.5) / lines; return straight([put(s + l * t * 0.5, -h + 2 * h * t), put(s + l * t, -h)]); });
    const down = times(lines, (k) => { const t = (k + 0.5) / lines; return straight([put(s + l * (0.5 + 0.5 * t), h - 2 * h * t), put(s + l * (0.5 + t), h)]); });
    return i === n - 1 ? up.join('') : up.join('') + down.join('');
  }).join('');
  const zigzag = straight(times(2 * n + 1, (i) => put((i * l) / 2, i % 2 ? h : -h)));
  return bed(line, w, ground, rule) + draw(strokes, thin) + draw(zigzag, thin * 1.3);
}
