'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const geom=YetbuiltGeometry;
let project={id:crypto.randomUUID(),title:'Untitled view',image:'',width:0,height:0,regions:[]};
let selected=null,tool='select',sketch=[],floorDraft=null,drag=null,edges=null,zoom=1,viewport=[0,0,1,1],dirty=false;
let undo=[],redo=[],saveTimer,saveQueue=Promise.resolve(),saveRevision=0,imageRevision=0,editRevision=0;
const svg=$('#drawing-svg'),drawing=$('#drawing');
const status=t=>$('#save-state').textContent=t;
const clone=p=>structuredClone(p);
const current=()=>project.regions.find(r=>r.id===selected);
function checkpoint(){
  undo.push({regions:clone(project.regions),selected});
  if(undo.length>60)undo.shift();
  redo=[];updateHistory();
}
function updateHistory(){$('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length}
function changed(){
  dirty=true;editRevision++;status('Saving…');clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>saveProject().catch(()=>{}),450);
}
function saveProject(){
  if(!project.image)return Promise.resolve();
  clearTimeout(saveTimer);
  const snapshot=clone(project),revision=++saveRevision,edits=editRevision;
  saveQueue=saveQueue.catch(()=>{}).then(()=>YetbuiltStore.save(snapshot)).then(()=>{
    if(revision===saveRevision&&edits===editRevision&&snapshot.id===project.id){dirty=false;status('Saved in this browser')}
  }).catch(error=>{status('Storage unavailable · Export to keep your work');throw error});
  return saveQueue;
}
function validProject(p){
  const text=(v,n)=>typeof v==='string'&&v.length<=n;
  return p && text(p.title,80) && typeof p.image==='string' && /^data:image[/](png|jpeg|webp);base64,/.test(p.image) && Array.isArray(p.regions)&&p.regions.length<=500 && p.regions.every(r=>r&&text(r.title,80)&&text(r.type,40)&&text(r.description,1000)&&text(r.area,100)&&Array.isArray(r.points)&&r.points.length>=3&&r.points.length<=300&&r.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
}
function newRegion(points,type='Building',title='New region'){
  return {id:crypto.randomUUID(),title,type,description:'',area:'',points:clone(points)};
}
function addRegion(points,type,title){
  if(project.regions.length>=500){status('This view has reached 500 regions.');return}
  checkpoint();const r=newRegion(points,type,title);project.regions.push(r);selected=r.id;
  sketch=[];floorDraft=null;tool='select';changed();render();
}
function view(){
  const w=project.width/zoom,h=project.height/zoom;
  viewport=[(project.width-w)/2,(project.height-h)/2,w,h];
  svg.setAttribute('viewBox',viewport.join(' '));
  $('#fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';
  renderDrawing();
}
function handleRadius(){return Math.max(3,viewport[2]/Math.max(drawing.clientWidth,1)*5)}
function point(event,clamp=true){
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const normalized=[p.x/project.width,p.y/project.height];
  return clamp?normalized.map(v=>Math.max(0,Math.min(1,v))):normalized;
}
function snap(p){return $('#edge-assist').checked?geom.snap(p,edges):p}
function handles(points,draft=false){
  return points.map((p,i)=>'<circle data-handle="'+i+'" '+(draft?'data-draft="true"':'')+' cx="'+p[0]*project.width+'" cy="'+p[1]*project.height+'" r="'+handleRadius()+'"/>').join('');
}
function renderDrawing(){
  if(!project.image)return;
  $('#region-layer').innerHTML=project.regions.map(r=>'<path tabindex="0" role="button" aria-label="'+esc(r.title)+'" data-region="'+r.id+'" class="'+(r.id===selected?'selected':'')+'" d="'+geom.roundedPath(r.points,project.width,project.height,3)+'"/>').join('');
  const draft=floorDraft||sketch;
  const tag=floorDraft||drag?.kind==='box'?'polygon':'polyline';
  $('#draft-layer').innerHTML=draft.length?'<'+tag+' points="'+draft.map(p=>p[0]*project.width+','+p[1]*project.height).join(' ')+'"/>'+(!floorDraft&&tool==='outline'?draft.map(p=>'<circle cx="'+p[0]*project.width+'" cy="'+p[1]*project.height+'" r="'+handleRadius()*.65+'"/>').join(''):''):'';
  $('#handle-layer').innerHTML=floorDraft?handles(floorDraft,true):(tool==='select'&&current()?handles(current().points):'');
  drawing.dataset.tool=tool;
}
function renderPanel(){
  $('#region-count').textContent=project.regions.length;
  $('#region-list').innerHTML=project.regions.map(r=>'<button class="'+(selected===r.id?'selected':'')+'" data-select="'+r.id+'"><span></span><em>'+esc(r.title||'Untitled region')+'</em></button>').join('');
  const r=current();
  $('#properties').hidden=!r;
  $('#panel-help').hidden=!!r;
  $('#clear-selection').hidden=!r;
  for(const [key,id]of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area']])$('#'+id).value=r?r[key]:'';
}
function render(){
  const loaded=!!project.image;
  $('#drawing-tools').hidden=!loaded;$('#studio-panel').hidden=!loaded;$('#zoom-controls').hidden=!loaded;
  svg.toggleAttribute('hidden',!loaded);$('#drop-zone').hidden=loaded;$('#save').disabled=!loaded;
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool));
  $('#sketch-actions').hidden=!(sketch.length||floorDraft);
  $('#floor-settings').hidden=!floorDraft;
  $('#finish').textContent=floorDraft?'Create floors':'Finish outline';
  $('#finish').disabled=!floorDraft&&sketch.length<3;
  $('#sketch-label').textContent=floorDraft?'Adjust the four corners':'Drawing an outline';
  const hints={
    select:'Select a shape to edit it. Drag a corner to refine its outline.',
    box:'Drag over any building, shop or amenity to create a region.',
    outline:'Click around the edge. Press Enter or double-click to finish. Escape cancels.',
    smart:'Drag a close box around the object. Its outline follows nearby contrast edges. Review and adjust the handles.',
    floors:'Drag over the facade, adjust its four corners, then choose Create floors.'
  };
  $('#draw-hint').textContent=loaded?hints[tool]:'Everything saves in this browser. Export a project to take it with you.';
  renderDrawing();renderPanel();updateHistory();
}
function box(a,b){
  const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),xx=Math.max(a[0],b[0]),yy=Math.max(a[1],b[1]);
  return [[x,y],[xx,y],[xx,yy],[x,yy]];
}
function finish(){
  if(floorDraft){
    const [a,b,c,d]=floorDraft;
    const area=Math.abs(floorDraft.reduce((sum,p,i)=>{const q=floorDraft[(i+1)%4];return sum+p[0]*q[1]-q[0]*p[1]},0)/2);
    if(area<.0001){status('Spread the corners across the facade.');return}
    const count=Math.max(1,Math.min(100,Math.floor(Number($('#floor-count').value)||20)));
    if(project.regions.length+count>500){status('Reduce the floor count to stay within 500 regions.');return}
    checkpoint();
    const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    for(let i=0;i<count;i++)project.regions.push(newRegion([lerp(a,d,i/count),lerp(b,c,i/count),lerp(b,c,(i+1)/count),lerp(a,d,(i+1)/count)],'Floor','Floor '+(count-i)));
    selected=project.regions.at(-1).id;floorDraft=null;tool='select';changed();render();return;
  }
  if(sketch.length>=3)addRegion(sketch,'Building','Region '+(project.regions.length+1));
}
svg.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();
  const raw=point(e,false);
  if(raw.some(v=>v<0||v>1))return;
  const p=point(e),handle=e.target.dataset.handle;
  svg.setPointerCapture(e.pointerId);
  if(handle!==undefined){
    drag={kind:'handle',index:Number(handle),draft:!!e.target.dataset.draft,start:p,original:clone(floorDraft||current().points),moved:false};return;
  }
  if(tool==='outline'){
    if(sketch.length>=3&&Math.hypot((p[0]-sketch[0][0])*project.width,(p[1]-sketch[0][1])*project.height)<handleRadius()*2){finish();return}
    sketch.push(snap(p));render();return;
  }
  if(['box','smart','floors'].includes(tool)){
    selected=null;drag={kind:'box',start:p};sketch=box(p,p);render();return;
  }
  const id=e.target.dataset.region;
  selected=id||null;
  if(id)drag={kind:'move',start:p,original:clone(current().points),moved:false};
  render();
});
svg.addEventListener('pointermove',e=>{
  if(!drag)return;
  const p=point(e);
  if(drag.kind==='box'){sketch=box(drag.start,p);renderDrawing();return}
  if(!drag.moved){
    if(Math.hypot((p[0]-drag.start[0])*project.width,(p[1]-drag.start[1])*project.height)<handleRadius()*.5)return;
    if(!drag.draft)checkpoint();drag.moved=true;
  }
  const ps=drag.draft?floorDraft:current()?.points;
  if(!ps)return;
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
  if(!drag)return;
  const ended=drag;drag=null;
  if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
  if(ended.kind==='box'){
    const ps=sketch;sketch=[];
    if((ps[1][0]-ps[0][0])*project.width<6||(ps[2][1]-ps[0][1])*project.height<6){render();return}
    if(tool==='floors'){floorDraft=ps;render();return}
    addRegion(tool==='smart'&&edges?geom.outline(ps,edges):ps,'Building','Region '+(project.regions.length+1));
  }else if(ended.moved&&!ended.draft){changed();render()}
}
svg.addEventListener('pointerup',endDrag);
svg.addEventListener('pointercancel',e=>{if(drag?.moved){if(drag.draft)floorDraft=drag.original;else if(current())current().points=drag.original}drag=null;sketch=[];render()});
svg.addEventListener('dblclick',e=>{if(tool==='outline'){e.preventDefault();if(sketch.length>1)sketch.pop();finish()}});
$('#region-list').onclick=e=>{
  const b=e.target.closest('[data-select]');if(!b)return;
  selected=b.dataset.select;tool='select';sketch=[];floorDraft=null;render();
};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;sketch=[];floorDraft=null;drag=null;render()});
function historyStep(back){
  if(sketch.length){sketch.pop();render();return}
  const from=back?undo:redo,to=back?redo:undo;
  if(!from.length)return;
  to.push({regions:clone(project.regions),selected});
  const state=from.pop();project.regions=state.regions;selected=state.selected;sketch=[];floorDraft=null;changed();render();
}
$('#undo').onclick=()=>historyStep(true);$('#redo').onclick=()=>historyStep(false);
$('#finish').onclick=finish;
$('#cancel').onclick=()=>{sketch=[];floorDraft=null;render()};
$('#clear-selection').onclick=()=>{selected=null;render()};
$('#project-title').oninput=e=>{project.title=e.target.value;changed()};
for(const [key,id]of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area']]){
  $('#'+id).onfocus=()=>{if(current())checkpoint()};
  $('#'+id).oninput=e=>{
    if(!current())return;current()[key]=e.target.value;changed();
    if(key==='title'){
      const b=document.querySelector('[data-select="'+selected+'"]');
      if(b){b.querySelector('em').textContent=e.target.value;renderDrawing()}
    }
  };
}
function deleteRegion(){
  if(!current())return;checkpoint();project.regions=project.regions.filter(r=>r.id!==selected);selected=null;changed();render();
}
$('#delete-region').onclick=deleteRegion;
$('#zoom-in').onclick=()=>{zoom=Math.min(4,zoom+.25);view()};
$('#zoom-out').onclick=()=>{zoom=Math.max(1,zoom-.25);view()};
$('#fit').onclick=()=>{zoom=1;view()};
new ResizeObserver(()=>{if(project.image)renderDrawing()}).observe(drawing);
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return;
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&key==='z'){e.preventDefault();historyStep(!e.shiftKey);return}
  if(e.key==='Escape'){sketch=[];floorDraft=null;drag=null;render()}
  if(e.key==='Enter'&&sketch.length>=3){e.preventDefault();finish()}
  if((e.key==='Delete'||e.key==='Backspace')&&e.target.closest('#drawing')){e.preventDefault();deleteRegion()}
  if(e.target.dataset.region&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selected=e.target.dataset.region;tool='select';render()}
  const shortcuts={v:'select',b:'box',p:'outline'};
  if(shortcuts[key]&&!e.ctrlKey&&!e.metaKey){tool=shortcuts[key];sketch=[];floorDraft=null;render()}
});
async function openProject(p){
  const revision=++imageRevision;
  const image=new Image();image.src=p.image;await image.decode();
  const imageEdges=geom.imageEdges(image);
  if(revision!==imageRevision)return;
  project={...p,width:image.naturalWidth,height:image.naturalHeight};
  edges=imageEdges;zoom=1;selected=null;sketch=[];floorDraft=null;undo=[];redo=[];tool='box';
  $('#render-image').setAttribute('href',p.image);$('#render-image').setAttribute('width',project.width);$('#render-image').setAttribute('height',project.height);
  $('#project-title').value=project.title;
  view();render();status('Saved in this browser');
}
async function addImage(file){
  if(!file)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>25*1024*1024){status('Choose a JPG, PNG or WebP under 25 MB.');return}
  if((sketch.length||floorDraft)&&!confirm('Discard the unfinished shape and add this image?'))return;
  try{
    await saveProject();
    const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
    await openProject({id:crypto.randomUUID(),title:file.name.replace(/[.][^.]+$/,'').slice(0,80),image,regions:[]});
    changed();
  }catch{status('Image could not be opened or saved. Export your current work if storage is full.')}
}
$('#choose-image').onclick=()=>$('#image-file').click();
$('#add-image').onclick=()=>{$('#file-menu').open=false;$('#image-file').click()};
$('#image-file').onchange=e=>{addImage(e.target.files[0]);e.target.value=''};
let enterCount=0;
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>e.preventDefault());
$('.canvas-workspace').addEventListener('dragenter',e=>{e.preventDefault();enterCount++;$('#drop-overlay').hidden=false});
$('.canvas-workspace').addEventListener('dragleave',()=>{enterCount--;if(enterCount<=0){enterCount=0;$('#drop-overlay').hidden=true}});
$('.canvas-workspace').addEventListener('drop',e=>{e.preventDefault();enterCount=0;$('#drop-overlay').hidden=true;addImage(e.dataTransfer.files[0])});
$('#export').onclick=()=>{
  $('#file-menu').open=false;
  if(!project.image){status('Add an image first.');return}
  const blob=new Blob([JSON.stringify({...project,schema:'yetbuilt/1'},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=(project.title.replace(/[^a-z0-9_-]/gi,'-')||'yetbuilt')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('#import').onclick=()=>{$('#file-menu').open=false;$('#import-file').click()};
$('#import-file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>40*1024*1024)throw Error('size');
    const p=JSON.parse(await file.text());if(!validProject(p))throw Error('format');
    await saveProject();
    await openProject({...p,id:crypto.randomUUID(),regions:p.regions.map(r=>({...r,id:crypto.randomUUID()}))});
    changed();
  }catch{status('Choose a valid Studio project export under 40 MB.')}
  e.target.value='';
};
$('#save').onclick=async()=>{
  if(sketch.length||floorDraft){status('Finish or cancel the current shape before previewing.');return}
  try{await saveProject();location.href='index.html#custom/'+encodeURIComponent(project.id)}catch{}
};
$('#library').onclick=async()=>{
  try{
    await saveProject();
    const all=await YetbuiltStore.all();
    $('#saved-views').innerHTML=all.length?all.map(p=>'<button data-open="'+esc(p.id)+'"><img src="'+p.image+'" alt=""><span>'+esc(p.title)+'</span></button>').join(''):'<p>Your saved images will appear here.</p>';
    $('#library-dialog').showModal();
    $('#saved-views').onclick=async e=>{
      const b=e.target.closest('[data-open]');if(!b)return;
      try{await openProject(all.find(p=>p.id===b.dataset.open));$('#library-dialog').close()}catch{status('This saved view could not be opened.')}
    };
  }catch{status('Browser storage is unavailable. Export your current work.')}
};
$('#close-library').onclick=()=>$('#library-dialog').close();
window.addEventListener('beforeunload',e=>{if(dirty||sketch.length||floorDraft){e.preventDefault();e.returnValue=''}});
(async()=>{
  const id=new URLSearchParams(location.search).get('project');
  if(id)try{
    const all=await YetbuiltStore.all(),p=all.find(x=>x.id===id);
    if(p)await openProject(p);else status('View not found in this browser');
  }catch{status('Browser storage is unavailable. You can import an exported project.')}
  render();
})();
