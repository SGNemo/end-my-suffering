/** Startet das fertige Programm wie ein Spieler, startet einen Run, wählt Held und Karte, wartet auf die Map, lädt neu und spielt den gespeicherten Run weiter.
 *  Danach geht es in den ersten Kampf. Misst mit, wie lange jeder Schritt dauert, wann das Bild stockt und wie lange Grafikprogramme brauchen.
 *  GRAFIK=d3d11-warp rechnet wie auf einem echten Windows-PC (Direct3D), nur ohne Grafikkarte.
 *  node exe/probe.mjs <programm> <bilderordner> [weitere startwerte]. Endet mit Fehler, wenn etwas davon nicht geht. */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [programm, ordner, ...mehr] = process.argv.slice(2), PORT = 9333, warte = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(ordner, { recursive: true });
const p = spawn(programm, [`--remote-debugging-port=${PORT}`, '--use-gl=angle', `--use-angle=${process.env.GRAFIK ?? 'swiftshader'}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...mehr], { stdio: 'inherit' });
let ws, nr = 0; const offen = new Map(), fehler = [];
const ruf = (method, params = {}) => new Promise((gut, schlecht) => { offen.set(++nr, [gut, schlecht]); ws.send(JSON.stringify({ id: nr, method, params })); });
const js = async expression => { const r = await ruf('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
async function bis(name, ausdruck, sek = 120) { const ab = Date.now(), ende = ab + sek * 1000; while (Date.now() < ende) { if (await js(ausdruck)) { const m = await js('window.__mess ? window.__mess() : ""'); console.log(`ok: ${name} nach ${((Date.now() - ab) / 1000).toFixed(1)} s ${m}`); return; } await warte(300); } throw Error(`Nicht erreicht: ${name}, Zustand ${await js(STAND)}`); }
const bild = async name => { const r = await ruf('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); writeFileSync(`${ordner}/${name}.jpg`, Buffer.from(r.data, 'base64')); };
const STAND = `JSON.stringify({ zustand: window.__spiel?.dbg.state, fehler: window.__spiel?.dbg.errors, titel: document.querySelector('.screen:not(.weg) h2')?.textContent })`;
const titel = t => `!!document.querySelector('.screen:not(.weg) h2')?.textContent.includes(${JSON.stringify(t)})`;
const druecke = async (auswahl, text = '') => { // echter Mausklick auf die Mitte
  const o = await js(`(() => { const e = [...document.querySelectorAll(${JSON.stringify('.screen:not(.weg) ' + auswahl)})].find(e => !e.disabled && e.textContent.includes(${JSON.stringify(text)})); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  if (!o) throw Error(`Knopf fehlt: ${auswahl} ${text}, Zustand ${await js(STAND)}`); console.log('klick:', auswahl, text);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await ruf('Input.dispatchMouseEvent', { type, x: o[0], y: o[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
};
// Läuft vor dem Spiel: Stockungen über 200 ms und die Zeit für Grafikprogramme seit der letzten Abfrage
const MESSEN = `(() => { let lang = [], gl = 0, zahl = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 200) lang.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] });
  for (const n of ['compileShader', 'linkProgram', 'getShaderParameter', 'getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog']) { const f = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { gl += performance.now() - t; if (n === 'linkProgram') zahl++; } }; }
  window.__mess = () => { const s = '(Stockungen ms: ' + (lang.join(', ') || 'keine') + '; ' + zahl + ' Grafikprogramme in ' + Math.round(gl) + ' ms)'; lang = []; gl = 0; zahl = 0; return s; }; })()`;
let code = 1;
try {
  let seite; for (let i = 0; i < 120 && !seite; i++) { await warte(500); seite = await fetch(`http://127.0.0.1:${PORT}/json`).then(r => r.json()).then(l => l.find(s => s.type === 'page' && s.url.startsWith('file:')), () => null); }
  if (!seite) throw Error('Kein Fenster gefunden');
  ws = new WebSocket(seite.webSocketDebuggerUrl); await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const [g, s] = offen.get(d.id); offen.delete(d.id); d.error ? s(Error(d.error.message)) : g(d.result); } else if (d.method === 'Runtime.exceptionThrown') fehler.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); };
  await ruf('Runtime.enable'); await ruf('Page.enable');
  await ruf('Page.addScriptToEvaluateOnNewDocument', { source: MESSEN }); await ruf('Page.reload'); await warte(500);
  const menue = async () => { await bis('Hauptmenü', `window.__spiel?.dbg.state === 'herd' && !!document.querySelector('.screen:not(.weg) .opt')`, 240); await js(`window.__spiel.save.set.quality = 'hoch', window.__spiel.stage.r.quality = .2, window.__spiel.stage.r.resize(), 1`); await warte(1500); };
  await menue(); await bild('1-menue');
  await druecke('.opt', 'Run starten'); await bis('Heldenauswahl', `(document.querySelector('.erzaehlt:not(.weg) .lassen')?.click(), ${titel('Wer zieht los')})`); await warte(1500); await bild('2-held');
  await druecke('.held'); await druecke('.opt', 'Losziehen'); await bis('Erste Karte', `(document.querySelector('#auftritt:not([hidden])')?.click(), ${titel('Womit beginnt')})`); await warte(1500); await bild('3-karte');
  await druecke('.opt.card, .card'); await bis('Erster Gefährte', titel('Wer zieht mit')); await warte(1500);
  await druecke('.opt.card, .card'); await bis('Map', `(document.querySelector('.akttitel:not(.weg) .blaettern')?.click(), !!window.__spiel.save.run) && !!document.querySelector('.screen:not(.weg) .feld.opt.kampf')`, 240); await warte(4000); await bild('4-map');
  await js('setTimeout(() => location.reload(), 50), 1'); await warte(1500); await menue(); await bild('5-menue-mit-run');
  await druecke('.opt', 'Weiterspielen'); await bis('Map nach dem Weiterspielen', `!!window.__spiel.run && !!document.querySelector('.screen:not(.weg) .feld.opt.kampf')`, 240); await warte(6000); await bild('6-weiter');
  console.log('Karte:', await js(`(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); })()`));
  await druecke('.feld.opt.kampf'); await bis('Erster Kampf', `window.__spiel.dbg.state === 'kampf' && !!window.__spiel.fight`); await warte(5000); await bild('7-kampf'); console.log('im Kampf', await js('window.__mess()'));
  const eigene = await js('window.__spiel.dbg.errors'); if (fehler.length || eigene.length) throw Error('Fehler im Spiel: ' + [...fehler, ...eigene].join('\n')); code = 0; console.log('Alles gut');
} catch (e) { console.error(e.message); try { await bild('fehler'); } catch { /* kein Fenster */ } }
p.kill(); await warte(500); process.exit(code);
