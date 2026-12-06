/* 💹 Бағалар: ресми апталық бағалар (stat.gov.kz, Астана) + өз сатып алуларымыздағы бағалар + дүкендер.
   Ресми дерек public.prices_official кестесінде (сервер функциясы stat-prices әр жұма сайын толтырады). */
(function () {
  const CITY = "Астана";
  window.STORES = ["Magnum", "Small", "SPAR", "Galmart", "Anvar", "Toimart", "Fix Price", "Metro", "Астықжан", "Вкусная корзинка", "Arbuz.kz", "Airba Fresh", "Базар", "Басқа"];
  // Ресми тауар атауы (басы) → каталогтағы атау, өлшем бірлігі
  const OFFMAP = [
    ["Рис шлифованный", "Күріш", "кг"], ["Крупа гречневая", "Гречка", "кг"], ["Мука пшеничная", "Ұн", "кг"], ["Хлеб пшеничный", "Нан", "кг"], ["Рожки", "Макарон", "кг"],
    ["Говядина с костями", "Сиыр еті", "кг"], ["Говядина бескостная", "Сиыр еті (сүйексіз)", "кг"], ["Конина", "Жылқы еті", "кг"], ["Баранина", "Қой еті", "кг"],
    ["Куры", "Тауық", "кг"], ["Мясо кур", "Тауық сирағы", "кг"], ["Мясной фарш", "Фарш", "кг"], ["Рыба свежая", "Балық", "кг"],
    ["Молоко", "Сүт", "л"], ["Сыр твердый", "Сыр", "кг"], ["Творог", "Сүзбе", "кг"], ["Сметана", "Қаймақ", "кг"], ["Кефир", "Кефир", "л"],
    ["Яйца", "Жұмыртқа", "10 дана"], ["Масло подсолнечное", "Өсімдік майы", "л"], ["Масло сливочное", "Сары май", "кг"],
    ["Яблоки", "Алма", "кг"], ["Капуста", "Қырыққабат", "кг"], ["Огурцы", "Қияр", "кг"], ["Помидоры", "Қызанақ", "кг"], ["Лук", "Пияз", "кг"],
    ["Морковь", "Сәбіз", "кг"], ["Картофель", "Картоп", "кг"], ["Сахар", "Қант", "кг"], ["Соль", "Тұз", "кг"], ["Чай черный", "Қара шай", "кг"]
  ];
  const key = s => String(s || "").trim().toLowerCase();
  let OFF = null, loading = false;   // { name → {price, unit, week, prev, prevWeek, old, oldWeek, hist:[...]} }
  let WEEKS = [];

  async function load() {
    if (loading || OFF || !window.SB) return; loading = true;
    try {
      const since = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
      const { data, error } = await SB.from("prices_official").select("week,item,price").eq("city", CITY).gte("week", since).order("week", { ascending: false }).limit(2000);
      if (error) throw error;
      const map = {}; WEEKS = [...new Set(data.map(r => r.week))].sort().reverse();
      for (const [src, name, unit] of OFFMAP) {
        const rows = data.filter(r => r.item.startsWith(src)).sort((a, b) => b.week.localeCompare(a.week));
        if (!rows.length) continue;
        const h = rows.map(r => ({ w: r.week, p: Number(r.price) }));
        map[key(name)] = { name, unit, price: h[0].p, week: h[0].w, prev: h[1] ? h[1].p : null, old: h[h.length - 1].p, oldWeek: h[h.length - 1].w, hist: h };
      }
      OFF = map;
      window.render && render();
    } catch (e) { console.warn("prices", e); OFF = {} }
    loading = false;
  }
  window.OFF_PRICE = n => { if (!OFF) load(); return OFF ? OFF[key(n)] || null : null };
  window.OFF_LOAD = load;

  /* Өз бағаларымыз: алынған тауарлардан (дүкенімен) */
  function ownHist(n) {
    return S.shop.filter(s => s.done && s.price > 0 && key(s.name) === key(n)).map(s => ({ p: s.price, store: s.store || "", t: s.t || 0 })).sort((a, b) => b.t - a.t);
  }
  window.OWN_PRICE = (n, store) => { const h = ownHist(n); return (store && h.find(x => x.store === store)) || h[0] || null };
  // Себет пен тауар үшін болжамды баға: алдымен өз бағамыз (осы дүкенде), болмаса ресми орташа
  window.EST_PRICE = n => { const o = OWN_PRICE(n, CUR_STORE()); if (o) return { p: o.p, src: "own", store: o.store }; const f = OFF_PRICE(n); return f ? { p: f.price, src: "off", unit: f.unit } : null };

  /* Қай дүкендемін */
  window.CUR_STORE = () => { if (S.store !== undefined) return S.store; try { S.store = localStorage.getItem("budget-store") || "" } catch (_) { S.store = "" } return S.store };
  window.SET_STORE = v => { S.store = S.store === v ? "" : v; try { localStorage.setItem("budget-store", S.store) } catch (_) {} render() };
  window.STORE_PICKER = () => `<div class="mu" style="font-size:12px;margin:0 2px 6px">Қай дүкендесің?</div><div class="pills" style="margin-bottom:12px">${STORES.map(s => `<button class="${CUR_STORE() === s ? "" : "g"}" onclick="SET_STORE('${s}')">${esc(s)}</button>`).join("")}</div>`;

  const chg = (now, before) => { if (before == null || !before) return null; const d = now - before; return { d, pct: Math.round(d / before * 1000) / 10 } };
  const arrow = c => !c || !c.d ? `<span class="mu">өзгермеді</span>` : `<span class="${c.d > 0 ? "neg" : "pos"}" style="white-space:nowrap">${c.d > 0 ? "▲" : "▼"} ${fmt(Math.abs(c.d))} (${c.d > 0 ? "+" : "−"}${Math.abs(c.pct)}%)</span>`;
  const fdate = w => w ? w.split("-").reverse().join(".") : "";

  /* 💹 «Баға» беті */
  window.PRICES_VIEW = function () {
    if (!OFF) { load(); return `<div class="card mu" style="text-align:center;padding:24px">Бағалар жүктеліп жатыр…</div>` }
    const mode = S.pmode || "week";
    const list = Object.values(OFF).map(o => ({ ...o, c: chg(o.price, mode === "week" ? o.prev : o.old), e: (CAT_FIND(o.name) || CAT_FIND(o.name.split(" (")[0]) || {}).e || "🛒" }));
    const up = list.filter(x => x.c && x.c.d > 0).sort((a, b) => b.c.pct - a.c.pct), down = list.filter(x => x.c && x.c.d < 0).sort((a, b) => a.c.pct - b.c.pct), same = list.filter(x => !x.c || !x.c.d);
    const row = x => `<div class="row sp it"><span style="min-width:0">${x.e} ${esc(x.name)}<div class="mu" style="font-size:12px">${fmt(x.price)} / ${x.unit}</div></span>${arrow(x.c)}</div>`;
    // Өз бағаларымыз: кемінде екі рет алынған тауарлар
    const names = [...new Set(S.shop.filter(s => s.done && s.price > 0).map(s => key(s.name)))];
    const own = names.map(n => { const h = ownHist(n); const nm = S.shop.find(s => key(s.name) === n).name; const stores = {}; h.forEach(x => { if (x.store && !(x.store in stores)) stores[x.store] = x.p }); return { n: nm, h, c: h[1] ? chg(h[0].p, h[1].p) : null, stores } }).filter(x => x.h.length >= 2 || Object.keys(x.stores).length >= 2);
    return `<div class="card"><div class="row sp"><b>📊 Астанадағы бағалар</b><span class="mu" style="font-size:12px">${fdate(WEEKS[0])}</span></div>
        <div class="mu" style="font-size:12px;margin-top:2px">Ресми орташа баға, әр жұма сайын өзі жаңарады. ${list.length} негізгі тауар.</div>
        <div class="pills" style="margin:10px 0 0"><button class="${mode === "week" ? "" : "g"}" onclick="S.pmode='week';render()">Өткен аптамен</button><button class="${mode === "long" ? "" : "g"}" onclick="S.pmode='long';render()">${fdate(list[0] && list[0].oldWeek)} бастап</button></div></div>
      <div class="card"><b class="neg">▲ Қымбаттады · ${up.length}</b>${up.length ? up.map(row).join("") : `<div class="mu" style="margin-top:6px">Ештеңе қымбаттамады 🎉</div>`}</div>
      <div class="card"><b class="pos">▼ Арзандады · ${down.length}</b>${down.length ? down.map(row).join("") : `<div class="mu" style="margin-top:6px">Арзандаған тауар жоқ.</div>`}</div>
      ${same.length ? `<details class="card"><summary style="cursor:pointer"><b>Өзгермегендер · ${same.length}</b></summary>${same.map(row).join("")}</details>` : ""}
      <div class="card"><b>🧾 Біздің бағалар</b><div class="mu" style="font-size:12px;margin-top:2px">Өздерің алған тауарлардың бағасы: соңғы рет пен алдыңғы рет, дүкендер бойынша.</div>
        ${own.length ? own.map(x => `<div class="it"><div class="row sp"><span>${(CAT_FIND(x.n) || {}).e || "🛍"} ${esc(x.n)}</span>${x.c ? arrow(x.c) : ""}</div>
          <div class="mu" style="font-size:12px">${x.h.slice(0, 3).map(h => fmt(h.p) + (h.store ? " · " + esc(h.store) : "")).join("  ←  ")}</div>
          ${Object.keys(x.stores).length >= 2 ? `<div style="font-size:12px;margin-top:2px">🏷 ${Object.entries(x.stores).sort((a, b) => a[1] - b[1]).map(([s, p], i) => `${i === 0 ? "<b class='pos'>" : ""}${esc(s)} ${fmt(p)}${i === 0 ? "</b>" : ""}`).join(" · ")}</div>` : ""}</div>`).join("")
        : `<div class="mu" style="margin-top:6px">Бір тауарды бірнеше рет алып, бағасын жазсаң, мұнда салыстыру шығады.</div>`}</div>
      <div class="mu" style="font-size:11px;text-align:center;margin:4px 0 12px">Дереккөз: ҚР Ұлттық статистика бюросы (stat.gov.kz), «Средние цены на социально-значимые продовольственные товары», ${CITY}.</div>`;
  };
})();
