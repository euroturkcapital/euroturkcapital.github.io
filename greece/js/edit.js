/* EuroTurk Capital: inline edit mode for admins, on the live site */
(function(){
if(!window.ETCSEC||!window.ETCDB||!window.ETCX)return;
const X=window.ETCX,DB=window.ETCDB,E=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const PEN='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>';
const css=document.createElement("style");css.textContent=`
.edt{position:fixed;z-index:61;bottom:32px;inset-inline-start:228px;display:flex;align-items:center;gap:6px;padding:9px 14px;border-radius:999px;border:0;font:800 14px Vazirmatn,sans-serif;cursor:pointer;background:#0b1f4b;color:#f3c24f;box-shadow:0 0 0 2px #f3c24f,0 8px 24px rgba(0,0,0,.35)}
.edt.on{background:linear-gradient(135deg,#ffd978,#c08a2a);color:#1a1300}
@media(max-width:900px){.edt{inset-inline-start:auto;inset-inline-end:16px;bottom:calc(100px + env(safe-area-inset-bottom))}}
body.edm .ed-t{outline:1.5px dashed rgba(243,194,79,.8);outline-offset:3px;border-radius:4px;cursor:pointer;position:relative}
body.edm .ed-t:hover{outline-style:solid;background:rgba(243,194,79,.12)}
body.edm .ed-t::after{content:"✎";position:absolute;top:-10px;inset-inline-end:-10px;width:20px;height:20px;border-radius:50%;background:#f3c24f;color:#1a1300;font:900 12px/20px sans-serif;text-align:center;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.edp{position:absolute;z-index:6;top:10px;inset-inline-start:10px;display:inline-flex;align-items:center;gap:4px;padding:6px 10px;border-radius:999px;border:0;background:#f3c24f;color:#1a1300;font:800 13px Vazirmatn,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35)}
.edh{position:absolute;z-index:6;top:90px;inset-inline-start:auto;inset-inline-end:20px;width:auto}
.edm-bar{position:fixed;top:0;left:0;right:0;z-index:62;background:linear-gradient(90deg,#c08a2a,#f3c24f);color:#1a1300;text-align:center;font:800 14px Vazirmatn,sans-serif;padding:6px 10px}
.edx{position:fixed;inset:0;z-index:80;background:rgba(2,8,20,.7);backdrop-filter:blur(4px);display:grid;place-items:center;padding:12px}
.edx>div{background:linear-gradient(180deg,#10285a,#0a1b40);color:#eef3ff;border:1px solid rgba(120,160,230,.25);border-radius:20px;width:min(640px,100%);max-height:92vh;overflow:auto;padding:20px;display:grid;gap:12px;font:15px/1.6 Vazirmatn,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.edx h3{margin:0;font-size:18px}.edx label{display:grid;gap:4px;font-size:13px;color:#9fb3d9}
.edx input,.edx textarea{font:inherit;font-size:16px;color:#eef3ff;background:rgba(5,15,36,.6);border:1px solid rgba(120,160,230,.25);border-radius:12px;padding:10px 12px;width:100%;box-sizing:border-box}
.edx .row{display:flex;flex-wrap:wrap;gap:8px}.edx .b{min-height:42px;padding:8px 16px;border-radius:12px;border:1px solid rgba(120,160,230,.25);background:#13305f;color:#eef3ff;font:700 14px Vazirmatn,sans-serif;cursor:pointer}
.edx .b.g{background:linear-gradient(135deg,#ffd978,#c08a2a);color:#1a1300;border:0}.edx .b.r{background:none;border-color:rgba(255,90,122,.5);color:#ffb3c2}
.edx .ph{display:flex;flex-wrap:wrap;gap:8px}.edx figure{margin:0;width:130px;display:grid;gap:4px}.edx figure img{width:130px;height:88px;object-fit:cover;border-radius:10px}
.edx figure div{display:flex;gap:3px;justify-content:center}.edx figure .b{min-height:30px;padding:2px 8px;font-size:12px}
.edx .fg{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.edx .hint{color:#ffd77a;font-size:13px;margin:0}
`;document.head.appendChild(css);
let ON=false,TXT=null,MAP=null;
const site=()=>X.SITE;
async function saveSite(){try{await DB.kvSet("site",JSON.parse(JSON.stringify(site())));X.toast("ذخیره شد ✓ برای همهٔ بازدیدکننده‌ها");return true}catch(e){X.toast("ذخیره نشد: "+e.message);return false}}
function modal(h){const d=document.createElement("div");d.className="edx";d.innerHTML=`<div role="dialog" aria-modal="true">${h}</div>`;document.body.appendChild(d);
 d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-x]"))(d.classList.add("out"),setTimeout(()=>d.remove(),300))});const f=d.querySelector("textarea,input");f&&f.focus();return d}
/* ---- texts ---- */
async function loadTxt(){if(TXT)return;try{TXT=await (await fetch("data/texts.json")).json()}catch(e){TXT=[]}}
function buildMap(){const L=X.lang(),o=(site().t)||{};MAP=new Map();
 for(const x of TXT){const ov=((o[x.kind]||{})[x.k]||{})[L];const v=(ov||(L==="fa"?x.fa:x.en)||"").replace(/\s+/g," ").trim();if(v.length>1&&!MAP.has(v))MAP.set(v,x)}}
function mark(){if(!ON||!MAP||!CAN("texts"))return;
 document.querySelectorAll("[data-t]").forEach(e=>{e.classList.add("ed-t");e.dataset.ek="t:"+e.dataset.t});
 const skip=e=>e.closest(".edx,.edt,.edm-bar,#drw,.msgs,script,style,svg");
 document.querySelectorAll("body h1,body h2,body h3,body h4,body p,body span,body b,body small,body a,body button,body li,body label,body strong,body em,body div,body figcaption,body blockquote").forEach(e=>{
  if(e.dataset.ek||skip(e))return;if([...e.children].some(c=>!["BR","B","I","SMALL","STRONG","EM","U"].includes(c.tagName)))return;
  const v=e.textContent.replace(/\s+/g," ").trim();const x=MAP.get(v);if(x){e.classList.add("ed-t");e.dataset.ek=x.kind+":"+x.k}})}
function editText(kind,k){const x=TXT.find(t=>t.kind===kind&&t.k===k)||{fa:k,en:""};const o=site().t=site().t||{t:{},F:{}};o[kind]=o[kind]||{};const c=o[kind][k]||{};
 const d=modal(`<h3>ویرایش نوشته</h3><label>فارسی<textarea rows="3" id="eFa">${E(c.fa||x.fa||"")}</textarea></label><label>English<textarea rows="3" id="eEn" dir="ltr">${E(c.en||x.en||"")}</textarea></label>
 <div class="row"><button class="b g" id="eS">ذخیره</button>${c.fa||c.en?`<button class="b r" id="eR">برگرداندن متن اصلی</button>`:""}<button class="b" data-x>انصراف</button></div>`);
 d.querySelector("#eS").onclick=async()=>{const fa=d.querySelector("#eFa").value.trim(),en=d.querySelector("#eEn").value.trim();const v={};if(fa&&fa!==x.fa)v.fa=fa;if(en&&en!==x.en)v.en=en;
  if(v.fa||v.en)o[kind][k]=v;else delete o[kind][k];if(await saveSite()){(d.classList.add("out"),setTimeout(()=>d.remove(),300));refresh()}};
 const r=d.querySelector("#eR");if(r)r.onclick=async()=>{delete o[kind][k];if(await saveSite()){(d.classList.add("out"),setTimeout(()=>d.remove(),300));refresh()}}}
/* ---- projects ---- */
function projEdit(code){const rec=(window.GRD||[]).find(p=>p.code===code);if(!rec)return;const p=JSON.parse(JSON.stringify(rec));let imgs=[...(p.img||[])];const IMG=x=>/^(https?:|data:)/.test(x)?x:"img/p/"+x;
 const d=modal(`<h3>ویرایش ${E(code)}</h3><p class="hint">نام واقعی پروژه، سازنده، آدرس یا خیابان را وارد نکنید.</p>
 <div class="fg"><label>نام عمومی (فارسی)<input id="pFa" value="${E(p.fa)}"></label><label>نوع (انگلیسی)<input id="pEn" dir="ltr" value="${E(p.en)}"></label>
 <label>منطقه (فارسی)<input id="pAr" value="${E(p.area)}"></label><label>منطقه (انگلیسی)<input id="pAe" dir="ltr" value="${E(p.areaEn)}"></label>
 <label>قیمت از (€)<input id="pMin" type="number" value="${p.min||""}"></label><label>قیمت تا (€)<input id="pMax" type="number" value="${p.max||""}"></label>
 <label>تحویل (فارسی)<input id="pDl" value="${E(p.del||"")}"></label><label>تحویل (انگلیسی)<input id="pDe" dir="ltr" value="${E(p.delEn||"")}"></label></div>
 <div><b>عکس‌ها</b> <small style="color:#9fb3d9">اولین عکس، عکس کارت است</small><div class="ph" id="pPh"></div><label class="b" style="display:inline-flex;margin-top:8px">＋ آپلود عکس<input type="file" id="pF" accept="image/*" multiple hidden></label></div>
 <div class="row"><button class="b g" id="pS">ذخیره روی سایت</button><a class="b" href="admin.html#projects" style="text-decoration:none;display:inline-flex;align-items:center">ویرایش کامل (واحدها و توضیحات)</a><button class="b" data-x>انصراف</button></div>`);
 const ph=d.querySelector("#pPh");const draw=()=>{ph.innerHTML=imgs.map((x,i)=>`<figure><img src="${E(IMG(x))}" alt=""><div><button class="b" data-m="${i},-1">→</button><button class="b" data-m="${i},1">←</button><button class="b r" data-d="${i}">حذف</button></div></figure>`).join("");
  ph.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{const [i,s]=b.dataset.m.split(",").map(Number),j=i+s;if(j<0||j>=imgs.length)return;[imgs[i],imgs[j]]=[imgs[j],imgs[i]];draw()});
  ph.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{imgs.splice(+b.dataset.d,1);draw()})};draw();
 d.querySelector("#pF").onchange=async e=>{for(const f of e.target.files){X.toast("در حال آپلود…");try{imgs.push(await DB.upload(await shrink(f),"projects/"+code));draw()}catch(er){X.toast("آپلود نشد: "+er.message)}}};
 d.querySelector("#pS").onclick=async()=>{const g=id=>d.querySelector(id).value.trim();
  const upd={...p,fa:g("#pFa"),en:g("#pEn")||p.en,area:g("#pAr"),areaEn:g("#pAe"),min:+g("#pMin")||0,max:+g("#pMax")||+g("#pMin")||0,del:g("#pDl"),delEn:g("#pDe"),img:imgs};
  const kv=DB.kvCache(),o=kv.pov||{edit:{},add:[],del:[]};o.edit=o.edit||{};o.add=o.add||[];
  if(o.add.some(x=>x.code===code))o.add=o.add.map(x=>x.code===code?upd:x);else o.edit[code]=upd;
  try{await DB.kvSet("pov",o);X.toast("ذخیره شد ✓");(d.classList.add("out"),setTimeout(()=>d.remove(),300));reloadKeep()}catch(e){X.toast("ذخیره نشد: "+e.message)}}}
function shrink(f){return new Promise(res=>{const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const s=Math.min(1,1600/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
 c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b?new File([b],"photo.jpg",{type:"image/jpeg"}):f),"image/jpeg",.82)};im.onerror=()=>res(f);im.src=u})}
/* ---- hero photo ---- */
function heroEdit(){const i=X.slideIdx?X.slideIdx():0;const sl=document.querySelectorAll("#slides>div");
 const d=modal(`<h3>عکس اسلاید ${i+1} صفحهٔ اول</h3><div class="ph"><figure style="width:100%"><img style="width:100%;height:auto;aspect-ratio:16/9" src="${E((sl[i]&&sl[i].style.backgroundImage.slice(5,-2))||"")}" alt=""></figure></div>
 <div class="row"><label class="b g" style="display:inline-flex;align-items:center">جایگزینی عکس<input type="file" id="hF" accept="image/*" hidden></label>${(site().hero||[])[i]?`<button class="b r" id="hR">برگرداندن عکس اصلی</button>`:""}<button class="b" data-x>انصراف</button></div>`);
 d.querySelector("#hF").onchange=async e=>{const f=e.target.files[0];if(!f)return;X.toast("در حال آپلود…");try{const u=await DB.upload(await shrink(f),"hero");const a=[...(site().hero||[])];a[i]=u;site().hero=a;if(await saveSite()){(d.classList.add("out"),setTimeout(()=>d.remove(),300));reloadKeep()}}catch(er){X.toast("آپلود نشد: "+er.message)}};
 const r=d.querySelector("#hR");if(r)r.onclick=async()=>{const a=[...(site().hero||[])];a[i]=null;site().hero=a;if(await saveSite()){(d.classList.add("out"),setTimeout(()=>d.remove(),300));reloadKeep()}}}
/* ---- mode ---- */
function reloadKeep(){try{sessionStorage.setItem("etc_edit","1");sessionStorage.setItem("etc_kvr","1")}catch(e){}location.reload()}
function decorate(){if(!ON)return;mark();
 if(CAN("proj"))document.querySelectorAll(".card").forEach(c=>{if(c.querySelector(".edp"))return;const o=c.querySelector("[data-open]");if(!o)return;const b=document.createElement("button");b.className="edp";b.type="button";b.dataset.pe=o.dataset.open;b.innerHTML=PEN+"ویرایش";o.appendChild(b)});
 const pmb=CAN("proj")&&document.querySelector("#pm:not([hidden]) .pmb");if(pmb&&!pmb.querySelector(".edp")){const code=(pmb.querySelector(".code")||{}).textContent;if(code){const b=document.createElement("button");b.className="edp";b.style.position="static";b.dataset.pe=code.trim();b.innerHTML=PEN+"ویرایش این پروژه";pmb.prepend(b)}}
 const hero=CAN("media")&&document.getElementById("slides");if(hero&&!document.querySelector(".edh")){const b=document.createElement("button");b.className="edp edh";b.type="button";b.dataset.he="1";b.innerHTML=PEN+"عکس این اسلاید";hero.parentElement.appendChild(b)}}
let mo=null,tmr=null;
async function setMode(on){ON=on;document.body.classList.toggle("edm",on);try{on?sessionStorage.setItem("etc_edit","1"):sessionStorage.removeItem("etc_edit")}catch(e){}
 const bar=document.querySelector(".edm-bar");if(on&&!bar){const b=document.createElement("div");b.className="edm-bar";b.textContent="حالت ویرایش روشن است: روی هر نوشتهٔ قاب‌دار یا دکمهٔ ✎ بزنید";document.body.appendChild(b)}else if(!on&&bar)bar.remove();
 btn();if(on){await loadTxt();buildMap();decorate();mo=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(decorate,150)});mo.observe(document.body,{childList:true,subtree:true})}
 else{mo&&mo.disconnect();document.querySelectorAll(".edp").forEach(b=>b.remove());document.querySelectorAll(".ed-t").forEach(e=>{e.classList.remove("ed-t");delete e.dataset.ek})}}
function refresh(){X.apply();buildMap();setTimeout(decorate,50)}
const CAN=p=>!DB.can||DB.can(p);
function btn(){let b=document.getElementById("edT");if(!ETCSEC.adminOn()||!CAN("site_edit")){b&&b.remove();if(ON)setMode(false);return}
 if(!b){b=document.createElement("button");b.id="edT";b.className="edt";b.type="button";b.onclick=()=>setMode(!ON);document.body.appendChild(b)}
 b.classList.toggle("on",ON);b.innerHTML=PEN+(ON?"پایان ویرایش":"ویرایش سایت")}
document.addEventListener("click",e=>{if(!ON)return;
 const pe=e.target.closest("[data-pe]");if(pe){e.preventDefault();e.stopPropagation();projEdit(pe.dataset.pe);return}
 const he=e.target.closest("[data-he]");if(he){e.preventDefault();e.stopPropagation();heroEdit();return}
 if(e.target.closest(".edt,.edx,.edm-bar,#admB"))return;
 const t=e.target.closest(".ed-t");if(t&&t.dataset.ek){e.preventDefault();e.stopPropagation();const i=t.dataset.ek.indexOf(":");editText(t.dataset.ek.slice(0,i),t.dataset.ek.slice(i+1))}},true);
setInterval(btn,5000);btn();
document.addEventListener("click",()=>setTimeout(btn,300));
try{if(sessionStorage.getItem("etc_edit")==="1"&&ETCSEC.adminOn()&&CAN("site_edit"))setTimeout(()=>setMode(true),600)}catch(e){}
try{if(ETCSEC.adminOn()&&DB.myPerms)DB.myPerms().then(()=>btn())}catch(e){}
})();
