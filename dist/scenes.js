'use strict';
(() => {
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const region=(id,title,type,description,area='',action='')=>({id,title,type,points:[],description,area,action});
  const sceneOutlines={
  "district": {
    "residence": [[0.169271,0.149414],[0.171875,0.138672],[0.176432,0.132813],[0.24349,0.080078],[0.253255,0.076172],[0.260417,0.079102],[0.261068,0.064453],[0.325521,0.013672],[0.335938,0.012695],[0.346354,0.018555],[0.354167,0.02832],[0.422526,0.150391],[0.426432,0.160156],[0.427083,0.713867],[0.420573,0.734375],[0.411458,0.739258],[0.406901,0.78418],[0.395182,0.811523],[0.395182,0.830078],[0.171875,0.830078],[0.165365,0.805664],[0.166016,0.706055],[0.159505,0.692383],[0.162109,0.682617],[0.16862,0.675781]],
    "commerce": [[0.576172,0.568359],[0.580729,0.5625],[0.609375,0.541016],[0.610677,0.535156],[0.777995,0.419922],[0.786458,0.415039],[0.796224,0.412109],[0.80599,0.411133],[0.816406,0.412109],[0.927734,0.460938],[0.935547,0.46582],[0.9375,0.47168],[0.936198,0.477539],[0.928385,0.483398],[0.928385,0.545898],[0.910156,0.564453],[0.903646,0.595703],[0.88737,0.610352],[0.884115,0.638672],[0.885417,0.663086],[0.903646,0.680664],[0.902344,0.707031],[0.603516,0.745117],[0.580729,0.745117],[0.577474,0.731445]],
    "retail": [[0.602214,0.745117],[0.923177,0.707031],[0.933594,0.707031],[0.999349,0.71582],[0.999349,0.869141],[0.942057,0.870117],[0.824219,0.864258],[0.726563,0.853516],[0.619141,0.836914],[0.617839,0.811523],[0.621094,0.799805],[0.61849,0.78125],[0.610677,0.772461],[0.611328,0.759766],[0.602214,0.758789]]
  },
  "community": {
    "west": [[0.08138,0.113281],[0.108073,0.112793],[0.107747,0.088379],[0.141602,0.088379],[0.142253,0.082031],[0.162435,0.081055],[0.162435,0.060547],[0.212891,0.061035],[0.218424,0.066895],[0.219076,0.083496],[0.280599,0.086914],[0.280924,0.10791],[0.300456,0.10791],[0.303711,0.382813],[0.300456,0.408203],[0.275716,0.424805],[0.270833,0.446289],[0.246094,0.452148],[0.238932,0.459473],[0.224935,0.458496],[0.153971,0.493164],[0.146159,0.491699],[0.139323,0.446777],[0.109701,0.40625],[0.090169,0.35498]],
    "middle": [[0.394206,0.091309],[0.420247,0.090332],[0.420247,0.082031],[0.474284,0.079102],[0.474284,0.058594],[0.481445,0.058594],[0.481445,0.042969],[0.536458,0.043457],[0.536784,0.058594],[0.543294,0.058594],[0.543294,0.079102],[0.578776,0.082031],[0.579427,0.091309],[0.611328,0.092285],[0.607422,0.345703],[0.60026,0.397949],[0.587565,0.411133],[0.52181,0.420898],[0.515299,0.426758],[0.486328,0.428223],[0.480469,0.418457],[0.455729,0.414063],[0.448242,0.419922],[0.405599,0.40918],[0.394206,0.355469]],
    "east": [[0.713867,0.128906],[0.720703,0.126465],[0.720378,0.115234],[0.807943,0.105957],[0.807943,0.084473],[0.865885,0.085449],[0.865885,0.104492],[0.895182,0.106445],[0.895508,0.114746],[0.933919,0.119629],[0.933268,0.149902],[0.952474,0.149414],[0.939779,0.393066],[0.931641,0.413574],[0.933268,0.436523],[0.920247,0.480469],[0.931315,0.486816],[0.931966,0.510742],[0.884766,0.527832],[0.871745,0.52002],[0.845378,0.520996],[0.839844,0.537598],[0.827474,0.538574],[0.823242,0.514648],[0.706706,0.431641]],
    "pool": [[0.164714,0.646484],[0.255859,0.637695],[0.259766,0.782227],[0.160156,0.793945],[0.156901,0.780273]],
    "court": [[0.33138,0.626953],[0.527995,0.59668],[0.589193,0.728516],[0.357422,0.775391]],
    "play": [[0.563802,0.626953],[0.584635,0.608398],[0.615234,0.601563],[0.632813,0.597656],[0.648438,0.611328],[0.662109,0.635742],[0.678385,0.65918],[0.69987,0.680664],[0.711589,0.705078],[0.70638,0.720703],[0.67513,0.736328],[0.645182,0.744141],[0.627604,0.732422],[0.614583,0.707031],[0.602865,0.698242],[0.587891,0.679688],[0.576172,0.65332]],
    "shops": [[0.722656,0.560547],[0.742839,0.548828],[0.74349,0.535156],[0.786458,0.52832],[0.788411,0.536133],[0.797526,0.535156],[0.838542,0.568359],[0.847005,0.566406],[0.883464,0.594727],[0.886068,0.609375],[0.960938,0.666992],[0.957682,0.767578],[0.942708,0.776367],[0.935547,0.757813],[0.924479,0.744141],[0.913411,0.74707],[0.907552,0.773438],[0.889323,0.772461],[0.841146,0.730469],[0.772135,0.666992],[0.731771,0.629883],[0.73112,0.578125]],
    "garden": [[0.408854,0.474609],[0.432943,0.461914],[0.465495,0.455078],[0.486979,0.454102],[0.497396,0.46582],[0.517578,0.473633],[0.548828,0.480469],[0.554688,0.486328],[0.552083,0.495117],[0.542318,0.504883],[0.540365,0.516602],[0.549479,0.526367],[0.531901,0.53418],[0.51237,0.537109],[0.490234,0.532227],[0.466146,0.525391],[0.444661,0.517578],[0.427734,0.504883],[0.415365,0.488281]],
    "entry": [[0.441406,0.760742],[0.621745,0.728516],[0.635417,0.75],[0.651693,0.748047],[0.677734,0.787109],[0.681641,0.875977],[0.658203,0.884766],[0.642578,0.891602],[0.634766,0.90625],[0.615885,0.905273],[0.601563,0.893555],[0.582682,0.893555],[0.457682,0.90918],[0.445964,0.90332],[0.444661,0.789063]]
  }
};
  const district=[
    region('residence','Canopy Residences','Residential','Explore twenty floors with distinct apartment layouts.','2, 3, 4 and 5 BHK homes','tower'),
    region('commerce','Exchange House','Commercial','Flexible offices above a public-facing retail promenade. Select a shop below to inspect the concept listing.','Office and retail'),
    region('retail','Exchange Promenade','Shops','Independent spaces along the promenade.','Retail')
  ];
  const community=[
    region('west','West wing','Residential','Homes overlooking the garden and swimming pool.','','tower'),
    region('middle','Garden wing','Residential','Central residences connected to the shared landscape.','','tower'),
    region('east','East wing','Residential','Residences above the community retail edge.','','tower'),
    region('pool','Swimming pool','Amenity','A shared outdoor pool with a planted deck and lounge seating.'),
    region('court','Sports court','Amenity','A multipurpose outdoor court within the landscape.'),
    region('play','Play garden','Amenity','A dedicated play space next to the garden paths.'),
    region('shops','Neighbourhood shops','Retail','Convenience retail and café spaces along the public edge.','Retail & café','district'),
    region('garden','Central gardens','Amenity','Connected walking paths, shaded seating and planted lawns.'),
    region('entry','Arrival court','Access','The main arrival route links the entrance with all three wings.')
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
      customGallery()+customBrochure()+'<a class="edit-link" href="editor.html?project='+encodeURIComponent(active.id)+'">Edit in Studio</a>';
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
        customGallery()+customBrochure()+'<a class="edit-link" href="editor.html?project='+encodeURIComponent(active.id)+'">Edit in Studio</a>';
      return;
    }
    selected=r;
    document.querySelectorAll('[data-scene-region]').forEach(el=>el.classList.toggle('active',el.dataset.sceneRegion===r.id));
    if(enter&&!active.custom&&floorData[active.key]?.[r.id]){focusBuilding(r);return}
    if(enter&&focused){focused=null;sceneFloor=null;visual.querySelector('#focused-floors')?.remove();camera([0,0,active.width,active.height])}
    const overview=active.key==='district'
      ?'<div class="scene-overview-heading"><h2 class="scene-title">'+escape(r.title)+'</h2></div>'
      :'<div class="context">'+escape(r.type)+'</div><h2 class="scene-title">'+escape(r.title)+'</h2><p class="scene-copy">'+escape(r.description||'Add details in Yetbuilt Studio.')+'</p>'+(r.area?'<p class="scene-area">'+escape(r.area)+'</p>':'');
    inspector.innerHTML=overview+
      (boundaries(r).length?'<button class="primary" data-enter-building>Explore floors</button>':'')+
      sceneRender(r)+
      (active.custom?'<a class="edit-link" href="editor.html?project='+encodeURIComponent(active.id)+'">Edit in Studio</a>':'');
  }
  function drawScene(project){
    active=project;focused=null;sceneFloor=null;
    stage.dataset.view='scene';
    document.querySelector('#caption').textContent='Select a building or amenity to explore its details.';
    consolePanel.hidden=false;
    title.textContent=project.title;
    meta.innerHTML='<span>'+escape(project.custom?project.projectTitle:(project.subtitle||'Interactive view'))+'</span>';
    const svg='<svg viewBox="0 0 '+project.width+' '+project.height+'" preserveAspectRatio="xMidYMin slice" role="group" aria-label="'+escape(project.title)+'"><image href="'+project.image+'" width="'+project.width+'" height="'+project.height+'"/>'+
      project.regions.map(r=>'<path data-scene-region="'+escape(r.id)+'" role="button" tabindex="0" aria-label="'+escape(r.title)+'" d="'+outlinePath(r.points,project.width,project.height)+'" fill="transparent" stroke="transparent" pointer-events="all"/>').join('')+'</svg>';
    visual.innerHTML='<div class="scene-map">'+svg+'</div>';
    if(project.custom){showCustomOverview();stage.classList.add('custom-arriving');setTimeout(()=>stage.classList.remove('custom-arriving'),650)}
    else if(project.regions.length){const first=project.regions.find(r=>r.id==='commerce')||project.regions[0];showOverview(first)}
    else inspector.innerHTML='<h2 class="scene-title">'+escape(project.title)+'</h2><p class="scene-copy">Add interactive regions in Studio.</p><a href="editor.html?project='+encodeURIComponent(project.id)+'">Edit in Studio</a>';
  }
  async function sync(){
    const sequence=++loadSequence;
    const [view,id,sceneId]=location.hash.slice(1).split('/');
    if(view!=='custom'){customStack=[];customTravel=false}
    document.querySelectorAll('[data-project]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.project===view));
    if(view==='district'||view==='community'){
      await floorsReady;if(sequence!==loadSequence)return;
      drawScene({key:view,title:view==='district'?'Exchange House':'The Grove',subtitle:view==='district'?'Residential & commercial':'Three wings, one community',image:assetPath(view+'.webp'),width:1536,height:1024,regions:view==='district'?district:community});
      if(pendingReturn){const context=pendingReturn;pendingReturn=null;const r=active.regions.find(r=>r.id===context.id);if(r){activate(r);sceneFloor=context.floor;renderBuilding(r)}}return;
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
    const floor=e.target.closest('[data-scene-floor]');
    if(floor&&focused){
      const next=Number(floor.dataset.sceneFloor);
      if(next!==sceneFloor)selectSceneFloor(next);
      return;
    }
    if(focused)return;
    const region=e.target.closest('[data-scene-region]');
    const next=region?active.regions.find(r=>r.id===region.dataset.sceneRegion):null;
    if(next&&next!==selected)activate(next,false);
  });
  document.addEventListener('focusin',e=>{
    if(!active)return;
    const floor=e.target.matches('.scene-floor-hit')?e.target:null;
    if(floor&&focused){const next=Number(floor.dataset.sceneFloor);if(next!==sceneFloor)selectSceneFloor(next);return}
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
      if(t<1)cameraFrame=requestAnimationFrame(tick);
    }
    cameraFrame=requestAnimationFrame(tick);
  }
  function boundaries(r){return floorData[active.key]?.[r.id]||[]}
  function floorShapes(r){
    const edges=boundaries(r),count=edges.length-1;
    const old=visual.querySelector('#focused-floors');old?.remove();
    const svg=visual.querySelector('.scene-map svg');
    svg.insertAdjacentHTML('beforeend','<g id="focused-floors">'+edges.slice(0,-1).map((line,i)=>{
      const polygon=[...line,...edges[i+1].slice().reverse()];
      return '<path role="button" tabindex="0" aria-label="'+escape(r.title)+' floor '+(count-i)+'" data-scene-floor="'+(count-i)+'" class="scene-floor-hit" d="'+outlinePath(polygon,active.width,active.height)+'" fill="transparent" stroke="transparent" pointer-events="all"/>';
    }).join('')+'</g>');
  }
  function focusBuilding(r){
    const entering=focused!==r.id;focused=r.id;
    if(entering){
      sceneFloor=Math.ceil((boundaries(r).length-1)/2);
      const xs=r.points.map(p=>p[0]*active.width),ys=r.points.map(p=>p[1]*active.height);
      const aspect=visual.clientWidth/visual.clientHeight;
      const height=Math.min(1024,Math.max((Math.max(...ys)-Math.min(...ys))*1.25,(Math.max(...xs)-Math.min(...xs))*1.65/aspect));
      const width=Math.min(1536,height*aspect),h=width/aspect;
      const x=Math.max(0,Math.min(1536-width,(Math.max(...xs)+Math.min(...xs))/2-width*.37));
      const y=Math.max(0,Math.min(1024-h,(Math.max(...ys)+Math.min(...ys))/2-h*.5));
      camera([x,y,width,h]);floorShapes(r);
    }
    renderBuilding(r);
  }
  function renderBuilding(r){
    const count=boundaries(r).length-1;
    if(!sceneFloor||sceneFloor>count)sceneFloor=Math.ceil(count/2);
    const parentLabel=active.key==='district'?'Site overview':active.title;
    inspector.innerHTML='<div class="floor-heading-row scene-floor-heading"><button class="floor-back" data-overview aria-label="Back to '+escape(parentLabel)+'">'+icon('back')+'</button><span class="floor-select scene-current-floor">Floor '+String(sceneFloor).padStart(2,'0')+'</span><span class="heading-spacer"></span></div>'+
      '<h2 class="scene-building-name">'+escape(r.title)+'</h2>'+
      '<label class="floor-range scene-floor-range"><span>01</span><input id="scene-level-slider" type="range" min="1" max="'+count+'" value="'+sceneFloor+'" aria-label="Select floor of '+escape(r.title)+'" style="--fill:'+((sceneFloor-1)/(count-1||1)*100)+'%"><span>'+String(count).padStart(2,'0')+'</span></label>'+
      '<div id="scene-floor-content">'+floorSpaces(r)+'</div>';
    visual.querySelectorAll('[data-scene-floor]').forEach(el=>el.classList.toggle('active',Number(el.dataset.sceneFloor)===sceneFloor));
  }
  function selectSceneFloor(next){
    if(!focused||!selected)return;
    const count=boundaries(selected).length-1;
    sceneFloor=Math.max(1,Math.min(count,next));
    const label=inspector.querySelector('.scene-current-floor');if(label)label.textContent='Floor '+String(sceneFloor).padStart(2,'0');
    const slider=inspector.querySelector('#scene-level-slider');if(slider){slider.value=sceneFloor;slider.style.setProperty('--fill',((sceneFloor-1)/(count-1||1)*100)+'%')}
    const content=inspector.querySelector('#scene-floor-content');if(content)content.innerHTML=floorSpaces(selected);
    visual.querySelectorAll('[data-scene-floor]').forEach(el=>el.classList.toggle('active',Number(el.dataset.sceneFloor)===sceneFloor));
  }
  function floorSpaces(r){
    if(r.id==='commerce'){
      return '<div class="floor-spaces">'+[
        ['office','Suite A','1,200 ft²'],['office','Suite B','960 ft²'],['office','Suite C','1,450 ft²']
      ].map(([key,label,area])=>'<button data-space="'+key+'" class="floor-space"><img src="'+assetPath('office.webp')+'" alt=""><span>'+label+'<small>'+area+'</small></span><i aria-hidden="true">＋</i></button>').join('')+'</div>'+
        '<div class="space-deck">'+YetbuiltSpaces.card('office','Workspace & terrace')+'</div>';
    }
    return '<div class="floor-spaces">'+Object.entries(YetbuiltPlans.layout(sceneFloor).units).map(([letter,u])=>'<button data-scene-home="'+letter+'" class="floor-space"><img src="'+photoPath('interior',u.bhk)+'" alt=""><span>Residence '+String(sceneFloor).padStart(2,'0')+letter+'<small>'+u.bhk+' BHK · '+area(u.carpet)+'</small></span><i aria-hidden="true">＋</i></button>').join('')+'</div>'+
      '<button class="glass-action" data-sample-plan>View floor plan</button>';
  }
  function showOverview(r){
    focused=null;sceneFloor=null;
    visual.querySelector('#focused-floors')?.remove();
    camera([0,0,active.width,active.height]);
    // Present details without entering the building camera.
    activate(r,false);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-return-scene]')){const context=window.YetbuiltReturn;if(context){pendingReturn=context;location.hash=context.key}return}
    const floor=e.target.closest('[data-scene-floor]');
    if(floor&&active&&focused){selectSceneFloor(Number(floor.dataset.sceneFloor));return}
    if(e.target.closest('[data-overview]')&&active){showOverview(selected);return}
    if(e.target.closest('[data-sample-plan]')){window.YetbuiltReturn={key:active.key,id:selected.id,title:selected.title,projectTitle:active.title,floor:sceneFloor};route('plan',sceneFloor);return}
    const home=e.target.closest('[data-scene-home]');if(home){window.YetbuiltReturn={key:active.key,id:selected.id,title:selected.title,projectTitle:active.title,floor:sceneFloor};route('unit',sceneFloor,home.dataset.sceneHome);return}
    if(e.target.closest('[data-enter-building]')&&selected){activate(selected);return}
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.scene-floor-hit')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  document.addEventListener('input',e=>{if(e.target.id==='scene-level-slider')selectSceneFloor(Number(e.target.value))});
  function sceneRender(r){
    const key={pool:'pool',court:'court',play:'play',garden:'garden',entry:'entry',retail:'cafe',shops:'cafe',commerce:'office',residence:'home',west:'groveHome',middle:'groveHome',east:'groveHome'}[r.id];
    const tour=active.key==='community'?'<div class="amenity-actions"><button class="glass-action" data-amenity-directory>All amenities</button><button class="glass-action" data-amenity-tour>Guided tour</button></div>':'';
    return key?'<div class="space-deck">'+YetbuiltSpaces.card(key,key==='groveHome'?r.title:undefined)+'</div>'+tour:'';
  }
  window.addEventListener('hashchange',sync);
  sync();
  const boot=document.querySelector('#boot');
  const hero=new Image();hero.src=heroImage(state.variant,'day');
  Promise.allSettled([document.fonts.ready,hero.decode()]).then(()=>setTimeout(()=>{boot.classList.add('ready');setTimeout(()=>boot.remove(),650)},2300));
})();
