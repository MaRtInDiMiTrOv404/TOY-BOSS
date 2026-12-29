'use strict';
/* =====================================================================
   04_economy.js — предмети, рецепти, карти 2.0, сайт и реклами, ферма, превозни средства, търг
   ===================================================================== */
const ITEMS = {
  stone: { n: 'Камък', k: 'res' }, stick: { n: 'Пръчка', k: 'res' }, marker: { n: 'Бял маркер', k: 'res' }, cap: { n: 'Шишен капак', k: 'res' },
  rope: { n: 'Въже', k: 'res' }, cardboard: { n: 'Картон', k: 'res' }, clay: { n: 'Глина', k: 'res' }, glue: { n: 'Лепило', k: 'res' }, paper: { n: 'Хартия', k: 'res' },
  ball: { n: 'Топка', k: 'toy', v: 4 }, car: { n: 'Количче', k: 'toy', v: 5 }, dino: { n: 'Динозавър', k: 'toy', v: 7 }, plush: { n: 'Плюшено мече', k: 'toy', v: 10 },
  blocks: { n: 'Кубчета', k: 'toy', v: 6 }, duck: { n: 'Патенце', k: 'toy', v: 4 }, hoop: { n: 'Обръч', k: 'toy', v: 6 }, bucket: { n: 'Кофичка и лопатка', k: 'toy', v: 5 },
  robot: { n: 'Робот-играчка', k: 'toy', v: 14 }, puzzle: { n: 'Пъзел', k: 'toy', v: 8 },
  petrock: { n: 'Каменен домашен любимец', k: 'craft', v: 9, recipe: { stone: 1, marker: 1 } },
  capcar: { n: 'Количка от капаци', k: 'craft', v: 12, recipe: { cap: 4, stick: 1 } },
  sticksword: { n: 'Пръчка-меч', k: 'craft', v: 8, recipe: { stick: 2, rope: 1 } },
  boxrobot: { n: 'Картонен робот', k: 'craft', v: 20, recipe: { cardboard: 2, glue: 1, marker: 1 } },
  claypot: { n: 'Глинения грънче', k: 'craft', v: 14, recipe: { clay: 2, marker: 1 } },
  slingshot: { n: 'Прашка', k: 'craft', v: 10, recipe: { stick: 1, rope: 1, cap: 1 } },
  kite: { n: 'Хвърчило', k: 'craft', v: 16, recipe: { paper: 2, stick: 2, rope: 1 } },
  duckfamily: { n: 'Патено семейство', k: 'craft', v: 22, recipe: { duck: 2, marker: 1, cap: 2 } },
  egg: { n: 'Яйце (все още топло)', k: 'farm', v: 6 }, milk: { n: 'Козе мляко', k: 'farm', v: 14 }, wool: { n: 'Вълна', k: 'farm', v: 30 },
  truffle: { n: 'Трюфел', k: 'farm', v: 80 }, alpacawool: { n: 'Алпакова вълна', k: 'farm', v: 70 }, cowmilk: { n: 'Краве мляко', k: 'farm', v: 40 },
  wood: { n: 'Дърва за огрев (трупа)', k: 'res', v: 18 },
  chickenbox: { n: 'Кокошка в кашон', k: 'special', v: 0 }, goldbar: { n: 'Златна барета', k: 'special', v: 110 },
  press: { n: 'Преса за играчки', k: 'machine' }, toolcart: { n: 'Тележка с инструменти', k: 'machine' },
  // от Китай
  cn_plush: { n: 'Плюшено мече (Китай)', k: 'toy', v: 6 }, cn_ball: { n: 'Топка (Китай)', k: 'toy', v: 2 }, cn_car: { n: 'Количка (Китай)', k: 'toy', v: 3 }, cn_robot: { n: 'Робот (Китай)', k: 'toy', v: 9 }, cn_marker: { n: 'Бял маркер (Китай)', k: 'res' }, cn_cap: { n: 'Шишен капак (Китай)', k: 'res' },
  // от мандрата
  cheese: { n: 'Сирене „Зорница“', k: 'farm', v: 60 }, cheese2: { n: 'Кашкавал „Тошо“', k: 'farm', v: 150 }, scarf: { n: 'Алпаков шал', k: 'farm', v: 180 }, sweater: { n: 'Плетен пуловер', k: 'farm', v: 110 }, truffleoil: { n: 'Трюфелово масло', k: 'farm', v: 220 }, eggbox: { n: 'Яйца в кутия (6 бр.)', k: 'farm', v: 45 },
  // „специална стока“ — фикционална, от дилъра в Лозата. Полицията я обръща внимание!
  leaf_bag: { n: '„Билкова смес“ (уж за чай)', k: 'shady', v: 0 }, cyber_candy: { n: 'Кибер бонбони „Турбо“', k: 'shady', v: 0 }, mystery_powder: { n: 'Бяла пудра за поници', k: 'shady', v: 0 }, goat_tonic: { n: 'Козьи капки „МегаМу“', k: 'shady', v: 0 },
};
const GROUPS = { res: 'Ресурси', toy: 'Откраднати играчки', craft: 'Изработени играчки', farm: 'Фермерски продукти', forest: 'Гора', special: 'Специални', machine: 'Машини', shady: '„Специална стока“ (рискова)' };

// ---------- финансов дневник (бизнес симулатор) ----------
const Ledger = {
  TAGS: { site: 'Сайт (поръчки)', deals: 'Продажби на деца', street: 'Улица', olx: 'ОЛХ', bourse: 'Борса', cards: 'Карти', ads: 'Реклами', shop: 'Магазин', imports: 'Внос', salary: 'Заплата (Иван)', villa: 'Имение', bank: 'Банка', fine: 'Глоби/гаранции', cheat: 'Чийт', farm: 'Ферма/пазар', freelance: 'Freelance', misc: 'Друго', wood: 'Дърва/гора', factory: 'Цех (машини/наем)', raw: 'Суровини', wages: 'Заплати (цех)', rent: 'Наем', utilities: 'Ток/поддръжка', tax: 'Данъци/такси', food: 'Храна', courses: 'Курсове', returns: 'Връщания/рекламации', vehicles: 'Автомобили/ъпгрейди' },
  add(n, tag) {
    const d = Save.data;
    if (!d.ledger) d.ledger = { day: Game.day, today: { earn: {}, spend: {} }, hist: [] };
    const L = d.ledger;
    if (L.day !== Game.day) {
      const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
      L.hist.push({ day: L.day, earn: sum(L.today.earn), spend: sum(L.today.spend), earnBy: Object.assign({}, L.today.earn), spendBy: Object.assign({}, L.today.spend) });
      L.hist = L.hist.slice(-14);
      L.day = Game.day; L.today = { earn: {}, spend: {} };
    }
    const box = n >= 0 ? L.today.earn : L.today.spend;
    box[tag] = (box[tag] || 0) + Math.abs(Math.round(n));
  },
  earn(n, tag) { if (!n) return 0; const v = Math.round(n); Save.data.money += v; if (Save.data.stats) Save.data.stats.earnTotal = (Save.data.stats.earnTotal || 0) + v; Ledger.add(v, tag || 'misc'); if (typeof UI !== 'undefined' && UI.moneyDelta) UI.moneyDelta(v); return v; },
  spend(n, tag) { if (!n) return 0; const v = Math.round(n); Save.data.money -= v; if (Save.data.stats) Save.data.stats.spendTotal = (Save.data.stats.spendTotal || 0) + v; Ledger.add(-v, tag || 'misc'); if (typeof UI !== 'undefined' && UI.moneyDelta) UI.moneyDelta(-v); return v; },
  todaySum(kind) { const t = Save.data.ledger.today[kind]; let s = 0; for (const k in t) s += t[k]; return s; },
  invValue() {
    let v = 0; const L = Save.data.logistics || {};
    for (const src of [Save.data.inv, Save.data.wh, L.shelf || {}, L.vanCargo || {}]) for (const id in src) if (ITEMS[id]) v += (ITEMS[id].v || 0) * src[id];
    for (const o of (L.customs || [])) if (ITEMS[o.id]) v += (ITEMS[o.id].v || 0) * o.qty;
    v += (Save.data.forest ? Save.data.forest.cartWood || 0 : 0) * 18;
    return Math.round(v);
  },
  netWorth() {
    let v = Save.data.money + this.invValue();
    if (typeof Bourse !== 'undefined') v += Bourse.portfolio();
    for (const c of Save.data.cards) if (!c.water) v += Cards.price(c);
    const a = Economy.ANIMALS; for (const an of Save.data.farm.animals) if (a[an.type]) v += Math.round(a[an.type].price * 0.7);
    return Math.round(v);
  },
  TITLE: [[0, 'Уличен търговец'], [800, 'Дребен предприемач'], [3000, 'Магнат на квартала'], [12000, 'Крал на играчките'], [40000, 'Импресарио с бус'], [100000, 'ИМПЕРИЯ „ТОШО“']],
  titleLevel() { const nw = this.netWorth(); let l = 0; for (let i = 0; i < this.TITLE.length; i++) if (nw >= this.TITLE[i][0]) l = i; return l; },
  title() { return this.TITLE[this.titleLevel()][1]; },
};
const DRUGS = [
  { id: 'cyber_candy', n: 'Кибер бонбони „Турбо“', buy: 28, sell: 52, desc: 'Официално за деца. Неофициално — за три нощи без сън.' },
  { id: 'leaf_bag', n: '„Билкова смес“ (уж за чай)', buy: 40, sell: 70, desc: 'Опаковката пише „за чай“. Чайът в града вече не е същият.' },
  { id: 'goat_tonic', n: 'Козьи капки „МегаМу“', buy: 55, sell: 95, desc: 'Козите ги обожават. Прекалено много. Не давай на кози.' },
  { id: 'mystery_powder', n: 'Бяла пудра за поници', buy: 90, sell: 160, desc: 'Поническата индустрия е странна. Много странна.' },
];

const Economy = {
  itemName(id) { return ITEMS[id] ? ITEMS[id].n : id; },
  count(id) { return Save.data.inv[id] || 0; },
  add(id, n) { Save.data.inv[id] = (Save.data.inv[id] || 0) + n; if (Save.data.inv[id] <= 0) delete Save.data.inv[id]; },
  capacity() { return 3 + (Save.data.owned.cart ? 6 : 0) + (Save.data.owned.toolcart ? 4 : 0); },
  // ---- логистика: раница + рафт у дома (200) + склад + бус (99, само стока) + митница ----
  shelfCount() { let n = 0; for (const id in Save.data.logistics.shelf) n += Save.data.logistics.shelf[id] || 0; return n; },
  shelfFree() { return Math.max(0, (Save.data.logistics.shelfCap || 200) - this.shelfCount()); },
  vanCargoCount() { let n = 0; for (const id in Save.data.logistics.vanCargo) n += Save.data.logistics.vanCargo[id] || 0; return n; },
  vanFree() { return Math.max(0, 99 - this.vanCargoCount()); },
  customsCount() { return (Save.data.logistics.customs || []).reduce((a, o) => a + (o.qty || 0), 0); },
  _boxAdd(box, id, n) { box[id] = (box[id] || 0) + n; if (box[id] <= 0) delete box[id]; },
  // автоматично складиране: склад (ако има) → рафт у дома → раница. Връща къде е отишло.
  store(id, n) {
    const out = { warehouse: 0, shelf: 0, inv: 0 }; if (!n) return out;
    if (Save.data.owned.warehouse) { this._boxAdd(Save.data.wh, id, n); out.warehouse = n; return out; }
    const toShelf = Math.min(n, this.shelfFree());
    if (toShelf) { this._boxAdd(Save.data.logistics.shelf, id, toShelf); out.shelf = toShelf; }
    if (n - toShelf) { this.add(id, n - toShelf); out.inv = n - toShelf; }
    return out;
  },
  storeLabel(out) { return out.warehouse ? 'в склада' : out.shelf && out.inv ? 'на рафта у дома и в раницата' : out.shelf ? 'на рафта у дома' : 'в раницата'; },
  // налично за сайт/Иван/мандра: раница + рафт + склад (НЕ бус/митница — те първо се разтоварват)
  total(id) { return this.count(id) + (Save.data.logistics.shelf[id] || 0) + (Save.data.wh[id] || 0); },
  take(id, n) {
    let left = n;
    const fromInv = Math.min(left, this.count(id)); if (fromInv) { this.add(id, -fromInv); left -= fromInv; }
    if (left) { const q = Math.min(left, Save.data.logistics.shelf[id] || 0); if (q) { this._boxAdd(Save.data.logistics.shelf, id, -q); left -= q; } }
    if (left) { const q = Math.min(left, Save.data.wh[id] || 0); if (q) { this._boxAdd(Save.data.wh, id, -q); left -= q; } }
    return n - left;
  },
  // прехвърляне между кутии с капацитет; връща прехвърленото количество
  transfer(from, to, id, qty) {
    const boxes = { inv: Save.data.inv, shelf: Save.data.logistics.shelf, van: Save.data.logistics.vanCargo, wh: Save.data.wh };
    const src = boxes[from], dst = boxes[to]; if (!src || !dst || from === to) return 0;
    let n = Math.min(qty, src[id] || 0);
    if (to === 'van') n = Math.min(n, this.vanFree());
    if (to === 'shelf') n = Math.min(n, this.shelfFree());
    if (n <= 0) return 0;
    this._boxAdd(src, id, -n); this._boxAdd(dst, id, n); Save.save(); UI.hud();
    return n;
  },
  vanNear(x, y, tiles) {
    tiles = tiles || 9;
    if (Game.driving === 'van') return dist(Game.player.x, Game.player.y, x, y) < tiles * TILE;
    const v = Save.data.vehicles.van;
    return !!(Save.data.owned.van && v && v.map === Game.mapId && dist(v.x, v.y, x, y) < tiles * TILE);
  },
  vanAtCustoms() { return Game.mapId === 'town' && this.vanNear(139 * TILE, 36 * TILE, 10); },
  vanAtHome() {
    if (Game.mapId === 'home') { const v = Save.data.vehicles.van; return !!(Save.data.owned.van && v && v.map === 'town' && dist(v.x, v.y, 77 * TILE, 19 * TILE) < 11 * TILE); }
    return Game.mapId === 'town' && this.vanNear(77 * TILE, 19 * TILE, 11);
  },
  vanAtWarehouse() { return Game.mapId === 'town' && this.vanNear(116 * TILE, 36 * TILE, 10); },
  loadCustoms(index, qty) {
    const list = Save.data.logistics.customs, o = list[index]; if (!o) return 0;
    if (!Save.data.owned.van) { SFX.play('deny'); UI.toast('За митницата ти трябва бус „Тошо Експрес“ (магазина, 1400 лв). Стоката чака тук — не се губи.'); return 0; }
    if (!this.vanAtCustoms()) { SFX.play('deny'); UI.toast('Докарай буса до митницата (източния логистичен двор, до Районното) и паркирай до рампата.'); return 0; }
    const n = Math.min(qty, o.qty, this.vanFree());
    if (n <= 0) { SFX.play('deny'); UI.toast('Бусът е пълен: ' + this.vanCargoCount() + '/99. Разтовари на рафта у дома или в склада.'); return 0; }
    o.qty -= n; this._boxAdd(Save.data.logistics.vanCargo, o.id, n);
    if (o.qty <= 0) list.splice(index, 1);
    SFX.play('pack'); Save.save(); UI.hud();
    UI.toast('🚐 Натоварени в буса: ' + this.itemName(o.id) + ' ×' + n + ' (' + this.vanCargoCount() + '/99). Животни в буса не се карат — само стока!');
    return n;
  },
  carriedToys() { let n = 0; for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'toy') n += Save.data.inv[id]; return n; },
  saleMult() { return (1 + Save.data.rep * 0.02) * (Save.data.owned.press ? 1.3 : 1) * (1 + Math.min(Ledger.titleLevel(), 5) * 0.02); },
  gather(kind) {
    const out = [], pool = kind === 'dig' ? [['stone', 5], ['clay', 2]] : [['stick', 4], ['cap', 4], ['cardboard', 3], ['paper', 3], ['rope', 1]];
    const n = randi(1, 2);
    for (let i = 0; i < n; i++) { const id = weighted(pool), q = randi(1, 2); this.add(id, q); const e = out.find(o => o[0] === id); if (e) e[1] += q; else out.push([id, q]); }
    return out;
  },
  canCraft(id) { const r = ITEMS[id].recipe; for (const k in r) if (this.count(k) < r[k]) return false; return true; },
  craft(id) { if (!this.canCraft(id)) return false; for (const k in ITEMS[id].recipe) this.add(k, -ITEMS[id].recipe[k]); this.add(id, 1); SFX.play('craft'); Quest.progress('craft1'); Save.save(); return true; },
  newWant() {
    const pool = Math.random() < 0.5 ? Object.keys(ITEMS).filter(k => ITEMS[k].k === 'craft') : Object.keys(ITEMS).filter(k => ITEMS[k].k === 'toy');
    const item = choice(pool), v = ITEMS[item].v * this.saleMult();
    return { item, max: Math.max(2, Math.round(v * rand(0.9, 1.7))), strikes: 0, counter: null };
  },
  offer(want, price) {
    if (price <= want.max) return { ok: true };
    if (price <= want.max * 1.5) { want.strikes++; const c = Math.round(want.max * 0.85); return { ok: false, counter: c, text: choice(['Твърде скъпо… давам ' + c + ' лв., че ми харесва.', c + ' лв и ти давам и бисквитка.', 'Мамо!… Аре, ' + c + ' лв и сме квит.']) }; }
    want.strikes++;
    return { ok: false, text: choice(['Аре бе, толкова пари нямам!', 'Мамо, той ме ограбва!', 'Не, благодаря. Това струва половината.', 'За тези пари купувам коза. В другия град. С автобус.']) };
  },
  sell(want, price, tag) { Ledger.earn(price, tag || 'deals'); Save.data.rep += 1; Save.data.deals++; this.add(want.item, -1); Quest.progress('sell3'); SFX.play('coin'); Save.save(); return price; },
  petPet(p) {
    const d = Save.data;
    UI.toast(choice([p.name + ' маха с опашка. Ти махаш обратно.', p.name + ' ти поднася пръстена си. Оставяш го на място.', p.name + ' се търкаля в тревата от щастие.']));
    SFX.play(p.petKind === 'dog' ? 'bark' : 'meow');
    if (d.petsDay !== d.day) {
      d.petsDay = d.day; const found = choice(['coin', 'cap', 'marker']);
      if (found === 'coin') { Ledger.earn(randi(2, 8), 'misc'); UI.toast(p.name + ' изкопа няколко стотинки! Щастливият ден на любимеца.', 3000); }
      else { this.add(found, 1); UI.toast(p.name + ' изкопа: ' + Economy.itemName(found) + '. Носи го в устата с гордост.', 3000); }
      SFX.play('coin');
    }
  },
  caught(teacher) {
    const p = Game.player; let lost = 0;
    for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'toy') { lost += Save.data.inv[id]; delete Save.data.inv[id]; }
    Save.data.warnings++; SFX.play('caught'); UI.closeAll();
    if (Game.mapId === 'kinder') Game.goMap('town', 46 * TILE + 16, 36 * TILE + 16); else { p.x = 46 * TILE + 16; p.y = 36 * TILE + 16; }
    for (const n of Game.npcs) if (n.kind === 'teacher') { n.state = 'return'; n.detection = 0; }
    const lines = ['Внимавай, че следващия път звъня на баба ти!', 'Ще те запиша в черния списък. На хладилника.', 'Крадец! Дребен, но крадец!', 'Мама ти ще чуе за това. И леля ти. И кметът.'];
    UI.toast(teacher.name + ' те хвана! ' + (lost ? 'Отне ти ' + lost + ' играчки. ' : '') + '„' + choice(lines) + '“ (Предупреждение №' + Save.data.warnings + ')', 4500);
    Save.news(teacher.name + ' ме хвана (' + lost + ' играчки загубени).'); Save.save(); UI.hud();
  },
  // ---------- превозни средства ----------
  enterVehicle(v) {
    const p = Game.player;
    const names = { car: 'колата', van: 'буса', horseCart: 'каруцата' };
    if (Game.driving) {
      if (Math.abs(p.speed || 0) > 45) { SFX.play('deny'); UI.toast('Първо спри! Спирачка: ↓ / S, ръчна: Space (на телефона — педалите и 🅿).'); return; }
      Save.data.vehicles[Game.driving] = { map: Game.mapId, x: p.x, y: p.y, dir: p.dir };
      const t = Game.driving; Game.driving = null; p.speed = 0; p.steer = 0;
      const side = p.dir + Math.PI / 2;
      for (const d of [38, -38, 52, -52]) { const nx = p.x + Math.cos(side) * d, ny = p.y + Math.sin(side) * d; if (!isSolid(Game.map, nx, ny)) { p.x = nx; p.y = ny; break; } }
      SFX.play(t === 'horseCart' ? 'horse' : 'horn');
      UI.toast(t === 'car' ? 'Колата е паркирана. На две места, естествено.' : t === 'van' ? 'Бусът е паркиран. Товар: ' + this.vanCargoCount() + '/99 стока (без животни).' : 'Конят спира и пръхти доволно. Каруцата: ' + Save.data.forest.cartWood + '/' + Save.data.forest.cartCap + ' дърва.');
    } else {
      const parked = Save.data.vehicles[v] || {};
      Game.driving = v; p.speed = 0; p.steer = 0; if (typeof parked.dir === 'number') p.dir = parked.dir;
      SFX.play(v === 'horseCart' ? 'horse' : 'engine');
      UI.toast(v === 'car' ? '🚗 В колата си! ↑ газ · ↓ спирачка/задна · ←/→ волан (WASD също) · Space ръчна · H клаксон. Километражът е долу вдясно.' : v === 'van' ? '🚐 В буса си! Само стока, капацитет 99 (сега ' + this.vanCargoCount() + '/99). ↑ газ · ↓ спирачка · ←/→ волан · Space ръчна · H клаксон.' : '🐴 На каруцата си! ↑ газ (конят тръгва) · ↓ спирачка · ←/→ завиване · Space „Тпру!“ (ръчна). Дърва: ' + Save.data.forest.cartWood + '/' + Save.data.forest.cartCap + '.', 5200);
    }
    Save.save(); UI.hud();
  },
  // ---------- ферма ----------
  ANIMALS: {
    chicken: { n: 'Кокошка', price: 40, prod: 'egg', every: 60, carry: true, desc: 'Маха яйца и се прави, че не е забелязала.' },
    goat: { n: 'Коза', price: 120, prod: 'milk', every: 90, desc: 'Изяжда всичко. Включително този надпис.' },
    sheep: { n: 'Овца', price: 220, prod: 'wool', every: 150, desc: 'Мека. Блее. Повтаря.' },
    pig: { n: 'Прасе', price: 260, prod: 'truffle', every: 200, desc: 'Търси трюфели. Понякога намира стар ботуш.' },
    alpaca: { n: 'Алпака', price: 650, prod: 'alpacawool', every: 180, desc: 'Плюе само на хора с лоша репутация.' },
    cow: { n: 'Крава', price: 900, prod: 'cowmilk', every: 110, desc: 'Произвежда мляко и тежки размисли.' },
  },
  animalsInPasture() { return Save.data.farm.animals; },
  liveAnimals() { return Game.mapId === 'town' ? Game.animals : this.animalsInPasture(); },
  // Пазарът доставя животното директно във фермата с трактор — бусът е само за стока.
  buyAnimal(type) {
    const T = this.ANIMALS[type];
    if (Save.data.money < T.price) { SFX.play('deny'); UI.toast('Нямаш толкова пари. ' + T.n.toLowerCase() + 'то не е безплатно.'); return; }
    if (!Save.data.owned.barn && !T.carry) { SFX.play('deny'); UI.toast('Къде ще го държиш? Първо купи кошара от Агро-щанда (в този град). Бусът вече е само за стока — животни не вози.'); return; }
    Ledger.spend(T.price, 'farm'); SFX.play('coin');
    const a = this.makeAnimal(type);
    if (Save.data.owned.barn) {
      const P = MAPS.town.pasture;
      a.x = rand(P[0] + 2, P[2] - 2) * TILE; a.y = rand(P[1] + 2, P[3] - 2) * TILE;
      Save.data.farm.animals.push(a);
      if (Game.mapId === 'town') { const e = new Animal(a); e.src = a; Game.animals.push(e); }
      UI.toast('🚜 ' + T.n + ' ' + a.name + ' е доставено директно в кошарата ти. Бусът е само за стока (99 бр.), животни не се товарят в него.', 4600);
    } else { this.add('chickenbox', 1); UI.toast('Кокошката ' + a.name + ' е в кашон в раницата ти. Кудкудяку.'); }
    Save.news('Купено животно: ' + T.n + ' ' + a.name + '.'); Save.save(); UI.hud(); return a;
  },
  makeAnimal(type) { return { id: Date.now() + Math.random(), type, name: choice(ANIMAL_NAMES), hunger: 100, happy: 60, prodT: 0, ready: false }; },
  // покупка директно във фермата от търговеца бай Мишо — по-скъпо, но без път до другия град
  FARM_TRADER_MULT: 1.6,
  farmTraderPrice(type) { return Math.round(this.ANIMALS[type].price * this.FARM_TRADER_MULT); },
  buyAnimalAtFarm(type) {
    const T = this.ANIMALS[type], price = this.farmTraderPrice(type);
    if (!Save.data.owned.barn) { SFX.play('deny'); UI.toast('Бай Мишо: „Първо кошара, момче. Животно без дом е просто турист.“ (Агро-щанд, другия град)'); return false; }
    if (Save.data.money < price) { SFX.play('deny'); UI.toast('Бай Мишо: „' + price + ' лв, нито стотинка по-малко. Пътят до другия град е безплатен, ако имаш време.“'); return false; }
    Ledger.spend(price, 'farm'); SFX.play('coin');
    const a = this.makeAnimal(type), P = MAPS.town.pasture;
    a.x = rand(P[0] + 2, P[2] - 2) * TILE; a.y = rand(P[1] + 2, P[3] - 2) * TILE;
    Save.data.farm.animals.push(a);
    if (Game.mapId === 'town') { const e = new Animal(a); e.src = a; Game.animals.push(e); }
    UI.toast(T.n + ' ' + a.name + ' вече е в кошарата! Бай Мишо я докара с трактора. (−' + price + ' лв)', 4200);
    Save.news('Купено от търговеца при фермата: ' + T.n + ' ' + a.name + ' за ' + price + ' лв.');
    Save.save(); UI.hud();
    return true;
  },
  barnAction() {
    const boxes = this.count('chickenbox');
    if (boxes && Save.data.owned.barn) { const P = MAPS.town.pasture; for (let i = 0; i < boxes; i++) { const a = { id: Date.now() + i, type: 'chicken', name: choice(ANIMAL_NAMES), hunger: 100, happy: 60, prodT: 0, ready: false, x: rand(P[0] + 2, P[2] - 2) * TILE, y: rand(P[1] + 2, P[3] - 2) * TILE }; Save.data.farm.animals.push(a); const e = new Animal(a); e.src = a; Game.animals.push(e); } this.add('chickenbox', -boxes); SFX.play('moo'); UI.toast(boxes + ' кокошки излетяха от кашоните. Свободата е прекрасна.'); }
    UI.farm();
  },
  feed() {
    const n = this.animalsInPasture().length, f = Save.data.farm;
    if (!n) { UI.toast(Save.data.owned.barn ? 'Няма кого да храниш. Пазарът в другия град е пълен с кандидати.' : 'Първо купи кошара.'); return; }
    const need = Math.ceil(n / (Save.data.owned.hayloft ? 4 : 2));
    if (f.hay < need) { SFX.play('deny'); UI.toast('Трябват ' + need + ' сено. Коси трева в полето или купи от другия град.'); return; }
    f.hay -= need; const add = Save.data.owned.hayloft ? 60 : 40;
    for (const a of this.liveAnimals()) a.hunger = Math.min(100, a.hunger + add);
    SFX.play('moo'); UI.toast('Всички са нахранени (−' + need + ' сено). ' + choice(['Козите са доволни. Засега.', 'Прасето благодари с дълбоко „грю“.', 'Кокошките кудкудякаха три пъти. Това е комплимент.']));
  },
  collectAnimal(a, auto) {
    const T = this.ANIMALS[a.type]; a.ready = false; Save.data.farm.collected++; Quest.progress('farm2');
    const src = Save.data.farm.animals.find(x => x.id === a.id); if (src) src.ready = false;
    if (auto === 'ivan') {
      const out = this.store(T.prod, 1), val = ITEMS[T.prod].v || 0;
      const st = Save.data.ivanFarm; st.n++; st.sum += val; st.items[T.prod] = (st.items[T.prod] || 0) + 1;
      return out;
    }
    if (auto) { const out = this.store(T.prod, 1); UI.toast('Машината за доене събра: ' + ITEMS[T.prod].n + ' от ' + a.name + ' (' + this.storeLabel(out) + ').', 1800); }
    else { this.add(T.prod, 1); SFX.play('coin'); UI.toast('Взе: ' + ITEMS[T.prod].n + ' от ' + a.name + '. ' + choice(['Ммм.', 'Пресни!', 'Пахне на ферма.'])); }
    UI.hud(); Save.save();
  },
  // Иван събира продукцията сам през деня (когато е платен) и я складира на рафт/склад.
  ivanCollectReady(limit) {
    if (!Site.ivanActive()) return 0;
    let done = 0;
    for (const a of Save.data.farm.animals) {
      if (done >= (limit || 3)) break;
      if (!a.ready) continue;
      const live = Game.animals.find(e => e.id === a.id);
      this.collectAnimal(live || a, 'ivan'); done++;
    }
    if (done) {
      Save.save(); UI.hud();
      if (Game.time - (this._ivanFarmToastT || -99) > 45) {
        this._ivanFarmToastT = Game.time;
        const st = Save.data.ivanFarm;
        UI.toast('🧑‍💼 Иван събра от животните: днес ' + st.n + ' продукта (~' + st.sum + ' лв) → ' + (Save.data.owned.warehouse ? 'склада' : 'рафта у дома') + '.', 3400);
      }
    }
    return done;
  },
  ivanTick(dt) {
    if (!Site.ivanActive()) return;
    this._ivanFarmT = (this._ivanFarmT || 0) + dt;
    if (this._ivanFarmT < 6) return;
    this._ivanFarmT = 0;
    this.ivanCollectReady(3);
  },
  petAnimal(a) {
    if (a.petT > 0) { UI.toast(choice([a.name + ' те поглежда с презрение.', a.name + ' вече е погален. Достатъчно за днес.', 'Остави козата на мира. Тя мисли.'])); return; }
    a.petT = 20; a.happy = Math.min(100, a.happy + 10); SFX.play('moo');
    UI.toast(choice(['Погали ' + a.name + '. Той/тя затваря очи. Щастие +10.', a.name + ' изръмжа доволно. Или това беше корем.', a.name + ' те близна. Сега миришеш на коза.']));
  },
  animalEscapes(a) {
    Save.data.farm.animals = Save.data.farm.animals.filter(x => x.id !== a.id); Game.animals = Game.animals.filter(x => x !== a); Save.data.farm.escaped++;
    SFX.play('alert'); UI.toast(a.name + ' избяга! Гладната коза не чака. Търси я в кръчмата „При козата“.', 4500); Save.news(a.name + ' избяга от глад.');
  },
  farmEvent(dt) {
    const f = Save.data.farm; if (!this.animalsInPasture().length) return;
    f.nextEvent -= dt; if (f.nextEvent > 0) return;
    f.nextEvent = rand(90, 160);
    const list = this.animalsInPasture(), a = choice(list);
    const ev = choice([
      () => { f.hay += 2; UI.toast(a.name + ' изяде един чифт гащи на съседа. Съседът е бесен, но в резултат се получи 2 сено. Не питай.'); },
      () => { Save.data.rep += 1; UI.toast(a.name + ' беше сниман от минувач. Стана вирусна в ЛайкБук: +1 репутация.'); },
      () => { const v = this.count('milk'); if (v) { this.add('milk', -1); UI.toast(a.name + ' ритна буркан с мляко. Бурканът загуби.'); } else UI.toast(a.name + ' се опита да ритне буркан. Не намери. Продължи да търси.'); },
      () => { a.happy = Math.min(100, a.happy + 15); UI.toast(a.name + ' намери бисквитка в тревата. Щастие +15. Бисквитката — въпросна.'); },
      () => { UI.toast(a.name + ' изгуби интерес към живота за 3 секунди. После го намери отново. Философска коза.'); },
      () => { const o = choice(list); if (o !== a) { o.happy = Math.min(100, o.happy + 5); UI.toast(a.name + ' и ' + o.name + ' се скараха за едно място на слънце. Загуби третото прасе.'); } },
    ]);
    ev(); Save.save();
  },
  sleep() {
    Save.data.day++; Game.day++; Game.clock = 7 * 60;
    if (Save.data.needs) { Save.data.needs.energy = 100; Save.data.needs.hunger = clamp(Save.data.needs.hunger - 18, 5, 100); Save.data.needs.warned30 = false; Save.data.needs.warned15 = false; }
    for (const a of Save.data.farm.animals) a.hunger = Math.max(0, a.hunger - 15);
    if (Game.mapId === 'villa') { Save.data.rep += 1; UI.toast('Спи в твое ИМЕНИЕ. Матракът е шведски, сънят е милиардерски. +1 репутация.', 4000); }
    else UI.toast('Спи… Сънува, че си гигантска котка, която продава карти. Събуждаш се. +1 ден.', 4000);
    Save.news('Нов ден. Козите са (надяваме се) все още тук.');
  },
  migrate() {
    const d = Save.data, f = d.farm;
    // СТАР СЕЙФ: животни в буса → директно в пасището (бусът вече е само за стока)
    const stranded = [];
    const seen = new Set();
    for (const a of (f.van || [])) if (a && a.type && !seen.has(a.id)) { seen.add(a.id); stranded.push(a); }
    for (const a of f.animals) if (a && a.inVan && !seen.has(a.id)) { seen.add(a.id); stranded.push(a); }
    if (stranded.length) {
      const P = MAPS.town.pasture;
      for (const a of stranded) {
        a.inVan = false;
        if (typeof a.x !== 'number') { a.x = rand(P[0] + 2, P[2] - 2) * TILE; a.y = rand(P[1] + 2, P[3] - 2) * TILE; }
        if (!f.animals.some(x => x.id === a.id)) f.animals.push(a);
      }
      Save.news('Животните от стария бус (' + stranded.map(a => a.name).join(', ') + ') са преместени в кошарата. Бусът вече вози само стока.');
    }
    f.van = [];
    for (const a of f.animals) delete a.inVan;
    if (!d.logistics) d.logistics = { shelf: {}, shelfCap: 200, vanCargo: {}, vanCap: 99, customs: [] };
    if (!d.ivanFarm) d.ivanFarm = { n: 0, sum: 0, items: {} };
    if (!d.forest) d.forest = { trees: {}, cartWood: 0, cartCap: 30, chopped: 0, sold: 0, earned: 0 };
    if (Save._legacyCards) {
      for (const r of ['C', 'R', 'S', 'U']) for (let i = 0; i < (Save._legacyCards[r] || 0); i++) { const set = choice(Object.keys(CARD_SETS)); Save.data.cards.push({ id: Save.data.cardSeq++, set, name: choice(CARD_SETS[set][r]), r, holo: Math.random() < 0.1, grade: 0, fake: false, water: false }); }
      Save._legacyCards = null;
    }
  },
  // ---------- гора: резачка, кон с каруца, дърва ----------
  WOOD_PRICE: 18, CHAINSAW_PRICE: 450, HORSE_CART_PRICE: 850,
  cartNear(x, y, tiles) {
    tiles = tiles || 7;
    if (Game.driving === 'horseCart') return dist(Game.player.x, Game.player.y, x, y) < tiles * TILE;
    const v = Save.data.vehicles.horseCart;
    return !!(Save.data.owned.horseCart && v && v.map === Game.mapId && dist(v.x, v.y, x, y) < tiles * TILE);
  },
  chopTree(tx, ty) {
    const m = Game.map; if (!m || m.id !== 'forest' || m.grid[ty][tx] !== 'T') return false;
    if (!Save.data.owned.chainsaw) { SFX.play('deny'); UI.toast('Трябва ти резачка (моторен трион) — 450 лв при дърваря бай Кольо на поляната или в магазина.'); return false; }
    const logs = randi(3, 5) + (Save.data.forest.sawLevel >= 2 ? 1 : 0), F = Save.data.forest;
    const cx = tx * TILE + 16, cy = ty * TILE + 16;
    const toCart = this.cartNear(cx, cy, 8) ? Math.min(logs, F.cartCap - F.cartWood) : 0;
    const carryRoom = Math.max(0, 5 - this.count('wood'));
    const toBag = Math.min(logs - toCart, carryRoom);
    if (!toCart && !toBag) {
      SFX.play('deny');
      UI.toast(F.cartWood >= F.cartCap ? 'Каруцата е пълна (' + F.cartWood + '/' + Save.data.forest.cartCap + ' дърва). Продай ги при бай Кольо.' : 'Няма къде да сложиш дървата: докарай коня с каруцата наблизо (носи 30) или освободи раницата (носиш до 5 трупи).', 4200);
      return false;
    }
    m.grid[ty][tx] = 'o'; // пън
    F.trees[tx + ',' + ty] = Save.data.playtime + 300; // ново дърво след ~5 мин игра
    F.cartWood += toCart; if (toBag) this.add('wood', toBag); F.chopped++;
    Render.invalidate(m);
    Game.burst(cx, cy, '#8a5a33', 14); Game.burst(cx, cy - 10, '#3f9a3a', 10);
    SFX.play('treefall'); Game.shake = Math.max(Game.shake, 3);
    UI.toast('🪵 Отрязано дърво: +' + (toCart + toBag) + ' трупи' + (toCart ? ' в каруцата (' + F.cartWood + '/' + Save.data.forest.cartCap + ')' : '') + (toBag ? ' в раницата (' + this.count('wood') + '/5)' : '') + '. Продават се по ' + this.WOOD_PRICE + ' лв при бай Кольо.', 4200);
    Save.save(); UI.hud();
    return true;
  },
  sellWood() {
    const F = Save.data.forest, inBag = this.count('wood'), total = F.cartWood + inBag;
    if (!total) { SFX.play('deny'); UI.toast('Нямаш дърва за продаване. Режи в гората с резачка и товари каруцата.'); return 0; }
    let sum = total * this.WOOD_PRICE, contractNote = '';
    const C = F.contract;
    if (C && !C.done && Game.day <= C.deadline) {
      const used = Math.min(total, Math.max(0, C.qty - (C.have || 0)));
      if (used > 0) { sum += used * (C.price - this.WOOD_PRICE); C.have = (C.have || 0) + used; contractNote = ' Договор: ' + C.have + '/' + C.qty + ' трупи по ' + C.price + ' лв.'; if (C.have >= C.qty) { C.done = true; F.contractsDone = (F.contractsDone || 0) + 1; sum += C.bonus || 0; contractNote += ' Договорът е изпълнен! Бонус +' + (C.bonus || 0) + ' лв.'; } }
    }
    F.cartWood = 0; if (inBag) this.add('wood', -inBag);
    F.sold += total; F.earned += sum;
    if (Save.data.stats) Save.data.stats.woodSold += total;
    Ledger.earn(sum, 'wood'); SFX.play('coin');
    UI.toast('🪵 Продадени ' + total + ' трупи = +' + sum + ' лв.' + contractNote + ' Бай Кольо: „Добра работа, момче!“', 4600);
    Save.news('Продадени дърва: ' + total + ' трупи за ' + sum + ' лв.');
    Save.save(); UI.hud();
    return sum;
  },
  buyForestGear(id) {
    const price = id === 'chainsaw' ? this.CHAINSAW_PRICE : this.HORSE_CART_PRICE;
    if (Save.data.owned[id]) return false;
    if (Save.data.money < price) { SFX.play('deny'); UI.toast('Нямаш ' + price + ' лв.'); return false; }
    Ledger.spend(price, 'wood'); Save.data.owned[id] = true; SFX.play('coin');
    if (id === 'horseCart') {
      Save.data.vehicles.horseCart = { map: 'forest', x: 36 * TILE + 16, y: 41 * TILE + 16, dir: -Math.PI / 2 };
      UI.toast('🐴 Конят с каруцата те чака на поляната в гората (до обора). Качи се с E — кара се с газ/спирачка/волан като кола, носи 30 трупи.', 5200);
    } else UI.toast('🪚 Резачката е твоя! В гората застани до дърво и натисни E — реже за ~3 секунди.', 4600);
    Save.save(); UI.hud();
    return true;
  }
};

// ---------- карти 2.0 ----------
const CARD_SETS = {
  'Монстро-Мания': { C: ['Слузел', 'Патенце-монстр', 'Кюмбек', 'Прахляк', 'Хлипа'], R: ['Пламендро', 'Воднорл', 'Гръмовръх'], S: ['Мъглодрев'], U: ['Звездолет'] },
  'Дуел-Майстори': { C: ['Гоблин-счетоводител', 'Патладжан-магьосник', 'Риба-рицар', 'Прасе-паладин', 'Бухал-банкер'], R: ['Тъмен магьосник', 'Светъл рицар', 'Драконов заклинател'], S: ['Хронолъв'], U: ['Кулахим'] },
};
const RARITY = { C: { n: 'Common', color: '#9aa0b0', v: 0 }, R: { n: 'Rare', color: '#3b82f6', v: 5 }, S: { n: 'Super Rare', color: '#a855f7', v: 20 }, U: { n: 'Ultra Rare', color: '#f59e0b', v: 80 } };
const RORDER = 'CRSU';
const PACK_PRICE = 10, PACK_SIZE = 10;
const Cards = {
  roll(allowU = true) {
    const r = weighted(allowU ? [['C', 87], ['R', 10], ['S', 2.5], ['U', 0.5]] : [['C', 88], ['R', 10], ['S', 2], ['U', 0]]);
    const set = choice(Object.keys(CARD_SETS));
    return { id: Save.data.cardSeq++, set, name: choice(CARD_SETS[set][r]), r, holo: Math.random() < 0.1, grade: 0, fake: false, water: false };
  },
  openPack(cheap) {
    const out = []; for (let i = 0; i < PACK_SIZE; i++) { const c = this.roll(!cheap); if (cheap && Math.random() < 0.5) c.water = true; out.push(c); Save.data.cards.push(c); }
    Save.data.packsOpened++; Save.save(); Cards.checkSets(); return out;
  },
  gradeMult(c) { return c.grade ? 0.6 + c.grade * 0.14 : 1; },
  price(c, mult = 1) {
    if (c.water) return 0;
    const base = RARITY[c.fake ? c.fakeR : c.r].v, setBonus = Save.data.setsDone[c.set] ? 1.25 : 1;
    return Math.max(0, Math.round(base * (c.holo ? 3 : 1) * this.gradeMult(c) * mult * setBonus));
  },
  grade(c) {
    if (Save.data.money < 5 || c.grade || c.water) return false;
    Ledger.spend(5, 'cards'); c.grade = weighted([[1, 2], [2, 3], [3, 4], [4, 6], [5, 8], [6, 10], [7, 12], [8, 10], [9, 7], [10, 3]]); SFX.play(c.grade >= 9 ? 'ur' : 'rare'); Save.save(); return true;
  },
  album() {
    const out = [];
    for (const set in CARD_SETS) {
      const slots = [];
      for (const r of ['C', 'R', 'S', 'U']) for (const name of CARD_SETS[set][r]) slots.push({ name, r, owned: Save.data.cards.some(c => c.set === set && c.name === name && !c.water), holo: Save.data.cards.some(c => c.set === set && c.name === name && c.holo) });
      out.push({ set, slots, done: Save.data.setsDone[set] });
    }
    return out;
  },
  checkSets() {
    for (const set in CARD_SETS) if (!Save.data.setsDone[set]) {
      const ok = ['C', 'R', 'S', 'U'].every(r => CARD_SETS[set][r].every(n => Save.data.cards.some(c => c.set === set && c.name === n && !c.water)));
      if (ok) { Save.data.setsDone[set] = true; Save.data.rep += 3; SFX.play('ur'); UI.toast('Пълен сет „' + set + '“! Големите деца плащат +25% за тези карти. +3 репутация.', 5000); Save.news('Завършен сет: ' + set + '.'); }
    }
  },
  duel(my, npc) {
    const t = npc.tier, r = weighted(t === 0 ? [['C', 70], ['R', 25], ['S', 5], ['U', 0.5]] : t === 1 ? [['C', 40], ['R', 45], ['S', 13], ['U', 2]] : [['C', 20], ['R', 50], ['S', 25], ['U', 5]]);
    const set = choice(Object.keys(CARD_SETS)); const opp = { id: Save.data.cardSeq++, set, name: choice(CARD_SETS[set][r]), r, holo: Math.random() < 0.1, grade: 0, fake: false, water: false };
    let score = RORDER.indexOf(my.r) - RORDER.indexOf(opp.r);
    if (!score) score = (my.holo ? 1 : 0) - (opp.holo ? 1 : 0);
    if (!score) score = my.grade - opp.grade;
    if (!score) score = Math.random() < 0.5 ? 1 : -1;
    const win = score > 0;
    Save.data.cards = Save.data.cards.filter(c => c.id !== my.id);
    if (win) { Save.data.cards.push(opp); Save.data.duelsWon++; Quest.progress('duel1'); } else Save.data.duelsLost = (Save.data.duelsLost || 0) + 1;
    Cards.checkSets(); Save.save();
    return { opp, win };
  },
  fakeIt(c) {
    if (Save.data.money < 3 || c.r !== 'C' || c.fake) return false;
    Ledger.spend(3, 'cards'); c.fake = true; c.fakeR = weighted([['R', 6], ['S', 3], ['U', 1]]); Save.save(); return true;
  },
  sellFake(c, npc) {
    Save.data.cards = Save.data.cards.filter(x => x.id !== c.id);
    const chance = Save.data.rep > 20 ? 0.55 : 0.45;
    if (Math.random() < chance) { const got = this.price(c, npc.mult); Ledger.earn(got, 'cards'); Save.data.scamsWon++; SFX.play('coin'); return { ok: true, got }; }
    Save.data.scamsCaught++; Save.data.rep = Math.max(0, Save.data.rep - 2); Save.data.blacklistUntil = Save.data.playtime + 120; SFX.play('deny'); Save.save();
    return { ok: false };
  },
  lemonTrade() { const n = Save.data.cards.filter(c => c.r === 'C' && !c.fake && !c.water).length; if (n < 100) return false; let k = 0; Save.data.cards = Save.data.cards.filter(c => { if (c.r === 'C' && !c.fake && !c.water && k < 100) { k++; return false; } return true; }); Ledger.earn(3, 'cards'); SFX.play('coin'); Save.save(); return true; },
  commons() { return Save.data.cards.filter(c => c.r === 'C' && !c.fake && !c.water).length; },
  sellReal(c, npc) { const p = this.price(c, npc.mult); Ledger.earn(p, 'cards'); Save.data.cards = Save.data.cards.filter(x => x.id !== c.id); SFX.play('coin'); Save.save(); return p; }
};

// ---------- сайт и реклами ----------
const ADS = [
  { cost: 15, min: 3, power: 4, label: 'Малка кампания — „споделя се в групата на бабите“' },
  { cost: 60, min: 8, power: 8, label: 'Средна кампания — „плакати в училището“' },
  { cost: 250, min: 15, power: 20, label: 'Вирусна — „козата пее в ЛайкБук“' },
  { cost: 100, min: 2, power: 12, label: 'Пост от инфлуенсъра Коза Фръцка (125 хил. последователи)' },
];
// маржа за дропшипинг (продава се директно от доставчика)
const DROPSHIP_COST = { cn_plush: 1.2, cn_ball: 0.8, cn_car: 1.0, cn_robot: 2.4, cn_marker: 0.3, cn_cap: 0.1 };
const Site = {
  level() { return Math.floor(Save.data.site.sales / 5); },
  trafficMult() { const s = Save.data.site; return (1 + this.level() * 0.25) * (1 + (s.quality || 0) * 0.08) * (Save.data.playtime < s.adUntil ? s.adPower : 1) * (1 + Save.data.rep * 0.01); },
  // колко необработени поръчки може да чакат — расте с нивото и автоматизацията (скалиране)
  orderCap() { const o = Save.data.owned; return Math.min(400, 10 + this.level() * 5 + (o.manager ? 80 : 0) + (o.bot ? 40 : 0) + (o.dropship ? 30 : 0)); },
  ivanActive() { return Save.data.owned.manager && Save.data.managerPaidDay === Game.day; },
  canFulfill(o) { return o.status === 'packed' || Economy.total(o.item) > 0 || (Save.data.owned.dropship && DROPSHIP_COST[o.item] !== undefined); },
  newOrder(it, priceMult, ttl, ad) {
    const s = Save.data.site;
    const o = { id: Date.now() + Math.random(), item: it.item, price: Math.max(1, Math.round(it.price * (priceMult || 1) * rand(0.9, 1.1))), t: ttl || (Save.data.owned.manager ? 600 : 300), buyer: choice(KID_NAMES), status: 'new', ad: !!ad };
    s.orders.push(o);
    return o;
  },
  tick(dt) {
    const s = Save.data.site; if (!s.created) return;
    this.automation(dt);
    if (!s.items.length) return;
    // органични поръчки: темпът расте с трафика (реклама/ниво/качество) и може да
    // ражда няколко поръчки наведнъж при голям трафик — вече няма твърд таван от 5
    s._acc = (s._acc || 0) + dt * this.trafficMult() / 70;
    let spawned = 0;
    while (s._acc >= 1) {
      s._acc -= 1;
      if (s.orders.length >= this.orderCap()) { s._acc = 0; break; }
      const pool = []; for (const it of s.items) pool.push([it, Save.data.hits[it.item] ? 2.4 : 1]);
      const o = this.newOrder(weighted(pool));
      s.visits += randi(2, 9); spawned++;
      if (spawned === 1 && Game.time - (s._notifyT || -99) > 25) {
        s._notifyT = Game.time; SFX.play('coin');
        TG.notify('МоятСайт', 'Нова поръчка от ' + o.buyer + ': ' + Economy.itemName(o.item) + ' (' + o.price + ' лв)' + (this.ivanActive() ? ' — Иван я обработва.' : ''));
        if (!this.ivanActive()) UI.toast('Нова поръчка от сайта: ' + Economy.itemName(o.item) + '! Отвори компютъра, за да я изпратиш.', 3500);
      }
    }
    for (let i = s.orders.length - 1; i >= 0; i--) {
      const o = s.orders[i]; o.t -= dt;
      if (o.t <= 0) {
        if (o.status === 'packed') Economy.store(o.item, 1);
        s.orders.splice(i, 1);
        if (Game.time - (s._expireT || -99) > 20) { s._expireT = Game.time; UI.toast('Поръчката за ' + Economy.itemName(o.item) + ' изтече. Клиентът купи от другаде. ' + (this.ivanActive() ? '(Иван няма стока за нея — провери наличността!)' : 'Наеми Иван, за да не се случва.'), 3500); }
      }
    }
  },
  // автоматизация: ботът опакова, Иван опакова + изпраща докрай и парите влизат в баланса
  automation(dt) {
    const s = Save.data.site, o = Save.data.owned;
    if (!s.orders.length) return;
    if (o.bot && !this.ivanActive()) {
      s.botT = (s.botT || 0) + dt;
      if (s.botT >= 6) {
        s.botT = 0;
        let n = 1 + Math.floor(s.orders.length / 15), packed = 0;
        for (const ord of s.orders) { if (packed >= n) break; if (ord.status === 'new' && Economy.total(ord.item) > 0 && this.pack(ord, true)) packed++; }
        if (packed && Game.time - (s._botToastT || -99) > 30) { s._botToastT = Game.time; UI.toast('🤖 Ботът опакова ' + packed + ' поръчки. Изпрати ги от „МоятСайт“ (или наеми Иван за пълно авто).', 2600); }
      }
    }
    if (this.ivanActive()) {
      s.ivanT = (s.ivanT || 0) + dt;
      if (s.ivanT < 2.2) return;
      s.ivanT = 0;
      // при голяма опашка Иван работи на партиди — поръчките се „мултиплицират“ без да изтичат
      let batch = clamp(1 + Math.floor(s.orders.length / 8), 1, 8), done = 0, sum = 0;
      while (done < batch) {
        const ord = s.orders.find(x => this.canFulfill(x));
        if (!ord) break;
        const net = this.fulfill(ord, true);
        if (net === false) break;
        done++; sum += net;
      }
      if (done) {
        if (!s.ivan) s.ivan = { n: 0, sum: 0 };
        s.ivan.n += done; s.ivan.sum += sum;
        if (Game.time - (s._ivanToastT || -99) > 30) { s._ivanToastT = Game.time; UI.toast('🧑‍💼 Иван изпрати ' + done + ' поръчки: +' + sum + ' лв в баланса. (Днес общо: ' + s.ivan.n + ' · +' + s.ivan.sum + ' лв)', 3200); }
        UI.hud(); Save.save();
      } else if (s.orders.length && Game.time - (s._stockWarnT || -99) > 120) {
        s._stockWarnT = Game.time;
        const missing = [...new Set(s.orders.map(x => Economy.itemName(x.item)))].slice(0, 3).join(', ');
        TG.notify('Помощникът Иван', 'Има ' + s.orders.length + ' чакащи поръчки, но няма стока за: ' + missing + '. Внеси или изработи — иначе ще изтекат!');
      }
    }
  },
  // изпълнява поръчка докрай: опаковане (раница ИЛИ склад) / дропшипинг → куриер → пари в баланса
  fulfill(o, quiet) {
    if (o.status === 'new') {
      if (Economy.total(o.item) > 0) { if (!this.pack(o, quiet)) return false; }
      else if (Save.data.owned.dropship && DROPSHIP_COST[o.item] !== undefined) return this.dropShip(o, quiet);
      else return false;
    }
    return this.ship(o, 'econt', quiet);
  },
  pack(o, quiet) {
    if (o.status !== 'new' || Economy.total(o.item) < 1) return false;
    Economy.take(o.item, 1); // взима от раницата, рафта у дома или склада
    o.status = 'packed';
    if (!quiet) Save.save();
    return true;
  },
  recordSale(o, net) {
    const s = Save.data.site;
    s.sales++; s.totalEarned = (s.totalEarned || 0) + net;
    if (!Array.isArray(s.recent)) s.recent = [];
    s.recent.unshift({ buyer: o.buyer, item: o.item, net, day: Game.day, ad: !!o.ad });
    s.recent = s.recent.slice(0, 8);
    Save.data.rep += 1; Quest.progress('ship1');
  },
  ship(o, courier, quiet) {
    const s = Save.data.site, C = COURIERS[courier]; if (o.status !== 'packed') return false;
    s.orders = s.orders.filter(x => x.id !== o.id);
    if (Math.random() < C.loss) { SFX.play('deny'); UI.toast('„Спиди“ загуби пратката към ' + o.buyer + '. Парите са си отишли. Еконт беше по-сигурен.'); Save.save(); return false; }
    const net = Math.max(1, o.price - C.fee);
    Ledger.earn(net, 'site'); this.recordSale(o, net);
    if (!quiet) { SFX.play('coin'); Save.save(); }
    return net;
  },
  dropShip(o, quiet) {
    const s = Save.data.site; const cost = DROPSHIP_COST[o.item] !== undefined ? DROPSHIP_COST[o.item] : Math.round(o.price * 0.4);
    s.orders = s.orders.filter(x => x.id !== o.id);
    const net = Math.max(1, Math.round(o.price - cost - 2));
    Ledger.earn(net, 'site'); this.recordSale(o, net);
    if (!quiet) { SFX.play('coin'); Save.save(); }
    return net;
  },
  create(name, domain, style) { const s = Save.data.site; s.created = true; s.name = name; s.domain = domain; s.style = style; s.nextOrder = 20; Save.news('Сайтът ' + name + ' е онлайн!'); Save.save(); },
  buyAd(a) {
    const s = Save.data.site; if (Save.data.money < a.cost) return false;
    Ledger.spend(a.cost, 'ads'); s.adUntil = Save.data.playtime + a.min * 60; s.adPower = a.power; SFX.play('coin');
    UI.toast(choice(['Рекламата е пусната. Харесана от 3 души и една коза.', 'Рекламата тръгна. Коментар: „Изглежда подозрително добре.“', 'Рекламата е live. ЛайкБук благодари за парите.', 'Кампанията започна. Бабите споделят масово.']), 3500);
    Save.save(); return true;
  }
};

// ---------- магазин ----------
const SHOP_GOODS = [
  { id: 'bike', name: 'Колело', price: 120, desc: 'По-бързо навън. Учителките те забелязват по-лесно.' },
  { id: 'cart', name: 'Количка', price: 80, desc: 'Носиш 6 играчки повече.' },
  { id: 'phone', name: 'Телефон „ТошоPhone 4“', price: 150, desc: 'Телеграм, Месинджър, ОЛХ и борса в джоба ти.' },
  { id: 'computer', name: 'Компютър „Костенурка 95“', price: 350, desc: 'Вкъщи. Правиш си сайт и продаваш онлайн.' },
  { id: 'car', name: 'Кола „Врубон“', price: 900, desc: 'Бърза, червена, два места. Не побира кози.' },
  { id: 'van', name: 'Бус „Тошо Експрес“', price: 1400, desc: 'Само стока, капацитет 99 бр. Вносът без склад се взима с него от митницата. Животни НЕ вози.' },
  { id: 'chainsaw', name: 'Резачка (моторен трион)', price: 450, desc: 'Реже дърва в гората (на юг по булеварда). Трупа = 18 лв при дърваря.' },
  { id: 'horseCart', name: 'Кон с каруца', price: 850, desc: 'Чака те на поляната в гората. Носи 30 трупи, кара се с газ/спирачка/волан.' },
  { id: 'warehouse', name: 'Склад (сградата до магазина)', price: 800, desc: 'Пази играчки и стока. Учителките не влизат там.' },
  { id: 'bot', name: 'Бот „Пакетиране 3000“', price: 800, desc: 'Компютърна услуга: опакова поръчките от сайта вместо теб.' },
  { id: 'manager', name: 'Помощникът Иван (наем)', price: 1500, desc: 'Наем: 40 лв/ден. Събира сам продукцията от животните (рафт/склад), храни ги и изпраща поръчки автоматично.' },
  { id: 'dropship', name: 'Дропшипинг договор', price: 400, desc: 'Доставчика праща директно на клиента — китайските стоки се изпращат сами.' },
];

// ---------- търг ----------
const AUCTION_POOL = [
  { id: 'press', start: 90 }, { id: 'toolcart', start: 60 }, { id: 'goldbar', start: 45 },
  { id: 'cardU', start: 60, name: 'Ultra Rare карта (случайна)', card: 'U' }, { id: 'cardS', start: 18, name: 'Super Rare карта', card: 'S' },
];
const BIDDER_NAMES = ['Бай Тошо', 'Дядо Панда', 'Г-жа Лили', 'Борис Бръмбар', 'Маестро Кольо', 'Баба Тота'];
const Auction = {
  session: null, cooldown: 0, tick: 0,
  start() {
    if (this.session) return;
    const pool = shuffle(AUCTION_POOL.slice()).slice(0, 3);
    this.session = pool.map(p => ({ id: p.id, name: p.name || ITEMS[p.id].n, card: p.card || null, bid: p.start, leader: null, bidders: [0, 1, 2].map(() => ({ name: choice(BIDDER_NAMES), budget: Math.round(p.start * rand(1.1, 2.4)) })), timer: 30, done: false, playerLead: false }));
    this.tick = 0;
  },
  playerBid(lot) { const next = Math.ceil(lot.bid * 1.1); if (Save.data.money < next) return false; lot.bid = next; lot.leader = 'ТИ'; lot.playerLead = true; lot.timer = Math.min(lot.timer + 6, 30); SFX.play('bid'); return true; },
  update(dt) {
    if (!this.session) { this.cooldown -= dt; return; }
    this.tick += dt; let allDone = true;
    for (const lot of this.session) {
      if (lot.done) continue; allDone = false; lot.timer -= dt;
      if (this.tick > 2) { const b = choice(lot.bidders), next = Math.ceil(lot.bid * rand(1.05, 1.15)); if (b.budget >= next && Math.random() < 0.55) { lot.bid = next; lot.leader = b.name; lot.playerLead = false; lot.timer = Math.min(lot.timer + 5, 30); if (UI.isOpen('auction')) SFX.play('bid'); } }
      if (lot.timer <= 0) {
        lot.done = true;
        if (lot.playerLead && Save.data.money >= lot.bid) {
          Ledger.spend(lot.bid, 'farm');
          if (lot.card) { const c = Cards.roll(lot.card === 'U'); c.r = lot.card; c.name = choice(CARD_SETS[c.set][lot.card]); Save.data.cards.push(c); Cards.checkSets(); } else if (lot.id === 'press' || lot.id === 'toolcart') Save.data.owned[lot.id] = true; else Economy.add(lot.id, 1);
          SFX.play('hammer'); UI.toast('Спечели търга: ' + lot.name + ' за ' + lot.bid + ' лв!');
        } else if (lot.playerLead) { SFX.play('deny'); UI.toast('Нямаше достатъчно пари за ' + lot.name + '. Лотът отиде на ' + lot.leader + '.'); }
        else UI.toast('„Продадено на ' + lot.leader + ' за ' + lot.bid + ' лв!“ — ' + lot.name);
        Save.save();
      }
    }
    if (this.tick > 2) this.tick = 0;
    if (allDone) { this.session = null; this.cooldown = 90; UI.toast('Търгът приключи. Следващият след 1–2 минути.'); }
  }
};
