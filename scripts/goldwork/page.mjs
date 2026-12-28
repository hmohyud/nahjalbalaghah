/**
 * What the drawings of single texts share: the best known of the orations, letters and sayings have one of their own in
 * the place of the incense burner (censer.mjs), in frames of the same size (.goldwork--text in app/globals.css).
 *
 * WIDE: 0, 0 is where the page begins at the window's right edge. The text is a panel that covers what lies to the left of
 * -240 below 264 (on a window of 1440); above it there is room as far as -640, over a line at 165.
 * MIDDLE: 0, 0 is the end of that line, which the drawing stands on, whole. The buttons end at -380.
 * SMALL: 0, 0 is at a phone's right edge, 46 below the header. The way back ends at -245, and the buttons begin at 64.
 */
import { f, group, picture } from './tools.mjs';

export const WIDE = [-640, -48, 640, 652];
export const MIDDLE = [-460, -216, 460, 222];
export const SMALL = [-300, -46, 300, 108];

/** `things`: { ground, paint, at }, from the back to the front, each in its own place or moved to `at`. `above`: nothing is
 *  drawn below this height, for what comes up from behind the horizon */
export const onPage = (frame, things, veils = [], { above } = {}) => {
  const list = things.flat(9).filter(Boolean);
  const move = (at) => (at ? `transform='translate(${f(at[0])} ${f(at[1])})'` : '');
  const sky = above === undefined ? '' : `<clipPath id='sky'><path d='M${frame[0]} ${frame[1]}h${frame[2]}V${f(above)}h${-frame[2]}z'/></clipPath>`;
  const seen = (inner) => (sky ? sky + group(`clip-path='url(#sky)'`, inner) : inner);
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${seen(list.filter((q) => q.ground).map((q) => `<path ${move(q.at)} d='${[q.ground].flat(9).join('')}'/>`).join(''))}</svg>`,
    gold: picture(frame, [seen(list.map((q) => (q.at ? group(move(q.at), [q.paint].flat(9).join('')) : [q.paint].flat(9).join(''))).join(''))], { veils }),
  };
};
/** From the right to the left a drawing gets lighter: full as far as x0, `left` of it at x1 */
export const thinning = (x0, x1, left = 0.35) => ({ from: [x0, 0], to: [x1, 0], stops: [[0, 1], [1, left]] });
