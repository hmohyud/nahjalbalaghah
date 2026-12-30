/**
 * The drawings that move. A drawing marks what moves in it with `lift` (tools.mjs) and says how in `moves`; here its picture
 * is taken apart into layers that lie over one another, each a mask of its own, so that a browser only has to shift them and
 * never draws them again. app/components/goldwork.tsx lays them over the still drawing, which they match line for line until
 * they set out from there.
 *
 * `moves`, by the name of the part; lengths and places are the drawing's own, times in seconds, `at` is what it turns about:
 *   sway, lean, heave   from one side to the other and back: by so many degrees, so many degrees aslant, or by [x, y]
 *   turn                round and round: 1 clockwise, -1 the other way
 *   drift               from its place by [x, y] and back
 *   breathe             fainter, down to so much, and back; with `grow`, also larger or smaller by that factor
 *   flicker             like a flame, by so much
 *   fall                drops: from its place by [x, y], and gone; then another
 *   stream              a shower: on and on by [x, y]
 *   spread              rings on water: outwards from `at`, on and on, by so much of their size
 *   flow                over still lines: lights that run along them by [x, y] (the part says where)
 *   round               the same, but the lights go round `at`; `flat`: how high the round is beside its width
 * every: how long one round takes; late: how long it waits before the first; pulse: how long a breath takes beside a sway;
 * in: the part it is fixed to, and moves with
 */
import { RAD, f } from './tools.mjs';

const [LIFT, NAME, DOWN, VEIL, EXTRA, GONE] = ['\u0001', '\u0002', '\u0003', '\u0004', '\u0005', '\u0006'];

/** The still picture: without the marks, and without what is there only when it moves */
export const still = (svg) => svg.replace(new RegExp(`${EXTRA}[^${GONE}]*${GONE}`, 'g'), '').replace(new RegExp(`${LIFT}[^${NAME}]*${NAME}|[${DOWN}${VEIL}]`, 'g'), '');

/* ------------------------------------------------------------------ reading a picture */

const DEFINES = new Set(['clipPath', 'mask', 'linearGradient', 'radialGradient']);
const attributes = (raw) => Object.fromEntries([...raw.matchAll(/([\w-]+)='([^']*)'/g)].map((m) => [m[1], m[2]]));

function read(svg) {
  const root = { tag: '', raw: '', attrs: {}, children: [] };
  const [open, names] = [[root], []];
  let [veil, order] = [false, 0];
  for (const [, lift, extra, down, gone, dim, shut, tag, raw, single] of svg.matchAll(/\u0001([^\u0002]*)\u0002|\u0005([^\u0002]*)\u0002|(\u0003)|(\u0006)|(\u0004)|<\/(\w+)>|<(\w+)([^>]*?)(\/?)>/g)) {
    if (lift ?? extra) names.push(lift ?? extra);
    else if (down || gone) names.pop();
    else if (dim) veil = true;
    else if (shut) open.pop();
    else {
      const node = { tag, raw, attrs: attributes(raw), name: names.at(-1), veil, order: (order += 1), children: [] };
      veil = false;
      open.at(-1).children.push(node);
      if (!single) open.push(node);
    }
  }
  return root;
}
const write = (node) => `<${node.tag}${node.raw}${node.children.length ? `>${node.children.map(write).join('')}</${node.tag}>` : '/>'}`;

/* ------------------------------------------------------------------ how much room things take: [left, top, right, bottom] */

const EMPTY = [Infinity, Infinity, -Infinity, -Infinity];
const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const meet = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const empty = (b) => !(b[2] > b[0] && b[3] > b[1]);
const wider = (b, by) => [b[0] - by, b[1] - by, b[2] + by, b[3] + by];
const corners = (b) => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
const round = (points) => points.reduce((b, [x, y]) => join(b, [x, y, x, y]), EMPTY);

const times = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const place = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const numbers = (s) => (s.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number);
const matrix = (transform = '') =>
  [...transform.matchAll(/(\w+)\(([^)]*)\)/g)].reduce((m, [, kind, args]) => {
    const [a, b, c, d, e, g] = numbers(args);
    if (kind === 'translate') return times(m, [1, 0, 0, 1, a, b ?? 0]);
    if (kind === 'scale') return times(m, [a, 0, 0, b ?? a, 0, 0]);
    if (kind === 'matrix') return times(m, [a, b, c, d, e, g]);
    const [cos, sin] = [Math.cos(a * RAD), Math.sin(a * RAD)];
    return times(times(m, b === undefined ? [1, 0, 0, 1, 0, 0] : [1, 0, 0, 1, b, c]), times([cos, sin, -sin, cos, 0, 0], b === undefined ? [1, 0, 0, 1, 0, 0] : [1, 0, 0, 1, -b, -c]));
  }, [1, 0, 0, 1, 0, 0]);

/** The points a path is made of, those that pull its curves included */
function points(d) {
  const out = [];
  let [x, y, x0, y0] = [0, 0, 0, 0];
  const put = (a, b) => out.push([a, b]);
  for (const [, kind, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*(?:e-?\d+[^a-zA-Z]*)*)/g)) {
    const n = numbers(args);
    const far = kind === kind.toLowerCase();
    const [ox, oy] = [() => (far ? x : 0), () => (far ? y : 0)];
    const take = { M: 2, L: 2, C: 6, Q: 4, S: 4, T: 2, H: 1, V: 1, A: 7, Z: 0 }[kind.toUpperCase()];
    if (!take) { [x, y] = [x0, y0]; continue; }
    for (let i = 0; i < n.length; i += take) {
      const [bx, by] = [ox(), oy()];
      const v = n.slice(i, i + take);
      if (take === 7) {
        const [ex, ey] = [bx + v[5], by + v[6]];
        const [mx, my, r] = [(x + ex) / 2, (y + ey) / 2, Math.max(v[0], v[1])];
        put(mx - r, my - r); put(mx + r, my + r);
        [x, y] = [ex, ey];
      } else if (kind.toUpperCase() === 'H') { x = bx + v[0]; put(x, y); }
      else if (kind.toUpperCase() === 'V') { y = by + v[0]; put(x, y); }
      else {
        for (let k = 0; k < take; k += 2) put(bx + v[k], by + v[k + 1]);
        [x, y] = [bx + v[take - 2], by + v[take - 1]];
        if (kind.toUpperCase() === 'M' && i === 0) [x0, y0] = [x, y];
      }
    }
  }
  return out;
}

/** Everything that is painted, from the back to the front, with the room it takes and (`far`) how far it reaches from a place */
function painted(root) {
  const defs = new Map();
  const made = (node, m) => {
    const { d, cx, cy, r, 'stroke-width': w } = node.attrs;
    const list = (node.tag === 'circle' ? corners([cx - r, cy - r, +cx + +r, +cy + +r]) : points(d ?? '')).map((p) => place(m, p));
    return { list, line: node.attrs.stroke === 'none' ? 0 : ((+w || 1) / 2) * Math.hypot(m[0], m[1]) };
  };
  const shape = (node, m) => { const { list, line } = made(node, m); return wider(round(list), line); };
  const out = [];
  const walk = (node, m, clip) => {
    if (DEFINES.has(node.tag) && node.attrs.id !== 'm') { defs.set(node.attrs.id, node); return; }
    const here = times(m, matrix(node.attrs.transform));
    const cut = defs.get(node.attrs['clip-path']?.match(/#([^)]+)/)?.[1]);
    const room = cut ? meet(clip, cut.children.reduce((b, c) => join(b, shape(c, here)), EMPTY)) : clip;
    if (node.children.length) { node.children.forEach((c) => walk(c, here, room)); return; }
    // (the sheet under the picture's own mask is the gold, not a part of the drawing)
    if ((node.tag !== 'path' && node.tag !== 'circle') || node.attrs.mask === 'url(#m)') return;
    const { list, line } = made(node, here);
    if (list.flat().some(Number.isNaN)) throw new Error(`something is painted nowhere: ${write(node).slice(0, 200)}`);
    out.push({ node, box: meet(wider(round(list), line), room), far: ([x, y]) => list.reduce((r, p) => Math.max(r, Math.hypot(p[0] - x, p[1] - y)), 0) + line });
  };
  walk(root, [1, 0, 0, 1, 0, 0], [-1e5, -1e5, 1e5, 1e5]);
  return { list: out.filter((q) => q.node.veil || !empty(q.box)), defs };
}

/* ------------------------------------------------------------------ the layers */

/** The square a part turns in */
const circle = (items, [x, y]) => { const r = Math.ceil(items.reduce((far, q) => Math.max(far, q.far([x, y])), 0) + 1.5); return [x - r, y - r, x + r, y + r]; };

/** The room a part takes on its way */
function swept(q, move) {
  const { box } = q;
  if (!move) return box;
  const { at = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], sway = 0, lean = 0, heave = [0, 0], turn, drift, fall, stream, spread, grow = 1, flicker = 0 } = move;
  let out = box;
  const also = (m) => { out = join(out, round(corners(box).map((p) => { const v = m([p[0] - at[0], p[1] - at[1]]); return [v[0] + at[0], v[1] + at[1]]; }))); };
  if (sway || lean || heave.some(Boolean)) for (let k = -1; k <= 1; k += 0.25) {
    const [c, s, t] = [Math.cos(k * sway * RAD), Math.sin(k * sway * RAD), Math.tan(k * lean * RAD)];
    also(([x, y]) => [(x + y * t) * c - y * s + k * heave[0], (x + y * t) * s + y * c + k * heave[1]]);
  }
  for (const d of [drift, fall].filter(Boolean)) also(([x, y]) => [x + d[0], y + d[1]]);
  if (stream) for (const k of [-0.5, 0.5]) also(([x, y]) => [x + k * stream[0], y + k * stream[1]]);
  if (spread) also(([x, y]) => [x * (1 + spread), y * (1 + spread)]);
  if (grow > 1 || flicker) for (const k of [-0.05, 0.05]) also(([x, y]) => [x * Math.max(grow, 1 + flicker) + (flicker && k * y), y * Math.max(grow, 1 + flicker)]);
  if (turn) out = join(out, circle([q], at));
  return out;
}

/** What lies in which layer: the first keeps still, each part that moves has one, and what was painted over it later has to
 *  come after it. `list`: from painted() */
function sorted(list, moves) {
  const stack = [{ still: true, items: [], rooms: [] }];
  for (const q of list) {
    if (q.node.veil) continue;
    const { name } = q.node;
    if (name) {
      if (!moves[name]) throw new Error(`nothing is said about how ${name} moves`);
      let layer = stack.find((l) => l.name === name);
      if (!layer) stack.push((layer = { name, items: [], rooms: [] }));
      layer.items.push(q);
      layer.rooms.push(swept(q, moves[name]));
      continue;
    }
    let i = stack.findLastIndex((l) => l.rooms.some((b) => !empty(meet(b, q.box))));
    if (i < 0) i = 0;
    if (!stack[i].still) i = stack.findIndex((l, k) => k > i && l.still);
    if (i < 0) i = stack.push({ still: true, items: [], rooms: [] }) - 1;
    stack[i].items.push(q);
    stack[i].rooms.push(q.box);
  }
  return stack.filter((l) => l.items.length);
}

const boxed = ([a, b, c, d]) => [Math.floor(a), Math.floor(b), Math.ceil(c), Math.ceil(d)];
const path = (b) => `M${f(b[0])} ${f(b[1])}h${f(b[2] - b[0])}v${f(b[3] - b[1])}h${f(b[0] - b[2])}z`;
const needed = (text, defs, done = new Set()) => [...text.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]).filter((id) => defs.has(id) && !done.has(id)).map((id) => { if (done.has(id)) return ''; done.add(id); const own = write(defs.get(id)); return needed(own, defs, done) + own; }).join('');

/** The parts of a picture that are wanted, in what they are wrapped in, thinned out as the whole is */
function lifted(root, items, box, frame, defs, only) {
  const want = new Set(items.map((q) => q.node));
  const first = Math.min(...items.map((q) => q.node.order));
  const all = path(frame);
  const emit = (node) => {
    if (DEFINES.has(node.tag) && node.attrs.id !== 'm') return '';
    if (node.children.length) { const inner = node.children.map(emit).join(''); return inner && node.tag === 'g' && !node.attrs['stroke-linecap'] ? `<g${node.raw}>${inner}</g>` : inner; }
    if (only) return want.has(node) && only(node) ? `<path${node.attrs.transform ? ` transform='${node.attrs.transform}'` : ''} d='${node.attrs.d}'/>` : '';
    if (node.veil && node.order > first) return node.attrs.d === all ? write(node).replace(all, path(box)) : write(node);
    return want.has(node) ? write(node) : '';
  };
  const inner = emit(root);
  if (!inner) return '';
  const [x, y, w, h] = [f(box[0]), f(box[1]), f(box[2] - box[0]), f(box[3] - box[1])];
  const head = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${x} ${y} ${w} ${h}' width='${w}' height='${h}'>`;
  if (only) { const own = needed(inner, defs); return `${head}${own ? `<defs>${own}</defs>` : ''}${inner}</svg>`; }
  return `${head}<defs>${needed(inner, defs)}<mask id='m' maskUnits='userSpaceOnUse' x='${x}' y='${y}' width='${w}' height='${h}'><g fill='none' stroke='#fff' stroke-linecap='round' stroke-linejoin='round'>${inner}</g></mask></defs><path d='${path(box)}' mask='url(#m)'/></svg>`;
}

/* ------------------------------------------------------------------ how they move */

const share = (n) => `${+(n * 100).toFixed(3)}%`;
const secs = (n) => `${+n.toFixed(2)}s`;
const SINE = 'cubic-bezier(.37,0,.63,1)';

/** The style of a layer that moves; `box`: its room, in which its lengths are written. `next`: the movement that goes on and
 *  on, where it takes over from another when that has ended (a browser's compositor takes care of one at a time) */
function motion(move, box) {
  const [w, h] = [box[2] - box[0], box[3] - box[1]];
  const { at = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], every, late = 0, pulse = every, sway, lean, heave, turn, drift, breathe, grow = 1, flicker, fall, stream, spread } = move;
  const by = ([x, y], k = 1) => `translate(${share((x * k) / w)},${share((y * k) / h)})`;
  const style = { '--ox': +((at[0] - box[0]) / w).toFixed(5), '--oy': +((at[1] - box[1]) / h).toFixed(5) };
  const [first, next] = [[], []];
  const always = (movement) => { first.push(movement); next.push(movement); };
  const swing = (one, other) => {
    style['--to'] = one;
    style['--fro'] = other;
    // it sets out from its place, softly, and is on its way
    first.push(`goldwork-start ${secs(every * 0.36)} ${SINE} ${secs(late)} forwards`);
    next.push(`goldwork-swing ${secs(every / 2)} ${SINE} infinite alternate`);
  };
  if (sway || lean || heave) swing(...[1, -1].map((q) => [heave && by(heave, q), sway && `rotate(${+(q * sway).toFixed(3)}deg)`, lean && `skewX(${+(q * lean).toFixed(3)}deg)`].filter(Boolean).join(' ')));
  if (turn) {
    // it gathers way in four seconds
    const run = ((360 / every) * 4) / 2;
    style['--gold'] = 'radial-gradient(closest-side, var(--goldwork-stops))';
    style['--to'] = `rotate(${+(turn * run).toFixed(3)}deg)`;
    style['--fro'] = `rotate(${+(turn * (run + 360)).toFixed(3)}deg)`;
    first.push(`goldwork-start 4s cubic-bezier(.3333,0,.6667,.3333) ${secs(late)} forwards`);
    next.push(`goldwork-swing ${secs(every)} linear infinite`);
  }
  if (drift) { style['--to'] = by(drift); always(`goldwork-start ${secs(every / 2)} ${SINE} ${secs(late)} infinite alternate`); }
  if (breathe !== undefined) { style['--dim'] = breathe; always(`goldwork-breathe ${secs(pulse / 2)} ${SINE} ${secs(late)} infinite alternate`); }
  if (grow !== 1) { style['--to'] = `scale(${grow})`; always(`goldwork-start ${secs(pulse / 2)} ${SINE} ${secs(late)} infinite alternate`); }
  if (flicker) { style['--by'] = flicker; always(`goldwork-flicker ${secs(every)} linear ${secs(late)} infinite`); }
  if (fall) { style['--to'] = by(fall); first.push(`goldwork-drop ${secs(every * 0.82)} linear ${secs(late)} forwards`); next.push(`goldwork-fall ${secs(every)} linear infinite`); }
  if (stream || spread) { [style['--to'], style['--fro']] = stream ? [by(stream, 0.5), by(stream, -0.5)] : [`scale(${1 + spread})`, `scale(${1 - spread})`]; always(`goldwork-stream ${secs(every)} linear ${secs(-every / 2)} infinite`); }
  style.animation = first.join(',');
  return { style, ...(first.join() !== next.join() && { next: next.join(',') }) };
}

/** Lights that run over still lines: stripes of the bare ground, soft at both edges, across the way they run */
function running({ flow, round: ring, at, flat = 1, every, late = 0, deep = 0.6 }, box) {
  const [w, h] = [box[2] - box[0], box[3] - box[1]];
  if (ring) {
    // a sheet of so many rays, turned and then laid flat
    const half = Math.ceil(Math.max(...corners(box).map(([x, y]) => Math.hypot(x - at[0], (y - at[1]) / flat))));
    const laid = `scaleY(${flat}) rotate(`;
    // the part of a circle that each of them has, to a thousandth, so that the last meets the first
    const deg = (part) => `${+((360 * part) / Math.abs(ring)).toFixed(3)}deg`;
    return {
      sheet: { '--x': share((at[0] - half - box[0]) / w), '--y': share((at[1] - half - box[1]) / h), '--w': share((2 * half) / w), '--h': share((2 * half) / h), backgroundImage: `repeating-conic-gradient(transparent 0deg ${deg(0.2)},var(--goldwork-ground) ${deg(0.5)},transparent ${deg(0.8)} ${deg(1)})`, '--fro': `${laid}${ring > 0 ? 360 : -360}deg)`, '--to': `${laid}0deg)`, animation: `goldwork-swing ${secs(every)} linear ${secs(late)} infinite` },
      deep,
    };
  }
  const [x, y] = flow;
  const long = Math.hypot(x, y);
  const side = Math.hypot(w, h) + 2 * long;
  const tall = side + long;
  const turn = Math.atan2(y, x) / RAD - 90;
  return {
    sheet: { '--x': share((w - side) / 2 / w), '--y': share((h - tall) / 2 / h), '--w': share(side / w), '--h': share(tall / h), backgroundSize: `100% ${share(long / tall)}`, '--fro': `rotate(${f(turn)}deg) translateY(${share(-long / 2 / tall)})`, '--to': `rotate(${f(turn)}deg) translateY(${share(long / 2 / tall)})`, animation: `goldwork-swing ${secs(every)} linear ${secs(late)} infinite` },
    deep,
  };
}

/** The layers of a picture that moves, as the page needs them; undefined where nothing does */
export function layered({ gold, under, moves }) {
  if (!moves) return undefined;
  const root = read(gold);
  const { list, defs } = painted(root);
  const [x, y, w, h] = root.children[0].attrs.viewBox.split(' ').map(Number);
  const frame = [x, y, x + w, y + h];
  const below = under ? read(under) : undefined;
  const grounds = below ? painted(below) : { list: [], defs: new Map() };
  const solid = (node) => node.attrs.fill?.startsWith('#') && !node.attrs['fill-opacity'];

  const inner = (name) => list.filter((q) => moves[q.node.name]?.in === name);
  const outer = list.filter((q) => !moves[q.node.name]?.in);
  const placed = (box, around) => { const [aw, ah] = [around[2] - around[0], around[3] - around[1]]; return { '--x': share((box[0] - around[0]) / aw), '--y': share((box[1] - around[1]) / ah), '--w': share((box[2] - box[0]) / aw), '--h': share((box[3] - box[1]) / ah) }; };
  /** One layer, whose lengths are written in the room of what it lies in */
  const layer = ({ name, items }, first, around) => {
    const move = moves[name];
    const own = grounds.list.filter((q) => name && q.node.name === name);
    const room = [...items, ...own].reduce((b, q) => join(b, q.box), EMPTY);
    // beyond the picture's edge only as much as may come in; a wheel needs all of itself
    const box = first ? frame : move?.turn ? circle(items, move.at) : boxed(meet(wider(room, 1.5), move ? wider(frame, 40) : frame));
    if (empty(box)) return undefined;
    const [bw, bh] = [box[2] - box[0], box[3] - box[1]];
    // What moves is seen through a window as large as the way it goes. A browser can't tell how far a thing may move, and
    // would take all the words of the section to lie over it, and draw them less sharply than others
    const runs = move && (move.flow || move.round);
    const view = move && !runs && !move.in ? boxed(swept({ box, far: () => (box[2] - box[0]) / 2 }, move)) : undefined;
    const at = (o, size, whole) => (Math.abs(whole - size) < 0.01 ? '0' : share(o / (whole - size)));
    const style = first ? {} : placed(box, view ?? around);
    const drawn = lifted(root, items, box, frame, defs);
    if (runs) { const { sheet, deep } = running(move, box); return { style: { ...style, opacity: deep }, flow: drawn, sheet }; }
    const ground = first ? '' : own.length ? lifted(below, own, box, frame, grounds.defs, () => true) : lifted(root, items, box, frame, defs, solid);
    const { style: moving, next } = move ? motion(move, box) : {};
    const within = sorted(inner(name ?? ''), moves).filter((l) => l.name).map((l) => layer(l, false, box)).filter(Boolean);
    return {
      gold: drawn,
      ...(ground && { ground }),
      ...(!first && {
        style: { ...style, ...moving },
        ...(next && { next }),
        // the gold's sheen lies over the whole of the picture, and each layer has its share of it. What turns has a round one
        // of its own, from the middle out (the stylesheet gives the whole picture the same)
        sheen: move?.turn ? '0 0 / 100% 100%' : `${at(box[0] - x, bw, w)} ${at(box[1] - y, bh, h)} / ${share(w / bw)} ${share(h / bh)}`,
      }),
      ...(view && { window: placed(view, around) }),
      ...((move?.stream || move?.spread) && { again: secs(0) }),
      ...(within.length && { layers: within }),
    };
  };
  return sorted(outer, moves).map((l, i) => layer(l, i === 0 && !l.name, frame)).filter(Boolean);
}
