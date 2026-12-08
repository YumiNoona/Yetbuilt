// Two coordinates end a straight segment. Four describe a quadratic control
// point and endpoint. Reversing the lower edge preserves the shared curve.
function segmentsOf(edge, reverse = false) {
  const segments = [];
  for (let i = 1; i < edge.length; i++) {
    const segment = edge[i];
    const end = reverse ? edge[i - 1].slice(-2) : segment.slice(-2);
    const command = segment.length === 4 ? 'Q' + segment.slice(0, 2).join(' ') + ' ' : 'L';
    segments.push(command + end.join(' '));
  }
  return (reverse ? segments.reverse() : segments).join('');
}

export function band(upper, lower, {leftInset = 0, rightInset = 0, leftSide, rightSide} = {}) {
  const topRight = upper.at(-1).slice(-2), bottomRight = lower.at(-1).slice(-2);
  const right = rightSide ?? sideEdge(topRight,bottomRight,-rightInset);
  const left = leftSide ?? sideEdge(upper[0],lower[0],leftInset);
  return 'M'+upper[0].join(' ')+segmentsOf(upper)+segmentsOf(right)+segmentsOf(lower,true)+
    (leftInset || leftSide ? segmentsOf(left,true) : '')+'Z';
}

function sideEdge(top,bottom,inset) {
  if (!inset) return [top,bottom];
  const [x,y] = top, [nextX,nextY] = bottom;
  const depth = pixels => Math.round(pixels*Math.min(1,(nextY-y)/25));
  const wallX = nextX + inset;
  const railX = nextX + Math.sign(inset)*2;
  return [top,[x,y+depth(6),x+Math.sign(inset)*2,y+depth(7)],
    [x+Math.round(inset/2),y+depth(10),wallX,y+depth(9)],[wallX,nextY-depth(14)],
    [railX,nextY-depth(11)],[railX,nextY-depth(2)],bottom];
}
