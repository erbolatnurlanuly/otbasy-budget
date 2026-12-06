/* Банк карталары (шоттар), басты беттің жоғарғы бөлігі (ою / отбасылық сурет), «кім енгізді» белгісі.
   Шот: accounts коллекциясы {name, bank, owner, start, since, t}.
   Қалдық = start + кірістер(acc) − шығындар(acc), тек since уақытынан кейінгі жазбалар (бұрынғы выпискалар қалдықты бұзбауы үшін).
   Отбасылық сурет: settings/photo {img} (кішірейтілген JPEG). */
(function () {
  const BANKS = {
    kaspi: { n: "Kaspi Gold", g: "linear-gradient(135deg,#f14635 0%,#c4161c 100%)" },
    halyk: { n: "Halyk Bank", g: "linear-gradient(135deg,#16a06a 0%,#0a6b45 100%)" },
    jusan: { n: "Jusan", g: "linear-gradient(135deg,#ff8a3d 0%,#e2561c 100%)" },
    forte: { n: "ForteBank", g: "linear-gradient(135deg,#c2185b 0%,#7a0f3a 100%)" },
    freedom: { n: "Freedom", g: "linear-gradient(135deg,#3b3f46 0%,#16181c 100%)" },
    bcc: { n: "Банк ЦентрКредит", g: "linear-gradient(135deg,#2a7de1 0%,#1650a3 100%)" },
    cash: { n: "Қолма-қол", g: "linear-gradient(135deg,#caa24a 0%,#8a6a1f 100%)" },
    other: { n: "Басқа", g: "linear-gradient(135deg,#7b2d3b 0%,#3e1219 100%)" }
  };
  const ORN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='24' viewBox='0 0 64 24' fill='none' stroke='%23ffffff' stroke-opacity='.18' stroke-width='1.4' stroke-linecap='round'%3E%3Cpath d='M32 22C32 12 24 4 16 6C9 8 9 16 15 17C19 18 21 14 18 12'/%3E%3Cpath d='M32 22C32 12 40 4 48 6C55 8 55 16 49 17C45 18 43 14 46 12'/%3E%3C/svg%3E";
  const accs = () => (S.accs || []).slice().sort((a, b) => (a.t || 0) - (b.t || 0));
  const setting = id => (S.settings || []).find(x => x.id === id) || {};
  const bankOf = a => BANKS[a.bank] || BANKS.other;
  const members = () => (window.MEMBER_LIST ? MEMBER_LIST() : []);
  const memberIdx = id => members().findIndex(m => m.id === id);

  window.ACC_BAL = function (a) {
    const since = a.since || 0;
    const inn = S.inf.filter(x => x.acc === a.id && (x.t || 0) >= since).reduce((s, x) => s + (x.amt || 0), 0);
    const out = S.exp.filter(x => x.acc === a.id && (x.t || 0) >= since).reduce((s, x) => s + (x.amt || 0), 0);
    return (a.start || 0) + inn - out;
  };
  window.ACC_LIST = accs;
  window.ACC_NAME = id => { const a = accs().find(x => x.id === id); return a ? (a.name || bankOf(a).n) + (a.owner && window.MEMBER_NAME ? " · " + MEMBER_NAME(a.owner) : "") : "" };

  /* «Кім енгізді» белгісі */
  window.WHO = by => { if (!by || !window.MEMBER_NAME) return ""; const i = memberIdx(by); return `<span class="who${i === 1 ? " w2" : ""}">${esc(MEMBER_NAME(by))}</span>` };

  /* Әдепкі шот: соңғы таңдалғаны (осы құрылғыда) немесе менің бірінші картам */
  window.ACC_DEFAULT = function () {
    let last = null; try { last = localStorage.getItem("budget-last-acc") } catch (_) {}
    if (last && accs().some(a => a.id === last)) return last;
    const mine = accs().find(a => a.owner === uid && a.bank === "kaspi") || accs().find(a => a.owner === uid) || accs()[0];
    return mine ? mine.id : null;
  };
  window.ACC_REMEMBER = id => { try { if (id) localStorage.setItem("budget-last-acc", id) } catch (_) {} };

  /* Шот таңдау: шығын/кіріс формасында */
  window.ACC_PICKER = function () {
    const list = accs(); if (!list.length) return "";
    if (S.acc === undefined) S.acc = ACC_DEFAULT();
    return `<div class="mu" style="font-size:12px;margin:2px 0 6px">Қай картадан</div><div class="pills" style="margin-bottom:10px">
      ${list.map(a => `<button class="${S.acc === a.id ? "" : "g"}" style="padding:6px 12px;font-size:14px" onclick="S.acc=S.acc==='${a.id}'?null:'${a.id}';ACC_REMEMBER(S.acc);rr()">${esc(a.name || bankOf(a).n)}${a.owner && window.MEMBER_NAME ? " · " + esc(MEMBER_NAME(a.owner)) : ""}</button>`).join("")}</div>`;
  };
  window.ACC_SELECT = function (k, id, cur) {
    const list = accs(); if (!list.length) return "";
    return `<select style="margin-top:8px" onchange="upd('${k}','${id}','acc',this.value||null)"><option value="">💳 Карта таңдалмаған</option>${list.map(a => `<option value="${a.id}" ${cur === a.id ? "selected" : ""}>${esc(ACC_NAME(a.id))}</option>`).join("")}</select>`;
  };

  /* Басты беттің жоғарғы бөлігі */
  window.HOMEHEAD = function () {
    const list = accs(), photo = setting("photo").img;
    const n = new Date(), mo = x => { const d = new Date(x.t); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear() };
    const out = S.exp.filter(mo).reduce((s, x) => s + (x.amt || 0), 0), inn = S.inf.filter(mo).reduce((s, x) => s + (x.amt || 0), 0);
    const hero = `<div class="hero${photo ? " photo" : ""}"${photo ? ` style="background-image:url('${photo}')"` : ""}>
      ${photo ? "" : `<div class="band t"></div><div class="band b"></div><div style="position:absolute;inset:0;background:url(&quot;${ORN}&quot;) center/64px 24px"></div>`}
      <div class="t1">Отбасылық бюджет</div>
      <div class="t2">${esc((members().map(m => m.name).join(" & ")) || "Отбасы")}</div>
      <div class="t3">Осы ай: шығын ${fmt(out)}${inn ? " · кіріс +" + fmt(inn) : ""}</div>
    </div>`;
    // Apple Wallet сияқты: карталар бірінің үстіне бірі қабатталады, таңдалғаны алдыңғы жақта толық көрінеді
    const sel = list.some(a => a.id === S.wsel) ? S.wsel : (list[list.length - 1] || {}).id;
    const ordered = [...list.filter(a => a.id !== sel), ...list.filter(a => a.id === sel)];
    const STEP = 58, h = `calc((min(100vw, 560px) - 32px) / 1.586 + ${(ordered.length - 1) * STEP}px)`;
    const wallet = `<div class="wallet" style="height:${h}">${ordered.map((a, k) => {
      const b = bankOf(a), v = ACC_BAL(a), front = a.id === sel;
      return `<div class="bcard${front ? " front" : ""}" style="background:${b.g};top:${k * STEP}px;z-index:${k + 1}" onclick="${front ? `ACC_OPEN('${a.id}')` : `S.wsel='${a.id}';render()`}">
        <div class="row sp"><span class="bn">${esc(a.name || b.n)}</span><span class="bv">${fmt(v)}</span></div>
        <div class="row sp" style="align-items:flex-end"><span class="bo">${a.owner && window.MEMBER_NAME ? esc(MEMBER_NAME(a.owner)) : "Ортақ"}</span><span class="chipi"></span></div></div>`;
    }).join("")}</div>`;
    const addBtn = `<button class="g" style="width:100%;margin:${list.length ? "0" : "-2px"} 0 14px;padding:12px;border-radius:16px" onclick="ACC_OPEN('new')">＋ Карта қосу${list.length ? "" : ` <span style="font-weight:400;opacity:.8">— Kaspi, Halyk… қалдығын көру үшін</span>`}</button>`;
    return hero + (list.length ? wallet : "") + addBtn + (S.accOpen ? accSheet() : "");
  };

  /* Карта қосу / өзгерту терезесі */
  window.ACC_OPEN = id => { S.accOpen = id; render() };
  function accSheet() {
    const id = S.accOpen, a = id === "new" ? null : accs().find(x => x.id === id);
    if (id !== "new" && !a) { S.accOpen = null; return "" }
    const recent = a ? [...S.exp.filter(x => x.acc === a.id).map(x => ({ ...x, o: 1 })), ...S.inf.filter(x => x.acc === a.id).map(x => ({ ...x, o: 0 }))].sort((p, q) => q.t - p.t).slice(0, 8) : [];
    return `<div class="card" style="border-color:var(--gold)">
      <div class="row sp"><b>${a ? "Карта" : "Жаңа карта"}</b><button class="x" onclick="S.accOpen=null;render()">✕</button></div>
      <label class="mu" style="display:block;font-size:12px;margin-top:8px">Банк<select id="ac_b">${Object.entries(BANKS).map(([k, v]) => `<option value="${k}" ${(a ? a.bank : "kaspi") === k ? "selected" : ""}>${v.n}</option>`).join("")}</select></label>
      <label class="mu" style="display:block;font-size:12px;margin-top:8px">Атауы (міндетті емес)<input id="ac_n" value="${esc(a ? a.name || "" : "")}" placeholder="мысалы Kaspi Gold, Депозит"></label>
      <label class="mu" style="display:block;font-size:12px;margin-top:8px">Кімдікі<select id="ac_o">${members().map(m => `<option value="${m.id}" ${(a ? a.owner : uid) === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}<option value="" ${a && !a.owner ? "selected" : ""}>Ортақ</option></select></label>
      <label class="mu" style="display:block;font-size:12px;margin-top:8px">${a ? "Қазіргі нақты қалдық (түзету)" : "Қазіргі қалдық"}<input id="ac_v" type="number" inputmode="decimal" value="${a ? Math.round(ACC_BAL(a)) : ""}" placeholder="мысалы 125000"></label>
      <button style="width:100%;margin-top:10px" onclick="ACC_SAVE()">Сақтау</button>
      ${a ? `<div class="mu" style="font-size:12px;margin-top:8px">Шығын не кіріс жазғанда осы картаны таңдасаң, қалдық өзі өзгереді. Банктегі сомамен сәйкес келмесе, жоғарыға нақты қалдықты жазып, «Сақтау» бас.</div>
        ${recent.length ? `<div style="margin-top:10px">${recent.map(x => `<div class="row sp it"><span style="min-width:0">${esc(x.note || x.item || x.sub || (x.o ? cat(x.cat)[1] : "Кіріс"))} ${WHO(x.by)}<div class="mu" style="font-size:12px">${fdm(x.t)}</div></span><b class="${x.o ? "" : "pos"}" style="white-space:nowrap">${x.o ? "−" : "+"}${fmt(x.amt)}</b></div>`).join("")}</div>` : ""}
        <button class="x" style="width:100%;margin-top:8px;color:var(--rd)" onclick="ACC_DEL('${a.id}')">Картаны өшіру</button>` : ""}
    </div>`;
  }
  window.ACC_SAVE = function () {
    const id = S.accOpen, a = id === "new" ? null : accs().find(x => x.id === id);
    const bank = (document.getElementById("ac_b") || {}).value || "other", name = ((document.getElementById("ac_n") || {}).value || "").trim();
    const owner = (document.getElementById("ac_o") || {}).value || null, v = Math.round(Number((document.getElementById("ac_v") || {}).value) || 0);
    if (a) {
      const start = (a.start || 0) + (v - ACC_BAL(a));   // қалдықты түзету: бастапқы соманы ығыстырамыз
      S.accOpen = null; w(db.collection("accounts").doc(a.id).update({ bank, name, owner, start }));
    } else {
      const nid2 = "a" + nid(); S.accOpen = null;
      w(db.collection("accounts").doc(nid2).set({ bank, name, owner, start: v, since: Date.now(), t: Date.now() }));
    }
  };
  window.ACC_DEL = id => { if (confirm("Бұл картаны өшіру керек пе? Жазбалар өшпейді, тек карта жоғалады.")) { S.accOpen = null; w(db.collection("accounts").doc(id).delete()) } };

  /* Отбасылық сурет (Жеке бөлімі) */
  window.PHOTO_CARD = function () {
    const img = setting("photo").img;
    return `<div class="card"><b>🖼 Басты беттегі сурет</b>
      <div class="mu" style="font-size:13px;margin-top:2px">Отбасылық суретті қойсаң, басты беттің жоғарғы жағында тұрады. Қоймасаң — қазақы ою. Сурет екеуіңе де көрінеді.</div>
      ${img ? `<div style="margin-top:10px;height:120px;border-radius:14px;background:url('${img}') center/cover"></div>` : ""}
      <div class="row" style="margin-top:10px"><label class="g" style="flex:1;text-align:center;border-radius:14px;padding:11px;font-weight:650;cursor:pointer;background:var(--ac2);color:var(--ac)">${img ? "Суретті ауыстыру" : "Сурет таңдау"}<input type="file" accept="image/*" hidden onchange="PHOTO_PICK(this)"></label>
      ${img ? `<button class="g" style="flex:1" onclick="PHOTO_DEL()">Оюға қайту</button>` : ""}</div>
      <div id="phst" class="mu" style="font-size:12px;margin-top:6px"></div></div>`;
  };
  window.PHOTO_PICK = function (inp) {
    const f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
    const st = document.getElementById("phst"); if (st) st.textContent = "Дайындалып жатыр…";
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      const max = 1100, k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = .78, data = c.toDataURL("image/jpeg", q);
      while (data.length > 350000 && q > .4) { q -= .1; data = c.toDataURL("image/jpeg", q) }
      w(db.collection("settings").doc("photo").set({ img: data, t: Date.now() }));
    };
    im.onerror = () => { if (st) st.textContent = "Суретті ашу мүмкін болмады." };
    im.src = url;
  };
  window.PHOTO_DEL = () => { if (confirm("Суретті алып тастап, оюға қайтайық па?")) w(db.collection("settings").doc("photo").delete()) };
})();
