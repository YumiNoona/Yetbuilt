'use strict';
(() => {
  const header=document.querySelector('.stage-header');
  let hideTimer;
  function reveal(){
    header.classList.add('nav-visible');
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>{if(!header.matches(':hover,:focus-within'))header.classList.remove('nav-visible')},2100);
  }
  document.addEventListener('pointermove',e=>{if(e.clientY<90||e.pointerType==='touch')reveal();else if(!header.matches(':hover,:focus-within'))header.classList.remove('nav-visible')});
  document.addEventListener('focusin',e=>{if(header.contains(e.target))reveal()});
  document.addEventListener('keydown',e=>{if(e.key==='Tab')reveal()});
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')reveal()});
  reveal();
  const visual=document.querySelector('#visual');
  let applyBalconyCamera=null;
  function simulator(){
    if(state.view!=='unit'||!state.photo.startsWith('balcony')){document.querySelector('.balcony-camera')?.remove();applyBalconyCamera=null;return}
    if(document.querySelector('.balcony-camera')){applyBalconyCamera?.();return}
    const panel=document.createElement('div');
    panel.className='balcony-camera glass';
    panel.innerHTML='<div><strong>Balcony camera</strong><button id="camera-reset">Reset</button></div><div class="balcony-moods"><button data-photo="balcony">Daylight</button><button data-photo="balconySunset">Sunset</button></div><label>Look left / right<input id="camera-pan" type="range" min="-18" max="18" value="0"></label><label>Look up / down<input id="camera-tilt" type="range" min="-10" max="10" value="0"></label><label>Field of view<input id="camera-zoom" type="range" min="115" max="160" value="125"></label><small>Image-based camera preview</small>';
    stage.append(panel);
    function update(){
      panel.querySelectorAll('[data-photo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.photo===state.photo)));
      const img=visual.querySelector('.photo');if(!img)return;
      const pan=Number(panel.querySelector('#camera-pan').value),tilt=Number(panel.querySelector('#camera-tilt').value),z=Number(panel.querySelector('#camera-zoom').value)/100;
      img.style.transform='scale('+z+')';
      img.style.transformOrigin=(50+pan)+'% '+(50+tilt)+'%';
    }
    applyBalconyCamera=update;
    panel.addEventListener('input',update);
    panel.querySelector('#camera-reset').onclick=()=>{panel.querySelector('#camera-pan').value=0;panel.querySelector('#camera-tilt').value=0;panel.querySelector('#camera-zoom').value=125;update()};
    update();
  }
  new MutationObserver(simulator).observe(visual,{childList:true});
  simulator();
})();

/* The details panel stays collapsed across view changes until reopened. */
(() => {
  const panel=document.querySelector('.console');
  const details=document.querySelector('#inspector');
  const toggle=document.createElement('button');
  toggle.className='panel-toggle';
  toggle.setAttribute('aria-controls','inspector');
  const closeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16m-4-11 3 3-3 3"/></svg>';
  const openIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16m-6-11-3 3 3 3"/></svg>';
  let collapsed=false;
  try{collapsed=sessionStorage.getItem('yetbuilt.panelCollapsed')==='true'}catch{}
  function update(){
    panel.classList.toggle('is-collapsed',collapsed);
    stage.classList.toggle('panel-collapsed',collapsed);
    details.hidden=collapsed;
    details.inert=collapsed;
    toggle.innerHTML=collapsed?openIcon:closeIcon;
    toggle.setAttribute('aria-label',collapsed?'Show details':'Minimize details');
    toggle.setAttribute('title',collapsed?'Show details':'Minimize details');
    toggle.setAttribute('aria-expanded',String(!collapsed));
    try{sessionStorage.setItem('yetbuilt.panelCollapsed',String(collapsed))}catch{}
  }
  toggle.onclick=()=>{collapsed=!collapsed;update()};
  panel.prepend(toggle);update();
})();
