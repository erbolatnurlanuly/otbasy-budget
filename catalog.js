/* 🛒 Дүкен: тауарлар каталогы (супермаркет бөлімдері) + себет + тарих.
   Тауар себетке «shop» коллекциясына түседі: {name, e, dept, qty, price, cat, done, day, t}.
   Алынды деп белгіленсе, бұрынғыдай шығынға өзі жазылады (app.js: tog → syncExp). */
window.DEPTS = [
  ["milk", "🥛", "Сүт өнімдері"], ["bread", "🍞", "Нан-тоқаш"], ["meat", "🥩", "Ет, тауық"], ["sausage", "🌭", "Шұжық, колбаса"],
  ["fish", "🐟", "Балық"], ["veg", "🥕", "Көкөніс"], ["fruit", "🍎", "Жеміс"], ["grain", "🌾", "Жарма, макарон"],
  ["oil", "🧂", "Май, соус, дәмдеуіш"], ["canned", "🥫", "Консерві"], ["sweet", "🍫", "Тәттілер"], ["drinks", "🧃", "Сусындар"],
  ["tea", "☕", "Шай, кофе"], ["frozen", "🧊", "Мұздатылған"], ["baby", "🍼", "Бала тауарлары"], ["home", "🧽", "Тұрмыстық химия"],
  ["hyg", "🧴", "Гигиена"], ["pets", "🐾", "Үй жануарлары"], ["other", "🛍", "Басқа"]
];
window.CATALOG = {
  milk: [["🥛", "Сүт"], ["🥛", "Айран"], ["🥛", "Кефир"], ["🥛", "Қатық"], ["🥣", "Қаймақ"], ["🧀", "Сүзбе"], ["🧀", "Ірімшік"], ["🧀", "Сыр"], ["🥄", "Йогурт"], ["🧈", "Сары май"], ["🥛", "Қымыз"], ["🥛", "Шұбат"], ["🧀", "Глазурь сырок"], ["🥛", "Ряженка"]],
  bread: [["🍞", "Нан"], ["🥖", "Батон"], ["🍞", "Қара нан"], ["🫓", "Лаваш"], ["🫓", "Тандыр нан"], ["🥯", "Бөлке"], ["🍩", "Бауырсақ"], ["🍪", "Печенье"], ["🍘", "Крекер"], ["🎂", "Торт"], ["🧁", "Пирожное"], ["🧁", "Кекс"], ["🥐", "Круассан"], ["🥨", "Сушки"]],
  meat: [["🥩", "Сиыр еті"], ["🍖", "Қой еті"], ["🥩", "Жылқы еті"], ["🍗", "Тауық"], ["🍗", "Тауық төсі"], ["🍗", "Тауық сирағы"], ["🍗", "Тауық қанаты"], ["🥩", "Фарш"], ["🥩", "Бауыр"], ["🦃", "Күркетауық"], ["🥚", "Жұмыртқа"], ["🍖", "Қазы-қарта"]],
  sausage: [["🌭", "Шұжық"], ["🌭", "Колбаса"], ["🌭", "Сосиска"], ["🌭", "Сарделька"], ["🥓", "Ветчина"], ["🥓", "Бекон"]],
  fish: [["🐟", "Балық"], ["🐟", "Майшабақ"], ["🍣", "Лосось"], ["🦐", "Асшаян"], ["🦀", "Шаян таяқшалары"], ["🐟", "Хек"]],
  veg: [["🥔", "Картоп"], ["🧅", "Пияз"], ["🥕", "Сәбіз"], ["🥬", "Қырыққабат"], ["🍅", "Қызанақ"], ["🥒", "Қияр"], ["🫑", "Бұрыш"], ["🧄", "Сарымсақ"], ["🍠", "Қызылша"], ["🍆", "Баклажан"], ["🎃", "Қабақ"], ["🥦", "Брокколи"], ["🌿", "Көк шөп"], ["🍄", "Саңырауқұлақ"], ["🌽", "Жүгері"], ["🥬", "Салат жапырағы"], ["🧅", "Көк пияз"], ["🌶", "Ащы бұрыш"]],
  fruit: [["🍎", "Алма"], ["🍌", "Банан"], ["🍊", "Апельсин"], ["🍊", "Мандарин"], ["🍋", "Лимон"], ["🍇", "Жүзім"], ["🍐", "Алмұрт"], ["🍑", "Шабдалы"], ["🍓", "Құлпынай"], ["🍉", "Қарбыз"], ["🍈", "Қауын"], ["🥝", "Киви"], ["🍍", "Ананас"], ["🥭", "Манго"], ["🥑", "Авокадо"], ["🍒", "Шие"], ["🍎", "Анар"], ["🌴", "Құрма"], ["🍇", "Мейіз"], ["🍑", "Өрік"]],
  grain: [["🍚", "Күріш"], ["🌾", "Гречка"], ["🍝", "Макарон"], ["🍝", "Спагетти"], ["🌾", "Ұн"], ["🥣", "Сұлы жармасы"], ["🌾", "Тары"], ["🥣", "Манка"], ["🫘", "Бұршақ"], ["🫘", "Ноқат"], ["🫘", "Жасымық"], ["🍜", "Кеспе"], ["🍜", "Доширак"], ["🌾", "Талқан"], ["🥣", "Мюсли"]],
  oil: [["🫒", "Өсімдік майы"], ["🫒", "Зәйтүн майы"], ["🧂", "Тұз"], ["🍬", "Қант"], ["🥚", "Майонез"], ["🍅", "Кетчуп"], ["🥫", "Томат пастасы"], ["🍶", "Сірке су"], ["🍶", "Соя соусы"], ["🌶", "Қара бұрыш"], ["🌶", "Дәмдеуіш"], ["🍞", "Ашытқы"], ["🧂", "Сода"], ["🌭", "Горчица"], ["🍬", "Ванилин"], ["🧂", "Бульон кубигі"]],
  canned: [["🥫", "Тушенка"], ["🥫", "Балық консервісі"], ["🫛", "Жасыл бұршақ"], ["🌽", "Консерві жүгері"], ["🥒", "Тұздалған қияр"], ["🍯", "Тосап"], ["🥫", "Сгущенка"], ["🐟", "Шпрот"], ["🥫", "Лечо"]],
  sweet: [["🍫", "Шоколад"], ["🍬", "Кәмпит"], ["🍡", "Зефир"], ["🍬", "Мармелад"], ["🍯", "Бал"], ["🧇", "Вафли"], ["🍪", "Пряник"], ["🍯", "Халва"], ["🥜", "Жаңғақ"], ["🌻", "Семечка"], ["🥔", "Чипсы"], ["🍿", "Попкорн"], ["🍬", "Сағыз"], ["🍩", "Пончик"]],
  drinks: [["💧", "Су"], ["🫧", "Газдалған су"], ["🧃", "Шырын"], ["🥤", "Кока-кола"], ["🥤", "Лимонад"], ["🧃", "Компот"], ["💧", "Минералды су"], ["🥤", "Энергетик"], ["🧃", "Морс"]],
  tea: [["🫖", "Қара шай"], ["🍵", "Көк шай"], ["☕", "Кофе"], ["☕", "Еритін кофе"], ["☕", "Какао"], ["🫖", "Шай пакетте"]],
  frozen: [["🥟", "Тұшпара"], ["🥟", "Манты"], ["🥟", "Вареники"], ["🥦", "Мұздатылған көкөніс"], ["🍦", "Балмұздақ"], ["🍕", "Пицца"], ["🍗", "Наггетс"], ["🍔", "Котлет"], ["🧊", "Мұз"]],
  baby: [["👶", "Памперс"], ["🧻", "Сулы майлық"], ["🍼", "Бала қоспасы"], ["🥣", "Бала пюресі"], ["🥣", "Бала ботқасы"], ["🧃", "Агуша"], ["🧴", "Бала шампуні"], ["🧴", "Бала кремі"]],
  home: [["🧺", "Кір жуғыш ұнтақ"], ["🧽", "Ыдыс жуғыш"], ["🧽", "Губка"], ["🧴", "Ағартқыш"], ["🪣", "Еден жуғыш"], ["🧴", "Әйнек жуғыш"], ["🗑", "Қоқыс пакеті"], ["📦", "Фольга"], ["🛍", "Пакет"], ["🔥", "Сіріңке"], ["🔋", "Батарейка"], ["🧴", "Кондиционер"], ["🧴", "Тазалағыш"], ["💡", "Шам"]],
  hyg: [["🧼", "Сабын"], ["🧴", "Шампунь"], ["🪥", "Тіс пастасы"], ["🪥", "Тіс щеткасы"], ["🧻", "Дәретхана қағазы"], ["🧻", "Салфетка"], ["🧻", "Қағаз сүлгі"], ["🧴", "Дезодорант"], ["🪒", "Ұстара"], ["🌸", "Гигиеналық заттар"], ["☁️", "Мақта таяқшалары"], ["🧴", "Крем"], ["🧴", "Душ гелі"]],
  pets: [["🐈", "Мысық жемі"], ["🐕", "Ит жемі"], ["🐾", "Мысық құмы"]],
  other: [["💐", "Гүл"], ["🎁", "Сыйлық пакеті"], ["🕯", "Шырағдан"], ["📓", "Дәптер"], ["🖊", "Қалам"]]
};

(function () {
  const key = n => String(n || "").trim().toLowerCase();
  const index = {};   // атауы → {e, dept}
  for (const [d] of DEPTS) for (const [e, n] of (CATALOG[d] || [])) index[key(n)] = { e, dept: d, n };
  // Орысша атаулар да танылсын
  const ALIAS = { "свекла": "Қызылша", "творог": "Сүзбе", "сметана": "Қаймақ", "масло": "Сары май", "сливочное масло": "Сары май", "хлеб": "Нан", "молоко": "Сүт", "яйца": "Жұмыртқа", "яйцо": "Жұмыртқа",
    "рис": "Күріш", "сахар": "Қант", "соль": "Тұз", "мука": "Ұн", "картошка": "Картоп", "картофель": "Картоп", "лук": "Пияз", "морковь": "Сәбіз", "капуста": "Қырыққабат", "помидор": "Қызанақ", "помидоры": "Қызанақ",
    "огурец": "Қияр", "огурцы": "Қияр", "курица": "Тауық", "мясо": "Сиыр еті", "говядина": "Сиыр еті", "баранина": "Қой еті", "яблоко": "Алма", "яблоки": "Алма", "бананы": "Банан", "вода": "Су", "чай": "Қара шай",
    "сыр": "Сыр", "сосиски": "Сосиска", "пельмени": "Тұшпара", "макароны": "Макарон", "мыло": "Сабын", "туалетная бумага": "Дәретхана қағазы", "подгузники": "Памперс", "салфетки": "Салфетка",
    "масло растительное": "Өсімдік майы", "подсолнечное масло": "Өсімдік майы", "кефир": "Кефир", "айран": "Айран", "чеснок": "Сарымсақ", "перец": "Бұрыш", "грибы": "Саңырауқұлақ", "сок": "Шырын", "печенье": "Печенье", "конфеты": "Кәмпит", "орехи": "Жаңғақ", "семечки": "Семечка" };
  for (const [a, n] of Object.entries(ALIAS)) { const f = index[key(n)]; if (f && !index[a]) index[a] = f }
  window.CAT_FIND = n => index[key(n)] || null;
  const deptName = d => (DEPTS.find(x => x[0] === d) || DEPTS[DEPTS.length - 1]);
  const basket = () => S.shop.filter(s => !s.done);
  const inBasket = n => basket().find(s => key(s.name) === key(n));
  const emojiOf = s => s.e || (CAT_FIND(s.name) || {}).e || "🛍";
  const deptOf = s => s.dept || (CAT_FIND(s.name) || {}).dept || "other";

  window.STORE = function () {
    const view = S.sv || "store", b = basket(), pm = prices();
    const est = s => s.price || (window.EST_PRICE && (EST_PRICE(s.name) || {}).p) || pm[skey(s.name)] || 0;
    const total = b.reduce((a, s) => a + qn(s) * est(s), 0);
    const seg = `<div class="seg"><button class="${view === "store" ? "on" : ""}" onclick="S.sv='store';render()">Дүкен</button><button class="${view === "cart" ? "on" : ""}" onclick="S.sv='cart';render()">Себет${b.length ? " · " + b.length : ""}</button><button class="${view === "price" ? "on" : ""}" onclick="S.sv='price';render()">Баға</button><button class="${view === "hist" ? "on" : ""}" onclick="S.sv='hist';render()">Тарих</button></div>`;
    return `<h1>Дүкен</h1>` + seg + (view === "cart" ? cart(b, pm, total) : view === "hist" ? hist(pm) : view === "price" && window.PRICES_VIEW ? PRICES_VIEW() : store(pm, b.length, total));
  };

  function store(pm, count, total) {
    const dept = S.dept || "all";
    const depts = dept === "all" ? DEPTS : DEPTS.filter(d => d[0] === dept);
    const tile = (e, n) => { const inb = inBasket(n), own = window.OWN_PRICE && OWN_PRICE(n, CUR_STORE()), off = !own && window.OFF_PRICE && OFF_PRICE(n);
      const p = own ? own.p : null, pt = own ? fmt(own.p) : off ? `≈${fmt(off.price)}/${off.unit}` : "";
      return `<button class="ptile${inb ? " in" : ""}" data-n="${esc(key(n))}" onclick="STORE_ADD(this.dataset.name)" data-name="${esc(n)}">
        ${inb ? `<span class="pq">${qn(inb)}</span>` : ""}<span class="pe">${e}</span><span class="pn">${esc(n)}</span>${pt ? `<span class="pp">${pt}</span>` : ""}</button>` };
    if (S.sq) setTimeout(() => STORE_FILTER(S.sq), 0);
    return `<input id="ssearch" value="${esc(S.sq || "")}" placeholder="🔍 Іздеу: сүт, нан, сабын…" oninput="S.sq=this.value;STORE_FILTER(this.value)" style="margin-bottom:10px">
      <div class="pills" style="margin-bottom:12px"><button class="${dept === "all" ? "" : "g"}" onclick="S.dept='all';render()">Барлығы</button>${DEPTS.map(([k, e, n]) => `<button class="${dept === k ? "" : "g"}" onclick="S.dept='${k}';render()">${e} ${n}</button>`).join("")}</div>
      <div id="snew" style="display:none;margin-bottom:12px"><button style="width:100%" onclick="STORE_ADD(document.getElementById('ssearch').value)">＋ «<span id="snewt"></span>» себетке қосу</button></div>
      ${depts.map(([k, e, n]) => `<div class="dsec" data-d="${k}"><div class="mu" style="font-weight:650;margin:6px 2px 8px">${e} ${n}</div><div class="pgrid">${(CATALOG[k] || []).map(([ee, nn]) => tile(ee, nn)).join("")}</div></div>`).join("")}
      ${count ? `<button class="cartbar" onclick="S.sv='cart';render();scrollTo(0,0)">🧺 Себет · ${count} тауар${total ? " · ~" + fmt(total) : ""} <span style="opacity:.8">›</span></button>` : ""}`;
  }

  function cart(b, pm, total) {
    if (!b.length) return `<div class="card" style="text-align:center;padding:30px 16px"><div style="font-size:44px">🧺</div><b>Себет бос</b><div class="mu" style="margin-top:4px">«Дүкен» бөлімінен керек тауарларды бас.</div><button style="margin-top:12px" onclick="S.sv='store';render()">Дүкенге өту</button></div>`;
    const groups = {};
    b.forEach(s => (groups[deptOf(s)] = groups[deptOf(s)] || []).push(s));
    const order = DEPTS.map(d => d[0]).filter(d => groups[d]);
    return (window.STORE_PICKER ? STORE_PICKER() : "") + `<div class="card"><div class="row sp"><b>Алу керек: ${b.length}</b><b>~${fmt(total)}</b></div><div class="mu" style="font-size:12px;margin-top:2px">Дүкенде бөлімдер бойынша жүріп, алғаныңды белгіле — шығынға өзі жазылады.</div></div>` +
      order.map(d => { const [, e, n] = deptName(d);
        return `<div class="card"><div class="mu" style="font-weight:650">${e} ${n}</div>${groups[d].map(s => {
          const e2 = !s.price && window.EST_PRICE ? EST_PRICE(s.name) : null, p = s.price || (e2 && e2.p) || pm[skey(s.name)] || 0;
          return `<div class="row it" style="gap:10px"><input type="checkbox" style="width:24px;height:24px;flex:none" onchange="tog('${s.id}',this.checked)">
            <span style="font-size:24px;flex:none">${emojiOf(s)}</span><span style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(s.name)}${p ? `<div class="mu" style="font-size:12px">${qn(s)} × ${fmt(p)}${e2 && e2.src === "off" ? ` <span title="Ресми орташа баға">≈ орт./${e2.unit}</span>` : ""}</div>` : ""}</span>
            <span class="stepper"><button onclick="STORE_QTY('${s.id}',-1)">−</button><b>${qn(s)}</b><button onclick="STORE_QTY('${s.id}',1)">+</button></span>
            <input type="number" inputmode="numeric" value="${s.price || ""}" placeholder="${p ? p : "₸"}" style="width:62px;flex:none;padding:7px 6px;text-align:right;font-size:13px" onchange="setPrice('${s.id}',this.value)"></div>`;
        }).join("")}</div>` }).join("");
  }

  function hist(pm) {
    const done = S.shop.filter(s => s.done), days = {};
    done.forEach(s => (days[dayOf(s)] = days[dayOf(s)] || []).push(s));
    const keys = Object.keys(days).sort().reverse();
    if (!keys.length) return `<div class="card mu">Әзірге ештеңе алынбаған.</div>`;
    return keys.map(d => { const l = days[d], tot = l.reduce((a, s) => a + qn(s) * (s.price || 0), 0), p = d.split("-");
      return `<div class="card"><div class="row sp"><b>${p[2]}.${p[1]}.${p[0]}${d === today() ? " · бүгін" : ""}</b><b>${fmt(tot)}</b></div>${l.map(s => `<div class="row sp it"><span>${emojiOf(s)} ${esc(s.name)} <span class="mu">×${qn(s)}${s.store ? " · " + esc(s.store) : ""}</span></span><span>${s.price ? fmt(qn(s) * s.price) : ""} <button class="x" onclick="tog('${s.id}',false)" title="Себетке қайтару">↩</button></span></div>`).join("")}</div>` }).join("");
  }

  // Іздеу: бетті қайта салмай, тауарларды жасырып/көрсетеміз (пернетақта жабылмауы үшін)
  window.STORE_FILTER = function (q) {
    const k = key(q); let any = false;
    document.querySelectorAll(".dsec").forEach(sec => { let vis = 0;
      sec.querySelectorAll(".ptile").forEach(t => { const ok = !k || t.dataset.n.includes(k); t.style.display = ok ? "" : "none"; if (ok) vis++ });
      sec.style.display = vis ? "" : "none"; if (vis) any = true });
    const nw = document.getElementById("snew"), exact = k && index[k];
    if (nw) { nw.style.display = k && !exact ? "" : "none"; const t = document.getElementById("snewt"); if (t) t.textContent = q.trim() }
    if (k && !any && S.dept !== "all") { S.dept = "all" }
  };

  window.STORE_ADD = function (n) {
    n = String(n || "").trim(); if (!n) return;
    const ex = inBasket(n);
    if (ex) return w(db.collection("shop").doc(ex.id).update({ qty: qn(ex) + 1 }));
    const f = CAT_FIND(n), pm = prices();
    const o = { name: f ? f.n : n, e: f ? f.e : "🛍", dept: f ? f.dept : "other", qty: 1, price: (window.OWN_PRICE && (OWN_PRICE(n, CUR_STORE()) || {}).p) || pm[skey(n)] || 0, cat: guessCat(n), done: false, day: today(), t: Date.now() };
    if (!f) S.sq = "";
    if (navigator.vibrate) navigator.vibrate(8);
    w(db.collection("shop").doc(nid()).set(o));
  };
  window.STORE_QTY = function (id, d) {
    const s = S.shop.find(x => x.id === id); if (!s) return;
    const q = qn(s) + d;
    if (q <= 0) return delShop(id);
    w(Promise.all([db.collection("shop").doc(id).update({ qty: q }), syncExp({ ...s, qty: q })]));
  };
})();
