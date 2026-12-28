/** Klickt jedes Ereignis wie ein Mensch durch, mit echter Maus: node tools/klickprobe.mjs [ereignis …]. Meldet jede Antwort und jedes „Weiter“, das man nicht treffen kann. Braucht ein gebautes Spiel (npm run build). */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const ids = process.argv.length > 2 ? process.argv.slice(2) : 'grab beichte uhrmacher hochzeit brunnen riesenkind suppe fuchs galgen schuster wiege ritter markt karren kerze esel holle baer spinnerinnen kegel sarg'.split(' ');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); let schlecht = 0;
p.on('pageerror', e => { schlecht++; console.log('FEHLER', e.message); });
await p.goto('file://' + fileURLToPath(new URL('../dist/index.html', import.meta.url))); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd', null, { timeout: 60000 });
await p.evaluate(() => { const s = window.__spiel; s.stage.r.quality = .15; s.stage.r.resize(); });
/** Mitte jeder Antwort, und ob die Maus dort wirklich sie trifft. */
const lage = () => p.evaluate(() => [...document.querySelectorAll('.szene:not(.weg) .opt')].map(o => { const r = o.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, e = document.elementFromPoint(x, y); return { x, y, aus: o.disabled, frei: !!e && o.contains(e) }; }));
for (const id of ids) {
  await p.mouse.move(480, 4); await p.evaluate(id => { const s = window.__spiel; document.querySelector('#screens').replaceChildren(); s.szenen.weg(); void s.event(id); }, id); await p.waitForSelector(`.szene.s-${id}:not(.danach) .opt`, { timeout: 20000 }); await p.waitForTimeout(1300);
  const o = await lage(), zu = o.flatMap((q, i) => q.aus || q.frei ? [] : [i]), w = o.find(q => !q.aus && q.frei); let weiter = false;
  if (w) { await p.mouse.click(w.x, w.y); await p.waitForSelector('.szene.danach .opt, .szene.runde .opt', { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(1300);
    for (let n = 0; n < 3 && await p.evaluate(() => !document.querySelector('.szene.danach')); n++) { const r = await lage(), v = r.find(q => !q.aus && q.frei); if (!v || r.some(q => !q.aus && !q.frei)) break; await p.mouse.click(v.x, v.y); await p.waitForTimeout(3500); } // Runden
    const [q] = await lage(); if (q?.frei) { await p.mouse.click(q.x, q.y); await p.waitForTimeout(500); weiter = await p.evaluate(() => !document.querySelector('.szene.danach')); } }
  if (zu.length || !weiter) schlecht++; console.log(id, zu.length ? `Antwort ${zu.join(', ')} verdeckt` : `${o.length} Antworten gut`, weiter ? 'Weiter gut' : 'WEITER GEHT NICHT');
}
await b.close(); process.exitCode = schlecht ? 1 : 0;
