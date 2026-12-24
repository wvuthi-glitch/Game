const {LEVELS, MONSTERS, ZONES, Battle, SPELLS} = require('./test-load')(['data.js','battle.js'], ['LEVELS','MONSTERS','ZONES','Battle','SPELLS']);
const N = 4000; let bad = 0;
const mk = (lv, w, a, s, herb = 3) => ({lv, w, a, s, hp: LEVELS[lv].hp, mp: LEVELS[lv].mp, inv: {herb, dew: 0}});
// A sensible child: attacks, heals when low, uses the best fire spell on bosses only when healthy.
function fight(S, id, full) {
  const m = Battle.spawn(id); S.asleep = 0; let turns = 0;
  while (true) {
    turns++;
    if (S.asleep && Battle.heroWakes()) S.asleep = 0;
    if (!S.asleep) {
      const st = Battle.stats(S), sp = Battle.spells(S), low = S.hp < st.hp * .42;
      const big = sp.includes('greatmend') && S.mp >= 8, small = sp.includes('mend') && S.mp >= 3;
      if (low && big) Battle.heroSpell(S, m, 'greatmend');
      else if (low && S.inv.herb > 0) Battle.useItem(S, 'herb');
      else if (low && small) Battle.heroSpell(S, m, 'mend');
      else Battle.heroAttack(S, m);
      if (m.hp <= 0) return {win: 1, turns};
    }
    if (Battle.monsterTurn(S, m).fled) return {win: 1, turns, fled: 1};
    if (S.hp <= 0) return {win: 0, turns};
    if (turns > 200) return {win: 0, turns};
  }
}
const plan = [ // zone, level, weapon, armour, shield
  ['A1',1,0,0,0],['A1',2,1,1,0],['A2',3,1,1,1],['A2',4,2,1,1],['cave',4,2,1,1],['cave2',5,2,1,1],
  ['C',5,2,2,1],['C',6,3,2,2],['C',7,3,2,2],['D',8,4,3,2],['drake',9,4,3,2],
  ['E',10,4,3,2],['E',11,5,4,3],['F',11,5,4,3],['gloom',12,5,4,3],['gloom',13,6,4,3],['gloom',14,6,4,3]];
console.log('zone   lv  win%  turns  hp lost%  fights to next level');
for (const [z, lv, w, a, s] of plan) {
  let win = 0, t = 0, loss = 0, xp = 0;
  for (let i = 0; i < N; i++) {
    const S = mk(lv, w, a, s, 1), id = ZONES[z].m[i % ZONES[z].m.length]; S.hp = Math.ceil(S.hp * .7);
    const h0 = S.hp, r = fight(S, id); win += r.win; t += r.turns; loss += (h0 - S.hp) / LEVELS[lv].hp; xp += MONSTERS[id].xp;
  }
  const need = (LEVELS[lv + 1].xp - LEVELS[lv].xp) / (xp / N), wp = 100 * win / N, ok = wp >= 95 && need <= 5.6;
  if (!ok) bad++;
  console.log(z.padEnd(6), String(lv).padStart(2), wp.toFixed(1).padStart(6), (t / N).toFixed(1).padStart(5), (100 * loss / N).toFixed(0).padStart(7), need.toFixed(1).padStart(10), ok ? '' : '  <-- off target');
}
console.log('\nbosses');
for (const [ids, lv, w, a, s, herb] of [[['guardian'],5,2,1,1,4],[['guardian'],4,2,1,1,4],[['verdrake'],9,4,3,2,5],[['verdrake'],8,4,3,2,5],[['malgrath','dragon'],13,6,4,3,5],[['malgrath','dragon'],12,6,4,3,5],[['malgrath','dragon'],14,6,4,3,5]]) {
  let win = 0, t = 0;
  for (let i = 0; i < N; i++) { const S = mk(lv, w, a, s, herb); let ok = 1; for (const id of ids) { S.hp = LEVELS[lv].hp; S.mp = LEVELS[lv].mp; const r = fight(S, id); t += r.turns; if (!r.win) { ok = 0; break; } } win += ok; }
  const wp = 100 * win / N; console.log(ids.join('+').padEnd(18), 'lv', lv, wp.toFixed(1) + '%', (t / N).toFixed(1) + ' turns');
  if ({guardian:5,verdrake:9,malgrath:13}[ids[0]] === lv && wp < 80) { bad++; console.log('  <-- off target'); }
}
console.log(bad ? `\n${bad} off target` : '\nAll on target'); process.exitCode = bad ? 1 : 0;
