'use strict';
/* =====================================================================
   11_market.js — ОЛХ.бг (обяви: колекция карти и стока; купуване на евтини
                 неща за препродажба; имение!), Борса „Пипи Инвест“,
                 Тест на продукти (намира хитове), Внос: Директ.кн/Али Експрес/Али Баба
   ===================================================================== */

// ---------- ОЛХ ----------
const OLX_NAMES = ['Васко', 'Мария-Ангел', 'Дядо Панда', 'Кирилъ', 'Розката', 'Бай Тодор', 'Елица', 'Чичо Стефчо', 'Гошо_93', 'Мимоза'];
const OLX_SHOP_POOL = [
  { t: 'item', id: 'cn_plush', q: 20, p: 18, n: 'Плюшени мечета (употребявани, „като нови“)' },
  { t: 'item', id: 'ball', q: 8, p: 10, n: 'Топки от гараж разпродажба' },
  { t: 'item', id: 'cardboard', q: 30, p: 12, n: 'Картонени кутии (бъркач за пръсти)' },
  { t: 'item', id: 'cn_robot', q: 10, p: 55, n: 'Роботи без ръка (автентично)' },
  { t: 'item', id: 'wool', q: 5, p: 90, n: 'Вълна от баба' },
  { t: 'item', id: 'cheese', q: 3, p: 120, n: 'Домашно сирене „селянката“' },
  { t: 'machine', id: 'press', p: 220, n: 'Преса за играчки (ползвана, мъжка)' },
  { t: 'machine', id: 'toolcart', p: 150, n: 'Тележка с инструменти' },
  { t: 'bike', id: 'bike', p: 90, n: 'Колело (спирачката е „по желание“)' },
  { t: 'animal', id: 'chicken', p: 30, n: 'Кокошка носилка (говари)' },
  { t: 'animal', id: 'goat', p: 110, n: 'Коза (изяжда всичко, виж описанието)' },
  { t: 'item', id: 'sweater', q: 2, p: 80, n: 'Плетени пуловери (бабино производство)' },
  { t: 'item', id: 'goldbar', q: 1, p: 95, n: 'Златна барета „изглежда златна“' },
  { t: 'card', r: 'R', p: 25, n: 'Редка карта от колекция (погледни снимките)' },
  { t: 'card', r: 'S', p: 70, n: 'Super Rare карта (само лично предаване)' },
];
const OLX = {
  suggested(listing) {
    if (listing.cardId) { const c = Save.data.cards.find(c => c.id === listing.cardId); return c ? Cards.price(c, 1.25) : 10; }
    const base = ITEMS[listing.itemId] ? (ITEMS[listing.itemId].v || 5) : 5;
    return Math.max(2, Math.round(base * 0.9));
  },
  nameOf(listing) {
    if (listing.cardId) { const c = Save.data.cards.find(c => c.id === listing.cardId); return c ? c.name + ' (' + RARITY[c.fake ? c.fakeR : c.r].n + ')' : 'карта'; }
    return Economy.itemName(listing.itemId);
  },
  update(dt) {
    const o = Save.data.olx;
    if (!o.list.length) return;
    o.nextBuyer -= dt;
    if (o.nextBuyer > 0) return;
    o.nextBuyer = rand(30, 70);
    const listing = choice(o.list);
    const scam = Math.random() < 0.14;
    const mult = scam ? rand(1.8, 2.6) : rand(0.72, 1.1);
    const offer = Math.max(2, Math.round(listing.price * mult));
    const buyer = choice(OLX_NAMES) + (Math.random() < 0.3 ? '_' + randi(10, 99) : '');
    o.inbox.unshift({ id: Date.now() + Math.random(), listingId: listing.id, buyer, price: offer, scam, t: 'Ден ' + Save.data.day });
    o.inbox = o.inbox.slice(0, 20);
    TG.notify('ОЛХ.бг', buyer + ' предлага ' + offer + ' лв за „' + this.nameOf(listing) + '“' + (scam ? '  ⚠ подозрително високо!' : ''), false);
    Save.data.msgs.unread++;
  },
  acceptOffer(off) {
    const o = Save.data.olx;
    const idx = o.list.findIndex(l => l.id === off.listingId); if (idx < 0) return;
    const listing = o.list[idx];
    o.inbox = o.inbox.filter(x => x.id !== off.id);
    if (off.scam) {
      o.list.splice(idx, 1); o.scammed++;
      SFX.play('deny');
      UI.toast('⚠ СКАМ! ' + off.buyer + ' „пратил код за потвърждение“ и изчезна с ' + this.nameOf(listing) + '. Никой не дава 2× цена без причина. −1 обява, уроката е безплатна… почти.', 6000);
      TG.notify('ОЛХ.бг', 'Сигурност: ако оферта изглежда прекалено добра — тя е скам. Проверявай профила!');
      Save.news('Скамнат на ОЛХ от ' + off.buyer + '.');
    } else {
      o.list.splice(idx, 1); o.sold++;
      Ledger.earn(off.price, 'olx'); SFX.play('coin');
      Quest.progress('olx1'); Quest.progress('sellolx1');
      UI.toast('Продадено на ' + off.buyer + ' за ' + off.price + ' лв! ' + choice(['„Вземам ги снощи лично.“', '„Благодаря! 5 звезди!“', '„Пиша ти за други артикули.“']), 3500);
    }
    o.inbox = o.inbox.filter(x => x.listingId !== listing.id || x.id === off.id);
    Save.save(); UI.hud();
  },
  buy(listing) {
    const o = Save.data.olx;
    if (Save.data.money < listing.p) { SFX.play('deny'); UI.toast('Нямаш ' + listing.p + ' лв.'); return false; }
    Ledger.spend(listing.p, 'olx'); o.bought++;
    if (listing.t === 'item') { const out = Economy.store(listing.id, listing.q); UI.toast('Купено: ' + listing.n + ' → ' + Economy.storeLabel(out) + '. Препродай по-скъпо!', 3800); }
    else if (listing.t === 'machine') { Save.data.owned[listing.id] = true; UI.toast('Купено: ' + listing.n + '!'); }
    else if (listing.t === 'bike') { Save.data.owned.bike = true; UI.toast('Купено колело. Спирачката… дръж се здраво.'); }
    else if (listing.t === 'card') { const c = Cards.roll(listing.r === 'S'); c.r = listing.r; c.name = choice(CARD_SETS[c.set][listing.r]); Save.data.cards.push(c); Cards.checkSets(); UI.toast('Купена карта: „' + c.name + '“ (' + RARITY[c.r].n + ')!'); }
    else if (listing.t === 'animal') {
      if (!Save.data.owned.barn) { Ledger.earn(listing.p, 'olx'); o.bought--; SFX.play('deny'); UI.toast('Нямаш къде да го държиш — първо кошара.'); return false; }
      if (Economy.farmFull()) { Ledger.earn(listing.p, 'olx'); o.bought--; Economy._fullToast(); return false; }
      const a = Economy.makeAnimal(listing.id); a.hunger = 90; a.happy = 55;
      if (Game.mapId === 'town') { a.x = rand(150, 176) * TILE; a.y = rand(15, 34) * TILE; Save.data.farm.animals.push(a); const e = new Animal(a); e.src = a; Game.animals.push(e); }
      else { Save.data.farm.animals.push(a); }
      UI.toast(listing.n.split(' ')[0] + ' „' + a.name + '“ вече пасе в кошарата!');
    }
    SFX.play('coin'); Quest.progress('buyolx'); Save.save(); UI.hud();
    return true;
  },
  buyVilla() {
    const P = 30000;
    if (Save.data.money < P) { SFX.play('deny'); UI.toast('Имението струва ' + P + ' лв. Спри се и работи.'); return; }
    Ledger.spend(P, 'villa'); Save.data.owned.villa = true; Save.data.rep += 5;
    SFX.play('ur'); Save.news('Купено ИМЕНИЕ „Вила Тошо“ за 30 000 лв!!');
    TG.notify('ОЛХ.бг', 'Поздрави! „Вила Тошо“ е твоя. Ключовете — под гърнето. Басейнът е с минерална вода (изненадващо).');
    UI.toast('🏛 ИМЕНИЕТО Е ТВОЕ! „Вила Тошо“ в другия град. Там има басейн, сейф и офис с компютър. +5 репутация.', 7000);
    UI.hud(); Save.save();
    return true;
  }
};
UI.olx = function (tab) {
  const o = Save.data.olx;
  UI.openPanel('olx', '🛒 ОЛХ.бг — „Възможностите виреят“', body => {
    const tabs = el('div', 'tabs'); body.appendChild(tabs);
    const content = el('div', 'tab-body'); body.appendChild(content);
    const T = [['list', 'Мои обяви (' + o.list.length + ')'], ['inbox', 'Съобщения (' + o.inbox.length + ')'], ['shop', 'Пазар']];
    const show = which => {
      tabs.innerHTML = ''; content.innerHTML = '';
      T.forEach(([id, label]) => { const b = el('button', 'tab' + (id === which ? ' on' : ''), label); b.onclick = () => { SFX.play('click'); show(id); }; tabs.appendChild(b); });
      if (which === 'shop' && !o.shop.length && o.shopDay !== Save.data.day) { Daily.refreshOlxShop(); o.shopDay = Save.data.day; Save.save(); }
      UI.olxTab(which, content);
    };
    show(tab || 'list');
  }, { cls: 'wide' });
};
UI.olxTab = function (which, c) {
  const o = Save.data.olx;
  if (which === 'list') {
    c.appendChild(el('p', 'muted', 'Обяви се карти (колекционерите плащат +25%) и всякаква стока. Купувачи пишат в „Съобщения“. Внимавай: ако оферта е 2× прекалено хубава — скам е.'));
    if (!o.list.length) c.appendChild(el('p', 'muted', 'Няма обяви. Обяви карта или стока долу.'));
    o.list.forEach(l => {
      const r = el('div', 'client'); r.appendChild(el('div', '', '<b>' + esc(OLX.nameOf(l)) + '</b><small>' + l.price + ' лв' + (l.cardId ? ' · карта' : ' · стока') + '</small>'));
      const rr = el('div', 'btn-row');
      rr.appendChild(UI.btn('−', 'small', () => { l.price = Math.max(1, l.price - 1); Save.save(); UI.olx('list'); }));
      rr.appendChild(UI.btn('+', 'small', () => { l.price++; Save.save(); UI.olx('list'); }));
      rr.appendChild(UI.btn('Махни', 'small', () => { o.list = o.list.filter(x => x.id !== l.id); if (l.cardId) UI.olx('list'); else UI.olx('list'); Save.save(); }));
      r.appendChild(rr); c.appendChild(r);
    });
    c.appendChild(el('h3', '', 'Обяви карта от колекцията'));
    const cards = Save.data.cards.filter(x => !x.water && !o.list.some(l => l.cardId === x.id)).sort((a, b) => Cards.price(b) - Cards.price(a)).slice(0, 12);
    const cl = el('div', 'ccards'); c.appendChild(cl);
    if (!cards.length) c.appendChild(el('p', 'muted', 'Колекцията е празна или вече всичко е обявено.'));
    cards.forEach(card => { const w = el('div', 'ccard-wrap'); w.innerHTML = UI.cardHtml(card, ''); w.appendChild(UI.btn('Обяви ~' + Cards.price(card, 1.25) + ' лв', 'small primary', () => { o.list.push({ id: Date.now() + Math.random(), cardId: card.id, price: Cards.price(card, 1.25) }); Save.save(); UI.toast('Обявена: ' + card.name); UI.olx('list'); })); cl.appendChild(w); });
    c.appendChild(el('h3', '', 'Обяви стока'));
    const items = Object.keys(Save.data.inv).filter(id => ITEMS[id] && ITEMS[id].k !== 'shady' && Save.data.inv[id] > 0 && !o.list.some(l => l.itemId === id));
    const grid = el('div', 'grid'); c.appendChild(grid);
    items.forEach(id => { const b = el('button', 'item ' + ITEMS[id].k, Sprites.img(id) + '<b>' + ITEMS[id].n + '</b><span>×' + Save.data.inv[id] + '</span><em>обяви ~' + Math.max(2, Math.round((ITEMS[id].v || 5) * 0.9)) + ' лв</em>'); b.onclick = () => { o.list.push({ id: Date.now() + Math.random(), itemId: id, price: Math.max(2, Math.round((ITEMS[id].v || 5) * 0.9)) }); Save.save(); UI.toast('Обявено: ' + ITEMS[id].n); UI.olx('list'); }; grid.appendChild(b); });
  }
  if (which === 'inbox') {
    c.appendChild(el('p', 'muted', 'Офертите идват и докато си навън (в Telegрам стига съобщение). Скамовете са с ⚠.'));
    if (!o.inbox.length) c.appendChild(el('p', 'muted', 'Няма оферти. Изчакай или поевтини обявите.'));
    o.inbox.forEach(off => {
      const listing = o.list.find(l => l.id === off.listingId); if (!listing) return;
      const r = el('div', 'client' + (off.scam ? ' scam' : ''));
      r.appendChild(el('div', '', '<b>' + esc(off.buyer) + '</b> ' + (off.scam ? '⚠ подозрително' : '') + '<small>„' + esc(OLX.nameOf(listing)) + '“ — предлага ' + off.price + ' лв (ти искаш ' + listing.price + ') · ' + off.t + '</small>'));
      const rr = el('div', 'btn-row');
      rr.appendChild(UI.btn('Приеми ' + off.price + ' лв', off.scam ? 'small danger' : 'primary small', () => { OLX.acceptOffer(off); UI.olx('inbox'); }));
      rr.appendChild(UI.btn('Откажи', 'small', () => { o.inbox = o.inbox.filter(x => x.id !== off.id); Save.save(); UI.olx('inbox'); }));
      r.appendChild(rr); c.appendChild(r);
    });
  }
  if (which === 'shop') {
    c.appendChild(el('p', 'muted', 'Пазарът се обновява всеки ден. Купи евтино → препродай в сайта, на деца или пак на ОЛХ.'));
    if (Save.data.owned.villa) c.appendChild(el('p', 'small muted', '🏛 Имението вече е твое. Вила Тошо те очаква (другият град, горе вдясно).'));
    else {
      const v = el('div', 'client villa'); v.appendChild(el('div', '', '<b>🏛 ИМЕНИЕ „ВИЛА ТОШО“ — 30 000 лв</b><small>Басейн (минерален), офис с компютър, сейф-склад, домашно кино (телевизор). Престиж: +5 репутация. Сънът там дава +1 реп.</small>'));
      v.appendChild(UI.btn(Save.data.money >= 30000 ? 'Купи имение — 30 000 лв' : '30 000 лв (още работиш)', Save.data.money >= 30000 ? 'primary' : 'small', () => { if (OLX.buyVilla()) UI.olx('shop'); }));
      c.appendChild(v);
    }
    if (!o.shop.length) c.appendChild(el('p', 'muted', 'Днес пазарът е празен. Утре ще има „изненади“.'));
    o.shop.forEach((l, i) => {
      const sprId = l.t === 'animal' ? 'animal_' + l.id : l.id;
      const r = el('div', 'client'); r.appendChild(el('div', 'with-spr', (l.t === 'card' ? '<span class="spr-emoji">🃏</span>' : Sprites.img(sprId)) + '<div><b>' + esc(l.n) + '</b><small>' + l.p + ' лв' + (l.q ? ' ×' + l.q : '') + '</small></div>'));
      r.appendChild(UI.btn('Купи', 'primary small', () => { if (OLX.buy(l)) { o.shop.splice(i, 1); UI.olx('shop'); } }));
      c.appendChild(r);
    });
  }
};

// ---------- бизнес център: отчет, нетна стойност, титли, банка ----------
UI.biz = function () {
  UI.openPanel('biz', '🧾 Бизнес център „Тошо & Ко“', body => {
    const lvl = Ledger.titleLevel(), nw = Ledger.netWorth();
    body.appendChild(el('div', 'biz-hero', '<b>' + Ledger.title() + '</b><small>Ниво ' + (lvl + 1) + '/6 · нетна стойност: <b>' + nw + ' лв</b> · всичко, което продаваш, е с +' + Math.min(lvl * 2, 10) + '% (титлата работи за теб)</small>'));
    // днешен отчет
    const t = Save.data.ledger.today;
    const eSum = Ledger.todaySum('earn'), sSum = Ledger.todaySum('spend'), net = eSum - sSum;
    body.appendChild(el('h3', '', 'Днес: приходи ' + eSum + ' лв · разходи ' + sSum + ' лв · ' + (net >= 0 ? '+' : '−') + Math.abs(net) + ' лв'));
    const rows = el('div', 'led-rows'); body.appendChild(rows);
    const addRow = (label, v, pos) => { const r = el('div', 'led-row'); r.innerHTML = '<span>' + esc(label) + '</span><span class="' + (pos ? 'pos' : 'neg') + '">' + (pos ? '+' : '−') + v + ' лв</span>'; rows.appendChild(r); };
    const paintRows = () => {
      rows.innerHTML = '';
      let any = false;
      for (const k in t.earn) if (t.earn[k] > 0) { any = true; addRow(Ledger.TAGS[k] || k, t.earn[k], true); }
      for (const k in t.spend) if (t.spend[k] > 0) { any = true; addRow(Ledger.TAGS[k] || k, t.spend[k], false); }
      if (!any) rows.appendChild(el('p', 'muted small', 'Още никакви движения на пари днес. Бизнесът спи, но не спи.'));
    };
    paintRows();
    // последните дни
    const hist = Save.data.ledger.hist.concat([{ day: Save.data.day, earn: eSum, spend: sSum }]);
    body.appendChild(el('h3', '', 'Последните дни (приходи ↑ / разходи ↓)'));
    const maxV = Math.max(10, ...hist.map(h => Math.max(h.earn, h.spend)));
    const bars = el('div', 'bars'); body.appendChild(bars);
    hist.forEach(h => {
      const col = el('div', 'bar-col', '<div class="e" style="height:' + Math.max(2, Math.round(h.earn / maxV * 62)) + 'px"></div><div class="s" style="height:' + Math.max(2, Math.round(h.spend / maxV * 26)) + 'px"></div><span>д' + h.day + '</span>');
      bars.appendChild(col);
    });
    // сайт: чакащи поръчки и последни продажби — парите от реклами/Иван се виждат тук
    const site = Save.data.site;
    if (site.created) {
      body.appendChild(el('h3', '', '🌐 Сайт „' + esc(site.name) + '“'));
      const pendingValue = site.orders.reduce((a, o) => a + o.price, 0);
      body.appendChild(el('p', 'small', 'Чакащи поръчки: <b>' + site.orders.length + '</b> (стойност ' + pendingValue + ' лв) · продажби общо: ' + site.sales + ' · приход от сайта общо: <b class="money">' + (site.totalEarned || 0) + ' лв</b>' + (Site.ivanActive() ? ' · 🧑‍💼 Иван днес: ' + ((site.ivan || {}).n || 0) + ' изпратени, +' + ((site.ivan || {}).sum || 0) + ' лв' : '')));
      if (site.recent && site.recent.length) {
        const rl = el('div', 'recent-sales'); body.appendChild(rl);
        site.recent.forEach(r => rl.appendChild(el('div', 'recent-row', Sprites.img(r.item, 'tiny') + '<span>' + esc(r.buyer) + ' · ' + Economy.itemName(r.item) + (r.ad ? ' · от реклама 📣' : '') + ' · ден ' + r.day + '</span><b class="pos">+' + r.net + ' лв</b>')));
      }
    }
    // активи
    body.appendChild(el('h3', '', 'Активи'));
    body.appendChild(el('p', 'small', '💼 Пари: ' + Save.data.money + ' лв · 📦 Стока (раница+рафт+склад+бус+митница): ' + Ledger.invValue() + ' лв · 📈 Акции: ' + Bourse.portfolio() + ' лв · 🃏 Колекция: ' + (Ledger.netWorth() - Save.data.money - Ledger.invValue() - Bourse.portfolio() - Math.round(Save.data.farm.animals.reduce((a, an) => a + (Economy.ANIMALS[an.type] ? Economy.sellPrice(an) : 0), 0))) + ' лв'));
    // банка
    body.appendChild(el('h3', '', '🏦 Банка „Дядо Панда“'));
    const loan = Save.data.loan;
    const bank = el('div', 'bank-box'); body.appendChild(bank);
    const daysHeld = loan.amount ? Game.day - loan.takenDay : 0;
    bank.appendChild(el('p', '', loan.amount ? 'Дълг: <b class="money">' + loan.amount + ' лв</b> (' + daysHeld + ' дни · лихва 3%/ден)' + (daysHeld >= 5 ? ' · <b style="color:#ff8a8a">ЛИХВАРЯТ ЗВЪНИ НА ПОЛИЦИЯТА!</b>' : '') : 'Нямаш дълг. Лихвата е 3% на ден — заемай само за сделка с гаранционен печалб.' + (loan.repaid ? ' Отдадено досега: ' + loan.repaid + ' лв.' : '')));
    const brow = el('div', 'btn-row'); bank.appendChild(brow);
    [500, 1500, 5000].forEach(amt => brow.appendChild(UI.btn('Заем ' + amt + ' лв', 'primary small', () => {
      Ledger.earn(amt, 'bank'); loan.amount += amt; loan.takenDay = Game.day; SFX.play('coin');
      TG.notify('Банка „Дядо Панда“', 'Заем ' + amt + ' лв отпуснат. „Плащаш навреме, ти си момче. Иначе знаеш…‘');
      Save.save(); UI.biz(); UI.hud();
    }, loan.amount + amt > 8000)));
    if (loan.amount) brow.appendChild(UI.btn('Върни ' + Math.min(loan.amount, Save.data.money) + ' лв', 'small', () => {
      const pay = Math.min(loan.amount, Save.data.money);
      if (!pay) return UI.toast('Нямаш стотинка за връщане.');
      Ledger.spend(pay, 'bank'); loan.amount -= pay; loan.repaid += pay;
      if (loan.amount <= 0) { loan.amount = 0; SFX.play('levelup'); UI.toast('Дългът е изчистен! „Право момче.“ — Дядо Панда.'); }
      else UI.toast('Върна ' + pay + ' лв. Остават ' + loan.amount + ' лв.');
      Save.save(); UI.biz(); UI.hud();
    }, Save.data.money < 1));
    bank.appendChild(el('p', 'small muted', 'След 5 дни просрочие лихварят подава сигнал — полицията вдига топлината всеки ден, докато платиш.'));
  }, { cls: 'os' });
};

// ---------- борса ----------
const Bourse = {
  NAMES: { LB: 'ЛайкБук', PE: 'Пипи Егс', KH: 'КозоХолд', KM: 'КартоМания' },
  tick() {
    const b = Save.data.bourse;
    b.prev = Object.assign({}, b.stocks);
    for (const k in b.stocks) b.stocks[k] = Math.max(2, Math.round(b.stocks[k] * (1 + rand(-0.16, 0.13)) * 100) / 100);
    if (Math.random() < 0.25) {
      const k = choice(Object.keys(b.stocks)), f = rand(0.68, 1.32);
      b.stocks[k] = Math.max(2, Math.round(b.stocks[k] * f * 100) / 100);
      const up = f > 1;
      const ev = up ? choice(['вирусно видео с коза', 'дивидент от мандра', 'спечелен обществен поръчки за играчки', 'Фръцка спомена компанията']) : choice(['скандал с развалени яйца', 'одит от групата на бабите', 'паднал рекламен пазар', 'коза изяде отчета']);
      const pct = Math.round(Math.abs(f - 1) * 100);
      TG.notify('Борса', Bourse.NAMES[k] + (up ? ' 🚀 +' : ' 📉 −') + pct + '% — ' + ev);
      Save.news('Борса: ' + Bourse.NAMES[k] + ' ' + (up ? '+' : '−') + pct + '% (' + ev + ').');
    }
    b.day = Game.day;
  },
  portfolio() { const b = Save.data.bourse; let v = 0; for (const k in b.own) v += (b.own[k] || 0) * b.stocks[k]; return Math.round(v * 100) / 100; },
  trade(k, qty) {
    const b = Save.data.bourse, price = b.stocks[k];
    if (qty > 0) {
      const cost = Math.round(price * qty * 1.03) + 2;
      if (Save.data.money < cost) { SFX.play('deny'); UI.toast('Нямаш ' + cost + ' лв (с комисионна 3% + 2 лв).'); return; }
      Ledger.spend(cost, 'bourse'); b.own[k] = (b.own[k] || 0) + qty; SFX.play('coin');
      UI.toast('Купи ' + qty + ' × ' + Bourse.NAMES[k] + ' по ' + price + ' лв (комисионна 3% + 2 лв).');
    } else {
      const have = b.own[k] || 0; const sell = Math.min(have, -qty);
      if (!sell) { SFX.play('deny'); UI.toast('Нямаш акции от ' + Bourse.NAMES[k] + '.'); return; }
      const got = Math.round(price * sell) - 1;
      b.own[k] = have - sell; Ledger.earn(got, 'bourse'); SFX.play('coin');
      Quest.progress('bourse1');
      UI.toast('Продадe ' + sell + ' × ' + Bourse.NAMES[k] + ' за ' + got + ' лв.');
    }
    Save.save(); UI.hud();
  }
};
UI.bourse = function () {
  UI.openPanel('bourse', '📈 Борса „Пипи Инвест“', body => {
    const b = Save.data.bourse;
    body.appendChild(el('p', 'muted', 'Цените се движат всеки ден (спи у дома). Комисионна 1 лв. Диверсификацията не е само хубава дума — козите я уважават.'));
    body.appendChild(el('p', 'big', 'Портфолио: <b class="money">' + Bourse.portfolio() + ' лв</b> · свободни пари: <b class="money">' + Save.data.money + ' лв</b>'));
    const t = el('table', 'metrics'); body.appendChild(t);
    let html = '<tr><th>Компания</th><th>Цена</th><th>Днес</th><th>Имаш</th><th>Стойност</th><th></th></tr>';
    for (const k in b.stocks) {
      const ch = b.prev && b.prev[k] ? Math.round((b.stocks[k] / b.prev[k] - 1) * 100) : 0;
      const own = b.own[k] || 0;
      html += '<tr><td>' + Bourse.NAMES[k] + '</td><td>' + b.stocks[k].toFixed(2) + '</td><td style="color:' + (ch > 0 ? '#5cf2a8' : ch < 0 ? '#ff8a8a' : '#ccc') + '">' + (ch > 0 ? '+' : '') + ch + '%</td><td>' + own + '</td><td>' + (Math.round(own * b.stocks[k] * 100) / 100) + ' лв</td><td></td></tr>';
    }
    t.innerHTML = html;
    const acts = el('div', 'btn-row'); body.appendChild(acts);
    for (const k in b.stocks) {
      const g = el('div', 'trade-col', '<b>' + Bourse.NAMES[k] + '</b>');
      const r1 = el('div', 'btn-row'); r1.appendChild(UI.btn('Купи 1', 'small primary', () => { Bourse.trade(k, 1); UI.bourse(); }));
      r1.appendChild(UI.btn('Купи 10', 'small primary', () => { Bourse.trade(k, 10); UI.bourse(); }));
      const r2 = el('div', 'btn-row'); r2.appendChild(UI.btn('Продай 1', 'small', () => { Bourse.trade(k, -1); UI.bourse(); }));
      r2.appendChild(UI.btn('Продай всичко', 'small', () => { Bourse.trade(k, -Infinity); UI.bourse(); }));
      g.appendChild(r1); g.appendChild(r2); acts.appendChild(g);
    }
    body.appendChild(el('p', 'small muted', 'Легенда: ЛайкБук — социалната мрежа на бабите; Пипи Егс — яйчният гигант; КозоХолд — холдинг за козинa; КартоМания — картовият дистрибутор.'));
  }, { cls: 'os' });
};

// ---------- тест на продукти ----------
const PTEST_POOL = ['cn_robot', 'cn_plush', 'robot', 'puzzle', 'kite', 'boxrobot', 'duckfamily', 'claypot', 'cheese', 'eggbox', 'scarf', 'truffleoil', 'plush', 'capcar', 'cn_ball', 'eggbox'];
const PTest = {
  roll() {
    const pt = Save.data.pt;
    if (pt.day === Save.data.day && pt.cand.length) return;
    const pool = PTEST_POOL.filter(id => ITEMS[id] && !Save.data.hits[id]);
    pt.cand = shuffle(pool.slice()).slice(0, 3).map(id => ({ id, revealed: false, demand: randi(1, 10) }));
    pt.day = Save.data.day;
  },
  verdict(d) { return d >= 9 ? 'МЕГА ХИТ! Иска се с очи и ръце.' : d >= 7 ? 'ХИТ! Обяви го веднага.' : d >= 4 ? 'Среден. Продава се, без фурор.' : 'Провал. Даже козата отклони нос.'; },
  test(i) {
    const pt = Save.data.pt, c = pt.cand[i];
    if (!c || c.revealed) return;
    if (Save.data.money < 15) { SFX.play('deny'); UI.toast('Тестването струва 15 лв (малка партида + анкета в парка).'); return; }
    Ledger.spend(15, 'misc'); c.revealed = true; SFX.play('rare');
    if (c.demand >= 7) { Save.data.hits[c.id] = { d: c.demand, price: Math.max(2, Math.round((ITEMS[c.id].v || 10) * (0.9 + c.demand * 0.06))) }; TG.notify('Тест продукти', 'ХИТ: ' + Economy.itemName(c.id) + ' — търсене ' + c.demand + '/10. Обяви го в сайта!'); }
    Save.save(); UI.hud(); UI.ptest();
  }
};
UI.ptest = function () {
  PTest.roll();
  UI.openPanel('ptest', '🧪 Тест на продукти', body => {
    const pt = Save.data.pt;
    body.appendChild(el('p', 'muted', 'Истинският дропшипинг похват: тестваш малко партиди, измерваш търсенето и само хитовете обявяваш в сайта (поръчки ×2.4, цена +40%). Кандидатите се сменят всеки ден.'));
    if (!pt.cand.length) body.appendChild(el('p', 'muted', 'Няма кандидати днес. Някой е изкупил пазара.'));
    pt.cand.forEach((c, i) => {
      const hit = Save.data.hits[c.id];
      const r = el('div', 'client');
      r.appendChild(el('div', 'with-spr', Sprites.img(c.id) + '<div><b>' + Economy.itemName(c.id) + '</b><small>' + (c.revealed ? 'Търсене: ' + c.demand + '/10 — ' + PTest.verdict(c.demand) + (hit ? ' → Препоръчителна цена: ' + hit.price + ' лв' : '') : 'Скрито търсене (реалният пазар е тайна до теста)') + '</small></div>'));
      r.appendChild(UI.btn(c.revealed ? (hit ? 'ХИТ ✓' : 'Тестван') : 'Тествай — 15 лв', c.revealed ? 'small' : 'primary small', () => PTest.test(i), c.revealed));
      body.appendChild(r);
    });
    const hits = Object.keys(Save.data.hits);
    if (hits.length) {
      body.appendChild(el('h3', '', 'Хитове (' + hits.length + ')'));
      hits.forEach(id => body.appendChild(el('p', 'small', '• ' + Economy.itemName(id) + ' — търсене ' + Save.data.hits[id].d + '/10 · цена ~' + Save.data.hits[id].price + ' лв')));
      body.appendChild(el('p', 'small muted', 'Обяви хитовете в „МоятСайт“ — обявите от хитове се продават 2.4× по-често.'));
    }
  }, { cls: 'os' });
};

// ---------- внос: Директ.кн + Али Експрес + Али Баба ----------
const ALIEXPRESS = [
  { id: 'cn_plush', n: 'Плюшени мечета (10 бр)', qty: 10, price: 38, days: 1, vendor: 'aliex', desc: 'Малки, меки, с леко недоволни лица.' },
  { id: 'cn_robot', n: 'Роботи (5 бр)', qty: 5, price: 48, days: 2, vendor: 'aliex', desc: 'Мини роботи. 3% пристигат „артистично“ без ръка.' },
  { id: 'cn_ball', n: 'Топки (15 бр)', qty: 15, price: 26, days: 1, vendor: 'aliex', desc: 'Цветни. Едната цвете „зелено-синьо-може би“.' },
  { id: 'cn_car', n: 'Колички (10 бр)', qty: 10, price: 30, days: 2, vendor: 'aliex', desc: 'Бързи дребки за писта в двора.' },
  { id: 'cn_marker', n: 'Бели маркери (30 бр)', qty: 30, price: 22, days: 2, vendor: 'aliex', desc: 'Пишат на всичко, включително на теб.' },
];
const ALIBABA = [
  { id: 'cn_plush', n: 'Плюшени мечета (300 бр)', qty: 300, price: 540, days: 5, vendor: 'alibaba', defect: 0.08, desc: 'Палета. Фабрична цена. Съседите ще питат.' },
  { id: 'cn_ball', n: 'Топки (500 бр)', qty: 500, price: 420, days: 6, vendor: 'alibaba', defect: 0.05, desc: 'Контейнер с топки. Наистина.' },
  { id: 'cn_robot', n: 'Роботи (200 бр)', qty: 200, price: 1100, days: 7, vendor: 'alibaba', defect: 0.15, desc: 'Едро. 15% без ръка. Драматично, но евтино.' },
  { id: 'cn_cap', n: 'Шишени капаци (2000 бр)', qty: 2000, price: 160, days: 5, vendor: 'alibaba', desc: 'Кой събира 2000 капаци? Али Баба.' },
  { id: 'mystery', n: 'Контейнер „Изненада“ (1 бр)', qty: 1, price: 320, days: 6, vendor: 'alibaba', desc: 'Какво има вътре? Митницата също не знае. Верижен mysterion.', random: true },
];
UI.imports = function (tab) {
  UI.openPanel('imports', '🚚 Внос — едро и дребно', body => {
    const tabs = el('div', 'tabs'); body.appendChild(tabs);
    const content = el('div', 'tab-body'); body.appendChild(content);
    const T = [['direct', 'Директ.кн'], ['aliex', 'Али Експрес'], ['alibaba', 'Али Баба']];
    const show = which => {
      tabs.innerHTML = ''; content.innerHTML = '';
      T.forEach(([id, label]) => { const b = el('button', 'tab' + (id === which ? ' on' : ''), label); b.onclick = () => { SFX.play('click'); show(id); }; tabs.appendChild(b); });
      const listDef = which === 'direct' ? SUPPLIER : which === 'aliex' ? ALIEXPRESS : ALIBABA;
      const note = (which === 'direct' ? 'Класическият доставчик. Средни quantities, средни цени.' : which === 'aliex' ? 'Дребни партиди, бързи доставки (1–2 дни). Идеално за тест на продукти.' : 'ЕДРО: много бройки на евтино, но 5–7 дни и митница понякога (30%: допълнителна такса ~18%). Дефекти по-чести.') + (Save.data.owned.warehouse ? ' Имаш склад — доставката отива директно там.' : ' БЕЗ СКЛАД: доставката чака на МИТНИЦАТА — взимаш я с буса (99 бр.) и я слагаш на рафта у дома (200 бр.).');
      content.appendChild(el('p', 'muted', note));
      const list = el('div', 'shop-list'); content.appendChild(list);
      listDef.forEach(e => {
        const row = el('div', 'shop-row'); row.appendChild(el('div', 'shop-name with-spr', Sprites.img(e.id === 'mystery' ? 'cardboard' : e.id) + '<div><b>' + e.n + '</b><small>' + e.desc + ' Пристига след ' + e.days + ' дни.' + (e.defect ? ' Дефекти: ' + Math.round(e.defect * 100) + '%.' : '') + '</small></div>'));
        row.appendChild(UI.btn(e.price + ' лв', 'primary', () => { if (Daily.order(e)) { SFX.play('coin'); TG.notify('Внос', 'Поръчано от ' + (which === 'aliex' ? 'Али Експрес' : which === 'alibaba' ? 'Али Баба' : 'Директ.кн') + ': ' + e.n + '. Пристига на ден ' + (Game.day + e.days) + '.'); UI.imports(which); UI.hud(); } else UI.toast('Нямаш ' + e.price + ' лв.'); }));
        list.appendChild(row);
      });
      if (Save.data.logistics.customs.length) {
        content.appendChild(el('div', 'auto-banner warn', '📦 <b>На митницата чакат ' + Economy.customsCount() + ' бр.</b> (' + Save.data.logistics.customs.map(o => Economy.itemName(o.id) + ' ×' + o.qty).join(', ') + '). Докарай буса до митницата до Районното, натовари до 99 и разтовари на рафта у дома.'));
        content.appendChild(UI.btn('📦 Към митницата / товара на буса (' + Economy.vanCargoCount() + '/99)', 'primary', () => UI.customs()));
      }
      if (Save.data.cn.length) {
        content.appendChild(el('h3', '', 'Чакащи доставки'));
        Save.data.cn.forEach(o => content.appendChild(el('p', 'small', '· ' + (o.random ? 'Мистериозна кутия' : Economy.itemName(o.id) + ' ×' + o.qty) + ' — ден ' + o.day + (o.vendor === 'aliex' ? ' (Али Експрес)' : o.vendor === 'alibaba' ? ' (Али Баба)' : ''))));
      }
    };
    show(tab || 'direct');
  }, { cls: 'os' });
};
