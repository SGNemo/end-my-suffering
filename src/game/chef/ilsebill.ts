/** Die Frau des Fischers im Kampf. Wie viel sie schon hat, steht nirgends als Zahl: Sie trägt es auf dem Kopf. Für jede Krone brennt einer der drei Leuchter im Schuppen, und je größer ihr nächster Wunsch wird, desto mehr Kerzen des nächsten gehen an.
 *  Beim vierten Wunsch flammt alles auf und ist dann weg: Die Kronen fallen, die Leuchter verlöschen, sie kniet. Kronen auf dem Kopf, das geworfene Netz und der Kahn, den der Sturm durch die offene Wand wirft, gehören nur ihr.
 *  Die Kronen auf der Zeichnung sind ihre eigenen (`kronen.py`), Kahn (`boot.py`) und Netz sind echt. */
import { BILD } from '../assets.ts';
import KRONEN from '../blatt/ilsebill_kronen.json' with { type: 'json' };
import { Blattfigur } from '../bossblatt.ts';
import { ILSE_P, ilseRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_ILSEBILL } from '../intro_ilsebill.ts';
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { schweben, zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const FIGUR = HB.n + 300, KRONE = HB.n + 301 /* und + 302 */, KAHN = HB.n + 303, TAU = Math.PI * 2;
const MEER: Pal = [[.93, 1, .96], [.20, .90, .64], [.02, .24, .20]], GOLD: Pal = [[1, .95, .80], [1, .70, .28], [.40, .17, .03]], GISCHT: V3 = [.66, .80, .77], SCHAUM: V3 = [.46, .56, .55], NASS: V3 = [.20, .27, .27], HANF: V3 = [.42, .35, .23], DUNKEL: V3 = [.045, .036, .024], KORK: V3 = [.46, .27, .13], HOLZ: readonly [V3, V3] = [[.13, .13, .11], [.66, .64, .52]], AURA = [0, 0, .10, 0, 0, .88, 0, 0, .46];
const klemm = (x: number): number => Math.max(0, Math.min(1, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, zw = (a: number, b: number, k: number): number => a + (b - a) * k;

interface Stand {
  /** So viele Kronen trägt sie, so viele sind gerade gemalt. */ kronen: number; gemalt: number; /** Ihr nächster Wunsch, 0 bis 1. */ gier: number; liegt: boolean; /** Alle Kerzen lodern (der vierte Wunsch). */ lodert: number; aus: boolean;
  /** Kronen, die gerade fliegen oder liegen: Bild, Ort, Breite, Drehung, Deckkraft. */ augen: P2[]; krone: P2; hand: P2; blatt: P2; lage: [P2, P2, P2]; erklaert: Set<string>; t: number; stiess: number; ort: [number, number, number];
}
const neu = (): Stand => ({ kronen: 1, gemalt: 3, gier: 0, liegt: false, lodert: 0, aus: false, augen: [], krone: [1, -198], hand: [-28, -149], blatt: [-54, -212], lage: [[-69, -65], [63, -20], [28, -10]], erklaert: new Set(), t: 0, stiess: -9, ort: [0, 0, 1] });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', leinwand: HTMLCanvasElement | null = null, kronenbild: HTMLImageElement | null = null, kahnbild: HTMLImageElement | null = null, kahnBlatt: (HTMLCanvasElement & { gemalt?: boolean }) | null = null, kahnFeld = -1, art = 0;
const brust = (z: Actor): P2 => z.at(z.size * .55), imBild = (st: Stage): boolean => st.r.impact[2] > 0 && st.r.rest <= 0, an = (p: P2): P2 => [S.ort[0] + p[0] * S.ort[2], S.ort[1] + p[1] * S.ort[2]];

// ---------- Kronen ----------
/** Malt in jede ihrer Zeichnungen, wie viele Kronen sie trägt. Nur wenn sich die Zahl ändert. */
function kronen(F: Blattfigur, n: number): void {
  n = Math.max(1, n); if (n === S.gemalt || !kronenbild) return; S.gemalt = n; const Q = kronenbild;
  F.bemale(g => { if (n < 3) for (const f of KRONEN.flicken) { const [x, y] = f.an as P2; g.clearRect(x, y, f.w, f.h); g.drawImage(Q, n === 1 ? 0 : f.w, f.y, f.w, f.h, x, y, f.w, f.h); } }); blatt = '';
}
/** Eine einzelne Krone in der Luft oder am Boden. `welche` 0 groß, 1 klein, Breite in Punkten. */
function krone(st: Stage, welche: 0 | 1, x: number, y: number, z: number, breit: number, rot: number, al: number, glut = 0): void {
  if (al <= .01) return; st.r.sprites.push({ atlas: 'hero', f: String(KRONE + welche), x, y, z, rot, sq: 1, scale: breit / (welche ? 64 : 94), flip: 1, al, hi: .75 + glut, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: glut > .1 ? [1, .74, .34] : [.4, .9, .75], left: false, ghost: 0 });
  if (glut > .02 && !imBild(st)) { st.r.add.glow(x, y, breit * 1.5, GOLD[1], .5 * glut * al); st.r.add.glow(x, y, breit * .6, GOLD[0], .4 * glut * al); }
}
/** Eine neue Krone: Sie entsteht hoch über ihr im Licht der Kerzen und senkt sich auf ihren Kopf. */
function neueKrone(st: Stage, A: Actor, dauer: number, klein: boolean): void {
  st.run(dauer, q => { if (A.dead) return; const u = weich(q / dauer), [x, y] = an(S.krone), da = weich(q / (dauer * .35)); krone(st, klein ? 1 : 0, x + 3 * Math.sin(q * 5), y - 40 - 150 * (1 - u) ** 1.4, A.y + .02, (klein ? 21 : 27) * A.scale, .22 * (1 - u) * Math.sin(q * 6), da, 1.1 - .5 * u); st.r.lights.push({ x, y: y - 40 - 150 * (1 - u), r: 520, s: .9 * da, c: GOLD[1], h: 120 }); if (!imBild(st)) for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + q * 7, r = 70 * (1 - u) + 14; st.r.add.glow(x + r * Math.cos(w), y - 44 - 150 * (1 - u) + r * .35 * Math.sin(w), 6, GOLD[0], .6 * da * (1 - u)); } });
}
/** Alle drei fallen: im Bogen von ihrem Kopf dorthin, wo sie auf der knienden Zeichnung liegen. Jede springt noch einmal auf und kippelt aus. */
function kronenFallen(st: Stage, A: Actor, n: number, bleibt: number): void {
  const [bx, by] = A.at(0), m = A.scale, start = an(S.krone); for (let i = 0; i < n; i++) {
    const L = S.lage[i]!, ziel: P2 = [bx + L[0] * m, by + L[1] * m], T = .40 + .07 * i, ab = .03 * i, breit = (i === 2 ? 21 : 33) * m, dreh = [-7.2, 6.1, 8.4][i]!, von: P2 = [start[0], start[1] - 16 * m * i];
    st.run(bleibt, q => { const e = q - ab; if (e < 0) return; const k = klemm(e / T), h = klemm((e - T) / .24), hoch = k < 1 ? 1.15 * 210 * k * (1 - k) + 0 : 26 * 4 * h * (1 - h), w = klemm((e - T) / .7), rot = k < 1 ? dreh * k : Math.round(dreh / TAU) * TAU + .28 * (1 - w) * Math.sin((e - T) * 21); krone(st, i === 2 ? 1 : 0, zw(von[0], ziel[0], k), zw(von[1], ziel[1], k * k) - hoch, A.y + (i ? -.03 : .03), zw(breit * .9, breit, k), rot, 1 - weich((q - bleibt + .2) / .2), .35 * (1 - k)); });
    st.after(ab + T, () => { N.funken(st, ...ziel, 5, { pal: MEER, tempo: [60, 300], winkel: [3.4, 6.0], boden: ziel[1] + 4 }); st.shake(2); }); // TON: Eiserne Krone schlägt auf Holz und kippelt aus
  }
}
/** Die Leuchter: Für jede Krone brennt einer, der nächste zeigt mit seinen Kerzen, wie weit der Wunsch ist. */
function leuchter(st: Stage, tot: boolean): void {
  const dt = Math.min(.05, Math.max(0, st.t - S.t)); S.t = st.t; S.lodert *= Math.exp(-dt * 1.6); st.world.kronen.forEach((v, i) => { const soll = tot || S.aus ? 0 : i < S.kronen ? 1 + S.lodert : i === S.kronen ? .9 * S.gier : 0; st.world.kronen[i] = v + (soll - v) * Math.min(1, dt * (soll > v ? 4 : 5.5 - 1.4 * i)); });
}

// ---------- Sturm ----------
/** Eine Böe drückt durch die offene Rückwand: Gischt treibt herein, die Luft leuchtet kurz auf. */
function boe(st: Stage, k = 1): void {
  schweben(st, 720, 330, [380, 80], Math.round(60 * k), 'licht', [GISCHT, SCHAUM, NASS], { wind: [90, 170], schwer: 220, boden: 760, dur: 1.5 }); const t0 = st.t; st.run(.7, q => { if (st.calm) return; const s = .30 * k * (Math.exp(-(((q - .08) / .05) ** 2)) + .7 * Math.exp(-(((q - .27) / .10) ** 2))); st.r.wetter[0] += .72 * s; st.r.wetter[1] += .98 * s; st.r.wetter[2] += .94 * s; void t0; }); N.staub(st, 720, 430, { r: 240, al: .22 * k, farbe: SCHAUM, zieht: 80 });
}
const tropft = (st: Stage, x: number, y: number, boden: number, n: number, w: [number, number]): void => N.funken(st, x, y, n, { pal: [GISCHT, SCHAUM, NASS], tempo: [160, 820], winkel: w, boden, schwer: 1.2 });

// ---------- Figur ----------
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), P = ILSE_P, zuckt = a.clip?.n === 't' && t - a.clip.t0 < a.clip.hit + a.clip.back; kronen(F, S.kronen);
  const R = S.liegt ? t % 5.2 > 3.4 ? P.schaut : Math.floor(t * .7) % 2 ? P.kniet2 : P.kniet : zuckt ? P.treff2 : ilseRuhe(t, S.kronen, S.gier);
  const b = J?.key ?? `${Math.floor(t * 12)}|${R.b}|${R.sy ?? 1}|${R.kopf ?? 0}`; if (b !== blatt) { blatt = b; const M = Math.max(.6, 1.5 * st.r.quality); leinwand = J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB); st.r.heroPic(FIGUR, leinwand); S.augen = F.augen(); if (F.hat('krone')) S.krone = F.ort('krone', S.krone); if (F.hat('hand')) S.hand = F.ort('hand', S.hand); if (F.hat('blatt')) S.blatt = F.ort('blatt', S.blatt); if (F.hat('k1')) S.lage = [F.ort('k1', S.lage[0]), F.ort('k2', S.lage[1]), F.ort('k3', S.lage[2])]; }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), rot = J ? o.rot : o.rot * .3, k = (1 - die) * born * da, matt = S.liegt && !a.dead, stolz = S.liegt ? 0 : S.kronen / 3; S.ort = [x, y, m];
  if (wach(st, a)) S.augen.forEach(([u, v]) => { const s = (matt ? .22 : .7 + .35 * S.gier) * k; st.r.add.glow(x + u * m, y + v * m, 9 + 4 * S.gier, MEER[1], .8 * s, .5); st.r.add.glow(x + u * m, y + v * m, 2.4, MEER[0], 1.2 * s, .7); });
  // Je Krone liegt ein Rest Palastgold auf ihr, so warm wie die Leuchter über ihr
  if (!matt && !a.dead && !imBild(st)) { const [u, v] = an(S.krone); st.r.add.glow(u, v - 26 * m, 60 + 16 * S.kronen, GOLD[1], (.05 + .06 * S.kronen + .10 * S.gier * (.7 + .3 * Math.sin(t * 5))) * k, .8); }
  st.r.lights.push({ x, y: y - 150, r: 400, s: (matt ? .20 : .40) * k, c: [.42, 1, .80] }); if (stolz > .5 && !matt) st.r.lights.push({ x: x + 30, y: y - 240, r: 300, s: .22 * stolz * k, c: [1, .72, .36] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [.36, 1, .78], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .42 : .72 + .18 * stolz + (st.calm ? 0 : .04 * Math.sin(t * 1.4)), auraM: AURA });
}

/** Getroffen greift sie zuerst nach der Krone, nicht nach der Wunde. Am Ende fallen ihr alle vom Kopf, sie sieht auf ihre leeren Hände und wird zu Gischt, die der Wind aufs Meer hinausträgt. Die Leuchter gehen einer nach dem anderen aus, nur die Kronen bleiben liegen. */
bewegt('ilsebill', {
  geht: 6.0, augenAus: 2.2,
  treff: () => [{ bis: .16, p: ILSE_P.treff1, sq: 1.02 }, { bis: .34, p: ILSE_P.treff2 }],
  stirbt(st, a) {
    const P = ILSE_P, lag = S.liegt, z0 = a.y, [x, y] = a.at(0), n = Math.max(1, S.kronen), m = a.scale; S.gier = 0; zeige(st, a, lag ? [{ bis: .2, p: P.schaut, zittert: 1.2 }, { bis: 9, p: P.kniet }] : [{ bis: .20, p: P.treff1 }, { bis: .46, p: P.greift }, { bis: .62, p: P.greift2 }, { bis: .78, p: P.sinkt, sq: .96 }, { bis: 9, p: P.kniet }]);
    if (!lag) { st.after(.22, () => { kronenFallen(st, a, n, .6); }); st.after(.80, () => { st.shake(5); N.staub(st, x, y + 4, { r: 130, al: .4, farbe: SCHAUM }); }); }
    st.after(1.2, () => { S.aus = true; boe(st, .8); leuchte(st, 'heil', x, y - 80, MEER, { r: 1200, s: .9, lang: 2.4 }); }); // TON: Drei Leuchter verlöschen nacheinander, Wind
    zerfaellt(st, a, { stoff: 'licht', pal: [[.94, 1, .98], [.44, .78, .70], [.05, .13, .12]], ab: 1.9, dur: 2.2, zieht: [.25, -1], wind: [-190, -120], rauch: [.10, .13, .13], hell: 1.0, eigen: .35, n: 850 });
    // Die Kronen sind aus Eisen, sie bleiben
    st.run(3.9, (q, u) => { const an_ = weich(q / .4), aus = 1 - weich((u - .84) / .16); S.lage.forEach((L, i) => { const kipp = i === 0 ? .20 * Math.exp(-Math.max(0, q - 1.9) * 2.4) * Math.sin(Math.max(0, q - 1.9) * 15) : 0; krone(st, i === 2 ? 1 : 0, x + L[0] * m, y + L[1] * m, z0 + (i ? -.03 : .03), (i === 2 ? 21 : 33.5) * m, kipp, an_ * aus, .06 * an_); }); st.r.lights.push({ x, y: y - 20, r: 300, s: .34 * an_ * aus, c: [.42, .86, .80], h: 40 }); }, 1.9); // TON: Eine Krone kippt noch einmal um, dann nur noch das Meer
  },
});

// ---------- Angriffe ----------
/** Das Ruder zieht Gischt hinter sich her: ein breites, nasses Band entlang einer Bahn, dazu die Luft, die es verdrängt. */
function schwung(st: Stage, M: () => P2, r: number, von: number, nach: number, ab: number, flach = .55): void {
  st.run(.46, (q, u) => { if (imBild(st)) return; const auf = weich(q / .10), al = 1 - weich((u - .28) / .72), [cx, cy] = M(), Q: [P2, P2][] = [], P: P2[] = []; for (let i = 0; i <= 28; i++) { const v = i / 28, w = von + (nach - von) * auf * v, d = 46 * Math.sin(Math.PI * Math.min(1, v * .78 + .05)) * (1 - .5 * u), c = Math.cos(w), s = Math.sin(w) * flach, R = r * (1 + .12 * u), sink = 26 * u * u * (1 - v); P.push([cx + c * R, cy + s * R + sink]); Q.push([[cx + c * (R - d), cy + s * (R - d) + sink], [cx + c * (R + d * .3), cy + s * (R + d * .3) + sink]]); }
    st.r.img.band(K.SCHWEIF, Q, [7, 300, 1], SCHAUM, NASS, [.03, .06, .06], .75 * al); st.r.add.band(K.SCHWEIF, Q, [3, 380, 1], ...MEER, .95 * al); for (let i = 1; i < P.length; i++) st.r.lines.seg(K.LINE, ...P[i - 1]!, ...P[i]!, 3.6 * al * Math.sin(Math.PI * i / P.length), 5, MEER[0], GISCHT, MEER[1], al); }, ab);
}
/** Ruder: Sie schreitet heran, holt über dem Kopf aus und fegt dir die Beine weg. */
function ruder(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = ILSE_P, s = hit / .5; zeige(st, A, takte([{ bis: .07, p: P.stampft }, { bis: .13, p: P.l1, weg: .20, fliegt: true, z: .06 }, { bis: .18, p: P.l1b, weg: .42, fliegt: true, z: .10 }, { bis: .25, p: P.eilt, weg: .70, fliegt: true, z: .12, wisch: true }, { bis: .43, p: P.holtweit, weg: .86, gross: 1.05 }, { bis: .50, p: P.fegt, weg: 1, wisch: true, gross: 1.12 }, { bis: .64, p: P.fegtaus, weg: 1.03, gross: 1.12 }, { bis: .84, p: P.l2, weg: 1.0, gross: 1.12 }, { bis: .92, p: P.zieht, weg: .96 }, { bis: 1.06, p: P.geht, weg: .56, fliegt: true, z: .10 }, { bis: 1.20, p: P.l1, weg: .16, fliegt: true, z: .10 }, { bis: 1.42, p: P.atmet, weg: .03 }], hit), bis(A, z, 2.35, -.05), .16);
  const [zx, zy] = z.at(0); schwung(st, () => [zx + 170, zy - 74], 235, -.9, 3.5, hit - .07); st.after(.25 * s, () => { const [x] = A.at(0); N.staub(st, zw(x, zx, .7), zy + 4, { r: 80, al: .35, farbe: SCHAUM }); });
  st.after(hit, () => { const [x, y] = brust(z); tropft(st, x + 20, y + 30, zy, 26, [2.6, 4.1]); N.splitter(st, x + 30, y + 30, zy + 4, 9, { stoff: 'holz', farbe: HOLZ, kraft: .8, r: [3, 10], winkel: [2.5, 4.2] }); N.staub(st, zx, zy + 4, { r: 150, al: .4, farbe: SCHAUM, zieht: -160 }); st.shake(7); }); // TON: Nasses Ruder pfeift, Holz trifft
}
/** Ihr Wurfnetz: Speichen und Ringe eines runden Netzes mit Korken am Rand. `f` nennt je Ring und Speiche den Ort und wie weit vorn er liegt. */
const RINGE = 8, SPEICHEN = 20;
function netz(st: Stage, f: (r: number, w: number, i: number) => [number, number, number], al: number, hell: number): void {
  if (al <= .01 || imBild(st)) return; const O = Array.from({ length: RINGE + 1 }, (_, i) => Array.from({ length: SPEICHEN }, (_, j) => f(i / RINGE, (j + (i % 2 ? .5 : 0)) / SPEICHEN * TAU, i))), c: V3 = [HANF[0] * hell, HANF[1] * hell, HANF[2] * hell], ck: V3 = [KORK[0] * hell, KORK[1] * hell, KORK[2] * hell];
  const faden = (a: [number, number, number], b: [number, number, number], w: number): void => { const vorn = a[2] + b[2] > 0, L = vorn ? st.r.front : st.r.img, d = vorn ? 1 : .62, h: V3 = [c[0] * d, c[1] * d, c[2] * d]; L.seg(K.LINE, a[0], a[1], b[0], b[1], w + 1.7, 1.5, DUNKEL, DUNKEL, DUNKEL, .85 * al); L.seg(K.LINE, a[0], a[1] - .4, b[0], b[1] - .4, w * .62, 1.5, h, h, DUNKEL, al); };
  for (let i = 1; i <= RINGE; i++) for (let j = 0; j < SPEICHEN; j++) { const p = O[i]![j]!, o = i % 2 ? 0 : -1; for (const d of [0, 1]) faden(O[i - 1]![(j + o + d + SPEICHEN) % SPEICHEN]!, p, 2.1); if (i === RINGE) { const q = O[i]![(j + 1) % SPEICHEN]!; faden(p, q, 4.2); if (j % 3 === 0) { const L = p[2] > 0 ? st.r.front : st.r.img, w = hash(j) * 1.4 - .7; L.seg(K.LINE, p[0] - 7 * Math.cos(w), p[1] - 7 * Math.sin(w), p[0] + 7 * Math.cos(w), p[1] + 7 * Math.sin(w), 14, 2, DUNKEL, DUNKEL, DUNKEL, al); L.seg(K.LINE, p[0] - 6 * Math.cos(w), p[1] - 6 * Math.sin(w) - 1, p[0] + 6 * Math.cos(w), p[1] + 6 * Math.sin(w) - 1, 9.5, 2, ck, ck, DUNKEL, al); } } }
}
/** Netz: Es fliegt auf, dreht sich, fällt über dich und zieht sich zusammen. Dann reißt sie daran. */
function wirftNetz(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = ILSE_P, s = hit / .5, ab = .22 * s, auf = hit - .10 * s, zu = hit + .30, frei = hit + .92, [zx, zy] = z.at(0), kopf = z.at(z.size * 1.02), halb = Math.max(52, z.size * 30) * z.scale, G = { x: 0, y: 0, da: false, mit: 0 };
  zeige(st, A, takte([{ bis: .10, p: P.netzholt, weg: .10, sq: .97 }, { bis: .22, p: P.netzholt, weg: .16 }, { bis: .29, p: P.netzwirft, weg: .34, wisch: true, gross: 1.06 }, { bis: .56, p: P.netzaus, weg: .36, gross: 1.06 }, { bis: .70, p: P.zieht, weg: .34, wisch: true }, { bis: .84, p: P.zieht2, weg: .30, zittert: 1 }, { bis: 1.10, p: P.zieht2, weg: .27 }, { bis: 1.24, p: P.l1, weg: .12, fliegt: true, z: .08 }, { bis: 1.45, p: P.atmet, weg: .02 }], hit), bis(A, z, 2.6, -.05), .16);
  st.run(frei + .6, q => {
    if (q < ab) return; if (!G.da) { [G.x, G.y] = an(S.hand); G.da = true; } const wo = z === st.hero && st.unterwegs && st.heldOrt[0] ? st.heldOrt[0] : z.at(0)[0]; G.mit += (Math.max(-150, Math.min(150, wo - zx)) * (q > auf ? 1 : 0) - G.mit) * .45; const k = klemm((q - ab) / (auf - ab)), fall = weich((q - auf) / (zu - auf - .10)), eng = weich((q - hit - .10) / .20), los = weich((q - frei) / .55), ruck = Math.exp(-Math.max(0, q - zu) * 7) * Math.sin(Math.max(0, q - zu) * 34) * (q > zu ? 1 : 0), dreh = 5.2 * k + .5 * fall, hoch = zy - kopf[1];
    const mx = zw(G.x, zx, k), my = zw(G.y, kopf[1] - 46, k) - 150 * k * (1 - k), breit = 12 + (halb * 1.75 - 12) * weich(k * 1.15), al = Math.min(1, k * 9) * (1 - los), blitz = 1 + 1.3 * Math.exp(-(((q - hit) / .09) ** 2));
    netz(st, (r, w, i) => {
      const nach = weich(fall * 1.5 - .5 * (1 - r)), a = w + dreh - .35 * r * (1 - k), wel = Math.sin(a * 3 + q * 13 + i) * 9 * r * (1 - fall), X = mx + breit * r * Math.cos(a), Y = my + breit * r * (.34 + .16 * Math.sin(k * 5)) * Math.sin(a) + 34 * r * r * Math.sin(k * 3.1) + wel; // fliegende Scheibe
      const W = halb * zw(1.12, .74, eng) * (.66 * Math.sqrt(r) + .34 * Math.sin(Math.min(1.57, r * 2.2)) + .22 * r * (1 - eng)) * (1 + .05 * Math.sin(a * 4 + i)), H = hoch * (1.04 * (1 - (1 - r) ** 1.7)), x = zx + G.mit + W * Math.cos(a) + 16 * ruck * r + 26 * eng * (r - .3), y = kopf[1] - 6 + H + W * .22 * Math.sin(a) * r + 5 * Math.sin(a * 5 + i * 2) * r; // hängt über dem Opfer
      const lx = x + (60 + 60 * r) * los, ly = zw(y, zy + 10 * Math.sin(a) + 4, los); return [zw(X, lx, nach), zw(Y, ly, nach), Math.sin(a) + .15];
    }, al, .95 * blitz);
    if (q > hit + .05 && q < frei && !imBild(st)) { const [hx, hy] = an(S.hand), sx = zx + G.mit + halb * .7, sy = zw(kopf[1], zy, .72), d = 14 * Math.exp(-Math.max(0, q - zu) * 5), pts = Array.from({ length: 11 }, (_, i): P2 => { const u = i / 10; return [zw(hx, sx, u), zw(hy, sy, u) + (q < zu ? 46 : 8) * Math.sin(Math.PI * u) + d * Math.sin(u * 14 + q * 50)]; }); for (let i = 1; i < 11; i++) { st.r.front.seg(K.LINE, ...pts[i - 1]!, ...pts[i]!, 6, 1.5, DUNKEL, DUNKEL, DUNKEL, .9 * al); st.r.front.seg(K.LINE, ...pts[i - 1]!, ...pts[i]!, 3, 1.5, HANF, HANF, DUNKEL, al); } } // das Seil zurück in ihre Hand
  });
  st.after(ab, () => { const [x, y] = an(S.hand); tropft(st, x, y, zy, 14, [2.5, 3.9]); }); st.after(hit, () => { tropft(st, zx, kopf[1], zy, 26, [.3, 2.9]); N.druck(st, zx, zy, 260, .5, SCHAUM); st.shake(5); }); st.after(zu, () => { st.shake(6); tropft(st, zx, zw(kopf[1], zy, .5), zy, 16, [2.6, 6.8]); N.staub(st, zx, zy + 4, { r: 110, al: .35, farbe: SCHAUM }); }); // TON: Netz rauscht durch die Luft, klatscht nass auf, Seil spannt sich
}
/** Der Kahn: Sie befiehlt, und der Sturm gehorcht. Hinter ihr hebt das Meer ein leckes Boot an, es wirbelt durch die offene Wand und zerschellt auf dir. */
function kahn(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = ILSE_P, s = hit / .5; zeige(st, A, takte([{ bis: .10, p: P.holt, sq: 1.03 }, { bis: .34, p: P.beschwoert }, { bis: .50, p: P.beschwoert2 }, { bis: .56, p: P.fegt, weg: .10, wisch: true, gross: 1.05 }, { bis: .78, p: P.fegtaus, weg: .12, gross: 1.05 }, { bis: 1.06, p: P.l2, weg: .12, gross: 1.05 }, { bis: 1.30, p: P.stolz, weg: .02 }], hit), bis(A, z, 2.4, -.05), .2);
  const [zx, zy] = z.at(0), ziel: P2 = [zx + 12, brust(z)[1] - 6], von = w2s(-2.6, 8.8, 1.3), ab = .06 * s; boe(st, 1.2); let zuletzt = 0;
  st.run(hit, q => { if (q < ab) return; const k = (q - ab) / (hit - ab), e = k ** 1.35, x = zw(von[0], ziel[0], e), y = zw(von[1], ziel[1], e) - 190 * Math.sin(Math.PI * k ** .8) * (1 - .25 * k), g = zw(90, 400, k ** 1.7); boot(st, x, y, z.y - .3, g, Math.floor(1 + k * 13) % 12, -.3 + .5 * k, Math.min(1, k * 8)); st.r.lights.push({ x, y, r: 420, s: .5 * k, c: [.5, 1, .88] }); if (q - zuletzt > .03) { zuletzt = q; tropft(st, x, y, zy, 5, [0, TAU]); } });
  st.after(hit, () => { N.splitter(st, ...ziel, zy + 6, 30, { stoff: 'holz', farbe: HOLZ, kraft: 1.35, r: [5, 24], winkel: [2.3, 5.4] }); N.splitter(st, ...ziel, zy + 8, 9, { stoff: 'holz', farbe: HOLZ, kraft: .8, r: [22, 44], winkel: [2.6, 6.6] }); N.staub(st, zx, zy + 6, { r: 260, al: .6, farbe: SCHAUM }); N.rauch(st, ...ziel, { r: 90, weit: 70, n: 3, al: .4, dur: .9, farbe: SCHAUM, steig: 60 }); N.druck(st, zx, zy, 420, .9, SCHAUM); tropft(st, ...ziel, zy, 60, [2.2, 7.2]); leuchte(st, 'schild', ...ziel, MEER, { r: 900, s: 1.2 }); st.shake(14); }); // TON: Sturm heult auf, Boot zerschellt
}
function boot(st: Stage, x: number, y: number, z: number, gross: number, feld: number, rot: number, al: number): void {
  if (!kahnbild) return; const c = kahnBlatt ??= Object.assign(document.createElement('canvas'), { width: 320, height: 290 }); if (feld !== kahnFeld) { kahnFeld = feld; const g = c.getContext('2d')!; g.clearRect(0, 0, 320, 290); g.filter = 'brightness(1.55)'; g.drawImage(kahnbild, feld % 4 * 320 + 15, Math.floor(feld / 4) * 320 + 15, 290, 290, 15, 0, 290, 290); (c as HTMLCanvasElement & { gemalt?: boolean }).gemalt = true; st.r.heroPic(KAHN, c); }
  const m = gross / 540; st.r.sprites.push({ atlas: 'hero', f: String(KAHN), x, y: y + 170 * m, z, rot, sq: 1, scale: m, flip: 1, al, hi: .75, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [.5, 1, .85], left: false, ghost: 0 });
}

export const ILSEBILL_BILD: Chefbild = {
  hit: .5, abschied: 6.3,
  look: { sprite: 'ilsebill', size: 3.3, scale: 1.16, shadow: 92 }, platz: id => id === 'ilsebill' ? [6.9, .1] : undefined, intro: INTRO_ILSEBILL,
  lade: st => laedt ??= (async () => { const hol = async (n: string) => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; }; [figur, kronenbild, kahnbild] = await Promise.all([new Blattfigur('ilsebill').lade(), hol('p_ilse_kronen'), hol('p_ilse_boot')]); st.maler.set('ilsebill', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; blatt = ''; leinwand = null; kronenbild = kahnbild = null; kahnBlatt = null; kahnFeld = -1; },
  aufbau(f) {
    const st = f.st; S = neu(); S.t = st.t; blatt = ''; kahnFeld = -1; art = Math.floor(Math.random() * 3); antreten(st, 'ilsebill');
    if (kronenbild) for (const w of [0, 1] as const) { const [x, y, b, h] = KRONEN.lose[w ? 2 : 0] as [number, number, number, number], c: HTMLCanvasElement & { gemalt?: boolean } = document.createElement('canvas'); c.width = 320; c.height = 290; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.filter = 'brightness(1.7)'; g.drawImage(kronenbild, x, y, b, h, 160 - b * .2, 230 - h * .2, b * .4, h * .4); (c as HTMLCanvasElement & { gemalt?: boolean }).gemalt = true; st.r.heroPic(KRONE + w, c); }
    const M = S, A = [...st.actors.values()].find(a => a.sprite === 'ilsebill'); st.run(1e6, () => { if (M === S) leuchter(st, !A); });
  },
  schlag(f, A, ziel, hit) {
    const st = f.st, viele = S.kronen >= 2; art = (art + 1) % (viele ? 3 : 2); let w = 3.05; if (art === 0 || st.tempo >= 4 || st.calm) ruder(st, A, ziel, hit); else if (art === 1) { wirftNetz(st, A, ziel, hit); w = 1.6; } else { kahn(st, A, ziel, hit); w = 2.3; }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, MEER[1], 'netz', w); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, P = ILSE_P, sag = (t: string): void => { const [x, y] = A.at(A.size * 1.02); f.ui.pop([x - A.size * .62, y], t, { name: '', icon: '', col: '#bff5e0' }, false); }, einmal = (k: string, a: string, b: string): void => { if (!S.erklaert.has(k)) { S.erklaert.add(k); f.ui.banner(a, b); } }, [x, y] = A.at(0);
    if (s.was === 'giert') st.after(vor, () => { S.gier = (s.wert ?? 0) / 100; if (!jetzt(st, A)) zeige(st, A, [{ bis: .22, p: P.will }, { bis: .36, p: P.reckt }], [0, 0], .05); sag(S.gier > .6 ? 'Mehr!' : 'Nicht genug'); const [u, v] = an(S.krone); N.glut(st, u, v - 20, 7, { pal: GOLD, weit: 26, steig: 90 }); einmal('gier', 'Es ist ihr nie genug', 'Jede deiner Ketten lässt ihren nächsten Wunsch wachsen. Achte auf ihre Kronen und die Leuchter.'); }); // TON: Leises Klirren, sie atmet scharf ein
    if (s.was === 'wunsch') { const n = s.von ?? 2; zeige(st, A, [{ bis: vor * .3, p: P.stampft, sq: .97 }, { bis: vor, p: P.ruft }, { bis: vor + .10, p: P.stampft, sq: .95 }, { bis: vor + .6, p: P.stolz }], [0, 0], .1); neueKrone(st, A, vor, n === 3); st.after(vor * .3, () => boe(st, .6)); // TON: Meer rauscht auf, Krone setzt sich mit eisernem Klang
      st.after(vor, () => { S.kronen = n; S.gier = 0; const [u, v] = an(S.krone); leuchte(st, 'heil', u, v - 20, GOLD, { r: 900, s: 1.1, lang: 1.6 }); N.funken(st, u, v - 24, 22, { pal: GOLD, tempo: [90, 520], boden: y }); N.druck(st, x, y, 360, .5, SCHAUM); st.shake(6); sag(n === 2 ? 'Kaiserin!' : 'Päpstin!'); f.ui.banner(n === 2 ? 'Jetzt ist sie Kaiserin' : 'Jetzt ist sie Päpstin', n === 2 ? 'Mit jeder Krone schlägt sie härter zu.' : 'Vieles prallt an ihr ab. Doch den nächsten Wunsch bekommt sie nicht mehr.'); }); }
    if (s.was === 'zuviel') { zeige(st, A, [{ bis: vor * .5, p: P.ruft, z: .05 }, { bis: vor, p: P.reckt, z: .10, zittert: 1 }, { bis: vor + .16, p: P.greift, wisch: true, sq: 1.03 }, { bis: vor + .34, p: P.greift2 }, { bis: vor + .50, p: P.sinkt, sq: .95 }, { bis: vor + .9, p: P.kniet }], [0, 0], .02); S.lodert = 1.6; sag('Wie der liebe Gott!');
      st.run(vor + .2, (q, u) => { if (imBild(st)) return; const g = weich(q / vor) * (1 - weich((q - vor) / .2)); void u; for (let i = 0; i < 5; i++) { const w = (i - 2) * 46 + 9 * Math.sin(q * 3 + i); st.r.add.band(K.SCHWEIF, [[[x + w * .5 - 12, -40], [x + w * .5 + 12, -40]], [[x + w - 26, y * .5], [x + w + 26, y * .5]], [[x + w * 1.5 - 40, y], [x + w * 1.5 + 40, y]]], [i, 300, 1], ...GOLD, .55 * g); } st.r.lights.push({ x, y: y - 260, r: 1300, s: 1.5 * g, c: [1, .86, .60], h: 300 }); }); // TON: Orgelton schwillt an und reißt ab
      st.after(vor, () => { kronenFallen(st, A, 3, .52); S.kronen = 0; S.gier = 0; S.aus = true; st.halt(.07); boe(st, 1.4); st.world.kronen.forEach((_, i) => st.after(.10 * i, () => { const [u, v] = w2s([-6.2, -1.9, 2.6][i]!, [6.9, 7.1, 6.8][i]!, 3.2); N.rauch(st, u, v - 10, { r: 34, weit: 40, n: 3, al: .4, dur: 1.4, steig: 70, sanft: true, farbe: [.16, .16, .16] }); })); }); // TON: Windstoß, alle Kerzen aus, drei Kronen fallen
      st.after(vor + .50, () => { S.liegt = true; A.clip = null; A.benommen = st.t + B.ilsebill.liegt * WAIT; st.shake(9); N.druck(st, x, y, 460, .8, SCHAUM); N.staub(st, x, y + 4, { r: 200, al: .5, farbe: SCHAUM }); leuchte(st, 'schild', x, y - 50, MEER, { r: 1000, s: 1.3, lang: 1.4 }); f.ui.banner('Alles wieder weg', 'Sie hat sich zu viel gewünscht. Jetzt ist sie schutzlos.'); }); }
    if (s.was === 'vonvorn') { A.benommen = 0; zeige(st, A, [{ bis: vor * .6, p: P.schaut, zittert: 1.2 }, { bis: vor, p: P.steht, sq: .97 }, { bis: vor + .22, p: P.faucht, wisch: true, zittert: 1.4 }, { bis: vor + .72, p: P.faucht2 }, { bis: vor + 1.0, p: P.reckt }], [0, 0], .05); // TON: Kleid raschelt, Krone wird vom Boden aufgehoben
      st.after(vor * .6, () => { S.liegt = false; S.kronen = 1; S.aus = false; leuchte(st, 'heil', x, y - 120, GOLD, { r: 620, s: .7 }); N.staub(st, x, y + 4, { r: 90, al: .3, farbe: SCHAUM }); einmal('vonvorn', 'Sie fängt von vorn an', 'Eine Krone hat sie wieder aufgehoben. Sie ist zorniger als vorher.'); }); }
  },
};
