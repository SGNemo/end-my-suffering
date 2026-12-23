/** Bild für die Heldenauswahl: schneidet eine Einstellung aus dem Intro eines Helden aus und legt sie als assets/p_wahl_<id>.webp ab.
 *  node tools/wahlbild.mjs <id> <Intro-Datei ohne .ts> <Name des Intros> <Sekunde> <x> <y> <Breite im Bild 1920×1080> */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [id, datei, intro, t, x, y, w] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const js = (await build({ stdin: { contents: `import { ${intro} as I } from './src/game/${datei}.ts'; import { zeichne } from './src/game/intro.ts'; Object.assign(window, { I, zeichne });`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { __DATEIEN__: 'globalThis.__D' } })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<canvas width=1920 height=1080></canvas>');
await p.evaluate(D => { globalThis.__D = D; }, Object.fromEntries(readdirSync(root + 'assets').filter(f => f.startsWith('p_intro_')).map(f => [f, readFileSync(root + 'assets/' + f).toString('base64')]))); await p.addScriptTag({ content: js });
const s = await p.evaluate(async ([t, x, y, w]) => { const E = await I.lade(), k = document.querySelector('canvas'), z = document.createElement('canvas'); zeichne(k.getContext('2d'), E, t, false); z.width = 630; z.height = 705; const g = z.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(k, x, y, w, w * 705 / 630, 0, 0, 630, 705); return z.toDataURL('image/webp', .86); }, [+t, +x, +y, +w]);
writeFileSync(`${root}assets/p_wahl_${id}.webp`, Buffer.from(s.split(',')[1], 'base64')); await b.close();
