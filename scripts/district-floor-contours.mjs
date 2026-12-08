import {band} from './floor-band.mjs';

// Follow the straight faces up to the tangent points on the rounded nose.
function cornerEdge(left, leftY, crown, crownY, right, rightY, radius) {
  const near = crown - radius, far = crown + radius;
  const entry = near - radius, exit = far + radius;
  const y1 = Math.round(leftY + (crownY - leftY) * (entry - left) / (near - left));
  const y2 = Math.round(crownY + (rightY - crownY) * (exit - far) / (right - far));
  return [[left,leftY], [entry,y1], [near,crownY,crown,crownY],
    [far,crownY,exit,y2], [right,rightY]];
}

// The front face is measured at the same image columns on both renders.
// Roof first. Columns are x=554, 610, 624, 637, 648, 661, 678, 695, 713.
const faceColumns=[554,610,624,637,648,661,678,695,713];
const faces={
  day:[
    [41,20,15,15,17,24,43,62,84],[93,72,68,69,71,77,93,113,134],
    [134,116,112,112,113,119,133,151,172],[178,162,159,158,160,164,176,193,212],
    [223,207,203,202,203,207,218,234,254],[264,251,247,247,248,251,262,277,295],
    [310,297,293,292,293,296,305,319,335],[353,341,338,338,339,341,349,363,378],
    [395,385,383,382,382,385,393,404,417],[441,430,428,427,428,430,437,447,460],
    [482,474,472,472,472,474,480,490,502],[525,519,517,517,518,519,524,532,541],
    [570,564,562,562,563,564,568,575,584],[611,607,606,606,606,607,611,617,624],
    [654,650,649,649,650,651,653,658,663]
  ],
  golden:[
    [41,20,17,17,20,28,47,66,87],[94,75,71,71,74,81,98,117,138],
    [135,117,114,114,116,122,137,156,176],[178,163,160,160,162,167,180,197,215],
    [223,207,204,203,205,210,222,237,257],[264,251,248,248,250,254,266,281,298],
    [310,297,294,294,295,298,308,322,337],[353,342,339,339,340,343,352,365,381],
    [395,386,384,383,384,387,396,407,419],[440,431,428,428,429,432,440,450,462],
    [482,474,473,473,474,476,483,492,503],[526,519,518,518,519,521,526,534,543],
    [570,564,563,563,563,565,570,577,586],[612,608,606,606,607,608,613,618,626],
    [654,651,650,650,651,652,655,659,665]
  ]
};
// Round through the measured tangent stations. Adjacent levels reuse each seam.
function roundedStations(points){
  const edge=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i],next=points[i+1];
    edge.push([x,y,(x+next[0])/2,(y+next[1])/2]);
  }
  return [...edge,points.at(-1)];
}
const frontStart=[[498,63],[514,105],[509,150],[507,193],[513,237],[508,280],[514,325],
  [513,369],[507,406],[514,451],[507,493],[508,535],[515,580],[508,618],[514,661]];
const rightWall=[100,150,190,230,268,310,352,391,431,470,511,551,592,632,673];
const rightRoot=[128,173,213,251,291,330,368,406,443,482,521,559,598,636,674];
const rightTip=[181,221,259,295,331,366,401,435,469,505,541,577,615,648,685];
const westTip=[154,207,246,286,325,365,403,443,481,519,558,596,635,673];
const westPier=[111,171,211,252,293,334,374,415,455,496,536,577,619,661];
const westCore=[76,148,191,232,277,316,359,401,443,487,530,572,614,656];
// X at 1/6, 1/3, 1/2, 2/3 and 5/6 of the visible side return.
// Sample each end separately: balcony overhangs narrow towards the podium.
const westSide=[
  [339,348,348,350,347],[343,347,355,350,345],[344,348,349,353,343],
  [344,350,362,350,344],[345,349,364,349,343],[347,348,350,349,343],
  [350,347,346,347,343],[346,347,346,349,343],[353,349,346,351,343],
  [349,346,346,350,343],[351,349,346,346,343],[364,348,346,350,343],
  [352,344,345,351,345],[354,355,350,350,345]
];
const eastSide=[
  [784,781,776,782,784],[783,777,780,783,785],[781,776,780,784,785],
  [780,775,781,784,785],[780,775,780,783,785],[780,774,779,783,785],
  [779,771,780,783,785],[779,768,776,782,784],[781,770,783,781,784],
  [777,770,776,780,784],[771,770,778,781,784],[775,770,783,782,784],
  [769,771,779,780,781],[769,772,783,782,779],[768,772,781,782,783]
];
function slab(light,i){
  const warm=light==='golden',shift=warm?-3:0;
  const start=[frontStart[i][0]+shift,frontStart[i][1]];
  const face=roundedStations(faceColumns.map((x,j)=>[x,faces[light][i][j]]));
  const root=rightRoot[i],end=rightTip[i],tip=warm&&i===0?790:785;
  const rise=end-root;
  const east=[start,...face,[725+shift,rightWall[i]],[748+shift,root],
    [tip-13,root+Math.round(rise*.6),tip-5,end-Math.min(10,Math.round(rise*.28))],
    [tip,end-Math.min(5,Math.round(rise*.12)),tip,end]];
  if(i===0)return {east,full:east};
  const j=i-1,tipY=westTip[j],pier=westPier[j],core=westCore[j];
  const x=(j===0?337:343)+(warm?-7:0);
  const turn=Math.min(16,Math.round((tipY-pier)*.4+2));
  const wing=[[x,tipY],[x,tipY-Math.round(turn*.6),x+16,tipY-turn],[408+shift,pier]];
  const joint=i===1?[[470+shift,78],[486+shift,68,498+shift,79]]:
    [[416+shift,pier+2],[428+shift,pier+1],[460+shift,Math.round((pier+core)/2)],
      [492+shift,core],[498+shift,core+3]];
  return {east,full:[...wing,...joint,...east]};
}
function sideStations(top,bottom,xs,shift=0){
  const y=top[1],height=bottom[1]-y;
  return roundedStations([top,...xs.map((x,i)=>[x+shift,Math.round(y+height*(i+1)/6)]),bottom]);
}
// The lowest balcony opens onto the planted podium. Follow its outer lip,
// return behind each end of the slab, and come back along the stepped planter.
// The two photographs put the front step in different places.
const podiumCeiling = {
  day: [[343,706],[343,703,352,702],[395,699],[408,699],[416,702],
    [427,701],[455,700],[466,699],[495,697],[507,699],[548,697],
    [602,694,640,694],[662,694,680,698],[699,702],[699,705],[723,709],
    [727,711],[748,713],[758,714],[779,717,784,720],[786,722,782,722]],
  golden: [[339,706],[339,703,350,702],[395,699],[406,699],[414,702],
    [425,701],[454,700],[465,699],[493,697],[504,699],[545,697],
    [603,695,639,695],[662,695,680,698],[697,702],[697,705],[721,709],
    [725,711],[746,713],[757,714],[779,717,784,720],[786,722,782,722]]
};
const planter = {
  day: [[350,737],[384,734,411,734],[448,734,477,737],[510,740,545,743],
    [519,744,504,746],[572,742,628,743],[676,743,709,747],[750,752,784,757]],
  golden: [[346,737],[382,734,408,734],[449,734,475,737],[513,740,544,743],
    [538,744,535,745],[585,743,628,743],[675,743,709,747],[749,752,782,757]]
};
function residenceFloors(light){
  const ceiling=podiumCeiling[light], [x,y]=ceiling[0];
  const westReturn=[[x,y],[x,y+3,x+7,y+4],[x+15,y+5],[x+15,725],[x+7,727]];
  const eastReturn=[[776,724,770,724],[770,738],[777,740],[777,750]];
  const first=band([...ceiling,...eastReturn],[...westReturn,...planter[light]]);
  const slabs=faces[light].map((_,i)=>slab(light,i));
  const above=slabs.map((current,i)=>{
    const upper=current.full;
    const lower=i===0?slabs[1].east:slabs[i+1]?.full||ceiling;
    const left=i===0?[upper[0],lower[0]]:sideStations(upper[0],lower[0],westSide[i-1],light==='golden'?-6:0);
    const right=sideStations(upper.at(-1).slice(-2),lower.at(-1).slice(-2),eastSide[i]);
    return band(upper,lower,{leftSide:left,rightSide:right});
  });
  return [first,...above.reverse()];
}
const residence=residenceFloors('day');
export const districtGoldenFloorPaths={residence:Object.fromEntries(
  residenceFloors('golden').map((path,i)=>[i+1,path])
)};

// Exchange House has four office levels above the planted retail podium.
// The right-hand end disappears behind the foreground trees.
const office = [
  [994,608,1355,462,1538,498], [994,648,1355,535,1538,559],
  [994,688,1355,600,1538,620], [994,727,1355,665,1538,681],
  [1005,774,1355,730,1458,736]
].map(row => cornerEdge(...row, 31));
const commerce = office.slice(1).map((lower,i) => band(office[i],lower)).reverse();

export const districtFloorPaths = {residence, commerce};
