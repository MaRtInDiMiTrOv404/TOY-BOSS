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

  $('btnHow').onclick = () => { SFX.init(); SFX.play('click'); UI.howto(); };
  if ($('btnSettings')) $('btnSettings').onclick = () => { SFX.init(); SFX.play('click'); UI.settings(true); };
  if ($('btnCredits')) $('btnCredits').onclick = () => { SFX.init(); SFX.play('click'); UI.credits(); };
  if ($('hudNeeds')) $('hudNeeds').onclick = () => { if (Game.state === 'play') UI.openBag('inv'); };
  if ($('hudGoal')) $('hudGoal').onclick = () => { if (Game.state === 'play') UI.biz(); };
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
    else card.appendChild(el('p', 'slot-info', '💰 <b>' + info.money + ' лв</b> · 📅 Ден ' + info.day + (info.site ? ' · 🌐 ' + esc(info.site) : '') + (info.ts ? '<br><small class="muted">запазено: ' + fmtDate(info.ts) + '</small>' : '')));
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
        if (!confirm('Изтриване на слот ' + info.n + ' („' + info.name + '“, ' + info.money + ' лв, ден ' + info.day + ')? Това не може да се върне.')) return;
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
    UI.toast(fresh ? '🎓 Tutorial: ' + V5.TUTORIAL[0].text + ' (целта е горе в HUD-а)' : 'Добре дошъл обратно, ' + Save.slotInfo(slot).name + '! Ден ' + Game.day + ', ' + Save.data.money + ' лв.', 5200);
    if (!fresh && typeof V5 !== 'undefined') V5.offline();
    V5.ensureGoals();
    UI.hud();
  }
  function pauseMenu() {
    Game.state = 'ui';
    UI.openPanel('pause', 'Пауза', body => {
      body.appendChild(UI.btn('Продължи', 'primary', () => UI.closeAll()));
      body.appendChild(UI.btn('Как се играе', '', () => UI.howto()));
      body.appendChild(UI.btn('Музика: ' + (Save.data.music ? 'включена 🔊' : 'изключена'), '', () => { Save.data.music = !Save.data.music; Save.save(); pauseMenu(); }));
      body.appendChild(UI.btn('Звукови ефекти: ' + (Save.data.sfx !== false ? 'включени' : 'изключени'), '', () => { Save.data.sfx = Save.data.sfx === false; Rain.set(Save.data.rain); Save.save(); pauseMenu(); }));
      body.appendChild(UI.btn('💾 Сейфове / профили (слот ' + Save.slot + ')', '', () => UI.slotsPanel()));
      body.appendChild(UI.btn('📊 Бизнес център (P&L/KPI/цели)', '', () => UI.biz()));
      body.appendChild(UI.btn('🏭 Цех за играчки', '', () => UI.factory()));
      body.appendChild(UI.btn('⚙️ Настройки', '', () => UI.settings(false)));
      body.appendChild(UI.btn('🏆 Постижения, колекция и кариера', '', () => UI.achievements()));
      body.appendChild(UI.btn('🏆 Кредити и версия v5.1', '', () => UI.credits()));
      body.appendChild(UI.btn('Чийтове (демо)', '', () => UI.cheats()));
      body.appendChild(UI.btn('Запази и изход към менюто', '', () => { persist(); UI.closeAll(); Game.state = 'menu'; $('hud').classList.add('hidden'); $('menu').classList.remove('hidden'); refreshSlots(); }));
    });
  }
  UI.pauseMenu = pauseMenu;
  UI.howto = function () {
    const fromMenu = !$('menu').classList.contains('hidden');
    const back = () => { if (fromMenu) { UI.closeAll(); Game.state = 'menu'; } else pauseMenu(); };
    UI.openPanel('how', 'Как се играе', body => {
      const ul = el('div', 'how');
      [
        ['Движение', 'WASD / стрелки или джойстик. E — действие. I / Tab — раница. H — клаксон (в превозно средство). M — музика вкл/изкл.'],
        ['Шофиране 🚗🐴', 'Кола, бус И кон с каруца се карат еднакво: ↑ = ГАЗ (конят тръгва), ↓ = СПИРАЧКА (после задна), ←/→ = завиване наляво/надясно. WASD работи като алтернатива. Space = ръчна спирачка („Тпру!“ за коня), H = клаксон. Долу вдясно има аналогов километраж с предавка D/N/R. На телефона: големи педали ГАЗ/СПИРАЧКА, волан ◀ ▶ и бутон 🅿 за ръчна. Спри, после E за излизане. На кръстовището има работещ светофар — трафикът спира на червено и дава мигач при завой.'],
        ['Постижения и колекция 🏆', '18 постижения с награди (пауза или раница → таб „🏆 Бос“), 12 скрити златни зъбни колела из града/другия град/гората (+15 лв всяко), седмично предизвикателство и кариерна статистика. Всеки ден може да има градско събитие: пазар, празник, промоция или задръстване — виж чипа горе и времето ☀️⛅🌧 до часовника.'],
        ['Кражба', 'В градината има играчки. Застани до тях и натисни E. Учителките имат полезрение (жълтият конус). Хванат ли те — играчките отиват при тях.'],
        ['Квартали', 'Градът се дели на 8 квартала — виж името горе в средата. „Лозата“ е съмнителният (полицията почти не ходи), Центърът — най-надзиран.'],
        ['Телефон 📱', 'Купи го от магазина. В Телеграм идват известия от всички системи, а каналът „Улицата“ ти праща клиенти за „стока“ — Приеми и стигни до златния кръг на миникартата навреме. В Месинджър децата пишат какво искат и КЪДЕ да се срещнете.'],
        ['Компютър и сайт', 'Костенурка ОС 95: сайт с обяви, редактор с истински HTML/CSS, ЛайкБук Ads с метрики (CPM/CTR/CPC/CPA/ROAS), фуния, Внос (Директ.кн + Али Експрес + Али Баба), Тест на продукти, ОЛХ, Борса. Всичко е свободно — Академията дава бонуси, не е врата.'],
        ['Дропшипинг', 'Внос → купи едро евтино (Али Баба) или дребно бързо (Али Експрес) → тествай продукта (15 лв) → хитовете обявявай в сайта (+40% цена, ×2.4 поръчки) → договор „Дропшипинг“ (400 лв) изпраща китайските стоки автоматично.'],
        ['ОЛХ', 'Обяви карти и стока; купувачи пишат сами. ⚠ Оферта 2× прекалено хубава = скам — губиш обявата! От Пазара купувай евтини неща и ги препродавай. Там е и ИМЕНИЕТО (30 000 лв).'],
        ['Борса', 'Купи акции на 4 компании. Цените се движат всеки ден и има новини. Комисионна 1 лв. Продавай, когато е зелено.'],
        ['Полиция 🚨', 'Носиш ли „специална стока“ — полицай с конус те следи. Спиране при съмнение: излъжи (рисково), изпразни стоката или плати глоба. Хванат ли те — ЗАТВОР: парична гаранция ИЛИ работа (сортирай играчки). Топлината спада с времето. Складът е „безопасен“.'],
        ['Лозата и дилърът', 'В квартал „Лозата“ (до Районното) е дилърът Чочо — купува се стока; клиенти идват САМО по Телеграм („Улицата“) с количество/цена/място — приемаш/отказваш в телефона. Нощем е −20%; продажба пред полицай = chase.'],
        ['Бус, митница и рафт 🚐', 'Бусът вози САМО СТОКА, капацитет 99 бройки — животни не се карат в него. Без склад вносът пристига на МИТНИЦАТА (до Районното): докарай буса до рампата, натовари с E и разтовари на РАФТА У ДОМА (200 бр., E на рафта вкъщи). Иван и сайтът взимат стока от рафта. Със склад вносът отива директно в склада.'],
        ['Ферма', 'Кошара от Агро-щанда (другия град). Животни от пазара се доставят директно в кошарата с трактор; бай Мишо при оградата продава директно във фермата — по-скъпо (×1.6), но без път. Храни в коритото, гал ги, гладните бягат. Мандра преработва продуктите.'],
        ['Гора 🪵', 'На юг по булеварда (знаците ↓) е ГОРАТА. При дърваря бай Кольо на поляната: резачка 450 лв и кон с каруца 850 лв. Докарай каруцата до дърветата, слез и натисни E до дърво — реже за ~3 сек, трупите (3–5) влизат в каруцата (30 бр.). Продавай при бай Кольо по 18 лв/трупа. Дърветата порастват отново.'],
        ['Автоматизация', 'Помощникът Иван (1500 лв + 40 лв/ден) обработва поръчките от сайта АВТОМАТИЧНО ДОКРАЙ — опакова (от раница или склад), изпраща с Еконт и парите влизат сами в баланса; при голяма опашка работи на партиди. Също храни животните и СЪБИРА САМ продукцията им (мляко/яйца/вълна) на рафта у дома или в склада, с дневен отчет. Бот „Пакетиране 3000“ (800 лв) само опакова. Рекламите носят поръчки — с Иван всяка продажба става пари без ръчна работа.'],
        ['Сейфове 💾', '3 профила (слота) в главното меню — всеки със свое име, пари и ден. Запазването е автоматично. Смяна/изтриване/преименуване: менюто или Пауза → Сейфове.'],
        ['Мисии', 'Всеки ден 3 задачи в раницата (таб „Мисии“) с награди. Следи прогреса на живо.'],
        ['Бизнес 🧾', 'Бизнес центърът (компютър/телефон) показва днешните приходи и разходи по канал, последните 7 дни, активите и нетната стойност. Титлата (Уличен търговец → ИМПЕРИЯ „ТОШО“) дава +2% цена на всичко за всяко ниво.'],
        ['Банка 🏦', 'Заем до 8000 лв от „Дядо Панда“ с лихва 2%/ден. Върни навреме — след 5 дни просрочие лихварят звъни на полицията (топлина всеки ден!).'],
        ['Карти', 'Пакет: 10 карти за 10 лв. Оценка в киоска, дуели в училището, а колекцията — продавай я на ОЛХ (колекционерите плащат +25% спрямо децата).'],
        ['Имение', 'Вила Тошо в другия град: басейн, сейф-склад, офис компютър, сън с +1 репутация. Купува се от ОЛХ → Пазар.'],
        ['Академия 🎓', 'В компютъра: 4 направления (Маркетинг, Онлайн магазин, Производство, Финанси) × 3 нива. Уроци с интерактивни задачи + тест (5 въпроса, праг 70%). Сертификатите дават реални бонуси: конверсия, трафик, по-малко дефекти/връщания, по-евтин заем и данък. Цени: 100/250/500 лв на ниво.'],
        ['Цех 🏭', 'Индустриалният район (североизток): наеми цех (800 депозит + 120/ден) или го купи (6000). Машини: маса 600, преса 1800, 3D принтер 3500, робот линия 9000, опаковъчна 2200. Купувай суровини, задавай опашка, наемай работници (55/ден). Производството тече и нощем/офлайн. Себестойността е в панела — сравни с вноса.'],
        ['Хранене 🍽', 'Гладът пада с времето и работата; под 30 се движиш по-бавно. Бистро „Топла баница“ до магазина (баница 5 лв), кухнята вкъщи готви омлет/топло мляко от фермата, храна се яде и от раницата. Сънят връща енергията.'],
        ['Бизнес център 📊', 'P&L днес и за 7 дни (приходи, COGS, реклама, заплати, наем, ток, данък), KPI (конверсия, средна поръчка, марж, оборот на склад), рейтинг и ревюта, връщания, доставчици с преговори (до −18%), сезонност и дневен менторски съвет. Седмичен данък 5% от печалбата.'],
        ['Автосалон 🚗', 'Югоизток: кола/бус, ъпгрейди на двигателя (700/1400 лв) и боядисване в 10 цвята (120 лв, в промо ден — 60). По улиците вече има кабрио, джип, ретро, електрически, скутери, автобус, лимузина, линейка и пожарна.'],
        ['Дърва и договори 🪵', 'Резачка 450 + кон с каруца 850: режи → товари → продай по 18 лв/трупа. Договор при бай Кольо: 60 трупи по 24 лв + 150 бонус за 5 дни. Ъпгрейди: резачка PRO (по-бързо, +1 трупа) и каруца 45/60 трупи.'],
        ['Специални стоки 📱', 'Клиентите пишат САМО в Telegram канал „Улицата“: клиент, количество, цена, място. Приеми/откажи в телефона, стигни до срещата навреме. Репутацията носи по-големи поръчки; топлината и полицията са рискът. На улицата вече няма купувачи.'],
        ['Цели и ментор 🎯', 'Tutorial за нова игра, 3 дневни бизнес цели (горе в HUD-а, клик за Бизнес центъра) и менторът бай Бизнес в Telegram.'],
        ['Звук', 'Музика и ефекти се включват/изключват от паузата, телефона (Настройки) или клавиш M. Дъждът си има звук. Полицаят — сирена.'],
      ].forEach(([h, t]) => ul.appendChild(el('div', 'how-row', '<b>' + h + '</b><span>' + t + '</span>')));
      body.appendChild(ul); body.appendChild(UI.btn('Назад', 'primary', back));
    });
  };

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
      Phone.update(dt); OLX.update(dt);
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
          UI.toast(choice(['Биип! Баба на пешеходната пътека ти маха. С бисквитка.', 'Биип! Кучето на съседа отговори. По-силно.', 'Биииип! Три пола, една котка и един полицай се обърнаха. Полицаят бележи нещо.']), 2200);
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
    Render.frame(dt);
  }
  requestAnimationFrame(loop);
})();
