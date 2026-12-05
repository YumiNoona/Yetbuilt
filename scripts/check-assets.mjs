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
    if (match[1].startsWith('-')) continue;
    assert.equal(byName.get(match[1])?.length, 1, `${entry.name}: missing or duplicate ${match[1]}`);
  }
}

const variants = ['canopy', 'aurora', 'serenity'];
const sceneVariants = ['district', 'community'];
for (const name of [...variants, ...sceneVariants]) {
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
const overrides = new Function(readFileSync(join(dist, 'floor-overrides.js'), 'utf8')+'; return YetbuiltFloorOverride')();
assert.equal(overrides.layout('serenity',14).units.A.title,'Villa penthouse');
assert.equal(overrides.layout('serenity',5).units.A.title,'Duplex 5 BHK');
assert.equal(overrides.layout('aurora',1).kind,'retail');
assert.equal(overrides.layout('aurora',5).kind,'office');
assert.equal(overrides.layout('aurora',6),null);
for(const [variant,floor] of [['serenity',14],['serenity',5],['aurora',1],['aurora',5]]){
  assert(overrides.drawing(variant,floor).includes('data-unit='),`Missing ${variant} floor ${floor} hotspots`);
}
const source = readFileSync(join(dist, 'hero-variants.js'), 'utf8');
const state = { variant: variants[0] };
const { heroVariants, heroBand, canopyFloorContours } = new Function('state', `${source}; return { heroVariants, heroBand, canopyFloorContours }`)(state);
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
state.variant = 'canopy';
for(const part of ['left','right']){
  const levels=canopyFloorContours[part],max=part==='left'?12:16;
  for(let floor=1;floor<=max;floor++){
    const upper=levels[floor],lower=levels[floor-1];
    assert(upper.length===lower.length,`Canopy ${part} floor ${floor} has mismatched anchors`);
    for(let i=0;i<upper.length;i++){
      assert(upper[i][0]>=0&&upper[i][0]<=1672&&upper[i][1]>=0&&upper[i][1]<=941,`Canopy ${part} point exceeds image`);
      const height=lower[i][1]-upper[i][1];
      assert(height>0&&height<=80,`Canopy ${part} floor ${floor} crosses a neighbouring level`);
    }
  }
}
assert.equal((heroBand(15).match(/M /g)||[]).length,1,'Canopy upper floors must stay inside the inset volume');
assert.equal((heroBand(6).match(/M /g)||[]).length,2,'Canopy lower floors need separate left and right regions');
const outlines=JSON.parse(readFileSync(join(assets,'data','scene-outlines.json'),'utf8'));
const bands=JSON.parse(readFileSync(join(assets,'data','building-floors.json'),'utf8'));
assert.equal(bands.district.residence.length,21,'District residential tower needs 20 floor bands');
assert.equal(bands.district.commerce.length,6,'Exchange House needs 5 floor bands');
assert.equal(bands.community.west.length,10,'West wing needs 9 floor bands');
assert.equal(bands.community.east.length,10,'East wing needs 9 floor bands');
for(const scene of sceneVariants){
  for(const [id,polygon] of Object.entries(outlines[scene])){
    assert(polygon.length>=3 && polygon.every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1),`${scene} ${id} outline exceeds the image`);
  }
  for(const [id,lines] of Object.entries(bands[scene])){
    assert(outlines[scene][id]?.length>=3,`${scene} ${id} has no clickable outline`);
    assert(lines.length>=2 && lines.every(line=>line.length>=2&&line.every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1)),`${scene} ${id} has invalid floors`);
  }
}
console.log(`Checked ${assetFiles.length} organized assets, ${variants.length} building maps, and ${sceneVariants.length} site maps.`);
