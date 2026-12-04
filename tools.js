/* 3-пакет: бюджет калькуляторы (Методика), табыс көзін % бойынша бөлу, жылдық шолу, Claude-қа айлық талдау мәтіні.
   app.js (S, db, w, fmt, esc, nid, curPlan, planSave, render) және report.js (REPORT_DATA, REPORT_LEVELS) атауларын қолданады. */
(function () {
  const setting = id => (S.settings || []).find(x => x.id === id) || {};
  const saveSetting = (id, patch) => w(db.collection("settings").doc(id).set({ ...setting(id), ...patch, id: undefined }));
  const sumBy = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);

  const RULES = {
    own: { n: "Өз бөлінісім", d: "Өзің қойған пайыз" },
    r503020: { n: "50 / 30 / 20", d: "Дұрыс жолдасың", p: [50, 30, 20] },
    r302050: { n: "30 / 20 / 50", d: "Қаржылық еркіндік", p: [30, 20, 50] }
  };
  const ownPct = () => { const c = setting("calc"); return [c.need ?? 65, c.want ?? 15, c.save ?? 20] };
  const pctOf = k => k === "own" ? ownPct() : RULES[k].p;
  const LABELS = [["🏠", "Тұрақты шығындар"], ["🎈", "Қалау (хотелки)"], ["💰", "Жинақ, инвестиция, қарыз"]];

  /* ---------- Бюджет калькуляторы ---------- */
  window.CALC = function () {
    const planned = sumBy(S.income, x => x.amt), c = setting("calc"), inc = c.income || planned;
    const own = ownPct(), ownSum = own[0] + own[1] + own[2];
    let now = null;
    try { const R = REPORT_DATA(-1); if (R.split && R.split.base) now = R.split.pct; } catch (_) {}
    const block = (k, pcts, editable) => `<div class="it">
      <div class="row sp"><b>${RULES[k].n}</b><span class="mu" style="font-size:12px">${RULES[k].d}</span></div>
      ${LABELS.map(([e, n], i) => `<div class="row sp" style="padding:4px 0;gap:8px">
        <span style="flex:1">${e} ${n}</span>
        ${editable ? `<input type="number" inputmode="numeric" value="${pcts[i]}" style="width:64px;flex:none;padding:5px 8px;text-align:right" onchange="CALCSET(${i},this.value)"><span class="mu" style="flex:none">%</span>` : `<span class="mu" style="flex:none">${pcts[i]}%</span>`}
        <b style="width:110px;text-align:right;flex:none">${fmt(inc * pcts[i] / 100)}</b></div>`).join("")}
      ${editable && ownSum !== 100 ? `<div class="neg" style="font-size:12px">Пайыздардың қосындысы ${ownSum}% — 100% болуы керек.</div>` : ""}</div>`;
    return `<div class="card"><b>🧮 Бюджет калькуляторы</b>
      <div class="mu" style="font-size:13px;margin-top:2px">Айлық табысты үш бөлікке бөледі. Табыс көздерінің қосындысы өзі қойылады, қаласаң өзгерт.</div>
      <label class="mu" style="display:block;font-size:12px;margin-top:8px">Айлық табыс, ₸
        <input type="number" inputmode="numeric" value="${inc || ""}" placeholder="мысалы 500000" onchange="CALCINC(this.value)"></label>
      ${now ? `<div class="mu" style="font-size:12px;margin-top:8px">Өткен айда сенде: 🏠 ${now.need}% · 🎈 ${now.want}% · 💰 ${now.save}%</div>` : ""}
      ${block("own", own, true)}${block("r503020", RULES.r503020.p)}${block("r302050", RULES.r302050.p)}
      <div class="mu" style="font-size:12px;margin-top:6px">Табыс көзінің жоспарын бір басумен толтыру үшін: Басты → табыс көзі → «% бойынша бөлу».</div>
    </div>`;
  };
  window.CALCSET = (i, v) => { const k = ["need", "want", "save"][i]; saveSetting("calc", { [k]: Math.max(0, Math.min(100, Math.round(Number(v) || 0))) }) };
  window.CALCINC = v => saveSetting("calc", { income: Math.max(0, Math.round(Number(v) || 0)) || null });

  /* ---------- Табыс көзін % бойынша бөлу ---------- */
  window.INCSPLIT_UI = function (x) {
    return `<div class="it"><b style="font-size:14px">⚡ % бойынша бөлу</b>
      <div class="mu" style="font-size:12px;margin:2px 0 6px">Осы табысты ережеге сай үш бөлікке бөліп, жоспарға қосады.</div>
      <div class="pills" style="margin:0">${Object.entries(RULES).map(([k, r]) => `<button class="g" style="padding:6px 12px;font-size:14px;white-space:nowrap" onclick="INCSPLIT('${k}')">${r.n}${k === "own" ? " (" + ownPct().join("/") + ")" : ""}</button>`).join("")}</div></div>`;
  };
  window.INCSPLIT = function (k) {
    const src = S.income.find(i => i.id === S.incOpen); if (!src) return;
    const p = pctOf(k), cur = curPlan();
    if (cur.length && !confirm("Бұрынғы жоспар өшіріліп, жаңасы қойылсын ба?\n«Болдырмау» бассаң, жаңа жолдар бұрынғысына қосылады.")) {
      planSave([...cur, ...p.map((v, i) => ({ id: nid(), to: LABELS[i][1], amt: Math.round(src.amt * v / 100), done: null }))]);
      return;
    }
    planSave(p.map((v, i) => ({ id: nid(), to: LABELS[i][1], amt: Math.round(src.amt * v / 100), done: null })));
  };

  /* ---------- Жылдық шолу ---------- */
  window.YEAR = function () {
    const n = new Date(), y = S.ry || n.getFullYear(), maxM = y === n.getFullYear() ? n.getMonth() : 11;
    const rows = [];
    for (let m = 0; m <= 11; m++) {
      const off = (y - n.getFullYear()) * 12 + m - n.getMonth(), R = REPORT_DATA(off);
      rows.push({ m, R, out: R.out, inn: R.inn, future: m > maxM });
    }
    const act = rows.filter(r => !r.future), tOut = sumBy(act, r => r.out), tIn = sumBy(act, r => r.inn);
    const withData = act.filter(r => r.out || r.inn), avg = withData.length ? tOut / withData.length : 0;
    const mx = Math.max(1, ...rows.map(r => Math.max(r.out, r.inn)));
    const S3 = ["Қаң", "Ақп", "Нау", "Сәу", "Мам", "Мау", "Шіл", "Там", "Қыр", "Қаз", "Қар", "Жел"];
    const byCat = {};
    act.forEach(r => r.R.exp.forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + (e.amt || 0) }));
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return `<div class="row sp card" style="padding:8px"><button class="g" onclick="S.ry=${y - 1};render()">‹</button><b style="font-size:18px">${y} жыл</b><button class="g" ${y >= n.getFullYear() ? "disabled" : ""} onclick="S.ry=${y + 1};render()">›</button></div>
      <div class="card"><div class="mu">Жыл бойы жұмсалды</div><div class="big">${fmt(tOut)}</div>
        <div class="row sp it"><span>Жазылған кіріс</span><b class="pos">+${fmt(tIn)}</b></div>
        <div class="row sp it"><span>Айырма</span><b class="${tIn - tOut < 0 ? "neg" : "pos"}">${fmt(tIn - tOut)}</b></div>
        <div class="row sp it"><span>Айына орташа шығын</span><b>${fmt(avg)}</b></div>
        ${tIn ? `<div class="row sp it"><span>Кірістің жұмсалған үлесі</span><b>${Math.round(tOut / tIn * 100)}%</b></div>` : ""}</div>
      <div class="card"><b>Айлар бойынша</b>
        <div style="display:flex;align-items:flex-end;gap:3px;height:140px;margin-top:12px">${rows.map(r => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;cursor:pointer;opacity:${r.future ? .35 : 1}" onclick="S.rmode='m';S.rm=${(y - n.getFullYear()) * 12 + r.m - n.getMonth()};render()">
          <div style="display:flex;gap:1px;align-items:flex-end;height:118px;width:100%;justify-content:center">
            <i style="display:block;width:48%;height:${r.out / mx * 100}%;min-height:${r.out ? 2 : 0}px;background:var(--ac);border-radius:3px 3px 0 0"></i>
            <i style="display:block;width:34%;height:${r.inn / mx * 100}%;min-height:${r.inn ? 2 : 0}px;background:#4dd0e1;border-radius:3px 3px 0 0"></i></div>
          <div style="font-size:10px;margin-top:3px;color:var(--mu)">${S3[r.m]}</div></div>`).join("")}</div>
        <div class="row mu" style="gap:14px;font-size:12px;margin-top:6px"><span style="color:var(--ac)">▮ шығын</span><span style="color:#4dd0e1">▮ кіріс</span><span>айды басып ашуға болады</span></div>
        <div style="margin-top:10px">${act.filter(r => r.out || r.inn).map(r => `<div class="row sp" style="font-size:14px;padding:4px 0;border-bottom:1px solid var(--bd)"><span>${r.R.MONTHS[r.m]}</span><span><b>${fmt(r.out)}</b>${r.inn ? ` <span class="pos" style="font-size:12px">+${fmt(r.inn)}</span>` : ""}</span></div>`).join("")}</div></div>
      ${cats.length ? `<div class="card"><b>Жыл бойы санаттар</b>${cats.map(([c, v]) => `<div class="row sp it"><span>${cat(Number(c))[0]} ${esc(cat(Number(c))[1])} <span class="mu" style="font-size:12px">${Math.round(v / tOut * 100)}%</span></span><b>${fmt(v)}</b></div>`).join("")}</div>` : ""}`;
  };

  /* ---------- Claude-қа айлық талдау мәтіні ---------- */
  function analysisText(off) {
    const R = REPORT_DATA(off), P = REPORT_DATA(off - 1), sp = R.split, L = REPORT_LEVELS[sp.li], M = R.MONTHS[R.M.m] + " " + R.M.y;
    const catLines = (D) => {
      const by = {};
      D.exp.forEach(e => { const k = cat(e.cat)[1]; (by[k] = by[k] || { v: 0, subs: {} }).v += e.amt || 0; if (e.sub) by[k].subs[e.sub] = (by[k].subs[e.sub] || 0) + (e.amt || 0) });
      return Object.entries(by).sort((a, b) => b[1].v - a[1].v).map(([k, o]) => `- ${k}: ${fmt(o.v)}` + (Object.keys(o.subs).length ? " (" + Object.entries(o.subs).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, v]) => s + " " + fmt(v)).join(", ") + ")" : "")).join("\n") || "- жазба жоқ";
    };
    const plans = S.lim.map(l => { const i = Number(l.id.slice(1)); const f = R.exp.filter(e => e.cat === i).reduce((s, e) => s + (e.amt || 0), 0); return `- ${cat(i)[1]}: жоспар ${fmt(l.amt)}, факт ${fmt(f)}` }).join("\n");
    const debts = S.debts.filter(d => (d.type || "my") !== "owed" && left(d) > 0).map(d => `- ${d.name}: қалдық ${fmt(left(d))}${d.months ? `, айына ${fmt(mp(d))}, ${(d.pm || 0)}/${d.months} төленді` : ""}${d.rate ? `, ${d.rate}%` : ""}`).join("\n") || "- жоқ";
    const assets = S.dep.reduce((s, d) => s + (d.amt || 0), 0), cushion = S.dep.filter(d => d.cushion).reduce((s, d) => s + (d.amt || 0), 0);
    const goals = (S.goals || []).map(g => `- ${g.n}: ${fmt(g.saved || 0)} / ${fmt(g.target || 0)}${g.due ? " (мерзімі " + g.due + ")" : ""}`).join("\n") || "- жоқ";
    return `Сен — отбасылық бюджет бойынша мейірімді, бірақ шыншыл кеңесшісің. Төменде біздің отбасының ${M} айындағы қаржы деректері (қосымшадан). Қазақ тілінде, қарапайым сөзбен жауап бер.

1. Не жақсы болды, не нашар болды — нақты сандармен.
2. Қай санатта ақша көп кетті, оның себебі не болуы мүмкін (ұрыспай, түсіністікпен).
3. Келесі айға 3–5 нақты қадам (қай санатқа қанша жоспар қою, қанша жинау).
4. Қарызды жабу мен қауіпсіздік қоры туралы кеңес.
5. Соңында бір сөйлеммен «айдың басты ойы» және тексеру тізімі: ☑ түзету · ☑ күшейту · ☑ енгізу.

=== ${M} ===
Табыс: ${sp.useFact ? "жазылған кіріс" : "жоспарлы табыс"} ${fmt(sp.base)} (өткен айда кіріс ${fmt(P.inn)})
Шығын (жазылған): ${fmt(R.out)} (өткен айда ${fmt(P.out)})
Бөлініс: тұрақты ${sp.pct.need}% · қалау ${sp.pct.want}% · жинақ пен қарыз ${sp.pct.save}%  (50/30/20 ережесімен салыстыр)
Міндетті төлемдер (басты бет): ${fmt(sp.bills)} · несие төлемдері: ${fmt(sp.debtPay)}
Деңгей: ${L.n} — ${L.t}

Санаттар бойынша шығын:
${catLines(R)}

Өткен ай (${P.MONTHS[P.M.m]}) санаттары:
${catLines(P)}
${plans ? "\nЖоспар/факт:\n" + plans + "\n" : ""}
Қарыздар:
${debts}

Капитал: активтер ${fmt(assets)}, оның қауіпсіздік қорында ${fmt(cushion)}
Мақсаттар:
${goals}`;
  }

  window.AICARD = function (off) {
    return `<div class="card"><b>🤖 Claude-дан айлық талдау</b>
      <div class="mu" style="font-size:13px;margin-top:2px">Осы айдың қорытындысын дайын сұрақпен бірге көшіреді. Claude-қа қойсаң, жеке талдау мен кеңес береді.</div>
      <button style="width:100%;margin-top:8px" onclick="AICOPY(${off})">📋 Талдау мәтінін көшіру</button>
      <div id="aist" class="mu" style="font-size:12px;margin-top:6px"></div></div>`;
  };
  window.AICOPY = async function (off) {
    const t = analysisText(off), st = document.getElementById("aist");
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true } catch (_) {
      try { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); ok = document.execCommand("copy"); a.remove() } catch (__) {}
    }
    if (st) st.textContent = ok ? "Көшірілді ✓ — енді Claude қосымшасын ашып, жапсыр (Paste)." : "Көшіру болмады.";
    if (!ok && navigator.share) { try { await navigator.share({ text: t }) } catch (_) {} }
  };
  window.__aiText = analysisText;   // тексеру үшін
})();
