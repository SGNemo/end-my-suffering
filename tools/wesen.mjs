/** Zeigt, was ein Gegner oder eine Truppe im Kampf tut, Bild für Bild und unabhängig vom Rechner:
 *  node tools/wesen.mjs <ordner> <figur> <angriff|treffer|tod|ruhe|gross> [auflösung .25..1] [bilder/s] [sekunden] [etappe]
 *  Gefährten: `gross` zeigt den großen Moment, LADUNG=0..1 den Ladestand dabei und in Ruhe, LADUNG=steigt füllt ihn nach und nach, DAZU=<id,id> wer daneben steht, AUSBAU=1 wie sie ausgebaut aussehen.
 *  Regeln der Tintengegner: `steht` (Torfmann, fällt und kommt wieder hoch, 4 s), `scharrt`, `stolpert` (Hirsch), `schrei` (Alraune), `saugt` (Weidenkerl).
 *  Akt 2: `horn` (Herold), `wut` (Hofgans), `packt` (Lehnstuhl, lässt nach 1,6 s los), `zielt`, `verzieht`, `schuss` (Leibjäger), `schenkt`, `prost` (Mundschenk), `maske` (Zofe), `leer` (Leermantel), `kerbe` (Henker).
 *  Umgebung NUR=4,12 speichert nur diese Bilder, SAAT=<zahl> hält den Zufall fest, SEITE=<html> nimmt einen anderen Bau (Vorher und Nachher). */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out = 'wesen', figur = 'riese', was = 'angriff', q = '.5', fps = '30', dur = '1.4', etappe = '2'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const TRUPPEN = ['egel', 'priesterin', 'knecht', 'kroete', 'wolf', 'irrlicht', 'kraehe', 'knochen', 'ranke', 'schwan', 'reh', 'falada', 'zinn', 'maeher'], truppe = TRUPPEN.includes(figur), seite = process.env.SEITE ?? root + 'dist/index.html';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: Math.round(1920 * q), height: Math.round(1080 * q) } });
p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); }); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.addInitScript(n => { let x = n; Math.random = () => { x = x * 48271 % 2147483647; return x / 2147483647; }; window.requestAnimationFrame = f => { window.__raf = f; return 1; }; let t = 0; performance.now = () => t; window.__vor = ms => { t += ms; const f = window.__raf; window.__raf = null; f?.(t); }; }, +(process.env.SAAT ?? 7));
await p.goto('file://' + seite + '#alles');
for (let i = 0; i < 200; i++) { await p.evaluate(() => window.__vor(16)); if (await p.evaluate(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length)) break; await p.waitForTimeout(100); }
await p.evaluate(async ([figur, truppe, etappe, process_]) => { const s = window.__spiel; s.save.set.quality = 'hoch'; s.stage.r.quality = .1; s.stage.r.resize(); s.startFight({ cards: ['klinge'], troops: truppe ? [...new Set([figur, ...(process_ ?? ['priesterin', 'wolf'])])].slice(0, 3) : ['priesterin', 'wolf', 'egel'], enemies: truppe ? ['scheuche', 'ratte', 'ratte'] : [figur, 'ratte'], tier: etappe, ...(['lebmann', 'gummi', 'nussknacker'].includes(figur) ? { chef: 'hexe' } : {}) }); while (!s.fight) await new Promise(r => setTimeout(r, 50)); s.fight.play = async () => {}; s.fight.show = async () => {}; }, [figur, truppe, +etappe, process.env.DAZU?.split(',')]);
if (process.env.AUSBAU) { await p.evaluate(() => { for (const a of window.__spiel.stage.actors.values()) if (a.left && a.key !== 'main') a.stark = true; }); for (let i = 0; i < 6; i++) { await p.evaluate(() => window.__vor(16)); await p.waitForTimeout(250); } }
for (let i = 0; i < 90; i++) await p.evaluate(() => window.__vor(1000 / 60));
await p.evaluate(([figur, truppe, was, q, lad]) => {
  const s = window.__spiel, f = s.fight, e = f.c.enemies, ich = e[0], main = { hp: 130, shield: 0, charge: 0 }, H = (i, x = {}) => ({ uid: e[i].uid, dmg: 14, hp: 20, bleed: 0, gift: 0, brand: 0, zunder: 0, dead: false, ...x }), basis = { i: 0, parent: -1, amount: 12, krit: false, hits: [], mods: [], main }; f.vor = .3; s.stage.r.quality = q; s.stage.r.resize();
  if (lad === 'steigt') for (let i = 0; i <= 6; i++) s.stage.after(.2 + i * .42, () => { for (const t of f.c.troops) f.gefaehrten({ ...basis, ladung: { [t.id]: i / 6 } }); }); else if (lad) for (const t of f.c.troops) f.gefaehrten({ ...basis, ladung: { [t.id]: +lad } }); if (was === 'ruhe') return;
  if (was === 'gross') return f.step({ ...basis, by: figur, kind: 'gross', actor: figur, hits: figur === 'knecht' ? [H(0)] : ['egel', 'priesterin', 'kraehe', 'knochen', 'ranke', 'schwan', 'zinn', 'maeher'].includes(figur) ? e.map((_, i) => H(i)) : [] }, 1, 0);
  const T = (t, x = {}) => f.step({ ...basis, amount: 14, by: 'gegner', kind: 'tinte', tinte: t, actor: ich.uid, hits: [H(0, { dmg: 0 })], ...x }, 1, 0), faellt = x => f.step({ ...basis, by: 'klinge', kind: 'schlag', actor: 'main', hits: [H(0, { hp: 0, dead: true, ...x })] }, 1, 0);
  if (was === 'steht') { faellt({ wartet: true }); return s.stage.after(2.6, () => T('steht')); } if (was === 'schrei') { faellt(); return s.stage.after(.5, () => T('schrei', { hits: [H(0, { dmg: 0, hp: 0, dead: true })] })); }
  const wen = f.c.troops[1]?.id ?? f.c.troops[0]?.id, alle = [H(0, { dmg: 0 }), H(1, { dmg: 0 })];
  if (was === 'horn' || was === 'wut' || was === 'schenkt') return T(was, { hits: alle }); if (was === 'prost') return T('prost', { onMain: { dmg: 9, blocked: 0, broke: false, guarded: false } });
  if (was === 'packt') { T('packt', { wen }); return s.stage.after(1.6, () => T('laesst', { wen })); } if (was === 'zielt') return T('zielt', { wen });
  if (was === 'verzieht') { T('zielt', { wen }); return s.stage.after(1, () => T('verzieht')); }
  if (was === 'schuss') { T('zielt', { wen }); return s.stage.after(1, () => f.step({ ...basis, by: 'gegner', kind: 'angriff', actor: ich.uid, schuss: true, wen, onMain: { dmg: 20, blocked: 0, broke: false, guarded: false } }, 1, 0)); }
  if (was === 'kerbe') return f.step({ ...basis, by: 'gegner', kind: 'angriff', actor: ich.uid, kerbe: 2, onMain: { dmg: 16, blocked: 0, broke: false, guarded: false } }, 1, 0);
  if (was === 'maske' || was === 'leer') return f.step({ ...basis, by: 'klinge', kind: 'schlag', actor: 'main', hits: [H(0, { dmg: 4, [was]: true })] }, 1, 0);
  if (was === 'stolpert') { T('scharrt'); return s.stage.after(1, () => T('stolpert')); } if (was === 'scharrt' || was === 'saugt') return T(was);
  if (!truppe) return was === 'angriff' ? f.step({ ...basis, by: 'gegner', kind: 'angriff', actor: ich.uid, onMain: { dmg: 12, blocked: 0, broke: false, guarded: false } }, 1, 0) : f.step({ ...basis, by: 'klinge', kind: 'schlag', actor: 'main', hits: [H(0, was === 'tod' ? { hp: 0, dead: true } : {})] }, 1, 0);
  if (was !== 'angriff') return f.step({ ...basis, by: 'gegner', kind: 'angriff', actor: ich.uid, troop: { id: figur, dmg: 12, hp: was === 'tod' ? 0 : 20 }, ...(was === 'zerfall' ? { passiv: ['knochen'] } : {}) }, 1, 0);
  const art = { priesterin: ['blitz', 3], wolf: ['biss', 1], egel: ['biss', 1], knecht: ['schlag', 1], kroete: ['schild', 0], irrlicht: ['scherben', 3], kraehe: ['gift', 1], knochen: ['schlag', 1], ranke: ['schlag', 1], schwan: ['schlag', 1], reh: ['schlag', 1], falada: ['schlag', 1], zinn: ['schlag', 1], maeher: ['schlag', 3] }[figur];
  f.step({ ...basis, by: figur, kind: art[0], actor: figur, hits: Array.from({ length: art[1] }, (_, i) => H(i)) }, 1, 0);
}, [figur, truppe, was, +q, process.env.LADUNG]);
const nur = process.env.NUR?.split(',').map(Number), grob = v => p.evaluate(v => { const r = window.__spiel.stage.r; if (r.quality !== v) { r.quality = v; r.resize(); } }, v);
for (let i = 0; i < Math.round(fps * dur); i++) { const an = !nur || nur.includes(i); if (nur) await grob(an ? +q : .1); await p.evaluate(ms => window.__vor(ms), 1000 / fps); await p.waitForTimeout(0); if (an) await p.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
const fehler = await p.evaluate(() => window.__spiel.dbg.errors); if (fehler.length) console.log(fehler); await b.close();
