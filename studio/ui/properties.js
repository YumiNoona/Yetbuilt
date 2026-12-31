'use strict';
window.layerDesign=(()=>{
  const root=$('#hotspot-shape');
  const button=(name,label,attrs='')=>'<button type="button" aria-label="'+label+'" title="'+label+'" '+attrs+'>'+icon(name)+'</button>';
  const prop=(key,label,min,max,step=1)=>'<label class="val">'+label+'<input type="number" data-prop="'+key+'" aria-label="'+label+'" step="'+step+'" min="'+min+'" max="'+max+'"></label>';
  const menu=(key,label,list)=>'<label class="pick"><select data-prop="'+key+'" aria-label="'+label+'">'+list.map(v=>'<option>'+v+'</option>').join('')+'</select></label>';
  const segment=(key,values)=>'<div class="segment">'+values.map(v=>button(v,v+' alignment','data-key="'+key+'" data-value="'+v+'"')).join('')+'</div>';
  const section=(title,html,attrs='')=>'<section class="prop-section" '+attrs+'><h3>'+title+'</h3>'+html+'</section>';
  const paintRow=(key,label)=>section(label+button('plus','Add '+label,'data-add="'+key+'"'),
    '<div class="paint-content"><div class="paint-line">'+button('point','Edit '+label,'data-color="'+key+'"')+
    '<input maxlength="7" aria-label="'+label+' hex" data-hex="'+key+'">'+prop(key+'Alpha','%',0,100)+button('eye','Toggle '+label,'data-eye="'+key+'"')+button('minus','Remove '+label,'data-remove="'+key+'"')+'</div>'+
    (key==='stroke'?'<div class="pair">'+menu('dash','Stroke style',['Solid','Dashed','Dotted'])+prop('weight','Weight',0,100,.5)+'</div><div class="stroke-placement">'+menu('strokePosition','Stroke position',['Center','Inside','Outside'])+'</div>':'')+'</div>','data-paint="'+key+'"');
  const keep=['align','bounds','transforms','edit-bends','edge-assist','region-radius'].map(id=>$('#'+id));
  const [align,bounds,transforms,bend,snap,radius]=keep;
  const snapLabel=snap.closest('label');
  const dims=document.createElement('div');dims.className='dimensions';
  dims.append(...Array.from(bounds.children).slice(2));
  dims.insertAdjacentHTML('beforeend',button('link','Constrain proportions','data-toggle="constrain"'));
  root.replaceChildren();
  root.innerHTML=section('Position','<div class="placement"></div><div class="rotation">'+prop('angle','°',-360,360)+'</div>')+
    section('Layout','<div class="sizing"></div>')+
    section('Appearance','<div class="pair">'+prop('opacity','Opacity',0,100)+'<label class="val radius">Radius</label></div>')+
    section('Typography','<textarea rows="2" aria-label="Text content" maxlength="2000" data-prop="content"></textarea>'+
      menu('font','Font family',['Arial','Segoe UI','Georgia','Times New Roman','Courier New','Verdana'])+
      '<div class="pair">'+menu('bold','Weight',['300','400','500','600','700','800'])+prop('size','Size',1,600)+'</div><div class="pair">'+prop('leading','Line %',50,400)+prop('tracking','Spacing',-10,100,.1)+'</div><div class="pair">'+segment('align',['start','middle','end'])+segment('vertical',['top','center','bottom'])+'</div>','id="typography"')+
    section('Image','<div class="media-line"><img alt="">'+menu('fit','Image fit',['Fill','Fit','Stretch'])+button('replace','Replace image','id="swap-media"')+'</div>','id="image-settings"')+
    paintRow('fill','Fill')+paintRow('stroke','Stroke')+
    section('<button type="button" class="effects-toggle" data-toggle="shadow" aria-controls="shadow-params">Effects</button>',
      '<div id="shadow-params"><strong>Drop shadow</strong><div class="pair">'+prop('shadowX','X',-100,100)+prop('offset','Y',-100,100)+'</div><div class="pair">'+prop('blur','Blur',0,100)+prop('shadowAlpha','Opacity',0,100)+'</div></div>')+
    section('Export'+button('download','Export selected layer as SVG','id="layer-export"'),'');
  root.querySelector('.placement').append(align,bounds);
  root.querySelector('.rotation').append(transforms);
  root.querySelector('.sizing').append(dims);
  dims.insertAdjacentHTML('beforebegin','<div id="text-sizing" class="segment">'+button('fit','Fit text width and height','data-sizing="both"')+button('align4','Fit text height','data-sizing="height"')+button('box','Fixed text box','data-sizing="fixed"')+'</div>');
  root.querySelector('.radius').append(radius);
  $('#zoom-controls').prepend(snapLabel);
  snapLabel.title='Snap corners to nearby edges';
  root.querySelector('.prop-section h3').append(bend);
  $('#find-page').onclick=()=>{
    const q=$('#scene-search');if(q.dataset.open){delete q.dataset.open;q.value=''}else q.dataset.open='true';
    renderRail();if(q.dataset.open)q.focus();
  };
  const names={rectangle:'Rectangle',ellipse:'Ellipse',image:'Image',text:'Text',vector:'Vector path'};
  const defaults={opacity:100,angle:0,fillAlpha:100,strokeAlpha:100,weight:2,dash:'Solid',strokePosition:'Center',size:24,leading:120,tracking:0,bold:'400',font:'Arial',align:'start',vertical:'center',content:'',fit:'Fill',shadowX:0,offset:3,blur:5,shadowAlpha:47};
  const title=$('#hotspot-heading');
  function sync(r){
    const text=r.kind==='text',image=r.kind==='image';
    title.textContent=Object.hasOwn(names,r.kind)?names[r.kind]:'Vector path';
    title.title=r.title;
    $('.stroke-placement').hidden=text;
    $('#typography').hidden=!text;
    $('#text-sizing').hidden=!text;
    for(const el of $$('[data-sizing]'))el.setAttribute('aria-pressed',String(el.dataset.sizing===(r.sizing||'fixed')));
    $('#image-settings').hidden=!image;
    if(image)$('#image-settings img').src=r.media;
    bend.hidden=text||image;
    root.querySelector('.radius').hidden=text;
    for(const el of root.querySelectorAll('[data-prop]'))el.value=r[el.dataset.prop]??defaults[el.dataset.prop];
    for(const el of root.querySelectorAll('[data-key]'))el.setAttribute('aria-pressed',String((r[el.dataset.key]??defaults[el.dataset.key])===el.dataset.value));
    for(const el of root.querySelectorAll('[data-toggle]'))el.setAttribute('aria-pressed',String(!!r[el.dataset.toggle]));
    $('#shadow-params').hidden=!r.shadow;
    const effects=$('[data-toggle=shadow]');
    effects.innerHTML='Effects'+icon(r.shadow?'minus':'plus');
    effects.title=r.shadow?'Remove drop shadow':'Add drop shadow';
    for(const key of ['fill','stroke']){
      const pane=root.querySelector('[data-paint='+key+']');
      const color=r[key],hidden=key==='fill'?r.hideFill:r.hideStroke;
      pane.hidden=image&&key==='fill';
      pane.querySelector('.paint-content').hidden=!color;
      pane.querySelector('[data-add]').hidden=!!color;
      pane.querySelector('[data-eye]').innerHTML=icon(hidden?'blind':'eye');
      pane.querySelector('[data-hex]').value=String(color||'').slice(1).toUpperCase();
      pane.querySelector('[data-color]').style.backgroundColor=color||'transparent';
    }
  }
  function paint(){
    const rows=scene.regions.filter(r=>!r.editorHidden);
    $$('#region-layer > path[data-region]').forEach((path,i)=>paintLayer(path,rows[i],scene,true));
  }
function fitText(r){
    if(!['both','height'].includes(r.sizing))return;
    const lines=r.content.split('\n'),size=r.size||24;
    const measure=document.createElement('canvas').getContext('2d');
    measure.font=(r.bold||400)+' '+size+'px "' + (r.font||'Arial')+'"';
    const length=Math.max(1,...lines.map(line=>measure.measureText(line).width+(r.tracking||0)*line.length));
    const xs=r.points.map(p=>p[0]),ys=r.points.map(p=>p[1]);
    const w=r.sizing==='both'?Math.min(1,(length+4)/scene.width):Math.max(...xs)-Math.min(...xs);
    const h=Math.min(1,(lines.length*size*(r.leading||120)/100+2)/scene.height);
    const x=Math.min(1-w,...xs),y=Math.min(1-h,...ys);
    r.points=box([x,y],[x+w,y+h]);
}
  function update(changes,field){
    const r=current();if(!r)return;
    if(field)checkpointField(field);else checkpoint();
    Object.assign(r,changes);
    if(r.kind==='text'&&['content','sizing','size','font','bold','leading','tracking'].some(k=>k in changes))fitText(r);
    if('content' in changes){r.title=r.content.trim().slice(0,80)||'Text';$('#region-title').value=r.title;renderRegionList()}
    changed();renderDrawing();updateHistory();
    if(!field){sync(r);YetbuiltControls.sync()}
  }
  root.addEventListener('input',e=>{
    const f=e.target,k=f.dataset.prop;if(!k)return;
    const numeric=f.type==='number';
    if(numeric&&!f.validity.valid||numeric&&!f.value)return;
    update({[k]:numeric?f.valueAsNumber:f.value},f.matches('select')?null:f);
  });
  root.addEventListener('change',e=>{
    const f=e.target,k=f.dataset.hex;
    if(k){const hex=f.value.replace(/^#/,'');if(/^[\da-f]{6}$/i.test(hex))update({[k]:'#'+hex});else sync(current())}
    if(f.type==='number'&&f.dataset.prop)f.value=current()[f.dataset.prop]??defaults[f.dataset.prop];
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button'),r=current();if(!b||!r)return;
    const {key,value,add,eye,remove,toggle,color}=b.dataset;
    if(b.dataset.sizing)update({sizing:b.dataset.sizing});
    if(key)update({[key]:value});
    if(toggle){
      update({[toggle]:!r[toggle]});
      if(toggle==='shadow'&&r.shadow)$('#shadow-params').scrollIntoView({block:'nearest'});
    }
    if(add)update({[add]:add==='fill'?'#d9d9d9':'#228aff',[add==='fill'?'hideFill':'hideStroke']:false});
    if(eye||remove){
      const k=eye||remove,prop=k==='fill'?'hideFill':'hideStroke';
      if(remove)update({[k]:null,[prop]:false,[k+'Alpha']:100});else update({[prop]:!r[prop]});
    }
    if(color)openPalette(b,color);
  });
  function addText(p){
    const width=.34,height=.16,x=Math.min(1-width,p[0]),y=Math.min(1-height,p[1]);
    if(scene.regions.length>=500)return status('Layer limit reached.');
    addRegion(box([x,y],[x+width,y+height]),'View','Text',null,{kind:'text',size:Math.max(10,Math.round(scene.height*.05)),fill:'#ffffff',content:'Text',radius:0});
    const input=$('#typography textarea');input.focus();input.select();
  }
  const file=$('#overlay-file');
  let replacing=null;
  $('#insert-image').onclick=()=>{if(scene&&canLeaveDraft()){replacing=null;file.click()}};
  $('#swap-media').onclick=()=>{replacing=current();file.click()};
  file.onchange=async()=>{
    const owner=scene,target=replacing;
    try{
      const source=file.files[0];if(!source)return;
      const data=await imageFromFile(source);if(scene!==owner)return;
      if(target){if(target===current())update({media:data.image});return}
      const scale=.4*Math.min(scene.width/data.width,scene.height/data.height);
      const dx=scale*data.width/scene.width/2,dy=scale*data.height/scene.height/2;
      addRegion(box([.5-dx,.5-dy],[.5+dx,.5+dy]),'View',sceneName(source),null,{kind:'image',media:data.image,radius:0,constrain:true});
    }catch(error){status(error.message)}finally{file.value=''}
  };
  $('#layer-export').onclick=()=>{
    const r=current();if(!r)return;
    const doc=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=$('#region-layer path[data-region].selected').cloneNode(false);
    path.removeAttribute('style');doc.append(path);
    if(!r.fill&&!r.stroke&&!['text','image'].includes(r.kind)){
      const look=appearance.resolve(r,project);
      path.setAttribute('fill',look.color);path.setAttribute('fill-opacity',look.opacity);path.setAttribute('stroke',look.color);
    }
    paintLayer(path,r,scene);
    doc.setAttribute('viewBox','0 0 '+scene.width+' '+scene.height);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:'image/svg+xml'}));
    a.download=r.title+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };


  const picker=document.createElement('dialog');picker.id='color-studio';
  picker.innerHTML='<header><strong>Custom colour</strong>'+button('close','Close palette')+'</header>'+
    '<canvas width="236" height="154" aria-label="Saturation and brightness"></canvas><div class="spectrum">'+button('pipette','Pick screen colour')+
    '<input aria-label="Hue" type="range" min="0" max="359"><input aria-label="Colour opacity" type="range" min="0" max="100"></div>'+
    '<div class="pair"><label>Hex<input id="hex-code" maxlength="6"></label><label>Opacity %<input type="number" min="0" max="100"></label></div><h3>On this page</h3><div class="palette"></div>';
  document.body.append(picker);
  const canvas=picker.querySelector('canvas'),ctx=canvas.getContext('2d'),[hue,alpha,hex,percent]=picker.querySelectorAll('input');
  const [exit,dropper]=picker.querySelectorAll('button');
  let colorKey,saturation,brightness,dirtyColor=false;
  exit.onclick=()=>picker.close();
  picker.onclick=e=>{if(e.target===picker&&e.clientX<picker.getBoundingClientRect().left||e.target===picker&&e.clientX>picker.getBoundingClientRect().right)picker.close()};
  dropper.hidden=!window.EyeDropper;
  dropper.onclick=async()=>{try{const result=await new EyeDropper().open();if(picker.open)choose(result.sRGBHex)}catch{}};
  function draw(){
    const {width:w,height:h}=canvas;
    ctx.fillStyle='hsl('+hue.value+' 100% 50%)';ctx.fillRect(0,0,w,h);
    const white=ctx.createLinearGradient(0,0,w,0),black=ctx.createLinearGradient(0,0,0,h);
    white.addColorStop(0,'white');white.addColorStop(1,'#fff0');
    black.addColorStop(0,'#0000');black.addColorStop(1,'black');
    for(const gradient of [white,black]){ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)}
    ctx.beginPath();ctx.arc(Math.max(5,Math.min(w-5,saturation*w)),Math.max(5,Math.min(h-5,(1-brightness)*h)),5,0,2*Math.PI);
    ctx.strokeStyle='#0008';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
  }
  function publish(value){
    if(!dirtyColor){checkpoint();dirtyColor=true}
    hex.value=value.slice(1).toUpperCase();percent.value=alpha.value;
    alpha.style.background='linear-gradient(to right,#444,'+value+')';
    Object.assign(current(),{[colorKey]:value,[colorKey+'Alpha']:+alpha.value});
    changed();renderDrawing();sync(current());updateHistory();
  }
  function choose(value,initial=false){
    const [r,g,b]=value.slice(1).match(/../g).map(n=>parseInt(n,16)/255);
    brightness=Math.max(r,g,b);
    const delta=brightness-Math.min(r,g,b);
    saturation=brightness?delta/brightness:0;
    hue.value=delta?((brightness===r?(g-b)/delta:brightness===g?2+(b-r)/delta:4+(r-g)/delta)*60+360)%360:0;
    draw();hex.value=value.slice(1).toUpperCase();percent.value=alpha.value;alpha.style.background='linear-gradient(to right,#444,'+value+')';
    if(!initial)publish(value);
  }
  function recolor(){
    draw();
    const value=[5,3,1].map(n=>{
      const k=(n+hue.value/60)%6;
      return Math.round(255*brightness*(1-saturation*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
    });
    publish('#'+value.join(''));
  }
  hue.oninput=recolor;alpha.oninput=()=>publish(current()[colorKey]);
  percent.onchange=()=>{alpha.value=percent.value;alpha.oninput()};
  hex.onchange=()=>{if(/^[a-f0-9]{6}$/i.test(hex.value))choose('#'+hex.value);else hex.value=current()[colorKey].slice(1)};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);canvas.onpointermove(e)};
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return;
    saturation=Math.min(1,Math.max(0,e.offsetX/canvas.clientWidth));brightness=1-Math.min(1,Math.max(0,e.offsetY/canvas.clientHeight));recolor();
  };
  function openPalette(b,key){
    colorKey=key;const r=current();
    const colors=new Set(scene.regions.flatMap(row=>[row.fill,row.stroke,appearance.resolve(row,project).color]));
    const palette=picker.querySelector('.palette');palette.replaceChildren();
    for(const value of new Set([...colors,'#ffffff','#151515','#fa5555','#f59748','#ffd34e','#70cc81','#3cb4cc','#528cff','#c57bff'])){
      if(!/^#[a-f0-9]{6}$/i.test(value))continue;
      const swatch=document.createElement('button');swatch.title=value;swatch.setAttribute('aria-label',value);
      swatch.style.backgroundColor=value;swatch.onclick=()=>choose(value);palette.append(swatch);
    }
    alpha.value=r[key+'Alpha']??100;
    choose(r[key],true);picker.showModal();
    dirtyColor=false;
    picker.style.left=Math.max(5,$('#studio-panel').getBoundingClientRect().left-picker.offsetWidth-8)+'px';
    picker.style.top=Math.max(5,Math.min(innerHeight-picker.offsetHeight-8,b.getBoundingClientRect().top-190))+'px';
  }
  return {paint,sync,addText};
})();


// Keep the normal input handlers as the single source of validation and repainting.
for(const field of document.querySelectorAll('#hotspot-shape input[type=number]')){
  const label=field.closest('label');
  label.classList.add('scrub');
  label.title='Drag left or right · Shift for larger steps · Click to type';
  label.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||field.disabled)return;
    if(event.target===field&&document.activeElement===field)return;
    event.preventDefault();
    document.activeElement?.blur();
    const start=field.valueAsNumber,step=Number(field.step)||1;
    const low=field.min===''?-Infinity:Number(field.min);
    const high=field.max===''?Infinity:Number(field.max);
    const owner=current(),id=event.pointerId;
    let dragged=false,frame=0,pending;
    label.setPointerCapture(id);
    function move(e){
      if(e.pointerId!==id||owner!==current())return;
      const dx=e.clientX-event.clientX;
      if(!dragged&&Math.abs(dx)<3)return;
      dragged=true;
      label.classList.add('dragging');
      const value=start+Math.round(dx/2)*step*(e.shiftKey?10:1);
      pending=Number(Math.max(low,Math.min(high,value)).toFixed(4));
      if(!frame)frame=requestAnimationFrame(flush);
    }
    function flush(){
      frame=0;
      if(owner!==current()||pending===field.valueAsNumber)return;
      field.value=pending;
      field.dispatchEvent(new Event(field.dataset.prop?'input':'change',{bubbles:true}));
    }
    function end(e){
      if(e.pointerId!==id)return;
      if(frame){cancelAnimationFrame(frame);flush()}
      label.removeEventListener('pointermove',move);
      label.removeEventListener('lostpointercapture',end);
      label.classList.remove('dragging');
      editingField=null;
      if(!dragged&&owner===current()){field.focus();field.select()}
    }
    label.addEventListener('pointermove',move);
    label.addEventListener('lostpointercapture',end);
  });
  label.addEventListener('click',e=>{if(e.target===label)e.preventDefault()});
}
