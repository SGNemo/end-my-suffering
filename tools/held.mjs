/** Zeichnet den Helden ohne Spiel: node tools/held.mjs <ausgabe.png> bogen|ruhe|gross|kopf|portrait
 *  faenger:<haltung>:<maßstab>:<x>:<y>:<breite>:<höhe> zeichnet den Rattenfänger (faenger3d.ts), z. B. faenger:ruhe oder faenger:ruhe:16:32:222:1400:1200.
 *  bogen: alle Hiebe (Zeilen) zu festen Zeiten, ruhe: das Kunststück mit der Axt, portrait: Bild für die Karte (danach als assets/p_held.webp sichern). */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, [out = 'held.png', art = 'bogen'] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import * as A from './src/game/haltung.ts'; import { Held3D } from './src/game/held3d.ts'; import { Augenfilm } from './src/game/augenfilm.ts'; import { Faenger3D, F_POSEN, F_AUGEN } from './src/game/faenger3d.ts'; window.A={...A,Held3D,Augenfilm,Faenger3D,F_POSEN,F_AUGEN};`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife' });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1800, height: 1500 } }); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<body style="margin:0;background:transparent"><canvas></canvas>'); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(async ([art, daten, wf]) => {
  const A = window.A, F = art.startsWith('faenger'), H = F ? new A.Faenger3D() : new A.Held3D(), c = document.querySelector('canvas'), g = c.getContext('2d'), w = wf, W = A.WAFFEN[w]; H.waffe = w; await H.lade(Uint8Array.from(atob(daten), x => x.charCodeAt(0)).buffer);
  const size = (w, h, grund = true) => { c.width = w; c.height = h; if (grund) { g.fillStyle = '#0b0a12'; g.fillRect(0, 0, w, h); } }, box = { x: 230, y: 330, w: 460, h: 400 };
  /** Bilder zu den Zeiten T, dazwischen läuft der Stoff weiter. */
  const lauf = (z, T, setz) => { H.mantel.init = false; let t = T[0] - .5, i = 0; while (i < T.length) { t += 1 / 90; const bild = H.male(z(t), 0, 0, 1 / 90, t, 1, box, 0); if (t >= T[i]) setz(bild, i++); } };
  if (art === 'bogen') { size(1800, 1500); for (let h = 0; h < W.hiebe.length; h++) lauf(t => A.haltung(W, h, t), [1.15, 1.35, 1.5, 1.62, 1.74, 1.95], (b, i) => g.drawImage(b, i * 300 - 60, h * 300 - 40)); }
  if (art === 'zurueck') { size(1800, 300); lauf(t => W.zurueck[Math.min(5, Math.max(0, Math.floor(t * 2)))], [.4, .9, 1.4, 1.9, 2.4, 2.9], (b, i) => g.drawImage(b, i * 300 - 60, -40)); }
  if (art === 'krit') { size(1800, 600); lauf(t => W.krit[Math.min(2, Math.max(0, Math.floor(t)))], [.9, 1.9, 2.9], (b, i) => g.drawImage(b, i * 600 - 60, -40, 920, 800)); }
  if (art === 'szenen') { size(1920, 1080 * A.SZENEN.length / 2 | 0); A.SZENEN.forEach((s, i) => { const z = document.createElement('canvas'); z.width = 1920; z.height = 1080; if (s) H.szene(z, s, 0xff9ad0); else new A.Augenfilm(1920, 1080, true).zeichne(z.getContext('2d'), .7, .7, [1, .5, .8], false); g.drawImage(z, i % 2 * 960, (i >> 1) * 540, 960, 540); }); }
  if (art === 'ruhe') { size(1800, 600); lauf(t => A.ruhe(W, t + 5, t), [.05, .25, .4, .55, .68, .8, .92, 1.02, 1.15, 1.3, 1.5, 1.8], (b, i) => g.drawImage(b, i % 6 * 300 - 60, (i > 5 ? 300 : 0) - 40)); }
  const nah = (w, h, S, x, y, grund) => { size(w, h, grund); for (let i = 0; i < 90; i++) H.male(W.ruhe, 0, 0, 1 / 60, i / 60, .2, box, 0); g.drawImage(H.male(W.ruhe, 0, 0, 1 / 60, 1.5, S, { x, y, w: w / S, h: h / S }, 0), 0, 0); };
  if (art === 'faengerbild') { const W = 2000, Ho = 1500; size(W, Ho); let z = 7; const q = () => (z = z * 16807 % 2147483647) / 2147483647, mx = 1000, my = 640; g.fillStyle = '#c6ff3a'; g.fillRect(0, 0, W, Ho); g.beginPath(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, r = i % 2 ? 560 + 260 * q() : 900 + 300 * q(); g.lineTo(mx + Math.cos(a) * r, my + Math.sin(a) * r * .86); } g.fillStyle = '#f6f4ec'; g.fill();
    for (let i = 0; i < 230; i++) { const a = q() * 6.283, r0 = 620 + 420 * q(), d = .002 + .011 * q() ** 2; g.beginPath(); g.moveTo(mx + Math.cos(a) * r0 * 1.25, my + Math.sin(a) * r0); g.lineTo(mx + Math.cos(a - d) * 2400, my + Math.sin(a - d) * 2400); g.lineTo(mx + Math.cos(a + d) * 2400, my + Math.sin(a + d) * 2400); g.fillStyle = '#07060d'; g.fill(); }
    const f = document.createElement('canvas'); f.width = W; f.height = Ho; H.szene(f, { p: A.F_POSEN.lauer, von: [.30, .92, 1.62], nach: [.04, .98, 0], fov: 60, roll: -9, zu: 0, wind: 5, dicke: 6 }, 0xd8ffb0);
    const u = document.createElement('canvas'); u.width = W; u.height = Ho; const k = u.getContext('2d'); k.drawImage(f, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#07060d'; k.fillRect(0, 0, W, Ho); for (const r of [15, 10, 5]) for (let i = 0; i < 64; i++) g.drawImage(u, r * Math.cos(i / 64 * 6.283), r * Math.sin(i / 64 * 6.283)); g.drawImage(f, 0, 0); }
  else if (art === 'faengeraugen') { size(1920, 1080); const z = document.createElement('canvas'); z.width = 1920; z.height = 1080; new A.Augenfilm(1920, 1080, true, A.F_AUGEN).zeichne(z.getContext('2d'), .7, .7, [.8, 1, .3], false); g.drawImage(z, 0, 0); }
  else if (F) { const [, was = 'ruhe', S = '4.6', x = '118', y = '275', B = '1000', Ho = '1400'] = art.split(':'); size(+B, +Ho); for (let i = 0; i < 150; i++) H.male(A.F_POSEN[was], 0, 0, 1 / 60, i / 60, .2, box, 0); g.drawImage(H.male(A.F_POSEN[was], 0, 0, 1 / 60, 2.5, +S, { x: +x, y: +y, w: +B / +S, h: +Ho / +S }, 0), 0, 0); }
  if (art === 'gross') nah(1000, 1400, 4.6, 118, 275, true);
  if (art === 'kopf') nah(1400, 1200, 20, 26, 236, true);
  if (art === 'karte') nah(720, 784, 2.6, 138, 283, false);
  if (art === 'portrait') nah(686, 840, 5.6, 60, 246, false);
}, [art, readFileSync(root + 'assets/held.glb').toString('base64'), process.argv[4] || 'schwert']);
await p.locator('canvas').screenshot({ path: out, omitBackground: true }); await b.close();
