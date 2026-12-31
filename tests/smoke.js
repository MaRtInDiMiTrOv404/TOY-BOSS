'use strict';
/* Headless smoke тест за ИГРАЧКОВИЯТ БОС 4 v5.8.
   Пускане: node tests/smoke.js
   Зарежда всички JS файлове в реда от index.html с DOM stub и проверява
   новите системи (академия, цех, храна, Telegram клиенти, бизнес, трафик,
   дърва, миграция) + старите панели. Изход 0 = всичко минава. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ORDER = ['01_core', '02_world', '03_entities', '04_economy', '14_sprites', '05_ui', '06_render',
  '08_daily', '09_learn', '10_ui2', '11_market', '12_phone', '13_police', '15_academy',
  '16_factory_food', '17_business_polish', '18_v51', '19_v52', '20_v53', '21_v54', '22_v55', '23_3d', '24_inventory', '25_schedule', '07_main'];

// ---------- DOM stub ----------
function ctxStub() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'canvas') return t._c || null;
      if (k === 'measureText') return () => ({ width: 40 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (typeof k === 'string' && !(k in t)) return () => {};
      return t[k];
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
class El {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.children = []; this.style = {}; this.dataset = {};
    this._cls = new Set(); this._html = ''; this._text = '';
    this.value = ''; this.disabled = false; this.width = 300; this.height = 150;
    this.parentNode = null; this.onclick = null; this.title = '';
    const self = this;
    this.classList = {
      add: (...c) => c.forEach(x => self._cls.add(x)),
      remove: (...c) => c.forEach(x => self._cls.delete(x)),
      toggle: (c, force) => { if (force === undefined) force = !self._cls.has(c); force ? self._cls.add(c) : self._cls.delete(c); return force; },
      contains: c => self._cls.has(c),
    };
  }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this._cls].join(' '); }
  set innerHTML(v) { this._html = String(v); if (v === '') this.children = []; }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text || this._html.replace(/<[^>]*>/g, ''); }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; }
  append(...cs) { cs.forEach(c => this.appendChild(c)); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); }
  setAttribute(k, v) { this[k] = v; }
  getAttribute(k) { return this[k]; }
  addEventListener() {}
  removeEventListener() {}
  querySelector() { return new El('div'); }
  querySelectorAll() { return []; }
  closest() { return null; }
  focus() {}
  click() { if (this.onclick) this.onclick(); }
  getContext() { const c = ctxStub(); c._c = this; return c; }
  toDataURL() { return 'data:image/png;base64,stub'; }
  getBoundingClientRect() { return { x: 0, y: 0, width: 300, height: 150, left: 0, top: 0 }; }
}
const byId = {};
const documentStub = {
  body: new El('body'),
  createElement: t => new El(t),
  getElementById: id => byId[id] || (byId[id] = new El(id === 'game' || id === 'menuArt' || id === 'mini' ? 'canvas' : 'div')),
  querySelector: () => new El('div'),
  querySelectorAll: () => [],
  addEventListener() {},
};
const store = new Map();
const localStorageStub = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  document: documentStub, localStorage: localStorageStub,
  innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, removeEventListener() {},
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  confirm: () => true, prompt: () => 'Тест',
  performance: { now: () => Date.now() },
  location: { href: 'http://localhost/' },
  navigator: { userAgent: 'node-smoke' },
  Image: class { constructor() { this.width = 72; this.height = 72; } },
};
sandbox.__CSS = fs.readFileSync(path.join(ROOT, 'css', 'style.css'), 'utf8');
sandbox.__INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const code = ORDER.map(n => fs.readFileSync(path.join(ROOT, 'js', n + '.js'), 'utf8')).join('\n;\n');
const tests = fs.readFileSync(path.join(__dirname, 'smoke-cases.js'), 'utf8');
try {
  vm.runInContext(code + '\n;\n' + tests, sandbox, { filename: 'toy-boss-bundle.js' });
} catch (e) {
  console.error('SMOKE CRASH:', e && e.stack || e);
  process.exit(1);
}
const r = sandbox.__RESULT;
if (!r) { console.error('SMOKE: няма резултат'); process.exit(1); }
r.lines.forEach(l => console.log(l));
console.log('\nSMOKE: ' + r.pass + ' pass / ' + r.fail + ' fail');
process.exit(r.fail ? 1 : 0);
