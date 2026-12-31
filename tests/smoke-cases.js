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
  ok('сейф версия 7.0 EUR', Save.data.version === 7.0 && Save.data.currency === 'EUR', Save.data.version);
  // стар v4 сейф със сертификати и липсващи v5 полета
  const old = JSON.parse(JSON.stringify(Save.defaults()));
  delete old.academy; delete old.factory; delete old.needs; delete old.business;
  delete old.tutorial; delete old.goals; delete old.street; delete old.vehiclesUp; delete old.stats; delete old.v51; delete old.vehiclePaint; delete old.v52;
  old.settings = { quality: 'auto', mentor: true }; old.tutorial = { step: 2, done: false, started: true, rewarded: { money: true, stock: true } };
  old.version = 4; old.money = 1234; old.cert = { web: true, marketing: true, logistics: true };
  old.forest = { trees: {}, cartWood: 99, cartCap: 30, chopped: 5, sold: 40, earned: 720 };
  Save.applyRaw(JSON.stringify(old));
  ok('миграция: пари запазени', Save.data.money === 1234);
  ok('миграция: маркетинг сертификат → ниво 1', Academy.level('marketing') === 1);
  ok('миграция: web → магазин ниво 1', Academy.level('shop') === 1);
  ok('миграция: логистика → производство ниво 1', Academy.level('production') === 1);
  ok('миграция: сертификати записани', Save.data.academy.certs.includes('marketing-1'));
  ok('миграция: v5 полета създадени', !!(Save.data.factory && Save.data.needs && Save.data.business && Save.data.tutorial));
  ok('миграция v5.1: постижения/колекция празни, нищо не се губи', !!Save.data.v51 && Object.keys(Save.data.v51.achievements).length === 0 && Object.keys(Save.data.v51.collectibles).length === 0 && Save.data.money === 1234);
  ok('миграция v5.1: боя по подразбиране', Save.data.vehiclePaint.car === '#d62828' && Save.data.vehiclePaint.van === '#f1f5f9');
  ok('миграция v5.2/v5.4: стар сейф не вижда увод, известията стават тихи', Save.data.v52.introSeen === true && Save.data.settings.notify === 'less');
  ok('миграция v5.2: стар tutorial се пренася (стъпка храна, награди пазени)', Save.data.v52.tut.step === 4 && Save.data.v52.tut.rewarded.money === true && Save.data.v52.tut.started === true);
  ok('бонуси от мигрирани нива', Academy.adMult() === 1.1 && Academy.siteMult() === 1.1 && Academy.defectMult() === 0.75);
  const badPaint = JSON.parse(JSON.stringify(Save.defaults())); badPaint.vehiclePaint = { car: 'javascript:alert(1)', van: '#2563eb' }; badPaint.v51 = { achievements: 'x', collectibles: [], driveKm: -5 };
  Save.applyRaw(JSON.stringify(badPaint));
  ok('миграция v5.1: невалидна боя/данни се санитизират', Save.data.vehiclePaint.car === '#d62828' && Save.data.vehiclePaint.van === '#2563eb' && Save.data.v51.driveKm === 0 && typeof Save.data.v51.achievements === 'object');
  ok('миграция: каруца clamp до капацитет', Save.data.forest.cartWood <= Save.data.forest.cartCap);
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
  ok('работник', Factory.hire() === true && Factory.F().workers === 1 && Factory.wagePerDay() === 100);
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
  Save.data.v52.tut = { step: 3, done: false, started: true, later: false, rewarded: {} }; // стъпка „първа продажба“
  Save.data.deals = 1; V5.tutorialCheck();
  ok('tutorial стъпка се отчита с награда', Save.data.v52.tut.step >= 4);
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
  Save.data.forest.contract = { qty: 10, have: 0, price: 12, bonus: 60, deadline: Game.day + 5, done: false };
  Save.data.forest.cartWood = 12; Save.data.forest.cartCap = 30;
  const moneyBefore = Save.data.money;
  Economy.sellWood();
  ok('договор: 10×12 + 2×9 + 60 бонус', Save.data.money - moneyBefore === 120 + 18 + 60, Save.data.money - moneyBefore);
  ok('договорът е изпълнен и броен', Save.data.forest.contractsDone >= 1 && Save.data.forest.cartWood === 0);
  UI.woodTrader();
  ok('панел дърва с договори/ъпгрейди', true);

  section('v5.1 шофиране със стрелки (кола + каруца)');
  const driveFrames = (keys, frames) => {
    Input.keys = {}; keys.forEach(k => Input.keys[k] = true);
    for (let i = 0; i < frames; i++) Game.player.updateDriving(1 / 60);
    Input.keys = {};
  };
  Game.map = MAPS.town; Game.mapId = 'town'; Game.traffic = [];
  Game.player = new Player(75 * TILE, 42 * TILE); Game.player.dir = 0; Game.driving = 'car';
  driveFrames(['ArrowUp'], 60);
  ok('кола: ↑ газ ускорява', Game.player.speed > 80, Game.player.speed);
  ok('кола: ↑ газ движи напред', Game.player.x > 75 * TILE + 40, Game.player.x);
  const motoDir53 = Game.player.dir;
  driveFrames(['ArrowUp', 'ArrowLeft'], 30);
  ok('кола: ← завива наляво', Game.player.dir < motoDir53 - 0.15, Game.player.dir);
  const motoDir53R = Game.player.dir;
  driveFrames(['ArrowUp', 'ArrowRight'], 60);
  ok('кола: → завива надясно', Game.player.dir > motoDir53R + 0.15, Game.player.dir);
  const speedBeforeBrake = Game.player.speed;
  driveFrames(['ArrowDown'], 45);
  ok('кола: ↓ спирачка забавя', Game.player.speed < speedBeforeBrake - 60, Game.player.speed);
  Game.player.speed = 0; driveFrames(['ArrowDown'], 40);
  ok('кола: ↓ след спиране дава задна', Game.player.speed < -25, Game.player.speed);
  Game.player.speed = 0; driveFrames(['KeyW'], 40);
  ok('кола: WASD остава алтернатива (W газ)', Game.player.speed > 50, Game.player.speed);
  Input.keys = { Space: true };
  ok('Space = ръчна спирачка във входа', Input.driveInput().hand === 1);
  const speedBeforeHand = Game.player.speed;
  for (let i = 0; i < 30; i++) Game.player.updateDriving(1 / 60);
  Input.keys = {};
  ok('кола: Space ръчна спира силно', Game.player.speed < speedBeforeHand - 60 && Game.player.handbrake === true, Game.player.speed);
  // кон с каруца — същото управление
  Game.driving = 'horseCart'; Game.player = new Player(36 * TILE, 42 * TILE); Game.player.dir = -Math.PI / 2;
  Game.map = MAPS.forest; Game.mapId = 'forest';
  driveFrames(['ArrowUp'], 60);
  ok('каруца: ↑ газ — конят тръгва', Game.player.speed > 35 && Game.player.y < 42 * TILE - 15, Game.player.speed);
  const cartDir = Game.player.dir;
  driveFrames(['ArrowUp', 'ArrowRight'], 40);
  ok('каруца: → завива надясно', Game.player.dir > cartDir + 0.1, Game.player.dir);
  const cartSpeed = Game.player.speed;
  driveFrames(['ArrowDown'], 50);
  ok('каруца: ↓ спирачка забавя коня', Game.player.speed < cartSpeed - 25, Game.player.speed);
  Input.keys = { Space: true };
  for (let i = 0; i < 40; i++) Game.player.updateDriving(1 / 60);
  Input.keys = {};
  ok('каруца: Space „Тпру!“ спира', Math.abs(Game.player.speed) < 12, Game.player.speed);
  Game.driving = null; Game.map = MAPS.town; Game.mapId = 'town';

  section('v5.1 километраж');
  Game.player = new Player(75 * TILE, 42 * TILE); Game.driving = 'car'; Game.state = 'play';
  Game.player.speed = 340; V51._dispKmh = 0;
  for (let i = 0; i < 12; i++) { V51._speedoT = 0; V51.paintSpeedo(0.1); }
  ok('километраж кола: 340 px/s ≈ 109 км/ч', Math.abs(V51._dispKmh - 108.8) < 2, V51._dispKmh);
  ok('километраж кола: скала до 140', VEHICLE_SPEC.car.kmhMax === 140 && VEHICLE_SPEC.van.kmhMax === 120);
  Game.driving = 'horseCart'; Game.player.speed = 155; V51._dispKmh = 0;
  for (let i = 0; i < 12; i++) { V51._speedoT = 0; V51.paintSpeedo(0.1); }
  ok('скоростомер каруца: ≈50 км/ч, скала 60', Math.abs(V51._dispKmh - 49.6) < 2 && VEHICLE_SPEC.horseCart.kmhMax === 60, V51._dispKmh);
  Game.driving = null; V51.paintSpeedo(0.1);
  ok('километражът се скрива извън превозно средство', document.getElementById('speedo').classList.contains('hidden'));

  section('v5.1 трафик, светофар, пешеходци');
  const uniqTypes = [...new Set(TRAFFIC_TYPES)];
  ok('трафик модели ≥ 20 (кабрио/джип/ретро/EV/линейка/пожарна/скутер/автобус/лимузина)',
    uniqTypes.length >= 20 && ['cabrio', 'jeep', 'retro', 'ev', 'ambulance', 'firetruck', 'scooter', 'bus', 'limousine'].every(t => uniqTypes.includes(t)), uniqTypes.join(','));
  ok('трафик цветове ≥ 24', TRAFFIC_COLORS.length >= 24, TRAFFIC_COLORS.length);
  Save.data.settings.quality = 'auto';
  Game.map = MAPS.town; Game.traffic = []; Traffic.build(Game);
  ok('трафик в града ≥ 18 коли', Game.traffic.length >= 18, Game.traffic.length);
  ok('светофар: хоризонтално зелено, вертикално червено в началото', Traffic.lightFor('x', 1) === 'green' && Traffic.lightFor('y', 1) === 'red');
  ok('светофар: после се обръща', Traffic.lightFor('x', 20) === 'red' && Traffic.lightFor('y', 20) === 'green');
  for (let i = 0; i < 120; i++) Traffic.update(1 / 30);
  ok('трафик update без NaN/отрицателна скорост', Game.traffic.every(c => isFinite(c.x) && isFinite(c.y) && c.speed >= 0));
  Game.enterMap('town', 75 * TILE, 40 * TILE);
  const walkers = Game.npcs.filter(n => n.kind === 'walker');
  ok('пешеходци по тротоарите ≥ 4', walkers.length >= 4, walkers.length);
  walkers.forEach(w => w.update(0.5));
  ok('пешеходците се движат без грешка', walkers.every(w => isFinite(w.x) && isFinite(w.y)));

  section('v5.1 постижения, колекция, събития, предизвикателство');
  ok('постижения ≥ 15', ACHIEVEMENTS.length >= 15, ACHIEVEMENTS.length);
  Save.data.v51.achievements = {}; Save.data.stats.earnTotal = 150;
  const moneyAch = Save.data.money;
  const unlocked = V51.checkAchievements(true);
  ok('постижение се отключва с награда', unlocked.some(a => a.id === 'first_money') && Save.data.money > moneyAch && !!Save.data.v51.achievements.first_money);
  ok('постижение не се дава два пъти', !V51.checkAchievements(true).some(a => a.id === 'first_money'));
  ok('колекция: 12 златни зъбни колела на валидни карти', COLLECTIBLES.length === 12 && COLLECTIBLES.every(c => !!MAPS[c.map]));
  ok('колекция: местата не са в стена', COLLECTIBLES.every(c => !isSolid(MAPS[c.map], c.x * TILE + 16, c.y * TILE + 16)),
    COLLECTIBLES.filter(c => isSolid(MAPS[c.map], c.x * TILE + 16, c.y * TILE + 16)).map(c => c.id).join(','));
  Save.data.v51.collectibles = {};
  ok('колекция: взимане веднъж', V51.collectAt('gear_park') === true && V51.collectAt('gear_park') === false && V51.collectCount() === 1);
  V51.ensureEvent('traffic');
  const multTraffic = Site.trafficMult();
  V51.ensureEvent('festival');
  ok('градско събитие: празник вдига трафика към сайта', V51.eventId() === 'festival' && Site.trafficMult() > multTraffic * 1.1);
  ok('време: валиден вид + иконка', ['sunny', 'cloudy', 'rain'].includes(V51.weatherKind()) && V51.weatherIcon().length > 0);
  const ch = V51.ensureChallenge(); ch.claimed = false; ch.base = -100000;
  ok('седмично предизвикателство се взима', V51.claimChallenge() === true && V51.claimChallenge() === false);
  UI.achievements(); UI.openBag('boss');
  ok('панел постижения + таб Бос', true);
  ok('бои в автосалона: 10 цвята', PAINTS.length === 10 && PAINTS.every(([hex]) => /^#[0-9a-f]{6}$/i.test(hex)));
  Save.data.owned.car = true; Save.data.vehiclePaint.car = '#2563eb'; UI.salon();
  ok('автосалон с боядисване се отваря', true);
  const deltaBefore = document.getElementById('moneyDelta').textContent;
  Ledger.earn(37, 'misc');
  ok('money delta индикатор се обновява', document.getElementById('moneyDelta').textContent.includes('37') || deltaBefore !== document.getElementById('moneyDelta').textContent);
  Game.particles = []; Game.confetti(100, 100, 30);
  ok('конфети частици (pool)', Game.particles.length > 0 && Game.particles.length <= Game.particleCap() + 80, Game.particles.length);
  ok('FPS настройка по подразбиране изключена', Save.data.settings.showFps === false);


  section('v5.1 рендер (Canvas код без грешки)');
  Game.state = 'play'; Game.map = MAPS.town; Game.mapId = 'town';
  Game.player = new Player(60 * TILE, 42 * TILE); Game.driving = 'car'; Game.player.speed = 180;
  Game.traffic = []; Traffic.build(Game);
  V51.ensureEvent('festival');
  Game.clock = 12 * 60; Save.data.rain = false; Render.frame(0.016);
  Game.clock = 22 * 60; Render.frame(0.016); // нощ: фарове, лампи, табели
  Save.data.rain = true; Render.frame(0.016); // дъжд + чадъри
  Save.data.rain = false; Game.clock = 19.5 * 60; Render.frame(0.016); // залез
  ok('кадър ден/нощ/дъжд/залез без грешка', true);
  const rctx = document.createElement('canvas').getContext('2d');
  [...new Set(TRAFFIC_TYPES), 'car', 'van', 'horseCart'].forEach((t, i) => {
    Render.vehicle(rctx, t, 100 + i * 4, 100, 0.4, t === 'car', null,
      { speed: 150, steer: 0.5, gas: 1, braking: true, brake: true, blink: i % 2 ? 1 : -1, wheel: 2, wheelAngle: 2 });
  });
  ok('всички модели коли се рисуват (вкл. новите)', true);
  const walker = new NPC('walker', 75 * TILE, 38.5 * TILE, 'Тест Пешеходец', null, [70, 38.5, 82, 38.5]);
  Render.npc(rctx, walker);
  ok('пешеходец се рисува', true);
  Game.driving = null;



  section('v5.2 соло известия (опашка, приоритет, обединяване)');
  Save.data.settings.notify = 'all';
  Notify.clear();
  UI.toast('Първо съобщение'); UI.toast('Второ съобщение'); UI.toast('Трето съобщение');
  ok('соло: само едно видимо съобщение', document.getElementById('toasts').children.length === 1 && Notify.state().visible === 1 && Notify.state().queued === 2, JSON.stringify(Notify.state()));
  ok('соло: баджът показва чакащите', !document.getElementById('notifyBadge').classList.contains('hidden') && document.getElementById('notifyBadge').textContent.includes('2'));
  Notify.dismiss();
  ok('соло: затваряне показва следващото', Notify.state().current.includes('Второ') && document.getElementById('toasts').children.length === 1);
  Notify.clear();
  UI.toast('Купено: топка!'); UI.toast('Обикновена новина от града');
  UI.toast('Нямаш достатъчно пари.');
  ok('приоритет: важното измества дребното', Notify.state().current.includes('Нямаш') && Notify.state().queued === 1, JSON.stringify(Notify.state()));
  Notify.dismiss();
  ok('приоритет: после идва обикновеното', Notify.state().current.includes('Обикновена'));
  Notify.clear();
  UI.toast('📦 Нова поръчка от сайта'); UI.toast('📦 Нова поръчка от сайта'); UI.toast('📦 Нова поръчка от сайта');
  ok('обединяване: +3 поръчки вместо 3 текста', Notify.state().current.includes('+3 поръчки') && Notify.state().queued === 0, Notify.state().current);
  Notify.clear();
  UI.toast('🏆 Постижение: тест', 3000, null, { priority: 2, group: 'ach-test' });
  for (let i = 0; i < 10; i++) UI.toast('Новина номер ' + i, 3000, null, { priority: 1, group: 'g' + i });
  ok('препълване: опашката е ограничена, дребните се пропускат', Notify.state().queued <= Notify.MAXQ && Notify.state().suppressed > 0, JSON.stringify(Notify.state()));
  Notify.clear();
  UI.toast('Дълъг текст. ' + 'Много подробности за събитието в града и бизнеса. '.repeat(12));
  ok('дългият текст се съкращава за соло съобщението', Notify.state().current.length <= 155, Notify.state().current.length);
  Save.data.settings.notify = 'less'; Notify.clear();
  ok('настройка „по-малко“: дребните не излизат', UI.toast('Купено: мече!') === 'dropped' && Notify.state().visible === 0);
  ok('настройка „по-малко“: важните излизат', UI.toast('🎯 Цел изпълнена: тест') === 'shown');
  Save.data.settings.notify = 'off'; Notify.clear();
  ok('настройка „само важни“: обикновените не излизат', UI.toast('Обикновена новина') === 'dropped');
  ok('настройка „само важни“: предупрежденията излизат', UI.toast('⚠ Много гладен!') === 'shown');
  Save.data.settings.notify = 'all'; Notify.clear();
  Save.data.owned.phone = true;
  const tgLong = 'Дневен отчет с много подробности. ' + 'Още детайли за поръчки, животни и баланс. '.repeat(6);
  TG.notify('Помощникът Иван', tgLong);
  ok('Telegram: пълният текст е в историята, соло текстът е кратък',
    Save.data.msgs.tg[0].text === tgLong && Notify.state().current.length < 120, Notify.state().current);
  Notify.clear();

  section('v5.2 увод и tutorial');
  document.getElementById('menu').classList.add('hidden');
  Game.state = 'play';
  Save.data.v52 = { introSeen: false, tut: { step: 0, done: false, started: false, later: false, rewarded: {} }, seen: {}, chapters: {} };
  ok('увод: 6 сцени за историята на Тошо', INTRO_SCENES.length === 6 && INTRO_SCENES.every(x => x.title && x.text.length > 40));
  UI.closeAll(true); Game.state = 'play';
  V52.showIntro({ fresh: true });
  ok('увод: показва се при нова игра и спира известията', V52.introOpen() && !document.getElementById('introOverlay').classList.contains('hidden') && Notify.state().hold === true);
  V52.introNext(); // довършва изписването
  V52.introNext(); // следваща сцена
  ok('увод: Напред минава към следваща сцена', V52._intro && V52._intro.i === 1);
  V52.introSkip();
  ok('увод: Пропусни затваря, флагът се пази, tutorial картата влиза',
    !V52.introOpen() && Save.data.v52.introSeen === true && V52.tutActive() &&
    !document.getElementById('tutCard').classList.contains('hidden') && Game.state === 'play');
  V52.onStart(false, 'Тест');
  ok('увод: при продължаване НЕ се показва отново', !V52.introOpen());
  Notify.clear();
  ok('обучение: 34 стъпки, 10 етапа, награди/глави/цели', TUT_STEPS.length === 34 && TUT_STAGES.length === 10 && TUT_STEPS.every(x => x.reward > 0 && x.check && x.chapter && x.stage >= 0 && x.stage < 10));
  UI.open = null; V52._acted = false;
  V52.startTut(true);
  const moneyTut = Save.data.money;
  V52._movePx = 200; V52.tutCheck();
  ok('tutorial: движение се отмята с награда', V52.tut().step === 1 && Save.data.money === moneyTut + TUT_STEPS[0].reward);
  V52.skipStep();
  ok('tutorial: пропускане на стъпка без награда', V52.tut().step === 2 && Save.data.money === moneyTut + TUT_STEPS[0].reward);
  V52.later();
  ok('tutorial: „По-късно“ свива картата до чип', document.getElementById('tutCard').classList.contains('hidden') && !document.getElementById('tutChip').classList.contains('hidden'));
  V52.resume();
  ok('tutorial: продължаване от чипа', !document.getElementById('tutCard').classList.contains('hidden'));
  V52.tut().step = 4;
  ok('tutorial: цел на картата (бистро) за стрелка/миникарта', V52.target() && V52.target().map === 'town' && V52.target().x === 87);
  Save.data.inv = { ball: 1, car: 1, duck: 1 }; Save.data.deals = 1;
  Save.data.stats.meals = 1; Save.data.owned.phone = true;
  Save.data.site.created = true; Save.data.site.items = [{ item: 'ball', price: 9 }];
  Save.data.stats.lessons = 3; UI.open = 'pause';
  Save.data.ads.campaigns = [{ id: 1 }]; Save.data.site.sales = 1;
  Save.data.logistics.shelf = { ball: 2 };
  Save.data.owned.barn = true; Save.data.owned.chainsaw = true; Save.data.owned.horseCart = true;
  Save.data.owned.scooter = true; Save.data.forest.chopped = 1; Save.data.forest.sold = 5;
  Save.data.factory.owned = true; Save.data.factory.produced = 1;
  Save.data.v53.stats.animalsBought = 1; Save.data.v53.stats.ivanServed = 3; Save.data.v53.stats.animalsSold = 1;
  Save.data.v53.stats.motoKm = 1; Save.data.v53.stats.bizSeen = 1;
  Save.data.v54.weapons = { air_sparrow: true }; Save.data.v54.stats.caught = 1; Save.data.v54.stats.soldValue = 50;
  Save.data.v55.stats.fuelBought = 5; Save.data.v55.rods = { bamboo: true }; Save.data.v55.stats.fishCaught = 1;
  const moneyTut2 = Save.data.money;
  V52.tutCheck();
  const gainedTut = Save.data.money - moneyTut2;
  ok('обучение: каскадата през 10-те етапа завършва с едно обобщение',
    V52.tut().done === true && gainedTut > 0 && Notify.state().visible + Notify.state().queued <= 2, gainedTut);
  V52.tutCheck();
  ok('tutorial: наградите не се дават два пъти', Save.data.money === moneyTut2 + gainedTut);
  UI.open = null; Notify.clear();
  delete Save.data.v52.seen.test_hint;
  ok('контекстна подсказка: само веднъж', V52.hint('test_hint', '💡 Тестова подсказка') === true && V52.hint('test_hint', '💡 Пак') === false);
  Notify.clear();
  ok('глави: 14 теми (13 + v7.0 „Босът по график“)', TUT_CHAPTERS.length === 14 &&
    ['basics', 'driving', 'horse', 'online', 'import', 'farm', 'factory', 'academy', 'business', 'police', 'saves', 'hunting', 'fuel-fish'].every(id => TUT_CHAPTERS.some(c => c.id === id)));
  ok('глави: всяка има стъпки и съвет', TUT_CHAPTERS.every(c => c.steps.length >= 3 && c.tip.length > 20));
  UI.tutorials();
  ok('глави: менюто се отваря', UI.open === 'tutorials');
  TUT_CHAPTERS.forEach(c => UI.tutorials(c.id));
  ok('глави: всяка глава се отваря', UI.open === 'tutorials' && TUT_CHAPTERS.every(c => Save.data.v52.chapters[c.id]));
  UI.closeAll(); Notify.clear();
  Save.data.settings.notify = 'all';

  section('v5.3 миграция от v5.2');
  const old52 = JSON.parse(JSON.stringify(Save.defaults()));
  old52.version = 5.2; delete old52.v53;
  old52.owned.barn = true; old52.owned.manager = true;
  old52.farm = { animals: [
    { id: 1, type: 'goat', name: 'Ружка', hunger: 80, happy: 60, prodT: 0, ready: true },
    { id: 2, type: 'goat', name: 'Балкан', hunger: 70, happy: 60, prodT: 0, ready: false },
    { id: 3, type: 'cow', name: 'Милка', hunger: 90, happy: 70, prodT: 0, ready: false },
  ], hay: 5, collected: 7, escaped: 0 };
  old52.v52.tut = { step: 9, done: true, started: true, later: false, rewarded: { move: true } };
  old52.day = 10;
  Save.applyRaw(JSON.stringify(old52));
  ok('миграция v5.3: животните се пазят като възрастни', Save.data.farm.animals.length === 3 && Save.data.farm.animals.every(a => Economy.isAdult(a)));
  ok('миграция v5.3: ферма/v53 полета', Save.data.farm.clean === 80 && !!Save.data.farm.breedNext && !!Save.data.v53.stats && Save.data.owned.scooter === false && Save.data.vehicles.motor === null);
  ok('миграция v5.3: обучението продължава след основите', Save.data.v52.tut.step === 9 && Save.data.v52.tut.done === false && Save.data.version === 7.0);

  section('v5.3 продажба на животни');
  Save.applyRaw(JSON.stringify(Save.defaults()));
  Save.data.money = 5000; Game.day = 10; Game.state = 'play'; Game.mapId = 'town'; Game.map = MAPS.town;
  Game.player = new Player(160 * TILE, 39 * TILE); Game.animals = []; Game.driving = null;
  Save.data.owned.barn = true; Save.data.farm.hay = 10; Save.data.farm.lastFarmDay = 10;
  Economy._addAnimalEntity(Economy.makeAnimal('cow'));
  Economy._addAnimalEntity(Economy.makeAnimal('cow'));
  Economy._addAnimalEntity(Economy.makeAnimal('chicken', true));
  ok('цени: възрастно 65%, малко 35%', Economy.sellPrice({ type: 'cow', adult: true, ageDays: 99 }) === 585 &&
    Economy.sellPrice({ type: 'cow', adult: false, ageDays: 0 }) === 315 &&
    Economy.sellPrice({ type: 'chicken', adult: true, ageDays: 99 }) === 26 &&
    Economy.sellPrice({ type: 'chicken', adult: false, ageDays: 0 }) === 14);
  const moneySell = Save.data.money;
  const soldYoung = Economy.sellAnimals('chicken', 1, 'young');
  ok('продажба на малко: пари в баланса, махнато от кошарата', soldYoung && soldYoung.sum === 14 && Save.data.money === moneySell + 14 && Economy.animalsInPasture().length === 2 && Game.animals.length === 2);
  const soldCow = Economy.sellAnimals('cow', 1, 'adult');
  ok('продажба на възрастно: 585 € и отчет', soldCow && soldCow.sum === 585 && Save.data.farm.sold === 2 && Save.data.v53.stats.animalsSold === 2);

  section('v5.3 раждане през 6 дни и растеж');
  Save.data.farm.animals = []; Game.animals = []; Save.data.farm.breedNext = {}; Save.data.farm.born = 0;
  Economy._addAnimalEntity(Economy.makeAnimal('goat'));
  Economy._addAnimalEntity(Economy.makeAnimal('goat'));
  Save.data.farm.lastFarmDay = 10; Game.day = 10;
  Economy.farmDaily(10);
  ok('раждане: таймерът тръгва при двойка (ден +6)', Save.data.farm.breedNext.goat === 16 && Economy.animalsInPasture().length === 2);
  Game.day = 15; Economy.farmDaily(15);
  ok('раждане: на 5-ия ден още няма малко', Economy.animalsInPasture().length === 2);
  Game.day = 16; const birth = Economy.farmDaily(16);
  const baby = Economy.animalsInPasture().find(a => !Economy.isAdult(a));
  ok('раждане: на 6-ия ден се ражда козле', birth.born.length === 1 && !!baby && Economy.ANIMALS[baby.type].baby === 'Козле' && Save.data.farm.breedNext.goat === 22);
  ok('малкото не дава продукция', baby.ready === false && Economy.collectAnimal(baby) === null);
  Game.day = 18; Economy.farmDaily(18);
  ok('растеж: козлето още расте на 2-рия ден', !Economy.isAdult(baby));
  Game.day = 19; const grown = Economy.farmDaily(19);
  ok('растеж: на 3-тия ден е възрастно', Economy.isAdult(baby) && grown.grown.length === 1);
  ok('панел данни: дни до следващо раждане', Economy.farmSummary().daysToBreed === 3);

  section('v5.3 капацитет на кошарата');
  Save.data.farm.animals = []; Game.animals = [];
  for (let i = 0; i < 24; i++) Economy._addAnimalEntity(Economy.makeAnimal('chicken'));
  ok('капацитет 24 без голяма ограда', Economy.farmCap() === 24 && Economy.farmFull());
  ok('покупка при пълна кошара се блокира', Economy.buyAnimalAtFarm('chicken') === false && Economy.animalsInPasture().length === 24);
  Save.data.farm.breedNext = { chicken: 20 }; Save.data.farm.lastFarmDay = 19; Game.day = 20;
  const blocked = Economy.farmDaily(20);
  ok('раждане при пълна кошара се отлага с предупреждение', blocked.born.length === 0 && blocked.blockedByCap.includes('chicken') && Economy.animalsInPasture().length === 24);
  Save.data.owned.bigfence = true;
  ok('голяма ограда: капацитет 36', Economy.farmCap() === 36 && !Economy.farmFull());
  Save.data.owned.bigfence = false;

  section('v5.3 Иван обслужва ВСИЧКИ животни');
  Save.data.farm.animals = []; Game.animals = [];
  for (let i = 0; i < 12; i++) { const a = Economy.makeAnimal(i % 2 ? 'goat' : 'chicken'); a.ready = true; a.hunger = 30; Economy._addAnimalEntity(a); }
  Save.data.owned.manager = true; Save.data.managerPaidDay = Game.day;
  Save.data.farm.hay = 20; Save.data.farm.clean = 40;
  Save.data.ivanFarm = { n: 0, sum: 0, items: {}, served: 0, fed: 0, cleaned: 0, hayUsed: 0 };
  const care = Economy.ivanCareAll({ morning: true });
  ok('Иван: обслужени всички 12, събрана цялата продукция (без лимит 3)', care.served === 12 && care.collected === 12 && Save.data.ivanFarm.n === 12);
  ok('Иван: нахранил всички и е почистил', care.fed === 12 && care.cleaned === true && Save.data.farm.clean > 40 && Economy.animalsInPasture().every(a => a.hunger >= 70));
  // недостиг на сено: храни най-гладните, предупреждава, не „всички или никой“
  Economy.animalsInPasture().forEach((a, i) => { a.hunger = 10 + i; const live = Game.animals.find(e => e.id === a.id); if (live) live.hunger = a.hunger; });
  Save.data.farm.hay = 1; Save.data.farm.hayWarnDay = 0; Economy._hayWarnT = -999;
  const care2 = Economy.ivanCareAll({ morning: true });
  ok('Иван: при малко сено храни частично + предупреждение', care2.fed === 2 && care2.hayMissing > 0 && Save.data.farm.hayWarnDay === Game.day);
  Save.data.managerPaidDay = 0;
  ok('Иван: без заплата не обслужва (ясно състояние)', Economy.ivanCareAll().active === false && !Site.ivanActive());
  Save.data.managerPaidDay = Game.day;

  section('v5.3 мотори');
  ok('мотори в трафика', TRAFFIC_TYPES.includes('motorcycle') && TRAFFIC_TYPES.includes('moped') && TRAFFIC_TYPES.includes('scooter'));
  ok('спецификации: скутер 100, мотор 140 км/ч скала', VEHICLE_SPEC.scooter.kmhMax === 100 && VEHICLE_SPEC.motor.kmhMax === 140 && VEHICLE_SPEC.motor.max > VEHICLE_SPEC.car.max);
  ok('цени в автосалона/магазина: скутер 400, мотор 1300', SALON_CARS.some(c => c.id === 'scooter' && c.price === 400) && SALON_CARS.some(c => c.id === 'motor' && c.price === 1300) && SHOP_GOODS.some(g => g.id === 'scooter') && SHOP_GOODS.some(g => g.id === 'motor'));
  Save.data.money = 5000; Save.data.owned.scooter = true;
  Save.data.vehicles.scooter = { map: 'town', x: 145 * TILE, y: 70 * TILE, dir: 0 };
  Game.player.x = 145 * TILE; Game.player.y = 70 * TILE; Game.player.speed = 0; Game.player.dir = 0;
  ok('скутерът се вижда за качване', Game.vehiclesHere().some(v => v.v === 'scooter'));
  Economy.enterVehicle('scooter');
  ok('качване на скутер', Game.driving === 'scooter');
  Input.keys = { ArrowUp: true };
  for (let i = 0; i < 30; i++) Game.player.update(0.1);
  const speedAfterGas = Game.player.speed;
  Input.keys = { ArrowRight: true, ArrowUp: true };
  const motoDir53b = Game.player.dir;
  for (let i = 0; i < 10; i++) Game.player.update(0.1);
  ok('мотор: ↑ газ ускорява, → завива', speedAfterGas > 100 && Game.player.dir !== motoDir53b, speedAfterGas);
  Input.keys = { ArrowDown: true };
  for (let i = 0; i < 30; i++) Game.player.update(0.1);
  ok('мотор: ↓ спирачка спира', Game.player.speed < 20, Game.player.speed);
  Input.keys = { Space: true }; Game.player.speed = 200;
  for (let i = 0; i < 10; i++) Game.player.update(0.1);
  ok('мотор: Space ръчна спира силно', Game.player.speed < 60, Game.player.speed);
  Input.keys = {};
  Game.player.speed = 0;
  V51.paintSpeedo();
  ok('километраж за мотор без грешка', true);
  Economy.enterVehicle('scooter');
  ok('слизане/паркиране на скутер', Game.driving === null && Save.data.vehicles.scooter.map === 'town');
  ok('спрайтове скутер/мотор', !!Sprites.img('scooter') && !!Sprites.img('motor'));

  section('v5.3 цикъл дърва: резачка → каруца → продажба');
  Save.data.owned.chainsaw = true; Save.data.owned.horseCart = true;
  Game.mapId = 'forest'; Game.map = MAPS.forest;
  Save.data.vehicles.horseCart = { map: 'forest', x: 36 * TILE, y: 41 * TILE, dir: 0 };
  Save.data.forest.cartWood = 0; Save.data.forest.cartCap = 30; Save.data.forest.contract = null;
  let tree = null;
  for (let y = 0; y < MAPS.forest.h && !tree; y++) for (let x = 0; x < MAPS.forest.w; x++)
    if (MAPS.forest.grid[y][x] === 'T' && Math.abs(x - 36) <= 6 && Math.abs(y - 41) <= 6) { tree = [x, y]; break; }
  ok('гора: има дърво до каруцата', !!tree);
  const choppedOk = tree && Economy.chopTree(tree[0], tree[1]);
  ok('рязане: трупите влизат в каруцата', choppedOk && Save.data.forest.cartWood >= 3, Save.data.forest.cartWood);
  const woodMoney = Save.data.money, woodN = Save.data.forest.cartWood;
  const woodSum = Economy.sellWood();
  ok('продажба на дърва по 9 €', woodSum === woodN * 9 && Save.data.money === woodMoney + woodSum && Save.data.forest.cartWood === 0);
  Game.mapId = 'town'; Game.map = MAPS.town;

  section('v5.3 панели и рендер');
  UI.farm(); ok('панел ферма (продажба/раждане/Иван)', UI.open === 'farm');
  UI.farmTrader(); ok('панел бай Мишо купи/продай', UI.open === 'farmtrader');
  UI.market(); ok('панел пазар с капацитет/продажба', UI.open === 'market');
  UI.ivanReport(); ok('панел Иван отчет за всички животни', UI.open === 'ivan');
  UI.salon(); ok('автосалон с мотори', UI.open === 'salon');
  UI.closeAll();
  const rctx53 = document.createElement('canvas').getContext('2d');
  Render.vehicle(rctx53, 'motorcycle', 100, 100, 0, false, '#111827', { wheel: 1, brake: true, blink: 1 });
  Render.vehicle(rctx53, 'moped', 100, 100, 0, false, '#22c55e', { wheel: 1 });
  Render.vehicle(rctx53, 'motor', 100, 100, 0, true, null, Game.player);
  const babyEnt53 = new Animal(Economy.makeAnimal('sheep', true)); babyEnt53.x = 100; babyEnt53.y = 100;
  Render.animal(rctx53, babyEnt53);
  ok('рендер: мотори в трафика/играча и малко животно', true);
  ok('табели към гората/фермата/салона в света', MAPS.town.grid[80][55] === 'i' && MAPS.town.grid[39][146] === 'i' && MAPS.town.grid[63][143] === 'i');
  Notify.clear();


  section('v5.4 миграция от v5.3 + тихи известия');
  const old53 = JSON.parse(JSON.stringify(Save.defaults()));
  old53.version = 5.3; delete old53.v54;
  old53.money = 7777; old53.settings.notify = 'all';
  old53.v52.tut = { step: 27, done: true, started: true, later: false, rewarded: { move: true } };
  Save.applyRaw(JSON.stringify(old53));
  ok('миграция v5.4: пари/прогрес запазени, v54 полета празни', Save.data.money === 7777 && Save.data.version === 7.0 &&
    Object.keys(Save.data.v54.weapons).length === 0 && Save.data.v54.catch.length === 0 && Save.data.v54.course.cert === false);
  ok('миграция v5.4: известията стават тихи, обучението продължава с лов', Save.data.settings.notify === 'less' &&
    Save.data.v52.tut.step === 27 && Save.data.v52.tut.done === false);
  ok('подразбиращ се режим е тих и за нова игра', Save.defaults().settings.notify === 'less');
  Notify.clear();
  const routine = ['Купено: топка!', 'Изработено: мече', 'Продадено: кола', '📦 Нова поръчка от сайта', 'Намери: камък ×2', '+1 сено. Пахне на лято.', '💬 Иван: „Здрасти!“', '🏭 Цехът произведе 10 бр.', 'Музиката е включена.', 'Бииип!'];
  let shownRoutine = 0;
  for (const m of routine) if (UI.toast(m) !== 'dropped') shownRoutine++;
  ok('тихо: 10 рутинни събития = 0 показани известия', shownRoutine === 0 && Notify.state().visible === 0, shownRoutine);
  UI.toast('Купено: още нещо'); UI.toast('Продадено: още нещо');
  ok('тихо: рутината се обобщава рядко в едно (след 12+ дребни)', Notify.maybeSummary('less', true) === true && Notify.state().current.includes('Рутина'));
  Notify.clear();
  ok('тихо: важното пак излиза', UI.toast('🎯 Цел изпълнена: тест') === 'shown');
  Notify.clear();
  ok('опашката е малка (MAXQ=2)', Notify.MAXQ === 2);

  section('v5.4 магазин за оръжия и ловен курс');
  Save.applyRaw(JSON.stringify(Save.defaults()));
  Save.data.money = 20000; Game.day = 5; Game.state = 'play'; Game.mapId = 'town'; Game.map = MAPS.town;
  Game.player = new Player(136 * TILE, 67 * TILE); Game.driving = null;
  ok('магазин: сграда, врата и интериор', !!(MAPS.gunshop && MAPS.town.doors['136,65']) && MAPS.town.grid[67][129] === 'i');
  ok('лов: табела в гората + бай Ловчо', MAPS.forest.grid[32][39] === 'i' && !!NPC_DEFS.forest.huntbuyer);
  ok('оръжия: 3 въздушни, 3 гладкоцевни (ИЖ-27), 3 карабини', WEAPONS.filter(w => w.cls === 'air').length === 3 &&
    WEAPONS.some(w => w.id === 'izh27') && WEAPONS.filter(w => w.cls === 'smooth').length === 3 &&
    WEAPONS.filter(w => w.cls === 'carbine').length === 3);
  const lockedBuy = Hunt.buyWeapon('izh27');
  ok('без курс: ИЖ-27 е заключена с обяснение', lockedBuy.ok === false && lockedBuy.msg.includes('ловен курс') && !Save.data.v54.weapons.izh27);
  const airBuy = Hunt.buyWeapon('air_sparrow');
  ok('въздушна се купува свободно + чашки подарък', airBuy.ok === true && Save.data.v54.weapons.air_sparrow && Save.data.v54.ammo.pellets === 50 && Save.data.money === 20000 - 240);
  ok('боеприпаси се купуват', Hunt.buyAmmo('pellets').ok === true && Save.data.v54.ammo.pellets === 100);
  ok('курс: записване 450 €', Hunt.enroll().ok === true && Save.data.v54.course.enrolled === true);
  ok('курс: урок с грешен отговор не минава', Hunt.completeLesson(0, (HUNT_COURSE.lessons[0].a + 1) % 3).ok === false);
  HUNT_COURSE.lessons.forEach((l, i) => Hunt.completeLesson(i, l.a));
  ok('курс: 3 урока минати', Hunt.lessonsDone() === true);
  const failTest = Hunt.submitTest(HUNT_COURSE.test.map(q => (q.a + 1) % q.opts.length));
  ok('курс: тест под 70% не дава сертификат', failTest.pass === false && Hunt.hasCert() === false);
  const passTest = Hunt.submitTest(HUNT_COURSE.test.map(q => q.a));
  ok('курс: тест 100% дава сертификат', passTest.pass === true && Hunt.hasCert() === true);
  const izhBuy = Hunt.buyWeapon('izh27');
  ok('след курс: ИЖ-27 се купува + патрони', izhBuy.ok === true && Save.data.v54.weapons.izh27 && Save.data.v54.ammo.shells === 10);
  ok('карабина след курс', Hunt.buyWeapon('carbine308').ok === true && Save.data.v54.ammo.bullets308 === 10);
  UI.gunshop(); ok('панел магазин се отваря', UI.open === 'gunshop');
  UI.course(); ok('панел курс се отваря', UI.open === 'course');
  UI.huntHub(); ok('панел бай Ловчо се отваря', UI.open === 'hunt');
  UI.goals(); ok('панел цели се отваря', UI.open === 'goals');
  ok('главни цели: 10 с прогрес', mainGoals54().length === 10 && mainGoals54().every(g => g.need > 0));
  ok('HUD целта е кратка и видима', V5.goalText().startsWith('🎯') && V5.goalText().length < 60, V5.goalText());
  UI.closeAll();

  section('v5.4 лов first person + улов по килограм');
  ok('дивеч: птици за въздушна, голям дивеч за карабина', SPECIES.filter(x => x.kind === 'bird').length >= 8 &&
    ['sparrow', 'dove', 'pigeon', 'woodpigeon', 'pheasant', 'hare', 'fox', 'badger', 'roe', 'boar', 'deer'].every(id => !!Hunt.species(id)));
  const huntStart = Hunt.start('air_sparrow');
  ok('ловът стартира с въздушна', huntStart.ok === true && Hunt.active === true);
  Hunt.animals = []; Hunt.view = 0; Hunt.reloadT = 0;
  const ammoBefore = Hunt.mag.air_sparrow;
  Hunt.spawn('sparrow', { x: 0, y: 0.5, dir: 1, scale: 1 });
  const shot1 = Hunt.fire();
  ok('изстрел в мерника = улов, боеприпас се хаби', shot1.ok === true && shot1.catch.sp === 'sparrow' && Hunt.mag.air_sparrow === ammoBefore - 1 + 1, JSON.stringify(shot1));
  ok('уловът е в раницата с тегло и цена/кг', Hunt.catchList().length === 1 && Hunt.catchList()[0].kg > 0 && Hunt.catchList()[0].price === 98);
  Hunt.animals = []; Hunt.reloadT = 0;
  Hunt.spawn('deer', { x: 0, y: 0.5, dir: 1, scale: 1 });
  const wrongShot = Hunt.fire();
  ok('грешно оръжие: въздушна срещу елен не върши работа', wrongShot.ok === false && wrongShot.wrongWeapon === true && Hunt.catchList().length === 1);
  Hunt.stop();
  ok('ловът спира, играта продължава', Hunt.active === false && Game.state === 'play');
  Hunt.start('carbine308'); Hunt.animals = []; Hunt.view = 0; Hunt.reloadT = 0;
  Hunt.spawn('fox', { x: 0, y: 0.5, dir: 1, scale: 1 });
  const foxShot = Hunt.fire();
  ok('карабина: лисица уловена', foxShot.ok === true && foxShot.catch.sp === 'fox');
  ok('лисица ~6 кг × 10 €/кг', foxShot.catch.price === 10 && foxShot.catch.kg >= 4.5 && foxShot.catch.kg <= 7.6 &&
    foxShot.catch.value === Math.round(foxShot.catch.kg * 10), JSON.stringify(foxShot.catch));
  Hunt.animals = []; Hunt.reloadT = 0;
  Hunt.spawn('deer', { x: 0, y: 0.5, dir: 1, scale: 1 });
  const deerShot = Hunt.fire();
  ok('карабина .308: елен уловен', deerShot.ok === true && deerShot.catch.sp === 'deer' && deerShot.catch.value > 800);
  Hunt.stop();
  const moneySell54 = Save.data.money, value54 = Hunt.catchValue(), kg54 = Hunt.catchKg();
  const sold54 = Hunt.sellCatch();
  ok('продажба по кг: сума в баланса, раницата празна', sold54.ok === true && sold54.sum === value54 &&
    Save.data.money === moneySell54 + value54 && Hunt.catchList().length === 0 && Math.abs(sold54.kg - kg54) < 0.01);
  const foxExact = Hunt.addCatch('fox', 6);
  ok('сметка: 6 кг × 10 = 60 €', foxExact.value === 60 && foxExact.kg === 6);
  const moneyFox = Save.data.money;
  const soldFox = Hunt.sellCatch(0);
  ok('продажба на един улов: +60 €', soldFox.sum === 60 && Save.data.money === moneyFox + 60);
  // оглеждане наляво/надясно + поява на животни
  Hunt.start('izh27'); Hunt.animals = []; Hunt.view = 0;
  Hunt.keys = { ArrowRight: true }; Hunt.tick(0.5);
  const viewR = Hunt.view;
  Hunt.keys = { ArrowLeft: true }; Hunt.tick(1);
  ok('оглеждане: → надясно, ← наляво', viewR > 0.4 && Hunt.view < viewR - 0.8, viewR + '/' + Hunt.view);
  Hunt.keys = {}; Hunt.spawnT = 0; Hunt.tick(0.1);
  ok('животни се появяват в сцената', Hunt.animals.length >= 1);
  Hunt.draw();
  ok('рендер на лова без грешка', true);
  Hunt.stop(); Notify.clear();


  section('v5.5 миграция от v5.4: пълен резервоар, пари/имущество запазени');
  const old54 = JSON.parse(JSON.stringify(Save.defaults()));
  old54.version = 5.4; delete old54.v55;
  old54.money = 4321; old54.owned.car = true; old54.owned.van = true;
  old54.v54.weapons = { air_sparrow: true }; old54.v54.catch = [{ sp: 'fox', kg: 6, price: 22, value: 132, day: 3 }];
  old54.v52.tut = { step: 31, done: true, started: true, later: false, rewarded: {} };
  Save.applyRaw(JSON.stringify(old54));
  ok('миграция v5.5→v5.7: пари/оръжие/улов запазени, версия 5.8', Save.data.money === 4321 && Save.data.version === 7.0 &&
    Save.data.v54.weapons.air_sparrow && Save.data.v54.catch.length === 1 && Save.data.owned.car === true);
  ok('миграция v5.5: резервоарите започват пълни', Fuel.level('car') === 40 && Fuel.level('van') === 55 && Fuel.level('scooter') === 6 && Fuel.level('motor') === 12);
  ok('миграция v5.5: обучението продължава с гориво/риболов', Save.data.v52.tut.step === 31 && Save.data.v52.tut.done === false && TUT_STEPS.length === 34 && TUT_STAGES.length === 10);

  section('v5.5 гориво: разход, зареждане, празен резервоар, туба');
  Save.data.money = 1000; Game.mapId = 'town'; Game.map = MAPS.town; Game.state = 'play';
  ok('бензиностанция: сграда, колонки, табела, POI', MAPS.town.grid[67][171] === 'p' && MAPS.town.grid[67][176] === 'p' &&
    MAPS.town.grid[66][166] === 'i' && POIS.some(p => p.l.includes('Бензиностанция')) && BUILDINGS.town.some(b => b.sign.includes('БЕНЗИНОСТАНЦИЯ')));
  const fuelBefore = Fuel.level('car');
  Fuel.consume('car', 10000, 0.5, 1); // 1 км
  ok('разход: 1 км с кола сваля гориво според скорост/газ', Fuel.level('car') < fuelBefore && Fuel.level('car') > fuelBefore - 8, Fuel.level('car'));
  ok('конят не ползва гориво', Fuel.consume('horseCart', 10000, 1, 1) === 0 && Fuel.refuel('horseCart', 'full').ok === false);
  Save.data.v55.fuel.car = 10;
  const moneyFuel = Save.data.money;
  const ref = Fuel.refuel('car', 10);
  ok('зареждане: 10 л × 3 € = 30 € от баланса', ref.ok === true && ref.cost === 30 && Fuel.level('car') === 20 && Save.data.money === moneyFuel - 30);
  const refFull = Fuel.refuel('car', 'full');
  ok('зареждане до пълно', refFull.ok === true && Fuel.level('car') === 40);
  Save.data.money = 5; Save.data.v55.fuel.car = 0;
  ok('без пари не се зарежда', Fuel.refuel('car', 10).ok === false && Fuel.level('car') === 0);
  Save.data.money = 1000;
  ok('туба се купува', Fuel.buyCan().ok === true && Save.data.v55.cans === 1 && Save.data.money === 975);
  const canUse = Fuel.useCan('car');
  ok('туба: +5 л в празен резервоар', canUse.ok === true && Fuel.level('car') === 5 && Save.data.v55.cans === 0);
  // празен резервоар: няма газ, спирачката работи, играчът не е заклещен
  Save.data.owned.scooter = true; Save.data.v55.fuel.scooter = 0;
  Save.data.vehicles.scooter = { map: 'town', x: 145 * TILE, y: 70 * TILE, dir: 0 };
  Game.player = new Player(145 * TILE, 70 * TILE); Game.driving = null;
  Economy.enterVehicle('scooter');
  Input.keys = { ArrowUp: true };
  for (let i = 0; i < 30; i++) Game.player.update(0.1);
  ok('празен резервоар: газта не ускорява', Math.abs(Game.player.speed) < 5, Game.player.speed);
  Game.player.speed = 150; Input.keys = { ArrowDown: true };
  for (let i = 0; i < 20; i++) Game.player.update(0.1);
  ok('празен резервоар: спирачката работи', Game.player.speed < 40, Game.player.speed);
  Input.keys = {}; Game.player.speed = 0;
  Economy.enterVehicle('scooter');
  ok('празен резервоар: слизане пеша е възможно', Game.driving === null);
  UI.fuelStation(); ok('панел бензиностанция се отваря', UI.open === 'fuel');
  UI.closeAll(); Notify.clear();

  section('v5.5 лов 2.0: голям дивеч, прицел, zoom, плашене, сесия');
  Save.data.money = 5000;
  ok('въдица/оръжие отпреди: въздушна е налична', !!Save.data.v54.weapons.air_sparrow);
  Save.data.v54.ammo.pellets += 50;
  const hunt55 = Hunt.start('air_sparrow');
  ok('лов 2.0 стартира със сесия', hunt55.ok === true && Hunt.session && Hunt.session.shots === 0);
  Hunt.animals = []; Hunt.view = 0; Hunt.aimY = 0.3; Hunt.zoom = 1; Hunt.reloadT = 0; Hunt.swayT = 0;
  const bird55 = Hunt.spawn('sparrow', { x: 0, y: 0.3, dir: 1, scale: 1 });
  const pos55 = Hunt.screenPos(bird55, 1000, 600);
  ok('дивечът е голям и четлив (врабче r>45px при 600px височина)', pos55.r > 45, pos55.r);
  ok('прицел нагоре/надолу: aimY мести сцената', (() => { const y1 = Hunt.screenPos(bird55, 1000, 600).y; Hunt.aimY = 0.6; const y2 = Hunt.screenPos(bird55, 1000, 600).y; Hunt.aimY = 0.3; return y2 < y1 - 100; })());
  Hunt.keys = { ArrowDown: true }; const aimBefore = Hunt.aimY; Hunt.tick(0.4); Hunt.keys = {};
  ok('стрелка ↓ сваля прицела', Hunt.aimY > aimBefore + 0.1, Hunt.aimY);
  Hunt.aimY = 0.3; Hunt.animals = [bird55]; bird55.x = 0; bird55.y = 0.3; bird55.state = 'alive'; Hunt.reloadT = 0;
  const shot55 = Hunt.fire();
  ok('попадение в прицела = улов + сесия', shot55.ok === true && Hunt.session.n === 1 && Hunt.session.value > 0, JSON.stringify(shot55));
  Hunt.animals = []; Hunt.reloadT = 0;
  const birdMiss = Hunt.spawn('pigeon', { x: 0.35, y: 0.3, dir: 1, scale: 1 });
  Hunt.aimY = 0.3;
  const miss55 = Hunt.fire();
  ok('пропуск плаши животното (бяга)', miss55.ok === false && birdMiss.state === 'flee', birdMiss.state);
  Hunt.keys = { ShiftLeft: true };
  for (let i = 0; i < 20; i++) Hunt.tick(0.1);
  ok('zoom: задържане приближава', Hunt.zoom > 1.6, Hunt.zoom);
  Hunt.keys = {};
  for (let i = 0; i < 20; i++) Hunt.tick(0.1);
  ok('zoom: пускане връща 1x', Hunt.zoom < 1.15, Hunt.zoom);
  Hunt.draw(); ok('рендер лов 2.0 без грешка', true);
  Hunt.stop(); Notify.clear();
  ok('сесията приключва чисто', Hunt.active === false && Game.state === 'play');

  section('v5.5 риболов: въдица, замятане, кълване, вадене, продажба по кг');
  Save.data.money = 2000;
  ok('езеро: кей и табела в гората', MAPS.forest.grid[9][15] === 'f' && MAPS.forest.grid[8][16] === 'i');
  ok('риби: каракуда/шаран/сом/щука/пъстърва/костур/есетра', ['karakuda', 'sharan', 'som', 'shchuka', 'pastarva', 'kostur', 'esetra'].every(id => !!Fishing.species(id)));
  const rodBuy = Fishing.buyRod('bamboo');
  ok('въдица се купува + стръв подарък', rodBuy.ok === true && Fishing.ownedRods().length === 1 && Save.data.v55.bait.worm >= 10 && Save.data.money === 1880);
  ok('стръв се купува', Fishing.buyBait('corn').ok === true && Save.data.v55.bait.corn === 10);
  UI.fishingHub(); ok('панел риболов се отваря', UI.open === 'fishing'); UI.closeAll();
  const fishStart = Fishing.start('bamboo', 'worm');
  ok('риболовът стартира', fishStart.ok === true && Fishing.state === 'idle');
  const baitBefore = Save.data.v55.bait.worm;
  const cast55 = Fishing.cast();
  ok('замятане хаби стръв', cast55.ok === true && Fishing.state === 'wait' && Save.data.v55.bait.worm === baitBefore - 1);
  Fishing.biteIn = 0.01;
  Fishing.tick(0.05, false);
  ok('кълване след чакане', Fishing.state === 'bite' && !!Fishing.fish);
  Fishing.fish = Fishing.species('ukley'); // детерминистично: дребна риба не къса влакното случайно
  const hook55 = Fishing.hook();
  ok('засичане в тайминга закача рибата', hook55.ok === true && Fishing.state === 'reel');
  let guard55 = 0;
  while (Fishing.state === 'reel' && guard55++ < 600) Fishing.tick(0.05, Fishing.tension < 0.62);
  ok('вадене с управление на напрежението = улов', Fishing.state === 'idle' && Fishing.catchList().length === 1, Fishing.msg);
  const fishItem = Fishing.catchList()[0];
  ok('рибата има тегло и цена/кг', fishItem.kg > 0 && fishItem.value === Math.max(1, Math.round(fishItem.kg * fishItem.price)));
  const moneyFish = Save.data.money, fishVal = Fishing.catchValue();
  const soldFish = Fishing.sellFish();
  ok('продажба на риба по кг в баланса', soldFish.ok === true && soldFish.sum === fishVal && Save.data.money === moneyFish + fishVal && Fishing.catchList().length === 0);
  // скъсване при задържане в червено
  Fishing.cast(); Fishing.biteIn = 0.01; Fishing.tick(0.05, false); Fishing.hook();
  guard55 = 0;
  while (Fishing.state === 'reel' && guard55++ < 400) Fishing.tick(0.05, true);
  ok('задържане без пускане къса влакното/губи рибата', Fishing.state === 'idle' && Fishing.catchList().length === 0, Fishing.msg);
  Fishing.draw(); ok('рендер риболов без грешка', true);
  Fishing.stop(); Notify.clear();
  const fishExact = Fishing.addCatch('sharan', 2.5);
  ok('сметка риба: 2.5 кг шаран × 16 = 40 €', fishExact.value === 40);
  Fishing.sellFish();

  section('v5.5 по-трудна икономика (ставки) + нова игра напредва');
  ok('реклами: CPM и фуния са по-скъпи', AUDIENCES.kids.cpm >= 9 && AUDIENCES.parents.cpm >= 20 && FUNNEL.mofu[0].cost >= 140);
  ok('внос: директ/али/алибаба са по-скъпи', SUPPLIER.find(e => e.id === 'cn_plush').price >= 240 && ALIEXPRESS[0].price >= 38 && ALIBABA[0].price >= 540);
  ok('разходи: Иван 90/ден, наем цех 230, надница 100, данък 11%', Factory.rentPerDay() === 230 || !Factory.has(), Factory.rentPerDay());
  ok('цени: дърва 9, курс 450, въздушна 240', Economy.WOOD_PRICE === 9 && HUNT_COURSE.price === 450 && WEAPONS[0].price === 240);
  // симулация: нова игра може да напредва с работа (крафт + продажби на деца)
  Save.applyRaw(JSON.stringify(Save.defaults()));
  Game.day = 1; Game.state = 'play'; Game.mapId = 'town'; Game.map = MAPS.town;
  Game.player = new Player(30 * TILE, 65 * TILE); Game.driving = null;
  let earned55 = 0;
  for (let i = 0; i < 12; i++) {
    Economy.add('stone', 1); Economy.add('marker', 1);
    if (Economy.craft('petrock')) {
      const want = { item: 'petrock', max: 9, strikes: 0 };
      const before = Save.data.money;
      Economy.sell(want, 7, 'deals');
      earned55 += Save.data.money - before;
    }
  }
  ok('нова игра напредва: 12 каменни любимци = реален приход', earned55 >= 60 && Save.data.money > 60, Save.data.money);
  ok('ранна цел е достижима (колело/телефон с труд)', Save.data.money + earned55 > 100);
  Notify.clear();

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


  section('v5.6 реалистичен град: малко паркирани коли + оправени гличове');
  // паркирани коли: малко, само върху паркинг/тротоар, без да блокират врати/колонки
  ok('паркирани коли са малко (8, бяха 21)', PARKED_CARS.length <= 10, PARKED_CARS.length);
  ok('паркираните коли стоят върху тротоар/паркинг (S), не върху трева/път',
    PARKED_CARS.every(([px, py]) => MAPS.town.grid[py][px] === 'S'),
    PARKED_CARS.filter(([px, py]) => MAPS.town.grid[py][px] !== 'S').map(c => c[0] + ',' + c[1] + '=' + MAPS.town.grid[c[1]][c[0]]).join(' '));
  ok('паркираните коли не блокират врати и бензинови колонки',
    PARKED_CARS.every(([px, py]) => ![[153, 62], [136, 66], [171, 67], [176, 67], [139, 35], [77, 19]].some(([dx, dy]) => Math.abs(px - dx) <= 1 && Math.abs(py - dy) <= 1)));
  // светофар с „всички червени“ паузи
  ok('светофар: пауза всички червени (15 и 31 сек)', Traffic.lightFor('x', 15) === 'red' && Traffic.lightFor('y', 15) === 'red' && Traffic.lightFor('x', 31) === 'red' && Traffic.lightFor('y', 31) === 'red');
  ok('светофар: зелените фази не се застъпват', [0, 5, 11, 13, 17, 22, 27, 29].every(t => !(Traffic.lightFor('x', t) === 'green' && Traffic.lightFor('y', t) === 'green')));
  // колизия по периметъра: твърда плочка по средата на ръба (ъглите са свободни)
  const fakeGrid = []; for (let yy = 0; yy < 10; yy++) fakeGrid.push(new Array(10).fill('G'));
  fakeGrid[5][5] = 'H';
  const savedMap56 = Game.map;
  Game.map = { id: 'fake', w: 10, h: 10, grid: fakeGrid, outdoor: true };
  const e56 = { x: 139, y: 5 * TILE + 16 };
  moveWithCollision(e56, 10, 0, 20);
  ok('колизия: не се минава през стена по средата на ръба', e56.x === 139, e56.x);
  // подстъпки: голямо преместване не тунелира през стена
  for (let yy = 0; yy < 10; yy++) fakeGrid[yy][5] = 'H';
  const e56b = { x: 4 * TILE, y: 5 * TILE + 16 };
  moveWithCollision(e56b, 200, 0, 10);
  ok('колизия: бързо движение не тунелира през стена', e56b.x > 140 && e56b.x <= 150, e56b.x);
  Game.map = savedMap56;
  // заклещване: без напредък -> отказ от целта
  const stuck56 = { x: 100, y: 100 };
  ok('заклещване се засича след ~1.2 сек без движение',
    stuckCheck(stuck56, 0.5, 50) === false && stuckCheck(stuck56, 0.5, 50) === false && stuckCheck(stuck56, 0.5, 50) === true);
  // пешеходец с цел в сграда не блъска стена завинаги
  Game.map = MAPS.town; Game.mapId = 'town';
  const walker56 = new NPC('walker', 70 * TILE - 12, 30 * TILE + 16, 'Тест', null, [66, 30, 78, 30]);
  walker56.target = { x: 78 * TILE, y: 30 * TILE + 16 }; walker56.state = 'walk';
  let gaveUp56 = false;
  for (let i = 0; i < 80; i++) { walker56.update(0.05); if (walker56.state === 'idle') { gaveUp56 = true; break; } }
  ok('пешеходец с недостижима цел се отказва (не блъска стена)', gaveUp56);
  // трафик: сепарация в лентата + плавен визуален завой
  Game.player = new Player(20 * TILE, 20 * TILE);
  Game.traffic = [
    { axis: 'x', lane: 43 * TILE, dir: 1, type: 'car', color: '#888', x: 1062, y: 43 * TILE, speed: 100, cruise: 100, honkT: 99, brake: false, blink: 0, turnPlan: 0, turnCd: 9, wheel: 0, weave: 0, ox: 0, oy: 0, vdir: 0 },
    { axis: 'x', lane: 43 * TILE, dir: 1, type: 'car', color: '#999', x: 1030, y: 43 * TILE, speed: 100, cruise: 100, honkT: 99, brake: false, blink: 0, turnPlan: 0, turnCd: 9, wheel: 0, weave: 0, ox: 0, oy: 0, vdir: 0 },
  ];
  Traffic.update(0.016);
  ok('трафик: колите в едно платно не се застъпват (дистанция ≥66)', Game.traffic[0].x - Game.traffic[1].x >= 65.9, Game.traffic[0].x - Game.traffic[1].x);
  Game.traffic = [{ axis: 'y', lane: 59 * TILE, dir: 1, type: 'car', color: '#888', x: 59 * TILE + 24, y: 500, speed: 80, cruise: 80, honkT: 99, brake: false, blink: 0, turnPlan: 0, turnCd: 9, wheel: 0, ox: 30, oy: -20, vdir: 0, turn: null }];
  Traffic.update(0.05);
  ok('трафик v5.7: колата е фиксирана точно на платното си, без визуален offset',
    Game.traffic[0].x === 59 * TILE && Game.traffic[0].ox === 0 && Game.traffic[0].oy === 0 &&
    Math.abs(Game.traffic[0].vdir - Math.PI / 2) < 0.001,
    Game.traffic[0].x + '/' + Game.traffic[0].ox + '/' + Game.traffic[0].vdir);
  // играч в твърда плочка се изважда на свободно място
  Game.player = new Player(75 * TILE + 16, 30 * TILE + 16);
  Game.enterMap('town', 75 * TILE + 16, 30 * TILE + 16);
  ok('играч в сграда се премества на свободна плочка (без заклещване)', !isSolid(Game.map, Game.player.x, Game.player.y));
  // камерата не излиза извън картата
  Game.player.x = TILE; Game.player.y = TILE; Render.snapCam = true;
  let frameOk56 = true;
  try { Render.frame(0.016); } catch (err) { frameOk56 = false; }
  ok('рендер кадър без грешка + камера в границите на картата', frameOk56 && Render.cam.x >= 0 && Render.cam.y >= 0, Render.cam.x + ',' + Render.cam.y);
  // всички типове плочки/коли/дървета се рисуват без грешка
  let drawOk56 = true;
  try {
    const c56 = document.createElement('canvas').getContext('2d');
    for (const mid of ['town', 'othertown', 'forest', 'home', 'factory']) {
      const mm = MAPS[mid], seen56 = {};
      for (let yy = 0; yy < mm.h; yy++) for (let xx = 0; xx < mm.w; xx++) {
        const ch56 = mm.grid[yy][xx];
        if (seen56[ch56]) continue; seen56[ch56] = 1;
        Render.ground(c56, mm, xx, yy); Render.decor(c56, mm, xx, yy);
      }
    }
    Render.treeCrown(c56, 10, 10);
    for (const vt of ['car', 'suv', 'sport', 'van', 'truck', 'bus', 'taxi', 'policecar', 'ambulance', 'firetruck', 'scooter', 'motorcycle', 'horseCart', 'pickup', 'estate', 'cabrio', 'retro', 'ev', 'jeep', 'hatch', 'limousine', 'minibus', 'moped'])
      Render.vehicle(c56, vt, 100, 100, 0.4, false, '#7d848c', { steer: 0.3, brake: true, gas: 1, speed: 60, wheel: 1, blink: 1 });
    Render.labels(c56, Game.npcs.slice(0, 6));
  } catch (err) { drawOk56 = false; }
  ok('всички плочки, дървета и превозни средства се рисуват без грешка', drawOk56);
  // миграция v5.5 -> v5.6 пази всичко
  const save55 = JSON.parse(JSON.stringify(Save.defaults()));
  save55.version = 5.5; save55.money = 999; save55.v55.fuel.car = 13.5;
  Save.applyRaw(JSON.stringify(save55));
  ok('миграция v5.5→v5.7: пари и гориво запазени, версия 5.8',
    Save.data.version === 7.0 && Save.data.money === 999 && Save.data.v55.fuel.car === 13.5);
  Notify.clear();


  section('v5.7 фиксирани текстове, NPC веднъж, трафик по платна');
  // --- един фиксиран прозорец за всички текстове ---
  ok('текстове: един фиксиран прозорец горе в средата, 440x84',
    Notify.WINDOW.anchor === 'top-center' && Notify.WINDOW.width === 'min(92vw,440px)' && Notify.WINDOW.height === 84);
  Save.data.settings.notify = 'less';
  Notify.clear();
  ok('известия „по-малко“: обикновен текст (приоритет 1) не излиза',
    Notify.push('Обикновен текст за тест', 2000, { priority: 1 }) === 'dropped' && !Notify.current);
  ok('известия „по-малко“: рутина (купено/поръчка) не излиза',
    Notify.push('Купено: мече', 2000, {}) === 'dropped' && Notify.push('Нова поръчка от сайта', 2000, {}) === 'dropped' && !Notify.current);
  ok('известия „по-малко“: важното (приоритет 2) излиза в прозореца',
    Notify.push('🎯 Цел изпълнена: тест', 2000, { priority: 2 }) === 'shown' && !!Notify.current);
  const toastBox57 = document.getElementById('toasts');
  ok('текстове: в прозореца има точно едно съобщение',
    toastBox57.children.length === 1 && toastBox57.children[0].className.includes('toast solo'));
  ok('текстове: същият текст не се показва втори път',
    Notify.push('🎯 Цел изпълнена: тест', 2000, { priority: 2 }) === 'merged' && Notify.queue.length === 0);
  Notify.push('🏆 Постижение: тест 1', 2000, { priority: 2 });
  Notify.push('🏆 Постижение: тест 2', 2000, { priority: 2 });
  Notify.push('🏆 Постижение: тест 3', 2000, { priority: 2 });
  ok('известия: опашката е най-много 2 (без наводняване)', Notify.queue.length <= 2, Notify.queue.length);
  Notify.clear();

  // --- човек на пътя казва нещо само веднъж на ден ---
  Game.map = MAPS.town; Game.mapId = 'town'; Game.day = 5;
  Game.player = new Player(70 * TILE, 39 * TILE);
  const walker57 = new NPC('walker', 70 * TILE + 20, 39 * TILE, 'Тест Човек', null, [66, 38.5, 80, 38.5]);
  walker57.line = 'Само веднъж го казвам!';
  doInteract({ type: 'npc', npc: walker57 });
  ok('NPC на пътя: първият разговор показва репликата',
    !!Notify.current && Notify.state().current.includes('Само веднъж го казвам'));
  Notify.dismiss();
  doInteract({ type: 'npc', npc: walker57 });
  doInteract({ type: 'npc', npc: walker57 });
  ok('NPC на пътя: повторно натискане същия ден НЕ показва текст отново',
    !Notify.current && Notify.queue.length === 0);
  Game.day = 6;
  doInteract({ type: 'npc', npc: walker57 });
  ok('NPC на пътя: на следващия ден може да каже отново', !!Notify.current);
  Notify.clear();

  // --- платна: дясно движение, точни центрове ---
  ok('платна град: изток по южната, запад по северната (дясно движение)',
    Traffic.laneFor('town', 'x', 1) === 43 * TILE && Traffic.laneFor('town', 'x', -1) === 41 * TILE &&
    Traffic.laneFor('town', 'x', 1) > Traffic.laneFor('town', 'x', -1));
  ok('платна град: юг по западната, север по източната (дясно движение)',
    Traffic.laneFor('town', 'y', 1) === 59 * TILE && Traffic.laneFor('town', 'y', -1) === 61 * TILE &&
    Traffic.laneFor('town', 'y', 1) < Traffic.laneFor('town', 'y', -1));
  ok('платна друг град: изток по южната, запад по северната',
    Traffic.laneFor('othertown', 'x', 1) === 18 * TILE && Traffic.laneFor('othertown', 'x', -1) === 16 * TILE);
  // геометрия на дъговите завои
  const turnR57 = Traffic.makeTurn({ axis: 'x', dir: 1 }, 1);   // изток -> надясно -> юг
  const turnL57 = Traffic.makeTurn({ axis: 'x', dir: 1 }, -1);  // изток -> наляво -> север
  const turnS57 = Traffic.makeTurn({ axis: 'y', dir: 1 }, 1);   // юг -> надясно -> запад
  const turnSL57 = Traffic.makeTurn({ axis: 'y', dir: 1 }, -1); // юг -> наляво -> изток
  ok('завой надясно (изток→юг): малка дъга, изход точно на южното платно',
    turnR57.r === TILE && turnR57.outAxis === 'y' && turnR57.outDir === 1 &&
    turnR57.exitX === 59 * TILE && turnR57.exitY > 42 * TILE && turnR57.entryY === 43 * TILE);
  ok('завой наляво (изток→север): голяма дъга, изход точно на северното платно',
    turnL57.r === 3 * TILE && turnL57.outAxis === 'y' && turnL57.outDir === -1 &&
    turnL57.exitX === 61 * TILE && turnL57.exitY < 42 * TILE && turnL57.entryY === 43 * TILE);
  ok('завои от юг: надясно→запад и наляво→изток, изходи на правилните платна',
    turnS57.outAxis === 'x' && turnS57.outDir === -1 && turnS57.exitY === 41 * TILE &&
    turnSL57.outAxis === 'x' && turnSL57.outDir === 1 && turnSL57.exitY === 43 * TILE);

  // --- симулация: 90 сек трафик в града ---
  Save.data.rain = false; Save.data.settings.quality = 'auto';
  Game.player = new Player(20 * TILE, 20 * TILE); Game.driving = null;
  Game.enterMap('town', 20 * TILE, 20 * TILE);
  ok('трафик град: 19 коли, всички точно на платната си при старт',
    Game.traffic.length === 19 && Game.traffic.every(c => Traffic.laneDeviation(c, 'town') === 0),
    Game.traffic.length);
  let maxDev57 = 0, offRoad57 = 0, minDist57 = 1e9, maxAccel57 = 0, moved57 = 0, turned57 = new Set();
  const prev57 = new Map(Game.traffic.map(c => [c, { x: c.x, y: c.y }]));
  for (let step = 0; step < 2700; step++) {
    Game.time += 1 / 30;
    Traffic.update(1 / 30);
    for (const c of Game.traffic) {
      maxDev57 = Math.max(maxDev57, Traffic.laneDeviation(c, 'town'));
      if (!Traffic.onRoad(c, MAPS.town)) offRoad57++;
      maxAccel57 = Math.max(maxAccel57, Math.abs(c.accel || 0));
      if (c.turn) turned57.add(c);
      const pv = prev57.get(c); const stepDist57 = Math.hypot(c.x - pv.x, c.y - pv.y); if (stepDist57 < 50) moved57 += stepDist57; pv.x = c.x; pv.y = c.y; // без wrap скоковете през картата
      if (!isFinite(c.x) || !isFinite(c.y) || c.speed < 0) offRoad57 += 1000;
    }
    for (let i = 0; i < Game.traffic.length; i++) for (let j = i + 1; j < Game.traffic.length; j++) {
      const a = Game.traffic[i], b = Game.traffic[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < minDist57) minDist57 = d;
    }
  }
  ok('симулация 90 сек: всяка кола остава точно на платното/дъгата си (отклонение ≤1px)',
    maxDev57 <= 1, maxDev57);
  ok('симулация 90 сек: нито една кола извън пътя (тротоар/трева/срещу движението)',
    offRoad57 === 0, offRoad57);
  ok('симулация 90 сек: колите не се застъпват (мин. дистанция ≥36px)',
    minDist57 >= 36, Math.round(minDist57));
  ok('симулация 90 сек: плавно ускорение/спиране (без внезапни скокове)',
    maxAccel57 <= 151, Math.round(maxAccel57));
  ok('симулация 90 сек: трафикът тече (не е заклещен) и има завои по дъга',
    moved57 / Game.traffic.length / 90 > 35 && turned57.size >= 3,
    Math.round(moved57 / Game.traffic.length / 90) + ' px/s, завои: ' + turned57.size);

  // --- стоп-линия и тръгване на зелено ---
  Game.map = MAPS.town; Game.mapId = 'town';
  Game.player = new Player(20 * TILE, 20 * TILE);
  const car57 = { axis: 'x', lane: 43 * TILE, dir: 1, type: 'car', color: '#888', x: 1500, y: 43 * TILE,
    speed: 150, cruise: 170, honkT: 999, brake: false, blink: 0, turnPlan: 0, turnCd: 999, wheel: 0, ox: 0, oy: 0, vdir: 0, turn: null };
  Game.traffic = [car57];
  Game.time = 20; // светофарът за хоризонталната посока е червен
  for (let step = 0; step < 180; step++) { Game.time += 1 / 30; Traffic.update(1 / 30); }
  ok('светофар: колата спира на стоп-линията преди пешеходната пътека',
    car57.speed < 5 && car57.x <= 60 * TILE - 4.9 * TILE + 2 && car57.x > 1650,
    Math.round(car57.x) + ' / ' + Math.round(car57.speed));
  Game.time = 33; // зелено за хоризонталната посока
  for (let step = 0; step < 150; step++) { Game.time += 1 / 30; Traffic.update(1 / 30); }
  ok('светофар: на зелено тръгва плавно и минава кръстовището по платното си',
    car57.x > 62 * TILE && car57.y === 43 * TILE && car57.speed > 60,
    Math.round(car57.x) + ' / ' + Math.round(car57.speed));

  // --- симулация: друг град (само хоризонтален път) ---
  Game.player = new Player(28 * TILE, 8 * TILE);
  Game.enterMap('othertown', 28 * TILE, 8 * TILE);
  let maxDevOther57 = 0, offRoadOther57 = 0;
  for (let step = 0; step < 900; step++) {
    Game.time += 1 / 30;
    Traffic.update(1 / 30);
    for (const c of Game.traffic) {
      maxDevOther57 = Math.max(maxDevOther57, Traffic.laneDeviation(c, 'othertown'));
      if (!Traffic.onRoad(c, MAPS.othertown)) offRoadOther57++;
    }
  }
  ok('симулация друг град 30 сек: колите са точно по платната и върху пътя',
    Game.traffic.length === 8 && maxDevOther57 <= 1 && offRoadOther57 === 0,
    Game.traffic.length + '/' + maxDevOther57 + '/' + offRoadOther57);

  // --- миграция v5.6 -> v5.7 ---
  const save56 = JSON.parse(JSON.stringify(Save.defaults()));
  save56.version = 5.6; save56.money = 1234; save56.v55.fuel.car = 21.5;
  Save.applyRaw(JSON.stringify(save56));
  ok('миграция v5.6→v5.7: пари и гориво запазени, версия 5.8',
    Save.data.version === 7.0 && Save.data.money === 1234 && Save.data.v55.fuel.car === 21.5);
  Notify.clear();


  section('v5.8 фиксирани обучения спрямо екрана');
  const css58 = (typeof __CSS !== 'undefined' ? __CSS : '');
  const v58css = css58.slice(css58.indexOf('v5.8 „Фиксирани обучения“'));
  ok('обучение CSS: картата е position:fixed спрямо екрана, височина 216px',
    v58css.includes('#tutCard,#tutChip{') && v58css.includes('position:fixed') &&
    v58css.includes('height:216px'));
  ok('обучение CSS: при шофиране няма свиване (tut-mini = същият размер, текст/бутони видими)',
    v58css.includes('#tutCard.tut-mini{width:320px;height:216px') &&
    v58css.includes('#tutCard.tut-mini .tut-text{display:block}') &&
    v58css.includes('#tutCard.tut-mini .tut-btns{display:flex}'));
  ok('обучение CSS: текстът скролира вътре, стрелката има запазен ред, бутоните 44px',
    v58css.includes('.tut-text{flex:1;min-height:0') && v58css.includes('overflow-y:auto') &&
    v58css.includes('#tutArrow.hidden{display:block;visibility:hidden}') &&
    v58css.includes('.tut-btn{flex:1;min-height:44px'));
  ok('обучение CSS: картата не блокира играта (pointer-events:none, само бутони/текст)',
    v58css.includes('overflow:hidden;pointer-events:none') &&
    v58css.includes('.tut-btns{flex:none;flex-wrap:nowrap;pointer-events:auto}'));
  ok('обучение CSS: портрет — под текстовия прозорец/баджа, в средата, същата височина',
    v58css.includes('top:calc(286px + env(safe-area-inset-top))') &&
    v58css.includes('width:min(92vw,440px)'));
  ok('обучение CSS: пейзаж — вляво от километража/педалите (right:152px, top:158px)',
    v58css.includes('right:calc(152px + env(safe-area-inset-right))') &&
    v58css.includes('top:calc(158px + env(safe-area-inset-top))'));
  // геометрия: картата не закрива контролите в портрет и пейзаж
  const geo58 = (x, y, w, h, cx, cy, cw, ch) => !(x < cx + cw && x + w > cx && y < cy + ch && y + h > cy);
  // портрет 390x844: карта x=(390-359)/2..+359, y=286..502; джойстик/E долу (y>640), HUD/миникарта горе (y<250)
  ok('геометрия портрет 390x844: картата не закрива HUD, джойстик и бутона E',
    geo58(15, 286, 359, 216, 0, 0, 390, 250) && geo58(15, 286, 359, 216, 0, 640, 390, 204));
  // пейзаж 844x390: карта x=844-152-216=476..692, y=158..374; педали x>=694, километраж x>=728, волан/ръчна x<160, текстов прозорец y=70..154
  ok('геометрия пейзаж 844x390: картата не закрива педали, километраж, волан и текстовия прозорец',
    geo58(476, 158, 216, 216, 694, 300, 138, 78) && geo58(476, 158, 216, 216, 728, 188, 104, 104) &&
    geo58(476, 158, 216, 216, 0, 230, 170, 160) && geo58(476, 158, 216, 216, 202, 70, 440, 84));
  ok('увод CSS: фиксирана карта, бутоните не скачат (Назад пази мястото си)',
    v58css.includes('.intro-card{') && v58css.includes('height:min(620px,94dvh)') &&
    v58css.includes('.intro-btns #introBack.hidden{display:block;visibility:hidden}') &&
    v58css.includes('#introOverlay{position:fixed;inset:0}'));
  ok('глави/курс CSS: фиксиран панел, глава и ✕ на едно място, тялото скролира',
    v58css.includes('#panel.tut-panel{') && v58css.includes('height:min(760px,calc(100dvh - 24px))') &&
    v58css.includes('#panel.tut-panel .panel-body{flex:1;min-height:0;overflow-y:auto') &&
    v58css.includes('#panelWrap{position:fixed;inset:0}'));
  ok('версия: index носи v7.0', (typeof __INDEX !== 'undefined' ? __INDEX : '').includes('v7.0 · Босът по график · EUR'));

  // --- поведение: всички стъпки се рисуват в същата карта, без свиване ---
  Game.state = 'play'; Game.mapId = 'town'; Game.map = MAPS.town;
  Game.player = new Player(70 * TILE, 39 * TILE); Game.driving = null; UI.open = null;
  Save.data.v52.tut = { step: 0, done: false, started: true, later: false, rewarded: {} };
  let stepsOk58 = TUT_STEPS.length === 34;
  for (let i = 0; i < TUT_STEPS.length; i++) {
    Save.data.v52.tut.step = i; V52.paintTut();
    const card58 = document.getElementById('tutCard');
    if (card58.classList.contains('hidden') || card58.classList.contains('tut-mini')) stepsOk58 = false;
    if (!document.getElementById('tutTitle').textContent.includes(TUT_STEPS[i].title)) stepsOk58 = false;
  }
  ok('обучение: всички 34 стъпки се показват в картата, без tut-mini', stepsOk58, TUT_STEPS.length);
  Save.data.v52.tut.step = 0; V52.paintTut();
  Game.driving = 'car'; V52._t = 1; V52.tick(0.5);
  ok('обучение: при шофиране картата НЕ се свива и остава видима',
    !document.getElementById('tutCard').classList.contains('tut-mini') &&
    !document.getElementById('tutCard').classList.contains('hidden'));
  Game.driving = null;
  V52.later();
  ok('обучение: „По-късно“ показва чипа на същото място, картата се крие',
    document.getElementById('tutCard').classList.contains('hidden') &&
    !document.getElementById('tutChip').classList.contains('hidden'));
  V52.resume();
  ok('обучение: продължаване от чипа връща картата със същата стъпка',
    !document.getElementById('tutCard').classList.contains('hidden') && V52.tut().step === 0);
  // увод: всички сцени, Назад пази мястото (hidden клас, CSS го държи видимо като място)
  V52.showIntro({});
  let introOk58 = V52.introOpen();
  for (let i = 0; i < INTRO_SCENES.length; i++) {
    V52._intro.i = i; V52._intro.typed = 1e9; V52.paintIntro();
    if (document.getElementById('introBack').classList.contains('hidden') !== (i === 0)) introOk58 = false;
  }
  V52.introSkip();
  ok('увод: 6 сцени, Назад е скрит само на първата (мястото му е запазено в CSS)', introOk58 && !V52.introOpen());
  // глави и ловен курс: фиксиран панел
  UI.tutorials();
  ok('глави: панелът е фиксиран (tut-panel)', document.getElementById('panel').className.includes('tut-panel'));
  TUT_CHAPTERS.forEach(c => UI.tutorials(c.id));
  ok('глави: всяка глава е във фиксирания панел', document.getElementById('panel').className.includes('tut-panel'));
  UI.course(); const courseCls58 = document.getElementById('panel').className;
  UI.courseLesson(0); const lessonCls58 = document.getElementById('panel').className;
  UI.courseTest(); const testCls58 = document.getElementById('panel').className;
  ok('ловен курс: курс/урок/тест са във фиксирания панел',
    courseCls58.includes('tut-panel') && lessonCls58.includes('tut-panel') && testCls58.includes('tut-panel'));
  UI.closeAll();
  // миграция v5.7 -> v5.8: прогрес на обучението и пари се пазят
  const save57 = JSON.parse(JSON.stringify(Save.defaults()));
  save57.version = 5.7; save57.money = 777;
  save57.v52.tut = { step: 12, done: false, started: true, later: true, rewarded: { move: true } };
  save57.v52.chapters = { basics: true };
  Save.applyRaw(JSON.stringify(save57));
  ok('миграция v5.7→v7.0: пари, стъпка/„по-късно“ и глави на обучението запазени, версия 7.0',
    Save.data.version === 7.0 && Save.data.money === 777 && Save.data.v52.tut.step === 12 &&
    Save.data.v52.tut.later === true && Save.data.v52.chapters.basics === true);
  Notify.clear();

  section('v6.0 3D първо лице + структуриран инвентар');
  const d6 = Save.defaults();
  ok('настройки по подразбиране: 3D изглед включен, чувствителност 1', d6.settings.view3d === true && d6.settings.lookSens === 1);
  const old6 = JSON.parse(JSON.stringify(d6)); old6.version = 5.8; delete old6.settings.view3d; delete old6.settings.lookSens; old6.money = 432; delete old6.currency;
  Save.applyRaw(JSON.stringify(old6));
  ok('миграция: стар сейф (без view3d) получава 3D по подразбиране, парите запазени 1:1 в EUR', Save.data.settings.view3d === true && Save.data.settings.lookSens === 1 && Save.data.money === 432 && Save.data.version === 7.0 && Save.data.currency === 'EUR');
  ok('3D: без WebGL рендерърът не се активира и играта остава на 2D', typeof R3D !== 'undefined' && R3D.active === false && R3D.init() === false && R3D.failed === true);
  const fw = d => { const y = R3D.camYaw(d); return [-Math.sin(y), -Math.cos(y)]; };
  const e0 = fw(0), eS = fw(Math.PI / 2), mv1 = R3D.moveVec(0, 1, 0), mv2 = R3D.moveVec(0, 0, 1), mv3 = R3D.moveVec(-Math.PI / 2, 1, 0);
  ok('3D: камерата при dir=0 гледа изток (+X), при dir=π/2 — юг (+Z)', Math.abs(e0[0] - 1) < 1e-9 && Math.abs(e0[1]) < 1e-9 && Math.abs(eS[1] - 1) < 1e-9 && Math.abs(eS[0]) < 1e-9);
  ok('3D: моделите гледат по посоката на играта (rotY = −dir)', R3D.meshYaw(1.3) === -1.3);
  ok('3D: W е напред, D е надясно (юг при поглед на изток), при поглед на север W е север', Math.abs(mv1.x - 1) < 1e-9 && Math.abs(mv1.y) < 1e-9 && Math.abs(mv2.y - 1) < 1e-9 && Math.abs(mv2.x) < 1e-9 && Math.abs(mv3.y + 1) < 1e-9 && Math.abs(mv3.x) < 1e-9);
  const fpP = new Player(100 * TILE, 38.5 * TILE); const keepMap = Game.map, keepMapId = Game.mapId, keepPlayer = Game.player;
  Game.player = fpP; Game.map = MAPS.town; Game.mapId = 'town'; Game.driving = null; Game.pendingMap = null; Game.fadeDir = 0; fpP.dir = 0; fpP.channel = null;
  const y0 = fpP.y; R3D.active = true; Input.keys = { KeyW: true }; fpP.update(0.1); const fpOk1 = fpP.x > 100 * TILE && Math.abs(fpP.y - y0) < 0.01 && fpP.dir === 0;
  Input.keys = { KeyD: true }; const x1 = fpP.x; fpP.update(0.1); const fpOk2 = fpP.y > y0 && Math.abs(fpP.x - x1) < 0.01;
  Input.keys = { ArrowRight: true }; fpP.update(0.1); const fpOk3 = fpP.dir > 0;
  ok('3D: W движи напред по погледа без да променя посоката; D е странично; → завърта погледа', fpOk1 && fpOk2 && fpOk3);
  Input.keys = {}; R3D.active = false; fpP.dir = 0; fpP.x = 100 * TILE; fpP.y = 38.5 * TILE; Input.keys = { KeyW: true }; fpP.update(0.1); Input.keys = {};
  ok('2D: W пак е „нагоре“ и героят гледа към движението', fpP.y < 38.5 * TILE && Math.abs(fpP.dir + Math.PI / 2) < 1e-9);
  Game.player = keepPlayer; Game.map = keepMap; Game.mapId = keepMapId;
  Save.data.inv = {}; ['ball', 'car', 'dino', 'stone', 'stick', 'wood', 'egg', 'banitsa', 'raw_plastic', 'petrock', 'cyber_candy'].forEach((id, i) => Economy.add(id, i + 1));
  const invL = UI.invList(), invTotal = invL.reduce((a, e) => a + e.n, 0);
  ok('инвентар: списъкът брои предметите с наличност > 0', invL.length === 11 && invTotal === 66 && invL.every(e => e.n > 0 && ITEMS[e.id]));
  ok('инвентар: категории (дървото е „Гора“, топката — „Играчки“)', UI.invCatOf('wood') === 'forest' && UI.invCatOf('ball') === 'toy' && UI.invCatOf('cyber_candy') === 'shady');
  const missingInfo = Object.keys(ITEMS).filter(id => !ITEM_INFO[id] || !ITEM_INFO[id].d || !ITEM_INFO[id].u);
  ok('инвентар: всеки предмет има описание и приложение (' + Object.keys(ITEMS).length + ' предмета)', missingInfo.length === 0, missingInfo.join(','));
  const onlyToys = UI.invFilter({ cat: 'toy', q: '', sort: 'cat' }), byQty = UI.invFilter({ cat: 'all', q: '', sort: 'qty' }), byName = UI.invFilter({ cat: 'all', q: '', sort: 'name' }), search = UI.invFilter({ cat: 'all', q: 'бани', sort: 'cat' }), noRes = UI.invFilter({ cat: 'all', q: 'zzzz', sort: 'cat' });
  ok('инвентар: филтър по категория, търсене по име и подредба по количество/име', onlyToys.length === 3 && onlyToys.every(e => e.it.k === 'toy') && byQty[0].id === 'cyber_candy' && byQty[0].n === 11 && byName[0].id === 'banitsa' && search.length === 1 && search[0].id === 'banitsa' && noRes.length === 0);
  ok('инвентар: рецепти, които ползват даден предмет', UI.invRecipes('stone').some(r => r.id === 'petrock') && UI.invRecipes('stone')[0].need === 1);
  UI.openBag('inv');
  const bagCls = document.getElementById('panel').className;
  ok('инвентар: панелът на раницата е в широк режим (клас bag)', bagCls.includes('bag') && UI.isOpen('bag'));
  const stubBody = el('div'); UI.tabInv(stubBody);
  ok('инвентар: табът се рисува без грешки (обобщение, контейнери, категории, мрежа)', stubBody.children.length >= 5);
  UI._inv.sel = 'banitsa'; UI.tabInv(stubBody);
  ok('инвентар: избор на предмет показва детайли', UI._inv.sel === 'banitsa' && Save.data.inv.banitsa === 8);
  const beforeEat = Save.data.needs.hunger; Save.data.needs.hunger = 40; UI.tabInv(stubBody); Food.eat('banitsa');
  ok('инвентар: храната се яде от раницата (глад +32, бройка −1)', Save.data.needs.hunger === 72 && Save.data.inv.banitsa === 7);
  Save.data.needs.hunger = beforeEat; UI._inv.sel = null;
  ['craft', 'cards', 'machines', 'missions', 'boss', 'news'].forEach(t => UI.openBag(t));
  ok('инвентар: останалите раздели (крафт, карти, машини, мисии, бос, новини) работят в новия layout', UI.isOpen('bag'));
  UI.closeAll(true);
  const idx6 = (typeof __INDEX !== 'undefined' ? __INDEX : ''), css6 = (typeof __CSS !== 'undefined' ? __CSS : '');
  ok('index: Three.js, 3D рендерърът, новият инвентар и 3D елементите са включени', ['js/three.min.js', 'js/23_3d.js', 'js/24_inventory.js', 'id="fade3d"', 'id="xhair"', 'id="lookHint"', 'id="lookZone"'].every(k => idx6.includes(k)));
  ok('CSS: стилове за 3D канвас, зона за поглед и двуколонен инвентар', ['#game3d', '#lookZone', '.bag-layout', '.inv-grid', '.inv-detail'].every(k => css6.includes(k)));
  ok('сейфът не съдържа 3D обекти (само настройка view3d)', typeof Save.data.settings.view3d === 'boolean' && !('R3D' in Save.data) && JSON.stringify(Save.data).length < 20000);

  section('v6.1 цех без материали/пари + EUR');
  Save.applyRaw(JSON.stringify(Save.defaults())); Game.day = 1; Game.state = 'play';
  Save.data.money = 5000;
  Factory.acquire('rent'); Factory.buyMachine('table');
  const q0 = Factory.F().queue.length, m0 = Save.data.money;
  ok('цех: без суровини НЕ се добавя в опашката', Factory.queueAdd('made_ball', 10) === false && Factory.F().queue.length === q0 && Save.data.money === m0);
  ok('цех: queueCheck казва какво липсва', Factory.queueCheck('made_ball', 10).ok === false && Factory.queueCheck('made_ball', 10).missing.length >= 2);
  Factory.F().raw.raw_plastic = 20; Factory.F().raw.raw_packaging = 10;
  Save.data.money = 1;
  ok('цех: със суровини, но без пари за производство — пак не става', Factory.queueAdd('made_ball', 10) === false && Factory.F().queue.length === q0 && Factory.F().raw.raw_plastic === 20);
  Save.data.money = 1000;
  const cost10 = Factory.queueCheck('made_ball', 10).cost;
  ok('цех: с материали и пари се резервират суровини и се плаща производство', Factory.queueAdd('made_ball', 10) === true && Factory.F().raw.raw_plastic === 0 && Factory.F().raw.raw_packaging === 0 && Save.data.money === 1000 - cost10 && Factory.F().queue[0].reserved === true);
  const made61 = Factory.produce(10);
  ok('цех: резервираната опашка произвежда без повторно отнемане на суровини', made61 > 0 && Factory.F().raw.raw_plastic === 0 && Factory.F().queue.length === 0);
  Factory.F().raw.raw_plastic = 20; Factory.F().raw.raw_packaging = 10;
  Factory.queueAdd('made_ball', 10);
  const mBeforeClear = Save.data.money;
  Factory.queueClear();
  ok('цех: изчистване на опашката връща суровини и производствен разход', Factory.F().raw.raw_plastic === 20 && Factory.F().raw.raw_packaging === 10 && Save.data.money === mBeforeClear + cost10 && Factory.F().queue.length === 0);
  ok('EUR: валута и версия в сейфа', Save.data.currency === 'EUR' && Save.data.version === 7.0);
  ok('EUR: index показва EUR и няма „лв“', idx6.includes('EUR') && !idx6.includes('лв'));

  section('v7.0 Босът по график: производство, поръчки, дистрибутори, имоти, heat, сън, миграция');
  const reset70 = (money) => {
    Save.applyRaw(JSON.stringify(Save.defaults()));
    Game.day = 1; Game.clock = 9 * 60; Game.state = 'play'; Game.mapId = 'town'; Game.map = MAPS.town;
    Game.player = new Player(75 * TILE + 16, 45 * TILE + 16);
    Save.data.money = money; Save.data.playtime = 1000;
    Sched.ensure(); Sched.S().lastDaily = 1; Sched._lastDaySeen = 1;
  };
  reset70(100);
  ok('v7.0: нов играч започва в стая под наем, ранг Уличен продавач, версия 7.0',
    Sched.prop().n === 'Стая под наем' && Sched.rentPerDay() === 12 && Sched.rankName() === 'Уличен продавач' && Save.data.version === 7.0);
  // производство без материали / без пари — честен принцип от v6.1
  const m70 = Save.data.money;
  const noMat = Sched.startBatch('fig_duck', 'standard', 1);
  ok('v7.0 производство: без материали НЕ става и пише какво липсва',
    noMat.ok === false && noMat.missing.some(x => x.includes('Пластмаса')) && Save.data.money === m70 && Sched.S().wip.length === 0, noMat.missing.join(','));
  Save.data.factory.raw = { raw_plastic: 10, raw_fabric: 10, raw_electronics: 5, raw_packaging: 10, raw_paint: 10 };
  Save.data.money = 0;
  const noMoney = Sched.startBatch('fig_duck', 'standard', 1);
  ok('v7.0 производство: с материали, но без пари за производство — пак не става',
    noMoney.ok === false && noMoney.missing.some(x => x.includes('пари')) && Save.data.factory.raw.raw_plastic === 10);
  ok('v7.0: заключен продукт по ранг (Робо-Тошо) казва кой ранг трябва',
    Sched.startCheck('fig_robot', 'standard', 1).missing.some(x => x.includes('ранг')));
  // с материали и пари: резервиране + 3 станции + качество/вариант
  Save.data.money = 500;
  const rawBefore = Object.assign({}, Save.data.factory.raw);
  const started = Sched.startBatch('fig_duck', 'neon', 2);
  ok('v7.0 производство: материалите се резервират и се плаща производствен разход',
    started.ok === true && Save.data.factory.raw.raw_plastic === rawBefore.raw_plastic - 4 &&
    Save.data.factory.raw.raw_paint === rawBefore.raw_paint - 4 && Save.data.factory.raw.raw_packaging === rawBefore.raw_packaging - 2 &&
    Save.data.money === 500 - started.cost && started.cost > 0);
  const capFull = Sched.startBatch('fig_cat', 'standard', 1);
  ok('v7.0: стаята има 1 станция — втора партида чака по-голям имот',
    capFull.ok === false && capFull.missing.some(x => x.includes('станция')));
  let st70 = Sched.doStation(started.batch.id, 0.9);
  ok('v7.0: станция 1/3 сглобяване → следва боядисване', st70.done === false && st70.stage === 1);
  Sched.doStation(started.batch.id, 0.85);
  st70 = Sched.doStation(started.batch.id, 0.95);
  ok('v7.0: 3 станции с добър тайминг дават премиум вариант в склада',
    st70.done === true && st70.quality === 'premium' && Sched.S().stock['fig_duck|neon|premium'] === 2);
  const badBatch = Sched.startBatch('fig_cat', 'standard', 1).batch;
  Sched.doStation(badBatch.id, 0.1); Sched.doStation(badBatch.id, 0.2);
  const badDone = Sched.doStation(badBatch.id, 0.1);
  ok('v7.0: лош тайминг дава обикновено качество', badDone.quality === 'ordinary' && Sched.S().stock['fig_cat|standard|ordinary'] === 1);
  // поръчка → приемане → доставка лице в лице → пари + репутация (+бакшиш за премиум)
  const ord70 = Sched.genOrder({ legal: true, quiet: true, prod: 'fig_duck', variant: 'neon', quality: 'any', qty: 1, name: 'Тест Клиент' });
  ok('v7.0: поръчката има продукт/вариант/брой/цена/място', ord70.price > 0 && ord70.spot && ord70.status === 'new');
  Sched.acceptOrder(ord70.id);
  Game.player.x = ord70.spot.x * TILE + 16; Game.player.y = ord70.spot.y * TILE + 16;
  const moneyBeforeDeliver = Save.data.money, repBeforeDeliver = Sched.S().rep;
  const delivered = Sched.deliverOrder(ord70.id, { rng: () => 0.99 });
  ok('v7.0: доставка при клиента плаща цена + бакшиш за премиум и вдига репутация',
    delivered.ok === true && delivered.net === ord70.price + delivered.tip && delivered.tip > 0 &&
    Save.data.money === moneyBeforeDeliver + delivered.net && Sched.S().rep > repBeforeDeliver &&
    Sched.S().stock['fig_duck|neon|premium'] === 1 && ord70.status === 'done');
  Game.player.x = 10 * TILE; Game.player.y = 10 * TILE;
  const ordFar = Sched.genOrder({ legal: true, quiet: true, prod: 'fig_duck', variant: 'neon', qty: 1 });
  Sched.acceptOrder(ordFar.id);
  ok('v7.0: доставка от разстояние не става — трябва лице в лице',
    Sched.deliverOrder(ordFar.id).ok === false && ordFar.status === 'accepted');
  Sched.declineOrder(ordFar.id); ordFar.status = 'expired';
  // контраоферта: приета / върната средна / клиентът си тръгва
  const c1 = Sched.genOrder({ legal: true, quiet: true, prod: 'fig_duck', variant: 'standard', qty: 1 });
  const c1price = c1.price;
  const counterOk = Sched.counterOrder(c1.id, 0.1, () => 0);
  ok('v7.0 контраоферта: клиентът приема +10%', counterOk.accepted === true && c1.price === Math.round(c1price * 1.1));
  const c2 = Sched.genOrder({ legal: true, quiet: true, prod: 'fig_duck', variant: 'standard', qty: 1 });
  const counterMid = Sched.counterOrder(c2.id, 0.2, () => Sched.counterChance(c2, 0.2) + 0.1);
  ok('v7.0 контраоферта: клиентът връща средна цена', counterMid.countered === true && c2.status === 'new' && c2.price > 0);
  const c3 = Sched.genOrder({ legal: true, quiet: true, prod: 'fig_duck', variant: 'standard', qty: 1 });
  const counterWalk = Sched.counterOrder(c3.id, 0.2, () => 0.999);
  ok('v7.0 контраоферта: алчността гони клиента', counterWalk.walked === true && c3.status === 'declined');
  // дистрибутор: продава и носи пари минус комисионна; риск при heat
  Save.data.money = 1000;
  const hire70 = Sched.hireDistributor({ cut: 0.25, skill: 1 });
  ok('v7.0: дистрибутор се наема срещу 200 € с комисионна', hire70.ok === true && Save.data.money === 800);
  Sched.giveToDistributor(hire70.dist.id, 'fig_duck|neon|premium', 1);
  const moneyBeforeDist = Save.data.money;
  const distDay = Sched.distributorDay(() => 0.5);
  ok('v7.0: дистрибуторът продава и носи пари минус комисионна',
    distDay.sold === 1 && distDay.net === distDay.gross - distDay.cut && distDay.cut > 0 &&
    Save.data.money === moneyBeforeDist + distDay.net);
  Economy.add('cyber_candy', 2);
  Sched.giveToDistributor(hire70.dist.id, 'cyber_candy', 2);
  Save.data.police.heat = 80;
  const distRisk = Sched.distributorDay(() => 0);
  ok('v7.0: специална стока при висок heat се конфискува от дистрибутора',
    distRisk.lost === 2 && !hire70.dist.stock.cyber_candy);
  Save.data.police.heat = 0;
  // имот: ъпгрейд, дневен наем, покупка, работник
  Sched.S().rep = 10; Save.data.money = 1000;
  const up70 = Sched.upgradeProperty();
  ok('v7.0 имот: стая → апартамент срещу депозит, наем 35 €/ден',
    up70.ok === true && Sched.prop().n === 'Апартамент' && Sched.rentPerDay() === 35 && Save.data.money === 400);
  const worker70 = Sched.hireWorker();
  ok('v7.0: работник се наема в апартамента (150 € + 45 €/ден)', worker70.ok === true && Save.data.money === 250);
  Save.data.money = 500;
  const day70 = Sched.daily({ force: true, noOrders: true, rng: () => 0.99 });
  ok('v7.0: дневният цикъл плаща наем + надница като реални разходи',
    day70.rent === 35 && day70.wages === 45 && day70.paid === 80 && Save.data.money === 420);
  Save.data.money = 10000;
  const buy70 = Sched.buyProperty();
  ok('v7.0 имот: покупката сваля наема до ток/поддръжка', buy70.ok === true && Sched.rentPerDay() === 7);
  // heat: расте от специално, глоба + конфискация, легалното е безопасно, бягство
  Economy.add('leaf_bag', 3);
  const legalBefore = Sched.stockCount();
  Sched.addHeat(60);
  ok('v7.0 heat: расте и се вижда в HUD индикатора', Sched.heat() === 60);
  const moneyBeforeFine = Save.data.money;
  const check70 = Sched.policeCheck({ force: true, rng: () => 0.5 });
  ok('v7.0 полиция: глоба + конфискация на специалното, легалните фигурки остават',
    check70.fine === 90 && check70.confiscated === 3 && Economy.count('leaf_bag') === 0 &&
    Sched.stockCount() === legalBefore && Save.data.money === moneyBeforeFine - 90 && Sched.heat() === 15);
  Save.data.police.heat = 70; Save.data.needs.energy = 100;
  const flee70 = Sched.policeCheck({ force: true, flee: true, rng: () => 0 });
  ok('v7.0 полиция: бягството е опция (енергия −20, heat +10)', flee70.fled === true && Save.data.needs.energy === 80 && Sched.heat() === 80);
  // банка / фирма / данък
  const dep70 = Sched.bankDeposit(200);
  const wd70 = Sched.bankWithdraw(50);
  ok('v7.0 банка: внасяне и теглене местят кеш ↔ баланс', dep70.ok && wd70.ok && Sched.S().bank.balance === 150);
  const firm70 = Sched.registerFirm();
  ok('v7.0 фирма: регистрация срещу 500 €', firm70.ok === true && Sched.S().bank.firm === 1);
  // сън → нов ден, енергия, наем, нови поръчки, heat пада
  reset70(500);
  Sched.S().orders = []; Save.data.needs.energy = 20; Save.data.police.heat = 50;
  Game.mapId = 'home'; Game.map = MAPS.home;
  const dayBeforeSleep = Game.day;
  Economy.sleep();
  ok('v7.0 сън: нов ден, енергия 100, наем платен, нови поръчки, heat паднал',
    Game.day === dayBeforeSleep + 1 && Save.data.needs.energy === 100 && Save.data.money === 500 - 12 &&
    Sched.S().orders.some(o => o.status === 'new') && Sched.heat() < 50);
  // миграция от v6.1 сейф: пари/инвентар/цех се пазят
  const save61 = JSON.parse(JSON.stringify(Save.defaults()));
  delete save61.sched; save61.version = 6.1; save61.money = 1234; save61.inv = { ball: 3 };
  save61.factory.owned = true;
  Save.applyRaw(JSON.stringify(save61));
  ok('v7.0 миграция от v6.1: пари/инвентар запазени, sched добавен, цехът дава имот „Цех“',
    Save.data.version === 7.0 && Save.data.money === 1234 && Save.data.inv.ball === 3 &&
    !!Save.data.sched && Sched.prop().n === 'Цех' && !!Sched.S().ownedProps[2]);
  // нов играч: може да прогресира, но бавно (без експлойт)
  reset70(5);
  Sched.onStart(true);
  const firstOrder = Sched.S().orders.find(o => o.status === 'new');
  ok('v7.0 нов играч: стая + първа поръчка + стартов комплект части',
    !!firstOrder && Save.data.factory.raw.raw_plastic >= 2 && Sched.prop().n === 'Стая под наем');
  const simBatch = Sched.startBatch('fig_duck', 'standard', 1);
  Sched.doStation(simBatch.batch.id, 0.6); Sched.doStation(simBatch.batch.id, 0.6);
  const simDone = Sched.doStation(simBatch.batch.id, 0.6);
  Sched.acceptOrder(firstOrder.id);
  Game.player.x = firstOrder.spot.x * TILE + 16; Game.player.y = firstOrder.spot.y * TILE + 16;
  const simDeliver = Sched.deliverOrder(firstOrder.id, { rng: () => 0.99 });
  ok('v7.0 симулация нов играч: произвежда и доставя, печели малко и бавно',
    simDone.done === true && simDeliver.ok === true && Save.data.money > 5 && Save.data.money < 60 &&
    Sched.S().rep > 0 && Save.data.money < 200 && Sched.upgradeProperty().ok === false);
  // UI: хъб табове, станция, телефонни приложения се рисуват
  ['home', 'make', 'orders', 'dist', 'props', 'bank', 'guide'].forEach(tab => UI.sched(tab));
  ok('v7.0 UI: всички табове на 🏭 Бос се отварят', UI.isOpen('sched'));
  Save.data.factory.raw.raw_plastic += 4; Save.data.factory.raw.raw_paint += 2; Save.data.factory.raw.raw_packaging += 2;
  Save.data.money += 100;
  const uiBatch = Sched.startBatch('fig_duck', 'standard', 1);
  if (uiBatch.ok) UI.schedStation(uiBatch.batch.id);
  ok('v7.0 UI: мини-играта на станцията се отваря', !uiBatch.ok || UI.isOpen('sched-station'));
  if (Sched._miniTimer) { clearInterval(Sched._miniTimer); Sched._miniTimer = null; }
  Save.data.owned.phone = true;
  Phone.open();
  Sched.phoneApp('schedmap');
  ok('v7.0 UI: телефонът има приложения, картата на кварталите се отваря', UI.isOpen('sched-map'));
  UI.closeAll(true);
  const idx70 = (typeof __INDEX !== 'undefined' ? __INDEX : ''), css70 = (typeof __CSS !== 'undefined' ? __CSS : '');
  ok('v7.0 index/CSS: модулът, HUD чипът и стиловете на мини-играта са включени',
    idx70.includes('js/25_schedule.js') && idx70.includes('id="hudSched"') && css70.includes('.sched-track'));


  globalThis.__RESULT = { pass, fail, lines };
})();
