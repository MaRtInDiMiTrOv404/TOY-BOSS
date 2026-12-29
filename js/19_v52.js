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
  queue: [], current: null, timer: null, seq: 0, suppressed: 0, hold: false,
  MAXQ: 6,
  mode() {
    const s = (typeof Save !== 'undefined' && Save.data && Save.data.settings) || {};
    return ['all', 'less', 'off'].includes(s.notify) ? s.notify : 'all';
  },
  plain(msg) { return String(msg || '').replace(/<[^>]*>/g, ''); },
  // дългите текстове се съкращават за соло съобщението; пълният текст
  // остава в Telegram историята / панела, откъдето е дошъл
  shorten(msg) {
    const text = this.plain(msg).trim();
    if (text.length <= 150) return msg;
    const cut = text.slice(0, 150);
    const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    return esc((dot > 70 ? cut.slice(0, dot + 1) : cut.slice(0, 147).trim()) + ' …');
  },
  classify(msg, opts) {
    const t = this.plain(msg);
    let p = opts.priority;
    if (p === undefined) {
      if (/🚨|⚠|Нямаш|грешк|изтече|гладен|нисък баланс|СВИДЕТЕЛ|затвор|пропадна|ЛИХВАР/i.test(t)) p = 3;
      else if (/постижени|tutorial|цел изпълнена|сертификат|поръчк|клиент|митниц|предизвикателство|събитие|мисия/i.test(t)) p = 2;
      else if (/^купено|^изработено|^продадено|музиката е|би{2,}п/i.test(t)) p = 0;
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
      this.suppressed++; this.paintBadge(); return 'dropped';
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
      msg: this.shorten(msg), ms: clamp(Math.round(ms || 2600), 1600, 4500),
      priority: c.priority, group: c.group, kind: c.kind, count: 1,
      countLabel: opts.countLabel || null, seq: ++this.seq,
    };
    if (mode === 'less') item.ms = Math.round(item.ms * 0.75);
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
    this.queue = []; this.current = null; this.suppressed = 0;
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

const TUT_CHAPTERS = [
  { id: 'basics', icon: '🚶', title: 'Основи и управление', desc: 'Движение, E, раница, първи пари, квартали.',
    steps: [
      ['🕹', 'Движение', 'WASD / стрелки на компютър, джойстик вляво на телефон. Градът има 8 квартала — името е горе в HUD-а.'],
      ['👆', 'Действие E', 'E (или бутонът E на телефон) до човек, врата, играчка или машина. Подсказката долу казва какво ще стане.'],
      ['🎒', 'Раница', 'I / Tab или 🎒: инвентар, крафт, карти, машини, мисии и таб „🏆 Бос“. Храна се яде и оттук.'],
      ['💰', 'Първи пари', 'Играчки от градината (внимавай с учителките!) се продават на деца в парка. После купувай стока и препродавай с марж.'],
      ['🎯', 'Цели и мисии', 'Дневните бизнес цели са в HUD-а (клик → Бизнес център), а 3-те дневни мисии — в раницата.'],
      ['🔔', 'Известия соло', 'Текстовете излизат един по един горе и не спират играта. ✕ или клавиш X затваря; баджът 🔔 показва чакащи. Настройка: Настройки → Известия.'],
    ], tip: 'Бизнес съвет: първо продай нещо малко, после реинвестирай. Кешът в джоба е по-важен от стоката на рафта.' },
  { id: 'driving', icon: '🚗', title: 'Шофиране със стрелки и километраж', desc: 'Кола, бус и каруца — еднакво управление.',
    steps: [
      ['⬆️', 'Газ и спирачка', '↑ = газ, ↓ = спирачка, а след спиране — задна. WASD работи като алтернатива (W/S).'],
      ['⬅️➡️', 'Волан', '←/→ завиват наляво/надясно; завоят зависи от скоростта — бавно в завой, бързо на права.'],
      ['🅿', 'Ръчна спирачка', 'Space спира силно (при коня — „Тпру!“). H е клаксон — внимавай край полиция!'],
      ['📱', 'На телефон', 'Големи педали ГАЗ/СПИРАЧКА, волан ◀ ▶, бутон 🅿 и 📯. Джойстикът също кара.'],
      ['🧭', 'Километраж', 'Аналогов циферблат долу вдясно: км/ч, предавка D/N/R, ГАЗ/СПИР/🅿. Каруцата има малък скоростомер с конче.'],
      ['🚦', 'Трафик', 'Светофарът на кръстовището работи, колите дават мигач и спират зад теб. Спри напълно и натисни E, за да слезеш.'],
    ], tip: 'Труд съвет: бусът е за стока (99 бр.), колата — за бързина, каруцата — за дърва. Не карай животни в буса!' },
  { id: 'horse', icon: '🐴', title: 'Кон, каруца и дърва', desc: 'Гората, резачката и договорите на бай Кольо.',
    steps: [
      ['🌲', 'Гората', 'На юг по булеварда (знаците ↓). На поляната са дърварят бай Кольо и оборът.'],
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
  { id: 'farm', icon: '🐐', title: 'Ферма и животни', desc: 'Кошара, сено, мандра, бай Мишо.',
    steps: [
      ['🏡', 'Кошара', 'От Агро-щанда в другия град. Животните от пазара пристигат с трактор директно в кошарата.'],
      ['🌾', 'Хранене', 'Сено в коритото; гладните животни бягат. Гал ги с E за щастие и стотинки.'],
      ['🥛', 'Продукция', 'Мляко, яйца, вълна, трюфели. Иван ги събира сам на рафта/в склада и храни животните.'],
      ['🧀', 'Мандра', '„Зорница“ преработва суровините в по-скъпи продукти — добавена стойност в действие.'],
      ['👨‍🌾', 'Бай Мишо', 'При оградата продава животни на ×1.6 — скъпо, но без път до другия град. Времето също е пари.'],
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
      v.introSeen = true; // при продължаване уводът НЕ се показва отново
      if (v.tut.started && !v.tut.done) this.paintTut(); else this.paintTut();
      UI.toast('Добре дошъл обратно, ' + (slotName || 'бос') + '! Ден ' + Game.day + ' · ' + Save.data.money + ' лв.', 3200, null, { priority: 1, group: 'welcome' });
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
    return s && s.target ? s.target : null;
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
    if (typeof TG !== 'undefined') TG.notify('Менторът бай Бизнес', 'Завърши основите. Сега скалирай: Академия, цех, реклами с ROAS над 2 и резерв за лоши дни.', true);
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
      UI.toast('🎓 Tutorial завършен!' + (gained ? ' +' + gained + ' лв.' : '') + ' Вече си бос — главите са в Пауза → Tutorials.', 4200, null, { priority: 2, group: 'tutorial' });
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
    if (this.tutActive()) chip.textContent = '🎓 ' + (t.step + 1) + '/' + TUT_STEPS.length;
    if (!showCard) return;
    const s = this.step();
    const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
    set('tutHead', '<span>' + s.icon + ' Tutorial · стъпка ' + (t.step + 1) + '/' + TUT_STEPS.length + '</span><b>+' + s.reward + ' лв</b>');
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
      const help = el('button', 'tut-btn', '🎓 Глави'); help.onclick = () => UI.tutorials();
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
    body.appendChild(el('p', 'muted', 'Глави по теми — отваряй по всяко време. Интерактивният tutorial води през първите действия в самата игра, стъпка по стъпка, без да пречи.'));
    const row = el('div', 'btn-row');
    if (V52.tutActive()) row.appendChild(UI.btn('▶ Продължи tutorial (стъпка ' + (t.step + 1) + '/' + TUT_STEPS.length + ')', 'primary small', () => { V52.resume(); back(); }));
    else row.appendChild(UI.btn(t.done ? '🎓 Започни tutorial отначало' : '🎓 Започни интерактивния tutorial', 'primary small', () => { V52.startTut(true); back(); UI.toast('🎓 Tutorial: ' + V52.step().icon + ' ' + V52.step().title + ' — картата е вдясно.', 3200, null, { priority: 2, group: 'tutorial' }); }));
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
