'use strict';
window.YetbuiltControls=(()=>{
  const controls=new WeakMap();
  const popup=document.createElement('div');
  popup.id='select-popup';popup.className='select-popup';popup.hidden=true;
  popup.setAttribute('role','listbox');
  document.body.append(popup);
  let active=null,index=-1,query='',queryTime=0;
  const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#icon-'+name+'"></use></svg>';
  function sync(){
    document.querySelectorAll('select').forEach(select=>{
      if(!controls.has(select)){
        const button=document.createElement('button');
        button.type='button';button.className='select-trigger';
        button.setAttribute('role','combobox');button.setAttribute('aria-haspopup','listbox');
        button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',popup.id);
        const label=select.closest('label');
        button.setAttribute('aria-label',select.getAttribute('aria-label')||label?.firstChild?.textContent.trim()||'Choose option');
        button.innerHTML='<span class="select-value"></span>'+icon('down');
        select.hidden=true;select.after(button);controls.set(select,button);
        button.addEventListener('click',e=>{e.preventDefault();active===select?close():open(select)});
        button.addEventListener('keydown',e=>keydown(e,select));
        select.addEventListener('change',sync);
      }
      const button=controls.get(select);
      button.querySelector('.select-value').textContent=select.selectedOptions[0]?.textContent||'Choose option';
      button.disabled=select.disabled;
    });
    if(active)close();
  }
  function close(){
    if(active){
      const button=controls.get(active);
      button.setAttribute('aria-expanded','false');
      button.removeAttribute('aria-activedescendant');
    }
    popup.hidden=true;popup.replaceChildren();active=null;index=-1;query='';
  }
  function highlight(next){
    if(!active)return;
    index=next;
    popup.querySelectorAll('[role=option]').forEach((item,i)=>{
      item.classList.toggle('highlighted',i===index);
    });
    if(index>=0){
      controls.get(active).setAttribute('aria-activedescendant','select-option-'+index);
      popup.children[index]?.scrollIntoView({block:'nearest'});
    }
  }
  function open(select){
    close();document.querySelector('#file-menu').open=false;active=select;
    const button=controls.get(select);
    button.focus({preventScroll:true});button.setAttribute('aria-expanded','true');
    popup.setAttribute('aria-label',button.getAttribute('aria-label'));
    [...select.options].forEach((option,i)=>{
      const item=document.createElement('div');
      item.id='select-option-'+i;item.className='select-option';
      item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(option.selected));
      item.setAttribute('aria-disabled',String(option.disabled));
      item.innerHTML=icon('check');
      const text=document.createElement('span');text.textContent=option.textContent;item.append(text);
      item.addEventListener('pointermove',()=>{if(!option.disabled)highlight(i)});
      item.addEventListener('click',()=>choose(i));popup.append(item);
    });
    const rect=button.getBoundingClientRect(),gap=6,margin=8;
    popup.hidden=false;
    popup.style.width=Math.min(innerWidth-2*margin,Math.max(rect.width,180))+'px';
    const below=innerHeight-rect.bottom-gap-margin,above=rect.top-gap-margin;
    const up=below<Math.min(popup.scrollHeight,240)&&above>below;
    popup.style.maxHeight=Math.max(40,Math.min(292,up?above:below))+'px';
    popup.style.left=Math.max(margin,Math.min(rect.left,innerWidth-popup.offsetWidth-margin))+'px';
    popup.style.top=(up?rect.top-gap-popup.offsetHeight:rect.bottom+gap)+'px';
    highlight(select.selectedIndex);
  }
  function choose(next){
    if(!active||next<0||active.options[next]?.disabled)return;
    const select=active,previous=select.selectedIndex;
    close();
    if(next!==previous){
      select.selectedIndex=next;
      select.dispatchEvent(new Event('input',{bubbles:true}));
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    sync();
  }
  function keydown(e,select){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Tab'){close();return}
    const isOpen=active===select;
    const keys=['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'];
    if(!keys.includes(e.key)&&e.key.length!==1)return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Escape'){close();return}
    if(!isOpen){open(select);if(keys.includes(e.key))return}
    if(e.key==='Enter'||e.key===' '){choose(index);return}
    const enabled=[...select.options].map((o,i)=>o.disabled?-1:i).filter(i=>i>=0);
    if(e.key==='Home'){highlight(enabled[0]);return}
    if(e.key==='End'){highlight(enabled.at(-1));return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const position=enabled.indexOf(index),step=e.key==='ArrowDown'?1:-1;
      highlight(enabled[Math.max(0,Math.min(enabled.length-1,position+step))]);return;
    }
    const now=performance.now();query=now-queryTime<650?query+e.key:e.key;queryTime=now;
    const match=enabled.find(i=>select.options[i].textContent.toLowerCase().startsWith(query.toLowerCase()));
    if(match!==undefined)highlight(match);
  }
  popup.addEventListener('pointerdown',e=>e.preventDefault());
  document.addEventListener('pointerdown',e=>{
    if(active&&!popup.contains(e.target)&&!controls.get(active).contains(e.target))close();
  },true);
  document.addEventListener('focusin',e=>{
    if(active&&e.target!==controls.get(active))close();
  });
  document.addEventListener('scroll',e=>{if(active&&!popup.contains(e.target))close()},true);
  window.addEventListener('resize',close);
  window.addEventListener('blur',close);
  return {sync,close};
})();
