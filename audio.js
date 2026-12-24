'use strict';
// Original chiptunes, played by three simple voices: melody, bass and arpeggio.
const Sound = (() => {
  let ac, out, on = true, cur = null, timer = 0, next = 0, step = 0;
  try { on = localStorage.getItem('dawnstone.sound') !== 'off'; } catch {}
  const SEMI = {c:0, d:2, e:4, f:5, g:7, a:9, b:11};
  const freq = n => { const m = /^([a-g])(#|b)?(\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
  const CH = {C:'c e g', D:'d f# a', E:'e g# b', F:'f a c', G:'g b d', A:'a c# e', B:'b d# f#', Bb:'bb d f', Eb:'eb g bb', Ab:'ab c eb', Am:'a c e', Bm:'b d f#', Cm:'c eb g', Dm:'d f a', Em:'e g b', Fm:'f ab c', Gm:'g bb d'};
  // One bar = 8 steps. mel: note:length, "-" is a rest. One chord per bar.
  const SONGS = {
    title: {bpm:84, ch:'D A Bm G D G A A', mel:'f#4:3 a4:1 d5:4 c#5:3 b4:1 a4:4 b4:2 d5:2 f#5:3 e5:1 d5:6 -:2 f#5:3 e5:1 d5:2 a4:2 b4:2 d5:2 g5:3 f#5:1 e5:6 c#5:2 e5:4 a4:4', arp:1},
    castle:{bpm:92, ch:'G D Em Bm C G Am D', mel:'d5:2 b4:1 c5:1 d5:2 g5:2 f#5:3 e5:1 d5:4 e5:2 g5:1 f#5:1 e5:2 d5:2 d5:3 c5:1 b4:4 c5:2 e5:2 a5:2 g5:2 g5:3 f#5:1 d5:4 e5:2 c5:2 b4:2 a4:2 a4:6 -:2', arp:1},
    town:  {bpm:112, ch:'F C Dm Bb F Bb C F', mel:'a4:1 c5:1 f5:2 e5:1 f5:1 c5:2 g5:2 e5:1 d5:1 c5:4 d5:1 f5:1 a5:2 g5:1 f5:1 d5:2 f5:2 d5:1 c5:1 bb4:4 a4:1 c5:1 f5:2 g5:1 a5:1 f5:2 bb5:2 a5:1 g5:1 f5:2 d5:2 e5:1 f5:1 g5:2 bb4:1 g4:1 e5:2 f5:4 -:4'},
    world: {bpm:120, ch:'Am F G Em Am F G A', mel:'a4:3 e5:1 d5:1 c5:1 b4:1 c5:1 a5:4 g5:2 f5:2 d5:3 g5:1 f5:1 d5:1 b4:2 e5:6 -:2 a4:3 e5:1 g5:2 e5:2 f5:3 e5:1 c5:2 a4:2 b4:2 d5:2 g5:3 b4:1 c#5:4 e5:4', arp:1},
    cave:  {bpm:72, ch:'Cm Ab Fm G Cm Eb Ab G', mel:'c4:3 -:1 eb4:2 g4:2 ab4:5 -:3 f4:3 -:1 ab4:2 c5:2 b4:5 -:3 c5:3 -:1 g4:2 eb4:2 bb4:5 -:3 ab4:2 g4:2 f4:2 eb4:2 d4:6 -:2'},
    gloom: {bpm:84, ch:'Cm Bb Ab G Fm Cm Ab G', mel:'c5:2 g4:2 c5:1 d5:1 eb5:2 d5:3 bb4:1 f4:4 eb5:2 c5:2 ab4:1 bb4:1 c5:2 b4:6 -:2 f5:2 c5:2 ab4:1 c5:1 f5:2 eb5:3 d5:1 c5:4 c5:2 ab4:2 eb4:2 ab4:2 g4:3 ab4:1 b4:4', arp:1},
    battle:{bpm:152, ch:'Em Em C D Em G Am B', mel:'e5:1 e5:1 -:1 g5:1 f#5:1 e5:1 d5:1 e5:1 b4:3 d5:1 e5:4 g5:1 g5:1 -:1 c5:1 e5:1 g5:1 a5:1 g5:1 f#5:3 e5:1 d5:4 e5:1 e5:1 -:1 g5:1 b5:1 a5:1 g5:1 e5:1 d5:3 b4:1 g4:4 a4:1 c5:1 e5:1 a5:1 g5:1 e5:1 c5:1 a4:1 b4:2 d#5:2 f#5:2 b5:2', arp:1},
    boss:  {bpm:160, ch:'Dm Dm Bb A Dm Gm Bb A', mel:'d5:1 a4:1 d5:1 f5:1 e5:1 d5:1 c#5:1 d5:1 a5:3 g5:1 f5:2 e5:2 d5:1 f5:1 bb5:2 a5:1 g5:1 f5:1 d5:1 e5:3 c#5:1 a4:4 d5:1 d5:1 f5:1 a5:1 d5:1 d5:1 f5:1 a5:1 bb5:2 a5:1 g5:1 d5:4 f5:1 e5:1 d5:1 f5:1 bb5:2 g5:2 a5:2 e5:2 c#5:2 a4:2', arp:1},
    end:   {bpm:96, ch:'C G Am F C F G C', mel:'e5:2 g5:2 c6:3 b5:1 b5:2 a5:1 g5:1 d5:4 c5:2 e5:2 a5:3 g5:1 a5:2 g5:1 f5:1 c5:4 e5:2 g5:2 c6:2 e6:2 d6:2 c6:2 a5:4 g5:2 b5:2 d6:2 b5:2 c6:6 -:2', arp:1},
  };
  const parse = s => { const o = []; for (const t of s.split(' ')) { const [n, l] = t.split(':'); o.push([n, +l]); for (let i = 1; i < l; i++) o.push(null); } return o; };
  for (const s of Object.values(SONGS)) { s.m = parse(s.mel); s.c = s.ch.split(' ').map(c => CH[c].split(' ')); }
  function note(f, t, d, type, v, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v * .8, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
  }
  function hiss(t, d, v) { const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { if (i % 6 === 0) l = Math.random() * 2 - 1; a[i] = l * (1 - i / n); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(out); s.start(t); }
  function tick() {
    if (!ac || !on || !cur || ac.state !== 'running') return;
    const s = SONGS[cur], q = 60 / s.bpm / 2; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .3) {
      const i = step % s.m.length, bar = s.c[Math.floor(i / 8) % s.c.length], k = i % 8, e = s.m[i];
      if (e && e[0] !== '-') note(freq(e[0]), next, q * e[1] * .92, 'square', .05);
      if (k % 2 === 0) note(freq(bar[k === 6 ? 2 : 0] + (k === 4 ? '3' : '2')), next, q * 1.6, 'triangle', .13);
      if (s.arp) note(freq(bar[k % 3] + '4'), next, q * .5, 'square', .013);
      next += q; step++;
    }
  }
  const seq = (ns, q, type = 'square', v = .07) => ns.split(' ').forEach((n, i) => { if (n !== '-') note(freq(n), ac.currentTime + i * q, q * 1.3, type, v); });
  const FX = {
    move: () => note(660, ac.currentTime, .04, 'square', .03), ok: () => seq('e5 b5', .05, 'square', .04), no: () => note(150, ac.currentTime, .12, 'square', .05, 100),
    hit: () => { hiss(ac.currentTime, .12, .16); note(300, ac.currentTime, .1, 'square', .07, 90); }, crit: () => { hiss(ac.currentTime, .25, .22); note(700, ac.currentTime, .25, 'sawtooth', .08, 80); },
    hurt: () => { hiss(ac.currentTime, .18, .16); note(160, ac.currentTime, .18, 'square', .09, 60); }, miss: () => note(900, ac.currentTime, .12, 'triangle', .06, 400),
    fire: () => { hiss(ac.currentTime, .4, .18); note(200, ac.currentTime, .4, 'sawtooth', .04, 700); }, heal: () => seq('c5 e5 g5 c6', .06, 'triangle', .12), magic: () => seq('e5 g#5 b5 e6 b5 e6', .05, 'triangle', .1),
    chest: () => seq('g4 c5 e5 g5', .08), door: () => { hiss(ac.currentTime, .15, .1); seq('c4 g3', .1); }, stairs: () => seq('g4 e4 c4 a3', .07, 'square', .05), start: () => { hiss(ac.currentTime, .3, .1); seq('e4 e5 e4 e5 g5 b5', .06); },
    win: () => seq('g4 c5 e5 g5 - e5 g5 c6', .09), level: () => seq('c5 e5 g5 c6 - g5 c6 e6 g6 - g6', .1), relic: () => seq('d5 f#5 a5 d6 - c6 d6 e6 f#6 - a6 - a6', .12), lose: () => seq('e4 d4 c4 b3 - a3', .2, 'triangle', .14), inn: () => seq('c5 g4 e5 c5 g5 - c6', .16, 'triangle', .14), run: () => seq('g5 e5 c5 g4', .05),
  };
  return {
    get on() { return on; },
    unlock() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); timer = setInterval(tick, 80); } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch {} },
    song(n) { if (cur !== n) { cur = n; step = 0; next = 0; } },
    fx(n) { if (ac && on && ac.state === 'running') try { FX[n](); } catch {} },
    toggle() { on = !on; try { localStorage.setItem('dawnstone.sound', on ? 'on' : 'off'); } catch {} return on; },
    pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); },
  };
})();
