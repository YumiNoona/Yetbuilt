'use strict';
(() => {
  const model=YetbuiltSalesModel,store=YetbuiltLiveSales.create({staff:true});
  const $=s=>document.querySelector(s),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stages={new:'New',contacted:'Contacted',qualified:'Qualified',site_visit:'Site visit',won:'Won',lost:'Lost'};
  const statuses=Object.entries(model.statuses).filter(([status])=>status!=='mixed');
  const activityFilters=[
    ['', 'All activity'],
    ['visits', 'Visits'],
    ['favourites', 'Favourites'],
    ['contacts', 'Contacts'],
    ['sales', 'Sales changes']
  ];
  const activityPageSize=50;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const searchLabels={
    dashboard:['Search activity','Search activity'],
    inventory:['Search inventory','Search floors or spaces'],
    leads:['Search leads','Search name, email or phone'],
    activity:['Search activity','Search activity']
  };
  let data,tab='dashboard',floor=9,allFloors=false,query='',dueOnly=false,stageFilter='',statusFilter='';
  let activityFilter='',activityLimit=activityPageSize,editor,pending,toastTimer,refreshSequence=0,lastPaneKey='';
  const matches=text=>query.split(/\s+/).every(word=>text.toLowerCase().includes(word));
  const badge=row=>{const a=model.appearance(row,data.palette);return '<span class="status-badge" style="--status:'+a.color+'"><span class="status-dot"></span>'+escape(a.label)+'</span>'};
  const dateFormat=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'});
  const date=value=>dateFormat.format(new Date(value));
  const number=value=>Number(value||0).toLocaleString();
  const isView=event=>['floor_view','unit_view','unit_select'].includes(event.kind);
  function duration(value){
    if(!Number.isFinite(value))return '—';
    const seconds=Math.floor(value/1000);
    const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
    return [hours&&hours+'h',minutes&&minutes+'m',(!hours&&seconds%60>0)&&seconds%60+'s'].filter(Boolean).join(' ')||'<1s';
  }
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
    document.querySelectorAll('.crm-tabs [data-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.tab===tab)));
    const area=$('#workspace');
    const previousView=area.dataset.view;
    area.dataset.view=tab;
    const search=$('#crm-search');
    search.setAttribute('aria-label',searchLabels[tab][0]);
    search.placeholder=searchLabels[tab][1];
    const viewState=tab==='inventory'
      ? [tab,floor,allFloors,query,statusFilter,data.palette,Object.values(data.inventory).map(row=>row.version)]
      : [tab,query,dueOnly,stageFilter,activityFilter,activityLimit,data.revision];
    const paneKey=JSON.stringify(viewState);
    if(paneKey===lastPaneKey)return;
    lastPaneKey=paneKey;

    // Restore keyboard focus when live inventory refreshes replace a row.
    const focused=document.activeElement;
    const focusKey=area.contains(focused)&&Object.entries(focused.dataset).find(([key])=>
      ['floor','allFloors','edit','statusFilter','stageFilter','dueOnly','activityFilter','moreActivity','lead','tab','showStatus'].includes(key)
    );
    if(tab==='dashboard')renderDashboard();
    else if(tab==='inventory')renderInventory();
    else if(tab==='leads')renderLeads();
    else renderActivity();
    if(focusKey){
      const [key,value]=focusKey;
      Array.from(area.querySelectorAll('button')).find(button=>button.dataset[key]===value)?.focus({preventScroll:true});
    }
    if(previousView!==tab){
      window.scrollTo(0,0);
      if(!motion.matches)area.animate([{opacity:.74,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{
        duration:180,easing:'cubic-bezier(.2,.75,.25,1)'
      });
    }
  }
  function isDue(lead){
    const now=new Date();
    const today=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    return lead.follow_up&&lead.follow_up<=today&&!['won','lost'].includes(lead.stage);
  }
  function renderDashboard(){
    const homes=Object.values(data.inventory).filter(row=>row.unit&&row.kind==='residence');
    const leads=Object.values(data.leads);
    const due=leads.filter(isDue).sort((a,b)=>a.follow_up.localeCompare(b.follow_up));
    const followups=due.slice(0,5).map(lead=>
      '<button type="button" class="follow-row" data-lead="'+escape(lead.id)+'">'+
      '<span><strong>'+escape(lead.name)+'</strong><small>'+escape(lead.assigned_to||'Unassigned')+'</small></span>'+
      '<time class="due-date">'+escape(lead.follow_up)+'</time></button>'
    ).join('')||'<p class="supporting">No follow-ups due today.</p>';
    const counts={};
    for(const row of homes)counts[row.status]=(counts[row.status]||0)+1;
    const stats=[
      ['Available homes',counts.available||0,'of '+homes.length],
      ['Active leads',leads.filter(lead=>!['won','lost'].includes(lead.stage)).length,''],
      ['Saved favourites',leads.reduce((sum,lead)=>sum+lead.favorites.length,0),''],
      ['Space views',data.events.filter(event=>event.kind==='unit_view'||event.kind==='floor_view').length,'']
    ];
    const metrics=stats.map(([label,value,detail])=>
      '<div class="metric"><span>'+label+'</span><strong>'+number(value)+'</strong>'+(detail?'<span class="metric-total">'+detail+'</span>':'')+'</div>'
    ).join('');
    const availability=statuses.map(([key,{label}])=>{
      const count=counts[key]||0;
      return '<button class="breakdown-row" type="button" data-show-status="'+key+'" style="--status:'+data.palette[key]+';--share:'+100*count/Math.max(1,homes.length)+'%">'+
        '<span>'+label+'</span><strong>'+number(count)+'</strong><span class="breakdown-track" aria-hidden="true"></span></button>';
    }).join('');
    $('#workspace').innerHTML='<div class="dashboard"><section class="dashboard-banner" aria-labelledby="dashboard-title">'+
      '<div><h1 id="dashboard-title">Aurora Tower</h1><a class="button visitor-link" href="./?building=aurora#tower/9" target="_blank" rel="noopener">View project</a></div></section>'+
      '<section class="metrics" aria-label="Sales overview">'+metrics+'</section>'+
      '<div class="dashboard-grid"><section class="dashboard-card"><header><h2>Follow-ups due ('+due.length+')</h2><button type="button" class="button" data-due-only="open">View due</button></header>'+followups+'</section><section class="dashboard-card"><header><h2>Availability</h2><button class="button" data-show-status="available">Available homes</button></header>'+availability+'</section></div><section class="dashboard-card"><header><h2>Recent activity</h2><button type="button" class="button" data-tab="activity">View all</button></header>'+
      recentActivity(activities().slice(0,6))+'</section></div>';
  }
  function renderInventory(){
    const previousRail=$('.floor-options');
    const scroll=previousRail&&[previousRail.scrollLeft,previousRail.scrollTop];
    const rows=Object.values(data.inventory);
    const levels=rows.filter(row=>!row.unit).sort((a,b)=>b.floor-a.floor);
    const current=data.inventory[model.floorId(floor)];
    const searchResults=rows.filter(row=>row.unit&&(query
      ? matches([row.id,row.title,'Floor '+row.floor,'Floor '+String(row.floor).padStart(2,'0'),model.statuses[row.status].label].join(' '))
      : allFloors||row.floor===floor));
    const units=searchResults.filter(row=>!statusFilter||row.status===statusFilter);
    const filters=[['','All'],...statuses.map(([status,value])=>[status,value.label])].map(([status,label])=>
      '<button type="button" data-status-filter="'+status+'" aria-pressed="'+(statusFilter===status)+'">'+label+'</button>'
    ).join('');
    const floors=levels.map(row=>
      '<button type="button" class="floor-button" data-floor="'+row.floor+'" aria-pressed="'+(!allFloors&&row.floor===floor)+'">'+
      escape(row.title)+'</button>'
    ).join('');
    const heading=query?'Search results':allFloors?'All floors':current.title;
    const count=units.length+' '+(units.length===1?'space':'spaces');
    const spaces=units.map(row=>
      '<button type="button" class="space-card" data-edit="'+escape(row.id)+'"><span><strong>'+escape(row.title)+'</strong>'+
        '<span class="space-meta">'+(row.bhk?row.bhk+' BHK · ':'')+number(row.carpet)+' ft²</span></span>'+badge(row)+'</button>'
    ).join('');
    $('#workspace').innerHTML=
      '<div class="inventory-layout"><nav class="floor-sidebar" aria-label="Aurora floors">'+
        '<button type="button" class="floor-button" data-all-floors aria-pressed="'+allFloors+'">All floors</button>'+
        '<div class="floor-options">'+floors+'</div></nav>'+
        '<section class="inventory-content" aria-labelledby="inventory-title"><div class="inventory-heading"><div><h2 id="inventory-title">'+escape(heading)+'</h2>'+
        '<p>'+count+'</p></div>'+
        (!query&&!allFloors?'<button class="button" data-edit="'+current.id+'">Edit entire floor</button>':'')+'</div>'+
        '<div class="filter-chips inventory-filters" role="group" aria-label="Filter availability">'+filters+'</div>'+
        (spaces?'<div class="space-grid">'+spaces+'</div>':
          '<div class="empty"><p>No spaces match this view.</p><button class="button" data-clear-inventory>Clear filters</button></div>')+
      '</section></div>';
    const rail=$('.floor-options');
    const selected=rail.querySelector('[aria-pressed=true]');
    if(scroll){
      rail.scrollLeft=scroll[0];
      rail.scrollTop=scroll[1];
    }else if(selected){
      const panel=rail.getBoundingClientRect(),item=selected.getBoundingClientRect();
      rail.scrollLeft+=(item.left+item.width/2)-(panel.left+panel.width/2);
      rail.scrollTop+=(item.top+item.height/2)-(panel.top+panel.height/2);
    }
  }
  function renderLeads(){
    const leads=Object.values(data.leads).filter(lead=>
      (!dueOnly||isDue(lead))&&(!stageFilter||lead.stage===stageFilter)&&matches([lead.name,lead.email,lead.phone,lead.assigned_to,...lead.favorites].join(' '))
    ).sort((a,b)=>(dueOnly?a.follow_up.localeCompare(b.follow_up):0)||Date.parse(b.last_seen)-Date.parse(a.last_seen));
    const viewedByLead=new Map();
    for(const event of data.events){
      if(!isView(event))continue;
      if(!viewedByLead.has(event.lead_id))viewedByLead.set(event.lead_id,new Set());
      viewedByLead.get(event.lead_id).add(event.item_id);
    }
    const filters=[['','All leads'],...Object.entries(stages)].map(([key,label])=>
      '<button type="button" data-stage-filter="'+key+'" aria-pressed="'+(stageFilter===key)+'">'+label+'</button>'
    ).join('');
    const rows=leads.map(lead=>{
      const id=escape(lead.id);
      return '<tr data-lead="'+id+'"><td><button class="lead-name" data-lead="'+id+'">'+
        '<span><strong>'+escape(lead.name)+(lead.sample?'<span class="sample-tag">Sample</span>':'')+'</strong><small>'+escape(lead.email)+'</small></span></button></td>'+
        '<td data-label="Stage"><span class="stage-badge">'+escape(stages[lead.stage]||lead.stage)+'</span></td>'+
        '<td data-label="Favourites">'+lead.favorites.length+'</td><td data-label="Viewed spaces">'+(viewedByLead.get(lead.id)?.size||0)+'</td>'+
        '<td data-label="Assigned to">'+escape(lead.assigned_to||'Unassigned')+'</td>'+
        '<td data-label="Follow-up"><span class="'+(isDue(lead)?'due-date':'')+'">'+escape(lead.follow_up||'—')+'</span></td><td data-label="Last active">'+date(lead.last_seen)+'</td></tr>';
    }).join('');
    $('#workspace').innerHTML='<div class="full-content"><div class="inventory-heading"><div><h2>Leads</h2><p>'+
      leads.length+' '+(leads.length===1?'lead':'leads')+'</p></div></div>'+
      '<div class="filter-chips" role="group" aria-label="Filter lead stage"><button data-due-only="toggle" aria-pressed="'+dueOnly+'">Due today or earlier</button>'+filters+'</div>'+
      (rows?'<table class="leads-table"><thead><tr><th>Visitor</th><th>Stage</th><th>Favourites</th><th>Viewed spaces</th><th>Assigned to</th><th>Follow-up</th><th>Last active</th></tr></thead><tbody>'+rows+'</tbody></table>':
        '<p class="empty">'+(query||dueOnly||stageFilter?'No leads match this view.':'No leads yet.')+'</p>')+'</div>';
  }
  function activityText(event){
    const person=data.leads[event.lead_id],item=data.inventory[event.item_id];
    const actions={
      floor_view:'Opened floor plan',unit_view:'Opened residence',unit_select:'Selected residence',
      favorite_added:'Saved residence',favorite_removed:'Removed favourite',contact_request:'Shared contact details',
      inventory:'Updated availability',undone:'Restored availability',palette:'Updated highlight colour'
    };
    return {
      name:person?.name||event.actor||'Sales',
      action:actions[event.kind]||'Updated workspace',
      space:item?.title||model.statuses[event.item_id]?.label||event.item_id||'Aurora Tower',
      browser:event.browser||'—',
      device:[event.device,event.os].filter(Boolean).join(' · ')||'—'
    };
  }
  function activityCategory(event){
    if(isView(event))return 'visits';
    if(event.kind.startsWith('favorite_'))return 'favourites';
    if(event.kind==='contact_request')return 'contacts';
    return 'sales';
  }
  function activities(filter=''){
    return [...data.events,...data.audit]
      .filter(event=>(!filter||activityCategory(event)===filter)&&(!query||
        matches([...Object.values(activityText(event)),date(event.created_at)].join(' '))))
      .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  }
  function timestamp(event){
    return '<time datetime="'+escape(event.created_at)+'">'+date(event.created_at)+'</time>';
  }
  function recentActivity(events,showVisitor=true){
    if(!events.length)return '<p class="empty">No activity'+(query?' matches this search.':' yet.')+'</p>';
    return '<ul class="activity-list">'+events.map(event=>{
      const text=activityText(event);
      const meta=[text.browser,text.device].filter(value=>value!=='—').join(' · ');
      return '<li class="activity-item"><div><strong>'+escape(showVisitor?text.name+' · '+text.action:text.action)+'</strong>'+
        '<p>'+escape(text.space)+(meta?' · '+escape(meta):'')+'</p></div><div class="activity-when">'+timestamp(event)+
        (Number.isFinite(event.duration_ms)?'<span>'+escape(duration(event.duration_ms))+'</span>':'')+'</div></li>';
    }).join('')+'</ul>';
  }
  function renderActivity(){
    const events=activities(activityFilter);
    const filters=activityFilters.map(([key,label])=>
      '<button type="button" data-activity-filter="'+key+'" aria-pressed="'+(activityFilter===key)+'">'+label+'</button>'
    ).join('');
    const rows=events.slice(0,activityLimit).map(event=>{
      const text=activityText(event);
      const name=event.lead_id&&data.leads[event.lead_id]?
        '<button class="text-button" type="button" data-lead="'+escape(event.lead_id)+'">'+escape(text.name)+'</button>':escape(text.name);
      return '<tr><td data-label="Person">'+name+'</td><td data-label="Activity"><strong>'+escape(text.action)+'</strong><span>'+escape(text.space)+'</span></td>'+
        '<td data-label="When">'+timestamp(event)+'</td><td data-label="Time viewed">'+escape(duration(event.duration_ms))+'</td>'+
        '<td data-label="Browser">'+escape(text.browser)+'</td><td data-label="Device">'+escape(text.device)+'</td></tr>';
    }).join('');
    $('#workspace').innerHTML='<div class="full-content"><div class="inventory-heading"><div><h2>Activity</h2><p>'+
      number(events.length)+' '+(events.length===1?'event':'events')+'</p></div></div>'+
      '<div class="filter-chips" role="group" aria-label="Filter activity">'+filters+'</div>'+
      (rows?'<table class="activity-table"><thead><tr><th>Person</th><th>Activity</th><th>When</th><th>Time viewed</th><th>Browser</th><th>Device</th></tr></thead><tbody>'+rows+'</tbody></table>':
        '<p class="empty">'+(query||activityFilter?'No matching activity.':'No activity yet.')+'</p>')+
      (events.length>activityLimit?'<div class="activity-pagination"><button type="button" class="button" data-more-activity>Show more activity</button></div>':'')+'</div>';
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
        '<details class="appearance-details"><summary>Highlight appearance</summary>'+
        '<div class="appearance-controls"><label class="preset-check"><input id="use-preset" type="checkbox" '+(!row.highlight_color?'checked':'')+'>Use availability colour</label>'+
        '<div class="color-row"><input id="edit-color-picker" type="color" value="'+appearance.color+'" aria-label="Pick highlight colour">'+
        '<input id="edit-color" type="text" value="'+appearance.color+'" maxlength="7" aria-label="Highlight hex colour"></div>'+
        '<div class="swatches" role="group" aria-label="Preset colours">'+swatches+'</div>'+
        '<label class="opacity-control">Fill opacity <output id="opacity-label" for="edit-opacity">'+opacity+'%</output>'+
        '<input id="edit-opacity" type="range" min="0" max="65" value="'+opacity+'"></label>'+
        '<div id="colour-preview" class="preview-highlight" style="--status:'+appearance.color+';--preview-opacity:'+appearance.opacity+'">'+escape(appearance.label)+' · '+escape(row.title)+'</div></div></details>';
    }else if(mode==='lead'){
      const lead=editor.row,events=data.events.filter(event=>event.lead_id===id);
      const views=events.filter(isView),viewed=[...new Set(views.map(event=>event.item_id))];
      const durations=views.filter(event=>Number.isFinite(event.duration_ms));
      const viewTime=durations.length?durations.reduce((sum,event)=>sum+event.duration_ms,0):null;
      editor.stage=lead.stage;
      const stagesHtml=Object.entries(stages).map(([key,label])=>
        '<button type="button" data-lead-stage="'+key+'" aria-pressed="'+(lead.stage===key)+'">'+label+'</button>'
      ).join('');
      const interests=ids=>ids.map(key=>'<button type="button" data-interest="'+escape(key)+'">'+escape(data.inventory[key]?.title||key)+'</button>').join('');
      body.innerHTML='<section><div class="lead-contact"><a href="mailto:'+escape(lead.email)+'">'+escape(lead.email)+'</a>'+
        '<a href="tel:'+escape(lead.phone.replace(/[^+0-9]/g,''))+'">'+escape(lead.phone)+'</a></div>'+
        '<dl class="lead-totals"><div><dt>Time viewed</dt><dd>'+escape(duration(viewTime))+'</dd></div>'+
        '<div><dt>Last active</dt><dd>'+date(lead.last_seen)+'</dd></div></dl></section>'+
        '<section><h3>Follow-up stage</h3><div class="status-choices">'+stagesHtml+'</div>'+
        '<label class="assignee">Assigned salesperson<input id="lead-assignee" maxlength="80" value="'+escape(lead.assigned_to)+'"></label>'+
        '<label>Next follow-up<input type="date" id="lead-due" value="'+escape(lead.follow_up||'')+'"></label><label>Notes<textarea id="lead-notes" maxlength="4000">'+escape(lead.notes)+'</textarea></label></section>'+
        '<section><h3>Favourites · '+lead.favorites.length+'</h3><div class="interest-list">'+interests(lead.favorites)+'</div></section>'+
        '<section><h3>Viewed spaces · '+viewed.length+'</h3><div class="interest-list">'+interests(viewed)+'</div></section>'+
        '<section><h3>Recent activity</h3>'+recentActivity(events.slice(0,20),false)+'</section>';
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
  const menu=$('.workspace-menu'),settingsToggle=$('#settings-toggle'),settingsPanel=$('#settings-panel');
  function setMenu(open,{focus=false}={}){
    settingsPanel.inert=!open;
    settingsToggle.setAttribute('aria-expanded',String(open));
    if(focus)settingsToggle.focus();
  }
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
      }else if(editor.mode==='lead'){await store.updateLead({id:editor.id,version:editor.row.version,stage:editor.stage,assigned_to:$('#lead-assignee').value,follow_up:$('#lead-due').value,notes:$('#lead-notes').value});$('#edit-dialog').close();toast('Follow-up saved.');}
      else{for(const input of document.querySelectorAll('[data-palette]'))await store.setPalette(input.dataset.palette,input.value);$('#edit-dialog').close();toast('Highlight presets updated.');}
    }catch(err){error('#editor-error',err)}finally{button.disabled=false}
  };
  document.addEventListener('click',e=>{
    const visitorLink=e.target.closest('.visitor-link');
    if(visitorLink&&window.__TAURI__){e.preventDefault();window.__TAURI__.core.invoke('crm_open_visitor');return}
    const button=e.target.closest('button'),lead=e.target.closest('[data-lead]');
    if(lead){openEditor('lead',lead.dataset.lead);return}if(!button)return;
    if(button.dataset.tab){
      const next=button.dataset.tab;
      if(next===tab)return;
      if(tab!=='dashboard'||next!=='activity')clearSearch();
      if(next==='activity'&&button.closest('.dashboard-card')){
        activityFilter='';activityLimit=activityPageSize;
      }
      tab=next;render();return;
    }
    if(button.dataset.showStatus){tab='inventory';allFloors=true;statusFilter=button.dataset.showStatus;clearSearch();render();return}
    if(button.hasAttribute('data-all-floors')){allFloors=true;clearSearch();render();return}
    if(button.dataset.floor){floor=Number(button.dataset.floor);allFloors=false;clearSearch();render();return}
    if(button.dataset.statusFilter!==undefined){statusFilter=button.dataset.statusFilter;render();return}
    if(button.hasAttribute('data-clear-inventory')){statusFilter='';clearSearch();render();$('#crm-search').focus();return}
    if(button.dataset.edit){openEditor('inventory',button.dataset.edit);return}
    if(button.dataset.dueOnly){
      if(button.dataset.dueOnly==='open'){tab='leads';stageFilter='';clearSearch();dueOnly=true}
      else dueOnly=!dueOnly;
      render();return;
    }
    if(button.dataset.stageFilter!==undefined){stageFilter=button.dataset.stageFilter;render();return}
    if(button.dataset.activityFilter!==undefined){activityFilter=button.dataset.activityFilter;activityLimit=activityPageSize;render();return}
    if(button.hasAttribute('data-more-activity')){
      const nextRow=activityLimit+1;
      activityLimit+=activityPageSize;
      render();
      const row=$('.activity-table tbody tr:nth-child('+nextRow+')');
      if(row){row.tabIndex=-1;row.focus()}
      return;
    }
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
    if(button.dataset.interest){const row=data.inventory[button.dataset.interest];if(row){$('#edit-dialog').close();floor=row.floor;allFloors=false;tab='inventory';statusFilter='';clearSearch();render()}return}
  });
  document.addEventListener('input',e=>{if(e.target.id==='edit-color-picker'||e.target.id==='edit-color'){editor.customColour=true;$('#use-preset').checked=false;previewColor(e.target.value)}if(e.target.id==='edit-opacity'){
      $('#opacity-label').textContent=e.target.value+'%';
      $('#colour-preview').style.setProperty('--preview-opacity',Number(e.target.value)/100);
    }});
  document.addEventListener('change',e=>{if(e.target.id!=='use-preset')return;editor.customColour=true;if(e.target.checked)previewColor(data.palette[editor.status]||data.palette.available)});
  let searchFrame=0;
  $('#crm-search').oninput=e=>{
    query=e.target.value.trim().toLowerCase();
    activityLimit=activityPageSize;
    if(!searchFrame)searchFrame=requestAnimationFrame(()=>{searchFrame=0;render()});
  };
  $('#palette-button').onclick=()=>{setMenu(false,{focus:true});if(data)openEditor('palette')};
  $('#logout-button').onclick=()=>{setMenu(false);store.logout()};
  function download(name,value){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  $('#export-button').onclick=()=>{setMenu(false,{focus:true});if(!data)return;download('aurora-sales-workspace.json',data);toast('Workspace exported.')};
  function previewImport(payload){if(payload?.format!=='yetbuilt-aurora-appearance'||!Array.isArray(payload.items)||!Array.isArray(payload.palette))throw Error('Choose an Aurora appearance preset from Studio.');confirm('Apply Studio appearance?',payload.palette.length+' preset colours and '+payload.items.length+' mapped spaces will update for everyone viewing Aurora.',async()=>{await store.importAppearance(payload);toast('Studio appearance applied to Aurora.')})}
  $('#import-button').onclick=()=>{setMenu(false,{focus:true});$('#appearance-file').click()};
  $('#appearance-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>200000)throw Error('Choose a smaller appearance preset.');previewImport(JSON.parse(await file.text()))}catch(err){toast(err.message)}finally{e.target.value=''}};
  settingsToggle.onclick=()=>setMenu(settingsPanel.inert);
  document.addEventListener('pointerdown',e=>{
    if(!settingsPanel.inert&&!menu.contains(e.target))setMenu(false);
  });
  menu.addEventListener('focusout',e=>{
    if(e.relatedTarget&&!menu.contains(e.relatedTarget))setMenu(false);
  });
  settingsPanel.querySelector('.visitor-link').addEventListener('click',()=>setMenu(false,{focus:true}));
  menu.addEventListener('keydown',e=>{
    const keys=['ArrowDown','ArrowUp','Home','End'];
    if(e.key==='Escape'&&!settingsPanel.inert){
      e.preventDefault();
      setMenu(false,{focus:true});
    }else if(keys.includes(e.key)&&(!settingsPanel.inert||e.key.startsWith('Arrow'))){
      e.preventDefault();
      setMenu(true);
      const buttons=[...settingsPanel.querySelectorAll('button,a')];
      const selected=buttons.indexOf(document.activeElement);
      const next=e.key==='Home'||selected<0&&e.key==='ArrowDown'?0:
        e.key==='End'||selected<0?buttons.length-1:
          (selected+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length;
      buttons[next]?.focus();
    }
  });
  function authChanged(){
    const person=store.identity();
    $('#sales-login').hidden=!!person;
    $('#login-header').hidden=!!person;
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
    tab='dashboard';
    floor=9;allFloors=false;dueOnly=false;stageFilter='';statusFilter='';activityFilter='';activityLimit=activityPageSize;clearSearch();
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
    passwordToggle.textContent=show?'Hide':'Show';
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
