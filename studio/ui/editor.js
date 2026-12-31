'use strict';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=v=>structuredClone(v);
const uid=()=>crypto.randomUUID();
const geom=YetbuiltGeometry;
const appearance=YetbuiltAppearance;
const svg=$('#drawing-svg'),drawing=$('#drawing');
const blankProject=()=>({id:uid(),title:'Untitled project',description:'',startSceneId:null,brochure:null,scenes:[]});
let project=blankProject();
let hotspotPage='shape',renameTarget=null,presetEditingLabel=null;
let scene=null,selected=null,tool='select',panel='scene',sketch=[],floorDraft=null,drag=null,edges=null;
let zoom=1,viewport=[0,0,1,1],dirty=false,undo=[],redo=[],saveTimer,saveQueue=Promise.resolve(),saveRevision=0,editRevision=0,imageRevision=0,pendingLink=null;
const current=()=>scene?.regions.find(r=>r.id===selected);
const icon=name=>'<svg class="icon" aria-hidden="true" focusable="false"><use href="#icon-'+name+'"></use></svg>';
const status=t=>{
  const state=$('#save-state');
  state.textContent=t;
  state.hidden=!t;
};
const sceneName=file=>file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,80)||'New scene';
const newRegion=(points,type='Building',title='New hotspot')=>({id:uid(),title,type,description:'',area:'',bhk:'',balcony:'',builtUp:'',view:'',status:'',targetSceneId:'',points:clone(points)});
// Media strings are immutable. History copies the editable scene data and
// shares each render with the live project, including across scene deletion.
function snapshot(){
  const scenes=project.scenes.map(s=>({...s,gallery:s.gallery.map(g=>({...g})),
    regions:s.regions.map(r=>({...r,...(r.appearance?{appearance:{...r.appearance}}:{}),...(r.bends?{bends:clone(r.bends)}:{}),points:r.points.map(p=>[...p])}))}));
  return {project:{...project,availabilityPresets:(project.availabilityPresets||[]).map(p=>({...p})),scenes},sceneId:scene?.id,selected,panel};
}
let editingField=null;
function checkpointField(field){
  if(editingField!==field){checkpoint();editingField=field}
}
document.addEventListener('focusout',()=>{editingField=null});
function checkpoint(){editingField=null;undo.push(snapshot());if(undo.length>60)undo.shift();redo=[];updateHistory()}
function updateHistory(){
  $('#undo').disabled=!undo.length&&!sketch.length&&!floorDraft;
  $('#redo').disabled=!redo.length||!!sketch.length||!!floorDraft;
}
function changed(){window.workbench?.refresh();dirty=true;editRevision++;status('');clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveProject().catch(()=>{}),500)}
function saveProject(){
  clearTimeout(saveTimer);
  if(!dirty)return saveQueue;
  const pending=snapshot().project,revision=++saveRevision,edits=editRevision;
  saveQueue=saveQueue.catch(()=>{}).then(()=>pending.scenes.length?YetbuiltStore.save(pending):YetbuiltStore.remove(pending.id)).then(()=>{
    if(revision===saveRevision&&edits===editRevision&&pending.id===project.id){dirty=false;status('')}
  }).catch(error=>{status('Save failed · '+String(error));throw error});
  return saveQueue;
}
function normalizeProject(p){
  if(Array.isArray(p.scenes))return {...p,brochure:p.brochure||null,startSceneId:p.startSceneId||p.scenes[0]?.id||null,scenes:p.scenes.map(s=>({...s,gallery:s.gallery||[],regions:(s.regions||[]).map(r=>({...r,targetSceneId:r.targetSceneId||'',bhk:r.bhk||''}))}))};
  const id=uid();
  return {id:p.id||uid(),title:p.title||'Untitled project',description:'',brochure:null,startSceneId:id,scenes:[{id,title:p.title||'Overview',type:'Overview',description:'',image:p.image,width:p.width,height:p.height,gallery:[],regions:(p.regions||[]).map(r=>({...r,id:r.id||uid(),targetSceneId:'',bhk:''}))}]};
}
function validBends(region){
  if(region.bends==null)return true;
  return Array.isArray(region.bends)&&region.bends.length===region.points.length&&
    region.bends.every(b=>b===null||(Array.isArray(b)&&b.length===2&&b.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)));
}
function validAppearance(value){
  return value==null||(typeof value==='object'&&!Array.isArray(value)&&
    (value.color==null||appearance.validColor(value.color))&&
    (value.opacity==null||(Number.isFinite(value.opacity)&&value.opacity>=0&&value.opacity<=.8)));
}
function validProject(p){
  if(!p||typeof p.title!=='string'||p.title.length>80)return false;
  if(p.salesDemoUrl!=null&&(typeof p.salesDemoUrl!=='string'||p.salesDemoUrl.length>300))return false;
  if(p.availabilityPresets!=null&&(!Array.isArray(p.availabilityPresets)||p.availabilityPresets.length>12||p.availabilityPresets.some(v=>!v||typeof v.label!=='string'||!v.label.trim()||v.label.length>32||!appearance.validColor(v.color))))return false;
  if(p.brochure&&(!p.brochure.name||typeof p.brochure.name!=='string'||typeof p.brochure.data!=='string'||!/^data:application\/pdf;base64,/.test(p.brochure.data)))return false;
  const scenes=Array.isArray(p.scenes)?p.scenes:[p];
  if(!scenes.length||scenes.length>100)return false;
  const identifiers=items=>items.every(v=>v&&typeof v.id==='string'&&v.id.length>0)&&new Set(items.map(v=>v.id)).size===items.length;
  if(Array.isArray(p.scenes)&&!identifiers(scenes))return false;
  let regions=0;
  return scenes.every(s=>{
    if(!s||typeof s.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(s.image)||!Array.isArray(s.regions))return false;
    if(typeof s.title!=='string'||s.title.length>80||(s.type!=null&&typeof s.type!=='string'))return false;
    if((Array.isArray(p.scenes)&&!identifiers(s.regions))||s.regions.some(r=>!r||(r.radius!=null&&(!Number.isFinite(r.radius)||r.radius<0||r.radius>200))))return false;
    if(s.gallery&&!Array.isArray(s.gallery))return false;
    if(s.gallery?.length>60||s.gallery?.some(g=>!g||typeof g.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(g.image)))return false;
    regions+=s.regions.length;
    return s.regions.every(r=>r&&(!r.media||(typeof r.media==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(r.media)))&&typeof r.title==='string'&&r.title.length<=80&&typeof r.type==='string'&&r.type.length<=40&&Array.isArray(r.points)&&validBends(r)&&validAppearance(r.appearance)&&(r.salesId==null||window.YetbuiltAuroraCatalog.some(item=>item.id===r.salesId))&&r.points.length>=3&&r.points.length<=300&&r.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
  })&&regions<=5000;
}
function setPanel(next){panel=next;$('.inspector-tabs').dataset.active=next;$$('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===panel)));$('#scene-properties').hidden=panel!=='scene';$('#hotspot-properties').hidden=panel!=='hotspots'}
function renderRail(){
  const total=project.scenes.length,search=$('#scene-search');
  search.parentElement.hidden=!search.dataset.open;
  if(search.parentElement.hidden)search.value='';
  const query=search.value.trim().toLowerCase();
  $('#scene-list').innerHTML=project.scenes.map((s,i)=>{
    if(query&&![s.title,s.type].some(value=>value?.toLowerCase().includes(query)))return '';
    const active=scene?.id===s.id,opening=project.startSceneId===s.id;
    return '<button class="scene-card'+(active?' selected':'')+'" data-scene="'+esc(s.id)+'" aria-pressed="'+active+'">'+
      '<span class="scene-preview">'+
      (opening?'<span class="opening-mark" aria-label="Opening scene">'+icon('home')+'</span>':'')+'</span>'+
      '<span class="scene-caption"><strong>'+esc(s.title)+'</strong></span></button>';
  }).join('')||(query?'<p class="scene-search-empty" role="status">No matching scenes</p>':'');
}
$('#scene-search').oninput=renderRail;
const narrowStudio=matchMedia('(max-width: 900px)'),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let center=[.5,.5],pan=null,fitScale=1,fitOffset=[0,0],spaceHeld=false,viewFrame=0;
const camera=new YetbuiltCamera(state=>{zoom=state.zoom;center=state.center;view()});
function queueView(){
  if(viewFrame)return;
  viewFrame=requestAnimationFrame(()=>{viewFrame=0;view()});
}
function view(){
  if(!scene)return;
  const scale=fitScale*zoom,w=drawing.clientWidth/scale,h=drawing.clientHeight/scale;
  viewport=[center[0]*scene.width-w/2,center[1]*scene.height-h/2,w,h];
  svg.setAttribute('viewBox',viewport.join(' '));
  $('#fit .button-label').textContent=Math.round(zoom*100)+'%';
  // Resizing the handles avoids rebuilding thousands of hotspot paths per frame.
  const radius=6/scale;
  $$('#handle-layer circle').forEach(el=>el.setAttribute('r',radius));
  $$('#handle-layer rect').forEach(el=>{
    const old=Number(el.getAttribute('width'))/2;
    const x=Number(el.getAttribute('x'))+old,y=Number(el.getAttribute('y'))+old,size=radius*.85;
    el.setAttribute('x',x-size);el.setAttribute('y',y-size);
    el.setAttribute('width',size*2);el.setAttribute('height',size*2);
  });
}
function measureFrame(){
  const root=$('#studio'),left=root.classList.contains('scenes-collapsed')?16:$('.scene-rail').offsetWidth+28;
  const right=root.classList.contains('inspector-collapsed')?16:$('#studio-panel').offsetWidth+28;
  return {width:Math.max(120,drawing.clientWidth-left-right),height:Math.max(120,drawing.clientHeight-132),offset:[(left-right)/2,-6]};
}
function moveCamera(nextZoom,nextCenter,animate=true){
  if(animate&&!reducedMotion.matches){
    camera.move({zoom,center:[...center]},{zoom:nextZoom,center:nextCenter});
  }else{
    camera.stop();zoom=nextZoom;center=nextCenter;view();
  }
}
function fitView(animate=false,preserve=false){
  if(!scene)return;
  const frame=measureFrame(),dimensions=[scene.width,scene.height];
  const nextScale=Math.min(frame.width/scene.width,frame.height/scene.height);
  const target=camera.target||{zoom,center};
  const nextZoom=preserve?Math.min(16,Math.max(.15,target.zoom)):1;
  const subject=preserve?target.center.map((value,i)=>value+fitOffset[i]/(fitScale*target.zoom*dimensions[i])):[.5,.5];
  const destination=subject.map((value,i)=>value-frame.offset[i]/(nextScale*nextZoom*dimensions[i]));
  const previousScale=fitScale*zoom;
  camera.stop();fitScale=nextScale;fitOffset=frame.offset;zoom=previousScale/nextScale;
  moveCamera(nextZoom,destination,animate);
}
function fitSelection(){
  const path=$('#region-layer .selected');
  if(!path||!scene)return;
  const bounds=path.getBBox(),frame=measureFrame();
  const scale=Math.min(frame.width/Math.max(1,bounds.width*1.22),frame.height/Math.max(1,bounds.height*1.22));
  const nextZoom=Math.min(16,Math.max(.15,scale/fitScale)),nextScale=fitScale*nextZoom;
  moveCamera(nextZoom,[
    (bounds.x+bounds.width/2-frame.offset[0]/nextScale)/scene.width,
    (bounds.y+bounds.height/2-frame.offset[1]/nextScale)/scene.height
  ]);
}
function handleRadius(){return 6/(fitScale*zoom)}
function point(event,clamp=true){
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const normalized=[p.x/scene.width,p.y/scene.height];
  return clamp?normalized.map(v=>Math.max(0,Math.min(1,v))):normalized;
}
function snap(p){return $('#edge-assist').checked?geom.snap(p,edges):p}
function handles(points,draft=false){return points.map((p,i)=>'<circle data-handle="'+i+'" '+(draft?'data-draft="true"':'')+' cx="'+p[0]*scene.width+'" cy="'+p[1]*scene.height+'" r="'+handleRadius()+'"/>').join('')}
function bendHandles(r){
  const size=handleRadius()*.85;
  return r.points.map((a,i)=>{
    const b=r.points[(i+1)%r.points.length];
    const p=geom.at(a,geom.control(a,b,r.bends?.[i]),b,.5);
    const x=p[0]*scene.width,y=p[1]*scene.height;
    return '<rect data-bend="'+i+'" x="'+(x-size)+'" y="'+(y-size)+'" width="'+(2*size)+'" height="'+(2*size)+'" transform="rotate(45 '+x+' '+y+')"/>';
  }).join('');
}
function regionStyle(r){return appearance.style(r,project)}
function renderDrawing(){
  window.workbench?.bounds();
  if(!scene)return;
  $('#region-layer').innerHTML=scene.regions.filter(r=>!r.editorHidden).map(r=>'<path tabindex="'+(r.editorLocked?-1:0)+'" role="button" aria-label="'+esc(r.title)+'" data-region="'+esc(r.id)+'" style="'+(r.editorLocked?'pointer-events:none;':'')+regionStyle(r)+'" class="'+(r.id===selected?'selected':'')+'" d="'+geom.roundedPath(r.points,scene.width,scene.height,r.radius??5,r.bends)+'"/>').join('');
  window.layerDesign?.paint();
  const draft=tool==='oval'&&sketch.length===4?ellipse(sketch,48).points:floorDraft||sketch,tag=floorDraft||drag?.kind==='box'?'polygon':'polyline';
  $('#draft-layer').innerHTML=draft.length?'<'+tag+' points="'+draft.map(p=>p[0]*scene.width+','+p[1]*scene.height).join(' ')+'"/>'+(!floorDraft&&tool==='outline'?draft.map(p=>'<circle cx="'+p[0]*scene.width+'" cy="'+p[1]*scene.height+'" r="'+handleRadius()*.7+'"/>').join(''):''):'';
  $('#handle-layer').innerHTML=floorDraft?handles(floorDraft,true):(!current()?.angle&&current()&&!['image','text'].includes(current().kind)&&['select','bend'].includes(tool)?handles(current().points)+(tool==='bend'?bendHandles(current()):''):'');
  $('#fit-selection').hidden=!current()||!!(floorDraft||sketch.length);
  drawing.dataset.tool=tool;
}
function renderRegionList(){
  const regions=scene?.regions||[];
  const query=$('#hotspot-search').value.trim().toLowerCase();
  const matches=regions.filter(r=>!query||[r.title,r.type].some(v=>v.toLowerCase().includes(query)));
  $('#hotspot-filter').hidden=regions.length<4;if(regions.length<4&&query){$('#hotspot-search').value='';return renderRegionList()}
  $('#region-list').hidden=!regions.length;
  $('#filter-result').hidden=!query;
  $('#filter-result').textContent=matches.length ? matches.length+' of '+regions.length+' hotspots' : 'No matching hotspots';
  window.workbench?.layers(matches.reverse());
}
$('#hotspot-search').oninput=renderRegionList;
function renderAppearance(){
  const r=current();if(!r)return;
  const resolved=appearance.resolve(r,project);
  const presets=[{label:'',color:'#a6b8f5'},...appearance.presets(project)];
  if(r.status&&!presets.some(p=>p.label===r.status))presets.push({label:r.status,color:resolved.color});
  $('#status-presets').innerHTML=presets.map(p=>'<button data-status="'+esc(p.label)+'" aria-pressed="'+((r.status||'')===p.label)+'" style="--preset-color:'+p.color+'"><span></span>'+esc(p.label||'None')+'</button>').join('');
  const colors=['#40c995','#f1bc57','#b293f5','#f27785','#69b9f3','#a6b8f5','#ffffff'];
  $('#highlight-swatch-list').innerHTML=colors.map(color=>'<button data-highlight-color="'+color+'" style="--swatch:'+color+'" aria-label="Use '+color+'" aria-pressed="'+(resolved.color===color)+'"></button>').join('');
  $('#highlight-color').value=resolved.color;
  $('#highlight-color-picker').value=resolved.color;
  $('#highlight-opacity').value=Math.round(resolved.opacity*100);
  $('#highlight-opacity').style.setProperty('--range-fill',Math.round(resolved.opacity/.8*100)+'%');
  $('#highlight-opacity-value').textContent=Math.round(resolved.opacity*100)+'%';
  $('#highlight-sample').style.cssText=regionStyle(r);
  $('#highlight-sample strong').textContent=r.status||'Custom highlight';
  const count=scene.regions.filter(item=>item.type===r.type).length;
  $('#apply-appearance-type').textContent='Apply to matching layers';
  $('#apply-appearance-type').closest('section').hidden=count<2;
  $('#add-status-preset').disabled=(project.availabilityPresets||[]).length>=12;
}
const steps=['shape','details','actions','appearance'];
const stepNames=['Shape','Details','Actions','Style','Live preview'];
function openStep(index){
  if(index===steps.length){
    if($('#monitor').hidden)$('#live').click();
    else $('#preview-reset').click();
    return;
  }
  hotspotPage=steps[index];
  renderInspector();
  $('#hotspot-properties').scrollTop=0;
  const target=index===1?$('#region-title'):$('[data-hotspot-page="'+hotspotPage+'"]');
  target.focus({preventScroll:true});
}
$$('[data-hotspot-page]').forEach((button,i)=>button.onclick=()=>openStep(i));
$('#hotspot-next').onclick=()=>openStep(steps.indexOf(hotspotPage)+1);
$('#hotspot-back').onclick=()=>openStep(steps.indexOf(hotspotPage)-1);
function refreshAppearance(){changed();renderDrawing();renderRegionList();renderAppearance()}
$('#status-presets').onclick=e=>{
  const button=e.target.closest('[data-status]'),r=current();if(!button||!r)return;
  checkpoint();r.status=button.dataset.status;
  if(r.appearance)delete r.appearance.color;
  refreshAppearance();
};
$('#highlight-swatch-list').onclick=e=>{
  const button=e.target.closest('[data-highlight-color]'),r=current();if(!button||!r)return;
  checkpoint();r.appearance={...r.appearance,color:button.dataset.highlightColor};refreshAppearance();
};
$('#highlight-color').onchange=e=>{
  const r=current();if(!r)return;
  if(!appearance.validColor(e.target.value)||!e.target.reportValidity()){e.target.value=appearance.resolve(r,project).color;return}
  checkpoint();r.appearance={...r.appearance,color:e.target.value};refreshAppearance();
};
$('#highlight-opacity').oninput=e=>{
  const r=current();if(!r)return;
  checkpointField(e.target);r.appearance={...r.appearance,opacity:Number(e.target.value)/100};
  changed();renderDrawing();
  e.target.style.setProperty('--range-fill',Number(e.target.value)/80*100+'%');
  $('#highlight-opacity-value').textContent=e.target.value+'%';$('#highlight-sample').style.cssText=regionStyle(r);
};
$('#reset-highlight').onclick=()=>{const r=current();if(!r)return;checkpoint();delete r.appearance;refreshAppearance()};
$('#apply-appearance-type').onclick=()=>{
  const r=current();if(!r)return;
  checkpoint();
  scene.regions.filter(item=>item.type===r.type).forEach(item=>{
    item.status=r.status;
    if(r.appearance)item.appearance={...r.appearance};else delete item.appearance;
  });
  refreshAppearance();
};
function editPreset(preset=null){
  presetEditingLabel=preset?.label||null;
  $('#preset-heading').textContent=preset?'Edit availability preset':'New availability preset';
  $('#preset-name').setCustomValidity('');$('#preset-name').value=preset?.label||'';
  $('#preset-color').value=preset?.color||appearance.resolve(current(),project).color;
  $('#preset-dialog').showModal();$('#preset-name').focus();
}
$('#add-status-preset').onclick=()=>editPreset();
$('#close-preset').onclick=()=>$('#preset-dialog').close();
$('#preset-name').oninput=e=>e.target.setCustomValidity('');
$('#preset-form').onsubmit=e=>{
  e.preventDefault();
  const label=$('#preset-name').value.trim(),color=$('#preset-color').value;
  if(!label||appearance.presets(project).some(p=>p.label!==presetEditingLabel&&p.label.toLowerCase()===label.toLowerCase())){
    $('#preset-name').setCustomValidity('Enter a unique preset name.');$('#preset-name').reportValidity();return;
  }
  if(!appearance.validColor(color)||(!presetEditingLabel&&(project.availabilityPresets||[]).length>=12))return;
  checkpoint();
  if(presetEditingLabel){
    project.availabilityPresets=project.availabilityPresets.map(p=>p.label===presetEditingLabel?{label,color}:p);
    project.scenes.forEach(s=>s.regions.forEach(r=>{if(r.status===presetEditingLabel)r.status=label}));
  }else{
    project.availabilityPresets=[...(project.availabilityPresets||[]),{label,color}];
    if(current()){current().status=label;if(current().appearance)delete current().appearance.color}
  }
  $('#preset-dialog').close();refreshAppearance();
};
$('#status-presets').addEventListener('contextmenu',e=>{
  const button=e.target.closest('[data-status]');
  const preset=project.availabilityPresets?.find(p=>p.label===button?.dataset.status);if(!preset)return;
  e.preventDefault();closeCanvasMenu();
  menuItem('Edit preset',()=>editPreset(preset));
  menuItem('Delete preset',()=>{
    checkpoint();
    project.scenes.forEach(s=>s.regions.filter(r=>r.status===preset.label).forEach(r=>{
      r.appearance={...r.appearance,color:appearance.resolve(r,project).color};
    }));
    project.availabilityPresets=project.availabilityPresets.filter(p=>p.label!==preset.label);
    refreshAppearance();
  });
  showMenu(e.clientX,e.clientY,button);
});
function renderInspector(){
  const step=steps.indexOf(hotspotPage),back=$('#hotspot-back'),next=$('#hotspot-next');
  back.hidden=step===0;
  back.setAttribute('aria-label',back.title=step?'Back to '+stepNames[step-1]:'Back');
  const destination=stepNames[step+1];
  next.innerHTML=step===steps.length-1?icon('play')+'Live preview':destination+icon('right');
  next.setAttribute('aria-label',step===steps.length-1?destination:'Next, '+destination);
  $('.layer-commands').hidden=!current();

  $('.hotspot-section-tabs').dataset.active=hotspotPage;
  $('#hotspot-shape').hidden=hotspotPage!=='shape';
  $('#hotspot-actions').hidden=hotspotPage!=='actions';
  $('#hotspot-details').hidden=hotspotPage!=='details';$('#hotspot-appearance').hidden=hotspotPage!=='appearance';
  $$('[data-hotspot-page]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hotspotPage===hotspotPage)));
  YetbuiltControls.close();
  renderRegionList();
  $('#empty-scene').hidden=!!scene;$('#scene-fields').hidden=!scene;
  if(!scene){$('#region-list').innerHTML='';$('#properties').hidden=true;return}
  $('#scene-cover').src=scene.image;
  $('#tour-layout').value=project.layout||'glass';
  $('#scene-title').value=scene.title;$('#scene-type').value=scene.type||'Overview';
  $('#set-start').disabled=project.startSceneId===scene.id;$('#set-start .button-label').textContent=project.startSceneId===scene.id?'Opening scene':'Set as opening scene';
  $('#move-scene-up').disabled=project.scenes.indexOf(scene)===0;$('#move-scene-down').disabled=project.scenes.indexOf(scene)===project.scenes.length-1;
  $('#gallery-list').innerHTML=scene.gallery.length?scene.gallery.map(g=>'<div class="gallery-item" data-gallery="'+esc(g.id)+'"><img src="'+esc(g.image)+'" alt=""><input aria-label="View name" maxlength="80" value="'+esc(g.title)+'"><select aria-label="Gallery group">'+['Views','Cutsection','Dimensions','Interiors','Amenities'].map(group=>'<option '+(group===g.group?'selected':'')+'>'+group+'</option>').join('')+'</select><button aria-label="Remove view" data-remove-gallery="'+esc(g.id)+'">'+icon('close')+'</button></div>').join(''):'<p class="empty-gallery">No extra views</p>';
  const r=current();$('#properties').hidden=!r;$('#panel-help').hidden=!!r;$('#panel-help').textContent=scene.regions.length?'Select a layer on the left or click an outline to edit its properties.':'Use the rectangle or pen tool below to draw an interactive area.';$('#clear-selection').hidden=!r;
  $('#hotspot-heading').textContent=r?(r.title||'Untitled hotspot'):'Hotspots';
  if(r){
    $('#residence-fields').hidden=!['Residence','Shop'].includes(r.type);
    $('#bedroom-field').hidden=r.type==='Shop';
    window.YetbuiltStudioSales?.refresh();
    $('#edit-bends').setAttribute('aria-pressed',String(tool==='bend'));
    $('#region-radius').value=r.radius??5;
    window.layerDesign?.sync(r);
    renderAppearance();
    for(const [key,id] of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area'],['bhk','region-bhk'],['balcony','region-balcony'],['builtUp','region-built-up'],['view','region-view']])$('#'+id).value=r[key]??'';
    $('#region-target').innerHTML='<option value="">Details only</option>'+project.scenes.filter(s=>s.id!==scene.id).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.title)+'</option>').join('');
    $('#region-target').value=r.targetSceneId||'';
    $('#region-reveal').innerHTML='<option value="">No overlay</option>'+project.scenes.filter(s=>s.id!==scene.id).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.title)+'</option>').join('');
    $('#region-reveal').value=r.revealSceneId||'';
    $('#region-hover').value=r.hoverAction||'details';
    $('#region-click').value=r.clickAction||'open';
    $('#region-hover').querySelector('[value=preview]').disabled=!r.targetSceneId;
    $('#region-click').disabled=!r.targetSceneId;
    const overlay=project.scenes.find(s=>s.id===r.revealSceneId);
    $('#overlay-warning').hidden=!overlay||Math.abs(overlay.width/overlay.height-scene.width/scene.height)<=.005;
    $('#apply-target-floors').hidden=r.type!=='Floor'||!r.targetSceneId;
  }
  YetbuiltControls.sync();
}
function render(){
  closeCanvasMenu();
  const loaded=!!scene;
  $('#studio').classList.toggle('is-empty',!loaded);
  if(!loaded)$('#ambient-render').setAttribute('src','aurora-preview.webp');
  updatePanelButtons();
  $('#drawing-tools').hidden=!loaded&&!undo.length&&!redo.length;
  $('.tool-group').hidden=!loaded;$('#zoom-controls').hidden=!loaded;svg.toggleAttribute('hidden',!loaded);$('#drop-zone').hidden=loaded;$('#save').disabled=!loaded;
  $('#export').disabled=!loaded;$('#download-viewer').disabled=!loaded;
  $('#attach-brochure .button-label').textContent=project.brochure?'Replace brochure PDF':'Attach brochure PDF';$('#remove-brochure').hidden=!project.brochure;
  $('#workspace-title').textContent=scene?.title||'Start with a render';$('#scene-crumb').textContent=scene?(scene.type||'SCENE').toUpperCase():'NEW PROJECT';
  $$('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===tool)));
  $('#sketch-actions').hidden=!(sketch.length||floorDraft);$('#floor-settings').hidden=!floorDraft;
  $('#finish .button-label').textContent=floorDraft?'Create floors':'Finish outline';$('#finish').disabled=!floorDraft&&sketch.length<3;
  $('#sketch-label').textContent=floorDraft?'Floor stack':'Drawing an outline';
  renderRail();renderDrawing();renderInspector();updateHistory();setPanel(panel);YetbuiltControls.sync();window.workbench?.sync();
}
function box(a,b){const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),xx=Math.max(a[0],b[0]),yy=Math.max(a[1],b[1]);return [[x,y],[xx,y],[xx,yy],[x,yy]]}
function ellipse(rect,count=8){
  const mid=rect[0].map((v,i)=>(v+rect[2][i])/2);
  const radii=rect[0].map((v,i)=>mid[i]-v);
  const step=2*Math.PI/count;
  const at=(angle,scale=1)=>mid.map((v,i)=>Math.max(0,Math.min(1,v+radii[i]*scale*(i?Math.sin(angle):Math.cos(angle)))));
  const points=Array.from({length:count},(_,i)=>at(step*i));
  const bends=points.map((p,i)=>at(step*(i+.5),1/Math.cos(step/2)).map((v,j)=>v-(p[j]+points[(i+1)%count][j])/2));
  return {points,bends};
}
function addRegion(points,type,title,bends,options={}){
  if(scene.regions.length>=500){status('This scene has reached 500 hotspots.');return}
  checkpoint();const r=Object.assign(newRegion(points,type,title),{kind:tool==='box'?'rectangle':tool==='oval'?'ellipse':'vector'},options);if(bends){r.bends=bends;r.radius=0}scene.regions.push(r);selected=r.id;hotspotPage='shape';sketch=[];floorDraft=null;tool='select';panel='hotspots';changed();render();
}
function finish(){
  if(floorDraft){
    const [a,b,c,d]=floorDraft;
    const area=Math.abs(floorDraft.reduce((sum,p,i)=>{const q=floorDraft[(i+1)%4];return sum+p[0]*q[1]-q[0]*p[1]},0)/2);
    if(area<.0001){status('Spread the corners across the facade.');return}
    if(!$('#floor-count').reportValidity()||!$('#floor-first').reportValidity())return;
    const count=$('#floor-count').valueAsNumber,first=$('#floor-first').valueAsNumber;
    const bottomFirst=$('#floor-order').value==='bottom';
    if(scene.regions.length+count>500){status('Reduce the floor count to stay within 500 hotspots.');return}
    checkpoint();const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    const levels=($('#auto-floors').checked?geom.detectLevels?.(floorDraft,edges,count):null)||Array.from({length:count+1},(_,i)=>i/count);
    for(let i=0;i<count;i++){
      const level=first+(bottomFirst?count-1-i:i);
      const label=(level<0?'-':'')+String(Math.abs(level)).padStart(2,'0');
      scene.regions.push(newRegion([lerp(a,d,levels[i]),lerp(b,c,levels[i]),lerp(b,c,levels[i+1]),lerp(a,d,levels[i+1])],'Floor','Floor '+label));
    }
    selected=scene.regions.at(-1).id;hotspotPage='shape';floorDraft=null;tool='select';panel='hotspots';changed();render();return;
  }
  if(sketch.length>=3)addRegion(sketch,'Building','Hotspot '+(scene.regions.length+1));
}
let lastOutlineTap=null;
svg.addEventListener('pointerdown',e=>{
  if(scene&&(e.button===1||(e.button===0&&(tool==='hand'||spaceHeld)))){
    e.preventDefault();camera.stop();svg.setPointerCapture(e.pointerId);drawing.dataset.panning='true';
    pan={id:e.pointerId,x:e.clientX,y:e.clientY,center:[...center],scale:svg.getScreenCTM().a};return;
  }
  if(e.button!==0||!scene||drag||pan)return;e.preventDefault();camera.stop();drawing.focus({preventScroll:true});
  const raw=point(e,false);if(raw.some(v=>v<0||v>1))return;
  const p=point(e),handle=e.target.dataset.handle;svg.setPointerCapture(e.pointerId);
  if(tool==='text'){svg.releasePointerCapture(e.pointerId);layerDesign.addText(p);return}
  if(e.target.dataset.bend!==undefined&&current()){
    drag={kind:'bend',index:Number(e.target.dataset.bend),start:p,original:clone(current().bends||null),moved:false};
    return;
  }
  if(handle!==undefined){
    if(e.altKey&&!floorDraft&&current()?.points.length>3){
      checkpoint();geom.removePoint(current(),Number(handle));changed();render();return;
    }
    drag={kind:'handle',index:Number(handle),draft:!!e.target.dataset.draft,start:p,original:clone(floorDraft||current().points),moved:false};return
  }
  if(tool==='outline'){
    if(sketch.length>=3&&lastOutlineTap&&e.timeStamp-lastOutlineTap.time<500&&
        Math.hypot(e.clientX-lastOutlineTap.x,e.clientY-lastOutlineTap.y)<6){
      lastOutlineTap=null;finish();return;
    }
    lastOutlineTap={time:e.timeStamp,x:e.clientX,y:e.clientY};
    if(sketch.length>=3&&Math.hypot((p[0]-sketch[0][0])*scene.width,(p[1]-sketch[0][1])*scene.height)<handleRadius()*2){finish();return}
    if(sketch.length>=300){status('An outline can contain up to 300 points.');return}
    sketch.push(snap(p));render();return;
  }
  if(['box','oval','smart','floors'].includes(tool)){selected=null;drag={kind:'box',start:p};sketch=box(p,p);render();return}
  const id=e.target.dataset.region||((tool==='select'||tool==='bend')&&edgeHit(current(),p)?selected:null);
  if(id&&selected!==id)hotspotPage='shape';
  selected=id||null;
  if(id)drag={kind:'move',start:p,original:clone(current().points),moved:false};
  panel=id?'hotspots':'scene';render();
});
svg.addEventListener('pointermove',e=>{
  if(pan?.id===e.pointerId){
    center=[pan.center[0]-(e.clientX-pan.x)/pan.scale/scene.width,pan.center[1]-(e.clientY-pan.y)/pan.scale/scene.height];queueView();return;
  }
  if(!drag)return;const p=point(e);
  if(drag.kind==='box'){sketch=box(drag.start,p);renderDrawing();return}
  if(!drag.moved){if(Math.hypot((p[0]-drag.start[0])*scene.width,(p[1]-drag.start[1])*scene.height)<handleRadius()*.5)return;if(!drag.draft)checkpoint();drag.moved=true}
  const ps=drag.draft?floorDraft:current()?.points;if(!ps)return;
  if(drag.kind==='bend'){
    const r=current(),a=ps[drag.index],b=ps[(drag.index+1)%ps.length];
    const mid=a.map((v,k)=>(v+b[k])/2);
    r.bends??=ps.map(()=>null);
    r.bends[drag.index]=mid.map((v,k)=>Math.max(0,Math.min(1,2*p[k]-v))-v);
  }else if(drag.kind==='handle')ps[drag.index]=snap(p);
  else{
    current().points=geom.translate(drag.original,p[0]-drag.start[0],p[1]-drag.start[1],current().bends);
  }
  renderDrawing();
});
let lastEdgeTap=null;
function edgeTap(e){
  const r=current(),hit=edgeHit(r,point(e));
  const previous=lastEdgeTap;
  lastEdgeTap=null;
  if(!hit||hit.t<=.001||hit.t>=.999)return;
  if(previous&&previous.region===r&&previous.index===hit.index&&e.timeStamp-previous.time<500&&
      Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<6){
    insertPoint(r,hit);
  }else{
    lastEdgeTap={region:r,index:hit.index,time:e.timeStamp,x:e.clientX,y:e.clientY};
  }
}
function endDrag(e){
  if(pan?.id===e.pointerId){pan=null;delete drawing.dataset.panning;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);view();return}
  if(!drag)return;const ended=drag;drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
  if(ended.kind==='box'){
    const ps=sketch;sketch=[];
    if((ps[1][0]-ps[0][0])*scene.width<6||(ps[2][1]-ps[0][1])*scene.height<6){render();return}
    if(tool==='oval'){
      const {points,bends}=ellipse(ps);
      addRegion(points,'Building','Ellipse '+(scene.regions.length+1),bends);return;
    }
    if(tool==='floors'){floorDraft=ps;render();return}
    addRegion(tool==='smart'&&edges?geom.outline(ps,edges):ps,'Building','Hotspot '+(scene.regions.length+1));
  }else if(ended.moved&&!ended.draft){lastEdgeTap=null;changed();render()}
  else if(!ended.moved&&['move','bend'].includes(ended.kind))edgeTap(e);
}
svg.addEventListener('pointerup',endDrag);
svg.addEventListener('pointercancel',e=>{pan=null;delete drawing.dataset.panning;if(drag?.moved){if(drag.draft)floorDraft=drag.original;else if(current()&&drag.kind==='bend')current().bends=drag.original;else if(current())current().points=drag.original}drag=null;sketch=[];render()});
function edgeHit(r,p){
  return r?geom.nearestEdge(r,p,scene.width,scene.height,handleRadius()*2):null;
}
function insertPoint(r,hit){
  if(!hit||r.points.length>=300||hit.t<=.001||hit.t>=.999)return;
  checkpoint();geom.splitEdge(r,hit);changed();render();
}
const canvasMenu=$('#canvas-menu');
let menuFocus=drawing;
function closeCanvasMenu(){
  if(!canvasMenu.hidden){
    canvasMenu.hidden=true;
    if(canvasMenu.contains(document.activeElement))(menuFocus.isConnected?menuFocus:drawing).focus({preventScroll:true});
    canvasMenu.replaceChildren();
  }
}
const menuItem=(label,run,enabled=true)=>{
    const button=document.createElement('button');
    const glyphs={'Rename':'doc','Move earlier':'up','Move later':'down','Set opening scene':'home','Duplicate scene':'copy','Delete scene':'trash','Remove point':'minus','Insert point':'point','Straighten edge':'straight','Edit bends':'bend',
      'Duplicate hotspot':'copy','Delete hotspot':'trash','Import renders':'imageplus','Draw box':'box','Draw outline':'outline',
      'Fit render':'fit','Frame hotspot':'target','Focus canvas':'focus','Exit focus':'focus','Create floors':'layers','Finish outline':'check','Cancel drawing':'close'};
    if(/^(Delete|Remove) /.test(label))button.classList.add('destructive');
    button.innerHTML=icon(glyphs[label]||'cursor');button.append(label);button.disabled=!enabled;button.setAttribute('role','menuitem');
    button.onclick=()=>{closeCanvasMenu();Promise.resolve().then(run).catch(error=>status(String(error)))};
    canvasMenu.append(button);
  };

function showMenu(x,y,focus=drawing){
  $('#file-menu').open=false;YetbuiltControls.close();menuFocus=focus;
  canvasMenu.hidden=false;
  canvasMenu.style.left=Math.max(4,Math.min(x,innerWidth-canvasMenu.offsetWidth-4))+'px';
  canvasMenu.style.top=Math.max(4,Math.min(y,innerHeight-canvasMenu.offsetHeight-4))+'px';
  canvasMenu.querySelector('button:enabled')?.focus({preventScroll:true});
}
drawing.addEventListener('contextmenu',e=>{
  e.preventDefault();
  closeCanvasMenu();
  if(drag||pan)return;
  const pos=scene?point(e):null;
  const vertex=e.target.dataset.handle;
  const onHandle=vertex!==undefined||e.target.dataset.bend!==undefined;
  const r=onHandle?current():scene?.regions.find(r=>r.id===e.target.dataset.region)||
    (current()&&edgeHit(current(),pos)?current():null);
  const hit=r?edgeHit(r,pos):null;
  const command=(label,id,enabled=true)=>menuItem(label,()=>$(id).click(),enabled);
  if(sketch.length||floorDraft){
    command(floorDraft?'Create floors':'Finish outline','#finish',!$('#finish').disabled);
    command('Cancel drawing','#cancel');
  }else if(r){
    if(selected!==r.id)hotspotPage='shape';
    selected=r.id;panel='hotspots';if(tool!=='bend')tool='select';render();
    if(vertex!==undefined){
      menuItem('Remove point',()=>{checkpoint();geom.removePoint(r,Number(vertex));changed();render()},r.points.length>3);
    }else if(hit){
      menuItem('Insert point',()=>insertPoint(r,hit),r.points.length<300&&hit.t>.001&&hit.t<.999);
      if(r.bends?.[hit.index]){
        menuItem('Straighten edge',()=>{checkpoint();r.bends[hit.index]=null;changed();render()});
      }
    }
    menuItem('Rename',()=>openRename('hotspot',r.id));
    menuItem('Edit bends',()=>{tool='bend';render()});
    command('Duplicate hotspot','#duplicate-region',scene.regions.length<500);
    command('Delete hotspot','#delete-region');
  }else{
    command('Import renders','#add-scene');
    if(scene){
      menuItem('Draw box',()=>document.querySelector('[data-tool="box"]').click());
      menuItem('Draw outline',()=>document.querySelector('[data-tool="outline"]').click());
    }
  }
  if(scene){
    canvasMenu.append(document.createElement('hr'));
    if(r&&!sketch.length&&!floorDraft)command('Frame hotspot','#fit-selection');
    command('Fit render','#fit');
    command($('#studio').classList.contains('scenes-collapsed')&&$('#studio').classList.contains('inspector-collapsed')?'Exit focus':'Focus canvas','#focus-canvas');
  }
  showMenu(e.clientX,e.clientY);
});
document.addEventListener('pointerdown',e=>{if(!canvasMenu.contains(e.target))closeCanvasMenu()},true);
window.addEventListener('resize',closeCanvasMenu);
window.addEventListener('blur',closeCanvasMenu);
canvasMenu.addEventListener('contextmenu',e=>e.preventDefault());
canvasMenu.addEventListener('keydown',e=>{
  e.stopPropagation();
  const items=[...canvasMenu.querySelectorAll('button:enabled')];
  if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();closeCanvasMenu();return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();
    const delta=e.key==='ArrowDown'?1:-1;
    items[(items.indexOf(document.activeElement)+delta+items.length)%items.length]?.focus();
  }
});
async function historyStep(back){
  if(drag||pan)return;
  if(sketch.length||floorDraft){
    if(back){if(floorDraft)floorDraft=null;else sketch.pop();render()}
    return;
  }
  editingField=null;
  const from=back?undo:redo,to=back?redo:undo;if(!from.length)return;
  to.push(snapshot());
  const state=from.pop(),previous=scene;
  ++imageRevision;project=state.project;$('#project-title').value=project.title;
  scene=project.scenes.find(s=>s.id===state.sceneId)||project.scenes[0]||null;
  if(scene&&scene.image!==previous?.image)await selectScene(scene.id);
  if(project!==state.project)return;
  selected=state.selected;panel=state.panel;sketch=[];floorDraft=null;drag=null;tool='select';changed();render();
}
async function selectScene(id){
  const next=project.scenes.find(s=>s.id===id);if(!next)return;
  const revision=++imageRevision;
  try{
    const image=await loadSceneImage(next);
    if(revision===imageRevision&&project.scenes.includes(next))displayScene(next,image);
  }catch(error){if(revision===imageRevision)status(error.message)}
}
async function loadSceneImage(next){
  const image=new Image();image.src=next.image;
  try{await image.decode()}catch{throw Error('Could not read the render for '+destination)}
  return image;
}
function displayScene(next,image){
  $('#ambient-render').src=image.src;
  scene=next;scene.width=image.naturalWidth;scene.height=image.naturalHeight;scene.gallery||=[];
  $('#hotspot-search').value='';
  edges=geom.imageEdges(image);selected=null;hotspotPage='shape';sketch=[];floorDraft=null;drag=null;pan=null;tool='select';panel='scene';zoom=1;center=[.5,.5];
  $('#render-image').setAttribute('href',scene.image);$('#render-image').setAttribute('width',scene.width);$('#render-image').setAttribute('height',scene.height);
  render();fitView();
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
  const owner=project;
  const list=Array.from(files||[]).filter(f=>f&&f.type.startsWith('image/'));if(!list.length)return;
  if(project.scenes.length+list.length>100){status('A project can contain up to 100 scenes.');return}
  if(sketch.length||floorDraft){status('Finish or cancel the current shape before adding renders.');return}
  let last=null;
  for(const file of list){
    try{
      const data=await imageFromFile(file);
      if(project!==owner)return;
      if(project.scenes.length>=100){status('A project can contain up to 100 scenes.');break}
      const s={id:uid(),title:sceneName(file),type:sceneType(file.name,project.scenes.length,link),description:'',...data,gallery:[],regions:[]};
      if(!last)checkpoint();
      project.scenes.push(s);project.startSceneId||=s.id;last=s;changed();
      if(project.scenes.length===1&&project.title==='Untitled project'){project.title=s.title;$('#project-title').value=project.title}
      if(link){const source=project.scenes.find(s=>s.id===link.sceneId),r=source?.regions.find(r=>r.id===link.regionId);if(r){r.targetSceneId=s.id;link=null}}
    }catch(error){status(error.message||'This image could not be opened.')}
  }
  if(last&&project===owner)await selectScene(last.id);
}
async function openProject(raw){
  const p=normalizeProject(raw);
  camera.stop();
  const next=p.scenes.find(s=>s.id===p.startSceneId)||p.scenes[0];
  const image=next?await loadSceneImage(next):null;
  imageRevision++;project=p;undo=[];redo=[];editingField=null;$('#project-title').value=p.title;$('#scene-search').value='';
  if(next){p.startSceneId=next.id;displayScene(next,image)}
  else{scene=null;selected=null;floorDraft=null;sketch=[];drag=null;pan=null;tool='select';panel='scene';render()}
  dirty=false;status('');
}
let lastSceneTap=null;
$('#scene-list').onclick=e=>{
  const button=e.target.closest('[data-scene]');if(!button)return;
  const id=button.dataset.scene;
  const repeated=lastSceneTap?.id===id&&e.timeStamp-lastSceneTap.time<450&&
    Math.hypot(e.clientX-lastSceneTap.x,e.clientY-lastSceneTap.y)<6;
  lastSceneTap={id,time:e.timeStamp,x:e.clientX,y:e.clientY};
  if(repeated){lastSceneTap=null;openRename('scene',id);return}
  if(id!==scene?.id&&canLeaveDraft())selectScene(id);
};
$$('[data-panel]').forEach(b=>b.onclick=()=>setPanel(b.dataset.panel));
$$('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;if(tool==='bend'&&current()){hotspotPage='shape';panel='hotspots'}sketch=[];floorDraft=null;drag=null;render()});
// The persistent layers list is handled by workbench.js.
$('#undo').onclick=()=>historyStep(true);$('#redo').onclick=()=>historyStep(false);
$('#region-radius').onchange=e=>{
  if(!current())return;
  checkpointField(e.target);current().radius=Math.max(0,Math.min(200,Number(e.target.value)||0));
  e.target.value=current().radius;changed();renderDrawing();updateHistory();
};
$('#finish').onclick=finish;$('#cancel').onclick=()=>{sketch=[];floorDraft=null;render()};
$('#clear-selection').onclick=()=>{selected=null;panel='scene';render()};
$('#tour-layout').oninput=e=>{checkpoint();project.layout=e.target.value;changed()};
$('#project-title').oninput=e=>{checkpointField(e.target);project.title=e.target.value;changed()};
for(const [key,id] of [['title','scene-title'],['type','scene-type']]){
  $('#'+id).oninput=e=>{if(!scene)return;if(e.target.matches('select'))checkpoint();else checkpointField(e.target);scene[key]=e.target.value;changed();if(key==='type'){$('#scene-crumb').textContent=scene.type.toUpperCase();renderRail()}if(key==='title'){renderRail();$('#workspace-title').textContent=scene.title}};
}
for(const [key,id] of [['title','region-title'],['type','region-type'],['description','region-description'],['area','region-area'],['bhk','region-bhk'],['balcony','region-balcony'],['builtUp','region-built-up'],['view','region-view'],['targetSceneId','region-target'],['revealSceneId','region-reveal'],['hoverAction','region-hover'],['clickAction','region-click']]){
  $('#'+id).oninput=e=>{const r=current();if(!r)return;if(e.target.matches('select'))checkpoint();else checkpointField(e.target);r[key]=e.target.value;changed();if(key==='title'){renderDrawing();$('#hotspot-heading').textContent=r.title;renderRegionList()}else if(['type','targetSceneId','clickAction','hoverAction','revealSceneId'].includes(key)){renderInspector()}};
}
$('#delete-region').onclick=()=>{if(!current())return;checkpoint();scene.regions=scene.regions.filter(r=>r.id!==selected);selected=null;changed();render()};
$('#duplicate-region').onclick=()=>{const r=current();if(!r||scene.regions.length>=500)return;checkpoint();const copy=clone(r);copy.id=uid();copy.title=(r.title+' copy').slice(0,80);copy.points=geom.translate(copy.points,.015,.015,copy.bends);scene.regions.push(copy);selected=copy.id;changed();render()};
$('#apply-target-floors').onclick=()=>{const r=current();if(!r||r.type!=='Floor'||!r.targetSceneId)return;checkpoint();scene.regions.filter(x=>x.type==='Floor').forEach(x=>x.targetSceneId=r.targetSceneId);changed();render()};
async function duplicateScene(id){
  const source=project.scenes.find(s=>s.id===id);
  if(!source||project.scenes.length>=100||!canLeaveDraft())return;
  checkpoint();const copy=clone(source);copy.id=uid();copy.title=(source.title+' copy').slice(0,80);
  copy.regions.forEach(r=>r.id=uid());copy.gallery.forEach(g=>g.id=uid());
  project.scenes.splice(project.scenes.indexOf(source)+1,0,copy);changed();await selectScene(copy.id);
}
function setStart(id){
  if(project.startSceneId===id)return;
  checkpoint();project.startSceneId=id;changed();render();
}
function moveScene(delta,id=scene?.id){
  const source=project.scenes.find(s=>s.id===id),i=project.scenes.indexOf(source),j=i+delta;
  if(!source||j<0||j>=project.scenes.length)return;
  checkpoint();project.scenes.splice(i,1);project.scenes.splice(j,0,source);changed();render();
}
async function deleteScene(id){
  const source=project.scenes.find(s=>s.id===id);
  if(!source||!confirm('Delete “'+source.title+'” and its hotspots?'))return;
  checkpoint();project.scenes=project.scenes.filter(s=>s.id!==id);
  project.scenes.forEach(s=>s.regions.forEach(r=>{if(r.targetSceneId===id)r.targetSceneId='';if(r.revealSceneId===id)r.revealSceneId=''}));
  if(project.startSceneId===id)project.startSceneId=project.scenes[0]?.id||null;
  changed();
  if(scene?.id===id){
    scene=null;selected=null;drag=null;pan=null;sketch=[];floorDraft=null;
    if(project.scenes.length)await selectScene(project.scenes[0].id);else render();
  }else render();
}
$('#duplicate-scene').onclick=()=>duplicateScene(scene?.id);
$('#delete-scene').onclick=()=>deleteScene(scene?.id);
$('#set-start').onclick=()=>{if(scene)setStart(scene.id)};
$('#move-scene-up').onclick=()=>moveScene(-1);$('#move-scene-down').onclick=()=>moveScene(1);
function openRename(kind,id){
  const item=kind==='scene'?project.scenes.find(s=>s.id===id):current();
  if(!item)return;
  renameTarget={kind,id,sceneId:scene?.id};
  $('#rename-value').value=item.title;$('#rename-dialog').showModal();$('#rename-value').select();
}
$('#close-rename').onclick=()=>$('#rename-dialog').close();
$('#rename-form').onsubmit=e=>{
  e.preventDefault();const value=$('#rename-value').value.trim();if(!value)return;
  const target=renameTarget.kind==='scene'?project.scenes.find(s=>s.id===renameTarget.id):
    project.scenes.find(s=>s.id===renameTarget.sceneId)?.regions.find(r=>r.id===renameTarget.id);
  if(target){checkpoint();target.title=value;changed();render()}
  $('#rename-dialog').close();
};
$('#scene-list').addEventListener('contextmenu',e=>{
  const card=e.target.closest('[data-scene]');if(!card)return;
  e.preventDefault();closeCanvasMenu();
  const id=card.dataset.scene,i=project.scenes.findIndex(s=>s.id===id);
  menuItem('Rename',()=>openRename('scene',id));
  menuItem('Duplicate scene',()=>duplicateScene(id),project.scenes.length<100);
  menuItem('Set opening scene',()=>setStart(id),project.startSceneId!==id);
  canvasMenu.append(document.createElement('hr'));
  menuItem('Move earlier',()=>moveScene(-1,id),i>0);
  menuItem('Move later',()=>moveScene(1,id),i<project.scenes.length-1);
  canvasMenu.append(document.createElement('hr'));menuItem('Delete scene',()=>deleteScene(id));
  showMenu(e.clientX,e.clientY,card);
});
$('#region-list').addEventListener('contextmenu',e=>{
  const row=e.target.closest('[data-select]');if(!row||row.disabled)return;
  e.preventDefault();closeCanvasMenu();selected=row.dataset.select;panel='hotspots';render();
  menuItem('Rename',()=>openRename('hotspot',selected));
  menuItem('Duplicate hotspot',()=>$('#duplicate-region').click(),scene.regions.length<500);
  menuItem('Delete hotspot',()=>$('#delete-region').click());showMenu(e.clientX,e.clientY,row);
});
$('#gallery-list').oninput=e=>{const item=e.target.closest('[data-gallery]');if(!item||!scene)return;const g=scene.gallery.find(g=>g.id===item.dataset.gallery);if(g){if(e.target.matches('select')){checkpoint();g.group=e.target.value}else{checkpointField(e.target);g.title=e.target.value}changed()}};
$('#gallery-list').onclick=e=>{const b=e.target.closest('[data-remove-gallery]');if(!b||!scene)return;checkpoint();scene.gallery=scene.gallery.filter(g=>g.id!==b.dataset.removeGallery);changed();renderInspector()};
function setZoom(value,anchor=center){
  if(!scene)return;
  const target=camera.target||{zoom,center:[...center]},next=Math.min(16,Math.max(.15,value));
  const point=anchor.map((v,k)=>target.center[k]+(v-center[k])*zoom/target.zoom);
  const nextCenter=target.center.map((v,k)=>point[k]+(v-point[k])*target.zoom/next);
  moveCamera(next,nextCenter);
}
drawing.addEventListener('wheel',e=>{
  if(!scene)return;
  e.preventDefault();
  if(drag||pan)return;
  const unit=e.deltaMode===1?16:e.deltaMode===2?drawing.clientHeight:1;
  if(!e.ctrlKey&&(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))){
    camera.stop();
    center=[center[0]+(e.shiftKey?e.deltaY:e.deltaX)*unit/fitScale/zoom/scene.width,
      center[1]+(e.shiftKey?0:e.deltaY)*unit/fitScale/zoom/scene.height];
    queueView();return;
  }
  const pixels=Math.max(-160,Math.min(160,e.deltaY*unit));
  setZoom((camera.target?.zoom||zoom)*Math.exp(-pixels*.0015),point(e,false));
},{passive:false});
$('#zoom-in').onclick=()=>setZoom((camera.target?.zoom||zoom)*1.25);
$('#zoom-out').onclick=()=>setZoom((camera.target?.zoom||zoom)/1.25);
$('#fit').onclick=()=>fitView(true);
$('#fit-selection').onclick=fitSelection;
$('#edit-bends').onclick=()=>{tool=tool==='bend'?'select':'bend';render();drawing.focus()};
function updatePanelButtons(){
  const root=$('#studio'),left=!root.classList.contains('scenes-collapsed'),right=!root.classList.contains('inspector-collapsed');
  $('#toggle-scenes').setAttribute('aria-expanded',String(left));
  $('#toggle-inspector').setAttribute('aria-expanded',String(right));
  $('.scene-rail').inert=!left;$('#studio-panel').inert=!right;
  $('#focus-canvas').setAttribute('aria-pressed',String(!left&&!right));
  $('#focus-canvas .button-label').textContent=!left&&!right?'Restore panels':'Focus';
}
let focusPanels=null;
function setPanels(left,right){
  YetbuiltControls.close();
  const root=$('#studio');
  root.classList.toggle('scenes-collapsed',!left);
  root.classList.toggle('inspector-collapsed',!right);
  updatePanelButtons();fitView(true,true);
}
function panelVisibility(){
  const root=$('#studio');
  return [!root.classList.contains('scenes-collapsed'),!root.classList.contains('inspector-collapsed')];
}
function togglePanel(name){
  const [left,right]=panelVisibility();
  focusPanels=null;
  if(name==='scenes')setPanels(!left,!left&&narrowStudio.matches?false:right);
  else setPanels(!right&&narrowStudio.matches?false:left,!right);
}
$('#toggle-scenes').onclick=()=>togglePanel('scenes');
$('#toggle-inspector').onclick=()=>togglePanel('inspector');
$('#focus-canvas').onclick=()=>{
  const [left,right]=panelVisibility();
  if(left||right){focusPanels=[left,right];setPanels(false,false)}
  else{
    const visible=focusPanels||[true,!narrowStudio.matches];
    setPanels(visible[0],visible[1]&&!(visible[0]&&narrowStudio.matches));focusPanels=null;
  }
  drawing.focus({preventScroll:true});
};
if(narrowStudio.matches)setPanels(true,false);
narrowStudio.addEventListener('change',e=>{if(e.matches&&panelVisibility().every(Boolean))setPanels(true,false)});
new ResizeObserver(()=>fitView(false,true)).observe(drawing);
document.addEventListener('keyup',e=>{if(e.code==='Space'){spaceHeld=false;delete drawing.dataset.space}});
window.addEventListener('blur',()=>{spaceHeld=false;pan=null;delete drawing.dataset.space;delete drawing.dataset.panning;camera.stop()});
$('#choose-image').onclick=()=>$('#image-file').click();$('#add-scene').onclick=()=>$('#image-file').click();
$('#image-file').onchange=async e=>{await addFiles(e.target.files);e.target.value=''};
$('#add-linked-scene').onclick=()=>{if(!current())return;pendingLink={sceneId:scene.id,regionId:selected};$('#linked-file').click()};
$('#linked-file').onchange=async e=>{await addFiles(e.target.files,pendingLink);pendingLink=null;e.target.value=''};
$('#replace-image').onclick=()=>$('#replace-file').click();
$('#replace-file').onchange=async e=>{const target=scene,file=e.target.files[0];e.target.value='';if(!target||!file)return;
  try{
    const data=await imageFromFile(file);
    if(!project.scenes.includes(target))return;
    checkpoint();Object.assign(target,data);changed();
    if(scene===target)await selectScene(target.id);
  }catch(error){status(error.message)}};
$('#add-gallery').onclick=()=>$('#gallery-file').click();
async function addGalleryFiles(files){
  const target=scene;if(!target)return;
  let added=false;
  for(const file of files){
    try{
      const data=await imageFromFile(file);
      if(!project.scenes.includes(target))return;
      if(target.gallery.length>=60){status('A scene can contain up to 60 extra views.');break}
      if(!added)checkpoint();
      target.gallery.push({id:uid(),title:sceneName(file),image:data.image});added=true;changed();
    }catch(error){status(error.message)}
  }
  if(added&&scene===target)renderInspector();
}
$('#gallery-file').onchange=async e=>{await addGalleryFiles(e.target.files);e.target.value=''};
let enterCount=0;
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();if(e.target.closest('.canvas-workspace'))return;const files=Array.from(e.dataTransfer.files);if(!files.length)return;if(/\.(yb|json)$/i.test(files[0].name))importFile(files[0]);else if(e.target.closest('#studio-panel')&&scene)addGalleryFiles(files);else addFiles(files)});
$('.canvas-workspace').addEventListener('dragenter',e=>{if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();enterCount++;$('#drop-overlay').hidden=false});
$('.canvas-workspace').addEventListener('dragleave',()=>{enterCount--;if(enterCount<=0){enterCount=0;$('#drop-overlay').hidden=true}});
$('.canvas-workspace').addEventListener('drop',e=>{e.preventDefault();enterCount=0;$('#drop-overlay').hidden=true;const files=e.dataTransfer.files;if(/\.(yb|json)$/i.test(files[0]?.name))importFile(files[0]);else addFiles(files)});
async function exportProject(tour){
  $('#file-menu').open=false;
  if(!project.scenes.length){status('Add a render first.');return}
  if(sketch.length||floorDraft){status('Finish or cancel the current shape before exporting.');return}
  try{
    const contents=tour?YetbuiltExport.html(project):YetbuiltExport.pack(project);
    const saved=await invokeStudio('export_file',{title:project.title+(tour?'-tour':''),tour,package:!tour,contents});
    if(saved)status('');
  }catch(error){status('Export failed · '+String(error))}
}
$('#export').onclick=()=>exportProject(false);
$('#download-viewer').onclick=()=>exportProject(true);
$('#new-project').onclick=async()=>{
  $('#file-menu').open=false;
  if(!canLeaveDraft())return;
  try{await saveProject();await openProject(blankProject())}catch{}
};
$('#attach-brochure').onclick=()=>{$('#file-menu').open=false;$('#brochure-file').click()};
$('#brochure-file').onchange=async e=>{const owner=project,file=e.target.files[0];if(!file)return;if(!/\.pdf$/i.test(file.name)||file.size>25*1024*1024){status('Choose a PDF under 25 MB.');e.target.value='';return}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});if(project!==owner)return;checkpoint();project.brochure={name:file.name.slice(0,120),data:data.replace(/^data:[^;]*;base64,/, 'data:application/pdf;base64,')};changed();render()}catch{status('This brochure could not be opened.')}e.target.value=''};
$('#remove-brochure').onclick=()=>{$('#file-menu').open=false;checkpoint();project.brochure=null;changed();render()};
$('#import').onclick=()=>{$('#file-menu').open=false;$('#import-file').click()};
async function importFile(file){
  if(!file||!canLeaveDraft())return;
  let imported;
  try{
    if(file.size>180*1024*1024)throw Error('Choose a project export under 180 MB.');
    const raw=YetbuiltExport.unpack(await file.text());
    if(!validProject(raw))throw Error('Choose a valid YetBuilt project export.');
    imported=normalizeProject({...raw,id:uid()});
    if(!imported.scenes.some(s=>s.id===imported.startSceneId))imported.startSceneId=imported.scenes[0].id;
    for(const s of imported.scenes){
      const image=await loadSceneImage(s);
      s.width=image.naturalWidth;s.height=image.naturalHeight;
    }
  }catch(error){status('Import failed · '+String(error.message||error));return}
  try{await saveProject();await openProject(imported);changed()}catch(error){status('Save failed · '+String(error))}
}
$('#import-file').onchange=async e=>{await importFile(e.target.files[0]);e.target.value=''};
$('#save').onclick=async()=>{
  if(sketch.length||floorDraft){status('Finish or cancel the current shape before previewing.');return}
  try{await saveProject();await invokeStudio('preview_tour',{id:project.id,contents:YetbuiltExport.html(project)});status('')}
  catch(error){status('Preview failed · '+String(error))}
};
function canLeaveDraft(){return !(sketch.length||floorDraft)||confirm('Discard the unfinished shape?')}
$('#library').onclick=async()=>{
  try{await saveProject();const {projects:all,unreadable}=await YetbuiltStore.list();
    $('#library-warning').hidden=!unreadable;
    $('#library-warning').textContent=unreadable===1?'One project file could not be read.':unreadable+' project files could not be read.';
    $('#saved-views').innerHTML=all.length?all.map(p=>'<div class="saved-card"><button data-open="'+esc(p.id)+'"><strong>'+esc(p.title)+'</strong><small>'+p.scene_count+' scene'+(p.scene_count===1?'':'s')+'</small></button><button class="danger" data-remove="'+esc(p.id)+'" aria-label="Delete '+esc(p.title)+'">Delete</button></div>').join(''):'<p>No saved projects yet.</p>';
    $('#library-dialog').showModal();
    $('#saved-views').onclick=async e=>{
      const remove=e.target.closest('[data-remove]'),open=e.target.closest('[data-open]');
      try{
        if(remove&&confirm('Delete this saved project?')){
          await YetbuiltStore.remove(remove.dataset.remove);
          if(project.id===remove.dataset.remove)await openProject(blankProject());
          remove.closest('.saved-card').remove();
          if(!$('#saved-views').children.length)$('#saved-views').textContent='No saved projects yet.';
        }else if(open&&canLeaveDraft()){
          await openProject(await YetbuiltStore.open(open.dataset.open));$('#library-dialog').close();
        }
      }catch(error){status('Project library · '+String(error))}
    };
  }catch(error){status('Project library · '+String(error))}
};
$('#close-library').onclick=()=>$('#library-dialog').close();
$('#file-menu').addEventListener('toggle',()=>{if($('#file-menu').open){YetbuiltControls.close();closeCanvasMenu()}});
$('#file-menu').addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const menu=$('#file-menu');
  const items=[...menu.querySelectorAll('.project-actions button:enabled:not([hidden])')];
  const current=items.indexOf(document.activeElement);
  if(!items.length)return;
  e.preventDefault();e.stopPropagation();menu.open=true;
  if(e.key==='Home'||(current<0&&e.key==='ArrowDown'))items[0].focus();
  else if(e.key==='End'||current<0)items.at(-1).focus();
  else items[(current+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
});
$('#file-menu').addEventListener('focusout',e=>{
  if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#file-menu'))$('#file-menu').open=false},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#file-menu').open){e.stopImmediatePropagation();$('#file-menu').open=false;$('#file-menu summary').focus()}},true);
$('#guide').onclick=()=>{$('#file-menu').open=false;$('#guide-dialog').showModal()};$('#close-guide').onclick=()=>$('#guide-dialog').close();
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.isComposing||drag||pan)return;
  if(e.code==='Space'&&!e.target.closest('input,textarea,select,button,[role=combobox]')){e.preventDefault();spaceHeld=true;drawing.dataset.space='true';return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject().catch(()=>{});return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='o'){e.preventDefault();if(!$('#library-dialog').open)$('#library').click();return}
  if(e.target.closest('input,textarea,select'))return;
  if(!$('#monitor').hidden)return;
  if(current()&&!sketch.length&&!floorDraft){
    if(e.key==='F2'){e.preventDefault();openRename('hotspot',selected);return}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();$('#duplicate-region').click();return}
  }
  const steps={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const step=steps[e.key];
  if(step&&current()&&['select','bend'].includes(tool)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.closest('#drawing')){
    e.preventDefault();
    const distance=e.shiftKey?10:1, r=current();
    const points=geom.translate(r.points,step[0]*distance/scene.width,step[1]*distance/scene.height,r.bends);
    if(points[0][0]!==r.points[0][0]||points[0][1]!==r.points[0][1]){
      checkpoint();r.points=points;changed();drawing.focus({preventScroll:true});renderDrawing();
    }
    return;
  }
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&(key==='z'||key==='y')){e.preventDefault();historyStep(key==='z'&&!e.shiftKey);return}
  if(key==='f'&&scene&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(e.shiftKey)fitSelection();else fitView(true);return}
  if(e.key==='Escape'){sketch=[];floorDraft=null;drag=null;render()}
  if(e.key==='Enter'&&sketch.length>=3){e.preventDefault();finish()}
  if((e.key==='Delete'||e.key==='Backspace')&&e.target.closest('#drawing')){e.preventDefault();$('#delete-region').click()}
  if(e.target.dataset.region&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selected=e.target.dataset.region;tool='select';panel='hotspots';drawing.focus({preventScroll:true});render()}
  const shortcuts={v:'select',h:'hand',b:'box',t:'text',o:'oval',p:'outline',c:'bend'};if(shortcuts[key]&&!e.ctrlKey&&!e.metaKey){tool=shortcuts[key];sketch=[];floorDraft=null;render()}
});
let closing=false;
window.closeStudio=async()=>{
  if(closing||!canLeaveDraft())return;
  closing=true;
  try{await saveProject();await invokeStudio('finish_close')}
  catch(error){closing=false;status('Could not close safely · '+String(error))}
};
render();
invokeStudio('editor_ready').catch(error=>status('Desktop connection failed · '+String(error)));
