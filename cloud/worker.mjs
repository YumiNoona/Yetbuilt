import {DurableObject} from 'cloudflare:workers';
import {initialData,visibleData,mutate} from './domain.mjs';
import {verify,issue,authenticate,digest} from './auth.mjs';
function json(value,status=200){return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})}
function flatten(data){const out=new Map([['meta',JSON.stringify({schema:data.schema,revision:data.revision,palette:data.palette})]]);for(const kind of ['inventory','leads'])for(const [id,row] of Object.entries(data[kind]))out.set(kind+':'+id,JSON.stringify(row));for(const kind of ['events','audit'])for(const row of data[kind])out.set(kind+':'+row.id,JSON.stringify(row));return out}
export class AuroraWorkspace extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS limits_expiry ON limits(expires)');
    const rows=this.sql.exec('SELECT id,value FROM records').toArray();this.data={schema:1,revision:1,palette:{},inventory:{},leads:{},events:[],audit:[]};
    if(rows.length){for(const row of rows){const value=JSON.parse(row.value);if(row.id==='meta')Object.assign(this.data,value);else{const [kind,id]=row.id.split(':');if(['events','audit'].includes(kind))this.data[kind].push(value);else this.data[kind][id]=value;}}for(const kind of ['events','audit'])this.data[kind].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));}
    else{this.data=initialData();this.persist(new Map(),this.data)}
  }
  persist(before,data){const next=flatten(data);this.ctx.storage.transactionSync(()=>{for(const [id,value] of next)if(before.get(id)!==value)this.sql.exec('INSERT INTO records(id,value) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value',id,value);for(const id of before.keys())if(!next.has(id))this.sql.exec('DELETE FROM records WHERE id=?',id)});}
  rate(id,maximum,seconds){const now=Date.now();this.sql.exec('DELETE FROM limits WHERE expires<?',now);const row=this.sql.exec('SELECT count,expires FROM limits WHERE id=?',id).toArray()[0];if(row?.count>=maximum)throw Object.assign(Error('Too many requests. Please try again shortly.'),{status:429});this.sql.exec('INSERT INTO limits(id,count,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1',id,row?.expires||now+seconds*1000);}
  async fetch(request){
    try{
      const url=new URL(request.url),path=url.pathname.replace(/\/$/,''),ip=await digest(request.headers.get('CF-Connecting-IP')||'native');
      this.rate('requests:'+ip,240,60);
      if(path==='/health')return json({ok:true,version:'1.0.0',storage:'sqlite',realtime:'websocket'});
      if(path==='/live'){
        if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required.'},426);
        if(this.ctx.getWebSockets(ip).length>=16)return json({error:'Too many live connections.'},429);
        const pair=new WebSocketPair(),[client,server]=Object.values(pair);this.ctx.acceptWebSocket(server,[ip]);server.send(JSON.stringify({revision:this.data.revision}));return new Response(null,{status:101,webSocket:client});
      }
      const bearer=request.headers.get('Authorization')?.replace(/^Bearer /,'');
      const claims=await verify(bearer,this.env.SESSION_SECRET);
      const identity=claims?.role==='staff'&&claims.auth!=='password'?null:claims;
      if(path==='/snapshot'&&request.method==='GET')return json(visibleData(this.data,identity));
      if(path==='/sales/snapshot'&&request.method==='GET'){if(identity?.role!=='staff')return json({error:'Sign in to the sales workspace.'},401);return json(visibleData(this.data,identity));}
      if(request.method!=='POST')return json({error:'Route not found.'},404);
      if(Number(request.headers.get('Content-Length'))>200000)return json({error:'Request too large.'},413);
      const text=await request.text();if(new TextEncoder().encode(text).length>200000)return json({error:'Request too large.'},413);let args;try{args=JSON.parse(text)}catch{return json({error:'Invalid request.'},400)}
      if(path==='/sales/login'){
        this.rate('login:'+ip,8,600);
        const staff=await authenticate(args?.id,args?.password,this.env.SALES_ACCOUNTS);
        if(!staff)return json({error:'Incorrect ID or password.'},401);
        return json({token:await issue(staff,this.env.SESSION_SECRET),staff:{id:staff.sub,name:staff.name}});
      }
      const command=path.split('/').pop();
      const routes={inventory:'/sales/inventory',undo:'/sales/undo',palette:'/sales/palette',lead:'/sales/lead',appearance:'/sales/appearance',register:'/visitor/register',record:'/visitor/record',favorite:'/visitor/favorite',withdraw:'/visitor/withdraw'};
      if(routes[command]!==path)return json({error:'Route not found.'},404);
      let actor=identity,token;
      if(command==='register'){
        this.rate('register:'+ip,5,600);
        actor=identity?.role==='visitor'?identity:{sub:crypto.randomUUID(),role:'visitor'};
        token=await issue(actor,this.env.SESSION_SECRET);
      }
      const next=structuredClone(this.data),result=mutate(next,command,args,actor,request.headers);next.revision++;
      this.persist(flatten(this.data),next);this.data=next;
      for(const socket of this.ctx.getWebSockets())try{socket.send(JSON.stringify({revision:next.revision}))}catch{try{socket.close(1011,'Reconnect')}catch{}}
      return json(command==='register'?{person:result,token}:{result,revision:next.revision});
    }catch(error){return json({error:error.status===500?'The live service could not complete this request.':error.message||'Request failed.'},error.status||(/changed|newer update/.test(error.message)?409:400))}
  }
  webSocketMessage(socket,message){if(message==='ping')socket.send('pong')}
  webSocketClose(socket,code){socket.close(code===1000?1000:1001,'Closed')}
  webSocketError(socket){try{socket.close(1011,'Reconnect')}catch{}}
}
export default {async fetch(request,env){
  const origin=request.headers.get('Origin'),allowed=(env.ALLOWED_ORIGINS||'').split(',');
  if(origin&&!allowed.includes(origin))return json({error:'Origin not allowed.'},403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin||allowed[0],'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'}});
  const response=await env.AURORA.get(env.AURORA.idFromName('aurora-v1')).fetch(request);
  if(response.status===101)return response;
  const result=new Response(response.body,response);if(origin)result.headers.set('Access-Control-Allow-Origin',origin);result.headers.set('Vary','Origin');return result;
}};
