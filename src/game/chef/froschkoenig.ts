/** Der Froschkönig im Kampf. Alles dreht sich um seine goldene Kugel: Es gibt immer nur diese eine, und man sieht ihr an, wie schwer sie ist. Sie sinkt immer tiefer ins Pflaster, um sie herum springen die Steine, und in den Rissen beginnt es golden zu glimmen. Nie ein Balken.
 *  Hat er sie, sitzt er gelassen da, die Hand darauf, und schlägt mit ihr zu. Liegt sie bei dir, kauert er am Boden wie ein Frosch und holt sich seine Opfer aus dem schwarzen Wasser. Wird sie zu schwer, während er sie hat, will er sie nicht loslassen, und sie begräbt ihn.
 *  Kugel, brechendes Pflaster und das Brunnenwasser unter den Füßen gehören nur ihm. Die Kugel ist echt gerendert (`tools/art/quellen/goldkugel.py`, 24 Drehungen), die Figur gezeichnet (`FROSCH_P`). Eigene Töne fehlen noch (Ton-KI des Auftraggebers), die Stellen sind mit TON markiert. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import { FROSCH_P as P, froschRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_FROSCHKOENIG } from '../intro_froschkoenig.ts';
import { druck, funken, splitter, spritzer, staub } from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
const MOOS: Pal = [[.90, 1, .80], [.40, .94, .32], [.05, .26, .05]], GOLD: Pal = [[1, .96, .78], [1, .74, .22], [.46, .24, .03]], STEIN: V3 = [.30, .32, .27], WASSER: V3 = [.05, .13, .08], SCHWARZ: V3 = [.006, .012, .009];
/** Farbe seiner Aura als Matrix wie ROSA in stage.ts: blasses Moosgrün. */ const AURA = [.34, .05, 0, .80, .10, 0, .26, 0, 0];
/** Bildplätze ab HB.n + 250 (bis + 259): Figur, Kugel. */ const FIGUR = HB.n + 250, KUGEL = HB.n + 251;
/** Durchmesser auf dem Bildschirm. */ const D = 84;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, aus = (x: number): number => 1 - (1 - klemm(x)) ** 2.2, rnd = (a: number, b: number): number => a + (b - a) * Math.random(), hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** Wo die Kugel gerade ist: unterster Punkt, darunter der Boden. */ interface Ort { x: number; y: number; boden: number; al?: number; gross?: number }
interface Riss { x: number; y: number; saat: number; /** Wie weit er offen ist. */ k: number; soll: number; glut: number }
interface Stand { /** Gewicht 0 bis 1, Ziel und gezeigt. */ wert: number; zeigt: number; /** Hat er sie? */ da: boolean; voll: boolean; flug: { t0: number; dur: number; f: (q: number) => Ort } | null; o: Ort; dreh: number; /** Letzte Bruchstelle, dazu ältere. */ risse: Riss[]; tief: number; grab: boolean; art: number; nass: number; kugel: P2; augen: P2[]; fort: boolean; /** Wo er gerade gezeichnet wird, auch mitten im Sprung. */ steht: P2 | null; /** Hält er sie, malt sie erst seine Figur: Sonst hinkt sie im Sprung ein Bild hinter seinen Händen her. */ halten: (() => void) | null; erklaert: boolean; begraben: number }
const neu = (): Stand => ({ wert: 0, zeigt: 0, da: true, voll: false, flug: null, o: { x: 0, y: 0, boden: 0 }, dreh: 0, risse: [], tief: 0, grab: false, art: Math.floor(rnd(0, 2)), nass: 0, kugel: [-85, -31], augen: [], fort: false, steht: null, halten: null, erklaert: false, begraben: -9 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', bild: HTMLImageElement | null = null, leinwand: Zeichnung | null = null, kugelKey = '', grube: Zeichnung | null = null;

const er = (st: Stage): Actor | undefined => [...st.actors.values()].find(a => a.sprite === 'froschkoenig');
const begraben = (st: Stage, a: Actor): boolean => st.t < a.benommen && !a.dead;
/** Hier liegt sie, wenn sie bei dir ist. */ const beiDir = (st: Stage): P2 => { const [x, y] = st.hero.at(0); return [x + 118, y + 12]; };

// ---------- Die goldene Kugel ----------
const FELD = 176, /** Anteil der Kugel an ihrem Feld */ VOLL = .90, PX = 224, HALB = PX * VOLL / 2;
/** Zeichnet sie, unterster Punkt bei x, y. `sinkt` in Bildpunkten: so tief steckt sie im Stein. */
function kugel(st: Stage, x: number, y: number, z: number, dreh: number, sinkt: number, al = 1, gross = 1, hell = 1.35): void {
  if (!bild || al < .02) return; const c = leinwand ??= Object.assign(document.createElement('canvas'), { width: 320, height: 290 }) as Zeichnung, d = D * gross, s = d / (4 * HALB), i = Math.floor((dreh % 1 + 1) % 1 * 24) % 24, tief = Math.round(sinkt / (2 * s)), key = `${i}|${tief}`;
  if (key !== kugelKey) { kugelKey = key; const g = c.getContext('2d')!; g.clearRect(0, 0, 320, 290); g.drawImage(bild, i % 6 * FELD, Math.floor(i / 6) * FELD, FELD, FELD, 160 - PX / 2, 145 - PX / 2, PX, PX);
    if (tief > 1) { const h = 145 + HALB - tief, w = Math.sqrt(Math.max(0, HALB * HALB - (h - 145) ** 2)) + 3; g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, h); g.lineTo(160 - w, h); g.quadraticCurveTo(160, h + w * .46, 160 + w, h); g.lineTo(320, h); g.lineTo(320, 290); g.lineTo(0, 290); g.fill(); g.restore(); } c.gemalt = true; st.r.heroPic(KUGEL, c); }
  st.r.sprites.push({ atlas: 'hero', f: String(KUGEL), x, y: y + sinkt - d / 2 + 170 * s, z, rot: 0, sq: 1, scale: s, flip: 1, al, hi: hell, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: GOLD[1], left: false, ghost: 0 });
}
/** Gesprungenes Pflaster: Risse laufen in Zacken nach außen, quer dazwischen brechen Schollen, tief darin glimmt Gold. */
function pflaster(st: Stage, r: Riss): void {
  const k = r.k; if (k < .03) return; const n = 5 + Math.round(4 * k), L = 34 + 150 * k, al = klemm(k * 4);
  // jeder Riss sucht sich seinen Weg in kurzen Stücken, mal breit, mal haarfein, und gabelt sich einmal
  const zug = (saat: number, X: number, Y: number, a0: number, lang: number, breit: number): void => { let x = X, y = Y, a = a0; const m = 7; for (let j = 0; j < m; j++) {
    a += 1.3 * (hash(saat + j * 3.7) - .5); const s = lang / m * (.6 + .8 * hash(saat + j * 5.3)), u = x + s * Math.cos(a), v = y + s * .5 * Math.sin(a), w = breit * (1 - j / (m + .4)) * (.45 + 1.0 * hash(saat + j * 9.1)); a += .35 * (a0 - a);
    st.r.img.seg(K.LINE, x, y, u, v, w, 1.2, SCHWARZ, SCHWARZ, SCHWARZ, al); if (r.glut > .02) st.r.lines.seg(K.LINE, x, y, u, v, w * .16, 4, GOLD[1], GOLD[1], GOLD[2], .5 * r.glut * al * (1 - j / m) * hash(saat + j)); if (j === 2 && lang > 60) zug(saat + 41.3, u, v, a + (hash(saat) < .5 ? -1 : 1) * .9, lang * .46, breit * .6); x = u; y = v; } };
  for (let i = 0; i < n; i++) { const a = (i + .6 * hash(r.saat + i * 3)) / n * 6.283; zug(r.saat + i * 17.1, r.x + 14 * Math.cos(a), r.y - 5 + 7 * Math.sin(a), a, L * (.5 + .8 * hash(r.saat + i)), 5.4 * k + 1); }
  if (r.glut > .02) st.r.add.box(K.CRACK, r.x, r.y - 4, 50 + 130 * k, 26 + 66 * k, 1, 1, [r.saat % 300], GOLD[1], undefined, undefined, .8 * r.glut * al);
  if (r.glut > .02) { st.r.add.glow(r.x, r.y - 4, 60 + 80 * k, GOLD[1], .24 * r.glut, .5); st.r.lights.push({ x: r.x, y: r.y, r: 330, s: .55 * r.glut, c: GOLD[1], h: 20 }); }
}
/** Öffnet hier eine neue Bruchstelle, höchstens vier bleiben sichtbar. */
function bricht(x: number, y: number, k: number): Riss { const r: Riss = { x, y, saat: Math.random() * 900, k: 0, soll: k, glut: 0 }; S.risse.push(r); if (S.risse.length > 4) S.risse.shift(); return r; }
/** Läuft den ganzen Kampf: Die Kugel folgt seiner Hand, fliegt, rollt oder liegt bei dir und wird schwerer. */
function kugelt(st: Stage): void {
  let alt = st.t, liegt = 0; const M = S;
  st.run(1e6, () => { if (M !== S) return; S.halten?.(); if (S.da && !S.flug && !S.fort) S.halten = zeichne; else zeichne(); });
  const zeichne = (): void => {
    S.halten = null; const dt = klemm(st.t - alt, 0, .05), t = st.t; alt = t; const A = er(st); if (!A) return; const zu = begraben(st, A), schwer = zu ? 1 : S.wert; S.zeigt += (schwer - S.zeigt) * Math.min(1, dt * 7);
    const vor = S.o, F = S.flug; let o: Ort; const [ax, ay] = S.steht ?? A.at(0), m = A.scale;
    if (F && t < F.t0 + F.dur) o = F.f(t - F.t0); else { if (F) S.flug = null; if (S.da) { const boden = A.dead ? ay : S.o.boden ? w(A) : ay, y = ay + S.kugel[1] * m + D / 2, hoch = Math.max(0, boden + 6 - y); o = { x: ax + S.kugel[0] * m, y: boden + 6 - hoch, boden: boden + 6 }; } else { const [x, y] = beiDir(st); o = { x, y, boden: y }; } }
    S.o = o; if (S.fort) return; const frei = o.boden - o.y, auf = frei < 5 && !S.flug, dx = o.x - vor.x; if (Math.abs(dx) < 200) S.dreh -= dx / (Math.PI * D);
    // liegt sie still, bricht das Pflaster unter ihr, je schwerer, desto weiter
    liegt = auf && Math.abs(dx) < .6 ? liegt + dt : 0; let r = S.risse.at(-1); if (liegt > .08 && S.zeigt > .10 && (!r || Math.hypot(r.x - o.x, r.y - o.boden) > 34)) r = bricht(o.x, o.boden, 0);
    if (r && liegt > .08) { r.soll = Math.max(r.soll, klemm((S.zeigt - .1) / .9)); r.glut += (klemm((S.zeigt - .45) / .55) * (S.voll ? 1 + .35 * Math.sin(t * 9) : .75) - r.glut) * Math.min(1, dt * 6); }
    for (const q of S.risse) { q.k += (q.soll - q.k) * Math.min(1, dt * 9); if (q !== r || liegt <= .08) q.glut *= Math.exp(-dt * 2.5); pflaster(st, q); }
    const liegtAufIhm = !S.flug && S.da && (A.dead ? t - A.dead > .6 : t - S.begraben < 1.38), sinkt = auf ? D * (zu ? .30 : .36 * S.zeigt ** 1.5) * klemm(liegt * 6) : 0, z = S.da && !S.flug ? w(A) + (liegtAufIhm ? 2 : -1) : o.boden + (S.flug ? 2 : 4);
    kugel(st, o.x, o.y, z, S.dreh, sinkt, (o.al ?? 1) * (A.dead ? 1 : A.al), o.gross ?? 1, S.da && !S.flug && !liegtAufIhm ? 1.6 : 1.35);
    st.r.shadows.push([o.x + 4, o.boden + 1, D * .52 * (1 - klemm(frei / 520) * .5), klemm(1 - frei / 620) * .95 * (o.al ?? 1)]);
    st.r.add.glow(o.x, o.y - D * .5, D * (.95 + .3 * S.zeigt), GOLD[1], (.10 + .16 * S.zeigt) * (o.al ?? 1)); st.r.lights.push({ x: o.x, y: o.y - D * .4, r: 260 + 120 * S.zeigt, s: (.20 + .26 * S.zeigt) * (o.al ?? 1), c: GOLD[1] });
  };
}
/** Sein Boden, auch während er springt. */ const w = (A: Actor): number => bodenVon.get(A) ?? A.at(0)[1], bodenVon = new WeakMap<Actor, number>();
/** Die Kugel verlässt ihren Platz: `f` nennt für jede Sekunde ihren Ort. */
function los(st: Stage, dur: number, f: (q: number) => Ort): void { S.flug = { t0: st.t, dur, f }; }
/** Sie rollt über das Pflaster und wird langsamer. Schwer springt Stein unter ihr weg. */
function rollt(st: Stage, a: P2, b: P2, dur: number, danach?: () => void): void {
  ton(st, 'froschkoenig.rollt');
  const s = S.zeigt, M = S; let n = 0; los(st, dur, q => { const u = aus(q / dur), x = mix(a[0], b[0], u), y = mix(a[1], b[1], u), huepft = Math.abs(Math.sin(u * 19)) * 5 * (1 - s) * (1 - u);
    if (q - n > .045) { n = q; staub(st, x, y, { r: 26 + 26 * s, al: .20 + .2 * s, dur: .6, farbe: STEIN }); if (Math.random() < .3 + .7 * s) splitter(st, x, y - 2, y + 6, 1 + Math.round(2 * s), { kraft: .3 + .4 * s, r: [2, 6] }); if (s > .4) st.shake(1.5 + 2 * s); } return { x, y: y - huepft, boden: y }; });
  st.after(dur, () => { if (M === S) danach?.(); });
}
/** Gold trifft Fleisch oder Stein: ein schwerer, stumpfer Schlag. */
function wuchtig(st: Stage, x: number, y: number, boden: number, k: number): void {
  ton(st, 'froschkoenig.trifft');
  funken(st, x, y, 14 + Math.round(16 * k), { pal: GOLD, tempo: [160, 900], boden, leben: [.25, .8] }); splitter(st, x, boden - 4, boden + 8, 6 + Math.round(12 * k), { kraft: .7 + .6 * k, r: [3, 11] }); staub(st, x, boden, { r: 110 + 120 * k, al: .5, farbe: STEIN }); druck(st, x, boden, 260 + 340 * k, .45 + .6 * k, STEIN); st.shake(6 + 9 * k); st.stoss(.03 + .03 * k, x, y);
}

// ---------- Das Brunnenwasser unter den Füßen ----------
/** Ein kreisrundes Loch voll schwarzem Wasser, grün von unten beleuchtet. `k` 0 bis 1 offen. */
function brunnen(st: Stage, x: number, y: number, R: number, k: number): void {
  if (k < .03) return; const r = R * weich(k), h = r * .42, t = st.t;
  for (let i = -8; i <= 8; i++) { const v = i / 8.6, b = r * Math.sqrt(1 - v * v); st.r.img.seg(K.LINE, x - b, y + v * h, x + b, y + v * h, h / 8.6 * 2.6, 3, SCHWARZ, SCHWARZ, SCHWARZ, 1); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, b = a + 6.283 / 22 * .84, j = 1 + .05 * hash(i * 5 + 2), hell = .7 + .6 * hash(i * 3); if (Math.sin(a + .14) < -.98) continue; st.r.img.seg(K.LINE, x + r * j * 1.05 * Math.cos(a), y + h * j * 1.08 * Math.sin(a), x + r * j * 1.05 * Math.cos(b), y + h * j * 1.08 * Math.sin(b), 11 * k + 1, 2, [.055 * hell, .066 * hell, .048 * hell], [.034, .042, .030], [.008, .012, .008], 1); }
  for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; st.r.add.box(K.RING, x, y, r * p, h * p, 1.1, 1.1, [.07], MOOS[1], undefined, undefined, .42 * (1 - p) * k); } st.r.add.glow(x, y, r * 1.4, MOOS[1], .20 * k, .5); st.r.lights.push({ x, y: y - 20, r: 420, s: .7 * k, c: MOOS[1], h: 12 });
}
/** Wasser bricht heraus: schwarzgrüne Spritzer, die fallen, und Tropfen, in denen das Licht hängt. */
function schwappt(st: Stage, x: number, y: number, k: number): void { for (const d of [-1, 1]) spritzer(st, x + 26 * d, y - 30 * k, { r: 120 * k, farbe: WASSER, glanz: 1, dir: d, durch: .5, boden: y + 6 }); funken(st, x, y - 10, Math.round(22 * k), { pal: MOOS, tempo: [180, 760], winkel: [-2.5, -.6], boden: y + 6, leben: [.3, .8], schwer: 1.2 }); leuchte(st, 'schild', x, y - 40, MOOS, { r: 560 * k + 200, s: .8 * k }); }

// ---------- Figur ----------
/** Taucht er, fehlt alles unter der Wasserlinie. */
function versenkt(c: Zeichnung, M: number, tief: number): Zeichnung {
  const z = grube ??= document.createElement('canvas') as Zeichnung, H = HB.y * M, d = tief * 330 * M; if (z.width !== c.width || z.height !== c.height) { z.width = c.width; z.height = c.height; } const g = z.getContext('2d')!;
  const male = (q: HTMLCanvasElement): void => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, z.width, z.height); g.beginPath(); g.moveTo(0, 0); g.lineTo(z.width, 0); g.lineTo(z.width, H); for (let i = 40; i >= 0; i--) g.lineTo(z.width * i / 40, H + 5 * M * Math.sin(i * 1.9)); g.closePath(); g.clip(); g.drawImage(q, 0, d); g.restore(); };
  male(c); const F = c.form; z.form = F && (() => { male(F()); return z; }); if (c.gemalt !== undefined) z.gemalt = c.gemalt; return z;
}
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, matt = begraben(st, a), J = jetzt(st, a), eigen = eigenesEnde(a), M = Math.max(.6, 1.5 * st.r.quality); bodenVon.set(a, sy); S.steht = [x, y];
  const b = `${J?.key ?? `${Math.floor(t * 12) * 4 + (matt ? 1 : S.da ? 2 : 3)}`}|${S.tief ? Math.floor(t * 30) : 0}`; if (b !== blatt) {
    blatt = b; const R = matt ? Math.floor(t * 3.2) % 4 === 3 ? P.rutscht : Math.floor(t * 3.2) % 2 ? P.zerrt : P.zerrt2 : st.calm ? S.da ? P.ruhe : P.lauert : froschRuhe(t, S.da, S.zeigt < .3 && !S.voll); let c = (J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB)) as Zeichnung;
    S.kugel = F.ort('kugel', S.kugel); S.augen = F.augen(); if (S.tief > .01) { c = versenkt(c, M, S.tief); S.augen = S.augen.map(([u, v]): P2 => [u, v + S.tief * 330]).filter(p => p[1] < -4); } st.r.heroPic(FIGUR, c);
  }
  S.halten?.();
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), rot = J ? o.rot : o.rot * .3, da = (J?.sicht ?? 1) * (S.tief > .97 ? 0 : 1), k = (1 - die) * born * da;
  if (wach(st, a)) for (const [u, v] of S.augen) { const X = x + u * m, Y = y + v * m, p = (matt ? .4 : 1) * (st.calm ? 1 : .9 + .1 * Math.sin(t * 2.1)) * k; st.r.add.glow(X, Y, 13, MOOS[1], .74 * p, .55); st.r.add.glow(X, Y, 2.8, MOOS[0], 1.3 * p, .7); }
  st.r.lights.push({ x, y: y - 120, r: 400, s: .38 * k, c: [.46, 1, .38] }); if (da < .02) return;
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: MOOS[1], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .44 : (S.da ? .84 : .76) + (st.calm ? 0 : .04 * Math.sin(t * 1.7)), auraM: AURA });
}
/** Getroffen presst er die Kugel an sich. Am Ende fällt er, sie rollt ihm aus den Armen, über das Pflaster zurück zum Brunnen und verschwindet darin. Dann geht unten das Licht aus, und er vergeht in lauter grünen Lichtpunkten, die ihr nachziehen. */
bewegt('froschkoenig', {
  geht: 5.6, augenAus: 2.1,
  treff: () => S.da ? [{ bis: .16, p: P.treff1, sq: 1.02 }, { bis: .36, p: P.treff2 }] : [{ bis: .14, p: P.duckt, sq: .95 }, { bis: .34, p: P.blaeht }],
  stirbt(st, a) {
    const lag = begraben(st, a) || st.t - S.begraben < 1.3; S.tief = 0; S.nass = 0; S.voll = false; S.wert = 0; zeige(st, a, lag ? [{ bis: .20, p: P.liegt2, zittert: 1.4 }, { bis: 9, p: P.liegt }] : [{ bis: .30, p: P.treff1 }, { bis: .62, p: P.taumelt, z: .06 }, { bis: .76, p: P.liegt2, sq: .92 }, { bis: 9, p: P.liegt }]);
    const [x, y] = a.at(0), W = w2s(2.3, 5.95, .95), M = S; if (!lag) st.after(.66, () => { st.shake(7); staub(st, x - 20, y + 4, { r: 170, al: .5, farbe: STEIN }); });
    st.after(1.15, () => { if (M !== S) return; const s: P2 = [S.o.x, S.da ? y + 8 : S.o.boden]; S.da = false; let da = false; los(st, 2.2, q => { // erst zögernd, dann zieht es sie heim, über den Rand und hinunter
      const u = weich(q / 1.55), r = klemm((q - 1.38) / .42), X = mix(s[0], W[0] + 60 * (x > W[0] ? 1 : -1) * (1 - weich(r)), u), Y = mix(s[1], W[1] + 58, u); if (r >= 1 && !da) { da = true; S.fort = true; schwappt(st, W[0], W[1] + 26, .7); st.shake(3); st.run(2.2, (_, p) => { st.world.brunnen = 1.9 * (1 - weich(p)); }); }
      return { x: X, y: Y - 66 * Math.sin(Math.min(1, r * 1.1) * Math.PI * .62) + 46 * r * r, boden: Y, al: 1 - weich((r - .72) / .28), gross: 1 - .22 * u }; }); /* TON: Kugel rollt über Stein, kurze Stille, tiefer Platscher */ });
    zerfaellt(st, a, { stoff: 'licht', pal: [[.92, 1, .80], [.42, .94, .32], [.03, .12, .04]], ab: 2.5, dur: 2.1, zieht: [1, 0], wind: [-150, -84], rauch: [.05, .09, .06], hell: 1.1, eigen: .45, n: 850 }); /* TON: Wasser läuft leise ab */
  },
});

// ---------- Angriffe ----------
/** Wurf: Er schleudert sie flach über das Pflaster wie einen Stein über Wasser. Zweimal springt sie auf, beim dritten Mal trifft sie, prallt hoch und rollt ganz ruhig zu ihm zurück, als gehörte sie an seine Hand. */
function wurf(st: Stage, A: Actor, z: Actor, hit: number): void {
  const ab = hit * .40, heim = .82, k = S.zeigt, g = w(A) + 6, [zx, zy] = z.at(z.size * .42), zb = z.at(0)[1] + 4, v = figur!.in(P.wirft, 'kugel', [-193, -213]), a: P2 = [A.at(0)[0] + v[0] * A.scale - 30, A.at(0)[1] + v[1] * A.scale + D / 2 - 40], e: P2 = [zx + 34, zy + D / 2], M = S;
  zeige(st, A, [{ bis: hit * .14, p: P.spannt, sq: .97 }, { bis: hit * .34, p: P.hebt, sq: 1.03, z: .55, fliegt: true }, { bis: ab + .08, p: P.wirft, wisch: true, weg: .06, z: .75 }, { bis: hit + .02, p: P.nachwurf, weg: .10, z: .1, fliegt: true }, { bis: hit + .30, p: P.l2, weg: .10, sq: .95 }, { bis: hit + heim - .06, p: P.schaut }, { bis: hit + heim + .16, p: P.faengt, sq: .97 }], bis(A, z, 2.4), .2);
  st.after(ab, () => { if (M !== S || A.dead) return; /* TON: Schwung, Gold zischt durch die Luft */
    const T = hit - ab, A1 = .34, A2 = .66; let n = 0; los(st, T + heim, q => {
      const u = q / T, x = mix(a[0], e[0], Math.min(1, u)), b = mix(g, zb, Math.min(1, u)); if (u >= A1 && n < 1 || u >= A2 && n < 2) { n++; funken(st, x, b - 4, 10, { pal: GOLD, tempo: [220, 1000], winkel: [-2.9, -1.9], boden: b + 4 }); splitter(st, x, b - 4, b + 6, 4 + Math.round(6 * k), { kraft: .6 + .4 * k, winkel: [-2.9, -.9] }); staub(st, x, b, { r: 60 + 50 * k, al: .4, farbe: STEIN }); bricht(x, b, .14 + .34 * k); st.shake(3 + 4 * k); /* TON: Gold schlägt auf Stein, zweimal */ }
      if (u < 1) { const y = u < A1 ? mix(a[1], b, (u / A1) ** 2) : u < A2 ? b - 74 * Math.sin((u - A1) / (A2 - A1) * Math.PI) : mix(b, e[1], Math.sin((u - A2) / (1 - A2) * Math.PI / 2)); return { x, y, boden: b }; }
      const p = q - T, ziel: P2 = [A.at(0)[0] - 85 * A.scale, g], faellt = .30, r = aus((p - .12) / (heim - .12)), hx = mix(e[0] + 40 * klemm(p / .2), ziel[0], r), hb = mix(zb, g, r), hoch = p < faellt ? mix(e[1], hb, (p / faellt) ** 2) - 90 * Math.sin(p / faellt * Math.PI) : hb - 16 * Math.abs(Math.sin((p - faellt) * 13)) * Math.exp(-(p - faellt) * 7); return { x: hx, y: hoch, boden: hb }; }); });
  st.after(hit, () => wuchtig(st, zx, zy, zb, .25 + .6 * k));
}
/** Satz: Er drückt sich tief in die Knie, springt höher, als ein Mensch springen kann, und schlägt sie mit beiden Händen von oben auf sein Opfer. */
function satz(st: Stage, A: Actor, z: Actor, hit: number): void {
  const k = S.zeigt, W = bis(A, z, 1.12, -.02), [zx, zb] = z.at(0), T: Satz[] = [{ bis: hit * .26, p: P.spannt, sq: .94 }, { bis: hit * .62, p: P.springt, weg: .56, z: 2.4, fliegt: true, wisch: true }, { bis: hit * .74, p: P.stemmt, weg: .80, z: 2.1, fliegt: true }, { bis: hit - .03, p: P.wuchtet, weg: .97, z: 1.1, fliegt: true }, { bis: hit + .10, p: P.schlaegt, weg: 1, wisch: true, gross: 1.06, sq: .92 }, { bis: hit + .34, p: P.presst, weg: 1, gross: 1.06 }, { bis: hit + .62, p: P.springt, weg: .30, z: 1.5, fliegt: true }, { bis: hit + .76, p: P.landet, weg: .04, sq: .93 }];
  zeige(st, A, T, W, .22); const [ax, ay] = A.at(0); st.after(hit * .26, () => { staub(st, ax, ay + 4, { r: 120, al: .5, farbe: STEIN }); splitter(st, ax, ay, ay + 8, 5, { kraft: .5 }); st.shake(3); /* TON: Absprung */ });
  st.run(hit * .72, (_, u) => st.r.shadows.push([mix(ax, zx + 40, u), mix(ay, zb, u) + 4, 60, .6]), hit * .26);
  st.after(hit, () => { wuchtig(st, zx - 6, z.at(z.size * .3)[1], zb, .5 + .5 * k); bricht(zx, zb + 6, .35 + .4 * k); /* TON: schwerer Einschlag, Pflaster bricht */ }); st.after(hit + .64, () => { if (!A.dead) { staub(st, A.at(0)[0], ay + 4, { r: 90, al: .4, farbe: STEIN }); st.shake(4); } });
}
/** Ohne die Kugel: Unter ihm öffnet sich ein Kreis aus schwarzem Wasser. Er sinkt hinein, und unter dem Opfer geht derselbe Brunnen auf. Er schießt heraus, die Hand voran, und ist schon wieder fort. */
function taucht(st: Stage, A: Actor, z: Actor, hit: number): void {
  const W = bis(A, z, .62, -.10), [ax, ay] = A.at(0), [zx, zb] = z.at(0), M = S, T0 = hit * .10, weg = hit * .44, raus = hit - .06, ab = hit + .34, heim = hit + .54, ende = hit + .82;
  zeige(st, A, [{ bis: weg, p: P.duckt, sq: .95 }, { bis: raus - .02, p: P.duckt, weg: 1 }, { bis: hit + .12, p: P.greift, weg: 1, gross: 1.06 }, { bis: heim - .01, p: P.greift2, weg: 1, gross: 1.06 }, { bis: heim + .02, p: P.lauert2, weg: 0 }, { bis: ende, p: P.l2 }], W, .1);
  st.run(ende + .3, q => { if (M !== S) return; if (A.dead) { S.tief = 0; return; }
    S.tief = q < T0 ? 0 : q < weg ? ((q - T0) / (weg - T0)) ** 1.6 : q < raus ? 1 : q < hit + .02 ? 1 - weich((q - raus) / (hit + .02 - raus)) : q < ab ? 0 : q < heim ? weich((q - ab) / (heim - ab)) : 1 - weich((q - heim) / (ende - heim - .04)); if (q >= ende) S.tief = 0;
    brunnen(st, ax, ay + 2, 118, q < weg + .1 ? klemm(q / (T0 + .05)) : q < heim - .12 ? 1 - klemm((q - weg - .1) / .16) : q < ende ? klemm((q - heim + .12) / .1) : 1 - klemm((q - ende) / .28)); const p = q < heim ? klemm((q - hit * .40) / (hit * .4)) : 1 - klemm((q - heim) / .22); brunnen(st, zx + W0, zb + 2, 124, p); });
  const W0 = 14; st.after(weg, () => { schwappt(st, ax, ay, .35); ton(st, 'froschkoenig.taucht'); }); st.after(hit - .02, () => { schwappt(st, zx + W0, zb, 1); st.shake(8); st.stoss(.04, zx, zb - 90); ton(st, 'froschkoenig.greift'); }); st.after(heim, () => { if (!A.dead) schwappt(st, zx + W0, zb, .3); }); st.after(heim + .1, () => { if (!A.dead) schwappt(st, ax, ay, .35); });
}
/** Unter dir ist der Boden gebrochen: Er reißt sie im Sprung hoch über den Kopf, wuchtet sie dir auf den Leib und hockt darauf wie ein Frosch, dann hebt er sie auf und nimmt sie wieder mit. */
function stampft(st: Stage, A: Actor, z: Actor, hit: number): void {
  const M = S, [kx, kb] = beiDir(st), [zx, zb] = z.at(0), W = bis(A, z, 1.0, .02), start: P2 = [S.o.x, S.o.y];
  zeige(st, A, [{ bis: hit * .22, p: P.duckt, sq: .93 }, { bis: hit * .52, p: P.l1, weg: .66, z: 2.5, fliegt: true, wisch: true }, { bis: hit * .82, p: P.stemmt2, weg: .92, z: 2.2, fliegt: true }, { bis: hit - .03, p: P.wuchtet, weg: 1, z: 1.4, fliegt: true }, { bis: hit + .14, p: P.hockt2, weg: 1, wisch: true, gross: 1.08, sq: .9 }, { bis: hit + .50, p: P.l2, weg: 1, gross: 1.08 }, { bis: hit + .72, p: P.springt, weg: .30, z: 1.5, fliegt: true }, { bis: hit + .88, p: P.landet, weg: .04, sq: .93 }], W, .22);
  los(st, hit * .74, q => { const u = klemm(q / (hit * .62)), m = weich((u - .45) / .55), [sx, sy] = S.steht ?? A.at(0); return { x: mix(start[0], sx + S.kugel[0] * A.scale, m), y: mix(kb - 330 * Math.sin(u * Math.PI / 2), sy + S.kugel[1] * A.scale + D / 2, m), boden: mix(kb, zb, u) }; }); void kx; st.after(hit * .02, () => { S.da = true; S.voll = false; });
  st.after(hit, () => { wuchtig(st, zx, z.at(z.size * .35)[1], zb, 1); const r = bricht(zx, zb + 6, 1); r.glut = 1.2; leuchte(st, 'schlag', zx, zb - 40, GOLD, { r: 1200, s: 1.5 }); if (M === S) { S.wert = 0; S.grab = false; } /* TON: Boden bricht, dumpfer Schlag, Steine rieseln */ }); st.after(hit + .74, () => { if (!A.dead) st.shake(4); });
}

export const FROSCH_BILD: Chefbild = {
  hit: .5, abschied: 5.7,
  look: { sprite: 'froschkoenig', size: 3.4, scale: 1.16, shadow: 88 }, platz: id => id === 'froschkoenig' ? [7.5, .25] : undefined, intro: INTRO_FROSCHKOENIG,
  lade: st => laedt ??= (async () => { toeneLaden('froschkoenig'); figur = await new Blattfigur('froschkoenig').lade(); bild = new Image(); bild.src = BILD.p_frosch_kugel!; await bild.decode(); st.maler.set('froschkoenig', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; bild = null; leinwand = null; grube = null; blatt = ''; kugelKey = ''; },
  aufbau(f) { toeneLaden('froschkoenig'); const st = f.st; S = neu(); blatt = ''; kugelKey = ''; antreten(st, 'froschkoenig'); kugelt(st); },
  schlag(f, A, ziel, hit) {
    const st = f.st, gegen = ziel === st.hero; if (S.grab && gegen) stampft(st, A, ziel, hit); else if (S.da && !S.flug) { if (S.grab) { S.grab = false; S.wert = 0; } S.art ^= 1; if (S.art || st.tempo >= 4 || st.calm) wurf(st, A, ziel, hit); else satz(st, A, ziel, hit); } else taucht(st, A, ziel, hit);
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, S.da ? GOLD[1] : MOOS[1], 'kugel', S.da ? 1.4 : -1.5); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, M = S, wert = (s.wert ?? 0) / 100, frei = !st.calm && !A.clip, sag = (t: string): void => f.ui.pop([S.o.x, S.o.y - D - 26], t, { name: '', icon: '', col: '#ffd05a' }, false);
    const hin = (): void => { const a: P2 = [S.o.x, S.o.boden]; S.da = false; zeige(st, A, [{ bis: vor * .30, p: P.spannt }, { bis: vor * .30 + .10, p: P.schiebt, wisch: true, sq: .97 }, { bis: vor + .10, p: P.schiebt }, { bis: vor + .34, p: P.duckt }], [0, 0], .12); st.after(vor * .30, () => { if (M === S) rollt(st, a, beiDir(st), vor * .70 + .08, () => { st.shake(3 + 5 * S.wert); staub(st, S.o.x, S.o.boden, { r: 80, al: .4, farbe: STEIN }); }); }); };
    if (s.was === 'kugelzu') { S.wert = wert; hin(); if (!S.erklaert) { S.erklaert = true; st.after(vor + .1, () => f.ui.banner('Die goldene Kugel', 'Jedes Glied macht sie schwerer. Stoß sie mit deinen Ketten zu ihm zurück.')); } }
    if (s.was === 'kugelweg') { // deine Kette tritt sie zurück, er fängt sie im Hocken
      S.wert = wert; S.voll = false; const [x, y] = beiDir(st), dur = .44; st.after(vor, () => { if (M !== S) return; S.da = true; funken(st, x, y - 40, 16, { pal: GOLD, tempo: [180, 860], winkel: [-1.2, .1], boden: y }); splitter(st, x, y, y + 6, 3 + Math.round(8 * S.zeigt), { kraft: .7 }); st.shake(4 + 5 * S.zeigt); leuchte(st, 'schlag', x, y - 40, GOLD, { r: 460, s: .7 }); rollt(st, [x, y], [A.at(0)[0] - 85 * A.scale, w(A) + 6], dur, () => { st.shake(3 + 5 * S.wert); }); });
      zeige(st, A, [{ bis: vor + dur * .5, p: P.blaeht }, { bis: vor + dur + .04, p: P.duckt }, { bis: vor + dur + .30, p: P.faengt, sq: .95 }, { bis: vor + dur + .5, p: P.streicht }], [0, 0], .15); }
    if (s.was === 'kugelschwer') st.after(vor, () => { if (M !== S) return; S.wert = wert; st.shake(2 + 4 * wert); splitter(st, S.o.x, S.o.boden - 2, S.o.boden + 6, 4 + Math.round(6 * wert), { kraft: .4, r: [2, 7] }); staub(st, S.o.x, S.o.boden, { r: 60 + 50 * wert, al: .35, farbe: STEIN }); funken(st, S.o.x, S.o.boden - 8, 6, { pal: GOLD, tempo: [60, 320], boden: S.o.boden + 4 }); if (S.da && !S.flug && frei) zeige(st, A, [{ bis: .34, p: P.streicht, sq: .96 }], [0, 0], .1); /* TON: Stein knirscht */ });
    if (s.was === 'kugelvoll') { S.wert = 1; if (S.da) hin(); st.after(S.da ? vor : vor + .1, () => { if (M !== S) return; S.voll = true; st.shake(8); const [x, y] = beiDir(st); splitter(st, x, y - 2, y + 8, 14, { kraft: .8 }); druck(st, x, y, 320, .7, STEIN); f.ui.banner('Der Boden bricht', 'Sie liegt bei dir. Eine Kette noch, dann ist sie bei ihm.'); /* TON: Stein reißt, tiefes Knirschen */ }); }
    if (s.was === 'kugelsturz') { // er zerrt sie an sich, weil er sie nicht hergeben will, und sie reißt ihn mit in den Boden
      S.voll = false; S.wert = 1; const d = S.flug ? klemm(S.flug.t0 + S.flug.dur - st.t, 0, .3) : 0, auf = vor + d; st.after(d, () => { if (M === S) S.da = true; }); zeige(st, A, [{ bis: d + .06, p: P.faengt }, { bis: auf - .16, p: P.zerrt, sq: 1.03, zittert: 1.6 }, { bis: auf - .03, p: P.zerrt2, zittert: 3 }, { bis: auf + .10, p: P.treff1, sq: .94 }, { bis: auf + .22, p: P.liegt2, wisch: true, sq: .9 }, { bis: auf + 1.35, p: P.liegt }, { bis: auf + 1.6, p: P.haelt }], [0, 0], .1);
      st.after(auf, () => { if (M !== S) return; S.begraben = st.t; if (!A.dead) { A.clip = null; A.benommen = st.t + B.froschkoenig.baff * WAIT; } const [x, y] = [A.at(0)[0] - 50, w(A)]; wuchtig(st, x, y - 30, y, 1); const r = bricht(x, y + 4, 1); r.glut = 1.6; leuchte(st, 'schlag', x, y - 50, GOLD, { r: 900, s: 1.1 }); st.shake(14); st.r.arena.qualm('staub', x, y - 10, 150, .7); f.ui.banner('Begraben', 'Er will sie nicht loslassen. So lange ist er schutzlos.'); /* TON: Ächzen, Gold schlägt ein, Boden bricht, Steine rieseln */ });
      st.after(auf + B.froschkoenig.baff * WAIT, () => { if (M === S && !A.dead) { S.wert = 0; S.zeigt = Math.min(S.zeigt, .5); const [x, y] = [S.o.x, S.o.boden]; staub(st, x, y, { r: 90, al: .4, farbe: STEIN }); splitter(st, x, y - 2, y + 6, 7, { kraft: .5 }); } }); }
    if (s.was === 'kugelgrab') { S.wert = 1; S.voll = true; S.grab = true; const [x, y] = beiDir(st); zeige(st, A, [{ bis: vor, p: P.blaeht }, { bis: vor + .3, p: P.duckt }], [0, 0], .05); st.after(vor, () => { st.shake(11); splitter(st, x, y - 2, y + 8, 22, { kraft: 1 }); druck(st, x, y, 420, 1, STEIN); leuchte(st, 'schlag', x, y - 20, GOLD, { r: 900, s: 1.2 }); const r = S.risse.at(-1); if (r) r.soll = 1.25; f.ui.banner('Zu schwer', 'Die Kugel begräbt dich.'); /* TON: Pflaster bricht weg */ }); }
  },
};
