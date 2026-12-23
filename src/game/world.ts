/** Kampfplatz: Wald und Moor. Baeume im Wind, Gras, Nebel, Augen im Dunkeln, Kraehen, pendelnde Laternen. Bleibt schwarz, bis Licht faellt. */
import { SCHATTENWERTE } from './schatten.ts';
import type { Atlas, Renderer, V3 } from './gl.ts';
import { K } from './shaders.ts';

export type Ort = 'wald' | 'moor';
/** Anordnung hinter und vor den Figuren. f Bild, x/y Ort auf dem Boden, s Groesse, w Wind, d Helligkeit. */
interface Ding { f: string; x: number; y: number; s: number; flip: number; w: number; d: number; }
type W2S = (x: number, y: number, z?: number) => [number, number];
interface Kraehe { x: number; y: number; z: number; flip: number; weg: number; ruhe: number; }
interface Auge { x: number; y: number; g: number; o: number; c: V3; zu: number; }

/** Fester Zufall, damit jeder Ort immer gleich aussieht. */
function wuerfel(n: number): () => number { let a = n; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
const D = (f: string, x: number, y: number, s = 1, flip = 1, w = 0, d = 1): Ding => ({ f, x, y, s, flip, w, d });
const frei = (x: number, y: number) => (x / 11.4) ** 2 + ((y + .5) / 4.6) ** 2 > 1.05;

function bauen(ort: Ort): Ding[][] {
  const R = wuerfel(ort === 'wald' ? 7 : 23), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], moor = ort === 'moor', baeume = ['baum0', 'baum1', 'baum2', 'baum3'], tannen = ['tanne0', 'tanne1', 'tanne2'];
  const pick = (a: string[]) => a[Math.floor(R() * a.length)]!;
  // Hintere Reihen
  for (let i = 0; i < 13; i++) L[0]!.push(D(!moor && i % 3 ? pick(tannen) : pick(baeume), -15.5 + 2.58 * i + r(-.5, .5), r(12, 15.5), r(.72, .92), R() < .5 ? 1 : -1, i % 3 ? 7 : 9, .42));
  for (let i = 0; i < 9; i++) { const x = -15 + 3.7 * i + r(-.7, .7); L[1]!.push(D(moor ? pick(baeume) : i % 2 ? pick(tannen) : pick(baeume), x, r(9.2, 11.2), r(.82, 1.0) * (Math.abs(x) < 6 ? .82 : 1), R() < .5 ? 1 : -1, 9, .7)); }
  // Markante Stellen
  L[2]!.push(D('karren', -11.2, 5.5), D('feuerstelle', -10.2, 2.6), D('pfahl', -6.6, 5.3));
  if (moor) L[2]!.push(D('bogen', 9.6, 6.2, 1.12), D('baum3', 13.2, 4.6, 1, -1, 7), D('baum2', -14.8, 6.8, .9, 1, 8), D('grab1', 5.2, 6.6), D('grab2', 12.0, 3.4, .9), D('stein0', -2.6, 7.6, 1.1));
  else L[2]!.push(D('baum2', 12.6, 5.6, 1, -1, 8), D('baum1', -14.6, 7.4, 1, 1, 8), D('grab0', 7.0, 6.3), D('grab1', 8.5, 6.8, 1.05), D('grab2', 9.9, 6.0), D('zaun0', 4.4, 7.0), D('zaun1', 1.7, 7.4, .95), D('stein0', -2.9, 7.0));
  for (let i = 0; i < 9; i++) { const x = r(-14, 14), y = r(6, 9.5); L[2]!.push(D(i % 2 ? 'strauch0' : 'strauch1', x, y, r(.8, 1.15), R() < .5 ? 1 : -1, 8, .8)); }
  for (let i = 0; i < 64; i++) {
    let x = r(-15, 15), y = r(-6.2, 9); if (!frei(x, y)) { if (i % 4) { x *= 1.1; y = y < 0 ? -r(4.7, 6.4) : r(4.2, 6); } else if (Math.abs(x) < 10) continue; }
    if (Math.abs(x + 10.6) < 3.2 && y > 1.2 && y < 5.6) y = r(6.4, 8);
    const f = i % 9 === 0 ? pick(['farn0', 'farn1']) : i % 13 === 5 ? pick(['pilze0', 'pilze1']) : moor && i % 3 === 0 ? pick(['schilf0', 'schilf1']) : i % 17 === 3 ? 'stein1' : pick(['gras0', 'gras1', 'gras2', 'gras3']);
    L[2]!.push(D(f, x, y, r(.8, 1.2), R() < .5 ? 1 : -1, f.startsWith('stein') || f.startsWith('pilz') ? 0 : f.startsWith('gras') ? 15 : f.startsWith('schilf') ? 13 : 6));
  }
  // Vorne nur Raender: niedrig, damit nichts die Figuren verdeckt
  for (let i = 0; i < 30; i++) { const x = -15 + i * 1.03 + r(-.4, .4), y = r(-9.6, -6.6); const f = i % 7 === 2 ? 'farn0' : i % 7 === 5 ? 'farn1' : moor && i % 4 === 1 ? pick(['schilf0', 'schilf1']) : i % 11 === 4 ? 'pilze0' : pick(['gras2', 'gras0', 'gras2']); L[3]!.push(D(f, x, y, r(1.1, 1.5), R() < .5 ? 1 : -1, f.startsWith('pilz') ? 0 : 16, .8)); }
  L[3]!.push(D(moor ? 'baum1' : 'tanne1', -14.6, -7.6, moor ? .72 : .82, 1, 9, .8), D(moor ? 'baum0' : 'tanne0', 14.8, -7.8, moor ? .66 : .74, -1, 9, .8), D('strauch0', -12.2, -7.4, 1.1, 1, 9), D('strauch1', 12.6, -7.0, 1.2, -1, 9));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}

export class World {
  ort: Ort = 'wald'; private lay: Record<Ort, Ding[][]>; private kr: Kraehe[] = []; private augen: Auge[] = []; private at: Atlas['f']; private p: W2S; stoss: [number, number, number, number][] = []; private blatt: { x: number; y: number; v: number; s: number; c: V3 }[];
  constructor(at: Atlas, p: W2S) {
    this.at = at.f; this.p = p; this.lay = { wald: bauen('wald'), moor: bauen('moor') }; this.setze('wald'); const R = wuerfel(3);
    this.blatt = Array.from({ length: 13 }, () => ({ x: R() * 2100, y: R() * 1000, v: 26 + 34 * R(), s: R() * 6.28, c: ([[.30, .20, .14], [.24, .16, .18], [.27, .25, .15]] as V3[])[Math.floor(R() * 3)]! }));
  }
  setze(o: Ort): void {
    this.ort = o; this.kr = (o === 'wald' ? [[8.5, 6.8, 1.24, -1], [4.95, 7.0, 1.0, -1], [-6.05, 5.3, 2.5, 1]] : [[5.2, 6.6, 1.24, -1], [10.9, 6.2, 2.65, -1], [-6.05, 5.3, 2.5, 1]]).map(([x, y, z, f]) => ({ x: x!, y: y!, z: z!, flip: f!, weg: -99, ruhe: Math.abs(x! * 1.7) % 5 }));
    const R = wuerfel(o === 'wald' ? 5 : 11); this.augen = Array.from({ length: 6 }, (_, i) => ({ x: 420 + 250 * i + 90 * R(), y: 150 + 90 * R(), g: .8 + .5 * R(), o: R() * 20, c: i % 3 ? [1, .62, .16] : [.62, 1, .30], zu: -99 }));
  }
  /** Druckwelle: Gras und Zweige weichen aus, Kraehen fliegen auf, Augen schliessen sich. */
  druck(x: number, y: number, kraft: number, t: number): void {
    this.stoss.push([x, y, t, kraft]); if (this.stoss.length > 3) this.stoss.shift();
    if (kraft >= .9) { for (const k of this.kr) { const [kx] = this.p(k.x, k.y, k.z); if (t - k.weg > 13 && (Math.abs(kx - x) < 420 || kraft > 1.4)) k.weg = t + Math.random() * .25; } for (const a of this.augen) a.zu = t; }
  }
  /** Fuellt die vier Tiefenebenen und die kleinen Lichter fuer dieses Bild. */
  draw(r: Renderer, t: number, dim: number, blitz: number): void {
    r.ort = this.ort; const L = this.lay[this.ort]; if (blitz > 1.6) for (const a of this.augen) a.zu = t;
    for (let i = 0; i < 4; i++) { const b = r.kul[i]!; b.length = 0; for (const d of L[i]!) { const f = this.at[d.f]!, [x, y] = this.p(d.x, d.y); b.push(x, y, f[0], f[1], f[2], f[3], f[4], f[5], d.s * d.flip, d.s, d.w * d.s, 0, d.d); } }
    r.stoss = this.stoss.filter(s => t - s[2] < 1.6).map(s => [s[0], s[1], t - s[2], s[3]]);
    const put = (n: number, name: string, x: number, y: number, s: number, flip: number, rot: number, d = 1) => { const f = this.at[name]!; r.kul[n]!.push(x, y, f[0], f[1], f[2], f[3], f[4], f[5], s * flip, s, 0, rot, d); };
    // Mond: kaltes Gegenlicht über den Gegnern, Gegenstück zum warmen Lager
    const M: V3 = this.ort === 'moor' ? [.44, .72, .80] : (SCHATTENWERTE.mondkante as unknown as V3); r.mond = [M[0] * .13, M[1] * .13, M[2] * .13]; r.lights.push({ x: 1450, y: 300, r: 1250, s: .62 * (1 - .5 * dim), c: M, fest: true });
    // Laterne am Pfahl im Lager
    const sw = .13 * Math.sin(t * 1.7) + .06 * Math.sin(t * 2.9 + 1) + this.stoss.reduce((a, s) => a + s[3] * .22 * Math.exp(-(t - s[2]) * 1.6) * Math.sin((t - s[2]) * 9), 0), [lx, ly] = this.p(-5.92, 5.3, 2.36), fl = 1 + .06 * Math.sin(t * 13) + .04 * Math.sin(t * 31); put(2, 'laterne', lx, ly, 1.15, 1, sw);
    const gx = lx - Math.sin(sw) * 30, gy = ly + Math.cos(sw) * 30; r.lights.push({ x: gx, y: gy, r: 300, s: .62 * fl * (1 - .4 * dim), c: [1, .62, .24] }); r.add.glow(gx, gy, 58, [1, .58, .2], .55 * fl);
    // Kraehen
    for (const k of this.kr) {
      const q = t - k.weg; let x: number, y: number, f = Math.sin(t * .37 + k.ruhe) > .55 ? 'kraehe1' : 'kraehe0', fp = k.flip;
      if (q >= 0 && q < 13) { if (q > 2.6 && q < 10.4) continue; const u = q <= 2.6 ? q : 13 - q, dir = q <= 2.6 ? -k.flip : k.flip; [x, y] = this.p(k.x, k.y, k.z); x += -k.flip * -1 * (170 * u + 60 * u * u); y -= 190 * u + 30 * Math.sin(u * 5); f = `kraehe${2 + Math.floor(t * 13 + k.ruhe) % 4}`; fp = -dir; } else [x, y] = this.p(k.x, k.y, k.z);
      put(q >= 0 && q < 13 ? 3 : 2, f, x, y + 2 * Math.max(0, Math.sin(t * 2.1 + k.ruhe)), 1.05, fp, 0, 1.1);
    }
    // Augen im Wald
    for (const a of this.augen) { const off = t - a.zu < 2.6 ? 0 : 1, zy = (t + a.o) % 19, da = Math.min(1, Math.max(0, Math.min(zy - 2, 11 - zy) * 1.5)), bl = Math.abs((t * .9 + a.o) % 4.3 - 2) < .07 ? .1 : 1, k = da * off * (1 - .6 * dim); if (k < .02) continue; const dx = 3 * Math.sin(t * .5 + a.o); for (const s of [-1, 1]) { r.add.box(K.GLOW, a.x + dx + s * 8 * a.g, a.y, 7 * a.g, 5 * a.g * bl, 1, 1, [], a.c, undefined, undefined, 1.25 * k); r.add.glow(a.x + dx + s * 8 * a.g, a.y, 20 * a.g, a.c, .13 * k); } }
    // Glühwuermchen, wenige, nur hinten und am Rand
    for (let i = 0; i < 9; i++) { const h = Math.max(0, Math.sin(t * (.7 + .07 * i) + i * 2.3)) ** 2; if (h < .03) continue; const x = 130 + 215 * i + 70 * Math.sin(t * .23 + i * 1.7), y = (i % 3 === 0 ? 820 : 300) + 45 * Math.sin(t * .31 + i * 2.9); r.add.glow(x, y, 15, [.62, 1, .34], .75 * h); r.add.glow(x, y, 4, [.95, 1, .8], 1.4 * h); }
    // Laub im Wind
    for (const b of this.blatt) { const x = (b.x + t * b.v * 1.5 + 34 * Math.sin(t * .8 + b.s)) % 2060 - 70, y = (b.y + t * b.v) % 1140 - 30, a = t * 1.8 + b.s, l = 5 + 3 * Math.abs(Math.sin(a * 1.3)); r.front.seg(K.SHARD, x - l * Math.cos(a), y - l * .6 * Math.sin(a), x + l * Math.cos(a), y + l * .6 * Math.sin(a), 5, 4, b.c, b.c, b.c, .75 * (1 - .5 * dim)); }
  }
}
