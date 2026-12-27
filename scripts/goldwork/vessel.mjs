/** Round things: the vessels, turned on a wheel or blown on a pipe, and the tower of the beacon */
import { mix, shapes, steps, through, times, trace, RAD } from './tools.mjs';

/** One turned part of a vessel: `knots`, [y, radius] from the top to the bottom; k, or k(y): how much of its round is
 *  seen, from above, or below 0 from underneath */
export function turned(knots, k) {
  const r = through(knots);
  const [top, foot] = [knots[0][0], knots.at(-1)[0]];
  const bow = typeof k === 'number' ? () => k : k;
  /** The place `deg` round from the front, at the height y */
  const at = (deg, y) => [r(y) * Math.sin(deg * RAD), y + r(y) * bow(y) * Math.cos(deg * RAD)];
  const ring = (y, from = -90, to = 90, n = 40) => steps(n, from, to).map((a) => at(a, y));
  const side = (q, y0 = top, y1 = foot, n = 40) => steps(n, y0, y1).map((y) => [q * r(y), y]);
  const outline = (y0 = top, y1 = foot) => [...side(-1, y0, y1), ...ring(y1), ...side(1, y1, y0), ...(bow(y0) < 0 ? ring(y0, 90, -90) : ring(y0, 90, 270))];
  /** Lays a flat drawing round it: `deg`, y in the middle; one unit across is `size` pixels at the front */
  const lay = (deg, y, size, turn = 0) => {
    const [c, s] = [Math.cos(turn * RAD) * size, Math.sin(turn * RAD) * size];
    const around = r(y);
    return ([u, v]) => { const [a, b] = [u * c - v * s, u * s + v * c]; return at(deg + a / around / RAD, y + b); };
  };
  /** n petals side by side round it, from the height y0 to their points at y1, each one a path */
  const tongues = (n, y0, y1) =>
    times(n, (i) => -90 + (180 * (i + 0.5)) / n).map((a) => {
      const half = 90 / n;
      const edge = (q) => trace([at(a + q * half, y0), at(a + q * half, mix(y0, y1, 0.42)), at(a + q * half * 0.66, mix(y0, y1, 0.78)), at(a, y1)], 2);
      return shapes([[...edge(-1), ...edge(1).reverse()]]);
    });
  return { r, at, ring, side, outline, lay, tongues, top, foot };
}
