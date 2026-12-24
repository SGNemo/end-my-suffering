/** Spuren und Dunst der Arena (arena.ts) ansehen: node tools/arena.mjs <bild.jpg> <ort> <was> [sekunden danach] [licht 0|1]
 *  was: blut, gift, feuer, blitz, tod, leer, mit Komma verbunden auch mehreres. Schreibt zwei Bilder: ohne und (_licht) mit einem weißen Licht über dem Platz. */
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out = 'arena.jpg', ort = 'wald', was = 'blut', nach = '3', nur] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('KONSOLE', m.text()); });
await p.addInitScript(() => { let q = [], t = 0, x = 7; Math.random = () => { x = x * 48271 % 2147483647; return x / 2147483647; }; window.requestAnimationFrame = f => q.push(f); window.__tick = ms => { t += ms; const a = q; q = []; for (const f of a) f(t); }; performance.now = () => t; });
await p.goto('file://' + root + 'dist/index.html#alles'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd', null, { timeout: 40000, polling: 100 });
await p.evaluate(() => { const s = window.__spiel; s.save.set.quality = 'hoch'; s.stage.r.quality = .1; s.stage.r.resize(); s.startFight({ cards: ['klinge'], troops: ['wolf'], enemies: ['ratte', 'riese', 'wolfG'], tier: 2 }); });
for (let i = 0; i < 12; i++) await p.evaluate(() => window.__tick(50));
await p.evaluate(([ort, was]) => { const s = window.__spiel, st = s.stage; st.world.setze(ort); s.fight.show = () => new Promise(() => {}); /* der Kampf selbst steht */ const F = s.fx, A = [...st.actors.values()].filter(a => !a.left), JE = { blut: a => [0, .5, 1, 1.6].forEach((t, i) => st.after(t, () => F.bluten(st, a, i === 3 ? 1.6 : .8, i % 2 ? -1 : 1))), gift: a => F.vergiften(st, a), feuer: a => F.feuerstoss(st, a, 4), blitz: a => F.himmel(st, a), tod: a => st.die(a), leer: () => {} }, Z = { gift: 'gift', blut: 'bleed', feuer: 'brand' }, alt = st.draw.bind(st), L = was.split(',');
  L.forEach((w, i) => JE[w](A[i % A.length])); st.draw = () => { L.forEach((w, i) => { const a = A[i % A.length]; if (Z[w] && !a.dead) a[Z[w]] = 6; }); alt(); }; }, [ort, was]);
for (let i = 0; i < +nach * 20; i++) await p.evaluate(() => window.__tick(50));
await p.evaluate(() => { document.querySelector('#hud').style.display = 'none'; const r = window.__spiel.stage.r; r.quality = 1; r.resize(); });
for (const l of nur === undefined ? [0, 1] : [+nur]) { await p.evaluate(l => { window.__spiel.stage.licht(960 + 250, 380, 1500, [1, .93, .85], 1.6 * l, .4); window.__tick(16); }, l); await p.screenshot({ path: out.replace(/\.jpg$/, l ? '_licht.jpg' : '.jpg'), type: 'jpeg', quality: 92 }); }
await b.close();
