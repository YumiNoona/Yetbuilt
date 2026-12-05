(() => {
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.querySelector('#visual-card');
  const visual=document.querySelector('#visual');
  let busy=false;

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
    const view=visual.querySelector('.tower-map').viewBox.baseVal;
    const endZoom=2.55,endX=view.x+view.width/2-cx*endZoom,endY=view.y+view.height/2-cy*endZoom;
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

  window.YetbuiltCamera={toFloor,toResidence};
})();
