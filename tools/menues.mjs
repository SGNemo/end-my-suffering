/** Bilder aller Menüs: node tools/menues.mjs <ordner> [alle|herd,anfang,helden,start,gefaehrte,karte,weg,wahl,wahl5,shop,shopvoll,feuer,deck,besser,ausbau,optionen,ende,sieg,zwischen,erwachen] [auflösung]
 *  `name:3` zeigt mit der Maus auf Auswahl 3. HELD=grab|russ, AKT=0..3 für Karte, SAAT=<zahl>. */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out = 'menues', was = 'alle', q = '.6'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, env = process.env; mkdirSync(out, { recursive: true });
const ALLE = 'herd,helden,start,gefaehrte,karte,weg,wahl,wahl5,shop,shopvoll,feuer,deck,besser,ausbau,optionen,ende,sieg';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); }); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.goto('file://' + root + 'dist/index.html#alles'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 90000 });
await p.evaluate(v => { const s = window.__spiel; s.save.set.quality = 'hoch'; s.stage.r.quality = v; s.stage.r.resize(); }, +q);
if (env.HELD) await p.evaluate(h => window.__spiel.held(h), env.HELD);
for (const x of (was === 'alle' ? ALLE : was).split(',')) {
  const [n, maus] = x.split(':'); await p.mouse.move(5, 5);
  await p.evaluate(([n, akt, saat]) => window.__spiel.menue(n, akt, saat), [n, +(env.AKT ?? 0), +(env.SAAT ?? 5)]); await p.waitForTimeout(+(env.WARTE ?? 1800));
  if (maus) { await p.locator(n === 'karte' || n === 'weg' ? '.screen:last-child .feld' : n === 'builds' ? '.build' : n === 'helden' ? '.screen:last-child .held' : '.screen:last-child .opt').nth(+maus - 1).hover({ force: true }); await p.waitForTimeout(n === 'builds' ? 2200 : 700); }
  await p.screenshot({ path: `${out}/${x.replace(':', '-')}.png` }); console.log(x);
}
console.log(JSON.stringify(await p.evaluate(() => window.__spiel.dbg.errors))); await b.close();
