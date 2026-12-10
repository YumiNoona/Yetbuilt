const encoder=new TextEncoder();
const encode=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const decode=value=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
async function key(secret){if(!secret||secret.length<32)throw Object.assign(Error('The live service is not configured.'),{status:503});return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
export async function digest(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('')}
export async function issue(identity,secret){const now=Math.floor(Date.now()/1000),payload=encode(encoder.encode(JSON.stringify({...identity,aud:'yetbuilt-aurora',iat:now,exp:now+(identity.role==='staff'?28800:2592000)})));return payload+'.'+encode(await crypto.subtle.sign('HMAC',await key(secret),encoder.encode(payload)))}
export async function verify(value,secret){
  if(!value)return null;
  try{const [payload,signature,extra]=value.split('.');if(!payload||!signature||extra)return null;if(!await crypto.subtle.verify('HMAC',await key(secret),decode(signature),encoder.encode(payload)))return null;const claims=JSON.parse(new TextDecoder().decode(decode(payload)));if(claims.aud!=='yetbuilt-aurora'||claims.exp<=Date.now()/1000||!['staff','visitor'].includes(claims.role)||typeof claims.sub!=='string')return null;return claims}catch{return null}
}
export async function authenticate(accessKey,accounts){
  if(typeof accessKey!=='string'||accessKey.length<32||accessKey.length>200)return null;
  const hash=await digest(accessKey);
  for(const person of JSON.parse(accounts||'[]')){if(typeof person.hash!=='string'||person.hash.length!==64)continue;let different=0;for(let n=0;n<64;n++)different|=person.hash.charCodeAt(n)^hash.charCodeAt(n);if(!different)return {sub:person.id,role:'staff',name:person.name}}
  return null;
}
