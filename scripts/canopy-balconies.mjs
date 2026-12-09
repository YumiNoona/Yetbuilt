import {band} from './floor-band.mjs';

// Measurements in the 1670px Canopy render, relative to the crop at x=599.
// Each row records the lip at the west tip and bend, the inset balcony's
// start and bend, the front balcony's start, apex and return, and the far tip.
const slabs = [
  [290,267,240,159,139,80,131,217],
  [326,303,278,211,183,134,176,260],
  [364,342,320,261,236,187,228,303],
  [401,381,362,304,285,243,275,347],
  [438,418,402,348,333,295,324,388],
  [474,457,442,395,381,346,374,431],
  [509,492,481,439,427,395,420,472],
  [543,528,519,481,472,443,466,512],
  [577,564,556,523,515,491,511,551],
  [611,599,593,565,559,538,554,588],
  [643,633,628,605,600,584,597,623],
  [675,666,662,646,641,629,641,658],
  [705,699,696,685,682,674,682,694],
  [736,731,730,724,721,718,725,731],
];

const round = value => Math.round(value * 10) / 10;
const point = (x,y) => [round(599+x),round(y)];

// The lines are interrupted where a vertical pier passes in front of the slab.
// The right-hand spans are on the same receding face, projected from the bend.
function slabSpans(row) {
  const [tip,west,inset,bend,front,apex,turn,end] = row;
  const westSlope = (tip-west)/35, insetSlope = (inset-bend)/110;
  const frontSlope = (front-apex)/89, returnSlope = (turn-apex)/50;
  const far = x => turn + (end-turn)*(x-400)/80;
  const line = (x1,y1,x2,y2) => [point(x1,y1),point(x2,y2)];
  const curve = (cx,cy,x,y) => [...point(cx,cy),...point(x,y)];
  return [
    [point(18,tip+2),curve(16,tip,21,tip-2*westSlope),point(49,west+2*westSlope),
      curve(54,west-2*westSlope,60,west+westSlope)],
    line(70,west+5*westSlope,83,west-7*westSlope),
    [point(95,inset),point(196,bend+3*insetSlope),curve(204,bend-2*insetSlope,213,bend+3*insetSlope)],
    line(225,bend+6*insetSlope,246,bend-13*insetSlope),
    [point(259,front),point(332,apex+6*frontSlope),curve(342,apex,350,apex),
      curve(358,apex,365,apex+6*returnSlope),point(400,turn)],
    ...[[404,414],[431,438],[445,478]].map(([a,b])=>line(a,far(a),b,far(b)))
  ];
}

const podium = [point(7,749),point(298,736),[...point(348,734),...point(389,737)],point(483,746)];
const lobby = [point(7,761),point(299,750),[...point(350,748),...point(389,751)],point(483,759)];
const perFloor = [[lobby],[podium],...slabs.map(slabSpans).reverse()];

const roofSpans = slabSpans([266,232,206,121,98,43,90,190]);
const roofTop = roofSpans.flat();
const ground = [point(8,807),point(298,809),point(483,807)];
// Put the slab lip inside its own pointer target, including the golden-hour offset.
const lowerEdges = perFloor.slice(1).map(spans=>spans.flat().map(
  segment=>segment.map((v,i)=>i%2 ? round(v+4) : v)
));
const hitEdges = [ground,...lowerEdges,roofTop];
// Floor 01 extends below the podium. A separate target covers the roof terrace.
export const canopy = hitEdges.slice(1).map((top,i)=>band(top,hitEdges[i],{leftInset:3,rightInset:3}));

// Reuse these foreground cutouts for the visible edge, floor fill and pointer target.
export const canopyOcclusions={
  day:{1:[285,329],2:[249,353],3:[247,366],4:[262,355]},
  golden:{1:[268,302],2:[234,342],3:[236,341],4:[263,302]}
};
function visibleSpans(floor,light) {
  const spans=perFloor[floor-1];
  const mask=canopyOcclusions[light][floor];
  if(!mask)return spans;
  const [left,right]=mask.map(x=>599+x);
  // Trim the trace at the occluder. Sample only these lower, almost level
  // curves so the unoccluded upper-floor bends keep their exact quadratics.
  const parts=[];
  for(const span of spans){
    if(span.at(-1).at(-2)<left || span[0][0]>right){parts.push(span);continue}
    let previous=span[0], points=[previous];
    for(const segment of span.slice(1)){
      const end=segment.slice(-2);
      const count=Math.max(1,Math.ceil((end[0]-previous[0])/4));
      for(let i=1;i<=count;i++){
        const t=i/count,s=1-t;
        points.push(end.map((v,k)=>round(segment.length===2 ? s*previous[k]+t*v :
          s*s*previous[k]+2*s*t*segment[k]+t*t*v)));
      }
      previous=end;
    }
    const west=points.filter(([x])=>x<left),east=points.filter(([x])=>x>right);
    if(west.length>1)parts.push(west);
    if(east.length>1)parts.push(east);
  }
  return parts;
}

function trace(floor,light) {
  return visibleSpans(floor,light).map(span=>span.map((segment,i)=>{
    // The golden-hour frame is one pixel taller and the tower sits slightly left.
    const coords=segment.map((v,k)=>light==='golden'? round(k%2 ? v-0.4 : v-1.2):v);
    return (i===0?'M':segment.length===4?'Q':'L')+coords.join(' ');
  }).join('')).join('');
}
export const canopyTraces=Object.fromEntries(['day','golden'].map(light=>[
  light,perFloor.map((_,i)=>trace(i+1,light))
]));

// Visible selection faces are separate from the continuous pointer targets.
// Keeping the bays separate leaves foreground columns and recessed seams clear.
export const canopyHighlights=Object.fromEntries(['day','golden'].map(light=>[
  light,perFloor.map((lower,i)=>{
    const upper=perFloor[i+1]||roofSpans;
    const faces=i===0?[band(perFloor[1][0],ground)]:i===1?[band(upper.flat(),lower[0])]:
      lower.map((span,j)=>band(upper[j],span));
    const path=faces.join('');
    return light==='day'?path:path.replace(/([MLQ])([0-9. ]+)/g,(_,command,coords)=>command+coords.trim().split(/ +/).map((v,k)=>round(Number(v)-(k%2?0.4:1.2))).join(' '));
  })
]));
