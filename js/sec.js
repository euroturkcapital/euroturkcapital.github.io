/* EuroTurk Capital — shared login security (client side). Passwords are never stored: only salted PBKDF2-SHA256 hashes. */
(function(){
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
async function pbk(pw,salt,it){const k=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveBits"]);return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:it||120000,hash:"SHA-256"},k,256))}
async function sha(x){return hex(await crypto.subtle.digest("SHA-256",enc.encode(x)))}
function ctEq(a,b){a=String(a);b=String(b);let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0}
function salt(){const a=new Uint8Array(16);crypto.getRandomValues(a);return hex(a)}
const LK="etc_lock";
function lockGet(){try{return JSON.parse(localStorage.getItem(LK)||"{}")}catch(e){return{}}}
function lockPut(o){try{localStorage.setItem(LK,JSON.stringify(o))}catch(e){}}
/* 5 wrong tries -> locked 1 min, then 2, 4, 8... up to 60 min */
function locked(un){const o=lockGet()[un];if(!o||!o.until)return 0;const r=o.until-Date.now();return r>0?Math.ceil(r/1000):0}
function fail(un){const all=lockGet(),o=all[un]||{n:0,k:0};o.n++;if(o.n>=5){o.k=(o.k||0)+1;o.until=Date.now()+Math.min(60,2**(o.k-1))*60000;o.n=0}all[un]=o;lockPut(all);return o.until&&o.until>Date.now()}
function ok(un){const all=lockGet();delete all[un];lockPut(all)}
function strong(pw){return pw.length>=8&&/[a-zA-Z]/.test(pw)&&/\d/.test(pw)}
/* admin */
const AK="etc_adm",IDLE=30*60000,MAX=8*3600000;
function isAdminName(un){return /@/.test(un)}
function adminOn(){try{const o=JSON.parse(sessionStorage.getItem(AK)||"null");if(!o)return false;const now=Date.now();if(now-o.last>IDLE||now-o.start>MAX){sessionStorage.removeItem(AK);return false}o.last=now;sessionStorage.setItem(AK,JSON.stringify(o));return true}catch(e){return false}}
function adminOut(){try{sessionStorage.removeItem(AK)}catch(e){}}
window.ETCSEC={pbk,sha,ctEq,salt,locked,fail,ok,strong,isAdminName,adminOn,adminOut};
})();
