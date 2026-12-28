/** Die Marionette im Kampf: Er hängt an fünf Fäden, über ihm ziehen zwei riesige Hände. Die Hände bewegen sich zuerst, er folgt. Reißt ein Faden, fällt das Ende herunter und er sackt schief, reißt der letzte, liegt er am Boden, bis die Hände neue Fäden herunterlassen.
 *  Figur: gezeichnete Posen (`MARIONETTE_P` in `bossposen.ts`), sechs Zeichnungen aus drei Blättern des Auftraggebers, ihre Glieder baumeln einzeln (`glied` in `boss.json`), die Hände aus dem Ganzbild (`marionette_haende.py`). Fäden, Staub und Holz sind echt.
 *  Noch ohne eigene Töne: Sobald ein Blatt `marionette` da ist, gehören sie an die mit TON markierten Stellen. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import type { Blattpose } from '../bossblatt.ts';
import { MARIONETTE_P as P, mitRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import { ladeBild } from '../intro.ts';
import { INTRO_MARIONETTE } from '../intro_marionette.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';
import { finger, HANDBILD, handbild, neueHand } from './haende.ts';
import type { Hand } from './haende.ts';
import { ladePuppen, Puppen } from './puppen.ts';

type P2 = [number, number];
const MINT: Pal = [[.94, 1, .97], [.24, .92, .66], [.02, .32, .24]], GARN: Pal = [[.86, .96, .92], [.42, .62, .56], [.08, .20, .17]], HOLZSTAUB: [number, number, number] = [.40, .36, .30];
/** Farbe seiner Aura als Matrix, wie ROSA in stage.ts: helles Meergrün. */ const AURA = [0, 0, .10, 0, 0, .80, 0, 0, .55];
/** Bildplätze: Figur, linke und rechte Hand. */ const FIGUR = HB.n + 2, HAND = HB.n + 140;
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); };
/** In der Reihenfolge, in der sie fallen (wie FAEDEN in den Regeln): Stelle an der Figur, welche Hand, Ring am Finger (Bildpunkte im Handbild). */
const FAEDEN: { ort: string; hand: 0 | 1; ring: P2; /** Finger, an dem er hängt (0 der kleine, 4 der Daumen). */ finger: number }[] = [{ ort: 'arm0', hand: 0, finger: 0, ring: [92, 362] }, { ort: 'bein0', hand: 0, finger: 3, ring: [372, 95] }, { ort: 'arm1', hand: 1, finger: 0, ring: [457, 355] }, { ort: 'bein1', hand: 1, finger: 3, ring: [182, 75] }, { ort: 'kopf', hand: 0, finger: 4, ring: [428, 258] }];
/** Größe der Hände, ihr Abstand zur Mitte, ihre Höhe auf dem Schirm. */ const HS = .54, SEIT = 142, OBEN = 142;

interface Stand { /** Fäden, die halten. */ faeden: number; /** Wann welcher Faden riss oder neu geknüpft wurde. */ ab: number[]; an: number[]; /** Hände: Ort, Tempo, wie weit sie zurückgezogen sind. */ x: number; vx: number; y: number; vy: number; weg: number; ruck: [number, number]; /** Wie hoch er hängt. */ hoch: number; vh: number; neig: number; vn: number; zuletzt: number; liegt: number; orte: P2[]; augen: P2[]; zorn: number; /** Finger beider Hände. */ hand: [Hand, Hand]; /** Wohin die Hände gerade greifen statt über sie, und seit wann nicht mehr. */ greift: Actor | null; /** Scheinwerfer: Ort, auf wem er bis wann liegt. */ lx: number; ly: number; auf: Actor | null; aufBis: number }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { faeden: B.marionette.faeden, ab: Array(5).fill(-99), an: Array(5).fill(-99), x: NaN, vx: 0, y: OBEN - 260, vy: 0, weg: 0, ruck: [-99, -99], hoch: 26, vh: 0, neig: 0, vn: 0, zuletzt: 0, liegt: 0, orte: FAEDEN.map((): P2 => [0, -120]), augen: [], zorn: 0, hand: [neueHand(0), neueHand(1)], greift: null, lx: NaN, ly: 0, auf: null, aufBis: 0 }); return s; };
let laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', art = 1, puppen: Puppen | null = null, haendeBild: HTMLImageElement | null = null;
/** Schwache Fäden: Er hängt am meisten auf der Seite, deren Faden noch hält. */
const schief = (n: number): number => [.0, .16, .10, .13, .05, 0][n]!;

/** Ruhe je nach Fäden: heil hängt und tanzt er, ab einem gerissenen hängt er schief an einem Arm, ab dreien nur noch wie weggeworfen. */
function rast(s: Stand, t: number, ruhig = false): Blattpose {
  if (s.faeden < 3) return !ruhig && t % 5.3 < 1.9 ? P.matt2 : P.matt; if (s.faeden < 5) return !ruhig && t % 6.1 < 2.1 ? s.faeden < 4 ? P.lose : P.lahm2 : s.faeden < 4 ? P.lose2 : P.lahm;
  const U = (t + 3) % 13; return ruhig ? P.haengt : mitRuhe(t, P, U < 1.6 ? P.schaut : U > 5 && U < 6.8 ? P.schwankt : U > 8.4 && U < 9.6 ? P.lauscht : U > 11 && U < 12.3 ? P.dreht : P.haengt);
}
/** Ein Stück Schnur von a nach b, `hang` lässt es durchhängen, `zit` ist die Schwingung einer gezupften Saite. */
function schnur(st: Stage, a: P2, b: P2, hang: number, zit: number, amp: number, w = .85): void {
  if (amp < .02) return; const n = Math.abs(hang) + Math.abs(zit) < .8 ? 1 : 10, f = (u: number): P2 => [a[0] + (b[0] - a[0]) * u + zit * Math.sin(u * Math.PI) * Math.sin(st.t * 60), a[1] + (b[1] - a[1]) * u + hang * 4 * u * (1 - u)];
  for (let i = 0; i < n; i++) { const p = f(i / n), q = f((i + 1) / n); st.r.lines.seg(K.LINE, p[0], p[1], q[0], q[1], w, 3, ...GARN, .42 * amp); }
}
/** Loses Ende, das von p herabhängt und ausschwingt. */
function ende(st: Stage, p: P2, lang: number, q: number, seit: number, amp: number): void {
  let a: P2 = p; const n = 7, sw = (st.calm ? .3 : 1) * (.10 * Math.sin(st.t * 1.3 + seit) + .9 * Math.exp(-q * 1.7) * Math.cos(q * 7 + seit)); let w = Math.PI / 2 + sw * .4;
  for (let i = 0; i < n; i++) { w += sw * .16 + .05 * Math.sin(i * 1.7 + seit * 3); const b: P2 = [a[0] + Math.cos(w) * lang / n, a[1] + Math.sin(w) * lang / n]; st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], .9, 3, ...GARN, .42 * amp * (1 - .4 * i / n)); a = b; }
}

/** Hände und Fäden. x, y: sein Fuß, m Größe, rot Neigung des Bilds. */
function haengen(st: Stage, a: Actor, s: Stand, x: number, y: number, m: number, rot: number, k: number): void {
  const t = st.t, C = Math.cos(rot), S = Math.sin(rot), tot = a.dead ? t - a.dead : 0;
  for (const i of [0, 1] as const) {
    const H = s.hand[i], fest = s.greift ? .5 : 0, q0 = t - s.ruck[i], packt = q0 >= 0 && q0 < .3 ? .42 : 0;
    // Finger 0 bis 4: in der Ruhe spielen sie leise, beim Ziehen krümmen sie sich nacheinander, ohne Faden hängen sie schlaff
    for (let f = 0; f < 5; f++) { const j = FAEDEN.findIndex(F => F.hand === i && F.finger === f), schlaff = j >= 0 && j < 5 - s.faeden; H.ziel[f] = (st.calm ? .3 : 1) * (.075 * Math.sin(t * 1.7 + f * 1.3 + i * 2.2) + .05 * Math.sin(t * 2.9 + f * 2.1)) + (q0 >= .03 * f ? packt : 0) + fest * (.6 + .08 * f) - (schlaff ? .20 : 0) - (a.dead && tot > .5 ? .22 : 0); }
    handbild(st, H, haendeBild!, HAND + i, t);
    const zieht = Math.exp(-Math.max(0, t - s.ruck[i]) * 6) * (t >= s.ruck[i] ? 1 : 0), d = (i ? 1 : -1) * (.03 * Math.sin(t * 1.1 + i * 2) * (st.calm ? .3 : 1) + .16 * zieht) - s.vx * .00014, hx = s.x + (i ? SEIT : -SEIT), hy = s.y - 22 * zieht + (st.calm ? 0 : 4 * Math.sin(t * .9 + i * 1.4)), al = .94 * k * (1 - weich((tot - 2.2) / 1.2));
    st.r.sprites.push({ atlas: 'hero', f: String(HAND + i), x: hx - Math.sin(d) * 170 * HANDBILD, y: hy + Math.cos(d) * 170 * HANDBILD, z: -400, rot: d, sq: 1, scale: HANDBILD, flip: 1, al, hi: 1.25, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [.10, .42, .32], left: false, ghost: 0, aura: 0, bleibt: true });
    st.r.lights.push({ x: hx, y: hy + 50, r: 250, s: .34 * al, c: [.42, .92, .78] });
    FAEDEN.forEach((F, j) => {
      if (F.hand !== i) return; const [rx, ry] = finger(H, F.ring[0], F.ring[1]), u = (rx - 270) * HS, v = (ry - 210) * HS, r: P2 = [hx + u * Math.cos(d) - v * Math.sin(d), hy + u * Math.sin(d) + v * Math.cos(d)], [ox, oy] = s.orte[j]!, z: P2 = [x + (ox * C - oy * S) * m, y + (ox * S + oy * C) * m], haelt = j >= 5 - s.faeden && !a.dead, qa = t - s.ab[j]!, qn = t - s.an[j]!;
      if (haelt) {
        const p = weich(qn / .34), e: P2 = p < 1 ? [r[0] + (z[0] - r[0]) * p, r[1] + (z[1] - r[1]) * p] : z, locker = p < 1 ? 14 : Math.max(0, 40 - s.hoch) * .25; schnur(st, r, e, locker, p < 1 ? 5 : 5 * Math.exp(-(qn - .34) * 7) + 2.5 * zieht, .92 * k);
        if (p < 1 || qn < .7) { const g = p < 1 ? 1 : 1 - (qn - .34) / .36; st.r.add.glow(e[0], e[1], 22, MINT[1], .9 * g * k); st.r.add.glow(e[0], e[1], 5, MINT[0], 1.3 * g * k); }
        // Ab und zu läuft ein Schimmer die Schnur hinab
        const g = (t * .5 + j * .37) % 2.6; if (g < 1 && !st.calm) st.r.add.glow(r[0] + (z[0] - r[0]) * g, r[1] + (z[1] - r[1]) * g, 9, MINT[1], .5 * k * Math.sin(g * Math.PI));
      } else {
        // Oben schnellt der Rest zurück und baumelt am Finger, unten fällt das Ende von ihm ab
        const l = Math.hypot(z[0] - r[0], z[1] - r[1]); ende(st, r, 70 + 26 * (j % 3) + Math.max(0, .55 * l - 90) * Math.exp(-qa * 9), qa, j * 1.9, .72 * k); if (qa < 1.6 || !a.dead) ende(st, z, 34 + .3 * l * Math.exp(-qa * 5), qa, j * 2.3 + 1, .55 * k * (a.dead ? 1 - qa / 1.6 : 1));
      }
    });
  }
}
/** Zeichnet ihn samt Händen und Fäden und rechnet weiter, wie er daran hängt. */
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, s = von(a), c = a.clip, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, liegt = t < a.benommen || !!a.dead, dt = klemm(t - s.zuletzt, 0, .1); s.zuletzt = t; if (Number.isNaN(s.x)) s.x = x;
  // Die Hände laufen ihm voraus, wenn er zuschlägt, und ziehen sich hoch, wenn nichts mehr zu halten ist
  const J = jetzt(st, a), hin = s.greift && !a.dead ? s.greift.at(0)[0] + 20 : x, zy = OBEN - 200 * s.weg - 1.1 * klemm(sy - y - 60, 0, 420), n = Math.max(1, Math.ceil(dt * 120)), d = dt / n, ziel = liegt ? 0 : s.faeden ? 20 + 1.4 * s.faeden : 0, nz = liegt ? 0 : schief(s.faeden);
  for (let i = 0; i < n; i++) { s.vx += ((hin - s.x) * 190 - s.vx * 24) * d; s.x += s.vx * d; s.vy += ((zy - s.y) * 90 - s.vy * 17) * d; s.y += s.vy * d; s.vh += ((ziel - s.hoch) * 70 - s.vh * 6) * d; s.hoch += s.vh * d; s.vn += ((nz - s.neig) * 60 - s.vn * 5) * d; s.neig += s.vn * d; } if (s.hoch < 0) { s.hoch = 0; s.vh *= -.2; }
  const pendel = liegt || st.calm ? 0 : .022 * Math.sin(t * 1.25) + .010 * Math.sin(t * 2.1 + 1), rot = (liegt && !J ? 0 : pendel + s.neig) + o.rot, da = J?.sicht ?? 1;
  const b = J?.key ?? String(Math.floor(t * 12) * 4 + (liegt ? 1 : zuckt ? 2 : 0)); if (b !== blatt) {
    blatt = b; const R = rast(s, t, st.calm);
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB) : F.male(liegt ? P.liegt : zuckt ? P.zuckt : R, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB)); s.augen = F.augen(); s.orte = FAEDEN.map(f => F.ort(f.ort, [0, -120])); }
  const m = a.scale * (J?.gross ?? 1), k = born * da, Y = y - s.hoch, C = Math.cos(rot), S = Math.sin(rot), puls = st.calm ? 1 : .86 + .14 * Math.sin(t * 2.6), L: [number, number, number] = [.16, .78, .56];
  // Am Kopf aufgehängt: Schwingt er, wandern die Füße
  const X = x - 1.0 * Math.sin(pendel + (liegt && !J ? 0 : s.neig)) * 262 * m;
  if (wach(st, a)) for (const [u, v] of s.augen) { const ex = X + (u * C - v * S) * m, ey = Y + (u * S + v * C) * m, h = (liegt ? .35 : 1) * puls * born * da; st.r.add.glow(ex, ey, 12 + 5 * s.zorn, MINT[1], .75 * h, .5); st.r.add.glow(ex, ey, 2.8, MINT[0], 1.3 * h, .7); }
  st.r.lights.push({ x: X, y: Y - 130, r: 400, s: (.38 + .1 * s.zorn) * k, c: L });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x: X, y: Y, z: sy, rot, sq: o.sq, scale: m, flip: 1, al: a.al * k, hi: Math.max(o.hi, .6), wh: o.wh * .3, die: 0, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .78 * nachglut(st, a) : liegt ? .48 : .80 + .12 * s.zorn + (st.calm ? 0 : .05 * Math.sin(t * 2.3)), auraM: AURA });
  haengen(st, a, s, X, Y, m, rot, born); scheinwerfer(st, a, s, X, sy, born, dt); puppen?.male(born);
}
/** Ein alter Bühnenscheinwerfer aus dem Dachgebälk. Er folgt ihr träge, und kurz bevor sie zuschlägt, springt er auf ihr Opfer: So sieht man, wen es trifft. */
function scheinwerfer(st: Stage, a: Actor, s: Stand, x: number, y: number, k: number, dt: number): void {
  const wen = s.auf && st.t < s.aufBis ? s.auf : null, [zx, zy] = wen ? wen.at(0) : [x, y]; if (Number.isNaN(s.lx)) { s.lx = zx; s.ly = zy; } const f = 1 - Math.exp(-dt * (wen ? 16 : 3.2)); s.lx += (zx - s.lx) * f; s.ly += (zy - s.ly) * f;
  const aus = a.dead ? Math.max(0, 1 - (st.t - a.dead) / 3.4) : 1, fl = st.calm ? 1 : .94 + .06 * Math.sin(st.t * 23) * Math.sin(st.t * 3.1), h = k * aus * fl * (wen ? 1.35 : 1); if (h < .02) return;
  N.kegel(st, 1210 + (s.lx - 1210) * .12, -90, s.lx, s.ly + 14, 150, [.46, .80, .74], .15 * h, .10); st.r.lights.push({ x: s.lx, y: s.ly - 26, r: 270, s: .62 * h, c: [.66, .94, .88], h: 220 });
}
/** Ihr eigenster Angriff: Die Hände lassen sie hängen, greifen über das Opfer, haken ihm Fäden ein und führen es selbst wie eine Puppe, erst hoch, dann auf die Bretter. */
function fuehrt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, S = von(A), W = bis(A, z, 1.6, -.1); S.greift = z; st.after(hit + .30 * s, () => { S.greift = null; S.ruck = [st.t, st.t]; });
  zeige(st, A, takte([{ bis: .12, p: P.l1, weg: .16, z: .4, rot: -.06, fliegt: true }, { bis: .42, p: P.schlaff, weg: .34, z: .6, rot: -.04, fliegt: true }, { bis: .92, p: P.dreht, weg: .36, z: .35, fliegt: true, gross: 1.04 }, { bis: 1.08, p: P.l1b, weg: .20, z: .3, fliegt: true }, { bis: 1.3, p: rast(S, st.t, true), weg: 0, z: .1, fliegt: true }], hit), W, .3);
  const einh = z.at(0)[1] - z.at(1)[1], g = z.size * einh, HUB = 2.7, an: [number, number][] = [[-.26, .52], [.24, .50], [-.10, .92], [.12, .90], [0, .14]], hebt = (q: number): number => q < .24 * s ? 0 : q < hit - .07 ? weich((q - .24 * s) / (.17 * s)) : Math.max(0, 1 - (q - hit + .07) / .07) ** 1.5;
  st.mod(z, hit + .3 * s, (_, q, o) => { const k = hebt(q); o.z += HUB * k; o.rot += (.16 * Math.sin(q * 30) + .10) * k; o.sq *= 1 + .05 * k; });
  st.run(hit + .62 * s, (_, p) => {
    const q = p * (hit + .62 * s), [bx, by] = z.at(0), hoch = 1 - weich((q - .08 * s) / (.15 * s)), ab = Math.max(0, q - hit - .10 * s);
    for (const [j, F] of FAEDEN.entries()) { const [u, v] = an[j]!, i = F.hand, [rx, ry] = finger(S.hand[i], ...F.ring), r: P2 = [S.x + (i ? SEIT : -SEIT) + (rx - 270) * HS, S.y + (ry - 210) * HS], e: P2 = [bx + u * g * .8, by - v * g - HUB * einh * hebt(q)], y = r[1] + (e[1] - r[1]) * (1 - hoch), x = r[0] + (e[0] - r[0]) * (1 - hoch), k = klemm(1 - ab / (.40 * s)); if (q < .06 * s) continue;
      schnur(st, r, ab ? [x + 40 * Math.sin(q * 20 + j) * ab, r[1] + (y - r[1]) * (1 - weich(ab / (.4 * s)))] : [x, y], ab ? 26 : 10 * (1 - hebt(q)), ab ? 6 : 3 * hebt(q), 1.1 * k, 1.1); if (!ab && hoch < .05) st.r.add.glow(e[0], e[1], 13, MINT[1], .7); }
  });
  st.after(.24 * s, () => { const [x, y] = z.at(z.size * .5); st.licht(x, y, 420, MINT[1], 1.0, .3); N.staub(st, z.at(0)[0], z.at(0)[1], { r: 70, al: .35, farbe: HOLZSTAUB }); });
  st.after(hit, () => { const [x, b] = z.at(0), y = b - g * .35; bossbild(st, x, y, MINT[1], 'faden', 1.57); N.druck(st, x, b, 460, .9, HOLZSTAUB); N.splitter(st, x, b - 6, b, 14, { stoff: 'holz', kraft: 1 }); st.shake(12); st.stoss(.035, x, y); });
}

/** Die Hände reißen ihn aus dem Bild, und er stürzt von oben auf das Opfer. */
function sturzflug(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, S = von(A), W = bis(A, z, 1.15, -.12); S.ruck = [st.t, st.t]; const ab = A.at(0); N.staub(st, ab[0], ab[1], { r: 90, al: .4, farbe: HOLZSTAUB });
  zeige(st, A, takte([{ bis: .17, p: P.hoch, z: 7.4, fliegt: true }, { bis: .38, p: P.hoch, z: 7.8, weg: 1, fliegt: true }, { bis: .49, p: P.faellt, weg: 1, z: 0, fliegt: true, gross: 1.08 }, { bis: .84, p: P.landet, weg: 1, sq: .84, gross: 1.08 }, { bis: 1.06, p: P.l2, weg: .92, z: 2.4, fliegt: true }, { bis: 1.42, p: rast(S, st.t, true), weg: 0, z: .3, fliegt: true }], hit), W, .3);
  // Bevor er kommt, liegt sein Schatten schon auf dem Opfer
  st.run(hit, (_, p) => { const [x, y] = z.at(0), k = weich((p - .3) / .6); if (k > .02) st.r.shadows.push([x + 70, y + 4, 60 + 60 * k, .9 * k]); });
  st.after(hit, () => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; bossbild(st, x, y, MINT[1], 'faden', 1.57); N.druck(st, x + 60, b, 420, .8, HOLZSTAUB); N.splitter(st, x + 60, b - 6, b, 12, { stoff: 'holz', kraft: .9 }); st.shake(11); st.stoss(.035, x, y); });
  st.after(.86 * s, () => { if (!A.dead) von(A).ruck = [st.t, st.t]; });
}
/** Er wird nach hinten gezogen, losgelassen und schwingt an seinen Fäden quer übers Feld, die Porzellanhände voraus. */
function pendel(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, S = von(A), W = bis(A, z, .75, -.1); S.ruck = [st.t, st.t + .1 * s];
  zeige(st, A, takte([{ bis: .24, p: P.holt, weg: -.20, z: 1.3, rot: -.14, fliegt: true }, { bis: .42, p: P.schwingt, weg: .55, z: .35, rot: -.10, fliegt: true, gross: 1.05 }, { bis: .50, p: P.schwingt, weg: 1, z: .55, rot: .04, fliegt: true, gross: 1.09 }, { bis: .70, p: P.schwingt, weg: 1.12, z: 1.35, rot: .20, fliegt: true, gross: 1.08 }, { bis: .94, p: P.l2, weg: .55, z: 1.1, rot: .06, fliegt: true, gross: 1.05 }, { bis: 1.18, p: P.schlaff, weg: -.06, z: .8, rot: -.08, fliegt: true }, { bis: 1.52, p: rast(S, st.t, true), weg: 0, z: .1, rot: .05, fliegt: true }], hit), W, .3);
  st.after(hit, () => { const [x, y] = z.at(z.size * .58), b = z.at(0)[1]; bossbild(st, x, y, MINT[1], 'faden', 1.45); N.staub(st, x - 40, b, { r: 120, al: .5, zieht: -120, farbe: HOLZSTAUB }); N.funken(st, x, y, 14, { pal: MINT, winkel: [2.5, 3.9], tempo: [120, 620], boden: b }); st.shake(8); st.stoss(.03, x, y); });
}

/** Wo der Faden j an ihm hängt, auf dem Schirm. */
const stelle = (a: Actor, j: number): P2 => { const [x, y] = a.at(0), s = von(a), [u, v] = s.orte[j]!; return [x + u * a.scale, y - s.hoch + v * a.scale]; };
bewegt('marionette', {
  treff: () => [{ bis: .10, p: P.treff1, zittert: 1, rot: .10 }, { bis: .30, p: P.treff2, rot: .05 }],
  geht: 5.2, augenAus: 1.15,
  stirbt(st, a) {
    ton(st, 'marionette.ende');
    const s = von(a), [x, y] = a.at(0); for (let j = 0; j < 5; j++) if (j >= 5 - s.faeden) s.ab[j] = st.t; s.ruck = [st.t + .1, st.t + .1]; const lag = s.faeden === 0; s.faeden = 0;
    zeige(st, a, lag ? [{ bis: 9, p: P.haufen }] : [{ bis: .16, p: P.schlaff, z: .1 }, { bis: .32, p: P.knickt }, { bis: .62, p: P.kniet, sq: .9 }, { bis: 9, p: P.haufen, sq: .95 }]);
    if (!lag) st.after(.34, () => { N.staub(st, x + 20, y, { r: 170, al: .6, dur: 1.6, farbe: HOLZSTAUB }); st.shake(9); N.splitter(st, x + 30, y - 10, y, 6, { stoff: 'knochen', kraft: .5 }); });
    puppen?.haengt(0); s.greift = null;
    // Die Hände lassen los und verschwinden nach oben, sein Staub folgt ihnen
    st.after(2.1, () => { s.weg = 1.6; }); zerfaellt(st, a, { stoff: 'glas', pal: [[1, 1, 1], [.42, .96, .74], [.05, .32, .25]], ab: 1.35, dur: 2.2, zieht: [.98, -.18], wind: [-24, -150], schwer: 0, hell: 1.45, eigen: .6, n: 850 });
  },
});

export const MARIONETTE_BILD: Chefbild = {
  hit: .5, abschied: 4.9,
  look: { sprite: 'marionette', size: 4.0, scale: 1.18, shadow: 78 }, platz: id => id === 'marionette' ? [7.5, .2] : undefined, intro: INTRO_MARIONETTE,
  lade: st => laedt ??= (async () => { toeneLaden('marionette');
    const [F, H] = await Promise.all([new Blattfigur('marionette').lade(), ladeBild(BILD['p_blatt_marionette_haende']!)]); figur = F;
    haendeBild = H; await ladePuppen();
    st.maler.set('marionette', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born));
  })(),
  aufbau(f) { toeneLaden('marionette'); blatt = ''; puppen = new Puppen(f.st); antreten(f.st, 'marionette'); art = Math.floor(Math.random() * 3); },
  schlag(f, A, ziel, hit) { art = (art + 1) % 3; const S = von(A), st = f.st; S.auf = ziel; S.aufBis = st.t + hit + .35; [pendel, sturzflug, fuehrt][art]!(st, A, ziel, hit); st.after(hit * .5, () => puppen?.zuckt(1, -1, hit * .5 + .25)); ton(st, 'marionette.zieht', hit); ton(st, 'marionette.arm', hit); },
  toene: { fadenab: 'marionette.faden', sturz: 'marionette.sturz', aufzug: 'marionette.straff' },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), M = B.marionette;
    if (s.was === 'fadenab') st.after(vor, () => {
      const j = 4 - s.wert!, p = stelle(A, j); S.faeden = s.wert!; S.ab[j] = st.t; puppen?.haengt(s.wert! - 1); { const H = S.hand[FAEDEN[j]!.hand]; H.v[FAEDEN[j]!.finger] = -9; } S.vn += j % 2 ? .9 : -.9; S.vh -= 60; S.ruck[FAEDEN[j]!.hand] = st.t;
      st.licht(p[0], p[1] - 60, 380, MINT[1], 1.3, .45); N.funken(st, p[0], p[1] - 40, 16, { pal: MINT, tempo: [80, 420], winkel: [-2.6, -.5] }); st.halt(.05); if (s.wert) f.ui.pop([p[0], p[1] - 40], s.wert === 1 ? 'noch 1 Faden' : `noch ${s.wert} Fäden`, { name: '', icon: '', col: '#9df5d4' }, false); });
    if (s.was === 'knoten') { const j = 5 - s.wert!; st.after(Math.max(0, vor - .34), () => { S.faeden = s.wert!; S.an[j] = st.t; puppen?.haengt(s.wert! - 1); S.ruck[FAEDEN[j]!.hand] = st.t; }); st.after(vor, () => { S.vh += 90; S.vn -= .5; const p = stelle(A, j); st.licht(p[0], p[1], 260, MINT[1], .8, .35); /* TON: Knoten zieht fest */ }); }
    if (s.was === 'sturz') st.after(vor, () => {
      const [x, y] = A.at(0); S.faeden = 0; A.clip = null; A.benommen = st.t + (M.liegt + .2) * WAIT; S.weg = .28; S.zorn = 0; zeige(st, A, [{ bis: .10, p: P.schlaff }, { bis: .24, p: P.knickt }, { bis: .52, p: P.kniet, sq: .88, zittert: .5 }, { bis: .95, p: P.haufen, sq: .93 }], [0, 0], .05);
      st.after(.24, () => { st.shake(13); N.druck(st, x + 10, y, 460, .8, HOLZSTAUB); N.splitter(st, x + 30, y - 12, y, 9, { stoff: 'knochen', kraft: .6 }); N.splitter(st, x + 60, y - 6, y, 8, { stoff: 'holz', kraft: .7 }); st.licht(x + 20, y - 60, 620, MINT[1], 1.5, .8); }); st.after(.52, () => { st.shake(5); N.staub(st, x - 30, y, { r: 110, al: .45, farbe: HOLZSTAUB }); }); f.ui.banner('Kein Faden mehr', 'Sie liegt schutzlos da, bis die Hände neue herunterlassen.'); });
    if (s.was === 'aufzug') { S.weg = 0; st.after(Math.max(0, vor - .3), () => { S.faeden = s.wert!; puppen?.haengt(4); for (let j = 0; j < 5; j++) S.an[j] = st.t - .05 * (4 - j) + .1; });
      st.after(vor, () => { const [x, y] = A.at(0); A.benommen = 0; S.ruck = [st.t, st.t]; S.zorn = Math.min(1, S.zorn + .5); S.vh += 240; zeige(st, A, [{ bis: .30, p: P.schlaff, z: .9, fliegt: true }, { bis: .62, p: P.hoch, z: 1.4, fliegt: true }, { bis: .74, p: P.wuetet2, z: .2, sq: .94, wisch: true, gross: 1.05 }, { bis: 1.5, p: P.wuetet, z: 0, zittert: .5, gross: 1.05 }, { bis: 1.75, p: P.haengt, z: .1, fliegt: true }], [0, 0], .3); N.staub(st, x + 60, y, { r: 150, al: .5, farbe: HOLZSTAUB }); st.licht(x, y - 160, 680, MINT[1], 1.5, .8); st.shake(6); }); }
  },
};
