'use strict';
/* =====================================================================
   09_learn.js — курсове (уеб разработка, маркетинг) с тестове и сертификати,
                 freelance поръчки с истински HTML/CSS/JS, редактор на сайт, терминал
   ===================================================================== */
const COURSES = {
  web: {
    title: 'Уеб разработка за начинаещи (бързо, но истинско)',
    cert: 'web',
    lessons: [
      ['HTML — съдържанието', 'HTML описва какво има на страницата. `<h1>` е заглавие, `<p>` — абзац, `<ul><li>` — списък, `<a href="...">` — връзка, `<img src="..." alt="...">` — картина с описание. Етикетите се отварят и затварят: `<p>Здравей</p>`.'],
      ['CSS — изгледът', 'CSS описва как изглежда. Правило = селектор + декларации: `h1 { color: red; font-size: 32px; }`. Селектор по клас: `.картина`, по id: `#начало`. Подредба с Flexbox: `display: flex; gap: 10px;`.'],
      ['JavaScript — поведението', 'JS прави страницата жива. Променлива: `let брой = 0;`. Функция: `function добави() { брой++; }`. Събитие: `document.querySelector("button").addEventListener("click", добави);`. Промяна на текста: `el.textContent = "Готово";`.'],
      ['Архитектура — разделение', 'Истинските сайтове държат съдържанието (HTML), изгледа (CSS) и поведението (JS) разделени. Адаптивност: `@media (max-width: 600px) { ... }` променя стила на телефони. Добър код = малки функции, ясни имена, без повтаряне.'],
    ],
    test: [
      ['Кой етикет прави заглавие?', ['<h1>Заглавие</h1>', '<title>Заглавие', '<heading>Заглавие</heading>', '<p class="h1">Заглавие</p>'], 0],
      ['Как се избира елемент с class="картина"?', ['.картина { }', '#картина { }', 'картина:class { }', '*картина { }'], 0],
      ['Кое е валидна променлива в JS?', ['let цена = 5;', 'var цена = ;', 'цена := 5', 'int цена = "5"'], 0],
      ['Как закачаме функция за клик?', ['btn.addEventListener("click", купи);', 'btn.onClick = купи();', 'btn.click(купи);', 'click(btn, купи);'], 0],
      ['Какво прави display: flex?', ['Подрежда децата в ред (или колона) с gap', 'Скрива елемента', 'Прави текста получер', 'Зарежда картинка'], 0],
      ['Кое е за телефони (адаптивност)?', ['@media (max-width: 600px) { ... }', '<mobile> ... </mobile>', 'phone: true;', 'if (isMobile) css { }'], 0],
    ],
  },
  marketing: {
    title: 'Маркетинг фунии и реклами',
    cert: 'marketing',
    lessons: [
      ['Фуния: TOFU → MOFU → BOFU', 'Фунията е пътят на клиента. TOFU (Top of Funnel) — осведоменост: видео, мемове, блог; целта е хора да те открият. MOFU (Middle) — обмисляне: имейл курс, ретаргетинг; целта е да те запомнят. BOFU (Bottom) — решение: безплатна доставка, купони, комплекти; целта е да купят. Всяка стъпка увеличава шанса на следващата.'],
      ['Метрики', 'CPM = цена за 1000 показа. CTR = кликове / покази (в %). CPC = цена за клик = разход / кликове. CVR = поръчки / кликове. CPA = цена за поръчка = разход / поръчки. ROAS = приход / разход (2.0 = 2 лв на 1 лв). Добра кампания: растящ ROAS и падащ CPA.'],
      ['Аудитория и креатив', 'Показвай на правилните хора: играчки → деца и родители; карти → колекционери; сирене → фермери и гурмани. Креативът решава CTR: видео гледат, мем споделят, снимка е евтина. A/B тест = две версии, печели по-добрата.'],
      ['Дневен бюджет', 'ЛайкБук харчи дневния бюджет всеки ден. Малка аудитория с висок CPM струва повече, но купува по-често. Следи ден по ден: ако CPA > печалба от поръчка — спри и смени креатива.'],
    ],
    test: [
      ['Какво е TOFU?', ['Етап на осведоменост — хората те откриват', 'Японско блюдо', 'Вид купон', 'Цена за 1000 показа'], 0],
      ['ROAS = 3 означава', ['всеки 1 лв реклами носи 3 лв приход', '3 клика на показ', '3 дни кампания', '3 % конверсия'], 0],
      ['CPA е…', ['цената за една поръчка', 'цената за 1000 показа', 'процентът кликнали', 'броят покази'], 0],
      ['Кой креатив обикновено дава най-висок CTR?', ['Мем (споделя се много)', 'Снимка на склад', 'Празна страница', 'Текст без картина'], 0],
      ['Сирене „Зорница“ за кого се рекламира?', ['Фермери и гурмани', 'Колекционери на карти', 'Деца под 3 години', 'Никого'], 0],
      ['Ако CPA > печалба от поръчка, какво правиш?', ['Спираш и смениш креатив/аудитория', 'Удвояваш бюджета', 'Нищо', 'Чакаш'], 0],
    ],
  },
  logistics: {
    title: 'Дропшипинг и логистика (реални похвати)',
    cert: 'logistics',
    lessons: [
      ['Марж и изчисление', 'Марж = цена − себестойност. Дропшипинг: доставчика праща директно на клиента, ти печелиш разликата, но без контрол над качеството. В играта: договор „Дропшипинг“ (магазинът) изпраща китайски стоки автоматично. Себестойността е в таблицата на доставчика — проверявай я преди цена!'],
      ['Дефекти и QA', 'При едро винаги има дефектни бройки (изкривени, без части). Реалният похват: проверяваш 5–10% от пратката и броиш. Сертификатът по логистика халви дефектите — знаем как да броим, което е половината работа.'],
      ['Митница и сроки', 'При внос от три страни има митнически такси и забавяния. Правило: винаги калкулирай +15–20% върху цената за митница и винаги имай склад (никога не продавай стока, която още е на път).'],
    ],
    test: [
      ['Марж е…', ['цена минус себестойност', 'цена плюс доставката', 'броят дефектни', 'вид данък'], 0],
      ['При дропшипинг стоката…', ['отива директно от доставчика на клиента', 'минава през твоя склад', 'се връща обратно', 'се продава само едро'], 0],
      ['Колко резерва за митница е разумна?', ['15–20% върху цената', '0%', '100%', '50 копейки'], 0],
      ['Как халвим дефектите?', ['Проверяваме 5–10% от пратката при пристигане', 'Не отварям пратката', 'Продавам веднага', 'Обвинявам козата'], 0],
    ],
  }
};

// freelance поръчки: всяка стъпка има 3 варианта (един верен) с истински код
const JOBS = [
  { id: 'bakery', client: 'Пекарна „Кольо“', brief: '„Искам сайт с заглавие, списък с хлябове, хубав бутон и благодарност при поръчка.“', pay: 120, steps: [
    { title: 'Заглавие на страницата', code: '<h1>Пекарна „Кольо“</h1>', options: ['<h1>Пекарна „Кольо“</h1>', '<heading>Пекарна „Кольо“</heading>', '<p class="title">Пекарна „Кольо“</p>'], correct: 0, why: 'Заглавието е <h1>. <heading> не съществува, а <p> е абзац.' },
    { title: 'Списък с хлябове', code: '<ul><li>Бял хляб</li><li>Пълнозърнест</li></ul>', options: ['<ul><li>Бял хляб</li><li>Пълнозърнест</li></ul>', '<list>Бял хляб, Пълнозърнест</list>', '<li><ul>Бял хляб</ul><li>Пълнозърнест</li>'], correct: 0, why: 'Списък = <ul>, а всеки елемент = <li>.' },
    { title: 'Бутон „Поръчай“', code: '<button class="buy">Поръчай</button>\n<style>.buy { background: #ff9d3c; color: #fff; padding: 10px 20px; border: 0; border-radius: 8px; }</style>', options: ['<button class="buy">Поръчай</button>\n<style>.buy { background: #ff9d3c; color: #fff; padding: 10px 20px; border: 0; border-radius: 8px; }</style>', '<button style-class="buy">Поръчай</button>\n<css>.buy[background: orange]</css>', '<btn onclick="buy">Поръчай</btn>'], correct: 0, why: 'Класът .buy се стилизира в <style> с property: value.' },
    { title: 'Благодарност при клик (JS)', code: '<script>document.querySelector(".buy").addEventListener("click", () => alert("Благодарим! Кольо омесва."));</script>', options: ['<script>document.querySelector(".buy").addEventListener("click", () => alert("Благодарим! Кольо омесва."));</script>', '<script>click(.buy) => alert("Благодарим")</script>', '<js>on.click(button) { print("Благодарим") }</js>'], correct: 0, why: 'addEventListener("click", ...) закачва функция за събитието.' },
  ] },
  { id: 'farm', client: 'Ферма „Зорница“', brief: '„Картина на кравата, цени в таблица и подредба в ред.“', pay: 200, steps: [
    { title: 'Картина с описание', code: '<img src="krava.jpg" alt="Кравата Зорница на поляна">', options: ['<img src="krava.jpg" alt="Кравата Зорница на поляна">', '<img>krava.jpg</img>', '<picture href="krava.jpg" />'], correct: 0, why: '<img> ползва src за файла и alt за описание.' },
    { title: 'Таблица с цени', code: '<table><tr><th>Продукт</th><th>Цена</th></tr><tr><td>Мляко</td><td>14 лв</td></tr></table>', options: ['<table><tr><th>Продукт</th><th>Цена</th></tr><tr><td>Мляко</td><td>14 лв</td></tr></table>', '<grid><row>Мляко | 14 лв</row></grid>', '<ul table><li>Мляко — 14 лв</li></ul>'], correct: 0, why: 'Таблица = <table>, ред = <tr>, заглавна клетка = <th>, клетка = <td>.' },
    { title: 'Подредба в ред', code: '<style>.cards { display: flex; gap: 12px; }</style>\n<div class="cards"><p>Мляко</p><p>Сирене</p></div>', options: ['<style>.cards { display: flex; gap: 12px; }</style>\n<div class="cards"><p>Мляко</p><p>Сирене</p></div>', '<style>.cards { layout: row; space: 12px; }</style>\n<div class="cards"><p>Мляко</p><p>Сирене</p></div>', '<div class="cards" flex="true" gap="12">'], correct: 0, why: 'Flexbox: display: flex + gap за разстояние.' },
    { title: 'Форма за поръчка', code: '<form onsubmit="event.preventDefault(); alert(\'Поръчано!\')"><input required placeholder="Име"><button>Изпрати</button></form>', options: ['<form onsubmit="event.preventDefault(); alert(\'Поръчано!\')"><input required placeholder="Име"><button>Изпрати</button></form>', '<form><input required placeholder="Име"><button>Изпрати</button></form>'], correct: 0, why: 'required валидира, а onsubmit прихваща изпращането.' },
  ] },
  { id: 'cards', client: 'Магазин „Колекционера“', brief: '„Мрежа от карти, ефект при минаване с мишката и търсене.“', pay: 300, steps: [
    { title: 'Мрежа от карти (CSS Grid)', code: '<style>.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }</style>', options: ['<style>.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }</style>', '<style>.grid { columns: 4; }</style>', '<div grid="4x4">'], correct: 0, why: 'CSS Grid: grid-template-columns: repeat(4, 1fr) прави 4 равни колони.' },
    { title: 'Ефект при минаване с мишката', code: '<style>.card:hover { transform: scale(1.08); box-shadow: 0 8px 20px rgba(0,0,0,.3); }</style>', options: ['<style>.card:hover { transform: scale(1.08); box-shadow: 0 8px 20px rgba(0,0,0,.3); }</style>', '<style>.card:mouse { grow: 1.08; }</style>', '<style>.card:over { shadow: big; }</style>'], correct: 0, why: ':hover е псевдокласът за мишката; transform: scale() уголемява.' },
    { title: 'Търсене (JS филтър)', code: '<script>\nconst input = document.querySelector("#search");\ninput.addEventListener("input", () => {\n  const q = input.value.toLowerCase();\n  document.querySelectorAll(".card").forEach(c => c.style.display = c.textContent.toLowerCase().includes(q) ? "" : "none");\n});\n</script>', options: ['<script>\nconst input = document.querySelector("#search");\ninput.addEventListener("input", () => {\n  const q = input.value.toLowerCase();\n  document.querySelectorAll(".card").forEach(c => c.style.display = c.textContent.toLowerCase().includes(q) ? "" : "none");\n});\n</script>', '<script>search("#search").filter(".card")</script>', '<script>input.onType => cards.hide(not contains)</script>'], correct: 0, why: 'За всяка карта проверяваме дали текстът ѝ съдържа търсенето.' },
    { title: 'За телефони', code: '<style>@media (max-width: 600px) { .grid { grid-template-columns: repeat(2, 1fr); } }</style>', options: ['<style>@media (max-width: 600px) { .grid { grid-template-columns: repeat(2, 1fr); } }</style>', '<style>.grid:phone { columns: 2 }</style>', '<mobile><grid cols="2" /></mobile>'], correct: 0, why: 'Медия заявка: при екран под 600px — 2 колони.' },
  ] },
  { id: 'baba', client: 'Козметика „Баба Тота“', brief: '„Меню, цветове на едно място и брояч на количката.“', pay: 400, steps: [
    { title: 'Меню с връзки', code: '<nav><a href="#home">Начало</a> <a href="#shop">Магазин</a></nav>', options: ['<nav><a href="#home">Начало</a> <a href="#shop">Магазин</a></nav>', '<menu><item href="#home">Начало</item></menu>', '<a><link>Начало</link></a>'], correct: 0, why: '<nav> групира навигацията, <a href> е връзката.' },
    { title: 'Цветове на едно място (променливи)', code: '<style>:root { --accent: #7c3aed; --bg: #fff7e8; }\nbody { background: var(--bg); } .btn { background: var(--accent); }</style>', options: ['<style>:root { --accent: #7c3aed; --bg: #fff7e8; }\nbody { background: var(--bg); } .btn { background: var(--accent); }</style>', '<style>colors { accent: purple; bg: cream }</style>', '<style>.btn { color: var(accent) }</style>'], correct: 0, why: 'CSS променливи: --име: стойност; ползват се с var(--име).' },
    { title: 'Брояч на количката (JS)', code: '<script>\nlet cart = 0;\nconst badge = document.querySelector("#cart");\nfunction addToCart() { cart++; badge.textContent = cart; }\ndocument.querySelector("#buy").addEventListener("click", addToCart);\n</script>', options: ['<script>\nlet cart = 0;\nconst badge = document.querySelector("#cart");\nfunction addToCart() { cart++; badge.textContent = cart; }\ndocument.querySelector("#buy").addEventListener("click", addToCart);\n</script>', '<script>cart =+ 1 show #cart</script>', '<script>function cart { add(); }</script>'], correct: 0, why: 'Променлива + функция + събитие: основата на всяко JS взаимодействие.' },
    { title: 'Запомняне (localStorage)', code: '<script>localStorage.setItem("cart", cart);\nconst saved = Number(localStorage.getItem("cart")) || 0;</script>', options: ['<script>localStorage.setItem("cart", cart);\nconst saved = Number(localStorage.getItem("cart")) || 0;</script>', '<script>save(cart) forever</script>', '<script>cart.persist = true;</script>'], correct: 0, why: 'localStorage пази данни в браузъра дори след затваряне.' },
  ] },
];

const DEFAULT_HERO = `<h1>Добре дошли в моя магазин!</h1>
<p>Играчки, направени с ръце. Понякога с чужди ръце.</p>
<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='80'%3E%3Crect width='120' height='80' fill='%23ffcf5c'/%3E%3Ccircle cx='60' cy='40' r='25' fill='%23fff'/%3E%3C/svg%3E" alt="Лого">
<button class="cta">Виж играчките</button>
<style>.cta { background: #ff9d3c; color: #fff; padding: 10px 18px; border: 0; border-radius: 8px; font-size: 16px; }</style>`;

const Learn = {
  checkTest(course, answers) { // answers: масив от избрани индекси
    let ok = 0; course.test.forEach((q, i) => { if (answers[i] === q[2]) ok++; }); return ok;
  },
  quality(html) {
    const h = String(html || '');
    const checks = [/<h1[^>]*>/.test(h), /<p[^>]*>/.test(h), /<img[^>]*alt=/.test(h), /<button|<a [^>]*href/.test(h), /<style[\s>]/.test(h), /class="[^"]+"/.test(h)];
    return { score: checks.filter(Boolean).length, checks };
  },
  safe(html) { return String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son[a-z]+=/gi, ' data-blocked='); },
  buildPage(hero, items) {
    const list = items.length ? '<h2>Какво продаваме</h2><ul class="prod">' + items.map(it => '<li><b>' + esc(Economy.itemName(it.item)) + '</b> — ' + it.price + ' лв</li>').join('') + '</ul>' : '<p class="muted">Още няма обяви.</p>';
    return '<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:14px;line-height:1.4;background:' + ['#0f172a', '#f5e6c8', '#d9f99d'][Save.data.site.style] + ';color:' + ['#e2e8f0', '#3b2a1e', '#14532d'][Save.data.site.style] + '} .prod li{padding:6px 0;border-bottom:1px dashed rgba(128,128,128,.4)} img{max-width:120px;border-radius:8px} h1{font-size:22px;margin:0 0 8px} p{margin:0 0 8px}</style></head><body>' + this.safe(hero) + '<hr>' + list + '</body></html>';
  },
  jobsDone() { return Save.data.jobsDone || []; },
  takeJob(job) { const st = Save.data.job = { id: job.id, step: 0, mistakes: 0, code: [] }; return st; },
  answer(idx) {
    const st = Save.data.job, job = JOBS.find(j => j.id === st.id), step = job.steps[st.step], ok = idx === step.correct;
    if (!ok) st.mistakes++;
    st.code.push(step.code); st.step++;
    return { ok, why: ok ? step.why : 'Грешка: ' + step.why, done: st.step >= job.steps.length };
  },
  finishJob() {
    const st = Save.data.job, job = JOBS.find(j => j.id === st.id);
    const pay = Math.max(20, Math.round(job.pay * (1 - st.mistakes * 0.15) * (Save.data.cert.web ? 1.25 : 1)));
    Ledger.earn(pay, 'freelance'); Save.data.rep += 1; Save.data.jobsDone = this.jobsDone().concat(job.id); delete Save.data.job; SFX.play('coin'); Save.save();
    return pay;
  }
};

// ---------- терминал ----------
const TERM_FILES = {
  'readme.txt': 'Костенурка ОС 95. За да изключите: Start → Изключване. За да включите: щепселът отзад.\nКоманди: help, ls, cat <файл>, echo <текст>, goatsay <текст>, date, whoami, bourse, olx, heat, neofetch, clear.',
  'kokosi.txt': 'Кокошката Пипи снесе яйце в принтера. Принтерът е щастлив.',
  'secret/karti.txt': 'Сивчо: „Пакетът с хокейни карти е в бункера зад гаража. Шшш.“',
  'secret/lozata.txt': 'Ханчето в Лозата. Питайте за Чочо. Носете пари в дребно. И не споменавайте полицията пред полицията.',
  'sites/moyat-site.html': '<h1>МоятСайт</h1><p>Още е строеж.</p>',
};
function termCommand(cmd) {
  const parts = cmd.trim().split(/\s+/), c = parts[0].toLowerCase(), arg = parts.slice(1).join(' ');
  switch (c) {
    case '': return '';
    case 'help': return 'help · ls · cat <файл> · echo <текст> · goatsay <текст> · date · whoami · bourse · olx · heat · neofetch · clear';
    case 'ls': return Object.keys(TERM_FILES).join('\n');
    case 'cat': return TERM_FILES[arg] || 'cat: ' + arg + ': няма такъв файл';
    case 'echo': return arg;
    case 'goatsay': return '  \\_^\n  (' + (arg || 'меее') + ')~~~';
    case 'date': return 'Ден ' + Save.data.day + ', ' + Math.floor(Game.clock / 60) + ':' + String(Math.floor(Game.clock % 60)).padStart(2, '0');
    case 'whoami': return 'tosho (администратор на всичко, което баба му позволява)';
    case 'bourse': return Object.keys(Bourse.NAMES).map(k => Bourse.NAMES[k] + ': ' + Save.data.bourse.stocks[k].toFixed(2) + ' лв').join('\n') + '\nпортфолио: ' + Bourse.portfolio() + ' лв';
    case 'olx': return 'обяви: ' + Save.data.olx.list.length + ' · оферти: ' + Save.data.olx.inbox.length + ' · продадени: ' + Save.data.olx.sold + ' · скамнати: ' + Save.data.olx.scammed;
    case 'heat': { const h = Math.round(Save.data.police.heat); return 'топлина при полицията: ' + h + '%\nарести: ' + Save.data.police.arrests + (h > 60 ? '\nСЪВЕТ: разходи се преди chase.' : ''); }
    case 'neofetch': return '  ___     tosho@tortuga\n [o_o]    ОС: Костенурка 95\n /(   )\\  Обвивка: козлова (ko-shell)\n  \\___/   Ден ' + Save.data.day + ' · пари: ' + Save.data.money + ' лв · реп: ' + Save.data.rep;
    case 'clear': return '__CLEAR__';
    default: return c + ': командата не е намерена (опитай help)';
  }
}
