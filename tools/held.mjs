/** DREH=<grad> davor dreht ihn. Zeichnet den Helden ohne Spiel: node tools/held.mjs <ausgabe.png> bogen|zurueck|krit|treff|ruhe|gross|stand|kopf|portrait|nah:<größe>:<x>:<y>:<b>:<h> [schwert|schaufel|besen]
 *  faenger:<haltung>:<maßstab>:<x>:<y>:<breite>:<höhe> zeichnet den Rattenfänger (faenger3d.ts), z. B. faenger:ruhe oder faenger:ruhe:16:32:222:1400:1200. Ein siebter Wert (:frei) lässt den Grund weg, so entsteht p_faenger.webp.
 *  rumpel:<haltung>:… genauso für Rumpelstilzchen (rumpel3d.ts).
 *  hexe:<haltung>:… genauso für die Knusperhexe (hexe3d.ts).
 *  tod:<haltung>:… genauso für Gevatter Tod (tod3d.ts), z. B. tod:ruhe:3.6:130:320:1000:1240.
 *  zahnfee:<haltung>:… genauso für die Zahnfee (zahnfee3d.ts).
 *  fee:<haltung>:… genauso für die Dreizehnte Fee (fee3d.ts), z. B. fee:ruhe:2.9:170:440:1000:1500.
 *  blaubart:<haltung>:… genauso für Blaubart (blaubart3d.ts), z. B. blaubart:ruhe:4:140:300:1120:1300.
 *  sandmann:<haltung>:… genauso für den Sandmann (sandmann3d.ts), z. B. sandmann:ruhe:5:130:230:1100:1200.
 *  <haltung>@60 dreht die Figur um 60 Grad.
 *  <boss>:alle oder <boss>:alle:<haltung>,<haltung> zeigt seine Haltungen nebeneinander, mit Namen (der Gegner steht links).
 *  bogen: alle Hiebe (Zeilen) zu festen Zeiten, ruhe: das Kunststück mit der Axt, portrait: Bild für die Karte (danach als assets/p_held.webp sichern). */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, [out = 'held.png', art = 'bogen'] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import * as A from './src/game/haltung.ts'; import { Prinz3D } from './src/game/prinz3d.ts'; import { HELD } from './src/game/auge.ts'; import { Augenfilm } from './src/game/augenfilm.ts'; import { Graeber3D as G0 } from './src/game/graeber3d.ts'; import { GraeberModell } from './src/game/modell3d.ts'; const Graeber3D = ${process.env.MODELL3D ? 'GraeberModell' : 'G0'}; import { Russ3D } from './src/game/russ3d.ts'; import { Rumpel3D, R_POSEN } from './src/game/rumpel3d.ts';  import { irisbild } from './src/game/intro_sandmann.ts'; import { augenart, irisAus } from './src/game/auge.ts'; window.A={...A,HELD,irisbild,augenart,irisAus,Rumpel3D,R_POSEN,Prinz3D,Augenfilm,Graeber3D,Russ3D};`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { __DATEIEN__: 'window.__D' } });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1800, height: 1500 } }); p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => /^(N|FEHL)/.test(m.text()) && console.log(m.text())); await p.setContent('<body style="margin:0;background:transparent"><canvas></canvas>'); await p.evaluate(d => { window.__D = d; }, Object.fromEntries(readdirSync(root + 'assets').filter(f => /^(p_(haut|modell)|modell)_/.test(f)).map(f => [f, readFileSync(root + 'assets/' + f).toString('base64')]))); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(async ([art, daten, wf, dreh]) => {
  const A = window.A, R = art.startsWith('rumpel'), F = R, PO = A.R_POSEN, H = R ? new A.Rumpel3D() : wf === 'besen' ? new A.Russ3D() : wf === 'schaufel' ? new A.Graeber3D() : new A.Prinz3D(), c = document.querySelector('canvas'), g = c.getContext('2d'), w = wf, W = A.WAFFEN[w]; H.waffe = w; await H.lade(Uint8Array.from(atob(daten), x => x.charCodeAt(0)).buffer);
  const size = (w, h, grund = true) => { c.width = w; c.height = h; if (grund) { g.fillStyle = '#0b0a12'; g.fillRect(0, 0, w, h); } }, box = { x: 230, y: 330, w: 460, h: 400 };
  /** Bilder zu den Zeiten T, dazwischen läuft der Stoff weiter. */
  const lauf = (z, T, setz) => { H.mantel.init = false; let t = T[0] - .5, i = 0; while (i < T.length) { t += 1 / 90; const bild = H.male(z(t), 0, 0, 1 / 90, t, 1, box, 0); if (t >= T[i]) setz(bild, i++); } };
  if (art === 'bogen') { size(1800, 1500); for (let h = 0; h < W.hiebe.length; h++) lauf(t => A.haltung(W, h, t), [1.15, 1.35, 1.5, 1.62, 1.74, 1.95], (b, i) => g.drawImage(b, i * 300 - 60, h * 300 - 40)); }
  if (art === 'treff') { const n = W.treff.length; size(300 * n, 300); lauf(t => W.treff[Math.min(n - 1, Math.max(0, Math.floor(t * 2)))], W.treff.map((_, i) => .45 + i * .5), (b, i) => g.drawImage(b, i * 300 - 60, -40)); }
  if (art === 'zurueck') { size(1800, 300); lauf(t => W.zurueck[Math.min(5, Math.max(0, Math.floor(t * 2)))], [.4, .9, 1.4, 1.9, 2.4, 2.9], (b, i) => g.drawImage(b, i * 300 - 60, -40)); }
  if (art === 'krit') { size(1800, 600); lauf(t => W.krit[Math.min(2, Math.max(0, Math.floor(t)))], [.9, 1.9, 2.9], (b, i) => g.drawImage(b, i * 600 - 60, -40, 920, 800)); }
  if (art === 'szenen') { size(1920, 1080 * A.SZENEN.length / 2 | 0); A.SZENEN.forEach((s, i) => { const z = document.createElement('canvas'); z.width = 1920; z.height = 1080; if (s) H.szene(z, s, 0xff9ad0); else new A.Augenfilm(1920, 1080, true).zeichne(z.getContext('2d'), .7, .7, [1, .5, .8], false); g.drawImage(z, i % 2 * 960, (i >> 1) * 540, 960, 540); }); }
  if (art === 'ruhe') { size(1800, 600); lauf(t => A.ruhe(W, t + 5, t), [.05, .25, .4, .55, .68, .8, .92, 1.02, 1.15, 1.3, 1.5, 1.8], (b, i) => g.drawImage(b, i % 6 * 300 - 60, (i > 5 ? 300 : 0) - 40)); }
  const nah = (w, h, S, x, y, grund) => { size(w, h, grund); for (let i = 0; i < 90; i++) H.male(W.ruhe, 0, 0, 1 / 60, i / 60, .2, box, 0); g.drawImage(H.male(W.ruhe, 0, 0, 1 / 60, 1.5, S, { x, y, w: w / S, h: h / S }, 0), 0, 0); };
  if (R) { H.spinnt = art.includes('spinn'); H.gerissen = art.includes('matt'); H.voll = H.spinnt ? .7 : 0; H.mitRad = !art.endsWith('frei'); } if (F) { let [, was = 'ruhe', S = '4.6', x = '118', y = '275', B = '1000', Ho = '1400', frei = ''] = art.split(':'); if (was.includes('@')) { const [n, d] = was.split('@'); PO[was = n + 'D'] = { ...PO[n], y: (PO[n].y ?? 0) + +d }; } if (was === 'alle') { const N = S && S !== '4.6' ? S.split(',') : Object.keys(PO), w = 360, h = 320, z = 5; size(z * w, Math.ceil(N.length / z) * h); g.font = '15px sans-serif'; for (let i = 0; i < 120; i++) H.male(PO[N[0]], 0, 0, 1 / 60, i / 60, .2, box, 0); N.forEach((n, i) => { if (R) H.spinnt = n.includes('spinn');  for (let j = 0; j < 22; j++) H.male(PO[n], 0, 0, 1 / 60, 2, .2, box, 0); const X = i % z * w, Y = Math.floor(i / z) * h, bild = H.male(PO[n], 0, 0, 1 / 60, 2, 1.1, box, 0); g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.drawImage(bild, X + w / 2 - box.x * .9, Y + h - 26 - box.y * .9, box.w * .9, box.h * .9); g.strokeStyle = '#3a3550'; g.strokeRect(X, Y, w, h - 26); g.fillStyle = '#ddd'; g.fillText(n, X + 8, Y + h - 8); g.restore(); }); return; } size(+B, +Ho, !frei); for (let i = 0; i < 240; i++) H.male(PO[was], 0, 0, 1 / 60, i / 60, .2, box, 0); g.drawImage(H.male(PO[was], 0, 0, 1 / 60, 2.5, +S, { x: +x, y: +y, w: +B / +S, h: +Ho / +S }, 0), 0, 0); }
  if (art === 'stand') { Object.assign(W.ruhe, { y: 6 + dreh, hr: [0, 0, 0], h: [0, -.02, 0], cr: [0, 0, 0], kr: [0, 2, 0], g: [-.36, .80, .06], az: -100, el: -62, ro: 90, l: [.36, .82, .06], lf: 1, er: [-.6, 0, -.8], elb: [.6, 0, -.8], faust: .35 }); H.axt.visible = false; nah(1000, 1400, 4.6, 108, 268, true); }
  if (dreh) { W.ruhe.y += dreh; }
  if (art.startsWith('nah:')) { const [, S, x, y, B, Ho] = art.split(':').map(Number); nah(B, Ho, S, x, y, !art.endsWith(':frei')); }
  if (art === 'gross') nah(1000, 1400, 4.6, 118, 275, true);
  if (art === 'kopf') nah(1400, 1200, 20, 26, 236, true);
  if (art === 'karte') nah(960, 960, 2.6, 118, 330, false);
  if (art === 'portrait') nah(686, 840, 5.6, 60, 246, false);
}, [art, readFileSync(root + 'assets/held.glb').toString('base64'), process.argv[4] || 'schwert', +(process.env.DREH || 0)]);
await p.locator('canvas').screenshot({ path: out, omitBackground: true }); await b.close();
