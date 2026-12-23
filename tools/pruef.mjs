/** Bilder an festen Spielzeiten, unabhängig vom Tempo des Rechners: node tools/pruef.mjs <ordner> <auflösung> <von> <bis> <schritt> <gegner,…> <truppen,…> <karten,…> [etappe] [seite]
 *  SCHWACH=gegner|truppen|alle: diese Figuren sterben am ersten Treffer. */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out, q, from, to, step, en, tr, ca, tier = '2', page = 'dist/index.html'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); }); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.addInitScript(() => { window.__raf = null; window.requestAnimationFrame = f => { window.__raf = f; return 1; }; let n = 0; performance.now = () => n; window.__vor = ms => { n += ms; const f = window.__raf; window.__raf = null; f?.(n); }; });
await p.goto(page.startsWith('/') ? 'file://' + page + '#alles' : 'file://' + root + page + '#alles');
for (let i = 0; i < 200; i++) { await p.evaluate(() => window.__vor(16)); if (await p.evaluate(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length)) break; await p.waitForTimeout(100); }
const l = s => s ? s.split(',').filter(Boolean) : [];
await p.evaluate(([q, f, w]) => { const s = window.__spiel; s.save.set.quality = 'hoch'; s.stage.r.quality = .1; s.stage.r.resize(); s.startFight(f); window.__q = q; if (w) { const c = s.fight.c; if (w !== 'truppen') for (const e of c.enemies) e.hp = 1; if (w !== 'gegner') for (const t of c.troops) t.hp = 1; } }, [+q, { cards: l(ca), troops: l(tr), enemies: l(en), tier: +tier }, process.env.SCHWACH]);
let t = 0; const adv = async T => { while (t < T - 1e-6) { await p.evaluate(() => window.__vor(1000 / 60)); t += 1 / 60; await p.waitForTimeout(0); } };
for (let T = +from, i = 0; T <= +to + 1e-6; T += +step, i++) { await adv(T); await p.evaluate(() => { const r = window.__spiel.stage.r; r.quality = window.__q; r.resize(); window.__vor(1); }); await p.screenshot({ path: `${out}/${String(i).padStart(3, '0')}.png` }); await p.evaluate(() => { const r = window.__spiel.stage.r; r.quality = .1; r.resize(); }); }
console.log(JSON.stringify(await p.evaluate(() => window.__spiel.dbg.errors))); await b.close();
