'use strict';
// Camera animation changes the viewBox only. Hotspot paths stay in the DOM.
window.YetbuiltCamera=class {
  constructor(apply){
    this.apply=apply;this.frame=0;this.target=null;this.lastTime=0;
  }
  stop(){
    cancelAnimationFrame(this.frame);this.frame=0;this.target=null;this.lastTime=0;
  }
  move(state,target){
    this.target=target;
    if(this.frame)return;
    const tick=time=>{
      const dt=this.lastTime?Math.min(40,time-this.lastTime):16;
      this.lastTime=time;
      const amount=1-Math.exp(-dt/45),goal=this.target;
      state.zoom=1/(1/state.zoom+(1/goal.zoom-1/state.zoom)*amount);
      state.center=state.center.map((v,i)=>v+(goal.center[i]-v)*amount);
      const done=Math.abs(Math.log(state.zoom/goal.zoom))<.0001&&
        Math.hypot(...state.center.map((v,i)=>v-goal.center[i]))<.00001;
      if(done){state.zoom=goal.zoom;state.center=[...goal.center]}
      this.apply(state);
      if(done){this.frame=0;this.target=null;this.lastTime=0}
      else this.frame=requestAnimationFrame(tick);
    };
    this.frame=requestAnimationFrame(tick);
  }
};
