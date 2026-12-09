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

// Exchange House has four office levels above the planted retail podium.
// The right-hand end disappears behind the foreground trees.
const office = [
  [994,608,1355,462,1538,498], [994,648,1355,535,1538,559],
  [994,688,1355,600,1538,620], [994,727,1355,665,1538,681],
  [1005,774,1355,730,1458,736]
].map(row => cornerEdge(...row, 31));
const commerce = office.slice(1).map((lower,i) => band(office[i],lower)).reverse();

export const districtFloorPaths = {commerce};
