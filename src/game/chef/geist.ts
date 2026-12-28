/** Der Geist im Glas im Kampf. Seine Größe ist sein Zustand: Er quillt aus einer alten Flasche, wächst sichtbar, schrumpft unter jedem Schaden, und ganz klein reißt ihn der Flaschenhals wieder ein. Kein Balken, man sieht es ihm an.
 *  Flasche, Korken und Scherben sind echt (`tools/art/quellen/flasche.py`), er selbst ist gezeichnet (`GEIST_P` in `bossposen.ts`). Glas, violetter Rauch und der Größenwechsel gehören nur ihm.
 *  Drei Angriffe: Er stürzt als Rauch durch das Opfer hindurch, er stülpt ihm eine Flasche über, und ganz groß rollt er als Woge über alle.
 *  Eigene Töne fehlen noch (Ton-KI des Auftraggebers), ihre Stellen sind mit TON markiert. */
import { toeneLaden } from '../audio.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import { GEIST_P as P, mitRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_GEIST } from '../intro_geist.ts';
import { RAUCH, blatt as wolke, rauch, splitter, staub } from '../natur.ts';
import type { Satz } from '../posen.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
const LILA: Pal = [[.96, .92, 1], [.52, .26, 1], [.13, .03, .44]], GRUEN: readonly [V3, V3] = [[.03, .16, .09], [.62, .92, .76]], QUALM: V3 = [.30, .20, .46], DUNKEL: V3 = [.15, .10, .24];
/** Kaltes, blasses Violett, heller als beim Kerzenprinz. */ const AURA = [.34, .04, .22, .10, .16, .20, .22, .10, .92];
/** Bildplätze ab HB.n + 210: Figur, dann die sechs Felder aus `p_geist_glas`. */ const FIGUR = HB.n + 210, GLAS = HB.n + 211;
/** Felder: ganz, erster Sprung, voller Risse, zerbrochener Fuß, Korken, abgebrochener Hals. */ const RISSIG = 2, FUSS = 3, KORK = 4, HALS = 5;
/** Größe der Flasche (Maßstab der Bilder), ihre Höhe in Bildpunkten bei Maßstab 1, halbe Breite ihres Bodens und wo der im Bild liegt. Sie steht immer unter und hinter ihm, nie davor: Er steigt aus ihrem Hals auf. */ const KLEIN = .27, GROSS = .56, HOCH = 545, HALB = 118, BODEN = 10;
/** Sitzt er darin, wächst die Flasche: Dann ist sie das, worauf man schaut. */ let FL = KLEIN;
/** Wie groß er bei jeder der fünf Größen gezeichnet wird. */ const MASS = [.62, .76, .90, 1.02, 1.14], IMGLAS = .84;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, aus = (x: number): number => 1 - (1 - klemm(x)) ** 3, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

interface Stand { gross: number; ist: number; drin: number | null; sog: { t0: number; dur: number } | null; raus: number; riss: number; hin: boolean; kork: { wie: 'zu' | 'fliegt' | 'kommt'; t0: number }; kipp: number; vkipp: number; hub: number; vhub: number; ruck: number; zuletzt: number; qualm: number; woge: number; erklaert: boolean; augen: P2[]; saum: P2 }
const neu = (): Stand => ({ gross: 2, ist: MASS[1]!, drin: null, sog: null, raus: -9, riss: 0, hin: false, kork: { wie: 'zu', t0: -9 }, kipp: 0, vkipp: 0, hub: 0, vhub: 0, ruck: 2.6, zuletzt: -1, qualm: 0, woge: 0, erklaert: false, augen: [], saum: [0, -12] });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', glas: HTMLImageElement | null = null, art = 0;

// ---------- Glas ----------
/** Zeichnet ein Feld aus dem Glasbild. (x, y) ist der Boden der Flasche, bei Korken und Hals die Mitte. */
function stueck(st: Stage, f: number, x: number, y: number, m: number, o: { z?: number; al?: number; rot?: number; hell?: number; rand?: V3 } = {}): void {
  const rot = o.rot ?? 0, mitte = f === KORK || f === HALS, u = (mitte ? 170 : BODEN - 120) * m; // Fußpunkt des Bilds liegt 120 über seinem unteren Rand
  st.r.sprites.push({ atlas: 'hero', f: String(GLAS + f), x: x - Math.sin(rot) * u, y: y + Math.cos(rot) * u, z: o.z ?? 1e4, rot, sq: 1, scale: m, flip: 1, al: o.al ?? 1, hi: o.hell ?? .85, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: o.rand ?? [0, 0, 0], left: false, ghost: 0 });
}
/** Glas zerspringt: große und feine Scherben, Staub aus Glas, kaltes Licht. */
function klirrt(st: Stage, x: number, y: number, boden: number, k: number): void {
  splitter(st, x, y, boden, Math.round(26 * k), { stoff: 'glas', farbe: GRUEN, kraft: .75 + .25 * k, r: [5, 22], liegt: 2.2 }); splitter(st, x, y - 30 * k, boden, Math.round(18 * k), { stoff: 'glas', farbe: [[.10, .26, .18], [.86, 1, .94]], kraft: 1.1, r: [2, 7] });
  leuchte(st, 'schild', x, y, LILA, { r: 760 * k, s: 1.4, h: 90 }); staub(st, x, boden, { r: 120 * k, al: .35, farbe: [.44, .50, .50] });
}
// ---------- Die Flasche steht mit Gewicht auf dem Stein ----------
/** Ein Stoß gegen die Flasche: `v` kippt sie (negativ nach links zum Helden), `hoch` lässt sie hüpfen. */
const stoesst = (st: Stage, v: number, hoch = 0): void => { if (st.calm) return; S.vkipp += 1.7 * v; if (hoch) { S.vhub = Math.max(S.vhub, hoch); S.hub = Math.max(S.hub, .1); } };
/** Sie kippelt wie echtes Glas: Es zieht sie immer auf ihren Boden zurück, und jedes Aufsetzen nimmt ihr Schwung. */
function kippelt(dt: number): void {
  for (let n = Math.ceil(dt / .01), h = dt / Math.max(1, n); n > 0; n--) {
    if (S.kipp || S.vkipp) { const vor = S.kipp; S.vkipp -= Math.sign(S.kipp || S.vkipp) * 6.5 * h; S.kipp += S.vkipp * h; if (Math.abs(S.kipp) > .34) { S.kipp = .34 * Math.sign(S.kipp); S.vkipp *= -.2; } if (vor && Math.sign(vor) !== Math.sign(S.kipp)) { S.vkipp *= .62; if (Math.abs(S.vkipp) < .16) S.kipp = S.vkipp = 0; } }
    if (S.hub > 0) { S.vhub -= 1500 * h; S.hub += S.vhub * h; if (S.hub <= 0) { S.hub = 0; S.vkipp += (S.vkipp < 0 ? -1 : 1) * Math.min(.5, -S.vhub * .0016); S.vhub = 0; } }
  }
}
/** Mitte ihres Bodens. Sie kippt über die Kante, nicht um die Mitte. */
const flaschenort = (st: Stage, A: Actor): P2 => { const [x, y] = A.at(0), e = HALB * FL, k = S.kipp; return [x + Math.sign(k) * e * (1 - Math.cos(k)), y + 6 - e * Math.sin(Math.abs(k)) - S.hub]; };
const muendung = (st: Stage, A: Actor): P2 => { const [x, y] = flaschenort(st, A), h = HOCH * FL * (S.hin ? .26 : 1); return [x + Math.sin(S.kipp) * h, y - Math.cos(S.kipp) * h]; };
/** Wo sein Saum hängt: klein frei über dem Hals, groß sinkt er vor die Flasche und hüllt sie ein. */
const haengt = (st: Stage, A: Actor): P2 => { const [x, y] = A.at(0), g = klemm((S.ist - MASS[0]!) / (MASS[4]! - MASS[0]!)), h = HOCH * FL * (S.hin ? .26 : 1); return [x - 10 - 16 * g, y + 6 - h - 16 + (S.hin ? 10 : 92) * g * g]; };
/** Der Korken: steckt, fliegt davon und bleibt neben ihr liegen, springt beim Einsaugen zurück in den Hals. */
function korken(st: Stage, a: Actor, z: number, al: number): void {
  const M = muendung(st, a), b = a.at(0), q = st.t - S.kork.t0, L: P2 = [b[0] + 118, b[1] + 14], m = Math.max(.17, FL * .56), zeig = (x: number, y: number, rot: number, zz = z): void => stueck(st, KORK, x, y, m, { z: zz, rot, al, hell: 1.1 });
  const sitz: P2 = [M[0] + Math.sin(S.kipp) * 8, M[1] - 8 * FL / .5];
  if (S.kork.wie === 'zu') return zeig(sitz[0], sitz[1], S.kipp);
  if (S.kork.wie === 'kommt') { const u = klemm(q / .16); return zeig(L[0] + (sitz[0] - L[0]) * u, L[1] + (sitz[1] - L[1]) * u - 190 * 4 * u * (1 - u), 1.5 * (1 - u) + S.kipp * u, z + 1); }
  const u = klemm(q / .75), v = klemm((q - .75) / .28), w = klemm((q - 1.03) / .16);
  zeig(M[0] + (L[0] - 26 - M[0]) * u + 20 * v + 6 * w, M[1] + (L[1] - M[1]) * u - 300 * 4 * u * (1 - u) - 30 * 4 * v * (1 - v) - 7 * 4 * w * (1 - w), 1.5 - 9.42 * (1 - u) - .5 * Math.sin(Math.PI * v), u < 1 ? 1e4 : z + 6);
}
const ploppt = (st: Stage): void => { S.kork = { wie: 'fliegt', t0: st.t }; };
/** Ein Schwall seines Rauchs. */
const schwall = (st: Stage, x: number, y: number, k = 1, delay = 0): void => { rauch(st, x, y, { r: 74 * k, weit: 60 * k, n: 3, al: .62, dur: 1.2, steig: 50, farbe: QUALM, delay }); rauch(st, x, y - 16, { r: 46 * k, weit: 36 * k, n: 2, al: .7, dur: .9, steig: 74, farbe: DUNKEL, delay: delay + .04 }); };
/** Ein Band Rauchlicht von a nach b, windet sich. */
function band(st: Stage, a: P2, b: P2, breit: number, al: number, seite: number, saat: number): void {
  const M = 16, t = st.calm ? 0 : st.t, f = (u: number): P2 => { const h = Math.sin(Math.PI * u); return [a[0] + (b[0] - a[0]) * weich(u) + (seite + 13 * Math.sin(u * 7 - t * 2.1 + saat)) * h, a[1] + (b[1] - a[1]) * u]; }, Q: [P2, P2][] = [];
  for (let i = 0; i <= M; i++) { const u = i / M, m = f(u), n = f(u + .02), dx = n[0] - m[0], dy = n[1] - m[1], l = Math.hypot(dx, dy) || 1, w = breit * (.30 + .95 * u); Q.push([[m[0] + dy / l * w, m[1] - dx / l * w], [m[0] - dy / l * w, m[1] + dx / l * w]]); }
  st.r.add.band(K.SCHWEIF, Q, [saat + Math.floor(t * 12) * .013, 300, 1], ...LILA, al);
}

// ---------- Angriffe ----------
/** Nach `s` Sekunden quillt er wieder aus dem Hals. */
const steigt = (st: Stage, A: Actor, s: number): void => st.after(s, () => { if (!A.dead && S.drin === null) S.raus = st.t; });
/** Angriff 1: Er zerfließt, stürzt als Rauch über den Platz und mitten durch das Opfer. Danach steigt er wieder aus der Flasche. */
function sturz(st: Stage, A: Actor, z: Actor, hit: number): void {
  const w = bis(A, z, .9), s = hit / .5; zeige(st, A, takte([{ bis: .15, p: P.ballt, z: .15 }, { bis: .20, p: P.stuerzt, weg: .10, z: .2, wisch: true, gross: .9 }, { bis: .34, p: P.l1, weg: .46, z: -.1, fliegt: true, gross: .84 }, { bis: .50, p: P.faehrt, weg: .94, z: -.45, fliegt: true, gross: .82 }, { bis: .66, p: P.l2, weg: 1.30, z: -.1, fliegt: true, gross: .86, sicht: [1, 0] }, { bis: .90, p: P.faehrt2, weg: 0, sicht: 0 }, { bis: 1.24, p: P.reckt, sicht: [0, 1], sq: 1.06 }], hit), w, .25);
  const a = A.at(1.6), e = z.at(z.size * .55), [ex, ey] = z.at(0); schwall(st, a[0], a[1] + 60, .8, .10 * s);
  for (let i = 0; i < 6; i++) { const u = i / 5; rauch(st, a[0] + (e[0] - a[0]) * u + 40, a[1] + (e[1] - a[1]) * u + 20, { r: 44 + 20 * u, weit: 34, n: 2, al: .5, dur: .9, steig: 22, zieht: -110, farbe: i % 2 ? QUALM : DUNKEL, delay: (.20 + .30 * u) * s }); }
  st.run(hit, q => { const u = klemm((q - .2 * s) / (.3 * s)); if (u > 0) st.r.lights.push({ x: a[0] + (e[0] - a[0]) * u, y: a[1] + (e[1] - a[1]) * u, r: 480, s: .9, c: LILA[1] }); });
  st.after(hit, () => { schwall(st, e[0] - 30, e[1], 1.1); st.mod(z, .5, (_, q, o) => { o.tint = [.16, .07, .34, Math.max(o.tint[3], .62 * (1 - q / .5))]; }); leuchte(st, 'gift', e[0], e[1], LILA, { r: 860, s: 1.5, vx: -520, h: 70 }); st.stream([e[0] - 90, e[1]], () => muendung(st, A), LILA, 14, .42 * s, .10); staub(st, ex - 40, ey, { r: 120, al: .4, zieht: -120, farbe: [.34, .30, .44] }); st.shake(7); });
  st.after(.80 * s + .1, () => { if (!A.dead && !S.drin) { const m = muendung(st, A); schwall(st, m[0], m[1] - 20, .6); stoesst(st, .5, 90); } }); steigt(st, A, .90 * s); st.after(.20 * s, () => stoesst(st, -1.1, 60)); // er reißt sie im Losfliegen mit, sie fällt zurück
}
/** Angriff 2, sein Zeichen: Das Opfer sitzt plötzlich selbst in einer Flasche. Sie füllt sich mit seinem Rauch, er reißt an den Ketten, und sie zerspringt. */
function imGlas(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'geist.glas', hit * .48); ton(st, 'geist.zerspringt', hit);
  const s = hit / .5, da = .24 * s, h = Math.max(150, z.at(0)[1] - z.at(z.size * z.scale)[1]), m = klemm(h * 1.75 / HOCH, .46, .95); zeige(st, A, takte([{ bis: .13, p: P.breitet, z: .12, sq: 1.04 }, { bis: .36, p: P.breitet, z: .22, gross: 1.03 }, { bis: .43, p: P.reisst, wisch: true }, { bis: .80, p: P.reisst, sq: .97, zittert: .5 }, { bis: 1.12, p: P.l2, gross: 1.04 }], hit));
  st.run(hit, q => { const [x, y] = z.at(0), u = klemm(q / da), fall = u * u, Y = y + 14 - 420 * (1 - fall), voll = weich((q - da) / (hit - da));
    stueck(st, q < hit * .82 ? 0 : 1, x, Y, m, { z: y + 40, al: klemm(u * 3), rot: .10 * (1 - fall) + (q > hit * .8 ? .012 * Math.sin(q * 90) : 0), hell: 1, rand: [.30, .16, .60] });
    if (voll > 0) { const t = st.t; for (let i = 0; i < 5; i++) { const w = i * 1.26 + t * 2.4; st.r.add.glow(x + Math.cos(w) * 58 * m, y - (40 + 210 * voll * ((i * .37 + t * .6) % 1)) * m, 74 * m, LILA[1], .34 * voll); } st.r.add.glow(x, y - 130 * m, 170 * m, LILA[2], .8 * voll); st.r.lights.push({ x, y: y - 100, r: 420, s: .9 * voll, c: LILA[1] }); } });
  st.mod(z, hit + .35, (_, q, o) => { const k = q < hit ? weich((q - da) / (hit - da)) : 1 - (q - hit) / .35; o.tint = [.13, .06, .28, Math.max(o.tint[3], .58 * k)]; });
  st.after(da, () => { const [x, y] = z.at(0); staub(st, x, y + 8, { r: 150 * m, al: .5, farbe: [.36, .33, .44] }); st.shake(5); }); 
  st.after(hit, () => { const [x, y] = z.at(0); klirrt(st, x, y - 120 * m, y + 6, 1.15); schwall(st, x, y - 110 * m, 1.3); st.shake(11);
    // Der Hals fliegt davon und dreht sich, der Fuß bleibt kurz stehen
    st.run(.75, (q, p) => stueck(st, HALS, x - 60 * q - 40, y - 210 * m - 340 * q + 900 * q * q, m * .8, { rot: -5 * q, al: 1 - p ** 3, z: y + 50 })); st.run(1.1, (_, p) => stueck(st, FUSS, x, y + 14, m, { z: y + 40, al: 1 - weich((p - .5) * 2) })); });
}
/** Angriff 3, nur ganz groß: Er löst sich auf und rollt als dunkle Woge von rechts nach links über das ganze Feld. `n`: erster oder zweiter Treffer. */
function woge(st: Stage, A: Actor, z: Actor, hit: number, erst: boolean): void {
  if (erst) ton(st, 'geist.woge');
  const s = hit / .5, w = bis(A, z, -.4), [ax, ay] = A.at(1), e = z.at(z.size * .5), boden = z.at(0)[1], weg = ax - e[0] + 420;
  zeige(st, A, takte<Satz>(erst ? [{ bis: .14, p: P.waechst, gross: 1.08, z: .3 }, { bis: .32, p: P.l1, weg: .44, z: .1, fliegt: true, gross: 1.1 }, { bis: .50, p: P.durch, weg: .92, z: -.1, fliegt: true, gross: 1.1 }, { bis: .85, p: P.durch, weg: 1.35, z: .1, fliegt: true, gross: 1.14, sicht: [1, .15] }] : [{ bis: .12, p: P.haelt, weg: 1.2, z: .1, sicht: [.2, 1], gross: 1.15 }, { bis: .50, p: P.zerrt, weg: .72, z: 0, fliegt: true, gross: 1.12 }, { bis: .72, p: P.reisst, weg: .72, z: 0, gross: 1.12, sq: .96 }, { bis: 1.0, p: P.thront, sicht: [0, 1] }], hit), w, .3);
  if (erst) for (let i = 0; i < 13; i++) { const u = i / 12, x = ax + 60 - weg * u, d = (.12 + .46 * u) * s; for (const [y, r] of [[boden - 40, 120], [boden - 170, 96], [ay - 90, 70]] as const) rauch(st, x + rnd(-30, 30), y + rnd(-26, 26), { r, weit: 60, n: 2, al: .66, dur: 1.25, steig: 26, zieht: -260, farbe: (i + r) % 2 ? QUALM : DUNKEL, delay: d }); }
  if (erst) st.after(.2 * s, () => stoesst(st, -1.4, 130)); else steigt(st, A, .72 * s);
  st.run(hit * 1.5, (q, p) => { const u = klemm(q / hit), x = ax - (ax - e[0]) * u * 1.1; st.r.lights.push({ x, y: boden - 120, r: 900, s: 1.3 * Math.sin(Math.PI * Math.min(1, p * 1.1)), c: LILA[1] }); });
  st.after(hit, () => { schwall(st, e[0], e[1], 1.6); leuchte(st, 'gift', e[0], e[1], LILA, { r: 1050, s: 1.9, vx: -700, h: 90, wetter: .25 }); st.welle(e[0], e[1], 620, 20, .5); st.stoss(.03, e[0], e[1]); st.shake(12); st.world.druck(e[0], boden, 1.6, st.t); });
}

// ---------- Figur ----------
bewegt('geist', {
  geht: 4.4, augenAus: 2.0,
  /** Ein Treffer fährt durch ihn hindurch: Er reißt auf und raucht aus der Stelle. */
  treff: (st, a) => { stoesst(st, S.drin === null ? .75 : 1.1, S.drin === null ? 0 : 60); if (S.drin === null) { const [x, y] = a.at(1.9 * S.ist + 1); rauch(st, x + 10, y - 60, { r: 40, weit: 40, n: 2, al: .5, dur: .7, steig: 40, zieht: 120, farbe: QUALM }); } return [{ bis: .13, p: P.treff1, sq: 1.03, zittert: .5 }, { bis: .30, p: P.treff2 }]; },
  /** Er vergeht in seinem eigenen Rauch. Und in den Regalen springen die Korken: Alle, die noch in Flaschen saßen, ziehen als Lichter durch das Loch im Gewölbe davon. */
  stirbt(st, a) {
    ton(st, 'geist.zerspringt');
    const [fx, fy] = flaschenort(st, a); if (S.drin !== null) { S.drin = null; S.raus = st.t; klirrt(st, fx, fy - 90, fy, 1); S.ist = MASS[1]!; } S.hin = true; S.sog = null;
    zeige(st, a, [{ bis: .22, p: P.treff1, zittert: 1.2, sq: 1.05 }, { bis: .9, p: P.zerrt }, { bis: 1.7, p: P.saugt }, { bis: 9, p: P.saugt2 }]); schwall(st, fx - 10, fy - 240, 1.2, .2); schwall(st, fx - 20, fy - 140, 1.4, .9);
    zerfaellt(st, a, { stoff: 'licht', pal: LILA, ab: 1.5, dur: 2.0, zieht: [0, 1], wind: [30, -170], rauch: QUALM, hell: 1.35, eigen: .25, n: 1000 });
    if (st.world.ort === 'gruft') st.world.frei().forEach(([x, y], i) => { const d = 1.7 + .16 * i, von: P2 = [x, y], c: Pal = i % 3 === 1 ? [[.92, 1, .95], [.24, .86, .54], [.03, .30, .16]] : LILA; st.after(d, () => st.licht(x, y, 260, c[1], 1, .5)); st.stream(von, () => [1322 + 8 * i, -30], c, 12, 1.7, d); });
    st.run(3.4, (_, p) => { st.world.seelen = 1 + 1.6 * weich(p * 2.4) - 2.2 * weich((p - .55) * 2.6); });
  },
});
/** In der Ruhe hängt er still in der Luft. Je größer, desto mehr nimmt er sich den Raum. */
const ruhe = (t: number, calm: boolean, g: number) => { const u = t % 9.6; return calm ? P.schwebt : mitRuhe(t, P, g >= 4 ? (u < 4.4 ? P.thront : u < 6.6 ? P.waechst : P.mustert) : u < 4.2 ? P.schwebt : u < 5.9 ? P.senkt : u < 7.8 ? P.mustert : P.reckt); };
/** Hinter Glas: Er drückt gegen die Wand, reißt an den Ketten, schaut hinaus. */ const gefangen = (t: number) => { const u = t % 2.1; return u < .7 ? P.greift : u < 1.3 ? P.zerrt : u < 1.6 ? P.reisst : P.haelt; };
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, dt = S.zuletzt < 0 || t < S.zuletzt ? 0 : Math.min(.1, t - S.zuletzt); S.zuletzt = t; const drin = S.drin !== null, eigen = eigenesEnde(a), J = drin && !S.sog ? null : jetzt(st, a), da = J?.sicht ?? 1; if (eigen) die = 0;
  kippelt(dt); if (!drin && !a.dead && !st.calm && (S.ruck -= dt) < 0) { S.ruck = rnd(1.8, 3.6); stoesst(st, rnd(.22, .42) * (Math.random() < .5 ? -1 : 1)); } // er zerrt an ihr, sie klackt auf dem Stein
  FL += ((drin && !a.dead ? GROSS : KLEIN) - FL) * Math.min(1, dt * 5);
  // Größe: folgt dem Schritt mit etwas Schwung, im Sog zieht es ihn in den Flaschenhals
  S.ist += (MASS[S.gross - 1]! - S.ist) * Math.min(1, dt * 5.5); const sog = S.sog ? klemm((t - S.sog.t0) / S.sog.dur) : 0, k = sog > .25 ? ((sog - .25) / .75) ** 2.2 : 0, ruckt = klemm((t - S.raus) / .5), g = S.ist * (S.raus > 0 && ruckt < 1 ? .16 + .84 * aus(ruckt) + .12 * Math.sin(Math.PI * ruckt) : 1);
  a.scale = 1.12 * (drin ? .62 : g); const key = (J?.key ?? `r${Math.floor(t * 12)}|${drin}|${S.gross}`) + (S.sog ? Math.floor(sog * 30) : '');
  if (key !== blatt) { blatt = key; const Q = Math.max(.6, 1.5 * st.r.quality) * klemm(g, 1, 1.25), p = J ? null : drin ? gefangen(t) : ruhe(t, st.calm, S.gross); st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, Q, HB) : F.male(p!, x, y, 1 / 12, t, Q, HB)); S.augen = F.augen(); S.saum = F.ort('saum', [0, -12]); }
  const a0 = a.at(0), H = haengt(st, a), [fx, fy] = flaschenort(st, a), mund = muendung(st, a), hoch = HOCH * FL, zorn = S.hin && !a.dead ? 1 : 0, wo: P2 = drin && !S.sog ? [fx + 4 + (st.calm ? 0 : 5 * Math.sin(t * 5.3)), fy - 26 + (st.calm ? 0 : 5 * Math.sin(t * 3.7))] : [x + H[0] - a0[0] + (st.calm ? 0 : 6 * Math.sin(t * .83)), y + H[1] - a0[1] + (st.calm ? 0 : 7 * Math.sin(t * 1.15))];
  if (!drin && S.raus > -8 && ruckt < 1) { const v = 1 - aus(ruckt * 1.25); wo[0] += (mund[0] - wo[0]) * v; wo[1] += (mund[1] + 10 - wo[1]) * v; } // er quillt aus dem Hals nach oben
  if (k > 0) { wo[0] += (mund[0] - wo[0]) * weich(k * 1.3); wo[1] += (mund[1] + 34 - wo[1]) * k; } const m = (drin && !S.sog ? IMGLAS * FL : 1.12 * g * (1 - .88 * k)) * (J?.gross ?? 1), al = a.al * born * da * (1 - klemm((k - .75) * 4)) * (t < S.raus ? 0 : 1), L = LILA[1];
  if (al > .01) {
    if (wach(st, a)) for (const [u, v] of S.augen) { const X = wo[0] + u * m, Y = wo[1] + v * m, w = (drin ? .7 : 1 + .4 * zorn) * al; st.r.add.glow(X, Y, 12 * Math.sqrt(m), L, .75 * w, .5); st.r.add.glow(X, Y, 3 * Math.sqrt(m), LILA[0], 1.3 * w, .7); }
    st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x: wo[0], y: wo[1], z: drin ? sy + 4 : sy - 6, rot: (a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3) + .5 * k, sq: (a.dead || J ? o.sq : 1) * (1 + 1.1 * k), scale: m, flip: 1, al, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [.56, .40, 1], left: false, ghost: 0, aura: a.dead ? .85 * nachglut(st, a) : drin ? .5 : .80 + .08 * (S.gross - 3) + .14 * zorn + (st.calm ? 0 : .04 * Math.sin(t * 1.9)), auraM: AURA });
    st.r.lights.push({ x: wo[0], y: wo[1] - 130 * m, r: 380 + 130 * g, s: (.42 + .08 * S.gross) * al, c: L });
  }
  // Sein Schweif: Er läuft unten zu Rauch aus, und der reicht bis in die Flasche. Ist sie zerbrochen, sucht der Rauch am Boden herum
  const unten: P2 = [wo[0] + S.saum[0] * m, wo[1] + S.saum[1] * m - 24 * m], ruht = Math.hypot(wo[0] - a0[0] - H[0], wo[1] - a0[1] - H[1]) < 110;
  if (!drin && !a.dead && al > .2 && ruht) {
    for (let i = 0; i < 3; i++) band(st, [mund[0] + 3 * (i - 1), mund[1] + 6], unten, (10 + 5 * i) * (.7 + .3 * g), (.62 - .10 * i) * al, 12 - 14 * i, i * 2.3);
    // Dichter Rauch quillt aus dem Hals und wird nach oben zu seinem Saum: schmal im Glas, breit an ihm
    const T = st.calm ? 0 : t * .55; for (let i = 0; i < 9; i++) { const u = (i / 9 + T) % 1, n = Math.floor(i / 9 + T), r = (15 + 40 * u * m) * (S.hin ? 1.25 : 1), sch = Math.sin(u * 5 - t * 1.6) * 9 * u; wolke(st, 0, 18 + 26 * u, mund[0] + (unten[0] - mund[0]) * u + sch, mund[1] + 8 + (unten[1] - 14 * m - mund[1] - 8) * u, r, r, RAUCH, ((i * .37 + n * .61) % 1), i % 3 ? [DUNKEL, DUNKEL, DUNKEL] : [[.40, .28, .64], [.40, .28, .64], [.40, .28, .64]], .8 * Math.sin(Math.PI * Math.min(1, u * .9 + .1)) * al, i + u * .8); }
  }
  S.qualm += dt; if (S.qualm > .16 && !a.dead && !st.calm && st.tempo < 4) { S.qualm = 0; if (drin) { /* bleibt im Glas */ } else if (ruht && al > .3) { const u = Math.random(); rauch(st, mund[0] + (unten[0] - mund[0]) * u, mund[1] + (unten[1] - mund[1]) * u, { r: 22 + 24 * u * g, weit: 14, n: 1, al: .42, dur: 1, steig: 26, farbe: u > .5 ? DUNKEL : QUALM, sanft: true }); } }
  // Die Flasche steht hinter ihm, nur wenn er darin sitzt, davor: Dann glimmt er durchs Glas
  if (born > .02) {
    const seit = drin && !S.sog ? t - S.drin! : 0, feld = S.hin ? FUSS : Math.max(S.riss, drin ? seit > 2 ? RISSIG : seit > .9 ? 1 : 0 : 0), da0 = born * (a.dead ? 1 - klemm((t - a.dead - 3.2)) : 1), vorn = drin ? sy + 8 : sy - 16;
    if (drin && !S.sog) { const p = st.calm ? 1 : .86 + .14 * Math.sin(t * 6); st.r.add.glow(fx, fy - hoch * .36, 100, LILA[2], 1.1 * p); st.r.add.glow(fx, fy - hoch * .30, 70, L, .34 * p); st.r.lights.push({ x: fx, y: fy - 70, r: 460, s: .95 * p, c: L }); if (!st.calm && Math.floor(t * 1.9) !== Math.floor((t - dt) * 1.9)) stoesst(st, rnd(.5, .8) * (Math.random() < .5 ? -1 : 1), 40); }
    // Was von ihm noch im Glas steckt, kreist darin: viel, solange er klein ist, ganz groß ist sie leer
    else if (!a.dead && !S.hin) { const voll = t < S.raus ? 1.2 : klemm(1.15 - .22 * S.gross + .1, .15, 1), T = st.calm ? 0 : t, B = 60 * FL; for (let i = 0; i < 5; i++) { const w = i * 1.257 + T * (1.5 + .2 * i), v = ((i * .31 + T * .22) % 1); st.r.add.glow(fx + Math.sin(S.kipp) * hoch * .3 + Math.cos(w) * B * (1.25 - .5 * v), fy - hoch * (.16 + .40 * v), 74 * FL, i % 2 ? L : LILA[2], (i % 2 ? .5 : 1.3) * voll * Math.sin(Math.PI * v) * da0); } st.r.add.glow(mund[0], mund[1] + 4, 30, L, .55 * da0); st.r.lights.push({ x: fx - 60, y: fy - hoch * .7, r: 300, s: .8 * da0, c: L }); }
    st.r.shadows.push([fx, fy, 200 * FL * (1 - klemm(S.hub / 60) * .4), da0]); stueck(st, feld, fx, fy, FL, { z: vorn, al: da0, rot: S.kipp, hell: .95, rand: [.20, .12, .40] }); korken(st, a, vorn + 1, da0);
  }
}

export const GEIST_BILD: Chefbild = {
  hit: .5, abschied: 5.2,
  look: { sprite: 'geist', size: 4.4, scale: 1.12, shadow: 84 }, platz: id => id === 'geist' ? [8.7, .1] : undefined, intro: INTRO_GEIST,
  lade: st => laedt ??= (async () => { toeneLaden('geist'); const i = new Image(); i.src = BILD['p_geist_glas']!; const [f] = await Promise.all([new Blattfigur('geist').lade(), i.decode()]); figur = f; glas = i; st.maler.set('geist', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; glas = null; blatt = ''; },
  aufbau(f) { toeneLaden('geist');
    const st = f.st; S = neu(); FL = KLEIN; blatt = ''; art = Math.random() < .5 ? 1 : 0; antreten(st, 'geist');
    // Auftritt: Die Flasche steht verkorkt da und klappert, der Korken schießt davon, er quillt heraus
    for (const A of st.actors.values()) if (A.sprite === 'geist') { S.raus = st.t + .42; for (let i = 0; i < 4; i++) st.after(.04 + .1 * i, () => stoesst(st, (i % 2 ? .5 : -.5) * (1 + .3 * i), 20 * i)); zeige(st, A, [{ bis: .62, p: P.saugt2, sq: 1.15 }, { bis: .95, p: P.reckt, sq: 1.05 }, { bis: 1.5, p: P.breitet }]); ton(st, 'geist.plopp', .42); st.after(.42, () => { ploppt(st); stoesst(st, .8, 150); const M = muendung(st, A); schwall(st, M[0], M[1] - 30, .8); schwall(st, M[0], M[1] - 120, .9, .1); st.licht(M[0], M[1] - 40, 620, LILA[1], 1.1, .5); }); }
    const q = glas; if (!q) return;
    const w = q.width / 3, h = q.height / 2; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(q, -(i % 3) * w, -Math.floor(i / 3) * h); (c as Zeichnung).gemalt = true; /* ohne Flächen: gilt als Foto */ st.r.heroPic(GLAS + i, c); }
  },
  schlag(f, A, ziel, hit) {
    const st = f.st; if (S.woge > 0) woge(st, A, ziel, hit, S.woge-- === 2); else { art = 1 - art; if (art && st.tempo < 4) imGlas(st, A, ziel, hit); else sturz(st, A, ziel, hit); }
    const glasig = art === 1; st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55); bossbild(st, x, y, LILA[1], 'flasche', glasig ? -1.57 : 2.9); });
  },
  toene: { waechst: 'geist.waechst', eingesaugt: 'geist.sog', entkorkt: 'geist.plopp', zersprungen: 'geist.zerspringt' },
  schritt(f, s, A, vor) {
    const st = f.st, t = st.t, [bx, by] = A.at(0);
    if (s.was === 'waechst') { // Er holt Luft: Aus den Regalen zieht es fahles Licht in ihn hinein, dann ist er größer
      const g = s.wert ?? S.gross; zeige(st, A, [{ bis: vor * .6, p: P.senkt, sq: .97 }, { bis: vor + .5, p: P.waechst, sq: 1.05, z: .1 }]); st.after(vor * .6, () => { S.gross = g; }); st.world.seelen = 1 + .22 * (g - 1); if (g >= 3 && st.world.ort === 'gruft') st.world.frei().filter((_, i) => i % 2 === g % 2).slice(0, 3).forEach((p, i) => st.stream(p, () => [haengt(st, A)[0], haengt(st, A)[1] - 150 * S.ist], LILA, 10, .7, .04 * i));
      for (let i = 0; i < 4; i++) st.after(vor * (.15 + .2 * i), () => stoesst(st, i % 2 ? .34 : -.34));
      st.after(vor, () => { stoesst(st, .3, 70 + 14 * g); const M = muendung(st, A); schwall(st, M[0], M[1] - 20, .4 + .14 * g); st.licht(M[0], M[1] - 90, 420 + 90 * g, LILA[1], .5 + .14 * g, .6); });
    }
    if (s.was === 'schrumpft') st.after(vor, () => { S.gross = s.wert ?? S.gross; st.world.seelen = 1 + .22 * (S.gross - 1); stoesst(st, .6); for (let i = 0; i < 4; i++) rauch(st, bx + rnd(-60, 60) * S.ist, by - 120 - rnd(40, 260) * S.ist, { r: 38, weit: 30, n: 1, al: .6, dur: .9, steig: 40, zieht: rnd(60, 190), farbe: i % 2 ? QUALM : DUNKEL }); });
    if (s.was === 'woge') { S.woge = 2; S.gross = s.wert ?? 5; zeige(st, A, [{ bis: vor * .4, p: P.waechst, z: .1 }, { bis: vor + .45, p: P.rast2, gross: 1.06, z: .25, sq: 1.04, wisch: true }]); st.after(vor * .4, () => { for (let i = 0; i < 6; i++) schwall(st, bx - 140 + 52 * i, by - rnd(30, 260), 1.1, .03 * i); stoesst(st, 1.2, 160); leuchte(st, 'gift', bx - 20, by - 200, LILA, { r: 1000, s: 1.2, lang: 1.2 }); }); }
    if (s.was === 'eingesaugt') { // Es zieht ihn klein und lang in den Hals, dann sitzt der Korken
      S.gross = 1; S.drin = t; S.sog = { t0: t, dur: vor }; zeige(st, A, [{ bis: vor * .35, p: P.greift, zittert: .8 }, { bis: vor + .2, p: P.saugt2 }]); const M = muendung(st, A);
      for (let i = 0; i < 8; i++) { const w = i * .785, p: P2 = [M[0] + Math.cos(w) * 190, M[1] - 130 + Math.sin(w) * 130]; st.stream(p, () => muendung(st, A), LILA, 8, vor * .6, vor * .06 * i); }
      for (let i = 0; i < 6; i++) st.after(vor * (.2 + .13 * i), () => stoesst(st, (i % 2 ? .5 : -.5) * (1 + .1 * i), i > 3 ? 70 : 0));
      st.run(vor, (_, p) => { const [x, y] = muendung(st, A); st.r.add.glow(x, y, 60 + 60 * p, LILA[1], .9 * p); st.r.lights.push({ x, y, r: 620, s: 1.1 * p, c: LILA[1] }); });
      ton(st, 'geist.korken', vor + .16); st.after(vor, () => { S.sog = null; S.drin = st.t; S.kork = { wie: 'kommt', t0: st.t }; st.after(.16, () => { S.kork.wie = 'zu'; stoesst(st, .9, 120); const [x, y] = muendung(st, A); st.sparks(x, y, 10, LILA, { sp: [60, 320] }); st.shake(6); leuchte(st, 'schild', x, y + 60, LILA, { r: 700, s: 1.3 }); });
        f.ui.banner('Er sitzt in der Flasche', S.erklaert ? 'Schlag zu, solange das Glas hält.' : 'Er kann nichts tun und steckt mehr ein, bis das Glas springt.'); S.erklaert = true; });
    }
    if (s.was === 'entkorkt' || s.was === 'zersprungen') {
      const ganz = s.was === 'zersprungen', [x, y] = flaschenort(st, A); for (let i = 0; i < 5; i++) st.after(vor * (.05 + .19 * i), () => stoesst(st, (i % 2 ? .45 : -.45) * (1 + .2 * i), 30 * i)); st.run(vor, (_, p) => { st.r.add.glow(x, y - 80, 150, LILA[1], .9 * p * p); st.r.lights.push({ x, y: y - 80, r: 760, s: 1.5 * p * p, c: LILA[1] }); });
      st.after(vor, () => {
        const M = muendung(st, A); ploppt(st); stoesst(st, 1.3, 190); S.drin = null; S.sog = null; S.raus = st.t; S.gross = s.tuer ?? 4; S.ist = MASS[S.gross - 1]!; S.riss = ganz ? RISSIG : 1; zeige(st, A, [{ bis: .30, p: P.saugt2, sq: 1.2, z: .5 }, { bis: ganz ? .55 : 1.0, p: P.waechst, sq: 1.05, z: .1 }, { bis: 1.25, p: ganz ? P.rast : P.thront, zittert: ganz ? .6 : 0, wisch: ganz }]);
        for (let i = 0; i < 7; i++) schwall(st, M[0] - 4 * i + rnd(-24, 24), M[1] - 46 * i, .8 + .12 * i, .035 * i); st.world.seelen = 2;
        if (ganz) { S.hin = true; klirrt(st, x, y - 90, y, 1.6); st.run(.8, (q, p) => stueck(st, HALS, x + 190 * q, y - 190 - 460 * q + 1000 * q * q, FL * .9, { rot: 6 * q, al: 1 - p ** 3 })); st.welle(x, y - 80, 700, 24, .55); st.shake(14); st.stoss(.04, x, y - 120); f.ui.banner('Die Flasche ist zerbrochen', 'Er ist zornig, aber jetzt kann er nicht mehr wachsen.'); }
        else { splitter(st, M[0], M[1], y, 7, { stoff: 'glas', farbe: GRUEN, kraft: .8 }); st.welle(M[0], M[1], 420, 14, .4); st.shake(8); leuchte(st, 'schild', M[0], M[1], LILA, { r: 860, s: 1.5 }); }
      });
    }
  },
};
