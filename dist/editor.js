'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let project={id:crypto.randomUUID(),title:'Untitled Yetbuilt project',image:'',width:0,height:0,regions:[]};
let points=[],selected=null,tool='polygon',dirty=false;
const status=t=>$('#studio-status').textContent=t;
function validProject(p){
  return p && typeof p.title==='string' && p.title.length<=80 && typeof p.image==='string' && /^data:image[/](png|jpeg|webp);base64,/.test(p.image) && Number.isFinite(p.width)&&p.width>0 && Number.isFinite(p.height)&&p.height>0 && Array.isArray(p.regions)&&p.regions.length<=500 && p.regions.every(r=>typeof r.title==='string'&&r.title.length<=80&&typeof r.type==='string'&&typeof r.description==='string'&&typeof r.area==='string'&&Array.isArray(r.points)&&r.points.length>=3&&r.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
}
function render(){
  if(project.image){
    $('#drawing').innerHTML='<svg viewBox="0 0 '+project.width+' '+project.height+'" aria-label="Hotspot drawing canvas"><image href="'+project.image+'" width="'+project.width+'" height="'+project.height+'"/>'+project.regions.map(r=>'<polygon tabindex="0" role="button" aria-label="'+esc(r.title)+'" data-region="'+r.id+'" class="'+(r.id===selected?'selected':'')+'" points="'+r.points.map(p=>p[0]*project.width+','+p[1]*project.height).join(' ')+'"/>').join('')+'<polyline points="'+points.map(p=>p[0]*project.width+','+p[1]*project.height).join(' ')+'"/>'+points.map(p=>'<circle cx="'+p[0]*project.width+'" cy="'+p[1]*project.height+'" r="'+project.width*.003+'"/>').join('')+'</svg>';
  }
  $('#region-count').textContent=project.regions.length;
  $('#region-list').innerHTML=project.regions.map(r=>'<button class="'+(r.id===selected?'selected':'')+'" data-select="'+r.id+'">'+esc(r.title)+'</button>').join('');
  const r=project.regions.find(r=>r.id===selected);
  $('#properties').disabled=!r;
  for(const [key,id] of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area']])$('#'+id).value=r?r[key]:'';
  $('#finish').disabled=points.length<3;
  $('#undo').disabled=!points.length;
}
function region(title,type,ps){return {id:crypto.randomUUID(),title,type,description:'',area:'',points:ps}}
function finish(){
  if(points.length<3)return;
  const r=region('Region '+(project.regions.length+1),'Building',points);
  project.regions.push(r);selected=r.id;points=[];dirty=true;render();
}
$('#drawing').addEventListener('click',e=>{
  const svg=$('#drawing svg');if(!svg)return;
  if(e.target.dataset.region && !points.length){selected=e.target.dataset.region;render();return}
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if(p.x<0||p.y<0||p.x>project.width||p.y>project.height)return;
  points.push([p.x/project.width,p.y/project.height]);
  if(tool==='floors'&&points.length===4){
    const count=Math.max(1,Math.min(100,Math.floor(Number($('#floor-count').value)||20)));
    const [a,b,c,d]=points;
    const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    for(let i=0;i<count;i++)project.regions.push(region('Floor '+(count-i),'Floor',[lerp(a,d,i/count),lerp(b,c,i/count),lerp(b,c,(i+1)/count),lerp(a,d,(i+1)/count)]));
    selected=project.regions.at(-1).id;points=[];dirty=true;
    status(count+' floor regions created. Select any region to edit its details.');
  }
  render();
});
$('#drawing').addEventListener('keydown',e=>{if(e.target.dataset.region&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selected=e.target.dataset.region;render()}});
$('#region-list').onclick=e=>{if(e.target.dataset.select){selected=e.target.dataset.select;points=[];render()}};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{
  tool=b.dataset.tool;points=[];
  document.querySelectorAll('[data-tool]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  $('#draw-hint').textContent=tool==='floors'?'Click facade corners clockwise from top left. The fourth point generates the floor grid.':'Click around a region, then Finish shape. Select an existing region to edit it.';
  render();
});
$('#undo').onclick=()=>{points.pop();render()};
$('#finish').onclick=finish;
$('#project-title').oninput=e=>{project.title=e.target.value;dirty=true};
for(const [key,id] of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area']])$('#'+id).oninput=e=>{
  const r=project.regions.find(r=>r.id===selected);if(r){r[key]=e.target.value;dirty=true}
  if(key==='title')document.querySelector('[data-select="'+selected+'"]').textContent=e.target.value;
};
$('#delete-region').onclick=()=>{project.regions=project.regions.filter(r=>r.id!==selected);selected=null;dirty=true;render()};
$('#image-file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>25*1024*1024){status('Choose a PNG, JPEG or WebP smaller than 25 MB.');return}
  if(project.image&&(dirty||project.regions.length)&&!confirm('Replace this render and its regions? Export first to keep a copy.'))return;
  try{
    const image=await createImageBitmap(file);
    const reader=new FileReader();
    reader.onload=()=>{project={id:crypto.randomUUID(),title:file.name.replace(/[.][^.]+$/,''),image:reader.result,width:image.width,height:image.height,regions:[]};image.close();points=[];selected=null;dirty=true;$('#project-title').value=project.title;render();status('Render added. Trace a region or generate a floor grid.')};
    reader.readAsDataURL(file);
  }catch{status('This image could not be opened. Try a different file.')}
};
$('#export').onclick=()=>{
  if(!project.image){status('Add an image first.');return}
  const blob=new Blob([JSON.stringify({...project,schema:'yetbuilt/1'},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=(project.title.replace(/[^a-z0-9_-]/gi,'-')||'yetbuilt')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('#import').onclick=()=>$('#import-file').click();
$('#import-file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>40*1024*1024)throw Error('size');
    const p=JSON.parse(await file.text());
    if(!validProject(p))throw Error('format');
    if(dirty&&!confirm('Replace unsaved work with this project?'))return;
    const image=new Image();image.src=p.image;await image.decode();
    project={...p,id:typeof p.id==='string'?p.id:crypto.randomUUID(),width:image.naturalWidth,height:image.naturalHeight,regions:p.regions.map(r=>({...r,id:crypto.randomUUID()}))};
    points=[];selected=null;dirty=true;$('#project-title').value=p.title;render();status('Project imported. Save & preview when ready.');
  }catch{status('Choose a valid Yetbuilt JSON export under 40 MB.')}
};
$('#save').onclick=async()=>{
  if(!project.image){status('Add a render first.');return}
  if(points.length){status('Finish the current shape before saving.');return}
  try{await YetbuiltStore.save(project);dirty=false;location.href='index.html#custom/'+encodeURIComponent(project.id)}
  catch{status('Browser storage could not save this project. Export it to keep your work.')}
};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
(async()=>{
  const id=new URLSearchParams(location.search).get('project');
  if(id)try{const all=await YetbuiltStore.all(),p=all.find(x=>x.id===id);if(p){project=p;$('#project-title').value=p.title;render()}}catch{status('Browser storage is unavailable. You can still import and export projects.')}
  render();
})();

