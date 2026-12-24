/** Der Sandmann im Kampf: Er hockt auf dem Dach, Sand rieselt aus seinen Ärmeln, gestohlene Augen leuchten im Sack auf seinem Rücken in der Farbe ihrer Besitzer. Sein Angriff ist das Blinzeln (`lid.ts`): Das Bild schließt sich wie ein Lid, danach sitzt er schon vor dem Opfer. Figur in `sandmann3d.ts`, Regeln in `src/core/chef/sandmann.ts`. */
import { antreten, bewegt, bis, jetzt, maleSatz, takte, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { B, TROOPS } from '../../core/data.ts';
import type { TroopId } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx, toeneLaden } from '../audio.ts';
import { augenart, irisAus } from '../auge.ts';
import type { Augenart } from '../auge.ts';
import type { Fight } from '../fight.ts';
import { HB } from '../gl.ts';
import { INTRO_SANDMANN, irisbild, sandGegner } from '../intro_sandmann.ts';
import { rauch, staub } from '../natur.ts';
import { S_POSEN, Sandmann3D } from '../sandmann3d.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number]; type V3 = [number, number, number]; type Wer = 'main' | TroopId;
const SAND: Pal = [[1, .90, .68], [.80, .62, .36], [.34, .25, .14]], KORN: V3[] = [[.56, .47, .32], [.42, .33, .21], [.31, .24, .14], [.22, .165, .10]], TUCHSAND: V3 = [.62, .49, .31], DUNST: V3 = [.46, .37, .24];
/** Aura als Matrix: aus dem Lila der anderen wird stumpfes Sandgrau, er hat keine eigene Lichtfarbe. */ const AURA = [0, 0, .30, 0, 0, .275, 0, 0, .23];
/** Bildplätze: die Figur, und je gestohlenes Auge eine Kugel. */ const FIGUR = HB.n + 2, KUGEL = HB.n + 55;
/** Augenfarbe der Truppen, damit man im Sack sieht, wem ein Auge gehört. */
const FARBE: Record<TroopId, string> = { egel: '#ff3b3b', priesterin: '#5cb4ff', knecht: '#ff9a2e', kroete: '#38e0c4', wolf: '#ffd84a', irrlicht: '#7dffb0' };
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); }, zahl = (h: string): V3 => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as V3, hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Ein Auge im Sack: `da` ab wann es dort liegt. `platz`: Bildplatz der Kugel. */
interface Beute { wer: Wer; da: number; platz: number; iris: HTMLCanvasElement; f: V3 }
interface Stand { sack: Beute[]; sand: P2[]; augen: P2[]; orte: P2[]; riss: number; zuletzt: number; f: Fight | null; fort: boolean }
const S: Stand = { sack: [], sand: [], augen: [], orte: [], riss: -9, zuletzt: -9, f: null, fort: false }; let figur: Sandmann3D | null = null, laedt: Promise<void> | null = null, blatt = '', held: Augenart | null = null, helf: V3 = [255, 200, 90];
const kopf = (a: Actor): P2 => a.at(a.size * (a.key === 'main' ? .93 : .74)), brust = (a: Actor): P2 => a.at(a.size * .52);

// ---------- Augen ----------
/** Die Leuchtfarbe eines Auges: der Mittelwert der unteren, hellen Hälfte seiner Iris. */
function leuchtet(art: Augenart): V3 {
  const b = irisbild(art, false), n = b.width, d = b.getContext('2d')!.getImageData(0, n / 2, n, n / 2).data, c: V3 = [0, 0, 0]; let w = 0;
  for (let i = 0; i < d.length; i += 16) { const [r, g, u, a] = [d[i]!, d[i + 1]!, d[i + 2]!, d[i + 3]!], hell = Math.max(r, g, u), k = a > 200 ? (hell - Math.min(r, g, u)) * hell : 0; c[0] += r * k; c[1] += g * k; c[2] += u * k; w += k; }
  const m = Math.max(...c); return w && m ? c.map(v => v / m * 255) as V3 : [255, 200, 90];
}
const irisse = new Map<string, HTMLCanvasElement>();
function irisVon(wer: Wer): { iris: HTMLCanvasElement; f: V3 } {
  if (wer === 'main') return { iris: irisbild(sandGegner(), false), f: helf };
  let i = irisse.get(wer); if (!i) irisse.set(wer, i = irisbild(augenart({ iris: irisAus(FARBE[wer]), pupille: wer === 'kroete' ? 'oval' : 'rund' } as Partial<Augenart>), false)); return { iris: i, f: zahl(FARBE[wer]) };
}
/** Die Kugel zum Fliegen: feuchtes Weiß, die Iris nach vorn. */
function kugelbild(b: Beute): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = HB.w; c.height = HB.h; const g = c.getContext('2d')!, R = 74; g.translate(HB.x, HB.y); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip();
  const w = g.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R); w.addColorStop(0, '#fbf8f2'); w.addColorStop(.62, '#d3cbc6'); w.addColorStop(1, '#4d4148'); g.fillStyle = w; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.strokeStyle = 'rgba(150,44,44,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const a = i * .7, r = R * (.62 + .1 * hash(i)); g.beginPath(); g.moveTo(Math.cos(a) * R, Math.sin(a) * R); g.quadraticCurveTo(Math.cos(a + .12) * R * .84, Math.sin(a + .12) * R * .84, Math.cos(a + .05) * r, Math.sin(a + .05) * r); g.stroke(); }
  g.drawImage(b.iris, -R * .93, -R * .93, R * 1.86, R * 1.86); g.lineWidth = 5; g.strokeStyle = 'rgba(8,8,14,.9)'; g.beginPath(); g.arc(0, 0, R - 2, 0, 7); g.stroke(); return c;
}
const kugel = (st: Stage, b: Beute, p: P2, m: number, rot: number): void => { const f = b.f.map(x => x / 255) as V3; st.r.sprites.push({ atlas: 'hero', f: String(KUGEL + b.platz), x: p[0], y: p[1], z: 1.2e4, rot, sq: 1, scale: m, flip: 1, al: 1, hi: 1, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: f, left: false, ghost: 0 }); st.r.add.glow(p[0], p[1], 78 * m / .3, f, .42); st.r.lights.push({ x: p[0], y: p[1], r: 300, s: .55, c: f }); };
/** Ein Auge fliegt im Bogen, Sand zieht hinterher. */
function flieg(st: Stage, b: Beute, von: () => P2, nach: () => P2, dur: number, delay: number, hoch: number): void {
  const A: { v: P2 | null } = { v: null }; st.run(dur, (q, u) => {
    const a = A.v ??= von(), z = nach(), e = weich(u), p: P2 = [a[0] + (z[0] - a[0]) * e, a[1] + (z[1] - a[1]) * e - hoch * Math.sin(Math.PI * e)]; kugel(st, b, p, .30 * (1 + .35 * Math.sin(Math.PI * u)) * klemm(q * 9, 0, 1), (z[0] > a[0] ? 1 : -1) * 5 * e);
    for (let i = 0; i < 16; i++) { const k = i / 16 * .30, w = weich(klemm(u - k * (.4 + .6 * hash(i)))), x = a[0] + (z[0] - a[0]) * w + 34 * (hash(i + 7) - .5), y = a[1] + (z[1] - a[1]) * w - hoch * Math.sin(Math.PI * w) + 34 * (hash(i + 19) - .5) + 60 * k; korn(st, x, y, 2 + 2 * hash(i), i, .8 * (1 - i / 16)); }
  }, delay);
}

// ---------- Sand ----------
const korn = (st: Stage, x: number, y: number, r: number, i: number, al: number, lang = 0, winkel = Math.PI / 2): void => { const c = KORN[i & 3]!, h = .42 + .58 * (1 - st.r.dim * .4), f: V3 = [c[0] * h, c[1] * h, c[2] * h], u = Math.cos(winkel) * (r + lang) * .5, v = Math.sin(winkel) * (r + lang) * .5; st.r.front.seg(K.SHARD, x - u, y - v, x + u, y + v, r, r * .7, f, f, f, al); };
/** Feiner Sandstrahl, der von (x, y) bis zum Boden rieselt. Je Bild aufrufen. */
function riesel(st: Stage, x: number, y: number, boden: number, k: number, s: number): void {
  const H = boden - y; if (H < 8) return; const n = Math.ceil(130 * k * (st.calm ? .5 : 1)), fall = Math.sqrt(2 * H / 900);
  for (let i = 0; i < n; i++) { const z = hash(i * 3.1 + s), t = (st.t * (1 / fall) * (.8 + .3 * z) + hash(i * 7.7 + s)) % 1, yy = y + H * t * t, b = 2 + 8 * t + 7 * t * z * z; korn(st, x + (hash(i + s * 5) - .5) * 2 * b + 3 * Math.sin(st.t * 1.1 + s) * t, yy, .9 + 1.1 * z * z, i, (.5 + .4 * hash(i * 2.9)) * klemm(t * 9), 5 * t); }
}
/** Sandkörner platzen auseinander und fallen. */
function guss(st: Stage, x: number, y: number, boden: number, n: number, v: number, winkel: [number, number], delay = 0, gr = 1, breit = 26): void {
  const s = Math.random() * 99, P = Array.from({ length: Math.round(n * 3.4 * (st.calm ? .5 : 1)) }, (_, i) => { const a = winkel[0] + (winkel[1] - winkel[0]) * hash(i + s), q = v * (.25 + .75 * hash(i * 2.3 + s)); return { u: Math.cos(a) * q, v: Math.sin(a) * q, r: (.8 + 1.7 * hash(i * 5.1 + s) ** 3) * gr, b: boden + 34 * (hash(i * 9.1 + s) - .4), x: x + breit * (hash(i * 4.4 + s) - .5), y: y + breit * .8 * (hash(i * 6.4 + s) - .5) }; });
  st.run(1.5, (q, u) => P.forEach((p, i) => { const l = 1 - Math.exp(-1.6 * q), X = p.x + p.u * l / 1.6, Y = p.y + p.v * l / 1.6 + 620 * q * q, liegt = Y >= p.b, V = p.v * Math.exp(-1.6 * q) + 1240 * q; korn(st, X, liegt ? p.b : Y, p.r, i, .95 * (1 - klemm((u - .6) / .4)), liegt ? 0 : Math.min(6, Math.abs(V) * .006), liegt ? 0 : Math.atan2(V, p.u)); }), delay);
}
/** Die Düne als Bild, einmal gerechnet: Kamm mit Rutschrinnen, Mondlicht von links oben, körnig, unten läuft sie weich aus. */
const DUENE = HB.n + 93, DH = 190; let duene: HTMLCanvasElement | null = null;
function dueneBild(): HTMLCanvasElement {
  if (duene) return duene; const c = duene = document.createElement('canvas'), W = c.width = HB.w, H = c.height = HB.h, g = c.getContext('2d')!, D = g.createImageData(W, H), d = D.data;
  const rau = (x: number, y: number, n: number): number => { const i = Math.floor(x), j = Math.floor(y), a = weich(x - i), b = weich(y - j), q = (u: number, v: number) => hash(u * 57.3 + v * 131.7 + n); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  const kamm = (x: number): number => { const u = (x - HB.x) / 300; return DH * Math.exp(-Math.pow(Math.abs(u) * 2.15, 1.45)) * (1 - klemm((Math.abs(u) - .8) / .2) ** 2) + 5 * (rau(x / 34, 3, 1) - .5) * (1 - Math.abs(u)); };
  for (let x = 0; x < W; x++) { const k = kamm(x), dx = x - HB.x; for (let y = Math.max(0, Math.floor(HB.y - k) - 2); y < HB.y + 26; y++) {
    const fuss = 20 * (1 - (dx / 300) ** 2) * (.6 + .5 * rau(x / 22, 9, 4)), unter = y - HB.y, tief = klemm((y - (HB.y - k)) / Math.max(1, k)), kante = klemm((y - (HB.y - k)) / 2.2) * klemm((fuss - unter) / 12) * klemm(k / 6); if (kante <= 0) continue;
    // Rinnen laufen vom Kamm fächerförmig nach unten
    const w = dx / (30 + (y - HB.y + DH) * .9), rinne = rau(w * 9 + 40, y / 70, 7) - .5, korn = hash(x * 12.9898 + y * 78.233), licht = klemm(.60 - .42 * Math.tanh(dx / 60) + .55 * rinne + .16 * (rau(x / 5, y / 4, 2) - .5) - .22 * tief + .25 * Math.exp(-tief * 9)), hell = (.30 + .85 * licht) * (.80 + .40 * korn) * (korn > .985 ? 1.7 : 1), o = (y * W + x) * 4;
    d[o] = Math.min(255, 158 * hell); d[o + 1] = Math.min(255, 128 * hell); d[o + 2] = Math.min(255, 86 * hell); d[o + 3] = 255 * kante; } }
  g.putImageData(D, 0, 0); return c;
}
/** Seine Sanduhr: Aus dem Nachthimmel rinnt hinter ihm ein dünner Strahl Sand und häuft eine Düne auf, je mehr Augen er hat, desto höher. Ist er benommen oder besiegt, versiegt der Strahl. */
function sanduhr(st: Stage, A: Actor): void {
  const [x0, boden] = A.at(0), x = x0 + 150, y = boden + 6; let h = 0, fluss = 0, zuvor = st.t, phase = 0; st.r.heroPic(DUENE, dueneBild());
  st.run(1e9, () => {
    const dt = klemm(st.t - zuvor, 0, .1); zuvor = st.t; const rinnt = !A.dead && st.t > A.benommen; fluss += ((rinnt ? 1 : 0) - fluss) * Math.min(1, dt * 3); h += ((A.dead ? 0 : 62 + 26 * Math.min(4, S.sack.length)) - h) * Math.min(1, dt * (A.dead ? 1.6 : .7)); if (h < 1) return; phase += dt * (st.calm ? .5 : 1);
    const n = st.calm || st.tempo >= 4 ? .4 : 1, breit = h * 1.35, k = klemm(h / 20), kamm = (u: number) => h * Math.exp(-Math.pow(Math.abs(u * breit / (h / DH * 300)) * 2.15, 1.45));
    const m = h / DH; st.r.sprites.push({ atlas: 'hero', f: String(DUENE), x, y, z: A.at(0)[1] + 2, rot: 0, sq: 1, scale: m, flip: 1, al: k, hi: .55, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 });
    // Der Haufen: Körner bleiben liegen, nur die obersten rutschen
    for (let i = 0, N = Math.round(90 * n); i < N; i++) { const rutscht = fluss > .1, q = rutscht ? (phase * (.35 + .3 * hash(i)) + hash(i * 3.1)) % 1 : 0, u = rutscht ? (i % 2 ? 1 : -1) * q * .95 : 2 * hash(i * 1.7) - 1, v = .25 + .7 * hash(i * 5.3); korn(st, x + u * breit, y - kamm(u) * v + 9 * (hash(i * 7.7) - .3), 1.3 + 2 * hash(i * 2.9) ** 2, i, k * (rutscht ? .95 * (1 - q * .6) : .45 + .5 * v)); }
    // Der Strahl: oben locker, zum Haufen hin schneller und enger
    if (fluss > .03) for (let i = 0, N = Math.round(200 * n); i < N; i++) { const q = (phase * .9 + hash(i * 2.3)) % 1, Y = -20 + (y - h + 20) * q * q; korn(st, x + (hash(i * 9.1) - .5) * (20 - 9 * q) + 5 * Math.sin(phase * .8 + q * 3), Y, 1.5 + 1.5 * hash(i * 4.7), i, .9 * fluss, 5 + 16 * q, Math.PI / 2); }
    st.r.lights.push({ x, y: y - h, r: 260, s: .20 * k, c: DUNST });
  });
}
/** Sand kreist um einen Punkt und zieht sich zusammen. */
function wirbel(st: Stage, p: () => P2, r0: number, r1: number, dur: number, n = 240): void {
  for (let i = 0; i < 3; i++) st.after(dur * i * .25, () => { const [x, y] = p(); rauch(st, x, y + 14, { r: Math.max(46, (r0 + (r1 - r0) * i * .33) * .85), weit: 22, farbe: DUNST, al: .30, dur: dur * .7, steig: 12, n: 2, sanft: true }); });
  st.run(dur, (_, u) => { const [x, y] = p(), k = klemm(u * 6) * klemm((1 - u) * 6); for (let i = 0; i < n * (st.calm ? .5 : 1); i++) { const h = hash(i * 1.7), w = i * 2.4 + u * dur * (5 + 5 * h), r = (r0 + (r1 - r0) * weich(u)) * (.55 + .6 * h), v = Math.sin(w); korn(st, x + Math.cos(w) * r, y + v * r * .36 + (hash(i * 3.3) - .5) * r * 1.1, .9 + 1.6 * hash(i * 8.1) ** 2, i, (.55 + .4 * v) * k, 4, v * .4); } });
}
/** Wem ein Auge fehlt: ein geschlossenes Lid aus Sand über dem Kopf. */
function lidzeichen(st: Stage, a: Actor, b: Beute): void {
  if (a.dead || st.t < b.da - .9) return; const [x, y0] = kopf(a), y = y0 - (a.key === 'main' ? 62 : 46), k = klemm((st.t - b.da + .9) * 3), f = b.f.map(v => v / 255) as V3, R = 24; let vor: P2 | null = null;
  for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1, p: P2 = [x + u * R, y + 9 * (1 - u * u)]; if (vor) st.r.front.seg(K.LINE, ...vor, ...p, 3, 2, SAND[0]!, SAND[1]!, SAND[2]!, .95 * k); vor = p; if (i % 2 === 1) st.r.front.seg(K.LINE, ...p, p[0] + u * 7, p[1] + 10 - 3 * Math.abs(u), 2.2, 2, SAND[0]!, SAND[1]!, SAND[2]!, .9 * k); }
  st.r.add.glow(x, y + 6, 40, f, .22 * k); for (let i = 0; i < 9; i++) { const t = (st.t * .7 + hash(i)) % 1; korn(st, x + (hash(i * 3) - .5) * 2 * R, y + 12 + 58 * t * t, 1.7, i, .7 * (1 - t) * k, 5 * t); }
}

// ---------- Figur ----------
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; if (held !== sandGegner()) { held = sandGegner(); helf = leuchtet(held); F.auge(held); } const t = st.t, c = a.clip, q = c?.n === 'a' ? t - c.t0 : -1, greift = !!c && q >= 0 && q < c.hit + c.hold + c.back * .5, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, n = S.sack.filter(b => t > b.da).length;
  const J = jetzt(st, a), da = J?.sicht ?? 1, b = J?.key ?? String(Math.floor(t * (greift ? 24 : 12)) * 8 + (matt ? 1 : greift ? 3 : zuckt ? 4 : 0)); if (b !== blatt) {
    blatt = b; const w = Math.sin(t * 1.2), U = (t + 4) % 11.5, R = !st.calm && U < 1.5 ? U < .12 ? S_POSEN.hats : { ...S_POSEN.kichert, h: [0, -.55 + .035 * (Math.floor(U * 9) % 2), -.08] as typeof P_RUHE.h } : !st.calm && U > 5.6 && U < 6.7 ? S_POSEN.kramt : Math.floor(t / 7) % 2 ? S_POSEN.lauer : S_POSEN.ruhe; F.miene = matt && !J ? 'blind' : zuckt ? 'schmerz' : greift || n > 1 ? 'gier' : 'ruhig';
    F.voll += ((a.dead ? -1.4 : .12 + .26 * Math.min(3, n)) - F.voll) * .16; const leer = t < S.riss ? 0 : t < a.benommen || a.dead && t > a.dead + .12 ? 1 : 0; F.leer += (leer - F.leer) * (leer ? .4 : .08); F.drin = S.sack.map(e => ({ iris: e.iris, f: e.f, auf: klemm((t - e.da) * 5) }));
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB) : F.male(matt ? S_POSEN.matt : greift ? S_POSEN.greif : zuckt ? S_POSEN.zuck : { ...R, cr: [R.cr[0] + 1.6 * w, R.cr[1], R.cr[2]] as typeof R.cr, kr: [R.kr[0], R.kr[1] + 5 * Math.sin(t * .5), R.kr[2] + 3 * Math.sin(t * .8)] as typeof R.kr }, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB, (t + 1.3) % 6.3 < .11 ? 1 : 0));
    S.sand = F.sand(); S.augen = F.augen(); S.orte = F.sackorte().map(p => [p[0], p[1]] as P2);
  }
  const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * a.al * da, L: V3 = [.66, .60, .48], hf = helf.map(v => v / 255) as V3;
  if (a.geht) die = 0;
  if (!a.dead && k > .3) {
    if (!matt) { const [[u, v], [u2, v2]] = S.augen as [P2, P2]; st.r.add.glow(x + u * m, y + v * m, 13, hf, .75 * k, .5); st.r.add.glow(x + u * m, y + v * m, 3.2, [1, .97, .90], 1.3 * k, .7); st.r.add.glow(x + u2 * m, y + v2 * m, 6, [.70, .76, .78], .28 * k, .5); }
    S.sack.forEach((e, i) => { const p = S.orte[i], h = klemm((t - e.da) * 3) * k; if (p && h > 0) { const f = e.f.map(v => v / 255) as V3, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * 2.1 + i * 2); st.r.add.glow(x + p[0] * m, y + p[1] * m, 46, f, .34 * h * puls); st.r.lights.push({ x: x + p[0] * m, y: y + p[1] * m - 20, r: 330, s: .30 * h * puls, c: f }); } });
    S.sand.forEach(([u, v], i) => riesel(st, x + u * m, y + v * m, sy + 8 + 10 * i, matt ? .25 : (i ? .55 : 1) * k, 3 + 8 * i));
  }
  st.r.lights.push({ x, y: y - 150, r: 420, s: .34 * k, c: L }); st.r.add.glow(x, y + 4, 170, L, .10 * k, .16);
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead ? 0 : o.rot, sq: o.sq, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh, die: a.geht ? 0 : die, tint: o.tint, rim: [.80, .72, .56], left: false, ghost: 0, aura: a.dead ? 0 : matt ? .15 : .34 + .13 * n + (st.calm ? 0 : .03 * Math.sin(t * 2)), auraM: AURA });
  if (S.f) for (const e of S.sack) { const w = st.actors.get(e.wer) ?? (e.wer === 'main' ? st.hero : null); if (w && !a.dead) lidzeichen(st, w, e); }
}
/** Besiegt zerfällt er zu Sand, die übrigen Augen fliegen nach Hause. */
function zerfall(st: Stage, a: Actor): void {
  const [x, y] = a.at(0); heim(st, a, S.sack, 0, .7); S.sack = []; for (let i = 0; i < 6; i++) { const d = .10 + .13 * (5 - i); guss(st, x + 24, y - 24 - 44 * i, y, 74, 60, [-3.1, 0], d, 1, 170); st.after(d, () => rauch(st, x + 24, y - 24 - 44 * i, { r: 105, weit: 40, farbe: DUNST, al: .5, dur: 1.3, steig: -34, n: 3 })); }
  staub(st, x, y, { r: 230, farbe: TUCHSAND, al: .6, dur: 2.2, delay: .35 }); staub(st, x, y - 90, { r: 170, farbe: TUCHSAND, al: .4, dur: 1.8, delay: .1 });
}

// ---------- Abläufe ----------
const sackmund = (a: Actor): P2 => { const [x, y] = a.at(0), p = S.orte[0] ?? [60, -190]; return [x + p[0] * a.scale, y + p[1] * a.scale]; };
const wer = (st: Stage, w: Wer): Actor | null => w === 'main' ? st.hero : st.actors.get(w) ?? null;
function heim(st: Stage, A: Actor, L: Beute[], delay: number, dur: number): void { L.forEach((b, i) => { const z = wer(st, b.wer); if (!z || z.dead) return; const d = delay + .07 * i; flieg(st, b, () => sackmund(A), () => kopf(z), dur, d, 170 + 50 * i); st.after(d + dur, () => { const p = kopf(z), f = b.f.map(v => v / 255) as V3; st.flash(p[0], p[1], 90, f, 1.1, .35, 1); st.sparks(p[0], p[1], 12, [[1, 1, 1], f, f.map(v => v * .4) as V3], { sp: [60, 420] }); }); }); }
/** Er zerfällt an einer Stelle zu Sand und setzt sich an einer anderen wieder zusammen. */
const rutsch = (st: Stage, x: number, y: number): void => { staub(st, x, y, { r: 150, farbe: TUCHSAND, al: .6, dur: 1.1 }); for (let i = 0; i < 6; i++) { guss(st, x + 70 * (hash(i + 3) - .4), y - 30 - 44 * i, y, 34, 70, [-3.1, 0], .015 * (6 - i), 1, 130); if (i % 2) rauch(st, x + 20, y - 40 - 40 * i, { r: 95, weit: 30, farbe: DUNST, al: .42, dur: .8, steig: -30, n: 2 }); } };

const P_RUHE = S_POSEN.ruhe;
/** Getroffen: Der Kopf fliegt weg, dann krümmt er sich um seinen Sack. Besiegt: Der Sack reißt, er sucht seinen Sand zusammen, hebt eine Handvoll, und mit ihr zerrinnt er selbst. */
bewegt('sandmann', {
  geht: 3.2, blass: 2.0, augenAus: 1.9,
  treff: () => [{ bis: .12, p: S_POSEN.treff1, miene: 'schmerz', sq: 1.06, zittert: .8 }, { bis: .32, p: S_POSEN.treff2, miene: 'schmerz', sq: .94 }],
  stirbt(st, a) {
    zeige(st, a, [{ bis: .22, p: S_POSEN.treff1, miene: 'schmerz', zittert: 1.6 }, { bis: 1.05, p: S_POSEN.sucht, miene: 'blind', sq: .92 }, { bis: 9, p: S_POSEN.hebt, miene: 'ruhig' }]);
    const p = sackmund(a), b = a.at(0)[1]; guss(st, p[0], p[1], b, 120, 760, [-3.0, -.15], .06, 1.2); st.after(.06, () => { rauch(st, p[0], p[1], { r: 130, weit: 80, farbe: DUNST, al: .6, dur: 1.4, steig: -26, n: 4 }); st.licht(p[0], p[1], 620, [.86, .70, .42], 1.3, .8); st.shake(9); }); staub(st, p[0], b, { r: 230, farbe: TUCHSAND, al: .5, dur: 1.6, delay: .25 });
    const hand = (): P2 => { const [x, y] = a.at(0), q = figur?.hand() ?? [-30, -120]; return [x + q[0] * a.scale + 8, y + q[1] * a.scale + 4]; }; st.run(1.5, (_, u) => { const [x, y] = hand(); riesel(st, x, y, b + 8, 1 - .6 * u, 40); riesel(st, x + 22, y + 3, b + 12, .8 - .6 * u, 47); }, 1.08);
    st.after(1.75, () => { S.fort = true; zerfall(st, a); });
  },
});
/** Schließt sich das Bild gerade ganz? Dann braucht der Treffer kein Einschlagbild. */ let dunkelt = false;
/** Ist der Sack zuletzt geschwungen worden? */ let sackdran = false;
/** Er reißt den Sack über den Kopf und schlägt ihn in einem Halbkreis vor dem Opfer in den Boden. Beim Aufschlag bricht der Sand heraus. */
function sackhieb(st: Stage, A: Actor, ziel: Actor, hit: number): void {
  const s = hit / .5, P = S_POSEN, W = bis(A, ziel, 3.5, .1), b = ziel.at(0)[1];
  zeige(st, A, takte([{ bis: .20, p: P.weitaus, miene: 'gier', sq: .92 }, { bis: .36, p: P.ueber, miene: 'gier', weg: .62, z: .5, fliegt: true, gross: 1.04 }, { bis: .47, p: P.wuchtet, wisch: true, weg: 1, z: .1, fliegt: true, gross: 1.1 }, { bis: .92, p: P.wuchtet, miene: 'gier', weg: 1, gross: 1.1, sq: .88, zittert: .6 }, { bis: 1.08, p: P.hats, miene: 'ruhig', weg: 1 }, { bis: 1.2, p: P.lauer, miene: 'ruhig', weg: 1, sicht: [1, 0] }, { bis: 1.45, p: P.ruhe, miene: 'ruhig', weg: 0, sicht: [0, 1] }], hit), W, .01);
  // Im Bogen des Sacks hängt eine Schleppe aus Sand
  const mitte = (): P2 => { const [x, y] = st.wo(A.x + W[0], A.y + W[1]); return [x + 30, y - 210]; }; for (let i = 0; i < 6; i++) st.after((.34 + .022 * i) * s, () => { const [x, y] = mitte(), w = -1.2 - i * .36; guss(st, x + 250 * Math.cos(w), y + 230 * Math.sin(w), b, 24, 260, [w + 1.2, w + 2], 0, 1.1, 60); rauch(st, x + 250 * Math.cos(w), y + 230 * Math.sin(w), { r: 90, weit: 34, farbe: DUNST, al: .5, dur: .7, steig: -20, n: 2, sanft: true }); });
  st.after(hit, () => { const x = ziel.at(0)[0] + 40; st.shake(15); guss(st, x, b - 40, b, 190, 980, [-3.1, -.05], 0, 1.3, 120); guss(st, x, b - 90, b, 90, 520, [2.6, 4.2], 0, 1.1, 90); staub(st, x, b, { r: 380, farbe: TUCHSAND, al: .75, dur: 1.9 }); rauch(st, x, b - 60, { r: 150, weit: 170, farbe: DUNST, al: .7, dur: 1.5, steig: 14, n: 5 }); st.licht(x, b - 80, 760, [.90, .72, .42], 1.4, .7); });
  st.after(1.1 * s, () => { sfx.zerrinnt(); const p = st.wo(A.x + W[0], A.y + W[1]); rutsch(st, p[0], p[1]); }); st.after(1.22 * s, () => { const p = A.at(0); staub(st, p[0], p[1], { r: 130, farbe: TUCHSAND, al: .4, dur: .8 }); });
}
export const SAND_BILD: Chefbild = {
  hit: .5, abschied: 2.9,
  look: { sprite: 'sandmann', size: 3.5, scale: 1.4, shadow: 112 }, platz: id => id === 'sandmann' ? [8.6, .2] : undefined, intro: INTRO_SANDMANN,
  lade: st => (toeneLaden('sandmann'), laedt ??= (async () => { const f = new Sandmann3D(); await f.lade(datei('held.glb')); figur = f; held = null; st.maler.set('sandmann', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })()),
  aufbau(f) { toeneLaden('sandmann'); f.st.after(1.2, () => sfx.sand()); blatt = ''; antreten(f.st, 'sandmann'); sackdran = Math.random() < .5; S.sack = []; S.riss = S.zuletzt = -9; S.fort = false; S.f = f; if (figur) { figur.voll = .12; figur.leer = 0; figur.drin = []; } const A = [...f.st.actors.values()].find(a => a.sprite === 'sandmann'); if (A) sanduhr(f.st, A); },
  /** Das Blinzeln. Der Treffer sitzt im Dunkeln, danach hockt er kurz vor dem Opfer und zerrinnt zurück an seinen Platz. */
  schlag(f, A, ziel, hit) {
    const st = f.st, nur = st.tempo >= 4 || st.calm; sackdran = !nur && !sackdran; st.after(hit, () => { const [x, y] = sackdran ? ziel.at(.5) : kopf(ziel); if (sackdran || !dunkelt) bossbild(st, x, y, [.92, .76, .48], 'sand', sackdran ? 1.57 : 0); }); if (sackdran) { sfx.blinzeln(hit / st.tempo); return sackhieb(st, A, ziel, hit); }
    const voll = st.t - S.zuletzt > 5 && st.tempo <= 2.5; if (voll) S.zuletzt = st.t; dunkelt = voll; const vorn = .62, dunkel = voll ? .25 : .12; sfx.blinzeln(hit / st.tempo); st.blinzeln({ zu: Math.max(.16, hit - .10), dunkel, auf: .34, tief: voll ? 1 : .62 });
    const da = hit - .03, weg = hit + dunkel + vorn, dx = ziel.x + 1.5 + ziel.size * .32 - A.x, dy = ziel.y - A.y - .1;
    zeige(st, A, [{ bis: hit - .03, p: S_POSEN.hats, miene: 'gier', sq: .95 }, { bis: hit + dunkel + .30, p: S_POSEN.pflueckt, miene: 'gier', gross: 1.12, zittert: .3 }, { bis: weg - .12, p: S_POSEN.hats, miene: 'gier', gross: 1.08, sq: .96 }, { bis: weg + .12, p: S_POSEN.kichert, miene: 'gier', gross: 1.06 }, { bis: weg + .5, p: S_POSEN.ruhe, miene: 'ruhig' }], [0, 0], .01);
    st.mod(A, weg + .5, (_, q, o) => { if (q >= da && q < weg + .12) { o.x += dx; o.y += dy; o.hi = 1; } }); st.run(weg + .5, q => { A.al = q < weg ? 1 : q < weg + .12 ? 1 - (q - weg) / .12 : klemm((q - weg - .12) / .3); }); st.after(weg + .5, () => { A.al = 1; });
    st.after(hit, () => { const [x, y] = brust(ziel), b = ziel.at(0)[1]; guss(st, x, y, b, 70, 520, [2.3, 4.6]); staub(st, x, b, { r: 170, farbe: TUCHSAND, al: .5, dur: 1.1 }); }); st.after(weg, () => { sfx.zerrinnt(); const [x, y] = [ziel.x + 1.5 + ziel.size * .32, ziel.y - .1]; const p = st.wo(x, y); rutsch(st, p[0], p[1]); }); st.after(weg + .12, () => { const p = A.at(0); staub(st, p[0], p[1], { r: 130, farbe: TUCHSAND, al: .4, dur: .8 }); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, w: Wer = s.wen ?? 'main', name = s.wen ? TROOPS[s.wen].name : '', z = wer(st, w);
    if (s.was === 'augeweg' && z) {
      const platz = [0, 1, 2, 3, 4].find(p => !S.sack.some(b => b.platz === p)) ?? 0, b: Beute = { wer: w, platz, da: st.t + vor + .62, ...irisVon(w) }; st.r.heroPic(KUGEL + platz, kugelbild(b)); S.sack.push(b); zeige(st, A, [{ bis: vor * .45, p: S_POSEN.greif, miene: 'gier', sq: 1.05 }, { bis: vor + .12, p: S_POSEN.pflueckt, miene: 'gier', gross: 1.04 }, { bis: vor + .5, p: S_POSEN.hats, miene: 'gier' }, { bis: vor + .85, p: S_POSEN.kramt, miene: 'gier' }, { bis: vor + 1.5, p: S_POSEN.kichert, miene: 'gier' }]); sfx.auge(vor / st.tempo);
      wirbel(st, () => kopf(z), 130, 34, vor + .12); const h = (): P2 => { const [x, y] = A.at(1.7); return [x - 110, y]; }; for (let i = 0; i < 3; i++) st.run(vor, (_, u) => { const a = h(), k = kopf(z); for (let j = 0; j < 60; j++) { const t = (j / 60 + u * 1.6 + i * .33) % 1; korn(st, a[0] + (k[0] - a[0]) * t, a[1] + (k[1] - a[1]) * t - 70 * Math.sin(Math.PI * t) + 16 * Math.sin(t * 9 + i * 2 + u * 7) + 26 * (hash(j * 3 + i) - .5) * Math.sin(Math.PI * t), .9 + 1.3 * hash(j + i * 31) ** 2, j, .75 * klemm(u * 4) * Math.sin(Math.PI * t), 4, 0); } });
      for (let i = 1; i < 6; i++) st.after(vor * .12 * i, () => { const a = h(), k = kopf(z), t = i / 6; rauch(st, k[0] + (a[0] - k[0]) * t, k[1] + (a[1] - k[1]) * t - 70 * Math.sin(Math.PI * t), { r: 74, weit: 26, farbe: DUNST, al: .24, dur: .9, steig: 0, zieht: 60, n: 2, sanft: true }); });
      flieg(st, b, () => kopf(z), () => sackmund(A), .62, vor, 150); st.after(vor, () => { st.flinch(z, .8, false); const p = kopf(z); guss(st, p[0], p[1], z.at(0)[1], 26, 260, [-2.8, -.3]); f.ui.pop(z.at(z.size + .9), 'Auge weg', { name: '', icon: 'getroffen', col: '#d9b878' }, false); });
      st.after(vor + .62, () => { const p = sackmund(A); guss(st, p[0], p[1], A.at(0)[1], 18, 200, [-2.6, -.6]); f.ui.pop(A.at(5), 'stärker', { name: '', icon: 'schaedel', col: '#d9b878' }, false); }); if (S.sack.length === 1) f.ui.banner(w === 'main' ? 'Er hat dein Auge' : `${name} fehlt ein Auge`, 'Ohne Auge sitzt nur jeder zweite Schlag. Eine starke Kette reißt den Sack auf.');
    }
    if (s.was === 'augeheim') { const b = S.sack.find(e => e.wer === w); if (!b) return; S.sack = S.sack.filter(e => e !== b); st.after(vor * .5, () => heim(st, A, [b], 0, .6)); }
    if (s.was === 'sackriss') {
      const L = S.sack; st.after(vor, () => {
        S.sack = []; const p = sackmund(A), boden = A.at(0)[1]; S.riss = st.t; A.benommen = st.t + B.sandmann.blind * WAIT; A.clip = null; if (st.darfBlitzen()) st.flash(p[0], p[1], 260, SAND[0]!, 1.2, .34, 1.7); st.halt(.10); st.stoss(.04, p[0], p[1]); st.welle(p[0], p[1], 520, 10, .5); st.shake(12); st.flinch(A, 1.8); sfx.sackriss();
        guss(st, p[0], p[1], boden, 170, 900, [-3.0, -.15], 0, 1.25); guss(st, p[0], p[1] + 40, boden, 90, 420, [-2.6, .3], .08, 1.1); staub(st, p[0], p[1] + 20, { r: 260, farbe: TUCHSAND, al: .8, dur: 1.9 }); rauch(st, p[0], p[1] - 10, { r: 150, weit: 90, farbe: DUNST, al: .75, dur: 1.5, steig: -26, n: 5 }); staub(st, p[0] + 20, boden, { r: 300, farbe: TUCHSAND, al: .6, dur: 2, delay: .18 }); heim(st, A, L, .12, .72);
        f.ui.banner('Der Sack reißt auf', `${s.wert === 1 ? 'Das Auge ist' : 'Alle Augen sind'} zurück. Er sieht nichts, jetzt trifft alles härter.`);
      });
    }
    if (s.was === 'sackzu') st.after(vor, () => { A.benommen = 0; const p = sackmund(A); wirbel(st, () => sackmund(A), 120, 20, .5, 160); staub(st, p[0], A.at(0)[1], { r: 130, farbe: TUCHSAND, al: .35, dur: .9 }); });
  },
};
/** Ein Schlag ins Leere: Wo er war, steht nur noch Sand. */
export function daneben(st: Stage, A: Actor): void { const p = brust(A); wirbel(st, () => p, 40, 120, .5, 130); guss(st, p[0], p[1], A.at(0)[1], 26, 260, [-2.9, -.2]); st.mod(A, .5, (u, _, o) => { o.x += 1.0 * Math.sin(Math.PI * weich(u)); }); }
