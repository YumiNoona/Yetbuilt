'use strict';
(() => {
  const model=YetbuiltSalesModel,store=YetbuiltLiveSales.create({staff:true}),icon=YetbuiltCRMIcon;
  const $=s=>document.querySelector(s),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stages={new:'New',contacted:'Contacted',qualified:'Qualified',site_visit:'Site visit',won:'Won',lost:'Lost'};
  const statuses=Object.entries(model.statuses).filter(([status])=>status!=='mixed');
  const searchLabels={
    inventory:['Search inventory','Search floors or spaces'],
    leads:['Search leads','Search name, email or phone'],
    activity:['Search activity','Search activity']
  };
  let data,tab='inventory',floor=9,query='',stageFilter='',statusFilter='',editor=null,pending=null,toastTimer,refreshSequence=0,lastPaneKey='';
  const matches=text=>query.split(/\s+/).every(word=>text.toLowerCase().includes(word));
  const badge=row=>{const a=model.appearance(row,data.palette);return '<span class="status-badge" style="--status:'+a.color+'"><span class="status-dot"></span>'+escape(a.label)+'</span>'};
  const date=value=>new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const number=value=>Number(value||0).toLocaleString();
  const initials=name=>name.split(/\s+/).slice(0,2).map(v=>v[0]).join('');
  function error(target,value){const el=$(target);el.textContent=value?.message||String(value||'');el.hidden=!value}
  function toast(message,undo){
    clearTimeout(toastTimer);
    const el=$('#crm-toast');
    el.replaceChildren(document.createTextNode(message));
    if(undo){
      const button=document.createElement('button');
      button.textContent='Undo';
      button.onclick=async()=>{
        button.disabled=true;
        try{await store.undoInventory(undo);toast('Availability restored.')}
        catch(e){toast(e.message)}
      };
      el.append(button);
    }
    el.hidden=false;
    toastTimer=setTimeout(()=>el.hidden=true,undo?15000:5000);
  }
  async function refresh(){
    const sequence=++refreshSequence;
    try{
      const next=await store.snapshot();
      if(sequence!==refreshSequence||!store.identity())return;
      data=next;
      render();
      error('#workspace-error',null);
    }catch(e){
      if(sequence===refreshSequence&&store.identity())error('#workspace-error',e);
    }
  }
  function render(){
    if(!data)return;
    const residences=Object.values(data.inventory).filter(r=>r.unit&&r.kind==='residence');
    const leads=Object.values(data.leads);
    const stats=[
      ['Available homes',residences.filter(r=>r.status==='available').length,'of '+residences.length],
      ['Active leads',leads.filter(l=>!['won','lost'].includes(l.stage)).length,''],
      ['Saved favourites',leads.reduce((sum,l)=>sum+l.favorites.length,0),''],
      ['Space views',data.events.filter(e=>e.kind.endsWith('_view')).length,'']
    ];
    $('#metrics').innerHTML=stats.map(([label,value,detail])=>
      '<div class="metric"><span>'+label+'</span><strong>'+number(value)+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</div>'
    ).join('');
    $('.crm-tabs').style.setProperty('--tab',['inventory','leads','activity'].indexOf(tab));
    document.querySelectorAll('[data-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.tab===tab)));
    const search=$('#crm-search');
    search.setAttribute('aria-label',searchLabels[tab][0]);
    search.placeholder=searchLabels[tab][1];
    const viewState=tab==='inventory'
      ? [tab,floor,query,statusFilter,data.palette,Object.values(data.inventory).map(row=>row.version)]
      : [tab,query,stageFilter,data.revision];
    const paneKey=JSON.stringify(viewState);
    if(paneKey===lastPaneKey)return;
    lastPaneKey=paneKey;

    // Restore keyboard focus when live inventory refreshes replace a row.
    const area=$('#workspace'),focused=document.activeElement;
    const focusKey=area.contains(focused)&&Object.entries(focused.dataset).find(([key])=>
      ['floor','edit','statusFilter','stageFilter','lead'].includes(key)
    );
    if(tab==='inventory')renderInventory();
    else if(tab==='leads')renderLeads();
    else renderActivity();
    if(focusKey){
      const [key,value]=focusKey;
      Array.from(area.querySelectorAll('button')).find(button=>button.dataset[key]===value)?.focus({preventScroll:true});
    }
  }
  function renderInventory(){
    const sidebarBefore=$('.floor-sidebar');
    const scroll=sidebarBefore&&[sidebarBefore.scrollLeft,sidebarBefore.scrollTop];
    const rows=Object.values(data.inventory);
    const levels=rows.filter(row=>!row.unit).sort((a,b)=>b.floor-a.floor);
    const current=data.inventory[model.floorId(floor)];
    const searchResults=rows.filter(row=>row.unit&&(query
      ? matches([row.id,row.title,'Floor '+row.floor,'Floor '+String(row.floor).padStart(2,'0'),model.statuses[row.status].label].join(' '))
      : row.floor===floor));
    const units=searchResults.filter(row=>!statusFilter||row.status===statusFilter);
    const filters=[['','All'],...statuses.map(([status,value])=>[status,value.label])].map(([status,label])=>
      '<button type="button" data-status-filter="'+status+'" aria-pressed="'+(statusFilter===status)+'">'+label+'</button>'
    ).join('');
    const floors=levels.map(row=>{
      const appearance=model.appearance(row,data.palette);
      return '<button type="button" class="floor-button" data-floor="'+row.floor+'" aria-pressed="'+(row.floor===floor)+'">'+
        '<span>'+escape(row.title)+'</span><small><span class="status-dot" style="--status:'+appearance.color+'"></span>'+
        escape(appearance.label.replace(' availability',''))+'</small></button>';
    }).join('');
    const heading=query?'Search results':current.title;
    const count=units.length+' '+(units.length===1?'space':'spaces');
    const countLabel=count+(query?' found':statusFilter?' shown':'');
    const spaces=units.map(row=>
      '<button type="button" class="space-card" data-edit="'+row.id+'" style="--status:'+model.appearance(row,data.palette).color+'">'+
        '<span class="space-mark" aria-hidden="true">'+row.id+'</span><span><strong>'+escape(row.title)+'</strong>'+
        '<small class="space-meta">'+(row.bhk?row.bhk+' BHK · ':'')+number(row.carpet)+' ft²</small>'+badge(row)+'</span>'+
        '<span class="row-arrow" aria-hidden="true">'+icon('chevron')+'</span></button>'
    ).join('');
    $('#workspace').innerHTML=
      '<div class="inventory-layout"><aside class="floor-sidebar" aria-label="Aurora floors">'+
        '<p class="sidebar-label">Floors <span>'+levels.length+'</span></p>'+floors+'</aside>'+
        '<div class="inventory-content"><div class="inventory-heading"><div><h2>'+escape(heading)+'</h2>'+
        '<div class="heading-details"><span>'+countLabel+'</span>'+(!query?badge(current):'')+'</div></div>'+
        (!query?'<button class="button" data-edit="'+current.id+'">'+icon('edit')+'Edit entire floor</button>':'')+'</div>'+
        '<div class="filter-chips" role="group" aria-label="Filter availability">'+filters+'</div>'+
        (spaces?'<div class="space-grid">'+spaces+'</div>':
          '<div class="empty"><p>No spaces match this view.</p><button class="button" data-clear-inventory>Clear filters</button></div>')+
      '</div></div>';
    const sidebar=$('.floor-sidebar');
    const selected=sidebar.querySelector('[aria-pressed=true]');
    if(scroll){
      sidebar.scrollLeft=scroll[0];
      sidebar.scrollTop=scroll[1];
    }else if(selected){
      const panel=sidebar.getBoundingClientRect(),item=selected.getBoundingClientRect();
      sidebar.scrollLeft+=(item.left+item.width/2)-(panel.left+panel.width/2);
      sidebar.scrollTop+=(item.top+item.height/2)-(panel.top+panel.height/2);
    }
  }
  function renderLeads(){
    const leads=Object.values(data.leads).filter(lead=>
      (!stageFilter||lead.stage===stageFilter)&&matches([lead.name,lead.email,lead.phone,lead.assigned_to,...lead.favorites].join(' '))
    ).sort((a,b)=>Date.parse(b.last_seen)-Date.parse(a.last_seen));
    const viewedByLead=new Map();
    for(const event of data.events){
      if(!event.kind.endsWith('_view'))continue;
      if(!viewedByLead.has(event.lead_id))viewedByLead.set(event.lead_id,new Set());
      viewedByLead.get(event.lead_id).add(event.item_id);
    }
    const filters=[['','All leads'],...Object.entries(stages)].map(([key,label])=>
      '<button type="button" data-stage-filter="'+key+'" aria-pressed="'+(stageFilter===key)+'">'+label+'</button>'
    ).join('');
    const rows=leads.map(lead=>{
      const id=escape(lead.id);
      return '<tr data-lead="'+id+'"><td><button class="lead-name" data-lead="'+id+'">'+
        '<span class="avatar" aria-hidden="true">'+escape(initials(lead.name))+'</span>'+
        '<span><strong>'+escape(lead.name)+(lead.sample?'<span class="sample-tag">Sample</span>':'')+'</strong><small>'+escape(lead.email)+'</small></span></button></td>'+
        '<td data-label="Stage"><span class="stage-badge">'+escape(stages[lead.stage]||lead.stage)+'</span></td>'+
        '<td data-label="Favourites">'+lead.favorites.length+'</td><td data-label="Viewed spaces">'+(viewedByLead.get(lead.id)?.size||0)+'</td>'+
        '<td data-label="Assigned to">'+escape(lead.assigned_to||'Unassigned')+'</td>'+
        '<td data-label="Last active">'+date(lead.last_seen)+'</td><td aria-hidden="true">'+icon('chevron')+'</td></tr>';
    }).join('');
    $('#workspace').innerHTML='<div class="full-content"><div class="inventory-heading"><div><h2>Leads</h2><p>'+
      leads.length+' '+(leads.length===1?'lead':'leads')+'</p></div></div>'+
      '<div class="filter-chips" role="group" aria-label="Filter lead stage">'+filters+'</div>'+
      (rows?'<table class="leads-table"><thead><tr><th>Visitor</th><th>Stage</th><th>Favourites</th><th>Viewed spaces</th><th>Assigned to</th><th>Last active</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>':
        '<p class="empty">'+(query||stageFilter?'No leads match this view.':'No leads yet.')+'</p>')+'</div>';
  }
  function activityText(event){
    const person=data.leads[event.lead_id],item=data.inventory[event.item_id];
    const verbs={floor_view:'Viewed',unit_view:'Viewed',favorite_added:'Saved',favorite_removed:'Removed favourite',contact_request:'Shared contact details'};
    return {title:(person?.name||event.actor||'Salesperson')+' · '+(verbs[event.kind]||({inventory:'Updated availability',undone:'Undid availability update',palette:'Updated highlight colour'}[event.kind]||'Updated demo')),detail:item?.title||data.inventory[event.item_id]?.title||event.item_id||'Aurora Tower'};
  }
  function renderActivity(){
    const events=[...data.events,...data.audit].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).filter(e=>matches(JSON.stringify(activityText(e))));
    $('#workspace').innerHTML='<div class="full-content"><div class="inventory-heading"><div><h2>Recent activity</h2></div></div><div class="activity-list">'+(events.length?events.slice(0,150).map(e=>{const text=activityText(e);return '<div class="activity-item"><span class="activity-icon" aria-hidden="true">'+icon(e.kind.startsWith('favorite')?'bookmark':e.kind.endsWith('_view')?'activity':'check')+'</span><div><strong>'+escape(text.title)+'</strong><p>'+escape(text.detail)+'</p></div><time datetime="'+e.created_at+'">'+date(e.created_at)+'</time></div>'}).join(''):'<p class="empty">'+(query?'No activity matches this search.':'No activity yet.')+'</p>')+'</div></div>';
  }
  function openEditor(mode,id){
    editor={mode,id,row:mode==='inventory'?structuredClone(data.inventory[id]):mode==='lead'?structuredClone(data.leads[id]):null};
    error('#editor-error',null);
    $('#editor-title').textContent=editor.row?.title||editor.row?.name||'Highlight colours';
    const body=$('#editor-body');
    if(mode==='inventory'){
      const row=editor.row,appearance=model.appearance(row,data.palette);
      const opacity=Math.round(appearance.opacity*100);
      editor.status=row.status;
      const choices=statuses.map(([status,value])=>
        '<button type="button" data-status="'+status+'" aria-pressed="'+(row.status===status)+'" style="--status:'+data.palette[status]+'">'+
        '<span class="status-dot"></span>'+value.label+'</button>'
      ).join('');
      const swatches=statuses.map(([status,{label}])=>{
        const colour=data.palette[status];
        return '<button type="button" data-color="'+colour+'" style="--swatch:'+colour+'" aria-label="Use '+label.toLowerCase()+' colour" aria-pressed="'+(colour===appearance.color)+'"></button>';
      }).join('');
      body.innerHTML=
        '<section><h3>Availability</h3><div class="status-choices" role="group" aria-label="Availability">'+choices+'</div>'+
        '</section>'+
        '<details class="appearance-details"><summary><span>'+icon('palette')+'Highlight appearance</span>'+icon('down')+'</summary>'+
        '<div class="appearance-controls"><label class="preset-check"><input id="use-preset" type="checkbox" '+(!row.highlight_color?'checked':'')+'>Use availability colour</label>'+
        '<div class="color-row"><input id="edit-color-picker" type="color" value="'+appearance.color+'" aria-label="Pick highlight colour">'+
        '<input id="edit-color" type="text" value="'+appearance.color+'" maxlength="7" aria-label="Highlight hex colour"></div>'+
        '<div class="swatches" role="group" aria-label="Preset colours">'+swatches+'</div>'+
        '<label class="opacity-control">Fill opacity <output id="opacity-label" for="edit-opacity">'+opacity+'%</output>'+
        '<input id="edit-opacity" type="range" min="0" max="65" value="'+opacity+'"></label>'+
        '<div id="colour-preview" class="preview-highlight" style="--status:'+appearance.color+';--preview-opacity:'+appearance.opacity+'">'+escape(appearance.label)+' · '+escape(row.title)+'</div></div></details>';
    }else if(mode==='lead'){
      const lead=editor.row,events=data.events.filter(e=>e.lead_id===id),viewed=[...new Set(events.filter(e=>e.kind.endsWith('_view')).map(e=>e.item_id))];editor.stage=lead.stage;
      body.innerHTML='<section><div class="lead-contact"><a href="mailto:'+escape(lead.email)+'">'+escape(lead.email)+'</a><a href="tel:'+escape(lead.phone.replace(/[^+0-9]/g,''))+'">'+escape(lead.phone)+'</a></div></section><section><h3>Follow-up stage</h3><div class="status-choices">'+Object.entries(stages).map(([s,label])=>'<button type="button" data-lead-stage="'+s+'" aria-pressed="'+(lead.stage===s)+'" style="--status:#b7c8ff">'+label+'</button>').join('')+'</div><label style="margin-top:20px">Assigned salesperson<input id="lead-assignee" maxlength="80" value="'+escape(lead.assigned_to)+'"></label><label>Notes<textarea id="lead-notes" maxlength="4000">'+escape(lead.notes)+'</textarea></label></section><section><h3>Favourites · '+lead.favorites.length+'</h3><div class="interest-list">'+(lead.favorites.length?lead.favorites.map(key=>'<button type="button" data-interest="'+key+'">'+escape(key)+' · '+escape(model.statuses[data.inventory[key]?.status||'available'].label)+'</button>').join(''):'')+'</div></section><section><h3>Viewed spaces · '+viewed.length+'</h3><div class="interest-list">'+(viewed.length?viewed.map(key=>'<button type="button" data-interest="'+key+'">'+escape(data.inventory[key]?.title||key)+'</button>').join(''):'')+'</div></section><section><h3>Recent activity</h3>'+events.slice(0,12).map(e=>'<div class="activity-item"><div><strong>'+escape(activityText(e).title.split(' · ').slice(1).join(' · '))+'</strong><p>'+escape(activityText(e).detail)+' · '+date(e.created_at)+'</p></div></div>').join('')+'</section>';
    }else body.innerHTML=Object.entries(model.statuses).map(([s,v])=>'<div class="palette-row"><span>'+v.label+'</span><label><input type="color" data-palette="'+s+'" value="'+data.palette[s]+'" aria-label="'+v.label+' colour"></label></div>').join('');
    $('#edit-dialog').showModal();
  }
  function previewColor(value){
    if(!model.color(value))return;
    $('#edit-color').value=value;
    $('#edit-color-picker').value=value;
    $('#colour-preview').style.setProperty('--status',value);
    document.querySelectorAll('[data-color]').forEach(button=>
      button.setAttribute('aria-pressed',String(button.dataset.color.toLowerCase()===value.toLowerCase()))
    );
  }
  function clearSearch(){
    query='';
    $('#crm-search').value='';
  }
  function closeMenu(){ $('.workspace-menu').open=false; }
  function confirm(title,message,action,label='Apply changes'){pending=action;$('#confirm-title').textContent=title;$('#confirm-copy').textContent=message;$('#apply-confirm').textContent=label;error('#confirm-error',null);$('#confirm-dialog').showModal()}
  $('#confirm-form').onsubmit=async e=>{e.preventDefault();const button=$('#apply-confirm');button.disabled=true;try{await pending?.();$('#confirm-dialog').close();pending=null}catch(err){error('#confirm-error',err)}finally{button.disabled=false}};
  $('#cancel-confirm').onclick=()=>$('#confirm-dialog').close();
  $('#confirm-dialog').addEventListener('close',()=>{pending=null});
  $('#edit-form').onsubmit=async e=>{
    e.preventDefault();error('#editor-error',null);const button=e.submitter;button.disabled=true;
    try{
      if(editor.mode==='inventory'){
        const colorInput=$('#edit-color');
        const color=$('#use-preset').checked?null:colorInput.value.trim();
        if(color!==null&&!model.color(color)){
          $('.appearance-details').open=true;
          colorInput.focus();
          throw Error('Enter a six-digit hex colour, such as #45c79a.');
        }
        const request={id:editor.id,version:editor.row.version,status:editor.status,color,opacity:Number($('#edit-opacity').value)/100};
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
    if(button.dataset.tab){tab=button.dataset.tab;clearSearch();render();return}
    if(button.dataset.floor){floor=Number(button.dataset.floor);clearSearch();render();return}
    if(button.dataset.statusFilter!==undefined){statusFilter=button.dataset.statusFilter;render();return}
    if(button.hasAttribute('data-clear-inventory')){statusFilter='';clearSearch();render();$('#crm-search').focus();return}
    if(button.dataset.edit){openEditor('inventory',button.dataset.edit);return}
    if(button.dataset.stageFilter!==undefined){stageFilter=button.dataset.stageFilter;render();return}
    if(button.hasAttribute('data-close')){$('#edit-dialog').close();return}
    if(button.dataset.status){
      editor.status=button.dataset.status;
      document.querySelectorAll('[data-status]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      const presetBox=$('#use-preset');
      if(!editor.customColour)presetBox.checked=editor.status!==editor.row.status||!editor.row.highlight_color;
      if(presetBox.checked)previewColor(data.palette[editor.status]);
      else if(!editor.customColour)previewColor(editor.row.highlight_color);
      $('#colour-preview').textContent=model.statuses[editor.status].label+' · '+editor.row.title;
      return;
    }
    if(button.dataset.color){editor.customColour=true;$('#use-preset').checked=false;previewColor(button.dataset.color);return}
    if(button.dataset.leadStage){editor.stage=button.dataset.leadStage;document.querySelectorAll('[data-lead-stage]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));return}
    if(button.dataset.interest){const row=data.inventory[button.dataset.interest];if(row){$('#edit-dialog').close();floor=row.floor;tab='inventory';statusFilter='';clearSearch();render()}return}
  });
  document.addEventListener('input',e=>{if(e.target.id==='edit-color-picker'||e.target.id==='edit-color'){editor.customColour=true;$('#use-preset').checked=false;previewColor(e.target.value)}if(e.target.id==='edit-opacity'){
      $('#opacity-label').textContent=e.target.value+'%';
      $('#colour-preview').style.setProperty('--preview-opacity',Number(e.target.value)/100);
    }});
  document.addEventListener('change',e=>{if(e.target.id!=='use-preset')return;editor.customColour=true;if(e.target.checked)previewColor(data.palette[editor.status]||data.palette.available)});
  $('#crm-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render()};
  $('#palette-button').onclick=()=>{closeMenu();$('.workspace-menu summary').focus();if(data)openEditor('palette')};
  $('#logout-button').onclick=()=>{closeMenu();store.logout()};
  function download(name,value){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  $('#export-button').onclick=()=>{closeMenu();if(!data)return;download('aurora-sales-workspace.json',data);toast('Workspace exported.')};
  function previewImport(payload){if(payload?.format!=='yetbuilt-aurora-appearance'||!Array.isArray(payload.items)||!Array.isArray(payload.palette))throw Error('Choose an Aurora appearance preset from Studio.');confirm('Apply Studio appearance?',payload.palette.length+' preset colours and '+payload.items.length+' mapped spaces will update for everyone viewing Aurora.',async()=>{await store.importAppearance(payload);toast('Studio appearance applied to Aurora.')})}
  $('#import-button').onclick=()=>{closeMenu();$('#appearance-file').click()};
  $('#appearance-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>200000)throw Error('Choose a smaller appearance preset.');previewImport(JSON.parse(await file.text()))}catch(err){toast(err.message)}finally{e.target.value=''}};
  document.addEventListener('click',e=>{if(!$('.workspace-menu').contains(e.target))closeMenu()});
  $('.workspace-menu').addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();$('.workspace-menu summary').focus()}});
  function authChanged(){
    const person=store.identity();
    $('#sales-login').hidden=!!person;
    $('#sales-content').hidden=!person;
    if(person){
      $('#sales-person').textContent=person.name;
      syncState();
      return;
    }
    $('.sync-badge').hidden=true;
    refreshSequence++;
    data=null;
    lastPaneKey='';
    clearTimeout(toastTimer);
    $('#crm-toast').hidden=true;
    $('#metrics').replaceChildren();
    $('#workspace').innerHTML='<p class="empty">Loading Aurora inventory…</p>';
    error('#workspace-error',null);
    if($('#confirm-dialog').open)$('#confirm-dialog').close();
    if($('#edit-dialog').open)$('#edit-dialog').close();
    pending=null;
  }
  window.addEventListener('yetbuilt:sales-auth',authChanged);
  const password=$('#sales-password'),passwordToggle=$('#password-toggle');
  function showPassword(show){
    password.type=show?'text':'password';
    passwordToggle.setAttribute('aria-label',show?'Hide password':'Show password');
    passwordToggle.innerHTML=icon(show?'eyeOff':'eye');
  }
  passwordToggle.onclick=()=>showPassword(password.type==='password');
  $('#login-form').onsubmit=async e=>{
    e.preventDefault();
    const button=e.submitter;
    button.disabled=true;
    error('#login-error',null);
    try{
      await store.login($('#sales-id').value.trim(),password.value);
      password.value='';showPassword(false);checkImport();
    }catch(err){error('#login-error',err)}
    finally{button.disabled=false}
  };
  function syncState(){
    const state=store.connection(),signedIn=!!store.identity();
    const label={connecting:'Connecting',reconnecting:'Reconnecting',unconfigured:'Service unavailable'}[state]||'';
    if($('#connection-label').textContent!==label)$('#connection-label').textContent=label;
    $('.sync-dot').dataset.state=state;
    $('.sync-badge').hidden=!signedIn||!label;
    if(signedIn)refresh();
  }
  store.subscribe(syncState);
  function checkImport(){if(location.hash.startsWith('#import=')){try{const source=location.hash.slice(8);if(source.length>100000)throw Error('The Studio preset is too large.');const payload=JSON.parse(decodeURIComponent(source));history.replaceState(null,'',location.pathname+location.search);previewImport(payload)}catch(e){toast(e.message)}}}
  store.ready().then(syncState).catch(e=>error('#login-error',e));
})();
