'use strict';
const $ = id => document.getElementById(id);
const VIEW = 176, cv = $('screen'), g = cv.getContext('2d');
cv.width = cv.height = VIEW * 2; g.scale(2, 2); g.imageSmoothingEnabled = false;
const DIRS = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
const FAST = {on: false};                      // switched on only by the automatic tests
let S = null, mode = 'title', busy = true, held = null, handler = null, fight = null, npcs = [];
let mv = null, grace = 6, sinceSave = 0, tNow = 0;

// ---------- Small helpers ----------
const sleep = ms => FAST.on ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
const theMap = () => MAPS[S.map];
const vis = o => !(o.ifF && !S.f[o.ifF]) && !(o.notF && S.f[o.notF]);
const isWallCh = c => c === undefined || '#/%!*dD'.includes(c);
function solidTile(m, x, y) { const c = m.g[y]?.[x]; if (c === undefined) return true; if (m.id === 'world') return '~^mL'.includes(c); return SOLID.has(c); }
const objAt = (x, y) => npcs.find(o => o.x === x && o.y === y && vis(o)) || theMap().objs.find(o => o.k !== 'npc' && o.x === x && o.y === y && !(o.k === 'door' && S.f[o.id]));
function healAll() { const s = Battle.stats(S); S.hp = s.hp; S.mp = s.mp; hud(); }
function note(id) { S.f[id] = 1; }
function autosave() { sinceSave = 0; return Save.store(S); }
const fade = async on => { $('fade').style.opacity = on ? 1 : 0; await sleep(260); };
const onWorld = () => S.map === 'world';
const BRIDGE_AT = (x, y) => x === BRIDGE_X && BRIDGE_YS.includes(y);

function hud() {
  if (!S) return; const s = Battle.stats(S), low = S.hp <= s.hp * .3;
  $('hName').textContent = S.name; $('hLv').textContent = 'Lv ' + S.lv; $('hGold').textContent = S.gold + ' G';
  $('hHp').textContent = `${S.hp}/${s.hp}`; $('hMp').textContent = `${S.mp}/${s.mp}`;
  $('bHp').style.width = 100 * S.hp / s.hp + '%'; $('bMp').style.width = (s.mp ? 100 * S.mp / s.mp : 0) + '%'; $('hud').classList.toggle('low', low);
}

// ---------- Text windows ----------
let typing = null;
function showText(text, who) {
  $('msg').hidden = false; $('who').textContent = who || ''; $('who').hidden = !who; const t = $('text'); t.textContent = ''; $('more').hidden = true;
  return new Promise(done => {
    // The hidden part is laid out from the start, so words never jump to the next line.
    let i = 0, iv = 0; const a = document.createElement('span'), b = document.createElement('span'); b.className = 'ghost'; t.append(a, b);
    const end = () => { clearInterval(iv); a.textContent = text; b.textContent = ''; typing = null; done(); };
    if (FAST.on) return end();
    iv = setInterval(() => { i += 1; if (i >= text.length) return end(); a.textContent = text.slice(0, i); b.textContent = text.slice(i); }, 18);
    typing = end;
  });
}
const waitA = () => new Promise(r => { $('more').hidden = false; handler = k => { if (k === 'a' || k === 'b') { handler = null; $('more').hidden = true; Sound.fx('move'); r(); } }; });
const skipTyping = k => { if ((k === 'a' || k === 'b') && typing) typing(); };
async function say(text, who, o = {}) {
  for (const page of text.split('\n')) { handler = skipTyping; await showText(page, who); handler = null; if (o.auto) await pause(o.auto); else if (!o.keep) await waitA(); }
  if (!o.keep && !o.auto) $('msg').hidden = true;
}
// Wait a moment; a tap moves on sooner.
const pause = ms => FAST.on ? Promise.resolve() : new Promise(r => { const t = setTimeout(go, ms); function go() { clearTimeout(t); handler = null; r(); } handler = k => { if (k === 'a' || k === 'b') go(); }; });
async function ask(text, opts, who) {
  const pages = text.split('\n'), last = pages.pop(); if (pages.length) await say(pages.join('\n'), who);
  await say(last, who, {keep: 1}); const r = await choose(opts, {cls: 'over'}); $('msg').hidden = true; return r;
}
// A list the player moves through with the D-pad, or taps directly. Returns the index, or -1 for back.
function choose(opts, o = {}) {
  return new Promise(res => {
    const m = $('menu'), cols = o.cols || 1; let i = Math.min(o.start || 0, opts.length - 1);
    m.className = 'win ' + (o.cls || ''); m.style.setProperty('--cols', cols); m.replaceChildren(); m.hidden = false;
    if (o.title) { const h = document.createElement('div'); h.className = 'mt'; h.textContent = o.title; m.append(h); }
    const list = document.createElement('div'); list.className = 'list'; m.append(list); let desc = null;
    const btn = opts.map((op, k) => { const b = document.createElement('button'), x = typeof op === 'string' ? {t: op} : op; b.type = 'button'; b.tabIndex = -1;
      const l = document.createElement('span'); l.textContent = x.t; b.append(l); if (x.r !== undefined) { const r = document.createElement('i'); r.textContent = x.r; b.append(r); } if (x.off) b.classList.add('off');
      b.onclick = e => { e.stopPropagation(); if (handler !== key) return; i = k; mark(); pick(); }; list.append(b); return b; });
    if (opts.some(x => x.d)) { desc = document.createElement('div'); desc.className = 'desc'; m.append(desc); }
    const mark = () => { btn.forEach((b, k) => b.classList.toggle('on', k === i)); btn[i].scrollIntoView({block: 'nearest'}); if (desc) desc.textContent = opts[i].d || ''; };
    const close = v => { handler = null; if (!o.stay) m.hidden = true; res(v); };
    const pick = () => { if (opts[i].off) { Sound.fx('no'); return; } Sound.fx('ok'); close(i); };
    const key = k => { const n = opts.length;
      if (k === 'a') pick(); else if (k === 'b' || k === 'menu') { if (!o.must) { Sound.fx('move'); close(-1); } }
      else { const d = {up: -cols, down: cols, left: cols > 1 ? -1 : 0, right: cols > 1 ? 1 : 0}[k]; if (d) { let j = i + d; if (j < 0) j = cols > 1 ? i : n - 1; if (j >= n) j = cols > 1 ? i : 0; i = j; Sound.fx('move'); mark(); } } };
    handler = key; mark();
  });
}
// A page of text and lines, closed with A or B.
function panel(title, nodes) {
  return new Promise(r => { const p = $('panel'); p.replaceChildren(); const h = document.createElement('div'); h.className = 'mt'; h.textContent = title; p.append(h, ...nodes); p.hidden = false; p.scrollTop = 0;
    handler = k => { if (k === 'up') p.scrollTop -= 40; else if (k === 'down') p.scrollTop += 40; else { handler = null; p.hidden = true; Sound.fx('move'); r(); } }; });
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const row = (a, b) => { const e = el('div', 'row'); e.append(el('span', '', a), el('b', '', b)); return e; };

// ---------- Moving between maps ----------
function enter(map, x, y, dir) {
  if (x === '<' || x === '>') { const o = MAPS[map].objs.find(o => o.ch === x); x = o.x; y = o.y; }
  S.map = map; S.x = x; S.y = y; if (dir) S.dir = dir; mv = null; grace = GRACE_STEPS;
  npcs = MAPS[map].objs.filter(o => o.k === 'npc').map(o => ({...o, hx: o.x, hy: o.y, px: o.x, py: o.y, dir: 'down', next: 1500 + Math.random() * 2500}));
  if (!MAPS[map].dark) S.light = 0; Sound.song(MAPS[map].song); $('place').textContent = MAPS[map].n;
}
async function warp(map, x, y, dir, song) { await fade(1); enter(map, x, y, dir); if (song) Sound.song(song); hud(); autosave(); await fade(0); }
async function leave() { const p = PLACES.find(p => MAPS[p.to[0]].n === theMap().n || p.id === {gloom3: 'gloom'}[S.map]); Sound.fx('stairs'); await warp('world', p.x, p.y, 'down'); }

async function run(f) { if (busy) return; busy = true; try { await f(); } catch (e) { console.error(e); } busy = false; handler = null; for (const i of ['msg', 'menu', 'panel']) $(i).hidden = true; hud(); }

// ---------- Walking ----------
function walk(dir) {
  S.dir = dir; const [dx, dy] = DIRS[dir], x = S.x + dx, y = S.y + dy, m = theMap();
  if (m.edge && (x < 0 || y < 0 || x >= m.w || y >= m.h)) return run(leave);
  const o = objAt(x, y);
  if (o?.k === 'door') return run(() => openDoor(o));
  if (o?.k === 'chest') { if (!S.f[chestFlag(o)]) run(() => openChest(o)); return; }
  if (o?.k === 'npc') return;
  if (solidTile(m, x, y) && !(onWorld() && S.f.bridge && BRIDGE_AT(x, y))) return;
  mv = {x0: S.x, y0: S.y, t: 0}; S.x = x; S.y = y;
}
function stepped() {
  const m = theMap(), c = m.g[S.y][S.x], o = m.objs.find(o => o.x === S.x && o.y === S.y);
  if (o?.k === 'exit') return run(leave);
  if (o?.k === 'stairs') return run(async () => { Sound.fx('stairs'); await warp(o.to[0], o.to[1]); });
  if (onWorld()) { const p = PLACES.find(p => p.x === S.x && p.y === S.y); if (p) return run(() => visitPlace(p)); }
  if (c === 'w' && S.hp > 1) { S.hp--; hud(); Sound.fx('miss'); }
  if (S.ward > 0 && --S.ward === 0) run(() => say('The Ward fades away.'));
  if (++sinceSave >= 15) autosave();
  const zone = onWorld() ? zoneAt(S.x, S.y) : m.zone;
  if (!zone || busy) return; if (grace > 0) { grace--; return; } if (S.ward > 0 && onWorld()) return;
  const mul = c === '_' || c === '=' ? .6 : 'fhw'.includes(c) ? 1.4 : 1;
  if (Math.random() < mul / ZONES[zone].rate) { const a = ZONES[zone].m; run(() => battle(a[Math.floor(Math.random() * a.length)], zone)); }
}
async function visitPlace(p) { Sound.fx('stairs'); if (FLAGS.includes('v_' + p.id)) S.f['v_' + p.id] = 1; await warp(p.to[0], p.to[1], p.to[2], 'up'); }
const chestFlag = o => o.c === 'crest' || o.c === 'sword' ? o.c : 'x_' + o.c;
async function openChest(o) {
  const c = CHESTS[o.c]; 
  if (c.i && S.inv[c.i] >= MAX_STACK) return say(`There is a ${ITEMS[c.i].n} inside, but your bag is full. Come back later!`);
  S.f[chestFlag(o)] = 1; Sound.fx('chest');
  if (c.relic) return relic(c.relic);
  if (c.g) { S.gold += c.g; hud(); await say(`${S.name} found ${c.g} gold!`); }
  else { S.inv[c.i] = Math.min(MAX_STACK, S.inv[c.i] + c.q); await say(`${S.name} found ${ITEMS[c.i].n} x${c.q}!`); }
  autosave();
}
async function relic(id) {
  S.f[id] = 1; Sound.fx('relic'); if (id === 'sword') S.w = 6;
  await say(`${S.name} has the ${RELICS[id][0]}!\n${RELICS[id][1]}`); if (id === 'sword') await say('You put away your old weapon. Attack is now ' + Battle.stats(S).atk + '!');
  autosave();
}
async function openDoor(o) {
  if (!S.inv.key) { Sound.fx('no'); return say('The door is locked. You need a Magic Key.'); }
  if (await ask(`Use a Magic Key? You have ${S.inv.key}.`, ['Yes', 'No']) !== 0) return;
  S.inv.key--; S.f[o.id] = 1; Sound.fx('door'); await say('The key melts away, and the door swings open.'); autosave();
}
async function act() {
  const [dx, dy] = DIRS[S.dir]; let x = S.x + dx, y = S.y + dy; if (theMap().g[y]?.[x] === 'c') { x += dx; y += dy; }
  const o = objAt(x, y);
  if (o?.k === 'npc') {
    o.dir = {up: 'down', down: 'up', left: 'right', right: 'left'}[S.dir];
    if (o.shop) return shop(o.shop); if (o.inn) return inn(o.inn);
    const [n, , t] = PEOPLE[o.who]; return typeof t === 'string' ? say(t, n) : t();
  }
  if (o?.k === 'door') return openDoor(o);
  if (o?.k === 'chest') return S.f[chestFlag(o)] ? say('The chest is empty.') : openChest(o);
  if (onWorld()) {
    const p = PLACES.find(p => p.x === S.x && p.y === S.y); if (p) return visitPlace(p);
    const d = Math.abs(S.x - FLUTE_SPOT.x) + Math.abs(S.y - FLUTE_SPOT.y);
    if (!S.f.flute && d === 0) { await say(`${S.name} digs in the soft ground...`); return relic('flute'); }
    if (!S.f.flute && d <= 3) return say('The ground sounds a little hollow here. You are very close!');
    if (theMap().g[y]?.[x] === 'L') return say('A tall stone with a golden line on it. It has stood here longer than the kingdom.');
    if (!S.f.bridge && Math.abs(S.x - BRIDGE_CALL.x) <= 1 && S.y <= BRIDGE_CALL.y + 1 && S.y >= BRIDGE_CALL.y) return raiseBridge();
  }
  return say(theMap().g[y]?.[x] === 'k' ? 'The book is called "One Hundred Ways to Say Hello to a Goblin".' : 'There is nothing unusual here.');
}
async function raiseBridge() {
  const n = ['crest', 'flute', 'ember'].filter(r => S.f[r]).length;
  if (n < 3) return say(n ? `Your relics hum softly, but nothing happens. You have ${n} of 3.` : 'Gloomspire stands across the water. There must be a way to reach it.');
  await say(`${S.name} holds up the three relics...`); Sound.fx('relic'); cv.classList.add('shake'); await sleep(900); cv.classList.remove('shake'); S.f.bridge = 1; S.x = BRIDGE_CALL.x; S.y = BRIDGE_CALL.y; S.dir = 'up'; autosave();
  await say('A bridge of silver light rises from the sea! The Moonbridge is open!');
}

// ---------- Towns ----------
async function inn(id) {
  const w = 'Innkeeper', p = INNS[id];
  if (await ask(`Welcome! A warm bed costs ${p} gold. Will you stay?`, ['Yes', 'No'], w) !== 0) return say('Safe travels!', w);
  if (S.gold < p) return say('Oh dear, you do not have enough gold. The castle priest heals for free!', w);
  S.gold -= p; await fade(1); healAll(); Sound.fx('inn'); await sleep(1300); autosave(); await fade(0); await say('Good morning! You look much better.', w);
}
async function shop(id) {
  const sh = SHOPS[id], w = 'Shopkeeper'; let at = 0;
  await say('Welcome! Have a look around.', w);
  while (true) {
    if (sh.t === 'gear') {
      const L = [['w', WEAPONS, 'Attack'], ['a', ARMORS, 'Defense'], ['s', SHIELDS, 'Defense']].flatMap(([k, T, st]) => sh[k].map(i => { const it = T[i], up = it.v - T[S[k]].v, tr = T[S[k]].p >> 1;
        return {k, i, it, tr, t: it.n, r: i === S[k] ? 'yours' : it.p + ' G', off: i === S[k] || up <= 0, d: i === S[k] ? 'You are using this now.' : up <= 0 ? 'Yours is better.' : `${st} +${up}.` + (tr ? ` Trade-in for your ${T[S[k]].n}: ${tr} G.` : '')}; }));
      const c = await choose(L, {title: `You have ${S.gold} G`, start: at}); if (c < 0) break; at = c; const x = L[c], cost = x.it.p - x.tr;
      if (S.gold < cost) { Sound.fx('no'); await say(`That costs ${cost} gold after the trade-in. You need ${cost - S.gold} more.`, w); continue; }
      if (await ask(`${x.it.n} for ${cost} gold${x.tr ? ' after the trade-in' : ''}?`, ['Buy', 'No'], w) !== 0) continue;
      S.gold -= cost; S[x.k] = x.i; Sound.fx('chest'); hud(); await say('A fine choice! It fits you perfectly.', w);
    } else {
      const L = sh.i.map(i => ({i, t: `${ITEMS[i].n} (${S.inv[i]})`, r: ITEMS[i].p + ' G', off: S.inv[i] >= MAX_STACK, d: ITEMS[i].d + (S.inv[i] >= MAX_STACK ? ' You cannot carry more.' : '')}));
      const c = await choose(L, {title: `You have ${S.gold} G`, start: at}); if (c < 0) break; at = c; const i = L[c].i;
      if (S.gold < ITEMS[i].p) { Sound.fx('no'); await say('You do not have enough gold for that.', w); continue; }
      S.gold -= ITEMS[i].p; S.inv[i]++; Sound.fx('chest'); hud();
    }
    autosave();
  }
  await say('Come again!', w);
}

// ---------- Menu ----------
async function menu() {
  let at = 0; Sound.fx('ok');
  while (true) {
    const c = await choose(['Quest', 'Map', 'Items', 'Spells', 'Status', 'Save'], {start: at, cls: 'main'}); if (c < 0) return; at = c;
    if (c === 0) await questPage(); if (c === 1) await mapPage(); if (c === 4) await statusPage(); if (c === 5) await savePage();
    if (c === 2 && await itemPage()) return; if (c === 3 && await spellPage()) return;
  }
}
function questPage() {
  const n = [el('p', 'goal', goal())], cl = Object.keys(CLUES).filter(k => S.f[k]);
  if (cl.length) { n.push(el('div', 'sub', 'Clues')); cl.forEach(k => n.push(el('p', '', CLUES[k]))); } return panel('What to do next', n);
}
function statusPage() {
  const s = Battle.stats(S), sp = Battle.spells(S).map(i => SPELLS[i].n).join(', '), rl = ['crest', 'flute', 'ember'].filter(r => S.f[r]).map(r => RELICS[r][0]).join(', ');
  return panel(`${S.name}, level ${S.lv}`, [row('Attack', s.atk), row('Defense', s.def), row('Experience', S.xp), row('Next level', S.lv < MAX_LEVEL ? LEVELS[S.lv + 1].xp - S.xp + ' more' : 'Top level!'), row('Weapon', WEAPONS[S.w].n), row('Armor', ARMORS[S.a].n), row('Shield', SHIELDS[S.s].n), row('Relics', rl || 'None yet'), row('Spells', sp || 'None yet')]);
}
function mapPage() {
  const c = el('canvas', 'wmap'), k = 4; c.width = OW.w * k; c.height = OW.h * k; const x = c.getContext('2d'), col = {'~':'#2f7fd0','.':'#62b24a',f:'#2f8040',h:'#a3c65c','^':'#8a7460',s:'#ecd590',_:'#c9a263','=':'#8a562c',m:'#4d3e6c',q:'#6d5d84',w:'#8a3fa8',L:'#ffffff'};
  MAPS.world.g.forEach((r, j) => r.forEach((t, i) => { x.fillStyle = S.f.bridge && BRIDGE_AT(i, j) ? '#ffffff' : col[t] || '#62b24a'; x.fillRect(i * k, j * k, k, k); }));
  const here = onWorld() ? [S.x, S.y] : (p => [p.x, p.y])(PLACES.find(p => MAPS[p.to[0]].n === theMap().n) || PLACES[7]);
  x.font = '20px VT323, monospace'; x.textAlign = 'center';
  const label = (t, X, Y) => { X = Math.max(38, Math.min(c.width - 38, X)); x.strokeStyle = '#1b1426'; x.lineWidth = 4; x.strokeText(t, X, Y); x.fillStyle = '#fff'; x.fillText(t, X, Y); };
  for (const p of PLACES) if (p.id === 'castle' || p.id === 'gloom' || S.f['v_' + p.id]) { x.fillStyle = '#1b1426'; x.fillRect(p.x * k - 3, p.y * k - 3, 10, 10); x.fillStyle = p.id === 'gloom' ? '#ff5a6a' : '#ffd84a'; x.fillRect(p.x * k - 1, p.y * k - 1, 6, 6); label({castle: 'Castle', cave: 'Cave', drake: "Drake's Hollow", shrine: 'Shrine'}[p.id] || p.n, p.x * k + 2, p.y * k + (p.id === 'gloom' ? 22 : -6)); }
  x.fillStyle = '#1b1426'; x.beginPath(); x.arc(here[0] * k + 2, here[1] * k + 2, 7, 0, 7); x.fill(); x.fillStyle = '#ff3b4a'; x.beginPath(); x.arc(here[0] * k + 2, here[1] * k + 2, 5, 0, 7); x.fill();
  return panel('Map (you are the red dot)', [c]);
}
async function savePage() {
  const ok = autosave(), code = Save.code(S), box = el('p', 'code', code), b = el('button', 'pill', 'Copy code'); b.type = 'button';
  b.onclick = async e => { e.stopPropagation(); try { await navigator.clipboard.writeText(code); b.textContent = 'Copied'; } catch { b.textContent = 'Please write it down'; } };
  return panel(ok ? 'Game saved' : 'Saving is blocked here', [el('p', '', ok ? 'Your game is saved on this device. It also saves by itself as you play.' : 'This browser will not keep saves. Use the code below instead.'), el('div', 'sub', 'Save code'), box, b, el('p', '', 'Keep this code to continue on another device. You will start at the castle with your level, gold, items and progress.')]);
}
async function flyHome() { Sound.fx('magic'); await warp('castle', 11, 14, 'up'); }
async function itemPage() {
  while (true) {
    const L = Object.keys(ITEMS).filter(i => S.inv[i]).map(i => ({i, t: ITEMS[i].n, r: 'x' + S.inv[i], d: ITEMS[i].d})); for (const r of ['crest', 'flute', 'ember']) if (S.f[r]) L.push({rel: r, t: RELICS[r][0], r: 'relic', d: RELICS[r][1]});
    if (!L.length) { await say('Your bag is empty.'); return; }
    const c = await choose(L, {title: 'Items'}); if (c < 0) return; const {i, rel} = L[c], s = Battle.stats(S);
    if (rel) { await say(RELICS[rel][1]); continue; }
    if (i === 'key') { await say('Walk into a locked door to use it.'); continue; }
    if (i === 'herb') { if (S.hp >= s.hp) { await say('Your HP is already full.'); continue; } const r = Battle.useItem(S, i); Sound.fx('heal'); hud(); await say(`${S.name} feels better. HP +${r.heal}.`); continue; }
    if (i === 'dew') { if (S.mp >= s.mp) { await say('Your MP is already full.'); continue; } const r = Battle.useItem(S, i); Sound.fx('heal'); hud(); await say(`Your magic returns. MP +${r.mp}.`); continue; }
    if (i === 'torch') { if (!theMap().dark) { await say('It is bright enough here.'); continue; } S.inv.torch--; S.light = 1; Sound.fx('fire'); await say('The torch lights up the cave.'); return true; }
    if (i === 'water') { if (!onWorld()) { await say('It only works outdoors.'); continue; } S.inv.water--; S.ward = 120; Sound.fx('magic'); await say('Monsters will stay away for a while.'); return true; }
    if (i === 'feather') { if (S.map === 'castle') { await say('You are already at the castle.'); continue; } S.inv.feather--; await flyHome(); return true; }
  }
}
async function spellPage() {
  while (true) {
    const L = Battle.spells(S).map(i => ({i, t: SPELLS[i].n, r: SPELLS[i].mp + ' MP', d: SPELLS[i].d + (SPELLS[i].both || SPELLS[i].field ? '' : ' For battles only.'), off: S.mp < SPELLS[i].mp || !(SPELLS[i].both || SPELLS[i].field)}));
    if (!L.length) { await say('You do not know any spells yet. You will learn the first one at level 3.'); return; }
    const c = await choose(L, {title: `Spells (${S.mp} MP)`}); if (c < 0) return; const i = L[c].i, sp = SPELLS[i], s = Battle.stats(S);
    if (sp.heal) { if (S.hp >= s.hp) { await say('Your HP is already full.'); continue; } const r = Battle.heroSpell(S, null, i); Sound.fx('heal'); hud(); await say(`HP +${r.heal}.`); continue; }
    if (i === 'glow') { if (!theMap().dark) { await say('It is bright enough here.'); continue; } S.mp -= sp.mp; S.light = 2; Sound.fx('magic'); await say('A warm glow fills the cave.'); return true; }
    if (i === 'ward') { if (!onWorld()) { await say('It only works outdoors.'); continue; } S.mp -= sp.mp; S.ward = 120; Sound.fx('magic'); await say('Monsters will stay away for a while.'); return true; }
    if (i === 'homeward') { if (S.map === 'castle') { await say('You are already at the castle.'); continue; } S.mp -= sp.mp; await flyHome(); return true; }
  }
}

// ---------- Battle ----------
async function battle(id, zone) {
  const m = Battle.spawn(id), boss = !!m.boss, M = t => t.replace('{m}', boss ? m.n : 'The ' + m.n), fin = id === 'malgrath' || id === 'dragon';
  const bg = zone ? ZONES[zone].bg : {guardian: 'cave', verdrake: 'fire'}[id] || 'gloom', quick = (t, ms = 750) => say(t, '', {auto: ms});
  Sound.fx('start'); $('flash').className = 'swirl'; await sleep(420); $('flash').className = '';
  fight = {m, bg, t: tNow, x: 0, hit: 0, gone: 0}; mode = 'battle'; S.asleep = 0; S.fights++; Sound.song(boss ? 'boss' : 'battle'); $('foe').hidden = false; foe();
  function foe() { $('foeN').textContent = m.n; $('foeB').style.width = 100 * m.hp / m.max + '%'; }
  const shake = async () => { $('stage').classList.add('shake'); await sleep(260); $('stage').classList.remove('shake'); };
  let out = null, at = 0; await quick(boss ? `${m.n} attacks!` : `A ${m.n} appears!`.replace('A O', 'An O'), 900);
  while (!out) {
    // hero
    let turn = true;
    if (S.asleep) { if (Battle.heroWakes()) { S.asleep = 0; await quick(`${S.name} wakes up!`); } else { await quick(`${S.name} is fast asleep...`); turn = false; } }
    if (turn) {
      $('msg').hidden = true; const c = await choose(['Fight', 'Spell', 'Item', 'Run'], {cols: 2, cls: 'cmd', must: 1, start: at}); at = c;
      if (c === 0) {
        const r = Battle.heroAttack(S, m); await quick(`${S.name} attacks!`, 380);
        if (r.miss) { Sound.fx('miss'); await quick(M('{m} dodges!')); } else { Sound.fx(r.crit ? 'crit' : 'hit'); fight.hit = tNow; foe(); await quick(r.crit ? `A mighty blow! ${r.dmg} damage!` : `${r.dmg} damage!`); }
      } else if (c === 1) {
        const L = Battle.spells(S).filter(i => !SPELLS[i].field).map(i => ({i, t: SPELLS[i].n, r: SPELLS[i].mp + ' MP', d: SPELLS[i].d, off: S.mp < SPELLS[i].mp}));
        if (!L.length) { await quick('You do not know any battle spells yet.', 1100); continue; }
        const k = await choose(L, {title: `Spells (${S.mp} MP)`}); if (k < 0) continue; const i = L[k].i, sp = SPELLS[i];
        if (sp.heal && S.hp >= Battle.stats(S).hp) { await quick('Your HP is already full.', 900); continue; }
        const r = Battle.heroSpell(S, m, i); hud(); Sound.fx(sp.dmg ? 'fire' : sp.heal ? 'heal' : 'magic'); await quick(`${S.name} casts ${sp.n}!`, 520);
        if (r.resist) await quick(M('{m} shakes it off!')); else if (r.heal !== undefined) await quick(`HP +${r.heal}.`); else if (r.sleep) await quick(M('{m} falls asleep.')); else { fight.hit = tNow; Sound.fx('hit'); foe(); await quick(`${r.dmg} damage!`); }
      } else if (c === 2) {
        const L = ['herb', 'dew'].filter(i => S.inv[i]).map(i => ({i, t: ITEMS[i].n, r: 'x' + S.inv[i], d: ITEMS[i].d})); if (!L.length) { await quick('You have nothing to use in battle.', 1100); continue; }
        const k = await choose(L, {title: 'Items'}); if (k < 0) continue; const i = L[k].i, s = Battle.stats(S);
        if (i === 'herb' ? S.hp >= s.hp : S.mp >= s.mp) { await quick(i === 'herb' ? 'Your HP is already full.' : 'Your MP is already full.', 900); continue; }
        const r = Battle.useItem(S, i); hud(); Sound.fx('heal'); await quick(r.heal !== undefined ? `HP +${r.heal}.` : `MP +${r.mp}.`);
      } else {
        if (boss) { await quick('There is no running from this fight!', 1000); continue; }
        Sound.fx('run'); if (Battle.runs(S, m)) { await quick(`${S.name} gets away safely.`); out = 'run'; break; } await quick(M('{m} blocks the way!'));
      }
      if (m.hp <= 0) { out = 'win'; break; }
    }
    // monster
    const r = Battle.monsterTurn(S, m);
    if (r.asleep) await quick(M('{m} is sleeping.')); else if (r.woke) await quick(M('{m} wakes up!')); else if (r.fled) { fight.gone = tNow; Sound.fx('run'); await quick(M('{m} takes one look at you and runs away!'), 1100); out = 'fled'; }
    else if (r.sleep) { Sound.fx('magic'); await quick(M('{m} hums a strange lullaby...')); await quick(`${S.name} falls asleep!`); }
    else { fight.x = tNow; await quick(r.fire ? M(m.fire[3]) : M('{m} attacks!'), 420);
      if (r.miss) { Sound.fx('miss'); await quick(`${S.name} jumps out of the way!`); } else { Sound.fx(r.fire ? 'fire' : 'hurt'); shake(); hud(); await quick(`${S.name} takes ${r.dmg} damage.`); } }
    if (S.hp <= 0) out = 'lose';
  }
  if (out === 'win') {
    fight.gone = tNow; Sound.song(null); Sound.fx('win'); $('foe').hidden = true; await quick(M(boss ? '{m} is beaten!' : '{m} is defeated!'), 1000);
    if (m.xp) { S.xp = Math.min(65535, S.xp + m.xp); S.gold = Math.min(60000, S.gold + m.g); hud(); await say(`You gain ${m.xp} experience and ${m.g} gold.`); }
    const lv = Battle.level(S.xp);
    while (S.lv < lv) { const a = Battle.stats(S); S.lv++; const b = Battle.stats(S); S.hp = Math.min(b.hp, S.hp + b.hp - a.hp + 8); S.mp = Math.min(b.mp, S.mp + b.mp - a.mp + 3); hud(); Sound.fx('level');
      await say(`Level up! ${S.name} is now level ${S.lv}!\nMax HP +${b.hp - a.hp}, Attack +${b.atk - a.atk}, Defense +${b.def - a.def}` + (b.mp > a.mp ? `, Max MP +${b.mp - a.mp}.` : '.')); if (LEVELS[S.lv].learn) await say(`${S.name} learns the spell ${SPELLS[LEVELS[S.lv].learn].n}! ${SPELLS[LEVELS[S.lv].learn].d}`); }
  }
  if (out === 'lose') { Sound.song(null); Sound.fx('lose'); await say(`${S.name} is too tired to go on...`); }
  $('foe').hidden = true; $('msg').hidden = true;
  if (out === 'lose') { await fade(1); fight = null; mode = 'field'; healAll(); enter('castle', 11, 3, 'up'); hud(); autosave(); await fade(0);
    await say(`Easy now, ${S.name}. My knights found you and carried you home.\nYou have lost nothing. Rest, get a little stronger, and try again.`, 'King Aldren'); return 'lose'; }
  fight = null; mode = 'field'; grace = GRACE_STEPS; if (!(fin && out === 'win')) Sound.song(theMap().song); if (!boss) autosave(); return out;
}

// ---------- Drawing ----------
const OUTSIDE = {castle: ',', brook: 't', salt: 's', ember: 's', shrine: 's', world: '~'};
function tileAt(m, x, y) {
  const c = m.g[y]?.[x]; if (c === undefined) return [OUTSIDE[m.id] || '#', 0];
  if (m.id === 'world') { if (S.f.bridge && BRIDGE_AT(x, y)) return ['M', Math.floor(tNow / 400) % 2]; if (y >= 38 && 'h^'.includes(c)) return [c + 's', 0]; if ('~w'.includes(c)) return [c, Math.floor(tNow / 700 + (c === 'w' ? x : 0)) % 2]; return [c, '.sq_f'.includes(c) ? Math.floor(hash2(x, y, 8) * 3) : 0]; }
  if (c === '#') return [isWallCh(m.g[y + 1]?.[x]) || m.g[y + 1][x] === '~' && m.id !== 'castle' ? '#' : 'W', 0];
  if (c === 'h') return ['h2', 0]; if ('~Lx'.includes(c)) return [c, Math.floor(tNow / (c === 'x' ? 220 : 700)) % 2]; return [c, ',s_'.includes(c) ? Math.floor(hash2(x, y, 8) * 3) : 0];
}
const lookOf = o => o.shop ? 'shop' : o.inn ? 'inn' : PEOPLE[o.who][1];
function drawField() {
  const m = theMap(), k = mv ? mv.t : 1, px = mv ? mv.x0 + (S.x - mv.x0) * k : S.x, py = mv ? mv.y0 + (S.y - mv.y0) * k : S.y, cx = Math.round(px * T) - 80, cy = Math.round(py * T) - 80;
  for (let y = Math.floor(cy / T); y <= Math.floor((cy + VIEW) / T); y++) for (let x = Math.floor(cx / T); x <= Math.floor((cx + VIEW) / T); x++) { const [c, v] = tileAt(m, x, y); g.drawImage(tile(c, m.theme, v), x * T - cx, y * T - cy); }
  const put = (img, x, y) => g.drawImage(img, Math.round(x * T) - cx, Math.round(y * T) - cy), list = [];
  for (const o of m.objs) { if (o.k === 'chest') put(folk(S.f[chestFlag(o)] ? 'open' : 'chest'), o.x, o.y); if (o.k === 'door' && !S.f[o.id]) put(folk('door'), o.x, o.y); if (o.k === 'exit' || o.k === 'stairs') put(folk(o.ch === '<' ? 'up' : 'down'), o.x, o.y); }
  for (const o of npcs) if (vis(o)) list.push([o.py, () => put(folk(lookOf(o), o.dir, Math.floor(tNow / 420) % 2), o.px, o.py)]);
  list.push([py + .01, () => put(folk('hero', S.dir, mv ? Math.floor(tNow / 110) % 2 : Math.floor(tNow / 420) % 2), px, py)]);
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  if (m.dark) { const r = [26, 46, 66][S.light || 0]; for (const [d, a] of [[0, .45], [7, .5], [14, 1]]) { g.fillStyle = `rgba(10,6,18,${a})`; g.beginPath(); g.rect(0, 0, VIEW, VIEW); g.arc(88, 88, r + d, 0, Math.PI * 2, true); g.fill('evenodd'); } }
}
function drawFight() {
  g.drawImage(backdrop(fight.bg), 0, 0); const img = monster(fight.m.id), age = tNow - fight.t, w = img.width, sc = w > 90 ? 1.5 : w > 48 ? 1.75 : 2, W = w * sc, H = img.height * sc;
  let y = (H > 100 ? 124 : 118) - H, x = 88 - W / 2, a = Math.min(1, age / 350); y += Math.sin(tNow / 420) * 1.2;
  if (fight.x && tNow - fight.x < 260) y += Math.sin((tNow - fight.x) / 260 * Math.PI) * 10;
  if (fight.gone) { a = Math.max(0, 1 - (tNow - fight.gone) / 500); }
  g.globalAlpha = a * .3; g.fillStyle = '#1b1426'; g.beginPath(); g.ellipse(88, H > 100 ? 121 : 115, W * .42, 7, 0, 0, 7); g.fill(); g.globalAlpha = a;
  const hit = fight.hit && tNow - fight.hit < 320; if (hit) x += Math.sin(tNow / 18) * 3; if (!hit || Math.floor((tNow - fight.hit) / 60) % 2) g.drawImage(img, x, y, W, H); g.globalAlpha = 1;
}
let titleArt = null;
function drawTitle() {
  titleArt ||= art(176, 176, p => {
    const C = ['#241a4a','#4a2a6e','#8a3a7a','#d85a6a','#f59a5a','#fdd27a'];
    for (let y = 0; y < 112; y++) for (let x = 0; x < 176; x++) { const t = y / 112 * 5, s = Math.floor(t); p.d[y * 176 + x] = mix(C[s], C[Math.min(5, s + 1)], (t - s) > ((x + y) % 2 ? .7 : .35) ? .6 : .1); }
    for (let i = 0; i < 40; i++) p.px(hash2(i, 1) * 176, hash2(i, 2) * 48, '#fff');
    p.el(122, 104, 22, 22, '#ffe9a8', {rim: null, flat: 1});
    for (let y = 112; y < 176; y++) for (let x = 0; x < 176; x++) p.d[y * 176 + x] = Math.abs(x - 122) < 22 - (y - 112) / 5 && hash2(x >> 2, y, 3) > .35 ? '#fdd27a' : hash2(x >> 2, y, 4) > .86 ? '#6a4a9a' : '#33306e';
    const D = '#1c1238', e = {rim: null, flat: 1};
    p.po([[86,116],[100,100],[108,104],[118,92],[130,100],[142,96],[160,116]], D, e); for (const [x, y, w] of [[112,58,6],[121,40,8],[132,62,6]]) { p.rect(x, y, w, 50, D).po([[x - 2, y], [x + w / 2 - .5, y - 14], [x + w + 1, y]], D, e); p.rect(x + w / 2 - 1, y + 7, 2, 3, '#ff5a6a'); }
    p.po([[-1,176],[-1,122],[20,118],[40,121],[78,121],[84,140],[88,176]], '#1a3a34', e).po([[-1,176],[-1,132],[30,130],[52,144],[64,176]], '#245244', e);
    p.rect(3, 92, 9, 30, '#5a5488').rect(18, 84, 12, 38, '#6a649a').rect(35, 96, 8, 27, '#5a5488').rect(3, 104, 40, 20, '#6a649a'); for (const [x, y, w] of [[3,92,9],[18,84,12],[35,96,8]]) for (let i = 0; i < w; i += 3) p.rect(x + i, y - 2, 2, 2, '#8a84ba'); for (const [x, y] of [[7,98],[23,92],[38,102],[23,108],[12,110],[33,110]]) p.rect(x, y, 2, 3, '#ffe88a'); p.rect(24, 74, 1, 10, '#8a84ba').rect(25, 74, 7, 4, '#d43a44');
  }, 0);
  g.drawImage(titleArt, 0, 0); g.drawImage(folk('hero', 'up', Math.floor(tNow / 500) % 2), 48, 91, 32, 32);
  const s = 2 + Math.sin(tNow / 300); g.fillStyle = '#fff6d0'; g.fillRect(122 - s, 18, s * 2, 1); g.fillRect(121.5, 18.5 - s, 1, s * 2);
}

// ---------- Main loop ----------
let last = 0;
function frame(t) {
  const dt = Math.min(60, t - last); last = t; tNow += dt;
  if (S && mode !== 'title') S.time += dt / 1000;
  if (mode === 'field') { tick(dt); if (mode === 'field') drawField(); } else if (mode === 'battle' && fight) drawFight(); else if (mode === 'title') drawTitle();
  requestAnimationFrame(frame);
}
function tick(dt) {
  if (mv) { mv.t += dt / (FAST.on ? 12 : 165); if (mv.t >= 1) { mv = null; stepped(); } }
  if (!mv && !busy && held) walk(held);
  if (busy) return;
  for (const o of npcs) {
    if (o.px !== o.x || o.py !== o.y) { const s = dt / 420; o.px += Math.sign(o.x - o.px) * Math.min(s, Math.abs(o.x - o.px)); o.py += Math.sign(o.y - o.py) * Math.min(s, Math.abs(o.y - o.py)); continue; }
    if (!o.wander || (o.next -= dt) > 0) continue; o.next = 1400 + Math.random() * 2600; const d = Object.keys(DIRS)[Math.floor(Math.random() * 4)], x = o.x + DIRS[d][0], y = o.y + DIRS[d][1]; o.dir = d;
    if (Math.abs(x - o.hx) > 2 || Math.abs(y - o.hy) > 2 || solidTile(theMap(), x, y) || theMap().g[y][x] === 'd' || objAt(x, y) || (x === S.x && y === S.y)) continue; o.x = x; o.y = y;
  }
}

// ---------- Input: touch, mouse and keyboard ----------
function press(k) { Sound.unlock(); if (handler) return handler(k); if (busy || mode !== 'field' || mv) return; if (k === 'a') run(act); if (k === 'b' || k === 'menu') run(menu); }
const KEYS = {ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right', w:'up', s:'down', a:'left', d:'right', z:'a', ' ':'a', Enter:'a', x:'b', Escape:'b', Backspace:'b', m:'menu'};
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (!k) return; e.preventDefault(); if (DIRS[k]) { if (!e.repeat || handler) { held = k; if (handler) press(k); } } else if (!e.repeat) press(k); });
addEventListener('keyup', e => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (k === held) held = null; });
{ // D-pad: slide a thumb between directions without lifting it
  const pad = $('pad'); let id = null, rep = 0;
  const show = d => { pad.dataset.d = d || ''; };
  const dirOf = e => { const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < r.width * .09) return held; return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'); };
  const set = d => { if (d === held) return; held = d; show(d); clearInterval(rep); if (d && handler) { press(d); rep = setInterval(() => { if (handler && held) handler(held); }, 260); } };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); Sound.unlock(); id = e.pointerId; try { pad.setPointerCapture(id); } catch {} held = null; set(dirOf(e)); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) set(dirOf(e)); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, e => { if (e.pointerId === id) { id = null; clearInterval(rep); held = null; show(); } });
}
for (const [id, k] of [['btnA', 'a'], ['btnB', 'b'], ['btnMenu', 'menu']]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); press(k); });
for (const id of ['msg', 'panel']) $(id).addEventListener('click', () => { if (handler) press('a'); });
const soundLabel = () => { $('btnSound').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('btnSound').setAttribute('aria-pressed', Sound.on); };
$('btnSound').addEventListener('click', () => { Sound.unlock(); Sound.toggle(); soundLabel(); }); soundLabel();
addEventListener('pointerup', () => Sound.unlock()); addEventListener('blur', () => { held = null; });
document.addEventListener('visibilitychange', () => { Sound.pause(document.hidden); held = null; if (document.hidden && S && mode === 'field' && !busy) autosave(); });
document.addEventListener('contextmenu', e => { if (!e.target.matches('input,textarea,.code')) e.preventDefault(); });

// ---------- Title, new game, credits ----------
function form(title, field, okText, check) {   // returns the text, or null
  return new Promise(res => { const p = $('panel'), f = el('form'), ok = el('button', 'pill', okText), no = el('button', 'pill dim', 'Back'), er = el('p', 'err', ''); ok.type = 'submit'; no.type = 'button'; const h = el('div', 'mt', title), bs = el('div', 'btns'); bs.append(no, ok); f.append(h, field, er, bs); p.replaceChildren(f); p.hidden = false; handler = null;
    const end = v => { p.hidden = true; field.blur(); res(v); }; f.onclick = e => e.stopPropagation(); no.onclick = () => end(null); f.onsubmit = e => { e.preventDefault(); const r = check(field.value); if (r.err) er.textContent = r.err; else end(r.v); }; setTimeout(() => field.focus(), 60); });
}
async function begin(s) { S = s; await fade(1); $('title').hidden = true; mode = 'field'; $('hud').classList.remove('off'); enter(S.map, S.x, S.y, S.dir); hud(); autosave(); await fade(0); busy = false; }
async function title() {
  busy = true; mode = 'title'; S = null; Sound.song('title'); $('title').hidden = false; $('hud').classList.add('off'); $('place').textContent = '';
  while (true) {
    const sv = Save.load(), L = [...(sv ? [{t: 'Continue', r: `${sv.name} Lv ${sv.lv}`, k: 'c'}] : []), {t: 'New game', k: 'n'}, {t: 'Enter save code', k: 's'}], c = L[await choose(L, {cls: 'start', must: 1})].k;
    if (c === 'c') return begin(sv);
    if (c === 'n') {
      if (sv && await choose([{t: 'Keep my saved game'}, {t: 'Erase it and start over'}], {cls: 'start', title: `${sv.name}, level ${sv.lv}, is saved here.`}) !== 1) continue;
      const i = el('input'); i.id = 'heroName'; i.maxLength = 8; i.value = 'Arlo'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Hero name');
      const n = await form('What is your name?', i, 'Start', v => v.trim() ? {v: Save.cleanName(v)} : {err: 'Please type a name.'}); if (!n) continue;
      await begin(Save.fresh(n)); return run(async () => { await say('Use the D-pad to walk. Press A to talk, search and open things. Press Menu for your quest, map and items.\nThe king is right in front of you. Press A to talk to him!'); });
    }
    const i = el('textarea'); i.id = 'saveCode'; i.rows = 4; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Save code');
    const s = await form('Type or paste your save code', i, 'Load', v => { const s = Save.decode(v); return s ? {v: s} : {err: 'That code does not work. Check each letter and try again.'}; }); if (s) return begin(s);
  }
}
async function credits() {
  const h = Math.floor(S.time / 3600), m = Math.floor(S.time / 60) % 60;
  await panel('The End', [el('p', 'goal', `Sir ${S.name}, the Dawn Knight`), row('Level', S.lv), row('Battles', S.fights), row('Play time', `${h} h ${m} min`), el('p', '', 'Thank you for playing Dawnstone Quest! You can keep exploring the realm.')]); Sound.song('castle');
}
// Fit the square screen to the space available, in whole device pixels.
function fit() { const st = $('stage'), b = $('bezel'); const land = innerWidth > innerHeight && innerHeight < 620; const w = land ? Math.min(innerHeight - 74, innerWidth - 330) : Math.min(innerWidth - 24, 460, innerHeight - 300), d = devicePixelRatio || 1, k = Math.floor(w * d / VIEW), s = VIEW * k / d; st.style.width = st.style.height = (k && s > w * .93 ? s : Math.floor(w)) + 'px'; document.documentElement.style.setProperty('--u', st.offsetWidth / 340); b.classList.toggle('land', land); document.body.classList.toggle('land', land); }
addEventListener('resize', fit); fit(); document.fonts?.load?.('20px VT323').catch(() => {});

// Keep the game going when the page is updated while it is open.
const hot = window.claude?.hot;
hot?.snapshot?.(() => S && !fight ? {s: S} : {s: S ? Save.load() : null});
const boot = d => { requestAnimationFrame(frame); const s = d?.s && Save.clean(d.s); if (s) begin(s); else title(); };
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
