'use strict';
/* =====================================================================
   16_factory_food.js — v5.0: ЦЕХ ЗА ИГРАЧКИ (машини, суровини, опашка,
   работници, дефекти, себестойност), ХРАНЕНЕ (глад/енергия, бистро, кухня),
   АВТОСАЛОН (коли + ъпгрейди), дърва: ъпгрейди и договори.
   ===================================================================== */

// ---------- цех ----------
const FACTORY_MACHINES = {
  table: { n: 'Ръчна работна маса', sprite: 'machine_table', price: 600, sec: 42, quality: 0.84, maint: 9, desc: 'Евтина и бавна. За начало и за душата.' },
  press: { n: 'Пластмасова преса', sprite: 'machine_press', price: 1800, sec: 24, quality: 0.91, maint: 40, desc: 'Бърза за топки, кубчета и патенца.' },
  printer: { n: '3D принтер „ТошоЛейър“', sprite: 'machine_printer', price: 3500, sec: 15, quality: 0.965, maint: 40, desc: 'Точни детайли, малко дефекти.' },
  robotline: { n: 'Робот линия', sprite: 'machine_robotline', price: 9000, sec: 8, quality: 0.987, maint: 95, desc: 'Фабрика в миниатюра. Скъпа поддръжка, огромна скорост.' },
  packer: { n: 'Опаковъчна машина', sprite: 'machine_packer', price: 2200, sec: 0, quality: 0.03, maint: 19, desc: 'Не произвежда сама: +3% качество и +12% скорост на целия цех, по-малко връщания.' },
};
const FACTORY_PRODUCTS = {
  made_ball: { recipe: { raw_plastic: 2, raw_packaging: 1 }, importCost: 0.4 },
  made_blocks: { recipe: { raw_plastic: 3, raw_paint: 1, raw_packaging: 1 }, importCost: 1.1 },
  made_duck: { recipe: { raw_plastic: 2, raw_paint: 1, raw_packaging: 1 }, importCost: 0.8 },
  made_plush: { recipe: { raw_fabric: 3, raw_packaging: 1 }, importCost: 0.7 },
  made_puzzle: { recipe: { raw_plastic: 2, raw_paint: 2, raw_packaging: 1 }, importCost: 1.6 },
  made_robot: { recipe: { raw_plastic: 3, raw_electronics: 2, raw_packaging: 1 }, importCost: 2.6 },
};
const RAW_BASE = { raw_plastic: 2.9, raw_fabric: 4.8, raw_electronics: 10.6, raw_packaging: 1.3, raw_paint: 2.4 };
const RAW_SUPPLIERS = [
  { id: 'local', n: 'Местен склад „Бързия“', mult: 1.15, days: 0, defect: 0.01, desc: 'Веднага, надежден, малко по-скъп.' },
  { id: 'bulk', n: 'Едро „Палета & Ко“', mult: 0.88, days: 2, defect: 0.04, desc: 'По-евтино, пристига след 2 дни.' },
  { id: 'cheap', n: 'Евтиния „Без въпроси“', mult: 0.72, days: 1, defect: 0.13, desc: 'Най-евтино, но 13% дефектни суровини.' },
];
const Factory = {
  F() { return Save.data.factory; },
  has() { const f = this.F(); return !!(f.owned || f.rented); },
  machine(id) { return this.F().machines[id] || { n: 0, lvl: 0 }; },
  machineCount() { let n = 0; for (const id in FACTORY_MACHINES) if (id !== 'packer') n += this.machine(id).n; return n; },
  maintPerDay() {
    let m = 0;
    for (const id in FACTORY_MACHINES) { const mm = this.machine(id); m += mm.n * FACTORY_MACHINES[id].maint * (1 + mm.lvl * 0.35); }
    return Math.round(m * Academy.maintMult());
  },
  rentPerDay() { return this.F().rented ? Math.round(230 * Academy.rentMult()) : 0; },
  wagePerDay() { return this.F().workers * 100; },
  fixedPerDay() { return this.rentPerDay() + this.maintPerDay() + this.wagePerDay() + (this.has() ? 45 : 0); },
  // бройки в секунда и средно качество
  rate() {
    let r = 0, qSum = 0;
    for (const id in FACTORY_MACHINES) {
      if (id === 'packer') continue;
      const mm = this.machine(id), def = FACTORY_MACHINES[id];
      if (!mm.n) continue;
      const speed = mm.n / def.sec * (1 + mm.lvl * 0.22);
      r += speed; qSum += speed * Math.min(0.995, def.quality + mm.lvl * 0.012);
    }
    if (!r) return { perSec: 0, quality: 0.9 };
    const workerMult = 1 + this.F().workers * 0.32;
    const packer = this.machine('packer').n > 0;
    const perSec = r * workerMult * Academy.factorySpeedMult() * (packer ? 1.12 : 1) * (Save.data.needs && Save.data.needs.hunger < 20 && !this.F().workers ? 0.8 : 1);
    let quality = qSum / r + (packer ? 0.03 : 0) + this.F().workers * 0.004;
    quality = clamp(1 - (1 - quality) * Academy.defectMult(), 0.5, 0.998);
    return { perSec, quality };
  },
  rawCost(item) {
    let c = 0; const rec = FACTORY_PRODUCTS[item].recipe;
    for (const k in rec) c += rec[k] * RAW_BASE[k];
    return c * (1 - Academy.rawDiscount());
  },
  unitCost(item) {
    const r = this.rate();
    const dailyUnits = Math.max(8, r.perSec * 900); // ~15 мин активен ден в играта
    const fixed = this.fixedPerDay() / dailyUnits;
    return (this.rawCost(item) + fixed) / Math.max(0.5, r.quality);
  },
  canMake(item) {
    const rec = FACTORY_PRODUCTS[item].recipe;
    for (const k in rec) if ((this.F().raw[k] || 0) < rec[k]) return false;
    return true;
  },
  missingRaw(item) {
    const rec = FACTORY_PRODUCTS[item].recipe, out = [];
    for (const k in rec) if ((this.F().raw[k] || 0) < rec[k]) out.push(ITEMS[k].n + ' ' + (this.F().raw[k] || 0) + '/' + rec[k]);
    return out;
  },
  acquire(kind) {
    const f = this.F();
    if (this.has()) return false;
    if (kind === 'buy') {
      if (Save.data.money < 6000) { SFX.play('deny'); UI.toast('Цехът струва 6000 € Наеми го първо (800 € депозит + 230 €/ден).'); return false; }
      Ledger.spend(6000, 'factory'); f.owned = true; f.rented = false;
      UI.toast('🏭 Цехът е ТВОЙ! Без наем, само ток и поддръжка. Купи машини и суровини.', 5200);
    } else {
      if (Save.data.money < 800) { SFX.play('deny'); UI.toast('Депозитът за наем е 800 € (+230 €/ден).'); return false; }
      Ledger.spend(800, 'factory'); f.rented = true; f.rentDay = Game.day;
      UI.toast('🏭 Нае цеха: депозит 800 €, наем 230 €/ден. Купи машини и суровини — производството плаща наема.', 5200);
    }
    Save.news('Цех за играчки: ' + (f.owned ? 'купен' : 'нает') + '.');
    SFX.play('coin'); Save.save(); UI.hud();
    return true;
  },
  buyOut() {
    const f = this.F();
    if (!f.rented || f.owned) return false;
    if (Save.data.money < 4500) { SFX.play('deny'); UI.toast('Изкупуването на наетия цех е 4500 € (депозитът се приспада).'); return false; }
    Ledger.spend(4500, 'factory'); f.owned = true; f.rented = false;
    SFX.play('levelup'); UI.toast('🏭 Цехът вече е твой собствен! Край на наема.', 4500);
    Save.save(); UI.hud(); return true;
  },
  buyMachine(id) {
    const def = FACTORY_MACHINES[id], f = this.F();
    if (!this.has()) { UI.toast('Първо купи или наеми цеха.'); return false; }
    if (Save.data.money < def.price) { SFX.play('deny'); UI.toast('Нямаш ' + def.price + ' € за ' + def.n + '.'); return false; }
    Ledger.spend(def.price, 'factory');
    const mm = f.machines[id] || (f.machines[id] = { n: 0, lvl: 0 });
    mm.n++;
    SFX.play('coin'); Save.save(); UI.hud();
    UI.toast('🏭 ' + def.n + ' е инсталирана (×' + mm.n + '). Скорост на цеха: ' + Math.round(this.rate().perSec * 60) + ' бр/мин, качество ' + Math.round(this.rate().quality * 100) + '%.', 4200);
    return true;
  },
  upgradeMachine(id) {
    const def = FACTORY_MACHINES[id], mm = this.machine(id);
    if (!mm.n || mm.lvl >= 3) return false;
    const cost = Math.round(def.price * 0.7 * (mm.lvl + 1));
    if (Save.data.money < cost) { SFX.play('deny'); UI.toast('Ъпгрейдът струва ' + cost + ' €'); return false; }
    Ledger.spend(cost, 'factory');
    this.F().machines[id].lvl++;
    SFX.play('levelup'); Save.save();
    UI.toast('⬆ ' + def.n + ' → ниво ' + (mm.lvl + 1) + ': +22% скорост, по-малко дефекти.', 3800);
    return true;
  },
  hire() {
    const f = this.F();
    if (f.workers >= 6) { UI.toast('Максимум 6 работници в този цех.'); return false; }
    if (Save.data.money < 380) { SFX.play('deny'); UI.toast('Наемането струва 380 € (обучение + екип). Надницата е 100 €/ден.'); return false; }
    Ledger.spend(380, 'wages'); f.workers++;
    SFX.play('coin'); Save.save();
    UI.toast('🧑‍🏭 Работник №' + f.workers + ' е нает: +32% скорост, надница 100 €/ден.', 3800);
    return true;
  },
  fire() { const f = this.F(); if (f.workers > 0) { f.workers--; Save.save(); UI.toast('Работникът е освободен. Надниците намаляват.'); return true; } return false; },
  buyRaw(supplierId, rawId, packs) {
    const sup = RAW_SUPPLIERS.find(x => x.id === supplierId), f = this.F();
    const qty = 50 * packs;
    const disc = (typeof V5 !== 'undefined' ? V5.supplierDiscount('raw_' + supplierId) : 0) + Academy.rawDiscount();
    const price = Math.max(1, Math.round(qty * RAW_BASE[rawId] * sup.mult * (1 - disc)));
    if (Save.data.money < price) { SFX.play('deny'); UI.toast('Нямаш ' + price + ' € за ' + qty + ' × ' + ITEMS[rawId].n + '.'); return false; }
    Ledger.spend(price, 'raw');
    if (Save.data.stats) Save.data.stats.stockBought += qty;
    if (sup.days > 0) {
      f.rawOrders = f.rawOrders || [];
      f.rawOrders.push({ raw: rawId, qty, day: Game.day + sup.days, defect: sup.defect, who: sup.n });
      UI.toast('🚚 Поръчани ' + qty + ' × ' + ITEMS[rawId].n + ' от ' + sup.n + ' (−' + price + ' €). Пристигат ден ' + (Game.day + sup.days) + '.', 4200);
    } else {
      const bad = Math.round(qty * sup.defect * Academy.defectMult());
      f.raw[rawId] = (f.raw[rawId] || 0) + qty - bad;
      UI.toast('📦 +' + (qty - bad) + ' × ' + ITEMS[rawId].n + ' в цеха (−' + price + ' €)' + (bad ? ' · ' + bad + ' дефектни суровини изхвърлени' : '') + '.', 3800);
    }
    SFX.play('coin'); Save.save(); UI.hud();
    return true;
  },
  // v6.1: производството НЕ е безплатно — суровините се резервират (отнемат)
  // още при добавяне в опашката + се плаща производствен разход на бройка
  // (ток, консумативи, труд). Без материали или пари не се добавя нищо.
  prodCost(item) { return Math.max(1, Math.ceil(this.rawCost(item) * 0.35) + 1); },
  queueCheck(item, qty) {
    const f = this.F(), rec = FACTORY_PRODUCTS[item] ? FACTORY_PRODUCTS[item].recipe : null;
    if (!rec) return { ok: false, missing: ['непознат продукт'], cost: 0 };
    const missing = [];
    for (const k in rec) {
      const need = rec[k] * qty, have = f.raw[k] || 0;
      if (have < need) missing.push(ITEMS[k].n.split(' (')[0] + ' ' + have + '/' + need);
    }
    const cost = this.prodCost(item) * qty;
    if (Save.data.money < cost) missing.push('пари за производство ' + Save.data.money + '/' + cost + ' €');
    return { ok: missing.length === 0, missing, cost };
  },
  maxMake(item) {
    const f = this.F(), rec = FACTORY_PRODUCTS[item].recipe;
    let n = Math.floor(Save.data.money / this.prodCost(item));
    for (const k in rec) n = Math.min(n, Math.floor((f.raw[k] || 0) / rec[k]));
    return Math.max(0, n);
  },
  queueAdd(item, qty) {
    const f = this.F();
    if (!this.has()) { UI.toast('Първо купи или наеми цеха.'); return false; }
    if (!this.machineCount()) { UI.toast('Нямаш машина. Купи поне ръчна маса (600 €).'); return false; }
    const chk = this.queueCheck(item, qty);
    if (!chk.ok) {
      SFX.play('deny');
      UI.toast('🏭 Не може да се произведе ' + ITEMS[item].n + ' ×' + qty + ' — липсва: ' + chk.missing.join(', ') + '. Купи суровини долу или добави по-малко (можеш максимум ' + this.maxMake(item) + ' бр.).', 5200);
      return false;
    }
    const rec = FACTORY_PRODUCTS[item].recipe;
    for (const k in rec) f.raw[k] -= rec[k] * qty; // резервирани суровини
    Ledger.spend(chk.cost, 'factory'); // производствен разход
    const ex = f.queue.find(q => q.item === item && q.reserved);
    if (ex) ex.qty += qty; else f.queue.push({ item, qty, done: 0, reserved: true });
    Save.save(); UI.hud();
    UI.toast('🏭 В опашката: ' + ITEMS[item].n + ' ×' + qty + ' (−' + chk.cost + ' € производство, суровините са резервирани). Скорост: ~' + Math.round(this.rate().perSec * 60) + ' бр/мин.', 4200);
    return true;
  },
  queueClear() {
    const f = this.F(); let refund = 0;
    for (const q of f.queue) {
      if (!q.reserved || !FACTORY_PRODUCTS[q.item]) continue;
      const rec = FACTORY_PRODUCTS[q.item].recipe;
      for (const k in rec) f.raw[k] = (f.raw[k] || 0) + rec[k] * q.qty;
      refund += this.prodCost(q.item) * q.qty;
    }
    f.queue = [];
    if (refund) Ledger.earn(refund, 'factory');
    Save.save(); UI.hud();
    UI.toast('🏭 Опашката е изчистена: резервираните суровини са върнати' + (refund ? ' и ' + refund + ' € производствен разход е възстановен' : '') + '.', 4200);
  },
  // производство: тече с времето; връща произведените бройки
  produce(unitsBudget) {
    const f = this.F();
    if (!this.has() || !f.queue.length) return 0;
    const r = this.rate();
    if (r.perSec <= 0) return 0;
    let made = 0, budget = unitsBudget;
    while (budget >= 1 && f.queue.length) {
      const job = f.queue[0];
      if (!FACTORY_PRODUCTS[job.item]) { f.queue.shift(); continue; } // повреден запис от стар сейф
      if (!job.reserved) { // стара опашка отпреди v6.1: суровините се отнемат сега
        if (!this.canMake(job.item)) break; // чака суровини
        const rec = FACTORY_PRODUCTS[job.item].recipe;
        for (const k in rec) f.raw[k] -= rec[k];
      }
      budget -= 1; job.qty--; job.done = (job.done || 0) + 1;
      if (Math.random() > r.quality) { f.defects++; }
      else {
        Economy.store(job.item, 1);
        f.produced++; made++;
        if (Save.data.stats) Save.data.stats.produced++;
      }
      if (job.qty <= 0) f.queue.shift();
    }
    if (made) { Save.save(); UI.hud(); }
    return made;
  },
  tick(dt) {
    const f = this.F();
    if (!this.has() || !f.queue.length) return;
    f._acc = (f._acc || 0) + dt * this.rate().perSec;
    if (f._acc >= 1) {
      const units = Math.floor(f._acc);
      f._acc -= units;
      const made = this.produce(units);
      if (made && Game.time - (f._toastT || -99) > 60) {
        f._toastT = Game.time;
        UI.toast('🏭 Цехът произведе ' + made + ' бр. (общо ' + f.produced + ', дефекти ' + f.defects + '). Готовата продукция е на рафта/в склада — обяви я в сайта.', 3800);
      }
      if (f.queue.length && !this.canMake(f.queue[0].item) && Game.time - (f._rawWarnT || -99) > 120) {
        f._rawWarnT = Game.time;
        TG.notify('Цехът', 'Производството спря: липсват суровини за ' + ITEMS[f.queue[0].item].n + ' (' + this.missingRaw(f.queue[0].item).join(', ') + ').');
      }
    }
  },
  // дневен цикъл: наем/ток/поддръжка/надници, доставки суровини, нощно производство
  daily() {
    const f = this.F();
    // доставки на суровини
    if (Array.isArray(f.rawOrders)) {
      for (let i = f.rawOrders.length - 1; i >= 0; i--) {
        const o = f.rawOrders[i];
        if (o.day > Game.day) continue;
        f.rawOrders.splice(i, 1);
        const bad = Math.round(o.qty * (o.defect || 0) * Academy.defectMult());
        f.raw[o.raw] = (f.raw[o.raw] || 0) + o.qty - bad;
        TG.notify('Цехът', 'Доставени суровини: ' + ITEMS[o.raw].n + ' ×' + (o.qty - bad) + (bad ? ' (' + bad + ' дефектни)' : '') + ' от ' + o.who + '.');
      }
    }
    if (!this.has()) return;
    const rent = this.rentPerDay(), maint = this.maintPerDay(), wages = this.wagePerDay(), util = 15;
    if (rent) Ledger.spend(rent, 'rent');
    if (maint + util) Ledger.spend(maint + util, 'utilities');
    if (wages) Ledger.spend(wages, 'wages');
    if (rent || maint || wages) TG.notify('Цехът', 'Дневни разходи: ' + [rent ? 'наем ' + rent : '', 'ток/поддръжка ' + (maint + util), wages ? 'надници ' + wages : ''].filter(Boolean).join(' · ') + ' € Баланс: ' + Save.data.money + ' €');
    // нощна смяна: разумно офлайн производство (до ~3 часа работа)
    const made = this.produce(Math.min(260, this.rate().perSec * 10800));
    if (made) TG.notify('Цехът', 'Нощната смяна произведе ' + made + ' бр. Готови са за сайта/магазина.');
  },
};
UI.factory = function () {
  UI.openPanel('factory', '🏭 Цех за играчки „Тошо Индустрия“', body => {
    const f = Factory.F(), r = Factory.rate();
    if (!Factory.has()) {
      body.appendChild(el('div', 'with-spr', Sprites.img('factory', 'big') + '<div><b>Собствено производство</b><small>Купи/наеми цеха в индустриалния район, сложи машини, купи суровини и произвеждай играчки с твой бранд — по-качествени и по-скъпи от вноса. Готовата продукция отива на рафта/в склада и се продава през сайта.</small></div>'));
      body.appendChild(el('p', 'muted', 'Себестойност срещу внос: цехово мече ~' + Factory.unitCost('made_plush').toFixed(1) + ' €, продава се ~18 €; вносното е ~0.7 €, но се продава ~6 € и чака митница. Маржът и брандът решават.'));
      const row = el('div', 'btn-row'); body.appendChild(row);
      row.appendChild(UI.btn('Наеми: 800 € депозит + 230 €/ден', 'primary', () => { if (Factory.acquire('rent')) UI.factory(); }));
      row.appendChild(UI.btn('Купи: 6000 € (без наем)', '', () => { if (Factory.acquire('buy')) UI.factory(); }));
      body.appendChild(el('p', 'small muted', 'Машини: ръчна маса 600 · преса 1800 · 3D принтер 3500 · робот линия 9000 · опаковъчна 2200 € Работници: 320 € наемане + 100 €/ден. Курсът „Производство“ сваля дефектите.'));
      return;
    }
    body.appendChild(UI.btn('🧸 Фигурки на 3 станции, поръчки и дистрибутори (v7.0) → 🏭 Бос', 'primary', () => UI.sched('make')));
    body.appendChild(el('div', 'auto-banner ok', '🏭 ' + (f.owned ? 'Собствен цех' : 'Нает цех (' + Factory.rentPerDay() + ' €/ден)') + ' · скорост <b>' + Math.round(r.perSec * 60) + ' бр/мин</b> · качество <b>' + Math.round(r.quality * 100) + '%</b> · работници <b>' + f.workers + '</b> · произведени <b>' + f.produced + '</b> · дефекти <b>' + f.defects + '</b> · фиксирани разходи <b>' + Factory.fixedPerDay() + ' €/ден</b>'));
    if (f.rented) body.appendChild(UI.btn('Изкупи цеха — 4500 € (край на наема)', 'primary small', () => { if (Factory.buyOut()) UI.factory(); }));
    // опашка
    body.appendChild(el('h3', '', 'Производствена опашка'));
    if (!f.queue.length) body.appendChild(el('p', 'muted small', 'Опашката е празна. Добави продукт долу — производството тече само, дори офлайн/нощем (разумно).'));
    f.queue.forEach((q, i) => {
      const total = q.qty + (q.done || 0), pct = total ? Math.round((q.done || 0) / total * 100) : 0;
      const row = el('div', 'client');
      row.appendChild(el('div', 'with-spr', Sprites.img(q.item) + '<div><b>' + ITEMS[q.item].n + '</b><small>остават ' + q.qty + ' · готови ' + (q.done || 0) + (q.reserved ? ' · суровините са резервирани' : (Factory.canMake(q.item) ? '' : ' · ⚠ липсват: ' + Factory.missingRaw(q.item).join(', '))) + '</small>' + UI.bar(pct, '#f59e0b') + '</div>'));
      if (i === 0) row.appendChild(el('span', 'small muted', '▶ произвежда се'));
      body.appendChild(row);
    });
    if (f.queue.length) body.appendChild(UI.btn('Изчисти опашката', 'small', () => { Factory.queueClear(); UI.factory(); }));
    // продукти
    body.appendChild(el('h3', '', 'Произведи (себестойност срещу внос и продажна цена)'));
    const plist = el('div', 'shop-list'); body.appendChild(plist);
    for (const id in FACTORY_PRODUCTS) {
      const P = FACTORY_PRODUCTS[id];
      const rec = Object.keys(P.recipe).map(k => ITEMS[k].n.split(' (')[0] + ' ×' + P.recipe[k] + ' (имаш ' + (f.raw[k] || 0) + ')').join(', ');
      const row = el('div', 'shop-row');
      const chk10 = Factory.queueCheck(id, 10);
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id) + '<div><b>' + ITEMS[id].n + '</b><small>' + rec + ' · производство ' + Factory.prodCost(id) + ' €/бр<br>себестойност ~' + Factory.unitCost(id).toFixed(1) + ' € · внос ~' + P.importCost + ' € · продажна ~' + ITEMS[id].v + ' € · наличност ' + Economy.total(id) + ' · можеш да направиш ' + Factory.maxMake(id) + ' бр.' + (chk10.ok ? '' : '<br>⚠ За 10 бр. липсва: ' + chk10.missing.join(', ')) + '</small></div>'));
      const acts = el('div', 'btn-row');
      [10, 50].forEach(n => { const c = Factory.queueCheck(id, n); acts.appendChild(UI.btn('+' + n + ' · ' + c.cost + ' €', 'primary small', () => { if (Factory.queueAdd(id, n)) UI.factory(); }, !c.ok)); });
      row.appendChild(acts); plist.appendChild(row);
    }
    // суровини
    body.appendChild(el('h3', '', 'Суровини'));
    const rawGrid = el('div', 'grid'); body.appendChild(rawGrid);
    for (const k in RAW_BASE) rawGrid.appendChild(el('div', 'item raw', Sprites.img(k) + '<b>' + ITEMS[k].n + '</b><span>×' + (f.raw[k] || 0) + '</span><em>базова цена ' + RAW_BASE[k] + ' €/бр</em>'));
    if (f.rawOrders && f.rawOrders.length) body.appendChild(el('p', 'small muted', '🚚 Чакащи доставки: ' + f.rawOrders.map(o => ITEMS[o.raw].n + ' ×' + o.qty + ' (ден ' + o.day + ')').join(', ')));
    RAW_SUPPLIERS.forEach(sup => {
      body.appendChild(el('p', 'small', '<b>' + sup.n + '</b> — ' + sup.desc + ' Цени ×' + sup.mult + (sup.days ? ', срок ' + sup.days + ' дни' : ', веднага') + ', дефекти ' + Math.round(sup.defect * 100) + '%.'));
      const row = el('div', 'btn-row'); body.appendChild(row);
      for (const k in RAW_BASE) {
        const price = Math.round(50 * RAW_BASE[k] * sup.mult);
        row.appendChild(UI.btn(ITEMS[k].n.split(' (')[0] + ' ×50 · ' + price + ' €', 'small', () => { Factory.buyRaw(sup.id, k, 1); UI.factory(); }));
      }
    });
    // машини и работници
    body.appendChild(el('h3', '', 'Машини и работници'));
    const mlist = el('div', 'shop-list'); body.appendChild(mlist);
    for (const id in FACTORY_MACHINES) {
      const def = FACTORY_MACHINES[id], mm = Factory.machine(id);
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(def.sprite) + '<div><b>' + def.n + (mm.n ? ' ×' + mm.n + ' · ниво ' + mm.lvl : '') + '</b><small>' + def.desc + (def.sec ? ' ' + def.sec + ' сек/бр, качество ' + Math.round(def.quality * 100) + '%,' : '') + ' поддръжка ' + def.maint + ' €/ден.</small></div>'));
      const acts = el('div', 'btn-row');
      acts.appendChild(UI.btn('Купи ' + def.price + ' €', 'primary small', () => { Factory.buyMachine(id); UI.factory(); }));
      if (mm.n && mm.lvl < 3) acts.appendChild(UI.btn('Ъпгрейд ' + Math.round(def.price * 0.7 * (mm.lvl + 1)) + ' €', 'small', () => { Factory.upgradeMachine(id); UI.factory(); }));
      row.appendChild(acts); mlist.appendChild(row);
    }
    const wrow = el('div', 'btn-row'); body.appendChild(wrow);
    wrow.appendChild(UI.btn('🧑‍🏭 Наеми работник (320 € + 100 €/ден) · сега ' + f.workers + '/6', 'primary', () => { Factory.hire(); UI.factory(); }));
    if (f.workers) wrow.appendChild(UI.btn('Освободи работник', 'small', () => { Factory.fire(); UI.factory(); }));
    body.appendChild(el('p', 'small muted', 'Съвет: произвеждай хитове, дръж суровини за няколко дни, обяви готовата продукция в „МоятСайт“. Курс „Производство и операции“ сваля дефектите и поддръжката.'));
  }, { cls: 'wide' });
};

// ---------- хранене ----------
const Food = {
  EDIBLE: {
    banitsa: { hunger: 32, energy: 6, price: 10 }, sandwich: { hunger: 38, energy: 8, price: 12 },
    soup: { hunger: 52, energy: 12, price: 17 }, pizza: { hunger: 85, energy: 18, price: 31 },
    salad: { hunger: 30, energy: 16, price: 16 }, juice: { hunger: 10, energy: 14, price: 9 },
    coffee: { hunger: 2, energy: 30, price: 10 }, cake: { hunger: 22, energy: 12, price: 13 },
    omelette: { hunger: 48, energy: 14, price: 13 }, warm_milk: { hunger: 24, energy: 20, price: 10 },
    egg: { hunger: 8, energy: 4 }, milk: { hunger: 16, energy: 10 }, cowmilk: { hunger: 20, energy: 12 },
    cheese: { hunger: 30, energy: 10 }, eggbox: { hunger: 40, energy: 10 },
  },
  eat(id, free) {
    const e = this.EDIBLE[id];
    if (!e) return false;
    if (!free) {
      if (Economy.count(id) < 1) { UI.toast('Нямаш ' + Economy.itemName(id) + ' в раницата.'); return false; }
      Economy.add(id, -1);
    }
    const n = Save.data.needs;
    n.hunger = clamp(n.hunger + e.hunger, 0, 100);
    n.energy = clamp(n.energy + e.energy, 0, 100);
    n.meals = (n.meals || 0) + 1;
    if (n.hunger >= 30) { n.warned30 = false; n.warned15 = false; }
    if (Save.data.stats) Save.data.stats.meals++;
    SFX.play('pop'); Save.save(); UI.hud();
    UI.toast('🍽 ' + Economy.itemName(id) + ': глад ' + Math.round(n.hunger) + '/100 · енергия ' + Math.round(n.energy) + '/100. ' + (n.hunger > 80 ? 'Сит и готов за бизнес!' : 'Добре, продължавай.'), 3000);
    return true;
  },
  buy(id, eatNow) {
    const e = this.EDIBLE[id];
    if (!e || !e.price) return false;
    if (Save.data.money < e.price) { SFX.play('deny'); UI.toast('Нямаш ' + e.price + ' € за ' + ITEMS[id].n + '. Мама дава джобни, а баницата е 10 €'); return false; }
    Ledger.spend(e.price, 'food');
    if (eatNow) this.eat(id, true);
    else { Economy.add(id, 1); UI.toast('Купено: ' + ITEMS[id].n + ' (в раницата, яж от 🎒).'); }
    Save.save(); UI.hud();
    return true;
  },
  tick(dt) {
    const n = Save.data.needs;
    if (!n || Game.state === 'menu') return;
    const working = Game.player && (Game.player.channel || Game.driving);
    n.hunger = clamp(n.hunger - dt * (working ? 0.16 : 0.085), 0, 100); // ~20 мин до празен корем
    n.energy = clamp(n.energy - dt * 0.045, 0, 100);
    if (n.hunger < 30 && !n.warned30) { n.warned30 = true; SFX.play('deny'); UI.toast('🍽 Гладен си (' + Math.round(n.hunger) + '/100) — яж в бистрото, вкъщи или от раницата 🎒.', 4200, null, { priority: 3, group: 'hunger' }); }
    if (n.hunger < 15 && !n.warned15) { n.warned15 = true; SFX.play('alert'); UI.toast('⚠ Много гладен! Баницата в бистрото е 10 € — яж веднага.', 4200, null, { priority: 3, group: 'hunger' }); }
  },
};
UI.bistro = function () {
  UI.openPanel('bistro', '🥐 Бистро „Топла баница“', body => {
    const n = Save.data.needs;
    body.appendChild(el('p', 'big', '„' + choice(['Сядай, дете. Бизнес на празен корем не се прави.', 'Баницата е топла, супата — домашна, цените — честни.']) + '“ — леля Руска'));
    body.appendChild(el('p', 'muted', 'Глад: <b>' + Math.round(n.hunger) + '/100</b> · Енергия: <b>' + Math.round(n.energy) + '/100</b> · пари: ' + Save.data.money + ' €'));
    body.appendChild(el('div', '', UI.bar(n.hunger, n.hunger < 30 ? '#ff6b6b' : '#f59e0b')));
    const list = el('div', 'shop-list'); body.appendChild(list);
    ['banitsa', 'sandwich', 'soup', 'pizza', 'salad', 'juice', 'coffee', 'cake'].forEach(id => {
      const e = Food.EDIBLE[id], row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id) + '<div><b>' + ITEMS[id].n + '</b><small>глад +' + e.hunger + ' · енергия +' + e.energy + ' · в раницата: ' + Economy.count(id) + '</small></div>'));
      const acts = el('div', 'btn-row');
      acts.appendChild(UI.btn('Яж тук · ' + e.price + ' €', 'primary small', () => { if (Food.buy(id, true)) UI.bistro(); }));
      acts.appendChild(UI.btn('За вкъщи · ' + e.price + ' €', 'small', () => { if (Food.buy(id, false)) UI.bistro(); }));
      row.appendChild(acts); list.appendChild(row);
    });
  }, { cls: 'wide' });
};
UI.kitchen = function () {
  UI.openPanel('kitchen', '🍳 Кухнята вкъщи', body => {
    const n = Save.data.needs;
    body.appendChild(el('p', 'muted', 'Глад: <b>' + Math.round(n.hunger) + '/100</b> · Енергия: <b>' + Math.round(n.energy) + '/100</b>. Готви от фермерски продукти — евтино и домашно.'));
    const list = el('div', 'shop-list'); body.appendChild(list);
    const recipes = [
      { out: 'omelette', need: { egg: 2 }, note: '2 яйца от фермата' },
      { out: 'warm_milk', need: { milk: 1 }, note: '1 козе мляко' },
      { out: 'warm_milk', need: { cowmilk: 1 }, note: '1 краве мляко' },
    ];
    recipes.forEach(r => {
      const have = Object.keys(r.need).every(k => Economy.total(k) >= r.need[k]);
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(r.out) + '<div><b>' + ITEMS[r.out].n + '</b><small>' + r.note + ' · глад +' + Food.EDIBLE[r.out].hunger + '</small></div>'));
      row.appendChild(UI.btn('Сготви и яж', 'primary small', () => {
        for (const k in r.need) Economy.take(k, r.need[k]);
        Food.eat(r.out, true); UI.kitchen();
      }, !have));
      list.appendChild(row);
    });
    body.appendChild(el('h3', '', 'Яж от раницата/рафта'));
    const grid = el('div', 'grid'); body.appendChild(grid);
    Object.keys(Food.EDIBLE).forEach(id => {
      const c = Economy.total(id);
      if (!c) return;
      const cell = el('div', 'item food', Sprites.img(id) + '<b>' + ITEMS[id].n + '</b><span>×' + c + '</span>');
      cell.appendChild(UI.btn('🍽 Яж', 'primary small', () => {
        if (Economy.count(id) < 1) Economy.take(id, 1), Economy.add(id, 1);
        Food.eat(id); UI.kitchen();
      }));
      grid.appendChild(cell);
    });
    if (!grid.children.length) body.appendChild(el('p', 'muted small', 'Няма храна. Бистрото до магазина продава баница за 10 €, а фермата дава яйца и мляко.'));
  });
};

// ---------- автосалон ----------
const SALON_CARS = [
  { id: 'scooter', n: '🛵 Скутер „Бръм“', price: 400, sprite: 'scooter', desc: 'Евтин и маневрен (~83 км/ч). ↑ газ · ↓ спирачка · ←/→ завиване. Без товар.' },
  { id: 'motor', n: '🏍 Мотор „Вихър“', price: 1300, sprite: 'motor', desc: 'Най-бързият в града (~123 км/ч, километраж до 140). Без товар — само скорост и каска.' },
  { id: 'car', n: 'Кола „Врубон“', price: 900, sprite: 'salon_car', desc: 'Бърза, червена, два места.' },
  { id: 'van', n: 'Бус „Тошо Експрес“', price: 1400, sprite: 'van', desc: 'Само стока, капацитет 99 бр. За митницата.' },
];
UI.salon = function () {
  UI.openPanel('salon', '🏍 Автосалон „Врум & Сие“ — мотори, коли, бусове', body => {
    body.appendChild(el('p', 'big', '„' + choice(['Мотори, коли, бусове, ъпгрейди! Скутер 400, мотор 1300 — тест драйв по булеварда, внимавай с полицията.', 'Двигателят мърка, цената — честна. Почти. Каската е бонус.']) + '“ — Врумчо'));
    body.appendChild(el('p', 'muted', '🛵🏍 Моторите са бързи и маневрени, но <b>без товар</b> (стока/дърва не носят). Управление: <b>↑ газ · ↓ спирачка · ←/→ завиване</b>, Space ръчна, H клаксон, на телефон — педали и волан. Километражът е долу вдясно.'));
    const list = el('div', 'shop-list'); body.appendChild(list);
    SALON_CARS.forEach(c => {
      const owned = Save.data.owned[c.id], up = Save.data.vehiclesUp[c.id] || 0;
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(c.sprite) + '<div><b>' + c.n + (owned ? ' · ъпгрейд ниво ' + up + '/2' : '') + '</b><small>' + c.desc + (owned ? ' Скорост ×' + (1 + up * 0.12).toFixed(2) + ', ускорение ×' + (1 + up * 0.18).toFixed(2) + '.' : '') + '</small></div>'));
      const acts = el('div', 'btn-row');
      if (!owned) acts.appendChild(UI.btn(c.price + ' €', 'primary small', () => {
        if (Save.data.money < c.price) { SFX.play('deny'); UI.toast('Нямаш ' + c.price + ' €'); return; }
        Ledger.spend(c.price, 'vehicles'); Save.data.owned[c.id] = true;
        Save.data.vehicles[c.id] = { map: 'town', x: (c.id === 'scooter' ? 147 : c.id === 'motor' ? 149 : 150) * TILE + 16, y: 63 * TILE + 16, dir: 0 };
        SFX.play('coin'); Save.save(); UI.hud();
        UI.toast(c.n + ' те чака пред автосалона. E за качване · ↑ газ · ↓ спирачка · ←/→ ' + ((c.id === 'scooter' || c.id === 'motor') ? 'завиване' : 'волан') + ' · Space ръчна.', 4200);
        UI.salon();
      }));
      else if (up < 2) {
        const cost = up === 0 ? 700 : 1400;
        acts.appendChild(UI.btn('Ъпгрейд двигател · ' + cost + ' €', 'primary small', () => {
          if (Save.data.money < cost) { SFX.play('deny'); UI.toast('Нямаш ' + cost + ' €'); return; }
          Ledger.spend(cost, 'vehicles'); Save.data.vehiclesUp[c.id]++;
          SFX.play('levelup'); Save.save(); UI.hud();
          UI.toast('⬆ ' + c.n + ': двигател ниво ' + Save.data.vehiclesUp[c.id] + ' — по-бърза и по-рязка.', 3800);
          UI.salon();
        }));
      } else acts.appendChild(el('span', 'small muted', 'макс. ъпгрейд ✓'));
      row.appendChild(acts); list.appendChild(row);
    });
    body.appendChild(el('h3', '', '🎨 Боядисване (10 цвята)'));
    const promo = typeof V51 !== 'undefined' && V51.eventId() === 'promo';
    const paintCost = promo ? 60 : 120;
    body.appendChild(el('p', 'small muted', 'Пребоядисай скутера, мотора, колата или буса за ' + paintCost + ' €' + (promo ? ' (промо ден — половин цена!)' : '') + '. Цветът се пази в сейфа.'));
    SALON_CARS.forEach(c => {
      if (!Save.data.owned[c.id]) return;
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name', '<b>' + c.n + '</b><small>сега: ' + ((typeof PAINTS !== 'undefined' && (PAINTS.find(x => x[0] === Save.data.vehiclePaint[c.id]) || [])[1]) || 'стандартен') + '</small>'));
      const sw = el('div', 'paint-row');
      (typeof PAINTS !== 'undefined' ? PAINTS : []).forEach(([hex, name]) => {
        const b = el('button', 'paint-swatch' + (Save.data.vehiclePaint[c.id] === hex ? ' on' : ''), '');
        b.style.background = hex; b.title = name + ' · ' + paintCost + ' €'; b.setAttribute('aria-label', 'Боя ' + name);
        b.onclick = () => {
          if (Save.data.vehiclePaint[c.id] === hex) { UI.toast('Вече е в този цвят.'); return; }
          if (Save.data.money < paintCost) { SFX.play('deny'); UI.toast('Нямаш ' + paintCost + ' € за боядисване.'); return; }
          Ledger.spend(paintCost, 'vehicles'); Save.data.vehiclePaint[c.id] = hex;
          SFX.play('coin'); Save.save(); UI.hud();
          UI.toast('🎨 ' + c.n + ' вече е ' + name.toLowerCase() + '!'); UI.salon();
        };
        sw.appendChild(b);
      });
      row.appendChild(sw); list.appendChild(row);
    });
    body.appendChild(el('p', 'small muted', 'По улиците има скутери, мопеди и мотори с ездачи и каски (лавират и бибиткат), кабрио, джип, ретро, автобус, лимузина, линейка и пожарна. Паркираните коли са декор — твоите превозни средства се карат с E, със стрелките: ↑ газ, ↓ спирачка, ←/→ завиване.'));
  }, { cls: 'wide' });
};

// ---------- дърва: ъпгрейди + договори (разширява панела на бай Кольо) ----------
UI.woodTrader = function () {
  UI.openPanel('woodtrader', '🪵 Дърварят бай Кольо — гората', body => {
    const F = Save.data.forest, inBag = Economy.count('wood'), total = F.cartWood + inBag;
    body.appendChild(el('p', 'big', '„' + choice(['Дърва! Режеш с резачка, товариш каруцата, аз плащам 9 € на трупа. Договорите плащат повече.', 'Конят е добър, каруцата — здрава, гората — пълна. Останалото е твое.']) + '“'));
    body.appendChild(el('p', 'muted', 'Каруца: <b>' + F.cartWood + '/' + F.cartCap + ' трупи</b> · в раницата: <b>' + inBag + '/5</b> · отрязани дървета: ' + F.chopped + ' · продадени: ' + F.sold + ' (' + F.earned + ' €) · изпълнени договори: ' + (F.contractsDone || 0)));
    const list = el('div', 'shop-list'); body.appendChild(list);
    const gear = [
      ['chainsaw', 'Резачка (моторен трион)', Economy.CHAINSAW_PRICE, 'E до дърво → реже за ~2.8 сек, 3–5 трупи.'],
      ['horseCart', 'Кон с каруца', Economy.HORSE_CART_PRICE, 'Чака до обора. Носи ' + F.cartCap + ' трупи, кара се с газ/спирачка/волан.'],
    ];
    gear.forEach(([id, name, price, desc]) => {
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id) + '<div><b>' + name + '</b><small>' + desc + '</small></div>'));
      row.appendChild(UI.btn(Save.data.owned[id] ? 'Има се ✓' : price + ' €', 'primary', () => { if (Economy.buyForestGear(id)) UI.woodTrader(); }, Save.data.owned[id]));
      list.appendChild(row);
    });
    // ъпгрейди
    const ups = [
      { key: 'sawLevel', n: 'Резачка PRO', costs: [350, 700], desc: ['реже за 2.1 сек', 'реже за 1.5 сек и +1 трупа'], need: 'chainsaw' },
      { key: 'cartLevel', n: 'По-голяма каруца', costs: [400, 800], desc: ['капацитет 45 трупи', 'капацитет 60 трупи'], need: 'horseCart' },
    ];
    ups.forEach(u => {
      const lvl = F[u.key] || 0;
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(u.need) + '<div><b>' + u.n + ' · ниво ' + lvl + '/2</b><small>' + (lvl < 2 ? 'Следващо: ' + u.desc[lvl] : 'Максимум ✓') + '</small></div>'));
      if (lvl < 2) row.appendChild(UI.btn(u.costs[lvl] + ' €', 'primary small', () => {
        if (!Save.data.owned[u.need]) { UI.toast('Първо купи ' + (u.need === 'chainsaw' ? 'резачка' : 'кон с каруца') + '.'); return; }
        if (Save.data.money < u.costs[lvl]) { SFX.play('deny'); UI.toast('Нямаш ' + u.costs[lvl] + ' €'); return; }
        Ledger.spend(u.costs[lvl], 'wood'); F[u.key]++;
        if (u.key === 'cartLevel') F.cartCap = [30, 45, 60][F.cartLevel];
        SFX.play('levelup'); Save.save(); UI.hud(); UI.woodTrader();
      }));
      list.appendChild(row);
    });
    // договор за дърва
    body.appendChild(el('h3', '', 'Договор за дърва'));
    const C = F.contract;
    if (C && !C.done && Game.day <= C.deadline) {
      body.appendChild(el('p', '', '📜 Договор: <b>' + (C.have || 0) + '/' + C.qty + ' трупи</b> по <b>' + C.price + ' €</b> (вместо 9) + бонус ' + C.bonus + ' € · срок: ден ' + C.deadline + ' (днес е ден ' + Game.day + '). Продавай тук — договорните трупи се броят първи.'));
    } else {
      if (C && !C.done && Game.day > C.deadline) body.appendChild(el('p', 'muted small', 'Предишният договор изтече. Бай Кольо не се сърди — много.'));
      body.appendChild(UI.btn('📜 Вземи договор: 60 трупи по 16 € + 80 € бонус (5 дни)', 'primary', () => {
        F.contract = { qty: 60, have: 0, price: 12, bonus: 60, deadline: Game.day + 5, done: false };
        Save.save(); SFX.play('coin');
        UI.toast('📜 Договор сключен: 60 трупи по 16 € + 80 € бонус до ден ' + F.contract.deadline + '. Режи, товари, продавай!', 4600);
        UI.woodTrader();
      }));
    }
    body.appendChild(UI.btn('🪵 Продай всички дърва (' + total + ' трупи)', 'primary', () => { Economy.sellWood(); UI.woodTrader(); }, !total));
    body.appendChild(el('p', 'small muted', 'Цикълът: резачка → E до дърво (стой неподвижно) → трупите в каруцата → продай тук. Печалба: пълна каруца 30×18 = 540 €; с договор и голяма каруца — над 1500 € на курс. Трудът се отплаща, но цехът и сайтът скалират по-добре.'));
  }, { cls: 'wide' });
};
