'use strict';
/* =====================================================================
   07_main.js — старт, главен цикъл, вход от играча, запазване
   ===================================================================== */
(function () {
  Save.load(); buildMaps(); Economy.migrate(); Input.init(); Render.init();
  UI.showTouch(IS_TOUCH);
  const $ = id => document.getElementById(id);
  Game.enterMap('town', 75 * TILE + 16, 40 * TILE + 16);
  Game.player = new Player(75 * TILE + 16, 40 * TILE + 16);

  $('btnHow').onclick = () => { SFX.init(); SFX.play('click'); UI.tutorials(); };
  if ($('btnIntro')) $('btnIntro').onclick = () => { SFX.init(); SFX.play('click'); UI.intro(); };
  if ($('btnSettings')) $('btnSettings').onclick = () => { SFX.init(); SFX.play('click'); UI.settings(true); };
  if ($('btnCredits')) $('btnCredits').onclick = () => { SFX.init(); SFX.play('click'); UI.credits(); };
  if ($('hudNeeds')) $('hudNeeds').onclick = () => { if (Game.state === 'play') UI.openBag('inv'); };
  if ($('hudGoal')) $('hudGoal').onclick = () => { if (Game.state === 'play') UI.goals(); }; // v5.4: клик върху целта → дневни/седмични/главни цели
  if (typeof V5 !== 'undefined') V5.menuArt();
  setTimeout(() => { const l = $('loading'); if (l) l.classList.add('hidden'); }, 450);
  $('btnPause').onclick = () => { if (Game.state === 'play') pauseMenu(); else if (UI.isOpen('pause')) UI.closeAll(); };
  $('btnPhone').onclick = () => UI.phone();
  $('btnBag').onclick = () => { if (Game.state === 'play') UI.openBag('inv'); };
  // клаксонът се връзва само в Input.init (bindBtn) — без дублиращ onclick
  $('hudSite').onclick = () => UI.toast(Save.data.site.orders.length ? 'Имаш ' + Save.data.site.orders.length + ' поръчки. Отвори компютъра вкъщи, за да ги изпратиш.' : '');
  $('hudCargo').onclick = () => UI.vanCargo();
  $('hudFarm').onclick = () => { if (Game.mapId === 'town' && Save.data.owned.barn) UI.farm(); else UI.toast('Фермата е в източния край на града.'); };

  function persist() {
    if (!Game.player) return;
    Game.syncAnimals();
    if (Game.driving) Save.data.vehicles[Game.driving] = { map: Game.mapId, x: Game.player.x, y: Game.player.y, dir: Game.player.dir };
    Save.data.pos = { map: Game.mapId, x: Game.player.x, y: Game.player.y };
    Save.data.day = Game.day; Save.data.clock = Game.clock; Save.data.playtime = Game.playtime; Save.data.lastSeen = Date.now();
    Save.save();
  }
  // autosave и при затваряне/скриване на таба — прогресът не се губи
  document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state !== 'menu') persist(); });
  window.addEventListener('pagehide', () => { if (Game.state !== 'menu') persist(); });

  function fmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleDateString('bg-BG') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function slotCard(info, inGame) {
    const card = el('div', 'slot-card' + (info.empty ? ' empty' : '') + (Save.slot === info.n && !info.empty ? ' active' : ''));
    const head = el('div', 'slot-head', '<b>' + esc(info.name) + '</b><small>Слот ' + info.n + (Save.slot === info.n && !info.empty ? ' · последно игран' : '') + '</small>');
    card.appendChild(head);
    if (info.empty) card.appendChild(el('p', 'slot-info muted', 'Празен профил — започни нова империя.'));
    else card.appendChild(el('p', 'slot-info', '💰 <b>' + info.money + ' €</b> · 📅 Ден ' + info.day + (info.site ? ' · 🌐 ' + esc(info.site) : '') + (info.ts ? '<br><small class="muted">запазено: ' + fmtDate(info.ts) + '</small>' : '')));
    const row = el('div', 'btn-row'); card.appendChild(row);
    if (!info.empty) row.appendChild(UI.btn(inGame && Save.slot === info.n ? '▶ Продължи тук' : '▶ Продължи', 'primary small', () => { SFX.init(); SFX.play('click'); startGame(info.n, false); }));
    row.appendChild(UI.btn(info.empty ? '✨ Нова игра' : 'Нова игра', (info.empty ? 'primary ' : '') + 'small', () => {
      SFX.init();
      if (!info.empty && !confirm('Нова игра в слот ' + info.n + ' („' + info.name + '“)? Прогресът в този слот ще бъде изтрит.')) return;
      SFX.play('click'); startGame(info.n, true);
    }));
    const rename = el('button', 'btn small ghost', '✎ Име');
    rename.onclick = () => { const name = prompt('Име на профила (слот ' + info.n + '):', info.name); if (name && name.trim()) { Save.renameSlot(info.n, name.trim()); refreshSlots(); if (UI.isOpen('slots')) UI.slotsPanel(); } };
    row.appendChild(rename);
    if (!info.empty) {
      const del = el('button', 'btn small ghost danger', '🗑');
      del.title = 'Изтрий профила';
      del.onclick = () => {
        if (!confirm('Изтриване на слот ' + info.n + ' („' + info.name + '“, ' + info.money + ' €, ден ' + info.day + ')? Това не може да се върне.')) return;
        Save.deleteSlot(info.n); refreshSlots(); if (UI.isOpen('slots')) UI.slotsPanel();
        UI.toast('Слот ' + info.n + ' е изтрит.');
      };
      row.appendChild(del);
    }
    return card;
  }
  function refreshSlots() {
    const box = $('slots'); if (!box) return;
    box.innerHTML = '';
    box.appendChild(el('div', 'slots-title', 'Избери профил'));
    const grid = el('div', 'slots-grid'); box.appendChild(grid);
    for (let n = 1; n <= 3; n++) grid.appendChild(slotCard(Save.slotInfo(n), false));
    box.appendChild(el('div', 'slots-note', 'Прогресът се запазва автоматично в избрания слот.'));
  }
  UI.slotsPanel = function () {
    UI.openPanel('slots', '💾 Сейфове / профили', body => {
      body.appendChild(el('p', 'muted', 'Сега играеш в <b>слот ' + Save.slot + '</b> („' + esc(Save.slotInfo(Save.slot).name) + '“). Запазването е автоматично на всеки няколко секунди и при излизане. Превключването първо запазва текущия прогрес.'));
      for (let n = 1; n <= 3; n++) body.appendChild(slotCard(Save.slotInfo(n), true));
      body.appendChild(UI.btn('💾 Запази сега', 'primary', () => { persist(); UI.toast('Запазено в слот ' + Save.slot + ' ✓'); UI.slotsPanel(); }));
      body.appendChild(UI.btn('← Назад', 'small', () => pauseMenu()));
    });
  };
  refreshSlots();

  function startGame(slot, fresh) {
    if (Game.state !== 'menu') persist(); // превключване на профил по време на игра
    Save.loadSlot(slot);
    Economy.migrate();
    $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
    UI.closeAll(true);
    if (fresh) Game.newGame(); else Game.continueGame();
    Daily.lastDay = Game.day;
    Rain.set(!!Save.data.rain && Game.map && Game.map.outdoor);
    Game.fade = 1; Game.fadeDir = -1;
    if (fresh) { Save.data.tutorial.started = true; Save.data.tutorial.step = 0; Save.data.tutorial.done = false; }
    document.body.classList.toggle('big-text', !!Save.data.settings.bigText);
    document.body.classList.toggle('reduce-motion', !!Save.data.settings.reduceMotion);
    if (typeof V51 !== 'undefined') V51.start();
    if (typeof Render !== 'undefined') Render.applyQuality();
    if (typeof R3D !== 'undefined') R3D.setEnabled(!!(Save.data.settings && Save.data.settings.view3d !== false)); // v6.0: 3D първо лице по подразбиране (Настройки → Изглед)
    if (typeof V52 !== 'undefined') V52.onStart(fresh, Save.slotInfo(slot).name); // нова игра: увод → tutorial; продължаване: без увод, едно соло „добре дошъл“
    if (!fresh && typeof V5 !== 'undefined') V5.offline();
    V5.ensureGoals();
    if (typeof Sched !== 'undefined') Sched.onStart(fresh); // v7.0: първа поръчка + обучение (и за стар сейф)
    UI.hud();
  }
  function pauseMenu() {
    Game.state = 'ui';
    UI.openPanel('pause', 'Пауза', body => {
      body.appendChild(UI.btn('Продължи', 'primary', () => UI.closeAll()));
      body.appendChild(UI.btn('🎓 Tutorials / Как се играе', '', () => UI.tutorials()));
      body.appendChild(UI.btn('🎬 Увод (историята на Тошо)', '', () => { UI.closeAll(); UI.intro(); }));
      body.appendChild(UI.btn('Музика: ' + (Save.data.music ? 'включена 🔊' : 'изключена'), '', () => { Save.data.music = !Save.data.music; Save.save(); pauseMenu(); }));
      body.appendChild(UI.btn('Звукови ефекти: ' + (Save.data.sfx !== false ? 'включени' : 'изключени'), '', () => { Save.data.sfx = Save.data.sfx === false; Rain.set(Save.data.rain); Save.save(); pauseMenu(); }));
      body.appendChild(UI.btn('💾 Сейфове / профили (слот ' + Save.slot + ')', '', () => UI.slotsPanel()));
      body.appendChild(UI.btn('🎯 Цели (дневни / седмични / главни)', '', () => UI.goals()));
      body.appendChild(UI.btn('🦌 Лов и улов по килограм', '', () => UI.huntHub()));
      body.appendChild(UI.btn('🔫 Магазин за оръжия и ловен курс', '', () => UI.gunshop()));
      body.appendChild(UI.btn('📊 Бизнес център (P&L/KPI)', '', () => UI.biz()));
      body.appendChild(UI.btn('🏭 Цех за играчки', '', () => UI.factory()));
      body.appendChild(UI.btn('🎮 Изглед: ' + ((Save.data.settings && Save.data.settings.view3d !== false) ? '3D първо лице' : '2D отгоре'), '', () => { const st = Save.data.settings; st.view3d = !(st.view3d !== false); Save.save(); if (typeof R3D !== 'undefined') R3D.setEnabled(st.view3d); pauseMenu(); }));
      body.appendChild(UI.btn('⚙️ Настройки', '', () => UI.settings(false)));
      body.appendChild(UI.btn('🏆 Постижения, колекция и кариера', '', () => UI.achievements()));
      body.appendChild(UI.btn('🏭 Босът по график (производство, поръчки, имоти, банка)', '', () => UI.sched('home')));
      body.appendChild(UI.btn('🏆 Кредити и версия v7.0', '', () => UI.credits()));
      body.appendChild(UI.btn('Чийтове (демо)', '', () => UI.cheats()));
      body.appendChild(UI.btn('Запази и изход към менюто', '', () => { persist(); UI.closeAll(); Game.state = 'menu'; $('hud').classList.add('hidden'); $('menu').classList.remove('hidden'); refreshSlots(); }));
    });
  }
  UI.pauseMenu = pauseMenu;
  UI.howto = function () { UI.tutorials(); }; // v5.2: глави по теми вместо дълъг списък

  let last = performance.now(), saveT = 0, uiT = 0, uiT2 = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    Game.time += dt;
    const playing = Game.state !== 'menu';
    if (playing) {
      Game.playtime += dt; Save.data.playtime = Game.playtime; Game.edgeLock = Math.max(0, (Game.edgeLock || 0) - dt); Game.clock += dt / 0.6; if (Game.clock >= 1440) { Game.clock -= 1440; Game.day++; }
      Crime.decay(dt);
      for (const a of Game.animals) a.update(dt);
      Traffic.update(dt); Birds.update(dt);
      Site.tick(dt); Daily.tick(); Economy.ivanTick(dt); if (typeof V5 !== 'undefined') V5.tick(dt); if (typeof V51 !== 'undefined') V51.tick(dt);
      Phone.update(dt); OLX.update(dt); if (typeof Sched !== 'undefined') Sched.tick(dt);
      if (Game.state === 'play') {
        Game.player.update(dt);
        for (const n of Game.npcs) n.update(dt);
        for (const t of Game.toys) if (t.taken && Game.time > t.respawn) t.taken = false;
        if (Game.mapId === 'town') Economy.farmEvent(dt);
        if (Game.mapId === 'forest' && Math.floor(Game.time) !== loop._forestSec) { loop._forestSec = Math.floor(Game.time); let grew = false; for (const key in Save.data.forest.trees) if (Save.data.playtime >= Save.data.forest.trees[key]) { const [tx, ty] = key.split(',').map(Number); if (Game.map.grid[ty] && Game.map.grid[ty][tx] === 'o') { Game.map.grid[ty][tx] = 'T'; grew = true; } delete Save.data.forest.trees[key]; } if (grew) Render.invalidate(Game.map); }
        Game.target = findTarget();
        UI.prompt(Game.target ? Game.target.label : null);
        if (Input.take('action')) doInteract(Game.target);
        if (Input.take('bag')) UI.openBag('inv');
        if (Input.take('pause')) pauseMenu();
        if (Input.take('horn') && Game.driving) {
          SFX.play('horn'); if (Save.data.v51) Save.data.v51.honks = (Save.data.v51.honks || 0) + 1;
          const cop = Game.npcs.find(n => n.kind === 'police' && dist(n.x, n.y, Game.player.x, Game.player.y) < 6 * TILE);
          if (cop) { Crime.violate('horn'); cop.detection = Math.min(100, cop.detection + 45); }
          UI.toast(choice(['Биип! Баба на пешеходната пътека ти маха. С бисквитка.', 'Биип! Кучето на съседа отговори. По-силно.', 'Биииип! Три пола, една котка и един полицай се обърнаха.']), 2000, null, { priority: 0, group: 'horn' });
        }
        saveT += dt; if (saveT > 8) { saveT = 0; persist(); }
      } else {
        Input.take('action'); Input.take('horn'); if (Input.take('bag') && UI.isOpen('bag')) UI.closeAll();
        if (Input.take('pause') && UI.isOpen() && !UI._lock) UI.closeAll();
        UI.prompt(null);
      }
      const clockMin = Math.floor(Game.clock);
      if (clockMin !== loop._clockMin) { loop._clockMin = clockMin; $('hudClock').textContent = UI.clockText(); }
      if (Math.floor(Game.time * 2) !== Math.floor((Game.time - dt) * 2)) UI.hud();
    }
    Auction.update(dt);
    if (UI.isOpen('auction')) { uiT += dt; if (uiT > 0.5) { uiT = 0; if (UI._auctionPaint) UI._auctionPaint(); } }
    if (UI.isOpen('os') && UI._sitePaint) { uiT2 += dt; if (uiT2 > 1) { uiT2 = 0; UI._sitePaint(); } }
    if (Game.fadeDir !== 0) {
      Game.fade += Game.fadeDir * dt * 3;
      if (Game.fade >= 1 && Game.fadeDir > 0) { Game.fade = 1; Game.fadeDir = -1; if (Game.pendingMap) { Game.syncAnimals(); const p = Game.pendingMap; Game.pendingMap = null; Game.enterMap(p[0], p[1], p[2]); if (Game.driving) Save.data.vehicles[Game.driving] = { map: Game.mapId, x: Game.player.x, y: Game.player.y, dir: Game.player.dir }; Rain.set(!!Save.data.rain && Game.map.outdoor); UI.hud(); } }
      if (Game.fade <= 0) { Game.fade = 0; Game.fadeDir = 0; }
    }
    if (typeof R3D !== 'undefined' && R3D.active) R3D.frame(dt); else Render.frame(dt); // v6.0: 3D или 2D изглед
  }
  requestAnimationFrame(loop);
})();
