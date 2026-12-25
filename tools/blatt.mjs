/** Zeigt alle Haltungen eines Bosses aus gezeichneten Posen ohne Spiel, jede mit ihrem Namen: node tools/blatt.mjs <bild.png> gloeckner|koenigin|altwolf|tod|hexe|zahnfee [haltung,…] */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, [out = 'blatt.png', wer = 'gloeckner', nur = ''] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import { Blattfigur } from './src/game/bossblatt.ts'; import * as P from './src/game/bossposen.ts'; import { BILD } from './src/game/assets.ts'; window.A = { Blattfigur, BILD, P: { gloeckner: P.GLOECKNER_P, koenigin: P.KOENIGIN_P, altwolf: P.WOLF_P, tod: P.TOD_P, hexe: P.HEXE_P, zahnfee: P.FEE_P } };`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { __DATEIEN__: '{}' } });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2000, height: 1600 } }), url = n => 'data:image/webp;base64,' + readFileSync(`${root}assets/${n}.webp`).toString('base64'); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<body style="margin:0"><canvas></canvas>'); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(async ([wer, nur, c1, c2]) => {
  const A = window.A; A.BILD[`p_blatt_${wer}`] = c1; A.BILD[`p_blatt_${wer}_f`] = c2; const F = await new A.Blattfigur(wer).lade(), N = nur ? nur.split(',') : Object.keys(A.P[wer]), c = document.querySelector('canvas'), g = c.getContext('2d'), S = 6, w = 330, h = 360; c.width = S * w; c.height = Math.ceil(N.length / S) * h; g.fillStyle = '#2a2733'; g.fillRect(0, 0, c.width, c.height); g.font = '18px sans-serif';
  N.forEach((n, i) => { const x = i % S * w, y = Math.floor(i / S) * h, d = F.male(A.P[wer][n], 0, 0, 1, 1, .72, { x: 320, y: 460, w: 640, h: 580 }); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = '#555'; g.beginPath(); g.moveTo(x, y + 325); g.lineTo(x + w, y + 325); g.stroke(); g.drawImage(d, x + w / 2 - 320 * .72, y + 325 - 460 * .72); g.restore(); g.fillStyle = '#fff'; g.fillText(n, x + 8, y + 20); });
}, [wer, nur, url(`p_blatt_${wer}`), url(`p_blatt_${wer}_f`)]);
await (await p.$('canvas')).screenshot({ path: out }); await b.close();
