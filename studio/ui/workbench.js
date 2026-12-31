'use strict';
window.workbench=(()=>{
  const rail=$('#region-list'),monitor=$('#monitor'),frame=monitor.querySelector('iframe');
  const hints={
    text:'Click the canvas to place text',select:'Select or move an area',hand:'Drag to pan',oval:'Drag to draw an ellipse',box:'Drag across the image to draw a rectangle',
    outline:'Click to place corners. Double-click to finish.',bend:'Drag an edge to curve it',
    smart:'Drag around an object to follow its edges',floors:'Drag over a stack of floors, then set the floor count'
  };
  const labels={library:'Open saved projects',live:'Live preview',save:'Play tour in new window', 'focus-canvas':'Toggle focus mode',
    'duplicate-scene':'Duplicate scene','delete-scene':'Delete scene','duplicate-region':'Duplicate layer','delete-region':'Delete layer',
    'set-start':'Set as opening scene','add-gallery':'Add gallery images','edit-bends':'Edit bends',
    'add-linked-scene':'Add a linked image','clear-selection':'Deselect layer','choose-image':'Import renders'};
  $('#import-yb').innerHTML=icon('upload');$('#try-example').innerHTML=icon('layers');
  $('#import-yb').onclick=()=>$('#import-file').click();
  const shortcut={select:'V',hand:'H',box:'B',oval:'O',outline:'P',bend:'C'};
  for(const [id,label] of Object.entries(labels)){
    const b=$('#'+id);b.setAttribute('aria-label',label);b.classList.add('icon-action');
  }
  for(const b of $$('[data-tool]'))b.title=b.getAttribute('aria-label')+(shortcut[b.dataset.tool]?' ('+shortcut[b.dataset.tool]+')':'');
  for(const b of $$('button[aria-label],summary[aria-label]'))if(!b.title)b.title=b.getAttribute('aria-label');
  $('#file-menu summary').innerHTML=icon('dots');
  $('#toggle-scenes').innerHTML=icon('side');$('#toggle-inspector').innerHTML=icon('side');
  $('#quick-export').onclick=()=>$('#export').click();
  const pages={shape:'geometry',details:'doc',actions:'flow',appearance:'style'};
  for(const b of $$('[data-hotspot-page]')){
    const label=b.textContent;b.setAttribute('aria-label',label);b.innerHTML=icon(pages[b.dataset.hotspotPage])+'<span>'+label+'</span>';
  }
  const instruction=document.createElement('div');instruction.id='tool-help';instruction.setAttribute('role','status');
  $('.canvas-workspace').append(instruction);
  const tip=$('#tool-tip');document.body.append(tip);
  function tooltip(event){
    const b=event.target.closest('button[title],summary[title]');
    if(!b||b.closest('dialog')||b.disabled)return;
    const box=b.getBoundingClientRect();
    tip.textContent=b.title;tip.hidden=false;
    tip.style.top=(box.top<55?box.bottom+8:box.top-tip.offsetHeight-8)+'px';
    tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,box.left+(box.width-tip.offsetWidth)/2))+'px';
  }
  for(const name of ['pointerover','focusin'])document.addEventListener(name,tooltip);
  for(const name of ['pointerout','focusout','pointerdown','keydown','scroll'])document.addEventListener(name,()=>tip.hidden=true,true);

  function layers(items){
    $('#empty-layers').hidden=!!scene?.regions.length;
    const index=scene?.regions.indexOf(current())??-1;
    $('#layer-up').disabled=index<0||index===scene.regions.length-1;
    $('#layer-down').disabled=index<=0;
    $('[data-transform=front]').disabled=$('#layer-up').disabled;
    $('[data-transform=back]').disabled=$('#layer-down').disabled;
    const scroll=rail.scrollTop;
    rail.innerHTML=items.map(r=>{
      const action=(name,label,glyph,on)=>'<button data-layer-action="'+name+'" aria-pressed="'+!!on+'" title="'+label+'" aria-label="'+label+' '+esc(r.title)+'">'+icon(glyph)+'</button>';
      return '<div class="layer-row'+(r.id===selected?' chosen':'')+'" data-layer="'+esc(r.id)+'">'+
        '<button data-select="'+esc(r.id)+'" aria-pressed="'+(r.id===selected)+'" '+(r.editorHidden||r.editorLocked?'disabled':'draggable="true"')+'>'+
        '<i class="kind-icon">'+icon(['rectangle','ellipse','vector','image','text'].includes(r.kind)?r.kind:r.type==='Floor'?'layers':'vector')+'</i><em>'+esc(r.title||'Untitled area')+'</em>'+(r.targetSceneId?icon('link'):'')+'</button>'+
        action('lock',r.editorLocked?'Unlock':'Lock',r.editorLocked?'lock':'unlock',r.editorLocked)+
        action('hide',r.editorHidden?'Show':'Hide',r.editorHidden?'blind':'eye',r.editorHidden)+'</div>';
    }).join('');
    rail.scrollTop=scroll;
  }
  function reorder(id,to){
    const list=scene.regions,from=list.findIndex(r=>r.id===id);
    if(from<0||to<0||to>=list.length||from===to||list[from].editorLocked)return;
    checkpoint();list.splice(to,0,list.splice(from,1)[0]);changed();render();
    rail.querySelector('.chosen')?.scrollIntoView({block:'nearest'});
  }
  function transform(action){
    const r=current();if(!r)return;
    if(action==='front'||action==='back')return reorder(r.id,action==='front'?scene.regions.length-1:0);
    const dims=[scene.width,scene.height];
    const rotate=action.startsWith('rotate');
    const basis=([x,y])=>{
      if(action==='flipX')return [-x,y];
      if(action==='flipY')return [x,-y];
      return action==='rotateR'?[-y,x]:[y,-x];
    };
    const bounds=[...r.points];
    r.bends?.forEach((bend,i)=>{if(bend)bounds.push(geom.control(r.points[i],r.points[(i+1)%r.points.length],bend))});
    const axes=dims.map((size,i)=>bounds.map(p=>p[i]*size));
    const sizes=axes.map(values=>Math.max(...values)-Math.min(...values));
    const centre=axes.map((values,i)=>Math.min(...values)+sizes[i]/2);
    const extents=rotate?sizes.slice().reverse():sizes;
    if(extents.some((size,i)=>size>dims[i]+1e-6))return status('Reduce the layer size before rotating it.');
    const target=centre.map((v,i)=>Math.max(extents[i]/2,Math.min(dims[i]-extents[i]/2,v)));
    checkpoint();
    if(['image','text'].includes(r.kind)){
      if(rotate)r.angle=((r.angle||0)+(action==='rotateR'?90:-90))%360;
      else if(action==='flipX')r.flipH=!r.flipH;else r.flipV=!r.flipV;
      changed();render();return;
    }
    r.points=r.points.map(p=>basis(p.map((v,i)=>v*dims[i]-centre[i])).map((v,i)=>Math.max(0,Math.min(1,(target[i]+v)/dims[i]))));
    if(r.bends)r.bends=r.bends.map(b=>b&&basis(b.map((v,i)=>v*dims[i])).map((v,i)=>Math.max(-1,Math.min(1,v/dims[i]))));
    changed();render();
}
  function installTransforms(){
  const actions={rotateL:'Rotate left 90 degrees',rotateR:'Rotate right 90 degrees',flipX:'Flip horizontally',flipY:'Flip vertically',front:'Bring to front',back:'Send to back'};
  for(const [key,label] of Object.entries(actions)){
    const b=document.createElement('button');
    b.title=label;b.setAttribute('aria-label',label);b.dataset.transform=key;
    b.innerHTML=icon(key);b.onclick=()=>transform(key);
    $('#transforms').append(b);
  }
}
  installTransforms();
  $('#layer-up').onclick=()=>reorder(selected,scene.regions.indexOf(current())+1);
  $('#layer-down').onclick=()=>reorder(selected,scene.regions.indexOf(current())-1);
  let moving;
  rail.ondragstart=e=>{moving=e.target.closest('[data-select]')?.dataset.select;if(moving)e.dataTransfer.setData('text/plain',moving)};
  rail.ondragover=e=>{if(!moving)return;e.preventDefault();const row=e.target.closest('[data-layer]');rail.querySelector('.drop')?.classList.remove('drop');row?.classList.add('drop')};
  rail.ondragend=()=>{moving=null;rail.querySelector('.drop')?.classList.remove('drop')};
  rail.ondrop=e=>{
    if(!moving)return;
    e.preventDefault();e.stopPropagation();
    const row=e.target.closest('[data-layer]');
    if(row)reorder(moving,scene.regions.findIndex(r=>r.id===row.dataset.layer));
    rail.ondragend();
  };
  rail.onclick=e=>{
    const row=e.target.closest('[data-layer]');if(!row||!canLeaveDraft())return;
    const r=scene.regions.find(r=>r.id===row.dataset.layer);
    const action=e.target.closest('[data-layer-action]')?.dataset.layerAction;
    if(action){
      checkpoint();const prop=action==='lock'?'editorLocked':'editorHidden';r[prop]=!r[prop];
      if(selected===r.id){selected=null;panel='scene'}
      changed();
    }else{
      if(r.editorHidden||r.editorLocked)return;
      selected=r.id;panel='hotspots';tool='select';hotspotPage='shape';
      if(!panelVisibility()[1])setPanels(!narrowStudio.matches,true);
      drawing.focus({preventScroll:true});
    }
    sketch=[];floorDraft=null;render();
    if(action)Array.from(rail.children).find(el=>el.dataset.layer===r.id)?.querySelector('[data-layer-action="'+action+'"]').focus({preventScroll:true});
  };
  // Vertices are relative to the render. Geometry fields are in source pixels.
  function rect(r){
    const x=r.points.map(p=>p[0]*scene.width),y=r.points.map(p=>p[1]*scene.height);
    return [Math.min(...x),Math.min(...y),Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y)];
  }
  const fields=$$('[data-axis]');
  function bounds(){
    if(!current())return;
    const box=rect(current());
    fields.forEach((field,i)=>field.value=Math.round(box[i]));
  }
  for(const field of fields)field.onchange=()=>{
    const r=current();if(!r)return;
    const i=Number(field.dataset.axis),axis=i%2,box=rect(r),size=axis?scene.height:scene.width;
    if(!field.value||!box[axis+2])return bounds();
    const value=Math.min(size-box[i<2?i+2:axis],Math.max(i<2?0:1,field.valueAsNumber));
    if(!Number.isFinite(value)||value===box[i])return bounds();
    checkpointField(field);
    if(i>=2&&r.kind==='text'){r.sizing='fixed';window.layerDesign.sync(r)}
    if(i>=2&&r.constrain){
      const scale=Math.min(value/box[i],(scene.width-box[0])/box[2],(scene.height-box[1])/box[3]);
      for(const p of r.points)for(let j=0;j<2;j++){const start=box[j]/(j?scene.height:scene.width);p[j]=Math.min(1,start+(p[j]-start)*scale)}
      for(const bend of r.bends||[])if(bend)for(let j=0;j<2;j++)bend[j]=Math.max(-1,Math.min(1,bend[j]*scale));
      changed();renderDrawing();updateHistory();return;
    }
    const scale=i<2?1:value/box[i],base=i<2?value:box[axis];
    for(const p of r.points)p[axis]=Math.min(1,Math.max(0,(base+(p[axis]*size-box[axis])*scale)/size));
    if(i>=2)for(const bend of r.bends||[])if(bend)bend[axis]=Math.max(-1,Math.min(1,bend[axis]*scale));
    changed();renderDrawing();updateHistory();
  };
  let timer,lastScene,lastArea;
  function snapshot(){
    if(!scene||monitor.hidden)return null;
    return {...YetbuiltExport.html({...project,startSceneId:scene.id},true,true),selection:selected};
  }
  function refresh(delay=240){
    clearTimeout(timer);
    if(!monitor.hidden&&scene)timer=setTimeout(()=>{frame.src='preview.html'},delay);
  }
  function close(){
    clearTimeout(timer);monitor.hidden=true;frame.removeAttribute('src');
    monitor.classList.remove('expanded');$('#preview-large').setAttribute('aria-pressed','false');
    $('#live').setAttribute('aria-pressed','false');$('.canvas-workspace').inert=false;
    $('#studio').classList.remove('previewing');
  }
  $('#live').onclick=()=>{
    if(!monitor.hidden)return close();
    if(!scene||sketch.length||floorDraft)return status('Complete the drawing before previewing.');
    monitor.hidden=false;$('#live').setAttribute('aria-pressed','true');$('.canvas-workspace').inert=true;
    $('#studio').classList.add('previewing');refresh(0);
  };
  $('#preview-reset').onclick=()=>refresh(0);
  $('#preview-close').onclick=close;
  for(const [id,cls] of [['preview-phone','phone'],['preview-large','expanded']]){
    const b=$('#'+id);b.setAttribute('aria-pressed','false');
    b.onclick=()=>b.setAttribute('aria-pressed',String(monitor.classList.toggle(cls)));
  }
  function sync(){
    $('#live').disabled=$('#quick-export').disabled=!scene;
    if(!scene)close();
    if(selected!==lastArea&&current()&&panel==='hotspots'&&narrowStudio.matches&&!panelVisibility()[1]&&panelVisibility()[0])setPanels(false,true);
    if(scene?.id!==lastScene||selected!==lastArea){
      refresh(0);lastScene=scene?.id;lastArea=selected;
      rail.querySelector('.chosen')?.scrollIntoView({block:'nearest'});
    }
    instruction.textContent=hints[tool]||'';
    instruction.hidden=!scene||tool==='select'||!!sketch.length||!!floorDraft;
    $('#set-start').title=$('#set-start .button-label').textContent;
    $('#set-start').setAttribute('aria-label',$('#set-start').title);
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!monitor.hidden&&!document.querySelector('dialog[open]')){e.stopImmediatePropagation();close();$('#live').focus()}
  },true);
  sync();
  return {layers,bounds,snapshot,refresh,close,sync};
})();

$('#try-example').onclick=async()=>{
  const button=$('#try-example'),owner=project;
  button.disabled=true;
  try{
    const blob=await (await fetch('aurora-preview.webp')).blob();
    const image=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    });
    if(owner!==project||scene)return;
    const tower={id:uid(),title:'Aurora Tower',type:'Building',image,width:640,height:360,gallery:[],regions:[]};
    for(let i=0;i<5;i++){
      const top=.22+i*.082;
      const floor=newRegion(box([.428,top],[.568,top+.08]),'Floor','Floor '+(14-i));
      floor.description='Sample floor. Choose a destination in Interactions to connect a floor plan.';
      floor.appearance={color:'#238dff',opacity:.24};
      tower.regions.unshift(floor);
    }
    await saveProject();
    if(owner!==project||scene)return;
    await openProject({...blankProject(),title:'Aurora sample',startSceneId:tower.id,scenes:[tower]});
    selected=scene.regions[2].id;panel='hotspots';changed();render();
  }catch(error){status('Cannot load example. '+error.message)}
  finally{button.disabled=false}
};
['Left','Centre horizontally','Right','Top','Centre vertically','Bottom'].forEach((label,i)=>{
  const button=document.createElement('button'),axis=i<3?0:1,fraction=(i%3)/2;
  button.title='Align to image · '+label;button.setAttribute('aria-label',button.title);
  button.innerHTML=icon('align'+i);
  button.onclick=()=>{
    const r=current();if(!r)return;
    const values=r.points.map(p=>p[axis]),start=Math.min(...values);
    const delta=(1-Math.max(...values)+start)*fraction-start;
    if(Math.abs(delta)<1e-8)return;
    checkpoint();
    for(const p of r.points)p[axis]=Math.min(1,Math.max(0,p[axis]+delta));
    changed();renderDrawing();updateHistory();
  };
  $('#align').append(button);
});
