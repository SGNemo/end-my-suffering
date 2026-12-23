/** Kampfgeräusche als WAV: node tools/klang.ts <ordner>
 *  Tonspur zu einer Aufnahme von film.mjs: node tools/klang.ts mix <ton.json> <ziel.wav> <sekunden> */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fassungen } from '../src/game/aufnahmen.ts';
import { KLANG, SR, baue, raum } from '../src/game/klang.ts';
function wav(datei: string, k: Float32Array[]): void {
  const n = k[0]!.length, c = k.length, b = Buffer.alloc(44 + n * c * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2 * c, 28); b.writeUInt16LE(2 * c, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, k[j]![i]!)) * 32767), 44 + (i * c + j) * 2); writeFileSync(datei, b);
}
const [a0 = 'klang', a1, a2, a3] = process.argv.slice(2);
if (a0 === 'mix') {
  /** Aufnahmen aus dem Blatt des Bosses, Name `blatt.ton`. */
  const blatt = new Map<string, Float32Array>(), aufnahme = (n: string, i: number): Float32Array | null => { const F = fassungen(n); if (!F) return null; const b = n.split('.')[0]!; if (!blatt.has(b)) { const d = execFileSync('ffmpeg', ['-v', 'error', '-i', new URL(`../assets/ton_${b}.mp3`, import.meta.url).pathname, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e9 }); blatt.set(b, new Float32Array(new Uint8Array(d).buffer)); } const [ab, lang] = F[i]!; return blatt.get(b)!.slice(Math.round(ab * SR), Math.round((ab + lang) * SR)); };
  type Ton = { ab?: number; n: string; i: number; t: number; g: number; r: number; pan: number; nass: number };
  const L = JSON.parse(readFileSync(a1!, 'utf8')) as Ton[], n = Math.ceil(+a3! * SR), aus = [new Float32Array(n), new Float32Array(n)], hall = [new Float32Array(n), new Float32Array(n)], cache = new Map<string, Float32Array>();
  for (const [m, k] of L.entries()) { const ende = L.slice(m + 1).find(o => o.n === k.n)?.t ?? 1e9, key = k.n + k.i, b = cache.get(key) ?? aufnahme(k.n, k.i) ?? baue(k.n, k.i); cache.set(key, b); const w = (k.pan + 1) * Math.PI / 4, lr = [Math.cos(w), Math.sin(w)]; for (let i = Math.max(0, Math.round(k.t * SR)); i < n; i++) { const q = ((i - k.t * SR) + (k.ab ?? 0) * SR) * k.r, j = Math.floor(q); if (j < 0) continue; if (j + 1 >= b.length) break; const x = (b[j]! + (b[j + 1]! - b[j]!) * (q - j)) * k.g * Math.exp(-Math.max(0, i / SR - ende - .02) / .07); for (const c of [0, 1]) { aus[c]![i]! += x * lr[c]!; hall[c]![i]! += x * lr[c]! * k.nass; } } }
  // Hall sparsam: jeder achte Wert der Antwort genügt für den Höreindruck einer Vorschau
  raum().forEach((r, c) => { const h = hall[c]!, z = aus[c]!; let e = 0; for (const x of r) e += x * x; const v = 1 / Math.sqrt(e); for (let j = 0; j < r.length; j += 29) { const f = r[j]! * v * 2.6; for (let i = j; i < n; i++) z[i]! += h[i - j]! * f; } });
  // Begrenzer
  let hub = 1; for (let i = 0; i < n; i++) { const m = Math.max(Math.abs(aus[0]![i]!), Math.abs(aus[1]![i]!)) * .8, z = m > .8 ? .8 / m : 1; hub = z < hub ? z : hub + (z - hub) * .0002; aus[0]![i]! *= .8 * hub; aus[1]![i]! *= .8 * hub; } wav(a2!, aus); console.log(L.length, 'Klänge gemischt');
} else {
  mkdirSync(a0, { recursive: true }); let ges = 0; for (const [n, k] of Object.entries(KLANG)) for (let i = 0; i < k.n; i++) {
    const t0 = performance.now(), a = baue(n, i), ms = performance.now() - t0; ges += ms; wav(`${a0}/${n}${i + 1}.wav`, [a]);
    let q = 0, sch = false; for (const x of a) { if (!Number.isFinite(x)) sch = true; q += x * x; }
    if (!i || sch) console.log(n.padEnd(11), (a.length / SR).toFixed(2) + ' s', 'Lautheit ' + Math.sqrt(q / a.length).toFixed(3), ms.toFixed(0) + ' ms', sch ? 'FEHLERHAFT' : '');
  } console.log('zusammen', ges.toFixed(0), 'ms');
}
