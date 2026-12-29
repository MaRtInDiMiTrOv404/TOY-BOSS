'use strict';
/* =====================================================================
   18_v51.js — v5.1 „Секси град“: постижения, златни зъбни колела (колекция),
   градски събития, седмично предизвикателство, кариерна статистика,
   аналогов километраж, време (слънце/облаци/дъжд) и FPS брояч.
   Всичко е в Save.data.v51 — стари сейфове се мигрират с празни стойности.
   ===================================================================== */
const COLLECTIBLES = [
  { id: 'gear_park', map: 'town', x: 31, y: 63, hint: 'Парк „Свобода“, край фонтана' },
  { id: 'gear_kinder', map: 'town', x: 28, y: 21, hint: 'Дворът на детската градина' },
  { id: 'gear_school', map: 'town', x: 66, y: 56, hint: 'До киоска при училището' },
  { id: 'gear_center', map: 'town', x: 75, y: 38, hint: 'Центърът, пред магазина' },
  { id: 'gear_farm', map: 'town', x: 170, y: 20, hint: 'Пасището на фермата' },
  { id: 'gear_lozata', map: 'town', x: 114, y: 60, hint: 'Квартал „Лозата“, на юг от ханчето' },
  { id: 'gear_salon', map: 'town', x: 160, y: 64, hint: 'Пред автосалона „Врум“' },
  { id: 'gear_factory', map: 'town', x: 126, y: 19, hint: 'Пред цеха за играчки' },
  { id: 'gear_pond', map: 'othertown', x: 15, y: 23, hint: 'Другият град, край езерцето' },
  { id: 'gear_tavern', map: 'othertown', x: 44, y: 12, hint: 'Другият град, пред кръчмата' },
  { id: 'gear_lake', map: 'forest', x: 11, y: 14, hint: 'Гората, южно от горското езерце' },
  { id: 'gear_clearing', map: 'forest', x: 32, y: 42, hint: 'Поляната при обора на коня' },
];
const ACHIEVEMENTS = [
  { id: 'first_money', icon: '💰', n: 'Първи пари', desc: 'Спечели общо 100 лв', need: 100, reward: 15, cur: () => Save.data.stats.earnTotal || 0 },
  { id: 'rich_1k', icon: '🤑', n: 'Хилядарка', desc: 'Дръж 1 000 лв в брой', need: 1000, reward: 40, cur: () => Save.data.money },
  { id: 'rich_10k', icon: '👑', n: 'Десет хиляди', desc: 'Дръж 10 000 лв в брой', need: 10000, reward: 200, cur: () => Save.data.money },
  { id: 'deals_10', icon: '🤝', n: 'Търговец', desc: 'Направи 10 продажби на деца', need: 10, reward: 30, cur: () => Save.data.deals || 0 },
  { id: 'sales_25', icon: '🌐', n: 'Онлайн бос', desc: '25 поръчки от сайта', need: 25, reward: 60, cur: () => Save.data.site.sales || 0 },
  { id: 'lesson_1', icon: '🎓', n: 'Първи урок', desc: 'Завърши урок в Академията', need: 1, reward: 20, cur: () => Save.data.stats.lessons || 0 },
  { id: 'cert_3', icon: '🏅', n: 'Сертифициран', desc: 'Вземи 3 сертификата', need: 3, reward: 80, cur: () => (Save.data.academy.certs || []).length },
  { id: 'cert_all', icon: '🎩', n: 'Магистър на бизнеса', desc: 'Всички 12 сертификата (4×3)', need: 12, reward: 400, cur: () => (Save.data.academy.certs || []).length },
  { id: 'produced_100', icon: '🏭', n: 'Фабрикант', desc: 'Произведи 100 играчки в цеха', need: 100, reward: 70, cur: () => Save.data.stats.produced || 0 },
  { id: 'wood_100', icon: '🪵', n: 'Дървар', desc: 'Продай 100 трупи дърва', need: 100, reward: 50, cur: () => Save.data.stats.woodSold || 0 },
  { id: 'meals_10', icon: '🍽', n: 'Хранен бос', desc: 'Яж 10 пъти', need: 10, reward: 25, cur: () => Save.data.stats.meals || 0 },
  { id: 'drive_5km', icon: '🚗', n: 'Шофьор', desc: 'Измини 5 км с превозно средство', need: 5, reward: 40, cur: () => Save.data.v51.driveKm || 0, fmt: v => v.toFixed(1) },
  { id: 'speed_100', icon: '🏎', n: 'Сто километра', desc: 'Вдигни 100 км/ч', need: 100, reward: 60, cur: () => Save.data.v51.topKmh || 0 },
  { id: 'collect_6', icon: '⚙️', n: 'Колекционер', desc: 'Намери 6 златни зъбни колела', need: 6, reward: 60, cur: () => Object.keys(Save.data.v51.collectibles || {}).length },
  { id: 'collect_all', icon: '✨', n: 'Златният комплект', desc: 'Намери всички 12 златни зъбни колела', need: 12, reward: 250, cur: () => Object.keys(Save.data.v51.collectibles || {}).length },
  { id: 'day_7', icon: '📅', n: 'Седмица бос', desc: 'Стигни до ден 7', need: 7, reward: 50, cur: () => Game.day },
  { id: 'rep_25', icon: '★', n: 'Любимец на квартала', desc: 'Репутация 25', need: 25, reward: 50, cur: () => Save.data.rep || 0 },
  { id: 'events_5', icon: '🎉', n: 'Градски човек', desc: 'Преживей 5 градски събития', need: 5, reward: 40, cur: () => Save.data.v51.eventsSeen || 0 },
];
const CITY_EVENTS = {
  market: { icon: '🧺', n: 'Градски пазар', desc: 'Пазарният ден носи +12% трафик към сайта ти.', siteMult: 1.12 },
  promo: { icon: '🏷', n: 'Промоция в града', desc: '+8% трафик към сайта и боядисване на кола/бус на половин цена в автосалона.', siteMult: 1.08 },
  festival: { icon: '🎉', n: 'Празник на играчката', desc: 'Градът празнува: +15% трафик към сайта и конфети в парка.', siteMult: 1.15 },
  traffic: { icon: '🚦', n: 'Задръстване', desc: 'Трафикът пълзи — карай внимателно, светофарът работи.', siteMult: 1 },
};
const WEEKLY = [
  { id: 'earn', label: 'Спечели 800 лв тази седмица', need: 800, reward: 120, cur: () => Save.data.stats.earnTotal || 0 },
  { id: 'sales', label: 'Продай 15 поръчки от сайта тази седмица', need: 15, reward: 120, cur: () => Save.data.site.sales || 0 },
  { id: 'produce', label: 'Произведи 60 играчки в цеха тази седмица', need: 60, reward: 130, cur: () => Save.data.stats.produced || 0 },
  { id: 'drive', label: 'Измини 8 км с превозно средство тази седмица', need: 8, reward: 100, cur: () => Save.data.v51.driveKm || 0, fmt: v => v.toFixed(1) },
  { id: 'lessons', label: 'Завърши 4 урока в Академията тази седмица', need: 4, reward: 110, cur: () => Save.data.stats.lessons || 0 },
];
const PAINTS = [
  ['#d62828', 'Червена'], ['#2563eb', 'Синя'], ['#16a34a', 'Зелена'], ['#f59e0b', 'Оранжева'],
  ['#ec4899', 'Розова'], ['#7c3aed', 'Лилава'], ['#0f766e', 'Тюркоаз'], ['#111827', 'Черна'],
  ['#f8fafc', 'Бяла'], ['#facc15', 'Жълта'],
];

const V51 = {
  _t: 0, _fpsT: 0, _frames: 0, _speedoT: 0, _dispKmh: 0, _checking: false,
  D() { return Save.data.v51; },
  // ---------- време ----------
  weatherKind() {
    if (Save.data.rain) return 'rain';
    return hash2(Game.day * 3 + 7, 11) < 0.38 ? 'cloudy' : 'sunny';
  },
  weatherIcon() { const w = this.weatherKind(); return w === 'rain' ? '🌧' : w === 'cloudy' ? '⛅' : '☀️'; },
  weatherText() { const w = this.weatherKind(); return w === 'rain' ? 'Дъжд — трафикът е по-бавен' : w === 'cloudy' ? 'Облачно' : 'Слънчево'; },
  // ---------- градски събития ----------
  eventId() { const e = this.D().event; return e && e.day === Game.day ? e.id : null; },
  eventDef() { const id = this.eventId(); return id ? CITY_EVENTS[id] : null; },
  eventText() { const d = this.eventDef(); return d ? d.icon + ' ' + d.n : ''; },
  ensureEvent(forceId) {
    const e = this.D().event;
    if (!forceId && e.day === Game.day) return e.id;
    let id = forceId || null;
    if (!id) {
      const r = hash2(Game.day * 17 + 3, 29);
      id = r < 0.30 ? 'market' : r < 0.52 ? 'festival' : r < 0.74 ? 'promo' : r < 0.92 ? 'traffic' : null;
    }
    e.id = id; e.day = Game.day;
    if (id) this.D().eventsSeen = (this.D().eventsSeen || 0) + 1;
    return id;
  },
  announceEvent() {
    const e = this.D().event, d = this.eventDef();
    if (!d || e.announcedDay === Game.day) return;
    e.announcedDay = Game.day;
    UI.toast(d.icon + ' <b>' + d.n + '</b> днес! ' + d.desc, 5600);
    Save.news(d.icon + ' ' + d.n + ' в града.');
    if (typeof TG !== 'undefined') TG.notify('Градски новини', d.icon + ' ' + d.n + ': ' + d.desc);
    Save.save(); UI.hud();
  },
  // ---------- седмично предизвикателство ----------
  ensureChallenge() {
    const week = Math.floor((Game.day - 1) / 7);
    const ch = this.D().challenge;
    if (ch.week !== week || !ch.id) {
      const def = WEEKLY[week % WEEKLY.length];
      ch.week = week; ch.id = def.id; ch.base = def.cur(); ch.claimed = false;
    }
    return ch;
  },
  challengeDef() { const ch = this.ensureChallenge(); return WEEKLY.find(w => w.id === ch.id) || WEEKLY[0]; },
  challengeProgress() { const ch = this.ensureChallenge(), def = this.challengeDef(); return clamp(def.cur() - (ch.base || 0), 0, def.need); },
  claimChallenge() {
    const ch = this.ensureChallenge(), def = this.challengeDef();
    if (ch.claimed || this.challengeProgress() < def.need) return false;
    ch.claimed = true; Ledger.earn(def.reward, 'misc'); SFX.play('achievement');
    if (Game.player) Game.confetti(Game.player.x, Game.player.y, 44);
    UI.toast('🏆 Седмично предизвикателство готово: ' + def.label + ' (+' + def.reward + ' лв)', 4600);
    Save.save(); UI.hud();
    return true;
  },
  // ---------- постижения ----------
  unlockedCount() { return Object.keys(this.D().achievements || {}).length; },
  checkAchievements(quiet) {
    if (this._checking || Game.state === 'menu') return [];
    this._checking = true;
    const newly = [];
    try {
      for (const a of ACHIEVEMENTS) {
        if (this.D().achievements[a.id]) continue;
        if (a.cur() >= a.need) { this.D().achievements[a.id] = Game.day; newly.push(a); }
      }
      let rewardSum = 0;
      for (const a of newly) { rewardSum += a.reward; Ledger.earn(a.reward, 'misc'); Save.news('🏆 Постижение: ' + a.n); }
      if (newly.length && !quiet) {
        SFX.play('achievement');
        if (Game.player) Game.confetti(Game.player.x, Game.player.y, newly.length > 3 ? 70 : 40);
        if (newly.length > 1) UI.toast('🏆 <b>' + newly.length + ' постижения</b> отключени (+' + rewardSum + ' лв) — раница → „🏆 Бос“.', 4500, null, { priority: 2, group: 'ach' });
        else UI.toast('🏆 Постижение: <b>' + newly[0].icon + ' ' + newly[0].n + '</b> (+' + newly[0].reward + ' лв)', 4200, null, { priority: 2, group: 'ach' });
      }
      if (newly.length) { Save.save(); UI.hud(); }
    } finally { this._checking = false; }
    return newly;
  },
  // ---------- колекция: златни зъбни колела ----------
  collectCount() { return Object.keys(this.D().collectibles || {}).length; },
  collectAt(id) {
    const c = COLLECTIBLES.find(x => x.id === id);
    if (!c || this.D().collectibles[id]) return false;
    this.D().collectibles[id] = Game.day;
    Ledger.earn(15, 'misc'); SFX.play('collect');
    if (Game.player) Game.confetti(Game.player.x, Game.player.y, 26);
    UI.toast('⚙️ Златно зъбно колело ' + this.collectCount() + '/' + COLLECTIBLES.length + ' (+15 лв)! ' +
      (this.collectCount() >= COLLECTIBLES.length ? 'Комплектът е пълен — легенда!' : 'Още ' + (COLLECTIBLES.length - this.collectCount()) + ' са скрити из града, другия град и гората.'), 4600);
    Save.news('⚙️ Намерено златно зъбно колело (' + this.collectCount() + '/' + COLLECTIBLES.length + ').');
    Save.save(); UI.hud(); this.checkAchievements();
    return true;
  },
  tickCollectibles() {
    if (!Game.player || Game.state !== 'play') return;
    for (const c of COLLECTIBLES) {
      if (c.map !== Game.mapId || this.D().collectibles[c.id]) continue;
      if (dist(Game.player.x, Game.player.y, c.x * TILE + 16, c.y * TILE + 16) < 34) { this.collectAt(c.id); break; }
    }
  },
  // ---------- шофиране: статистика ----------
  driveTick(movedPx, kmh) {
    const d = this.D();
    d.driveKm = (d.driveKm || 0) + movedPx / 10000;
    if (kmh > (d.topKmh || 0)) d.topKmh = Math.round(kmh);
  },
  // ---------- главен тик (вика се от 07_main) ----------
  tick(dt) {
    if (Game.state === 'menu') return;
    this._frames++; this._fpsT += dt;
    if (this._fpsT >= 0.5) {
      const fps = Math.round(this._frames / this._fpsT);
      this._frames = 0; this._fpsT = 0;
      const e = document.getElementById('fpsHud');
      if (e && Save.data.settings.showFps) e.textContent = fps + ' FPS · ' + Math.round(Render._frameMs) + ' ms';
    }
    this._t += dt;
    if (this._t >= 1) {
      this._t = 0;
      this.ensureEvent(); this.announceEvent(); this.ensureChallenge();
      this.checkAchievements();
      if (this.eventId() === 'festival' && Game.mapId === 'town' && Game.player && Math.random() < 0.5)
        Game.confetti(31 * TILE, 63 * TILE, 10);
    }
    this.tickCollectibles();
    this.paintSpeedo(dt);
  },
  start() {
    this.ensureEvent(); this.ensureChallenge();
    setTimeout(() => { this.announceEvent(); this.checkAchievements(); }, 900);
  },
  // ---------- аналогов километраж ----------
  paintSpeedo(dt) {
    const cv = document.getElementById('speedo');
    if (!cv) return;
    const driving = !!Game.driving && Game.state !== 'menu';
    if (cv.classList.contains('hidden') === driving) cv.classList.toggle('hidden', !driving);
    if (!driving) { this._dispKmh = 0; return; }
    cv.classList.toggle('cart', Game.driving === 'horseCart');
    this._speedoT -= (dt || 0.016);
    if (this._speedoT > 0) return;
    this._speedoT = 1 / 30; // 30 fps стигат за плавна стрелка, пести батерия
    const p = Game.player, spec = VEHICLE_SPEC[Game.driving];
    const kmh = Math.abs(p.speed || 0) * KMH_FACTOR;
    this._dispKmh += (kmh - this._dispKmh) * 0.35; // плавна стрелка с лека инерция
    if (Math.abs(this._dispKmh - kmh) < 0.15) this._dispKmh = kmh;
    const x = cv.getContext('2d'), S = cv.width, cx = S / 2, cy = S / 2, R = S / 2 - 8;
    const night = typeof Render !== 'undefined' ? Render.nightAmount() : 0;
    const max = spec.kmhMax, ratio = clamp(this._dispKmh / max, 0, 1);
    const ang = r => Math.PI * 0.75 + r * Math.PI * 1.5;
    x.clearRect(0, 0, S, S);
    // корпус: стъкло + пръстен (свети нощем)
    const g = x.createRadialGradient(cx, cy - R * 0.35, R * 0.15, cx, cy, R);
    g.addColorStop(0, night > 0.4 ? '#26324d' : '#334155'); g.addColorStop(0.75, '#141b2a'); g.addColorStop(1, '#0a0f1a');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 6.29); x.fill();
    x.lineWidth = 5; x.strokeStyle = night > 0.4 ? 'rgba(125,211,252,0.95)' : 'rgba(255,207,92,0.9)';
    x.beginPath(); x.arc(cx, cy, R - 3, 0, 6.29); x.stroke();
    x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,0.25)';
    x.beginPath(); x.arc(cx, cy, R - 9, 0, 6.29); x.stroke();
    // червена зона
    x.lineWidth = 9; x.strokeStyle = 'rgba(239,68,68,0.85)';
    x.beginPath(); x.arc(cx, cy, R - 17, ang(0.8), ang(1)); x.stroke();
    // деления и цифри
    const step = max <= 60 ? 10 : 20;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let v = 0; v <= max; v += step / 2) {
      const r = v / max, a = ang(r), major = v % step === 0;
      const r1 = R - (major ? 26 : 20), r2 = R - 13;
      x.lineWidth = major ? 3 : 1.6; x.strokeStyle = r > 0.8 ? '#fca5a5' : '#e2e8f0';
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      x.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      x.stroke();
      if (major) {
        x.fillStyle = r > 0.8 ? '#fca5a5' : '#f8fafc';
        x.font = '800 ' + (max <= 60 ? 17 : 15) + 'px system-ui, sans-serif';
        x.fillText(String(v), cx + Math.cos(a) * (R - 40), cy + Math.sin(a) * (R - 40));
      }
    }
    // оборотомер (кола/бус) — дъга според газ + скорост; за каруцата — подкова
    if (Game.driving !== 'horseCart') {
      const rpm = clamp(0.14 + ratio * 0.62 + (p.gas || 0) * 0.24, 0, 1);
      x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.14)';
      x.beginPath(); x.arc(cx, cy, R - 56, ang(0), ang(1)); x.stroke();
      x.strokeStyle = rpm > 0.82 ? '#ef4444' : '#38bdf8';
      x.beginPath(); x.arc(cx, cy, R - 56, ang(0), ang(rpm)); x.stroke();
      x.fillStyle = '#94a3b8'; x.font = '700 10px system-ui, sans-serif';
      x.fillText('RPM ×1000', cx, cy - R * 0.42);
    } else {
      x.font = '26px system-ui, sans-serif'; x.fillText('🐴', cx, cy - R * 0.42);
    }
    // стрелка
    const a = ang(ratio);
    x.save(); x.translate(cx, cy); x.rotate(a);
    x.fillStyle = '#ffcf5c';
    x.beginPath(); x.moveTo(-14, -3.4); x.lineTo(R - 24, 0); x.lineTo(-14, 3.4); x.closePath(); x.fill();
    x.restore();
    x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(cx, cy, 8, 0, 6.29); x.fill();
    x.fillStyle = '#141b2a'; x.beginPath(); x.arc(cx, cy, 3.6, 0, 6.29); x.fill();
    // цифрова скорост + предавка + индикатори газ/спирачка/ръчна
    const gear = p.speed > 3 ? 'D' : p.speed < -3 ? 'R' : 'N';
    x.fillStyle = '#ffffff'; x.font = '900 34px system-ui, sans-serif';
    x.fillText(String(Math.round(kmh)), cx - 8, cy + R * 0.46);
    x.fillStyle = '#cbd5e1'; x.font = '700 12px system-ui, sans-serif';
    x.fillText('км/ч', cx + 30, cy + R * 0.46);
    x.font = '900 17px system-ui, sans-serif';
    x.fillStyle = gear === 'R' ? '#fca5a5' : gear === 'D' ? '#5cf2a8' : '#e2e8f0';
    x.fillText(gear, cx, cy + R * 0.72);
    const ind = (dx, label, on, col) => {
      x.fillStyle = on ? col : 'rgba(255,255,255,0.16)';
      x.beginPath(); x.arc(cx + dx, cy + R * 0.72, 11, 0, 6.29); x.fill();
      x.fillStyle = on ? '#0a0f1a' : '#94a3b8'; x.font = '900 10px system-ui, sans-serif';
      x.fillText(label, cx + dx, cy + R * 0.72 + 0.5);
    };
    ind(-44, 'ГАЗ', (p.gas || 0) > 0, '#5cf2a8');
    ind(44, p.handbrake ? '🅿' : 'СПИР', !!p.braking, p.handbrake ? '#fbbf24' : '#f87171');
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  },
  // ---------- панел: постижения / колекция / предизвикателство / кариера ----------
  paintHub(body) {
    this.ensureEvent(); this.ensureChallenge();
    const d = this.eventDef();
    body.appendChild(el('div', 'auto-banner ok', this.weatherIcon() + ' <b>' + this.weatherText() + '</b>' +
      (d ? ' · ' + d.icon + ' <b>' + d.n + '</b> — ' + d.desc : ' · Днес няма градско събитие — спокоен ден за бизнес.')));
    const ch = this.ensureChallenge(), def = this.challengeDef(), prog = this.challengeProgress();
    const chRow = el('div', 'client');
    chRow.appendChild(el('div', '', '<b>🏆 Седмично предизвикателство</b><small>' + def.label + ' — ' +
      (def.fmt ? def.fmt(prog) : Math.floor(prog)) + '/' + def.need + ' · награда ' + def.reward + ' лв</small>' +
      UI.bar(def.need ? prog / def.need * 100 : 0, '#f59e0b')));
    chRow.appendChild(UI.btn(ch.claimed ? 'Взето ✓' : 'Вземи ' + def.reward + ' лв',
      prog >= def.need && !ch.claimed ? 'primary small' : 'small',
      () => { this.claimChallenge(); UI.openBag('boss'); }, ch.claimed || prog < def.need));
    body.appendChild(chRow);

    body.appendChild(el('h3', '', '🏆 Постижения (' + this.unlockedCount() + '/' + ACHIEVEMENTS.length + ')'));
    const grid = el('div', 'grid'); body.appendChild(grid);
    for (const a of ACHIEVEMENTS) {
      const got = !!this.D().achievements[a.id], cur = a.cur();
      const cell = el('div', 'item ach' + (got ? ' got' : ''),
        '<b>' + a.icon + ' ' + a.n + (got ? ' ✓' : '') + '</b><span>' +
        (a.fmt ? a.fmt(Math.min(cur, a.need)) : Math.min(Math.floor(cur), a.need)) + '/' + a.need + '</span><em>' +
        a.desc + ' · +' + a.reward + ' лв</em>' + UI.bar(a.need ? clamp(cur / a.need * 100, 0, 100) : 0, got ? '#22c55e' : '#f59e0b'));
      grid.appendChild(cell);
    }

    body.appendChild(el('h3', '', '⚙️ Златни зъбни колела (' + this.collectCount() + '/' + COLLECTIBLES.length + ')'));
    body.appendChild(el('p', 'small muted', '12 скрити из града, другия град и гората. Всяко дава +15 лв, комплектът — постижение за 250 лв. Светят и се въртят — оглеждай се!'));
    const cg = el('div', 'grid'); body.appendChild(cg);
    COLLECTIBLES.forEach((c, i) => {
      const got = !!this.D().collectibles[c.id];
      cg.appendChild(el('div', 'item ach' + (got ? ' got' : ''),
        '<b>' + (got ? '⚙️' : '❔') + ' Колело ' + (i + 1) + (got ? ' ✓' : '') + '</b><em>' +
        (got ? 'Намерено: ' + c.hint : 'Подсказка: ' + c.hint) + '</em>'));
    });

    body.appendChild(el('h3', '', '📈 Кариера на боса'));
    const st = Save.data.stats, certs = (Save.data.academy.certs || []).length;
    const career = el('div', 'grid'); body.appendChild(career);
    [['💰 Спечелени общо', UI.fmt(st.earnTotal || 0) + ' лв'], ['🧾 Похарчени общо', UI.fmt(st.spendTotal || 0) + ' лв'],
     ['🌐 Поръчки от сайта', Save.data.site.sales || 0], ['🤝 Продажби на деца', Save.data.deals || 0],
     ['🎓 Сертификати', certs + '/12'], ['🏭 Произведени', st.produced || 0],
     ['🪵 Продадени трупи', st.woodSold || 0], ['🚗 Изминати км', (this.D().driveKm || 0).toFixed(1)],
     ['🏎 Топ скорост', Math.round(this.D().topKmh || 0) + ' км/ч'], ['📅 Ден', Game.day],
     ['🏆 Постижения', this.unlockedCount() + '/' + ACHIEVEMENTS.length],
     ['⚙️ Зъбни колела', this.collectCount() + '/' + COLLECTIBLES.length]].forEach(([n, v]) =>
      career.appendChild(el('div', 'item', '<b>' + n + '</b><span>' + v + '</span>')));
  },
};
// градското събитие влияе на трафика към сайта (върху v5 обвивката)
if (typeof Site !== 'undefined' && Site.trafficMult) {
  const _tm = Site.trafficMult.bind(Site);
  Site.trafficMult = function () {
    const d = V51.eventDef();
    return _tm() * (d ? d.siteMult : 1);
  };
}
// конфети при сертификат
if (typeof Academy !== 'undefined' && Academy.submitTest) {
  const _st = Academy.submitTest.bind(Academy);
  Academy.submitTest = function (track, lvl, answers) {
    const r = _st(track, lvl, answers);
    if (r && r.pass && Game.player) Game.confetti(Game.player.x, Game.player.y, 52);
    if (r && r.pass) setTimeout(() => V51.checkAchievements(), 350);
    return r;
  };
}
UI.achievements = function () {
  UI.openPanel('achievements', '🏆 Постижения, колекция и кариера', body => V51.paintHub(body), { cls: 'wide' });
};
(function () {
  const b = document.getElementById('btnAch');
  if (b) b.onclick = () => { SFX.init(); SFX.play('click'); UI.achievements(); };
})();
