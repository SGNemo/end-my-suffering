/** Film eines Bildschirms zwischen den Kämpfen, Bild für Bild mit eigener Uhr, also unabhängig von der Rechnerleistung:
 *  node tools/menuefilm.mjs <ordner> <szene> <sekunden> [handlung,…] [bilder/s] [auflösung]
 *  Szenen wie in menues.mjs. Handlung: `1.5:klick:.opt:2` klickt nach 1,5 s auf das dritte `.opt`, `:maus:` zeigt nur darauf, `:menue:sieg` wechselt den Bildschirm.
 *  AKT, SAAT und HELD wie in menues.mjs, RUHIG=1 zeigt den ruhigen Modus, NUR=0,12,40 schreibt nur diese Bilder, SEITE=<anderer bau> zeigt einen älteren Stand. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out = 'film', szene = 'karte', dur = '4', tun = '', fps = '24', q = '.35'] = process.argv.slice(2), env = process.env, root = new URL('..', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const NUR = env.NUR?.split(',').map(Number), plan = tun ? tun.split(',').map(x => { const [t, was, wo, n = '0'] = x.split(':'); return { t: +t, was, wo, n: +n }; }) : [];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window), jetzt = performance.now.bind(performance), warte = window.setTimeout.bind(window); let frei = true, T = 0, Q = [], W = [], nr = 0; const alt = new WeakMap();
  performance.now = () => frei ? jetzt() : T; window.requestAnimationFrame = f => frei ? raf(f) : Q.push(f);
  window.setTimeout = (f, ms = 0, ...a) => frei || ms < 20 || typeof f !== 'function' ? warte(f, ms, ...a) : (W.push({ t: T + ms, f, a, nr: ++nr + 1e7 }), nr + 1e7); const klar = window.clearTimeout.bind(window); window.clearTimeout = n => { if (n > 1e7) W = W.filter(w => w.nr !== n); else klar(n); };
  const halte = () => { for (const a of document.getAnimations()) if (!alt.has(a)) { a.pause(); alt.set(a, T); } };
  window.__halt = () => { T = jetzt(); frei = false; halte(); };
  window.__tick = ms => { T += ms; const q = Q; Q = []; for (const f of q) f(T); const w = W.filter(x => x.t <= T); W = W.filter(x => x.t > T); for (const x of w) x.f(...x.a); for (const a of document.getAnimations()) { if (!alt.has(a)) { a.pause(); alt.set(a, T); continue; } const e = a.effect?.getComputedTiming().endTime ?? 0, n = (a.currentTime ?? 0) + ms; if (n >= e && e !== Infinity) a.finish(); else a.currentTime = n; } halte(); };
});
await p.goto('file://' + (env.SEITE ?? root + 'dist') + '/index.html#alles'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd' || window.__spiel?.dbg.errors.length, null, { timeout: 90000 });
await p.evaluate(([v, ruhig]) => { const s = window.__spiel; s.save.set.quality = 'hoch'; s.save.set.calm = ruhig; s.stage.r.quality = v; s.stage.r.resize(); }, [+q, !!env.RUHIG]); if (env.HELD) await p.evaluate(h => window.__spiel.held(h), env.HELD);
const zeige = async n => { await p.evaluate(([n, akt, saat]) => window.__spiel.menue(n, akt, saat), [n, +(env.AKT ?? 0), +(env.SAAT ?? 5)]); }; await zeige(szene); await p.waitForFunction(() => document.querySelector('.screen:not(.weg)')); await p.evaluate(() => window.__halt());
let i = 0; for (; i < +dur * +fps; i++) {
  for (const h of plan.filter(h => !h.da && h.t <= i / +fps)) { h.da = true; if (h.was === 'menue') { await zeige(h.wo); continue; } const o = await p.evaluate(([w, n]) => { const e = [...document.querySelectorAll(w)].filter(e => !e.closest('.weg'))[n], r = e?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }, [h.wo, h.n]); if (!o) { console.log('fehlt', h.wo); continue; } await p.mouse.move(...o); if (h.was === 'klick') { await p.mouse.down(); await p.mouse.up(); } }
  await p.evaluate(ms => window.__tick(ms), 1000 / +fps); await p.evaluate(() => new Promise(r => setTimeout(r, 0))); if (NUR && !NUR.includes(i)) continue;
  writeFileSync(`${out}/${String(i).padStart(4, '0')}.jpg`, await p.screenshot({ type: 'jpeg', quality: 88, animations: 'allow' }));
}
console.log(JSON.stringify(await p.evaluate(() => window.__spiel.dbg.errors))); await b.close();
