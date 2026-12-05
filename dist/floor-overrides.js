'use strict';

const YetbuiltFloorOverride=(()=>{
  const commercial=(floor)=>floor===1?{
    A:{type:'Retail',title:'Corner café',carpet:860,balcony:0,built:1050,photo:'cafe.webp'},
    B:{type:'Retail',title:'Gallery shop',carpet:740,balcony:0,built:910,photo:'boutique.webp'},
    C:{type:'Retail',title:'Market hall',carpet:1320,balcony:0,built:1580,photo:'cafe.webp'}
  }:{
    A:{type:'Office suite',title:'Suite A',carpet:1200,balcony:160,built:1490,photo:'office.webp'},
    B:{type:'Office suite',title:'Suite B',carpet:960,balcony:100,built:1200,photo:'meeting-room.webp'},
    C:{type:'Office suite',title:'Suite C',carpet:1450,balcony:220,built:1810,photo:'office-terrace.webp'}
  };
  const special={
    14:{A:{bhk:5,type:'Penthouse',title:'Villa penthouse',carpet:4200,balcony:1350,built:6100,photo:'view-5-living.webp'}},
    5:{A:{bhk:5,type:'Duplex',title:'Duplex 5 BHK',carpet:3600,balcony:760,built:5200,photo:'view-5-terrace-room.webp'}}
  };
  function layout(variant,floor){
    if(variant==='aurora'&&floor<=5)return {units:commercial(floor),kind:floor===1?'retail':'office'};
    if(variant==='serenity'&&special[floor])return {units:special[floor],kind:floor===14?'penthouse':'duplex'};
    return null;
  }
  const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const rect=(x,y,w,h,fill='#e9e3d4')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="#8e9888" stroke-width="2"/>`;
  const text=(x,y,s,size=15)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="600" fill="#4c655a">${esc(s)}</text>`;
  const furniture=(x,y)=>`<rect x="${x}" y="${y}" width="38" height="21" rx="8" fill="#c6b8a0"/><circle cx="${x+53}" cy="${y+10}" r="12" fill="#cabfa9"/>`;
  function drawing(variant,floor){
    const config=layout(variant,floor);if(!config)return null;
    const {units,kind}=config;
    const commercialPlan=kind==='retail'||kind==='office';
    let rooms='';
    if(commercialPlan){
      const names=Object.keys(units);
      rooms+=rect(375,300,250,110,'#dce3d9')+text(500,350,'SHARED LOBBY',17)+text(500,380,'LIFTS · STAIR',12);
      names.forEach((letter,i)=>{
        const x=100+i*270,w=258;
        rooms+=`<g class="plan-apartment" data-unit="${letter}" role="button" tabindex="0" aria-label="${esc(units[letter].title)}" aria-pressed="false">`+
          rect(x,95,w,190,i===1?'#eee6d5':'#e8e7da')+rect(x,445,w,205,'#eee8d9')+
          furniture(x+30,145)+furniture(x+38,505)+text(x+w/2,235,units[letter].title,16)+
          text(x+w/2,580,kind==='retail'?'PUBLIC FRONTAGE':'WORKSPACE',13)+
          `<path class="plan-hit" d="M${x} 95H${x+w}V650H${x}Z"/></g>`;
      });
      rooms+=text(500,710,kind==='retail'?'PROMENADE':'LANDSCAPED TERRACE',15);
    }else{
      const bedrooms=[[105,115],[310,115],[515,115],[105,515],[310,515]];
      rooms+=`<g class="plan-apartment" data-unit="A" role="button" tabindex="0" aria-label="${esc(units.A.title)}" aria-pressed="false">`;
      bedrooms.forEach(([x,y],i)=>{rooms+=rect(x,y,188,120,'#eee8d9')+rect(x+56,y+25,80,50,'#c8b89c')+text(x+94,y+102,`BEDROOM ${i+1}`,11)});
      rooms+=rect(105,260,385,220,'#e7e7db')+text(297,362,kind==='penthouse'?'GREAT ROOM':'DOUBLE HEIGHT LIVING',17)+furniture(160,398)+
        rect(510,260,190,220,'#ede5d6')+text(605,360,'KITCHEN & DINING',13)+
        rect(715,115,180,520,'#dce7dc')+text(805,350,kind==='penthouse'?'ROOF GARDEN':'PRIVATE TERRACE',14)+
        rect(105,660,790,36,'#d7e5d8')+text(500,686,'PRIVATE OUTDOOR SPACE',11)+
        '<path class="plan-hit" d="M100 110H900V705H100Z"/></g>';
    }
    return `<svg class="plan-variant" viewBox="0 0 1000 760" role="group" aria-label="${esc(kind)} floor plan"><rect width="1000" height="760" fill="#e8e7dc"/><rect x="72" y="70" width="856" height="640" rx="9" fill="#f4f0e5" stroke="#6d8276" stroke-width="9"/>${rooms}</svg>`;
  }
  return {layout,drawing};
})();
