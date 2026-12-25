/*
 * Copies the free font catalogue from the app's font build job into
 * src/system/font-catalogue-data.ts (ui#463). Run it after the app's
 * catalogue changes, with the app cloned beside this repo:
 *
 *   npm run fonts:catalogue
 *   npm run fonts:catalogue -- path/to/font-catalogue.json
 */
import { readFileSync, writeFileSync } from 'node:fs';

const from = process.argv[2] ?? '../app/src/lib/font-catalogue.json';
const catalogue = JSON.parse(readFileSync(from, 'utf8'));
if (catalogue.version !== 1 || !Array.isArray(catalogue.families)) {
  throw new Error(`${from} isn't a version 1 font catalogue`);
}
writeFileSync(
  new URL('../src/system/font-catalogue-data.ts', import.meta.url),
  `/*
 * The free font catalogue, as the app's font build job writes it
 * (Levuche/app src/lib/font-catalogue.json). Written by a script, never by
 * hand: see font-catalogue.ts for how to copy it again.
 */
export const CATALOGUE_DATA = ${JSON.stringify(catalogue)};
`
);
console.log(
  `${catalogue.families.length} families, ${catalogue.pairs.length} pairs`
);
