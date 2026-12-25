/** Zeigt ein 3D-Modell eines Gefährten (modell3d.ts) in seinen Haltungen nebeneinander, ohne das Spiel:
 *  node tools/modell.mjs <bild.png> <egel|…> [stark] [Maßstab, ohne Angabe 2.2]  Oben Ruhe, Ausholen, Zuschlagen, großer Moment, unten getroffen, Ruhe mit voller Ladung, sinkt, liegt. */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const [out = 'modell.png', wer = 'egel', stark = '', S = '2.2'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const js = (await build({ stdin: { contents: `import { MODELLE } from './src/game/modelle.ts'; Object.assign(window, { MODELLE });`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { __DATEIEN__: '{}' } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1900, height: 1100 } }); p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text())); await p.setContent('<body style="margin:0;background:#6a6a70"><canvas></canvas>'); await p.addScriptTag({ content: js });
await p.evaluate(([wer, stark, S]) => {
  const c = document.querySelector('canvas'), g = c.getContext('2d'), a = { x: 130, y: 235, w: 300, h: 255 }, W = a.w * S, H = a.h * S; c.width = W * 4; c.height = H * 2; const N = { holt: 0, los: 0, au: 0, aus: 0, moment: 0, lad: .3, vx: 0, vy: 0 };
  [{}, { holt: 1 }, { los: 1 }, { moment: 1, lad: 1 }, { au: 1 }, { lad: 1 }, { aus: .5 }, { aus: 1 }].forEach((q, i) => { const M = MODELLE[wer](!!stark); let t = 3.6; for (let k = 0; k < 40; k++) M.male({ ...N, ...q, t: t += .02 }, k < 39 ? .1 : S, a, 1, (licht, l) => { if (k < 39) return; g.globalCompositeOperation = licht ? 'lighter' : 'source-over'; g.globalAlpha = licht ? .45 : 1; g.drawImage(l, i % 4 * W, (i >> 2) * H); g.globalAlpha = 1; }); });
}, [wer, stark && stark !== '-' ? 1 : 0, +S]); await (await p.$('canvas')).screenshot({ path: out }); await b.close();
