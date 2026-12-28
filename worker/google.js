// Checks a "Sign in with Google" ID token: signed by Google, issued for this site and not expired.
const CERTS='https://www.googleapis.com/oauth2/v3/certs';
let cached={keys:null,until:0};
// Google rotates its keys; they are kept only as long as its own cache header allows.
export async function googleKeys(now){
 if(cached.keys&&now<cached.until)return cached.keys;
 const response=await fetch(CERTS);
 if(!response.ok)throw Error('Google keys are unavailable');
 const age=/max-age=(\d+)/.exec(response.headers.get('cache-control')||'');
 cached={keys:(await response.json()).keys,until:now+(age?Number(age[1]):3600)*1000};
 return cached.keys;
}
const fromBase64=text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const readPart=text=>JSON.parse(new TextDecoder().decode(fromBase64(text)));
/** The token's claims, or null when anything about it is wrong. */
export async function verifyGoogleToken(token,clientId,now,keys=googleKeys){
 if(!clientId||typeof token!=='string'||token.length>4096)return null;
 const parts=token.split('.');
 if(parts.length!==3)return null;
 let header,claims,signature;
 try{header=readPart(parts[0]);claims=readPart(parts[1]);signature=fromBase64(parts[2])}catch{return null}
 if(header?.alg!=='RS256')return null;
 const jwk=(await keys(now)).find(key=>key.kid===header.kid);
 if(!jwk)return null;
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,signature,new TextEncoder().encode(parts[0]+'.'+parts[1])))return null;
 if(!['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||claims.aud!==clientId)return null;
 if(typeof claims.exp!=='number'||claims.exp*1000<=now)return null;
 if(typeof claims.sub!=='string'||!claims.sub||claims.email_verified!==true||typeof claims.email!=='string')return null;
 return claims;
}
