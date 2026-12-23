/** Nimmt eine Szene Bild für Bild auf, unabhängig von der Rechnerleistung:
 *  node tools/film.mjs <ordner> <szene> [auflösung .25..1] [bilder/s] [sekunden] [ab sekunde]
 *  Szenen stehen unten. Danach z. B.: node tools/klang.ts mix ordner/ton.json ton.wav 3 && ffmpeg -framerate 60 -i ordner/%04d.jpg -i ton.wav film.mp4 *  Umgebung KAMPF='{"cards":[…],"troops":[…],"enemies":[…],"tier":2}' wählt einen anderen Kampf,
 *  SCHARF=2 verdoppelt die Bildpunkte, TEMPO=1|2|4|8 stellt das Kampftempo ein. ton.json hält fest, was wann erklingt. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out = 'film', szene = 'held', q = '1', fps = '60', dur = '3', ab = '0'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ deviceScaleFactor: +(process.env.SCHARF ?? 1), viewport: { width: Math.round(1920 * q), height: Math.round(1080 * q) } });
p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); });
// Eigene Uhr: requestAnimationFrame läuft nur auf Befehl
await p.addInitScript(() => { let q = [], t = 0; window.__ton = []; window.requestAnimationFrame = f => q.push(f); window.__tick = ms => { t += ms; const a = q; q = []; for (const f of a) f(t); }; performance.now = () => t; });
// Fester Zufall, damit sich ein Film in Teilen (NUR=…) gleichzeitig aufnehmen lässt
if (process.env.SAAT) await p.addInitScript(n => { let x = n; Math.random = () => { x = x * 48271 % 2147483647; return x / 2147483647; }; }, +process.env.SAAT);
await p.goto('file://' + root + 'dist/index.html'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 20000, polling: 100 });
await p.evaluate(v => { const s = window.__spiel; s.save.set.quality = 'hoch'; s.stage.r.quality = v; s.stage.r.resize(); }, +q);
const F = process.env.KAMPF ? JSON.parse(process.env.KAMPF) : szene === 'irrlicht' ? { cards: ['klinge', 'himmel', 'wunde', 'haut', 'groll', 'funke'], troops: ['priesterin', 'wolf', 'egel'], enemies: ['dasirrlicht'], tier: 8 } : /^(lied|ton|befreit|pfiff|rattenlied|faenger)$/.test(szene) ? { cards: ['klinge', 'himmel', 'wunde', 'haut', 'groll', 'funke'], troops: ['priesterin', 'wolf', 'egel'], enemies: ['pfeifratte', 'pfeifratte', 'faenger'], tier: 26 } : /^(bruch|spiegel.*|auftritt)$/.test(szene) ? { cards: ['klinge', 'himmel', 'wunde', 'haut', 'groll', 'funke'], troops: ['priesterin', 'wolf', 'egel'], enemies: ['kerze', 'kerze', 'koenigin'], tier: 17 } : { cards: ['klinge', 'himmel', 'wunde', 'haut', 'groll', 'funke'], troops: ['priesterin', 'wolf', 'egel'], enemies: ['ratte', 'scheuche', 'ratte', 'ratte', 'moorkroete'], tier: 2 };
await p.evaluate(async ([f, sz]) => { const s = window.__spiel; s.startFight({ ...f, ...(window.__F ?? {}) }); while (!s.fight) await new Promise(r => setTimeout(r, 50)); if (sz !== 'kampf') { s.fight.play = async () => {}; s.fight.show = async () => {}; } window.__sz = sz; }, [F, szene]);
// Einzelne Effekte ohne Kampf: hält den Kampf an und ruft den Schritt direkt auf
const EINZEL = { hieb: 'schlag', krit: 'schlag', blitz: 'blitz', priesterin: 'blitz', blut: 'blutung', platzen: 'platzen', bluttakt: 'takt', gift: 'gift', gifttakt: 'gifttakt', seuche: 'seuche', strahl: 'strahl', welle: 'welle', feuer: 'feuer', feuertakt: 'feuertakt', feuerstoss: 'feuerstoss', schild: 'schild', heilung: 'heilung' };
// HELD=grab nimmt einen anderen Helden aus helden.ts
if (process.env.HELD) await p.evaluate(id => window.__spiel.held(id), process.env.HELD);
if (process.env.TEMPO) await p.evaluate(v => document.querySelector(`#tempo button[data-v="${v}"]`).click(), process.env.TEMPO);
const step = 1000 / +fps, warm = szene === 'kampf' ? +ab : .8;
if (process.env.NUR) await p.evaluate(() => { const r = window.__spiel.stage.r; r.quality = .1; r.resize(); });
for (let i = 0; i < warm * 60; i++) { await p.evaluate(() => window.__tick(1000 / 60)); }
if (EINZEL[szene]) await p.evaluate(([k, sz]) => { const f = window.__spiel.fight, e = f.c.enemies, H = i => ({ uid: e[i].uid, dmg: 14, hp: 20, bleed: /blut|platz/.test(sz) ? 4 : 0, gift: /gift|seuche/.test(sz) ? 8 : 0, brand: /feuer/.test(sz) ? 4 : 0, zunder: 1, dead: false }), viele = /seuche|welle|feuerstoss/.test(sz), held = k === 'schlag' || k === 'strahl' || k === 'schild' || k === 'heilung';
  f.step({ i: 0, parent: -1, amount: 12, krit: sz === 'krit', by: k === 'schlag' ? 'main' : sz === 'priesterin' ? 'priesterin' : k === 'blitz' ? 'himmel' : 'klinge', kind: k, actor: held ? 'main' : sz === 'priesterin' ? 'priesterin' : viele ? e[0].uid : null, hits: k === 'schlag' ? [H(0), H(1)] : viele ? [H(0), H(1), H(2), H(3)] : held && k !== 'strahl' ? [] : [H(0)], mods: [], main: { hp: 150, shield: k === 'schild' ? 30 : 0, charge: 0 } }, 1, 0); }, [EINZEL[szene], szene]);
// Fusionen: roterblitz pestblitz flammenhieb donnerhieb blutfeuer pestfeuer blitzsturm hiebserie. Hiebe des Helden: hieb0 … hieb4. MACHT=0..1 stellt ein, wie stark der Build wirkt.
if (process.env.MACHT) await p.evaluate(m => { window.__spiel.stage.macht = m; }, +process.env.MACHT);
await p.evaluate(id => { const f = window.__spiel.fight, st = window.__spiel.stage, e = f.c.enemies, H = i => ({ uid: e[i].uid, dmg: 34, hp: 20, bleed: 0, gift: /pest/.test(id) ? 6 : 0, brand: /rot|flamm|feuer/.test(id) ? 4 : 0, zunder: 2, dead: false }), basis = { i: 0, parent: -1, amount: 34, by: 'main', kind: 'blitz', actor: null, mods: [], main: { hp: 150, shield: 0, charge: 0 } };
  if (id === 'blick') { st.macht = 1; st.blick([[1, 1, 1], [.66, .44, 1], [.26, .07, .95]]); }
  if (/^hieb\d$/.test(id)) { const w = st.waehle; st.waehle = () => +id[4]; f.vor = .46; f.step({ ...basis, kind: 'schlag', actor: 'main', hits: [H(0)] }, 1, 0); st.waehle = w; }
  // kritische Hiebe: krit0 quer, krit1 von oben, krit2 viele Schnitte
  if (/^krit\d$/.test(id)) { const z = Math.random; st.kritNaechste = +id[4]; Math.random = () => 0; f.vor = id === 'krit0' ? 1.06 : .84; try { f.step({ ...basis, krit: true, amount: 68, kind: 'schlag', actor: 'main', hits: [{ ...H(0), dmg: 68 }] }, 1, 0); } finally { Math.random = z; } }
  if (/^(roterblitz|pestblitz|flammenhieb|donnerhieb|blutfeuer|pestfeuer|blitzsturm|hiebserie)$/.test(id)) { const axt = /hieb/.test(id); f.vor = axt ? .46 : .06; const q = { ...basis, hits: [H(0), H(1)] }; f.fusion({ ...q, fusion: id, parts: [{ ...q, kind: axt ? 'schlag' : 'blitz', actor: axt ? 'main' : null }] }, 1); } }, szene);
// Spiegelkönigin (braucht KAMPF mit ihr): bruch, spiegelbild, spiegelzu, spiegelheil
await p.evaluate(id => { const f = window.__spiel.fight, e = f.c.enemies, q = e.find(x => x.id === 'koenigin'); if (!q) return; const H = x => ({ uid: x.uid, dmg: 30, hp: 200, bleed: 0, gift: 0, brand: 0, zunder: 0, dead: false }), basis = { i: 0, parent: -1, amount: 0, by: 'gegner', actor: q.uid, hits: [], mods: [], main: { hp: 120, shield: 0, charge: 0 } };
  if (id === 'bruch') { f.spiegel(5); f.vor = .35; f.step({ ...basis, kind: 'bruch', risse: 6, hits: e.map(H) }, 1, 0); }
  if (id === 'spiegelbild') { f.spiegel(2); f.vor = .8; f.step({ ...basis, kind: 'angriff', spiegelt: 'himmel', amount: 22, onMain: { dmg: 22, blocked: 0, broke: false, guarded: false } }, 1, 0); }
  if (id === 'spiegelzu') { f.spiegel(6, true); f.vor = .3; f.step({ ...basis, kind: 'spiegel', risse: 0 }, 1, 0); }
  if (id === 'spiegelheil') { f.vor = .3; f.step({ ...basis, kind: 'zurueck', spiegelt: 'durst', amount: 24, risse: 1, hits: [{ ...H(q), dmg: 0 }] }, 1, 0); } }, szene);
// Rattenfänger: lied, ton, befreit, pfiff
await p.evaluate(id => { const f = window.__spiel.fight, e = f.c.enemies, q = e.find(x => x.id === 'faenger'); if (!q || !/^(lied|ton|befreit|pfiff)$/.test(id)) return; const basis = { i: 0, parent: -1, amount: 0, by: 'gegner', actor: q.uid, hits: [], mods: [], main: { hp: 120, shield: 0, charge: 0 } }; f.vor = .3;
  if (id === 'pfiff') return f.step({ ...basis, kind: 'angriff', amount: 22, onMain: { dmg: 22, blocked: 0, broke: false, guarded: false } }, 1, 0);
  f.step({ ...basis, kind: 'lied', gelockt: 'wolf', toene: 5 }, 1, 0); const T = id === 'lied' ? [] : [2.4, 2.9, 3.4, 3.9]; T.forEach((t, i) => f.st.after(t, () => f.step({ ...basis, kind: 'ton', gelockt: 'wolf', toene: 4 - i }, 1, 0))); if (id === 'befreit') f.st.after(4.5, () => { f.step({ ...basis, kind: 'ton', gelockt: 'wolf', toene: 0 }, 1, 0); f.step({ ...basis, kind: 'befreit', gelockt: 'wolf' }, 1, 0); }); }, szene);
// Irrlicht: teilt sich auf, ein Licht greift an, das echte wird entdeckt und getroffen, versteckt sich wieder, fällt
if (szene === 'irrlicht') await p.evaluate(() => { const f = window.__spiel.fight, c = f.c, st = f.st, q = c.enemies.find(x => x.id === 'dasirrlicht'), main = { hp: 120, shield: 0, charge: 0 }, basis = { parent: -1, amount: 0, by: 'gegner', kind: 'chef', actor: q.uid, hits: [], mods: [], main }, H = (e, dmg, dead = false) => ({ uid: e.uid, dmg, hp: dead ? 0 : 400, bleed: 0, gift: 0, brand: 0, zunder: 0, dead });
  let n = 0; const tu = (t, vor, g) => st.after(t, () => { f.vor = vor; const s = { ...basis, i: n++, ...g() }; f.step(s, 1, s.i); }), K = [], neu = P => P.map(p => { const e = c.spawn('koeder', p); K.push(e); return { ...e }; });
  tu(.8, .4, () => ({ was: 'lichter', wert: 3, spawned: neu([0, 1, 2, 4]) })); tu(2.5, .3, () => ({ kind: 'angriff', actor: K[1].uid, amount: 6, onMain: { dmg: 6, blocked: 0, broke: false, guarded: false } }));
  tu(3.3, .46, () => ({ kind: 'schlag', by: 'main', actor: 'main', amount: 40, hits: [H(K[0], 40, true)] })); tu(4.6, .35, () => ({ was: 'echt', wert: 3 })); tu(6.2, .46, () => ({ kind: 'schlag', by: 'main', actor: 'main', amount: 90, hits: [H(q, 90)] })); tu(7.6, .3, () => ({ kind: 'angriff', amount: 20, onMain: { dmg: 20, blocked: 0, broke: false, guarded: false } }));
  tu(8.8, .4, () => ({ was: 'lichter', wert: 0, spawned: neu([3]) })); tu(10.8, .35, () => ({ was: 'echt', wert: 0 })); tu(12.2, .46, () => ({ kind: 'schlag', by: 'main', actor: 'main', amount: 200, hits: [H(q, 200, true)] })); });
if (szene === 'auftritt') { p.evaluate(() => window.__spiel.auftreten('koenigin')).catch(() => {}); await p.waitForFunction(() => !document.querySelector('#auftritt').hidden, null, { polling: 50 }); }
// Intros: intro und introkurz (ab dem zweiten Mal) für den Helden, introfaenger und introfaengerkurz für den Rattenfänger, intrograb und intrograbkurz für den Totengräber
if (/^intro/.test(szene)) { p.evaluate(s => window.__spiel.intro(s.endsWith('kurz'), s.includes('faenger') ? 'faenger' : s.includes('grab') ? 'grab' : 'prinz'), szene).catch(() => {}); await p.waitForFunction(() => !document.querySelector('#auftritt').hidden, null, { polling: 50 }); }
const NUR = process.env.NUR?.split(',').map(Number); // nur diese Bilder aufnehmen, die übrigen laufen grob durch: zum schnellen Prüfen
const fein = an => p.evaluate(v => { const r = window.__spiel.stage.r; if (r.quality !== v) { r.quality = v; r.resize(); } }, an ? +q : .1);
const start = await p.evaluate(() => performance.now() / 1000);
for (let i = 0; i < +dur * +fps; i++) { if (NUR) await fein(NUR.includes(i)); await p.evaluate(ms => window.__tick(ms), step); if (NUR && !NUR.includes(i)) continue; writeFileSync(`${out}/${String(i).padStart(4, '0')}.jpg`, await p.screenshot({ type: 'jpeg', quality: 92 })); }
writeFileSync(`${out}/ton.json`, JSON.stringify((await p.evaluate(() => window.__ton)).map(k => ({ ...k, t: k.t - start })).filter(k => k.t > -1)));
console.log(JSON.stringify(await p.evaluate(() => window.__spiel.dbg.errors))); await b.close();
