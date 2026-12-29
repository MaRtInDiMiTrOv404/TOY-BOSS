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
  chickenbox: { n: 'Кокошка в кашон', k: 'special', v: 0 }, goldbar: { n: 'Златна барета', k: 'special', v: 110 },
  press: { n: 'Преса за играчки', k: 'machine' }, toolcart: { n: 'Тележка с инструменти', k: 'machine' },
  // от Китай
  cn_plush: { n: 'Плюшено мече (Китай)', k: 'toy', v: 6 }, cn_ball: { n: 'Топка (Китай)', k: 'toy', v: 2 }, cn_car: { n: 'Количка (Китай)', k: 'toy', v: 3 }, cn_robot: { n: 'Робот (Китай)', k: 'toy', v: 9 }, cn_marker: { n: 'Бял маркер (Китай)', k: 'res' }, cn_cap: { n: 'Шишен капак (Китай)', k: 'res' },
  // от мандрата
  cheese: { n: 'Сирене „Зорница“', k: 'farm', v: 60 }, cheese2: { n: 'Кашкавал „Тошо“', k: 'farm', v: 150 }, scarf: { n: 'Алпаков шал', k: 'farm', v: 180 }, sweater: { n: 'Плетен пуловер', k: 'farm', v: 110 }, truffleoil: { n: 'Трюфелово масло', k: 'farm', v: 220 }, eggbox: { n: 'Яйца в кутия (6 бр.)', k: 'farm', v: 45 },
  // „специална стока“ — фикционална, от дилъра в Лозата. Полицията я обръща внимание!
  leaf_bag: { n: '„Билкова смес“ (уж за чай)', k: 'shady', v: 0 }, cyber_candy: { n: 'Кибер бонбони „Турбо“', k: 'shady', v: 0 }, mystery_powder: { n: 'Бяла пудра за поници', k: 'shady', v: 0 }, goat_tonic: { n: 'Козьи капки „МегаМу“', k: 'shady', v: 0 },
};
const GROUPS = { res: 'Ресурси', toy: 'Откраднати играчки', craft: 'Изработени играчки', farm: 'Фермерски продукти', special: 'Специални', machine: 'Машини', shady: '„Специална стока“ (рискова)' };

// ---------- финансов дневник (бизнес симулатор) ----------
const Ledger = {
  TAGS: { site: 'Сайт (поръчки)', deals: 'Продажби на деца', street: 'Улица', olx: 'ОЛХ', bourse: 'Борса', cards: 'Карти', ads: 'Реклами', shop: 'Магазин', imports: 'Внос', salary: 'Заплата (Иван)', villa: 'Имение', bank: 'Банка', fine: 'Глоби/гаранции', cheat: 'Чийт', farm: 'Ферма/пазар', freelance: 'Freelance', misc: 'Друго' },
  add(n, tag) {
    const d = Save.data;
    if (!d.ledger) d.ledger = { day: Game.day, today: { earn: {}, spend: {} }, hist: [] };
    const L = d.ledger;
    if (L.day !== Game.day) {
      const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
      L.hist.push({ day: L.day, earn: sum(L.today.earn), spend: sum(L.today.spend) });
      L.hist = L.hist.slice(-7);
      L.day = Game.day; L.today = { earn: {}, spend: {} };
    }
    const box = n >= 0 ? L.today.earn : L.today.spend;
    box[tag] = (box[tag] || 0) + Math.abs(Math.round(n));
  },
  earn(n, tag) { if (!n) return 0; Save.data.money += Math.round(n); Ledger.add(n, tag || 'misc'); return Math.round(n); },
  spend(n, tag) { if (!n) return 0; Save.data.money -= Math.round(n); Ledger.add(-n, tag || 'misc'); return Math.round(n); },
  todaySum(kind) { const t = Save.data.ledger.today[kind]; let s = 0; for (const k in t) s += t[k]; return s; },
  invValue() { let v = 0; for (const id in Save.data.inv) if (ITEMS[id]) v += (ITEMS[id].v || 0) * Save.data.inv[id]; for (const id in Save.data.wh) if (ITEMS[id]) v += (ITEMS[id].v || 0) * Save.data.wh[id]; return Math.round(v); },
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
  // склад: пази всичко, не се отнема при хващане
  store(id, n) { if (Save.data.owned.warehouse) Save.data.wh[id] = (Save.data.wh[id] || 0) + n; else this.add(id, n); },
  total(id) { return this.count(id) + (Save.data.wh[id] || 0); },
  take(id, n) { let left = n; const inv = Math.min(left, this.count(id)); if (inv) { this.add(id, -inv); left -= inv; } if (left) Save.data.wh[id] = Math.max(0, (Save.data.wh[id] || 0) - left); },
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
      if (found === 'coin') { d.money += randi(2, 8); UI.toast(p.name + ' изкопа няколко стотинки! Щастливият ден на любимеца.', 3000); }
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
    if (Game.driving) {
      Save.data.vehicles[Game.driving] = { map: Game.mapId, x: p.x, y: p.y };
      const t = Game.driving; Game.driving = null;
      const nx = p.x + 36; if (!isSolid(Game.map, nx, p.y)) p.x = nx;
      SFX.play('horn'); UI.toast(t === 'car' ? 'Колата е паркирана. На две места, естествено.' : 'Бусът е паркиран. Козите вътре applaudират… ако има кози.');
    } else {
      Game.driving = v; SFX.play('engine');
      UI.toast(v === 'car' ? 'В колата си! Бъди внимателен — бабите пресичат навсякъде.' : 'В буса си! Влизат до 4 животни. Кокоши — и в раницата.');
    }
    UI.hud();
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
  animalsInPasture() { return Save.data.farm.animals.filter(a => !a.inVan); },
  liveAnimals() { return Game.mapId === 'town' ? Game.animals : this.animalsInPasture(); },
  buyAnimal(type) {
    const T = this.ANIMALS[type], f = Save.data.farm;
    if (Save.data.money < T.price) { SFX.play('deny'); UI.toast('Нямаш толкова пари. ' + T.n.toLowerCase() + 'то не е безплатно.'); return; }
    // Бусът може да е паркиран наблизо — тогава животното се товари директно в него
    const parkedVan = !Game.driving && Save.data.owned.van && Save.data.vehicles.van && Save.data.vehicles.van.map === Game.mapId && dist(Game.player.x, Game.player.y, Save.data.vehicles.van.x, Save.data.vehicles.van.y) < 8 * TILE;
    const inVan = Game.driving === 'van' || parkedVan;
    if (!Save.data.owned.barn && !(T.carry && !inVan)) { SFX.play('deny'); UI.toast('Къде ще го държиш? Първо купи кошара от Агро-щанда (в този град).'); return; }
    if (Game.driving === 'car') { SFX.play('deny'); UI.toast('В колата не се карат животни. Бус — да. Кола — не. Така е.'); return; }
    if (inVan && f.van.length >= 4) { SFX.play('deny'); UI.toast('Бусът е пълен (4 животни). Козите не се натрупват.'); return; }
    if (!inVan && !T.carry) { SFX.play('deny'); UI.toast(T.n + ' не се носи в раница. Донеси буса тук (паркирай до пазара) или карай него.'); return; }
    Ledger.spend(T.price, 'farm'); SFX.play('coin');
    const a = this.makeAnimal(type);
    if (inVan) { a.inVan = true; f.animals.push(a); f.van.push(a); UI.toast(a.name + ' е в буса. ' + choice(['Кара се добре, но гледа през прозореца.', 'Блее от удоволствие.', 'Веднага започна да изяжда въздушния свежест.', 'Записа се за седалището — занесе се.']) + ' Свали я при кошарата (E на вратата ѝ).', 4200); }
    else { this.add('chickenbox', 1); UI.toast('Кокошката ' + a.name + ' е в кашон в раницата ти. Кудкудяку.'); }
    Save.news('Купено животно: ' + T.n + ' ' + a.name + '.'); Save.save(); UI.hud(); return a;
  },
  loadAnimal(a) {
    const f = Save.data.farm; if (f.van.length >= 4) return;
    const s = f.animals.find(x => x.id === a.id); if (s) s.inVan = true;
    f.van.push(s); Game.animals = Game.animals.filter(x => x !== a); SFX.play('engine');
    UI.toast(a.name + ' е качен в буса. ' + choice(['Му харесва.', 'Блее неодобрително.', 'Изяде един чифт ръкавици.']));
  },
  makeAnimal(type) { return { id: Date.now() + Math.random(), type, name: choice(ANIMAL_NAMES), hunger: 100, happy: 60, prodT: 0, ready: false, inVan: false }; },
  // бусът е при фермата? (караш го или е паркиран наблизо до кошарата)
  vanAtFarm() {
    // котва: портата на пасището (163,38) — бусът обикновено спира на пътя под нея
    const gx = 163 * TILE, gy = 38 * TILE;
    if (Game.driving === 'van') return Game.mapId === 'town' && dist(Game.player.x, Game.player.y, gx, gy) < 13 * TILE;
    const v = Save.data.vehicles.van;
    return !!(Save.data.owned.van && v && v.map === 'town' && dist(v.x, v.y, gx, gy) < 13 * TILE);
  },
  // сваля всички животни от буса в пасището — ясно действие при кошарата
  unloadVan() {
    const f = Save.data.farm;
    if (!f.van.length) { UI.toast('В буса няма животни за сваляне.'); return 0; }
    if (!Save.data.owned.barn) { SFX.play('deny'); UI.toast('Първо купи кошара от Агро-щанда (другия град) — иначе животните ще избягат.'); return 0; }
    if (!this.vanAtFarm()) { SFX.play('deny'); UI.toast('Докарай буса до кошарата, за да свалиш животните.'); return 0; }
    const P = MAPS.town.pasture, names = [];
    for (const a of f.van) {
      a.inVan = false;
      a.x = rand(P[0] + 2, P[2] - 2) * TILE; a.y = rand(P[1] + 2, P[3] - 2) * TILE;
      if (!f.animals.some(x => x.id === a.id)) f.animals.push(a);
      if (Game.mapId === 'town' && !Game.animals.some(e => e.id === a.id)) { const e = new Animal(a); e.src = a; Game.animals.push(e); }
      names.push(a.name);
    }
    const n = f.van.length; f.van = [];
    SFX.play('moo');
    UI.toast('⬇ Свалени от буса в кошарата: ' + names.join(', ') + ' (' + n + '). ' + (n > 1 ? 'Запознаха се. Вече заговарват against you.' : 'Оглежда се доволно.'), 4200);
    Save.news('Свалени от буса: ' + names.join(', ') + '.');
    Save.save(); UI.hud();
    return n;
  },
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
    const f = Save.data.farm;
    // най-ясното действие първо: има животни в буса и бусът е тук → сваляне
    if (f.van.length && this.vanAtFarm()) { this.unloadVan(); UI.farm(); return; }
    const boxes = this.count('chickenbox');
    if (boxes && Save.data.owned.barn) { const P = MAPS.town.pasture; for (let i = 0; i < boxes; i++) { const a = { id: Date.now() + i, type: 'chicken', name: choice(ANIMAL_NAMES), hunger: 100, happy: 60, prodT: 0, ready: false, inVan: false, x: rand(P[0] + 2, P[2] - 2) * TILE, y: rand(P[1] + 2, P[3] - 2) * TILE }; Save.data.farm.animals.push(a); const e = new Animal(a); e.src = a; Game.animals.push(e); } this.add('chickenbox', -boxes); SFX.play('moo'); UI.toast(boxes + ' кокошки излетяха от кашоните. Свободата е прекрасна.'); }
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
    const T = this.ANIMALS[a.type]; a.ready = false; this.add(T.prod, 1); Save.data.farm.collected++; Quest.progress('farm2');
    if (!auto) SFX.play('coin');
    UI.toast((auto ? 'Машината за доене събра: ' : 'Взе: ') + ITEMS[T.prod].n + ' от ' + a.name + '. ' + choice(['Ммм.', 'Пресни!', 'Пахне на ферма.']), auto ? 1800 : 2500);
    UI.hud(); Save.save();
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
    for (const a of Save.data.farm.animals) a.hunger = Math.max(0, a.hunger - 15);
    if (Game.mapId === 'villa') { Save.data.rep += 1; UI.toast('Спи в твое ИМЕНИЕ. Матракът е шведски, сънят е милиардерски. +1 репутация.', 4000); }
    else UI.toast('Спи… Сънува, че си гигантска котка, която продава карти. Събуждаш се. +1 ден.', 4000);
    Save.news('Нов ден. Козите са (надяваме се) все още тук.');
  },
  migrate() {
    if (!Save._legacyCards) return;
    for (const r of ['C', 'R', 'S', 'U']) for (let i = 0; i < (Save._legacyCards[r] || 0); i++) { const set = choice(Object.keys(CARD_SETS)); Save.data.cards.push({ id: Save.data.cardSeq++, set, name: choice(CARD_SETS[set][r]), r, holo: Math.random() < 0.1, grade: 0, fake: false, water: false }); }
    Save._legacyCards = null;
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
    Economy.take(o.item, 1); // взима от раницата или от склада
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
  { id: 'van', name: 'Бус „Тошо Експрес“', price: 1400, desc: '4 животни + багаж. Бавен, но горд.' },
  { id: 'warehouse', name: 'Склад (сградата до магазина)', price: 800, desc: 'Пази играчки и стока. Учителките не влизат там.' },
  { id: 'bot', name: 'Бот „Пакетиране 3000“', price: 800, desc: 'Компютърна услуга: опакова поръчките от сайта вместо теб.' },
  { id: 'manager', name: 'Помощникът Иван (наем)', price: 1500, desc: 'Наем: 40 лв/ден. Храни и дои животните, изпраща поръчки автоматично.' },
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
