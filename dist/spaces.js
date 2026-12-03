'use strict';
(() => {
  const catalog={
    office:{title:'Exchange House',label:'Workspace',views:[['office','Open workspace'],['meeting-room','Meeting suite'],['office-terrace','Roof terrace']]},
    cafe:{title:'Corner café',label:'Exchange Promenade',views:[['cafe','Café interior'],['boutique','Retail boutique']]},
    boutique:{title:'The boutique',label:'Exchange Promenade',views:[['boutique','Sales floor'],['cafe','Promenade café']]},
    pool:{title:'Swimming pool',label:'The Grove',views:[['pool-deck','Pool deck'],['garden-walk','Garden connection']]},
    court:{title:'Sports court',label:'The Grove',views:[['sports-court','Court level'],['garden-walk','Garden paths']]},
    play:{title:'Play garden',label:'The Grove',views:[['play-garden','Play space'],['garden-walk','Shaded paths']]},
    garden:{title:'Central gardens',label:'The Grove',views:[['garden-walk','Garden walk'],['pool-deck','Pool connection']]},
    entry:{title:'Arrival court',label:'The Grove',views:[['community','Community arrival'],['garden-walk','Garden approach']]},
    fitness:{title:'Fitness studio',label:'The Grove',views:[['fitness-studio','Training floor']]},
    wellness:{title:'Wellness spa',label:'The Grove',views:[['wellness-spa','Spa retreat']]},
    lounge:{title:'Residents lounge',label:'The Grove',views:[['residents-lounge','Lounge interior']]},
    yoga:{title:'Yoga pavilion',label:'The Grove',views:[['yoga-deck','Garden pavilion']]},
    balconies:{title:'Private balconies',label:'Canopy Residences',views:[['balcony-5','Wraparound terrace'],['balcony-3','Garden balcony'],['balcony-2','Breakfast balcony'],['balcony-sunset','Sunset terrace']]},
    home:{title:'Canopy Residences',label:'Living spaces',views:[['interior-3','Living & dining'],['bedroom-3','Bedroom'],['balcony-v3','Balcony'],['balcony-5','Wraparound terrace'],['balcony-3','Garden balcony'],['balcony-2','Breakfast balcony'],['balcony-sunset','Sunset terrace']]},
    groveHome:{title:'The Grove',label:'Living spaces',views:[['interior-3','Living & dining'],['bedroom-3','Bedroom'],['balcony-v3','Balcony'],['balcony-5','Terrace'],['balcony-3','Garden balcony'],['balcony-2','Breakfast balcony'],['balcony-sunset','Sunset terrace']]}
  };
  const tour=['pool','fitness','wellness','yoga','lounge','court','play','garden','cafe'];
  let current=null,viewIndex=0,touring=false,tourIndex=0,zoom=1,pan=[0,0],drag=null;
  const safe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let generation=0;
  async function paint(){
    const space=catalog[current],view=space.views[viewIndex];
    const request=++generation;
    const decoded=new Image();decoded.src='assets/'+view[0]+'.webp';
    try{await decoded.decode()}catch{}
    if(request!==generation||!current)return;
    const body='<div class="immersive-media" aria-label="Drag to look around"><img src="assets/'+view[0]+'.webp" alt="'+safe(space.title+' · '+view[1])+'"></div>'+
      '<div class="space-hud glass"><div class="space-heading"><div><span>'+space.label+'</span><h2>'+space.title+'</h2></div><span class="space-count">'+(viewIndex+1)+' / '+space.views.length+'</span></div>'+
      '<div class="space-actions"><button data-save-space aria-pressed="'+isSaved()+'">'+(isSaved()?'Saved':'Save view')+'</button><button data-share-space>Copy link</button><span class="space-feedback" role="status"></span></div><div class="space-angles">'+space.views.map((v,i)=>'<button data-angle="'+i+'" aria-pressed="'+(i===viewIndex)+'">'+v[1]+'</button>').join('')+'</div>'+
      '<label class="space-zoom">Zoom<input type="range" min="100" max="160" value="100" aria-label="Space zoom"></label>'+
      '<div class="space-navigation"><button data-space-prev aria-label="Previous view">‹</button><button data-space-reset>Reset view</button><button data-space-next aria-label="Next view">›</button></div>'+
      (touring?'<div class="amenity-tour-controls"><button data-tour-prev aria-label="Previous amenity">‹</button><span>Amenity tour · '+(tourIndex+1)+' / '+tour.length+'</span><button data-tour-next aria-label="Next amenity">›</button></div>':'')+'</div>';
    showDialog(space.title,body,'immersive');zoom=1;pan=[0,0];
    const media=modal.querySelector('.immersive-media');
    media.addEventListener('pointerdown',e=>{if(e.button!==0)return;media.classList.add('is-dragging');drag={start:[e.clientX,e.clientY],pan:[...pan]};if(zoom===1){zoom=1.12;modal.querySelector('.space-zoom input').value=112}media.setPointerCapture(e.pointerId);e.preventDefault()});
    media.addEventListener('pointermove',e=>{if(!drag)return;pan=[Math.max(-60,Math.min(60,drag.pan[0]+(e.clientX-drag.start[0])*.2)),Math.max(-40,Math.min(40,drag.pan[1]+(e.clientY-drag.start[1])*.2))];update()});
    const stop=()=>{drag=null;media.classList.remove('is-dragging')};media.addEventListener('pointerup',stop);media.addEventListener('pointercancel',stop);
    const preload=new Image();preload.src='assets/'+space.views[(viewIndex+1)%space.views.length][0]+'.webp';
    modal.querySelector('.space-zoom input').oninput=e=>{zoom=Number(e.target.value)/100;update()};
  }
  function update(){const image=modal.querySelector('.immersive-media img');if(image){image.style.transform='scale('+zoom+')';image.style.transformOrigin=(50-pan[0])+'% '+(50-pan[1])+'%'}}
  function step(direction){viewIndex=(viewIndex+direction+catalog[current].views.length)%catalog[current].views.length;paint()}
  window.YetbuiltSpaces={
    open(key,options={}){
      if(!catalog[key])return;
      current=key;viewIndex=Math.max(0,Math.min(catalog[key].views.length-1,Math.floor(Number(options.angle))||0));touring=!!options.tour;tourIndex=Math.max(0,tour.indexOf(key));paint();
    },
    list(){return Object.entries(catalog).flatMap(([key,space])=>space.views.map(([file,angle],index)=>({key,index,title:space.title,label:space.label,angle,file})))},saved(){return savedViews()},cancelPending(){generation++},
    card(key,label){
      const space=catalog[key];if(!space)return '';
      return '<button class="space-card" data-space="'+key+'"><img src="assets/'+space.views[0][0]+'.webp" alt=""><span>'+safe(label||space.title)+'</span><i aria-hidden="true">＋</i></button>';
    }
  };
  document.addEventListener('click',e=>{
    const target=e.target.closest('button');if(!target)return;
    if(target.dataset.space){YetbuiltSpaces.open(target.dataset.space);return}
    if(target.hasAttribute('data-amenity-directory')){amenityDirectory();return}
    if(target.hasAttribute('data-amenity-tour')){YetbuiltSpaces.open('pool',{tour:true});return}
    if(target.hasAttribute('data-save-space')){toggleSavedView(target);return}
    if(target.hasAttribute('data-share-space')){copyLink();return}
    if(target.dataset.angle!==undefined){viewIndex=Number(target.dataset.angle);paint();return}
    if(target.hasAttribute('data-space-prev'))step(-1);
    if(target.hasAttribute('data-space-next'))step(1);
    if(target.hasAttribute('data-space-reset')){zoom=1;pan=[0,0];modal.querySelector('.space-zoom input').value=100;update()}
    if(target.hasAttribute('data-tour-prev')||target.hasAttribute('data-tour-next')){
      tourIndex=(tourIndex+(target.hasAttribute('data-tour-next')?1:-1)+tour.length)%tour.length;current=tour[tourIndex];viewIndex=0;paint();
    }
  });
  document.addEventListener('keydown',e=>{
    if(!modal.open||modal.dataset.kind!=='immersive'||e.target.matches('input,select,textarea'))return;
    if(e.key==='ArrowRight'){e.preventDefault();step(1)}
    if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}
  });
  function amenityDirectory(){
    generation++;
    const keys=['pool','fitness','wellness','yoga','lounge','court','play','garden','cafe'];
    showDialog('Amenities','<div class="amenity-directory">'+keys.map(key=>YetbuiltSpaces.card(key)).join('')+'</div>','amenities');
  }
  function savedViews(){
    const list=stored('yetbuilt.savedViews',[]);
    return Array.isArray(list)?list.filter(v=>v&&catalog[v.key]&&Number.isInteger(v.index)&&catalog[v.key].views[v.index]):[];
  }
  function isSaved(){return savedViews().some(v=>v.key===current&&v.index===viewIndex)}
  function toggleSavedView(button){
    const saved=savedViews(),exists=isSaved();
    persist('yetbuilt.savedViews',exists?saved.filter(v=>v.key!==current||v.index!==viewIndex):[...saved,{key:current,index:viewIndex}]);
    button.textContent=exists?'Save view':'Saved';button.setAttribute('aria-pressed',String(!exists));
  }
  async function copyLink(){
    const url=new URL(location.href);url.searchParams.set('space',current);url.searchParams.set('angle',viewIndex);
    const feedback=modal.querySelector('.space-feedback');
    try{await navigator.clipboard.writeText(url.href);if(feedback?.isConnected)feedback.textContent='Link copied'}
    catch{
      if(!feedback?.isConnected)return;
      const input=document.createElement('input');input.readOnly=true;input.value=url.href;input.setAttribute('aria-label','View link');
      feedback.replaceChildren(input);input.focus();input.select();
    }
  }
  const initial=new URLSearchParams(location.search);
  if(catalog[initial.get('space')]){
    window.addEventListener('load',()=>{
      YetbuiltSpaces.open(initial.get('space'),{angle:Number(initial.get('angle'))||0});
      const clean=new URL(location.href);clean.searchParams.delete('space');clean.searchParams.delete('angle');history.replaceState(null,'',clean);
    },{once:true});
  }
  modal.addEventListener('close',()=>{generation++;drag=null;current=null;touring=false});
})();
