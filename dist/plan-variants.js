'use strict';
(() => {
  const mixes = [
    [{bhk:5,carpet:2820},{bhk:3,carpet:1540},{bhk:3,carpet:1620},{bhk:2,carpet:1080},{bhk:2,carpet:1120}],
    [{bhk:3,carpet:1680},{bhk:2,carpet:1140},{bhk:2,carpet:1060},{bhk:2,carpet:1160},{bhk:3,carpet:1590}],
    [{bhk:4,carpet:2440},{bhk:3,carpet:1580},{bhk:2,carpet:1090},{bhk:2,carpet:1110}],
    [{bhk:2,carpet:1180},{bhk:2,carpet:1120},{bhk:2,carpet:1050},{bhk:3,carpet:1690},{bhk:3,carpet:1550}],
    [{bhk:5,carpet:2960},{bhk:4,carpet:2320},{bhk:2,carpet:1070},{bhk:2,carpet:1190}],
    [{bhk:3,carpet:1610},{bhk:3,carpet:1520},{bhk:3,carpet:1700},{bhk:2,carpet:1100},{bhk:2,carpet:1150},{bhk:2,carpet:1080}]
  ];
  const topCounts=[2,2,2,3,2,3];
  const cuts=[
    [[0,0.57,1],[0,0.39,0.70,1]],
    [[0,0.53,1],[0,0.31,0.62,1]],
    [[0,0.60,1],[0,0.55,1]],
    [[0,0.29,0.63,1],[0,0.55,1]],
    [[0,0.54,1],[0,0.51,1]],
    [[0,0.33,0.66,1],[0,0.34,0.68,1]]
  ];
  function layout(floor){
    const index=(floor-1)%6;
    const units=Object.fromEntries(mixes[index].map((value,i)=>{
      const bhk=value.bhk,carpet=value.carpet;
      return [String.fromCharCode(65+i),{bhk,carpet,balcony:Math.round(carpet*(bhk>=4?.105:.09)/5)*5,built:Math.round(carpet*1.22/10)*10}];
    }));
    return {index,units,topCount:topCounts[index],cuts:cuts[index]};
  }
  const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>';
  const text=(x,y,value,cls='')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'">'+value+'</text>';
  const line=(x1,y1,x2,y2,cls='plan-wall')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" class="'+cls+'"/>';
  const windowLine=(x1,y,x2)=>line(x1,y,x2,y,'plan-opening')+line(x1,y-1.5,x2,y-1.5,'plan-glass')+line(x1,y+1.5,x2,y+1.5,'plan-glass');
  const door=(x,y)=>line(x,y,x+17,y,'plan-opening')+'<path d="M'+x+' '+y+'v-17a17 17 0 0 1 17 17" class="plan-door"/>';
  const use=(symbol,x,y,scale=1)=>'<use href="#'+symbol+'" transform="translate('+x+' '+y+') scale('+scale+')"/>';
  function apartment(letter,u,x,y,w,h,top){
    const lx=x,ly=top?y:y+h,sign=top?1:-1;
    const livingX=w*.64,bedArea=livingX-8,frontCount=Math.min(3,u.bhk);
    const bedW=bedArea/frontCount,frontDepth=u.bhk>=4?93:109;
    const parts=[rect(0,0,w,h,'#eee8d7'),rect(4,4,w-8,h-8,'url(#plan-planks)')];
    for(let i=0;i<frontCount;i++){
      const rx=4+i*bedW,rw=bedW-4;
      parts.push(rect(rx,4,rw,frontDepth-8,i===0?'#e9e0cb':'#eee9dd'));
      parts.push(use('plan-bed',rx+rw*.5-22,14,Math.min(.72,rw/80)));
      parts.push(rect(rx+rw-12,14,8,28,'#c9bda6','rx="1"'));
      if(i)parts.push(line(rx,0,rx,frontDepth-17));
      parts.push(line(rx,frontDepth,rx+rw*.34,frontDepth));
      parts.push(line(rx+rw*.34+17,frontDepth,rx+rw,frontDepth));
      parts.push(door(rx+rw*.34,frontDepth));
    }
    const innerY=frontDepth+30;
    parts.push(rect(4,frontDepth+3,livingX-5,27,'#e8e7db'));
    if(u.bhk>frontCount){
      const extra=u.bhk-frontCount,extraW=(livingX-8)/extra;
      for(let i=0;i<extra;i++){
        const rx=4+i*extraW;
        parts.push(rect(rx+2,innerY+3,extraW-5,53,'#e8e4d7'));
        parts.push(use('plan-bed',rx+extraW*.5-17,innerY+9,Math.min(.55,extraW/95)));
        if(i)parts.push(line(rx,innerY,rx,innerY+57));
        parts.push(line(rx,innerY,rx+extraW*.27,innerY));
        parts.push(line(rx+extraW*.27+17,innerY,rx+extraW,innerY));
        parts.push(door(rx+extraW*.27,innerY));
      }
    }
    parts.push(rect(livingX+2,4,w-livingX-6,144,'#eee7d6'));
    parts.push(line(livingX,0,livingX,52));
    parts.push(line(livingX,70,livingX,154));
    parts.push(door(livingX,70));
    parts.push(use('plan-living',livingX+Math.max(5,(w-livingX-76)/2),44,Math.min(.9,(w-livingX)/91)));
    const serviceY=u.bhk>=4?191:166,serviceW=Math.min(64,w*.19);
    parts.push(rect(4,serviceY,serviceW,h-serviceY-4,'#e4e2d7'));
    parts.push(rect(serviceW+6,serviceY,serviceW,h-serviceY-4,'#e5e5d9'));
    parts.push(rect(serviceW*2+9,serviceY,Math.max(20,livingX-serviceW*2-10),h-serviceY-4,'#e9e2d4'));
    parts.push(line(4,serviceY,serviceW*.4,serviceY));
    parts.push(line(serviceW*.4+17,serviceY,livingX,serviceY));
    parts.push(door(serviceW*.4,serviceY));
    parts.push(line(serviceW+5,serviceY,serviceW+5,h));
    parts.push(line(serviceW*2+8,serviceY,serviceW*2+8,h));
    parts.push(use('plan-bath',11,serviceY+14,.8));
    parts.push(use('plan-bath',serviceW+12,serviceY+14,.8));
    parts.push(use('plan-kitchen',serviceW*2+12,serviceY+11,Math.min(.8,Math.max(.4,(livingX-serviceW*2-16)/64))));
    parts.push(use('plan-dining',livingX+10,170,Math.min(.8,(w-livingX)/90)));
    parts.push(line(livingX,154,livingX,h));
    parts.push('<path d="M0 0H'+w+'V'+h+'H'+(w*.52+11)+'M'+(w*.52-11)+' '+h+'H0Z" class="plan-shell"/>');
    for(let i=0;i<frontCount;i++){
      const rx=4+i*bedW,rw=bedW-4;
      parts.push(windowLine(rx+rw*.2,0,rx+rw*.76));
    }
    parts.push(windowLine(livingX+13,0,w-13));
    parts.push(door(w*.52-11,h));
    const bx=x+livingX+5,by=top?y-19:y+h+2,bw=w-livingX-10;
    parts.push(rect(livingX+5,-19,bw,17,'url(#plan-deck)','rx="2" stroke="#819988" stroke-width="1.4"'));
    parts.push(line(livingX+5,-19,w-5,-19,'plan-rail'));
    const furniture='<g transform="translate('+lx+' '+ly+') scale(1 '+sign+')">'+parts.join('')+'</g>';
    const hit='M'+x+' '+y+'H'+(x+w)+'V'+(y+h)+'H'+x+'Z';
    return '<g class="plan-apartment" data-unit="'+letter+'" role="button" tabindex="0" aria-label="Residence '+letter+', '+u.bhk+' BHK" aria-pressed="false">'+
      furniture+rect(x+livingX+(w-livingX)*.5-40,top?y+125:y+h-148,80,24,'#f9f5e9','rx="3" stroke="#c4baaa"')+
      text(x+livingX+(w-livingX)*.5,top?y+141:y+h-132,letter+' · '+u.bhk+' BHK','plan-label')+
      '<path class="plan-hit" d="'+hit+'" fill="transparent" stroke="transparent" pointer-events="all"/><path class="plan-balcony-hit" d="M'+bx+' '+by+'H'+(bx+bw)+'V'+(by+17)+'H'+bx+'Z" fill="transparent" stroke="transparent" pointer-events="all"/></g>';
  }
  function drawing(floor){
    const l=layout(floor),parts=[];
    for(let row=0;row<2;row++){
      const edges=l.cuts[row],y=row?420:93,h=250;
      for(let i=0;i<edges.length-1;i++){
        const ordinal=(row?l.topCount:0)+i,letter=String.fromCharCode(65+ordinal);
        const x=65+edges[i]*870,w=(edges[i+1]-edges[i])*870;
        parts.push(apartment(letter,l.units[letter],x,y,w,h,row===0));
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" class="fp-drawing plan-variant" aria-label="Floor '+floor+' plan, '+Object.keys(l.units).length+' residences">'+
      '<defs><pattern id="plan-planks" width="15" height="30" patternUnits="userSpaceOnUse">'+rect(0,0,15,30,'#eee8da')+'<path d="M0 0v30M7.5 0v30M0 15h7.5M7.5 23H15" fill="none" stroke="#c7bda9" stroke-width=".45"/></pattern>'+
      '<pattern id="plan-deck" width="6" height="6" patternUnits="userSpaceOnUse">'+rect(0,0,6,6,'#dae2d0')+'<path d="M0 0v6" stroke="#b9c8b1" stroke-width=".6"/></pattern>'+
      '<g id="plan-bed" stroke="#8e816d" stroke-width="1"><rect width="59" height="65" rx="2" fill="#f6f2e8"/><rect x="3" y="18" width="53" height="44" rx="2" fill="#d9c9ae"/><rect x="4" y="4" width="23" height="12" rx="2" fill="#fffdf6"/><rect x="32" y="4" width="23" height="12" rx="2" fill="#fffdf6"/><path d="M3 27h53" fill="none"/></g>'+
      '<g id="plan-living" stroke="#9a9a88" stroke-width="1"><rect x="4" y="11" width="75" height="53" rx="3" fill="#e0dcc8"/><path d="M8 18h47v17H8zM57 18h16v38H57" fill="#d3dac6"/><rect x="29" y="37" width="25" height="14" rx="6" fill="#d4bea0"/><path d="M15 56h38"/></g>'+
      '<g id="plan-dining" stroke="#9f917e" stroke-width=".8" fill="#d6c5aa"><rect x="5" y="4" width="40" height="25" rx="9"/><circle cx="10" cy="1" r="4"/><circle cx="38" cy="1" r="4"/><circle cx="10" cy="32" r="4"/><circle cx="38" cy="32" r="4"/></g>'+
      '<g id="plan-bath" stroke="#8e968b" stroke-width="1" fill="#f6f6ed"><rect width="17" height="29" rx="2"/><ellipse cx="8.5" cy="17" rx="5" ry="7"/><rect x="22" width="13" height="12" rx="2"/></g>'+
      '<g id="plan-kitchen" stroke="#9a9583" stroke-width="1"><path d="M0 0h46v8H0zm0 38h46v8H0z" fill="#d3c7ae"/><circle cx="12" cy="4" r="2" fill="#f7f5ee"/><circle cx="34" cy="4" r="2" fill="#f7f5ee"/><rect x="8" y="40" width="15" height="5" fill="#faf9f0"/></g></defs>'+
      '<style>.plan-variant .plan-shell{fill:none;stroke:#4d584d;stroke-width:4.3}.plan-variant .plan-wall{fill:none;stroke:#657165;stroke-width:2.4}.plan-variant .plan-opening{fill:none;stroke:#f4f1e6;stroke-width:5}.plan-variant .plan-glass{fill:none;stroke:#82988a;stroke-width:.9}.plan-variant .plan-door{fill:none;stroke:#9d9d89;stroke-width:1}.plan-variant .plan-rail{fill:none;stroke:#7e9888;stroke-width:1.4}.plan-variant text{font-family:Arial,sans-serif;text-anchor:middle}.plan-variant .plan-label{font-size:10px;font-weight:700;letter-spacing:.05em;fill:#435246;stroke:none}.plan-variant .plan-core{font-size:10px;font-weight:650;letter-spacing:.11em;fill:#52665a}</style>'+
      '<rect x="55" y="77" width="890" height="610" rx="7" fill="#f4f2e8" stroke="#acb9ad" stroke-width="3"/>'+
      parts.join('')+rect(65,346,870,71,'#dfe5da','stroke="#56645b" stroke-width="4"')+
      rect(384,355,70,52,'#c5cbbd','stroke="#758679" stroke-width="2"')+rect(470,355,70,52,'#c5cbbd','stroke="#758679" stroke-width="2"')+
      rect(557,355,97,52,'#d1d7c8','stroke="#758679" stroke-width="2"')+
      Array.from({length:8},(_,i)=>line(564+i*10,360,564+i*10,402,'plan-glass')).join('')+
      text(420,388,'LIFTS','plan-core')+text(506,388,'LIFTS','plan-core')+text(606,388,'STAIR','plan-core')+
      text(200,390,'SHARED LOBBY','plan-core')+text(800,390,'FLOOR '+String(floor).padStart(2,'0'),'plan-core')+
      '<path d="M65 50H935M65 45V55M935 45V55M35 93V670M30 93H40M30 670H40" fill="none" stroke="#aebbb1" stroke-width="1.2"/></svg>';
  }
  window.YetbuiltPlans={layout,drawing,mixes};
})();
