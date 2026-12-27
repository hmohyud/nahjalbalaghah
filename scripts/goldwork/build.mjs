/** What the buildings share: boxes, pointed arches, columns and merlons. Up is negative, and a building stands on y = 0 */
import { RAD, arc, between, cell, f, mix, shapes, straight, times, trace } from './tools.mjs';

export const mirror = (points) => points.map(([x, y]) => [-x, y]);
export const box = (x0, y0, x1, y1) => straight([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true);

/** The line of a pointed arch, `d` outside its edge, from its left foot over the point to the right one.
 *  half: of the opening; lean: how far each side's centre lies past the middle; spring: where it begins to curve */
export const archHalf = ({ half, lean, spring }, d) => {
  const r = half + lean + d;
  return arc([lean, -spring], r, 180, 180 + Math.acos(lean / r) / RAD, 2);
};
export const archLine = (A, d) => {
  const left = archHalf(A, d);
  return [[-A.half - d, 0], ...left, ...mirror(left.slice(0, -1).reverse()), [A.half + d, 0]];
};
export const apex = ({ half, lean, spring }, d) => spring + Math.sqrt((half + lean + d) ** 2 - lean ** 2);

/** One stepped merlon, as along the walls of Sāmarrā: w wide, its foot in the middle at x, y */
export const merlon = (x, y, w, h) => straight([[-0.5, 0], [-0.5, 0.34], [-0.34, 0.34], [-0.34, 0.68], [-0.17, 0.68], [-0.17, 1], [0.17, 1], [0.17, 0.68], [0.34, 0.68], [0.34, 0.34], [0.5, 0.34], [0.5, 0]].map(([a, b]) => [x + a * w, y - b * h]));

/** A row of pointed arches on slender columns, standing at `xs`; `A`: the arch, `w`: how broad its ring of stones is */
export function arcade(xs, A, w, { line = 0.9, shaft = 7 } = {}) {
  const moved = (points, x) => points.map(([a, b]) => [a + x, b]);
  const ring = xs.slice(1).map((x, i) => {
    const c = (x + xs[i]) / 2;
    const [inner, outer] = [archHalf(A, 0), archHalf(A, w)];
    const n = 9;
    const stones = [-1, 1].flatMap((q) => times(n, (k) => {
      const [a, b] = [k / n, (k + 1) / n];
      const at = (l, t) => { const j = t * (l.length - 1); const o = Math.min(l.length - 2, Math.floor(j)); return between(l[o], l[o + 1], j - o); };
      return { d: straight(moved([at(inner, a), at(outer, a), at(outer, b), at(inner, b)].map(([u, v]) => [-q * u, v]), c), true), dark: k % 2 === 0 };
    }));
    return cell(stones.filter((o) => o.dark).map((o) => o.d).join(''), 0.3, line * 0.7) + cell(stones.filter((o) => !o.dark).map((o) => o.d).join(''), 0.04, line * 0.7);
  });
  const h = A.spring;
  const column = (x) => {
    const bell = [...trace([[-shaft / 2, -h + 15], [-shaft * 0.62, -h + 9], [-shaft * 1.15, -h + 3.4]], 1.5), [shaft * 1.15, -h + 3.4], ...trace([[shaft * 0.62, -h + 9], [shaft / 2, -h + 15]], 1.5)];
    return cell(box(x - shaft / 2, -h + 15, x + shaft / 2, -7), 0.1, line) + cell(shapes([moved(bell, x)]), 0.3, line) + cell(box(x - shaft * 1.35, -h, x + shaft * 1.35, -h + 3.4) + box(x - shaft * 0.8, -h + 15, x + shaft * 0.8, -h + 17.6) + box(x - shaft * 0.85, -10, x + shaft * 0.85, -6) + box(x - shaft * 1.3, -6, x + shaft * 1.3, 0), 0.12, line * 0.9);
  };
  return ring.join('') + xs.map(column).join('');
}
/** The knob of a post: a bud drawn up to a point, w broad and h high, its foot at x, y */
export const finial = ([x, y], w, h, line = 0.9) => {
  const side = (q) => trace([[x + q * w * 0.28, y], [x + q * w * 0.5, y - h * 0.3], [x + q * w * 0.3, y - h * 0.62], [x, y - h]], 1.5);
  return cell(shapes([[...side(-1), ...side(1).reverse()]]), 0.4, line);
};
/** A rough flat stone from l to r, lying at the height b and up to t; no side of it is quite straight, by the chance
 *  of `any`. `put`: from there to its place in the picture */
export const rock = (l, r, b, t, any, put) => {
  const j = (v, k) => v + (any() - 0.5) * k * (t - b);
  const edge = [[j(l, 0.4), b], [l - 0.12 * (t - b), mix(b, t, 0.45 + 0.2 * any())], [j(l + 0.3 * (t - b), 0.5), t], [j(mix(l, r, 0.55), 1), t + 0.08 * (t - b)], [j(r - 0.35 * (t - b), 0.5), t - 0.06 * (t - b)], [r + 0.1 * (t - b), mix(b, t, 0.4 + 0.2 * any())], [j(r, 0.4), b]];
  return shapes([edge.map(put)], { corner: 12 });
};
/** What is painted round 0, 0 as seen from above, laid flat on the ground: `k`, how much of its round is seen. The lines
 *  keep their breadth */
export const flatten = (paint, k) =>
  paint.replace(/ d='([^']+)'/g, (_, d) => {
    let i = 0;
    // a space before every number: one that comes to nothing loses the minus that kept it apart from the last
    return ` d='${d.replace(/ ?-?\d*\.?\d+/g, (n) => ((i += 1) % 2 ? ` ${n.trim()}` : ` ${f(n * k)}`)).replace(/ -/g, '-').replace(/([a-zA-Z]) /g, '$1')}'`;
  });
