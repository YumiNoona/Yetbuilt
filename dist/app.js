'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const icons = {
  layers:'<path d="m3 8 9-5 9 5-9 5zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
  building:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h1m5 0h1m-7 4h1m5 0h1m-7 4h1m5 0h1m-5 6v-3h3v3"/>',
  tower:'<path d="M3 21h18M6 21V6l8-3v18m0-13 4 2v11M8.5 9l3-1m-3 5 3-1m-3 5 3-1"/>',
  plan:'<path d="M3 3h18v18H3zM3 12h7m4 0h7M10 3v5m0 7v6m4-9V8"/>',
  sofa:'<path d="M5 12V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M4 17v3m16-3v3"/><path d="M5 17h14a2 2 0 0 0 2-2v-4a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0v4a2 2 0 0 0 2 2z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.1 2c-1 .8-1.6 1.3-1.6 2.8m0 2.7h.01"/>',
  cursor:'<path d="m5 3 13 10-7 1-3 6z"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.2"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  expand:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m4 18 5-5 3 2 5-6 4 5"/>'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

const unitData = {
  A:{bhk:5, carpet:2820, balcony:320, built:3470},
  B:{bhk:3, carpet:1540, balcony:150, built:1920},
  C:{bhk:3, carpet:1620, balcony:165, built:2010},
  D:{bhk:2, carpet:1080, balcony:105, built:1380},
  E:{bhk:2, carpet:1120, balcony:120, built:1430}
};
const tones = {5:'sage',3:'sand',2:'clay'};
const pad = n => String(n).padStart(2,'0');
const fmt = n => n.toLocaleString('en-IN')+' sq ft';
const unitName = u => pad(state.floor)+u;
const visual = $('#visual'), inspector = $('#inspector'), modal = $('#modal');
const state = {view:'tower',floor:12,unit:'A',photo:'interior',zoom:1};

function route(view, floor=state.floor, unit=state.unit, photo='interior') {
  const dest='#'+view+'/'+floor+(view==='tower'?'':'/'+unit)+(view==='unit'&&photo==='balcony'?'/balcony':'');
  if(location.hash===dest) readRoute(); else location.hash=dest;
}
function readRoute() {
  const [view,level,unit,photo] = location.hash.slice(1).split('/');
  state.view=['tower','plan','unit'].includes(view)?view:'tower';
  state.floor=/^(?:[1-9]|1[0-9]|20)$/.test(level)?Number(level):12;
  state.unit=Object.hasOwn(unitData,unit)?unit:'A';
  state.photo=photo==='balcony'?'balcony':'interior';
  state.zoom=1;
  render();
}
function miniPlan(type) {
  const rooms={5:'M8 8v10h9V8m0 10v12h9m-18-7h9m9-15v12h9m-9 3v7',3:'M8 19h12V8m0 10h14M15 19v11m11-12v12',2:'M8 19h12V8m0 16h14m-9 0v6'};
  return '<span aria-hidden="true" class="mini-plan '+tones[type]+'"><svg viewBox="0 0 42 38" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6h30v26H6z"/><path d="'+rooms[type]+'"/><path stroke-width=".7" d="M9 9h4v4H9zm20 18h4v2h-4z"/></svg></span>';
}
function floorHeading(label) {
  return '<div class="eyebrow">'+label+'</div><div class="inspect-head"><h2 class="section-title">Floor '+pad(state.floor)+'</h2><button class="icon-btn" data-op="levels" aria-label="Choose a floor" title="Choose a floor">'+icon('layers')+'</button></div>';
}
function renderInspector() {
  const u=unitData[state.unit];
  if(state.view==='tower') {
    inspector.innerHTML=floorHeading('Floor selection')+
      '<div class="floor-range"><span>01</span><input id="level-slider" aria-label="Selected floor" type="range" min="1" max="20" value="'+state.floor+'"><span>20</span></div>'+
      '<div class="mix-heading"><h3>Residence mix</h3><span>5 units</span></div>'+
      '<div class="mix-list">'+[5,3,2].map(type=>'<div class="mix-row">'+miniPlan(type)+'<span>'+type+' BHK</span><small>'+ (type===5?'1 residence':'2 residences')+'</small></div>').join('')+'</div>'+
      '<button class="primary" data-op="to-plan">'+icon('plan')+'View floor plan</button>';
  } else if(state.view==='plan') {
    inspector.innerHTML=floorHeading('Typical floor plan')+'<div class="unit-list">'+Object.entries(unitData).map(([letter,v])=>'<button class="unit-option" data-go-unit="'+letter+'"><span class="unit-letter">'+letter+'</span><span class="unit-title">Residence '+unitName(letter)+'</span><span class="unit-opt-type">'+v.bhk+' BHK</span></button>').join('')+'</div><div id="unit-preview"></div><button class="primary" data-op="to-unit">'+icon('sofa')+'Explore residence</button>';
    updatePlan();
  } else {
    inspector.innerHTML='<button class="floor-link" data-op="levels">'+icon('layers')+'Floor '+pad(state.floor)+icon('down')+'</button><h2 class="section-title unit-heading">Residence '+unitName(state.unit)+'</h2><p class="desc">'+u.bhk+' bedrooms, hall &amp; kitchen</p>'+
      '<dl class="residence-facts"><dt>RERA carpet area</dt><dd>'+fmt(u.carpet)+'</dd><dt>Balcony area</dt><dd>'+fmt(u.balcony)+'</dd><dt>Built-up area</dt><dd>'+fmt(u.built)+'</dd></dl>'+
      '<p class="inspector-note">Illustrative areas and views</p><label class="unit-label" for="choose-unit">Residence</label><select id="choose-unit" class="unit-switch">'+Object.keys(unitData).map(letter=>'<option value="'+letter+'" '+(letter===state.unit?'selected':'')+'>'+unitName(letter)+' · '+unitData[letter].bhk+' BHK</option>').join('')+'</select><button class="primary" data-op="to-plan">'+icon('plan')+'Return to floor plan</button>';
  }
}
function controls(zoom) {
  return '<div class="controls glass">'+(zoom?'<button data-op="out" aria-label="Zoom out">'+icon('minus')+'</button><button data-op="in" aria-label="Zoom in">'+icon('plus')+'</button><span class="separator"></span>':'')+'<button data-op="expand" aria-label="Toggle full screen" title="Full screen">'+icon('expand')+'</button></div>';
}
const portrait=window.matchMedia('(max-width: 480px) and (orientation: portrait)');
function sceneBox() {
  return portrait.matches ? '0 0 1536 1024' : '130 0 1820.444 1024';
}
portrait.addEventListener('change',()=>{const svg=$('.tower-map');if(svg)svg.setAttribute('viewBox',sceneBox())});
function towerScene(){
  const paths=Array.from({length:20},(_,i)=>{
    const hi=facade.xs.map((x,j)=>x+','+facade.edges[j][i]),lo=facade.xs.map((x,j)=>x+','+facade.edges[j][i+1]).reverse();
    return '<polygon class="tower-hit" points="'+hi.concat(lo).join(' ')+'" data-floor="'+(20-i)+'" tabindex="0" role="button" aria-label="Open floor '+(20-i)+'"/>';
  }).join('');
  return '<svg class="tower-map" role="group" aria-label="Interactive building elevation" viewBox="'+sceneBox()+'" preserveAspectRatio="xMidYMid slice"><g id="tower-world"><image href="assets/tower.webp" width="1536" height="1024" transform="translate(3072 0) scale(-1 1)" aria-hidden="true"/><image href="assets/tower.webp" width="'+facade.width+'" height="'+facade.height+'" aria-hidden="true"/>'+paths+'<g class="floor-pointer" aria-hidden="true"><path id="leader" fill="none" stroke="white" stroke-width="2"/><circle id="anchor" r="4" fill="white"/><g id="callout"><rect width="122" height="46" rx="23" fill="#213334" fill-opacity=".85" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.5"/><text x="61" text-anchor="middle" y="30" fill="white">Floor 12</text></g></g></g></svg>'+controls(true);
}
function markFloor() {
  $$('.floor-key').forEach(b=>{const active=Number(b.dataset.level)===state.floor;b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)});
  if(state.view!=='tower') return;
  $$('.tower-hit').forEach(p=>p.classList.toggle('selected',Number(p.dataset.floor)===state.floor));
  const i=20-state.floor, last=facade.xs.length-1, x=facade.xs[last]-4, y=(facade.edges[last][i]+facade.edges[last][i+1])/2;
  const labelX=x+63;
  $('#leader').setAttribute('d','M'+x+' '+y+'H'+labelX);
  $('#anchor').setAttribute('cx',x);$('#anchor').setAttribute('cy',y);
  $('#callout').setAttribute('transform','translate('+labelX+' '+(y-23)+')');
  $('#callout text').textContent='Floor '+pad(state.floor);
}
function setFloor(floor) {
  if(!Number.isInteger(floor)||floor<1||floor>20||state.floor===floor)return;
  state.floor=floor;
  const suffix=state.view==='tower'?'':'/'+state.unit+(state.view==='unit'&&state.photo==='balcony'?'/balcony':'');
  history.replaceState(null,'','#'+state.view+'/'+floor+suffix);
  if(state.view==='tower'){
    markFloor();
    $('.section-title',inspector).textContent='Floor '+pad(floor);
    $('#level-slider').value=floor;
  }else render();
}
function updatePlan() {
  if(state.view!=='plan')return;
  const u=unitData[state.unit];
  $$('[data-unit]',visual).forEach(el=>{const active=el.dataset.unit===state.unit;el.classList.toggle('is-active',active);el.setAttribute('aria-pressed',active)});
  $$('.unit-option',inspector).forEach(el=>el.classList.toggle('on',el.dataset.goUnit===state.unit));
  const p=$('#unit-preview');if(p)p.innerHTML='<img src="assets/interior-'+u.bhk+'.webp" alt=""><div><strong>'+u.bhk+' BHK · '+unitName(state.unit)+'</strong><span>'+fmt(u.carpet)+' carpet area</span></div>';
}
function pointUnit(letter) {
  if(!Object.hasOwn(unitData,letter)||letter===state.unit)return;
  state.unit=letter;updatePlan();
}
function render(){
  document.querySelector('#visual-card').dataset.view=state.view;
  $$('.modes button').forEach(b=>{b.classList.toggle('on',b.dataset.mode===state.view);b.setAttribute('aria-pressed',b.dataset.mode===state.view)});
  const unit=unitData[state.unit], isBalcony=state.photo==='balcony';
  if(state.view==='tower') visual.innerHTML=towerScene();
  else if(state.view==='plan') visual.innerHTML='<div class="plan-stage">'+$('#plan-template').innerHTML+'</div>'+controls(true);
  else visual.innerHTML='<img class="photo" src="assets/'+(isBalcony?'balcony':'interior-'+unit.bhk)+'.webp" alt="'+(isBalcony?'Illustrative planted balcony looking across green hills':unit.bhk+' BHK sample living and dining interior')+'">'+'<div class="image-tabs"><button data-photo="interior" class="'+(!isBalcony?'on':'')+'">Interior</button><button data-photo="balcony" class="'+(isBalcony?'on':'')+'">Balcony view</button></div>'+controls(false);
  $('#caption').innerHTML=icon(state.view==='unit'?'image':'cursor')+(state.view==='tower'?'Hover over a floor to highlight it. Click to explore.':state.view==='plan'?'Hover over a residence for details. Click to step inside.':isBalcony?'Balcony outlook · Illustrative view':'Living and dining room · '+unit.bhk+' BHK interior');
  renderInspector();markFloor();applyZoom();
}
function applyZoom(){
  const plus=$('[data-op="in"]',visual),minus=$('[data-op="out"]',visual);
  if(!plus)return;
  plus.disabled=state.zoom>=2;minus.disabled=state.zoom<=1;
  const z=state.zoom;
  if(state.view==='tower'){
    const mid=Math.floor(facade.xs.length/2), i=20-state.floor;
    const cx=facade.width/2,cy=(facade.edges[mid][i]+facade.edges[mid][i+1])/2;
    const tx=Math.max(facade.width*(1-z),Math.min(0,cx*(1-z))),ty=Math.max(facade.height*(1-z),Math.min(0,cy*(1-z)));
    $('#tower-world').setAttribute('transform','translate('+tx+' '+ty+') scale('+z+')');
  }else{
    const box=$('.plan-stage svg');
    if(box){const w=1000/z,h=760/z;const unitEl=$('[data-unit="'+state.unit+'"]',box),bounds=unitEl.getBBox();const x=Math.max(0,Math.min(1000-w,bounds.x+bounds.width/2-w/2)),y=Math.max(0,Math.min(760-h,bounds.y+bounds.height/2-h/2));box.setAttribute('viewBox',[x,y,w,h].join(' '));}
  }
}
function fullMode(){
  const card=$('#visual-card');
  if(document.fullscreenElement){document.exitFullscreen();return}
  if(card.classList.contains('expanded')){card.classList.remove('expanded');return}
  if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>card.classList.add('expanded'));else card.classList.add('expanded');
}
function showFloors(){
  showDialog('Choose a floor','<div class="floor-keys">'+Array.from({length:20},(_,i)=>'<button class="floor-key '+(i+1===state.floor?'on':'')+'" data-level="'+(i+1)+'" aria-pressed="'+(i+1===state.floor)+'" aria-label="Select floor '+(i+1)+'">'+pad(i+1)+'</button>').join('')+'</div>');
}
function previewTarget(e){
  const floor=e.target.closest('[data-floor]'),unit=e.target.closest('[data-unit],[data-go-unit]');
  if(floor)setFloor(Number(floor.dataset.floor));
  if(unit)pointUnit(unit.dataset.unit||unit.dataset.goUnit);
}
document.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')previewTarget(e)});
document.addEventListener('focusin',previewTarget);
document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-floor],[data-unit]');if(!b)return;
  if(b.dataset.mode){route(b.dataset.mode);return}
  if(b.dataset.level){setFloor(Number(b.dataset.level));modal.close();return}
  if(b.dataset.floor){route('plan',Number(b.dataset.floor));return}
  if(b.dataset.unit||b.dataset.goUnit){route('unit',state.floor,b.dataset.unit||b.dataset.goUnit);return}
  if(b.dataset.photo){route('unit',state.floor,state.unit,b.dataset.photo);return}
  switch(b.dataset.op){
    case 'levels':showFloors();break;

    case 'to-plan':route('plan');break;
    case 'to-unit':route('unit');break;
    case 'in':case 'out':state.zoom=Math.max(1,Math.min(2,state.zoom+(b.dataset.op==='in'?.25:-.25)));applyZoom();break;
    case 'expand':fullMode();break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')$('#visual-card').classList.remove('expanded');
  const target=e.target.closest('[data-unit],[data-floor]');
  if(target&&(e.key==='Enter'||e.key===' ')){e.preventDefault();target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
});
document.addEventListener('input',e=>{if(e.target.id==='level-slider')setFloor(Number(e.target.value))});
document.addEventListener('change',e=>{if(e.target.id==='choose-unit')route('unit',state.floor,e.target.value)});
const gallery=[['tower','Building exterior'],['interior-5','5 BHK interior'],['interior-3','3 BHK interior'],['interior-2','2 BHK interior'],['balcony','Balcony outlook']];
function showDialog(title,body){
  $('#dialog-title').textContent=title;$('#dialog-body').innerHTML=body;
  if(!modal.open)modal.showModal();
}
function showGallery(){
  showDialog('Image gallery','<div class="gallery-grid">'+gallery.map(([file,title],i)=>'<button data-gallery="'+i+'"><img src="assets/'+file+'.webp" alt="">'+title+'</button>').join('')+'</div>');
}
$('#gallery-nav').onclick=showGallery;
$('#help-button').onclick=()=>showDialog('How to explore','<ol class="help-steps"><li><strong>Choose a floor.</strong> Hover over the tower to highlight a level. Click or tap the level to open its plan. Use the floor slider with the arrow keys, or open the floor picker.</li><li><strong>Choose a residence.</strong> Point to an apartment on the drawing to preview its type and carpet area. Select the apartment to see inside.</li><li><strong>Explore the apartment.</strong> Switch between the interior and balcony view, or return to the floor plan to compare residences.</li></ol>');
$('#close-modal').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target===modal){modal.close();return}
  const item=e.target.closest('[data-gallery]');if(item){const [file,title]=gallery[Number(item.dataset.gallery)];showDialog(title,'<img class="gallery-large" src="assets/'+file+'.webp" alt="'+title+'"><button class="gallery-back">All images</button>');$('.gallery-back').focus()}
  if(e.target.closest('.gallery-back'))showGallery();
});
window.addEventListener('hashchange',readRoute);
readRoute();



