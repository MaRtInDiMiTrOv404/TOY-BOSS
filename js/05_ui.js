'use strict';
/* =====================================================================
   05_ui.js — HUD, раница, преговори, магазин, киоск (пакети/оценка), търг, телефон,
               ОС „Костенурка 95“ (сайт, реклами, поръчки, поща), ферма, пазар, скам, дуел
   ===================================================================== */
const UI = {
  open: null, touchMode: IS_TOUCH, phoneList: null, phoneListAt: 0,

  isOpen(id) { return id ? this.open === id : this.open !== null; },
  closeAll(force) { if (this._lock && !force) return; this._lock = false; this.open = null; this._auctionPaint = null; const p = document.getElementById('panel'); p.innerHTML = ''; p.className = ''; document.getElementById('panelWrap').classList.add('hidden'); document.getElementById('toasts').classList.remove('over'); if (Game.state === 'ui') Game.state = document.getElementById('menu').classList.contains('hidden') ? 'play' : 'menu'; },
  fmt(n) { const v = Math.round(n || 0); return (v < 0 ? '−' : '') + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
  _moneyAcc: 0, _moneyTimer: null,
  moneyDelta(v) {
    if (!v || Game.state === 'menu') return;
    this._moneyAcc += v;
    const e = document.getElementById('moneyDelta'); if (!e) return;
    e.textContent = (this._moneyAcc > 0 ? '+' : '') + this.fmt(this._moneyAcc) + ' лв';
    e.className = 'show ' + (this._moneyAcc > 0 ? 'pos' : 'neg');
    const m = document.getElementById('hudMoney'); if (m) { m.classList.remove('pop'); void (m.offsetWidth || 0); m.classList.add('pop'); }
    const pm = document.querySelector ? document.querySelector('.panel-money') : null;
    if (pm) pm.textContent = '💰 ' + this.fmt(Save.data.money) + ' лв';
    clearTimeout(this._moneyTimer);
    this._moneyTimer = setTimeout(() => { this._moneyAcc = 0; e.className = ''; }, 1500);
  },
  openPanel(id, title, build, opts = {}) {
    this._lock = !!opts.lock;
    // всеки нов панел отменя авто-обновяването на „МоятСайт“ — иначе то презаписва другите ОС приложения
    if (id === 'os') this._sitePaint = null;
    const wasOpen = this.open, wrap = document.getElementById('panelWrap');
    const prevBody = document.querySelector ? document.querySelector('#panel .panel-body') : null;
    const prevScroll = (wasOpen === id && prevBody) ? prevBody.scrollTop : 0;
    this.open = id; Game.state = 'ui'; if (Game.player) Game.player.channel = null;
    wrap.classList.remove('hidden');
    document.getElementById('toasts').classList.add('over');
    const panel = document.getElementById('panel'); panel.innerHTML = '';
    panel.className = (opts.cls || '') + (wasOpen === id ? ' panel-swap' : ' panel-enter');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', String(title).replace(/<[^>]*>/g, ''));
    const h = el('div', 'panel-head', '<h2>' + title + '</h2>');
    if (!(opts.cls || '').includes('os')) h.appendChild(el('span', 'panel-money', '💰 ' + this.fmt(Save.data.money) + ' лв'));
    if (!opts.noClose) { const x = el('button', 'panel-close', '✕'); x.setAttribute('aria-label', 'Затвори'); x.onclick = () => { SFX.play('click'); this.closeAll(); }; h.appendChild(x); }
    panel.appendChild(h);
    const body = el('div', 'panel-body'); panel.appendChild(body); build(body);
    if (prevScroll) body.scrollTop = prevScroll;
    document.getElementById('prompt').classList.add('hidden');
  },
  toast(msg, ms = 2600, type) {
    const box = document.getElementById('toasts');
    const kind = type || (/⚠|🚨|Нямаш|грешк|изтече|гладен|нисък баланс/i.test(msg) ? 'warn' : /\+\d+ лв|✓|Сертификат|изпълнен|готово/i.test(msg) ? 'ok' : /📱|Телеграм|Месинджър/.test(msg) ? 'msg' : 'info');
    const t = el('div', 'toast ' + kind, msg); box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, ms);
    while (box.children.length > 3) box.firstChild.remove();
  },
  _els: null,
  _el(id) { if (!this._els) this._els = {}; return this._els[id] || (this._els[id] = document.getElementById(id)); },
  _set(id, text) { const e = this._el(id); if (e && e._lastText !== text) { e._lastText = text; e.textContent = text; } return e; },
  hud() {
    const d = Save.data;
    const moneyEl = this._el('hudMoney'); const moneyTxt = '💰 ' + this.fmt(d.money) + ' лв'; if (moneyEl && moneyEl._lastMoney !== moneyTxt) { moneyEl._lastMoney = moneyTxt; const delta = document.getElementById('moneyDelta'); moneyEl.textContent = moneyTxt; if (delta) moneyEl.appendChild(delta); }
    const carried = Economy.carriedToys(), capacity = Economy.capacity();
    const cap = this._set('hudCap', '🎒 ' + carried + '/' + capacity); if (cap) cap.classList.toggle('full', carried >= capacity);
    const q = Game.mapId === 'town' ? Quartal.at(Game.player ? Game.player.x : 0, Game.player ? Game.player.y : 0) : null;
    this._set('hudLoc', (Game.map ? Game.map.name : '') + (q ? ' · ' + q : ''));
    const warn = this._set('hudWarn', '⚠ ' + d.warnings); if (warn) warn.classList.toggle('hidden', d.warnings === 0);
    this._set('hudRep', '★ Репутация ' + d.rep);
    const heat = this._set('hudHeat', '🚨 полиция: ' + Math.round(d.police.heat) + '%');
    if (heat) { heat.classList.toggle('hidden', !(d.police.heat > 5)); heat.style.color = d.police.heat > 60 ? '#ff5252' : '#ffb347'; }
    const nd = d.needs || { hunger: 100, energy: 100 };
    const needsEl = this._el('hudNeeds');
    const needsHtml = '<span class="need-line">🍽 <b>' + Math.round(nd.hunger) + '</b><i class="mini-bar"><u style="width:' + clamp(nd.hunger, 0, 100) + '%"></u></i></span><span class="need-line">⚡ <b>' + Math.round(nd.energy) + '</b><i class="mini-bar energy"><u style="width:' + clamp(nd.energy, 0, 100) + '%"></u></i></span>' + (nd.hunger < 30 ? '<b class="eat-now">яж!</b>' : '');
    if (needsEl && needsEl._lastHtml !== needsHtml) { needsEl._lastHtml = needsHtml; needsEl.innerHTML = needsHtml; }
    if (needsEl) needsEl.classList.toggle('low', nd.hunger < 30);
    const evEl = this._el('hudEvent');
    if (evEl && typeof V51 !== 'undefined') { const et = V51.eventText(); if (evEl._lastText !== et) { evEl._lastText = et; evEl.textContent = et; } evEl.classList.toggle('hidden', !et); }
    const fpsEl = this._el('fpsHud');
    if (fpsEl) fpsEl.classList.toggle('hidden', !(d.settings && d.settings.showFps));
    const goalEl = document.getElementById('hudGoal');
    if (goalEl && typeof V5 !== 'undefined') { const gt = V5.goalText(); if (goalEl._lastText !== gt) { goalEl._lastText = gt; goalEl.textContent = gt; } goalEl.classList.toggle('hidden', !gt); }
    const pb = this._set('btnPhone', d.msgs.unread ? '📱' + (d.msgs.unread > 9 ? '9+' : d.msgs.unread) : '📱');
    if (pb) pb.classList.toggle('hidden', !d.owned.phone);
    const site = this._set('hudSite', '💻 поръчки: ' + d.site.orders.length + (Site.ivanActive() ? ' · Иван 🤖' : ''));
    if (site) site.classList.toggle('hidden', !d.site.orders.length);
    const n = Economy.animalsInPasture().length;
    const sum53 = Economy.farmSummary(); const farm = this._set('hudFarm', '🐐 ' + n + '/' + sum53.cap + (sum53.young ? ' (малки ' + sum53.young + ')' : '') + ' · сено ' + d.farm.hay + ' · чистота ' + sum53.clean + '%' + (sum53.daysToBreed !== null ? ' · 🍼 след ' + sum53.daysToBreed + 'д' : '') + (Site.ivanActive() && d.ivanFarm.n ? ' · Иван събра ' + d.ivanFarm.n : ''));
    if (farm) farm.classList.toggle('hidden', !n);
    const cargoN = Economy.vanCargoCount(), customsN = Economy.customsCount(), shelfN = Economy.shelfCount();
    const cargo = this._set('hudCargo', '🚐 бус ' + cargoN + '/99 · 🏠 рафт ' + shelfN + '/200' + (customsN ? ' · 📦 митница ' + customsN : '') + (d.forest.cartWood ? ' · 🪵 каруца ' + d.forest.cartWood + '/' + Save.data.forest.cartCap + '' : ''));
    if (cargo) cargo.classList.toggle('hidden', !(d.owned.van || customsN || shelfN || d.forest.cartWood));
    const kmh = Game.player ? Math.round(Math.abs(Game.player.speed || 0) * KMH_FACTOR) : 0;
    const drv = this._set('hudDrive', !Game.driving ? '' : Game.driving === 'car' ? '🚗 ↑ газ · ↓ спирачка · ←/→ волан · Space ръчна' : Game.driving === 'van' ? '🚐 товар ' + cargoN + '/99 · ↑ газ · ↓ спирачка · ←/→ волан' : Game.driving === 'scooter' ? '🛵 скутер · ↑ газ · ↓ спирачка · ←/→ завиване · Space ръчна · без товар' : Game.driving === 'motor' ? '🏍 мотор · ↑ газ · ↓ спирачка · ←/→ завиване · Space ръчна · без товар' : '🐴 дърва ' + d.forest.cartWood + '/' + Save.data.forest.cartCap + ' · ↑ тръгвай · ↓ спирай · ←/→ завивай');
    if (drv) drv.classList.toggle('hidden', !Game.driving);
    const dc = this._el('driveControls');
    if (dc) dc.classList.toggle('hidden', !(Game.driving && this.touchMode));
    if (document.body) document.body.classList.toggle('driving', !!Game.driving);
    const joy = this._el('joyZone');
    const joyW = Game.driving ? '34%' : '50%';
    if (joy && joy._lastW !== joyW) { joy._lastW = joyW; joy.style.width = joyW; }
    if (typeof V51 !== 'undefined') V51.paintSpeedo();
  },
  clockText() { const c = Math.floor(Game.clock) % 1440; const w = typeof V51 !== 'undefined' ? V51.weatherIcon() + ' ' : ''; return w + 'Ден ' + Game.day + ' · ' + String(Math.floor(c / 60)).padStart(2, '0') + ':' + String(c % 60).padStart(2, '0'); },
  prompt(text) { const p = this._el('prompt'); if (!p) return; if (!text) { if (p._lastPrompt !== null) { p._lastPrompt = null; p.classList.add('hidden'); } return; } if (p._lastPrompt === text) return; p._lastPrompt = text; p.classList.remove('hidden'); p.innerHTML = (this.touchMode ? '<kbd>👆 E</kbd> ' : '<kbd>E</kbd> ') + text; },
  showTouch(show) { this.touchMode = !!show; document.getElementById('touch').classList.toggle('hidden', !show); if (document.body) document.body.classList.toggle('touch', !!show); this.hud(); },
  joyVisual(x, y, dx, dy) {
    const base = document.getElementById('joyBase'); if (x === null) { base.classList.add('hidden'); return; }
    base.classList.remove('hidden'); base.style.left = x + 'px'; base.style.top = y + 'px';
    document.getElementById('joyKnob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  },
  btn(label, cls, fn, disabled) { const b = el('button', 'btn ' + (cls || ''), label); b.onclick = () => { SFX.play('click'); fn(); }; if (disabled) b.disabled = true; return b; },
  bar(v, color) { return '<div class="bar"><div style="width:' + clamp(v, 0, 100) + '%;background:' + color + '"></div></div>'; },
  cardHtml(c, extra) { return '<div class="ccard" style="border-color:' + RARITY[c.fake ? c.fakeR : c.r].color + '"><span class="rar" style="color:' + RARITY[c.fake ? c.fakeR : c.r].color + '">' + RARITY[c.fake ? c.fakeR : c.r].n + (c.holo ? ' ✦' : '') + (c.grade ? ' · ' + c.grade + '/10' : '') + (c.water ? ' · водна' : '') + '</span><b>' + c.name + '</b><small>' + c.set + '</small>' + (extra || '') + '</div>'; },

  // ---------- раница ----------
  openBag(tab) {
    this.openPanel('bag', 'Раницата', body => {
      const tabs = el('div', 'tabs'); body.appendChild(tabs); const content = el('div', 'tab-body'); body.appendChild(content);
      const T = [['inv', 'Инвентар'], ['craft', 'Крафт'], ['cards', 'Карти'], ['machines', 'Машини'], ['missions', 'Мисии'], ['boss', '🏆 Бос'], ['news', 'Новини']];
      const show = which => {
        tabs.innerHTML = ''; content.innerHTML = '';
        T.forEach(([id, label]) => { const b = el('button', 'tab' + (id === which ? ' on' : ''), label); b.onclick = () => { SFX.play('click'); show(id); }; tabs.appendChild(b); });
        this['tab' + which[0].toUpperCase() + which.slice(1)](content);
      };
      show(tab || 'inv');
    });
  },
  tabInv(c) {
    const d = Save.data; let any = false;
    for (const g in GROUPS) {
      const ids = Object.keys(d.inv).filter(id => ITEMS[id] && ITEMS[id].k === g && d.inv[id] > 0); if (!ids.length) continue; any = true;
      c.appendChild(el('h3', '', GROUPS[g] + (g === 'toy' ? ' <small>(носиш ' + Economy.carriedToys() + '/' + Economy.capacity() + ')</small>' : '')));
      const grid = el('div', 'grid'); c.appendChild(grid);
      for (const id of ids) { const cell = el('div', 'item ' + g, Sprites.img(id) + '<b>' + ITEMS[id].n + '</b><span>×' + d.inv[id] + '</span>' + (ITEMS[id].v ? '<em>~' + Math.round(ITEMS[id].v * Economy.saleMult()) + ' лв</em>' : ''));
        if (typeof Food !== 'undefined' && Food.EDIBLE[id]) cell.appendChild(this.btn('🍽 Яж', 'primary small', () => { Food.eat(id); UI.openBag('inv'); }));
        grid.appendChild(cell); }
    }
    if (!any) c.appendChild(el('div', 'empty-state', '<span>🎒</span><b>Раницата е празна</b><small>Започни от градината, кофите или пясъчника — E до играчка я взима. После я продай на дете в парка.</small>'));
    c.appendChild(el('p', 'muted small', 'Играчки се продават на деца в парка или през сайта вкъщи. Фермерските продукти — на пазара в другия град.'));
  },
  tabCraft(c) {
    c.appendChild(el('p', 'muted', 'Работна маса' + (Save.data.owned.press ? ' + преса (+30%)' : '') + '.'));
    const list = el('div', 'craft-list'); c.appendChild(list);
    for (const id in ITEMS) {
      const it = ITEMS[id]; if (it.k !== 'craft') continue;
      const row = el('div', 'craft-row'); row.appendChild(el('div', 'craft-name', Sprites.img(id, 'small') + '<b>' + it.n + '</b><em>~' + Math.round(it.v * Economy.saleMult()) + ' лв</em>'));
      const need = el('div', 'needs'); let ok = true;
      for (const k in it.recipe) { const have = Economy.count(k), want = it.recipe[k]; if (have < want) ok = false; need.appendChild(el('span', 'need' + (have >= want ? ' ok' : ''), ITEMS[k].n + ' ' + have + '/' + want)); }
      row.appendChild(need); row.appendChild(this.btn('Изработи', 'primary small', () => { if (Economy.craft(id)) { UI.toast('Изработено: ' + it.n + ' ' + choice(['(мирише на лепило и гордост)', '(почти като истинско)', '(козите биха го изяли)'])); this.tabCraft(c); } }, !ok));
      list.appendChild(row);
    }
  },
  tabCards(c) {
    const d = Save.data;
    c.appendChild(el('p', 'muted', 'Колекционерско ниво ' + (1 + Math.floor(Save.data.cards.length / 10)) + ' · дуели: ' + d.duelsWon + ' печелени / ' + (d.duelsLost || 0) + ' загубени · скамове: ' + d.scamsWon + ' / хванати ' + d.scamsCaught));
    const alb = Cards.album();
    for (const s of alb) {
      c.appendChild(el('h3', '', s.set + (s.done ? ' ✓ пълен сет (+25%)' : '')));
      const grid = el('div', 'album'); c.appendChild(grid);
      for (const slot of s.slots) { const owned = slot.owned; grid.appendChild(el('div', 'slot' + (owned ? ' on' : ''), '<span style="color:' + RARITY[slot.r].color + '">' + RARITY[slot.r].n + (slot.holo ? ' ✦' : '') + '</span><b>' + (owned ? slot.name : '???') + '</b>')); }
    }
    c.appendChild(el('p', 'small muted', 'Пълният сет дава +25% цени при големите деца. Оценяване на карти — в киоска. Дуели и скамове — в училището / при Сивчо.'));
  },
  tabMachines(c) {
    const o = Save.data.owned, list = el('div', 'grid'); c.appendChild(list);
    [['press', 'Преса за играчки', '+30% цена на изработените'], ['toolcart', 'Тележка с инструменти', '+4 места'], ['bike', 'Колело', 'По-бързо'], ['cart', 'Количка', '+6 места'], ['phone', 'Телефон', 'Клиенти от всяко място'], ['computer', 'Компютър', 'Сайт и онлайн продажи'], ['scooter', 'Скутер „Бръм“', '400 лв · бърз, без товар'], ['motor', 'Мотор „Вихър“', '1300 лв · най-бърз, без товар'], ['car', 'Кола', 'Бързо пътуване'], ['van', 'Бус', 'стока ' + Economy.vanCargoCount() + '/99'], ['chainsaw', 'Резачка', 'дърва в гората'], ['horseCart', 'Кон с каруца', 'дърва ' + Save.data.forest.cartWood + '/' + Save.data.forest.cartCap + ''], ['barn', 'Кошара', 'Ферма'], ['milker', 'Машина за доене', 'Автоматично мляко'], ['hayloft', 'Сеновал', 'Храната стига за 2× повече'], ['bigfence', 'Голяма ограда', '+20% продукция · кошара 36 места']].forEach(([k, n, d]) => list.appendChild(el('div', 'item machine', Sprites.img(k) + '<b>' + n + '</b><span>' + (o[k] ? 'има се ✓' : 'няма') + '</span><em>' + d + '</em>')));
  },
  tabMissions(c) {
    Quest.ensure();
    const list = Save.data.quests.list;
    c.appendChild(el('p', 'muted', 'Дневни мисии. Свежи — всеки след сън. Наградите се взимат с бутон.'));
    if (!list.length) c.appendChild(el('div', 'empty-state', '<span>🎯</span><b>Няма мисии за днес</b><small>Поспи до утре или виж дневните бизнес цели в таб „🏆 Бос“.</small>'));
    list.forEach((q, i) => {
      const done = q.have >= q.need;
      const r = el('div', 'client'); r.appendChild(el('div', '', '<b>' + esc(q.label) + '</b><small>прогрес: ' + Math.min(q.have, q.need) + '/' + q.need + ' · награда: ' + q.reward + ' лв' + (q.rep ? ' + ' + q.rep + ' реп.' : '') + '</small>'));
      r.appendChild(this.btn(done && !q.claimed ? 'Вземи ' + q.reward + ' лв' : (done ? 'Взето ✓' : Math.round(q.have / q.need * 100) + '%'), done && !q.claimed ? 'primary small' : 'small', () => { if (Quest.claim(i)) { UI.toast('+' + q.reward + ' лв от мисията!', 2500); UI.hud(); } UI.openBag('missions'); }, !(done && !q.claimed)));
      c.appendChild(r);
    });
  },
  tabBoss(c) {
    if (typeof V51 !== 'undefined') V51.paintHub(c);
    else c.appendChild(el('div', 'empty-state', '<span>🏆</span><b>Постиженията се зареждат…</b><small>Опитай отново след секунда.</small>'));
  },
  tabNews(c) {
    const n = Save.data.news; if (!n.length) c.appendChild(el('div', 'empty-state', '<span>📰</span><b>Още няма новини</b><small>Продай нещо, учи урок или намери златно зъбно колело — градът ще забележи.</small>'));
    const list = el('div', 'news'); c.appendChild(list); n.forEach(x => list.appendChild(el('div', 'news-row', '<small>' + x.t + '</small>' + esc(x.text))));
  },

  // ---------- преговори ----------
  negotiate(want, name, onDone, saleTag) {
    let price = Math.max(1, Math.round(want.max * 0.6));
    this.openPanel('nego', name || choice(KID_NAMES), body => {
      const it = ITEMS[want.item];
      body.appendChild(el('p', 'big', '„Искам <b>' + it.n + '</b>. Колко искаш за нея?“'));
      const have = Economy.count(want.item); body.appendChild(el('p', 'muted', have ? 'Имаш ' + have + ' бр. в раницата.' : 'Нямаш това в раницата.'));
      const priceRow = el('div', 'price-row'), label = el('span', 'price', price + ' лв'), offerB = this.btn('', 'primary', () => doOffer(), have < 1);
      const setP = v => { price = Math.max(1, v); label.textContent = price + ' лв'; offerB.textContent = 'Предложи ' + price + ' лв'; };
      const mk = (txt, d) => { const b = el('button', 'btn small', txt); b.onclick = () => { SFX.play('click'); setP(price + d); }; return b; };
      priceRow.appendChild(mk('−5', -5)); priceRow.appendChild(mk('−1', -1)); priceRow.appendChild(label); priceRow.appendChild(mk('+1', 1)); priceRow.appendChild(mk('+5', 5));
      body.appendChild(priceRow); body.appendChild(offerB); setP(price);
      const reply = el('div', 'reply'); body.appendChild(reply); const counterRow = el('div', ''); body.appendChild(counterRow); const strikes = el('p', 'muted small', ''); body.appendChild(strikes);
      let soldDeal = false;
      const paintStrikes = () => { strikes.textContent = want.strikes ? 'Откази: ' + want.strikes + '/3' : ''; };
      const finish = () => { offerB.disabled = true; counterRow.innerHTML = ''; body.appendChild(this.btn('Довиждане', 'primary', () => { this.closeAll(); this.hud(); if (onDone) onDone(soldDeal); })); };
      const doOffer = acceptPrice => {
        const r = acceptPrice !== undefined ? { ok: true } : Economy.offer(want, price);
        if (r.ok) { const got = Economy.sell(want, acceptPrice !== undefined ? acceptPrice : price, saleTag); soldDeal = true; reply.className = 'reply ok'; reply.textContent = 'Дадено! Получи ' + got + ' лв. ★'; finish(); }
        else { reply.className = 'reply'; reply.textContent = '„' + r.text + '“'; counterRow.innerHTML = ''; if (r.counter) counterRow.appendChild(this.btn('Приемам ' + r.counter + ' лв', 'primary', () => doOffer(r.counter))); paintStrikes(); if (want.strikes >= 3) { reply.textContent += ' Детето си тръгна ядосано.'; finish(); } }
      };
    });
  },

  // ---------- карти в училището ----------
  sellCards(npc) {
    const bl = Save.data.blacklistUntil - Save.data.playtime;
    const cards = Save.data.cards.filter(c => !c.water && (c.r !== 'C' || c.fake)).sort((a, b) => Cards.price(b, npc.mult) - Cards.price(a, npc.mult));
    this.openPanel('cards', npc.name, body => {
      if (bl > 0) { body.appendChild(el('p', 'big', '„Ти си онзи, който пробута фалшива карта! Не ти вярваме още ' + Math.ceil(bl) + ' секунди.“')); body.appendChild(el('p', 'muted', 'Изчакай да забравят. Децата забравят бързо, но не мигновено.')); return; }
      body.appendChild(el('p', 'big', '„R, SR и UR купувам, платинено. Commons — боклук. Холограмите и оценките вдигат цената. Пълен сет — +25%.“'));
      const list = el('div', 'ccards'); body.appendChild(list);
      if (!cards.length) body.appendChild(el('p', 'muted', 'Нямаш карти за продаване. Само commons: ' + Cards.commons() + ' (боклук, 100 = 3 лв в киоска).'));
      cards.slice(0, 24).forEach(c => {
        const wrap = el('div', 'ccard-wrap'); wrap.innerHTML = this.cardHtml(c);
        if (c.fake) { wrap.appendChild(this.btn('Пробутай като ' + RARITY[c.fakeR].n + ' (' + Cards.price(c, npc.mult) + ' лв) — рисково', 'small danger', () => { const r = Cards.sellFake(c, npc); if (r.ok) UI.toast('Пробутана! +' + r.got + ' лв. Никой не забеляза. Засега.'); else UI.toast('„Това е фалшификат!“ — ' + npc.name + ' те издаде. −2 репутация, черен списък 2 минути.', 4000); UI.sellCards(npc); UI.hud(); })); }
        else wrap.appendChild(this.btn('Продай за ' + Cards.price(c, npc.mult) + ' лв', 'small primary', () => { Cards.sellReal(c, npc); UI.toast('Продадено: ' + c.name + '.'); UI.sellCards(npc); UI.hud(); }));
        list.appendChild(wrap);
      });
      const myCards = Save.data.cards.filter(c => !c.water);
      body.appendChild(this.btn('Игра със залог (5 рунда)', 'primary', () => UI.cardGame(npc), myCards.length < 1));
      body.appendChild(this.btn('Бърз дуел (една карта срещу една)', '', () => UI.duel(npc), myCards.length < 1));
      body.appendChild(el('p', 'small muted', 'Дуел: по-високата рядкост печели и двете карти. При равенство — холограма, после оценка. Късметът е безплатен.'));
    });
  },
  duel(npc) {
    const mine = Save.data.cards.filter(c => !c.water).sort((a, b) => RORDER.indexOf(b.r) - RORDER.indexOf(a.r));
    this.openPanel('duel', 'Карти Война срещу ' + npc.name, body => {
      body.appendChild(el('p', 'big', '„Залагаш една, аз залагам една. Печелившът взима двете. ' + (npc.tier === 2 ? 'Аз съм шампионът на паралелката.' : npc.tier === 1 ? 'Давам ти шанс.' : 'Първо път ли играеш?') + '“'));
      const list = el('div', 'ccards'); body.appendChild(list);
      mine.slice(0, 18).forEach(c => { const w = el('div', 'ccard-wrap'); w.innerHTML = this.cardHtml(c); w.appendChild(this.btn('Залагам', 'small', () => { const r = Cards.duel(c, npc); UI.duelResult(r, npc, c); })); list.appendChild(w); });
    });
  },
  duelResult(r, npc, mine) {
    this.openPanel('duel', 'Резултат от дуела', body => {
      const row = el('div', 'duel'); body.appendChild(row);
      const a = el('div', 'ccard-wrap', '<small>Твоята карта</small>' + this.cardHtml(mine)), b = el('div', 'ccard-wrap', '<small>Картата на ' + esc(npc.name) + '</small>' + this.cardHtml(r.opp));
      row.appendChild(a); row.appendChild(b);
      body.appendChild(el('p', 'big', r.win ? 'Печелиш! Вземаш „' + r.opp.name + '“ (' + RARITY[r.opp.r].n + (r.opp.holo ? ' ✦' : '') + '). ' + choice(['„Как?!“ — пита ' + npc.name + '.', npc.name + ' заплака тихо. По мъжки.', 'Толкова банши за купчина хартия.']) : 'Загубиш. „Ха!“ — казва ' + npc.name + ' и прибира картата ти. ' + choice(['Больно е.', 'Ще се върнеш. С по-добра карта.', 'Такъв е животът на картаджията.'])));
      body.appendChild(this.btn(r.win ? 'Яко!' : 'Още веднъж?', 'primary', () => UI.duel(npc)));
      body.appendChild(this.btn('Довиждане', '', () => { UI.closeAll(); UI.hud(); }));
    });
  },
  // ---------- магазин ----------
  shop() {
    this.openPanel('shop', 'Магазин „Колела и прохладни напитки“', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Добре дошло, дребосъче.', 'Пак ли ти?', 'Колело? Кола? Бус? Всичко има. Освен прохладни напитки.']) + '“'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      SHOP_GOODS.forEach(g => {
        const owned = Save.data.owned[g.id], row = el('div', 'shop-row');
        row.appendChild(el('div', 'shop-name with-spr', Sprites.img(g.id) + '<div><b>' + g.name + '</b><small>' + g.desc + '</small></div>'));
        row.appendChild(this.btn(owned ? 'Има се ✓' : g.price + ' лв', 'primary', () => {
          if (Save.data.money < g.price) { SFX.play('deny'); UI.toast('Нямаш достатъчно пари.'); return; }
          Ledger.spend(g.price, 'shop'); Save.data.owned[g.id] = true;
          if (g.id === 'car' || g.id === 'van') Save.data.vehicles[g.id] = { map: 'town', x: (g.id === 'car' ? 98 : 101) * TILE + 16, y: 12 * TILE + 16 };
          if (g.id === 'scooter' || g.id === 'motor') { Save.data.vehicles[g.id] = { map: 'town', x: (g.id === 'scooter' ? 95 : 104) * TILE + 16, y: 12 * TILE + 16, dir: 0 }; UI.toast((g.id === 'scooter' ? '🛵 Скутерът' : '🏍 Моторът') + ' те чака на паркинга пред магазина. E за качване · ↑ газ · ↓ спирачка · ←/→ завиване. Без товар — само скорост!', 4800); }
          if (g.id === 'computer') { MAPS.home.grid[2][11] = 'c'; Render.invalidate(MAPS.home); Save.data.mail.unshift({ from: 'Магазинът', subj: 'Компютърът е доставен', body: 'Поставете го на бюрото вкъщи. Не го поставяйте в кошарата. Козите не харесват Костенурка ОС.' }); }
          if (g.id === 'manager') { Save.data.managerPaidDay = Game.day; UI.toast('🧑‍💼 Иван е нает и започва ВЕДНАГА: опакова и изпраща поръчките от сайта, парите влизат сами в баланса. Заплата 40 лв/ден от утре.', 5500); TG.notify('Помощникът Иван', 'Здрасти, шефе! Поръчките от сайта вече са моя работа — ти само дръж стока на склад.'); }
          if (g.id === 'horseCart') { Save.data.vehicles.horseCart = { map: 'forest', x: 36 * TILE + 16, y: 41 * TILE + 16, dir: -Math.PI / 2 }; UI.toast('🐴 Конят с каруцата те чака на поляната в гората (на юг по булеварда).', 4600); }
          if (g.id === 'chainsaw') UI.toast('🪚 Резачката е твоя! Гората е на юг по булеварда — E до дърво.', 4200);
          if (g.id === 'van') UI.toast('🚐 Бусът е на паркинга. Само стока (99 бр.) — вносът без склад се взима от митницата до Районното.', 4600);
          SFX.play('coin'); Save.save(); UI.toast('Купено: ' + g.name + '!'); UI.shop(); UI.hud();
        }, owned));
        list.appendChild(row);
      });
      // v5: храна и в магазина (за раницата)
      if (typeof Food !== 'undefined') {
        body.appendChild(el('h3', '', '🍽 Храна за из път'));
        const fl = el('div', 'shop-list'); body.appendChild(fl);
        ['banitsa', 'sandwich', 'juice', 'cake'].forEach(id => {
          const e = Food.EDIBLE[id], row = el('div', 'shop-row');
          row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id) + '<div><b>' + ITEMS[id].n + '</b><small>глад +' + e.hunger + ' · енергия +' + e.energy + ' · яж от раницата 🎒</small></div>'));
          row.appendChild(this.btn(e.price + ' лв', 'primary small', () => { if (Food.buy(id, false)) UI.shop(); }));
          fl.appendChild(row);
        });
      }
    });
  },

  // ---------- киоск ----------
  cardShop() {
    this.openPanel('kiosk', 'Киоск „Пакети и рядкости“', body => {
      body.appendChild(el('p', 'big', '„Пакет: 10 карти за 10 лв. Холограма 1 на 10. Оценка: 5 лв на карта. Commons — за боклука.“'));
      const r1 = el('div', 'btn-row');
      r1.appendChild(this.btn('Купи пакет — ' + PACK_PRICE + ' лв', 'primary', () => { if (Save.data.money < PACK_PRICE) { SFX.play('deny'); UI.toast('Нямаш 10 лв.'); return; } Ledger.spend(PACK_PRICE, 'cards'); SFX.play('pack'); UI.hud(); UI.openPack(Cards.openPack(false)); }));
      r1.appendChild(this.btn('Размени 100 commons → 3 лв', '', () => { if (Cards.lemonTrade()) { UI.toast('+3 лв. Картичките отидоха… някъде.'); UI.cardShop(); UI.hud(); } else { SFX.play('deny'); UI.toast('Трябват ти 100 commons. Имаш ' + Cards.commons() + '.'); } }, Cards.commons() < 100));
      body.appendChild(r1);
      body.appendChild(el('h3', '', 'Оценяване на карти (ТОШО Грейд · 5 лв/карта)'));
      const ungraded = Save.data.cards.filter(c => !c.grade && !c.water && (c.r !== 'C' || c.holo)).slice(0, 16);
      const list = el('div', 'ccards'); body.appendChild(list);
      if (!ungraded.length) body.appendChild(el('p', 'muted', 'Няма какво да се оценява. Commons без холограма не си струват дори плик.'));
      ungraded.forEach(c => { const w = el('div', 'ccard-wrap'); w.innerHTML = this.cardHtml(c); w.appendChild(this.btn('Оцени', 'small', () => { if (Cards.grade(c)) { UI.toast(c.name + ' получи оценка ' + c.grade + '/10' + (c.grade >= 9 ? ' — колекционерско бижу!' : c.grade <= 3 ? ' — по-добре не показвай.' : '.')); UI.cardShop(); } else { SFX.play('deny'); UI.toast('Нямаш 5 лв.'); } })); list.appendChild(w); });
      const d = Save.data.cards; const cnt = r => d.filter(c => c.r === r).length;
      body.appendChild(el('p', 'small muted', 'Колекция: C ' + cnt('C') + ' · R ' + cnt('R') + ' · SR ' + cnt('S') + ' · UR ' + cnt('U') + ' · отворени пакети: ' + Save.data.packsOpened + ' · commons за бартер: ' + Cards.commons()));
    });
  },
  openPack(cards) {
    this.openPanel('pack', 'Пакет с карти', body => {
      body.appendChild(el('p', 'muted', 'Докосни картите, за да ги обърнеш.'));
      const grid = el('div', 'pack-grid'); body.appendChild(grid); let revealed = 0;
      cards.forEach(c => {
        const cell = el('div', 'pcard'), front = el('div', 'face back', '★'), face = el('div', 'face front', '<span class="rar" style="color:' + RARITY[c.r].color + '">' + RARITY[c.r].n + (c.holo ? ' ✦' : '') + '</span><b>' + c.name + '</b><small>' + (c.water ? 'водно повредена' : c.set) + '</small>');
        cell.appendChild(front); cell.appendChild(face);
        cell.onclick = () => { if (cell.classList.contains('flip')) return; cell.classList.add('flip'); revealed++; if (c.r === 'U') SFX.play('ur'); else if (c.r === 'S' || c.r === 'R' || c.holo) SFX.play('rare'); else SFX.play('click'); if (revealed === cards.length) summary(); };
        grid.appendChild(cell);
      });
      const all = this.btn('Обърни всички', '', () => grid.querySelectorAll('.pcard').forEach(c => c.click())); body.appendChild(all);
      const sum = el('div', 'pack-sum'); body.appendChild(sum);
      function summary() {
        const n = { C: 0, R: 0, S: 0, U: 0 }; let holo = 0, water = 0; cards.forEach(c => { n[c.r]++; if (c.holo) holo++; if (c.water) water++; });
        sum.innerHTML = 'Резултат: ' + n.C + ' common' + (n.R ? ', <b style="color:#3b82f6">' + n.R + ' rare</b>' : '') + (n.S ? ', <b style="color:#a855f7">' + n.S + ' super rare</b>' : '') + (n.U ? ', <b style="color:#f59e0b">' + n.U + ' ULTRA RARE</b>' : '') + (holo ? ', ✦ ' + holo + ' холограми' : '') + (water ? ', ' + water + ' водно повредени (без стойност)' : '') + (n.C === 10 && !holo ? ' — само боклук. Такива са пакетите.' : '');
        all.remove(); body.appendChild(UI.btn('Към колекцията', 'primary', () => { UI.closeAll(); UI.hud(); }));
      }
    });
  },

  // ---------- търг ----------
  auction() {
    Auction.start();
    this.openPanel('auction', 'Търговска къща „Чукът“', body => {
      body.appendChild(el('p', 'big', '„Добре дошли! Днес продаваме върхови лотове. Наддаването е с +10%.“'));
      const list = el('div', 'lots'); body.appendChild(list);
      const paint = () => {
        list.innerHTML = '';
        if (!Auction.session) { list.appendChild(el('p', 'muted', 'Търгът приключи. Следващият след ' + Math.ceil(Auction.cooldown) + ' сек.')); list.appendChild(UI.btn('Започни нов търг', 'primary', () => { Auction.start(); UI.auction(); }, Auction.cooldown > 0)); return; }
        Auction.session.forEach(lot => {
          const row = el('div', 'lot' + (lot.done ? ' done' : ''));
          row.appendChild(el('div', 'lot-name', '<b>' + lot.name + '</b><small>' + (lot.done ? 'ПРОДАДЕНО' : 'още ' + Math.ceil(lot.timer) + ' сек') + '</small>'));
          row.appendChild(el('div', 'lot-bid', 'Текуща оферта: <b>' + lot.bid + ' лв</b><small>' + (lot.leader ? 'Водач: ' + lot.leader : 'без оферта') + '</small>'));
          if (!lot.done) row.appendChild(UI.btn('Наддай ' + Math.ceil(lot.bid * 1.1) + ' лв', 'primary small', () => { if (!Auction.playerBid(lot)) { SFX.play('deny'); UI.toast('Нямаш толкова пари.'); } paint(); }, Save.data.money < Math.ceil(lot.bid * 1.1)));
          list.appendChild(row);
        });
      };
      paint(); this._auctionPaint = paint;
    });
  },

  // ---------- телефон (UI в 12_phone.js) ----------

  // ---------- ОС „Костенурка 95“ ----------
  os(app) {
    this._sitePaint = null;
    this.openPanel('os', 'Костенурка ОС 95 — „Бавно, но сигурно“', body => {
      if (!app) {
        SFX.play('boot');
        const s = Save.data.site, d = Save.data;
        const hero = el('div', 'os-hero',
          '<div class="os-hero-main"><b>🐢 Костенурка ОС 95</b><small>' + (s.created ? esc(s.name) + ' · ' + esc(s.domain) + ' · ниво ' + Site.level() : 'Направи си сайт и продавай 24/7') + '</small></div>' +
          '<div class="os-stats">' +
          '<span>💰 <b>' + d.money + ' лв</b></span>' +
          '<span>📦 поръчки: <b>' + s.orders.length + '</b></span>' +
          '<span>🧾 днес: <b>+' + Ledger.todaySum('earn') + ' / −' + Ledger.todaySum('spend') + ' лв</b></span>' +
          '<span>' + (Site.ivanActive() ? '🧑‍💼 Иван: <b>на линия</b> (' + ((s.ivan || {}).n || 0) + ' поръчки · ' + d.ivanFarm.n + ' от животните)' : d.owned.manager ? '🧑‍💼 Иван: <b>без заплата днес</b>' : '🧑‍💼 Иван: не е нает') + '</span>' +
          '<span>🚐 бус: <b>' + Economy.vanCargoCount() + '/99</b> · 🏠 рафт: <b>' + Economy.shelfCount() + '/200</b>' + (Economy.customsCount() ? ' · 📦 митница: <b>' + Economy.customsCount() + ' бр.</b>' : '') + '</span>' +
          '</div>');
        body.appendChild(hero);
        const desk = el('div', 'desktop'); body.appendChild(desk);
        const apps = [
          ['site', '🌐', 'МоятСайт', 'обяви и поръчки', s.orders.length], ['ads', '📣', 'ЛайкБук Ads', 'кампании и метрики', d.ads.campaigns.filter(c => c.daysLeft > 0).length],
          ['funnel', '⏬', 'Фуния', 'TOFU · MOFU · BOFU', 0], ['imports', '🚚', 'Внос', Economy.customsCount() ? '📦 ' + Economy.customsCount() + ' бр. на митницата' : 'Директ.кн · Али · митница', d.cn.length + Economy.customsCount()],
          ['ptest', '🧪', 'Тест продукти', 'намери хитовете', Object.keys(d.hits).length],
          ['olx', '🛒', 'ОЛХ.бг', 'обяви и пазар', d.olx.inbox.length], ['bourse', '📈', 'Борса', 'акции и новини', 0], ['biz', '🧾', 'Бизнес', 'приходи и банка', 0],
          ['academy', '🎓', 'Академия', '4 направления × 3 нива', (typeof Academy !== 'undefined' ? Academy.totalLevels() : 0)], ['factory', '🏭', 'Цех', (Save.data.factory && (Save.data.factory.owned || Save.data.factory.rented) ? 'производство и суровини' : 'купи/наеми цех'), (Save.data.factory ? Save.data.factory.queue.length : 0)], ['jobs', '💼', 'Работа', 'freelance сайтове', 0], ['editor', '⌨️', 'Редактор', 'HTML/CSS на сайта', 0],
          ['terminal', '⬛', 'Терминал', 'команди за напреднали', 0], ['mail', '✉️', 'Поща', 'писма и известия', d.mail.length], ['pasians', '🃏', 'Пасианс', 'скоро™', 0], ['off', '⏻', 'Изключване', 'безопасно спиране', 0],
        ];
        apps.forEach(([id, ico, label, desc, badge]) => {
          const ic = el('button', 'dicon', '<span class="dico">' + ico + (badge ? '<i class="dbadge">' + badge + '</i>' : '') + '</span><span class="dlabel">' + label + '</span><span class="ddesc">' + desc + '</span>');
          ic.onclick = () => { SFX.play('click'); if (id === 'off') { UI.closeAll(); UI.toast('Костенурка ОС: „Сега е безопасно да изключите компютъра. Ако го намерите.“'); } else UI.os(id); };
          desk.appendChild(ic);
        });
        const bar = el('div', 'taskbar', '<span class="tb-start">🐢 Start</span><span class="tb-note">' + (Site.ivanActive() ? 'Иван обработва поръчките автоматично — парите влизат в баланса.' : 'Всичко е свободно за ползване — Академията само учи похватите.') + '</span><span class="tb-clock">Ден ' + Save.data.day + ' · ' + Save.clockStr() + '</span>');
        bar.querySelector('.tb-start').onclick = () => { SFX.play('click'); UI.os(); };
        body.appendChild(bar);
        body.appendChild(el('p', 'small muted', 'Съвет: сайтът продава, докато ти играеш. Хитовите продукти (Тест продукти) се поръчват ×2.4, а с Иван поръчките се изпращат сами.'));
        return;
      }
      if (app === 'site') this.osSite(body);
      if (app === 'ads') { this.adsManager(); return; }
      if (app === 'funnel') { this.funnel(); return; }
      if (app === 'academy') { this.academy(); return; }
      if (app === 'factory') { UI.factory(); return; }
      if (app === 'jobs') { this.jobs(); return; }
      if (app === 'editor') { this.editor(); return; }
      if (app === 'imports') { UI.imports(); return; }
      if (app === 'olx') { UI.olx(); return; }
      if (app === 'bourse') { UI.bourse(); return; }
      if (app === 'biz') { UI.biz(); return; }
      if (app === 'ptest') { UI.ptest(); return; }
      if (app === 'terminal') { this.terminal(); return; }
      if (app === 'mail') this.osMail(body);
      if (app === 'pasians') { body.appendChild(el('p', 'big', 'Пасиансът е заключен. Инсталирайте актуализация KB-2999222 (размер: 4 дискети).')); body.appendChild(this.btn('Назад', '', () => UI.os())); }
    }, { cls: 'os' });
  },
  osSite(body) {
    const s = Save.data.site;
    const back = this.btn('← Назад', 'small', () => UI.os()); body.appendChild(back);
    if (!s.created) {
      body.appendChild(el('p', 'big', 'Направи си сайт! Казваш му име, избираш адрес и той продава играчките ти 24/7 (дори докато спиш). Свободно е — Академията само показва похватите.'));
      const name = el('input', 'inp'); name.placeholder = 'Име на сайта (напр. „Играчки от Тошо“)'; name.maxLength = 24; body.appendChild(name);
      const dom = el('select', 'inp'); [['mysite.bg', 0], ['tosho.com', 20], ['igrachki.xyz', 5]].forEach(([d, p]) => dom.add(new Option(d + (p ? ' — ' + p + ' лв' : ' — безплатно'), d))); body.appendChild(dom);
      const style = el('select', 'inp'); ['Неоново (играчково)', 'Ретро (кафяво)', 'Кози в ливада'].forEach((t, v) => style.add(new Option(t, v))); body.appendChild(style);
      body.appendChild(this.btn('Пусни сайта!', 'primary', () => {
        const price = dom.value === 'tosho.com' ? 20 : dom.value === 'igrachki.xyz' ? 5 : 0;
        if (!name.value.trim()) { UI.toast('Сайтът има нужда от име.'); return; }
        if (Save.data.money < price) { SFX.play('deny'); UI.toast('Нямаш ' + price + ' лв за адреса.'); return; }
        Ledger.spend(price, 'shop'); Site.create(name.value.trim(), dom.value, +style.value); SFX.play('coin'); UI.toast('Сайтът е онлайн! ' + choice(['Гугъл те намери за 2 секунди. Браво.', 'Първият посетител е баба ти. Тя не знае как се цъка.'])); UI.os('site'); UI.hud();
      }));
      return;
    }
    const theme = [['#0f172a', '#22d3ee'], ['#f5e6c8', '#5b3a1e'], ['#d9f99d', '#166534']][s.style];
    const head = el('div', 'site-head'); head.style.background = theme[0]; head.style.color = theme[1];
    head.innerHTML = '<b>🌐 ' + esc(s.name) + '</b> · ' + esc(s.domain) +
      '<small>Ниво ' + Site.level() + ' · продажби ' + s.sales + ' · приход общо ' + (s.totalEarned || 0) + ' лв · посещения ' + s.visits + ' · трафик ×' + Site.trafficMult().toFixed(1) + ' · качество ' + (s.quality || 0) + '/6</small>';
    body.appendChild(head);
    // автоматизация — ясно кой обработва поръчките
    if (Site.ivanActive()) body.appendChild(el('div', 'auto-banner ok', '🧑‍💼 <b>Иван обработва поръчките автоматично</b> (опаковане + Еконт). Днес: ' + ((s.ivan || {}).n || 0) + ' изпратени · +' + ((s.ivan || {}).sum || 0) + ' лв в баланса. Ти само дръж стока налично (раница, рафт у дома или склад).'));
    else if (Save.data.owned.manager) body.appendChild(el('div', 'auto-banner warn', '🧑‍💼 Иван е нает, но днес няма заплата (40 лв) — поръчките чакат теб.'));
    else if (Save.data.owned.bot) body.appendChild(el('div', 'auto-banner', '🤖 Ботът опакова поръчките, но изпращането е твое. Наеми Иван (магазина) за пълно авто с пари директно в баланса.'));
    else body.appendChild(el('div', 'auto-banner', 'Поръчките се обработват ръчно: Опакова → Еконт. Помощникът Иван (магазина, 1500 лв) го прави автоматично докрай.'));
    const orders = el('div', 'orders'); body.appendChild(orders);
    orders.appendChild(el('h3', '', 'Поръчки (' + s.orders.length + ')'));
    if (!s.orders.length) orders.appendChild(el('p', 'muted', 'Още няма поръчки. Пусни реклама (ЛайкБук Ads) или изчакай — трафикът носи клиенти.'));
    s.orders.slice(0, 30).forEach(o => {
      const stock = Economy.total(o.item);
      const r = el('div', 'client order-row');
      r.appendChild(el('div', 'with-spr', Sprites.img(o.item) + '<div><b>' + esc(o.buyer) + '</b> иска ' + Economy.itemName(o.item) + (Save.data.hits[o.item] ? ' <span class="hit">ХИТ</span>' : '') + (o.ad ? ' <span class="hit ad">РЕКЛАМА</span>' : '') + ' за <b>' + o.price + ' лв</b><small>остава ' + Math.ceil(o.t) + ' сек · ' + (o.status === 'new' ? (stock ? 'НОВА — наличност ' + stock + ' бр.' : 'НОВА — ⚠ НЯМА СТОКА') : 'ОПАКОВАНА — избери куриер') + '</small></div>'));
      const acts = el('div', 'btn-row');
      if (o.status === 'new') {
        acts.appendChild(UI.btn('Опакова', 'primary small', () => { if (Site.pack(o)) { SFX.play('craft'); UI.os('site'); } else { SFX.play('deny'); UI.toast('Нямаш ' + Economy.itemName(o.item) + ' в раницата, на рафта или в склада!'); } }, stock < 1));
        if (Save.data.owned.dropship && DROPSHIP_COST[o.item] !== undefined) acts.appendChild(UI.btn('Дропшипинг (' + DROPSHIP_COST[o.item] + ' лв цена)', 'small', () => { const got = Site.dropShip(o); UI.toast('Доставчикът изпрати директно! +' + got + ' лв в баланса.'); UI.os('site'); UI.hud(); }));
        if (Site.ivanActive() && stock > 0) acts.appendChild(el('span', 'small muted', 'Иван ще я изпрати…'));
      } else {
        for (const k in COURIERS) acts.appendChild(UI.btn(COURIERS[k].n + ' (' + COURIERS[k].fee + ' лв)', 'primary small', () => { const net = Site.ship(o, k); if (net) UI.toast('Изпратено! +' + net + ' лв в баланса.'); UI.os('site'); UI.hud(); }));
      }
      r.appendChild(acts); orders.appendChild(r);
    });
    if (s.orders.length > 30) orders.appendChild(el('p', 'small muted', '…и още ' + (s.orders.length - 30) + ' поръчки в опашката' + (Site.ivanActive() ? ' — Иван ги минава на партиди.' : '.')));
    if (s.recent && s.recent.length) {
      body.appendChild(el('h3', '', 'Последни продажби (парите вече са в баланса)'));
      const rl = el('div', 'recent-sales'); body.appendChild(rl);
      s.recent.forEach(r => rl.appendChild(el('div', 'recent-row', Sprites.img(r.item, 'tiny') + '<span>' + esc(r.buyer) + ' · ' + Economy.itemName(r.item) + (r.ad ? ' · от реклама' : '') + '</span><b class="pos">+' + r.net + ' лв</b>')));
    }
    body.appendChild(el('h3', '', 'Обяви (' + s.items.length + ')'));
    const listed = el('div', 'prod-grid'); body.appendChild(listed);
    s.items.forEach((it, i) => {
      const stock = Economy.total(it.item);
      const card = el('div', 'prod-card' + (stock ? '' : ' nostock'));
      card.innerHTML = Sprites.img(it.item, 'big') + '<b>' + Economy.itemName(it.item) + '</b>' + (Save.data.hits[it.item] ? '<span class="hit">ХИТ ' + Save.data.hits[it.item].d + '/10</span>' : '') +
        '<small class="pr">' + it.price + ' лв</small><small>' + (stock ? 'наличност: ' + stock + ' бр.' : '⚠ няма стока — поръчките ще чакат') + '</small>';
      const rr = el('div', 'btn-row');
      rr.appendChild(UI.btn('−', 'small', () => { it.price = Math.max(1, it.price - 1); Save.save(); UI.os('site'); }));
      rr.appendChild(UI.btn('+', 'small', () => { it.price++; Save.save(); UI.os('site'); }));
      rr.appendChild(UI.btn('Махни', 'small', () => { s.items.splice(i, 1); Save.save(); UI.os('site'); }));
      card.appendChild(rr); listed.appendChild(card);
    });
    if (!s.items.length) body.appendChild(el('p', 'muted', 'Няма обяви — сайтът не продава нищо. Добави продукти долу.'));
    body.appendChild(this.btn('Редактор на началната страница', '', () => UI.editor()));
    body.appendChild(el('h3', '', 'Добави обява'));
    const addable = Object.keys(Save.data.inv).concat(Object.keys(Save.data.wh), Object.keys(Save.data.logistics.shelf)).filter((id, idx, arr) => arr.indexOf(id) === idx && ITEMS[id] && ['toy', 'craft', 'farm', 'special'].includes(ITEMS[id].k) && !s.items.some(x => x.item === id) && Economy.total(id) > 0);
    const grid = el('div', 'prod-grid'); body.appendChild(grid);
    addable.forEach(id => {
      const hit = Save.data.hits[id], base = Math.round((ITEMS[id].v || 5) * Economy.saleMult() * (hit ? 1.4 : 1.2));
      const b = el('button', 'prod-card add', Sprites.img(id, 'big') + '<b>' + ITEMS[id].n + '</b><small>×' + Economy.total(id) + ' налично</small><small class="pr">~' + base + ' лв' + (hit ? ' · ХИТ' : '') + '</small>');
      b.onclick = () => { s.items.push({ item: id, price: Math.max(1, base) }); Save.save(); SFX.play('click'); UI.os('site'); };
      grid.appendChild(b);
    });
    if (!addable.length) body.appendChild(el('p', 'muted', 'Няма нищо за обявяване. Изработи, внеси от Внос или открадни нещо.'));
    this._sitePaint = () => { const sc = document.getElementById('panel').scrollTop; UI.os('site'); document.getElementById('panel').scrollTop = sc; };
  },
  osAds(body) {
    const s = Save.data.site; body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
    body.appendChild(el('p', 'big', '„ЛайкБук Реклами“ — плащаш, споделяме, харесват. Понякога.' + (s.adUntil > Save.data.playtime ? ' Активна кампания: още ' + Math.ceil((s.adUntil - Save.data.playtime)) + ' сек, трафик ×' + s.adPower : '') + ''));
    if (!s.created) body.appendChild(el('p', 'muted', 'Първо си направи сайт, после рекламирай. Така е правилният ред.'));
    ADS.forEach((a, i) => { const r = el('div', 'client'); r.appendChild(el('div', '', '<b>' + a.label + '</b><small>' + a.min + ' мин · трафик ×' + a.power + '</small>')); r.appendChild(UI.btn(a.cost + ' лв', 'primary small', () => { if (Site.buyAd(a)) UI.os('ads'); else { SFX.play('deny'); UI.toast('Нямаш ' + a.cost + ' лв.'); } }, !s.created || Save.data.money < a.cost)); body.appendChild(r); });
  },
  osMail(body) {
    body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
    const m = Save.data.mail; if (!m.length) body.appendChild(el('p', 'muted', 'Кутията е празна. Дори спамът те избягва.'));
    m.slice(0, 10).forEach(x => body.appendChild(el('div', 'mail', '<b>' + esc(x.from) + '</b> · ' + esc(x.subj) + '<br><small>' + esc(x.body) + '</small>')));
    body.appendChild(this.btn('Изпразни пощата', 'small', () => { Save.data.mail = []; Save.save(); UI.os('mail'); }));
  },

  // ---------- ферма ----------
  farm() {
    const f = Save.data.farm;
    this.openPanel('farm', 'Кошарата „Меко легло“', body => {
      if (!Save.data.owned.barn) { body.appendChild(el('p', 'big', 'Тук ще има кошара, когато я купиш от Агро-щанда в другия град (600 лв). Засега има само една амбиция и две кокошки-призраци.')); return; }
      body.appendChild(el('p', 'muted', 'Сено: ' + f.hay + ' · животни: ' + Economy.animalsInPasture().length + ' · събрани продукти: ' + f.collected + ' · избягали: ' + f.escaped + (Site.ivanActive() ? ' · 🧑‍💼 Иван днес събра: ' + Save.data.ivanFarm.n + ' (~' + Save.data.ivanFarm.sum + ' лв)' : '')));
      const rowBtns = el('div', 'btn-row'); body.appendChild(rowBtns);
      rowBtns.appendChild(this.btn('Нахрани всички (в коритото)', 'primary', () => { Economy.feed(); UI.farm(); }, !Economy.animalsInPasture().length));
      rowBtns.appendChild(this.btn('🐐 Купи животно от бай Мишо (тук, по-скъпо)', '', () => UI.farmTrader()));
      if (Save.data.owned.dairy) rowBtns.appendChild(this.btn('Мандра — преработка', '', () => UI.dairy()));
      const list = el('div', 'animals'); body.appendChild(list);
      Economy.animalsInPasture().forEach(a => {
        const T = Economy.ANIMALS[a.type];
        const r = el('div', 'animal with-spr');
        r.innerHTML = Sprites.img('animal_' + a.type) + '<div class="animal-info"><b>' + a.name + '</b> <small>(' + T.n + ')</small><br><small>глад</small>' + this.bar(a.hunger, a.hunger < 25 ? '#ff6b6b' : '#f59e0b') + '<small>щастие</small>' + this.bar(a.happy, '#5cf2a8') + '<small>' + (a.ready ? 'ГОТОВО: ' + ITEMS[T.prod].n + ' — вземи с E до животното' : 'продукт: ' + ITEMS[T.prod].n + ' (' + Math.floor(a.prodT / T.every * 100) + '%)') + '</small></div>';
        list.appendChild(r);
      });
      if (!Economy.animalsInPasture().length) body.appendChild(el('p', 'muted', 'Пасището е празно. Животни: от пазара в другия град (доставят се директно тук с трактор) или от бай Мишо при оградата (по-скъпо, но веднага). Бусът е само за стока.'));
      body.appendChild(el('h3', '', 'Продукти'));
      const g = el('div', 'grid'); body.appendChild(g);
      ['egg', 'milk', 'wool', 'truffle', 'alpacawool', 'cowmilk', 'cheese', 'cheese2', 'scarf', 'sweater', 'truffleoil', 'eggbox'].forEach(id => { if (Economy.total(id)) g.appendChild(el('div', 'item farm', Sprites.img(id) + '<b>' + ITEMS[id].n + '</b><span>×' + Economy.total(id) + '</span><em>~' + ITEMS[id].v + ' лв</em>')); });
      if (!g.children.length) body.appendChild(el('p', 'muted', 'Още нищо. Козите работят по свое време.'));
    });
  },
  market() {
    this.openPanel('market', 'Животински пазар — „Ружа и син ѝ“', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Животни! Всички са на година и знаят да се правят на глупави.', 'Кози, прасета, алпаки. Връщане не се приемат. Избежали — също.']) + '“'));
      body.appendChild(el('p', 'muted', '🚜 Купеното животно се доставя директно в кошарата ти с трактор. Бусът вече е само за стока (99 бр.) — животни в него не се карат. Кокошки без кошара — в кашон.'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      for (const type in Economy.ANIMALS) { const T = Economy.ANIMALS[type]; const row = el('div', 'shop-row'); row.appendChild(el('div', 'shop-name with-spr', Sprites.img('animal_' + type) + '<div><b>' + T.n + '</b><small>' + T.desc + ' Продукт: ' + ITEMS[T.prod].n + ' на ' + T.every + ' сек.</small></div>')); row.appendChild(this.btn(T.price + ' лв', 'primary', () => { Economy.buyAnimal(type); UI.market(); })); list.appendChild(row); }
      body.appendChild(el('p', 'small muted', 'След покупка животното вече те чака в кошарата у дома. Храни го в коритото, а Иван (ако е нает и платен) събира продукцията сам.'));
    });
  },
  // търговец директно при фермата — по-висока цена, нула път
  farmTrader() {
    this.openPanel('farmtrader', '🐐 Търговецът бай Мишо — при фермата', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Животни без път до другия град! Цената е по-висока, ама тракторът ми не работи с въздух.', 'Купуваш тук, животното слиза направо в кошарата ти. Удобството се плаща, момче.']) + '“'));
      body.appendChild(el('p', 'muted', 'Цените са ×' + Economy.FARM_TRADER_MULT + ' спрямо пазара в другия град, но доставката е веднага в пасището' + (Save.data.owned.barn ? '.' : ' — първо ти трябва кошара (Агро-щанд, другия град).')));
      const list = el('div', 'shop-list'); body.appendChild(list);
      for (const type in Economy.ANIMALS) {
        const T = Economy.ANIMALS[type], price = Economy.farmTraderPrice(type);
        const row = el('div', 'shop-row');
        row.appendChild(el('div', 'shop-name with-spr', Sprites.img('animal_' + type) + '<div><b>' + T.n + '</b><small>' + T.desc + ' Продукт: ' + ITEMS[T.prod].n + ' · на пазара: ' + T.price + ' лв</small></div>'));
        row.appendChild(this.btn(price + ' лв → в кошарата', 'primary', () => { if (Economy.buyAnimalAtFarm(type)) UI.farmTrader(); }, Save.data.money < price || !Save.data.owned.barn));
        list.appendChild(row);
      }
      const hayRow = el('div', 'shop-row');
      hayRow.appendChild(el('div', 'shop-name with-spr', Sprites.img('hay') + '<div><b>Сено (бала)</b><small>Имаш ' + Save.data.farm.hay + ' · при Боян в другия град е 5 лв, тук — 8 лв.</small></div>'));
      hayRow.appendChild(this.btn('8 лв', 'primary', () => { if (Save.data.money < 8) return UI.toast('Нямаш 8 лв.'); Ledger.spend(8, 'farm'); Save.data.farm.hay++; SFX.play('coin'); UI.farmTrader(); UI.hud(); }, Save.data.money < 8));
      list.appendChild(hayRow);
    });
  },
  ivanReport() {
    const s = Save.data.site, ivan = s.ivan || { n: 0, sum: 0 };
    this.openPanel('ivan', '🧑‍💼 Помощникът Иван', body => {
      body.appendChild(el('p', 'big', '„' + (Site.ivanActive() ? choice(['Всичко е под контрол, шефе. Поръчките летят.', 'Опаковам, изпращам, парите влизат. Ти гледай стоката да не свършва.']) : 'Днес няма заплата, шефе. 40 лв и пак съм машина.') + '“'));
      body.appendChild(el('p', '', 'Днес изпратени поръчки: <b>' + ivan.n + '</b> · приход: <b class="money">+' + ivan.sum + ' лв</b> (вече в баланса ти: ' + Save.data.money + ' лв)'));
      body.appendChild(el('p', '', 'Чакащи поръчки в сайта: <b>' + s.orders.length + '</b>' + (s.orders.length && !s.orders.some(o => Site.canFulfill(o)) ? ' — ⚠ няма стока за тях!' : '')));
      const farmItems = Object.keys(Save.data.ivanFarm.items || {}).map(id => Economy.itemName(id) + ' ×' + Save.data.ivanFarm.items[id]).join(', ');
      body.appendChild(el('p', '', '🐐 От животните днес: <b>' + Save.data.ivanFarm.n + ' продукта</b> (~' + Save.data.ivanFarm.sum + ' лв)' + (farmItems ? ' — ' + farmItems : '') + ' → ' + (Save.data.owned.warehouse ? 'склада' : 'рафта у дома') + '.'));
      body.appendChild(el('p', 'muted small', 'Иван взима стока от раницата, рафта у дома И склада, изпраща с Еконт, събира сам млякото/яйцата/вълната от животните и ги складира. Заплата: 40 лв/ден.'));
      body.appendChild(this.btn('Бизнес център (приходи по канали)', 'primary', () => UI.biz()));
      body.appendChild(this.btn('Довиждане', '', () => UI.closeAll()));
    });
  },
  // ---------- митница / рафт / бус / гора ----------
  _transferRows(body, title, src, buttons) {
    body.appendChild(el('h3', '', title));
    const ids = Object.keys(src).filter(id => src[id] > 0);
    if (!ids.length) { body.appendChild(el('p', 'muted small', 'празно')); return; }
    const list = el('div', 'shop-list'); body.appendChild(list);
    ids.forEach(id => {
      const row = el('div', 'shop-row');
      row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id, 'small') + '<div><b>' + Economy.itemName(id) + '</b><small>×' + src[id] + '</small></div>'));
      const acts = el('div', 'btn-row');
      buttons.forEach(([label, fn, dis]) => acts.appendChild(this.btn(label, 'small', () => fn(id), dis && dis(id))));
      row.appendChild(acts); list.appendChild(row);
    });
  },
  customs() {
    this.openPanel('customs', '📦 Митница — логистичен двор', body => {
      const L = Save.data.logistics, atVan = Economy.vanAtCustoms();
      body.appendChild(el('p', 'big', '„' + choice(['Пратки? Какви пратки? А, тези пратки. Подпис тук, тук и тук.', 'Бусът до рампата, товараш до 99 бройки и си тръгваш. Животни не приемаме.']) + '“ — митничарят Ганчо'));
      body.appendChild(el('div', 'auto-banner' + (atVan ? ' ok' : ' warn'),
        !Save.data.owned.van ? '🚐 Нямаш бус. Вносът без склад чака тук, докато купиш бус „Тошо Експрес“ (магазина, 1400 лв, капацитет 99). Стоката не се губи.' :
        atVan ? '🚐 Бусът е до рампата. Товар: <b>' + Economy.vanCargoCount() + '/99</b>. Натовари и разтовари на рафта у дома (E на рафта вкъщи).' :
        '🚐 Докарай буса до митницата (до Районното) и паркирай до рампата. Товар сега: <b>' + Economy.vanCargoCount() + '/99</b>.'));
      if (Save.data.owned.warehouse) body.appendChild(el('p', 'muted small', 'Имаш склад — новият внос отива директно там. Тук чака само стара стока отпреди склада.'));
      if (!L.customs.length) body.appendChild(el('p', 'muted', 'Няма чакаща стока. Поръчай внос от компютъра (Внос) — без склад пристига тук, на митницата.'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      L.customs.forEach((o, i) => {
        const row = el('div', 'shop-row');
        row.appendChild(el('div', 'shop-name with-spr', Sprites.img(o.id) + '<div><b>' + Economy.itemName(o.id) + ' ×' + o.qty + '</b><small>от ' + esc(o.who || 'внос') + ' · ден ' + (o.day || '?') + '</small></div>'));
        const acts = el('div', 'btn-row');
        acts.appendChild(this.btn('+1 в буса', 'small', () => { Economy.loadCustoms(i, 1); UI.customs(); }, !atVan));
        acts.appendChild(this.btn('+10', 'small', () => { Economy.loadCustoms(i, 10); UI.customs(); }, !atVan));
        acts.appendChild(this.btn('Всичко (' + Math.min(o.qty, Economy.vanFree()) + ')', 'primary small', () => { Economy.loadCustoms(i, 9999); UI.customs(); }, !atVan || !Economy.vanFree()));
        row.appendChild(acts); list.appendChild(row);
      });
      body.appendChild(this.btn('🚐 Виж товара на буса (' + Economy.vanCargoCount() + '/99)', '', () => UI.vanCargo()));
      body.appendChild(el('p', 'small muted', 'Редът: Внос (компютър) → митница → бус (99) → рафт у дома (200) → Иван/сайтът продават от рафта. Със склад вносът отива директно в склада.'));
    }, { cls: 'wide' });
  },
  vanCargo() {
    this.openPanel('vancargo', '🚐 Бус „Тошо Експрес“ — товар ' + Economy.vanCargoCount() + '/99', body => {
      body.appendChild(el('p', 'muted', 'Бусът вози <b>само стока</b> (до 99 бройки). Животни не се карат в него — те се доставят директно във фермата.'));
      const atHome = Economy.vanAtHome(), atWh = Economy.vanAtWarehouse();
      this._transferRows(body, 'В буса', Save.data.logistics.vanCargo, [
        ['→ Рафт +1', id => { Economy.transfer('van', 'shelf', id, 1); UI.vanCargo(); }, () => !atHome],
        ['→ Рафт +10', id => { Economy.transfer('van', 'shelf', id, 10); UI.vanCargo(); }, () => !atHome],
        ['→ Рафт всичко', id => { Economy.transfer('van', 'shelf', id, 9999); UI.vanCargo(); }, () => !atHome],
        ['→ Раница +1', id => { Economy.transfer('van', 'inv', id, 1); UI.vanCargo(); }],
      ]);
      if (!atHome) body.appendChild(el('p', 'small muted', 'За разтоварване на рафта паркирай буса пред къщата и влез вътре (E на рафта) или отвори този панел до къщата.'));
      if (Save.data.owned.warehouse) this._transferRows(body, 'Склад ↔ бус' + (atWh ? '' : ' (паркирай до склада)'), Save.data.wh, [
        ['→ Бус +10', id => { Economy.transfer('wh', 'van', id, 10); UI.vanCargo(); }, () => !atWh],
        ['→ Бус всичко', id => { Economy.transfer('wh', 'van', id, 9999); UI.vanCargo(); }, () => !atWh],
      ]);
      body.appendChild(this.btn('🏠 Рафт у дома', '', () => UI.homeShelf()));
      body.appendChild(this.btn('📦 Митница (' + Economy.customsCount() + ' бр.)', '', () => UI.customs()));
    }, { cls: 'wide' });
  },
  homeShelf() {
    this.openPanel('homeshelf', '🏠 Рафт у дома — ' + Economy.shelfCount() + '/200', body => {
      const atHome = Economy.vanAtHome();
      body.appendChild(el('p', 'muted', 'Рафтът е домашният ти склад (200 бр.), преди да купиш истински склад. <b>Иван и сайтът взимат стока и оттук.</b> Бусът се разтоварва тук, когато е паркиран пред къщата' + (atHome ? ' — <b>бусът е тук ✓</b> (товар ' + Economy.vanCargoCount() + '/99).' : ' — сега бусът не е пред къщата.')));
      this._transferRows(body, '🚐 В буса (' + Economy.vanCargoCount() + '/99)', Save.data.logistics.vanCargo, [
        ['→ Рафт +1', id => { Economy.transfer('van', 'shelf', id, 1); UI.homeShelf(); }, () => !atHome],
        ['→ Рафт +10', id => { Economy.transfer('van', 'shelf', id, 10); UI.homeShelf(); }, () => !atHome],
        ['→ Рафт всичко', id => { Economy.transfer('van', 'shelf', id, 9999); UI.homeShelf(); }, () => !atHome],
      ]);
      this._transferRows(body, '🏠 На рафта (' + Economy.shelfCount() + '/200)', Save.data.logistics.shelf, [
        ['→ Бус +10', id => { Economy.transfer('shelf', 'van', id, 10); UI.homeShelf(); }, () => !atHome],
        ['→ Раница +1', id => { Economy.transfer('shelf', 'inv', id, 1); UI.homeShelf(); }],
        ['→ Раница всичко', id => { Economy.transfer('shelf', 'inv', id, 9999); UI.homeShelf(); }],
      ]);
      this._transferRows(body, '🎒 В раницата', Save.data.inv, [
        ['→ Рафт +1', id => { Economy.transfer('inv', 'shelf', id, 1); UI.homeShelf(); }],
        ['→ Рафт всичко', id => { Economy.transfer('inv', 'shelf', id, 9999); UI.homeShelf(); }],
      ]);
      body.appendChild(el('p', 'small muted', 'Съвет: внос без склад → митница → бус (99) → този рафт (200) → обяви в сайта и Иван продава сам.'));
    }, { cls: 'wide' });
  },
  woodTrader() {
    this.openPanel('woodtrader', '🪵 Дърварят бай Кольо — гората', body => {
      const F = Save.data.forest, inBag = Economy.count('wood'), total = F.cartWood + inBag;
      body.appendChild(el('p', 'big', '„' + choice(['Дърва! Режеш с резачка, товариш каруцата, аз плащам 18 лв на трупа. Просто като пън.', 'Конят е добър, каруцата — здрава, гората — пълна. Останалото е твое.']) + '“'));
      body.appendChild(el('p', 'muted', 'Каруца: <b>' + F.cartWood + '/' + Save.data.forest.cartCap + ' трупи</b> · в раницата: <b>' + inBag + '/5</b> · отрязани дървета: ' + F.chopped + ' · продадени трупи: ' + F.sold + ' (' + F.earned + ' лв)'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      const gear = [
        ['chainsaw', 'Резачка (моторен трион)', Economy.CHAINSAW_PRICE, 'E до дърво в гората → реже за ~3 сек, 3–5 трупи.'],
        ['horseCart', 'Кон с каруца', Economy.HORSE_CART_PRICE, 'Чака до обора на поляната. Носи 30 трупи, кара се с газ/спирачка/волан.'],
      ];
      gear.forEach(([id, name, price, desc]) => {
        const row = el('div', 'shop-row');
        row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id) + '<div><b>' + name + '</b><small>' + desc + '</small></div>'));
        row.appendChild(this.btn(Save.data.owned[id] ? 'Има се ✓' : price + ' лв', 'primary', () => { if (Economy.buyForestGear(id)) UI.woodTrader(); }, Save.data.owned[id]));
        list.appendChild(row);
      });
      body.appendChild(this.btn('🪵 Продай всички дърва (' + total + ' × ' + Economy.WOOD_PRICE + ' лв = ' + total * Economy.WOOD_PRICE + ' лв)', 'primary', () => { Economy.sellWood(); UI.woodTrader(); }, !total));
      body.appendChild(el('p', 'small muted', 'Как се играе: купи резачка + кон с каруца → докарай каруцата до дърветата (E за качване/слизане, ↑ газ, ↓ спирачка, ←/→ волан) → слез, E до дърво и стой неподвижно → трупите влизат в каруцата → върни се при бай Кольо и продай. Отрязаното дърво пораства отново след ~5 минути.'));
    }, { cls: 'wide' });
  },
  agro() {
    const o = Save.data.owned;
    const goods = [['barn', 'Кошара „Меко легло“', 600, 'Животните ти живеят тук. Без нея — никакви кози.'], ['milker', 'Машина за доене „Му-матик“', 350, 'Козите и кравите се доят сами. Кравата е възмутена.'], ['hayloft', 'Сеновал', 300, 'Сеното храни 2× повече животни.'], ['bigfence', 'Голяма ограда', 450, '+20% продукция. Животните са по-щастливи, защото виждат повече хоризонт.'], ['dairy', 'Мандра „Зорница“', 3000, 'Затворен цикъл: мляко → сирене, вълна → пуловер, трюфели → масло. Много скъпа. Много вкусна.']];
    this.openPanel('agro', 'Агро-щанд „Гого“', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Агроном съм, не магьосник. Но почти.', 'Кошарата е основата. После всичко е кози.']) + '“'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      goods.forEach(([id, n, p, d]) => { const row = el('div', 'shop-row'); row.appendChild(el('div', 'shop-name with-spr', Sprites.img(id) + '<div><b>' + n + '</b><small>' + d + '</small></div>')); row.appendChild(this.btn(o[id] ? 'Има се ✓' : p + ' лв', 'primary', () => { if (Save.data.money < p) { SFX.play('deny'); UI.toast('Нямаш ' + p + ' лв.'); return; } Ledger.spend(p, 'farm'); o[id] = true; if (id === 'barn') UI.toast('Кошарата е твоя! Козите вече имат адрес.', 3500); SFX.play('coin'); Save.save(); UI.agro(); UI.hud(); }, o[id])); list.appendChild(row); });
    });
  },
  haySeller() {
    this.openPanel('hay', 'Сено „Боян — сенкарят“', body => {
      body.appendChild(el('p', 'big', '„Сено! Прясно, жълто, сухо. Козите го обожават. И аз го обожавам, но не го ям.“'));
      const r = el('div', 'btn-row'); body.appendChild(r);
      r.appendChild(this.btn('1 сено — 5 лв', 'primary', () => { if (Save.data.money < 5) return UI.toast('Нямаш 5 лв.'); Ledger.spend(5, 'farm'); Save.data.farm.hay++; SFX.play('coin'); UI.haySeller(); UI.hud(); }));
      r.appendChild(this.btn('10 сено — 40 лв', 'primary', () => { if (Save.data.money < 40) return UI.toast('Нямаш 40 лв.'); Ledger.spend(40, 'farm'); Save.data.farm.hay += 10; SFX.play('coin'); UI.toast('10 сено. Боян ти дава и една сламена шапка. Безплатно.'); UI.haySeller(); UI.hud(); }));
      body.appendChild(el('p', 'muted', 'Имаш ' + Save.data.farm.hay + ' сено.'));
    });
  },
  shady() {
    this.openPanel('shady', 'Сивчо (говори тихо)', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Псст. Commons имаш? Мога да ги направя… интересни.', 'Без имена, без въпроси, без гаранции. Само карти.']) + '“'));
      const commons = Save.data.cards.filter(c => c.r === 'C' && !c.fake && !c.water && !c.holo);
      const r = el('div', 'btn-row'); body.appendChild(r);
      r.appendChild(this.btn('Фалшифицирай common → „рядка“ (3 лв)', 'primary', () => { const c = commons[0]; if (!c) return UI.toast('Нямаш чисти commons.'); if (Save.data.money < 3) return UI.toast('Нямаш 3 лв.'); Cards.fakeIt(c); SFX.play('steal'); UI.toast('Сивчо намигва. Картичката вече блести съмнително. Пробутай я в училището — рисково.'); UI.shady(); }, !commons.length));
      r.appendChild(this.btn('Евтин пакет — 4 лв (10 карти, 50% водно повредени)', '', () => { if (Save.data.money < 4) return UI.toast('Нямаш 4 лв.'); Ledger.spend(4, 'cards'); SFX.play('pack'); UI.hud(); UI.openPack(Cards.openPack(true)); }));
      body.appendChild(el('p', 'small muted', 'Чисти commons за фалшифициране: ' + commons.length));
    });
  },
  tavern() {
    this.openPanel('tavern', 'Кръчма „При козата“', body => {
      body.appendChild(el('p', 'big', '„' + choice(['Лимонада! Единствената напитка, която майка ти одобрява.', 'Тук идват избягалите кози. И избягалите съпрузи. И двата вида се връщат.']) + '“'));
      const had = Save.data.tavernDay === Save.data.day;
      body.appendChild(this.btn(had ? 'Днес вече пи лимонада' : 'Лимонада (2 лв) — +1 репутация', 'primary', () => { if (had || Save.data.money < 2) return UI.toast(Save.data.money < 2 ? 'Нямаш 2 лв.' : 'Утре пак.'); Ledger.spend(2, 'misc'); Save.data.rep += 1; Save.data.tavernDay = Save.data.day; SFX.play('coin'); UI.toast('Кольо разказа история за коза и бивол. Всички в кръчмата те харесаха.'); UI.tavern(); UI.hud(); }, had));
      if (Economy.animalsInPasture().length) body.appendChild(el('p', 'muted', 'Чуваш ли блеенето зад ъгъла? Не е твоя коза. Или е.'));
    });
  },
  mom() {
    const d = Save.data;
    this.openPanel('mom', 'Мама', body => {
      const lines = [];
      if (d.warnings > 2) lines.push('„Учителката ми се обади три пъти. ТРИ. Пъти.“');
      if (d.police.arrests > 0) lines.push('„Районното ми звъня. РАЙОННОТО. Какво си направил пак?“');
      if (d.owned.villa) lines.push('„Имение?! Чух, че имаш и басейн. Я виж. Аз ли ще почиствам?“');
      if (!d.owned.computer) lines.push('„Компютър? Първо си събери играчките. И не тия в градината.“');
      if (d.owned.barn) lines.push('„Чух, че си купил кошара. Кози ли ще гледаш? Аз ли ще ги доя?“');
      if (d.owned.dairy) lines.push('„Мандра?! Синът ми има мандра! Горда съм. И леко уплашена.“');
      if (d.owned.manager) lines.push('„Този Иван си носят домашни баници. Го запазвай.“');
      if (!lines.length) lines.push(choice(['„Изяж супата. Тя е студена, но е супа."', '„Прибра ли си играчките? Всички 3000?“', '„Връщай се преди тъмно. Или преди по-тъмно.“']));
      body.appendChild(el('p', 'big', lines[Math.floor(Math.random() * lines.length)]));
      if (d.allowanceDay !== d.day) body.appendChild(this.btn('Вземи джобни (2 лв)', 'primary', () => { d.allowanceDay = d.day; Ledger.earn(2, 'misc'); SFX.play('coin'); UI.toast('„Ето. Не казвай на баща си.“'); Save.save(); UI.mom(); UI.hud(); }));
    });
  }
};
