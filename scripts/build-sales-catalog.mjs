import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),browser={};
new Function('window',readFileSync(resolve(root,'dist/plan-variants.js'),'utf8'))(browser);
const overrides=new Function(readFileSync(resolve(root,'dist/floor-overrides.js'),'utf8')+';return YetbuiltFloorOverride')();
const items=[];
for(let floor=1;floor<=20;floor++){
  const config=overrides.layout('aurora',floor)||browser.YetbuiltPlans.layout(floor),prefix=String(floor).padStart(2,'0');
  items.push({id:'F'+prefix,floor,unit:null,title:'Floor '+prefix,kind:'floor'});
  for(const [unit,value] of Object.entries(config.units))items.push({id:prefix+unit,floor,unit,title:value.title||'Residence '+prefix+unit,kind:config.kind||'residence',bhk:value.bhk||null,carpet:value.carpet});
}
for(const folder of ['dist','studio/ui'])writeFileSync(resolve(root,folder,'sales-catalog.js'),'window.YetbuiltAuroraCatalog='+JSON.stringify(items)+';\n');
writeFileSync(resolve(root,'cloud/catalog.json'),JSON.stringify(items,null,2)+'\n');
console.log('Built Aurora sales catalog: '+items.length+' floor and space records.');
