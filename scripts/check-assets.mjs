import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const assets = join(dist, 'assets');
const folders = readdirSync(assets, { withFileTypes: true });
assert(folders.every(item => item.isDirectory()), 'Place served assets in category folders');

const assetFiles = folders.flatMap(folder =>
  readdirSync(join(assets, folder.name), { withFileTypes: true })
    .filter(item => item.isFile())
    .map(item => `${folder.name}/${item.name}`)
);
const byName = new Map();
for (const file of assetFiles) {
  const name = file.split('/').at(-1);
  byName.set(name, [...(byName.get(name) || []), file]);
}

for (const entry of readdirSync(dist, { withFileTypes: true })) {
  if (!entry.isFile() || !/\.(?:html|css|js)$/.test(entry.name)) continue;
  const content = readFileSync(join(dist, entry.name), 'utf8');
  for (const match of content.matchAll(/assets\/([\w./-]+\.(?:webp|svg|woff2|pdf|json|js))/g)) {
    assert(existsSync(join(assets, match[1])), `${entry.name}: missing assets/${match[1]}`);
  }
  for (const match of content.matchAll(/['"]([\w-]+\.webp)['"]/g)) {
    assert.equal(byName.get(match[1])?.length, 1, `${entry.name}: missing or duplicate ${match[1]}`);
  }
}

const variants = ['canopy', 'aurora', 'serenity'];
for (const name of variants) {
  const dimensions = [];
  for (const light of ['day', 'golden']) {
    assert(existsSync(join(assets, 'heroes', `${name}-${light}.webp`)), `Missing ${name} ${light} render`);
    const png = readFileSync(join(root, 'source', 'heroes', `${name}-${light}.png`));
    assert.equal(png.subarray(1, 4).toString(), 'PNG', `Invalid ${name} ${light} source`);
    dimensions.push(`${png.readUInt32BE(16)}×${png.readUInt32BE(20)}`);
  }
  const [dayWidth, dayHeight] = dimensions[0].split('×').map(Number);
  const [goldenWidth, goldenHeight] = dimensions[1].split('×').map(Number);
  assert(Math.abs(dayWidth - goldenWidth) <= 1 && dayHeight === goldenHeight,
    `${name} daylight and golden-hour frames differ`);
}
const source = readFileSync(join(dist, 'hero-variants.js'), 'utf8');
const state = { variant: variants[0] };
const { heroVariants, heroBand } = new Function('state', `${source}; return { heroVariants, heroBand }`)(state);
for (const name of variants) {
  state.variant = name;
  const v = heroVariants[name];
  const sourcePng = readFileSync(join(root, 'source', 'heroes', `${name}-day.png`));
  assert.equal(v.width, sourcePng.readUInt32BE(16), `${name} mapping width differs from source`);
  assert.equal(v.height, sourcePng.readUInt32BE(20), `${name} mapping height differs from source`);
  assert(v.floors > 0 && v.top < v.bottom && v.width > 0 && v.height > 0, `Invalid ${name} geometry`);
  assert(v.left.every(([, x]) => x >= 0 && x < v.width) && v.right.every(([, x]) => x > 0 && x <= v.width),
    `${name} facade exceeds scene bounds`);
  for (let floor = 1; floor <= v.floors; floor++) {
    const path = heroBand(floor);
    assert(!/NaN|Infinity/.test(path) && path.startsWith('M ') && path.endsWith('Z'), `Invalid ${name} floor ${floor}`);
  }
}
console.log(`Checked ${assetFiles.length} organized assets and ${variants.length} paired building maps.`);
