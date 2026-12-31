'use strict';
/* =====================================================================
   06_render.js — Canvas 2D: кеширани блокове плочки, сгради, герои, животни,
                  превозни средства, полезрение, лампи нощем, мини-карта
   ===================================================================== */
const CH = 8; // блок 8×8 плочки
const CHUNK_PAD = 72; // поле около блока: табели/корони на дървета, които стърчат извън блока, не се режат
const BUILDINGS = {
  town: [
    { x: 9, y: 6, w: 27, h: 13, roof: '#a9604c', wall: '#e8dcc0', sign: 'ДЕТСКА ГРАДИНА „СЛЪНЦЕ“' },
    { x: 70, y: 8, w: 15, h: 11, roof: '#96503e', wall: '#e6dbc2', sign: 'КЪЩАТА' },
    { x: 87, y: 8, w: 9, h: 9, roof: '#6e747c', wall: '#c2c6cc', sign: 'ГАРАЖ' },
    { x: 70, y: 26, w: 11, h: 9, roof: '#3d7a6e', wall: '#ece5d2', sign: 'МАГАЗИН' },
    { x: 96, y: 26, w: 15, h: 11, roof: '#74566a', wall: '#ddd2da', sign: 'ТЪРГ' },
    { x: 112, y: 26, w: 8, h: 9, roof: '#8a5a30', wall: '#dccbaa', sign: 'СКЛАД' },
    { x: 70, y: 50, w: 35, h: 17, roof: '#55647a', wall: '#d5dae0', sign: 'УЧИЛИЩЕ' },
    { x: 152, y: 16, w: 12, h: 8, roof: '#8c4038', wall: '#cdb08e', sign: 'КОШАРАТА' },
    { x: 184, y: 14, w: 4, h: 4, roof: '#6b7280', wall: '#e5e7eb', sign: '' },
    { x: 110, y: 52, w: 8, h: 6, roof: '#4a3b2a', wall: '#453a2e', sign: 'ХАНЧЕ „ЛОЗАТА“' },
    { x: 122, y: 26, w: 8, h: 8, roof: '#3a5a8c', wall: '#ccd6e2', sign: 'РАЙОННО' },
    { x: 134, y: 26, w: 10, h: 9, roof: '#4c565f', wall: '#d8dce0', sign: 'МИТНИЦА 📦' },
    { x: 124, y: 6, w: 16, h: 11, roof: '#6e4530', wall: '#dec9a8', sign: '🏭 ЦЕХ ЗА ИГРАЧКИ' },
    { x: 83, y: 26, w: 10, h: 9, roof: '#8c3a34', wall: '#eee0bc', sign: '🥐 БИСТРО „ТОПЛА БАНИЦА“' },
    { x: 146, y: 52, w: 16, h: 10, roof: '#38665e', wall: '#d2ded6', sign: '🚗 АВТОСАЛОН „ВРУМ“' },
    { x: 130, y: 58, w: 12, h: 8, roof: '#4e5e38', wall: '#dde2c8', sign: '🔫 ОРЪЖИЯ „ТОЧЕН ИЗСТРЕЛ“' },
    { x: 168, y: 58, w: 14, h: 8, roof: '#8c3a34', wall: '#eee0bc', sign: '⛽ БЕНЗИНОСТАНЦИЯ „ТОШО ПЕТРОЛ“' },
  ],
  othertown: [{ x: 36, y: 4, w: 10, h: 7, roof: '#6e5236', wall: '#e2d4ba', sign: 'КРЪЧМА „ПРИ КОЗАТА“' }, { x: 2, y: 3, w: 10, h: 7, roof: '#46688a', wall: '#dbe2ea', sign: 'ВИЛА „ТОШО“' }],
  forest: [{ x: 43, y: 37, w: 8, h: 6, roof: '#6b452a', wall: '#e6dbc2', sign: 'ХИЖАТА НА ДЪРВАРЯ' }, { x: 28, y: 37, w: 6, h: 5, roof: '#75522f', wall: '#cfbd9c', sign: 'ОБОР 🐴' }],
};
const POIS = [{ x: 22, y: 19, l: 'Градина' }, { x: 75, y: 35, l: 'Магазин' }, { x: 103, y: 37, l: 'Търг' }, { x: 87, y: 67, l: 'Училище' }, { x: 91, y: 17, l: 'Бункер' }, { x: 16, y: 67, l: 'Парк' }, { x: 67, y: 60, l: 'Киоск' }, { x: 163, y: 25, l: '🐐 Кошара' }, { x: 77, y: 19, l: 'Вкъщи' }, { x: 116, y: 60, l: 'Лозата' }, { x: 126, y: 30, l: 'Районно' }, { x: 139, y: 36, l: 'Митница' }, { x: 60, y: 86, l: '🌲 Гора ↓' }, { x: 132, y: 17, l: 'Цех' }, { x: 87, y: 35, l: 'Бистро' }, { x: 153, y: 62, l: '🏍 Автосалон' }, { x: 136, y: 66, l: '🔫 Оръжия' }, { x: 175, y: 67, l: '⛽ Бензиностанция' }];
// v5.6: паркирани коли — само 8 (бяха 21, много върху трева/тротоар и една
// върху улична лампа), само на логични места: паркинг до гаража, пред
// автосалона, митническия двор, бензиностанцията и магазина за оръжия.
// Всички стоят върху тротоар/паркинг (плочка 'S'), без да блокират врати/колонки.
const PARKED_CARS = [
  [99, 12, 'car', '#5b6b7a', 0], [103, 12, 'suv', '#3a4149', 0],
  [148, 63, 'sport', '#7a2e2e', 0], [158, 63, 'suv', '#4a5d4e', 0],
  [133, 36, 'van', '#d8d8d2', 0], [143, 36, 'pickup', '#6b5a44', 0],
  [180, 67, 'car', '#8a8f94', 0], [131, 66, 'scooter', '#44586e', 0],
];
const Render = {
  canvas: null, ctx: null, zoom: 1, dpr: 0, dprCap: 1, cam: { x: 0, y: 0 }, t: 0, snapCam: true,
  _ents: [], _frameMs: 16, _adaptT: 0, _miniT: 0, _vig: null, _glow: null, _winGlow: null,
  clouds: [], butterflies: [], _smokeT: 0, _leafT: 0, _gradCache: {},
  init() {
    this.canvas = document.getElementById('game'); this.ctx = this.canvas.getContext('2d', { alpha: false });
    window.addEventListener('resize', () => this.resize()); this.resize();
    for (let i = 0; i < 6; i++) this.clouds.push({ x: rand(0, 200 * TILE), y: rand(0, 84 * TILE), r: rand(120, 260), v: rand(6, 14) });
    const anchors = [[24, 62], [36, 68], [164, 26], [76, 46], [16, 56]];
    for (let i = 0; i < 5; i++) this.butterflies.push({ ax: anchors[i][0] * TILE, ay: anchors[i][1] * TILE, ph: rand(6.28), col: ['#c98a94', '#8fb4c4', '#d9b96a', '#a08ab0', '#7fae8a'][i] });
  },
  resize() {
    const cw = window.innerWidth, ch = window.innerHeight;
    // DPR таван: телефон 1.5, десктоп 2; адаптивно се сваля при бавен кадър (виж frame)
    const q = (typeof Save !== 'undefined' && Save.data.settings) ? Save.data.settings.quality : 'auto';
    this.dprCap = q === 'low' ? 1 : q === 'high' ? Math.min(window.devicePixelRatio || 1, 2.5) : Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.5 : 2);
    if (!this.dpr || this.dpr > this.dprCap) this.dpr = this.dprCap;
    this.canvas.width = Math.round(cw * this.dpr); this.canvas.height = Math.round(ch * this.dpr);
    this.canvas.style.width = cw + 'px'; this.canvas.style.height = ch + 'px';
    this.zoom = clamp(Math.min(cw / 900, ch / 560), 0.85, 2.2);
    this._vig = null; // винетката се прерисува за новия размер
  },
  applyQuality() { this.dpr = 0; this.resize(); },
  // адаптивна резолюция: ако кадърът е бавен, сваляме DPR (до 1), ако е бърз — връщаме
  adapt(dt) {
    this._frameMs = this._frameMs * 0.95 + Math.min(100, dt * 1000) * 0.05;
    this._adaptT += dt;
    // v5.6: resize() чисти canvas-а (видимо мигане), затова адаптацията е рядка
    // (4 сек) и с широка хистерезисна лента — без осцилация напред-назад.
    if (this._adaptT < 4) return;
    this._adaptT = 0;
    if (this._frameMs > 30 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.resize(); }
    else if (this._frameMs < 11 && this.dpr < this.dprCap) { this.dpr = Math.min(this.dprCap, this.dpr + 0.25); this.resize(); }
  },
  invalidate(map) { if (map) { map._chunks = {}; map._mini = null; } },
  chunk(m, cx, cy) {
    m._chunks = m._chunks || {};
    const key = cx + ',' + cy; if (m._chunks[key]) return m._chunks[key];
    const size = CH * TILE + CHUNK_PAD * 2;
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, CHUNK_PAD - cx * CH * TILE, CHUNK_PAD - cy * CH * TILE);
    // рисуваме и съседните плочки в полето — декорът им (табели, корони) влиза цял в блока
    const padTiles = Math.ceil(CHUNK_PAD / TILE);
    for (let ty = cy * CH - padTiles; ty < cy * CH + CH + padTiles; ty++) for (let tx = cx * CH - padTiles; tx < cx * CH + CH + padTiles; tx++) {
      if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) continue;
      this.ground(x, m, tx, ty); this.decor(x, m, tx, ty);
    }
    m._chunks[key] = c; return c;
  },
  glowSprite(size, inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    return c;
  },
  frame(dt) {
    this.t += dt;
    this.adapt(dt);
    const ctx = this.ctx, G = Game, z = this.zoom;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const sw = this.canvas.width / this.dpr, sh = this.canvas.height / this.dpr;
    ctx.fillStyle = G.map && G.map.outdoor ? '#4e7a3e' : '#2e2118'; ctx.fillRect(0, 0, sw, sh);
    if (!G.map || !G.player) return;
    const vw = sw / z, vh = sh / z, m = G.map;
    let tx = G.player.x - vw / 2, ty = G.player.y - vh / 2;
    // v5.6: камерата не излиза извън картата (преди показваше плосък фон отвъд ръба)
    if (m.w * TILE > vw) tx = clamp(tx, 0, m.w * TILE - vw); else tx = (m.w * TILE - vw) / 2;
    if (m.h * TILE > vh) ty = clamp(ty, 0, m.h * TILE - vh); else ty = (m.h * TILE - vh) / 2;
    if (this.snapCam) { this.cam.x = tx; this.cam.y = ty; this.snapCam = false; }
    else { const k = 1 - Math.pow(0.001, dt); this.cam.x = lerp(this.cam.x, tx, k); this.cam.y = lerp(this.cam.y, ty, k); }
    const shakeX = G.shake > 0 ? rand(-G.shake, G.shake) : 0, shakeY = G.shake > 0 ? rand(-G.shake, G.shake) : 0; G.shake = Math.max(0, G.shake - dt * 20);
    ctx.setTransform(this.dpr * z, 0, 0, this.dpr * z, 0, 0);
    ctx.translate(-this.cam.x + shakeX, -this.cam.y + shakeY);
    const x0 = Math.max(0, Math.floor(this.cam.x / TILE) - 1), x1 = Math.min(m.w - 1, Math.ceil((this.cam.x + vw) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(this.cam.y / TILE) - 1), y1 = Math.min(m.h - 1, Math.ceil((this.cam.y + vh) / TILE) + 1);
    // блокове (с поле — декорът по ръбовете не се реже)
    const c0 = Math.floor(x0 / CH), c1 = Math.floor(x1 / CH), r0 = Math.floor(y0 / CH), r1 = Math.floor(y1 / CH);
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) ctx.drawImage(this.chunk(m, cx, cy), cx * CH * TILE - CHUNK_PAD, cy * CH * TILE - CHUNK_PAD);
    const nightNow = this.nightAmount();
    if (m.outdoor) this.cloudShadows(ctx, dt, nightNow);
    // светещи прозорци нощем (динамичен слой — блокът е кеширан)
    if (nightNow > 0.35 && m.outdoor) {
      if (!m._winTiles) {
        m._winTiles = [];
        for (const b of (BUILDINGS[m.id] || [])) for (let wtx = b.x + 1; wtx < b.x + b.w - 1; wtx++) if (wtx % 3 === 1) m._winTiles.push([wtx, b.y + b.h - 1, hash2(wtx, b.y)]);
      }
      if (!this._winGlow) this._winGlow = this.glowSprite(96, 'rgba(255,200,100,0.5)', 'rgba(255,200,100,0)');
      ctx.globalAlpha = nightNow;
      for (const [wtx, wty, hsh] of m._winTiles) {
        if (wtx < x0 - 2 || wtx > x1 + 2 || wty < y0 - 2 || wty > y1 + 2 || hsh < 0.45) continue;
        const wx = wtx * TILE + 7, wy = wty * TILE + 8;
        ctx.fillStyle = 'rgba(255,205,110,0.75)'; rr(ctx, wx + 1, wy + 1, 16, 13, 2); ctx.fill();
        ctx.drawImage(this._winGlow, wx - 38, wy - 38, 96, 96);
      }
      ctx.globalAlpha = 1;
    }
    this.water(ctx, m, x0, x1, y0, y1);
    // v5.6: паркинг места (асфалт + бели линии) под малкото паркирани коли
    if (m.id === 'town') for (const [px, py] of PARKED_CARS) {
      if (px < x0 - 3 || px > x1 + 3 || py < y0 - 3 || py > y1 + 3) continue;
      const bx = px * TILE - 14, by = py * TILE - 2;
      ctx.fillStyle = '#43464c'; rr(ctx, bx, by, 60, 36, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(235,235,230,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx + 3, by + 3); ctx.lineTo(bx + 3, by + 33); ctx.moveTo(bx + 57, by + 3); ctx.lineTo(bx + 57, by + 33); ctx.stroke(); ctx.lineWidth = 1;
    }
    for (const b of G.birds) { if (b.x < (x0 - 2) * TILE || b.x > (x1 + 2) * TILE || b.y < (y0 - 2) * TILE || b.y > (y1 + 2) * TILE) continue;
      const wing = Math.sin(this.t * 9 + b.t) * 3;
      ctx.strokeStyle = 'rgba(30,30,40,0.7)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(b.x - 5, b.y + wing); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x + 5, b.y + wing); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 26, 4, 2, 0, 0, 6.28); ctx.fill();
    }
    this.cones(ctx, x0, x1, y0, y1);
    this.toys(ctx);
    this.v51World(ctx, x0, x1, y0, y1, nightNow);
    // v5.6: един y-сортиран списък за всичко с височина — хора, животни, играч,
    // паркирани и движещи се коли, собствените превозни средства и короните на
    // дърветата. Преди колите винаги бяха под хората, а короните — под всички.
    const ents = this._ents; ents.length = 0;
    const ex0 = (x0 - 2) * TILE, ex1 = (x1 + 2) * TILE, ey0 = (y0 - 2) * TILE, ey1 = (y1 + 2) * TILE;
    for (const n of G.npcs) if (n.x > ex0 && n.x < ex1 && n.y > ey0 && n.y < ey1) ents.push(n);
    for (const a of G.animals) if (a.x > ex0 && a.x < ex1 && a.y > ey0 && a.y < ey1) ents.push(a);
    if (m.id === 'town') for (const [px, py, pt, pc, pd] of PARKED_CARS) {
      const wx = px * TILE + 16, wy = py * TILE + 16;
      if (wx > ex0 - TILE && wx < ex1 + TILE && wy > ey0 - TILE && wy < ey1 + TILE) ents.push({ _veh: pt, x: wx, y: wy + 8, _dir: pd, _col: pc, _state: null });
    }
    for (const c of G.traffic) {
      const vx = c.x + (c.ox || 0), vy = c.y + (c.oy || 0);
      if (vx < ex0 - TILE || vx > ex1 + TILE || vy < ey0 - TILE || vy > ey1 + TILE) continue;
      ents.push({ _veh: c.type, x: vx, y: vy + 8, _dir: c.vdir !== undefined ? c.vdir : (c.axis === 'x' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2)), _col: c.color, _state: c });
    }
    for (const v of G.vehiclesHere()) if (v.x > ex0 - TILE && v.x < ex1 + TILE && v.y > ey0 - TILE && v.y < ey1 + TILE) ents.push({ _veh: v.v, x: v.x, y: v.y + 8, _dir: v.dir || 0, _col: null, _state: null });
    if (m.outdoor) for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++)
      if (m.grid[ty] && m.grid[ty][tx] === 'T') ents.push({ _tree: true, x: tx * TILE + 16, y: ty * TILE + 27, _tx: tx, _ty: ty });
    ents.push(G.player); ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      if (e === G.player) { if (G.driving) this.vehicle(ctx, G.driving, e.x, e.y, e.dir, true, null, e); else this.player(ctx, e); }
      else if (e._tree) this.treeCrown(ctx, e._tx, e._ty);
      else if (e._veh) this.vehicle(ctx, e._veh, e.x, e.y - 8, e._dir, false, e._col, e._state);
      else if (e instanceof Animal) this.animal(ctx, e);
      else this.npc(ctx, e);
    }
    this.labels(ctx, ents);
    if (m.outdoor) this.ambient(ctx, dt, x0, x1, y0, y1, nightNow);
    this.particles(ctx, dt);
    this.channelBar(ctx);
    this.targetRing(ctx);
    this.meetingMarkers(ctx);
    // екранни слоеве
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (m.outdoor) { // плавен цвят на небето: зора/залез в оранжево-розово, облачно — сивкаво
      const h = Game.clock / 60;
      const dawn = Math.max(0, 1 - Math.abs(h - 6.5) / 1.6), dusk = Math.max(0, 1 - Math.abs(h - 19.5) / 1.6);
      const warm = Math.max(dawn, dusk);
      if (warm > 0.03) { ctx.fillStyle = 'rgba(255,140,70,' + (warm * 0.16) + ')'; ctx.fillRect(0, 0, sw, sh); }
      if (typeof V51 !== 'undefined' && V51.weatherKind() === 'cloudy') { ctx.fillStyle = 'rgba(90,105,130,0.13)'; ctx.fillRect(0, 0, sw, sh); }
    }
    const night = m.outdoor ? nightNow : 0;
    if (night > 0) {
      ctx.fillStyle = 'rgba(9,13,34,' + (night * 0.52) + ')'; ctx.fillRect(0, 0, sw, sh);
      ctx.setTransform(this.dpr * z, 0, 0, this.dpr * z, 0, 0); ctx.translate(-this.cam.x + shakeX, -this.cam.y + shakeY);
      if (!this._glow) this._glow = this.glowSprite(256, 'rgba(255,220,140,0.55)', 'rgba(255,220,140,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = night;
      for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) if (m.grid[ly][lx] === 'L') ctx.drawImage(this._glow, lx * TILE + 16 - 128, ly * TILE + 8 - 128, 256, 256);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      this.fireflies(ctx, night);
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this._vig) { // винетка — кеширана, не се създава градиент на всеки кадър
      const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(sw / 2)); c.height = Math.max(2, Math.round(sh / 2));
      const x = c.getContext('2d');
      const vg = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.45, c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,10,14,0.24)');
      x.fillStyle = vg; x.fillRect(0, 0, c.width, c.height);
      this._vig = c;
    }
    ctx.drawImage(this._vig, 0, 0, sw, sh);
    if (Save.data.rain && m.outdoor) {
      ctx.fillStyle = 'rgba(40,60,110,0.18)'; ctx.fillRect(0, 0, sw, sh);
      ctx.strokeStyle = 'rgba(180,200,255,0.4)'; ctx.lineWidth = 1;
      if (!this._rainDrops) { this._rainDrops = []; for (let i = 0; i < 70; i++) this._rainDrops.push([hash2(i, 3), 0.6 + hash2(i, 7) * 0.7, hash2(i, 11), 0.7 + hash2(i, 13) * 0.6]); }
      const t = this.t;
      ctx.beginPath();
      for (const d of this._rainDrops) {
        const rx = (d[0] * sw + t * 260 * d[1]) % sw;
        const ry = (d[2] * sh + t * 520 * d[3]) % sh;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12);
      }
      ctx.stroke();
    }
    if (G.fade > 0) { ctx.fillStyle = 'rgba(5,5,15,' + G.fade + ')'; ctx.fillRect(0, 0, sw, sh); }
    this._miniT -= dt;
    if (this._miniT <= 0) { this._miniT = this._frameMs > 24 ? 0.25 : Game.driving ? 0.08 : 0.15; this.minimap(ctx); }
  },
  // сенки на облаци, които се плъзгат над града
  cloudShadows(ctx, dt, night) {
    if (night > 0.7) return;
    ctx.fillStyle = 'rgba(20,40,20,' + (0.09 * (1 - night)) + ')';
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x - c.r > Game.map.w * TILE) { c.x = -c.r; c.y = rand(0, Game.map.h * TILE); }
      if (c.x + c.r < this.cam.x || c.x - c.r > this.cam.x + this.canvas.width / this.dpr / this.zoom) continue;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.45, 0, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.ellipse(c.x + c.r * 0.5, c.y + c.r * 0.18, c.r * 0.6, c.r * 0.3, 0, 0, 6.28); ctx.fill();
    }
  },
  // пеперуди денем, дим от комини, падащи листа край дърветата
  ambient(ctx, dt, x0, x1, y0, y1, night) {
    const G = Game;
    if (night < 0.4 && !Save.data.rain) {
      for (const b of this.butterflies) {
        const bx = b.ax + Math.sin(this.t * 0.35 + b.ph) * 90, by = b.ay + Math.cos(this.t * 0.5 + b.ph * 2) * 55 + Math.sin(this.t * 3 + b.ph) * 6;
        if (bx < this.cam.x - 40 || by < this.cam.y - 40 || bx > this.cam.x + this.canvas.width / this.dpr / this.zoom + 40 || by > this.cam.y + this.canvas.height / this.dpr / this.zoom + 40) continue;
        const flap = Math.abs(Math.sin(this.t * 14 + b.ph)) * 5 + 1.5;
        ctx.fillStyle = b.col;
        ctx.beginPath(); ctx.ellipse(bx - flap * 0.7, by, flap, 3.4, -0.5, 0, 6.28); ctx.fill();
        ctx.beginPath(); ctx.ellipse(bx + flap * 0.7, by, flap, 3.4, 0.5, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#33241a'; ctx.fillRect(bx - 1, by - 3, 2, 7);
      }
    }
    // дим от комините на къщата/кръчмата
    this._smokeT -= dt;
    if (this._smokeT <= 0) {
      this._smokeT = 0.45;
      const chimneys = G.mapId === 'town' ? [[72, 9], [112, 53], [154, 17]] : G.mapId === 'othertown' ? [[38, 5], [4, 4]] : [];
      for (const [cx, cy] of chimneys) {
        const px = cx * TILE + 16, py = cy * TILE;
        if (px > this.cam.x - 60 && px < this.cam.x + this.canvas.width / this.dpr / this.zoom + 60 && py > this.cam.y - 60 && py < this.cam.y + this.canvas.height / this.dpr / this.zoom + 60 && G.particles.length < 280)
          G.particles.push({ x: px, y: py, vx: rand(4, 12), vy: rand(-26, -16), life: rand(1.4, 2.2), color: 'rgba(220,220,225,0.5)', g: -6, s: rand(3, 5.5) });
      }
    }
    // листа от видимо дърво
    this._leafT -= dt;
    if (this._leafT <= 0) {
      this._leafT = 0.5;
      const lx = randi(x0, x1), ly = randi(y0, y1);
      if (G.map.grid[ly] && G.map.grid[ly][lx] === 'T' && G.particles.length < 280)
        G.particles.push({ x: lx * TILE + rand(6, 26), y: ly * TILE + rand(2, 12), vx: rand(-14, 14), vy: rand(8, 18), life: rand(1.2, 2), color: choice(['#557d42', '#7a9a52', '#c8a24d']), g: 12, s: 2.2 });
    }
  },
  fireflies(ctx, night) {
    ctx.fillStyle = 'rgba(255,240,150,0.9)';
    for (let i = 0; i < 18; i++) {
      const fx = this.cam.x + hash2(i, 31) * (this.canvas.width / this.dpr / this.zoom) + Math.sin(this.t * 0.7 + i * 2.3) * 26;
      const fy = this.cam.y + hash2(i, 47) * (this.canvas.height / this.dpr / this.zoom) + Math.cos(this.t * 0.9 + i * 1.7) * 18;
      const a = Math.max(0, Math.sin(this.t * 2 + i * 2.7)) * night;
      if (a < 0.08) continue;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  nightAmount() { const h = Game.clock / 60; if (h >= 21 || h < 5) return 1; if (h >= 19) return (h - 19) / 2; if (h < 7) return 1 - (h - 5) / 2; return 0; },

  // ---------- плочки ----------
  ground(ctx, m, tx, ty) {
    let ch = m.grid[ty][tx]; const x = tx * TILE, y = ty * TILE, h = hash2(tx, ty);
    const P = m.pasture; if (ch === 'G' && P && tx >= P[0] && tx <= P[2] && ty >= P[1] && ty <= P[3]) ch = 'p';
    const nb = (dx, dy) => (m.grid[ty + dy] && m.grid[ty + dy][tx + dx]) || '';
    // v5.6: всяка плочка има фон. Преди дървета/огради/лампи/пейки нямаха
    // ground и стояха върху плоския цвят на екрана (видими „квадрати“ + двойни сенки).
    if (m.outdoor) {
      const big = hash2(tx >> 2, ty >> 2); // едромащабна вариация — поляни, не шахмат
      ctx.fillStyle = big > 0.66 ? '#5f8f4b' : big > 0.33 ? '#59884a' : '#538046';
      ctx.fillRect(x, y, TILE, TILE);
      if (h > 0.9) { ctx.fillStyle = 'rgba(122,102,64,0.20)'; ctx.beginPath(); ctx.ellipse(x + 8 + h * 16, y + 10 + h * 12, 7, 4, h, 0, 6.28); ctx.fill(); } // суха земя
    } else { ctx.fillStyle = '#a87c52'; ctx.fillRect(x, y, TILE, TILE); }
    switch (ch) {
      case 'p': { ctx.fillStyle = h > 0.5 ? 'rgba(126,168,84,0.55)' : 'rgba(116,158,78,0.55)'; ctx.fillRect(x, y, TILE, TILE); ctx.strokeStyle = 'rgba(74,116,52,0.5)'; ctx.lineWidth = 1.4; for (let i = 0; i < 4; i++) { const bx = x + 4 + hash2(tx * 5 + i, ty) * 24, by = y + 7 + hash2(tx, ty * 4 + i) * 20; ctx.beginPath(); ctx.moveTo(bx, by + 4); ctx.lineTo(bx + 2, by); ctx.stroke(); } if (h > 0.93) { ctx.fillStyle = 'rgba(110,88,58,0.35)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 18, 8, 4, 0, 0, 6.28); ctx.fill(); } break; }
      case 'G': case 'C': {
        ctx.strokeStyle = 'rgba(46,92,40,0.45)'; ctx.lineWidth = 1.4;
        for (let i = 0; i < 5; i++) { const hx = hash2(tx * 7 + i, ty), hy = hash2(tx, ty * 5 + i); const bx = x + 4 + hx * 24, by = y + 7 + hy * 20; ctx.beginPath(); ctx.moveTo(bx, by + 4); ctx.lineTo(bx + (i % 2 ? 2 : -2), by); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(150,180,105,0.35)';
        for (let i = 0; i < 3; i++) { const bx = x + 6 + hash2(tx * 3 + i, ty + 9) * 20, by = y + 8 + hash2(tx + 4, ty * 3 + i) * 18; ctx.beginPath(); ctx.moveTo(bx, by + 3); ctx.lineTo(bx + 1, by); ctx.stroke(); }
        if (h > 0.94) { ctx.fillStyle = '#8d9284'; ctx.beginPath(); ctx.arc(x + 10 + h * 10, y + 18, 2.4, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x + 9 + h * 10, y + 17, 1, 0, 6.28); ctx.fill(); }
        if (h > 0.80 && h <= 0.86) { // храст
          ctx.fillStyle = 'rgba(20,40,18,0.28)'; ctx.beginPath(); ctx.ellipse(x + 17, y + 25, 11, 4, 0, 0, 6.28); ctx.fill();
          ctx.fillStyle = '#33582e'; ctx.beginPath(); ctx.arc(x + 12, y + 19, 8, 0, 6.28); ctx.arc(x + 21, y + 17, 9, 0, 6.28); ctx.fill();
          ctx.fillStyle = '#40693a'; ctx.beginPath(); ctx.arc(x + 16, y + 13, 7, 0, 6.28); ctx.fill();
          ctx.fillStyle = '#557f47'; ctx.beginPath(); ctx.arc(x + 13, y + 11, 3.4, 0, 6.28); ctx.arc(x + 20, y + 14, 2.8, 0, 6.28); ctx.fill();
        }
        if (ch === 'C') { const cols = ['#c98a9a', '#d9b96a', '#e8e4d8', '#c98a5e']; for (let i = 0; i < 3; i++) { const fx = x + 6 + hash2(tx + i, ty) * 20, fy = y + 6 + hash2(tx, ty + i) * 20; ctx.strokeStyle = '#40693a'; ctx.beginPath(); ctx.moveTo(fx, fy + 5); ctx.lineTo(fx, fy); ctx.stroke(); ctx.fillStyle = cols[Math.floor(hash2(tx * 3 + i, ty * 2) * 4)]; ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.arc(fx, fy, 0.9, 0, 6.28); ctx.fill(); } }
        break;
      }
      case 'R': {
        ctx.fillStyle = h > 0.5 ? '#41444a' : '#3e4147'; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = 'rgba(255,255,255,0.045)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + hash2(tx * 9 + i, ty) * 30, y + hash2(tx, ty * 9 + i) * 30, 2, 1.6);
        ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let i = 0; i < 4; i++) ctx.fillRect(x + hash2(tx * 4 + i, ty + 6) * 28, y + hash2(tx + 8, ty * 4 + i) * 28, 3, 2);
        if (h > 0.93) { ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 4, y + 8 + h * 14); ctx.lineTo(x + 14, y + 14 + h * 8); ctx.lineTo(x + 24, y + 10 + h * 12); ctx.stroke(); } // пукнатина
        if (h > 0.86 && h <= 0.90) { ctx.fillStyle = 'rgba(28,28,32,0.5)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 9, 6, h * 3, 0, 6.28); ctx.fill(); } // кръпка
        // износени ръбни линии към тротоара
        ctx.fillStyle = 'rgba(232,232,226,0.5)';
        if (nb(0, -1) !== 'R') ctx.fillRect(x, y + 1, TILE, 2);
        if (nb(0, 1) !== 'R') ctx.fillRect(x, y + TILE - 3, TILE, 2);
        if (nb(-1, 0) !== 'R') ctx.fillRect(x + 1, y, 2, TILE);
        if (nb(1, 0) !== 'R') ctx.fillRect(x + TILE - 3, y, 2, TILE);
        // v5.7: пунктирана средна линия ТОЧНО между двете платна
        // (пътят е 4 плочки: линията е на границата между 2-рата и 3-тата).
        // Преди беше на границата между 1-вата и 2-рата плочка и колите
        // изглеждаха извън платната си.
        ctx.fillStyle = 'rgba(216,194,106,0.85)';
        if (nb(0, -1) === 'R' && nb(0, -2) !== 'R' && nb(0, 1) === 'R' && tx % 2 === 0) ctx.fillRect(x + 6, y + TILE - 2, 14, 3);
        if (nb(-1, 0) === 'R' && nb(-2, 0) !== 'R' && nb(1, 0) === 'R' && ty % 2 === 0) ctx.fillRect(x + TILE - 2, y + 6, 3, 14);
        if (h > 0.965) { ctx.fillStyle = '#33363d'; ctx.beginPath(); ctx.arc(x + 16, y + 16, 7, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#4c5058'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 16, y + 16, 4.5, 0, 6.28); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 10, y + 16); ctx.lineTo(x + 22, y + 16); ctx.stroke(); } // шахта
        if (m.id === 'town' && (tx === 54 || tx === 55 || tx === 64 || tx === 65) && ty >= 40 && ty <= 43) { ctx.fillStyle = 'rgba(238,238,232,0.55)'; ctx.fillRect(x + 3, y + 4, 5, 24); ctx.fillRect(x + 13, y + 4, 5, 24); ctx.fillRect(x + 23, y + 4, 5, 24); }
        if (m.id === 'town' && (ty === 36 || ty === 37 || ty === 46 || ty === 47) && tx >= 58 && tx <= 61) { ctx.fillStyle = 'rgba(238,238,232,0.55)'; ctx.fillRect(x + 4, y + 3, 24, 5); ctx.fillRect(x + 4, y + 13, 24, 5); ctx.fillRect(x + 4, y + 23, 24, 5); }
        break;
      }
      case 'S': {
        ctx.fillStyle = h > 0.5 ? '#b3ac9c' : '#aca492'; ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = 'rgba(70,64,52,0.28)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + 16, y + TILE); ctx.moveTo(x, y + 16); ctx.lineTo(x + TILE, y + 16); ctx.stroke();
        ctx.strokeStyle = 'rgba(70,64,52,0.4)'; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        if (h > 0.9) { ctx.fillStyle = 'rgba(90,82,66,0.25)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 7, 4, h * 2, 0, 6.28); ctx.fill(); }
        // бордюр към пътя
        ctx.fillStyle = '#8a8474';
        if (nb(0, 1) === 'R') ctx.fillRect(x, y + TILE - 4, TILE, 4);
        if (nb(0, -1) === 'R') ctx.fillRect(x, y, TILE, 4);
        if (nb(1, 0) === 'R') ctx.fillRect(x + TILE - 4, y, 4, TILE);
        if (nb(-1, 0) === 'R') ctx.fillRect(x, y, 4, TILE);
        break;
      }
      case 'W': {
        ctx.fillStyle = h > 0.5 ? '#3a7496' : '#356e90'; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = 'rgba(20,50,74,0.35)'; ctx.fillRect(x, y + TILE - 9, TILE, 9); // дълбочина
        ctx.fillStyle = 'rgba(190,220,235,0.16)'; ctx.fillRect(x, y, TILE, 5);
        // пяна/бряг към сушата
        ctx.fillStyle = 'rgba(226,238,240,0.75)';
        if (nb(0, -1) !== 'W') ctx.fillRect(x, y, TILE, 3);
        if (nb(0, 1) !== 'W') ctx.fillRect(x, y + TILE - 3, TILE, 3);
        if (nb(-1, 0) !== 'W') ctx.fillRect(x, y, 3, TILE);
        if (nb(1, 0) !== 'W') ctx.fillRect(x + TILE - 3, y, 3, TILE);
        if (h > 0.88) { ctx.strokeStyle = 'rgba(84,110,64,0.8)'; ctx.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const rx = x + 6 + i * 9 + h * 4; ctx.beginPath(); ctx.moveTo(rx, y + TILE - 2); ctx.quadraticCurveTo(rx + 2, y + 16, rx + (i - 1) * 3, y + 8); ctx.stroke(); } } // тръстика
        break;
      }
      case 'g': { ctx.fillStyle = h > 0.5 ? '#9a7a52' : '#93744e'; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = 'rgba(80,58,34,0.3)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + hash2(tx * 3 + i, ty) * 28, y + hash2(tx, ty * 3 + i) * 28, 3, 2); ctx.fillStyle = 'rgba(70,50,28,0.22)'; ctx.fillRect(x + 5, y, 4, TILE); ctx.fillRect(x + TILE - 9, y, 4, TILE); ctx.fillStyle = 'rgba(200,180,140,0.25)'; ctx.fillRect(x + 14, y, 4, TILE); break; }
      case 'o': { ctx.fillStyle = 'rgba(20,40,18,0.25)'; ctx.beginPath(); ctx.ellipse(x + 17, y + 24, 11, 4, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.ellipse(x + 16, y + 18, 9, 7, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#c8a878'; ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 7, 5, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#9a7a52'; ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 4, 2.6, 0, 0, 6.28); ctx.stroke(); break; }
      case 'A': ctx.fillStyle = '#dcc294'; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = '#cdb182'; for (let i = 0; i < 6; i++) ctx.fillRect(x + hash2(tx + i, ty) * 30, y + hash2(tx, ty + i) * 30, 2, 2); ctx.strokeStyle = 'rgba(150,124,84,0.5)'; ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3); break;
      case 'P': ctx.fillStyle = (tx + ty) % 2 ? '#a96a58' : '#9f6350'; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.beginPath(); ctx.arc(x + 16, y + 16, 9, 0, 6.28); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1); break;
      case 'Y': ctx.fillStyle = '#8fa653'; ctx.fillRect(x, y, TILE, TILE); ctx.strokeStyle = '#748a42'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 4 + i * 8, y + 26); ctx.lineTo(x + 6 + i * 8, y + 8); ctx.stroke(); } break;
      case 'r': ctx.fillStyle = '#6e4a5e'; ctx.fillRect(x, y, TILE, TILE); ctx.strokeStyle = 'rgba(232,220,200,0.35)'; ctx.strokeRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7); ctx.fillStyle = 'rgba(232,220,200,0.10)'; ctx.beginPath(); ctx.arc(x + 16, y + 16, 6, 0, 6.28); ctx.fill(); break;
      case '.': ctx.fillStyle = (tx + ty) % 2 ? '#b08256' : '#a87c52'; ctx.fillRect(x, y, TILE, TILE); ctx.strokeStyle = 'rgba(70,45,24,0.35)'; ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x + TILE, y + 16); ctx.stroke(); ctx.strokeStyle = 'rgba(70,45,24,0.16)'; ctx.beginPath(); ctx.moveTo(x + 6 + h * 18, y + 3); ctx.lineTo(x + 8 + h * 16, y + 13); ctx.moveTo(x + 4 + h * 14, y + 20); ctx.lineTo(x + 10 + h * 14, y + 29); ctx.stroke(); break;
      case 'd': ctx.fillStyle = '#a87c52'; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = '#4e3520'; ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6); ctx.fillStyle = '#7a5230'; ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.strokeRect(x + 9.5, y + 9.5, TILE - 19, TILE - 19); ctx.fillStyle = '#c8a24d'; ctx.beginPath(); ctx.arc(x + 24, y + 16, 2, 0, 6.28); ctx.fill(); break;
      case 'D': ctx.fillStyle = '#4e3520'; ctx.fillRect(x + 3, y, TILE - 6, TILE); ctx.fillStyle = '#7a5230'; ctx.fillRect(x + 7, y + 4, TILE - 14, TILE - 8); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.strokeRect(x + 10.5, y + 7.5, TILE - 21, TILE - 15); ctx.fillStyle = '#c8a24d'; ctx.beginPath(); ctx.arc(x + 23, y + 16, 2, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x + 3, y + TILE - 3, TILE - 6, 3); break;
      case 'X': ctx.fillStyle = '#33363d'; ctx.fillRect(x + 4, y, TILE - 8, TILE); ctx.fillStyle = '#565b63'; ctx.fillRect(x + 8, y + 4, TILE - 16, TILE - 8); ctx.fillStyle = '#c8a24d'; ctx.fillRect(x + 12, y + 12, 8, 3); break;
      case 'U': ctx.fillStyle = '#7e3a32'; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = '#5e2a24'; ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4); ctx.strokeStyle = '#e2d4ba'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 16, y + 4); ctx.lineTo(x + 28, y + 28); ctx.moveTo(x + 16, y + 4); ctx.lineTo(x + 4, y + 28); ctx.stroke(); ctx.lineWidth = 1; break;
    }
  },
  decor(ctx, m, tx, ty) {
    const ch = m.grid[ty][tx], x = tx * TILE, y = ty * TILE, h = hash2(tx + 3, ty + 7);
    switch (ch) {
      case 'H': {
        const b = (BUILDINGS[m.id] || []).find(b => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h);
        if (!b) { // интериорна стена: мазилка с цокъл и сянка
          ctx.fillStyle = '#8a7358'; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x, y, TILE, 5);
          ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, y + TILE - 7, TILE, 7);
          ctx.fillStyle = '#6e5a44'; ctx.fillRect(x, y + TILE - 3, TILE, 3);
          break;
        }
        const bottom = ty === b.y + b.h - 1, top = ty === b.y, left = tx === b.x, right = tx === b.x + b.w - 1;
        if (!bottom) {
          // покрив: керемиди на редове с разместване, билото свети, стрехата тъмнее
          ctx.fillStyle = b.roof; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = 'rgba(0,0,0,0.13)';
          for (let ry = 0; ry < 4; ry++) ctx.fillRect(x, y + ry * 8 + 6, TILE, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          for (let ry = 0; ry < 4; ry++) ctx.fillRect(x, y + ry * 8, TILE, 2);
          ctx.fillStyle = 'rgba(0,0,0,0.10)';
          const off = (ty % 2) * 8;
          for (let vx = 0; vx < 3; vx++) ctx.fillRect(x + ((vx * 16 + off) % TILE), y, 2, TILE);
          if (h > 0.9) { ctx.fillStyle = 'rgba(60,70,50,0.25)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 8, 5, h * 2, 0, 6.28); ctx.fill(); } // мъх/петно
          if (top) { ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.fillRect(x, y, TILE, 4); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + 4, TILE, 2); }
          if (ty === b.y + b.h - 2) { ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(x, y + TILE - 5, TILE, 5); } // стреха
          if (left) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, y, 4, TILE); }
          if (right) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x + TILE - 4, y, 4, TILE); }
          // комин/вентилация на някои покриви
          if (h > 0.965 && b.w > 7) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 11, y + 13, 12, 6); ctx.fillStyle = '#7a6a5c'; ctx.fillRect(x + 10, y + 6, 11, 12); ctx.fillStyle = '#5e5044'; ctx.fillRect(x + 9, y + 4, 13, 4); }
        } else {
          // фасада: мазилка с лек градиент, цокъл, ambient occlusion долу
          ctx.fillStyle = b.wall; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y, TILE, 6);
          ctx.fillStyle = 'rgba(90,70,45,0.10)'; for (let i = 0; i < 3; i++) ctx.fillRect(x + hash2(tx * 6 + i, ty) * 28, y + 8 + hash2(tx, ty * 6 + i) * 18, 3, 2);
          ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(x, y + TILE - 9, TILE, 4);
          ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(x, y + TILE - 5, TILE, 5);
          ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(x, y + TILE, TILE, 8); // сянка пред фасадата
          ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(x, y + TILE + 8, TILE, 5);
          if (left) { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x, y, 4, TILE); }
          if (right) { ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(x + TILE - 4, y, 4, TILE); }
          const shop = /БИСТРО|ЦЕХ|АВТОСАЛОН|МАГАЗИН|ОРЪЖИЯ|БЕНЗИНО/.test(b.sign || '');
          if (shop) {
            // витрина: тъмно стъкло с диагонален отблясък и рамка
            ctx.fillStyle = '#2e404c'; ctx.fillRect(x + 3, y + 11, TILE - 6, 15);
            ctx.fillStyle = 'rgba(190,220,235,0.35)';
            ctx.beginPath(); ctx.moveTo(x + 8, y + 26); ctx.lineTo(x + 16, y + 11); ctx.lineTo(x + 21, y + 11); ctx.lineTo(x + 13, y + 26); ctx.fill();
            ctx.strokeStyle = 'rgba(40,32,24,0.7)'; ctx.lineWidth = 1.6; ctx.strokeRect(x + 3.5, y + 11.5, TILE - 7, 14); ctx.lineWidth = 1;
            ctx.fillStyle = 'rgba(40,32,24,0.7)'; ctx.fillRect(x + 15, y + 11, 2, 15);
            // тента на ивици (приглушена)
            for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e6ddca' : (b.sign.includes('БИСТРО') ? '#9c4438' : b.sign.includes('ЦЕХ') ? '#a05a34' : b.sign.includes('БЕНЗИНО') ? '#8c3a34' : '#3d6a5e'); ctx.beginPath(); ctx.moveTo(x + i * 8, y); ctx.lineTo(x + i * 8 + 8, y); ctx.lineTo(x + i * 8 + 6, y + 8); ctx.lineTo(x + i * 8 + 2, y + 8); ctx.fill(); }
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + 8, TILE, 3);
          } else if (tx > b.x && tx < b.x + b.w - 1 && tx % 3 === 1) {
            // прозорец: рамка, тъмно стъкло, отблясък, перваз; някои топло осветени
            const lit = hash2(tx, b.y + 31) > 0.72;
            ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x + 6, y + 7, 20, 18);
            ctx.fillStyle = lit ? '#c9a45c' : '#33454f'; ctx.fillRect(x + 8, y + 9, 16, 14);
            ctx.fillStyle = 'rgba(200,226,240,0.4)';
            ctx.beginPath(); ctx.moveTo(x + 11, y + 23); ctx.lineTo(x + 17, y + 9); ctx.lineTo(x + 20, y + 9); ctx.lineTo(x + 14, y + 23); ctx.fill();
            ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x + 15, y + 9, 2, 14); ctx.fillRect(x + 8, y + 15, 16, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x + 5, y + 25, 22, 3); // перваз със сянка
            if (hash2(tx + 17, b.y) > 0.82) { // климатик под прозореца
              ctx.fillStyle = '#c9ccd0'; ctx.fillRect(x + 9, y + 27, 13, 5);
              ctx.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 10, y + 28 + i * 1.6, 11, 1);
            }
          }
          if (tx === Math.floor((b.x + b.x + b.w - 1) / 2) && b.sign) {
            ctx.font = 'bold 9px "Trebuchet MS", sans-serif'; const w = ctx.measureText(b.sign).width + 16;
            ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 17 - w / 2, y - 13, w, 14, 3); ctx.fill();
            ctx.fillStyle = '#2c241c'; rr(ctx, x + 16 - w / 2, y - 15, w, 14, 3); ctx.fill();
            ctx.strokeStyle = 'rgba(216,194,140,0.55)'; rr(ctx, x + 16 - w / 2, y - 15, w, 14, 3); ctx.stroke();
            ctx.fillStyle = '#ecd9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.sign, x + 16, y - 7.5); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          }
        }
        break;
      }
      case 'F': ctx.fillStyle = '#8a5f36'; ctx.fillRect(x, y + 10, TILE, 5); ctx.fillRect(x, y + 22, TILE, 5); ctx.fillStyle = '#a06a3c'; ctx.fillRect(x + 12, y + 4, 8, TILE - 6); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, y + 28, TILE, 3); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x + 12, y + 26, 8, 2); break;
      case 'T': { // v5.6: сянка + ствол в кеша; короната се рисува динамично (treeCrown) в y-ред
        ctx.fillStyle = 'rgba(18,36,16,0.30)'; ctx.beginPath(); ctx.ellipse(x + 19, y + 28, 15, 6, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#5d3d24'; ctx.fillRect(x + 13, y + 15, 7, 15);
        ctx.fillStyle = '#6e4a2c'; ctx.fillRect(x + 14, y + 15, 2, 15);
        ctx.strokeStyle = 'rgba(40,24,12,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 16, y + 18); ctx.lineTo(x + 10, y + 11); ctx.moveTo(x + 17, y + 17); ctx.lineTo(x + 23, y + 10); ctx.stroke();
        ctx.fillStyle = '#4e3520'; ctx.beginPath(); ctx.ellipse(x + 16, y + 30, 7, 2.6, 0, 0, 6.28); ctx.fill(); // корени
        break; }
      case 'B': ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 29, 13, 3.4, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#7a5230'; rr(ctx, x + 2, y + 9, TILE - 4, 12, 2); ctx.fill(); ctx.fillStyle = '#a86b3d'; ctx.fillRect(x + 2, y + 11, TILE - 4, 2); ctx.fillRect(x + 2, y + 15, TILE - 4, 2); ctx.fillStyle = '#5e3d22'; ctx.fillRect(x + 4, y + 21, 4, 8); ctx.fillRect(x + 24, y + 21, 4, 8); break;
      case 'N': ctx.fillStyle = '#3f4a5a'; rr(ctx, x + 7, y + 6, 18, 22, 3); ctx.fill(); ctx.fillStyle = '#2c3543'; ctx.fillRect(x + 5, y + 3, 22, 5); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 10, y + 10, 2, 14); break;
      case 'K': ctx.fillStyle = '#d64545'; ctx.fillRect(x, y + 6, TILE, TILE - 6); for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#d64545'; ctx.fillRect(x + i * 8, y, 8, 8); } ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('K', x + 16, y + 24); ctx.textAlign = 'left'; break;
      case 'i': { // текстова табела — нов играч да намира гората/фермата/салона
        const txt = m.id === 'forest' ? (ty < 15 ? '🎣 РИБОЛОВ' : ty < 35 ? '🦌 ЛОВ' : 'ГРАД ↑') : m.id === 'othertown' ? '← ГРАД' : (ty > 70 && tx < 100) ? '🌲 ГОРА ↓' : tx >= 160 && ty > 55 ? '⛽ БЕНЗИНОСТАНЦИЯ' : tx >= 120 && tx < 145 && ty > 60 ? '🔫 ОРЪЖИЯ' : tx > 140 && ty > 60 ? '🏍 АВТОСАЛОН' : tx > 140 && ty < 50 ? '🐐 КОШАРА' : tx > 150 ? 'ДРУГ ГРАД →' : 'ЦЕХ';
        const w = Math.max(52, txt.length * 7.4);
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 30, 10, 3, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#6b6b6b'; ctx.fillRect(x + 14, y + 14, 4, 17);
        ctx.fillStyle = txt.indexOf('ГОРА') >= 0 || txt.indexOf('ЛОВ') >= 0 || txt.indexOf('РИБОЛОВ') >= 0 ? '#14532d' : txt.indexOf('КОШАРА') >= 0 ? '#713f12' : txt.indexOf('ОРЪЖИЯ') >= 0 ? '#3f6212' : txt.indexOf('БЕНЗИНО') >= 0 ? '#991b1b' : '#1e3a8a';
        rr(ctx, x + 16 - w / 2, y - 4, w, 19, 4); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; rr(ctx, x + 16 - w / 2, y - 4, w, 19, 4); ctx.stroke(); ctx.lineWidth = 1;
        ctx.fillStyle = '#fff'; ctx.font = '900 10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(txt, x + 16, y + 9.5); ctx.textAlign = 'left';
        break; }
      case 'u': ctx.fillStyle = '#334155'; ctx.fillRect(x + 2, y, TILE - 4, TILE); ctx.fillStyle = '#f59e0b'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 4, y + 4 + i * 7, TILE - 8, 3); ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📦', x + 16, y + 22); ctx.textAlign = 'left'; break;
      case 's': ctx.fillStyle = '#6b4426'; ctx.fillRect(x, y + 3, TILE, TILE - 6); ctx.fillStyle = '#a86b3d'; ctx.fillRect(x + 2, y + 7, TILE - 4, 4); ctx.fillRect(x + 2, y + 19, TILE - 4, 4); ['#ffcf5c', '#4ecdc4', '#ff8b94'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + 4 + i * 9, y + 11, 7, 7); }); ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('РАФТ', x + 16, y + 30); ctx.textAlign = 'left'; break;
      case 'w': ctx.fillStyle = '#8a5a33'; [0, 1, 2].forEach(r => { for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) { ctx.beginPath(); ctx.arc(x + 8 + i * 9 + r * 4, y + 24 - r * 7, 4.5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#d9b38c'; ctx.beginPath(); ctx.arc(x + 8 + i * 9 + r * 4, y + 24 - r * 7, 2.6, 0, 6.28); ctx.fill(); ctx.fillStyle = '#8a5a33'; } }); break;
      case 'L': ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + 17, y + 30, 6, 2.4, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#3f444b'; ctx.fillRect(x + 15, y + 6, 3, 24); ctx.fillRect(x + 12, y + 28, 9, 3); ctx.fillStyle = '#e8d9a0'; ctx.beginPath(); ctx.arc(x + 16, y + 6, 4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#333'; ctx.fillRect(x + 11, y + 2, 11, 3); break;
      case 'O': ctx.fillStyle = '#8a5a33'; rr(ctx, x + 2, y + 8, TILE - 4, 18, 3); ctx.fill(); ctx.fillStyle = '#e7c55a'; ctx.fillRect(x + 5, y + 10, TILE - 10, 7); ctx.fillStyle = '#c9a23a'; for (let i = 0; i < 5; i++) ctx.fillRect(x + 6 + i * 5, y + 11, 1, 5); break;
      case 'm': ctx.fillStyle = '#8a5a33'; ctx.fillRect(x, y + 4, TILE, TILE - 4); for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ff8b94' : '#fff'; ctx.fillRect(x + i * 8, y, 8, 8); } ctx.fillStyle = '#f8f8f8'; ctx.beginPath(); ctx.arc(x + 14, y + 20, 6, 0, 6.28); ctx.arc(x + 19, y + 18, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.ellipse(x + 22, y + 19, 3, 2.5, 0, 0, 6.28); ctx.fill(); break;
      case 'a': ctx.fillStyle = '#6b8e23'; ctx.fillRect(x, y + 4, TILE, TILE - 4); ctx.fillStyle = '#9acd32'; ctx.fillRect(x, y, TILE, 8); if (tx === 21) { ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('АГРО', x + 16, y + 25); ctx.textAlign = 'left'; } break;
      case 'y': ctx.fillStyle = '#e7c55a'; ctx.fillRect(x + 2, y + 6, TILE - 4, TILE - 8); ctx.strokeStyle = '#c9a23a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + 4 + i * 5, y + 8); ctx.lineTo(x + 4 + i * 5, y + 26); ctx.stroke(); } break;
      case 'I': ctx.fillStyle = '#8a5a33'; ctx.fillRect(x, y + 4, TILE, TILE - 8); ctx.fillStyle = '#c97b3a'; ctx.fillRect(x + 2, y + 7, TILE - 4, 4); ctx.fillRect(x + 2, y + 18, TILE - 4, 4); ['#ff6b6b', '#4ecdc4', '#ffe66d', '#a8e6cf'][(tx + ty) % 4] && (ctx.fillStyle = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#a8e6cf'][(tx + ty) % 4], ctx.fillRect(x + 5 + (tx % 2) * 8, y + 9, 8, 7)); ctx.fillStyle = '#ff8b94'; ctx.fillRect(x + 18 - (ty % 2) * 6, y + 20, 9, 6); break;
      case 'J': ctx.fillStyle = '#6a7a8a'; ctx.fillRect(x, y + 4, TILE, TILE - 8); ctx.fillStyle = '#e8eef5'; ctx.fillRect(x + 4, y + 8, 7, 10); ctx.fillRect(x + 14, y + 8, 7, 10); ctx.fillStyle = '#f2c14e'; ctx.fillRect(x + 23, y + 10, 4, 8); ctx.fillStyle = '#c9d1ee'; ctx.fillRect(x + 6, y + 20, 18, 4); break;
      case 'M': ctx.fillStyle = '#8a5a33'; ctx.fillRect(x, y + 6, TILE, TILE - 10); ctx.fillStyle = '#c97b3a'; ctx.fillRect(x + 2, y + 8, TILE - 4, 4); ctx.fillStyle = '#555'; ctx.fillRect(x + 7, y + 15, 7, 6); ctx.fillStyle = '#2a9d8f'; ctx.fillRect(x + 18, y + 15, 9, 4); ctx.fillStyle = '#999'; ctx.fillRect(x + 20, y + 21, 6, 2); break;
      case 'E': ctx.fillStyle = '#7a4a2a'; rr(ctx, x + 4, y + 6, TILE - 8, TILE - 10, 3); ctx.fill(); ctx.fillStyle = '#a86b3d'; ctx.fillRect(x + 4, y + 10, TILE - 8, 3); ctx.fillStyle = '#f2c14e'; ctx.fillRect(x + 13, y + 17, 6, 6); break;
      case 'Q': ctx.fillStyle = '#2a9d8f'; ctx.fillRect(x, y + 4, TILE, TILE - 8); ctx.fillStyle = '#fff'; ctx.fillRect(x + 5, y + 8, TILE - 10, 4); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x, y + TILE - 8, TILE, 4); break;
      case 'Z': ctx.fillStyle = '#8e5572'; ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8); ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x + 16, y + 16, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#5e3a4e'; ctx.fillRect(x + 2, y + 4, TILE - 4, 4); break;
      case 'v': ctx.fillStyle = '#5d4037'; ctx.fillRect(x, y + 4, TILE, TILE - 8); ctx.fillStyle = '#8d6e63'; ctx.fillRect(x + 2, y + 8, TILE - 4, 4); ctx.fillRect(x + 2, y + 20, TILE - 4, 4); ['#ffcf5c', '#4ecdc4', '#ff8b94', '#a8e6cf'][(tx + ty) % 4] && (ctx.fillStyle = ['#ffcf5c', '#4ecdc4', '#ff8b94', '#a8e6cf'][(tx + ty) % 4], ctx.fillRect(x + 5 + (tx % 3) * 7, y + 10, 6, 6)); break;
      case 'c': ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x - 4, y + 8, TILE + 8, 14); ctx.fillStyle = '#2b2b33'; rr(ctx, x + 6, y - 2, 20, 14, 2); ctx.fill(); ctx.fillStyle = '#22d3ee'; ctx.fillRect(x + 8, y, 16, 9); ctx.fillStyle = '#d9d9e0'; ctx.fillRect(x + 10, y + 22, 12, 4); break;
      case 't': ctx.fillStyle = '#2b2b33'; rr(ctx, x + 2, y + 4, TILE - 4, 18, 2); ctx.fill(); ctx.fillStyle = '#7dd3fc'; ctx.fillRect(x + 5, y + 7, TILE - 10, 12); ctx.fillStyle = '#444'; ctx.fillRect(x + 13, y + 22, 6, 4); break;
      case 'e': ctx.fillStyle = '#8a5a33'; rr(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 3); ctx.fill(); ctx.fillStyle = '#ff8b94'; ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6); ctx.fillStyle = '#fff'; rr(ctx, x + 5, y + 4, TILE - 10, 8, 3); ctx.fill(); break;
      case 'p': ctx.fillStyle = '#b91c1c'; rr(ctx, x + 6, y + 2, 20, 28, 3); ctx.fill(); ctx.fillStyle = '#f8fafc'; rr(ctx, x + 10, y + 6, 12, 9, 2); ctx.fill(); ctx.fillStyle = '#111827'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⛽', x + 16, y + 25); ctx.textAlign = 'left'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x + 26, y + 10); ctx.quadraticCurveTo(x + 31, y + 20, x + 27, y + 28); ctx.stroke(); break;
      case 'f': ctx.fillStyle = '#8a5a33'; ctx.fillRect(x, y + 8, TILE, 16); ctx.fillStyle = '#a86b3d'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 2 + i * 8, y + 8, 2, 16); ctx.fillStyle = '#5e3d22'; ctx.fillRect(x + 3, y + 22, 4, 8); ctx.fillRect(x + 25, y + 22, 4, 8); ctx.font = '13px sans-serif'; ctx.fillText('🎣', x + 8, y + 20); break;
      case 'k': ctx.fillStyle = '#9ca3af'; ctx.fillRect(x, y + 4, TILE, TILE - 4); ctx.fillStyle = '#d1d5db'; ctx.fillRect(x + 2, y + 6, TILE - 4, 6); ctx.fillStyle = '#374151'; ctx.fillRect(x + 8, y + 16, 16, 10); break;
    }
  },
  // v5.6: слоеста корона с вариации по дърво (тъмна основа, среден слой,
  // светли върхове отгоре-вляво) — рисува се в y-ред с героите и колите.
  treeCrown(ctx, tx, ty) {
    const x = tx * TILE, y = ty * TILE, h = hash2(tx * 3 + 11, ty * 5 + 7);
    const pal = h > 0.66 ? ['#2c4f2a', '#3a6334', '#4f7d42', '#6b9a55']
      : h > 0.33 ? ['#2a4a30', '#375c3a', '#4a7348', '#64905c']
      : ['#314f28', '#406334', '#557d42', '#759a54'];
    const r = 14 + h * 4;
    ctx.fillStyle = pal[0];
    ctx.beginPath(); ctx.arc(x + 16, y + 12, r, 0, 6.28); ctx.arc(x + 7, y + 16, r * 0.62, 0, 6.28); ctx.arc(x + 25, y + 16, r * 0.62, 0, 6.28); ctx.fill();
    ctx.fillStyle = pal[1];
    ctx.beginPath(); ctx.arc(x + 13, y + 8, r * 0.78, 0, 6.28); ctx.arc(x + 22, y + 11, r * 0.6, 0, 6.28); ctx.fill();
    ctx.fillStyle = pal[2];
    ctx.beginPath(); ctx.arc(x + 11, y + 5, r * 0.52, 0, 6.28); ctx.arc(x + 19, y + 7, r * 0.42, 0, 6.28); ctx.fill();
    ctx.fillStyle = pal[3];
    ctx.beginPath(); ctx.arc(x + 9, y + 3, r * 0.3, 0, 6.28); ctx.arc(x + 16, y + 4, r * 0.24, 0, 6.28); ctx.fill();
    if (h > 0.9) { ctx.fillStyle = '#a84a3e'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + 8 + hash2(tx + i, ty) * 16, y + 4 + hash2(tx, ty + i) * 12, 1.7, 0, 6.28); ctx.fill(); } } // плодове
  },
  water(ctx, m, x0, x1, y0, y1) {
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (m.grid[ty] && m.grid[ty][tx] === 'W') {
      const w = Math.sin(this.t * 1.6 + tx * 1.3 + ty * 2.1) * 5;
      ctx.fillStyle = 'rgba(214,236,244,0.34)'; ctx.fillRect(tx * TILE + 8 + w, ty * TILE + 12, 11, 1.8);
      ctx.fillStyle = 'rgba(214,236,244,0.18)'; ctx.fillRect(tx * TILE + 12 - w, ty * TILE + 21, 8, 1.6);
    }
  },
  cones(ctx, x0, x1, y0, y1) {
    for (const n of Game.npcs) {
      if (n.kind !== 'teacher' && n.kind !== 'police') continue;
      if (n.x < (x0 - 8) * TILE || n.x > (x1 + 8) * TILE || n.y < (y0 - 8) * TILE || n.y > (y1 + 8) * TILE) continue;
      const range = (n.kind === 'police' ? 7 * TILE : 7.5 * TILE), half = 0.9;
      ctx.beginPath(); ctx.moveTo(n.x, n.y);
      for (let a = -half; a <= half + 0.001; a += 0.15) { const ang = n.dir + a, ca = Math.cos(ang), sa = Math.sin(ang); let r = range; for (let t = 16; t < range; t += 12) if (isSolid(Game.map, n.x + ca * t, n.y + sa * t)) { r = t; break; } ctx.lineTo(n.x + ca * r, n.y + sa * r); }
      ctx.closePath();
      const police = n.kind === 'police';
      ctx.fillStyle = n.state === 'chase' ? (police ? 'rgba(60,110,255,0.3)' : 'rgba(255,60,60,0.24)') : n.detection > 35 ? (police ? 'rgba(120,160,255,0.3)' : 'rgba(255,200,40,0.3)') : police ? 'rgba(160,190,255,0.16)' : 'rgba(255,230,120,0.18)';
      ctx.fill();
    }
  },
  toys(ctx) {
    for (const t of Game.toys) {
      if (t.taken) continue; if (t.x < this.cam.x - 60 || t.y < this.cam.y - 60 || t.x > this.cam.x + this.canvas.width / this.dpr / this.zoom + 60 || t.y > this.cam.y + this.canvas.height / this.dpr / this.zoom + 60) continue; const bob = Math.sin(this.t * 3 + t.x) * 1.6, x = t.x, y = t.y - 2 + bob;
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x, t.y + 8, 9, 4, 0, 0, 6.28); ctx.fill();
      // всяка играчка със собствен мини-спрайт, не просто кръгче
      switch (t.item) {
        case 'ball': ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, 0.4, 2.6); ctx.stroke(); break;
        case 'car': ctx.fillStyle = '#3b82f6'; rr(ctx, x - 10, y - 2, 20, 7, 3); ctx.fill(); ctx.fillStyle = '#2563eb'; rr(ctx, x - 6, y - 8, 12, 7, 3); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x - 6, y + 6, 3, 0, 6.28); ctx.arc(x + 6, y + 6, 3, 0, 6.28); ctx.fill(); break;
        case 'dino': ctx.fillStyle = '#34c759'; ctx.beginPath(); ctx.ellipse(x, y + 2, 9, 6, 0, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.arc(x + 8, y - 5, 4.5, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 8, y + 4); ctx.lineTo(x - 14, y + 8); ctx.lineTo(x - 7, y + 7); ctx.fill(); ctx.fillStyle = '#1e7a3c'; [-4, 1, 6].forEach(dx => { ctx.beginPath(); ctx.moveTo(x + dx, y - 3); ctx.lineTo(x + dx + 2, y - 8); ctx.lineTo(x + dx + 4, y - 3); ctx.fill(); }); break;
        case 'plush': ctx.fillStyle = '#b07a45'; ctx.beginPath(); ctx.arc(x - 6, y - 7, 4, 0, 6.28); ctx.arc(x + 6, y - 7, 4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#c98d5a'; ctx.beginPath(); ctx.arc(x, y - 2, 8, 0, 6.28); ctx.fill(); ctx.fillStyle = '#33241a'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 1.2, 0, 6.28); ctx.arc(x + 3, y - 3, 1.2, 0, 6.28); ctx.fill(); break;
        case 'blocks': ctx.fillStyle = '#f59e0b'; ctx.fillRect(x - 9, y - 1, 9, 9); ctx.fillStyle = '#3b82f6'; ctx.fillRect(x + 1, y - 1, 9, 9); ctx.fillStyle = '#ef4444'; ctx.fillRect(x - 4, y - 10, 9, 9); break;
        case 'duck': ctx.fillStyle = '#ffd93b'; ctx.beginPath(); ctx.ellipse(x, y + 2, 9, 6, 0, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.arc(x + 7, y - 4, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.moveTo(x + 11, y - 4); ctx.lineTo(x + 16, y - 2); ctx.lineTo(x + 11, y); ctx.fill(); break;
        case 'hoop': ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.28); ctx.stroke(); break;
        case 'bucket': ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(x - 8, y - 6); ctx.lineTo(x + 8, y - 6); ctx.lineTo(x + 6, y + 8); ctx.lineTo(x - 6, y + 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.ellipse(x, y - 6, 8, 2.5, 0, 0, 6.28); ctx.fill(); break;
        case 'robot': ctx.fillStyle = '#94a3b8'; rr(ctx, x - 7, y - 8, 14, 12, 3); ctx.fill(); ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 1.8, 0, 6.28); ctx.arc(x + 3, y - 3, 1.8, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y - 12); ctx.stroke(); ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x, y - 13, 2, 0, 6.28); ctx.fill(); break;
        case 'puzzle': ctx.fillStyle = '#14b8a6'; rr(ctx, x - 8, y - 6, 13, 13, 2); ctx.fill(); ctx.beginPath(); ctx.arc(x - 1, y - 7, 3.5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#f59e0b'; rr(ctx, x + 2, y, 11, 11, 2); ctx.fill(); break;
        default: ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.28); ctx.fill();
      }
      // лек блясък, за да се забелязват
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.sin(this.t * 4 + t.x) * 0.2) + ')';
      ctx.beginPath(); ctx.arc(x - 3, y - 5, 1.8, 0, 6.28); ctx.fill();
    }
  },
  // ---------- герои ----------
  human(ctx, e, o) {
    const moving = o.moving, bob = Math.sin(e.bob) * (moving ? 1.6 : 0.4), x = e.x, y = e.y;
    const walk = moving ? Math.sin(e.bob * 2.2) : 0;
    ctx.fillStyle = 'rgba(16,24,16,0.30)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 13, o.r + 3, 4.6, 0, 0, 6.28); ctx.fill();
    if (o.bike) { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x - 10, y + 10, 5, 0, 6.28); ctx.arc(x + 10, y + 10, 5, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#777'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10, y + 10); ctx.lineTo(x + 10, y + 10); ctx.stroke(); }
    // крака + обувки
    if (moving) {
      ctx.fillStyle = o.pants || '#2b3a55'; ctx.fillRect(x - 6 + walk * 3, y + 6, 5, 7); ctx.fillRect(x + 2 - walk * 3, y + 6, 5, 7);
      ctx.fillStyle = '#20242c'; ctx.fillRect(x - 7 + walk * 3, y + 12, 6, 3); ctx.fillRect(x + 2 - walk * 3, y + 12, 6, 3);
    } else {
      ctx.fillStyle = o.pants || '#2b3a55'; ctx.fillRect(x - 6, y + 6, 5, 7); ctx.fillRect(x + 2, y + 6, 5, 7);
      ctx.fillStyle = '#20242c'; ctx.fillRect(x - 7, y + 12, 6, 3); ctx.fillRect(x + 2, y + 12, 6, 3);
    }
    // ръце (люлее се при ходене) + ръце-кожа
    ctx.fillStyle = o.body;
    ctx.fillRect(x - o.r - 3 + walk * 2.4, y - 2 + bob * 0.3, 4, o.tall ? 11 : 9);
    ctx.fillRect(x + o.r - 1 - walk * 2.4, y - 2 + bob * 0.3, 4, o.tall ? 11 : 9);
    ctx.fillStyle = o.skin;
    ctx.beginPath(); ctx.arc(x - o.r - 1 + walk * 2.4, y + (o.tall ? 10 : 8) + bob * 0.3, 2, 0, 6.28); ctx.arc(x + o.r + 1 - walk * 2.4, y + (o.tall ? 10 : 8) + bob * 0.3, 2, 0, 6.28); ctx.fill();
    // качулка (худито на дилъра)
    if (o.hood) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(x, y - 8 + bob, o.head + 4, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); }
    // тяло: основа + подгъв + отблясък
    ctx.fillStyle = o.skin; ctx.fillRect(x - 2.5, y - 6 + bob * 0.3, 5, 4); // врат
    ctx.fillStyle = o.body; ctx.strokeStyle = 'rgba(20,16,12,0.4)'; ctx.lineWidth = 1.1; rr(ctx, x - o.r, y - 4 + bob * 0.3, o.r * 2, (o.tall ? 18 : 14) + bob * 0.3, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; rr(ctx, x - o.r + 1.5, y - 3 + bob * 0.3, o.r * 0.9, (o.tall ? 15 : 11), 4); ctx.fill(); // светлина отляво
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(ctx, x + o.r * 0.25, y - 3 + bob * 0.3, o.r * 0.65, (o.tall ? 15 : 11), 4); ctx.fill(); // сянка отдясно
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x - o.r + 1.5, y + (o.tall ? 10 : 7) + bob * 0.3, o.r * 2 - 3, 3);
    if (o.apron) { ctx.fillStyle = '#fff'; rr(ctx, x - 5, y - 1 + bob * 0.3, 10, 10, 2); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(x - 5, y + 3 + bob * 0.3, 10, 1.5); }
    if (o.pack) { ctx.fillStyle = '#f59e0b'; rr(ctx, x - o.r - 4, y - 2 + bob * 0.3, 6, 11, 2); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - o.r - 4, y + 2 + bob * 0.3, 6, 1.5); }
    if (o.bag) { ctx.fillStyle = '#8a5a33'; rr(ctx, x + o.r - 1 - walk * 2.4, y + 2 + bob * 0.3, 7, 9, 2); ctx.fill(); ctx.fillStyle = '#6b4426'; ctx.fillRect(x + o.r - 1 - walk * 2.4, y + 2 + bob * 0.3, 7, 2); }
    // глава: кожа + уши + коса
    const hy = y - 10 + bob;
    ctx.fillStyle = o.skin; ctx.beginPath(); ctx.arc(x - o.head + 1, hy, 2, 0, 6.28); ctx.arc(x + o.head - 1, hy, 2, 0, 6.28); ctx.fill(); // уши
    ctx.beginPath(); ctx.arc(x, hy, o.head, 0, 6.28); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
    ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(x, hy - 1, o.head + 0.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(x - o.head * 0.35, hy - o.head * 0.55, o.head * 0.38, Math.PI, Math.PI * 1.7); ctx.fill(); // отблясък в косата
    ctx.fillRect(x - o.head + 1, hy - o.head - 1, o.head * 2 - 2, 2); // коса отзад
    if (o.bun) { ctx.beginPath(); ctx.arc(x, hy - o.head - 2, 4, 0, 6.28); ctx.fill(); }
    if (o.cap) { ctx.fillStyle = o.cap; ctx.beginPath(); ctx.arc(x, hy - 2, o.head + 1, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(x + (Math.cos(e.dir) > 0 ? 0 : -o.head - 5), hy - 3, o.head + 5, 3); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x, hy - 3, o.head * 0.6, Math.PI, Math.PI * 2); ctx.fill(); if (o.badge) { ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x + (Math.cos(e.dir) > 0 ? 3 : -3), hy - 6, 1.5, 0, 6.28); ctx.fill(); } }
    if (o.hat) { ctx.fillStyle = '#1c1917'; ctx.fillRect(x - o.head - 2, hy - 5, o.head * 2 + 4, 3); ctx.fillRect(x - 6, hy - 12, 12, 8); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x - 6, hy - 12, 12, 2); }
    if (o.shades) { ctx.fillStyle = '#111'; ctx.fillRect(x - 6, hy - 2, 12, 3.4); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x - 5, hy - 1.6, 4, 1.2); }
    const ex = Math.cos(e.dir) * 2.5, ey = Math.sin(e.dir) * 1.5;
    if (!o.shades) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 3 + ex, hy + ey, 2.2, 0, 6.28); ctx.arc(x + 3 + ex, hy + ey, 2.2, 0, 6.28); ctx.fill(); ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.arc(x - 3 + ex, hy + ey, 1.3, 0, 6.28); ctx.arc(x + 3 + ex, hy + ey, 1.3, 0, 6.28); ctx.fill(); }
    if (o.glasses) { ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x - 3 + ex, hy + ey, 3, 0, 6.28); ctx.arc(x + 3 + ex, hy + ey, 3, 0, 6.28); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 1.5 + ex, hy + 4 + ey, 3, 1);
    if (o.mark) { ctx.fillStyle = '#ff3b3b'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(o.mark, x, hy - o.head - 4); ctx.textAlign = 'left'; }
  },
  player(ctx, p) { this.human(ctx, p, { r: 9, head: 7, body: '#b04038', skin: '#eec39a', hair: '#4a2c12', bike: p.bike && Game.map.outdoor, moving: p.moving, cap: '#c8a24d', pants: '#33404f', pack: Economy.carriedToys() > 0 }); },
  npc(ctx, n) {
    const o = { moving: n.state === 'walk' || n.state === 'patrol' || n.state === 'chase' || n.state === 'return' };
    if (n.kind === 'teacher') this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: n.state === 'chase' ? '#a04a28' : '#5e4a7a', skin: '#ffd9b3', hair: '#2a1a0a', bun: true, glasses: true, mark: n.state === 'chase' ? '!' : n.detection > 35 ? '?' : '' }));
    else if (n.kind === 'kid') { this.human(ctx, n, Object.assign(o, { r: 9, head: 7, body: n.color, skin: '#ffd9b3', hair: n.hair, pants: '#2b3a55' })); this.bubble(ctx, n, n.bub || '$'); }
    else if (n.kind === 'older') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#3a5a8c', skin: '#e8bd94', hair: '#1f2937', pack: true })); this.bubble(ctx, n, '🃏'); }
    else if (n.kind === 'mom') this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#a03a4e', skin: '#eec39a', hair: '#5a2d0c', bun: true, apron: true }));
    else if (n.kind === 'shady') this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#374151', skin: '#d9b38c', hair: '#111', hat: true, shades: true }));
    else if (n.kind === 'vendor') this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#38665e', skin: '#e8bd94', hair: '#374151', apron: true }));
    else if (n.kind === 'police') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: n.state === 'chase' ? '#2c4a8c' : '#2a4478', skin: '#f1c9a5', hair: '#1f2937', cap: '#0f172a', badge: true, shades: true, mark: n.state === 'chase' ? '🚨' : '' })); if (n.state === 'chase') this.siren(ctx, n); }
    else if (n.kind === 'dealer') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#292524', skin: '#d9b38c', hair: '#111', hood: true, shades: true })); this.bubble(ctx, n, '🌫️'); }
    else if (n.kind === 'buyer') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#57534e', skin: '#d9b38c', hair: '#292524', shades: true, bag: true })); this.bubble(ctx, n, '💸'); }
    else if (n.kind === 'walker') { this.human(ctx, n, Object.assign(o, { r: 10, head: 7.5, tall: true, body: n.color, skin: n.skin || '#ffd9b3', hair: n.hair, cap: n.hat, bag: n.bag, pants: '#374151' })); if (Save.data.rain) { ctx.fillStyle = 'rgba(37,99,235,0.9)'; ctx.beginPath(); ctx.arc(n.x, n.y - 16, 15, Math.PI, 6.29); ctx.fill(); ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(n.x, n.y - 16); ctx.lineTo(n.x, n.y - 2); ctx.stroke(); } else if (dist(n.x, n.y, Game.player.x, Game.player.y) < 3.4 * TILE && Math.sin(this.t * 0.7 + n.bob) > 0.86) this.bubble(ctx, n, '💬'); }
    else if (n.kind === 'pet') this.pet(ctx, n);
    else if (n.kind === 'ivan') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#38665e', skin: '#e8bd94', hair: '#374151', cap: '#f59e0b', apron: true, bag: true })); this.bubble(ctx, n, n.bub || '🧑‍🌾'); }
    else if (n.kind === 'customs') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#334155', skin: '#f1c9a5', hair: '#1f2937', cap: '#f59e0b', badge: true, bag: true })); this.bubble(ctx, n, '📦'); }
    else if (n.kind === 'woodtrader') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#8a5a30', skin: '#e0af82', hair: '#4a2c12', hat: true, apron: true })); this.bubble(ctx, n, '🪵'); }
    else if (n.kind === 'farmtrader') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#5d7434', skin: '#e0af82', hair: '#6b4426', hat: true, apron: true })); this.bubble(ctx, n, '🐐'); }
    else if (n.kind === 'huntbuyer') { this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#365314', skin: '#e8b98a', hair: '#3a2a16', hat: true, apron: true })); this.bubble(ctx, n, '🦌'); }
    else this.human(ctx, n, Object.assign(o, { r: 11, head: 8, tall: true, body: '#38665e', skin: '#e8bd94', hair: '#374151' }));
  },
  pet(ctx, n) {
    const dog = n.petKind === 'dog', x = n.x, y = n.y, flip = Math.cos(n.dir) < 0 ? -1 : 1, bob = Math.sin(n.bob) * 1.2;
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 7, 11, 4, 0, 0, 6.28); ctx.fill();
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(flip, 1);
    const fur = dog ? '#a3703f' : '#6b7280', fur2 = dog ? '#8a5a2f' : '#4b5563';
    // тяло
    ctx.fillStyle = fur; rr(ctx, -10, -4, 20, 10, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, -9, -3, 18, 3, 2); ctx.fill();
    // крака
    ctx.fillStyle = fur2; ctx.fillRect(-8, 5, 3, 4); ctx.fillRect(5, 5, 3, 4);
    // глава
    ctx.fillStyle = fur; ctx.beginPath(); ctx.arc(9, -4, 5.5, 0, 6.28); ctx.fill();
    // уши
    ctx.fillStyle = fur2; if (dog) { ctx.fillRect(4, -11, 3, 5); ctx.fillRect(10, -11, 3, 5); } else { ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(2, -13); ctx.lineTo(7, -9); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(14, -13); ctx.lineTo(9, -9); ctx.fill(); }
    // очи и нос
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(11, -5, 1.6, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(11, -5, 1.1, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.arc(14, -3, 1, 0, 6.28); ctx.fill();
    // колие с джънглене
    ctx.strokeStyle = dog ? '#e11d48' : '#f2c14e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(9, 0.5, 4.6, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    if (!dog) { ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(9, 4.5, 1.4, 0, 6.28); ctx.fill(); }
    // опашка
    ctx.strokeStyle = fur2; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-15, -3 + Math.sin(n.bob * 2) * 3, -13, -8); ctx.stroke();
    ctx.restore();
  },
  siren(ctx, n) {
    const ph = Math.floor(this.t * 6) % 2;
    ctx.fillStyle = ph ? 'rgba(255,60,60,0.16)' : 'rgba(70,130,255,0.16)';
    ctx.beginPath(); ctx.arc(n.x, n.y - 6, 22, 0, 6.28); ctx.fill();
    ctx.fillStyle = ph ? '#ff4040' : '#4f83ff';
    ctx.beginPath(); ctx.arc(n.x, n.y - 26, 4.5, 0, 6.28); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(n.x - 1.5, n.y - 27.5, 1.4, 0, 6.28); ctx.fill();
  },
  bubble(ctx, n, txt) {
    if (dist(n.x, n.y, Game.player.x, Game.player.y) > 6 * TILE) return;
    const x = n.x, y = n.y - 32 + Math.sin(this.t * 3) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; rr(ctx, x - 9, y - 9, 18, 16, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.moveTo(x - 3, y + 7); ctx.lineTo(x + 3, y + 7); ctx.lineTo(x, y + 11); ctx.fill();
    ctx.fillStyle = '#333'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y - 1); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  },
  animal(ctx, a) {
    const T = Economy.ANIMALS[a.type], bob = Math.sin(a.bob) * 1.5, x = a.x, y = a.y + bob, flip = Math.cos(a.dir) < 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, a.y + 9, 13, 5, 0, 0, 6.28); ctx.fill();
    const baby = !Economy.isAdult(a), bs = baby ? 0.62 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * bs, bs);
    const legs = c => { ctx.fillStyle = c; ctx.fillRect(-8, 4, 3, 7 + (a.state === 'walk' ? Math.sin(a.bob * 2) * 2 : 0)); ctx.fillRect(5, 4, 3, 7 - (a.state === 'walk' ? Math.sin(a.bob * 2) * 2 : 0)); };
    switch (a.type) {
      case 'goat': legs('#c9b79c'); ctx.fillStyle = '#f1ebdd'; ctx.strokeStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -11, -6, 22, 12, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f1ebdd'; ctx.beginPath(); ctx.arc(11, -8, 6, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(9, -13); ctx.lineTo(7, -18); ctx.moveTo(13, -13); ctx.lineTo(13, -18); ctx.stroke(); ctx.fillStyle = '#d9c7a8'; ctx.fillRect(10, -3, 3, 5); ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.arc(13, -9, 1.3, 0, 6.28); ctx.fill(); break;
      case 'chicken': ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 6, 0, 0, 6.28); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(7, -5, 4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#e11d48'; ctx.fillRect(6, -10, 3, 3); ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.moveTo(11, -5); ctx.lineTo(15, -4); ctx.lineTo(11, -3); ctx.fill(); ctx.fillStyle = '#f59e0b'; ctx.fillRect(-2, 5, 2, 4); ctx.fillRect(2, 5, 2, 4); break;
      case 'sheep': legs('#444'); ctx.fillStyle = '#f8f8f8'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-8 + i * 4, -2 - (i % 2) * 3, 5, 0, 6.28); ctx.fill(); } ctx.fillStyle = '#333'; ctx.beginPath(); ctx.ellipse(10, -4, 5, 4, 0, 0, 6.28); ctx.fill(); break;
      case 'pig': legs('#e88aa0'); ctx.fillStyle = '#f4a3b8'; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -11, -6, 22, 12, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e88aa0'; ctx.beginPath(); ctx.ellipse(11, -1, 4, 3, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#9c3350'; ctx.fillRect(10, -2, 1, 2); ctx.fillRect(12, -2, 1, 2); ctx.strokeStyle = '#e88aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-13, -3, 3.4, Math.PI * 0.4, Math.PI * 1.7); ctx.stroke(); ctx.lineWidth = 1; break;
      case 'alpaca': legs('#e8e1d3'); ctx.fillStyle = '#f5efe3'; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -10, -6, 20, 12, 7); ctx.fill(); ctx.stroke(); ctx.fillRect(7, -18, 7, 16); ctx.fillStyle = '#f5efe3'; ctx.beginPath(); ctx.arc(11, -19, 6, 0, 6.28); ctx.fill(); ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.arc(13, -20, 1.3, 0, 6.28); ctx.fill(); break;
      case 'cow': legs('#555'); ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.3)'; rr(ctx, -13, -7, 26, 14, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(-5, -2, 4, 3, 0, 0, 6.28); ctx.ellipse(4, 2, 3, 2, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#f3c6c6'; ctx.beginPath(); ctx.arc(13, -7, 6, 0, 6.28); ctx.fill(); ctx.fillStyle = '#333'; ctx.fillRect(9, -14, 2, 3); ctx.fillRect(15, -14, 2, 3); ctx.fillStyle = '#e8d8b0'; ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(7, -18); ctx.lineTo(10.5, -14.5); ctx.fill(); ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(17, -18); ctx.lineTo(13.5, -14.5); ctx.fill(); break;
    }
    ctx.restore();
    if (a.ready) { ctx.fillStyle = '#f2d16b'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x, y - 20); ctx.textAlign = 'left'; }
    if (a.hunger < 25) { ctx.fillStyle = 'rgba(255,80,80,0.9)'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('глад!', x, y - 28 + (a.ready ? -14 : 0)); ctx.textAlign = 'left'; }
    if (baby) { ctx.fillStyle = '#fde68a'; ctx.font = '800 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Economy.ANIMALS[a.type].baby + ' · расте ' + Math.max(1, Economy.ANIMALS[a.type].grow - Math.floor(a.ageDays || 0)) + 'д', x, a.y + 40); ctx.textAlign = 'left'; }
  },
  vehicle(ctx, type, x, y, dir, driven, colOverride, state) {
    const steer = state && typeof state.steer === 'number' ? state.steer : 0;
    const braking = !!(state && (state.brake || state.braking));
    const gas = !!(state && state.gas);
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
    if (type === 'horseCart') {
      const wood = Save.data.forest.cartWood, bob = driven && Math.abs(state.speed || 0) > 4 ? Math.sin(this.t * 9) * 1.4 : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, 8, 42, 17, 0, 0, 6.28); ctx.fill();
      // каруца отзад
      ctx.fillStyle = '#8a5a33'; ctx.strokeStyle = '#5e3d22'; ctx.lineWidth = 1.6; rr(ctx, -38, -14, 34, 28, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(70,45,20,0.55)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-36, -10 + i * 7); ctx.lineTo(-6, -10 + i * 7); ctx.stroke(); }
      // трупи в каруцата според товара
      const logs = Math.min(6, Math.ceil(wood / 5));
      for (let i = 0; i < logs; i++) { const lx = -32 + (i % 3) * 10, ly = -8 + Math.floor(i / 3) * 13; ctx.fillStyle = '#a86b3d'; rr(ctx, lx, ly, 9, 10, 3); ctx.fill(); ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(lx + 7, ly + 5, 3, 0, 6.28); ctx.fill(); }
      // големи колела със спици
      for (const wy of [-16, 16]) {
        ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-24, wy, 8, 0, 6.28); ctx.stroke();
        const wa = driven && state ? (state.wheelAngle || 0) : 0.5; ctx.lineWidth = 1.6; for (let a = 0; a < 6.28; a += 1.05) { ctx.beginPath(); ctx.moveTo(-24, wy); ctx.lineTo(-24 + Math.cos(a + wa) * 7, wy + Math.sin(a + wa) * 7); ctx.stroke(); }
      }
      // тегличи + кон отпред
      ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(16, -6); ctx.moveTo(-4, 9); ctx.lineTo(16, 6); ctx.stroke();
      ctx.fillStyle = '#7a4a2a'; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; rr(ctx, 12, -8 + bob * 0.3, 24, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a5a33'; ctx.beginPath(); ctx.ellipse(39, bob * 0.3, 9, 6, 0, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.moveTo(31, -7); ctx.lineTo(28, -13); ctx.lineTo(35, -8); ctx.moveTo(31, 7); ctx.lineTo(28, 13); ctx.lineTo(35, 8); ctx.fill();
      ctx.fillRect(16, -9 + bob * 0.3, 13, 3); // грива
      ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.arc(42, -3, 1.5, 0, 6.28); ctx.arc(42, 3, 1.5, 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(12, 0); ctx.quadraticCurveTo(4, 5 + Math.sin(this.t * 4) * 3, 2, 11); ctx.stroke(); // опашка
      ctx.strokeStyle = '#5e3d22'; ctx.lineWidth = 3.6;
      const leg = driven && Math.abs(state.speed || 0) > 4 ? Math.sin((state.wheelAngle || 0) * 2.2) * 4.5 : 0;
      ctx.beginPath(); ctx.moveTo(17, -7); ctx.lineTo(15 + leg, -13); ctx.moveTo(17, 7); ctx.lineTo(15 - leg, 13); ctx.moveTo(31, -7); ctx.lineTo(33 - leg, -13); ctx.moveTo(31, 7); ctx.lineTo(33 + leg, 13); ctx.stroke();
      if (driven) { ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(-10, 0, 4.2, 0, 6.28); ctx.fill(); ctx.fillStyle = '#ffcf5c'; ctx.beginPath(); ctx.arc(-10, 0, 4.6, Math.PI, 6.28); ctx.fill(); }
      ctx.restore();
      if (wood) { ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(x + 30, y - 18, 9, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(wood), x + 30, y - 14.5); ctx.textAlign = 'left'; }
      return;
    }
    if (type === 'scooter' || type === 'moped' || type === 'motorcycle' || type === 'motor') {
      const big = type === 'motorcycle' || type === 'motor';
      const col = colOverride || (Save.data.vehiclePaint && Save.data.vehiclePaint[type === 'motor' ? 'motor' : 'scooter']) || (big ? '#111827' : '#f43f5e');
      const wa = state ? (state.wheel !== undefined ? state.wheel : state.wheelAngle || 0) : 0;
      const L2 = big ? 21 : 17;
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, 5, L2 + 5, 8, 0, 0, 6.29); ctx.fill();
      for (const wx of [-L2, L2]) { ctx.fillStyle = '#14171c'; ctx.beginPath(); ctx.arc(wx, 0, big ? 7 : 6, 0, 6.29); ctx.fill(); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx - Math.cos(wa) * 4.5, -Math.sin(wa) * 4.5); ctx.lineTo(wx + Math.cos(wa) * 4.5, Math.sin(wa) * 4.5); ctx.stroke(); }
      ctx.fillStyle = col; rr(ctx, -L2, big ? -6 : -5, L2 * 1.55, big ? 12 : 10, 6); ctx.fill();
      ctx.fillStyle = '#1f2937'; rr(ctx, -L2 + 2, -4, big ? 17 : 13, 8, 3); ctx.fill(); // седалка
      if (big) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(4, -7); ctx.lineTo(L2 + 3, -3); ctx.lineTo(L2 + 3, 3); ctx.lineTo(6, 7); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L2 - 4, 0); ctx.lineTo(L2 + 1, -2); ctx.stroke();
      ctx.fillStyle = '#93c5fd'; ctx.beginPath(); ctx.ellipse(L2 - 6, -8, 3.4, 2, 0.4, 0, 6.29); ctx.ellipse(L2 - 6, 8, 3.4, 2, -0.4, 0, 6.29); ctx.fill(); // огледала
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(L2 + 2, 0, 2.8, 0, 6.29); ctx.fill();
      ctx.fillStyle = braking ? '#ff2222' : '#c2413a'; if (braking) { ctx.shadowColor = '#ff2222'; ctx.shadowBlur = 8; }
      ctx.beginPath(); ctx.arc(-L2 - 2, 0, 2.4, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0;
      if (state && state.blink && Math.floor(this.t * 2.4) % 2 === 0) { ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(L2, state.blink < 0 ? -7 : 7, 2.8, 0, 6.29); ctx.fill(); }
      // ездач с каска (паркираният мотор на играча е без ездач)
      if (driven || state) {
        ctx.fillStyle = big ? '#111827' : '#2563eb'; rr(ctx, -7, -5, 12, 10, 4); ctx.fill();
        ctx.strokeStyle = big ? '#111827' : '#2563eb'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(L2 - 5, -6); ctx.moveTo(2, 4); ctx.lineTo(L2 - 5, 6); ctx.stroke();
        ctx.fillStyle = col === '#111827' ? '#f59e0b' : '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, 6.29); ctx.fill(); // каска
        ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.arc(2.6, 0, 3, -0.9, 0.9); ctx.fill(); // визьор
      }
      ctx.restore(); return;
    }
    const isVan = type === 'van' || type === 'truck' || type === 'minibus' || type === 'bus' || type === 'ambulance' || type === 'firetruck';
    const L = type === 'truck' || type === 'bus' || type === 'firetruck' ? 60 : isVan ? 54 : type === 'sport' || type === 'cabrio' ? 46 : type === 'suv' || type === 'jeep' || type === 'pickup' ? 48 : type === 'estate' ? 47 : type === 'limousine' ? 56 : type === 'retro' ? 45 : 44;
    const W = isVan ? 27 : type === 'suv' || type === 'jeep' || type === 'pickup' ? 26 : 24;
    const body = colOverride || (driven && Save.data.vehiclePaint && Save.data.vehiclePaint[type] ? Save.data.vehiclePaint[type] : type === 'van' || type === 'minibus' || type === 'bus' ? '#f1f5f9' : type === 'taxi' ? '#facc15' : type === 'policecar' ? '#f8fafc' : '#d62828');
    // сянка
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; rr(ctx, -L / 2 + 2, -W / 2 + 5, L, W, 8); ctx.fill();
    // гуми (предните завиват с волана)
    const wheel = (wx, wy, front) => {
      ctx.save(); ctx.translate(wx, wy); if (front) ctx.rotate(steer * 0.45);
      ctx.fillStyle = '#14171c'; rr(ctx, -6, -3.4, 12, 6.8, 3); ctx.fill();
      if (type === 'retro') { ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 3.1, 0, 6.29); ctx.stroke(); }
      ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, 6.28); ctx.fill();
      const wa = state ? (state.wheel !== undefined ? state.wheel : state.wheelAngle || 0) : 0;
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.1; ctx.beginPath();
      ctx.moveTo(-Math.cos(wa) * 2.4, -Math.sin(wa) * 2.4); ctx.lineTo(Math.cos(wa) * 2.4, Math.sin(wa) * 2.4);
      ctx.moveTo(-Math.cos(wa + 1.57) * 2.4, -Math.sin(wa + 1.57) * 2.4); ctx.lineTo(Math.cos(wa + 1.57) * 2.4, Math.sin(wa + 1.57) * 2.4); ctx.stroke();
      ctx.restore();
    };
    wheel(L / 2 - 11, -W / 2 - 1, true); wheel(L / 2 - 11, W / 2 + 1, true);
    wheel(-L / 2 + 11, -W / 2 - 1, false); wheel(-L / 2 + 11, W / 2 + 1, false);
    // купе с обем: основен цвят + светлина отгоре / сянка отдолу (кеширан overlay)
    ctx.fillStyle = body; ctx.strokeStyle = 'rgba(18,22,28,0.6)'; ctx.lineWidth = 1.5;
    rr(ctx, -L / 2, -W / 2, L, W, isVan ? 6 : 9); ctx.fill();
    const gKey = 'ov|' + W;
    let grad = this._gradCache[gKey];
    if (!grad) { grad = ctx.createLinearGradient(0, -W / 2, 0, W / 2); grad.addColorStop(0, 'rgba(255,255,255,0.30)'); grad.addColorStop(0.38, 'rgba(255,255,255,0.04)'); grad.addColorStop(0.72, 'rgba(0,0,0,0.10)'); grad.addColorStop(1, 'rgba(0,0,0,0.34)'); this._gradCache[gKey] = grad; }
    ctx.fillStyle = grad; rr(ctx, -L / 2, -W / 2, L, W, isVan ? 6 : 9); ctx.fill(); ctx.stroke();
    // прагове и арки на колелата
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-L / 2 + 8, -W / 2, L - 16, 2.4); ctx.fillRect(-L / 2 + 8, W / 2 - 2.4, L - 16, 2.4);
    ctx.fillStyle = 'rgba(12,14,18,0.55)';
    for (const wx of [L / 2 - 11, -L / 2 + 11]) { ctx.beginPath(); ctx.arc(wx, -W / 2, 8, 0, Math.PI); ctx.fill(); ctx.beginPath(); ctx.arc(wx, W / 2, 8, Math.PI, 6.29); ctx.fill(); }
    if (type === 'truck') {
      ctx.fillStyle = '#e2e8f0'; rr(ctx, -L / 2 + 2, -W / 2 + 2, L * 0.58, W - 4, 3); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.stroke();
      ctx.fillStyle = '#64748b'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ТОВАР', -L / 4, 3); ctx.textAlign = 'left';
      ctx.fillStyle = '#425c6e'; rr(ctx, L / 2 - 15, -W / 2 + 3, 11, W - 6, 3); ctx.fill();
    } else if (isVan) {
      ctx.fillStyle = '#1d4ed8'; ctx.fillRect(-L / 2 + 2, 3, L - 4, 5);
      ctx.fillStyle = '#425c6e'; rr(ctx, L / 2 - 16, -W / 2 + 3, 12, W - 6, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(15,40,80,0.35)'; ctx.beginPath(); ctx.moveTo(-8, -W / 2 + 2); ctx.lineTo(-8, W / 2 - 2); ctx.moveTo(L / 2 - 18, -W / 2 + 2); ctx.lineTo(L / 2 - 18, W / 2 - 2); ctx.stroke();
      ctx.fillStyle = '#1d4ed8'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ТОШО ЕКСПРЕС', -12, -3); ctx.textAlign = 'left';
      ctx.fillStyle = '#8b929c'; ctx.fillRect(-15, 0, 5, 2);
      if (type === 'ambulance') { ctx.fillStyle = '#dc2626'; ctx.fillRect(-16, -3, 16, 6); ctx.fillRect(-11, -8, 6, 16); ctx.fillStyle = '#dc2626'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЛИНЕЙКА', -8, 11); ctx.textAlign = 'left'; const ph = Math.floor(this.t * 6) % 2; ctx.fillStyle = ph ? '#38bdf8' : '#2563eb'; ctx.beginPath(); ctx.arc(8, 0, 4.4, 0, 6.29); ctx.fill(); }
      if (type === 'firetruck') { ctx.fillStyle = '#f8fafc'; ctx.fillRect(-L / 2 + 3, -3, L - 20, 6); ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-L / 2 + 5, -7); ctx.lineTo(L / 2 - 18, -7); ctx.moveTo(-L / 2 + 5, 7); ctx.lineTo(L / 2 - 18, 7); ctx.stroke(); ctx.lineWidth = 1.6; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-L / 2 + 8 + i * 6, -7); ctx.lineTo(-L / 2 + 8 + i * 6, 7); ctx.stroke(); } const ph = Math.floor(this.t * 6) % 2; ctx.fillStyle = ph ? '#38bdf8' : '#facc15'; ctx.beginPath(); ctx.arc(L / 2 - 10, 0, 4.4, 0, 6.29); ctx.fill(); }
      if (type === 'bus') { ctx.fillStyle = '#425c6e'; for (let i = 0; i < 6; i++) ctx.fillRect(-L / 2 + 4 + i * 8, -W / 2 + 3, 6.5, 7); ctx.fillStyle = '#0369a1'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ГРАДСКИ ТРАНСПОРТ', -6, 9); ctx.textAlign = 'left'; }
      if (type === 'minibus') { ctx.fillStyle = '#425c6e'; for (let i = 0; i < 4; i++) ctx.fillRect(-L / 2 + 5 + i * 9, -W / 2 + 3, 7, 6); }
    } else {
      // стъкла / покрив / стълбове
      const cabinX = type === 'hatch' ? -13 : -11, cabinL = type === 'sport' ? 22 : 25;
      ctx.fillStyle = '#3d5566'; rr(ctx, cabinX, -W / 2 + 3.5, cabinL, W - 7, 5); ctx.fill();
      ctx.fillStyle = 'rgba(210,232,242,0.45)'; ctx.beginPath(); ctx.moveTo(cabinX + 4, W / 2 - 5); ctx.lineTo(cabinX + 11, -W / 2 + 5); ctx.lineTo(cabinX + 16, -W / 2 + 5); ctx.lineTo(cabinX + 9, W / 2 - 5); ctx.fill();
      ctx.fillStyle = body; rr(ctx, cabinX + 6, -W / 2 + 5, cabinL - 12, W - 10, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; rr(ctx, cabinX + 6, -W / 2 + 5, cabinL - 12, W - 10, 4); ctx.stroke();
      if (type === 'sport') { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-L / 2 + 1, -W / 2 + 2, 5, W - 4); ctx.fillStyle = '#fff'; ctx.fillRect(-L / 2 + 8, -2, L - 14, 4); }
      if (type === 'taxi') { ctx.fillStyle = '#111'; rr(ctx, -5, -6, 12, 12, 3); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TAXI', 1, 2.5); ctx.textAlign = 'left'; }
      if (type === 'suv') { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(cabinX + 2, -W / 2 + 1, cabinL - 2, 3); ctx.fillRect(cabinX + 2, W / 2 - 4, cabinL - 2, 3); }
      if (type === 'estate') { ctx.fillStyle = '#3d5566'; rr(ctx, -L / 2 + 3, -W / 2 + 4, 9, W - 8, 3); ctx.fill(); }
      if (type === 'pickup') { ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, -L / 2 + 3, -W / 2 + 3, 16, W - 6, 3); ctx.fill(); ctx.fillStyle = '#a86b3d'; ctx.fillRect(-L / 2 + 6, -5, 10, 4); ctx.fillRect(-L / 2 + 6, 2, 10, 4); }
      if (type === 'policecar') { ctx.fillStyle = '#1d4ed8'; ctx.fillRect(-L / 2 + 4, -4, L - 8, 8); ctx.fillStyle = '#fff'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ПОЛИЦИЯ', 0, 2.5); ctx.textAlign = 'left'; const ph = Math.floor(this.t * 5) % 2; ctx.fillStyle = ph ? '#ff4040' : '#4f83ff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.28); ctx.fill(); }
      if (type === 'cabrio') { ctx.fillStyle = '#3b2a1e'; rr(ctx, cabinX + 3, -W / 2 + 5, cabinL - 6, W - 10, 4); ctx.fill(); ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(cabinX + 10, -3, 3.6, 0, 6.29); ctx.fill(); ctx.fillStyle = '#7c2d12'; rr(ctx, cabinX + 4, -W / 2 + 6, 7, 6, 2); ctx.fill(); rr(ctx, cabinX + 4, W / 2 - 12, 7, 6, 2); ctx.fill(); }
      if (type === 'jeep') { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cabinX, -W / 2 + 2, cabinL, 3); ctx.fillRect(cabinX, W / 2 - 5, cabinL, 3); ctx.fillStyle = '#14171c'; ctx.beginPath(); ctx.arc(-L / 2 + 2, 0, 6, 0, 6.29); ctx.fill(); ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.arc(-L / 2 + 2, 0, 2.6, 0, 6.29); ctx.fill(); }
      if (type === 'retro') { ctx.fillStyle = '#f8fafc'; rr(ctx, cabinX + 5, -W / 2 + 5, cabinL - 10, W - 10, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-L / 2 + 4, -1.4, L - 8, 2.8); }
      if (type === 'limousine') { ctx.fillStyle = '#111827'; rr(ctx, cabinX - 6, -W / 2 + 4, cabinL + 14, W - 8, 5); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.fillRect(-L / 2 + 4, -1.2, L - 8, 2.4); ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('VIP', 0, 2.5); ctx.textAlign = 'left'; }
      if (type === 'ev') { ctx.fillStyle = '#0ea5e9'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⚡', 0, 4.5); ctx.textAlign = 'left'; ctx.strokeStyle = 'rgba(14,165,233,0.8)'; ctx.lineWidth = 2; rr(ctx, -L / 2 + 3, -W / 2 + 3, L - 6, W - 6, 8); ctx.stroke(); }
      // шевове на вратите и дръжки
      ctx.strokeStyle = 'rgba(15,20,26,0.35)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(cabinX + 5, -W / 2 + 1); ctx.lineTo(cabinX + 5, -W / 2 + 6); ctx.moveTo(cabinX + 5, W / 2 - 1); ctx.lineTo(cabinX + 5, W / 2 - 6);
      ctx.moveTo(cabinX + cabinL - 4, -W / 2 + 1); ctx.lineTo(cabinX + cabinL - 4, -W / 2 + 6); ctx.moveTo(cabinX + cabinL - 4, W / 2 - 1); ctx.lineTo(cabinX + cabinL - 4, W / 2 - 6); ctx.stroke();
      ctx.fillStyle = 'rgba(15,20,26,0.5)';
      ctx.fillRect(cabinX + 8, -W / 2 + 2, 5, 1.8); ctx.fillRect(cabinX + 8, W / 2 - 3.8, 5, 1.8);
      // огледала
      ctx.fillStyle = body; ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      rr(ctx, cabinX + cabinL - 3, -W / 2 - 4, 7, 4, 2); ctx.fill(); ctx.stroke();
      rr(ctx, cabinX + cabinL - 3, W / 2, 7, 4, 2); ctx.fill(); ctx.stroke();
    }
    // фарове / стопове (стоповете светят при спирачка)
    ctx.fillStyle = gas ? '#fff7ae' : '#ffe066';
    rr(ctx, L / 2 - 4, -W / 2 + 3, 4, 6, 2); ctx.fill(); rr(ctx, L / 2 - 4, W / 2 - 9, 4, 6, 2); ctx.fill();
    ctx.fillStyle = braking ? '#ff2222' : '#c2413a';
    if (braking) { ctx.shadowColor = '#ff2222'; ctx.shadowBlur = 9; }
    rr(ctx, -L / 2, -W / 2 + 3, 4, 6, 2); ctx.fill(); rr(ctx, -L / 2, W / 2 - 9, 4, 6, 2); ctx.fill();
    ctx.shadowBlur = 0;
    // решетка и номера
    ctx.fillStyle = 'rgba(15,20,30,0.45)'; ctx.fillRect(L / 2 - 2.5, -5, 2.5, 10);
    ctx.fillStyle = '#fff'; ctx.fillRect(L / 2 - 1.5, -4, 1.6, 8); ctx.fillRect(-L / 2, -4, 1.6, 8);
    // фарове нощем (конуси напред) + мигачи при завой
    const night = this.nightAmount();
    if (night > 0.22 && state) { // само движещи се/карано превозно средство, не паркираните
      ctx.fillStyle = 'rgba(255,240,170,' + (night * 0.20) + ')';
      for (const hy of [-W / 2 + 6, W / 2 - 6]) {
        ctx.beginPath(); ctx.moveTo(L / 2, hy - 3); ctx.lineTo(L / 2 + 74, hy - 17); ctx.lineTo(L / 2 + 74, hy + 17); ctx.lineTo(L / 2, hy + 3); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,80,80,' + (night * 0.35) + ')';
      ctx.beginPath(); ctx.arc(-L / 2 - 3, -W / 2 + 6, 6, 0, 6.29); ctx.arc(-L / 2 - 3, W / 2 - 6, 6, 0, 6.29); ctx.fill();
    }
    if (state && state.blink && Math.floor(this.t * 2.4) % 2 === 0) {
      const by = state.blink < 0 ? -W / 2 + 3 : W / 2 - 3;
      ctx.fillStyle = '#f59e0b'; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(L / 2 - 2, by, 3.4, 0, 6.29); ctx.arc(-L / 2 + 2, by, 3.4, 0, 6.29); ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (driven) {
      const hx = isVan ? L / 2 - 11 : 2;
      ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(hx, -3, 4, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.arc(hx, -3, 4.1, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx + 6, -3, 4.4, 0, 6.28); ctx.stroke(); // волан
    }
    ctx.restore();
    if (type === 'van') {
      const n = Economy.vanCargoCount();
      if (n) { ctx.fillStyle = '#f2d16b'; ctx.beginPath(); ctx.arc(x + 28, y - 17, 10, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#92600a'; ctx.stroke(); ctx.fillStyle = '#333'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(n), x + 28, y - 13.5); ctx.textAlign = 'left'; }
    }
  },
  // v5.1 жив свят: златни зъбни колела, фонтан, светофар, празнични гирлянди, светещи табели
  v51World(ctx, x0, x1, y0, y1, night) {
    const m = Game.map;
    if (typeof COLLECTIBLES !== 'undefined' && Save.data.v51) {
      for (const c of COLLECTIBLES) {
        if (c.map !== Game.mapId || Save.data.v51.collectibles[c.id]) continue;
        if (c.x < x0 - 1 || c.x > x1 + 1 || c.y < y0 - 1 || c.y > y1 + 1) continue;
        const gx = c.x * TILE + 16, gy = c.y * TILE + 14 + Math.sin(this.t * 2.6 + c.x) * 3;
        ctx.fillStyle = 'rgba(250,204,21,' + (0.22 + Math.sin(this.t * 4) * 0.1) + ')';
        ctx.beginPath(); ctx.arc(gx, gy, 17, 0, 6.29); ctx.fill();
        ctx.save(); ctx.translate(gx, gy); ctx.rotate(this.t * 1.4);
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92600a'; ctx.lineWidth = 1.4;
        for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-2.6, -12, 5.2, 6); }
        ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, 6.29); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 6.29); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    if (m.id !== 'town') return;
    // фонтан в парка (езерцето 30–32 × 64–66)
    const fx = 31.5 * TILE, fy = 65.5 * TILE;
    if (fx > (x0 - 3) * TILE && fx < (x1 + 3) * TILE && fy > (y0 - 3) * TILE && fy < (y1 + 3) * TILE) {
      ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(fx, fy, 5.5, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(186,230,253,0.85)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.283 + Math.sin(this.t * 2) * 0.08, len = 24 + Math.sin(this.t * 5 + i * 1.7) * 5;
        ctx.beginPath(); ctx.moveTo(fx, fy - 4);
        ctx.quadraticCurveTo(fx + Math.cos(a) * len * 0.55, fy - 16, fx + Math.cos(a) * len, fy + 4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 8; i++) { const a = this.t * 2.4 + i * 0.79; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 15, fy + Math.sin(a) * 7 + Math.sin(this.t * 6 + i) * 2, 1.5, 0, 6.29); ctx.fill(); }
    }
    // светофар на кръстовището (булевардите се пресичат при 58–61 × 40–43)
    const poles = [[57.6, 39.6, 'x'], [62.4, 44.4, 'x'], [57.6, 44.4, 'y'], [62.4, 39.6, 'y']];
    for (const [px, py, axis] of poles) {
      if (px < x0 - 1 || px > x1 + 1 || py < y0 - 1 || py > y1 + 1) continue;
      const X = px * TILE, Y = py * TILE, light = Traffic.lightFor(axis);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X, Y + 14, 7, 3, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#334155'; ctx.fillRect(X - 1.6, Y - 12, 3.2, 26);
      ctx.fillStyle = '#111827'; rr(ctx, X - 6, Y - 30, 12, 20, 3); ctx.fill();
      const cols = [['red', '#ef4444', -24], ['yellow', '#facc15', -18], ['green', '#22c55e', -12]];
      for (const [name, col, dy] of cols) {
        ctx.fillStyle = light === name ? col : 'rgba(255,255,255,0.14)';
        if (light === name) { ctx.shadowColor = col; ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.arc(X, Y + dy, 2.7, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0;
      }
    }
    // гирлянди при пазар/празник + светещи табели нощем
    const ev = typeof V51 !== 'undefined' ? V51.eventId() : null;
    if (ev === 'festival' || ev === 'market') {
      const cols = ['#ff6b6b', '#ffcf5c', '#5cf2a8', '#7dd3fc', '#c084fc'];
      for (const [bx, by, len] of [[70, 37.4, 12], [24, 59.4, 14], [146, 63.4, 14]]) {
        if (bx + len < x0 || bx > x1 || by < y0 - 1 || by > y1 + 1) continue;
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx * TILE, by * TILE);
        ctx.quadraticCurveTo((bx + len / 2) * TILE, (by + 1.1) * TILE, (bx + len) * TILE, by * TILE); ctx.stroke();
        for (let i = 0; i <= len * 2; i++) {
          const t = i / (len * 2), gx = (bx + len * t) * TILE;
          const gy = (by + Math.sin(t * Math.PI) * 0.95) * TILE + Math.sin(this.t * 3 + i) * 1.6;
          ctx.fillStyle = cols[i % cols.length];
          ctx.beginPath(); ctx.moveTo(gx - 5, gy); ctx.lineTo(gx + 5, gy); ctx.lineTo(gx, gy + 10); ctx.closePath(); ctx.fill();
        }
      }
    }
    if (night > 0.3) {
      const pulse = 0.5 + Math.sin(this.t * 3.2) * 0.22;
      for (const [sx, sy, col] of [[75, 34.6, 'rgba(45,212,191,'], [87, 34.6, 'rgba(248,113,113,'], [153, 61.6, 'rgba(56,189,248,'], [132, 16.6, 'rgba(251,146,60,']]) {
        if (sx < x0 - 3 || sx > x1 + 3 || sy < y0 - 2 || sy > y1 + 2) continue;
        ctx.fillStyle = col + (night * pulse * 0.35) + ')';
        rr(ctx, sx * TILE - 52, sy * TILE - 12, 104, 22, 8); ctx.fill();
      }
    }
  },
  meetingMarkers(ctx) {
    if (Game.mapId !== 'town') return;
    if (typeof Sched !== 'undefined') for (const o of Sched.S().orders) {
      if (o.status !== 'accepted') continue;
      const px = o.spot.x * TILE + 16, py = o.spot.y * TILE + 16;
      const pulse = 10 + Math.sin(this.t * 4) * 3;
      ctx.strokeStyle = 'rgba(45,212,191,0.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py + 6, pulse, 0, 6.28); ctx.stroke();
      ctx.fillStyle = '#2dd4bf'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🧸', px, py - 16 - Math.sin(this.t * 3) * 2); ctx.textAlign = 'left';
    }
    for (const m of Save.data.msgs.msgr) {
      if (m.status !== 'accepted') continue;
      const px = m.place[0] * TILE + 16, py = m.place[1] * TILE + 16;
      const pulse = 10 + Math.sin(this.t * 4) * 3;
      ctx.strokeStyle = 'rgba(255,207,92,0.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py + 6, pulse, 0, 6.28); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,207,92,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py + 6, pulse + 7, 0, 6.28); ctx.stroke();
      ctx.fillStyle = '#ffcf5c'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('📍', px, py - 16 - Math.sin(this.t * 3) * 2); ctx.textAlign = 'left';
      if (dist(Game.player.x, Game.player.y, px, py) > 7 * TILE) {
        // отдалечен маркер: стрелка отстрани на екрана
        const ang = Math.atan2(py - Game.player.y, px - Game.player.x);
        const cx = Game.player.x + Math.cos(ang) * 3.4 * TILE, cy = Game.player.y + Math.sin(ang) * 3.4 * TILE;
        ctx.fillStyle = 'rgba(255,207,92,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#1a1200'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('→', cx, cy + 3); ctx.textAlign = 'left';
      }
    }
  },
  labels(ctx, ents) {
    ctx.font = '600 11px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = 'center';
    const px = Game.player.x, py = Game.player.y, maxD2 = 25 * TILE * TILE;
    const near = [];
    for (const e of ents) {
      if (e === Game.player || e._veh || e._tree || !e.name) continue;
      const dx = e.x - px, dy = e.y - py, d2 = dx * dx + dy * dy;
      if (d2 <= maxD2) near.push([d2, e]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const drawn = [];
    for (const [, e] of near) {
      const y = e.y + 28;
      // v5.6: етикетите не се застъпват — по-далечният се скрива при сблъсък
      if (drawn.some(d => Math.abs(d[0] - e.x) < 56 && Math.abs(d[1] - y) < 15)) continue;
      drawn.push([e.x, y]);
      const w = ctx.measureText(e.name).width + 10;
      ctx.fillStyle = 'rgba(14,16,20,0.52)'; rr(ctx, e.x - w / 2, y - 10, w, 15, 7); ctx.fill();
      ctx.fillStyle = e.kind === 'teacher' ? '#f0c8c8' : e instanceof Animal ? '#efe3bc' : '#f2efe8';
      ctx.fillText(e.name, e.x, y + 1.5);
    }
    ctx.textAlign = 'left';
  },
  particles(ctx, dt) {
    const P = Game.particles;
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; q.life -= dt; if (q.life <= 0) { P[i] = P[P.length - 1]; P.pop(); if (Game.particlesPool.length < 360) Game.particlesPool.push(q); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 300) * dt; ctx.globalAlpha = clamp(q.life * 2, 0, 1); ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.s || 2.5, 0, 6.28); ctx.fill(); }
    ctx.globalAlpha = 1;
  },
  channelBar(ctx) {
    const p = Game.player; if (!p.channel) return; const t = p.channel.t / p.channel.dur;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(ctx, p.x - 22, p.y - 30, 44, 8, 4); ctx.fill(); ctx.fillStyle = '#ffcf5c'; rr(ctx, p.x - 20, p.y - 28, 40 * t, 4, 2); ctx.fill();
  },
  targetRing(ctx) {
    const t = Game.target; if (!t) return;
    let x, y; if (t.type === 'npc') { x = t.npc.x; y = t.npc.y; } else if (t.type === 'animal') { x = t.a.x; y = t.a.y; } else if (t.type === 'toy') { x = t.toy.x; y = t.toy.y; } else if (t.type === 'vehicle') { x = t.x; y = t.y; } else if (t.type === 'tree') { x = t.tx * TILE + 16; y = t.ty * TILE + 16; } else { x = t.tx * TILE + 16; y = t.ty * TILE + 16; }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -this.t * 20; ctx.beginPath(); ctx.arc(x, y + 6, t.type === 'vehicle' ? 26 : 16, 0, 6.28); ctx.stroke(); ctx.setLineDash([]);
  },
  minimap(ctx) {
    if (!this._miniCv) { this._miniCv = document.getElementById('mini'); this._miniCtx = this._miniCv && this._miniCv.getContext('2d'); }
    const cv = this._miniCv; if (!cv || cv.classList.contains('hidden')) return;
    const m = Game.map, c = this._miniCtx, sx = cv.width / m.w, sy = cv.height / m.h;
    if (!m._mini) {
      const off = document.createElement('canvas'); off.width = m.w; off.height = m.h; const o = off.getContext('2d');
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const ch = m.grid[y][x]; o.fillStyle = ch === 'G' || ch === 'C' ? '#59884a' : ch === 'R' ? '#41444a' : ch === 'S' ? '#b3ac9c' : ch === 'H' ? '#7a5a4a' : ch === 'W' ? '#3a7496' : ch === 'F' ? '#8a5f36' : ch === 'T' ? '#33582e' : ch === 'g' ? '#9a7a52' : ch === 'o' ? '#7a5230' : ch === 'u' ? '#c8a24d' : ch === 'P' ? '#a96a58' : ch === 'A' ? '#dcc294' : ch === 'Y' ? '#8fa653' : ch === '.' || ch === 'r' ? '#a87c52' : '#6e747c'; o.fillRect(x, y, 1, 1); }
      m._mini = off;
    }
    c.imageSmoothingEnabled = false; c.drawImage(m._mini, 0, 0, cv.width, cv.height);
    if (m.id === 'town') {
      for (const p of POIS) { c.fillStyle = '#facc15'; c.fillRect(p.x * sx - 1, p.y * sy - 1, 3, 3); }
      c.font = '800 8px system-ui'; c.textAlign = 'center';
      for (const p of POIS) { if (!/Кошара|Автосалон|Гора|Цех|Митница|Оръжия|Бензиностанция/.test(p.l)) continue; const lx = clamp(p.x * sx, 26, cv.width - 26), ly = clamp(p.y * sy - 4, 9, cv.height - 3); c.fillStyle = 'rgba(15,23,42,0.85)'; const w = c.measureText(p.l).width + 6; c.fillRect(lx - w / 2, ly - 8, w, 10); c.fillStyle = '#fff'; c.fillText(p.l, lx, ly); }
      c.textAlign = 'left';
      if (typeof Sched !== 'undefined') for (const o of Sched.S().orders) {
        if (o.status !== 'accepted') continue;
        const r2 = 2.4 + Math.sin(this.t * 5) * 0.8;
        c.fillStyle = '#2dd4bf'; c.beginPath(); c.arc(o.spot.x * sx, o.spot.y * sy, r2, 0, 6.28); c.fill();
        c.strokeStyle = 'rgba(45,212,191,0.7)'; c.beginPath(); c.arc(o.spot.x * sx, o.spot.y * sy, r2 + 1.8, 0, 6.28); c.stroke();
      }
      // приети срещи — златни пулсиращи точки
      for (const mm of Save.data.msgs.msgr) {
        if (mm.status !== 'accepted' || mm.map !== 'town') continue;
        const r2 = 2 + Math.sin(this.t * 5) * 0.8;
        c.fillStyle = '#ffcf5c'; c.beginPath(); c.arc(mm.place[0] * sx, mm.place[1] * sy, r2, 0, 6.28); c.fill();
        c.strokeStyle = 'rgba(255,207,92,0.6)'; c.beginPath(); c.arc(mm.place[0] * sx, mm.place[1] * sy, r2 + 1.6, 0, 6.28); c.stroke();
      }
    }
    for (const n of Game.npcs) {
      const col = n.kind === 'teacher' ? (n.state === 'chase' ? '#ff2020' : '#a855f7') : n.kind === 'police' ? (n.state === 'chase' ? '#ff4040' : '#3b82f6') : n.kind === 'dealer' ? '#a855f7' : n.kind === 'buyer' ? '#f97316' : n.kind === 'pet' ? '#f8fafc' : '#ffd6a0';
      c.fillStyle = col; c.fillRect(n.x / TILE * sx - 1, n.y / TILE * sy - 1, 2.5, 2.5);
    }
    for (const t of Game.traffic) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(t.x / TILE * sx - 1, t.y / TILE * sy - 1, 2, 2); }
    for (const v of Game.vehiclesHere()) { c.fillStyle = v.v === 'car' ? '#ff4d4d' : v.v === 'van' ? '#1d4ed8' : v.v === 'scooter' ? '#f43f5e' : v.v === 'motor' ? '#111827' : '#b45309'; c.fillRect(v.x / TILE * sx - 1.5, v.y / TILE * sy - 1.5, 3.5, 3.5); }
    if (typeof COLLECTIBLES !== 'undefined' && Save.data.v51) for (const col of COLLECTIBLES) {
      if (col.map !== m.id || Save.data.v51.collectibles[col.id]) continue;
      if (dist(Game.player.x, Game.player.y, col.x * TILE, col.y * TILE) > 12 * TILE) continue; // подсказка само наблизо
      c.fillStyle = '#facc15'; c.beginPath(); c.arc(col.x * sx, col.y * sy, 2.4 + Math.sin(this.t * 5) * 0.7, 0, 6.28); c.fill();
    }
    // v5.2: tutorial цел — пулсиращ пръстен на миникартата
    if (typeof V52 !== 'undefined') { const tg = V52.target(); if (tg && tg.map === m.id) { const r3 = 4 + Math.sin(this.t * 5) * 1.4; c.strokeStyle = '#facc15'; c.lineWidth = 2; c.beginPath(); c.arc(tg.x * sx, tg.y * sy, r3, 0, 6.28); c.stroke(); c.fillStyle = '#facc15'; c.beginPath(); c.arc(tg.x * sx, tg.y * sy, 1.8, 0, 6.28); c.fill(); } }
    c.fillStyle = '#ff4d4d'; c.beginPath(); c.arc(Game.player.x / TILE * sx, Game.player.y / TILE * sy, 3, 0, 6.28); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(Game.player.x / TILE * sx, Game.player.y / TILE * sy);
    c.lineTo(Game.player.x / TILE * sx + Math.cos(Game.player.dir) * 6, Game.player.y / TILE * sy + Math.sin(Game.player.dir) * 6); c.stroke();
  }
};
function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
