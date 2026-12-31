'use strict';
/* =====================================================================
   03_entities.js — играч, превозни средства, NPC (учители, полиция, дилър,
   клиенти, домашни любимци), животни, трафик, птици, кражба, взаимодействия
   ===================================================================== */
const KID_NAMES = ['Митко', 'Иванка', 'Боби', 'Теодора', 'Калин', 'Вики', 'Гошо', 'Ради', 'Елица', 'Дани', 'Сиена', 'Пацо', 'Лора', 'Мартин', 'Николета', 'Жорко'];
const OLD_NAMES = ['Стефан (7. клас)', 'Виктор (6. клас)', 'Борислав (7. клас)', 'Александър (6. клас)', 'Кристина (7. клас)', 'Филип (8. клас)'];
const BUYER_NAMES = ['Сивият Васко', 'Бай Две-Бира', 'Кирила', 'Чичо Стефчо', 'Розката', 'Македонския', 'Бай Тодор', 'Сметката'];
const SHIRTS = ['#b85450', '#4a7d7a', '#c2a24d', '#7d9b76', '#b07a7a', '#6b8a99', '#a86a5e', '#7a7290', '#b58a94', '#8a7a68']; // v5.6: приглушени, естествени тонове
const ANIMAL_NAMES = ['Зорница', 'Пешо', 'Кира', 'Гошо', 'Мими', 'Чоча', 'Борис', 'Пухльо', 'Кекса', 'Лакти', 'Тошо Jr.', 'Буба', 'Крум', 'Пипи', 'Жоро', 'Нака', 'Бинка', 'Карамел', 'Дъга', 'Мъндо'];
const YARD_TOYS = ['ball', 'car', 'dino', 'plush', 'blocks', 'duck', 'hoop', 'bucket', 'robot', 'puzzle'];
const VEHICLE_SPEED = { car: 340, van: 285, horseCart: 155, scooter: 260, motor: 385 };
const VEHICLE_SPEC = {
  car: { max: 340, accel: 270, brake: 430, reverse: 125, turn: 2.35, label: 'колата', kmhMax: 140 },
  van: { max: 285, accel: 195, brake: 350, reverse: 105, turn: 1.95, label: 'буса', kmhMax: 120 },
  horseCart: { max: 155, accel: 95, brake: 190, reverse: 55, turn: 1.55, label: 'каруцата', kmhMax: 60 },
  scooter: { max: 260, accel: 235, brake: 380, reverse: 70, turn: 2.95, label: 'скутера', kmhMax: 100 },
  motor: { max: 385, accel: 345, brake: 470, reverse: 80, turn: 3.05, label: 'мотора', kmhMax: 140 },
};
const KMH_FACTOR = 0.32; // px/s -> км/ч за километража (кола ~109, бус ~91, каруца ~50)
// v5.6: реалистична автопарк палитра — повечето коли са сиви/сребристи/бели/черни, цветните са приглушени
const TRAFFIC_COLORS = ['#c8ccd0', '#9aa0a6', '#e8e8e6', '#2b2e33', '#5b6068', '#7d848c', '#d4d7da', '#3a3f46', '#8a929c', '#f0f0ee', '#44586e', '#6e7f8d', '#7a2e2e', '#5d6e4e', '#8a6d3b', '#4a5d6e', '#6b4a3a', '#374151', '#a8adb3', '#1f2937', '#7d3b3b', '#3f5a52', '#b8bcc0', '#565d66'];
// тегловен списък: обикновените са чести, линейка/пожарна — рядко
const TRAFFIC_TYPES = ['car', 'car', 'car', 'hatch', 'hatch', 'taxi', 'sport', 'suv', 'suv', 'jeep', 'pickup', 'estate', 'cabrio', 'retro', 'ev', 'ev', 'scooter', 'scooter', 'motorcycle', 'motorcycle', 'moped', 'van', 'minibus', 'bus', 'truck', 'limousine', 'policecar', 'ambulance', 'firetruck'];
const WALKER_NAMES = ['Баба Пена', 'Дядо Кольо', 'Леля Мария', 'Чичо Гошо', 'Кака Вики', 'Бате Сашо', 'Леля Руска', 'Дядо Стойчо', 'Кака Ели', 'Чичо Мишо', 'Баба Донка', 'Бате Иво'];
const WALKER_LINES = ['Хубав ден за разходка, а?', 'Чу ли? В града пак има събитие!', 'Играчките на Тошо са навсякъде вече.', 'Внимавай на кръстовището — светофарът работи!', 'Мирише на баница от бистрото…', 'Козите във фермата пак са избягали ли?', 'Днес трафикът е като в столицата!', 'Купих си мече от сайта — детето е щастливо!', 'Конят с каруцата мина преди малко. Красота!', 'Видя ли моторите по булеварда? Бръмчат като оси!', 'Бай Мишо вече купува животни, чу ли?', 'Ако видиш златни зъбни колела из града — събирай ги!'];

const Game = {
  state: 'menu', mapId: 'town', map: null, player: null, npcs: [], animals: [], toys: [], cooldowns: {},
  target: null, fade: 0, fadeDir: 0, pendingMap: null, day: 1, clock: 9 * 60, playtime: 0,
  particles: [], time: 0, driving: null, shake: 0, dreamT: 0,
  traffic: [], birds: [], meetNpcs: {}, particlesPool: [],

  newGame() {
    Save.reset(); this.day = 1; this.clock = 9 * 60; this.playtime = 0; this.driving = null;
    this.player = new Player(75 * TILE + 16, 40 * TILE + 16);
    this.enterMap('town', 75 * TILE + 16, 40 * TILE + 16);
    this.state = 'play'; UI.hud();
  },
  continueGame() {
    this.day = Save.data.day; this.clock = Save.data.clock;
    // playtime се възстановява — иначе реклами/срещи/черен списък (вързани за него) се чупят след презареждане
    this.playtime = Save.data.playtime || 0; this.driving = null;
    if (Save.data.owned.manager && !Save.data.managerPaidDay) Save.data.managerPaidDay = this.day; // стар сейф: Иван не спира
    const p = Save.data.pos || { map: 'town', x: 75 * TILE, y: 40 * TILE };
    const mapId = MAPS[p.map] ? p.map : 'town';
    const m = MAPS[mapId];
    const px = clamp(p.x || 75 * TILE, TILE, (m.w - 1) * TILE), py = clamp(p.y || 40 * TILE, TILE, (m.h - 1) * TILE);
    this.player = new Player(px, py);
    this.enterMap(mapId, px, py);
    this.state = 'play'; UI.hud();
  },
  syncAnimals() { for (const e of this.animals) if (e.src) Object.assign(e.src, { hunger: e.hunger, happy: e.happy, prodT: e.prodT, ready: e.ready, x: e.x, y: e.y, starve: e.starve, ageDays: e.ageDays, adult: e.adult }); },
  enterMap(id, px, py) {
    if (!MAPS[id]) id = 'town';
    this.syncAnimals(); this.mapId = id; this.map = MAPS[id]; this.edgeLock = 1; // секунда без преходи след пристигане
    if (typeof Render !== 'undefined') Render.snapCam = true; // камерата скача веднага — иначе „лети“ през картата
    if (id === 'othertown' && typeof V52 !== 'undefined') V52.hint('map_othertown', '🏙 Другият град: пазар, агро-щанд и вилата. Обратно — по пътя наляво.');
    if (id === 'forest') {
      // отрязаните дървета са пънове, докато не пораснат отново
      for (const key in Save.data.forest.trees) {
        const [tx, ty] = key.split(',').map(Number);
        if (Save.data.playtime >= Save.data.forest.trees[key]) { if (MAPS.forest.grid[ty] && MAPS.forest.grid[ty][tx] === 'o') MAPS.forest.grid[ty][tx] = 'T'; delete Save.data.forest.trees[key]; }
        else if (MAPS.forest.grid[ty] && MAPS.forest.grid[ty][tx] === 'T') MAPS.forest.grid[ty][tx] = 'o';
      }
      if (typeof V52 !== 'undefined') V52.hint('map_forest', '🌲 Гората: бай Кольо е на поляната. Резачка + каруца → трупи по 9 €');
      if (!Save.data.owned.chainsaw || !Save.data.owned.horseCart) setTimeout(() => { if (Game.mapId === 'forest') UI.toast('🌲 Бай Кольо е на поляната на север (следвай пътя): резачка 450 € + кон с каруца 850 € После E до дърво → трупи в каруцата → продай при него по 12 €', 5600, null, { priority: 1, group: 'forest-guide' }); }, 600);
    }
    if (id === 'home') {
      const want = Save.data.owned.computer ? 'c' : '.';
      if (MAPS.home.grid[2][11] !== want) { MAPS.home.grid[2][11] = want; if (typeof Render !== 'undefined') Render.invalidate(MAPS.home); }
    }
    this.npcs = []; this.animals = []; this.toys = []; this.cooldowns = {}; this.traffic = []; this.birds = []; this.meetNpcs = {};
    const def = NPC_DEFS[id] || {};
    (def.teachers || []).forEach(t => this.npcs.push(new NPC('teacher', t.x * TILE + 16, t.y * TILE + 16, t.name, t.wp)));
    (def.police || []).forEach(t => this.npcs.push(new NPC('police', t.x * TILE + 16, t.y * TILE + 16, t.name, t.wp)));
    (def.kids || []).forEach(k => { for (let i = 0; i < k.count; i++) this.npcs.push(new NPC('kid', rand(k.area[0], k.area[2]) * TILE, rand(k.area[1], k.area[3]) * TILE, choice(KID_NAMES), null, k.area)); });
    (def.older || []).forEach(([x, y]) => this.npcs.push(new NPC('older', x * TILE + 16, y * TILE + 16, choice(OLD_NAMES))));
    if (def.keeper) this.npcs.push(new NPC('keeper', def.keeper.x * TILE + 16, def.keeper.y * TILE + 16, def.keeper.name));
    if (def.auctioneer) this.npcs.push(new NPC('auctioneer', def.auctioneer.x * TILE + 16, def.auctioneer.y * TILE + 16, def.auctioneer.name));
    if (def.mom) this.npcs.push(new NPC('mom', def.mom.x * TILE + 16, def.mom.y * TILE + 16, def.mom.name));
    (def.vendors || []).forEach(v => this.npcs.push(new NPC('vendor', v.x * TILE + 16, v.y * TILE + 16, v.name)));
    if (def.shady) this.npcs.push(new NPC('shady', def.shady.x * TILE + 16, def.shady.y * TILE + 16, def.shady.name));
    if (def.dealer) this.npcs.push(new NPC('dealer', def.dealer.x * TILE + 16, def.dealer.y * TILE + 16, def.dealer.name));
    if (def.farmtrader) this.npcs.push(new NPC('farmtrader', def.farmtrader.x * TILE + 16, def.farmtrader.y * TILE + 16, def.farmtrader.name));
    if (def.customs) this.npcs.push(new NPC('customs', def.customs.x * TILE + 16, def.customs.y * TILE + 16, def.customs.name));
    if (def.woodtrader) this.npcs.push(new NPC('woodtrader', def.woodtrader.x * TILE + 16, def.woodtrader.y * TILE + 16, def.woodtrader.name));
    if (def.huntbuyer) this.npcs.push(new NPC('huntbuyer', def.huntbuyer.x * TILE + 16, def.huntbuyer.y * TILE + 16, def.huntbuyer.name));
    // Иван е видим в света, когато е нает — върти се край кошарата/къщата
    if (id === 'town' && Save.data.owned.manager) {
      // Иван е ПРИ животните: влиза през портата и обикаля всяко едно (виж NPC.update)
      const ivan = new NPC('ivan', 163 * TILE + 16, 38 * TILE + 16, 'Помощникът Иван', [[163, 38], [163, 34], [156, 28], [170, 28], [163, 34]]);
      ivan.taskIdx = 0; ivan.taskT = 0; ivan.bub = '🧑‍🌾';
      this.npcs.push(ivan);
    }
    (def.buyers || []).forEach(k => { for (let i = 0; i < k.count; i++) this.npcs.push(new NPC('buyer', rand(k.area[0], k.area[2]) * TILE, rand(k.area[1], k.area[3]) * TILE, choice(BUYER_NAMES), null, k.area)); });
    (def.pets || []).forEach(p => this.npcs.push(new NPC('pet', p.kind === 'dog' ? 'dog' : 'cat', p.area, p.name)));
    (def.toySpots || []).forEach((s, i) => this.toys.push({ x: s.x * TILE + 16, y: s.y * TILE + 16, item: YARD_TOYS[i % YARD_TOYS.length], taken: false, respawn: 0 }));
    if (id === 'town') for (const a of Save.data.farm.animals) { const e = new Animal(a); e.src = a; this.animals.push(e); }
    // срещи от Месинджъра
    for (const m of Save.data.msgs.msgr) if (m.status === 'accepted' && m.expire > Save.data.playtime && m.map === id) this.spawnMeetingNpc(m);
    if (id === 'town' || id === 'othertown') {
      // пешеходци по тротоарите — градът да е жив (по-малко при ниско качество/дъжд)
      const lowQ = Save.data.settings && Save.data.settings.quality === 'low';
      const nWalk = lowQ ? 4 : Save.data.rain ? 5 : 9;
      for (let i = 0; i < nWalk; i++) {
        const horiz = Math.random() < 0.62;
        const area = id === 'town'
          ? (horiz ? [rand(4, 50), choice([38.5, 45.5]), rand(66, 184), 0] : [choice([56.5, 63.5]), rand(4, 34), 0, rand(48, 80)])
          : [rand(3, 48), choice([13.5, 20.5]), rand(3, 48), 0];
        if (horiz || id !== 'town') { area[2] = Math.max(area[0] + 8, area[2]); area[3] = area[1]; }
        else { area[2] = area[0]; area[3] = Math.max(area[1] + 8, area[3]); }
        this.npcs.push(new NPC('walker', area[0] * TILE, area[1] * TILE, choice(WALKER_NAMES), null, area));
      }
      Traffic.build(this); Birds.build(this);
    }
    if (this.player) {
      this.player.x = px; this.player.y = py; this.player.channel = null;
      // v5.6: сейф/преход в твърда плочка (сграда/вода) не заклещва играча —
      // търсим най-близката свободна плочка наоколо (спирала до 7 плочки).
      if (isSolid(this.map, px, py)) {
        outer: for (let rad = 1; rad <= 7; rad++) for (let oy = -rad; oy <= rad; oy++) for (let ox = -rad; ox <= rad; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== rad) continue;
          const cx = px + ox * TILE, cy = py + oy * TILE;
          if (!isSolid(this.map, cx, cy)) { this.player.x = cx; this.player.y = cy; break outer; }
        }
      }
    }
  },
  goMap(id, px, py) { this.pendingMap = [id, px, py]; this.fadeDir = 1; },
  spawnMeetingNpc(m) {
    if (Game.meetNpcs[m.id]) return;
    const street = m.type === 'street';
    const kind = street ? 'buyer' : 'kid';
    const n = new NPC(kind, m.place[0] * TILE + 16, m.place[1] * TILE + 16, m.name, null, [m.place[0] - 1, m.place[1] - 1, m.place[0] + 1, m.place[1] + 1]);
    n.want = street
      ? { item: m.item, max: m.price || 80, strikes: 0, counter: null }
      : { item: m.item, max: Math.round((ITEMS[m.item].v || 5) * Economy.saleMult() * 1.25), strikes: 0, counter: null };
    n.meetId = m.id; n.bub = street ? '💸' : '💬';
    this.npcs.push(n); this.meetNpcs[m.id] = n;
  },
  removeMeetingNpc(id) { const n = this.meetNpcs[id]; if (n) { this.npcs = this.npcs.filter(x => x !== n); delete this.meetNpcs[id]; } },
  // паркирани превозни средства на текущата карта
  vehiclesHere() { const out = []; for (const t of ['car', 'van', 'horseCart', 'scooter', 'motor']) { const v = Save.data.vehicles[t]; if (Save.data.owned[t] && v && v.map === this.mapId && this.driving !== t) out.push({ type: 'vehicle', v: t, x: v.x, y: v.y, dir: v.dir || 0, label: (t === 'car' ? 'Качи се в колата' : t === 'van' ? 'Качи се в буса (товар ' + Economy.vanCargoCount() + '/99)' : t === 'scooter' ? '🛵 Качи се на скутера (↑ газ · ↓ спирачка · ←/→)' : t === 'motor' ? '🏍 Качи се на мотора (↑ газ · ↓ спирачка · ←/→)' : '🐴 Качи се на каруцата (дърва ' + Save.data.forest.cartWood + '/' + Save.data.forest.cartCap + ')') }); } return out; }
};

function isSolid(map, px, py) { const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true; return SOLID.includes(map.grid[ty][tx]); }
function tileAt(map, px, py) { const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return 'H'; return map.grid[ty][tx]; }
function angleDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function canSee(npc, px, py, range = 7.5 * TILE, fov = 0.9) {
  const d = dist(npc.x, npc.y, px, py); if (d > range) return false;
  const a = Math.atan2(py - npc.y, px - npc.x); if (Math.abs(angleDiff(a, npc.dir)) > fov) return false;
  for (let t = 14; t < d - 8; t += 10) if (isSolid(Game.map, npc.x + Math.cos(a) * t, npc.y + Math.sin(a) * t)) return false;
  return true;
}
// v5.6: колизия по целия периметър (не само 4 ъгъла — ъглите пропускаха
// твърда плочка по средата на ръба и героят „минаваше“ през ъгли на сгради)
// + подстъпки при голямо преместване (нисък FPS / бърза кола), за да няма тунелиране.
function _freeAt(m, x, y, r) {
  const step = 9;
  for (let ox = -r; ox <= r; ox += step) if (isSolid(m, x + ox, y - r) || isSolid(m, x + ox, y + r)) return false;
  for (let oy = -r; oy <= r; oy += step) if (isSolid(m, x - r, y + oy) || isSolid(m, x + r, y + oy)) return false;
  return !isSolid(m, x + r, y + r) && !isSolid(m, x - r, y - r) && !isSolid(m, x + r, y - r) && !isSolid(m, x - r, y + r);
}
function moveWithCollision(e, dx, dy, r) {
  const m = Game.map;
  const distMove = Math.hypot(dx, dy), steps = Math.max(1, Math.ceil(distMove / 10));
  for (let i = 0; i < steps; i++) {
    const nx = e.x + dx / steps;
    if (_freeAt(m, nx, e.y, r)) e.x = nx;
    const ny = e.y + dy / steps;
    if (_freeAt(m, e.x, ny, r)) e.y = ny;
  }
}
// v5.6: ако целта е недостижима (в сграда/ограда/езеро), NPC/животното не
// блъска стена завинаги — след ~1.2 сек без напредък се отказва от целта.
function stuckCheck(e, dt, wantSpeed) {
  const moved = Math.hypot(e.x - (e._lx === undefined ? e.x : e._lx), e.y - (e._ly === undefined ? e.y : e._ly));
  e._lx = e.x; e._ly = e.y;
  if (moved < wantSpeed * dt * 0.25) e._stuckT = (e._stuckT || 0) + dt; else e._stuckT = 0;
  if (e._stuckT > 1.2) { e._stuckT = 0; return true; }
  return false;
}

class Player {
  constructor(x, y) { this.x = x; this.y = y; this.r = 10; this.dir = 0; this.moving = false; this.channel = null; this.bob = 0; this.bike = false; this.petCd = 0; this.speed = 0; this.steer = 0; this.gas = 0; this.braking = false; this.handbrake = false; this.wheelAngle = 0; this._hoofDist = 0; this._specKey = ''; this._spec = null; }
  get speedMax() {
    if (Game.driving) { const up = (Save.data.vehiclesUp && Save.data.vehiclesUp[Game.driving]) || 0; return VEHICLE_SPEC[Game.driving].max * (1 + up * 0.12); }
    const h = Save.data.needs ? Save.data.needs.hunger : 100;
    const hungerMult = h < 15 ? 0.68 : h < 30 ? 0.82 : h < 50 ? 0.93 : 1;
    return ((this.bike && Game.map.outdoor) ? 235 : 140) * hungerMult;
  }
  get radius() { return Game.driving ? ((Game.driving === 'scooter' || Game.driving === 'motor') ? 11 : 14) : this.r; }
  update(dt) {
    this.petCd = Math.max(0, this.petCd - dt);
    if (Game.driving) { this.updateDriving(dt); this.edgeCheck(); return; }
    let mx, my;
    if (typeof R3D !== 'undefined' && R3D.active) {
      // v6.0 3D първо лице: W/S напред-назад по посоката на погледа, A/D странично,
      // ←/→ завъртане (мишката/плъзгането въртят погледа през R3D). Скоростта и
      // колизиите са същите като в 2D — променя се само посоката на движение.
      const k = Input.keys;
      let fwd = (k['KeyW'] || k['ArrowUp'] ? 1 : 0) - (k['KeyS'] || k['ArrowDown'] ? 1 : 0);
      let strafe = (k['KeyD'] ? 1 : 0) - (k['KeyA'] ? 1 : 0);
      let turn = (k['ArrowRight'] ? 1 : 0) - (k['ArrowLeft'] ? 1 : 0);
      if (Input.joy.active) { if (Math.abs(Input.joy.y) > 0.15) fwd = -Input.joy.y; if (Math.abs(Input.joy.x) > 0.15) { strafe = Input.joy.x; turn = 0; } }
      if (turn) this.dir += turn * dt * 2.4;
      const d = Math.hypot(fwd, strafe); if (d > 1) { fwd /= d; strafe /= d; }
      const v = R3D.moveVec(this.dir, fwd, strafe); mx = v.x; my = v.y;
    } else { const ax = Input.axis(); mx = ax.x; my = ax.y; }
    this.moving = Math.hypot(mx, my) > 0.05;
    if (this.moving) {
      moveWithCollision(this, mx * this.speedMax * dt, my * this.speedMax * dt, this.radius); if (!(typeof R3D !== 'undefined' && R3D.active)) this.dir = Math.atan2(my, mx);
      this.bike = Save.data.owned.bike;
      if (this.channel) { this.channel = null; UI.toast('Действието беше прекъснато — стой неподвижно!'); }
    }
    this.bob += dt * (this.moving ? 10 : 3);
    if (this.channel) {
      this.channel.t += dt;
      if (this.channel.kind === 'tree' && Game.time - (this.channel.sfxT || 0) > 0.24) { this.channel.sfxT = Game.time; SFX.play('chainsaw'); Game.burst(this.channel.tx * TILE + 16, this.channel.ty * TILE + 18, '#d9a05b', 3); }
      if (this.channel.t >= this.channel.dur) { const ch = this.channel; this.channel = null; if (ch.kind === 'tree') Economy.chopTree(ch.tx, ch.ty); else completeSteal(ch.target); }
    }
    const key = Math.floor(this.x / TILE) + ',' + Math.floor(this.y / TILE);
    const d = Game.map.doors && Game.map.doors[key];
    if (d && !Game.pendingMap && Game.fadeDir === 0) {
      if (d[0] === 'villa' && !Save.data.owned.villa) {
        if (!this._villaT || Game.time - this._villaT > 6) { this._villaT = Game.time; UI.toast('🔒 Частно имение. Продава се на ОЛХ (компютъра).', 3000); }
      } else Game.goMap(d[0], d[1] * TILE + 16, d[2] * TILE + 16);
    }
    this.edgeCheck();
  }
  // Шофиране: ↑/W газ · ↓/S спирачка/задна · ←/→ или A/D волан · Space ръчна · H клаксон.
  // Същото важи за кола, бус И кон с каруца. Ускорение, инерция, завой според скоростта.
  updateDriving(dt) {
    const upLvl = (Save.data.vehiclesUp && Save.data.vehiclesUp[Game.driving]) || 0;
    const specKey = Game.driving + ':' + upLvl;
    if (this._specKey !== specKey) { // кеширана спецификация — без Object.assign на всеки кадър
      const b = VEHICLE_SPEC[Game.driving];
      this._spec = { max: b.max * (1 + upLvl * 0.12), accel: b.accel * (1 + upLvl * 0.18), brake: b.brake * (1 + upLvl * 0.1), reverse: b.reverse, turn: b.turn, kmhMax: b.kmhMax };
      this._specKey = specKey;
    }
    const spec = this._spec, inp = Input.driveInput();
    if (typeof Fuel !== 'undefined' && Fuel.isFuelVehicle(Game.driving) && !Fuel.hasFuel(Game.driving)) { if (inp.gas > 0) Fuel.emptyWarn(Game.driving); inp.gas = 0; if (this.speed <= 8) inp.brake = 0; } // празен резервоар: няма газ/задна, спирачката работи
    this.gas = inp.gas; this.braking = inp.brake > 0 || inp.hand > 0; this.handbrake = inp.hand > 0;
    // воланът се връща плавно към центъра
    this.steer += clamp(inp.steer - this.steer, -dt * 7, dt * 7);
    if (inp.hand > 0) {
      // ръчна спирачка (Space / бутон 🅿): силно спиране; при кола/бус позволява по-остър завой (дрифт)
      const dec = (Game.driving === 'horseCart' ? 320 : (Game.driving === 'scooter' || Game.driving === 'motor') ? 620 : 560) * dt;
      this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), dec);
      if (Math.abs(this.speed) > 120 && Math.random() < 0.25) Game.puff(this.x - Math.cos(this.dir) * 18, this.y - Math.sin(this.dir) * 18, 'rgba(70,70,70,0.65)');
    } else {
      if (inp.gas > 0) this.speed += spec.accel * inp.gas * dt;
      if (inp.brake > 0) {
        if (this.speed > 8) { this.speed -= spec.brake * inp.brake * dt; if (this.speed > 150 && Math.random() < 0.08) SFX.play('brake'); }
        else this.speed -= spec.accel * 0.55 * inp.brake * dt; // задна скорост
      }
    }
    // съпротивление / инерция
    const drag = Game.driving === 'horseCart' ? 55 : (Game.driving === 'scooter' || Game.driving === 'motor') ? 26 : 38;
    if (!inp.gas && !inp.brake && !inp.hand) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), drag * dt);
    this.speed -= this.speed * 0.12 * dt;
    this.speed = clamp(this.speed, -spec.reverse, spec.max);
    if (Math.abs(this.speed) < 2 && !inp.gas && !inp.brake) this.speed = 0;
    // завиване: само в движение; на висока скорост по-плавно, с ръчна — по-остро; на задна посоката се обръща
    const speedRatio = clamp(Math.abs(this.speed) / spec.max, 0, 1);
    let turnRate = spec.turn * (0.3 + speedRatio * 0.85) * (1 - speedRatio * speedRatio * 0.28) * Math.sign(this.speed || 1);
    if (inp.hand > 0 && Game.driving !== 'horseCart') turnRate *= 1.45;
    if (Math.abs(this.speed) > 4) this.dir += this.steer * turnRate * dt;
    this.moving = Math.abs(this.speed) > 4;
    const ox = this.x, oy = this.y;
    moveWithCollision(this, Math.cos(this.dir) * this.speed * dt, Math.sin(this.dir) * this.speed * dt, this.radius);
    const moved = Math.hypot(this.x - ox, this.y - oy), wanted = Math.abs(this.speed) * dt;
    this.wheelAngle += (this.speed * dt) / 9; // колелата/спиците се въртят според реалната скорост
    if (typeof V51 !== 'undefined') V51.driveTick(moved, Math.abs(this.speed) * KMH_FACTOR);
    if (typeof Fuel !== 'undefined') Fuel.consume(Game.driving, moved, speedRatio, inp.gas);
    if (wanted > 1 && moved < wanted * 0.35) { // удар в стена/дърво/сграда
      if (Math.abs(this.speed) > 90) { Game.shake = Math.max(Game.shake, 4); SFX.play('hammer'); UI.toast(choice(['Бум! ' + (Game.driving === 'horseCart' ? 'Конят те гледа осъдително.' : 'Бронята помни.'), 'Стената спечели този рунд. Спирачката е ↓ / S, ръчната — Space.']), 2200); }
      this.speed *= 0.25;
    }
    // лек сблъсък с трафика — забавя, не чупи играта
    for (const c of Game.traffic) {
      if (dist(this.x, this.y, c.x, c.y) < 34 && Math.abs(this.speed) > 40) {
        this.speed *= 0.55; Game.shake = Math.max(Game.shake, 2.5); SFX.play('horn');
        if (Game.time - (this._bumpT || -99) > 4) { this._bumpT = Game.time; UI.toast('Опа! Леко чукване в трафика. Шофьорът маха с юмрук.', 2200); }
        break;
      }
    }
    this.bob += dt * (2 + speedRatio * 8);
    if (Game.driving !== 'horseCart' && inp.gas && Math.random() < 0.35) Game.puff(this.x - Math.cos(this.dir) * ((Game.driving === 'scooter' || Game.driving === 'motor') ? 18 : 24), this.y - Math.sin(this.dir) * ((Game.driving === 'scooter' || Game.driving === 'motor') ? 18 : 24), 'rgba(120,120,120,0.7)');
    if (Math.abs(this.steer) > 0.65 && speedRatio > 0.55 && Math.random() < 0.3) Game.puff(this.x - Math.cos(this.dir) * 16, this.y - Math.sin(this.dir) * 16, 'rgba(60,60,60,0.55)');
    if (Game.driving === 'horseCart' && this.moving) {
      if (Math.random() < 0.12) Game.puff(this.x - Math.cos(this.dir) * 30, this.y - Math.sin(this.dir) * 30, 'rgba(180,150,110,0.6)');
      this._hoofDist += moved; // копита и скърцане според изминатото разстояние
      if (this._hoofDist > 46) { this._hoofDist = 0; SFX.play('hoof'); if (Math.random() < 0.3) SFX.play('creak'); }
    }
  }
  edgeCheck() {
    if (Game.pendingMap || Game.fadeDir !== 0 || Game.edgeLock > 0) return;
    const tx = this.x / TILE, ty = this.y / TILE;
    if (Game.mapId === 'town' && tx >= Game.map.w - 2.2 && ty > 36 && ty < 46) Game.goMap('othertown', 3 * TILE, 17 * TILE);
    if (Game.mapId === 'othertown' && tx <= 2.2 && ty > 12 && ty < 22) Game.goMap('town', (MAPS.town.w - 3) * TILE, 42 * TILE);
    if (Game.mapId === 'town' && ty >= Game.map.h - 2.2 && tx > 54 && tx < 66) Game.goMap('forest', 36 * TILE, (MAPS.forest.h - 4) * TILE);
    if (Game.mapId === 'forest' && ty >= Game.map.h - 2.2 && tx > 31 && tx < 41) Game.goMap('town', 60 * TILE, (MAPS.town.h - 4) * TILE);
  }
}

class NPC {
  constructor(kind, x, y, name, wp, area) {
    this.kind = kind; this.x = x; this.y = y; this.name = name; this.wp = wp; this.wpIndex = 0; this.area = area;
    this.dir = rand(Math.PI * 2); this.detection = 0; this.state = 'idle'; this.chaseTimer = 0; this.idle = rand(1, 4);
    this.color = choice(SHIRTS); this.hair = choice(['#3b2a14', '#8b5a2b', '#1f1a14', '#d9a066', '#6b7280', '#111827']); this.skin = choice(['#ffd9b3', '#f1c9a5', '#e8b98a', '#c98d5a']); this.hat = Math.random() < 0.35 ? choice(['#dc2626', '#2563eb', '#f59e0b', '#0f766e', '#7c3aed']) : null; this.bag = Math.random() < 0.45; this.line = choice(WALKER_LINES); this.talkCd = 0; this.talkedDay = 0; // v5.7: казва нещо само веднъж на ден this.bob = rand(6); this.want = null; this.mult = rand(0.8, 1.45); this.target = null; this.tier = randi(0, 2);
    this.sirenT = 0; this.stopT = 0;
    if (kind === 'kid') this.want = Economy.newWant();
    if (kind === 'walker') { this.state = 'walk'; this.target = { x: area[2] * TILE, y: area[3] * TILE }; this.speedWalk = rand(34, 58); }
    if (kind === 'pet') { this.petKind = x === 'cat' ? 'cat' : 'dog'; this.area = y; this.x = rand(y[0], y[2]) * TILE; this.y = rand(y[1], y[3]) * TILE; this.r = 8; }
  }
  update(dt) {
    this.bob += dt * 6;
    if (this.kind === 'teacher') return this.updateTeacher(dt);
    if (this.kind === 'police') return Police.updateOfficer(this, dt);
    if (this.kind === 'ivan') {
      // Иван обикаля ВСИЧКИ животни в кошарата: първо готовите/гладните, после поред.
      // Без заплата чака на портата и не обслужва никого (предупреждението е в отчета).
      const gate = { x: 163.5 * TILE, y: 37.5 * TILE };
      let tx = gate.x, ty = gate.y;
      if (!Site.ivanActive()) { this.bub = '💤'; }
      else {
        const animals = Game.animals.filter(a => !(a.x > 151 * TILE && a.x < 165 * TILE && a.y > 15 * TILE && a.y < 25 * TILE)); // не в сградата на кошарата
        this.taskT = (this.taskT || 0) - dt;
        let target = animals.find(a => a.ready && Economy.isAdult(a)) || animals.find(a => a.hunger < 45);
        if (!target && animals.length) {
          if (this.taskT <= 0) { this.taskIdx = ((this.taskIdx || 0) + 1) % animals.length; this.taskT = 4; }
          target = animals[(this.taskIdx || 0) % animals.length];
        }
        if (target) {
          tx = target.x; ty = target.y;
          this.bub = target.ready ? '🥛' : target.hunger < 45 ? '🌾' : (Save.data.farm.clean < 55 ? '🧹' : '🐐');
          if (this.y > 37.2 * TILE && ty < 36 * TILE) { tx = gate.x; ty = gate.y - TILE; } // първо през портата
        } else this.bub = Save.data.farm.clean < 55 ? '🧹' : '🧑‍🌾';
      }
      const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
      this.state = d > 10 ? 'walk' : 'idle';
      if (d > 10) { this.dir = Math.atan2(dy, dx); moveWithCollision(this, dx / d * 82 * dt, dy / d * 82 * dt, 10); if (stuckCheck(this, dt, 82)) { this.taskIdx = ((this.taskIdx || 0) + 1); this.taskT = 4; } }
      return;
    }
    if (this.kind === 'pet') return this.updatePet(dt);
    if (this.kind === 'walker') {
      this.talkCd = Math.max(0, this.talkCd - dt);
      const p = Game.player;
      if (this.state === 'idle') { this.idle -= dt; if (this.idle <= 0) { const a = this.area; const flip = Math.random() < 0.5; this.target = { x: (flip ? a[0] : a[2]) * TILE + rand(-8, 8), y: (flip ? a[1] : a[3]) * TILE + rand(-8, 8) }; this.state = 'walk'; } }
      else {
        const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy);
        if (d < 7) { this.state = 'idle'; this.idle = rand(1, 5); if (Math.random() < 0.4) this.line = choice(WALKER_LINES); }
        else {
          this.dir = Math.atan2(dy, dx);
          let vx = dx / d * this.speedWalk, vy = dy / d * this.speedWalk;
          // отстъпва, ако играчът (особено с кола) е наблизо
          if (p && dist(p.x, p.y, this.x, this.y) < 1.6 * TILE) { const away = Math.atan2(this.y - p.y, this.x - p.x); vx += Math.cos(away) * 46; vy += Math.sin(away) * 46; if (Game.driving && Math.abs(p.speed || 0) > 120 && this.talkCd <= 0) { this.talkCd = 9; SFX.play('pop'); } } // v5.7: отстъпва мълчаливо, без текст
          moveWithCollision(this, vx * dt, vy * dt, 10);
          if (stuckCheck(this, dt, this.speedWalk)) { this.state = 'idle'; this.idle = rand(0.5, 2); }
        }
      }
      return;
    }
    if (this.kind === 'kid' || this.kind === 'buyer') {
      if (this.state === 'idle') { this.idle -= dt; if (this.idle <= 0) { const a = this.area; this.target = { x: rand(a[0], a[2]) * TILE, y: rand(a[1], a[3]) * TILE }; this.state = 'walk'; } }
      else { const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy); if (d < 6) { this.state = 'idle'; this.idle = rand(1.5, 5); } else { this.dir = Math.atan2(dy, dx); moveWithCollision(this, dx / d * 48 * dt, dy / d * 48 * dt, 10); if (stuckCheck(this, dt, 48)) { this.state = 'idle'; this.idle = rand(0.5, 2); } } }
      return;
    }
    const p = Game.player; if (p && dist(p.x, p.y, this.x, this.y) < 3 * TILE) this.dir = Math.atan2(p.y - this.y, p.x - this.x);
  }
  updatePet(dt) {
    if (this.state === 'idle') { this.idle -= dt; if (this.idle <= 0) { const a = this.area; this.target = { x: rand(a[0], a[2]) * TILE, y: rand(a[1], a[3]) * TILE }; this.state = 'walk'; } }
    else { const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy); if (d < 6) { this.state = 'idle'; this.idle = rand(2, 6); } else { this.dir = Math.atan2(dy, dx); moveWithCollision(this, dx / d * 34 * dt, dy / d * 34 * dt, 8); if (stuckCheck(this, dt, 34)) { this.state = 'idle'; this.idle = rand(0.5, 2); } } }
    const p = Game.player;
    if (p && dist(p.x, p.y, this.x, this.y) < 4 * TILE && Math.random() < 0.005) { SFX.play(this.petKind === 'dog' ? 'bark' : 'meow'); }
  }
  updateTeacher(dt) {
    const p = Game.player, speed = this.state === 'chase' ? 168 : 55;
    const see = p && !UI.isOpen() && !Game.driving ? canSee(this, p.x, p.y) : false;
    if (see) {
      let rate = 30; if (p.channel) rate *= 2.4; if (p.bike) rate *= 1.5;
      if (Game.mapId === 'town' && p.x < 50 * TILE && p.y < 36 * TILE && Economy.carriedToys() > 0) rate *= 1.3;
      this.detection = Math.min(100, this.detection + rate * dt);
    } else this.detection = Math.max(0, this.detection - 22 * dt);
    if (this.detection >= 100 && this.state !== 'chase') { this.state = 'chase'; this.chaseTimer = 7; SFX.play('alert'); UI.toast('„' + choice(['СТОЙ КЪДЕ СИ!', 'Пак ли?!', '„Това ще го кажа на майка ти! И на кмета!“']) + '“ — ' + this.name + ' те гони!'); }
    if (this.state === 'chase') {
      this.dir = Math.atan2(p.y - this.y, p.x - this.x); const d = dist(this.x, this.y, p.x, p.y);
      if (d > 4) moveWithCollision(this, Math.cos(this.dir) * speed * dt, Math.sin(this.dir) * speed * dt, 11);
      if (see) this.chaseTimer = 7; else { this.chaseTimer -= dt; if (this.chaseTimer <= 0) { this.state = 'return'; this.detection = 0; } }
      if (d < 24 && !UI.isOpen()) Economy.caught(this);
      return;
    }
    if (this.detection > 35 && see) { this.dir = Math.atan2(p.y - this.y, p.x - this.x); return; }
    const w = this.wp[this.wpIndex]; const dx = w[0] * TILE + 16 - this.x, dy = w[1] * TILE + 16 - this.y, d = Math.hypot(dx, dy);
    if (d < 6) { if (this.state === 'return' || Math.random() < 0.3) this.wpIndex = (this.wpIndex + 1) % this.wp.length; this.state = 'patrol'; if (Math.random() < 0.25) this.idle = rand(0.5, 2); }
    else if (this.idle > 0) this.idle -= dt;
    else { this.dir = Math.atan2(dy, dx); moveWithCollision(this, dx / d * speed * dt, dy / d * speed * dt, 11); }
  }
}

// ---------- животни ----------
class Animal {
  constructor(a) { Object.assign(this, a); this.dir = rand(6.28); this.bob = rand(6); this.target = null; this.idle = rand(1, 4); this.ready = a.ready || false; this.petT = 0; this.state = 'idle'; }
  update(dt) {
    const T = Economy.ANIMALS[this.type]; this.bob += dt * (T.bob || 5);
    if (this.hunger > 0) this.hunger = Math.max(0, this.hunger - dt / 8);
    if (this.hunger <= 0) { this.starve = (this.starve || 0) + dt; if (this.starve > 120) { Economy.animalEscapes(this); return; } } else this.starve = 0;
    const adult = Economy.isAdult(this);
    if (!adult) { this.ready = false; this.prodT = 0; } // малките растат, не дават продукция
    else if (this.hunger >= 25 && !this.ready) {
      const clean = Save.data.farm.clean === undefined ? 80 : Save.data.farm.clean;
      const cleanMult = clean < 30 ? 0.7 : clean > 80 ? 1.1 : 1;
      this.prodT += dt * (this.happy > 80 ? 1.3 : 1) * (Save.data.owned.bigfence ? 1.2 : 1) * cleanMult;
      if (this.prodT >= T.every) { this.prodT = 0; this.ready = true; if (T.auto || (Save.data.owned.milker && (this.type === 'goat' || this.type === 'cow'))) Economy.collectAnimal(this, true); }
    }
    this.petT = Math.max(0, this.petT - dt);
    // разходка из пасището
    const P = Game.map.pasture || [0, 0, 1, 1];
    if (this.state === 'walk') { const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy); if (d < 5) { this.state = 'idle'; this.idle = rand(2, 6); } else { this.dir = Math.atan2(dy, dx); const sp = Economy.isAdult(this) ? 22 : 30; moveWithCollision(this, dx / d * sp * dt, dy / d * sp * dt, 9); if (stuckCheck(this, dt, sp)) { this.state = 'idle'; this.idle = rand(1, 3); } } }
    else { this.idle -= dt; if (this.idle <= 0) { this.state = 'walk'; this.target = { x: rand(P[0] + 1, P[2] - 1) * TILE, y: rand(P[1] + 1, P[3] - 1) * TILE }; } }
  }
}

// ---------- трафик по пътищата (v5.7: фиксиран по платна, дясно движение) ----------
// Пътят е 4 плочки широк (128 px) = 2 платна по 64 px. Центровете на платната
// са на 1/4 и 3/4 от ширината, а движението е ДЯСНО (като в България):
//   изток (→)  по южната лента,  запад (←) по северната,
//   юг   (↓)  по западната лента, север (↑) по източната.
// Колата НИКОГА не напуска центъра на своето платно: на права линия
// напречната координата е точно lane, а завоят в кръстовището е дъга
// (четвърт окръжност) от входящото към изходящото платно — без телепорт,
// без криволичене (моторите вече не лавират), без каране по тротоар/трева.
const TRAFFIC_LANES = {
  // град: хоризонтален път редове 40–43, вертикален булевард колони 58–61
  town: {
    x: { '1': 43 * TILE, '-1': 41 * TILE },   // → южна лента y=1376, ← северна y=1312
    y: { '1': 59 * TILE, '-1': 61 * TILE },   // ↓ западна лента x=1888, ↑ източна x=1952
    ix: 60 * TILE, iy: 42 * TILE,            // център на кръстовището (1920, 1344)
  },
  // друг град: хоризонтален път редове 15–18, без кръстовище
  othertown: {
    x: { '1': 18 * TILE, '-1': 16 * TILE },   // → y=576, ← y=512
    y: null, ix: null, iy: null,
  },
};
const Traffic = {
  // светофар на кръстовището в града: зелено + жълто за всяка посока,
  // с „всички червени“ паузи (14–16 и 30–32), за да се изпразни кръстовището.
  lightFor(axis, t) {
    const ph = (t === undefined ? Game.time : t) % 32;
    if (axis === 'x') return ph < 12 ? 'green' : ph < 14 ? 'yellow' : 'red';
    return ph >= 16 && ph < 28 ? 'green' : ph >= 28 && ph < 30 ? 'yellow' : 'red';
  },
  lanes(mapId) { return TRAFFIC_LANES[mapId] || TRAFFIC_LANES.town; },
  laneFor(mapId, axis, dir) { const L = this.lanes(mapId); return L[axis] ? L[axis][String(dir)] : null; },
  heading(axis, dir) { return axis === 'x' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2); },
  build(G) {
    const m = G.map; if (!m || !m.outdoor || m.id === 'forest') return;
    const lowQ = Save.data.settings && Save.data.settings.quality === 'low';
    const add = (axis, dir, pos) => {
      const type = choice(TRAFFIC_TYPES);
      const fast = type === 'sport' || type === 'ambulance' || type === 'firetruck' || type === 'motorcycle';
      const slow = type === 'truck' || type === 'bus' || type === 'minibus' || type === 'scooter' || type === 'moped';
      const lane = this.laneFor(m.id, axis, dir);
      G.traffic.push({
        axis, lane, dir, type,
        color: type === 'ambulance' ? '#f8fafc' : type === 'firetruck' ? '#dc2626' : type === 'policecar' ? '#f8fafc' : type === 'taxi' ? '#facc15' : choice(TRAFFIC_COLORS),
        x: axis === 'x' ? pos : lane, y: axis === 'x' ? lane : pos,
        speed: rand(80, 140), cruise: type === 'motorcycle' ? rand(170, 215) : fast ? rand(165, 205) : slow ? rand(85, 125) : rand(115, 175),
        honkT: rand(4, 20), brake: false, blink: 0, turnPlan: 0, turnCd: rand(2, 8), wheel: rand(6),
        ox: 0, oy: 0, vdir: this.heading(axis, dir), turn: null, accel: 0,
      });
    };
    if (m.id === 'town') {
      const nh = lowQ ? 7 : 11, nv = lowQ ? 5 : 8; // 19 коли в града (12 при ниско качество)
      // равномерно разпределение по всяко платно, без начални застъпвания
      for (let i = 0; i < nh; i++) { const dir = i % 2 ? -1 : 1, n = Math.ceil(nh / 2); add('x', dir, (((Math.floor(i / 2) + 0.5) / n + (dir > 0 ? 0.13 : 0.31)) % 1) * m.w * TILE); }
      for (let i = 0; i < nv; i++) { const dir = i % 2 ? -1 : 1, n = Math.ceil(nv / 2); add('y', dir, (((Math.floor(i / 2) + 0.5) / n + (dir > 0 ? 0.02 : 0.31)) % 1) * m.h * TILE); }
    } else {
      const n = lowQ ? 5 : 8;
      for (let i = 0; i < n; i++) { const dir = i % 2 ? -1 : 1, nn = Math.ceil(n / 2); add('x', dir, (((Math.floor(i / 2) + 0.5) / nn + (dir > 0 ? 0.13 : 0.31)) % 1) * m.w * TILE); }
    }
  },
  // Завой по дъга: от входящото платно към изходящото. Връща обект с
  // център/радиус/ъгли или null, ако такъв завой не съществува.
  // turnPlan: -1 = наляво, +1 = надясно (спрямо посоката на движение).
  makeTurn(c, side) {
    const L = this.lanes(Game.mapId);
    if (!L.ix) return null;
    const inAxis = c.axis, inDir = c.dir;
    const outAxis = inAxis === 'x' ? 'y' : 'x';
    // надясно (+1): посоката се върти по часовниковата стрелка в екранни
    // координати (→ става ↓, ↓ става ←); наляво (-1) — обратното.
    const outDir = inAxis === 'x' ? (side > 0 ? inDir : -inDir) : (side > 0 ? -inDir : inDir);
    const inLane = this.laneFor(Game.mapId, inAxis, inDir);
    const outLane = this.laneFor(Game.mapId, outAxis, outDir);
    // ъгълът, където входящото и изходящото платно се пресичат
    const corner = inAxis === 'x' ? { x: outLane, y: inLane } : { x: inLane, y: outLane };
    // десен завой = малка дъга (r=32) в ъгъла; ляв = голяма дъга (r=96)
    // през центъра на кръстовището, както в реалното движение.
    const r = side > 0 ? TILE : 3 * TILE;
    const hIn = this.heading(inAxis, inDir), hOut = this.heading(outAxis, outDir);
    const entry = { x: corner.x - Math.cos(hIn) * r, y: corner.y - Math.sin(hIn) * r };
    const exit = { x: corner.x + Math.cos(hOut) * r, y: corner.y + Math.sin(hOut) * r };
    const nx = Math.cos(hIn + side * Math.PI / 2), ny = Math.sin(hIn + side * Math.PI / 2);
    const cx = entry.x + nx * r, cy = entry.y + ny * r;
    const a0 = Math.atan2(entry.y - cy, entry.x - cx);
    return {
      cx, cy, r, a0, a1: a0 + side * Math.PI / 2, side,
      entryX: entry.x, entryY: entry.y, exitX: exit.x, exitY: exit.y,
      inAxis, inDir, outAxis, outDir, outLane, prog: 0,
    };
  },
  // Две коли са в един поток, ако са на едно платно в една посока, или
  // предната завива ОТ платното на задната, или задната завива КЪМ
  // платното на предната. Кръстосващият трафик НЕ е „кола отпред“ —
  // преди завойна кола спираше заради чакаща на стоп-линията насрещна
  // и кръстовището блокираше кръгово.
  sameFlow(c, o) {
    const ck = c.turn ? [c.turn.outAxis, c.turn.outDir, c.turn.outLane] : [c.axis, c.dir, c.lane];
    const ok = o.turn ? [o.turn.outAxis, o.turn.outDir, o.turn.outLane] : [o.axis, o.dir, o.lane];
    if (ck[0] === ok[0] && ck[1] === ok[1] && Math.abs(ck[2] - ok[2]) < 8) return true;
    if (o.turn && !c.turn && o.turn.inAxis === c.axis && o.turn.inDir === c.dir) return true;
    return false;
  },
  update(dt) {
    const G = Game, m = G.map; if (!m || !m.outdoor) return;
    const p = G.player;
    const L = this.lanes(m.id);
    const weatherMult = Save.data.rain ? 0.86 : (typeof V51 !== 'undefined' && V51.weatherKind() === 'cloudy' ? 0.96 : 1);
    const eventMult = (typeof V51 !== 'undefined' && V51.eventId() === 'traffic') ? 0.72 : 1;
    const GAP = 78;       // желана дистанция до предната кола (център до център)
    const MIN_GAP = 66;   // твърд минимум — колите никога не се застъпват
    for (const c of G.traffic) {
      // стари обекти (тестове/миграция) се нормализират към платното си
      if (c.lane === undefined || c.lane === null) c.lane = this.laneFor(m.id, c.axis, c.dir);
      if (!c.turn && c.axis === 'x') c.y = c.lane;
      if (!c.turn && c.axis === 'y') c.x = c.lane;
      c.ox = 0; c.oy = 0; // v5.7: няма визуален offset — позицията Е на платното
      let target = c.cruise * weatherMult * eventMult;
      c.brake = false; c.blink = 0;
      c.turnCd = Math.max(0, (c.turnCd || 0) - dt);
      const heading = c.turn ? c.vdir : this.heading(c.axis, c.dir);
      const hx = Math.cos(heading), hy = Math.sin(heading);

      // --- кола отпред: същата посока на движение и близка траектория ---
      // Работи и по време на завой: гледаме проекцията напред по посоката.
      for (const o of G.traffic) {
        if (o === c || !this.sameFlow(c, o)) continue;
        const dx = o.x - c.x, dy = o.y - c.y;
        const ahead = dx * hx + dy * hy;
        const sideDist = Math.abs(-dx * hy + dy * hx);
        if (ahead > 0 && ahead < GAP + 70 && sideDist < 30) {
          // плавно приближаване: колкото по-близо, толкова по-бавно
          const want = ahead <= MIN_GAP ? 0 : Math.max(0, o.speed * Math.min(1, (ahead - MIN_GAP) / 70));
          if (want < target) { target = want; c.brake = true; }
        }
      }
      // --- играч отпред по платното — спира плавно и (рядко) бипи ---
      if (p) {
        const dx = p.x - c.x, dy = p.y - c.y;
        const ahead = dx * hx + dy * hy;
        const sideDist = Math.abs(-dx * hy + dy * hx);
        if (ahead > 0 && ahead < 110 && sideDist < 30) {
          const want = ahead < 52 ? 0 : Math.max(0, (ahead - 52) * 1.1);
          if (want < target) { target = want; c.brake = true; }
        }
      }

      if (m.id === 'town' && L.ix) {
        if (!c.turn) {
          // разстояние до точката, в която започва евентуалният завой / стоп-линията
          // стоп-линията е ПРЕДИ пешеходната пътека (центърът на колата
          // спира на 4.9 плочки от центъра на кръстовището)
          const stopAt = c.axis === 'x' ? L.ix - c.dir * 4.9 * TILE : L.iy - c.dir * 4.9 * TILE;
          const distStop = c.axis === 'x' ? (stopAt - c.x) * c.dir : (stopAt - c.y) * c.dir;
          const approaching = distStop > -4.5 * TILE && distStop < 9 * TILE; // до входната точка на завоя, която е след стоп-линията
          if (approaching) {
            if (!c._decided && distStop > 4 * TILE) {
              c._decided = true; // едно решение за това преминаване: 55% направо
              if (c.turnCd <= 0 && Math.random() < 0.45) {
                c.turnPlan = Math.random() < 0.5 ? -1 : 1; // -1 наляво, +1 надясно
                c._turn = this.makeTurn(c, c.turnPlan);
                if (!c._turn) c.turnPlan = 0;
              }
            }
            if (c.turnPlan) c.blink = c.turnPlan;
            const emergency = c.type === 'ambulance' || c.type === 'firetruck';
            const light = this.lightFor(c.axis);
            // стоп-линия: спира ПРЕДИ кръстовището на червено/жълто (без спешните)
            if (!emergency && distStop > 0 && light !== 'green') {
              const want = distStop < 14 ? 0 : Math.max(0, distStop * 0.85);
              if (want < target) { target = want; c.brake = true; }
            }
            // не влизай в заето кръстовище: кола от напречната посока е вътре
            if (distStop > -2.8 * TILE && distStop < 3.2 * TILE) {
              for (const o of G.traffic) {
                if (o === c) continue;
                const oAxis = o.turn ? o.turn.outAxis : o.axis;
                if (oAxis === c.axis && !o.turn) continue;
                if (Math.abs(o.x - L.ix) < 2.6 * TILE && Math.abs(o.y - L.iy) < 2.6 * TILE) {
                  const want = distStop < 14 ? 0 : Math.max(0, distStop * 0.85); // спира на/преди стоп-линията
                  if (want < target) { target = want; c.brake = true; }
                  break;
                }
              }
            }
            // ляв завой: дай предимство на насрещните (както в реалния трафик)
            if (c.turnPlan === -1 && c._turn) {
              const t = c._turn;
              const dEntry = c.axis === 'x' ? (t.entryX - c.x) * c.dir : (t.entryY - c.y) * c.dir;
              if (dEntry > -4 && dEntry < 3.4 * TILE) {
                let oncoming = false;
                for (const o of G.traffic) {
                  if (o === c || o.turn || o.axis !== c.axis || o.dir === c.dir) continue;
                  const oDist = c.axis === 'x' ? (L.ix - o.x) * o.dir : (L.iy - o.y) * o.dir;
                  if (oDist > -3 * TILE && oDist < 7.5 * TILE && o.speed > 12) { oncoming = true; break; }
                }
                if (oncoming && (c._yieldT || 0) < 7) {
                  c._yieldT = (c._yieldT || 0) + dt;
                  const want = dEntry < 16 ? 0 : Math.max(0, (dEntry - 16) * 0.85);
                  if (want < target) { target = want; c.brake = true; }
                }
              }
            }
            // начало на дъгата: стигнали сме входната точка на завоя
            if (c.turnPlan && c._turn) {
              const t = c._turn;
              const dEntry = c.axis === 'x' ? (t.entryX - c.x) * c.dir : (t.entryY - c.y) * c.dir;
              if (dEntry <= 2 && c.speed > 4) {
                c.turn = t; c.x = t.entryX; c.y = t.entryY;
                target = Math.min(target, t.side > 0 ? 78 : 95); // бавно в завоя
              }
            }
          } else if (distStop < -4.5 * TILE) { c.turnPlan = 0; c._turn = null; c._decided = false; c._yieldT = 0; }
        } else {
          target = Math.min(target, c.turn.side > 0 ? 78 : 95);
          c.blink = c.turn.side;
        }
      }

      // --- плавно ускорение/спиране (без внезапни скокове на скоростта) ---
      const accelMax = 62;   // px/s² тръгване
      const brakeMax = 150;  // px/s² спиране
      const dv = clamp(target - c.speed, -brakeMax * dt, accelMax * dt);
      c.accel = dt > 0 ? dv / dt : 0;
      c.speed = Math.max(0, c.speed + dv);
      if (target === 0 && c.speed < 3) c.speed = 0;
      if (c.accel < -25) c.brake = true;
      c.wheel = (c.wheel || 0) + c.speed * dt / 9;

      // --- движение: права линия по платното или дъга в кръстовището ---
      if (c.turn) {
        const t = c.turn;
        const dAng = (c.speed * dt / t.r) * t.side;
        t.prog += Math.abs(dAng);
        const a = t.a0 + t.side * Math.min(t.prog, Math.PI / 2);
        c.x = t.cx + Math.cos(a) * t.r;
        c.y = t.cy + Math.sin(a) * t.r;
        c.vdir = this.heading(t.inAxis, t.inDir) + t.side * Math.min(t.prog, Math.PI / 2);
        if (t.prog >= Math.PI / 2) {
          // излизане точно на изходящото платно
          c.axis = t.outAxis; c.dir = t.outDir; c.lane = t.outLane;
          c.x = t.exitX; c.y = t.exitY;
          if (c.axis === 'x') c.y = c.lane; else c.x = c.lane;
          c.vdir = this.heading(c.axis, c.dir);
          c.turn = null; c._turn = null; c.turnPlan = 0; c.turnCd = rand(12, 26);
        }
      } else if (c.axis === 'x') {
        c.x += c.dir * c.speed * dt;
        c.y = c.lane; // фиксирано на платното — без криволичене
        c.vdir = this.heading(c.axis, c.dir);
        // излизане от картата -> влизане от другата страна на СЪЩОТО платно,
        // само ако мястото е свободно (иначе чака извън екрана)
        if (c.x > m.w * TILE + 3 * TILE || c.x < -3 * TILE) {
          const spawnX = c.dir > 0 ? -3 * TILE : m.w * TILE + 3 * TILE;
          const blocked = G.traffic.some(o => o !== c && !o.turn && o.axis === 'x' && o.dir === c.dir && Math.abs(o.x - spawnX) < 110);
          if (blocked) { c.x = c.dir > 0 ? m.w * TILE + 3 * TILE : -3 * TILE; c.speed = 0; }
          else { c.x = spawnX; c.turnPlan = 0; c._turn = null; c._decided = false; }
        }
      } else {
        c.y += c.dir * c.speed * dt;
        c.x = c.lane;
        c.vdir = this.heading(c.axis, c.dir);
        if (c.y > m.h * TILE + 3 * TILE || c.y < -3 * TILE) {
          const spawnY = c.dir > 0 ? -3 * TILE : m.h * TILE + 3 * TILE;
          const blocked = G.traffic.some(o => o !== c && !o.turn && o.axis === 'y' && o.dir === c.dir && Math.abs(o.y - spawnY) < 110);
          if (blocked) { c.y = c.dir > 0 ? m.h * TILE + 3 * TILE : -3 * TILE; c.speed = 0; }
          else { c.y = spawnY; c.turnPlan = 0; c._turn = null; c._decided = false; }
        }
      }

      // клаксон: рядко и без текст (v5.7: известията са намалени)
      c.honkT = (c.honkT || 0) - dt;
      if (p && c.honkT <= 0 && dist(p.x, p.y, c.x, c.y) < 3.2 * TILE) {
        c.honkT = rand(14, 32);
        SFX.play((c.type === 'motorcycle' || c.type === 'moped' || c.type === 'scooter') ? 'motohorn' : 'horn');
      }
    }
    // твърда сепарация по посоката на движение — никога застъпване,
    // включително след завой или спиране на светофар. Следващият се
    // връща назад по собствената си траектория (платно или дъга).
    for (const c of G.traffic) {
      const heading = c.turn ? c.vdir : this.heading(c.axis, c.dir);
      const hx = Math.cos(heading), hy = Math.sin(heading);
      for (const o of G.traffic) {
        if (o === c) continue;
        const dx = o.x - c.x, dy = o.y - c.y;
        const ahead = dx * hx + dy * hy;
        const sideDist = Math.abs(-dx * hy + dy * hx);
        if (ahead > 0 && ahead < MIN_GAP && sideDist < 26 &&
            (this.sameFlow(c, o) || Math.hypot(dx, dy) < 52)) {
          const push = MIN_GAP - ahead;
          if (c.turn) {
            const t = c.turn;
            t.prog = Math.max(0, t.prog - push / t.r);
            const a = t.a0 + t.side * Math.min(t.prog, Math.PI / 2);
            c.x = t.cx + Math.cos(a) * t.r;
            c.y = t.cy + Math.sin(a) * t.r;
          } else if (c.axis === 'x') { c.x -= c.dir * push; c.y = c.lane; }
          else { c.y -= c.dir * push; c.x = c.lane; }
          c.speed = Math.min(c.speed, o.speed);
        }
      }
    }
  },
  // помощна за тестове/диагностика: отклонение от центъра на платното (px).
  // По време на завой връща разстоянието до дъгата (трябва да е ~0).
  laneDeviation(c, mapId) {
    if (c.turn) return Math.abs(Math.hypot(c.x - c.turn.cx, c.y - c.turn.cy) - c.turn.r);
    const lane = this.laneFor(mapId || Game.mapId, c.axis, c.dir);
    if (lane === null) return 0;
    return Math.abs((c.axis === 'x' ? c.y : c.x) - lane);
  },
  // колата е върху път (R плочка) или в кръстовището — за тестове
  onRoad(c, map) {
    const m = map || Game.map;
    if (!m) return false;
    const tx = Math.floor(c.x / TILE), ty = Math.floor(c.y / TILE);
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true; // извън картата = влиза/излиза
    return m.grid[ty][tx] === 'R';
  },
};


// ---------- птици ----------
const Birds = {
  build(G) {
    const m = G.map; if (!m || !m.outdoor) return;
    for (let i = 0; i < 3; i++) G.birds.push({ x: rand(0, m.w * TILE), y: rand(0, m.h * TILE * 0.4), vx: rand(20, 45) * (Math.random() < 0.5 ? -1 : 1), t: rand(6) });
  },
  update(dt) {
    const m = Game.map; if (!m || !m.outdoor) return;
    const B = Game.birds;
    for (const b of B) { b.x += b.vx * dt; b.y += Math.sin(Game.time * 2 + b.t) * 8 * dt; b.t += dt; }
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i]; if (b.x < -2 * TILE || b.x > m.w * TILE + 2 * TILE) {
        if (Math.random() < 0.6 && Game.mapId === 'town') B.splice(i, 1);
        else { b.x = b.vx > 0 ? -1.5 * TILE : m.w * TILE + 1.5 * TILE; b.y = rand(1, 8) * TILE; }
      }
    }
    if (B.length < 3 && Math.random() < 0.005) B.push({ x: Math.random() < 0.5 ? -1.5 * TILE : m.w * TILE + 1.5 * TILE, y: rand(1, 8) * TILE, vx: rand(25, 45) * (Math.random() < 0.5 ? -1 : 1), t: 0 });
  }
};

// ---------- взаимодействие ----------
function findTarget() {
  const p = Game.player, m = Game.map; let best = null, bd = 1e9;
  const consider = (d, t) => { if (d < bd) { bd = d; best = t; } };
  for (const v of Game.vehiclesHere()) { const d = dist(p.x, p.y, v.x, v.y); if (d < 2 * TILE) consider(d, v); }
  if (Game.driving) {
    for (const n of Game.npcs) {
      if (!['vendor', 'farmtrader', 'customs', 'woodtrader', 'ivan'].includes(n.kind)) continue;
      const d = dist(p.x, p.y, n.x, n.y); if (d < 2.6 * TILE) consider(d, { type: 'npc', npc: n, label: n.name });
    }
    // бензиностанцията се обслужва и от превозното средство (паркирай до колонката, спри и E)
    if (Game.mapId === 'town' && typeof Fuel !== 'undefined' && Fuel.isFuelVehicle(Game.driving)) {
      const d = dist(p.x, p.y, 173 * TILE + 16, 67 * TILE + 16);
      if (d < 4.2 * TILE) consider(d - 25, { type: 'tile', tx: 171, ty: 67, kind: 'fuel', label: '⛽ Бензиностанция — зареди ' + VEHICLE_SPEC[Game.driving].label + ' (' + Fuel.level(Game.driving).toFixed(1) + '/' + Fuel.cap(Game.driving) + ' л)' });
    }
    // митницата се обслужва и от буса (паркирай до рампата, спри и натисни E)
    if (Game.mapId === 'town') {
      const d = dist(p.x, p.y, 139 * TILE + 16, 35 * TILE + 16);
      if (d < 3.2 * TILE) consider(d - 20, { type: 'tile', tx: 139, ty: 34, kind: 'customs', label: 'Митница — натовари стока в буса (' + Economy.vanCargoCount() + '/99)' });
    }
    if (!best) best = { type: 'vehicle', v: Game.driving, label: Math.abs(p.speed || 0) > 45 ? 'Спри първо (↓ спирачка / Space ръчна), после E за излизане' : 'Излез от ' + VEHICLE_SPEC[Game.driving].label };
    return best;
  }
  for (const n of Game.npcs) {
    if (n.kind === 'teacher') continue; const d = dist(p.x, p.y, n.x, n.y); if (d < 1.8 * TILE) {
      const L = { kid: 'Говори с ' + n.name, older: 'Говори с ' + n.name + ' (карти)', keeper: 'Говори с ' + n.name, auctioneer: 'Говори с ' + n.name, mom: 'Говори с мама', vendor: n.name, shady: 'Говори с ' + n.name + ' (тихо)', police: 'Говори с ' + n.name, dealer: 'Говори тихо с ' + n.name, buyer: 'Продай на ' + n.name, pet: n.name + ' 🐾', farmtrader: '🐐 Бай Мишо — купи/продай животни + сено (фермата)', customs: '📦 Митница — вземи вноса с буса', woodtrader: '🪵 Дърварят бай Кольо — резачка, кон с каруца, продажба на дърва', huntbuyer: '🦌 Бай Ловчо — лов (first person) + изкупува дивеч по килограм', ivan: '🧑‍🌾 Говори с Иван (отчет: поръчки + всички животни)', walker: 'Говори с ' + n.name };
      consider(d, { type: 'npc', npc: n, label: n.schedOrderId ? '🧸 Достави поръчката на ' + n.name : (L[n.kind] || n.name) });
    }
  }
  for (const a of Game.animals) { const d = dist(p.x, p.y, a.x, a.y); if (d < 1.4 * TILE) consider(d, { type: 'animal', a, label: a.ready && Economy.isAdult(a) ? 'Вземи от ' + a.name : Economy.isAdult(a) ? 'Погали ' + a.name : 'Погали ' + a.name + ' (' + Economy.ageLabel(a) + ')' }); }
  for (const t of Game.toys) { if (t.taken) continue; const d = dist(p.x, p.y, t.x, t.y); if (d < 1.4 * TILE) consider(d, { type: 'toy', toy: t, label: 'Отнеми ' + Economy.itemName(t.item) }); }
  const ptx = Math.floor(p.x / TILE), pty = Math.floor(p.y / TILE);
  for (let ty = pty - 1; ty <= pty + 1; ty++) for (let tx = ptx - 1; tx <= ptx + 1; tx++) {
    const ch = (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) ? 'H' : m.grid[ty][tx];
    if (ch === 'T' && Game.mapId === 'forest') {
      const d = dist(p.x, p.y, tx * TILE + 16, ty * TILE + 16);
      if (d < 1.9 * TILE) consider(d - 8, { type: 'tree', tx, ty, label: Save.data.owned.chainsaw ? '🪚 Режи дървото (резачка, ~3 сек' + (Economy.cartNear(tx * TILE + 16, ty * TILE + 16, 8) ? ', трупите в каруцата' : Save.data.owned.horseCart ? ' — докарай каруцата наблизо!' : ' — без каруца носиш 5 трупи') + ')' : '🌲 Дърво — трябва ти резачка (450 € при бай Кольо на поляната)' });
      continue;
    }
    const info = tileInfo(ch); if (!info) continue;
    if (Game.cooldowns[tx + ',' + ty] > Game.time) continue;
    if (info.kind === 'computer' && !Save.data.owned.computer && Game.mapId !== 'villa') { consider(dist(p.x, p.y, tx * TILE + 16, ty * TILE + 16) - 10, { type: 'tile', tx, ty, kind: 'nodesk', label: 'Празно бюро (компютър се купува от магазина)' }); continue; }
    let label = info.label;
    if (info.kind === 'customs') label = 'Митница — чака стока: ' + Economy.customsCount() + ' бр. (бус ' + Economy.vanCargoCount() + '/99)';
    consider(dist(p.x, p.y, tx * TILE + 16, ty * TILE + 16) - 10, { type: 'tile', tx, ty, kind: info.kind, label, ch });
  }
  return best;
}
function doInteract(t) {
  if (!t) return;
  if (t.type === 'vehicle') { Economy.enterVehicle(t.v); return; }
  if (t.type === 'animal') {
    const a = t.a;
    if (a.ready) Economy.collectAnimal(a, false); else Economy.petAnimal(a);
    return;
  }
  if (t.type === 'npc') {
    const n = t.npc;
    if (n.schedOrderId && typeof Sched !== 'undefined') { const r = Sched.deliverOrder(n.schedOrderId); if (!r.ok && r.why === 'липсва стока') UI.sched('orders'); }
    else if (n.kind === 'kid') UI.negotiate(n.want, n.name, sold => { n.want = Economy.newWant(); if (n.meetId) Phone.finishMeeting(n.meetId, sold); });
    else if (n.kind === 'older') UI.sellCards(n);
    else if (n.kind === 'keeper') { if (Game.mapId === 'factory') UI.factory(); else if (Game.mapId === 'bistro') UI.bistro(); else if (Game.mapId === 'salon') UI.salon(); else if (Game.mapId === 'gunshop') UI.gunshop(); else UI.shop(); }
    else if (n.kind === 'auctioneer') UI.auction();
    else if (n.kind === 'mom') UI.mom();
    else if (n.kind === 'vendor') { if (n.x < 15 * TILE) UI.market(); else if (n.x < 25 * TILE) UI.agro(); else if (n.x < 32 * TILE) UI.haySeller(); else UI.tavern(); }
    else if (n.kind === 'shady') UI.shady();
    else if (n.kind === 'police') Police.talk(n);
    else if (n.kind === 'dealer') UI.dealer(n);
    else if (n.kind === 'buyer') { if (n.meetId) UI.negotiate(n.want, n.name, sold => Phone.finishMeeting(n.meetId, sold), 'street'); else UI.toast('Клиентите за тази стока идват само по Telegram (канал „Улицата“). На улицата не се продава.'); }
    else if (n.kind === 'pet') Economy.petPet(n);
    else if (n.kind === 'farmtrader') UI.farmTrader();
    else if (n.kind === 'customs') UI.customs();
    else if (n.kind === 'woodtrader') UI.woodTrader();
    else if (n.kind === 'huntbuyer') UI.huntHub();
    else if (n.kind === 'ivan') UI.ivanReport();
    else if (n.kind === 'walker') {
      n.state = 'idle'; n.idle = Math.max(n.idle, 2.5);
      n.dir = Math.atan2(Game.player.y - n.y, Game.player.x - n.x);
      // v5.7: човек на пътя казва нещо САМО ВЕДНЪЖ на ден. Повторно
      // доближаване/натискане същия ден не показва текст отново.
      if (n.talkedDay !== Game.day) {
        n.talkedDay = Game.day;
        UI.toast('💬 ' + n.name + ': „' + n.line + '“', 3400, null, { priority: 2, group: 'npc-talk' });
        SFX.play('pop');
      }
    }
    return;
  }
  if (t.type === 'tile') {
    const key = t.tx + ',' + t.ty;
    switch (t.kind) {
      case 'gather': case 'dig': { const got = Economy.gather(t.kind); Game.cooldowns[key] = Game.time + (t.kind === 'dig' ? 40 : 55); SFX.play('gather'); UI.toast('Намери: ' + got.map(g => Economy.itemName(g[0]) + ' ×' + g[1]).join(', ')); UI.hud(); return; }
      case 'hay': { Save.data.farm.hay++; Game.cooldowns[key] = Game.time + 25; SFX.play('gather'); UI.toast('+1 сено. Пахне на лято и на козя пот.'); return; }
      case 'bench': UI.openBag('craft'); return;
      case 'chest': UI.openBag('inv'); return;
      case 'warehouse': UI.warehouse(); return;
      case 'homeshelf': UI.homeShelf(); return;
      case 'customs': UI.customs(); return;
      case 'woodpile': UI.woodTrader(); return;
      case 'fuel': UI.fuelStation(); return;
      case 'fishing': UI.fishingHub(); return;
      case 'counter': if (Game.mapId === 'tavern') UI.tavern(); else if (Game.mapId === 'factory') UI.factory(); else if (Game.mapId === 'bistro') UI.bistro(); else if (Game.mapId === 'salon') UI.salon(); else if (Game.mapId === 'gunshop') UI.gunshop(); else UI.shop(); return;
      case 'kitchen': UI.kitchen(); return;
      case 'podium': UI.auction(); return;
      case 'kiosk': UI.cardShop(); return;
      case 'computer': UI.os(); return;
      case 'bed': Economy.sleep(); return;
      case 'tv': UI.toast(choice(['По телевизията: „Кози на крайбрежието“ — епизод 12.', 'Реклама: Биопринадлежности „Гошо“ — актуални цени!', 'Новини: Кметът обеща пътен знак на кръстовището. Кръстовището се радва.', '„Какво става, когато две кози се съберат?“ — документален филм.', 'Прожекция: „Вълната се вдига“ — трилър за овце.']), 3500); return;
      case 'barn': Economy.barnAction(); return;
      case 'trough': Economy.feed(); return;
      case 'market': UI.market(); return;
      case 'agro': UI.agro(); return;
      case 'hayseller': UI.haySeller(); return;
      case 'nodesk': UI.toast('Бюрото е празно. Компютър се купува от магазина (350 €).'); return;
      case 'shelf': case 'supply': startChannel({ type: 'tile', tx: t.tx, ty: t.ty, kind: t.kind }); return;
    }
  }
  if (t.type === 'toy') startChannel(t);
  if (t.type === 'tree') {
    if (!Save.data.owned.chainsaw) { SFX.play('deny'); UI.toast('Трябва ти резачка (моторен трион) — 450 € при дърваря бай Кольо на поляната в гората или в магазина.'); return; }
    if (Save.data.forest.cartWood >= Save.data.forest.cartCap && Economy.count('wood') >= 5) { SFX.play('deny'); UI.toast('Каруцата и раницата са пълни с дърва. Продай ги при бай Кольо (9 €/трупа).'); return; }
    Game.player.channel = { t: 0, dur: [2.8, 2.1, 1.5][Save.data.forest.sawLevel || 0], kind: 'tree', tx: t.tx, ty: t.ty, sfxT: 0 };
    Game.player.dir = Math.atan2(t.ty * TILE + 16 - Game.player.y, t.tx * TILE + 16 - Game.player.x);
    SFX.play('chainsaw');
    UI.toast('🪚 Режеш… стой неподвижно!', 1800);
  }
}
function startChannel(target) {
  if (Economy.carriedToys() >= Economy.capacity() && (target.type === 'toy' || target.kind === 'shelf')) { UI.toast('Нямаш място за още играчки! (количката носи повече)'); SFX.play('deny'); return; }
  Game.player.channel = { t: 0, dur: 0.8, target }; SFX.play('steal');
}
function completeSteal(target) {
  let item;
  if (target.type === 'toy') { item = target.toy.item; target.toy.taken = true; target.toy.respawn = Game.time + 90; }
  else { Game.cooldowns[target.tx + ',' + target.ty] = Game.time + 45; item = target.kind === 'shelf' ? choice(YARD_TOYS) : choice(['marker', 'marker', 'glue', 'cardboard', 'paper', 'glue']); }
  Economy.add(item, 1); SFX.play('steal');
  UI.toast('Отнето: ' + Economy.itemName(item) + '  (' + choice(['не те видяха… засега', 'никой не гледа', 'мама не трябва да знае', '„Това не бях аз!“']) + ')');
  UI.hud();
}
Game.particleCap = function () { const q = Save.data.settings && Save.data.settings.quality; const slow = typeof Render !== 'undefined' && Render._frameMs > 24; return q === 'low' || slow ? 130 : q === 'high' ? 340 : 240; };
Game.puff = function (x, y, color) {
  if (this.particles.length >= this.particleCap()) return;
  const q = this.particlesPool.pop() || {}; // object pooling — без алокации в горещия път
  q.x = x; q.y = y; q.vx = rand(-30, 30); q.vy = rand(-40, -10); q.life = rand(0.3, 0.7); q.color = color; q.g = 300; q.s = 2.5;
  this.particles.push(q);
};
Game.confetti = function (x, y, n) {
  const cols = ['#ffcf5c', '#ff6b6b', '#5cf2a8', '#7dd3fc', '#c084fc', '#fda4af'];
  for (let i = 0; i < (n || 36); i++) {
    if (this.particles.length >= this.particleCap() + 80) break;
    const q = this.particlesPool.pop() || {};
    q.x = x + rand(-16, 16); q.y = y - rand(0, 24); q.vx = rand(-95, 95); q.vy = rand(-190, -60);
    q.life = rand(0.9, 1.7); q.color = choice(cols); q.g = 260; q.s = rand(2.4, 4.2);
    this.particles.push(q);
  }
};
Game.burst = function (x, y, color, n = 8) { for (let i = 0; i < n; i++) this.puff(x + rand(-6, 6), y + rand(-6, 6), color); };
