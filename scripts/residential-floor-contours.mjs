import {band} from './floor-band.mjs';

// Daylight render coordinates. Edges are ordered roof to street, while the
// exported path arrays are indexed from floor 01 upwards.
function floors(edges, sides) {
  return edges.slice(1).map((lower,i)=>band(edges[i],lower,sides)).reverse();
}

// Canopy's two roof volumes step back at the glazed seam. Below the crowns,
// each slab runs from the west balconies around the projecting southeast nose.
// Each row follows the west tip, narrow west balcony, inset bay, west seam,
// front start, rounded corner, front return and far tip on the replacement render.
const canopyRows = [
  [266,231,211,120,102,43,89,190], [317,291,278,209,183,134,176,245],
  [355,331,319,258,238,187,227,294], [393,370,361,302,288,242,275,337],
  [430,409,399,349,335,294,325,380], [466,447,440,395,386,346,375,421],
  [500,486,478,438,430,395,419,461], [535,521,515,480,474,442,466,500],
  [568,554,554,522,517,490,510,539], [601,590,592,566,559,537,554,577],
  [633,624,625,606,601,583,598,613], [665,658,659,646,643,628,641,651],
  [700,692,694,685,682,674,682,684], [733,728,729,724,724,718,723,726],
  [748,746,746,740,740,736,740,746]
];
function canopyEdge([tip,westTurn,bay,seam,start,nose,turn,end]){
  const lip=Math.min(5,Math.round((tip-westTurn)*.35));
  const entry=Math.min(6,Math.round((start-nose)*.2));
  const exit=Math.min(5,Math.round((turn-nose)*.22));
  const west=[[615,tip],[615,tip-lip*.6,621,tip-lip],[654,westTurn+1],[659,westTurn,662,westTurn+1],
    [669,westTurn-1],[683,bay],[806,seam+1],[812,seam,816,seam+1]];
  const east=[[846,start+Math.min(4,entry)],[856,start],[932,nose+entry],[942,nose,948,nose],
    [955,nose,962,nose+exit],[998,turn],[1038,Math.round(turn+(end-turn)*.52)],
    [1074,end-Math.min(4,Math.round((end-turn)*.16))],[1079,end-1,1079,end]];
  return {west:[...west,east[0]],east,full:[...west,...east]};
}
const canopyEdges=canopyRows.map(canopyEdge);
const canopy=[
  band(canopyEdges.at(-1).full,[[619,807],[814,809],[949,810],[1076,806]]),
  ...floors(canopyEdges.slice(1).map(edge=>edge.full),{leftInset:6,rightInset:6}),
  band(canopyEdges[0].west,canopyEdges[1].west,{leftInset:5}),
  band(canopyEdges[0].east,canopyEdges[1].east,{rightInset:5})
];

// Aurora's glass front is nearly square to the camera. The projecting tips
// narrow at the upper terraces and at the base of the retail podium.
const auroraRows=[
  [858,171,947],[790,200,948],[735,251,948],[735,279,948],
  [714,306,949],[714,331,960],[714,357,960],[714,383,960],
  [714,408,960],[714,434,960],[714,459,960],[714,484,960],
  [714,510,960],[714,535,960],[714,559,960],[710,585,965],
  [712,610,963],[714,637,963],[714,663,963],[715,691,962],[715,722,962]
];
function auroraEdge([left,y,right]){
  return [[left,y+2],[left+2,y,left+7,y],[Math.round((left+right)/2),y+1],
    [right-6,y],[right-2,y,right,y+1]];
}
const auroraEdges=auroraRows.map(auroraEdge);
// At the crown the stone screen, framed balconies and glass wing start at
// different heights. The small western terrace first appears on level 19.
const auroraCrown=[[758,165],[791,165],[855,165],[861,165,862,171],
  [940,171],[946,171,948,173]];
const auroraCrownBase=[[758,200],[790,200],[889,200],[895,200,896,203],
  [945,203],[948,203]];
const auroraUpperTerrace=[[731,219],[738,219,740,221],[758,221],[758,200],...auroraCrownBase.slice(1)];
const aurora=auroraEdges.slice(1).map((lower,i)=>{
  if(i===0)return band(auroraCrown,auroraCrownBase);
  if(i===1)return band(auroraUpperTerrace,lower,{leftInset:4,rightInset:4});
  // On a setback, the level above ends at the inset wall. The wider
  // terrace belongs to the floor below, outside that upper silhouette.
  const [left,,right]=auroraRows[i];
  const bottomY=auroraRows[i+1][1];
  const bottom=auroraRows[i+1][0]<left-10 ? auroraEdge([left,bottomY,right]) : lower;
  return band(auroraEdges[i],bottom,{leftInset:5,rightInset:4});
}).reverse();

// Serenity's ribbon balconies terminate at different heights on either side
// of the recessed central glazing. The villa and duplex have deeper terraces.
function ribbon(leftY,coreY,rightY){
  return [[613,leftY+10],[613,leftY,632,leftY],[724,leftY],
    [738,leftY,742,coreY],[850,coreY],[858,coreY,864,rightY],
    [1034,rightY],[1051,rightY,1055,rightY+10]];
}
const roof=[[615,91],[615,67,636,67],[1032,67],[1055,67,1055,93]];
const villaBase=[[616,134],[616,118,635,118],[769,118],[769,163,784,171],
  [1036,171],[1055,171,1055,190]];
const duplexTop=[[614,492],[614,482,633,482],[1034,482],[1054,482,1055,494]];
const duplexBase=[[615,580],[615,570,635,570],[769,570],[777,570,790,566],[1035,566],[1054,566,1055,579]];
const upperSerenity=[roof,villaBase,ribbon(200,215,207),ribbon(235,245,239),
  ribbon(265,275,269),ribbon(321,337,328),ribbon(353,365,359),
  ribbon(386,396,389),ribbon(419,427,442),duplexTop];
const serenity=[
  ...floors([duplexBase,ribbon(594,601,597),ribbon(624,631,626),ribbon(655,661,657),
    [[612,678],[850,678],[1056,677]]],{leftInset:4,rightInset:4}),
  // The duplex occupies the full east bay and two tiers of garden glazing.
  band(duplexTop,duplexBase),
  ...floors(upperSerenity,{leftInset:4,rightInset:4})
];

export const residentialFloorPaths={canopy,aurora,serenity};
