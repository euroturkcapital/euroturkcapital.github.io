/* EuroTurk Capital data layer: Supabase when online (outside the Claude preview), otherwise this device only. */
(function(){
const C=window.ETC_CFG||{};
const inClaude=/claude\.ai|claudeusercontent|claude\.site/.test(location.hostname)||!!(window.claude&&window.claude.use);
const cloud=!!(C.url&&C.key&&!inClaude&&location.protocol.startsWith("http"));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 del(k){try{localStorage.removeItem(k)}catch(e){}}};
const SS={get(k,d){try{const v=sessionStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
const mail=u=>{u=u.trim().toLowerCase();return u.includes("@")?u:u+"@"+(C.domain||"euroturkcapital.github.io")};
/* sessions: admin in sessionStorage (closes with the tab), users in localStorage */
const SK={adm:"etc_sb_adm",usr:"etc_sb_usr"};
function store(kind){return kind==="adm"?SS:LS}
function sess(kind){return store(kind).get(SK[kind],null)}
function setSess(kind,s){s?store(kind).set(SK[kind],{at:s.access_token,rt:s.refresh_token,exp:Date.now()+(s.expires_in||3600)*1000-60000,uid:s.user&&s.user.id}):store(kind).del(SK[kind])}
async function token(kind){const s=sess(kind);if(!s)return null;if(Date.now()<s.exp)return s.at;
 try{const r=await fetch(C.url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:C.key,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:s.rt})});
  if(!r.ok){setSess(kind,null);return null}const j=await r.json();setSess(kind,j);return j.access_token}catch(e){return null}}
async function req(path,{method="GET",body,kind,headers={},raw}={}){const h={apikey:C.key,...headers};const tk=kind?await token(kind):null;if(tk)h.Authorization="Bearer "+tk;
 if(body!==undefined&&!raw)h["Content-Type"]="application/json";
 const r=await fetch(C.url+path,{method,headers:h,body:raw?body:body!==undefined?JSON.stringify(body):undefined});
 const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){j=txt}
 if(!r.ok){const m=(j&&(j.msg||j.message||j.error_description||j.error))||("HTTP "+r.status);const e=new Error(m);e.status=r.status;throw e}return j}
const rpc=(fn,p,kind)=>req("/rest/v1/rpc/"+fn,{method:"POST",body:{p},kind});

/* ---------- key/value site content ---------- */
const KVK="etc_kv";
function kvCache(){return LS.get(KVK,{})}
async function kvRefresh(){if(!cloud)return kvCache();const rows=await req("/rest/v1/site_kv?select=k,v");const o={};(rows||[]).forEach(r=>o[r.k]=r.v);LS.set(KVK,o);return o}
async function kvSet(k,v){const o=kvCache();o[k]=v;if(cloud){await req("/rest/v1/site_kv?on_conflict=k",{method:"POST",kind:"adm",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:[{k,v,updated_at:new Date().toISOString()}]})}LS.set(KVK,o);return o}

/* ---------- visitor writes ---------- */
const push=(k,row,cap)=>{const a=LS.get(k,[]);a.push(row);LS.set(k,a.slice(-cap))};
let nid=Date.now();
async function logVisit(p){if(cloud){try{await rpc("log_visit",p)}catch(e){}}else push("etc_log",{id:++nid,t:new Date().toISOString(),...p,ip:""},2000)}
async function addLead(p){if(cloud){try{await rpc("add_lead",p)}catch(e){}}else push("etc_leads",{id:++nid,t:new Date().toISOString(),...p,st:"new",ip:""},1000)}
async function addComment(p){if(cloud){await rpc("add_comment",p,sess("usr")?"usr":undefined)}else push("etc_comments",{id:++nid,t:new Date().toISOString(),...p,approved:false,ip:""},500)}
async function myComments(){if(!cloud)return null;if(!sess("usr"))return {err:"nosess"};try{const r=await rpc("my_comments",{},"usr");return Array.isArray(r)?r:{err:"bad"}}catch(e){console.warn("my_comments",e);return {err:e.status===401||e.status===403?"auth":"rpc",msg:e.message}}}
async function deleteMyComment(id){if(!cloud||!sess("usr"))return false;try{return !!(await rpc("delete_my_comment",{id},"usr"))}catch(e){return false}}
async function approvedComments(){if(cloud){try{return await req("/rest/v1/comments?select=id,t,name,text,project&approved=eq.true&order=t.desc&limit=30")}catch(e){return[]}}return LS.get("etc_comments",[]).filter(c=>c.approved).reverse()}

/* ---------- admin ---------- */
const LOC={visits:"etc_log",leads:"etc_leads",comments:"etc_comments"};
async function adminLogin(user,pw){
 if(!cloud)return {err:"local"};
 try{const r=await fetch(C.url+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:C.key,"Content-Type":"application/json"},body:JSON.stringify({email:mail(user),password:pw})});
  const j=await r.json();if(!r.ok)return {err:r.status===429?"rate":"bad"};
  setSess("adm",j);let a;try{a=await req("/rest/v1/admins?select=uid",{kind:"adm"})}catch(e){setSess("adm",null);return {err:"db",msg:e.message}}
  if(!a||!a.length){setSess("adm",null);return {err:"notadmin"}}
  const now=Date.now();SS.set("etc_adm",{tok:"sb",start:now,last:now});SS.set("etc_admmail",mail(user));await myPerms();return {ok:true}}catch(e){return {err:"net",msg:String(e&&e.message||e)}}}
function adminLogout(){setSess("adm",null);SS.del("etc_admmail");SS.del("etc_admperm");window.ETCSEC&&ETCSEC.adminOut()}
async function list(table,{limit=1000,order="t.desc",since}={}){
 if(!cloud){if(table==="profiles"){const a=LS.get("etc_accts",{});return Object.entries(a).map(([u,v])=>({id:u,username:u,name:v.user&&v.user.name||"",phone:v.user&&v.user.phone||"",data:{fav:v.fav||[],cmp:v.cmp||[],user:v.user||null},created_at:v.created||"",last_seen:v.at?new Date(v.at).toISOString():"",last_ip:"",dev:""}))}
  let a=LS.get(LOC[table],[]).slice().reverse();if(since)a=a.filter(r=>r.t>=since);return a.slice(0,limit)}
 let q=`/rest/v1/${table}?select=*&order=${order}&limit=${limit}`;if(since)q+="&t=gte."+encodeURIComponent(since);return req(q,{kind:"adm"})}
async function update(table,id,patch){
 if(!cloud){if(table==="profiles")return;const a=LS.get(LOC[table],[]).map(r=>r.id===id?{...r,...patch}:r);LS.set(LOC[table],a);return}
 return req(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,{method:"PATCH",kind:"adm",headers:{Prefer:"return=minimal"},body:patch})}
async function remove(table,id){
 if(!cloud){if(table==="profiles"){const a=LS.get("etc_accts",{});delete a[id];LS.set("etc_accts",a);return}LS.set(LOC[table],LS.get(LOC[table],[]).filter(r=>r.id!==id));return}
 return req(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,{method:"DELETE",kind:"adm",headers:{Prefer:"return=minimal"}})}
async function clear(table){if(!cloud){LS.del(LOC[table]);return}return req(`/rest/v1/${table}?id=gt.0`,{method:"DELETE",kind:"adm",headers:{Prefer:"return=minimal"}})}
/* photos */
async function upload(file,folder){
 if(!cloud){return await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(file)})}
 const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");const path=(folder||"misc")+"/"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)+"."+ext;
 await req("/storage/v1/object/media/"+path,{method:"POST",kind:"adm",raw:true,body:file,headers:{"Content-Type":file.type||"image/jpeg","x-upsert":"true","cache-control":"31536000"}});
 return C.url+"/storage/v1/object/public/media/"+path}
async function delMedia(url){if(!cloud||!url.startsWith(C.url))return;const path=url.split("/object/public/media/")[1];if(path)return req("/storage/v1/object/media/"+path,{method:"DELETE",kind:"adm"})}

/* ---------- site users (username + password) ---------- */
async function userSignup(un,pw,name){const r=await fetch(C.url+"/auth/v1/signup",{method:"POST",headers:{apikey:C.key,"Content-Type":"application/json"},body:JSON.stringify({email:mail(un),password:pw,data:{username:un,name}})});
 const j=await r.json();if(!r.ok){const m=(j.msg||j.message||j.error_description||"")+"";return {err:/already|registered|exists/i.test(m)?"taken":r.status===429?"rate":/password/i.test(m)?"weak":"net"}}
 if(!j.access_token)return {err:"confirm"};setSess("usr",j);
 try{await req("/rest/v1/profiles",{method:"POST",kind:"usr",headers:{Prefer:"return=minimal"},body:{id:j.user.id,username:un,name}})}catch(e){}userTouch(window.ETCDEV||"");return {ok:true}}
async function userLogin(un,pw){const r=await fetch(C.url+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:C.key,"Content-Type":"application/json"},body:JSON.stringify({email:mail(un),password:pw})});
 const j=await r.json();if(!r.ok)return {err:r.status===429?"rate":"bad"};
 try{const ad=await fetch(C.url+"/rest/v1/admins?select=uid",{headers:{apikey:C.key,Authorization:"Bearer "+j.access_token}}).then(x=>x.ok?x.json():[]);
  if(ad&&ad.length){setSess("adm",j);const now=Date.now();SS.set("etc_adm",{tok:"sb",start:now,last:now});SS.set("etc_admmail",mail(un));await myPerms();return {ok:true,admin:true}}}catch(e){}
 setSess("usr",j);
 let p=null;try{p=(await req("/rest/v1/profiles?select=*&id=eq."+j.user.id,{kind:"usr"}))[0]||null}catch(e){}
 if(!p){try{await req("/rest/v1/profiles",{method:"POST",kind:"usr",headers:{Prefer:"return=minimal"},body:{id:j.user.id,username:un,name:(j.user.user_metadata||{}).name||un}})}catch(e){}}
 userTouch(window.ETCDEV||"");return {ok:true,profile:p}}
let saveT=null;
function userSave(data){if(!cloud||!sess("usr"))return;clearTimeout(saveT);saveT=setTimeout(async()=>{const s=sess("usr");if(!s)return;
 try{await req("/rest/v1/profiles?id=eq."+s.uid,{method:"PATCH",kind:"usr",headers:{Prefer:"return=minimal"},body:{data,name:data.user&&data.user.name||null,phone:data.user&&data.user.phone||null}})}catch(e){}},800)}
async function userTouch(dev){if(cloud&&sess("usr")){try{await rpc("touch_profile",{dev},"usr")}catch(e){}}}
async function userDelete(){const s=sess("usr");if(!cloud||!s)return;try{await req("/rest/v1/profiles?id=eq."+s.uid,{method:"PATCH",kind:"usr",headers:{Prefer:"return=minimal"},body:{data:{},name:null,phone:null}})}catch(e){}setSess("usr",null)}
function userLogout(){setSess("usr",null)}

async function admins(){return req("/rest/v1/rpc/list_admins",{method:"POST",kind:"adm",body:{}})}
async function addAdmin(email,perms){return req("/rest/v1/rpc/add_admin",{method:"POST",kind:"adm",body:{p_email:email.trim().toLowerCase(),...(perms?{p_perms:perms}:{})}})}
async function setAdminPerms(uid,perms){return req("/rest/v1/rpc/set_admin_perms",{method:"POST",kind:"adm",body:{p_uid:uid,p_perms:perms}})}
/* permissions of the signed-in admin: {owner,perms}. Before the permissions SQL is run, the column is missing => full access (old behaviour). */
async function myPerms(){if(!cloud||!sess("adm"))return null;let o;
 try{const a=await req("/rest/v1/admins?select=owner,perms",{kind:"adm"});o=a&&a[0]?{owner:!!a[0].owner,perms:a[0].perms||[]}:{owner:false,perms:[]}}
 catch(e){if(e.status===400||/column/i.test(e.message||""))o={owner:true,perms:[],legacy:true};else return SS.get("etc_admperm",null)}
 SS.set("etc_admperm",o);return o}
function can(p){if(!cloud)return true;const o=SS.get("etc_admperm",null);if(!o)return true;return !!(o.owner||(o.perms||[]).includes(p))}
function isOwner(){if(!cloud)return true;const o=SS.get("etc_admperm",null);return !o||!!o.owner}
async function removeAdmin(uid){return req("/rest/v1/rpc/remove_admin",{method:"POST",kind:"adm",body:{p_uid:uid}})}
async function adminPassword(pw){if(!cloud)return {err:"local"};try{await req("/auth/v1/user",{method:"PUT",kind:"adm",body:{password:pw}});return {ok:true}}catch(e){return {err:e.message}}}
window.ETCDB={myPerms,can,isOwner,setAdminPerms,adminEmail:()=>SS.get("etc_admmail",""),cloud,adminPassword,admins,addAdmin,removeAdmin,inClaude,kvCache,kvRefresh,kvSet,logVisit,addLead,addComment,approvedComments,myComments,deleteMyComment,adminLogin,adminLogout,list,update,remove,clear,upload,delMedia,
 userSignup,userLogin,userSave,userTouch,userDelete,userLogout,hasUserSess:()=>!!sess("usr")};
})();
