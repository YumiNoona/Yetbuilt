/* Shared Aurora service. No local inventory fallback or public sales credentials. */
(function(root){
  'use strict';
  root.YetbuiltLiveSales={create({staff=false}={}){
    const config=root.YetbuiltSalesConfig||{},listeners=new Set(),native=!!root.__TAURI__&&staff;
    let socket,retry,heartbeat,lastMessage=0,attempt=0,closed=false,staffToken='',staffIdentity=null,connection='connecting';
    const visitorKey='yetbuilt.aurora.visitorToken';
    const changed=()=>listeners.forEach(fn=>fn());
    function endpoint(){const url=new URL(config.url);if(url.username||url.password||!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw Error('Live service not configured.');return url.href.replace(/\/$/,'')}
    const readVisitor=()=>{try{return localStorage.getItem(visitorKey)||''}catch{return ''}};
    async function request(path,body,keepalive=false){
      let result;
      if(native)result=await root.__TAURI__.core.invoke('crm_http',{path,body:body??null});
      else{
        const token=staff?staffToken:readVisitor(),response=await fetch(endpoint()+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000),keepalive});
        result=await response.json();
        if(!response.ok){if(response.status===401&&staff){staffToken='';staffIdentity=null;root.dispatchEvent(new Event('yetbuilt:sales-auth'))}throw Error(result.error||'Could not reach the live service.')}
      }
      if(result?.error){if(result.status===401&&staff){staffIdentity=null;staffToken='';root.dispatchEvent(new Event('yetbuilt:sales-auth'))}throw Error(result.error)}
      return result;
    }
    function connect(){
      if(closed)return;
      try{
        const url=new URL(endpoint()+'/live');
        url.protocol=url.protocol==='https:'?'wss:':'ws:';
        socket=new WebSocket(url);
        socket.onopen=()=>{
          lastMessage=Date.now();attempt=0;connection='live';
          heartbeat=setInterval(ping,25000);
          changed();
        };
        socket.onmessage=e=>{lastMessage=Date.now();if(e.data!=='pong')changed()};
        socket.onclose=()=>{
          clearInterval(heartbeat);
          if(closed)return;
          connection='reconnecting';changed();
          retry=setTimeout(connect,Math.min(30000,1000*2**Math.min(attempt++,5))+Math.random()*500);
        };
      }catch{connection='unconfigured';changed()}
    }
    function ping(){
      if(document.hidden||socket?.readyState!==WebSocket.OPEN)return;
      if(Date.now()-lastMessage>60000)socket.close();
      else socket.send('ping');
    }
    function resume(){
      if(closed||document.hidden||!socket)return;
      changed();
      if(socket.readyState===WebSocket.CLOSED){clearTimeout(retry);connect()}
      else ping();
    }
    document.addEventListener('visibilitychange',resume);
    root.addEventListener('online',resume);
    const write=async(command,args)=>{const result=await request('/sales/'+command,args);changed();return result.result};
    const visitor=async(command,args)=>{const result=await request('/visitor/'+command,args);changed();return result};
    return {
      async ready(){endpoint();if(!socket)connect();return true},snapshot:()=>request(staff?'/sales/snapshot':'/snapshot'),subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},connection:()=>connection,identity:()=>staffIdentity,
      async login(id,password){const result=await request('/sales/login',{id,password});staffToken=result.token||'';staffIdentity=result.staff;root.dispatchEvent(new Event('yetbuilt:sales-auth'));return result.staff},
      async logout(){staffToken='';staffIdentity=null;if(native)await root.__TAURI__.core.invoke('crm_logout');root.dispatchEvent(new Event('yetbuilt:sales-auth'))},
      updateInventory:args=>write('inventory',args),undoInventory:id=>write('undo',{id}),setPalette:(status,color)=>write('palette',{status,color}),updateLead:args=>write('lead',args),importAppearance:args=>write('appearance',args),
      async register(id,details,favorites){const result=await visitor('register',{details,favorites});localStorage.setItem(visitorKey,result.token);return result.person},
      record:(view,keepalive)=>request('/visitor/record',view,keepalive),favorite:(id,item,saved)=>visitor('favorite',{item,saved}),
      async withdraw(){await visitor('withdraw',{});localStorage.removeItem(visitorKey)},
      close(){closed=true;clearTimeout(retry);clearInterval(heartbeat);socket?.close();document.removeEventListener('visibilitychange',resume);root.removeEventListener('online',resume)}
    };
  }};
})(window);
