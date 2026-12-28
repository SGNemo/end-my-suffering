/** Was die Helden auslösen, je Held aus einem eigenen Stoff: Prinz Licht und Funken, Totengräber Erde und Steine, Rußgänger Ruß und violette Glut. Bausteine nur aus natur.ts. */
import * as N from './natur.ts';
import { risse } from './fx.ts';
import { nadelwurf, reisst, garn, bahn, ROT, type P2 } from './naht.ts';
import { BERNSTEIN, FELL, laub } from './rachen.ts';
import { GELB, grundwelle, kies, schlagAufsFell } from './trommel.ts';
import type { Zeichen } from './ablauf.ts';
import type { V3 } from './gl.ts';
import { AURA, w2s, type Actor, type Pal, type Stage } from './stage.ts';
const RUSS: V3 = [.17, .15, .20], HELL: V3 = [N.ERDE[0] * 1.6, N.ERDE[1] * 1.6, N.ERDE[2] * 1.6];
/** Eine Rußwolke, aus der ein paar violette Funken glimmen. */
const wolke = (st: Stage, x: number, y: number, k = 1, dur = .95): void => { N.rauch(st, x, y, { r: 92 * k, weit: 62 * k, n: 4, al: .95, dur, steig: 46, farbe: RUSS }); N.glut(st, x, y, 9 * k, { pal: AURA, weit: 60 * k, steig: 90, dur: .9 }); };
/** Erde spritzt aus dem Boden. */
const erde = (st: Stage, x: number, y: number, k = 1): void => { N.splitter(st, x, y - 6, y, 9 * k, { k: .75 * k, kraft: .8 * k + .2, winkel: [-2.4, -.75] }); N.staub(st, x, y, { r: 200 * k, al: .8, dur: 1.1, farbe: HELL }); N.rauch(st, x, y - 30 * k, { r: 62 * k, weit: 34 * k, n: 2, al: .8, dur: .9, steig: 70, farbe: HELL }); };
/** Beim Aufschlagen eines Blatts. von, bis: Orte im Feld, dauer in Sekunden. */
export function zeichen(st: Stage, was: Zeichen, von: { x: number; y: number }, bis: { x: number; y: number }, z: number, dauer: number): void {
  const [x, y] = w2s(von.x, von.y), [, oben] = w2s(von.x, von.y, z + 1.2), n = st.tempo > 2.5 ? 2 : 6, entlang = (f: (x: number, y: number, k: number) => void) => { for (let i = 0; i < n; i++) { const k = (i + .5) / n, [u, v] = w2s(von.x + (bis.x - von.x) * k, von.y + (bis.y - von.y) * k); st.after(dauer * k, () => f(u, v, k)); } };
  const mit = (f: (x: number, y: number) => void) => { for (let i = 0; i < n; i++) st.after(dauer * i / n, () => { const [u, v] = st.heldOrt; f(u, v); }); };
  switch (was) {
    case 'staub': st.dust(von.x, von.y, 0); break;
    case 'erde': erde(st, x, y, st.inKette ? .65 : 1); break;
    case 'aufprall': erde(st, x + 40, y, .8); st.shake(5); break;
    case 'ausbruch': erde(st, x, y, 1.7); risse(st, x, y, 190, AURA[1], .8); st.licht(x, y - 40, 620, AURA[1], 1.4, .5); st.shake(12); break;
    case 'wuehlt': entlang((u, v) => { N.splitter(st, u, v - 4, v, 3, { k: .5, kraft: .5, winkel: [-2.3, -.8] }); N.rauch(st, u, v - 12, { r: 44, weit: 20, n: 1, al: .8, dur: .7, steig: 24, farbe: HELL }); st.fleck(u, v, 26, 2, 0); }); break;
    case 'pflug': mit((u, v) => { N.splitter(st, u - 90, v - 4, v, 2, { k: .45, kraft: .5, winkel: [-2.6, -1.6] }); N.funken(st, u - 90, v - 4, 4, { pal: AURA, tempo: [120, 520], winkel: [-3.1, -2.1], boden: v, leben: [.1, .35] }); st.dust(st.hero.x - 1, st.hero.y, 0); }); break;
    case 'rutscht': mit((u, v) => { N.funken(st, u + 30, v - 3, 5, { pal: AURA, tempo: [160, 700], winkel: [-3.0, -2.2], boden: v, leben: [.1, .4] }); st.dust(st.hero.x, st.hero.y, 0); }); break;
    case 'kerzen': st.run(dauer, (_, p) => { const [u, v] = st.heldOrt; st.r.lights.push({ x: u + 70, y: v - 200, r: 420, s: .9 * p, c: [1, .62, .25] }); }); N.glut(st, x, y - 150, 7, { pal: [[1, .9, .6], [1, .6, .2], [.6, .2, .05]], weit: 34, steig: 80, dur: .9 }); break;
    case 'zeigt': st.licht(x + 150, y - 175, 420, AURA[1], .8, .4); break;
    case 'stich': N.splitter(st, x + 30, y - 6, y, 7, { k: .6, kraft: .7, winkel: [-2.4, -.75] }); st.dust(von.x, von.y, 0); risse(st, x + 34, y, 90, AURA[1], .6); st.licht(x + 34, y - 20, 380, AURA[1], .9, .4); st.shake(3); break;
    case 'schnipp': N.glut(st, x + 74, y - 188, 12, { pal: AURA, weit: 34, steig: 80, dur: .8 }); N.rauch(st, x + 74, y - 188, { r: 26, weit: 10, n: 1, al: .7, dur: .6, steig: 50, farbe: RUSS }); st.licht(x + 90, y - 185, 380, AURA[1], .9, .35); break;
    // Schneider: Hand auf Brusthöhe, das Ziel liegt ein Stück hinter dem Ende seines Wegs
    case 'nadel': case 'nadelhoch': { const hoch = was === 'nadelhoch', [zx, zy] = w2s(bis.x + 1.9, bis.y), Z: P2 = hoch ? [zx - 60, -60] : [zx, zy - 150]; nadelwurf(st, () => { const [u, v] = st.heldOrt; return [u + 60, v - 152 - (hoch ? 40 : 0)]; }, Z, st.inKette ? .05 : .085, st.inKette ? .26 : .5); break; }
    case 'stramm': { const [zx, zy] = w2s(bis.x + 1.9, bis.y), weit = zx - x > 200 ? 1 : 0; for (const [i, d] of [[0, -40], [1, 0], [2, 46]] as const) { const Z: P2 = weit ? [zx, zy - 150 + d] : [x + 330, y - 150 + 2.4 * d]; st.run(dauer + .08, q => { const [u, v] = st.heldOrt; garn(st, bahn([u + 55, v - 150 + 6 * i], Z, 16 * Math.max(0, 1 - q / .07), 8 * Math.max(0, 1 - q / .2), q), Math.min(1, q / .04), .8); }, .02 * i); } st.licht(x + 60, y - 150, 340, ROT[1], .6, .3); break; }
    case 'faden': { const [zx, zy] = w2s(bis.x, bis.y); reisst(st, [x + 50, y - 150], Math.abs(zx - x) > 120 ? [zx, zy - 140] : [x + 380, y - 190]); break; }
    case 'schnapp': N.funken(st, x + 90, y - 175, 14, { pal: ROT, tempo: [180, 900], winkel: [-1, .5], leben: [.1, .4] }); st.licht(x + 90, y - 175, 360, [1, .8, .75], .9, .25); break;
    case 'abseilen': st.run(dauer + .5, q => { const [u, v] = st.heldOrt, los = Math.max(0, q - dauer), al = 1 - los / .5; garn(st, bahn([u + 14, -40], [u + 14 + 30 * Math.sin(los * 14) * al, v - 215 - 500 * los], 0, 3, q), al); }); st.licht(x, y - 160, 420, ROT[1], .7, .5); break;
    // Rotkappe: Ihre Axt schleift hinter ihr über den Boden, Laub fliegt auf
    case 'schleift': mit((u, v) => { N.funken(st, u - 92, v - 4, 7, { pal: BERNSTEIN, tempo: [160, 820], winkel: [-3.1, -2.2], boden: v, leben: [.12, .42] }); laub(st, u - 70, v, 2, .8, [-2.7, -1.7]); st.r.lights.push({ x: u - 92, y: v - 10, r: 260, s: .8, c: BERNSTEIN[1] }); }); break;
    case 'laub': laub(st, x, y, st.inKette ? 6 : 11); N.staub(st, x, y, { r: 150, al: .6, dur: .9, farbe: HELL }); break;
    case 'pelz': N.rauch(st, x + 10, y - 200, { r: 60, weit: 30, n: 2, al: .7, dur: .9, steig: 60, farbe: FELL }); N.glut(st, x + 14, y - 205, 10, { pal: BERNSTEIN, weit: 34, steig: 90, dur: 1 }); st.licht(x + 30, y - 200, 520, BERNSTEIN[1], 1, .5); break;
    // Trommler: Jeder Tritt sitzt auf einem Schlag, der Kies hüpft, eine kleine Welle läuft voraus
    case 'tritt': { const [u, v] = st.heldOrt; kies(st, u + 20, v, st.inKette ? .5 : .7); N.staub(st, u, v, { r: 130, al: .55, dur: .8, farbe: HELL }); if (!st.inKette) grundwelle(st, u + 20, v, .42, 330, .26); st.shake(2.5); break; }
    case 'schlagfell': schlagAufsFell(st, st.inKette ? .6 : .85, st.inKette ? 420 : 760); break;
    case 'wirbelt': for (let i = 0; i < Math.min(9, Math.ceil(dauer / .085)); i++) st.after(.085 * i, () => schlagAufsFell(st, .38 + .04 * i, 260 + 40 * i)); break;
    case 'russ': st.inKette ? wolke(st, x, oben, .7, .5) : wolke(st, x, oben); break;
    case 'russbahn': entlang((u, v, k) => N.rauch(st, u, v - 80 - 110 * Math.sin(Math.PI * k), { r: 52, weit: 18, n: 1, al: .8, dur: .65, steig: 20, farbe: RUSS })); break;
    case 'russspur': for (let i = 0; i < n * 2; i++) st.after(.09 * i, () => { const [u, v] = st.heldOrt; if (st.unterwegs) { N.rauch(st, u + 50, v - 95, { r: 46, weit: 14, n: 1, al: .8, dur: .8, steig: 16, farbe: RUSS }); N.glut(st, u + 60, v - 95, 2, { pal: AURA, weit: 16, steig: 30, dur: .7 }); } }); break;
  }
}
/** Der Hieb schlägt ein. k wächst mit dem Build. Das Licht setzt treffer() in fx.ts. */
export function schaufelt(st: Stage, a: Actor, pal: Pal, k: number, krit: boolean): void {
  const [x, y] = a.at(0), my = a.at(a.size * .5)[1]; risse(st, x, y, 250 * k, pal[1], krit ? 1 : .75); N.druck(st, x, y, 620 * k, 1.1 * k); N.splitter(st, x, y - 10, y, 22 * k, { k: 1.15 * k, kraft: 1.25, winkel: [-2.5, -.45] }); N.staub(st, x, y, { r: 430 * k, al: .95, dur: 1.6, farbe: HELL });
  /* hinter ihm hoch, nie davor: Sonst steht statt des Getroffenen ein brauner Klumpen da */ for (const [d, h, r] of [[0, 14, .9], [.05, 60, .7], [.11, 120, .5]] as const) N.rauch(st, x + 95 * k, y - h * k, { r: 95 * r * k, weit: 46, n: 2, al: .62, dur: 1.3, steig: 95, zieht: 30, farbe: HELL, delay: d });
  st.fleck(x, y, 95 * k, 2, 0); st.after(.34, () => N.splitter(st, x + 30, my - 170, y, 9 * k, { k: .7, kraft: .3, winkel: [-2.2, -.9] })); // was hochflog, prasselt nieder
  st.shake(24 * k);
}
/** Rotkappe: Der Hieb spaltet wie Holz. Splitter und Laub fliegen nach beiden Seiten weg, der Boden reißt in einer Linie auf. */
export function gespalten(st: Stage, a: Actor, pal: Pal, k: number, krit: boolean): void {
  const [x, y] = a.at(0), my = a.at(a.size * .5)[1]; risse(st, x, y, 170 * k, pal[1], krit ? 1 : .6); N.druck(st, x, y, 460 * k, .9 * k); for (const s of [[-2.9, -2.0], [-1.1, -.25]] as [number, number][]) N.splitter(st, x, my, y, 9 * k, { stoff: 'holz', k: .75, kraft: 1.2, winkel: s }); laub(st, x, y, 14 * k, 1.3, [-2.9, -.25]);
  N.staub(st, x, y, { r: 300 * k, al: .8, dur: 1.2, farbe: HELL }); N.funken(st, x, my, 16 * k, { pal: BERNSTEIN, tempo: [240, 1200], winkel: [-1.4, .4], leben: [.15, .6], boden: y }); st.shake(15 * k);
}
/** Trommler: Der Hieb trifft wie auf ein Fell. Ringe laufen vom Ziel durch den Boden, der Kies steht einen Augenblick in der Luft. */
export function bebt(st: Stage, a: Actor, pal: Pal, k: number, krit: boolean): void {
  const [x, y] = a.at(0), my = a.at(a.size * .5)[1]; for (let i = 0; i < (krit ? 4 : 3); i++) st.after(.055 * i, () => st.ring(x, y, 30, (250 + 90 * i) * k, pal[1], .34 + .05 * i, 1.1 - .22 * i, .30));
  N.druck(st, x, y, 520 * k, k); kies(st, x, y, 1.25 * k); N.staub(st, x, y, { r: 330 * k, al: .8, dur: 1.2, farbe: HELL }); N.funken(st, x, my, 18 * k, { pal: GELB, tempo: [240, 1150], winkel: [-1.3, .5], leben: [.15, .55], boden: y }); st.shake(17 * k);
}
export function verrusst(st: Stage, a: Actor, pal: Pal, k: number, krit: boolean, rot: number): void {
  if (st.inKette) k *= .6; const [x0, y] = a.at(a.size * .5), [gx, gy] = a.at(0), x = x0 + (Math.cos(rot) < 0 ? -1 : 1) * (st.inKette ? 60 : 20); /* der Ruß zieht vom Helden weg, sonst verschwindet er darin */ for (let i = 0; i < (krit ? 5 : 4); i++) N.rauch(st, x + Math.cos(rot) * 62 * i * k, y + Math.sin(rot) * 40 * i + 6, { r: (112 - 14 * i) * k, weit: 72 * k, n: 2, al: 1, dur: 1.4 + .1 * i, steig: 38, zieht: 80 - 12 * i, farbe: RUSS, delay: .035 * i });
  N.glut(st, x, y, 34 * k, { pal, weit: 130 * k, steig: 150, dur: 1.5 }); N.splitter(st, x, y, gy, 16 * k, { stoff: 'stroh', k: .8, kraft: 1.1, winkel: [rot - 1.1, rot + .6] }); N.staub(st, gx, gy, { r: 330 * k, al: .85, dur: 1.3, farbe: RUSS });
}
