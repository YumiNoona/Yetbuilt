/* Browser-local Yetbuilt projects. Images and metadata share one IndexedDB record. */
window.YetbuiltStore = {
  async database() {
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('yetbuilt-studio',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('projects',{keyPath:'id'});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  },
  async run(mode, operation) {
    const db=await this.database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('projects',mode);
      let result;
      const request=operation(tx.objectStore('projects'));
      request.onsuccess=()=>result=request.result;
      tx.oncomplete=()=>{db.close();resolve(result)};
      tx.onerror=()=>{db.close();reject(tx.error)};
    });
  },
  all(){return this.run('readonly',s=>s.getAll())},
  save(project){return this.run('readwrite',s=>s.put(project))},
  remove(id){return this.run('readwrite',s=>s.delete(id))}
};
