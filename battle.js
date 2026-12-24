'use strict';
// Battle rules only: no screen code, so tests/balance.js can simulate thousands of fights.
const rnd = (a, b, r = Math.random) => a + Math.floor(r() * (b - a + 1));

const Battle = {
  level(xp) { let l = 1; while (l < MAX_LEVEL && xp >= LEVELS[l + 1].xp) l++; return l; },
  stats(S) {
    const L = LEVELS[S.lv];
    return {hp: L.hp, mp: L.mp, str: L.str, agi: L.agi,
      atk: L.str + WEAPONS[S.w].v,
      def: (L.agi >> 1) + ARMORS[S.a].v + SHIELDS[S.s].v};
  },
  spells(S) { const o = []; for (let l = 1; l <= S.lv; l++) if (LEVELS[l].learn) o.push(LEVELS[l].learn); return o; },
  spawn(id) { return {id, ...MONSTERS[id], max: MONSTERS[id].hp, asleep: 0}; },

  hit(atk, def, r) {
    const base = atk - def / 2;
    return Math.max(1, Math.round(base / 4 + r() * base / 4));
  },
  heroAttack(S, m, r = Math.random) {
    const st = this.stats(S);
    if (!m.asleep && r() < 1 / 32) return {miss: 1, dmg: 0};
    const crit = r() < 1 / 14;
    const dmg = crit ? Math.max(2, Math.round(st.atk * (.5 + r() * .4))) : this.hit(st.atk, m.def, r);
    m.hp = Math.max(0, m.hp - dmg);
    return {dmg, crit};
  },
  heroSpell(S, m, id, r = Math.random) {
    const sp = SPELLS[id];
    S.mp -= sp.mp;
    if (sp.heal) { const st = this.stats(S), h = Math.min(st.hp - S.hp, rnd(...sp.heal, r)); S.hp += h; return {heal: h}; }
    if (r() < m.r * (sp.sleep ? 1 : .5) || (sp.sleep && m.boss)) return {resist: 1};
    if (sp.sleep) { m.asleep = 1; return {sleep: 1}; }
    const dmg = rnd(...sp.dmg, r); m.hp = Math.max(0, m.hp - dmg); return {dmg};
  },
  // Returns what the monster did. Changes S.hp.
  monsterTurn(S, m, r = Math.random) {
    if (m.asleep) { if (m.asleep++ > 1 && r() < .4) { m.asleep = 0; return {woke: 1}; } return {asleep: 1}; }
    const st = this.stats(S);
    // A weak monster may flee from a much stronger hero.
    if (!m.boss && st.str > m.atk * 1.6 && r() < .25) return {fled: 1};
    if (m.fire && r() < m.fire[0]) { const dmg = rnd(m.fire[1], m.fire[2], r); S.hp = Math.max(0, S.hp - dmg); return {fire: 1, dmg}; }
    if (m.sleep && !S.asleep && r() < m.sleep) { S.asleep = 1; return {sleep: 1}; }
    if (r() < 1 / 20) return {miss: 1, dmg: 0};
    const dmg = this.hit(m.atk, st.def, r); S.hp = Math.max(0, S.hp - dmg);
    return {dmg};
  },
  heroWakes(r = Math.random) { return r() < .6; },
  runs(S, m, r = Math.random) { return m.asleep ? true : !m.boss && r() < .75; },
  useItem(S, id, r = Math.random) {
    const it = ITEMS[id], st = this.stats(S); S.inv[id]--;
    if (it.heal) { const h = Math.min(st.hp - S.hp, rnd(...it.heal, r)); S.hp += h; return {heal: h}; }
    const h = Math.min(st.mp - S.mp, rnd(...it.mp, r)); S.mp += h; return {mp: h};
  },
};
