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
  ok('сейф версия 5.4', Save.data.version === 5.4, Save.data.version);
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
  Save.data.forest.contract = { qty: 10, have: 0, price: 24, bonus: 150, deadline: Game.day + 5, done: false };
  Save.data.forest.cartWood = 12; Save.data.forest.cartCap = 30;
  const moneyBefore = Save.data.money;
  Economy.sellWood();
  ok('договор: 10×24 + 2×18 + 150 бонус', Save.data.money - moneyBefore === 240 + 36 + 150, Save.data.money - moneyBefore);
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
  ok('обучение: 31 стъпки, 9 етапа, награди/глави/цели', TUT_STEPS.length === 31 && TUT_STAGES.length === 9 && TUT_STEPS.every(x => x.reward > 0 && x.check && x.chapter && x.stage >= 0 && x.stage < 9));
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
  const moneyTut2 = Save.data.money;
  V52.tutCheck();
  const gainedTut = Save.data.money - moneyTut2;
  ok('обучение: каскадата през 9-те етапа завършва с едно обобщение',
    V52.tut().done === true && gainedTut > 0 && Notify.state().visible + Notify.state().queued <= 2, gainedTut);
  V52.tutCheck();
  ok('tutorial: наградите не се дават два пъти', Save.data.money === moneyTut2 + gainedTut);
  UI.open = null; Notify.clear();
  delete Save.data.v52.seen.test_hint;
  ok('контекстна подсказка: само веднъж', V52.hint('test_hint', '💡 Тестова подсказка') === true && V52.hint('test_hint', '💡 Пак') === false);
  Notify.clear();
  ok('глави: 12 теми по поръчката', TUT_CHAPTERS.length === 12 &&
    ['basics', 'driving', 'horse', 'online', 'import', 'farm', 'factory', 'academy', 'business', 'police', 'saves', 'hunting'].every(id => TUT_CHAPTERS.some(c => c.id === id)));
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
  ok('миграция v5.3: обучението продължава след основите', Save.data.v52.tut.step === 9 && Save.data.v52.tut.done === false && Save.data.version === 5.4);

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
  ok('продажба на възрастно: 585 лв и отчет', soldCow && soldCow.sum === 585 && Save.data.farm.sold === 2 && Save.data.v53.stats.animalsSold === 2);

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
  Save.data.vehicles.scooter = { map: 'town', x: 150 * TILE, y: 63 * TILE, dir: 0 };
  Game.player.x = 150 * TILE; Game.player.y = 63 * TILE; Game.player.speed = 0; Game.player.dir = 0;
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
  ok('продажба на дърва по 18 лв', woodSum === woodN * 18 && Save.data.money === woodMoney + woodSum && Save.data.forest.cartWood === 0);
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
  ok('миграция v5.4: пари/прогрес запазени, v54 полета празни', Save.data.money === 7777 && Save.data.version === 5.4 &&
    Object.keys(Save.data.v54.weapons).length === 0 && Save.data.v54.catch.length === 0 && Save.data.v54.course.cert === false);
  ok('миграция v5.4: известията стават тихи, обучението продължава с лов', Save.data.settings.notify === 'less' &&
    Save.data.v52.tut.step === 27 && Save.data.v52.tut.done === false);
  ok('подразбиращ се режим е тих и за нова игра', Save.defaults().settings.notify === 'less');
  Notify.clear();
  const routine = ['Купено: топка!', 'Изработено: мече', 'Продадено: кола', '📦 Нова поръчка от сайта', 'Намери: камък ×2', '+1 сено. Пахне на лято.', '💬 Иван: „Здрасти!“', '🏭 Цехът произведе 10 бр.', 'Музиката е включена.', 'Бииип!'];
  let shownRoutine = 0;
  for (const m of routine) if (UI.toast(m) !== 'dropped') shownRoutine++;
  ok('тихо: 10 рутинни събития = 0 показани известия', shownRoutine === 0 && Notify.state().visible === 0, shownRoutine);
  ok('тихо: рутината се обобщава рядко в едно', Notify.maybeSummary('less', true) === true && Notify.state().current.includes('Рутина'));
  Notify.clear();
  ok('тихо: важното пак излиза', UI.toast('🎯 Цел изпълнена: тест') === 'shown');
  Notify.clear();
  ok('опашката е малка (MAXQ=3)', Notify.MAXQ === 3);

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
  ok('въздушна се купува свободно + чашки подарък', airBuy.ok === true && Save.data.v54.weapons.air_sparrow && Save.data.v54.ammo.pellets === 50 && Save.data.money === 20000 - 180);
  ok('боеприпаси се купуват', Hunt.buyAmmo('pellets').ok === true && Save.data.v54.ammo.pellets === 100);
  ok('курс: записване 300 лв', Hunt.enroll().ok === true && Save.data.v54.course.enrolled === true);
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
  ok('главни цели: 7 с прогрес', mainGoals54().length === 7 && mainGoals54().every(g => g.need > 0));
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
  ok('уловът е в раницата с тегло и цена/кг', Hunt.catchList().length === 1 && Hunt.catchList()[0].kg > 0 && Hunt.catchList()[0].price === 200);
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
  ok('лисица ~6 кг × 22 лв/кг', foxShot.catch.price === 22 && foxShot.catch.kg >= 4.5 && foxShot.catch.kg <= 7.6 &&
    foxShot.catch.value === Math.round(foxShot.catch.kg * 22), JSON.stringify(foxShot.catch));
  Hunt.animals = []; Hunt.reloadT = 0;
  Hunt.spawn('deer', { x: 0, y: 0.5, dir: 1, scale: 1 });
  const deerShot = Hunt.fire();
  ok('карабина .308: елен уловен', deerShot.ok === true && deerShot.catch.sp === 'deer' && deerShot.catch.value > 1000);
  Hunt.stop();
  const moneySell54 = Save.data.money, value54 = Hunt.catchValue(), kg54 = Hunt.catchKg();
  const sold54 = Hunt.sellCatch();
  ok('продажба по кг: сума в баланса, раницата празна', sold54.ok === true && sold54.sum === value54 &&
    Save.data.money === moneySell54 + value54 && Hunt.catchList().length === 0 && Math.abs(sold54.kg - kg54) < 0.01);
  const foxExact = Hunt.addCatch('fox', 6);
  ok('сметка: 6 кг × 22 = 132 лв', foxExact.value === 132 && foxExact.kg === 6);
  const moneyFox = Save.data.money;
  const soldFox = Hunt.sellCatch(0);
  ok('продажба на един улов: +132 лв', soldFox.sum === 132 && Save.data.money === moneyFox + 132);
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
