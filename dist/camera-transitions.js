(() => {
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.querySelector('#visual-card');
  const visual=document.querySelector('#visual');
  const isTowerRoute=()=>{const view=location.hash.slice(1).split('/')[0];return !view||view==='tower'};
  let busy=false;
  let arrival=null;
  let arrivalTimer=null;

  function finishArrival(pan=true){
    if(!arrival)return;
    const svg=visual.querySelector('.tower-map');
    const startX=svg?.viewBox.baseVal.x;
    const width=svg?.viewBox.baseVal.width;
    clearTimeout(arrivalTimer);
    arrivalTimer=null;
    arrival.querySelector('video')?.pause();
    arrival.remove();
    arrival=null;
    stage.classList.remove('arrival-active');
    if(pan&&svg&&state.view==='tower'&&!reducedMotion.matches){
      const centre=matchMedia('(max-aspect-ratio: 6/5)').matches?.48:.34;
      const targetX=772-centre*width;
      animate(850,t=>svg.setAttribute('viewBox',[startX+(targetX-startX)*t,0,width,1024].join(' ')));
    }else if(state.view==='tower')frameTower();
  }

  function startArrival(){
    if(!arrival||!stage.isConnected)return;
    if(!isTowerRoute()||stage.dataset.view!=='tower'||reducedMotion.matches){finishArrival();return}
    const video=arrival.querySelector('video');
    video.addEventListener('timeupdate',()=>{
      if(video.duration&&video.currentTime>video.duration-.55)arrival?.classList.add('is-ending');
    });
    video.addEventListener('ended',()=>finishArrival(),{once:true});
    video.addEventListener('error',()=>finishArrival(),{once:true});
    video.play().catch(()=>finishArrival());
    arrivalTimer=setTimeout(()=>finishArrival(),12000);
  }

  if(isTowerRoute()&&state.view==='tower'&&!reducedMotion.matches){
    const night=state.light==='night';
    const arrivalImage=night?'assets/aerial-arrival-night.webp':'assets/aerial-arrival.webp';
    const arrivalVideo=night?'assets/arrival-night.mp4':'assets/arrival-morning.mp4';
    arrival=document.createElement('div');
    arrival.className='arrival-overlay';
    arrival.setAttribute('aria-label','Arriving at Canopy Residences');
    arrival.innerHTML='<video class="arrival-video" muted playsinline preload="auto" poster="'+arrivalImage+'" aria-hidden="true"><source src="'+arrivalVideo+'" type="video/mp4"></video><button class="arrival-skip glass" type="button">Skip intro</button>';
    stage.append(arrival);
    stage.classList.add('arrival-active');
    frameTower();
    arrival.querySelector('.arrival-skip').addEventListener('click',()=>finishArrival());
    const boot=document.querySelector('#boot');
    if(boot&&!boot.classList.contains('ready')){
      const observer=new MutationObserver(()=>{
        if(!boot.classList.contains('ready'))return;
        observer.disconnect();
        setTimeout(startArrival,680);
      });
      observer.observe(boot,{attributes:true,attributeFilter:['class']});
    }else startArrival();
  }

  function animate(duration,step){
    return new Promise(resolve=>{
      const start=performance.now();
      function tick(now){
        const t=Math.min(1,(now-start)/duration);
        const eased=1-Math.pow(1-t,3);
        step(eased);
        if(t<1)requestAnimationFrame(tick);else resolve();
      }
      requestAnimationFrame(tick);
    });
  }

  async function toFloor(floor){
    finishArrival(false);
    if(busy)return;
    if(state.view!=='tower'||reducedMotion.matches){route('plan',floor);return}
    const world=visual.querySelector('#tower-world');
    const hit=visual.querySelector('.tower-hit[data-floor="'+floor+'"]');
    if(!world||!hit){route('plan',floor);return}
    busy=true;
    setFloor(floor);
    const box=hit.getBBox();
    const cx=box.x+box.width/2,cy=box.y+box.height/2;
    const current=world.transform.baseVal.consolidate()?.matrix;
    const startZoom=current?.a||1;
    const startX=current?.e||0,startY=current?.f||0;
    const endZoom=2.55,endX=772-cx*endZoom,endY=512-cy*endZoom;
    stage.classList.add('camera-travel');
    await animate(880,t=>{
      const zoom=startZoom+(endZoom-startZoom)*t;
      const x=startX+(endX-startX)*t,y=startY+(endY-startY)*t;
      world.setAttribute('transform','translate('+x+' '+y+') scale('+zoom+')');
    });
    if(state.view!=='tower'){stage.classList.remove('camera-travel');busy=false;return}
    stage.classList.add('camera-arrive-plan');
    route('plan',floor);
    stage.classList.remove('camera-travel');
    setTimeout(()=>stage.classList.remove('camera-arrive-plan'),650);
    busy=false;
  }

  async function toResidence(unit){
    if(busy)return;
    if(state.view!=='plan'||reducedMotion.matches){route('unit',state.floor,unit);return}
    const plan=visual.querySelector('.plan-stage svg');
    const target=plan?.querySelector('[data-unit="'+unit+'"]');
    if(!plan||!target){route('unit',state.floor,unit);return}
    busy=true;
    const box=target.getBBox(),view=plan.viewBox.baseVal;
    const x=(box.x+box.width/2-view.x)/view.width*100;
    const y=(box.y+box.height/2-view.y)/view.height*100;
    plan.style.transformOrigin=x+'% '+y+'%';
    stage.classList.add('camera-travel');
    const motion=plan.animate([{transform:'scale(1)',opacity:1},{transform:'scale(2.05)',opacity:.95}],{duration:720,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
    const bhk=unitData[unit]?.bhk;
    const next=new Image();
    next.src=bhk?galleryFor(bhk)[0].src:'';
    await Promise.allSettled([motion.finished,Promise.race([next.decode(),new Promise(resolve=>setTimeout(resolve,1100))])]);
    if(state.view!=='plan'){stage.classList.remove('camera-travel');busy=false;return}
    stage.classList.add('camera-arrive-unit');
    route('unit',state.floor,unit);
    stage.classList.remove('camera-travel');
    setTimeout(()=>stage.classList.remove('camera-arrive-unit'),680);
    busy=false;
  }

  window.YetbuiltCamera={toFloor,toResidence,skipArrival:finishArrival};
  window.addEventListener('hashchange',()=>{if(!isTowerRoute())finishArrival(false)});
})();
