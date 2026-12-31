import model from '../dist/sales-model.js';
import store from '../dist/sales-store.js';
import catalog from './catalog.json' with {type:'json'};
export {model, catalog};
export function initialData() {
  const data=store.seed(catalog,model);
  data.leads={};data.events=[];data.audit=[];
  for(const row of Object.values(data.inventory))row.status='available';
  return data;
}
export function visibleData(data,identity) {
  if(identity?.role==='staff')return data;
  const source=identity?.role==='visitor'?data.leads[identity.sub]:null;
  const person=source?Object.fromEntries(['id','name','email','phone','favorites','consent_at','activity_details'].map(key=>[key,source[key]])):null;
  return {schema:1,revision:data.revision,inventory:data.inventory,palette:data.palette,leads:person?{[person.id]:person}:{},events:[],audit:[]};
}
const viewKinds=new Set(['floor_view','unit_view','unit_select']);
const maxViewDuration=4*60*60*1000;

function visitorEnvironment(headers,tabletHint) {
  const agent=headers?.get('User-Agent')||'';
  const browser=[
    [/Edg(?:A|iOS)?\//i,'Edge'],[/OPR\/|Opera/i,'Opera'],[/SamsungBrowser\//i,'Samsung Internet'],
    [/Firefox\/|FxiOS\//i,'Firefox'],[/Chrome\/|CriOS\//i,'Chrome'],[/Safari\//i,'Safari']
  ].find(([pattern])=>pattern.test(agent))?.[1]||'Other';
  const tablet=/iPad|Android(?!.*Mobile)/i.test(agent)||tabletHint===true&&/Macintosh/.test(agent);
  const phone=!tablet&&(/Mobile|iPhone|iPod|Windows Phone/i.test(agent)||headers?.get('Sec-CH-UA-Mobile')==='?1');
  const os=/iPad|iPhone|iPod/i.test(agent)||tablet&&/Macintosh/.test(agent)?'iOS':
    /Android/i.test(agent)?'Android':/Windows/i.test(agent)?'Windows':/CrOS/i.test(agent)?'ChromeOS':
      /Macintosh/i.test(agent)?'macOS':/Linux/i.test(agent)?'Linux':null;
  const device=tablet?'Tablet':phone?'Phone':os?'Desktop':'Other';
  return {browser,device,os};
}

function activity(data,person,kind,item,details) {
  if(item!=null&&!Object.hasOwn(data.inventory,item))throw Error('Unknown Aurora space.');
  if(kind==='floor_view'&&data.inventory[item]?.kind!=='floor'||['unit_view','unit_select'].includes(kind)&&!data.inventory[item]?.unit)throw Error('Choose a valid space.');
  if(!details&&data.events.some(e=>e.lead_id===person.id&&e.kind===kind&&e.item_id===item&&Date.now()-Date.parse(e.created_at)<20000))return;
  const stamp=new Date().toISOString();
  data.events.unshift({id:crypto.randomUUID(),lead_id:person.id,kind,item_id:item,created_at:stamp,...details});
  data.events=data.events.slice(0,2000);person.last_seen=stamp;
}

function recordView(data,person,args,headers) {
  const {kind,item,view_id,duration_ms}=args;
  if(!viewKinds.has(kind))throw Error('Unknown activity.');
  if(view_id===undefined&&kind!=='unit_select'){
    activity(data,person,kind,item);
    return;
  }
  if(!person.activity_details)throw Object.assign(Error('Activity details require consent.'),{status:403});
  if(typeof view_id!=='string'||!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(view_id)||
    !Number.isInteger(duration_ms)||duration_ms<0||duration_ms>maxViewDuration)throw Error('Invalid view activity.');
  const previous=data.events.find(event=>event.lead_id===person.id&&event.view_id===view_id);
  if(!previous){
    activity(data,person,kind,item,{view_id,duration_ms,...visitorEnvironment(headers,args.tablet)});
    return;
  }
  if(previous.kind!==kind||previous.item_id!==item)throw Object.assign(Error('View activity has changed.'),{status:409});
  if(previous.duration_ms<duration_ms){
    previous.duration_ms=duration_ms;
    person.last_seen=new Date().toISOString();
  }
}

export function mutate(data,command,args,identity,headers) {
  if(!identity)throw Object.assign(Error('Sign in to continue.'),{status:401});
  const staff=identity.role==='staff';
  if(['inventory','undo','palette','lead','appearance'].includes(command)&&!staff)throw Object.assign(Error('Salesperson access required.'),{status:403});
  if(command==='inventory')return store.editInventory(data,args,model,identity.name);
  if(command==='undo')return store.undoInventory(data,args.id);
  if(command==='palette'){
    if(!model.statuses[args.status]||!model.color(args.color))throw Error('Choose a valid preset colour.');
    data.palette[args.status]=args.color;
    data.audit.unshift({id:crypto.randomUUID(),kind:'palette',actor:identity.name,item_id:args.status,created_at:new Date().toISOString()});data.audit=data.audit.slice(0,100);return;
  }
  if(command==='lead'){
    const person=data.leads[args.id];
    if(!person||person.version!==args.version)throw Object.assign(Error('This lead changed. Reopen its latest details.'),{status:409});
    if(!['new','contacted','qualified','site_visit','won','lost'].includes(args.stage))throw Error('Choose a lead stage.');
        const due=args.follow_up??person.follow_up??'';
    if(due!==''&&(typeof due!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))throw Error('Choose a valid follow-up date.');
    person.follow_up=due;
    Object.assign(person,{stage:args.stage,assigned_to:String(args.assigned_to||'').slice(0,80),notes:String(args.notes||'').slice(0,4000),version:person.version+1});return;
  }
  if(command==='appearance'){
    if(args?.format!=='yetbuilt-aurora-appearance'||args.version!==1||!Array.isArray(args.palette)||!Array.isArray(args.items)||args.items.length>catalog.length||args.palette.length>12)throw Error('Choose a Studio Aurora preset.');
    for(const item of args.palette){if(!model.statuses[item.status]||!model.color(item.color))throw Error('Invalid preset colour.');data.palette[item.status]=item.color;}
    for(const request of args.items){const row=data.inventory[request.id];if(!row)throw Error('Unknown Aurora space.');store.editInventory(data,{...request,version:row.version},model,identity.name);}return;
  }
  if(identity.role!=='visitor')throw Object.assign(Error('Visitor access required.'),{status:403});
  const id=identity.sub;
  if(command==='register'){
    const contact=model.contact(args.details||{}),previous=data.leads[id],stamp=new Date().toISOString();
    if(!previous&&Object.keys(data.leads).length>=1000)throw Error('Contact capacity reached. Please contact the sales office.');
    const favorites=Array.isArray(args.favorites)?args.favorites:[];
    const person=data.leads[id]={...previous,...contact,id,stage:previous?.stage||'new',assigned_to:previous?.assigned_to||'',notes:previous?.notes||'',favorites:[...new Set(favorites)].filter(key=>data.inventory[key]?.kind==='residence'&&data.inventory[key].unit),sample:false,consent_at:stamp,activity_details:args.details?.activity_details===true||previous?.activity_details===true,created_at:previous?.created_at||stamp,last_seen:stamp,version:(previous?.version||0)+1};
    activity(data,person,'contact_request',null);return person;
  }
  const person=data.leads[id];
  if(command==='withdraw'){delete data.leads[id];data.events=data.events.filter(e=>e.lead_id!==id);return}
  if(!person?.consent_at)throw Object.assign(Error('Share contact details before recording activity.'),{status:401});
  if(command==='record'){
    recordView(data,person,args,headers);
    return true;
  }
  if(command==='favorite'){
    if(data.inventory[args.item]?.kind!=='residence'||typeof args.saved!=='boolean')throw Error('Choose a residence.');
    if(person.favorites.includes(args.item)===args.saved)return true;
    person.favorites=args.saved?[...person.favorites,args.item]:person.favorites.filter(id=>id!==args.item);person.version++;
    activity(data,person,args.saved?'favorite_added':'favorite_removed',args.item);return true;
  }
  throw Error('Unknown sales action.');
}
