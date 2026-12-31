'use strict';
/* =====================================================================
   17_business_polish.js — v5.0: реален бизнес (P&L, паричен поток, данък,
   репутация/ревюта, връщания, доставчици и преговори, сезонност, KPI),
   tutorial, дневни бизнес цели, ментор, настройки, кредити, меню арт.
   ===================================================================== */
const V5_SUPPLIERS = [
  { id: 'direct', n: 'Директ.кн', price: 'средни', days: '2–5 дни', rel: 'надежден', note: 'Баланс цена/бързина. Добър старт.' },
  { id: 'aliex', n: 'Али Експрес', price: 'по-ниски', days: 'по-дълги', rel: 'средна', note: 'Евтино, но чакаш и качеството варира.' },
  { id: 'alibaba', n: 'Али Баба', price: 'най-ниски на едро', days: 'дълги + митница', rel: 'едро', note: 'Големи партиди, митническа такса понякога.' },
  { id: 'raw_local', n: 'Суровини: Местен склад', price: '×1.15', days: 'веднага', rel: 'висока', note: 'За цеха, когато опашката чака.' },
  { id: 'raw_bulk', n: 'Суровини: Палета & Ко', price: '×0.88', days: '2 дни', rel: 'средна', note: 'Планирай суровините предварително.' },
  { id: 'raw_cheap', n: 'Суровини: Без въпроси', price: '×0.72', days: '1 ден', rel: '13% дефекти', note: 'Евтино, но дефектите ядат маржа.' },
];
const MENTOR_TIPS = [
  'Паричният поток е кислород: печалба на хартия не плаща заплати. Дръж резерв за 3–5 дни разходи.',
  'Маржът е крал: продукт за 2 €, продаден за 6, е по-добър от продукт за 20, продаден за 22 — ако се върти бързо.',
  'Реинвестирай печалбата: стока → продажби → повече стока/машини. Но първо си плати храната и резерва.',
  'Рекламата без добра страница е вода в пробита кофа. Първо цена и снимка, после бюджет.',
  'ROAS под 2 при тънък марж обикновено е загуба. Смятай: приход − стока − доставка − реклама = истина.',
  'Складът е замразени пари. Ако нещо стои 7 дни, намали цената или го вържи в комплект.',
  'Качеството е най-евтината реклама: едно добро ревю продава седмици наред.',
  'Не купувай машина с последната си цент. Остави пари за суровини и надници.',
  'Тествай малко, скалирай печелившото. Това важи за продукти, реклами и цехове.',
  'Договорът за дърва е урок по труд: сигурна цена срещу количество и срок. Така работят и големите бизнеси.',
  'Гладният бос взима лоши решения. Яж, спи, после преговаряй.',
  'Доставчикът не е съдба: преговаряй, сравнявай срокове и дефекти, не само цена.',
  'Сезонът движи търсенето: преди празници зареждай, в затишие пази кеш.',
  'KPI таблото е таблото на колата: гледай го, преди да светне червената лампа.',
];
const V5 = {
  // сезонност: 28-дневен цикъл
  season(day) {
    const d = ((day || Game.day) - 1) % 28;
    if (d < 7) return { name: 'Пролетно събуждане', mult: 1.08, note: 'Хората излизат и купуват играчки за навън.' };
    if (d < 14) return { name: 'Летен пик', mult: 1.22, note: 'Ваканция! Търсенето е най-високо — зареждай предварително.' };
    if (d < 21) return { name: 'Есенно затишие', mult: 0.9, note: 'Училище и разходи — търсенето пада. Пази кеш, тествай продукти.' };
    return { name: 'Празничен сезон', mult: 1.35, note: 'Подаръци навсякъде! Най-силните продажби, но и най-скъпата реклама.' };
  },
  supplierDiscount(id) {
    const b = Save.data.business;
    return clamp((b.negotiated[id] || 0) + Academy.supplierBonus(), 0, 0.3);
  },
  negotiate(id) {
    const b = Save.data.business;
    if (b.negotiateDay[id] === Game.day) { UI.toast('Днес вече преговаря с този доставчик. Утре пак — постоянството е сила, спамът не.'); return false; }
    b.negotiateDay[id] = Game.day;
    const cur = b.negotiated[id] || 0;
    if (cur >= 0.18) { UI.toast('Доставчикът вече е дал максимална отстъпка (' + Math.round(cur * 100) + '%).'); return false; }
    const chance = 0.45 + Academy.level('finance') * 0.12 + Math.min(0.15, Save.data.rep * 0.002);
    if (Math.random() < chance) {
      b.negotiated[id] = Math.min(0.18, cur + 0.04);
      SFX.play('coin'); Save.save();
      UI.toast('🤝 Договорено! −' + Math.round(b.negotiated[id] * 100) + '% при този доставчик занапред. Урок: цената е разговор, не присъда.', 4600);
      return true;
    }
    SFX.play('deny'); Save.save();
    UI.toast('Доставчикът отказа: „Цените ми са като слънцето — не се местят.“ Опитай утре или след курс по финанси.', 4200);
    return false;
  },
  // P&L от ledger: днес или последните N дни
  pnl(days) {
    const L = Save.data.ledger, earnBy = {}, spendBy = {};
    const addAll = (dst, src) => { for (const k in src) dst[k] = (dst[k] || 0) + src[k]; };
    addAll(earnBy, L.today.earn); addAll(spendBy, L.today.spend);
    const hist = (L.hist || []).slice(-(days - 1));
    hist.forEach(h => { addAll(earnBy, h.earnBy || {}); addAll(spendBy, h.spendBy || {}); });
    const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
    const revenue = sum(earnBy), costs = sum(spendBy);
    const cogs = (spendBy.imports || 0) + (spendBy.raw || 0);
    const gross = revenue - cogs;
    return { revenue, costs, cogs, gross, net: revenue - costs, earnBy, spendBy,
      ads: spendBy.ads || 0, wages: (spendBy.wages || 0) + (spendBy.salary || 0),
      rent: spendBy.rent || 0, utilities: spendBy.utilities || 0, tax: spendBy.tax || 0,
      returns: spendBy.returns || 0, margin: revenue ? Math.round(gross / revenue * 100) : 0 };
  },
  cashRunway() {
    const dailyFixed = (typeof Factory !== 'undefined' ? Factory.fixedPerDay() : 0) + (Save.data.owned.manager ? 75 : 0) + 12;
    return dailyFixed ? Math.floor(Save.data.money / dailyFixed) : 99;
  },
  kpi() {
    const s = Save.data.site, b = Save.data.business;
    const visits = s.visits || 0, orders = b.kpi.orders || s.sales || 0;
    const aov = orders ? Math.round((b.kpi.revenue || s.totalEarned || 0) / orders) : 0;
    const stock = Ledger.invValue();
    const week = this.pnl(7);
    return {
      conv: visits ? (orders / visits * 100).toFixed(1) : '—',
      aov, rating: b.rating.toFixed(1), returns: b.returns,
      margin: week.margin, stock, turnover: stock ? (week.cogs / Math.max(1, stock)).toFixed(2) : '—',
      runway: this.cashRunway(), season: this.season(),
    };
  },
  // ---- tutorial ----
  TUTORIAL: [
    { id: 'money', text: 'Изкарай първите пари: продай играчка на дете, работи в кафенето или събери нещо за продаване.', check: () => Save.data.deals > 0 || Save.data.money >= 25 || Ledger.todaySum('earn') > 0, reward: 7 },
    { id: 'stock', text: 'Купи или изработи стока за продаване (магазин, ОЛХ или занаят в раницата).', check: () => (Save.data.stats.stockBought || 0) > 0 || Object.keys(Save.data.inv).length >= 3, reward: 7 },
    { id: 'food', text: 'Нахрани се: бистрото до магазина (баница 10 €), кухнята вкъщи или храна от раницата 🎒.', check: () => (Save.data.stats.meals || 0) > 0, reward: 6 },
    { id: 'online', text: 'Пусни онлайн продажби: компютър (350 €) → сайт → обява → първа поръчка. Или реклама, ако вече имаш сайт.', check: () => Save.data.site.created && Save.data.site.items.length > 0, reward: 14 },
    { id: 'learn', text: 'Учи бизнес: отвори Академията в компютъра и завърши един урок (Маркетинг е добър старт).', check: () => (Save.data.stats.lessons || 0) > 0, reward: 10 },
  ],
  tutorialCheck() {
    const t = Save.data.tutorial;
    if (t.done) return;
    while (t.step < this.TUTORIAL.length && this.TUTORIAL[t.step].check()) {
      const s = this.TUTORIAL[t.step];
      if (!t.rewarded[s.id]) { t.rewarded[s.id] = true; Ledger.earn(s.reward, 'misc'); }
      t.step++;
      SFX.play('levelup');
      if (t.step >= this.TUTORIAL.length) {
        t.done = true;
        UI.toast('🎓 Tutorial завършен! Вече си бос: продавай, учи, произвеждай, храни се. Дневните цели са горе в HUD-а.', 5600);
        TG.notify('Менторът бай Бизнес', 'Завърши основите. Сега скалирай: Академия, цех, реклами с ROAS над 2 и резерв за лоши дни.');
      } else {
        UI.toast('✅ Стъпка готова (+' + s.reward + ' €). Следваща цел: ' + this.TUTORIAL[t.step].text, 5600);
      }
      Save.save(); UI.hud();
    }
  },
  // ---- дневни бизнес цели ----
  ensureGoals() {
    const g = Save.data.goals;
    if (g.day === Game.day && g.list.length) return g.list;
    const st = Save.data.stats, s = Save.data.site;
    const pool = [
      { id: 'sales', label: 'Продай 3 поръчки от сайта', need: 3, reward: 8, base: s.sales || 0, cur: () => Save.data.site.sales || 0 },
      { id: 'meals', label: 'Яж 2 пъти днес (босът се храни)', need: 2, reward: 4, base: st.meals || 0, cur: () => Save.data.stats.meals || 0 },
      { id: 'lesson', label: 'Завърши 1 урок в Академията', need: 1, reward: 7, base: st.lessons || 0, cur: () => Save.data.stats.lessons || 0 },
      { id: 'stock', label: 'Зареди стока/суровини (20 бр.)', need: 20, reward: 6, base: st.stockBought || 0, cur: () => Save.data.stats.stockBought || 0 },
      { id: 'produce', label: 'Произведи 10 играчки в цеха', need: 10, reward: 10, base: st.produced || 0, cur: () => Save.data.stats.produced || 0 },
      { id: 'wood', label: 'Продай 15 трупи дърва', need: 15, reward: 7, base: st.woodSold || 0, cur: () => Save.data.stats.woodSold || 0 },
      { id: 'earn', label: 'Изкарай 100 € приход днес', need: 100, reward: 7, base: 0, cur: () => Ledger.todaySum('earn') },
    ];
    // избираме 3 според състоянието: винаги хранене/приход + релевантни
    const picks = [pool[6], pool[1]];
    if (Save.data.site.created) picks.push(pool[0]);
    else if (typeof Factory !== 'undefined' && Factory.has()) picks.push(pool[4]);
    else picks.push(pool[2]);
    g.day = Game.day;
    g.list = picks.map(p => ({ id: p.id, label: p.label, need: p.need, reward: p.reward, base: p.base, claimed: false }));
    Save.save();
    return g.list;
  },
  goalProgress(g) {
    const map = {
      sales: () => Save.data.site.sales || 0, meals: () => Save.data.stats.meals || 0,
      lesson: () => Save.data.stats.lessons || 0, stock: () => Save.data.stats.stockBought || 0,
      produce: () => Save.data.stats.produced || 0, wood: () => Save.data.stats.woodSold || 0,
      earn: () => Ledger.todaySum('earn'),
    };
    const cur = map[g.id] ? map[g.id]() : g.base;
    return clamp(cur - (g.base || 0), 0, g.need);
  },
  goalText() {
    const t = Save.data.tutorial;
    if (t && !t.done && t.started) return '🎓 ' + this.TUTORIAL[Math.min(t.step, this.TUTORIAL.length - 1)].text;
    const list = this.ensureGoals();
    const open = list.find(g => !g.claimed);
    if (!open) return '🎯 Дневните цели са готови ✓';
    return '🎯 ' + open.label + ' (' + this.goalProgress(open) + '/' + open.need + ', +' + open.reward + ' €)';
  },
  claimGoal(i) {
    const g = Save.data.goals.list[i];
    if (!g || g.claimed || this.goalProgress(g) < g.need) return false;
    g.claimed = true; Ledger.earn(g.reward, 'misc'); SFX.play('coin'); Save.save(); UI.hud();
    UI.toast('🎯 Цел изпълнена: ' + g.label + ' (+' + g.reward + ' €)', 3600);
    return true;
  },
  mentorTip(force) {
    if (!Save.data.settings.mentor && !force) return;
    const m = Save.data.mentor;
    if (!force && m.lastDay === Game.day) return;
    m.lastDay = Game.day;
    let tip;
    if (Save.data.money < 60) tip = 'Балансът е нисък. Спри рекламите, продай склад, събери дърва или работи — кешът е кислород.';
    else if (Save.data.needs.hunger < 35) tip = 'Гладен бос = бавен бос. Баницата в бистрото е 5 € и се изплаща за минути работа.';
    else if (typeof Factory !== 'undefined' && Factory.has() && Factory.F().queue.length && !Factory.canMake(Factory.F().queue[0].item)) tip = 'Цехът чака суровини. Планирай доставките 2 дни напред — празна машина пак яде поддръжка.';
    else if (Ledger.invValue() > Save.data.money * 3 && Save.data.money < 500) tip = 'Имаш много пари в склад и малко кеш. Намали цени/пусни комплект и обърни стоката в пари.';
    else { tip = MENTOR_TIPS[m.idx % MENTOR_TIPS.length]; m.idx++; }
    TG.notify('Менторът бай Бизнес', tip + ' (Сезон: ' + this.season().name + ' ×' + this.season().mult + ' търсене.)');
    Save.save();
  },
  daily() {
    if (typeof Factory !== 'undefined') Factory.daily();
    // седмичен данък: 5% от седмичната печалба (само ако е положителна), с облекчение от Финанси L2
    if (Game.day > 1 && Game.day % 7 === 1) {
      const week = this.pnl(7);
      if (week.net > 0) {
        const tax = Math.max(1, Math.round(week.net * 0.11 * Academy.taxMult()));
        Ledger.spend(tax, 'tax'); Save.data.business.taxPaid += tax;
        TG.notify('Данъчна служба „Усмивка“', 'Седмичен данък: ' + tax + ' € (11% от печалбата ' + week.net + ' €' + (Academy.taxMult() < 1 ? ', с облекчение от курс Финанси' : '') + '). Бизнесът расте, държавата забелязва.');
      }
    }
    this.ensureGoals();
    this.mentorTip(false);
    const b = Save.data.business;
    if (Save.data.money < 40 && b.lowCashWarnDay !== Game.day) {
      b.lowCashWarnDay = Game.day;
      TG.notify('Менторът бай Бизнес', '⚠ Нисък баланс (' + Save.data.money + ' €). Резервът ти стига за ~' + this.cashRunway() + ' дни фиксирани разходи. Продай стока, спри реклами, не взимай заем без план.');
    }
  },
  tick(dt) {
    if (Game.state === 'menu') return;
    if (typeof Food !== 'undefined') Food.tick(dt);
    if (typeof Factory !== 'undefined') Factory.tick(dt);
    this._t = (this._t || 0) + dt;
    if (this._t > 4) { this._t = 0; this.tutorialCheck(); Save.data.lastSeen = Date.now(); }
  },
  // офлайн: разумно производство при продължаване
  offline() {
    const last = Save.data.lastSeen || 0;
    Save.data.lastSeen = Date.now();
    if (!last || typeof Factory === 'undefined' || !Factory.has()) return;
    const awaySec = Math.min(4 * 3600, (Date.now() - last) / 1000);
    if (awaySec < 300) return;
    const units = Math.floor(Factory.rate().perSec * awaySec * 0.5);
    const made = Factory.produce(Math.min(300, units));
    if (made) setTimeout(() => UI.toast('🏭 Докато те нямаше, цехът произведе ' + made + ' бр. (офлайн смяна, 50% ефективност).', 5200), 1200);
  },
  menuArt() {
    const c = document.getElementById('menuArt');
    if (!c || !c.getContext) return;
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    const ids = ['made_plush', 'machine_robotline', 'banitsa', 'cert', 'salon_car', 'made_robot', 'factory', 'course_marketing'];
    ids.forEach((id, i) => {
      try {
        const spr = Sprites.get(id, 64);
        const px = 28 + i * 86, py = 26 + (i % 2) * 14;
        x.fillStyle = 'rgba(255,255,255,.14)';
        x.beginPath(); x.arc(px + 32, py + 32, 38, 0, 7); x.fill();
        x.drawImage(spr, px, py, 64, 64);
      } catch (e) { /* спрайтът липсва — менюто пак работи */ }
    });
  },
};
// сайт: трафик от Академия „Магазин“ + сезон + рейтинг
if (typeof Site !== 'undefined' && Site.trafficMult) {
  const _traffic = Site.trafficMult.bind(Site);
  Site.trafficMult = function () {
    return _traffic() * Academy.siteMult() * V5.season().mult * (0.9 + Save.data.business.rating * 0.025);
  };
  const _record = Site.recordSale.bind(Site);
  Site.recordSale = function (o, net) {
    _record(o, net);
    const b = Save.data.business;
    b.kpi.orders++; b.kpi.revenue += net;
    const cost = ITEMS[o.item] && ITEMS[o.item].made && typeof Factory !== 'undefined' ? Factory.unitCost(o.item) : Math.round((ITEMS[o.item] ? ITEMS[o.item].v || 0 : 0) * 0.35);
    b.kpi.cogs += Math.round(cost);
    if (Save.data.stats) Save.data.stats.sales++;
    // ревюта и връщания — рядко, без спам при автоматизация на Иван
    const roll = Math.random();
    if (roll < 0.05) {
      const stars = clamp(Math.round(b.rating + rand(-0.6, 0.9)), 3, 5);
      b.rating = clamp((b.rating * b.ratingN + stars) / (b.ratingN + 1), 1, 5); b.ratingN++;
      const texts = ['Бърза доставка, детето е щастливо!', 'Качеството е топ, ще поръчам пак.', 'Опаковката мирише на гордост.', 'Тошо е бос. Това е ревюто.'];
      b.reviews.unshift({ stars, text: choice(texts), item: o.item, day: Game.day });
      b.reviews = b.reviews.slice(0, 12);
    } else if (roll > 1 - 0.05 * Academy.returnMult() && Game.time - (b._returnT || -99) > 90) {
      b._returnT = Game.time; b.returns++;
      const refund = Math.max(1, Math.round(net * 0.9));
      Ledger.spend(refund, 'returns');
      if (Math.random() < 0.5) Economy.store(o.item, 1);
      b.rating = clamp(b.rating - 0.05, 1, 5);
      TG.notify('МоятСайт', 'Връщане/рекламация: ' + Economy.itemName(o.item) + ' — върнати ' + refund + ' € на клиента. Качеството и описанието свалят връщанията (курс „Магазин“).');
    }
  };
}
// ---------- UI: бизнес център ----------
UI.biz = function () {
  UI.openPanel('biz', '📊 Бизнес център — P&L, KPI, доставчици', body => {
    const k = V5.kpi(), today = V5.pnl(1), week = V5.pnl(7);
    body.appendChild(el('div', 'auto-banner ok', '⭐ Рейтинг <b>' + k.rating + '/5</b> (' + Save.data.business.ratingN + ' ревюта) · сезон: <b>' + k.season.name + '</b> ×' + k.season.mult + ' търсене · кеш резерв: <b>~' + k.runway + ' дни</b>'));
    body.appendChild(el('p', 'small muted', k.season.note));
    const table = (title, p) => {
      body.appendChild(el('h3', '', title));
      const rows = [
        ['Приходи', p.revenue], ['COGS (стока/суровини)', -p.cogs], ['Брутна печалба (марж ' + p.margin + '%)', p.gross],
        ['Реклама', -p.ads], ['Заплати/надници', -p.wages], ['Наем', -p.rent], ['Ток/поддръжка', -p.utilities],
        ['Данъци', -p.tax], ['Връщания', -p.returns], ['Всички разходи', -p.costs], ['ЧИСТА ПЕЧАЛБА', p.net],
      ];
      const t = el('div', 'pnl');
      rows.forEach(([n, v]) => t.appendChild(el('div', 'pnl-row' + (n.startsWith('ЧИСТА') ? ' total' : ''), '<span>' + n + '</span><b class="' + (v >= 0 ? 'pos' : 'neg') + '">' + (v >= 0 ? '+' : '') + v + ' €</b>')));
      body.appendChild(t);
    };
    table('Днес (P&L)', today);
    table('Последни 7 дни (P&L)', week);
    body.appendChild(el('h3', '', 'KPI табло'));
    const grid = el('div', 'grid'); body.appendChild(grid);
    [['Конверсия', k.conv + '%', 'поръчки / посещения'], ['Средна поръчка', k.aov + ' €', 'AOV'],
     ['Брутен марж (7 дни)', k.margin + '%', 'след COGS'], ['Склад (стойност)', k.stock + ' €', 'замразени пари'],
     ['Оборот на склад', k.turnover, 'COGS / склад (7 дни)'], ['Връщания', k.returns, 'общо'],
     ['Данъци платени', Save.data.business.taxPaid + ' €', '11% седмично от печалбата'], ['Баланс', Save.data.money + ' €', 'кеш']].forEach(([n, v, note]) =>
      grid.appendChild(el('div', 'item', '<b>' + n + '</b><span>' + v + '</span><em>' + note + '</em>')));
    body.appendChild(el('h3', '', 'Доставчици и преговори'));
    body.appendChild(el('p', 'small muted', 'Преговаряй веднъж дневно с всеки доставчик. Успех = трайна отстъпка до −18% (курс Финанси помага). Текуща обща отстъпка включва и академичен бонус.'));
    const list = el('div', 'shop-list'); body.appendChild(list);
    V5_SUPPLIERS.forEach(s => {
      const disc = Math.round(V5.supplierDiscount(s.id) * 100);
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name', '<b>' + s.n + '</b><small>цени: ' + s.price + ' · срок: ' + s.days + ' · надеждност: ' + s.rel + '<br>' + s.note + (disc ? ' · твоя отстъпка: −' + disc + '%' : '') + '</small>'));
      row.appendChild(UI.btn('🤝 Преговаряй', 'primary small', () => { V5.negotiate(s.id); UI.biz(); }, Save.data.business.negotiateDay[s.id] === Game.day));
      list.appendChild(row);
    });
    if (Save.data.business.reviews.length) {
      body.appendChild(el('h3', '', 'Последни ревюта'));
      Save.data.business.reviews.slice(0, 5).forEach(r =>
        body.appendChild(el('p', 'small', '⭐'.repeat(r.stars) + ' „' + esc(r.text) + '“ <span class="muted">(' + Economy.itemName(r.item) + ', ден ' + r.day + ')</span>')));
    }
    body.appendChild(el('h3', '', 'Дневни бизнес цели'));
    V5.ensureGoals().forEach((g, i) => {
      const p = V5.goalProgress(g), row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + g.label + '</b><small>' + p + '/' + g.need + ' · награда ' + g.reward + ' €</small>' + UI.bar(g.need ? p / g.need * 100 : 0, '#22c55e')));
      row.appendChild(UI.btn(g.claimed ? 'Взето ✓' : 'Вземи ' + g.reward + ' €', p >= g.need && !g.claimed ? 'primary small' : 'small', () => { V5.claimGoal(i); UI.biz(); }, g.claimed || p < g.need));
      body.appendChild(row);
    });
    // титла, активи и банка (от стария бизнес център)
    const lvl = Ledger.titleLevel();
    body.appendChild(el('h3', '', '🏆 ' + Ledger.title() + ' · нетна стойност ' + Ledger.netWorth() + ' €'));
    body.appendChild(el('p', 'small', '💼 Пари: ' + Save.data.money + ' € · 📦 Стока: ' + Ledger.invValue() + ' € · 📈 Акции: ' + (typeof Bourse !== 'undefined' ? Bourse.portfolio() : 0) + ' € · титлата дава +' + Math.min(lvl * 2, 10) + '% цена на всичко'));
    body.appendChild(el('h3', '', '🏦 Банка „Дядо Панда“'));
    const loan = Save.data.loan, ratePct = Math.round(Academy.loanRate() * 1000) / 10;
    const daysHeld = loan.amount ? Game.day - loan.takenDay : 0;
    body.appendChild(el('p', '', loan.amount ? 'Дълг: <b>' + loan.amount + ' €</b> (' + daysHeld + ' дни · лихва ' + ratePct + '%/ден)' + (daysHeld >= 5 ? ' · <b style="color:#ff8a8a">ЛИХВАРЯТ ЗВЪНИ НА ПОЛИЦИЯТА!</b>' : '') : 'Нямаш дълг. Лихвата е ' + ratePct + '% на ден — заемай само за сделка с сигурна печалба.' + (Academy.loanRate() < 0.02 ? ' (облекчена от курс Финанси)' : '')));
    const brow = el('div', 'btn-row'); body.appendChild(brow);
    [500, 1500, 5000].forEach(amt => brow.appendChild(UI.btn('Заем ' + amt + ' €', 'primary small', () => {
      Ledger.earn(amt, 'bank'); loan.amount += amt; loan.takenDay = Game.day; SFX.play('coin');
      TG.notify('Банка „Дядо Панда“', 'Заем ' + amt + ' € отпуснат. „Плащаш навреме, ти си момче. Иначе знаеш…“');
      Save.save(); UI.biz(); UI.hud();
    }, loan.amount + amt > 8000)));
    if (loan.amount) brow.appendChild(UI.btn('Върни ' + Math.min(loan.amount, Save.data.money) + ' €', 'small', () => {
      const pay = Math.min(loan.amount, Save.data.money);
      if (!pay) { UI.toast('Нямаш цент за връщане.'); return; }
      Ledger.spend(pay, 'bank'); loan.amount -= pay; loan.repaid = (loan.repaid || 0) + pay;
      if (loan.amount <= 0) { loan.amount = 0; SFX.play('levelup'); UI.toast('Дългът е изчистен! „Право момче.“ — Дядо Панда.'); }
      else UI.toast('Върна ' + pay + ' € Остават ' + loan.amount + ' €');
      Save.save(); UI.biz(); UI.hud();
    }, Save.data.money < 1));
    body.appendChild(UI.btn('🧑‍🏫 Съвет от ментора', 'small', () => { V5.mentorTip(true); UI.toast('Менторът ти писа в Telegram 📱', 2800); }));
  }, { cls: 'wide' });
};
// ---------- UI: настройки и кредити ----------
UI.settings = function (fromMenu) {
  UI.openPanel('settings', '⚙️ Настройки', body => {
    const d = Save.data, st = d.settings;
    const row = (label, val, fn) => {
      const r = el('div', 'shop-row');
      r.appendChild(el('div', 'shop-name', '<b>' + label + '</b>'));
      r.appendChild(UI.btn(val, 'primary small', fn));
      body.appendChild(r);
    };
    row('🎵 Музика', d.music === false ? 'Изключена' : 'Включена', () => { d.music = d.music === false; Save.save(); UI.settings(fromMenu); });
    row('🔊 Звукови ефекти', d.sfx === false ? 'Изключени' : 'Включени', () => { d.sfx = d.sfx === false; Save.save(); UI.settings(fromMenu); });
    row('🖼 Качество на графиката', { auto: 'Авто', high: 'Високо', low: 'Ниско (бързо)' }[st.quality], () => {
      st.quality = st.quality === 'auto' ? 'high' : st.quality === 'high' ? 'low' : 'auto';
      if (typeof Render !== 'undefined' && Render.applyQuality) Render.applyQuality();
      if (typeof R3D !== 'undefined' && R3D.applyQuality) R3D.applyQuality();
      Save.save(); UI.settings(fromMenu);
    });
    // v6.0: изглед 3D първо лице / 2D отгоре + чувствителност на погледа
    const has3d = typeof R3D !== 'undefined' && (R3D.ready || !R3D.failed);
    row('🎮 Изглед', (st.view3d !== false ? '3D първо лице' : '2D отгоре') + (has3d ? '' : ' (3D не е наличен)'), () => {
      st.view3d = st.view3d === false; Save.save();
      if (typeof R3D !== 'undefined') R3D.setEnabled(st.view3d);
      UI.settings(fromMenu);
    });
    row('🖱 Чувствителност на погледа', { 0.5: 'Ниска', 1: 'Нормална', 1.6: 'Висока', 2.4: 'Много висока' }[st.lookSens || 1] || 'Нормална', () => { st.lookSens = st.lookSens === 0.5 ? 1 : st.lookSens === 1 || !st.lookSens ? 1.6 : st.lookSens === 1.6 ? 2.4 : 0.5; Save.save(); UI.settings(fromMenu); });
    row('🧑‍🏫 Менторски съвети', st.mentor ? 'Включени' : 'Изключени', () => { st.mentor = !st.mentor; Save.save(); UI.settings(fromMenu); });
    row('🔔 Известия (по подразбиране: малко)', { all: 'Включени', less: 'По-малко', off: 'Само важни' }[st.notify || 'less'], () => {
      st.notify = st.notify === 'all' || !st.notify ? 'less' : st.notify === 'less' ? 'off' : 'all';
      Save.save(); UI.settings(fromMenu);
      UI.toast(st.notify === 'all' ? '🔔 Известия: включени (едно по едно).' : st.notify === 'less' ? '🔔 Известия: по-малко (без дребните).' : '🔔 Известия: само важни.', 2400, null, { priority: 3, group: 'settings' });
    });
    row('🔠 По-голям текст', st.bigText ? 'Включен' : 'Изключен', () => {
      st.bigText = !st.bigText;
      document.body.classList.toggle('big-text', st.bigText);
      Save.save(); UI.settings(fromMenu);
    });
    row('📈 FPS брояч', st.showFps ? 'Включен' : 'Изключен', () => { st.showFps = !st.showFps; Save.save(); UI.hud(); UI.settings(fromMenu); });
    row('🌿 Намалени анимации', st.reduceMotion ? 'Включени' : 'Изключени', () => {
      st.reduceMotion = !st.reduceMotion;
      document.body.classList.toggle('reduce-motion', st.reduceMotion);
      Save.save(); UI.settings(fromMenu);
    });
    body.appendChild(el('h3', '', 'Увод и tutorial'));
    body.appendChild(UI.btn('🎬 Гледай увода', 'small', () => { UI.closeAll(); UI.intro(); }));
    body.appendChild(UI.btn('🎓 Tutorials / Как се играе', 'small', () => UI.tutorials()));
    body.appendChild(UI.btn('🎓 Започни tutorial отначало', 'small', () => {
      d.tutorial = { step: 0, done: false, started: true, rewarded: d.tutorial.rewarded || {} };
      if (typeof V52 !== 'undefined') V52.startTut(true);
      Save.save(); UI.toast('🎓 Tutorial-ът е рестартиран — картата е фиксирана на екрана.', 2800, null, { priority: 2, group: 'tutorial' }); UI.closeAll();
    }));
    body.appendChild(el('p', 'small muted', 'Запазването е автоматично (3 профила + autosave). Настройките се пазят в профила.'));
  });
};
UI.credits = function () {
  UI.openPanel('credits', '🏆 ИГРАЧКОВИЯТ БОС 4 — v7.0', body => {
    body.appendChild(el('div', 'with-spr', Sprites.img('cert', 'big') + '<div><b>v7.0 „Босът по график“</b> — производство на колекционерски фигурки на 3 станции с качество и варианти, клиенти по телефона с контраоферти и доставка лице в лице, дистрибутори, имоти и работници, банка/фирма/данъци, heat и рангове (Уличен продавач → БОС). Сейфът от v6.1 се мигрира без загуба. Преди това <b>v6.1 „3D, евро и честен труд“</b> — валутата вече е EUR навсякъде, парите се изкарват по-трудно (реклами, награди, лов/риба/дърва, разходи), цехът произвежда само с резервирани суровини и платен производствен разход, 3D моделите са детайлни. Сейфът се пази изцяло. Преди това <b>v6.0 „3D първо лице + структуриран инвентар“</b><small>Играта вече се играе в 3D от първо лице (мишка за поглед, WASD за движение; на телефон — джойстик и плъзгане), с нов структуриран инвентар: категории, търсене, подредба и детайли за всеки предмет. Цялата логика, икономика и сейфовете остават както в предишните версии, а 2D изгледът е запазен като опция. <br><br><b>v5.8 „Фиксирани обучения“</b> — Обученията вече стоят фиксирани спрямо екрана и не пречат на играта: картата на интерактивното обучение е на едно и също място с еднакъв размер във всяка стъпка (и при шофиране не се свива), бутоните са винаги долу в нея, уводът е с фиксирана карта, а главите „Как се играе“ и ловният курс са във фиксиран панел със скрол вътре. Преди това v5.7 „Фиксирани текстове и трафик по платна“: Всички изскачащи текстове излизат на едно и също място горе в средата, в прозорец с еднакъв размер, и не пречат на играта. Известията са много по-малко — само важните; човек на пътя казва нещо само веднъж на ден. Трафикът е фиксиран точно по платната с дясно движение: колите не криволичат, завоите в кръстовището са по дъга към правилното платно, спират на стоп-линията преди пешеходната пътека и тръгват плавно. Преди това v5.6 „Реалистичен град“: градът вече не изглежда евтино: естествени приглушени цветове, трева с петна и суха земя, асфалт с пукнатини, кръпки и износена маркировка, тротоари с плочки и бордюри, вода с пяна по брега и тръстика, сгради с керемиди, витрини, первази и климатици, слоести корони на дърветата, коли с обем, тъмни стъкла и врати, премиум стъклен UI. Паркираните коли са само 8 на логични места (бяха 21). Поправени гличове: плочки без фон, коли/хора/дървета в грешен ред, светофар без пауза, телепорт при завой, застъпващи се коли, NPC заклещени в стени, камера извън картата, дълъг prompt извън телефона. Преди това v5.5: лов 2.0 с zoom, гориво и бензиностанция, риболов по килограм, по-трудна икономика. Обучение в 10 етапа/34 стъпки.</small></div>'));
    body.appendChild(el('p', '', 'Игра, която учи на реален бизнес и труд: марж, паричен поток, ROAS/CAC, склад, качество, преговори и дисциплина — с хумор и без скука.'));
    body.appendChild(el('p', 'small muted', 'Всичко в играта е фикция и пародия. „Специалните стоки“, полицията и дилърът Чочо са измислени и не описват реални хора, стоки или дейности.'));
    body.appendChild(el('p', 'small muted', 'Версия: v7.0 · Ванилия HTML/CSS/JS · Canvas спрайтове, без външни файлове · 3 профила + autosave · PWA (може да се инсталира на телефон).'));
  });
};
