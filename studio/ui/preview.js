'use strict';
if (parent!==window) {
  const snapshot=parent.workbench.snapshot();
  if(snapshot){
    const page=new DOMParser().parseFromString(snapshot.markup,'text/html');
    document.head.append(page.querySelector('style'));
    document.body.replaceChildren(...page.body.children);
    window.project=snapshot.model;
    portableViewer(snapshot.selection);
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!document.querySelector('.image-view.open,.scene-menu.open')) parent.workbench.close();
    },true);
  }
}
