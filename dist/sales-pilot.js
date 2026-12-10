'use strict';
(() => {
  const model=YetbuiltSalesModel,store=YetbuiltLiveSales.create();
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const enabled=()=>state.variant==='aurora'&&!window.YetbuiltReturn&&['tower','plan','unit'].includes(state.view);
  let data,frame=0,trackTimer,lastView='',drag=null;
  let visitor=stored('yetbuilt.aurora.visitor',{id:null,consented:false});
  const tools=document.createElement('div');tools.className='sales-visitor-tools glass';tools.hidden=true;
  tools.innerHTML='<span class="sales-demo-label">Aurora demo</span><button data-pilot-favorites aria-label="Open Aurora favourites">'+icon('bookmark')+'<span>Favourites</span><small id="sales-favorite-count">0</small></button><button data-pilot-contact>'+icon('mail')+'<span>Contact sales</span></button><a href="crm.html" target="_blank" rel="noopener">Sales workspace '+icon('external')+'</a>';
  stage.append(tools);
  function badge(parent,record){
    if(!parent||!record)return;let tag=parent.querySelector(':scope > .sales-status');if(!tag){tag=document.createElement('span');tag.className='sales-status';parent.append(tag)}
    const a=model.appearance(record,data.palette);tag.textContent=a.label;tag.style.setProperty('--sales-color',a.color);
  }
  function paint(){
    frame=0;const on=enabled();tools.hidden=!on;stage.dataset.salesPilot=on?'aurora':'';
    if(!on){document.querySelector('#mobile-floor-tag')?.remove();stage.classList.remove('has-floor-scrubber');return}
    tools.querySelector('.sales-demo-label').textContent=store.connection()==='live'?'Aurora live':'Reconnecting';
    $('#sales-favorite-count').textContent=saved.length;
    tools.querySelector('[data-pilot-contact] span').textContent=visitor.consented&&data?.leads[visitor.id]?'Your details':'Contact sales';
    if(!data)return;
    const record=data.inventory[state.view==='unit'?homeId():model.floorId(state.floor)];
    for(const path of visual.querySelectorAll('.tower-hit')){const row=data.inventory[model.floorId(Number(path.dataset.floor))],a=model.appearance(row,data.palette);path.style.setProperty('--sales-highlight',a.color);path.style.setProperty('--sales-opacity',a.opacity);path.dataset.availability=row.status;path.setAttribute('aria-label','Open floor '+row.floor+' · '+a.label)}
    for(const group of visual.querySelectorAll('.plan-apartment[data-unit]')){const row=data.inventory[model.unitId(state.floor,group.dataset.unit)];if(!row)continue;const a=model.appearance(row,data.palette);group.style.setProperty('--sales-highlight',a.color);group.style.setProperty('--sales-opacity',a.opacity);group.dataset.availability=row.status;group.setAttribute('aria-label',row.title+' · '+a.label)}
    for(const button of inspector.querySelectorAll('.unit-option'))badge(button.querySelector('.home-name')||button,data.inventory[model.unitId(state.floor,button.dataset.selectUnit)]);
    let holder=inspector.querySelector('#sales-selected-status');if(!holder){holder=document.createElement('div');holder.id='sales-selected-status';const before=inspector.querySelector('#floor-preview,.home-list-label,.res-config');if(before)before.before(holder);else inspector.append(holder)}badge(holder,record);
    for(const button of inspector.querySelectorAll('[data-pick-scene-floor]')){const row=data.inventory[model.floorId(Number(button.dataset.pickSceneFloor))];button.style.setProperty('--sales-color',model.appearance(row,data.palette).color);button.dataset.availability=row.status}
    const callout=visual.querySelector('#callout');if(callout){const a=model.appearance(record,data.palette);callout.querySelector('rect').setAttribute('stroke',a.color);let dot=callout.querySelector('.sales-callout-dot');if(!dot){dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('class','sales-callout-dot');dot.setAttribute('cx','10');dot.setAttribute('cy','17.5');dot.setAttribute('r','2.7');callout.append(dot)}dot.setAttribute('fill',a.color);callout.querySelector('text').setAttribute('x','35')}
    if(modal.open&&modal.dataset.kind==='sales-favorites')paintFavorites();
    paintScrubber(record);track();
  }
  function refresh(){if(!frame)frame=requestAnimationFrame(paint)}
  async function snapshot(){try{data=await store.snapshot();refresh()}catch(e){console.error('Aurora demo storage:',e.message)}}
  function track(){
    if(!visitor.consented||!data.leads[visitor.id])return;
    const kind=state.view==='unit'?'unit_view':'floor_view',item=kind==='unit_view'?homeId():model.floorId(state.floor),key=kind+':'+item;
    if(key===lastView)return;clearTimeout(trackTimer);
    trackTimer=setTimeout(()=>{if(!enabled()||!visitor.consented)return;lastView=key;store.record(visitor.id,kind,item).catch(e=>console.error(e.message))},700);
  }
  function paintScrubber(record){
    const touch=matchMedia('(pointer:coarse)').matches||innerWidth<=820;
    let tag=visual.querySelector('#mobile-floor-tag');
    if(!touch||state.view!=='tower'){tag?.remove();stage.classList.remove('has-floor-scrubber');return}
    stage.classList.add('has-floor-scrubber');
    if(!tag){
      tag=document.createElement('button');tag.id='mobile-floor-tag';tag.type='button';tag.setAttribute('role','slider');tag.setAttribute('aria-label','Floor preview. Drag up or down to change floors.');tag.setAttribute('aria-orientation','vertical');tag.setAttribute('aria-valuemin','1');tag.setAttribute('aria-valuemax','20');
      tag.innerHTML='<span class="scrubber-dot"></span><strong></strong><svg viewBox="0 0 16 22" aria-hidden="true"><path d="m4 7 4-4 4 4M4 15l4 4 4-4"/></svg>';
      visual.append(tag);
      tag.addEventListener('pointerdown',e=>{if(e.button!==0)return;const hit=visual.querySelector('.tower-hit.selected').getBoundingClientRect();drag={id:e.pointerId,startY:e.clientY,centerY:hit.top+hit.height/2};tag.classList.add('is-dragging');tag.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation()});
      tag.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();const y=drag.centerY+e.clientY-drag.startY,closest=Array.from(visual.querySelectorAll('.tower-hit')).map(hit=>{const r=hit.getBoundingClientRect();return {floor:Number(hit.dataset.floor),distance:Math.abs(y-r.top-r.height/2)}}).sort((a,b)=>a.distance-b.distance)[0];if(closest)setFloor(closest.floor)});
      const stop=e=>{if(drag?.id!==e.pointerId)return;drag=null;tag.classList.remove('is-dragging');if(tag.hasPointerCapture(e.pointerId))tag.releasePointerCapture(e.pointerId)};
      tag.addEventListener('pointerup',stop);tag.addEventListener('pointercancel',stop);tag.addEventListener('lostpointercapture',()=>{drag=null;tag.classList.remove('is-dragging')});
      tag.addEventListener('keydown',e=>{const moves={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1};if(moves[e.key]){e.preventDefault();setFloor(Math.max(1,Math.min(20,state.floor+moves[e.key])))}else if(e.key==='Home'||e.key==='End'){e.preventDefault();setFloor(e.key==='Home'?1:20)}else if(e.key==='Enter'){e.preventDefault();window.YetbuiltCamera?.toFloor(state.floor)||route('plan',state.floor)}});
      tag.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
    }
    const callout=visual.querySelector('#callout').getBoundingClientRect(),rect=visual.getBoundingClientRect(),a=model.appearance(record,data.palette);
    tag.querySelector('strong').textContent=pad(state.floor);tag.setAttribute('aria-valuenow',String(state.floor));tag.setAttribute('aria-valuetext','Floor '+state.floor+' · '+a.label);tag.style.setProperty('--sales-color',a.color);
    tag.style.left=Math.max(8,Math.min(rect.width-83,callout.left-rect.left))+'px';tag.style.top=Math.max(8,Math.min(rect.height-54,callout.top-rect.top-5))+'px';
  }
  function showFavorites(){showDialog('Your Aurora favourites','<p class="sales-dialog-note">Saved on this device. Share sample contact details to show them in the demo CRM.</p><div id="sales-favorites-list"></div><button class="primary sales-contact-cta" data-pilot-contact>Share with the sales demo</button>','sales-favorites');paintFavorites()}
  function paintFavorites(){const list=$('#sales-favorites-list');if(!list)return;list.innerHTML=saved.length?saved.filter(id=>data.inventory[id]?.kind==='residence').map(id=>{const row=data.inventory[id],a=model.appearance(row,data.palette);return '<div class="sales-favorite-row"><button data-pilot-open="'+id+'"><strong>'+escape(row.title)+'</strong><small>'+row.bhk+' BHK · '+area(row.carpet)+'</small><span class="sales-status" style="--sales-color:'+a.color+'">'+a.label+'</span></button><button class="sales-remove" data-pilot-remove="'+id+'" aria-label="Remove '+id+' from favourites">'+icon('close')+'</button></div>'}).join(''):'<p class="sales-empty">No favourite homes yet. Use the bookmark in a residence to save it here.</p>'}
  function showContact(){
    const person=visitor.consented?data.leads[visitor.id]:null;
    const form='<p class="sales-dialog-note">Share your details and shortlist with the Aurora sales team.</p><form id="sales-contact-form"><label>Name<input name="name" autocomplete="name" maxlength="80" required value="'+escape(person?.name||'')+'" placeholder="Your name"></label><div class="sales-contact-pair"><label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="24" required value="'+escape(person?.phone||'')+'" placeholder="Phone number"></label><label>Email<input name="email" type="email" autocomplete="email" maxlength="160" required value="'+escape(person?.email||'')+'" placeholder="you@example.com"></label></div><label class="sales-consent"><input name="consent" type="checkbox" required '+(person?'checked':'')+'>Share my contact details, viewed spaces and favourites with the Aurora sales team.</label><p id="sales-contact-error" role="alert" hidden></p><div class="sales-form-actions"><button type="button" data-pilot-sample>Use sample visitor</button><button type="submit" class="primary">'+(person?'Update details':'Share details')+'</button></div>'+(person?'<button type="button" class="sales-withdraw" data-pilot-withdraw>Remove my contact and activity</button>':'')+'</form>';
    showDialog(person?'Your demo details':'Contact Aurora sales',form,'sales-contact');
    $('#sales-contact-form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;const values=new FormData(e.target);try{const id=visitor.id||crypto.randomUUID();const registered=await store.register(id,{name:values.get('name'),phone:values.get('phone'),email:values.get('email'),consent:values.get('consent')==='on'},saved);visitor={id:registered.id,consented:true};persist('yetbuilt.aurora.visitor',visitor);lastView='';await snapshot();showDialog('Shared with Aurora sales','<p class="sales-dialog-note">Your saved homes and next viewed spaces are shared with the Aurora sales team.</p><a class="primary sales-open-crm" href="crm.html" target="_blank" rel="noopener">Open sales workspace</a>','sales-success');refresh()}catch(error){const el=$('#sales-contact-error');el.textContent=error.message;el.hidden=false}finally{button.disabled=false}};
  }
  document.addEventListener('click',async e=>{
    if(!enabled())return;const target=e.target.closest('button');if(!target)return;
    if(!data&&target.matches('[data-pilot-favorites],[data-pilot-contact]')){showDialog('Demo storage unavailable','<p class="sales-dialog-note">The live availability service is currently unreachable. Please try again when your connection returns.</p>','sales-storage');return}
    if(target.hasAttribute('data-pilot-favorites')){showFavorites();return}
    if(target.hasAttribute('data-pilot-contact')){showContact();return}
    if(target.dataset.pilotOpen){modal.close();route('unit',Number(target.dataset.pilotOpen.slice(0,2)),target.dataset.pilotOpen[2]);return}
    if(target.dataset.pilotRemove){toggleSaved(target.dataset.pilotRemove);paintFavorites();return}
    if(target.hasAttribute('data-pilot-sample')){const form=$('#sales-contact-form');form.elements.name.value='Alex Morgan';form.elements.phone.value='+91 00000 00004';form.elements.email.value='alex@example.com';return}
    if(target.hasAttribute('data-pilot-withdraw')){try{await store.withdraw(visitor.id);visitor={id:null,consented:false};persist('yetbuilt.aurora.visitor',visitor);clearTimeout(trackTimer);lastView='';modal.close();refresh();$('#notice').textContent='Your contact and activity were removed. Favourites remain on this device.'}catch(error){$('#sales-contact-error').textContent=error.message;$('#sales-contact-error').hidden=false}}
  });
  window.addEventListener('yetbuilt:favorite',e=>{if(e.detail.variant!=='aurora')return;refresh();if(visitor.consented)store.favorite(visitor.id,e.detail.id,e.detail.favorite).catch(error=>console.error(error.message))});
  window.addEventListener('storage',e=>{if(e.key==='yetbuilt.aurora.visitor'){visitor=stored(e.key,{id:null,consented:false});refresh()}});
  window.addEventListener('hashchange',refresh);window.addEventListener('resize',refresh);
  window.YetbuiltAuroraPilot={refresh};
  store.subscribe(snapshot);store.ready().then(snapshot).catch(error=>console.error('Aurora demo:',error.message));
})();
