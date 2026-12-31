'use strict';
/* =====================================================================
   12_phone.js — ТошоPhone 4: Телеграм (известия от всички системи),
                Месинджър (децата пишат кое искат и къде да се срещнат),
                ОЛХ и Борса като приложения, Настройки (звук/музика)
   ===================================================================== */

const PLACES = [
  [16, 66, 'в парка, до фонтана'],
  [38, 60, 'в парка, на пистата'],
  [75, 45, 'пред магазина'],
  [88, 44, 'пред училището'],
  [65, 59, 'до киоска'],
  [124, 44, 'на булеварда'],
];

// точки за улични сделки (по Телеграм)
const STREET_SPOTS = [
  [112, 58, 'зад ханчето в Лозата'],
  [118, 62, 'в Лозата, до урната'],
  [122, 56, 'дълбоко в Лозата'],
  [68, 54, 'в Стария квартал, на ъгъла'],
  [64, 58, 'при Стария квартал (смело)'],
];

// клиент за „специална стока“ — пише в Телеграм и излиза на картата
const StreetMeet = {
  request() {
    const d = Save.data;
    const own = Object.keys(d.inv).filter(id => ITEMS[id] && ITEMS[id].k === 'shady' && d.inv[id] > 0);
    const item = own.length ? choice(own) : choice(DRUGS).id;
    const D = DRUGS.find(x => x.id === item);
    const rep = (d.street && d.street.rep) || 0;
    const qty = rep >= 12 ? randi(3, 5) : rep >= 5 ? randi(2, 3) : randi(1, 2);
    const unit = Math.max(10, Math.round((D ? D.sell : 60) * rand(1.0, 1.3) * (1 + Math.min(rep, 20) * 0.01)));
    const price = unit * qty;
    const m = { id: Date.now() + Math.random(), type: 'street', name: choice(BUYER_NAMES) + (Math.random() < 0.3 ? ' „' + choice(['Рибата', 'Кольо-Тихия', 'Бай Чифта', 'Съняка', 'Големия'] ) + '“' : ''), item, qty, unit, place: choice(STREET_SPOTS), price, expire: d.playtime + rand(220, 340), status: 'new', map: 'town' };
    d.msgs.msgr.unshift(m); d.msgs.msgr = d.msgs.msgr.slice(0, 12);
    d.msgs.unread++;
    TG.notify('Улицата', m.name + ': „Търся ' + Economy.itemName(item) + ' ×' + qty + '. ' + m.place[2] + '. Имам ' + price + ' € готови (' + unit + ' €/бр). Не се проточвай.“', false,
      { toast: '📱 Улицата: клиент иска ' + Economy.itemName(item) + ' ×' + qty + ' за ' + price + ' € — Telegram → Приеми/Откажи', priority: 2, group: 'street' });
    SFX.play('msg');
    Save.news('Клиент по Телеграм за ' + Economy.itemName(item) + '.');
    Save.save(); UI.hud();
    return m;
  }
};

// Телеграм — централни известия
const TG = {
  notify(from, text, quiet, opts) {
    const d = Save.data;
    d.msgs.tg.unshift({ from, text, t: 'Ден ' + d.day + ' · ' + Save.clockStr() });
    d.msgs.tg = d.msgs.tg.slice(0, 40);
    // v5.2: пълният текст остава тук в историята; на екрана излиза само
    // едно кратко соло съобщение през опашката (Notify в 19_v52.js)
    if (d.owned.phone && !quiet) {
      SFX.play('tg');
      const o = opts || {};
      const first = String(text).split(/(?<=[.!?])\s/)[0];
      const short = o.toast || ('📱 ' + from + ': ' + (first.length > 95 ? first.slice(0, 92) + '…' : first));
      UI.toast(short, 3600, null, {
        priority: o.priority !== undefined ? o.priority : (['Улицата', 'Митница', 'Банка „Дядо Панда“'].includes(from) ? 2 : 1),
        group: o.group || ('tg:' + from),
      });
    }
    UI.hud();
  }
};

const Phone = {
  view: null, thread: null,
  open() {
    if (!Save.data.owned.phone) { UI.toast('Нямаш телефон. Купи го от магазина (150 €).'); return; }
    Save.data.msgs.unread = 0; UI.hud();
    this.view = null; this.thread = null;
    this.paint();
  },
  paint() {
    const app = this;
    UI.openPanel('phone', '📱 ТошоPhone 4', body => {
      body.appendChild(el('div', 'phone-notch', '⏚'));
      if (!app.view) {
        const grid = el('div', 'phone-apps'); body.appendChild(grid);
        const unStreet = Save.data.msgs.msgr.filter(m => m.type === 'street' && m.status === 'new').length;
        const unMsgr = Save.data.msgs.msgr.filter(m => m.type !== 'street' && m.status === 'new').length;
        [['tg', '📨', 'Телеграм', unStreet], ['msgr', '💬', 'Месинджър', unMsgr], ['schedmsg', '🧸', 'Съобщения', (typeof Sched !== 'undefined' ? Sched.S().orders.filter(o => o.status === 'new').length : '')], ['schedmap', '🗺', 'Карта', ''], ['schedbank', '🏦', 'Банка', ''], ['schedprod', '🏭', 'Продукти', ''], ['schedprops', '🏠', 'Имоти', ''], ['scheddist', '🧑‍🤝‍🧑', 'Дистрибутори', ''], ['olx', '🛒', 'ОЛХ', ''], ['bourse', '📈', 'Борса', ''], ['biz', '🧾', 'Бизнес', ''], ['music', Save.data.music ? '🎵' : '🔇', 'Музика ' + (Save.data.music ? 'вкл' : 'изкл'), ''], ['sfx', Save.data.sfx !== false ? '🔊' : '🔈', 'Звук ' + (Save.data.sfx !== false ? 'вкл' : 'изкл'), '']].forEach(([id, ico, label, badge]) => {
          const b = el('button', 'papp', '<span class="pico">' + ico + '</span><span class="plabel">' + label + '</span>' + (badge ? '<span class="pbadge">' + badge + '</span>' : ''));
          b.onclick = () => { SFX.play('pop'); app.launch(id); }; grid.appendChild(b);
        });
        body.appendChild(el('p', 'small muted', 'Децата пишат в Месинджър. Уличните клиенти — в Телеграм → „Улицата“. Върви на срещите навреме — клиентът чака в реално време.'));
        return;
      }
      if (app.view === 'tg') app.paintTg(body);
      if (app.view === 'msgr') app.paintMsgr(body);
      body.appendChild(el('button', 'btn small phone-back', '← Назад към приложенията')).onclick = () => { SFX.play('click'); app.view = null; app.paint(); };
    }, { cls: 'phoneui' });
  },
  launch(id) {
    if (id === 'tg') { this.view = 'tg'; this.paint(); return; }
    if (id === 'msgr') { this.view = 'msgr'; this.paint(); return; }
    if (id.startsWith('sched') && typeof Sched !== 'undefined') { Sched.phoneApp(id); return; }
    if (id === 'olx') { UI.closeAll(); UI.olx(); return; }
    if (id === 'bourse') { UI.closeAll(); UI.bourse(); return; }
    if (id === 'biz') { UI.closeAll(); UI.biz(); return; }
    if (id === 'music') { Save.data.music = !Save.data.music; Save.save(); this.paint(); return; }
    if (id === 'sfx') { Save.data.sfx = Save.data.sfx === false; Save.save(); Rain.set(Save.data.rain); this.paint(); return; }
  },
  paintTg(body) {
    body.appendChild(el('h3', '', 'Телеграм'));
    const tg = Save.data.msgs.tg;
    if (!tg.length) body.appendChild(el('p', 'muted', 'Няма съобщения. Каналите спят. Полицията не пише, ако не си заслужава.'));
    const byFrom = {};
    for (const m of tg) { (byFrom[m.from] = byFrom[m.from] || []).push(m); }
    if (Save.data.msgs.msgr.some(m => m.type === 'street' && m.status !== 'done')) byFrom['Улицата'] = byFrom['Улицата'] || [{ from: 'Улицата', text: 'Отвори канала — има клиент(и) за теб.', t: '' }];
    const list = el('div', 'chat-list'); body.appendChild(list);
    for (const from in byFrom) {
      const ms = byFrom[from];
      const row = el('div', 'chat-row' + (from === 'Улицата' ? ' hot' : '')); row.appendChild(el('div', 'chat-ava street', from[0]));
      row.appendChild(el('div', 'chat-info', '<b>' + esc(from) + '</b><small>' + esc(ms[0].text) + '</small>'));
      row.appendChild(el('span', 'chat-time', esc(ms[0].t)));
      row.onclick = () => { SFX.play('click'); this.openTgThread(from); };
      list.appendChild(row);
    }
  },
  openTgThread(from) {
    const app = this;
    UI.openPanel('phone', '📱 ' + from, body => {
      const list = el('div', 'chat-list'); body.appendChild(list);
      if (from === 'Улицата') {
        const street = Save.data.msgs.msgr.filter(m => m.type === 'street');
        if (!street.length) list.appendChild(el('p', 'muted', 'Няма клиенти в момента. Купи стока от Чочо — телът на канала заговори.'));
        for (const m of street) {
          const left = Math.max(0, Math.round(m.expire - Save.data.playtime));
          const r = el('div', 'chat-row' + (m.status === 'new' ? ' hot' : ''));
          r.appendChild(el('div', 'chat-info', '<b>' + esc(m.name) + '</b><small>' + Economy.itemName(m.item) + ' ×' + (m.qty || 1) + ' · ' + m.price + ' € · ' + m.place[2] + (m.status === 'new' ? ' · ' + left + 'с' : m.status === 'accepted' ? ' · ОТИДИ! ' + left + 'с' : ' · ✔ сделка') + '</small>'));
          if (m.status === 'new') { r.appendChild(UI.btn('Приеми', 'primary small', () => { Phone.accept(m.id); app.openTgThread('Улицата'); }, false)); r.appendChild(UI.btn('Откажи', 'small', () => { m.status = 'expired'; if (Save.data.street) Save.data.street.declined++; Save.save(); app.openTgThread('Улицата'); }, false)); }
          else if (m.status === 'accepted') r.appendChild(UI.btn('Мястото 📍', 'small', () => { UI.toast('📍 ' + m.place[2] + ' — златният кръг на миникартата клатушка. ' + left + ' сек остават.', 4200); }));
          list.appendChild(r);
        }
        list.appendChild(el('p', 'small muted', 'Клиентите идват САМО тук, по Telegram — на улицата няма купувачи за тази стока. Срещата е по-тиха: топлина +12%. Репутация в канала: ' + ((Save.data.street || {}).rep || 0) + ' (по-големи поръчки с времето). Полицай наблизо пак те вижда.'));
      } else {
        Save.data.msgs.tg.filter(m => m.from === from).forEach(m => list.appendChild(el('div', 'msg me-in', '<b>' + esc(from) + '</b><span>' + esc(m.text) + '</span><small>' + esc(m.t) + '</small>')));
      }
      body.appendChild(el('button', 'btn small phone-back', '← Назад')).onclick = () => { SFX.play('click'); app.view = 'tg'; app.paint(); };
    }, { cls: 'phoneui' });
  },
  paintMsgr(body) {
    body.appendChild(el('h3', '', 'Месинджър'));
    const ms = Save.data.msgs.msgr.filter(m => m.type !== 'street' && m.status !== 'expired');
    if (!ms.length) body.appendChild(el('p', 'muted', 'Тишина. Децата още не са писали. Върви из света — телефонът звъни сам.'));
    const list = el('div', 'chat-list'); body.appendChild(list);
    for (const m of ms) {
      const row = el('div', 'chat-row' + (m.status === 'new' ? ' hot' : ''));
      row.appendChild(el('div', 'chat-ava kid', m.name[0]));
      const left = Math.max(0, Math.round(m.expire - Save.data.playtime));
      row.appendChild(el('div', 'chat-info', '<b>' + esc(m.name) + '</b><small>' + (m.status === 'new' ? 'иска: ' + Economy.itemName(m.item) + ' · среща ' + m.place[2] : m.status === 'accepted' ? 'ОТИДИ на ' + m.place[2] + ' · ' + left + 'с' : m.status === 'done' ? '✔ продадено' : 'пропусната среща') + '</small>'));
      if (m.status === 'new') row.appendChild(UI.btn('Приеми', 'primary small', () => { Phone.accept(m.id); }, false));
      else if (m.status === 'accepted') row.appendChild(UI.btn('Мястото 📍', 'small', () => { UI.toast('📍 ' + m.place[2] + ' (виж миникартата: белата точка клатушка). ' + left + ' сек остават.', 4000); }));
      list.appendChild(row);
    }
    body.appendChild(el('p', 'small muted', 'На срещата клиентът плаща с +25% надъвка. Ако закъсняеш — поръчката изгаря.'));
  },
  accept(id) {
    const m = Save.data.msgs.msgr.find(x => x.id === id); if (!m || m.status !== 'new') return;
    if (m.type === 'street' && Economy.count(m.item) < (m.qty || 1)) {
      SFX.play('deny');
      UI.toast('Нямаш достатъчно ' + Economy.itemName(m.item) + ': трябват ' + (m.qty || 1) + ', носиш ' + Economy.count(m.item) + '. Зареди от Чочо в Лозата и приеми после.', 4800);
      return;
    }
    m.status = 'accepted'; Quest.progress('meet1'); SFX.play('swoosh'); Save.save();
    UI.toast((m.type === 'street' ? '📱 ' : '💬 ') + 'Срещата е приета: ' + m.name + ' чака ' + m.place[2] + '. (златен кръг на миникартата)', 4500);
    if (Game.mapId === 'town') Game.spawnMeetingNpc(m);
    UI.hud();
    if (UI.isOpen('phone')) this.paint();
  },
  finishMeeting(id, sold) {
    const m = Save.data.msgs.msgr.find(x => x.id === id); if (!m) return;
    Game.removeMeetingNpc(id);
    m.status = sold ? 'done' : 'expired';
    if (sold && m.type === 'street') {
      // сделка по среща: по-тиха, но пак криминална; количеството >1 се взима от раницата
      const extra = Math.max(0, (m.qty || 1) - 1);
      if (extra) Economy.add(m.item, -Math.min(extra, Economy.count(m.item)));
      Save.data.crimes.sold += (m.qty || 1); Quest.progress('street1', m.qty || 1);
      if (!Save.data.street) Save.data.street = { rep: 0, done: 0, declined: 0 };
      Save.data.street.done++; Save.data.street.rep += 1 + Math.floor((m.qty || 1) / 2);
      Crime.add(12);
      TG.notify('Улицата', m.name + ': „Чисто. Ще пипна и други. Дръж канала топъл.“');
      const cop = Game.npcs.find(x => x.kind === 'police' && canSee(x, Game.player.x, Game.player.y, 7 * TILE));
      if (cop) { UI.toast('💸 СВИДЕТЕЛ! ' + cop.name + ' подуши сделката!', 3500); cop.detection = 100; }
    }
    if (sold) TG.notify(m.type === 'street' ? 'Улицата' : 'Месинджър', 'Среща с ' + m.name + ' — успешна сделка ✔', m.type === 'street'); // за улицата вече има реплика — без втори текст
    Save.save(); UI.hud();
  },
  // всеки кадър: нови клиенти (играчки по Месинджър, стока по Телеграм), изтичане на срещи
  update(dt) {
    const d = Save.data; if (!d.owned.phone) return;
    const active = d.msgs.msgr.filter(m => m.status === 'new').length;
    const inProgress = d.msgs.msgr.filter(m => m.status === 'accepted').length;
    if (active < 2 && inProgress < 2 && Game.state === 'play' && d.playtime >= d.msgs.nextClient) {
      d.msgs.nextClient = d.playtime + rand(110, 200);
      const item = choice(Object.keys(ITEMS).filter(k => ITEMS[k].k === 'toy' || ITEMS[k].k === 'craft'));
      const place = choice(PLACES);
      const m = { id: Date.now() + Math.random(), type: 'toy', name: choice(KID_NAMES), item, place, expire: d.playtime + rand(220, 340), status: 'new', map: 'town' };
      d.msgs.msgr.unshift(m); d.msgs.msgr = d.msgs.msgr.slice(0, 12);
      d.msgs.unread++; SFX.play('msg');
      UI.toast('💬 ' + m.name + ': „Искам ' + Economy.itemName(item) + '. Чакам те ' + place[2] + '.“', 5000);
      Save.news('Съобщение от ' + m.name + '.'); UI.hud();
    }
    // улични клиенти по Телеграм — идват, щом имаш връзки или стока
    if (Game.state === 'play' && (d.crimes.bought > 0 || Crime.hasShady())) {
      const streetActive = d.msgs.msgr.filter(m => m.type === 'street' && (m.status === 'new' || m.status === 'accepted')).length;
      if (!streetActive && d.playtime >= (d.msgs.nextStreet || 0)) {
        d.msgs.nextStreet = d.playtime + rand(140, 260);
        StreetMeet.request();
      }
    }
    for (const m of d.msgs.msgr) {
      if (m.status === 'accepted' && d.playtime > m.expire) {
        this.finishMeeting(m.id, false);
        UI.toast((m.type === 'street' ? '📱 ' : '💬 ') + m.name + ' си тръгна. „Закъсня!“ (срещата пропадна)', 4200);
        if (m.type !== 'street') Save.data.rep = Math.max(0, Save.data.rep - 1);
      } else if (m.status === 'new' && d.playtime > m.expire + 120) { m.status = 'expired'; }
    }
    d.msgs.msgr = d.msgs.msgr.filter(m => m.status !== 'expired' || d.playtime < m.expire + 600).slice(0, 12);
  }
};
UI.phone = () => Phone.open();
