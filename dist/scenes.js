'use strict';
(() => {
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const region=(id,title,type,description,area='',action='')=>({id,title,type,points:[],description,area,action});
  const sceneOutlines=window.YetbuiltSceneOutlines;
  const district=[
    region('commerce','Exchange House','Commercial','','')
  ];
  const community=[
    region('west','West wing','Residential','','','tower'),
    region('east','East wing','Residential','','','tower'),
    region('shops','Neighbourhood shops','Retail','Convenience retail and café spaces along the public edge.','Retail & café','district')
  ];
  district.forEach(r=>r.points=sceneOutlines.district[r.id]||r.points);
  community.forEach(r=>r.points=sceneOutlines.community[r.id]||r.points);
  let active=null,selected=null,loadSequence=0,focused=null,sceneFloor=null,cameraFrame,pendingReturn=null;
  let customStack=[],customTravel=false;
  let floorData=window.YetbuiltBuildingFloors||{};
  const floorsReady=Object.keys(floorData).length?Promise.resolve():fetch('assets/data/building-floors.json').then(r=>r.json()).then(data=>floorData=data).catch(()=>{});
  const title=document.querySelector('.project-title h1');
  const meta=document.querySelector('.project-meta');
  const consolePanel=document.querySelector('.console');
  const outlinePath=(points,width,height)=>points.length<3?'':'M'+points.map(p=>(p[0]*width).toFixed(1)+' '+(p[1]*height).toFixed(1)).join('L')+'Z';
  function customGallery(){
    if(!active?.gallery?.length)return '';
    return '<div class="custom-gallery"><div class="custom-gallery-label">More views <span>'+active.gallery.length+'</span></div><div class="custom-gallery-strip">'+active.gallery.map((g,i)=>'<button data-custom-gallery="'+i+'" aria-label="Open '+escape(g.title)+'"><img src="'+g.image+'" alt=""><span>'+escape(g.title)+'</span></button>').join('')+'</div></div>';
  }
  function customBrochure(){
    if(!active?.brochure?.data)return '';
    return '<a class="custom-brochure" href="'+escape(active.brochure.data)+'" download="'+escape(active.brochure.name||'brochure.pdf')+'">Download brochure ↓</a>';
  }
  function customFacts(r){
    const facts=[];
    if(r.bhk)facts.push(escape(r.bhk)+' BHK');
    for(const [key,label] of [['area','Carpet'],['balcony','Balcony'],['builtUp','Built-up'],['view','View'],['status','Status']])if(r[key])facts.push((key==='view'||key==='status'?'':label+' · ')+escape(r[key]));
    return facts.length?'<div class="custom-facts">'+facts.map(v=>'<span>'+v+'</span>').join('')+'</div>':'';
  }
  function customHeader(){
    return (customStack.length||active.sceneId!==active.rootSceneId?'<button class="custom-back" data-custom-back aria-label="Back to previous scene">'+icon('back')+' Back</button>':'')+
      '<span class="context">'+escape(active.type||'Scene')+'</span>';
  }
  function openCustomScene(id,r){
    if(customTravel||!active?.custom||!active.projectScenes.some(s=>s.id===id))return;
    customStack.push(active.sceneId);
    const go=()=>{customTravel=false;stage.classList.remove('custom-departing');location.hash='custom/'+encodeURIComponent(active.id)+'/'+encodeURIComponent(id)};
    if(matchMedia('(prefers-reduced-motion:reduce)').matches||!r){go();return}
    const path=Array.from(visual.querySelectorAll('[data-scene-region]')).find(el=>el.dataset.sceneRegion===r.id);
    if(!path){go();return}
    const box=path.getBBox(),aspect=visual.clientWidth/visual.clientHeight;
    const height=Math.min(active.height,Math.max(box.height*1.55,box.width*1.55/aspect));
    const width=Math.min(active.width,height*aspect),h=width/aspect;
    const x=Math.max(0,Math.min(active.width-width,box.x+box.width/2-width/2));
    const y=Math.max(0,Math.min(active.height-h,box.y+box.height/2-h/2));
    customTravel=true;stage.classList.add('custom-departing');camera([x,y,width,h]);setTimeout(go,590);
  }
  function showCustomOverview(){
    selected=null;
    visual.querySelectorAll('[data-scene-region]').forEach(el=>el.classList.remove('active'));
    inspector.innerHTML=customHeader()+'<h2 class="scene-title">'+escape(active.title)+'</h2>'+
      (active.description?'<p class="scene-copy">'+escape(active.description)+'</p>':'')+
      (active.regions.length?'<p class="custom-hint">Select a highlighted space to explore.</p>':'')+
      customGallery()+customBrochure();
  }
  function activate(r,enter=true){
    if(active.custom){
      if(enter&&r.targetSceneId){openCustomScene(r.targetSceneId,r);return}
      selected=r;
      visual.querySelectorAll('[data-scene-region]').forEach(el=>el.classList.toggle('active',el.dataset.sceneRegion===r.id));
      inspector.innerHTML=customHeader()+'<h2 class="scene-title">'+escape(r.title)+'</h2>'+
        (r.description?'<p class="scene-copy">'+escape(r.description)+'</p>':'')+
        customFacts(r)+
        (r.targetSceneId?'<button class="primary" data-custom-open="'+escape(r.targetSceneId)+'">Explore '+escape(active.projectScenes.find(s=>s.id===r.targetSceneId)?.title||'scene')+'</button>':'')+
        customGallery()+customBrochure();
      return;
    }
    selected=r;
    document.querySelectorAll('[data-scene-region]').forEach(el=>el.classList.toggle('active',el.dataset.sceneRegion===r.id));
    if(enter&&!active.custom&&floorData[active.key]?.[r.id]){focusBuilding(r);return}
    if(enter&&focused){focused=null;sceneFloor=null;markSceneFloor();camera([0,0,active.width,active.height])}
    const overview=active.key==='district'
      ?'<div class="scene-overview-heading"><h2 class="scene-title">'+escape(r.title)+'</h2></div>'
      :'<div class="context">'+escape(r.type)+'</div><h2 class="scene-title">'+escape(r.title)+'</h2>'+(r.description?'<p class="scene-copy">'+escape(r.description)+'</p>':'')+(r.area?'<p class="scene-area">'+escape(r.area)+'</p>':'');
    inspector.innerHTML=overview+
      (floorPaths(r).length?'<button class="primary" data-enter-building>Explore floors</button>':'')+
      sceneRender(r);
  }
  function drawScene(project){
    active=project;focused=null;sceneFloor=null;
    stage.dataset.view='scene';
    stage.dataset.sceneLighting=project.golden?'paired':'single';
    if(project.golden){state.light='day';syncLight()}
    document.querySelector('#caption').textContent='Select a building or amenity to explore its details.';
    consolePanel.hidden=false;
    title.textContent=project.title;
    meta.innerHTML='<span>'+escape(project.custom?project.projectTitle:(project.subtitle||'Interactive view'))+'</span>';
    const svg='<svg viewBox="0 0 '+project.width+' '+project.height+'" preserveAspectRatio="xMidYMin slice" role="group" aria-label="'+escape(project.title)+'"><image href="'+project.image+'" width="'+project.width+'" height="'+project.height+'"/>'+(project.golden?'<image class="scene-golden-photo" href="'+project.golden+'" width="'+project.width+'" height="'+project.height+'"/>':'')+
      project.regions.map(r=>{
        if(!project.custom && floorPaths(r).length)return floorGroup(r);
        return '<path data-scene-region="'+escape(r.id)+'" role="button" tabindex="0" aria-label="'+escape(r.title)+'" d="'+outlinePath(r.points,project.width,project.height)+'" fill="transparent" stroke="transparent" pointer-events="all"/>';
      }).join('')+'</svg>';
    visual.innerHTML='<div class="scene-map'+(project.key==='district'?' district-map':'')+'">'+svg+'</div>';
    if(project.custom){showCustomOverview();stage.classList.add('custom-arriving');setTimeout(()=>stage.classList.remove('custom-arriving'),650)}
    else if(project.regions.length){const first=project.regions.find(r=>r.id==='commerce')||project.regions[0];showOverview(first)}
    else inspector.innerHTML='<h2 class="scene-title">'+escape(project.title)+'</h2>';
  }
  async function sync(){
    const sequence=++loadSequence;
    const [view,id,sceneId]=location.hash.slice(1).split('/');
    if(view!=='custom'){customStack=[];customTravel=false}
    const category=['district','community','custom'].includes(view)?view:'tower';
    document.querySelectorAll('[data-project]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.project===category)));
    if(view==='district'||view==='community'){
      await floorsReady;if(sequence!==loadSequence)return;
      drawScene({key:view,title:view==='district'?'Exchange House':'The Grove',subtitle:view==='district'?'Commercial spaces':'Two wings, one community',image:assetPath(view+'-day.webp')+'?v=2',golden:assetPath(view+'-golden.webp')+'?v=2',width:1672,height:941,regions:view==='district'?district:community});
      if(pendingReturn){const context=pendingReturn;pendingReturn=null;const r=active.regions.find(r=>r.id===context.id);if(r)focusBuilding(r,context.floor)}return;
    }
    if(view==='custom'){
      try{
        const all=await YetbuiltStore.all();
        if(sequence!==loadSequence)return;
        const p=all.find(x=>x.id===decodeURIComponent(id));
        if(p){
          const scenes=p.scenes?.length?p.scenes:[{...p,id:'legacy',type:'Overview',gallery:[]}];
          const rootSceneId=p.startSceneId||scenes[0].id;
          const chosen=scenes.find(s=>s.id===decodeURIComponent(sceneId||rootSceneId))||scenes[0];
          drawScene({...chosen,id:p.id,custom:true,sceneId:chosen.id,rootSceneId,projectTitle:p.title,projectScenes:scenes,regions:chosen.regions||[],gallery:chosen.gallery||[],brochure:p.brochure||null});return;
        }
        showDialog('View unavailable','<p>This project is available in the browser where it was saved. Import its export file in Studio to use it here.</p>','custom');
      }catch{showDialog('Browser storage unavailable','<p>Use Studio to import your project.</p>','custom')}
    }
    active=null;customStack=[];consolePanel.hidden=false;
    title.textContent=window.YetbuiltReturn?.projectTitle||currentHero().name;
    meta.innerHTML=window.YetbuiltReturn?'<span>'+escape(window.YetbuiltReturn.title)+'</span><i></i><span>Floor '+state.floor+'</span>':'<span>'+currentHero().floors+' floors</span><i></i><span>'+heroResidenceCount(currentHero())+' residences</span>';
    document.querySelector('[data-project="tower"]').setAttribute('aria-pressed','true');
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-custom-back]')&&active?.custom){location.hash='custom/'+encodeURIComponent(active.id)+'/'+encodeURIComponent(customStack.pop()||active.rootSceneId);return}
    const customOpen=e.target.closest('[data-custom-open]');if(customOpen&&active?.custom){openCustomScene(customOpen.dataset.customOpen,selected);return}
    const gallery=e.target.closest('[data-custom-gallery]');if(gallery&&active?.custom){const g=active.gallery[Number(gallery.dataset.customGallery)];if(g)showDialog(g.title,'<img class="custom-gallery-full" src="'+g.image+'" alt="'+escape(g.title)+'">','gallery');return}
    const project=e.target.closest('[data-project]');
    if(project){window.YetbuiltReturn=null;location.hash=project.dataset.project==='tower'?'tower/12':project.dataset.project;return}
    const r=e.target.closest('[data-scene-region]');
    if(r&&active){activate(active.regions.find(v=>v.id===r.dataset.sceneRegion));return}
    const action=e.target.closest('[data-scene-action]');
    if(action){location.hash=action.dataset.sceneAction==='tower'?'tower/12':action.dataset.sceneAction;return}
  });
  document.addEventListener('keydown',e=>{
    if(e.target.dataset.sceneRegion&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  document.addEventListener('pointerover',e=>{
    if(!active||e.pointerType==='touch')return;
    if(focused)return;
    const region=e.target.closest('[data-scene-region]');
    const next=region?active.regions.find(r=>r.id===region.dataset.sceneRegion):null;
    if(next&&next!==selected)activate(next,false);
  });
  // Reframing the camera can move a different floor under a stationary mouse.
  // Only actual pointer movement may change the level selected in the panel.
  visual.addEventListener('pointermove',e=>{
    if(!active || e.pointerType==='touch' || cameraFrame || (!e.movementX && !e.movementY))return;
    const floor=e.target.closest('[data-scene-floor]');
    if(floor)previewFloor(floor);
  });
  visual.addEventListener('pointerout',e=>e.target.closest('.scene-floor-hit')?.classList.remove('floor-previewed'));
  visual.addEventListener('focusout',e=>e.target.closest('.scene-floor-hit')?.classList.remove('floor-previewed'));
  document.addEventListener('focusin',e=>{
    if(!active)return;
    const floor=e.target.matches('.scene-floor-hit')?e.target:null;
    if(floor){previewFloor(floor);return}
    if(focused)return;
    const region=e.target.matches('[data-scene-region]')?e.target:null;
    const next=region?active.regions.find(r=>r.id===region.dataset.sceneRegion):null;
    if(next&&next!==selected)activate(next,false);
  });
  function camera(target){
    const svg=visual.querySelector('.scene-map svg');if(!svg)return;
    cancelAnimationFrame(cameraFrame);
    const start=svg.getAttribute('viewBox').split(' ').map(Number),startTime=performance.now();
    const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?0:750;
    function tick(now){
      const t=duration?Math.min(1,(now-startTime)/duration):1,ease=1-Math.pow(1-t,3);
      svg.setAttribute('viewBox',start.map((v,i)=>v+(target[i]-v)*ease).join(' '));
      cameraFrame=t<1?requestAnimationFrame(tick):null;
    }
    cameraFrame=requestAnimationFrame(tick);
  }
  function floorPaths(r){return floorData[active.key]?.[r.id]||[]}
  function firstFloor(r){return active.key==='district'&&r.id==='commerce'?2:1}
  function floorGroup(r){
    const golden=floorData[active.key+'Golden']?.[r.id];
    return '<g data-floor-building="'+r.id+'">'+floorPaths(r).map((path,i)=>{
      const lighting=golden?.[i+1]?' data-day-path="'+path+'" data-golden-path="'+golden[i+1]+'"':'';
      const level=i+firstFloor(r);
      return '<path role="button" tabindex="0" aria-label="'+escape(r.title)+' floor '+level+'" data-scene-floor="'+level+'" class="scene-floor-hit" d="'+path+'"'+lighting+' fill="transparent" stroke="transparent"/>';
    }).join('')+'</g>';
  }
  lightToggle.addEventListener('click',()=>{
    for(const floor of visual.querySelectorAll('[data-golden-path]')){
      floor.setAttribute('d',state.light==='golden'?floor.dataset.goldenPath:floor.dataset.dayPath);
    }
  });
  function previewFloor(floor){
    const building=floor.parentElement.dataset.floorBuilding;
    if(focused!==building){
      if(!focused && selected?.id!==building)activate(active.regions.find(r=>r.id===building),false);
      if(!floor.classList.contains('floor-previewed')){
        visual.querySelector('.floor-previewed')?.classList.remove('floor-previewed');
        floor.classList.add('floor-previewed');
      }
    }else if(focused===building && sceneFloor!==Number(floor.dataset.sceneFloor)){
      selectSceneFloor(Number(floor.dataset.sceneFloor));
    }
  }
  function markSceneFloor(){
    visual.querySelectorAll('[data-scene-floor]').forEach(el=>{
      const on=el.parentElement.dataset.floorBuilding===focused && Number(el.dataset.sceneFloor)===sceneFloor;
      el.classList.remove('floor-previewed');
      el.classList.toggle('active',on);
      el.setAttribute('aria-pressed',String(on));
    });
  }
  function focusBuilding(r,level=firstFloor(r)){
    const entering=focused!==r.id;focused=r.id;
    selected=r;sceneFloor=level;
    if(entering){
      const svg=visual.querySelector('.scene-map svg');
      svg.querySelectorAll('[data-scene-region]').forEach(el=>el.classList.toggle('active',el.dataset.sceneRegion===r.id));
      const group=svg.querySelector('[data-floor-building="'+r.id+'"]');
      const box=group.getBBox();
      const aspect=visual.clientWidth/visual.clientHeight;
      const height=Math.min(active.height,Math.max(box.height*1.25,box.width*1.65/aspect));
      const width=Math.min(active.width,height*aspect),h=width/aspect;
      const x=Math.max(0,Math.min(active.width-width,box.x+box.width/2-width*.37));
      const y=Math.max(0,Math.min(active.height-h,box.y+box.height/2-h*.5));
      camera([x,y,width,h]);
    }
    renderBuilding(r);
  }
  function renderBuilding(r){
    const count=floorPaths(r).length;
    if(sceneFloor<firstFloor(r)||sceneFloor>=firstFloor(r)+count)sceneFloor=firstFloor(r);
    const parentLabel=active.key==='district'?'Site overview':active.title;
    const backButton='<button class="floor-back" data-overview aria-label="Back to '+escape(parentLabel)+'">'+icon('back')+'</button>';
    inspector.innerHTML=floorPicker(backButton,escape(r.title),count,sceneFloor,firstFloor(r))+
      (active.key==='district'?'':'<h2 class="scene-building-name">'+escape(r.title)+'</h2>')+
      '<div id="scene-floor-content">'+floorSpaces(r)+'</div>';
    markSceneFloor();
  }
  function selectSceneFloor(next){
    if(!focused||!selected)return;
    const count=floorPaths(selected).length;
    const first=firstFloor(selected);
    sceneFloor=Math.max(first,Math.min(first+count-1,next));
    syncFloorPicker(sceneFloor);
    const content=inspector.querySelector('#scene-floor-content');if(content)content.innerHTML=floorSpaces(selected);
    markSceneFloor();
  }
  function floorSpaces(r){
    if(r.id==='commerce'){
      const spaces=[
        ['office','Suite A','1,200 ft²'],['office','Suite B','960 ft²'],['office','Suite C','1,450 ft²']
      ];
      return '<div class="floor-spaces">'+spaces.map(([key,label,area])=>'<button data-space="'+key+'" class="floor-space"><img src="'+assetPath('office.webp')+'" alt=""><span>'+label+'<small>'+area+'</small></span><i aria-hidden="true">＋</i></button>').join('')+'</div>';
    }
    return '<div class="floor-spaces">'+Object.entries(YetbuiltPlans.layout(sceneFloor).units).map(([letter,u])=>'<button data-scene-home="'+letter+'" class="floor-space"><img src="'+photoPath('interior',u.bhk)+'" alt=""><span>Residence '+String(sceneFloor).padStart(2,'0')+letter+'<small>'+u.bhk+' BHK · '+area(u.carpet)+'</small></span><i aria-hidden="true">＋</i></button>').join('')+'</div>'+
      '<button class="glass-action" data-sample-plan>View floor plan</button>';
  }
  function showOverview(r){
    focused=null;sceneFloor=null;
    markSceneFloor();
    camera([0,0,active.width,active.height]);
    // Present details without entering the building camera.
    activate(r,false);
  }
  function positionFloorPicker(options,toggle){
    const anchor=toggle.getBoundingClientRect();
    const margin=12,gap=8;
    const width=Math.min(304,innerWidth-2*margin);
    const below=innerHeight-anchor.bottom-gap-margin;
    const above=anchor.top-gap-margin;
    const desired=24+Math.ceil(options.childElementCount/4)*48;
    const openUp=below<desired&&above>below;
    options.dataset.placement=openUp?'above':'below';
    options.style.setProperty('--floor-menu-x',Math.max(margin,Math.min(anchor.left,innerWidth-width-margin))+'px');
    options.style.setProperty('--floor-menu-width',width+'px');
    options.style.setProperty('--floor-menu-limit',Math.min(desired,Math.max(60,openUp?above:below))+'px');
    options.style.setProperty('--floor-menu-edge',(openUp?innerHeight-anchor.top+gap:anchor.bottom+gap)+'px');
  }
  inspector.addEventListener('beforetoggle',e=>{
    const options=e.target;
    if(options.id!=='scene-floor-options')return;
    const toggle=options.closest('.scene-floor-picker').querySelector('[data-toggle-scene-floors]');
    const open=e.newState==='open';
    if(open)positionFloorPicker(options,toggle);
    toggle.setAttribute('aria-expanded',String(open));
  },true);
  inspector.addEventListener('toggle',e=>{
    if(e.target.id==='scene-floor-options'&&e.newState==='open')e.target.querySelector('[aria-pressed="true"]')?.focus();
  },true);
  const repositionPicker=()=>{
    const options=inspector.querySelector('.scene-floor-options'+openPopoverSelector);
    if(options)positionFloorPicker(options,inspector.querySelector('[data-toggle-scene-floors]'));
  };
  window.addEventListener('resize',repositionPicker);
  document.addEventListener('scroll',repositionPicker,{passive:true});
  document.addEventListener('click',e=>{
    const choice=e.target.closest('[data-pick-scene-floor]');
    if(choice){
      setTourPopover(choice.closest('.scene-floor-options'),false);
      const level=Number(choice.dataset.pickSceneFloor);
      if(state.view==='scene')selectSceneFloor(level);else setFloor(level);
      inspector.querySelector('[data-toggle-scene-floors]')?.focus({preventScroll:true});
      return;
    }
    if(e.target.closest('[data-return-scene]')){const context=window.YetbuiltReturn;if(context){state.variant=context.previousVariant||state.variant;pendingReturn=context;window.YetbuiltReturn=null;location.hash=context.key}return}
    const floor=e.target.closest('[data-scene-floor]');
    if(floor&&active){
      const building=floor.parentElement.dataset.floorBuilding;
      const level=Number(floor.dataset.sceneFloor);
      if(focused===building)selectSceneFloor(level);
      else focusBuilding(active.regions.find(r=>r.id===building),level);
      return;
    }
    if(e.target.closest('[data-overview]')&&active){showOverview(selected);return}
    if(e.target.closest('[data-sample-plan]')){window.YetbuiltReturn={key:active.key,id:selected.id,title:selected.title,projectTitle:active.title,floor:sceneFloor,previousVariant:state.variant};route('plan',sceneFloor);return}
    const home=e.target.closest('[data-scene-home]');if(home){window.YetbuiltReturn={key:active.key,id:selected.id,title:selected.title,projectTitle:active.title,floor:sceneFloor,previousVariant:state.variant};route('unit',sceneFloor,home.dataset.sceneHome);return}
    if(e.target.closest('[data-enter-building]')&&selected){activate(selected);return}
  });
  document.addEventListener('keydown',e=>{
    const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4};
    const options=e.target.closest('.scene-floor-options'+openPopoverSelector);
    if(options&&(e.key in moves||e.key==='Home'||e.key==='End')){
      e.preventDefault();
      const choices=Array.from(options.querySelectorAll('[data-pick-scene-floor]'));
      const index=choices.indexOf(e.target);
      const next=e.key==='Home'?0:e.key==='End'?choices.length-1:index+moves[e.key];
      choices[Math.max(0,Math.min(choices.length-1,next))]?.focus();
      return;
    }
    if(e.target.matches('.scene-floor-hit')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  function sceneRender(r){
    const key={shops:'cafe',commerce:'office',west:'groveHome',east:'groveHome'}[r.id];
    return key?'<div class="space-deck">'+YetbuiltSpaces.card(key,key==='groveHome'?r.title:key==='office'?'Workspace & terrace':undefined)+'</div>':'';
  }
  window.addEventListener('hashchange',sync);
  const initial=sync();
  const boot=document.querySelector('#boot');
  const ready=initial.then(()=>{
    const cover=visual.querySelector('image')?.getAttribute('href')||visual.querySelector('.photo')?.src;
    if(!cover)return;
    const image=new Image();image.src=cover;
    return image.decode();
  });
  Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1050))]).catch(()=>{}).finally(()=>{
    requestAnimationFrame(()=>{
      boot.classList.add('ready');
      setTimeout(()=>boot.remove(),300);
    });
  });
})();
