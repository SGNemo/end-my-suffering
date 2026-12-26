/** Startet das Spiel ohne Fenster und macht Bilder: node tools/shots.mjs [kampf|run] [ausgabeordner] [quality] */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [mode = 'kampf', out = 'shots', q = '1'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); }); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.goto('file://' + root + 'dist/index.html#alles'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 60000 });
await p.evaluate(v => { const s = window.__spiel; if (v !== 1) { s.save.set.quality = 'hoch'; s.stage.r.quality = v; s.stage.r.resize(); } s.save.set.quality = 'hoch'; }, +q);
const shot = n => p.screenshot({ path: `${out}/${n}.png` });
const FIGHTS = {
  panzer: { cards: ['haut', 'funkenpanzer', 'schwer', 'scherben', 'vergeltung', 'durst', 'klinge'], troops: ['kroete', 'knecht', 'irrlicht'], enemies: ['riese', 'ratte'], tier: 3, hp: 150 },
  boss: { cards: ['klinge', 'adern', 'henker', 'ansteckung', 'rausch', 'himmel'], troops: ['irrlicht', 'knecht', 'priesterin'], enemies: ['ratte', 'scheuche', 'ratte', 'ratte', 'gloeckner'], tier: 6, boss: true, hp: 230 },
};
if (FIGHTS[mode]) { await p.evaluate(f => { const s = window.__spiel; s.dbg.auto = true; s.dbg.fast = 2; s.startFight(f); }, FIGHTS[mode]); for (let i = 1; i <= +(process.argv[5] ?? 30); i++) { await p.waitForTimeout(500); await shot(String(i).padStart(2, '0')); } }
if (mode === 'kampf') {
  await p.waitForTimeout(1500); await shot('00-herd');
  await p.evaluate(() => { window.__spiel.startFight({ cards: ['klinge', 'himmel', 'wunde', 'haut', 'groll', 'funke'], troops: ['priesterin', 'wolf', 'egel'], enemies: ['ratte', 'scheuche', 'ratte', 'ratte', 'moorkroete'], tier: 2 }); });
  const t0 = Date.now(); for (let i = 1; i <= 36; i++) { await p.waitForTimeout(700); await shot(String(i).padStart(2, '0')); } console.log('Bilder in', Date.now() - t0, 'ms');
}
if (mode === 'run') {
  // Klickt sich wie ein Mensch durch ganze Runs und hebt jeden Auswahlbildschirm auf.
  const n = +(process.argv[5] ?? 45), seen = {}; await p.evaluate(m => { const s = window.__spiel; s.dbg.fast = 20; s.dbg.auto = false; if (m) { Object.assign(s.save.meta, { stufen: { leben: 8, hieb: 6 }, builds: ['klingen', 'brand'] }); } }, process.argv[6]); const end = Date.now() + n * 1000; let last = '', lt = Date.now();
  const cheat = process.argv[6];
  while (Date.now() < end) {
    if (cheat === 'sieg' || cheat === 'tod') await p.evaluate(k => { const f = window.__spiel.fight; if (f) { if (k === 'tod') f.c.hp = 1; else for (const e of f.c.enemies) e.hp = Math.min(e.hp, 1); } }, cheat);
    const s = await p.evaluate(() => { const e = document.querySelector('.screen:not(.weg)'); return e ? e.className + '|' + e.querySelector('h2').textContent : window.__spiel.fight ? 'kampf|' + window.__spiel.run.stage : ''; });
    if (s !== last) { last = s; lt = Date.now(); } if (Date.now() - lt > 40000) { console.log('HAENGT', s); await shot('haengt'); break; }
    if (!s || s.startsWith('kampf')) { if (s) { await p.mouse.click(900, 500); if (!seen[s]) { seen[s] = 1; await p.waitForTimeout(500); await shot(s.replace(/\W+/g, '_')); } } await p.waitForTimeout(100); continue; }
    await p.waitForTimeout(450); const k = s.split('|')[1].slice(0, 22); if (!seen[k]) { seen[k] = 1; await shot(String(Object.keys(seen).length).padStart(2, '0') + '_' + k.replace(/[^\wäöüß]+/gi, '_')); console.log(s); }
    const o = await p.$$('.screen:not(.weg) .opt:not(:disabled)'), herd = s.includes('herd'); const pick = herd ? 0 : Math.floor(Math.random() * o.length); await o[pick]?.click({ force: true }).catch(() => {}); await p.waitForTimeout(300);
  }
  console.log(JSON.stringify(await p.evaluate(() => window.__spiel.save.meta)));
}
console.log(JSON.stringify(await p.evaluate(() => ({ t: window.__spiel.stage.t, e: window.__spiel.dbg })))); await b.close();
