/* 2-пакет: қарызды жабу жоспары (Қар кесегі / Лавина), Капитал (активтер), Қауіпсіздік қоры, Мақсаттар.
   app.js-тегі S, db, w, fmt, esc, nid, num, txt, left, tp, mp, ty, myOwe, render жаһандық атауларын қолданады.
   Дерек: settings/debt {method, extra}, settings/cushion {months}, goals коллекциясы, deposits (kind, cushion өрістері). */
(function () {
  const MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const setting = id => (S.settings || []).find(x => x.id === id) || {};
  const saveSetting = (id, patch) => w(db.collection("settings").doc(id).set({ ...setting(id), ...patch, id: undefined }));
  const inMonths = n => { const d = new Date(); d.setMonth(d.getMonth() + n); return MONTHS[d.getMonth()] + " " + d.getFullYear() };
  const bar = (p, color) => `<div class="bar" style="margin:6px 0 4px"><i style="width:${Math.max(0, Math.min(100, p))}%;${color ? "background:" + color : ""}"></i></div>`;

  /* ---------- Қарызды жабу жоспары ---------- */
  const activeDebts = () => S.debts.filter(d => ty(d) !== "owed" && left(d) > 0);
  const minPay = d => d.months && (d.pm || 0) < d.months ? mp(d) : 0;
  // Айлық пайызды тек кестесі жоқ қарыздарға қосамыз: кестелі несиенің қалдығында пайыз бұрыннан бар
  const monthlyRate = d => d.months ? 0 : (d.rate || 0) / 1200;

  function order(list, method) {
    return [...list].sort((a, b) => method === "aval"
      ? ((b.rate || 0) - (a.rate || 0)) || (left(a) - left(b))
      : (left(a) - left(b)) || ((b.rate || 0) - (a.rate || 0)));
  }

  // Ай сайын: пайыз қосылады → әр қарызға ең аз төлем → артылған ақша кезектегі қарызға (жабылған қарыздың төлемі де соған өтеді)
  function simulate(list, method, extra) {
    const ds = order(list, method).map(d => ({ id: d.id, bal: left(d), r: monthlyRate(d), min: minPay(d) }));
    const budget = ds.reduce((s, d) => s + d.min, 0) + (extra || 0);
    if (!ds.length) return { months: 0, interest: 0, payoff: {} };
    if (budget <= 0) return null;
    const payoff = {}; let m = 0, interest = 0;
    while (ds.some(d => d.bal > 0.5) && m < 600) {
      m++;
      let pool = budget;
      ds.forEach(d => { if (d.bal <= 0.5) return; const i = d.bal * d.r; d.bal += i; interest += i });
      ds.forEach(d => { if (d.bal <= 0.5) return; const p = Math.min(d.min, d.bal, pool); d.bal -= p; pool -= p });
      for (const d of ds) { if (pool <= 0) break; if (d.bal <= 0.5) continue; const p = Math.min(d.bal, pool); d.bal -= p; pool -= p }
      ds.forEach(d => { if (d.bal <= 0.5 && !payoff[d.id]) payoff[d.id] = m });
    }
    return m >= 600 ? null : { months: m, interest, payoff };
  }

  window.DEBTPLAN = function () {
    const list = activeDebts();
    if (!list.length) return `<div class="card"><b>🎯 Жабу жоспары</b><div class="pos" style="margin-top:6px">Қарыз жоқ 🎉</div></div>`;
    const st = setting("debt"), method = st.method || "snow", extra = st.extra || 0;
    const sorted = order(list, method), sim = simulate(list, method, extra), other = simulate(list, method === "snow" ? "aval" : "snow", extra);
    const total = list.reduce((s, d) => s + left(d), 0), all = list.reduce((s, d) => s + tp(d), 0), paid = list.reduce((s, d) => s + (d.paid || 0), 0);
    const mins = list.reduce((s, d) => s + minPay(d), 0), noRate = list.every(d => !d.rate);
    const M = { snow: ["❄ Қар кесегі", "Ең кіші қалдықтан бастап жабасың. Әр жабылған қарыз — шабыт береді."], aval: ["🌊 Лавина", "Ең жоғары пайыздан бастап жабасың. Пайызға ең аз ақша кетеді."] };
    return `<div class="card"><b>🎯 Жабу жоспары</b>
      <div class="pills" style="margin:8px 0">${Object.entries(M).map(([k, v]) => `<button class="${method === k ? "" : "g"}" onclick="DEBTSET('method','${k}')">${v[0]}</button>`).join("")}</div>
      <div class="mu" style="font-size:13px">${M[method][1]} Қалғандарына тек ең аз төлемді төлей бер.</div>
      <div class="row sp it"><span>Жалпы қалдық</span><b class="neg">${fmt(total)}</b></div>
      <div class="row sp it"><span>Өтелді</span><b>${all ? Math.round(paid / all * 100) : 0}%</b></div>
      ${bar(all ? paid / all * 100 : 0, pcol(all ? paid / all : 0, true))}
      <div class="row sp it"><span>Айлық міндетті төлем</span><b>${fmt(mins)}</b></div>
      <label class="mu" style="display:block;font-size:13px;margin-top:8px">Айына қосымша қанша сала аласың?
        <input type="number" inputmode="numeric" value="${extra || ""}" placeholder="мысалы 20000" onchange="DEBTSET('extra',Math.max(0,Math.round(Number(this.value)||0)))" style="margin-top:4px"></label>
      <div style="margin-top:10px">${sorted.map((d, k) => {
        const p = tp(d) ? (d.paid || 0) / tp(d) * 100 : 0, pm = sim && sim.payoff[d.id];
        return `<div class="it"><div class="row sp"><span><b>${k + 1}.</b> ${esc(d.name)}${k === 0 ? ` <span class="tag">алдымен</span>` : ""}</span><b class="neg">${fmt(left(d))}</b></div>
          ${bar(p, pcol(p / 100, true))}
          <div class="row sp mu" style="font-size:12px"><span>${Math.round(p)}% өтелді${minPay(d) ? " · айына " + fmt(minPay(d)) : ""}</span><span>${pm ? "≈ " + inMonths(pm) : ""}</span></div>
          <div class="row" style="margin-top:4px;gap:6px"><span class="mu" style="font-size:12px;flex:none">Пайыз, %</span><input type="number" inputmode="decimal" value="${d.rate || ""}" placeholder="0" style="padding:5px 8px;font-size:13px;max-width:90px" onchange="w(db.collection('debts').doc('${d.id}').update({rate:Number(this.value)||0}))"></div></div>`;
      }).join("")}</div>
      ${sim ? `<div style="margin-top:10px;padding:12px;border-radius:12px;background:var(--ac2)">Барлық қарыздан шамамен <b>${sim.months} айда</b> құтыласың — <b>${inMonths(sim.months)}</b>.
        ${other && other.months !== sim.months ? `<div class="mu" style="font-size:13px;margin-top:4px">${method === "snow" ? "Лавина" : "Қар кесегі"} әдісімен: ${other.months} ай.</div>` : ""}
        ${sim.interest > 1 ? `<div class="mu" style="font-size:13px;margin-top:4px">Пайызға шамамен ${fmt(sim.interest)} кетеді${other && Math.abs(other.interest - sim.interest) > 1 ? ` (басқа әдіспен ${fmt(other.interest)})` : ""}.</div>` : ""}
        ${extra ? "" : `<div class="mu" style="font-size:13px;margin-top:4px">Айына қосымша сома қойсаң, мерзім қысқарады.</div>`}</div>`
        : `<div class="mu" style="margin-top:8px">Есептеу үшін айлық төлемі бар қарыз немесе «қосымша» сома керек.</div>`}
      ${noRate ? `<div class="mu" style="font-size:12px;margin-top:6px">Пайыздар енгізілмеген — екі әдіс бірдей кезек береді. Нақты пайызды жазсаң, Лавина дәлірек болады.</div>` : ""}
    </div>`;
  };
  window.DEBTSET = (k, v) => saveSetting("debt", { [k]: v });

  /* ---------- Капитал ---------- */
  const KINDS = { deposit: "🏦 Депозит", savings: "💳 Жинақ шот", cash: "💵 Қолма-қол", fx: "💱 Валюта", invest: "📈 Инвестиция", crypto: "🪙 Крипто", gold: "🥇 Алтын", property: "🏠 Мүлік", other: "📦 Басқа" };
  const kindOf = d => KINDS[d.kind] ? d.kind : "deposit";

  // Айлық шығын: соңғы 3 толық айдың жазылған шығыны мен міндетті төлемдердің (басты бет + несие) үлкені
  function monthlySpend() {
    const n = new Date(); let s = 0, c = 0;
    for (let k = 1; k <= 3; k++) {
      const a = new Date(n.getFullYear(), n.getMonth() - k, 1).getTime(), b = new Date(n.getFullYear(), n.getMonth() - k + 1, 1).getTime();
      const v = S.exp.filter(x => x.t >= a && x.t < b).reduce((q, x) => q + (x.amt || 0), 0);
      if (v > 0) { s += v; c++ }
    }
    const rec = c ? s / c : 0;
    const oblig = S.bills.reduce((q, x) => q + (x.amt || 0), 0) + activeDebts().reduce((q, d) => q + minPay(d), 0);
    return { v: Math.max(rec, oblig), rec, oblig };
  }

  function cushionCard() {
    const months = setting("cushion").months || 3, sp = monthlySpend(), target = sp.v * months;
    const saved = S.dep.filter(d => d.cushion).reduce((s, d) => s + (d.amt || 0), 0), covers = sp.v ? saved / sp.v : 0;
    return `<div class="card"><b>🛟 Қауіпсіздік қоры</b>
      <div class="mu" style="font-size:13px;margin-top:2px">Табыс тоқтап қалса, отбасыңды бірнеше ай асырайтын ақша. Жалдамалы жұмыста 3–6 ай, кәсіпкерге 9–12 ай ұсынылады.</div>
      <div class="pills" style="margin:8px 0">${[3, 6, 9, 12].map(m => `<button class="${months === m ? "" : "g"}" onclick="CAPSET('cushion','months',${m})">${m} ай</button>`).join("")}</div>
      <div class="row sp it"><span>Айлық шығын (шамамен)</span><b>${fmt(sp.v)}</b></div>
      <div class="row sp it"><span>Мақсат · ${months} ай</span><b>${fmt(target)}</b></div>
      <div class="row sp it"><span>Жиналды</span><b class="pos">${fmt(saved)}</b></div>
      ${bar(target ? saved / target * 100 : 0, pcol(target ? saved / target : 0, true))}
      <div class="mu" style="font-size:13px">${!saved ? "Төмендегі активтің қасына 🛟 белгісін қойсаң, ол қорға есептеледі."
        : saved >= target ? "✅ Қор толық жиналды!" : `Қазір <b>${covers.toFixed(1)} айға</b> жетеді. Мақсатқа дейін ${fmt(target - saved)} қалды.`}</div>
      <div class="mu" style="font-size:11px;margin-top:4px">Айлық шығын: соңғы 3 айдың жазылған шығыны (${fmt(sp.rec)}) мен міндетті төлемдердің (${fmt(sp.oblig)}) үлкені.</div>
    </div>`;
  }

  function goalsCard() {
    const goals = (S.goals || []).slice().sort((a, b) => (a.t || 0) - (b.t || 0)), today = new Date();
    return `<div class="card"><b>🎯 Мақсаттар</b>
      ${goals.length ? goals.map(g => {
        const p = g.target ? (g.saved || 0) / g.target * 100 : 0, rest = Math.max(0, (g.target || 0) - (g.saved || 0));
        let per = "";
        if (g.due && rest > 0) { const d = new Date(g.due); const m = (d.getFullYear() - today.getFullYear()) * 12 + d.getMonth() - today.getMonth(); per = m > 0 ? `айына ${fmt(rest / m)} салу керек · ${m} ай` : "мерзімі өтті"; }
        return `<div class="it"><div class="row sp"><span>${esc(g.e || "🎯")} <b>${esc(g.n)}</b></span><button class="x" onclick="GOALDEL('${g.id}')">✕</button></div>
          ${bar(p, pcol(p / 100, true))}
          <div class="row sp mu" style="font-size:12px"><span><b style="color:var(--tx)">${fmt(g.saved || 0)}</b> / ${fmt(g.target || 0)} · ${Math.round(p)}%</span><span>${g.due ? g.due.split("-").reverse().join(".") : ""}</span></div>
          ${p >= 100 ? `<div class="pos" style="font-size:13px">✅ Мақсатқа жеттің!</div>` : per ? `<div class="mu" style="font-size:12px">${per}</div>` : ""}
          <div class="row" style="margin-top:6px;gap:6px"><input id="ga_${g.id}" type="number" inputmode="numeric" placeholder="Сома" style="padding:6px 10px;font-size:14px"><button class="g" style="padding:6px 10px;font-size:14px;white-space:nowrap;flex:none" onclick="GOALADD('${g.id}',1)">+ Салдым</button><button class="g" style="padding:6px 10px;font-size:14px;white-space:nowrap;flex:none" onclick="GOALADD('${g.id}',-1)">− Алдым</button></div></div>`;
      }).join("") : `<div class="mu" style="margin-top:6px">Әзірге мақсат жоқ. Мысалы: пәтерге бастапқы жарна, демалыс, көлік.</div>`}
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)"><b style="font-size:14px">Жаңа мақсат</b>
        <div class="row" style="margin-top:6px"><input id="g_e" placeholder="🏠" style="width:56px;flex:none;text-align:center;font-size:20px"><input id="g_n" placeholder="Атауы (Бастапқы жарна)"></div>
        <div class="row" style="margin-top:6px"><input id="g_t" type="number" inputmode="numeric" placeholder="Керек сома"><input id="g_s" type="number" inputmode="numeric" placeholder="Қазір бар"></div>
        <label class="mu" style="display:block;font-size:12px;margin-top:6px">Қашанға дейін (міндетті емес)<input id="g_d" type="date"></label>
        <button style="width:100%;margin-top:8px" onclick="GOALNEW()">Мақсат қосу</button></div>
    </div>`;
  }

  function assetsCard() {
    const groups = {};
    S.dep.forEach(d => (groups[kindOf(d)] = groups[kindOf(d)] || []).push(d));
    return `<div class="card"><b>💼 Активтер</b>
      ${Object.keys(KINDS).filter(k => groups[k]).map(k => `<div class="mu" style="margin:10px 0 2px;font-size:13px">${KINDS[k]} · ${fmt(groups[k].reduce((s, d) => s + (d.amt || 0), 0))}</div>` +
        groups[k].map(d => `<div class="it"><div class="row sp"><b>${esc(d.bank || "—")}</b><span><b>${fmt(d.amt || 0)}</b> <button class="x" onclick="del('deposits','${d.id}')">✕</button></span></div>
          <div class="row sp mu" style="font-size:12px"><span>${d.rate ? d.rate + "% · жылына +" + fmt((d.amt || 0) * d.rate / 100) : ""}${d.date ? " · " + esc(d.date) : ""}</span>
          <label class="row" style="gap:4px;flex:none"><input type="checkbox" style="width:18px;height:18px" ${d.cushion ? "checked" : ""} onchange="w(db.collection('deposits').doc('${d.id}').update({cushion:this.checked}))">🛟 қор</label></div>
          <div class="row" style="margin-top:4px;gap:6px"><input type="number" inputmode="numeric" value="${d.amt || ""}" style="padding:5px 8px;font-size:13px" onchange="w(db.collection('deposits').doc('${d.id}').update({amt:Number(this.value)||0}))" title="Соманы жаңарту"><select style="padding:5px 8px;font-size:13px" onchange="w(db.collection('deposits').doc('${d.id}').update({kind:this.value}))">${Object.entries(KINDS).map(([kk, v]) => `<option value="${kk}" ${kindOf(d) === kk ? "selected" : ""}>${v}</option>`).join("")}</select></div></div>`).join("")).join("")
        || `<div class="mu" style="margin-top:6px">Әзірге актив жоқ.</div>`}
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)"><b style="font-size:14px">Жаңа актив</b>
        <select id="vk" style="margin-top:6px">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
        <input id="vb" placeholder="Атауы (Kaspi Депозит, доллар…)" style="margin-top:6px">
        <div class="row" style="margin-top:6px"><input id="va" type="number" inputmode="numeric" placeholder="Сомасы, ₸"><input id="vr" type="number" inputmode="decimal" placeholder="Пайыз % (жылдық)"></div>
        <input id="vd" type="date" style="margin-top:6px">
        <label class="row mu" style="gap:6px;margin-top:6px;font-size:13px"><input id="vc" type="checkbox" style="width:18px;height:18px">🛟 Қауіпсіздік қорына жатады</label>
        <button style="width:100%;margin-top:8px" onclick="ASSETNEW()">Актив қосу</button></div>
    </div>`;
  }

  window.CAPITAL = function () {
    const assets = S.dep.reduce((s, d) => s + (d.amt || 0), 0), yr = S.dep.reduce((s, d) => s + (d.amt || 0) * (d.rate || 0) / 100, 0);
    const owe = myOwe(), goals = (S.goals || []).reduce((s, g) => s + (g.saved || 0), 0), net = assets + goals - owe;
    return `<h1>Капитал</h1>
      <div class="card"><div class="mu">Таза капитал</div><div class="big ${net < 0 ? "neg" : "pos"}">${fmt(net)}</div>
        <div class="row sp it"><span>💼 Активтер</span><b>${fmt(assets)}</b></div>
        <div class="row sp it"><span>🎯 Мақсаттарға жиналды</span><b>${fmt(goals)}</b></div>
        <div class="row sp it"><span>💳 Қарыз қалдығы</span><b class="neg">−${fmt(owe)}</b></div>
        ${yr ? `<div class="row sp it"><span>Пайыздан табыс</span><b class="pos">+${fmt(yr / 12)} / ай</b></div>` : ""}
      </div>` + cushionCard() + goalsCard() + assetsCard();
  };

  window.CAPSET = (id, k, v) => saveSetting(id, { [k]: v });
  window.ASSETNEW = function () {
    const b = txt("vb"), a = num("va"); if (!b || a <= 0) return;
    const o = { bank: b, amt: a, rate: num("vr"), date: txt("vd"), kind: (document.getElementById("vk") || {}).value || "deposit" };
    if ((document.getElementById("vc") || {}).checked) o.cushion = true;
    w(db.collection("deposits").doc(nid()).set(o));
  };
  window.GOALNEW = function () {
    const n = txt("g_n"), t = num("g_t"); if (!n || t <= 0) return;
    w(db.collection("goals").doc("g" + nid()).set({ n, e: txt("g_e") || "🎯", target: t, saved: num("g_s"), due: txt("g_d"), t: Date.now() }));
  };
  window.GOALADD = function (id, sign) {
    const g = (S.goals || []).find(x => x.id === id), a = num("ga_" + id); if (!g || a <= 0) return;
    w(db.collection("goals").doc(id).update({ saved: Math.max(0, (g.saved || 0) + sign * a) }));
  };
  window.GOALDEL = id => { if (confirm("Бұл мақсатты өшіру керек пе?")) w(db.collection("goals").doc(id).delete()) };
  window.__debtSim = simulate;   // тексеру үшін
})();
