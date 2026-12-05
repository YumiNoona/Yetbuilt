'use strict';

// Floor maps use pixel coordinates on the paired widescreen source renders.
const heroVariants = {
  canopy: {
    name:'Canopy Residences', width:1672, height:941, floors:16,
    top:165, bottom:775,
    left:[[165,780],[240,635],[300,620],[775,620]],
    right:[[165,1015],[240,1080],[775,1080]]
  },
  aurora: {
    name:'Aurora Tower', width:1672, height:941, floors:20,
    top:205, bottom:720,
    left:[[205,755],[320,716],[720,714]],
    right:[[205,951],[320,965],[720,965]]
  },
  serenity: {
    name:'Serenity', width:1672, height:941, floors:14,
    top:117, bottom:677,
    left:[[117,614],[677,614]],
    right:[[117,1056],[677,1056]]
  }
};
const heroOrder=['canopy','aurora','serenity'];
const currentHero=()=>heroVariants[state.variant]||heroVariants.canopy;
const heroImage=(variant,light)=>'assets/heroes/'+variant+'-'+light+'.webp?v=2';
function heroEdge(points,y){
  for(let i=1;i<points.length;i++){
    if(y<=points[i][0]){
      const a=points[i-1],b=points[i],t=(y-a[0])/(b[0]-a[0]);
      return a[1]+(b[1]-a[1])*t;
    }
  }
  return points[points.length-1][1];
}
function heroBand(floor){
  const v=currentHero(),step=(v.bottom-v.top)/v.floors;
  const top=v.bottom-floor*step,bottom=top+step;
  const l1=heroEdge(v.left,top),l2=heroEdge(v.left,bottom);
  const r1=heroEdge(v.right,top),r2=heroEdge(v.right,bottom);
  const y1=top,y2=bottom,radius=Math.min(10,(y2-y1)*.22);
  return `M ${l1+radius} ${y1+2} Q ${l1} ${y1+2} ${l1} ${y1+radius}
    L ${l2} ${y2-radius} Q ${l2} ${y2-2} ${l2+radius} ${y2-2}
    L ${r2-radius} ${y2-2} Q ${r2} ${y2-2} ${r2} ${y2-radius}
    L ${r1} ${y1+radius} Q ${r1} ${y1+2} ${r1-radius} ${y1+2} Z`;
}
