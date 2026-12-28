/** Der Menschenfresser im Kampf. Er ist zu groß für das Bild, man sieht immer nur ein Stück: eine Hand, einen Stiefel, ein Gesicht. Was gerade da ist und wie weit es schon zurückweicht, ist die ganze Anzeige, nie ein Balken.
 *  Die Hand schnippt, patscht oder packt zu. Der Stiefel tritt und hinterlässt Abdrücke im Pflaster, sein Schatten ist schon da, bevor er fällt. Stolpert er, stützt er sich auf, und sein Gesicht füllt das Loch im aufgerissenen Haus.
 *  Größe, der wandernde Schatten, Stiefelabdrücke und das Fenster, in dem jemand das Licht löscht, gehören nur ihm. Die Hände der Marionette führen Fäden, seine greifen selbst. Figur gezeichnet (`FRESSER_P`). Eigene Töne fehlen noch (Ton-KI des Auftraggebers), die Stellen sind mit TON markiert. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { Blattfigur } from '../bossblatt.ts';
import type { Blattpose } from '../bossblatt.ts';
import { FRESSER_P as P, fresserRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_MENSCHENFRESSER } from '../intro_menschenfresser.ts';
import { druck, splitter, staub } from '../natur.ts';
import { antreten, bewegt, eigenesEnde, jetzt, maleSatz, nachglut, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const BERNSTEIN: Pal = [[1, .92, .70], [1, .60, .16], [.40, .17, .03]], KNOCHEN: Pal = [[1, .96, .88], [.88, .70, .48], [.20, .12, .07]], STEIN: V3 = [.34, .35, .37];
/** Farbe seiner Aura als Matrix wie ROSA in stage.ts: Kupfer wie ein Abend, an dem etwas brennt. */ const AURA = [.95, .05, 0, .50, .08, 0, .24, 0, 0];
/** Bildplätze ab HB.n + 290 (bis + 299): Figur, Stiefelabdruck. */ const FIGUR = HB.n + 290, ABDRUCK = HB.n + 291;
/** Wo Hand und Stiefel stehen, und wo er steht, solange sein Gesicht im Haus liegt. */ const HEIM: P2 = [7.5, .25], HAUS: P2 = [7.45, 3.2];
/** So hoch ist aus dem Bild. */ const FORT = 14;
/** Das Loch in der Stirnwand in Bildpunkten, aus dem gerechneten Bild abgelesen (`tools/art/platz/dorf.py`, `loch`). Wer das Haus verschiebt, liest es neu ab. */
const LOCH: P2[] = [[1323, 97], [1341, 113], [1354, 159], [1316, 132], [1294, 133], [1292, 178], [1268, 185], [1279, 212], [1303, 214], [1333, 231], [1334, 240], [1267, 236], [1274, 259], [1268, 297], [1253, 300], [1256, 334], [1278, 339], [1278, 366], [1318, 366], [1312, 379], [1277, 386], [1282, 404], [1298, 421], [1391, 425], [1485, 420], [1512, 436], [1540, 425], [1646, 430], [1664, 413], [1667, 382], [1687, 363], [1637, 347], [1637, 339], [1676, 334], [1685, 280], [1698, 264], [1711, 245], [1643, 231], [1603, 222], [1604, 213], [1669, 210], [1681, 180], [1675, 158], [1643, 154], [1640, 122], [1587, 151], [1599, 125], [1591, 107], [1551, 103], [1544, 87], [1381, 84]];
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

interface Abdruck { x: number; y: number; t0: number; rot: number; k: number }
interface Stand { /** 0 Hand, 1 Stiefel, 2 Gesicht. */ teil: number; /** Wie weit es vertrieben ist, Ziel und gezeigt. */ druck: number; zeigt: number; /** Er ist gerade ganz aus dem Bild. */ weg: boolean; /** Gesicht im Loch, 0 bis 1. */ blick: number; packt: boolean; schreitet: boolean; art: number; spuren: Abdruck[]; erklaert: number; fenster: number; ruck: number }
const neu = (): Stand => ({ teil: 0, druck: 0, zeigt: 0, weg: false, blick: 0, packt: false, schreitet: false, art: Math.floor(rnd(0, 2)), spuren: [], erklaert: 0, fenster: 1, ruck: 0 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', maske: Zeichnung | null = null;

// ---------- Boden, Schatten, Staub ----------
/** Der Abdruck im Pflaster: Sohle und Absatz, eingedrückt, am Rand aufgeworfene Steine. Von schräg oben, einmal gemalt. */
function abdruck(): Zeichnung {
  const M = 1.5, c = document.createElement('canvas') as Zeichnung; c.width = HB.w * M; c.height = HB.h * M; const g = c.getContext('2d')!; g.scale(M, M); g.translate(HB.x, HB.y - 14); g.scale(1, .40); let z = 7; const r = (): number => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  // Umriss einer Sohle, die Spitze zeigt nach links: Ballen, schmale Mitte, dann der Absatz für sich
  const ballen: P2[] = [[-172, 4], [-164, -34], [-132, -56], [-86, -60], [-38, -48], [6, -36], [36, -32], [38, 34], [4, 38], [-40, 50], [-90, 62], [-138, 54], [-166, 34]], absatz: P2[] = [[62, -40], [106, -44], [130, -26], [136, 4], [128, 32], [104, 46], [62, 42]];
  const zug = (P_: P2[], w: number): void => { const mx = P_.reduce((a, q) => a + q[0], 0) / P_.length, my = P_.reduce((a, q) => a + q[1], 0) / P_.length, e = P_.map(([x, y]) => { const l = Math.hypot(x - mx, y - my) || 1; return [x + (x - mx) / l * w, y + (y - my) / l * w] as P2; }); g.beginPath(); e.forEach((q, n) => { const v = e[(n + 1) % e.length]!, h: P2 = [(q[0] + v[0]) / 2, (q[1] + v[1]) / 2]; n ? g.quadraticCurveTo(q[0], q[1], h[0], h[1]) : g.moveTo(h[0], h[1]); }); g.quadraticCurveTo(e[0]![0], e[0]![1], (e[0]![0] + e[1]![0]) / 2, (e[0]![1] + e[1]![1]) / 2); g.closePath(); };
  // Abgesenkter Grund ringsum, weich
  for (const w of [34, 24, 15, 7]) for (const T of [ballen, absatz]) { zug(T, w); g.fillStyle = 'rgba(6,7,11,.13)'; g.fill(); }
  // Kurze Sprünge im Pflaster, sie folgen den Fugen
  g.lineCap = 'round'; for (let n = 0; n < 9; n++) { const a = r() * Math.PI * 2; let x = -20 + 168 * Math.cos(a), y = 62 * Math.sin(a), d = a; g.strokeStyle = 'rgba(5,6,9,.55)'; for (let k = 0; k < 3; k++) { g.lineWidth = 3.4 - k; g.beginPath(); g.moveTo(x, y); d = a + (r() - .5) * 1.5; x += (12 + 12 * r()) * Math.cos(d); y += (16 + 14 * r()) * Math.sin(d); g.lineTo(x, y); g.stroke(); } }
  for (const T of [ballen, absatz]) {
    zug(T, 0); g.save(); g.clip(); g.fillStyle = 'rgba(9,10,15,.80)'; g.fillRect(-300, -200, 600, 400);
    g.fillStyle = 'rgba(58,64,78,.34)'; for (let n = 0; n < 60; n++) { const x = -175 + 315 * r(), y = -60 + 122 * r(), w = 9 + 9 * r(); g.beginPath(); g.ellipse(x, y, w, w * .9, r() * 3, 0, Math.PI * 2); g.fill(); } // zerdrückte Steine am Grund
    g.strokeStyle = 'rgba(3,4,6,.46)'; g.lineWidth = 9; for (let x = -190; x < 160; x += 30) { g.beginPath(); g.moveTo(x, -70); g.lineTo(x + 12, 0); g.lineTo(x, 70); g.stroke(); } // Profil
    const v = g.createLinearGradient(0, -62, 0, 40); v.addColorStop(0, 'rgba(0,0,0,.88)'); v.addColorStop(.45, 'rgba(0,0,0,.25)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(-300, -200, 600, 400); g.restore(); // die hintere Kante wirft Schatten hinein
    zug(T, 1); g.strokeStyle = 'rgba(112,122,142,.30)'; g.lineWidth = 3; g.save(); g.beginPath(); g.rect(-300, 6, 600, 200); g.clip(); zug(T, 1); g.stroke(); g.restore(); // vorn fängt der Rand Licht
  }
  // Aufgeworfene Steine am Rand: Oberseite hell, darunter ihr Schatten
  for (let n = 0; n < 64; n++) { const T = r() < .74 ? ballen : absatz, m = Math.floor(r() * T.length), a = T[m]!, b = T[(m + 1) % T.length]!, u = r(), mx = T === ballen ? -66 : 98, x0 = a[0] + (b[0] - a[0]) * u, y0 = a[1] + (b[1] - a[1]) * u, l = Math.hypot(x0 - mx, y0) || 1, d = 5 + 20 * r() ** 2, x = x0 + (x0 - mx) / l * d, y = y0 + y0 / l * d, w = 4 + 7 * r(), h = 46 + 44 * r(), rot = r() * 3, e = [0, 1, 2, 3, 4].map(() => .72 + .5 * r()); for (const [oy, f] of [[6, 'rgba(3,4,7,.6)'], [0, `rgb(${h * .9 | 0},${h * .96 | 0},${h * 1.1 | 0})`]] as const) { g.fillStyle = f; g.beginPath(); e.forEach((q, k) => { const an = k / 5 * Math.PI * 2 + rot; g.lineTo(x + w * q * Math.cos(an), y + oy + w * 1.5 * q * Math.sin(an)); }); g.closePath(); g.fill(); } }
  c.gemalt = true; return c;
}
/** Etwas sehr Großes trifft den Boden: Das Pflaster springt, von den Dächern rieselt es, im Fenster zuckt das Licht. */
function bebt(st: Stage, x: number, b: number, k: number): void {
  st.shake(6 + 12 * k); staub(st, x - 90 * k, b, { r: 90 + 110 * k, al: .55, farbe: STEIN, zieht: -60 }); staub(st, x + 90 * k, b, { r: 90 + 110 * k, al: .55, farbe: STEIN, zieht: 60 }); splitter(st, x, b - 6, b + 8, Math.round(8 + 18 * k), { kraft: .5 + .5 * k, r: [3, 10] }); druck(st, x, b, 260 + 260 * k, .5 + .6 * k, STEIN);
  leuchte(st, 'schlag', x, b - 60, KNOCHEN, { r: 520 + 320 * k, s: .7 + .5 * k }); st.r.arena.qualm('staub', x, b - 20, 120 + 90 * k, .4 + .4 * k); rieselt(st, k); fensterZuckt(st, .4 + .5 * k);
}
/** Mörtel und Schiefer von den Dächern links und vom Rand des Lochs. */
function rieselt(st: Stage, k: number): void { if (st.tempo >= 4) return; for (const [x, y, b] of [[330, 130, 330], [560, 120, 300], [1330, 100, 470], [1620, 110, 470]] as const) { staub(st, x + rnd(-40, 40), y, { r: 40 + 50 * k, al: .30, farbe: STEIN, steig: -70, dur: 1.3 }); splitter(st, x + rnd(-50, 50), y, b, 2 + Math.round(4 * k), { kraft: .12, r: [2, 6], delay: rnd(0, .12) }); } }
function fensterZuckt(st: Stage, k: number): void { const M = S; st.run(.7, (_, p) => { if (M === S) S.ruck = Math.max(S.ruck, k * (1 - p) * (.6 + .4 * Math.sin(p * 40))); }); }
function tritt_(st: Stage, x: number, y: number, rot = 0): void { S.spuren.push({ x, y, t0: st.t, rot, k: rnd(.94, 1.06) }); if (S.spuren.length > 4) S.spuren.shift(); }
/** Läuft den ganzen Kampf: Schatten von oben, Abdrücke, Fenster. */
function dorf(st: Stage): void {
  const M = S; let zuvor = st.t; st.run(9e5, () => {
    if (M !== S) return; const dt = klemm(st.t - zuvor, 0, .1); zuvor = st.t; S.zeigt += (S.druck - S.zeigt) * Math.min(1, dt * 5); st.world.fenster = Math.max(0, S.fenster - S.ruck); S.ruck = 0;
    const e = st.einschlag; if (!e || performance.now() - e.t0 > e.dur) for (const s of S.spuren) { // in Einschlagbildern stünden sie als schwarze Fetzen im Blatt
      const k = klemm((st.t - s.t0) / .05); st.r.sprites.push({ atlas: 'hero', f: String(ABDRUCK), x: s.x, y: s.y, z: -9e3, rot: s.rot, sq: 1, scale: 1.12 * s.k, flip: 1, al: .92 * k, hi: .2, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: KNOCHEN[1], left: false, ghost: 0 }); }
  });
}
/** Der Schatten kommt zuerst: Er wird enger und dunkler, je näher das Ding ist, das ihn wirft. */
function schattenVon(st: Stage, x: number, y: number, dur: number, r = 190): void { st.run(dur, (_, p) => { const k = p * p; for (const u of [-.55, 0, .55]) st.r.shadows.push([x + u * r * (1.5 - .7 * k), y + 6, r * (1.45 - .65 * k), .30 + .65 * k]); }); }

// ---------- Figur ----------
/** Das Gesicht steckt hinter der Wand: Was außerhalb des Lochs läge, fehlt, zum Rand hin wird es dunkel. Sein leuchtender Umriss und der Schein hinter ihm sind hier gemalt, die Aura des Zeichners liefe sonst an der Bruchkante entlang und er sähe ausgeschnitten aus. */
function imLoch(c: Zeichnung, M: number, x: number, y: number, m: number): Zeichnung {
  const z = maske ??= document.createElement('canvas') as Zeichnung; if (z.width !== c.width || z.height !== c.height) { z.width = c.width; z.height = c.height; } const g = z.getContext('2d')!, X = (u: number): number => (HB.x + (u - x) / m) * M, Y = (v: number): number => (HB.y + (v - y) / m) * M;
  const male = (q: HTMLCanvasElement, dunkel: boolean): void => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, z.width, z.height); g.save(); g.beginPath(); for (const [u, v] of LOCH) g.lineTo(X(u), Y(v)); g.closePath(); g.clip(); if (dunkel) { const v = g.createRadialGradient(X(1500), Y(270), 30 / m * M, X(1500), Y(270), 250 / m * M), k = weich(S.blick * 1.6 - .6); v.addColorStop(0, `rgba(255,150,50,${.75 * k})`); v.addColorStop(.6, `rgba(220,110,30,${.50 * k})`); v.addColorStop(1, `rgba(120,50,10,${.16 * k})`); g.fillStyle = v; g.fillRect(0, 0, z.width, z.height); g.shadowColor = '#ffb04a'; for (const w of [26, 10, 4]) { g.shadowBlur = w / m * M; g.drawImage(q, 0, 0); } g.shadowBlur = 0; g.shadowColor = 'transparent'; } g.drawImage(q, 0, 0);
    if (dunkel) { g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round'; for (const [w, a] of [[92, .16], [64, .22], [40, .28], [20, .40]] as const) { g.strokeStyle = `rgba(3,3,5,${a})`; g.lineWidth = w / m * M; g.beginPath(); for (const [u, v] of LOCH) g.lineTo(X(u), Y(v)); g.closePath(); g.stroke(); } }
    g.restore();
  };
  male(c, true); const F = c.form; z.form = F && (() => { male(F(), false); return z; }); if (c.gemalt !== undefined) z.gemalt = c.gemalt; return z;
}
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, J = jetzt(st, a), eigen = eigenesEnde(a), M = Math.max(.7, 1.9 * st.r.quality), matt = t < a.benommen && !a.dead;
  if (!J && S.weg) return; const R = J ? J.s.p as Blattpose : st.calm ? [P.ruhe, P.steht, P.blickt][S.teil]! : fresserRuhe(t, S.teil), g = R.b[0] === 'g', boden = w2s(a.x, a.y)[1]; let m = a.scale * (J?.gross ?? 1);
  if (g) { m = a.scale * .87; x = 1545 + 5 * Math.sin(t * .7) + (matt ? 3 * Math.sin(t * 2.3) : 0); y = 596 - 470 * (1 - weich(S.blick)) + 4 * Math.sin(t * 1.1); } // sein Atem hebt und senkt es ein wenig
  else if (!a.dead) { const z = S.zeigt / 100, unruhe = st.calm ? 0 : z * z; x += (S.teil === 1 ? 54 : 44) * z + 5 * unruhe * Math.sin(t * 31); y -= (S.teil === 1 ? 0 : 16) * z + 3 * unruhe * Math.sin(t * 27 + 1); }
  const b = `${J?.key ?? `${Math.floor(t * 12) * 3 + S.teil}`}|${g ? Math.floor(t * 24) : 0}`; if (b !== blatt) { blatt = b; let c = (J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB)) as Zeichnung; if (g) c = imLoch(c, M, x, y, m); st.r.heroPic(FIGUR, c); }
  if (eigen) die = 0; const k = (1 - die) * born * (J?.sicht ?? 1), hoch = klemm((boden - y) / 700);
  if (g && wach(st, a)) for (const [u, v] of F.augen()) { if (R.b !== 'g1') break; const X = x + u * m, Y = y + v * m, p = k * weich(S.blick * 2 - 1); st.r.add.glow(X, Y, 26, BERNSTEIN[1], .62 * p, .6); st.r.add.glow(X, Y, 7, BERNSTEIN[0], .9 * p, .7); st.r.lights.push({ x: X, y: Y + 90, r: 420, s: .30 * p, c: BERNSTEIN[1] }); }
  if (!g && hoch < .9) for (const u of [-46, 30, 96]) st.r.shadows.push([x + u, boden + 6, 104 * (1 + .5 * hoch), .85 * (1 - hoch) * k]);
  st.r.lights.push({ x: x + 60, y: (g ? 260 : y - 200), r: 460, s: .36 * k, c: [1, .56, .28] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: g ? w2s(HAUS[0], HAUS[1] + 1.4)[1] : sy, rot: a.dead && !eigen || g ? 0 : o.rot * .25, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * k, hi: Math.max(o.hi, .60), wh: o.wh * .22, die, tint: o.tint, rim: BERNSTEIN[1], left: false, ghost: 0, aura: g ? 0 : a.dead ? .8 * nachglut(st, a) : .80 + (st.calm ? 0 : .04 * Math.sin(t * 1.4)), auraM: AURA });
}
const stelle = (a: Actor, [x, y]: P2): void => { a.x = x; a.y = y; };
/** Von oben auf den Platz: erst der Schatten, dann das Ding. */
const kommt = (p: Blattpose, ab: number, da: number, q: Blattpose, bis: number): Satz[] => [{ bis: ab, p, z: FORT, sicht: 0 }, { bis: da - .04, p, z: .5, fliegt: true, wisch: true }, { bis: da + .12, p: q, sq: .93 }, { bis, p: q }];
bewegt('menschenfresser', {
  geht: 6.6, augenAus: .1,
  treff: () => S.teil === 2 ? [{ bis: .30, p: P.verzerrt }, { bis: .44, p: P.verzerrt2 }] : S.teil === 1 ? [{ bis: .10, p: P.rutscht, sq: .97 }, { bis: .26, p: P.wippt }] : [{ bis: .12, p: P.zuckt, z: .35 }, { bis: .30, p: P.zuckt2, z: .2 }],
  /** Er versteht es nicht. Dann fällt noch einmal die Hand herunter, flach und schwer, und liegt still. Es wird ganz ruhig. Sie zerfällt zu Staub und Schiefer, und im Dorf geht ein Fenster nach dem anderen an. */
  stirbt(st, a) {
    const M = S, T = S.teil, faellt = T === 2 ? 1.35 : .95; S.druck = 0; S.weg = false; if (T === 2) st.run(.9, (_, p) => { if (M === S) S.blick = 1 - weich(p); });
    const vor: Satz[] = T === 2 ? [{ bis: .92, p: P.verzerrt }] : T === 1 ? [{ bis: .22, p: P.kippt, z: .3, zittert: 2 }, { bis: .55, p: P.kippt, z: FORT, fliegt: true, wisch: true }] : [{ bis: .20, p: P.zuckt, z: .3, zittert: 2 }, { bis: .50, p: P.flieht, z: FORT, fliegt: true, wisch: true }];
    st.after(T === 2 ? .92 : .5, () => { if (M === S) stelle(a, HEIM); }); zeige(st, a, [...vor, { bis: faellt - .16, p: P.faellt, z: FORT, sicht: 0 }, { bis: faellt, p: P.faellt, z: .4, fliegt: true, wisch: true }, { bis: faellt + .16, p: P.patscht, sq: .92 }, { bis: faellt + .8, p: P.schlaff }, { bis: faellt + .95, p: P.schlaff2 }, { bis: 9, p: P.schlaff }]);
    const [x, y] = w2s(...HEIM, 0); st.after(faellt - .5, () => schattenVon(st, x, y, .5, 230)); st.after(faellt, () => { if (M !== S) return; bebt(st, x, y, 1.1); st.run(.5, (_, p) => { if (M === S) S.fenster = 1 - p; }); /* TON: gewaltiger dumpfer Aufprall, Dachziegel rieseln, danach völlige Stille */ });
    zerfaellt(st, a, { stoff: 'sand', pal: [[1, .90, .72], [.80, .56, .32], [.10, .08, .09]], ab: faellt + 1.25, dur: 2.3, zieht: [1, -.2], wind: [-120, -26], schwer: 60, rauch: [.12, .12, .14], hell: .9, eigen: .75, n: 900 });
    st.run(2.6, (_, p) => { if (M === S) { S.fenster = Math.max(S.fenster, weich(p * 3)); st.world.wach = p; } }, faellt + 2.2); /* TON: ein Fensterladen, noch einer, leise Stimmen */
  },
});

// ---------- Angriffe ----------
/** Weg von seinem Platz bis zum Opfer; `vor` rückt das Stück so, dass Fingerspitze, Handfläche oder Sohle genau trifft. */
const hin = (A: Actor, z: Actor, vor: number, dy = -.12): P2 => [z.x + vor - A.x, z.y + dy - A.y];
/** Schnippen: Er nimmt sein Opfer so ernst wie einen Krümel. Der Finger spannt sich, lässt los, und wen er trifft, den fegt es über das Pflaster. */
function schnippt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const W = hin(A, z, 1.75), h = z.size * .34; zeige(st, A, [{ bis: hit * .14, p: P.l1, z: .5, weg: .25, fliegt: true }, { bis: hit * .28, p: P.l1b, z: .5, weg: .58, fliegt: true }, { bis: hit * .42, p: P.zielt, weg: .92, z: h + .5, fliegt: true, wisch: true }, { bis: hit * .90, p: P.spannt, weg: 1, z: h, zittert: 1.2 }, { bis: hit + .10, p: P.schnippt, weg: 1.03, z: h, wisch: true, gross: 1.04 }, { bis: hit + .20, p: P.zeigt, weg: 1, z: h + .1, gross: 1.04 }, { bis: hit + .36, p: P.l2, weg: .96, z: h + .3, gross: 1.03 }, { bis: hit + .54, p: P.l2b, weg: .55, z: 1.0, fliegt: true }], W, .22);
  st.after(hit * .9, () => { /* TON: kurzes Knacken eines Fingers, Luft zischt */ }); st.after(hit, () => { const [x, y] = z.at(z.size * .45), b = z.at(0)[1]; staub(st, x - 40, b, { r: 110, al: .45, farbe: STEIN, zieht: -220 }); splitter(st, x - 20, b - 6, b + 6, 7, { kraft: .7, winkel: [-3.0, -2.2] }); st.kamera.ruck(st.t, Math.PI, 26); leuchte(st, 'schlag', x, y, KNOCHEN, { r: 520, s: .8, vx: -400 }); fegt(st, z, 1.5); });
}
/** Wen er trifft, der fliegt ein Stück nach hinten und fängt sich wieder. */
function fegt(st: Stage, z: Actor, weit: number): void { if (st.calm) return; st.mod(z, .55, (p, _q, o) => { const k = p < .3 ? weich(p / .3) : 1 - weich((p - .3) / .7); o.x -= weit * k; o.z += .8 * Math.sin(Math.min(1, p * 1.7) * Math.PI) * (1 - p); o.rot -= .35 * k * (1 - p); }); }
/** Patschen: die flache Hand, wie auf eine Fliege. Sie bleibt liegen, einen Augenblick zu lang. */
function patscht(st: Stage, A: Actor, z: Actor, hit: number): void {
  const [x, b] = z.at(0); zeige(st, A, [{ bis: hit * .16, p: P.l1, z: 1.0, weg: .14, fliegt: true }, { bis: hit * .30, p: P.holt, z: 3.4, weg: .3, fliegt: true, wisch: true }, { bis: hit * .74, p: P.holt, z: 6.2, weg: 1, fliegt: true }, { bis: hit - .01, p: P.faellt, z: .5, weg: 1, fliegt: true, wisch: true }, { bis: hit + .12, p: P.patscht, weg: 1, sq: .93, gross: 1.05 }, { bis: hit + .32, p: P.liegt, weg: 1, gross: 1.05 }, { bis: hit + .48, p: P.l2, weg: .94, z: .5, gross: 1.03, fliegt: true }, { bis: hit + .66, p: P.l2b, weg: .45, z: 1.4, fliegt: true }], hin(A, z, -1.55, -.35), .24);
  schattenVon(st, x, b, hit, 170); st.after(hit, () => { bebt(st, x, b, .55); st.mod(z, .5, (p, _q, o) => { o.sq *= 1 - .55 * (1 - weich((p - .5) / .5)); }); /* TON: flacher, schwerer Schlag auf Stein */ });
}
/** Packen: Die Hand stülpt sich über das Opfer, schließt sich, hebt es hoch über die Dächer und schmettert es zurück. */
function packt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const hub = 4.4, T1 = hit * .30, T2 = hit * .44, T3 = hit * .70, [x, b] = z.at(0); zeige(st, A, [{ bis: T1 * .5, p: P.l1, weg: .45, z: .9, fliegt: true }, { bis: T1, p: P.stuelpt, weg: 1, z: .4, fliegt: true, wisch: true }, { bis: T2, p: P.schliesst, weg: 1 }, { bis: T3, p: P.klaubt2, weg: 1, z: hub, fliegt: true, wisch: true }, { bis: hit - .05, p: P.klaubt, weg: 1, z: hub * .92, fliegt: true, zittert: 2 }, { bis: hit + .12, p: P.schmettert, weg: 1, z: 0, wisch: true, gross: 1.08, sq: .94 }, { bis: hit + .34, p: P.presst, weg: 1, gross: 1.08 }, { bis: hit + .54, p: P.l2, weg: .92, z: .9, gross: 1.04, fliegt: true }, { bis: hit + .76, p: P.l2b, weg: .5, z: 1.9, fliegt: true }], hin(A, z, .1, -.2), .26);
  st.mod(z, hit + .45, (_, q, o) => { const k = q < T2 ? 0 : q < T3 ? weich((q - T2) / (T3 - T2)) : q < hit - .05 ? 1 : Math.max(0, 1 - (q - hit + .05) / .05); o.z += hub * k; o.rot += k * .22 * Math.sin(q * 34); if (q > hit) o.sq *= 1 - .35 * (1 - weich((q - hit) / .4)); });
  st.after(T1, () => { staub(st, x, b, { r: 110, al: .45, farbe: STEIN }); st.shake(5); /* TON: Finger schließen sich, Leder und Knochen */ }); st.after(hit, () => { bebt(st, x, b, 1); fegt(st, z, .7); /* TON: wuchtiger Aufschlag, Pflaster splittert */ });
}
/** Tritt: Erst steht da nur ein Schatten. Dann der Stiefel. Danach ein Loch, so lang wie ein Karren. */
function tritt(st: Stage, A: Actor, z: Actor, hit: number, fern: boolean): void {
  const W = hin(A, z, .05, -.25), [x, b] = z.at(0), M = S; S.schreitet = false; const T: Satz[] = [...(fern ? [] : [{ bis: hit * .14, p: P.wippt, sq: .97 }, { bis: hit * .46, p: P.stiefelhebt, z: FORT * .8, weg: .25, fliegt: true, wisch: true } as Satz]), { bis: hit * .72, p: P.stiefelhebt, z: FORT, weg: 1, sicht: 0 }, { bis: hit, p: P.steht, z: .2, weg: 1, fliegt: true, wisch: true }, { bis: hit + .14, p: P.stampft, weg: 1, sq: .94, gross: 1.06 }, { bis: hit + .46, p: P.steht, weg: 1, gross: 1.06 }, { bis: hit + .80, p: P.stiefelhebt, weg: 1, z: FORT, fliegt: true, wisch: true }];
  S.weg = false; const ende = hit + (fern ? 1.22 : 1.12); T.push(...(fern ? kommt(P.stuelpt, hit + .98, ende, P.ruhe, ende + .3) : kommt(P.stiefelhebt, hit + .90, ende, P.steht, ende + .3))); zeige(st, A, T, W, .1); schattenVon(st, x, b, hit, 210);
  st.after(hit, () => { if (M !== S) return; bebt(st, x, b, fern ? 1.25 : .95); tritt_(st, x + 14, b + 10); st.mod(z, .5, (p, _q, o) => { o.sq *= 1 - .6 * (1 - weich((p - .55) / .45)); }); /* TON: Stiefel schlägt ein, Stein bricht, Häuser zittern */ }); if (fern) st.run(.8, (_, p) => { if (M === S) S.fenster = weich(p); }, hit + 1.6);
  st.after(ende, () => { if (M === S && !A.dead) { const [u, v] = A.at(0); bebt(st, u, v, fern ? .3 : .5); } });
}

export const FRESSER_BILD: Chefbild = {
  hit: .5, abschied: 6.6,
  look: { sprite: 'menschenfresser', size: 3.8, scale: 2.5, shadow: 0 }, platz: id => id === 'menschenfresser' ? HEIM : undefined, intro: INTRO_MENSCHENFRESSER,
  lade: st => laedt ??= (async () => { figur = await new Blattfigur('menschenfresser').lade(); st.maler.set('menschenfresser', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; maske = null; blatt = ''; },
  leiste: a => a.sprite === 'menschenfresser' ? { p: [1500, 690], w: 220 } : undefined,
  aufbau(f) { const st = f.st; S = neu(); blatt = ''; antreten(st, 'menschenfresser'); st.r.heroPic(ABDRUCK, abdruck()); dorf(st); },
  schlag(f, A, ziel, hit) {
    const st = f.st, eile = st.tempo >= 4 || st.calm; let stiefel = false; if (S.teil === 2) { S.teil = 0; S.blick = 0; stelle(A, HEIM); }
    if (S.schreitet || S.teil === 1) { stiefel = true; tritt(st, A, ziel, hit, S.schreitet); } else if (S.packt) { S.packt = false; packt(st, A, ziel, hit); } else { S.art ^= 1; if (S.art || eile) schnippt(st, A, ziel, hit); else patscht(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, stiefel ? BERNSTEIN[1] : KNOCHEN[1], 'riese', stiefel ? 1.4 : -1.5); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, M = S, frei = !st.calm && !A.clip, heim = w2s(...HEIM, 0), da = (g: () => void) => () => { if (M === S && !A.dead) g(); };
    if (s.was === 'teilweh') { const T = S.teil; st.after(vor, da(() => { S.druck = s.wert ?? 0; if (T === 1) { staub(st, heim[0] + 60, heim[1], { r: 70, al: .4, farbe: STEIN, zieht: 80 }); splitter(st, heim[0], heim[1] - 4, heim[1] + 6, 5, { kraft: .4 }); } /* TON: Hand: scharfes Einatmen weit oben. Stiefel: Sohle rutscht über Stein */ })); if (frei) zeige(st, A, T === 1 ? [{ bis: vor + .12, p: P.rutscht, sq: .97 }, { bis: vor + .3, p: P.wippt }] : [{ bis: vor + .12, p: P.zuckt, z: .5, zittert: 1.4 }, ...(s.wert ?? 0) > 45 ? [{ bis: vor + .5, p: P.krallt, z: .3, zittert: 1 }] : [{ bis: vor + .32, p: P.zuckt2, z: .3 }]], [0, 0], .15); }
    if (s.was === 'handweg') { // die Hand fährt zurück, einen Atemzug lang ist nichts da, dann steht dort ein Stiefel
      const weg = vor + .30, an = vor + .92; S.druck = 100; zeige(st, A, [{ bis: vor * .5, p: P.zuckt, z: .4, zittert: 2 }, { bis: vor, p: P.zuckt2, z: .8, zittert: 2.4 }, { bis: weg, p: P.flieht, z: FORT, fliegt: true, wisch: true }, ...kommt(P.stiefelhebt, an - .2, an, P.steht, an + .3)], [0, 0], .1); st.after(weg, da(() => { S.teil = 1; S.druck = 0; S.zeigt = 0; schattenVon(st, heim[0], heim[1], an - weg, 230); /* TON: Luftzug nach oben, Stille */ }));
      st.after(an, da(() => { bebt(st, heim[0], heim[1], .9); tritt_(st, heim[0] + 14, heim[1] + 8); f.ui.banner('Jetzt tritt er zu', 'Die Hand ist vertrieben. Treib auch den Stiefel weg.'); /* TON: Stiefel setzt auf */ })); }
    if (s.was === 'stiefelweg') { // der Stiefel rutscht weg, er fällt nach vorn und fängt sich am Haus ab
      const weg = vor + .22, an = vor + .62; S.druck = 100; zeige(st, A, [{ bis: vor * .5, p: P.rutscht, zittert: 2 }, { bis: vor, p: P.kippt, z: .3, zittert: 3 }, { bis: weg, p: P.kippt, z: FORT, fliegt: true, wisch: true }, { bis: an, p: P.verzerrt }, { bis: an + 1.1, p: P.verzerrt }, { bis: an + 1.5, p: P.verzerrt2 }], [0, 0], .1);
      st.after(vor, da(() => { staub(st, heim[0], heim[1], { r: 170, al: .55, farbe: STEIN, zieht: 120 }); st.shake(8); /* TON: Sohle rutscht, ein Schrei von sehr weit oben */ })); st.after(weg, da(() => { S.teil = 2; S.druck = 0; S.zeigt = 0; stelle(A, HAUS); st.run(an - weg, (_, p) => { if (M === S) S.blick = p * p; }); }));
      st.after(an, da(() => { S.blick = 1; A.clip = null; A.benommen = st.t + B.menschenfresser.baff * WAIT; st.shake(16); rieselt(st, 1.2); fensterZuckt(st, .9); for (const [x, y, b] of [[1330, 380, 470], [1480, 430, 500], [1640, 390, 470]] as const) { staub(st, x, y, { r: 130, al: .5, farbe: STEIN, zieht: (x - 1480) * .5 }); splitter(st, x, y, b, 9, { kraft: .7, r: [4, 12] }); } leuchte(st, 'schlag', 1480, 300, BERNSTEIN, { r: 900, s: 1.1 }); f.ui.banner('Er ist gestolpert', 'Sein Gesicht liegt im Haus. So lange ist er schutzlos.'); /* TON: das Haus kracht, Atem ganz nah */ })); }
    if (s.was === 'augezu') { S.druck = 0; A.benommen = 0; st.run(.45, (_, p) => { if (M === S && S.teil === 2) S.blick = 1 - weich(p); }, vor * .4); const an = vor + .85; zeige(st, A, [{ bis: vor * .4 + .46, p: P.blickt }, ...kommt(P.stuelpt, an - .2, an, P.ruhe, an + .3)], [0, 0], .1); st.after(vor * .4 + .46, da(() => { S.teil = 0; S.blick = 0; stelle(A, HEIM); schattenVon(st, heim[0], heim[1], an - vor * .4 - .46, 170); rieselt(st, .5); })); st.after(an, da(() => bebt(st, heim[0], heim[1], .35))); /* TON: Balken knacken, er richtet sich auf */ }
    if (s.was === 'gepackt') { S.packt = true; zeige(st, A, [{ bis: vor * .5, p: P.hebt, z: 1.4, fliegt: true }, { bis: vor + .9, p: P.krallt2, z: 3.0, fliegt: true, zittert: .8 }], [-2.5, 0], .3); st.after(vor, da(() => { rieselt(st, .3); f.ui.banner('Er packt zu', 'Zu langsam. Treib die Hand schneller weg.'); /* TON: Mantelstoff über den Dächern, tiefes Summen */ })); }
    if (s.was === 'siebenmeilen') { // ein Schritt: Er ist fort. Jemand löscht das Licht. Weit weg setzt der Stiefel auf, und dann ist der Schatten schon über euch
      S.schreitet = true; S.druck = 0; zeige(st, A, [{ bis: vor * .35, p: P.wippt, sq: .96 }, { bis: vor * .85, p: P.stiefelhebt, z: FORT, fliegt: true, wisch: true }], [0, 0], .02); st.after(vor * .30, da(() => { bebt(st, heim[0], heim[1], .4); tritt_(st, heim[0] + 14, heim[1] + 8); })); st.after(vor * .85, da(() => { S.teil = 0; S.zeigt = 0; S.weg = true; st.run(.18, (_, p) => { if (M === S) S.fenster = 1 - p; }); f.ui.banner('Siebenmeilenstiefel', 'Ein Schritt, und er ist woanders.'); }));
      st.after(vor + .30, da(() => { st.shake(4); rieselt(st, .4); /* TON: ferner, dumpfer Schritt */ })); st.after(3.4, () => { if (M === S && S.weg) { S.weg = false; S.schreitet = false; S.fenster = 1; } }); }
  },
};
