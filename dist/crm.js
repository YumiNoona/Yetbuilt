'use strict';
(() => {
  const model=YetbuiltSalesModel,store=YetbuiltLiveSales.create({staff:true}),icon=YetbuiltCRMIcon;
  const $=s=>document.querySelector(s),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stages={new:'New',contacted:'Contacted',qualified:'Qualified',site_visit:'Site visit',won:'Won',lost:'Lost'};
  let data,tab='inventory',floor=9,query='',stageFilter='',editor=null,pending=null,toastTimer,refreshSequence=0,lastPaneKey='';
  const badge=row=>{const a=model.appearance(row,data.palette);return '<span class="status-badge" style="--status:'+a.color+'"><span class="status-dot"></span>'+escape(a.label)+'</span>'};
  const date=value=>new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const number=value=>Number(value||0).toLocaleString();
  const initials=name=>name.split(/\s+/).slice(0,2).map(v=>v[0]).join('');
  function error(target,value){const el=$(target);el.textContent=value?.message||String(value||'');el.hidden=!value}
  function toast(message,undo){clearTimeout(toastTimer);const el=$('#crm-toast');el.replaceChildren(document.createTextNode(message));if(undo){const button=document.createElement('button');button.textContent='Undo';button.onclick=async()=>{try{await store.undoInventory(undo);toast('Availability restored.')}catch(e){toast(e.message)}};el.append(button)}el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,undo?10000:5000)}
  async function refresh(){const sequence=++refreshSequence;try{const next=await store.snapshot();if(sequence!==refreshSequence)return;data=next;render();error('#workspace-error',null)}catch(e){error('#workspace-error',e)}}
  function render(){
    if(!data)return;
    const residences=Object.values(data.inventory).filter(r=>r.unit&&r.kind==='residence'),leads=Object.values(data.leads),favorites=leads.reduce((sum,l)=>sum+l.favorites.length,0),views=data.events.filter(e=>e.kind.endsWith('_view')).length;
    $('#metrics').innerHTML=[['Available homes',residences.filter(r=>r.status==='available').length,residences.length+' residences in Aurora'],['Active leads',leads.filter(l=>!['won','lost'].includes(l.stage)).length,leads.filter(l=>l.stage==='new').length+' awaiting a first conversation'],['Saved favourites',favorites,'Signals of visitor interest'],['Viewed spaces',views,'Consenting demo visitors only']].map(([label,value,detail])=>'<div class="metric"><span>'+label+'</span><strong>'+number(value)+'</strong><small>'+detail+'</small></div>').join('');
    $('.crm-tabs').style.setProperty('--tab',['inventory','leads','activity'].indexOf(tab));
    document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    $('#palette-button').hidden=tab!=='inventory';
    $('#crm-search').placeholder=tab==='leads'?'Search name, email or phone':tab==='activity'?'Search activity':'Search floors or homes';
    const paneKey=JSON.stringify(tab==='inventory'?[tab,floor,query,data.palette,Object.values(data.inventory).map(r=>r.version)]:[tab,query,stageFilter,data.revision]);
    if(paneKey===lastPaneKey)return;lastPaneKey=paneKey;
    if(tab==='inventory')renderInventory();else if(tab==='leads')renderLeads();else renderActivity();
  }
  function renderInventory(){
    const previousSidebar=$('.floor-sidebar'),previousScroll=previousSidebar?[previousSidebar.scrollLeft,previousSidebar.scrollTop]:null;
    const levels=Object.values(data.inventory).filter(r=>!r.unit).sort((a,b)=>b.floor-a.floor),current=data.inventory[model.floorId(floor)];
    const units=Object.values(data.inventory).filter(r=>r.unit&&(query?[r.id,r.title,'Floor '+r.floor,'Floor '+String(r.floor).padStart(2,'0'),r.status,model.statuses[r.status].label].join(' ').toLowerCase().includes(query):r.floor===floor));
    $('#workspace').innerHTML='<aside class="floor-sidebar" aria-label="Aurora floors"><p class="sidebar-label">20 mapped floors</p>'+levels.map(r=>'<button class="floor-button" data-floor="'+r.floor+'" aria-pressed="'+(r.floor===floor)+'"><span>Floor '+String(r.floor).padStart(2,'0')+'</span><small><span class="status-dot" style="--status:'+model.appearance(r,data.palette).color+'"></span>'+escape(model.statuses[r.status].label.replace(' availability',''))+'</small></button>').join('')+'</aside><div class="inventory-content"><div class="inventory-heading"><div><p class="eyebrow">AURORA TOWER</p><h2>'+escape(query?'Search results':current.title)+'</h2><p>'+(query?units.length+' matching spaces':Object.values(data.inventory).filter(r=>r.floor===floor&&r.unit).length+' spaces · '+escape(model.statuses[current.status].label))+'</p></div><button class="button" data-edit="'+current.id+'" '+(query?'hidden':'')+'>Edit entire floor</button></div><div class="space-grid">'+(units.length?units.map(r=>'<button class="space-card" data-edit="'+r.id+'" style="--status:'+model.appearance(r,data.palette).color+'"><span class="space-mark">'+r.id+'</span><span><strong>'+escape(r.title)+'</strong><small class="space-meta">'+(r.bhk?r.bhk+' BHK · ':'')+number(r.carpet)+' ft²</small>'+badge(r)+'</span><span class="row-arrow" aria-hidden="true">'+icon('chevron')+'</span></button>').join(''):'<p class="empty">No spaces match this search.</p>')+'</div><div class="floor-summary"><span>Floor edits update every space on this level</span><span>Live updates reach all connected visitors</span></div></div>';
    const sidebar=$('.floor-sidebar');if(previousScroll){sidebar.scrollLeft=previousScroll[0];sidebar.scrollTop=previousScroll[1]}else if(sidebar.scrollWidth>sidebar.clientWidth){const selected=sidebar.querySelector('[aria-pressed=true]');sidebar.scrollLeft=selected.offsetLeft-sidebar.offsetLeft-sidebar.clientWidth/2+selected.clientWidth/2;}
  }
  function renderLeads(){
    const leads=Object.values(data.leads).filter(l=>(!stageFilter||l.stage===stageFilter)&&[l.name,l.email,l.phone,l.assigned_to,...l.favorites].join(' ').toLowerCase().includes(query)).sort((a,b)=>Date.parse(b.last_seen)-Date.parse(a.last_seen));
    $('#workspace').innerHTML='<div class="full-content"><div class="filter-chips" aria-label="Filter lead stage">'+[['','All leads'],...Object.entries(stages)].map(([key,label])=>'<button data-stage-filter="'+key+'" aria-pressed="'+(stageFilter===key)+'">'+label+'</button>').join('')+'</div><div class="table-scroll"><table class="leads-table"><thead><tr><th>Visitor</th><th>Stage</th><th>Favourites</th><th>Viewed spaces</th><th>Assigned to</th><th>Last active</th><th></th></tr></thead><tbody>'+leads.map(l=>'<tr data-lead="'+escape(l.id)+'"><td><button class="lead-name button" data-lead="'+escape(l.id)+'" style="padding:0;border:0;background:none;text-align:left"><span class="avatar">'+escape(initials(l.name))+'</span><span><strong>'+escape(l.name)+(l.sample?'<span class="sample-tag">Sample</span>':'')+'</strong><small>'+escape(l.email)+'</small></span></button></td><td>'+stages[l.stage]+'</td><td>'+l.favorites.length+'</td><td>'+new Set(data.events.filter(e=>e.lead_id===l.id&&e.kind.endsWith('_view')).map(e=>e.item_id)).size+'</td><td>'+escape(l.assigned_to||'Unassigned')+'</td><td>'+date(l.last_seen)+'</td><td aria-hidden="true">'+icon('chevron')+'</td></tr>').join('')+'</tbody></table>'+(leads.length?'':'<p class="empty">No leads match this view.<br>Visitors who share their details will appear here.</p>')+'</div></div>';
  }
  function activityText(event){
    const person=data.leads[event.lead_id],item=data.inventory[event.item_id];
    const verbs={floor_view:'Viewed',unit_view:'Viewed',favorite_added:'Saved',favorite_removed:'Removed favourite',contact_request:'Shared contact details'};
    return {title:(person?.name||event.actor||'Salesperson')+' · '+(verbs[event.kind]||({inventory:'Updated availability',undone:'Undid availability update',palette:'Updated highlight colour'}[event.kind]||'Updated demo')),detail:item?.title||data.inventory[event.item_id]?.title||event.item_id||'Aurora Tower'};
  }
  function renderActivity(){
    const events=[...data.events,...data.audit].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).filter(e=>JSON.stringify(activityText(e)).toLowerCase().includes(query));
    $('#workspace').innerHTML='<div class="full-content"><div class="inventory-heading"><div><p class="eyebrow">VISITOR INTEREST & SALES UPDATES</p><h2>Recent activity</h2></div></div><div class="activity-list">'+(events.length?events.slice(0,150).map(e=>{const text=activityText(e);return '<div class="activity-item"><span class="activity-icon" aria-hidden="true">'+icon(e.kind.startsWith('favorite')?'bookmark':e.kind.endsWith('_view')?'activity':'check')+'</span><div><strong>'+escape(text.title)+'</strong><p>'+escape(text.detail)+'</p></div><time datetime="'+e.created_at+'">'+date(e.created_at)+'</time></div>'}).join(''):'<p class="empty">Visitor and inventory activity will appear here.</p>')+'</div></div>';
  }
  function openEditor(mode,id){
    editor={mode,id,row:mode==='inventory'?structuredClone(data.inventory[id]):mode==='lead'?structuredClone(data.leads[id]):null};
    error('#editor-error',null);$('#editor-context').textContent=mode==='inventory'?'AURORA INVENTORY':mode==='lead'?'VISITOR DETAILS':'AURORA APPEARANCE';
    $('#editor-title').textContent=editor.row?.title||editor.row?.name||'Highlight colours';
    const body=$('#editor-body');
    if(mode==='inventory'){
      const row=editor.row,a=model.appearance(row,data.palette);editor.status=row.status;
      body.innerHTML='<section><h3>Availability</h3><div class="status-choices">'+Object.entries(model.statuses).filter(([s])=>s!=='mixed').map(([s,v])=>'<button type="button" data-status="'+s+'" aria-pressed="'+(row.status===s)+'" style="--status:'+data.palette[s]+'"><span class="status-dot"></span>'+v.label+'</button>').join('')+'</div><p class="fine-print">'+(row.unit?'Update this space. The floor summary adjusts automatically.':'This changes every space on '+escape(row.title.toLowerCase())+'.')+'</p></section><section><h3>Highlight</h3><label style="display:flex;align-items:center;gap:8px"><input id="use-preset" type="checkbox" '+(!row.highlight_color?'checked':'')+' style="width:auto">Use availability preset colour</label><div class="color-row"><input id="edit-color-picker" type="color" value="'+a.color+'" aria-label="Pick highlight colour"><input id="edit-color" type="text" value="'+a.color+'" maxlength="7" pattern="#[0-9a-fA-F]{6}" aria-label="Highlight hex colour"></div><div class="swatches">'+['#45c79a','#e9b85d','#ad97ea','#e98992','#79b8ec','#b7c8ff'].map(c=>'<button type="button" data-color="'+c+'" style="--swatch:'+c+'" aria-label="Use '+c+'"></button>').join('')+'</div><label style="margin-top:23px">Fill opacity <output id="opacity-label">'+Math.round(a.opacity*100)+'%</output><input id="edit-opacity" type="range" min="0" max="65" value="'+Math.round(a.opacity*100)+'"></label><div id="colour-preview" class="preview-highlight" style="--status:'+a.color+'">'+escape(a.label)+' · '+escape(row.title)+'</div></section>';
    }else if(mode==='lead'){
      const lead=editor.row,events=data.events.filter(e=>e.lead_id===id),viewed=[...new Set(events.filter(e=>e.kind.endsWith('_view')).map(e=>e.item_id))];editor.stage=lead.stage;
      body.innerHTML='<section><div class="lead-contact"><a href="mailto:'+escape(lead.email)+'">'+escape(lead.email)+'</a><a href="tel:'+escape(lead.phone.replace(/[^+0-9]/g,''))+'">'+escape(lead.phone)+'</a></div><p class="fine-print">'+(lead.sample?'Fictional showcase contact':'Shared with Aurora sales')+' · Added '+date(lead.created_at)+'</p></section><section><h3>Follow-up stage</h3><div class="status-choices">'+Object.entries(stages).map(([s,label])=>'<button type="button" data-lead-stage="'+s+'" aria-pressed="'+(lead.stage===s)+'" style="--status:#b7c8ff">'+label+'</button>').join('')+'</div><label style="margin-top:20px">Assigned salesperson<input id="lead-assignee" maxlength="80" value="'+escape(lead.assigned_to)+'" placeholder="e.g. Priya Kapoor"></label><label>Notes<textarea id="lead-notes" maxlength="4000" placeholder="Next steps, preferences or a site visit…">'+escape(lead.notes)+'</textarea></label></section><section><h3>Favourites · '+lead.favorites.length+'</h3><div class="interest-list">'+(lead.favorites.length?lead.favorites.map(key=>'<button type="button" data-interest="'+key+'">'+escape(key)+' · '+escape(model.statuses[data.inventory[key]?.status||'available'].label)+'</button>').join(''):'<span class="fine-print">No saved residences yet.</span>')+'</div></section><section><h3>Viewed spaces · '+viewed.length+'</h3><div class="interest-list">'+(viewed.length?viewed.map(key=>'<button type="button" data-interest="'+key+'">'+escape(data.inventory[key]?.title||key)+'</button>').join(''):'<span class="fine-print">Browsing activity appears after contact sharing.</span>')+'</div></section><section><h3>Recent activity</h3>'+events.slice(0,12).map(e=>'<div class="activity-item"><div><strong>'+escape(activityText(e).title.split(' · ').slice(1).join(' · '))+'</strong><p>'+escape(activityText(e).detail)+' · '+date(e.created_at)+'</p></div></div>').join('')+'</section>';
    }else body.innerHTML='<p class="fine-print">These preset colours update Aurora for everyone. Spaces with a custom colour keep their override.</p>'+Object.entries(model.statuses).map(([s,v])=>'<div class="palette-row"><span>'+v.label+'</span><label><input type="color" data-palette="'+s+'" value="'+data.palette[s]+'" aria-label="'+v.label+' colour"></label></div>').join('');
    $('#edit-dialog').showModal();
  }
  function previewColor(value){if(!model.color(value))return;$('#edit-color').value=value;$('#edit-color-picker').value=value;$('#colour-preview').style.setProperty('--status',value)}
  function confirm(title,message,action,label='Apply changes'){pending=action;$('#confirm-title').textContent=title;$('#confirm-copy').textContent=message;$('#apply-confirm').textContent=label;error('#confirm-error',null);$('#confirm-dialog').showModal()}
  $('#confirm-form').onsubmit=async e=>{e.preventDefault();const button=$('#apply-confirm');button.disabled=true;try{await pending?.();$('#confirm-dialog').close();pending=null}catch(err){error('#confirm-error',err)}finally{button.disabled=false}};
  $('#cancel-confirm').onclick=()=>{$('#confirm-dialog').close();pending=null};
  $('#edit-form').onsubmit=async e=>{
    e.preventDefault();error('#editor-error',null);const button=e.submitter;button.disabled=true;
    try{
      if(editor.mode==='inventory'){
        const request={id:editor.id,version:editor.row.version,status:editor.status,color:$('#use-preset').checked?null:$('#edit-color').value,opacity:Number($('#edit-opacity').value)/100};
        if(request.status==='mixed')throw Error('Choose an availability to apply to this floor.');
        const save=async()=>{const undo=await store.updateInventory(request);$('#edit-dialog').close();toast('Availability saved for everyone.',undo)};
        if(editor.row.unit==null)confirm('Update '+editor.row.title+'?', 'Set every space on this floor to '+model.statuses[request.status].label.toLowerCase()+'.',save);else await save();
      }else if(editor.mode==='lead'){await store.updateLead({id:editor.id,version:editor.row.version,stage:editor.stage,assigned_to:$('#lead-assignee').value,notes:$('#lead-notes').value});$('#edit-dialog').close();toast('Follow-up saved.');}
      else{for(const input of document.querySelectorAll('[data-palette]'))await store.setPalette(input.dataset.palette,input.value);$('#edit-dialog').close();toast('Highlight presets updated.');}
    }catch(err){error('#editor-error',err)}finally{button.disabled=false}
  };
  document.addEventListener('click',e=>{
    const button=e.target.closest('button'),lead=e.target.closest('[data-lead]');
    if(lead){openEditor('lead',lead.dataset.lead);return}if(!button)return;
    if(button.dataset.tab){tab=button.dataset.tab;query='';$('#crm-search').value='';render();return}
    if(button.dataset.floor){floor=Number(button.dataset.floor);query='';$('#crm-search').value='';render();return}
    if(button.dataset.edit){openEditor('inventory',button.dataset.edit);return}
    if(button.dataset.stageFilter!==undefined){stageFilter=button.dataset.stageFilter;render();return}
    if(button.hasAttribute('data-close')){$('#edit-dialog').close();return}
    if(button.dataset.status){editor.status=button.dataset.status;document.querySelectorAll('[data-status]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));if($('#use-preset').checked)previewColor(data.palette[editor.status]);$('#colour-preview').textContent=model.statuses[editor.status].label+' · '+editor.row.title;return}
    if(button.dataset.color){$('#use-preset').checked=false;previewColor(button.dataset.color);return}
    if(button.dataset.leadStage){editor.stage=button.dataset.leadStage;document.querySelectorAll('[data-lead-stage]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));return}
    if(button.dataset.interest){const row=data.inventory[button.dataset.interest];if(row){$('#edit-dialog').close();floor=row.floor;tab='inventory';query='';$('#crm-search').value='';render()}return}
  });
  document.addEventListener('input',e=>{if(e.target.id==='edit-color-picker'||e.target.id==='edit-color'){$('#use-preset').checked=false;previewColor(e.target.value)}if(e.target.id==='edit-opacity')$('#opacity-label').textContent=e.target.value+'%'});
  document.addEventListener('change',e=>{if(e.target.id==='use-preset'&&e.target.checked)previewColor(data.palette[editor.status]||data.palette.available)});
  $('#crm-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render()};
  $('#palette-button').onclick=()=>openEditor('palette');
  $('#logout-button').onclick=()=>{document.querySelector('.workspace-menu').open=false;store.logout()};
  function download(name,value){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  $('#export-button').onclick=()=>{document.querySelector('.workspace-menu').open=false;download('aurora-sales-workspace.json',data);toast('Workspace exported.')};
  function previewImport(payload){if(payload?.format!=='yetbuilt-aurora-appearance'||!Array.isArray(payload.items)||!Array.isArray(payload.palette))throw Error('Choose an Aurora appearance preset from Studio.');confirm('Apply Studio appearance?',payload.palette.length+' preset colours and '+payload.items.length+' mapped spaces will update for everyone viewing Aurora.',async()=>{await store.importAppearance(payload);toast('Studio appearance applied to Aurora.')})}
  $('#import-button').onclick=()=>{document.querySelector('.workspace-menu').open=false;$('#appearance-file').click()};
  $('#appearance-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>200000)throw Error('Choose a smaller appearance preset.');previewImport(JSON.parse(await file.text()))}catch(err){toast(err.message)}finally{e.target.value=''}};
  document.addEventListener('click',e=>{const menu=document.querySelector('.workspace-menu');if(!menu.contains(e.target))menu.open=false});
  function authChanged(){const person=store.identity();$('#sales-login').hidden=!!person;$('#sales-content').hidden=!person;if(person){$('#sales-person').textContent=person.name;refresh()}else{data=null;lastPaneKey='';$('#metrics').replaceChildren();$('#workspace').replaceChildren();if($('#edit-dialog').open)$('#edit-dialog').close()}}
  window.addEventListener('yetbuilt:sales-auth',authChanged);
  $('#login-form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;error('#login-error',null);try{await store.login($('#sales-access-key').value);$('#sales-access-key').value='';checkImport()}catch(err){error('#login-error',err)}finally{button.disabled=false}};
  function syncState(){const state=store.connection();$('#connection-label').textContent={live:'Live across devices',connecting:'Connecting',reconnecting:'Reconnecting',unconfigured:'Setup required'}[state];$('#connection-detail').textContent=state==='live'?'Aurora shared inventory':state==='unconfigured'?'Connect the live service':'Changes appear after the connection returns';document.querySelector('.sync-dot').dataset.state=state;if(store.identity())refresh()}
  store.subscribe(syncState);
  function checkImport(){if(location.hash.startsWith('#import=')){try{const source=location.hash.slice(8);if(source.length>100000)throw Error('The Studio preset is too large.');const payload=JSON.parse(decodeURIComponent(source));history.replaceState(null,'',location.pathname+location.search);previewImport(payload)}catch(e){toast(e.message)}}}
  store.ready().then(syncState).catch(e=>{error('#login-error',e);$('#connection-label').textContent='Setup required'});
})();
