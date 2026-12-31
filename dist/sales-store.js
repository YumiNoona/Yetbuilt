/* GitHub Pages showcase: browser-local demo data, shared atomically across tabs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.YetbuiltSalesStore=api})(typeof window==='object'?window:globalThis,()=>{
  'use strict';
  const copy=v=>structuredClone(v),now=()=>new Date().toISOString();
  function seed(catalog,model){
    const stamp=now(),data={schema:1,revision:1,inventory:{},palette:Object.fromEntries(Object.entries(model.statuses).map(([key,v])=>[key,v.color])),leads:{},events:[],audit:[]};
    for(const item of catalog)data.inventory[item.id]={...item,status:'available',highlight_color:null,fill_opacity:.2,version:1,updated_at:stamp};
    for(const [floor,status] of [[15,'sold'],[8,'reserved'],[4,'booked']])for(const item of Object.values(data.inventory).filter(r=>r.floor===floor))item.status=status;
    const samples=[['sample-mira','Mira Shah','mira@example.com','+91 00000 00001','new',['09A','12C']],['sample-dev','Dev Mehta','dev@example.com','+91 00000 00002','qualified',['11A']],['sample-sara','Sara Khan','sara@example.com','+91 00000 00003','site_visit',['17B','18A']]];
    samples.forEach(([id,name,email,phone,stage,favorites],i)=>{
      const time=new Date(Date.now()-(i+1)*3600000).toISOString();
      data.leads[id]={id,name,email,phone,stage,favorites:favorites.filter(id=>data.inventory[id]),assigned_to:i===1?'Arjun Rao':'Priya Kapoor',notes:'Fictional visitor for the Aurora showcase.',sample:true,consent_at:time,created_at:time,last_seen:time,version:1};
      data.events.push({id:crypto.randomUUID(),lead_id:id,kind:'unit_view',item_id:favorites[0],created_at:time});
    });
    return data;
  }
  function editInventory(data,request,model,actor='Demo salesperson'){
    const item=data.inventory[request.id];if(!item)throw Error('Unknown Aurora space.');
    if(request.version!==item.version)throw Error('This space changed. Review the latest availability and try again.');
    if(!model.statuses[request.status]||request.status==='mixed')throw Error('Choose an availability.');
    if(request.color!=null&&!model.color(request.color))throw Error('Enter a six-digit highlight color.');
    if(!Number.isFinite(request.opacity)||request.opacity<0||request.opacity>.65)throw Error('Opacity must be between 0 and 65%.');
    const rows=Object.values(data.inventory).filter(row=>item.unit==null?row.floor===item.floor:row.id===item.id||row.id===model.floorId(item.floor));
    const before=copy(rows),stamp=now();
    for(const row of rows){
      if(item.unit!=null&&row.unit==null)continue;
      Object.assign(row,{status:request.status,highlight_color:request.color||null,fill_opacity:request.opacity,version:row.version+1,updated_at:stamp});
    }
    if(item.unit!=null){const floor=data.inventory[model.floorId(item.floor)];floor.status=model.aggregate(Object.values(data.inventory).filter(r=>r.floor===item.floor&&r.unit!=null));floor.version++;floor.updated_at=stamp;}
    const change={id:crypto.randomUUID(),actor,item_id:item.id,kind:'inventory',before,after:copy(rows),created_at:stamp};
    data.audit.unshift(change);data.audit=data.audit.slice(0,100);return change.id;
  }
  function undoInventory(data,id){
    const change=data.audit.find(v=>v.id===id&&v.kind==='inventory');if(!change)throw Error('This change is no longer available to undo.');
    if(change.after.some(row=>data.inventory[row.id]?.version!==row.version))throw Error('A newer update was made. Undo would overwrite it.');
    change.before.forEach(row=>data.inventory[row.id]={...copy(row),version:data.inventory[row.id].version+1,updated_at:now()});
    change.kind='undone';change.undone_at=now();
  }
  function create({catalog,model,indexedDB=globalThis.indexedDB,name='yetbuilt-aurora-demo-v1',channelFactory=key=>typeof BroadcastChannel==='function'?new BroadcastChannel(key):null}={}){
    const listeners=new Set();let dbPromise,channel=channelFactory(name);
    const changed=()=>listeners.forEach(fn=>{try{fn()}catch(error){console.error('Aurora subscription:',error)}});
    if(channel)channel.onmessage=changed;
    function database(){if(!indexedDB)return Promise.reject(Error('Enable browser storage to use the Aurora demo.'));return dbPromise||=new Promise((resolve,reject)=>{const request=indexedDB.open(name,1);request.onupgradeneeded=()=>request.result.createObjectStore('workspace');request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result)};request.onerror=()=>reject(request.error)})}
    async function run(write,operation){
      const db=await database();return new Promise((resolve,reject)=>{
        const tx=db.transaction('workspace',write?'readwrite':'readonly'),store=tx.objectStore('workspace'),request=store.get('aurora');let result;
        request.onsuccess=()=>{try{const data=request.result||seed(catalog,model);result=operation(data);if(write){data.revision++;store.put(data,'aurora')}}catch(error){tx.abort();reject(error)}};
        tx.oncomplete=()=>{if(write){channel?.postMessage({changed:true});changed()}resolve(copy(result))};
        tx.onerror=()=>reject(tx.error||Error('Could not save the demo change.'));
        tx.onabort=()=>reject(tx.error||Error('The demo change was cancelled.'));
      });
    }
    const event=(data,person,kind,item)=>{
      if(!data.inventory[item]&&item!=null)throw Error('Unknown Aurora space.');
      if(data.events.some(v=>v.lead_id===person.id&&v.kind===kind&&v.item_id===item&&Date.now()-Date.parse(v.created_at)<20000))return;
      data.events.unshift({id:crypto.randomUUID(),lead_id:person.id,kind,item_id:item,created_at:now()});data.events=data.events.slice(0,2000);person.last_seen=now();
    };
    return {
      ready:()=>run(true,()=>true),snapshot:()=>run(false,data=>data),subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},
      updateInventory:request=>run(true,data=>editInventory(data,request,model)),undoInventory:id=>run(true,data=>undoInventory(data,id)),
      setPalette:(status,color)=>run(true,data=>{if(!model.statuses[status]||!model.color(color))throw Error('Choose a valid preset color.');data.palette[status]=color;data.audit.unshift({id:crypto.randomUUID(),kind:'palette',actor:'Demo salesperson',item_id:status,created_at:now()})}),
      updateLead:request=>run(true,data=>{const person=data.leads[request.id];if(!person||request.version!==person.version)throw Error('This lead changed. Reopen the latest details.');if(!['new','contacted','qualified','site_visit','won','lost'].includes(request.stage))throw Error('Choose a lead stage.');    const due=request.follow_up??person.follow_up??'';
    if(due!==''&&(typeof due!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))throw Error('Choose a valid follow-up date.');
    person.follow_up=due;
    person.stage=request.stage;person.assigned_to=String(request.assigned_to||'').slice(0,80);person.notes=String(request.notes||'').slice(0,4000);person.version++;}),
      register:(id,details,favorites)=>run(true,data=>{
        const contact=model.contact(details),previous=data.leads[id],stamp=now();
        if(!previous&&Object.keys(data.leads).length>=200)throw Error('The demo workspace is full. Reset the demo to start again.');
        const person=data.leads[id]={...previous,...contact,id,stage:previous?.stage||'new',assigned_to:previous?.assigned_to||'',notes:previous?.notes||'',favorites:[...new Set(favorites||[])].filter(key=>data.inventory[key]?.kind==='residence'&&data.inventory[key]?.unit!=null),sample:false,consent_at:stamp,created_at:previous?.created_at||stamp,last_seen:stamp,version:(previous?.version||0)+1};
        event(data,person,'contact_request',null);return person;
      }),
      record:(id,kind,item)=>run(true,data=>{const person=data.leads[id];if(!person?.consent_at)return false;if(!['floor_view','unit_view'].includes(kind))throw Error('Unknown activity.');event(data,person,kind,item);return true}),
      favorite:(id,item,saved)=>run(true,data=>{const person=data.leads[id];if(!person?.consent_at)return false;if(data.inventory[item]?.kind!=='residence'||!data.inventory[item]?.unit)throw Error('Choose a residence.');const exists=person.favorites.includes(item);if(exists===saved)return true;person.favorites=saved?[...person.favorites,item]:person.favorites.filter(v=>v!==item);person.version++;event(data,person,saved?'favorite_added':'favorite_removed',item);return true}),
      withdraw:id=>run(true,data=>{delete data.leads[id];data.events=data.events.filter(v=>v.lead_id!==id)}),
      importAppearance:payload=>run(true,data=>{
        if(payload?.format!=='yetbuilt-aurora-appearance'||payload.version!==1||!Array.isArray(payload.palette)||!Array.isArray(payload.items)||payload.items.length>109)throw Error('Choose an Aurora appearance preset exported from Studio.');
        for(const preset of payload.palette){if(!model.statuses[preset.status]||!model.color(preset.color))throw Error('The preset contains an invalid color.');data.palette[preset.status]=preset.color;}
        for(const request of payload.items){const row=data.inventory[request.id];if(!row)throw Error('The preset references an unknown Aurora space.');editInventory(data,{...request,version:row.version},model,'Studio preset');}
      }),
      reset:()=>run(true,data=>{const fresh=seed(catalog,model);for(const key of Object.keys(data))delete data[key];Object.assign(data,fresh)}),
      close:async()=>{channel?.close();(await database()).close()}
    };
  }
  return {create,seed,editInventory,undoInventory};
});
