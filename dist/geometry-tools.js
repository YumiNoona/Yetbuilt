/* Geometry and local contrast assistance shared by Studio and the viewer. */
window.YetbuiltGeometry = {
  roundedPath(points, width, height, radius=5) {
    if(points.length<3)return '';
    const px=points.map(p=>[p[0]*width,p[1]*height]);
    const near=(a,b,d)=>{const length=Math.hypot(b[0]-a[0],b[1]-a[1]);const t=length?Math.min(d/length,.24):0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
    const segments=px.map((p,i)=>({p,before:near(p,px[(i+px.length-1)%px.length],radius),after:near(p,px[(i+1)%px.length],radius)}));
    return 'M'+segments[0].before.join(' ')+segments.map((s,i)=>'Q'+s.p.join(' ')+' '+s.after.join(' ')+' L'+segments[(i+1)%segments.length].before.join(' ')).join(' ')+'Z';
  },
  imageEdges(image) {
    const canvas=document.createElement('canvas');
    const ratio=Math.min(1,1000/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.round(image.naturalWidth*ratio);canvas.height=Math.round(image.naturalHeight*ratio);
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
  outline(box,edges) {
    const [a,b,,d]=box,{w,h,vertical}=edges,steps=24,left=[],right=[];
    const radius=Math.max(4,Math.min(20,(b[0]-a[0])*w*.1));
    const edgeAt=(target,y,previous)=>{
      const cy=Math.max(2,Math.min(h-3,Math.round(y*h))),cx=Math.round(target*w);
      let best=cx,bestScore=-Infinity;
      for(let x=Math.max(2,Math.round(cx-radius));x<=Math.min(w-3,Math.round(cx+radius));x++){
        const strength=(vertical[(cy-1)*w+x]+vertical[cy*w+x]+vertical[(cy+1)*w+x])/3;
        const penalty=Math.abs(x-cx)*4+(previous==null?0:Math.abs(x-previous*w)*5);
        if(strength-penalty>bestScore){bestScore=strength-penalty;best=x}
      }
      return Math.max(0,Math.min(1,best/w));
    };
    for(let i=0;i<=steps;i++){
      const y=a[1]+(d[1]-a[1])*i/steps;
      left.push([edgeAt(a[0],y,left.at(-1)?.[0]),y]);
      right.push([edgeAt(b[0],y,right.at(-1)?.[0]),y]);
    }
    const smooth=arr=>arr.map((p,i)=>[(arr[Math.max(0,i-1)][0]+p[0]*2+arr[Math.min(arr.length-1,i+1)][0])/4,p[1]]);
    return [...smooth(left).reverse(),...smooth(right)];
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
