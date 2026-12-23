/** Zeichnet den Helden ohne Spiel: node tools/held.mjs <ausgabe.png> bogen|ruhe|gross|stand|kopf|portrait|nah:<größe>:<x>:<y>:<b>:<h> [schwert|schaufel|besen]
 *  faenger:<haltung>:<maßstab>:<x>:<y>:<breite>:<höhe> zeichnet den Rattenfänger (faenger3d.ts), z. B. faenger:ruhe oder faenger:ruhe:16:32:222:1400:1200. Ein siebter Wert (:frei) lässt den Grund weg, so entsteht p_faenger.webp.
 *  rumpel:<haltung>:… genauso für Rumpelstilzchen (rumpel3d.ts).
 *  hexe:<haltung>:… genauso für die Knusperhexe (hexe3d.ts).
 *  tod:<haltung>:… genauso für Gevatter Tod (tod3d.ts), z. B. tod:ruhe:3.6:130:320:1000:1240.
 *  zahnfee:<haltung>:… genauso für die Zahnfee (zahnfee3d.ts).
 *  fee:<haltung>:… genauso für die Dreizehnte Fee (fee3d.ts), z. B. fee:ruhe:2.9:170:440:1000:1500.
 *  blaubart:<haltung>:… genauso für Blaubart (blaubart3d.ts), z. B. blaubart:ruhe:4:140:300:1120:1300.
 *  bogen: alle Hiebe (Zeilen) zu festen Zeiten, ruhe: das Kunststück mit der Axt, portrait: Bild für die Karte (danach als assets/p_held.webp sichern). */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, [out = 'held.png', art = 'bogen'] = process.argv.slice(2);
const r = await build({ stdin: { contents: `import * as A from './src/game/haltung.ts'; import { Held3D } from './src/game/held3d.ts'; import { Augenfilm } from './src/game/augenfilm.ts'; import { Graeber3D } from './src/game/graeber3d.ts'; import { Russ3D } from './src/game/russ3d.ts'; import { Hexe3D, H_POSEN } from './src/game/hexe3d.ts'; import { Rumpel3D, R_POSEN } from './src/game/rumpel3d.ts'; import { Tod3D, T_POSEN } from './src/game/tod3d.ts'; import { Zahnfee3D, Z_POSEN } from './src/game/zahnfee3d.ts'; import { Blaubart3D, B_POSEN } from './src/game/blaubart3d.ts'; import { Fee3D, DF_POSEN } from './src/game/fee3d.ts'; import { Faenger3D, F_POSEN, F_AUGEN } from './src/game/faenger3d.ts'; window.A={...A,Blaubart3D,B_POSEN,Fee3D,DF_POSEN,Zahnfee3D,Z_POSEN,Tod3D,T_POSEN,Rumpel3D,R_POSEN,Hexe3D,H_POSEN,Held3D,Augenfilm,Faenger3D,F_POSEN,F_AUGEN,Graeber3D,Russ3D};`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { __DATEIEN__: JSON.stringify(Object.fromEntries(art.startsWith('zahnfee') ? ['p_fee_fluegel_vorn.webp', 'p_fee_fluegel_hinten.webp'].map(n => [n, readFileSync(root + 'assets/' + n).toString('base64')]) : [])) } });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1800, height: 1500 } }); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<body style="margin:0;background:transparent"><canvas></canvas>'); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(async ([art, daten, wf]) => {
  const A = window.A, X = art.startsWith('hexe'), R = art.startsWith('rumpel'), Z = art.startsWith('tod'), Y = art.startsWith('zahnfee'), Q = art.startsWith('fee'), BL = art.startsWith('blaubart'), F = X || BL || R || Z || Y || Q || art.startsWith('faenger'), PO = BL ? A.B_POSEN : Q ? A.DF_POSEN : Y ? A.Z_POSEN : X ? A.H_POSEN : R ? A.R_POSEN : Z ? A.T_POSEN : A.F_POSEN, H = BL ? new A.Blaubart3D() : Q ? new A.Fee3D() : Y ? new A.Zahnfee3D() : X ? new A.Hexe3D() : R ? new A.Rumpel3D() : Z ? new A.Tod3D() : F ? new A.Faenger3D() : wf === 'besen' ? new A.Russ3D() : wf === 'schaufel' ? new A.Graeber3D() : new A.Held3D(), c = document.querySelector('canvas'), g = c.getContext('2d'), w = wf, W = A.WAFFEN[w]; H.waffe = w; await H.lade(Uint8Array.from(atob(daten), x => x.charCodeAt(0)).buffer);
  const size = (w, h, grund = true) => { c.width = w; c.height = h; if (grund) { g.fillStyle = '#0b0a12'; g.fillRect(0, 0, w, h); } }, box = { x: 230, y: 330, w: 460, h: 400 };
  /** Bilder zu den Zeiten T, dazwischen läuft der Stoff weiter. */
  const lauf = (z, T, setz) => { H.mantel.init = false; let t = T[0] - .5, i = 0; while (i < T.length) { t += 1 / 90; const bild = H.male(z(t), 0, 0, 1 / 90, t, 1, box, 0); if (t >= T[i]) setz(bild, i++); } };
  if (art === 'bogen') { size(1800, 1500); for (let h = 0; h < W.hiebe.length; h++) lauf(t => A.haltung(W, h, t), [1.15, 1.35, 1.5, 1.62, 1.74, 1.95], (b, i) => g.drawImage(b, i * 300 - 60, h * 300 - 40)); }
  if (art === 'zurueck') { size(1800, 300); lauf(t => W.zurueck[Math.min(5, Math.max(0, Math.floor(t * 2)))], [.4, .9, 1.4, 1.9, 2.4, 2.9], (b, i) => g.drawImage(b, i * 300 - 60, -40)); }
  if (art === 'krit') { size(1800, 600); lauf(t => W.krit[Math.min(2, Math.max(0, Math.floor(t)))], [.9, 1.9, 2.9], (b, i) => g.drawImage(b, i * 600 - 60, -40, 920, 800)); }
  if (art === 'szenen') { size(1920, 1080 * A.SZENEN.length / 2 | 0); A.SZENEN.forEach((s, i) => { const z = document.createElement('canvas'); z.width = 1920; z.height = 1080; if (s) H.szene(z, s, 0xff9ad0); else new A.Augenfilm(1920, 1080, true).zeichne(z.getContext('2d'), .7, .7, [1, .5, .8], false); g.drawImage(z, i % 2 * 960, (i >> 1) * 540, 960, 540); }); }
  if (art === 'ruhe') { size(1800, 600); lauf(t => A.ruhe(W, t + 5, t), [.05, .25, .4, .55, .68, .8, .92, 1.02, 1.15, 1.3, 1.5, 1.8], (b, i) => g.drawImage(b, i % 6 * 300 - 60, (i > 5 ? 300 : 0) - 40)); }
  const nah = (w, h, S, x, y, grund) => { size(w, h, grund); for (let i = 0; i < 90; i++) H.male(W.ruhe, 0, 0, 1 / 60, i / 60, .2, box, 0); g.drawImage(H.male(W.ruhe, 0, 0, 1 / 60, 1.5, S, { x, y, w: w / S, h: h / S }, 0), 0, 0); };
  if (R) { H.spinnt = art.includes('spinn'); H.gerissen = art.includes('matt'); H.voll = H.spinnt ? .7 : 0; H.mitRad = !art.endsWith('frei'); } if (Q && art.includes('steht')) H.steh = 1; if (F) { const [, was = 'ruhe', S = '4.6', x = '118', y = '275', B = '1000', Ho = '1400', frei = ''] = art.split(':'); size(+B, +Ho, !frei); if (BL) H.steht = !/heb|hol|stoss|dreht/.test(was); for (let i = 0; i < (X ? 40 : BL ? 70 : R || Y || Q ? 240 : 900); i++) H.male(PO[was], 0, 0, 1 / 60, i / 60, .2, box, 0); g.drawImage(H.male(PO[was], 0, 0, 1 / 60, 2.5, +S, { x: +x, y: +y, w: +B / +S, h: +Ho / +S }, 0), 0, 0); }
  if (art === 'stand') { Object.assign(W.ruhe, { y: 6, hr: [0, 0, 0], h: [0, -.02, 0], cr: [0, 0, 0], kr: [0, 2, 0], g: [-.36, .80, .06], az: -100, el: -62, ro: 90, l: [.36, .82, .06], lf: 1, er: [-.6, 0, -.8], elb: [.6, 0, -.8], faust: .35 }); H.axt.visible = false; nah(1000, 1400, 4.6, 108, 268, true); }
  if (art.startsWith('nah:')) { const [, S, x, y, B, Ho] = art.split(':').map(Number); nah(B, Ho, S, x, y, true); }
  if (art === 'gross') nah(1000, 1400, 4.6, 118, 275, true);
  if (art === 'kopf') nah(1400, 1200, 20, 26, 236, true);
  if (art === 'karte') nah(960, 960, 2.6, 118, 330, false);
  if (art === 'portrait') nah(686, 840, 5.6, 60, 246, false);
}, [art, readFileSync(root + 'assets/held.glb').toString('base64'), process.argv[4] || 'schwert']);
await p.locator('canvas').screenshot({ path: out, omitBackground: true }); await b.close();
