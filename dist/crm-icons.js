'use strict';
window.YetbuiltCRMIcon=name=>{
  const controls={
    eye:'<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff:'<path d="m3 3 18 18M10 6.2a11 11 0 0 1 2-.2c6.4 0 10 6 10 6a14 14 0 0 1-3 3.3M6 7.7A15 15 0 0 0 2 12s3.6 6 10 6a11 11 0 0 0 3.5-.6"/>',
    enter:'<path d="M14 3h5v18h-5M3 12h11m-4-4 4 4-4 4"/>'
  };
  const paths={search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',down:'<path d="m6 9 6 6 6-6"/>',chevron:'<path d="m9 5 7 7-7 7"/>',external:'<path d="M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',inventory:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2m-6 6v-3h4v3"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a3 3 0 0 1 0 6m4 10v-3a6 6 0 0 0-3-5"/>',activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',palette:'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-4c-1-1 0-3 2-3h2a3 3 0 0 0 3-3 9 9 0 0 0-9-8Z"/><circle cx="7" cy="10" r=".6"/><circle cx="10" cy="7" r=".6"/><circle cx="15" cy="7" r=".6"/><circle cx="18" cy="10" r=".6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',upload:'<path d="M12 17V3m-5 5 5-5 5 5M4 17v4h16v-4"/>',logout:'<path d="M10 3H4v18h6m4-14 5 5-5 5m-6-5h13"/>',check:'<path d="m4 12 5 5L20 5"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',key:'<circle cx="8" cy="9" r="5"/><path d="m12 13 8 8m-4-4 3-3m-6 0 3-3"/>',edit:'<path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14z"/>'};
  return '<svg class="crm-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(controls[name]||paths[name]||paths.chevron)+'</svg>';
};
document.querySelectorAll('[data-crm-icon]').forEach(el=>el.innerHTML=YetbuiltCRMIcon(el.dataset.crmIcon));

if(window.__TAURI__)document.querySelectorAll('.crm-header a').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();window.__TAURI__.core.invoke('crm_open_visitor')}));
