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
export const passwordIterations=100000;
export const normalizeId=id=>typeof id==='string'&&id.length<=80?id.trim().toLowerCase():'';

async function passwordHash(password,salt){
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:passwordIterations},key,256);
  return new Uint8Array(bits);
}

export async function passwordAccount(id,password){
  const username=normalizeId(id);
  if(!username||typeof password!=='string'||password.length<10||password.length>256)throw Error('Set CRM_ID and a CRM_PASSWORD of 10 to 256 characters.');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  return {id:username,name:id.trim(),salt:encode(salt),hash:encode(await passwordHash(password,salt))};
}

export async function authenticate(id,password,accounts){
  const username=normalizeId(id);
  if(!username||typeof password!=='string'||!password||password.length>256)return null;
  const people=JSON.parse(accounts||'[]');
  const person=people.find(entry=>entry.id===username);
  const salt=person?decode(person.salt):new Uint8Array(16);
  const actual=await passwordHash(password,salt);
  if(!person||!crypto.subtle.timingSafeEqual(actual,decode(person.hash)))return null;
  return {sub:person.id,role:'staff',name:person.name,auth:'password'};
}
