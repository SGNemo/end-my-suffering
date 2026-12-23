/** Baut alles in eine einzige HTML-Datei: dist/index.html. Mit --serve zusätzlich ein kleiner Server. */
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname, b64 = f => readFileSync(root + 'assets/' + f).toString('base64');
export async function make() {
  const bilder = Object.fromEntries(readdirSync(root + 'assets').filter(f => f.endsWith('.webp')).map(f => [f.slice(0, -5), 'data:image/webp;base64,' + b64(f)]));
  const r = await build({ entryPoints: [root + 'src/game/main.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', minify: true, legalComments: 'none', define: { __BILDER__: 'globalThis.__B', __HELD__: 'globalThis.__H' } });
  const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const css = `@font-face{font-family:Pixel;src:url(data:font/ttf;base64,${b64('pixel.ttf')})}@font-face{font-family:'Grenze Gotisch';src:url(data:font/ttf;base64,${b64('gg.ttf')});font-weight:100 900}@font-face{font-family:Grenze;src:url(data:font/ttf;base64,${b64('gr.ttf')});font-weight:100 900}\n` + readFileSync(root + 'web/style.css', 'utf8');
  const html = readFileSync(root + 'web/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => `globalThis.__B=${JSON.stringify(bilder)};globalThis.__H="${b64('held.glb')}";\n${js}`);
  const lizenz = `\n<!--\n${readFileSync(root + 'LIZENZEN.md', 'utf8').replaceAll('--', '')}\n-->\n`; mkdirSync(root + 'dist', { recursive: true }); writeFileSync(root + 'dist/index.html', html + lizenz); console.log('dist/index.html', (html.length / 1e6).toFixed(1), 'MB');
}
await make();
// Spielbare Datei ganz oben im Ordner, für den Doppelklick.
if (process.argv.includes('--release')) writeFileSync(root + 'Spiel starten.html', readFileSync(root + 'dist/index.html'));
if (process.argv.includes('--serve')) createServer(async (q, s) => { await make(); s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(readFileSync(root + 'dist/index.html')); }).listen(5173, () => console.log('http://localhost:5173'));
