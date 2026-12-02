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
  const color={2:'#e6e4d6',3:'#dce7dc',4:'#e5dbc9',5:'#e9dac7'};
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
  function apartment(letter,u,x,y,w,h,top,variant){
    const bx=x+8,by=top?y-22:y+h,bw=w-16;
    const roomDepth=Math.min(88,80+variant*2),bedY=top?y+10:y+h-roomDepth-10;
    const count=Math.min(u.bhk,Math.max(2,Math.floor((w-25)/75)));
    let rooms='';
    for(let i=0;i<count;i++){
      const rw=(w-20)/count,rx=x+10+i*rw;
      rooms+=rect(rx,bedY,rw-4,roomDepth,'url(#plan-tile)','stroke="#8d9488" stroke-width="1.4"');
      rooms+=rect(rx+rw*.22,bedY+14,rw*.52,37,'#cfbfa6','rx="3" stroke="#928777" stroke-width="1"');
      rooms+=rect(rx+rw*.25,bedY+17,rw*.20,9,'#f9f5e9','rx="2"');
      rooms+=rect(rx+rw*.52,bedY+17,rw*.20,9,'#f9f5e9','rx="2"');
      rooms+=text(rx+rw*.5,bedY+roomDepth-9,'BED '+(i+1),'plan-room');
    }
    const livingY=top?y+roomDepth+22:y+16;
    const livingH=h-roomDepth-37;
    const labelY=top?livingY+32:livingY+livingH-17;
    const balcony=rect(bx,by,bw,22,'#d5dcc8','rx="5" stroke="#7c9a83" stroke-width="2"');
    const furniture=rect(x+24,livingY+livingH*.34,Math.min(82,w*.25),31,'#b5c5ae','rx="9" stroke="#849c86"')+
      rect(x+34,livingY+livingH*.34+6,Math.min(62,w*.19),13,'#e5e9d8','rx="5"')+
      '<ellipse cx="'+(x+Math.min(144,w*.45))+'" cy="'+(livingY+livingH*.51)+'" rx="21" ry="13" fill="#d1bea2" stroke="#9c8d78"/>'+
      rect(x+w-75,livingY+livingH*.27,49,39,'#e5d8bf','rx="17" stroke="#aaa08b"')+
      rect(x+w-65,livingY+livingH*.67,39,20,'#d4c6ab','rx="3" stroke="#aaa08b"');
    const hit='M'+x+' '+y+'H'+(x+w)+'V'+(y+h)+'H'+x+'Z';
    return '<g class="plan-apartment" data-unit="'+letter+'" role="button" tabindex="0" aria-label="Residence '+letter+', '+u.bhk+' BHK" aria-pressed="false">'+
      rect(x,y,w,h,color[u.bhk],'stroke="#48524a" stroke-width="4"')+balcony+rooms+
      rect(x+10,livingY,w-20,livingH,'url(#plan-planks)')+furniture+
      text(x+w*.5,labelY,letter+'  ·  '+u.bhk+' BHK','plan-label')+
      '<path class="plan-hit" d="'+hit+'"/><path class="plan-balcony-hit" d="M'+bx+' '+by+'H'+(bx+bw)+'V'+(by+22)+'H'+bx+'Z"/></g>';
  }
  function drawing(floor){
    const l=layout(floor),parts=[];
    for(let row=0;row<2;row++){
      const edges=l.cuts[row],y=row?420:93,h=250;
      for(let i=0;i<edges.length-1;i++){
        const ordinal=(row?l.topCount:0)+i,letter=String.fromCharCode(65+ordinal);
        const x=65+edges[i]*870,w=(edges[i+1]-edges[i])*870;
        parts.push(apartment(letter,l.units[letter],x,y,w,h,row===0,l.index));
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" class="fp-drawing plan-variant" aria-label="Floor '+floor+' plan, '+Object.keys(l.units).length+' residences">'+
      '<defs><pattern id="plan-planks" width="14" height="28" patternUnits="userSpaceOnUse">'+rect(0,0,14,28,'#eee8d8')+'<path d="M0 0V28M7 0V28M0 14H7M7 21H14" stroke="#c9bea8" stroke-width=".55" fill="none"/></pattern>'+
      '<pattern id="plan-tile" width="13" height="13" patternUnits="userSpaceOnUse">'+rect(0,0,13,13,'#e4e1d5')+'<path d="M0 0H13M0 0V13" stroke="#c1c4b6" stroke-width=".7"/></pattern></defs>'+
      '<rect x="55" y="77" width="890" height="610" rx="7" fill="#f4f2e8" stroke="#acb9ad" stroke-width="3"/>'+
      parts.join('')+rect(65,346,870,71,'#dfe5da','stroke="#56645b" stroke-width="4"')+
      rect(384,355,70,52,'#c5cbbd','stroke="#758679" stroke-width="2"')+rect(470,355,70,52,'#c5cbbd','stroke="#758679" stroke-width="2"')+
      rect(557,355,97,52,'#d1d7c8','stroke="#758679" stroke-width="2"')+
      text(420,388,'LIFTS','plan-core')+text(506,388,'LIFTS','plan-core')+text(606,388,'STAIR','plan-core')+
      text(200,390,'SHARED LOBBY','plan-core')+text(800,390,'FLOOR '+String(floor).padStart(2,'0'),'plan-core')+
      '<path d="M65 50H935M65 45V55M935 45V55M35 93V670M30 93H40M30 670H40" fill="none" stroke="#aebbb1" stroke-width="1.2"/></svg>';
  }
  window.YetbuiltPlans={layout,drawing,mixes};
})();
