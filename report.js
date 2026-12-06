/* 📊 Айлық есеп: Бюджет → Есеп.
   app.js-тегі S, CATS, COL, fmt, esc, cat, render жаһандық атауларын қолданады. */
(function () {
  const MONTHS = ["Қаңтар", "Ақпан", "Наурыз", "Сәуір", "Мамыр", "Маусым", "Шілде", "Тамыз", "Қыркүйек", "Қазан", "Қараша", "Желтоқсан"];
  const SHORT = ["Қаң", "Ақп", "Нау", "Сәу", "Мам", "Мау", "Шіл", "Там", "Қыр", "Қаз", "Қар", "Жел"];

  function monthOf(offset) {
    const n = new Date(), d = new Date(n.getFullYear(), n.getMonth() + offset, 1);
    return { y: d.getFullYear(), m: d.getMonth(), start: d.getTime(), end: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() };
  }
  const inM = (t, M) => t >= M.start && t < M.end;
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;

  function change(cur, prev, lowerIsGood) {
    if (!prev && !cur) return "";
    if (!prev) return `<span class="mu">жаңа</span>`;
    const p = pct(cur, prev);
    if (p === 0) return `<span class="mu">өзгеріссіз</span>`;
    const up = p > 0, good = lowerIsGood ? !up : up;
    return `<span class="${good ? "pos" : "neg"}">${up ? "▲" : "▼"} ${Math.abs(p)}%</span>`;
  }

  // Санат ішіндегі түрлер: «Сүт өнімдері 5 000 ₸ (сүт 3 000 · айран 2 000)»
  function subRows(list) {
    const subs = {};
    list.forEach(e => {
      const k = e.sub || "Түрі көрсетілмеген";
      (subs[k] = subs[k] || { v: 0, items: {} }).v += e.amt || 0;
      if (e.item) subs[k].items[e.item] = (subs[k].items[e.item] || 0) + (e.amt || 0);
    });
    const arr = Object.entries(subs).sort((a, b) => b[1].v - a[1].v);
    if (!arr.length || (arr.length === 1 && arr[0][0] === "Түрі көрсетілмеген")) return "";
    return `<div style="margin:6px 0 0 10px;padding-left:10px;border-left:2px solid var(--bd)">${arr.map(([n, o]) => {
      const its = Object.entries(o.items).sort((a, b) => b[1] - a[1]);
      return `<div class="row sp" style="font-size:13px;padding:2px 0"><span class="${n === "Түрі көрсетілмеген" ? "mu" : ""}">${esc(n)}${its.length ? `<span class="mu" style="font-size:12px"> · ${its.slice(0, 4).map(([i, v]) => esc(i) + " " + fmt(v)).join(" · ")}</span>` : ""}</span><span style="white-space:nowrap">${fmt(o.v)}</span></div>`;
    }).join("")}</div>`;
  }

  // 🧭 Табысым неге кетті: тұрақты / қалау / жинақ-қарыз + қаржылық деңгей (1–4)
  const LEVELS = [
    { n: "1-деңгей", t: "Айлықтан айлыққа", min: 0, steps: ["Барлық шығынды санатымен жазып отыр — ақша қайда кететінін көресің.", "Табыс түскен күні оның кемінде 10%-ын бірден шетке қой.", "Қарыздарды ең кішісінен бастап жап, қалғандарына ең аз төлемді төле."] },
    { n: "2-деңгей", t: "Дұрыс жолдасың", min: 20, steps: ["3–6 айлық шығынға тең қауіпсіздік қорын жина.", "«Қалау» санаттарына айлық жоспар қой (Бюджет → Жоспар).", "Жинақ үлесін 20%-дан төмен түсірме, депозитке салып отыр."] },
    { n: "3-деңгей", t: "Капитал жинап жүрсің", min: 50, steps: ["Пассивті табыс көздерін көбейт: депозит, жалға беру, кәсіп.", "Тұрақты шығындарды қайта қарап, 10%-ын қысқартуға тырыс.", "Отбасының ұзақ мерзімді жоспарын жаса: үй, балалардың оқуы."] },
    { n: "4-деңгей", t: "Қаржылық еркіндік", min: 80, steps: ["Активтерді әртүрлі салаға бөл.", "Бюджетті жүргізуді тоқтатпа — жүйе жұмыс істей берсін.", "Отбасылық қаржы жоспарын жыл сайын жаңартып отыр."] }
  ];
  // Табыстың тұрақты / қалау / жинақ бөлінісі (айлық есеп, калькулятор, талдау мәтіні қолданады)
  function computeSplit(cur) {
    const g = { need: 0, want: 0, save: 0 };
    cur.exp.forEach(x => { g[CGROUP(x.cat)] += x.amt || 0 });
    const planned = sum(S.income, x => x.amt || 0), useFact = cur.inn > 0, base = useFact ? cur.inn : planned;
    // Міндетті төлемдер шығын ретінде жазылмауы мүмкін: басты беттегі «Тұрақты шығындар» мен
    // несие/бөліп төлеудің айлық төлемін де ескереміз (екі рет санамау үшін — үлкенін аламыз).
    const bills = sum(S.bills, x => x.amt || 0);
    const debtPay = typeof mp === "function" ? sum(S.debts.filter(d => d.months && (d.pm || 0) < d.months), d => mp(d)) : 0;
    const addNeed = Math.max(0, bills - g.need), addSave = Math.max(0, debtPay - g.save);
    g.need += addNeed; g.save += addSave;
    const rest = base - g.need - g.want - g.save, saved = g.save + Math.max(0, rest);
    const P = v => base ? Math.round(v / base * 100) : 0;
    const sp = rest < 0 ? 0 : P(saved);
    let li = 0; LEVELS.forEach((L, k) => { if (sp >= L.min) li = k });
    return { g, base, useFact, bills, debtPay, addNeed, addSave, rest, saved, P, sp, li, pct: { need: P(g.need), want: P(g.want), save: sp } };
  }
  window.REPORT_DATA = off => { const M = monthOf(off); return { M, ...data(M), split: computeSplit(data(M)), MONTHS } };
  window.REPORT_LEVELS = LEVELS;

  function whereCard(cur, off) {
    if (!window.GROUPS || !window.CGROUP) return "";
    const { g, base, useFact, bills, debtPay, addNeed, addSave, rest, saved, P, sp } = computeSplit(cur);
    if (!base) return `<div class="card"><b>🧭 Табысым неге кетті</b><div class="mu" style="margin-top:6px">Табыс енгізілмеген. Басты бетте табыс көздерін қосса, мұнда бөлінісі көрінеді.</div></div>`;
    let li = 0; LEVELS.forEach((L, k) => { if (sp >= L.min) li = k });
    const L = LEVELS[li], next = LEVELS[li + 1];
    const parts = [["need", g.need], ["want", g.want], ["save", saved]].filter(p => p[1] > 0);
    const tot = Math.max(base, g.need + g.want + saved);
    const ruleTxt = { need: 50, want: 30, save: 20 };
    return `<div class="card"><b>🧭 Табысым неге кетті</b>
      <div class="mu" style="font-size:12px;margin-top:2px">${useFact ? "Жазылған кіріс" : "Жоспарлы табыс"} ${fmt(base)} бойынша${off === 0 ? " · ай әлі біткен жоқ" : ""}</div>
      <div style="display:flex;height:16px;border-radius:8px;overflow:hidden;margin:10px 0 8px;background:var(--ac2)">
        ${parts.map(([k, v]) => `<i style="display:block;width:${v / tot * 100}%;background:${GROUPS[k].c}"></i>`).join("")}
      </div>
      ${[["need", g.need], ["want", g.want], ["save", saved]].map(([k, v]) => `<div class="row sp it"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${GROUPS[k].c};margin-right:6px"></i>${GROUPS[k].e} ${GROUPS[k].n}<div class="mu" style="font-size:12px;margin-left:16px">50/30/20 бойынша ${ruleTxt[k]}%</div></span><span style="text-align:right;white-space:nowrap"><b>${P(v)}%</b><div class="mu" style="font-size:12px">${fmt(v)}</div></span></div>`).join("")}
      ${addNeed || addSave ? `<div class="mu" style="font-size:12px;margin-top:4px">${addNeed ? `«Тұрақты» ішінде басты беттегі міндетті шығындар (${fmt(bills)}) есептелді. ` : ""}${addSave ? `«Жинақ, қарыз» ішінде несие мен бөліп төлеудің айлық төлемі (${fmt(debtPay)}) бар.` : ""}</div>` : ""}
      ${rest < 0 ? `<div class="neg" style="margin-top:6px">⚠ Шығын табыстан ${fmt(-rest)} асып кетті.</div>` : `<div class="mu" style="font-size:12px;margin-top:4px">Жұмсалмай қалған ${fmt(rest)} жинаққа есептелді${off === 0 ? " (ай біткенде азаюы мүмкін)" : ""}.</div>`}
      <div style="margin-top:12px;padding:12px;border-radius:12px;background:var(--ac2)">
        <div class="row sp"><b>${L.n}: ${L.t}</b><span class="mu">жинақ ${sp}%</span></div>
        <div style="display:flex;gap:4px;margin:8px 0">${LEVELS.map((x, k) => `<i style="flex:1;height:6px;border-radius:3px;background:${k <= li ? "var(--ac)" : "var(--bd)"}"></i>`).join("")}</div>
        ${next ? `<div style="font-size:14px">${next.n}ге өту үшін жинақ үлесі <b>${next.min}%</b> болуы керек: айына тағы шамамен <b>${fmt(Math.max(0, next.min / 100 * base - saved))}</b>.</div>` : `<div style="font-size:14px">Ең жоғары деңгейдесің — осылай жалғастыр.</div>`}
        <div class="mu" style="font-size:12px;margin:8px 0 2px">Келесі қадамдар:</div>
        ${L.steps.map((s, k) => `<div style="font-size:14px;padding:2px 0">${k + 1}. ${s}</div>`).join("")}
      </div>
    </div>`;
  }

  // 💰 Табыс қайдан түсті: жазылған кірістер санат бойынша + табыс көздерінің жоспары
  function incomeCard(inf, pinf) {
    if (!window.ITAX) return "";
    const group = list => {
      const g = {};
      list.forEach(x => { const k = x.icat || "_"; (g[k] = g[k] || { v: 0, subs: {} }).v += x.amt || 0; if (x.isub) g[k].subs[x.isub] = (g[k].subs[x.isub] || 0) + (x.amt || 0) });
      return g;
    };
    const name = k => { const c = ICAT(k); return c ? c.e + " " + esc(c.n) : "💰 Санатсыз" };
    const cur = group(inf), prev = group(pinf), tot = sum(inf, x => x.amt || 0);
    const rows = Object.entries(cur).sort((a, b) => b[1].v - a[1].v);
    const planned = group(S.income.map(s => ({ icat: s.icat, isub: s.isub, amt: s.amt }))), ptot = sum(S.income, s => s.amt || 0);
    const prow = Object.entries(planned).sort((a, b) => b[1].v - a[1].v);
    const subsHtml = subs => { const a = Object.entries(subs).sort((x, y) => y[1] - x[1]); return a.length ? `<div style="margin:4px 0 0 10px;padding-left:10px;border-left:2px solid var(--bd)">${a.map(([n, v]) => `<div class="row sp" style="font-size:13px;padding:2px 0"><span>${esc(n)}</span><span>${fmt(v)}</span></div>`).join("")}</div>` : "" };
    return `<div class="card"><b>💰 Табыс қайдан түсті</b>
      ${rows.length ? rows.map(([k, o]) => `<div class="it"><div class="row sp"><span>${name(k)} <span class="mu" style="font-size:12px">${tot ? Math.round(o.v / tot * 100) : 0}%</span></span><b class="pos">+${fmt(o.v)}</b></div>
          <div class="bar" style="margin:6px 0 2px"><i style="width:${tot ? o.v / tot * 100 : 0}%;background:#4dd0e1"></i></div>
          <div class="row mu" style="font-size:12px;justify-content:flex-end">${change(o.v, (prev[k] || {}).v || 0, false)}</div>${subsHtml(o.subs)}</div>`).join("")
        : `<div class="mu" style="margin-top:6px">Бұл айда кіріс жазылмаған. «Шығындар» бөлімінде «Кіріс» батырмасымен қосуға болады.</div>`}
      ${ptot ? `<div class="mu" style="margin:12px 0 4px">Табыс көздері бойынша (айлық жоспар · ${fmt(ptot)})</div>
        ${prow.map(([k, o]) => `<div class="row sp" style="font-size:14px;padding:3px 0"><span>${name(k)}</span><span>${fmt(o.v)} <span class="mu" style="font-size:12px">${Math.round(o.v / ptot * 100)}%</span></span></div>`).join("")}
        ${planned._ ? `<div class="mu" style="font-size:12px;margin-top:4px">Басты беттегі табыс көзін ашып, санатын таңдасаң, мұнда бөлініп көрінеді.</div>` : ""}` : ""}
    </div>`;
  }

  function data(M) {
    const who = x => !S.rp || x.by === S.rp;   // жеке көрініс: тек сол адам енгізген жазбалар
    const exp = S.exp.filter(x => inM(x.t, M) && who(x)), inf = S.inf.filter(x => inM(x.t, M) && who(x));
    const byCat = CATS.map((c, i) => sum(exp.filter(x => x.cat === i), x => x.amt || 0));
    return { exp, inf, byCat, out: sum(exp, x => x.amt || 0), inn: sum(inf, x => x.amt || 0) };
  }

  window.REPORT = function () {
    const mode = S.rmode || "m";
    const modePills = `<div class="pills" style="margin-bottom:10px"><button class="${mode === "m" ? "" : "g"}" onclick="S.rmode='m';render()">Ай</button><button class="${mode === "y" ? "" : "g"}" onclick="S.rmode='y';render()">Жыл</button></div>`;
    const people = window.MEMBER_LIST ? MEMBER_LIST() : [];
    const personPills = people.length > 1 ? `<div class="pills" style="margin-bottom:10px"><button class="${S.rp ? "g" : ""}" onclick="S.rp=null;render()">Барлығы</button>${people.map(p => `<button class="${S.rp === p.id ? "" : "g"}" onclick="S.rp='${p.id}';render()">${esc(p.name)}</button>`).join("")}</div>` : "";
    if (mode === "y" && window.YEAR) return modePills + personPills + YEAR();
    return modePills + personPills + REPORT_MONTH();
  };
  function REPORT_MONTH() {
    const off = S.rm || 0, M = monthOf(off), P = monthOf(off - 1), cur = data(M), prev = data(P);
    const now = Date.now(), dim = new Date(M.y, M.m + 1, 0).getDate();
    const daysPassed = off === 0 ? new Date().getDate() : dim;
    const planned = sum(S.income, x => x.amt || 0);
    const diff = cur.inn - cur.out;

    // Күндер
    const perDay = {};
    cur.exp.forEach(x => { const d = new Date(x.t).getDate(); perDay[d] = (perDay[d] || 0) + (x.amt || 0) });
    const topDay = Object.entries(perDay).sort((a, b) => b[1] - a[1])[0];

    // Санаттар
    const lim = i => (S.lim.find(x => x.id === "c" + i) || {}).amt || 0;
    const cats = CATS.map((c, i) => ({ i, c, v: cur.byCat[i], pv: prev.byCat[i] || 0, l: lim(i) })).filter(x => x.v > 0 || x.pv > 0).sort((a, b) => b.v - a.v);
    const maxCat = Math.max(1, ...cats.map(x => x.v));

    // Орындар (атауы бойынша)
    const places = {};
    cur.exp.forEach(x => {
      const n = String(x.note || "").trim(); if (!n) return;
      const k = n.toLowerCase();
      (places[k] = places[k] || { n, v: 0, c: 0 }); places[k].v += x.amt || 0; places[k].c++;
    });
    const topPlaces = Object.values(places).sort((a, b) => b.v - a.v).slice(0, 7);

    // Кім қосты
    const who = {};
    cur.exp.forEach(x => { if (!x.by) return; (who[x.by] = who[x.by] || { v: 0, c: 0 }); who[x.by].v += x.amt || 0; who[x.by].c++ });
    const whoList = Object.entries(who).map(([id, o]) => ({ name: window.MEMBER_NAME ? MEMBER_NAME(id) : "—", ...o })).sort((a, b) => b.v - a.v);

    // 6 ай
    const trend = [];
    for (let k = 5; k >= 0; k--) { const T = monthOf(off - k), d = data(T); trend.push({ T, out: d.out, inn: d.inn }) }
    const tMax = Math.max(1, ...trend.map(x => Math.max(x.out, x.inn)));

    // Қорытынды ойлар
    const tips = [];
    if (cats[0] && cur.out) tips.push(`Ең көп ақша <b>${cats[0].c[0]} ${esc(cats[0].c[1])}</b> санатына кетті: ${fmt(cats[0].v)} (${Math.round(cats[0].v / cur.out * 100)}%).`);
    const grew = cats.filter(x => x.pv > 0 && x.v > x.pv).sort((a, b) => (b.v - b.pv) - (a.v - a.pv))[0];
    if (grew) tips.push(`<b>${grew.c[0]} ${esc(grew.c[1])}</b> өткен айдан ${fmt(grew.v - grew.pv)} көп.`);
    const over = cats.filter(x => x.l && x.v > x.l);
    if (over.length) tips.push(`Жоспардан асқан: ${over.map(x => `${x.c[0]} ${esc(x.c[1])} (+${fmt(x.v - x.l)})`).join(", ")}.`);
    if (off === 0 && cur.out && daysPassed < dim) tips.push(`Осы қарқынмен ай соңына дейін шамамен <b>${fmt(cur.out / daysPassed * dim)}</b> жұмсалады.`);
    if (planned && cur.out) tips.push(`Жоспарланған табыстың (${fmt(planned)}) <b>${Math.round(cur.out / planned * 100)}%</b>-ы жұмсалды.`);

    return `<div class="row sp card" style="padding:8px">
        <button class="g" onclick="S.rm=(S.rm||0)-1;render()">‹</button>
        <b style="font-size:18px">${MONTHS[M.m]} ${M.y}</b>
        <button class="g" ${off >= 0 ? "disabled" : ""} onclick="S.rm=Math.min(0,(S.rm||0)+1);render()">›</button></div>

      <div class="card">
        <div class="mu">Жұмсалды</div><div class="big">${fmt(cur.out)}</div>
        <div class="mu" style="margin-top:2px">Өткен аймен (${MONTHS[P.m]}): ${change(cur.out, prev.out, true)} ${prev.out ? `<span class="mu">· ${fmt(prev.out)}</span>` : ""}</div>
        <div class="row sp it" style="margin-top:6px"><span>Түскен кіріс (жазылған)</span><b class="pos">+${fmt(cur.inn)}</b></div>
        <div class="row sp it"><span>Айырма</span><b class="${diff < 0 ? "neg" : "pos"}">${fmt(diff)}</b></div>
        <div class="row sp it"><span>Күніне орташа</span><b>${fmt(cur.out / Math.max(1, daysPassed))}</b></div>
        <div class="row sp it"><span>Операция саны</span><b>${cur.exp.length}</b></div>
        ${topDay ? `<div class="row sp it"><span>Ең көп жұмсалған күн</span><b>${String(topDay[0]).padStart(2, "0")}.${String(M.m + 1).padStart(2, "0")} · ${fmt(topDay[1])}</b></div>` : ""}
      </div>

      ${S.rp ? `<div class="card mu" style="font-size:13px">👤 Жеке көрініс: тек <b style="color:var(--tx)">${esc(MEMBER_NAME(S.rp))}</b> енгізген шығын мен кіріс. Отбасылық бөлініс пен деңгей «Барлығы» көрінісінде.</div>` : whereCard(cur, off)}

      ${incomeCard(cur.inf, prev.inf)}

      ${tips.length ? `<div class="card"><b>💡 Қысқаша</b>${tips.map(t => `<div class="it" style="font-size:15px">${t}</div>`).join("")}</div>` : ""}

      <div class="card"><b>Санаттар бойынша</b>
        ${cats.length ? cats.map(x => `<div class="it">
          <div class="row sp"><span>${x.c[0]} ${esc(x.c[1])} <span class="mu" style="font-size:12px">${cur.out ? Math.round(x.v / cur.out * 100) : 0}%</span></span><b>${fmt(x.v)}</b></div>
          <div class="bar" style="margin:6px 0 4px"><i style="width:${x.v / maxCat * 100}%;background:${x.l && x.v > x.l ? "var(--rd)" : COL[x.i % COL.length]}"></i></div>
          <div class="row sp mu" style="font-size:12px"><span>${x.l ? `Жоспар ${fmt(x.l)} · ${Math.round(x.v / x.l * 100)}%` : ""}</span><span>${change(x.v, x.pv, true)}${x.pv ? ` · бұрын ${fmt(x.pv)}` : ""}</span></div>
          ${subRows(cur.exp.filter(e => e.cat === x.i))}</div>`).join("")
          : '<div class="mu" style="margin-top:6px">Бұл айда шығын жазылмаған.</div>'}
      </div>

      ${topPlaces.length ? `<div class="card"><b>Ең көп ақша кеткен орындар</b>${topPlaces.map((p, i) => `<div class="row sp it"><span style="min-width:0;overflow-wrap:anywhere"><span class="mu">${i + 1}.</span> ${esc(p.n)} <span class="mu" style="font-size:12px">×${p.c}</span></span><b style="white-space:nowrap">${fmt(p.v)}</b></div>`).join("")}</div>` : ""}

      ${whoList.length ? `<div class="card"><b>Кім жазды</b>${whoList.map(w => `<div class="row sp it"><span>👤 ${esc(w.name)} <span class="mu" style="font-size:12px">${w.c} жазба</span></span><b>${fmt(w.v)}</b></div>`).join("")}<div class="mu" style="font-size:12px;margin-top:4px">29 қарашадан бастап жазылғандар ғана есептеледі.</div></div>` : ""}

      <div class="card"><b>Соңғы 6 ай</b>
        <div style="display:flex;align-items:flex-end;gap:6px;height:150px;margin-top:12px">
          ${trend.map((t, k) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;cursor:pointer" onclick="S.rm=${off - 5 + k};render()">
            <div style="font-size:10px;color:var(--mu);margin-bottom:2px">${t.out ? Math.round(t.out / 1000) + "k" : ""}</div>
            <div style="display:flex;gap:2px;align-items:flex-end;height:110px;width:100%;justify-content:center">
              <i style="display:block;width:45%;height:${t.out / tMax * 100}%;min-height:${t.out ? 2 : 0}px;border-radius:4px 4px 0 0;background:${k === 5 ? "var(--ac)" : "var(--mu)"};opacity:${k === 5 ? 1 : .55}"></i>
              <i style="display:block;width:30%;height:${t.inn / tMax * 100}%;min-height:${t.inn ? 2 : 0}px;border-radius:4px 4px 0 0;background:#4dd0e1;opacity:.8"></i>
            </div>
            <div style="font-size:11px;margin-top:4px;${k === 5 ? "font-weight:700" : "color:var(--mu)"}">${SHORT[t.T.m]}</div></div>`).join("")}
        </div>
        <div class="row mu" style="gap:14px;font-size:12px;margin-top:8px"><span>▮ шығын</span><span style="color:#4dd0e1">▮ кіріс</span><span>Айды басып ашуға болады</span></div>
      </div>
      ${window.AICARD ? AICARD(off) : ""}`;
  }
})();
