/** Der Teufel mit den drei goldenen Haaren im Kampf. Sein Zustand steht in seinem Haar: Was glüht, wirkt gerade, was ausgerissen ist, bleibt schwarz, dazu wechselt seine Aura die Farbe (Höllenfeuer rot mit loderndem Kamin, Hochmut golden, Zins umkreist von brennenden Rechnungen).
 *  Sein Angriff ist der Dreizack von unten: Er steht dafür nicht auf. Drei Glutspuren laufen durch den Boden auf das Opfer zu, dort stoßen drei Zinken aus dem Stein. Papier und Bodenglut gehören nur ihm.
 *  Figur: gezeichnete Pose aus dem Bild des Auftraggebers (`TEUFEL_P`), bis die Kampfblätter da sind. Eigene Töne fehlen noch (Ton-KI des Auftraggebers). */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { Blattfigur } from '../bossblatt.ts';
import { TEUFEL_P as P } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_TEUFEL } from '../intro_teufel.ts';
import { feuer, funken, glut, rauch, splitter, staub } from '../natur.ts';
import { antreten, bewegt, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const ROT: Pal = [[1, .88, .66], [1, .26, .05], [.46, .03, .01]], GOLD: Pal = [[1, .97, .80], [1, .74, .22], [.52, .26, .03]];
/** Farben seiner Aura als Matrix wie ROSA in stage.ts: Glutrot, im Hochmut Gold. */ const AURA = [.92, 0, 0, .12, .02, 0, .02, 0, .01], STOLZ = [.95, 0, 0, .58, .06, 0, .10, 0, .02];
/** Bildplätze ab HB.n + 160: Figur und drei Blätter Papier. */ const FIGUR = HB.n + 160, PAPIER = HB.n + 161, BLAETTER = 3;
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x), aus = (x: number) => 1 - (1 - x) ** 3, rnd = (a: number, b: number) => a + (b - a) * Math.random();
const HAARNAMEN = ['haar1', 'haar2', 'haar3'] as const;

// ---------- Rechnungen ----------
/** Drei alte Rechnungen: vergilbtes Papier, Tinte, verkohlter Rand. Ohne Flächen, gilt damit als fotografierter Gegenstand. */
function papier(st: Stage): void {
  for (let i = 0; i < BLAETTER; i++) {
    const c = document.createElement('canvas'); c.width = 260; c.height = 340; const g = c.getContext('2d')!, z = (n: number) => Math.abs(Math.sin(n * 91.7 + i * 47.3) * 43758.5) % 1, R: P2[] = [];
    // Unregelmäßiger, angesengter Umriss, eine Ecke ist weggebrannt
    for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), s = Math.min(1 / Math.abs(u || 1e-6), 1.32 / Math.abs(v || 1e-6)), ecke = Math.max(0, 1 - Math.abs(((a - .75 - i * 2.1) % 6.283 + 9.42) % 6.283 - 3.14) * 2.4); R.push([130 + u * s * 100 * (1 - .05 * z(k) - .34 * ecke), 170 + v * s * 100 * (1 - .04 * z(k + 80) - .30 * ecke)]); }
    const F = new Path2D(); R.forEach(([x, y], k) => k ? F.lineTo(x, y) : F.moveTo(x, y)); F.closePath(); const v = g.createLinearGradient(30, 30, 230, 310); v.addColorStop(0, '#c9b48a'); v.addColorStop(.55, '#a88f62'); v.addColorStop(1, '#7d6440'); g.fillStyle = v; g.fill(F); g.save(); g.clip(F);
    for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${k % 3 ? '70,46,20' : '236,214,170'},${.03 + .05 * z(k + 9)})`; g.beginPath(); g.ellipse(260 * z(k), 340 * z(k + 200), 6 + 36 * z(k + 40), 4 + 22 * z(k + 60), 3 * z(k), 0, 7); g.fill(); }
    // Falz, Überschrift, Zeilen mit Beträgen, dicke Summe
    g.strokeStyle = 'rgba(50,30,12,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 168 + 6 * i); g.lineTo(260, 172 - 4 * i); g.stroke(); g.strokeStyle = 'rgba(28,14,10,.86)'; g.lineCap = 'round';
    const zug = (x: number, y: number, w: number, d: number, s: number) => { g.lineWidth = d; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < w; q += 5) g.lineTo(x + q, y + 4.2 * Math.sin(q * .9 + s) * z(q + s) - 1.5); g.stroke(); };
    zug(70, 74, 120, 4, i); for (let k = 0; k < 8; k++) { zug(56, 104 + k * 19, 60 + 46 * z(k + 3), 1.8, k); zug(180, 104 + k * 19, 26, 2.1, k + 9); } g.lineWidth = 2.4; g.beginPath(); g.moveTo(166, 260); g.lineTo(212, 259); g.stroke(); zug(168, 276, 40, 3.6, 5);
    g.restore(); g.save(); g.clip(F); g.lineJoin = 'round'; for (const [w, f] of [[34, 'rgba(46,22,8,.35)'], [18, 'rgba(24,10,4,.65)'], [7, 'rgba(6,3,2,.95)']] as const) { g.strokeStyle = f; g.lineWidth = w; g.stroke(F); } g.restore(); (c as Zeichnung).gemalt = true; st.r.heroPic(PAPIER + i, c);
  }
}
/** Ein Blatt mittig bei (x, y), `hoch` Punkte groß, `dreh` kippt es um die eigene Achse, am Rand glimmt es. */
function rechnung(st: Stage, i: number, x: number, y: number, hoch: number, dreh: number, rot: number, al: number, brennt = .5): void {
  if (al < .02) return; const s = hoch / 340, w = Math.cos(dreh); st.r.sprites.push({ atlas: 'hero', f: String(PAPIER + i % BLAETTER), x, y, z: 9e3, rot, sq: 1, scale: s * (HB.h / HB.h), flip: Math.abs(w) < .12 ? (w < 0 ? -.12 : .12) : w, al, hi: .5, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [1, .3, .06], left: false, ghost: 0 });
  st.r.add.glow(x + 20 * s * w, y + 60 * s, 34 * s + 9, ROT[1], .30 * al * brennt);
}

// ---------- Figur ----------
/** `glueht`: welches Haar (0 bis 2), sonst -1. `seit`: seit wann. `da`: welche Haare er noch hat. `zorn`: ab wann kahl. `rupf`: wann zuletzt daran gezogen wurde. */
interface Stand { glueht: number; seit: number; da: boolean[]; zorn: number; rupf: number; haar: P2[]; augen: P2[]; hand: P2 }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { glueht: -1, seit: -9, da: [true, true, true], zorn: Infinity, rupf: -9, haar: [[-10, -185], [-8, -200], [8, -198]], augen: [], hand: [12, -110] }); return s; };
const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };
let laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', leinwand: HTMLCanvasElement | null = null;
/** Färbt das Gold der Haare nach ihrem Zustand: matt, glühend oder schwarz (ausgerissen). Nur in kleinen Kästen um die drei Haare. */
function faerbe(c: Zeichnung, s: Stand, S: number): Zeichnung {
  const l = (leinwand ??= document.createElement('canvas')) as Zeichnung; if (l.width !== c.width || l.height !== c.height) { l.width = c.width; l.height = c.height; } const g = l.getContext('2d', { willReadFrequently: true })!; g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over';
  const x0 = Math.min(...s.haar.map(p => p[0])) - 17, x1 = Math.max(...s.haar.map(p => p[0])) + 17, y0 = Math.min(...s.haar.map(p => p[1])) - 16, y1 = Math.max(...s.haar.map(p => p[1])) + 22, X = Math.max(0, Math.floor((x0 + HB.x) * S)), Y = Math.max(0, Math.floor((y0 + HB.y) * S)), w = Math.min(l.width - X, Math.ceil((x1 - x0) * S)), h = Math.min(l.height - Y, Math.ceil((y1 - y0) * S)); if (w > 2 && h > 2) {
    const D = g.getImageData(X, Y, w, h), a = D.data; for (let i = 0; i < a.length; i += 4) {
      const r = a[i]!, u = a[i + 1]!, b = a[i + 2]!, k = klemm((Math.min(r, u * 1.25) - b - 34) / 50); if (!k || !a[i + 3]) continue; const px = (i / 4 % w + X) / S - HB.x, py = (Math.floor(i / 4 / w) + Y) / S - HB.y; let n = 0, d = 1e9; s.haar.forEach((p, j) => { const e = Math.hypot(px - p[0], py - p[1]); if (e < d) { d = e; n = j; } });
      const f = !s.da[n] ? .07 : s.glueht === n ? 1.25 : .46, grau = s.da[n] ? 0 : 1; a[i] = r * (1 - k) + k * Math.min(255, grau ? 16 : r * f); a[i + 1] = u * (1 - k) + k * Math.min(255, grau ? 13 : u * f); a[i + 2] = b * (1 - k) + k * Math.min(255, grau ? 15 : b * f);
    } g.putImageData(D, X, Y); }
  l.gemalt = c.gemalt; l.form = c.form; l.eng = c.eng; return l;
}
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), q = c?.n === 'a' ? t - c.t0 : -1, ende = c ? c.hit + c.hold + c.back : 0, schlaegt = !!c && q >= 0 && q < ende, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, zorn = klemm((t - s.zorn) / .6);
  const J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), S = Math.max(.6, 1.5 * st.r.quality), b = (J?.key ?? String(Math.floor(t * (schlaegt ? 24 : 12)) * 8 + (matt ? 1 : schlaegt ? 2 : zuckt ? 3 : 0))) + s.glueht + s.da; if (b !== blatt) {
    blatt = b; const U = (t + 3) % 11, R = zorn > .5 ? P.zorn : st.calm ? P.ruhe : U < 2.2 ? P.blickt : Math.floor(t * .7) % 2 ? P.atmet : P.ruhe, z = J ? maleSatz(F, J, x, y, 1 / 12, t, S, HB) : F.male(matt ? P.matt : schlaegt ? q < c!.hit * .8 ? P.holt : P.sticht : zuckt ? P.zuck : R, x, y, 1 / 12, t, S, HB);
    s.haar = HAARNAMEN.map((n, i) => F.ort(n, s.haar[i]!)); s.augen = F.augen(); s.hand = F.ort('hand', s.hand); st.r.heroPic(FIGUR, faerbe(z as Zeichnung, s, S));
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, an = klemm((t - s.seit) / .35), stolz = s.glueht === 1 ? an : 0, brennt = s.glueht === 0 ? an : 0, L: V3 = [1, .22 + .36 * stolz, .05 + .08 * stolz], puls = st.calm ? 1 : .88 + .12 * Math.sin(t * 2.4);
  if (wach(st, a)) {
    for (const [u, v] of s.augen) { st.r.add.glow(x + u * m, y + v * m, 10 + 6 * zorn, [1, .16, .04], (matt ? .3 : .6 + .5 * zorn) * puls * born, .5); st.r.add.glow(x + u * m, y + v * m, 2.4, [1, .74, .50], (matt ? .5 : 1.1) * puls * born, .7); }
    if (s.glueht >= 0 && s.da[s.glueht]) { const [u, v] = s.haar[s.glueht]!, X = x + u * m, Y = y + v * m, z = klemm(1 - (t - s.rupf) / .5), f = an * born * (st.calm ? 1 : .9 + .1 * Math.sin(t * 5)); st.r.add.glow(X, Y, 78 + 30 * z, GOLD[1], (.62 + .4 * z) * f, .85); st.r.add.glow(X, Y, 20, GOLD[0], .85 * f); st.r.lights.push({ x: X, y: Y, r: 210, s: (.36 + .5 * z) * f, c: GOLD[1] }); }
  }
  st.r.lights.push({ x, y: y - 120, r: 420, s: (.42 + .22 * zorn + .2 * brennt) * k, c: L });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .74 * nachglut(st, a) : matt ? .3 : .78 + .14 * brennt + .12 * stolz + .30 * zorn + (st.calm ? 0 : .04 * Math.sin(t * 2.2)), auraM: stolz > .5 && !matt ? STOLZ : AURA });
  if (s.glueht === 2 && !a.dead) for (let i = 0; i < 5; i++) { const w = t * (st.calm ? .25 : .7) + i * 1.257, v = Math.sin(w), X = x + 172 * Math.cos(w), Y = y - 150 + 34 * v + 26 * Math.sin(t * .9 + i * 2); rechnung(st, i, X, Y, (62 + 12 * v), t * 1.7 + i * 1.3, .3 * Math.sin(t * 1.3 + i), an * born * (v < -.2 ? .45 : .95)); }
}

// ---------- Glut im Boden ----------
/** Eine Glutspur läuft von a nach b durch den Stein, der Kopf voran, dahinter kühlt sie aus. k: wie weit sie ist, al: wie hell. */
function spur(st: Stage, a: P2, b: P2, k: number, al: number, saat: number): void {
  const N = 16, p = (i: number): P2 => { const u = i / N, z = Math.sin(u * Math.PI) * 26; return [a[0] + (b[0] - a[0]) * u + z * .4 * Math.sin(i * 2.3 + saat), a[1] + (b[1] - a[1]) * u + z * .5 * Math.sin(i * 1.7 + saat * 2)]; }, e = Math.min(N, k * N); if (al < .02) return;
  for (let i = 0; i < e; i++) { const n = Math.min(1, e - i), u = p(i), w = p(i + 1), v: P2 = [u[0] + (w[0] - u[0]) * n, u[1] + (w[1] - u[1]) * n], h = klemm(1 - (e - i) / 9) * .7 + .3; st.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], 3.4 * h + 1.2, 13, ROT[0], ROT[1], ROT[2], al * h); }
  if (k < 1) { const i = Math.floor(e), u = p(i), w = p(Math.min(N, i + 1)), n = e - i, x = u[0] + (w[0] - u[0]) * n, y = u[1] + (w[1] - u[1]) * n; st.r.add.glow(x, y, 46, ROT[1], .8 * al, .5); st.r.add.glow(x, y, 14, ROT[0], al, .6); st.r.lights.push({ x, y: y - 12, r: 260, s: .55 * al, c: ROT[1], h: 20 }); }
}
/** Ein Zinken stößt aus dem Boden: glühendes Eisen, spitz, die Spitze zuerst weiß. h: Höhe, k: wie weit er heraus ist. */
function zinken(st: Stage, x: number, b: number, h: number, k: number, heiss: number, al: number): void {
  if (k < .02 || al < .02) return; const y = b - h * k, w = 7 + h * .035;
  for (const [s, l] of [[-1, .30], [1, .30]] as const) st.r.lines.seg(K.LINE, x, y + h * .02, x + s * w * 1.9, y + h * l * k, w * .55, 9, ROT[0], ROT[1], ROT[2], al * (.5 + .5 * heiss)); // Widerhaken
  st.r.lines.seg(K.LINE, x, b, x, y, w * .9, 14, ROT[0], ROT[1], ROT[2], al); st.r.add.glow(x, y, 26, ROT[0], .8 * heiss * al); st.r.add.glow(x, b, 40, ROT[1], .55 * al, .45);
}
function dreizack(st: Stage, A: Actor, z: Actor, hit: number): void {
  const [zx, zb] = z.at(0), [ax, ab] = A.at(0), eng = klemm(z.size / 3, .55, 1.1), X = [-58, 0, 58].map(d => zx + d * eng), Y = [zb + 8, zb + 20, zb + 8], H = [150, 220, 160].map(h => h * eng), HALT = .30, los = hit * .22;
  zeige(st, A, takte([{ bis: .18, p: P.holt }, { bis: .40, p: P.sticht }, { bis: .95, p: P.sticht, gross: 1.02 }], hit));
  st.run(hit + HALT + .55, q => {
    const k = klemm((q - los) / (hit * .72)), weg = 1 - klemm((q - hit - HALT) / .5);
    X.forEach((x, i) => spur(st, [ax - 70, ab + 6 + (i - 1) * 16], [x, Y[i]!], weich(k), weg * .95, i * 2.1 + 1));
    X.forEach((x, i) => { const u = klemm((q - hit + .05 - (i === 1 ? 0 : .025)) / .07), zu = klemm((q - hit - HALT) / .16); zinken(st, x, Y[i]!, H[i]!, aus(u) * (1 - zu * zu), 1 - klemm((q - hit) / .35), Math.min(1, u * 3)); });
  });
  st.after(hit, () => { X.forEach((x, i) => { splitter(st, x, Y[i]! - 4, Y[i]! + 12, i === 1 ? 9 : 5, { kraft: .8 }); funken(st, x, Y[i]! - 20, 12, { pal: ROT, tempo: [200, 980], winkel: [-2.3, -.8], boden: Y[i]! }); st.after(HALT, () => rauch(st, x, Y[i]!, { r: 40, al: .4, dur: 1.4, steig: 60, sanft: true })); }); staub(st, zx, zb + 12, { r: 150 * eng, al: .5 }); st.shake(9); st.stoss(.03, zx, zb - 80); });
}
/** Höllenfeuer: Der Boden unter dem Opfer reißt auf, eine Reihe Flammen steht kurz hoch, der Kamin lodert mit. */
function flammen(st: Stage, z: Actor, vor: number): void {
  const [x, b] = z.at(0), F = Array.from({ length: 6 }, (_, i) => ({ x: x + (i - 2.5) * 44 + rnd(-10, 10), y: b + 10 + 14 * Math.sin(i * 2.4), h: rnd(120, 210) * (i > 0 && i < 5 ? 1 : .65), s: Math.random(), t: Math.abs(i - 2.5) * .035 })), dur = .95;
  st.run(vor + dur, q => { const a = klemm(q / vor); if (q < vor) { st.r.add.glow(x, b + 10, 150 * a, ROT[1], .5 * a, .32); return; } for (const f of F) { const u = klemm((q - vor - f.t) / dur); if (u > 0 && u < 1) feuer(st, f.x, f.y, f.h * Math.min(1, u * 7) * (1 - u) ** .5, { saat: f.s, amp: 1 - u ** 2 }); } const k = 1 - klemm((q - vor) / dur); st.r.lights.push({ x, y: b - 60, r: 640, s: 1.1 * k, c: ROT[1] }); });
  st.after(vor, () => { funken(st, x, b, 26, { pal: ROT, tempo: [160, 900], winkel: [-2.5, -.6], boden: b + 10 }); glut(st, x, b - 60, 22, { weit: 130, steig: 190 }); splitter(st, x, b, b + 12, 6, { kraft: .6 }); });
}
/** Ein goldenes Haar reißt: Es schnellt als glühender Faden aus seinem Kopf, segelt im Bogen zu deinen Füßen und verglüht dort langsam. */
function ausgerissen(st: Stage, A: Actor, i: number): void {
  const a = ort(A, von(A).haar[i]!), [hx, hb] = st.hero.at(0), b: P2 = [hx + 170 + 70 * i, hb + 34 - 12 * i], flug = 1.05, ruht = 7, L = 15;
  st.run(flug + ruht, q => {
    const k = klemm(q / flug), u = 1 - (1 - k) ** 1.7, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - 260 * Math.sin(u * Math.PI) * (1 - .25 * u), liegt = klemm((k - .86) / .14), al = 1 - weich(klemm((q - flug - ruht + 2.4) / 2.4)), w = q * 3.1 + i; let p: P2 | null = null;
    for (let n = 0; n <= L; n++) { const c = n / L - .5, r = 92 * c, s = 20 * Math.sin(c * 7 + q * 9 * (1 - liegt)) * (1 - .55 * liegt), W = w * (1 - liegt) + .12 * liegt, e: P2 = [x + r * Math.cos(W) - s * Math.sin(W), y + (r * Math.sin(W) + s * Math.cos(W)) * (1 - .62 * liegt)]; if (p) st.r.lines.seg(K.LINE, p[0], p[1], e[0], e[1], 2.6 * (1 - Math.abs(c) * 1.3) + .5, 11, GOLD[0], GOLD[1], GOLD[2], al * (1 - .35 * liegt)); p = e; }
    st.r.add.glow(x, y, 70, GOLD[1], .40 * al * (1 - .4 * liegt), liegt ? .5 : 1); st.r.lights.push({ x, y: y - 10, r: 300, s: (.75 - .45 * liegt) * al, c: GOLD[1], h: 30 });
  });
  funken(st, a[0], a[1], 46, { pal: GOLD, tempo: [180, 1150], leben: [.4, 1.5], boden: A.at(0)[1] }); st.licht(a[0], a[1], 900, GOLD[1], 2, .9); if (st.darfBlitzen()) st.flash(a[0], a[1], 230, GOLD[1], 1.2, .4, 1.6); st.welle(a[0], a[1], 620, 12, .55); st.stoss(.05, a[0], a[1]); st.shake(13); st.halt(.12);
}
/** Zinsen: Aus deiner Richtung kommen die Rechnungen angeflogen und verbrennen an seiner Hand, die Glut geht auf ihn über. */
function treibtEin(st: Stage, A: Actor, vor: number): void {
  const v = st.hero.at(1.5), R = Array.from({ length: 9 }, (_, i) => ({ t: i * .05, d: rnd(-70, 70), h: rnd(120, 280), s: rnd(0, 6), g: rnd(50, 78) })), dur = Math.max(.5, vor);
  st.run(dur + .6, q => { const z = ort(A, von(A).hand); for (const [i, r] of R.entries()) { const u = klemm((q - r.t) / dur); if (u <= 0 || u >= 1) continue; const e = weich(u), x = v[0] + (z[0] - v[0]) * e, y = v[1] + r.d * (1 - e) + (z[1] - v[1]) * e - r.h * Math.sin(e * Math.PI); rechnung(st, i, x, y, r.g * (1 - .45 * klemm((u - .7) / .3)), q * 7 + r.s, .5 * Math.sin(q * 4 + r.s), Math.min(1, u * 6) * (1 - klemm((u - .9) / .1)), .5 + 1.5 * klemm((u - .55) / .45)); } });
  st.after(dur * .8, () => { const [x, y] = ort(A, von(A).hand); feuer(st, x, y, 60); funken(st, x, y, 20, { pal: ROT, tempo: [80, 420], winkel: [-2.6, -.5] }); glut(st, x, y, 26, { weit: 60, steig: 150 }); st.licht(x, y, 480, ROT[1], 1.3, .8); });
}

/** Er nimmt Treffer hin wie eine Störung. Besiegt sackt er zusammen, der Kamin geht aus, und er zerfällt zu Asche und Glut. */
bewegt('teufel', {
  geht: 4.4, augenAus: 1.9,
  treff: () => [{ bis: .14, p: P.treff1, sq: 1.02 }, { bis: .36, p: P.treff2 }],
  stirbt(st, a) {
    zeige(st, a, [{ bis: .35, p: P.treff1 }, { bis: 1.0, p: P.matt }, { bis: 9, p: P.endet }]); const s = von(a), [x, y] = a.at(0); s.glueht = -1; const k0 = st.world.kamin;
    st.after(.35, () => { st.shake(8); funken(st, x, y - 180, 30, { pal: ROT, tempo: [100, 700], boden: y }); });
    st.run(4.4, q => { st.world.kamin = k0 * (1 - .9 * weich(klemm((q - .8) / 2.6))); }); // hinter ihm verlischt sein Feuer
    zerfaellt(st, a, { stoff: 'glut', pal: ROT, ab: 1.5, dur: 2.3, zieht: [0, 1], wind: [-26, -110], rauch: [.12, .07, .07], hell: 1.5, n: 760 });
  },
});

const NAME: Record<string, [string, string]> = { hoellenfeuer: ['Höllenfeuer', 'Solange dieses Haar glüht, schlagen Flammen aus dem Boden.'], hochmut: ['Hochmut', 'Solange dieses Haar glüht, steckt er viel weniger ein.'], zins: ['Zins', 'Solange dieses Haar glüht, schreibt er mit. Danach holt er sich einen Teil des Schadens zurück.'] };
let gesagt = new Set<string>();
export const TEUFEL_BILD: Chefbild = {
  hit: .5, abschied: 4.9,
  look: { sprite: 'teufel', size: 3.7, scale: 1.34, shadow: 120 }, platz: id => id === 'teufel' ? [7.6, .2] : undefined, intro: INTRO_TEUFEL,
  lade: st => laedt ??= (async () => { figur = await new Blattfigur('teufel').lade(); st.maler.set('teufel', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  aufbau(f) {
    blatt = ''; gesagt = new Set(); antreten(f.st, 'teufel'); papier(f.st); const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'teufel'); if (!A) return; stand.delete(A);
    // Der Kamin folgt ihm: Er lodert im Höllenfeuer und im Zorn, mit jedem verlorenen Haar brennt er sonst kleiner
    st.run(1e9, () => { if (A.dead) return; const s = von(A), n = s.da.filter(Boolean).length, ziel = s.glueht === 0 ? 1.7 : st.t > s.zorn ? 1.9 : .7 + .1 * n; st.world.kamin += (ziel - st.world.kamin) * .06; });
  },
  schlag(f, A, ziel, hit) { const st = f.st; dreizack(st, A, ziel, hit); st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, ROT[1], 'dreizack', -1.5708); }); },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), i = (s.tuer ?? 1) - 1;
    if (NAME[s.was!]) { A.benommen = 0; if (!A.dead) zeige(st, A, [{ bis: vor + .5, p: P.blickt }]); st.after(vor, () => { S.glueht = i; S.seit = st.t; const [x, y] = ort(A, S.haar[i]!); funken(st, x, y, 16, { pal: GOLD, tempo: [60, 380], leben: [.4, 1.1] }); st.licht(x, y, 460, GOLD[1], 1.1, .7); }); if (!gesagt.has(s.was!)) { gesagt.add(s.was!); f.ui.banner(...NAME[s.was!]!); } }
    if (s.was === 'flamme') flammen(st, st.hero, vor);
    if (s.was === 'zinsen') { S.glueht = -1; treibtEin(st, A, vor); }
    if (s.was === 'haarlocker') st.after(vor, () => { S.rupf = st.t; const [x, y] = ort(A, S.haar[i]!); funken(st, x, y, 9, { pal: GOLD, tempo: [90, 460], leben: [.3, .8] }); f.ui.pop([x, y - 34], 'Haar lockert sich', { name: '', icon: '', col: '#ffd777' }, false); });
    if (s.was === 'haarriss') st.after(vor, () => { ausgerissen(st, A, i); S.da[i] = false; S.glueht = -1; A.clip = null; A.benommen = st.t + B.teufel.baff * WAIT; st.flinch(A, 1.5); const n = s.von ?? 0; f.ui.banner(n ? 'Ein goldenes Haar ist ab' : 'Das letzte goldene Haar ist ab', `${NAME[['hoellenfeuer', 'hochmut', 'zins'][i]!]![0]} ist für immer erloschen. ${n ? 'Er ist kurz schutzlos.' : 'Jetzt bleibt ihm nur noch der Zorn.'}`); });
    if (s.was === 'kahl') { A.benommen = 0; st.after(vor, () => { S.zorn = st.t; const [x, y] = A.at(1.8), b = A.at(0)[1]; st.welle(x, y, 760, 14, .6); st.licht(x, y, 900, ROT[1], 1.9, 1.2); st.shake(12); for (const d of [-150, -70, 80, 160]) st.run(1.5, (q, p) => { void q; feuer(st, x + d, b + 8, (150 + Math.abs(d)) * Math.min(1, p * 6) * (1 - p) ** .6, { saat: d * .013, amp: 1 - p }); }); glut(st, x, b, 40, { weit: 220, steig: 260 }); }); }
  },
};
