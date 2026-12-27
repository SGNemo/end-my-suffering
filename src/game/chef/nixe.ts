/** Die Nixe im Kampf. Alles hängt an einer einzigen Kette: Ihr Haken sitzt im Mantel des Helden, beide ziehen, und wer gewinnt, sieht man daran, wo die zwei stehen. Rückt der Held auf das Ufer zu, geht er bald unter; rutscht sie heran, liegt sie bald an Land. Nie ein Balken.
 *  Markenzeichen ist der Untergang: Das Bild läuft voll, es wird still und dunkel, der Held treibt unter Wasser, nur ihre Augen leuchten. Dann bricht das Wasser.
 *  Kette, Haken, Wogen, Wassersäulen und das volle Bild gehören nur ihr. Die Figur ist gezeichnet (`NIXE_P` in `bossposen.ts`), Haken (`tools/art/quellen/haken.py`), Kette (`K.KETTE`) und Wasser (`K.WOGE`) sind echt. Regeln: `src/core/chef/nixe.ts`. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { BILD } from '../assets.ts';
import { dumpf, toeneLaden } from '../audio.ts';
import { Blattfigur, type Blattpose } from '../bossblatt.ts';
import { NIXE_P as P } from '../bossposen.ts';
import { ding, ladeDinge, legeDinge } from '../dinge.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_NIXE } from '../intro_nixe.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { w2s } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
/** Petrol, tiefer als das Irrlicht und blauer als die Marionette. */
const NASS: Pal = [[.88, 1, .97], [.10, .74, .74], [.01, .17, .22]], AURA = [.02, 0, .08, 0, .10, .70, 0, 0, .78], GISCHT: V3 = [.70, .86, .85], TIEF: V3 = [.010, .050, .060], WASSER: V3 = [.10, .22, .23], DUNST: V3 = [.36, .50, .52];
/** Bildplätze 180 bis 189 gehören ihr: Figur, danach der Haken (182 über `dinge.ts`). */ const FIGUR = HB.n + 180;
/** Ihr Platz im flachen Wasser, wohin sie an Land rutscht, und wie weit sie den Helden zum Ufer holt. */ const HEIM = 7.7, LAND = .9, HOLT = 3.3;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

interface Stand { haken: boolean; /** Stand laut Regeln und was man gerade sieht. */ wert: number; zeigt: number; x: number; /** bis wann sie an Land liegt */ land: number; /** Held ist unter Wasser: seit wann, bis wann */ unten: number; taucht: number; /** wie straff die Kette ist, wann sie zuletzt schlug */ spann: number; ruck: number; /** Haken fliegt gerade, hier */ flug: P2 | null; hand: P2; augen: P2[]; erklaert: boolean; warnt: number }
const neu = (): Stand => ({ haken: false, wert: 50, zeigt: 50, x: HEIM, land: -1, unten: -1, taucht: 0, spann: 0, ruck: -9, flug: null, hand: [-60, -170], augen: [], erklaert: false, warnt: 0 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', art = 0;

// ---------- Kette und Haken ----------
/** Eine Kette aus Eisengliedern von a nach b. `durch`: so weit hängt sie durch (Bildpunkte), `schlag`: Welle, die durch sie läuft. */
function kette(st: Stage, a: P2, b: P2, durch: number, schlag: number, leuchten: number, al = 1): void {
  const n = 30, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 12) return; const nx = -dy / L, ny = dx / L;
  const p = Array.from({ length: n + 1 }, (_, i): P2 => { const u = i / n, w = schlag * Math.sin(u * 17 - st.t * 34) * Math.sin(Math.PI * u); return [a[0] + dx * u + nx * w, a[1] + dy * u + ny * w + durch * 4 * u * (1 - u)]; }), B_ = 10.5;
  st.r.front.band(K.KETTE, p.map((q, i): [P2, P2] => { const v = p[Math.max(0, i - 1)]!, w = p[Math.min(n, i + 1)]!, l = Math.hypot(w[0] - v[0], w[1] - v[1]) || 1, X = (v[1] - w[1]) / l * B_, Y = (w[0] - v[0]) / l * B_; return [[q[0] - X, q[1] - Y], [q[0] + X, q[1] + Y]]; }), [Math.max(2, Math.round((L + durch) / 21)), 2.05, leuchten, .37], GISCHT, NASS[1], NASS[2], al);
}
/** Der Haken, (x, y) ist sein Öhr, `w` wohin er zeigt. */
function haken(st: Stage, x: number, y: number, w: number, hoch = 116, al = 1): void { const rot = w - Math.PI, s = Math.sin(rot), c = Math.cos(rot), ex = .44 * hoch, ey = -.12 * hoch; ding(st, 'haken', 0, x - ex * c + ey * s, y - ex * s - ey * c, hoch, 0, { rot, z: 1.06e4, al, hell: 1.1, rand: [.10, .62, .60] }); }
const hand = (A: Actor): P2 => { const [x, y] = A.at(0); return [x + S.hand[0] * A.scale, y + S.hand[1] * A.scale]; };
/** Wo der Haken im Mantel sitzt. */ const mantel = (st: Stage): P2 => { const [x, y] = st.heldOrt ?? st.hero.at(0); return [x + 92, y - 140]; };

// ---------- Wasser ----------
/** Ringe laufen über das Wasser. */
const ringe = (st: Stage, x: number, y: number, r: number, n = 3, k = .5): void => { for (let i = 0; i < n; i++) st.run(1.5, (_, p) => { const R = r * (.25 + p); st.r.add.box(K.RING, x, y, R, R * .40, 1.1, 1.1, [.05 + 6 / R], NASS[1], undefined, undefined, k * (1 - p) ** 1.5); }, .22 * i); };
/** Gerechnetes Wasser (`tools/art/quellen/wasser.py`): 24 Bilder Säule, 12 Bilder Gischt am Kamm (endlos). Die Plätze 183 bis 189 wandern reihum, jeder Schwall hält einen. */
const FELD = [384, 348] as const; let wasser: HTMLImageElement | null = null, frei_ = 0;
const ladeWasser = async (): Promise<void> => { const i = new Image(); i.src = BILD['p_nixe_wasser']!; await i.decode(); wasser = i; };
/** Ein Schwall: ruft man je Bild auf. `y` ist sein Fuß, `hoch` die Höhe des ganzen Bilds. */
function schwall(st: Stage): (bild: number, x: number, y: number, hoch: number, al: number, o?: { rot?: number; flip?: number; z?: number }) => void {
  const platz = HB.n + 183 + frei_++ % 7, c = document.createElement('canvas'); [c.width, c.height] = FELD; (c as Zeichnung).gemalt = true; const g = c.getContext('2d')!; let war = -1;
  return (bild, x, y, hoch, al, o = {}) => { if (!wasser || al <= .01) return; bild = Math.floor(bild); if (bild !== war) { war = bild; g.clearRect(0, 0, ...FELD); g.drawImage(wasser, bild % 6 * FELD[0], Math.floor(bild / 6) * FELD[1], ...FELD, 0, 0, ...FELD); st.r.heroPic(platz, c); }
    const scale = hoch / HB.h; st.r.sprites.push({ atlas: 'hero', f: String(platz), x, y: y - 77 * scale, z: o.z ?? y + 12, rot: o.rot ?? 0, sq: 1, scale, flip: o.flip ?? 1, al, hi: 1, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); };
}
/** Eine Wassersäule bricht auf und fällt in sich zusammen. `h`: wie hoch sie steigt. */
function saeule(st: Stage, x: number, y: number, h: number, dur = .8, k = 1): void {
  const male = schwall(st), flip = Math.random() < .5 ? -1 : 1, H = h * 1.35;
  st.run(dur * 1.25, (_, p) => { male(Math.min(23, 24 * p ** .85), x, y + 8, H, 1 - klemm((p - .86) / .14), { flip }); st.r.lights.push({ x, y: y - h * .4, r: 520, s: .9 * Math.sin(Math.PI * Math.min(1, p * 1.2 + .15)) * k, c: NASS[1] }); });
  N.spritzer(st, x - 30, y - 30, { r: 170 * k, farbe: WASSER, glanz: 1, durch: .7, dir: -1, boden: y }); N.spritzer(st, x + 30, y - 30, { r: 160 * k, farbe: WASSER, glanz: 1, durch: .7, dir: 1, boden: y }); N.rauch(st, x, y - 60, { r: 110 * k, weit: 90, n: 3, al: .26, dur: 1.3, steig: 12, farbe: DUNST, sanft: true });
  N.funken(st, x, y - 60, Math.round(20 * k), { pal: [[.86, .98, .97], [.30, .62, .64], [.02, .14, .17]], tempo: [140, 640], winkel: [-2.5, -.6], boden: y, leben: [.35, .9], w: 1.4 }); ringe(st, x, y, 210 * k, 2);
}
/** Eine schwarze Woge rollt von a nach e über den Platz, auf ihrem Kamm bricht die Gischt. */
function woge(st: Stage, a: P2, e: P2, ab: number, an: number, hoch: number): void {
  const s = Math.random(), n = 26, G = [0, 1, 2].map(() => schwall(st)); let spritzt = 0;
  st.run(an + .34, q => { if (q < ab) return; const u = klemm((q - ab) / (an - ab)), nach = klemm((q - an) / .34), x = a[0] + (e[0] - 40 - a[0]) * u ** 1.25 - 90 * nach, y = a[1] + (e[1] - a[1]) * u, H = hoch * (.35 + .65 * weich(u * 1.6)) * (1 - .85 * nach ** 1.4), al = 1 - nach;
    st.r.front.band(K.WOGE, Array.from({ length: n + 1 }, (_, i): [P2, P2] => { const v = i / n, h = H * .72 * (v < .22 ? weich(v / .22) : (1 - (v - .22) / .78) ** 1.35) * (1 + .07 * Math.sin(v * 11 + q * 8 + s * 6)), X = x - 70 + 470 * v; return [[X - 58 * (h / hoch) ** 2, y - h], [X, y + 14]]; }), [s, .75, 1, .2], GISCHT, NASS[1], TIEF, .96 * al);
    G.forEach((m, i) => m(24 + (q * 22 + i * 4) % 12, x + [10, 118, 226][i]!, y + [16, 6, 2][i]!, H * [1.55, 1.25, .95][i]!, al * [1, .9, .7][i]!, { rot: -.10 + .05 * i, z: y + 14 - i }));
    st.r.lights.push({ x: x - 40, y: y - H * .7, r: 560, s: .75 * al, c: NASS[1] }); if (u < 1 && q > spritzt) { spritzt = q + .07; N.rauch(st, x + 90, y - 20, { r: 60, weit: 50, n: 1, al: .20, dur: .9, steig: 6, farbe: DUNST, sanft: true }); } });
}
/** Triefnass: Tropfen fallen von der straffen Kette. */
const tropft = (st: Stage, a: P2, b: P2, n: number, boden: number): void => { for (let i = 0; i < n; i++) { const u = rnd(.1, .9); N.funken(st, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 2, { pal: [[.86, .98, .97], [.26, .58, .60], [.02, .14, .17]], tempo: [20, 130], winkel: [.6, 2.5], boden, leben: [.3, .6], w: 1.2 }); } };
/** Blasen steigen, solange das Bild unter Wasser steht: feste Bahnen, `k` wie weit es voll ist. */
function blasen(st: Stage, q: number, k: number): void { const m = st.heldOrt ?? st.hero.at(0); for (let i = 0; i < 46; i++) { const r = i * .618 % 1, s = i * .377 % 1, aus = i % 3 === 0, v = 190 + 260 * s, zy = (q * v + r * 1300) % 1300, x = (aus ? m[0] + 10 + 60 * (r - .5) : 1920 * ((i * .727) % 1)) + 16 * Math.sin(q * (3 + 3 * r) + i), y = aus ? m[1] - 190 - zy * .7 : 1130 - zy, R = (aus ? 5 : 3) + 11 * s * s; if (y > -20) st.r.front.box(K.BLASE, x, y, R, R * (1 + .06 * Math.sin(q * 9 + i)), 1, 1, [], [.62, .92, .92], [.05, .26, .30], undefined, .60 * k); } }

// ---------- Tauziehen ----------
function zieht(st: Stage, A: Actor): void {
  let vor = st.t; st.mod(st.hero, 1e9, (_, _q, o) => { const n = unterK(st); o.z += 1.5 * n + .10 * n * Math.sin(st.t * 1.7); o.rot += -.42 * n + .05 * n * Math.sin(st.t * 1.2) - (S.haken && !st.calm ? .035 + .05 * Math.exp(-(st.t - S.ruck) * 5) : 0); });
  st.run(1e9, () => {
    const dt = klemm(st.t - vor, 0, .1); vor = st.t; const an = S.land > st.t, dabei = !A.dead && st.heroAlive;
    S.zeigt += (S.wert - S.zeigt) * Math.min(1, dt * 7); S.spann = Math.max(0, S.spann - dt * 1.4);
    // Wo sie steht: Verliert sie, rutscht sie durchs flache Wasser auf das Ufer zu
    if (!A.dead) { const ziel = an ? LAND : S.haken ? HEIM - 2.7 * klemm((50 - S.zeigt) / 50) : HEIM; S.x += (ziel - S.x) * Math.min(1, dt * (an ? 11 : 4)); A.x = S.x; }
    // Wo der Held steht: Gewinnt sie, schleift sie ihn zum Teich. Im eigenen Hieb und im Ende gehört er sich selbst
    const frei = st.move || !dabei ? 0 : 1, soll = S.unten >= 0 ? HOLT * 1.12 : S.haken ? HOLT * klemm((S.zeigt - 50) / 50) - .35 * klemm((50 - S.zeigt) / 50) : 0; st.zug += (soll * frei - st.zug) * Math.min(1, dt * (frei ? S.unten >= 0 ? 9 : 6 : 22)); if (Math.abs(st.zug) < .004) st.zug = 0;
    unterWasser(st); st.fire = 1 - unterK(st); /* Unter Wasser brennt kein Feuer */ if (!dabei) return;
    if (S.haken && !S.flug) { const a = hand(A), b = mantel(st), s = klemm(.25 + S.spann), z = Math.exp(-(st.t - S.ruck) * 6); kette(st, a, b, 46 * (1 - s) + 4, st.calm ? 0 : 13 * z, .22 + .45 * S.spann + .4 * z); haken(st, b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0])); st.r.lights.push({ x: b[0] + 30, y: b[1], r: 230, s: .26 + .5 * S.spann, c: NASS[1] }); }
    // Sie steht im Wasser, um sie laufen Ringe
    if (!an && !st.calm) { const [x, y] = A.at(0); for (let i = 0; i < 2; i++) { const p = (st.t * .32 + i * .5) % 1, R = 60 + 150 * p; st.r.add.box(K.RING, x, y + 6, R, R * .36, 1.1, 1.1, [.06], NASS[1], undefined, undefined, .20 * Math.sin(Math.PI * p)); } }
  });
}
/** Wie weit der Held gerade im Wasser treibt, 0 bis 1. */ const unterK = (st: Stage): number => S.unten < 0 ? 0 : weich((st.t - S.unten) / .4);
/** Das Bild läuft voll. Der Spiegel steigt von unten, danach wandert nur noch gebrochenes Licht durchs Dunkel. */
function unterWasser(st: Stage): void {
  if (S.unten < 0) return; const q = st.t - S.unten; if (st.t > S.taucht || !st.heroAlive) return auftauchen(st); const k = weich(q / .42), oben = 1090 - 1200 * k, al = st.calm ? .62 : .84;
  st.r.front.band(K.WOGE, [[[-10, oben], [-10, 1090]], [[1930, oben], [1930, 1090]]], [0, 0, 0, 1], GISCHT, NASS[1], NASS[2], al);
  if (k < 1) for (let l = 0; l < 2; l++) st.r.front.band(K.WOGE, Array.from({ length: 25 }, (_, i): [P2, P2] => { const u = i / 24, h = 24 * Math.sin(u * 15 + q * 13 + l * 2) + 14 * Math.sin(u * 31 - q * 9); return [[-120 + 2160 * u, oben - 46 + h + 20 * l], [-120 + 2160 * u, oben + 90]]; }), [.3 + l * .4, .5, 1, 0], GISCHT, NASS[1], TIEF, .9);
  if (!st.calm) blasen(st, q, k);
}
/** Das Wasser bricht und gibt ihn frei. */
function auftauchen(st: Stage): void {
  if (S.unten < 0) return; S.unten = -1; const [x, y] = st.hero.at(0); st.run(.34, (_, p) => { st.r.front.band(K.WOGE, [[[-10, 1090 * p ** 1.6 - 10], [-10, 1090]], [[1930, 1090 * p ** 1.6 - 10], [1930, 1090]]], [0, 0, 0, 1], GISCHT, NASS[1], NASS[2], .84 * (1 - p)); });
  saeule(st, x, y, 330, .9, 1.25); for (const [dx, h, d] of [[-130, 190, .05], [140, 210, .09]] as const) st.after(d, () => saeule(st, x + dx, y + 14, h, .75, .7));
}

// ---------- Angriffe ----------
/** Der Haken fliegt an der Kette zum Opfer. Mit `reisst` kommt er danach zurück, sonst bleibt er stecken. */
function wirft(st: Stage, A: Actor, z: Actor, los: number, hit: number, reisst: boolean): void {
  const ziel = (): P2 => z === st.hero ? mantel(st) : z.at(z.size * .55), dur = reisst ? .42 : 0;
  st.run(hit + dur, q => { if (q < los) return; const a = hand(A), e = ziel(), u = klemm((q - los) / (hit - los)), r = klemm((q - hit) / Math.max(.01, dur)), k = q < hit ? u : 1 - weich(r), w: P2 = [a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k - 70 * Math.sin(Math.PI * k) * (q < hit ? 1 : .35) + 60 * Math.sin(Math.PI * r)]; if (q >= hit && !reisst) return; S.flug = w;
    kette(st, a, w, q < hit ? 26 * u : 60 * r, q < hit ? 20 * (1 - u) + 5 : 16 * r, .5 * (1 - r)); haken(st, w[0], w[1], q < hit ? Math.PI + .35 * Math.cos(Math.PI * u) + (st.calm ? 0 : .5 * Math.sin(q * 26) * (1 - u)) : Math.PI - .5 * r, 120); st.r.lights.push({ x: w[0], y: w[1], r: 380, s: .8 * (1 - r), c: NASS[1] }); });
  st.after(hit + dur, () => { S.flug = null; }); st.after(hit, () => { const [x, y] = ziel(); N.spritzer(st, x, y, { r: 150, dir: reisst ? 1 : -1, boden: z.at(0)[1] }); N.funken(st, x, y, 14, { pal: [[1, 1, .95], [.60, .90, .86], [.08, .26, .28]], tempo: [120, 560], boden: z.at(0)[1], leben: [.15, .45] }); tropft(st, hand(A), [x, y], 5, z.at(0)[1]); });
}
/** Angriff 1: Haken. Sie schwingt ihn über dem Kopf, wirft und reißt ihn wieder heraus. */
function hakenhieb(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'nixe.haken', hit);
  zeige(st, A, takte([{ bis: .13, p: P.holt }, { bis: .28, p: P.schwingt }, { bis: .62, p: P.wirft, wisch: false, gross: 1.03 }, { bis: .92, p: P.reisst }, { bis: 1.15, p: P.haelt }], hit)); wirft(st, A, z, .29 * hit / .5, hit, true); /* TON: Kette fliegt, Haken schlägt ein */
  st.after(hit + .10, () => { st.mod(z, .34, (p, _, o) => { o.x += .55 * Math.sin(Math.PI * p); o.rot -= .12 * Math.sin(Math.PI * p); }); });
}
/** Angriff 2: Woge. Eine Bewegung des Arms, und der Teich kommt über das Ufer. */
function flut(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'nixe.woge', hit);
  const s = hit / .5, a = A.at(0), e = z.at(0); zeige(st, A, takte([{ bis: .10, p: P.hebt, z: .06 }, { bis: .30, p: P.ruftflut2, z: .12, wisch: true, gross: 1.03 }, { bis: .66, p: P.wirft, sq: .97, wisch: true }, { bis: 1.0, p: P.streckt }], hit)); /* TON: Woge rollt */
  st.after(.10 * s, () => { ringe(st, a[0] - 60, a[1], 260, 2, .7); leuchte(st, 'schild', a[0] - 80, a[1] - 30, NASS, { r: 520, s: .9, lang: .4 }); }); woge(st, [a[0] - 90, a[1] + 8], [e[0] + 30, e[1] + 6], .12 * s, hit, 270); st.after(hit, () => { saeule(st, e[0], e[1] + 6, 260, .8, 1.05); N.druck(st, e[0], e[1], 380, .7, DUNST); });
}
/** Angriff 3, solange der Haken sitzt: Sie wirft sich in die Kette, der Held fliegt ihr entgegen und schlägt auf. */
function reisstAn(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'nixe.ruck', hit);
  const s = hit / .5; zeige(st, A, takte([{ bis: .20, p: P.wankt }, { bis: .28, p: P.stemmt }, { bis: .80, p: P.reisst, zittert: .5 }, { bis: 1.1, p: P.stemmt }], hit)); /* TON: Kette strafft sich, Aufprall */
  st.after(.24 * s, () => { S.spann = 1; S.ruck = st.t; tropft(st, hand(A), mantel(st), 8, z.at(0)[1]); }); st.mod(z, hit + .5 * s, (_, q, o) => { const t = q / s, k = t < .24 ? 0 : t < .5 ? weich((t - .24) / .26) : 1 - weich((t - .56) / .4); o.x += 1.25 * k; o.z += t < .5 ? 1.1 * Math.sin(Math.PI * klemm((t - .24) / .26)) : 0; o.rot += .30 * k * (t < .5 ? 1 : .8); });
  st.after(hit, () => { const [x, y] = z.at(0); saeule(st, x + 70, y + 8, 170, .6, .85); N.staub(st, x + 40, y, { r: 100, al: .4, farbe: DUNST }); });
}
/** Angriff 4, nach dem Untergang: Unter Wasser schlägt sie zu, dann bricht der Spiegel. */
function ertraenkt(st: Stage, A: Actor, hit: number): void {
  ton(st, 'nixe.bricht', hit);
  zeige(st, A, takte([{ bis: .24, p: P.hebt, gross: 1.06 }, { bis: .48, p: P.gleitet, weg: .45, fliegt: true, gross: 1.12 }, { bis: .70, p: P.wirft, weg: .5, gross: 1.12 }, { bis: 1.1, p: P.streckt, weg: .1, fliegt: true }], hit), bis(A, st.hero, 1.8), .3); S.taucht = st.t + hit + .02; st.after(hit, () => auftauchen(st)); /* TON: Wasser bricht */
}

// ---------- Figur ----------
bewegt('nixe', {
  geht: 4.0, augenAus: 2.4,
  treff: st => S.land > st.t ? [{ bis: .13, p: P.sinkt, zittert: .8 }, { bis: .30, p: P.blickt }] : S.haken ? [{ bis: .13, p: P.wankt, zittert: .5 }, { bis: .32, p: P.haelt }] : [{ bis: .14, p: P.treff1, sq: 1.03, zittert: .5 }, { bis: .34, p: P.treff2 }],
  /** Sie sinkt zusammen, das Kleid läuft aus, und sie wird wieder, was sie war: Wasser. */
  stirbt(st, a) {
    ton(st, 'nixe.ende');
    const t = st.t; if (S.haken) { const h = hand(a), m = mantel(st); st.run(.7, (_, p) => { const v = p * p, b: P2 = [m[0] + 20 * p, Math.min(st.hero.at(0)[1] - 6, m[1] + 210 * v)]; kette(st, [h[0], h[1] + 150 * v], b, 40 * (1 - p), 10 * (1 - p), .3 * (1 - p), 1 - p ** 6); haken(st, b[0], b[1], Math.PI - .7 * p, 116, 1 - p ** 6); }); } S.haken = false; S.flug = null; auftauchen(st); void t;
    zeige(st, a, [{ bis: .22, p: P.treff1, zittert: 1.2 }, { bis: .55, p: P.faellt }, { bis: 1.7, p: P.liegt, sq: .92 }, { bis: 9, p: P.sinkt }]); const [x, y] = a.at(0); st.after(.55, () => { saeule(st, x, y, 150, .7, .9); ringe(st, x, y, 420, 4, .7); }); st.after(2.0, () => { ringe(st, x, y, 620, 4, .8); leuchte(st, 'heil', x, y - 60, NASS, { r: 900, s: 1.1, lang: 1.6 }); });
    zerfaellt(st, a, { stoff: 'sand', pal: [[.92, 1, .98], [.34, .72, .72], [.02, .16, .20]], ab: 1.8, dur: 2.2, zieht: [.15, .98], wind: [-30, 60], schwer: 520, rauch: DUNST, hell: 1.2, eigen: .30, n: 1150 }); /* TON: Wasser fällt in Wasser */
  },
});
/** In der Ruhe wiegt sie sich langsam wie im Wasser, sitzt der Haken, stemmt sie sich in die Kette. */
function ruhe(st: Stage): Blattpose { const t = st.t; if (S.land > t) return t % 3.4 < .9 ? P.blickt : Math.floor(t * 1.1) % 2 ? P.atmet : P.liegt; if (S.haken) return S.zeigt < 26 ? Math.floor(t * 3) % 2 ? P.wankt : P.haelt : t % 1.9 < .7 ? P.stemmt : P.haelt; const u = t % 9.2; return u > 7.2 ? P.neigt : u > 4.4 ? P.schaut : Math.floor(t * .8) % 2 ? P.wiegt : P.ruhe; }
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, J = jetzt(st, a), eigen = eigenesEnde(a), liegt = S.land > t, matt = liegt || !!a.dead, da = J?.sicht ?? 1, R = Math.max(.6, 1.5 * st.r.quality), b = J?.key ?? `${Math.floor(t * 12)}|${liegt}|${S.haken}`;
  if (b !== blatt) { blatt = b; const c = J ? maleSatz(F, J, x, y, 1 / 12, t, R, HB) : F.male(ruhe(st), x, y, 1 / 12, t, R, HB); S.hand = F.ort('hand', S.hand); S.augen = F.augen(); st.r.heroPic(FIGUR, c); }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), tief = unterK(st), k = born * da;
  if (wach(st, a)) for (const [u, v] of S.augen) { const X = x + u * m, Y = y + v * m, p = st.calm ? 1 : .88 + .12 * Math.sin(t * 1.9); st.r.add.glow(X, Y, 11 + 22 * tief, NASS[1], (matt ? .28 : .62 + .7 * tief) * p * k, .5); st.r.add.glow(X, Y, 2.6 + 2 * tief, NASS[0], (matt ? .5 : 1.1) * p * k, .7); }
  st.r.lights.push({ x, y: y - 130, r: 420 + 300 * tief, s: (.44 + .5 * tief + (a.dead ? .5 : 0)) * k, c: NASS[1] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [.12, .74, .72], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .46 : .80 + .14 * tief + (st.calm ? 0 : .04 * Math.sin(t * 1.4)), auraM: AURA });
}

export const NIXE_BILD: Chefbild = {
  hit: .5, abschied: 4.8,
  look: { sprite: 'nixe', size: 4.1, scale: 1.22, shadow: 92 }, platz: id => id === 'nixe' ? [HEIM, .2] : undefined, intro: INTRO_NIXE,
  lade: st => laedt ??= (async () => { toeneLaden('nixe'); const [f] = await Promise.all([new Blattfigur('nixe').lade(), ladeDinge('haken'), ladeWasser()]); figur = f; st.maler.set('nixe', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; blatt = ''; },
  aufbau(f) { toeneLaden('nixe'); const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'nixe'); S = neu(); blatt = ''; art = Math.random() < .5 ? 1 : 0; legeDinge(st, 'haken'); antreten(st, 'nixe'); if (A) zieht(st, A); },
  schlag(f, A, ziel, hit) {
    const st = f.st, held = ziel === st.hero; if (held && S.unten >= 0) ertraenkt(st, A, hit); else if (held && S.haken) reisstAn(st, A, ziel, hit); else { art = 1 - art; if (art || S.haken || st.calm || st.tempo >= 4) flut(st, A, ziel, hit); else hakenhieb(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55); bossbild(st, x, y, NASS[1], 'haken', .3); });
  },
  toene: { hakenwurf: 'nixe.haken', zugruck: 'nixe.ruck', untergang: 'nixe.unter' },
  schritt(f, s, _A, vor) {
    const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'nixe'); if (!A) return; const M = B.nixe, wert = s.wert ?? S.wert;
    const sagt = (wen: Actor, text: string, col: string): void => f.ui.pop(wen.at(wen === A ? 4.6 : 3.5), text, { name: '', icon: '', col }, false);
    if (s.was === 'hakenwurf') {
      S.zeigt = S.wert = wert; S.warnt = 0; zeige(st, A, takte([{ bis: .10, p: P.holt }, { bis: .28, p: P.schwingt }, { bis: .56, p: P.wirft }, { bis: .85, p: P.stemmt }], vor)); wirft(st, A, st.hero, vor * .58, vor, false); /* TON: Kette fliegt, Haken sitzt */
      st.after(vor, () => { S.haken = true; S.flug = null; S.spann = 1; S.ruck = st.t; st.shake(7); leuchte(st, 'schild', ...mantel(st), NASS, { r: 620, s: 1.1 }); f.ui.banner('Ihr Haken sitzt', S.erklaert ? 'Zieh dagegen: Jede Kette zählt.' : 'Sie zieht dich in den Teich. Jede Kette zieht dagegen, lange mehr.'); S.erklaert = true; });
    }
    if (s.was === 'zugruck') { zeige(st, A, [{ bis: vor * .8, p: P.wankt }, { bis: vor + .10, p: P.schleppt, wisch: true }, { bis: vor + .50, p: P.schleppt2, zittert: .3 }, { bis: vor + .72, p: P.stemmt }], [0, 0], .15); st.after(vor * .8, () => { /* TON: Ruck an der Kette */ S.wert = wert; S.spann = 1; S.ruck = st.t; const [x, y] = st.hero.at(0); N.staub(st, x + 20, y, { r: 80, al: .5, farbe: [.22, .24, .20] }); tropft(st, hand(A), mantel(st), 5, y); if (wert >= 78) sagt(st.hero, 'gleich unter Wasser', '#ff9a8a'); }); }
    if (s.was === 'gegenzug') st.after(vor, () => { /* TON: Kette knarrt */ S.wert = wert; S.spann = 1; S.ruck = st.t; const [x, y] = A.at(0); zeige(st, A, [{ bis: .16, p: P.wankt, zittert: .4 }, { bis: .34, p: P.haelt }], [0, 0], .12); N.spritzer(st, x - 40, y - 8, { r: 120, farbe: WASSER, durch: .7, dir: -1, boden: y }); ringe(st, x, y, 180, 1, .6); if (wert <= 22) sagt(A, 'gleich an Land', '#9df5ea'); });
    if (s.was === 'anland') {
      S.wert = 0; S.spann = 1; S.ruck = st.t; zeige(st, A, [{ bis: vor * .5, p: P.wankt, zittert: .8 }, { bis: vor + .12, p: P.gleitet }, { bis: vor + .30, p: P.faellt }], [0, 0], .1);
      st.after(vor * .5, () => { /* TON: Sie fliegt an Land */ S.land = st.t + 9; const [x, y] = A.at(0); saeule(st, x, y, 260, .8, 1.1); for (let i = 1; i < 5; i++) st.after(.05 * i, () => { const [u, v] = A.at(0); N.spritzer(st, u + 40, v - 10, { r: 150, farbe: WASSER, durch: .7, dir: i % 2 ? 1 : -1, boden: v }); }); });
      st.after(vor, () => { S.haken = false; S.land = st.t + (M.liegt - .1) * WAIT; A.benommen = S.land; st.shake(13); st.halt(.05); const [x, y] = A.at(0), m = mantel(st); N.druck(st, x, y, 420, .8, [.24, .28, .25]); leuchte(st, 'schlag', x, y - 60, NASS, { r: 820, s: 1.4 }); st.run(.55, (_, p) => { const b: P2 = [m[0] + (x - 60 - m[0]) * p, m[1] - 60 * Math.sin(Math.PI * p) + (y - 8 - m[1]) * p * p]; haken(st, b[0], b[1], Math.PI - 5 * p, 116, 1 - p ** 5); });
        f.ui.banner('An Land gezogen', 'Auf dem Trockenen ist sie schutzlos. Schlag zu, bevor sie zurückkriecht.'); });
      st.after(vor + (M.liegt - .1) * WAIT, () => { if (A.dead) return; zeige(st, A, [{ bis: .5, p: P.faellt }, { bis: .85, p: P.hebt, z: .1 }], [0, 0], .3); st.after(.35, () => { const [x, y] = A.at(0); saeule(st, x, y, 170, .7, .8); }); });
    }
    if (s.was === 'untergang') {
      S.wert = 100; S.spann = 1; S.ruck = st.t; zeige(st, A, [{ bis: vor * .45, p: P.schleppt2, zittert: .6 }, { bis: vor + .2, p: P.ruftflut2, wisch: true, gross: 1.05 }, { bis: vor + .8, p: P.ruftflut, gross: 1.06 }], [0, 0], .3); /* TON: Untergehen, dann Stille */
      st.after(vor * .5, () => { const [x, y] = st.hero.at(0); saeule(st, x + 60, y + 6, 240, .7, 1); S.unten = st.t; S.taucht = st.t + 2.6; S.haken = false; dumpf(1.6); });
      st.after(vor, () => { st.stream(st.hero.at(1.5), () => A.at(2.2), NASS, 26, .5); if (s.amount) f.ui.pop(A.at(4.6), `+${s.amount}`, { name: '', icon: 'herz', col: '#9df5ea' }, false); });
    }
  },
};
