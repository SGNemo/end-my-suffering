/** Baut das Spiel nach dist/: index.html mit Programm und Schrift, daneben spieldaten/ mit allen großen Dateien aus assets/.
 *  Jede Datei wird ein kleines Skript mit eingebetteten Daten, denn nur Skripte lassen sich ohne Server (Doppelklick) und im Demo-Link nachladen.
 *  Eine neue Datei in assets/ (webp, glb, mp3, ogg, wav) ist ohne weiteres Zutun dabei. Mit --serve zusätzlich ein kleiner Server.
 *  --demo baut nach dist-demo/ für den Demo-Link: gleiches Spiel, nur die Musik als Opus mit 60 kbit/s statt MP3 mit 128 (klingt fast gleich gut, braucht ffmpeg mit libopus; der Name bleibt, decodeAudioData erkennt das Format selbst), weil der Link höchstens 256 MiB und 512 Dateien fasst. */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { paketVon } from '../src/game/pakete.ts';
const root = fileURLToPath(new URL('..', import.meta.url)), DEMO = process.argv.includes('--demo'), aus = root + (DEMO ? 'dist-demo/' : 'dist/'), klein = f => execFileSync('ffmpeg', ['-v', 'error', '-i', root + 'assets/' + f, '-vn', '-c:a', 'libopus', '-b:a', '60k', '-flags', '+bitexact', '-fflags', '+bitexact', '-f', 'ogg', 'pipe:1'], { maxBuffer: 1e8 }), b64 = f => (DEMO && /^musik_.*mp3$/.test(f) ? klein(f) : readFileSync(root + 'assets/' + f)).toString('base64'), KLEIN = 125_000 /* Kleine Dateien liegen zusammen: Der Demo-Link fasst höchstens 512 Dateien */, SPAETER = /^(musik|ton)_/, MB = n => (n / 1e6).toFixed(1) + ' MB';
export async function make() {
  const namen = readdirSync(root + 'assets').filter(f => /\.(webp|glb|mp3|ogg|wav)$/.test(f) && !/^boden_/.test(f) /* alte Böden: jeder Ort ist jetzt eine gerechnete Szene (platz_), sie blieben ungenutzt */).sort(), teile = new Map(), pakete = {};
  for (const f of namen) { const p = paketVon(f), teil = statSync(root + 'assets/' + f).size < KLEIN && !SPAETER.test(f) ? (p ? `klein_${p}.js` : 'klein.js') : f.replaceAll('.', '_') + '.js'; if (p) (pakete[p] ??= new Set()).add(teil); teile.set(teil, (teile.get(teil) ?? '') + `__D[${JSON.stringify(f)}]="${b64(f)}";
`); }
  const ziel = aus + 'spieldaten/'; rmSync(ziel, { recursive: true, force: true }); mkdirSync(ziel, { recursive: true }); let summe = 0;
  for (const [t, inhalt] of teile) { writeFileSync(ziel + t, inhalt); summe += inhalt.length; }
  const r = await build({ entryPoints: [root + 'src/game/main.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', minify: !process.env.KLAR, legalComments: 'none', define: { __DATEIEN__: 'globalThis.__D' } });
  const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const css = `@font-face{font-family:Pixel;src:url(data:font/ttf;base64,${b64('pixel.ttf')})}@font-face{font-family:'Grenze Gotisch';src:url(data:font/ttf;base64,${b64('gg.ttf')});font-weight:100 900}@font-face{font-family:Grenze;src:url(data:font/ttf;base64,${b64('gr.ttf')});font-weight:100 900}\n` + readFileSync(root + 'web/style.css', 'utf8') + ['Caveat', 'Cinzel', 'Fell', 'Rye', 'Rund', 'Schreib'].map(n => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${b64(`schrift_${n.toLowerCase()}.woff2`)})}\n`).join('') + readFileSync(root + 'web/szenen.css', 'utf8');
  // Musik, Aufnahmen und die Bilder späterer Etappen (pakete.ts) lädt das Spiel erst, wenn sie gebraucht werden, alles andere beim Start
  const spaet = new Set([...teile.keys()].filter(t => SPAETER.test(t)).concat(...Object.values(pakete).map(p => [...p]))), sofort = [...teile.keys()].filter(t => !spaet.has(t)), spaeter = [...spaet].reduce((n, t) => n + teile.get(t).length, 0);
  const lader = `<script>globalThis.__D={};globalThis.__P=${JSON.stringify(Object.fromEntries(Object.entries(pakete).map(([p, t]) => [p, [...t]])))};globalThis.__N=0;function __L(){document.querySelector('#lade i').style.width=++__N/${sofort.length}*80+'%'}function __F(){globalThis.__FEHLT=1}</script>\n` + sofort.map(t => `<script src="spieldaten/${t}" onload="__L()" onerror="__F()"></script>`).join('\n');
  const html = readFileSync(root + 'web/index.html', 'utf8').replace('/*CSS*/', () => css).replace('<!--DATEN-->', () => lader).replace('/*JS*/', () => js);
  const lizenz = `\n<!--\n${readFileSync(root + 'LIZENZEN.md', 'utf8').replaceAll('--', '')}\n-->\n`; writeFileSync(aus + 'index.html', html + lizenz);
  if (teile.size > 480) console.warn('ACHTUNG: über 480 Dateien, der Demo-Link fasst 512. KLEIN in tools/build.mjs höher setzen.');
  if (DEMO && summe + html.length > 262e6) console.warn('ACHTUNG: über 262 MB, der Demo-Link fasst 268,4 MB (256 MiB).');
  console.log(DEMO ? 'dist-demo/index.html' : 'dist/index.html', MB(html.length), '+ spieldaten', MB(summe), `in ${teile.size} Dateien, davon beim Start ${MB(summe - spaeter)}`);
}
await make();
// Spielbare Datei ganz oben im Ordner, für den Doppelklick.
if (process.argv.includes('--release')) { writeFileSync(root + 'Spiel starten.html', readFileSync(root + 'dist/index.html')); rmSync(root + 'spieldaten', { recursive: true, force: true }); cpSync(root + 'dist/spieldaten', root + 'spieldaten', { recursive: true }); }
if (process.argv.includes('--serve')) createServer(async (q, s) => { const d = /^\/spieldaten\/[\w-]+\.js$/.exec(q.url); if (d) { const f = root + 'dist' + d[0]; if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'text/javascript'); return s.end(readFileSync(f)); } await make(); s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(readFileSync(root + 'dist/index.html')); }).listen(5173, () => console.log('http://localhost:5173'));
