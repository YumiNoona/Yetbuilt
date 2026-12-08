import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../studio/ui/'+name,import.meta.url),'utf8');
const dom=read('index.html');
const ids=[...dom.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'Duplicate editor control');
for(const match of read('editor.js').matchAll(/\$\('#([\w-]+)'\)/g)){
  assert(ids.includes(match[1]),'Missing editor control '+match[1]);
}
const context=vm.createContext({window:{}});
vm.runInContext(read('geometry-tools.js'),context);
context.YetbuiltGeometry=context.window.YetbuiltGeometry;
vm.runInContext(read('studio-export.js'),context);
const points=[[.15,.2],[.8,.25],[.82,.4],[.1,.45]];
const scene={id:'tower',title:'Tower',width:800,height:600,image:'data:image/png;base64,AA==',
  regions:[{id:'floor',title:'Level',points,radius:28,targetSceneId:'plan'}]};
const project={title:'Tour </script>',startSceneId:'tower',scenes:[scene,{...scene,id:'plan',regions:[]}]};
const html=context.window.YetbuiltExport.html(project);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1);
new vm.Script(scripts[0][1]);
const data=JSON.parse(scripts[0][1].slice('const project='.length,scripts[0][1].indexOf(';(function portableViewer')));
assert.equal(data.title,project.title);
assert.equal(data.scenes[0].regions[0].outline,context.YetbuiltGeometry.roundedPath(points,800,600,28));
assert.equal(data.scenes[0].regions[0].targetSceneId,'plan');
assert(!('outline' in scene.regions[0]),'Export changed the editable project');
console.log('Checked editor controls, portable tour data and exported hotspot curves.');
