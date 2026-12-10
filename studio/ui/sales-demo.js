'use strict';
(() => {
  const dialog=$('#sales-demo-dialog'), mapping=$('#sales-inventory-link');
  const statuses={'Available':'available','Reserved':'reserved','Booked':'booked','Sold':'sold','On hold':'on_hold'};
  mapping.innerHTML='<option value="">Not linked to Aurora demo</option>'+YetbuiltAuroraCatalog.map(row=>'<option value="'+row.id+'">'+row.id+' · '+esc(row.title)+'</option>').join('');
  window.YetbuiltStudioSales={refresh(){mapping.value=current()?.salesId||''}};
  mapping.onchange=()=>{const r=current();if(!r)return;checkpoint();if(mapping.value)r.salesId=mapping.value;else delete r.salesId;changed()};
  $('#highlight-color-picker').onchange=e=>{const hex=$('#highlight-color');hex.value=e.target.value;hex.dispatchEvent(new Event('change'))};
  function base(){const url=new URL($('#sales-demo-url').value);if(url.username||url.password||!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw Error('Use an HTTPS website URL, or HTTP on localhost.');url.search='';url.hash='';if(!url.pathname.endsWith('/'))url.pathname+='/';return url}
  async function open(path){const url=new URL(path,base()).href;checkpoint();project.salesDemoUrl=base().href;changed();if(window.__TAURI__)await invokeStudio('open_sales_demo',{url});else window.open(url,'_blank','noopener')}
  function payload(){const items=new Map();for(const scene of project.scenes)for(const row of scene.regions){if(!row.salesId)continue;if(items.has(row.salesId))throw Error('More than one hotspot is mapped to '+row.salesId+'. Keep one mapping per space.');if(!statuses[row.status])throw Error('Choose an availability preset for '+row.title+'.');items.set(row.salesId,{id:row.salesId,status:statuses[row.status],color:appearance.validColor(row.appearance?.color)?row.appearance.color:null,opacity:Math.min(.65,appearance.resolve(row,project).opacity)})}return {format:'yetbuilt-aurora-appearance',version:1,palette:appearance.presets(project).filter(p=>statuses[p.label]).map(p=>({status:statuses[p.label],color:p.color})),items:[...items.values()].sort((a,b)=>(a.id.startsWith('F')?0:1)-(b.id.startsWith('F')?0:1))}}
  const action=fn=>async()=>{try{$('#sales-demo-message').textContent='';await fn()}catch(error){$('#sales-demo-message').textContent=error.message||String(error)}};
  $('#sales-demo').onclick=()=>{$('#file-menu').open=false;$('#sales-demo-url').value=project.salesDemoUrl||'https://yuminoona.github.io/Yetbuilt/';$('#sales-demo-message').textContent='Map hotspots under Appearance → Aurora demo mapping to publish their status and colors.';dialog.showModal()};
  $('#close-sales-demo').onclick=()=>dialog.close();
  $('#open-sales-crm').onclick=action(()=>open('crm.html'));
  $('#open-sales-visitor').onclick=action(()=>open('./?building=aurora#tower/9'));
  $('#preview-sales-presets').onclick=action(()=>{const hash=encodeURIComponent(JSON.stringify(payload()));if(hash.length>28000)throw Error('Export the preset file and import it in the CRM instead.');return open('crm.html#import='+hash)});
  $('#export-sales-presets').onclick=action(async()=>{const contents=JSON.stringify(payload(),null,2);if(window.__TAURI__)await invokeStudio('export_file',{title:'Aurora appearance',tour:false,contents});else{const url=URL.createObjectURL(new Blob([contents],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='aurora-appearance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
})();
