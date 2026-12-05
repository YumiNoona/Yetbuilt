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
  if(state.variant==='serenity'&&floor===14){
    return 'M 792 67 Q 775 69 772 88 L 772 148 Q 772 169 794 171 L 1034 171 Q 1056 170 1057 148 L 1057 91 Q 1056 69 1034 67 Z';
  }
  if(state.variant==='serenity'&&floor===5){
    return 'M 794 484 Q 774 486 773 506 L 773 546 Q 774 568 797 570 L 1032 570 Q 1057 568 1058 545 L 1058 507 Q 1057 485 1034 484 Z';
  }
  if(state.variant==='canopy'){
    // Each edge rises to the projecting balcony corner, then turns along the right facade.
    const edge=level=>{
      const y=v.bottom-level*step,depth=Math.min(1,level/3);
      const left=heroEdge(v.left,y),right=heroEdge(v.right,y),span=right-left;
      return {left,right,span,corner:left+span*.74,
        leftY:y+25*depth,cornerY:y-95*depth,rightY:y-3*depth,depth};
    };
    const a=edge(floor),b=edge(floor-1);
    return `M ${a.left} ${a.leftY}
      C ${a.left+a.span*.18} ${a.leftY-20*a.depth} ${a.corner-a.span*.20} ${a.cornerY+15*a.depth} ${a.corner} ${a.cornerY}
      C ${a.corner+a.span*.10} ${a.cornerY-8*a.depth} ${a.right-a.span*.03} ${a.rightY-18*a.depth} ${a.right} ${a.rightY}
      Q ${Math.max(a.right,b.right)+8} ${(a.rightY+b.rightY)/2} ${b.right} ${b.rightY}
      C ${b.right-b.span*.03} ${b.rightY-18*b.depth} ${b.corner+b.span*.10} ${b.cornerY-8*b.depth} ${b.corner} ${b.cornerY}
      C ${b.corner-b.span*.20} ${b.cornerY+15*b.depth} ${b.left+b.span*.18} ${b.leftY-20*b.depth} ${b.left} ${b.leftY}
      Q ${Math.min(a.left,b.left)-5} ${(a.leftY+b.leftY)/2} ${a.left} ${a.leftY} Z`;
  }
  const l1=heroEdge(v.left,top),l2=heroEdge(v.left,bottom);
  const leftWingOnly=state.variant==='serenity'&&[13,4,3].includes(floor);
  const r1=leftWingOnly?769:heroEdge(v.right,top);
  const r2=leftWingOnly?769:heroEdge(v.right,bottom);
  const y1=top,y2=bottom,radius=Math.min(10,(y2-y1)*.22);
  const curve=state.variant==='serenity'?4:2;
  return `M ${l1+radius} ${y1+2} Q ${l1} ${y1+2} ${l1} ${y1+radius}
    L ${l2} ${y2-radius} Q ${l2} ${y2-2} ${l2+radius} ${y2-2}
    Q ${(l2+r2)/2} ${y2-2+curve} ${r2-radius} ${y2-2} Q ${r2} ${y2-2} ${r2} ${y2-radius}
    L ${r1} ${y1+radius} Q ${r1} ${y1+2} ${r1-radius} ${y1+2}
    Q ${(l1+r1)/2} ${y1+2+curve} ${l1+radius} ${y1+2} Z`;
}
