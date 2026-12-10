/* Shared rules for the Aurora sales pilot. No personal data belongs in inventory. */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.YetbuiltSalesModel=model})(typeof window==='object'?window:globalThis,()=>{
  'use strict';
  const statuses={available:{label:'Available',color:'#45c79a'},reserved:{label:'Reserved',color:'#e9b85d'},booked:{label:'Booked',color:'#ad97ea'},sold:{label:'Sold',color:'#e98992'},on_hold:{label:'On hold',color:'#79b8ec'},mixed:{label:'Mixed availability',color:'#a6b8c8'}};
  const color=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:null;
  const floorId=floor=>'F'+String(floor).padStart(2,'0');
  const unitId=(floor,unit)=>String(floor).padStart(2,'0')+unit;
  function aggregate(rows){if(!rows.length)return 'available';const values=new Set(rows.map(r=>r.status));return values.size===1?rows[0].status:'mixed'}
  function appearance(row,palette={}){const preset=statuses[row?.status]||statuses.available;return {label:preset.label,color:color(row?.highlight_color)||color(palette[row?.status])||preset.color,opacity:Number.isFinite(row?.fill_opacity)?Math.max(0,Math.min(.65,row.fill_opacity)):.2}}
  function contact(value){const name=String(value.name||'').trim(),email=String(value.email||'').trim().toLowerCase(),phone=String(value.phone||'').trim();if(name.length<2||name.length>80)throw Error('Enter your name.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>160)throw Error('Enter a valid email address.');if(!/^\+?[0-9 ()-]{7,24}$/.test(phone)||phone.replace(/\D/g,'').length<7)throw Error('Enter a valid phone number.');if(value.consent!==true)throw Error('Please agree to share these details with the sales team.');return {name,email,phone,consent:true}}
  return {statuses,color,floorId,unitId,aggregate,appearance,contact};
});
