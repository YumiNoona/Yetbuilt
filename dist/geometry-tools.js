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
    const w=canvas.width,h=canvas.height,gradient=new Float32Array(w*h);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      let score=0;
      for(let c=0;c<3;c++){
        const dx=data[(y*w+x+1)*4+c]-data[(y*w+x-1)*4+c];
        const dy=data[((y+1)*w+x)*4+c]-data[((y-1)*w+x)*4+c];
        score+=Math.abs(dx)+Math.abs(dy);
      }
      gradient[y*w+x]=score;
    }
    return {w,h,gradient};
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
    const [a,b,c,d]=box;
    const span=b[0]-a[0],steps=12,left=[],right=[];
    for(let i=0;i<=steps;i++){
      const y=a[1]+(d[1]-a[1])*i/steps;
      left.push(this.snap([a[0],y],edges,Math.min(18,span*edges.w*.12)));
      right.push(this.snap([b[0],y],edges,Math.min(18,span*edges.w*.12)));
    }
    return [...left.reverse(),...right];
  }
};
