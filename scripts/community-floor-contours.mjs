import {band} from './floor-band.mjs';

// Slab tops in community-day.png, from the terrace down to the lobby canopy.
// Keep the long courtyard face straight and round the projecting front corner.
// West stations run from the end wall through the nose to the distant balcony.
const westEdges = [
  [151,138,123,154,236], [201,185,176,199,274],
  [244,226,217,238,305], [284,267,260,278,336],
  [325,309,302,317,366], [366,350,345,357,396],
  [405,391,387,395,426], [444,432,429,434,456],
  [480,472,470,474,486], [521,513,512,513,517],
  [560,554,553,549,547], [598,594,595,591,578]
].map(([wall,corner,nose,joint,tip]) => [
  [233,wall],[301,corner],[342,nose,359,nose],
  [372,nose,392,Math.round(nose+(joint-nose)*.29)],[451,joint],[691,tip]
]);

// East stations start at the distant balcony and end on the outer wall.
const eastEdges = [
  [269,185,161,175,197], [305,233,213,224,243],
  [335,273,255,264,281], [365,313,298,305,321],
  [395,352,341,346,361], [425,392,383,388,401],
  [455,432,427,430,441], [486,472,469,471,480],
  [517,514,512,512,519], [548,554,554,554,558],
  [579,594,597,596,599]
].map(([tip,joint,nose,corner,wall]) => [
  [1097,tip],[1359,joint],[1418,Math.round(nose+(joint-nose)*.26)],
  [1436,nose,1450,nose],[1466,nose,1500,corner],[1550,wall]
]);

export const communityFloorPaths = {
  west:westEdges.slice(1).map((lower,i)=>band(westEdges[i],lower,{rightInset:20})).reverse(),
  east:eastEdges.slice(1).map((lower,i)=>band(eastEdges[i],lower,{leftInset:20})).reverse()
};
