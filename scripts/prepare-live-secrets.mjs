import {randomBytes,createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
mkdirSync('.openai',{recursive:true});
const path='.openai/aurora-live-secrets.json';
if(existsSync(path)){console.log('Existing Aurora service secrets kept.');process.exit(0)}
const accessKey=randomBytes(32).toString('base64url'),secret=randomBytes(48).toString('base64url');
writeFileSync(path,JSON.stringify({SESSION_SECRET:secret,SALES_ACCESS_KEYS:JSON.stringify([{id:'owner',name:'Aurora Sales',hash:createHash('sha256').update(accessKey).digest('hex')}])}));
writeFileSync('.openai/Aurora Sales Access.txt','Aurora salesperson access key\n\n'+accessKey+'\n\nKeep this private. Enter it in the CRM sign-in screen.\n');
writeFileSync('cloud/.dev.vars','SESSION_SECRET='+JSON.stringify(secret)+'\nSALES_ACCESS_KEYS='+JSON.stringify(JSON.parse(readFileSync(path)).SALES_ACCESS_KEYS)+'\nALLOWED_ORIGINS="http://127.0.0.1:8474,http://127.0.0.1:8475,http://127.0.0.1:8476,http://tauri.localhost"\n');
console.log('Generated private access file in .openai; no credential values printed.');
