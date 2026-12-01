'use strict';
(() => {
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const region=(id,title,type,points,description,area='',action='')=>({id,title,type,points:points.split(' ').map(p=>p.split(',').map(n=>Number(n)/100)),description,area,action});
  const district=[
    region('residence','Yetbuilt Residences','Residential','16.02,67.87 16.93,14.06 32.16,1.27 34.83,1.46 42.64,15.04 42.77,81.74 16.86,82.91','Explore twenty residential floors and five homes on each typical level.','2, 3 and 5 BHK homes','tower'),
    region('commerce','Yetbuilt Exchange','Commercial','57.62,56.64 78.58,41.31 81.12,40.92 93.68,46.88 92.9,70.12 99.61,71.19 99.8,86.82 60.81,83.98 57.75,73.93','Flexible offices above a public-facing retail promenade. Select a shop below to inspect the concept listing.','Office and retail'),
    region('retail','Exchange Promenade','Shops','59.83,75.2 79.04,72.56 93.62,70.31 99.87,71.58 99.93,86.82 60.74,83.5','Three example ground-floor spaces, with separate entries onto the promenade.','Retail concepts')
  ];
  const community=[
    region('west','West wing','Residential','8.2,11.43 21.88,4.98 30.08,10.94 30.34,40.72 17.06,49.22 14.65,49.41 9.05,38.87','Homes overlooking the garden and swimming pool.','Sample residence layouts','tower'),
    region('middle','Garden wing','Residential','39.39,9.38 48.18,4.1 53.58,4.2 61.13,9.28 60.55,40.82 48.63,42.97 40.3,41.31','Central residences connected to the shared landscape.','Sample residence layouts','tower'),
    region('east','East wing','Residential','71.29,12.89 80.73,10.55 86.33,8.2 95.12,14.65 93.16,50.88 83.66,54.2 70.57,44.43','Residences above the community retail edge.','Sample residence layouts','tower'),
    region('pool','Swimming pool','Amenity','16.15,64.16 25.65,63.57 26.24,78.42 15.82,79.98','A shared outdoor pool with a planted deck and lounge seating.'),
    region('court','Sports court','Amenity','32.23,62.79 52.34,59.47 59.7,73.24 35.74,78.22','A multipurpose outdoor court within the landscape.'),
    region('play','Play garden','Amenity','56.84,62.99 62.76,59.18 67.06,62.21 72.07,72.66 65.1,74.41 59.96,71.09','A dedicated play space next to the garden paths.'),
    region('shops','Neighbourhood shops','Retail','71.61,55.96 78.97,52.83 96.09,66.5 96.09,76.07 89.45,78.71 72.85,64.26','Convenience retail and café spaces along the public edge.','Explore commercial concepts','district'),
    region('garden','Central gardens','Amenity','31.51,54.59 39,47.75 47.98,45.7 55.01,47.17 65.63,50.1 65.3,53.81 55.27,57.91 39,59.38','Connected walking paths, shaded seating and planted lawns.'),
    region('entry','Arrival court','Access','44.34,76.07 63.09,72.75 68.29,87.7 62.57,89.75 44.6,90.92','The main arrival route links the entrance with all three wings.')
  ];
  const shops=[
    {title:'Shop S01 · Corner café',description:'Corner retail concept with promenade frontage and space for a café counter.',area:'680 ft² carpet · Ground floor'},
    {title:'Shop S02 · Daily essentials',description:'Convenience store concept with direct pedestrian access.',area:'920 ft² carpet · Ground floor'},
    {title:'Shop S03 · Boutique',description:'Retail concept with a flexible open sales area and display frontage.',area:'540 ft² carpet · Ground floor'}
  ];
  let active=null,selected=null,loadSequence=0;
  const title=document.querySelector('.project-title h1');
  const meta=document.querySelector('.project-meta');
  const consolePanel=document.querySelector('.console');
  function activate(r){
    selected=r;
    document.querySelectorAll('[data-scene-region]').forEach(el=>el.classList.toggle('active',el.dataset.sceneRegion===r.id));
    const commercial=r.id==='commerce'||r.id==='retail';
    inspector.innerHTML='<div class="context">'+escape(r.type)+'</div><h2 class="scene-title">'+escape(r.title)+'</h2><p class="scene-copy">'+escape(r.description||'Add details in Yetbuilt Studio.')+'</p>'+(r.area?'<p class="scene-area">'+escape(r.area)+'</p>':'')+
      (r.action?'<button class="primary" data-scene-action="'+r.action+'">Explore '+(r.action==='tower'?'residences':'district')+'</button>':'')+
      (commercial?'<div class="shop-list">'+shops.map((s,i)=>'<button data-shop="'+i+'">'+escape(s.title)+'<small>'+escape(s.area)+'</small></button>').join('')+'</div>':'')+
      '<div class="scene-list">'+active.regions.map((v,i)=>'<button data-scene-index="'+i+'" aria-pressed="'+(v===r)+'">'+escape(v.title)+'</button>').join('')+'</div>'+
      (active.custom?'<a class="edit-link" href="editor.html?project='+encodeURIComponent(active.id)+'">Edit in Studio</a>':'<p class="inspector-note">Yetbuilt concept · Illustrative project details</p>');
  }
  function drawScene(project){
    active=project;
    stage.dataset.view='scene';
    consolePanel.hidden=false;
    title.textContent=project.title;
    meta.innerHTML='<span>Yetbuilt</span><i></i><span>'+escape(project.subtitle||'Interactive view')+'</span>';
    const svg='<svg viewBox="0 0 '+project.width+' '+project.height+'" preserveAspectRatio="xMidYMid meet" role="group" aria-label="'+escape(project.title)+'"><image href="'+project.image+'" width="'+project.width+'" height="'+project.height+'"/>'+
      project.regions.map(r=>'<polygon data-scene-region="'+escape(r.id)+'" role="button" tabindex="0" aria-label="'+escape(r.title)+'" points="'+r.points.map(p=>p[0]*project.width+','+p[1]*project.height).join(' ')+'"/>').join('')+'</svg>';
    visual.innerHTML='<div class="scene-map">'+svg+'</div>';
    if(project.regions.length)activate(project.regions[0]);
    else inspector.innerHTML='<h2 class="scene-title">'+escape(project.title)+'</h2><p class="scene-copy">Add interactive regions in Studio.</p><a href="editor.html?project='+encodeURIComponent(project.id)+'">Edit in Studio</a>';
  }
  async function sync(){
    const sequence=++loadSequence;
    const [view,id]=location.hash.slice(1).split('/');
    document.querySelectorAll('[data-project]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.project===view));
    if(view==='district'||view==='community'){
      drawScene({title:view==='district'?'Yetbuilt District':'Yetbuilt Community',subtitle:view==='district'?'Residential & commercial':'Three wings, one community',image:'assets/'+view+'.webp',width:1536,height:1024,regions:view==='district'?district:community});return;
    }
    if(view==='custom'){
      try{
        const all=await YetbuiltStore.all();
        if(sequence!==loadSequence)return;
        const p=all.find(x=>x.id===decodeURIComponent(id));
        if(p){drawScene({...p,custom:true});return}
        showDialog('View unavailable','<p>This project is available in the browser where it was saved. Import its export file in Studio to use it here.</p>','custom');
      }catch{showDialog('Browser storage unavailable','<p>Use Studio to import your project.</p>','custom')}
    }
    active=null;consolePanel.hidden=false;
    title.textContent='Yetbuilt Residences';
    meta.innerHTML='<span>20 floors</span><i></i><span>100 residences</span>';
    document.querySelector('[data-project="tower"]').setAttribute('aria-pressed','true');
  }
  document.addEventListener('click',e=>{
    const project=e.target.closest('[data-project]');
    if(project){location.hash=project.dataset.project==='tower'?'tower/12':project.dataset.project;return}
    const r=e.target.closest('[data-scene-region]');
    if(r&&active){activate(active.regions.find(v=>v.id===r.dataset.sceneRegion));return}
    const index=e.target.closest('[data-scene-index]');
    if(index&&active){activate(active.regions[Number(index.dataset.sceneIndex)]);return}
    const action=e.target.closest('[data-scene-action]');
    if(action){location.hash=action.dataset.sceneAction==='tower'?'tower/12':action.dataset.sceneAction;return}
    const shop=e.target.closest('[data-shop]');
    if(shop){
      const s=shops[Number(shop.dataset.shop)];
      showDialog(s.title,'<p class="scene-copy">'+escape(s.description)+'</p><p class="scene-area">'+escape(s.area)+'</p><p class="inspector-note">Illustrative commercial listing</p>','shop');
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.target.dataset.sceneRegion&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.click()}
  });
  document.querySelector('#custom-views').onclick=async()=>{
    try{
      const all=await YetbuiltStore.all();
      showDialog('My Yetbuilt views',all.length?'<div class="project-list">'+all.map(p=>'<a href="#custom/'+encodeURIComponent(p.id)+'" data-custom-link><img src="'+p.image+'" alt=""><span>'+escape(p.title)+'</span></a>').join('')+'</div>':'<p class="scene-copy">Your saved Studio projects appear here.</p><a class="edit-link" href="editor.html">Create a view in Studio</a>','custom');
      document.querySelectorAll('[data-custom-link]').forEach(a=>a.onclick=()=>modal.close());
    }catch{showDialog('My Yetbuilt views','<p>Browser storage is unavailable. Studio can still export projects.</p>','custom')}
  };
  window.addEventListener('hashchange',sync);
  sync();
  const boot=document.querySelector('#boot');
  const hero=new Image();hero.src='assets/tower.webp';
  Promise.allSettled([document.fonts.ready,hero.decode()]).then(()=>setTimeout(()=>{boot.classList.add('ready');setTimeout(()=>boot.remove(),650)},700));
})();
