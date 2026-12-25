/** Bilder des Hauptmenüs in voller Schärfe: node tools/titel.mjs <ordner> [ruhe,blitz:1300,blitz:600,los,lang,herd,set] [auflösung]. STAND=neu|alt|lang wählt den Spielstand (erster Start, laufender Run, langer Weg). */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [ordner, was = 'ruhe', q = '1'] = process.argv.slice(2), root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(ordner, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), F = [];
p.on('pageerror', e => F.push(e.message)); p.on('console', m => { if (m.type() === 'error') F.push(m.text()); });
await p.goto('file://' + root + 'dist/index.html#alles');
await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 90000 });
if (process.env.STAND !== 'neu') await p.evaluate(a => window.__spiel.menue('herd', a, 5), { alt: 1, lang: 2 }[process.env.STAND] ?? 0); await p.waitForTimeout(1500);
await p.evaluate(() => { const t = window.__spiel.titel; t.zeichne = t.draw.bind(t); t.draw = () => {}; t.auf = -99999; });
const WO = { los: '[data-r=los]', lang: '[data-r=lang]', herd: '[data-r=herd]', set: '.punkt:last-child b' };
for (const w of was.split(',')) {
  const [n, x] = w.split(':'); await p.mouse.move(1500, 1000);
  if (WO[n]) { const r = await p.evaluate(s => { const o = document.querySelector('.herd:not(.weg) ' + s), k = o.closest('button'); k.disabled = false; const q = o.getBoundingClientRect(); return [q.left + 20, q.top + q.height / 2]; }, WO[n]); await p.mouse.move(r[0], r[1]); }
  await p.waitForTimeout(700);
  const ms = await p.evaluate(([n, x, q]) => {
    const t = window.__spiel.titel; for (let i = 0; i < 40; i++) { t.naechst = 9; t.zeichne(.05, .05); }
    if (n === 'blitz') t.leuchte(+x || 1300); const a = performance.now(); t.zeichne(.016, +q);
    const g = t.gl; g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); const e = performance.now() - a;
    return new Promise(r => requestAnimationFrame(() => r(e)));
  }, [n, x, q]);
  await p.screenshot({ path: `${ordner}/${w.replace(':', '-')}.png` }); console.log(w, Math.round(ms) + ' ms');
}
console.log(F); await b.close();
