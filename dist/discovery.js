'use strict';
(() => {
  const safe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const trigger=document.createElement('button');
  trigger.className='home-entry glass';
  trigger.setAttribute('aria-label','Home');
  trigger.title='Home · Residential overview';
  trigger.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-5.5v-6h-4v6H4.5a1 1 0 0 1-1-1z"/><path d="M8.5 10.5h1.5"/></svg>';
  document.querySelector('.stage-header').prepend(trigger);
  let savedOnly=false;
  function results(){
    const query=document.querySelector('#space-search').value.trim().toLowerCase();
    const saved=YetbuiltSpaces.saved();
    const matches=YetbuiltSpaces.list().filter(v=>(!savedOnly||saved.some(s=>s.key===v.key&&s.index===v.index))&&[v.title,v.angle,v.label].join(' ').toLowerCase().includes(query));
    document.querySelector('#discovery-results').innerHTML=matches.length?matches.map(v=>'<button class="discovery-result" data-discover="'+v.key+'" data-index="'+v.index+'"><img src="'+assetPath(v.file+'.webp')+'" loading="lazy" alt=""><span><strong>'+safe(v.angle)+'</strong><small>'+safe(v.title)+'</small></span></button>').join(''):'<p class="discovery-empty">'+(savedOnly?'Save a view from its space viewer to find it here.':'No spaces match this search.')+'</p>';
    document.querySelector('#discovery-count').textContent=matches.length+(matches.length===1?' view':' views');
  }
  function open(){
    YetbuiltSpaces.cancelPending();savedOnly=false;
    showDialog('Find a space','<div class="discovery-search"><input id="space-search" type="search" placeholder="Search rooms, gardens, workspace…" aria-label="Search spaces" autocomplete="off"><button id="saved-filter" aria-pressed="false">Saved views</button></div><p id="discovery-count"></p><div id="discovery-results"></div>','discovery');
    document.querySelector('#space-search').oninput=results;
    document.querySelector('#saved-filter').onclick=e=>{savedOnly=!savedOnly;e.currentTarget.setAttribute('aria-pressed',String(savedOnly));results()};
    results();document.querySelector('#space-search').focus();
  }
  trigger.onclick=()=>document.querySelector('[data-project="tower"]').click();
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open()}
    if(e.key==='/'&&!e.target.closest('input,textarea,select')&&!modal.open){e.preventDefault();open()}
  });
  document.addEventListener('click',e=>{
    const result=e.target.closest('[data-discover]');
    if(result)YetbuiltSpaces.open(result.dataset.discover,{angle:Number(result.dataset.index)});
  });
  const warmed=new Set();
  document.addEventListener('pointerover',e=>{
    const card=e.target.closest('[data-space]');if(!card)return;
    const item=YetbuiltSpaces.list().find(v=>v.key===card.dataset.space);
    if(!item||warmed.has(item.file))return;
    warmed.add(item.file);const image=new Image();image.src=assetPath(item.file+'.webp');
  },{passive:true});
})();
