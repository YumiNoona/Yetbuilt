'use strict';
(() => {
  const model=YetbuiltSalesModel,store=YetbuiltLiveSales.create();
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const enabled=()=>state.variant==='aurora'&&!window.YetbuiltReturn&&['tower','plan','unit'].includes(state.view);
  let data,soldByFloor=new Map(),frame=0,drag=null,visit=null,selected=null;
  let visitor=stored('yetbuilt.aurora.visitor',{id:null,consented:false});
  function appearance(record){
    const value=model.appearance(record,data.palette);
    const sold=record?.status==='mixed'&&!record.unit?soldByFloor.get(record.floor):0;
    return sold?{...value,label:sold+' sold',color:data.palette.sold}:value;
  }
  function badge(parent,record){
    if(!parent||!record)return;let tag=parent.querySelector(':scope > .sales-status');if(!tag){tag=document.createElement('span');tag.className='sales-status';parent.append(tag)}
    const a=appearance(record);tag.textContent=a.label;tag.style.setProperty('--sales-color',a.color);
  }
  function paint(){
    frame=0;const on=enabled();stage.dataset.salesPilot=on?'aurora':'';
    syncVisit();
    if(!on){document.querySelector('#mobile-floor-tag')?.remove();stage.classList.remove('has-floor-scrubber');return}
    if(!data)return;
    const record=data.inventory[state.view==='tower'?model.floorId(state.floor):homeId()];
    for(const path of visual.querySelectorAll('.tower-hit')){
      const row=data.inventory[model.floorId(Number(path.dataset.floor))];
      if(!row)continue;
      const a=appearance(row);
      path.style.setProperty('--sales-highlight',a.color);
      path.style.setProperty('--sales-opacity',a.opacity);
      path.dataset.availability=row.status;
      path.setAttribute('aria-label','Open floor '+row.floor+' · '+a.label);
    }
    for(const group of visual.querySelectorAll('.plan-apartment[data-unit]')){const row=data.inventory[model.unitId(state.floor,group.dataset.unit)];if(!row)continue;const a=model.appearance(row,data.palette);group.style.setProperty('--sales-highlight',a.color);group.style.setProperty('--sales-opacity',a.opacity);group.dataset.availability=row.status;group.setAttribute('aria-label',row.title+' · '+a.label)}
    for(const button of inspector.querySelectorAll('.unit-option')){
      const row=data.inventory[model.unitId(state.floor,button.dataset.selectUnit)];
      badge(button.querySelector('.home-name')||button,row);
      if(row)button.setAttribute('aria-label','Select '+row.title+' · '+appearance(row).label);
    }
    let holder=inspector.querySelector('#sales-selected-status');if(!holder){holder=document.createElement('div');holder.id='sales-selected-status';const before=inspector.querySelector('#floor-preview,.home-list-label,.res-config');if(before)before.before(holder);else inspector.append(holder)}badge(holder,record);
    for(const button of inspector.querySelectorAll('[data-pick-scene-floor]')){
      const floor=Number(button.dataset.pickSceneFloor);
      const row=data.inventory[model.floorId(floor)];
      if(!row)continue;
      const status=appearance(row);
      button.style.setProperty('--sales-color',status.color);
      button.dataset.availability=row.status;
      button.setAttribute('aria-label','Select floor '+pad(floor)+' · '+status.label);
    }
    const callout=visual.querySelector('#callout');if(callout){
      const a=appearance(record),rect=callout.querySelector('rect'),width=Math.ceil(82+a.label.length*6.2),resized=Number(rect.getAttribute('width'))!==width;
      rect.setAttribute('width',String(width));rect.setAttribute('stroke',a.color);rect.setAttribute('fill','#132b32');rect.setAttribute('fill-opacity','.97');rect.setAttribute('stroke-opacity','1');
      callout.style.setProperty('--sales-color',a.color);callout.parentNode.style.setProperty('--sales-color',a.color);callout.querySelector('text').setAttribute('x','24');
      let label=callout.querySelector('.sales-callout-status');if(!label){
        const svg=(name,attrs)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);callout.append(node);return node};
        svg('path',{class:'sales-callout-divider',d:'M45 9V26'});svg('circle',{class:'sales-callout-dot',cx:'58',cy:'17.5',r:'3.5'});
        label=svg('text',{class:'sales-callout-status',x:'69',y:'22','text-anchor':'start',fill:'#f4fff9'});
      }
      label.textContent=a.label;if(resized)markFloor();
    }
    if(state.view==='unit'){
      let contact=inspector.querySelector('[data-pilot-contact]');
      if(!contact){
        contact=document.createElement('button');
        contact.type='button';
        contact.className='sales-contact-action';
        contact.dataset.pilotContact='';
        contact.innerHTML=icon('mail')+'<span></span>';
        inspector.append(contact);
      }
      contact.querySelector('span').textContent=visitor.consented&&data.leads[visitor.id]?'Your contact details':'Contact sales';
    }
    paintScrubber(record);
  }
  function refresh(){if(!frame)frame=requestAnimationFrame(paint)}
  async function snapshot(){
    try{
      const next=await store.snapshot();
      if(data&&next.revision<data.revision)return;
      data=next;
      soldByFloor=new Map();
      for(const row of Object.values(data.inventory)){
        if(row.unit&&row.status==='sold')soldByFloor.set(row.floor,(soldByFloor.get(row.floor)||0)+1);
      }
      refresh();
    }catch(e){console.error('Aurora live inventory:',e.message)}
  }
  function saveVisit(view,keepalive=false){
    const duration=Math.min(4*60*60*1000,Math.round(view.elapsed+(view.since===null?0:performance.now()-view.since)));
    const next=view.detailed?duration:0;
    if(next<=view.sent)return;
    const previous=view.sent;
    view.sent=next;
    const report={kind:view.kind,item:view.item};
    if(view.detailed)Object.assign(report,{view_id:view.id,duration_ms:duration,tablet:navigator.maxTouchPoints>1});
    store.record(report,keepalive).catch(()=>{
      if(view.sent===next)view.sent=previous;
    });
  }
  function pauseVisit(){
    if(!visit||visit.since===null)return;
    visit.elapsed+=performance.now()-visit.since;
    visit.since=null;
    saveVisit(visit,true);
  }
  function syncVisit(){
    const person=visitor.consented?data?.leads[visitor.id]:null;
    const inPlan=enabled()&&state.view==='plan';
    const inUnit=enabled()&&state.view==='unit';
    if(!inPlan||selected?.floor!==state.floor)selected=null;
    if(visit&&visit.person!==person?.id)visit=null;
    if(!person||!inPlan&&!inUnit){pauseVisit();visit=null;return}
    const detailed=person.activity_details===true;
    const selection=inPlan&&detailed?selected:null;
    const kind=inUnit?'unit_view':selection?'unit_select':'floor_view';
    const item=inUnit?homeId():selection?.item||model.floorId(state.floor);
    if(visit&&(visit.kind!==kind||visit.item!==item||visit.detailed!==detailed)){
      pauseVisit();visit=null;
    }
    if(document.hidden){pauseVisit();return}
    if(!visit){
      visit={kind,item,person:person.id,id:crypto.randomUUID(),detailed,elapsed:0,since:performance.now(),sent:-1};
      saveVisit(visit);
    }else if(visit.since===null)visit.since=performance.now();
  }
  const selectUnit=()=>{
    if(!enabled()||state.view!=='plan')return;
    selected={floor:state.floor,item:homeId()};
    syncVisit();
  };
  function paintScrubber(record){
    const touch=matchMedia('(pointer:coarse)').matches||innerWidth<=820;
    let tag=visual.querySelector('#mobile-floor-tag');
    if(!touch||state.view!=='tower'){tag?.remove();stage.classList.remove('has-floor-scrubber');return}
    stage.classList.add('has-floor-scrubber');
    if(!tag){
      tag=document.createElement('button');tag.id='mobile-floor-tag';tag.type='button';tag.setAttribute('role','slider');tag.setAttribute('aria-label','Floor preview. Drag up or down to change floors.');tag.setAttribute('aria-orientation','vertical');tag.setAttribute('aria-valuemin','1');tag.setAttribute('aria-valuemax','20');
      tag.innerHTML='<span class="scrubber-dot"></span><strong></strong><span class="scrubber-availability"></span><svg viewBox="0 0 16 22" aria-hidden="true"><path d="m4 7 4-4 4 4M4 15l4 4 4-4"/></svg>';
      visual.append(tag);
      tag.addEventListener('pointerdown',e=>{if(e.button!==0)return;const hit=visual.querySelector('.tower-hit.selected').getBoundingClientRect();drag={id:e.pointerId,startY:e.clientY,centerY:hit.top+hit.height/2};tag.classList.add('is-dragging');tag.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation()});
      tag.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();const y=drag.centerY+e.clientY-drag.startY,closest=Array.from(visual.querySelectorAll('.tower-hit')).map(hit=>{const r=hit.getBoundingClientRect();return {floor:Number(hit.dataset.floor),distance:Math.abs(y-r.top-r.height/2)}}).sort((a,b)=>a.distance-b.distance)[0];if(closest)setFloor(closest.floor)});
      const stop=e=>{if(drag?.id!==e.pointerId)return;drag=null;tag.classList.remove('is-dragging');if(tag.hasPointerCapture(e.pointerId))tag.releasePointerCapture(e.pointerId)};
      tag.addEventListener('pointerup',stop);tag.addEventListener('pointercancel',stop);tag.addEventListener('lostpointercapture',()=>{drag=null;tag.classList.remove('is-dragging')});
      tag.addEventListener('keydown',e=>{const moves={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1};if(moves[e.key]){e.preventDefault();setFloor(Math.max(1,Math.min(20,state.floor+moves[e.key])))}else if(e.key==='Home'||e.key==='End'){e.preventDefault();setFloor(e.key==='Home'?1:20)}else if(e.key==='Enter'){e.preventDefault();window.YetbuiltCamera?.toFloor(state.floor)||route('plan',state.floor)}});
      tag.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
    }
    const callout=visual.querySelector('#callout').getBoundingClientRect(),rect=visual.getBoundingClientRect(),a=appearance(record);
    tag.querySelector('strong').textContent=pad(state.floor);tag.querySelector('.scrubber-availability').textContent=a.label;tag.setAttribute('aria-valuenow',String(state.floor));tag.setAttribute('aria-valuetext','Floor '+state.floor+' · '+a.label);tag.style.setProperty('--sales-color',a.color);
    tag.style.left=Math.max(8,Math.min(rect.width-tag.offsetWidth-8,callout.left-rect.left))+'px';tag.style.top=Math.max(8,Math.min(rect.height-54,callout.top-rect.top-5))+'px';
  }
  function showContact(){
    const person=visitor.consented?data.leads[visitor.id]:null;
    const form='<p class="sales-dialog-note">Share your details and shortlist with the Aurora sales team.</p><form id="sales-contact-form"><label>Name<input name="name" autocomplete="name" maxlength="80" required value="'+escape(person?.name||'')+'" placeholder="Your name"></label><div class="sales-contact-pair"><label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="24" required value="'+escape(person?.phone||'')+'" placeholder="Phone number"></label><label>Email<input name="email" type="email" autocomplete="email" maxlength="160" required value="'+escape(person?.email||'')+'" placeholder="you@example.com"></label></div><label class="sales-consent"><input name="consent" type="checkbox" required '+(person?.activity_details?'checked':'')+'>Share my contact details, Aurora activity, viewing times, browser, device and favourites with the sales team.</label><p id="sales-contact-error" role="alert" hidden></p><div class="sales-form-actions"><button type="button" data-pilot-sample>Use sample visitor</button><button type="submit" class="primary">'+(person?'Update details':'Share details')+'</button></div>'+(person?'<button type="button" class="sales-withdraw" data-pilot-withdraw>Remove my contact and activity</button>':'')+'</form>';
    showDialog(person?'Your demo details':'Contact Aurora sales',form,'sales-contact');
    $('#sales-contact-form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;const values=new FormData(e.target);try{const id=visitor.id||crypto.randomUUID();const registered=await store.register(id,{name:values.get('name'),phone:values.get('phone'),email:values.get('email'),consent:values.get('consent')==='on',activity_details:true},saved);visitor={id:registered.id,consented:true};persist('yetbuilt.aurora.visitor',visitor);await snapshot();showDialog('Shared with Aurora sales','<p class="sales-dialog-note">Your saved homes and next viewed spaces are shared with the Aurora sales team.</p>','sales-success');refresh()}catch(error){const el=$('#sales-contact-error');el.textContent=error.message;el.hidden=false}finally{button.disabled=false}};
  }
  document.addEventListener('click',async e=>{
    if(!enabled())return;const target=e.target.closest('button');if(!target)return;
    if(target.hasAttribute('data-pilot-contact')&&data){showContact();return}
    if(target.hasAttribute('data-pilot-sample')){const form=$('#sales-contact-form');form.elements.name.value='Alex Morgan';form.elements.phone.value='+91 00000 00004';form.elements.email.value='alex@example.com';return}
    if(target.hasAttribute('data-pilot-withdraw')){try{await store.withdraw(visitor.id);visitor={id:null,consented:false};persist('yetbuilt.aurora.visitor',visitor);visit=null;selected=null;modal.close();refresh();$('#notice').textContent='Your contact and activity were removed. Favourites remain on this device.'}catch(error){$('#sales-contact-error').textContent=error.message;$('#sales-contact-error').hidden=false}}
  });
  window.addEventListener('yetbuilt:favorite',e=>{if(e.detail.variant!=='aurora')return;refresh();if(visitor.consented)store.favorite(visitor.id,e.detail.id,e.detail.favorite).catch(error=>console.error(error.message))});
  window.addEventListener('storage',e=>{if(e.key==='yetbuilt.aurora.visitor'){visitor=stored(e.key,{id:null,consented:false});refresh()}});
  window.addEventListener('hashchange',()=>{selected=null;refresh()});window.addEventListener('resize',refresh);
  document.addEventListener('visibilitychange',syncVisit);
  window.addEventListener('pagehide',pauseVisit);
  window.addEventListener('pageshow',syncVisit);
  window.addEventListener('online',()=>{if(visit?.since!=null)saveVisit(visit)});
  setInterval(()=>{if(visit?.since!=null&&!document.hidden)saveVisit(visit)},30000);
  window.YetbuiltAuroraPilot={refresh,selectUnit};
  store.subscribe(snapshot);store.ready().then(snapshot).catch(error=>console.error('Aurora demo:',error.message));
})();
