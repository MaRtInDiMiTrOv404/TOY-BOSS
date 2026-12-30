'use strict';
/* =====================================================================
   22_v55.js — v5.5: ЛОВ 2.0 (пълен редизайн: голям дивеч, прицелване
   нагоре/надолу, zoom, люлеене, плашене, сесия с резултат),
   ГОРИВО (резервоари, бензиностанция, туба), РИБОЛОВ (въдици, стръв,
   кълване с тайминг, вадене с напрежение, улов по кг).
   Икономиката е затегната в константите на старите файлове (вж. README).
   ===================================================================== */

// ---------- ГОРИВО ----------
const FUEL = {
  price: 3,            // лв/литър на бензиностанцията
  canPrice: 25,        // туба 5 л (по-скъпо — за спешни случаи)
  canLiters: 5,
  cap: { car: 40, van: 55, scooter: 6, motor: 12 },
  usePerKm: { car: 5, van: 8, scooter: 1.6, motor: 2.6 }, // игрови мащаб: градът е ~0.64 км
  names: { car: 'Кола', van: 'Бус', scooter: 'Скутер', motor: 'Мотор', horseCart: 'Кон с каруца' },
};
const Fuel = {
  D() {
    if (!Save.data.v55) Save.data.v55 = { fuel: { car: 40, van: 55, scooter: 6, motor: 12 }, cans: 0, lowWarn: {}, rods: {}, bait: { worm: 0, corn: 0, lure: 0 }, fishCatch: [], stats: { fuelBought: 0, fuelUsed: 0, cansUsed: 0, fishCaught: 0, fishSoldKg: 0, fishSoldValue: 0, casts: 0 } };
    return Save.data.v55;
  },
  isFuelVehicle(v) { return !!FUEL.cap[v]; },
  cap(v) { return FUEL.cap[v] || 0; },
  level(v) { return this.isFuelVehicle(v) ? clamp(+this.D().fuel[v] || 0, 0, this.cap(v)) : 0; },
  hasFuel(v) { return !this.isFuelVehicle(v) || this.level(v) > 0.001; },
  pct(v) { return this.cap(v) ? this.level(v) / this.cap(v) : 1; },
  _emptyWarnT: 0,
  emptyWarn(v) {
    if (Game.time - this._emptyWarnT < 6) return;
    this._emptyWarnT = Game.time;
    SFX.play('deny');
    UI.toast('⛽ Резервоарът е ПРАЗЕН — ' + FUEL.names[v].toLowerCase() + ' не пали! Бензиностанцията е югоизток до автосалона (табела ⛽, маркер на миникартата). Слез с E и върви пеша или ползвай туба с гориво от раницата 🎒.', 5600, null, { priority: 3, group: 'fuel' });
  },
  // разход: според превозното средство, скоростта и газта; конят не ползва гориво
  consume(v, movedPx, speedRatio, gas) {
    if (!this.isFuelVehicle(v) || movedPx <= 0) return 0;
    const km = movedPx / 10000;
    const used = km * FUEL.usePerKm[v] * (0.65 + (speedRatio || 0) * 0.9) * (gas > 0 ? 1.15 : 0.55);
    const d = this.D();
    const before = this.level(v);
    d.fuel[v] = Math.max(0, before - used);
    d.stats.fuelUsed = Math.round((d.stats.fuelUsed + Math.min(used, before)) * 100) / 100;
    if (before > 0 && d.fuel[v] <= 0) {
      d.fuel[v] = 0;
      UI.toast('⛽ Горивото свърши! ' + FUEL.names[v] + ' спира по инерция. Бензиностанцията ⛽ е югоизток до автосалона; туба (5 л) се купува там и от магазина — ползва се от раницата 🎒.', 5600, null, { priority: 3, group: 'fuel' });
      SFX.play('fail');
    } else if (this.pct(v) <= 0.18 && !d.lowWarn[v]) {
      d.lowWarn[v] = true; // едно предупреждение, без спам; нулира се при зареждане
      UI.toast('⛽ Малко гориво: ' + this.level(v).toFixed(1) + '/' + this.cap(v) + ' л. Зареди на бензиностанцията югоизток (⛽ на миникартата), ' + FUEL.price + ' лв/литър.', 4600, null, { priority: 2, group: 'fuel' });
      SFX.play('alert');
    }
    return used;
  },
  refuel(v, liters) {
    if (!this.isFuelVehicle(v)) return { ok: false, msg: 'Конят не ползва гориво — той яде сено 🌾.' };
    const room = this.cap(v) - this.level(v);
    const want = liters === 'full' ? room : Math.min(+liters || 0, room);
    const qty = Math.round(want * 10) / 10;
    if (qty <= 0.05) return { ok: false, msg: 'Резервоарът на ' + FUEL.names[v].toLowerCase() + ' вече е пълен (' + this.cap(v) + ' л).' };
    const cost = Math.max(1, Math.round(qty * FUEL.price));
    if (Save.data.money < cost) return { ok: false, msg: 'Нямаш ' + cost + ' лв за ' + qty.toFixed(1) + ' л (' + FUEL.price + ' лв/литър). Зареди по-малко.' };
    Ledger.spend(cost, 'vehicles');
    const d = this.D();
    d.fuel[v] = Math.min(this.cap(v), this.level(v) + qty);
    if (this.pct(v) > 0.25) d.lowWarn[v] = false;
    d.stats.fuelBought = Math.round((d.stats.fuelBought + qty) * 10) / 10;
    SFX.play('pack'); Save.save(); UI.hud();
    return { ok: true, liters: qty, cost, msg: '⛽ Заредени ' + qty.toFixed(1) + ' л за ' + cost + ' лв. ' + FUEL.names[v] + ': ' + this.level(v).toFixed(1) + '/' + this.cap(v) + ' л.' };
  },
  buyCan() {
    if (Save.data.money < FUEL.canPrice) return { ok: false, msg: 'Тубата (' + FUEL.canLiters + ' л) струва ' + FUEL.canPrice + ' лв.' };
    Ledger.spend(FUEL.canPrice, 'vehicles');
    this.D().cans++;
    SFX.play('coin'); Save.save(); UI.hud();
    return { ok: true, msg: '🛢 Купена туба с ' + FUEL.canLiters + ' л гориво (имаш ' + this.D().cans + '). Ползва се от раницата 🎒 до превозното средство.' };
  },
  useCan(v) {
    const d = this.D();
    if (!this.isFuelVehicle(v)) return { ok: false, msg: 'Избери кола, бус, скутер или мотор.' };
    if (d.cans <= 0) return { ok: false, msg: 'Нямаш туба. Купува се на бензиностанцията ⛽ или в магазина (' + FUEL.canPrice + ' лв за ' + FUEL.canLiters + ' л).' };
    const room = this.cap(v) - this.level(v);
    if (room <= 0.05) return { ok: false, msg: 'Резервоарът вече е пълен — пази тубата за спешен случай.' };
    const qty = Math.min(FUEL.canLiters, room);
    d.cans--; d.fuel[v] = this.level(v) + qty; d.stats.cansUsed++;
    if (this.pct(v) > 0.25) d.lowWarn[v] = false;
    SFX.play('pack'); Save.save(); UI.hud();
    return { ok: true, liters: qty, msg: '🛢 Изсипа тубата: +' + qty.toFixed(1) + ' л в ' + FUEL.names[v].toLowerCase() + ' (' + this.level(v).toFixed(1) + '/' + this.cap(v) + ' л). Тръгвай към бензиностанцията ⛽.' };
  },
  ownedVehicles() { return ['car', 'van', 'scooter', 'motor'].filter(v => Save.data.owned[v]); },
};
UI.fuelStation = function () {
  this.openPanel('fuel', '⛽ Бензиностанция „Тошо Петрол“', body => {
    body.appendChild(el('p', 'muted', 'Гориво: <b>' + FUEL.price + ' лв/литър</b>. Паркирай до колонката и зареждай оттук (E). Туба ' + FUEL.canLiters + ' л = ' + FUEL.canPrice + ' лв — спасява, когато закъсаш далеч. Конят с каруцата не ползва гориво.'));
    const owned = Fuel.ownedVehicles();
    if (!owned.length) body.appendChild(el('p', '', 'Нямаш превозно средство с двигател. Скутер 400 лв / кола 900 лв / бус 1400 лв / мотор 1300 лв — магазинът и автосалонът 🏍 са наблизо.'));
    for (const v of owned) {
      const lvl = Fuel.level(v), cap = Fuel.cap(v), pct = Math.round(Fuel.pct(v) * 100);
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + (v === 'car' ? '🚗' : v === 'van' ? '🚐' : v === 'scooter' ? '🛵' : '🏍') + ' ' + FUEL.names[v] + (Game.driving === v ? ' (караш го)' : '') + '</b><small>Резервоар: ' + lvl.toFixed(1) + '/' + cap + ' л (' + pct + '%) · разход ~' + FUEL.usePerKm[v] + ' л/км</small>' + UI.bar(pct, pct <= 18 ? '#ef4444' : '#f59e0b')));
      const btns = el('div', 'row-wrap');
      [5, 10].forEach(n => btns.appendChild(UI.btn('+' + n + ' л · ' + n * FUEL.price + ' лв', 'small', () => { const r = Fuel.refuel(v, n); UI.toast(r.msg); UI.fuelStation(); }, lvl >= cap - 0.05)));
      btns.appendChild(UI.btn('⛽ До пълно · ' + Math.max(0, Math.round((cap - lvl) * FUEL.price)) + ' лв', 'primary small', () => { const r = Fuel.refuel(v, 'full'); UI.toast(r.msg); UI.fuelStation(); }, lvl >= cap - 0.05));
      row.appendChild(btns);
      body.appendChild(row);
    }
    const canRow = el('div', 'client');
    canRow.appendChild(el('div', '', '<b>🛢 Туба с гориво (' + FUEL.canLiters + ' л)</b><small>Имаш: ' + Fuel.D().cans + ' бр. Ползва се от раницата 🎒, когато закъсаш с празен резервоар.</small>'));
    canRow.appendChild(UI.btn('Купи туба · ' + FUEL.canPrice + ' лв', 'primary small', () => { const r = Fuel.buyCan(); UI.toast(r.msg); UI.fuelStation(); }, Save.data.money < FUEL.canPrice));
    body.appendChild(canRow);
    body.appendChild(el('p', 'small muted', 'Статистика: заредени ' + Fuel.D().stats.fuelBought + ' л · изгорени ' + Fuel.D().stats.fuelUsed + ' л · туби ползвани ' + Fuel.D().stats.cansUsed + '.'));
  });
};
// гориво в HUD-а при шофиране + индикатор върху километража
if (typeof UI.hud === 'function') {
  const _hud55 = UI.hud.bind(UI);
  UI.hud = function () {
    _hud55();
    const e = document.getElementById('hudDrive');
    if (e && Game.driving && Fuel.isFuelVehicle(Game.driving) && e.textContent.indexOf('⛽') < 0) {
      e.textContent += ' · ⛽ ' + Fuel.level(Game.driving).toFixed(1) + '/' + Fuel.cap(Game.driving) + ' л';
      e.classList.remove('hidden');
    }
  };
}
if (typeof V51 !== 'undefined' && V51.paintSpeedo) {
  const _speedo55 = V51.paintSpeedo.bind(V51);
  V51.paintSpeedo = function (dt) {
    _speedo55(dt);
    if (!Game.driving || !Fuel.isFuelVehicle(Game.driving)) return;
    const cv = document.getElementById('speedo');
    if (!cv || cv.classList.contains('hidden')) return;
    const x = cv.getContext('2d'), S = cv.width, pct = Fuel.pct(Game.driving);
    const w = S * 0.52, bx = (S - w) / 2, by = S - 20;
    x.fillStyle = 'rgba(10,15,26,0.85)'; rr(x, bx - 4, by - 13, w + 8, 30, 8); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.18)'; rr(x, bx, by, w, 8, 4); x.fill();
    x.fillStyle = pct <= 0.18 ? '#ef4444' : pct <= 0.4 ? '#f59e0b' : '#22c55e';
    if (pct > 0.01) { rr(x, bx, by, Math.max(8, w * pct), 8, 4); x.fill(); }
    x.fillStyle = pct <= 0.18 ? '#fca5a5' : '#e2e8f0';
    x.font = '800 12px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('⛽ ' + Fuel.level(Game.driving).toFixed(1) + '/' + Fuel.cap(Game.driving) + ' л', S / 2, by - 5);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  };
}

// ---------- ЛОВ 2.0: пълен редизайн върху данните от v5.4 ----------
// Какво не ставаше: мерникът беше заключен в центъра (без нагоре/надолу),
// животните бяха миниатюрни (врабче 3.5% от екрана) и бързи — попадането
// беше късмет. Сега: голям дивеч, плавно прицелване във всички посоки,
// zoom, люлеене според оръжието, естествено поведение и сесия с резултат.
(function () {
  Hunt.aimY = 0.55;        // вертикален център на погледа (0.15..0.9)
  Hunt.zoom = 1; Hunt.zoomTarget = 1;
  Hunt.swayT = 0; Hunt.flash = 0; Hunt.hitMark = 0; Hunt.particles = [];
  Hunt.session = null;
  const _start = Hunt.start.bind(Hunt), _stop = Hunt.stop.bind(Hunt);
  Hunt.start = function (weaponId) {
    const r = _start(weaponId);
    if (r.ok) {
      this.aimY = 0.55; this.zoom = 1; this.zoomTarget = 1; this.particles = []; this.flash = 0; this.hitMark = 0;
      this.session = { shots: 0, hits: 0, n: 0, kg: 0, value: 0 };
      this.msg = '🎯 Плъзгай, за да се прицелваш (и нагоре/надолу!). 🔭 = приближаване. Голям бутон 🔫 = изстрел.';
      this.msgT = 5; this.paintHud();
    }
    return r;
  };
  Hunt.stop = function () {
    const s = this.session;
    _stop();
    if (s && (s.shots || s.n)) {
      UI.toast('🦌 Край на лова: ' + s.n + ' уловени · ' + (Math.round(s.kg * 100) / 100) + ' кг · ~' + s.value + ' лв (' + s.hits + '/' + s.shots + ' попадения). Продай улова при бай Ловчо или бай Пушка — кг × цена/кг.', 5600, null, { priority: 2, group: 'hunt' });
    }
    this.session = null;
  };
  Hunt.spawn = function (spId, opts) {
    const w = this.weapon(this.weaponId) || WEAPONS[0];
    let sp = spId ? this.species(spId) : null;
    if (!sp) sp = weighted(this.poolFor(w).map(s => [s, s.w]));
    const o = opts || {};
    const dir = o.dir !== undefined ? o.dir : (Math.random() < 0.5 ? 1 : -1);
    const depth = sp.kind === 'bird' ? rand(0.75, 1.1) : rand(0.72, 1.18); // далеч = по-малко
    const a = {
      sp: sp.id,
      x: o.x !== undefined ? o.x : this.view + dir * -1.55,
      y: o.y !== undefined ? o.y : (sp.kind === 'bird' ? rand(0.2, 0.42) : 0.56 + depth * 0.22),
      vx: dir * sp.speed * 0.3 * rand(0.8, 1.15), // бавно и четливо, не светкавица
      vy: 0,
      scale: o.scale !== undefined ? o.scale : depth,
      flap: rand(6.28), state: 'alive', t: 0,
      mode: sp.kind === 'bird' ? 'fly' : (Math.random() < 0.45 ? 'graze' : 'walk'),
      modeT: rand(1.5, 4), alert: 0,
    };
    this.animals.push(a);
    return a;
  };
  Hunt.screenPos = function (a, W, H) {
    const sp = this.species(a.sp), z = this.zoom || 1;
    return {
      x: W / 2 + (a.x - this.view) * W * 0.6 * z,
      y: H / 2 + (a.y - this.aimY) * H * 0.98 * z,
      r: (0.055 + sp.size * 0.85) * a.scale * H * z, // голям, четлив дивеч
    };
  };
  Hunt.sway = function (W, H) {
    const w = this.weapon(this.weaponId);
    const amp = (1 - (w ? w.acc : 0.7)) * H * 0.045 / (this.zoom || 1);
    return { x: Math.sin(this.swayT * 1.35) * amp, y: Math.cos(this.swayT * 1.7) * amp * 0.7 };
  };
  Hunt.burst = function (x, y, col, n) {
    for (let i = 0; i < (n || 14); i++) this.particles.push({
      x, y, vx: rand(-1, 1), vy: rand(-1.2, 0.2), t: 0, life: rand(0.4, 0.9), col, s: rand(2, 5),
    });
  };
  Hunt.scare = function (a, hard) {
    if (a.state !== 'alive') return;
    const sp = this.species(a.sp);
    a.state = 'flee'; a.alert = 1;
    const dir = a.vx >= 0 ? 1 : -1;
    a.vx = dir * sp.speed * (hard ? 0.95 : 0.75);
    if (sp.kind === 'bird') a.vy = -0.22;
  };
  Hunt.fire = function () {
    if (!this.active) return { ok: false, msg: 'Не си на лов.' };
    const w = this.weapon(this.weaponId), d = this.D();
    if (this.reloadT > 0) return { ok: false, msg: 'Презарежда…' };
    if ((this.mag[w.id] || 0) <= 0) {
      this.msg = 'Празно! ↻ за презареждане' + (d.ammo[w.ammo] > 0 ? '.' : ' — но нямаш боеприпаси, купи от бай Пушка.');
      this.msgT = 2.5; SFX.play('click'); this.paintHud();
      return { ok: false, msg: this.msg };
    }
    this.mag[w.id]--; d.stats.shots++;
    if (this.session) this.session.shots++;
    this.recoil = 1; this.flash = 1;
    SFX.play(w.cls === 'air' ? 'airshot' : 'shot');
    if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(w.cls === 'air' ? 25 : 70); } catch (e) { } }
    const W = 1000, H = 600, sw = this.sway(W, H);
    const cx = W / 2 + sw.x, cy = H / 2 + sw.y;
    let best = null, bestD = 1e9;
    for (const a of this.animals) {
      if (a.state !== 'alive') continue;
      const p = this.screenPos(a, W, H);
      const distC = Math.hypot(p.x - cx, p.y - cy);
      if (distC < bestD) { bestD = distC; best = { a, p }; }
    }
    let result;
    if (best && bestD <= best.p.r * (0.95 + w.acc * 0.55)) {
      const sp = this.species(best.a.sp);
      if (w.power < sp.need) {
        this.scare(best.a, true);
        this.burst(best.p.x / W, best.p.y / H, '#d9c7a8', 8);
        this.msg = '🚫 ' + w.n + ' е твърде слаба за ' + sp.n.toLowerCase() + ' — само го изплаши. Трябва ' + (sp.need >= 8 ? 'карабина .308' : sp.need >= 4 ? 'ловна пушка/карабина (курс!)' : 'по-силна въздушна') + '.';
        this.msgT = 3;
        result = { ok: false, wrongWeapon: true, msg: this.msg };
      } else {
        best.a.state = 'hit'; best.a.t = 0;
        d.stats.hits++; this.hitMark = 1;
        const item = this.addCatch(sp.id);
        if (this.session) { this.session.hits++; this.session.n++; this.session.kg += item.kg; this.session.value += item.value; }
        this.burst(best.p.x / W, best.p.y / H, sp.kind === 'bird' ? '#f8fafc' : '#d9a05b', 18);
        SFX.play('coin');
        this.msg = sp.icon + ' ПОПАДЕНИЕ! ' + sp.n + ': ' + item.kg + ' кг × ' + item.price + ' лв/кг = ' + item.value + ' лв (в раницата)';
        this.msgT = 3.2;
        result = { ok: true, catch: item, msg: this.msg };
      }
    } else {
      let scared = 0;
      for (const a of this.animals) {
        if (a.state !== 'alive') continue;
        const p = this.screenPos(a, W, H);
        if (Math.hypot(p.x - cx, p.y - cy) <= Math.max(p.r * 3.2, 240)) { this.scare(a, false); scared++; }
      }
      this.burst(cx / W, cy / H, '#a8a29e', 6);
      this.msg = '💨 Мимо!' + (scared ? ' Изплаши ' + scared + ' животн' + (scared === 1 ? 'о' : 'и') + ' — бягат!' : ' Нищо нямаше в мерника.');
      this.msgT = 1.8;
      result = { ok: false, msg: this.msg };
    }
    if ((this.mag[w.id] || 0) <= 0 && d.ammo[w.ammo] > 0) this.reload(true);
    Save.save(); this.paintHud();
    return result;
  };
  Hunt.tick = function (dt) {
    if (!this.active) return;
    const look = (this.keys.ArrowRight || this.keys.KeyD ? 1 : 0) - (this.keys.ArrowLeft || this.keys.KeyA ? 1 : 0);
    const lookY = (this.keys.ArrowDown || this.keys.KeyS ? 1 : 0) - (this.keys.ArrowUp || this.keys.KeyW ? 1 : 0);
    const panSpeed = 1.05 / (this.zoom || 1);
    this.view = clamp(this.view + look * dt * panSpeed, -1.7, 1.7);
    this.aimY = clamp(this.aimY + lookY * dt * 0.55 / (this.zoom || 1), 0.12, 0.92);
    this.zoomTarget = (this.keys.ShiftLeft || this.keys.ShiftRight || this._zoomHold) ? ((this.weapon(this.weaponId) || {}).cls === 'carbine' ? 2.6 : 1.9) : 1;
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt * 7);
    this.swayT += dt;
    if (this.reloadT > 0) this.reloadT -= dt;
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 4.5);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 9);
    if (this.hitMark > 0) this.hitMark = Math.max(0, this.hitMark - dt * 2.2);
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) { this.msg = ''; this.paintHud(); } }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = rand(1.4, 2.8);
      if (this.animals.filter(a => a.state === 'alive').length < 4) this.spawn();
    }
    for (const a of this.animals) {
      const sp = this.species(a.sp);
      a.flap += dt * (a.state === 'flee' ? 16 : 9);
      if (a.state === 'hit') { a.t += dt; a.y += dt * 0.3; a.x += a.vx * dt * 0.3; continue; }
      a.modeT -= dt;
      if (a.state === 'alive' && sp.kind === 'game') {
        if (a.modeT <= 0) { a.mode = a.mode === 'graze' ? 'walk' : 'graze'; a.modeT = rand(2, 5); if (a.mode === 'walk' && Math.random() < 0.3) a.vx *= -1; }
        if (a.mode === 'graze') a.x += a.vx * dt * 0.06;
        else a.x += a.vx * dt;
      } else {
        a.x += a.vx * dt;
        if (sp.kind === 'bird') {
          a.y += (a.vy || 0) * dt + Math.sin(a.flap * 0.55) * dt * 0.035;
          if (a.state === 'alive') a.vy = clamp((a.vy || 0) + Math.sin(this.swayT * 0.7 + a.flap) * dt * 0.05, -0.06, 0.06);
          a.y = clamp(a.y, 0.08, 0.6);
        }
      }
    }
    for (const p of this.particles) { p.t += dt; p.x += p.vx * dt * 0.12; p.y += p.vy * dt * 0.12; p.vy += dt * 0.55; }
    this.particles = this.particles.filter(p => p.t < p.life);
    this.animals = this.animals.filter(a =>
      (a.state !== 'hit' || a.t < 0.8) && a.x > this.view - 2.8 && a.x < this.view + 2.8 && a.y < 1.1);
  };
  Hunt.draw = function () {
    const dom = this._dom; if (!dom) return;
    const cv = dom.canvas, ctx = cv.getContext('2d');
    const W = cv.width = cv.clientWidth || innerWidth, H = cv.height = cv.clientHeight || innerHeight;
    const z = this.zoom || 1, night = typeof Render !== 'undefined' ? Render.nightAmount() : 0;
    const horizon = H / 2 + (0.58 - this.aimY) * H * 0.98 * z;
    // небе според часа
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
    if (night > 0.6) { sky.addColorStop(0, '#0b1026'); sky.addColorStop(1, '#27355c'); }
    else if (night > 0.15) { sky.addColorStop(0, '#5b7fb8'); sky.addColorStop(1, '#f2c48d'); }
    else { sky.addColorStop(0, '#6ec1e8'); sky.addColorStop(0.7, '#bfe8f2'); sky.addColorStop(1, '#e8f6df'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, Math.max(0, horizon));
    // слънце/луна + облаци
    const sunX = W * 0.8 - this.view * W * 0.06 * z, sunY = H * 0.16 - (this.aimY - 0.55) * H * 0.4;
    ctx.fillStyle = night > 0.6 ? '#e8ecf5' : '#fff3b0';
    ctx.beginPath(); ctx.arc(sunX, sunY, H * 0.04, 0, 6.29); ctx.fill();
    ctx.fillStyle = night > 0.6 ? 'rgba(200,210,235,0.25)' : 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const cxp = ((i * 0.27 + 0.08 - this.view * 0.05) % 1.2) * W, cyp = H * (0.08 + (i % 3) * 0.07) - (this.aimY - 0.55) * H * 0.3;
      ctx.beginPath(); ctx.ellipse(cxp, cyp, H * 0.09, H * 0.026, 0, 0, 6.29); ctx.ellipse(cxp + H * 0.05, cyp - H * 0.018, H * 0.06, H * 0.022, 0, 0, 6.29); ctx.fill();
    }
    // планини + слоеве гора (паралакс)
    ctx.fillStyle = night > 0.5 ? '#2c3a4a' : '#9db8a4';
    ctx.beginPath(); ctx.moveTo(0, horizon);
    for (let i = 0; i <= 8; i++) ctx.lineTo(i * W / 8 - (this.view * W * 0.05 * z % (W / 8)), horizon - H * (0.1 + (i % 2) * 0.07) * z);
    ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
    const treeRow = (par, baseY, size, col, trunk) => {
      const step = size * 1.05, off = -(this.view * W * par * z % step);
      for (let x = off - step; x < W + step; x += step) {
        const idx = Math.round((x + this.view * W * par * z) / step);
        const h = size * (0.82 + ((idx * 37) % 10 + 10) % 10 / 26);
        ctx.fillStyle = trunk; ctx.fillRect(x + step / 2 - size * 0.035, baseY - h * 0.16, size * 0.07, h * 0.18);
        ctx.fillStyle = col;
        for (let layer = 0; layer < 3; layer++) {
          const ly = baseY - h * (0.12 + layer * 0.27), lw = step * (0.52 - layer * 0.11);
          ctx.beginPath(); ctx.moveTo(x + step / 2 - lw, ly); ctx.lineTo(x + step / 2, ly - h * 0.42); ctx.lineTo(x + step / 2 + lw, ly); ctx.closePath(); ctx.fill();
        }
      }
    };
    treeRow(0.16, horizon + H * 0.015, H * 0.24 * z, night > 0.5 ? '#23402e' : '#6d9a6a', '#5a4632');
    // поляна с дълбочина: ивици трева, пътека, цветя
    const meadow = ctx.createLinearGradient(0, horizon, 0, H);
    if (night > 0.5) { meadow.addColorStop(0, '#274a2e'); meadow.addColorStop(1, '#16281a'); }
    else { meadow.addColorStop(0, '#8fce62'); meadow.addColorStop(0.45, '#67b04a'); meadow.addColorStop(1, '#3f7d33'); }
    ctx.fillStyle = meadow; ctx.fillRect(0, horizon, W, H - horizon);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 6; i++) { const yy = horizon + (H - horizon) * (i / 6); ctx.fillRect(0, yy, W, Math.max(2, (H - horizon) * 0.03)); }
    treeRow(0.42, horizon + H * 0.07 * z, H * 0.36 * z, night > 0.5 ? '#1d3524' : '#47824a', '#4a3826');
    // трева и цветя отпред
    ctx.strokeStyle = night > 0.5 ? '#2f5a36' : '#57a047'; ctx.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const gx = ((i * 137.5 - this.view * W * 0.8 * z) % (W + 40) + W + 40) % (W + 40) - 20;
      const gy = horizon + (H - horizon) * (0.35 + ((i * 53) % 60) / 100);
      const gh = H * 0.02 * (0.6 + ((i * 29) % 10) / 12) * z;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 3, gy - gh * 0.6, gx + Math.sin(this.swayT * 2 + i) * 4, gy - gh); ctx.stroke();
      if (i % 7 === 0) { ctx.fillStyle = ['#fda4af', '#fde68a', '#fff'][i % 3]; ctx.beginPath(); ctx.arc(gx, gy - gh, 3, 0, 6.29); ctx.fill(); }
    }
    // мъгла на хоризонта
    const fog = ctx.createLinearGradient(0, horizon - H * 0.05, 0, horizon + H * 0.09);
    fog.addColorStop(0, 'rgba(255,255,255,0)'); fog.addColorStop(0.5, 'rgba(255,255,255,' + (night > 0.5 ? 0.1 : 0.22) + ')'); fog.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fog; ctx.fillRect(0, horizon - H * 0.05, W, H * 0.14);
    // животни (далечните първо), със сянка и етикет при zoom/близо
    const sorted = this.animals.slice().sort((a, b) => a.y - b.y);
    for (const a of sorted) {
      const p = this.screenPos(a, W, H);
      if (p.x < -p.r * 2.4 || p.x > W + p.r * 2.4 || p.y < -p.r * 2 || p.y > H + p.r * 2) continue;
      this.drawAnimal(ctx, a, p.x, p.y, p.r);
      if (a.state === 'alive' && z > 1.35) {
        const sp = this.species(a.sp);
        ctx.font = '800 ' + Math.max(12, H * 0.022) + 'px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10,20,12,0.72)';
        const label = sp.icon + ' ' + sp.n + ' · ~' + Math.round(sp.kg * sp.price) + ' лв';
        const tw = ctx.measureText(label).width + 16;
        rr(ctx, p.x - tw / 2, p.y - p.r * 1.55 - 24, tw, 22, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(label, p.x, p.y - p.r * 1.55 - 8); ctx.textAlign = 'left';
      }
    }
    treeRow(0.85, H + H * 0.1, H * 0.5 * z, night > 0.5 ? '#14261a' : '#2f6a38', '#3a2c1e');
    // частици (пера/прах)
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.s, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (night > 0.25) { ctx.fillStyle = 'rgba(8,12,34,' + (night * 0.34) + ')'; ctx.fillRect(0, 0, W, H); }
    // пушка (first person) + дулен пламък + откат
    const w = this.weapon(this.weaponId), sw = this.sway(W, H);
    ctx.save();
    ctx.translate(W / 2 + sw.x * 0.35, H + this.recoil * H * 0.035);
    ctx.rotate(-0.05 - this.recoil * 0.06);
    const gl = H * (z > 1.3 ? 0.42 : 0.52);
    ctx.fillStyle = '#4a2f1a';
    ctx.beginPath(); ctx.moveTo(-H * 0.055, 0); ctx.lineTo(-H * 0.014, -gl * 0.62); ctx.lineTo(H * 0.014, -gl * 0.62); ctx.lineTo(H * 0.075, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4426'; ctx.fillRect(-H * 0.02, -gl * 0.62, H * 0.04, gl * 0.14);
    ctx.fillStyle = '#23232b'; ctx.fillRect(-H * 0.009, -gl, H * 0.018, gl * 0.42);
    if (w && w.cls === 'carbine') { ctx.fillStyle = '#111827'; rr(ctx, -H * 0.024, -gl * 0.8, H * 0.048, H * 0.04, 5); ctx.fill(); ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -gl * 0.8 + H * 0.02, H * 0.011, 0, 6.29); ctx.fill(); }
    if (this.flash > 0.25) {
      ctx.fillStyle = 'rgba(255,190,60,' + this.flash + ')';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const ang = i / 8 * 6.29, rad = H * 0.05 * this.flash * (i % 2 ? 0.45 : 1); ctx.lineTo(Math.cos(ang) * rad, -gl + Math.sin(ang) * rad); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // мерник с люлеене (център + sway); при zoom — оптика с винетка
    if (z > 1.3) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.46, 0, 6.29, true); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.46, 0, 6.29); ctx.stroke();
    }
    const cx = W / 2 + sw.x, cy = H / 2 + sw.y, R = Math.max(18, H * 0.038);
    ctx.strokeStyle = 'rgba(12,24,14,0.92)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.29); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.9, cy); ctx.lineTo(cx - R * 0.45, cy);
    ctx.moveTo(cx + R * 0.45, cy); ctx.lineTo(cx + R * 1.9, cy);
    ctx.moveTo(cx, cy - R * 1.9); ctx.lineTo(cx, cy - R * 0.45);
    ctx.moveTo(cx, cy + R * 0.45); ctx.lineTo(cx, cy + R * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, 6.29); ctx.fill();
    if (this.hitMark > 0) {
      ctx.strokeStyle = 'rgba(220,38,38,' + this.hitMark + ')'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const m = R * 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - m, cy - m); ctx.lineTo(cx - m * 0.35, cy - m * 0.35);
      ctx.moveTo(cx + m, cy - m); ctx.lineTo(cx + m * 0.35, cy - m * 0.35);
      ctx.moveTo(cx - m, cy + m); ctx.lineTo(cx - m * 0.35, cy + m * 0.35);
      ctx.moveTo(cx + m, cy + m); ctx.lineTo(cx + m * 0.35, cy + m * 0.35);
      ctx.stroke();
    }
    if (this.reloadT > 0) {
      ctx.fillStyle = 'rgba(15,23,42,0.78)'; rr(ctx, cx - 76, cy + R + 14, 152, 24, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Презарежда…', cx, cy + R + 30); ctx.textAlign = 'left';
    }
  };
  // паша: главата слиза надолу; бягане: по-голям размах на краката
  const _drawAnimal = Hunt.drawAnimal.bind(Hunt);
  Hunt.drawAnimal = function (ctx, a, x, y, r) {
    _drawAnimal(ctx, a, x, y, r);
    if (a.mode === 'graze' && a.state === 'alive') {
      const sp = this.species(a.sp), dir = a.vx >= 0 ? 1 : -1;
      ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
      ctx.fillStyle = sp.col;
      ctx.beginPath(); ctx.ellipse(r * 1.05, r * 0.42, r * 0.3, r * 0.2, 0.5, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#3f7d33'; ctx.fillRect(r * 1.18, r * 0.55, r * 0.16, r * 0.12);
      ctx.restore();
    }
  };
  // нови контроли: плъзгане във всички посоки, zoom бутон, големи бутони
  Hunt.ensureDom = function () {
    if (this._dom && this._dom.v55) { this._dom.root.classList.remove('hidden'); return this._dom; }
    if (this._dom) { this._dom.root.remove(); this._dom = null; }
    const root = el('div', 'hunt hidden'); root.id = 'hunt';
    const canvas = document.createElement('canvas'); canvas.className = 'hunt-canvas';
    const top = el('div', 'hunt-top');
    const info = el('div', 'hunt-info');
    const msg = el('div', 'hunt-msg');
    const weapons = el('div', 'hunt-weapons');
    const controls = el('div', 'hunt-controls');
    const mkBtn = (label, cls, down, up) => {
      const b = el('button', 'hunt-btn ' + (cls || ''), label);
      b.setAttribute('aria-label', label.replace(/<[^>]*>/g, ''));
      b.addEventListener('pointerdown', e => { e.preventDefault(); down(); });
      if (up) { b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); }
      return b;
    };
    const left = mkBtn('◀', 'look', () => { this.keys.ArrowLeft = true; }, () => { this.keys.ArrowLeft = false; });
    const right = mkBtn('▶', 'look', () => { this.keys.ArrowRight = true; }, () => { this.keys.ArrowRight = false; });
    const zoom = mkBtn('🔭', 'zoom', () => { this._zoomHold = true; }, () => { this._zoomHold = false; });
    const fire = mkBtn('🔫 ОГЪН', 'fire', () => this.fire());
    const reload = mkBtn('↻', '', () => this.reload());
    const exit = mkBtn('✕', 'exit', () => this.stop());
    controls.append(left, zoom, fire, right, reload, exit);
    top.append(info, weapons);
    root.append(canvas, top, msg, controls);
    document.body.appendChild(root);
    let drag = null;
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: Date.now(), view: this.view, aimY: this.aimY, moved: false }; });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) > 7 || Math.abs(dy) > 7) drag.moved = true;
      if (drag.moved) {
        this.view = clamp(drag.view - dx / Math.max(220, innerWidth) * 1.7 / (this.zoom || 1), -1.7, 1.7);
        this.aimY = clamp(drag.aimY - dy / Math.max(220, innerHeight) * 0.85 / (this.zoom || 1), 0.12, 0.92);
      }
    });
    canvas.addEventListener('pointerup', () => {
      if (drag && !drag.moved && Date.now() - drag.t < 300) this.fire();
      drag = null;
    });
    document.addEventListener('keydown', e => {
      if (!this.active) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      this.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'Enter') this.fire();
      if (e.code === 'KeyR') this.reload();
      if (e.code === 'KeyZ') this._zoomHold = !this._zoomHold;
      if (e.code === 'Escape') this.stop();
    }, true);
    document.addEventListener('keyup', e => { this.keys[e.code] = false; }, true);
    this._dom = { root, canvas, info, msg, weapons, v55: true };
    root.classList.remove('hidden');
    return this._dom;
  };
  const _paintHud = Hunt.paintHud.bind(Hunt);
  Hunt.paintHud = function () {
    _paintHud();
    if (!this._dom || !this.session) return;
    const s = this.session;
    this._dom.info.innerHTML += '<span>🎯 Сесия: ' + s.n + ' улов · ' + (Math.round(s.kg * 100) / 100) + ' кг · ~' + s.value + ' лв · ' + s.hits + '/' + s.shots + ' попадения</span>';
  };
})();

// ---------- РИБОЛОВ ----------
const RODS = [
  { id: 'bamboo', icon: '🎋', n: 'Бамбукова въдица', price: 120, power: 1, desc: 'Евтин старт. Дребна и средна риба, по-тясна зона за напрежение.' },
  { id: 'carbon', icon: '🎣', n: 'Карбонова въдица „ТошоСпининг“', price: 380, power: 2, desc: 'По-далечно замятане, по-широка зона, взима щука и сом.' },
  { id: 'pro', icon: '🏆', n: 'Профи въдица „Бос“', price: 900, power: 3, desc: 'За трофеи: голям сом и рядка есетра. Най-лесно вадене.' },
];
const BAITS = {
  worm: { icon: '🪱', n: 'Червейчета', pack: 10, price: 12, rare: 1, bite: 1 },
  corn: { icon: '🌽', n: 'Царевица', pack: 10, price: 18, rare: 1.25, bite: 0.9 },
  lure: { icon: '✨', n: 'Блесна (примамка)', pack: 5, price: 45, rare: 2.1, bite: 0.8 },
};
const FISH = [
  { id: 'ukley', n: 'Уклей', icon: '🐟', kg: 0.08, price: 30, w: 9, need: 1, fight: 0.5 },
  { id: 'karakuda', n: 'Каракуда', icon: '🐠', kg: 0.4, price: 18, w: 10, need: 1, fight: 0.7 },
  { id: 'kostur', n: 'Костур', icon: '🐟', kg: 0.35, price: 26, w: 8, need: 1, fight: 0.9 },
  { id: 'lin', n: 'Лин', icon: '🐠', kg: 1.0, price: 28, w: 5, need: 1, fight: 1.0 },
  { id: 'sharan', n: 'Шаран', icon: '🐡', kg: 2.2, price: 22, w: 7, need: 1, fight: 1.25 },
  { id: 'pastarva', n: 'Пъстърва', icon: '🐟', kg: 0.6, price: 48, w: 4, need: 2, fight: 1.35 },
  { id: 'tolstolob', n: 'Толстолоб', icon: '🐡', kg: 5, price: 16, w: 4, need: 2, fight: 1.4 },
  { id: 'shchuka', n: 'Щука', icon: '🦈', kg: 2.8, price: 34, w: 4, need: 2, fight: 1.6 },
  { id: 'som', n: 'Сом', icon: '🐋', kg: 6, price: 30, w: 3, need: 2, fight: 1.8 },
  { id: 'esetra', n: 'Есетра (трофей!)', icon: '👑', kg: 12, price: 60, w: 1, need: 3, fight: 2.1 },
];
const Fishing = {
  active: false, state: 'idle', rodId: null, baitId: 'worm',
  biteIn: 0, biteWindow: 0, nibbleT: 0, fish: null,
  progress: 0, tension: 0, surge: 0, surgeT: 0, holding: false,
  msg: '', msgT: 0, t: 0, session: null, _dom: null, _raf: 0, _last: 0, ripples: [],
  D() { return Fuel.D(); },
  rod(id) { return RODS.find(r => r.id === id) || null; },
  species(id) { return FISH.find(f => f.id === id) || null; },
  ownedRods() { const d = this.D(); return RODS.filter(r => d.rods[r.id]); },
  buyRod(id) {
    const r = this.rod(id), d = this.D();
    if (!r) return { ok: false, msg: 'Няма такава въдица.' };
    if (d.rods[id]) return { ok: false, msg: 'Вече имаш ' + r.n + '.' };
    if (Save.data.money < r.price) return { ok: false, msg: 'Нямаш ' + r.price + ' лв за ' + r.n + '.' };
    Ledger.spend(r.price, 'shop'); d.rods[id] = true;
    if (!d.bait.worm) d.bait.worm += 10;
    SFX.play('coin'); Save.save(); UI.hud();
    return { ok: true, msg: 'Купено: ' + r.icon + ' ' + r.n + ' (+10 червейчета, ако нямаше). Езерото е в гората, табела 🎣 РИБОЛОВ.' };
  },
  buyBait(id) {
    const b = BAITS[id], d = this.D();
    if (!b) return { ok: false, msg: 'Няма такава стръв.' };
    if (Save.data.money < b.price) return { ok: false, msg: 'Нямаш ' + b.price + ' лв.' };
    Ledger.spend(b.price, 'shop'); d.bait[id] += b.pack;
    SFX.play('coin'); Save.save(); UI.hud();
    return { ok: true, msg: 'Купено: ' + b.icon + ' ' + b.n + ' ×' + b.pack + ' (имаш ' + d.bait[id] + ').' };
  },
  catchList() { return this.D().fishCatch; },
  catchValue() { return this.catchList().reduce((a, c) => a + c.value, 0); },
  catchKg() { return Math.round(this.catchList().reduce((a, c) => a + c.kg, 0) * 100) / 100; },
  addCatch(spId, kgOverride) {
    const sp = this.species(spId), d = this.D();
    if (!sp) return null;
    const kg = kgOverride !== undefined ? kgOverride : Math.max(0.02, Math.round(sp.kg * rand(0.75, 1.45) * 100) / 100);
    const item = { sp: spId, kg, price: sp.price, value: Math.max(1, Math.round(kg * sp.price)), day: Game.day };
    d.fishCatch.push(item); d.stats.fishCaught++;
    Save.save();
    return item;
  },
  sellFish(index) {
    const d = this.D();
    if (!d.fishCatch.length) return { ok: false, n: 0, kg: 0, sum: 0, msg: 'Нямаш риба за продажба. Езерото е в гората (🎣).' };
    let items;
    if (index === undefined || index === null) { items = d.fishCatch.slice(); d.fishCatch = []; }
    else {
      if (!d.fishCatch[index]) return { ok: false, n: 0, kg: 0, sum: 0, msg: 'Няма такава риба.' };
      items = [d.fishCatch.splice(index, 1)[0]];
    }
    const kg = Math.round(items.reduce((a, c) => a + c.kg, 0) * 100) / 100;
    const sum = items.reduce((a, c) => a + c.value, 0);
    d.stats.fishSoldKg = Math.round((d.stats.fishSoldKg + kg) * 100) / 100;
    d.stats.fishSoldValue += sum;
    Ledger.earn(sum, 'farm');
    SFX.play('coin'); Save.save(); UI.hud();
    return { ok: true, n: items.length, kg, sum, msg: 'Продадена риба: ' + items.length + ' бр., ' + kg + ' кг = +' + sum + ' лв.' };
  },
  pickFish() {
    const rod = this.rod(this.rodId) || RODS[0], bait = BAITS[this.baitId] || BAITS.worm;
    const pool = FISH.filter(f => f.need <= rod.power + 1).map(f => [f, f.w * (f.need >= 2 ? bait.rare : 1)]);
    return weighted(pool);
  },
  start(rodId, baitId) {
    const owned = this.ownedRods();
    if (!owned.length) return { ok: false, msg: 'Нямаш въдица. Бамбуковата е 120 лв при щанда на езерото в гората (🎣) или в магазина за оръжия.' };
    this.rodId = this.rod(rodId) && this.D().rods[rodId] ? rodId : owned[owned.length - 1].id;
    if (baitId && BAITS[baitId]) this.baitId = baitId;
    if (!this.D().bait[this.baitId]) { const alt = Object.keys(BAITS).find(k => this.D().bait[k] > 0); if (alt) this.baitId = alt; }
    this.active = true; this.state = 'idle'; this.fish = null; this.holding = false;
    this.session = { casts: 0, n: 0, kg: 0, value: 0, escaped: 0 };
    this.msg = '🎣 Натисни ЗАМЯТАНЕ. Гледай плувката: когато потъне и пише КЪЛВЕ — натисни веднага!';
    this.msgT = 6;
    Game.state = 'ui';
    if (typeof Notify !== 'undefined') Notify.setHold(true);
    this.ensureDom(); this.paintHud();
    this._last = performance.now();
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this._raf);
    const loop = now => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - this._last) / 1000 || 0.016);
      this._last = now;
      this.tick(dt, this.holding);
      this.draw();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
    return { ok: true, msg: 'Риболов с ' + this.rod(this.rodId).n };
  },
  stop() {
    if (!this.active) return;
    this.active = false;
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this._raf);
    if (this._dom) this._dom.root.classList.add('hidden');
    if (typeof Notify !== 'undefined') Notify.setHold(false);
    if (Game.state === 'ui') Game.state = 'play';
    const s = this.session;
    if (s && (s.casts || s.n)) UI.toast('🎣 Край на риболова: ' + s.n + ' риби · ' + (Math.round(s.kg * 100) / 100) + ' кг · ~' + s.value + ' лв' + (s.escaped ? ' · измъкнали се: ' + s.escaped : '') + '. Продай при щанда на езерото — кг × цена/кг.', 5600, null, { priority: 2, group: 'fish' });
    this.session = null;
    Save.save(); UI.hud();
  },
  cast() {
    if (!this.active || this.state !== 'idle') return { ok: false, msg: 'Първо приключи това замятане.' };
    const d = this.D();
    if (!d.bait[this.baitId]) {
      const alt = Object.keys(BAITS).find(k => d.bait[k] > 0);
      if (!alt) { this.msg = 'Нямаш стръв! Купи червейчета/царевица/блесна от щанда (✕ Изход).'; this.msgT = 3.5; this.paintHud(); return { ok: false, msg: this.msg }; }
      this.baitId = alt;
    }
    d.bait[this.baitId]--; d.stats.casts++;
    if (this.session) this.session.casts++;
    const bait = BAITS[this.baitId];
    this.state = 'wait';
    this.biteIn = rand(2.2, 6.5) * bait.bite;
    this.nibbleT = rand(0.8, 1.8);
    this.fish = null; this.progress = 0; this.tension = 0;
    SFX.play('splash');
    this.msg = '🎣 Замятане! Чакай… гледай плувката и кръговете.';
    this.msgT = 3;
    Save.save(); this.paintHud();
    return { ok: true, msg: this.msg };
  },
  // натискане на големия бутон: замятане / засичане / вадене (задържане)
  press() {
    if (this.state === 'idle') return this.cast();
    if (this.state === 'wait') {
      this.state = 'idle';
      this.msg = '😬 Подрани! Изтегли празно — чакай плувката да потъне и надписа КЪЛВЕ.';
      this.msgT = 2.6; SFX.play('whoosh'); this.paintHud();
      return { ok: false, early: true, msg: this.msg };
    }
    if (this.state === 'bite') return this.hook();
    return { ok: false, msg: 'Дръж бутона, за да навиваш!' };
  },
  hook() {
    if (this.state !== 'bite' || !this.fish) return { ok: false, msg: 'Няма кълване.' };
    const rod = this.rod(this.rodId);
    this.state = 'reel';
    this.progress = 0.22; this.tension = 0.35;
    this.surge = 0; this.surgeT = rand(0.9, 1.8);
    SFX.play('splash');
    if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(50); } catch (e) { } }
    this.msg = '🐟 Закачи се! ДРЪЖ бутона за навиване, ПУСКАЙ, когато напрежението е в червено!';
    this.msgT = 3.4; this.paintHud();
    return { ok: true, fish: this.fish, msg: this.msg };
  },
  escape(reason) {
    if (this.session) this.session.escaped++;
    this.state = 'idle'; this.fish = null; this.holding = false;
    this.msg = reason;
    this.msgT = 3.2; SFX.play('fail'); this.paintHud();
    return { ok: false, escaped: true, msg: reason };
  },
  caught() {
    const sp = this.fish;
    const item = this.addCatch(sp.id);
    if (this.session) { this.session.n++; this.session.kg += item.kg; this.session.value += item.value; }
    this.state = 'idle'; this.fish = null; this.holding = false;
    SFX.play(sp.need >= 3 ? 'ur' : 'coin');
    if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate([40, 40, 80]); } catch (e) { } }
    this.msg = sp.icon + ' ' + sp.n + ': ' + item.kg + ' кг × ' + item.price + ' лв/кг = ' + item.value + ' лв (в раницата)';
    this.msgT = 3.6; this.paintHud();
    return { ok: true, catch: item, msg: this.msg };
  },
  tick(dt, holding) {
    if (!this.active) return;
    this.t += dt;
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) { this.msg = ''; this.paintHud(); } }
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter(r => r.t < 1.4);
    if (this.state === 'wait') {
      this.biteIn -= dt; this.nibbleT -= dt;
      if (this.nibbleT <= 0) { // признаци: кръгове и подръпване на плувката
        this.nibbleT = rand(0.7, 1.6);
        this.ripples.push({ t: 0, big: false });
        if (Math.random() < 0.4) SFX.play('pop');
      }
      if (this.biteIn <= 0) {
        this.state = 'bite';
        this.fish = this.pickFish();
        const rod = this.rod(this.rodId);
        this.biteWindow = 0.85 + rod.power * 0.18;
        this.ripples.push({ t: 0, big: true });
        SFX.play('splash');
        if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { } }
        this.msg = '❗ КЪЛВЕ! Натисни бутона СЕГА!';
        this.msgT = this.biteWindow + 0.4;
        this.paintHud();
      }
    } else if (this.state === 'bite') {
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) this.escape('💨 Закъсня — рибата изяде стръвта и избяга. Замятай пак!');
    } else if (this.state === 'reel' && this.fish) {
      const rod = this.rod(this.rodId), sp = this.fish;
      this.surgeT -= dt;
      if (this.surgeT <= 0) { this.surge = rand(0.5, 0.9); this.surgeT = rand(1.2, 2.4); this.ripples.push({ t: 0, big: true }); }
      if (this.surge > 0) this.surge -= dt;
      const surging = this.surge > 0;
      if (holding) {
        this.progress += dt * (0.13 + rod.power * 0.035) * (surging ? 0.45 : 1);
        this.tension += dt * (0.34 + sp.fight * 0.22) * (surging ? 1.9 : 1) / (0.75 + rod.power * 0.25);
        if (Math.random() < dt * 9) SFX.play('reel');
      } else {
        this.tension -= dt * 0.85;
        this.progress -= dt * (surging ? 0.075 : 0.028) * sp.fight;
      }
      this.tension = clamp(this.tension, 0, 1.15);
      this.progress = clamp(this.progress, 0, 1);
      if (this.tension >= 1) { this.escape('💥 Влакното се скъса! Напрежението беше в червено твърде дълго — пускай бутона при рипане.'); return; }
      if (this.progress <= 0.02) { this.escape('💨 Рибата се измъкна — навивай по-смело, когато напрежението е зелено.'); return; }
      if (this.progress >= 1) { this.caught(); return; }
    }
  },
  draw() {
    const dom = this._dom; if (!dom) return;
    const cv = dom.canvas, ctx = cv.getContext('2d');
    const W = cv.width = cv.clientWidth || innerWidth, H = cv.height = cv.clientHeight || innerHeight;
    const night = typeof Render !== 'undefined' ? Render.nightAmount() : 0;
    const horizon = H * 0.34;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    if (night > 0.6) { sky.addColorStop(0, '#0b1026'); sky.addColorStop(1, '#27355c'); }
    else if (night > 0.15) { sky.addColorStop(0, '#5b7fb8'); sky.addColorStop(1, '#f2c48d'); }
    else { sky.addColorStop(0, '#7ec8e8'); sky.addColorStop(1, '#dff3e2'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon);
    ctx.fillStyle = night > 0.6 ? '#e8ecf5' : '#fff3b0';
    ctx.beginPath(); ctx.arc(W * 0.16, H * 0.13, H * 0.038, 0, 6.29); ctx.fill();
    // гора на отсрещния бряг
    ctx.fillStyle = night > 0.5 ? '#1d3524' : '#3f7a45';
    const step = H * 0.09;
    for (let x = -step; x < W + step; x += step) {
      const h = H * (0.14 + (((Math.round(x / step) * 37) % 10) + 10) % 10 / 90);
      ctx.beginPath(); ctx.moveTo(x, horizon); ctx.lineTo(x + step / 2, horizon - h); ctx.lineTo(x + step, horizon); ctx.closePath(); ctx.fill();
    }
    // вода
    const water = ctx.createLinearGradient(0, horizon, 0, H);
    if (night > 0.5) { water.addColorStop(0, '#16324a'); water.addColorStop(1, '#0a1c2c'); }
    else { water.addColorStop(0, '#5db8d6'); water.addColorStop(0.4, '#2e8fb8'); water.addColorStop(1, '#17607f'); }
    ctx.fillStyle = water; ctx.fillRect(0, horizon, W, H - horizon);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      const yy = horizon + (H - horizon) * ((i * 37 % 90) / 100 + 0.04);
      const xx = ((i * 173 + Math.sin(this.t * 0.8 + i) * 14) % (W + 80)) - 40;
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 26 + (i % 4) * 9, yy); ctx.stroke();
    }
    // тръстика по краищата
    ctx.strokeStyle = night > 0.5 ? '#274a2e' : '#3f8a4a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const left = i < 8, bx = left ? 8 + i * 9 : W - 8 - (i - 8) * 9;
      const bh = H * (0.16 + ((i * 29) % 10) / 70);
      ctx.beginPath(); ctx.moveTo(bx, H * 0.92); ctx.quadraticCurveTo(bx + Math.sin(this.t * 1.6 + i) * 5, H * 0.92 - bh * 0.6, bx + Math.sin(this.t * 1.6 + i) * 9, H * 0.92 - bh); ctx.stroke();
      ctx.fillStyle = '#7a4a2a'; ctx.fillRect(bx + Math.sin(this.t * 1.6 + i) * 9 - 2, H * 0.92 - bh - 12, 4, 14);
    }
    // кей отдолу
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(0, H * 0.92, W, H * 0.08);
    ctx.fillStyle = '#a86b3d';
    for (let x = 0; x < W; x += 54) ctx.fillRect(x + 2, H * 0.92 + 3, 50, H * 0.08 - 6);
    // плувка и влакно
    const bobX = W * 0.62 + Math.sin(this.t * 0.9) * 6;
    let bobY = H * 0.58 + Math.sin(this.t * 2.2) * 3;
    if (this.state === 'bite') bobY += 16;
    if (this.state === 'reel') bobY = H * 0.58 - this.progress * H * 0.16 + Math.sin(this.t * 9) * 5;
    const rodTipX = W * 0.3, rodTipY = H * 0.52 - (this.state === 'reel' ? this.tension * H * 0.05 : 0);
    if (this.state !== 'idle') {
      // сянка на рибата под водата
      if (this.state === 'reel' || this.state === 'bite') {
        ctx.fillStyle = 'rgba(8,40,56,0.5)';
        ctx.beginPath(); ctx.ellipse(bobX + Math.sin(this.t * 3.2) * 26, bobY + 22, 30 + this.progress * 16, 10, Math.sin(this.t * 3.2) * 0.3, 0, 6.29); ctx.fill();
      }
      for (const r of this.ripples) {
        ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 0.65 - r.t * 0.45) + ')'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(bobX, bobY + 4, 12 + r.t * (r.big ? 74 : 42), 4 + r.t * (r.big ? 20 : 11), 0, 0, 6.29); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(rodTipX, rodTipY);
      ctx.quadraticCurveTo((rodTipX + bobX) / 2, Math.min(rodTipY, bobY) - (this.state === 'reel' ? 4 : 34), bobX, bobY);
      ctx.stroke();
      // плувка
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(bobX, bobY, 7, 10, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.ellipse(bobX, bobY - 5, 7, 5.5, 0, Math.PI, 6.29); ctx.fill();
      ctx.fillRect(bobX - 1.4, bobY - 17, 2.8, 9);
      if (this.state === 'bite') {
        ctx.font = '900 ' + Math.max(26, H * 0.055) + 'px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 5;
        ctx.strokeText('❗ КЪЛВЕ!', W / 2, H * 0.3); ctx.fillText('❗ КЪЛВЕ!', W / 2, H * 0.3);
        ctx.textAlign = 'left';
      }
    }
    // въдица от долния ляв ъгъл
    ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W * 0.06, H * 0.98);
    ctx.quadraticCurveTo(W * 0.2, H * 0.72 - (this.state === 'reel' ? this.tension * H * 0.06 : 0), rodTipX, rodTipY);
    ctx.stroke();
    ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(W * 0.1, H * 0.9, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(W * 0.1, H * 0.9, 4.5, 0, 6.29); ctx.fill();
    if (night > 0.25) { ctx.fillStyle = 'rgba(8,12,34,' + (night * 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
    // напрежение + прогрес при вадене
    if (this.state === 'reel') {
      const bw = Math.min(W * 0.72, 460), bx = (W - bw) / 2, by = H * 0.16;
      ctx.fillStyle = 'rgba(8,24,36,0.78)'; rr(ctx, bx - 12, by - 30, bw + 24, 76, 14); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 14px system-ui'; ctx.textAlign = 'center';
      ctx.fillText((this.surge > 0 ? '🐟 РИБАТА РИПА — ПУСНИ!' : 'Напрежение на влакното'), W / 2, by - 10);
      const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grad.addColorStop(0, '#22c55e'); grad.addColorStop(0.62, '#facc15'); grad.addColorStop(0.85, '#f97316'); grad.addColorStop(1, '#dc2626');
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, bx, by, bw, 16, 8); ctx.fill();
      ctx.fillStyle = grad; rr(ctx, bx, by, Math.max(10, bw * clamp(this.tension, 0, 1)), 16, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, bx, by + 24, bw, 11, 6); ctx.fill();
      ctx.fillStyle = '#38bdf8'; rr(ctx, bx, by + 24, Math.max(8, bw * this.progress), 11, 6); ctx.fill();
      ctx.fillStyle = '#e0f2fe'; ctx.font = '700 12px system-ui';
      ctx.fillText('Вадене: ' + Math.round(this.progress * 100) + '%', W / 2, by + 33);
      ctx.textAlign = 'left';
    }
  },
  ensureDom() {
    if (this._dom) { this._dom.root.classList.remove('hidden'); return this._dom; }
    const root = el('div', 'hunt hidden'); root.id = 'fishing';
    const canvas = document.createElement('canvas'); canvas.className = 'hunt-canvas';
    const top = el('div', 'hunt-top');
    const info = el('div', 'hunt-info');
    const msg = el('div', 'hunt-msg');
    const baits = el('div', 'hunt-weapons');
    const controls = el('div', 'hunt-controls');
    const main = el('button', 'hunt-btn fire fish-main', '🎣 ЗАМЯТАНЕ');
    main.setAttribute('aria-label', 'Замятане / засичане / вадене');
    main.addEventListener('pointerdown', e => { e.preventDefault(); this.holding = true; this.press(); this.paintHud(); });
    const release = () => { this.holding = false; };
    main.addEventListener('pointerup', release);
    main.addEventListener('pointerleave', release);
    main.addEventListener('pointercancel', release);
    const exit = el('button', 'hunt-btn exit', '✕ Изход');
    exit.addEventListener('pointerdown', e => { e.preventDefault(); this.stop(); });
    controls.append(main, exit);
    top.append(info, baits);
    root.append(canvas, top, msg, controls);
    document.body.appendChild(root);
    document.addEventListener('keydown', e => {
      if (!this.active) return;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { this.holding = true; this.press(); this.paintHud(); } }
      if (e.code === 'Escape') this.stop();
    }, true);
    document.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') this.holding = false; }, true);
    this._dom = { root, canvas, info, msg, baits, main };
    root.classList.remove('hidden');
    return this._dom;
  },
  paintHud() {
    if (!this._dom) return;
    const rod = this.rod(this.rodId), d = this.D(), s = this.session;
    this._dom.info.innerHTML = '<b>' + (rod ? rod.icon + ' ' + esc(rod.n) : '🎣 Риболов') + '</b>' +
      '<span>Стръв: ' + BAITS[this.baitId].icon + ' ' + BAITS[this.baitId].n + ' ×' + d.bait[this.baitId] + '</span>' +
      '<span>🐟 Улов: ' + d.fishCatch.length + ' бр. · ' + this.catchKg() + ' кг · ~' + this.catchValue() + ' лв' +
      (s ? ' · сесия ' + s.n + ' бр.' : '') + '</span>';
    this._dom.msg.textContent = this.msg || '';
    this._dom.msg.classList.toggle('hidden', !this.msg);
    this._dom.main.textContent = this.state === 'idle' ? '🎣 ЗАМЯТАНЕ' : this.state === 'wait' ? '⏳ ЧАКАЙ…' : this.state === 'bite' ? '❗ ЗАСЕЧИ!' : '🎣 ДРЪЖ = НАВИВАЙ';
    this._dom.baits.innerHTML = '';
    for (const id in BAITS) {
      const b = el('button', 'hunt-chip' + (id === this.baitId ? ' on' : ''), BAITS[id].icon + ' ' + d.bait[id]);
      b.title = BAITS[id].n;
      b.onclick = () => { if (this.state === 'idle') { this.baitId = id; this.paintHud(); } };
      this._dom.baits.appendChild(b);
    }
  },
};
function fishRows55(body, back) {
  const list = Fishing.catchList();
  if (!list.length) {
    body.appendChild(el('p', 'muted', 'Нямаш риба. Езерото е в гората (табела 🎣 РИБОЛОВ) — трябва ти въдица и стръв.'));
    return;
  }
  body.appendChild(el('p', '', '⚖️ Риба в раницата: <b>' + list.length + ' бр. · ' + Fishing.catchKg() + ' кг · общо ' + Fishing.catchValue() + ' лв</b>'));
  list.forEach((c, i) => {
    const sp = Fishing.species(c.sp) || { icon: '🐟', n: c.sp };
    const row = el('div', 'client');
    row.appendChild(el('div', '', '<b>' + sp.icon + ' ' + esc(sp.n) + '</b><small>' + c.kg + ' кг × ' + c.price + ' лв/кг = <b>' + c.value + ' лв</b> · ден ' + c.day + '</small>'));
    row.appendChild(UI.btn('Продай ' + c.value + ' лв', 'primary small', () => { const r = Fishing.sellFish(i); UI.toast(r.msg); back(); }));
    body.appendChild(row);
  });
  body.appendChild(UI.btn('⚖️ Продай ВСИЧКАТА риба (' + Fishing.catchValue() + ' лв)', 'primary', () => { const r = Fishing.sellFish(); UI.toast('🎣 ' + r.msg); back(); }));
}
UI.fishingHub = function () {
  const d = Fishing.D();
  this.openPanel('fishing', '🎣 Риболов — езерото в гората', body => {
    body.appendChild(el('p', 'muted', 'Замятай, гледай плувката и кръговете. Когато пише <b>КЪЛВЕ</b> — натисни веднага. После дръж бутона за навиване и пускай, когато напрежението е в червено. Уловът се продава по килограм.'));
    const owned = Fishing.ownedRods();
    if (!owned.length) body.appendChild(el('p', '', 'Нямаш въдица — купи бамбуковата за 120 лв отдолу.'));
    else {
      body.appendChild(el('h3', '', '🎣 На риболов'));
      for (const r of owned) {
        const row = el('div', 'client');
        row.appendChild(el('div', '', '<b>' + r.icon + ' ' + esc(r.n) + '</b><small>Сила ' + r.power + ' · стръв: 🪱 ' + d.bait.worm + ' · 🌽 ' + d.bait.corn + ' · ✨ ' + d.bait.lure + '</small>'));
        row.appendChild(UI.btn('🎣 Лови', 'primary small', () => {
          const res = Fishing.start(r.id);
          if (!res.ok) UI.toast(res.msg); else UI.closeAll();
        }));
        body.appendChild(row);
      }
    }
    body.appendChild(el('h3', '', '🎋 Въдици'));
    for (const r of RODS) {
      const has = !!d.rods[r.id];
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + r.icon + ' ' + esc(r.n) + (has ? ' ✓' : '') + '</b><small>' + esc(r.desc) + '</small>'));
      row.appendChild(UI.btn(has ? 'Имаш я ✓' : 'Купи ' + r.price + ' лв', has ? 'small' : 'primary small', () => {
        const res = Fishing.buyRod(r.id); UI.toast(res.msg); if (res.ok) UI.fishingHub();
      }, has || Save.data.money < r.price));
      body.appendChild(row);
    }
    body.appendChild(el('h3', '', '🪱 Стръв и примамки'));
    for (const id in BAITS) {
      const b = BAITS[id];
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + b.icon + ' ' + esc(b.n) + ' ×' + b.pack + '</b><small>Имаш: ' + d.bait[id] + ' бр.' + (id === 'lure' ? ' Привлича рядка и голяма риба.' : id === 'corn' ? ' Шаранът я обожава.' : ' Класиката — кълве всичко.') + '</small>'));
      row.appendChild(UI.btn('Купи ' + b.price + ' лв', 'primary small', () => {
        const res = Fishing.buyBait(id); UI.toast(res.msg); if (res.ok) UI.fishingHub();
      }, Save.data.money < b.price));
      body.appendChild(row);
    }
    body.appendChild(el('h3', '', '⚖️ Продай рибата по килограм'));
    fishRows55(body, () => UI.fishingHub());
    body.appendChild(el('p', 'small muted', 'Риби: уклей, каракуда, костур, лин, шаран, пъстърва, толстолоб, щука, сом и рядка есетра (трофей, иска профи въдица). Статистика: уловени ' + d.stats.fishCaught + ' · продадено ' + d.stats.fishSoldKg + ' кг за ' + d.stats.fishSoldValue + ' лв.'));
  });
};

// ---------- интеграция: раница, цели, обучение ----------
if (typeof V51 !== 'undefined' && V51.paintHub) {
  const _paintHub55 = V51.paintHub.bind(V51);
  V51.paintHub = function (body) {
    const row = el('div', 'row-wrap');
    row.appendChild(UI.btn('⛽ Бензиностанция', 'primary small', () => UI.fuelStation()));
    row.appendChild(UI.btn('🎣 Риболов', 'primary small', () => UI.fishingHub()));
    body.appendChild(row);
    _paintHub55(body);
  };
}
if (typeof UI.tabInv === 'function') {
  const _tabInv55 = UI.tabInv.bind(UI);
  UI.tabInv = function (c) {
    _tabInv55(c);
    const d = Fuel.D();
    const owned = Fuel.ownedVehicles();
    if (owned.length || d.cans || Fishing.catchList().length || Fishing.ownedRods().length) {
      c.appendChild(el('h3', '', '⛽ Гориво и 🎣 риболов'));
      const lines = owned.map(v => (v === 'car' ? '🚗' : v === 'van' ? '🚐' : v === 'scooter' ? '🛵' : '🏍') + ' ' + FUEL.names[v] + ': ' + Fuel.level(v).toFixed(1) + '/' + Fuel.cap(v) + ' л');
      lines.push('🛢 Туби с гориво: ' + d.cans + ' бр. (' + FUEL.canLiters + ' л всяка)');
      if (Fishing.ownedRods().length) lines.push('🎣 Въдици: ' + Fishing.ownedRods().map(r => r.icon + ' ' + esc(r.n)).join(', ') + ' · стръв 🪱' + d.bait.worm + ' 🌽' + d.bait.corn + ' ✨' + d.bait.lure);
      if (Fishing.catchList().length) lines.push('🐟 Риба: ' + Fishing.catchList().length + ' бр. · ' + Fishing.catchKg() + ' кг · ~' + Fishing.catchValue() + ' лв (продава се при езерото 🎣)');
      c.appendChild(el('p', 'small', lines.join('<br>')));
      const row = el('div', 'row-wrap');
      row.appendChild(UI.btn('⛽ Бензиностанция', 'primary small', () => UI.fuelStation()));
      row.appendChild(UI.btn('🎣 Риболов / продай риба', 'primary small', () => UI.fishingHub()));
      for (const v of owned) {
        if (d.cans > 0 && Fuel.level(v) < Fuel.cap(v) - 0.05)
          row.appendChild(UI.btn('🛢 Туба → ' + FUEL.names[v], 'small', () => { const r = Fuel.useCan(v); UI.toast(r.msg); UI.openBag('inv'); }));
      }
      c.appendChild(row);
    }
  };
}
// при влизане в превозно средство: ясно ниво на горивото
if (typeof Economy !== 'undefined' && Economy.enterVehicle) {
  const _enter55 = Economy.enterVehicle.bind(Economy);
  Economy.enterVehicle = function (v) {
    const wasDriving = !!Game.driving;
    _enter55(v);
    if (!wasDriving && Game.driving === v && Fuel.isFuelVehicle(v)) {
      const lvl = Fuel.level(v);
      if (lvl <= 0.001) Fuel.emptyWarn(v);
      else if (Fuel.pct(v) <= 0.18) UI.toast('⛽ Малко гориво: ' + lvl.toFixed(1) + '/' + Fuel.cap(v) + ' л — бензиностанцията е югоизток до автосалона (⛽ на миникартата).', 4600, null, { priority: 2, group: 'fuel' });
    }
  };
}
// главни цели: гориво и риболов
if (typeof mainGoals54 === 'function') {
  const _mainGoals54 = mainGoals54;
  mainGoals54 = function () {
    const list = _mainGoals54();
    list.push(
      { icon: '⛽', label: 'Зареди гориво на бензиностанцията (югоизток)', cur: Math.min(1, Fuel.D().stats.fuelBought), need: 1 },
      { icon: '🎣', label: 'Купи въдица и хвани първа риба (езерото в гората)', cur: Math.min(1, Fuel.D().stats.fishCaught), need: 1 },
      { icon: '🐟', label: 'Продай риба за 300 лв общо', cur: Math.min(300, Fuel.D().stats.fishSoldValue), need: 300, fmt: v => UI.fmt(v) + ' лв' },
    );
    return list;
  };
}
// обучение: нов етап 10 + глава; ловната глава се обновява за новия лов
if (typeof TUT_STAGES !== 'undefined' && typeof TUT_STEPS !== 'undefined') {
  TUT_STAGES.push('Гориво и риболов');
  TUT_STEPS.push(
    { id: 'fuel', stage: 9, chapter: 'fuel-fish', icon: '⛽', title: 'Зареди гориво', text: 'Колата, бусът, скутерът и моторът харчат гориво според скоростта. Бензиностанцията е югоизток до автосалона (табела ⛽, маркер на миникартата): 3 лв/литър, зарежда се и от превозното средство с E до колонката. Индикаторът е на километража.', reward: 25, target: { map: 'town', x: 173, y: 67, label: '⛽ бензиностанцията' },
      check: () => Fuel.D().stats.fuelBought > 0 },
    { id: 'rod', stage: 9, chapter: 'fuel-fish', icon: '🎣', title: 'Купи въдица', text: 'Езерото е в гората (табела 🎣 РИБОЛОВ при кея, северозапад). Бамбукова въдица 120 лв + стръв; по-добрите въдици взимат щука, сом и трофейна есетра.', reward: 25,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 15, y: 10, label: '🎣 кеят на езерото' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (езерото 🎣)' },
      check: () => Fishing.ownedRods().length > 0 },
    { id: 'fish1', stage: 9, chapter: 'fuel-fish', icon: '🐟', title: 'Хвани и продай риба', text: 'Замятай, чакай плувката и кръговете. Когато пише КЪЛВЕ — натисни веднага! После дръж бутона за навиване и пускай, когато напрежението е в червено. Рибата се продава по килограм при кея.', reward: 40,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 15, y: 10, label: '🎣 кеят на езерото' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (езерото 🎣)' },
      check: () => Fuel.D().stats.fishCaught > 0 },
  );
}
if (typeof TUT_CHAPTERS !== 'undefined') {
  const huntCh = TUT_CHAPTERS.find(c => c.id === 'hunting');
  if (huntCh) {
    huntCh.desc = 'Въздушни пушки, ловен курс, ИЖ-27, карабини, лов 2.0 с zoom, улов по кг.';
    huntCh.steps = huntCh.steps.map(s => s[1] === 'First-person лов'
      ? ['👁', 'Лов 2.0 (first person)', 'От бай Ловчо на горската поляна (табела 🦌 ЛОВ) или от магазина. Плъзгай във всички посоки, за да се прицелваш (и нагоре/надолу); ◀ ▶ оглеждат, 🔭 приближава (дръж), голям бутон 🔫 стреля, ↻ презарежда. Мерникът се люлее според оръжието — точните пушки люлеят по-малко. Пропускът плаши животните; накрая виждаш сесията: улов, кг и пари.']
      : s[1] === 'Улов по килограм'
        ? ['⚖️', 'Улов по килограм', 'Всяко животно има тегло: кг × цена/кг = сума (лисица ~6 кг × 14 = ~84 лв). Уловът чака в раницата; продава се при бай Ловчо или бай Пушка.']
        : s);
  }
  TUT_CHAPTERS.push({
    id: 'fuel-fish', icon: '⛽', title: 'Гориво и риболов', desc: 'Бензиностанция, резервоари, туба, въдици, кълване и вадене.',
    steps: [
      ['⛽', 'Бензиностанцията', 'Югоизток до автосалона — табела ⛽ БЕНЗИНОСТАНЦИЯ и маркер на миникартата. Гориво 3 лв/литър; зарежда се пеша или от превозното средство (спри до колонката и E).'],
      ['🛢', 'Резервоари и разход', 'Кола 40 л, бус 55 л, скутер 6 л, мотор 12 л. Разходът расте със скоростта и газта. Индикаторът е на километража и в HUD-а; при малко гориво има едно предупреждение.'],
      ['🚨', 'Празен резервоар', 'Превозното средство не пали и спира по инерция. Не си заклещен: слез с E, върви пеша до бензиностанцията или изсипи туба (5 л, 25 лв) от раницата 🎒. Конят с каруцата не ползва гориво.'],
      ['🎣', 'Езерото и въдиците', 'Горското езеро (северозапад в гората, табела 🎣 РИБОЛОВ, кей). Въдици: бамбукова 120 лв, карбонова 380, профи 900. Стръв: червейчета, царевица, блесна (рядка риба).'],
      ['❗', 'Кълване с тайминг', 'Замятай и гледай плувката и кръговете — подръпванията са признаци. Когато плувката потъне и пише КЪЛВЕ, натисни веднага; подраниш ли или закъснееш — рибата бяга.'],
      ['🐟', 'Вадене с напрежение', 'Дръж бутона, за да навиваш; пускай, когато напрежението е в червено или рибата рипа. Скъсано влакно = изгубена риба. Прогресът показва колко остава.'],
      ['⚖️', 'Риба по килограм', 'Уклей, каракуда, костур, лин, шаран, пъстърва, толстолоб, щука, сом и рядка есетра. Продава се при кея: кг × цена/кг, като дивеча.'],
    ],
    tip: 'Бизнес съвет: горивото е разход като всеки друг — планирай курсовете с буса, вместо да обикаляш празен. А риболовът е бавен, но сигурен доход без патрони.',
  });
}
