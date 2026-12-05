'use strict';
(() => {
  const header=document.querySelector('.stage-header');
  const navHandle=document.createElement('button');
  navHandle.className='nav-handle glass';
  navHandle.type='button';
  navHandle.setAttribute('aria-label','Show project navigation');
  navHandle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m7 10 5 5 5-5"/></svg>';
  header.parentElement.append(navHandle);
  let hideTimer;
  function reveal(duration=2100){
    header.classList.add('nav-visible');
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>{if(!header.querySelector(':focus-visible')&&(matchMedia('(hover:none)').matches||!header.matches(':hover')))header.classList.remove('nav-visible')},duration);
  }
  document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(e.clientY<90)reveal();else if(!header.querySelector(':focus-visible')){clearTimeout(hideTimer);header.classList.remove('nav-visible')}});
  document.addEventListener('focusin',e=>{if(header.contains(e.target))reveal()});
  document.addEventListener('keydown',e=>{if(e.key==='Tab')reveal()});
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.clientY<90&&!e.target.closest('.nav-handle'))reveal(4000)});
  navHandle.onclick=()=>reveal(4000);
  reveal();
  const visual=document.querySelector('#visual');
  let applyBalconyCamera=null;
  let simulatorOpen=false;
  let drag=null;
  function syncTrigger(){
    const trigger=document.querySelector('.balcony-trigger');
    if(!trigger)return;
    trigger.setAttribute('aria-pressed',String(simulatorOpen));
    trigger.setAttribute('aria-label',simulatorOpen?'Close balcony simulator':'Open balcony simulator');
    trigger.title=simulatorOpen?'Close balcony simulator':'Open balcony simulator';
  }
  window.YetbuiltBalconyClose=()=>{simulatorOpen=false;document.querySelector('.balcony-camera')?.remove();applyBalconyCamera=null;window.YetbuiltBalconyUpdate=null;syncTrigger()};
  window.YetbuiltBalconyToggle=()=>{
    if(simulatorOpen){window.YetbuiltBalconyClose();return}
    simulatorOpen=true;syncTrigger();
    if(!state.photo.startsWith('balcony'))route('unit',state.floor,state.unit,'balcony');else simulator();
  };
  function simulator(){
    if(state.view!=='unit'||!state.photo.startsWith('balcony')||!simulatorOpen){
      if(state.view!=='unit'||!state.photo.startsWith('balcony'))simulatorOpen=false;
      document.querySelector('.balcony-camera')?.remove();applyBalconyCamera=null;window.YetbuiltBalconyUpdate=null;syncTrigger();return;
    }
    syncTrigger();
    if(document.querySelector('.balcony-camera')){applyBalconyCamera?.();return}
    const panel=document.createElement('div');
    panel.className='balcony-camera glass';
    panel.innerHTML=`<div class="balcony-top"><strong>Balcony view</strong><div class="balcony-actions"><button id="camera-reset" type="button">Reset</button><button id="camera-close" type="button" aria-label="Close balcony simulator" title="Close balcony simulator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div></div><div class="balcony-moods" aria-label="Time of day"><button data-photo="balcony" type="button">Daylight</button><button data-photo="balconySunset" type="button">Golden hour</button></div><div class="balcony-scene-strip" aria-label="Balcony views">${balconyScenes.map((scene,i)=>`<button data-balcony-scene="${i}" type="button" aria-label="Show ${scene.name} balcony"><img src="${assetPath(scene.day)}" alt=""><span>${scene.name}</span></button>`).join('')}</div><label><span>Pan</span><output id="camera-pan-value">Center</output><input id="camera-pan" type="range" min="-28" max="28" value="0" aria-label="Pan balcony view"></label><label><span>Elevation</span><output id="camera-tilt-value">Level</output><input id="camera-tilt" type="range" min="-16" max="16" value="0" aria-label="Tilt balcony view"></label><label><span>Zoom</span><output id="camera-zoom-value">1.25×</output><input id="camera-zoom" type="range" min="115" max="175" value="125" aria-label="Zoom balcony view"></label>`;
    stage.append(panel);
    function update(){
      panel.querySelectorAll('[data-photo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.photo===state.photo)));
      panel.querySelectorAll('[data-balcony-scene]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.balconyScene)===state.balconyScene)));
      const img=visual.querySelector('.photo');if(!img)return;
      const pan=Number(panel.querySelector('#camera-pan').value),tilt=Number(panel.querySelector('#camera-tilt').value),z=Number(panel.querySelector('#camera-zoom').value)/100;
      panel.querySelector('#camera-pan-value').textContent=pan<0?'Left':pan>0?'Right':'Center';
      panel.querySelector('#camera-tilt-value').textContent=tilt<0?'Lower':tilt>0?'Higher':'Level';
      panel.querySelector('#camera-zoom-value').textContent=z.toFixed(2)+'×';
      img.style.transform='scale('+(z*state.zoom)+')';
      img.style.transformOrigin=(50+pan)+'% '+(50+tilt)+'%';
    }
    applyBalconyCamera=update;
    window.YetbuiltBalconyUpdate=update;
    panel.addEventListener('input',update);
    panel.addEventListener('click',e=>{const button=e.target.closest('[data-balcony-scene]');if(!button)return;state.balconyScene=Number(button.dataset.balconyScene);render()});
    panel.querySelector('#camera-reset').onclick=()=>{panel.querySelector('#camera-pan').value=0;panel.querySelector('#camera-tilt').value=0;panel.querySelector('#camera-zoom').value=125;update()};
    panel.querySelector('#camera-close').onclick=()=>window.YetbuiltBalconyClose();
    update();
  }
  visual.addEventListener('pointerdown',e=>{if(state.view!=='unit'||!state.photo.startsWith('balcony')||!e.target.closest('.photo'))return;const panel=document.querySelector('.balcony-camera');if(!panel)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:Number(panel.querySelector('#camera-pan').value),tilt:Number(panel.querySelector('#camera-tilt').value)};visual.setPointerCapture(e.pointerId)});
  visual.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const panel=document.querySelector('.balcony-camera');if(!panel)return;panel.querySelector('#camera-pan').value=Math.max(-28,Math.min(28,drag.pan+(e.clientX-drag.x)*.12));panel.querySelector('#camera-tilt').value=Math.max(-16,Math.min(16,drag.tilt+(drag.y-e.clientY)*.10));panel.querySelector('#camera-pan').dispatchEvent(new Event('input',{bubbles:true}))});
  visual.addEventListener('pointerup',()=>{drag=null});
  visual.addEventListener('pointercancel',()=>{drag=null});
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
  const balconyTrigger=document.createElement('button');
  balconyTrigger.className='balcony-trigger';
  balconyTrigger.type='button';
  balconyTrigger.setAttribute('aria-label','Open balcony simulator');
  balconyTrigger.setAttribute('aria-pressed','false');
  balconyTrigger.title='Open balcony simulator';
  balconyTrigger.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17h18M5 17V9m14 8V9M5 12h14M3 21h18"/><circle cx="16" cy="5" r="2"/></svg>';
  const closeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16m-3-11-3 3 3 3"/></svg>';
  const openIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m3-11 3 3-3 3"/></svg>';
  let collapsed=false;
  try{collapsed=sessionStorage.getItem('yetbuilt.panelCollapsed')==='true'}catch{}
  function update(){
    panel.classList.toggle('is-collapsed',collapsed);
    stage.classList.toggle('panel-collapsed',collapsed);
    details.hidden=collapsed;
    details.inert=collapsed;
    balconyTrigger.hidden=collapsed;
    toggle.innerHTML=collapsed?openIcon:closeIcon;
    toggle.setAttribute('aria-label',collapsed?'Show details':'Minimize details');
    toggle.setAttribute('title',collapsed?'Show details':'Minimize details');
    toggle.setAttribute('aria-expanded',String(!collapsed));
    try{sessionStorage.setItem('yetbuilt.panelCollapsed',String(collapsed))}catch{}
  }
  toggle.onclick=()=>{collapsed=!collapsed;if(collapsed)window.YetbuiltBalconyClose?.();update()};
  balconyTrigger.onclick=()=>window.YetbuiltBalconyToggle?.();
  panel.prepend(balconyTrigger);
  panel.prepend(toggle);update();
})();
