'use strict';
// All balance numbers live here. Change these to make the game easier or harder.

// Hero growth. xp = total experience needed to reach the level.
const LEVELS = [null,
  {xp:0,    str:5,  agi:5,  hp:20,  mp:0},
  {xp:7,    str:7,  agi:6,  hp:26,  mp:0},
  {xp:19,   str:9,  agi:8,  hp:32,  mp:8,   learn:'mend'},
  {xp:46,   str:12, agi:10, hp:38,  mp:13,  learn:'spark'},
  {xp:84,   str:16, agi:13, hp:45,  mp:18},
  {xp:145,  str:21, agi:17, hp:52,  mp:24,  learn:'doze'},
  {xp:265,  str:27, agi:22, hp:60,  mp:30,  learn:'glow'},
  {xp:400,  str:33, agi:28, hp:68,  mp:37,  learn:'homeward'},
  {xp:630,  str:40, agi:34, hp:77,  mp:45,  learn:'ward'},
  {xp:930,  str:48, agi:40, hp:87,  mp:54},
  {xp:1400, str:56, agi:46, hp:97,  mp:63,  learn:'greatmend'},
  {xp:2000, str:64, agi:53, hp:108, mp:73},
  {xp:2750, str:72, agi:60, hp:119, mp:84,  learn:'blaze'},
  {xp:3650, str:80, agi:68, hp:131, mp:95},
  {xp:4650, str:90, agi:76, hp:145, mp:108},
];
const MAX_LEVEL = LEVELS.length - 1;

const SPELLS = {
  mend:     {n:'Mend',       mp:3, d:'Heals about 25 HP.',             heal:[20,30], both:1},
  spark:    {n:'Spark',      mp:3, d:'A small bolt of fire.',          dmg:[12,20]},
  doze:     {n:'Doze',       mp:3, d:'May put a monster to sleep.',    sleep:1},
  glow:     {n:'Glow',       mp:2, d:'Lights up dark caves.',          field:1},
  homeward: {n:'Homeward',   mp:6, d:'Flies you back to the castle.',  field:1},
  ward:     {n:'Ward',       mp:2, d:'Keeps monsters away outdoors.',  field:1},
  greatmend:{n:'Great Mend', mp:8, d:'Heals about 80 HP.',             heal:[70,90], both:1},
  blaze:    {n:'Blaze',      mp:7, d:'A roaring wall of fire.',        dmg:[48,64]},
};

// Equipment. The position in each list is stored in saves: only ever add to the end.
const WEAPONS = [
  {n:'Practice Sword', p:0,    v:3},
  {n:'Oak Club',       p:50,   v:6},
  {n:'Bronze Sword',   p:120,  v:12},
  {n:'Iron Axe',       p:300,  v:20},
  {n:'Steel Sword',    p:650,  v:28},
  {n:'Flame Blade',    p:1500, v:38},
  {n:'Dawnblade',      p:0,    v:50},
];
const ARMORS = [
  {n:'Cloth Tunic',    p:0,    v:2},
  {n:'Leather Vest',   p:60,   v:5},
  {n:'Chain Mail',     p:220,  v:12},
  {n:'Iron Plate',     p:500,  v:20},
  {n:'Silver Plate',   p:1400, v:30},
];
const SHIELDS = [
  {n:'No shield',      p:0,    v:0},
  {n:'Wooden Shield',  p:40,   v:3},
  {n:'Iron Shield',    p:240,  v:8},
  {n:'Silver Shield',  p:1000, v:16},
];
// Order is stored in saves: only ever add to the end.
const ITEMS = {
  herb:   {n:'Healing Herb', p:8,  d:'Heals about 30 HP.', heal:[26,36]},
  torch:  {n:'Torch',        p:8,  d:'Lights up a dark cave.'},
  feather:{n:'Sky Feather',  p:25, d:'Flies you back to the castle.'},
  water:  {n:'Holy Water',   p:15, d:'Keeps monsters away outdoors.'},
  dew:    {n:'Moon Dew',     p:60, d:'Restores about 40 MP.', mp:[35,45]},
  key:    {n:'Magic Key',    p:30, d:'Opens one locked door, then melts.'},
};
const MAX_STACK = 9;
const SHOPS = {
  brookW: {t:'gear', w:[1,2], a:[1],   s:[1]},
  brookI: {t:'item', i:['herb','torch','feather','water']},
  saltW:  {t:'gear', w:[3,4], a:[2,3], s:[2]},
  saltI:  {t:'item', i:['herb','torch','feather','water','dew']},
  saltK:  {t:'item', i:['key']},
  emberW: {t:'gear', w:[5],   a:[4],   s:[3]},
  emberI: {t:'item', i:['herb','feather','water','dew','key']},
};
const INNS = {brook:6, salt:15, ember:30};

// fire: [chance, min, max, text]   sleep: chance   r: magic resistance 0-1
const MONSTERS = {
  puddling: {n:'Puddling',      hp:5,   atk:7,  def:2,  xp:2,   g:5,  r:0},
  batling:  {n:'Batling',       hp:6,   atk:8,  def:4,  xp:2,   g:6,  r:0},
  mushling: {n:'Mushling',      hp:8,   atk:9,  def:4,  xp:3,   g:8,  r:0},
  goblin:   {n:'Goblin',        hp:15,  atk:16, def:8,  xp:8,   g:16, r:0},
  spook:    {n:'Spook',         hp:13,  atk:15, def:10, xp:9,   g:18, r:.1, fire:[.2,3,7,'{m} hurls a cold blue flame!']},
  spider:   {n:'Cave Spider',   hp:19,  atk:20, def:10, xp:11,  g:22, r:0},
  bones:    {n:'Bone Soldier',  hp:23,  atk:22, def:14, xp:13,  g:26, r:.1},
  wolf:     {n:'Shadow Wolf',   hp:34,  atk:34, def:20, xp:26,  g:52, r:.1},
  crow:     {n:'Storm Crow',    hp:30,  atk:32, def:30, xp:27,  g:55, r:.1},
  gobmage:  {n:'Goblin Mage',   hp:32,  atk:28, def:22, xp:30,  g:62, r:.3, fire:[.35,7,13,'{m} casts Spark!']},
  ogre:     {n:'Ogre',          hp:54,  atk:48, def:32, xp:54,  g:100,r:.1},
  lizard:   {n:'Lizard Guard',  hp:48,  atk:46, def:38, xp:56,  g:105,r:.2},
  scorpion: {n:'Sand Scorpion', hp:76,  atk:64, def:52, xp:112, g:165,r:.2},
  imp:      {n:'Flame Imp',     hp:64,  atk:58, def:44, xp:108, g:160,r:.6, fire:[.35,13,21,'{m} spits a ball of flame!']},
  wraith:   {n:'Wraith',        hp:86,  atk:76, def:58, xp:195, g:210,r:.3, sleep:.12},
  knight:   {n:'Dark Knight',   hp:106, atk:84, def:68, xp:215, g:240,r:.3},
  gargoyle: {n:'Gargoyle',      hp:96,  atk:80, def:78, xp:205, g:225,r:.4, fire:[.2,18,26,'{m} breathes hot ash!']},
  guardian: {n:'Stone Guardian',hp:62,  atk:38, def:18, xp:45,  g:150,r:.1, boss:1},
  verdrake: {n:'Verdrake',      hp:150, atk:72, def:40, xp:240, g:600,r:.4, boss:1, fire:[.35,16,25,'{m} breathes green fire!']},
  malgrath: {n:'Malgrath',      hp:200, atk:114,def:76, xp:0,   g:0,  r:.5, boss:1, fire:[.35,28,40,'{m} hurls black flame!']},
  dragon:   {n:'Shadow Dragon', hp:290, atk:132,def:84, xp:0,   g:0,  r:.6, boss:1, fire:[.4,34,48,'{m} breathes a storm of shadow!']},
};
// Which monsters live where. rate = one fight per this many steps, on average.
const ZONES = {
  A1:   {m:['puddling','puddling','batling','mushling'], rate:22, bg:'field'},
  A2:   {m:['mushling','goblin','goblin','spook'],       rate:22, bg:'field'},
  cave: {m:['spider','goblin','bones','spook'],          rate:24, bg:'cave'},
  cave2:{m:['spider','bones','bones'],                   rate:24, bg:'cave'},
  C:    {m:['wolf','crow','gobmage'],                    rate:24, bg:'field'},
  D:    {m:['wolf','ogre','lizard'],                     rate:22, bg:'field'},
  drake:{m:['ogre','lizard'],                            rate:26, bg:'fire'},
  E:    {m:['scorpion','imp'],                           rate:22, bg:'desert'},
  F:    {m:['wraith','imp','scorpion'],                  rate:20, bg:'gloom'},
  gloom:{m:['wraith','knight','gargoyle'],               rate:22, bg:'gloom'},
};
const GRACE_STEPS = 8;   // no fights for this many steps after one ends
