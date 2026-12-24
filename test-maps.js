const X = require('./test-load')(['data.js','battle.js','maps.js','save.js','story.js'], ['MAPS','PLACES','SOLID','CHESTS','FLUTE_SPOT','LONE_STONE','BRIDGE_CALL','BRIDGE_X','BRIDGE_YS','Save','FLAGS','PEOPLE','SHOPS','INNS','LEVELS','zoneAt']);
const {MAPS, PLACES, SOLID, CHESTS, Save, FLAGS} = X; let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log('FAIL', t); } };
function flood(m, sx, sy, {bridge, doors = 1, gone = []} = {}) {
  const seen = new Set(), q = [[sx, sy]], key = (x, y) => x + ',' + y; seen.add(key(sx, sy));
  const free = (x, y) => { const c = m.g[y]?.[x]; if (c === undefined) return false; if (m.id === 'world') { if (bridge && x === X.BRIDGE_X && X.BRIDGE_YS.includes(y)) return true; if ('~^mL'.includes(c)) return false; } else if (SOLID.has(c)) return false;
    const o = m.objs.find(o => o.x === x && o.y === y); return !o || o.k === 'stairs' || o.k === 'exit' || (o.k === 'door' && doors) || (o.k === 'npc' && (o.wander || gone.includes(o.who))); };
  ok(free(sx, sy), `${m.id} start ${sx},${sy} is blocked`);
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k = key(x + a, y + b); if (!seen.has(k) && free(x + a, y + b)) { seen.add(k); q.push([x + a, y + b]); } } }
  return {has: (x, y) => seen.has(key(x, y)), near: (x, y) => [[1,0],[-1,0],[0,1],[0,-1]].some(([a, b]) => seen.has(key(x + a, y + b)) || (m.g[y + b]?.[x + a] === 'c' && seen.has(key(x + 2 * a, y + 2 * b)))), n: seen.size};
}
const P = Object.fromEntries(PLACES.map(p => [p.id, p])), W = MAPS.world;
const a = flood(W, P.castle.x, P.castle.y), e = flood(W, P.ember.x, P.ember.y), f = flood(W, X.BRIDGE_CALL.x, X.BRIDGE_CALL.y, {bridge: 1});
for (const id of ['brook','cave','salt','drake']) ok(a.has(P[id].x, P[id].y), id + ' reachable from castle');
for (const id of ['ember','shrine','gloom']) ok(!a.has(P[id].x, P[id].y), id + ' must NOT be reachable early');
ok(a.has(X.FLUTE_SPOT.x, X.FLUTE_SPOT.y), 'flute spot'); ok(X.FLUTE_SPOT.x - X.LONE_STONE.x === 4 && X.FLUTE_SPOT.y - X.LONE_STONE.y === 2, 'verse matches the spot');
ok(e.has(P.shrine.x, P.shrine.y), 'shrine from ember'); ok(e.has(X.BRIDGE_CALL.x, X.BRIDGE_CALL.y), 'bridge shore from ember'); ok(!e.has(P.gloom.x, P.gloom.y), 'gloom needs bridge'); ok(f.has(P.gloom.x, P.gloom.y), 'gloom over bridge');
ok(Math.abs(P.gloom.x - P.castle.x) <= 5 && Math.abs(P.gloom.y - P.castle.y) <= 5, 'Gloomspire visible from the castle');
const starts = {}; for (const p of PLACES) { const m = MAPS[p.to[0]]; starts[m.id] = p.to[1] === '<' ? m.objs.find(o => o.ch === '<') : {x: p.to[1], y: p.to[2]}; }
const gone = ['guardian', 'verdrake', 'lioraCell'];
for (const m of Object.values(MAPS)) { if (m.id === 'world') continue; const s = starts[m.id] || m.objs.find(o => o.ch === '<'), r = flood(m, s.x, s.y, {gone});
  for (const o of m.objs) { ok(o.k === 'npc' || o.k === 'chest' || o.k === 'door' ? r.near(o.x, o.y) : r.has(o.x, o.y), `${m.id}: ${o.who || o.c || o.id || o.ch} at ${o.x},${o.y} not reachable`);
    if (o.k === 'npc' && !o.shop && !o.inn) ok(X.PEOPLE[o.who], 'no script for ' + o.who); if (o.shop) ok(X.SHOPS[o.shop], o.shop); if (o.k === 'stairs') ok(MAPS[o.to[0]].objs.some(q => q.ch === o.to[1]), 'stairs ' + m.id); if (o.k === 'chest') ok(CHESTS[o.c] && FLAGS.includes(o.c === 'crest' || o.c === 'sword' ? o.c : 'x_' + o.c), 'chest flag ' + o.c); if (o.k === 'door') ok(FLAGS.includes(o.id), 'door flag ' + o.id); } }
{ // gates that must hold
  const c2 = MAPS.cave2, s = c2.objs.find(o => o.ch === '<'), cr = c2.objs.find(o => o.c === 'crest'); ok(!flood(c2, s.x, s.y).near(cr.x, cr.y), 'guardian blocks the Crest');
  const d1 = MAPS.drake1, b = d1.objs.find(o => o.ch === '<'), dn = d1.objs.find(o => o.ch === '>'); ok(!flood(d1, b.x, b.y, {doors: 0}).has(dn.x, dn.y), 'door gates the dragon');
  const d2 = MAPS.drake2, q = d2.objs.find(o => o.ch === '<'), l = d2.objs.find(o => o.who === 'lioraCell'); ok(!flood(d2, q.x, q.y).near(l.x, l.y), 'dragon blocks Liora');
  for (const [m, x, y] of [['castle',11,4],['castle',11,5],['ember',20,17],['salt',13,4]]) ok(flood(MAPS[m], x, y).n > 20, 'warp target ' + m); }
// save codes
for (let i = 0; i < 3000; i++) { const s = Save.fresh(['Arlo','A','Max-1234','Lil Bo'][i % 4]), R = n => Math.floor(Math.random() * n); s.xp = R(6000); s.gold = R(60001); s.w = R(7); s.a = R(5); s.s = R(4); for (const k in s.inv) s.inv[k] = R(10); FLAGS.forEach(k => R(2) && (s.f[k] = 1));
  const c = Save.code(s), t = Save.decode(c.toLowerCase()); if (i === 0) console.log('sample code:', c, `(${c.replace(/ /g, '').length} characters)`);
  if (!t || t.name !== s.name || t.xp !== s.xp || t.gold !== s.gold || JSON.stringify([t.w,t.a,t.s,t.inv]) !== JSON.stringify([s.w,s.a,s.s,s.inv]) || FLAGS.some(k => !!t.f[k] !== !!s.f[k])) { ok(0, 'save code round trip ' + c); break; }
  const z = [...c.replace(/ /g, '')], j = R(z.length); z[j] = z[j] === 'A' ? 'B' : 'A'; if (Save.decode(z.join(''))) { X.dup = (X.dup || 0) + 1; } }
ok((X.dup || 0) <= 3, 'typos accepted: ' + X.dup); ok(!Save.decode(''), 'empty'); ok(!Save.decode('hello world!'), 'junk'); ok(!Save.clean({v: 1, map: '__proto__', x: 1, y: 1}) === false, 'bad map survives');
console.log(bad ? bad + ' failures' : 'All map and save checks passed'); process.exitCode = bad ? 1 : 0;
