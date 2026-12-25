/** Zeichnet Haltungen der Puppen (Glöckner, Spiegelkönigin) ohne Spiel: node tools/puppe.mjs <bild.png> gloeckner|koenigin [haltung,…]
 *  Mit FREI=1 kommt eine Haltung allein und ohne Grund. Ohne Namen kommen alle Blätter aus `BLAETTER` (puppenspiel.ts), jedes mit seinem Namen darunter. */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, [out = 'puppe.png', wer = 'gloeckner', nur = ''] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import * as P from './src/game/puppenspiel.ts'; import { BILD } from './src/game/assets.ts'; window.A = { ...P, BILD };`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { __DATEIEN__: '{}' } });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2000, height: 1600 } }); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<body style="margin:0;background:' + (process.env.FREI ? 'transparent' : '#15131c') + '"><canvas></canvas>'); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(async ([wer, nur, url, frei]) => {
  const A = window.A, F = A.FIGUR[wer]; await F.p.lade(url); if (frei) { const c = document.querySelector('canvas'); c.width = c.height = 1200; c.getContext('2d').drawImage(F.p.male(...A.blattBild(wer, nur, 2)), -40, 0); return; } const N = nur ? nur.split(',') : Object.keys(A.BLAETTER[wer]), c = document.querySelector('canvas'), g = c.getContext('2d'), S = 5, w = 400, h = 390; c.width = S * w; c.height = Math.ceil(N.length / S) * h; g.fillStyle = '#2a2733'; g.fillRect(0, 0, c.width, c.height); g.font = '18px sans-serif';
  N.forEach((n, i) => { const x = i % S * w, y = Math.floor(i / S) * h, d = F.p.male(...A.blattBild(wer, n, .8)); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = '#555'; g.beginPath(); g.moveTo(x, y + 330); g.lineTo(x + w, y + 330); g.stroke(); g.drawImage(d, x + 200 - 320 * .8, y + 330 - 460 * .8); g.restore(); g.fillStyle = '#fff'; g.fillText(n, x + 8, y + 20); });
}, [wer, nur, 'data:image/webp;base64,' + readFileSync(`${root}assets/p_puppe_${wer}.webp`).toString('base64'), !!process.env.FREI]);
await (await p.$('canvas')).screenshot({ path: out, omitBackground: true }); await b.close();
