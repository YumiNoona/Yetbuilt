'use strict';
async function browserProject(command, args) {
  const db = await new Promise((resolve,reject)=>{
    const req=indexedDB.open('yetbuilt-studio-browser',1);
    req.onupgradeneeded=()=> {
      req.result.createObjectStore('projects',{keyPath:'id'});
      req.result.createObjectStore('library',{keyPath:'id'});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try {
    return await new Promise((resolve,reject)=>{
      const writing=command==='save_project'||command==='remove_project';
      const tx=db.transaction(['projects','library'],writing?'readwrite':'readonly');
      const projects=tx.objectStore('projects'),library=tx.objectStore('library');
      let result;
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error||Error('Could not save project.'));
      if(command==='save_project'){
        const p=args.project;
        projects.put(p);
        library.put({id:p.id,title:p.title,scene_count:p.scenes.length,updated:Date.now()});
      }else if(command==='remove_project'){
        projects.delete(args.id);library.delete(args.id);
      }else if(command==='open_project'){
        const req=projects.get(args.id);req.onsuccess=()=>{result=req.result};
      }else if(command==='list_projects'){
        const req=library.getAll();
        req.onsuccess=()=>{result={projects:req.result.sort((a,b)=>b.updated-a.updated),unreadable:0}};
      }else reject(Error('Unknown Studio operation.'));
    });
  } finally {db.close()}
}
async function invokeStudio(command,args={}){
  if(window.__TAURI__)return window.__TAURI__.core.invoke(command,args);
  if(command==='editor_ready'||command==='finish_close')return;
  if(command!=='export_file'&&command!=='preview_tour')return browserProject(command,args);
  const preview=command==='preview_tour';
  const url=URL.createObjectURL(new Blob([args.contents],{type:preview||args.tour?'text/html;charset=utf-8':'application/json'}));
  const a=document.createElement('a');a.href=url;
  if(preview){a.target='_blank';a.rel='noopener'}
  else a.download=(args.title||'YetBuilt')+(args.tour?'.html':'.yb');
  a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  return true;
}
const YetbuiltStore = {
  save: project => invokeStudio('save_project', {project}),
  list: () => invokeStudio('list_projects'),
  open: id => invokeStudio('open_project', {id}),
  remove: id => invokeStudio('remove_project', {id})
};
