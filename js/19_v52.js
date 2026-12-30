'use strict';
/* =====================================================================
   19_v52.js — v5.2 „Соло текстове, увод и tutorials“
   1) Единна опашка за известия: в даден момент се вижда САМО ЕДНО
      съобщение, малко и стъклено горе в средата, без да блокира играта
      (pointer-events:none, само малкият ✕ е кликаем). Важните минават
      напред, дребните се обединяват („+3 поръчки“) или се пропускат
      при препълване; подробното остава в Telegram историята/панелите.
   2) Кинематографичен увод за нова игра (историята на Тошо), с
      Пропусни/Напред и повторен преглед от менюто („🎬 Увод“).
   3) Интерактивен tutorial на стъпки в самата игра + меню
      „🎓 Tutorials / Как се играе“ с глави по теми и търсене.
   ===================================================================== */

// ---------------------------------------------------------------------
// 1) СОЛО ИЗВЕСТИЯ — опашка с приоритет и обединяване
// ---------------------------------------------------------------------
const Notify = {
  queue: [], current: null, timer: null, seq: 0, suppressed: 0, hold: false, minor: 0, lastSummary: Date.now(),
  MAXQ: 3, // v5.4: малка опашка — известията не трябва да са втора работа
  mode() {
    const s = (typeof Save !== 'undefined' && Save.data && Save.data.settings) || {};
    return ['all', 'less', 'off'].includes(s.notify) ? s.notify : 'less';
  },
  plain(msg) { return String(msg || '').replace(/<[^>]*>/g, ''); },
  // дългите текстове се съкращават за соло съобщението; пълният текст
  // остава в Telegram историята / панела, откъдето е дошъл
  shorten(msg) {
    const text = this.plain(msg).trim();
    if (text.length <= 105) return msg;
    const cut = text.slice(0, 105);
    const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    return esc((dot > 45 ? cut.slice(0, dot + 1) : cut.slice(0, 102).trim()) + ' …');
  },
  classify(msg, opts) {
    const t = this.plain(msg);
    let p = opts.priority;
    if (p === undefined) {
      // v5.4: само наистина важното е приоритет 2+; рутината е 0 и в тихия
      // режим (подразбиращ се) не излиза изобщо — брои се за рядко обобщение
      if (/🚨|⚠|Нямаш|грешк|изтече|гладен|нисък баланс|СВИДЕТЕЛ|затвор|пропадна|ЛИХВАР|недостиг|пълна кошара/i.test(t)) p = 3;
      else if (/постижени|цел изпълнена|сертификат|ловен курс|предизвикателство изпълнено|мисия изпълнена|клиент по Telegram|нова титла|ниво нагоре/i.test(t)) p = 2;
      else if (/^купено|^изработено|^продадено|музиката е|би{2,}п|^намери:|^\+1 сено|изяде|яде |погали|полива|засади|събра|нахрани|почисти|боядиса|паркира|качи се|слезе от|произведе|трупи|яйц|мляко|вълна|обработ|достав|кампания|реклама|продажба|\+\d+ лв|поръчк|митниц|събитие|новини|времето|дъжд|слънчево|💬/i.test(t)) p = 0;
      else p = 1;
    }
    let group = opts.group;
    if (!group) {
      if (/поръчк/i.test(t)) group = 'orders';
      else if (/постижени/i.test(t)) group = 'ach';
      else if (/📱|телеграм/i.test(t)) group = 'tg';
      else if (/💬|месинджър/i.test(t)) group = 'msgr';
      else if (/цехът произведе|произведе \d+ бр/i.test(t)) group = 'factory';
    }
    const kind = opts.type || (p >= 3 ? 'warn' : /\+\d+ лв|✓|сертификат|изпълнен|готово/i.test(t) ? 'ok' : /📱|💬|телеграм|месинджър/i.test(t) ? 'msg' : 'info');
    return { priority: p, group: group || null, kind };
  },
  countMsg(item) {
    const n = item.count;
    if (item.countLabel) return item.countLabel.replace('{n}', n);
    if (item.group === 'orders') return '📦 +' + n + ' поръчки — виж „МоятСайт“ / Telegram';
    if (item.group === 'ach') return '🏆 +' + n + ' постижения — раница → „🏆 Бос“';
    if (item.group === 'tg' || (item.group || '').startsWith('tg:')) return '📱 +' + n + ' съобщения в Telegram';
    if (item.group === 'msgr') return '💬 +' + n + ' съобщения в Месинджър';
    if (item.group === 'factory') return '🏭 Цехът произведе още продукция (×' + n + ')';
    return item.msg + ' <b>(×' + n + ')</b>';
  },
  // връща: 'shown' | 'queued' | 'merged' | 'dropped'
  push(msg, ms, opts) {
    if (!msg) return 'dropped';
    opts = opts || {};
    const c = this.classify(msg, opts);
    const mode = this.mode();
    if ((mode === 'off' && c.priority < 3) || (mode === 'less' && c.priority < 1)) {
      this.suppressed++; this.minor++;
      this.maybeSummary(mode);
      this.paintBadge(); return 'dropped';
    }
    // обединяване със същото видимо/чакащо съобщение от същата група
    if (c.group) {
      const same = (this.current && this.current.group === c.group) ? this.current
        : this.queue.find(q => q.group === c.group);
      if (same) {
        same.count++;
        same.priority = Math.max(same.priority, c.priority);
        if (opts.countLabel) same.countLabel = opts.countLabel;
        if (same === this.current) { this.render(); this.arm(Math.max(same.ms, 2200)); }
        this.paintBadge();
        return 'merged';
      }
    }
    const item = {
      msg: this.shorten(msg), ms: clamp(Math.round(ms || 2200), 1300, 3200),
      priority: c.priority, group: c.group, kind: c.kind, count: 1,
      countLabel: opts.countLabel || null, seq: ++this.seq,
    };
    if (mode === 'less') item.ms = Math.round(item.ms * 0.8);
    // спешно съобщение измества дребно видимо (дребното не се губи —
    // брои се в баджа и подробното е в Telegram/панелите)
    if (!this.hold && this.current && item.priority >= 3 && this.current.priority < 2) {
      this.suppressed++; this.current = null; clearTimeout(this.timer);
    }
    if (!this.current && !this.hold) { this.current = item; this.render(); this.arm(item.ms); this.paintBadge(); return 'shown'; }
    // опашката е подредена: приоритет ↓, после ред на пристигане
    let at = this.queue.findIndex(q => q.priority < item.priority);
    if (at < 0) at = this.queue.length;
    this.queue.splice(at, 0, item);
    if (this.queue.length > this.MAXQ) {
      // препълване: пада най-дребното (най-старото сред най-ниския приоритет)
      let dropAt = 0;
      for (let i = 1; i < this.queue.length; i++) if (this.queue[i].priority <= this.queue[dropAt].priority) dropAt = i;
      const dropped = this.queue.splice(dropAt, 1)[0];
      this.suppressed++; this.paintBadge();
      return dropped === item ? 'dropped' : 'queued';
    }
    this.paintBadge();
    return 'queued';
  },
  // дребните събития се събират в ЕДНО кратко обобщение, най-много веднъж на 3 мин
  maybeSummary(mode, force) {
    const now = Date.now();
    if (this.minor < 6) return false;
    if (!force && now - this.lastSummary < 180000) return false;
    const n = this.minor; this.minor = 0; this.lastSummary = now;
    this.push('📦 Рутина: ' + n + ' дребни събития (детайли в панелите/Telegram).', 2400, { priority: 1, group: 'routine' });
    return true;
  },
  arm(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.expire(), ms);
  },
  expire() {
    const box = document.getElementById('toasts');
    const t = box && box.children && box.children[0];
    if (t && t.classList) t.classList.add('out');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.current = null; this.next(); }, 200);
  },
  dismiss() { // ✕, баджът или клавиш X — веднага следващото
    clearTimeout(this.timer);
    this.current = null;
    this.next();
  },
  next() {
    if (this.hold) { this.render(); this.paintBadge(); return; }
    this.current = this.queue.shift() || null;
    this.render();
    if (this.current) this.arm(this.current.ms);
    this.paintBadge();
  },
  clear() {
    clearTimeout(this.timer);
    this.queue = []; this.current = null; this.suppressed = 0; this.minor = 0;
    this.render(); this.paintBadge();
  },
  setHold(on) {
    this.hold = !!on;
    if (!this.hold && !this.current && this.queue.length) this.next();
    else { this.render(); this.paintBadge(); }
  },
  render() {
    const box = document.getElementById('toasts');
    if (!box) return;
    box.innerHTML = '';
    if (!this.current || this.hold) return;
    const item = this.current;
    const t = el('div', 'toast solo ' + item.kind);
    t.setAttribute('role', 'status');
    const span = el('span', 'toast-text', item.count > 1 ? this.countMsg(item) : item.msg);
    const x = el('button', 'toast-x', '✕');
    x.setAttribute('aria-label', 'Затвори известието');
    x.title = 'Затвори (X)';
    x.onclick = () => Notify.dismiss();
    t.appendChild(span); t.appendChild(x);
    box.appendChild(t); // винаги точно ЕДНО съобщение
  },
  paintBadge() {
    const b = document.getElementById('notifyBadge');
    if (!b) return;
    const n = this.queue.length + this.suppressed;
    b.textContent = '🔔 ' + n;
    b.title = this.queue.length ? 'Още ' + this.queue.length + ' известия чакат — натисни за следващото'
      : 'Пропуснати дребни известия — подробностите са в Telegram/HUD';
    b.classList.toggle('hidden', n === 0);
  },
  state() {
    return {
      visible: this.current && !this.hold ? 1 : 0,
      current: this.current ? this.plain(this.current.count > 1 ? this.countMsg(this.current) : this.current.msg) : null,
      queued: this.queue.length, suppressed: this.suppressed, hold: this.hold,
    };
  },
};
// всички стари UI.toast(...) минават през соло опашката, без промяна на повикванията
UI.toast = function (msg, ms, type, opts) {
  if (type && typeof type === 'object') { opts = type; type = opts.type; }
  return Notify.push(msg, ms, Object.assign({}, opts || {}, type ? { type } : {}));
};
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('keydown', e => {
    const tgt = e.target;
    if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) return;
    if (e.code === 'KeyX' && Notify.current) Notify.dismiss();
  });
}

// ---------------------------------------------------------------------
// 2) УВОД + 3) TUTORIALS
// ---------------------------------------------------------------------
const INTRO_SCENES = [
  { icon: '🧸', spr: 'made_plush', title: 'Тошо и петте лева', text: 'Това е Тошо. В джоба му има точно 5 лева, в главата — цял град с идеи, а вкъщи мама пази джобните като банка. Градът е пълен с деца, които обичат играчки. Тошо го е забелязал.' },
  { icon: '🛒', spr: 'ball', title: 'Първата сделка', text: 'Всичко започва малко: една играчка от градината, едно дете в парка, първите спечелени левчета. После — магазин, стока, раница и въпросът на всеки бос: „Как да продам още?“' },
  { icon: '📱', spr: 'duck', title: 'Телефон, сайт, реклами', text: 'С телефон клиентите пишат сами. С компютър Тошо пуска онлайн магазин, реклами с истински метрики и внос от далечен Китай. Поръчките не чакат — опаковай, изпращай, смятай маржа.' },
  { icon: '🏭', spr: 'factory', title: 'Цех, ферма и гора', text: 'Истинският бос не само препродава: произвежда в собствен цех, гледа животни във фермата и реже дърва в гората с кон и каруца. Трудът е бавен, но плаща сигурно.' },
  { icon: '🎓', spr: 'cert', title: 'Академия за босове', text: 'Маркетинг, магазин, производство, финанси — в Академията Тошо учи как работят истинските бизнеси: ROAS, себестойност, паричен поток. Знанието тук дава реални бонуси.' },
  { icon: '👑', spr: 'made_robot', title: 'От нулата до империя', text: 'Полиция, конкуренти, глад и данъци ще се опитат да го спрат. Но титлата чака: от уличен търговец до ИМПЕРИЯ „ТОШО“. Яж, учи, продавай — и не забравяй да се забавляваш. Да започваме!' },
];

const TUT_STEPS = [
  { id: 'move', icon: '🚶', title: 'Разходи се из града', text: 'Движи се с WASD / стрелки или джойстика вляво. Отиди малко напред — градът е твой.', reward: 5, target: null,
    check: () => V52._movePx > 110 },
  { id: 'action', icon: '👆', title: 'Действие с E', text: 'Застани до магазин, играчка или човек и натисни E (на телефон — големият бутон E). Така се говори, купува и взима.', reward: 5, target: { map: 'town', x: 75, y: 35, label: 'магазинът' },
    check: () => V52._acted || !!UI.open },
  { id: 'stock', icon: '🎒', title: 'Вземи първа стока', text: 'Вземи играчка от градината/парка или купи стока от магазина. Раницата е с I / Tab или 🎒.', reward: 10, target: { map: 'town', x: 75, y: 35, label: 'магазинът' },
    check: () => (Save.data.stats.stockBought || 0) > 0 || Economy.carriedToys() > 0 || Object.keys(Save.data.inv).length >= 3 },
  { id: 'money', icon: '💰', title: 'Първа продажба', text: 'Продай играчка на дете в парка (E до дете със знак $). Първите пари са най-сладки.', reward: 10, target: { map: 'town', x: 31, y: 63, label: 'паркът' },
    check: () => Save.data.deals > 0 || Save.data.money >= 25 || Ledger.todaySum('earn') > 0 },
  { id: 'food', icon: '🍽', title: 'Нахрани се', text: 'Гладът те забавя. Бистро „Топла баница“ е до магазина (баница 5 лв), кухнята е вкъщи, храна се яде и от раницата.', reward: 8, target: { map: 'town', x: 87, y: 35, label: 'бистрото' },
    check: () => (Save.data.stats.meals || 0) > 0 },
  { id: 'phone', icon: '📱', title: 'Купи телефон', text: 'Телефонът (магазин, 150 лв) носи клиенти в Месинджър и Telegram, ОЛХ и борса в джоба ти. Можеш и по-късно — пропусни стъпката.', reward: 15, target: { map: 'town', x: 75, y: 35, label: 'магазинът' },
    check: () => !!Save.data.owned.phone },
  { id: 'online', icon: '💻', title: 'Онлайн магазин и реклама', text: 'Компютър (350 лв) вкъщи → „МоятСайт“: създай сайт, добави обява, после реклама в ЛайкБук Ads. Поръчките идват сами.', reward: 20, target: { map: 'town', x: 77, y: 19, label: 'вкъщи' },
    check: () => (Save.data.site.created && Save.data.site.items.length > 0) || (Save.data.ads.campaigns || []).length > 0 },
  { id: 'learn', icon: '🎓', title: 'Учи в Академията', text: 'В компютъра отвори Академията и завърши един урок — Маркетинг е добър старт. Сертификатите дават бонуси.', reward: 15, target: { map: 'town', x: 77, y: 19, label: 'вкъщи (компютър)' },
    check: () => (Save.data.stats.lessons || 0) > 0 },
  { id: 'save', icon: '💾', title: 'Пауза и сейфове', text: 'Отвори паузата (Esc / P или ❚❚ горе) и виж „Сейфове“ — имаш 3 профила, запазването е автоматично.', reward: 5, target: null,
    check: () => UI.open === 'pause' || UI.open === 'slots' },
];

// v5.3: пълно обучение — 27 стъпки в 8 етапа през всички системи.
// Първите 9 запазват id/реда (миграция и награди от v5.2 не се чупят).
const TUT_STAGES = ['Основи', 'Магазин и реклама', 'Внос и логистика', 'Ферма', 'Гора', 'Шофиране и мотор', 'Цех', 'Академия и бизнес', 'Лов и оръжия'];
(function () {
  const meta = { move: [0, 'basics'], action: [0, 'basics'], stock: [0, 'basics'], money: [0, 'basics'], food: [0, 'basics'], phone: [0, 'basics'], online: [0, 'online'], learn: [0, 'academy'], save: [0, 'saves'] };
  for (const st of TUT_STEPS) { const m = meta[st.id] || [0, 'basics']; st.stage = m[0]; st.chapter = m[1]; }
  const S53 = () => (Save.data.v53 && Save.data.v53.stats) || {};
  TUT_STEPS.push(
    { id: 'ad', stage: 1, chapter: 'online', icon: '📣', title: 'Пусни реклама', text: 'Компютър вкъщи → ЛайкБук Ads: избери аудитория и креатив, сложи дневен бюджет. Рекламата носи поръчки, докато спиш.', reward: 20, target: { map: 'town', x: 77, y: 19, label: 'вкъщи (компютър)' },
      check: () => (Save.data.ads.campaigns || []).length > 0 || (Save.data.stats.ads || 0) > 0 },
    { id: 'onlinesale', stage: 1, chapter: 'online', icon: '🛍', title: 'Онлайн продажба', text: 'Дръж стока на рафта у дома/в склада — поръчките от сайта се опаковат и изпращат (Иван го прави сам).', reward: 20, target: { map: 'town', x: 77, y: 19, label: 'вкъщи' },
      check: () => (Save.data.site.sales || 0) > 0 || (Save.data.site.totalEarned || 0) > 0 },
    { id: 'import', stage: 2, chapter: 'import', icon: '📦', title: 'Внос и митница', text: 'Компютър → Внос: поръчай евтина стока. Без склад пристига на митницата (до Районното) — вземи я с буса.', reward: 25, target: { map: 'town', x: 139, y: 36, label: 'митницата' },
      check: () => Economy.customsCount() > 0 || Economy.shelfCount() > 0 || Economy.vanCargoCount() > 0 || !!Save.data.owned.warehouse },
    { id: 'shelf', stage: 2, chapter: 'import', icon: '🏠', title: 'Рафт, склад или бус', text: 'Разтовари буса на рафта у дома (E на рафта вкъщи) — Иван и сайтът продават оттам. Бусът носи 99, рафтът 200.', reward: 20, target: { map: 'town', x: 77, y: 19, label: 'вкъщи (рафт)' },
      check: () => Economy.shelfCount() > 0 || Economy.vanCargoCount() > 0 || Object.keys(Save.data.wh || {}).length > 0 },
    { id: 'animal', stage: 3, chapter: 'farm', icon: '🐐', title: 'Купи животно', text: 'Кошарата е на изток (табела 🐐 КОШАРА). Бай Мишо при оградата продава животни веднага; пазарът в другия град е по-евтин. Двойка възрастни ражда малко на всеки 6 дни!', reward: 25, target: { map: 'town', x: 160, y: 39, label: 'бай Мишо при фермата' },
      check: () => Economy.animalsInPasture().length > 0 || (S53().animalsBought || 0) > 0 },
    { id: 'ivancare', stage: 3, chapter: 'farm', icon: '🧑‍🌾', title: 'Иван да обслужва животните', text: 'Наеми Иван (магазин) и дръж сено в коритото — той храни, събира цялата продукция и чисти ВСИЧКИ животни сам. Заплата 40 лв/ден.', reward: 25, target: { map: 'town', x: 163, y: 38, label: 'порта на кошарата' },
      check: () => (S53().ivanServed || 0) > 0 || Save.data.ivanFarm.n > 0 },
    { id: 'farmsell', stage: 3, chapter: 'farm', icon: '💰', title: 'Продай продукция или животно', text: 'Продукцията се продава като стока, а животни се продават при бай Мишо: възрастно 65% от цената, малко 35%. Панелът на кошарата показва всичко.', reward: 25, target: { map: 'town', x: 160, y: 39, label: 'бай Мишо (продажба)' },
      check: () => (S53().animalsSold || 0) > 0 || Save.data.farm.collected > 0 },
    { id: 'chainsaw', stage: 4, chapter: 'horse', icon: '🪚', title: 'Купи резачка', text: 'Гората е на юг по булеварда (табели 🌲 ГОРА ↓ и маркер на миникартата). Бай Кольо на поляната продава резачка за 450 лв.', reward: 25,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 40, y: 42, label: 'бай Кольо в гората' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (юг)' },
      check: () => !!Save.data.owned.chainsaw },
    { id: 'chop', stage: 4, chapter: 'horse', icon: '🌲', title: 'Отрежи дърво', text: 'В гората: E до дърво с резачката (~3 сек) = 3–5 трупи. Докарай каруцата наблизо, иначе носиш само 5 в раницата.', reward: 20,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 36, y: 30, label: 'дървета в гората' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (юг)' },
      check: () => (Save.data.forest.chopped || 0) > 0 || Economy.count('wood') > 0 || Save.data.forest.cartWood > 0 },
    { id: 'horsecart', stage: 4, chapter: 'horse', icon: '🐴', title: 'Кон с каруца', text: '850 лв при бай Кольо (или в магазина). Каруцата носи 30 трупи и се кара със стрелки: ↑ тръгвай, ↓ спирай, ←/→ завивай, Space „Тпру!“', reward: 30,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 40, y: 42, label: 'бай Кольо в гората' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (юг)' },
      check: () => !!Save.data.owned.horseCart },
    { id: 'woodsell', stage: 4, chapter: 'horse', icon: '🪵', title: 'Продай дърва', text: 'Трупите се продават при бай Кольо по 18 лв; договорът плаща 24 лв + 150 бонус за 60 трупи за 5 дни.', reward: 25,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 40, y: 42, label: 'бай Кольо (продажба)' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (юг)' },
      check: () => (Save.data.forest.sold || 0) > 0 || (Save.data.stats.woodSold || 0) > 0 },
    { id: 'drive', stage: 5, chapter: 'driving', icon: '🚗', title: 'Карай превозно средство', text: 'E до кола/бус/каруца/скутер/мотор. ↑ газ · ↓ спирачка · ←/→ завиване · Space ръчна · H клаксон. Километражът е долу вдясно.', reward: 20, target: { map: 'town', x: 153, y: 62, label: '🏍 автосалонът' },
      check: () => !!Game.driving || (Save.data.owned.car || Save.data.owned.van || Save.data.owned.horseCart || Save.data.owned.scooter || Save.data.owned.motor) },
    { id: 'moto', stage: 5, chapter: 'driving', icon: '🏍', title: 'Купи скутер или мотор', text: 'Автосалонът (югоизток, табела 🏍) и магазинът: скутер 400 лв, мотор 1300 лв. Бързи и маневрени, но без товар.', reward: 30, target: { map: 'town', x: 153, y: 62, label: '🏍 автосалонът (мотори)' },
      check: () => !!(Save.data.owned.scooter || Save.data.owned.motor) },
    { id: 'motoride', stage: 5, chapter: 'driving', icon: '🛵', title: 'Карай скутера/мотора', text: 'E до мотора, после ↑ газ, ←/→ завивай като моторите в трафика. Спри напълно и E, за да слезеш и паркираш.', reward: 25, target: { map: 'town', x: 153, y: 62, label: '🏍 автосалонът' },
      check: () => Game.driving === 'scooter' || Game.driving === 'motor' || (S53().motoKm || 0) > 0.05 },
    { id: 'factory', stage: 6, chapter: 'factory', icon: '🏭', title: 'Цех: наем или покупка', text: 'Цехът е в индустриалния район на север (табела ЦЕХ): наем 800 депозит + 120/ден или покупка 6000 лв.', reward: 40, target: { map: 'town', x: 132, y: 17, label: '🏭 цехът' },
      check: () => !!(Save.data.factory.owned || Save.data.factory.rented) },
    { id: 'produce', stage: 6, chapter: 'factory', icon: '⚙️', title: 'Произведи продукт', text: 'Машина + суровини + опашка в цеха = собствена продукция с твой бранд. Следи себестойността срещу продажната цена.', reward: 40, target: { map: 'town', x: 132, y: 17, label: '🏭 цехът' },
      check: () => (Save.data.factory.produced || 0) > 0 || (Save.data.stats.produced || 0) > 0 },
    { id: 'academy2', stage: 7, chapter: 'academy', icon: '🎓', title: 'Сертификат от Академията', text: 'Завърши ниво в Академията (компютър вкъщи): уроци + тест = сертификат с реален бонус завинаги.', reward: 40, target: { map: 'town', x: 77, y: 19, label: 'вкъщи (Академия)' },
      check: () => (Save.data.academy.certs || []).length > 0 || (Save.data.stats.lessons || 0) >= 3 },
    { id: 'biz', stage: 7, chapter: 'business', icon: '📊', title: 'Бизнес център', text: 'Отвори Бизнес центъра (телефон/пауза): P&L, KPI, марж и кеш резерв. Печалбата се гледа там, не по усещане.', reward: 30, target: null,
      check: () => (S53().bizSeen || 0) > 0 || UI.open === 'biz' },
    // ---- v5.4: етап 9 „Лов и оръжия“ ----
    { id: 'gunshop', stage: 8, chapter: 'hunting', icon: '🔫', title: 'Магазин за оръжия', text: 'Югоизток до автосалона: табела 🔫 ОРЪЖИЯ и маркер на миникартата. Въздушните пушки се купуват свободно; ловните искат ловен курс.', reward: 20, target: { map: 'town', x: 136, y: 66, label: '🔫 магазинът за оръжия' },
      check: () => Game.mapId === 'gunshop' || Object.keys((Save.data.v54 || {}).weapons || {}).length > 0 },
    { id: 'airgun', stage: 8, chapter: 'hunting', icon: '🎯', title: 'Купи въздушна пушка', text: 'При бай Пушка: „Врабче“ 180 лв, „Сокол“ 450, „Орел“ 850 + чашки. С въздушна се ловуват птици: врабчета, гугутки, гълъби, гривяци, фазани.', reward: 30, target: { map: 'town', x: 136, y: 66, label: '🔫 магазинът за оръжия' },
      check: () => typeof Hunt !== 'undefined' && Hunt.ownedWeapons().some(w => w.cls === 'air') },
    { id: 'hunt1', stage: 8, chapter: 'hunting', icon: '🦌', title: 'Първи лов (first person)', text: 'В гората при бай Ловчо (поляната) или от магазина: „Лов“. Оглеждай се ←/→ или с плъзгане, мерникът е в центъра, стрелба с клик/бутон, R = презареждане.', reward: 50,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 31, y: 44, label: 'бай Ловчо (лов)' } : { map: 'town', x: 60, y: 86, label: '🌲 Гората ↓ (лов при бай Ловчо)' },
      check: () => ((Save.data.v54 || {}).stats || {}).caught > 0 },
    { id: 'sellgame', stage: 8, chapter: 'hunting', icon: '⚖️', title: 'Продай улова по килограм', text: 'Уловът се пази в раницата. Бай Ловчо и бай Пушка изкупуват: тегло (кг) × цена/кг = сума. Ловният курс (300 лв, уроци + тест) отключва ИЖ-27 и карабини за голям дивеч.', reward: 80,
      target: () => Game.mapId === 'forest' ? { map: 'forest', x: 31, y: 44, label: 'бай Ловчо (изкупува дивеч)' } : { map: 'town', x: 136, y: 66, label: '🔫 бай Пушка (изкупува дивеч)' },
      check: () => ((Save.data.v54 || {}).stats || {}).soldValue > 0 },
  );
})();

const TUT_CHAPTERS = [
  { id: 'basics', icon: '🚶', title: 'Основи и управление', desc: 'Движение, E, раница, първи пари, квартали.',
    steps: [
      ['🕹', 'Движение', 'WASD / стрелки на компютър, джойстик вляво на телефон. Градът има 8 квартала — името е горе в HUD-а.'],
      ['👆', 'Действие E', 'E (или бутонът E на телефон) до човек, врата, играчка или машина. Подсказката долу казва какво ще стане.'],
      ['🎒', 'Раница', 'I / Tab или 🎒: инвентар, крафт, карти, машини, мисии и таб „🏆 Бос“. Храна се яде и оттук.'],
      ['💰', 'Първи пари', 'Играчки от градината (внимавай с учителките!) се продават на деца в парка. После купувай стока и препродавай с марж.'],
      ['🎯', 'Цели и мисии', 'Малката цел горе в HUD-а се вижда винаги и не пречи; клик върху нея отваря дневните, седмичните и главните цели.'],
      ['🔔', 'Малко известия', 'По подразбиране излиза само важното; рутината се брои в баджа 🔔 и се обобщава рядко. ✕ или X затваря. Настройка: Настройки → Известия.'],
    ], tip: 'Бизнес съвет: първо продай нещо малко, после реинвестирай. Кешът в джоба е по-важен от стоката на рафта.' },
  { id: 'driving', icon: '🚗', title: 'Шофиране със стрелки и километраж', desc: 'Скутер, мотор, кола, бус и каруца — еднакво управление.',
    steps: [
      ['⬆️', 'Газ и спирачка', '↑ = газ, ↓ = спирачка, а след спиране — задна. WASD работи като алтернатива (W/S).'],
      ['⬅️➡️', 'Волан', '←/→ завиват наляво/надясно; завоят зависи от скоростта — бавно в завой, бързо на права.'],
      ['🅿', 'Ръчна спирачка', 'Space спира силно (при коня — „Тпру!“). H е клаксон — внимавай край полиция!'],
      ['📱', 'На телефон', 'Големи педали ГАЗ/СПИРАЧКА, волан ◀ ▶, бутон 🅿 и 📯. Джойстикът също кара.'],
      ['🧭', 'Километраж', 'Аналогов циферблат долу вдясно: км/ч, предавка D/N/R, ГАЗ/СПИР/🅿. Каруцата има малък скоростомер с конче.'],
      ['🏍', 'Скутер и мотор', 'Автосалонът (югоизток) и магазинът: скутер „Бръм“ 400 лв (~83 км/ч), мотор „Вихър“ 1300 лв (~123 км/ч). Бързи и маневрени, но БЕЗ товар. В трафика моторите лавират с ездач и каска и бибиткат.'],
      ['🚦', 'Трафик', 'Светофарът на кръстовището работи, колите дават мигач и спират зад теб. Спри напълно и натисни E, за да слезеш и паркираш.'],
    ], tip: 'Труд съвет: бусът е за стока (99 бр.), колата — за бързина, каруцата — за дърва. Не карай животни в буса!' },
  { id: 'horse', icon: '🐴', title: 'Кон, каруца и дърва', desc: 'Табели 🌲 ГОРА ↓, резачка, кон, каруца и договори.',
    steps: [
      ['🌲', 'Гората', 'На юг по булеварда — следвай табелите „🌲 ГОРА ↓“ и етикета на миникартата. На поляната са дърварят бай Кольо и оборът.'],
      ['🪚', 'Резачка', '450 лв при бай Кольо. Докарай каруцата до дърветата, слез и E до дърво — ~3 сек, 3–5 трупи.'],
      ['🐴', 'Кон с каруца', '850 лв, носи 30 трупи (ъпгрейд 45/60). Кара се със стрелки като кола, само по-бавно и с копита.'],
      ['🪵', 'Продажба', 'Трупите се продават при бай Кольо по 18 лв. Договор: 60 трупи по 24 лв + 150 бонус за 5 дни.'],
      ['⬆️', 'Ъпгрейди', 'Резачка PRO реже по-бързо и дава +1 трупа; голямата каруца спестява курсове.'],
    ], tip: 'Бизнес съвет: договорът е сигурна цена срещу количество и срок — така работят и големите сделки.' },
  { id: 'online', icon: '🌐', title: 'Онлайн магазин и реклами', desc: 'Сайт, обяви, ЛайкБук Ads, фуния, Иван.',
    steps: [
      ['💻', 'Компютър', '350 лв от магазина, после вкъщи: „Костенурка ОС 95“ с 15 приложения.'],
      ['🛍', 'МоятСайт', 'Създай сайт, добави обяви с цени. Редакторът на начална страница вдига трафика (×1.0–1.48).'],
      ['📦', 'Поръчки', 'Опакова → Еконт/Спиди. Иван (1500 лв + 40/ден) обработва всичко автоматично докрай.'],
      ['📣', 'Реклами', 'ЛайкБук Ads: аудитория + креатив + дневен бюджет. Следи CPM/CTR/CPC/CPA и ROAS — под 2 при тънък марж е загуба.'],
      ['🌀', 'Фуния', 'TOFU привлича, MOFU убеждава, BOFU затваря продажбата. Тактиките дават бонуси.'],
      ['⭐', 'ХИТ продукти', 'Тествай продукт за 15 лв; хитовете (≥7) получават +40% цена и ×2.4 поръчки.'],
    ], tip: 'Бизнес съвет: първо добра страница и цена, после рекламен бюджет. Реклама към лоша страница е вода в пробита кофа.' },
  { id: 'import', icon: '📦', title: 'Внос, митница, бус и рафт', desc: 'Директ.кн, Али Експрес, Али Баба, дропшипинг.',
    steps: [
      ['🇨🇳', 'Три доставчика', 'Директ.кн е баланс; Али Експрес — дребно и бързо; Али Баба — едро евтино, но бавно и с дефекти/митница.'],
      ['🏭', 'Без склад → митница', 'Пратката чака на митницата до Районното. Не се губи — просто чака буса.'],
      ['🚐', 'Бус 99 бр.', 'Натовари с E до рампата и разтовари на рафта у дома (200 бр.). Сайтът и Иван взимат от рафта.'],
      ['🏬', 'Със склад', 'Вносът отива директно в склада — по-малко курсове, повече продажби.'],
      ['🤝', 'Преговори', 'В Бизнес центъра преговаряй веднъж дневно — трайна отстъпка до −18%.'],
      ['🚀', 'Дропшипинг', 'Договор 400 лв: китайските стоки отиват директно при клиента, без да ги пипаш.'],
    ], tip: 'Бизнес съвет: смятай цялата цена — стока + доставка + дефекти + митница. Най-евтината оферта рядко е най-евтина.' },
  { id: 'farm', icon: '🐐', title: 'Ферма и животни', desc: 'Продажба, раждане през 6 дни, Иван за всички животни.',
    steps: [
      ['🏡', 'Кошара', 'От Агро-щанда в другия град. Животните от пазара пристигат с трактор директно в кошарата.'],
      ['🌾', 'Хранене', 'Сено в коритото: 1 бала храни 2 животни (сеновал: 4). При малко сено се хранят най-гладните първо. Гал ги с E за щастие.'],
      ['🥛', 'Продукция', 'Мляко, яйца, вълна, трюфели — само от възрастни. Иван ги събира всички сам на рафта/в склада, храни и чисти.'],
      ['🧀', 'Мандра', '„Зорница“ преработва суровините в по-скъпи продукти — добавена стойност в действие.'],
      ['💰', 'Продажба на животни', 'При бай Мишо и в панела на кошарата: избери вид, брой и възраст. Възрастно = 65% от пазарната цена, малко = 35% (кокошка 26/14 лв, крава 585/315 лв). Потвърждаваш — парите влизат в баланса.'],
      ['🍼', 'Раждане през 6 дни', 'Всяка двойка ВЪЗРАСТНИ от един вид дава 1 малко на всеки 6 игрови дни (пиле, козле, агне, прасенце, малка алпака, теле). Малките растат 2–4 дни, после дават продукция и се продават по-скъпо. Панелът показва дни до следващо раждане.'],
      ['🏠', 'Капацитет и чистота', 'Кошарата побира 24 животни (голяма ограда: 36). Пълна кошара = няма покупка и раждането чака. Чистотата пада всеки ден; мръсната кошара забавя продукцията.'],
      ['🧑‍🌾', 'Иван обслужва всички', 'Иван обикаля животните в кошарата: храни ги със сено, събира ЦЯЛАТА готова продукция без лимит и чисти. Без сено или заплата предупреждава ясно. Отчетът е при него (E).'],
      ['👨‍🌾', 'Бай Мишо', 'При оградата купуваш животни на ×1.6 и сено 8 лв, и ПРОДАВАШ животни. Скъпо, но без път до другия град.'],
    ], tip: 'Труд съвет: фермата е бавен, но сигурен доход. Не я оставяй гладна, докато гониш реклами.' },
  { id: 'factory', icon: '🏭', title: 'Цех и машини', desc: 'Производство, суровини, работници, себестойност.',
    steps: [
      ['🏭', 'Наем или покупка', 'Цехът е в индустриалния район: наем 800 депозит + 120/ден или покупка 6000 лв.'],
      ['⚙️', 'Машини', 'Ръчна маса 600, преса 1800, 3D принтер 3500, робот линия 9000, опаковъчна 2200. Ъпгрейди до ниво 3.'],
      ['🧱', 'Суровини', 'Пластмаса, плат, електроника, опаковки, бои — от 3 доставчика: цена срещу срок и дефекти.'],
      ['📋', 'Опашка', 'Задай продукти с твоя бранд; производството тече с времето, нощем и офлайн (до 4 часа, 50%).'],
      ['👷', 'Работници', 'До 6 души, 200 лв + 55/ден, +32% скорост всеки. Надниците се плащат и в празен ден.'],
      ['🧮', 'Себестойност', 'Панелът сравнява себестойност срещу вносна и продажна цена. Произвеждай само каквото се продава.'],
    ], tip: 'Бизнес съвет: не купувай машина с последната стотинка — остави пари за суровини и надници.' },
  { id: 'academy', icon: '🎓', title: 'Академия и курсове', desc: '4 направления × 3 нива, сертификати с бонуси.',
    steps: [
      ['📚', 'Направления', 'Маркетинг, Онлайн магазин, Производство, Финанси — всяко с 3 нива (100/250/500 лв).'],
      ['✏️', 'Уроци', 'По 3 интерактивни урока на ниво: теория + задача (ROAS, CAC, марж, себестойност, бюджет).'],
      ['📝', 'Тест', '5 въпроса, праг 70%, може да се повтаря. Сертификатът е завинаги.'],
      ['🏅', 'Бонуси', 'Маркетинг: +конверсия; Магазин: +трафик, −връщания; Производство: −дефекти; Финанси: евтин заем/данък/наем.'],
      ['🔓', 'Без врати', 'Всичко в играта работи и без курс — Академията учи и усилва, не заключва.'],
    ], tip: 'Бизнес съвет: курсът се изплаща, когато приложиш урока същия ден — в реклама, цена или преговори.' },
  { id: 'business', icon: '📊', title: 'Бизнес център, P&L и KPI', desc: 'Печалба, марж, рейтинг, данък, сезони.',
    steps: [
      ['🧾', 'P&L', 'Днес и 7 дни: приходи − COGS = брутен марж; после реклама, заплати, наем, ток, данък, връщания = чиста печалба.'],
      ['🎛', 'KPI табло', 'Конверсия, средна поръчка, марж, оборот на склад, кеш резерв в дни. Гледай го като табло на кола.'],
      ['⭐', 'Рейтинг и връщания', 'Качеството и честното описание свалят връщанията; доброто ревю продава седмици.'],
      ['🌦', 'Сезонност', '28-дневен цикъл: пролет ×1.08, лято ×1.22, есен ×0.9, празници ×1.35. Зареждай преди пика.'],
      ['🏦', 'Банка и данък', 'Заем до 8000 лв (2%/ден); седмичен данък 5% от печалбата. Дръж резерв за 3–5 дни разходи.'],
      ['🧑‍🏫', 'Ментор', 'Бай Бизнес пише в Telegram веднъж дневно. Съветите му са кратки — пълният текст е в чата.'],
    ], tip: 'Бизнес съвет: печалба на хартия не плаща заплати. Паричният поток е кислород.' },
  { id: 'police', icon: '🚨', title: 'Полиция и риск', desc: 'Топлина, проверки, затвор, Лозата.',
    steps: [
      ['👮', 'Полезрение', 'Синият конус е погледът на полицая. В Центъра надзирават най-много, в Лозата — почти никой.'],
      ['🌡', 'Топлина', 'Носиш ли „специална стока“, шумиш с клаксон или продаваш пред очите им — топлината 🚨 расте и спада с времето.'],
      ['🪪', 'Проверка', 'При съмнение те спират: излъжи (рисково), изпразни стоката или плати глоба.'],
      ['🔒', 'Затвор', 'Хванат ли те: парична гаранция (поскъпва с всеки арест) или работа — сортирай играчки за 22 сек.'],
      ['📱', 'Клиенти само по Telegram', '„Специалните стоки“ се продават само чрез канал „Улицата“ — среща, количество, цена, място. Всичко е фикция.'],
    ], tip: 'Бизнес съвет: рискът е разход като всеки друг. Ако глобата яде печалбата, сделката не си струва.' },
  { id: 'saves', icon: '💾', title: 'Сейфове', desc: '3 профила, autosave, преименуване.',
    steps: [
      ['👤', '3 профила', 'В главното меню: всеки слот със свое име, пари и ден. Нова игра в пълен слот пита преди изтриване.'],
      ['💾', 'Autosave', 'Запазва се автоматично на всеки няколко секунди и при затваряне на таба. Не трябва да мислиш за него.'],
      ['🔁', 'Смяна', 'Пауза → Сейфове: превключване, преименуване, изтриване. Текущият прогрес се запазва първо.'],
      ['🎬', 'Увод и tutorial', 'Уводът се гледа пак от менюто; tutorial стъпките и главите — от „🎓 Tutorials“. Прогресът се пази в слота.'],
    ], tip: 'Съвет: дръж един слот за експерименти — там грешките са безплатни уроци.' },
  { id: 'hunting', icon: '🦌', title: 'Лов, магазин за оръжия и курс', desc: 'Въздушни пушки, ловен курс, ИЖ-27, карабини, first-person лов, улов по кг.',
    steps: [
      ['🔫', 'Магазинът', 'Югоизток до автосалона — табела 🔫 ОРЪЖИЯ и маркер на миникартата. Продавачът е бай Пушка.'],
      ['🎯', 'Въздушни пушки', '„Врабче“ 180 лв, „Сокол“ 450, „Орел“ 850 + чашки (50 бр. = 10 лв). Купуват се свободно, без курс. За птици: врабчета, гугутки, гълъби, гривяци, фазани.'],
      ['🎓', 'Ловен курс', '300 лв при бай Пушка: 3 урока + тест от 6 въпроса (минава се с 70%). Сертификатът отключва ловните пушки и карабините завинаги.'],
      ['🦌', 'Ловни оръжия', 'Гладкоцевни: ИЖ-27 (1200 лв), Хатсан (1500), Байкал (1900). Карабини: .22 LR (1600), .308 (2800), „Снайпер Бос“ (4500). Патроните се купуват отделно.'],
      ['👁', 'First-person лов', 'От бай Ловчо на горската поляна (табела 🦌 ЛОВ) или от магазина. Оглеждай се ←/→, A/D или плъзгане; мерникът е в центъра; стрелба с клик/докосване/бутон 🔫; R презарежда.'],
      ['⚖️', 'Улов по килограм', 'Всяко животно има тегло: кг × цена/кг = сума (лисица ~6 кг × 22 = ~132 лв). Уловът чака в раницата; продава се при бай Ловчо или бай Пушка.'],
      ['🚫', 'Грешно оръжие', 'Въздушна срещу елен не върши работа — трябва сила според вида. Голям дивеч (сърна, свиня, елен) иска ловна пушка или карабина.'],
    ], tip: 'Бизнес съвет: птиците с въздушна са евтин старт; големите пари са в едрия дивеч, но първо курсът и патроните са разход — смятай кг × цена, преди да стреляш.' },
];

const V52 = {
  _movePx: 0, _acted: false, _lastPos: null, _t: 0, _lastMap: null, _intro: null,
  data() {
    const d = Save.data;
    if (!d.v52 || typeof d.v52 !== 'object') d.v52 = { introSeen: false, tut: { step: 0, done: false, started: false, later: false, rewarded: {} }, seen: {}, chapters: {} };
    if (!d.v52.tut) d.v52.tut = { step: 0, done: false, started: false, later: false, rewarded: {} };
    if (!d.v52.tut.rewarded) d.v52.tut.rewarded = {};
    if (!d.v52.seen) d.v52.seen = {};
    if (!d.v52.chapters) d.v52.chapters = {};
    return d.v52;
  },
  // ---------- старт на игра ----------
  onStart(fresh, slotName) {
    Notify.clear();
    const v = this.data();
    this._movePx = 0; this._acted = false; this._lastPos = null; this._lastMap = Game.mapId;
    if (fresh) {
      v.tut = { step: 0, done: false, started: true, later: false, rewarded: (v.tut && v.tut.rewarded) || {} };
      Save.data.tutorial = { step: 0, done: false, started: true, rewarded: Save.data.tutorial.rewarded || {} };
      this.paintTut();
      this.showIntro({ fresh: true }); // след увода плавно влиза tutorial картата
    } else {
      v.introSeen = true; // при продължаване уводът НЕ се показва отново (бутонът 🎬 Увод е в главното меню)
      this.paintTut();
      const si = this.stageInfo();
      UI.toast('Добре дошъл обратно, ' + (slotName || 'бос') + '! Ден ' + Game.day + ' · ' + Save.data.money + ' лв.' + (this.tutActive() ? ' 🎓 Обучението продължава: етап ' + si.stage + '/' + si.stages + ' „' + si.name + '“ (стъпка ' + si.step + '/' + si.steps + '). Уводът е в менюто: 🎬 Увод.' : ''), 4200, null, { priority: 1, group: 'welcome' });
    }
    Save.save();
  },
  // ---------- увод ----------
  showIntro(opts) {
    opts = opts || {};
    this.ensureDom();
    const ov = document.getElementById('introOverlay');
    this._intro = { i: 0, fresh: !!opts.fresh, onDone: opts.onDone || null, typing: null, full: '' };
    ov.classList.remove('hidden');
    Notify.setHold(true); // текстовете чакат — уводът е соло
    if (Game.state === 'play') Game.state = 'ui';
    this.paintIntro();
    if (typeof SFX !== 'undefined') SFX.play('pop');
  },
  introOpen() { return !!this._intro; },
  paintIntro() {
    const st = this._intro; if (!st) return;
    const s = INTRO_SCENES[st.i];
    const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
    set('introArt', (typeof Sprites !== 'undefined' ? Sprites.img(s.spr, 'intro-spr') : '') + '<span class="intro-emoji">' + s.icon + '</span>');
    set('introTitle', esc(s.title));
    set('introDots', INTRO_SCENES.map((_, i) => '<i class="' + (i === st.i ? 'on' : i < st.i ? 'done' : '') + '"></i>').join(''));
    const next = document.getElementById('introNext');
    if (next) next.textContent = st.i >= INTRO_SCENES.length - 1 ? '🎮 Започни играта' : 'Напред →';
    const back = document.getElementById('introBack');
    if (back) back.classList.toggle('hidden', st.i === 0);
    // текстът се изписва плавно; докосване/Напред го довършва веднага
    const txt = document.getElementById('introText');
    st.full = s.text;
    clearInterval(st.typing);
    const reduced = Save.data.settings && Save.data.settings.reduceMotion;
    if (!txt || reduced) { if (txt) txt.textContent = s.text; st.typed = s.text.length; return; }
    st.typed = 0; txt.textContent = '';
    st.typing = setInterval(() => {
      st.typed = Math.min(s.text.length, st.typed + 3);
      txt.textContent = s.text.slice(0, st.typed);
      if (st.typed >= s.text.length) clearInterval(st.typing);
    }, 16);
  },
  introNext() {
    const st = this._intro; if (!st) return;
    if (st.typed < st.full.length) { // първо довърши изписването
      clearInterval(st.typing); st.typed = st.full.length;
      const txt = document.getElementById('introText'); if (txt) txt.textContent = st.full;
      return;
    }
    if (typeof SFX !== 'undefined') SFX.play('click');
    if (st.i >= INTRO_SCENES.length - 1) this.finishIntro(false);
    else { st.i++; this.paintIntro(); }
  },
  introBack() { const st = this._intro; if (st && st.i > 0) { st.i--; this.paintIntro(); } },
  introSkip() { this.finishIntro(true); },
  finishIntro(skipped) {
    const st = this._intro; if (!st) return;
    clearInterval(st.typing);
    this._intro = null;
    const ov = document.getElementById('introOverlay');
    if (ov) ov.classList.add('hidden');
    this.data().introSeen = true;
    Notify.setHold(false);
    const menuVisible = !document.getElementById('menu').classList.contains('hidden');
    if (!menuVisible && Game.state === 'ui' && !UI.open) Game.state = 'play';
    Save.save();
    if (st.fresh) { // плавен вход в tutorial-а
      this.data().tut.started = true; this.data().tut.later = false;
      this.paintTut();
      UI.toast('🎓 Първа стъпка е в малката карта вдясно — играй спокойно, тя не пречи.', 3600, null, { priority: 2, group: 'tutorial' });
    }
    if (st.onDone) st.onDone(skipped);
  },
  // ---------- интерактивен tutorial ----------
  tut() { return this.data().tut; },
  tutActive() { const t = this.tut(); return t.started && !t.done; },
  step() { return TUT_STEPS[Math.min(this.tut().step, TUT_STEPS.length - 1)]; },
  target() {
    if (!this.tutActive() || this.tut().later) return null;
    const s = this.step();
    if (!s || !s.target) return null;
    return typeof s.target === 'function' ? s.target() : s.target;
  },
  stageInfo() {
    const s = this.step();
    return { stage: (s ? s.stage : 0) + 1, stages: TUT_STAGES.length, name: s ? TUT_STAGES[s.stage] : '', step: Math.min(this.tut().step + 1, TUT_STEPS.length), steps: TUT_STEPS.length };
  },
  startTut(restart) {
    const t = this.tut();
    if (restart) { t.step = 0; t.done = false; }
    t.started = true; t.later = false;
    this._movePx = 0; this._acted = false;
    Save.data.tutorial.started = true;
    Save.save(); this.paintTut();
  },
  skipStep() {
    const t = this.tut(); if (!this.tutActive()) return;
    const s = this.step();
    t.rewarded[s.id] = true; // пропуснатата стъпка не дава награда по-късно
    t.step++; t.later = false;
    this._movePx = 0; this._acted = false;
    if (t.step >= TUT_STEPS.length) this.finishTut();
    Save.save(); this.paintTut();
  },
  later() { this.tut().later = true; Save.save(); this.paintTut(); },
  resume() { this.tut().later = false; Save.save(); this.paintTut(); },
  finishTut() {
    const t = this.tut();
    t.done = true; t.later = false;
    Save.data.tutorial.done = true;
    if (typeof TG !== 'undefined') TG.notify('Менторът бай Бизнес', 'Завърши цялото обучение (9 етапа, 31 стъпки): магазин, внос, ферма, гора, мотори, цех, Академия и лов. Сега скалирай с ROAS над 2 и резерв за лоши дни.', true);
  },
  tutCheck() {
    const t = this.tut();
    if (!this.tutActive() || this.introOpen()) return;
    let gained = 0, doneNow = 0;
    while (t.step < TUT_STEPS.length && TUT_STEPS[t.step].check()) {
      const s = TUT_STEPS[t.step];
      if (!t.rewarded[s.id]) { t.rewarded[s.id] = true; gained += s.reward; Ledger.earn(s.reward, 'misc'); }
      t.step++; doneNow++;
      this._movePx = 0; this._acted = false;
    }
    if (!doneNow) return;
    if (typeof SFX !== 'undefined') SFX.play('levelup');
    if (t.step >= TUT_STEPS.length) {
      this.finishTut();
      UI.toast('🎓 Обучението е завършено — всички 9 етапа!' + (gained ? ' +' + gained + ' лв.' : '') + ' Вече си бос — главите са в Пауза → Tutorials.', 4200, null, { priority: 2, group: 'tutorial' });
    } else {
      UI.toast('✅ Стъпка готова' + (gained ? ' (+' + gained + ' лв)' : '') + ' · следваща: ' + this.step().icon + ' ' + this.step().title, 3200, null, { priority: 2, group: 'tutorial' });
    }
    Save.save(); UI.hud(); this.paintTut();
  },
  paintTut() {
    this.ensureDom();
    const card = document.getElementById('tutCard');
    const chip = document.getElementById('tutChip');
    if (!card || !chip) return;
    const t = this.tut();
    const showCard = this.tutActive() && !t.later && !this.introOpen() && Game.state !== 'menu';
    card.classList.toggle('hidden', !showCard);
    chip.classList.toggle('hidden', !(this.tutActive() && t.later && !this.introOpen() && Game.state !== 'menu'));
    if (this.tutActive()) { const si = this.stageInfo(); chip.textContent = '🎓 Етап ' + si.stage + '/' + si.stages + ' · ' + si.step + '/' + si.steps; }
    if (!showCard) return;
    const s = this.step();
    const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
    const si = this.stageInfo();
    set('tutHead', '<span>' + s.icon + ' Обучение · Етап ' + si.stage + '/' + si.stages + ' ' + esc(si.name) + ' · стъпка ' + si.step + '/' + si.steps + '</span><b>+' + s.reward + ' лв</b>');
    set('tutTitle', esc(s.title));
    set('tutText', esc(s.text));
    const bar = document.getElementById('tutBarFill');
    if (bar && bar.style) bar.style.width = Math.round(t.step / TUT_STEPS.length * 100) + '%';
    this.paintTutArrow();
  },
  paintTutArrow() {
    const elx = document.getElementById('tutArrow');
    if (!elx) return;
    const tg = this.target();
    if (!tg || !Game.player || Game.mapId !== tg.map) {
      elx.textContent = tg ? '🧭 ' + tg.label + ' (друга карта)' : '';
      elx.classList.toggle('hidden', !tg);
      return;
    }
    const dx = tg.x * TILE + 16 - Game.player.x, dy = tg.y * TILE + 16 - Game.player.y;
    const tiles = Math.round(Math.hypot(dx, dy) / TILE);
    if (tiles <= 2) { elx.innerHTML = '📍 Тук е: ' + esc(tg.label); elx.classList.remove('hidden'); return; }
    const deg = Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 90;
    elx.innerHTML = '<span class="tut-arrow-ico" style="transform:rotate(' + deg + 'deg)">⬆</span> ' + esc(tg.label) + ' · ' + tiles + ' крачки';
    elx.classList.remove('hidden');
  },
  // ---------- контекстни подсказки: веднъж, кратко, през опашката ----------
  hint(id, text) {
    const v = this.data();
    if (v.seen[id]) return false;
    v.seen[id] = true; Save.save();
    UI.toast(text, 3800, null, { priority: 1, group: 'hint' });
    return true;
  },
  contextHints() {
    const mapHints = {
      factory: '🏭 Цехът: машини + суровини + опашка = собствена продукция. Глава „Цех“ е в Tutorials.',
      salon: '🚗 Автосалонът: кола/бус, двигател и боя. Шофира се със стрелки ↑↓←→.',
      forest: '🌲 Гората: бай Кольо е на поляната. Резачка + каруца → трупи по 18 лв.',
      bistro: '🍽 Бистрото: яж редовно — глад под 30 те забавя.',
      othertown: '🏙 Другият град: пазар, агро-щанд и вилата. Обратно — по пътя наляво.',
    };
    if (Game.mapId !== this._lastMap) {
      this._lastMap = Game.mapId;
      if (mapHints[Game.mapId]) this.hint('map_' + Game.mapId, mapHints[Game.mapId]);
    }
    if (Game.driving) this.hint('driving', '🚗 ↑ газ · ↓ спирачка · ←/→ волан · Space ръчна. Километражът е долу вдясно.');
    if (Save.data.owned.phone) this.hint('phone', '📱 Телефонът е горе вдясно: Telegram, Месинджър, ОЛХ и борса.');
    if (Save.data.owned.computer) this.hint('computer', '💻 Компютърът е вкъщи: сайт, реклами, внос и Академия.');
  },
  tick(dt) {
    if (Game.state === 'menu' || this.introOpen()) return;
    if (Game.player) {
      if (this._lastPos && Game.state === 'play' && !Game.driving) {
        const d = Math.hypot(Game.player.x - this._lastPos[0], Game.player.y - this._lastPos[1]);
        if (d < 80) this._movePx += d; // скокове между карти не се броят
      }
      this._lastPos = [Game.player.x, Game.player.y];
      if (Input.action && Game.target) this._acted = true;
    }
    this._t += dt;
    if (this._t >= 0.4) {
      this._t = 0;
      this.tutCheck();
      this.contextHints();
      // картата не закрива панели/менюта; при шофиране се свива до чип
      const card = document.getElementById('tutCard');
      if (card) {
        const hide = !!UI.open || Game.state !== 'play';
        card.classList.toggle('tut-mini', !!Game.driving);
        if (hide) card.classList.add('hidden');
        else if (this.tutActive() && !this.tut().later) { card.classList.remove('hidden'); this.paintTutArrow(); }
      }
    }
  },
  // ---------- DOM (създава се веднъж; в index.html са само контейнерите) ----------
  ensureDom() {
    const app = document.getElementById('app') || document.body;
    let badge = document.getElementById('notifyBadge');
    if (!badge) { badge = el('button', 'hidden', '🔔 0'); badge.id = 'notifyBadge'; app.appendChild(badge); }
    if (badge && !badge._v52) { badge._v52 = true; badge.onclick = () => { if (Notify.current) Notify.dismiss(); else { Notify.suppressed = 0; Notify.paintBadge(); } }; }
    let ov = document.getElementById('introOverlay');
    if (!ov || !ov.children || ov.children.length === 0) {
      if (!ov) { ov = el('div', 'hidden'); ov.id = 'introOverlay'; app.appendChild(ov); }
      ov.innerHTML = '';
      const card = el('div', 'intro-card');
      const art = el('div', 'intro-art'); art.id = 'introArt';
      const title = el('h2', 'intro-title'); title.id = 'introTitle';
      const text = el('p', 'intro-text'); text.id = 'introText';
      text.onclick = () => V52.introNext();
      const dots = el('div', 'intro-dots'); dots.id = 'introDots';
      const row = el('div', 'intro-btns');
      const skip = el('button', 'btn small ghost', 'Пропусни ⏭'); skip.id = 'introSkip'; skip.onclick = () => V52.introSkip();
      const back = el('button', 'btn small hidden', '← Назад'); back.id = 'introBack'; back.onclick = () => V52.introBack();
      const next = el('button', 'btn primary', 'Напред →'); next.id = 'introNext'; next.onclick = () => V52.introNext();
      row.appendChild(skip); row.appendChild(back); row.appendChild(next);
      const logo = el('div', 'intro-logo', '🎬 ИГРАЧКОВИЯТ БОС 4 · увод');
      card.appendChild(logo); card.appendChild(art); card.appendChild(title);
      card.appendChild(text); card.appendChild(dots); card.appendChild(row);
      ov.appendChild(card);
    }
    let card = document.getElementById('tutCard');
    if (!card || !card.children || card.children.length === 0) {
      if (!card) { card = el('div', 'hidden'); card.id = 'tutCard'; app.appendChild(card); }
      card.innerHTML = '';
      const head = el('div', 'tut-head'); head.id = 'tutHead';
      const title = el('b', 'tut-title'); title.id = 'tutTitle';
      const text = el('p', 'tut-text'); text.id = 'tutText';
      const arrow = el('div', 'tut-arrow hidden'); arrow.id = 'tutArrow';
      const bar = el('div', 'tut-bar'); const fill = el('i', ''); fill.id = 'tutBarFill'; bar.appendChild(fill);
      const row = el('div', 'tut-btns');
      const help = el('button', 'tut-btn', '❓ Как?'); help.id = 'tutHelp'; help.onclick = () => UI.tutorials(V52.step() ? V52.step().chapter : undefined);
      const skip = el('button', 'tut-btn', 'Пропусни стъпка'); skip.onclick = () => V52.skipStep();
      const later = el('button', 'tut-btn', 'По-късно'); later.onclick = () => V52.later();
      row.appendChild(help); row.appendChild(skip); row.appendChild(later);
      card.appendChild(head); card.appendChild(title); card.appendChild(text);
      card.appendChild(arrow); card.appendChild(bar); card.appendChild(row);
    }
    let chip = document.getElementById('tutChip');
    if (!chip) { chip = el('button', 'hidden', '🎓'); chip.id = 'tutChip'; app.appendChild(chip); }
    if (chip && !chip._v52) {
      chip._v52 = true;
      chip.onclick = () => V52.resume();
      chip.title = 'Продължи tutorial-а';
    }
  },
};

// клавиши за увода (стрелка/Enter напред, Esc пропускане)
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('keydown', e => {
    if (!V52.introOpen()) return;
    if (e.code === 'ArrowRight' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); V52.introNext(); }
    else if (e.code === 'ArrowLeft') V52.introBack();
    else if (e.code === 'Escape') V52.introSkip();
  });
}

// ---------- меню „🎓 Tutorials / Как се играе“ ----------
UI.tutorials = function (chapterId) {
  const fromMenu = !document.getElementById('menu').classList.contains('hidden');
  const back = () => { UI.closeAll(); if (fromMenu) Game.state = 'menu'; };
  const chapter = TUT_CHAPTERS.find(c => c.id === chapterId);
  if (chapter) {
    V52.data().chapters[chapter.id] = true; Save.save();
    UI.openPanel('tutorials', chapter.icon + ' ' + chapter.title, body => {
      body.appendChild(el('p', 'muted', esc(chapter.desc) + ' Клавиши за компютър и тъч за телефон са в стъпките.'));
      chapter.steps.forEach(([ico, h, t], i) => {
        body.appendChild(el('div', 'tut-step',
          '<span class="tut-step-ico">' + ico + '</span><div><b>' + (i + 1) + '. ' + esc(h) + '</b><small>' + esc(t) + '</small></div>'));
      });
      body.appendChild(el('div', 'auto-banner ok', '💡 ' + esc(chapter.tip)));
      const row = el('div', 'btn-row');
      row.appendChild(UI.btn('← Всички глави', 'small', () => UI.tutorials()));
      row.appendChild(UI.btn(fromMenu ? 'Затвори' : '▶ Към играта', 'primary small', back));
      body.appendChild(row);
    }, { cls: 'wide' });
    return;
  }
  UI.openPanel('tutorials', '🎓 Tutorials — как се играе', body => {
    const t = V52.tut();
    body.appendChild(el('p', 'muted', 'Пълно обучение в 9 етапа и 31 стъпки: основи → магазин/реклама → внос → ферма → гора → мотор → цех → Академия/бизнес → лов. Малката карта води с маркер и награди, без да пречи; „❓ Как?“ отваря главата на текущата стъпка.'));
    const si = V52.stageInfo();
    body.appendChild(el('div', 'tut-progress', '<b>' + (t.done ? '🎓 Обучението е завършено ✓ (9/9 етапа)' : '🎓 Етап ' + si.stage + '/' + si.stages + ' „' + esc(si.name) + '“ · стъпка ' + si.step + '/' + si.steps) + '</b><div class="tut-bar"><i style="width:' + Math.round((t.done ? 1 : t.step / TUT_STEPS.length) * 100) + '%"></i></div><small>' + TUT_STAGES.map((n, i) => (t.done || i < si.stage - 1 ? '✓ ' : i === si.stage - 1 ? '▶ ' : '') + (i + 1) + '. ' + n).join(' · ') + '</small>'));
    const row = el('div', 'btn-row');
    if (V52.tutActive() && t.later) row.appendChild(UI.btn('▶ Продължи обучението (етап ' + si.stage + '/' + si.stages + ')', 'primary small', () => { V52.resume(); back(); }));
    else if (V52.tutActive()) row.appendChild(UI.btn('⏸ Пауза на обучението', 'small', () => { V52.later(); UI.tutorials(); }));
    if (!V52.tutActive()) row.appendChild(UI.btn(t.done ? '🎓 Започни обучението отначало' : '🎓 Започни обучението', 'primary small', () => { V52.startTut(true); back(); UI.toast('🎓 Обучение: ' + V52.step().icon + ' ' + V52.step().title + ' — картата е вдясно.', 3200, null, { priority: 2, group: 'tutorial' }); }));
    row.appendChild(UI.btn('🎬 Увод', 'small', () => { UI.closeAll(); V52.showIntro({}); }));
    body.appendChild(row);
    const search = el('input', 'inp tut-search');
    search.setAttribute('type', 'search');
    search.setAttribute('placeholder', '🔎 Търси тема… (напр. каруца, реклами, митница)');
    body.appendChild(search);
    const list = el('div', 'tut-chapters'); body.appendChild(list);
    const paint = q => {
      list.innerHTML = '';
      const needle = String(q || '').trim().toLowerCase();
      let shown = 0;
      TUT_CHAPTERS.forEach(c => {
        const hay = (c.title + ' ' + c.desc + ' ' + c.steps.map(s => s[1] + ' ' + s[2]).join(' ')).toLowerCase();
        if (needle && !hay.includes(needle)) return;
        shown++;
        const seen = V52.data().chapters[c.id];
        const b = el('button', 'tut-chapter',
          '<span class="tut-chapter-ico">' + c.icon + '</span><span class="tut-chapter-txt"><b>' + esc(c.title) + (seen ? ' ✓' : '') + '</b><small>' + esc(c.desc) + '</small></span><span class="tut-chapter-go">›</span>');
        b.onclick = () => { if (typeof SFX !== 'undefined') SFX.play('click'); UI.tutorials(c.id); };
        list.appendChild(b);
      });
      if (!shown) list.appendChild(el('div', 'empty-state', '<span>🔎</span><b>Няма такава тема</b><small>Опитай „кола“, „цех“, „ферма“ или „сейф“.</small>'));
    };
    search.oninput = () => paint(search.value);
    paint('');
    body.appendChild(UI.btn(fromMenu ? '← Назад към менюто' : '▶ Към играта', 'primary', back));
  }, { cls: 'wide' });
};
UI.intro = function () { V52.showIntro({}); };

// старият 5-стъпков tutorial е надграден: същите награди, нова карта.
// HUD целта вече показва само дневните цели (tutorial-ът си има карта).
if (typeof V5 !== 'undefined') {
  V5.tutorialCheck = function () { V52.tutCheck(); };
  const _goalText = V5.goalText.bind(V5);
  V5.goalText = function () {
    const list = this.ensureGoals();
    const open = list.find(g => !g.claimed);
    if (!open) return '🎯 Дневните цели са готови ✓';
    return '🎯 ' + open.label + ' (' + this.goalProgress(open) + '/' + open.need + ')';
  };
  const _tick = V5.tick.bind(V5);
  V5.tick = function (dt) { _tick(dt); V52.tick(dt); };
  void _goalText;
}
// контекстна подсказка при първо отваряне на Академията
if (typeof UI.academy === 'function') {
  const _academy = UI.academy.bind(UI);
  UI.academy = function () {
    V52.hint('academy', '🎓 Академията: 4 направления × 3 нива. Уроците дават реални бонуси — глава „Академия“ е в Tutorials.');
    return _academy.apply(null, arguments);
  };
}
V52.ensureDom();
