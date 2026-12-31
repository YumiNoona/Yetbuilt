import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../studio/ui/'+name,import.meta.url),'utf8');
const dom=read('index.html');
const ids=[...dom.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'Duplicate editor control');
for(const match of (read('editor.js')+'\n'+read('sales-demo.js')+'\n'+read('workbench.js')+'\n'+read('properties.js')).matchAll(/\$\('#([\w-]+)'\)/g)){
  assert(ids.includes(match[1])||read('properties.js').includes('id="'+match[1]+'"'),'Missing editor control '+match[1]);
}
const context=vm.createContext({window:{}});
const frames=new Map();
let frameId=0;
const cameraContext=vm.createContext({window:{},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId},
  cancelAnimationFrame:id=>frames.delete(id)});
vm.runInContext(read('camera.js'),cameraContext);
const cameraState={zoom:1,center:[.5,.5]},anchor=[.7,.4];
let updates=0;
const camera=new cameraContext.window.YetbuiltCamera(state=>{
  updates++;
  for(let k=0;k<2;k++){
    assert(Math.abs((anchor[k]-state.center[k])*state.zoom-(anchor[k]-.5))<1e-10,
      'Camera animation moved the zoom anchor');
  }
});
camera.move(cameraState,{zoom:3,center:anchor.map(v=>v+(.5-v)/3)});
for(let time=0;frames.size&&time<2000;time+=16){
  const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(time));
}
assert.equal(cameraState.zoom,3);
assert(updates>1&&frames.size===0,'Camera animation should settle over multiple frames');
camera.move(cameraState,{zoom:1,center:[.5,.5]});
camera.stop();
assert.equal(frames.size,0,'Stopping the camera should cancel pending frames');
vm.runInContext(read('geometry-tools.js'),context);
context.YetbuiltGeometry=context.window.YetbuiltGeometry;
vm.runInContext(read('appearance.js'),context);
context.YetbuiltAppearance=context.window.YetbuiltAppearance;
const geometry=context.YetbuiltGeometry;
const nearEdge=[[.8,.1],[.995,.1],[.995,.3],[.8,.3]];
const moved=geometry.translate(nearEdge,.015,-1);
assert.equal(moved[1][0],1);
assert.equal(moved[0][1],0);
assert(Math.abs((moved[1][0]-moved[0][0])-(nearEdge[1][0]-nearEdge[0][0]))<1e-12);
assert(Math.abs((moved[2][1]-moved[1][1])-(nearEdge[2][1]-nearEdge[1][1]))<1e-12);
assert.deepEqual(nearEdge[0],[.8,.1]);
// Edge assist should expose corners, not every detection sample.
const w=240,h=160,band=[[.2,.2],[.8,.2],[.8,.7],[.2,.7]];
const field=()=>({w,h,vertical:new Float32Array(w*h)});
const straight=field();
for(let y=1;y<h-1;y++){
  straight.vertical[y*w+48]=180;
  straight.vertical[y*w+192]=180;
  // Sporadic high-contrast details must not pull the trace away.
  if(y%11===0){
    straight.vertical[y*w+55]=5000;
    straight.vertical[y*w+185]=5000;
  }
}
const simple=geometry.outline(band,straight);
assert.equal(simple.length,4,'Straight boundaries should produce four anchors');
simple.forEach(p=>assert(Math.min(Math.abs(p[0]-.2),Math.abs(p[0]-.8))<1/w));
const angled=field();
for(let y=1;y<h-1;y++){
  const inset=Math.round((y-32)*.1);
  angled.vertical[y*w+48+inset]=200;
  angled.vertical[y*w+192-inset]=200;
}
const trapezoid=geometry.outline(band,angled);
assert.equal(trapezoid.length,4,'A sloped boundary should remain a straight edge');
const stepped=field();
for(let y=1;y<h-1;y++){
  stepped.vertical[y*w+48+(y>=72?8:0)]=220;
  stepped.vertical[y*w+192]=220;
}
const turns=geometry.outline(band,stepped);
assert(turns.length>4&&turns.length<=16,'Keep meaningful changes in the silhouette');
for(const outline of [geometry.outline(band,field()),turns,geometry.outline([[0,0],[1,0],[1,1],[0,1]],straight)]){
  assert(outline.length>=4&&outline.length<=16);
  assert(outline.every(p=>p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
}
assert.deepEqual(JSON.parse(JSON.stringify(geometry.outline(band,{w:1,h:1}))),band);
const appearance=context.YetbuiltAppearance;
assert.equal(appearance.resolve({},{}).visible,false);
assert.equal(appearance.resolve({status:'Available'},{}).color,'#40c995');
assert.equal(appearance.resolve({status:'Booked'},{}).color,'#b293f5');
assert.equal(appearance.resolve({status:'Custom'},{availabilityPresets:[{label:'Custom',color:'#123456'}]}).color,'#123456');
assert.equal(appearance.resolve({status:'Sold',appearance:{color:'#abcdef',opacity:.4}},{}).color,'#abcdef');
assert.equal(appearance.resolve({appearance:{color:'red;fill:url(x)'}},{}).visible,false);
vm.runInContext(read('studio-export.js'),context);
const points=[[.15,.2],[.8,.25],[.82,.4],[.1,.45]];
const curved={points:structuredClone(points),bends:[[.03,-.12],null,null,null]};
const [a,b]=curved.points,c=geometry.control(a,b,curved.bends[0]);
const middle=geometry.at(a,c,b,.4);
const hit=geometry.nearestEdge(curved,middle,800,600,2);
assert.equal(hit.index,0);
geometry.splitEdge(curved,hit);
for(let i=0;i<=20;i++){
  const t=i/20,side=t<hit.t?0:1;
  const local=side?(t-hit.t)/(1-hit.t):t/hit.t;
  const u=curved.points[side],v=curved.points[side+1];
  const point=geometry.at(u,geometry.control(u,v,curved.bends[side]),v,local);
  const expected=geometry.at(a,c,b,t);
  assert(Math.hypot(point[0]-expected[0],point[1]-expected[1])<1e-10);
}
geometry.removePoint(curved,1);
assert.equal(curved.bends.length,curved.points.length);
assert.equal(curved.bends[0],null);
const scene={id:'tower',title:'Tower',width:800,height:600,image:'data:image/png;base64,AA==',
  regions:[{id:'floor',title:'Level',points,radius:28,targetSceneId:'plan'},
    {id:'bend',title:'Facade',status:'Available',appearance:{opacity:.35},points,bends:[[.03,-.12],null,null,null]}]};
const project={title:'Tour </script>',startSceneId:'tower',scenes:[scene,{...scene,id:'plan',regions:[]}]};
const html=context.window.YetbuiltExport.html(project);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1);
new vm.Script(scripts[0][1]);
const data=JSON.parse(scripts[0][1].slice('const project='.length,scripts[0][1].indexOf(';(function portableViewer')));
assert.equal(data.title,project.title);
assert.equal(data.scenes[0].regions[0].outline,context.YetbuiltGeometry.roundedPath(points,800,600,28));
assert.equal(data.scenes[0].regions[0].targetSceneId,'plan');
assert.equal(data.scenes[0].regions[1].outline,geometry.roundedPath(points,800,600,5,scene.regions[1].bends));
assert.notEqual(data.scenes[0].regions[1].outline,geometry.roundedPath(points,800,600,5));
assert.equal(data.scenes[0].regions[1].highlight.color,'#40c995');
assert.equal(data.scenes[0].regions[1].highlight.opacity,.35);
assert(!('outline' in scene.regions[0]),'Export changed the editable project');
console.log('Checked editor controls, portable tour data and exported hotspot curves.');

const codec=context.window.YetbuiltExport;
context.Blob=Blob;
const bundle=JSON.parse(codec.pack(project));
assert.equal(bundle.viewer.length,2);
assert.equal(bundle.viewer.join(JSON.stringify(bundle.project).replaceAll('<','\\u003c')),html);
assert.equal(codec.unpack(JSON.stringify(bundle)).scenes[0].regions[0].targetSceneId,'plan');
assert.equal(codec.unpack(JSON.stringify(project)).title,project.title);
bundle.project.scenes.pop();
assert.throws(()=>codec.unpack(JSON.stringify(bundle)),/Missing destination/);

for (const layout of ['glass','folio','dock','split','frame']) {
  const variant={...project,layout};
  const exported=JSON.parse(codec.pack(variant));
  assert.equal(exported.project.layout,layout);
  assert.equal(exported.viewer.join(JSON.stringify(exported.project).replaceAll('<','\\u003c')),codec.html(variant));
}
assert.throws(()=>codec.pack({...project,scenes:[{...scene,regions:[{...scene.regions[1],revealSceneId:'missing'}]}]}),/Missing destination/);

const {indexedDB}=await import('fake-indexeddb');
const browser=vm.createContext({window:{},indexedDB});
vm.runInContext(read('desktop.js')+'\nwindow.store=YetbuiltStore;',browser);
const store=browser.window.store;
await store.save({...project,id:'test'});
assert.equal((await store.list()).projects[0].scene_count,2);
assert.equal((await store.open('test')).title,project.title);
await store.remove('test');
assert.equal((await store.list()).projects.length,0);

const symbols=new Set([...dom.matchAll(/<symbol id="icon-([\w-]+)"/g)].map(m=>m[1]));
for(const ref of dom.matchAll(/href="#icon-([\w-]+)"/g))assert(symbols.has(ref[1]),'Unknown tool icon '+ref[1]);
for(const name of ['oval','rotateL','rotateR','flipX','flipY','front','back',...Array.from({length:6},(_,i)=>'align'+i)])assert(symbols.has(name));
