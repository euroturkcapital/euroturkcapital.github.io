/* EuroTurk Capital — admin panel */
{
const DB=window.ETCDB,SEC=window.ETCSEC,root=document.getElementById("root"),mod=document.getElementById("mod"),mp=document.getElementById("mp");
const E=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const nf=n=>Number(n||0).toLocaleString("fa-IR");
const eur=n=>n?"€"+Number(n).toLocaleString("en-US"):"—";
const dt=t=>{if(!t)return"—";const d=new Date(t);return isNaN(d)?"—":d.toLocaleString("fa-IR",{year:"2-digit",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"})};
const dayKey=d=>{const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const RG={south:"جنوب آتن",center:"مرکز آتن",riviera:"ریویرای آتن",north:"شمال آتن",piraeus:"پیرائوس",west:"غرب آتن",east:"شرق آتیکا",thess:"تسالونیکی",other:"سایر مناطق یونان"};
const UST={av:"موجود",rs:"رزرو / فروخته",inq:"استعلام",ng:"در حال مذاکره",sn:"به‌زودی"};
const GVT={ok:"دارای شرایط (تأییدشده)",claim:"به گفتهٔ سازنده",verify:"در حال بررسی"};
const DEV={mobile:"موبایل",desktop:"کامپیوتر",tablet:"تبلت"};
const CNM={IR:"ایران",TR:"ترکیه",GR:"یونان",DE:"آلمان",AE:"امارات",US:"آمریکا",GB:"انگلستان",CA:"کانادا",NL:"هلند",FR:"فرانسه"};const CN=c=>c?(CNM[c]||c):"—";
const LST={new:"جدید",contacted:"تماس گرفته شد",done:"انجام شد",lost:"منصرف شد"};
function toast(m){const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2600)}
const BASE=(window.GRD||[]).map(d=>JSON.parse(JSON.stringify(d)));
let KV=DB.kvCache(),VIEW="dash",DATA={visits:[],leads:[],comments:[],profiles:[]},Q={};
const pov=()=>KV.pov||{edit:{},add:[],del:[]};
const site=()=>KV.site||{};
const IMG=x=>/^(https?:|data:)/.test(x)?x:"img/p/"+x;
function projects(){const o=pov(),del=new Set(o.del||[]);return BASE.map(d=>({...d,...(o.edit&&o.edit[d.code]||{}),_st:del.has(d.code)?"del":o.edit&&o.edit[d.code]?"edit":""})).concat((o.add||[]).map(d=>({...d,_st:del.has(d.code)?"del":"new"})))}
async function saveKV(k,v){try{KV=await DB.kvSet(k,v);toast("ذخیره شد ✓ (روی سایت اعمال می‌شود)");return true}catch(e){toast("ذخیره نشد: "+e.message);return false}}

/* ---------- auth ---------- */
function loginView(msg){
 root.innerHTML=`<div class="login"><form class="lbox" id="lf" autocomplete="on"><img src="img/logo.jpg" alt=""><h1>ورود مدیر سایت</h1>
 <label>ایمیل ادمین<input id="u" type="email" autocomplete="username" required class="ltr" placeholder="name@company.com"></label>
 <label>رمز عبور<input id="p" type="password" autocomplete="current-password" required class="ltr"></label>
 <div class="err" id="er">${E(msg||"")}</div><button class="btn g" type="submit" style="justify-content:center">ورود به پنل</button>
 <a class="btn" href="${HOME}" style="justify-content:center">بازگشت به سایت</a></form></div>`;
 document.getElementById("lf").onsubmit=async e=>{e.preventDefault();const u=document.getElementById("u").value,p=document.getElementById("p").value,er=document.getElementById("er"),b=e.target.querySelector("button");
  if(SEC.locked("@adm")){er.textContent=`به‌خاطر تلاش‌های ناموفق، ورود تا ${nf(Math.ceil(SEC.locked("@adm")/60))} دقیقه قفل است.`;return}
  b.disabled=true;er.textContent="در حال بررسی…";
  if(!DB.cloud){b.disabled=false;er.textContent="پنل مدیریت فقط روی نسخهٔ آنلاین سایت (euroturkcapital.github.io/greece) کار می‌کند.";return}
  const r=await DB.adminLogin(u,p);
  b.disabled=false;
  if(r.ok){SEC.ok("@adm");start();return}
  if(r.err!=="bad"&&r.err!=="notadmin"&&DB.cloud){er.textContent=r.err==="rate"?"تلاش زیاد؛ چند دقیقه بعد امتحان کنید.":r.err==="db"?"ورود انجام شد ولی جدول مدیران خوانده نشد (فایل SQL کامل اجرا نشده): "+(r.msg||""):"به سرور Supabase وصل نشد (اینترنت یا فیلترینگ؛ با VPN امتحان کنید). "+(r.msg||"");return}
  SEC.fail("@adm");
  er.textContent=SEC.locked("@adm")?`ورود تا ${nf(Math.ceil(SEC.locked("@adm")/60))} دقیقه قفل شد.`:r.err==="notadmin"?"این حساب دسترسی ادمین ندارد.":"ایمیل یا رمز عبور درست نیست."}}
function authed(){return SEC.adminOn()}
setInterval(()=>{if(VIEW&&document.getElementById("main")&&!authed()){loginView("نشست شما به‌خاطر عدم فعالیت بسته شد. دوباره وارد شوید.")}},60000);
document.addEventListener("click",()=>{if(document.getElementById("main"))SEC.adminOn()},true);
function logout(){DB.adminLogout();loginView("از پنل خارج شدید.")}

/* ---------- shell ---------- */
const NAV=[["dash",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',"داشبورد"],["visits",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',"بازدیدها"],["users",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/></svg>',"کاربران"],["projects",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4"/></svg>',"پروژه‌ها"],["leads",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H7l-3 3z"/><path d="M8 9h8M8 12h5"/></svg>',"درخواست‌ها"],["comments",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/></svg>',"نظرات"],["content",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>',"متن‌ها"],["media",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',"عکس‌ها"],["security",'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',"امنیت"]];
/* ---------- per-admin permissions ---------- */
const PERMS=[["پنل مدیریت",[["stats","دیدن داشبورد، آمار و بازدیدها (با IP)"],["stats_del","پاک کردن همهٔ بازدیدها"],["users","دیدن کاربران و اطلاعاتشان"],["users_del","حذف کاربران"],
 ["leads","دیدن درخواست‌ها، تیکت‌ها و سؤال‌های AI"],["leads_edit","تغییر وضعیت، یادداشت و پاسخ به تیکت‌ها"],["leads_del","حذف درخواست‌ها و تیکت‌ها"],
 ["rev","دیدن نظرهای در انتظار تأیید"],["rev_ok","تأیید یا لغو انتشار نظرها"],["rev_del","حذف نظرها"],
 ["proj","افزودن و ویرایش پروژه‌ها و عکس‌هایشان"],["proj_del","حذف یا بازگرداندن پروژه‌ها"],["texts","ویرایش نوشته‌های سایت"],["settings","تنظیمات: شمارهٔ واتساپ و نوار اعلان"],["media","عوض کردن عکس‌های صفحهٔ اول"]]],
 ["داخل خود سایت",[["site_edit","دکمهٔ «ویرایش سایت» (ویرایش مستقیم روی صفحه، طبق دسترسی‌های بالا)"]]]];
const ALLP=PERMS.flatMap(g=>g[1].map(x=>x[0])),PL=Object.fromEntries(PERMS.flatMap(g=>g[1]));
const PRESET={view:["stats","users","leads","rev"],support:["stats","leads","leads_edit","rev","rev_ok"],content:["proj","texts","media","site_edit"]};
const can=p=>DB.can?DB.can(p):true,owner=()=>DB.isOwner?DB.isOwner():true;
const NEED={dash:["stats"],visits:["stats"],users:["users"],projects:["proj","proj_del"],leads:["leads"],comments:["rev"],content:["texts","settings"],media:["media"],security:[]};
const okV=k=>!NEED[k]||!NEED[k].length||NEED[k].some(can);
const NAVX=()=>NAV.filter(n=>okV(n[0]));
const GATE=[["stats_del","#vclr"],["users_del","[data-ux]"],["leads_edit","[data-ls],[data-ln],[data-wr]"],["leads_del","[data-lx]"],["rev_ok","[data-ca]"],["rev_del","[data-cx]"],
 ["proj","#padd,[data-pe]"],["proj_del","[data-px],[data-pr]"],["settings","#sSave"],["texts","#tSave"],["media","[data-hi],[data-hr]"]];
function gate(m){GATE.forEach(([p,sel])=>{if(can(p))return;m.querySelectorAll(sel).forEach(e=>{
  if(e.id==="sSave"||e.id==="tSave"){const b=e.closest(".box");b&&b.remove();return}
  if(/^(SELECT|INPUT|TEXTAREA)$/.test(e.tagName)&&e.type!=="file"){e.disabled=true;e.title="دسترسی ندارید";return}
  (e.closest("label.btn")||e).remove()})})}
function shell(){const nNew=DATA.leads.filter(l=>l.st==="new"&&l.src!=="aiq").length,nC=DATA.comments.filter(c=>!c.approved).length,cur=NAVX().find(n=>n[0]===VIEW)||NAVX()[0];
 root.innerHTML=`<div class="mtop"><button class="hbg" id="hbg" aria-label="منو" aria-expanded="false"><span></span><span></span><span></span></button><b>${cur[1]}${cur[2]}</b><a class="btn s" href="${HOME}">سایت</a></div>
 <div class="scrim" id="scrim"></div>
 <div class="app"><aside class="side" id="side"><div class="brand"><img src="img/logo.jpg" alt=""><div><b>EuroTurk<span>Capital</span></b><small>پنل مدیریت</small></div></div>
 <nav class="nav">${NAVX().map(([k,i,l])=>`<button data-v="${k}" class="${VIEW===k?"on":""}"><span class="ni">${i}</span>${l}${k==="leads"&&nNew?`<span class="n">${nf(nNew)}</span>`:""}${k==="comments"&&nC?`<span class="n">${nf(nC)}</span>`:""}</button>`).join("")}</nav>
 <div class="foot"><a class="btn" href="${HOME}">↩ بازگشت به سایت</a><button class="btn r" id="lo">خروج از پنل</button></div></aside>
 <main id="main"></main></div>`;
 const side=document.getElementById("side"),sc=document.getElementById("scrim"),hb=document.getElementById("hbg");
 const tog=o=>{side.classList.toggle("open",o);sc.classList.toggle("on",o);hb.setAttribute("aria-expanded",o);document.body.style.overflow=o?"hidden":""};
 hb.onclick=()=>tog(!side.classList.contains("open"));sc.onclick=()=>tog(false);
 root.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{tog(false);VIEW=b.dataset.v;try{history.replaceState(null,"","#"+VIEW)}catch(e){}render();scrollTo(0,0)});
 document.getElementById("lo").onclick=logout}
function head(t,extra=""){return `<div class="top"><h2>${t}</h2><div class="tools">${extra}<button class="btn s" data-reload>${svgI("ref",16)}بروزرسانی</button></div></div>
 <div class="mode ${DB.cloud?"c":"l"}">${DB.cloud?"✓ متصل به دیتابیس آنلاین؛ داده‌ها مربوط به همهٔ بازدیدکننده‌ها و همهٔ دستگاه‌هاست.":"حالت پیش‌نمایش (لینک Claude): داده‌ها فقط مربوط به همین دستگاه است و IP ثبت نمی‌شود. نسخهٔ کامل روی euroturkcapital.github.io/greece است."}</div>`}
async function load(){const TP={visits:"stats",leads:"leads",comments:"rev",profiles:"users"};const tasks=["visits","leads","comments","profiles"].filter(k=>can(TP[k])||(k==="comments"&&can("rev_ok"))).map(async k=>{try{DATA[k]=await DB.list(k,{limit:k==="visits"?5000:2000,order:k==="profiles"?"created_at.desc":"t.desc"})||[]}catch(e){DATA[k]=[];console.warn(k,e)}});
 try{KV=await DB.kvRefresh()}catch(e){}await Promise.all(tasks)}
function render(){if(!okV(VIEW))VIEW=(NAVX()[0]||["security"])[0];shell();const m=document.getElementById("main");Promise.resolve((V[VIEW]||V.dash)(m)).then(()=>gate(m));gate(m);m.querySelectorAll("[data-reload]").forEach(b=>b.onclick=async()=>{b.disabled=true;await load();render()})}
async function start(){root.innerHTML=`<div class="login"><div class="lbox"><img src="img/logo.jpg" alt=""><h1>در حال بارگذاری داده‌ها…</h1></div></div>`;
 try{DB.myPerms&&await DB.myPerms()}catch(e){}await load();const h=(location.hash||"").slice(1);if(NAVX().some(n=>n[0]===h))VIEW=h;render()}

/* ---------- views ---------- */
const V={};
const cnt=(a,f)=>{const o={};a.forEach(x=>{const k=f(x)||"نامشخص";o[k]=(o[k]||0)+1});return Object.entries(o).sort((a,b)=>b[1]-a[1])};
const HOME=location.pathname.replace(/admin\.html$/,"")||"./";
const KIC={ref:'<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 4v5h-5"/>',ar:'<path d="M9 18l6-6-6-6"/>',al:'<path d="M15 18l-6-6 6-6"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',up:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',usr:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/>',
 msg:'<path d="M4 4h16v12H7l-3 3z"/>',star:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>',bld:'<path d="M3 21h18M5 21V7l7-4 7 4v14M10 21v-4h4v4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>'};
const svgI=(k,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KIC[k]}</svg>`;
function spark(vals,col){const max=Math.max(1,...vals),n=vals.length,pts=vals.map((v,i)=>`${(i/(n-1)*100).toFixed(1)},${(30-v/max*26).toFixed(1)}`).join(" ");
 return `<svg class="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,32 ${pts} 100,32" fill="${col}" fill-opacity=".18" stroke="none"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`}
function area(days,byDay){const vals=days.map(d=>byDay[d]||0),max=Math.max(1,...vals),n=vals.length;
 const P=vals.map((v,i)=>[i/(n-1)*100,95-v/max*85]),line=P.map(p=>p.map(x=>x.toFixed(1)).join(",")).join(" ");
 return `<div class="area"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c24f" stop-opacity=".55"/><stop offset="1" stop-color="#f3c24f" stop-opacity="0"/></linearGradient></defs>
 ${[25,50,75].map(y=>`<line x1="0" x2="100" y1="${y}" y2="${y}" stroke="#ffffff" stroke-opacity=".07" vector-effect="non-scaling-stroke"/>`).join("")}
 <polygon points="0,100 ${line} 100,100" fill="url(#ag)"/><polyline points="${line}" fill="none" stroke="#f3c24f" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
 <div class="dots">${P.map((p,i)=>`<i style="left:${p[0]}%;top:${p[1]}%" title="${nf(vals[i])}"></i>`).join("")}</div>
 <div class="ax">${days.map((d,i)=>`<span>${i%2?"":nf(+d.slice(8))}</span>`).join("")}</div><b class="mx">${nf(max)}</b></div>`}
const PAL=["#f3c24f","#3b7bff","#ff5a7a","#2fbf71","#a77bff","#40c4e0","#ff9f43"];
function donut(list,map){const tot=list.reduce((s,x)=>s+x[1],0);if(!tot)return `<div class="empty">هنوز داده‌ای نیست</div>`;let acc=0;
 const seg=list.slice(0,6).map(([k,v],i)=>{const a=acc/tot*360;acc+=v;return `${PAL[i]} ${a}deg ${acc/tot*360}deg`}).join(",");
 return `<div class="donut"><div class="ring" style="background:conic-gradient(${seg})"><span><b>${nf(tot)}</b><small>بازدید</small></span></div>
 <ul>${list.slice(0,6).map(([k,v],i)=>`<li><i style="background:${PAL[i]}"></i>${E(map?map[k]||k:k)}<b>${nf(Math.round(v/tot*100))}٪</b></li>`).join("")}</ul></div>`}
function hbars(list,map){const max=Math.max(1,...list.map(x=>x[1]));return list.length?`<div class="hb">${list.slice(0,6).map(([k,v],i)=>`<div><span>${E(map?map[k]||k:k)}</span><s><em style="width:${v/max*100}%;background:linear-gradient(90deg,${PAL[(i+1)%7]},${PAL[(i+1)%7]}99)"></em></s><b>${nf(v)}</b></div>`).join("")}</div>`:`<div class="empty">هنوز داده‌ای نیست</div>`}
V.dash=m=>{const v=DATA.visits,now=new Date(),today=dayKey(now);
 const days=[...Array(14)].map((_,i)=>{const d=new Date(now);d.setDate(d.getDate()-13+i);return dayKey(d)});
 const byDay={};v.forEach(x=>{const k=dayKey(x.t);byDay[k]=(byDay[k]||0)+1});
 const sum=(a,b)=>days.slice(a,b).reduce((s,d)=>s+(byDay[d]||0),0),w1=sum(7,14),w0=sum(0,7),gr=w0?Math.round((w1-w0)/w0*100):null;
 const uniq=new Set(v.filter(x=>dayKey(x.t)===today).map(x=>x.vid||x.ip)).size;
 const P=projects().filter(p=>p._st!=="del"),av=P.reduce((s,p)=>s+(p.u||[]).filter(u=>u[4]==="av").length,0);
 const ld=DATA.leads.filter(l=>l.st==="new"&&l.src!=="aiq").length,cw=DATA.comments.filter(c=>!c.approved).length;
 const ldDays=days.map(d=>DATA.leads.filter(l=>dayKey(l.t)===d).length),last7=days.slice(7).map(d=>byDay[d]||0);
 const h=now.getHours(),hi=h<12?"صبح بخیر":h<18?"روز بخیر":"عصر بخیر";
 const K=(ic,col,label,val,sub,sp)=>`<div class="kpi" style="--c:${col}"><div class="kh"><span class="ki">${svgI(ic)}</span><small>${label}</small></div><b>${val}</b><i>${sub}</i>${sp||""}</div>`;
 m.innerHTML=`<section class="hero"><div><small>${now.toLocaleDateString("fa-IR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</small><h2>${hi}، به پنل EuroTurk Capital خوش آمدید</h2>
 <p>${ld?`${nf(ld)} درخواست جدید منتظر پیگیری است.`:"درخواست جدیدی منتظر نیست."} ${cw?`${nf(cw)} نظر منتظر تأیید.`:""}</p>
 <div class="qa"><button data-go="projects" data-add>${svgI("plus",18)}افزودن پروژه</button><button data-go="leads">${svgI("msg",18)}درخواست‌ها</button><button data-go="content">${svgI("pen",18)}ویرایش متن‌ها</button><button data-go="media">${svgI("img",18)}عکس‌های صفحهٔ اول</button></div></div>
 <img src="img/logo.jpg" alt=""></section>
 <div class="mode ${DB.cloud?"c":"l"}">${DB.cloud?"● متصل به دیتابیس آنلاین؛ داده‌ها مربوط به همهٔ بازدیدکننده‌ها است.":"حالت پیش‌نمایش: داده‌ها فقط مربوط به همین دستگاه است."}<button class="btn s" data-reload>${svgI("ref",16)}بروزرسانی</button></div>
 <div class="kpis">
 ${K("eye","#f3c24f","بازدید امروز",nf(byDay[today]||0),`${nf(uniq)} بازدیدکنندهٔ یکتا`,spark(last7,"#f3c24f"))}
 ${K("up","#2fbf71","بازدید ۷ روز اخیر",nf(w1),gr==null?"—":`<em class="${gr>=0?"up":"dn"}">${gr>=0?"▲":"▼"} ${nf(Math.abs(gr))}٪</em> نسبت به هفتهٔ قبل`,spark(days.map(d=>byDay[d]||0),"#2fbf71"))}
 ${K("usr","#3b7bff","کاربران ثبت‌نامی",nf(DATA.profiles.length),`${nf(DATA.profiles.filter(p=>p.last_seen&&Date.now()-new Date(p.last_seen)<7*864e5).length)} فعال در ۷ روز`)}
 ${K("msg","#ff5a7a","درخواست‌های جدید",nf(ld),`از ${nf(DATA.leads.length)} درخواست`,spark(ldDays,"#ff5a7a"))}
 ${K("star","#a77bff","نظرات منتظر تأیید",nf(cw),`${nf(DATA.comments.length)} نظر کل`)}
 ${K("bld","#40c4e0","پروژه‌های فعال",nf(P.length),`${nf(av)} واحد موجود`)}</div>
 <div class="g2a"><div class="box"><h3>رشد سایت <small>بازدید ۱۴ روز اخیر</small></h3>${area(days,byDay)}</div><div class="box"><h3>دستگاه بازدیدکننده‌ها</h3>${donut(cnt(v,x=>x.dev),DEV)}</div></div>
 <div class="grid2"><div class="box"><h3>مرورگر</h3>${hbars(cnt(v,x=>x.br))}</div><div class="box"><h3>سیستم‌عامل</h3>${hbars(cnt(v,x=>x.os))}</div>
 <div class="box"><h3>منبع ورود</h3>${hbars(cnt(v,x=>x.ref||"مستقیم"))}</div><div class="box"><h3>کشور</h3>${hbars(cnt(v.filter(x=>x.country),x=>CN(x.country)))}</div></div>
 <div class="box"><h3>آخرین درخواست‌ها</h3><div class="feed">${DATA.leads.filter(l=>l.src!=="aiq").slice(0,6).map(l=>`<div><span class="ki" style="--c:#ff5a7a">${svgI("msg",18)}</span><p>${l.src==="ticket"?"🎫 ":""}${E((l.src==="ticket"?((LJ(l.text)||{}).sub||"")+" · "+((LJ(l.text)||{}).msg||""):(l.text||"")).slice(0,160))}<small>${dt(l.t)} · ${lsPill(l.st)}</small></p></div>`).join("")||`<div class="empty">درخواستی ثبت نشده</div>`}</div></div>`;
 m.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{VIEW=b.dataset.go;render();if(b.hasAttribute("data-add"))setTimeout(()=>{const a=document.getElementById("padd");a&&a.click()},50)})};
const lsPill=s=>`<span class="pill ${s==="new"?"new":s==="done"?"ok":"wait"}">${LST[s]||s}</span>`;
V.visits=m=>{const f=Q.v||{r:"7",d:""};const since=f.r==="all"?0:Date.now()-(+f.r)*864e5;
 const rows=DATA.visits.filter(x=>new Date(x.t)>=since&&(!f.d||x.dev===f.d)&&(!f.q||JSON.stringify(x).toLowerCase().includes(f.q.toLowerCase())));
 m.innerHTML=head("بازدیدها",`<select id="vr"><option value="1">امروز</option><option value="7">۷ روز</option><option value="30">۳۰ روز</option><option value="all">همه</option></select>
 <select id="vd"><option value="">همهٔ دستگاه‌ها</option><option value="mobile">موبایل</option><option value="desktop">کامپیوتر</option><option value="tablet">تبلت</option></select>
 <input id="vq" placeholder="جستجو: IP، مرورگر، کاربر…" value="${E(f.q||"")}"><button class="btn s" id="vcsv">کپی CSV</button><button class="btn s r" id="vclr">پاک‌کردن همه</button>`)+
 `<p>${nf(rows.length)} بازدید · ${nf(new Set(rows.map(r=>r.vid||r.ip)).size)} بازدیدکنندهٔ یکتا</p>
 <div class="scroll"><table><thead><tr><th>زمان</th><th>IP</th><th>کشور</th><th>کاربر</th><th>دستگاه</th><th>مرورگر</th><th>سیستم‌عامل</th><th>زبان</th><th>منبع</th><th>صفحه</th><th>شناسهٔ بازدیدکننده</th></tr></thead><tbody>
 ${rows.slice(0,800).map(x=>`<tr><td>${dt(x.t)}</td><td class="ltr">${E(x.ip||"—")}</td><td>${E(CN(x.country))}</td><td class="ltr">${E(x.usr||"—")}</td><td>${E(DEV[x.dev]||x.dev||"—")}</td><td>${E(x.br||"—")}</td><td>${E(x.os||"—")}</td><td class="ltr">${E(x.lang||"")}</td><td class="ltr">${E(x.ref||"مستقیم")}</td><td class="ltr">${E(x.page||"")}</td><td class="ltr">${E(x.vid||"")}</td></tr>`).join("")||`<tr><td colspan="11" class="empty">بازدیدی ثبت نشده</td></tr>`}</tbody></table></div>`;
 const set=()=>{Q.v={r:vr.value,d:vd.value,q:vq.value};V.visits(m);bindReload(m)};const vr=m.querySelector("#vr"),vd=m.querySelector("#vd"),vq=m.querySelector("#vq");vr.value=f.r;vd.value=f.d;
 vr.onchange=set;vd.onchange=set;vq.onchange=set;
 m.querySelector("#vcsv").onclick=()=>copy(["time,ip,country,user,device,browser,os,lang,ref,page,vid"].concat(rows.map(x=>[x.t,x.ip,x.country,x.usr,x.dev,x.br,x.os,x.lang,x.ref,x.page,x.vid].map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(","))).join("\n"));
 m.querySelector("#vclr").onclick=()=>ask("همهٔ بازدیدهای ثبت‌شده پاک شوند؟ این کار برگشت ندارد.",async()=>{await DB.clear("visits");DATA.visits=[];render()})};
function bindReload(m){gate(m);m.querySelectorAll("[data-reload]").forEach(b=>b.onclick=async()=>{b.disabled=true;await load();render()})}
function copy(t){navigator.clipboard.writeText(t).then(()=>toast("کپی شد ✓"),()=>toast("کپی نشد"))}
V.users=m=>{const q=(Q.u||"").toLowerCase();const rows=DATA.profiles.filter(u=>!q||JSON.stringify(u).toLowerCase().includes(q));
 const LV={};for(const v of DATA.visits){if(!v.usr)continue;const k=String(v.usr).toLowerCase();if(!LV[k]||new Date(v.t)>new Date(LV[k].t))LV[k]=v}
 const NV={};for(const v of DATA.visits){if(v.usr){const k=String(v.usr).toLowerCase();NV[k]=(NV[k]||0)+1}}
 m.innerHTML=head("کاربران",`<input id="uq" placeholder="جستجوی نام، یوزر، تلفن…" value="${E(Q.u||"")}">`)+
 `<div class="scroll"><table><thead><tr><th>نام کاربری</th><th>نام</th><th>جنسیت</th><th>تلفن</th><th>عضویت</th><th>آخرین ورود</th><th>آخرین IP</th><th>کشور</th><th>دستگاه</th><th>مرورگر · سیستم</th><th>بازدیدها</th><th>لایک‌ها</th><th>مقایسه</th><th></th></tr></thead><tbody>
 ${rows.map(u=>{const d=u.data||{},k=String(u.username||"").toLowerCase(),v=LV[k]||{};
  const pl=u.last_seen?new Date(u.last_seen):null,vl=v.t?new Date(v.t):null,last=pl&&vl?(pl>vl?u.last_seen:v.t):(u.last_seen||v.t||"");
  const ip=(pl&&vl&&vl>pl?v.ip:u.last_ip)||u.last_ip||v.ip||"",dev=u.dev||v.dev||"",ua=d.ua||{},bo=[v.br||ua.br,v.os||ua.os].filter(Boolean).join(" · ");
  return `<tr><td class="ltr">${E(u.username||"")}</td><td>${E(u.name||(d.user&&d.user.name)||"—")}</td><td>${({m:"آقا",f:"خانم"})[(d.user||{}).g]||"—"}</td><td class="ltr">${E(u.phone||(d.user&&d.user.phone)||"—")}</td><td>${dt(u.created_at)}</td><td>${last?dt(last):"—"}</td><td class="ltr">${E(ip||"—")}</td><td>${E(v.country?CN(v.country):"—")}</td><td>${E(DEV[dev]||dev||"—")}</td><td class="ltr">${E(bo||"—")}</td><td>${nf(NV[k]||0)}</td><td>${nf((d.fav||[]).length)}</td><td>${nf((d.cmp||[]).length)}</td>
 <td><button class="btn s" data-ud="${E(u.id)}">جزئیات</button> <button class="btn s r" data-ux="${E(u.id)}">حذف</button></td></tr>`}).join("")||`<tr><td colspan="14" class="empty">کاربری ثبت‌نام نکرده</td></tr>`}</tbody></table></div>`;
 m.querySelector("#uq").onchange=e=>{Q.u=e.target.value;V.users(m);bindReload(m)};
 m.querySelectorAll("[data-ux]").forEach(b=>b.onclick=()=>ask("اطلاعات این کاربر حذف شود؟",async()=>{try{await DB.remove("profiles",b.dataset.ux);DATA.profiles=DATA.profiles.filter(u=>u.id!==b.dataset.ux);render()}catch(e){toast(e.message)}}));
 m.querySelectorAll("[data-ud]").forEach(b=>b.onclick=()=>{const u=DATA.profiles.find(x=>x.id===b.dataset.ud),d=u.data||{},us=d.user||{};
  openM(`<h3>کاربر ${E(u.username)}</h3><div class="fg"><div><small>نام</small><p>${E(u.name||us.name||"—")}</p></div><div><small>تلفن</small><p class="ltr">${E(u.phone||us.phone||"—")}</p></div><div><small>بودجه</small><p>${us.bud?eur(us.bud):"—"}</p></div><div><small>اهداف</small><p>${E((us.goals||[]).join("، ")||"—")}</p></div></div>
  <div><small>پروژه‌های لایک‌شده</small><p>${E((d.fav||[]).join("، ")||"—")}</p><small>در مقایسه</small><p>${E((d.cmp||[]).join("، ")||"—")}</p></div><button class="btn" data-close>بستن</button>`)})};
const LJ=t=>{try{const o=JSON.parse(t);return o&&typeof o==="object"?o:null}catch(e){return null}};
const TST={new:"جدید",open:"در حال بررسی",done:"پاسخ داده شد",closed:"بسته شد"};
V.leads=m=>{const f=Q.l||"",tab=Q.lt||"req";
 const AI=DATA.leads.filter(l=>l.src==="aiq"),TK=DATA.leads.filter(l=>l.src==="ticket"),RQ=DATA.leads.filter(l=>l.src!=="aiq"&&l.src!=="ticket");
 const nNew=a=>a.filter(l=>l.st==="new").length;
 const tabs=`<div class="ltabs">${[["req","درخواست‌های کاربران",RQ],["tk","تیکت‌ها",TK],["ai","سؤال‌های دستیار AI",AI]].map(([k,t,arr])=>`<button data-lt="${k}" class="${tab===k?"on":""}">${t}<b>${nf(arr.length)}</b>${nNew(arr)&&k!=="ai"?`<em class="nw">${nf(nNew(arr))} جدید</em>`:""}</button>`).join("")}</div>`;
 const del=l=>`<button class="btn s r" data-lx="${l.id}">حذف</button>`;
 let body="";
 if(tab==="ai"){const rows=AI;
  body=`<p style="color:var(--mut)">هر سؤالی که بازدیدکننده‌ها از دستیار هوشمند سایت می‌پرسند، با پاسخی که گرفتند اینجا ثبت می‌شود.</p>
 <div class="scroll"><table><thead><tr><th>زمان</th><th>سؤال و پاسخ</th><th>کاربر</th><th>IP</th><th>دستگاه</th><th></th></tr></thead><tbody>
 ${rows.map(l=>{const o=LJ(l.text)||{q:l.text||""};return `<tr><td>${dt(l.t)}</td><td class="w"><div class="qa"><b>${E(o.q||"")}</b><span>${E(o.a||"")}</span></div></td><td class="ltr">${E(l.usr||"—")}</td><td class="ltr">${E(l.ip||"—")}</td><td>${E(DEV[l.dev]||l.dev||"—")}</td><td>${del(l)}</td></tr>`}).join("")||`<tr><td colspan="6" class="empty">هنوز سؤالی از دستیار پرسیده نشده</td></tr>`}</tbody></table></div>`}
 else if(tab==="tk"){const rows=TK.filter(l=>!f||l.st===f);
  body=`<p style="color:var(--mut)">تیکت‌هایی که بازدیدکننده‌ها از بخش «پشتیبانی و تیکت» سایت فرستاده‌اند. پاسخ را بنویسید و با دکمهٔ واتساپ برای همان شماره بفرستید.</p>
 <div class="row" style="margin:0 0 12px"><select id="tkf"><option value="">همهٔ تیکت‌ها</option>${Object.entries(TST).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div>
 ${rows.map(l=>{const o=LJ(l.text)||{msg:l.text||""};const ph=String(o.ph||"").replace(/[^\d+]/g,"");return `<div class="tk st-${E(l.st)}"><div class="row" style="justify-content:space-between"><h4>${E(o.sub||"تیکت")} ${o.tid?`<small class="ltr" style="color:var(--mut)">#${E(o.tid)}</small>`:""}</h4><select data-ls="${l.id}">${Object.entries(TST).map(([k,v])=>`<option value="${k}" ${l.st===k?"selected":""}>${v}</option>`).join("")}</select></div>
  <div class="meta"><span>${dt(l.t)}</span><span>${E(o.n||"بی‌نام")}</span><span class="ltr">${E(o.ph||"—")}</span>${o.p?`<span>پروژه: ${E(o.p)}</span>`:""}${l.usr?`<span class="ltr">@${E(l.usr)}</span>`:""}<span class="ltr">${E(l.ip||"")}</span><span>${E(DEV[l.dev]||l.dev||"")}</span></div>
  <div class="msg">${E(o.msg||"")}</div>
  <textarea data-ln="${l.id}" placeholder="پاسخ یا یادداشت شما…">${E(l.note||"")}</textarea>
  <div class="row">${ph.replace(/\D/g,"").length>=8?`<button class="btn s g" data-wr="${l.id}">پاسخ در واتساپ</button>`:`<span style="color:var(--mut);font-size:13px">شماره‌ای برای پاسخ وارد نشده</span>`}${del(l)}</div></div>`}).join("")||`<p class="empty">تیکتی ثبت نشده</p>`}`}
 else{const rows=RQ.filter(l=>!f||l.st===f);
  body=`<div class="row" style="margin:0 0 12px"><select id="lf2"><option value="">همه</option>${Object.entries(LST).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div>
 <p style="color:var(--mut)">هر بار که بازدیدکننده روی دکمه‌های واتساپ سایت می‌زند، متن درخواستش اینجا ثبت می‌شود.</p>
 <div class="scroll"><table><thead><tr><th>زمان</th><th>وضعیت</th><th>منبع</th><th>متن درخواست</th><th>کاربر</th><th>IP</th><th>دستگاه</th><th>یادداشت</th><th></th></tr></thead><tbody>
 ${rows.map(l=>`<tr><td>${dt(l.t)}</td><td><select data-ls="${l.id}">${Object.entries(LST).map(([k,v])=>`<option value="${k}" ${l.st===k?"selected":""}>${v}</option>`).join("")}</select></td>
 <td>${E({project:"صفحهٔ پروژه",ai:"دستیار ← واتساپ",site:"سایت"}[l.src]||l.src||"")}</td><td class="w">${E(l.text||"")}</td><td class="ltr">${E(l.usr||"—")}</td><td class="ltr">${E(l.ip||"—")}</td><td>${E(DEV[l.dev]||l.dev||"—")}</td>
 <td><input data-ln="${l.id}" value="${E(l.note||"")}" placeholder="یادداشت…" style="min-width:160px"></td><td>${del(l)}</td></tr>`).join("")||`<tr><td colspan="9" class="empty">درخواستی ثبت نشده</td></tr>`}</tbody></table></div>`}
 m.innerHTML=head("درخواست‌ها، تیکت‌ها و سؤال‌ها")+tabs+body;
 m.querySelectorAll("[data-lt]").forEach(b=>b.onclick=()=>{Q.lt=b.dataset.lt;Q.l="";V.leads(m);bindReload(m)});
 const s=m.querySelector("#lf2")||m.querySelector("#tkf");if(s){s.value=f;s.onchange=()=>{Q.l=s.value;V.leads(m);bindReload(m)}}
 m.querySelectorAll("[data-ls]").forEach(x=>x.onchange=async()=>{const id=+x.dataset.ls||x.dataset.ls;try{await DB.update("leads",id,{st:x.value});const l=DATA.leads.find(l=>String(l.id)===String(id));l&&(l.st=x.value);toast("ذخیره شد ✓")}catch(e){toast(e.message)}});
 m.querySelectorAll("[data-ln]").forEach(x=>x.onchange=async()=>{const id=+x.dataset.ln||x.dataset.ln;try{await DB.update("leads",id,{note:x.value});const l=DATA.leads.find(l=>String(l.id)===String(id));l&&(l.note=x.value);toast("ذخیره شد ✓")}catch(e){toast(e.message)}});
 m.querySelectorAll("[data-wr]").forEach(x=>x.onclick=async()=>{const id=x.dataset.wr,l=DATA.leads.find(l=>String(l.id)===String(id));if(!l)return;const o=LJ(l.text)||{};const ta=m.querySelector(`[data-ln="${id}"]`),rep=(ta&&ta.value.trim())||"";
  if(!rep){toast("اول متن پاسخ را بنویسید");ta&&ta.focus();return}
  let ph=String(o.ph||"").replace(/[^\d]/g,"");if(ph.startsWith("00"))ph=ph.slice(2);else if(ph.startsWith("0"))ph="98"+ph.slice(1);
  const nm=String(o.n||"").trim(),sal=nm?(o.g==="m"?"جناب آقای "+nm+"،":o.g==="f"?"سرکار خانم "+nm+"،":nm+" گرامی،"):"همراه گرامی،",msg=`سلام و وقت بخیر\n${sal}\n\nاز اینکه با EuroTurk Capital در ارتباط هستید صمیمانه سپاسگزاریم.\nدر پاسخ به تیکت شما${o.sub?" دربارهٔ «"+o.sub+"»":""}${o.tid?" با شمارهٔ پیگیری #"+o.tid:""}:\n\n${rep}\n\nاگر پرسش دیگری داشتید، با کمال میل در خدمتتان هستیم.\n\nبا احترام،\nتیم مشاوران EuroTurk Capital`;window.open("https://wa.me/"+ph+"?text="+encodeURIComponent(msg),"_blank","noopener");
  try{await DB.update("leads",isNaN(+id)?id:+id,{note:rep,st:"done"});l.note=rep;l.st="done";V.leads(m);bindReload(m)}catch(e){}});
 m.querySelectorAll("[data-lx]").forEach(x=>x.onclick=()=>ask("این مورد حذف شود؟",async()=>{const id=+x.dataset.lx||x.dataset.lx;await DB.remove("leads",id);DATA.leads=DATA.leads.filter(l=>String(l.id)!==String(id));render()}))};
V.comments=m=>{const rows=DATA.comments;
 m.innerHTML=head("نظرات")+`<p style="color:var(--mut)">نظرها فقط بعد از تأیید شما در بخش «نظرات مشتریان» سایت نمایش داده می‌شوند.</p>
 <div class="scroll"><table><thead><tr><th>زمان</th><th>وضعیت</th><th>نام</th><th>متن</th><th>پروژه</th><th>IP</th><th></th></tr></thead><tbody>
 ${rows.map(c=>`<tr><td>${dt(c.t)}</td><td>${c.approved?`<span class="pill ok">منتشرشده</span>`:`<span class="pill wait">منتظر تأیید</span>`}</td><td>${E(c.name||"—")}</td><td class="w">${E(c.text||"")}</td><td>${E(c.project||"")}</td><td class="ltr">${E(c.ip||"—")}</td>
 <td><button class="btn s ${c.approved?"":"g"}" data-ca="${c.id}">${c.approved?"عدم انتشار":"تأیید و انتشار"}</button> <button class="btn s r" data-cx="${c.id}">حذف</button></td></tr>`).join("")||`<tr><td colspan="7" class="empty">نظری ثبت نشده</td></tr>`}</tbody></table></div>`;
 m.querySelectorAll("[data-ca]").forEach(b=>b.onclick=async()=>{const c=DATA.comments.find(c=>String(c.id)===b.dataset.ca);try{await DB.update("comments",c.id,{approved:!c.approved});c.approved=!c.approved;render()}catch(e){toast(e.message)}});
 m.querySelectorAll("[data-cx]").forEach(b=>b.onclick=()=>ask("این نظر حذف شود؟",async()=>{const c=DATA.comments.find(c=>String(c.id)===b.dataset.cx);await DB.remove("comments",c.id);DATA.comments=DATA.comments.filter(x=>x!==c);render()}))};

/* projects */
V.projects=m=>{const q=(Q.p||"").toLowerCase(),all=projects(),rows=all.filter(p=>!q||[p.code,p.fa,p.en,p.area,p.areaEn].join(" ").toLowerCase().includes(q));
 m.innerHTML=head("پروژه‌ها",`<input id="pq" placeholder="جستجو: کد GR، نام، منطقه…" value="${E(Q.p||"")}"><button class="btn g" id="padd">＋ افزودن پروژه</button>`)+
 `<p>${nf(all.filter(p=>p._st!=="del").length)} پروژه روی سایت · ${nf(all.filter(p=>p._st==="del").length)} حذف‌شده · ${nf(all.filter(p=>p._st==="edit"||p._st==="new").length)} ویرایش/جدید</p>
 <div class="scroll"><table><thead><tr><th>عکس</th><th>کد</th><th>نام عمومی</th><th>منطقه</th><th>قیمت از</th><th>موجود</th><th>گلدن ویزا</th><th>وضعیت</th><th></th></tr></thead><tbody>
 ${rows.map(p=>`<tr style="${p._st==="del"?"opacity:.5":""}"><td>${p.img&&p.img[0]?`<img class="th" src="${E(IMG(p.img[0]))}" alt="" loading="lazy">`:`<span class="th"></span>`}</td><td class="ltr"><b>${E(p.code)}</b></td><td>${E(p.fa)}</td><td>${E(p.area)}</td><td class="ltr">${eur(p.min)}</td>
 <td>${nf((p.u||[]).filter(u=>u[4]==="av").length)} / ${nf((p.u||[]).length)}</td><td>${E(GVT[p.gv&&p.gv.t]||"")}</td>
 <td>${p._st==="del"?`<span class="pill new">حذف‌شده</span>`:p._st==="new"?`<span class="pill ok">جدید</span>`:p._st==="edit"?`<span class="pill wait">ویرایش‌شده</span>`:""}</td>
 <td>${p._st==="del"?`<button class="btn s" data-pr="${E(p.code)}">بازگرداندن</button>`:`<button class="btn s g" data-pe="${E(p.code)}">ویرایش</button> <button class="btn s r" data-px="${E(p.code)}">حذف</button>`}</td></tr>`).join("")}</tbody></table></div>`;
 m.querySelector("#pq").oninput=e=>{Q.p=e.target.value;clearTimeout(V._t);V._t=setTimeout(()=>{V.projects(m);bindReload(m);const i=m.querySelector("#pq");i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)};
 m.querySelector("#padd").onclick=()=>{const used=new Set(projects().map(p=>p.code));let n=114;while(used.has("GR-"+String(n).padStart(3,"0")))n++;
  editP({code:"GR-"+String(n).padStart(3,"0"),fa:"",en:"Apartments",area:"",areaEn:"",reg:"south",del:"",delEn:"",stage:"build",gv:{t:"verify",l:"گلدن ویزا: در حال بررسی",x:"",s:"",m:null},facts:[],desc:[],min:0,max:0,beds:[],nAv:0,img:[],u:[],goals:["invest"]},true)};
 m.querySelectorAll("[data-pe]").forEach(b=>b.onclick=()=>editP(projects().find(p=>p.code===b.dataset.pe),false));
 m.querySelectorAll("[data-px]").forEach(b=>b.onclick=()=>ask(`پروژهٔ ${b.dataset.px} از سایت حذف شود؟ (بعداً قابل بازگرداندن است)`,async()=>{const o=pov();o.del=[...new Set([...(o.del||[]),b.dataset.px])];await saveKV("pov",o);render()}));
 m.querySelectorAll("[data-pr]").forEach(b=>b.onclick=async()=>{const o=pov();o.del=(o.del||[]).filter(c=>c!==b.dataset.pr);await saveKV("pov",o);render()})};
function rowsHTML(kind,list){
 if(kind==="u")return list.map(u=>`<div class="r ur"><input value="${E(u[0]||"")}" placeholder="نوع واحد"><input type="number" value="${u[1]??""}" placeholder="خواب"><input type="number" step="0.1" value="${u[2]??""}" placeholder="متراژ"><input type="number" value="${u[3]??""}" placeholder="قیمت €">
  <select>${Object.entries(UST).map(([k,v])=>`<option value="${k}" ${u[4]===k?"selected":""}>${v}</option>`).join("")}</select><input value="${E(u[5]||"")}" placeholder="طبقه"><button class="btn s r" data-rm type="button" aria-label="delete">${svgI("x",15)}</button></div>`).join("");
 return list.map(d=>`<div class="r ${kind==="d"?"dr":"fr"}"><input value="${E(d[0]||"")}" placeholder="عنوان"><${kind==="d"?"textarea rows=2":"input"} placeholder="متن" ${kind==="d"?"":`value="${E(d[1]||"")}"`}>${kind==="d"?E(d[1]||"")+"</textarea>":""}<button class="btn s r" data-rm type="button" aria-label="delete">${svgI("x",15)}</button></div>`).join("")}
function readRows(box,kind){return [...box.querySelectorAll(".r")].map(r=>{const f=[...r.querySelectorAll("input,select,textarea")].map(x=>x.value);
 if(kind==="u")return [f[0],f[1]===""?null:+f[1],f[2]===""?null:+f[2],f[3]===""?null:+f[3],f[4],f[5]];return [f[0],f[1]]}).filter(r=>kind==="u"?r[0]||r[3]:r[0]||r[1])}
function editP(p,isNew){p=JSON.parse(JSON.stringify(p));let imgs=[...(p.img||[])];
 openM(`<h3>${isNew?"افزودن پروژهٔ جدید":"ویرایش "+E(p.code)}</h3>
 <p style="color:#ffd77a;margin:0">⚠️ قانون سایت: نام واقعی پروژه، نام سازنده، آدرس یا خیابان را وارد نکنید. فقط نام عمومی و منطقه.</p>
 <div class="fg"><label>کد<input id="fC" class="ltr" value="${E(p.code)}" ${isNew?"":"readonly"}></label><label>نام عمومی (فارسی)<input id="fFa" value="${E(p.fa)}"></label><label>نوع (انگلیسی)<input id="fEn" class="ltr" value="${E(p.en)}"></label>
 <label>منطقه (فارسی)<input id="fAr" value="${E(p.area)}"></label><label>منطقه (انگلیسی)<input id="fAe" class="ltr" value="${E(p.areaEn)}"></label>
 <label>ناحیه<select id="fRg">${Object.entries(RG).map(([k,v])=>`<option value="${k}" ${p.reg===k?"selected":""}>${v}</option>`).join("")}</select></label>
 <label>قیمت از (€)<input id="fMin" type="number" value="${p.min||""}"></label><label>قیمت تا (€)<input id="fMax" type="number" value="${p.max||""}"></label>
 <label>وضعیت ساخت<select id="fSt"><option value="build" ${p.stage==="build"?"selected":""}>در حال ساخت</option><option value="ready" ${p.stage==="ready"?"selected":""}>آمادهٔ تحویل</option><option value="" ${!p.stage?"selected":""}>نامشخص</option></select></label>
 <label>تحویل (فارسی)<input id="fDl" value="${E(p.del)}"></label><label>تحویل (انگلیسی)<input id="fDe" class="ltr" value="${E(p.delEn)}"></label>
 <label>گلدن ویزا<select id="fGt">${Object.entries(GVT).map(([k,v])=>`<option value="${k}" ${p.gv&&p.gv.t===k?"selected":""}>${v}</option>`).join("")}</select></label>
 <label>حداقل مبلغ گلدن ویزا (€)<input id="fGm" type="number" value="${p.gv&&p.gv.m||""}"></label><label>برچسب گلدن ویزا<input id="fGl" value="${E(p.gv&&p.gv.l||"")}"></label></div>
 <label style="display:grid;gap:4px;color:var(--mut);font-size:13px">توضیح گلدن ویزا<textarea id="fGx" rows="2">${E(p.gv&&p.gv.x||"")}</textarea></label>
 <div><h3>عکس‌ها</h3><p style="color:var(--mut);margin:4px 0">اولین عکس، عکس اصلی کارت است. با فلش‌ها ترتیب را عوض کنید.</p><div class="ph" id="fPh"></div>
 <label class="drop" id="fDrop">＋ برای آپلود عکس کلیک کنید یا عکس‌ها را اینجا بکشید<input type="file" id="fFile" accept="image/jpeg,image/png,image/webp" multiple hidden></label></div>
 <div><h3>واحدها</h3><div class="rows" id="fU">${rowsHTML("u",p.u||[])}</div><button class="btn s" type="button" data-add="u">＋ واحد</button></div>
 <div><h3>مشخصات کوتاه</h3><div class="rows" id="fF">${rowsHTML("f",p.facts||[])}</div><button class="btn s" type="button" data-add="f">＋ مشخصه</button></div>
 <div><h3>متن توضیحات</h3><div class="rows" id="fD">${rowsHTML("d",p.desc||[])}</div><button class="btn s" type="button" data-add="d">＋ پاراگراف</button></div>
 <div class="tools"><button class="btn g" id="fSave">ذخیره روی سایت</button>${!isNew&&p._st==="edit"&&BASE.some(b=>b.code===p.code)?`<button class="btn r" id="fReset">برگرداندن به نسخهٔ اصلی</button>`:""}<button class="btn" data-close>انصراف</button></div>`);
 const ph=mp.querySelector("#fPh");
 const drawPh=()=>{ph.innerHTML=imgs.map((x,i)=>`<figure><img src="${E(IMG(x))}" alt=""><div><button class="btn s" type="button" data-mv="${i},-1" aria-label="right">${svgI("ar",16)}</button><button class="btn s" type="button" data-mv="${i},1" aria-label="left">${svgI("al",16)}</button><button class="btn s r" type="button" data-dl="${i}">حذف</button></div></figure>`).join("")||`<p style="color:var(--mut)">عکسی ندارد</p>`;
  ph.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{const [i,d]=b.dataset.mv.split(",").map(Number),j=i+d;if(j<0||j>=imgs.length)return;[imgs[i],imgs[j]]=[imgs[j],imgs[i]];drawPh()});
  ph.querySelectorAll("[data-dl]").forEach(b=>b.onclick=()=>{imgs.splice(+b.dataset.dl,1);drawPh()})};drawPh();
 const up=async files=>{for(const f of files){if(!/^image\//.test(f.type))continue;if(f.size>8e6){toast("حجم عکس بیشتر از ۸ مگابایت است");continue}
  toast("در حال آپلود…");try{imgs.push(await DB.upload(await shrink(f),"projects/"+p.code));drawPh()}catch(e){toast("آپلود نشد: "+e.message)}}};
 mp.querySelector("#fFile").onchange=e=>up([...e.target.files]);
 const dr=mp.querySelector("#fDrop");dr.ondragover=e=>{e.preventDefault();dr.classList.add("on")};dr.ondragleave=()=>dr.classList.remove("on");dr.ondrop=e=>{e.preventDefault();dr.classList.remove("on");up([...e.dataTransfer.files])};
 mp.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const k=b.dataset.add,box=mp.querySelector(k==="u"?"#fU":k==="f"?"#fF":"#fD");box.insertAdjacentHTML("beforeend",rowsHTML(k,[k==="u"?["آپارتمان",1,null,null,"av",""]:["",""]]))});
 mp.addEventListener("click",e=>{const r=e.target.closest("[data-rm]");if(r)r.closest(".r").remove()});
 const rs=mp.querySelector("#fReset");if(rs)rs.onclick=()=>ask("همهٔ ویرایش‌های این پروژه پاک شود و نسخهٔ اصلی برگردد؟",async()=>{const o=pov();delete o.edit[p.code];await saveKV("pov",o);closeM();render()});
 mp.querySelector("#fSave").onclick=async()=>{const g=id=>mp.querySelector(id).value.trim();const code=g("#fC").toUpperCase();
  if(!/^GR-\d{3}$/.test(code)){toast("کد باید مثل GR-120 باشد");return}if(!g("#fFa")){toast("نام عمومی را بنویسید");return}
  if(isNew&&projects().some(x=>x.code===code)){toast("این کد قبلاً وجود دارد");return}
  const u=readRows(mp.querySelector("#fU"),"u"),beds=[...new Set(u.map(x=>x[1]).filter(x=>x!=null))].sort((a,b)=>a-b);
  const rec={code,fa:g("#fFa"),en:g("#fEn")||"Apartments",area:g("#fAr"),areaEn:g("#fAe"),reg:g("#fRg"),min:+g("#fMin")||0,max:+g("#fMax")||+g("#fMin")||0,stage:g("#fSt")||null,del:g("#fDl"),delEn:g("#fDe"),
   gv:{...(p.gv||{}),t:g("#fGt"),m:+g("#fGm")||null,l:g("#fGl")||GVT[g("#fGt")],x:g("#fGx")},img:imgs,u,beds,nAv:u.filter(x=>x[4]==="av").length,
   facts:readRows(mp.querySelector("#fF"),"f"),desc:readRows(mp.querySelector("#fD"),"d"),goals:p.goals||["invest"]};
  const o=pov();o.edit=o.edit||{};o.add=o.add||[];
  if(BASE.some(b=>b.code===code))o.edit[code]=rec;else{o.add=o.add.filter(x=>x.code!==code);o.add.push(rec)}
  if(JSON.stringify(o).length>4.5e6&&!DB.cloud){toast("حافظهٔ پیش‌نمایش پر است؛ عکس‌های کمتری اضافه کنید");return}
  if(await saveKV("pov",o)){closeM();render()}}}
function shrink(f){return new Promise(res=>{const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const s=Math.min(1,1600/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
 c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b?new File([b],f.name.replace(/\.\w+$/,"")+".jpg",{type:"image/jpeg"}):f),"image/jpeg",.82)};im.onerror=()=>res(f);im.src=u})}

/* content: texts + settings */
let TXT=null;
V.content=async m=>{const st=site();
 m.innerHTML=head("متن‌ها و تنظیمات")+`<div class="box"><h3>تنظیمات عمومی</h3><div class="fg">
 <label>شمارهٔ واتساپ (با کد کشور)<input id="sWa" class="ltr" value="${E(st.wa||"905555256752")}"></label>
 <label>اعلان بالای سایت (فارسی)<input id="sAf" value="${E(st.ann&&st.ann.fa||"")}" placeholder="خالی = بدون اعلان"></label>
 <label>اعلان بالای سایت (انگلیسی)<input id="sAe" class="ltr" value="${E(st.ann&&st.ann.en||"")}"></label></div><p></p><button class="btn g" id="sSave">ذخیرهٔ تنظیمات</button></div>
 <div class="box"><h3>همهٔ نوشته‌های سایت</h3><p style="color:var(--mut);margin-top:0">هر نوشته‌ای را تغییر دهید؛ خالی گذاشتن یعنی همان متن اصلی. نوشته‌های تغییرکرده با قاب طلایی مشخص می‌شوند.</p>
 <div class="tools"><input id="tq" placeholder="جستجو در نوشته‌ها…"><select id="ts"><option value="">همهٔ بخش‌ها</option></select><button class="btn g" id="tSave">ذخیرهٔ نوشته‌ها</button></div><p></p><div class="tx" id="tl">در حال بارگذاری…</div></div>`;
 bindReload(m);
 m.querySelector("#sSave").onclick=async()=>{const o={...site(),wa:m.querySelector("#sWa").value.replace(/\D/g,""),ann:{fa:m.querySelector("#sAf").value.trim(),en:m.querySelector("#sAe").value.trim()}};await saveKV("site",o)};
 if(!TXT){try{TXT=await (await fetch("data/texts.json")).json()}catch(e){TXT=[]}}
 const SEC2={header:"منوی بالا",top:"صفحهٔ اول (هیرو)",greece:"بخش یونان / گلدن ویزا",compare:"مقایسه",tools:"ماشین‌حساب‌ها",process:"مراحل خرید",assistant:"دستیار هوشمند",footer:"پایین سایت",dyn:"کارت‌ها، درباره ما، فرم‌ها و سایر متن‌ها"};
 const ts=m.querySelector("#ts");[...new Set(TXT.map(x=>x.sec))].forEach(s=>ts.insertAdjacentHTML("beforeend",`<option value="${E(s)}">${E(SEC2[s]||s)}</option>`));
 const ov=()=>(site().t)||{t:{},F:{}};
 const draw=()=>{const q=m.querySelector("#tq").value.toLowerCase(),sc=ts.value,o=ov();
  const list=TXT.filter(x=>(!sc||x.sec===sc)&&(!q||(x.fa+" "+x.en).toLowerCase().includes(q))).slice(0,120);
  m.querySelector("#tl").innerHTML=list.map((x,i)=>{const c=(o[x.kind]||{})[x.k]||{};return `<div class="it ${c.fa||c.en?"ch":""}" data-k="${E(x.k)}" data-kind="${x.kind}"><small>${E(SEC2[x.sec]||x.sec)}</small>
   <label>فارسی<textarea rows="2" data-l="fa" placeholder="${E(x.fa)}">${E(c.fa||"")}</textarea></label><label>English<textarea rows="2" class="ltr" data-l="en" placeholder="${E(x.en)}">${E(c.en||"")}</textarea></label></div>`}).join("")+(list.length===120?`<p style="color:var(--mut)">فقط ۱۲۰ مورد اول نشان داده شد؛ جستجو را دقیق‌تر کنید.</p>`:"")||`<div class="empty">موردی پیدا نشد</div>`};
 draw();m.querySelector("#tq").oninput=()=>{clearTimeout(V._t2);V._t2=setTimeout(draw,250)};ts.onchange=draw;
 m.querySelector("#tSave").onclick=async()=>{const o=JSON.parse(JSON.stringify(ov()));o.t=o.t||{};o.F=o.F||{};
  m.querySelectorAll("#tl .it").forEach(it=>{const k=it.dataset.k,kind=it.dataset.kind,fa=it.querySelector('[data-l="fa"]').value.trim(),en=it.querySelector('[data-l="en"]').value.trim();
   if(fa||en)o[kind][k]={...(fa?{fa}:{}),...(en?{en}:{})};else delete o[kind][k]});
  await saveKV("site",{...site(),t:o});draw()}};
/* hero photos */
V.media=m=>{const st=site(),def=["img/h-GR-001.jpg","img/h-GR-113.jpg","img/h-GR-069.jpg","img/h-GR-051.jpg"],h=st.hero||[];
 m.innerHTML=head("عکس‌های صفحهٔ اول")+`<p style="color:var(--mut)">چهار عکس بزرگ اسلایدر بالای سایت. عکس‌های پروژه‌ها از بخش «پروژه‌ها» ← ویرایش عوض می‌شوند.</p>
 <div class="hero4">${def.map((d,i)=>`<figure><img src="${E(h[i]||d)}" alt=""><div class="tools"><label class="btn s g">جایگزینی<input type="file" accept="image/*" data-hi="${i}" hidden></label>${h[i]?`<button class="btn s r" data-hr="${i}">برگرداندن عکس اصلی</button>`:""}</div></figure>`).join("")}</div>`;
 bindReload(m);
 m.querySelectorAll("[data-hi]").forEach(x=>x.onchange=async()=>{const f=x.files[0];if(!f)return;toast("در حال آپلود…");try{const u=await DB.upload(await shrink(f),"hero");const a=[...(site().hero||[])];a[+x.dataset.hi]=u;await saveKV("site",{...site(),hero:a});V.media(m)}catch(e){toast("آپلود نشد: "+e.message)}});
 m.querySelectorAll("[data-hr]").forEach(b=>b.onclick=async()=>{const a=[...(site().hero||[])];a[+b.dataset.hr]=null;await saveKV("site",{...site(),hero:a});V.media(m)})};
V.security=m=>{m.innerHTML=head("امنیت")+`<div class="grid2"><div class="box"><h3>ورود ادمین</h3><ul>
 <li>رمز هرگز به‌صورت متن ذخیره نمی‌شود${DB.cloud?"؛ بررسی رمز روی سرور Supabase انجام می‌شود":"؛ فقط هش PBKDF2 با ۶۰۰ هزار تکرار"}.</li>
 <li>بعد از ۵ تلاش اشتباه، ورود قفل می‌شود و هر بار مدت قفل دو برابر می‌شود (تا ۶۰ دقیقه).</li>
 <li>نشست ادمین بعد از ۳۰ دقیقه بی‌فعالیتی یا ۸ ساعت، و با بستن تب، بسته می‌شود.</li>
 <li>دکمهٔ پنل فقط بعد از ورود ادمین در سایت دیده می‌شود و این صفحه برای موتورهای جستجو مخفی است.</li>
 ${DB.cloud?"<li>دسترسی به داده‌ها با قوانین RLS دیتابیس محدود شده: هر مدیر فقط کارهایی را می‌تواند انجام دهد که مدیر اصلی به او اجازه داده است.</li>":""}</ul></div>
 <div class="box"><h3>تغییر رمز ادمین</h3>${DB.cloud?`<div class="fg"><label>رمز جدید<input id="np" type="password" class="ltr" autocomplete="new-password"></label><label>تکرار رمز<input id="np2" type="password" class="ltr" autocomplete="new-password"></label></div><p></p><button class="btn g" id="npS">تغییر رمز</button><p style="color:var(--mut)">حداقل ۱۲ کاراکتر، شامل حرف و عدد.</p>`:`<p>در حالت پیش‌نمایش رمز قابل تغییر نیست. در نسخهٔ آنلاین از همین‌جا عوض می‌شود.</p>`}</div>
 <div class="box wide" id="adBox"><h3>مدیران سایت و دسترسی‌ها</h3>${DB.cloud?`<div id="adL">در حال بارگذاری…</div>`:"<p>فقط در نسخهٔ آنلاین.</p>"}</div>
 <div class="box"><h3>کاربران سایت</h3><ul><li>رمز کاربران حداقل ۸ کاراکتر با حرف و عدد است و با قفل ۵ تلاش محافظت می‌شود.</li><li>${DB.cloud?"حساب کاربران روی Supabase Auth ذخیره می‌شود و روی هر دستگاهی کار می‌کند.":"در پیش‌نمایش، حساب کاربران فقط روی همان دستگاه است."}</li></ul></div></div>`;
 bindReload(m);const b=m.querySelector("#npS");if(b)b.onclick=async()=>{const a=m.querySelector("#np").value,c=m.querySelector("#np2").value;
  if(a!==c){toast("دو رمز یکی نیستند");return}if(a.length<12||!/[a-zA-Z]/.test(a)||!/\d/.test(a)){toast("رمز ضعیف است: حداقل ۱۲ کاراکتر با حرف و عدد");return}
  const r=await DB.adminPassword(a);toast(r.ok?"رمز عوض شد ✓":"تغییر نکرد: "+r.err)};
 const L=m.querySelector("#adL");if(L)drawAdmins(m,L)};
const pc=a=>(a||[]).filter(x=>ALLP.includes(x)).length;
async function drawAdmins(m,L){let a;try{a=await DB.admins()||[]}catch(e){L.innerHTML=`<p class="err">فهرست مدیران خوانده نشد: ${E(e.message)}</p>`;return}
 const me=a.find(x=>x.me)||{},legacy=a.length&&a[0].owner===undefined;
 if(legacy){L.innerHTML=`<p class="mode l">برای فعال شدن فهرست کامل و تعیین دسترسی‌ها، فایل update-4-admin-permissions.sql را یک بار در Supabase اجرا کنید.</p>`+a.map(x=>`<p class="ltr">${E(x.email)}</p>`).join("");return}
 if(!me.owner){const mine=new Set(me.perms||[]);L.innerHTML=`<p style="color:var(--mut)">فقط مدیر اصلی می‌تواند مدیر اضافه یا حذف کند و دسترسی‌ها را تغییر دهد. دسترسی‌های شما:</p>
  ${PERMS.map(([g,l])=>`<h4 class="pg">${g}</h4><ul class="pmine">${l.map(([k,t])=>`<li class="${mine.has(k)?"y":"n"}">${mine.has(k)?"✓":"✕"} ${E(t)}</li>`).join("")}</ul>`).join("")}`;return}
 L.innerHTML=`<p style="color:var(--mut);margin-top:0">مدیر اصلی همیشه همهٔ دسترسی‌ها را دارد. برای هر مدیر دیگر، روی «دسترسی‌ها» بزنید و دقیقاً مشخص کنید چه کارهایی در پنل و در خود سایت می‌تواند انجام دهد. این محدودیت‌ها روی سرور هم اعمال می‌شوند، نه فقط با پنهان کردن دکمه‌ها.</p>
 <div class="scroll"><table class="adt"><thead><tr><th>ایمیل</th><th>نقش</th><th>دسترسی‌ها</th><th>آخرین ورود</th><th>افزوده‌شده</th><th></th></tr></thead><tbody>
 ${a.map(x=>`<tr><td class="ltr">${E(x.email)}${x.me?` <span class="pill ok">شما</span>`:""}</td><td>${x.owner?`<span class="pill gold">مدیر اصلی</span>`:`<span class="pill">مدیر</span>`}</td>
  <td>${x.owner?"همه":`<span class="pcnt"><s><em style="width:${pc(x.perms)/ALLP.length*100}%"></em></s>${nf(pc(x.perms))} از ${nf(ALLP.length)}</span>`}</td><td>${dt(x.last_sign_in)}</td><td>${dt(x.added_at)}</td>
  <td>${x.owner?"":`<button class="btn s g" data-ap="${E(x.uid)}">دسترسی‌ها</button> <button class="btn s r" data-ar="${E(x.uid)}">حذف</button>`}</td></tr>`).join("")}</tbody></table></div>
 <h4 class="pg">افزودن مدیر جدید</h4><p style="color:var(--mut)">اول در Supabase بخش Authentication ← Add user یک حساب با ایمیل او بسازید، بعد ایمیل را اینجا وارد کنید. مدیر جدید در ابتدا فقط داشبورد را می‌بیند؛ بعد از افزودن، صفحهٔ دسترسی‌ها باز می‌شود.</p>
 <div class="tools"><input id="adE" type="email" class="ltr" placeholder="email@company.com"><button class="btn g" id="adA">افزودن مدیر</button></div>`;
 L.querySelectorAll("[data-ar]").forEach(b=>b.onclick=()=>ask("این مدیر حذف شود؟ دیگر نمی‌تواند وارد پنل شود.",async()=>{await DB.removeAdmin(b.dataset.ar);toast("حذف شد ✓");drawAdmins(m,L)}));
 L.querySelectorAll("[data-ap]").forEach(b=>b.onclick=()=>permEdit(a.find(x=>x.uid===b.dataset.ap),()=>drawAdmins(m,L)));
 L.querySelector("#adA").onclick=async()=>{const e=L.querySelector("#adE").value.trim();if(!/^\S+@\S+\.\S+$/.test(e)){toast("ایمیل درست نیست");return}
  try{const ok=await DB.addAdmin(e,["stats"]);if(!ok){toast("این ایمیل در Authentication پیدا نشد");return}toast("مدیر اضافه شد ✓ حالا دسترسی‌هایش را مشخص کنید");
   const n=(await DB.admins()||[]).find(x=>(x.email||"").toLowerCase()===e.toLowerCase());drawAdmins(m,L);if(n)permEdit(n,()=>drawAdmins(m,L))}catch(er){toast(er.message)}}}
function permEdit(x,done){const cur=new Set(x.perms||[]);
 openM(`<h3>دسترسی‌های <span class="ltr">${E(x.email)}</span></h3>
 <div class="tools"><span style="color:var(--mut)">انتخاب سریع:</span><button class="btn s" data-pp="all">همه</button><button class="btn s" data-pp="view">فقط مشاهده</button><button class="btn s" data-pp="support">پشتیبانی</button><button class="btn s" data-pp="content">محتوا</button><button class="btn s r" data-pp="none">هیچ</button></div>
 ${PERMS.map(([g,l])=>`<h4 class="pg">${g}</h4><div class="perms">${l.map(([k,t])=>`<label class="pchk"><input type="checkbox" value="${k}" ${cur.has(k)?"checked":""}><i></i><span>${E(t)}</span></label>`).join("")}</div>`).join("")}
 <p style="color:var(--mut);font-size:13px">«دیدن» هر بخش لازم است تا دکمه‌های همان بخش هم کار کنند. بخش امنیت و تغییر رمز برای همهٔ مدیران باز است، اما افزودن و حذف مدیر و تغییر دسترسی‌ها فقط با مدیر اصلی است.</p>
 <div class="tools"><button class="btn g" id="ppS">ذخیرهٔ دسترسی‌ها</button><button class="btn" data-close>انصراف</button></div>`);
 const boxes=[...mp.querySelectorAll(".perms input")];
 mp.querySelectorAll("[data-pp]").forEach(b=>b.onclick=()=>{const k=b.dataset.pp,set=new Set(k==="all"?ALLP:k==="none"?[]:PRESET[k]);boxes.forEach(c=>c.checked=set.has(c.value))});
 const dep={stats_del:"stats",users_del:"users",leads_edit:"leads",leads_del:"leads",rev_ok:"rev",rev_del:"rev"};
 boxes.forEach(c=>c.onchange=()=>{if(c.checked&&dep[c.value]){const d=boxes.find(z=>z.value===dep[c.value]);if(d)d.checked=true}
  if(!c.checked)boxes.forEach(z=>{if(dep[z.value]===c.value)z.checked=false})});
 mp.querySelector("#ppS").onclick=async()=>{const perms=boxes.filter(c=>c.checked).map(c=>c.value);try{await DB.setAdminPerms(x.uid,perms);closeM();toast("دسترسی‌ها ذخیره شد ✓");done&&done()}catch(e){toast("ذخیره نشد: "+e.message)}}}

/* modal + confirm */
function openM(h){mp.innerHTML=h;mod.hidden=false;document.body.style.overflow="hidden";mp.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeM);const f=mp.querySelector("input,select,textarea,button");f&&f.focus()}
function closeM(){mod.hidden=true;mp.innerHTML="";document.body.style.overflow=""}
mod.addEventListener("click",e=>{if(e.target===mod)closeM()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!mod.hidden)closeM()});
function ask(q,fn){openM(`<h3>${E(q)}</h3><div class="tools"><button class="btn r" id="yes">بله</button><button class="btn" data-close>انصراف</button></div>`);mp.querySelector("#yes").onclick=async()=>{closeM();try{await fn()}catch(e){toast(e.message)}}}

if(authed())start();else loginView("");
}
