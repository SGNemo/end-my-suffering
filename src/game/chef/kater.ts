/** Der Gestiefelte Kater im Kampf. Alles dreht sich um seine Strichliste: Mit einer Verbeugung kratzt er seine Wette in die Luft, ein Strich je Kettenglied.
 *  Offene Striche glühen bernsteinfarben, von deinen Ketten getilgte sind erloschen und durchtrennt. Hältst du mit, drehen sich alle um und fahren in ihn. Hältst du nicht mit, sammelt sie sein Degen ein, und er schreibt dir die Rechnung auf den Leib.
 *  Einmal stellt er sich tot, nur sein Auge verrät ihn. Kratzer, Strichliste und Degenstiche gehören nur ihm. Die Figur steckt allein in `male()`: Kommt ein 3D-Modell, wird nur sie getauscht, alles andere hängt an `spitze()` und den Orten im Feld. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { Blattfigur } from '../bossblatt.ts';
import { KATER_P, katerRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_KATER } from '../intro_kater.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
/** Bernstein, die Farbe seiner Augen. */ const GLUT: Pal = [[1, .96, .82], [1, .66, .16], [.44, .20, .02]], STAHL: Pal = [[1, 1, 1], [.86, .84, .78], [.34, .30, .24]], STAUB: V3 = [.34, .31, .26], TUSCHE: V3 = [.012, .010, .008];
const AURA = [1, 0, 0, .62, 0, 0, .12, 0, 0];
const FIGUR = HB.n + 220;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

/** Ein Strich der Wette: Mitte, Neigung, halbe Länge, wann er gekratzt und wann er getilgt wurde. */ interface Strich { x: number; y: number; rot: number; h: number; ab: number; zu: number }
interface Stand { S: Strich[]; mitte: P2; /** Offene Striche, die er gerade eingesammelt hat: Der nächste Hieb ist die Rechnung. */ kassiert: number; tot: boolean; augen: P2[]; spitze: P2; /** Wo er zuletzt gezeichnet wurde, auch mitten im Sprung: Ort und Maßstab. */ da: [number, number, number] | null; erklaert: boolean; glimmt: number }
const neu = (): Stand => ({ S: [], mitte: [0, 0], kassiert: 0, tot: false, augen: [], spitze: [-130, -53], da: null, erklaert: false, glimmt: 0 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', art = 0;

const brust = (z: Actor): P2 => z.at(z.size * .55);
/** Wo die Spitze seines Degens gerade ist, auch mitten im Sprung. */
const spitze = (A: Actor): P2 => { const [x, y, m] = S.da ?? [...A.at(0), A.scale] as const; return [x + S.spitze[0] * m, y + S.spitze[1] * m]; };

/** Ein Kratzer: dunkle Furche mit glühendem Grund, an beiden Enden spitz, leicht gebogen. `k` 0 bis 1 ist er gezogen. */
function kratz(st: Stage, a: P2, b: P2, w: number, k: number, al: number, heiss: number, pal: Pal = GLUT, bogen = .05): void {
  if (al < .01 || k <= 0) return; const n = 7, dx = b[0] - a[0], dy = b[1] - a[1], p = (u: number): P2 => { const q = Math.sin(u * Math.PI) * bogen; return [a[0] + dx * u - dy * q, a[1] + dy * u + dx * q]; };
  for (let i = 0; i < n; i++) {
    const u = i / n, v = Math.min(k, (i + 1) / n); if (u >= k) break; const P = p(u), Q = p(v), m = (u + v) / 2, d = w * (.22 + .78 * Math.sin(Math.min(1, m * 1.12 + .04) * Math.PI) ** .6);
    st.r.lines.seg(K.LINE, ...P, ...Q, d * 1.7, 4, TUSCHE, TUSCHE, TUSCHE, .8 * al); st.r.lines.seg(K.LINE, ...P, ...Q, d * .8, 5, pal[0], pal[1], pal[2], al * klemm(heiss * 1.5)); if (heiss > .05) st.r.add.seg(K.LINE, ...P, ...Q, d * .9, 16 + 10 * heiss, pal[1], pal[1], pal[2], .34 * al * heiss);
  }
}

// ---------- Die Wette ----------
const enden = (s: Strich, q = 0): [P2, P2] => { const c = Math.cos(s.rot + q), n = Math.sin(s.rot + q); return [[s.x + n * s.h, s.y - c * s.h], [s.x - n * s.h, s.y + c * s.h]]; };
/** Legt die Striche in Fünfergruppen in die Luft links über ihm, höchstens drei Gruppen je Zeile. */
function setzeWette(st: Stage, A: Actor, n: number, ab: number, dauer: number): void {
  const g = Math.ceil(n / 5), zeilen = Math.ceil(g / 3), [ax, ay] = A.at(0), B0 = 124, H = 43; S.mitte = [ax - 330, ay - 212]; S.S = [];
  for (let i = 0; i < n; i++) {
    const G = Math.floor(i / 5), z = Math.floor(G / 3), inZ = Math.min(3, g - z * 3), j = i % 5, x0 = S.mitte[0] + (G % 3 - (inZ - 1) / 2) * B0, y0 = S.mitte[1] + (z - (zeilen - 1) / 2) * 112, quer = j === 4;
    S.S.push({ x: x0 + (quer ? 0 : (j - 1.5) * 21 + 3 * (hash(i * 3 + n) - .5)), y: y0 + (quer ? 0 : 7 * (hash(i * 7 + n) - .5)), rot: quer ? -1.12 : .10 + .09 * (hash(i * 5 + n) - .5), h: (quer ? 50 : H) * (.93 + .14 * hash(i)), ab: ab + dauer * (i + .5) / n, zu: Infinity });
  }
}
function wetteZeigen(st: Stage): void {
  const t = st.t, offen = S.S.filter(s => t > s.ab && t < s.zu).length; S.glimmt += ((offen ? .45 + .55 * Math.min(1, offen / 12) : 0) - S.glimmt) * .06; st.world.striche = S.glimmt;
  S.S.forEach((s, i) => {
    const q = t - s.ab; if (q < 0) return; const z = t - s.zu, zu = z > 0, [a, b] = enden(s), heiss = zu ? Math.exp(-z * 5) * 1.4 : .62 + .9 * Math.exp(-q * 5) + (st.calm ? 0 : .08 * Math.sin(t * 2.3 + i * .8));
    kratz(st, a, b, 6.2, weich(q / .10), zu ? .55 : 1, heiss, zu ? STAHL : GLUT, .05 * (i % 2 ? 1 : -1)); if (zu && z < .12) { const [x, y] = [s.x, s.y]; st.r.add.glow(x, y, 40, STAHL[0], 1 - z / .12); }
  });
  if (offen) st.r.lights.push({ x: S.mitte[0], y: S.mitte[1] + 30, r: 430, s: .10 + .018 * Math.min(14, offen), c: GLUT[1], h: 260 });
}
/** Tilgt die ersten Striche bis `bis_`, dicht hintereinander, jeder mit einem kleinen Funken. */
function tilge(st: Stage, bis_: number): void { let k = 0; S.S.forEach((s, i) => { if (i < bis_ && s.zu === Infinity) { const d = .028 * k++; s.zu = st.t + d; st.after(d, () => N.funken(st, s.x, s.y, 4, { pal: STAHL, tempo: [60, 300], boden: s.y + 260 })); } }); }

// ---------- Figur ----------
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, matt = t < a.benommen && !a.dead, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), P = KATER_P, zuckt = a.clip?.n === 't' && t - a.clip.t0 < a.clip.hit + a.clip.back;
  const b = J?.key ?? String(Math.floor(t * 12) * 8 + (S.tot ? 1 : matt ? 2 : zuckt ? 3 : 0)); if (b !== blatt) {
    blatt = b; const M = Math.max(.6, 1.5 * st.r.quality), R = S.tot ? P.liegt : matt ? Math.floor(t * 2.6) % 3 ? P.sucht : P.klopft /* hebt seinen Hut auf und klopft ihn ab */ : zuckt ? P.treff2 : st.calm ? P.ruhe : katerRuhe(t);
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB)); S.augen = F.augen(); S.spitze = F.ort('spitze', [-130, -53]);
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), rot = J ? o.rot : o.rot * .3, k = (1 - die) * born * da; S.da = [x, y, m];
  // Stellt er sich tot, sind die Augen aus. Nur eins geht alle paar Sekunden einen Spalt auf und schaut, ob du noch hinsiehst.
  const luegt = S.tot && !a.dead ? weich(Math.sin(t * 2.4 - .6) * 3 - 1.7) : 1, auge = matt ? .3 : 1; if (wach(st, a)) S.augen.forEach(([u, v], i) => { const s = S.tot && i ? 0 : luegt * auge; if (s < .02) return; st.r.add.glow(x + u * m, y + v * m, 12, GLUT[1], .72 * s * born, .5); st.r.add.glow(x + u * m, y + v * m, 2.8, GLUT[0], 1.3 * s * born, .7); });
  if (S.kassiert && !a.dead) { const [u, v] = S.spitze, g = Math.min(1, .35 + S.kassiert * .05); st.r.add.glow(x + u * m, y + v * m, 26, GLUT[1], g); st.r.add.glow(x + u * m, y + v * m, 6, GLUT[0], g); }
  st.r.lights.push({ x, y: y - 120, r: 400, s: (S.tot ? .16 : .40) * k, c: [1, .62, .20] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [1, .66, .20], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : S.tot ? .30 + .25 * luegt : matt ? .40 : .84 + .16 * S.glimmt + (S.kassiert ? .25 : 0) + (st.calm ? 0 : .04 * Math.sin(t * 1.9)), auraM: AURA });
}

/** Getroffen reißt es ihn herum und der Hut fliegt. Am Ende fällt er wie beim ersten Mal, und wie beim ersten Mal geht sein Auge noch einmal auf. Diesmal bleibt es zu: Alle Strichlisten im Saal glühen auf und verlöschen, er wird zu schwarzem Staub im Licht des Fensters. */
bewegt('kater', {
  geht: 5.4, augenAus: 1.95,
  treff: () => [{ bis: .16, p: KATER_P.treff1, sq: 1.02 }, { bis: .36, p: KATER_P.treff2 }],
  stirbt(st, a) {
    ton(st, 'kater.ende');
    const lag = S.tot; zeige(st, a, lag ? [{ bis: .12, p: KATER_P.liegt2, zittert: 1.5 }, { bis: 9, p: KATER_P.liegt }] : [{ bis: .28, p: KATER_P.treff1 }, { bis: .62, p: KATER_P.taumelt, z: .1 }, { bis: .74, p: KATER_P.liegt2, sq: .92 }, { bis: 9, p: KATER_P.liegt }]);
    const [x, y] = a.at(0); S.kassiert = 0; S.tot = false; S.S.forEach((s, i) => { s.zu = Math.min(s.zu, st.t + .3 + .05 * i); }); st.after(2.2, () => { S.S = []; });
    if (!lag) st.after(.64, () => { st.shake(7); N.staub(st, x - 40, y + 4, { r: 170, al: .5, farbe: STAUB }); });
    st.run(3.2, (_, u) => { st.world.striche = Math.max(st.world.striche, 2.2 * weich(u * 5) * (1 - weich((u - .45) / .5))); }, .9); // im ganzen Saal
    st.after(1.7, () => leuchte(st, 'heil', x, y - 60, GLUT, { r: 1200, s: 1.1, lang: 2.6 })); zerfaellt(st, a, { stoff: 'licht', pal: [[1, .95, .78], [1, .64, .16], [.10, .07, .04]], ab: 2.15, dur: 2.2, zieht: [1, 0], wind: [-90, -120], rauch: [.10, .085, .07], hell: 1.2, eigen: .55, n: 800 });
  },
});

// ---------- Angriffe ----------
/** Der Stich selbst: eine haarfeine helle Linie, die durch das Opfer hindurchgeht, und ein kurzer Ring aus Licht, wo sie austritt. */
function stich(st: Stage, von: () => P2, z: Actor, delay: number, winkel: number, lang = 260, k = 1): void {
  st.run(.26, (_, u) => { const [cx, cy] = brust(z), c = Math.cos(winkel), s = Math.sin(winkel), al = 1 - weich((u - .25) / .75), v = von(), a: P2 = u < .3 ? v : [cx + c * 90, cy + s * 90], e: P2 = [cx - c * lang * weich(u * 5), cy - s * lang * weich(u * 5)]; st.r.lines.seg(K.LINE, ...a, ...e, 3.4 * k * al, 5, GLUT[0], GLUT[0], GLUT[1], al); st.r.add.seg(K.LINE, ...a, ...e, 3 * k, 22, GLUT[1], GLUT[1], GLUT[2], .5 * al * k); }, delay);
  st.after(delay, () => { const [cx, cy] = brust(z); N.funken(st, cx - 30 * Math.cos(winkel), cy, Math.round(12 * k), { pal: GLUT, tempo: [200, 900], winkel: [Math.PI - .5, Math.PI + .5], boden: z.at(0)[1] }); });
}
/** Ausfall: Er zieht den Degen an, und im nächsten Bild steht er schon gestreckt vor dir. */
function ausfall(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'kater.stich', hit);
  const P = KATER_P, W = bis(A, z, 2.35, -.04), s = hit / .5; zeige(st, A, takte([{ bis: .24, p: P.zieht }, { bis: .34, p: P.zieht, weg: .16 }, { bis: .44, p: P.sticht, weg: .72, wisch: true, gross: 1.04 }, { bis: .50, p: P.sticht, weg: 1, wisch: true, gross: 1.08 }, { bis: .74, p: P.sticht, weg: 1.04, gross: 1.08 }, { bis: .88, p: P.haelt, weg: 1.0 }, { bis: 1.0, p: P.zurueck, weg: .5, z: .8, wisch: true }, { bis: 1.1, p: P.zurueck, weg: .1, z: .3 }, { bis: 1.32, p: P.landet }], hit), W, .02);
  stich(st, () => spitze(A), z, hit - .02, 0, 300); const [x, y] = A.at(0); st.after(.35 * s, () => { N.staub(st, x + 30, y + 2, { r: 60, al: .42, farbe: STAUB }); }); st.after(1.12 * s, () => { if (!A.dead) N.staub(st, x, y + 2, { r: 40, al: .32, farbe: STAUB }); });
}
/** Satz von oben: Katzen springen höher, als man denkt. Er steht einen Augenblick in der Luft und fällt dann mit der Spitze voran. */
function satz(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'kater.satz', hit);
  const P = KATER_P, W = bis(A, z, 1.75, -.03), s = hit / .5; zeige(st, A, takte([{ bis: .14, p: P.duckt }, { bis: .22, p: P.hebtab, weg: .30, z: 1.7, wisch: true }, { bis: .40, p: P.springt, weg: .72, z: 2.6, gross: 1.08 }, { bis: .50, p: P.stoesst, weg: 1, z: .55, wisch: true, gross: 1.12 }, { bis: .72, p: P.stoesst, weg: 1.02, z: .22, gross: 1.12 }, { bis: .90, p: P.zurueck, weg: .5, z: 1.5, wisch: true }, { bis: 1.02, p: P.zurueck, weg: .08, z: .6 }, { bis: 1.30, p: P.landet }], hit), W, .02);
  stich(st, () => spitze(A), z, hit - .02, -.72, 190, 1.15); const [x, y] = A.at(0), [zx, zy] = z.at(0); st.after(.15 * s, () => N.staub(st, x, y + 2, { r: 90, al: .5, farbe: STAUB })); st.after(hit + .02, () => { N.staub(st, zx + 30, zy + 4, { r: 100, al: .45, farbe: STAUB }); N.splitter(st, zx + 10, zy, zy + 6, 8, { kraft: .7, r: [3, 8] }); }); st.after(1.05 * s, () => { if (!A.dead) { N.staub(st, x, y + 2, { r: 50, al: .36, farbe: STAUB }); st.shake(2); } });
}
/** Drei Stiche: Zwei gehen absichtlich am Ohr vorbei, der dritte sitzt. */
function dreiStiche(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'kater.drei', hit);
  const P = KATER_P, W = bis(A, z, 2.3, -.04); zeige(st, A, takte([{ bis: .10, p: P.zieht }, { bis: .20, p: P.stich2, weg: .92, wisch: true, gross: 1.05 }, { bis: .26, p: P.zieht, weg: .86, gross: 1.05 }, { bis: .34, p: P.stich3, weg: .96, wisch: true, gross: 1.06 }, { bis: .42, p: P.zieht, weg: .82, gross: 1.06 }, { bis: .50, p: P.sticht, weg: 1, wisch: true, gross: 1.10 }, { bis: .78, p: P.sticht, weg: 1.03, gross: 1.10 }, { bis: 1.02, p: P.grusst, weg: .55, wisch: true }, { bis: 1.18, p: P.zurueck, weg: .2, z: .5, wisch: true }, { bis: 1.34, p: P.landet }], hit), W, .02);
  const s = hit / .5; for (const [d, w, dy] of [[.18, .22, -70], [.32, -.16, 46]] as const) st.run(.2, (_, u) => { const [cx, cy] = brust(z), al = 1 - weich(u), a = spitze(A), e: P2 = [cx - 210 * Math.cos(w), cy + dy - 210 * Math.sin(w)]; st.r.lines.seg(K.LINE, ...a, ...e, 2.2 * al, 5, GLUT[0], GLUT[1], GLUT[2], .85 * al); st.r.add.seg(K.LINE, ...a, ...e, 2, 14, GLUT[1], GLUT[1], GLUT[2], .3 * al); }, d * s);
  stich(st, () => spitze(A), z, hit - .02, .05, 280);
}
/** Die Rechnung: Er huscht hindurch und schreibt seine Strichliste auf das Opfer, je mehr Striche offen waren, desto länger. Der letzte Strich geht quer. */
function rechnung(st: Stage, A: Actor, z: Actor, hit: number, n: number): void {
  ton(st, 'kater.rechnung', hit);
  const P = KATER_P, s = hit / .5, viele = Math.min(4, Math.max(1, n)), W = bis(A, z, 1.5, -.03);
  const T: Satz[] = [{ bis: .12, p: P.zieht }]; for (let i = 0; i < viele; i++) { const u = .12 + .30 * (i + 1) / viele; T.push({ bis: u, p: i % 2 ? P.stoesst : P.stich2, weg: .92 + .14 * (i % 2), z: i % 2 ? .75 : .05, wisch: true, gross: 1.07 }); }
  T.push({ bis: .50, p: P.sticht, weg: .98, wisch: true, gross: 1.14 }, { bis: .84, p: P.sticht, weg: 1.0, gross: 1.14 }, { bis: 1.05, p: P.verbeugt, weg: .7, wisch: true }, { bis: 1.24, p: P.zurueck, weg: .25, z: .7, wisch: true }, { bis: 1.40, p: P.landet }); zeige(st, A, takte(T, hit), W, .02);
  const mal = (dx: number, rot: number, h: number, d: number, w: number): void => st.run(1.15, (q, u) => { const [cx, cy] = brust(z), a: P2 = [cx + dx + Math.sin(rot) * h, cy - Math.cos(rot) * h], b: P2 = [cx + dx - Math.sin(rot) * h, cy + Math.cos(rot) * h]; kratz(st, a, b, w, weich(q / .07), 1 - weich((u - .45) / .55), .5 + 1.2 * Math.exp(-q * 5), GLUT, .07); }, d);
  for (let i = 0; i < viele; i++) mal((i - 1.5) * 40, .12 + .05 * (hash(i + n) - .5), 104 + 20 * hash(i * 3), (.12 + .30 * (i + .6) / viele) * s, 11); mal(0, -1.05, 128, hit - .02, 13);
  st.after(hit, () => { const [cx, cy] = brust(z); N.funken(st, cx, cy, 26 + 2 * n, { pal: GLUT, tempo: [200, 1000], boden: z.at(0)[1] }); });
}

export const KATER_BILD: Chefbild = {
  hit: .5, abschied: 5.6,
  look: { sprite: 'kater', size: 3.4, scale: 1.16, shadow: 92 }, platz: id => id === 'kater' ? [7.5, .25] : undefined, intro: INTRO_KATER,
  lade: st => laedt ??= (async () => { toeneLaden('kater'); figur = await new Blattfigur('kater').lade(); st.maler.set('kater', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; blatt = ''; },
  aufbau(f) { toeneLaden('kater'); const st = f.st; S = neu(); blatt = ''; art = Math.floor(Math.random() * 3); antreten(st, 'kater'); const M = S; st.run(1e6, () => { if (M === S) wetteZeigen(st); }); },
  schlag(f, A, ziel, hit) {
    const st = f.st, n = S.kassiert; S.kassiert = 0; S.tot = false; if (n) rechnung(st, A, ziel, hit, n); else { art = (art + 1) % 3; if (art === 0 || st.tempo >= 4 || st.calm) ausfall(st, A, ziel, hit); else if (art === 1) satz(st, A, ziel, hit); else dreiStiche(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, GLUT[1], 'striche', n ? 2.3 : 3.1); }); // TON: Degenstich, Satz mit Landung, drei Stiche, Kratzer der Rechnung
  },
  toene: { mitgehalten: 'kater.verlischt', verspielt: 'kater.verloren', totgestellt: 'kater.tot' },
  schritt(f, s, A, vor) {
    const st = f.st, P = KATER_P, sag = (t: string): void => f.ui.pop([S.mitte[0], S.mitte[1] + 60 + 56 * Math.ceil(S.S.length / 15)], t, { name: '', icon: '', col: '#ffb63a' }, false);
    if (s.was === 'wette') {
      const n = s.wert ?? 3, d = Math.min(.85, .16 + .05 * n); S.tot = false; zeige(st, A, [{ bis: .22, p: P.grusst }, { bis: vor + d * .6, p: P.lockt, wisch: true }, { bis: vor + d + .3, p: P.lockt2 }, { bis: vor + d + .7, p: P.verbeugt }], [0, 0], .02); setzeWette(st, A, n, st.t + .22, d); // TON: Kratzen, Strich für Strich
      st.after(.22 + d, () => { sag(`${n} Glieder`); if (!S.erklaert) { S.erklaert = true; f.ui.banner('Er wettet', `Schafft eine deiner Ketten ${n} Glieder, hat er verloren.`); } });
      S.S.forEach((q, i) => st.after(Math.max(0, q.ab - st.t), () => { ton(st, i % 5 === 4 ? 'kater.quer' : 'kater.kerbe'); N.funken(st, q.x, q.y + 20, 3, { pal: GLUT, tempo: [80, 340], winkel: [.4, 2.6], boden: q.y + 300 }); }));
    }
    if (s.was === 'mitgehalten') st.after(vor, () => { tilge(st, (s.von ?? 0) - (s.wert ?? 0)); sag(s.wert === 1 ? 'Noch einer' : `Noch ${s.wert}`); if (!st.calm && !A.clip) zeige(st, A, [{ bis: .5, p: P.mustert }]); }); // TON: Striche verlöschen
    if (s.was === 'verspielt') {
      tilge(st, 99); const L = S.S; zeige(st, A, [{ bis: Math.max(.1, vor - .02), p: P.lauscht }, { bis: vor + .22, p: P.treff1, sq: 1.04, zittert: 2 }, { bis: vor + .5, p: P.treff2, z: .12 }, { bis: vor + .62, p: P.taumelt, sq: .95 }, { bis: vor + 1.25, p: P.faucht }], [0, 0], .02);
      st.after(Math.max(0, vor - .16), () => { // alle Striche drehen sich zu ihm und fahren in ihn
        S.S = []; L.forEach((q, i) => { const d = .006 * i, zx = rnd(-46, 46), zy = rnd(-90, 80); st.run(.22, (_, u) => { const [cx, cy] = brust(A), k = weich(u * 1.05) ** 1.6, X = q.x + (cx + zx - q.x) * k, Y = q.y + (cy + zy - q.y) * k, w = Math.atan2(cy + zy - q.y, cx + zx - q.x) - Math.PI / 2, [a, b] = enden({ ...q, x: X, y: Y, rot: q.rot + (w - q.rot) * weich(u * 3) }); kratz(st, a, b, 7, 1, 1, 1.5, STAHL, 0); }, d); }); }); // TON: Klingen drehen sich, Einschlag, Hut fällt
      st.after(vor, () => { A.clip = null; A.benommen = st.t + B.kater.baff * WAIT; const [x, y] = brust(A); N.funken(st, x, y, 34, { pal: STAHL, tempo: [200, 1000], boden: A.at(0)[1] }); N.druck(st, ...A.at(0), 420, .8, STAUB); leuchte(st, 'schlag', x, y, STAHL, { r: 1000, s: 1.4 }); st.shake(10); st.welle(x, y, 520, 14, .4); f.ui.banner('Wette gewonnen', 'Ohne Hut fehlt ihm die Haltung. Jetzt ist er kurz schutzlos.'); });
    }
    if (s.was === 'kassiert') { // die offenen Striche fliegen an die Spitze seines Degens
      S.kassiert = Math.max(1, s.wert ?? 1); const O = S.S.filter(q => st.t < q.zu); S.S = []; zeige(st, A, [{ bis: vor + .3, p: P.fasst }], [0, 0], .02); sag(s.wert === 1 ? 'Ein Strich offen' : `${s.wert} Striche offen`);
      O.forEach((q, i) => st.run(.3, (_, u) => { const [cx, cy] = spitze(A), k = weich(u) ** 1.8, X = q.x + (cx - q.x) * k, Y = q.y + (cy - q.y) * k + 40 * Math.sin(u * Math.PI), h = q.h * (1 - .8 * k), [a, b] = enden({ ...q, x: X, y: Y, h, rot: q.rot + 2.4 * k }); kratz(st, a, b, 6.2 * (1 - .6 * k), 1, 1, 1, GLUT, 0); }, .015 * i)); st.after(.32, () => { const [x, y] = spitze(A); leuchte(st, 'schlag', x, y, GLUT, { r: 520, s: .8 }); N.funken(st, x, y, 10, { pal: GLUT, tempo: [80, 420], boden: A.at(0)[1] }); }); // TON: Striche schnellen an den Degen
    }
    if (s.was === 'totgestellt') {
      const [x, y] = A.at(0); A.benommen = 0; S.S.forEach((q, i) => { q.zu = Math.min(q.zu, st.t + .03 * i); }); const alt = S.S; st.after(1.4, () => { if (S.S === alt) S.S = []; }); zeige(st, A, [{ bis: vor + .1, p: P.treff1, zittert: 1.5 }, { bis: vor + .42, p: P.taumelt, z: .08 }, { bis: vor + .52, p: P.liegt2, sq: .92 }, { bis: vor + .62, p: P.liegt }], [0, 0], .02); // TON: Er fällt, danach Stille
      st.after(vor + .3, () => { S.tot = true; }); st.after(vor + .43, () => { st.shake(6); N.staub(st, x - 30, y + 4, { r: 150, al: .5, farbe: STAUB }); f.ui.banner('Er rührt sich nicht mehr', 'Oder?'); });
    }
    if (s.was === 'aufgesprungen') { S.tot = false; zeige(st, A, [{ bis: .10, p: P.liegt2, zittert: 1 }, { bis: vor * .8, p: P.faucht2, wisch: true, zittert: .5 }, { bis: vor + .12, p: P.springt, z: .9, wisch: true, gross: 1.05 }, { bis: vor + .4, p: P.landet, sq: .95 }], [0, 0], .02); st.after(vor, () => { const [x, y] = brust(A); leuchte(st, 'heil', x, y, GLUT, { r: 980, s: 1.2 }); N.glut(st, x, y, 26, { pal: GLUT, weit: 130 }); N.druck(st, ...A.at(0), 360, .6, STAUB); st.shake(6); f.ui.banner('Totgestellt!', 'Sein zweites Leben. Dieses ist das letzte.'); }); } // TON: Fauchen, Sprung
  },
};
