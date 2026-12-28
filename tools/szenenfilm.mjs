/** Filmt Ereignisse Bild für Bild, unabhängig von der Rechnerleistung: node tools/szenenfilm.mjs <ordner> <ereignis> … schreibt <ordner>/<ereignis>_000.jpg …
 *  BILDER=36 je Ereignis, FPS=15, GROSS=.5. Nach einem Drittel geht die Maus auf eine Antwort, mit `<ereignis>:<nummer>` auf diese, und nach gut der Hälfte wird sie gewählt. Braucht ein gebautes Spiel (npm run build). */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [ordner, ...was] = process.argv.slice(2), k = +(process.env.GROSS ?? .5), n = +(process.env.BILDER ?? 36), fps = +(process.env.FPS ?? 15); mkdirSync(ordner, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920 * k, height: 1080 * k } });
p.on('pageerror', e => console.log('FEHLER', e.message)); await p.goto('file://' + fileURLToPath(new URL('../dist/index.html', import.meta.url))); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd', null, { timeout: 60000 });
await p.evaluate(q => { const s = window.__spiel; s.stage.r.quality = q; s.stage.r.resize(); s.dbg.takt = s.szenen.takt.bind(s.szenen); s.szenen.takt = () => {}; }, k);
for (const x of was) {
  const [id, wahl] = x.split(':');
  await p.mouse.move(960 * k, 300 * k); await p.evaluate(id => { document.querySelector('#screens').replaceChildren(); const s = window.__spiel; void (id === 'hinterhalt' ? s.hinterhalt() : s.event(id)); }, id); await p.waitForSelector(`.szene.s-${id} .opt`, { timeout: 40000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { for (let i = 0; i < 30; i++) window.__spiel.dbg.takt(.05); document.getAnimations().forEach(a => a.pause()); });
  const o = p.locator(`.szene.s-${id} .opt:not(:disabled)`);
  for (let i = 0; i < n; i++) {
    if (i === Math.round(n / 3)) await (wahl ? p.locator(`.szene.s-${id} .opt`).nth(+wahl) : o.nth(Math.min(1, await o.count() - 1))).hover({ force: true, noWaitAfter: true });
    if (wahl && i === Math.round(n * .55)) { await p.evaluate(([id, w]) => { document.getAnimations().forEach(a => a.play()); document.querySelectorAll(`.szene.s-${id} .opt`)[w].click(); }, [id, +wahl]); await p.waitForSelector('.szene.danach, .szene.runde', { timeout: 9000 }); await p.evaluate(() => { window.__spiel.szenen.l.seit = .001; }); }
    await p.evaluate(d => { document.getAnimations().forEach(a => { a.pause(); a.currentTime = +(a.currentTime ?? 0) + d * 1000; }); window.__spiel.dbg.takt(d); }, 1 / fps);
    await p.screenshot({ path: `${ordner}/${id}_${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 93 });
  }
}
await b.close();
