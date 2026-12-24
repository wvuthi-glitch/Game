'use strict';
// All art is drawn here from small pixel shapes, with automatic shading and outlines.
const T = 16, INK = '#1b1426';
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = c => mix(c, '#fff6d8', .38), dark = c => mix(c, '#2a1746', .4);

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = Array(w * h).fill(null); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  // Paint a shape. tone(x,y) from -1 (shadow) to 1 (light). A dark rim keeps shapes apart.
  shape(inside, tone, c, o = {}) {
    const hi = o.hi || lite(c), lo = o.lo || dark(c), rim = o.rim === undefined ? INK : o.rim, pts = [], set = new Set();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (inside(x, y)) { pts.push([x, y]); set.add(y * this.w + x); }
    if (rim) for (const [x, y] of pts) for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + a, ny = y + b; if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h && !set.has(ny * this.w + nx)) this.px(nx, ny, rim); }
    for (const [x, y] of pts) { const t = o.flat ? 0 : tone(x, y); this.px(x, y, t > .42 ? hi : t < -.38 ? lo : c); }
    return this;
  }
  el(cx, cy, rx, ry, c, o = {}) {
    const one = (cx, s) => this.shape((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, (x, y) => -((x - cx) / rx * .55 + (y - cy) / ry * .85), c, o);
    one(cx, 1); if (o.m) one(this.w - 1 - cx, -1); return this;
  }
  po(pts, c, o = {}) {
    const one = P => {
      const ys = P.map(p => p[1]), xs = P.map(p => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
      const ins = (x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if ((b > y + .01) !== (f > y + .01) && x < (e - a) * (y + .01 - b) / (f - b) + a + .5) r = !r; } return r; };
      this.shape(ins, (x, y) => -(((x - x0) / (x1 - x0 || 1) - .5) * .9 + ((y - y0) / (y1 - y0 || 1) - .5) * 1.1), c, o);
    };
    one(pts); if (o.m) one(pts.map(([x, y]) => [this.w - 1 - x, y])); return this;
  }
  eye(x, y, r = 2, iris = INK, white = '#ffffff', m = 1) {
    for (const cx of m ? [x, this.w - 1 - x] : [x]) { this.el(cx, y, r, r, white, {flat: 1}); this.rect(cx - (r > 2 ? 1 : 0), y - (r > 2 ? 0 : 0), r > 2 ? 2 : 1, 2, iris); } return this;
  }
  outline(c = INK) { const o = [...this.d]; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x+1,y) || this.get(x-1,y) || this.get(x,y+1) || this.get(x,y-1))) o[y * this.w + x] = c; this.d = o; return this; }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'); this.d.forEach((v, i) => { if (v) { g.fillStyle = v; g.fillRect(i % this.w, Math.floor(i / this.w), 1, 1); } }); return c; }
}
const art = (w, h, f, line = 1) => { const p = new Pix(w, h); f(p); if (line) p.outline(); return p.canvas(); };

// ---------- People (16x16, four directions, two steps) ----------
function person(o, dir, f) {
  return art(16, 16, p => {
    const sk = o.skin || '#f2c299', sd = mix(sk, '#a0503c', .35), hr = o.hair || '#6b3f22', sh = o.shirt, sl = dark(sh), pn = o.pants || '#4a4a6a', side = dir === 'left' || dir === 'right';
    if (o.cape) p.rect(side ? 4 : 3, 8, side ? 5 : 10, 6, o.cape).rect(side ? 4 : 3, 13, side ? 5 : 10, 1, dark(o.cape));
    if (o.dress) { p.rect(4, 10, 8, 5, sh).rect(3, 12, 10, 3, sh).rect(3, 14, 10, 1, sl).rect(f ? 5 : 9, 11, 1, 4, sl); }
    else if (side) { p.rect(f ? 5 : 6, 13, 2, 2, pn).rect(f ? 9 : 7, 13, 2, f ? 1 : 2, dark(pn)); }
    else { p.rect(5, 13, 2, f ? 2 : 1, pn).rect(9, 13, 2, f ? 1 : 2, pn); }
    p.rect(side ? 5 : 4, 8, side ? 6 : 8, 5, sh).rect(side ? 5 : 4, 12, side ? 6 : 8, 1, o.belt || sl);
    if (o.trim && dir !== 'up') p.rect(7, 8, 2, 4, o.trim);
    if (side) p.rect(7, 9, 2, 3, sl).rect(7, 11, 2, 1, sk);
    else p.rect(3, 9, 1, 3, sl).rect(12, 9, 1, 3, sl).px(3, 11, sk).px(12, 11, sk);
    // head
    p.rect(4, 2, 8, 6, sk).rect(5, 1, 6, 1, sk).rect(5, 7, 6, 1, sd);
    if (dir === 'up') p.rect(4, 2, 8, 5, hr).rect(5, 1, 6, 1, hr).rect(5, 7, 6, 1, dark(hr)).rect(5, 2, 3, 1, lite(hr));
    else if (side) { p.rect(4, 2, 5, 3, hr).rect(5, 1, 6, 2, hr).rect(4, 4, 2, 3, hr).rect(6, 1, 3, 1, lite(hr)).rect(9, 4, 1, 2, INK); }
    else { p.rect(4, 2, 8, 2, hr).rect(5, 1, 6, 1, hr).rect(4, 3, 1, 3, hr).rect(11, 3, 1, 3, hr).rect(6, 1, 3, 1, lite(hr)).rect(6, 4, 1, 2, INK).rect(9, 4, 1, 2, INK); }
    if (o.long) p.rect(3, 3, 1, 7, hr).rect(dir === 'right' ? 4 : 12, 3, 1, 7, hr);
    if (o.beard && dir !== 'up') p.rect(side ? 7 : 5, 6, side ? 5 : 6, 3, o.beard).rect(side ? 8 : 6, 9, side ? 3 : 4, 1, o.beard);
    if (o.hat === 'crown') p.rect(4, 1, 8, 1, '#f5c542').px(4, 0, '#f5c542').px(7, 0, '#f5c542').px(8, 0, '#e2475a').px(11, 0, '#f5c542');
    if (o.hat === 'tiara') p.rect(5, 1, 6, 1, '#f5c542').px(7, 0, '#7be0ff').px(8, 0, '#7be0ff');
    if (o.hat === 'helm') { p.rect(4, 1, 8, 3, '#aab4c8').rect(5, 0, 6, 1, '#d6deea').rect(4, 3, 8, 1, '#76809a'); if (dir === 'up') p.rect(4, 4, 8, 3, '#8e98b0'); else p.px(4, 4, '#76809a').px(11, 4, '#76809a'); if (o.plume) p.rect(7, 0, 2, 2, o.plume); }
    if (o.hat === 'hood') { p.rect(4, 0, 8, 3, sh).rect(3, 2, 1, 6, sh).rect(12, 2, 1, 6, sh).rect(4, 2, 1, 5, sl).rect(11, 2, 1, 5, sl); if (dir === 'up') p.rect(4, 2, 8, 6, sh); }
    if (o.hat === 'wizard') p.rect(3, 2, 10, 1, sl).rect(5, 1, 6, 1, sh).rect(6, 0, 4, 1, sh);
    if (o.hat === 'cap') p.rect(4, 1, 8, 2, o.capc || '#c8452e').rect(5, 0, 6, 1, o.capc || '#c8452e');
    if (o.hat === 'band') p.rect(4, 2, 8, 1, '#ffffff');
    if (o.eyes && dir !== 'up') p.rect(4, 3, 8, 5, '#120c1c').rect(6, 4, 1, 2, o.eyes).rect(9, 4, 1, 2, o.eyes);
    if (dir === 'left') { for (let y = 0; y < 16; y++) p.d.splice(y * 16, 16, ...p.d.slice(y * 16, y * 16 + 16).reverse()); }
  });
}
const FOLK = {
  hero:   {shirt:'#3b6fd4', cape:'#d43a44', hair:'#5a3519', pants:'#e8dcc0', belt:'#f5c542', trim:'#cfd8ea'},
  king:   {shirt:'#a02c4a', cape:'#6a1c3a', hair:'#e8e4dc', beard:'#f4f0e8', hat:'crown', dress:1, trim:'#f5c542'},
  liora:  {shirt:'#f09ac0', hair:'#e8b84a', hat:'tiara', dress:1, long:1, trim:'#fff0f6'},
  wizard: {shirt:'#5a48b8', hair:'#d8d8e8', beard:'#eeeef8', hat:'wizard', dress:1},
  guard:  {shirt:'#7a86a0', hair:'#40302a', hat:'helm', pants:'#565f78', plume:'#d43a44'},
  priest: {shirt:'#f0ece0', hair:'#8a6a4a', dress:1, trim:'#4aa6d8'},
  maid:   {shirt:'#4a5a8a', hair:'#7a3a20', dress:1, trim:'#ffffff', hat:'band'},
  man:    {shirt:'#4e8a4a', hair:'#7a4a24'},
  man2:   {shirt:'#c07a34', hair:'#2e2430', hat:'cap', capc:'#7a4a2a'},
  woman:  {shirt:'#c8603a', hair:'#4a2a1a', dress:1, long:1},
  woman2: {shirt:'#3a9a92', hair:'#1e1a26', skin:'#c98d62', dress:1, long:1},
  boy:    {shirt:'#e0b030', hair:'#8a4a20', pants:'#3a6a9a'},
  girl:   {shirt:'#d85a8a', hair:'#c87a30', dress:1},
  elder:  {shirt:'#7a6a58', hair:'#dcdce0', beard:'#f0f0f0', dress:1},
  shop:   {shirt:'#8a5a34', hair:'#3a2a20', trim:'#f0e4c8', skin:'#d9a070'},
  inn:    {shirt:'#4a78a8', hair:'#a8622c', dress:1, trim:'#ffffff'},
  sailor: {shirt:'#2c4a80', hair:'#d8d4cc', beard:'#e8e4dc', hat:'cap', capc:'#f0f0f0', pants:'#e0dccc'},
  desert: {shirt:'#e8dcb8', hair:'#1e1a26', skin:'#c98d62', hat:'hood', dress:1},
  shade:  {shirt:'#3a2258', cape:'#200f38', hat:'hood', dress:1, eyes:'#ff4a5a'},
};

// ---------- Field objects ----------
const OBJ = {
  golem: () => art(16, 16, p => p.el(4, 12, 2, 2.5, '#7d8490').el(11, 12, 2, 2.5, '#7d8490').el(7.5, 8, 5.5, 4.5, '#8f97a4').el(7.5, 4, 3.5, 3, '#a3abb8').px(6, 4, '#ffd34a').px(9, 4, '#ffd34a')),
  verdrake: () => art(16, 16, p => p.po([[1,3],[6,7],[4,11]], '#2f7a4a', {m:1}).el(7.5, 10, 4.5, 4.5, '#3fa45c').el(7.5, 11, 2.5, 3, '#e8d48a', {rim:null}).el(7.5, 5, 3.5, 3, '#4dbb6b').px(6, 4, '#ffe04a').px(9, 4, '#ffe04a').px(4, 1, '#f0e8d0').px(11, 1, '#f0e8d0').px(5, 2, '#f0e8d0').px(10, 2, '#f0e8d0')),
  sphinx: () => art(16, 16, p => p.el(7.5, 12, 6, 3, '#d8a850').rect(3, 13, 3, 2, '#e8c070').rect(10, 13, 3, 2, '#e8c070').po([[3,9],[4,1],[11,1],[12,9]], '#3a78b8').el(7.5, 5.5, 2.5, 3, '#e8c070', {rim:null}).px(6, 5, INK).px(9, 5, INK)),
  well: () => art(16, 16, p => p.el(7.5, 10, 6.5, 4.5, '#8a86a8').el(7.5, 9, 4.5, 2.6, '#7be0ff', {rim:'#4a4668'}).px(6, 8, '#fff').px(9, 9, '#fff')),
  chest: () => art(16, 16, p => p.rect(2, 5, 12, 9, '#a8662c').rect(2, 5, 12, 3, '#c98240').rect(2, 8, 12, 1, INK).rect(2, 5, 1, 9, '#f5c542').rect(13, 5, 1, 9, '#f5c542').rect(6, 7, 4, 3, '#f5c542').rect(7, 8, 2, 1, INK).rect(3, 12, 10, 1, '#7a4418')),
  open:  () => art(16, 16, p => p.rect(2, 3, 12, 3, '#7a4418').rect(2, 6, 12, 3, '#2a1a20').rect(2, 9, 12, 5, '#a8662c').rect(2, 9, 1, 5, '#f5c542').rect(13, 9, 1, 5, '#f5c542')),
  door:  () => art(16, 16, p => p.rect(1, 0, 14, 16, '#7a4a24').rect(3, 1, 3, 15, '#9a6232').rect(7, 1, 3, 15, '#9a6232').rect(11, 1, 2, 15, '#9a6232').rect(1, 3, 14, 2, '#5c6478').rect(1, 11, 14, 2, '#5c6478').rect(10, 7, 3, 3, '#f5c542').px(11, 8, INK), 0),
  up:    () => art(16, 16, p => { p.rect(0, 0, 16, 16, '#2a2438'); for (let i = 0; i < 5; i++) p.rect(1 + i, 12 - i * 3, 14 - i * 2, 3, mix('#8a849c', '#ece6f8', i / 4)).rect(1 + i, 14 - i * 3, 14 - i * 2, 1, '#4a445c'); }, 0),
  down:  () => art(16, 16, p => { p.rect(0, 0, 16, 16, '#6a6478'); for (let i = 0; i < 5; i++) p.rect(1 + i, 1 + i * 3, 14 - i * 2, 3, mix('#a8a2ba', '#1c1628', i / 4)); }, 0),
};

// ---------- Tiles ----------
const speck = (p, c, n, s, x0 = 0, y0 = 0, w = 16, h = 16) => { for (let i = 0; i < n; i++) p.px(x0 + Math.floor(hash2(i, s, 1) * w), y0 + Math.floor(hash2(i, s, 2) * h), c); };
const GR = '#62b24a', GD = '#4c9a3e', GL = '#86cc5c';
const grass = (p, s = 1) => { p.rect(0, 0, 16, 16, GR); for (let i = 0; i < 4; i++) { const x = 1 + Math.floor(hash2(i, s, 3) * 13), y = 2 + Math.floor(hash2(i, s, 4) * 12); p.px(x, y, GD).px(x + 1, y - 1, GL).px(x + 2, y, GD); } };
const sand = (p, s = 1) => { p.rect(0, 0, 16, 16, '#ecd590'); speck(p, '#d6b86c', 7, s); speck(p, '#fbeab4', 5, s + 9); };
const gloomG = (p, s = 1) => { p.rect(0, 0, 16, 16, '#57496b'); speck(p, '#43375a', 12, s); speck(p, '#6d5d84', 6, s + 5); };
const BRICK = { // face, light, mortar, top, floor, floor line
  castle: ['#8d97ae','#b3bccf','#5d667f','#454d66','#d9cfae','#c2b68f'],
  town:   ['#b8764a','#d3966a','#7c4a30','#5a3526','#d8b27a','#bd9258'],
  desert: ['#d3a65c','#ebc684','#a1743a','#8a5f30','#e2c890','#c9a868'],
  cave:   ['#7d6450','#9d8268','#564336','#33271f','#8f7a62','#7b6751'],
  fire:   ['#8a4a40','#ad6454','#5a2c2c','#331a20','#7e5a50','#6b4a42'],
  shrine: ['#dcb866','#f5dc9a','#aa8440','#8a6428','#f0dca4','#d8bd7c'],
  gloom:  ['#5d4a86','#7d68aa','#3a2c5a','#1f1634','#6a5f86','#574d72'],
};
const floorT = (p, k) => { const b = BRICK[k] || BRICK.town; p.rect(0, 0, 16, 16, b[4]);
  if (k === 'cave' || k === 'fire') { speck(p, b[5], 14, 3); speck(p, lite(b[4]), 4, 8); }
  else if (k === 'town') { for (let y = 3; y < 16; y += 4) p.rect(0, y, 16, 1, b[5]); p.rect(4, 0, 1, 3, b[5]).rect(11, 4, 1, 3, b[5]).rect(6, 8, 1, 3, b[5]).rect(13, 12, 1, 3, b[5]); }
  else p.rect(0, 15, 16, 1, b[5]).rect(15, 0, 1, 16, b[5]).rect(0, 0, 15, 1, lite(b[4])); };
const under = (p, k) => k === 'world' || k === 'town' ? grass(p, 2) : k === 'desert' ? sand(p, 2) : floorT(p, k);
const wallFace = (p, k) => { const b = BRICK[k] || BRICK.town; p.rect(0, 0, 16, 16, b[0]);
  if (k === 'cave' || k === 'fire') { speck(p, b[2], 22, 4); speck(p, b[1], 14, 6); p.rect(0, 0, 16, 2, b[1]).rect(0, 14, 16, 2, b[2]); return; }
  for (let r = 0; r < 4; r++) { const y = r * 4; p.rect(0, y, 16, 1, b[1]).rect(0, y + 3, 16, 1, b[2]); p.rect(r % 2 ? 3 : 11, y, 1, 4, b[2]); if (r % 2) p.rect(11, y, 1, 4, b[2]); else p.rect(3, y, 1, 4, b[2]); } };
const tree = (p, cx, cy, r, c = '#2f8040') => { p.rect(cx - 1, cy + r - 1, 2, 4, '#7a4a28'); p.el(cx - .5, cy, r, r, c, {rim:'#174a2c', lo:'#1f6334', hi:'#58ac50'}); };
const plate = (p, k, f) => { wallFace(p, k); p.rect(2, 3, 12, 11, '#5a3520').rect(3, 4, 10, 9, '#f2e2b8'); f(p); };
const TILES = {
  '~': (p, k, v) => { p.rect(0, 0, 16, 16, '#2f7fd0'); for (const [x, y, w] of [[1,3,4],[9,6,5],[3,10,5],[11,13,3]]) { const s = (x + v * 3) % 16; for (let i = 0; i < w; i++) p.px((s + i) % 16, y, '#7cc0f2'); p.px((s + 1) % 16, y + 1, '#2468b4'); } },
  'L': (p, k, v) => k === 'world' ? (grass(p, 2), p.po([[4,14],[5,3],[8,1],[11,4],[12,14]], '#9aa2b0').rect(7, 6, 2, 5, '#f5c542')) :
    (p.rect(0, 0, 16, 16, '#d8401c'), [[2,3,5],[9,2,4],[5,8,6],[1,12,4],[10,12,5]].forEach(([x, y, w]) => { const s = (x + v * 2) % 16; for (let i = 0; i < w; i++) p.px((s + i) % 16, y, '#ff9a2c').px((s + i) % 16, y + 1, '#ffd84a'); })),
  '.': (p, k, v) => k === 'world' ? grass(p, v + 1) : floorT(p, k), ',': (p, k, v) => grass(p, v + 1),
  '"': p => { grass(p, 3); for (const [x, y, c] of [[3,4,'#ff6b8a'],[10,3,'#ffd84a'],[6,10,'#ffffff'],[12,11,'#ff6b8a']]) p.px(x-1,y,c).px(x+1,y,c).px(x,y-1,c).px(x,y+1,c).px(x,y,'#ffb300'); },
  's': (p, k, v) => sand(p, v + 1), 'q': (p, k, v) => gloomG(p, v + 1),
  'w': (p, k, v) => { gloomG(p); p.el(5, 5, 4, 3, '#8a3fa8', {rim:'#3d1f55'}).el(11, 11, 4, 3, '#8a3fa8', {rim:'#3d1f55'}).px(5 + v % 2, 4, '#e39cff').px(11 - v % 2, 10, '#e39cff'); },
  'f': (p, k, v) => { grass(p, 2); tree(p, 4, 5, 4); tree(p, 12, v % 2 ? 6 : 5, 4); tree(p, 8, 10, 4.5); },
  'h': (p, k, v) => { grass(p, 4); p.el(5, 12, 5, 5, '#8fb850', {rim:'#4c7a34'}).el(11, 13, 5, 6, '#a3c65c', {rim:'#4c7a34'}).rect(0, 15, 16, 1, GR); },
  '^': (p, k, v) => { grass(p, 5); p.po([[-1,15],[4,5],[9,15]], '#8a7460', {rim:'#4a3a34'}).po([[3,16],[10,1],[17,16]], '#a38a70', {rim:'#4a3a34'}).po([[8,5],[10,1],[12,5],[10,6]], '#ffffff', {rim:null, flat:1}); },
  'hs': p => { sand(p, 4); p.el(5, 12, 5, 5, '#dcb45c', {rim:'#a87c38'}).el(11, 13, 5, 6, '#e6c270', {rim:'#a87c38'}).rect(0, 15, 16, 1, '#ecd590'); },
  '^s': p => { sand(p, 5); p.po([[-1,15],[4,5],[9,15]], '#b0683c', {rim:'#5a3024'}).po([[3,16],[10,1],[17,16]], '#c87e4a', {rim:'#5a3024'}); },
  'm': p => { gloomG(p); p.po([[-1,15],[4,4],[9,15]], '#3d3058', {rim:'#1a1228'}).po([[3,16],[10,0],[17,16]], '#4d3e6c', {rim:'#1a1228'}).px(10, 2, '#b89aff').px(9, 3, '#b89aff'); },
  '_': (p, k, v) => { p.rect(0, 0, 16, 16, '#d9b878'); speck(p, '#c09c5c', 9, v + 2); speck(p, '#eccf96', 6, v + 7); },
  '=': p => { p.rect(0, 0, 16, 16, '#b07a42'); for (let y = 0; y < 16; y += 4) p.rect(0, y, 16, 1, '#6e4522').rect(0, y + 1, 16, 1, '#cd9a5c'); p.px(2, 2, '#6e4522').px(13, 6, '#6e4522').px(2, 10, '#6e4522').px(13, 14, '#6e4522'); },
  'M': (p, k, v) => { p.rect(0, 0, 16, 16, '#2f7fd0').rect(1, 0, 14, 16, '#cfe8ff'); for (let y = 0; y < 16; y += 4) p.rect(1, y, 14, 1, '#8fb8ff'); p.rect(1, 0, 1, 16, '#ffffff').rect(14, 0, 1, 16, '#ffffff').px(5 + v, 5, '#fff6b0').px(10 - v, 11, '#fff6b0'); },
  '#': (p, k) => { const b = BRICK[k] || BRICK.town; p.rect(0, 0, 16, 16, b[3]); if (k === 'cave' || k === 'fire') speck(p, mix(b[3], b[0], .3), 8, 4); else p.rect(0, 0, 16, 1, mix(b[3], b[0], .5)).rect(7, 1, 1, 7, mix(b[3], '#000000', .25)).rect(0, 8, 16, 1, mix(b[3], '#000000', .25)); },
  'W': (p, k) => wallFace(p, k),
  't': p => { grass(p, 2); tree(p, 8, 6, 6.5); },
  'y': p => { sand(p, 2); p.po([[7,15],[6,6],[9,6],[10,15]], '#a8743c'); p.po([[8,6],[1,3],[2,8]], '#4aa050').po([[8,6],[14,3],[14,8]], '#4aa050').po([[8,6],[4,0],[11,0]], '#5cb85c'); },
  'p': (p, k) => { under(p, k); const b = BRICK[k] || BRICK.town; p.rect(3, 12, 10, 3, b[2]).rect(4, 2, 8, 11, b[0]).rect(5, 2, 2, 11, b[1]).rect(10, 2, 2, 11, b[2]).rect(3, 0, 10, 3, b[1]).rect(3, 3, 10, 1, b[2]); },
  'r': p => { p.rect(0, 0, 16, 16, '#c0323e').rect(0, 0, 2, 16, '#f0b838').rect(14, 0, 2, 16, '#f0b838').rect(2, 0, 1, 16, '#8a1e2e').rect(13, 0, 1, 16, '#8a1e2e').px(7, 7, '#e05a5a').px(8, 8, '#e05a5a'); },
  'c': (p, k) => { floorT(p, k); p.rect(0, 2, 16, 12, '#8a562c').rect(0, 2, 16, 5, '#d49a5a').rect(0, 7, 16, 1, '#5a3418').rect(4, 9, 1, 4, '#6e4220').rect(11, 9, 1, 4, '#6e4220'); },
  'B': (p, k) => { floorT(p, k); p.rect(2, 1, 12, 14, '#7a4a28').rect(3, 2, 10, 4, '#ffffff').rect(3, 6, 10, 8, '#4a7ac8').rect(3, 6, 10, 2, '#7aa6e8'); },
  'k': (p, k) => { floorT(p, k); p.rect(1, 0, 14, 15, '#6e4220'); for (const y of [1, 6, 11]) for (let x = 2; x < 14; x += 2) p.rect(x, y, 2, 4, ['#c8452e','#3a78b8','#e0b030','#4e8a4a','#8a5ab0','#e8dcc0'][(x + y) % 6]); },
  'h2': (p, k) => { floorT(p, k); p.el(7.5, 8, 6, 4, '#a8662c').rect(6, 6, 3, 2, '#fff'); },
  'd': (p, k) => { wallFace(p, k); p.rect(2, 1, 12, 15, '#2c1c18').rect(3, 2, 10, 14, BRICK[k]?.[4] || '#d8b27a').rect(3, 2, 10, 2, '#8a6a48'); },
  '/': (p, k) => plate(p, k, p => { for (let i = 0; i < 6; i++) p.px(5 + i, 11 - i, '#8a94aa').px(6 + i, 11 - i, '#5c6478'); p.px(5, 9, '#b8862c').px(7, 11, '#b8862c').px(4, 12, '#b8862c'); }),
  '%': (p, k) => plate(p, k, p => p.rect(7, 5, 2, 2, '#8a94aa').el(7.5, 9.5, 2.6, 2.6, '#e2475a', {rim:null})),
  '!': (p, k) => plate(p, k, p => p.rect(4, 6, 1, 6, '#6e4220').rect(5, 9, 7, 2, '#4a7ac8').rect(5, 7, 2, 2, '#8a94aa').rect(11, 9, 1, 3, '#6e4220')),
  '*': (p, k) => plate(p, k, p => p.el(5.5, 8, 1.8, 1.8, '#d09a20', {rim:null, flat:1}).px(5, 8, '#f2e2b8').rect(7, 8, 5, 1, '#d09a20').px(10, 9, '#d09a20').px(11, 9, '#d09a20')),
  'x': (p, k, v) => { floorT(p, k); p.rect(6, 7, 4, 8, '#8a6428').el(7.5, 5, 2.4, v % 2 ? 4 : 3.4, '#ff9a2c', {rim:null}).rect(7, 4, 2, 3, '#ffe88a'); },
  'C': p => { grass(p, 2); p.rect(1, 6, 14, 9, '#aab4c8').rect(1, 6, 14, 1, '#dce4f0').rect(1, 13, 14, 2, '#76809a'); for (const x of [0, 6, 12]) p.rect(x, 3, 4, 12, '#c0cadc').rect(x + 3, 3, 1, 12, '#8a94aa').px(x, 2, '#c0cadc').px(x + 2, 2, '#c0cadc'); p.rect(6, 11, 4, 4, '#5a3520').rect(7, 0, 1, 3, '#5a3520').rect(8, 0, 4, 2, '#d43a44'); p.outline(); },
  'T': (p, k) => { p.rect(0, 0, 16, 16, 'x'); },
  'V': p => { TILES['^'](p, 'world', 0); p.el(8, 12, 3.6, 4.6, '#1b1426', {rim:'#4a3a34', flat:1}).rect(0, 15, 16, 1, '#d9b878'); },
  'S': p => { sand(p, 1); p.po([[1,8],[8,1],[15,8]], '#f0cf7a').rect(2, 8, 12, 6, '#e0b85c').rect(1, 14, 14, 1, '#aa8440'); for (const x of [3, 6, 9, 12]) p.rect(x, 8, 1, 6, '#fff0c0'); p.rect(7, 10, 2, 4, '#5a3520').rect(7, 4, 2, 2, '#e2475a'); p.outline(); },
  'G': p => { gloomG(p); p.rect(2, 6, 12, 9, '#33265a'); for (const [x, y] of [[1, 4], [6, 0], [11, 4]]) p.rect(x, y + 3, 4, 13 - y, '#43347a').rect(x + 3, y + 3, 1, 13 - y, '#241a42').rect(x + 1, y, 2, 3, '#43347a').px(x + 1, y + 6, '#ff5a6a'); p.rect(7, 11, 2, 4, '#ff5a6a'); p.outline(); },
};
TILES['T'] = (p, k) => { (k === 'sandtown' ? sand : grass)(p, 2); for (const [x, y, c] of [[1, 3, '#c8452e'], [8, 1, '#3a78b8'], [5, 8, '#d88a2c']]) p.po([[x - 1, y + 4], [x + 3, y], [x + 7, y + 4]], c).rect(x, y + 4, 6, 3, '#f2e2b8').rect(x + 2, y + 5, 2, 2, '#5a3520'); p.outline(); };

const tileCache = {};
function tile(ch, theme, v = 0) { const k = ch + theme + v; return tileCache[k] ||= art(16, 16, p => TILES[ch](p, theme, v), 0); }
const spriteCache = {};
function folk(look, dir = 'down', f = 0) { const k = look + dir + f; return spriteCache[k] ||= OBJ[look] ? OBJ[look]() : person(FOLK[look] || FOLK.man, dir, f); }

// ---------- Monsters ----------
const FANG = '#ffffff';
const DRAW = {
  puddling: p => p.el(23.5, 38, 21, 7, '#8a5a3c').el(23.5, 31, 15, 11, '#a8704a').el(12, 22, 3, 3.5, '#a8704a').el(35, 18, 2.4, 3, '#a8704a').el(17, 25, 3, 1.6, '#e8c09a', {rim:null, flat:1}).eye(17, 30, 3.6, '#2c5a34').el(23.5, 38, 4, 2.4, INK, {rim:null, flat:1}).rect(22, 39, 4, 1, '#e2475a').el(6, 42, 3, 2, '#a8704a').el(41, 41, 4, 2.4, '#a8704a').rect(30, 21, 5, 1, '#5aa04a').rect(33, 20, 1, 3, '#5aa04a'),
  batling: p => p.po([[19,20],[3,8],[0,26],[6,23],[9,31],[14,26],[18,31]], '#6a4a9a', {m:1}).po([[16,17],[15,6],[21,13]], '#8a68c0', {m:1}).el(23.5, 24, 9, 9.5, '#8a68c0').el(23.5, 28, 5.5, 5, '#c8b0ea', {rim:null}).eye(19.5, 22, 3, '#c8243a').rect(20, 28, 8, 1, INK).px(21, 29, FANG).px(26, 29, FANG).px(21, 30, FANG).px(26, 30, FANG).po([[19,33],[18,38],[21,37]], '#6a4a9a', {m:1}),
  mushling: p => p.el(23.5, 34, 9, 11, '#f0dcb4').el(16, 45, 4, 2, '#d8b888', {m:1}).el(23.5, 19, 20, 12, '#d8483c').rect(6, 27, 36, 3, '#f6e8cc').el(13, 17, 4, 3, '#fff2dc', {rim:null, flat:1}).el(27, 12, 4.5, 3, '#fff2dc', {rim:null, flat:1}).el(36, 20, 3, 3, '#fff2dc', {rim:null, flat:1}).rect(19, 33, 2, 4, INK).rect(27, 33, 2, 4, INK).rect(21, 40, 6, 1, INK).el(12, 36, 2, 4, '#f0dcb4', {m:1}),
  goblin: p => p.el(17, 44, 4, 3, '#4a3424', {m:1}).el(23.5, 34, 9, 9, '#8a5a34').rect(15, 38, 18, 2, '#e0b030').el(11, 33, 3, 6, '#6aa83c').el(37, 30, 3, 5, '#6aa83c').po([[14,17],[1,11],[13,24]], '#7cbc48', {m:1}).el(23.5, 18, 11, 10, '#7cbc48').eye(18.5, 17, 3, '#c8243a').rect(18, 24, 12, 2, INK).px(19, 24, FANG).px(22, 25, FANG).px(26, 24, FANG).px(28, 25, FANG).po([[36,28],[39,6],[45,8],[42,28]], '#a8743c').po([[23,20],[21,23],[26,23]], '#5a9434'),
  spook: p => p.po([[10,20],[9,40],[14,36],[18,43],[23,37],[29,43],[33,36],[39,40],[37,20]], '#e4ecff').el(23.5, 19, 14, 14, '#f4f8ff').el(18, 18, 2.6, 4, INK, {rim:null, flat:1, m:1}).el(23.5, 27, 3, 3.6, '#5a3a7a', {rim:null, flat:1}).px(18, 16, '#7be0ff').px(29, 16, '#7be0ff').el(8, 26, 4, 3, '#f4f8ff', {m:1}),
  spider: p => { for (const [a, b, c, d] of [[14,22,4,10],[13,26,1,22],[13,30,1,36],[15,33,6,44]]) p.po([[a,b-1],[(a+c)/2-1,Math.min(b,d)-4],[c,d],[(a+c)/2+1,Math.min(b,d)-1],[a,b+2]], '#4a3a58', {m:1}); p.el(23.5, 22, 12, 11, '#6a4a78').el(23.5, 18, 4, 5, '#e2475a', {rim:null}).el(23.5, 34, 8, 7, '#7e5a8e').eye(20, 32, 2.4, '#c8243a').rect(15, 35, 2, 2, '#ff5a6a').rect(31, 35, 2, 2, '#ff5a6a').po([[20,39],[19,44],[22,41]], FANG, {m:1}); },
  bones: p => p.rect(18, 36, 3, 9, '#e8e4d0').rect(27, 36, 3, 9, '#e8e4d0').rect(16, 44, 5, 2, '#c8c2a8').rect(27, 44, 5, 2, '#c8c2a8').rect(22, 22, 4, 14, '#e8e4d0').el(23.5, 26, 8, 2, '#e8e4d0').el(23.5, 30, 7, 1.8, '#e8e4d0').el(23.5, 36, 6, 2, '#c8c2a8').el(23.5, 12, 9, 8.5, '#f6f2e0').rect(18, 18, 12, 5, '#f6f2e0').el(19.5, 12, 2.6, 3, INK, {rim:null, flat:1, m:1}).px(19, 12, '#ff5a6a').px(28, 12, '#ff5a6a').rect(19, 20, 10, 1, INK).rect(21, 19, 1, 3, INK).rect(24, 19, 1, 3, INK).rect(27, 19, 1, 3, INK).el(9, 30, 7, 8, '#8a5a34').el(9, 30, 2.4, 2.8, '#c0cadc').po([[36,30],[38,5],[41,2],[42,30]], '#c0cadc').rect(34, 29, 11, 3, '#b8862c').rect(38, 32, 3, 5, '#6e4220'),
  wolf: p => p.po([[36,26],[47,12],[44,30]], '#3a3450').rect(12, 34, 5, 11, '#3a3450').rect(32, 34, 5, 11, '#3a3450').el(26, 29, 15, 9, '#4e4668').rect(17, 35, 5, 11, '#4e4668').rect(26, 36, 5, 10, '#4e4668').po([[7,12],[8,1],[14,8]], '#4e4668').po([[17,8],[22,1],[23,13]], '#4e4668').el(15, 17, 10, 9.5, '#5f567c').el(13, 23, 6, 4.5, '#8a82a8').el(12, 20, 2, 1.6, INK, {rim:null, flat:1}).rect(9, 14, 3, 2, '#ffe04a').rect(17, 14, 3, 2, '#ffe04a').px(10, 14, INK).px(18, 14, INK).rect(9, 25, 9, 1, INK).px(10, 26, FANG).px(13, 26, FANG).px(16, 26, FANG),
  crow: p => p.po([[19,22],[2,4],[0,18],[4,16],[3,26],[8,23],[9,33],[19,31]], '#2c3a68', {m:1}).po([[19,36],[17,46],[23,42],[30,46],[28,36]], '#24305a').el(23.5, 28, 8, 11, '#3c4e88').el(23.5, 15, 8, 8, '#4a5ea0').po([[19,16],[23.5,27],[29,16]], '#f5b42c').eye(19, 13, 2.6, '#c8243a').po([[21,8],[17,0],[24,5],[27,0],[27,8]], '#ffe04a').rect(20, 40, 2, 5, '#f5b42c').rect(26, 40, 2, 5, '#f5b42c'),
  gobmage: p => p.po([[11,46],[17,24],[30,24],[37,46]], '#5a3a9a').rect(22, 26, 4, 20, '#e0b030').po([[13,19],[2,14],[13,25]], '#7cbc48', {m:1}).el(23.5, 20, 10, 8, '#7cbc48').eye(19, 20, 2.6, '#c8243a').rect(20, 25, 8, 1, INK).px(21, 26, FANG).px(26, 26, FANG).po([[8,15],[24,-3],[40,15]], '#6a48b4').rect(8, 14, 32, 3, '#e0b030').po([[22,8],[24,4],[27,8],[24,11]], '#ffe88a').el(10, 34, 3, 3, '#7cbc48').rect(6, 16, 2, 30, '#8a562c').el(6.5, 13, 4, 4, '#ff7a3c').px(5, 11, '#fff'),
  ogre: p => p.el(16, 44, 6, 3.5, '#8a5a3c', {m:1}).el(23.5, 31, 15, 13, '#c98a54').po([[9,36],[12,45],[24,42],[36,45],[38,36]], '#6e4a8a').el(6, 28, 4.5, 9, '#c98a54').el(41, 25, 4.5, 8, '#c98a54').el(23.5, 13, 9.5, 9.5, '#d89a62').po([[16,8],[12,0],[20,4]], '#f0e8d0', {m:1}).rect(17, 9, 14, 2, '#7a4a28').eye(19.5, 13, 2.2, INK).rect(18, 19, 12, 2, INK).po([[19,20],[20,14],[22,20]], FANG, {m:1}).po([[38,22],[37,2],[47,1],[45,22]], '#8a562c').px(40, 6, FANG).px(44, 9, FANG).px(41, 13, FANG),
  lizard: p => p.po([[30,34],[46,42],[44,46],[27,44]], '#3a8a6a').el(17, 44, 5, 3, '#3a8a6a', {m:1}).el(23.5, 32, 10, 11, '#4aa884').el(23.5, 33, 6, 8, '#e8d48a', {rim:null}).rect(14, 25, 20, 5, '#8a94aa').po([[14,16],[12,3],[20,8]], '#e2475a').po([[21,8],[24,0],[28,8]], '#e2475a').el(23.5, 14, 10, 8, '#5cc49a').el(21, 19, 9, 5, '#6ad4a8').rect(14, 21, 14, 1, INK).px(15, 22, FANG).px(18, 22, FANG).px(21, 22, FANG).rect(18, 12, 3, 3, '#ffe04a').rect(19, 12, 1, 3, INK).rect(27, 12, 3, 3, '#ffe04a').rect(28, 12, 1, 3, INK).el(9, 32, 7, 9, '#5c6c9a').el(9, 32, 3, 4, '#f5c542').rect(38, 6, 2, 38, '#8a562c').po([[36,10],[39,-1],[43,10]], '#dce4f0'),
  scorpion: p => p.po([[33,33],[42,28],[43,14],[36,5],[27,6],[28,11],[34,11],[37,17],[36,26],[29,29]], '#c87a2c').po([[28,3],[19,12],[28,13]], '#e2475a').el(4, 30, 4, 6, '#e09a3c').po([[2,26],[3,15],[7,22]], '#f0b85a').po([[6,24],[11,17],[10,27]], '#f0b85a').el(24, 35, 14, 8, '#d88a34').el(20, 34, 9, 7, '#e8a448').rect(12, 30, 2, 3, INK).rect(20, 30, 2, 3, INK).po([[13,38],[12,43],[16,40]], FANG).po([[22,38],[22,43],[25,40]], FANG).po([[26,40],[24,47],[29,42]], '#a8601c').po([[33,39],[34,47],[37,41]], '#a8601c').po([[14,41],[9,47],[18,43]], '#a8601c'),
  imp: p => p.po([[17,26],[2,12],[3,28],[9,27],[14,34]], '#a02838', {m:1}).po([[27,38],[38,44],[43,38],[40,36],[37,40],[29,34]], '#d8402c').el(18, 44, 3.5, 3, '#c8342c', {m:1}).el(23.5, 33, 7.5, 9, '#e8503a').el(23.5, 35, 4, 5.5, '#ffb05a', {rim:null}).po([[15,12],[11,0],[20,8]], '#f0e8d0', {m:1}).el(23.5, 18, 10, 9.5, '#f0643c').eye(19, 17, 3, '#7a1020', '#ffe88a').rect(18, 23, 12, 2, INK).px(19, 23, FANG).px(22, 23, FANG).px(25, 23, FANG).px(28, 23, FANG).po([[4,40],[7,28],[9,33],[12,27],[13,40]], '#ff9a2c').el(8.5, 38, 3, 4, '#ffe88a', {rim:null, flat:1}),
  wraith: p => p.po([[14,14],[7,30],[4,46],[12,41],[16,47],[23,42],[31,47],[36,41],[44,46],[40,30],[33,14]], '#3a2c5e').el(23.5, 15, 12, 13, '#4c3a7a').el(23.5, 17, 7.5, 8.5, '#0f0a1c', {flat:1}).rect(18, 15, 4, 3, '#7bffd8').rect(26, 15, 4, 3, '#7bffd8').px(20, 16, '#fff').px(27, 16, '#fff').po([[12,26],[2,22],[4,27],[1,29],[6,30],[13,32]], '#8a7ab8', {m:1}).el(23.5, 34, 3, 3, '#7bffd8', {rim:'#0f0a1c'}),
  knight: p => p.po([[11,18],[6,46],[41,46],[36,18]], '#6a1830').rect(16, 36, 6, 10, '#3e4460').rect(26, 36, 6, 10, '#3e4460').el(23.5, 28, 11, 10, '#565e80').rect(22, 20, 4, 16, '#7e88ac').el(12, 21, 5, 4, '#6c769a', {m:1}).el(23.5, 11, 8, 9, '#6c769a').rect(17, 10, 14, 4, '#0f0a1c').rect(18, 11, 4, 2, '#ff4a5a').rect(26, 11, 4, 2, '#ff4a5a').rect(23, 13, 2, 6, '#3e4460').po([[17,5],[9,-1],[14,11]], '#c8bca0', {m:1}).el(9, 32, 7, 9, '#7a2038').po([[7,28],[9,25],[12,28],[9,38]], '#f5c542').po([[37,30],[38,3],[41,-1],[43,3],[43,30]], '#aab4d8').rect(34, 29, 12, 3, '#b8862c').rect(38, 32, 4, 6, '#5a3520'),
  gargoyle: p => p.po([[16,22],[3,2],[0,30],[7,26],[9,34],[16,32]], '#5c5f74', {m:1}).el(16, 43, 5, 3.5, '#6c7088', {m:1}).el(23.5, 31, 10, 11, '#7e839c').el(13, 34, 3.5, 7, '#8a90aa', {m:1}).po([[16,10],[9,3],[13,16]], '#c8c4b8', {m:1}).el(23.5, 16, 9.5, 9.5, '#8a90aa').rect(17, 11, 6, 2, '#4a4d62').rect(25, 11, 6, 2, '#4a4d62').rect(18, 14, 4, 3, '#ff9a2c').rect(26, 14, 4, 3, '#ff9a2c').rect(18, 21, 12, 3, INK).po([[18,21],[19,25],[21,21]], FANG, {m:1, rim:null}).rect(20, 32, 7, 1, '#4a4d62').rect(21, 35, 6, 1, '#4a4d62'),
  guardian: p => p.rect(16, 48, 11, 13, '#6a7284').rect(37, 48, 11, 13, '#6a7284').rect(14, 58, 15, 4, '#8a94a8').rect(35, 58, 15, 4, '#8a94a8').po([[12,20],[16,48],[47,48],[52,20]], '#8a94a8').po([[14,22],[2,26],[0,50],[10,52],[14,34]], '#7a8498', {m:1}).el(6, 52, 6, 5, '#9aa4b8', {m:1}).rect(20, 3, 24, 19, '#9aa4b8').rect(20, 3, 24, 4, '#c4ccdc').rect(20, 19, 24, 3, '#6a7284').rect(23, 10, 18, 5, INK).rect(25, 11, 5, 3, '#ffd34a').rect(34, 11, 5, 3, '#ffd34a').el(31.5, 33, 7, 7, '#4a5264').el(31.5, 33, 4.5, 4.5, '#ffd34a').po([[18,40],[22,47],[16,46]], '#5aa04a').rect(44, 25, 4, 2, '#5a6274').rect(17, 28, 2, 7, '#5a6274').el(22, 4, 4, 2, '#5aa04a').rect(21, 16, 22, 1, '#6a7284'),
  verdrake: p => p.po([[30,34],[6,4],[1,34],[9,31],[13,42],[21,38],[28,46]], '#2f7a4a', {m:1}).po([[52,52],[74,58],[79,44],[72,47],[70,52],[54,46]], '#3fa45c').el(26, 57, 9, 5.5, '#3fa45c', {m:1}).el(39.5, 45, 17, 16, '#3fa45c').el(39.5, 48, 10.5, 12, '#ecd890').rect(31, 44, 18, 1, '#c8a850').rect(30, 49, 20, 1, '#c8a850').rect(31, 54, 18, 1, '#c8a850').po([[32,30],[33,18],[46,18],[47,30]], '#3fa45c').po([[30,12],[22,0],[36,7]], '#f0e8d0', {m:1}).el(39.5, 17, 13, 10, '#4dbb6b').el(39.5, 24, 10, 6, '#62cc7e').rect(30, 14, 7, 5, '#ffe04a').rect(43, 14, 7, 5, '#ffe04a').rect(33, 14, 2, 5, INK).rect(45, 14, 2, 5, INK).rect(30, 13, 7, 1, INK).rect(43, 13, 7, 1, INK).px(36, 22, INK).px(43, 22, INK).rect(31, 26, 18, 1, INK).po([[32,26],[33,31],[35,26]], FANG, {m:1, rim:null}).po([[20,54],[18,61],[23,59]], FANG, {m:1}).el(18, 45, 4, 7, '#3fa45c', {m:1}),
  malgrath: p => p.po([[20,18],[6,40],[2,63],[61,63],[57,40],[43,18]], '#2c1a4c').po([[24,24],[19,63],[44,63],[39,24]], '#4a2c7a').rect(30, 28, 4, 35, '#d8a82c').po([[14,22],[2,14],[10,30],[22,30]], '#6a3aa8', {m:1}).el(31.5, 17, 11, 12, '#b8a8d8').po([[20,16],[21,3],[31.5,9],[42,3],[43,16],[31.5,12]], '#1f1236').po([[21,8],[12,-1],[17,14]], '#e8dcc0', {m:1}).po([[25,8],[31.5,-1],[38,8]], '#d8a82c').rect(30, 4, 4, 3, '#ff4a5a').rect(24, 15, 6, 3, '#ff4a5a').rect(34, 15, 6, 3, '#ff4a5a').px(27, 16, '#ffe88a').px(36, 16, '#ffe88a').rect(27, 23, 9, 1, INK).px(28, 24, FANG).px(35, 24, FANG).rect(6, 8, 3, 54, '#5a3520').el(7, 7, 5, 5, '#ff4ad8').px(5, 5, '#fff').el(9, 38, 4, 3.5, '#b8a8d8').el(53, 40, 4, 3.5, '#b8a8d8').el(55, 32, 5, 5, '#8a4aff', {rim:'#d8b8ff'}),
  dragon: p => p.po([[36,34],[10,0],[0,38],[9,33],[12,47],[21,41],[24,52],[36,46]], '#3a1f5e', {m:1}).po([[60,60],[88,66],[95,48],[86,52],[82,58],[62,52]], '#4e2c7e').el(32, 67, 11, 5.5, '#4e2c7e', {m:1}).el(47.5, 52, 20, 18, '#4e2c7e').el(47.5, 56, 12.5, 13, '#b07ad8').rect(37, 50, 21, 1, '#7a4aa8').rect(36, 56, 23, 1, '#7a4aa8').rect(37, 62, 21, 1, '#7a4aa8').po([[38,36],[40,20],[55,20],[57,36]], '#4e2c7e').po([[36,12],[22,-1],[43,6]], '#f0e0c0', {m:1}).po([[33,18],[20,16],[34,24]], '#f0e0c0', {m:1}).el(47.5, 18, 16, 12, '#603a96').el(47.5, 27, 12, 7, '#7448b0').po([[45,8],[47.5,1],[50,8]], '#ff4a5a').rect(35, 15, 9, 5, '#ff4a5a').rect(52, 15, 9, 5, '#ff4a5a').rect(39, 15, 2, 5, '#ffe88a').rect(55, 15, 2, 5, '#ffe88a').rect(35, 14, 9, 1, INK).rect(52, 14, 9, 1, INK).px(43, 25, INK).px(52, 25, INK).rect(37, 29, 22, 2, INK).po([[38,29],[40,36],[42,29]], FANG, {m:1, rim:null}).po([[44,30],[45,33],[46,30]], FANG, {m:1, rim:null}).po([[24,64],[21,71],[28,69]], FANG, {m:1}).el(22, 52, 5, 8, '#4e2c7e', {m:1}),
};
const SIZES = {guardian:[64,64], verdrake:[80,64], malgrath:[64,64], dragon:[96,74]};
const monCache = {};
function monster(id) { return monCache[id] ||= art(...(SIZES[id] || [48, 48]), DRAW[id]); }

// Battle backdrops, 176x176
const SKY = {field:['#8fd0f4','#d8f0fa','#62b24a','#4c9a3e'], desert:['#f6b56a','#fde3a8','#ecd590','#d6b86c'], cave:['#2a2230','#41343e','#6b5646','#564336'], fire:['#3a1620','#7a2c24','#6e4a42','#8a3a28'], gloom:['#1c1236','#463072','#4a3d62','#352a4c']};
const bgCache = {};
function backdrop(k) {
  return bgCache[k] ||= art(176, 176, p => {
    const [a, b, c, d] = SKY[k];
    for (let y = 0; y < 176; y++) for (let x = 0; x < 176; x++) {
      if (y < 104) { const t = y / 104 * 5, s = Math.floor(t), e = (t - s) > ((x + y) % 2 ? .75 : .5); p.d[y * 176 + x] = mix(a, b, Math.min(1, (s + (e ? 1 : 0)) / 5)); }
      else p.d[y * 176 + x] = hash2(x >> 1, y, 9) > .9 - (y - 104) / 400 ? d : c;
    }
    const hill = (f, col) => { for (let x = 0; x < 176; x++) for (let y = Math.round(f(x)); y < 106; y++) p.d[y * 176 + x] = col; };
    if (k === 'field') { hill(x => 82 + Math.sin(x / 17) * 8 + Math.sin(x / 7) * 2, '#7cb8a0'); hill(x => 94 + Math.sin(x / 11 + 2) * 5, '#4c9a5a'); for (const [x, y] of [[20,24],[120,16],[78,38]]) { p.el(x, y, 12, 4, '#ffffff', {rim:null, flat:1}).el(x + 8, y - 3, 8, 4, '#ffffff', {rim:null, flat:1}); } }
    if (k === 'desert') { hill(x => 88 + Math.sin(x / 23) * 8, '#e0a860'); hill(x => 98 + Math.sin(x / 13 + 1) * 4, '#e6c078'); p.el(138, 28, 11, 11, '#fff2b8', {rim:null, flat:1}); }
    if (k === 'cave' || k === 'fire') { const r = k === 'cave' ? '#1c1620' : '#280e18'; for (let i = 0; i < 12; i++) { const x = i * 16 - 4, h = 14 + hash2(i, 2) * 34; p.po([[x, -1], [x + 7, h], [x + 15, -1]], r, {rim:null, flat:1}); } hill(x => 96 + hash2(x >> 3, 4) * 6, r); if (k === 'fire') p.rect(0, 103, 176, 4, '#ff7a2c').rect(0, 103, 176, 1, '#ffd84a'); }
    if (k === 'gloom') { for (let i = 0; i < 6; i++) { const x = 6 + i * 32; p.rect(x, 10, 12, 96, '#2a1d48').rect(x + 1, 10, 3, 96, '#5a4488').rect(x - 2, 6, 16, 6, '#5a4488').rect(x - 2, 100, 16, 6, '#5a4488'); } }
  }, 0);
}
