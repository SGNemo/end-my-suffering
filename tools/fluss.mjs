/** Spielt ganze Kämpfe ohne Bild durch und misst, wie rund sie laufen: node tools/fluss.mjs [tempo 1|2|4] [build,…|alle] [boss,…|klein]
 *  Zeigt je Kampf Dauer, Schläge, Ketten, wie oft und welche Impact-Bilder kamen, den größten Abstand dazwischen und wie lange am Stück nichts passiert.
 *  SEITE=<ordner mit altem bau> misst einen anderen Stand. VERLAUF=1 zeigt jede Kette (Ende) und jedes Bild mit Zeit. Mit WARUM=1 steht dabei, woran die übrigen schweren Treffer scheiterten. */
import { createRequire } from 'node:module';
import { BUILDS, BUILD_IDS } from '../src/core/builds.ts';
import { BOSSE } from '../src/core/map.ts';
import { B as B_ZAHL, CARDS, STUFEN } from '../src/core/data.ts';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname;
const [tempo = '1', wer = 'alle', gegen = 'klein'] = process.argv.slice(2), ids = wer === 'alle' ? BUILD_IDS : wer.split(',');
const lauf = async (id, j) => { const i = BUILD_IDS.indexOf(id), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => console.log('FEHLER', id, e.message));
  await p.addInitScript(n => { const G = WebGL2RenderingContext.prototype; for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'readPixels', 'bufferData', 'bufferSubData', 'clear', 'copyTexSubImage2D', 'blitFramebuffer']) G[k] = () => {}; let q = [], t = 0; window.requestAnimationFrame = f => q.push(f); window.__tick = ms => { t += ms; const a = q; q = []; for (const f of a) f(t); }; performance.now = () => t; let x = n; Math.random = () => { x = x * 48271 % 2147483647; return x / 2147483647; }; }, 7 + i);
  await p.goto('file://' + (process.env.SEITE ?? root + 'dist') + '/index.html#alles'); await p.waitForFunction(() => window.__spiel?.dbg.state === 'herd', null, { timeout: 120000, polling: 100 });
  const B = BUILDS[id], ziele = gegen === 'klein' ? [Object.keys(BOSSE)[i * 5 % 22]] : gegen.split(',');
  for (const z of ziele) {
    const E = BOSSE[z], klein = gegen === 'klein', f = klein ? E.fights[Math.min(3, E.fights.length - 1)] : null, enemies = klein ? (Array.isArray(f[0]) ? f[0] : f.enemies ?? f) : E.boss;
    const cards = klein ? B.karten.filter(c => STUFEN[CARDS[c].stufe].rang < 2).slice(0, 4) : B.karten.slice(0, 7);
    const R = await p.evaluate(async ([K, tempo, ort, held]) => {
      const S = window.__spiel, st = S.stage; S.held(held); S.save.set.speed = tempo; S.save.set.calm = false; st.calm = tempo >= 4;
       for (const k of ['end', 'heroPic', 'sprite', 'wurf', 'weich']) if (st.r[k]) st.r[k] = () => {}; st.held.male = () => st.held.leinwand; st.r.quality = .1; st.r.resize();
      S.startFight(K); for (let i = 0; i < 400 && !S.fight; i++) { window.__tick(33); await new Promise(r => setTimeout(r, 5)); } const f = S.fight; await f.bild?.lade?.(st);
      const L = { schlag: 0, ketten: 0, lang: 0, bilder: [], nein: {}, verlauf: [], still: 0, stillMax: 0, namen: {} }, von = performance.now(); let e = null, letzt = von;
      Object.defineProperty(st, 'einschlag', { configurable: true, get: () => e, set: v => { e = v; if (v) L.bilder.push([(performance.now() - von) / 1000, v.linien ? 'groß' : 'schwer', Math.round(v.dur)]); } });
      const dv = st.darfVoll.bind(st); st.darfVoll = x => { const t = performance.now(), w = st.finaleBei > st.t + .001 && st.finaleBei - st.t < .7 ? 'vor Finale' : t - st.vollT < 950 ? 'zu dicht' : 'Blitzschutz', ok = dv(x); if (!ok) L.nein[w] = (L.nein[w] ?? 0) + 1; return ok; };
      const show = f.show.bind(f); f.show = async imp => { if (imp.steps.some(s => s.by !== 'gegner')) { L.ketten++; if (imp.steps.length >= 5) L.lang++; } for (const s of imp.steps) { L.schlag++; const n = s.kind + (s.krit ? '!' : ''); L.namen[n] = (L.namen[n] ?? 0) + 1; } L.still = Math.max(L.still, performance.now() - letzt); L.stillMax += Math.max(0, performance.now() - letzt - 1000); await show(imp); letzt = performance.now(); L.verlauf.push([((letzt - von) / 1000).toFixed(1), imp.steps.map(s => s.kind + (s.krit ? '!' : '') + (s.zuend ? '*' : '') + (s.hits.some(h => h.dmg) ? '' : '-')).join(' ')]); };
      for (let i = 0; i < 5000 && !f.ended; i++) { window.__tick(50); if (i % 2) await null; await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
      return { ...L, calm: st.calm, tempoSt: st.tempo, dauer: (performance.now() - von) / 1000, over: f.c.over, fehler: S.dbg.errors };
    }, [{ cards, troops: B.gefaehrten.slice(0, klein ? 2 : 3), enemies, tier: klein ? 6 : Math.min(B_ZAHL.tierHp.length - 1, 10 + 9 * E.stufe), ...(klein ? {} : { chef: z }), seed: 11 + i }, +tempo, E.ort, ['prinz', 'grab', 'russ'][i % 3]]);
    const T = R.bilder.map(x => x[0]), abst = T.map((t, i) => t - (T[i - 1] ?? 0)).concat(R.dauer - (T.at(-1) ?? 0)), n = k => R.bilder.filter(x => x[1] === k).length;
    if (process.env.VERLAUF) console.log([...R.verlauf.map(x => [+x[0], x[1]]), ...R.bilder.map(x => [x[0], `      >>> ${x[1]} ${x[2]}`])].sort((a, b) => a[0] - b[0]).map(x => x[0].toFixed(1).padStart(6) + ' ' + x[1]).join('\n'));
    console.log(id.padEnd(11), z.padEnd(11), `${R.dauer.toFixed(0)} s`.padStart(6), R.over?.padEnd(10), `Glieder ${R.schlag}, Ketten ${R.ketten} (${R.lang} lang) | Bilder ${n('groß')} groß ${n('schwer')} schwer = ${(60 * T.length / R.dauer).toFixed(1)} je Minute, stehen ${(R.bilder.reduce((a, x) => a + x[2], 0) * .06 / R.dauer).toFixed(1)} s je Minute, längste Lücke ${Math.max(...abst).toFixed(0)} s | Stille höchstens ${(R.still / 1000).toFixed(1)} s, zusammen ${(R.stillMax / 1000).toFixed(0)} s`, process.env.WARUM ? JSON.stringify([R.nein, R.namen, R.calm, R.tempoSt]) : '', R.fehler.length ? JSON.stringify(R.fehler) : '');
  }
  await b.close();
};
const Q = ids.map((id, i) => [id, i]); await Promise.all([0, 1, 2].map(async () => { while (Q.length) await lauf(...Q.shift()); }));
