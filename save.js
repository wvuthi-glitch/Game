'use strict';
// FLAGS order is stored in save codes: only ever add to the end (up to 64).
const FLAGS = ['met','guardian','crest','flute','dragon','liora','ember','bridge','sword','won',
  'v_brook','v_salt','v_ember','v_shrine','v_cave','v_drake','c1','c2','c3','c4','d_castle','d_salt','d_drake1','d_drake2',
  'x_castle1','x_castle2','x_castle3','x_cave1a','x_cave1b','x_cave2b','x_salt1','x_salt2','x_drake1','x_drake2','x_drake3','x_gloom1','x_gloom2'];
const Save = (() => {
  const KEY = 'dawnstone.save1', AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-';
  const ITEM_IDS = Object.keys(ITEMS);
  const fresh = name => ({v:1, name, lv:1, xp:0, hp:LEVELS[1].hp, mp:0, gold:0, w:0, a:0, s:0, inv:{herb:2, torch:0, feather:0, water:0, dew:0, key:0}, f:{}, map:'castle', x:11, y:3, dir:'up', light:0, ward:0, asleep:0, fights:0, time:0});
  const sum = b => { let h = 0xACE1; for (const c of b) h = (Math.imul(h ^ parseInt(c, 2) + 1, 40503) + 77) & 0xFFFF; return h; };
  // Accept only sane values, so a damaged save cannot break the game.
  function clean(s) {
    if (!s || typeof s !== 'object' || s.v !== 1) return null;
    const n = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(+v) || 0)), o = fresh(cleanName(s.name));
    o.xp = n(s.xp, 0, 65535); o.lv = Battle.level(o.xp); o.gold = n(s.gold, 0, 60000);
    o.w = n(s.w, 0, WEAPONS.length - 1); o.a = n(s.a, 0, ARMORS.length - 1); o.s = n(s.s, 0, SHIELDS.length - 1);
    for (const k of ITEM_IDS) o.inv[k] = n(s.inv?.[k], 0, MAX_STACK); for (const k of FLAGS) if (s.f?.[k]) o.f[k] = 1;
    o.hp = n(s.hp, 1, LEVELS[o.lv].hp); o.mp = n(s.mp, 0, LEVELS[o.lv].mp); o.time = n(s.time, 0, 1e8); o.fights = n(s.fights, 0, 1e6); o.light = n(s.light, 0, 500); o.ward = n(s.ward, 0, 500);
    const m = MAPS[s.map]; if (Object.hasOwn(MAPS, s.map) && m.g[s.y]?.[s.x] && !solidTile(m, s.x, s.y)) { o.map = s.map; o.x = s.x; o.y = s.y; if (['up','down','left','right'].includes(s.dir)) o.dir = s.dir; }
    return o;
  }
  const cleanName = n => [...String(n || '')].filter(c => NM.includes(c)).join('').trim().slice(0, 8) || 'Arlo';
  return {
    fresh, clean, cleanName,
    store(S) { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } },
    load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } },
    code(S) {
      let b = ''; const put = (v, n) => b += v.toString(2).padStart(n, '0');
      put(1, 4); for (let i = 0; i < 8; i++) put(Math.max(0, NM.indexOf(S.name[i] || ' ')), 7);
      put(S.xp, 16); put(S.gold, 16); put(S.w, 4); put(S.a, 4); put(S.s, 4); for (const k of ITEM_IDS) put(S.inv[k], 4); for (let i = 0; i < 64; i++) put(S.f[FLAGS[i]] ? 1 : 0, 1);
      while (b.length % 5 !== 4) b += '0'; put(sum(b.match(/.{1,8}/g)), 16);
      return b.match(/.{5}/g).map(x => AB[parseInt(x, 2)]).join('').match(/.{1,4}/g).join(' ');
    },
    decode(t) {
      t = String(t).toUpperCase().replace(/[\s-]/g, "");
      if ([...t].some(c => !AB.includes(c))) return null;
      const b = [...t].map(c => AB.indexOf(c).toString(2).padStart(5, '0')).join(''), body = b.slice(0, -16); let p = 0; const get = n => { const v = parseInt(body.substr(p, n), 2); p += n; return v; };
      if (body.length < 192 || sum(body.match(/.{1,8}/g)) !== parseInt(b.slice(-16), 2) || get(4) !== 1) return null;
      const s = {v:1, inv:{}, f:{}, name:''}; for (let i = 0; i < 8; i++) s.name += NM[get(7)] || ''; s.xp = get(16); s.gold = get(16); s.w = get(4); s.a = get(4); s.s = get(4);
      for (const k of ITEM_IDS) s.inv[k] = get(4); for (let i = 0; i < 64; i++) if (get(1) && FLAGS[i]) s.f[FLAGS[i]] = 1;
      s.hp = 999; s.mp = 999; return clean(s);
    },
  };
})();
