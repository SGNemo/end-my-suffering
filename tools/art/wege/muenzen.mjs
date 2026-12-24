/** Zeichnet die fünf Zeichen der Wegkarte als Masken: node muenzen.mjs <ordner>. Danach macht muenzen.py daraus geschmiedete Münzen. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), out = process.argv[2]; mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage(), font = readFileSync(new URL('../../../assets/gg.ttf', import.meta.url)).toString('base64');
await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/ttf;base64,${font});font-weight:100 900}</style><p style="font:700 20px G">?</p>`); await p.evaluate(() => document.fonts.ready);
for (const k of ['kampf', 'besonders', 'ereignis', 'shop', 'feuer', 'boss']) {
  const d = await p.evaluate(k => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.scale(6.1, 6.1); const T = '#000'; g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    if (k === 'kampf') for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.rotate(.72); g.strokeStyle = T; g.lineWidth = 11; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 22); g.stroke(); g.beginPath(); g.moveTo(0, -33); g.lineTo(4.8, -24); g.lineTo(3.8, 10); g.lineTo(-3.8, 10); g.lineTo(-4.8, -24); g.fill(); g.fillRect(-11, 10, 22, 4.5); g.fillRect(-2.8, 13, 5.6, 12); g.beginPath(); g.arc(0, 27, 4.4, 0, 7); g.fill(); g.restore(); }
    else if (k === 'besonders' || k === 'boss') { g.translate(0, 3); g.beginPath(); g.moveTo(-15, -8); g.quadraticCurveTo(-31, -11, -28, -31); g.quadraticCurveTo(-19, -20, -8, -20); g.lineTo(8, -20); g.quadraticCurveTo(19, -20, 28, -31); g.quadraticCurveTo(31, -11, 15, -8); g.fill(); g.beginPath(); g.arc(0, -3, 19, Math.PI * .85, Math.PI * 2.15); g.lineTo(11, 13); g.lineTo(11, 24); g.lineTo(-11, 24); g.lineTo(-11, 13); g.fill(); g.fillStyle = T; for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * 8, -1, 5.4, 6, s * .3, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 6); g.lineTo(3.4, 13); g.lineTo(-3.4, 13); g.fill(); for (const x of [-5.5, 0, 5.5]) g.fillRect(x - .9, 17, 1.8, 8); }
    else if (k === 'ereignis') { g.font = '700 72px G'; g.textAlign = 'center'; g.fillText('?', 0, 23); }
    else if (k === 'shop') { g.beginPath(); g.moveTo(-15, -27); g.quadraticCurveTo(-7, -29, 0, -24); g.quadraticCurveTo(7, -29, 15, -27); g.bezierCurveTo(28, -23, 24, -4, 18, 5); g.bezierCurveTo(16, 14, 16, 28, 10, 28); g.bezierCurveTo(4, 28, 7, 8, 0, 8); g.bezierCurveTo(-7, 8, -4, 28, -10, 28); g.bezierCurveTo(-16, 28, -16, 14, -18, 5); g.bezierCurveTo(-24, -4, -28, -23, -15, -27); g.fill(); }
    else { g.beginPath(); g.moveTo(2, -33); g.bezierCurveTo(5, -15, 25, -8, 19, 11); g.quadraticCurveTo(13, 26, 0, 26); g.quadraticCurveTo(-14, 26, -19, 10); g.bezierCurveTo(-23, -5, -9, -9, -9, -20); g.quadraticCurveTo(-3, -15, -2, -9); g.quadraticCurveTo(5, -18, 2, -33); g.fill(); g.fillStyle = T; g.beginPath(); g.moveTo(1, -4); g.bezierCurveTo(3, 4, 11, 7, 8, 16); g.quadraticCurveTo(0, 24, -8, 16); g.bezierCurveTo(-10, 7, -1, 4, 1, -4); g.fill(); }
    return c.toDataURL().split(',')[1];
  }, k); writeFileSync(`${out}/${k}.png`, Buffer.from(d, 'base64'));
}
await b.close();
