/** Was ein kritischer Treffer in der Welt anrichtet, sobald die Impact-Frames aufbrechen. Bis dahin steht alles still, dann entlädt es sich auf einmal.
 *  Je Waffe ein eigener Ablauf: Das Schwert reißt die Luft entlang seiner Schnitte auf, die Schaufel lässt den Boden in einer Reihe aufbrechen, der Besen wirft einen Wirbel aus Ruß an, die Schere näht das Ziel in der Luft zu und schneidet alles auf, die Axt spaltet die Luft wie Holz, die Trommelstöcke lassen den Boden wie ein Fell schwingen.
 *  Bausteine nur aus natur.ts, Licht nur über schein.ts. Im ruhigen Modus und ab Tempo 4× bleibt es beim einfachen Treffer. */
import * as N from './natur.ts';
import { K } from './shaders.ts';
import { leuchte } from './schein.ts';
import { reisst, ROT, saum, schereZu } from './naht.ts';
import { BERNSTEIN, laub } from './rachen.ts';
import { grundwelle, kies } from './trommel.ts';
import { AURA, type Actor, type Pal, type Riss, type Stage } from './stage.ts';
import type { V3 } from './gl.ts';

const rnd = (a = 0, b = 1): number => a + (b - a) * Math.random(), RUSS: V3 = [.20, .17, .25], ERDE: V3 = [N.ERDE[0] * .75, N.ERDE[1] * .72, N.ERDE[2] * .7];
/** g ist die Stärke des Builds, etwa .8 bis 1.4. */
export function kritfolge(st: Stage, a: Actor, pal: Pal, w: number, g: number): void {
  if (st.calm || st.tempo > 2.5) return; const bild = st.kritBild, L = bild?.L ?? [{ x: a.at(a.size * .5)[0], y: a.at(a.size * .5)[1], w }];
  st.after((bild?.halt ?? 0) * .1 + .004, () => {
    const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0); st.traege(.22); st.shake(30 * g); st.gegenlicht(x, y); st.welle(gx, gy - 30, 1500, 30, .75);
    leuchte(st, 'schlag', x, y - 60, pal, { r: 1750 * g, s: 2.1, lang: 2.4, h: gy - y + 60, wetter: .9 });
    if (st.waffe === 'schaufel') beben(st, gx, gy, pal, g); else if (st.waffe === 'besen') wirbel(st, gx, gy, pal, g); else if (st.waffe === 'schere') naehte(st, L, x, y, gy, pal, g); else if (st.waffe === 'trommel') wirbelschlag(st, x, gx, gy, pal, g); else if (st.waffe === 'axt') scheit(st, L[0]!, x, y, gy, pal, g); else spalt(st, L.slice(0, 3), x, y, gy, pal, g);
  });
}

/** Schwert: Entlang jedes Schnitts steht für einen Moment ein glühender Spalt in der Luft, dann platzt er von einem Ende zum anderen auf. */
function spalt(st: Stage, L: Riss[], mx: number, my: number, gy: number, pal: Pal, g: number): void {
  L.forEach((l, j) => { const c = Math.cos(l.w), s = Math.sin(l.w), Z = Array.from({ length: 41 }, (_, i) => rnd(-1, 1) * (i % 40 ? 1 : 0)), len = 780, ort = (u: number): [number, number] => [l.x + c * len * u, l.y + s * len * u];
    st.run(.85, q => { const auf = Math.min(1, q / .05), zu = Math.max(0, 1 - q / .85) ** 1.6, dick = (22 - 6 * j) * g * auf * zu * (1 + .25 * Math.sin(q * 70)); if (dick < .4) return;
      for (let i = 0; i < 40; i++) { const u0 = i / 20 - 1, u1 = (i + 1) / 20 - 1, b = (1 - u0 * u0) ** .7, o = 10 * (1 - zu) + 3, A = ort(u0), B = ort(u1); st.r.lines.seg(K.LINE, A[0] - s * Z[i]! * o, A[1] + c * Z[i]! * o, B[0] - s * Z[i + 1]! * o, B[1] + c * Z[i + 1]! * o, dick * b * .5 + .6, dick * b * 3.2 + 6, ...pal, Math.min(1, zu * 1.6)); } }, j * .05);
    for (let i = 0; i < 7; i++) { const u = i / 3.5 - .86, [X, Y] = ort(u), t = .05 * j + .035 * i; if (Y < 60 || Y > 960 || X < 640 || X > 1900) continue; // links stehen die Gefährten
      N.funken(st, X, Y, 13 * g, { pal, tempo: [300, 1500], winkel: [l.w - 1.9, l.w - 1.2], leben: [.3, 1.1], boden: gy + 40, delay: t }); N.funken(st, X, Y, 9 * g, { pal, tempo: [200, 1100], winkel: [l.w + 1.2, l.w + 1.9], leben: [.25, .8], boden: gy + 40, delay: t });
      if (i % 3 === 1) N.glut(st, X, Y, 10 * g, { pal, weit: 110, steig: 170, dur: 1.9, delay: t }); }
    leuchte(st, 'schlag', l.x - c * 600, l.y - s * 600, pal, { r: 900, s: 1.3, vx: c * 7000, vy: s * 7000, lang: 1.6, delay: .05 * j }); });
  // Zum Schluss läuft alles im Ziel zusammen
  st.after(.30, () => { st.shake(24 * g); st.stoss(.045, mx, my); st.welle(mx, my, 1000, 26, .5); N.explosion(st, mx, my, { r: 215 * g, pal, rauch: [.20, .13, .19], dur: 1.15, dunkel: true }); N.funken(st, mx, my, 70 * g, { pal, tempo: [400, 2200], winkel: [-3.6, .5], leben: [.25, 1], boden: gy, w: 3 }); N.splitter(st, mx, gy - 10, gy, 12 * g, { kraft: 1.3, glut: pal[1], liegt: .3 }); leuchte(st, 'schlag', mx, my, pal, { r: 1500 * g, s: 2, lang: 1.6, h: gy - my, wetter: .7 }); });
}

/** Trommelstöcke: Ein Wirbel aus fünf Schlägen, jeder dichter am nächsten. Der Boden schwingt in Ringen, die auf das Ziel zulaufen statt von ihm weg, beim letzten springt alles hoch. */
function wirbelschlag(st: Stage, mx: number, x: number, y: number, pal: Pal, g: number): void {
  const T = [0, .13, .23, .30, .35], R = Array.from({ length: 24 }, (): [number, number, number] => { const w = rnd(0, 6.28), r = rnd(60, 330) * g; return [x + Math.cos(w) * r, y + Math.sin(w) * r * .3, rnd(.6, 1.3)]; });
  T.forEach((t, i) => { st.run(.30, q => { const p = q / .30, r = (430 - 40 * i) * g * (1 - p) ** .8 + 24, al = Math.min(1, p / .2) * (.5 + .12 * i), n = 40; for (let j = 0; j < n; j++) { const a = j / n * 6.283, b = (j + 1) / n * 6.283, z = (u: number) => 5 * Math.sin(u * 7 + i * 2 + q * 60); st.r.lines.seg(K.LINE, x + Math.cos(a) * (r + z(a)), y + Math.sin(a) * (r + z(a)) * .3, x + Math.cos(b) * (r + z(b)), y + Math.sin(b) * (r + z(b)) * .3, 2.2 + 3 * p, 15, ...pal, al); } }, t); st.after(t, () => { st.shake(6 + 2 * i); kies(st, x, y, .7 + .12 * i); st.licht(x, y - 20, 420 + 60 * i, pal[1], .8 + .15 * i, .14); }); });
  st.after(.64, () => { st.shake(28 * g); st.stoss(.045, mx, y - 120); st.welle(mx, y - 60, 1150, 28, .5); grundwelle(st, x, y, 1.2 * g, 800, .4); for (const [u, v, k] of R) if (u > 640 && u < 1890) { N.splitter(st, u, v - 4, v, 2, { k: .9 * k, kraft: 1.5 * k, winkel: [-1.75, -1.4], glut: pal[1], liegt: .8 }); } N.staub(st, x, y, { r: 620 * g, al: .85, dur: 1.4 }); N.funken(st, x, y - 20, 50, { pal, tempo: [400, 1900], winkel: [-2.3, -.8], leben: [.3, 1], boden: y }); });
}
/** Axt: Die Luft reißt auf wie ein Holzscheit. Lange Fasern spannen sich über den Spalt, eine nach der anderen reißt, dann fliegt alles nach beiden Seiten. */
function scheit(st: Stage, l: Riss, mx: number, my: number, gy: number, pal: Pal, g: number): void {
  const c = Math.cos(l.w), s = Math.sin(l.w), len = 620 * g, T = .34, F = Array.from({ length: 15 }, () => ({ u: rnd(-.86, .86), v: rnd(-.10, .10), t: rnd(.07, T), h: rnd(.6, 1.2) })), rau = Array.from({ length: 31 }, () => rnd(-1, 1));
  const ort = (u: number, h: number): [number, number] => [mx + c * len * u - s * h, my + s * len * u + c * h], weit = (u: number, q: number) => 88 * g * (1 - (1 - Math.min(1, q / T)) ** 2.4) * Math.max(0, 1 - Math.abs(u + .1) ** 1.8);
  st.run(.95, q => { const zu = Math.max(0, 1 - Math.max(0, q - T) / .61) ** 1.5; if (zu < .02) return;
    for (const d of [-1, 1]) for (let i = 0; i < 30; i++) { const u0 = i / 15 - 1, u1 = (i + 1) / 15 - 1, A = ort(u0, d * weit(u0, q) + 9 * rau[i]!), B = ort(u1, d * weit(u1, q) + 9 * rau[i + 1]!), b = (1 - u0 * u0) ** .6; st.r.lines.seg(K.LINE, ...A, ...B, 3.4 * b * zu + .4, 26 * b, ...pal, zu); }
    for (const f of F) { const los = Math.max(0, q - f.t), w = weit(f.u, q); if (los > .2) continue; const ab = los > 0 ? .5 * (1 - los / .2) : 1; for (const d of [-1, 1]) st.r.lines.seg(K.LINE, ...ort(f.u, d * w), ...ort(f.u + f.v * (1 - ab), d * w * (1 - ab)), 2.6 * f.h, 12, ...pal, los > 0 ? 1 - los / .2 : .85); } });
  for (const f of F.slice(0, 9)) st.after(f.t, () => { const [x, y] = ort(f.u, 0); if (y > 60 && y < 980 && x > 640) { N.splitter(st, x, y, gy, 3, { stoff: 'holz', k: .7, kraft: .9 }); N.funken(st, x, y, 7, { pal, tempo: [200, 900], leben: [.15, .5], boden: gy }); } });
  st.after(T, () => { st.shake(26 * g); st.stoss(.045, mx, my); st.welle(mx, my, 1100, 26, .5); for (const d of [-1, 1]) { N.splitter(st, mx, my, gy, 16 * g, { stoff: 'holz', k: 1.1, kraft: 1.5, glut: pal[1], liegt: .8, winkel: d < 0 ? [-3.2, -2.1] : [-1.0, .05] }); laub(st, mx + 60 * d, gy, 14 * g, 1.6, d < 0 ? [-3.0, -1.9] : [-1.2, -.15]); } N.funken(st, mx, my, 50 * g, { pal: BERNSTEIN, tempo: [400, 1900], winkel: [-3.5, .4], leben: [.25, .9], boden: gy }); N.staub(st, mx, gy, { r: 420 * g, al: .9, dur: 1.5 }); N.druck(st, mx, gy, 800 * g, 1.2); leuchte(st, 'schlag', mx, my, pal, { r: 1500 * g, s: 2, lang: 1.6, h: gy - my, wetter: .7 }); });
}

/** Schere: Aus jedem Schnitt wird eine Naht, Stich für Stich in der Luft. Dann fallen zwei Klingen zu, und alle Nähte springen auf einmal auf. */
function naehte(st: Stage, L: Riss[], mx: number, my: number, gy: number, pal: Pal, g: number): void {
  const T = .30, S = (L.length > 1 ? L : [L[0]!, { ...L[0]!, w: L[0]!.w + 1.3 }]).slice(0, 4).map((l, j) => ({ x: mx + (l.x - mx) * .4, y: my + (l.y - my) * .4 + 12 * j, w: l.w, n: 13 - j }));
  S.forEach((l, j) => { st.run(T + .42, q => { const auf = Math.max(0, (q - T) / .42); saum(st, l.x, l.y, l.w, 330 * g, l.n, Math.min(1, (q - .03 * j) / (T * .62)), auf ** .6, 1.3, 1.25); });
    for (let i = 0; i < 5; i++) { const u = (i / 2 - 1) * 300 * g, X = l.x + Math.cos(l.w) * u, Y = l.y + Math.sin(l.w) * u; if (Y < 40 || Y > 980) continue; for (const s of [-1, 1]) N.funken(st, X, Y, 8 * g, { pal: ROT, tempo: [240, 1300], winkel: [l.w + s * 1.57 - .4, l.w + s * 1.57 + .4], leben: [.2, .8], boden: gy + 40, delay: T + .05 + .01 * i }); } });
  schereZu(st, mx, my, -.10, 860 * g, pal, .46, T - .06);
  st.after(T + .02, () => { st.shake(26 * g); st.stoss(.045, mx, my); st.welle(mx, my, 1000, 26, .5); for (const dir of [1, -1]) N.spritzer(st, mx, my, { r: 190 * g, farbe: [.36, .01, .02], dir, boden: gy, dur: .8 }); N.explosion(st, mx, my, { r: 150 * g, pal: ROT, rauch: [.18, .07, .08], dur: 1, dunkel: true }); st.r.arena.spur('blut', mx, gy, 90 * g, 1); leuchte(st, 'schlag', mx, my, pal, { r: 1550 * g, s: 2, lang: 1.6, h: gy - my, wetter: .7 }); });
  for (const s of [-1, 1]) reisst(st, [mx + s * 420, my - 260], [mx - s * 60, my + 40], T);
}

/** Schaufel: Der Schlag läuft unter dem Boden weiter. Links und rechts vom Ziel bricht nacheinander die Erde auf, Licht schießt aus den Löchern, zuletzt regnet alles herunter. */
function beben(st: Stage, x: number, y: number, pal: Pal, g: number): void {
  for (const [i, d] of [[0, 0], [1, 1], [1, -1], [2, 1], [2, -1], [3, -1], [3, 1]] as const) {
    const X = x + d * (60 + 170 * i) + rnd(-20, 20), Y = y + rnd(-26, 34) + 8 * i, z = (1.25 - .17 * i) * g, t = .075 * i; if (X < 200 || X > 1880) continue;
    const kipp = d * .12 * i + rnd(-.06, .06), hoch = (430 - 60 * i) * g;
    st.run(.62, q => { const f = Math.min(1, q / .05) * (1 - q / .62) ** 1.7; N.kegel(st, X, Y, X + Math.sin(kipp) * hoch, Y - Math.cos(kipp) * hoch, 150 * z, i % 2 ? AURA[1] : pal[1], 3.4 * f, .3); st.r.add.glow(X, Y, 130 * z, pal[0], 1.4 * f, .45); }, t);
    for (const [e, h, r] of [[0, 40, 1], [.06, 170, .72]] as const) N.rauch(st, X + Math.sin(kipp) * h, Y - h * z, { r: 92 * r * z, weit: 26, n: 1, al: .9, dur: 1.1, steig: 150, zieht: 34 * d, farbe: ERDE, delay: t + e });
    N.splitter(st, X, Y - 8, Y, 6 * z, { k: z, kraft: 1.45, r: [6, 24], farbe: [[.05, .045, .05], [.27, .24, .24]], winkel: [-1.95, -1.2], liegt: .3, delay: t }); N.funken(st, X, Y - 10, 12 * z, { pal, tempo: [500, 1700], winkel: [-1.85, -1.3], leben: [.3, 1], boden: Y, delay: t });
    st.after(t, () => { st.shake(11 * z); st.fleck(X, Y, 70 * z, 2, 0); });
  }
  // Zum Schluss bricht der Boden genau unter dem Ziel auf
  st.after(.38, () => { st.shake(30 * g); st.stoss(.045, x, y - 120); st.welle(x, y - 40, 1100, 28, .55); N.explosion(st, x, y - 70, { r: 200 * g, pal: AURA, rauch: ERDE, dur: 1.1, dunkel: true }); N.splitter(st, x, y - 10, y, 20 * g, { k: 1.3, kraft: 1.8, r: [10, 34], winkel: [-2.1, -1.05], glut: AURA[1], liegt: .4 }); N.funken(st, x, y - 20, 60 * g, { pal: AURA, tempo: [600, 2300], winkel: [-2, -1.15], leben: [.3, 1.2], boden: y, w: 3 });
    st.run(.7, (q, p) => { const f = Math.min(1, q / .04) * (1 - p) ** 1.5; N.kegel(st, x, y, x, y - 820 * g, 230 * g, AURA[1], 4 * f, .45); st.r.add.glow(x, y, 300 * g, AURA[0], 1.6 * f, .35); }); leuchte(st, 'schlag', x, y - 60, AURA, { r: 1600 * g, s: 2.1, lang: 1.7, h: 60, wetter: .8 }); });
}

/** Besen: Der Hieb dreht sich weiter. Ruß und Glut steigen als Wirbel auf, ziehen sich zusammen und werden dann auseinandergeschleudert. */
function wirbel(st: Stage, x: number, y: number, pal: Pal, g: number): void {
  const n = 64, T = .46, P = Array.from({ length: n }, (_, i) => ({ w: rnd(0, 6.28), h: i / n, r: rnd(.75, 1.2), d: rnd(9, 13), f: i % 3 ? pal : AURA }));
  st.run(T + .06, q => { const auf = Math.min(1, q / .10), eng = q > T - .14 ? Math.max(.15, 1 - (q - T + .14) / .17) : 1, al = Math.min(1, (T + .06 - q) / .06);
    for (const p of P) { const h = (p.h + q * .75) % 1, R = (60 + 210 * h ** 1.3) * g * p.r * auf * eng, bei = (t: number): [number, number] => { const w = p.w + p.d * t; return [x + R * Math.cos(w), y - 24 - 430 * h * g * auf + R * .28 * Math.sin(w)]; }, vorn = .5 + .5 * Math.sin(p.w + p.d * q); for (let j = 0; j < 3; j++) { const A = bei(q - .013 * j), B = bei(q - .013 * (j + 1)); st.r.add.seg(K.LINE, B[0], B[1], A[0], A[1], (2.6 - .7 * j) * (.6 + .6 * vorn), 12, ...p.f, al * (.3 + .8 * vorn) * (1 - .28 * j)); } }
    st.r.add.box(K.SWIRL, x, y, 270 * g * auf * eng, 100 * g * auf * eng, 270, 270, [], ...AURA, .9 * al); }, 0);
  for (let i = 0; i < 14; i++) { const t = i * .026, w = i * 2.1, h = i / 14, R = (50 + 150 * h) * g; N.rauch(st, x + R * Math.cos(w), y - 40 - 390 * h * g + R * .25 * Math.sin(w), { r: (78 + 40 * h) * g, weit: 26, n: 1, al: .95, dur: .95, steig: 70, zieht: -260 * Math.sin(w), farbe: RUSS, delay: t }); }
  leuchte(st, 'gift', x, y - 180, AURA, { r: 1050, s: 1.3, lang: .7, vy: -600, h: 180 });
  st.after(T, () => { const Y = y - 170 * g; st.stoss(.04, x, Y); st.shake(20); st.welle(x, Y, 900, 24, .5); N.explosion(st, x, Y, { r: 210 * g, pal: [pal[0], AURA[1], pal[2]], rauch: RUSS, dur: 1.2, dunkel: true }); N.funken(st, x, Y, 70 * g, { pal: AURA, tempo: [400, 1900], winkel: [-3.6, .5], leben: [.3, 1.2], boden: y, w: 3 }); N.splitter(st, x, Y, y, 22 * g, { stoff: 'stroh', kraft: 1.2, winkel: [-3.4, .3], glut: pal[1] }); N.glut(st, x, Y, 30 * g, { pal, weit: 220, steig: 120, dur: 2 }); leuchte(st, 'schlag', x, Y, AURA, { r: 1500, s: 1.9, lang: 1.5, h: 170, wetter: .5 }); });
}
