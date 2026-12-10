import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import net from 'node:net';
import {passwordAccount,issue} from '../cloud/auth.mjs';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,basename} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'yetbuilt-live-')),port=await new Promise((resolve,reject)=>{const socket=net.createServer();socket.on('error',reject);socket.listen(0,'127.0.0.1',()=>{const port=socket.address().port;socket.close(()=>resolve(port))})}),secret='test-only-session-secret-at-least-32-characters';
const loginId='test-staff',password='test-only-password-never-deploy';
const account=JSON.stringify([await passwordAccount(loginId,password)]);
const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','--config','cloud/wrangler.jsonc','--port',String(port),'--persist-to',dir,'--var','ALLOWED_ORIGINS:'+JSON.parse(readFileSync('cloud/wrangler.jsonc','utf8')).vars.ALLOWED_ORIGINS,'--var','SESSION_SECRET:'+secret,'--var','SALES_ACCOUNTS:'+account],{stdio:['ignore','pipe','pipe'],windowsHide:true,env:{...process.env,WRANGLER_SEND_METRICS:'false'}});
let output='';const ready=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Live test service startup timed out: '+output.slice(-1500))),60000);const onData=chunk=>{output+=chunk;if(output.includes('Ready on')){clearTimeout(timeout);resolve()}};child.stdout.on('data',onData);child.stderr.on('data',onData);child.on('exit',code=>{clearTimeout(timeout);reject(Error('Live service exited '+code+': '+output.slice(-1500)))})});
const sockets=[];
async function call(path,body,token){const response=await fetch('http://127.0.0.1:'+port+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:response.status,data:await response.json()}}
function client(){const ws=new WebSocket('ws://127.0.0.1:'+port+'/live');sockets.push(ws);return new Promise((resolve,reject)=>{ws.addEventListener('message',()=>resolve(ws),{once:true});ws.addEventListener('error',reject,{once:true})})}
function next(ws){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Cross-client live update did not arrive')),5000);ws.addEventListener('message',e=>{clearTimeout(timer);resolve(JSON.parse(e.data))},{once:true})})}
try{
  await ready;
  const customOrigin='https://yetbuilt.venusapp.in';
  const preflight=await fetch('http://127.0.0.1:'+port+'/snapshot',{method:'OPTIONS',headers:{Origin:customOrigin,'Access-Control-Request-Method':'GET'}});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),customOrigin);
  const custom=await fetch('http://127.0.0.1:'+port+'/snapshot',{headers:{Origin:customOrigin}});assert.equal(custom.status,200);assert.equal(custom.headers.get('access-control-allow-origin'),customOrigin);
  assert.equal((await fetch('http://127.0.0.1:'+port+'/snapshot',{headers:{Origin:'https://unrelated.example'}})).status,403);
  assert.equal((await call('/sales/snapshot')).status,401);
  assert.equal((await call('/sales/login',{id:loginId,password:'bad'})).status,401);
  assert.equal((await call('/sales/login',{id:'wrong-id',password})).status,401);
  assert.equal((await call('/sales/login',{accessKey:password})).status,401);
  const oldSession=await issue({sub:'owner',role:'staff',name:'Legacy owner'},secret);
  assert.equal((await call('/sales/snapshot',undefined,oldSession)).status,401);
  const login=await call('/sales/login',{id:loginId.toUpperCase(),password});assert.equal(login.status,200);const token=login.data.token;
  const one=await client(),two=await client(),fresh=await call('/snapshot');
  assert.deepEqual(fresh.data.leads,{});
  const update={id:'09A',version:fresh.data.inventory['09A'].version,status:'sold',color:null,opacity:.3};
  const first=next(one),second=next(two),sale=await call('/sales/inventory',update,token);assert.equal(sale.status,200);assert.equal((await first).revision,(await second).revision);
  assert.equal((await call('/snapshot')).data.inventory['09A'].status,'sold');
  assert.equal((await call('/snapshot')).data.inventory.F09.status,'mixed');
  assert.equal((await call('/sales/inventory',update,token)).status,409);
  assert.equal((await call('/sales/inventory',update)).status,401);
  const noConsent=await call('/visitor/register',{details:{name:'Alex',email:'alex@example.com',phone:'+910000000004',consent:false},favorites:[]});assert.equal(noConsent.status,400);
  const registered=await call('/visitor/register',{details:{name:'Alex',email:'alex@example.com',phone:'+910000000004',consent:true},favorites:['09A']});assert.equal(registered.status,200);const visitor=registered.data.token,id=registered.data.person.id;
  assert.equal(Object.keys((await call('/snapshot')).data.leads).length,0,'Public snapshots cannot disclose contacts');
  assert.equal((await call('/sales/snapshot',undefined,visitor)).status,401);
  assert.equal((await call('/sales/inventory',update,visitor)).status,403);
  await call('/visitor/record',{kind:'unit_view',item:'09A'},visitor);
  await call('/visitor/favorite',{item:'09B',saved:true},visitor);
  const own=(await call('/snapshot',undefined,visitor)).data.leads[id];assert.ok(!('notes' in own)&&!('assigned_to' in own),'Visitor snapshots must exclude sales notes');
  const staff=await call('/sales/snapshot',undefined,token);assert.equal(staff.data.leads[id].favorites.length,2);assert.ok(staff.data.events.some(e=>e.kind==='unit_view'&&e.lead_id===id));
  const before=staff.data;const imported=await call('/sales/appearance',{format:'yetbuilt-aurora-appearance',version:1,palette:[{status:'sold',color:'#112233'}],items:[{id:'F09',status:'available',color:null,opacity:.2},{id:'missing',status:'available',color:null,opacity:.2}]},token);assert.equal(imported.status,400);assert.deepEqual((await call('/sales/snapshot',undefined,token)).data,before,'Invalid imports must be atomic');
  await call('/sales/undo',{id:sale.data.result},token);assert.equal((await call('/snapshot')).data.inventory.F09.status,'available');
  await call('/visitor/withdraw',{},visitor);assert.equal((await call('/sales/snapshot',undefined,token)).data.leads[id],undefined);
  console.log('Live service passed: independent WebSocket clients, shared sales, auth boundaries, private contacts, consent, activity, stale edits, atomic imports and undo.');
}finally{for(const ws of sockets)ws.close();if(process.platform==='win32')spawnSync('taskkill',['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});else{child.kill();await new Promise(resolve=>{if(child.exitCode!==null)resolve();else child.once('exit',resolve)})}try{if(dirname(resolve(dir))===resolve(tmpdir())&&basename(dir).startsWith('yetbuilt-live-'))rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}catch{}}
