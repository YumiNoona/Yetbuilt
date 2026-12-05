'use strict';

// Coordinates are measured on the six paired source renders in source/heroes.
// Each pair uses the same camera position, so a single floor map serves both views.
const heroVariants = {
  canopy: {
    name:'Canopy Residences', width:948, height:1659, x:238, floors:16,
    top:332, bottom:1408,
    left:[[332,475],[400,390],[500,285],[590,180],[1408,180]],
    right:[[332,700],[400,730],[500,770],[590,778],[1408,778]]
  },
  aurora: {
    name:'Aurora Tower', width:960, height:1637, x:226, floors:20,
    top:315, bottom:1342,
    left:[[315,348],[600,277],[1342,286]],
    right:[[315,665],[600,684],[1342,690]]
  },
  serenity: {
    name:'Serenity', width:1080, height:1456, x:142, floors:14,
    top:294, bottom:1047,
    left:[[294,224],[1047,226]],
    right:[[294,837],[1047,844]]
  }
};
const heroOrder=['canopy','aurora','serenity'];
const currentHero=()=>heroVariants[state.variant]||heroVariants.canopy;
const heroImage=(variant,light)=>'assets/heroes/'+variant+'-'+light+'.webp';
const heroWidth=v=>v.width*1080/v.height;
const heroX=(v,x)=>v.x+x*1080/v.height;
const heroY=(v,y)=>y*1080/v.height;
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
  const l1=heroX(v,heroEdge(v.left,top)),l2=heroX(v,heroEdge(v.left,bottom));
  const r1=heroX(v,heroEdge(v.right,top)),r2=heroX(v,heroEdge(v.right,bottom));
  const y1=heroY(v,top),y2=heroY(v,bottom),radius=Math.min(10,(y2-y1)*.22);
  return `M ${l1+radius} ${y1+2} Q ${l1} ${y1+2} ${l1} ${y1+radius}
    L ${l2} ${y2-radius} Q ${l2} ${y2-2} ${l2+radius} ${y2-2}
    L ${r2-radius} ${y2-2} Q ${r2} ${y2-2} ${r2} ${y2-radius}
    L ${r1} ${y1+radius} Q ${r1} ${y1+2} ${r1-radius} ${y1+2} Z`;
}
