'use strict';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=v=>structuredClone(v);
const uid=()=>crypto.randomUUID();
const geom=YetbuiltGeometry;
const svg=$('#drawing-svg'),drawing=$('#drawing');
let project={id:uid(),title:'Untitled project',description:'',startSceneId:null,brochure:null,scenes:[]};
let scene=null,selected=null,tool='select',panel='scene',sketch=[],floorDraft=null,drag=null,edges=null;
let zoom=1,viewport=[0,0,1,1],dirty=false,undo=[],redo=[],saveTimer,saveQueue=Promise.resolve(),saveRevision=0,editRevision=0,imageRevision=0,pendingLink=null;
const current=()=>scene?.regions.find(r=>r.id===selected);
const status=t=>$('#save-state').textContent=t;
const sceneName=file=>file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,80)||'New scene';
const newRegion=(points,type='Building',title='New hotspot')=>({id:uid(),title,type,description:'',area:'',bhk:'',balcony:'',builtUp:'',view:'',status:'',targetSceneId:'',points:clone(points)});
function checkpoint(){if(!scene)return;undo.push({sceneId:scene.id,regions:clone(scene.regions),selected});if(undo.length>60)undo.shift();redo=[];updateHistory()}
function updateHistory(){$('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length}
function changed(){dirty=true;editRevision++;status('Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveProject().catch(()=>{}),500)}
function saveProject(){
  if(!project.scenes.length){clearTimeout(saveTimer);saveQueue=saveQueue.catch(()=>{}).then(()=>YetbuiltStore.remove(project.id));return saveQueue.then(()=>{dirty=false;status('Add a render to begin')}).catch(()=>status('Storage unavailable'))}
  clearTimeout(saveTimer);
  const snapshot=clone(project),revision=++saveRevision,edits=editRevision;
  saveQueue=saveQueue.catch(()=>{}).then(()=>YetbuiltStore.save(snapshot)).then(()=>{
    if(revision===saveRevision&&edits===editRevision&&snapshot.id===project.id){dirty=false;status('Saved in this browser')}
  }).catch(error=>{status('Storage unavailable · Export your project');throw error});
  return saveQueue;
}
function normalizeProject(p){
  if(Array.isArray(p.scenes))return {...p,brochure:p.brochure||null,startSceneId:p.startSceneId||p.scenes[0]?.id||null,scenes:p.scenes.map(s=>({...s,gallery:s.gallery||[],regions:(s.regions||[]).map(r=>({...r,targetSceneId:r.targetSceneId||'',bhk:r.bhk||''}))}))};
  const id=uid();
  return {id:p.id||uid(),title:p.title||'Untitled project',description:'',brochure:null,startSceneId:id,scenes:[{id,title:p.title||'Overview',type:'Overview',description:'',image:p.image,width:p.width,height:p.height,gallery:[],regions:(p.regions||[]).map(r=>({...r,targetSceneId:'',bhk:''}))}]};
}
function validProject(p){
  if(!p||typeof p.title!=='string'||p.title.length>80)return false;
  if(p.brochure&&(!p.brochure.name||typeof p.brochure.name!=='string'||typeof p.brochure.data!=='string'||!/^data:application\/pdf;base64,/.test(p.brochure.data)))return false;
  const scenes=Array.isArray(p.scenes)?p.scenes:[p];
  if(!scenes.length||scenes.length>100)return false;
  let regions=0;
  return scenes.every(s=>{
    if(!s||typeof s.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(s.image)||!Array.isArray(s.regions))return false;
    if(typeof s.title!=='string'||s.title.length>80)return false;
    if(s.gallery&&!Array.isArray(s.gallery))return false;
    if(s.gallery?.length>60||s.gallery?.some(g=>!g||typeof g.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(g.image)))return false;
    regions+=s.regions.length;
    return s.regions.every(r=>r&&typeof r.title==='string'&&r.title.length<=80&&typeof r.type==='string'&&r.type.length<=40&&Array.isArray(r.points)&&r.points.length>=3&&r.points.length<=300&&r.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
  })&&regions<=5000;
}
function setPanel(next){panel=next;$$('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===panel)));$('#scene-properties').hidden=panel!=='scene';$('#hotspot-properties').hidden=panel!=='hotspots'}
function renderRail(){
  $('#scene-count').textContent=project.scenes.length;
  const count=project.scenes.reduce((n,s)=>n+s.regions.length,0);
  $('#project-progress').textContent=project.scenes.length+' scene'+(project.scenes.length===1?'':'s')+' · '+count+' hotspot'+(count===1?'':'s');
  $('#scene-list').innerHTML=project.scenes.map((s,i)=>'<button class="scene-card '+(scene?.id===s.id?'selected':'')+'" data-scene="'+esc(s.id)+'" aria-pressed="'+(scene?.id===s.id)+'"><img src="'+s.image+'" alt=""><span><small>'+esc(s.type||'Scene')+' · '+String(i+1).padStart(2,'0')+(project.startSceneId===s.id?' · START':'')+'</small><strong>'+esc(s.title)+'</strong><em>'+s.regions.length+' hotspot'+(s.regions.length===1?'':'s')+'</em></span></button>').join('');
  $('#scene-counter').textContent=scene?project.scenes.indexOf(scene)+1+' / '+project.scenes.length:'';
}
function view(){
  if(!scene)return;
  const w=scene.width/zoom,h=scene.height/zoom;
  viewport=[(scene.width-w)/2,(scene.height-h)/2,w,h];svg.setAttribute('viewBox',viewport.join(' '));
  $('#fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';renderDrawing();
}
function handleRadius(){return Math.max(3,viewport[2]/Math.max(drawing.clientWidth,1)*6)}
function point(event,clamp=true){
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const normalized=[p.x/scene.width,p.y/scene.height];
  return clamp?normalized.map(v=>Math.max(0,Math.min(1,v))):normalized;
}
function snap(p){return $('#edge-assist').checked?geom.snap(p,edges):p}
function handles(points,draft=false){return points.map((p,i)=>'<circle data-handle="'+i+'" '+(draft?'data-draft="true"':'')+' cx="'+p[0]*scene.width+'" cy="'+p[1]*scene.height+'" r="'+handleRadius()+'"/>').join('')}
function renderDrawing(){
  if(!scene)return;
  $('#region-layer').innerHTML=scene.regions.map(r=>'<path tabindex="0" role="button" aria-label="'+esc(r.title)+'" data-region="'+esc(r.id)+'" class="'+(r.id===selected?'selected':'')+'" d="'+geom.roundedPath(r.points,scene.width,scene.height,5)+'"/>').join('');
  const draft=floorDraft||sketch,tag=floorDraft||drag?.kind==='box'?'polygon':'polyline';
  $('#draft-layer').innerHTML=draft.length?'<'+tag+' points="'+draft.map(p=>p[0]*scene.width+','+p[1]*scene.height).join(' ')+'"/>'+(!floorDraft&&tool==='outline'?draft.map(p=>'<circle cx="'+p[0]*scene.width+'" cy="'+p[1]*scene.height+'" r="'+handleRadius()*.7+'"/>').join(''):''):'';
  $('#handle-layer').innerHTML=floorDraft?handles(floorDraft,true):(tool==='select'&&current()?handles(current().points):'');
  drawing.dataset.tool=tool;
}
function renderInspector(){
  $('#region-count').textContent=scene?.regions.length||0;
  $('#empty-scene').hidden=!!scene;$('#scene-fields').hidden=!scene;
  if(!scene){$('#region-list').innerHTML='';$('#properties').hidden=true;return}
  $('#scene-title').value=scene.title;$('#scene-type').value=scene.type||'Overview';$('#scene-description').value=scene.description||'';
  $('#set-start').disabled=project.startSceneId===scene.id;$('#set-start').textContent=project.startSceneId===scene.id?'Opening scene':'Set as opening scene';
  $('#move-scene-up').disabled=project.scenes.indexOf(scene)===0;$('#move-scene-down').disabled=project.scenes.indexOf(scene)===project.scenes.length-1;
  $('#gallery-count').textContent=scene.gallery.length;
  $('#gallery-list').innerHTML=scene.gallery.length?scene.gallery.map(g=>'<div class="gallery-item" data-gallery="'+esc(g.id)+'"><img src="'+g.image+'" alt=""><input aria-label="View name" maxlength="80" value="'+esc(g.title)+'"><button aria-label="Remove view" title="Remove view" data-remove-gallery="'+esc(g.id)+'">×</button></div>').join(''):'<p class="empty-gallery">Add interior angles, balcony views or amenity renders.</p>';
  $('#region-list').innerHTML=scene.regions.map(r=>'<button class="'+(selected===r.id?'selected':'')+'" data-select="'+esc(r.id)+'"><span></span><em>'+esc(r.title||'Untitled hotspot')+'</em><small>'+esc(r.type)+'</small></button>').join('');
  const r=current();$('#properties').hidden=!r;$('#panel-help').hidden=!!r;$('#clear-selection').hidden=!r;
  if(r){
    for(const [key,id] of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area'],['bhk','region-bhk'],['balcony','region-balcony'],['builtUp','region-built-up'],['view','region-view'],['status','region-status']])$('#'+id).value=r[key]??'';
    $('#region-target').innerHTML='<option value="">Details only</option>'+project.scenes.filter(s=>s.id!==scene.id).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.title)+'</option>').join('');
    $('#region-target').value=r.targetSceneId||'';
    $('#apply-target-floors').hidden=r.type!=='Floor'||!r.targetSceneId;
  }
}
function render(){
  const loaded=!!scene;
  $('#drawing-tools').hidden=!loaded;$('#zoom-controls').hidden=!loaded;svg.toggleAttribute('hidden',!loaded);$('#drop-zone').hidden=loaded;$('#save').disabled=!loaded;
  $('#attach-brochure').textContent=project.brochure?'Replace brochure PDF':'Attach brochure PDF';$('#remove-brochure').hidden=!project.brochure;
  $('#workspace-title').textContent=scene?.title||'Start with a render';$('#scene-crumb').textContent=scene?(scene.type||'SCENE').toUpperCase():'NEW PROJECT';
  $$('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===tool)));
  $('#sketch-actions').hidden=!(sketch.length||floorDraft);$('#floor-settings').hidden=!floorDraft;
  $('#finish').textContent=floorDraft?'Create floors':'Finish outline';$('#finish').disabled=!floorDraft&&sketch.length<3;
  $('#sketch-label').textContent=floorDraft?'Adjust the four corners':'Drawing an outline';
  const hints={select:'Select a hotspot to edit it. Drag a corner to refine its outline.',box:'Drag over any building, shop or amenity to create a hotspot.',outline:'Tap around the edge. Press Enter or double-click to finish. Escape cancels.',smart:'Drag a close box around an object. Review and refine the edge-assisted outline.',floors:'Drag over a facade, adjust four corners, and let Studio find the floor edges.'};
  $('#draw-hint').textContent=loaded?hints[tool]:'Each image becomes a scene. Draw hotspots to connect them.';
  renderRail();renderDrawing();renderInspector();updateHistory();setPanel(panel);
}
function box(a,b){const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),xx=Math.max(a[0],b[0]),yy=Math.max(a[1],b[1]);return [[x,y],[xx,y],[xx,yy],[x,yy]]}
function addRegion(points,type,title){
  if(scene.regions.length>=500){status('This scene has reached 500 hotspots.');return}
  checkpoint();const r=newRegion(points,type,title);scene.regions.push(r);selected=r.id;sketch=[];floorDraft=null;tool='select';panel='hotspots';changed();render();
}
function finish(){
  if(floorDraft){
    const [a,b,c,d]=floorDraft;
    const area=Math.abs(floorDraft.reduce((sum,p,i)=>{const q=floorDraft[(i+1)%4];return sum+p[0]*q[1]-q[0]*p[1]},0)/2);
    if(area<.0001){status('Spread the corners across the facade.');return}
    const count=Math.max(1,Math.min(100,Math.floor(Number($('#floor-count').value)||20)));
    if(scene.regions.length+count>500){status('Reduce the floor count to stay within 500 hotspots.');return}
    checkpoint();const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    const levels=($('#auto-floors').checked?geom.detectLevels?.(floorDraft,edges,count):null)||Array.from({length:count+1},(_,i)=>i/count);
    for(let i=0;i<count;i++)scene.regions.push(newRegion([lerp(a,d,levels[i]),lerp(b,c,levels[i]),lerp(b,c,levels[i+1]),lerp(a,d,levels[i+1])],'Floor','Floor '+String(count-i).padStart(2,'0')));
    selected=scene.regions.at(-1).id;floorDraft=null;tool='select';panel='hotspots';changed();render();return;
  }
  if(sketch.length>=3)addRegion(sketch,'Building','Hotspot '+(scene.regions.length+1));
}
svg.addEventListener('pointerdown',e=>{
  if(e.button!==0||!scene)return;e.preventDefault();
  const raw=point(e,false);if(raw.some(v=>v<0||v>1))return;
  const p=point(e),handle=e.target.dataset.handle;svg.setPointerCapture(e.pointerId);
  if(handle!==undefined){drag={kind:'handle',index:Number(handle),draft:!!e.target.dataset.draft,start:p,original:clone(floorDraft||current().points),moved:false};return}
  if(tool==='outline'){
    if(sketch.length>=3&&Math.hypot((p[0]-sketch[0][0])*scene.width,(p[1]-sketch[0][1])*scene.height)<handleRadius()*2){finish();return}
    sketch.push(snap(p));render();return;
  }
  if(['box','smart','floors'].includes(tool)){selected=null;drag={kind:'box',start:p};sketch=box(p,p);render();return}
  const id=e.target.dataset.region;selected=id||null;
  if(id)drag={kind:'move',start:p,original:clone(current().points),moved:false};
  panel=id?'hotspots':panel;render();
});
svg.addEventListener('pointermove',e=>{
  if(!drag)return;const p=point(e);
  if(drag.kind==='box'){sketch=box(drag.start,p);renderDrawing();return}
  if(!drag.moved){if(Math.hypot((p[0]-drag.start[0])*scene.width,(p[1]-drag.start[1])*scene.height)<handleRadius()*.5)return;if(!drag.draft)checkpoint();drag.moved=true}
  const ps=drag.draft?floorDraft:current()?.points;if(!ps)return;
  if(drag.kind==='handle')ps[drag.index]=snap(p);
  else{
    const xs=drag.original.map(p=>p[0]),ys=drag.original.map(p=>p[1]);
    const dx=Math.max(-Math.min(...xs),Math.min(1-Math.max(...xs),p[0]-drag.start[0]));
    const dy=Math.max(-Math.min(...ys),Math.min(1-Math.max(...ys),p[1]-drag.start[1]));
    current().points=drag.original.map(p=>[p[0]+dx,p[1]+dy]);
  }
  renderDrawing();
});
function endDrag(e){
  if(!drag)return;const ended=drag;drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
  if(ended.kind==='box'){
    const ps=sketch;sketch=[];
    if((ps[1][0]-ps[0][0])*scene.width<6||(ps[2][1]-ps[0][1])*scene.height<6){render();return}
    if(tool==='floors'){floorDraft=ps;render();return}
    addRegion(tool==='smart'&&edges?geom.outline(ps,edges):ps,'Building','Hotspot '+(scene.regions.length+1));
  }else if(ended.moved&&!ended.draft){changed();render()}
}
svg.addEventListener('pointerup',endDrag);
svg.addEventListener('pointercancel',e=>{if(drag?.moved){if(drag.draft)floorDraft=drag.original;else if(current())current().points=drag.original}drag=null;sketch=[];render()});
svg.addEventListener('dblclick',e=>{if(tool==='outline'){e.preventDefault();if(sketch.length>1)sketch.pop();finish()}});
function historyStep(back){
  if(sketch.length){sketch.pop();render();return}
  const from=back?undo:redo,to=back?redo:undo;if(!from.length)return;
  to.push({sceneId:scene.id,regions:clone(scene.regions),selected});
  const state=from.pop();if(state.sceneId!==scene.id)return;
  scene.regions=state.regions;selected=state.selected;sketch=[];floorDraft=null;changed();render();
}
async function selectScene(id){
  const next=project.scenes.find(s=>s.id===id);if(!next)return;
  const revision=++imageRevision,image=new Image();image.src=next.image;
  try{await image.decode()}catch{status('This render could not be opened.');return}
  if(revision!==imageRevision)return;
  scene=next;scene.width=image.naturalWidth;scene.height=image.naturalHeight;scene.gallery||=[];
  edges=geom.imageEdges(image);selected=null;sketch=[];floorDraft=null;drag=null;undo=[];redo=[];tool='select';panel='scene';zoom=1;
  $('#render-image').setAttribute('href',scene.image);$('#render-image').setAttribute('width',scene.width);$('#render-image').setAttribute('height',scene.height);
  view();render();
}
async function imageFromFile(file){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>35*1024*1024)throw Error('Choose a JPG, PNG or WebP under 35 MB.');
  const url=URL.createObjectURL(file),image=new Image();image.src=url;
  try{
    await image.decode();const scale=Math.min(1,3840/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    return {image:canvas.toDataURL('image/webp',.9),width:canvas.width,height:canvas.height};
  }finally{URL.revokeObjectURL(url)}
}
function sceneType(name,index,link){
  const source=link&&project.scenes.find(s=>s.id===link.sceneId)?.regions.find(r=>r.id===link.regionId);
  const connected={Building:'Building',Floor:'Floor plan',Residence:'Interior',Shop:'Commercial',Amenity:'Amenity',View:'Interior'}[source?.type];
  if(connected)return connected;
  if(!index)return 'Overview';
  if(/floor|plan|layout/i.test(name))return 'Floor plan';
  if(/bed|living|kitchen|interior|suite|room|balcony/i.test(name))return 'Interior';
  if(/pool|garden|gym|spa|court|amenity/i.test(name))return 'Amenity';
  if(/shop|retail|office|commercial/i.test(name))return 'Commercial';
  return 'Building';
}
async function addFiles(files,link=null){
  const list=Array.from(files||[]).filter(f=>f&&f.type.startsWith('image/'));if(!list.length)return;
  if(project.scenes.length+list.length>100){status('A project can contain up to 100 scenes.');return}
  if(sketch.length||floorDraft){status('Finish or cancel the current shape before adding renders.');return}
  let last=null;
  for(const file of list){
    try{
      const data=await imageFromFile(file),s={id:uid(),title:sceneName(file),type:sceneType(file.name,project.scenes.length,link),description:'',...data,gallery:[],regions:[]};
      project.scenes.push(s);project.startSceneId||=s.id;last=s;
      if(project.scenes.length===1&&project.title==='Untitled project'){project.title=s.title;$('#project-title').value=project.title}
      if(link){const source=project.scenes.find(s=>s.id===link.sceneId),r=source?.regions.find(r=>r.id===link.regionId);if(r){r.targetSceneId=s.id;link=null}}
    }catch(error){status(error.message||'This image could not be opened.')}
  }
  if(last){await selectScene(last.id);changed()}
}
async function openProject(raw){
  const p=normalizeProject(raw);project=p;$('#project-title').value=p.title;
  if(p.scenes.length)await selectScene(p.startSceneId||p.scenes[0].id);
  else{scene=null;render()}
  dirty=false;status('Saved in this browser');
}
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function slug(s){return s.replace(/[^a-z0-9_-]/gi,'-').replace(/-+/g,'-')||'yetbuilt'}
$('#scene-list').onclick=e=>{const b=e.target.closest('[data-scene]');if(b)selectScene(b.dataset.scene)};
$$('[data-panel]').forEach(b=>b.onclick=()=>setPanel(b.dataset.panel));
$$('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;sketch=[];floorDraft=null;drag=null;render()});
$('#region-list').onclick=e=>{const b=e.target.closest('[data-select]');if(!b)return;selected=b.dataset.select;tool='select';sketch=[];floorDraft=null;render()};
$('#undo').onclick=()=>historyStep(true);$('#redo').onclick=()=>historyStep(false);
$('#finish').onclick=finish;$('#cancel').onclick=()=>{sketch=[];floorDraft=null;render()};
$('#clear-selection').onclick=()=>{selected=null;render()};
$('#project-title').oninput=e=>{project.title=e.target.value;changed()};
for(const [key,id] of [['title','scene-title'],['type','scene-type'],['description','scene-description']]){
  $('#'+id).oninput=e=>{if(!scene)return;scene[key]=e.target.value;changed();if(key==='title'){renderRail();$('#workspace-title').textContent=scene.title}};
}
for(const [key,id] of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area'],['bhk','region-bhk'],['balcony','region-balcony'],['builtUp','region-built-up'],['view','region-view'],['status','region-status'],['targetSceneId','region-target']]){
  $('#'+id).onfocus=()=>{if(current())checkpoint()};
  $('#'+id).oninput=e=>{const r=current();if(!r)return;r[key]=e.target.value;changed();if(key==='title'){renderDrawing();renderInspector()}else if(key==='type'||key==='targetSceneId'){renderInspector()}};
}
$('#delete-region').onclick=()=>{if(!current())return;checkpoint();scene.regions=scene.regions.filter(r=>r.id!==selected);selected=null;changed();render()};
$('#duplicate-region').onclick=()=>{const r=current();if(!r||scene.regions.length>=500)return;checkpoint();const copy=clone(r);copy.id=uid();copy.title=(r.title+' copy').slice(0,80);copy.points=copy.points.map(p=>[Math.min(1,p[0]+.015),Math.min(1,p[1]+.015)]);scene.regions.push(copy);selected=copy.id;changed();render()};
$('#apply-target-floors').onclick=()=>{const r=current();if(!r||r.type!=='Floor'||!r.targetSceneId)return;checkpoint();scene.regions.filter(x=>x.type==='Floor').forEach(x=>x.targetSceneId=r.targetSceneId);changed();render()};
$('#duplicate-scene').onclick=async()=>{
  if(!scene||project.scenes.length>=100)return;
  const s=clone(scene);s.id=uid();s.title=(scene.title+' copy').slice(0,80);s.regions=s.regions.map(r=>({...r,id:uid()}));
  project.scenes.splice(project.scenes.indexOf(scene)+1,0,s);await selectScene(s.id);changed();
};
$('#set-start').onclick=()=>{if(!scene)return;project.startSceneId=scene.id;changed();render()};
function moveScene(delta){if(!scene)return;const i=project.scenes.indexOf(scene),j=i+delta;if(j<0||j>=project.scenes.length)return;project.scenes.splice(i,1);project.scenes.splice(j,0,scene);changed();render()}
$('#move-scene-up').onclick=()=>moveScene(-1);$('#move-scene-down').onclick=()=>moveScene(1);
$('#delete-scene').onclick=async()=>{
  if(!scene||!confirm('Delete this scene and its hotspots?'))return;
  const id=scene.id;project.scenes=project.scenes.filter(s=>s.id!==id);
  project.scenes.forEach(s=>s.regions.forEach(r=>{if(r.targetSceneId===id)r.targetSceneId=''}));
  if(project.startSceneId===id)project.startSceneId=project.scenes[0]?.id||null;
  scene=null;if(project.scenes.length)await selectScene(project.scenes[0].id);else render();changed();
};
$('#gallery-list').oninput=e=>{const item=e.target.closest('[data-gallery]');if(!item||!scene)return;const g=scene.gallery.find(g=>g.id===item.dataset.gallery);if(g){g.title=e.target.value;changed()}};
$('#gallery-list').onclick=e=>{const b=e.target.closest('[data-remove-gallery]');if(!b||!scene)return;scene.gallery=scene.gallery.filter(g=>g.id!==b.dataset.removeGallery);changed();renderInspector()};
$('#zoom-in').onclick=()=>{zoom=Math.min(4,zoom+.25);view()};$('#zoom-out').onclick=()=>{zoom=Math.max(1,zoom-.25);view()};$('#fit').onclick=()=>{zoom=1;view()};
new ResizeObserver(()=>{if(scene)renderDrawing()}).observe(drawing);
$('#choose-image').onclick=()=>$('#image-file').click();$('#add-scene').onclick=()=>$('#image-file').click();
$('#image-file').onchange=async e=>{await addFiles(e.target.files);e.target.value=''};
$('#add-linked-scene').onclick=()=>{if(!current())return;pendingLink={sceneId:scene.id,regionId:selected};$('#linked-file').click()};
$('#linked-file').onchange=async e=>{await addFiles(e.target.files,pendingLink);pendingLink=null;e.target.value=''};
$('#replace-image').onclick=()=>$('#replace-file').click();
$('#replace-file').onchange=async e=>{if(!scene||!e.target.files[0])return;try{const data=await imageFromFile(e.target.files[0]);Object.assign(scene,data);await selectScene(scene.id);changed()}catch(error){status(error.message)}e.target.value=''};
$('#add-gallery').onclick=()=>$('#gallery-file').click();
async function addGalleryFiles(files){if(!scene)return;let added=false;for(const file of files){if(scene.gallery.length>=60){status('A scene can contain up to 60 extra views.');break}try{const data=await imageFromFile(file);scene.gallery.push({id:uid(),title:sceneName(file),image:data.image});added=true}catch(error){status(error.message)}}if(added){changed();renderInspector()}}
$('#gallery-file').onchange=async e=>{await addGalleryFiles(e.target.files);e.target.value=''};
let enterCount=0;
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();if(e.target.closest('.canvas-workspace'))return;const files=Array.from(e.dataTransfer.files);if(!files.length)return;if(files[0].name.toLowerCase().endsWith('.json'))importFile(files[0]);else if(e.target.closest('#studio-panel')&&scene)addGalleryFiles(files);else addFiles(files)});
$('.canvas-workspace').addEventListener('dragenter',e=>{if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();enterCount++;$('#drop-overlay').hidden=false});
$('.canvas-workspace').addEventListener('dragleave',()=>{enterCount--;if(enterCount<=0){enterCount=0;$('#drop-overlay').hidden=true}});
$('.canvas-workspace').addEventListener('drop',e=>{e.preventDefault();enterCount=0;$('#drop-overlay').hidden=true;addFiles(e.dataTransfer.files)});
$('#export').onclick=()=>{$('#file-menu').open=false;if(!project.scenes.length){status('Add a render first.');return}download(slug(project.title)+'.json',new Blob([JSON.stringify({...project,schema:'yetbuilt/2'},null,2)],{type:'application/json'}))};
$('#download-viewer').onclick=()=>{$('#file-menu').open=false;if(!project.scenes.length){status('Add a render first.');return}YetbuiltExport.download(project)};
$('#attach-brochure').onclick=()=>{$('#file-menu').open=false;$('#brochure-file').click()};
$('#brochure-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(!/\.pdf$/i.test(file.name)||file.size>25*1024*1024){status('Choose a PDF under 25 MB.');e.target.value='';return}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});project.brochure={name:file.name.slice(0,120),data:data.replace(/^data:[^;]*;base64,/, 'data:application/pdf;base64,')};changed();render()}catch{status('This brochure could not be opened.')}e.target.value=''};
$('#remove-brochure').onclick=()=>{$('#file-menu').open=false;project.brochure=null;changed();render()};
$('#import').onclick=()=>{$('#file-menu').open=false;$('#import-file').click()};
async function importFile(file){if(!file)return;try{if(file.size>180*1024*1024)throw Error('size');const p=JSON.parse(await file.text());if(!validProject(p))throw Error('format');await saveProject();await openProject({...p,id:uid()});changed()}catch{status('Choose a valid Yetbuilt project export under 180 MB.')}}
$('#import-file').onchange=async e=>{await importFile(e.target.files[0]);e.target.value=''};
$('#save').onclick=async()=>{if(sketch.length||floorDraft){status('Finish or cancel the current shape before previewing.');return}try{await saveProject();location.href='index.html#custom/'+encodeURIComponent(project.id)}catch{}};
$('#library').onclick=async()=>{
  try{await saveProject();const all=await YetbuiltStore.all();
    $('#saved-views').innerHTML=all.length?all.map(p=>'<div class="saved-card" data-id="'+esc(p.id)+'"><button data-open="'+esc(p.id)+'"><img src="'+(p.scenes?.[0]?.image||p.image)+'" alt=""><strong>'+esc(p.title)+'</strong><small>'+(p.scenes?.length||1)+' scene'+((p.scenes?.length||1)===1?'':'s')+'</small></button><button class="danger" data-remove="'+esc(p.id)+'" aria-label="Delete '+esc(p.title)+'">Delete</button></div>').join(''):'<p>No saved projects yet.</p>';
    $('#library-dialog').showModal();
    $('#saved-views').onclick=async e=>{const remove=e.target.closest('[data-remove]'),open=e.target.closest('[data-open]');if(remove){if(!confirm('Delete this saved project?'))return;await YetbuiltStore.remove(remove.dataset.remove);remove.closest('.saved-card').remove();return}if(open){const p=all.find(p=>p.id===open.dataset.open);if(p){await openProject(p);$('#library-dialog').close()}}};
  }catch{status('Browser storage is unavailable. Export your current work.')}
};
$('#close-library').onclick=()=>$('#library-dialog').close();
$('#guide').onclick=()=>$('#guide-dialog').showModal();$('#close-guide').onclick=()=>$('#guide-dialog').close();
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return;
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&key==='z'){e.preventDefault();historyStep(!e.shiftKey);return}
  if(e.key==='Escape'){sketch=[];floorDraft=null;drag=null;render()}
  if(e.key==='Enter'&&sketch.length>=3){e.preventDefault();finish()}
  if((e.key==='Delete'||e.key==='Backspace')&&e.target.closest('#drawing')){e.preventDefault();$('#delete-region').click()}
  if(e.target.dataset.region&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selected=e.target.dataset.region;tool='select';panel='hotspots';render()}
  const shortcuts={v:'select',b:'box',p:'outline'};if(shortcuts[key]&&!e.ctrlKey&&!e.metaKey){tool=shortcuts[key];sketch=[];floorDraft=null;render()}
});
window.addEventListener('beforeunload',e=>{if(dirty||sketch.length||floorDraft){e.preventDefault();e.returnValue=''}});
(async()=>{const id=new URLSearchParams(location.search).get('project');if(id)try{const p=(await YetbuiltStore.all()).find(x=>x.id===id);if(p)await openProject(p);else status('Project not found in this browser')}catch{status('Storage unavailable · Import a project export')}render()})();
