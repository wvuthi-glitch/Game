// node test-play.js <runs>: several full playthroughs in parallel
const {chromium} = require('playwright'), path = require('path'); const N = +process.argv[2] || 3;
(async () => { const b = await chromium.launch(); let bad = 0;
  await Promise.all(Array.from({length: N}, async (_, i) => { const c = await b.newContext({viewport: i % 2 ? {width: 360, height: 640} : {width: 390, height: 844}}), p = await c.newPage(), errs = [];
    let lastMark = ''; p.on('console', m => { if (m.text().startsWith('MARK')) lastMark = m.text(); }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/net::|Failed to load/.test(m.text()) && errs.push(m.text())); 
    await p.addInitScript(() => { const c = new MessageChannel(); let q = [], t = 0; c.port1.onmessage = () => { const a = q; q = []; t += 16; a.forEach(f => f(t)); }; let n = 0; window.requestAnimationFrame = f => { q.push(f); if (++n % 40) c.port2.postMessage(0); else setTimeout(() => c.port2.postMessage(0), 0); return 1; }; });
    await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(200); await p.evaluate(() => document.fonts.load('20px VT323'));
    await p.keyboard.press('z'); await p.waitForTimeout(150); await p.click('button[type=submit]'); await p.addScriptTag({path: path.join(__dirname, 'test-bot.js')}); await p.evaluate(() => { drawField = drawFight = () => {}; }).catch(() => {});
    const t0 = Date.now(), r = await Promise.race([p.evaluate(o => runBot(o), {lose: i === 0}).catch(e => ({fail: e.message.split('\n')[0]})), new Promise(r => setTimeout(() => r({fail: 'timed out'}), +process.argv[3] || 50000))]);
    if (r.fail) r.where = await Promise.race([p.evaluate(() => `${S.map} ${S.x},${S.y} lv ${S.lv} hp ${S.hp} busy ${busy} mode ${mode} text "${$('text').textContent}" steps ${ST.steps}\n` + ST.log.join('\n')), new Promise(q => setTimeout(() => q('?'), 2000))]);
    const real = r.fail ? null : await p.evaluate(() => S.fights); if (r.fail || errs.length) bad++;
    console.log(`\n== run ${i + 1} (${((Date.now() - t0) / 1000).toFixed(0)}s) ${r.fail ? 'FAILED: ' + r.fail + ' @ ' + r.where + ' | ' + lastMark : 'finished'} ${errs.length ? 'ERRORS ' + errs.slice(0, 3) : 'no page errors'}`); if (!r.fail) { if (i < 2) console.log(r.log.join('\n')); console.log({defeat: r.defeat, losses: r.losses, fights: real, steps: r.steps, pages: r.pages, choices: r.choices, ...r.final}); }
  })); await b.close(); process.exitCode = bad ? 1 : 0; })();
