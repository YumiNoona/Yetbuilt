import {copyFileSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const release=resolve(root,'release');
const sharedTarget=process.env.CARGO_TARGET_DIR;
const apps=[
  {directory:'studio',binary:'yetbuilt-studio.exe',name:'YetBuilt Studio.exe'},
  {directory:'crm',binary:'yetbuilt-crm.exe',name:'YetBuilt CRM.exe'}
];

mkdirSync(release,{recursive:true});
for(const app of apps){
  const target=resolve(root,sharedTarget||app.directory+'/target');
  copyFileSync(resolve(target,'release',app.binary),resolve(release,app.name));
  console.log('Packaged release/'+app.name);
}
