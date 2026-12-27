/**
 * Draws the site's gold line drawings into public/goldwork: node scripts/goldwork.mjs [name …]
 * Each is made for one place and used nowhere else, in up to three pictures: for a wide window, for a tablet
 * and for a phone (-foot: the lower part, where a phone's is in two). GOLDWORK in app/globals.css says where
 * they lie and what the gold is made of. `<name>.svg` is the gold; `<name>-ground.svg`, where there is one, the
 * shapes of bare ground laid under it, so that what is behind the drawing does not show through.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import * as balance from './goldwork/balance.mjs';
import * as barley from './goldwork/barley.mjs';
import * as beacon from './goldwork/beacon.mjs';
import * as book from './goldwork/book.mjs';
import * as bough from './goldwork/bough.mjs';
import * as casket from './goldwork/casket.mjs';
import * as censer from './goldwork/censer.mjs';
import * as coffee from './goldwork/coffee.mjs';
import * as dhow from './goldwork/dhow.mjs';
import * as gate from './goldwork/gate.mjs';
import * as astrolabe from './goldwork/astrolabe.mjs';
import * as keys from './goldwork/keys.mjs';
import * as lamp from './goldwork/lamp.mjs';
import * as leaves from './goldwork/leaves.mjs';
import * as letter from './goldwork/letter.mjs';
import * as minbar from './goldwork/minbar.mjs';
import * as palm from './goldwork/palm.mjs';
import * as rahl from './goldwork/rahl.mjs';
import * as waterskin from './goldwork/waterskin.mjs';
import * as mirror from './goldwork/mirror.mjs';
import * as noria from './goldwork/noria.mjs';
import * as saddlebags from './goldwork/saddlebags.mjs';
import * as shanashil from './goldwork/shanashil.mjs';
import * as shelf from './goldwork/shelf.mjs';
import * as spring from './goldwork/spring.mjs';
import * as stars from './goldwork/stars.mjs';
import * as town from './goldwork/town.mjs';
import * as vessels from './goldwork/vessels.mjs';
import * as well from './goldwork/well.mjs';
// the drawings of single texts
import * as acacia from './goldwork/acacia.mjs';
import * as basket from './goldwork/basket.mjs';
import * as gourd from './goldwork/gourd.mjs';
import * as heavens from './goldwork/heavens.mjs';
import * as house from './goldwork/house.mjs';
import * as papyrus from './goldwork/papyrus.mjs';
import * as pillars from './goldwork/pillars.mjs';
import * as quern from './goldwork/quern.mjs';
import * as rain from './goldwork/rain.mjs';

const PIECES = Object.fromEntries(
  Object.entries({ lamp, gate, leaves, minbar, letter, vessels, astrolabe, beacon, palm, shelf, keys, stars, casket, spring, book, bough, coffee, shanashil, town, dhow, balance, rahl, well, censer, barley, saddlebags, noria, mirror, waterskin, acacia, basket, gourd, heavens, house, papyrus, pillars, quern, rain }).flatMap(([name, sizes]) => ['wide', 'middle', 'small', 'foot'].filter((size) => sizes[size]).map((size) => [`${name}-${size}`, sizes[size]])),
);
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'goldwork');
const wanted = process.argv.slice(2);
const size = (s) => `${(s.length / 1024).toFixed(1)} KB (${(gzipSync(s).length / 1024).toFixed(1)} zipped)`;

mkdirSync(folder, { recursive: true });
for (const [name, make] of Object.entries(PIECES)) {
  if (wanted.length && !wanted.some((w) => name.startsWith(w))) continue;
  const { gold, under } = make();
  writeFileSync(path.join(folder, `${name}.svg`), gold);
  if (under) writeFileSync(path.join(folder, `${name}-ground.svg`), under);
  console.log(`${name}: ${size(gold)}${under ? `, ground ${size(under)}` : ''}`);
}
