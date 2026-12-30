'use strict';
/* =====================================================================
   20_v53.js — v5.3 „Животни, мотори и пълно обучение“
   Панели на фермата с продажба на животни, раждане през 6 дни,
   Иван обслужва ВСИЧКИ животни, подсказки за гора/мотори.
   Зарежда се след 19_v52.js и преди 07_main.js.
   ===================================================================== */

const V53 = {
  _sell: {}, // {type: {qty, age, confirm}}
  _t: 0, _lastPos: null, _hintT: 0,

  sellState(type) {
    if (!this._sell[type]) this._sell[type] = { qty: 1, age: 'any', confirm: false };
    return this._sell[type];
  },
  sellPool(type, age) {
    return Economy.animalsInPasture().filter(a => a.type === type &&
      (age === 'any' || (age === 'adult' ? Economy.isAdult(a) : !Economy.isAdult(a))));
  },
  sellSum(type, qty, age) {
    const pool = this.sellPool(type, age).slice()
      .sort((x, y) => (Economy.isAdult(x) ? 1 : 0) - (Economy.isAdult(y) ? 1 : 0));
    return pool.slice(0, qty).reduce((acc, a) => acc + Economy.sellPrice(a), 0);
  },

  // ред за продажба: спрайт, бройки, възраст, stepper, сума, потвърждение
  sellRow(body, type, refresh) {
    const T = Economy.ANIMALS[type], sum = Economy.farmSummary(), b = sum.byType[type];
    const st = this.sellState(type);
    const pool = this.sellPool(type, st.age);
    st.qty = clamp(st.qty, 1, Math.max(1, pool.length));
    const row = el('div', 'shop-row sell-row');
    row.appendChild(el('div', 'shop-name with-spr',
      Sprites.img('animal_' + type) + '<div><b>' + T.n + ' ×' + b.total + '</b>' +
      '<small>възрастни ' + b.adults + ' (' + Economy.sellPrice({ type, adult: true, ageDays: 99 }) + ' лв) · ' +
      T.baby.toLowerCase() + ' ' + b.young + ' (' + Economy.sellPrice({ type, adult: false, ageDays: 0 }) + ' лв)' +
      (b.ready ? ' · готово за събиране: ' + b.ready : '') + '</small></div>'));
    const acts = el('div', 'btn-row sell-acts');
    const ageBtn = (age, label) => {
      const btn = UI.btn(label, 'small' + (st.age === age ? ' primary' : ''), () => {
        st.age = age; st.confirm = false; st.qty = 1; refresh();
      }, !this.sellPool(type, age).length);
      acts.appendChild(btn);
    };
    ageBtn('any', 'Всички'); ageBtn('adult', 'Възрастни'); ageBtn('young', 'Малки');
    acts.appendChild(UI.btn('−', 'small', () => { st.qty = Math.max(1, st.qty - 1); st.confirm = false; refresh(); }, st.qty <= 1));
    acts.appendChild(el('span', 'sell-qty', String(Math.min(st.qty, pool.length))));
    acts.appendChild(UI.btn('+', 'small', () => { st.qty = Math.min(pool.length, st.qty + 1); st.confirm = false; refresh(); }, st.qty >= pool.length));
    const total = this.sellSum(type, st.qty, st.age);
    if (!st.confirm) {
      acts.appendChild(UI.btn('Продай ' + Math.min(st.qty, pool.length) + ' за ' + total + ' лв', 'primary small', () => {
        st.confirm = true; refresh();
      }, !pool.length));
    } else {
      acts.appendChild(UI.btn('⚠ Сигурен? +' + total + ' лв', 'danger small', () => {
        st.confirm = false;
        if (Economy.sellAnimals(type, st.qty, st.age)) st.qty = 1;
        refresh();
      }));
      acts.appendChild(UI.btn('Отказ', 'small', () => { st.confirm = false; refresh(); }));
    }
    row.appendChild(acts);
    body.appendChild(row);
  },

  sellSection(body, refresh) {
    const sum = Economy.farmSummary();
    body.appendChild(el('h3', '', '💰 Продай животни на бай Мишо'));
    body.appendChild(el('p', 'small muted',
      'Възрастно животно = <b>65%</b> от пазарната цена, малко = <b>35%</b>. ' +
      'При „Всички“ първо се продават малките, за да пазиш двойките за раждане. Парите влизат веднага в баланса (сега: <b>' + Save.data.money + ' лв</b>).'));
    if (!sum.total) {
      body.appendChild(el('p', 'muted', 'Нямаш животни за продаване. Купи двойка възрастни — те раждат малко на всеки 6 дни и фермата се пълни сама.'));
      return;
    }
    for (const type in Economy.ANIMALS) {
      if (sum.byType[type].total) this.sellRow(body, type, refresh);
    }
    if (Save.data.farm.sold) body.appendChild(el('p', 'small muted',
      'Досега продадени: ' + Save.data.farm.sold + ' животни за ' + (Save.data.farm.soldEarned || 0) + ' лв · родени във фермата: ' + (Save.data.farm.born || 0) + '.'));
  },

  breedLine() {
    const sum = Economy.farmSummary(), f = Save.data.farm;
    const parts = [];
    for (const type in Economy.ANIMALS) {
      const b = sum.byType[type], T = Economy.ANIMALS[type];
      if (b.adults >= 2) {
        const next = (f.breedNext || {})[type];
        const d = next ? Math.max(0, next - Game.day) : Economy.BREED_EVERY;
        parts.push(T.n + ': 🍼 ' + T.baby.toLowerCase() + ' след ' + d + (d === 1 ? ' ден' : ' дни'));
      } else if (b.total) {
        parts.push(T.n + ': трябва още ' + (2 - b.adults) + ' възрастно за двойка');
      }
    }
    return parts.length ? parts.join(' · ') : 'Купи двойка възрастни от един вид — ще раждат на всеки 6 дни.';
  },

  farmPanel() {
    const f = Save.data.farm, sum = Economy.farmSummary();
    UI.openPanel('farm', '🐐 Кошарата „Меко легло“ — ' + sum.total + '/' + sum.cap + ' животни', body => {
      if (!Save.data.owned.barn) {
        body.appendChild(el('p', 'big', 'Тук ще има кошара, когато я купиш от Агро-щанда в другия град (600 лв). После бай Мишо при оградата продава и купува животни.'));
        return;
      }
      if (sum.full) body.appendChild(el('div', 'auto-banner warn',
        '⚠ Кошарата е ПЪЛНА (' + sum.total + '/' + sum.cap + ') — покупките и раждането чакат. Продай животни по-долу' +
        (Save.data.owned.bigfence ? '.' : ' или купи голяма ограда (+12 места) от Агро-щанда.')));
      body.appendChild(el('p', 'muted',
        'Животни: <b>' + sum.total + '/' + sum.cap + '</b> (възрастни ' + sum.adults + ' · малки ' + sum.young + ') · ' +
        'сено: <b>' + f.hay + '</b> · чистота: <b>' + sum.clean + '%</b> · готова продукция: <b>' + sum.ready + '</b> · ' +
        'събрани: ' + f.collected + ' · родени: ' + sum.born + ' · продадени: ' + sum.sold));
      body.appendChild(el('div', 'auto-banner ok',
        '🍼 <b>Раждане през 6 дни:</b> всяка двойка възрастни от един вид дава 1 малко. ' + esc(this.breedLine())));
      body.appendChild(el('p', 'small muted',
        'Малките растат 2–4 дни (пиле 2, козле/агне/прасенце 3, малка алпака/теле 4), дотогава не дават продукция. ' +
        'Чистотата пада всеки ден — мръсна кошара (&lt;30%) забавя продукцията, чиста (&gt;80%) я ускорява. ' +
        (Site.ivanActive()
          ? '🧑‍🌾 Иван днес обслужи ' + (Save.data.ivanFarm.served || 0) + ' животни, нахрани ' + (Save.data.ivanFarm.fed || 0) + ', събра ' + Save.data.ivanFarm.n + ' продукта (~' + Save.data.ivanFarm.sum + ' лв)' + (Save.data.ivanFarm.cleaned ? ', почисти ' + Save.data.ivanFarm.cleaned + ' пъти' : '') + '.'
          : Save.data.owned.manager
            ? '⚠ Иван е без заплата днес — животните чакат теб (храна, събиране, чистене).'
            : 'Иван (магазин, 1500 лв + 40/ден) може да храни, събира и чисти ВСИЧКИ животни сам.')));
      const rowBtns = el('div', 'btn-row'); body.appendChild(rowBtns);
      rowBtns.appendChild(UI.btn('🌾 Нахрани всички (сено: ' + f.hay + ')', 'primary', () => { Economy.feed(); V53.farmPanel(); }, !sum.total));
      rowBtns.appendChild(UI.btn('🧹 Почисти кошарата (' + sum.clean + '%)', '', () => { Economy.cleanBarn(false); V53.farmPanel(); }, !sum.total));
      rowBtns.appendChild(UI.btn('🐐 Бай Мишо — купи/продай + сено', '', () => UI.farmTrader()));
      if (Save.data.owned.dairy) rowBtns.appendChild(UI.btn('🧀 Мандра', '', () => UI.dairy()));

      // брой по вид
      body.appendChild(el('h3', '', 'Животни по вид'));
      const grid = el('div', 'grid'); body.appendChild(grid);
      for (const type in Economy.ANIMALS) {
        const b = sum.byType[type], T = Economy.ANIMALS[type];
        if (!b.total) continue;
        grid.appendChild(el('div', 'item farm', Sprites.img('animal_' + type) +
          '<b>' + T.n + ' ×' + b.total + '</b><span>възрастни ' + b.adults + ' · малки ' + b.young + '</span>' +
          '<em>' + (b.ready ? 'готово: ' + b.ready + ' × ' + ITEMS[T.prod].n : 'продукт: ' + ITEMS[T.prod].n) + '</em>'));
      }
      if (!sum.total) body.appendChild(el('p', 'muted', 'Пасището е празно. Животни: от бай Мишо при оградата (веднага, ×1.6) или от пазара в другия град (трактор до кошарата). Двойка възрастни ражда на всеки 6 дни.'));

      // всяко животно с възраст
      const list = el('div', 'animals'); body.appendChild(list);
      Economy.animalsInPasture().forEach(a => {
        const T = Economy.ANIMALS[a.type], adult = Economy.isAdult(a);
        const r = el('div', 'animal with-spr');
        r.innerHTML = Sprites.img('animal_' + a.type) + '<div class="animal-info"><b>' + esc(a.name) + '</b> <small>(' +
          (adult ? T.n + ', възрастно' : T.baby + ' — расте още ' + Math.max(1, T.grow - Math.floor(a.ageDays || 0)) + ' дни') +
          ' · продажба ' + Economy.sellPrice(a) + ' лв)</small><br><small>глад</small>' +
          UI.bar(a.hunger, a.hunger < 25 ? '#ff6b6b' : '#f59e0b') + '<small>щастие</small>' + UI.bar(a.happy, '#5cf2a8') +
          '<small>' + (!adult ? 'малко е — още не дава продукция' : a.ready ? 'ГОТОВО: ' + ITEMS[T.prod].n + ' — E до животното или Иван ще го събере' : 'продукт: ' + ITEMS[T.prod].n + ' (' + Math.floor(a.prodT / T.every * 100) + '%)') + '</small></div>';
        list.appendChild(r);
      });

      this.sellSection(body, () => V53.farmPanel());

      body.appendChild(el('h3', '', 'Продукти'));
      const g = el('div', 'grid'); body.appendChild(g);
      ['egg', 'milk', 'wool', 'truffle', 'alpacawool', 'cowmilk', 'cheese', 'cheese2', 'scarf', 'sweater', 'truffleoil', 'eggbox']
        .forEach(id => { if (Economy.total(id)) g.appendChild(el('div', 'item farm', Sprites.img(id) + '<b>' + ITEMS[id].n + '</b><span>×' + Economy.total(id) + '</span><em>~' + ITEMS[id].v + ' лв</em>')); });
      if (!g.children.length) body.appendChild(el('p', 'muted', 'Още нищо. Възрастните животни дават продукция, когато са нахранени.'));
    }, { cls: 'wide' });
  },

  traderPanel() {
    const sum = Economy.farmSummary();
    UI.openPanel('farmtrader', '🐐 Бай Мишо — купи и продай животни', body => {
      body.appendChild(el('p', 'big', '„' + choice([
        'Купуваш — животното слиза в кошарата. Продаваш — парите в джоба. Двойка възрастни ражда на всеки 6 дни, помни ми думата.',
        'Малки по-евтино, възрастни по-скъпо. Кошарата ти е ' + sum.total + ' от ' + sum.cap + ' — смятай си местата, момче.',
      ]) + '“'));
      if (sum.full) body.appendChild(el('div', 'auto-banner warn', '⚠ Кошарата е пълна (' + sum.total + '/' + sum.cap + '). Първо продай нещо — покупките и раждането чакат.'));
      body.appendChild(el('p', 'muted',
        'Покупка тук е ×' + Economy.FARM_TRADER_MULT + ' спрямо пазара в другия град, но веднага в пасището. ' +
        '<b>Продажба:</b> възрастно 65%, малко 35% от пазарната цена. ' + esc(this.breedLine())));
      body.appendChild(el('h3', '', '🛒 Купи животно'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      for (const type in Economy.ANIMALS) {
        const T = Economy.ANIMALS[type], price = Economy.farmTraderPrice(type), b = sum.byType[type];
        const row = el('div', 'shop-row');
        row.appendChild(el('div', 'shop-name with-spr', Sprites.img('animal_' + type) +
          '<div><b>' + T.n + (b.total ? ' (имаш ' + b.total + ')' : '') + '</b><small>' + T.desc +
          ' Продукт: ' + ITEMS[T.prod].n + ' · пазар ' + T.price + ' лв · продажба обратно ' + Economy.sellPrice({ type, adult: true, ageDays: 99 }) + ' лв</small></div>'));
        row.appendChild(UI.btn(price + ' лв → в кошарата', 'primary', () => { Economy.buyAnimalAtFarm(type); V53.traderPanel(); },
          Save.data.money < price || !Save.data.owned.barn || sum.full));
        list.appendChild(row);
      }
      const hayRow = el('div', 'shop-row');
      hayRow.appendChild(el('div', 'shop-name with-spr', Sprites.img('hay') +
        '<div><b>Сено (бала)</b><small>Имаш ' + Save.data.farm.hay + ' · 1 бала храни 2 животни (сеновал: 4) · при Боян в другия град е 5 лв.</small></div>'));
      const hayActs = el('div', 'btn-row');
      hayActs.appendChild(UI.btn('1 бала · 12 лв', 'primary small', () => V53.buyHay(1), Save.data.money < 12));
      hayActs.appendChild(UI.btn('10 бали · 110 лв', 'small', () => V53.buyHay(10), Save.data.money < 110));
      hayRow.appendChild(hayActs); list.appendChild(hayRow);
      this.sellSection(body, () => V53.traderPanel());
    }, { cls: 'wide' });
  },
  buyHay(n) {
    const cost = n >= 10 ? 110 : 12 * n;
    if (Save.data.money < cost) { SFX.play('deny'); UI.toast('Нямаш ' + cost + ' лв за сено.'); return; }
    Ledger.spend(cost, 'farm'); Save.data.farm.hay += n; SFX.play('coin');
    UI.toast('🌾 +' + n + ' бали сено (имаш ' + Save.data.farm.hay + '). Иван и ти храните от коритото.');
    Save.save(); UI.hud(); this.traderPanel();
  },

  marketPanel() {
    const sum = Economy.farmSummary();
    UI.openPanel('market', 'Животински пазар — „Ружа и син ѝ“', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Животни! Двойка възрастни ражда на всеки 6 дни — това е бизнес, не зоопарк.', 'Кози, прасета, алпаки. Продажбата обратно е при бай Мишо до кошарата ти.']) + '“'));
      body.appendChild(el('p', 'muted',
        '🚜 Купеното животно се доставя директно в кошарата (' + sum.total + '/' + sum.cap + '). ' +
        'Продажба: при бай Мишо при фермата — възрастно 65%, малко 35%. Кокошки без кошара — в кашон.'));
      if (sum.full) body.appendChild(el('div', 'auto-banner warn', '⚠ Кошарата е пълна (' + sum.total + '/' + sum.cap + ') — продай животни при бай Мишо, преди да купуваш.'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      for (const type in Economy.ANIMALS) {
        const T = Economy.ANIMALS[type], b = sum.byType[type];
        const row = el('div', 'shop-row');
        row.appendChild(el('div', 'shop-name with-spr', Sprites.img('animal_' + type) +
          '<div><b>' + T.n + (b.total ? ' (имаш ' + b.total + ')' : '') + '</b><small>' + T.desc +
          ' Продукт: ' + ITEMS[T.prod].n + ' на ' + T.every + ' сек · обратно при бай Мишо: ' + Economy.sellPrice({ type, adult: true, ageDays: 99 }) + ' лв</small></div>'));
        row.appendChild(UI.btn(T.price + ' лв', 'primary', () => { Economy.buyAnimal(type); V53.marketPanel(); },
          Save.data.money < T.price || (Save.data.owned.barn && sum.full)));
        list.appendChild(row);
      }
    }, { cls: 'wide' });
  },

  ivanPanel() {
    const s = Save.data.site, ivan = s.ivan || { n: 0, sum: 0 };
    const f = Save.data.ivanFarm, sum = Economy.farmSummary();
    UI.openPanel('ivan', '🧑‍🌾 Помощникът Иван — поръчки и всички животни', body => {
      body.appendChild(el('p', 'big', '„' + (Site.ivanActive()
        ? choice(['Всички животни са обслужени, шефе — храня, събирам, чистя. Без лимит.', 'Обикалям кошарата животно по животно. Поръчките също летят.'])
        : 'Днес няма заплата, шефе. 40 лв и пак обслужвам всички животни и поръчки.') + '“'));
      if (!Site.ivanActive() && Save.data.owned.manager) body.appendChild(el('div', 'auto-banner warn',
        '⚠ Иван е без заплата (75 лв/ден) — днес НЕ обслужва ' + sum.total + ' животни и поръчките. Осигури пари до утре сутрин.'));
      body.appendChild(el('p', '', '📦 Поръчки днес: <b>' + ivan.n + '</b> · приход <b class="money">+' + ivan.sum + ' лв</b> · чакащи: <b>' + s.orders.length + '</b>' +
        (s.orders.length && !s.orders.some(o => Site.canFulfill(o)) ? ' — ⚠ няма стока за тях!' : '')));
      const farmItems = Object.keys(f.items || {}).map(id => Economy.itemName(id) + ' ×' + f.items[id]).join(', ');
      body.appendChild(el('p', '', '🐐 Животни днес: обслужени <b>' + (f.served || 0) + '</b> · нахранени <b>' + (f.fed || 0) + '</b> (−' + (f.hayUsed || 0) + ' сено, остават ' + Save.data.farm.hay + ') · събрани <b>' + f.n + ' продукта</b> (~' + f.sum + ' лв' + (farmItems ? ': ' + farmItems : '') + ') → ' + (Save.data.owned.warehouse ? 'склада' : 'рафта у дома') +
        (f.cleaned ? ' · почистена кошара ×' + f.cleaned : '') + ' · чистота сега ' + sum.clean + '%.'));
      body.appendChild(el('p', 'muted small',
        'Иван минава през ВСИЧКИ ' + sum.total + ' животни: храни със сено (най-гладните първо), събира цялата готова продукция без лимит и чисти кошарата. ' +
        'Ако сеното свърши, предупреждава веднага — купи при бай Мишо (12 лв/бала). ' + esc(this.breedLine())));
      const row = el('div', 'btn-row');
      row.appendChild(UI.btn('🐐 Кошарата (' + sum.total + '/' + sum.cap + ')', 'primary', () => UI.farm()));
      row.appendChild(UI.btn('📊 Бизнес център', '', () => UI.biz()));
      row.appendChild(UI.btn('Довиждане', '', () => UI.closeAll()));
      body.appendChild(row);
    }, { cls: 'wide' });
  },

  // контекстни подсказки + километри с мотор (вика се от V5.tick през 19_v52)
  tick(dt) {
    if (Game.state === 'menu' || (typeof V52 !== 'undefined' && V52.introOpen())) return;
    // изминати км със скутер/мотор — за tutorial етапа „Шофиране и мотор“
    if ((Game.driving === 'scooter' || Game.driving === 'motor') && Game.player) {
      if (this._lastPos) {
        const d = Math.hypot(Game.player.x - this._lastPos[0], Game.player.y - this._lastPos[1]);
        if (d < 120) {
          if (!Save.data.v53) Save.data.v53 = { stats: {} };
          if (!Save.data.v53.stats) Save.data.v53.stats = {};
          Save.data.v53.stats.motoKm = (Save.data.v53.stats.motoKm || 0) + d / TILE * 0.05;
        }
      }
      this._lastPos = [Game.player.x, Game.player.y];
    } else this._lastPos = null;

    this._hintT += dt;
    if (this._hintT < 2.5 || typeof V52 === 'undefined') return;
    this._hintT = 0;
    const p = Game.player; if (!p) return;
    const tx = p.x / TILE, ty = p.y / TILE;
    if (Game.mapId === 'town' && tx > 142 && ty > 8 && ty < 46) {
      V52.hint('farm53', '🐐 Фермата: бай Мишо купува и ПРОДАВА животни + сено. Двойка възрастни ражда малко на всеки 6 дни. Иван обслужва всички животни.');
    }
    if (Game.mapId === 'town' && tx > 140 && ty > 50) {
      V52.hint('salon53', '🏍 Автосалонът: скутер 400 лв и мотор 1300 лв. ↑ газ · ↓ спирачка · ←/→ завиване. Без товар, само скорост.');
    }
    if (Game.mapId === 'town' && ty > 72 && tx > 45 && tx < 75) {
      V52.hint('forest53', '🌲 Гората е на юг по булеварда (табели 🌲 ГОРА ↓). Бай Кольо: резачка 450 лв, кон с каруца 850 лв, трупи по 12 лв.');
    }
    if (Game.driving === 'scooter' || Game.driving === 'motor') {
      V52.hint('moto53', '🏍 ↑ газ · ↓ спирачка · ←/→ завиване · Space ръчна · H клаксон. Километражът е долу вдясно; спри и E за слизане.');
    }
  },
};

// панелите от v5.3 заменят старите (продажба/раждане/Иван за всички)
UI.farm = function () { V53.farmPanel(); };
UI.farmTrader = function () { V53.traderPanel(); };
UI.market = function () { V53.marketPanel(); };
UI.ivanReport = function () { V53.ivanPanel(); };

// Бизнес центърът се брои за tutorial етапа „Академия и бизнес“
if (typeof UI.biz === 'function') {
  const _biz = UI.biz.bind(UI);
  UI.biz = function () {
    if (!Save.data.v53) Save.data.v53 = { stats: {} };
    if (!Save.data.v53.stats) Save.data.v53.stats = {};
    Save.data.v53.stats.bizSeen = (Save.data.v53.stats.bizSeen || 0) + 1;
    return _biz.apply(null, arguments);
  };
}

// закачане към съществуващия tick (V5.tick вече вика V52.tick)
if (typeof V5 !== 'undefined' && typeof V5.tick === 'function') {
  const _tick53 = V5.tick.bind(V5);
  V5.tick = function (dt) { _tick53(dt); V53.tick(dt); };
}
