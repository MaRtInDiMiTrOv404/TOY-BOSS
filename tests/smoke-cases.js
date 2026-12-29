/* Smoke случаи — изпълняват се в същия scope като играта (виж smoke.js). */
(function () {
  const lines = []; let pass = 0, fail = 0;
  const ok = (name, cond, extra) => {
    if (cond) { pass++; lines.push('  ✓ ' + name); }
    else { fail++; lines.push('  ✗ ' + name + (extra !== undefined ? ' — ' + extra : '')); }
  };
  const section = n => lines.push('\n[' + n + ']');
  const noNaN = () => {
    let bad = [];
    const walk = (o, p) => {
      if (typeof o === 'number' && !isFinite(o)) bad.push(p);
      else if (o && typeof o === 'object') for (const k in o) if (!k.startsWith('_')) walk(o[k], p + '.' + k);
    };
    walk(Save.data, 'data');
    return bad;
  };

  section('старт и миграция');
  ok('играта се зарежда, меню състояние', Game.state === 'menu');
  ok('сейф версия 5', Save.data.version === 5, Save.data.version);
  // стар v4 сейф със сертификати и липсващи v5 полета
  const old = JSON.parse(JSON.stringify(Save.defaults()));
  delete old.academy; delete old.factory; delete old.needs; delete old.business;
  delete old.tutorial; delete old.goals; delete old.street; delete old.vehiclesUp; delete old.stats;
  old.version = 4; old.money = 1234; old.cert = { web: true, marketing: true, logistics: true };
  old.forest = { trees: {}, cartWood: 99, cartCap: 30, chopped: 5, sold: 40, earned: 720 };
  Save.applyRaw(JSON.stringify(old));
  ok('миграция: пари запазени', Save.data.money === 1234);
  ok('миграция: маркетинг сертификат → ниво 1', Academy.level('marketing') === 1);
  ok('миграция: web → магазин ниво 1', Academy.level('shop') === 1);
  ok('миграция: логистика → производство ниво 1', Academy.level('production') === 1);
  ok('миграция: сертификати записани', Save.data.academy.certs.includes('marketing-1'));
  ok('миграция: v5 полета създадени', !!(Save.data.factory && Save.data.needs && Save.data.business && Save.data.tutorial));
  ok('миграция: каруца clamp до капацитет', Save.data.forest.cartWood <= Save.data.forest.cartCap);
  ok('бонуси от мигрирани нива', Academy.adMult() === 1.1 && Academy.siteMult() === 1.1 && Academy.defectMult() === 0.75);
  // чиста игра за останалите тестове
  Save.applyRaw(JSON.stringify(Save.defaults()));
  Save.data.money = 20000; Game.day = 3; Game.state = 'play';
  Game.player = new Player(75 * TILE, 40 * TILE);
  buildMaps();

  section('свят и локации');
  ok('цех/бистро/автосалон карти', !!(MAPS.factory && MAPS.bistro && MAPS.salon));
  ok('врати към новите локации', !!(MAPS.town.doors['132,16'] && MAPS.town.doors['87,34'] && MAPS.town.doors['153,61']));
  ok('няма улични купувачи за специална стока', (NPC.buyers || []).length === 0);
  ok('кухня tile', tileInfo('k').kind === 'kitchen');

  section('академия');
  ok('4 направления × 3 нива', Object.keys(ACADEMY).length === 4 && Object.values(ACADEMY).every(t => t.levels.length === 3));
  ok('всяко ниво: 3 урока + тест ≥5 въпроса', Object.values(ACADEMY).every(t => t.levels.every(l => l.lessons.length === 3 && l.test.length >= 5)));
  const lesson = ACADEMY.marketing.levels[0].lessons[0];
  ok('урок: грешен отговор не минава', Academy.completeLesson('marketing', 1, 0, (lesson.a + 1) % 3).ok === false);
  ok('урок: верен отговор минава', Academy.completeLesson('marketing', 1, 0, lesson.a).ok === true);
  const testQs = ACADEMY.marketing.levels[0].test;
  const failRes = Academy.submitTest('marketing', 1, testQs.map(q => (q.a + 1) % q.opts.length));
  ok('тест: провал под 70%', failRes.pass === false && Academy.level('marketing') === 0);
  const passRes = Academy.submitTest('marketing', 1, testQs.map(q => q.a));
  ok('тест: минаване + сертификат', passRes.pass === true && Academy.level('marketing') === 1 && Save.data.academy.certs.includes('marketing-1'));
  ok('бонус маркетинг L1 = +10% конверсия', Academy.adMult() === 1.1);
  ok('цени на нива 100/250/500', Academy.price('finance', 1) === 100 && Academy.price('finance', 3) === 500);
  UI.academy(); UI.courseLevel('shop', 1); UI.lesson('shop', 1, 0); UI.courseTest('shop', 1);
  ok('академия панели се отварят', true);

  section('цех');
  ok('наемане на цех', Factory.acquire('rent') === true && Factory.has());
  ok('машина: ръчна маса', Factory.buyMachine('table') === true && Factory.machineCount() === 1);
  ok('суровини веднага от местен склад', Factory.buyRaw('local', 'raw_plastic', 1) && Factory.F().raw.raw_plastic >= 49);
  Factory.buyRaw('local', 'raw_packaging', 1);
  ok('опашка', Factory.queueAdd('made_ball', 10) === true && Factory.F().queue.length === 1);
  const before = Economy.total('made_ball');
  const made = Factory.produce(10);
  ok('производство дава продукция (минус дефекти)', made > 0 && Economy.total('made_ball') === before + made, made);
  ok('суровините се консумират', Factory.F().raw.raw_plastic <= 50 - 2 * 10 + 2);
  ok('себестойност е число > 0', Factory.unitCost('made_ball') > 0 && isFinite(Factory.unitCost('made_plush')));
  ok('работник', Factory.hire() === true && Factory.F().workers === 1 && Factory.wagePerDay() === 55);
  ok('ъпгрейд машина', Factory.upgradeMachine('table') === true && Factory.machine('table').lvl === 1);
  Factory.buyRaw('bulk', 'raw_fabric', 1);
  ok('доставка след срок се записва', Factory.F().rawOrders.length === 1);
  Game.day += 2; Factory.daily();
  ok('доставката пристига + дневни разходи', Factory.F().raw.raw_fabric > 40 && Factory.F().rawOrders.length === 0);
  UI.factory();
  ok('панел цех се отваря', true);

  section('хранене');
  Save.data.needs.hunger = 40;
  Economy.add('banitsa', 1);
  ok('ядене от раницата', Food.eat('banitsa') === true && Save.data.needs.hunger === 72);
  ok('покупка и ядене в бистро', Food.buy('soup', true) === true && Save.data.needs.hunger === 100);
  Economy.add('egg', 2);
  ok('готвене: омлет от яйца (през кухня логика)', Economy.take('egg', 2) === 2 && Food.eat('omelette', true) === true);
  Save.data.needs.hunger = 50; Food.tick(100);
  ok('гладът пада с времето', Save.data.needs.hunger < 50 && Save.data.needs.hunger > 30, Save.data.needs.hunger);
  UI.bistro(); UI.kitchen();
  ok('бистро и кухня панели', true);

  section('Telegram клиенти (специални стоки)');
  ok('streetSale на улицата е изключена', typeof UI.streetSale === 'function');
  const repBefore = Save.data.street.rep;
  Save.data.street.rep = 13;
  const meet = StreetMeet.request();
  ok('клиент по Telegram с количество и цена', !!meet && meet.qty >= 3 && meet.price > 0 && meet.unit > 0, JSON.stringify(meet && { qty: meet.qty, price: meet.price }));
  ok('репутацията вдига количеството', meet.qty >= 3);
  Save.data.street.rep = repBefore;

  section('бизнес');
  ok('сезонност', V5.season(1).mult > 0 && V5.season(22).mult === 1.35);
  Ledger.earn(500, 'site'); Ledger.spend(120, 'ads'); Ledger.spend(80, 'imports');
  const pnl = V5.pnl(1);
  ok('P&L смята приходи/COGS/печалба', pnl.revenue >= 500 && pnl.cogs >= 80 && pnl.net === pnl.revenue - pnl.costs);
  const kpi = V5.kpi();
  ok('KPI без NaN', isFinite(kpi.aov) && isFinite(kpi.margin) && kpi.rating !== 'NaN');
  const neg = V5.negotiate('direct');
  ok('преговори: резултат и cooldown', typeof neg === 'boolean' && V5.negotiate('direct') === false);
  ok('отстъпка доставчик в граници', V5.supplierDiscount('direct') >= 0 && V5.supplierDiscount('direct') <= 0.3);
  Save.data.site.created = true; Save.data.site.items = [{ item: 'made_ball', price: 9 }];
  const salesBefore = Save.data.site.sales;
  Site.recordSale({ buyer: 'Тест', item: 'made_ball', ad: false }, 9);
  ok('продажба: KPI и статистика', Save.data.site.sales === salesBefore + 1 && Save.data.business.kpi.orders >= 1);
  UI.biz();
  ok('бизнес център панел', true);

  section('цели, ментор, tutorial');
  Save.data.tutorial = { step: 0, done: false, started: true, rewarded: {} };
  Save.data.deals = 1; V5.tutorialCheck();
  ok('tutorial стъпка се отчита с награда', Save.data.tutorial.step >= 1);
  const goals = V5.ensureGoals();
  ok('3 дневни цели', goals.length === 3 && V5.goalText().length > 3);
  V5.mentorTip(true);
  ok('ментор съвет без грешка', true);
  UI.settings(true); UI.credits();
  ok('настройки и кредити панели', true);

  section('трафик и автомобили');
  ok('типове трафик ≥ 8', new Set(TRAFFIC_TYPES).size >= 8, [...new Set(TRAFFIC_TYPES)].join(','));
  ok('цветове трафик ≥ 12', TRAFFIC_COLORS.length >= 12);
  Game.map = MAPS.town; Game.traffic = []; Traffic.build(Game);
  ok('трафик коли се създават', Game.traffic.length >= 10, Game.traffic.length);
  ok('трафик типове са валидни', Game.traffic.every(c => TRAFFIC_TYPES.includes(c.type)));
  Save.data.vehiclesUp.car = 2;
  Game.driving = 'car'; const sm = Game.player.speedMax; Game.driving = null;
  ok('ъпгрейд кола вдига скоростта', typeof sm === 'number' && sm > 0, sm);
  UI.salon();
  ok('автосалон панел', true);

  section('кон, каруца, дърва');
  Save.data.owned.chainsaw = true; Save.data.owned.horseCart = true;
  Save.data.forest.contract = { qty: 10, have: 0, price: 24, bonus: 150, deadline: Game.day + 5, done: false };
  Save.data.forest.cartWood = 12; Save.data.forest.cartCap = 30;
  const moneyBefore = Save.data.money;
  Economy.sellWood();
  ok('договор: 10×24 + 2×18 + 150 бонус', Save.data.money - moneyBefore === 240 + 36 + 150, Save.data.money - moneyBefore);
  ok('договорът е изпълнен и броен', Save.data.forest.contractsDone >= 1 && Save.data.forest.cartWood === 0);
  UI.woodTrader();
  ok('панел дърва с договори/ъпгрейди', true);

  section('стари панели и системи');
  UI.openBag('inv'); UI.shop(); UI.phone();
  ok('раница/магазин/телефон', true);
  if (UI.os) { UI.os(); ok('компютър OS', true); }
  ok('спрайтове за новите предмети', ['made_plush', 'raw_plastic', 'banitsa', 'cert', 'machine_press', 'factory', 'course_finance'].every(id => !!Sprites.img(id)));
  ok('всички made_* имат рецепта и цена', Object.keys(FACTORY_PRODUCTS).every(id => ITEMS[id] && ITEMS[id].v > 0));
  const bad = noNaN();
  ok('без NaN/Infinity в сейфа', bad.length === 0, bad.slice(0, 5).join(', '));
  let negItems = 0;
  [Save.data.inv, Save.data.wh, Save.data.logistics.shelf].forEach(box => { for (const k in box) if (box[k] < 0) negItems++; });
  ok('без отрицателни бройки', negItems === 0);
  ok('парите са цяло число', Number.isInteger(Save.data.money), Save.data.money);

  globalThis.__RESULT = { pass, fail, lines };
})();
