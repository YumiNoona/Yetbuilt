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
// Pixel anchors on canopy-day.png. The left balconies and projecting right balconies
// have different slab directions; joining them across the glazed shaft crossed floors.
// Each facade is a separate closed subpath with shared boundaries between levels.
const canopyFloorContours={
  right:{
    16:[[875,105],[925,50],[975,80],[1035,145]],
    15:[[875,158],[925,126],[975,145],[1050,185]],
    14:[[875,210],[925,181],[975,202],[1060,240]],
    13:[[875,259],[925,233],[975,251],[1070,273]],
    12:[[875,309],[925,284],[975,302],[1075,328]],
    11:[[875,359],[925,337],[975,340],[1075,359]],
    10:[[875,405],[925,386],[975,388],[1075,401]],
     9:[[875,451],[925,433],[975,435],[1075,443]],
     8:[[875,494],[925,479],[975,482],[1075,482]],
     7:[[875,539],[925,524],[975,528],[1075,520]],
     6:[[875,582],[925,579],[975,566],[1075,559]],
     5:[[875,624],[925,625],[975,612],[1075,595]],
     4:[[875,678],[925,673],[975,661],[1075,631]],
     3:[[875,705],[925,710],[975,700],[1075,675]],
     2:[[875,740],[925,748],[975,740],[1075,710]],
     1:[[875,775],[925,785],[975,780],[1075,745]],
     0:[[875,810],[925,820],[975,815],[1075,785]]
  },
  left:{
    12:[[625,311],[675,310],[775,261],[815,245]],
    11:[[625,341],[675,350],[775,307],[815,290]],
    10:[[625,379],[675,389],[775,352],[815,335]],
     9:[[625,424],[675,428],[775,395],[815,380]],
     8:[[625,450],[675,466],[775,439],[815,425]],
     7:[[625,486],[675,503],[775,475],[815,464]],
     6:[[625,520],[675,540],[775,521],[815,510]],
     5:[[625,554],[675,575],[775,561],[815,554]],
     4:[[625,587],[675,610],[775,600],[815,596]],
     3:[[625,619],[675,643],[775,637],[815,634]],
     2:[[625,650],[675,674],[775,674],[815,674]],
     1:[[625,679],[675,704],[775,711],[815,714]],
     0:[[625,746],[675,745],[775,743],[815,745]]
  }
};
function canopyCurve(points){
  let path='';
  for(let i=0;i<points.length-1;i++){
    const before=points[Math.max(0,i-1)],from=points[i],to=points[i+1],after=points[Math.min(points.length-1,i+2)];
    const c1=[from[0]+(to[0]-before[0])*.12,from[1]+(to[1]-before[1])*.12];
    const c2=[to[0]-(after[0]-from[0])*.12,to[1]-(after[1]-from[1])*.12];
    path+=` C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${to[0]} ${to[1]}`;
  }
  return path;
}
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
    const facadeBand=(upper,lower)=>{
      const right=Math.max(upper.at(-1)[0],lower.at(-1)[0]);
      const left=Math.min(upper[0][0],lower[0][0]);
      return `M ${upper[0][0]} ${upper[0][1]}`+canopyCurve(upper)+
        ` Q ${right+6} ${(upper.at(-1)[1]+lower.at(-1)[1])/2} ${lower.at(-1)[0]} ${lower.at(-1)[1]}`+
        canopyCurve(lower.slice().reverse())+
        ` Q ${left-5} ${(upper[0][1]+lower[0][1])/2} ${upper[0][0]} ${upper[0][1]} Z`;
    };
    const right=facadeBand(canopyFloorContours.right[floor],canopyFloorContours.right[floor-1]);
    const left=floor<=12?facadeBand(canopyFloorContours.left[floor],canopyFloorContours.left[floor-1]):'';
    return left?left+' '+right:right;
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
