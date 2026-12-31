'use strict';
/* =====================================================================
   ИГРАЧКОВИЯТ БОС v5.4 — 01_core.js
   Утилити, звук + музика, запазване, вход (клавиатура + докосване)
   ===================================================================== */
const TILE = 32;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
function rand(a = 1, b) { return b === undefined ? Math.random() * a : a + Math.random() * (b - a); }
function randi(a, b) { return Math.floor(rand(a, b + 1)); }
function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function weighted(pairs) { let sum = 0; for (const p of pairs) sum += p[1]; let r = Math.random() * sum; for (const p of pairs) { r -= p[1]; if (r <= 0) return p[0]; } return pairs[pairs.length - 1][0]; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177 | 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ---------- звук ----------
const SFX = {
  ctx: null, on: true,
  init() { if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (AC) { this.ctx = new AC(); Music.init(); Rain.init(); } },
  tone(f0, f1, dur, type = 'sine', vol = 0.12, delay = 0) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  play(name) {
    if (!this.ctx || !this.on || Save.data.sfx === false) return;
    switch (name) {
      case 'coin': this.tone(880, 1320, 0.12, 'triangle', 0.12); this.tone(1320, 1760, 0.15, 'triangle', 0.1, 0.08); break;
      case 'steal': this.tone(300, 600, 0.15, 'sine', 0.1); break;
      case 'alert': this.tone(600, 300, 0.25, 'square', 0.08); this.tone(600, 300, 0.25, 'square', 0.08, 0.3); break;
      case 'caught': this.tone(400, 120, 0.5, 'sawtooth', 0.1); break;
      case 'craft': this.tone(500, 900, 0.1, 'triangle', 0.1); this.tone(900, 1400, 0.15, 'triangle', 0.1, 0.1); break;
      case 'click': this.tone(700, 500, 0.05, 'sine', 0.08); break;
      case 'deny': this.tone(200, 150, 0.12, 'square', 0.06); break;
      case 'pack': this.tone(200, 800, 0.3, 'triangle', 0.1); break;
      case 'rare': this.tone(660, 990, 0.2, 'triangle', 0.12); this.tone(990, 1320, 0.3, 'triangle', 0.12, 0.15); break;
      case 'ur': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.35, 'triangle', 0.12, i * 0.08)); break;
      case 'bid': this.tone(440, 520, 0.08, 'square', 0.06); break;
      case 'hammer': this.tone(150, 80, 0.2, 'square', 0.1); break;
      case 'gather': this.tone(350, 450, 0.08, 'triangle', 0.08); break;
      case 'boot': [330, 440, 660, 880].forEach((f, i) => this.tone(f, f, 0.2, 'square', 0.05, i * 0.12)); break;
      case 'moo': this.tone(180, 120, 0.5, 'sawtooth', 0.08); break;
      case 'horn': this.tone(440, 440, 0.25, 'square', 0.08); this.tone(554, 554, 0.25, 'square', 0.08, 0.05); break;
      case 'engine': this.tone(90, 160, 0.4, 'sawtooth', 0.07); break;
      case 'msg': this.tone(520, 880, 0.08, 'sine', 0.1); break;
      case 'tg': this.tone(880, 880, 0.08, 'sine', 0.1); this.tone(1174, 1174, 0.14, 'sine', 0.1, 0.09); break;
      case 'pop': this.tone(300, 520, 0.07, 'sine', 0.09); break;
      case 'shot': this.tone(220, 40, 0.22, 'sawtooth', 0.22); this.tone(900, 120, 0.12, 'square', 0.14); break;
      case 'airshot': this.tone(700, 180, 0.1, 'triangle', 0.12); break;
      case 'splash': this.tone(420, 140, 0.28, 'sine', 0.1); this.tone(800, 300, 0.18, 'triangle', 0.06, 0.05); break;
      case 'reel': this.tone(1200, 1500, 0.05, 'square', 0.04); break;
      case 'whoosh': this.tone(500, 120, 0.22, 'sine', 0.06); break;
      case 'siren': for (let i = 0; i < 4; i++) this.tone(i % 2 ? 740 : 560, i % 2 ? 740 : 560, 0.22, 'square', 0.05, i * 0.22); break;
      case 'jaildoor': this.tone(140, 60, 0.3, 'square', 0.12); this.tone(320, 150, 0.16, 'square', 0.08, 0.3); break;
      case 'bark': this.tone(220, 150, 0.1, 'sawtooth', 0.09); this.tone(200, 130, 0.1, 'sawtooth', 0.09, 0.13); break;
      case 'meow': this.tone(520, 760, 0.28, 'sine', 0.06); break;
      case 'bird': this.tone(1400, 1900, 0.08, 'sine', 0.04); this.tone(1700, 1200, 0.1, 'sine', 0.04, 0.09); break;
      case 'fail': this.tone(300, 180, 0.35, 'sawtooth', 0.09); break;
      case 'swoosh': this.tone(200, 900, 0.18, 'triangle', 0.07); break;
      case 'chainsaw': this.tone(95, 210, 0.22, 'sawtooth', 0.055); this.tone(150, 260, 0.18, 'square', 0.035, 0.05); break;
      case 'treefall': this.tone(180, 45, 0.55, 'sawtooth', 0.09); this.tone(90, 40, 0.35, 'square', 0.07, 0.28); break;
      case 'horse': this.tone(520, 760, 0.16, 'sawtooth', 0.045); this.tone(700, 430, 0.22, 'sawtooth', 0.04, 0.13); break;
      case 'brake': this.tone(900, 650, 0.16, 'sine', 0.035); break;
      case 'hoof': this.tone(150, 90, 0.07, 'square', 0.05); this.tone(120, 75, 0.06, 'square', 0.04, 0.09); break;
      case 'creak': this.tone(240, 180, 0.18, 'sawtooth', 0.025); break;
      case 'achievement': [659, 784, 988, 1319].forEach((f, i) => this.tone(f, f, 0.28, 'triangle', 0.11, i * 0.09)); break;
      case 'collect': this.tone(1046, 1568, 0.16, 'triangle', 0.1); this.tone(1568, 2093, 0.22, 'triangle', 0.09, 0.1); break;
      case 'levelup': [392, 523, 659, 784].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.1, i * 0.1)); break;
      case 'moto': this.tone(70, 220, 0.35, 'sawtooth', 0.07); this.tone(140, 330, 0.3, 'square', 0.035, 0.06); break;
      case 'motohorn': this.tone(880, 880, 0.14, 'square', 0.06); this.tone(880, 880, 0.14, 'square', 0.06, 0.18); break;
      case 'baby': this.tone(990, 1320, 0.14, 'triangle', 0.09); this.tone(1320, 1760, 0.2, 'triangle', 0.08, 0.12); break;
    }
  }
};

// ---------- музика (лека чиптюн генерация) ----------
const Music = {
  on: true, _next: 0, _step: 0, _timer: null, _noise: null,
  SCALE: [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33],
  init() {
    if (this._timer || !SFX.ctx) return;
    const c = SFX.ctx, len = c.sampleRate * 0.4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    this._noise = buf;
    this._next = c.currentTime + 0.2;
    this._timer = setInterval(() => this.tick(), 60);
  },
  note(c, f, t, dur, type, vol) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
  },
  hat(c, t, vol) {
    const s = c.createBufferSource(); s.buffer = this._noise;
    const g = c.createGain(); g.gain.value = vol; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + 0.06);
  },
  tick() {
    if (!SFX.ctx || !this.on || !SFX.on || Game.state === 'menu' || Save.data.music === false) return;
    const c = SFX.ctx;
    while (this._next < c.currentTime + 0.2) {
      const t = this._next, s = this._step;
      if (s % 8 === 0) { const bass = [110, 110, 98, 87.31][Math.floor(s / 8) % 4]; this.note(c, bass, t, 0.9, 'triangle', 0.045); this.note(c, bass * 2, t, 0.4, 'sine', 0.03); }
      if (s % 2 === 0) this.hat(c, t, 0.011);
      if (s % 8 === 4) this.hat(c, t, 0.02);
      if ((s * 7 + Math.floor(s / 8) * 3) % 16 < 9 && Math.random() < 0.8) {
        const idx = (s * 5 + Math.floor(hash2(s, Math.floor(s / 8)) * 3)) % this.SCALE.length;
        this.note(c, this.SCALE[idx] * (hash2(s, 3) > 0.8 ? 2 : 1), t, 0.24, 'square', 0.02);
      }
      this._next += 0.27; this._step++;
    }
  }
};

// ---------- дъжд (шум) ----------
const Rain = {
  on: false, _src: null, _g: null,
  init() {
    if (this._g || !SFX.ctx) return;
    const c = SFX.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
    this._src = c.createBufferSource(); this._src.buffer = buf; this._src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    this._g = c.createGain(); this._g.gain.value = 0;
    this._src.connect(f); f.connect(this._g); this._g.connect(c.destination); this._src.start();
  },
  set(on) {
    this.on = on && !!SFX.ctx && SFX.on && Save.data.sfx !== false;
    if (this._g) this._g.gain.linearRampToValueAtTime(this.on ? 0.035 : 0, SFX.ctx.currentTime + 0.5);
  }
};

// ---------- запазване: 3 слота (профила) + миграция от стария формат ----------
const SAVE_KEY = 'toyboss_save_v4'; // стар формат (един сейф) — мигрира в слот 1 и се огледално обновява
const SLOT_KEY = n => 'toyboss_slot_' + n;
const META_KEY = 'toyboss_meta';
const Save = {
  data: null, slot: 1, meta: null, _metaT: 0,
  defaults() {
    return {
      money: 5, inv: {}, cards: [], cardSeq: 1,
      rep: 0, warnings: 0, deals: 0, packsOpened: 0, blacklistUntil: 0, setsDone: {}, duelsWon: 0, duelsLost: 0, scamsWon: 0, scamsCaught: 0,
      owned: { bike: false, cart: false, phone: false, computer: false, car: false, van: false, scooter: false, motor: false, barn: false, milker: false, hayloft: false, bigfence: false, alarmlink: false, warehouse: false, dairy: false, manager: false, bot: false, dropship: false, villa: false, chainsaw: false, horseCart: false },
      ads: { campaigns: [], summary: null }, funnel: { tofu: null, mofu: null, bofu: null }, cert: { marketing: false, web: false, logistics: false }, cn: [], wh: {}, jobsDone: [], job: null, cardgame: null,
      site: { created: false, name: '', domain: 'mysite.bg', style: 0, items: [], sales: 0, adUntil: 0, adPower: 1, orders: [], nextOrder: 30, visits: 0, html: '', quality: 0, totalEarned: 0, recent: [], ivan: { n: 0, sum: 0 } },
      managerPaidDay: 0,
      farm: { animals: [], hay: 0, van: [], nextEvent: 60, escaped: 0, collected: 0, clean: 80, breedNext: {}, lastFarmDay: 1, born: 0, sold: 0, soldEarned: 0, hayWarnDay: 0 },
      logistics: { shelf: {}, shelfCap: 200, vanCargo: {}, vanCap: 99, customs: [] },
      ivanFarm: { n: 0, sum: 0, items: {}, served: 0, fed: 0, cleaned: 0, hayUsed: 0 },
      forest: { trees: {}, cartWood: 0, cartCap: 30, chopped: 0, sold: 0, earned: 0, sawLevel: 0, cartLevel: 0, contract: null, contractsDone: 0 },
      vehicles: { car: null, van: null, horseCart: null, scooter: null, motor: null },
      police: { heat: 0, arrests: 0, honks: 0, jailed: 0 },
      crimes: { bought: 0, sold: 0, lieTold: 0 },
      olx: { list: [], inbox: [], shop: [], shopDay: 0, sold: 0, bought: 0, scammed: 0, nextBuyer: 45 },
      bourse: { stocks: { LB: 22, PE: 8, KH: 15, KM: 30 }, own: {}, day: 1 },
      msgs: { tg: [], msgr: [], unread: 0, nextClient: 40 },
      quests: { day: 0, list: [] },
      hits: {},
      pt: { day: 0, cand: [] },
      ledger: { day: 1, today: { earn: {}, spend: {} }, hist: [] },
      loan: { amount: 0, takenDay: 0, repaid: 0 },
      petsDay: 0, rain: false, music: true, sfx: true,
      // ---- v5.0: академия, цех, храна, бизнес, tutorial (мигрират се за стари сейфове) ----
      version: 7.0, currency: 'EUR',
      // ---- v7.0: „Босът по график“ (25_schedule.js) — имот, производство, поръчки, дистрибутори, банка ----
      sched: { property: 0, ownedProps: {}, workers: 0, distributors: [], orders: [], clients: {}, rep: 0, stock: {}, wip: [], seq: 1, arrears: 0, bank: { balance: 0, firm: 0, taxPaid: 0, receipts: 0 }, stats: { produced: 0, delivered: 0, counterOk: 0, counterNo: 0, distSold: 0, distEarned: 0, fines: 0, confiscated: 0, rentPaid: 0, wagesPaid: 0, referrals: 0 }, lastDaily: 0, nextOrderAt: 0, guideSeen: false, lastSummary: '', sleptDay: 0 },
      settings: { quality: 'auto', mentor: true, bigText: false, showFps: false, reduceMotion: false, notify: 'less', view3d: true, lookSens: 1 },
      needs: { hunger: 100, energy: 100, meals: 0, warned30: false, warned15: false },
      academy: { tracks: { marketing: { level: 0, lessons: {}, best: {} }, shop: { level: 0, lessons: {}, best: {} }, production: { level: 0, lessons: {}, best: {} }, finance: { level: 0, lessons: {}, best: {} } }, certs: [] },
      factory: { owned: false, rented: false, rentDay: 0, machines: {}, queue: [], workers: 0, raw: { raw_plastic: 0, raw_fabric: 0, raw_electronics: 0, raw_packaging: 0, raw_paint: 0 }, produced: 0, defects: 0, soldMade: 0, lastTick: 0 },
      business: { rating: 4.2, ratingN: 12, reviews: [], returns: 0, negotiated: {}, negotiateDay: {}, kpi: { cogs: 0, revenue: 0, orders: 0, adSpend: 0 }, lowCashWarnDay: 0, taxPaid: 0 },
      tutorial: { step: 0, done: false, started: false, rewarded: {} },
      goals: { day: 0, list: [] },
      mentor: { lastDay: 0, idx: 0 },
      street: { rep: 0, done: 0, declined: 0 },
      vehiclesUp: { car: 0, van: 0, scooter: 0, motor: 0 },
      vehiclePaint: { car: '#d62828', van: '#f1f5f9', scooter: '#f43f5e', motor: '#111827' },
      // ---- v5.1: постижения, колекция, градски събития, седмично предизвикателство ----
      v51: { achievements: {}, collectibles: {}, event: { id: null, day: 0, announcedDay: 0 }, challenge: { week: -1, id: null, base: 0, claimed: false }, driveKm: 0, topKmh: 0, honks: 0, eventsSeen: 0 },
      // ---- v5.2: увод (само за нова игра), интерактивен tutorial, контекстни подсказки ----
      v52: { introSeen: false, tut: { step: 0, done: false, started: false, later: false, rewarded: {} }, seen: {}, chapters: {} },
      // ---- v5.3: продажба/раждане на животни, мотори, пълно обучение ----
      v53: { stats: { animalsBought: 0, animalsSold: 0, animalsBorn: 0, ivanServed: 0, motoKm: 0, bizSeen: 0 } },
      // ---- v5.4: магазин за оръжия, ловен курс, first-person лов, улов по кг ----
      v54: { weapons: {}, ammo: { pellets: 0, shells: 0, bullets22: 0, bullets308: 0 }, course: { enrolled: false, lessons: {}, cert: false, best: 0 }, catch: [], stats: { shots: 0, hits: 0, caught: 0, soldKg: 0, soldValue: 0, hunts: 0 } },
      // ---- v5.5: гориво (литри по превозно средство + туби), риболов (въдици/стръв/улов) ----
      v55: { fuel: { car: 40, van: 55, scooter: 6, motor: 12 }, cans: 0, lowWarn: {}, rods: {}, bait: { worm: 0, corn: 0, lure: 0 }, fishCatch: [], stats: { fuelBought: 0, fuelUsed: 0, cansUsed: 0, fishCaught: 0, fishSoldKg: 0, fishSoldValue: 0, casts: 0 } },
      stats: { sales: 0, ads: 0, lessons: 0, meals: 0, produced: 0, woodSold: 0, stockBought: 0, earnTotal: 0, spendTotal: 0 },
      lastSeen: 0,
      pos: { map: 'town', x: 75 * TILE, y: 40 * TILE },
      day: 1, clock: 9 * 60, playtime: 0, allowanceDay: 0, tavernDay: 0,
      news: [], mail: [{ from: 'Костенурка ОС', subj: 'Добре дошли!', body: 'Благодарим, че избрахте Костенурка ОС 95. За да изключите компютъра, натиснете Start. Сега с брочънер и задачник.' }]
    };
  },
  // метаданни за слотовете: активен слот + име/дата/пари/ден за всеки
  loadMeta() {
    let m = null;
    try { m = JSON.parse(localStorage.getItem(META_KEY) || 'null'); } catch (e) { }
    if (!m || typeof m !== 'object') m = { active: 1, slots: {} };
    if (!m.slots) m.slots = {};
    if (![1, 2, 3].includes(m.active)) m.active = 1;
    // миграция: стар един сейф (v4/v2/v1) → слот 1, без да се губи нищо
    try {
      if (!localStorage.getItem(SLOT_KEY(1)) && !localStorage.getItem(SLOT_KEY(2)) && !localStorage.getItem(SLOT_KEY(3))) {
        const legacy = localStorage.getItem(SAVE_KEY) || localStorage.getItem('toyboss_save_v2') || localStorage.getItem('toyboss_save_v1');
        if (legacy) {
          localStorage.setItem(SLOT_KEY(1), legacy);
          m.active = 1;
          if (!m.slots[1]) m.slots[1] = { name: 'Тошо', ts: Date.now() };
        }
      }
    } catch (e) { }
    this.meta = m; this.slot = m.active;
    return m;
  },
  saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(this.meta)); } catch (e) { } },
  slotRaw(n) { try { return localStorage.getItem(SLOT_KEY(n)); } catch (e) { return null; } },
  // информация за слот за менюто (без да се зарежда играта)
  slotInfo(n) {
    const raw = this.slotRaw(n);
    const meta = (this.meta && this.meta.slots[n]) || {};
    if (!raw) return { n, empty: true, name: meta.name || ('Профил ' + n) };
    let d = null; try { d = JSON.parse(raw); } catch (e) { }
    if (!d) return { n, empty: true, name: meta.name || ('Профил ' + n) };
    return {
      n, empty: false, name: meta.name || ('Профил ' + n),
      money: Math.round(d.money || 0), day: d.day || 1,
      playtime: d.playtime || 0, ts: meta.ts || 0,
      site: d.site && d.site.created ? d.site.name : '',
      title: null,
    };
  },
  renameSlot(n, name) {
    if (!this.meta) this.loadMeta();
    this.meta.slots[n] = Object.assign({}, this.meta.slots[n], { name: String(name || '').slice(0, 24) || ('Профил ' + n) });
    this.saveMeta();
  },
  deleteSlot(n) {
    try { localStorage.removeItem(SLOT_KEY(n)); } catch (e) { }
    if (!this.meta) this.loadMeta();
    delete this.meta.slots[n];
    if (this.slot === n) { this.data = this.defaults(); this._legacyCards = null; }
    this.saveMeta();
  },
  // зарежда данните от суров JSON върху подразбиращите се (съвместимост със стари формати)
  applyRaw(raw) {
    this.data = this.defaults(); this._legacyCards = null;
    if (!raw) return this.data;
    try {
      const d = JSON.parse(raw);
      for (const k in d) if (!['owned', 'cards', 'site', 'farm', 'vehicles', 'logistics', 'ivanFarm', 'forest'].includes(k)) this.data[k] = d[k];
      this.data.owned = Object.assign(this.defaults().owned, d.owned || {});
      this.data.site = Object.assign(this.defaults().site, d.site || {});
      this.data.farm = Object.assign(this.defaults().farm, d.farm || {});
      this.data.vehicles = Object.assign(this.defaults().vehicles, d.vehicles || {});
      this.data.logistics = Object.assign(this.defaults().logistics, d.logistics || {});
      this.data.ivanFarm = Object.assign(this.defaults().ivanFarm, d.ivanFarm || {});
      this.data.forest = Object.assign(this.defaults().forest, d.forest || {});
      for (const k of ['ads', 'funnel', 'cert', 'police', 'crimes', 'olx', 'bourse', 'msgs', 'quests', 'hits', 'pt', 'ledger', 'loan', 'settings', 'needs', 'academy', 'factory', 'business', 'tutorial', 'goals', 'mentor', 'street', 'vehiclesUp', 'stats', 'v51', 'vehiclePaint', 'v52', 'v53', 'v54', 'v55', 'sched']) this.data[k] = Object.assign(this.defaults()[k], d[k] || {});
      for (const k of ['cn', 'wh', 'jobsDone', 'job', 'cardgame']) if (d[k] !== undefined) this.data[k] = d[k];
      if (Array.isArray(d.cards)) this.data.cards = d.cards;
      // предпазители за липсващи/повредени масиви от стари сейфове
      const arr = (o, k) => { if (!Array.isArray(o[k])) o[k] = []; };
      arr(this.data.site, 'items'); arr(this.data.site, 'orders'); arr(this.data.site, 'recent');
      arr(this.data.farm, 'animals'); arr(this.data.farm, 'van');
      arr(this.data.ads, 'campaigns'); arr(this.data.olx, 'list'); arr(this.data.olx, 'inbox'); arr(this.data.olx, 'shop');
      arr(this.data.msgs, 'tg'); arr(this.data.msgs, 'msgr'); arr(this.data.quests, 'list');
      arr(this.data, 'cn'); arr(this.data, 'news'); arr(this.data, 'mail'); arr(this.data, 'jobsDone');
      arr(this.data.logistics, 'customs');
      for (const k of ['shelf', 'vanCargo']) if (!this.data.logistics[k] || typeof this.data.logistics[k] !== 'object' || Array.isArray(this.data.logistics[k])) this.data.logistics[k] = {};
      if (!this.data.ivanFarm.items || typeof this.data.ivanFarm.items !== 'object') this.data.ivanFarm.items = {};
      for (const k of ['n', 'sum', 'served', 'fed', 'cleaned', 'hayUsed']) this.data.ivanFarm[k] = Math.max(0, Math.floor(+this.data.ivanFarm[k] || 0));
      // v5.3 ферма: чистота, таймери за раждане, възраст на животните (старите са възрастни)
      const F53 = this.data.farm;
      F53.clean = clamp(isFinite(+F53.clean) ? +F53.clean : 80, 0, 100);
      if (!F53.breedNext || typeof F53.breedNext !== 'object' || Array.isArray(F53.breedNext)) F53.breedNext = {};
      for (const k in F53.breedNext) { const v = Math.floor(+F53.breedNext[k]); if (isFinite(v) && v > 0) F53.breedNext[k] = v; else delete F53.breedNext[k]; }
      F53.lastFarmDay = Math.max(1, Math.floor(+F53.lastFarmDay || this.data.day || 1));
      for (const k of ['born', 'sold', 'soldEarned', 'hayWarnDay', 'hay', 'escaped', 'collected']) F53[k] = Math.max(0, Math.floor(+F53[k] || 0));
      F53.animals = F53.animals.filter(a => a && typeof a === 'object' && a.type);
      for (const a of F53.animals) {
        if (a.id === undefined || a.id === null) a.id = Date.now() + Math.random();
        if (!a.name) a.name = 'Без име';
        a.hunger = clamp(isFinite(+a.hunger) ? +a.hunger : 100, 0, 100);
        a.happy = clamp(isFinite(+a.happy) ? +a.happy : 60, 0, 100);
        a.prodT = Math.max(0, +a.prodT || 0); a.ready = !!a.ready;
        if (!isFinite(+a.ageDays)) { a.ageDays = 99; a.adult = true; } // стар сейф: животното е възрастно, не се губи
        else { a.ageDays = Math.max(0, Math.floor(+a.ageDays)); if (a.adult === undefined) a.adult = a.ageDays >= 4; }
        if (a.adult) a.ready = a.ready; else a.ready = false;
      }
      if (!this.data.v53.stats || typeof this.data.v53.stats !== 'object') this.data.v53.stats = this.defaults().v53.stats;
      for (const k in this.defaults().v53.stats) this.data.v53.stats[k] = Math.max(0, +this.data.v53.stats[k] || 0);
      if (!this.data.forest.trees || typeof this.data.forest.trees !== 'object' || Array.isArray(this.data.forest.trees)) this.data.forest.trees = {};
      this.data.logistics.shelfCap = Math.max(50, this.data.logistics.shelfCap || 200);
      this.data.logistics.vanCap = 99;
      this.data.forest.sawLevel = clamp(Math.round(this.data.forest.sawLevel || 0), 0, 2);
      this.data.forest.cartLevel = clamp(Math.round(this.data.forest.cartLevel || 0), 0, 2);
      this.data.forest.cartCap = [30, 45, 60][this.data.forest.cartLevel];
      this.data.forest.cartWood = clamp(Math.round(this.data.forest.cartWood || 0), 0, this.data.forest.cartCap);
      if (!this.data.forest.contract || typeof this.data.forest.contract !== 'object') this.data.forest.contract = null;
      // v5.0 предпазители + миграция на старите 3 сертификата в новите направления
      const D = this.defaults();
      if (!this.data.academy.tracks || typeof this.data.academy.tracks !== 'object') this.data.academy.tracks = D.academy.tracks;
      for (const tr in D.academy.tracks) {
        const cur = this.data.academy.tracks[tr] || {};
        this.data.academy.tracks[tr] = { level: clamp(Math.round(cur.level || 0), 0, 3), lessons: (cur.lessons && typeof cur.lessons === 'object') ? cur.lessons : {}, best: (cur.best && typeof cur.best === 'object') ? cur.best : {} };
      }
      if (!Array.isArray(this.data.academy.certs)) this.data.academy.certs = [];
      const legacyCert = { marketing: 'marketing', web: 'shop', logistics: 'production' };
      for (const old in legacyCert) if (this.data.cert && this.data.cert[old]) {
        const tr = legacyCert[old];
        if (this.data.academy.tracks[tr].level < 1) this.data.academy.tracks[tr].level = 1;
        const cid = tr + '-1'; if (!this.data.academy.certs.includes(cid)) this.data.academy.certs.push(cid);
      }
      this.data.needs.hunger = clamp(isFinite(this.data.needs.hunger) ? this.data.needs.hunger : 100, 0, 100);
      this.data.needs.energy = clamp(isFinite(this.data.needs.energy) ? this.data.needs.energy : 100, 0, 100);
      if (!this.data.factory.machines || typeof this.data.factory.machines !== 'object') this.data.factory.machines = {};
      if (!Array.isArray(this.data.factory.queue)) this.data.factory.queue = [];
      this.data.factory.queue = this.data.factory.queue.filter(q => q && q.item && q.qty > 0).slice(0, 12);
      if (!this.data.factory.raw || typeof this.data.factory.raw !== 'object') this.data.factory.raw = D.factory.raw;
      for (const k in D.factory.raw) this.data.factory.raw[k] = Math.max(0, Math.floor(this.data.factory.raw[k] || 0));
      this.data.factory.workers = clamp(Math.round(this.data.factory.workers || 0), 0, 6);
      if (!Array.isArray(this.data.business.reviews)) this.data.business.reviews = [];
      if (!this.data.business.kpi || typeof this.data.business.kpi !== 'object') this.data.business.kpi = D.business.kpi;
      for (const k in D.business.kpi) this.data.business.kpi[k] = Math.max(0, +this.data.business.kpi[k] || 0);
      this.data.business.rating = clamp(+this.data.business.rating || 4.2, 1, 5);
      if (!Array.isArray(this.data.goals.list)) this.data.goals.list = [];
      if (!this.data.tutorial.rewarded || typeof this.data.tutorial.rewarded !== 'object') this.data.tutorial.rewarded = {};
      for (const k in D.stats) this.data.stats[k] = Math.max(0, Math.floor(this.data.stats[k] || 0));
      for (const k of ['car', 'van', 'scooter', 'motor']) this.data.vehiclesUp[k] = clamp(Math.round(this.data.vehiclesUp[k] || 0), 0, 2);
      if (!['auto', 'high', 'low'].includes(this.data.settings.quality)) this.data.settings.quality = 'auto';
      // v5.1 предпазители: стари сейфове получават празни постижения/колекция, нищо не се губи
      if (!this.data.v51.achievements || typeof this.data.v51.achievements !== 'object' || Array.isArray(this.data.v51.achievements)) this.data.v51.achievements = {};
      if (!this.data.v51.collectibles || typeof this.data.v51.collectibles !== 'object' || Array.isArray(this.data.v51.collectibles)) this.data.v51.collectibles = {};
      if (!this.data.v51.event || typeof this.data.v51.event !== 'object') this.data.v51.event = D.v51.event;
      if (!this.data.v51.challenge || typeof this.data.v51.challenge !== 'object') this.data.v51.challenge = D.v51.challenge;
      for (const k of ['driveKm', 'topKmh', 'honks', 'eventsSeen']) this.data.v51[k] = Math.max(0, +this.data.v51[k] || 0);
      const PAINTS = ['#d62828', '#2563eb', '#16a34a', '#f59e0b', '#ec4899', '#7c3aed', '#0f766e', '#111827', '#f8fafc', '#facc15'];
      for (const k of ['car', 'van', 'scooter', 'motor']) if (!PAINTS.includes(this.data.vehiclePaint[k])) this.data.vehiclePaint[k] = D.vehiclePaint[k];
      this.data.settings.showFps = !!this.data.settings.showFps;
      this.data.settings.reduceMotion = !!this.data.settings.reduceMotion;
      if (!['all', 'less', 'off'].includes(this.data.settings.notify)) this.data.settings.notify = 'less';
      // v5.2 предпазители + миграция: стар сейф НЕ вижда увода при продължаване,
      // а старият 5-стъпков tutorial се пренася в новия без загуба на награди
      const hadV52 = !!(d.v52 && typeof d.v52 === 'object');
      if (!this.data.v52.tut || typeof this.data.v52.tut !== 'object') this.data.v52.tut = D.v52.tut;
      if (!this.data.v52.tut.rewarded || typeof this.data.v52.tut.rewarded !== 'object') this.data.v52.tut.rewarded = {};
      if (!this.data.v52.seen || typeof this.data.v52.seen !== 'object' || Array.isArray(this.data.v52.seen)) this.data.v52.seen = {};
      if (!this.data.v52.chapters || typeof this.data.v52.chapters !== 'object' || Array.isArray(this.data.v52.chapters)) this.data.v52.chapters = {};
      this.data.v52.tut.step = clamp(Math.round(this.data.v52.tut.step || 0), 0, 34);
      this.data.v52.tut.done = !!this.data.v52.tut.done;
      this.data.v52.tut.started = !!this.data.v52.tut.started;
      this.data.v52.tut.later = !!this.data.v52.tut.later;
      if (!hadV52) {
        this.data.v52.introSeen = true;
        const oldTut = this.data.tutorial || {};
        this.data.v52.tut.rewarded = Object.assign({}, oldTut.rewarded || {});
        this.data.v52.tut.started = !!oldTut.started;
        this.data.v52.tut.done = !!oldTut.done;
        // стар ред: пари → стока → храна → онлайн → учене; нов: движение/E/стока/продажба/храна/телефон/онлайн/учене/сейф
        this.data.v52.tut.step = oldTut.done ? 9 : [0, 2, 4, 5, 7][clamp(Math.round(oldTut.step || 0), 0, 4)];
      }
      // v5.3: обучението продължава след основите (ферма/гора/мотор/цех/бизнес).
      // Който е завършил 9-те стъпки, продължава от етап 2; който не е започнал — започва.
      const hadV53 = !!(d.v53 && typeof d.v53 === 'object');
      if (!hadV53) {
        if (this.data.v52.tut.done && this.data.v52.tut.step >= 9 && this.data.v52.tut.step < 27) {
          this.data.v52.tut.step = 9; this.data.v52.tut.done = false; this.data.v52.tut.started = true; this.data.v52.tut.later = false;
        } else if (!this.data.v52.tut.done) this.data.v52.tut.started = true;
      }
      // v5.4: оръжия/лов (празни за стар сейф), тих режим на известията по подразбиране,
      // обучението продължава с етап „Лов и оръжия“ за завършилите 27-те стъпки
      const hadV54 = !!(d.v54 && typeof d.v54 === 'object');
      const V54 = this.data.v54;
      if (!V54.weapons || typeof V54.weapons !== 'object' || Array.isArray(V54.weapons)) V54.weapons = {};
      if (!V54.ammo || typeof V54.ammo !== 'object') V54.ammo = {};
      for (const k of ['pellets', 'shells', 'bullets22', 'bullets308']) V54.ammo[k] = Math.max(0, Math.floor(+V54.ammo[k] || 0));
      if (!V54.course || typeof V54.course !== 'object') V54.course = { enrolled: false, lessons: {}, cert: false, best: 0 };
      if (!V54.course.lessons || typeof V54.course.lessons !== 'object') V54.course.lessons = {};
      V54.course.enrolled = !!V54.course.enrolled; V54.course.cert = !!V54.course.cert;
      V54.course.best = clamp(Math.round(+V54.course.best || 0), 0, 100);
      if (!Array.isArray(V54.catch)) V54.catch = [];
      V54.catch = V54.catch.filter(c => c && c.sp && isFinite(+c.kg) && +c.kg > 0).slice(0, 80)
        .map(c => ({ sp: String(c.sp), kg: Math.round(+c.kg * 100) / 100, price: Math.max(0, Math.round(+c.price || 0)), value: Math.max(0, Math.round(+c.value || 0)), day: Math.max(1, Math.floor(+c.day || 1)) }));
      if (!V54.stats || typeof V54.stats !== 'object') V54.stats = {};
      for (const k of ['shots', 'hits', 'caught', 'soldKg', 'soldValue', 'hunts']) V54.stats[k] = Math.max(0, +V54.stats[k] || 0);
      if (!hadV54) {
        if (this.data.settings.notify === 'all') this.data.settings.notify = 'less'; // v5.4: по-малко известия (настройката остава)
        if (this.data.v52.tut.done && this.data.v52.tut.step >= 27 && this.data.v52.tut.step < 31) {
          this.data.v52.tut.step = 27; this.data.v52.tut.done = false; this.data.v52.tut.started = true; this.data.v52.tut.later = false;
        }
      }
      // v5.5: гориво + риболов. Стар сейф: резервоарите започват ПЪЛНИ, пари/имущество не се пипат.
      const hadV55 = !!(d.v55 && typeof d.v55 === 'object');
      const V55 = this.data.v55, FUEL_CAP55 = { car: 40, van: 55, scooter: 6, motor: 12 };
      if (!V55.fuel || typeof V55.fuel !== 'object') V55.fuel = {};
      for (const k in FUEL_CAP55) V55.fuel[k] = hadV55 && isFinite(+V55.fuel[k]) ? clamp(+V55.fuel[k], 0, FUEL_CAP55[k]) : FUEL_CAP55[k];
      V55.cans = Math.max(0, Math.floor(+V55.cans || 0));
      if (!V55.lowWarn || typeof V55.lowWarn !== 'object' || Array.isArray(V55.lowWarn)) V55.lowWarn = {};
      if (!V55.rods || typeof V55.rods !== 'object' || Array.isArray(V55.rods)) V55.rods = {};
      if (!V55.bait || typeof V55.bait !== 'object') V55.bait = {};
      for (const k of ['worm', 'corn', 'lure']) V55.bait[k] = Math.max(0, Math.floor(+V55.bait[k] || 0));
      if (!Array.isArray(V55.fishCatch)) V55.fishCatch = [];
      V55.fishCatch = V55.fishCatch.filter(c => c && c.sp && isFinite(+c.kg) && +c.kg > 0).slice(0, 80)
        .map(c => ({ sp: String(c.sp), kg: Math.round(+c.kg * 100) / 100, price: Math.max(0, Math.round(+c.price || 0)), value: Math.max(0, Math.round(+c.value || 0)), day: Math.max(1, Math.floor(+c.day || 1)) }));
      if (!V55.stats || typeof V55.stats !== 'object') V55.stats = {};
      for (const k of ['fuelBought', 'fuelUsed', 'cansUsed', 'fishCaught', 'fishSoldKg', 'fishSoldValue', 'casts']) V55.stats[k] = Math.max(0, +V55.stats[k] || 0);
      if (!hadV55 && this.data.v52.tut.done && this.data.v52.tut.step >= 31) {
        this.data.v52.tut.step = 31; this.data.v52.tut.done = false; this.data.v52.tut.started = true; this.data.v52.tut.later = false;
      }
      this.data.currency = 'EUR'; // v6.1: валутата е евро; сумата в сейфа се запазва 1:1, прогресът не се нулира
      this.data.version = 7.0; // v7.0: sched полетата се допълват от Sched.ensure(), пари/прогрес/инвентар се пазят
      if (!this.data.site.ivan || typeof this.data.site.ivan !== 'object') this.data.site.ivan = { n: 0, sum: 0 };
      if (!this.data.inv || typeof this.data.inv !== 'object') this.data.inv = {};
      if (!this.data.wh || typeof this.data.wh !== 'object') this.data.wh = {};
      if (!this.data.pos || typeof this.data.pos.x !== 'number') this.data.pos = this.defaults().pos;
      this.data.money = isFinite(this.data.money) ? Math.round(this.data.money) : 5;
      this.data.music = d.music !== false; this.data.sfx = d.sfx !== false;
      this._legacyCards = d.cards && !Array.isArray(d.cards) ? d.cards : null;
    } catch (e) { this.data = this.defaults(); }
    return this.data;
  },
  load() {
    this.loadMeta();
    return this.applyRaw(this.slotRaw(this.slot));
  },
  // превключване към друг слот (текущият първо се запазва от извикващия)
  loadSlot(n) {
    if (!this.meta) this.loadMeta();
    this.slot = n; this.meta.active = n; this.saveMeta();
    return this.applyRaw(this.slotRaw(n));
  },
  save() {
    try {
      const raw = JSON.stringify(this.data);
      localStorage.setItem(SLOT_KEY(this.slot), raw);
      localStorage.setItem(SAVE_KEY, raw); // огледало за съвместимост със стария формат
      const now = Date.now();
      if (now - this._metaT > 1500) { // метаданните не е нужно да се пишат на всеки запис
        this._metaT = now;
        if (!this.meta) this.loadMeta();
        const prev = this.meta.slots[this.slot] || {};
        this.meta.slots[this.slot] = { name: prev.name || ('Профил ' + this.slot), ts: now, money: Math.round(this.data.money || 0), day: this.data.day || 1 };
        this.meta.active = this.slot;
        this.saveMeta();
      }
    } catch (e) { }
  },
  reset() { this.data = this.defaults(); this._legacyCards = null; this.save(); },
  started() { const d = this.data; return d.deals > 0 || d.playtime > 5 || d.day > 1 || d.money !== 5 || (d.site && d.site.created) || Object.keys(d.inv).length > 0 || d.cards.length > 0; },
  clockStr() { const c = Math.floor(((typeof Game !== 'undefined' && Game && Game.clock) || this.data.clock) % 1440); return String(Math.floor(c / 60)).padStart(2, '0') + ':' + String(c % 60).padStart(2, '0'); },
  news(text) { this.data.news.unshift({ t: this.data.day + ' · ' + this.clockStr(), text }); this.data.news = this.data.news.slice(0, 14); }
};

// ---------- вход ----------
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
const Input = {
  keys: {}, joy: { x: 0, y: 0, active: false }, action: false, bag: false, pause: false, horn: false,
  driveTouch: { gas: false, brake: false, left: false, right: false, hand: false },
  joyPointer: null, joyOrigin: { x: 0, y: 0 }, touchMode: IS_TOUCH,
  init() {
    window.addEventListener('keydown', e => {
      // не хващай клавиши, докато се пише в поле (терминал, редактор, ОЛХ и т.н.)
      const tgt = e.target;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) return;
      const k = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys[k] = true;
      if (k === 'KeyE' || k === 'Enter' || (k === 'Space' && !(typeof Game !== 'undefined' && Game.driving))) this.action = true; // Space в превозно средство = ръчна спирачка, не излизане
      if (k === 'KeyI' || k === 'Tab') { this.bag = true; e.preventDefault(); }
      if (k === 'Escape' || k === 'KeyP') this.pause = true;
      if (k === 'KeyH') this.horn = true;
      if (k === 'KeyM') { Save.data.music = !Save.data.music; SFX.play('pop'); } // v5.4: без известие за музика
      SFX.init();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; this.driveTouch = { gas: false, brake: false, left: false, right: false, hand: false }; });
    window.addEventListener('pointerdown', () => SFX.init());
    window.addEventListener('touchstart', () => { this.touchMode = true; UI.showTouch(true); }, { passive: true });
    const zone = document.getElementById('joyZone');
    zone.addEventListener('pointerdown', e => {
      e.preventDefault(); this.joyPointer = e.pointerId; this.joyOrigin = { x: e.clientX, y: e.clientY }; this.joy.active = true; this.joy.x = 0; this.joy.y = 0;
      try { zone.setPointerCapture(e.pointerId); } catch (_) { }
      UI.joyVisual(e.clientX, e.clientY, 0, 0);
    });
    const move = e => {
      if (e.pointerId !== this.joyPointer) return;
      let dx = e.clientX - this.joyOrigin.x, dy = e.clientY - this.joyOrigin.y; const d = Math.hypot(dx, dy), max = 48;
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      this.joy.x = dx / max; this.joy.y = dy / max; UI.joyVisual(this.joyOrigin.x, this.joyOrigin.y, dx, dy);
    };
    zone.addEventListener('pointermove', move);
    const end = e => { if (e.pointerId !== this.joyPointer) return; this.joyPointer = null; this.joy.active = false; this.joy.x = 0; this.joy.y = 0; UI.joyVisual(null); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    const bindBtn = (id, prop) => { const b = document.getElementById(id); const dn = e => { e.preventDefault(); this[prop] = true; b.classList.add('active'); SFX.init(); }; const up = e => { b.classList.remove('active'); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); };
    bindBtn('btnAct', 'action'); bindBtn('btnBag', 'bag'); bindBtn('btnHorn', 'horn');
    const bindDrive = (id, prop) => {
      const b = document.getElementById(id); if (!b) return;
      const dn = e => { e.preventDefault(); e.stopPropagation(); this.driveTouch[prop] = true; b.classList.add('active'); SFX.init(); try { b.setPointerCapture(e.pointerId); } catch (_) { } };
      const up = e => { if (e) e.preventDefault(); this.driveTouch[prop] = false; b.classList.remove('active'); };
      b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); b.addEventListener('contextmenu', e => e.preventDefault());
    };
    bindDrive('btnGas', 'gas'); bindDrive('btnBrake', 'brake'); bindDrive('btnSteerLeft', 'left'); bindDrive('btnSteerRight', 'right'); bindDrive('btnHand', 'hand');
  },
  _axis: { x: 0, y: 0 },
  axis() { // преизползван обект — без алокация на всеки кадър
    let x = 0, y = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) x -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) x += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) y -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) y += 1;
    if (this.joy.active && (Math.abs(this.joy.x) > 0.15 || Math.abs(this.joy.y) > 0.15)) { x = this.joy.x; y = this.joy.y; }
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    this._axis.x = x; this._axis.y = y;
    return this._axis;
  },
  _drive: { gas: 0, brake: 0, steer: 0, hand: 0 },
  driveInput() {
    let gas = 0, brake = 0, steer = 0, hand = 0;
    if (this.keys['ArrowUp'] || this.keys['KeyW'] || this.driveTouch.gas) gas = 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS'] || this.driveTouch.brake) brake = 1;
    if (this.keys['ArrowLeft'] || this.keys['KeyA'] || this.driveTouch.left) steer -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD'] || this.driveTouch.right) steer += 1;
    if (this.keys['Space'] || this.driveTouch.hand) hand = 1;
    if (this.joy.active) {
      if (this.joy.y < -0.18) gas = Math.max(gas, Math.min(1, -this.joy.y));
      if (this.joy.y > 0.18) brake = Math.max(brake, Math.min(1, this.joy.y));
      if (Math.abs(this.joy.x) > 0.15) steer = clamp(this.joy.x, -1, 1);
    }
    this._drive.gas = gas; this._drive.brake = brake; this._drive.steer = steer; this._drive.hand = hand;
    return this._drive;
  },
  take(prop) { const v = this[prop]; this[prop] = false; return v; }
};
