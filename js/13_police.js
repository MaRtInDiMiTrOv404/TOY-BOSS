'use strict';
/* =====================================================================
   13_police.js — квартали, „специална стока“ (фикционална), дилър, улични клиенти,
                 полиция: полезрение, спиране, арест, затвор (гаранция или работа)
   ===================================================================== */

// ---------- квартали ----------
const QUARTALS = [
  { name: 'Детски кът', x0: 0, x1: 55, y0: 0, y1: 39, police: 1 },
  { name: 'Център', x0: 56, x1: 100, y0: 36, y1: 49, police: 1.2 },
  { name: 'Парк „Свобода“', x0: 0, x1: 55, y0: 40, y1: 84, police: 0.8 },
  { name: 'Стария квартал', x0: 56, x1: 99, y0: 50, y1: 84, police: 1 },
  { name: 'Булевард „Бусът“', x0: 100, x1: 145, y0: 36, y1: 49, police: 1.2 },
  { name: 'Индустриален', x0: 100, x1: 145, y0: 0, y1: 35, police: 1 },
  { name: 'Квартал „Лозата“', x0: 100, x1: 145, y0: 50, y1: 84, police: 0.15 },
  { name: 'Фермерски край', x0: 146, x1: 200, y0: 0, y1: 84, police: 0.7 },
];
const Quartal = {
  at(px, py) {
    if (Game.mapId !== 'town') return null;
    const tx = px / TILE, ty = py / TILE;
    for (const q of QUARTALS) if (tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1) return q.name;
    return null;
  },
  rate(px, py) {
    if (Game.mapId !== 'town') return 1;
    const tx = px / TILE, ty = py / TILE;
    for (const q of QUARTALS) if (tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1) return q.police;
    return 1;
  }
};

// ---------- криминална топлина ----------
const Crime = {
  shadyCarried() { let n = 0; for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'shady') n += Save.data.inv[id]; return n; },
  hasShady() { return this.shadyCarried() > 0; },
  heat() { return Save.data.police.heat; },
  add(v, why) {
    const P = Save.data.police;
    P.heat = clamp(P.heat + v, 0, 100);
    if (why) UI.toast(why, 3000);
    UI.hud();
  },
  // всеки кадър: топлината спада
  decay(dt) {
    const P = Save.data.police;
    if (P.heat > 0) { P.heat = Math.max(0, P.heat - dt * (this.hasShady() ? 0.6 : 2.2)); }
    if (P.honks > 0 && Game.time - (P.lastHonk || 0) > 45) P.honks = 0;
  },
  violate(kind) {
    // нарушение: клаксон до полицай, носене на стока при полицай…
    const P = Save.data.police;
    if (kind === 'horn') {
      P.lastHonk = Game.time; P.honks++;
      if (P.honks >= 2) { this.add(30, '🚨 Полицаят бележи: „Шумно шофиране!“ Спри с клаксона!'); P.honks = 1; }
      else UI.toast('Полицаят те гледа серьезно. Още един клаксон и става „нарушение“…', 3000);
    }
  }
};

// ---------- полиция ----------
const Police = {
  updateOfficer(n, dt) {
    const p = Game.player; if (!p || UI.isOpen()) { if (n.state === 'chase') { n.chaseTimer -= dt; if (n.chaseTimer <= 0) { n.state = 'return'; n.detection = 0; } } return; }
    const night = Game.clock >= 21 * 60 || Game.clock < 6 * 60;
    // полезрение на полицая: вижда стока, чуе нарушения, следи скамове
    const see = canSee(n, p.x, p.y, (night ? 8 : 7) * TILE);
    let crimeRate = 0;
    if (Crime.hasShady()) crimeRate += 34; // носиш стока — съмнително
    if (Game.driving && Save.data.police.heat > 55) crimeRate += 14;
    crimeRate *= Quartal.rate(p.x, p.y);
    if (night) crimeRate *= 0.85; // вечер има други занимания, но улицата е по-тиха
    if (see && crimeRate > 0) n.detection = Math.min(100, n.detection + crimeRate * dt);
    else n.detection = Math.max(0, n.detection - 20 * dt);
    if (n.detection >= 100 && n.state !== 'chase') {
      n.state = 'chase'; n.chaseTimer = 9; SFX.play('siren');
      UI.toast('🚨 „СТОЙ! ПОЛИЦИЯ!“ — ' + n.name + ' тръгва след теб!', 4000);
      Save.news('Полицията ме гони.');
    }
    if (n.state === 'chase') {
      const speed = 185, d = dist(n.x, n.y, p.x, p.y);
      n.dir = Math.atan2(p.y - n.y, p.x - n.x);
      if (d > 4) moveWithCollision(n, Math.cos(n.dir) * speed * dt, Math.sin(n.dir) * speed * dt, 11);
      n.chaseTimer = canSee(n, p.x, p.y, 9 * TILE) ? 9 : n.chaseTimer - dt;
      if (n.chaseTimer <= 0) { n.state = 'return'; n.detection = 60; UI.toast('Изгуби я! Полицаят се връща в маршрута си. Топлината остава.', 3000); }
      if (d < 26 && !UI.isOpen()) this.arrest(n);
      n.sirenT -= dt;
      if (n.sirenT <= 0 && d < 9 * TILE) { n.sirenT = 2.6; SFX.play('siren'); }
      return;
    }
    // спиране при съмнение (не е chase): подходи и провери документи
    if (n.detection > 55 && see && crimeRate > 0 && !n.stopT) { n.stopT = 0.001; }
    if (n.stopT) {
      const d = dist(n.x, n.y, p.x, p.y);
      n.dir = Math.atan2(p.y - n.y, p.x - n.x);
      if (d > 2 * TILE) moveWithCollision(n, Math.cos(n.dir) * 120 * dt, Math.sin(n.dir) * 120 * dt, 11);
      n.stopT += dt;
      if (d < 2.4 * TILE) { this.stopCheck(n); return; }
      if (n.stopT > 6 || dist(n.x, n.y, p.x, p.y) > 8 * TILE) { n.stopT = 0; n.detection = Math.max(n.detection, 70); }
      return;
    }
    // патрулиране
    if (!n.wp) return;
    const w = n.wp[n.wpIndex], dx = w[0] * TILE + 16 - n.x, dy = w[1] * TILE + 16 - n.y, dd = Math.hypot(dx, dy);
    if (dd < 6) { n.wpIndex = (n.wpIndex + 1) % n.wp.length; if (Math.random() < 0.2) n.idle = rand(0.5, 2); }
    else if (n.idle > 0) n.idle -= dt;
    else { n.dir = Math.atan2(dy, dx); moveWithCollision(n, dx / dd * 62 * dt, dy / dd * 62 * dt, 11); }
    const p2 = Game.player;
    if (p2 && dist(p2.x, p2.y, n.x, n.y) < 5 * TILE) n.dir = Math.atan2(p2.y - n.y, p2.x - n.x);
  },
  talk(n) {
    const lines = Crime.hasShady() ? ['„Знаеш ли, че тук една билка мирише на наказание?“', '„Усмихни се. Камерите работят. И нозете ми.“'] : ['„Ден без нарушения. Продължавай така, дребосъче.“', '„Ако видя нещо — знам къде живее мама ти. Теоретично.“', '„Пътят е за всички. И за козите. Особено за козите.“'];
    UI.openPanel('police', n.name, body => {
      body.appendChild(el('p', 'big', '„' + choice(lines) + '“'));
      body.appendChild(el('p', 'muted', 'Топлина при полицията: ' + Math.round(Save.data.police.heat) + '% · арести: ' + Save.data.police.arrests));
      body.appendChild(UI.btn('Изпразни „стоката“ (изхвърля всичко)', 'small danger', () => {
        let cnt = 0; for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'shady') { cnt += Save.data.inv[id]; delete Save.data.inv[id]; }
        Save.data.police.heat = Math.max(0, Save.data.police.heat - 40); Save.save(); UI.hud();
        UI.toast(cnt ? 'Изхвърли ' + cnt + ' бр. в кошчето. Полицаят преструва се, че не гледа. −40% топлина.' : 'Нямаш какво да изхвърлиш.'); UI.hud();
      }, !Crime.hasShady()));
      body.appendChild(UI.btn('Довиждане', 'primary', () => UI.closeAll()));
    });
  },
  stopCheck(n) {
    if (UI.isOpen() || Game.state !== 'play') return;
    n.stopT = 0; n.detection = Math.max(n.detection, 55);
    SFX.play('alert'); Game.state = 'ui';
    const shady = Crime.shadyCarried();
    const bail = 40 + Math.round(Save.data.police.heat * 1.2);
    UI.openPanel('stop', '🚨 Документна проверка — ' + n.name, body => {
      body.appendChild(el('p', 'big', '„' + (shady ? 'Какво мирише толкова… креативно от раницата ти? Показвай какво носиш!' : 'Документи! …Всичко е наред. Но те виждам често около Лозата.') + '“'));
      if (shady) body.appendChild(el('p', 'muted', 'Носиш ' + shady + ' бр. „специална стока“. Полицаят я подуши. Определено.'));
      body.appendChild(el('p', 'small muted', 'Топлина: ' + Math.round(Save.data.police.heat) + '%'));
      const row = el('div', 'btn-row'); body.appendChild(row);
      row.appendChild(UI.btn('Излъжи: „Това е за чай“', 'primary small', () => {
        const pass = Math.random() < (Save.data.rep > 15 ? 0.5 : 0.62);
        if (pass) { Save.data.police.heat = Math.max(0, Save.data.police.heat - 25); Save.data.police.lieTold++; SFX.play('swoosh'); UI.toast('„Чай… разбира се. Утре в лабораторията ще е по-ясно. Тръгвай.“ Успя!', 4000); }
        else { UI.toast('„Лабораторията каза НЕ. Идваш с мен!“', 3000); Police.arrest(n, 'Лъжа при проверка'); return; }
        Save.save(); UI.hud(); UI.closeAll(true); Game.state = 'play';
      }));
      row.appendChild(UI.btn('Изпразни стоката', 'small', () => {
        let cnt = 0; for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'shady') { cnt += Save.data.inv[id]; delete Save.data.inv[id]; }
        Save.data.police.heat = 10; Save.save();
        UI.toast('Изпразни ' + cnt + ' бр. в доказателствената торба. „Умен ход. Тръгвай.“'); Save.save(); UI.hud(); UI.closeAll(true); Game.state = 'play';
      }, !shady));
      row.appendChild(UI.btn('Глоба ' + bail + ' лв („разбирам се с хората“)', 'small danger', () => {
        if (Save.data.money < bail) { UI.toast('Нямаш ' + bail + ' лв. Полицаят се ухилва: „Тогава иди с мен.“'); Police.arrest(n, 'Не плати глобата'); return; }
        Ledger.spend(bail, 'fine'); Save.data.police.heat = Math.max(0, Save.data.police.heat - 60); Save.save();
        UI.toast('Плати ' + bail + ' лв. Никой не видя нищо. Нищо. −60% топлина.'); Save.news('Платих глоба ' + bail + ' лв на ' + n.name + '.'); UI.hud(); UI.closeAll(true); Game.state = 'play';
      }, Save.data.police.heat < 20));
      row.appendChild(UI.btn('„Нищо не правя, тръгвам си“', 'small', () => {
        Save.data.police.heat = Math.max(0, Save.data.police.heat - 10); Save.save();
        UI.toast('„Тръгвай. И не ме карай да те търся в Лозата.“'); UI.hud(); UI.closeAll(true); Game.state = 'play';
      }));
      body.appendChild(el('p', 'small muted', 'Съвет: бягай преди да те стигне — но след „спиране“ от местния квартал убягва трудно.'));
      const closed = () => { if (!UI._lock && !UI.isOpen()) Game.state = 'play'; };
      const obs = new MutationObserver(() => { if (!UI.isOpen('stop')) { obs.disconnect(); closed(); } });
      obs.observe(document.getElementById('panelWrap'), { attributes: true });
    }, { noClose: true, lock: true });
  },
  arrest(n, why) {
    const P = Save.data.police;
    let cnt = 0; for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'shady') { cnt += Save.data.inv[id]; delete Save.data.inv[id]; }
    P.arrests++; P.heat = 0;
    SFX.play('jaildoor'); Game.shake = 8;
    UI.closeAll(true);
    UI.jail(n, why || '„Стоманените ми нокти те хванаха!“', cnt);
    Save.news('Арестуван от ' + (n ? n.name : 'полицията') + '.');
    Save.save(); UI.hud();
  },
  testArrest() { const n = Game.npcs.find(x => x.kind === 'police') || null; this.arrest(n, 'Тестов арест (чийт)'); }
};

// ---------- затвор ----------
UI.jail = function (n, reason, confiscated) {
  const P = Save.data.police;
  const bail = 120 * (P.arrests + 1) + Math.round(Crime.heat() * 2);
  const lines = ['„В Районното има кат. В КАТ.“', '„Лимонадата тук е без захар. Това е истинското наказание.“', '„Кой ти даде разрешение за толкова бизнес?“'];
  UI.openPanel('jail', '🚔 Задържан в Районно управление', body => {
    body.appendChild(el('p', 'big', reason + ' „' + choice(lines) + '“'));
    if (confiscated) body.appendChild(el('p', 'reply', 'Конфискувани: ' + confiscated + ' бр. „специална стока“ (изгорени в барел).'));
    body.appendChild(el('p', 'muted', 'Арест №' + P.arrests + ' · изборът е ТВОЙ, но ти си на 6:'));
    const r1 = el('div', 'btn-row'); body.appendChild(r1);
    r1.appendChild(UI.btn('💰 Плати парична гаранция — ' + bail + ' лв', 'primary', () => {
      Ledger.spend(bail, 'fine'); Save.data.police.jailed++;
      SFX.play('coin'); Save.news('Излязох с гаранция ' + bail + ' лв.');
      UI.toast('Гаранцията е платена. „Следващия път арестът струва двойно.“', 4000);
      Police.release();
    }, Save.data.money < bail));
    r1.appendChild(UI.btn('🔨 Работа в затвора: сортирай играчки', '', () => UI.jailWork(), false));
    body.appendChild(el('p', 'small muted', 'Гаранцията струва повече с всеки арест. Работата е безплатна, но изисква умение и… играчки.'));
  }, { noClose: true, cls: 'jail', lock: true });
};
UI.jailWork = function () {
  const TOYS = ['🧸', '🚗', '⚽', '🪀', '🧩'], JUNK = ['📦', '🦴', '🥔', '🧦', '🪨', '🥁'];
  const need = 9, secs = 22;
  let clicks = 0, left = secs, done = false;
  UI.openPanel('jailwork', '🔨 Затворнически труд: сортирай играчките', body => {
    body.appendChild(el('p', 'muted', 'Ръководителят: „Играчките в кошчето, боклукът — не. ' + need + ' броя за ' + secs + ' секунди. Грешно щракване взима секунда.“'));
    const prog = el('div', 'big', 'Сортирани: 0/' + need + ' · Време: ' + secs + 'с');
    body.appendChild(prog);
    const grid = el('div', 'jail-grid'); body.appendChild(grid);
    const items = [];
    for (let i = 0; i < 24; i++) items.push(Math.random() < 0.45 ? { t: choice(TOYS), toy: true } : { t: choice(JUNK), toy: false });
    shuffle(items);
    items.forEach(it => { const b = el('button', 'jbtn', it.t); b.onclick = () => { if (done) return; if (it.toy) { clicks++; SFX.play('pop'); b.disabled = true; } else { left = Math.max(1, left - 1); SFX.play('deny'); Game.shake = 4; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 200); } prog.textContent = 'Сортирани: ' + clicks + '/' + need + ' · Време: ' + Math.ceil(left) + 'с'; if (clicks >= need) finish(true); }; grid.appendChild(b); });
    let finished = false;
    const finish = ok => { if (finished) return; finished = true; done = true; clearInterval(iv); setTimeout(() => endGame(ok), 400); };
    const iv = setInterval(() => { if (!UI.isOpen('jailwork')) { clearInterval(iv); return; } left -= 1; prog.textContent = 'Сортирани: ' + clicks + '/' + need + ' · Време: ' + Math.max(0, Math.ceil(left)) + 'с'; if (left <= 0) finish(clicks >= need); }, 1000);
    function endGame(ok) {
      if (ok) { Save.data.police.jailed++; SFX.play('levelup'); Save.news('Изработих издръжката на затвора със сортиране.'); UI.toast('„Не съм зле за дребен. Свободен!“ — вратата скърца.', 4000); Police.release(); }
      else { SFX.play('fail'); UI.toast('Не успя. Ръководителят изръмжа. Можеш пак да пробваш или да платиш.', 3500); UI.jail(Game.npcs.find(x => x.kind === 'police'), '„Още сортиране? Или пари?“', 0); }
    }
  }, { noClose: true, cls: 'jail', lock: true });
};
Police.release = function () {
  UI._lock = false;
  UI.closeAll();
  Game.state = 'play';
  // извън Районното
  if (Game.mapId !== 'town') Game.goMap('town', 126 * TILE, 35 * TILE);
  else { Game.player.x = 126 * TILE; Game.player.y = 35 * TILE; }
  for (const n of Game.npcs) if (n.kind === 'police') { n.state = 'return'; n.detection = 0; n.stopT = 0; }
  Save.data.police.heat = 0;
  Save.save(); UI.hud();
};

// ---------- дилър и улични клиенти ----------
UI.dealer = function (n) {
  const night = Game.clock >= 20 * 60 || Game.clock < 6 * 60;
  const disc = night ? 0.8 : 1; // нощем е по-евтино. И по-рисково.
  UI.openPanel('dealer', n.name + ' (говори с нисък глас)', body => {
    body.appendChild(el('p', 'big', '„Псст. ' + (night ? 'Нощем цените падат. И полицията също падала — чакай да видиш.' : 'Хода ми днес е добър. Но улицата гледа.') + '“'));
    if (night) body.appendChild(el('p', 'small muted', '🌙 Нощна отстъпка −20%. Топлината от продажби е същата. Математика на улицата.'));
    const list = el('div', 'shop-list'); body.appendChild(list);
    DRUGS.forEach(d => {
      const price = Math.round(d.buy * disc);
      const row = el('div', 'shop-row'); row.appendChild(el('div', 'shop-name with-spr', Sprites.img(d.id) + '<div><b>' + d.n + '</b><small>' + d.desc + ' Продажна цена на улицата: ~' + d.sell + ' лв. Имаш: ' + (Save.data.inv[d.id] || 0) + '</small></div>'));
      row.appendChild(UI.btn(price + ' лв', 'primary', () => {
        if (Save.data.money < price) { SFX.play('deny'); UI.toast('Нямаш ' + price + ' лв. „Тогава дай шишен капак. Той струва по-малко от уважението ми.“'); return; }
        Ledger.spend(price, 'street'); Economy.add(d.id, 1); Save.data.crimes.bought++;
        SFX.play('steal'); Save.save(); UI.hud();
        UI.toast('Взе ' + d.n + '. „Не ми благодаря. Изчезвай бързо, децата гледат.“ (полицията продължава да те следи при носене!)', 4000);
        if (Save.data.owned.phone && Math.random() < 0.5) { Save.data.msgs.nextStreet = Save.data.playtime + 2; UI.toast('📱 Ти попадна в канала „Улицата“ — очаквай клиент…', 3000); }
        UI.dealer(n);
      }));
      list.appendChild(row);
    });
    body.appendChild(el('p', 'small muted', '⚠ Полицай наблизо + носене = топлина. Продажба пред очите им = chase. Складът е „безопасен“… засега.'));
    body.appendChild(el('p', 'small muted', 'Клиенти за стоката: в Лозата и Стария квартал. Повече вечер.'));
  });
};
UI.streetSale = function (n) {
  const shady = [];
  for (const id in Save.data.inv) if (ITEMS[id] && ITEMS[id].k === 'shady') shady.push(id);
  UI.openPanel('streetsale', 'Улица: ' + n.name, body => {
    if (!shady.length) { body.appendChild(el('p', 'big', '„Нямаш нищо интересно. Върви си, дете. Или се върни с нещо.“')); body.appendChild(UI.btn('Довиждане', 'primary', () => UI.closeAll())); return; }
    body.appendChild(el('p', 'big', '„Шшш. Какво има в торбата? Показвай.“'));
    const list = el('div', 'shop-list'); body.appendChild(list);
    shady.forEach(id => {
      const D = DRUGS.find(d => d.id === id); if (!D) return;
      const offer = Math.max(5, Math.round(D.sell * rand(0.75, 1.3)));
      const row = el('div', 'shop-row'); row.appendChild(el('div', 'shop-name', '<b>' + D.n + '</b><small>клиентът предлагa: ' + offer + ' лв · имаш: ' + Save.data.inv[id] + '</small>'));
      row.appendChild(UI.btn('Продай 1 за ' + offer + ' лв', 'primary small', () => {
        // продажба пред полицай = свидетел
        const cop = Game.npcs.find(x => x.kind === 'police' && dist(x.x, x.y, Game.player.x, Game.player.y) < 7 * TILE);
        Economy.add(id, -1); Ledger.earn(offer, 'street'); Save.data.crimes.sold++; Save.data.police.heat = clamp(Save.data.police.heat + 18, 0, 100);
        Quest.progress('street1'); SFX.play('coin'); Save.save(); UI.hud();
        UI.toast('+' + offer + ' лв. „Приятно споразумение.“ Топлина +18%.', 3000);
        if (cop) { UI.closeAll(); UI.toast('💸 СВИДЕТЕЛ! ' + cop.name + ' видя сделката!', 3500); cop.detection = 100; }
        UI.streetSale(n);
      }));
      list.appendChild(row);
    });
    body.appendChild(el('p', 'small muted', 'Продажбата вдига топлината при полицията. Ако полицай е до 7 полета и те вижда — chase веднага.'));
  });
};
