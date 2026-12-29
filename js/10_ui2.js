'use strict';
/* =====================================================================
   10_ui2.js — нови панели: карта-игра със залог, рекламен мениджър, фуния, академия,
               freelance работа, редактор на сайт, доставчик, склад, мандра, терминал
   ===================================================================== */
const RBASE = { C: 2, R: 4, S: 6, U: 8 };
const STAT_NAME = { atk: 'Атака', def: 'Защита', mag: 'Магия' }, STAT_SHORT = { atk: 'Атк', def: 'Защ', mag: 'Маг' };
const CardGame = {
  // равномерно детерминирано „хеширане“ — картата винаги има едни и същи оценки
  chash(x, y) { let h = (Math.imul(x + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y + 0xc2b2ae35, 0x27d4eb2f)) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; },
  stats(c) { const b = (RBASE[c.r] || 2) + (c.holo ? 1 : 0) + Math.floor((c.grade || 0) / 3); return { atk: b + Math.floor(this.chash(c.id, 1) * 3), def: b + Math.floor(this.chash(c.id, 2) * 3), mag: b + Math.floor(this.chash(c.id, 3) * 3) }; },
  odds(tier) { return 1 + (tier || 0) * 0.3; },
  statLine(c) { const s = this.stats(c); return STAT_NAME.atk + ' ' + s.atk + ' · ' + STAT_NAME.def + ' ' + s.def + ' · ' + STAT_NAME.mag + ' ' + s.mag; },
  start(npc, stake) {
    const mine = shuffle(Save.data.cards.filter(c => !c.water && c.id !== (stake.card || null))); const hand = mine.slice(0, 5); const opp = [];
    for (let i = 0; i < 5; i++) { const r = weighted(npc.tier === 2 ? [['C', 40], ['R', 45], ['S', 13], ['U', 2]] : npc.tier === 1 ? [['C', 60], ['R', 32], ['S', 7], ['U', 1]] : [['C', 70], ['R', 25], ['S', 5], ['U', 0.5]]); const set = choice(Object.keys(CARD_SETS)); opp.push({ id: Save.data.cardSeq++, set, name: choice(CARD_SETS[set][r]), r, holo: Math.random() < 0.1, grade: 0 }); }
    Save.data.cardgame = { npc: npc.name, tier: npc.tier, hand, opp, round: 0, wins: 0, losses: 0, log: [], stake, oppStake: opp[Math.floor(Math.random() * 5)], reveal: -1, called: null };
    return Save.data.cardgame;
  },
  // картата, която противникът е сложил на масата този рунд (остава същата до края на рунда)
  current() {
    const g = Save.data.cardgame; if (g.reveal < 0 || g.reveal >= g.opp.length) { g.reveal = Math.floor(Math.random() * g.opp.length); g.called = null; }
    if (this.oppCalls() && !g.called) { const s = this.stats(g.opp[g.reveal]); g.called = Math.random() < 0.6 ? ['atk', 'def', 'mag'].reduce((a, b) => s[a] >= s[b] ? a : b) : choice(['atk', 'def', 'mag']); }
    return g.opp[g.reveal];
  },
  // на всеки втори рунд противникът назовава оценката (често най-силната на картата си, понякога блъфира)
  oppCalls() { return Save.data.cardgame.round % 2 === 1; },
  play(cardIdx, stat) {
    const g = Save.data.cardgame, op = this.current(), my = g.hand[cardIdx]; if (!my) return null;
    if (this.oppCalls()) stat = g.called;
    const ms = this.stats(my)[stat], os = this.stats(op)[stat]; const win = ms > os, tie = ms === os;
    if (win) g.wins++; else if (!tie) g.losses++;
    g.log.push({ my, op, stat, ms, os, win, tie }); g.hand.splice(cardIdx, 1); g.opp.splice(g.reveal, 1); g.reveal = -1; g.called = null; g.round++;
    return { my, op, stat, ms, os, win, tie };
  },
  // ако игра е прекъсната, залогът-карта се връща
  abandon() {
    const g = Save.data.cardgame; if (!g) return;
    if (g.stake.card && g.stake.cardObj && !Save.data.cards.some(c => c.id === g.stake.card)) Save.data.cards.push(g.stake.cardObj);
    delete Save.data.cardgame; Save.save();
  },
  finish() {
    const g = Save.data.cardgame; if (!g) return null; const win = g.wins > g.losses, tie = g.wins === g.losses; let text = '';
    if (g.stake.money) { const m = Math.min(g.stake.money, Save.data.money), gain = Math.round(g.stake.money * CardGame.odds(g.tier)); if (win) { Ledger.earn(gain, 'cards'); text = '+' + gain + ' лв'; } else if (!tie) { Ledger.spend(m, 'cards'); text = '−' + m + ' лв'; } else text = 'Без промяна.'; }
    else { if (win) { Save.data.cards.push(g.oppStake); text = 'Вземаш „' + g.oppStake.name + '“ (' + RARITY[g.oppStake.r].n + ')'; } else if (!tie) { text = 'Губиш залога си: „' + g.stake.cardName + '“'; } else text = 'Без промяна.'; }
    if (win) Save.data.duelsWon = (Save.data.duelsWon || 0) + 1; else if (!tie) Save.data.duelsLost = (Save.data.duelsLost || 0) + 1;
    if (win) Quest.progress('duel1');
    Save.save(); return { win, tie, text };
  }
};

Object.assign(UI, {
  // ---------- карти със залог ----------
  cardGame(npc) {
    this.openPanel('cardgame', 'Карти със залог срещу ' + npc.name, body => {
      const mine = Save.data.cards.filter(c => !c.water), old = Save.data.cardgame;
      if (old) {
        body.appendChild(el('p', 'big', 'Имаш незавършена игра с ' + esc(old.npc) + ' (рунд ' + Math.min(old.round + 1, 5) + ', ' + old.wins + ' : ' + old.losses + ').'));
        body.appendChild(this.btn('Продължи играта', 'primary', () => UI.cardGamePlay()));
        body.appendChild(this.btn('Откажи (залогът се връща)', '', () => { CardGame.abandon(); UI.cardGame(npc); }));
        return;
      }
      body.appendChild(el('p', 'big', '„Първо се играе! 5 рунда. Аз слагам картата си открита, ти избираш своя и оценка — по-високата печели рунда. Всяка карта се играе по веднъж. На всеки втори рунд аз назовавам оценката. Печелившът взима залога.“'));
      body.appendChild(el('p', 'muted', 'Силата на картата идва от рядкостта (+2/4/6/8), холото (+1) и оценката (до +3). Против големите деца трябват поне Rare карти. В ръката ти влизат 5 случайни карти от колекцията.'));
      const tier = npc.tier || 0, odds = CardGame.odds(tier);
      body.appendChild(el('p', 'big', esc(npc.name) + ' е ' + ['новобранец (слаби карти, залог 1:1)', 'напреднал (по-силни карти, печелиш ' + odds.toFixed(1) + '× залога)', 'шампион (силни карти, печелиш ' + odds.toFixed(1) + '× залога)'][tier] + '.'));
      const r = el('div', 'btn-row'); body.appendChild(r);
      [20, 50, 100].forEach(m => r.appendChild(this.btn(m + ' лв' + (tier ? ' → печелиш ' + Math.round(m * odds) + ' лв' : ''), 'primary', () => { if (Save.data.money < m) return UI.toast('Нямаш ' + m + ' лв.'); CardGame.start(npc, { money: m }); UI.cardGamePlay(); }, Save.data.money < m)));
      r.appendChild(this.btn('Карта срещу карта', 'primary', () => { UI.cardGameStake(npc); }, mine.length < 2));
    });
  },
  cardGameStake(npc) {
    this.openPanel('cardgame', 'Избери карта за залог', body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.cardGame(npc)));
      const list = el('div', 'ccards'); body.appendChild(list);
      Save.data.cards.filter(c => !c.water).slice(0, 18).forEach(c => { const w = el('div', 'ccard-wrap'); w.innerHTML = this.cardHtml(c, '<div class="stats">' + CardGame.statLine(c) + '</div>'); w.appendChild(this.btn('Залагам', 'small', () => { Save.data.cards = Save.data.cards.filter(x => x.id !== c.id); CardGame.start(npc, { card: c.id, cardName: c.name, cardObj: c }); UI.cardGamePlay(); })); list.appendChild(w); });
    });
  },
  cardGamePlay() {
    const g = Save.data.cardgame; if (!g) return;
    if (g.round >= 5 || !g.hand.length || !g.opp.length) { this.cardGameEnd(); return; }
    const op = CardGame.current(), called = CardGame.oppCalls();
    this.openPanel('cardgame', 'Рунд ' + (g.round + 1) + '/5 · Ти ' + g.wins + ' : ' + g.losses + ' · ' + g.npc, body => {
      body.appendChild(el('p', 'muted', called ? 'Този рунд ' + esc(g.npc) + ' назовава оценката: ' + STAT_NAME[g.called] + '. Избери картата, с която да я изиграеш.' : 'Той е сложил картата си открита. Избери своя карта и оценка — по-високата печели рунда. Пази силните карти за по-късно.'));
      body.appendChild(el('p', 'small muted', 'На масата е картата му (остават му ' + g.opp.length + '):'));
      body.appendChild(el('div', 'ccard-wrap', this.cardHtml(op, '<div class="stats">' + CardGame.statLine(op) + '</div>')));
      body.appendChild(el('p', 'small muted', 'Твоята ръка — ' + g.hand.length + ' карти. Всяка се играе по веднъж.'));
      const list = el('div', 'ccards'); body.appendChild(list);
      g.hand.forEach((c, i) => {
        const s = CardGame.stats(c), w = el('div', 'ccard-wrap'), acts = el('div', 'acts'); w.innerHTML = this.cardHtml(c, '<div class="stats">' + CardGame.statLine(c) + '</div>'); w.appendChild(acts);
        (called ? ['atk'] : ['atk', 'def', 'mag']).forEach(st => acts.appendChild(this.btn(called ? 'Играй' : STAT_SHORT[st] + ' ' + s[st], st === 'atk' && called ? 'primary small' : 'small', () => { const r = CardGame.play(i, st); UI.cardGameRound(r); })));
        list.appendChild(w);
      });
      const last = g.log[g.log.length - 1]; if (last) body.appendChild(el('p', 'small muted', 'Минал рунд: ' + last.my.name + ' (' + last.ms + ') срещу ' + last.op.name + ' (' + last.os + ') → ' + (last.tie ? 'равен' : last.win ? 'печелиш' : 'губиш')));
    });
  },
  cardGameRound(r) {
    const g = Save.data.cardgame;
    this.openPanel('cardgame', 'Резултат от рунда', body => {
      const row = el('div', 'duel'); body.appendChild(row);
      row.appendChild(el('div', 'ccard-wrap', '<small>Твоята карта</small>' + this.cardHtml(r.my, '<div class="stats">' + CardGame.statLine(r.my) + '</div>')));
      row.appendChild(el('div', 'ccard-wrap', '<small>Картата на ' + esc(g.npc) + '</small>' + this.cardHtml(r.op, '<div class="stats">' + CardGame.statLine(r.op) + '</div>')));
      body.appendChild(el('p', 'big', STAT_NAME[r.stat] + ': ' + r.ms + ' срещу ' + r.os + ' → ' + (r.tie ? 'Равен рунд.' : r.win ? 'Печелиш рунда! ' + choice(['„Как?!“', 'Опонентът преглъщна.', 'Чисто.']) : 'Губиш рунда. ' + choice(['„Ха!“', 'Опонентът се ухилва.', 'Болка.']))));
      const alive = g.round >= 5 || !g.hand.length || !g.opp.length;
      body.appendChild(this.btn(alive ? 'Край на играта' : 'Следващ рунд', 'primary', () => alive ? UI.cardGameEnd() : UI.cardGamePlay()));
    });
  },
  cardGameEnd() {
    const g = Save.data.cardgame, res = CardGame.finish(); delete Save.data.cardgame;
    this.openPanel('cardgame', 'Край: ' + g.wins + ' : ' + g.losses, body => {
      body.appendChild(el('p', 'big', (res.win ? 'Печелиш! ' : res.tie ? 'Равна игра. ' : 'Загубиш. ') + res.text));
      body.appendChild(this.btn('Още една', 'primary', () => { const n = Game.npcs.find(x => x.name === g.npc); if (n) UI.cardGame(n); else UI.closeAll(); }));
      body.appendChild(this.btn('Довиждане', '', () => { UI.closeAll(); UI.hud(); }));
    });
    UI.hud();
  },

  // ---------- рекламен мениджър ----------
  adsManager() {
    this.openPanel('os', 'ЛайкБук Ads Мениджър', body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
      const A = Save.data.ads;
      body.appendChild(el('p', 'muted', 'Дневен бюджет се харчи всеки ден (спи у дома, за да мине ден). Всяка конверсия става истинска поръчка в „МоятСайт“ — ' + (Site.ivanActive() ? 'Иван я изпраща автоматично и парите влизат в баланса (виж Бизнес центъра → Сайт).' : 'обработи я ръчно или наеми Иван, за да влизат парите сами.') + ' CPM = цена/1000 показа · CTR = кликове/покази · CPC = цена/клик · CPA = цена/поръчка · ROAS = стойност на поръчките/разход.'));
      if (!Save.data.site.created || !Save.data.site.items.length) body.appendChild(el('p', 'big', '⚠ Нямаш активни обяви в сайта — кампаниите са на пауза и НЕ харчат бюджет. Добави продукти в „МоятСайт“.'));
      const sum = Save.data.ads.summary;
      if (sum && sum.conv) body.appendChild(el('div', 'auto-banner ok', '📣 Последен ден: <b>' + sum.conv + ' поръчки от реклами</b> (разход ' + (sum.cost || 0) + ' лв) · чакащи в сайта: ' + Save.data.site.orders.length + ' · баланс: ' + Save.data.money + ' лв.'));
      const list = el('div', 'camps'); body.appendChild(list);
      if (!A.campaigns.length) list.appendChild(el('p', 'muted', 'Няма кампании. Създай първата.'));
      A.campaigns.forEach((c, i) => {
        const box = el('div', 'camp'); list.appendChild(box);
        box.appendChild(el('div', 'camp-head', '<b>' + esc(c.name) + '</b> <small>' + AUDIENCES[c.audience].n + ' · ' + CREATIVES[c.creative].n + ' · ' + c.daily + ' лв/ден · оставащи дни: ' + c.daysLeft + (c.paused ? ' · ПАУЗИРАНА (няма пари)' : '') + '</small>'));
        if (c.daysLeft > 0) box.appendChild(this.btn('Спри кампанията', 'small', () => { c.daysLeft = 0; Save.save(); UI.adsManager(); }));
        if (c.results.length) {
          const t = el('table', 'metrics'); box.appendChild(t);
          t.innerHTML = '<tr><th>Ден</th><th>Разход</th><th>Покази</th><th>Кликове</th><th>CTR</th><th>CPC</th><th>CPM</th><th>Поръчки</th><th>CPA</th><th>ROAS</th></tr>' + c.results.slice(-7).reverse().map(r => '<tr><td>' + r.day + '</td><td>' + r.cost + '</td><td>' + r.imp + '</td><td>' + r.clicks + '</td><td>' + r.ctr.toFixed(1) + '%</td><td>' + r.cpc.toFixed(2) + '</td><td>' + r.cpm.toFixed(2) + '</td><td>' + r.conv + '</td><td>' + (r.cpa ? r.cpa.toFixed(1) : '—') + '</td><td style="color:' + (r.roas >= 1 ? '#5cf2a8' : '#ff8a8a') + '">' + r.roas.toFixed(2) + '</td></tr>').join('');
        }
      });
      body.appendChild(el('h3', '', 'Нова кампания'));
      const name = el('input', 'inp'); name.placeholder = 'Име на кампанията'; body.appendChild(name);
      const row = el('div', 'form-grid'); body.appendChild(row);
      const sel = (opts, def) => { const s = el('select', 'inp'); for (const k in opts) s.add(new Option(opts[k].n, k)); s.value = def; return s; };
      const aud = sel(AUDIENCES, 'parents'), cre = sel(CREATIVES, 'image'), daily = el('input', 'inp'), days = el('input', 'inp');
      daily.type = 'number'; daily.value = 10; days.type = 'number'; days.value = 3;
      row.appendChild(el('label', '', 'Аудитория')); row.appendChild(aud); row.appendChild(el('label', '', 'Креатив')); row.appendChild(cre); row.appendChild(el('label', '', 'Дневен бюджет (лв)')); row.appendChild(daily); row.appendChild(el('label', '', 'Дни')); row.appendChild(days);
      body.appendChild(this.btn('Стартирай кампания', 'primary', () => {
        const d = Math.max(1, Math.floor(+daily.value || 0)), n = Math.max(1, Math.floor(+days.value || 0));
        if (Save.data.money < d) return UI.toast('Трябва ти поне ' + d + ' лв за първия ден.');
        A.campaigns.push({ id: Date.now(), name: name.value.trim() || 'Кампания ' + (A.campaigns.length + 1), audience: aud.value, creative: cre.value, daily: d, daysLeft: n, spent: 0, results: [] });
        SFX.play('coin'); UI.toast('Кампанията тръгна. Утре ще видиш първите числа. (Лягай си, за да ускориш.)'); UI.adsManager();
      }));
      body.appendChild(this.btn('Фуния (TOFU/MOFU/BOFU)', '', () => UI.funnel()));
    }, { cls: 'os' });
  },
  funnel() {
    const f = Save.data.funnel;
    this.openPanel('os', 'Маркетингова фуния', body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.adsManager()));
      body.appendChild(el('p', 'muted', 'Фунията е пътят на клиента: TOFU (откриване) → MOFU (обмисляне) → BOFU (купуване). Всеки етап дава бонус към всички кампании — избери по една тактика на етап (плаща се веднъж).'));
      const viz = el('div', 'funnel-viz'); body.appendChild(viz);
      const paint = () => {
        viz.innerHTML = '';
        [['tofu', 'TOFU · Осведоменост'], ['mofu', 'MOFU · Обмисляне'], ['bofu', 'BOFU · Решение']].forEach(([k, label], i) => {
          const stage = el('div', 'fstage', '<b>' + label + '</b><span>' + (f[k] ? FUNNEL[k].find(x => x.id === f[k]).n : 'не е избрал') + '</span>'); viz.appendChild(stage);
          if (i < 2) viz.appendChild(el('div', 'farrow', '↓'));
        });
      };
      paint();
      for (const stage of ['tofu', 'mofu', 'bofu']) {
        body.appendChild(el('h3', '', ({ tofu: 'TOFU', mofu: 'MOFU', bofu: 'BOFU' })[stage]));
        const row = el('div', 'btn-row'); body.appendChild(row);
        FUNNEL[stage].forEach(opt => row.appendChild(this.btn(opt.n + (opt.cost ? ' (' + opt.cost + ' лв)' : ''), f[stage] === opt.id ? 'primary' : '', () => {
          if (f[stage] === opt.id) return; if (Save.data.money < opt.cost) return UI.toast('Нямаш ' + opt.cost + ' лв.');
          Ledger.spend(opt.cost, 'ads'); f[stage] = opt.id; SFX.play('coin'); Save.save(); UI.funnel();
        })));
      }
      const fb = Daily.funnelBonus(); body.appendChild(el('p', 'small muted', 'Бонуси: CTR ×' + fb.ctr.toFixed(2) + ' · конверсия ×' + fb.cvr.toFixed(2) + ' · средна поръчка ×' + fb.aov.toFixed(2)));
    }, { cls: 'os' });
  },

  // ---------- академия ----------
  academy() {
    this.openPanel('os', 'Академия „Тошо Университи“', body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
      body.appendChild(el('p', 'muted', 'Всичко е свободно за ползване БЕЗ курсове — Академията те учи реалните похвати и дава бонуси.'));
      for (const id in COURSES) {
        const c = COURSES[id], done = Save.data.cert[c.cert];
        const box = el('div', 'camp'); body.appendChild(box);
        box.appendChild(el('div', 'camp-head', '<b>' + c.title + '</b> <small>' + (done ? '✓ Сертификат' : c.lessons.length + ' урока + тест') + '</small>'));
        box.appendChild(this.btn(done ? 'Прегледай уроците' : 'Започни', 'primary small', () => UI.course(id)));
      }
      body.appendChild(el('p', 'small muted', 'Бонуси: маркетинг → +30% конверсия на рекламите; уеб → +25% заплата от freelance работа; логистика → наполовина по-малко дефектни пратки.'));
    }, { cls: 'os' });
  },
  course(id, step) {
    const c = COURSES[id]; step = step || 0;
    this.openPanel('os', c.title, body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.academy()));
      if (step < c.lessons.length) {
        body.appendChild(el('h3', '', 'Урок ' + (step + 1) + '/4: ' + c.lessons[step][0]));
        body.appendChild(el('p', '', esc(c.lessons[step][1]).replace(/`([^`]+)`/g, '<code>$1</code>')));
        body.appendChild(this.btn(step === c.lessons.length - 1 ? 'Към финалния тест' : 'Следващ урок', 'primary', () => UI.course(id, step + 1)));
      } else this.test(id, body);
    }, { cls: 'os' });
  },
  test(id, body) {
    const c = COURSES[id]; const answers = new Array(c.test.length).fill(-1); let q = 0;
    const paint = () => {
      body.innerHTML = ''; const back = this.btn('← Назад', 'small', () => UI.academy()); body.appendChild(back);
      if (q >= c.test.length) {
        const ok = Learn.checkTest(c, answers), pass = ok >= Math.max(3, Math.ceil(c.test.length * 0.75));
        if (pass && !Save.data.cert[c.cert]) { Save.data.cert[c.cert] = true; Save.save(); SFX.play('ur'); Save.news('Сертификат: ' + c.title); }
        body.appendChild(el('p', 'big', 'Резултат: ' + ok + '/' + c.test.length + (pass ? ' — СЕРТИФИКАТ! ' + (c.cert === 'marketing' ? 'Рекламите ти конвертират с +30%.' : 'Отключени: freelance работа и редактор на сайта.') : ' — трябва поне 5 верни. Прочети уроците пак.')));
        if (!pass) body.appendChild(this.btn('Опитай пак', 'primary', () => UI.course(id, c.lessons.length)));
        body.appendChild(this.btn('Към академията', '', () => UI.academy()));
        return;
      }
      const Q = c.test[q]; body.appendChild(el('p', 'muted', 'Въпрос ' + (q + 1) + '/' + c.test.length));
      body.appendChild(el('p', 'big', Q[0]));
      Q[1].forEach((opt, i) => body.appendChild(this.btn('<code>' + esc(opt) + '</code>', answers[q] === i ? 'primary' : '', () => { answers[q] = i; q++; paint(); })));
      if (q > 0) body.appendChild(this.btn('← Предишен', 'small', () => { q--; paint(); }));
    };
    paint();
  },

  // ---------- freelance работа ----------
  jobs() {
    this.openPanel('os', 'Работа — сайтове за клиенти', body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
      body.appendChild(el('p', 'muted', 'Клиентът иска сайт. Избираш правилния код стъпка по стъпка. Всяка грешка струва 15% от цената. Сертификатът по уеб разработка дава +25% заплата. Накрая виждаш истинския резултат.'));
      JOBS.forEach(j => { const done = Learn.jobsDone().includes(j.id), row = el('div', 'client'); row.appendChild(el('div', '', '<b>' + j.client + '</b><small>' + j.brief + ' · ' + j.pay + ' лв' + (done ? ' · готово ✓' : '') + '</small>')); row.appendChild(this.btn(done ? 'Готово' : 'Поеми поръчката', 'primary small', () => { Learn.takeJob(j); UI.jobStep(); }, done)); body.appendChild(row); });
    }, { cls: 'os' });
  },
  jobStep(result) {
    const st = Save.data.job; if (!st) return UI.jobs();
    const job = JOBS.find(j => j.id === st.id);
    if (st.step >= job.steps.length) { this.jobDone(job); return; }
    const step = job.steps[st.step];
    this.openPanel('os', job.client + ' — стъпка ' + (st.step + 1) + '/' + job.steps.length, body => {
      body.appendChild(this.btn('← Откажи', 'small', () => { delete Save.data.job; UI.jobs(); }));
      body.appendChild(el('p', 'big', step.title));
      if (result) body.appendChild(el('p', result.ok ? 'reply ok' : 'reply', esc((result.ok ? 'Вярно! ' : '') + result.why).replace(/`([^`]+)`/g, '<code>$1</code>')));
      const opts = shuffle(step.options.map((o, i) => [o, step.options.indexOf(o)]));
      opts.forEach(([code]) => body.appendChild(this.btn('<pre class="code">' + esc(code) + '</pre>', '', () => { const r = Learn.answer(step.options.indexOf(code)); UI.jobStep(r); })));
      body.appendChild(el('p', 'small muted', 'Грешки: ' + st.mistakes));
    }, { cls: 'os' });
  },
  jobDone(job) {
    const st = Save.data.job, page = '<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui;padding:16px;background:#fff8ea;color:#222} table{border-collapse:collapse} td,th{border:1px solid #999;padding:4px 10px}</style></head><body>' + st.code.join('\n') + '</body></html>', pay = Learn.finishJob();
    this.openPanel('os', 'Готово: ' + job.client, body => {
      body.appendChild(el('p', 'big', 'Сайтът е готов и работи. Клиентът плаща <b>' + pay + ' лв</b>' + (st.mistakes ? ' (−15% за всяка грешка)' : '') + '. ' + choice(['„Точно така го исках!“', '„По-добре от това, което прави братовчед ми.“', '„Ще те препоръчам на всички в кооперацията.“'])));
      const f = el('iframe', 'preview'); f.setAttribute('sandbox', 'allow-scripts'); f.srcdoc = page; body.appendChild(f);
      body.appendChild(this.btn('Друга поръчка', 'primary', () => UI.jobs()));
    }, { cls: 'os' });
    UI.hud();
  },

  // ---------- редактор на сайта ----------
  editor() {
    if (!Save.data.site.html) Save.data.site.html = DEFAULT_HERO;
    this.openPanel('os', 'Редактор — начална страница на ' + (Save.data.site.name || 'сайта'), body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
      body.appendChild(el('p', 'muted', 'Пишеш истински HTML/CSS за началната секция. Списъкът с обяви се добавя автоматично. Качеството (заглавие, текст, картина с alt, бутон, стил, клас) увеличава трафика.'));
      const ta = el('textarea', 'inp code'); ta.value = Save.data.site.html; ta.rows = 10; body.appendChild(ta);
      const wrap = el('div', 'editor'); body.appendChild(wrap);
      const fr = el('iframe', 'preview'); fr.setAttribute('sandbox', ''); wrap.appendChild(fr);
      const q = el('div', 'quality'); wrap.appendChild(q);
      const paint = () => {
        Save.data.site.html = ta.value; const r = Learn.quality(ta.value); Save.data.site.quality = r.score; Save.save();
        fr.srcdoc = Learn.buildPage(ta.value, Save.data.site.items);
        q.innerHTML = '<b>Качество: ' + r.score + '/6</b> (трафик ×' + (1 + r.score * 0.08).toFixed(2) + ')<br>' + ['<h1> заглавие', '<p> текст', '<img> с alt="..."', 'бутон или връзка', '<style> стил', 'class="..."'].map((t, i) => '<span class="' + (r.checks[i] ? 'ok' : '') + '">' + (r.checks[i] ? '✓' : '○') + ' ' + esc(t) + '</span>').join('<br>');
      };
      ta.addEventListener('input', paint); paint();
    }, { cls: 'os' });
  },


  // ---------- склад ----------
  warehouse() {
    this.openPanel('wh', 'Складът', body => {
      body.appendChild(el('p', 'muted', 'Складът пази нещата ти. Откраднати или купени — тук никой не ги отнема. Прехвърляй между раницата, рафта у дома, буса (99) и склада. Новият внос идва директно тук.'));
      const grid = el('div', 'wh-grid'); body.appendChild(grid);
      const paint = () => {
        grid.innerHTML = '';
        const col = (title, src, move) => { const c = el('div', 'wh-col'); c.appendChild(el('h3', '', title)); let any = false; for (const id in src) if (src[id] > 0) { any = true; const r = el('div', 'client'); r.appendChild(el('div', 'with-spr', Sprites.img(id, 'small') + '<div><b>' + Economy.itemName(id) + '</b> ×' + src[id] + '</div>')); r.appendChild(this.btn('Прехвърли', 'small', () => { move(id); Save.save(); paint(); UI.hud(); })); c.appendChild(r); } if (!any) c.appendChild(el('p', 'small muted', 'празно')); grid.appendChild(c); };
        col('В раницата → склад', Save.data.inv, id => { const n = Save.data.inv[id]; Save.data.wh[id] = (Save.data.wh[id] || 0) + n; delete Save.data.inv[id]; });
        col('На рафта у дома → склад', Save.data.logistics.shelf, id => { Economy.transfer('shelf', 'wh', id, 9999); });
        col('В буса (' + Economy.vanCargoCount() + '/99) → склад', Save.data.logistics.vanCargo, id => { Economy.transfer('van', 'wh', id, 9999); });
        col('В склада → раница', Save.data.wh, id => { const n = Save.data.wh[id]; Economy.add(id, n); delete Save.data.wh[id]; });
      };
      paint();
    }, { cls: 'wide' });
  },
  // ---------- мандра ----------
  dairy() {
    this.openPanel('dairy', 'Мандра „Зорница“ — затворен цикъл', body => {
      if (!Save.data.owned.dairy) { body.appendChild(el('p', 'big', 'Мандрата се купува от Агро-щанда (3000 лв). С нею млякото става сирене, вълната — пуловер, трюфелите — масло.')); return; }
      body.appendChild(el('p', 'muted', 'Продуктите от животните се преработват в по-скъпи. Суровините се взимат от раницата, рафта у дома или склада. Иван събира продукцията сам на рафта/в склада.'));
      const list = el('div', 'shop-list'); body.appendChild(list);
      PROCESS.forEach(p => { const need = Object.keys(p.need).map(k => Economy.itemName(k) + ' ' + Economy.total(k) + '/' + p.need[k]).join(', '), row = el('div', 'shop-row'); row.appendChild(el('div', 'shop-name with-spr', Sprites.img(p.out) + '<div><b>' + p.n + '</b><small>~' + p.v + ' лв · нужно: ' + need + '</small></div>')); row.appendChild(this.btn('Направи', 'primary', () => { if (Daily.process(p)) { UI.toast('Готово: ' + p.n + '. ' + choice(['Мирише на село.', 'Баба ти би се гордяла.', 'Кравата одобрява.'])); UI.dairy(); UI.hud(); } else UI.toast('Липсват суровини.'); }, !Daily.canProcess(p))); list.appendChild(row); });
      body.appendChild(this.btn('Обяви продуктите в сайта', '', () => { for (const p of PROCESS) if (Economy.total(p.out) && !Save.data.site.items.some(x => x.item === p.out)) Save.data.site.items.push({ item: p.out, price: p.v }); Save.save(); UI.toast('Обявено в сайта.'); }));
    });
  },

  // ---------- чийтове (демо) ----------
  cheats() {
    this.openPanel('cheats', 'Чийтове (демо)', body => {
      body.appendChild(el('p', 'muted', 'Това е демо — понякога просто трябват пари. Банката в главата ти работи денонощно.'));
      body.appendChild(this.btn('+1000 лв', 'primary', () => { Ledger.earn(1000, 'cheat'); SFX.play('coin'); Save.save(); UI.hud(); UI.toast('+1000 лв. Тошо, откъде ти са тия пари?'); UI.cheats(); }));
      body.appendChild(this.btn('+10 000 лв', '', () => { Ledger.earn(10000, 'cheat'); SFX.play('coin'); Save.save(); UI.hud(); UI.toast('+10 000 лв. Вече си банкер.'); UI.cheats(); }));
      body.appendChild(this.btn('5 пакета карти (50 карти)', '', () => { for (let i = 0; i < 5; i++) Cards.openPack(false); Cards.checkSets(); SFX.play('pack'); Save.save(); UI.toast('50 карти. Сивчо е ревнив.'); UI.cheats(); }));
      body.appendChild(this.btn('Изчисти предупрежденията и топлината', '', () => { Save.data.warnings = 0; Save.data.police.heat = 0; Save.save(); UI.hud(); UI.toast('Учителките и полицията забравиха. Този път.'); UI.cheats(); }));
      body.appendChild(this.btn('Тест: арест от полицията (затвор)', '', () => { Police.testArrest(); }));
      body.appendChild(this.btn('Купи имение безплатно (тест)', '', () => { Save.data.owned.villa = true; Save.save(); UI.toast('🏛 Вила Тошо е добавена (другия град, горе вдясно).'); UI.cheats(); }, Save.data.owned.villa));
      body.appendChild(this.btn('Тест: обяви + купувач на ОЛХ', '', () => { Save.data.olx.list.push({ id: Date.now(), itemId: 'plush', price: 12 }); OLX.nextBuyer = 0; OLX.update(1); Save.save(); UI.toast('Провери Телеграм и ОЛХ → Съобщения.'); UI.cheats(); }));
      body.appendChild(this.btn('← Назад', 'small', () => UI.pauseMenu()));
    });
  },

  // ---------- терминал ----------
  terminal() {
    this.openPanel('os', 'Терминал', body => {
      body.appendChild(this.btn('← Назад', 'small', () => UI.os()));
      const out = el('div', 'term'); body.appendChild(out);
      const inp = el('input', 'inp'); inp.placeholder = 'help'; body.appendChild(inp);
      const line = (t, cls) => { const d = el('div', 'tline ' + (cls || ''), t); out.appendChild(d); out.scrollTop = out.scrollHeight; };
      line('Костенурка ОС 95 — терминал. Напиши help.', 'dim');
      inp.onkeydown = e => { if (e.key !== 'Enter') return; const c = inp.value; inp.value = ''; line('$ ' + esc(c)); const r = termCommand(c); if (r === '__CLEAR__') out.innerHTML = ''; else line(esc(r).replace(/\n/g, '<br>')); };
    }, { cls: 'os' });
  }
});
function npcName(g) { return g.npc; }
