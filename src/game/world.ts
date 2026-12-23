/** Kampfplatz: Wald, Moor, Scherbenschloss und stille Stadt. Baeume im Wind, Gras, Nebel, Augen im Dunkeln, Kraehen, pendelnde Laternen. Bleibt schwarz, bis Licht faellt. */
import { KULISSEN } from './gl.ts';
import { SCHATTENWERTE } from './schatten.ts';
import type { Atlas, Renderer, V3 } from './gl.ts';
import { K } from './shaders.ts';

export type Ort = 'wald' | 'moor' | 'schloss' | 'stadt';
/** Anordnung hinter und vor den Figuren. f Bild, x/y Ort auf dem Boden, s Groesse, w Wind, d Helligkeit. */
interface Ding { f: string; x: number; y: number; s: number; flip: number; w: number; d: number; }
type W2S = (x: number, y: number, z?: number) => [number, number];
interface Kraehe { x: number; y: number; z: number; flip: number; weg: number; ruhe: number; }
interface Auge { x: number; y: number; g: number; o: number; c: V3; zu: number; }

/** Fester Zufall, damit jeder Ort immer gleich aussieht. */
function wuerfel(n: number): () => number { let a = n; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
const D = (f: string, x: number, y: number, s = 1, flip = 1, w = 0, d = 1): Ding => ({ f, x, y, s, flip, w, d });
const ROSE: V3 = [.46, .07, .15];
const frei = (x: number, y: number) => (x / 11.4) ** 2 + ((y + .5) / 4.6) ** 2 > 1.05;

/** Thronsaal: Fenster und Spiegel an der Wand, Säulen, Rosen, die durch den Boden wachsen. Die Mitte bleibt frei. */
function saal(): Ding[][] {
  const R = wuerfel(31), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], pick = (a: string[]) => a[Math.floor(R() * a.length)]!;
  [-12.6, -5.4, 1.8, 9.0].forEach((x, i) => L[0]!.push(D(`fenster${i % 3}`, x, 10.1, .8, 1, 0, .85)));
  for (const [x, w] of [[-9.0, 0], [-1.8, 1], [5.4, 0], [12.6, 1]] as const) L[0]!.push(D(`wandspiegel${w}`, x + .9, 10.0, .82, 1, 0, .75));
  for (const x of [-10.2, -3.0, 4.2, 11.4]) L[1]!.push(D('saeule0', x, 9.2, .92, x < 0 ? 1 : -1, 0, .8));
  L[0]!.push(D('vorhang0', -15.0, 9.9, 1.2, 1, 5, .9), D('vorhang1', 11.0, 9.9, 1.2, -1, 5, .9));
  L[1]!.push(D('thron', 12.6, 6.7, 1.08, 1, 0, .95), D('balustrade0', -6.7, 8.6, .9, 1, 0, .8), D('balustrade1', .7, 8.8, .9, -1, 0, .8));
  L[2]!.push(D('saeule1', -13.6, 4.8, 1.05), D('saeule1', 6.7, 7.0, .95, -1), D('stuhl', -12.2, 1.4, 1.05), D('feuerstelle', -10.2, 2.6), D('kandelaber', -6.5, 5.3, 1.05), D('kandelaber', 9.5, 5.9, 1.05));
  for (const [x, y, k] of [[-14.2, 7.4, 2], [-3.9, 7.2, 0], [2.9, 7.6, 1], [14.6, 4.0, 2], [8.0, 6.4, 1]] as const) L[2]!.push(D(`rosen${k}`, x, y, 1.05, R() < .5 ? 1 : -1, 6));
  for (let i = 0; i < 20; i++) { const x = r(-14.5, 14.5), oben = i % 2 > 0, y = oben ? r(4.6, 8) : r(-6.3, -4.9); if (oben && x < -6 && y < 6.4) continue; L[2]!.push(i % 3 ? D(pick(['splitter0', 'splitter1']), x, y, r(.6, .95), R() < .5 ? 1 : -1) : D(pick(['rosen0', 'rosen1']), x, y, r(.7, 1), R() < .5 ? 1 : -1, 7)); }
  for (let i = 0; i < 13; i++) { const x = -14.6 + i * 2.4 + r(-.6, .6); L[3]!.push(i % 3 === 1 ? D('splitter2', x, r(-9.4, -8.2), r(.9, 1.2), 1, 0, .8) : D(pick(['rosen0', 'rosen2']), x, r(-9.8, -8.4), r(1.1, 1.4), R() < .5 ? 1 : -1, 8, .8)); }
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
/** Marktplatz bei Nacht: Häuserzeile mit Stadttor, Brunnen, verlassener Stand, Wimpel vom Fest. Die Mitte bleibt frei. */
function markt(): Ding[][] {
  const R = wuerfel(41), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], pick = (a: string[]) => a[Math.floor(R() * a.length)]!;
  ([['haus2', -12.9, .96], ['haus0', -8.0, .94], ['haus1', -3.7, .92], ['haus3', -.9, .66], ['haus1', 3.0, .66], ['haus3', 5.9, .94], ['haus0', 10.3, .98], ['haus2', 15.0, .96]] as const).forEach(([f, x, s], i) => L[0]!.push(D(f, x, s < .7 ? 12.6 : 10.0 + .25 * Math.sin(i * 2.3), s, 1, 0, .85)));
  L[1]!.push(D('laternenpfahl', -5.7, 8.7, 1.0, 1, 0, .9), D('laternenpfahl', 7.7, 8.9, 1.0, -1, 0, .9), D('fass0', -11.1, 8.5, 1), D('kisten0', 12.3, 8.6, 1.05), D('wimpel0', -5.6, 9.0, 1.05, 1, 7, .9), D('wimpel1', 7.4, 9.2, 1.05, -1, 7, .9));
  L[2]!.push(D('stand', 12.9, 5.2, 1.12, -1), D('brunnen', 7.2, 7.4, .95), D('karren', -13.4, 5.6, 1), D('fass1', -14.2, 1.2, 1), D('feuerstelle', -10.2, 2.6), D('pfahl', -6.2, 5.3, 1), D('kisten0', -3.0, 7.9, .8, -1), D('fass1', 14.8, 1.4, .95));
  for (let i = 0; i < 13; i++) { const x = r(-14.5, 14.5), oben = i % 2 > 0, y = oben ? r(6.4, 8.6) : r(-6.3, -5.1); if (oben && x > 4 && x < 10) continue; L[2]!.push(D(pick(['gras1', 'gras3', 'gras3', 'stein1']), x, y, r(.6, .85), R() < .5 ? 1 : -1, 7)); }
  L[3]!.push(D('fass0', -13.6, -9.3, 1.35, 1, 0, .8), D('kisten0', 13.8, -9.2, 1.35, 1, 0, .8), D('gras1', -5.2, -9.4, 1.3, 1, 8, .8), D('gras1', 3.6, -9.6, 1.4, -1, 8, .8), D('fass1', 8.8, -10.2, 1.3, 1, 0, .8));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
function bauen(ort: Ort): Ding[][] {
  if (ort === 'schloss') return saal(); if (ort === 'stadt') return markt();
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
  ort: Ort = 'wald'; private lay: Record<Ort, Ding[][]>; private kr: Kraehe[] = []; private augen: Auge[] = []; private atl: Record<string, Atlas>; private get at(): Atlas['f'] { return this.atl[KULISSEN[this.ort]]!.f; } private p: W2S; stoss: [number, number, number, number][] = []; private blatt: { x: number; y: number; v: number; s: number; c: V3 }[];
  constructor(at: Record<string, Atlas>, p: W2S) {
    this.atl = at; this.p = p; this.lay = { wald: bauen('wald'), moor: bauen('moor'), schloss: bauen('schloss'), stadt: bauen('stadt') }; this.setze('wald'); const R = wuerfel(3);
    this.blatt = Array.from({ length: 13 }, () => ({ x: R() * 2100, y: R() * 1000, v: 26 + 34 * R(), s: R() * 6.28, c: ([[.30, .20, .14], [.24, .16, .18], [.27, .25, .15]] as V3[])[Math.floor(R() * 3)]! }));
  }
  setze(o: Ort): void {
    this.ort = o; this.kr = (o === 'stadt' ? [[6.3, 7.3, 2.72, -1], [13.6, 5.0, 2.62, -1], [-6.05, 5.3, 2.5, 1]] : o === 'schloss' ? [[6.7, 7.0, 2.75, -1], [-13.6, 4.8, 3.0, 1], [-6.0, 8.6, .95, 1]] : o === 'wald' ? [[8.5, 6.8, 1.24, -1], [4.95, 7.0, 1.0, -1], [-6.05, 5.3, 2.5, 1]] : [[5.2, 6.6, 1.24, -1], [10.9, 6.2, 2.65, -1], [-6.05, 5.3, 2.5, 1]]).map(([x, y, z, f]) => ({ x: x!, y: y!, z: z!, flip: f!, weg: -99, ruhe: Math.abs(x! * 1.7) % 5 }));
    const R = wuerfel(o === 'wald' ? 5 : 11); this.augen = Array.from({ length: 6 }, (_, i) => ({ x: 420 + 250 * i + 90 * R(), y: 150 + 90 * R(), g: .8 + .5 * R(), o: R() * 20, c: i % 3 ? [1, .62, .16] : [.62, 1, .30], zu: -99 }));
  }
  /** Druckwelle: Gras und Zweige weichen aus, Kraehen fliegen auf, Augen schliessen sich. */
  druck(x: number, y: number, kraft: number, t: number): void {
    this.stoss.push([x, y, t, kraft]); if (this.stoss.length > 3) this.stoss.shift();
    if (kraft >= .9) { for (const k of this.kr) { const [kx] = this.p(k.x, k.y, k.z); if (t - k.weg > 13 && (Math.abs(kx - x) < 420 || kraft > 1.4)) k.weg = t + Math.random() * .25; } for (const a of this.augen) a.zu = t; }
  }
  /** Licht im Schloss: Kerzen am Leuchter und an den Ständern, farbiger Schein unter den Fenstern. */
  private saalLicht(r: Renderer, t: number, dim: number, put: (n: number, name: string, x: number, y: number, s: number, flip: number, rot: number, d?: number) => void): void {
    const k = 1 - .45 * dim, fl = (i: number) => 1 + .06 * Math.sin(t * 13 + i * 2) + .04 * Math.sin(t * 29 + i), WARM: V3 = [1, .64, .28];
    const sw = .025 * Math.sin(t * .8) + this.stoss.reduce((a, s) => a + s[3] * .05 * Math.exp(-(t - s[2]) * 1.1) * Math.sin((t - s[2]) * 5), 0), [x, y] = this.p(-1.2, 7.6, 6.9); put(2, 'leuchter', x, y, 1.12, 1, sw, .95);
    const lx = x - Math.sin(sw) * 90, ly = y + 82; r.lights.push({ x: lx, y: ly + 60, r: 430, s: .5 * fl(0) * k, c: WARM }); r.add.glow(lx, ly, 150, WARM, .28 * fl(0), .5);
    for (const [i, a, b] of [[1, -6.5, 5.3], [2, 9.5, 5.9]] as const) { const [u, v] = this.p(a, b, 2.5); r.lights.push({ x: u, y: v + 20, r: 330, s: .55 * fl(i) * k, c: WARM }); r.add.glow(u, v, 70, WARM, .42 * fl(i), .7); }
    [[-12.6, [.55, .16, .34]], [-5.4, [.62, .42, .18]], [1.8, [.24, .42, .70]], [9.0, [.55, .16, .34]]].forEach(([a, c]) => { const [u, v] = this.p(a as number, 8.2), C = c as unknown as V3; r.add.glow(u, v - 150, 120, C, .22 * k, 1.1); r.add.glow(u + 30, v + 40, 170, C, .20 * k, .34); });
  }
  /** Licht in der Stadt: zwei Straßenlaternen, und hinter manchen Fenstern pulst das Grün des Lieds. */
  private stadtLicht(r: Renderer, t: number, dim: number): void {
    const k = 1 - .45 * dim, WARM: V3 = [.36, .90, .60], LIED: V3 = [.16, .84, .44], DUNST: V3 = [.20, .62, .44];
    for (const [i, a, b] of [[0, -4.84, 8.7], [1, 6.84, 8.9]] as const) { const fl = 1 + .05 * Math.sin(t * 11 + i * 2) + (Math.sin(t * .9 + i * 3) > .96 ? -.5 : 0), [u, v] = this.p(a, b, 2.2); r.lights.push({ x: u, y: v + 40, r: 360, s: .42 * fl * k, c: WARM }); r.add.glow(u, v, 16, [.76, 1, .86], .9 * fl); r.add.glow(u, v, 80, WARM, .42 * fl); }
    // Fenster: Der Schein liegt auf dem Fachwerk ringsum
    [[-8.0, 3.2], [-14.4, 3.2], [-11.9, 1.1], [10.3, 3.3], [16.1, 1.1], [5.9, 3.2], [-9.4, 3.2]].forEach(([a, z], i) => { const h = (.7 + .3 * Math.sin(t * .8 + i * 1.9)) * k, [u, v] = this.p(a!, 9.7, z!); r.add.glow(u, v, 78, LIED, .22 * h, .9); if (i < 4) r.lights.push({ x: u, y: v + 70, r: 330, s: .30 * h, c: DUNST, fest: true }); });
    // Aus der offenen Gasse in der Mitte quillt der Nebel, dahinter glimmt es
    { const [u, v] = this.p(1.0, 11.4, .4), h = (.9 + .1 * Math.sin(t * .7)) * k; r.lights.push({ x: u, y: v + 60, r: 520, s: .42 * h, c: DUNST, fest: true }); for (const [dx, dy, q, a] of [[0, -40, 150, .20], [-30, 10, 230, .15], [40, 50, 320, .11]] as const) r.add.glow(u + dx + 10 * Math.sin(t * .3 + q), v + dy, q, DUNST, a * h, .55); }
    // Grüner Nebel zieht tief über das Pflaster, breite flache Schwaden
    for (let i = 0; i < 12; i++) { const x = ((i * 233 + t * (8 + i % 3 * 5)) % 2500) - 290, y = 300 + 62 * (i % 4) + 9 * Math.sin(t * .35 + i * 2), b = .075 * k * (1 - .16 * (i % 4)) * (.75 + .25 * Math.sin(t * .4 + i * 1.7)); r.add.glow(x, y, 300 + 50 * (i % 3), DUNST, b, .17); r.add.glow(x + 130, y + 12, 210, DUNST, b * .8, .13); }
    // Funken des Lieds, wenige
    for (let i = 0; i < 10; i++) { const h = Math.max(0, Math.sin(t * .5 + i * 2.3)) ** 2 * k; if (h < .03) continue; const x = 560 + 137 * i + 50 * Math.sin(t * .21 + i * 1.7), y = 210 + (i * 97) % 260 - 14 * Math.sin(t * .3 + i); r.add.glow(x, y, 11, LIED, .5 * h); r.add.glow(x, y, 2.6, [.8, 1, .88], 1.1 * h); }
  }
  /** Fuellt die vier Tiefenebenen und die kleinen Lichter fuer dieses Bild. */
  draw(r: Renderer, t: number, dim: number, blitz: number): void {
    r.ort = this.ort; const L = this.lay[this.ort]; if (blitz > 1.6) for (const a of this.augen) a.zu = t;
    for (let i = 0; i < 4; i++) { const b = r.kul[i]!; b.length = 0; for (const d of L[i]!) { const f = this.at[d.f]!, [x, y] = this.p(d.x, d.y); b.push(x, y, f[0], f[1], f[2], f[3], f[4], f[5], d.s * d.flip, d.s, d.w * d.s, 0, d.d); } }
    r.stoss = this.stoss.filter(s => t - s[2] < 1.6).map(s => [s[0], s[1], t - s[2], s[3]]);
    const put = (n: number, name: string, x: number, y: number, s: number, flip: number, rot: number, d = 1) => { const f = this.at[name]!; r.kul[n]!.push(x, y, f[0], f[1], f[2], f[3], f[4], f[5], s * flip, s, 0, rot, d); };
    // Mond: kaltes Gegenlicht über den Gegnern, Gegenstück zum warmen Lager
    const M: V3 = this.ort === 'moor' ? [.44, .72, .80] : this.ort === 'schloss' ? [.60, .58, 1] : this.ort === 'stadt' ? [.36, .74, .60] : (SCHATTENWERTE.mondkante as unknown as V3); r.mond = [M[0] * .13, M[1] * .13, M[2] * .13]; r.lights.push({ x: 1450, y: 300, r: 1250, s: .62 * (1 - .5 * dim), c: M, fest: true });
    const schloss = this.ort === 'schloss', stadt = this.ort === 'stadt'; if (stadt) this.stadtLicht(r, t, dim); if (schloss) this.saalLicht(r, t, dim, put); else {
    // Laterne am Pfahl im Lager
    const sw = .13 * Math.sin(t * 1.7) + .06 * Math.sin(t * 2.9 + 1) + this.stoss.reduce((a, s) => a + s[3] * .22 * Math.exp(-(t - s[2]) * 1.6) * Math.sin((t - s[2]) * 9), 0), [lx, ly] = this.p(-5.92, 5.3, 2.36), fl = 1 + .06 * Math.sin(t * 13) + .04 * Math.sin(t * 31); put(2, 'laterne', lx, ly, 1.15, 1, sw);
    const gx = lx - Math.sin(sw) * 30, gy = ly + Math.cos(sw) * 30; r.lights.push({ x: gx, y: gy, r: 300, s: .62 * fl * (1 - .4 * dim), c: [1, .62, .24] }); r.add.glow(gx, gy, 58, [1, .58, .2], .55 * fl); }
    // Kraehen
    for (const k of this.kr) {
      const q = t - k.weg; let x: number, y: number, f = Math.sin(t * .37 + k.ruhe) > .55 ? 'kraehe1' : 'kraehe0', fp = k.flip;
      if (q >= 0 && q < 13) { if (q > 2.6 && q < 10.4) continue; const u = q <= 2.6 ? q : 13 - q, dir = q <= 2.6 ? -k.flip : k.flip; [x, y] = this.p(k.x, k.y, k.z); x += -k.flip * -1 * (170 * u + 60 * u * u); y -= 190 * u + 30 * Math.sin(u * 5); f = `kraehe${2 + Math.floor(t * 13 + k.ruhe) % 4}`; fp = -dir; } else [x, y] = this.p(k.x, k.y, k.z);
      put(q >= 0 && q < 13 ? 3 : 2, f, x, y + 2 * Math.max(0, Math.sin(t * 2.1 + k.ruhe)), 1.05, fp, 0, 1.1);
    }
    // Augen im Wald, im Schloss Staub im Kerzenlicht und Rosenblätter
    if (schloss) { for (let i = 0; i < 16; i++) { const h = .5 + .5 * Math.sin(t * .6 + i * 2.1); r.add.glow(90 + 118 * i + 60 * Math.sin(t * .11 + i), 190 + (i * 137) % 620 + 40 * Math.sin(t * .17 + i * 1.3), 3.2, [1, .8, .5], .5 * h); } }
    else if (!stadt) for (const a of this.augen) { const off = t - a.zu < 2.6 ? 0 : 1, zy = (t + a.o) % 19, da = Math.min(1, Math.max(0, Math.min(zy - 2, 11 - zy) * 1.5)), bl = Math.abs((t * .9 + a.o) % 4.3 - 2) < .07 ? .1 : 1, k = da * off * (1 - .6 * dim); if (k < .02) continue; const dx = 3 * Math.sin(t * .5 + a.o); for (const s of [-1, 1]) { r.add.box(K.GLOW, a.x + dx + s * 8 * a.g, a.y, 7 * a.g, 5 * a.g * bl, 1, 1, [], a.c, undefined, undefined, 1.25 * k); r.add.glow(a.x + dx + s * 8 * a.g, a.y, 20 * a.g, a.c, .13 * k); } }
    // Glühwuermchen, wenige, nur hinten und am Rand
    for (let i = 0; i < 9 && !schloss && !stadt; i++) { const h = Math.max(0, Math.sin(t * (.7 + .07 * i) + i * 2.3)) ** 2; if (h < .03) continue; const x = 130 + 215 * i + 70 * Math.sin(t * .23 + i * 1.7), y = (i % 3 === 0 ? 820 : 300) + 45 * Math.sin(t * .31 + i * 2.9); r.add.glow(x, y, 15, [.62, 1, .34], .75 * h); r.add.glow(x, y, 4, [.95, 1, .8], 1.4 * h); }
    // Laub im Wind
    for (const b of this.blatt) { const x = (b.x + t * b.v * 1.5 + 34 * Math.sin(t * .8 + b.s)) % 2060 - 70, y = (b.y + t * b.v) % 1140 - 30, a = t * 1.8 + b.s, l = 5 + 3 * Math.abs(Math.sin(a * 1.3)); r.front.seg(K.SHARD, x - l * Math.cos(a), y - l * .6 * Math.sin(a), x + l * Math.cos(a), y + l * .6 * Math.sin(a), 5, 4, schloss ? ROSE : b.c, schloss ? ROSE : b.c, schloss ? ROSE : b.c, .75 * (1 - .5 * dim)); }
  }
}
