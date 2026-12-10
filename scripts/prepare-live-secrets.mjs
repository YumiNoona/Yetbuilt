import {randomBytes} from 'node:crypto';
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {passwordAccount} from '../cloud/auth.mjs';

const {CRM_ID,CRM_PASSWORD}=parseEnv(readFileSync('.env','utf8'));
const accounts=JSON.stringify([await passwordAccount(CRM_ID,CRM_PASSWORD)]);
mkdirSync('.openai',{recursive:true});
const accountsPath='.openai/aurora-accounts.json';
writeFileSync(accountsPath,JSON.stringify({SALES_ACCOUNTS:accounts}));
if(process.argv.includes('--accounts-only')){
  console.log('Prepared the private Cloudflare account file.');
}else{
  const path='.openai/aurora-live-secrets.json';
  const sessionSecret=existsSync(path)?JSON.parse(readFileSync(path,'utf8')).SESSION_SECRET:randomBytes(48).toString('base64url');
  writeFileSync(path,JSON.stringify({SESSION_SECRET:sessionSecret,SALES_ACCOUNTS:accounts}));
  writeFileSync('cloud/.dev.vars','SESSION_SECRET='+JSON.stringify(sessionSecret)+'\nSALES_ACCOUNTS='+JSON.stringify(accounts)+'\n');
  console.log('Prepared the private Cloudflare credentials and local Worker environment.');
}
