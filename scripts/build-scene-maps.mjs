import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {districtFloorPaths,districtGoldenFloorPaths} from './district-floor-contours.mjs';
import {communityFloorPaths} from './community-floor-contours.mjs';
import {residentialFloorPaths} from './residential-floor-contours.mjs';

// Coordinates are measured on the wide district and community renders.
const width=1672,height=941;
const normalize=points=>points.map(([x,y])=>[+(x/width).toFixed(6),+(y/height).toFixed(6)]);
const polygons={
  district:{
    residence:[[337,150],[346,129],[492,44],[625,17],[646,21],[786,174],[791,739],[300,743],[302,644],[338,615]],
    commerce:[[994,609],[1000,589],[1260,477],[1390,464],[1557,490],[1538,620],[1458,736],[1005,774]]
  },
  community:{
    west:[[230,151],[242,139],[400,92],[454,87],[600,156],[694,236],[694,588],[231,590]],
    east:[[1093,248],[1170,195],[1353,126],[1394,124],[1549,171],[1554,592],[1095,590]],
    shops:[[1193,613],[1290,607],[1640,644],[1640,767],[1519,781],[1193,698]],
    garden:[[650,679],[701,660],[802,651],[968,658],[1048,681],[1053,699],[1019,714],[873,726],[715,715],[651,697]],
    entry:[[856,573],[1045,574],[1049,664],[855,665]]
  }
};
const outlines=Object.fromEntries(Object.entries(polygons).map(([scene,regions])=>[
  scene,Object.fromEntries(Object.entries(regions).map(([id,points])=>[id,normalize(points)]))
]));
const floors={
  district:districtFloorPaths,
  districtGolden:districtGoldenFloorPaths,
  community:communityFloorPaths
};
const dir=resolve(import.meta.dirname,'../dist/assets/data');
writeFileSync(resolve(dir,'residential-floors.js'),'window.YetbuiltResidentialFloors='+JSON.stringify(residentialFloorPaths)+';\n');
writeFileSync(resolve(dir,'scene-outlines.json'),JSON.stringify(outlines,null,2)+'\n');
writeFileSync(resolve(dir,'scene-outlines.js'),'window.YetbuiltSceneOutlines='+JSON.stringify(outlines)+';\n');
writeFileSync(resolve(dir,'building-floors.json'),JSON.stringify(floors,null,2)+'\n');
writeFileSync(resolve(dir,'building-floors.js'),'window.YetbuiltBuildingFloors='+JSON.stringify(floors)+';\n');
console.log('Built outlines and floor bands for the wide site renders.');
