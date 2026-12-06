const TABS=[["home","🏠","Басты"],["bud","💵","Бюджет"],["debt","💳","Қарыз"],["inv","💼","Капитал"],["met","📐","Методика"],["shop","🛒","Тізім"],["note","📝","Өзгерту"],["me","🔒","Жеке"]];
const BASE=[["🛒","Азық-түлік"],["🚗","Көлік"],["🏠","Үй, коммуналка"],["📱","Байланыс"],["🎁","Той, сыйлық"],["💊","Денсаулық"],["👕","Киім"],["🎈","Демалыс"],["📦","Басқа"]];
let CATS=BASE;
function rebuildCats(){CATS=BASE.map((c,i)=>{const o=S.cats.find(x=>x.id==="c"+i);return o?[o.e||c[0],o.n||c[1]]:c}).concat(customCats().map(x=>[x.e||"📦",x.n||"Жаңа"]))}
const customCats=()=>S.cats.filter(x=>x.id[0]==="x").sort((a,b)=>(a.t||0)-(b.t||0));
const catId=i=>i<BASE.length?"c"+i:(customCats()[i-BASE.length]||{}).id;
const cat=i=>CATS[i]||CATS[BASE.length-1];
const DT={my:"Менің қарызым",owed:"Маған қарыз",credit:"Несие",inst:"Бөліп төлеу"};
const DC={my:"#ffa726",owed:"#4dd0e1",credit:"#ff7043",inst:"#ffd54f"};
const COL=["#4a9a8c","#ffa726","#ff7043","#ffd54f","#7e9cf0","#c78bd9","#4dd0e1","#a1887f","#90a4ae"];
let INCOME=[],BILLS=[],db=null,uid=null;
const S={tab:"home",met:[],mset:[],sub:{bud:"exp",debt:"all"},cat:0,debts:[],shop:[],notes:[],msec:[],incOpen:null,cats:[],inf:[],mode:"out",edit:null,per:"month",ad:null,at:null,sec:null,log:[],mine:[],income:[],bills:[],exp:[],lim:[],dep:[],budget:30000};
const $=s=>document.querySelector(s);
/* Жолақ түсі біртіндеп өзгереді: good=false — көп болса жаман (жасыл → сары → қызыл), good=true — көп болса жақсы (қызыл → жасыл) */
const pcol=(p,good)=>{p=Math.max(0,Math.min(1,p||0));const h=Math.round(good?p*130:130-130*p);return `hsl(${h} 62% 45%)`};
const fmt=n=>Math.round(n).toLocaleString("ru-RU")+" ₸";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const num=id=>Number(($("#"+id)||{}).value)||0;
const txt=id=>(($("#"+id)||{}).value||"").trim();
const thisM=t=>{const a=new Date(t),b=new Date();return a.getMonth()===b.getMonth()&&a.getFullYear()===b.getFullYear()};
function sub(path,key){db.collection(path).onSnapshot(s=>{S[key]=s.docs.map(d=>({id:d.id,...d.data()}));if(key==="cats")rebuildCats();render()},()=>{})}
async function init(){
  db=window.FDB;uid=db.uid;
  sub("debts","debts");sub("methods","met");sub("mset","mset");sub("shop","shop");sub("notes","notes");sub("msec","msec");sub("cats","cats");sub("inflow","inf");sub("fundlog","log");sub("expenses","exp");sub("limits","lim");sub("deposits","dep");S.goals=[];S.settings=[];sub("goals","goals");S.accs=[];sub("accounts","accs");sub("settings","settings");sub("data/users/"+uid,"mine");
  db.collection("income").onSnapshot(s=>{S.income=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.day-b.day);INCOME=S.income.map(x=>[x.day,x.amt,x.name]);render()},()=>{});
  db.collection("bills").onSnapshot(s=>{S.bills=s.docs.map(d=>({id:d.id,...d.data()}));BILLS=S.bills.map(x=>[x.name,x.amt]);render()},()=>{});
  db.collection("fund").doc("main").onSnapshot(d=>{if(d.exists)S.budget=d.data().budget||30000;render()},()=>{});
  render();
}
function pills(t,l){return `<div class="seg">${l.map(([k,n])=>`<button class="${S.sub[t]===k?"on":""}" onclick="sub2('${t}','${k}')">${n}</button>`).join("")}</div>`}
const sub2=(t,k)=>{S.sub[t]=k;render()};
function donut(items,label,total){let a=0;const t=items.reduce((s,x)=>s+x.v,0)||1,g=items.filter(x=>x.v>0).map(x=>{const s=a;a+=x.v/t*100;return `${x.c} ${s}% ${a}%`}).join(",");
  return `<div class="dn" style="background:${g?`conic-gradient(${g})`:"var(--ac2)"}"><div><div class="mu">${label}</div><b style="font-size:19px">${fmt(total)}</b></div></div>`}
function nextIncome(){const now=new Date(),y=now.getFullYear(),m=now.getMonth(),t=new Date(y,m,now.getDate()),out=[];
  for(const k of [0,1])for(const [d,a,n] of INCOME){const dt=new Date(y,m+k,d);if(dt>=t)out.push({dt,a,n})}
  return out.sort((a,b)=>a.dt-b.dt).slice(0,3)}
/* ---- debts math ---- */
function mp(d){const n=d.months||0;if(!n)return 0;if(d.sched)return d.sched[d.pm||0]||0;if(d.mpay)return d.mpay;const r=(d.rate||0)/1200,P=d.total;
  if(d.kind==="diff")return P/n+(P-P/n*(d.pm||0))*r;
  return r?P*r/(1-Math.pow(1+r,-n)):P/n}
function tp(d){const n=d.months||0;if(!n||d.fixed)return d.total;const r=(d.rate||0)/1200;return d.kind==="diff"?d.total+r*d.total*(n+1)/2:mp(d)*n}
const left=d=>Math.max(0,tp(d)-d.paid);
const ty=d=>d.type||"my";
const myOwe=()=>S.debts.filter(d=>ty(d)!=="owed").reduce((s,d)=>s+left(d),0);
/* ---- tabs ---- */
function home(){
  if(S.incOpen)return incView();
  const inc=INCOME.reduce((s,x)=>s+x[1],0),bill=BILLS.reduce((s,x)=>s+x[1],0),owe=myOwe();
  const up=nextIncome().map(x=>`<div class="row sp it"><span>${x.dt.getDate()}.${String(x.dt.getMonth()+1).padStart(2,"0")} · ${x.n}</span><b class="pos">+${fmt(x.a)}</b></div>`).join("");
  const mon=S.debts.filter(d=>d.months&&d.pm<d.months).reduce((s,d)=>s+mp(d),0);
  return `${window.HOMEHEAD?HOMEHEAD():"<h1>Отбасылық бюджет</h1>"}
  <div class="card"><div class="mu">Ай сайынғы табыс</div><div class="big">${fmt(inc)}</div>
  <div class="row sp it"><span>Міндетті шығын</span><b>${fmt(bill)}</b></div>
  <div class="row sp it"><span>Несие/бөліп төлеу (айына)</span><b>${fmt(mon)}</b></div>
  <div class="row sp it"><span>Қалады</span><b class="${inc-bill-mon<0?"neg":"pos"}">${fmt(inc-bill-mon)}</b></div>
  <div class="row sp it"><span>Жалпы қарыз қалдығы</span><b class="${owe?"neg":"pos"}">${fmt(owe)}</b></div></div>
  <button class="g" style="width:100%;margin-bottom:12px;padding:12px" onclick="S.tab='bud';S.sub.bud='rep';render();scrollTo(0,0)">📊 Айлық есепті ашу ›</button>
  <div class="card"><b>Жақын түсетін ақша</b>${up}</div>
  <div class="card"><b>Табыс көздері</b>${S.income.map(x=>{const pl=x.plan||[],d=pl.filter(p=>p.done===curM()).length;const ic=window.ICAT?ICAT(x.icat):null;return `<div class="row sp it" style="cursor:pointer" onclick="S.incOpen='${x.id}';render();scrollTo(0,0)"><span>${ic?ic.e+" ":""}${x.day}-і · ${esc(x.name)} <span class="mu">›</span>${pl.length?` <span class="mu">✓${d}/${pl.length}</span>`:""}</span><span>${fmt(x.amt)} <button class="x" onclick="event.stopPropagation();del('income','${x.id}')">✕</button></span></div>`}).join("")}
  <div class="row" style="margin-top:8px"><input id="in" placeholder="Атауы"><input id="ia" type="number" inputmode="numeric" placeholder="Сома"><input id="id" type="number" inputmode="numeric" placeholder="Күні" style="max-width:80px"></div><button style="margin-top:8px;width:100%" onclick="addInc()">Табыс қосу</button></div>
  <div class="card"><b>Тұрақты шығындар</b>${S.bills.map(b=>`<div class="row sp it"><span>${esc(b.name)}</span><span>${fmt(b.amt)} <button class="x" onclick="del('bills','${b.id}')">✕</button></span></div>`).join("")}
  <div class="row" style="margin-top:8px"><input id="bn" placeholder="Атауы"><input id="ba" type="number" inputmode="numeric" placeholder="Сома"></div><button style="margin-top:8px;width:100%" onclick="addBill()">Шығын қосу</button></div>`;
}
function bud(){const s=S.sub.bud;return `<h1>Бюджет</h1>`+pills("bud",[["exp","Шығындар"],["rep","Есеп"],["lim","Жоспар"],["fund","Қор"],["cats","Санаттар"]])+(s==="exp"?exp():s==="rep"?(window.REPORT?REPORT():""):s==="lim"?lim():s==="cats"?catsV():fun())}
function hm(t){const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
const fdm=t=>{const d=new Date(t);return String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")+" "+hm(t)};
function editBox(x){const k=x.k,id=x.id;
  return `<div style="background:var(--field);border-radius:14px;padding:10px;margin:6px 0">
  <input value="${esc(x.note||"")}" placeholder="Атауы" onchange="upd('${k}','${id}','note',this.value)">
  <div class="row" style="margin-top:8px"><input type="number" inputmode="numeric" value="${x.amt}" onchange="upd('${k}','${id}','amt',Number(this.value)||0)">${k==="expenses"?`<select onchange="setExpCat('${id}',Number(this.value))">${CATS.map((c,i)=>`<option value="${i}" ${x.cat===i?"selected":""}>${c[0]} ${esc(c[1])}</option>`).join("")}</select>`:""}</div>
  ${k==="inflow"&&window.ITAX?`<select style="margin-top:8px" onchange="setIncCat('${id}',this.value)"><option value="">💰 Санатсыз</option>${ITAX.map(c=>`<option value="${c.id}" ${x.icat===c.id?"selected":""}>${c.e} ${esc(c.n)}</option>`).join("")}</select>
    ${x.icat&&ISUBS(x.icat).length?`<select style="margin-top:8px" onchange="upd('inflow','${id}','isub',this.value||null)"><option value="">— Түрі —</option>${ISUBS(x.icat).map(g=>`<option ${x.isub===g.n?"selected":""}>${esc(g.n)}</option>`).join("")}</select>`:""}`:""}
  ${k==="expenses"&&SUBS(x.cat).length?`<select style="margin-top:8px" onchange="setExpSub('${id}',this.value)"><option value="">— Түрі таңдалмаған —</option>${SUBS(x.cat).map(g=>`<option value="${esc(g.n)}" ${x.sub===g.n?"selected":""}>${esc(g.n)}</option>`).join("")}</select>`:""}
  ${k==="expenses"&&x.sub&&(SUBS(x.cat).find(g=>g.n===x.sub)||{items:[]}).items.length?`<select style="margin-top:8px" onchange="upd('expenses','${id}','item',this.value||null)"><option value="">— Нақты зат —</option>${SUBS(x.cat).find(g=>g.n===x.sub).items.map(it=>`<option ${x.item===it?"selected":""}>${esc(it)}</option>`).join("")}</select>`:""}
  ${window.ACC_SELECT?ACC_SELECT(k,id,x.acc):""}
  <div class="row" style="margin-top:8px"><input id="ed" type="date" value="${dstr(x.t)}" onchange="setWhen('${k}','${id}')"><input id="et" type="time" value="${hm(x.t)}" onchange="setWhen('${k}','${id}')"></div>
  <textarea style="min-height:70px;margin-top:8px" placeholder="💬 Пікір" onchange="upd('${k}','${id}','cm',this.value)">${esc(x.cm||"")}</textarea>
  <button class="g" style="margin-top:8px;width:100%" onclick="S.edit=null;render()">Дайын</button></div>`}
function exp(){
  const m=S.exp.filter(x=>inPer(x.t)),mi=S.inf.filter(x=>inPer(x.t)),by=CATS.map((c,i)=>m.filter(x=>x.cat===i).reduce((s,x)=>s+x.amt,0)),tot=by.reduce((a,b)=>a+b,0),inc=mi.reduce((s,x)=>s+x.amt,0),out=S.mode==="out";
  const all=[...m.map(x=>({...x,k:"expenses"})),...mi.map(x=>({...x,k:"inflow"}))].sort((a,b)=>b.t-a.t);
  return `<button class="g" style="width:100%;margin-bottom:12px" onclick="KASPI.pick()">📄 Kaspi выпискасын жүктеу</button><div class="pills">${PER.map(([k,n])=>`<button class="${(S.per||"month")===k?"":"g"}" onclick="S.per='${k}';render()">${n}</button>`).join("")}</div><div class="card">${donut(by.map((v,i)=>({v,c:COL[i%COL.length]})),"Жұмсалды",tot)}
  <div class="row sp it"><span>Кіріс</span><b class="pos">+${fmt(inc)}</b></div><div class="row sp it"><span>Шығын</span><b>${fmt(tot)}</b></div><div class="row sp it"><span>Айырма</span><b class="${inc-tot<0?"neg":"pos"}">${fmt(inc-tot)}</b></div></div>
  <div class="card"><div class="pills" style="margin-bottom:8px"><button class="${out?"":"g"}" onclick="setMode('out')">Шығын</button><button class="${out?"g":""}" onclick="setMode('in')">Кіріс</button></div>
  ${out?`<div class="chips">${CATS.map((c,i)=>`<button class="chip ${S.cat===i?"on":""}" onclick="pickCat(${i})">${c[0]}<br><small>${esc(c[1])}</small></button>`).join("")}</div>${subPicker()}`:incPicker()}
  ${window.ACC_PICKER?ACC_PICKER():""}<div class="row"><input id="ea" type="number" inputmode="numeric" placeholder="Сома" value="${esc(S.ea||"")}" oninput="S.ea=this.value"><input id="en" placeholder="${out?"Пікір":"Қайдан түсті"}" value="${esc(S.en||"")}" oninput="S.en=this.value"></div>
  <div class="row" style="margin-top:8px"><input id="ad" type="date" value="${S.ad||today()}" onchange="S.ad=this.value"><input id="at" type="time" value="${S.at||hm(Date.now())}" onchange="S.at=this.value"></div>
  <div class="pills" style="margin:8px 0 0">${[[0,"Бүгін"],[1,"Кеше"],[2,"2 күн бұрын"],[7,"Апта бұрын"]].map(([n,l])=>`<button class="g" onclick="setAd(${n})">${l}</button>`).join("")}</div>
  <button style="margin-top:8px;width:100%" onclick="addExp()">${out?"Шығын қосу":"Кіріс қосу"}</button></div>
  <div class="card">`+(all.length?all.map(x=>{const o=x.k==="expenses",open=S.edit&&S.edit.k===x.k&&S.edit.id===x.id;
    const ic=!o&&window.ICAT?ICAT(x.icat):null;
    return `<div class="row sp it" style="cursor:pointer" onclick="editRow('${x.k}','${x.id}')"><span style="min-width:0">${o?cat(x.cat)[0]:(ic?ic.e:"💰")} ${esc(x.note||(o?(x.item||x.sub||cat(x.cat)[1]):(x.iitem||x.isub||(ic?ic.n:"Кіріс"))))}<div class="mu">${fdm(x.t)}${o&&x.sub?" · "+esc(x.sub)+(x.item&&x.note?" · "+esc(x.item):""):""}${!o&&ic?" · "+esc(ic.n)+(x.isub?" · "+esc(x.isub):""):""}${x.acc&&window.ACC_NAME?" · 💳 "+esc(ACC_NAME(x.acc)):""}${x.cm?" · 💬 "+esc(x.cm.slice(0,40)):""} ${window.WHO?WHO(x.by):""}</div></span><span class="${o?"":"pos"}" style="white-space:nowrap">${o?"":"+"}${fmt(x.amt)} <button class="x" onclick="event.stopPropagation();del('${x.k}','${x.id}')">✕</button></span></div>${open?editBox(x):""}`}).join(""):'<span class="mu">Бұл кезеңде жазба жоқ. Жоғарыдан қосыңыз.</span>')+`</div>`;
}
/* Түрін таңдау: санат → түрі (мыс. Сүт өнімдері) → нақты зат (мыс. сүт) — бәрі міндетті емес */
function subPicker(){const g=SUBS(S.cat);if(!g.length)return"";const cur=g.find(x=>x.n===S.sg);
  return `<div class="mu" style="font-size:12px;margin:2px 0 6px">Түрі (міндетті емес)</div><div class="pills" style="margin-bottom:8px">${g.map(x=>`<button class="${S.sg===x.n?"":"g"}" style="padding:6px 12px;font-size:14px" data-v="${esc(x.n)}" onclick="pickSub(this.dataset.v)">${esc(x.n)}</button>`).join("")}</div>`+
  (cur&&cur.items.length?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">${cur.items.map(it=>`<button class="${S.si===it?"":"g"}" style="padding:5px 10px;font-size:13px;border-radius:16px" data-v="${esc(it)}" onclick="pickItem(this.dataset.v)">${esc(it)}</button>`).join("")}</div>`:"")}
const rr=()=>{const a=document.activeElement;if(a&&a.blur)a.blur();render()};
/* Кіріс санаты: санат → түрі → (Кәсіпте) нақты түрі */
function incPicker(){if(!window.ITAX)return"";const subs=S.icat?ISUBS(S.icat):[],cur=subs.find(g=>g.n===S.isub);
  return `<div class="chips">${ITAX.map(c=>`<button class="chip ${S.icat===c.id?"on":""}" onclick="pickICat('${c.id}')">${c.e}<br><small>${esc(c.n)}</small></button>`).join("")}</div>`+
  (subs.length?`<div class="mu" style="font-size:12px;margin:2px 0 6px">Түрі (міндетті емес)</div><div class="pills" style="margin-bottom:8px">${subs.map(g=>`<button class="${S.isub===g.n?"":"g"}" style="padding:6px 12px;font-size:14px" data-v="${esc(g.n)}" onclick="pickISub(this.dataset.v)">${esc(g.n)}</button>`).join("")}</div>`:"")+
  (cur&&cur.items.length?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">${cur.items.map(it=>`<button class="${S.iitem===it?"":"g"}" style="padding:5px 10px;font-size:13px;border-radius:16px" data-v="${esc(it)}" onclick="pickIItem(this.dataset.v)">${esc(it)}</button>`).join("")}</div>`:"")}
function pickICat(id){if(S.icat!==id){S.isub=null;S.iitem=null}S.icat=S.icat===id?null:id;rr()}
function pickISub(v){S.isub=S.isub===v?null:v;S.iitem=null;rr()}
function pickIItem(v){S.iitem=S.iitem===v?null:v;rr()}
function setIncCat(id,v){w(db.collection("inflow").doc(id).update({icat:v||null,isub:null,iitem:null}))}
function pickSub(v){S.sg=S.sg===v?null:v;S.si=null;rr()}
function pickItem(v){S.si=S.si===v?null:v;rr()}
function setExpCat(id,c){w(db.collection("expenses").doc(id).update({cat:c,sub:null,item:null}))}
function setExpSub(id,v){w(db.collection("expenses").doc(id).update({sub:v||null,item:null}))}
const PER=[["today","Бүгін"],["yest","Кеше"],["week","Апта"],["month","Осы ай"],["prev","Өткен ай"],["all","Барлығы"]];
function inPer(t){const d=new Date(t),n=new Date(),p=S.per||"month";
  if(p==="today")return dstr(t)===today();if(p==="yest")return dstr(t)===dstr(Date.now()-864e5);
  if(p==="week")return t>=Date.now()-7*864e5&&t<=Date.now()+864e5;
  if(p==="prev"){const q=new Date(n.getFullYear(),n.getMonth()-1,1);return d.getMonth()===q.getMonth()&&d.getFullYear()===q.getFullYear()}
  if(p==="all")return true;return thisM(t)}
function setAd(n){S.ad=dstr(Date.now()-n*864e5);const e=$("#ad");if(e)e.value=S.ad;if(!n){S.at=null;const t=$("#at");if(t)t.value=hm(Date.now())}}
function stamp(){const d=($("#ad")||{}).value||today(),t=($("#at")||{}).value||hm(Date.now()),ms=new Date(d+"T"+t).getTime();return ms||Date.now()}
const setMode=m=>{S.mode=m;render()};
const editRow=(k,id)=>{S.edit=S.edit&&S.edit.k===k&&S.edit.id===id?null:{k,id};render()};
const upd=(k,id,f,v)=>w(db.collection(k).doc(id).update({[f]:v}));
function setWhen(k,id){const d=$("#ed").value,t=$("#et").value;if(!d)return;const ms=new Date(d+"T"+(t||"12:00")).getTime();if(ms)upd(k,id,"t",ms)}
function catsV(){
  return `<p class="mu">Смайлик пен атауды өзің қой. Телефонның смайлик пернетақтасымен ауыстыр. Әр санаттың түрі (тұрақты / қалау / жинақ) айлық есептегі «Табысым неге кетті» бөлігіне әсер етеді.</p><div class="card">`+CATS.map((c,i)=>`<div class="it"><div class="row"><input value="${esc(c[0])}" style="width:64px;flex:none;text-align:center;font-size:22px" onchange="setCat(${i},'e',this.value)"><input value="${esc(c[1])}" onchange="setCat(${i},'n',this.value)"></div>
  <select style="margin-top:6px;padding:6px 10px;font-size:14px" onchange="setCat(${i},'g',this.value)">${Object.entries(GROUPS).map(([k,g])=>`<option value="${k}" ${CGROUP(i)===k?"selected":""}>${g.e} ${g.n} — ${g.d}</option>`).join("")}</select>${SUBS(i).length?`<div class="mu" style="font-size:12px;margin:6px 0 0 4px">Түрлері: ${SUBS(i).map(g=>esc(g.n)).join(" · ")}</div>`:""}</div>`).join("")+`</div>
  <div class="card"><b>Жаңа санат</b><div class="row" style="margin-top:8px"><input id="ce" placeholder="😀" style="width:64px;flex:none;text-align:center;font-size:22px"><input id="cn" placeholder="Атауы"></div><button style="margin-top:8px;width:100%" onclick="addCat()">Санат қосу</button></div>`}
function setCat(i,f,v){const id=catId(i);if(!id)return;v=v.trim();if(!v)return;const cur=Object.assign({},S.cats.find(x=>x.id===id)||{});delete cur.id;
  if(i<BASE.length&&!cur.e){cur.e=BASE[i][0];cur.n=BASE[i][1]}cur[f]=v;w(db.collection("cats").doc(id).set(cur))}
function addCat(){const e=txt("ce")||"📦",n=txt("cn");if(!n)return;w(db.collection("cats").doc("x"+nid()).set({e,n,t:Date.now()}))}
/* Жоспар / Факт: әр санатқа айлық жоспар (limits коллекциясы, id "c"+нөмір) және осы айдағы нақты шығын */
const planOf=i=>(S.lim.find(x=>x.id==="c"+i)||{}).amt||0;
const prevMonthSpend=i=>{const n=new Date(),a=new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),b=new Date(n.getFullYear(),n.getMonth(),1).getTime();return S.exp.filter(x=>x.cat===i&&x.t>=a&&x.t<b).reduce((s,x)=>s+x.amt,0)};
function lim(){
  const n=new Date(),dim=new Date(n.getFullYear(),n.getMonth()+1,0).getDate(),daysLeft=dim-n.getDate()+1;
  const fact=i=>S.exp.filter(x=>x.cat===i&&thisM(x.t)).reduce((s,x)=>s+x.amt,0);
  const rows=CATS.map((c,i)=>({i,c,p:planOf(i),f:fact(i),g:CGROUP(i)}));
  const pIn=S.income.reduce((s,x)=>s+(x.amt||0),0),fIn=S.inf.filter(x=>thisM(x.t)).reduce((s,x)=>s+x.amt,0);
  const pOut=rows.reduce((s,r)=>s+r.p,0),fOut=rows.reduce((s,r)=>s+r.f,0),planned=rows.filter(r=>r.p),fPlanned=planned.reduce((s,r)=>s+r.f,0);
  const leftPlan=pOut-fPlanned,canFill=rows.some(r=>!r.p&&prevMonthSpend(r.i)>0);
  const row=r=>{const over=r.p&&r.f>r.p,pc=r.p?Math.min(100,r.f/r.p*100):0;
    return `<div class="it"><div class="row sp"><span>${r.c[0]} ${esc(r.c[1])}</span><span class="${over?"neg":"mu"}" style="white-space:nowrap"><b style="color:var(--tx)">${fmt(r.f)}</b> / ${r.p?fmt(r.p):"—"}</span></div>
    ${r.p?`<div class="bar" style="margin:6px 0 4px"><i style="width:${pc}%;background:${pcol(r.f/r.p)}"></i></div>
    <div class="row sp mu" style="font-size:12px"><span class="${over?"neg":""}">${over?"⚠ "+fmt(r.f-r.p)+" асып кетті":"Қалды "+fmt(r.p-r.f)}</span><span>${Math.round(r.f/r.p*100)}%</span></div>`:""}
    <div class="row" style="margin-top:6px"><input type="number" inputmode="numeric" value="${r.p||""}" placeholder="Айлық жоспар, ₸" style="padding:7px 10px;font-size:14px" onchange="setPlan(${r.i},this.value)"></div></div>`};
  const group=k=>{const list=rows.filter(r=>r.g===k&&(r.p||r.f)),G=GROUPS[k];if(!list.length)return"";
    const gp=list.reduce((s,r)=>s+r.p,0),gf=list.reduce((s,r)=>s+r.f,0);
    return `<div class="card"><div class="row sp"><b>${G.e} ${G.n}</b><span class="mu" style="font-size:13px;text-align:right">факт ${fmt(gf)}<br>жоспар ${gp?fmt(gp):"жоқ"}</span></div>${list.map(row).join("")}</div>`};
  const empty=rows.filter(r=>!r.p&&!r.f);
  return `<p class="mu">Әр санатқа айлық жоспар қой. Нақты шығын жоспардан асса, қызылға боялады.</p>
  <div class="card"><b>${["Қаңтар","Ақпан","Наурыз","Сәуір","Мамыр","Маусым","Шілде","Тамыз","Қыркүйек","Қазан","Қараша","Желтоқсан"][n.getMonth()]}: жоспар мен факт</b>
    <div class="row sp it"><span>Табыс</span><span><b class="pos">${fmt(fIn)}</b> <span class="mu">/ ${fmt(pIn)}</span></span></div>
    <div class="row sp it"><span>Барлық шығын</span><b>${fmt(fOut)}</b></div>
    ${pOut?`<div class="row sp it"><span>Жоспарланған санаттар <span class="mu" style="font-size:12px">(${planned.length})</span></span><span><b class="${fPlanned>pOut?"neg":""}">${fmt(fPlanned)}</b> <span class="mu">/ ${fmt(pOut)}</span></span></div>
    <div class="row sp it"><span>Жоспар ішінде қалды</span><b class="${leftPlan<0?"neg":"pos"}">${fmt(leftPlan)}</b></div>
    <div class="mu" style="margin-top:6px">${leftPlan>0?`Ай соңына дейін ${daysLeft} күн: күніне шамамен <b>${fmt(leftPlan/daysLeft)}</b> жұмсауға болады.`:"Жоспар таусылды — қалған күндері абай бол."}</div>`:""}
    ${canFill?`<button class="g" style="width:100%;margin-top:10px" onclick="fillPlans()">Өткен ай бойынша толтыру</button><div class="mu" style="font-size:12px;margin-top:4px">Жоспары жоқ санаттарға өткен айдағы нақты шығынды (1 000-ға дейін дөңгелектеп) қояды.</div>`:""}
  </div>`+group("need")+group("want")+group("save")+
  (empty.length?`<details class="card"><summary style="cursor:pointer"><b>Жоспары жоқ санаттар (${empty.length})</b></summary>${empty.map(row).join("")}</details>`:"");
}
function setPlan(i,v){const a=Math.round(Number(v)||0),r=db.collection("limits").doc("c"+i);w(a>0?r.set({amt:a}):r.delete())}
function fillPlans(){const ops=[];CATS.forEach((c,i)=>{if(planOf(i))return;const p=prevMonthSpend(i);if(p>0)ops.push(db.collection("limits").doc("c"+i).set({amt:Math.ceil(p/1000)*1000}))});if(ops.length)w(Promise.all(ops))}
function fun(){
  const spent=S.log.reduce((s,x)=>s+x.amt,0),lf=S.budget-spent,dim=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();
  return `<div class="card"><b>Отбасылық көңіл көтеру қоры</b><div class="big ${lf<0?"neg":"pos"}">${fmt(lf)}</div>
  <div class="bar"><i style="width:${Math.min(100,spent/S.budget*100||0)}%;background:${pcol(spent/S.budget)}"></i></div>
  <div class="mu">Айлық қор: ${fmt(S.budget)} · күніне ~${fmt(S.budget/dim)}</div>
  <div class="row" style="margin-top:8px"><input id="bg" type="number" inputmode="numeric" placeholder="Жаңа айлық сома"><button class="g" onclick="setBudget()">Өзгерту</button></div></div>
  <div class="card"><div class="row"><input id="fn" placeholder="Не үшін"><input id="fa" type="number" inputmode="numeric" placeholder="Сома"></div>
  <button style="margin-top:8px;width:100%" onclick="addLog()">Шығын жазу</button></div>
  <div class="card">`+(S.log.length?S.log.sort((a,b)=>b.t-a.t).map(x=>`<div class="row sp it"><span>${esc(x.note)}</span><span>${fmt(x.amt)} <button class="x" onclick="del('fundlog','${x.id}')">✕</button></span></div>`).join(""):'<span class="mu">Жазба жоқ.</span>')+
  (S.log.length?`<button class="g" style="margin-top:10px;width:100%" onclick="newMonth()">Жаңа ай: тазалау</button>`:"")+`</div>`;
}
function debt(){
  const f=S.sub.debt,list=S.debts.filter(d=>f==="all"?ty(d)!=="owed":ty(d)===f);
  const items=["my","credit","inst","owed"].filter(k=>f==="all"?k!=="owed":k===f).map(k=>({v:S.debts.filter(d=>ty(d)===k).reduce((s,d)=>s+left(d),0),c:DC[k]}));
  return `<h1>Қарыздар</h1>`+pills("debt",[["all","Барлығы"],["credit","Несие"],["inst","Бөліп төлеу"],["my","Менің"],["owed","Маған қарыз"]])+
  `<div class="card">${donut(items,"Қалдық",items.reduce((s,x)=>s+x.v,0))}</div>${f==="all"&&window.DEBTPLAN?DEBTPLAN():""}
  <div class="card"><select id="dty" onchange="tyCh()"><option value="my">Менің қарызым</option><option value="credit">Несие</option><option value="inst">Бөліп төлеу</option><option value="owed">Маған қарыз</option></select>
  <div class="row" style="margin-top:8px"><input id="dn" placeholder="Атауы (Аға, Фокус…)"><input id="dt" type="number" inputmode="numeric" placeholder="Сома"></div>
  <div id="ex" class="row" style="margin-top:8px;display:none"><input id="dm" type="number" inputmode="numeric" placeholder="Ай саны"><input id="dr" type="number" inputmode="decimal" placeholder="Пайыз %"><select id="dk"><option value="ann">Аннуитет</option><option value="diff">Дифференциалды</option></select></div>
  <input id="dc" placeholder="Не үшін алдым / бердім" style="margin-top:8px">
  <div class="row" style="margin-top:8px"><label class="mu" style="flex:1;font-size:12px">Алған күні<input id="dd1" type="date" value="${today()}"></label><label class="mu" style="flex:1;font-size:12px">Беру күні<input id="dd2" type="date"></label></div><button style="margin-top:8px;width:100%" onclick="addDebt()">Қосу</button></div>`+
  (list.map(d=>{const L=left(d),t=tp(d),p=Math.min(100,d.paid/t*100||0),m=d.months;
  return `<div class="card"><div class="row sp"><span class="row"><i style="width:12px;height:12px;border-radius:4px;background:${DC[ty(d)]}"></i><b>${esc(d.name)}</b></span><span class="row">${m?`<span class="tag">${d.pm||0}/${m}</span>`:`<span class="mu">${DT[ty(d)]}</span>`}<button class="x" onclick="del('debts','${d.id}')">✕</button></span></div>
  <div class="bar"><i style="width:${p}%;background:${pcol(p/100,true)}"></i></div>
  ${dstat(d,L)}<input value="${esc(d.note||"")}" placeholder="📝 Не үшін алдым / бердім" style="margin-top:6px" onchange="setDF('${d.id}','note',this.value)">
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0">${[["taken","Алған күні"],["due","Беру күні"],["paidDate","Берілді"]].map(([f,l])=>`<label class="mu" style="font-size:11px">${l}<input type="date" value="${d[f]||""}" style="padding:6px;font-size:13px" onchange="setDF('${d.id}','${f}',this.value)"></label>`).join("")}</div>
  <div class="row sp mu"><span>Жалпы: ${fmt(t)}</span><span>Қалды: <b class="${L?"neg":"pos"}">${fmt(L)}</b></span></div>
  ${m?`<div class="mu" style="margin-top:4px">Келесі айлық төлем: <b>${fmt(mp(d))}</b>${d.rate?` · ${d.rate}% · ${d.kind==="diff"?"дифф.":"аннуитет"}`:""}</div>`:""}
  <div class="row" style="margin-top:8px">${m?`<button class="g" style="width:100%" ${(d.pm||0)>=m?"disabled":""} onclick="payD('${d.id}',1)">Айлық төлем төледім</button>`:`<input id="p${d.id}" type="number" inputmode="numeric" placeholder="Сома"><button class="g" onclick="payD('${d.id}',0)">${ty(d)==="owed"?"Қайтарды":"Төледім"}</button>`}</div></div>`}).join("")||'<p class="mu">Бос.</p>');
}
function inv(){return window.CAPITAL?CAPITAL():""}
const dstr=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const today=()=>dstr(Date.now());
const skey=n=>String(n).trim().toLowerCase();
const dayOf=s=>s.day||(s.t?dstr(s.t):"0000-00-00");
function prices(){const m={};[...S.shop].filter(s=>s.price>0).sort((a,b)=>(a.t||0)-(b.t||0)).forEach(s=>{m[skey(s.name)]=s.price});return m}
const KW=[[0,/нан|хлеб|сүт|молоко|ет\b|мясо|жұмыртқа|яйц|сыр\b|йогурт|кефир|қаймақ|май\b|қант|тұз|ұн\b|күріш|макарон|картоп|пияз|сәбіз|қияр|қызанақ|алма|банан|жеміс|көкөніс|тауық|шай\b|кофе|шоколад|печенье|су\b|шырын|сок|азық|колбас|балық|сосиска|тоқаш|торт/i],[1,/бензин|жанармай|такси|автобус|мойка|шина|көлік/i],[2,/свет|жарық|газ\b|коммунал|ысыту|су ақы/i],[3,/телефон|интернет|тариф|байланыс|связь/i],[4,/сыйлық|подарок|гүл/i],[5,/дәрі|таблетка|физраствор|аптека|витамин|лекарство|пластырь|сироп|шприц|термометр/i],[6,/киім|көйлек|аяқ ?киім|шұлық|куртка|джинс|шалбар|футболка|белдік/i],[7,/кино|ойын|кафе|мейрамхана|ойыншық|аттракцион/i]];
function catMem(){const m={};[...S.shop].filter(x=>x.cat!=null).sort((a,b)=>(a.t||0)-(b.t||0)).forEach(x=>{m[skey(x.name)]=x.cat});return m}
function guessCat(n){const m=catMem()[skey(n)];if(m!=null)return m;const g=window.GUESS_SUB&&GUESS_SUB(n);if(g)return g.cat;for(const [c,re] of KW)if(re.test(n))return c;return 8}
const catOf=s=>s.cat!=null?s.cat:guessCat(s.name);
function syncExp(s){const id="sh_"+s.id,amt=qn(s)*(s.price||0),e=db.collection("expenses").doc(id);
  if(s.done&&amt>0){const c=catOf(s),g=window.GUESS_SUB&&GUESS_SUB(s.name),r={cat:c,amt,note:s.name+(qn(s)>1?" ×"+qn(s):""),t:s.t||Date.now(),src:"shop",sid:s.id,qty:qn(s),unit:s.price,name:s.name};
    if(g&&g.cat===c){r.sub=g.sub;if(g.item)r.item=g.item}return e.set(r)}
  return Promise.resolve(e.delete()).catch(()=>{})}
const delShop=id=>w(Promise.all([db.collection("shop").doc(id).delete(),Promise.resolve(db.collection("expenses").doc("sh_"+id).delete()).catch(()=>{})]));
function setSCat(id,v){const s=S.shop.find(x=>x.id===id);if(!s)return;const u={cat:Number(v)};w(Promise.all([db.collection("shop").doc(id).update(u),syncExp({...s,...u})]))}
const qn=s=>s.qty>0?s.qty:1;
const lineT=(s,pm)=>qn(s)*(s.price||(pm?pm[skey(s.name)]:0)||0);
function shopRow(s,pm){const p=s.price||pm[skey(s.name)]||0,q=qn(s);
  return `<div class="it"><div class="row sp"><label class="row" style="flex:1;min-width:0"><input type="checkbox" style="width:22px;height:22px;flex:none" ${s.done?"checked":""} onchange="tog('${s.id}',this.checked)"><span class="${s.done?"done":""}">${esc(s.name)}</span></label>
  <input type="number" inputmode="numeric" value="${q}" min="1" title="Саны" style="width:52px;text-align:center;flex:none" onchange="setQty('${s.id}',this.value)"><span class="mu">×</span>
  <input type="number" inputmode="numeric" value="${s.price||""}" placeholder="${p?fmt(p):"₸ бірі"}" style="width:86px;text-align:right;flex:none" onchange="setPrice('${s.id}',this.value)"><button class="x" onclick="delShop('${s.id}')">✕</button></div>
  <div class="row" style="margin:2px 0 0 30px;gap:8px;flex-wrap:wrap"><select style="width:auto;padding:4px 8px;font-size:13px" onchange="setSCat('${s.id}',this.value)">${CATS.map((c,i)=>`<option value="${i}" ${catOf(s)===i?"selected":""}>${c[0]} ${esc(c[1])}</option>`).join("")}</select>
  ${q>1&&p?`<div class="mu" style="margin-left:30px">${q} × ${fmt(p)} = <b>${fmt(q*p)}</b></div>`:""}</div>`}
function setQty(id,v){const s=S.shop.find(x=>x.id===id);if(!s)return;const u={qty:Math.max(1,Math.round(Number(v))||1)};w(Promise.all([db.collection("shop").doc(id).update(u),syncExp({...s,...u})]))}
function parseQty(s){const m=s.match(/^(.*?)\s*(?:[x×*]\s*(\d+)|(\d+)\s*(?:дана|данa|шт\.?|штук[а]?|х|x|×))$/i);return m&&m[1].trim()?{n:m[1].trim(),q:Number(m[2]||m[3])||1}:{n:s,q:0}}
function shop(){if(window.STORE)return STORE();
  const pm=prices(),todo=S.shop.filter(s=>!s.done),done=S.shop.filter(s=>s.done),days={};
  done.forEach(s=>{(days[dayOf(s)]=days[dayOf(s)]||[]).push(s)});
  const planned=todo.reduce((a,s)=>a+lineT(s,pm),0);
  const dn=Object.keys(days).sort().reverse().map(d=>{const l=days[d],tot=l.reduce((a,s)=>a+qn(s)*(s.price||0),0),p=d.split("-");
    return `<div class="card"><div class="row sp"><b>${p[2]}.${p[1]}.${p[0]}${d===today()?" · бүгін":""}</b><b>${fmt(tot)}</b></div>${l.map(s=>shopRow(s,pm)).join("")}</div>`}).join("");
  return `<h1>Сатып алу тізімі</h1>
  <div class="card"><div class="row"><input id="sn" placeholder="Сабын, нан, сүт…" oninput="fillP(this.value)" onkeydown="if(event.key==='Enter')addShop()"><input id="sq" type="number" inputmode="numeric" placeholder="Саны" style="width:62px;flex:none"><input id="sp" type="number" inputmode="numeric" placeholder="Бірі ₸" style="width:84px;flex:none" oninput="this.dataset.u=1"><button onclick="addShop()">+</button></div>
  <select id="sc" style="margin-top:8px"><option value="">🪄 Санат: автоматты</option>${CATS.map((c,i)=>`<option value="${i}">${c[0]} ${esc(c[1])}</option>`).join("")}</select>
  <div class="mu" style="margin-top:6px">«нан 2 дана» немесе «нан ×2» деп жазсаң да болады. Баға — біреуінің бағасы, бұрын алынған болса өзі шығады.</div>
</div>
  <div class="card"><div class="row sp"><b>Алу керек</b><span class="mu">~${fmt(planned)}</span></div>`+(todo.length?todo.map(s=>shopRow(s,pm)).join(""):'<span class="mu">Тізім бос.</span>')+`</div>`+
  (dn?`<h1 style="font-size:16px">Алынғандар (тарих)</h1>`+dn:"");
}
function fillP(v){const e=$("#sp");if(!e||e.dataset.u)return;const p=prices()[skey(v)];e.value=p||""}
function setPrice(id,v){const s=S.shop.find(x=>x.id===id);if(!s)return;const u={price:Number(v)||0};if(!s.done)u.t=Date.now();w(Promise.all([db.collection("shop").doc(id).update(u),syncExp({...s,...u})]))}
function stat(m){const e=$("#scst");if(e)e.textContent=m}
async function scan(inp){const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
  stat("Чекті оқып жатыр…");
  try{
    const sm=await claude.use("sample");if(!sm){stat("Бұл жерде чек оқу қолжетімсіз.");return}
    const L=await sm.limits().catch(()=>null);if(!L||!L.images){stat("Бұл жерде фото жіберу қолжетімсіз.");return}
    const items=await sm.json('Бұл дүкен чегінің фотосы. Әр тауарды, санын (дана) және біреуінің бағасын (теңгемен) оқы. Чекте тек жалпы сома жазылса, жалпы соманы санға бөліп біреуінің бағасын есепте. Тек JSON массивін қайтар: [{"name":"Нан","qty":2,"price":150}]. Саны көрсетілмесе qty=1. Тауар атауын чектегідей қалдыр. Жиынтық, салық, ақша қайтару жолдарын қоспа. Оқылмаса — бос массив [].',{images:[f],cache:false});
    if(!Array.isArray(items)||!items.length){stat("Чектен тауар табылмады. Жақынырақ, жарық жерде түсіріп көр.");return}
    const open=S.shop.filter(s=>!s.done),used=new Set(),ops=[];let n=0;
    for(const it of items){const nm=String(it&&it.name||"").trim(),pr=Math.round(Number(it&&it.price))||0,qt=Math.max(1,Math.round(Number(it&&it.qty))||1);if(!nm)continue;n++;
      const m=open.find(s=>!used.has(s.id)&&skey(s.name)===skey(nm));
      if(m){used.add(m.id);const u={done:true,qty:qt,price:pr,day:today(),t:Date.now()};if(m.cat==null)u.cat=catOf(m);ops.push(db.collection("shop").doc(m.id).update(u),syncExp({...m,...u}))}
      else{const id=nid(),o={id,name:nm,qty:qt,price:pr,cat:guessCat(nm),done:true,day:today(),t:Date.now()},d=Object.assign({},o);delete d.id;ops.push(db.collection("shop").doc(id).set(d),syncExp(o))}}
    await Promise.all(ops);stat("Қосылды: "+n+" тауар. Бағасын тексеріп ал.");render();
  }catch(e){const c=e&&e.code;stat(c==="not_granted"?"Рұқсат берілмеді.":c==="rate_limited"?"Біраздан соң қайталап көр.":c==="invalid_json"?"Чекті оқи алмады, қайта түсір.":"Қате: "+((e&&e.message)||c||e))}}
/* «Өзгерту»: әр сақталған жазба тізімге төменнен қосылады, жазатын жер тазарады */
const noteItems=()=>S.notes.filter(x=>(x.text||"").trim()).sort((a,b)=>(a.t||0)-(b.t||0));
function note(){
  const items=noteItems(),open=items.filter(x=>!x.done).length;
  const who=x=>x.by&&window.MEMBER_NAME?esc(MEMBER_NAME(x.by))+" · ":"";
  return `<h1>Не өзгерту керек</h1><p class="mu">Жаз да «Сақтау» бас — жазба төмендегі тізімге түседі, сосын келесісін жаза бересің.</p>
  <div class="card"><textarea id="nt" placeholder="Мысалы: Тізімде бағасы шықсын…" oninput="S.ndraft=this.value">${esc(S.ndraft||"")}</textarea>
  <button style="width:100%;margin-top:8px" onclick="saveNote()">Сақтау</button></div>
  <div class="card"><div class="row sp"><b>Жазылғандар</b><span class="mu">${items.length?`${open} орындалмаған · барлығы ${items.length}`:""}</span></div>`+
  (items.length?items.map((x,i)=>`<div class="it"><div class="row" style="gap:8px;align-items:flex-start">
    <input type="checkbox" title="Орындалды" style="width:22px;height:22px;flex:none;margin-top:2px" ${x.done?"checked":""} onchange="noteDone('${x.id}',this.checked)">
    <div style="flex:1;min-width:0"><div class="${x.done?"done":""}" style="white-space:pre-wrap;overflow-wrap:anywhere"><b class="mu">${i+1}.</b> ${esc(x.text)}</div>
    <div class="mu" style="font-size:12px;margin-top:2px">${who(x)}${x.t?fdm(x.t):""}${x.done?" · ✓ орындалды":""}</div></div>
    <button class="x" onclick="noteDel('${x.id}')">✕</button></div></div>`).join("")+
    `<button class="g" style="width:100%;margin-top:10px" onclick="copyNote()">📋 Бәрін көшіру</button>`:'<span class="mu">Әзірге жазба жоқ.</span>')+
  `<div id="ncs" class="mu" style="margin-top:6px"></div></div>`;
}
function saveNote(){const e=$("#nt"),v=((e&&e.value)||"").trim();if(!v)return;S.ndraft="";if(e)e.value="";
  w(db.collection("notes").doc("n"+nid()).set({text:v,t:Date.now(),by:uid}))}
const noteDone=(id,v)=>w(db.collection("notes").doc(id).update({done:!!v}));
function noteDel(id){if(confirm("Бұл жазбаны өшіру керек пе?"))w(db.collection("notes").doc(id).delete())}
async function copyNote(){const s=$("#ncs"),txt=noteItems().map((x,i)=>(i+1)+". "+(x.done?"[✓] ":"")+x.text.trim()).join("\n\n");let ok=false;
  try{await navigator.clipboard.writeText(txt);ok=true}catch(_){try{const t=document.createElement("textarea");t.value=txt;document.body.appendChild(t);t.select();ok=document.execCommand("copy");t.remove()}catch(__){}}
  if(s)s.textContent=ok?"Көшірілді ✓":"Көшіру болмады."}
const gnext=g=>{const d=new Date(g.date+"T00:00:00");if(!g.yearly)return d;const n=new Date(),t=new Date(n.getFullYear(),n.getMonth(),n.getDate());let x=new Date(t.getFullYear(),d.getMonth(),d.getDate());if(x<t)x=new Date(t.getFullYear()+1,d.getMonth(),d.getDate());return x};
const gleft=d=>{const n=new Date();return Math.round((d-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5)};
const gcol=()=>db.collection("data/users/"+uid);
const gotNow=g=>g.got===String(gnext(g).getFullYear());
function gifts(){
  const gr={};S.mine.filter(x=>x.kind==="gift").forEach(g=>{const k=g.ev+"|"+g.date;(gr[k]=gr[k]||{ev:g.ev,date:g.date,yearly:g.yearly,items:[]}).items.push(g)});
  const L=Object.values(gr).map(e=>{const nd=gnext(e.items[0]);return {...e,nd,left:gleft(nd)}}).sort((x,y)=>(x.left<0?1e6-x.left:x.left)-(y.left<0?1e6-y.left:y.left));
  const up=L.filter(e=>e.left>=0),pl=up.reduce((q,e)=>q+e.items.reduce((z,g)=>z+(g.amt||0),0),0),bg=up.reduce((q,e)=>q+e.items.filter(gotNow).reduce((z,g)=>z+(g.amt||0),0),0);
  const fd=d=>d.getDate().toString().padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")+(d.getFullYear()!==new Date().getFullYear()?"."+d.getFullYear():"");
  return `<h1>🎁 Мерекелер мен сыйлықтар</h1>
  <div class="card"><div class="row sp it"><span>Алдағы сыйлық бюджеті</span><b>${fmt(pl)}</b></div><div class="row sp it"><span>Алынды (✓)</span><b class="pos">${fmt(bg)}</b></div><div class="row sp it"><span>Алу керек</span><b>${fmt(pl-bg)}</b></div></div>`+
  L.map(e=>{const tot=e.items.reduce((z,g)=>z+(g.amt||0),0),got=e.items.filter(gotNow).reduce((z,g)=>z+(g.amt||0),0);
   return `<div class="card" ${e.left<0?'style="opacity:.6"':""}><div class="row sp"><b>${esc(e.ev)}</b><span class="${e.left>=0&&e.left<=7?"neg":"mu"}">${e.left===0?"Бүгін!":e.left>0?e.left+" күн қалды":"өтті"}</span></div>
   <div class="row sp mu"><span>${fd(e.nd)}${e.yearly?" · жыл сайын":""}</span><span>${fmt(got)} / ${fmt(tot)}</span></div>`+
   e.items.map(g=>`<div class="row it" style="gap:8px"><input type="checkbox" style="width:22px;height:22px;flex:none" ${gotNow(g)?"checked":""} onchange="gotG('${g.id}',this.checked)"><span style="flex:1;min-width:0" class="${gotNow(g)?"done":""}">${esc(g.who||"—")}<div class="mu">${esc(g.what||"")}</div></span><input type="number" inputmode="numeric" value="${g.amt||""}" placeholder="₸" style="width:90px;flex:none;text-align:right" onchange="gcol().doc('${g.id}').update({amt:Number(this.value)||0}).then(render)"><button class="x" onclick="del2('${g.id}')">✕</button></div>`).join("")+
   `<button class="g" style="margin-top:8px;width:100%" data-e="${esc(e.ev)}" data-d="${e.date}" data-y="${e.yearly?1:""}" onclick="fillG(this)">＋ Осы мерекеге сыйлық</button></div>`}).join("")+
  `<div class="card" id="gform"><b>Жаңа сыйлық</b>
  <div class="row" style="margin-top:8px"><input id="ge" placeholder="Мереке (Наурыз, туған күн…)"></div>
  <div class="row" style="margin-top:8px"><input id="gd" type="date"><label class="row mu" style="flex:none;gap:6px"><input id="gy" type="checkbox" style="width:22px;height:22px"> жыл сайын</label></div>
  <div class="row" style="margin-top:8px"><input id="gw" placeholder="Кімге"><input id="gm" type="number" inputmode="numeric" placeholder="Бағасы" style="width:100px;flex:none"></div>
  <div class="row" style="margin-top:8px"><input id="gt" placeholder="Қандай сыйлық"></div>
  <button style="margin-top:8px;width:100%" onclick="addGift()">Қосу</button></div>`;
}
function fillG(b){$("#ge").value=b.dataset.e;$("#gd").value=b.dataset.d;$("#gy").checked=!!b.dataset.y;$("#gform").scrollIntoView({behavior:"smooth"});$("#gw").focus()}
function addGift(){const ev=txt("ge"),date=$("#gd").value;if(!ev||!date)return;const who=txt("gw"),what=txt("gt");if(!who&&!what)return;
  w(gcol().doc(nid()).set({kind:"gift",ev,date,yearly:$("#gy").checked,who,what,amt:num("gm")}))}
function gotG(id,c){const g=S.mine.find(x=>x.id===id);if(!g)return;w(gcol().doc(id).update({got:c?String(gnext(g).getFullYear()):null}))}
function me(){
  const pm=S.mine.filter(x=>!x.kind),tot=pm.reduce((s,x)=>s+(x.amt||0),0);
  return `<h1>🔒 Жеке бөлім</h1>`+accountCard()+(window.PHOTO_CARD?PHOTO_CARD():"")+`<p class="mu">Төмендегі жазбалар мен сыйлықтар тек саған көрінеді.</p>`+gifts()+`<h1 style="margin-top:20px">📝 Жеке жазбалар</h1>
  <div class="card"><div class="row"><input id="mn" placeholder="Жазба"><input id="ma" type="number" inputmode="numeric" placeholder="Сома"></div>
  <button style="margin-top:8px;width:100%" onclick="addMine()">Қосу</button></div>
  <div class="card"><div class="row sp"><b>Барлығы</b><b>${fmt(tot)}</b></div>`+pm.map(x=>`<div class="row sp it"><span>${esc(x.note||"")}</span><span>${fmt(x.amt||0)} <button class="x" onclick="del2('${x.id}')">✕</button></span></div>`).join("")+`</div>`;
}
function secBadge(id){const d=S.msec.find(x=>x.id===id);return d&&((d.rows&&d.rows.length)||d.note||d.plan)?"📝":""}
const secKind=n=>/қарыз|несие|кредит|kaspi/i.test(n)?"debt":/шығын|азық|коммуналка|жол|көлік/i.test(n)?"exp":/демал/i.test(n)?"trip":/ата-ана/i.test(n)?"par":/фпб|қор|запас|капитал|кәсіп|арман/i.test(n)?"fund":"gen";
const openSec=(m,k,n,a)=>{S.sec={id:m+"_"+k,n,a:Number(a)||0};render();scrollTo(0,0)};
function secSave(patch){const cur=Object.assign({},S.msec.find(x=>x.id===S.sec.id)||{});delete cur.id;return w(db.collection("msec").doc(S.sec.id).set({...cur,...patch}))}
function secRows(){return (S.msec.find(x=>x.id===S.sec.id)||{}).rows||[]}
function addRow(){const who=txt("rw"),a=num("ra");if(!who&&a<=0)return;secSave({rows:[...secRows(),{id:nid(),who,amt:a,why:txt("ry"),date:txt("rd")||today()}]})}
const delRow=id=>secSave({rows:secRows().filter(r=>r.id!==id)});
function secView(){
  const {id,n,a}=S.sec,d=S.msec.find(x=>x.id===id)||{},rows=d.rows||[],kind=secKind(n),tot=rows.reduce((s,r)=>s+(r.amt||0),0),fd=s=>s?s.split("-").reverse().join("."):"";
  const lab={par:["Кімге","Не үшін"],fund:["Қай жаққа / қайда","Пікір"],trip:["Қайда / не үшін","Пікір"],gen:["Кімге / қайда","Не үшін"]}[kind]||["Кімге","Не үшін"];
  let auto="";
  if(kind==="debt"){const l=S.debts.filter(x=>ty(x)!=="owed"&&left(x)>0).sort((x,y)=>left(x)-left(y)),mon=l.reduce((s,x)=>s+(x.months?mp(x):0),0);
    auto=`<div class="card"><b>Қарыздар (автоматты)</b><div class="mu">Бөлінген сома: ${fmt(a)} · айлық міндетті төлем: ${fmt(mon)}</div>`+(l.map(x=>`<div class="row sp it"><span>${esc(x.name)}<div class="mu">${x.due?"Беру күні: "+fd(x.due)+" · ":""}${x.months?"айына "+fmt(mp(x)):"қалдық"}</div></span><b class="neg">${fmt(left(x))}</b></div>`).join("")||'<span class="mu">Қарыз жоқ 🎉</span>')+`<div class="mu" style="margin-top:6px">Тәртіп: қалдығы кішісінен бастап жабу.</div></div>`}
  if(kind==="exp"){const cf=/азық/i.test(n)?[0]:/коммуналка/i.test(n)?[2]:/жол|көлік/i.test(n)?[1]:null,m=S.exp.filter(x=>thisM(x.t)&&(!cf||cf.includes(x.cat))).sort((x,y)=>y.t-x.t),sp=m.reduce((q,x)=>q+x.amt,0);
    auto=`<div class="card"><b>Осы айда не алдым (автоматты)</b><div class="row sp it"><span>Бөлінген</span><b>${fmt(a)}</b></div><div class="row sp it"><span>Жұмсалды</span><b class="${sp>a?"neg":""}">${fmt(sp)}</b></div><div class="row sp it"><span>Қалды</span><b class="${a-sp<0?"neg":"pos"}">${fmt(a-sp)}</b></div>`+
    m.map(x=>`<div class="row sp it"><span>${cat(x.cat)[0]} ${esc(x.note||cat(x.cat)[1])}<div class="mu">${fdm(x.t)}${x.cm?" · 💬 "+esc(x.cm.slice(0,40)):""}</div></span><b>${fmt(x.amt)}</b></div>`).join("")+(m.length?"":'<span class="mu">Осы айда жазба жоқ. Тізімнен «алдым» деп белгілесең, өзі осында түседі.</span>')+`</div>`}
  if(kind==="trip"){const g=d.goal||0,p=Math.min(100,tot/(g||1)*100);
    auto=`<div class="card"><b>Демалыс жоспары</b><div class="row" style="margin-top:8px"><input id="tg" type="number" inputmode="numeric" placeholder="Мақсат сома ₸" value="${g||""}" onchange="secSave({goal:Number(this.value)||0})"></div>
    <div class="bar"><i style="width:${p}%;background:${pcol(p/100,true)}"></i></div><div class="row sp mu"><span>Жиналды: ${fmt(tot)}</span><span>${g?"Қалды: "+fmt(Math.max(0,g-tot)):""}</span></div>
    <textarea style="min-height:90px;margin-top:8px" placeholder="Қайда, қашан, кіммен, не істейміз…" onchange="secSave({plan:this.value})">${esc(d.plan||"")}</textarea></div>`}
  return `<button class="g" onclick="S.sec=null;render()">← Артқа</button><h1 style="margin-top:12px">${esc(n)}</h1><div class="mu" style="margin-bottom:10px">Осы ай бөлінген сома: <b>${fmt(a)}</b></div>${auto}
  <div class="card"><b>${kind==="par"?"Берілгендер":kind==="fund"?"Қайда бөлдім":"Жазбалар"}</b><div class="row sp it"><span class="mu">Барлығы</span><b>${fmt(tot)}</b></div>`+
  rows.map(r=>`<div class="row sp it"><span>${esc(r.who||"—")}<div class="mu">${fd(r.date)}${r.why?" · "+esc(r.why):""}</div></span><span>${fmt(r.amt||0)} <button class="x" onclick="delRow('${r.id}')">✕</button></span></div>`).join("")+
  `<div class="row" style="margin-top:8px"><input id="rw" placeholder="${lab[0]}"><input id="ra" type="number" inputmode="numeric" placeholder="Сома" style="width:100px;flex:none"></div>
  <div class="row" style="margin-top:8px"><input id="ry" placeholder="${lab[1]}"><input id="rd" type="date" value="${today()}" style="width:140px;flex:none"></div><button style="margin-top:8px;width:100%" onclick="addRow()">Қосу</button></div>
  <div class="card"><b>📝 Пікір</b><textarea style="min-height:100px;margin-top:8px" placeholder="Осы бөлім туралы жаз…" onchange="secSave({note:this.value})">${esc(d.note||"")}</textarea></div>`;
}
function met(){
  if(S.sec)return secView();
  const inc=INCOME.reduce((s,x)=>s+x[1],0);
  return `<h1>Методикалар</h1><p class="mu">Табыс: ${fmt(inc)}. Бәрі осы сомаға автоматты есептеледі.</p>`+(window.CALC?CALC():"")+(S.met.length?[...S.met].sort((a,b)=>(a.ord||0)-(b.ord||0)).map(m=>m.kind==="cascade"?casc(m,inc):prio(m,inc)).join(""):'<p class="mu">Методика жоқ.</p>');
}
function casc(m,inc){
  let base=inc,h="";
  m.stages.forEach((st,si)=>{let used=0;
    h+=`<div class="row sp" style="background:var(--ac2);border-radius:8px;padding:6px 10px;margin-top:8px"><span class="mu">${si?"Қалдық":"Табыс"} (100%)</span><b>${fmt(base)}</b></div>`;
    st.items.forEach((x,xi)=>{const a=base*x.p/100;used+=a;
      h+=`<div class="row sp it" style="cursor:pointer" data-n="${esc(x.n)}" data-a="${Math.round(a)}" onclick="openSec('${m.id}','s${si}x${xi}',this.dataset.n,this.dataset.a)"><span>${esc(x.n)} <span class="mu">${x.p}%</span> ${secBadge(m.id+"_s"+si+"x"+xi)}</span><b>${fmt(a)} <span class="mu">›</span></b></div>`;
      (x.kids||[]).forEach((k,ki)=>{h+=`<div class="row sp it" style="padding-left:18px;cursor:pointer" data-n="${esc(k.n)}" data-a="${Math.round(a*k.p/100)}" onclick="openSec('${m.id}','s${si}x${xi}k${ki}',this.dataset.n,this.dataset.a)"><span class="mu">↳ ${esc(k.n)} ${k.p}% ${secBadge(m.id+"_s"+si+"x"+xi+"k"+ki)}</span><span>${fmt(a*k.p/100)} <span class="mu">›</span></span></div>`})});
    base-=used});
  return `<div class="card"><b>${esc(m.name)}</b>${h}</div>`;
}
function auto(it){const s=it.src||"";
  if(s.startsWith("bill:")){const b=S.bills.find(x=>x.name===s.slice(5));return b?b.amt:0}
  if(s==="credit"||s==="kaspi")return S.debts.filter(d=>d.months&&(d.pm||0)<d.months&&(d.type==="credit"||d.type==="inst")&&(/kaspi/i.test(d.name)===(s==="kaspi"))).reduce((a,d)=>a+mp(d),0);
  return 0}
function prio(m,inc){
  const vals=(S.mset.find(x=>x.id===m.id)||{}).vals||{};let tot=0;
  const g=m.groups.map((gr,gi)=>{let sb=0;const rows=gr.items.map((it,ii)=>{const k="g"+gi+"i"+ii,v=vals[k]!==undefined?vals[k]:(it.amt!==undefined?it.amt:auto(it));sb+=v;
    return `<div class="row sp it"><span style="cursor:pointer;flex:1" data-n="${esc(it.n)}" data-a="${Math.round(v)}" onclick="openSec('${m.id}','${k}',this.dataset.n,this.dataset.a)">${esc(it.n)} <span class="mu">›</span> ${secBadge(m.id+"_"+k)}</span><input type="number" inputmode="numeric" value="${v||""}" placeholder="0" style="width:110px;text-align:right" onchange="setV('${m.id}','${k}',this.value)"></div>`}).join("");
    tot+=sb;return `<div class="mu" style="margin-top:8px">${esc(gr.t)}</div>${rows}<div class="row sp it"><b>Барлығы</b><b>${fmt(sb)}</b></div>`}).join("");
  const fr=inc-tot;
  return `<div class="card"><b>${esc(m.name)}</b>${g}<div class="row sp it"><b>Табыс − барлық шығын</b><b class="${fr<0?"neg":"pos"}">${fmt(fr)}</b></div></div>`;
}
function setV(id,k,v){const cur=Object.assign({},((S.mset.find(x=>x.id===id)||{}).vals)||{});if(v==="")delete cur[k];else cur[k]=Number(v)||0;w(db.collection("mset").doc(id).set({vals:cur}))}
/* Жіңішке сызықты иконкалар (24×24) */
const ICON={
  home:'<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  wallet:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M16 15h2"/><path d="M7 6V5a2 2 0 0 1 2-2h8"/></svg>',
  list:'<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/></svg>',
  card:'<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19"/><path d="M6 15h4"/></svg>',
  more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  capital:'<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  method:'<svg viewBox="0 0 24 24"><path d="M4 20 20 4"/><path d="M4 4h6v6H4zM14 14h6v6h-6z"/></svg>',
  note:'<svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h6"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'
};
const NAV=[["home","home","Басты"],["bud","wallet","Бюджет"],["shop","list","Тізім"],["debt","card","Қарыз"],["more","more","Тағы"]];
function more(){
  const T=[["inv","capital","Капитал","Активтер, қор, мақсаттар"],["met","method","Методика","Калькулятор, бөлу әдістері"],["note","note","Өзгерту","Тілектер тізімі"],["me","lock","Жеке","Аккаунт, отбасы, көшірме"]];
  return `<h1>Тағы</h1><div class="tiles">${T.map(([k,ic,n,d])=>`<button class="tile" onclick="go('${k}')">${ICON[ic]}<span>${n}<br><small>${d}</small></span></button>`).join("")}</div>`;
}

function render(){
  if(!db)return;const a=document.activeElement;if(a&&(a.tagName==="INPUT"||a.tagName==="SELECT"||a.tagName==="TEXTAREA")&&a.type!=="checkbox")return;
  const navOn=NAV.some(n=>n[0]===S.tab)?S.tab:"more";
  $("#nav").innerHTML=NAV.map(([k,ic,n])=>`<button class="${navOn===k?"on":""}" onclick="go('${k}')">${ICON[ic]}${n}</button>`).join("");
  $("#app").innerHTML={home,bud,debt,inv,met,shop,note,me,more}[S.tab]();
}
const go=t=>{S.tab=t;S.sec=null;S.incOpen=null;if(document.activeElement)document.activeElement.blur();render()};
const w=p=>p.then(()=>{if(document.activeElement)document.activeElement.blur();render()}).catch(e=>alert("Жазу мүмкін болмады: "+(e&&e.message||e)));
const del=(c,id)=>w(db.collection(c).doc(id).delete());
const del2=id=>w(db.collection("data/users/"+uid).doc(id).delete());
function pickCat(i){if(S.cat!==i){S.sg=null;S.si=null}S.cat=i;rr()}
function tyCh(){const v=$("#dty").value;$("#ex").style.display=(v==="credit"||v==="inst")?"flex":"none"}
const curM=()=>today().slice(0,7);
const incSave=p=>w(db.collection("income").doc(S.incOpen).update(p));
const planSave=l=>incSave({plan:l});
function incView(){const x=S.income.find(i=>i.id===S.incOpen);if(!x){S.incOpen=null;return home()}
  const pl=x.plan||[],tot=pl.reduce((a,p)=>a+(p.amt||0),0),dn=pl.filter(p=>p.done===curM()).reduce((a,p)=>a+(p.amt||0),0),free=x.amt-tot;
  const sg=[...new Set([...S.bills.map(b=>b.name),"Қарыз","ФПБ","Ата-ана","Демалыс","Қор"])];
  return `<button class="g" onclick="S.incOpen=null;render()">← Артқа</button><h1 style="margin-top:12px">Табыс көзі</h1>
  <div class="card"><input value="${esc(x.name)}" placeholder="Атауы" onchange="incSave({name:this.value.trim()||'—'})">
  <div class="row" style="margin-top:8px"><input type="number" inputmode="numeric" value="${x.amt}" onchange="incSave({amt:Number(this.value)||0})"><input type="number" inputmode="numeric" value="${x.day}" min="1" max="31" style="max-width:80px" onchange="incSave({day:Math.min(31,Math.max(1,Number(this.value)||1))})"></div>
  <div class="mu" style="margin-top:4px">Сома және ай сайын түсетін күні</div>
  ${window.ITAX?`<select style="margin-top:8px" onchange="incSave({icat:this.value||null,isub:null})"><option value="">💰 Санаты таңдалмаған</option>${ITAX.map(c=>`<option value="${c.id}" ${x.icat===c.id?"selected":""}>${c.e} ${esc(c.n)}</option>`).join("")}</select>
  ${x.icat&&ISUBS(x.icat).length?`<select style="margin-top:8px" onchange="incSave({isub:this.value||null})"><option value="">— Түрі —</option>${ISUBS(x.icat).map(g=>`<option ${x.isub===g.n?"selected":""}>${esc(g.n)}</option>`).join("")}</select>`:""}`:""}</div>
  <div class="card"><b>Қай жаққа жұмсаймын</b>
  <div class="row sp it"><span>Жоспар</span><b>${fmt(tot)}</b></div>
  <div class="row sp it"><span>Бөлінбей қалды</span><b class="${free<0?"neg":"pos"}">${fmt(free)}</b></div>
  <div class="row sp it"><span>Жұмсалды (✓, осы ай)</span><b>${fmt(dn)}</b></div>
  <div class="mu" style="margin:6px 0">Орнына жұмсағанда галочка қой. Галочка келесі айда өзі тазарады.</div>`+(window.INCSPLIT_UI?INCSPLIT_UI(x):"")+
  pl.map(p=>`<div class="row it" style="gap:8px"><input type="checkbox" style="width:22px;height:22px;flex:none" ${p.done===curM()?"checked":""} onchange="planTog('${p.id}',this.checked)"><input value="${esc(p.to)}" class="${p.done===curM()?"done":""}" onchange="planUpd('${p.id}','to',this.value)"><input type="number" inputmode="numeric" value="${p.amt||""}" style="width:96px;flex:none;text-align:right" onchange="planUpd('${p.id}','amt',Number(this.value)||0)"><button class="x" onclick="planDel('${p.id}')">✕</button></div>`).join("")+
  `<div class="row" style="margin-top:8px"><input id="pt" placeholder="Қайда: мысалы Квартира"><input id="pa" type="number" inputmode="numeric" placeholder="Сома" style="width:96px;flex:none"></div>
  <div class="chips" style="margin-top:8px;flex-wrap:wrap">${sg.map(n=>`<button class="chip" data-n="${esc(n)}" onclick="$('#pt').value=this.dataset.n">${esc(n)}</button>`).join("")}</div>
  <button style="margin-top:8px;width:100%" onclick="planAdd()">Қосу</button></div>`}
const curPlan=()=>((S.income.find(i=>i.id===S.incOpen)||{}).plan||[]);
function planAdd(){const to=txt("pt"),a=num("pa");if(!to&&a<=0)return;planSave([...curPlan(),{id:nid(),to,amt:a,done:null}])}
const planUpd=(id,f,v)=>planSave(curPlan().map(p=>p.id===id?{...p,[f]:v}:p));
const planTog=(id,c)=>planSave(curPlan().map(p=>p.id===id?{...p,done:c?curM():null}:p));
const planDel=id=>planSave(curPlan().filter(p=>p.id!==id));
function addInc(){const n=txt("in"),a=num("ia"),d=num("id");if(!n||a<=0||d<1||d>31)return;w(db.collection("income").doc(nid()).set({name:n,amt:a,day:d}))}
function addBill(){const n=txt("bn"),a=num("ba");if(!n||a<=0)return;w(db.collection("bills").doc(nid()).set({name:n,amt:a}))}
function addExp(){const a=num("ea");if(a<=0)return;const t=stamp(),note=txt("en");S.at=null;S.ea="";S.en="";
  if(S.mode==="in"){const r={amt:a,note,t};if(S.acc)r.acc=S.acc;if(S.icat)r.icat=S.icat;if(S.isub)r.isub=S.isub;if(S.iitem)r.iitem=S.iitem;S.iitem=null;return w(db.collection("inflow").doc(nid()).set(r))}
  const r={cat:S.cat,amt:a,note,t};if(S.acc)r.acc=S.acc;if(S.sg)r.sub=S.sg;if(S.si)r.item=S.si;S.si=null;
  w(db.collection("expenses").doc(nid()).set(r))}
function setLim(i){const v=num("l"+i);if(v>0)w(db.collection("limits").doc("c"+i).set({amt:v}))}
function addDebt(){const t=$("#dty").value,n=txt("dn"),a=num("dt");if(!n||a<=0)return;const o={name:n,total:a,paid:0,type:t,note:txt("dc"),taken:txt("dd1"),due:txt("dd2")};
  if(t==="credit"||t==="inst"){o.months=num("dm");o.rate=num("dr");o.kind=$("#dk").value;o.pm=0;if(!o.months){alert("Ай санын жазыңыз");return}}
  w(db.collection("debts").doc(nid()).set(o))}
function payD(id,m){const d=S.debts.find(x=>x.id===id);if(!d)return;const a=m?mp(d):num("p"+id);if(a<=0)return;
  const u=m?{paid:d.paid+a,pm:(d.pm||0)+1}:{paid:d.paid+a};if(m?u.pm>=d.months:u.paid>=tp(d))u.paidDate=today();
  w(db.collection("debts").doc(id).update(u))}
const setDF=(id,f,v)=>w(db.collection("debts").doc(id).update({[f]:v}));
function dstat(d,L){const fd=s=>s.split("-").reverse().join(".");
  if(L<=0)return `<div class="pos" style="margin-top:6px">✓ Берілді${d.paidDate?" · "+fd(d.paidDate):""}</div>`;
  if(!d.due)return "";const n=Math.round((new Date(d.due)-new Date(today()))/864e5);
  return `<div class="${n<0?"neg":"mu"}" style="margin-top:6px">${n<0?"⚠ Мерзімі "+(-n)+" күнге өтті":n===0?"Бүгін беру керек":"Беруге "+n+" күн қалды"} · ${fd(d.due)}</div>`}
function addDep(){const b=txt("vb"),a=num("va"),r=num("vr");if(!b||a<=0)return;w(db.collection("deposits").doc(nid()).set({bank:b,amt:a,rate:r,date:txt("vd")}))}
function addShop(){const raw=txt("sn");if(!raw)return;const pq=parseQty(raw),n=pq.n,q=num("sq")||pq.q||1,p=num("sp")||prices()[skey(n)]||0;
  const r=db.collection("shop").doc(nid()).set({name:n,qty:q,price:p,cat:($("#sc").value!==""?Number($("#sc").value):guessCat(n)),done:false,day:today(),t:Date.now()});$("#sn").value="";$("#sq").value="";const e=$("#sp");e.value="";delete e.dataset.u;w(r)}
function tog(id,v){const s=S.shop.find(x=>x.id===id);if(!s)return;const u={done:v};
  if(v){u.day=today();u.t=Date.now();if(window.CUR_STORE&&CUR_STORE())u.store=CUR_STORE();if(!s.price){const p=prices()[skey(s.name)]||(window.EST_PRICE&&(EST_PRICE(s.name)||{}).p)||0;if(p)u.price=p}if(s.cat==null)u.cat=catOf(s)}
  w(Promise.all([db.collection("shop").doc(id).update(u),syncExp({...s,...u})]))}
function setBudget(){const v=num("bg");if(v>0)w(db.collection("fund").doc("main").set({budget:v}))}
function addLog(){const n=txt("fn"),a=num("fa");if(!n||a<=0)return;w(db.collection("fundlog").doc(nid()).set({note:n,amt:a,t:Date.now()}))}
function newMonth(){if(confirm("Барлық жазбаны өшіру керек пе?"))S.log.forEach(x=>del("fundlog",x.id))}
function addMine(){const n=txt("mn"),a=num("ma");if(!n)return;w(db.collection("data/users/"+uid).doc(nid()).set({note:n,amt:a}))}
