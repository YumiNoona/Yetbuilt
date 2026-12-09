import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import {districtFloorPaths,districtGoldenFloorPaths} from './district-floor-contours.mjs';
import {residentialFloorPaths} from './residential-floor-contours.mjs';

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
  assert(Math.abs(dayWidth - goldenWidth) <= 1 && Math.abs(dayHeight - goldenHeight) <= 1,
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
const browser={};
new Function('window',readFileSync(join(assets,'data','residential-floors.js'),'utf8'))(browser);
assert.deepEqual(browser.YetbuiltResidentialFloors,residentialFloorPaths,'Regenerate the residential floor maps');
const {heroVariants,heroBand}=new Function('state','window',source+';return {heroVariants,heroBand}')(state,browser);
for(const name of variants){
  state.variant=name;
  const v=heroVariants[name],paths=browser.YetbuiltResidentialFloors[name];
  const png=readFileSync(join(root,'source','heroes',name+'-day.png'));
  assert.equal(v.width,png.readUInt32BE(16));
  assert.equal(v.height,png.readUInt32BE(20));
  assert.equal(paths.length,v.floors,name+' floor inventory differs from the map');
  for(let floor=1;floor<=v.floors;floor++){
    const path=heroBand(floor);
    assert(/^M[0-9.LQZ ]+Z$/.test(path) && path.includes('Q'),name+' invalid floor '+floor);
    const coords=path.match(/[0-9.]+/g).map(Number);
    assert(coords.every((n,i)=>n>=0 && n<=(i%2?v.height:v.width)),name+' floor exceeds the image');
  }
}
for(const [light,traces] of Object.entries(residentialFloorPaths.canopyTraces)){
  assert.equal(traces.length,heroVariants.canopy.floors,light+' Canopy trace count');
  assert.equal(new Set(traces).size,traces.length,light+' duplicate Canopy trace');
  for(const [i,trace] of traces.entries()){
    assert(/^M[0-9.MLQ ]+$/.test(trace),light+' Canopy floor '+(i+1)+' must use open balcony edges');
    const coords=trace.match(/[0-9.]+/g).map(Number);
    const xs=coords.filter((_,j)=>j%2===0);
    assert(Math.min(...xs)<625 && Math.max(...xs)>1070,light+' Canopy floor '+(i+1)+' must reach both wings');
  }
}
for(const [light,highlights] of Object.entries(residentialFloorPaths.canopyHighlights)){
  assert.equal(highlights.length,16,light+' Canopy selection count');
  for(const [i,path] of highlights.entries()){
    assert(/^M[MLQZ\d. ]+Z$/.test(path),light+' Canopy selection must have closed faces');
    assert.equal((path.match(/Z/g)||[]).length,i<2?1:8,light+' Canopy selection must keep the facade bays separate');
    const coords=path.match(/[\d.]+/g).map(Number);
    assert(coords.every((v,k)=>v>=0&&v<=(k%2?941:1670)),light+' Canopy selection leaves the render');
  }
}
const outlines=JSON.parse(readFileSync(join(assets,'data','scene-outlines.json'),'utf8'));
const bands=JSON.parse(readFileSync(join(assets,'data','building-floors.json'),'utf8'));
new Function('window',readFileSync(join(assets,'data','building-floors.js'),'utf8'))(browser);
assert.deepEqual(browser.YetbuiltBuildingFloors,bands,'The inline and fetched scene maps must match');
assert.deepEqual(bands.district,districtFloorPaths,'Regenerate the commercial floor maps');
assert.deepEqual(bands.districtGolden,districtGoldenFloorPaths,'Regenerate the golden hour podium contours');
for(const id of ['pool','court','play','garden','entry'])assert(!(id in outlines.community),id+' still has a map hotspot');
assert.equal(bands.district.residence.length,16,'District tower has 16 visible balcony levels');
assert.equal(bands.district.commerce.length,4,'Exchange House has four selectable office floors');
assert(!outlines.district.retail,'The street-level promenade must remain outside the interaction map');
assert.equal(Object.keys(bands.districtGolden.residence).length,16,'Each golden hour floor needs its own trace');
assert.equal(bands.community.west.length,11,'West wing has 11 balcony levels above the lobby');
assert.equal(bands.community.east.length,10,'East wing has 10 balcony levels above the lobby');
for(const scene of sceneVariants){
  for(const [id,polygon] of Object.entries(outlines[scene])){
    assert(polygon.length>=3 && polygon.every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1),`${scene} ${id} outline exceeds the image`);
  }
  for(const [id,paths] of Object.entries(bands[scene])){
    assert(outlines[scene][id]?.length>=3,`${scene} ${id} has no clickable outline`);
    for(const path of paths){
      assert(/^M[MLQZ\d. ]+Z$/.test(path),`${scene} ${id} has an invalid floor path`);
      assert.equal(path.split('M').length-1,1,`${scene} ${id} floor should span the facade continuously`);
      assert(path.includes('Q'),`${scene} ${id} lost its curved slab edge`);
      const coords=path.match(/[\d.]+/g).map(Number);
      assert(coords.length%2===0 && coords.every((v,i)=>v>=0 && v<=(i%2?941:1672)),`${scene} ${id} floor leaves the render`);
    }
  }
}
console.log(`Checked ${assetFiles.length} organized assets, ${variants.length} building maps, and ${sceneVariants.length} site maps.`);
