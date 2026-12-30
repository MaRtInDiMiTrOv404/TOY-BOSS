'use strict';
/* =====================================================================
   02_world.js — плочки, град (с ферма), къща, другият град, интериори, врати
   ===================================================================== */
// Г трева, C цветя, R път, S тротоар, F ограда, T дърво, W вода, B пейка, N кош, A пясъчник,
// P меко покритие, H стена, D врата, X бункер, K киоск, L улична лампа, Y сенокос, O корито, U врата на кошарата
// интериори: . под, r килим, I рафт играчки, J рафт материали, M работна маса, E сандък, Q щанд, Z подиум,
// d изход, c компютър, t телевизор, e легло, k кухня
// друг град: m пазар за животни, a агро-щанд, y сено
const SOLID = 'FTWBNHKIJMEQZtekmayviuswpf'; // p=бензинова колонка, f=риболовен кей // k=кухня, Q=щанд (цех/бистро/автосалон ползват NPC + щанд)
const MAPS = {};

function rect(g, x, y, w, h, ch) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = ch; }
function outline(g, x, y, w, h, ch) { for (let i = x; i < x + w; i++) { g[y][i] = ch; g[y + h - 1][i] = ch; } for (let j = y; j < y + h; j++) { g[j][x] = ch; g[j][x + w - 1] = ch; } }
function blank(w, h, fill) { const g = []; for (let y = 0; y < h; y++) g.push(new Array(w).fill(fill)); return g; }

function buildTown() {
  const W = 200, H = 84, g = blank(W, H, 'G');
  rect(g, 0, 40, W, 4, 'R'); rect(g, 58, 0, 4, H, 'R');
  rect(g, 0, 38, W, 2, 'S'); rect(g, 0, 44, W, 2, 'S'); rect(g, 56, 0, 2, H, 'S'); rect(g, 62, 0, 2, H, 'S');
  // v5.7: тротоарите не трябва да режат пътищата — преди вертикалният
  // тротоар минаваше през хоризонталния път (и обратно) и колите караха
  // върху тротоарни плочки в кръстовището. Пътищата се налагат отново.
  rect(g, 0, 40, W, 4, 'R'); rect(g, 58, 0, 4, H, 'R');
  // детска градина
  outline(g, 5, 4, 46, 32, 'F'); rect(g, 46, 35, 3, 1, 'S'); rect(g, 46, 36, 3, 2, 'S');
  rect(g, 9, 6, 27, 13, 'H'); g[18][22] = 'D';
  rect(g, 8, 24, 8, 5, 'A'); rect(g, 26, 22, 20, 10, 'P');
  [[40, 7], [45, 7], [46, 11], [7, 8], [7, 15], [42, 20]].forEach(([x, y]) => g[y][x] = 'T');
  g[20][18] = 'B'; g[20][32] = 'B';
  // къща, гараж, бункер, паркинг
  rect(g, 70, 8, 15, 11, 'H'); g[18][77] = 'D';
  rect(g, 87, 8, 9, 9, 'H'); g[16][91] = 'X';
  rect(g, 97, 9, 8, 8, 'S');
  // магазин, търг, училище, киоск
  rect(g, 70, 26, 11, 9, 'H'); g[34][75] = 'D';
  rect(g, 96, 26, 15, 11, 'H'); g[36][103] = 'D';
  rect(g, 112, 26, 8, 9, 'H'); g[34][116] = 'D';
  rect(g, 70, 50, 35, 17, 'H'); g[66][87] = 'D';
  rect(g, 66, 58, 2, 2, 'K');
  // Районно управление (полицията)
  rect(g, 122, 26, 8, 8, 'H');
  // Митница / логистичен двор — вносът без склад се взима оттук с буса
  rect(g, 134, 26, 10, 9, 'H'); g[34][139] = 'u';
  rect(g, 132, 35, 14, 3, 'S'); rect(g, 137, 38, 5, 2, 'S');
  // Цех за играчки (индустриален район, север) + Бистро (център) + Автосалон (югоизток)
  rect(g, 124, 6, 16, 11, 'H'); g[16][132] = 'D'; rect(g, 126, 17, 13, 2, 'S');
  rect(g, 83, 26, 10, 9, 'H'); g[34][87] = 'D';
  rect(g, 146, 52, 16, 10, 'H'); g[61][153] = 'D'; rect(g, 144, 62, 20, 3, 'S');
  // Магазин за оръжия „Точен изстрел“ (югоизток, до автосалона) — v5.4
  rect(g, 130, 58, 12, 8, 'H'); g[65][136] = 'D'; rect(g, 129, 66, 14, 2, 'S'); g[67][129] = 'i'; // табела „🔫 ОРЪЖИЯ“
  // Бензиностанция „Тошо Петрол“ (югоизток, до автосалона) — v5.5 гориво
  rect(g, 168, 58, 14, 8, 'H'); rect(g, 167, 66, 16, 3, 'S');
  g[67][171] = 'p'; g[67][176] = 'p'; g[66][166] = 'i'; // колонки + табела „⛽ БЕНЗИНОСТАНЦИЯ“
  // Квартал „Лозата“ — съмнителната част на града
  outline(g, 108, 50, 19, 15, 'F');
  g[50][114] = 'G'; g[50][115] = 'G'; g[50][116] = 'G'; g[64][114] = 'G'; g[64][115] = 'G'; g[64][116] = 'G';
  rect(g, 110, 52, 8, 6, 'H');
  g[60][112] = 'B'; g[60][120] = 'B'; g[62][124] = 'N'; g[52][125] = 'N'; g[59][111] = 'T'; g[61][122] = 'T';
  // парк
  rect(g, 28, 46, 1, 14, 'S'); rect(g, 8, 60, 43, 1, 'S'); rect(g, 46, 46, 1, 14, 'S');
  rect(g, 30, 64, 3, 3, 'W'); rect(g, 10, 62, 12, 11, 'P'); rect(g, 40, 70, 5, 3, 'A');
  [[24, 62], [34, 62], [22, 74], [36, 74], [64, 36], [54, 36], [98, 38], [112, 46]].forEach(([x, y]) => g[y][x] = 'B');
  [[66, 46], [8, 36], [52, 46], [112, 38], [74, 46], [52, 72], [12, 58], [36, 58], [50, 66], [36, 46], [108, 46]].forEach(([x, y]) => g[y][x] = 'N');
  // фермерски район
  outline(g, 146, 12, 36, 26, 'F'); g[37][163] = 'S'; g[37][164] = 'S';
  rect(g, 152, 16, 12, 8, 'H'); g[23][157] = 'U';
  g[20][166] = 'O';
  rect(g, 126, 50, 10, 6, 'Y');
  rect(g, 172, 52, 6, 4, 'W'); g[57][175] = 'B';
  rect(g, 184, 14, 4, 4, 'H');
  [[148, 14], [180, 14], [147, 34], [180, 34], [140, 28], [190, 30], [124, 20], [135, 15], [165, 60], [150, 65]].forEach(([x, y]) => g[y][x] = 'T');
  g[36][150] = 'B'; g[60][124] = 'N';
  // улични лампи
  for (let x = 12; x < W; x += 16) { g[37][x] = 'L'; g[46][x + 8] = 'L'; }
  g[39][198] = 'i'; g[44][198] = 'i'; // знаци „→ Другият град“
  g[80][55] = 'i'; g[80][64] = 'i'; // знаци към гората (на юг по булеварда)
  g[39][146] = 'i'; // табела „🐐 КОШАРА“ при фермата
  g[63][143] = 'i'; // табела „🏍 АВТОСАЛОН“
  g[18][124] = 'i'; // табела „ЦЕХ“
  for (let y = 12; y < H; y += 16) { g[y][55] = 'L'; g[y][64] = 'L'; }
  // дървета и цветя
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'G') continue;
    const inYard = x >= 6 && x <= 49 && y >= 5 && y <= 34, inParkPlay = x >= 9 && x <= 23 && y >= 61 && y <= 74, inPasture = x >= 147 && x <= 180 && y >= 13 && y <= 36, inAlley = x >= 109 && x <= 125 && y >= 51 && y <= 63, inVillaZone = x >= 122 && x <= 130 && y >= 25 && y <= 34;
    const h = hash2(x, y);
    if (!inYard && !inParkPlay && !inPasture && !inAlley && !inVillaZone && h > 0.955) g[y][x] = 'T';
    else if (h > 0.86 && h < 0.92) g[y][x] = 'C';
  }
  return { id: 'town', name: 'Градът', w: W, h: H, grid: g, outdoor: true, pasture: [147, 13, 180, 36] };
}

function buildOtherTown() {
  const W = 56, H = 36, g = blank(W, H, 'G');
  rect(g, 0, 15, W, 4, 'R'); rect(g, 0, 13, W, 2, 'S'); rect(g, 0, 19, W, 2, 'S');
  rect(g, 8, 10, 5, 1, 'm'); rect(g, 20, 10, 3, 1, 'a'); rect(g, 27, 10, 3, 1, 'y');
  rect(g, 36, 4, 10, 7, 'H'); g[11][41] = 'D';
  rect(g, 14, 25, 3, 3, 'W');
  [[6, 24], [22, 24], [30, 25], [46, 10]].forEach(([x, y]) => g[y][x] = 'B');
  [[12, 21], [34, 21], [50, 22]].forEach(([x, y]) => g[y][x] = 'N');
  for (let x = 4; x < W; x += 12) { g[12][x] = 'L'; g[21][x + 6] = 'L'; }
  outline(g, 0, 0, W, H, 'T');
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] !== 'G') continue; const h = hash2(x + 900, y);
    if ((y < 12 || y > 22) && h > 0.93 && !(x >= 2 && x <= 12 && y >= 2 && y <= 10)) g[y][x] = 'T'; else if (h > 0.86 && h < 0.93) g[y][x] = 'C';
  }
  // имение „Вила Тошо“ (купува се от ОЛХ)
  rect(g, 2, 3, 10, 7, 'H'); g[9][6] = 'D';
  // пътят към родния град излиза от картата — ръбът не е дървета, а път с тротоари и знаци
  for (let y = 13; y <= 20; y++) g[y][0] = (y >= 15 && y <= 18) ? 'R' : 'S';
  g[14][1] = 'i'; g[19][1] = 'i';
  // v5.7: пътят излиза и от източния ръб (преди свършваше в дървета и
  // трафикът караше през тях, преди да се появи от другата страна)
  for (let y = 13; y <= 20; y++) g[y][W - 1] = (y >= 15 && y <= 18) ? 'R' : 'S';
  return { id: 'othertown', name: 'Другият град', w: W, h: H, grid: g, outdoor: true };
}

function buildForest() {
  const W = 72, H = 48, g = blank(W, H, 'G');
  // горски път от юг (към града) до поляна на север + странична пътека
  rect(g, 34, 0, 4, H, 'g'); rect(g, 10, 22, 52, 3, 'g');
  rect(g, 29, 36, 15, 8, 'g'); // поляна при дърваря / обора
  rect(g, 8, 8, 7, 5, 'W'); // горско езерце
  g[9][15] = 'f'; g[10][15] = 'f'; g[8][16] = 'i'; // риболовен кей + табела „🎣 РИБОЛОВ“ (v5.5)
  rect(g, 43, 37, 8, 6, 'H'); g[42][46] = 'D'; // хижа на дърваря (декор)
  rect(g, 28, 37, 6, 5, 'H'); // обор за коня
  rect(g, 38, 43, 4, 1, 'w'); // склад за дърва / дървен материал
  g[44][32] = 'i'; g[44][40] = 'i';
  g[32][39] = 'i'; // табела „🦌 ЛОВ“ при поляната (v5.4)
  [[33, 35], [39, 35], [33, 10], [39, 18]].forEach(([x, y]) => g[y][x] = 'L');
  [[31, 34], [41, 34], [14, 21], [58, 21], [36, 6]].forEach(([x, y]) => g[y][x] = 'B');
  outline(g, 0, 0, W, H, 'T');
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] !== 'G') continue;
    let n = Math.imul(x + 4000, 374761393) ^ Math.imul(y + 77, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    const h = ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    const nearPath = (x >= 31 && x <= 40) || (y >= 20 && y <= 27) || (x >= 27 && x <= 45 && y >= 34);
    if (h > (nearPath ? 0.86 : 0.58)) g[y][x] = 'T';
    else if (h > 0.50 && h < 0.58) g[y][x] = 'C';
  }
  // пътят към града излиза от южния ръб
  for (let y = H - 3; y < H; y++) rect(g, 34, y, 4, 1, 'g');
  return { id: 'forest', name: 'Гората', w: W, h: H, grid: g, outdoor: true, forest: true };
}

function buildInterior(w, h, id, n, fn) { const g = blank(w, h, '.'); outline(g, 0, 0, w, h, 'H'); fn(g); return { id, name: n, w, h, grid: g, outdoor: false }; }

function buildMaps() {
  MAPS.town = buildTown();
  MAPS.othertown = buildOtherTown();
  MAPS.forest = buildForest();
  MAPS.kinder = buildInterior(28, 16, 'kinder', 'Детска градина „Слънце“', g => { rect(g, 3, 2, 10, 1, 'I'); rect(g, 16, 2, 9, 1, 'I'); rect(g, 24, 5, 1, 4, 'J'); rect(g, 9, 7, 9, 5, 'r'); g[15][22] = 'd'; });
  MAPS.school = buildInterior(22, 12, 'school', 'Училище „Св. Св. Кирил и Методий“', g => { rect(g, 3, 2, 6, 1, 'I'); rect(g, 13, 2, 6, 1, 'I'); g[11][11] = 'd'; rect(g, 6, 6, 10, 3, 'r'); });
  MAPS.shop = buildInterior(14, 9, 'shop', 'Магазин „Колела и прохладни напитки“', g => { rect(g, 3, 3, 8, 1, 'Q'); g[8][7] = 'd'; });
  MAPS.auction = buildInterior(16, 10, 'auction', 'Търговска къща „Чукът“', g => { g[3][8] = 'Z'; [3, 5, 7, 9, 11].forEach(x => { g[5][x] = 'B'; g[7][x] = 'B'; }); g[9][8] = 'd'; });
  MAPS.hideout = buildInterior(14, 9, 'hideout', 'Бункерът зад гаража', g => { rect(g, 3, 2, 4, 1, 'M'); g[2][10] = 'E'; rect(g, 5, 4, 5, 3, 'r'); g[8][7] = 'd'; });
  MAPS.home = buildInterior(16, 11, 'home', 'Вкъщи', g => {
    rect(g, 2, 2, 2, 2, 'e'); g[2][7] = 't'; g[2][11] = Save.data.owned.computer ? 'c' : '.'; rect(g, 13, 2, 2, 1, 's'); rect(g, 12, 7, 3, 1, 'k'); rect(g, 6, 5, 4, 3, 'r'); g[10][8] = 'd';
  });
  MAPS.tavern = buildInterior(12, 8, 'tavern', 'Кръчма „При козата“ (безалкохолна)', g => { rect(g, 2, 2, 8, 1, 'Q'); g[7][6] = 'd'; });
  MAPS.warehouse = buildInterior(14, 9, 'warehouse', 'Складът', g => { rect(g, 2, 2, 10, 1, 'v'); rect(g, 2, 4, 10, 1, 'v'); g[8][7] = 'd'; });
  MAPS.warehouse.doors = { '7,8': ['town', 116, 35] };
  MAPS.town.doors = { '22,18': ['kinder', 14, 13], '75,34': ['shop', 7, 7], '103,36': ['auction', 8, 8], '87,66': ['school', 11, 9], '91,16': ['hideout', 7, 7], '77,18': ['home', 8, 9], '116,34': ['warehouse', 7, 7], '132,16': ['factory', 9, 9], '87,34': ['bistro', 7, 7], '153,61': ['salon', 8, 8], '136,65': ['gunshop', 8, 8] };
  MAPS.kinder.doors = { '22,15': ['town', 22, 19] };
  MAPS.shop.doors = { '7,8': ['town', 75, 35] };
  MAPS.auction.doors = { '8,9': ['town', 103, 37] };
  MAPS.school.doors = { '11,11': ['town', 87, 67] };
  MAPS.hideout.doors = { '7,8': ['town', 91, 17] };
  MAPS.home.doors = { '8,10': ['town', 77, 19] };
  MAPS.othertown.doors = { '41,11': ['tavern', 6, 6], '6,9': ['villa', 8, 10] };
  MAPS.tavern.doors = { '6,7': ['othertown', 41, 12] };
  MAPS.villa = buildInterior(18, 12, 'villa', 'Имение „Вила Тошо“', g => {
    rect(g, 2, 2, 2, 2, 'e'); g[2][8] = 'c'; g[4][8] = 'v'; g[4][9] = 'v'; g[2][13] = 't'; rect(g, 13, 8, 3, 1, 'k'); rect(g, 11, 3, 4, 3, 'W'); rect(g, 6, 6, 4, 3, 'r'); g[11][8] = 'd';
  });
  MAPS.villa.doors = { '8,11': ['othertown', 6, 10] };
  MAPS.factory = buildInterior(18, 12, 'factory', 'Цех за играчки „Тошо Индустрия“', g => { rect(g, 2, 2, 14, 1, 'Q'); rect(g, 2, 5, 4, 2, 'M'); rect(g, 8, 5, 4, 2, 'v'); rect(g, 14, 5, 2, 2, 'E'); rect(g, 5, 8, 8, 2, 'r'); g[11][9] = 'd'; });
  MAPS.factory.doors = { '9,11': ['town', 132, 17] };
  MAPS.bistro = buildInterior(14, 10, 'bistro', 'Бистро „Топла баница“', g => { rect(g, 2, 2, 10, 1, 'Q'); rect(g, 3, 5, 3, 2, 'r'); rect(g, 9, 5, 3, 2, 'r'); g[9][7] = 'd'; });
  MAPS.bistro.doors = { '7,9': ['town', 87, 35] };
  MAPS.salon = buildInterior(16, 11, 'salon', 'Автосалон „Врум & Сие“', g => { rect(g, 2, 2, 12, 1, 'Q'); rect(g, 3, 5, 4, 3, 'P'); rect(g, 10, 5, 4, 3, 'P'); g[10][8] = 'd'; });
  MAPS.salon.doors = { '8,10': ['town', 153, 62] };
  MAPS.gunshop = buildInterior(16, 11, 'gunshop', 'Магазин за оръжия „Точен изстрел“', g => { rect(g, 2, 2, 12, 1, 'Q'); rect(g, 2, 5, 3, 2, 'v'); rect(g, 11, 5, 3, 2, 'v'); rect(g, 6, 8, 4, 2, 'r'); g[10][8] = 'd'; });
  MAPS.gunshop.doors = { '8,10': ['town', 136, 66] };
}

const NPC_DEFS = {
  town: {
    teachers: [{ x: 10, y: 22, wp: [[10, 22], [44, 22], [44, 32], [10, 32]], name: 'Татьяна' }, { x: 26, y: 20, wp: [[26, 20], [45, 20], [45, 31], [26, 31]], name: 'Мимоза' }],
    kids: [{ area: [10, 62, 21, 72], count: 5 }, { area: [150, 60, 165, 68], count: 2 }],
    toySpots: [[28, 23], [33, 25], [38, 23], [42, 27], [30, 29], [36, 30], [41, 22], [27, 27], [31, 24], [39, 29]].map(([x, y]) => ({ x, y })),
    police: [
      { x: 20, y: 38, wp: [[8, 38], [50, 38], [50, 45], [8, 45]], name: 'Офицер Стоян' },
      { x: 56, y: 40, wp: [[56, 38], [56, 78], [58, 78]], name: 'Офицер Мария' },
    ],
    dealer: { x: 118, y: 60, name: 'Дилърът Чочо' },
    farmtrader: { x: 160, y: 39, name: 'Търговецът бай Мишо' },
    customs: { x: 136, y: 36, name: 'Митничарят Ганчо' },
    buyers: [], // v5: клиенти за „специална стока“ САМО по Telegram, не на улицата
    pets: [{ kind: 'dog', area: [12, 60, 40, 70], name: 'Рекс' }, { kind: 'cat', area: [62, 46, 96, 58], name: 'Мара' }, { kind: 'cat', area: [109, 51, 125, 63], name: 'Лозата-Муцката' }],
  },
  kinder: { teachers: [{ x: 4, y: 5, wp: [[4, 5], [22, 5], [22, 12], [4, 12]], name: 'Директорката Гергана' }], toySpots: [[5, 4], [9, 4], [13, 4], [18, 4], [22, 4], [7, 10], [12, 11], [17, 9], [20, 12], [15, 8]].map(([x, y]) => ({ x, y })) },
  school: { older: [[6, 5], [9, 6], [13, 5], [16, 7], [8, 9], [15, 10]] },
  shop: { keeper: { x: 6, y: 2, name: 'Продавачът Пешо' } },
  auction: { auctioneer: { x: 8, y: 2, name: 'Търговецът Чук' } },
  home: { mom: { x: 8, y: 4, name: 'Мама' } },
  othertown: {
    vendors: [{ x: 10, y: 9, name: 'Пазарджията Ружа' }, { x: 21, y: 9, name: 'Агрономът Гого' }, { x: 28, y: 9, name: 'Сенкарят Боян' }, { x: 41, y: 12, name: 'Кръчмарят Кольо' }], shady: { x: 44, y: 24, name: 'Сивчо' },
    police: [{ x: 10, y: 13, wp: [[4, 13], [50, 13], [50, 20], [4, 20]], name: 'Офицер Пешо' }],
    pets: [{ kind: 'dog', area: [20, 21, 40, 30], name: 'Барон' }],
  },
  forest: { woodtrader: { x: 40, y: 42, name: 'Дърварят бай Кольо' }, huntbuyer: { x: 31, y: 44, name: 'Изкупувачът на дивеч бай Ловчо' }, pets: [{ kind: 'dog', area: [28, 34, 45, 45], name: 'Балкан' }] },
  villa: {},
  factory: { keeper: { x: 9, y: 3, name: 'Майсторът бай Станчо (цеха)' } },
  bistro: { keeper: { x: 7, y: 3, name: 'Готвачката леля Руска' } },
  salon: { keeper: { x: 8, y: 3, name: 'Продавачът на коли Врумчо' } },
  gunshop: { keeper: { x: 8, y: 3, name: 'Продавачът бай Пушка' } },
  tavern: { keeper: { x: 6, y: 1, name: 'Кръчмарят Кольо' } },
};

function tileInfo(ch) {
  switch (ch) {
    case 'N': return { kind: 'gather', label: 'Изрови в коша' };
    case 'A': return { kind: 'dig', label: 'Копай в пясъка' };
    case 'I': return { kind: 'shelf', label: 'Рафт с играчки' };
    case 'J': return { kind: 'supply', label: 'Рафт с материали' };
    case 'M': return { kind: 'bench', label: 'Работна маса' };
    case 'E': return { kind: 'chest', label: 'Сандък' };
    case 'Q': return { kind: 'counter', label: 'Щанд' };
    case 'Z': return { kind: 'podium', label: 'Подиум' };
    case 'K': return { kind: 'kiosk', label: 'Киоск за карти' };
    case 'c': return { kind: 'computer', label: 'Компютър (Костенурка ОС)' };
    case 'e': return { kind: 'bed', label: 'Легло (поспи до сутринта)' };
    case 'U': return { kind: 'barn', label: 'Кошарата' };
    case 'O': return { kind: 'trough', label: 'Корито за сено' };
    case 'Y': return { kind: 'hay', label: 'Коси трева за сено' };
    case 'm': return { kind: 'market', label: 'Животински пазар' };
    case 'a': return { kind: 'agro', label: 'Агро-щанд' };
    case 'y': return { kind: 'hayseller', label: 'Сено на едро' };
    case 't': return { kind: 'tv', label: 'Телевизор' };
    case 'v': return { kind: 'warehouse', label: 'Рафт в склада' };
    case 's': return { kind: 'homeshelf', label: 'Рафт у дома (бус ↔ рафт)' };
    case 'u': return { kind: 'customs', label: 'Митница — вземи стоката с буса' };
    case 'w': return { kind: 'woodpile', label: 'Склад за дърва' };
    case 'k': return { kind: 'kitchen', label: 'Кухня — готви и яж (омлет, топло мляко)' };
    case 'p': return { kind: 'fuel', label: '⛽ Бензиностанция — зареди гориво (кола/бус/скутер/мотор)' };
    case 'f': return { kind: 'fishing', label: '🎣 Риболов — въдици, стръв и улов по килограм' };
  }
  return null;
}
