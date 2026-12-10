(() => {
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.querySelector('#visual-card');
  const visual=document.querySelector('#visual');
  let trip=null,arrivalTimer;

  function alive(journey){
    return trip===journey&&journey.element.isConnected&&journey.hash===location.hash;
  }

  function begin(element){
    trip={element,hash:location.hash,cancel:null};
    stage.classList.add('camera-travel');
    return trip;
  }

  function end(journey){
    const completed=alive(journey);
    if(trip===journey){
      stage.classList.remove('camera-travel');
      trip=null;
    }
    return completed;
  }

  function arrive(view,floor,unit){
    const className=view==='plan'?'camera-arrive-plan':'camera-arrive-unit';
    clearTimeout(arrivalTimer);
    stage.classList.remove('camera-arrive-plan','camera-arrive-unit');
    stage.classList.add(className);
    route(view,floor,unit);
    arrivalTimer=setTimeout(()=>stage.classList.remove(className),460);
  }

  // Browser history or another route can interrupt an in-flight camera move.
  window.addEventListener('hashchange',()=>{
    if(!trip)return;
    trip.cancel?.();
    end(trip);
  });

  function animate(journey,duration,step){
    return new Promise(resolve=>{
      const start=performance.now();
      let frame;
      journey.cancel=()=>{
        cancelAnimationFrame(frame);
        resolve();
      };
      function tick(now){
        if(!alive(journey)){resolve();return}
        const t=Math.min(1,(now-start)/duration);
        step(1-Math.pow(1-t,3));
        if(t<1)frame=requestAnimationFrame(tick);
        else resolve();
      }
      frame=requestAnimationFrame(tick);
    });
  }

  async function toFloor(floor){
    if(trip)return;
    if(state.view!=='tower'||reducedMotion.matches){route('plan',floor);return}
    const map=visual.querySelector('.tower-map');
    const world=map?.querySelector('#tower-world');
    const hit=map?.querySelector('.tower-hit[data-floor="'+floor+'"]');
    if(!world||!hit){route('plan',floor);return}
    setFloor(floor);
    const journey=begin(world);
    const box=hit.getBBox();
    const cx=box.x+box.width/2,cy=box.y+box.height/2;
    const current=world.transform.baseVal.consolidate()?.matrix;
    const startZoom=current?.a||1;
    const startX=current?.e||0,startY=current?.f||0;
    const view=map.viewBox.baseVal;
    const endZoom=2.35,endX=view.x+view.width/2-cx*endZoom,endY=view.y+view.height/2-cy*endZoom;
    await animate(journey,520,t=>{
      const zoom=startZoom+(endZoom-startZoom)*t;
      const x=startX+(endX-startX)*t,y=startY+(endY-startY)*t;
      world.setAttribute('transform','translate('+x+' '+y+') scale('+zoom+')');
    });
    if(end(journey))arrive('plan',floor);
  }

  async function toResidence(unit){
    if(trip)return;
    const floor=state.floor;
    if(state.view!=='plan'||reducedMotion.matches){route('unit',floor,unit);return}
    const plan=visual.querySelector('.plan-stage svg');
    const target=plan?.querySelector('[data-unit="'+unit+'"]');
    if(!target){route('unit',floor,unit);return}
    const journey=begin(plan);
    const box=target.getBBox(),view=plan.viewBox.baseVal;
    const x=(box.x+box.width/2-view.x)/view.width*100;
    const y=(box.y+box.height/2-view.y)/view.height*100;
    plan.style.transformOrigin=x+'% '+y+'%';
    const motion=plan.animate([{transform:'scale(1)'},{transform:'scale(1.65)'}],{
      duration:425,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'
    });
    journey.cancel=()=>motion.cancel();
    const next=new Image();
    next.src=unitData[unit]?unitPhoto(unitData[unit]):'';
    await Promise.allSettled([motion.finished,Promise.race([next.decode(),new Promise(resolve=>setTimeout(resolve,550))])]);
    if(end(journey))arrive('unit',floor,unit);
  }

  window.YetbuiltCamera={toFloor,toResidence};
})();
