'use strict';
// ---------- Overworld, painted from simple shapes so it is the same every time ----------
const OW = {w: 64, h: 56};
const PLACES = [
  {id:'castle',  n:'Eldermoor Castle', x:24, y:26, t:'C', to:['castle', 11, 15]},
  {id:'brook',   n:'Brookhollow',      x:15, y:31, t:'T', to:['brook', 12, 16]},
  {id:'cave',    n:'Whispering Cave',  x:10, y:14, t:'V', to:['cave1', '<']},
  {id:'salt',    n:'Saltmere',         x:50, y:12, t:'T', to:['salt', 13, 23]},
  {id:'drake',   n:"Drake's Hollow",   x:56, y:29, t:'V', to:['drake1', '<']},
  {id:'ember',   n:'Emberfall',        x:54, y:44, t:'T', to:['ember', 12, 17]},
  {id:'shrine',  n:'Sun Shrine',       x:43, y:50, t:'S', to:['shrine', 5, 5]},
  {id:'gloom',   n:'Gloomspire',       x:28, y:30, t:'G', to:['gloom1', '<']},
];
const LONE_STONE = {x: 40, y: 5};                 // riddle landmark in the north
const FLUTE_SPOT = {x: 44, y: 7};                 // four steps east, two steps south
const BRIDGE_X = 30, BRIDGE_YS = [40, 41];        // where the Moonbridge rises
const BRIDGE_CALL = {x: 30, y: 42};               // stand here to raise it

function hash2(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y, k, s) {                      // smooth value noise, 0-1
  x /= k; y /= k; const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, f = t => t * t * (3 - 2 * t);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * f(u) + (c - a) * f(v) + (a - b - c + d) * f(u) * f(v);
}
function buildOverworld() {
  const {w, h} = OW, g = Array.from({length: h}, () => Array(w).fill('~'));
  const inEl = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
  const lands = [[16,23,12,11],[22,20,9,8],[14,14,9,8],[21,26,5,3],[43,13,13,8],[42,7,6,4],[55,26,7,9],[52,18,8,5],
                 [48,46,14,8],[34,46,8,4],[30,45,4,3]];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const d = Math.min(...lands.map(l => inEl(x, y, ...l))), wob = (noise(x, y, 4, 7) - .5) * .5;
    if (d + wob < 1) g[y][x] = '.';
  }
  // straits that split the regions
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (y < 34 && Math.abs(x - 30 - Math.round(noise(3, y, 5, 3) * 2 - 1)) < 1.5) g[y][x] = '~';                     // west | north-east
    if (x > 40 && Math.abs(y - 20 - Math.round(noise(x, 3, 5, 5) * 2 - 1)) < 1) g[y][x] = '~';                       // north-east | east
    if (y >= 35 && y <= 37) g[y][x] = '~';                                                                         // north | desert
    if (inEl(x, y, 30, 34, 7.4, 7.6) < 1 && y < 42 && !(x <= 24 && y <= 27)) g[y][x] = '~';                         // moat round Gloomspire
  }
  // terrain
  const near = (x, y, r) => PLACES.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) <= r);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x] !== '.') continue;
    const n = noise(x, y, 5, 11), m = noise(x, y, 6, 23), desert = y >= 38;
    if (desert) { g[y][x] = m > .74 ? '^' : n > .72 ? 'h' : 's'; if (n < .16) g[y][x] = '.'; }
    else if (m > .72) g[y][x] = '^';
    else if (m > .63) g[y][x] = 'h';
    else if (n > .58) g[y][x] = 'f';
    const shore = [[1,0],[-1,0],[0,1],[0,-1]].some(([a, b]) => g[y + b]?.[x + a] === '~');
    if (shore && !desert && hash2(x, y, 5) < .55 && g[y][x] !== '^') g[y][x] = 's';
  }
  // Gloomspire island: dead ground, mountains and swamp
  for (let y = 27; y < 41; y++) for (let x = 24; x < 37; x++) {
    const d = inEl(x, y, 30, 34, 5.2, 5.6); if (d >= 1) continue;
    g[y][x] = d > .55 ? 'm' : noise(x, y, 3, 31) > .55 ? 'w' : 'q';
  }
  g[29][28] = 'm'; g[29][27] = 'm'; g[29][29] = 'm'; g[30][27] = 'm'; g[30][28] = 'q'; g[30][29] = 'q';
  for (let y = 36; y <= 39; y++) g[y][30] = 'q';
  // mountains round the caves, so each has one clear way in
  for (const [cx, cy] of [[10,14],[56,29]]) for (let y = -2; y <= 0; y++) for (let x = -2; x <= 2; x++) g[cy + y][cx + x] = '^';
  // north cape with the lone stone
  for (let y = 4; y <= 8; y++) for (let x = 38; x <= 46; x++) g[y][x] = (x + y) % 5 === 0 ? 's' : '.';
  // roads
  const road = pts => { for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [tx, ty] = pts[i];
    while (x !== tx || y !== ty) { x !== tx ? x += Math.sign(tx - x) : y += Math.sign(ty - y); if (g[y][x] === '~') g[y][x] = '='; else g[y][x] = '_'; } } };
  road([[24,26],[23,26],[23,27],[21,27],[21,30],[15,30],[15,31]]);
  road([[21,27],[21,20],[12,20],[12,17],[10,17],[10,14]]);
  road([[21,20],[21,16],[38,16],[38,12],[50,12]]);
  road([[48,12],[48,16],[52,16],[52,26],[52,32],[56,32],[56,29]]);
  road([[38,12],[41,12],[41,8]]);
  road([[54,44],[54,46],[43,46],[43,50]]);
  road([[43,46],[30,46],[30,42]]);
  for (const p of PLACES) { g[p.y][p.x] = p.t; for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) if ('^h~'.includes(g[p.y + b][p.x + a]) && p.t === 'T') g[p.y + b][p.x + a] = '.'; }
  g[42][30] = 's';
  g[LONE_STONE.y][LONE_STONE.x] = 'L';
  return g.map(r => r.join(''));
}
function zoneAt(x, y) {
  if (x >= 24 && x <= 36 && y >= 28 && y <= 40) return 'F';
  if (y >= 38) return 'E';
  if (x > 30) return y < 20 ? 'C' : 'D';
  return Math.hypot(x - 21, y - 28) < 9 ? 'A1' : 'A2';
}

// ---------- Indoor maps ----------
// Letters listed in `o` are objects; `u` is the ground drawn beneath them.
// Object kinds: npc {who}, chest {c:id}, stairs {to:[map, char]}, door {id}
const E = (map, ch) => ({k: 'stairs', to: [map, ch]});
const N = (who, x = {}) => ({k: 'npc', who, ...x});
const C = id => ({k: 'chest', c: id});
const MAPS = {
  castle: {n:'Eldermoor Castle', theme:'castle', song:'castle', edge:1, rows:[
    '~~~~~~~~~~~~~~~~~~~~~~~',
    '~#####################~',
    '~#k.1.k#pp.K.pp#k.2.k#~',
    '~#.....#...R...#.....#~',
    '~#.....#...r...#..5..#~',
    '~#.....#G..r..H#.....#~',
    '~###d###p..r..p###d###~',
    '~#......6..r.........#~',
    '~#..p...p..r..p...p..#~',
    '~#.........r.........#~',
    '~####d####.r.####D####~',
    '~#.......#.r.#.......#~',
    '~#..P....#.r.#.Z.Y.X.#~',
    '~#.......#.r.#.......#~',
    '~#########.r.#########~',
    '~~~~~~~~~#.r.#~~~~~~~~~',
    '~~~~~~~~~#3r4#~~~~~~~~~',
  ], o:{K:N('king'), 1:N('wizard'), 2:N('liora',{ifF:'liora'}), 5:N('maid',{notF:'liora', wander:1}), 6:N('page',{wander:1}), G:N('guardA'), H:N('guardB'), 3:N('gateA'), 4:N('gateB'), P:N('priest'),
        X:C('castle1'), Y:C('castle2'), Z:C('castle3'), D:{k:'door', id:'d_castle'}}},
  brook: {n:'Brookhollow', theme:'town', song:'town', edge:1, u:',', rows:[
    'tttttttttttt__tttttttttttt',
    't,,,,,,,,,,,__,,,,,,,,,,,t',
    't,#######,,,__,,,#######,t',
    't,#..W..#,,,__,,,#..I..#,t',
    't,#ccccc#,,,__,,,#ccccc#,t',
    't,#.....#,,,__,,,#.....#,t',
    't,##/d###,a,__,,,##%d###,t',
    't,,,,_,,,,,,__,b,,,,_,,,,t',
    't,,,,________________,,,,t',
    't,",,,,,,~~~__,,,,,,,",,,t',
    't,,",,,,~~~~__,,,,,",,,,,t',
    't,#######,~~__,,,#######,t',
    't,#BB.N.#,,,__,,,#kh.O.#,t',
    't,#.....#,,,__,e,#.....#,t',
    't,##!d###,,,__,,,###d###,t',
    't,,,,________________,,,,t',
    't,,,,,,,,,,,__,,,,,,,,,,,t',
    'tttttttttttt__tttttttttttt',
  ], o:{W:N('shop',{shop:'brookW',u:'.'}), I:N('shop',{shop:'brookI',u:'.'}), N:N('inn',{inn:'brook',u:'.'}), O:N('b_elder',{u:'.'}), a:N('b_girl',{wander:1}), b:N('b_man',{wander:1}), e:N('b_boy',{wander:1})}},
  salt: {n:'Saltmere', theme:'town', song:'town', edge:1, u:'s', rows:[
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~====~~~~~~~~~~~~',
    '~~~~~~~~~~~~=Q==~~~~~~~~~~~~',
    '~~~~~~~~~~~~====~~~~~~~~~~~~',
    'ssssssssssss____ssssssssssss',
    's#######,,,,____,,,,#######s',
    's#..W..#,,,,____,,,,#..I..#s',
    's#ccccc#,,,,____,,,,#ccccc#s',
    's#.....#,,a,____,,,,#.....#s',
    's##/d###,,,,____,,,,##%d###s',
    's,,,____________________,,,s',
    's,,,,,,,,,,,____,,b,,,,,,,,s',
    's#######,,,,____,,,,#######s',
    's#BB.N.#,,,,____,,,,#k..O.#s',
    's#.....#,,,,____,,,,#.....#s',
    's##!d###,,,,____,,,,###d###s',
    's,,,____________________,,,s',
    's,,,,,",,,,,____,,,,,",,,,,s',
    's#######,,,,____,,,,#######s',
    's#..Y..#,,,,____,,,,#Z...V#s',
    's#ccccc#,,,,____,,,,#.....#s',
    's#.....#,,e,____,,,,#.....#s',
    's##*d###,,,,____,,,,###D###s',
    's,,,____________________,,,s',
    'ssssssssssss____ssssssssssss',
  ], o:{Q:N('captain',{u:'='}), W:N('shop',{shop:'saltW',u:'.'}), I:N('shop',{shop:'saltI',u:'.'}), Y:N('shop',{shop:'saltK',u:'.'}), N:N('inn',{inn:'salt',u:'.'}), O:N('s_scholar',{u:'.'}),
        a:N('s_man',{wander:1,u:','}), b:N('s_woman',{wander:1,u:','}), e:N('s_boy',{wander:1,u:','}), Z:C('salt1'), V:C('salt2'), D:{k:'door', id:'d_salt'}}},
  ember: {n:'Emberfall', theme:'desert', song:'town', edge:1, u:'s', rows:[
    'yyyyyyyyyyyyyyyyyyyyyyyyyy',
    'ysssssssssss__sssssssssssy',
    'ys#######sss__sss#######sy',
    'ys#..W..#sss__sss#..I..#sy',
    'ys#ccccc#sss__sss#ccccc#sy',
    'ys#.....#sss__sss#.....#sy',
    'ys##/d###sas__sss##%d###sy',
    'yssss________________ssssy',
    'yssss_ssss~~~~~~sss_sssssy',
    'yssss_sss~~~~~~~~ss_bssssy',
    'yssss_ssss~~~~~~sss_sssssy',
    'yssss________________ssssy',
    'ys#######sss__sss#######sy',
    'ys#BB.N.#sss__sss#k..O.#sy',
    'ys#.....#ses__sss#.....#sy',
    'ys##!d###sss__sss###d###sy',
    'yssss________________ssssy',
    'ysssssssssss__sssssssQ~~~y',
    'yyyyyyyyyyyy__yyyyyyyyyyyy',
  ], o:{Q:N('captain2'), W:N('shop',{shop:'emberW',u:'.'}), I:N('shop',{shop:'emberI',u:'.'}), N:N('inn',{inn:'ember',u:'.'}), O:N('e_sage',{u:'.'}), a:N('e_man',{wander:1}), b:N('e_woman',{wander:1}), e:N('e_girl',{wander:1})}},
  shrine: {n:'Sun Shrine', theme:'shrine', song:'cave', edge:1, rows:[
    '###########',
    '#x.......x#',
    '#..p.X.p..#',
    '#....r....#',
    '#..p.r.p..#',
    '#....r....#',
    '#####r#####',
  ], o:{X:N('sphinx')}},
  cave1: {n:'Whispering Cave', theme:'cave', song:'cave', zone:'cave', dark:1, rows:[
    '#####################',
    '#.....#.......#.....#',
    '#.###.#.#####.#.###.#',
    '#.#...#.#..A#...#...#',
    '#.#.###.#.###.###.###',
    '#.#.....#.....#.....#',
    '#.#######.#####.###.#',
    '#.......#.....#.#B#.#',
    '#######.#####.#.#.#.#',
    '#.......#...#...#...#',
    '#.#####.#.#.#####.###',
    '#.#...#...#.....#...#',
    '#.#.#.#########.###.#',
    '#.#.#.........#.#...#',
    '#.#.#####.#####.#.#.#',
    '#...#>........#.<.#.#',
    '#####################',
  ], o:{'<':{k:'exit'}, '>':E('cave2','<'), A:C('cave1a'), B:C('cave1b')}},
  cave2: {n:'Whispering Cave', theme:'cave', song:'cave', zone:'cave2', dark:1, rows:[
    '###################',
    '#<....#.......#...#',
    '#.###.#.#####.#.#.#',
    '#.#.#...#...#...#.#',
    '#.#.#####.#.#####.#',
    '#.#.......#.......#',
    '#.#########.#####.#',
    '#...#.....#.#...#.#',
    '###.#.###.#.#.A.#.#',
    '#...#.#B#.#.#...#.#',
    '#.###.#.#.#.##G##.#',
    '#.....#...#.......#',
    '#.#########.#####.#',
    '#...........#####.#',
    '###################',
  ], o:{'<':E('cave1','>'), A:C('crest'), B:C('cave2b'), G:N('guardian',{notF:'guardian'})}},
  drake1: {n:"Drake's Hollow", theme:'fire', song:'cave', zone:'drake', rows:[
    '#######################',
    '#.....#.....#.........#',
    '#.....#..A..#.#######.#',
    '#.....#.....#.#.....#.#',
    '###.#####.###.#..B..#.#',
    '#...#.......#.#.....#.#',
    '#.###.#####.#.###D###.#',
    '#.#...#LLL#.#...#.#...#',
    '#.#.###LLL#.###.#.#.###',
    '#.#.#LLLLL#...#...#...#',
    '#.#.#LLL###.#.#######.#',
    '#...#LLL#...#.........#',
    '###.#####.###########D#',
    '#...#.....#.........#.#',
    '#.###.#####.#######.#.#',
    '#.....#...#.#C....#.#.#',
    '#####.#.<.#.#####.#...#',
    '#>....#...........#####',
    '#######################',
  ], o:{'<':{k:'exit'}, '>':E('drake2','<'), A:C('drake1'), B:C('drake2'), C:C('drake3'), D:{k:'door', id:'d_drake'}}},
  drake2: {n:"Drake's Hollow", theme:'fire', song:'cave', rows:[
    '###############',
    '####.......####',
    '####...P...####',
    '####.......####',
    '#######.#######',
    '#LLL###.###LLL#',
    '#LLLLL#V#LLLLL#',
    '#LLL.......LLL#',
    '#LL.........LL#',
    '#LL.........LL#',
    '#LLL.......LLL#',
    '#LLLLL...LLLLL#',
    '#LLLLL...LLLLL#',
    '#LLLLL.<.LLLLL#',
    '###############',
  ], o:{'<':E('drake1','>'), V:N('verdrake',{notF:'dragon'}), P:N('lioraCell',{notF:'liora'})}},
  gloom1: {n:'Gloomspire', theme:'gloom', song:'gloom', zone:'gloom', rows:[
    '#####################',
    '#...#.......#.......#',
    '#.#.#.#####.#.#####.#',
    '#.#...#..A#...#...#.#',
    '#.#####.#######.#.#.#',
    '#.#.........#...#.#.#',
    '#.#.#######.#.###.#.#',
    '#...#.....#.#.#...#.#',
    '#####.###.#.#.#.###.#',
    '#.....#>#.#...#.....#',
    '#.#####.#.#########.#',
    '#.#.................#',
    '#.###################',
    '#.###.......p.......#',
    '#.###.p...p...p...p.#',
    '#...................#',
    '#####.p...p...p...p.#',
    '#####.......<.......#',
    '#####################',
  ], o:{'<':{k:'exit'}, '>':E('gloom2','<'), A:C('gloom1')}},
  gloom2: {n:'Gloomspire', theme:'gloom', song:'gloom', zone:'gloom', rows:[
    '#################',
    '#<..#.....#.....#',
    '###.#.###.#.###.#',
    '#...#.#B#...#>#.#',
    '#.###.#.#####.#.#',
    '#.....#.......#.#',
    '#.#########.###.#',
    '#...#.....#.....#',
    '###.#.###.#####.#',
    '#...#.#S#.#.....#',
    '#.###.#.#.#.###.#',
    '#.....#...#...#.#',
    '#.###########.#.#',
    '#.............#.#',
    '#################',
  ], o:{'<':E('gloom1','>'), '>':E('gloom3','<'), B:C('gloom2'), S:C('sword')}},
  gloom3: {n:'Throne of Shadows', theme:'gloom', song:'gloom', rows:[
    '###############',
    '#p.p..pMp..p.p#',
    '#......r......#',
    '#..p...r...p..#',
    '#......r......#',
    '#..p...r...p..#',
    '#......r......#',
    '#..p...r...p..#',
    '#...F..<......#',
    '###############',
  ], o:{'<':E('gloom2','>'), M:N('malgrath'), F:N('moonwell')}},
};
const CHESTS = {                  // ids are stored in saves
  castle1:{g:200}, castle2:{i:'herb', q:3}, castle3:{i:'dew', q:2},
  cave1a:{g:60},   cave1b:{i:'herb', q:2}, cave2b:{g:120}, crest:{relic:'crest'},
  salt1:{g:300},   salt2:{i:'dew', q:2},
  drake1:{g:250},  drake2:{g:500}, drake3:{i:'herb', q:3},
  gloom1:{i:'dew', q:2}, gloom2:{i:'herb', q:4}, sword:{relic:'sword'},
};
const SOLID = new Set([...'~^m#ctpBkhLy/%!*x']);
MAPS.world = {n:'The Realm of Eldermoor', theme:'world', song:'world', rows: buildOverworld(), o:{}};
// Turn letters into objects, and check every row is the same width.
for (const [id, m] of Object.entries(MAPS)) {
  m.id = id; m.h = m.rows.length; m.w = m.rows[0].length; m.objs = []; m.g = [];
  m.rows.forEach((r, y) => { if (r.length !== m.w) throw Error(`${id} row ${y}: width ${r.length}, expected ${m.w}`);
    m.g.push([...r].map((c, x) => { const o = m.o[c]; if (!o) return c === 'R' ? 'r' : c;
      m.objs.push({...o, ch: c, x, y}); const l = r[x - 1]; return o.u || m.u || '.'; })); });
}
MAPS.drake1.objs.filter(o => o.k === 'door').forEach((o, i) => o.id += i + 1);
