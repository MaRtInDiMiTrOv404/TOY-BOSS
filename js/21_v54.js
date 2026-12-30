'use strict';
/* =====================================================================
   21_v54.js — v5.4: видими цели, магазин за оръжия „Точен изстрел“,
   ловен курс (уроци + тест), first-person лов, улов по килограм.
   Известията са орязани в 19_v52.js (тих режим по подразбиране).
   ===================================================================== */

// ---------- данни: оръжия, боеприпаси, дивеч ----------
const WEAPONS = [
  { id: 'air_sparrow', cls: 'air', icon: '🎯', n: 'Въздушна пушка „Врабче“ 4.5 мм', price: 240, power: 1, acc: 0.55, mag: 1, reload: 1.1, ammo: 'pellets', desc: 'Евтин старт за птици. Един изстрел, после презареждане.' },
  { id: 'air_hawk', cls: 'air', icon: '🎯', n: 'Въздушна пушка „Сокол“ PCP', price: 590, power: 2, acc: 0.75, mag: 8, reload: 0.5, ammo: 'pellets', desc: 'Магазин 8 чашки, точна и бърза. Взима и фазан.' },
  { id: 'air_eagle', cls: 'air', icon: '🎯', n: 'Въздушна пушка „Орел“ PRO', price: 1100, power: 3, acc: 0.9, mag: 12, reload: 0.35, ammo: 'pellets', desc: 'Най-точната въздушна. Птиците нямат шанс.' },
  { id: 'izh27', cls: 'smooth', icon: '🔫', n: 'ИЖ-27 (гладкоцевна, 12 кал.)', price: 1550, power: 5, acc: 0.7, mag: 2, reload: 1.6, ammo: 'shells', desc: 'Класическата двуцевка. Заек, лисица, язовец, патица.' },
  { id: 'hatsan', cls: 'smooth', icon: '🔫', n: 'Хатсан „Ескорт“ (помпа, 12 кал.)', price: 1950, power: 6, acc: 0.76, mag: 5, reload: 1.2, ammo: 'shells', desc: '5 патрона, по-силна. Взима и сърна отблизо.' },
  { id: 'baikal', cls: 'smooth', icon: '🔫', n: 'Байкал МР-155 (полуавтомат)', price: 2450, power: 7, acc: 0.82, mag: 5, reload: 0.9, ammo: 'shells', desc: 'Бърза и силна гладкоцевна за сериозен лов.' },
  { id: 'carbine22', cls: 'carbine', icon: '🔭', n: 'Карабина .22 LR „Точност“', price: 2100, power: 4, acc: 0.92, mag: 10, reload: 0.8, ammo: 'bullets22', desc: 'Много точна. Птици, заек и лисица отдалеч.' },
  { id: 'carbine308', cls: 'carbine', icon: '🔭', n: 'Карабина .308 „Елен“', price: 3650, power: 9, acc: 0.95, mag: 5, reload: 1.1, ammo: 'bullets308', desc: 'За едър дивеч: сърна, дива свиня, елен, вълк.' },
  { id: 'carbine_pro', cls: 'carbine', icon: '🔭', n: 'Карабина „Снайпер Бос“ .30-06', price: 5900, power: 12, acc: 0.98, mag: 5, reload: 1.0, ammo: 'bullets308', desc: 'Върхът. Нищо в гората не е прекалено голямо.' },
];
const AMMO = {
  pellets: { n: 'Чашки 4.5 мм', pack: 50, price: 16, icon: '🫧' },
  shells: { n: 'Патрони 12 кал.', pack: 10, price: 55, icon: '🧨' },
  bullets22: { n: 'Патрони .22 LR', pack: 20, price: 48, icon: '🔩' },
  bullets308: { n: 'Патрони .308', pack: 10, price: 95, icon: '🔩' },
};
// need = минимална сила на оръжието; kg = средно тегло; price = лв/кг; size = размер на екрана
const SPECIES = [
  { id: 'sparrow', n: 'Врабче', icon: '🐦', kind: 'bird', need: 1, kg: 0.03, price: 130, size: 0.035, speed: 0.55, col: '#8a6a4a', w: 10 },
  { id: 'quail', n: 'Пъдпъдък', icon: '🐦', kind: 'bird', need: 1, kg: 0.12, price: 78, size: 0.045, speed: 0.7, col: '#a8895a', w: 5 },
  { id: 'dove', n: 'Гугутка', icon: '🕊', kind: 'bird', need: 1, kg: 0.18, price: 58, size: 0.055, speed: 0.5, col: '#c9b8a8', w: 8 },
  { id: 'magpie', n: 'Сврака', icon: '🐦', kind: 'bird', need: 1, kg: 0.22, price: 39, size: 0.06, speed: 0.62, col: '#2b2b33', w: 5 },
  { id: 'pigeon', n: 'Гълъб', icon: '🕊', kind: 'bird', need: 1, kg: 0.32, price: 46, size: 0.065, speed: 0.58, col: '#7a8699', w: 8 },
  { id: 'crow', n: 'Врана', icon: '🐦', kind: 'bird', need: 2, kg: 0.5, price: 26, size: 0.075, speed: 0.52, col: '#1f2430', w: 4 },
  { id: 'woodpigeon', n: 'Гривяк', icon: '🕊', kind: 'bird', need: 2, kg: 0.45, price: 52, size: 0.075, speed: 0.6, col: '#5a6b7d', w: 6 },
  { id: 'pheasant', n: 'Фазан', icon: '🦚', kind: 'bird', need: 2, kg: 1.2, price: 29, size: 0.09, speed: 0.48, col: '#b45309', w: 5 },
  { id: 'duck', n: 'Патица', icon: '🦆', kind: 'bird', need: 3, kg: 1.1, price: 26, size: 0.085, speed: 0.66, col: '#2f7a5c', w: 4 },
  { id: 'goose', n: 'Гъска', icon: '🪿', kind: 'bird', need: 4, kg: 3, price: 23, size: 0.11, speed: 0.5, col: '#e5e0d5', w: 3 },
  { id: 'hare', n: 'Заек', icon: '🐇', kind: 'game', need: 4, kg: 3.5, price: 12, size: 0.09, speed: 0.85, col: '#9a7b5a', w: 7 },
  { id: 'fox', n: 'Лисица', icon: '🦊', kind: 'game', need: 4, kg: 6, price: 14, size: 0.12, speed: 0.7, col: '#d2691e', w: 6 },
  { id: 'badger', n: 'Язовец', icon: '🦡', kind: 'game', need: 5, kg: 9, price: 10, size: 0.12, speed: 0.45, col: '#6b7280', w: 4 },
  { id: 'roe', n: 'Сърна', icon: '🦌', kind: 'game', need: 6, kg: 22, price: 13, size: 0.17, speed: 0.75, col: '#a06a3a', w: 5 },
  { id: 'wolf', n: 'Вълк', icon: '🐺', kind: 'game', need: 7, kg: 35, price: 16, size: 0.18, speed: 0.8, col: '#5a6068', w: 3 },
  { id: 'mouflon', n: 'Муфлон', icon: '🐏', kind: 'game', need: 7, kg: 45, price: 10, size: 0.19, speed: 0.6, col: '#7a5a3a', w: 3 },
  { id: 'boar', n: 'Дива свиня', icon: '🐗', kind: 'game', need: 8, kg: 65, price: 9, size: 0.2, speed: 0.65, col: '#4a3a30', w: 4 },
  { id: 'deer', n: 'Елен', icon: '🦌', kind: 'game', need: 9, kg: 110, price: 12, size: 0.24, speed: 0.7, col: '#8a5a33', w: 3 },
];
const HUNT_COURSE = {
  price: 450, pass: 70,
  lessons: [
    { t: 'Безопасност на първо място', txt: 'Оръжието винаги се смята за заредено. Цевта никога не сочи към човек, пръстът е извън спусъка до изстрела, а зад целта трябва да е чисто. В гората се стреля само по ясно разпознат дивеч.', q: 'Кое е първото правило?', opts: ['Стреляй бързо', 'Цевта никога към човек, пръст извън спусъка', 'Зареждай вкъщи'], a: 1 },
    { t: 'Кое оръжие за кой дивеч', txt: 'Въздушната пушка е за дребни птици. Гладкоцевната (ИЖ-27 и др.) е за птици, заек, лисица и язовец. Карабината е за едър дивеч: сърна, дива свиня, елен. Слабо оръжие срещу голямо животно само го плаши.', q: 'С какво се ловува елен?', opts: ['Въздушна пушка', 'Карабина .308', 'Прашка'], a: 1 },
    { t: 'Уловът се продава по килограм', txt: 'Изкупувачът плаща тегло × цена за килограм според вида. Лисица ~6 кг × 14 лв = ~84 лв. Елен ~110 кг × 12 лв = ~1320 лв. Патроните са разход — смятай, преди да стреляш.', q: 'Лисица 6 кг по 14 лв/кг е…', opts: ['20 лв', '84 лв', '62 лв'], a: 1 },
  ],
  test: [
    { q: 'Кога се слага пръст на спусъка?', opts: ['Винаги', 'Само в момента на изстрела', 'При носене'], a: 1 },
    { q: 'Въздушна пушка срещу елен?', opts: ['Става отблизо', 'Не върши работа — трябва карабина', 'Става с много чашки'], a: 1 },
    { q: 'ИЖ-27 е…', opts: ['Карабина', 'Гладкоцевна двуцевка 12 кал.', 'Въздушна пушка'], a: 1 },
    { q: 'Сърна 22 кг по 13 лв/кг = ?', opts: ['42 лв', '286 лв', '440 лв'], a: 1 },
    { q: 'Преди изстрел проверяваш…', opts: ['Само целта', 'Целта и какво има зад нея', 'Нищо'], a: 1 },
    { q: 'Ловното оръжие се купува…', opts: ['Свободно от всеки', 'След ловен курс със сертификат', 'Само онлайн'], a: 1 },
  ],
};

const Hunt = {
  active: false, weaponId: null, view: 0, animals: [], mag: {}, reloadT: 0, recoil: 0,
  msg: '', msgT: 0, spawnT: 0, keys: {}, _raf: 0, _last: 0, _dom: null,
  D() {
    if (!Save.data.v54) Save.data.v54 = { weapons: {}, ammo: { pellets: 0, shells: 0, bullets22: 0, bullets308: 0 }, course: { enrolled: false, lessons: {}, cert: false, best: 0 }, catch: [], stats: { shots: 0, hits: 0, caught: 0, soldKg: 0, soldValue: 0, hunts: 0 } };
    return Save.data.v54;
  },
  weapon(id) { return WEAPONS.find(w => w.id === id) || null; },
  species(id) { return SPECIES.find(s => s.id === id) || null; },
  ownedWeapons() { const d = this.D(); return WEAPONS.filter(w => d.weapons[w.id]); },
  hasCert() { return !!this.D().course.cert; },
  locked(w) { return w.cls !== 'air' && !this.hasCert(); },
  buyWeapon(id) {
    const w = this.weapon(id), d = this.D();
    if (!w) return { ok: false, msg: 'Няма такова оръжие.' };
    if (d.weapons[id]) return { ok: false, msg: 'Вече имаш ' + w.n + '.' };
    if (this.locked(w)) return { ok: false, msg: '🔒 ' + w.n + ' иска ловен курс със сертификат. Курсът е тук при бай Пушка (450 лв, уроци + тест).' };
    if (Save.data.money < w.price) return { ok: false, msg: 'Нямаш достатъчно пари: трябват ' + w.price + ' лв.' };
    Ledger.spend(w.price, 'shop');
    d.weapons[id] = true;
    const starter = AMMO[w.ammo].pack;
    d.ammo[w.ammo] += starter;
    Save.save(); UI.hud();
    return { ok: true, msg: 'Купено: ' + w.n + ' (+' + starter + ' боеприпаса подарък). Ловът е в гората при бай Ловчо.' };
  },
  buyAmmo(id) {
    const a = AMMO[id], d = this.D();
    if (!a) return { ok: false, msg: 'Няма такива боеприпаси.' };
    if (Save.data.money < a.price) return { ok: false, msg: 'Нямаш достатъчно пари: трябват ' + a.price + ' лв.' };
    Ledger.spend(a.price, 'shop');
    d.ammo[id] += a.pack;
    Save.save(); UI.hud();
    return { ok: true, msg: 'Купено: ' + a.n + ' ×' + a.pack + ' (имаш ' + d.ammo[id] + ').' };
  },
  enroll() {
    const d = this.D();
    if (d.course.cert) return { ok: false, msg: 'Вече имаш ловен сертификат ✓' };
    if (d.course.enrolled) return { ok: true, msg: 'Вече си записан — продължи уроците.' };
    if (Save.data.money < HUNT_COURSE.price) return { ok: false, msg: 'Нямаш достатъчно пари: курсът е ' + HUNT_COURSE.price + ' лв.' };
    Ledger.spend(HUNT_COURSE.price, 'courses');
    d.course.enrolled = true;
    Save.save(); UI.hud();
    return { ok: true, msg: 'Записан си за ловния курс. 3 урока + тест (70% за минаване).' };
  },
  completeLesson(i, answer) {
    const d = this.D(), l = HUNT_COURSE.lessons[i];
    if (!l) return { ok: false, msg: 'Няма такъв урок.' };
    if (!d.course.enrolled) return { ok: false, msg: 'Първо се запиши за курса (450 лв).' };
    if (i > 0 && !d.course.lessons[i - 1]) return { ok: false, msg: 'Уроците са по ред — първо урок ' + i + '.' };
    if (answer !== l.a) return { ok: false, msg: 'Грешен отговор — прочети урока пак.' };
    d.course.lessons[i] = true;
    Save.save();
    return { ok: true, msg: 'Урок ' + (i + 1) + '/3 минат ✓' };
  },
  lessonsDone() { const d = this.D(); return HUNT_COURSE.lessons.every((l, i) => d.course.lessons[i]); },
  submitTest(answers) {
    const d = this.D();
    if (!d.course.enrolled) return { ok: false, pass: false, msg: 'Първо се запиши за курса.' };
    if (!this.lessonsDone()) return { ok: false, pass: false, msg: 'Първо завърши 3-те урока.' };
    let good = 0;
    HUNT_COURSE.test.forEach((q, i) => { if (answers[i] === q.a) good++; });
    const pct = Math.round(good / HUNT_COURSE.test.length * 100);
    d.course.best = Math.max(d.course.best, pct);
    const pass = pct >= HUNT_COURSE.pass;
    if (pass) d.course.cert = true;
    Save.save();
    return { ok: true, pass, pct, good, msg: pass ? '🎓 Сертификат! ' + good + '/' + HUNT_COURSE.test.length + ' (' + pct + '%) — ловните пушки и карабините са отключени.' : 'Резултат ' + good + '/' + HUNT_COURSE.test.length + ' (' + pct + '%) — трябва 70%. Опитай пак, безплатно е.' };
  },
  // ---------- улов по килограм ----------
  catchList() { return this.D().catch; },
  catchValue() { return this.catchList().reduce((a, c) => a + c.value, 0); },
  catchKg() { return Math.round(this.catchList().reduce((a, c) => a + c.kg, 0) * 100) / 100; },
  addCatch(spId, kgOverride) {
    const sp = this.species(spId), d = this.D();
    if (!sp) return null;
    const kg = kgOverride !== undefined ? kgOverride : Math.max(0.01, Math.round(sp.kg * rand(0.8, 1.25) * 100) / 100);
    const value = Math.max(1, Math.round(kg * sp.price));
    const item = { sp: spId, kg, price: sp.price, value, day: Game.day };
    d.catch.push(item);
    d.stats.caught++;
    Save.save();
    return item;
  },
  sellCatch(index) {
    const d = this.D();
    if (!d.catch.length) return { ok: false, n: 0, kg: 0, sum: 0, msg: 'Нямаш улов за продажба. Ловът е в гората при бай Ловчо.' };
    let items;
    if (index === undefined || index === null) { items = d.catch.slice(); d.catch = []; }
    else {
      if (!d.catch[index]) return { ok: false, n: 0, kg: 0, sum: 0, msg: 'Няма такъв улов.' };
      items = [d.catch.splice(index, 1)[0]];
    }
    const kg = Math.round(items.reduce((a, c) => a + c.kg, 0) * 100) / 100;
    const sum = items.reduce((a, c) => a + c.value, 0);
    d.stats.soldKg = Math.round((d.stats.soldKg + kg) * 100) / 100;
    d.stats.soldValue += sum;
    Ledger.earn(sum, 'farm');
    Save.save(); UI.hud();
    return { ok: true, n: items.length, kg, sum, msg: 'Продадено: ' + items.length + ' бр., ' + kg + ' кг = +' + sum + ' лв.' };
  },
  // ---------- first-person лов ----------
  poolFor(w) {
    // кои видове се появяват според оръжието (и малко по-силни — за урок „грешно оръжие“)
    return SPECIES.filter(sp => sp.need <= w.power + 3);
  },
  spawn(spId, opts) {
    const w = this.weapon(this.weaponId) || WEAPONS[0];
    let sp = spId ? this.species(spId) : null;
    if (!sp) {
      const pool = this.poolFor(w);
      sp = weighted(pool.map(s => [s, s.w]));
    }
    const o = opts || {};
    const dir = o.dir !== undefined ? o.dir : (Math.random() < 0.5 ? 1 : -1);
    const a = {
      sp: sp.id,
      x: o.x !== undefined ? o.x : this.view + dir * -1.7,
      y: o.y !== undefined ? o.y : (sp.kind === 'bird' ? rand(0.22, 0.45) : rand(0.62, 0.78)),
      vx: dir * sp.speed * rand(0.75, 1.2),
      scale: o.scale !== undefined ? o.scale : rand(0.8, 1.25),
      flap: rand(6.28), state: 'alive', t: 0,
    };
    this.animals.push(a);
    return a;
  },
  screenPos(a, W, H) {
    const sp = this.species(a.sp);
    return { x: W / 2 + (a.x - this.view) * W * 0.55, y: a.y * H, r: sp.size * a.scale * H };
  },
  start(weaponId) {
    const owned = this.ownedWeapons();
    if (!owned.length) return { ok: false, msg: 'Нямаш оръжие. Въздушна пушка се купува в магазина 🔫 ОРЪЖИЯ (югоизток до автосалона), от 240 лв.' };
    const w = this.weapon(weaponId) && this.D().weapons[weaponId] ? this.weapon(weaponId) : owned[owned.length - 1];
    this.weaponId = w.id;
    this.active = true; this.view = 0; this.animals = []; this.spawnT = 0.4; this.reloadT = 0; this.recoil = 0;
    this.msg = 'Оглеждай се ←/→ или плъзгай. Мерникът е в центъра — клик/🔫 за изстрел, R презарежда.';
    this.msgT = 4;
    if (this.mag[w.id] === undefined) this.mag[w.id] = 0;
    this.reload(true);
    this.D().stats.hunts++;
    Game.state = 'ui';
    if (typeof Notify !== 'undefined') Notify.setHold(true);
    this.ensureDom();
    this.paintHud();
    this._last = performance.now();
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this._raf);
    const loop = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - this._last) / 1000 || 0.016);
      this._last = now;
      this.tick(dt);
      this.draw();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
    return { ok: true, msg: 'Лов с ' + w.n };
  },
  stop() {
    if (!this.active) return;
    this.active = false;
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this._raf);
    if (this._dom) this._dom.root.classList.add('hidden');
    if (typeof Notify !== 'undefined') Notify.setHold(false);
    if (Game.state === 'ui') Game.state = 'play';
    Save.save(); UI.hud();
  },
  switchWeapon(id) {
    if (!this.D().weapons[id]) return false;
    this.weaponId = id;
    if (this.mag[id] === undefined) this.mag[id] = 0;
    this.animals = this.animals.filter(a => this.species(a.sp).need <= this.weapon(id).power + 3);
    this.reload(true);
    this.paintHud();
    return true;
  },
  reload(silent) {
    const w = this.weapon(this.weaponId), d = this.D();
    if (!w) return false;
    const have = this.mag[w.id] || 0;
    const need = w.mag - have;
    if (need <= 0) return false;
    const take = Math.min(need, d.ammo[w.ammo]);
    if (take <= 0) {
      if (!silent) { this.msg = 'Нямаш боеприпаси (' + AMMO[w.ammo].n + '). Купи от бай Пушка в магазина 🔫.'; this.msgT = 3; this.paintHud(); }
      return false;
    }
    d.ammo[w.ammo] -= take;
    this.mag[w.id] = have + take;
    this.reloadT = w.reload;
    Save.save();
    this.paintHud();
    return true;
  },
  fire() {
    if (!this.active) return { ok: false, msg: 'Не си на лов.' };
    const w = this.weapon(this.weaponId), d = this.D();
    if (this.reloadT > 0) return { ok: false, msg: 'Презарежда…' };
    if ((this.mag[w.id] || 0) <= 0) {
      this.msg = 'Празно! R за презареждане' + (d.ammo[w.ammo] > 0 ? '.' : ' — но нямаш боеприпаси, купи от бай Пушка.');
      this.msgT = 2.5; SFX.play('click'); this.paintHud();
      return { ok: false, msg: this.msg };
    }
    this.mag[w.id]--;
    d.stats.shots++;
    this.recoil = 1;
    SFX.play(w.cls === 'air' ? 'pop' : 'horn');
    const W = 1000, H = 600, cx = W / 2, cy = H / 2;
    let best = null, bestD = 1e9;
    for (const a of this.animals) {
      if (a.state !== 'alive') continue;
      const p = this.screenPos(a, W, H);
      const distC = Math.hypot(p.x - cx, p.y - cy);
      if (distC < bestD) { bestD = distC; best = { a, p }; }
    }
    let result;
    if (best && bestD <= best.p.r * (0.55 + w.acc * 0.75)) {
      const sp = this.species(best.a.sp);
      if (w.power < sp.need) {
        best.a.state = 'flee'; best.a.vx = (best.a.vx >= 0 ? 1 : -1) * sp.speed * 2.2;
        this.msg = '🚫 ' + w.n + ' е твърде слаба за ' + sp.n.toLowerCase() + ' — само го изплаши. Трябва ' + (sp.need >= 8 ? 'карабина .308' : sp.need >= 4 ? 'ловна пушка/карабина (курс!)' : 'по-силна въздушна') + '.';
        this.msgT = 3;
        result = { ok: false, wrongWeapon: true, msg: this.msg };
      } else {
        best.a.state = 'hit'; best.a.t = 0;
        d.stats.hits++;
        const item = this.addCatch(sp.id);
        this.msg = sp.icon + ' ' + sp.n + ': ' + item.kg + ' кг × ' + item.price + ' лв/кг = ' + item.value + ' лв (в раницата)';
        this.msgT = 3;
        result = { ok: true, catch: item, msg: this.msg };
      }
    } else {
      if (best && bestD <= best.p.r * 2.2) { best.a.state = 'flee'; best.a.vx *= 2; }
      this.msg = 'Мимо! ' + (best ? 'Животното се изплаши.' : 'Нямаше нищо в мерника.');
      this.msgT = 1.6;
      result = { ok: false, msg: this.msg };
    }
    if ((this.mag[w.id] || 0) <= 0 && d.ammo[w.ammo] > 0) this.reload(true);
    Save.save();
    this.paintHud();
    return result;
  },
  tick(dt) {
    if (!this.active) return;
    const look = (this.keys.ArrowRight || this.keys.KeyD ? 1 : 0) - (this.keys.ArrowLeft || this.keys.KeyA ? 1 : 0);
    this.view = clamp(this.view + look * dt * 1.15, -1.6, 1.6);
    if (this.reloadT > 0) this.reloadT -= dt;
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 5);
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) { this.msg = ''; this.paintHud(); } }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = rand(1.1, 2.4);
      if (this.animals.filter(a => a.state === 'alive').length < 5) this.spawn();
    }
    for (const a of this.animals) {
      a.flap += dt * 10;
      if (a.state === 'hit') { a.t += dt; a.y += dt * 0.25; }
      else {
        a.x += a.vx * dt;
        if (this.species(a.sp).kind === 'bird') a.y += Math.sin(a.flap * 0.7) * dt * 0.03;
      }
    }
    this.animals = this.animals.filter(a =>
      (a.state !== 'hit' || a.t < 0.7) && a.x > this.view - 2.6 && a.x < this.view + 2.6 && a.y < 1.05);
  },
  // ---------- рисуване (first person: поляна, гора, паралакс) ----------
  draw() {
    const dom = this._dom; if (!dom) return;
    const cv = dom.canvas, ctx = cv.getContext('2d');
    const W = cv.width = cv.clientWidth || innerWidth, H = cv.height = cv.clientHeight || innerHeight;
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    sky.addColorStop(0, '#7ec8e8'); sky.addColorStop(1, '#dff3e2');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.62);
    ctx.fillStyle = '#fff7cc'; ctx.beginPath(); ctx.arc(W * 0.82 - this.view * W * 0.05, H * 0.14, H * 0.045, 0, 6.29); ctx.fill();
    // далечни планини (паралакс 0.15) и гора (0.45 / 0.8)
    ctx.fillStyle = '#9db8a4';
    ctx.beginPath(); ctx.moveTo(0, H * 0.62);
    for (let i = 0; i <= 8; i++) ctx.lineTo(i * W / 8 - (this.view * W * 0.04 % (W / 8)), H * (0.42 + (i % 2) * 0.09));
    ctx.lineTo(W, H * 0.62); ctx.closePath(); ctx.fill();
    const treeRow = (par, baseY, size, col) => {
      ctx.fillStyle = col;
      const step = size * 1.15, off = -(this.view * W * par % step);
      for (let x = off - step; x < W + step; x += step) {
        const h = size * (0.85 + ((Math.round((x + this.view * W * par) / step) * 37) % 10) / 28);
        ctx.beginPath();
        ctx.moveTo(x, baseY); ctx.lineTo(x + step / 2, baseY - h); ctx.lineTo(x + step, baseY);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(x + step / 2 - 2, baseY - 4, 4, 8);
      }
    };
    treeRow(0.18, H * 0.63, H * 0.2, '#5d8a5f');
    treeRow(0.45, H * 0.68, H * 0.3, '#3f7a45');
    const meadow = ctx.createLinearGradient(0, H * 0.62, 0, H);
    meadow.addColorStop(0, '#79b657'); meadow.addColorStop(1, '#4d8a3a');
    ctx.fillStyle = meadow; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    treeRow(0.85, H * 0.72, H * 0.42, '#2f6a38');
    // животни
    const sorted = this.animals.slice().sort((a, b) => a.y - b.y);
    for (const a of sorted) {
      const p = this.screenPos(a, W, H);
      if (p.x < -p.r * 2 || p.x > W + p.r * 2) continue;
      this.drawAnimal(ctx, a, p.x, p.y, p.r);
    }
    // пушка отдолу (first person) + откат
    const w = this.weapon(this.weaponId);
    ctx.save();
    ctx.translate(W / 2, H + this.recoil * H * 0.03);
    ctx.rotate(-0.06 - this.recoil * 0.05);
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath(); ctx.moveTo(-H * 0.05, 0); ctx.lineTo(-H * 0.012, -H * 0.34); ctx.lineTo(H * 0.012, -H * 0.34); ctx.lineTo(H * 0.07, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(-H * 0.008, -H * 0.52, H * 0.016, H * 0.2);
    if (w && w.cls === 'carbine') { ctx.fillStyle = '#111827'; rr(ctx, -H * 0.02, -H * 0.42, H * 0.04, H * 0.035, 4); ctx.fill(); }
    ctx.restore();
    // мерник в центъра
    const cx = W / 2, cy = H / 2, R = Math.max(16, H * 0.035);
    ctx.strokeStyle = 'rgba(20,30,20,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.29); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.7, cy); ctx.lineTo(cx - R * 0.45, cy);
    ctx.moveTo(cx + R * 0.45, cy); ctx.lineTo(cx + R * 1.7, cy);
    ctx.moveTo(cx, cy - R * 1.7); ctx.lineTo(cx, cy - R * 0.45);
    ctx.moveTo(cx, cy + R * 0.45); ctx.lineTo(cx, cy + R * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, 6.29); ctx.fill();
    if (this.reloadT > 0) {
      ctx.fillStyle = 'rgba(15,23,42,0.75)'; rr(ctx, cx - 70, cy + R + 12, 140, 22, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Презарежда…', cx, cy + R + 27); ctx.textAlign = 'left';
    }
  },
  drawAnimal(ctx, a, x, y, r) {
    const sp = this.species(a.sp), dir = a.vx >= 0 ? 1 : -1;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    if (a.state === 'hit') ctx.globalAlpha = Math.max(0, 1 - a.t * 1.4);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, r * (sp.kind === 'bird' ? 1.6 : 0.62), r * 0.9, r * 0.16, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = sp.col;
    if (sp.kind === 'bird') {
      const flap = Math.sin(a.flap) * r * 0.55;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * 0.42, 0, 0, 6.29); ctx.fill(); // тяло
      ctx.beginPath(); ctx.arc(r * 0.8, -r * 0.28, r * 0.34, 0, 6.29); ctx.fill(); // глава
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(r * 1.05, -r * 0.3); ctx.lineTo(r * 1.45, -r * 0.18); ctx.lineTo(r * 1.02, -r * 0.08); ctx.closePath(); ctx.fill(); // човка
      ctx.fillStyle = sp.col;
      ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.1); ctx.quadraticCurveTo(-r * 0.5, -r * 0.9 - flap, -r * 1.15, -r * 0.35 - flap); ctx.quadraticCurveTo(-r * 0.55, r * 0.05, -r * 0.1, r * 0.15); ctx.closePath(); ctx.fill(); // крило
      ctx.beginPath(); ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * (sp.id === 'pheasant' ? 2.1 : 1.35), r * 0.22); ctx.lineTo(-r * 0.75, r * 0.3); ctx.closePath(); ctx.fill(); // опашка
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(r * 0.9, -r * 0.36, Math.max(1.4, r * 0.07), 0, 6.29); ctx.fill();
    } else {
      const leg = Math.sin(a.flap * 0.9) * r * 0.28;
      ctx.strokeStyle = sp.col; ctx.lineWidth = Math.max(2, r * 0.13); ctx.lineCap = 'round';
      [[-0.55, leg], [-0.35, -leg], [0.4, -leg], [0.6, leg]].forEach(([lx, sw]) => {
        ctx.beginPath(); ctx.moveTo(r * lx, r * 0.18); ctx.lineTo(r * lx + sw, r * 0.62); ctx.stroke();
      });
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.5, 0, 0, 6.29); ctx.fill(); // тяло
      if (sp.id === 'fox') { ctx.beginPath(); ctx.ellipse(-r * 1.15, -r * 0.05, r * 0.5, r * 0.24, -0.4, 0, 6.29); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 1.55, -r * 0.18, r * 0.16, 0, 6.29); ctx.fill(); ctx.fillStyle = sp.col; }
      ctx.beginPath(); ctx.arc(r * 0.95, -r * 0.38, r * 0.36, 0, 6.29); ctx.fill(); // глава
      ctx.beginPath(); ctx.ellipse(r * 1.28, -r * 0.26, r * 0.24, r * 0.15, 0, 0, 6.29); ctx.fill(); // муцуна
      if (sp.id === 'hare') { ctx.strokeStyle = sp.col; ctx.lineWidth = Math.max(2, r * 0.12); ctx.beginPath(); ctx.moveTo(r * 0.85, -r * 0.66); ctx.lineTo(r * 0.7, -r * 1.35); ctx.moveTo(r * 1.0, -r * 0.66); ctx.lineTo(r * 1.05, -r * 1.4); ctx.stroke(); }
      if (sp.id === 'deer' || sp.id === 'roe') {
        ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = Math.max(1.6, r * 0.07);
        const s = sp.id === 'deer' ? 1 : 0.55;
        ctx.beginPath();
        ctx.moveTo(r * 0.85, -r * 0.68); ctx.lineTo(r * (0.85 - 0.25 * s), -r * (0.68 + 0.62 * s));
        ctx.moveTo(r * 0.78, -r * (0.68 + 0.35 * s)); ctx.lineTo(r * (0.78 - 0.3 * s), -r * (0.68 + 0.5 * s));
        ctx.moveTo(r * 1.02, -r * 0.68); ctx.lineTo(r * (1.02 + 0.28 * s), -r * (0.68 + 0.62 * s));
        ctx.moveTo(r * 1.12, -r * (0.68 + 0.35 * s)); ctx.lineTo(r * (1.12 + 0.3 * s), -r * (0.68 + 0.52 * s));
        ctx.stroke();
      }
      if (sp.id === 'mouflon') { ctx.strokeStyle = '#5a4030'; ctx.lineWidth = Math.max(2.4, r * 0.16); ctx.beginPath(); ctx.arc(r * 0.88, -r * 0.5, r * 0.3, 2.6, 6.0); ctx.stroke(); }
      if (sp.id === 'boar') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(r * 1.3, -r * 0.18); ctx.lineTo(r * 1.48, -r * 0.42); ctx.lineTo(r * 1.42, -r * 0.12); ctx.closePath(); ctx.fill(); }
      if (sp.id === 'badger') { ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(r * 0.95, -r * 0.42, r * 0.3, r * 0.2, 0, 0, 6.29); ctx.fill(); ctx.fillStyle = '#111827'; ctx.fillRect(r * 0.78, -r * 0.62, r * 0.13, r * 0.42); ctx.fillRect(r * 1.05, -r * 0.62, r * 0.13, r * 0.42); }
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(r * 1.02, -r * 0.46, Math.max(1.4, r * 0.07), 0, 6.29); ctx.fill();
    }
    ctx.restore();
  },
  ensureDom() {
    if (this._dom) { this._dom.root.classList.remove('hidden'); return this._dom; }
    const root = el('div', 'hunt hidden');
    root.id = 'hunt';
    const canvas = document.createElement('canvas'); canvas.className = 'hunt-canvas';
    const top = el('div', 'hunt-top');
    const info = el('div', 'hunt-info');
    const msg = el('div', 'hunt-msg');
    const weapons = el('div', 'hunt-weapons');
    const controls = el('div', 'hunt-controls');
    const mkBtn = (label, cls, down, up) => {
      const b = el('button', 'hunt-btn ' + (cls || ''), label);
      b.setAttribute('aria-label', label.replace(/<[^>]*>/g, ''));
      const on = (e) => { e.preventDefault(); down(); };
      b.addEventListener('pointerdown', on);
      if (up) { b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); }
      return b;
    };
    const left = mkBtn('◀', 'look', () => { this.keys.ArrowLeft = true; }, () => { this.keys.ArrowLeft = false; });
    const right = mkBtn('▶', 'look', () => { this.keys.ArrowRight = true; }, () => { this.keys.ArrowRight = false; });
    const fire = mkBtn('🔫 ОГЪН', 'fire', () => this.fire());
    const reload = mkBtn('↻ R', '', () => this.reload());
    const exit = mkBtn('✕ Изход', 'exit', () => this.stop());
    controls.append(left, fire, right, reload, exit);
    top.append(info, weapons);
    root.append(canvas, top, msg, controls);
    document.body.appendChild(root);
    // плъзгане = оглеждане; кратко докосване/клик върху сцената = изстрел
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, t: Date.now(), view: this.view, moved: false }; });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 8) drag.moved = true;
      if (drag.moved) this.view = clamp(drag.view - dx / Math.max(200, innerWidth) * 1.8, -1.6, 1.6);
    });
    canvas.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved && Date.now() - drag.t < 350) this.fire();
      drag = null;
    });
    document.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      this.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'Enter') this.fire();
      if (e.code === 'KeyR') this.reload();
      if (e.code === 'Escape') this.stop();
    }, true);
    document.addEventListener('keyup', (e) => { this.keys[e.code] = false; }, true);
    this._dom = { root, canvas, info, msg, weapons };
    root.classList.remove('hidden');
    return this._dom;
  },
  paintHud() {
    if (!this._dom) return;
    const w = this.weapon(this.weaponId), d = this.D();
    if (w) {
      this._dom.info.innerHTML = '<b>' + w.icon + ' ' + esc(w.n) + '</b><span>Патрони: ' + (this.mag[w.id] || 0) + '/' + w.mag +
        ' · резерв ' + d.ammo[w.ammo] + '</span><span>🦌 Улов: ' + d.catch.length + ' бр. · ' + this.catchKg() + ' кг · ~' + this.catchValue() + ' лв</span>';
    }
    this._dom.msg.textContent = this.msg || '';
    this._dom.msg.classList.toggle('hidden', !this.msg);
    this._dom.weapons.innerHTML = '';
    for (const ow of this.ownedWeapons()) {
      const b = el('button', 'hunt-chip' + (ow.id === this.weaponId ? ' on' : ''), ow.icon + ' ' + esc(ow.n.split(' (')[0]));
      b.onclick = () => this.switchWeapon(ow.id);
      this._dom.weapons.appendChild(b);
    }
  },
};

// ---------- цели: малък чип в HUD-а + панел дневни/седмични/главни ----------
function mainGoals54() {
  const d = Hunt.D(), nw = Ledger.netWorth();
  const nextTitle = Ledger.TITLE.find(t => nw < t[0]);
  const list = [
    { icon: '👑', label: nextTitle ? 'Следваща титла „' + nextTitle[1] + '“' : 'Най-високата титла е твоя', cur: nw, need: nextTitle ? nextTitle[0] : nw, fmt: v => UI.fmt(v) + ' лв нетна стойност' },
    { icon: '🎯', label: 'Купи въздушна пушка (магазин 🔫 ОРЪЖИЯ)', cur: Hunt.ownedWeapons().some(w => w.cls === 'air') ? 1 : 0, need: 1 },
    { icon: '🦌', label: 'Първи улов на лов (гората, бай Ловчо)', cur: Math.min(1, d.stats.caught), need: 1 },
    { icon: '🎓', label: 'Ловен курс със сертификат (450 лв при бай Пушка)', cur: d.course.cert ? 1 : 0, need: 1 },
    { icon: '⚖️', label: 'Продай дивеч за 1000 лв общо', cur: Math.min(1000, d.stats.soldValue), need: 1000, fmt: v => UI.fmt(v) + ' лв' },
    { icon: '🏭', label: 'Собствен/нает цех за играчки', cur: (Save.data.factory.owned || Save.data.factory.rented) ? 1 : 0, need: 1 },
    { icon: '🎓', label: 'Сертификати от Академията: 4', cur: Math.min(4, (Save.data.academy.certs || []).length), need: 4 },
  ];
  return list;
}
UI.goals = function () {
  this.openPanel('goals', '🎯 Цели', body => {
    body.appendChild(el('p', 'muted', 'Малката цел горе в HUD-а е първата недовършена дневна. Тук са всички — дневни, седмична и главни.'));
    body.appendChild(el('h3', '', '📅 Дневни цели (днес)'));
    const list = V5.ensureGoals();
    list.forEach((g, i) => {
      const prog = V5.goalProgress(g), done = prog >= g.need;
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + (g.claimed ? '✓ ' : done ? '🎯 ' : '') + esc(g.label) + '</b><small>' +
        Math.min(prog, g.need) + '/' + g.need + ' · награда ' + g.reward + ' лв</small>' + UI.bar(g.need ? prog / g.need * 100 : 0, done ? '#22c55e' : '#f59e0b')));
      row.appendChild(UI.btn(g.claimed ? 'Взето ✓' : 'Вземи ' + g.reward + ' лв', done && !g.claimed ? 'primary small' : 'small',
        () => { V5.claimGoal(i); UI.goals(); }, !(done && !g.claimed)));
      body.appendChild(row);
    });
    if (typeof V51 !== 'undefined') {
      const ch = V51.ensureChallenge(), def = V51.challengeDef(), prog = V51.challengeProgress();
      body.appendChild(el('h3', '', '🏆 Седмична цел'));
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + esc(def.label) + '</b><small>' + (def.fmt ? def.fmt(prog) : Math.floor(prog)) + '/' + def.need +
        ' · награда ' + def.reward + ' лв</small>' + UI.bar(def.need ? prog / def.need * 100 : 0, '#f59e0b')));
      row.appendChild(UI.btn(ch.claimed ? 'Взето ✓' : 'Вземи ' + def.reward + ' лв', prog >= def.need && !ch.claimed ? 'primary small' : 'small',
        () => { V51.claimChallenge(); UI.goals(); }, ch.claimed || prog < def.need));
      body.appendChild(row);
    }
    body.appendChild(el('h3', '', '👑 Главни цели'));
    for (const g of mainGoals54()) {
      const done = g.cur >= g.need;
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + g.icon + ' ' + esc(g.label) + (done ? ' ✓' : '') + '</b><small>' +
        (g.fmt ? g.fmt(Math.min(g.cur, g.need)) + ' / ' + g.fmt(g.need) : Math.min(g.cur, g.need) + '/' + g.need) + '</small>' +
        UI.bar(g.need ? g.cur / g.need * 100 : 100, done ? '#22c55e' : '#38bdf8')));
      body.appendChild(row);
    }
  });
};
// HUD чипът: кратък, видим и на телефон, клик → целите (не пречи на играта)
if (typeof V5 !== 'undefined') {
  V5.goalText = function () {
    const list = this.ensureGoals();
    const open = list.find(g => !g.claimed);
    if (!open) return '🎯 Целите за днес ✓';
    const prog = Math.min(this.goalProgress(open), open.need);
    return '🎯 ' + open.label + ' ' + prog + '/' + open.need;
  };
}

// ---------- панели: магазин, курс, лов, продажба на улова ----------
function catchRows54(body, back) {
  const list = Hunt.catchList();
  if (!list.length) {
    body.appendChild(el('p', 'muted', 'Нямаш улов. Ловът е в гората при бай Ловчо (табела 🦌 ЛОВ) — трябва ти оръжие и боеприпаси.'));
    return;
  }
  body.appendChild(el('p', '', '⚖️ Улов в раницата: <b>' + list.length + ' бр. · ' + Hunt.catchKg() + ' кг · общо ' + Hunt.catchValue() + ' лв</b>'));
  list.forEach((c, i) => {
    const sp = Hunt.species(c.sp) || { icon: '🦌', n: c.sp };
    const row = el('div', 'client');
    row.appendChild(el('div', '', '<b>' + sp.icon + ' ' + esc(sp.n) + '</b><small>' + c.kg + ' кг × ' + c.price + ' лв/кг = <b>' + c.value + ' лв</b> · ден ' + c.day + '</small>'));
    row.appendChild(UI.btn('Продай ' + c.value + ' лв', 'primary small', () => {
      const r = Hunt.sellCatch(i); UI.toast(r.msg); back();
    }));
    body.appendChild(row);
  });
  body.appendChild(UI.btn('⚖️ Продай ВСИЧКИЯ улов (' + Hunt.catchValue() + ' лв)', 'primary', () => {
    const r = Hunt.sellCatch(); UI.toast('🎯 ' + r.msg); back();
  }));
}
UI.gunshop = function () {
  const d = Hunt.D();
  this.openPanel('gunshop', '🔫 Магазин за оръжия „Точен изстрел“', body => {
    body.appendChild(el('p', 'muted', 'Бай Пушка: „Въздушните са свободни. Ловните искат курс със сертификат — така е по закон и по акъл.“'));
    const courseRow = el('div', 'client');
    courseRow.appendChild(el('div', '', '<b>🎓 Ловен курс — ' + HUNT_COURSE.price + ' лв</b><small>' +
      (d.course.cert ? 'Сертификат ✓ — ловните оръжия са отключени.' :
        d.course.enrolled ? 'Записан: уроци ' + HUNT_COURSE.lessons.filter((l, i) => d.course.lessons[i]).length + '/3' + (d.course.best ? ' · най-добър тест ' + d.course.best + '%' : '') :
          '3 урока + тест (70%). Отключва гладкоцевни и карабини.') + '</small>'));
    courseRow.appendChild(UI.btn(d.course.cert ? 'Сертификат ✓' : d.course.enrolled ? 'Продължи курса' : 'Запиши се (' + HUNT_COURSE.price + ' лв)',
      'primary small', () => UI.course(), d.course.cert));
    body.appendChild(courseRow);
    const huntRow = el('div', 'client');
    huntRow.appendChild(el('div', '', '<b>🦌 Лов (first person)</b><small>Поляната в гората при бай Ловчо. Оглеждай се ←/→, мерник в центъра, уловът се продава по килограм.</small>'));
    huntRow.appendChild(UI.btn('🦌 На лов', 'primary small', () => {
      const r = Hunt.start(); if (!r.ok) UI.toast(r.msg); else UI.closeAll();
    }, !Hunt.ownedWeapons().length));
    body.appendChild(huntRow);
    body.appendChild(el('h3', '', '🎯 Въздушни пушки (без курс)'));
    for (const w of WEAPONS.filter(x => x.cls === 'air')) body.appendChild(weaponRow54(w));
    body.appendChild(el('h3', '', '🔫 Гладкоцевни (искат сертификат)'));
    for (const w of WEAPONS.filter(x => x.cls === 'smooth')) body.appendChild(weaponRow54(w));
    body.appendChild(el('h3', '', '🔭 Карабини (искат сертификат)'));
    for (const w of WEAPONS.filter(x => x.cls === 'carbine')) body.appendChild(weaponRow54(w));
    body.appendChild(el('h3', '', '🧨 Боеприпаси'));
    for (const id in AMMO) {
      const a = AMMO[id];
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + a.icon + ' ' + esc(a.n) + ' ×' + a.pack + '</b><small>Имаш: ' + d.ammo[id] + ' бр.</small>'));
      row.appendChild(UI.btn('Купи ' + a.price + ' лв', 'primary small', () => {
        const r = Hunt.buyAmmo(id); UI.toast(r.msg); if (r.ok) UI.gunshop();
      }, Save.data.money < a.price));
      body.appendChild(row);
    }
    body.appendChild(el('h3', '', '⚖️ Изкупуване на дивеч'));
    catchRows54(body, () => UI.gunshop());
  });
};
function weaponRow54(w) {
  const d = Hunt.D(), owned = !!d.weapons[w.id], locked = Hunt.locked(w);
  const row = el('div', 'client');
  row.appendChild(el('div', '', '<b>' + w.icon + ' ' + esc(w.n) + (owned ? ' ✓' : locked ? ' 🔒' : '') + '</b><small>' +
    esc(w.desc) + '<br>Сила ' + w.power + ' · точност ' + Math.round(w.acc * 100) + '% · магазин ' + w.mag + ' · ' + AMMO[w.ammo].n +
    (locked ? '<br>🔒 Иска ловен курс със сертификат — курсът е горе в този магазин (300 лв).' : '') + '</small>'));
  row.appendChild(UI.btn(owned ? 'Имаш я ✓' : locked ? '🔒 Курс първо' : 'Купи ' + UI.fmt(w.price) + ' лв',
    owned || locked ? 'small' : 'primary small', () => {
      if (locked) { UI.course(); return; }
      const r = Hunt.buyWeapon(w.id); UI.toast(r.msg); if (r.ok) UI.gunshop();
    }, owned || (!locked && Save.data.money < w.price)));
  return row;
}
UI.course = function () {
  const d = Hunt.D();
  this.openPanel('course', '🎓 Ловен курс', body => {
    if (d.course.cert) {
      body.appendChild(el('p', '', '🎓 Имаш ловен сертификат ✓ (най-добър тест ' + d.course.best + '%). Гладкоцевните и карабините са отключени в магазина.'));
      body.appendChild(UI.btn('🔫 Към магазина', 'primary', () => UI.gunshop()));
      return;
    }
    body.appendChild(el('p', 'muted', 'Цена ' + HUNT_COURSE.price + ' лв еднократно. 3 урока с въпрос след всеки + тест от 6 въпроса. Минава се с 70% (5 от 6). Повторният тест е безплатен.'));
    if (!d.course.enrolled) {
      body.appendChild(UI.btn('Запиши се за ' + HUNT_COURSE.price + ' лв', 'primary', () => {
        const r = Hunt.enroll(); UI.toast(r.msg); if (r.ok) UI.course();
      }, Save.data.money < HUNT_COURSE.price));
      return;
    }
    HUNT_COURSE.lessons.forEach((l, i) => {
      const done = !!d.course.lessons[i];
      const row = el('div', 'client');
      row.appendChild(el('div', '', '<b>' + (done ? '✓' : (i + 1) + '.') + ' ' + esc(l.t) + '</b><small>' + (done ? 'Минат' : 'Урок + въпрос') + '</small>'));
      row.appendChild(UI.btn(done ? 'Прочети пак' : 'Започни', done ? 'small' : 'primary small', () => UI.courseLesson(i)));
      body.appendChild(row);
    });
    const testRow = el('div', 'client');
    testRow.appendChild(el('div', '', '<b>📝 Тест (6 въпроса, 70%)</b><small>' +
      (Hunt.lessonsDone() ? 'Готов си.' : 'Първо завърши 3-те урока.') + (d.course.best ? ' Най-добър резултат: ' + d.course.best + '%.' : '') + '</small>'));
    testRow.appendChild(UI.btn('Започни теста', 'primary small', () => UI.courseTest(), !Hunt.lessonsDone()));
    body.appendChild(testRow);
  }, { cls: 'tut-panel' });
};
UI.courseLesson = function (i) {
  const l = HUNT_COURSE.lessons[i];
  this.openPanel('course', '🎓 Урок ' + (i + 1) + '/3: ' + l.t, body => {
    body.appendChild(el('p', '', esc(l.txt)));
    body.appendChild(el('h3', '', esc(l.q)));
    l.opts.forEach((o, oi) => {
      body.appendChild(UI.btn(esc(o), '', () => {
        const r = Hunt.completeLesson(i, oi);
        UI.toast(r.msg);
        if (r.ok) UI.course();
      }));
    });
    body.appendChild(UI.btn('← Назад към курса', 'small', () => UI.course()));
  }, { cls: 'tut-panel' });
};
UI.courseTest = function () {
  const answers = new Array(HUNT_COURSE.test.length).fill(-1);
  this.openPanel('course', '📝 Ловен тест', body => {
    body.appendChild(el('p', 'muted', '6 въпроса, минава се с 70% (5 верни). Избери отговор на всеки и натисни „Предай“.'));
    HUNT_COURSE.test.forEach((q, qi) => {
      body.appendChild(el('h3', '', (qi + 1) + '. ' + esc(q.q)));
      const row = el('div', 'row-wrap');
      q.opts.forEach((o, oi) => {
        const b = UI.btn(esc(o), 'small', () => {
          answers[qi] = oi;
          [...row.children].forEach(c => c.classList.remove('primary'));
          b.classList.add('primary');
        });
        row.appendChild(b);
      });
      body.appendChild(row);
    });
    body.appendChild(UI.btn('Предай теста', 'primary', () => {
      if (answers.some(a => a < 0)) { UI.toast('Отговори на всички въпроси първо.'); return; }
      const r = Hunt.submitTest(answers);
      UI.toast(r.msg, 4200, null, { priority: 2, group: 'course' });
      UI.course();
    }));
  }, { cls: 'tut-panel' });
};
UI.huntHub = function () {
  const d = Hunt.D();
  this.openPanel('hunt', '🦌 Бай Ловчо — лов и дивеч', body => {
    body.appendChild(el('p', 'muted', '„Поляната е твоя, бос. Оглеждай се наляво-надясно, мерникът е в центъра. Уловът плащам по килограм — тегло × цена според вида.“'));
    const owned = Hunt.ownedWeapons();
    if (!owned.length) {
      body.appendChild(el('p', '', 'Нямаш оръжие. Въздушна пушка от 240 лв се купува в града: магазин 🔫 ОРЪЖИЯ (югоизток до автосалона, маркер на миникартата).'));
    } else {
      body.appendChild(el('h3', '', '🦌 Избери оръжие и тръгвай'));
      for (const w of owned) {
        const row = el('div', 'client');
        row.appendChild(el('div', '', '<b>' + w.icon + ' ' + esc(w.n) + '</b><small>Сила ' + w.power + ' · боеприпаси в резерв: ' + d.ammo[w.ammo] + ' (' + AMMO[w.ammo].n + ')</small>'));
        row.appendChild(UI.btn('🦌 На лов', 'primary small', () => {
          const r = Hunt.start(w.id); if (!r.ok) UI.toast(r.msg); else UI.closeAll();
        }));
        body.appendChild(row);
      }
      body.appendChild(el('p', 'small muted', 'С въздушна: врабчета, гугутки, гълъби, гривяци, фазани. С ловна/карабина: заек, лисица (~6 кг × 22 = ~132 лв), язовец, сърна, дива свиня, елен. Слабо оръжие срещу голямо животно не върши работа.'));
    }
    body.appendChild(el('h3', '', '⚖️ Продай улова по килограм'));
    catchRows54(body, () => UI.huntHub());
    body.appendChild(el('p', 'small muted', 'Статистика: изстрели ' + d.stats.shots + ' · уловени ' + d.stats.caught + ' · продадено ' + d.stats.soldKg + ' кг за ' + d.stats.soldValue + ' лв.'));
  });
};
// бърз достъп от раницата → „🏆 Бос“: цели, лов, магазин
if (typeof V51 !== 'undefined' && V51.paintHub) {
  const _paintHub = V51.paintHub.bind(V51);
  V51.paintHub = function (body) {
    const row = el('div', 'row-wrap');
    row.appendChild(UI.btn('🎯 Цели', 'primary small', () => UI.goals()));
    row.appendChild(UI.btn('🦌 Лов', 'primary small', () => UI.huntHub()));
    row.appendChild(UI.btn('🔫 Магазин за оръжия', 'primary small', () => UI.gunshop()));
    body.appendChild(row);
    _paintHub(body);
  };
}
// уловът и оръжията се виждат и в раницата (Инвентар)
if (typeof UI.tabInv === 'function') {
  const _tabInv = UI.tabInv.bind(UI);
  UI.tabInv = function (c) {
    _tabInv(c);
    const d = Hunt.D();
    if (Hunt.ownedWeapons().length || d.catch.length) {
      c.appendChild(el('h3', '', '🔫 Оръжия и улов'));
      const lines = Hunt.ownedWeapons().map(w => w.icon + ' ' + esc(w.n) + ' (боеприпаси: ' + d.ammo[w.ammo] + ')');
      if (d.catch.length) lines.push('⚖️ Улов: ' + d.catch.length + ' бр. · ' + Hunt.catchKg() + ' кг · ~' + Hunt.catchValue() + ' лв (продава се при бай Ловчо/бай Пушка)');
      c.appendChild(el('p', 'small', lines.join('<br>')));
      const row = el('div', 'row-wrap');
      row.appendChild(UI.btn('🦌 Лов / продай улова', 'primary small', () => UI.huntHub()));
      row.appendChild(UI.btn('🔫 Магазин за оръжия', 'small', () => UI.gunshop()));
      c.appendChild(row);
    }
  };
}
