/* Жылдам қосу: Apple Pay / «Пәрмендер» арқылы келген сатып алуды бір басумен шығынға жазу.
   Кіру жолдары:
   - iPhone қосымшасы: window.QUICKADD({amt, m})
   - веб: ?add=1&amt=...&m=... сілтемесі
   Дүкен → санат сәйкестігі "merchants" ортақ коллекциясында сақталады (отбасына ортақ). */
(function () {
  let pending = null;

  // "1 234,50 ₸", "₸1,234.00", "2500" → сан
  function parseAmt(s) {
    s = String(s == null ? "" : s).replace(/[^\d.,]/g, "");
    if (!s) return 0;
    const last = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
    if (last >= 0 && s.length - last - 1 <= 2) return Number(s.slice(0, last).replace(/[.,]/g, "") + "." + s.slice(last + 1)) || 0;
    return Number(s.replace(/[.,]/g, "")) || 0;
  }

  const mkey = m => String(m || "").toLowerCase().replace(/[^a-zа-яәіңғүұқөһё0-9]+/gi, " ").trim().slice(0, 60);

  // Дүкен атауынан санат пен түрі. Кілт — санат id-і (taxonomy.js), үшіншісі — түрі.
  const MKW = [
    ["xeatout", /wolt|glovo|yandex.?eda|яндекс.?еда|chocofood|delivery/i, "Жеткізу (Wolt, Glovo, Еда)"],
    ["xeatout", /kfc|burger|bahandi|salam bro|hesburger|mcdonald|doner|донер|шаурма|лаваш|hot.?dog|fast/i, "Фастфуд"],
    ["xeatout", /кафе|cafe|coffee|кофе|starbucks|traveler|kaffeine|zebra|tea|чайхана/i, "Кафе, кофе"],
    ["xeatout", /ресторан|restaurant|del papa|dodo|pizza|пицца|tanuki|sushi|суши|grill|lounge|бар\b|bar\b/i, "Мейрамхана"],
    ["xeatout", /столов|асхана|canteen/i, "Асхана"],
    ["c0", /magnum|small|galmart|anvar|metro|ramstore|interfood|арзан|arzan|toimart|dina|ассорти|магнум|смолл|market|маркет|продукт|азық|супермаркет|minimarket|airba fresh|gross|бахус|green|wiple/i, null],
    ["c1", /yandex.?go|yandex.?taxi|uber|indriver|indrive|taxi|такси/i, "Такси"],
    ["c1", /qazaq.?oil|helios|sinooil|kmg|petro|azs|азс|gas station|gazprom|лукойл|lukoil/i, "Жанармай"],
    ["c1", /parking|паркинг|тұрақ/i, "Тұрақ"],
    ["c1", /onay|онай|автобус|metro.?alm/i, "Автобус (Onay)"],
    ["c2", /alseco|алсеко|энерго|energo|су арнасы|водоканал|жкх|кск|osi|оси|ерц|qazaqgaz|газ/i, null],
    ["c3", /kcell|activ|beeline|tele2|altel|izi|связь|байланыс/i, "Байланыс"],
    ["c3", /kazakhtelecom|казахтелеком|megaline|idnet/i, "Байланыс"],
    ["c3", /netflix|spotify|apple\.com|itunes|icloud|youtube|yandex.?plus|яндекс.?плюс/i, "Жазылымдар"],
    ["c5", /аптек|apteka|pharm|фарм|biosfera|europharma|sadykhan|гиппократ|dari|дәрі/i, "Дәріхана"],
    ["c5", /клиник|clinic|invivo|olymp|med|стоматолог|dental/i, "Дәрігер қабылдауы"],
    ["c6", /lc waikiki|zara|h&m|bershka|stradivarius|pull&bear|defacto|koton|sportmaster|adidas|nike|puma|ostin|gloria|colins|lamoda|kiyim|киім|обувь|shoes/i, null],
    ["c7", /kino|cinema|кино|chaplin|kinopark|steam|playstation|fitness|фитнес|gym|бассейн/i, null],
    ["xkids", /детск|kids|baby|бала|toys|ойыншық|mothercare|chicco/i, null],
    ["xcare", /beauty|салон|барбер|barber|cosmetic|косметик|летуаль|золотое яблоко|sephora|чистота/i, "Күтім"],
    ["xedu", /book|кітап|книг|меломан|marwin|udemy|coursera|skillbox/i, null],
    ["xpets", /зоо|zoo|pet|vet/i, null],
    ["c0", /wildberries|ozon|kaspi.?магазин/i, null]
  ];

  function guessFromMerchant(m) {
    const mem = (window.FDB_STORE && window.FDB_STORE("merchants")) || {};
    const k = mkey(m);
    if (k && mem[k] && mem[k].cat != null && (typeof CATS === "undefined" || mem[k].cat < CATS.length)) return { cat: mem[k].cat, sub: mem[k].sub || null, learned: true };
    for (const [id, re, sub] of MKW) {
      if (!re.test(m)) continue;
      const i = window.CAT_INDEX ? CAT_INDEX(id) : null;
      if (i != null) return { cat: i, sub, learned: false };
    }
    const g = window.GUESS_SUB && GUESS_SUB(m);
    if (g) return { cat: g.cat, sub: g.sub, learned: false };
    return { cat: 8, sub: null, learned: false };
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) }
  const money = n => Math.round(n).toLocaleString("ru-RU") + " ₸";

  function close() { const o = document.getElementById("qa"); if (o) o.remove() }

  function show(o) {
    close();
    const amt = parseAmt(o.amt), m = String(o.m || "").trim(), g = guessFromMerchant(m);
    const cats = typeof CATS !== "undefined" ? CATS : [];
    const el = document.createElement("div");
    el.id = "qa";
    el.innerHTML = `<div class="qa-bg" onclick="QA.cancel()"></div>
      <div class="qa-sheet" role="dialog" aria-label="Шығын қосу">
        <div class="mu" style="text-align:center">${o.src === "applepay" ? "Apple Pay арқылы төленді" : "Жаңа шығын"}</div>
        <input id="qa_amt" class="qa-amt" type="number" inputmode="decimal" value="${amt || ""}" placeholder="Сома">
        <input id="qa_m" value="${esc(m)}" placeholder="Қайда (дүкен)" style="text-align:center">
        <div class="mu" style="margin:10px 0 6px">Санат ${g.learned ? "· <span class='pos'>бұрынғыдай</span>" : "· ұсыныс"}</div>
        <div class="chips">${cats.map((c, i) => `<button class="chip ${i === g.cat ? "on" : ""}" data-i="${i}" onclick="QA.pick(${i})">${c[0]}<br><small>${esc(c[1])}</small></button>`).join("")}</div>
        <select id="qa_sub" style="margin-top:8px">${subOptions(g.cat, g.sub)}</select>
        ${window.ACC_LIST && ACC_LIST().length ? `<select id="qa_acc" style="margin-top:8px">${ACC_LIST().map(x => `<option value="${x.id}" ${ACC_DEFAULT() === x.id ? "selected" : ""}>💳 ${esc(ACC_NAME(x.id))}</option>`).join("")}<option value="">💳 Карта таңдалмаған</option></select>` : ""}
        <input id="qa_c" placeholder="💬 Пікір (міндетті емес)">
        <div class="row" style="margin-top:10px"><button class="g" style="flex:1" onclick="QA.cancel()">Бас тарту</button><button style="flex:2" onclick="QA.save()">Сақтау</button></div>
      </div>`;
    el.dataset.cat = g.cat;
    document.body.appendChild(el);
  }

  function subOptions(cat, sel) {
    const subs = window.SUBS ? SUBS(cat) : [];
    return `<option value="">${subs.length ? "— Түрі (міндетті емес) —" : "— Түрі жоқ —"}</option>` + subs.map(x => `<option value="${esc(x.n)}" ${x.n === sel ? "selected" : ""}>${esc(x.n)}</option>`).join("");
  }

  function tryShow() {
    if (!pending) return;
    if (!window.FDB || typeof CATS === "undefined") return;   // кіргеннен кейін көрсетіледі
    const o = pending; pending = null;
    show(o);
  }

  window.QA = {
    pick(i) {
      const el = document.getElementById("qa"); if (!el) return;
      el.dataset.cat = i;
      el.querySelectorAll(".chip").forEach(b => b.classList.toggle("on", Number(b.dataset.i) === i));
      const sel = document.getElementById("qa_sub"); if (sel) sel.innerHTML = subOptions(i, null);
    },
    cancel() { close() },
    async save() {
      const el = document.getElementById("qa"); if (!el) return;
      const amt = parseAmt(document.getElementById("qa_amt").value);
      if (!(amt > 0)) { window.toast && toast("Соманы жаз"); return }
      const m = document.getElementById("qa_m").value.trim(), cm = document.getElementById("qa_c").value.trim(), cat = Number(el.dataset.cat) || 0;
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const sub = (document.getElementById("qa_sub") || {}).value || "";
      const rec = { cat, amt, note: m, t: Date.now(), src: "applepay" };
      if (sub) rec.sub = sub;
      const acc = (document.getElementById("qa_acc") || {}).value || ""; if (acc) { rec.acc = acc; window.ACC_REMEMBER && ACC_REMEMBER(acc) }
      if (cm) rec.cm = cm;
      close();
      try {
        const ops = [FDB.collection("expenses").doc(id).set(rec)];
        const k = mkey(m);
        if (k) ops.push(FDB.collection("merchants").doc(k.replace(/\s+/g, "_")).set({ n: m, cat, sub: sub || null, k }));
        await Promise.all(ops);
        window.toast && toast("Қосылды: " + money(amt) + (typeof CATS !== "undefined" ? " · " + CATS[cat][0] + " " + CATS[cat][1] : ""));
        window.render && render();
      } catch (_) { /* қатені shim өзі көрсетеді */ }
    }
  };

  window.QA_GUESS = guessFromMerchant;   // kaspi.js қолданады
  window.QA_MKEY = mkey;
  window.QUICKADD = function (o) { pending = o || {}; tryShow() };
  window.QUICKADD_READY = tryShow;   // shim кіргеннен кейін шақырады

  // Веб-сілтеме: ?add=1&amt=2500&m=Magnum
  const p = new URLSearchParams(location.search);
  if (p.get("add")) {
    pending = { amt: p.get("amt"), m: p.get("m") || "", src: p.get("src") || "applepay" };
    history.replaceState(null, "", location.pathname);
  }
})();
