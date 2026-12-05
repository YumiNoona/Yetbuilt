import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

// Coordinates are measured on the wide district and community renders.
const width=1672,height=941;
const normalize=points=>points.map(([x,y])=>[+(x/width).toFixed(6),+(y/height).toFixed(6)]);
const polygons={
  district:{
    residence:[[337,150],[346,129],[492,44],[625,17],[646,21],[786,174],[791,739],[300,743],[302,644],[338,615]],
    commerce:[[994,609],[1000,589],[1260,477],[1390,464],[1557,490],[1590,526],[1580,784],[1000,789]],
    retail:[[1062,782],[1593,777],[1620,797],[1620,857],[1048,859]]
  },
  community:{
    west:[[230,151],[242,139],[400,92],[454,87],[600,156],[694,236],[694,588],[231,590]],
    east:[[1093,248],[1170,195],[1353,126],[1394,124],[1549,171],[1554,592],[1095,590]],
    pool:[[75,740],[285,706],[547,738],[676,858],[650,890],[104,884]],
    court:[[773,704],[1228,704],[1392,842],[1304,891],[860,889]],
    play:[[1314,646],[1598,642],[1604,799],[1425,802]],
    shops:[[1184,611],[1634,601],[1645,798],[1210,800]],
    garden:[[540,578],[813,563],[1072,573],[1190,676],[1041,735],[641,711]],
    entry:[[856,573],[1045,574],[1049,664],[855,665]]
  }
};
const outlines=Object.fromEntries(Object.entries(polygons).map(([scene,regions])=>[
  scene,Object.fromEntries(Object.entries(regions).map(([id,points])=>[id,normalize(points)]))
]));
const edge=(top,bottom,count,left,right)=>Array.from({length:count+1},(_,i)=>{
  const y=top+(bottom-top)*i/count,l=left(y),r=right(y);
  return normalize(Array.from({length:7},(_,j)=>[l+(r-l)*j/6,y+(j===0||j===6?0:Math.sin(j/6*Math.PI)*2)]));
});
const floors={
  district:{
    residence:edge(165,744,20,y=>y<310?490-(y-165)*1.03:340,()=>788),
    commerce:edge(495,793,5,y=>y<600?1260-(y-495)*2.5:997,y=>y<560?1540+(y-495)*.7:1585)
  },
  community:{
    west:edge(160,590,9,()=>231,y=>Math.min(690,610+(y-160)*1.14)),
    east:edge(178,590,9,y=>Math.max(1094,1170-(y-178)*1.05),()=>1550)
  }
};
const dir=resolve(import.meta.dirname,'../dist/assets/data');
writeFileSync(resolve(dir,'scene-outlines.json'),JSON.stringify(outlines,null,2)+'\n');
writeFileSync(resolve(dir,'scene-outlines.js'),'window.YetbuiltSceneOutlines='+JSON.stringify(outlines)+';\n');
writeFileSync(resolve(dir,'building-floors.json'),JSON.stringify(floors,null,2)+'\n');
writeFileSync(resolve(dir,'building-floors.js'),'window.YetbuiltBuildingFloors='+JSON.stringify(floors)+';\n');
console.log('Built outlines and floor bands for the wide site renders.');
