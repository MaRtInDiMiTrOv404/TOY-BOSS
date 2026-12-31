'use strict';
/* =====================================================================
   24_inventory.js — v6.0 „СТРУКТУРИРАН ИНВЕНТАР“
   Нов екран на раницата: навигация отстрани, обобщение (капацитет,
   бройки, стойност), преглед на контейнерите (рафт, склад, бус, митница),
   категории с брой, търсене и подредба, мрежа от предмети и панел с
   детайли за всеки предмет (описание, приложение, действия).
   Данните са същите (Save.data.inv) — променят се само презентацията.
   ===================================================================== */
const INV_CATS = [
  ['all', '📦', 'Всички'], ['toy', '🧸', 'Играчки'], ['craft', '🔨', 'Изработени'], ['res', '🪵', 'Ресурси'], ['forest', '🌲', 'Гора'],
  ['farm', '🥛', 'Ферма'], ['food', '🍽', 'Храна'], ['raw', '🏭', 'Суровини'], ['special', '⭐', 'Специални'], ['machine', '🚜', 'Машини'], ['shady', '🌫️', 'Рискова стока'],
];
const INV_CAT_COLOR = { toy: '#ff8a8a', craft: '#5cf2a8', res: '#4ecdc4', forest: '#b98a44', farm: '#ffd166', food: '#ffb36b', raw: '#a855f7', special: '#d9b96a', machine: '#c084fc', shady: '#b8aed4' };
// описание (d) и приложение (u) за всеки предмет
const ITEM_INFO = {
  stone: { d: 'Обикновен камък. Тежък, твърд, безразличен към всичко.', u: 'Суровина за крафт (каменен любимец).' },
  stick: { d: 'Пръчка от двора. Меч, магьосническа пръчка или просто пръчка.', u: 'Суровина за крафт.' },
  marker: { d: 'Бял маркер. Мирише на училище.', u: 'Суровина за крафт.' },
  cap: { d: 'Шишен капак. Возможностите са безкрайни.', u: 'Суровина за крафт (количка от капаци, прашка).' },
  rope: { d: 'Въже. Държи нещата заедно.', u: 'Суровина за крафт.' },
  cardboard: { d: 'Картонена кутия. Още не е робот, но има потенциал.', u: 'Суровина за крафт (картонен робот).' },
  clay: { d: 'Глина от пясъчника. Мокра, лепкава, прекрасна.', u: 'Суровина за крафт (глинено грънче).' },
  glue: { d: 'Лепило. Не е за ядене, макар че мирише примамливо.', u: 'Суровина за крафт.' },
  paper: { d: 'Хартия. Празна. Очаква идеи.', u: 'Суровина за крафт (хвърчило).' },
  wood: { d: 'Трупа за огрев. Мирише на гора и на пари.', u: 'Продава се при бай Кольо в гората (9 € на трупа).' },
  ball: { d: 'Червена топка. Класика.', u: 'Продажба на деца в парка или през сайта.' },
  car: { d: 'Синьо количче. Двигателната линия е въображаема.', u: 'Продажба на деца в парка или през сайта.' },
  dino: { d: 'Зелен динозавър. Ррърм! (Тихо, учителката гледа.)', u: 'Продажба на деца в парка или през сайта.' },
  plush: { d: 'Плюшено мече с поглед „не ме изоставяй“.', u: 'Продажба на деца в парка или през сайта.' },
  blocks: { d: 'Кубчета с букви. А, Б, В и още.', u: 'Продажба на деца в парка или през сайта.' },
  duck: { d: 'Жълто патенце. Плува, ако го пуснеш във фонтана.', u: 'Продажба на деца в парка или през сайта.' },
  hoop: { d: 'Розов обръч. Върти се, ако умееш.', u: 'Продажба на деца в парка или през сайта.' },
  bucket: { d: 'Кофичка и лопатка. За сериозни пясъчни проекти.', u: 'Продажба на деца в парка или през сайта.' },
  robot: { d: 'Робот-играчка със светещи очи.', u: 'Продажба на деца в парка или през сайта.' },
  puzzle: { d: 'Пъзел. Липсва едно парче. Винаги липсва.', u: 'Продажба на деца в парка или през сайта.' },
  cn_plush: { d: 'Плюшено мече от Китай. По-евтино, по-плешиво.', u: 'Продажба на деца в парка или през сайта.' },
  cn_ball: { d: 'Топка от Китай. Надува се с надежда.', u: 'Продажба на деца в парка или през сайта.' },
  cn_car: { d: 'Количка от Китай. Колелата са предложение.', u: 'Продажба на деца в парка или през сайта.' },
  cn_robot: { d: 'Робот от Китай. Говори език, който никой не разбира.', u: 'Продажба на деца в парка или през сайта.' },
  cn_marker: { d: 'Бял маркер от Китай. Пише бяло.', u: 'Суровина за крафт.' },
  cn_cap: { d: 'Шишен капак от Китай. Внос.', u: 'Суровина за крафт.' },
  petrock: { d: 'Каменен домашен любимец. Не яде, не бяга, не се оплаква.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  capcar: { d: 'Количка от капаци. Екологично и inventorно.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  sticksword: { d: 'Пръчка-меч. Острието е по договорка.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  boxrobot: { d: 'Картонен робот. Страхува се от дъжд.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  claypot: { d: 'Глинено грънче. Още не се е счупило.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  slingshot: { d: 'Прашка. Учителките я мразят.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  kite: { d: 'Хвърчило. Изисква вятър и търпение.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  duckfamily: { d: 'Патено семейство. Три патици, една кутия.', u: 'Изработена играчка — продава се на деца или през сайта.' },
  egg: { d: 'Яйце (все още топло).', u: 'Яде се от раницата или се продава на пазара / през сайта.' },
  milk: { d: 'Козе мляко. Прясно, с характер.', u: 'Яде се от раницата или се продава на пазара / през сайта.' },
  wool: { d: 'Козя вълна. Топла и леко мирища на коза.', u: 'Продажба на пазара / през сайта; суровина за мандрата (пуловер).' },
  truffle: { d: 'Трюфел. Прасетата го намират, вие го продавате.', u: 'Продажба на пазара / през сайта; суровина за мандрата (масло).' },
  alpacawool: { d: 'Алпакова вълна. Мека, скъпа, с висок статус.', u: 'Продажба на пазара / през сайта; суровина за мандрата (шал).' },
  cowmilk: { d: 'Краве мляко. От крава с тежки размисли.', u: 'Яде се от раницата или се продава на пазара / през сайта.' },
  cheese: { d: 'Сирене „Зорница“ от мандрата.', u: 'Яде се от раницата или се продава.' },
  cheese2: { d: 'Кашкавал „Тошо“ — зрее, докато вие търгувате.', u: 'Продажба на пазара / през сайта.' },
  scarf: { d: 'Алпаков шал. Топъл като погледа на баба.', u: 'Продажба на пазара / през сайта.' },
  sweater: { d: 'Плетен пуловер от козя вълна. С обич.', u: 'Продажба на пазара / през сайта.' },
  truffleoil: { d: 'Трюфелово масло. Капка струва колкото баница.', u: 'Продажба на пазара / през сайта.' },
  eggbox: { d: 'Яйца в кутия (6 бр.). По-удобно за пренасяне.', u: 'Яде се от раницата или се продава.' },
  chickenbox: { d: 'Кокошка в кашон. Кудкудяка приглушено.', u: 'Без кошара животното чака в кашона.' },
  goldbar: { d: 'Златна барета. Тежка и красива.', u: 'Продава се на ОЛХ на колекционери.' },
  press: { d: 'Преса за играчки. +30% цена на изработените.', u: 'Собственост — работи сама от работната маса.' },
  toolcart: { d: 'Тележка с инструменти. +4 места в раницата.', u: 'Собственост — увеличава капацитета.' },
  raw_plastic: { d: 'Пластмаса в гранули. Едра, блестяща, готова за преса.', u: 'Суровина за цеха за играчки.' },
  raw_fabric: { d: 'Плат и плюш за меките играчки.', u: 'Суровина за цеха за играчки.' },
  raw_electronics: { d: 'Платки и моторчета. Роботите ги обожават.', u: 'Суровина за цеха за играчки.' },
  raw_packaging: { d: 'Кутии и пликове за опаковане.', u: 'Суровина за цеха за играчки.' },
  raw_paint: { d: 'Бои и етикети. Цветове с надпис „Тошо“.', u: 'Суровина за цеха за играчки.' },
  made_ball: { d: 'Топка „Тошо Про“ от собствения цех. С етикет и гордост.', u: 'Продажба през сайта или на деца.' },
  made_plush: { d: 'Плюшено мече „Тошо“ — с ушите, които се очакват.', u: 'Продажба през сайта или на деца.' },
  made_robot: { d: 'Робот „ТошоБот“ — свети, мърда, продава се.', u: 'Продажба през сайта или на деца.' },
  made_blocks: { d: 'Кубчета „Тошо“. Езикът е български, блоковете — също.', u: 'Продажба през сайта или на деца.' },
  made_duck: { d: 'Патенце „Тошо“. Плува по-добре от китайското.', u: 'Продажба през сайта или на деца.' },
  made_puzzle: { d: 'Пъзел „Градът“ — 1000 парчета, едно липсва (шега).', u: 'Продажба през сайта или на деца.' },
  banitsa: { d: 'Баница от бистрото. Топла, хрупкава, най-добрата.', u: 'Яж от раницата (+глад, +енергия).' },
  sandwich: { d: 'Сандвич. Може и на крачка.', u: 'Яж от раницата.' },
  salad: { d: 'Салата. Зеленчукова, с освежаващ ефект.', u: 'Яж от раницата.' },
  pizza: { d: 'Пица (цяла). Споделя се. Или не.', u: 'Яж от раницата.' },
  soup: { d: 'Супа (топла). Както всяка супа.', u: 'Яж от раницата.' },
  juice: { d: 'Сок. Плодове, захар и настроение.', u: 'Яж от раницата.' },
  coffee: { d: 'Кафе. За енергия и за важни решения.', u: 'Яж от раницата (+30 енергия).' },
  cake: { d: 'Торта (парче). Празник без повод.', u: 'Яж от раницата.' },
  omelette: { d: 'Омлет от домашната кухня — от яйца от фермата.', u: 'Яж от раницата.' },
  warm_milk: { d: 'Топло мляко с мед. Приспива деца и бизнесмени.', u: 'Яж от раницата.' },
  leaf_bag: { d: '„Билкова смес“ (уж за чай). Полицията не вярва на етикета.', u: 'Рискова стока — продажба САМО по Telegram (канал „Улицата“).' },
  cyber_candy: { d: 'Кибер бонбони „Турбо“. Официално за деца.', u: 'Рискова стока — продажба САМО по Telegram (канал „Улицата“).' },
  mystery_powder: { d: 'Бяла пудра за поници. Странна индустрия.', u: 'Рискова стока — продажба САМО по Telegram (канал „Улицата“).' },
  goat_tonic: { d: 'Козии капки „МегаМу“. Козите ги обожават.', u: 'Рискова стока — продажба САМО по Telegram (канал „Улицата“).' },
};

UI.invCatOf = function (id) { return id === 'wood' ? 'forest' : (ITEMS[id] ? ITEMS[id].k : 'res'); };
UI.invCatMeta = function (k) { for (const c of INV_CATS) if (c[0] === k) return c; return [k, '📦', GROUPS[k] || k]; };
UI.invList = function () { const d = Save.data, out = []; for (const id in d.inv) { const it = ITEMS[id]; if (it && d.inv[id] > 0) out.push({ id, n: d.inv[id], it }); } return out; };
UI.invUnit = function (e) { return Math.round((e.it.v || 0) * Economy.saleMult()); };
UI.invFilter = function (st) {
  let L = this.invList();
  if (st.cat !== 'all') L = L.filter(e => this.invCatOf(e.id) === st.cat);
  if (st.q) { const q = st.q.toLowerCase(); L = L.filter(e => e.it.n.toLowerCase().includes(q) || (ITEM_INFO[e.id] && ITEM_INFO[e.id].d.toLowerCase().includes(q))); }
  const order = INV_CATS.map(c => c[0]), val = e => (e.it.v || 0) * e.n;
  L.sort((a, b) => st.sort === 'name' ? a.it.n.localeCompare(b.it.n, 'bg') : st.sort === 'qty' ? b.n - a.n : st.sort === 'val' ? val(b) - val(a) : (order.indexOf(this.invCatOf(a.id)) - order.indexOf(this.invCatOf(b.id))) || a.it.n.localeCompare(b.it.n, 'bg'));
  return L;
};
UI.invRecipes = function (id) { const out = []; for (const k in ITEMS) { const r = ITEMS[k].recipe; if (r && r[id]) out.push({ id: k, need: r[id] }); } return out; };

UI.openBag = function (tab) {
  const st = this._inv || (this._inv = { cat: 'all', q: '', sort: 'cat', sel: null });
  this.openPanel('bag', '🎒 Раницата', body => {
    const wrap = el('div', 'bag-layout'), nav = el('div', 'bag-nav'), content = el('div', 'bag-content');
    body.appendChild(wrap); wrap.appendChild(nav); wrap.appendChild(content);
    const kinds = this.invList().length;
    const badges = { inv: kinds ? String(kinds) : '', cards: Save.data.cards.length ? String(Save.data.cards.length) : '', missions: (Save.data.quests.list || []).filter(q => q.have >= q.need && !q.claimed).length ? '!' : '' };
    const T = [['inv', '🎒', 'Инвентар'], ['craft', '🔨', 'Крафт'], ['cards', '🃏', 'Карти'], ['machines', '🚜', 'Машини'], ['missions', '🎯', 'Мисии'], ['boss', '🏆', 'Бос'], ['news', '📰', 'Новини']];
    const show = which => {
      nav.innerHTML = ''; content.innerHTML = '';
      T.forEach(([id, ico, label]) => { const b = el('button', 'bag-tab' + (id === which ? ' on' : ''), '<span class="bag-ico">' + ico + '</span><span class="bag-lbl">' + label + '</span>' + (badges[id] ? '<i class="bag-badge">' + badges[id] + '</i>' : '')); b.onclick = () => { SFX.play('click'); this._bagTab = id; show(id); }; nav.appendChild(b); });
      this['tab' + which[0].toUpperCase() + which.slice(1)](content);
    };
    show(tab || this._bagTab || 'inv');
  }, { cls: 'wide bag' });
};
UI.tabInv = function (c) {
  const st = this._inv || (this._inv = { cat: 'all', q: '', sort: 'cat', sel: null });
  const toys = Economy.carriedToys(), cap = Economy.capacity();
  const L = this.invList(), total = L.reduce((a, e) => a + e.n, 0), value = L.reduce((a, e) => a + this.invUnit(e) * e.n, 0);
  // обобщение
  const sum = el('div', 'inv-summary');
  sum.innerHTML =
    '<div class="inv-stat"><span class="inv-k">🎒 Играчки (капацитет)</span><b>' + toys + ' / ' + cap + '</b>' + this.bar(cap ? toys / cap * 100 : 0, toys >= cap ? '#ff6b6b' : '#d9b96a') + '</div>' +
    '<div class="inv-stat"><span class="inv-k">📦 Предмети</span><b>' + total + '</b><small>' + L.length + ' вида</small></div>' +
    '<div class="inv-stat"><span class="inv-k">💰 Стойност</span><b>~' + this.fmt(value) + ' €</b><small>на всичко в раницата</small></div>';
  c.appendChild(sum);
  this.invContainers(c);
  // категории
  const counts = {}; L.forEach(e => { const k = this.invCatOf(e.id); counts[k] = (counts[k] || 0) + e.n; });
  const cats = el('div', 'inv-cats'); c.appendChild(cats);
  const drawCats = () => {
    cats.innerHTML = '';
    INV_CATS.forEach(([k, ico, lbl]) => {
      if (k !== 'all' && !counts[k]) return;
      const b = el('button', 'inv-cat' + (st.cat === k ? ' on' : '') + ' cat-' + k, '<span class="inv-cat-ico">' + ico + '</span><span>' + lbl + '</span>' + (counts[k] ? '<i>' + counts[k] + '</i>' : ''));
      b.onclick = () => { SFX.play('click'); st.cat = k; drawCats(); drawGrid(); };
      cats.appendChild(b);
    });
  };
  // търсене + подредба
  const tools = el('div', 'inv-tools'); c.appendChild(tools);
  const q = el('input', 'inp inv-search'); q.placeholder = '🔍 Търси предмет…'; q.value = st.q; q.setAttribute('type', 'search'); q.oninput = () => { st.q = q.value; drawGrid(); };
  const sort = el('select', 'inp inv-sort'); [['cat', 'Подредба: категория'], ['name', 'Подредба: име'], ['qty', 'Подредба: количество'], ['val', 'Подредба: стойност']].forEach(([v, l]) => { const o = el('option', '', l); o.value = v; sort.appendChild(o); }); sort.value = st.sort; sort.onchange = () => { st.sort = sort.value; drawGrid(); };
  tools.appendChild(q); tools.appendChild(sort);
  const cols = el('div', 'inv-cols'), gridWrap = el('div', 'inv-grid-wrap'), detail = el('aside', 'inv-detail'); cols.appendChild(gridWrap); cols.appendChild(detail); c.appendChild(cols);
  const drawGrid = () => {
    gridWrap.innerHTML = '';
    const list = this.invFilter(st);
    if (!this.invList().length) { gridWrap.appendChild(el('div', 'empty-state', '<span>🎒</span><b>Раницата е празна</b><small>Започни от градината, кофите или пясъчника — E до играчка я взима. После я продай на дете в парка.</small>')); return; }
    if (!list.length) { gridWrap.appendChild(el('div', 'empty-state', '<span>🔎</span><b>Няма намерени предмети</b><small>Пробвай друга категория или друго търсене.</small>')); return; }
    const grid = el('div', 'inv-grid');
    list.forEach(e => {
      const k = this.invCatOf(e.id), meta = this.invCatMeta(k), unit = this.invUnit(e), cell = el('button', 'inv-item cat-' + k + (st.sel === e.id ? ' sel' : ''));
      cell.style.borderLeftColor = INV_CAT_COLOR[k] || '#d9b96a';
      cell.innerHTML = '<span class="inv-thumb">' + Sprites.img(e.id) + '</span><span class="inv-name">' + esc(e.it.n) + '</span><span class="inv-meta"><i class="inv-cat-tag">' + meta[1] + ' ' + meta[2] + '</i>' + (unit ? '<em>~' + this.fmt(unit) + ' €</em>' : '') + '</span><b class="inv-qty">×' + e.n + '</b>';
      cell.onclick = () => { SFX.play('click'); st.sel = e.id; drawGrid(); drawDetail(); };
      grid.appendChild(cell);
    });
    gridWrap.appendChild(grid);
  };
  const drawDetail = () => {
    detail.innerHTML = '';
    if (!st.sel || !Save.data.inv[st.sel]) { detail.appendChild(el('div', 'inv-detail-empty', '<span>☝️</span><b>Избери предмет</b><small>Виж описание, приложение и действия.</small>')); return; }
    const id = st.sel, it = ITEMS[id], n = Save.data.inv[id], info = ITEM_INFO[id] || { d: '', u: '' }, k = this.invCatOf(id), meta = this.invCatMeta(k), unit = this.invUnit({ id, it });
    detail.style.borderTopColor = INV_CAT_COLOR[k] || '#d9b96a';
    detail.innerHTML = '<div class="inv-detail-head"><span class="inv-thumb big">' + Sprites.img(id) + '</span><div><b>' + esc(it.n) + '</b><small>' + meta[1] + ' ' + meta[2] + '</small></div></div>' +
      '<div class="inv-detail-rows"><div class="inv-row"><span>Количество</span><b>×' + n + '</b></div>' + (unit ? '<div class="inv-row"><span>Цена за брой</span><b>~' + this.fmt(unit) + ' €</b></div><div class="inv-row"><span>Общо</span><b>~' + this.fmt(unit * n) + ' €</b></div>' : '') + '</div>' +
      (info.d ? '<p class="inv-desc">' + esc(info.d) + '</p>' : '') + (info.u ? '<p class="inv-use">' + esc(info.u) + '</p>' : '');
    const edible = typeof Food !== 'undefined' && Food.EDIBLE[id];
    if (edible) detail.appendChild(this.btn('🍽 Яж (глад +' + edible.hunger + ' · енергия +' + edible.energy + ')', 'primary small', () => { Food.eat(id); this.tabInv(c); }));
    if (id === 'wood') detail.appendChild(this.btn('🪵 Продай дървата при бай Кольо', 'small', () => { UI.woodTrader(); }));
    if (typeof Site !== 'undefined' && Save.data.site.created && ['toy', 'craft', 'farm'].includes(k)) detail.appendChild(this.btn('🌐 Обяви на сайта', 'small', () => UI.os('site')));
  };
  drawCats(); drawGrid(); drawDetail();
  c.appendChild(el('p', 'muted small', 'Играчки се продават на деца в парка или през сайта вкъщи. Фермерските продукти — на пазара в другия град. Храна се яде направо от раницата.'));
};
// лента с другите контейнери (ако са налични) — отваря съществуващите панели
UI.invContainers = function (c) {
  const d = Save.data, L = d.logistics;
  const shelfN = Economy.shelfCount(), vanN = Economy.vanCargoCount(), whN = Object.keys(d.wh || {}).reduce((a, k) => a + (d.wh[k] || 0), 0), cusN = Economy.customsCount();
  const boxes = [];
  boxes.push(['🎒', 'Раница', Object.keys(d.inv).reduce((a, k) => a + (d.inv[k] || 0), 0) + ' бр.', null, 'тук']);
  if (d.owned.van || shelfN) boxes.push(['🏠', 'Рафт у дома', shelfN + '/' + (L.shelfCap || 200), () => UI.homeShelf()]);
  if (d.owned.warehouse || whN) boxes.push(['📦', 'Склад', whN + ' бр.', () => UI.warehouse()]);
  if (d.owned.van || vanN) boxes.push(['🚐', 'Бус', vanN + '/99', () => UI.vanCargo()]);
  if (cusN) boxes.push(['🛃', 'Митница', cusN + ' бр.', () => UI.customs()]);
  const row = el('div', 'inv-containers');
  boxes.forEach(([ico, lbl, val, fn, here]) => { const b = el(fn ? 'button' : 'div', 'inv-box' + (fn ? ' btn-box' : ' here'), '<span>' + ico + '</span><b>' + lbl + '</b><small>' + val + '</small>' + (here ? '<i>сега</i>' : '')); if (fn) b.onclick = () => { SFX.play('click'); fn(); }; row.appendChild(b); });
  c.appendChild(row);
};
