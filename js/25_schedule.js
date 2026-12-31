'use strict';
/* =====================================================================
   25_schedule.js — v7.0 „Босът по график“ (структура като Schedule I,
   но изцяло TOY-BOSS: колекционерски фигурки, собствени имена/текстове)
   Ден/нощ + сън в имота · производство на 3 станции с качество и
   варианти · клиенти по телефона с контраоферти и доставка лице в лице ·
   дистрибутори · имоти и работници · heat/полиция · банка/фирма/данъци ·
   рангове. Честен принцип от v6.1: без материали и пари НЕ се произвежда.
   Специалните стоки остават фиктивни/пародийни (без реални детайли).
   ===================================================================== */

// ---------- каталог: фигурки, варианти, качество ----------
const SCHED_PRODUCTS = {
  fig_duck:  { n: 'Фигурка „Паток Капитан“', icon: '🦆', base: 13, rank: 0, recipe: { raw_plastic: 2, raw_paint: 1, raw_packaging: 1 }, demand: 1.2 },
  fig_bear:  { n: 'Фигурка „Мечо Бос“', icon: '🧸', base: 17, rank: 0, recipe: { raw_fabric: 2, raw_plastic: 1, raw_paint: 1, raw_packaging: 1 }, demand: 1.1 },
  fig_cat:   { n: 'Фигурка „Котка Мениджър“', icon: '🐱', base: 16, rank: 0, recipe: { raw_fabric: 2, raw_paint: 1, raw_packaging: 1 }, demand: 1.0 },
  fig_car:   { n: 'Фигурка „Количка Ретро“', icon: '🚗', base: 19, rank: 1, recipe: { raw_plastic: 3, raw_paint: 1, raw_packaging: 1 }, demand: 0.9 },
  fig_dino:  { n: 'Фигурка „Дино Крал“', icon: '🦖', base: 22, rank: 1, recipe: { raw_plastic: 3, raw_paint: 2, raw_packaging: 1 }, demand: 0.85 },
  fig_robot: { n: 'Фигурка „Робо-Тошо“', icon: '🤖', base: 29, rank: 2, recipe: { raw_plastic: 2, raw_electronics: 1, raw_paint: 1, raw_packaging: 1 }, demand: 0.7 },
};
const SCHED_VARIANTS = {
  standard: { n: 'Стандарт', mult: 1, extra: {}, rank: 0, demand: 1 },
  neon:     { n: 'Неон цвят', mult: 1.25, extra: { raw_paint: 1 }, rank: 0, demand: 0.85 },
  glitter:  { n: 'Брокат', mult: 1.42, extra: { raw_paint: 1, raw_packaging: 1 }, rank: 1, demand: 0.65 },
  limited:  { n: 'Лимитирана серия', mult: 1.85, extra: { raw_electronics: 1, raw_paint: 1 }, rank: 2, demand: 0.4 },
};
const SCHED_QUALITY = {
  ordinary: { n: 'обикновено', mult: 0.85, min: 0 },
  good:     { n: 'добро', mult: 1.1, min: 0.45 },
  premium:  { n: 'премиум', mult: 1.45, min: 0.8 },
};
const SCHED_STATIONS = ['🔧 Сглобяване', '🎨 Боядисване', '📦 Опаковане'];
// части на дребно (споделени с цеха: Save.data.factory.raw)
const SCHED_PARTS = { raw_plastic: 1.2, raw_fabric: 1.8, raw_electronics: 4.2, raw_packaging: 0.5, raw_paint: 0.9 };
const SCHED_PROPERTIES = [
  { n: 'Стая под наем', icon: '🛏', rent: 12, buy: 0, upgrade: 0, stations: 1, workers: 0, distributors: 1, cap: 40, rep: 0 },
  { n: 'Апартамент', icon: '🏠', rent: 35, buy: 4000, upgrade: 600, stations: 2, workers: 1, distributors: 2, cap: 120, rep: 10 },
  { n: 'Цех', icon: '🏭', rent: 90, buy: 12000, upgrade: 2500, stations: 3, workers: 3, distributors: 4, cap: 300, rep: 40 },
  { n: 'Склад / фабрика', icon: '🏢', rent: 180, buy: 30000, upgrade: 9000, stations: 5, workers: 6, distributors: 8, cap: 800, rep: 120 },
];
const SCHED_RANKS = [
  [0, 'Уличен продавач'], [10, 'Продавач от квартала'], [30, 'Майстор на фигурки'],
  [70, 'Търговец'], [140, 'Дистрибуторски бос'], [250, 'БОС на играчките'],
];
// места за срещи по квартали (отключват се с репутация/ранг)
const SCHED_SPOTS = [
  { x: 75, y: 45, place: 'пред магазина', quartal: 'Център', rep: 0 },
  { x: 16, y: 66, place: 'в парка, до фонтана', quartal: 'Парк „Свобода“', rep: 0 },
  { x: 88, y: 44, place: 'пред училището', quartal: 'Център', rep: 0 },
  { x: 38, y: 60, place: 'в парка, на пистата', quartal: 'Парк „Свобода“', rep: 10 },
  { x: 65, y: 59, place: 'до киоска', quartal: 'Стария квартал', rep: 25 },
  { x: 124, y: 44, place: 'на булеварда', quartal: 'Булевард „Бусът“', rep: 50 },
  { x: 132, y: 20, place: 'пред индустриалния двор', quartal: 'Индустриален', rep: 90 },
  { x: 112, y: 58, place: 'зад ханчето в Лозата', quartal: 'Квартал „Лозата“', rep: 140 },
  { x: 160, y: 44, place: 'при фермата', quartal: 'Фермерски край', rep: 200 },
];
const SCHED_CLIENTS = ['Колекционерът Пешо', 'Леля Снежа', 'Бай Гого', 'Мими от блока', 'Чичо Владо', 'Даря с рафта', 'Станчо Витрината', 'Баба Роза', 'Крум Сбирката', 'Нина Фигурката', 'Дядо Кольо', 'Вера от пазара'];
const SCHED_DIST_NAMES = ['Митко Бързия', 'Силвия', 'Гошо Пътеката', 'Радо', 'Ема', 'Тони', 'Плами', 'Жоро Тихия'];

const Sched = {
  _tab: 'home', _miniTimer: null, _lastDaySeen: 0, _workerT: 0,
  defaults() {
    return {
      property: 0, ownedProps: {}, workers: 0, distributors: [], orders: [], clients: {},
      rep: 0, stock: {}, wip: [], seq: 1, arrears: 0,
      bank: { balance: 0, firm: 0, taxPaid: 0, receipts: 0 },
      stats: { produced: 0, delivered: 0, counterOk: 0, counterNo: 0, distSold: 0, distEarned: 0, fines: 0, confiscated: 0, rentPaid: 0, wagesPaid: 0, referrals: 0 },
      lastDaily: 0, nextOrderAt: 0, guideSeen: false, lastSummary: '', sleptDay: 0,
    };
  },
  S() { return this.ensure(); },
  ensure() {
    const d = Save.data;
    if (!d.sched || typeof d.sched !== 'object' || Array.isArray(d.sched)) d.sched = this.defaults();
    const s = d.sched, def = this.defaults();
    for (const k in def) if (s[k] === undefined) s[k] = def[k];
    s.property = clamp(Math.round(s.property || 0), 0, SCHED_PROPERTIES.length - 1);
    if (!s.ownedProps || typeof s.ownedProps !== 'object') s.ownedProps = {};
    s.workers = clamp(Math.round(s.workers || 0), 0, 6);
    if (!Array.isArray(s.distributors)) s.distributors = [];
    if (!Array.isArray(s.orders)) s.orders = [];
    if (!s.clients || typeof s.clients !== 'object') s.clients = {};
    if (!s.stock || typeof s.stock !== 'object' || Array.isArray(s.stock)) s.stock = {};
    if (!Array.isArray(s.wip)) s.wip = [];
    if (!s.bank || typeof s.bank !== 'object') s.bank = def.bank;
    if (!s.stats || typeof s.stats !== 'object') s.stats = def.stats;
    for (const k in def.stats) s.stats[k] = Math.max(0, +s.stats[k] || 0);
    s.rep = Math.max(0, Math.round(+s.rep || 0));
    s.arrears = Math.max(0, Math.round(+s.arrears || 0));
    s.seq = Math.max(1, Math.round(+s.seq || 1));
    // стар сейф със собствен/нает цех: имотът започва поне от „Цех“, без да се плаща пак
    if (d.factory && (d.factory.owned || d.factory.rented) && s.property < 2 && !s._propInit) { s.property = 2; if (d.factory.owned) s.ownedProps[2] = true; }
    s._propInit = true;
    return s;
  },
  prop() { return SCHED_PROPERTIES[this.S().property]; },
  rentPerDay() { const s = this.S(), p = this.prop(); return s.ownedProps[s.property] ? Math.round(p.rent * 0.2) : p.rent; },
  rankIdx(rep) { const r = rep === undefined ? this.S().rep : rep; let i = 0; SCHED_RANKS.forEach((x, j) => { if (r >= x[0]) i = j; }); return i; },
  rankName() { return SCHED_RANKS[this.rankIdx()][1]; },
  nextRank() { const i = this.rankIdx(); return i < SCHED_RANKS.length - 1 ? { rep: SCHED_RANKS[i + 1][0], name: SCHED_RANKS[i + 1][1] } : null; },
  heat() { return Math.round(Save.data.police.heat || 0); },
  stockKey(prod, variant, quality) { return prod + '|' + variant + '|' + quality; },
  parseKey(key) { const p = String(key).split('|'); return { prod: p[0], variant: p[1] || 'standard', quality: p[2] || 'good' }; },
  stockCount() { let n = 0; for (const k in this.S().stock) n += this.S().stock[k] || 0; return n; },
  stockName(key) {
    const { prod, variant, quality } = this.parseKey(key);
    if (!SCHED_PRODUCTS[prod]) return Economy.itemName(prod);
    return SCHED_PRODUCTS[prod].n + ' · ' + SCHED_VARIANTS[variant].n + ' · ' + SCHED_QUALITY[quality].n;
  },
  unitPrice(prod, variant, quality) {
    const P = SCHED_PRODUCTS[prod]; if (!P) return 0;
    const firmMult = this.S().bank.firm >= 2 ? 1.15 : this.S().bank.firm >= 1 ? 1.1 : 1;
    return Math.max(1, Math.round(P.base * SCHED_VARIANTS[variant].mult * SCHED_QUALITY[quality].mult * firmMult));
  },
  recipeFor(prod, variant) {
    const P = SCHED_PRODUCTS[prod], V = SCHED_VARIANTS[variant]; if (!P || !V) return null;
    const rec = Object.assign({}, P.recipe);
    for (const k in V.extra) rec[k] = (rec[k] || 0) + V.extra[k];
    return rec;
  },
  prodCost(prod, variant) { // производствен разход/бр (ток, консумативи, труд)
    const rec = this.recipeFor(prod, variant); if (!rec) return 0;
    let c = 0; for (const k in rec) c += rec[k] * (SCHED_PARTS[k] || 1);
    return Math.max(1, Math.ceil(c * 0.3));
  },
  partsCost(prod, variant) { const rec = this.recipeFor(prod, variant); let c = 0; for (const k in rec) c += rec[k] * SCHED_PARTS[k]; return c; },

  // ---------- материали ----------
  buyParts(rawId, qty) {
    qty = Math.max(1, Math.round(qty || 5));
    if (!SCHED_PARTS[rawId]) return { ok: false, why: 'непознат материал' };
    const price = Math.max(1, Math.round(SCHED_PARTS[rawId] * qty));
    if (Save.data.money < price) { SFX.play('deny'); UI.toast('Нямаш ' + price + ' € за ' + qty + ' × ' + Economy.itemName(rawId) + ' — липсва: пари ' + Save.data.money + '/' + price + ' €'); return { ok: false, why: 'пари', price }; }
    Ledger.spend(price, 'raw');
    Save.data.factory.raw[rawId] = (Save.data.factory.raw[rawId] || 0) + qty;
    SFX.play('coin'); Save.save(); UI.hud();
    return { ok: true, price, qty };
  },

  // ---------- производство: 3 станции, качество от тайминг ----------
  startCheck(prod, variant, qty) {
    qty = Math.max(1, Math.round(qty || 1));
    const s = this.S(), P = SCHED_PRODUCTS[prod], V = SCHED_VARIANTS[variant];
    if (!P || !V) return { ok: false, missing: ['непознат продукт/вариант'], cost: 0 };
    const missing = [];
    if (this.rankIdx() < P.rank) missing.push('ранг „' + SCHED_RANKS[P.rank][1] + '“ за ' + P.n);
    if (this.rankIdx() < V.rank) missing.push('ранг „' + SCHED_RANKS[V.rank][1] + '“ за вариант ' + V.n);
    if (s.wip.length >= this.prop().stations) missing.push('свободна станция (' + s.wip.length + '/' + this.prop().stations + ' заети — по-голям имот = повече станции)');
    if (this.stockCount() + qty > this.prop().cap) missing.push('място за готова стока ' + this.stockCount() + '/' + this.prop().cap);
    const rec = this.recipeFor(prod, variant);
    for (const k in rec) {
      const need = rec[k] * qty, have = Save.data.factory.raw[k] || 0;
      if (have < need) missing.push(Economy.itemName(k).split(' (')[0] + ' ' + have + '/' + need);
    }
    const cost = this.prodCost(prod, variant) * qty;
    if (Save.data.money < cost) missing.push('пари за производство ' + Save.data.money + '/' + cost + ' €');
    if (Save.data.needs && Save.data.needs.energy < 5) missing.push('енергия (спи в имота си или яж нещо)');
    return { ok: missing.length === 0, missing, cost };
  },
  startBatch(prod, variant, qty) {
    qty = Math.max(1, Math.round(qty || 1));
    const chk = this.startCheck(prod, variant, qty);
    if (!chk.ok) {
      SFX.play('deny');
      UI.toast('🏭 Не може да се произведе — липсва: ' + chk.missing.join(', ') + '.', 5200, null, { priority: 2, group: 'sched' });
      return { ok: false, missing: chk.missing };
    }
    const rec = this.recipeFor(prod, variant);
    for (const k in rec) Save.data.factory.raw[k] -= rec[k] * qty; // резервирани материали
    Ledger.spend(chk.cost, 'factory'); // производствен разход
    const batch = { id: this.S().seq++, prod, variant, qty, stage: 0, scores: [] };
    this.S().wip.push(batch);
    Save.save(); UI.hud();
    return { ok: true, batch, cost: chk.cost };
  },
  qualityOf(score) { return score >= SCHED_QUALITY.premium.min ? 'premium' : score >= SCHED_QUALITY.good.min ? 'good' : 'ordinary'; },
  // ръчна станция: score 0..1 от мини-играта (натискане в правилния момент)
  doStation(batchId, score) {
    const s = this.S();
    const i = s.wip.findIndex(b => b.id === batchId);
    if (i < 0) return { ok: false, why: 'няма такава партида' };
    const b = s.wip[i];
    score = clamp(isFinite(+score) ? +score : 0.55, 0, 1);
    b.scores.push(score); b.stage++;
    if (Save.data.needs) Save.data.needs.energy = clamp(Save.data.needs.energy - 3, 0, 100);
    if (b.stage < SCHED_STATIONS.length) { Save.save(); return { ok: true, done: false, stage: b.stage, next: SCHED_STATIONS[b.stage] }; }
    const avg = b.scores.reduce((a, x) => a + x, 0) / b.scores.length;
    const quality = this.qualityOf(avg);
    const key = this.stockKey(b.prod, b.variant, quality);
    s.stock[key] = (s.stock[key] || 0) + b.qty;
    s.wip.splice(i, 1);
    s.stats.produced += b.qty;
    SFX.play(quality === 'premium' ? 'rare' : 'craft');
    Save.save(); UI.hud();
    return { ok: true, done: true, quality, key, qty: b.qty, score: avg };
  },
  cancelBatch(batchId) { // връща резервираните материали (без производствения разход — трудът е вложен)
    const s = this.S(), i = s.wip.findIndex(b => b.id === batchId);
    if (i < 0) return false;
    const b = s.wip[i], rec = this.recipeFor(b.prod, b.variant);
    for (const k in rec) Save.data.factory.raw[k] = (Save.data.factory.raw[k] || 0) + rec[k] * b.qty;
    s.wip.splice(i, 1); Save.save();
    return true;
  },
  // наличност за поръчка: най-ниското достатъчно качество първо
  matchingStock(prod, variant, minQuality) {
    const order = ['ordinary', 'good', 'premium'];
    const min = order.indexOf(minQuality || 'ordinary');
    let total = 0; const keys = [];
    for (let i = Math.max(0, min); i < 3; i++) {
      const key = this.stockKey(prod, variant, order[i]);
      const n = this.S().stock[key] || 0;
      if (n) { keys.push([key, n, order[i]]); total += n; }
    }
    return { total, keys };
  },
  takeStock(prod, variant, minQuality, qty) {
    const m = this.matchingStock(prod, variant, minQuality);
    if (m.total < qty) return null;
    let left = qty, best = 'ordinary';
    for (const [key, n, q] of m.keys) {
      const take = Math.min(left, n);
      this.S().stock[key] -= take; if (this.S().stock[key] <= 0) delete this.S().stock[key];
      if (take) best = q;
      left -= take; if (!left) break;
    }
    return best;
  },

  // ---------- клиенти и поръчки по телефона ----------
  unlockedSpots() { const rep = this.S().rep; return SCHED_SPOTS.filter(sp => rep >= sp.rep); },
  clientRel(name) { const c = this.S().clients[name]; return c ? c.rel : 0; },
  genOrder(opts) {
    opts = opts || {};
    const s = this.S();
    const rng = opts.rng || Math.random;
    const pick = arr => arr[Math.floor(rng() * arr.length)];
    const special = !!opts.special || (!opts.legal && (Save.data.crimes.bought > 0 || Crime.hasShady()) && rng() < 0.22);
    const spot = opts.spot || pick(this.unlockedSpots());
    const name = opts.name || pick(SCHED_CLIENTS);
    let o;
    if (special) {
      const D = pick(DRUGS);
      const qty = 1 + Math.floor(rng() * 3);
      const unit = Math.round(D.sell * (0.95 + rng() * 0.3));
      o = { id: s.seq++, kind: 'special', name, item: D.id, qty, unit, price: unit * qty, spot, status: 'new', day: Game.day, expire: Save.data.playtime + 900, counters: 0 };
    } else {
      const prods = Object.keys(SCHED_PRODUCTS).filter(id => this.rankIdx() >= SCHED_PRODUCTS[id].rank);
      const prod = opts.prod || pick(prods);
      const variants = Object.keys(SCHED_VARIANTS).filter(v => this.rankIdx() >= SCHED_VARIANTS[v].rank);
      const variant = opts.variant || pick(variants);
      const quality = opts.quality || (this.rankIdx() >= 2 && rng() < 0.3 ? pick(['good', 'premium']) : 'any');
      const qty = opts.qty || (1 + Math.floor(rng() * (2 + this.rankIdx())));
      const qMult = quality === 'premium' ? SCHED_QUALITY.premium.mult : quality === 'good' ? SCHED_QUALITY.good.mult : 1;
      const unit = Math.max(2, Math.round(SCHED_PRODUCTS[prod].base * SCHED_VARIANTS[variant].mult * qMult * (0.92 + rng() * 0.24) * (1 + Math.min(s.rep, 200) * 0.0006)));
      o = { id: s.seq++, kind: 'legal', name, prod, variant, quality, qty, unit, price: unit * qty, spot, status: 'new', day: Game.day, expire: Save.data.playtime + 1200, counters: 0 };
    }
    s.orders.unshift(o);
    s.orders = s.orders.slice(0, 20);
    if (!s.clients[name]) s.clients[name] = { rel: 0, orders: 0 };
    if (!opts.quiet) {
      Save.data.msgs.unread++;
      UI.toast('📱 ' + name + ': поръчка ' + this.orderLabel(o) + ' за ' + o.price + ' € — виж 🏭 Бос → Поръчки.', 4600, null, { priority: 2, group: 'sched-order' });
      SFX.play('msg');
    }
    Save.save(); UI.hud();
    return o;
  },
  orderLabel(o) {
    if (o.kind === 'special') return Economy.itemName(o.item) + ' ×' + o.qty + ' (специална)';
    return SCHED_PRODUCTS[o.prod].icon + ' ' + SCHED_PRODUCTS[o.prod].n + ' · ' + SCHED_VARIANTS[o.variant].n + (o.quality !== 'any' ? ' · ' + SCHED_QUALITY[o.quality].n : '') + ' ×' + o.qty;
  },
  findOrder(id) { return this.S().orders.find(o => o.id === id) || null; },
  acceptOrder(id) {
    const o = this.findOrder(id);
    if (!o || o.status !== 'new') return { ok: false, why: 'поръчката не е нова' };
    o.status = 'accepted';
    o.meetClock = (Math.floor(Game.clock) + 120) % 1440;
    this.spawnClient(o);
    SFX.play('swoosh'); Save.save(); UI.hud();
    UI.toast('📍 ' + o.name + ' чака ' + o.spot.place + ' (' + o.spot.quartal + ') — златен/син маркер на миникартата. E до клиента за доставка.', 5200, null, { priority: 2, group: 'sched' });
    return { ok: true, order: o };
  },
  declineOrder(id) {
    const o = this.findOrder(id);
    if (!o || o.status !== 'new') return false;
    o.status = 'declined'; Save.save(); UI.hud();
    return true;
  },
  // контраоферта: шанс според надценката, репутацията и отношенията
  counterChance(o, markup) {
    return clamp(0.88 - markup * 2.4 + Math.min(this.S().rep, 200) * 0.0008 + this.clientRel(o.name) * 0.03, 0.05, 0.95);
  },
  counterOrder(id, markup, rng) {
    const o = this.findOrder(id);
    if (!o || o.status !== 'new') return { ok: false, why: 'поръчката не е нова' };
    markup = markup || 0.15;
    const chance = this.counterChance(o, markup);
    const roll = (rng || Math.random)();
    const asked = Math.round(o.price * (1 + markup));
    o.counters++;
    if (roll < chance) {
      o.price = asked; o.unit = Math.round(asked / o.qty);
      this.S().stats.counterOk++;
      Save.save();
      return { ok: true, accepted: true, price: asked, chance };
    }
    this.S().stats.counterNo++;
    if (roll < chance + 0.35) { // клиентът връща средна цена и чака
      const mid = Math.round((o.price + asked) / 2);
      o.price = mid; o.unit = Math.round(mid / o.qty);
      Save.save();
      return { ok: true, accepted: false, countered: true, price: mid, chance };
    }
    o.status = 'declined';
    this.S().rep = Math.max(0, this.S().rep - 1);
    Save.save(); UI.hud();
    return { ok: true, accepted: false, walked: true, chance };
  },
  orderStockHave(o) {
    if (o.kind === 'special') return Economy.count(o.item);
    return this.matchingStock(o.prod, o.variant, o.quality === 'any' ? 'ordinary' : o.quality).total;
  },
  spawnClient(o) {
    if (Game.mapId !== 'town' || !o || o.status !== 'accepted') return null;
    if (Game.npcs.some(n => n.schedOrderId === o.id)) return null;
    const n = new NPC(o.kind === 'special' ? 'buyer' : 'older', o.spot.x * TILE + 16, o.spot.y * TILE + 16, o.name, null, [o.spot.x - 1, o.spot.y - 1, o.spot.x + 1, o.spot.y + 1]);
    n.schedOrderId = o.id; n.bub = o.kind === 'special' ? '💸' : '🧸';
    Game.npcs.push(n);
    return n;
  },
  removeClient(o) { Game.npcs = Game.npcs.filter(n => n.schedOrderId !== o.id); },
  deliverOrder(id, opts) {
    opts = opts || {};
    const o = this.findOrder(id), s = this.S();
    if (!o || o.status !== 'accepted') return { ok: false, why: 'поръчката не е приета' };
    if (!opts.force && Game.player) {
      const px = o.spot.x * TILE + 16, py = o.spot.y * TILE + 16;
      if (Game.mapId !== 'town' || dist(Game.player.x, Game.player.y, px, py) > 3.2 * TILE) {
        UI.toast('📍 Клиентът чака ' + o.spot.place + ' (' + o.spot.quartal + '). Отиди при него и натисни E.', 4600, null, { priority: 2, group: 'sched' });
        return { ok: false, why: 'далеч от клиента' };
      }
    }
    let tip = 0, quality = null;
    if (o.kind === 'special') {
      if (Economy.count(o.item) < o.qty) { UI.toast('Липсва: ' + Economy.itemName(o.item) + ' ' + Economy.count(o.item) + '/' + o.qty + ' в раницата.', 4600, null, { priority: 2, group: 'sched' }); return { ok: false, why: 'липсва стока' }; }
      Economy.add(o.item, -o.qty);
      Save.data.crimes.sold += o.qty;
    } else {
      quality = this.takeStock(o.prod, o.variant, o.quality === 'any' ? 'ordinary' : o.quality, o.qty);
      if (!quality) { UI.toast('Липсва готова стока: ' + this.orderLabel(o) + ' (имаш ' + this.orderStockHave(o) + '/' + o.qty + '). Произведи в 🏭 Бос → Производство.', 5200, null, { priority: 2, group: 'sched' }); return { ok: false, why: 'липсва стока' }; }
      if (quality === 'premium' && o.quality === 'any') tip = Math.round(o.price * 0.15); // премиум изненада = бакшиш
    }
    let gross = o.price + tip, tax = 0;
    if (o.kind === 'legal' && s.bank.firm >= 1) { // легална фирма: касова бележка + данък
      tax = Math.round(gross * (s.bank.firm >= 2 ? 0.06 : 0.08));
      s.bank.taxPaid += tax; s.bank.receipts++;
    }
    const net = gross - tax;
    Ledger.earn(net, o.kind === 'special' ? 'street' : 'deals');
    if (tax) Ledger.add(-tax, 'tax');
    o.status = 'done';
    s.stats.delivered++;
    const repGain = 2 + o.qty + (quality === 'premium' ? 1 : 0);
    s.rep += repGain;
    Save.data.rep += 1;
    const cl = s.clients[o.name] || (s.clients[o.name] = { rel: 0, orders: 0 });
    cl.rel++; cl.orders++;
    this.removeClient(o);
    let referral = null;
    if ((opts.rng || Math.random)() < 0.3 + cl.rel * 0.05) { // препоръка → нов клиент/поръчка
      s.stats.referrals++;
      referral = this.genOrder({ legal: o.kind === 'legal', quiet: true, rng: opts.rng });
      referral.refBy = o.name;
    }
    if (o.kind === 'special') this.addHeat(12, '🚨 Специална продажба: heat +12%. Легалните фигурки не вдигат heat.');
    SFX.play('coin'); Save.save(); UI.hud();
    UI.toast('💰 Доставено на ' + o.name + ': +' + net + ' €' + (tip ? ' (бакшиш ' + tip + ' € за премиум)' : '') + (tax ? ' · данък ' + tax + ' € с бележка' : '') + ' · репутация +' + repGain + (referral ? ' · ' + o.name + ' те препоръча на ' + referral.name + '!' : ''), 5600, null, { priority: 2, group: 'sched' });
    return { ok: true, net, gross, tax, tip, quality, repGain, referral };
  },

  // ---------- heat / полиция ----------
  addHeat(v, why) { Crime.add(v, why); return this.heat(); },
  // проверка: глоба + конфискация само на специална стока; легалното е безопасно
  policeCheck(opts) {
    opts = opts || {};
    const heat = this.heat();
    if (!opts.force && heat < 40) return { ok: false, why: 'heat е нисък', heat };
    const rng = opts.rng || Math.random;
    if (opts.flee) {
      const energy = Save.data.needs ? Save.data.needs.energy : 100;
      if (rng() < clamp(0.35 + energy / 200, 0.2, 0.85)) {
        if (Save.data.needs) Save.data.needs.energy = clamp(energy - 20, 0, 100);
        this.addHeat(10);
        Save.save(); UI.hud();
        return { ok: true, fled: true, heat: this.heat() };
      }
    }
    let confiscated = 0;
    for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'shady') { confiscated += Save.data.inv[id]; delete Save.data.inv[id]; }
    for (const dist of this.S().distributors) for (const key in dist.stock) {
      const { prod } = this.parseKey(key);
      if (ITEMS[prod] && ITEMS[prod].k === 'shady') { confiscated += dist.stock[key]; delete dist.stock[key]; }
    }
    const fine = Math.round((30 + heat) * (opts.flee ? 1.5 : 1));
    const paid = Math.min(Math.max(0, Save.data.money), fine);
    if (paid) Ledger.spend(paid, 'fine');
    if (fine > paid) this.S().arrears += fine - paid;
    this.S().stats.fines += fine;
    this.S().stats.confiscated += confiscated;
    Save.data.police.heat = Math.max(0, heat - 45);
    SFX.play('alert'); Save.save(); UI.hud();
    UI.toast('🚨 Полицейска проверка: глоба ' + fine + ' €' + (confiscated ? ', конфискувана специална стока ×' + confiscated : '') + '. Легалните фигурки не се пипат. Heat −45%.', 6000, null, { priority: 3, group: 'sched-police' });
    return { ok: true, fled: false, fine, paid, confiscated, heat: this.heat() };
  },

  // ---------- дистрибутори ----------
  hireDistributor(opts) {
    opts = opts || {};
    const s = this.S();
    if (s.distributors.length >= this.prop().distributors) { UI.toast('Имотът „' + this.prop().n + '“ държи максимум ' + this.prop().distributors + ' дистрибутор(а). По-голям имот = повече хора.', 4800, null, { priority: 2, group: 'sched' }); return { ok: false, why: 'лимит' }; }
    const fee = 200;
    if (Save.data.money < fee) { SFX.play('deny'); UI.toast('Наемането на дистрибутор струва ' + fee + ' € — липсва: пари ' + Save.data.money + '/' + fee + ' €'); return { ok: false, why: 'пари' }; }
    Ledger.spend(fee, 'wages');
    const rng = opts.rng || Math.random;
    const used = s.distributors.map(d => d.name);
    const name = opts.name || SCHED_DIST_NAMES.find(n => !used.includes(n)) || ('Дистрибутор ' + (s.distributors.length + 1));
    const dist = { id: s.seq++, name, cut: opts.cut !== undefined ? opts.cut : Math.round((0.2 + rng() * 0.15) * 100) / 100, skill: opts.skill || (0.7 + rng() * 0.6), stock: {}, sold: 0, earned: 0, lost: 0 };
    s.distributors.push(dist);
    SFX.play('coin'); Save.save(); UI.hud();
    return { ok: true, dist, fee };
  },
  giveToDistributor(distId, key, qty) {
    const s = this.S(), dist = s.distributors.find(d => d.id === distId);
    qty = Math.max(1, Math.round(qty || 1));
    if (!dist) return { ok: false, why: 'няма такъв дистрибутор' };
    const { prod } = this.parseKey(key);
    if (SCHED_PRODUCTS[prod]) {
      if ((s.stock[key] || 0) < qty) return { ok: false, why: 'липсва готова стока ' + (s.stock[key] || 0) + '/' + qty };
      s.stock[key] -= qty; if (s.stock[key] <= 0) delete s.stock[key];
    } else if (ITEMS[prod] && ITEMS[prod].k === 'shady') {
      if (Economy.count(prod) < qty) return { ok: false, why: 'липсва ' + Economy.itemName(prod) + ' ' + Economy.count(prod) + '/' + qty };
      Economy.add(prod, -qty);
      key = prod;
    } else return { ok: false, why: 'тази стока не се дава на дистрибутор' };
    dist.stock[key] = (dist.stock[key] || 0) + qty;
    Save.save(); UI.hud();
    return { ok: true, dist, key, qty };
  },
  distUnitPrice(key) {
    const { prod, variant, quality } = this.parseKey(key);
    if (SCHED_PRODUCTS[prod]) return this.unitPrice(prod, variant, quality);
    const D = DRUGS.find(x => x.id === prod);
    return D ? D.sell : 0;
  },
  // дневни продажби на дистрибуторите: пари минус комисионна, риск при висок heat
  distributorDay(rng) {
    rng = rng || Math.random;
    const s = this.S();
    let gross = 0, cutTotal = 0, net = 0, sold = 0, lost = 0;
    for (const dist of s.distributors) {
      let demand = Math.max(0, Math.round((1 + rng() * 3) * dist.skill));
      for (const key of Object.keys(dist.stock)) {
        if (demand <= 0) break;
        const have = dist.stock[key] || 0; if (!have) continue;
        const { prod } = this.parseKey(key);
        const special = ITEMS[prod] && ITEMS[prod].k === 'shady';
        if (special && this.heat() >= 50 && rng() < 0.35) { // конфискация при висок heat
          lost += have; dist.lost += have; delete dist.stock[key];
          s.stats.confiscated += have;
          continue;
        }
        if (!special && rng() < 0.03) { const l = Math.min(have, 1); lost += l; dist.lost += l; dist.stock[key] -= l; if (dist.stock[key] <= 0) delete dist.stock[key]; continue; }
        const n = Math.min(have, demand);
        demand -= n;
        const g = n * this.distUnitPrice(key);
        const cutPct = Math.max(0.1, dist.cut - (s.bank.firm >= 1 ? 0.03 : 0));
        const cut = Math.round(g * cutPct);
        gross += g; cutTotal += cut; net += g - cut; sold += n;
        dist.sold += n; dist.earned += g - cut;
        dist.stock[key] -= n; if (dist.stock[key] <= 0) delete dist.stock[key];
        if (special) this.addHeat(4 * n);
      }
    }
    if (net) Ledger.earn(net, 'deals');
    s.stats.distSold += sold; s.stats.distEarned += net;
    return { gross, cut: cutTotal, net, sold, lost };
  },

  // ---------- имоти и работници ----------
  upgradeProperty() {
    const s = this.S(), next = SCHED_PROPERTIES[s.property + 1];
    if (!next) return { ok: false, why: 'вече си на най-големия имот' };
    if (s.rep < next.rep) { UI.toast('За „' + next.n + '“ трябва репутация ' + next.rep + ' (имаш ' + s.rep + '). Доставяй поръчки!', 4800, null, { priority: 2, group: 'sched' }); return { ok: false, why: 'репутация' }; }
    if (Save.data.money < next.upgrade) { SFX.play('deny'); UI.toast('Преместването в „' + next.n + '“ струва ' + next.upgrade + ' € депозит/обзавеждане — липсва: пари ' + Save.data.money + '/' + next.upgrade + ' €'); return { ok: false, why: 'пари' }; }
    Ledger.spend(next.upgrade, 'rent');
    s.property++;
    SFX.play('levelup'); Save.save(); UI.hud();
    UI.toast(next.icon + ' Нов имот: ' + next.n + ' — наем ' + next.rent + ' €/ден, станции ' + next.stations + ', работници до ' + next.workers + ', дистрибутори до ' + next.distributors + '.', 5600, null, { priority: 2, group: 'sched' });
    return { ok: true, property: s.property };
  },
  buyProperty() {
    const s = this.S(), p = this.prop();
    if (s.ownedProps[s.property]) return { ok: false, why: 'вече е твой' };
    if (!p.buy) return { ok: false, why: 'стаята не се купува — ъпгрейдни първо' };
    if (Save.data.money < p.buy) { SFX.play('deny'); UI.toast('„' + p.n + '“ струва ' + p.buy + ' € — липсва: пари ' + Save.data.money + '/' + p.buy + ' €'); return { ok: false, why: 'пари' }; }
    Ledger.spend(p.buy, 'rent');
    s.ownedProps[s.property] = true;
    SFX.play('levelup'); Save.save(); UI.hud();
    return { ok: true, rentPerDay: this.rentPerDay() };
  },
  hireWorker() {
    const s = this.S();
    if (s.workers >= this.prop().workers) { UI.toast('Имотът „' + this.prop().n + '“ държи максимум ' + this.prop().workers + ' работник(а).', 4600, null, { priority: 2, group: 'sched' }); return { ok: false, why: 'лимит' }; }
    if (Save.data.money < 150) { SFX.play('deny'); UI.toast('Наемането на работник струва 150 € (+45 €/ден надница) — липсва: пари ' + Save.data.money + '/150 €'); return { ok: false, why: 'пари' }; }
    Ledger.spend(150, 'wages');
    s.workers++;
    Save.save(); UI.hud();
    return { ok: true, workers: s.workers };
  },
  fireWorker() { const s = this.S(); if (s.workers > 0) { s.workers--; Save.save(); return true; } return false; },

  // ---------- банка / фирма ----------
  bankDeposit(amount) {
    amount = Math.round(amount || 0);
    if (amount <= 0 || Save.data.money < amount) return { ok: false, why: 'нямаш толкова кеш' };
    Save.data.money -= amount; this.S().bank.balance += amount;
    Save.save(); UI.hud();
    return { ok: true, balance: this.S().bank.balance };
  },
  bankWithdraw(amount) {
    amount = Math.round(amount || 0);
    if (amount <= 0 || this.S().bank.balance < amount) return { ok: false, why: 'няма толкова в банката' };
    this.S().bank.balance -= amount; Save.data.money += amount;
    Save.save(); UI.hud();
    return { ok: true, balance: this.S().bank.balance };
  },
  registerFirm() {
    const s = this.S();
    if (s.bank.firm >= 1) return { ok: false, why: 'фирмата вече е регистрирана' };
    if (Save.data.money < 500) { SFX.play('deny'); UI.toast('Регистрацията на фирма струва 500 € — липсва: пари ' + Save.data.money + '/500 €'); return { ok: false, why: 'пари' }; }
    Ledger.spend(500, 'tax');
    s.bank.firm = 1;
    SFX.play('levelup'); Save.save(); UI.hud();
    UI.toast('🧾 Фирма „Тошо Играчки“ е регистрирана! Клиентите плащат +10%, дистрибуторите взимат −3% комисионна, легалните продажби са с касова бележка и 8% данък.', 6000, null, { priority: 2, group: 'sched' });
    return { ok: true, firm: 1 };
  },
  buyCashRegister() {
    const s = this.S();
    if (s.bank.firm < 1) return { ok: false, why: 'първо регистрирай фирма' };
    if (s.bank.firm >= 2) return { ok: false, why: 'вече имаш касов апарат' };
    if (Save.data.money < 1200) { SFX.play('deny'); UI.toast('Касовият апарат струва 1200 € — липсва: пари ' + Save.data.money + '/1200 €'); return { ok: false, why: 'пари' }; }
    Ledger.spend(1200, 'tax');
    s.bank.firm = 2;
    SFX.play('levelup'); Save.save(); UI.hud();
    return { ok: true, firm: 2 };
  },

  // ---------- ден / сън / дневен цикъл ----------
  // извиква се при нов ден (сън или полунощ): наем, надници, дистрибутори, лихва, нови поръчки
  daily(opts) {
    opts = opts || {};
    const s = this.S();
    if (!opts.force && s.lastDaily === Game.day) return null;
    s.lastDaily = Game.day;
    const rng = opts.rng || Math.random;
    // изтекли поръчки
    for (const o of s.orders) if ((o.status === 'new' || o.status === 'accepted') && o.day < Game.day - 1) { o.status = 'expired'; this.removeClient(o); }
    const rent = this.rentPerDay() + (s.arrears ? Math.min(s.arrears, 50) : 0);
    const wages = s.workers * 45;
    const due = rent + wages;
    const paid = Math.min(Math.max(0, Save.data.money), due);
    if (paid) Ledger.spend(paid, wages && paid > rent ? 'wages' : 'rent');
    const unpaid = due - paid;
    s.arrears = Math.max(0, s.arrears - Math.max(0, paid - this.rentPerDay() - wages)) + unpaid;
    s.stats.rentPaid += Math.min(paid, rent);
    s.stats.wagesPaid += Math.max(0, Math.min(wages, paid - rent));
    if (unpaid > 0) s.rep = Math.max(0, s.rep - 2);
    const dist = this.distributorDay(rng);
    let interest = 0;
    if (s.bank.balance > 0 && s.bank.firm >= 1) { interest = Math.min(200, Math.floor(s.bank.balance * 0.005)); s.bank.balance += interest; }
    Save.data.police.heat = Math.max(0, (Save.data.police.heat || 0) - 15); // heat пада с времето/съня
    let police = null;
    if (this.heat() >= 70 && rng() < 0.5) police = this.policeCheck({ rng });
    const fresh = [];
    if (!opts.noOrders) {
      const active = s.orders.filter(o => o.status === 'new' || o.status === 'accepted').length;
      const want = Math.min(3, 1 + this.rankIdx());
      for (let i = active; i < want; i++) fresh.push(this.genOrder({ quiet: true, rng }));
      if (fresh.length) Save.data.msgs.unread += fresh.length;
    }
    const summary = 'Ден ' + Game.day + ': наем/разходи −' + paid + ' €' + (unpaid ? ' (неплатени ' + unpaid + ' €, дълг ' + s.arrears + ' €)' : '') +
      (dist.sold ? ' · дистрибутори продадоха ' + dist.sold + ' бр. за +' + dist.net + ' € (комисионна −' + dist.cut + ' €)' : '') +
      (dist.lost ? ' · загубени/конфискувани ' + dist.lost + ' бр.' : '') +
      (interest ? ' · лихва +' + interest + ' €' : '') +
      (fresh.length ? ' · нови поръчки: ' + fresh.length + ' (🏭 Бос → Поръчки)' : '');
    s.lastSummary = summary;
    if (typeof TG !== 'undefined') TG.notify('Босът по график', summary, true);
    UI.toast('🌅 ' + summary, 6200, null, { priority: 2, group: 'sched-day' });
    Save.save(); UI.hud();
    return { rent, wages, due, paid, unpaid, dist, interest, fresh: fresh.length, police, summary };
  },
  sleep(opts) {
    opts = opts || {};
    const atProperty = opts.force || ['home', 'factory', 'villa'].includes(Game.mapId);
    if (!atProperty) {
      UI.toast('🛏 Спи се в имота ти: леглото вкъщи (E до леглото) или оттук, когато си вкъщи/в цеха. Енергията се пълни, идва нов ден с наем и нови поръчки.', 5600, null, { priority: 2, group: 'sched' });
      return { ok: false, why: 'не си в имота' };
    }
    Economy.sleep(); // съществуващият сън: +1 ден, 07:00, енергия 100 (обвит по-долу за дневния цикъл)
    return { ok: true, day: Game.day };
  },
  afterSleep() {
    const s = this.S();
    s.sleptDay = Game.day;
    Save.data.police.heat = Math.max(0, (Save.data.police.heat || 0) - 10); // сънят сваля още heat
    this.daily();
    Save.save(); UI.hud();
  },
  onStart(fresh) {
    const s = this.ensure();
    this._lastDaySeen = Game.day;
    if (!s.lastDaily) s.lastDaily = Game.day; // първи ден: без наем за вчера
    const active = s.orders.filter(o => o.status === 'new' || o.status === 'accepted');
    if (!active.length) this.genOrder({ legal: true, quiet: true, prod: 'fig_duck', variant: 'standard', qty: 1 });
    for (const o of s.orders) if (o.status === 'accepted') this.spawnClient(o);
    if (!s.guideSeen) {
      s.guideSeen = true;
      // стартов комплект за първата фигурка (еднократно, само за новия loop)
      if (!s.stats.produced && !s.wip.length) {
        const raw = Save.data.factory.raw;
        raw.raw_plastic = (raw.raw_plastic || 0) + 4;
        raw.raw_paint = (raw.raw_paint || 0) + 2;
        raw.raw_packaging = (raw.raw_packaging || 0) + 2;
        raw.raw_fabric = (raw.raw_fabric || 0) + 2;
      }
      setTimeout(() => UI.toast('🏭 Ново във v7.0: чипът „🏭 Бос“ горе вляво (или Пауза) — производство на фигурки, поръчки по телефона, дистрибутори, имоти и банка. Първата поръчка те чака в Поръчки!', 7000, null, { priority: 2, group: 'sched-guide' }), 900);
    }
    Save.save(); UI.hud();
  },
  tick(dt) {
    const s = this.S();
    if (Game.day !== this._lastDaySeen) { // полунощ без сън също е нов ден
      const first = this._lastDaySeen === 0;
      this._lastDaySeen = Game.day;
      if (!first && Game.state !== 'menu') this.daily();
    }
    if (Game.state !== 'play') return;
    // работници автоматизират станциите (бавно, средно качество) срещу надница/ден
    if (s.workers > 0 && s.wip.length) {
      this._workerT += dt;
      if (this._workerT >= 14) {
        this._workerT = 0;
        const b = s.wip[0];
        const r = this.doStation(b.id, 0.5 + Math.random() * 0.35);
        if (r.done) UI.toast('🧑‍🏭 Работниците завършиха: ' + this.stockName(r.key) + ' ×' + r.qty + '.', 3800, null, { priority: 1, group: 'sched' });
      }
    }
    // нови клиенти по телефона през деня (рядко, малко известия)
    if (Save.data.owned.phone && Save.data.playtime >= s.nextOrderAt) {
      s.nextOrderAt = Save.data.playtime + rand(150, 260);
      const active = s.orders.filter(o => o.status === 'new' || o.status === 'accepted').length;
      if (active < 2 + this.rankIdx()) this.genOrder({});
    }
    for (const o of s.orders) if (o.status === 'accepted') this.spawnClient(o);
    // изтичане на срещи
    for (const o of s.orders) {
      if (o.status === 'accepted' && Save.data.playtime > o.expire) {
        o.status = 'expired'; this.removeClient(o);
        s.rep = Math.max(0, s.rep - 2);
        UI.toast('📱 ' + o.name + ' си тръгна — закъсня за доставката. Репутация −2.', 4600, null, { priority: 2, group: 'sched' });
      } else if (o.status === 'new' && Save.data.playtime > o.expire + 300) o.status = 'expired';
    }
  },
  goalText() {
    const s = this.S(), nr = this.nextRank();
    const accepted = s.orders.find(o => o.status === 'accepted');
    if (accepted) return '📍 Достави на ' + accepted.name + ' ' + accepted.spot.place;
    const fresh = s.orders.find(o => o.status === 'new');
    if (fresh) return '📱 Поръчка от ' + fresh.name + ' за ' + fresh.price + ' € (🏭 Бос)';
    if (s.wip.length) return '🏭 Партида на станция ' + (s.wip[0].stage + 1) + '/3 — довърши я';
    if (nr) return '⭐ ' + this.rankName() + ' → ' + nr.name + ' (' + s.rep + '/' + nr.rep + ' реп.)';
    return '👑 ' + this.rankName();
  },
};

// сънят от леглото минава и през дневния цикъл на v7.0 (наем, поръчки, heat)
(function () {
  const origSleep = Economy.sleep;
  Economy.sleep = function () { origSleep.call(Economy); Sched.afterSleep(); };
})();

// ---------- UI: хъб „🏭 Бос“ (телефон-first, фиксирани текстове през UI.toast) ----------
UI.sched = function (tab) {
  Sched._tab = tab || Sched._tab || 'home';
  if (Sched._miniTimer) { clearInterval(Sched._miniTimer); Sched._miniTimer = null; }
  UI.openPanel('sched', '🏭 Босът по график · v7.0', body => {
    const s = Sched.S(), p = Sched.prop();
    body.appendChild(el('div', 'auto-banner ok',
      p.icon + ' <b>' + p.n + '</b> · наем ' + Sched.rentPerDay() + ' €/ден' + (s.arrears ? ' · ⚠ дълг ' + s.arrears + ' €' : '') +
      ' · ⭐ ' + Sched.rankName() + ' (' + s.rep + ' реп.) · 🚨 heat ' + Sched.heat() + '%' +
      ' · ⚡ ' + Math.round(Save.data.needs.energy) + ' · 🕐 Ден ' + Game.day + ' ' + Save.clockStr()));
    const tabs = el('div', 'tabs'); body.appendChild(tabs);
    const T = [['home', '🎯 Цели'], ['make', '🏭 Производство'], ['orders', '📱 Поръчки'], ['dist', '🧑‍🤝‍🧑 Дистрибутори'], ['props', '🏠 Имоти'], ['bank', '🏦 Банка'], ['guide', '🎓 Обучение']];
    const newOrders = s.orders.filter(o => o.status === 'new').length;
    T.forEach(([id, label]) => {
      const b = el('button', 'tab' + (Sched._tab === id ? ' on' : ''), label + (id === 'orders' && newOrders ? ' (' + newOrders + ')' : ''));
      b.onclick = () => { SFX.play('click'); UI.sched(id); };
      tabs.appendChild(b);
    });
    const c = el('div', 'tab-body'); body.appendChild(c);
    ({ home: UI.schedHome, make: UI.schedMake, orders: UI.schedOrders, dist: UI.schedDist, props: UI.schedProps, bank: UI.schedBank, guide: UI.schedGuide })[Sched._tab](c);
  });
};
UI.schedHome = function (c) {
  const s = Sched.S(), nr = Sched.nextRank();
  c.appendChild(el('p', '', '🎯 <b>' + esc(Sched.goalText()) + '</b>'));
  if (nr) c.appendChild(el('p', 'muted', 'Следващ ранг: <b>' + nr.name + '</b> при ' + nr.rep + ' репутация (сега ' + s.rep + '). Ранговете отключват продукти, варианти, квартали и по-големи поръчки.'));
  c.appendChild(el('p', 'muted', 'Рангове: ' + SCHED_RANKS.map(r => r[1] + ' (' + r[0] + ')').join(' → ')));
  const row = el('div', 'btn-row'); c.appendChild(row);
  row.appendChild(UI.btn('🛏 Спи (нов ден)', 'primary', () => { const r = Sched.sleep(); if (r.ok) UI.sched('home'); }));
  row.appendChild(UI.btn('📱 Телефон', '', () => { UI.closeAll(); UI.phone(); }, !Save.data.owned.phone));
  if (!Save.data.owned.phone) c.appendChild(el('p', 'small muted', 'Нямаш телефон (магазинът, 150 €) — поръчките пак се виждат тук, в „Поръчки“. С телефон клиентите пишат сами през деня.'));
  if (s.lastSummary) c.appendChild(el('p', 'muted', '🌅 ' + esc(s.lastSummary)));
  c.appendChild(el('h3', '', 'Готова стока (' + Sched.stockCount() + '/' + Sched.prop().cap + ')'));
  const keys = Object.keys(s.stock).filter(k => s.stock[k] > 0);
  if (!keys.length) c.appendChild(el('p', 'muted', 'Празно. Купи части и произведи първата фигурка в „Производство“.'));
  keys.forEach(k => c.appendChild(el('div', 'client', '<div><b>' + esc(Sched.stockName(k)) + '</b><small>×' + s.stock[k] + ' · ~' + Sched.distUnitPrice(k) + ' €/бр</small></div>')));
  c.appendChild(el('p', 'small muted', 'Статистика: произведени ' + s.stats.produced + ' · доставени поръчки ' + s.stats.delivered + ' · дистрибутори продадоха ' + s.stats.distSold + ' бр. (+' + s.stats.distEarned + ' €) · препоръки ' + s.stats.referrals + ' · глоби ' + s.stats.fines + ' €'));
};
UI.schedMake = function (c) {
  const s = Sched.S();
  c.appendChild(el('h3', '', 'Части (споделени с цеха)'));
  const grid = el('div', 'grid'); c.appendChild(grid);
  for (const k in SCHED_PARTS) {
    const cell = el('div', 'item raw', '<b>' + Economy.itemName(k) + '</b><span>×' + (Save.data.factory.raw[k] || 0) + '</span><em>' + SCHED_PARTS[k] + ' €/бр</em>');
    const r = el('div', 'btn-row');
    r.appendChild(UI.btn('+5 · ' + Math.round(SCHED_PARTS[k] * 5) + ' €', 'small', () => { if (Sched.buyParts(k, 5).ok) UI.sched('make'); }));
    r.appendChild(UI.btn('+20 · ' + Math.round(SCHED_PARTS[k] * 20) + ' €', 'small', () => { if (Sched.buyParts(k, 20).ok) UI.sched('make'); }));
    cell.appendChild(r); grid.appendChild(cell);
  }
  c.appendChild(el('h3', '', 'Станции (' + s.wip.length + '/' + Sched.prop().stations + ' заети)' + (s.workers ? ' · работници ' + s.workers + ' автоматизират бавно' : '')));
  if (!s.wip.length) c.appendChild(el('p', 'muted', 'Няма партида. Избери продукт и вариант долу — материалите се резервират веднага, после минаваш 3 станции: сглобяване → боядисване → опаковане.'));
  s.wip.forEach(b => {
    const row = el('div', 'client');
    row.appendChild(el('div', '', '<b>' + SCHED_PRODUCTS[b.prod].icon + ' ' + SCHED_PRODUCTS[b.prod].n + ' · ' + SCHED_VARIANTS[b.variant].n + ' ×' + b.qty + '</b><small>станция: ' + SCHED_STATIONS[b.stage] + ' (' + (b.stage + 1) + '/3)' + (b.scores.length ? ' · досега ' + b.scores.map(x => Math.round(x * 100) + '%').join(', ') : '') + '</small>'));
    const acts = el('div', 'btn-row');
    acts.appendChild(UI.btn('▶ Работи: ' + SCHED_STATIONS[b.stage], 'primary small', () => UI.schedStation(b.id)));
    acts.appendChild(UI.btn('Откажи (връща части)', 'small', () => { Sched.cancelBatch(b.id); UI.sched('make'); }));
    row.appendChild(acts); c.appendChild(row);
  });
  c.appendChild(el('h3', '', 'Нов продукт (вариант = „микс“: цвят/добавки/серия)'));
  for (const prod in SCHED_PRODUCTS) {
    const P = SCHED_PRODUCTS[prod], locked = Sched.rankIdx() < P.rank;
    const row = el('div', 'shop-row');
    const rec = Object.keys(P.recipe).map(k => Economy.itemName(k).split(' (')[0] + '×' + P.recipe[k]).join(', ');
    row.appendChild(el('div', 'shop-name', '<b>' + P.icon + ' ' + P.n + '</b><small>' + (locked ? '🔒 ранг „' + SCHED_RANKS[P.rank][1] + '“ · ' : '') + 'база ~' + P.base + ' € · части: ' + rec + ' · себестойност ~' + (Sched.partsCost(prod, 'standard') + Sched.prodCost(prod, 'standard')).toFixed(1) + ' €/бр</small>'));
    const acts = el('div', 'btn-row');
    for (const variant in SCHED_VARIANTS) {
      const V = SCHED_VARIANTS[variant];
      const chk = Sched.startCheck(prod, variant, 1);
      const b = UI.btn(V.n + ' ×1', 'small' + (variant === 'standard' ? ' primary' : ''), () => {
        const r = Sched.startBatch(prod, variant, 1);
        if (r.ok) UI.schedStation(r.batch.id);
      }, !chk.ok);
      b.title = chk.ok ? 'цена ~' + Sched.unitPrice(prod, variant, 'good') + ' € (добро качество)' : 'липсва: ' + chk.missing.join(', ');
      acts.appendChild(b);
    }
    const chk5 = Sched.startCheck(prod, 'standard', 5);
    acts.appendChild(UI.btn('Стандарт ×5', 'small', () => { const r = Sched.startBatch(prod, 'standard', 5); if (r.ok) UI.schedStation(r.batch.id); }, !chk5.ok));
    row.appendChild(acts); c.appendChild(row);
    const chk1 = Sched.startCheck(prod, 'standard', 1);
    if (!chk1.ok && !locked) c.appendChild(el('p', 'small muted', '⚠ За ' + P.n + ' липсва: ' + chk1.missing.join(', ')));
  }
  c.appendChild(el('p', 'small muted', 'Качество от тайминга на 3-те станции: обикновено ×0.85 · добро ×1.1 · премиум ×1.45 цена. Без материали/пари бутонът е неактивен и пише какво липсва.'));
};
// мини-игра: маркер се движи, натискаш в зелената зона
UI.schedStation = function (batchId) {
  const b = Sched.S().wip.find(x => x.id === batchId);
  if (!b) { UI.sched('make'); return; }
  UI.openPanel('sched-station', SCHED_STATIONS[b.stage] + ' — ' + SCHED_PRODUCTS[b.prod].n, body => {
    body.appendChild(el('p', '', 'Натисни бутона, когато маркерът е в <b>зелената зона</b> (центърът = премиум). Станция ' + (b.stage + 1) + '/3: ' + SCHED_STATIONS[b.stage] + '.'));
    const track = el('div', 'sched-track');
    track.appendChild(el('div', 'sched-zone good'));
    track.appendChild(el('div', 'sched-zone premium'));
    const marker = el('div', 'sched-marker');
    track.appendChild(marker);
    body.appendChild(track);
    const status = el('p', 'muted', 'Готов…');
    body.appendChild(status);
    let pos = 0, dir = 1, stopped = false;
    const speed = 0.9 + b.stage * 0.25; // всяка станция е малко по-бърза
    if (Sched._miniTimer) clearInterval(Sched._miniTimer);
    Sched._miniTimer = setInterval(() => {
      if (stopped || !UI.isOpen('sched-station')) { clearInterval(Sched._miniTimer); Sched._miniTimer = null; return; }
      pos += dir * speed * 0.02;
      if (pos >= 1) { pos = 1; dir = -1; } if (pos <= 0) { pos = 0; dir = 1; }
      marker.style.left = Math.round(pos * 100) + '%';
    }, 20);
    const row = el('div', 'btn-row'); body.appendChild(row);
    row.appendChild(UI.btn('🎯 СЕГА!', 'primary', () => {
      if (stopped) return; stopped = true;
      const score = clamp(1 - Math.abs(pos - 0.5) * 2, 0, 1);
      const r = Sched.doStation(batchId, score);
      status.textContent = 'Тайминг: ' + Math.round(score * 100) + '%' + (r.done ? ' · Готово: ' + Sched.stockName(r.key) + ' ×' + r.qty : ' · следва: ' + r.next);
      SFX.play(score >= 0.8 ? 'rare' : 'craft');
      setTimeout(() => { if (r.done) UI.sched('make'); else UI.schedStation(batchId); }, 650);
    }));
    row.appendChild(UI.btn('Работи бавно (без тайминг)', 'small', () => {
      if (stopped) return; stopped = true;
      const r = Sched.doStation(batchId, 0.55);
      if (r.done) UI.sched('make'); else UI.schedStation(batchId);
    }));
    row.appendChild(UI.btn('← Назад към производството', 'small', () => UI.sched('make')));
  });
};
UI.schedOrders = function (c) {
  const s = Sched.S();
  c.appendChild(el('p', 'muted', 'Клиентите пишат по телефона: продукт, брой, предложена цена, място. Приеми, контраоферирай (+10%/+20% — шансът зависи от репутация и отношения) или откажи. Доставката е лице в лице при клиента (📍 на миникартата, E до него).'));
  const list = s.orders.filter(o => o.status === 'new' || o.status === 'accepted');
  if (!list.length) c.appendChild(el('div', 'empty-state', '<span>📱</span><b>Няма активни поръчки</b><small>Нови идват през деня по телефона и всяка сутрин след сън.</small>'));
  list.forEach(o => {
    const have = Sched.orderStockHave(o);
    const row = el('div', 'client' + (o.kind === 'special' ? ' scam' : ''));
    row.appendChild(el('div', '', '<b>' + esc(o.name) + '</b>' + (o.refBy ? ' <small>(препоръчан от ' + esc(o.refBy) + ')</small>' : '') +
      '<small>' + esc(Sched.orderLabel(o)) + ' · <b>' + o.price + ' €</b> (' + o.unit + ' €/бр) · ' + o.spot.place + ' (' + o.spot.quartal + ')' +
      (o.status === 'accepted' ? ' · 📍 ОТИДИ при клиента' : '') + ' · имаш ' + have + '/' + o.qty + (have >= o.qty ? ' ✓' : ' — произведи/купи още') + '</small>'));
    const acts = el('div', 'btn-row');
    if (o.status === 'new') {
      acts.appendChild(UI.btn('Приеми', 'primary small', () => { Sched.acceptOrder(o.id); UI.sched('orders'); }));
      acts.appendChild(UI.btn('+10%', 'small', () => { const r = Sched.counterOrder(o.id, 0.1); UI.toast(r.accepted ? '💬 ' + o.name + ' прие ' + r.price + ' €!' : r.countered ? '💬 ' + o.name + ' връща ' + r.price + ' € — приеми или откажи.' : '💬 ' + o.name + ' се отказа. Репутация −1.', 4600, null, { priority: 2, group: 'sched' }); UI.sched('orders'); }));
      acts.appendChild(UI.btn('+20%', 'small', () => { const r = Sched.counterOrder(o.id, 0.2); UI.toast(r.accepted ? '💬 ' + o.name + ' прие ' + r.price + ' €!' : r.countered ? '💬 ' + o.name + ' връща ' + r.price + ' € — приеми или откажи.' : '💬 ' + o.name + ' се отказа. Репутация −1.', 4600, null, { priority: 2, group: 'sched' }); UI.sched('orders'); }));
      acts.appendChild(UI.btn('Откажи', 'small', () => { Sched.declineOrder(o.id); UI.sched('orders'); }));
    } else {
      acts.appendChild(UI.btn('Мястото 📍', 'small', () => UI.toast('📍 ' + o.name + ' чака ' + o.spot.place + ' (' + o.spot.quartal + ') — маркерът е на миникартата. E до клиента = доставка за ' + o.price + ' €.', 5200, null, { priority: 2, group: 'sched' })));
      acts.appendChild(UI.btn('Достави тук', 'primary small', () => { const r = Sched.deliverOrder(o.id); if (r.ok) UI.sched('orders'); }));
    }
    row.appendChild(acts); c.appendChild(row);
  });
  const done = s.orders.filter(o => o.status === 'done').slice(0, 5);
  if (done.length) { c.appendChild(el('h3', '', 'Последни доставки')); done.forEach(o => c.appendChild(el('p', 'small muted', '✔ ' + esc(o.name) + ' · ' + esc(Sched.orderLabel(o)) + ' · ' + o.price + ' €'))); }
  c.appendChild(el('h3', '', 'Квартали'));
  SCHED_SPOTS.forEach(sp => c.appendChild(el('p', 'small ' + (s.rep >= sp.rep ? '' : 'muted'), (s.rep >= sp.rep ? '🔓' : '🔒') + ' ' + sp.quartal + ' — ' + sp.place + (s.rep >= sp.rep ? '' : ' (репутация ' + sp.rep + ')'))));
};
UI.schedDist = function (c) {
  const s = Sched.S();
  c.appendChild(el('p', 'muted', 'Дистрибуторите продават през деня и носят парите минус комисионна (виж сутрешния отчет след сън). Специална стока при heat ≥50% може да бъде конфискувана; легалните фигурки са безопасни.'));
  const row = el('div', 'btn-row'); c.appendChild(row);
  row.appendChild(UI.btn('🧑‍🤝‍🧑 Наеми дистрибутор (200 €) · ' + s.distributors.length + '/' + Sched.prop().distributors, 'primary', () => { const r = Sched.hireDistributor(); if (r.ok) { UI.toast('🧑‍🤝‍🧑 ' + r.dist.name + ' е нает: комисионна ' + Math.round(r.dist.cut * 100) + '%. Дай му стока долу.', 4800, null, { priority: 2, group: 'sched' }); UI.sched('dist'); } }));
  s.distributors.forEach(dist => {
    const held = Object.keys(dist.stock).map(k => Sched.stockName(k) + ' ×' + dist.stock[k]).join(', ') || 'няма стока';
    const box = el('div', 'client');
    box.appendChild(el('div', '', '<b>' + esc(dist.name) + '</b><small>комисионна ' + Math.round(dist.cut * 100) + '% · продадени ' + dist.sold + ' бр. · донесъл ' + dist.earned + ' €' + (dist.lost ? ' · загубени ' + dist.lost : '') + '<br>носи: ' + esc(held) + '</small>'));
    const acts = el('div', 'btn-row');
    Object.keys(s.stock).filter(k => s.stock[k] > 0).forEach(k => {
      acts.appendChild(UI.btn('Дай ' + Sched.stockName(k) + ' ×1', 'small', () => { const r = Sched.giveToDistributor(dist.id, k, 1); if (r.ok) UI.sched('dist'); else UI.toast(r.why); }));
      if (s.stock[k] >= 5) acts.appendChild(UI.btn('×5', 'small', () => { const r = Sched.giveToDistributor(dist.id, k, 5); if (r.ok) UI.sched('dist'); else UI.toast(r.why); }));
    });
    Object.keys(Save.data.inv).filter(id => ITEMS[id] && ITEMS[id].k === 'shady').forEach(id => {
      acts.appendChild(UI.btn('Дай ' + Economy.itemName(id) + ' ×1 (риск)', 'small danger', () => { const r = Sched.giveToDistributor(dist.id, id, 1); if (r.ok) UI.sched('dist'); else UI.toast(r.why); }));
    });
    box.appendChild(acts); c.appendChild(box);
  });
  if (!s.distributors.length) c.appendChild(el('p', 'muted', 'Още нямаш дистрибутори. Първият струва 200 € и продава, докато ти произвеждаш.'));
};
UI.schedProps = function (c) {
  const s = Sched.S();
  SCHED_PROPERTIES.forEach((p, i) => {
    const cur = i === s.property, owned = !!s.ownedProps[i];
    const row = el('div', 'client' + (cur ? ' villa' : ''));
    row.appendChild(el('div', '', '<b>' + p.icon + ' ' + p.n + (cur ? ' — тук си' : '') + (owned ? ' · собствен' : '') + '</b><small>наем ' + (owned ? Math.round(p.rent * 0.2) + ' €/ден (ток/поддръжка)' : p.rent + ' €/ден') + ' · станции ' + p.stations + ' · работници до ' + p.workers + ' · дистрибутори до ' + p.distributors + ' · стока до ' + p.cap + (i > s.property ? ' · преместване ' + p.upgrade + ' € · репутация ' + p.rep : '') + (p.buy && !owned ? ' · покупка ' + p.buy + ' €' : '') + '</small>'));
    const acts = el('div', 'btn-row');
    if (i === s.property + 1) acts.appendChild(UI.btn('Премести се (' + p.upgrade + ' €)', 'primary small', () => { if (Sched.upgradeProperty().ok) UI.sched('props'); }));
    if (cur && p.buy && !owned) acts.appendChild(UI.btn('Купи (' + p.buy + ' €)', 'small', () => { if (Sched.buyProperty().ok) UI.sched('props'); }));
    row.appendChild(acts); c.appendChild(row);
  });
  c.appendChild(el('h3', '', 'Работници (автоматизират станциите)'));
  c.appendChild(el('p', 'muted', 'Сега: <b>' + s.workers + '/' + Sched.prop().workers + '</b> · наемане 150 € · надница 45 €/ден. Работят бавно и със средно качество — премиумът иска твоя тайминг.'));
  const row = el('div', 'btn-row'); c.appendChild(row);
  row.appendChild(UI.btn('🧑‍🏭 Наеми работник (150 €)', 'primary small', () => { if (Sched.hireWorker().ok) UI.sched('props'); }));
  if (s.workers) row.appendChild(UI.btn('Освободи работник', 'small', () => { Sched.fireWorker(); UI.sched('props'); }));
  const srow = el('div', 'btn-row'); c.appendChild(srow);
  srow.appendChild(UI.btn('🛏 Спи в имота (нов ден, наем, нови поръчки)', 'primary', () => { if (Sched.sleep().ok) UI.sched('props'); }));
};
UI.schedBank = function (c) {
  const s = Sched.S(), b = s.bank;
  c.appendChild(el('p', '', '💰 Кеш: <b>' + Save.data.money + ' €</b> · 🏦 Банка: <b>' + b.balance + ' €</b>' + (b.firm >= 1 ? ' · лихва 0.5%/ден (до 200 €)' : ' · лихва само с фирма')));
  const row = el('div', 'btn-row'); c.appendChild(row);
  [50, 200, 1000].forEach(n => row.appendChild(UI.btn('Внеси ' + n + ' €', 'small', () => { const r = Sched.bankDeposit(Math.min(n, Save.data.money)); if (r.ok) UI.sched('bank'); else UI.toast(r.why); })));
  [50, 200, 1000].forEach(n => row.appendChild(UI.btn('Изтегли ' + n + ' €', 'small', () => { const r = Sched.bankWithdraw(Math.min(n, b.balance)); if (r.ok) UI.sched('bank'); else UI.toast(r.why); })));
  c.appendChild(el('h3', '', 'Фирма и данъци'));
  if (b.firm === 0) {
    c.appendChild(el('p', 'muted', 'Без фирма продаваш „на ръка“. Регистрация (500 €): клиентите плащат +10%, дистрибуторите взимат −3% комисионна, легалните доставки са с касова бележка и 8% данък, банката плаща лихва.'));
    c.appendChild(UI.btn('🧾 Регистрирай фирма „Тошо Играчки“ (500 €)', 'primary', () => { if (Sched.registerFirm().ok) UI.sched('bank'); }));
  } else {
    c.appendChild(el('p', 'muted', '🧾 Фирма „Тошо Играчки“ · бележки: ' + b.receipts + ' · платен данък: ' + b.taxPaid + ' €' + (b.firm >= 2 ? ' · касов апарат ✓ (цени +15%, данък 6%)' : ' · цени +10%, данък 8%')));
    if (b.firm < 2) c.appendChild(UI.btn('Купи касов апарат (1200 €) — цени +15%, данък 6%', 'primary', () => { if (Sched.buyCashRegister().ok) UI.sched('bank'); }));
  }
  c.appendChild(el('h3', '', '🚨 Heat / полиция'));
  c.appendChild(el('p', 'muted', 'Heat сега: <b>' + Sched.heat() + '%</b>. Расте от специални стоки и съмнителни продажби, пада с времето и съня (−15%/ден, още −10% при сън). При висок heat: проверки, глоби и конфискация само на специална стока. Легалните фигурки са безопасни.'));
  if (Sched.heat() >= 40) {
    const prow = el('div', 'btn-row'); c.appendChild(prow);
    prow.appendChild(UI.btn('Плати глоба и предай специалното', 'small danger', () => { Sched.policeCheck({ force: true }); UI.sched('bank'); }));
    prow.appendChild(UI.btn('🏃 Бягай (енергия −20, риск)', 'small', () => { const r = Sched.policeCheck({ force: true, flee: true }); UI.toast(r.fled ? '🏃 Избяга! Heat обаче расте +10%.' : '🚨 Хванаха те — глобата е по-голяма.', 4800, null, { priority: 3, group: 'sched' }); UI.sched('bank'); }));
  }
};
UI.schedGuide = function (c) {
  const steps = [
    ['1️⃣', 'Купи части', 'Производство → части на дребно (пластмаса, плат, бои, опаковки). Без материали и пари не се произвежда — бутонът пише какво липсва.'],
    ['2️⃣', 'Произведи на 3 станции', 'Сглобяване → боядисване → опаковане. На всяка станция натискаш в зелената зона; таймингът прави качеството: обикновено/добро/премиум. Вариантите (неон, брокат, лимитирана) са „миксовете“ с по-висока цена.'],
    ['3️⃣', 'Клиенти по телефона', 'Поръчки: приеми, контраоферирай (+10%/+20%) или откажи. После отиди при клиента на 📍 маркера и натисни E — плащане, репутация, понякога препоръка към нов клиент.'],
    ['4️⃣', 'Спи в имота си', 'Леглото вкъщи или „Спи“ оттук, когато си вкъщи/в цеха: нов ден, наем и надници се плащат, дистрибуторите носят пари, идват нови поръчки, heat пада.'],
    ['5️⃣', 'Расти', 'Стая → апартамент → цех → склад/фабрика: повече станции, работници (автоматизират) и дистрибутори (продават минус комисионна). Фирма + касов апарат вдигат цените легално.'],
    ['⚠️', 'Heat', 'Специалните стоки вдигат heat и носят проверки/глоби/конфискация. Легалните фигурки са безопасни — бавни, но сигурни пари.'],
  ];
  steps.forEach(([icon, title, text]) => c.appendChild(el('div', 'client', '<div><b>' + icon + ' ' + title + '</b><small>' + text + '</small></div>')));
  c.appendChild(el('p', 'small muted', 'Това обучение е винаги тук (🏭 Бос → Обучение) и в Пауза → 🏭 Босът по график — и за стар сейф.'));
};
// телефонни приложения на v7.0 (отварят същия хъб на правилния таб)
Sched.phoneApp = function (id) {
  const map = { schedmsg: 'orders', schedmap: 'orders', schedbank: 'bank', schedprod: 'make', schedprops: 'props', scheddist: 'dist' };
  if (id === 'schedmap') {
    UI.openPanel('sched-map', '🗺 Карта — квартали и срещи', body => {
      const s = Sched.S();
      body.appendChild(el('p', 'muted', 'Приетите срещи светят на миникартата горе вдясно. Кварталите се отключват с репутация.'));
      s.orders.filter(o => o.status === 'accepted').forEach(o => body.appendChild(el('div', 'client', '<div><b>📍 ' + esc(o.name) + '</b><small>' + esc(Sched.orderLabel(o)) + ' · ' + o.price + ' € · ' + o.spot.place + ' (' + o.spot.quartal + ')</small></div>')));
      SCHED_SPOTS.forEach(sp => body.appendChild(el('p', 'small ' + (s.rep >= sp.rep ? '' : 'muted'), (s.rep >= sp.rep ? '🔓' : '🔒') + ' ' + sp.quartal + ' — ' + sp.place + (s.rep >= sp.rep ? '' : ' (репутация ' + sp.rep + ')'))));
      body.appendChild(UI.btn('← Към поръчките', 'small', () => UI.sched('orders')));
    });
    return;
  }
  UI.sched(map[id] || 'home');
};

// глава в „Как се играе“ (видима от менюто и за стар сейф)
if (typeof TUT_CHAPTERS !== 'undefined' && !TUT_CHAPTERS.some(ch => ch.id === 'schedule')) {
  TUT_CHAPTERS.push({
    id: 'schedule', icon: '🏭', title: 'Босът по график (v7.0)', desc: 'Фигурки на 3 станции, клиенти по телефона, дистрибутори, имоти, банка.',
    steps: [
      ['🏭', 'Вход', 'Чипът „🏭 Бос“ горе вляво в HUD-а или Пауза → „🏭 Босът по график“. С телефон има и приложения: Съобщения, Карта, Банка, Продукти, Имоти, Дистрибутори.'],
      ['🧸', 'Производство', 'Купи части, избери фигурка и вариант (стандарт/неон/брокат/лимитирана) и мини 3 станции: сглобяване → боядисване → опаковане. Таймингът в зелената зона прави качеството. Без материали/пари не се произвежда.'],
      ['📱', 'Поръчки', 'Клиентите предлагат цена и място. Приеми или контраоферирай (+10%/+20%), после достави лице в лице при 📍 маркера с E. Репутацията вдига ранга и отключва квартали.'],
      ['🛏', 'Сън и ден', 'Спи в леглото вкъщи: нов ден, наем и надници се плащат, дистрибуторите носят пари минус комисионна, идват нови поръчки, heat пада.'],
      ['🏠', 'Растеж', 'Стая → апартамент → цех → склад/фабрика; работници автоматизират станциите, дистрибуторите продават вместо теб, фирмата и касовият апарат вдигат цените легално.'],
    ], tip: 'Бизнес съвет: легалните фигурки са бавни, но сигурни. Специалните стоки вдигат heat и носят глоби и конфискации.',
  });
}

// HUD чип „🏭 Бос“ — винаги видим вход към новия loop (и без телефон)
(function () {
  const chip = document.getElementById('hudSched');
  if (chip) chip.onclick = () => { if (Game.state === 'play') UI.sched('home'); };
  const origHud = UI.hud;
  UI.hud = function () {
    origHud.call(UI);
    const elc = document.getElementById('hudSched');
    if (!elc || !Save.data) return;
    const s = Sched.S();
    const newOrders = s.orders.filter(o => o.status === 'new').length;
    const accepted = s.orders.filter(o => o.status === 'accepted').length;
    const txt = '🏭 Бос · ⭐' + s.rep + (newOrders ? ' · 📱' + newOrders : '') + (accepted ? ' · 📍' + accepted : '') + (Sched.heat() > 5 ? ' · 🚨' + Sched.heat() + '%' : '');
    if (elc._lastText !== txt) { elc._lastText = txt; elc.textContent = txt; }
  };
})();
