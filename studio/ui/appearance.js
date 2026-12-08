'use strict';
window.YetbuiltAppearance={
  defaults:[
    {label:'Available',color:'#40c995'},
    {label:'Reserved',color:'#f1bc57'},
    {label:'Booked',color:'#b293f5'},
    {label:'Sold',color:'#f27785'},
    {label:'On hold',color:'#69b9f3'}
  ],
  validColor(value){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)},
  presets(project){
    const custom=Array.isArray(project.availabilityPresets)?project.availabilityPresets:[];
    return [...this.defaults,...custom.filter(p=>p&&typeof p.label==='string'&&this.validColor(p.color)).slice(0,12)];
  },
  resolve(region,project){
    const preset=this.presets(project).find(p=>p.label===region.status);
    const appearance=region.appearance||{};
    const custom=this.validColor(appearance.color);
    return {color:custom?appearance.color:preset?.color||'#a6b8f5',
      opacity:Number.isFinite(appearance.opacity)?Math.max(0,Math.min(.8,appearance.opacity)):.22,
      visible:!!preset||custom||Number.isFinite(appearance.opacity)};
  },
  style(region,project){
    const result=this.resolve(region,project);
    return '--highlight:'+result.color+';--highlight-opacity:'+result.opacity;
  }
};
