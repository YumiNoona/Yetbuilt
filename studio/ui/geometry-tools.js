/* Geometry and local contrast assistance shared by Studio and the viewer. */
window.YetbuiltGeometry = {
  translate(points, dx, dy, bends) {
    const bounds = [...points];
    bends?.forEach((bend,i)=>{
      if(bend)bounds.push(this.control(points[i],points[(i+1)%points.length],bend));
    });
    const xs = bounds.map(p => p[0]), ys = bounds.map(p => p[1]);
    const x = Math.max(-Math.min(...xs), Math.min(1 - Math.max(...xs), dx));
    const y = Math.max(-Math.min(...ys), Math.min(1 - Math.max(...ys), dy));
    return points.map(p => [p[0] + x, p[1] + y]);
  },
  // Bends are offsets of quadratic control points from each edge's midpoint.
  // Relative offsets travel with a hotspot and survive scene image replacement.
  control(a,b,bend) {
    return a.map((v,k)=>Math.max(0,Math.min(1,(v+b[k])/2+(bend?.[k]||0))));
  },
  at(a,c,b,t) {
    return a.map((v,k)=>(1-t)*(1-t)*v+2*(1-t)*t*c[k]+t*t*b[k]);
  },
  nearestEdge(region,p,width,height,tolerance) {
    let hit=null,best=tolerance*tolerance;
    region.points.forEach((a,index)=>{
      const b=region.points[(index+1)%region.points.length],bend=region.bends?.[index];
      const c=this.control(a,b,bend);
      // Bracket the closest portion before refining the parameter in image pixels.
      const steps=bend?32:1;
      let previous=a;
      for(let i=1;i<=steps;i++){
        const next=this.at(a,c,b,i/steps);
        const dx=(next[0]-previous[0])*width,dy=(next[1]-previous[1])*height;
        const fraction=Math.max(0,Math.min(1,((p[0]-previous[0])*width*dx+(p[1]-previous[1])*height*dy)/(dx*dx+dy*dy||1)));
        const t=(i-1+fraction)/steps,q=this.at(a,c,b,t);
        const distance=((p[0]-q[0])*width)**2+((p[1]-q[1])*height)**2;
        if(distance<best){best=distance;hit={index,t,point:q}}
        previous=next;
      }
    });
    return hit;
  },
  splitEdge(region,{index,t,point}) {
    if(region.bends){
      const a=region.points[index],b=region.points[(index+1)%region.points.length];
      const bend=region.bends[index],c=this.control(a,b,bend);
      // Subdivide the Bézier so inserting an anchor preserves the traced curve.
      const left=bend?a.map((v,k)=>v+(c[k]-v)*t-(v+point[k])/2):null;
      const right=bend?b.map((v,k)=>c[k]+(v-c[k])*t-(point[k]+v)/2):null;
      region.bends.splice(index,1,left,right);
    }
    region.points.splice(index+1,0,point);
  },
  removePoint(region,index) {
    if(region.bends){
      region.bends[(index+region.points.length-1)%region.points.length]=null;
      region.bends.splice(index,1);
    }
    region.points.splice(index,1);
  },
  roundedPath(points, width, height, radius=5, bends) {
    if(points.length<3)return '';
    const px=points.map(p=>[p[0]*width,p[1]*height]);
    const near=(a,b,d)=>{const length=Math.hypot(b[0]-a[0],b[1]-a[1]);const t=length?Math.min(d/length,.24):0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
    const segments=px.map((p,i)=>{
      const prev=(i+px.length-1)%px.length,next=(i+1)%px.length;
      const r=bends?.[prev]||bends?.[i]?0:radius;
      return {p,before:near(p,px[prev],r),after:near(p,px[next],r)};
    });
    return 'M'+segments[0].before.join(' ')+segments.map((s,i)=>{
      const next=(i+1)%segments.length,bend=bends?.[i];
      const c=bend?this.control(points[i],points[next],bend):null;
      const edge=c?' Q'+c[0]*width+' '+c[1]*height+' ':' L';
      return 'Q'+s.p.join(' ')+' '+s.after.join(' ')+edge+segments[next].before.join(' ');
    }).join(' ')+'Z';
  },
  imageEdges(image) {
    const canvas=document.createElement('canvas');
    const ratio=Math.min(1,1000/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
    const w=canvas.width,h=canvas.height,gradient=new Float32Array(w*h),horizontal=new Float32Array(w*h),vertical=new Float32Array(w*h);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      let score=0,rowScore=0,columnScore=0;
      for(let c=0;c<3;c++){
        const dx=data[(y*w+x+1)*4+c]-data[(y*w+x-1)*4+c];
        const dy=data[((y+1)*w+x)*4+c]-data[((y-1)*w+x)*4+c];
        score+=Math.abs(dx)+Math.abs(dy);rowScore+=Math.abs(dy);columnScore+=Math.abs(dx);
      }
      gradient[y*w+x]=score;
      horizontal[y*w+x]=rowScore;
      vertical[y*w+x]=columnScore;
    }
    return {w,h,gradient,horizontal,vertical};
  },
  snap(point,edges,radius=8) {
    if(!edges)return point;
    const {w,h,gradient}=edges,x=point[0]*w,y=point[1]*h;
    let best=[x,y],score=0;
    for(let yy=Math.max(1,Math.round(y-radius));yy<Math.min(h-1,y+radius);yy++){
      for(let xx=Math.max(1,Math.round(x-radius));xx<Math.min(w-1,x+radius);xx++){
        const distance=Math.hypot(xx-x,yy-y);
        if(distance>radius)continue;
        const candidate=gradient[yy*w+xx]/(1+distance*.32);
        if(candidate>score){score=candidate;best=[xx,yy]}
      }
    }
    return score>45?[best[0]/w,best[1]/h]:point;
  },
  simplifyLine(points,width,height,tolerance) {
    if(points.length<=2)return points.map(p=>[...p]);
    const a=points[0],b=points.at(-1),dx=(b[0]-a[0])*width,dy=(b[1]-a[1])*height;
    let greatest=tolerance*tolerance,index=-1;
    for(let i=1;i<points.length-1;i++){
      const x=(points[i][0]-a[0])*width,y=(points[i][1]-a[1])*height;
      const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      const distance=(x-t*dx)**2+(y-t*dy)**2;
      if(distance>greatest){greatest=distance;index=i}
    }
    if(index<0)return [[...a],[...b]];
    return [...this.simplifyLine(points.slice(0,index+1),width,height,tolerance).slice(0,-1),
      ...this.simplifyLine(points.slice(index),width,height,tolerance)];
  },
  outline(box,edges) {
    if(!edges||edges.w<5||edges.h<5)return box.map(p=>[...p]);
    const [a,b,,d]=box,{w,h,vertical}=edges;
    const height=(d[1]-a[1])*h,width=(b[0]-a[0])*w;
    if(height<2||width<4)return box.map(p=>[...p]);
    const steps=Math.max(4,Math.min(96,Math.ceil(height/3)));
    // Keep the two searches separate, even for narrow selections.
    const radius=Math.max(1,Math.min(18,Math.floor(width*.12)));
    const trace=target=>{
      const center=Math.max(1,Math.min(w-2,Math.round(target*w)));
      const first=Math.max(1,center-radius),last=Math.min(w-2,center+radius);
      const size=last-first+1,parents=[];
      let previous=new Float64Array(size);
      for(let row=0;row<=steps;row++){
        const y=a[1]+(d[1]-a[1])*row/steps,cy=Math.round(y*h);
        const current=new Float64Array(size),parent=new Int16Array(size);
        for(let column=0;column<size;column++){
          const x=first+column;
          let strength=0;
          for(let offset=-1;offset<=1;offset++){
            const yy=Math.max(1,Math.min(h-2,cy+offset));
            strength+=vertical[yy*w+x]/3;
          }
          // Capping isolated bright details keeps windows and railings from
          // outweighing a consistent silhouette across the full selection.
          const local=Math.min(220,strength)-Math.abs(x-target*w)*5;
          let best=0,from=column;
          if(row){
            best=-Infinity;
            for(let k=0;k<size;k++){
              const candidate=previous[k]-Math.abs(k-column)*14;
              if(candidate>best){best=candidate;from=k}
            }
          }
          current[column]=local+best;parent[column]=from;
        }
        parents.push(parent);previous=current;
      }
      let column=0;
      for(let k=1;k<size;k++)if(previous[k]>previous[column])column=k;
      const path=[];
      for(let row=steps;row>=0;row--){
        path.push([(first+column)/w,a[1]+(d[1]-a[1])*row/steps]);
        column=parents[row][column];
      }
      path.reverse();
      // Samples guide detection. Only meaningful turns become editable anchors.
      let tolerance=1.5,result=this.simplifyLine(path,w,h,tolerance);
      while(result.length>8){tolerance*=1.4;result=this.simplifyLine(path,w,h,tolerance)}
      return result;
    };
    const left=trace(a[0]),right=trace(b[0]);
    return [...left.reverse(),...right];
  },
  detectLevels(quad,edges,count) {
    if(!edges?.horizontal||count<2)return null;
    const [tl,tr,br,bl]=quad,{w,h,horizontal}=edges;
    const lerp=(a,b,t)=>a+(b-a)*t;
    const score=t=>{
      let sum=0;
      for(let i=1;i<=18;i++){
        const u=i/19;
        const x=lerp(lerp(tl[0],bl[0],t),lerp(tr[0],br[0],t),u);
        const y=lerp(lerp(tl[1],bl[1],t),lerp(tr[1],br[1],t),u);
        const px=Math.max(1,Math.min(w-2,Math.round(x*w))),py=Math.max(1,Math.min(h-2,Math.round(y*h)));
        sum+=horizontal[py*w+px];
      }
      return sum/18;
    };
    const levels=[0];
    for(let i=1;i<count;i++){
      const expected=i/count,range=.38/count;
      let best=expected,bestScore=score(expected);
      for(let k=-12;k<=12;k++){
        const t=expected+range*k/12,candidate=score(t);
        if(candidate>bestScore){best=t;bestScore=candidate}
      }
      levels.push(Math.max(levels.at(-1)+.45/count,Math.min((i+.45)/count,best)));
    }
    levels.push(1);
    return levels;
  }
};
