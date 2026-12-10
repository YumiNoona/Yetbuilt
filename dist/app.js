'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const nativePopovers='showPopover' in HTMLElement.prototype;
const openPopoverSelector=nativePopovers?':popover-open':'[data-tour-open]';
const tourPopoverOpen=element=>element?.matches(openPopoverSelector);
function setTourPopover(element,open){
  if(!element||tourPopoverOpen(element)===open)return;
  if(nativePopovers){
    if(open)element.showPopover();else element.hidePopover();
    return;
  }
  const newState=open?'open':'closed';
  element.dispatchEvent(Object.assign(new Event('beforetoggle'),{newState}));
  element.toggleAttribute('data-tour-open',open);
  element.dispatchEvent(Object.assign(new Event('toggle'),{newState}));
}
if(!nativePopovers){
  document.documentElement.classList.add('fallback-popovers');
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[popovertarget]');
    const current=$(openPopoverSelector);
    if(trigger){
      e.preventDefault();
      const target=document.getElementById(trigger.getAttribute('popovertarget'));
      if(current&&current!==target)setTourPopover(current,false);
      setTourPopover(target,!tourPopoverOpen(target));
    }else if(current&&!current.contains(e.target))setTourPopover(current,false);
  });
  document.addEventListener('keydown',e=>{
    const current=$(openPopoverSelector);
    if(e.key==='Escape'&&current){
      setTourPopover(current,false);
      $('[popovertarget="'+current.id+'"]')?.focus();
    }
  });
}
const icons = {
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4.5 4.5"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',
  back:'<path d="m14 6-6 6 6 6"/>',
  forward:'<path d="m10 6 6 6-6 6"/>',
  bed:'<path d="M3 17V6m0 9h18v5m-18-3h18M6 10h4v3H6zm6 3V8h6q3 0 3 3v2z"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
  building:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h1m5 0h1m-7 4h1m5 0h1m-7 4h1m5 0h1m-5 6v-3h3v3"/>',
  tower:'<path d="M3 21h18M6 21V6l8-3v18m0-13 4 2v11M8.5 9l3-1m-3 5 3-1m-3 5 3-1"/>',
  plan:'<path d="M3 3h18v18H3zM3 12h7m4 0h7M10 3v5m0 7v6m4-9V8"/>',
  sofa:'<path d="M5 12V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M4 17v3m16-3v3"/><path d="M5 17h14a2 2 0 0 0 2-2v-4a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0v4a2 2 0 0 0 2 2z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.1 2c-1 .8-1.6 1.3-1.6 2.8m0 2.7h.01"/>',
  cursor:'<path d="m5 3 13 10-7 1-3 6z"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.2"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  moon:'<path d="M20.5 14.1A8.7 8.7 0 0 1 9.9 3.5 8.8 8.8 0 1 0 20.5 14.1Z"/>',
  expand:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  shrink:'<path d="M3 9h6V3m12 6h-6V3M3 15h6v6m12-6h-6v6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m4 18 5-5 3 2 5-6 4 5"/>'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

let unitData=YetbuiltPlans.layout(12).units;
const dataForHome=id=>YetbuiltPlans.layout(Number(id.slice(0,2))).units[id[2]];
const renderCollection={
  5:[['living','Grand living'],['grand-dining','Formal dining'],['kitchen','Chef kitchen'],['library','Private library'],['suite','Principal suite'],['entertainment','Entertainment lounge'],['terrace-room','Terrace room']],
  4:[['living','Family living'],['dining','Dining room'],['kitchen','Island kitchen'],['family','Family lounge'],['suite','Principal suite']],
  3:[['living','Living room'],['dining','Dining room'],['kitchen','Kitchen'],['lounge','Garden lounge'],['study','Study and guest room'],['suite','Principal bedroom']],
  2:[['living','Living room'],['dining','Dining nook'],['kitchen','Kitchen'],['nook','Window lounge'],['flex','Flexible room'],['bedroom','Principal bedroom']]
};
const collectionFor=bhk=>renderCollection[bhk]||renderCollection[3];
let renderTicket=0;
const floorPreviewCache=new Map();

const pad = n => String(n).padStart(2,'0');
const visual = $('#visual'), inspector = $('#inspector'), modal = $('#modal');
const stage = $('#visual-card');
const requestedVariant=new URLSearchParams(location.search).get('building');
const savedVariant=requestedVariant||stored('yetbuilt.variant','aurora');
const state = {view:'tower', floor:12, unit:'A', photo:'interior', zoom:1, cameraAngle:0,balconyScene:0,balconyHome:'',variant:Object.hasOwn(heroVariants,savedVariant)?savedVariant:'aurora',light:'day'};
if(requestedVariant||savedVariant!==state.variant)persist('yetbuilt.variant',state.variant);
const communityPlan=()=>window.YetbuiltReturn?.key==='community';
const floorLayout=(variant,floor)=>!communityPlan()&&YetbuiltFloorOverride.layout(variant,floor)||YetbuiltPlans.layout(floor);
const floorDrawing=(variant,floor)=>!communityPlan()&&YetbuiltFloorOverride.drawing(variant,floor)||YetbuiltPlans.drawing(floor);
const floorKind=()=>floorLayout(state.variant,state.floor).kind;
const floorLimit=()=>window.YetbuiltReturn?.key?window.YetbuiltBuildingFloors?.[window.YetbuiltReturn.key]?.[window.YetbuiltReturn.id]?.length||currentHero().floors:currentHero().floors;
const commercialUnit=u=>u?.type==='Retail'||u?.type==='Office suite';
const rooms = {interior:'Living room', bedroom:'Bedroom', balcony:'Balcony'};
const roomLabels={...rooms,balconySunset:'Sunset balcony'};
const balconyScenes=[
  {name:'Breakfast',day:'balcony-2.webp',golden:'balcony-2-golden.webp'},
  {name:'Garden',day:'balcony-3.webp',golden:'balcony-3-golden.webp'},
  {name:'Terrace',day:'balcony-5.webp',golden:'balcony-5-golden.webp'},
  {name:'Hills',day:'balcony-v3.webp',golden:'balcony-v3-golden.webp'},
  {name:'Pool',day:'balcony-pool.webp',golden:'balcony-pool-golden.webp'},
  {name:'Skyline',day:'balcony-skyline.webp',golden:'balcony-skyline-golden.webp'},
  {name:'Play garden',day:'balcony-playgarden.webp',golden:'balcony-playgarden-golden.webp'}
];
function assetPath(file){
  const name=file.replace(/^assets\//,'');
  const category=/^balcony-/.test(name)?'balconies':/^(?:view-|bedroom-|interior-)/.test(name)?'interiors':/^(?:office|office-terrace|meeting-room|cafe|boutique)\.webp$/.test(name)?'commercial':/^(?:community|district)(?:-(?:day|golden))?\.webp$/.test(name)?'heroes':'amenities';
  return 'assets/'+category+'/'+name;
}
const validHome = id => typeof id==='string' && /^(?:0[1-9]|1[0-9]|20)[A-F]$/.test(id) && Object.hasOwn(YetbuiltPlans.layout(Number(id.slice(0,2))).units,id[2]);
function stored(key, fallback) {
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback} catch {return fallback}
}
function persist(key,value) {
  try {localStorage.setItem(key,JSON.stringify(value))} catch {}
}
const lightToggle=document.createElement('button');
lightToggle.className='light-toggle glass';
lightToggle.type='button';
function syncLight(){
  stage.dataset.light=state.light;
  lightToggle.innerHTML=icon(state.light==='golden'?'sun':'moon');
  lightToggle.setAttribute('aria-label',state.light==='golden'?'Switch to daylight view':'Switch to golden hour view');
  lightToggle.setAttribute('aria-pressed',String(state.light==='golden'));
}
let lightShiftTimer;
lightToggle.onclick=()=>{
  state.light=state.light==='golden'?'day':'golden';
  syncLight();
  stage.classList.remove('light-shifting');
  void stage.offsetWidth;
  stage.classList.add('light-shifting');
  clearTimeout(lightShiftTimer);
  lightShiftTimer=setTimeout(()=>stage.classList.remove('light-shifting'),1450);
};
$('.stage-header').append(lightToggle);
syncLight();
const variantSwitch=document.createElement('div');
variantSwitch.className='variant-switch glass';
variantSwitch.setAttribute('role','group');
variantSwitch.setAttribute('aria-label','Choose building');
variantSwitch.innerHTML=heroOrder.map(id=>'<button type="button" data-hero="'+id+'" aria-pressed="false">'+(id==='aurora'?'Aurora':'Serenity')+'</button>').join('');
$('.project-title').append(variantSwitch);
function heroResidenceCount(v){
  const variant=heroOrder.find(id=>heroVariants[id]===v);
  return Array.from({length:v.floors},(_,i)=>{
    const floor=floorLayout(variant,i+1);
    return floor.kind==='retail'||floor.kind==='office'?0:Object.keys(floor.units).length;
  }).reduce((a,b)=>a+b,0);
}
function syncHeroChrome(){
  const v=currentHero();
  stage.dataset.variant=state.variant;
  stage.style.setProperty('--building-image','url("'+heroImage(state.variant,'day')+'")');
  if(!window.YetbuiltReturn){
    $('.project-title h1').textContent=v.name;
    $('.project-meta').innerHTML='<span>'+v.floors+' floors</span><i></i><span>'+heroResidenceCount(v)+' residences</span>';
  }
  variantSwitch.querySelectorAll('[data-hero]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hero===state.variant)));
}
let variantRequest=0;
let variantTimer;
variantSwitch.addEventListener('click',async e=>{
  const id=e.target.closest('[data-hero]')?.dataset.hero;
  if(!heroVariants[id])return;
  const ticket=++variantRequest;
  if(id===state.variant)return;
  const image=new Image();image.src=heroImage(id,'day');
  await Promise.race([image.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,450))]);
  if(ticket!==variantRequest||state.view!=='tower')return;
  state.variant=id;state.floor=Math.min(state.floor,currentHero().floors);state.zoom=1;
  const nextSaved=stored(savedKey(),[]);saved=Array.isArray(nextSaved)?[...new Set(nextSaved.filter(validHome))]:[];
  state.light='day';syncLight();
  unitData=floorLayout(state.variant,state.floor).units;
  if(!unitData[state.unit])state.unit='A';
  persist('yetbuilt.variant',id);
  const url=new URL(location.href);
  url.searchParams.set('building',id);
  url.hash=address('tower',state.floor);
  history.replaceState(null,'',url);
  stage.classList.remove('hero-changing');void stage.offsetWidth;
  render();stage.classList.add('hero-changing');
  clearTimeout(variantTimer);
  variantTimer=setTimeout(()=>stage.classList.remove('hero-changing'),480);
});
syncHeroChrome();
const savedKey=()=>state.variant==='aurora'?'yetbuilt.aurora.saved':'yetbuilt.saved';
const initialSaved = stored(savedKey(),state.variant==='aurora'?[]:stored('atlas.saved',[]));
let saved = Array.isArray(initialSaved) ? [...new Set(initialSaved.filter(validHome))] : [];
let metric = stored('yetbuilt.metric',stored('atlas.metric',false))===true;
const homeId = (unit=state.unit) => pad(state.floor)+unit;
const area = sqft => metric ? (sqft*.09290304).toLocaleString('en-IN',{maximumFractionDigits:1})+' m²' : sqft.toLocaleString('en-IN')+' ft²';
function photoPath(room,bhk) {
  if(room==='balcony'||room==='balconySunset')return assetPath(balconyScenes[state.balconyScene][room==='balcony'?'day':'golden']);
  if(bhk===4){if(room==='interior')return assetPath('view-4-living.webp');if(room==='bedroom')return assetPath('view-4-suite.webp')}
  return assetPath(room+'-'+bhk+'.webp');
}
function unitPhoto(u){return u.photo?assetPath(u.photo):photoPath('interior',u.bhk)}
function galleryFor(bhk){
  const u=unitData[state.unit];
  if(u?.type==='Penthouse'||u?.type==='Duplex'){
    const views=u.type==='Penthouse'?
      [['view-5-living.webp','Grand living'],['view-5-suite.webp','Principal suite'],['view-5-grand-dining.webp','Dining'],['view-5-terrace-room.webp','Terrace lounge']]:
      [['view-5-terrace-room.webp','Terrace lounge'],['view-5-living.webp','Grand living'],['view-5-entertainment.webp','Upper lounge'],['view-5-suite.webp','Principal suite']];
    return views.map(([file,title],i)=>({src:assetPath(file),title,room:'interior',angle:i+1})).concat({src:photoPath('balcony',5),title:'Balcony',room:'balcony',angle:0});
  }
  if(commercialUnit(u))return (u.type==='Retail'?
    [['cafe.webp','Retail interior'],['boutique.webp','Shop floor']]:
    [['office.webp','Workspace'],['meeting-room.webp','Meeting room'],['office-terrace.webp','Terrace']]
  ).map(([file,title],i)=>({src:assetPath(file),title,room:'interior',angle:i+1}));
  const balconyRoom=state.photo==='balconySunset'?'balconySunset':'balcony';
  return collectionFor(bhk).map(([file,title],i)=>({src:assetPath('view-'+bhk+'-'+file+'.webp'),title,room:'interior',angle:i+1})).concat({src:photoPath(balconyRoom,bhk),title:'Balcony',room:balconyRoom,angle:0});
}
function selectedGalleryIndex(bhk){
  if(state.photo.startsWith('balcony'))return galleryFor(bhk).length-1;
  if(state.photo==='bedroom')return Math.max(0,galleryFor(bhk).findIndex(item=>/bedroom|suite/i.test(item.title)));
  return Math.max(0,state.cameraAngle-1);
}
let galleryIndex=0;
function address(view,floor,unit,room,angle=0) {
  let hash='#'+view+'/'+floor;
  if(view!=='tower')hash+='/'+unit;
  if(view==='unit' && (room!=='interior'||angle))hash+='/'+room;
  if(view==='unit'&&angle)hash+='/'+angle;
  return hash;
}
function route(view,floor=state.floor,unit=state.unit,room='interior',angle=0) {
  const hash=address(view,floor,unit,room,angle);
  if(location.hash===hash) readRoute(); else location.hash=hash;
}
function readRoute(){
  const [view,level,unit,room,angle]=location.hash.slice(1).split('/');
  if(view&&!['tower','plan','unit'].includes(view)){state.view='scene';return}
  state.view=view||'tower';
  state.floor=/^(?:[1-9]|1[0-9]|20)$/.test(level)?Math.min(Number(level),floorLimit()):Math.min(12,floorLimit());
  unitData=floorLayout(state.variant,state.floor).units;
  state.unit=Object.hasOwn(unitData,unit)?unit:'A';
  const balconyHome=pad(state.floor)+state.unit;
  if(state.balconyHome!==balconyHome){state.balconyHome=balconyHome;state.balconyScene=(state.floor*3+state.unit.charCodeAt(0))%balconyScenes.length}
  state.photo=Object.hasOwn(roomLabels,room)?room:'interior';
  state.cameraAngle=/^\d+$/.test(angle||'')?Math.min(galleryFor(unitData[state.unit].bhk).length,Number(angle)):0;
  state.zoom=1;
  render();
}
function button(op,label,symbol,style='icon-btn'){
  return '<button type="button" class="'+style+'" data-op="'+op+'" aria-label="'+label+'">'+icon(symbol)+'</button>';
}
function savedLink(){
  return saved.length?'<button class="saved-link" data-op="compare">'+icon('bookmark')+'Shortlist <span>'+saved.length+'</span></button>':'';
}
function floorHeading(){
  const back=state.view==='unit'?'plan':'tower';
  const context=state.view==='plan'&&window.YetbuiltReturn;
  const backButton='<button class="floor-back" '+(context?'data-return-scene':'data-mode="'+back+'"')+' aria-label="Back to '+(context?context.title:back==='plan'?'floor plan':'building')+'">'+icon('back')+'</button>';
  return floorPicker(backButton,window.YetbuiltReturn?.title||currentHero().name,floorLimit(),state.floor);
}
function floorPicker(backButton,title,count,level,first=1){
  const choices=Array.from({length:count},(_,i)=>{
    const floor=i+first,number=pad(floor);
    return '<button type="button" class="floor-key" data-pick-scene-floor="'+floor+'" aria-label="Select floor '+number+'" aria-pressed="'+(floor===level)+'">'+number+'</button>';
  }).join('');
  return '<div class="scene-floor-picker"><div class="floor-heading-row">'+backButton+
    '<button type="button" class="floor-select" data-toggle-scene-floors aria-expanded="false" aria-controls="scene-floor-options" popovertarget="scene-floor-options"><span class="scene-current-floor">Floor '+pad(level)+'</span>'+icon('down')+'</button></div>'+
    '<div id="scene-floor-options" class="scene-floor-options" popover role="group" aria-label="Floors of '+title+'">'+choices+'</div></div>';
}
function syncFloorPicker(level){
  const label=$('.scene-current-floor',inspector);
  if(label)label.textContent='Floor '+pad(level);
  $$('[data-pick-scene-floor]',inspector).forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pickSceneFloor)===level)));
}
function measureToggle(){
  return '<div class="measurement" aria-label="Area units">'+[false,true].map(m=>'<button aria-label="'+(m?'Square metres':'Square feet')+'" data-measure="'+(m?'m':'ft')+'" aria-pressed="'+(metric===m)+'">'+(m?'m²':'ft²')+'</button>').join('')+'</div>';
}
function renderInspector(){
  const u=unitData[state.unit];
  const kind=floorKind(),isCommercial=kind==='retail'||kind==='office';
  const levelName=kind==='penthouse'?'Villa penthouse':kind==='duplex'?'Duplex 5 BHK':kind==='retail'?'Retail promenade':kind==='office'?'Office suites':'';
  let html='';
  if(state.view==='tower'){
    html+=floorHeading()+'<p class="floor-identity"'+(levelName?'':' hidden')+'>'+levelName+'</p>'+
      '<div class="floor-preview" id="floor-preview" role="img" aria-label="Floor '+pad(state.floor)+' plan preview"></div>'+
      '<button class="primary" data-op="to-plan">'+icon('plan')+'Explore '+(isCommercial?'space':'floor')+' plan</button>'+
      (saved.length?'<div class="inspect-bar saved-panel-link">'+savedLink()+'</div>':'');
  }else if(state.view==='plan'){
    html+='<div class="floor-panel-heading">'+floorHeading()+(levelName?'<span>'+levelName+'</span>':'')+'</div>'+
      '<div class="home-list-label"><span>'+(isCommercial?'Space':'Residence')+'</span><div class="area-label"><span>Carpet area</span>'+measureToggle()+'</div></div>'+
      '<div class="unit-list">'+Object.entries(unitData).map(([letter,v])=>'<button class="unit-option" data-select-unit="'+letter+'" aria-pressed="'+(letter===state.unit)+'" aria-label="Select '+(v.title||'residence '+homeId(letter))+'"><img src="'+unitPhoto(v)+'" alt=""><span class="home-name"><strong>'+(v.title||homeId(letter))+'</strong><small>'+(v.type||v.bhk+(v.bhk===4?' bedrooms · combined':' bedrooms'))+'</small></span><span class="home-area">'+area(v.carpet)+'</span></button>').join('')+'</div>'+
      '<div id="unit-preview"></div>';  }else{
    const id=homeId(),isSaved=saved.includes(id);
    html+=floorHeading()+'<div class="inspect-head"><h2 class="section-title unit-heading">'+(u.title||'Residence '+id)+'</h2>'+(isCommercial?'':'<button class="icon-btn save-btn" data-op="save" aria-label="'+(isSaved?'Remove from shortlist':'Save residence')+'" title="'+(isSaved?'Remove from shortlist':'Save residence')+'" aria-pressed="'+isSaved+'">'+icon('bookmark')+'</button>')+'</div>'+
      '<div class="res-config"><span>'+(isCommercial?u.type:icon('bed')+u.bhk+' BHK')+'</span><label><span class="sr-only">Switch '+(isCommercial?'space':'residence')+'</span><select id="choose-unit">'+Object.keys(unitData).map(letter=>'<option '+(letter===state.unit?'selected':'')+' value="'+letter+'">'+(unitData[letter].title||homeId(letter))+'</option>').join('')+'</select></label></div>'+
      '<div class="mix-heading"><h3>Areas</h3>'+measureToggle()+'</div>'+
      '<dl class="residence-facts"><dt>'+(isCommercial?'Carpet area':'RERA carpet')+'</dt><dd>'+area(u.carpet)+'</dd>'+(u.balcony?'<dt>'+(isCommercial?'Terrace':'Balcony')+'</dt><dd>'+area(u.balcony)+'</dd>':'')+'<dt>Built-up</dt><dd>'+area(u.built)+'</dd></dl>'+
      '<div class="mix-heading room-head"><h3>Room views</h3><span class="room-count">'+galleryFor(u.bhk).length+' views</span></div><div class="room-strip" aria-label="Swipe through room views">'+galleryFor(u.bhk).map((item,i)=>'<button data-gallery-index="'+i+'" aria-label="Enlarge '+item.title+'" aria-pressed="'+(selectedGalleryIndex(u.bhk)===i)+'"><img src="'+item.src+'" loading="lazy" alt=""><span>'+item.title+'</span></button>').join('')+'</div>'+
      '';
  }
  inspector.innerHTML=html;
  window.YetbuiltAuroraPilot?.refresh();
  if(state.view==='plan')updatePlan();
  if(state.view==='unit')requestAnimationFrame(()=>{const strip=$('.room-strip',inspector),active=$('.room-strip [aria-pressed="true"]',inspector);if(strip&&active)strip.scrollLeft=active.offsetLeft-strip.offsetLeft-strip.clientWidth/2+active.clientWidth/2});
}
function controls(zoom){
  const fullscreen=!!document.fullscreenElement||stage.classList.contains('immersive');
  return '<div class="controls glass '+(fullscreen?'is-fullscreen':'')+'">'+(zoom&&fullscreen?button('in','Zoom in','plus','tool')+button('out','Zoom out','minus','tool'):'')+button('expand',fullscreen?'Exit full screen':'Full screen',fullscreen?'shrink':'expand','tool')+'</div>';
}
function towerScene(){
  const v=currentHero(),day=heroImage(state.variant,'day'),golden=heroImage(state.variant,'golden');
  const paths=Array.from({length:v.floors},(_,i)=>'<path class="tower-hit" d="'+heroBand(v.floors-i)+'" data-floor="'+(v.floors-i)+'" tabindex="0" role="button" aria-label="Open floor '+(v.floors-i)+'"/>').join('');
  return '<svg class="tower-map" role="group" aria-label="Interactive building elevation" preserveAspectRatio="xMidYMid slice" viewBox="0 0 '+v.width+' '+v.height+'"><defs><linearGradient id="level-glass" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="#ebfff9" stop-opacity=".54"/><stop offset=".55" stop-color="#c2e8df" stop-opacity=".22"/><stop offset="1" stop-color="#f9fff2" stop-opacity=".43"/></linearGradient></defs><g id="tower-world"><image href="'+day+'" width="'+v.width+'" height="'+v.height+'" aria-hidden="true"/><image class="tower-golden-photo" href="'+golden+'" width="'+v.width+'" height="'+v.height+'" aria-hidden="true"/>'+paths+
    '<g class="floor-pointer" aria-hidden="true"><path id="leader" fill="none" stroke="#f2fffa" stroke-width="1.4"/><circle id="anchor" r="3" fill="#fff"/><g id="callout"><rect width="61" height="35" rx="17.5" fill="#233a3d" fill-opacity=".86" stroke="#f6fff9" stroke-opacity=".6"/><text x="30.5" y="24" text-anchor="middle" fill="white"></text></g></g></g></svg><div class="light-wash" aria-hidden="true"></div>'+controls(true);
}
function frameTower(){
  const svg=$('.tower-map');
  if(!svg)return;
  const v=currentHero();
  svg.setAttribute('viewBox','0 0 '+v.width+' '+v.height);
  markFloor();
}
new ResizeObserver(frameTower).observe(visual);
new ResizeObserver(()=>markFloor()).observe($('.console'));
const towerAnchors=new WeakMap();
function floorAnchor(path){
  if(towerAnchors.has(path))return towerAnchors.get(path);
  const box=path.getBBox(),right=box.x+box.width;
  const point=new DOMPoint(right-10,box.y);
  let first,last;
  for(;point.y<=box.y+box.height;point.y++){
    if(path.isPointInFill(point)){first??=point.y;last=point.y}
  }
  point.y=first===undefined?box.y+box.height/2:(first+last)/2;
  while(point.x<right && path.isPointInFill(point))point.x++;
  towerAnchors.set(path,point);
  return point;
}
function markFloor(displayFloor=state.floor){
  const leader=$('#leader',visual);
  if(state.view!=='tower'||!leader)return;
  $$('.tower-hit',visual).forEach(n=>{
    const floor=Number(n.dataset.floor);
    n.classList.toggle('selected',floor===displayFloor);
  });
  const preview=$('#floor-preview',inspector);
  if(preview&&preview.dataset.floor!==String(displayFloor)){
    const key=state.variant+':'+displayFloor;
    if(!floorPreviewCache.has(key))floorPreviewCache.set(key,floorDrawing(state.variant,displayFloor));
    preview.innerHTML=floorPreviewCache.get(key);
    preview.dataset.floor=String(displayFloor);
    preview.setAttribute('aria-label','Floor '+pad(displayFloor)+' plan preview');
    const plan=preview.querySelector('svg');
    plan?.setAttribute('aria-hidden','true');
    plan?.querySelectorAll('[tabindex]').forEach(node=>node.removeAttribute('tabindex'));
  }
  syncFloorPicker(displayFloor);
  const kind=floorLayout(state.variant,displayFloor).kind;
  const name=kind==='penthouse'?'Villa penthouse':kind==='duplex'?'Duplex 5 BHK':kind==='retail'?'Retail promenade':kind==='office'?'Office suites':'';
  const identity=$('.floor-identity',inspector);
  if(identity){identity.textContent=name;identity.hidden=!name}
  const explore=$('[data-op="to-plan"]',inspector);
  if(explore)explore.innerHTML=icon('plan')+'Explore '+(kind==='retail'||kind==='office'?'space':'floor')+' plan';
  const selected=visual.querySelector('.tower-hit[data-floor="'+displayFloor+'"]');
  if(!selected)return;
  let {x,y}=floorAnchor(selected);
  // Keep the floor pill clear of the inspector when the facade sits close to it.
  const matrix=selected.getScreenCTM(),panel=$('.console').getBoundingClientRect();
  const screen=new DOMPoint(x,y).matrixTransform(matrix);
  const boundary=panel.width&&screen.y>=panel.top-18&&screen.y<=panel.bottom+18?Math.min(innerWidth-12,panel.left-12):innerWidth-12;
  const labelWidth=Number($('#callout rect',visual).getAttribute('width'))||61;
  const gap=Math.min(37,(boundary-screen.x)/Math.hypot(matrix.a,matrix.b)-labelWidth);
  if(gap<8&&state.variant==='aurora')x=selected.getBBox().x;
  const labelX=gap>=8?x+gap:x-labelWidth-16,leaderEnd=gap>=8?labelX:labelX+labelWidth;
  leader.setAttribute('d','M'+x+' '+y+'H'+leaderEnd);
  $('#anchor').setAttribute('cx',x);$('#anchor').setAttribute('cy',y);
  $('#callout').setAttribute('transform','translate('+labelX+' '+(y-17.5)+')');
  $('#callout text').textContent=state.variant==='serenity'&&displayFloor===14?'PH':pad(displayFloor);
  window.YetbuiltAuroraPilot?.refresh();
}
function setFloor(floor){
  if(!Number.isInteger(floor)||floor<1||floor>floorLimit()||state.floor===floor)return;
  state.floor=floor;unitData=floorLayout(state.variant,floor).units;if(!unitData[state.unit])state.unit='A';
  history.replaceState(null,'',address(state.view,floor,state.unit,state.photo));
  if(state.view==='tower'){
    markFloor();
  }else render();
}
function updatePlan(){
  $$('[data-unit]',visual).forEach(el=>{const on=el.dataset.unit===state.unit;el.classList.toggle('is-active',on);el.setAttribute('aria-pressed',on)});
  $$('.unit-option',inspector).forEach(el=>{const on=el.dataset.selectUnit===state.unit;el.classList.toggle('on',on);el.setAttribute('aria-pressed',on)});
  $('#unit-preview').innerHTML='<button class="primary" data-go-unit="'+state.unit+'">View '+(unitData[state.unit].title||'residence '+homeId())+'</button>';
  window.YetbuiltAuroraPilot?.refresh();
}function hoverTarget(e){
  const unit=e.target.closest('[data-unit],[data-go-unit]');
  if(state.view==='plan'&&unit){
    const letter=unit.dataset.unit||unit.dataset.goUnit;
    if(letter!==state.unit){state.unit=letter;updatePlan()}
  }
}
function render(){
  const ticket=++renderTicket;
  const previous=stage.dataset.view;
  stage.dataset.view=state.view;
  syncHeroChrome();
  if(state.view==='tower'){visual.innerHTML=towerScene();frameTower()}
  else if(state.view==='plan')visual.innerHTML='<div class="plan-stage">'+floorDrawing(state.variant,state.floor)+'</div>'+controls(true);
  else {
    const bhk=unitData[state.unit].bhk;
    const views=galleryFor(bhk);
    const src=state.cameraAngle?views[state.cameraAngle-1]?.src||views[0].src:state.photo==='interior'||commercialUnit(unitData[state.unit])?views[0].src:photoPath(state.photo,bhk);
    // Keep the current photograph visible while the requested room decodes.
    const next=new Image();
    next.alt=commercialUnit(unitData[state.unit])?unitData[state.unit].title+' view':roomLabels[state.photo]+' view for '+unitData[state.unit].bhk+' BHK';
    next.className='photo';
    next.src=src;
    if(previous!=='unit'||!$('.photo',visual)){
      visual.replaceChildren(next);visual.insertAdjacentHTML('beforeend',controls(true));
    }else {
      next.decode().then(()=>{
        if(ticket!==renderTicket||state.view!=='unit')return;
        $('.photo',visual)?.replaceWith(next);
      }).catch(()=>{if(ticket===renderTicket&&state.view==='unit')$('.photo',visual)?.replaceWith(next)});
    }
  }
  $('#caption').textContent=state.view==='tower'?'Select a floor on the building.':state.view==='plan'?'Select a residence on the plan.':roomLabels[state.photo];
  renderInspector();markFloor();applyZoom();
}
function applyZoom(){
  const plus=$('[data-op="in"]',visual),minus=$('[data-op="out"]',visual);
  if(!plus)return;
  const z=state.zoom;
  plus.disabled=z>=2;minus.disabled=z<=1;
  if(state.view==='unit'){if(state.photo.startsWith('balcony')&&window.YetbuiltBalconyUpdate)window.YetbuiltBalconyUpdate();else $('.photo',visual).style.transform='scale('+z+')';return}
  if(state.view==='tower'){
    const box=visual.querySelector('.tower-hit[data-floor="'+state.floor+'"]')?.getBBox();
    const cx=box?box.x+box.width/2:currentHero().width/2,cy=box?box.y+box.height/2:currentHero().height/2;
    $('#tower-world').setAttribute('transform','translate('+(cx*(1-z))+' '+(cy*(1-z))+') scale('+z+')');
    markFloor();
  }else{
    const box=$('.plan-stage svg'),b=$('[data-unit="'+state.unit+'"]',box).getBBox();
    const w=1000/z,h=760/z;
    box.setAttribute('viewBox',[Math.max(0,Math.min(1000-w,b.x+b.width/2-w/2)),Math.max(0,Math.min(760-h,b.y+b.height/2-h/2)),w,h].join(' '));
  }
}
function showDialog(title,body,kind){
  modal.dataset.kind=kind;
  $('#dialog-title').textContent=title;
  $('#dialog-body').innerHTML=body;
  if(!modal.open)modal.showModal();
}
function showGallery(index){
  const items=galleryFor(unitData[state.unit].bhk);
  galleryIndex=(index+items.length)%items.length;
  const item=items[galleryIndex];
  route('unit',state.floor,state.unit,item.room,item.angle);
  showDialog(item.title,'<div class="render-lightbox"><img src="'+item.src+'" alt="'+item.title+' of residence '+homeId()+'" draggable="false"></div>','render');
}
function toggleSaved(id){
  const removing=saved.includes(id);
  saved=removing?saved.filter(x=>x!==id):saved.concat(id);
  persist(savedKey(),saved);
  window.dispatchEvent(new CustomEvent('yetbuilt:favorite',{detail:{variant:state.variant,id,favorite:!removing}}));
  $('#notice').textContent='Residence '+id+(removing?' removed from shortlist':' saved to shortlist');
  renderInspector();
  if(modal.open && modal.dataset.kind==='compare')showComparison();
}
function showComparison(){
  if(!saved.length){showDialog('Shortlist','<p class="empty-list">Save a residence using its bookmark to compare floor areas here.</p>','compare');return}
  const rows=[['Configuration',u=>u.bhk+' BHK'],['RERA carpet',u=>area(u.carpet)],['Balcony',u=>area(u.balcony)],['Built-up',u=>area(u.built)]];
  const head=saved.map(id=>'<th scope="col"><button data-open-home="'+id+'"><img src="'+photoPath('interior',dataForHome(id).bhk)+'" alt="">'+id+'</button></th>').join('');
  const detail=rows.map(([label,fn])=>'<tr><th scope="row">'+label+'</th>'+saved.map(id=>'<td>'+fn(dataForHome(id))+'</td>').join('')+'</tr>').join('');
  showDialog('Shortlist','<div class="compare-tools"><p>'+saved.length+(saved.length===1?' saved residence':' saved residences')+'</p>'+measureToggle()+'</div><div class="compare-scroll"><table><thead><tr><td></td>'+head+'</tr></thead><tbody>'+detail+'<tr><th></th>'+saved.map(id=>'<td><button class="remove" data-remove="'+id+'" aria-label="Remove '+id+'">Remove</button></td>').join('')+'</tr></tbody></table></div>','compare');
}
async function fullMode(){
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(stage.classList.contains('immersive')){stage.classList.remove('immersive');refreshControls();return}
  try{await document.documentElement.requestFullscreen()}catch{stage.classList.add('immersive');refreshControls()}
}
function refreshControls(){const controlsEl=$('.controls',visual);if(controlsEl)controlsEl.outerHTML=controls(true);applyZoom()}
document.addEventListener('focusin',hoverTarget);
visual.addEventListener('focusin',e=>{
  if(state.view==='tower' && e.target.matches('.tower-hit'))setFloor(Number(e.target.dataset.floor));
});
let previewFrame=0;
let previewTarget;
visual.addEventListener('pointermove',e=>{
  if(state.view!=='tower'||e.pointerType==='touch'||stage.classList.contains('camera-travel')||(!e.movementX&&!e.movementY))return;
  previewTarget=e.target.closest('.tower-hit');
  if(!previewTarget||previewFrame)return;
  previewFrame=requestAnimationFrame(()=>{
    previewFrame=0;
    if(visual.contains(previewTarget)&&state.view==='tower'&&!stage.classList.contains('camera-travel')&&!$(openPopoverSelector))setFloor(Number(previewTarget.dataset.floor));
  });
});
document.addEventListener('click',e=>{
  const floorHit=e.target.closest('.tower-hit');if(floorHit){if(window.YetbuiltCamera)window.YetbuiltCamera.toFloor(Number(floorHit.dataset.floor));else route('plan',Number(floorHit.dataset.floor));return}
  const b=e.target.closest('button,[data-floor],[data-unit]');if(!b)return;
  const d=b.dataset;
  if(d.selectUnit){state.unit=d.selectUnit;history.replaceState(null,'',address('plan',state.floor,state.unit,state.photo));updatePlan();window.YetbuiltAuroraPilot?.selectUnit();return}
  if(d.unit&&state.view==='plan'){if(window.YetbuiltCamera)window.YetbuiltCamera.toResidence(d.unit);else route('unit',state.floor,d.unit);return}
  if(d.mode){route(d.mode);return}
  if(d.floor){route('plan',Number(d.floor));return}
  if(d.goUnit||d.unit){if(state.view==='plan'&&window.YetbuiltCamera)window.YetbuiltCamera.toResidence(d.goUnit||d.unit);else route('unit',state.floor,d.goUnit||d.unit);return}
  if(d.photo){route('unit',state.floor,state.unit,d.photo);return}
  if(d.galleryIndex!==undefined){showGallery(Number(d.galleryIndex));return}
  if(d.renderStep){showGallery(galleryIndex+Number(d.renderStep));return}
  if(d.cameraAngle!==undefined){modal.close();route('unit',state.floor,state.unit,d.cameraPhoto||'interior',Number(d.cameraAngle));return}
  if(d.measure){metric=d.measure==='m';persist('yetbuilt.metric',metric);renderInspector();if(modal.open)showComparison();return}
  if(d.openHome && validHome(d.openHome)){modal.close();route('unit',Number(d.openHome.slice(0,2)),d.openHome[2]);return}
  if(d.remove && validHome(d.remove)){toggleSaved(d.remove);return}
  switch(d.op){
    case 'to-plan':if(window.YetbuiltCamera)window.YetbuiltCamera.toFloor(state.floor);else route('plan');break;
    case 'compare':showComparison();break;
    case 'save':toggleSaved(homeId());break;
    case 'in':case 'out':state.zoom=Math.max(1,Math.min(2,state.zoom+(d.op==='in'?.25:-.25)));applyZoom();break;
    case 'expand':fullMode();break;
  }
});
document.addEventListener('keydown',e=>{
  if(modal.open&&modal.dataset.kind==='render'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();showGallery(galleryIndex+(e.key==='ArrowRight'?1:-1));return}
  const target=e.target.closest('[data-floor],[data-unit]');
  if(target&&(e.key==='Enter'||e.key===' ')){e.preventDefault();target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
});
document.addEventListener('change',e=>{if(e.target.id==='choose-unit')route('unit',state.floor,e.target.value)});
window.addEventListener('storage',e=>{
  if(e.key===savedKey()){
    const list=stored(savedKey(),[]);
    saved=Array.isArray(list)?[...new Set(list.filter(validHome))]:[];
    renderInspector();if(modal.open&&modal.dataset.kind==='compare')showComparison();
  }
});
$('#close-modal').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal||modal.dataset.kind==='render'&&e.target.closest('.render-lightbox img')&&!renderSwipeMoved)modal.close()});
let renderSwipe=null,renderSwipeMoved=false;
modal.addEventListener('pointerdown',e=>{if(modal.dataset.kind==='render'&&e.target.closest('.render-lightbox img'))renderSwipe={id:e.pointerId,x:e.clientX,y:e.clientY}});
modal.addEventListener('pointerup',e=>{if(!renderSwipe||e.pointerId!==renderSwipe.id)return;const dx=e.clientX-renderSwipe.x,dy=e.clientY-renderSwipe.y;renderSwipe=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){renderSwipeMoved=true;showGallery(galleryIndex+(dx<0?1:-1));setTimeout(()=>{renderSwipeMoved=false},0)}else if(dy>100){renderSwipeMoved=true;modal.close();setTimeout(()=>{renderSwipeMoved=false},0)}});
modal.addEventListener('pointercancel',()=>{renderSwipe=null});
window.addEventListener('hashchange',readRoute);
document.addEventListener('fullscreenchange',refreshControls);
readRoute();
