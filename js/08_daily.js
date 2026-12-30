'use strict';
/* =====================================================================
   08_daily.js — дневен цикъл: реклами (CPM/CTR/CPC/CPA/ROAS), фунии, доставки
                 (Директ.кн / Али Експрес / Али Баба + митница), мандра,
                 мисии, борса, тест на продукти, ОЛХ пазар, помощник Иван,
                 дъжд; обработка на поръчки
   ===================================================================== */
const AUDIENCES = {
  kids: { n: 'Деца 6–10', cpm: 7, fit: { toy: 1.4, craft: 1.3, farm: 0.4, special: 1, cards: 0.5 } },
  parents: { n: 'Родители', cpm: 16, fit: { toy: 1.2, craft: 1.5, farm: 1.1, special: 1, cards: 0.6 } },
  collectors: { n: 'Колекционери', cpm: 26, fit: { toy: 0.5, craft: 0.5, farm: 0.3, special: 1.6, cards: 1.8 } },
  farmers: { n: 'Фермери и гурмани', cpm: 13, fit: { toy: 0.3, craft: 0.5, farm: 1.7, special: 1.2, cards: 0.4 } },
  all: { n: 'Всички', cpm: 10, fit: {} },
};
const CREATIVES = { image: { n: 'Снимка', cpm: 1, ctr: 1, note: 'Евтино, спокойно' }, video: { n: 'Видео (15 сек)', cpm: 1.5, ctr: 1.6, note: 'Скъпо за показване, но гледат' }, meme: { n: 'Мем: котка с играчка', cpm: 0.8, ctr: 2.1, note: 'Споделя се само, купува по-рядко', cvr: 0.8 } };
const FUNNEL = {
  tofu: [{ id: 'video', n: 'Видео „Как се прави каменен любимец“', cost: 90, ctr: 1.3 }, { id: 'meme', n: 'Мем кампания', cost: 50, ctr: 1.5, cvr: 0.9 }, { id: 'blog', n: 'Блог пост „10 играчки без пари“', cost: 70, ctr: 1.1, cvr: 1.15 }],
  mofu: [{ id: 'email', n: 'Имейл курс „Направи си играчка“', cost: 140, cvr: 1.45 }, { id: 'retarget', n: 'Ретаргетинг (спомня си посетителите)', cost: 120, cvr: 1.3 }],
  bofu: [{ id: 'freeship', n: 'Безплатна доставка над 20 лв', cost: 0, cvr: 1.12, aov: 1.2 }, { id: 'bundle', n: 'Комплект „3 за цената на 2“', cost: 0, aov: 1.4 }, { id: 'coupon', n: 'Купон −10%', cost: 0, cvr: 1.3, aov: 0.9 }],
};
const SUPPLIER = [
  { id: 'cn_plush', n: 'Плюшени мечета', qty: 100, price: 240, days: 3, desc: 'Меки. Миришат на фабрика за мечета.' },
  { id: 'cn_ball', n: 'Топки', qty: 100, price: 110, days: 2, desc: 'Три цвята. Единият е „зелено-червено“.' },
  { id: 'cn_car', n: 'Колички', qty: 100, price: 190, days: 3, desc: 'Колелата се въртят. Понякога.' },
  { id: 'cn_robot', n: 'Роботи', qty: 50, price: 340, days: 5, defect: 0.2, desc: '20% пристигат без ръка. Драматично.' },
  { id: 'cn_marker', n: 'Бели маркери', qty: 200, price: 90, days: 4, desc: 'Миришат на химия. Пишат на всичко.' },
  { id: 'cn_cap', n: 'Шишени капаци', qty: 500, price: 60, days: 4, desc: 'Кой събере 500 капака? Китай.' },
  { id: 'mystery', n: 'Мистериозна кутия', qty: 1, price: 90, days: 2, desc: 'Никой не знае какво има вътре. Дори куриерът.', random: true },
];
const PROCESS = [
  { out: 'cheese', n: 'Сирене „Зорница“', need: { milk: 3 }, v: 42 },
  { out: 'cheese2', n: 'Кашкавал „Тошо“', need: { cowmilk: 3 }, v: 105 },
  { out: 'scarf', n: 'Алпаков шал', need: { alpacawool: 2 }, v: 125 },
  { out: 'sweater', n: 'Плетен пуловер', need: { wool: 3 }, v: 78 },
  { out: 'truffleoil', n: 'Трюфелово масло', need: { truffle: 2 }, v: 155 },
  { out: 'eggbox', n: 'Яйца в кутия (6 бр.)', need: { egg: 6 }, v: 32 },
];
const COURIERS = { econt: { n: 'Еконт', fee: 5, loss: 0 }, speedy: { n: 'Спиди (по-евтино, понякога губи)', fee: 3, loss: 0.15 } };

// ---------- мисии ----------
const QUEST_POOL = [
  { id: 'sell3', label: 'Продай 3 играчки на деца', need: 3, reward: 10 },
  { id: 'ship1', label: 'Изпрати 2 поръчки от сайта', need: 2, reward: 12 },
  { id: 'olx1', label: 'Продай 1 обява на ОЛХ', need: 1, reward: 10 },
  { id: 'duel1', label: 'Печели 1 дуел с карти', need: 1, reward: 10 },
  { id: 'farm2', label: 'Събери 2 фермерски продукта', need: 2, reward: 9 },
  { id: 'buyolx', label: 'Купи нещо от ОЛХ пазара', need: 1, reward: 8 },
  { id: 'craft1', label: 'Изработи 2 играчки', need: 2, reward: 8 },
  { id: 'street1', label: 'Продай 2 „специални стоки“ на улицата (рисково!)', need: 2, reward: 22 },
  { id: 'bourse1', label: 'Обърни 1 сделка на борсата', need: 1, reward: 8 },
  { id: 'meet1', label: 'Отговори на 1 среща от Месинджъра', need: 1, reward: 9 },
];
const Quest = {
  ensure() {
    const q = Save.data.quests;
    if (q.day !== Save.data.day) {
      q.day = Save.data.day;
      q.list = shuffle(QUEST_POOL.slice()).slice(0, 3).map(x => ({ id: x.id, label: x.label, need: x.need, reward: x.reward, have: 0, claimed: false }));
    }
    return q.list;
  },
  progress(id, n = 1) {
    for (const q of Save.data.quests.list) if (q.id === id && !q.claimed && q.have < q.need) {
      q.have += n;
      if (q.have >= q.need) { SFX.play('tg'); UI.toast('🎯 Мисия готова: „' + q.label + '“ — наградата е в раницата (Мисии).', 3800, null, { priority: 2, group: 'quest' }); TG.notify('Задачник', 'Мисия готова: ' + q.label + '. Награда: ' + q.reward + ' лв.', true); }
    }
  },
  claim(i) {
    const q = Save.data.quests.list[i]; if (!q || q.claimed || q.have < q.need) return false;
    q.claimed = true; Ledger.earn(q.reward, 'misc'); SFX.play('coin'); Save.save();
    return true;
  }
};

const Daily = {
  lastDay: 0,
  tick() {
    if (Game.day === this.lastDay) return;
    const first = this.lastDay === 0; this.lastDay = Game.day;
    if (first) return;
    Save.news('Ден ' + Game.day + '.');
    this.managerDay(); // първо заплатата на Иван, после рекламите — да обработва веднага
    Economy.farmDaily(Game.day); // растеж + раждане през 6 дни + чистота на кошарата
    if (typeof V5 !== 'undefined') V5.daily(); // v5: наем/ток/заплати цех, данък седмично, цели, ментор, офлайн производство
    this.simulateAds(); this.arrivals();
    Bourse.tick(); PTest.roll(); Quest.ensure(); this.refreshOlxShop();
    // банка: лихва 3%/ден + просрочие
    const loan = Save.data.loan;
    if (loan.amount > 0) {
      loan.amount = Math.round(loan.amount * (1 + (typeof Academy !== 'undefined' ? Academy.loanRate() : 0.02)));
      const held = Game.day - loan.takenDay;
      if (held === 3) TG.notify('Банка „Дядо Панда“', 'Дългът ти е ' + loan.amount + ' лв. „Плащаш ли скоро? Питам за приятел.“');
      if (held >= 5) { Crime.add(8, '🏋️ Лихварят от банка „Дядо Панда“ подаде сигнал — полицията те следи за дълга!'); }
    }
    // дъжд
    Save.data.rain = Math.random() < 0.25;
    if (Save.data.rain) { Save.news('Дъждовен ден. Козите са философски настроени.'); Rain.set(true); UI.toast('🌧 Започва да дъжди. Улиците са мокри, полицията — под чадър.', 4000); }
    else Rain.set(false);
    Save.save();
  },
  // ---------- помощник Иван (автоматизация) ----------
  managerDay() {
    const d = Save.data;
    const ivan = d.site.ivan || { n: 0, sum: 0 };
    const farmY = d.ivanFarm || { n: 0, sum: 0, items: {} };
    const farmItems = Object.keys(farmY.items || {}).map(id => Economy.itemName(id) + ' ×' + farmY.items[id]).join(', ');
    const yesterday = (farmY.n ? ' Вчера събрах от животните: ' + farmItems + ' (~' + farmY.sum + ' лв, складирани ' + (d.owned.warehouse ? 'в склада' : 'на рафта у дома') + ').' : '') +
      ((farmY.served || farmY.fed) ? ' Обслужих ' + (farmY.served || 0) + ' животни, нахраних ' + (farmY.fed || 0) + (farmY.cleaned ? ', почистих кошарата ' + farmY.cleaned + ' пъти' : '') + '.' : '') +
      (ivan.n ? ' Вчера изпратих ' + ivan.n + ' поръчки за +' + ivan.sum + ' лв (вече са в баланса).' : '');
    if (!d.owned.manager) return;
    if (d.money < 75) {
      UI.toast('⚠ Иван е без заплата (75 лв) — днес НЕ обработва поръчки и НЕ обслужва животните (' + Economy.animalsInPasture().length + ' бр. чакат теб).', 5200, null, { priority: 3, group: 'ivan' });
      TG.notify('Помощникът Иван', 'Няма заплата — днес почивам. Поръчките и всички ' + Economy.animalsInPasture().length + ' животни чакат теб (храна, събиране, чистене).' + yesterday, true);
      d.site.ivan = { n: 0, sum: 0 }; d.ivanFarm = { n: 0, sum: 0, items: {}, served: 0, fed: 0, cleaned: 0, hayUsed: 0 };
      return;
    }
    Ledger.spend(75, 'salary');
    d.managerPaidDay = Game.day;
    d.site.ivan = { n: 0, sum: 0 }; d.ivanFarm = { n: 0, sum: 0, items: {}, served: 0, fed: 0, cleaned: 0, hayUsed: 0 };
    // сутрешна грижа за ВСИЧКИ животни: храна + цялата продукция + чистене, без лимит
    const care = Economy.ivanCareAll({ morning: true });
    TG.notify('Помощникът Иван', 'Дневен отчет: заплата 75 лв.' +
      (care.total ? ' Обслужих всички ' + care.served + ' животни: нахраних ' + care.fed + ' (−' + care.hayUsed + ' сено, остават ' + d.farm.hay + '), събрах ' + care.collected + ' готови продукта' + (care.cleaned ? ', почистих кошарата (чистота ' + Math.round(d.farm.clean) + '%)' : '') + '.' : ' В кошарата няма животни.') +
      (care.hayMissing ? ' ⚠ Сеното не стигна — трябват още ' + care.hayMissing + ' бали (бай Мишо, 8 лв/бала).' : '') +
      yesterday +
      (!farmY.n && !ivan.n && !care.collected ? ' Спокойна смяна. Разгледах каталога с манджи.' : '') +
      ' Днес пак събирам от всички животни и обработвам поръчките автоматично.');
  },
  // ---------- ОЛХ пазар ----------
  refreshOlxShop() {
    const o = Save.data.olx;
    o.shop = [];
    const n = randi(4, 7);
    const pool = OLX_SHOP_POOL.slice();
    for (let i = 0; i < n && pool.length; i++) {
      const e = pool.splice(randi(0, pool.length - 1), 1)[0];
      const l = { t: e.t, id: e.id, q: e.q, p: e.p, n: e.n };
      if (e.t === 'card') { l.p = Math.round(e.p * rand(0.8, 1.3)); }
      else if (e.t === 'item') l.p = Math.max(2, Math.round(e.p * rand(0.8, 1.3)));
      o.shop.push(l);
    }
    // хитовете понякога се появяват за препродажба
    const hits = Object.keys(Save.data.hits);
    if (hits.length && Math.random() < 0.6) { const id = choice(hits); o.shop.push({ t: 'item', id, q: randi(2, 6), p: Math.max(3, Math.round(Save.data.hits[id].price * rand(0.7, 0.95))), n: 'ХИТ продукти: ' + Economy.itemName(id) + ' (излишъци от вносител)' }); }
  },
  // ---------- реклами ----------
  funnelBonus() {
    const f = Save.data.funnel, r = { ctr: 1, cvr: 1, aov: 1 };
    for (const stage of ['tofu', 'mofu', 'bofu']) { const pick = f[stage]; const def = FUNNEL[stage].find(x => x.id === pick); if (def) { if (def.ctr) r.ctr *= def.ctr; if (def.cvr) r.cvr *= def.cvr; if (def.aov) r.aov *= def.aov; } }
    return r;
  },
  simulateAds() {
    const A = Save.data.ads; A.today = A.today || {};
    const s = Save.data.site, lvl = Site.level(), fb = this.funnelBonus();
    const active = A.campaigns.filter(c => c.daysLeft > 0);
    if (!active.length) return;
    // без сайт/обяви рекламата няма какво да продава — паузира се БЕЗ да харчи
    // (преди: харчеше, „правеше продажби“ само в метриките и дори гърмеше без обяви)
    if (!s.created || !s.items.length) {
      for (const c of active) c.paused = true;
      TG.notify('ЛайкБук Ads', 'Кампаниите са на пауза: нямаш активни обяви в сайта. Добави продукти в „МоятСайт“ — бюджетът не се харчи напразно.');
      Save.save();
      return;
    }
    const aov = s.items.reduce((a, b) => a + b.price, 0) / s.items.length;
    let totalConv = 0, totalCost = 0;
    for (const c of A.campaigns) {
      if (c.daysLeft <= 0) continue;
      if (Save.data.money < c.daily) { c.paused = true; continue; }
      c.paused = false; c.daysLeft--;
      const cost = Math.max(1, Math.round(c.daily * rand(0.9, 1.1))); Ledger.spend(cost, 'ads'); c.spent += cost; totalCost += cost;
      const aud = AUDIENCES[c.audience], cre = CREATIVES[c.creative];
      let fit = 1; { let f = 0; for (const it of s.items) { const k = ITEMS[it.item] ? ITEMS[it.item].k : 'toy'; f += aud.fit[k] === undefined ? 1 : aud.fit[k]; } fit = f / s.items.length; }
      const cpm = aud.cpm * cre.cpm * rand(0.85, 1.15), imp = Math.round(cost / cpm * 1000);
      const ctr = 0.011 * cre.ctr * fb.ctr * rand(0.8, 1.2), clicks = Math.round(imp * ctr);
      const cvr = 0.014 * (1 + lvl * 0.08) * fb.cvr * (typeof Academy !== 'undefined' ? Academy.adMult() : (Save.data.cert.marketing ? 1.3 : 1)) * (typeof V5 !== 'undefined' ? V5.season().mult : 1) * (cre.cvr || 1) * fit * rand(0.8, 1.2);
      // конверсии: биномно приближение без цикъл върху хиляди кликове
      const mean = clicks * cvr;
      let conv = Math.max(0, Math.round(mean + (Math.random() + Math.random() + Math.random() - 1.5) * Math.sqrt(Math.max(1, mean))));
      conv = Math.min(conv, 90); // таван за един ден/кампания — опашката пак се обработва докрай
      // ВСЯКА конверсия става истинска поръчка (преди: максимум 8 в опашката, останалите изчезваха,
      // а „приходът“ в метриките никога не влизаше в баланса)
      let orderValue = 0;
      const pool = []; for (const it of s.items) pool.push([it, Save.data.hits[it.item] ? 2.4 : 1]);
      for (let i = 0; i < conv; i++) {
        const o = Site.newOrder(weighted(pool), fb.aov, Save.data.owned.manager ? 1200 : 600, true);
        orderValue += o.price;
      }
      s.visits += clicks;
      const row = { day: Game.day, cost: Math.round(cost), imp, clicks, ctr: clicks / Math.max(1, imp) * 100, cpc: clicks ? cost / clicks : 0, cpm, conv, cpa: conv ? cost / conv : 0, revenue: Math.round(orderValue), roas: cost ? orderValue / cost : 0 };
      c.results.push(row); if (c.results.length > 14) c.results.shift();
      totalConv += conv;
    }
    Save.data.ads.summary = { day: Game.day, conv: totalConv, cost: totalCost };
    if (totalConv) {
      SFX.play('coin');
      const auto = Site.ivanActive();
      TG.notify('ЛайкБук Ads', 'Кампаниите донесоха ' + totalConv + ' поръчки (разход ' + totalCost + ' лв). ' + (auto ? 'Иван ги опакова и изпраща автоматично — парите влизат в баланса, виж Бизнес центъра.' : 'Обработи ги в „МоятСайт“ (опаковане + Еконт) или наеми Иван за пълно авто.'), true);
      UI.toast('📣 Рекламите: +' + totalConv + ' поръчки! ' + (auto ? 'Иван ги обработва 💰' : 'Обработи ги в „МоятСайт“.'), 4200, null, { priority: 2, group: 'orders' });
    } else if (totalCost) {
      TG.notify('ЛайкБук Ads', 'Днес кампаниите похарчиха ' + totalCost + ' лв без поръчки. Смени аудитория/креатив или провери цените.');
    }
    Save.save(); UI.hud();
  },
  // ---------- доставки ----------
  order(entry) {
    const disc = (typeof V5 !== 'undefined') ? V5.supplierDiscount(entry.vendor || 'direct') : 0;
    const price = Math.max(1, Math.round(entry.price * (1 - disc)));
    if (Save.data.money < price) return false;
    Ledger.spend(price, 'imports');
    if (Save.data.stats) Save.data.stats.stockBought += entry.qty || 0;
    Save.data.cn.push({ id: entry.id, qty: entry.qty, day: Game.day + entry.days, random: !!entry.random, defect: entry.defect || 0, vendor: entry.vendor || 'direct', customs: entry.vendor === 'alibaba' ? Math.round(entry.price * 0.25) : 0 });
    Save.save(); return true;
  },
  arrivals() {
    const list = Save.data.cn; if (!list.length) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i]; if (o.day > Game.day) continue;
      list.splice(i, 1);
      const who = o.vendor === 'aliex' ? 'Али Експрес' : o.vendor === 'alibaba' ? 'Али Баба' : 'Директ.кн';
      // митница при Али Баба
      if (o.vendor === 'alibaba' && o.customs) {
        if (Math.random() < 0.3) {
          if (Save.data.money >= o.customs) { Ledger.spend(o.customs, 'imports'); TG.notify('Митница', 'Пратката от Али Баба чака такса ' + o.customs + ' лв. Платена. „Пакети? Какви пакети?“'); }
          else { o.qty = Math.round(o.qty * 0.85); TG.notify('Митница', 'Нямаше пари за таксата — задържаха 15% от бройките. Бюрокрацията е реална.'); }
        }
      }
      let ids = [[o.id, o.qty]];
      if (o.random) ids = [[choice(['cn_plush', 'cn_robot', 'cn_ball', 'cn_car']), randi(20, 80)], [choice(['stone', 'cap', 'marker']), randi(5, 30)]];
      const clean = [];
      for (const [id, q] of ids) {
        let n = q; if (o.defect) { const bad = Math.round(q * o.defect * (typeof Academy !== 'undefined' ? Academy.defectMult() : (Save.data.cert.logistics ? 0.5 : 1))); n -= bad; UI.toast('От ' + q + ' бр. ' + Economy.itemName(id) + ' — ' + bad + ' дефектни. Такива са глобалните вериги.'); }
        if (n > 0) clean.push([id, n]);
      }
      SFX.play('hammer');
      if (Save.data.owned.warehouse) {
        for (const [id, n] of clean) Economy.store(id, n);
        TG.notify('Внос', who + ': пратката е доставена директно в склада (' + clean.map(([id, n]) => Economy.itemName(id) + ' ×' + n).join(', ') + ').', true);
        UI.toast('📦 Доставка от ' + who + ' е в склада: ' + clean.map(([id, n]) => Economy.itemName(id) + ' ×' + n).join(', '), 3800, null, { priority: 2, group: 'delivery' });
      } else {
        for (const [id, n] of clean) Save.data.logistics.customs.push({ id, qty: n, who, day: Game.day });
        const totalQty = clean.reduce((a, x) => a + x[1], 0);
        TG.notify('Митница', who + ': пратката чака на митницата (' + clean.map(([id, n]) => Economy.itemName(id) + ' ×' + n).join(', ') + '). Вземи я с буса (капацитет 99) и я разтовари на рафта у дома. Без бус стоката си чака тук — не се губи.', true);
        UI.toast('📦 Вносът е на МИТНИЦАТА: ' + totalQty + ' бр. — вземи го с буса (99) до рафта у дома.', 4500, null, { priority: 2, group: 'delivery' });
      }
      Save.news('Доставка: ' + (o.random ? 'мистериозна кутия' : Economy.itemName(o.id)) + ' от ' + who + (Save.data.owned.warehouse ? ' (склад).' : ' (митница).'));
      UI.hud();
    }
  },
  // ---------- мандра ----------
  canProcess(p) { for (const k in p.need) if (Economy.total(k) < p.need[k]) return false; return true; },
  process(p) {
    if (!this.canProcess(p)) return false;
    for (const k in p.need) Economy.take(k, p.need[k]);
    Economy.store(p.out, 1); SFX.play('craft'); Save.save(); return true;
  }
};
