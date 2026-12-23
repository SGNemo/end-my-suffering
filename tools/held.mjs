/** Zeichnet den Helden ohne Spiel als Bildbogen: node tools/held.mjs <ausgabe.png> bogen|kopf|gross|portrait */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, [out = 'held.png', art = 'bogen'] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import * as A from './src/game/anime.ts'; window.A=A;`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife' });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1800, height: 1000 } }); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<body style="margin:0;background:#0b0b12"><canvas></canvas>'); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(art => {
  const A = window.A, c = document.querySelector('canvas'), g = c.getContext('2d'); let S = 1; const size = (w, h) => { c.width = w; c.height = h; };
  const W = A.WAFFEN.axt, Z = (h, t) => h === 'ruhe' ? A.ruhe(W, 1, t || -1) : A.haltung(W, h, t);
  const fig = (x, y, k, hieb, t, rand = true) => { const z = Z(hieb, t), s = new A.Schwung(); for (let i = 60; i >= 0; i--) { const q = hieb === 'ruhe' ? 0 : Math.max(0, 1 - i * .016 / .3); s.step(Z(hieb, Math.max(0, t - i * .009)), -300 + 300 * q, 0, .016); }
    const o = document.createElement('canvas'); o.width = 620 * k; o.height = 460 * k; const u = o.getContext('2d'); u.scale(k, k); u.translate(300, 340); const l = s.last; A.zeichne(u, W, z, s, l[0], l[1], { blink: 0, glut: 0 });
    if (rand) { g.save(); g.filter = 'brightness(0) invert(1)'; for (let a = 0; a < 6.28; a += .52) g.drawImage(o, x - 300 * k + 2.6 * k * Math.cos(a), y - 340 * k + 2.6 * k * Math.sin(a)); g.restore(); } g.drawImage(o, x - 300 * k, y - 340 * k); };
  if (art === 'kopf') { size(1200, 700); g.translate(330, 560); g.scale(3.3, 3.3); A.kopf(g, [0, 0], 0, 0); g.translate(175, 0); A.kopf(g, [-4, 2], 1, 0); }
  if (art === 'gross') { size(1500, 1000); fig(760, 900, 3, 'ruhe', 0); }
  if (art === 'portrait') { document.body.style.background = 'transparent'; size(1500, 1000); fig(760, 900, 2, 'ruhe', 0); }
  if (art === 'ruhe') { size(1800, 800); [0, .22, .4, .5, .62, .74, .86, .98, 1.14, 1.3, 1.42, 1.7].forEach((t, i) => fig(170 + i % 6 * 300, 350 + (i > 5 ? 400 : 0), 1.1, 'ruhe', t)); }
  if (art === 'bogen') { size(1800, 1140); [1.13, 1.29, 1.45, 1.6, 1.7, 1.78].forEach((t, i) => [0, 1, 2].forEach(h => fig(190 + i * 290, 330 + h * 370, 1.1, h, t))); }
}, art);
await p.locator('canvas').screenshot({ path: out, omitBackground: true }); await b.close();
