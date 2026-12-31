'use strict';
/* =====================================================================
   23_3d.js — v6.0 „3D ПЪРВО ЛИЦЕ“
   WebGL рендерър (Three.js, вграден локално). Чете СЪЩОТО състояние на
   играта (плочки, Game.player, Game.npcs, Game.traffic, Game.animals,
   Game.particles …) и го рисува в 3D от първо лице. Логиката на играта
   не се променя — само презентацията. 2D изгледът остава като опция
   (Настройки → Изглед) и като резервен вариант без WebGL.
   ===================================================================== */
class R3Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; this.calcN = false; }
  // хоризонтален квадрат (нормала нагоре), ъгли (x0,z0)-(x1,z1)
  quad(x0, z0, x1, z1, y, col, u0, v0, u1, v1) {
    const p = this.p, n = this.n, u = this.u, c = this.c, v = this.v;
    p.push(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0);
    for (let k = 0; k < 4; k++) { n.push(0, 1, 0); c.push(col[0], col[1], col[2]); }
    u.push(u0 || 0, v0 || 0, u0 || 0, v1 === undefined ? 1 : v1, u1 === undefined ? 1 : u1, v1 === undefined ? 1 : v1, u1 === undefined ? 1 : u1, v0 || 0);
    this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4;
  }
  // вертикален квадрат от 4 точки; UV според реалните размери (текстурата се повтаря на всеки 2 м)
  quadV(a, b, c2, d, col) {
    const p = this.p, u = this.u, c = this.c, v = this.v;
    p.push(a[0], a[1], a[2], b[0], b[1], b[2], c2[0], c2[1], c2[2], d[0], d[1], d[2]);
    const du = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2, dv = Math.hypot(c2[0] - b[0], c2[1] - b[1], c2[2] - b[2]) / 2;
    u.push(0, 0, du, 0, du, dv, 0, dv);
    for (let k = 0; k < 4; k++) c.push(col[0], col[1], col[2]);
    this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4; this.calcN = true;
  }
  // осово подравнена кутия в слятата геометрия (детайли на сгради без отделен draw call)
  box(cx, cy, cz, sx, sy, sz, col) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    this.quadV([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    this.quadV([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    this.quadV([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    this.quadV([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
    this.quadV([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    this.quadV([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
  }
  tri(a, b, c2, col) {
    const p = this.p, u = this.u, c = this.c, v = this.v;
    p.push(a[0], a[1], a[2], b[0], b[1], b[2], c2[0], c2[1], c2[2]);
    u.push(0, 0, 1, 0, 0.5, 1);
    for (let k = 0; k < 3; k++) c.push(col[0], col[1], col[2]);
    this.i.push(v, v + 1, v + 2); this.v += 3; this.calcN = true;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.calcN) g.computeVertexNormals(); else g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setIndex(this.i);
    return g;
  }
}

const R3D = {
  S: 2.4, EYE: 1.62,
  active: false, ready: false, failed: false, canvas: null, renderer: null, scene: null, cam: null,
  pitch: 0, locked: false, t: 0, frameNo: 0, _map: null, _static: null, _dyn: null, _fx: null,
  _mats: {}, _tex: {}, _spr: {}, _labels: {}, _pc: {}, GEO: {}, _frameMs: 16, _adaptT: 0, _miniT: 0, _lastDrive: null,
  _sun: null, _hemi: null, _amb: null, _sky: null, _sunSpr: null, _stars: null, _clouds: [], _rain: null, _lampLights: [], _lampMat: null,
  _winMat: null, _tlights: [], _targetRing: null, _cone: null, _markers: {}, _headlight: null, _interiorLight: null, _driven: null, _parked: {}, _gears: {},
  _lookPtr: null, _lookLast: null, _dpr: 1, _dprCap: 1, _shadowsOn: true, _lampList: null, _waterTex: null, _points: null, _pPos: null, _pCol: null, _rainPos: null, _rainD: [],

  // ---------- старт ----------
  init() {
    if (this.ready) return true;
    if (this.failed) return false;
    if (typeof THREE === 'undefined') { this.failed = true; return false; }
    try {
      const cv = document.createElement('canvas'); cv.id = 'game3d'; cv.className = 'hidden';
      const game = document.getElementById('game');
      if (game && game.parentNode) game.parentNode.insertBefore(cv, game); else document.getElementById('app').appendChild(cv);
      const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
      if (!r.getContext()) throw new Error('no webgl');
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      // по-богат цвят и мек контраст (r128 API); светлините по-долу са вдигнати съответно
      if (THREE.sRGBEncoding !== undefined) r.outputEncoding = THREE.sRGBEncoding;
      if (THREE.ACESFilmicToneMapping !== undefined) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.18; }
      this.canvas = cv; this.renderer = r;
      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.Fog(0xcfe5f3, 40, 220);
      this.cam = new THREE.PerspectiveCamera(75, 1, 0.15, 700); this.cam.rotation.order = 'YXZ';
      this.GEO.box = new THREE.BoxGeometry(1, 1, 1); this.GEO.sph = new THREE.SphereGeometry(0.5, 16, 12); this.GEO.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
      this.GEO.plane = new THREE.PlaneGeometry(1, 1); this.GEO.ring = new THREE.RingGeometry(0.78, 1, 28); this.GEO.torus = new THREE.TorusGeometry(0.32, 0.12, 8, 14);
      // споделени „меки“ примитиви: крайници/торс с конусност, конус, фасетирани корони/камъни, дъга за калници
      this.GEO.limb = new THREE.CylinderGeometry(0.34, 0.5, 1, 10); this.GEO.torso = new THREE.CylinderGeometry(0.40, 0.54, 1, 14);
      this.GEO.cone = new THREE.ConeGeometry(0.5, 1, 12); this.GEO.ico = new THREE.IcosahedronGeometry(0.5, 1); this.GEO.dodeca = new THREE.DodecahedronGeometry(0.5, 0);
      this.GEO.arch = new THREE.TorusGeometry(0.5, 0.10, 8, 16, Math.PI);
      this.GEO.rbox = this._roundedBoxGeo();
      // светлини
      this._hemi = new THREE.HemisphereLight(0xbfe0ff, 0x6a7a4a, 0.6); this.scene.add(this._hemi);
      this._amb = new THREE.AmbientLight(0xffffff, 0.18); this.scene.add(this._amb);
      const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 1; sun.shadow.camera.far = 260;
      sun.shadow.camera.left = -45; sun.shadow.camera.right = 45; sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45; sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.radius = 2;
      this.scene.add(sun); this.scene.add(sun.target); this._sun = sun;
      for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffd9a0, 0, 20, 1.0); this.scene.add(l); this._lampLights.push(l); }
      this._lampMat = new THREE.MeshLambertMaterial({ color: '#e8d9a0', emissive: '#ffd98a', emissiveIntensity: 0 });
      // стъкло на сградите: гланц + отражение на слънцето, нощем свети топло (виж updateSky)
      this._winMat = new THREE.MeshPhongMaterial({ color: '#8fb6c9', vertexColors: true, shininess: 90, specular: '#d9eef7', emissive: '#16242e', emissiveIntensity: 0.55 });
      // небе
      this._sky = new THREE.Mesh(new THREE.SphereGeometry(600, 16, 12), new THREE.ShaderMaterial({
        uniforms: { top: { value: new THREE.Color('#5fa3e6') }, bottom: { value: new THREE.Color('#cfe5f3') } },
        vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vW; void main(){ float h = normalize(vW - cameraPosition).y; gl_FragColor = vec4(mix(bottom, top, pow(max(h, 0.0), 0.55)), 1.0); }',
        side: THREE.BackSide, depthWrite: false, fog: false,
      }));
      this._sky.frustumCulled = false; this._sky.renderOrder = -10; this.scene.add(this._sky);
      this._sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex('glow'), color: 0xfff1c0, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      this._sunSpr.scale.set(70, 70, 1); this._sunSpr.renderOrder = -9; this.scene.add(this._sunSpr);
      const sp = []; for (let i = 0; i < 500; i++) { const a = hash2(i, 1) * 6.283, e = hash2(i, 2) * 0.9 + 0.08, rr = 580; sp.push(Math.cos(a) * Math.cos(e) * rr, Math.sin(e) * rr, Math.sin(a) * Math.cos(e) * rr); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      this._stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
      this._stars.frustumCulled = false; this._stars.renderOrder = -9; this.scene.add(this._stars);
      for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex('cloud'), transparent: true, opacity: 0.85, depthWrite: false, fog: false })); const sc = 60 + hash2(i, 3) * 70; s.scale.set(sc, sc * 0.45, 1); s.position.set((hash2(i, 4) - 0.5) * 520, 70 + hash2(i, 5) * 40, (hash2(i, 6) - 0.5) * 520); s.renderOrder = -8; this.scene.add(s); this._clouds.push(s); }
      const rp = new Float32Array(500 * 6); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
      this._rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaec8ee, transparent: true, opacity: 0.55, fog: false })); this._rain.frustumCulled = false; this._rain.visible = false; this.scene.add(this._rain);
      this._rainPos = rp; for (let i = 0; i < 500; i++) this._rainD.push([rand(-18, 18), rand(0, 14), rand(-18, 18)]);
      this._dyn = new THREE.Group(); this.scene.add(this._dyn);
      this._fx = new THREE.Group(); this.scene.add(this._fx);
      const tr = new THREE.Mesh(this.GEO.ring, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); tr.rotation.x = -Math.PI / 2; tr.visible = false; this._fx.add(tr); this._targetRing = tr;
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 40 * 3), 3)); cg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(10 * 40 * 3), 3));
      this._cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); this._cone.frustumCulled = false; this._fx.add(this._cone);
      const pg = new THREE.BufferGeometry(); this._pPos = new Float32Array(400 * 3); this._pCol = new Float32Array(400 * 3);
      pg.setAttribute('position', new THREE.BufferAttribute(this._pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this._pCol, 3));
      this._points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.28, map: this.tex('particle'), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true })); this._points.frustumCulled = false; this._fx.add(this._points);
      const hl = new THREE.PointLight(0xfff2cc, 0, 26, 1.0); this.scene.add(hl); this._headlight = hl;
      this.bindInput();
      window.addEventListener('resize', () => this.resize());
      // промяна по плочки (сякощо дърво, компютър вкъщи) → презастрояване на 3D света
      if (typeof Render !== 'undefined' && Render.invalidate && !Render._r3dPatched) { const orig = Render.invalidate; Render.invalidate = function (m) { orig.call(Render, m); if (m) m._r3dDirty = true; }; Render._r3dPatched = true; }
      this.ready = true;
      return true;
    } catch (e) { this.failed = true; return false; }
  },
  setEnabled(on) {
    on = !!on;
    if (on) {
      if (!this.init()) { if (typeof UI !== 'undefined') UI.toast('3D изгледът не е наличен на това устройство (без WebGL) — остава 2D изгледът.', 3500); return; }
      this.active = true; this.canvas.classList.remove('hidden');
      const g = document.getElementById('game'); if (g) g.classList.add('hidden');
      document.body.classList.add('fp'); this._map = null;
      this.resize(); this.applyQuality();
    } else {
      this.active = false; if (this.canvas) this.canvas.classList.add('hidden');
      const g = document.getElementById('game'); if (g) g.classList.remove('hidden');
      document.body.classList.remove('fp');
      if (this.locked && document.exitPointerLock) document.exitPointerLock();
      this.locked = false;
    }
    const x = document.getElementById('xhair'), h = document.getElementById('lookHint'), f = document.getElementById('fade3d');
    if (x) x.classList.toggle('hidden', !this.active); if (h) h.classList.add('hidden'); if (f) f.style.opacity = 0;
    if (typeof UI !== 'undefined' && UI.hud) UI.hud();
  },
  applyQuality() {
    if (!this.ready) return;
    const q = (typeof Save !== 'undefined' && Save.data && Save.data.settings) ? Save.data.settings.quality : 'auto';
    this._dprCap = q === 'low' ? 1 : q === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.5 : 2);
    this._dpr = this._dprCap;
    this._shadowsOn = q !== 'low';
    this._sun.castShadow = this._shadowsOn;
    const ms = q === 'high' ? 2048 : 1024; if (this._sun.shadow.mapSize.x !== ms) { this._sun.shadow.mapSize.set(ms, ms); if (this._sun.shadow.map) { this._sun.shadow.map.dispose(); this._sun.shadow.map = null; } }
    this._dprBad = 0; this._shadowBad = false; this._frameMs = 16; this._adaptSkip = performance.now() + 3000; // загряване преди първото измерване
    this.resize();
  },
  resize() {
    if (!this.ready) return;
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    this.renderer.setPixelRatio(this._dpr); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  },
  // ---------- вход: мишка за поглед (pointer lock) + плъзгане на телефон ----------
  bindInput() {
    const cv = this.canvas;
    cv.addEventListener('click', () => { if (this.active && !IS_TOUCH && Game.state === 'play' && !UI.isOpen() && !this.locked && cv.requestPointerLock) { try { cv.requestPointerLock(); } catch (e) { } } });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === cv; });
    document.addEventListener('mousemove', e => {
      if (!this.locked || !this.active || Game.state !== 'play' || !Game.player) return;
      const s = 0.0022 * ((Save.data.settings && Save.data.settings.lookSens) || 1);
      Game.player.dir += e.movementX * s; this.pitch = clamp(this.pitch - e.movementY * s, -1.25, 1.25);
    });
    const lz = document.getElementById('lookZone');
    if (lz) {
      lz.addEventListener('pointerdown', e => { e.preventDefault(); this._lookPtr = e.pointerId; this._lookLast = { x: e.clientX, y: e.clientY }; try { lz.setPointerCapture(e.pointerId); } catch (_) { } });
      lz.addEventListener('pointermove', e => {
        if (e.pointerId !== this._lookPtr || !this._lookLast || !this.active || Game.state !== 'play' || !Game.player) return;
        const dx = e.clientX - this._lookLast.x, dy = e.clientY - this._lookLast.y; this._lookLast = { x: e.clientX, y: e.clientY };
        Game.player.dir += dx * 0.0075; this.pitch = clamp(this.pitch - dy * 0.0075, -1.25, 1.25);
      });
      const end = e => { if (e.pointerId === this._lookPtr) { this._lookPtr = null; this._lookLast = null; } };
      lz.addEventListener('pointerup', end); lz.addEventListener('pointercancel', end);
    }
  },
  // чисти математически помощници (тествани в smoke теста)
  camYaw(dir) { return Math.atan2(-Math.cos(dir), -Math.sin(dir)); },
  meshYaw(dir) { return -dir; },
  moveVec(dir, fwd, strafe) { const c = Math.cos(dir), s = Math.sin(dir); return { x: fwd * c - strafe * s, y: fwd * s + strafe * c }; },

  // ---------- текстури (рисувани с Canvas, без външни файлове) ----------
  tex(name) {
    if (this._tex[name]) return this._tex[name];
    const mk = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (x, n, cols, smin, smax, seed, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(hash2(i * 3, seed + 9) * cols.length) % cols.length]; const s = smin + hash2(i, seed + 13) * (smax - smin); x.fillRect(hash2(i * 7 + 1, seed) * w, hash2(i * 13 + 2, seed + 5) * h, s, s); } };
    const blob = (x, n, col, seed, rmin, rmax, w, h) => { x.fillStyle = col; for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse(hash2(i * 5, seed) * w, hash2(i * 9, seed + 1) * h, rmin + hash2(i, seed + 2) * (rmax - rmin), rmin + hash2(i, seed + 3) * (rmax - rmin), hash2(i, seed + 4) * 3, 0, 6.28); x.fill(); } };
    let T = null;
    switch (name) {
      case 'grass': T = mk(256, 256, x => { x.fillStyle = '#5a8a4b'; x.fillRect(0, 0, 256, 256); blob(x, 14, 'rgba(70,120,60,.22)', 1, 20, 60, 256, 256); blob(x, 10, 'rgba(130,170,95,.18)', 2, 15, 45, 256, 256); speck(x, 900, ['#4e7c40', '#679a55', '#74a862', '#476f3a'], 1, 3, 3, 256, 256); blob(x, 5, 'rgba(122,102,64,.18)', 4, 6, 16, 256, 256); x.lineWidth = 1.4; for (let i = 0; i < 340; i++) { x.strokeStyle = ['rgba(60,105,48,.55)', 'rgba(120,165,90,.5)', 'rgba(80,130,62,.5)'][i % 3]; const bx = hash2(i, 91) * 256, by = hash2(i, 92) * 256; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + (hash2(i, 93) - 0.5) * 5, by - 4 - hash2(i, 94) * 5); x.stroke(); } for (let i = 0; i < 14; i++) { x.fillStyle = ['rgba(240,235,200,.8)', 'rgba(230,200,120,.8)'][i % 2]; x.beginPath(); x.arc(hash2(i, 95) * 256, hash2(i, 96) * 256, 1.6, 0, 6.28); x.fill(); } }); break;
      case 'pasture': T = mk(256, 256, x => { x.fillStyle = '#7ea854'; x.fillRect(0, 0, 256, 256); blob(x, 12, 'rgba(90,140,70,.25)', 5, 18, 50, 256, 256); speck(x, 700, ['#6a9446', '#8fb95e', '#9cc46a'], 1, 3, 3, 256, 256); }); break;
      case 'road': T = mk(256, 256, x => { x.fillStyle = '#41444a'; x.fillRect(0, 0, 256, 256); blob(x, 8, 'rgba(0,0,0,.14)', 6, 20, 60, 256, 256); blob(x, 6, 'rgba(255,255,255,.04)', 7, 20, 50, 256, 256); speck(x, 700, ['#4a4e55', '#383b41', '#50545b', '#2f3238'], 1, 2.5, 6, 256, 256); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(30, 60); x.lineTo(70, 95); x.lineTo(120, 80); x.lineTo(160, 130); x.stroke(); x.beginPath(); x.moveTo(200, 200); x.lineTo(230, 240); x.stroke(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(28, 150, 74, 52); x.strokeStyle = 'rgba(0,0,0,.4)'; x.strokeRect(28, 150, 74, 52); x.fillStyle = 'rgba(18,18,20,.20)'; x.fillRect(52, 0, 26, 256); x.fillRect(178, 0, 26, 256); }); break;
      case 'walk': T = mk(128, 128, x => { x.fillStyle = '#b3ac9c'; x.fillRect(0, 0, 128, 128); speck(x, 160, ['#a9a292', '#bcb5a5', '#c2bbab'], 1, 2, 2, 128, 128); x.strokeStyle = 'rgba(70,64,52,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke(); x.strokeStyle = 'rgba(70,64,52,.6)'; x.strokeRect(1, 1, 126, 126); blob(x, 3, 'rgba(90,82,66,.18)', 8, 6, 14, 128, 128); }); break;
      case 'dirt': T = mk(128, 128, x => { x.fillStyle = '#9a7a52'; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(80,58,34,.22)'; x.fillRect(18, 0, 18, 128); x.fillRect(92, 0, 18, 128); x.fillStyle = 'rgba(200,180,140,.18)'; x.fillRect(56, 0, 16, 128); speck(x, 180, ['#7a5a36', '#b89468', '#8a6a44'], 1.5, 3.5, 8, 128, 128); }); break;
      case 'water': T = mk(128, 128, x => { x.fillStyle = '#3a7496'; x.fillRect(0, 0, 128, 128); blob(x, 8, 'rgba(20,50,74,.25)', 9, 14, 36, 128, 128); x.strokeStyle = 'rgba(190,220,235,.35)'; x.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const yy = 10 + i * 18; x.beginPath(); for (let xx = 0; xx <= 128; xx += 8) x.lineTo(xx, yy + Math.sin(xx * 0.12 + i) * 3); x.stroke(); } speck(x, 90, ['rgba(220,240,250,.5)', 'rgba(160,205,230,.45)'], 1, 3, 9, 128, 128); }); break;
      case 'sand': T = mk(128, 128, x => { x.fillStyle = '#dcc294'; x.fillRect(0, 0, 128, 128); speck(x, 300, ['#cdb182', '#e6d0a6', '#c4a476'], 1, 2, 2, 128, 128); }); break;
      case 'soft': T = mk(128, 128, x => { x.fillStyle = '#a96a58'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(0,0,0,.12)'; x.strokeRect(1, 1, 126, 126); x.fillStyle = 'rgba(0,0,0,.07)'; x.beginPath(); x.arc(64, 64, 36, 0, 6.28); x.fill(); }); break;
      case 'hayfield': T = mk(128, 128, x => { x.fillStyle = '#8fa653'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#748a42'; x.lineWidth = 2.5; for (let i = 0; i < 20; i++) { const bx = hash2(i, 11) * 128, by = hash2(i, 12) * 128; x.beginPath(); x.moveTo(bx, by + 12); x.lineTo(bx + 3, by); x.stroke(); } }); break;
      case 'floor': T = mk(256, 256, x => { x.fillStyle = '#a87c52'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(70,45,24,.45)'; x.lineWidth = 2; for (let y = 0; y < 256; y += 64) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); } x.strokeStyle = 'rgba(70,45,24,.2)'; for (let i = 0; i < 40; i++) { const y = hash2(i, 21) * 256; x.beginPath(); x.moveTo(hash2(i, 22) * 128, y); x.lineTo(hash2(i, 22) * 128 + 80 + hash2(i, 23) * 100, y + (hash2(i, 24) - 0.5) * 3); x.stroke(); } speck(x, 120, ['#b08658', '#9c7248'], 1, 2, 4, 256, 256); }); break;
      case 'rug': T = mk(128, 128, x => { x.fillStyle = '#6e4a5e'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(232,220,200,.4)'; x.lineWidth = 3; x.strokeRect(14, 14, 100, 100); x.fillStyle = 'rgba(232,220,200,.12)'; x.beginPath(); x.arc(64, 64, 26, 0, 6.28); x.fill(); }); break;
      case 'plaster': T = mk(128, 128, x => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); speck(x, 500, ['rgba(0,0,0,.06)', 'rgba(0,0,0,.1)', 'rgba(255,255,255,.4)'], 1, 2, 3, 128, 128); blob(x, 6, 'rgba(0,0,0,.04)', 31, 10, 30, 128, 128); }); break;
      case 'rooftile': T = mk(128, 128, x => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); for (let r = 0; r < 4; r++) { const y = r * 32; x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(0, y, 128, 3); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, y + 28, 128, 4); x.fillStyle = 'rgba(0,0,0,.14)'; const off = (r % 2) * 16; for (let vx = off; vx < 128; vx += 32) x.fillRect(vx, y, 2, 32); x.fillStyle = 'rgba(0,0,0,.07)'; x.beginPath(); x.ellipse(64, y + 16, 30, 8, 0, 0, 6.28); x.fill(); } }); break;
      case 'wood': T = mk(128, 128, x => { x.fillStyle = '#8a5a33'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(60,35,15,.35)'; for (let i = 0; i < 12; i++) { const y = i * 11 + hash2(i, 41) * 4; x.beginPath(); x.moveTo(0, y); x.lineTo(128, y + (hash2(i, 42) - 0.5) * 6); x.stroke(); } }); break;
      case 'awning': T = mk(64, 64, x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e6ddca' : '#9c4438'; x.fillRect(i * 8, 0, 8, 64); } }); break;
      case 'awningG': T = mk(64, 64, x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e6ddca' : '#3d6a5e'; x.fillRect(i * 8, 0, 8, 64); } }); break;
      case 'awningO': T = mk(64, 64, x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e6ddca' : '#a05a34'; x.fillRect(i * 8, 0, 8, 64); } }); break;
      case 'hazard': T = mk(64, 64, x => { x.fillStyle = '#f59e0b'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#111827'; for (let i = -2; i < 5; i++) { x.save(); x.translate(i * 20, 0); x.rotate(0.7); x.fillRect(0, -40, 10, 140); x.restore(); } }); break;
      case 'facade': T = mk(256, 256, x => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); speck(x, 700, ['rgba(0,0,0,.05)', 'rgba(0,0,0,.09)', 'rgba(255,255,255,.35)'], 1, 2, 3, 256, 256); blob(x, 8, 'rgba(90,75,55,.06)', 31, 14, 44, 256, 256); x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, 250, 256, 6); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, 256, 3); x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(126, 0, 3, 256); const gr = x.createLinearGradient(0, 205, 0, 256); gr.addColorStop(0, 'rgba(70,60,45,0)'); gr.addColorStop(1, 'rgba(70,60,45,.20)'); x.fillStyle = gr; x.fillRect(0, 205, 256, 51); for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(80,68,50,.10)'; x.fillRect(hash2(i, 77) * 250, hash2(i, 78) * 90, 3, 60 + hash2(i, 79) * 110); } }); break;
      case 'bark': T = mk(128, 128, x => { x.fillStyle = '#6b4a2e'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? 'rgba(40,24,12,.55)' : 'rgba(150,110,70,.5)'; x.lineWidth = 2 + hash2(i, 51) * 3; const bx = hash2(i, 52) * 128; x.beginPath(); x.moveTo(bx, -4); x.lineTo(bx + (hash2(i, 53) - 0.5) * 14, 132); x.stroke(); } speck(x, 160, ['#54381f', '#7d5836', '#8a6a44'], 1, 3, 5, 128, 128); }); break;
      case 'leaf': T = mk(128, 128, x => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { x.fillStyle = ['rgba(0,0,0,.16)', 'rgba(0,0,0,.08)', 'rgba(255,255,255,.20)', 'rgba(255,255,220,.12)'][i % 4]; x.beginPath(); x.ellipse(hash2(i, 61) * 128, hash2(i, 62) * 128, 2.5 + hash2(i, 63) * 4, 1.6 + hash2(i, 64) * 2.6, hash2(i, 65) * 3.1, 0, 6.28); x.fill(); } }); break;
      case 'concrete': T = mk(128, 128, x => { x.fillStyle = '#b8b4aa'; x.fillRect(0, 0, 128, 128); speck(x, 420, ['#a8a49a', '#c4c0b6', '#98948c'], 1, 2, 2, 128, 128); blob(x, 5, 'rgba(80,78,70,.16)', 8, 8, 24, 128, 128); x.strokeStyle = 'rgba(70,68,60,.45)'; x.lineWidth = 2; x.strokeRect(1, 1, 126, 126); }); break;
      case 'cloud': T = mk(128, 128, x => { const g = (cx, cy, r) => { const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }; g(64, 70, 56); g(40, 62, 36); g(90, 60, 38); g(64, 50, 30); }); break;
      case 'glow': T = mk(64, 64, x => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }); break;
      case 'particle': T = mk(32, 32, x => { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }); break;
    }
    this._tex[name] = T; return T;
  },
  // текстова текстура (етикети, табели) — кеширана
  textTex(text, o) {
    o = o || {}; const key = 't|' + text + '|' + (o.bg || '') + '|' + (o.fg || '') + '|' + (o.w || 0) + '|' + (o.h || 0) + '|' + (o.border || '');
    if (this._tex[key]) return this._tex[key];
    const w = o.w || 256, h = o.h || 64, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (o.bg) { x.fillStyle = o.bg; const r = o.radius === undefined ? 12 : o.radius; rr(x, 2, 2, w - 4, h - 4, r); x.fill(); if (o.border) { x.strokeStyle = o.border; x.lineWidth = 3; rr(x, 2, 2, w - 4, h - 4, r); x.stroke(); } }
    x.fillStyle = o.fg || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let f = Math.round(h * 0.55); x.font = 'bold ' + f + 'px system-ui, sans-serif';
    while (x.measureText(text).width > w - 16 && f > 10) { f -= 2; x.font = 'bold ' + f + 'px system-ui, sans-serif'; }
    x.fillText(text, w / 2, h / 2 + 1);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; this._tex[key] = t; return t;
  },
  labelMat(text) {
    if (this._labels[text]) return this._labels[text];
    const m = new THREE.SpriteMaterial({ map: this.textTex(text, { bg: 'rgba(14,16,20,.62)', fg: '#f2efe8', w: 256, h: 64, radius: 18 }), transparent: true, depthWrite: false });
    return this._labels[text] = m;
  },
  emojiMat(e, bg) {
    const key = e + '|' + (bg || ''); if (this._spr[key]) return this._spr[key];
    const m = new THREE.SpriteMaterial({ map: this.textTex(e, { bg: bg || 'rgba(255,255,255,.94)', w: 96, h: 96, radius: 24 }), transparent: true, depthWrite: false });
    return this._spr[key] = m;
  },
  mat(c, o) {
    const k = c + '|' + (o ? JSON.stringify(o) : ''); let m = this._mats[k];
    if (!m) { m = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})); this._mats[k] = m; }
    return m;
  },
  part(parent, geo, color, x, y, z, sx, sy, sz, o) {
    const m = new THREE.Mesh(geo, this.mat(color, o)); m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy || 1, sz || 1); m.castShadow = true; parent.add(m); return m;
  },
  // гланцов материал (автомобилна боя, стъкло, метал) — кеширан като mat()
  pmat(c, o) {
    const k = 'P|' + c + '|' + (o ? JSON.stringify(o) : ''); let m = this._mats[k];
    if (!m) { m = new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: 55, specular: '#9db8c6' }, o || {})); this._mats[k] = m; }
    return m;
  },
  paint(parent, geo, color, x, y, z, sx, sy, sz, o) {
    const m = new THREE.Mesh(geo, this.pmat(color, o)); m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy || 1, sz || 1); m.castShadow = true; parent.add(m); return m;
  },
  glassMat() { return this.pmat('#263d4d', { shininess: 110, specular: '#e8f6ff', transparent: true, opacity: 0.88, emissive: '#0d1c28', emissiveIntensity: 0.5 }); },
  // заоблена кутия 1×1×1 (extrude със скосяване) — каросерии, мебели, торсове без остри ръбове
  _roundedBoxGeo() {
    const r = 0.15, a = 0.37, s = new THREE.Shape(); // a + bevelSize(0.13) = 0.5
    s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.68, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 2, steps: 1 });
    g.computeBoundingBox(); const b = g.boundingBox; g.translate(0, 0, -(b.min.z + b.max.z) / 2); g.computeVertexNormals(); return g;
  },
  // страничен профил (точки [x,y]) extrude-нат по ширина — скосен капак/багажник/кабина на кола
  profileGeo(key, pts, depth) {
    const k = 'prof:' + key; if (this.GEO[k]) return this.GEO[k];
    const s = new THREE.Shape(); pts.forEach((p, i) => { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); s.closePath();
    const bev = Math.min(0.07, depth * 0.12);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.05, depth - bev * 2), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.7, bevelSegments: 2, steps: 1 });
    g.computeBoundingBox(); const b = g.boundingBox; g.translate(0, 0, -(b.min.z + b.max.z) / 2); g.computeVertexNormals();
    return this.GEO[k] = g;
  },
  // колело с гума, джанта, спици и главина; върти се както досега (rotation.y в updateVehicle)
  makeWheel(parent, x, y, z, d, wdt, rimCol) {
    const w = new THREE.Mesh(this.GEO.cyl, this.mat('#15181d')); w.scale.set(d, wdt, d); w.rotation.x = Math.PI / 2; w.position.set(x, y, z); w.castShadow = true; parent.add(w);
    const rim = new THREE.Mesh(this.GEO.cyl, this.pmat(rimCol || '#c7d0d8', { shininess: 80, specular: '#ffffff' })); rim.scale.set(0.58, 1.06, 0.58) // дете на гумата: мащабът е относителен; w.add(rim);
    for (const a of [0, Math.PI / 2]) { const sp = new THREE.Mesh(this.GEO.box, this.pmat('#8b98a5', { shininess: 70 })); sp.scale.set(0.52, 1.1, 0.13); sp.rotation.y = a; w.add(sp); }
    return w;
  },
  sprite(parent, e, x, y, z, s, bg) { const sp = new THREE.Sprite(this.emojiMat(e, bg)); sp.position.set(x, y, z); sp.scale.set(s, s, 1); parent.add(sp); return sp; },

  // ---------- статичен свят от плочките ----------
  surface(m, tx, ty, ch) {
    if (!m.outdoor) { if (ch === 'r') return 'rug'; if (ch === 'W') return 'water'; return 'floor'; }
    const P = m.pasture;
    if ((ch === 'G' || ch === 'C') && P && tx >= P[0] && tx <= P[2] && ty >= P[1] && ty <= P[3]) return 'pasture';
    switch (ch) {
      case 'R': return 'road'; case 'S': case 'p': case 'y': return 'walk'; case 'W': case 'f': return 'water'; case 'g': case 'o': return 'dirt';
      case 'A': return 'sand'; case 'P': return 'soft'; case 'Y': return 'hayfield';
    }
    return 'grass';
  },
  signText(m, tx, ty) {
    return m.id === 'forest' ? (ty < 15 ? '🎣 РИБОЛОВ' : ty < 35 ? '🦌 ЛОВ' : 'ГРАД ↑') : m.id === 'othertown' ? '← ГРАД' : (ty > 70 && tx < 100) ? '🌲 ГОРА ↓' : tx >= 160 && ty > 55 ? '⛽ БЕНЗИНОСТАНЦИЯ' : tx >= 120 && tx < 145 && ty > 60 ? '🔫 ОРЪЖИЯ' : tx > 140 && ty > 60 ? '🏍 АВТОСАЛОН' : tx > 140 && ty < 50 ? '🐐 КОШАРА' : tx > 150 ? 'ДРУГ ГРАД →' : 'ЦЕХ';
  },
  buildStatic(m) {
    const S = this.S, GEO = this.GEO;
    if (this._static) { const old = this._static; this.scene.remove(old); old.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); }); }
    const Gr = new THREE.Group(); this._static = Gr; this.scene.add(Gr); this._map = m; m._r3dDirty = false;
    this._dyn.children.slice().forEach(o => { o._seen = 0; }); this._lastDrive = null;
    const grid = m.grid, W = m.w, H = m.h, outdoor = !!m.outdoor;
    const nb = (tx, ty, dx, dy) => (grid[ty + dy] && grid[ty + dy][tx + dx] !== undefined) ? grid[ty + dy][tx + dx] : '';
    const B = {}; const bucket = k => B[k] || (B[k] = new R3Geo());
    const mark = new R3Geo(), dash = new R3Geo(), curb = new R3Geo(), glass = new R3Geo(), trim = new R3Geo();
    const inst = {}; const addI = (k, x, y, z, ry, sx, sy, sz, col, rx, rz) => { (inst[k] || (inst[k] = [])).push([x, y, z, ry || 0, sx || 1, sy || 1, sz || 1, col || null, rx || 0, rz || 0]); };
    const tint = h => [0.94 + h * 0.1, 0.94 + h * 0.1, 0.94 + h * 0.1];
    const yOf = s => s === 'walk' ? 0.07 : s === 'water' ? -0.15 : 0;
    if (outdoor) { const t = this.tex('grass').clone(); t.needsUpdate = true; t.repeat.set(300, 300); const under = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ map: t })); under.rotation.x = -Math.PI / 2; under.position.set(W * S / 2, -0.05, H * S / 2); under.receiveShadow = true; Gr.add(under); }
    const doors = [];
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const ch = grid[ty][tx]; const x0 = tx * S, z0 = ty * S, x1 = x0 + S, z1 = z0 + S, cx = x0 + S / 2, cz = z0 + S / 2; const h = hash2(tx, ty);
      if (ch === 'H') { if (!outdoor) addI('iwall', cx, 1.65, cz); continue; }
      const sf = this.surface(m, tx, ty, ch), y = yOf(sf);
      const natural = !(sf === 'walk' || sf === 'floor' || sf === 'rug' || sf === 'soft');
      bucket(sf).quad(x0, z0, x1, z1, y, tint(h), natural ? (tx & 3) * 0.25 : 0, natural ? (ty & 3) * 0.25 : 0, natural ? (tx & 3) * 0.25 + 0.25 : 1, natural ? (ty & 3) * 0.25 + 0.25 : 1);
      if (outdoor) {
        if (ch === 'R') {
          if (nb(tx, ty, 0, -1) !== 'R') mark.quad(x0, z0 + 0.1, x1, z0 + 0.28, 0.02, [1, 1, 1]);
          if (nb(tx, ty, 0, 1) !== 'R') mark.quad(x0, z1 - 0.28, x1, z1 - 0.1, 0.02, [1, 1, 1]);
          if (nb(tx, ty, -1, 0) !== 'R') mark.quad(x0 + 0.1, z0, x0 + 0.28, z1, 0.02, [1, 1, 1]);
          if (nb(tx, ty, 1, 0) !== 'R') mark.quad(x1 - 0.28, z0, x1 - 0.1, z1, 0.02, [1, 1, 1]);
          if (nb(tx, ty, 0, -1) === 'R' && nb(tx, ty, 0, -2) !== 'R' && nb(tx, ty, 0, 1) === 'R' && tx % 2 === 0) dash.quad(x0 + 0.5, z1 - 0.14, x0 + 1.6, z1 + 0.14, 0.025, [1, 1, 1]);
          if (nb(tx, ty, -1, 0) === 'R' && nb(tx, ty, -2, 0) !== 'R' && nb(tx, ty, 1, 0) === 'R' && ty % 2 === 0) dash.quad(x1 - 0.14, z0 + 0.5, x1 + 0.14, z0 + 1.6, 0.025, [1, 1, 1]);
          if (m.id === 'town' && (tx === 54 || tx === 55 || tx === 64 || tx === 65) && ty >= 40 && ty <= 43) for (let i = 0; i < 3; i++) mark.quad(x0 + 0.22 + i * 0.75, z0 + 0.3, x0 + 0.6 + i * 0.75, z1 - 0.3, 0.02, [1, 1, 1]);
          if (m.id === 'town' && (ty === 36 || ty === 37 || ty === 46 || ty === 47) && tx >= 58 && tx <= 61) for (let i = 0; i < 3; i++) mark.quad(x0 + 0.3, z0 + 0.22 + i * 0.75, x1 - 0.3, z0 + 0.6 + i * 0.75, 0.02, [1, 1, 1]);
        }
        if (sf === 'walk') {
          if (nb(tx, ty, 0, 1) === 'R') curb.quadV([x0, 0, z1], [x1, 0, z1], [x1, 0.07, z1], [x0, 0.07, z1], [1, 1, 1]);
          if (nb(tx, ty, 0, -1) === 'R') curb.quadV([x1, 0, z0], [x0, 0, z0], [x0, 0.07, z0], [x1, 0.07, z0], [1, 1, 1]);
          if (nb(tx, ty, 1, 0) === 'R') curb.quadV([x1, 0, z1], [x1, 0, z0], [x1, 0.07, z0], [x1, 0.07, z1], [1, 1, 1]);
          if (nb(tx, ty, -1, 0) === 'R') curb.quadV([x0, 0, z0], [x0, 0, z1], [x0, 0.07, z1], [x0, 0.07, z0], [1, 1, 1]);
        }
        if (ch === 'W') {
          const bank = [0.78, 0.7, 0.54];
          if (nb(tx, ty, 0, 1) !== 'W' && nb(tx, ty, 0, 1) !== 'f') curb.quadV([x0, -0.15, z1], [x1, -0.15, z1], [x1, 0, z1], [x0, 0, z1], bank);
          if (nb(tx, ty, 0, -1) !== 'W' && nb(tx, ty, 0, -1) !== 'f') curb.quadV([x1, -0.15, z0], [x0, -0.15, z0], [x0, 0, z0], [x1, 0, z0], bank);
          if (nb(tx, ty, 1, 0) !== 'W' && nb(tx, ty, 1, 0) !== 'f') curb.quadV([x1, -0.15, z1], [x1, -0.15, z0], [x1, 0, z0], [x1, 0, z1], bank);
          if (nb(tx, ty, -1, 0) !== 'W' && nb(tx, ty, -1, 0) !== 'f') curb.quadV([x0, -0.15, z0], [x0, -0.15, z1], [x0, 0, z1], [x0, 0, z0], bank);
        }
        switch (ch) {
          case 'T': {
            const pine = hash2(tx * 3 + 1, ty * 5 + 2) > 0.68, lean = (h - 0.5) * 0.14, th = pine ? 1.5 : 1.15 + h * 0.35;
            addI('trunk', cx, th, cz, h * 3, 1, th / 1.15, 1, null, 0, lean);
            addI('branch', cx + 0.34, th * 2 - 0.25, cz, 0, 1, 1, 1, null, 0, -0.75); addI('branch', cx - 0.3, th * 2 - 0.5, cz + 0.12, 0.8, 0.85, 0.85, 0.85, null, 0.35, 0.8);
            if (pine) { const pc = new THREE.Color().setHSL(0.34 + h * 0.03, 0.42, 0.20 + h * 0.07);
              addI('pine', cx, 2.6 + h * 0.4, cz, h * 3, 2.3, 2.4, 2.3, pc); addI('pine', cx, 3.9 + h * 0.4, cz, h * 5, 1.75, 2.1, 1.75, pc.clone().offsetHSL(0, 0, 0.035)); addI('pine', cx, 5.1 + h * 0.4, cz, h * 7, 1.15, 1.8, 1.15, pc.clone().offsetHSL(0, 0, 0.07));
            } else { const base = new THREE.Color().setHSL(0.27 + h * 0.06, 0.44, 0.25 + h * 0.08), cy = 3.15 + h * 0.55;
              addI('crown1', cx + (h - 0.5) * 0.35, cy, cz, h * 4, 2.15 + h * 0.5, 1.7, 2.15 + h * 0.5, base);
              addI('crown2', cx + 0.62, cy + 0.55, cz + 0.3, h * 6, 1.5, 1.25, 1.5, base.clone().offsetHSL(0.012, 0, 0.05));
              addI('crown2', cx - 0.66, cy + 0.42, cz - 0.28, h * 8, 1.35, 1.15, 1.35, base.clone().offsetHSL(-0.01, 0, 0.025));
              addI('crown2', cx + (h - 0.5) * 0.7, cy + 1.25, cz + (0.5 - h) * 0.5, h * 9, 1.25, 1.1, 1.25, base.clone().offsetHSL(0.02, 0, 0.085));
            }
            break; }
          case 'o': addI('stump', cx, 0.2, cz); break;
          case 'F': { const ho = nb(tx, ty, -1, 0) === 'F' || nb(tx, ty, 1, 0) === 'F', ve = nb(tx, ty, 0, -1) === 'F' || nb(tx, ty, 0, 1) === 'F'; if (ho || !ve) { addI('rail', cx, 0.55, cz); addI('rail', cx, 1.05, cz); } if (ve) { addI('rail', cx, 0.55, cz, Math.PI / 2); addI('rail', cx, 1.05, cz, Math.PI / 2); } addI('post', cx, 0.65, cz); break; }
          case 'B': addI('bench', cx, 0.46, cz - 0.14); addI('bench', cx, 0.46, cz + 0.16); addI('benchback', cx, 0.86, cz - 0.34, 0, 1, 1, 1, null, -0.16, 0); addI('benchback', cx, 1.08, cz - 0.38, 0, 1, 1, 1, null, -0.16, 0); addI('benchleg', cx - 0.75, 0.22, cz); addI('benchleg', cx + 0.75, 0.22, cz); break;
          case 'N': addI('bin', cx, 0.42, cz); addI('binlid', cx, 0.9, cz); break;
          case 'L': { const ld = nb(tx, ty, 0, 1) === 'R' ? [0, 1] : nb(tx, ty, 0, -1) === 'R' ? [0, -1] : nb(tx, ty, -1, 0) === 'R' ? [-1, 0] : [1, 0], lry = ld[0] ? 0 : Math.PI / 2; addI('pole', cx, 2.5, cz); addI('polebase', cx, 0.3, cz); addI('lamparm', cx + ld[0] * 0.42, 5.02, cz + ld[1] * 0.42, lry); addI('lampcase', cx + ld[0] * 0.88, 4.96, cz + ld[1] * 0.88, lry); addI('lamphead', cx + ld[0] * 0.88, 4.86, cz + ld[1] * 0.88); break; }
          case 'y': addI('haybale', cx, 0.5, cz, h * 3, 1, 1, 1, null, Math.PI / 2, 0); break;
          case 'i': this.addSign(Gr, cx, cz, this.signText(m, tx, ty)); break;
          case 'K': this.addKiosk(Gr, cx, cz); break;
          case 'p': this.addPump(Gr, cx, cz); break;
          case 'f': this.addPier(Gr, cx, cz); break;
          case 'O': this.part(Gr, GEO.box, '#8a5a33', cx, 0.3, cz, S * 0.9, 0.6, S * 0.7); this.part(Gr, GEO.box, '#e7c55a', cx, 0.62, cz, S * 0.75, 0.08, S * 0.5); break;
          case 'm': this.addStall(Gr, cx, cz, 'awning'); break;
          case 'a': this.addStall(Gr, cx, cz, 'awningG'); break;
          case 'D': case 'U': case 'u': case 'X': doors.push({ tx, ty, ch }); break;
        }
        if (sf === 'grass' && ch === 'G') {
          if (h > 0.8 && h <= 0.86) { const bc = new THREE.Color().setHSL(0.3, 0.42, 0.22 + h * 0.1), bx = cx + (h - 0.83) * 6, bz = cz + (h - 0.83) * 4; addI('bush', bx, 0.42, bz, h * 5, 1.15, 0.9, 1.15, bc); addI('bush', bx + 0.42, 0.55, bz + 0.18, h * 7, 0.8, 0.7, 0.8, bc.clone().offsetHSL(0, 0, 0.05)); }
          else if (h > 0.62 && h <= 0.72) addI('tuft', cx + (h - 0.67) * 8, 0.16, cz + (0.67 - h) * 6, h * 9, 0.55, 0.34, 0.55, new THREE.Color().setHSL(0.28, 0.45, 0.26 + h * 0.12));
          else if (h > 0.94) addI('rock', cx + (h - 0.97) * 8, 0.12, cz, h * 3, 1, 1, 1, null);
        }
        if (ch === 'C') for (let i = 0; i < 4; i++) { const fx = x0 + 0.3 + hash2(tx * 3 + i, ty) * (S - 0.6), fz = z0 + 0.3 + hash2(tx, ty * 3 + i) * (S - 0.6); addI('stem', fx, 0.13, fz); addI('flower', fx, 0.3, fz, 0, 1, 0.8, 1, new THREE.Color(['#d977a6', '#e8c84a', '#f2eee2', '#e07840'][i % 4])); addI('flowercore', fx, 0.34, fz); }
      } else {
        switch (ch) {
          case 'I': this.addShelf(Gr, cx, cz, '#c97b3a', true); break;
          case 'J': this.addShelf(Gr, cx, cz, '#6a7a8a', false); break;
          case 'M': this.part(Gr, GEO.box, '#8a5a33', cx, 0.45, cz, S * 0.95, 0.9, S * 0.75); this.part(Gr, GEO.box, '#c97b3a', cx, 0.92, cz, S * 0.95, 0.06, S * 0.75); this.part(Gr, GEO.box, '#555', cx - 0.5, 1.05, cz, 0.5, 0.2, 0.4); this.part(Gr, GEO.box, '#2a9d8f', cx + 0.5, 1.02, cz, 0.6, 0.12, 0.4); break;
          case 'E': this.part(Gr, GEO.box, '#7a4a2a', cx, 0.45, cz, S * 0.8, 0.9, S * 0.6); this.part(Gr, GEO.box, '#a86b3d', cx, 0.72, cz, S * 0.8, 0.08, S * 0.6); this.part(Gr, GEO.box, '#f2c14e', cx, 0.5, cz + S * 0.3, 0.25, 0.25, 0.06); break;
          case 'Q': this.part(Gr, GEO.box, '#2a9d8f', cx, 0.55, cz, S * 0.98, 1.1, S * 0.8); this.part(Gr, GEO.box, '#fff', cx, 1.12, cz, S * 0.9, 0.06, S * 0.7); break;
          case 'Z': this.part(Gr, GEO.box, '#8e5572', cx, 0.3, cz, S * 0.85, 0.6, S * 0.85); this.part(Gr, GEO.sph, '#f2c14e', cx, 0.9, cz, 0.6, 0.6, 0.6); break;
          case 'c': this.addDesk(Gr, cx, cz); break;
          case 't': this.part(Gr, GEO.box, '#2b2b33', cx, 0.9, cz, S * 0.9, 0.9, 0.35); this.part(Gr, GEO.box, '#7dd3fc', cx, 0.9, cz + 0.2, S * 0.75, 0.7, 0.05, { emissive: '#2a6a8a', emissiveIntensity: 0.6 }); this.part(Gr, GEO.box, '#444', cx, 0.25, cz, 0.6, 0.5, 0.4); break;
          case 'e': this.part(Gr, GEO.box, '#8a5a33', cx, 0.25, cz, S * 1.9, 0.5, S * 1.9); this.part(Gr, GEO.box, '#ff8b94', cx, 0.53, cz, S * 1.75, 0.08, S * 1.7); this.part(Gr, GEO.box, '#fff', cx - S * 0.6, 0.58, cz, S * 0.5, 0.1, S * 1.3); break;
          case 'k': this.part(Gr, GEO.box, '#9ca3af', cx, 0.45, cz, S * 0.98, 0.9, S * 0.95); this.part(Gr, GEO.box, '#d1d5db', cx, 0.93, cz, S * 0.95, 0.06, S * 0.9); this.part(Gr, GEO.box, '#374151', cx, 0.97, cz, S * 0.5, 0.04, S * 0.4); break;
          case 'v': this.addShelf(Gr, cx, cz, '#5d4037', false); break;
          case 's': this.addShelf(Gr, cx, cz, '#6b4426', true); break;
          case 'd': { const d = new THREE.Mesh(GEO.plane, this.mat('#3a2a1c', { side: THREE.DoubleSide })); d.scale.set(S * 0.9, 2.6, 1); d.position.set(cx, 1.3, cz); Gr.add(d); break; }
          case 'W': this.part(Gr, GEO.box, '#cbd5e1', cx, 0.05, cz, S, 0.1, 0.3); this.part(Gr, GEO.box, '#cbd5e1', cx, 0.05, cz + S - 0.3, S, 0.1, 0.3); break;
        }
      }
    }
    const surfMat = { grass: 'grass', pasture: 'pasture', road: 'road', walk: 'walk', dirt: 'dirt', sand: 'sand', soft: 'soft', hayfield: 'hayfield', floor: 'floor', rug: 'rug' };
    for (const k in B) {
      if (!B[k].v) continue;
      if (k === 'water') { this._waterTex = this.tex('water'); const mesh = new THREE.Mesh(B[k].build(), new THREE.MeshPhongMaterial({ map: this._waterTex, vertexColors: true, shininess: 90, specular: '#9cc8e0', transparent: true, opacity: 0.9 })); mesh.receiveShadow = true; Gr.add(mesh); continue; }
      const mesh = new THREE.Mesh(B[k].build(), new THREE.MeshLambertMaterial({ map: this.tex(surfMat[k]), vertexColors: true })); mesh.receiveShadow = true; Gr.add(mesh);
    }
    const flat = (g, color, op) => { if (!g.v) return; const mesh = new THREE.Mesh(g.build(), new THREE.MeshLambertMaterial({ color, vertexColors: true, transparent: op !== undefined, opacity: op === undefined ? 1 : op, side: THREE.DoubleSide })); mesh.receiveShadow = true; Gr.add(mesh); };
    flat(mark, '#e8e8e2', 0.85); flat(dash, '#d8c26a', 0.9); flat(curb, '#ffffff');
    const leafMat = () => new THREE.MeshLambertMaterial({ color: 0xffffff, map: this.tex('leaf') });
    const flatGeo = gg => { gg.computeVertexNormals(); return gg; }; // фасети: върховете са дублирани при полиедрите
    const specs = {
      trunk: [new THREE.CylinderGeometry(0.13, 0.26, 2.3, 9), this.mat('#ffffff', { map: this.tex('bark') })],
      branch: [new THREE.CylinderGeometry(0.045, 0.09, 1.15, 7), this.mat('#5d3d24')],
      crown1: [flatGeo(new THREE.IcosahedronGeometry(0.5, 1)), leafMat()], crown2: [flatGeo(new THREE.IcosahedronGeometry(0.5, 1)), leafMat()],
      pine: [new THREE.ConeGeometry(0.5, 1, 10), leafMat()],
      stump: [new THREE.CylinderGeometry(0.38, 0.46, 0.4, 10), this.mat('#ffffff', { map: this.tex('bark') })],
      rail: [new THREE.BoxGeometry(S + 0.1, 0.11, 0.07), this.mat('#a87444', { map: this.tex('wood') })], post: [new THREE.BoxGeometry(0.16, 1.3, 0.16), this.mat('#8a5f36', { map: this.tex('wood') })],
      bench: [new THREE.BoxGeometry(1.9, 0.09, 0.24), this.mat('#b07a45', { map: this.tex('wood') })], benchback: [new THREE.BoxGeometry(1.9, 0.16, 0.07), this.mat('#a86b3d', { map: this.tex('wood') })],
      benchleg: [new THREE.BoxGeometry(0.1, 0.44, 0.5), this.mat('#3f454e')],
      bin: [new THREE.CylinderGeometry(0.32, 0.27, 0.85, 12), this.pmat('#3f5a4a', { shininess: 35 })], binlid: [new THREE.CylinderGeometry(0.36, 0.34, 0.1, 12), this.mat('#2f4438')],
      pole: [new THREE.CylinderGeometry(0.055, 0.085, 5, 9), this.pmat('#39414b', { shininess: 45 })], polebase: [new THREE.CylinderGeometry(0.17, 0.22, 0.6, 10), this.mat('#4a525c')],
      lamparm: [new THREE.BoxGeometry(0.95, 0.07, 0.07), this.mat('#39414b')], lampcase: [new THREE.BoxGeometry(0.52, 0.13, 0.3), this.mat('#2c333c')],
      lamphead: [new THREE.SphereGeometry(0.17, 10, 8), this._lampMat],
      haybale: [new THREE.CylinderGeometry(0.5, 0.5, 0.95, 12), this.mat('#e0bd55')], bush: [flatGeo(new THREE.IcosahedronGeometry(0.5, 1)), leafMat()],
      rock: [flatGeo(new THREE.DodecahedronGeometry(0.5, 0)), new THREE.MeshLambertMaterial({ color: '#8d9284' })],
      tuft: [new THREE.ConeGeometry(0.5, 1, 7), new THREE.MeshLambertMaterial({ color: 0xffffff })],
      stem: [new THREE.CylinderGeometry(0.018, 0.024, 0.27, 5), this.mat('#4a7a3a')],
      flower: [new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff })], flowercore: [new THREE.SphereGeometry(0.05, 6, 5), this.mat('#8a5a1a')],
      iwall: [new THREE.BoxGeometry(S, 3.3, S), this.mat('#c9b89a', { map: this.tex('plaster') })],
    };
    this._lampList = null;
    for (const k in inst) {
      const list = inst[k]; if (!list.length) continue; const sp = specs[k]; if (!sp) continue;
      const im = new THREE.InstancedMesh(sp[0], sp[1], list.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
      list.forEach((it, i) => { E.set(it[8] || 0, it[3], it[9] || 0); Q.setFromEuler(E); P.set(it[0], it[1], it[2]); Sc.set(it[4], it[5], it[6]); M.compose(P, Q, Sc); im.setMatrixAt(i, M); if (it[7]) im.setColorAt(i, it[7]); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = !(k === 'flower' || k === 'flowercore' || k === 'stem' || k === 'tuft'); im.receiveShadow = true; im.frustumCulled = false; Gr.add(im);
      if (k === 'pole') this._lampList = list;
    }
    for (const b of (BUILDINGS[m.id] || [])) this.addBuilding(Gr, m, b, glass, doors, trim);
    if (glass.v) { const gm = new THREE.Mesh(glass.build(), this._winMat); Gr.add(gm); }
    if (trim.v) { const tm = new THREE.Mesh(trim.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); tm.castShadow = true; tm.receiveShadow = true; Gr.add(tm); }
    if (!outdoor) {
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W * S, H * S), this.mat('#d9d2c5', { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.set(W * S / 2, 3.3, H * S / 2); Gr.add(ceil);
      const il = new THREE.PointLight(0xffe9c8, 0.95, Math.max(W, H) * S, 1.0); il.position.set(W * S / 2, 2.6, H * S / 2); Gr.add(il); this._interiorLight = il;
    } else this._interiorLight = null;
    if (m.id === 'town') { this.addFountain(Gr); this.addTrafficLights(Gr); for (const [px, py, pt, pc, pd] of PARKED_CARS) { const v = this.makeVehicle(pt, pc); v.position.set(px * S + S / 2, 0, py * S + S / 2); v.rotation.y = -(pd || 0); Gr.add(v); } }
  },
  addSign(Gr, x, z, txt) {
    this.part(Gr, this.GEO.cyl, '#5a626c', x, 1.0, z, 0.13, 2.0, 0.13); this.part(Gr, this.GEO.cyl, '#454d56', x, 0.16, z, 0.3, 0.32, 0.3);
    const col = /ГОРА|ЛОВ|РИБОЛОВ/.test(txt) ? '#14532d' : /КОШАРА/.test(txt) ? '#713f12' : /ОРЪЖИЯ/.test(txt) ? '#3f6212' : /БЕНЗИНО/.test(txt) ? '#991b1b' : '#1e3a8a';
    const w = Math.max(1.6, txt.length * 0.26 + 0.5), tex = this.textTex(txt, { bg: col, fg: '#fff', border: '#fff', w: 512, h: 96, radius: 14 });
    for (const dz of [0.08, -0.08]) { const b = new THREE.Mesh(this.GEO.plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true })); b.scale.set(w, w * 96 / 512, 1); b.position.set(x, 2.1, z + dz); if (dz < 0) b.rotation.y = Math.PI; Gr.add(b); }
  },
  addKiosk(Gr, x, z) {
    this.part(Gr, this.GEO.rbox, '#c23b3b', x, 1.1, z, 2.3, 2.2, 2.1);
    this.part(Gr, this.GEO.box, '#8f2a2a', x, 0.18, z, 2.42, 0.36, 2.22);
    const aw = new THREE.Mesh(this.GEO.box, new THREE.MeshLambertMaterial({ map: this.tex('awning') })); aw.scale.set(2.8, 0.1, 2.6); aw.position.set(x, 2.34, z); aw.rotation.x = 0.1; aw.castShadow = true; Gr.add(aw);
    const win = new THREE.Mesh(this.GEO.box, this.glassMat()); win.scale.set(1.5, 1.0, 0.05); win.position.set(x, 1.45, z + 1.07); Gr.add(win);
    this.part(Gr, this.GEO.box, '#f3ead8', x, 1.45, z + 1.1, 1.62, 0.08, 0.03); this.part(Gr, this.GEO.box, '#f3ead8', x, 0.9, z + 1.18, 1.9, 0.09, 0.3);
    ['#ffcf5c', '#4ecdc4', '#ff8b94', '#a8e6cf'].forEach((c, i) => this.part(Gr, this.GEO.box, c, x - 0.62 + i * 0.42, 1.06, z + 1.16, 0.3, 0.24, 0.18));
    const sg = new THREE.Mesh(this.GEO.plane, new THREE.MeshBasicMaterial({ map: this.textTex('КИОСК', { bg: '#7f1d1d', fg: '#fff7e0', border: '#f2c14e', w: 384, h: 96, radius: 16 }), transparent: true })); sg.scale.set(1.9, 0.475, 1); sg.position.set(x, 2.62, z + 0.9); Gr.add(sg);
  },
  addPump(Gr, x, z) {
    const base = new THREE.Mesh(this.GEO.box, this.mat('#ffffff', { map: this.tex('concrete') })); base.scale.set(2.1, 0.14, 1.3); base.position.set(x, 0.07, z); base.receiveShadow = true; Gr.add(base);
    this.paint(Gr, this.GEO.rbox, '#b91c1c', x, 0.95, z, 0.72, 1.7, 0.52, { shininess: 70 });
    this.part(Gr, this.GEO.box, '#f8fafc', x, 1.42, z + 0.27, 0.48, 0.42, 0.03);
    const scr = new THREE.Mesh(this.GEO.box, this.pmat('#12303e', { emissive: '#1d6a8a', emissiveIntensity: 0.7, shininess: 90 })); scr.scale.set(0.38, 0.26, 0.02); scr.position.set(x, 1.46, z + 0.3); Gr.add(scr);
    this.part(Gr, this.GEO.box, '#f2c14e', x, 1.05, z + 0.27, 0.5, 0.14, 0.03);
    this.part(Gr, this.GEO.box, '#1f2937', x + 0.42, 1.0, z, 0.12, 0.5, 0.16); // пистолет
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 7, 16, Math.PI * 1.25), this.mat('#22262c')); hose.position.set(x + 0.4, 0.78, z); hose.rotation.z = 2.4; Gr.add(hose);
    this.part(Gr, this.GEO.box, '#7f1d1d', x, 1.86, z, 0.8, 0.14, 0.6);
  },
  addPier(Gr, x, z) {
    const d = new THREE.Mesh(this.GEO.box, this.mat('#8a5a33', { map: this.tex('wood') })); d.scale.set(2.4, 0.2, 2.4); d.position.set(x, 0.18, z); d.castShadow = true; Gr.add(d);
    this.part(Gr, this.GEO.box, '#5e3d22', x - 0.9, -0.1, z - 0.9, 0.2, 1.2, 0.2); this.part(Gr, this.GEO.box, '#5e3d22', x + 0.9, -0.1, z + 0.9, 0.2, 1.2, 0.2);
  },
  addStall(Gr, x, z, awTex) {
    this.part(Gr, this.GEO.box, '#6b4426', x, 0.45, z, 2.3, 0.9, 1.4); this.part(Gr, this.GEO.box, '#a86b3d', x, 0.92, z, 2.4, 0.08, 1.5);
    for (const dx of [-1, 1]) this.part(Gr, this.GEO.box, '#5e3d22', x + dx * 1.05, 1.1, z - 0.6, 0.1, 2.2, 0.1);
    const aw = new THREE.Mesh(this.GEO.box, new THREE.MeshLambertMaterial({ map: this.tex(awTex) })); aw.scale.set(2.6, 0.1, 1.8); aw.position.set(x, 2.25, z - 0.2); aw.rotation.x = 0.18; Gr.add(aw);
    ['#e07840', '#d94f4f', '#7ab648', '#e8c84a'].forEach((c, i) => { const gx = x - 0.82 + i * 0.55; this.part(Gr, this.GEO.box, '#a87444', gx, 1.0, z, 0.46, 0.16, 0.62); this.part(Gr, this.GEO.sph, c, gx - 0.1, 1.16, z - 0.12, 0.24, 0.2, 0.24); this.part(Gr, this.GEO.sph, c, gx + 0.12, 1.16, z + 0.14, 0.24, 0.2, 0.24); this.part(Gr, this.GEO.sph, c, gx, 1.3, z, 0.22, 0.18, 0.22); });
  },
  addShelf(Gr, x, z, col, toys) {
    this.part(Gr, this.GEO.box, col, x, 0.95, z, this.S * 0.98, 1.9, 0.6); this.part(Gr, this.GEO.box, '#8a5a33', x, 0.6, z + 0.31, this.S * 0.9, 0.06, 0.02); this.part(Gr, this.GEO.box, '#8a5a33', x, 1.3, z + 0.31, this.S * 0.9, 0.06, 0.02);
    if (toys) ['#ff6b6b', '#4ecdc4', '#ffe66d', '#a8e6cf'].forEach((c, i) => this.part(Gr, this.GEO.box, c, x - 0.8 + i * 0.55, (i % 2 ? 0.75 : 1.45), z + 0.25, 0.4, 0.28, 0.2));
    else for (let i = 0; i < 3; i++) this.part(Gr, this.GEO.box, i % 2 ? '#e8eef5' : '#f2c14e', x - 0.7 + i * 0.7, (i % 2 ? 0.75 : 1.45), z + 0.25, 0.45, 0.3, 0.2);
  },
  addDesk(Gr, x, z) {
    this.part(Gr, this.GEO.box, '#8a6a4a', x, 0.4, z, this.S * 1.2, 0.8, 0.8); this.part(Gr, this.GEO.box, '#2b2b33', x, 1.15, z - 0.1, 1.0, 0.7, 0.12); this.part(Gr, this.GEO.box, '#22d3ee', x, 1.15, z - 0.03, 0.85, 0.55, 0.02, { emissive: '#1aa8c8', emissiveIntensity: 0.8 }); this.part(Gr, this.GEO.box, '#d9d9e0', x, 0.85, z + 0.3, 0.6, 0.08, 0.25);
  },
  addBuilding(Gr, m, b, glass, doors, trim) {
    const S = this.S, x0 = b.x * S, z0 = b.y * S, W = b.w * S, D = b.h * S, cx = x0 + W / 2, cz = z0 + D / 2;
    const big = b.w >= 20 || b.h >= 14; // училище/детска градина: плосък покрив с парапет, не гигантски скат
    const Hb = big ? 8.8 : 7.2, Rh = Math.min(2.7, Math.min(W, D) * 0.2 + 0.55), yR = Hb + Rh, o = 0.55;
    const shop = /БИСТРО|ЦЕХ|АВТОСАЛОН|МАГАЗИН|ОРЪЖИЯ|БЕНЗИНО/.test(b.sign || '');
    // фасада: текстура с фуги/цапане, повторена според размера (кеширана)
    const rx = Math.max(2, Math.round(W / 5)), fkey = 'fac|' + b.wall + '|' + rx;
    if (!this._mats[fkey]) { const t = this.tex('facade').clone(); t.needsUpdate = true; t.repeat.set(rx, 2); this._mats[fkey] = new THREE.MeshLambertMaterial({ color: b.wall, map: t }); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(W, Hb, D), this._mats[fkey]); box.position.set(cx, Hb / 2, cz); box.castShadow = true; box.receiveShadow = true; Gr.add(box);
    const plinth = new THREE.Mesh(this.GEO.box, this.mat('#ffffff', { map: this.tex('concrete') })); plinth.scale.set(W + 0.14, 0.55, D + 0.14); plinth.position.set(cx, 0.27, cz); plinth.receiveShadow = true; Gr.add(plinth);
    // корнизи и ъглови пиластри — фасадата да не е гола кутия
    const trimCol = '#e9e2d2'; const C = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; const tbox = (c, x, y, z, sx, sy, sz) => trim.box(x, y, z, sx, sy, sz, C(c));
    tbox(trimCol, cx, Hb - 0.18, z0 + D + 0.06, W + 0.24, 0.34, 0.16); tbox(trimCol, cx, Hb - 0.18, z0 - 0.06, W + 0.24, 0.34, 0.16);
    tbox(trimCol, x0 - 0.06, Hb - 0.18, cz, 0.16, 0.34, D + 0.24); tbox(trimCol, x0 + W + 0.06, Hb - 0.18, cz, 0.16, 0.34, D + 0.24);
    tbox(trimCol, cx, big ? 5.85 : 3.55, z0 + D + 0.04, W + 0.12, 0.18, 0.1); tbox(trimCol, cx, big ? 5.85 : 3.55, z0 - 0.04, W + 0.12, 0.18, 0.1);
    for (const [px, pz] of [[x0 + 0.1, z0 + D - 0.02], [x0 + W - 0.1, z0 + D - 0.02], [x0 + 0.1, z0 + 0.02], [x0 + W - 0.1, z0 + 0.02]])
      tbox(trimCol, px, Hb / 2, pz, 0.34, Hb, 0.14);
    if (big) {
      const slab = this.part(Gr, this.GEO.box, '#5c6068', cx, Hb + 0.12, cz, W + 0.3, 0.24, D + 0.3); slab.material = this.mat('#6a6e76', { map: this.tex('concrete') });
      for (const [px, pz, sx, sz] of [[cx, z0 + D + 0.08, W + 0.3, 0.18], [cx, z0 - 0.08, W + 0.3, 0.18], [x0 - 0.08, cz, 0.18, D + 0.3], [x0 + W + 0.08, cz, 0.18, D + 0.3]])
        tbox(b.wall, px, Hb + 0.55, pz, sx, 0.85, sz);
      for (let i = 0; i < 3; i++) { const ax = x0 + W * (0.22 + i * 0.28), az = z0 + D * (i % 2 ? 0.68 : 0.32); tbox('#b9c0c7', ax, Hb + 0.62, az, 1.5, 0.8, 1.1); this.part(Gr, this.GEO.cyl, '#7d868f', ax, Hb + 1.06, az, 0.8, 0.1, 0.8); }
      tbox(b.wall, x0 + W * 0.82, Hb + 0.95, z0 + D * 0.5, 3.2, 1.9, 3.0);
      const sk = new THREE.Mesh(this.GEO.box, this.glassMat()); sk.scale.set(4.2, 0.35, 2.2); sk.position.set(x0 + W * 0.42, Hb + 0.42, cz); Gr.add(sk);
    } else {
      const rg = new R3Geo(), col = [1, 1, 1];
      if (W >= D) {
        rg.quadV([x0 - o, Hb, z0 + D + o], [x0 + W + o, Hb, z0 + D + o], [x0 + W + o, yR, cz], [x0 - o, yR, cz], col);
        rg.quadV([x0 + W + o, Hb, z0 - o], [x0 - o, Hb, z0 - o], [x0 - o, yR, cz], [x0 + W + o, yR, cz], col);
        rg.tri([x0 - o, Hb, z0 - o], [x0 - o, Hb, z0 + D + o], [x0 - o, yR, cz], col); rg.tri([x0 + W + o, Hb, z0 + D + o], [x0 + W + o, Hb, z0 - o], [x0 + W + o, yR, cz], col);
      } else {
        rg.quadV([x0 + W + o, Hb, z0 - o], [x0 + W + o, Hb, z0 + D + o], [cx, yR, z0 + D + o], [cx, yR, z0 - o], col);
        rg.quadV([x0 - o, Hb, z0 + D + o], [x0 - o, Hb, z0 - o], [cx, yR, z0 - o], [cx, yR, z0 + D + o], col);
        rg.tri([x0 - o, Hb, z0 - o], [x0 + W + o, Hb, z0 - o], [cx, yR, z0 - o], col); rg.tri([x0 + W + o, Hb, z0 + D + o], [x0 - o, Hb, z0 + D + o], [cx, yR, z0 + D + o], col);
      }
      const roof = new THREE.Mesh(rg.build(), this.mat(b.roof, { map: this.tex('rooftile'), side: THREE.DoubleSide })); roof.castShadow = true; roof.receiveShadow = true; Gr.add(roof);
      // било, улуци и водосточни тръби
      const ridge = this.part(Gr, this.GEO.cyl, b.roof, cx, yR + 0.03, cz, 0.22, (W >= D ? W : D) + o * 1.6, 0.22);
      if (W >= D) ridge.rotation.z = Math.PI / 2; else ridge.rotation.x = Math.PI / 2;
      const gut = (x, z, alongX) => { const g2 = this.part(Gr, this.GEO.cyl, '#6b7280', x, Hb - 0.06, z, 0.17, (alongX ? W : D) + o * 1.7, 0.17); if (alongX) g2.rotation.z = Math.PI / 2; else g2.rotation.x = Math.PI / 2; };
      if (W >= D) { gut(cx, z0 + D + o, true); gut(cx, z0 - o, true); } else { gut(x0 + W + o, cz, false); gut(x0 - o, cz, false); }
      for (const px of [x0 + 0.25, x0 + W - 0.25]) this.part(Gr, this.GEO.cyl, '#7d868f', px, Hb / 2, z0 + D + 0.14, 0.13, Hb, 0.13);
      // комин с капачка и капандура
      if (b.w > 6 && hash2(b.x, b.y) > 0.3) { const chx = x0 + W * 0.22, chz = z0 + D * 0.34; this.part(Gr, this.GEO.box, '#9a6a58', chx, Hb + Rh * 0.6 + 0.45, chz, 0.85, 1.5, 0.85); this.part(Gr, this.GEO.box, '#6b6256', chx, Hb + Rh * 0.6 + 1.24, chz, 1.05, 0.14, 1.05); this.part(Gr, this.GEO.cyl, '#7a4a3a', chx, Hb + Rh * 0.6 + 1.45, chz, 0.42, 0.34, 0.42); }
      if (W >= D && b.w >= 10) { const dx2 = x0 + W * 0.68, dz2 = z0 + D * 0.78, dy = Hb + Rh * 0.34; this.part(Gr, this.GEO.box, b.wall, dx2, dy, dz2, 1.25, 1.15, 1.0); const dr = this.part(Gr, this.GEO.cone, b.roof, dx2, dy + 0.78, dz2, 1.75, 0.55, 1.5); dr.rotation.y = Math.PI / 4; glass.quadV([dx2 - 0.34, dy - 0.34, dz2 + 0.52], [dx2 + 0.34, dy - 0.34, dz2 + 0.52], [dx2 + 0.34, dy + 0.34, dz2 + 0.52], [dx2 - 0.34, dy + 0.34, dz2 + 0.52], [0.6, 0.8, 0.95]); }
    }
    // прозорци с рамки, кръстачки и первази — всичко в две сляти геометрии (glass + trim)
    const floors = big ? [2.0, 4.7, 7.15] : [2.05, 4.95], ww = 1.15, wh = 1.35;
    const frameC = [0.94, 0.92, 0.87];
    const quad = (geo, side, u, y, w2, h2, off, c2) => {
      if (side === 'S') geo.quadV([u - w2 / 2, y - h2 / 2, z0 + D + off], [u + w2 / 2, y - h2 / 2, z0 + D + off], [u + w2 / 2, y + h2 / 2, z0 + D + off], [u - w2 / 2, y + h2 / 2, z0 + D + off], c2);
      else if (side === 'N') geo.quadV([u + w2 / 2, y - h2 / 2, z0 - off], [u - w2 / 2, y - h2 / 2, z0 - off], [u - w2 / 2, y + h2 / 2, z0 - off], [u + w2 / 2, y + h2 / 2, z0 - off], c2);
      else if (side === 'E') geo.quadV([x0 + W + off, y - h2 / 2, u + w2 / 2], [x0 + W + off, y - h2 / 2, u - w2 / 2], [x0 + W + off, y + h2 / 2, u - w2 / 2], [x0 + W + off, y + h2 / 2, u + w2 / 2], c2);
      else geo.quadV([x0 - off, y - h2 / 2, u - w2 / 2], [x0 - off, y - h2 / 2, u + w2 / 2], [x0 - off, y + h2 / 2, u + w2 / 2], [x0 - off, y + h2 / 2, u - w2 / 2], c2);
    };
    const winCols = [[0.62, 0.82, 0.98], [0.45, 0.62, 0.8], [0.92, 0.86, 0.72], [0.38, 0.5, 0.64]];
    const face = (side, from, to) => {
      for (let u = from + S * 0.9; u < to - S * 0.4; u += S * 1.55) for (const fy of floors) {
        if (side === 'S' && shop && fy < 3) continue; // витрина вместо прозорци
        const hv = hash2(Math.round(u * 3), Math.round(fy * 7) + b.x);
        quad(trim, side, u, fy, ww + 0.22, wh + 0.22, 0.03, frameC);
        quad(glass, side, u, fy, ww, wh, 0.055, winCols[Math.floor(hv * 4) % 4]);
        quad(trim, side, u, fy, 0.07, wh, 0.07, frameC); quad(trim, side, u, fy + wh * 0.18, ww, 0.07, 0.07, frameC);
        quad(trim, side, u, fy - wh / 2 - 0.16, ww + 0.34, 0.11, 0.09, [0.85, 0.82, 0.76]);
        if (side === 'S' && fy > 3 && hv > 0.78) tbox('#c3cad1', u + ww * 0.55, fy - wh / 2 - 0.42, z0 + D + 0.22, 0.78, 0.55, 0.34); // климатик
        if (side === 'S' && fy > 3 && hv < 0.16) { this.part(Gr, this.GEO.box, '#8a5a3a', u, fy - wh / 2 - 0.3, z0 + D + 0.2, ww + 0.15, 0.24, 0.3); this.part(Gr, this.GEO.ico, '#4a7a3f', u, fy - wh / 2 - 0.12, z0 + D + 0.2, ww, 0.34, 0.3); } // сандъче с цветя
      }
    };
    face('S', x0, x0 + W); face('N', x0, x0 + W); face('E', z0, z0 + D); face('W', z0, z0 + D);
    const doorCols = doors.filter(d => d.ty === b.y + b.h - 1 && d.tx >= b.x && d.tx < b.x + b.w);
    const doorX = doorCols.map(d => d.tx);
    if (shop) {
      const awTex = b.sign.includes('ЦЕХ') ? 'awningO' : /БИСТРО|БЕНЗИНО|ОРЪЖИЯ|МАГАЗИН/.test(b.sign) ? 'awning' : 'awningG';
      const aw = new THREE.Mesh(this.GEO.box, new THREE.MeshLambertMaterial({ map: this.tex(awTex) })); aw.scale.set(W - 0.6, 0.1, 1.6); aw.position.set(cx, 3.12, z0 + D + 0.72); aw.rotation.x = 0.3; aw.castShadow = true; Gr.add(aw);
      const val = new THREE.Mesh(this.GEO.box, aw.material); val.scale.set(W - 0.6, 0.34, 0.05); val.position.set(cx, 2.82, z0 + D + 1.46); Gr.add(val);
      for (const px of [x0 + 0.7, x0 + W - 0.7]) { const rod = this.part(Gr, this.GEO.cyl, '#4a525c', px, 2.55, z0 + D + 0.75, 0.06, 1.7, 0.06); rod.rotation.x = 0.65; }
      for (let tx = b.x; tx < b.x + b.w; tx++) {
        if (doorX.includes(tx)) continue;
        const px = tx * S + S / 2;
        quad(trim, 'S', px, 1.5, S - 0.24, 2.62, 0.035, [0.3, 0.32, 0.36]);
        quad(glass, 'S', px, 1.56, S - 0.44, 2.34, 0.06, [0.72, 0.88, 0.98]);
        quad(trim, 'S', px, 2.42, S - 0.44, 0.08, 0.08, [0.3, 0.32, 0.36]);
        quad(trim, 'S', px, 0.24, S - 0.44, 0.34, 0.08, [0.42, 0.4, 0.38]);
      }
    }
    if (b.sign) {
      const w2 = Math.min(W - 1, b.sign.length * 0.46 + 1.0), tex = this.textTex(b.sign, { bg: '#2c241c', fg: '#ecd9a8', border: 'rgba(216,194,140,.8)', w: 1024, h: 96, radius: 14 });
      const sy = shop ? 4.3 : Hb - 1.05;
      tbox('#241c14', cx, sy, z0 + D + 0.1, w2 + 0.25, w2 * 96 / 1024 + 0.22, 0.16);
      const sg = new THREE.Mesh(this.GEO.plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true })); sg.scale.set(w2, w2 * 96 / 1024, 1); sg.position.set(cx, sy, z0 + D + 0.2); Gr.add(sg);
    }
    for (const d of doorCols) {
      const dx = d.tx * S + S / 2; const col2 = d.ch === 'U' ? '#7e3a32' : (d.ch === 'u' || d.ch === 'X') ? '#4b5563' : '#5a3d22';
      tbox(trimCol, dx, 1.32, z0 + D + 0.04, 1.62, 2.72, 0.1); // каса
      tbox(col2, dx, 1.24, z0 + D + 0.09, 1.34, 2.48, 0.12);
      if (d.ch === 'X' || d.ch === 'u') { for (let i = 0; i < 5; i++) tbox('#39414b', dx, 0.45 + i * 0.44, z0 + D + 0.16, 1.3, 0.07, 0.03); }
      else {
        const dg = new THREE.Mesh(this.GEO.box, this.glassMat()); dg.scale.set(0.72, 0.85, 0.04); dg.position.set(dx, 1.78, z0 + D + 0.16); Gr.add(dg);
        tbox(col2, dx, 0.62, z0 + D + 0.16, 0.95, 0.85, 0.03);
        const knob = this.part(Gr, this.GEO.sph, '#c8a24d', dx + 0.48, 1.18, z0 + D + 0.2, 0.11, 0.11, 0.11); knob.material = this.pmat('#c8a24d', { shininess: 90, specular: '#fff2cc' });
      }
      const step = new THREE.Mesh(this.GEO.box, this.mat('#ffffff', { map: this.tex('concrete') })); step.scale.set(2.1, 0.16, 0.95); step.position.set(dx, 0.08, z0 + D + 0.55); step.receiveShadow = true; Gr.add(step);
      if (!shop) { const can = this.part(Gr, this.GEO.box, b.roof, dx, 2.86, z0 + D + 0.55, 2.2, 0.12, 1.15); can.rotation.x = 0.22; }
      if (d.ch === 'u') { const hz = new THREE.Mesh(this.GEO.box, new THREE.MeshLambertMaterial({ map: this.tex('hazard') })); hz.scale.set(3.2, 0.25, 0.25); hz.position.set(dx, 1.0, z0 + D + 1.6); Gr.add(hz); this.part(Gr, this.GEO.box, '#334155', dx - 1.6, 0.6, z0 + D + 1.6, 0.2, 1.2, 0.2); this.part(Gr, this.GEO.box, '#334155', dx + 1.6, 0.6, z0 + D + 1.6, 0.2, 1.2, 0.2); }
    }
  },
  addFountain(Gr) {
    const x = 31.5 * this.S, z = 65.5 * this.S;
    const stone = this.mat('#aeb8c2', { map: this.tex('concrete') });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 0.62, 22), stone); basin.position.set(x, 0.24, z); basin.castShadow = true; basin.receiveShadow = true; Gr.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.14, 9, 28), stone); rim.rotation.x = Math.PI / 2; rim.position.set(x, 0.57, z); rim.castShadow = true; Gr.add(rim);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.12, 0.1, 22), new THREE.MeshPhongMaterial({ color: '#6fb8d8', shininess: 120, specular: '#eaf7ff', transparent: true, opacity: 0.88 })); w.position.set(x, 0.5, z); Gr.add(w);
    this.part(Gr, this.GEO.cyl, '#c3ccd5', x, 0.95, z, 0.55, 1.0, 0.55);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.45, 0.34, 18), stone); bowl.position.set(x, 1.55, z); bowl.castShadow = true; Gr.add(bowl);
    const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.07, 18), w.material); w2.position.set(x, 1.72, z); Gr.add(w2);
    this.part(Gr, this.GEO.cyl, '#c3ccd5', x, 1.95, z, 0.3, 0.55, 0.3); this.part(Gr, this.GEO.sph, '#d7dee6', x, 2.38, z, 0.42, 0.42, 0.42);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.75, 8, 1, true), new THREE.MeshPhongMaterial({ color: '#bfe6f5', transparent: true, opacity: 0.55, shininess: 100, side: THREE.DoubleSide, depthWrite: false })); jet.position.set(x, 2.75, z); Gr.add(jet);
  },
  addTrafficLights(Gr) {
    this._tlights = [];
    for (const [px, py, axis] of [[57.6, 39.6, 'x'], [62.4, 44.4, 'x'], [57.6, 44.4, 'y'], [62.4, 39.6, 'y']]) {
      const x = px * this.S, z = py * this.S; this.part(Gr, this.GEO.cyl, '#334155', x, 2.2, z, 0.12, 4.4, 0.12); this.part(Gr, this.GEO.box, '#111827', x, 4.1, z, 0.5, 1.3, 0.4);
      this.part(Gr, this.GEO.cyl, '#454d56', x, 0.25, z, 0.34, 0.5, 0.34); const mk = (y, c0) => { const mt = new THREE.MeshBasicMaterial({ color: c0 }); const s = new THREE.Mesh(this.GEO.sph, mt); s.scale.set(0.3, 0.3, 0.3); s.position.set(x, y, z + 0.22); Gr.add(s); const vis = this.part(Gr, this.GEO.box, '#111827', x, y + 0.19, z + 0.3, 0.42, 0.06, 0.34); vis.rotation.x = 0.35; return mt; };
      this._tlights.push({ axis, red: mk(4.55, '#5a1a1a'), yellow: mk(4.1, '#5a4a1a'), green: mk(3.65, '#1a4a2a') });
    }
  },

  // ---------- герои, животни, превозни средства ----------
  makeNpc(n) {
    const g = new THREE.Group(), GEO = this.GEO, part = (geo, c, x, y, z, sx, sy, sz, o) => this.part(g, geo, c, x, y, z, sx, sy, sz, o);
    const tall = n.kind !== 'kid', k = tall ? 1 : 0.7, H = tall ? 1.78 : 1.25;
    const skin = n.skin || '#ffd9b3'; let hair = n.hair || '#3b2a14';
    let body = '#38665e', pants = '#374151', cap = null, hat = false, bun = false, glasses = false, shades = false, apron = false, badge = false, bag = false, pack = false, hood = false;
    switch (n.kind) {
      case 'teacher': body = n.state === 'chase' ? '#a04a28' : '#5e4a7a'; pants = '#4a3a5a'; bun = true; glasses = true; break;
      case 'kid': body = n.color; pants = '#2b3a55'; break;
      case 'older': body = '#3a5a8c'; pack = true; break;
      case 'mom': body = '#a03a4e'; hair = '#5a2d0c'; bun = true; apron = true; break;
      case 'shady': body = '#374151'; hair = '#111'; hat = true; shades = true; break;
      case 'vendor': body = '#38665e'; apron = true; break;
      case 'police': body = n.state === 'chase' ? '#2c4a8c' : '#2a4478'; cap = '#0f172a'; badge = true; shades = true; pants = '#1f2937'; break;
      case 'dealer': body = '#292524'; hair = '#111'; hood = true; shades = true; break;
      case 'buyer': body = '#57534e'; shades = true; bag = true; break;
      case 'walker': body = n.color; cap = n.hat; bag = n.bag; break;
      case 'ivan': body = '#38665e'; cap = '#f59e0b'; apron = true; bag = true; break;
      case 'customs': body = '#334155'; cap = '#f59e0b'; badge = true; bag = true; break;
      case 'woodtrader': body = '#8a5a30'; hat = true; apron = true; break;
      case 'farmtrader': body = '#5d7434'; hat = true; apron = true; break;
      case 'huntbuyer': body = '#365314'; hat = true; apron = true; break;
    }
    const legLen = 0.80 * k, torsoH = 0.64 * k, headR = tall ? 0.165 : 0.195;
    const legs = [], arms = [];
    const shoe = n.kind === 'police' ? '#14171c' : n.kind === 'kid' ? '#e8e8e8' : '#3a2e24';
    for (const sgn of [-1, 1]) {
      const lg = new THREE.Group(); lg.position.set(0, legLen, sgn * 0.115 * (tall ? 1 : 1.1)); g.add(lg); legs.push(lg);
      this.part(lg, GEO.limb, pants, 0, -legLen * 0.27, 0, 0.21, legLen * 0.56, 0.21); // бедро
      this.part(lg, GEO.limb, pants, -0.01, -legLen * 0.78, 0, 0.16, legLen * 0.46, 0.16); // подбедрица
      this.part(lg, GEO.rbox, shoe, 0.055, -legLen + 0.045, 0, 0.29, 0.09, 0.15); // обувка с нос
      if (n.kind === 'kid') this.part(lg, GEO.box, '#e11d48', 0.055, -legLen + 0.1, 0, 0.29, 0.035, 0.155);
    }
    // таз + торс с рамене (елиптичен конус, не кутия)
    this.part(g, GEO.sph, pants, 0, legLen + 0.05, 0, 0.34, 0.26, 0.44);
    const torso = this.part(g, GEO.torso, body, 0, legLen + torsoH / 2 + 0.04, 0, 0.42 * (tall ? 1 : 1.12), torsoH, 0.58 * (tall ? 1 : 1.12));
    this.part(g, GEO.sph, body, 0, legLen + torsoH + 0.02, 0, 0.36, 0.22, 0.62); // рамене
    this.part(g, GEO.cyl, '#2c2c30', 0, legLen + 0.13, 0, 0.40, 0.07, 0.54); // колан
    if (n.kind === 'mom' || n.kind === 'teacher') { this.part(g, GEO.cone, body, 0, legLen + 0.1, 0, 0.66, 0.58, 0.66); } // пола: широка долу
    if (apron) { this.part(g, GEO.rbox, '#f6f2e8', 0.185, legLen + torsoH * 0.42, 0, 0.05, torsoH * 0.78, 0.4); this.part(g, GEO.box, '#e3dcc9', 0.21, legLen + torsoH * 0.22, 0.1, 0.02, 0.14, 0.16); }
    else if (n.kind === 'police') { this.part(g, GEO.box, '#f2c14e', 0.2, legLen + torsoH * 0.55, 0, 0.03, 0.07, 0.44); this.part(g, GEO.box, '#dbeafe', 0.2, legLen + torsoH * 0.78, 0, 0.03, 0.05, 0.44); }
    else if (!hood) { this.part(g, GEO.box, '#22252a', 0.205, legLen + torsoH * 0.55, 0, 0.015, torsoH * 0.7, 0.035); this.part(g, GEO.cyl, body, 0, legLen + torsoH + 0.1, 0, 0.3, 0.09, 0.42); } // цип + яка
    for (const sgn of [-1, 1]) {
      const ar = new THREE.Group(); ar.position.set(0, legLen + torsoH - 0.02, sgn * 0.315); ar.rotation.x = sgn * 0.1; g.add(ar); arms.push(ar);
      this.part(ar, GEO.sph, body, 0, 0, 0, 0.19, 0.19, 0.19); // рамо
      this.part(ar, GEO.limb, body, 0, -0.17 * k, 0, 0.165, 0.36 * k, 0.165); // ръкав
      const fore = new THREE.Group(); fore.position.set(0, -0.35 * k, 0); fore.rotation.z = -0.28; ar.add(fore); // лек лакът напред
      this.part(fore, GEO.limb, skin, 0, -0.13 * k, 0, 0.13, 0.28 * k, 0.13);
      this.part(fore, GEO.sph, skin, 0.01, -0.3 * k, 0, 0.13, 0.16, 0.13); // длан
    }
    const hy = legLen + torsoH + headR * 1.12;
    this.part(g, GEO.cyl, skin, 0, hy - headR * 1.05, 0, 0.15, 0.18, 0.15); // врат
    this.part(g, GEO.sph, skin, 0, hy, 0, headR * 1.86, headR * 2.05, headR * 1.78); // глава
    this.part(g, GEO.sph, skin, headR * 0.9, hy - headR * 0.12, 0, 0.07, 0.09, 0.07); // нос
    for (const zz of [-1, 1]) {
      this.part(g, GEO.sph, skin, -headR * 0.05, hy, zz * headR * 0.92, 0.07, 0.1, 0.05); // уши
      this.part(g, GEO.sph, '#1a1a2e', headR * 0.86, hy + headR * 0.16, zz * headR * 0.38, 0.035, 0.045, 0.035);
    }
    this.part(g, GEO.box, '#a85a4a', headR * 0.84, hy - headR * 0.48, 0, 0.02, 0.028, headR * 0.5); // уста
    if (hood) { this.part(g, GEO.sph, body, -headR * 0.34, hy + headR * 0.18, 0, headR * 2.25, headR * 2.3, headR * 2.25); this.part(g, GEO.torus, body, headR * 0.45, hy + headR * 0.1, 0, 0.62, 0.62, 0.62).rotation.y = Math.PI / 2; }
    else {
      this.part(g, GEO.sph, hair, -headR * 0.22, hy + headR * 0.34, 0, headR * 2.0, headR * 1.72, headR * 1.95); // коса отгоре/отзад
      if (bun || n.kind === 'mom' || n.kind === 'teacher') this.part(g, GEO.sph, hair, -headR * 0.95, hy + headR * 0.75, 0, headR * 0.95, headR * 0.95, headR * 0.95);
      if (n.kind === 'kid') this.part(g, GEO.sph, hair, headR * 0.25, hy + headR * 0.95, 0, headR * 0.8, headR * 0.55, headR * 0.8); // перчем
    }
    if (cap) { this.part(g, GEO.sph, cap, -headR * 0.08, hy + headR * 0.52, 0, headR * 2.05, headR * 1.25, headR * 2.05); const brim = this.part(g, GEO.cyl, cap, headR * 1.05, hy + headR * 0.42, 0, headR * 1.5, 0.035, headR * 1.7); brim.scale.x = headR * 1.7; if (n.kind === 'police') this.part(g, GEO.sph, '#f2c14e', headR * 0.72, hy + headR * 0.78, 0, 0.07, 0.07, 0.07); }
    if (hat) { this.part(g, GEO.cyl, '#2a2118', 0, hy + headR * 0.72, 0, headR * 3.3, 0.035, headR * 3.3); this.part(g, GEO.cyl, '#33291d', 0, hy + headR * 1.12, 0, headR * 1.75, headR * 0.95, headR * 1.75); this.part(g, GEO.cyl, '#8a5a33', 0, hy + headR * 0.78, 0, headR * 1.82, headR * 0.22, headR * 1.82); }
    if (glasses) { this.part(g, GEO.box, '#2c2c30', headR * 0.9, hy + headR * 0.16, 0, 0.02, 0.03, headR * 1.15); for (const zz of [-1, 1]) { const lens = new THREE.Mesh(GEO.cyl, this.glassMat()); lens.scale.set(0.11, 0.015, 0.11); lens.rotation.z = Math.PI / 2; lens.position.set(headR * 0.88, hy + headR * 0.16, zz * headR * 0.38); g.add(lens); } }
    if (shades) { const sh = new THREE.Mesh(GEO.rbox, this.pmat('#101216', { shininess: 110, specular: '#cfe8ff' })); sh.scale.set(0.05, 0.1, headR * 1.45); sh.position.set(headR * 0.86, hy + headR * 0.16, 0); g.add(sh); }
    if (badge) { const bd = this.part(g, GEO.sph, '#f2c14e', 0.21, legLen + torsoH * 0.86, 0.13, 0.05, 0.09, 0.09); bd.material = this.pmat('#f2c14e', { shininess: 90, specular: '#fff2cc' }); }
    if (bag) { this.part(g, GEO.rbox, '#8a5a33', -0.02, legLen + torsoH * 0.34, 0.36, 0.24, 0.34, 0.14); const strap = this.part(g, GEO.box, '#6b4426', 0.1, legLen + torsoH * 0.72, 0.2, 0.03, 0.5, 0.05); strap.rotation.x = 0.6; }
    if (pack) { this.part(g, GEO.rbox, '#e8890c', -0.27, legLen + torsoH * 0.52, 0, 0.2, 0.48, 0.4); this.part(g, GEO.rbox, '#2563eb', -0.3, legLen + torsoH * 0.3, 0, 0.14, 0.22, 0.3); for (const zz of [-1, 1]) this.part(g, GEO.box, '#b45309', 0.16, legLen + torsoH * 0.68, zz * 0.16, 0.04, 0.34, 0.07); }
    const lb = new THREE.Sprite(this.labelMat(n.name)); lb.scale.set(1.9, 0.475, 1); lb.position.y = H + 0.45; g.add(lb);
    g.userData = { legs, arms, h: H, kind: n.kind, label: lb, bub: null, bubKey: null, siren: null };
    return g;
  },
  makeAnimal(a) {
    const g = new THREE.Group(), GEO = this.GEO, part = (geo, c, x, y, z, sx, sy, sz) => this.part(g, geo, c, x, y, z, sx, sy, sz);
    const baby = !Economy.isAdult(a), bs = baby ? 0.62 : 1, col = { goat: '#f1ebdd', chicken: '#ffffff', sheep: '#f6f1e6', pig: '#f4a3b8', alpaca: '#f5efe3', cow: '#ffffff' }[a.type] || '#ffffff';
    const legs = []; const leg = (x, z, h, c, hoof) => { const lg = new THREE.Group(); lg.position.set(x, h, z); this.part(lg, GEO.limb, c, 0, -h / 2, 0, 0.13, h, 0.13); if (hoof) this.part(lg, GEO.rbox, hoof, 0.03, -h + 0.035, 0, 0.17, 0.07, 0.13); g.add(lg); legs.push(lg); };
    const eyes = (x, y, dz, r) => { for (const zz of [-1, 1]) part(GEO.sph, '#1c1a17', x, y, zz * dz, r, r, r); };
    if (a.type === 'chicken') {
      part(GEO.sph, col, 0, 0.4, 0, 0.54, 0.44, 0.4); // тяло
      for (const zz of [-1, 1]) { const w = part(GEO.sph, '#ece4d2', -0.04, 0.42, zz * 0.19, 0.38, 0.26, 0.1); w.rotation.x = zz * 0.25; } // крила
      for (let i = -1; i <= 1; i++) { const t = part(GEO.cone, '#e2d8c2', -0.3, 0.58, i * 0.09, 0.13, 0.34, 0.13); t.rotation.z = 0.85; t.rotation.x = i * 0.3; } // опашка
      part(GEO.cyl, col, 0.24, 0.56, 0, 0.17, 0.24, 0.17); // врат
      part(GEO.sph, col, 0.3, 0.72, 0, 0.27, 0.27, 0.25); // глава
      for (let i = 0; i < 3; i++) part(GEO.sph, '#e11d48', 0.22 + i * 0.08, 0.88, 0, 0.09, 0.11, 0.05); // гребен
      part(GEO.sph, '#e11d48', 0.4, 0.6, 0, 0.08, 0.13, 0.06); // брадичка
      const beak = part(GEO.cone, '#f59e0b', 0.47, 0.72, 0, 0.11, 0.2, 0.11); beak.rotation.z = -Math.PI / 2;
      eyes(0.38, 0.76, 0.1, 0.04);
      leg(-0.05, -0.08, 0.22, '#e8930c'); leg(-0.05, 0.08, 0.22, '#e8930c');
    } else {
      const L = { goat: 0.98, sheep: 1.02, pig: 1.12, alpaca: 1.0, cow: 1.5 }[a.type], Hh = { goat: 0.5, sheep: 0.6, pig: 0.54, alpaca: 0.52, cow: 0.78 }[a.type], legH = { goat: 0.52, sheep: 0.44, pig: 0.36, alpaca: 0.62, cow: 0.62 }[a.type];
      const legC = { goat: '#c9b79c', sheep: '#4a4238', pig: '#e88aa0', alpaca: '#e8e1d3', cow: '#e8e2d4' }[a.type];
      const by = legH + Hh / 2;
      part(GEO.sph, col, 0, by, 0, L, Hh, Hh * 0.88); // тяло
      part(GEO.sph, col, L * 0.34, by + Hh * 0.08, 0, Hh * 0.85, Hh * 0.92, Hh * 0.8); // гърди
      for (const [lx, lz] of [[L * 0.36, -Hh * 0.3], [L * 0.36, Hh * 0.3], [-L * 0.36, -Hh * 0.3], [-L * 0.36, Hh * 0.3]]) leg(lx, lz, legH, legC, a.type === 'pig' ? null : '#4a3a2a');
      const hx = L * 0.52 + 0.1, hy = legH + Hh * 0.92;
      if (a.type === 'sheep') { // вълна на топки
        for (const [ox, oy, oz, os] of [[-0.3, 0.16, 0, 0.62], [0.02, 0.24, 0.1, 0.68], [0.3, 0.14, -0.08, 0.56], [-0.08, 0.05, 0.24, 0.52], [-0.12, 0.05, -0.24, 0.52]])
          part(GEO.ico, '#faf5ea', ox, by + oy, oz, os, os * 0.82, os);
      }
      if (a.type === 'cow') { // петна, виме
        for (const [ox, oy, oz, os] of [[-0.28, 0.08, 0.3, 0.5], [0.22, 0.14, -0.3, 0.44], [-0.05, 0.26, 0.12, 0.4]])
          part(GEO.sph, '#33302c', ox, by + oy, oz, os, os * 0.72, os * 0.55);
        part(GEO.sph, '#f0b8c4', -L * 0.3, legH - 0.02, 0, 0.34, 0.3, 0.32);
      }
      if (a.type === 'alpaca') {
        const neck = part(GEO.limb, col, hx - 0.06, legH + Hh + 0.24, 0, 0.3, 0.72, 0.3); neck.rotation.z = -0.16;
        part(GEO.sph, col, hx + 0.08, legH + Hh + 0.66, 0, 0.36, 0.32, 0.3);
        part(GEO.sph, '#efe6d4', hx + 0.02, legH + Hh + 0.84, 0, 0.34, 0.24, 0.34); // перчем
        part(GEO.sph, '#e8dcc6', hx + 0.28, legH + Hh + 0.6, 0, 0.22, 0.18, 0.2); // муцуна
        for (const zz of [-1, 1]) { const e = part(GEO.cone, col, hx - 0.04, legH + Hh + 0.88, zz * 0.13, 0.1, 0.24, 0.1); e.rotation.x = zz * 0.25; }
        eyes(hx + 0.22, legH + Hh + 0.7, 0.13, 0.045);
      } else {
        const neck = part(GEO.limb, col, hx - 0.14, hy - 0.08, 0, 0.34, 0.5, 0.34); neck.rotation.z = -0.7;
        const headC = a.type === 'sheep' ? '#4a4238' : col;
        part(GEO.sph, headC, hx, hy, 0, 0.44, 0.4, 0.36); // глава
        if (a.type === 'goat') {
          part(GEO.sph, '#e6d9c0', hx + 0.2, hy - 0.1, 0, 0.26, 0.22, 0.2); // муцуна
          part(GEO.cone, '#d9c7a8', hx + 0.16, hy - 0.34, 0, 0.13, 0.3, 0.13).rotation.x = Math.PI; // брада
          for (const zz of [-1, 1]) { const horn = part(GEO.cone, '#a8895c', hx - 0.08, hy + 0.3, zz * 0.11, 0.09, 0.42, 0.09); horn.rotation.z = 0.55; horn.rotation.x = zz * 0.2;
            const ear = part(GEO.sph, col, hx - 0.05, hy + 0.08, zz * 0.24, 0.2, 0.09, 0.24); ear.rotation.x = zz * 0.5; }
          part(GEO.box, '#b07a45', hx - 0.28, hy - 0.22, 0, 0.1, 0.16, 0.3); // нашийник със звънче
          part(GEO.sph, '#f2c14e', hx - 0.22, hy - 0.34, 0, 0.09, 0.09, 0.09);
        }
        if (a.type === 'sheep') {
          part(GEO.ico, '#faf5ea', hx - 0.04, hy + 0.2, 0, 0.4, 0.3, 0.4);
          for (const zz of [-1, 1]) { const ear = part(GEO.sph, '#4a4238', hx - 0.04, hy + 0.05, zz * 0.24, 0.18, 0.08, 0.22); ear.rotation.x = zz * 0.6; }
        }
        if (a.type === 'pig') {
          const snout = part(GEO.cyl, '#e88aa0', hx + 0.24, hy - 0.04, 0, 0.24, 0.14, 0.24); snout.rotation.z = Math.PI / 2;
          for (const zz of [-1, 1]) { part(GEO.sph, '#c96a84', hx + 0.32, hy - 0.04, zz * 0.055, 0.045, 0.045, 0.045);
            const ear = part(GEO.cone, '#e88aa0', hx - 0.02, hy + 0.26, zz * 0.13, 0.16, 0.24, 0.08); ear.rotation.x = zz * 0.35; }
        }
        if (a.type === 'cow') {
          part(GEO.sph, '#f3c6c6', hx + 0.2, hy - 0.12, 0, 0.32, 0.26, 0.3); // муцуна
          for (const zz of [-1, 1]) { part(GEO.sph, '#b97a8a', hx + 0.34, hy - 0.14, zz * 0.08, 0.06, 0.05, 0.06);
            const horn = part(GEO.cone, '#e8d8b0', hx - 0.02, hy + 0.3, zz * 0.2, 0.09, 0.34, 0.09); horn.rotation.x = zz * 0.75;
            const ear = part(GEO.sph, col, hx - 0.06, hy + 0.1, zz * 0.27, 0.2, 0.09, 0.26); ear.rotation.x = zz * 0.45; }
          part(GEO.box, '#8a3a3a', hx - 0.3, hy - 0.26, 0, 0.1, 0.14, 0.34);
          part(GEO.sph, '#f2c14e', hx - 0.24, hy - 0.4, 0, 0.1, 0.12, 0.1); // хлопка
        }
        eyes(hx + 0.17, hy + 0.07, 0.15, 0.045);
      }
      // опашка по вид
      if (a.type === 'pig') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 12, Math.PI * 1.6), this.mat('#e88aa0')); t.position.set(-L * 0.52 - 0.06, by + Hh * 0.28, 0); t.rotation.y = Math.PI / 2; g.add(t); }
      else if (a.type === 'cow') { const t = part(GEO.limb, col, -L * 0.54, by - 0.12, 0, 0.09, 0.62, 0.09); t.rotation.z = 0.18; part(GEO.cone, '#33302c', -L * 0.6, by - 0.48, 0, 0.15, 0.3, 0.15).rotation.x = Math.PI; }
      else if (a.type === 'goat') { const t = part(GEO.cone, col, -L * 0.52, by + Hh * 0.34, 0, 0.14, 0.34, 0.14); t.rotation.z = -0.7; }
      else if (a.type === 'alpaca') part(GEO.sph, col, -L * 0.5, by + Hh * 0.3, 0, 0.2, 0.2, 0.2);
      else part(GEO.sph, '#faf5ea', -L * 0.52, by + Hh * 0.18, 0, 0.26, 0.26, 0.26);
    }
    g.scale.set(bs, bs, bs);
    const rd = this.sprite(g, '!', 0, 1.3 * bs, 0, 0.55, '#f2d16b'); rd.visible = false; const hu = this.sprite(g, 'глад', 0, 1.85 * bs, 0, 0.8, '#ff5050'); hu.visible = false;
    const lb = new THREE.Sprite(this.labelMat(a.name)); lb.scale.set(1.7, 0.425, 1); lb.position.y = 1.55 * bs; g.add(lb);
    g.userData = { legs, label: lb, ready: rd, hungry: hu };
    return g;
  },
  makePet(n) {
    const g = new THREE.Group(), GEO = this.GEO, part = (geo, c, x, y, z, sx, sy, sz) => this.part(g, geo, c, x, y, z, sx, sy, sz);
    const dog = n.petKind === 'dog', fur = dog ? '#a3703f' : '#7a828e', fur2 = dog ? '#7d5228' : '#565e68', belly = dog ? '#e8d2ae' : '#d8dde2';
    const legs = [];
    part(GEO.sph, fur, 0, 0.44, 0, 0.82, 0.42, 0.4); // тяло
    part(GEO.sph, belly, 0.05, 0.34, 0, 0.66, 0.3, 0.32);
    for (const [lx, lz] of [[0.3, -0.12], [0.3, 0.12], [-0.3, -0.12], [-0.3, 0.12]]) { part(GEO.limb, fur, lx, 0.17, lz, 0.13, 0.34, 0.13); part(GEO.sph, fur2, lx + 0.04, 0.045, lz, 0.16, 0.09, 0.13); }
    part(GEO.sph, fur, 0.46, 0.62, 0, 0.4, 0.38, 0.38); // глава
    part(GEO.sph, belly, 0.66, 0.54, 0, dog ? 0.3 : 0.22, 0.2, 0.24); // муцуна
    part(GEO.sph, dog ? '#2a2118' : '#c96a84', dog ? 0.8 : 0.76, 0.58, 0, 0.09, 0.08, 0.09); // нос
    for (const zz of [-1, 1]) {
      part(GEO.sph, '#1c1a17', 0.62, 0.7, zz * 0.12, 0.055, 0.065, 0.055); // очи
      if (dog) { const ear = part(GEO.sph, fur2, 0.36, 0.66, zz * 0.2, 0.2, 0.34, 0.1); ear.rotation.x = zz * 0.35; }
      else { const ear = part(GEO.cone, fur2, 0.38, 0.88, zz * 0.13, 0.16, 0.26, 0.1); ear.rotation.x = zz * 0.18; part(GEO.cone, '#e8a3b4', 0.42, 0.86, zz * 0.13, 0.09, 0.16, 0.05); }
    }
    if (!dog) for (const zz of [-1, 1]) part(GEO.box, '#e8e8e8', 0.72, 0.52, zz * 0.16, 0.02, 0.015, 0.22); // мустаци
    const collar = part(GEO.cyl, dog ? '#e11d48' : '#f2c14e', 0.3, 0.56, 0, 0.42, 0.09, 0.42); collar.rotation.z = 0.5;
    part(GEO.sph, '#f2c14e', 0.44, 0.4, 0, 0.08, 0.08, 0.08);
    if (dog) { const t = part(GEO.limb, fur2, -0.48, 0.62, 0, 0.11, 0.42, 0.11); t.rotation.z = 0.85; }
    else { const t = part(GEO.limb, fur2, -0.46, 0.66, 0, 0.09, 0.55, 0.09); t.rotation.z = 0.45; part(GEO.sph, fur2, -0.58, 0.92, 0, 0.11, 0.11, 0.11); }
    const lb = new THREE.Sprite(this.labelMat(n.name)); lb.scale.set(1.5, 0.375, 1); lb.position.y = 1.15; g.add(lb);
    g.userData = { kind: 'pet', label: lb }; // без legs: updateEntities очаква arms при legs
    return g;
  },
  // леки превозни средства (скутер/мотор/мотоциклет/мопед)
  makeMoto(type, colOverride, driven) {
    const g = new THREE.Group(), GEO = this.GEO;
    const big = type === 'motorcycle' || type === 'motor';
    const col = colOverride || (big ? '#1f2937' : '#e11d63');
    const wr = big ? 0.33 : 0.27, wx = big ? 0.78 : 0.68;
    const wheels = [this.makeWheel(g, -wx, wr, 0, wr * 2, 0.15, '#d7dee6'), this.makeWheel(g, wx, wr, 0, wr * 2, 0.13, '#d7dee6')];
    for (const fx of [-wx, wx]) { const fen = this.paint(g, GEO.arch, col, fx, wr + 0.02, 0, wr * 2.25, wr * 2.25, 1.6); fen.rotation.z = fx > 0 ? -0.25 : 0.35; }
    if (big) {
      this.paint(g, GEO.sph, col, 0.18, 0.72, 0, 0.85, 0.42, 0.42, { shininess: 85 }); // резервоар
      this.part(g, GEO.rbox, '#1c1e24', -0.38, 0.78, 0, 0.72, 0.14, 0.34); // седалка
      const tail = this.paint(g, GEO.rbox, col, -0.78, 0.72, 0, 0.42, 0.2, 0.3); tail.rotation.z = 0.28;
      this.part(g, GEO.rbox, '#3a424c', -0.02, 0.42, 0, 0.62, 0.42, 0.4); // двигател
      this.part(g, GEO.box, '#22262c', -0.45, 0.36, -0.14, 0.7, 0.08, 0.06); this.part(g, GEO.box, '#22262c', -0.45, 0.36, 0.14, 0.7, 0.08, 0.06);
      const exh = this.paint(g, GEO.cyl, '#c7d0d8', -0.42, 0.34, 0.24, 0.15, 0.85, 0.15, { shininess: 95, specular: '#ffffff' }); exh.rotation.z = Math.PI / 2 - 0.1;
    } else {
      this.paint(g, GEO.rbox, col, -0.32, 0.52, 0, 0.95, 0.44, 0.44, { shininess: 80 }); // задна каросерия
      this.part(g, GEO.rbox, '#2a2d34', -0.3, 0.8, 0, 0.78, 0.14, 0.4);
      this.part(g, GEO.box, '#2a2d34', 0.18, 0.3, 0, 0.62, 0.07, 0.42); // под за крака
      const shield = this.paint(g, GEO.rbox, col, 0.52, 0.66, 0, 0.2, 0.78, 0.52, { shininess: 80 }); shield.rotation.z = -0.22; // преден щит
      this.part(g, GEO.rbox, '#374151', -0.82, 0.92, 0, 0.42, 0.36, 0.44); // куфар
    }
    const fork = this.paint(g, GEO.cyl, '#9aa5b1', wx - 0.14, 0.72, 0, 0.09, 0.95, 0.09, { shininess: 80 }); fork.rotation.z = 0.32;
    const bar = this.part(g, GEO.cyl, '#2c333c', wx - 0.3, 1.08, 0, 0.07, 0.72, 0.07); bar.rotation.x = Math.PI / 2;
    for (const zz of [-1, 1]) {
      this.part(g, GEO.cyl, '#14171c', wx - 0.3, 1.08, zz * 0.36, 0.09, 0.16, 0.09).rotation.x = Math.PI / 2; // ръкохватка
      const stalk = this.part(g, GEO.cyl, '#2c333c', wx - 0.32, 1.22, zz * 0.3, 0.035, 0.3, 0.035); stalk.rotation.x = zz * 0.35;
      const mir = new THREE.Mesh(GEO.cyl, this.pmat('#d9eef7', { shininess: 120, specular: '#ffffff' })); mir.scale.set(0.17, 0.03, 0.13); mir.rotation.z = Math.PI / 2; mir.position.set(wx - 0.36, 1.36, zz * 0.38); g.add(mir);
    }
    const hlLens = new THREE.Mesh(GEO.cyl, this.pmat('#fff3c4', { emissive: '#ffd977', emissiveIntensity: 0.75, shininess: 100 })); hlLens.scale.set(big ? 0.3 : 0.24, 0.1, big ? 0.3 : 0.24); hlLens.rotation.z = Math.PI / 2; hlLens.position.set(wx - 0.08, big ? 0.86 : 0.94, 0); g.add(hlLens);
    this.part(g, GEO.cyl, '#2c333c', wx - 0.16, big ? 0.86 : 0.94, 0, 0.34, 0.12, 0.34).rotation.z = Math.PI / 2;
    const tl = this.part(g, GEO.rbox, '#c2413a', big ? -0.98 : -0.84, big ? 0.78 : 0.62, 0, 0.09, 0.13, 0.24);
    this.part(g, GEO.box, '#f2f2f2', big ? -1.0 : -0.86, 0.5, 0, 0.03, 0.2, 0.34); // номер
    // ездач с каска (скрит, когато играчът кара — той е ездачът)
    const rider = new THREE.Group(); g.add(rider);
    const jacket = big ? '#23272f' : '#2563eb', rp = (geo, c, x, y, z, sx, sy, sz) => this.part(rider, geo, c, x, y, z, sx, sy, sz);
    const torso = rp(GEO.torso, jacket, -0.12, 1.12, 0, 0.42, 0.58, 0.52); torso.rotation.z = -0.32;
    rp(GEO.sph, jacket, -0.24, 0.86, 0, 0.36, 0.28, 0.46);
    for (const zz of [-1, 1]) {
      const thigh = rp(GEO.limb, '#2b3442', 0.02, 0.72, zz * 0.24, 0.19, 0.52, 0.19); thigh.rotation.z = 1.15;
      const shin = rp(GEO.limb, '#2b3442', 0.22, 0.44, zz * 0.26, 0.15, 0.44, 0.15); shin.rotation.z = 0.15;
      rp(GEO.rbox, '#1c1e24', 0.3, 0.24, zz * 0.26, 0.28, 0.09, 0.13);
      const arm = rp(GEO.limb, jacket, 0.14, 1.14, zz * 0.3, 0.16, 0.52, 0.16); arm.rotation.z = 0.95; arm.rotation.x = zz * 0.18;
      rp(GEO.sph, '#1c1e24', wx - 0.3, 1.08, zz * 0.36, 0.13, 0.13, 0.13); // ръкавица на кормилото
    }
    const helmet = new THREE.Mesh(GEO.sph, this.pmat(big ? '#f59e0b' : '#facc15', { shininess: 90, specular: '#ffffff' })); helmet.scale.set(0.4, 0.42, 0.4); helmet.position.set(0.02, 1.52, 0); helmet.castShadow = true; rider.add(helmet);
    const visor = new THREE.Mesh(GEO.rbox, this.glassMat()); visor.scale.set(0.16, 0.16, 0.32); visor.position.set(0.18, 1.54, 0); rider.add(visor);
    rp(GEO.box, '#ffffff', 0.0, 1.72, 0, 0.3, 0.05, 0.1);
    g.userData = { wheels, lights: { hl: [hlLens], tl: [tl, tl] }, cab: { x: 0, h: 0.6 }, moto: true, roof: null, rider: [rider], y0: 0.3, bodyH: 0.3 };
    return g;
  },
  makeCart(driven) {
    const g = new THREE.Group(), GEO = this.GEO, part = (c, x, y, z, sx, sy, sz) => this.part(g, GEO.box, c, x, y, z, sx, sy, sz);
    const wood = (x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(GEO.box, this.mat('#ffffff', { map: this.tex('wood') })); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    wood(-1.3, 0.78, 0, 2.3, 0.14, 1.7); // под
    for (const zz of [-1, 1]) for (let i = 0; i < 3; i++) wood(-1.3, 1.02 + i * 0.3, zz * 0.84, 2.3, 0.17, 0.07); // странични летви
    for (const zz of [-1, 1]) for (const px of [-2.38, -1.3, -0.22]) part('#6b4426', px, 1.25, zz * 0.84, 0.1, 0.95, 0.1);
    for (let i = 0; i < 3; i++) { wood(-2.42, 1.02 + i * 0.3, 0, 0.07, 0.17, 1.7); wood(-0.18, 1.02 + i * 0.3, 0, 0.07, 0.17, 1.7); }
    wood(-0.45, 1.28, 0, 0.5, 0.1, 1.5); const back = wood(-0.72, 1.58, 0, 0.09, 0.55, 1.5); back.rotation.z = 0.14; // седалка
    const axle = part('#3a3f46', -1.55, 0.62, 0, 0.1, 0.1, 2.0);
    const wheels = [];
    for (const wz of [-0.98, 0.98]) {
      const w = new THREE.Group(); w.position.set(-1.55, 0.62, wz); g.add(w); wheels.push(w);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 8, 24), this.mat('#2c2620')); tire.castShadow = true; w.add(tire);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 7, 22), this.mat('#8a5f36')); w.add(rim);
      for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(GEO.cyl, this.mat('#a87444')); sp.scale.set(0.055, 1.02, 0.055); sp.rotation.z = i * Math.PI / 6; w.add(sp); }
      const hub = new THREE.Mesh(GEO.cyl, this.mat('#5e3d22')); hub.scale.set(0.24, 0.16, 0.24); hub.rotation.x = Math.PI / 2; w.add(hub);
    }
    for (const zz of [-1, 1]) { const shaft = part('#6b4426', 0.55, 0.92, zz * 0.52, 2.3, 0.09, 0.09); shaft.rotation.z = 0.05; }
    const bob = new THREE.Group(); g.add(bob); g.userData.horse = bob;
    const hp = (geo, c, x, y, z, sx, sy, sz) => this.part(bob, geo, c, x, y, z, sx, sy, sz);
    const coat = '#7a4a2a', dark = '#4a2c12';
    hp(GEO.sph, coat, 1.62, 1.22, 0, 1.55, 0.68, 0.6); // тяло
    hp(GEO.sph, coat, 2.22, 1.26, 0, 0.62, 0.66, 0.58); hp(GEO.sph, coat, 1.0, 1.26, 0, 0.66, 0.68, 0.6); // гърди/круп
    const neck = hp(GEO.limb, coat, 2.52, 1.52, 0, 0.44, 0.85, 0.4); neck.rotation.z = -0.72;
    const head = hp(GEO.rbox, coat, 2.98, 1.78, 0, 0.78, 0.34, 0.34); head.rotation.z = -0.42;
    const muzzle = hp(GEO.rbox, '#8a5f3d', 3.3, 1.6, 0, 0.34, 0.26, 0.28); muzzle.rotation.z = -0.42;
    for (const zz of [-1, 1]) {
      hp(GEO.sph, '#2a1c10', 3.42, 1.56, zz * 0.09, 0.07, 0.06, 0.06); // ноздри
      hp(GEO.sph, '#17120c', 2.92, 1.88, zz * 0.18, 0.07, 0.07, 0.07); // очи
      const ear = hp(GEO.cone, coat, 2.68, 2.08, zz * 0.13, 0.13, 0.3, 0.1); ear.rotation.z = -0.25; ear.rotation.x = zz * 0.2;
      hp(GEO.box, dark, 2.94, 1.86, zz * 0.2, 0.2, 0.24, 0.03); // капаци за очи
    }
    for (let i = 0; i < 5; i++) { const mane = hp(GEO.box, dark, 2.28 + i * 0.13, 1.62 + i * 0.11, 0, 0.16, 0.42, 0.09); mane.rotation.z = -0.72; }
    hp(GEO.box, dark, 2.72, 2.02, 0, 0.24, 0.2, 0.16); // перчем
    for (const [lx, lz] of [[2.14, -0.2], [2.14, 0.2], [1.12, -0.2], [1.12, 0.2]]) {
      hp(GEO.limb, coat, lx, 0.72, lz, 0.2, 0.62, 0.2);
      hp(GEO.limb, '#6b4023', lx + 0.02, 0.28, lz, 0.14, 0.5, 0.14);
      hp(GEO.rbox, '#33241a', lx + 0.05, 0.05, lz, 0.22, 0.1, 0.16); // копито
    }
    const tail = hp(GEO.limb, dark, 0.72, 1.05, 0, 0.17, 0.85, 0.17); tail.rotation.z = 0.3;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 18), this.mat('#5e3d22')); collar.position.set(2.34, 1.34, 0); collar.rotation.y = Math.PI / 2; collar.rotation.x = 0.35; collar.castShadow = true; bob.add(collar);
    for (const zz of [-1, 1]) { const strap = hp(GEO.box, '#3a2a1a', 1.62, 1.24, zz * 0.32, 1.3, 0.09, 0.04); }
    hp(GEO.box, '#8a3a3a', 1.62, 1.58, 0, 0.85, 0.07, 0.66); // черга на гърба
    const logs = new THREE.Group(); logs.position.set(-1.55, 1.05, 0); g.add(logs); g.userData.logs = logs;
    g.userData = Object.assign(g.userData, { wheels, lights: null, cab: { x: -1.2, h: 1.0 }, cart: true, roof: null });
    return g;
  },
  makeVehicle(type, colOverride, driven) {
    if (type === 'horseCart') return this.makeCart(driven);
    if (type === 'scooter' || type === 'moped' || type === 'motorcycle' || type === 'motor') { const g = this.makeMoto(type, colOverride, driven); g.userData.rider.forEach(r => { r.visible = !driven; }); return g; }
    const g = new THREE.Group(), GEO = this.GEO;
    const part = (c, x, y, z, sx, sy, sz, o) => this.part(g, GEO.box, c, x, y, z, sx, sy, sz, o);
    const paint = (geo, c, x, y, z, sx, sy, sz, o) => this.paint(g, geo, c, x, y, z, sx, sy, sz, Object.assign({ shininess: 78, specular: '#cfe2ee' }, o || {}));
    const isVan = ['van', 'truck', 'minibus', 'bus', 'ambulance', 'firetruck'].includes(type);
    const L = { truck: 4.6, bus: 4.6, firetruck: 4.6, van: 4.1, minibus: 4.1, ambulance: 4.1, limousine: 4.3, suv: 3.7, jeep: 3.7, pickup: 3.7, estate: 3.6, sport: 3.5, cabrio: 3.5, retro: 3.4, hatch: 3.2 }[type] || 3.3;
    const W = isVan ? 2.0 : 1.8, bodyH = (type === 'sport' || type === 'cabrio') ? 0.45 : 0.55, y0 = 0.35;
    const col = colOverride || (type === 'taxi' ? '#f5c518' : type === 'policecar' || type === 'ambulance' ? '#f4f7fa' : type === 'firetruck' ? '#d92b20' : (type === 'van' || type === 'minibus' || type === 'bus') ? '#eef2f5' : '#c22430');
    const cab = { x: type === 'hatch' ? -0.75 : (type === 'estate' || type === 'suv' || type === 'jeep') ? -0.45 : type === 'pickup' ? 0.25 : -0.3,
      l: type === 'sport' ? 1.65 : type === 'pickup' ? 1.5 : (type === 'estate' || type === 'suv' || type === 'jeep' || type === 'limousine') ? 2.35 : isVan ? L * 0.55 : 2.0,
      h: isVan ? 0.95 : type === 'sport' || type === 'cabrio' ? 0.5 : 0.62, w: W - 0.34 };
    const wheels = [], wx = L / 2 - 0.78, wd = isVan || type === 'suv' || type === 'jeep' || type === 'pickup' ? 0.72 : 0.66;
    for (const [x, z] of [[wx, -W / 2 + 0.12], [wx, W / 2 - 0.12], [-wx, -W / 2 + 0.12], [-wx, W / 2 - 0.12]]) {
      wheels.push(this.makeWheel(g, x, wd / 2, z, wd, 0.26, type === 'retro' ? '#e8e0cc' : '#c7d0d8'));
      const arch = this.part(g, GEO.arch, '#1e2229', x, wd / 2 + 0.03, z + (z > 0 ? 0.14 : -0.14), wd * 1.28, wd * 1.28, 0.55);
    }
    const glassGroup = new THREE.Group(); g.add(glassGroup);
    const glassPart = (x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(GEO.rbox, this.glassMat()); m.scale.set(sx, sy, sz); m.position.set(x, y, z); glassGroup.add(m); return m; };
    let roof = null;
    if (isVan) {
      // долна каросерия + горна част с прозоречна лента, колонки и покрив
      paint(GEO.rbox, col, 0, y0 + bodyH / 2, 0, L, bodyH + 0.18, W);
      const topY = y0 + bodyH + cab.h;
      if (type === 'truck') {
        const cargo = paint(GEO.rbox, '#e6ebef', -L * 0.18, y0 + 0.85, 0, L * 0.6, 1.55, W - 0.12);
        for (let i = 0; i < 5; i++) part('#c3ccd4', -L * 0.44 + i * L * 0.13, y0 + 0.85, W / 2 - 0.04, 0.07, 1.45, 0.04);
        paint(GEO.rbox, col, L / 2 - 0.62, y0 + 0.78, 0, 1.25, 1.42, W - 0.24);
        glassPart(L / 2 - 0.28, y0 + 1.18, 0, 0.5, 0.55, W - 0.5).rotation.z = -0.18;
        roof = paint(GEO.rbox, col, L / 2 - 0.66, topY + 0.04, 0, 1.3, 0.12, W - 0.2);
      } else {
        const winY = y0 + bodyH + cab.h * 0.52;
        if (type === 'bus' || type === 'minibus') {
          for (const zz of [-1, 1]) for (let i = 0; i < 5; i++) glassPart(-L / 2 + 0.55 + i * (L - 1.1) / 5, winY, zz * (W / 2 - 0.02), (L - 1.1) / 5 - 0.16, cab.h * 0.62, 0.07);
          glassPart(L / 2 - 0.06, winY, 0, 0.08, cab.h * 0.66, W - 0.4);
          part('#1d4ed8', 0, y0 + 0.16, W / 2 + 0.01, L - 0.3, 0.16, 0.03); part('#1d4ed8', 0, y0 + 0.16, -W / 2 - 0.01, L - 0.3, 0.16, 0.03);
          glassPart(L / 2 - 0.55, y0 + 0.62, W / 2 - 0.02, 0.72, 1.25, 0.07); // врата
        } else {
          // бус/линейка/пожарна: кабина със стъкла + плътна задна част
          for (const zz of [-1, 1]) {
            paint(GEO.rbox, col, -L * 0.22, winY, zz * (W / 2 - 0.05), L * 0.52, cab.h * 0.92, 0.1);
            glassPart(L * 0.3, winY + 0.05, zz * (W / 2 - 0.02), L * 0.3, cab.h * 0.6, 0.07);
          }
          paint(GEO.rbox, col, -L / 2 + 0.06, winY, 0, 0.12, cab.h * 0.92, W - 0.1);
          glassPart(L / 2 - 0.22, winY + 0.03, 0, 0.55, cab.h * 0.68, W - 0.45).rotation.z = -0.22;
          if (type === 'ambulance') for (const zz of [-1, 1]) { part('#dc2626', -L * 0.22, winY, zz * (W / 2 + 0.02), 0.62, 0.2, 0.04); part('#dc2626', -L * 0.22, winY, zz * (W / 2 + 0.02), 0.2, 0.62, 0.04); part('#dc2626', 0, y0 + 0.18, zz * (W / 2 + 0.01), L - 0.3, 0.14, 0.03); }
          if (type === 'firetruck') { part('#e8edf1', 0, y0 + 0.18, W / 2 + 0.01, L - 0.3, 0.14, 0.03); part('#e8edf1', 0, y0 + 0.18, -W / 2 - 0.01, L - 0.3, 0.14, 0.03);
            for (const zz of [-1, 1]) part('#c7d0d8', -L * 0.2, topY + 0.22, zz * 0.32, L * 0.55, 0.07, 0.07);
            for (let i = 0; i < 7; i++) part('#c7d0d8', -L * 0.44 + i * L * 0.08, topY + 0.22, 0, 0.06, 0.06, 0.68); }
          if (type === 'van') for (const zz of [-1, 1]) part('#9fb4c4', -L * 0.22, winY - 0.1, zz * (W / 2 + 0.01), L * 0.4, 0.1, 0.03);
        }
        roof = paint(GEO.rbox, col, -0.05, topY + 0.05, 0, L - 0.25, 0.14, W - 0.16);
        for (const px of [-L / 2 + 0.18, L / 2 - 0.42]) for (const zz of [-1, 1]) paint(GEO.box, col, px, winY, zz * (W / 2 - 0.07), 0.14, cab.h, 0.14);
      }
    } else {
      // каросерия със страничен профил: скосен капак и багажник, заоблени ръбове
      const hoodY = type === 'sport' ? bodyH * 0.78 : bodyH * 0.92;
      const pts = [[-L / 2 + 0.1, 0], [-L / 2, bodyH * 0.62], [-L / 2 + 0.16, bodyH], [L / 2 - 1.0, bodyH], [L / 2 - 0.22, hoodY], [L / 2, bodyH * 0.44], [L / 2 - 0.12, 0]];
      const bodyMesh = new THREE.Mesh(this.profileGeo(type + '|' + L + '|' + bodyH, pts, W - 0.06), this.pmat(col, { shininess: 85, specular: '#d9ecf7' }));
      bodyMesh.position.y = y0; bodyMesh.castShadow = true; g.add(bodyMesh);
      part('#1e2229', 0, y0 - 0.02, 0, L - 0.5, 0.16, W - 0.3); // праг/шаси
      if (type === 'pickup') {
        for (const zz of [-1, 1]) paint(GEO.rbox, col, -L / 2 + 0.72, y0 + bodyH + 0.17, zz * (W / 2 - 0.09), 1.42, 0.36, 0.12);
        paint(GEO.rbox, col, -L / 2 + 0.08, y0 + bodyH + 0.17, 0, 0.12, 0.36, W - 0.1);
        part('#2a2d34', -L / 2 + 0.72, y0 + bodyH + 0.03, 0, 1.3, 0.06, W - 0.36);
        part('#a87444', -L / 2 + 0.55, y0 + bodyH + 0.22, -0.3, 0.7, 0.3, 0.45); part('#c98d4b', -L / 2 + 0.85, y0 + bodyH + 0.2, 0.35, 0.55, 0.26, 0.4);
      }
      if (type === 'cabrio') {
        const ws = glassPart(cab.x + cab.l / 2 - 0.18, y0 + bodyH + 0.24, 0, 0.5, 0.52, cab.w); ws.rotation.z = -0.5;
        roof = paint(GEO.rbox, '#2e2620', cab.x - cab.l / 2 + 0.28, y0 + bodyH + 0.12, 0, 0.62, 0.24, cab.w); // сгънат гюрук
      } else {
        const cpts = [[cab.x - cab.l / 2, 0], [cab.x - cab.l / 2 + (type === 'hatch' || type === 'estate' ? 0.16 : 0.42), cab.h], [cab.x + cab.l / 2 - 0.5, cab.h], [cab.x + cab.l / 2, 0]];
        const cabMesh = new THREE.Mesh(this.profileGeo('cab|' + type + '|' + cab.l + '|' + cab.h, cpts, cab.w), this.glassMat());
        cabMesh.position.y = y0 + bodyH - 0.03; glassGroup.add(cabMesh);
        roof = paint(GEO.rbox, type === 'taxi' ? '#1c1e24' : col, cab.x - 0.04, y0 + bodyH + cab.h + 0.02, 0, cab.l * 0.72, 0.09, cab.w * 0.96);
        // колонки A/B/C
        for (const zz of [-1, 1]) {
          const ap = paint(GEO.box, col, cab.x + cab.l / 2 - 0.26, y0 + bodyH + cab.h / 2, zz * (cab.w / 2 - 0.02), 0.09, cab.h * 1.18, 0.09); ap.rotation.z = 0.72;
          paint(GEO.box, '#1e2229', cab.x - 0.05, y0 + bodyH + cab.h / 2, zz * (cab.w / 2 - 0.01), 0.08, cab.h, 0.06);
          const cp = paint(GEO.box, col, cab.x - cab.l / 2 + 0.24, y0 + bodyH + cab.h / 2, zz * (cab.w / 2 - 0.02), 0.1, cab.h * 1.15, 0.09); cp.rotation.z = -0.6;
        }
        if (type === 'suv' || type === 'estate' || type === 'jeep') for (const zz of [-1, 1]) paint(GEO.cyl, '#2c333c', cab.x - 0.04, y0 + bodyH + cab.h + 0.13, zz * cab.w * 0.36, 0.06, cab.l * 0.66, 0.06).rotation.z = Math.PI / 2;
      }
    }
    // интериор: седалки, табло, волан (вижда се през стъклата и от първо лице)
    const interior = new THREE.Group(); g.add(interior);
    const ip = (geo, c, x, y, z, sx, sy, sz) => this.part(interior, geo, c, x, y, z, sx, sy, sz);
    if (!isVan || type === 'bus' || type === 'minibus') {
      const seatC = type === 'cabrio' ? '#7c4a2d' : '#343a44';
      for (const zz of [-0.42, 0.42]) { ip(GEO.rbox, seatC, cab.x - 0.05, y0 + bodyH - 0.04, zz, 0.55, 0.16, 0.56); const bk = ip(GEO.rbox, seatC, cab.x - 0.34, y0 + bodyH + 0.2, zz, 0.16, 0.54, 0.56); bk.rotation.z = 0.16; ip(GEO.rbox, seatC, cab.x - 0.42, y0 + bodyH + 0.52, zz, 0.13, 0.18, 0.3); }
      if (type !== 'pickup' && type !== 'cabrio' && type !== 'sport') { ip(GEO.rbox, seatC, cab.x - cab.l / 2 + 0.42, y0 + bodyH - 0.02, 0, 0.5, 0.18, 1.25); ip(GEO.rbox, seatC, cab.x - cab.l / 2 + 0.2, y0 + bodyH + 0.24, 0, 0.15, 0.52, 1.25); }
    }
    ip(GEO.rbox, '#262b33', cab.x + cab.l / 2 - 0.16, y0 + bodyH + 0.18, 0, 0.42, 0.28, cab.w + 0.12); // табло
    const wheel2 = new THREE.Mesh(GEO.torus, this.mat('#1c1e24')); wheel2.scale.set(0.55, 0.55, 0.55); wheel2.position.set(cab.x + cab.l / 2 - 0.52, y0 + bodyH + 0.24, -0.42); wheel2.rotation.y = Math.PI / 2; wheel2.rotation.x = 0.35; interior.add(wheel2);
    ip(GEO.box, '#3a424c', cab.x + 0.25, y0 + bodyH + 0.02, 0, 0.7, 0.2, 0.3); // конзола
    // брони, решетка, фарове, стопове, мигачи
    const bumpC = type === 'retro' ? '#d7dee6' : '#242a32';
    paint(GEO.rbox, bumpC, L / 2 - 0.02, y0 + 0.14, 0, 0.24, 0.3, W - 0.12, { shininess: 60 });
    paint(GEO.rbox, bumpC, -L / 2 + 0.02, y0 + 0.14, 0, 0.24, 0.3, W - 0.12, { shininess: 60 });
    part('#14181e', L / 2 + 0.03, y0 + bodyH * 0.58, 0, 0.08, bodyH * 0.5, W * 0.52); // решетка
    for (let i = 0; i < 3; i++) paint(GEO.box, '#aeb9c4', L / 2 + 0.08, y0 + bodyH * (0.42 + i * 0.16), 0, 0.03, 0.035, W * 0.48, { shininess: 100, specular: '#ffffff' });
    const hl = [], tl = [], blink = [];
    for (const zz of [-1, 1]) {
      part('#1c2129', L / 2 + 0.02, y0 + bodyH * 0.66, zz * (W / 2 - 0.34), 0.1, 0.24, 0.52);
      const lens = new THREE.Mesh(GEO.cyl, this.pmat('#fff3c4', { emissive: '#ffd977', emissiveIntensity: 0.65, shininess: 110, specular: '#ffffff' }));
      lens.scale.set(type === 'retro' ? 0.3 : 0.2, 0.08, type === 'retro' ? 0.3 : 0.44); lens.rotation.z = Math.PI / 2; lens.position.set(L / 2 + 0.08, y0 + bodyH * 0.66, zz * (W / 2 - 0.34)); g.add(lens); hl.push(lens);
      const tail = paint(GEO.rbox, '#c2413a', -L / 2 - 0.02, y0 + bodyH * 0.68, zz * (W / 2 - 0.34), 0.1, 0.2, 0.5, { emissive: '#7a1610', emissiveIntensity: 0.5 }); tl.push(tail);
      blink.push(part('#f59e0b', L / 2 + 0.04, y0 + bodyH * 0.4, zz * (W / 2 - 0.16), 0.08, 0.12, 0.2));
      // огледало
      part('#242a32', cab.x + cab.l / 2 - 0.12, y0 + bodyH + 0.34, zz * (W / 2 + 0.05), 0.07, 0.07, 0.2);
      paint(GEO.rbox, col, cab.x + cab.l / 2 - 0.14, y0 + bodyH + 0.42, zz * (W / 2 + 0.17), 0.12, 0.24, 0.2);
      const mir = new THREE.Mesh(GEO.box, this.pmat('#d9eef7', { shininess: 120, specular: '#ffffff' })); mir.scale.set(0.03, 0.19, 0.16); mir.position.set(cab.x + cab.l / 2 - 0.21, y0 + bodyH + 0.42, zz * (W / 2 + 0.17)); g.add(mir);
      // врати: контур + дръжки + лайсна
      if (!isVan) {
        part('#000000', cab.x + 0.42, y0 + bodyH * 0.55, zz * (W / 2 + 0.005), 0.035, bodyH * 0.82, 0.015).material = this.mat('#22262c');
        part('#22262c', cab.x - 0.62, y0 + bodyH * 0.55, zz * (W / 2 + 0.005), 0.035, bodyH * 0.82, 0.015);
        paint(GEO.rbox, '#d7dee6', cab.x + 0.22, y0 + bodyH * 0.88, zz * (W / 2 + 0.02), 0.26, 0.05, 0.04, { shininess: 100 });
        paint(GEO.rbox, '#d7dee6', cab.x - 0.82, y0 + bodyH * 0.88, zz * (W / 2 + 0.02), 0.26, 0.05, 0.04, { shininess: 100 });
      }
      part('#242a32', 0, y0 + 0.06, zz * (W / 2 - 0.02), L - 1.7, 0.14, 0.08); // праг
    }
    part('#f4f6f8', L / 2 + 0.11, y0 + 0.14, 0, 0.03, 0.2, 0.62); part('#f4f6f8', -L / 2 - 0.11, y0 + 0.14, 0, 0.03, 0.2, 0.62); // номера
    part('#2456a6', L / 2 + 0.125, y0 + 0.14, -0.26, 0.02, 0.2, 0.09);
    const exh = paint(GEO.cyl, '#8b98a5', -L / 2 - 0.05, 0.2, W / 2 - 0.42, 0.11, 0.3, 0.11, { shininess: 90 }); exh.rotation.z = Math.PI / 2;
    let siren = null;
    if (type === 'taxi') {
      paint(GEO.rbox, '#1c1e24', cab.x, y0 + bodyH + cab.h + 0.24, 0, 0.78, 0.3, 0.34);
      for (const zz of [-1, 1]) { const sg = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: this.textTex('ТАКСИ', { bg: '#f5c518', fg: '#1c1e24', w: 384, h: 128, radius: 20 }), transparent: true })); sg.scale.set(0.72, 0.24, 1); sg.position.set(cab.x, y0 + bodyH + cab.h + 0.24, zz * 0.18); if (zz < 0) sg.rotation.y = Math.PI; g.add(sg); }
      for (const zz of [-1, 1]) part('#1c1e24', 0, y0 + bodyH * 0.45, zz * (W / 2 + 0.01), L - 1.2, 0.14, 0.02);
    }
    if (type === 'policecar') {
      for (const zz of [-1, 1]) { part('#1d4ed8', 0, y0 + bodyH * 0.5, zz * (W / 2 + 0.01), L - 0.9, 0.24, 0.02);
        const sg = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: this.textTex('ПОЛИЦИЯ', { bg: 'rgba(29,78,216,0)', fg: '#ffffff', w: 512, h: 96, radius: 0 }), transparent: true })); sg.scale.set(1.5, 0.28, 1); sg.position.set(-0.1, y0 + bodyH * 0.5, zz * (W / 2 + 0.03)); if (zz < 0) sg.rotation.y = Math.PI; g.add(sg); }
      part('#1c1e24', cab.x, y0 + bodyH + cab.h + 0.14, 0, 0.42, 0.1, 1.05);
      siren = [paint(GEO.rbox, '#ff4040', cab.x, y0 + bodyH + cab.h + 0.26, -0.3, 0.36, 0.18, 0.44, { emissive: '#ff2020', emissiveIntensity: 1 }),
               paint(GEO.rbox, '#4f83ff', cab.x, y0 + bodyH + cab.h + 0.26, 0.3, 0.36, 0.18, 0.44, { emissive: '#2080ff', emissiveIntensity: 1 })];
    }
    if (type === 'ambulance' || type === 'firetruck') {
      part('#1c1e24', cab.x + 0.6, y0 + bodyH + cab.h + 0.16, 0, 0.4, 0.1, 1.0);
      siren = [paint(GEO.rbox, '#ff4040', cab.x + 0.6, y0 + bodyH + cab.h + 0.28, -0.28, 0.34, 0.18, 0.42, { emissive: '#ff2020', emissiveIntensity: 1 }),
               paint(GEO.rbox, '#4f83ff', cab.x + 0.6, y0 + bodyH + cab.h + 0.28, 0.28, 0.34, 0.18, 0.42, { emissive: '#2080ff', emissiveIntensity: 1 })];
    }
    if (type === 'ev') for (const zz of [-1, 1]) { const st = part('#0ea5e9', 0, y0 + 0.2, zz * (W / 2 + 0.01), L - 1.0, 0.07, 0.02); st.material = this.pmat('#0ea5e9', { emissive: '#0ea5e9', emissiveIntensity: 0.55 }); }
    if (type === 'sport') { for (const zz of [-1, 1]) paint(GEO.box, '#1c1e24', -L / 2 + 0.24, y0 + bodyH + 0.16, zz * 0.55, 0.09, 0.3, 0.09);
      paint(GEO.rbox, '#1c1e24', -L / 2 + 0.2, y0 + bodyH + 0.34, 0, 0.42, 0.07, W - 0.3); }
    if (type === 'jeep') { const spare = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.13, 9, 20), this.mat('#15181d')); spare.position.set(-L / 2 - 0.14, y0 + 0.55, 0); spare.rotation.y = Math.PI / 2; spare.castShadow = true; g.add(spare);
      paint(GEO.cyl, '#c7d0d8', -L / 2 - 0.16, y0 + 0.55, 0, 0.34, 0.1, 0.34).rotation.z = Math.PI / 2; }
    if (type === 'retro') for (const zz of [-1, 1]) paint(GEO.box, '#e8edf1', 0, y0 + bodyH * 0.62, zz * (W / 2 + 0.01), L - 1.1, 0.06, 0.02, { shininess: 110, specular: '#ffffff' });
    if (type === 'limousine') part('#14171c', cab.x - 0.55, y0 + bodyH + cab.h / 2, 0, 0.1, cab.h, cab.w + 0.04);
    interior.visible = type === 'cabrio';
    g.userData = { wheels, lights: { hl, tl }, blink, cab, roof, glassBox: glassGroup, interior, siren, y0, bodyH, vtype: type };
    return g;
  },
  updateVehicle(g, st, driven) {
    const U = g.userData; if (!st) return;
    const wa = st.wheel !== undefined ? st.wheel : (st.wheelAngle || 0);
    for (const w of U.wheels) { if (U.cart) w.rotation.z = -wa; else w.rotation.y = wa; } // каруцата: спицово колело в XY равнина
    const brk = !!(st.brake || st.braking);
    if (U.lights) {
      if (U.lights.tl) for (const t of U.lights.tl) if (t) t.material = brk ? this.pmat('#ff2222', { emissive: '#ff2222', emissiveIntensity: 1.4, shininess: 80 }) : this.pmat('#c2413a', { emissive: '#7a1610', emissiveIntensity: 0.5, shininess: 80 });
      if (U.lights.hl) { const m = this.pmat('#fff3c4', { emissive: '#ffd977', emissiveIntensity: st.gas ? 1.1 : 0.65, shininess: 110, specular: '#ffffff' }); U.lights.hl.forEach(h => { h.material = m; }); }
    }
    if (U.blink && st.blink !== undefined) { const on = st.blink && Math.floor(this.t * 2.4) % 2 === 0; for (const b of U.blink) b.visible = !!on || !st.blink; }
    if (U.interior) U.interior.visible = !!driven || U.vtype === 'cabrio';
    if (U.roof) U.roof.visible = !driven;
    if (U.glassBox) U.glassBox.visible = !driven;
    if (U.rider && driven) U.rider.forEach(r => { r.visible = false; });
    if (U.siren && (st.type === 'policecar' || st.type === 'ambulance' || st.type === 'firetruck')) { const ph = Math.floor(this.t * 5) % 2; U.siren[0].material = this.pmat(ph ? '#ff2020' : '#5a1a1a', ph ? { emissive: '#ff2020', emissiveIntensity: 1.7, shininess: 90 } : { shininess: 90 }); U.siren[1].material = this.pmat(ph ? '#4f83ff' : '#1a2a5a', ph ? { emissive: '#2080ff', emissiveIntensity: 1.7, shininess: 90 } : { shininess: 90 }); }
  },
  updateCartLogs(g) {
    const U = g.userData; if (!U.logs) return; const n = Math.min(6, Math.ceil((Save.data.forest.cartWood || 0) / 5));
    while (U.logs.children.length > n) U.logs.remove(U.logs.children[U.logs.children.length - 1]);
    while (U.logs.children.length < n) { const i = U.logs.children.length; const lg = this.part(U.logs, this.GEO.cyl, '#ffffff', (i % 3) * 0.34 - 0.34, Math.floor(i / 3) * 0.3, 0, 0.3, 1.45, 0.3); lg.material = this.mat('#ffffff', { map: this.tex('bark') }); lg.rotation.x = Math.PI / 2; }
  },
  makeToy(item) {
    const g = new THREE.Group(), GEO = this.GEO, part = (geo, c, x, y, z, sx, sy, sz) => this.part(g, geo, c, x, y, z, sx, sy, sz);
    switch (item) {
      case 'ball': { const b = new THREE.Mesh(GEO.sph, this.pmat('#ff5252', { shininess: 70 })); b.scale.set(0.4, 0.4, 0.4); b.position.y = 0.2; b.castShadow = true; g.add(b); const st = new THREE.Mesh(GEO.torus, this.mat('#ffffff')); st.scale.set(0.62, 0.62, 0.35); st.position.y = 0.2; st.rotation.x = Math.PI / 2.4; g.add(st); break; }
      case 'car': part(GEO.rbox, '#3b82f6', 0, 0.15, 0, 0.52, 0.16, 0.28); part(GEO.rbox, '#93c5fd', -0.05, 0.29, 0, 0.28, 0.15, 0.24); for (const [wx2, wz2] of [[0.17, -0.14], [0.17, 0.14], [-0.17, -0.14], [-0.17, 0.14]]) part(GEO.cyl, '#1c1e24', wx2, 0.07, wz2, 0.14, 0.05, 0.14).rotation.x = Math.PI / 2; break;
      case 'dino': part(GEO.sph, '#34c759', 0, 0.22, 0, 0.52, 0.34, 0.26); part(GEO.sph, '#34c759', 0.3, 0.44, 0, 0.24, 0.22, 0.22); part(GEO.cone, '#34c759', -0.34, 0.26, 0, 0.16, 0.4, 0.16).rotation.z = 1.2; for (let i = 0; i < 3; i++) part(GEO.cone, '#f2c14e', -0.14 + i * 0.16, 0.44, 0, 0.1, 0.16, 0.06); break;
      case 'plush': part(GEO.sph, '#c98d5a', 0, 0.25, 0, 0.4, 0.42, 0.34); part(GEO.sph, '#c98d5a', 0.18, 0.5, 0, 0.26, 0.24, 0.24); break;
      case 'blocks': for (let i = 0; i < 3; i++) part(GEO.box, ['#f59e0b', '#3b82f6', '#ef4444'][i], -0.15 + i * 0.15, 0.08 + (i === 2 ? 0.16 : 0), 0, 0.14, 0.16, 0.14); break;
      case 'duck': part(GEO.sph, '#ffd93b', 0, 0.16, 0, 0.42, 0.28, 0.32); part(GEO.sph, '#ffd93b', 0.2, 0.34, 0, 0.22, 0.22, 0.22); part(GEO.sph, '#f59e0b', 0.33, 0.32, 0, 0.14, 0.07, 0.14); break;
      case 'hoop': { const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 14), this.mat('#ec4899')); t.position.y = 0.26; g.add(t); break; }
      case 'bucket': part(GEO.cyl, '#fb923c', 0, 0.15, 0, 0.3, 0.3, 0.3); break;
      case 'robot': part(GEO.box, '#94a3b8', 0, 0.22, 0, 0.3, 0.3, 0.22); part(GEO.sph, '#22d3ee', 0.16, 0.28, -0.07, 0.06, 0.06, 0.06); part(GEO.sph, '#22d3ee', 0.16, 0.28, 0.07, 0.06, 0.06, 0.06); break;
      case 'puzzle': part(GEO.box, '#14b8a6', 0, 0.08, 0, 0.3, 0.12, 0.3); part(GEO.box, '#f59e0b', 0.1, 0.18, 0.1, 0.2, 0.12, 0.2); break;
      default: part(GEO.sph, '#fff', 0, 0.2, 0, 0.3, 0.3, 0.3);
    }
    g.userData = { spin: item === 'ball' || item === 'hoop' };
    return g;
  },
  makeGear() {
    const g = new THREE.Group(); const t = new THREE.Mesh(this.GEO.torus, this.mat('#facc15', { emissive: '#92600a', emissiveIntensity: 0.4 })); g.add(t);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const b = this.part(g, this.GEO.box, '#facc15', Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, 0.14, 0.14, 0.1); b.rotation.z = a; }
    return g;
  },
  makeMarker(key, color) {
    let g = this._markers[key]; if (g) return g;
    g = new THREE.Group(); const ring = new THREE.Mesh(this.GEO.ring, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 13; g.add(beam);
    this._fx.add(g); return this._markers[key] = g;
  },

  // ---------- динамични обекти (всеки кадър) ----------
  updateEntities(dt) {
    const D = this._dyn, S = this.S, now = ++this.frameNo, p = Game.player; if (!p) return;
    const px = p.x / TILE * S, pz = p.y / TILE * S, far2 = 95 * 95, lab2 = (25 * TILE) * (25 * TILE);
    for (const n of Game.npcs) {
      let g = n._r3;
      if (!g || g.userData.kind !== n.kind) { if (g) D.remove(g); g = n._r3 = (n.kind === 'pet') ? this.makePet(n) : this.makeNpc(n); D.add(g); }
      g._seen = now;
      const x = n.x / TILE * S, z = n.y / TILE * S, d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      g.visible = d2 < far2; if (!g.visible) continue;
      g.position.set(x, 0, z); g.rotation.y = -n.dir;
      const U = g.userData;
      if (U.legs) { const moving = n.state === 'walk' || n.state === 'patrol' || n.state === 'chase' || n.state === 'return'; const sw = moving ? Math.sin(n.bob * 2.2) * 0.55 : 0; U.legs[0].rotation.z = sw; U.legs[1].rotation.z = -sw; U.arms[0].rotation.z = -sw * 0.7; U.arms[1].rotation.z = sw * 0.7; }
      U.label.visible = d2 < lab2;
      let bub = null;
      if (n.kind === 'kid') bub = n.bub || '$'; else if (n.kind === 'older') bub = '🃏'; else if (n.kind === 'dealer') bub = '🌫️'; else if (n.kind === 'buyer') bub = '💸'; else if (n.kind === 'ivan') bub = n.bub || '🧑‍🌾'; else if (n.kind === 'customs') bub = '📦'; else if (n.kind === 'woodtrader') bub = '🪵'; else if (n.kind === 'farmtrader') bub = '🐐'; else if (n.kind === 'huntbuyer') bub = '🦌';
      if (n.kind === 'walker' && !Save.data.rain && d2 < (3.4 * TILE) * (3.4 * TILE) && Math.sin(this.t * 0.7 + n.bob) > 0.86) bub = '💬';
      if (bub) { if (!U.bub || U.bubKey !== bub) { if (U.bub) g.remove(U.bub); U.bub = this.sprite(g, bub, 0, U.h + 0.95, 0, 0.75); U.bubKey = bub; } U.bub.position.y = U.h + 0.95 + Math.sin(this.t * 3) * 0.06; U.bub.visible = d2 < (6 * TILE) * (6 * TILE); }
      else if (U.bub) { g.remove(U.bub); U.bub = null; U.bubKey = null; }
      if (n.kind === 'police' && n.state === 'chase') { if (!U.siren) U.siren = [this.sprite(g, '●', 0, U.h + 1.6, 0, 0.5, 'rgba(255,64,64,.95)'), this.sprite(g, '●', 0, U.h + 1.6, 0, 0.5, 'rgba(79,131,255,.95)')]; const ph = Math.floor(this.t * 6) % 2; U.siren[0].visible = ph === 0; U.siren[1].visible = ph === 1; }
      else if (U.siren) { U.siren.forEach(s => g.remove(s)); U.siren = null; }
    }
    for (const a of Game.animals) {
      let g = a._r3; if (!g) { g = a._r3 = this.makeAnimal(a); D.add(g); } g._seen = now;
      const x = a.x / TILE * S, z = a.y / TILE * S, d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      g.visible = d2 < far2; if (!g.visible) continue;
      g.position.set(x, Math.sin(a.bob) * 0.015, z); g.rotation.y = -a.dir;
      const U = g.userData, sw = a.state === 'walk' ? Math.sin(a.bob * 2) * 0.4 : 0; U.legs.forEach((l, i) => { l.rotation.z = i % 2 ? sw : -sw; });
      U.ready.visible = !!(a.ready && Economy.isAdult(a)); U.hungry.visible = a.hunger < 25; U.label.visible = d2 < lab2;
    }
    for (const c of Game.traffic) {
      let g = c._r3; if (!g) { g = c._r3 = this.makeVehicle(c.type, c.color); D.add(g); } g._seen = now;
      const x = c.x / TILE * S, z = c.y / TILE * S; g.visible = (x - px) * (x - px) + (z - pz) * (z - pz) < 130 * 130; g.position.set(x, 0, z); g.rotation.y = -c.vdir;
      this.updateVehicle(g, c);
    }
    const park = {}; for (const v of Game.vehiclesHere()) park[v.v] = v;
    for (const t of ['car', 'van', 'horseCart', 'scooter', 'motor']) {
      const v = park[t]; let g = this._parked[t];
      if (!v) { if (g) { g.visible = false; g._seen = now; } continue; }
      if (!g) { g = this.makeVehicle(t, Save.data.vehiclePaint && Save.data.vehiclePaint[t]); this._parked[t] = g; D.add(g); }
      g._seen = now; g.visible = true; g.position.set(v.x / TILE * S, 0, v.y / TILE * S); g.rotation.y = -(v.dir || 0);
      if (t === 'horseCart') this.updateCartLogs(g);
    }
    if (Game.driving) {
      if (this._lastDrive !== Game.driving) { if (this._driven) D.remove(this._driven); this._driven = this.makeVehicle(Game.driving, Save.data.vehiclePaint && Save.data.vehiclePaint[Game.driving], true); D.add(this._driven); this._lastDrive = Game.driving; }
      const g = this._driven; g._seen = now; g.visible = true; g.position.set(px, 0, pz); g.rotation.y = -p.dir; this.updateVehicle(g, p, true);
      if (Game.driving === 'horseCart') this.updateCartLogs(g);
    } else if (this._driven) { D.remove(this._driven); this._driven = null; this._lastDrive = null; }
    for (const t of Game.toys) {
      let g = t._r3; if (!g) { g = t._r3 = this.makeToy(t.item); D.add(g); } g._seen = now;
      g.visible = !t.taken && (t.x / TILE * S - px) ** 2 + (t.y / TILE * S - pz) ** 2 < 70 * 70; if (!g.visible) continue;
      g.position.set(t.x / TILE * S, 0.02 + Math.sin(this.t * 3 + t.x) * 0.03, t.y / TILE * S); if (g.userData.spin) g.rotation.y += dt * 1.2;
    }
    if (typeof COLLECTIBLES !== 'undefined' && Save.data.v51) for (const c of COLLECTIBLES) {
      if (c.map !== Game.mapId) continue; let g = this._gears[c.id]; if (!g) { g = this._gears[c.id] = this.makeGear(); D.add(g); } g._seen = now;
      g.visible = !Save.data.v51.collectibles[c.id]; g.position.set(c.x * S + S / 2, 0.65 + Math.sin(this.t * 2.6 + c.x) * 0.1, c.y * S + S / 2); g.rotation.y = this.t * 1.4; g.scale.setScalar(0.55);
    }
    for (let i = D.children.length - 1; i >= 0; i--) { const c = D.children[i]; if (c._seen !== now) D.remove(c); }
  },

  // ---------- ефекти: цел, полезрение, частици, маркери, дъжд ----------
  updateFx(dt) {
    const S = this.S, p = Game.player, T = TILE; const px = p.x / T * S, pz = p.y / T * S;
    const t = Game.target, tr = this._targetRing; let tx = null, tz = null;
    if (t) {
      if (t.type === 'npc') { tx = t.npc.x; tz = t.npc.y; } else if (t.type === 'animal') { tx = t.a.x; tz = t.a.y; } else if (t.type === 'vehicle') { tx = t.x; tz = t.y; } else if (t.type === 'toy') { tx = t.toy.x; tz = t.toy.y; } else if (t.type === 'tree') { tx = t.tx * T + 16; tz = t.ty * T + 16; } else { tx = t.tx * T + 16; tz = t.ty * T + 16; }
    }
    if (tx !== null) { tr.position.set(tx / T * S, 0.06, tz / T * S); tr.rotation.z = this.t * 0.8; const sc = t.type === 'vehicle' ? 1.7 : 1.0; tr.scale.set(sc, sc, sc); tr.visible = true; } else tr.visible = false;
    // полезрение
    const cg = this._cone.geometry, pos = cg.attributes.position.array, col = cg.attributes.color.array; let vi = 0;
    for (const n of Game.npcs) {
      if (n.kind !== 'teacher' && n.kind !== 'police') continue; if (dist(p.x, p.y, n.x, n.y) > 22 * T) continue;
      const range = (n.kind === 'police' ? 7 : 7.5) * T, half = 0.9, nx = n.x / T * S, nz = n.y / T * S;
      const c = n.state === 'chase' ? [1, 0.25, 0.25] : n.detection > 35 ? [1, 0.8, 0.2] : n.kind === 'police' ? [0.55, 0.7, 1] : [1, 0.9, 0.5];
      let prev = null;
      for (let a = -half; a <= half + 0.001; a += 0.15) {
        const ang = n.dir + a, ca = Math.cos(ang), sa = Math.sin(ang); let r = range;
        for (let tt = 16; tt < range; tt += 12) if (isSolid(Game.map, n.x + ca * tt, n.y + sa * tt)) { r = tt; break; }
        const cur = [nx + ca * r / T * S, nz + sa * r / T * S];
        if (prev && vi < 10 * 40) { pos[vi * 3] = nx; pos[vi * 3 + 1] = 0.05; pos[vi * 3 + 2] = nz; pos[(vi + 1) * 3] = prev[0]; pos[(vi + 1) * 3 + 1] = 0.05; pos[(vi + 1) * 3 + 2] = prev[1]; pos[(vi + 2) * 3] = cur[0]; pos[(vi + 2) * 3 + 1] = 0.05; pos[(vi + 2) * 3 + 2] = cur[1]; for (let k = 0; k < 3; k++) { col[(vi + k) * 3] = c[0]; col[(vi + k) * 3 + 1] = c[1]; col[(vi + k) * 3 + 2] = c[2]; } vi += 3; }
        prev = cur;
      }
    }
    cg.setDrawRange(0, vi); this._cone.visible = vi > 0; cg.attributes.position.needsUpdate = true; cg.attributes.color.needsUpdate = true;
    // частици
    const P = Game.particles, pp = this._pPos, pc = this._pCol; let n = 0;
    for (const q of P) { if (n >= 400) break; const i = n * 3; pp[i] = q.x / T * S; pp[i + 1] = 0.35 + Math.max(0, -q.vy) * 0.022; pp[i + 2] = q.y / T * S; const c = this._pcol(q.color); pc[i] = c[0]; pc[i + 1] = c[1]; pc[i + 2] = c[2]; n++; }
    for (let k = n; k < 400; k++) pp[k * 3 + 1] = -50;
    this._points.geometry.attributes.position.needsUpdate = true; this._points.geometry.attributes.color.needsUpdate = true;
    // маркери: tutorial + срещи
    const marks = [];
    if (typeof V52 !== 'undefined') { const tg = V52.target(); if (tg && tg.map === Game.mapId) marks.push(['tut', tg.x * S + S / 2, tg.y * S + S / 2, 0xffd24a]); }
    for (const m of Save.data.msgs.msgr) if (m.status === 'accepted' && m.map === Game.mapId) marks.push(['m' + m.id, m.place[0] * S + S / 2, m.place[1] * S + S / 2, 0xffb347]);
    if (typeof Sched !== 'undefined' && Game.mapId === 'town') for (const o of Sched.S().orders) if (o.status === 'accepted') marks.push(['sched' + o.id, o.spot.x * S + S / 2, o.spot.y * S + S / 2, 0x2dd4bf]);
    for (const k in this._markers) { const g = this._markers[k]; g.visible = false; }
    for (const [k, x, z, c] of marks) { const g = this.makeMarker(k, c); g.visible = true; g.position.set(x, 0, z); g.children[0].scale.setScalar(1 + Math.sin(this.t * 4) * 0.15); }
    // дъжд
    if (this._rain.visible) {
      const rp = this._rainPos;
      for (let i = 0; i < 500; i++) { const d = this._rainD[i]; d[1] -= dt * 9; if (d[1] < 0) { d[1] = 12 + Math.random() * 3; d[0] = rand(-18, 18); d[2] = rand(-18, 18); } const x = px + d[0], y = d[1], z = pz + d[2]; rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x - 0.08; rp[i * 6 + 4] = y + 0.45; rp[i * 6 + 5] = z + 0.04; }
      this._rain.geometry.attributes.position.needsUpdate = true;
    }
  },
  _pcol(c) {
    if (this._pc[c]) return this._pc[c]; let v = [1, 1, 1];
    if (c && c[0] === '#') v = [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
    else if (c && c.indexOf('rgb') === 0) { const m = c.match(/[\d.]+/g); if (m) v = [+m[0] / 255, +m[1] / 255, +m[2] / 255]; }
    return this._pc[c] = v;
  },

  // ---------- небе, светлина, камера ----------
  updateSky(dt) {
    const S = this.S, p = Game.player, T = TILE, px = p.x / T * S, pz = p.y / T * S, outdoor = Game.map.outdoor;
    const h = Game.clock / 60, weather = typeof V51 !== 'undefined' ? V51.weatherKind() : (Save.data.rain ? 'rain' : 'sunny'), rain = weather === 'rain', cloudy = weather === 'cloudy';
    const ang = (h - 6) / 14 * Math.PI, e = Math.sin(ang);
    const dayF = clamp(e * 2, 0, 1), duskF = clamp(1 - Math.abs(e) * 3, 0, 1), nightF = clamp(-e * 3, 0, 1);
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const DAY_T = [0.31, 0.61, 0.88], DAY_B = [0.79, 0.89, 0.95], DUSK_T = [0.29, 0.35, 0.54], DUSK_B = [0.94, 0.63, 0.38], NIGHT_T = [0.04, 0.06, 0.15], NIGHT_B = [0.10, 0.14, 0.25], GRAY = [0.6, 0.64, 0.69];
    let top = mix(mix(DUSK_T, DAY_T, dayF), NIGHT_T, nightF), bot = mix(mix(DUSK_B, DAY_B, dayF), NIGHT_B, nightF);
    if (cloudy || rain) { const k = rain ? 0.6 : 0.32; top = mix(top, GRAY, k); bot = mix(bot, GRAY, k); }
    if (outdoor) {
      this._sky.visible = this._sunSpr.visible = this._stars.visible = true;
      this._sky.position.set(px, 0, pz); this._stars.position.set(px, 0, pz);
      this._sky.material.uniforms.top.value.setRGB(top[0], top[1], top[2]); this._sky.material.uniforms.bottom.value.setRGB(bot[0], bot[1], bot[2]);
      this.scene.fog.color.setRGB(bot[0], bot[1], bot[2]);
      const q = Save.data.settings.quality; const base = q === 'low' ? 0.6 : 1;
      this.scene.fog.near = (rain ? 12 : cloudy ? 28 : nightF > 0.5 ? 22 : 40) * base; this.scene.fog.far = (rain ? 85 : cloudy ? 170 : nightF > 0.5 ? 130 : 230) * base;
      const sd = new THREE.Vector3(Math.cos(ang), Math.max(0.05, e), 0.35).normalize();
      this._sun.position.set(px + sd.x * 90, sd.y * 90, pz + sd.z * 90); this._sun.target.position.set(px, 0, pz); this._sun.target.updateMatrixWorld();
      const wf = rain ? 0.5 : cloudy ? 0.8 : 1;
      this._sun.intensity = dayF * 1.45 * wf; const warm = Math.min(1, dayF * 2.5); this._sun.color.setRGB(1, 0.78 + 0.22 * warm, 0.55 + 0.45 * warm);
      this._hemi.intensity = 0.34 + dayF * 0.62; this._hemi.color.setRGB(top[0] * 0.9 + 0.1, top[1] * 0.9 + 0.1, top[2] * 0.9 + 0.1);
      this._amb.intensity = 0.16 + dayF * 0.16;
      this._sunSpr.position.set(px + sd.x * 500, sd.y * 500, pz + sd.z * 500); this._sunSpr.material.opacity = dayF * (rain ? 0 : cloudy ? 0.35 : 1);
      this._stars.material.opacity = nightF;
      this._clouds.forEach((c, i) => { c.position.x += dt * (1.2 + i * 0.05); if (c.position.x - px > 270) c.position.x -= 540; if (c.position.x - px < -270) c.position.x += 540; if (c.position.z - pz > 270) c.position.z -= 540; if (c.position.z - pz < -270) c.position.z += 540; c.material.opacity = (nightF * 0.7 + 0.3) * (cloudy || rain ? 1 : 0.8); c.material.color.setRGB(1 - nightF * 0.75, 1 - nightF * 0.75, 1 - nightF * 0.7); });
      this._rain.visible = rain;
      // лампи нощем: 8-те най-близки
      this._lampMat.emissiveIntensity = nightF * 1.5;
      const L = this._lampList || []; const near = [];
      for (const it of L) { const d = (it[0] - px) ** 2 + (it[2] - pz) ** 2; if (d < 70 * 70) near.push([d, it]); }
      near.sort((a, b) => a[0] - b[0]);
      this._lampLights.forEach((l, i) => { const it = near[i]; if (it) { l.position.set(it[1][0], 4.6, it[1][2]); l.intensity = nightF * 2.4; } else l.intensity = 0; });
      this._winMat.color.set(nightF > 0.45 ? '#ffd9a0' : '#8fb6c9'); this._winMat.emissive.set(nightF > 0.45 ? '#b06a1e' : '#16242e'); this._winMat.emissiveIntensity = nightF > 0.45 ? 0.85 : 0.55;
    } else {
      this._sky.visible = this._sunSpr.visible = this._stars.visible = false; this._rain.visible = false;
      this.scene.fog.near = 400; this.scene.fog.far = 900;
      this._sun.intensity = 0.18; this._hemi.intensity = 0.7; this._amb.intensity = 0.4; this._lampLights.forEach(l => { l.intensity = 0; });
    }
    // светофари
    for (const tl of this._tlights) { const light = Traffic.lightFor(tl.axis); tl.red.color.set(light === 'red' ? '#ef4444' : '#5a1a1a'); tl.yellow.color.set(light === 'yellow' ? '#facc15' : '#5a4a1a'); tl.green.color.set(light === 'green' ? '#22c55e' : '#1a4a2a'); }
    // фарове на караното превозно средство
    const hl = this._headlight;
    if (Game.driving && outdoor) { const c = Math.cos(p.dir), s = Math.sin(p.dir), front = Game.driving === 'horseCart' ? 2.5 : 5.5; hl.position.set(px + c * front, 0.9, pz + s * front); hl.intensity = (nightF * 2.6 + (rain ? 0.6 : 0)) * (Game.driving === 'horseCart' ? 0.3 : 1); } else hl.intensity = 0;
    // вода
    if (this._waterTex) { this._waterTex.offset.x = Math.sin(this.t * 0.3) * 0.05; this._waterTex.offset.y = this.t * 0.02; }
  },
  updateCamera() {
    const S = this.S, p = Game.player, T = TILE, px = p.x / T * S, pz = p.y / T * S;
    let eye = this.EYE, off = null;
    if (Game.driving && this._driven) {
      const U = this._driven.userData, type = Game.driving;
      if (type === 'horseCart') off = { x: -1.1, y: 2.0, z: 0 };
      else if (U.moto) off = { x: -0.1, y: 1.55, z: 0 };
      else off = { x: U.cab.x + 0.2, y: U.y0 + U.bodyH + 0.42, z: 0 };
    } else eye = this.EYE + (p.moving ? Math.sin(p.bob * 2) * 0.035 : 0) + (p.channel ? -0.2 : 0);
    let x = px, y = eye, z = pz;
    if (off) { const c = Math.cos(p.dir), s = Math.sin(p.dir); x = px + c * off.x - s * off.z; z = pz + s * off.x + c * off.z; y = off.y; }
    this.cam.position.set(x, y, z);
    this.cam.rotation.y = this.camYaw(p.dir); this.cam.rotation.x = this.pitch; this.cam.rotation.z = 0;
  },
  _fade(v) { const f = document.getElementById('fade3d'); if (f) f.style.opacity = Math.max(0, Math.min(1, v || 0)); },
  // адаптивно качество по РЕАЛНО време (не по игровия dt, който е ограничен и при бавни кадри тече забавено)
  adapt() {
    const now = performance.now();
    if (!this._adaptLast) this._adaptLast = now;
    const ms = now - this._adaptLast; this._adaptLast = now;
    if (ms > 1000) return; // прекъснат кадър (смяна на подпрозорец)
    if (now < (this._adaptSkip || 0)) { this._adaptT = 0; this._frameMs = 16; return; } // загряване след нова карта — не се измерва
    this._frameMs = this._frameMs * 0.9 + Math.min(ms, 500) * 0.1; this._adaptT += ms;
    if (this._adaptT < 2500) return; this._adaptT = 0;
    const f = this._frameMs;
    if (f > 30) {
      if (this._dpr > 0.75) { this._dprBad = this._dpr; this._dpr = Math.max(0.75, this._dpr - 0.25); this.resize(); }
      else if (this._sun.castShadow) { this._shadowBad = true; this._sun.castShadow = false; }
    } else if (f < 13) {
      // връщаме нагоре само до ниво, което не е било измерено като бавно (без клатене)
      if (this._dpr < this._dprCap && this._dpr + 0.25 < (this._dprBad || Infinity)) { this._dpr = Math.min(this._dprCap, this._dpr + 0.25); this.resize(); }
      else if (!this._sun.castShadow && this._shadowsOn && !this._shadowBad) this._sun.castShadow = true;
    }
  },

  // ---------- главен кадър ----------
  frame(dt) {
    if (!this.active || !this.ready) return;
    if (Game.state === 'menu' || !Game.map || !Game.player) { this._fade(1); const x = document.getElementById('xhair'); if (x) x.classList.add('hidden'); const hint0 = document.getElementById('lookHint'); if (hint0) hint0.classList.add('hidden'); return; }
    const xh = document.getElementById('xhair'); if (xh && xh.classList.contains('hidden')) xh.classList.remove('hidden');
    if (Game.map !== this._map || Game.map._r3dDirty) { try { this.buildStatic(Game.map); } catch (e) { console.error('3D build', e); this._map = Game.map; Game.map._r3dDirty = false; } this._adaptSkip = performance.now() + 2500; this._frameMs = 16; this._adaptLast = 0; }
    this.t += dt; Render.t = this.t;
    if (UI.isOpen() && this.locked && document.exitPointerLock) document.exitPointerLock();
    try { this.updateSky(dt); this.updateCamera(); this.updateEntities(dt); this.updateFx(dt); } catch (e) { console.error('3D frame', e); }
    this._fade(Game.fade);
    this._miniT -= dt;
    if (this._miniT <= 0) { this._miniT = Game.driving ? 0.08 : 0.15; try { Render.minimap(); } catch (e) { } }
    this.renderer.render(this.scene, this.cam);
    this.adapt();
    const hint = document.getElementById('lookHint'); if (hint && !IS_TOUCH) hint.classList.toggle('hidden', this.locked || Game.state !== 'play');
  },
};
