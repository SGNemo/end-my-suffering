/** Die Dreizehnte Fee im Kampf: Sie sitzt auf ihrem Dornenstuhl und deckt Teller (`world.gedeck`: du von links, sie von rechts). Ihr Angriff ist die Rosenknospe, eingeschlafene Karten stehen in Dornen auf der Tafel. Figur: gezeichnete Posen mit ihrem Stuhl (`DREIZEHN_P` in `bossposen.ts`).
 *  Die Figur ist gezeichnet, ihre Effekte sind echt: Knospe, Blütenblätter und Dornen sind fotorealistische Bilder aus `tools/art/quellen/rosenknospe.py`, Staub, Holz und Glut kommen aus `natur.ts`. */
import { zerfaellt } from '../zerfall.ts';
import { antreten, bewegt, jetzt, maleSatz, takte, zeige as spiele, nachglut } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { B, CARDS } from '../../core/data.ts';
import type { CardId } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { BILD, datei } from '../assets.ts';
import { sfx, toeneLaden } from '../audio.ts';
import { Blattfigur } from '../bossblatt.ts';
import { DREIZEHN_P as DP } from '../bossposen.ts';
import { HB } from '../gl.ts';
import { INTRO_FEE } from '../intro_fee.ts';
import * as N from '../natur.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { TAFEL } from '../world.ts';
import type { Chefbild } from './art.ts';
import { karte, karten } from './zahnfee.ts';

type P2 = [number, number]; type RGB = [number, number, number];
/** Bildplätze: Figur, Knospe (hinten und vorn, je zwei Stufen im Wechsel), Blütenblätter, Dornen, Karten. */ const FIGUR = HB.n + 2, KNOSPE = HB.n + 60, BLATT = HB.n + 64, DORNEN = HB.n + 68, KARTE = HB.n + 69, PLAETZE = 5, STUFEN_ = 14;
const ABEND: RGB = [1, .47, .15], TIEF: RGB = [.86, .27, .13], GLUT: Pal = [[1, .86, .60], [1, .46, .14], [.52, .12, .04]], STAUB: RGB = [.34, .29, .26], AURA = [.10, 0, .62, .02, 0, .26, 0, 0, .10];
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x), aus = (x: number) => 1 - (1 - x) ** 3, mix = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], zuf = (a: number, b: number) => a + (b - a) * Math.random();
const ding = (st: Stage, f: number, x: number, y: number, z: number, scale: number, rot: number, al = 1, hi = .5, sq = 1, flip = 1): void => { if (al > .004) st.r.sprites.push({ atlas: 'hero', f: String(f), x, y, z, rot, sq, scale, flip, al, hi, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); };

let bilder: HTMLCanvasElement[] = [];
async function dinge(st: Stage): Promise<void> {
  const i = new Image(); i.src = BILD['p_fee_rose']!; await i.decode(); bilder = Array.from({ length: 33 }, (_, k) => { const c = document.createElement('canvas'); c.width = HB.w; c.height = HB.h; c.getContext('2d')!.drawImage(i, k % 5 * HB.w, Math.floor(k / 5) * HB.h, HB.w, HB.h, 0, 0, HB.w, HB.h); return c; });
  for (let k = 0; k < 4; k++) st.r.heroPic(BLATT + k, bilder[28 + k]!); st.r.heroPic(DORNEN, bilder[32]!);
}

// ---------- Karten in Dornen ----------
/** `platz`: Bildplatz, `da`: ab wann sie auf der Tafel steht. */
interface Stand { karten: { id: CardId; platz: number; da: number }[]; fluchBis: number; fort: boolean }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { karten: [], fluchBis: -1, fort: false }); return s; };
const KM = 1.12, stelle = (i: number, n: number): P2 => w2s(TAFEL.x + (i - (n - 1) / 2) * 1.75, TAFEL.y - .1, TAFEL.h + 1.28);
/** Karte mit Mitte bei p. `zu` 0..1: wie weit die Dornen sie umschließen, `wach` 1: hell wie eine wache Karte. */
function zeige(st: Stage, platz: number, p: P2, m: number, rot: number, z: number, al: number, zu: number, wach = 0): void {
  const o = 58.5 * m; ding(st, KARTE + platz, p[0] + Math.sin(rot) * o, p[1] - Math.cos(rot) * o, z, m, rot, al, .34 + .66 * wach);
  if (zu > 0) { const q = m * .362 * (1.5 - .5 * aus(zu)); ding(st, DORNEN, p[0] - Math.sin(rot) * 170 * q, p[1] + Math.cos(rot) * 170 * q, z + .1, q, rot, al * klemm(zu * 2.2), .55); }
}
function schlafende(st: Stage, a: Actor, al: number): void {
  const K = von(a).karten; K.forEach((k, i) => { if (st.t < k.da) return; const p = stelle(i, K.length), atem = st.calm ? 0 : Math.sin(st.t * 1.1 + i * 2); zeige(st, k.platz, [p[0], p[1] + 2 * atem], KM, .05 * (i % 2 ? 1 : -1) + .008 * atem, w2s(0, TAFEL.y - .1)[1], al, 1); st.r.add.glow(p[0], p[1] + 70, 74, TIEF, .16 * al, .5); });
}

// ---------- Rosenknospe ----------
let stufe = [-1, -1];
/** Knospe in Stufe f (0 bis 13, auch dazwischen: zwei Bilder gehen ineinander über), hinter und vor dem Opfer. */
function knospe(st: Stage, f: number, x: number, y: number, m: number, al: number, sq = 1): void {
  const a = Math.min(STUFEN_ - 1, Math.floor(f)), b = Math.min(STUFEN_ - 1, a + 1), q = f - a;
  for (const [s, w] of a === b ? [[a, 1]] as const : [[a, klemm(2 - 2 * q)], [b, klemm(2 * q)]] as const) { const i = s % 2; if (stufe[i] !== s) { stufe[i] = s; st.r.heroPic(KNOSPE + i, bilder[s * 2]!); st.r.heroPic(KNOSPE + 2 + i, bilder[s * 2 + 1]!); } ding(st, KNOSPE + i, x, y, y - 3 + i * .1, m, 0, al * w, .7, sq); ding(st, KNOSPE + 2 + i, x, y, y + 3 + i * .1, m, 0, al * w, .95, sq); }
}
/** Blätter lösen sich und taumeln zu Boden. */
function blaetterfall(st: Stage, x: number, y: number, hoch: number, breit: number, n: number, m = 1, delay = 0): void {
  const P = Array.from({ length: Math.ceil(n * (st.calm ? .5 : 1)) }, (_, i) => { const w = zuf(0, 6.28), h = zuf(.08, .95); return { x: x + Math.cos(w) * breit * .5 * Math.sin(Math.PI * (h * .8 + .12)), y: y - hoch * h, b: y + zuf(-14, 34), vx: Math.cos(w) * zuf(60, 330) * m, vy: -zuf(40, 330) * m, f: i % 4, s: zuf(.16, .34) * m, r: zuf(0, 6.28), d: zuf(-3.4, 3.4), p: zuf(0, 6), w: zuf(3.2, 5.6), l: zuf(1.5, 2.6) }; });
  st.run(2.7, q => { for (const [i, p] of P.entries()) {
    if (q > p.l) continue; const e = (1 - Math.exp(-q * 3.2)) / 3.2, fall = 150 * Math.max(0, q - .15) ** 1.35, ly = p.y + p.vy * e + fall, unten = ly > p.b, sw = unten ? 0 : Math.sin(q * p.w + p.p), dreh = p.r + p.d * Math.min(q, 1.4);
    ding(st, BLATT + p.f, p.x + p.vx * e + 26 * sw * Math.min(1, q * 2), unten ? p.b : ly, 1.05e4 + i * .01, p.s, dreh, klemm((p.l - q) * 2.4), .5, unten ? .42 : .38 + .62 * Math.abs(Math.cos(q * p.w * .8 + p.p)), i % 2 ? 1 : -1); } }, delay);
}
// ---------- Dornenranken ----------
const RANKE = HB.n + 110, RL = 92; let rankeDa = false; const rankenbild: HTMLCanvasElement[] = [];
/** Ein Stück Ranke: verholzter Trieb mit Rinde, Dornen und einem Glutrand, wo das Fensterlicht ihn trifft. */
function rankeMalen(st: Stage): void {
  if (rankeDa) return; rankeDa = true; for (let v = 0; v < 3; v++) {
    const c = document.createElement('canvas'); c.width = HB.w; c.height = HB.h; const g = c.getContext('2d')!, zf = (i: number) => Math.abs(Math.sin((i + v * 31) * 91.7) * 43758.5) % 1, my = (x: number) => 3.4 * Math.sin((x / RL + .5) * Math.PI * 2 + v * 2) * Math.cos(Math.PI * x / RL), dick = 8.5; g.translate(HB.x, HB.y);
    for (let i = 0; i < 6; i++) { const x = -RL / 2 + 9 + i * 15 + 6 * zf(i), o = i % 2 ? 1 : -1, y = my(x), l = 11 + 9 * zf(i + 9); const G = g.createLinearGradient(x, y, x + 6, y + o * (dick + l)); G.addColorStop(0, '#3a2015'); G.addColorStop(.6, '#8a4a26'); G.addColorStop(1, '#f0b98a'); g.fillStyle = G; g.beginPath(); g.moveTo(x - 6, y + o * (dick - 3)); g.quadraticCurveTo(x + 1, y + o * (dick + 1), x + 9, y + o * (dick + l)); g.quadraticCurveTo(x + 5, y + o * (dick + 1), x + 7, y + o * (dick - 3)); g.fill(); }
    for (let x = -RL / 2 - 4; x <= RL / 2 + 4; x++) { const y = my(x), k = dick + 1.2 * Math.sin(x * .31 + v) + .8 * zf(Math.floor(x / 3)), G = g.createLinearGradient(0, y - k, 0, y + k); G.addColorStop(0, '#6d3f22'); G.addColorStop(.16, '#c07a45'); G.addColorStop(.34, '#6b3f26'); G.addColorStop(.7, '#2c1810'); G.addColorStop(1, '#120a08'); g.fillStyle = G; g.fillRect(x, y - k, 1.4, 2 * k); }
    g.globalAlpha = .55; for (let i = 0; i < 46; i++) { const x = -RL / 2 + RL * zf(i + 40), y = my(x) + dick * (1.7 * zf(i + 90) - .85), l = 5 + 13 * zf(i + 140); g.strokeStyle = i % 3 ? '#150b07' : '#c98d5c'; g.lineWidth = .8 + .7 * zf(i); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + my(x + l) - my(x)); g.stroke(); }
    st.r.heroPic(RANKE + v, c); rankenbild[v] = c; }
}
/** Ranken laufen aus dem gekippten Teller über die Tafel, stürzen sich auf das Opfer, wickeln es ein und ziehen sich bei `hit` zu. */
function ranken(st: Stage, von: P2, z: Actor, hit: number): void {
  rankeMalen(st); const [x0, y0] = z.at(0), h = hoehe(z), r = 24 + h * .16, tafel = (i: number): P2 => { const p = st.world.teller(i); return [p[0], p[1] - 4]; }, W: P2[] = [von, [von[0] - 14, von[1] + 60], tafel(12), tafel(9), tafel(6), tafel(3), tafel(0), [x0 + 110, y0 - h * .95], [x0 + r + 8, y0 - h * .78]];
  const kurve = (u: number): P2 => { const f = klemm(u) * (W.length - 1), i = Math.min(W.length - 2, Math.floor(f)), k = f - i, p = [W[Math.max(0, i - 1)]!, W[i]!, W[i + 1]!, W[Math.min(W.length - 1, i + 2)]!]; return [0, 1].map(d => .5 * (2 * p[1]![d]! + (p[2]![d]! - p[0]![d]!) * k + (2 * p[0]![d]! - 5 * p[1]![d]! + 4 * p[2]![d]! - p[3]![d]!) * k * k + (3 * p[1]![d]! - p[0]![d]! - 3 * p[2]![d]! + p[3]![d]!) * k ** 3)) as unknown as P2; };
  const P: P2[] = [kurve(0)]; { let l = 0, a = P[0]!; for (let i = 1; i <= 400; i++) { const b = kurve(i / 400); l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; if (l > 31) { l = 0; P.push(b); } } }
  const n = P.length - 1, RUND = 3, um = 11, ges = n + RUND * um, los = hit * .34, m = .52, glied = (i: number, a: P2, b: P2, zt: number, al: number, dick = 1): void => { const w = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 2) ding(st, RANKE + i % 3, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zt, m * dick, w, al, .85, 1, 1); };
  st.run(hit + .62, q => {
    if (q < los) return; const k = klemm((q - los) / (hit - los)), kopf = ges * (k < .5 ? (k / .5) ** 1.3 * n / ges : n / ges + (1 - n / ges) * ((k - .5) / .5)), welk = klemm((q - hit - .16) / .46), schwanz = ges * welk * 1.05, zieh = q > hit ? 1 - .34 * aus(klemm((q - hit) / .07)) + .10 * klemm((q - hit) / .4) : 1.12;
    for (let i = Math.floor(schwanz); i < Math.min(n, kopf); i++) { const z1 = 14 * Math.sin(i * .9 + st.t * 20) * (1 - klemm((kopf - i) / 7)), a = P[i]!, b = P[i + 1]!; glied(i, [a[0], a[1] + z1 * .5], [b[0], b[1] + z1], 1.1e4 + i * .01, klemm((i - schwanz) / 3), .8 + .3 * klemm((kopf - i) / 5)); }
    const [zx, zy] = z.at(0), ring = (j: number): [P2, number] => { const w = j / um * 6.283 + .2, f = j / (RUND * um); return [[zx + r * zieh * Math.cos(w) * (1 - .15 * f), zy - h * (.80 - .62 * f) + r * .30 * zieh * Math.sin(w)], Math.sin(w)]; };
    for (let j = Math.max(0, Math.floor(schwanz) - n); j < Math.min(RUND * um, kopf - n); j++) { const [a, s0] = ring(j), [b, s1] = ring(j + 1); glied(j, a, b, s0 + s1 > 0 ? zy + 4 : zy - 4, klemm((j + n - schwanz) / 3), 1.1); }
    const e = kopf < n ? P[Math.floor(kopf)]! : [zx, zy - h * .5] as P2; st.r.lights.push({ x: e[0], y: e[1], r: 380, s: .8 * (1 - welk), c: ABEND });
  });
  st.after(los * 1.1, () => { const p = tafel(12); N.staub(st, p[0], p[1], { r: 70, al: .4, farbe: STAUB, k: .6 }); N.splitter(st, p[0], p[1], p[1] + 40, 6, { stoff: 'holz', r: [2, 7], kraft: .4 }); });
  st.after(hit, () => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; N.splitter(st, x, y, b, 18, { stoff: 'holz', r: [3, 10], kraft: .9 }); N.staub(st, x, b, { r: 170, al: .5, farbe: STAUB }); bossbild(st, x, y, TIEF, 'rose', 2.6); st.licht(x, y, 760, TIEF, 1.5, .8); });
}
const hoehe = (z: Actor): number => Math.max(110, z.at(0)[1] - z.at(z.size * z.scale)[1]);
/** Ranken kommen aus dem Boden, schließen sich um das Opfer, ziehen sich nach `hit` Sekunden einmal zu und zerfallen. */
function rose(st: Stage, z: Actor, hit: number): void {
  const m = hoehe(z) * 1.34 / 420, zu = .24, [x0, y0] = z.at(0), alt = z.al; N.staub(st, x0, y0, { r: 120 * m, al: .4, farbe: STAUB, k: .7 }); N.splitter(st, x0, y0 - 4, y0, 7, { stoff: 'holz', r: [3, 8], kraft: .45 });
  st.run(hit + zu, q => {
    const [x, y] = z.at(0), auf = klemm(q / (hit * .94)), f = 13 * (auf < .5 ? auf * 1.12 : .56 + .44 * weich((auf - .5) * 2)), d = q > hit ? Math.sin(Math.PI * klemm((q - hit) / .2)) : 0;
    z.al = q < hit + zu * .7 ? alt * (1 - .96 * weich(klemm((f - 9.5) / 3))) : alt; // in der geschlossenen Knospe ist auch sein Leuchten weg
    knospe(st, f, x, y + 6, m * (1 - .10 * d), klemm(q / .1), 1 + .12 * d); st.r.lights.push({ x: x + 40 * m, y: y - 60 * m, r: 460, s: .75 * auf, c: ABEND });
  });
  st.after(hit + zu - .02, () => { sfx.blaetter(); z.al = alt; const [x, y] = z.at(0); blaetterfall(st, x, y, 390 * m, 250 * m, 46, klemm(m, .7, 1.3)); N.staub(st, x, y, { r: 230 * m, al: .55, farbe: STAUB, k: m }); N.splitter(st, x, y - 170 * m, y, 14, { stoff: 'holz', r: [4, 13], kraft: .8, k: m }); st.licht(x, y - 150 * m, 640, ABEND, .9, .6); });
}

// ---------- Dornenkranz ----------
/** Hinter ihrem Stuhl wachsen Ranken in die Luft. Mit jedem gedeckten Teller werden sie länger, beim dreizehnten stehen sie ganz über ihr. Kein Gegenstand der Regeln, nur ein Bild für den Stand. */
const KRANZ = Array.from({ length: 12 }, (_, i) => { const s = i % 2 ? 1 : -1, k = i >> 1; return { s, k, x: s * (18 + 17 * k), y: -238 + 24 * k, w: s * (.16 + .27 * k), roll: s * (.9 + .5 * Math.sin(i * 7.3)), l: 1.06 - .055 * k + .10 * Math.sin(i * 4.1), p: i * 1.7 }; });
let wuchs = .3, straff = 0, zuletzt = 0, kranzKey = '', kranzT = -9, kranzbild: HTMLCanvasElement | null = null; /** Bildplatz, und wie fein das Bild ist */ const KRANZBILD = HB.n + 94, KQ = 1.6;
function kranz(st: Stage, a: Actor, x: number, y: number, sy: number, m: number, al: number, welk: number, spann: number): void {
  rankeMalen(st); const G = st.world.gedeck, voll = a.dead ? 1 : G.leer > 0 ? 0 : (G.du.filter(t => t <= st.t).length + G.sie.filter(t => t <= st.t).length) / B.fee.teller, dt = klemm(st.t - zuletzt, 0, .1); zuletzt = st.t;
  wuchs += (.34 + .66 * voll - wuchs) * (1 - Math.exp(-dt * 3.2)); straff += (spann - straff) * (1 - Math.exp(-dt * 11)); const T = st.calm ? 0 : Math.floor(st.t * 12) / 12;
  // Alle Ranken liegen auf einem einzigen Bild, zwölfmal je Sekunde neu: einzeln wären es über hundert große Flächen für die Grafikkarte
  const key = [T, wuchs.toFixed(3), straff.toFixed(2), welk.toFixed(2)].join(); if (key !== kranzKey && (st.t - kranzT >= 1 / 12 || st.t < kranzT || !kranzKey)) {
    kranzKey = key; kranzT = st.t; const c = kranzbild ??= Object.assign(document.createElement('canvas'), { width: HB.w * KQ, height: HB.h * KQ }), g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    for (const [i, r] of [...KRANZ.entries()].reverse()) {
      const n = 13, lang = n * wuchs * r.l; let px = r.x, py = r.y, w = r.w;
      for (let j = 0; j < lang; j++) {
        const u = j / n, k = klemm(lang - j), dick = (.56 - .40 * j / Math.max(4, lang)) * (1 - .35 * welk) * 1.05, l = 23 * (.55 + .45 * k); // Spitzen rollen sich ein, gespannt strecken sie sich nach dem Opfer
        w += r.roll * (.10 + .30 * u * u) * (1 - .8 * straff) - .055 * straff * (1 + u) + .035 * Math.sin(T * 1.1 + r.p + j * .5) + welk * .16 * r.s;
        const qx = px + Math.sin(w) * l, qy = py - Math.cos(w) * l * (1 - .3 * welk), q = KQ / 2, a = Math.atan2(qy - py, qx - px), C = Math.cos(a) * dick * q, S = Math.sin(a) * dick * q;
        g.globalAlpha = k * (1 - klemm(welk * 1.5 - u)); g.setTransform(C, S, -S, C, HB.x * KQ + (px + qx) / 2 * q, HB.y * KQ + (py + qy) / 2 * q); g.drawImage(rankenbild[(i + j) % 3]!, -HB.x, -HB.y); px = qx; py = qy;
      }
    }
    st.r.heroPic(KRANZBILD, c);
  }
  ding(st, KRANZBILD, x, y, sy - 6, 2 * m, 0, al, .55 + .45 * straff); const S = st.r.sprites.at(-1)!; if (S.f === String(KRANZBILD)) S.rim = TIEF.map(v => v * (.05 + .13 * straff)) as [number, number, number]; // der Rand liegt auch über dem Stuhl, deshalb schwach
}

// ---------- Figur ----------
let laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', augen: P2[] = [];
let art = 1, laune = 0;
bewegt('fee', {
  treff: () => [{ bis: .12, p: DP.treffA }, { bis: .34, p: DP.treffA, sq: .985 }],
  stirbt: (st, a) => {
    spiele(st, a, [{ bis: .16, p: DP.treffA }, { bis: .72, p: DP.matt }, { bis: 1.45, p: DP.steht }, { bis: 9, p: DP.bricht }]);
    // Sie steht zum ersten Mal auf, dann zerfällt der Stuhl hinter ihr, und der Teller bricht
    st.after(1.42, () => { const [x, y] = a.at(0), X = x + 95; sfx.blaetter(); st.shake(6); N.staub(st, X, y, { r: 260, al: .8, dur: 1.5, farbe: STAUB, k: 1.2 }); N.rauch(st, X, y - 170, { r: 170, weit: 110, n: 5, al: .7, dur: 1.2, farbe: STAUB, steig: -30 }); for (let i = 0; i < 3; i++) N.splitter(st, X, y - 90 - 120 * i, y, 16, { stoff: 'holz', r: [5, 17], kraft: .5, k: 1.1 }); blaetterfall(st, X, y, 420, 200, 22, .8); });
    zerfaellt(st, a, { stoff: 'sand', pal: [[1, .92, .74], [1, .56, .30], [.46, .08, .10]], ab: 1.9, dur: 2.3, zieht: [-.3, -.95], wind: [-96, -70], schwer: 50, hell: 1.7, eigen: .5, n: 760 });
  }, geht: 4.4, augenAus: 2.3,
});
/** Alle 1/12 Sekunde ein neues Blatt. Besiegt steht sie zum ersten Mal auf und vergeht zu Blütenblättern. */
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), q = c?.n === 'a' ? t - c.t0 : -1, tot = a.dead ? t - a.dead : 0, stellt = !!c && q >= 0 && q < c.hit + c.hold + c.back * .6, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen, flucht = t < s.fluchBis;
  const J = jetzt(st, a), da = J?.sicht ?? 1, b = J?.key ?? String(Math.floor(t * (stellt || a.dead ? 24 : 12)) * 8 + (a.dead ? 5 : matt ? 1 : flucht ? 2 : stellt ? 3 : zuckt ? 4 : 0)); if (b !== blatt) {
    blatt = b; if (t > laune + 11) laune = t; const P = a.dead ? DP.steht : matt ? DP.matt : flucht ? DP.verflucht : stellt ? DP.stell : zuckt ? DP.zuck : !st.calm && t - laune > 7.4 && t - laune < 9.4 ? DP.spiegelt : DP.ruhe;
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB) : F.male(P, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB)); augen = F.augen();
  }
  if (a.dead && !s.fort) { s.fort = true; st.after(2.2, () => { const [u, v] = a.at(0); blaetterfall(st, u, v, 330 * a.scale, 190, 44, .78); N.staub(st, u, v, { r: 260, al: .45, farbe: STAUB }); }); }
  const weg = klemm((tot - 2.0) / 1.9), m = a.scale * (J?.gross ?? 1), puls = st.calm ? 1 : .86 + .14 * Math.sin(t * 1.9);
  if (!matt && !weg) for (const [u, v] of augen) { st.r.add.glow(x + u * m, y + v * m, 10, [1, .42, .10], .6 * puls, .45); st.r.add.glow(x + u * m, y + v * m, 3, [1, .84, .60], 1.4 * puls, .7); }
  kranz(st, a, x, y, sy, m, a.al * born * (1 - weg), a.dead ? klemm((tot - .5) / 1.8) : matt ? .28 : 0, flucht ? 1 : J && !zuckt && [DP.heb, DP.kipp, DP.offen, DP.zu, DP.verflucht, DP.wirft].includes(J.s.p as never) ? 1 : 0);
  st.r.lights.push({ x: x - 60, y: y - 190, r: 470, s: .34 * born * (1 - weg), c: ABEND });
  ding(st, FIGUR, x, y, sy, m, a.dead ? 0 : o.rot * .4, a.al * born * da, Math.max(o.hi, .5), 1 + (o.sq - 1) * .4); const S = st.r.sprites.at(-1)!; if (S.f === String(FIGUR)) Object.assign(S, { wh: o.wh, tint: o.tint, rim: TIEF, aura: a.dead ? .72 * nachglut(st, a) : matt ? .1 : .72 + (flucht ? .4 : 0), auraM: AURA });
  if (!a.dead) schlafende(st, a, born);
}

const brust = (z: Actor): P2 => z.at(z.size * .5);
/** Teller `wert` ist gedeckt, `ihr`: von ihr. Beim Aufholen mehrerer nacheinander. */
function decke(st: Stage, wert: number, ihr: boolean, d = 0): void {
  const G = st.world.gedeck; if (G.leer > 0) { G.du = []; G.sie = []; G.leer = -9; }
  for (let k = 0; G.du.length + G.sie.length < Math.min(wert, B.fee.teller); k++) (ihr ? G.sie : G.du).push(st.t + d + k * .09);
}
export const DREIZEHN_BILD: Chefbild = {
  look: { sprite: 'fee', size: 5.2, scale: 1.46, shadow: 150 }, platz: id => id === 'fee' ? [8.6, .7] : undefined, intro: INTRO_FEE,
  lade: st => { toeneLaden('fee'); return laedt ??= (async () => { figur = await new Blattfigur('fee').lade(); await dinge(st); st.maler.set('fee', (a, x, y, sy, o, _die, born) => male(st, a, x, y, sy, o, born)); })(); },
  aufbau(f) { toeneLaden('fee'); blatt = ''; stufe = [-1, -1]; f.st.world.gedeck = { du: [], sie: [], leer: -9 }; laune = f.st.t; art = 1; antreten(f.st, 'fee'); for (const c of f.c.cards) void karte(c); },
  hit: .5, abschied: 4.9,
  /** Zwei Angriffe im Wechsel: Sie schließt die Hand, und die Knospe schließt sich um das Opfer. Oder sie kippt den Teller aus, und Ranken laufen über die Tafel. */
  schlag(f, A, ziel, hit) {
    const st = f.st, voll = st.tempo < 4 && !st.calm; art = voll ? 1 - art : 0; sfx.ranken(hit / st.tempo);
    if (art) { spiele(st, A, takte([{ bis: .09, p: DP.l1 }, { bis: .16, p: DP.heb }, { bis: .24, p: DP.kipp, wisch: true, gross: 1.05 }, { bis: .62, p: DP.kipp, gross: 1.05 }, { bis: .94, p: DP.l2, gross: 1.04 }, { bis: 1.25, p: DP.schaut }], hit)); const h = A.at(0), m = A.scale; ranken(st, [h[0] - 100 * m, h[1] - 210 * m], ziel, hit); }
    else {
      spiele(st, A, takte([{ bis: .18, p: DP.l1, gross: 1.02 }, { bis: .40, p: DP.offen }, { bis: .50, p: DP.zu, wisch: true, gross: 1.05 }, { bis: .72, p: DP.zu, gross: 1.05 }, { bis: 1.0, p: DP.l2, gross: 1.04 }, { bis: 1.2, p: DP.zieht }], hit)); rose(st, ziel, hit);
      st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, ABEND, 'rose', 2.9); });
    }
  },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), w = s.wert ?? 0;
    if (s.was === 'teller' || s.was === 'gedeck') st.after(vor, () => {
      const ihr = s.was === 'gedeck', G = st.world.gedeck, vorher = G.leer > 0 ? 0 : G.du.length + G.sie.length; decke(st, w, ihr); const n = Math.max(1, w - vorher), i = ihr ? 13 - G.sie.length : G.du.length - 1, p = st.world.teller(klemm(i, 0, 12)); for (let k = 0; k < Math.min(ihr ? n : 1, 4); k++) sfx.teller(ihr, k * .09 / st.tempo);
      N.funken(st, p[0], p[1] - 10, 4 + 2 * n, { pal: GLUT, boden: p[1], tempo: [50, 260], k: .5 }); st.licht(p[0], p[1], 300, ihr ? TIEF : ABEND, .5, .5);
      if (w >= B.fee.teller - 4 && w < B.fee.teller) f.ui.pop([p[0], p[1] - 46], w === 12 ? 'noch einer' : `noch ${B.fee.teller - w}`, { name: '', icon: '', col: ihr ? '#e0643a' : '#ffb163' }, false);
      if (w >= B.fee.teller) { sfx.dreizehnter(); st.licht(p[0], p[1] - 20, 900, ABEND, 1.3, 1.2); st.welle(p[0], p[1], 520, 7, .7); N.glut(st, p[0], p[1] - 14, 16, { pal: GLUT, steig: 130 }); }
    });
    if (s.was === 'fluch') {
      const K = s.karten ?? []; S.fluchBis = st.t + vor + .8;
      spiele(st, A, [{ bis: vor * .6, p: DP.heb }, { bis: vor * .6 + .07, p: DP.fluch, wisch: true }, { bis: vor + .9, p: DP.verflucht, gross: 1.03 }]);
      if (w) {
        const id = K.at(-1)!, platz = Array.from({ length: PLAETZE }, (_, p) => p).find(p => !S.karten.some(k => k.platz === p)) ?? 0, c = karten.get(id), zur = .62, da = st.t + vor + .55 + zur; if (c) st.r.heroPic(KARTE + platz, c); S.karten.push({ id, platz, da });
        // Die Karte steigt aus der Brust, Dornen schließen sich darum, dann steht sie auf der Tafel
        st.run(vor + .55 + zur, q => { const a = brust(st.hero), oben: P2 = [a[0] + 240, a[1] - 40], g = weich(klemm(q / (vor * .72))), n = S.karten.findIndex(k => k.platz === platz), e = stelle(Math.max(0, n), S.karten.length), k = weich(klemm((q - vor - .55) / zur)), v = mix(mix(a, oben, g), e, k), zu = klemm((q - vor * .7) / (vor * .3)); zeige(st, platz, [v[0], v[1] - 70 * Math.sin(k * Math.PI)], (.3 + 1.6 * g) * (1 - k) + KM * k, .05 * k * (n % 2 ? 1 : -1), 1.2e4, klemm(q / .15), zu, 1 - zu); st.r.lights.push({ x: v[0], y: v[1], r: 420, s: .5, c: ABEND }); });
        st.dimTo = Math.max(st.dimTo, .45); st.after(vor + .5, () => { st.dimTo = 0; });
        sfx.schlaeft(vor / st.tempo); st.after(vor, () => { const a = brust(st.hero), p: P2 = [a[0] + 240, a[1] - 40], b = st.hero.at(0)[1]; st.welle(p[0], p[1], 340, 6, .5); N.splitter(st, p[0], p[1], b, 9, { stoff: 'holz', r: [3, 9], kraft: .6 }); N.staub(st, p[0], p[1] + 60, { r: 120, al: .4, farbe: STAUB, k: .7 }); st.licht(p[0], p[1], 620, TIEF, 1, .7); });
        f.ui.banner(`„${CARDS[id].name}“ schläft ein`, 'Deck den nächsten dreizehnten Teller, dann wacht sie auf.');
      } else { spiele(st, A, [{ bis: vor * .6, p: DP.heb }, { bis: vor, p: DP.wirft, zittert: .5 }, { bis: vor + .9, p: DP.verflucht, wisch: true, gross: 1.04 }]); st.after(vor, () => { const [x, y] = A.at(2.4); st.licht(x, y, 900, TIEF, 1.4, 1.1); N.glut(st, x, y + 60, 30, { pal: GLUT, steig: 160 }); st.shake(5); }); f.ui.banner('Der Fluch macht sie zorniger', 'Es schlafen schon genug Karten, dafür schlägt sie jetzt härter zu.'); }
    }
    if (s.was === 'rueckfall') st.after(vor, () => {
      const alt = S.karten.map((k, i) => ({ ...k, p: stelle(i, S.karten.length) })), [x, y] = A.at(2.2); S.karten = []; S.fluchBis = -1; A.benommen = st.t + B.fee.baff * WAIT; A.clip = null; sfx.wacht();
      if (st.darfBlitzen()) st.flash(x, y, 260, ABEND, 1.2, .36, 1.6); st.halt(.09); st.welle(x, y, 520, 9, .5); st.flinch(A, 1.4); st.shake(9); st.licht(x, y, 1000, ABEND, 1.5, 1.1); blaetterfall(st, x, A.at(0)[1], 330, 260, 18);
      alt.forEach((k, i) => {
        const b = w2s(0, TAFEL.y - .5)[1]; N.splitter(st, k.p[0], k.p[1], b + 40, 14, { stoff: 'holz', r: [4, 13], kraft: .9 }); N.glut(st, k.p[0], k.p[1], 12, { pal: GLUT, steig: 120 }); st.licht(k.p[0], k.p[1], 520, ABEND, 1, .6);
        st.run(.34 + .52 + .1 * i, q => { const u = weich(klemm((q - .3 - .1 * i) / .54)), z = brust(st.hero), v = mix(k.p, z, u); zeige(st, k.platz, [v[0], v[1] - 90 * Math.sin(u * Math.PI)], KM * (1 + .35 * aus(klemm(q / .25))) * (1 - .55 * u), -.3 * Math.sin(u * Math.PI), 1.2e4, 1 - klemm((u - .85) / .15), 0, 1); st.r.add.glow(v[0], v[1], 80, ABEND, .4 * (1 - u)); });
      });
      f.ui.banner('Der Fluch fällt auf sie zurück', w ? `${w === 1 ? 'Deine Karte ist wach und zündet' : `${w} Karten sind wach und zünden`} sofort. Sie ist benommen, jetzt trifft alles härter.` : 'Sie ist benommen, jetzt trifft alles härter.');
    });
    if (s.was === 'abraeumen') { // Sie reißt den letzten Teller hoch und schleudert ihn auf die Tafel
      if (!A.dead && !st.calm && !((A.benommen ?? 0) > st.t)) { spiele(st, A, [{ bis: vor * .7, p: DP.heb }, { bis: vor, p: DP.wirft, gross: 1.03 }, { bis: vor + .5, p: DP.kipp, wisch: true, gross: 1.04 }]); st.after(vor + .16, () => { const [x, y] = st.world.teller(9); N.splitter(st, x, y - 6, y + 30, 14, { stoff: 'blech', kraft: .8, r: [3, 10] }); N.staub(st, x, y, { r: 90, al: .4, farbe: STAUB, k: .7 }); st.licht(x, y - 20, 460, ABEND, .8, .4); st.shake(5); }); } // TON: Zinnteller scheppern
      st.after(vor, () => { st.world.gedeck.leer = st.t; });
    }
  },
};
