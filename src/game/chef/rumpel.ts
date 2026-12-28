/** Rumpelstilzchen im Kampf: Figur aus gezeichneten Posen (`RUMPEL_P` in `bossposen.ts`), dazu das drehende Spinnrad aus `rumpel3d.ts`, seine drei eigenen Schritte und sein Hieb mit dem Goldfaden. */
import type { Zeichnung } from '../heldlicht.ts';
import { zerfaellt } from '../zerfall.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, takte, wach, zeige, nachglut } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { ding, ladeDinge, legeDinge, wirf } from '../dinge.ts';
import * as N from '../natur.ts';
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx, toeneLaden } from '../audio.ts';
import { FALL } from '../figures.ts';
import { HB } from '../gl.ts';
import { COL } from '../icons.ts';
import { INTRO_RUMPEL } from '../intro_rumpel.ts';
import { Blattfigur } from '../bossblatt.ts';
import { RUMPEL_P as P, rumpelRuhe } from '../bossposen.ts';
import { GROESSE, Rumpel3D, TEILUNG } from '../rumpel3d.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const FADEN: Pal = [[1, .97, .80], [1, .74, .20], [.55, .30, .04]], ELFENBEIN: Pal = [[1, .98, .92], [.95, .86, .66], [.45, .34, .20]];
/** Flüssiges Gold. */ const GOLD: [number, number, number] = [1, .66, .13], HITZE: [number, number, number] = [.42, .34, .22];
/** Farbe seiner Aura als Matrix, wie LIMETTE und ROSA in stage.ts. */ const AURA = [0, 0, .589, 0, 0, .384, 0, 0, .062];
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x);

/** Goldnetz: Beim Spinnen spannen sich Fäden vom Rad über die Dächer, je voller die Spule, desto mehr. Reißt der Faden, sacken sie durch und verlöschen. In der Ruhe hängen nur drei. */
const HAKEN: P2[] = [[1500, 96], [1180, 150], [1790, 110], [1010, 236], [1880, 250], [1340, 70], [900, 330], [1660, 66], [1250, 300]];
function netz(st: Stage, A: Actor, z: { voll: number; spinnt: boolean; tempo: number }): void {
  const n = nabe(A), t = Math.floor(st.t * 12) / 12, menge = 3 + (HAKEN.length - 3) * klemm(z.voll * 1.5), ende: [P2, number, number][] = [];
  for (const [i, h] of HAKEN.entries()) {
    const da = klemm(menge - i); if (da < .02) break; const straff = klemm(z.voll * 3), hang = (1 - straff) * (46 + 12 * i) + (st.calm ? 0 : 3 * Math.sin(t * (z.spinnt ? 23 : 1.4) + i * 2)), al = da * (.13 + .50 * straff), wuchs = i < 3 ? 1 : weich(da), e: P2 = [n[0] + (h[0] - n[0]) * wuchs, n[1] + (h[1] - n[1]) * wuchs];
    faden(st, n, e, hang, al, 1 + .5 * straff); ende.push([e, hang, al * straff]);
  }
  // Querfäden wie in einem Spinnennetz, erst wenn die Spule gut gefüllt ist
  const reihe = ende.filter(e => e[2] > .1).sort((a, b) => Math.atan2(a[0][1] - n[1], a[0][0] - n[0]) - Math.atan2(b[0][1] - n[1], b[0][0] - n[0]));
  for (let i = 1; i < reihe.length; i++) for (const u of [.34, .62]) { const [a, ha, la] = reihe[i - 1]!, [b, hb, lb] = reihe[i]!, auf = (e: P2, h: number): P2 => [n[0] + (e[0] - n[0]) * u, n[1] + (e[1] - n[1]) * u + h * 4 * u * (1 - u)]; faden(st, auf(a, ha), auf(b, hb), 9, .7 * Math.min(la, lb) * klemm(z.voll * 3 - 1), .9); }
}
/** Was er gerade tut. `fuelle`: wie voll die Spule wird, je mehr Zähne, desto voller. */
interface Stand { spinnt: boolean; seit: number; fuelle: number; voll: number; winkel: number; tempo: number; zuletzt: number; nabe: P2; hand: P2; /** Hand im letzten Blatt, geglättet für den Faden. */ glatt: P2; }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { spinnt: false, seit: 0, fuelle: 0, voll: 0, winkel: 0, tempo: 0, zuletzt: 0, nabe: [-80, -50], hand: [-20, -80], glatt: [-20, -80] }); return s; };
const nabe = (a: Actor): P2 => { const [x, y] = a.at(0), s = von(a); return [x + s.nabe[0] * a.scale, y + s.nabe[1] * a.scale]; }, hand = (a: Actor): P2 => { const [x, y] = a.at(0), s = von(a); return [x + s.glatt[0] * a.scale, y + s.glatt[1] * a.scale]; };

/** Ein Zahn aus Licht: Krone und zwei Wurzeln. */
export function zahn(st: Stage, x: number, y: number, s: number, c: Pal, amp: number, rot: number): void {
  const u = Math.cos(rot), v = Math.sin(rot), q = (a: number, b: number): P2 => [x + (a * u - b * v) * s, y + (a * v + b * u) * s], A = st.r.add, L = st.r.lines, z = (a: P2, b: P2, w: number) => L.seg(K.LINE, a[0], a[1], b[0], b[1], s * w, 5, ...c, amp); A.glow(x, y, s * 3.2, c[1], .30 * amp);
  z(q(-.42, -.45), q(.42, -.45), .85); z(q(-.40, .15), q(.40, .15), .75); for (const d of [-1, 1]) { z(q(.50 * d, .3), q(.58 * d, 1.0), .48); z(q(.58 * d, 1.0), q(.46 * d, 1.55), .26); }
}
/** Zähne fliegen nacheinander von a nach b. `gold`: Sie werden unterwegs golden, sonst umgekehrt. */
function zaehne(st: Stage, a: P2, b: () => P2, n: number, dur: number, gold: boolean): void {
  const Z = Array.from({ length: n }, (_, i) => ({ d: n > 1 ? .4 * i / (n - 1) : 0, h: 90 + 70 * ((i * .618) % 1), o: (i * .381 % 1 - .5) * 70, w: 3 + 3 * ((i * .53) % 1) }));
  st.run(dur, (_, p) => { const e = b(); for (const z of Z) { const k = (p - z.d) / .6; if (k <= 0 || k >= 1) continue; const w = weich(k), g = gold ? w : 1 - w, al = Math.min(1, 7 * k, 7 * (1 - k)), x = a[0] + (e[0] - a[0]) * w + z.o * (1 - w), y = a[1] + (e[1] - a[1]) * w - z.h * Math.sin(k * Math.PI), m = weich(klemm((g - .3) / .3)); if (m < 1) ding(st, 'zahn', 0, x, y, 74, z.w * k * 2, { rot: z.w * k, al: al * (1 - m), rand: [.4, .3, .14] }); if (m > 0) ding(st, 'muenze', 0, x, y, 70, z.w * k * 3, { rot: z.w * k * .5, al: al * m, rand: GOLD }); st.r.add.glow(x, y, 60, GOLD, .5 * al * 4 * m * (1 - m) + .12 * al * m); } });
}
/** Goldgarn: drei dünne, umeinander gedrehte Fasern entlang einer Bahn. Licht läuft in Glanzpunkten darüber, dazwischen bleibt es dunkles Metall. */
function garn(st: Stage, P: P2[], q: number, al: number, dick = 1): void {
  const n = P.length - 1; let l = 0; const L = P.map((p, i) => l += i ? Math.hypot(p[0] - P[i - 1]![0], p[1] - P[i - 1]![1]) : 0), N_ = P.map((_, i): P2 => { const a = P[Math.max(0, i - 1)]!, b = P[Math.min(n, i + 1)]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / d, (b[0] - a[0]) / d]; });
  for (let f = 0; f < 3; f++) { const o = (i: number): P2 => { const s = 2.5 * dick * Math.sin(L[i]! * .16 + f * 2.094) * (1 + 1.6 * klemm((i / n - .88) / .12)); return [P[i]![0] + N_[i]![0] * s, P[i]![1] + N_[i]![1] * s]; };
    for (let i = 0; i < n; i++) { const a = o(i), b = o(i + 1), vorn = .5 + .5 * Math.cos(L[i]! * .16 + f * 2.094), glanz = Math.max(0, Math.sin(L[i]! * .021 - q * 26 + f)) ** 6; st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], (.55 + .45 * vorn) * dick, 3 + 5 * glanz, ...FADEN, al * (.22 + .3 * vorn + .75 * glanz)); } }
}
/** Der Faden als Peitsche von a nach e. `rolle`: wie weit sich das Ende einrollt (Bogenmaß), `welle`: wie weit er ausschlägt. */
function peitsche(st: Stage, a: P2, e: P2, q: number, rolle: number, welle: number, al: number): void {
  const n = 64, dx = e[0] - a[0], dy = e[1] - a[1], l = Math.hypot(dx, dy) || 1, w0 = Math.atan2(dy, dx), R: P2[] = [[0, 0]]; let x = 0, y = 0;
  for (let i = 1; i <= n; i++) { const u = i / n, w = w0 + rolle * klemm((u - .62) / .38) ** 1.5; x += Math.cos(w) * l / n; y += Math.sin(w) * l / n; R.push([x, y]); }
  // Das Ende landet genau in e, dazwischen läuft eine Welle nach vorn und wird zur Spitze hin kürzer
  const fx = dx - x, fy = dy - y, P = R.map(([X, Y], i): P2 => { const u = i / n, s = welle * Math.sin(u * u * 13 - q * 34) * Math.sin(Math.PI * u) + 16 * 4 * u * (1 - u) * (1 - klemm(Math.abs(rolle))); return [a[0] + X + fx * u - dy / l * s * .4, a[1] + Y + fy * u + s]; }); garn(st, P, q, al);
  const p = P[n]!; st.r.add.glow(p[0], p[1], 16, FADEN[1], .5 * al); st.r.lights.push({ x: p[0], y: p[1], r: 300, s: .7 * al, c: FADEN[1] });
}
/** Schlingen um das Opfer: Nur die Hälfte vor dem Körper ist zu sehen. */
function schlingen(st: Stage, m: P2, r: number, q: number, al: number): void { for (let j = -1; j <= 1; j++) garn(st, Array.from({ length: 19 }, (_, i): P2 => { const w = Math.PI * i / 18; return [m[0] + r * (1 - .1 * Math.abs(j)) * Math.cos(w), m[1] + 17 * j + 5 * Math.cos(w) * (j + .4) + r * .26 * Math.sin(w)]; }), q + j, al); }
/** Durchhängender Faden zwischen zwei Punkten. */
function faden(st: Stage, a: P2, b: P2, hang: number, amp: number, w = 1.5): void { const f = (u: number): P2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + hang * 4 * u * (1 - u)]; for (let i = 0; i < 14; i++) { const p = f(i / 14), q = f((i + 1) / 14); st.r.lines.seg(K.LINE, p[0], p[1], q[0], q[1], w, 11, ...FADEN, amp); } }

let laedt: Promise<void> | null = null, figur: Blattfigur | null = null, achse: P2 = [-80, -50], blatt = '', augen: P2[] = [];
/** Bilder des Rads von einer Speiche zur nächsten, einmal beim Laden gezeichnet. */ const RAD = 12;
/** Die Figur bekommt alle 1/12 Sekunde ein neues Blatt, beim Spinnen alle 1/24. Rad und Faden laufen in jedem Bild weiter, sonst ruckeln die Speichen. */
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), schlag = !!c && c.n === 'a' && t - c.t0 > c.hit * .3, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, spinnt = s.spinnt && !a.dead;
  const dt = klemm(t - s.zuletzt, 0, .1); s.zuletzt = t; s.tempo += ((spinnt ? st.calm ? 1.6 : 3.4 : 0) - s.tempo) * Math.min(1, dt * (spinnt ? 3 : 1.6)); s.winkel -= s.tempo * dt; s.voll += ((spinnt ? s.fuelle * (1 - Math.exp(-(t - s.seit) * .9)) : 0) - s.voll) * Math.min(1, dt * 6);
  const fps = spinnt ? 24 : 12, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), b = J?.key ?? String(Math.floor(t * fps) * 8 + (matt ? 1 : schlag ? 3 : zuckt ? 4 : spinnt ? 2 : 0)); if (b !== blatt) {
    blatt = b; const p = matt ? P.matt : schlag ? P.zieh : zuckt ? P.zuck : spinnt ? [P.spinn, P.spinn2, P.spinn, P.spinn3][Math.floor(t * 5) % 4]! : rumpelRuhe(st.calm ? t % 7 : t);
    st.r.heroPic(HB.n + 2, J ? maleSatz(F, J, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB) : F.male(p, x, y, 1 / fps, t, Math.max(.6, 1.5 * st.r.quality), HB)); augen = F.augen(); s.nabe = achse; s.hand = F.ort('hand', [-40, -110]); }
  { const k = Math.min(1, dt * 14); s.glatt = [s.glatt[0] + (s.hand[0] - s.glatt[0]) * k, s.glatt[1] + (s.hand[1] - s.glatt[1]) * k]; }
  if (eigen) die = 0; const L: [number, number, number] = [.90, .62, .14], k = (1 - die) * born * da, m = a.scale * (J?.gross ?? 1), puls = st.calm ? 1 : .88 + .12 * Math.sin(t * 4.2);
  if (wach(st, a) && (J || !matt)) for (const [u, v] of augen) { st.r.add.glow(x + u * m, y + v * m, 11, [1, .74, .08], .55 * puls, .45); st.r.add.glow(x + u * m, y + v * m, 3.2, [1, .96, .6], 1.4 * puls, .7); }
  if (s.voll > .02 && !a.dead) { const g = s.voll * (.9 + .1 * Math.sin(t * 7)), X = x + s.nabe[0] * m, Y = y + s.nabe[1] * m; const G: Pal[1] = FADEN[1]; st.r.add.glow(X, Y, 60 + 90 * s.voll, G, 1.1 * g); st.r.add.glow(X, Y, 14 + 22 * s.voll, [1, .86, .42], 1.9 * g); if (spinnt && !schlag) faden(st, [X, Y - 6], hand(a), 5 + 4 * Math.sin(t * 13), .8 * Math.min(1, s.voll * 4), 1.2); st.r.lights.push({ x: X, y: Y, r: 300 + 160 * s.voll, s: 1.1 * g * k, c: L }); }
  st.r.lights.push({ x, y: y - 100, r: 400, s: (.34 + (spinnt ? .2 : 0)) * k, c: L }); st.r.add.glow(x, y + 4, 170, L, .15 * k, .16);
  // Das Rad steht fest auf dem Boden, nur im Tod kippt es mit
  { const [rx, ry] = a.at(0), w = ((s.winkel / TEILUNG) % 1 + 1) % 1; st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 3 + Math.floor(w * RAD) % RAD), x: rx, y: ry, z: sy - 1, rot: a.dead && !eigen ? -.9 * klemm((t - a.dead) / FALL) : 0, sq: 1, scale: m, flip: 1, al: a.al * born, hi: .2, wh: 0, die, tint: [0, 0, 0, 0], rim: [L[0] * .15, L[1] * .15, L[2] * .15], left: false, ghost: 0, aura: a.dead ? 0 : matt ? .08 : .16 + .4 * s.voll, auraM: AURA }); }
  st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot - (a.dead && !eigen ? -.9 * klemm((t - a.dead) / FALL) : 0), sq: o.sq, scale: a.scale * (J?.gross ?? 1), flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .78 * nachglut(st, a) : matt ? .2 : .78 + (spinnt ? .25 : 0) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA });
}

/** Welcher Angriff zuletzt kam: 0 Goldfaden, 1 Stampfen. */ let art = 1;
/** Er springt über das halbe Feld und stampft dem Opfer vor die Füße, tobt kurz und hüpft zurück ans Rad. */
function stampfen(st: Stage, A: Actor, ziel: Actor, hit: number): void {
  const s = hit / .5, weg = bis(A, ziel, 1.35, -.2), start = A.at(0);
  zeige(st, A, takte([{ bis: .08, p: P.hockt, sq: .86 }, { bis: .17, p: P.l1, weg: .12, z: .35, fliegt: true }, { bis: .41, p: P.springt, weg: .84, z: 2.7, fliegt: true, sq: 1.14, gross: 1.04 }, { bis: .49, p: P.stampft, wisch: true, weg: 1, z: 0, fliegt: true, gross: 1.12 }, { bis: .64, p: P.stampft, weg: 1, sq: .78, zittert: 1.6, gross: 1.12 }, { bis: .82, p: P.l2, weg: 1, zittert: .8, gross: 1.12 }, { bis: .88, p: P.tobt1, weg: 1, gross: 1.08 }, { bis: .98, p: P.tobt2, weg: 1, gross: 1.08 }, { bis: 1.08, p: P.tobt1, weg: 1, gross: 1.08 }, { bis: 1.38, p: P.springt, weg: 0, fliegt: true }, { bis: 1.52, p: P.hockt, sq: .84 }], hit), weg);
  st.mod(A, .30 * s, (p, _, o) => { o.z += 4 * 1.7 * p * (1 - p); }, 1.08 * s); st.after(.15 * s, () => { N.staub(st, start[0], start[1] + 4, { r: 210, al: .7, dur: 1, farbe: HITZE }); N.splitter(st, start[0], start[1] - 6, start[1], 7, { stoff: 'stein', k: .6 }); });
  st.after(hit, () => { const b = ziel.at(0)[1], [x, y] = [ziel.at(0)[0] + 60, b - 50]; bossbild(st, x, y, GOLD, 'gold', 1.5); st.shake(16); st.stoss(.035, x, y); N.druck(st, x, b, 620, 1, HITZE); N.splitter(st, x, b - 12, b, 26, { stoff: 'stein', k: 1.05 }); N.funken(st, x, b - 16, 26, { pal: FADEN, boden: b, winkel: [-2.9, -.3] }); st.licht(x, y, 800, FADEN[1], 1.5, .6);
    // Unter seinem Fuß springt das Gold aus den Ritzen
    N.spritzer(st, x, b - 20, { r: 210, farbe: GOLD, glanz: 1, dir: 1, durch: .7, boden: b, rot: -.9 }); wirf(st, 'muenze', x, b - 20, b, 7, { kraft: .9, hoch: [44, 68], rand: GOLD, liegt: 1.3 }); for (let i = 0; i < 4; i++) st.fleck(x - 90 + 60 * i, b + 6 * (i % 2), 12 + 5 * i, 0, .4, GOLD); });
}
bewegt('rumpel', {
  treff: () => [{ bis: .12, p: P.treff1, zittert: 1.2, sq: 1.08 }, { bis: .32, p: P.treff2, sq: .88 }],
  geht: 3.4, augenAus: 1.9,
  /** Wie im Märchen: Er stampft den Fuß in den Boden, zerrt mit beiden Händen am anderen und zerreißt sich dabei zu lauter Gold. */
  stirbt(st, a) {
    zeige(st, a, [{ bis: .14, p: P.treff1, zittert: 1.5 }, { bis: .27, p: P.tobt1 }, { bis: .39, p: P.tobt2 }, { bis: .51, p: P.tobt1 }, { bis: .70, p: P.springt, z: .9, fliegt: true, sq: 1.1 }, { bis: .78, p: P.zerrt, z: 0, fliegt: true }, { bis: 1.05, p: P.zerrt, sq: .84, zittert: 1.4 }, { bis: 1.24, p: P.zerrt2, zittert: .8 }, { bis: 1.40, p: P.zerrt, sq: .94 }, { bis: 9, p: P.zerrt2, sq: 1.08 }]);
    const [x, b] = a.at(0), y = b - 100; st.after(.78, () => { st.shake(12); N.druck(st, x, b, 420, .8, HITZE); N.splitter(st, x, b - 10, b, 24, { stoff: 'stein', k: 1 }); st.fleck(x - 6, b, 34, 0, .7, [.02, .015, .01]); });
    // Er leuchtet auf, dann blättert er von oben her als Blattgold davon, bis nichts mehr da ist, auch das Rad nicht
    st.run(.9, (_, p) => { st.r.lights.push({ x, y, r: 300 + 700 * p, s: 1.4 * p * p, c: FADEN[1] }); st.r.add.glow(x, y, 80 + 60 * p, FADEN[1], .4 * p * p); }, 1.05);
    zerfaellt(st, a, { stoff: 'gold', pal: [[1, .97, .76], [1, .74, .24], [.45, .22, .03]], ab: 1.8, dur: 2.2, zieht: [.2, .98], wind: [-90, -46], schwer: 80, hell: 1.5, eigen: .15, n: 950 });
  },
});

export const RUMPEL_BILD: Chefbild = {
  look: { sprite: 'rumpel', size: 2.5, scale: 1.8 * GROESSE, shadow: 60 }, platz: id => id === 'rumpel' ? [9.4, .8] : undefined, hit: .5, abschied: 4.8, intro: INTRO_RUMPEL,
  lade: st => laedt ??= (async () => { toeneLaden('rumpel'); await Promise.all([ladeDinge('muenze'), ladeDinge('zahn')]); const rad = new Rumpel3D(); await rad.lade(datei('held.glb')); rad.radbilder(RAD, 1.25, HB, (i, c) => { const z = c as Zeichnung, form = z.form; z.form = undefined; z.gemalt = true; st.r.heroPic(HB.n + 3 + i, z); z.gemalt = false; z.form = form; }); achse = rad.orte().nabe; figur = await new Blattfigur('rumpel').lade(); st.maler.set('rumpel', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  aufbau(f) { toeneLaden('rumpel');
    antreten(f.st, 'rumpel'); art = 1; const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'rumpel'); legeDinge(st, 'muenze'); legeDinge(st, 'zahn'); if (!A) return; let naechst = 0;
    st.run(1e9, () => { if (!A.dead && A.al > .5) netz(st, A, von(A)); });
    // Beim Spinnen tropft geschmolzenes Gold vom Rad und bleibt als Pfütze liegen
    st.run(1e9, () => { const z = von(A); if (A.dead || !z.spinnt || z.voll < .1 || st.t < naechst) return; naechst = st.t + (st.tempo < 4 ? .16 : .5); const p = nabe(A), b = A.at(0)[1]; N.funken(st, p[0], p[1] + 8, 3, { pal: FADEN, tempo: [60, 340], winkel: [1.9, 4.2], boden: b, leben: [.4, .9], w: 4.5 }); if (Math.random() < .3) st.fleck(p[0] - 20 + 90 * (Math.random() - .5), b + 14 * Math.random(), 9 + 12 * Math.random(), 0, .3, GOLD); });
  },
  schlag(f, A, ziel, hit) {
    const st = f.st, von_ = () => hand(A), nach = () => ziel.at(ziel.size * .5); sfx.peitsche(hit); art = st.tempo < 4 && !st.calm && !von(A).spinnt ? 1 - art : 0; if (art) return stampfen(st, A, ziel, hit);
    zeige(st, A, takte([{ bis: .24, p: P.holt, sq: 1.06, zittert: .8 }, { bis: .31, p: P.peitscht, wisch: true, gross: 1.06 }, { bis: .62, p: P.peitscht, gross: 1.06, sq: .95 }, { bis: .94, p: P.l2, gross: 1.05 }], hit));
    // Der Faden rollt sich im Flug aus, schlingt sich kurz um das Opfer und schnurrt dann lose zurück
    const HALT = .16, AB = .34;
    st.run(hit + HALT + AB, q => { const zu = q < hit, r = klemm((q - hit - HALT) / AB), k = zu ? klemm((q - hit * .52) / (hit * .48)) ** 2 : 1 - r ** 1.6; if (k <= .01) return; const a = von_(), b = nach();
      if (zu) peitsche(st, a, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 60 * k * (1 - k)], q, 5.2 * (1 - k), 26 * (1 - k), 1);
      else if (r <= 0) { const z = klemm((q - hit) / HALT); peitsche(st, a, [b[0] + 34, b[1]], q, 0, 9 * (1 - z), 1); schlingen(st, b, 46 - 10 * z, q, 1); }
      else { peitsche(st, a, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 120 * r * (1 - r)], q, -6 * weich(klemm(r * 2.2)), 30 * r, 1 - r ** 3); if (r < .35) schlingen(st, [b[0], b[1] + 60 * r], 36 + 60 * r, q, 1 - r / .35); } });
    st.after(hit, () => { const [x, y] = nach(); bossbild(st, x, y, GOLD, 'gold', 3); const b = ziel.at(0)[1]; N.spritzer(st, x, y, { r: 230, farbe: GOLD, glanz: 1, dir: -1, durch: .7, boden: b }); N.spritzer(st, x, y, { r: 150, farbe: GOLD, glanz: 1, dir: 1, durch: .7, boden: b, rot: -.5 }); st.licht(x, y, 760, FADEN[1], 1.5, .6); st.welle(x, y, 380, 10, .35); N.funken(st, x, y, 20, { pal: FADEN, boden: b }); wirf(st, 'muenze', x, y, b, st.tempo < 4 ? 8 : 3, { kraft: .8, hoch: [44, 66], rand: GOLD, liegt: 1.3 }); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, z = von(A), n = s.wert ?? 0, wort = `${n} ${n === 1 ? 'Zahn' : 'Zähne'}`, stueck = Math.min(9, n), taschen: P2 = [st.hero.at(1.1)[0] + 20, st.hero.at(1.1)[1]];
    if (s.was === 'klau') {
      zeige(st, A, [{ bis: vor * .4, p: P.hockt, sq: .92 }, { bis: vor * .6, p: P.greift, wisch: true }, { bis: vor + .4, p: P.greift, zittert: 1 }, { bis: vor + .75, p: n ? P.jubelt : P.tobt1 }]); sfx.klau(stueck); const dur = 1.15;
      if (n) { st.run(vor + .35, q => { const k = q < vor ? weich(klemm(q / vor)) : 1 - klemm((q - vor) / .35), a = hand(A); faden(st, a, [a[0] + (taschen[0] - a[0]) * k, a[1] + (taschen[1] - a[1]) * k], -60 * k, .9 * Math.min(1, k * 3)); }); st.after(vor, () => { st.flash(taschen[0], taschen[1], 90, ELFENBEIN[1], 1, .3, .7); zaehne(st, taschen, () => nabe(A), stueck, dur, true); f.ui.pop(st.hero.at(3.3), `−${wort}`, { name: '', icon: '', col: '#f0dcae' }, true); }); }
      else st.after(vor, () => { st.stream([A.at(0)[0] + 90, A.at(0)[1]], () => nabe(A), [[1, .92, .60], [.62, .48, .18], [.25, .18, .06]], 12, .9); f.ui.pop(A.at(A.size + .5), 'nur Stroh', { name: '', icon: '', col: '#c9b26a' }, false); });
      st.after(vor + .25, () => { z.spinnt = true; z.seit = st.t; z.fuelle = n ? klemm(.35 + n * .045) : .15; sfx.spinnen(); });
      if (n) f.ui.banner('Er spinnt deine Zähne', 'Kritische Treffer reißen den Faden, bevor er sich mit dem Gold heilt.');
    } else if (s.was === 'fadenriss') st.after(vor, () => {
      const h = hand(A), r = nabe(A), p: P2 = [(h[0] + r[0]) / 2, (h[1] + r[1]) / 2]; z.spinnt = false; A.benommen = st.t + B.rumpel.baff * WAIT; A.clip = null; zeige(st, A, [{ bis: .16, p: P.treff1, zittert: 1.2, sq: 1.08 }, { bis: .42, p: P.treff2, sq: .86 }]);
      if (st.darfBlitzen()) st.flash(p[0], p[1], 220, FADEN[1], 1.3, .32, 1.6); st.halt(.10); st.stoss(.035, p[0], p[1]); st.welle(p[0], p[1], 460, 9, .45); const b = A.at(0)[1]; for (const d of [-1, 1]) N.spritzer(st, p[0], p[1], { r: 270, farbe: GOLD, glanz: 1, dir: d, durch: .7, boden: b }); N.funken(st, p[0], p[1], 40, { pal: FADEN, boden: b }); wirf(st, 'muenze', r[0], r[1], b, st.tempo < 4 ? 12 : 4, { kraft: 1, hoch: [46, 72], rand: GOLD, liegt: 1.7 }); st.flinch(A, 1.5); st.shake(10); sfx.fadenriss();
      // Zwei lose Enden peitschen auseinander
      st.run(.55, (q, u) => { for (const [e, d] of [[h, 1], [r, -1]] as [P2, number][]) { const l = 95 * (1 - u) ** .7, w = 1.2 * d * Math.sin(q * 26) * (1 - u) + (d > 0 ? 2.6 : .5) * u; faden(st, e, [e[0] - d * l * Math.cos(w), e[1] + l * Math.sin(w) + 40 * u], 22 * Math.sin(q * 34), 1 - u); } });
      if (n) { zaehne(st, p, () => taschen, stueck, 1.05, false); st.after(.95, () => { sfx.zaehne(stueck); f.ui.pop(st.hero.at(3.3), `+${wort}`, { name: '', icon: '', col: '#fff0cc' }, true); }); }
      f.ui.banner('Der Faden reißt', `${n ? `${wort} ${n === 1 ? 'kommt' : 'kommen'} zurück. ` : ''}Er ist verdutzt, jetzt trifft alles härter.`);
    }); else if (s.was === 'gold') st.after(vor, () => {
      const p = nabe(A); z.spinnt = false; st.flash(p[0], p[1], 190, FADEN[1], 1.2, .45, 1.2); const b = A.at(0)[1]; wirf(st, 'muenze', p[0], p[1], b, st.tempo < 4 ? 20 : 6, { kraft: .95, hoch: [48, 78], rand: GOLD, winkel: [-2.5, -.7], liegt: 2.2 }); N.spritzer(st, p[0], p[1], { r: 210, farbe: GOLD, glanz: 1, dir: -1, durch: .8, boden: b }); N.rauch(st, p[0], p[1], { r: 70, weit: 60, n: 3, al: .4, dur: 1.4, steig: 60, farbe: HITZE }); st.licht(p[0], p[1], 900, FADEN[1], 1.7, 1.6); N.glut(st, p[0], p[1], 24, { pal: FADEN, weit: 120 }); st.stream(p, () => A.at(1.3), FADEN, 12, .8); st.after(.35, () => { st.heal(A); if (s.amount) f.ui.pop(A.at(A.size + .5), `+${s.amount}`, { name: '', icon: 'herz', col: COL.heilung }, true); }); sfx.gold(); zeige(st, A, [{ bis: .22, p: P.hockt, sq: .9 }, { bis: .5, p: P.jubelt, z: .5, fliegt: true }, { bis: .7, p: P.springt, z: 0, fliegt: true }, { bis: 1.05, p: P.jubelt }]);
    });
  },
};
