/** Treffer-Effekte: Hieb, Blitz, Blut, Gift, Feuer und die anhaltenden Zustände an den Figuren. Kennt keine Spielregeln. */
import { KRUME } from './ofen.ts';
import { K } from './shaders.ts';
import { entladung, naechste, type BlitzArt } from './blitz.ts';
import type { V3 } from './gl.ts';
import { ICE, LEAF, TEAL, clamp, w2s } from './stage.ts';
import type { Actor, Pal, Stage } from './stage.ts';

const rnd = (a = 0, b = 1) => a + (b - a) * Math.random(), many = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: Math.round(n) }, (_, i) => f(i));
const aus = (p: number, k = 2) => (1 - clamp(p)) ** k;
export const BLUT: Pal = [[1, .62, .50], [.86, .05, .05], [.40, .005, .02]], GIFT: Pal = [[.95, .84, 1], [.66, .28, 1], [.24, .05, .62]], FEUER: Pal = [[1, .96, .72], [1, .52, .07], [.80, .10, .01]],
  DONNER: Pal = [[1, 1, .94], [1, .82, .26], [.92, .44, .05]], KRIT: Pal = [[1, .97, 1], [1, .42, .70], [.72, .06, .42]], STAHL: Pal = [[1, 1, 1], [1, .74, .34], [.85, .28, .05]];
const schwach = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** Flamme mit Fuß bei (x, y), Höhe hh nach oben. */
export function flamme(st: Stage, x: number, y: number, hw: number, hh: number, seed: number, pal: Pal, amp: number): void {
  const b = st.r.add, n0 = b.n; b.box(K.LOHE, x, y - hh * .5, hw, hh * .5, 1, .5, [seed], pal[0], pal[1], pal[2], amp); for (let i = n0; i < b.n; i++) { const o = i * 19 + 3; b.a[o] = .5 - b.a[o]!; }
}
const stern = (st: Stage, x: number, y: number, r: number, pal: Pal, dur: number, o: { amp?: number; sq?: number; rot?: number; delay?: number } = {}) => {
  const s = rnd(0, 90); st.run(dur, (_, p) => { const g = 1 - Math.exp(-p * 9), R = r * (.35 + .65 * g) * 1.1; st.r.add.box(K.BURST, x, y, R, R * (o.sq ?? 1), 1.1, 1.1, [s, p], pal[0], pal[1], pal[2], (o.amp ?? 1) * (st.calm ? .55 : 1), o.rot ?? 0); }, o.delay ?? 0);
};
/** Ein messerscharfer Schnitt quer durchs Ziel: blitzt auf, reißt auf, verlischt. */
const schnitt = (st: Stage, x: number, y: number, len: number, rot: number, pal: Pal, delay = 0, dick = 1) => {
  st.run(.26, (q, p) => { const l = len * (1 - Math.exp(-q * 55)), w = 46 * dick * (q < .06 ? 1 : 1 - .75 * clamp((q - .06) / .2)); st.r.add.box(K.CUT, x, y, l, w, 1, 1, [clamp((p - .3) / .7), rot * 7], pal[0], pal[1], pal[2], 1.25, rot); }, delay);
};
/** Brocken fliegen, fallen und bleiben kurz liegen. */
const brocken = (st: Stage, x: number, y: number, boden: number, n: number, kraft: number, glut: V3 | null = null, delay = 0) => {
  const P = many(n, () => { const a = rnd(-2.7, -.45); return { vx: Math.cos(a) * rnd(120, 620) * kraft, vy: Math.sin(a) * rnd(280, 860) * kraft, r: rnd(4, 13) * Math.sqrt(kraft), w: rnd(-14, 14), s: rnd(0, 90), f: boden + rnd(-16, 34) }; });
  st.run(1.1, (q, p) => { for (const c of P) { const g = 1500, tl = (-c.vy + Math.sqrt(c.vy * c.vy + 2 * g * Math.max(0, c.f - y))) / g; let px: number, py: number, k = 1;
    if (q < tl) { px = x + c.vx * q; py = y + c.vy * q + g * q * q / 2; } else { const u = q - tl, b = Math.max(0, 1 - u / .22); px = x + c.vx * (tl + .25 * (1 - Math.exp(-u * 6))); py = c.f - 22 * 4 * b * (1 - b) * kraft; k = b; }
    st.r.front.box(K.CHIP, px, py, c.r, c.r * .8, 1, 1, [c.s], [.30, .27, .36], [.95, .90, .82], undefined, 1 - clamp((p - .7) / .3), c.w * q * (.3 + .7 * k)); if (glut && q < .7) st.r.add.glow(px, py, c.r * 2.6, glut, .9 * (1 - q / .7)); } }, delay);
};
const rauch = (st: Stage, x: number, y: number, n: number, r: number, col: V3, al: number, dur: number, o: { rise?: number; weit?: number; delay?: number } = {}) => {
  const P = many(n, () => ({ a: rnd(0, 6.28), d: rnd(.3, 1), s: rnd(0, 90), v: rnd(.6, 1.2) }));
  st.run(dur, (q, p) => { for (const c of P) { const w = (o.weit ?? 90) * c.d * (1 - Math.exp(-q * 5)), R = r * (.55 + .9 * (1 - Math.exp(-q * 3))) * c.v; st.r.front.box(K.SMOKE, x + Math.cos(c.a) * w, y + Math.sin(c.a) * w * .4 - (o.rise ?? 40) * q * c.v, R, R * .85, 1, 1, [c.s], col, undefined, undefined, al * Math.min(1, q * 14) * aus(p, 1.4)); } }, o.delay ?? 0);
};
/** Risse im Boden, die nachglühen und von außen nach innen verlöschen. */
const risse = (st: Stage, x: number, y: number, r: number, c: V3, dur: number, delay = 0) => {
  const n = 7, L: { p: [number, number][]; w: number; d: number }[] = [], pal: Pal = [[1, .93, .72], c, schwach(c, .5)];
  for (let i = 0; i < n; i++) { let w = i / n * 6.28 + rnd(-.3, .3), px = 0, py = 0; const p: [number, number][] = [[x, y]], l = r * rnd(.55, 1), k = 5; for (let j = 1; j <= k; j++) { w += rnd(-.55, .55); px += Math.cos(w) * l / k; py += Math.sin(w) * l / k; p.push([x + px, y + py * .42]); if (j > 1 && j < k && Math.random() < .55) { const u = w + (Math.random() < .5 ? -1 : 1) * rnd(.6, 1.1), m = l / k * rnd(.7, 1.3); L.push({ p: [[x + px, y + py * .42], [x + px + Math.cos(u) * m, y + (py + Math.sin(u) * m) * .42]], w: 1.6, d: j / k }); } } L.push({ p, w: 3.6, d: 0 }); }
  st.run(dur, (q, p) => { const g = 1 - Math.exp(-q * 34), al = aus(p, 1.1); for (const l of L) for (let i = 0; i + 1 < l.p.length; i++) { const k = l.d + i / l.p.length; if (k > g) break; const a = l.p[i]!, b = l.p[i + 1]!, am = al * clamp(1.25 - k * .55 - p * k); st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], l.w * (1 - k * .6) * (.5 + .5 * al), 13, ...pal, am); } st.r.add.glow(x, y, r * .75, c, .55 * al, .42); }, delay);
};
/** Einschlagbild: ein, zwei Bilder wie mit Tusche, danach kurzer Stillstand. Läuft höchstens drei Mal je Sekunde. */
const einschlag = (st: Stage, x: number, y: number, c: V3, halt: number) => { if (st.calm || !st.darfBlitzen()) return; st.halt(halt); st.einschlag = { x, y, c, t0: performance.now(), dur: 34 + halt * 700 }; };

// ---------- Hieb ----------
export interface Hieb { power?: number; big?: boolean; krit?: boolean; pal?: Pal; winkel?: number; }
export function treffer(st: Stage, a: Actor, o: Hieb = {}): void {
  const { power = 1, big = false, krit = false } = o, pal = krit ? KRIT : o.pal ?? STAHL, [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0), w = o.winkel ?? rnd(-.9, .5), k = big ? Math.min(1.45, .9 + .25 * power) : .55;
  if (big) { einschlag(st, x, y, pal[1], krit ? .085 : .05 * power); st.welle(x, y, 520 * k, 20 * k, .38); st.stoss(krit ? .055 : .04, x, y); }
  st.shake(big ? 17 * power : 6);
  schnitt(st, x, y, (big ? 295 : 165) * k, w, pal, 0, big ? 1 : .6); if (krit) { schnitt(st, x, y, 380, w + 1.25, pal, .05); schnitt(st, x + 6, y - 8, 300, w - .75, pal, .10, .7); for (let i = 0; i < 5; i++) schnitt(st, x + rnd(-70, 70), y + rnd(-60, 50), rnd(260, 420), rnd(-1.5, 1.5), pal, .14 + .045 * i, .75); }
  stern(st, x, y, (big ? 215 : 105) * k, pal, big ? .24 : .18, { rot: w, amp: .5 }); st.licht(x, y, big ? 700 : 380, pal[1], big ? 1.15 * k : .7, big ? .45 : .25);
  st.sparks(x, y, big ? 46 : 14, pal, { sp: [260, big ? 1700 : 800], ang: [w - 1.0, w + 1.0], life: [.16, .55], grav: 1300, drag: 3.2, w: big ? 3.4 : 2.4 });
  if (big) { st.sparks(x, y, 14, pal, { sp: [400, 1300], ang: [w + 2.4, w + 3.8], life: [.12, .34], drag: 4 }); risse(st, gx, gy, 170 * k, pal[1], .9); brocken(st, gx, gy, gy, 11 * k, k); rauch(st, gx, gy, 5, 58 * k, [.26, .23, .30], .42, .75, { weit: 170 * k, rise: 22 }); st.ring(gx, gy, 40, 330 * k, pal[1], .3, .40, 1.1); }
}

// ---------- Blitz ----------
/** Schwerer Blitz: Vorblitz, Hauptschlag, zwei Nachschläge, Glut im Boden, Restspannung am Körper. */
export function himmel(st: Stage, a: Actor, delay = 0, pal: Pal = DONNER, erster = true, art: BlitzArt = naechste(), gross = 1): void {
  const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(.02);
  entladung(st, x, y, gy, delay, pal, art, gross);
  st.after(delay, () => { if (erster) einschlag(st, x, y, pal[1], .05 * gross); st.shake(15 * gross); st.welle(gx, gy - 20, 560 * gross, 17, .42); st.stoss(.03, x, y); stern(st, gx, gy - 6, 170 * gross, pal, .15, { sq: .5, amp: .6 }); risse(st, gx, gy, 155 * gross, [1, .55, .12], .95); brocken(st, gx, gy, gy, 9 * gross, .95, [1, .5, .1]); st.fleck(gx, gy, 62 * gross, 2, 0); rauch(st, gx, gy - 14, 5, 66 * gross, [.15, .14, .19], .5, 1.4, { rise: 130, weit: 70 });
    st.sparks(gx, gy - 12, 52, pal, { sp: [220, 1450], ang: [-3.05, -.09], life: [.2, .9], grav: 1700, drag: 2.4, w: 2 }); });
  restspannung(st, a, .75, pal, delay + .1);
}
/** Kleine Entladungen kriechen noch über die Figur. */
export function restspannung(st: Stage, a: Actor, dur: number, pal: Pal, delay = 0): void {
  let n = -1, L: [number, number][][] = []; st.run(dur, (q, p) => { const k = Math.floor(q * 18); if (k !== n) { n = k; L = many(2, () => { const h = a.size * rnd(.1, .95), u = a.at(h), v = a.at(clamp(h + rnd(-.8, .8), .02, a.size)), w = 24 * a.size * .5; return [[u[0] + rnd(-w, w), u[1]], [v[0] + rnd(-w, w), v[1]]]; }); } for (const l of L) st.bolt(l, pal, .95 * aus(p, .8), 2.2, .24, 0); if (k % 3 === 0) { const c = a.at(a.size * .5); st.r.lights.push({ x: c[0], y: c[1], r: 260, s: .7 * aus(p), c: pal[1] }); } }, delay);
}
export function funkenschlag(st: Stage, a: Actor, delay: number, pal: Pal = ICE): void {
  st.after(delay, () => { const [x, y] = a.at(a.size * .5); stern(st, x, y, 170, pal, .26); st.licht(x, y, 520, pal[1], 1.0, .32); st.welle(x, y, 260, 9, .28); st.sparks(x, y, 22, pal, { sp: [200, 1050], life: [.14, .5], grav: 700 }); st.shake(6); }); restspannung(st, a, .5, pal, delay + .05);
}

// ---------- Blut ----------
/** Strahlen aus zusammenhängenden Tropfen, die im Flug abreißen und Flecken hinterlassen. */
export function bluten(st: Stage, a: Actor, menge: number, dir = 1, weit = 1): void {
  if (a.sprite === 'licht') { const [x, y] = a.at(a.size * .5); st.sparks(x, y, Math.round(8 + 22 * menge), TEAL, { sp: [120, 760] }); return; } // Flammen bluten nicht, sie sprühen
  if (a.sprite === 'ofen') { const [u, v] = a.at(a.size * .5); return st.sparks(u, v, Math.round(6 + 26 * menge), KRUME, { sp: [140, 820], grav: 1500, life: [.3, .9], w: 4 }); }
  const [x, y] = a.at(a.size * .5), boden = w2s(a.x, a.y)[1], G = 1500, F = menge;
  const S = many(2 + F * 5, () => { const w = -.55 + rnd(-.75, .62) * (.7 + .3 * weit), v = rnd(260, 880) * weit; return { c: Math.cos(w) * dir, s: Math.sin(w), v, n: Math.round(rnd(3, 7)), d: rnd(0, .08), g: rnd(5, 13) * (.7 + .3 * F), f: boden + rnd(-22, 46), z: rnd(.016, .026), j: many(8, () => rnd(.35, 1.15)) }; });
  const T = many(8 + F * 20, () => { const w = rnd(-1.9, .5); return { c: Math.cos(w) * dir, s: Math.sin(w), v: rnd(90, 760) * weit, r: 1.2 + 6 * Math.random() ** 3, f: boden + rnd(-24, 50) }; });
  const flug = (c: { c: number; s: number; v: number }, t: number): [number, number] => { const k = c.v * (1 - Math.exp(-1.5 * t)) / 1.5; return [x + c.c * k, y + c.s * k + G * t * t / 2]; };
  const col: V3 = [.60, .012, .03];
  for (const s of S) { const tl = landung(s.s * s.v, s.f - y, G); const p = flug(s, tl * .97); st.fleck(p[0], s.f, s.g * rnd(2.6, 5.5), 0, tl + s.d); }
  st.run(.95, q => { const B = st.r.front;
    for (const s of S) { let vor: [number, number] | null = null; for (let i = 0; i < s.n; i++) { const t = q - s.d - (i + (s.j[i]! - .75) * .9) * s.z * (1 + q * 1.6); if (t < 0) break; const p = flug(s, t); if (p[1] > s.f) { vor = null; continue; } const w = s.g * (1 - i / s.n * .6) * s.j[i]! * (1 - .3 * clamp(q / .7)), riss = q > .16 + .04 * ((i * 7) % 5);
      if (vor && !riss) B.seg(K.BLOOD, vor[0], vor[1], p[0], p[1], w * 1.25, w * .7 + 1, col, col, col, 1); else { const u = flug(s, Math.max(0, t - .012)); B.seg(K.BLOOD, u[0], u[1], p[0], p[1], w * 1.5, w * .8 + 1, col, col, col, 1); } vor = p; } }
    for (const d of T) { const p = flug(d, q); if (p[1] > d.f) continue; const u = flug(d, Math.max(0, q - .014)); B.seg(K.BLOOD, u[0], u[1], p[0], p[1], d.r * 2, d.r + 1, col, col, col, 1); } });
  if (F > .5) { rauch(st, x + dir * 24, y, 3, 34 + 26 * F, [.42, .01, .03], .42, .38, { weit: 60, rise: -20 }); }
}
const landung = (vy: number, h: number, g: number) => (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * h))) / g;
export function blutung(st: Stage, a: Actor): void { bluten(st, a, .35, a.left ? -1 : 1, .75); const [x, y] = a.at(a.size * .5); schnitt(st, x, y, 120, rnd(-.9, .4), BLUT, 0, .55); st.licht(x, y, 330, [1, .10, .08], .9, .3); }
export function blutTakt(st: Stage, a: Actor): void { bluten(st, a, .12, Math.random() < .5 ? -1 : 1, .42); const [x, y] = a.at(a.size * .45); st.licht(x, y, 240, [1, .08, .06], .7, .28); st.mod(a, .3, (q, _, o) => { o.tint = [.7, .03, .05, .5 * (1 - q)]; o.sq += .03 * Math.sin(q * 9); }); }
export function platzen(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .5); einschlag(st, x, y, [.95, .04, .06], .075); st.shake(20); st.welle(x, y, 560, 24, .45); st.stoss(.05, x, y); stern(st, x, y, 300, BLUT, .34, { amp: 1.2 }); st.licht(x, y, 760, [1, .10, .08], 1.15, .5); bluten(st, a, 1.7, 1, 1.35); bluten(st, a, 1.1, -1, 1.2);
  rauch(st, x, y, 6, 90, [.40, .01, .03], .55, .7, { weit: 150, rise: 0 }); st.ring(...a.at(0), 40, 340, [1, .12, .1], .4, .42, 1.2);
}

// ---------- Gift ----------
const blase = (st: Stage, x: number, y: number, r: number, al: number) => st.r.front.box(K.BLASE, x, y, r, r, 1, 1, [], GIFT[1], GIFT[2], undefined, al);
function blasen(st: Stage, a: Actor, n: number, hoch: number, dur: number): void {
  const w = 26 * a.size * .5, P = many(n, () => { const p = a.at(a.size * rnd(.1, .8)); return { x: p[0] + rnd(-w, w), y: p[1], r: rnd(5, 17), d: rnd(0, dur * .5), l: rnd(.3, .55), s: rnd(0, 6) }; });
  st.run(dur, q => { for (const b of P) { const k = (q - b.d) / b.l; if (k < 0 || k > 1.15) continue; const py = b.y - hoch * k, px = b.x + 6 * Math.sin(k * 7 + b.s); if (k < 1) blase(st, px, py, b.r * (.35 + .65 * Math.min(1, k * 2.2)), .95); else for (let i = 0; i < 5; i++) { const an = i * 1.256 + b.s, l = b.r * (1 + (k - 1) * 9); st.r.lines.seg(K.LINE, px + l * Math.cos(an), py + l * Math.sin(an), px + (l + 4) * Math.cos(an), py + (l + 4) * Math.sin(an), 1.6, 7, ...GIFT, 1); } } });
}
export function vergiften(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .55); spritzer(st, a, GIFT_SAFT, 1.5); rauch(st, x, y - 10, 5, 64, [.24, .08, .46], .5, 1.0, { rise: 80, weit: 70 }); stern(st, x, y, 120, GIFT, .16, { amp: .6 }); st.licht(x, y, 380, GIFT[1], 1.1, .4); blasen(st, a, 9, 46, .9); st.mod(a, .5, (q, _, o) => { o.tint = [.36, .08, .7, .55 * (1 - q)]; });
}
const GIFT_SAFT: V3 = [.40, .10, .78];
/** Zähe Flüssigkeit spritzt hoch und tropft herunter. */
function spritzer(st: Stage, a: Actor, col: V3, menge: number): void {
  const [x, y] = a.at(a.size * .55), boden = w2s(a.x, a.y)[1], P = many(10 + 14 * menge, () => { const w = rnd(-2.7, -.4); return { vx: Math.cos(w) * rnd(60, 330), vy: Math.sin(w) * rnd(160, 520), r: 2 + 5 * Math.random() ** 2, f: boden + rnd(-14, 34) }; });
  for (const d of P) if (Math.random() < .45) { const t = landung(d.vy, d.f - y, 1300); st.fleck(x + d.vx * t, d.f, d.r * rnd(2.6, 4.4), 1, t); }
  st.run(.95, q => { for (const d of P) { const f = (t: number): [number, number] => [x + d.vx * t, y + d.vy * t + 650 * t * t], p = f(q), u = f(Math.max(0, q - .02)); if (p[1] < d.f) st.r.front.seg(K.BLOOD, u[0], u[1], p[0], p[1], d.r * 2, d.r + 1, col, col, col, 1); } });
}
export function giftTakt(st: Stage, a: Actor, n = 1): void { blasen(st, a, 5 + Math.min(9, n), 60, .85); const [x, y] = a.at(a.size * .5); st.licht(x, y, 280, GIFT[1], .8, .4); rauch(st, x, y, 3, 52, [.24, .08, .46], .46, .75, { rise: 80, weit: 40 }); st.mod(a, .45, (q, t, o) => { o.tint = [.40, .10, .78, .62 * (1 - q)]; o.x += .035 * Math.sin(t * 60) * (1 - q); }); }
export function seuche(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0); einschlag(st, x, y, GIFT[1], .06); st.shake(15); st.welle(x, y, 760, 20, .5); stern(st, x, y, 300, GIFT, .36); st.licht(x, y, 860, GIFT[1], 1.15, .7); spritzer(st, a, GIFT_SAFT, 3); blasen(st, a, 26, 110, 1.1);
  rauch(st, gx, gy - 30, 9, 120, [.20, .06, .38], .55, 1.2, { weit: 420, rise: 36 }); st.ring(gx, gy, 40, 640, GIFT[1], .55, .42, 1.2);
}

// ---------- Feuer ----------
/** n: wie viele gleichzeitig Feuer fangen. Ihr Licht teilt sich auf, sonst wird alles weiß. */
export function brand(st: Stage, a: Actor, hitze = 1, n = 1): void {
  const [x, y] = a.at(0), k = Math.min(1.8, .8 + .12 * hitze), h = 105 * a.size * .5 * k + 60, S = many(3, i => ({ x: (i - 1) * 24 * a.size * .5, s: rnd(0, 60), h: rnd(.65, 1.25), d: rnd(0, .10) }));
  st.run(.62, q => { for (const f of S) { const u = q - f.d; if (u < 0) continue; const g = Math.min(1, u / .10), al = aus((u - .22) / .32, 1); flamme(st, x + f.x, y + 10, 74 * k * (.6 + .4 * g), h * f.h * g * 1.7, f.s, FEUER, (n > 2 ? .75 : 1.05) * al); } });
  st.licht(x, y - 50, 640, [1, .44, .10], k / n ** .75, .6); funkenflug(st, x, y - 20, 24 * k, 300); st.ring(x, y, 20, 170, [1, .4, .08], .3, .42, 1); rauch(st, x, y - 60, 3, 44, [.13, .11, .13], .42, .9, { rise: 130, weit: 40, delay: .12 }); st.mod(a, .5, (q, _, o) => { o.tint = [1, .34, .04, .5 * (1 - q)]; });
}
/** Glutfunken steigen, taumeln und verglühen. */
function funkenflug(st: Stage, x: number, y: number, n: number, v: number, delay = 0): void {
  const P = many(n, () => ({ x: rnd(-50, 50), v: rnd(.35, 1) * v, l: rnd(.4, 1.1), s: rnd(0, 6), a: rnd(8, 34), w: rnd(1.6, 3.6), k: rnd(-120, 120) }));
  st.run(1.1, q => { for (const p of P) { if (q > p.l) continue; const f = (t: number): [number, number] => [x + p.x + p.k * t + p.a * Math.sin(p.s + t * 9) * t, y - p.v * t + 60 * t * t], a = f(Math.max(0, q - .035)), b = f(q); st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], p.w * (1 - q / p.l), 9, ...FEUER, 1); } }, delay);
}
export function brandTakt(st: Stage, a: Actor, hitze = 1): void {
  const [x, y] = a.at(0), k = Math.min(1.9, .8 + .14 * hitze), S = many(4, i => ({ x: (i - 1.5) * 22 * a.size * .5, s: rnd(0, 60), h: rnd(.7, 1.2) })); st.run(.42, (_, p) => { for (const f of S) flamme(st, x + f.x, y + 6, 34 * k, (70 + 60 * a.size * .5) * k * f.h * Math.sin(Math.PI * Math.min(1, p * 1.05)) ** .6, f.s, FEUER, 1.1 * aus((p - .5) / .5, 1)); });
  st.licht(x, y - 50, 440, [1, .46, .10], 1.2, .4); funkenflug(st, x, y - 40, 9 * k, 240); st.mod(a, .35, (q, _, o) => { o.tint = [1, .34, .04, .55 * (1 - q)]; });
}
export function feuerstoss(st: Stage, a: Actor, hitze = 1): void {
  const [x, y] = a.at(a.size * .42), [gx, gy] = a.at(0), k = Math.min(1.5, .9 + .08 * hitze); einschlag(st, x, y, [1, .42, .04], .085); st.shake(24 * k); st.welle(x, y, 760 * k, 34, .55); st.stoss(.055, x, y);
  // Rauchpilz hinter den Feuerbällen, Kugeln rollen nach außen
  rauch(st, x, y - 20, 7, 110 * k, [.09, .075, .085], .72, 1.5, { weit: 190 * k, rise: 120, delay: .09 });
  const B = many(9, i => { const w = i / 9 * 6.28 + rnd(-.3, .3); return { c: Math.cos(w), s: Math.sin(w), d: i ? rnd(80, 190) * k : 0, r: i ? rnd(80, 135) * k : 190 * k, t: i ? rnd(0, .07) : 0, z: rnd(0, 90) }; });
  st.run(.72, q => { for (const b of B) { const u = q - b.t; if (u < 0) continue; const p = clamp(u / .58), g = 1 - Math.exp(-u * 11), R = b.r * (.4 + .75 * g); st.r.add.box(K.BALL, x + b.c * b.d * g, y + b.s * b.d * .62 * g - 90 * u, R, R, 1, 1, [b.z, p], ...FEUER, .62 * (st.calm ? .7 : 1)); } });
  stern(st, x, y, 360 * k, FEUER, .17, { amp: .6 }); st.licht(x, y, 1150, [1, .44, .10], 1.12, .85); risse(st, gx, gy, 260 * k, [1, .42, .06], 1.7); brocken(st, gx, gy, gy, 16, 1.25, [1, .45, .08]); st.ring(gx, gy, 50, 560 * k, [1, .48, .10], .42, .42, 1.5); funkenflug(st, x, y, 46, 520, .06); st.sparks(x, y, 50, FEUER, { sp: [300, 1700], life: [.2, .7], grav: 1100 });
}

// ---------- Übriges ----------
export function welle(st: Stage, x: number, y: number): void { st.shake(12); st.welle(x, y, 1500, 26, .8); for (let i = 0; i < 3; i++) st.ring(x, y, 60, 1500, [1, .72, .3], .8, .9, 1.1, i * .11); st.licht(x, y, 900, [1, .7, .3], 1.3, .5); }
export function strahl(st: Stage, von: Actor, a: Actor, delay: number): void {
  st.run(.34, (q, p) => { const u = von.at(1.5), v = a.at(a.size * .5), k = Math.min(1, q / .06), e: [number, number] = [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k], s = Math.sin(Math.PI * Math.min(1, p * 1.02)); st.r.lines.seg(K.LINE, u[0], u[1], e[0], e[1], 20 * s, 70, ...LEAF, 1.1); st.bolt([u, e], LEAF, .8 * s, 3, .05, 0); st.r.add.glow(u[0], u[1], 120, LEAF[1], 1.2 * s); st.r.lights.push({ x: (u[0] + e[0]) / 2, y: (u[1] + e[1]) / 2, r: 700, s: 1.4 * s, c: LEAF[1] }); });
  st.after(delay, () => { const [x, y] = a.at(a.size * .5); stern(st, x, y, 210, LEAF, .3); st.welle(x, y, 300, 12, .3); st.sparks(x, y, 26, LEAF, { sp: [200, 1000] }); st.shake(9); });
}

/** Anhaltende Zustände: Blut tropft, Gift blubbert, Feuer brennt an der Figur, solange die Werte da sind. */
export function anhaltend(st: Stage, a: Actor, x: number, y: number, dt: number): void {
  const t = st.t, w = 24 * a.size * .5, h = 57 * a.size;
  if (a.bleed > 0 && Math.random() < dt * Math.min(7, 1.2 + a.bleed * .5)) { const px = x + rnd(-w, w) * .7, y0 = y - h * rnd(.25, .6), f = y + rnd(-4, 14), T = Math.sqrt(2 * (f - y0) / 1300), r = rnd(1.8, 3.2), c: V3 = [.60, .012, .03]; st.run(T, q => { const v = y0 + 650 * q * q; st.r.front.seg(K.BLOOD, px, v - 5 - 18 * q, px, v, r * 1.7, r + 1, c, c, c, 1); }); if (Math.random() < .4) st.fleck(px, f, rnd(6, 13), 0, T); }
  if (a.gift > 0) { const n = Math.min(6, 2 + Math.floor(a.gift / 3)); for (let i = 0; i < n; i++) { const z = t * (.7 + .13 * i) + i * .37 + a.phase, k = z % 1, s = Math.floor(z) * 12.9 + i * 7.1, u = Math.sin(s) * .5 + .5, v = Math.sin(s * 1.7) * .5 + .5; blase(st, x + (u - .5) * 2 * w + 4 * Math.sin(t * 5 + i), y - h * (.15 + .5 * v) - 38 * k, (3 + 5 * v) * Math.min(1, k * 3), k > .93 ? 0 : .9); } st.r.add.glow(x, y - h * .45, 70 * a.size * .5, GIFT[1], .16 + .02 * Math.min(8, a.gift)); }
  if (a.brand > 0) {
    // Je heißer, desto größer. Kurz vor dem Hochgehen flackert alles hell und unruhig.
    const k = Math.min(1.9, .55 + .11 * a.brand), gleich = a.zunder === 1, fl = gleich ? .75 + .45 * Math.abs(Math.sin(t * 17 + a.phase)) : 1 + .1 * Math.sin(t * 13 + a.phase), pal: Pal = gleich && Math.sin(t * 17 + a.phase) > .3 ? [[1, 1, .9], [1, .78, .32], [1, .30, .03]] : FEUER;
    for (let i = 0; i < 2; i++) flamme(st, x + (i ? 7 : -5) * a.size * .5, y + 9, (34 + 17 * a.size) * (.7 + .3 * k), (62 + 36 * a.size) * k * fl * (i ? .72 : 1), i * 3.7 + a.phase, pal, (i ? .55 : .8) * fl); st.r.lights.push({ x, y: y - 50, r: 330 + 90 * k, s: (.25 + .2 * k) * fl, c: [1, .46, .12] });
    if (Math.random() < dt * 9 * k) funkenflug(st, x, y - h * .4, 1, 210);
  }
}

// ---------- Fusionen ----------
/** Roter Blitz, Pestblitz, violettes und blutiges Feuer. */
export const ROT: Pal = [[1, .93, .84], [1, .20, .07], [.86, .02, .02]], PEST: Pal = [[.97, .88, 1], [.74, .26, 1], [.30, .02, .78]], PESTFEUER: Pal = [[1, .86, .98], [.84, .26, 1], [.40, .03, .78]], BLUTFEUER: Pal = [[1, .90, .66], [1, .22, .05], [.74, .01, .03]];
/** Flammensäule, die hochschießt und oben abreißt. */
export function saeule(st: Stage, a: Actor, pal: Pal, k = 1, dur = .7): void {
  const [x, y] = a.at(0), S = many(5, i => ({ x: (i - 2) * 26 * k, s: rnd(0, 60), h: rnd(.7, 1.25) * (i === 2 ? 1.35 : 1), d: rnd(0, .06) }));
  st.run(dur, q => { for (const f of S) { const u = q - f.d; if (u < 0) continue; const g = 1 - Math.exp(-u * 16), al = aus((u - .2) / (dur - .26), 1.2); flamme(st, x + f.x * g, y + 12, 84 * k, 330 * k * f.h * g, f.s, pal, .85 * al); } });
  st.licht(x, y - 90, 820 * k, pal[1], 1.1, dur); st.sparks(x, y - 30, 34 * k, pal, { sp: [200, 1100], ang: [-2.2, -.9], life: [.3, .9], grav: 500, drag: 1.8, w: 2.4 });
}
/** Die Farbe eines Elements läuft als Riss und Ring über den Boden. */
const wucht = (st: Stage, a: Actor, pal: Pal, k: number): void => { const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0); einschlag(st, x, y, pal[1], .08 * k); st.shake(22 * k); st.welle(x, y, 760 * k, 26, .5); st.stoss(.06, x, y); risse(st, gx, gy, 250 * k, pal[1], 1.5); st.ring(gx, gy, 40, 520 * k, pal[1], .42, .42, 1.4); };
/** Ein verschmolzener Schritt trifft: Hauptziel (k 0) voll, die anderen kleiner. Hiebe bringen ihren Schnitt selbst mit. */
export function fusion(st: Stage, id: string, a: Actor, k: number): void {
  const [x, y] = a.at(a.size * .5), g = k ? .6 : 1;
  switch (id) {
    case 'roterblitz': himmel(st, a, 0, ROT, false, k ? 'schlag' : 'gabel', 1.35 * g); if (!k) wucht(st, a, ROT, 1); saeule(st, a, ROT, .95 * g); break;
    case 'pestblitz': himmel(st, a, 0, PEST, false, k ? 'schlag' : 'boden', 1.3 * g); if (!k) wucht(st, a, PEST, .95); vergiften(st, a); break;
    case 'flammenhieb': if (!k) wucht(st, a, FEUER, .8); saeule(st, a, FEUER, 1.05 * g); break;
    case 'donnerhieb': himmel(st, a, 0, DONNER, false, k ? 'schlag' : 'rueck', 1.35 * g); if (!k) wucht(st, a, DONNER, .9); break;
    case 'blutfeuer': if (!k) { feuerstoss(st, a, 7); saeule(st, a, BLUTFEUER, 1.25, .85); } bluten(st, a, 1.7 * g, 1, 1.35); bluten(st, a, 1.2 * g, -1, 1.2); break;
    case 'pestfeuer': if (!k) { wucht(st, a, PESTFEUER, 1); rauch(st, x, y, 7, 95, [.22, .06, .40], .5, 1.1, { weit: 200, rise: 70 }); } saeule(st, a, PESTFEUER, 1.15 * g, .85); blasen(st, a, 12 * g, 120, .9); break;
    case 'blitzsturm': himmel(st, a, 0, DONNER, false, 'netz', 1.15 * g); himmel(st, a, .08, DONNER, false, 'schlag', 1.3 * g); if (!k) { himmel(st, a, .17, DONNER, false, 'gabel', 1.4); wucht(st, a, DONNER, 1); } break;
    case 'hiebserie': treffer(st, a, { big: !k, power: 1.35, pal: STAHL, winkel: -.85 }); for (let i = 1; i < 4; i++) schnitt(st, x + rnd(-14, 14), y + rnd(-18, 18), 340 * g, -.85 + i * .72, i === 2 ? KRIT : STAHL, .035 * i, .9); bluten(st, a, 1.3 * g); break;
  }
}
