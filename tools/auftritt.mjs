/** Einzelne Bilder aus Intros in voller Größe, ohne einen Film aufzunehmen: node tools/auftritt.mjs <ordner> <wolf,tod,…> [sekunden,…]
 *  Die Sekunden zählen ab der letzten Einstellung (Szene mit dem Namen), negativ zeigt, was davor kommt. KURZ=1 nimmt die Kurzfassung. FPS=24 schreibt stattdessen alle Bilder von der ersten bis zur letzten genannten Sekunde. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [ordner, wer, wann = '.4,1,2'] = process.argv.slice(2), root = fileURLToPath(new URL('..', import.meta.url)), Z = wann.split(',').map(Number), fps = +(process.env.FPS ?? 0); mkdirSync(ordner, { recursive: true });
const T = fps ? Array.from({ length: Math.round((Z.at(-1) - Z[0]) * fps) }, (_, i) => Z[0] + i / fps) : Z;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); });
await p.goto('file://' + root + 'dist/index.html#alles'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 90000 });
await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); // das Menü dahinter steht still
for (const w of wer.split(',')) for (const [i, t] of T.entries()) { const u = await p.evaluate(([w, t, k]) => window.__spiel.introbild(w, t, k), [w, t, !!process.env.KURZ]); writeFileSync(`${ordner}/${w}_${String(i).padStart(3, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
