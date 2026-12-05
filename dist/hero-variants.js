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
  const l1=heroEdge(v.left,top),l2=heroEdge(v.left,bottom);
  const leftWingOnly=state.variant==='serenity'&&[13,4,3].includes(floor);
  const r1=leftWingOnly?769:heroEdge(v.right,top);
  const r2=leftWingOnly?769:heroEdge(v.right,bottom);
  const y1=top,y2=bottom,radius=Math.min(10,(y2-y1)*.22);
  if(state.variant==='canopy'){
    // The front balcony turns around the glazed corner before reaching the right facade.
    const s1=r1-l1,s2=r2-l2;
    const a1=l1+s1*.44,b1=l1+s1*.83,a2=l2+s2*.44,b2=l2+s2*.83;
    return `M ${l1+radius} ${y1+2}
      Q ${l1} ${y1+2} ${l1} ${y1+radius}
      L ${l2} ${y2-radius} Q ${l2} ${y2-2} ${l2+radius} ${y2-2}
      C ${l2+s2*.16} ${y2-2} ${l2+s2*.32} ${y2} ${a2} ${y2+2}
      C ${a2+s2*.14} ${y2+5} ${b2-s2*.10} ${y2+8} ${b2} ${y2+8}
      Q ${r2-s2*.04} ${y2+11} ${r2} ${y2+5}
      L ${r1} ${y1+13}
      Q ${r1-s1*.04} ${y1+11} ${b1} ${y1+8}
      C ${b1-s1*.10} ${y1+8} ${a1+s1*.14} ${y1+5} ${a1} ${y1+2}
      C ${l1+s1*.32} ${y1} ${l1+s1*.16} ${y1+2} ${l1+radius} ${y1+2} Z`;
  }
  const curve=state.variant==='serenity'?4:2;
  return `M ${l1+radius} ${y1+2} Q ${l1} ${y1+2} ${l1} ${y1+radius}
    L ${l2} ${y2-radius} Q ${l2} ${y2-2} ${l2+radius} ${y2-2}
    Q ${(l2+r2)/2} ${y2-2+curve} ${r2-radius} ${y2-2} Q ${r2} ${y2-2} ${r2} ${y2-radius}
    L ${r1} ${y1+radius} Q ${r1} ${y1+2} ${r1-radius} ${y1+2}
    Q ${(l1+r1)/2} ${y1+2+curve} ${l1+radius} ${y1+2} Z`;
}
