/** Bilder der Ereignisse: node tools/szenen.mjs <ordner> <ereignis[:maus|:wahl!][:sekunden]> …  ohne Zusatz die Auswahl, `:1` mit der Maus auf Antwort 1, `:1!` das Ergebnis danach, `::bild` nur die Szene ohne Schrift. `alle` für alle 21 und den Hinterhalt.
 *  GROSS=.5 kleiner und schneller. Braucht ein gebautes Spiel (npm run build). */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [ordner, ...was] = process.argv.slice(2), k = +(process.env.GROSS ?? 1); mkdirSync(ordner, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920 * k, height: 1080 * k } });
p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); });
await p.goto('file://' + fileURLToPath(new URL('../dist/index.html', import.meta.url))); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 60000 });
await p.evaluate(q => { const s = window.__spiel; s.stage.r.quality = q; s.stage.r.resize(); }, k * .6);
const ALLE = 'grab beichte uhrmacher hochzeit brunnen riesenkind suppe fuchs galgen schuster wiege ritter markt karren kerze esel holle baer spinnerinnen kegel sarg hinterhalt'.split(' ');
for (const w of was[0] === 'alle' ? ALLE : was) {
  const [id, maus, s] = w.split(':'); await p.mouse.move(960 * k, 400 * k);
  await p.evaluate(id => { document.querySelector('#screens').replaceChildren(); const s = window.__spiel; void (id === 'hinterhalt' ? s.hinterhalt() : s.event(id)); }, id); await p.waitForSelector(`.szene.s-${id} .opt`, { timeout: 20000 }); await p.waitForTimeout(1400);
  if (maus) { const o = p.locator(`.szene.s-${id} .opt`).nth(parseInt(maus)); if (maus.endsWith('!')) { await o.click({ force: true }); await p.waitForSelector('.szene.danach, .szene.runde', { timeout: 9000 }); } else await o.hover({ force: true }); await p.waitForTimeout(1300); }
  await p.evaluate(aus => { document.querySelector('#screens').style.opacity = aus ? 0 : 1; }, s === 'bild'); if (+s) await p.waitForTimeout(s * 1000); await p.screenshot({ path: `${ordner}/${w.replaceAll(':', '_').replace('!', 'e')}.png` });
}
console.log(await p.evaluate(() => JSON.stringify(window.__spiel.dbg.errors))); await b.close();
