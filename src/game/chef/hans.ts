/** Hans mein Igel im Kampf. Alles dreht sich um seine Stacheln: Sie bleiben in dir und deinen Gefährten stecken, deine Ketten reißen sie heraus und schleudern sie auf ihn zurück.
 *  Wie viele er noch hat, zeigt nur sein Kleid: Fehlt einer, ist der Umriss dort gestutzt (`stutzt()`), und an den übrigen glimmen die Spitzen. Nie ein Balken.
 *  Die Stacheln sind echt (`tools/art/quellen/stacheln.py`), die Figur ist gezeichnet. Drei Angriffe: Sprung mit Krallen, rollende Kugel, und nach dem Dudelsack die Salve. Stacheln und Kugel gehören nur ihm. */
import type { TroopId } from '../../core/data.ts';
import { B } from '../../core/data.ts';
import type { Stacheln } from '../../core/chef/hans.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { Blattfigur } from '../bossblatt.ts';
import { HANS_P, hansKugel, hansRuhe } from '../bossposen.ts';
import { ding, ladeDinge, legeDinge } from '../dinge.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_HANS } from '../intro_hans.ts';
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

type P2 = [number, number]; type Wer = 'main' | TroopId;
/** Bernstein: so glühen seine Augen und die Spitzen der Stacheln. */ const GLUT: Pal = [[1, .90, .70], [1, .50, .14], [.42, .12, .02]], LAUB: readonly [V3, V3] = [[.10, .035, .02], [.42, .17, .08]], ERDE: V3 = [.34, .27, .22];
const AURA = [1, 0, 0, .44, 0, 0, .10, 0, 0];
const FIGUR = HB.n + 2, VIELE = 12;
/** Reihenfolge, in der sein Kleid lichter wird: quer verteilt, nicht von einer Seite her. */ const WANN = [5, 9, 2, 7, 11, 4, 0, 8, 3, 10, 6, 1];
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

/** Ein Stachel, der in jemandem steckt: Höhe und Seite am Körper, Neigung, wann er zuletzt gezittert hat. */ interface Steck { h: number; dx: number; rot: number; form: number; gross: number; bebt: number }
interface Stand { er: number; steckt: Map<Wer, Steck[]>; /** Wie weit jeder der zwölf gestutzt ist, 0 bis 1. */ kahl: number[]; blaest: number; schiesst: number; spitzen: P2[]; augen: P2[]; pfeifen: P2[]; zorn: number; brennt: number; erklaert: boolean; saat: number; zeit: number }
const neu = (): Stand => ({ er: VIELE, steckt: new Map(), kahl: Array(VIELE).fill(0) as number[], blaest: -9, schiesst: 0, spitzen: [], augen: [], pfeifen: [], zorn: 0, brennt: Infinity, erklaert: false, saat: 1, zeit: 0 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', art = 0;

// ---------- Stacheln in euch ----------
/** Wo jemand gerade wirklich steht, auch mitten im Sprung. */
const fuss = (st: Stage, a: Actor): P2 => a === st.hero ? st.heldOrt : a.gemalt?.[0] ? [a.gemalt[0].x, a.gemalt[0].y] : a.at(0);
const actor = (st: Stage, w: Wer): Actor | undefined => w === 'main' ? st.hero : st.actors.get(w);
/** Einstichstelle auf dem Schirm. */
function stelle(st: Stage, a: Actor, s: Steck): P2 { const [x, y] = fuss(st, a), hoch = a.at(0)[1] - a.at(a.size)[1]; return [x + s.dx * Math.min(1.2, hoch / 150), y - hoch * s.h]; }
/** Zeichnet einen Stachel mit der Spitze auf (x, y), `rot` 0 steht senkrecht, positiv kippt sein Ende nach rechts. */
function stachel(st: Stage, form: number, x: number, y: number, hoch: number, rot: number, z: number, al = 1, rand?: V3): void { const d = hoch * (form % 4 > 1 ? .325 : .46); ding(st, 'stacheln', form, x + d * Math.sin(rot), y - d * Math.cos(rot), hoch, 0, { rot, z, al, ...(rand ? { rand } : {}) }); }
function steckenZeigen(st: Stage): void {
  for (const [w, L] of S.steckt) {
    const a = actor(st, w); if (!a || a.dead) continue; const z = a.at(0)[1];
    for (const s of L) { const q = st.t - s.bebt, [x, y] = stelle(st, a, s), r = s.rot + (st.calm ? 0 : .30 * Math.exp(-q * 6) * Math.sin(q * 46) + .02 * Math.sin(st.t * 1.8 + s.h * 40)); stachel(st, 2 + s.form, x, y, s.gross, r, z + 2); st.r.add.glow(x + Math.sin(r) * s.gross * .62, y - Math.cos(r) * s.gross * .62, 10, GLUT[1], .30 + 1.2 * Math.exp(-q * 5)); }
  }
}
function stecke(st: Stage, w: Wer, n: number): void {
  const a = actor(st, w), L = S.steckt.get(w) ?? []; S.steckt.set(w, L); if (!a) return;
  for (let i = 0; i < n; i++) { const k = S.saat++, s: Steck = { h: .38 + .42 * hash(k), dx: -14 + 26 * hash(k + .3), rot: .62 + .80 * hash(k + .7), form: k % 2, gross: 124 + 34 * hash(k + .5), bebt: st.t }; L.push(s); const [x, y] = stelle(st, a, s); N.funken(st, x, y, 5, { pal: GLUT, tempo: [60, 320], leben: [.12, .35] }); if (i < 2) N.spritzer(st, x, y, { r: 26, boden: a.at(0)[1], dir: i ? 1 : -1, k: .6 }); }
}
/** Gleicht an, was im Schritt steht (`stacheln` nach dem Schritt). */
function stimmt(st: Stage, da: Stacheln | undefined): void {
  if (!da) return; S.er = da.er ?? 0; for (const [w, L] of [...S.steckt]) if (L.length > (da[w] ?? 0)) L.length = da[w] ?? 0;
  for (const [w, n] of Object.entries(da) as [Wer | 'er', number][]) if (w !== 'er') { const da_ = S.steckt.get(w)?.length ?? 0; if (n > da_) stecke(st, w, n - da_); }
}
/** Ein Stachel fliegt, Spitze voran, ein heißer Faden hinter ihm. */
function fliegt(st: Stage, von: () => P2, nach: () => P2, dur: number, o: { delay?: number; bogen?: number; gross?: number; /** dreht sich erst um, bevor er losfliegt */ wendet?: number; an?: (x: number, y: number) => void } = {}): void {
  const w = o.wendet ?? 0, form = Math.floor(rnd(0, 2)), g = o.gross ?? 120, d0 = o.delay ?? 0; let a: P2 | null = null, alt = 0;
  st.run(dur, q => {
    a ??= von(); const e = nach(), k = klemm((q - w) / (dur - w)), f = k * k * (.5 + .5 * k), h = o.bogen ?? 30, wo = (v: number): P2 => [a![0] + (e[0] - a![0]) * v, a![1] + (e[1] - a![1]) * v - h * Math.sin(Math.PI * v) - (w ? 26 * weich(q / w) * (1 - v) : 0)], [x, y] = wo(f), [u, v] = wo(Math.min(1, f + .03)), ziel = Math.atan2(v - y, u - x) - Math.PI / 2;
    if (!alt) alt = ziel + Math.PI * .8; const r = w && q < w ? alt + (ziel - alt) * weich(q / w) : ziel; stachel(st, form, x, y, g, r, 9e3, 1, GLUT[1]); if (f > .01) { const [p, s] = wo(Math.max(0, f - .16)); st.r.lines.seg(K.FUNKE, p, s, x, y, 3.4, 6, GLUT[0], GLUT[1], GLUT[2], .8); }
  }, d0);
  st.after(d0 + dur, () => { const e = nach(); o.an?.(e[0], e[1]); });
}

// ---------- Figur ----------
const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };
/** Schneidet ausgerissene Stacheln aus dem Umriss: rund um die Spitze ein ausgefranster Schnitt quer zum Stachel. */
const papier = document.createElement('canvas');
function stutzt(F: Blattfigur, c: HTMLCanvasElement, M: number): HTMLCanvasElement {
  if (!F.hat('sp0') || !S.kahl.some(k => k > .01)) return c; const roh = c as Zeichnung; if (papier.width !== c.width || papier.height !== c.height) { papier.width = c.width; papier.height = c.height; }
  const g = papier.getContext('2d')!, [bx, by] = F.ort('brust', [0, -120]), A = F.augen()[0]; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); g.setTransform(M, 0, 0, M, HB.x * M, HB.y * M); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  S.kahl.forEach((k, i) => {
    if (k < .01) return; const [x, y] = F.ort('sp' + i, [0, 0]); if (y > by + 55) return; /* so tief sitzen Beine, kein Kleid */ const l = Math.hypot(x - bx, y - by) || 1, nx = (x - bx) / l, ny = (y - by) / l, kopf = A ? Math.hypot(x - A[0], y - A[1]) * .42 : 99, tief = Math.min(50, l * .42, kopf) * k, br = 31;
    g.beginPath(); g.moveTo(x + nx * 16 - ny * br * 1.3, y + ny * 16 + nx * br * 1.3); for (let j = 0; j <= 10; j++) { const s = br - 2 * br * j / 10, d = -tief * (j % 2 ? 1 : .62) * (1 - .5 * (s / br) ** 2) * (.85 + .3 * hash(i * 11 + j)); g.lineTo(x - ny * s + nx * d, y + nx * s + ny * d); } g.lineTo(x + nx * 16 + ny * br * 1.3, y + ny * 16 - nx * br * 1.3); g.closePath(); g.fill();
  });
  const n = papier as Zeichnung; n.gemalt = true; n.form = roh.form; n.eng = roh.eng ?? false; return n;
}
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, matt = t < a.benommen && !a.dead, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), blaest = t < S.blaest, zuckt = a.clip?.n === 't' && t - a.clip.t0 < a.clip.hit + a.clip.back;
  // Was fehlt, geht schnell, was nachwächst, schiebt sich über gut eine halbe Sekunde heraus
  const dt = klemm(t - S.zeit, 0, .1); S.zeit = t; S.kahl.forEach((k, i) => { const soll = WANN[i]! >= S.er ? 1 : 0; S.kahl[i] = soll > k ? Math.min(1, k + dt * 9) : Math.max(0, k - dt * (1.3 + .9 * hash(i))); });
  const los = S.kahl.some(k => k > .01 && k < .99), b = J?.key ?? String(Math.floor(t * (blaest || los ? 24 : 12)) * 8 + (matt ? 1 : blaest ? 2 : zuckt ? 3 : 0)); if (b !== blatt || los) {
    blatt = b; const P = HANS_P, M = Math.max(.6, 1.5 * st.r.quality), R = matt ? Math.floor(t * 1.6) % 2 ? P.matt : P.matt2 : blaest ? Math.floor(t * 2.4) % 2 ? P.spielt : P.spielt2 : zuckt ? P.treff2 : st.calm ? P.ruhe : hansRuhe(t);
    const c = J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB); st.r.heroPic(FIGUR, stutzt(F, c, M)); S.augen = F.augen(); S.spitzen = F.hat('sp0') ? S.kahl.map((_, i) => F.ort('sp' + i, [0, 0])) : []; S.pfeifen = blaest || F.hat('bordun2') ? ['bordun', 'bordun2', 'bordun3'].filter(n => F.hat(n)).map(n => F.ort(n, [40, -260])) : [];
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, rot = J ? o.rot : o.rot * .3, spannt = klemm(S.schiesst - t < 0 ? 0 : 1), voll = blaest ? .75 + .25 * Math.sin(t * 9) : spannt;
  if (wach(st, a)) for (const [u, v] of S.augen) { st.r.add.glow(x + u * m, y + v * m, 11 + 5 * S.zorn, GLUT[1], (matt ? .2 : .62 + .4 * S.zorn) * born, .5); st.r.add.glow(x + u * m, y + v * m, 2.6, GLUT[0], (matt ? .4 : 1.2) * born, .7); }
  if (!a.dead) S.spitzen.forEach(([u, v], i) => { const s = 1 - S.kahl[i]!; if (s < .5) return; const f = (.20 + .85 * voll + .25 * S.zorn) * s * (st.calm ? 1 : .75 + .25 * Math.sin(t * 2.2 + i * 1.9)); st.r.add.glow(x + u * m, y + v * m, 9 + 12 * voll, GLUT[1], f * k); st.r.add.glow(x + u * m, y + v * m, 2.2, GLUT[0], f * k); });
  if (t > S.brennt) { const q = t - S.brennt, an = weich(q / .5) * (1 - weich((q - 1.7) / 1.2)); if (an > .02) S.spitzen.forEach(([u, v], i) => { const s = weich((q - .09 * WANN[i]!) / .35) * an; if (s > .03 && i % 2 === 0) N.feuer(st, x + u * m * .8, y + v * m * .8 + 22, (70 + 60 * hash(i)) * s, { saat: hash(i * 3), amp: .8 }); }); }
  st.r.lights.push({ x, y: y - 120, r: 400, s: (.38 + .35 * voll) * k, c: [1, .48, .16] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [1, .52, .18], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .34 : .82 + .3 * voll + .16 * S.zorn + (st.calm ? 0 : .04 * Math.sin(t * 2.1)), auraM: AURA });
}

/** Getroffen kippt er zurück und beißt die Zähne zusammen. Am Ende rollt er sich ein, sein Igelkleid fängt Feuer wie im Märchen, und was an Stacheln in der Luft war, fällt um ihn in den Boden. */
bewegt('hans', {
  geht: 5.2, augenAus: 1.5,
  treff: () => [{ bis: .16, p: HANS_P.treff1, sq: 1.02 }, { bis: .40, p: HANS_P.treff2 }],
  stirbt(st, a) {
    ton(st, 'hans.ende');
    zeige(st, a, [{ bis: .30, p: HANS_P.treff1 }, { bis: .85, p: HANS_P.taumelt, sq: .98 }, { bis: 1.5, p: HANS_P.matt }, { bis: 9, p: HANS_P.liegt }]); const [x, y] = a.at(0); S.blaest = S.schiesst = -9; S.steckt.clear(); S.brennt = st.t + 1.15; S.er = VIELE;
    st.after(.86, () => { st.shake(6); N.staub(st, x, y + 4, { r: 170, al: .5, farbe: ERDE }); N.splitter(st, x, y - 20, y, 16, { stoff: 'fetzen', farbe: LAUB, kraft: .7 }); });
    for (let i = 0; i < 11; i++) { const X = x + (i % 2 ? 1 : -1) * (90 + 34 * i * hash(i + 4)) + rnd(-20, 20), Y = y - 24 + 62 * hash(i * 7), r = rnd(-.45, .45); faellt(st, X, Y, r, .5 + .16 * i, 4.6); }
    st.after(1.2, () => leuchte(st, 'feuer', x, y - 90, N.GLUT, { r: 1100, s: 1.2, lang: 2.4 })); zerfaellt(st, a, { stoff: 'glut', pal: [[1, .92, .70], [1, .44, .10], [.40, .08, .02]], ab: 1.9, dur: 2.3, zieht: [.5, -.87], wind: [34, -120], rauch: [.26, .20, .18], hell: 1.5, n: 900 });
  },
});
/** Ein Stachel fällt vom Himmel und bleibt zitternd im Boden stecken. */
function faellt(st: Stage, x: number, y: number, r: number, delay: number, bis_: number): void {
  const g = rnd(110, 150), form = Math.floor(rnd(0, 2)); st.run(.26, (_, u) => stachel(st, form, x + Math.sin(r) * 700 * (1 - u), y - 700 * (1 - u), g, r, y, 1), delay);
  st.run(bis_, (q, u) => { stachel(st, 2 + form, x, y, g, r + .16 * Math.exp(-q * 7) * Math.sin(q * 50), y, 1 - klemm((u - .9) * 10)); st.r.img.box(K.FLECK, x + 12, y + 3, 26, 7, 1, 1, [form * 7], [0, 0, 0], [0, 0, 0], undefined, .5 * (1 - klemm((u - .9) * 10))); }, delay + .26); st.after(delay + .26, () => { N.staub(st, x, y, { r: 26, al: .4, farbe: ERDE }); });
}

// ---------- Angriffe ----------
const brust = (z: Actor): P2 => z.at(z.size * .55);
/** Wenn er landet oder losrennt, fliegt Laub auf. */ const laub = (st: Stage, x: number, y: number, n: number, kraft = .7, winkel?: [number, number]): void => { N.splitter(st, x, y - 8, y + 6, n, { stoff: 'fetzen', farbe: LAUB, kraft, r: [4, 10], ...(winkel ? { winkel } : {}) }); N.staub(st, x, y + 2, { r: 30 + 4 * n, al: .36, farbe: ERDE }); };
/** Aus dem Kauern springt er im flachen Bogen über das Feld, die Krallen voraus, und stößt sich vom Opfer wieder ab. */
function krallen(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'hans.krallen', hit);
  const P = HANS_P, W = bis(A, z, 1.7, -.05), s = hit / .5; zeige(st, A, takte([{ bis: .16, p: P.duckt }, { bis: .26, p: P.springt, weg: .34, z: 1.1, wisch: true }, { bis: .40, p: P.springt, weg: .80, z: 1.25, gross: 1.06 }, { bis: .50, p: P.reisst, weg: 1, z: .55, wisch: true, gross: 1.10 }, { bis: .74, p: P.reisst, weg: 1.05, z: .10, gross: 1.10 }, { bis: .90, p: P.zurueck, weg: .55, z: 1.0, wisch: true }, { bis: 1.02, p: P.zurueck, weg: .12, z: .5 }, { bis: 1.3, p: P.landet }], hit), W, .02);
  const [x, y] = A.at(0); st.after(.17 * s, () => laub(st, x + 20, y, 12, .8, [-2.2, -.2])); st.after(1.03 * s, () => { if (!A.dead) laub(st, x, y, 8, .5); });
  // Vier Risse, einer je Kralle, von oben rechts nach unten links, an den Rändern glüht es nach
  st.run(.34 * s, (_, u) => { const [cx, cy] = brust(z), k = weich(u * 3.4), al = 1 - klemm((u - .35) / .65); for (let i = 0; i < 4; i++) { const v = (i - 1.5) * 30, a: P2 = [cx + 96 + v * .8, cy - 118 + v * .9], e: P2 = [cx - 92 + v * .7, cy + 84 + v * .7], X = a[0] + (e[0] - a[0]) * k, Y = a[1] + (e[1] - a[1]) * k; for (let j = 0; j < 3; j++) { const m = j / 3, b: P2 = [a[0] + (X - a[0]) * m, a[1] + (Y - a[1]) * m + 16 * Math.sin(m * 3)], c: P2 = [a[0] + (X - a[0]) * (m + .34), a[1] + (Y - a[1]) * (m + .34) + 16 * Math.sin((m + .34) * 3)]; st.r.lines.seg(K.LINE, ...b, ...c, (7 - Math.abs(i - 1.5) * 1.6) * (.5 + .5 * Math.sin((m + .2) * 3)) * al, 7, GLUT[0], GLUT[1], GLUT[2], .9 * al); } } }, hit - .03);
}
/** Er rollt sich ein und kommt als Kugel aus Stacheln, prallt vom Opfer ab, springt zurück und rollt sich auf. */
function kugel(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'hans.rollt', hit);
  const P = HANS_P, W = bis(A, z, 1.25, -.02), s = hit / .5, T: Satz[] = [{ bis: .10, p: P.duckt }]; for (let i = 0; i < 8; i++) { const u = (i + 1) / 8; T.push({ bis: .10 + .40 * u, p: hansKugel(-1.15 * (i + 1) - .5 * i * u), weg: u ** 1.7, z: .12 * Math.abs(Math.sin(i * 1.7)), wisch: i > 1, gross: 1 + .08 * u }); }
  for (let i = 0; i < 6; i++) { const u = (i + 1) / 6; T.push({ bis: .50 + .60 * u, p: hansKugel(-12 + 1.05 * i), weg: 1 - u, z: 1.5 * Math.sin(Math.PI * (.12 + .88 * u)), wisch: i < 2, gross: 1.06 - .06 * u }); } T.push({ bis: 1.35, p: P.landet }); zeige(st, A, takte(T, hit), W, .02);
  const [x, y] = A.at(0), [zx, zy] = z.at(0); let vor = -1; st.run(.42 * s, (_, u) => { const f = u ** 1.7, X = x + (zx + 80 - x) * f, n = Math.floor(u * 9); if (n !== vor) { vor = n; laub(st, X + 50, y + (zy - y) * f, 4 + n, .5 + .06 * n, [-1.5, -.1]); } st.r.arena.qualm('staub', X + 60, y - 20, 70, .02); }, .10 * s);
  st.after(hit, () => { N.druck(st, zx + 30, zy, 330, .7, ERDE); const [bx, by] = brust(z); N.funken(st, bx + 30, by, 22, { pal: GLUT, tempo: [160, 760], winkel: [-2.8, -.2], boden: zy }); }); st.after(1.12 * s, () => { if (!A.dead) { laub(st, x, y, 9, .6); st.shake(3); } });
}
/** Nach dem Dudelsack: Er dreht sich ein, reißt die Arme auf, und das Kleid schießt. Es kommt auf einmal, nicht in einer Reihe. */
function salve(st: Stage, A: Actor, z: Actor, hit: number, n: number): void {
  ton(st, 'hans.salve', hit);
  const P = HANS_P, d = Math.min(.26, hit * .55); zeige(st, A, takte([{ bis: .20, p: P.spannt, sq: .97 }, { bis: .26, p: P.straeubt, gross: 1.05 }, { bis: .62, p: P.schleudert, weg: .06, gross: 1.07, wisch: true }, { bis: 1.05, p: P.haelt, weg: .05 }, { bis: 1.25, p: P.duckt }], hit), bis(A, z, 0), .02); S.schiesst = st.t + hit;
  const Z = [z, ...[...st.actors.values()].filter(a => a.left && a !== z && !a.dead)];
  for (let i = 0; i < Math.max(5, n) + 4; i++) { const sp = S.spitzen[i % Math.max(1, S.spitzen.length)] ?? [30, -190], trifft = i < n, e = trifft ? z : Z[i % Z.length]!, a = .5 * hash(i * 5), dx = trifft ? 40 * (hash(i) - .5) : -120 - 160 * hash(i), dy = trifft ? 70 * (hash(i * 3) - .5) : 60; fliegt(st, () => ort(A, sp), () => { const [x, y] = brust(e); return [x + dx, y + dy]; }, d + .04 * a, { delay: hit - d - .04 * a, bogen: 24 + 60 * hash(i * 9), gross: 124, ...(trifft ? {} : { an: (x: number, y: number) => { const r = -1.05 + .3 * hash(i); faellt0(st, x, y, r); } }) }); }
  const [x, y] = A.at(1.6); st.after(hit - d, () => { leuchte(st, 'schlag', x, y, GLUT, { r: 760, s: 1.1 }); st.welle(x, y, 420, 9, .35); });
}
/** Daneben: Der Stachel bleibt schräg im Boden stecken. */ function faellt0(st: Stage, x: number, y: number, r: number): void { const g = 116; st.run(2.2, (q, u) => stachel(st, 2, x, y, g, -r + .2 * Math.exp(-q * 7) * Math.sin(q * 50), y, 1 - klemm((u - .8) * 5))); N.staub(st, x, y, { r: 24, al: .4, farbe: ERDE }); }

/** Der Dudelsack: kein Klang zu sehen, nur Luft. Aus den drei Pfeifen drückt es in Stößen, das Laub hebt sich im Takt, und sein Kleid richtet sich auf. */
function blaest(st: Stage, A: Actor, dauer: number): void {
  S.blaest = st.t + dauer; const [fx, fy] = A.at(0); let n = -1;
  st.run(dauer, q => {
    if (A.dead || st.t > S.blaest) return; const k = Math.floor(q / .42); if (k !== n) { n = k; const [x, y] = ort(A, S.pfeifen[0] ?? [32, -277]); if (!st.calm) st.welle(x, y, 300 + 60 * k, 5 + k, .7); laub(st, fx + rnd(-220, 160), fy + rnd(-20, 40), 5, .35, [-2, -1.1]); }
    S.pfeifen.forEach((p, i) => { const [x, y] = ort(A, p), u = (q * 1.6 + i * .33) % 1; st.r.add.glow(x + 14 * u, y - 60 * u, 14 + 40 * u, GLUT[1], .30 * (1 - u)); }); const [x, y] = ort(A, [32, -277]); st.r.arena.qualm('staub', x + 14, y - 24, 46, .02);
  });
}

export const HANS_BILD: Chefbild = {
  hit: .5, abschied: 5.4,
  look: { sprite: 'hans', size: 3.6, scale: 1.24, shadow: 104 }, platz: id => id === 'hans' ? [7.7, .25] : undefined, intro: INTRO_HANS,
  lade: st => laedt ??= (async () => { toeneLaden('hans'); const [f] = await Promise.all([new Blattfigur('hans').lade(), ladeDinge('stacheln')]); figur = f; st.maler.set('hans', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; blatt = ''; },
  aufbau(f) { toeneLaden('hans'); const st = f.st; S = neu(); S.zeit = st.t; blatt = ''; art = Math.random() < .5 ? 1 : 0; legeDinge(st, 'stacheln'); antreten(st, 'hans'); const M = S; st.run(1e6, () => { if (M === S) steckenZeigen(st); }); },
  schlag(f, A, ziel, hit) {
    const st = f.st, n = S.schiesst > st.t ? Math.max(1, Math.min(S.er, B.hans.salve)) : 0; S.blaest = -9; if (n) salve(st, A, ziel, hit, n); else { art = 1 - art; if (art && st.tempo < 4 && !st.calm) kugel(st, A, ziel, hit); else krallen(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, GLUT[1], 'stachel', n ? 3.0 : 2.4); }); // TON: Sprung und Krallen, Rollen und Aufprall, Salve
  },
  toene: { sackpfeife: 'hans.sack', igelnackt: 'hans.bricht', stachelkleid: 'hans.wachsen' },
  schritt(f, s, A, vor) {
    const st = f.st;
    if (s.was === 'gespickt') st.after(vor, () => { stimmt(st, s.stacheln); if (!S.erklaert) { S.erklaert = true; f.ui.banner('Gespickt', 'Je mehr Stacheln in euch stecken, desto härter trifft er. Ketten reißen sie heraus.'); } }); // TON: Einstich
    if (s.was === 'sackpfeife') { stimmt(st, s.stacheln); zeige(st, A, [{ bis: .22, p: HANS_P.setztan }], [0, 0], .02); blaest(st, A, 6); f.ui.banner('Er spielt', 'Sein Kleid sträubt sich. Gleich fliegen die Stacheln.'); } // TON: Dudelsack
    if (s.was === 'salve') { S.schiesst = st.t + 3; zeige(st, A, [{ bis: .32, p: HANS_P.igelt, wisch: true, zittert: .6 }, { bis: 2, p: HANS_P.spannt }]); }
    if (s.was === 'rausgerissen') {
      // Erst zittern sie, dann drehen sie sich in der Luft um und fliegen heim
      const da = s.stacheln ?? {}; let i = 0; for (const [w, L] of S.steckt) { const a = actor(st, w), weg = L.splice(Math.max(0, da[w] ?? 0)); for (const q of weg) { if (!a) continue; const j = i++, p = stelle(st, a, q), d = Math.max(.24, vor) + .05 * j; N.funken(st, p[0], p[1], 6, { pal: GLUT, tempo: [60, 300], leben: [.1, .3] }); fliegt(st, () => p, () => { const [x, y] = A.at(A.size * .5); return [x + 60 * (hash(j * 3) - .5), y + 70 * (hash(j * 5) - .5)]; }, d, { wendet: d * .42, bogen: 34 + 22 * (j % 3), gross: 118, an: (x, y) => { N.funken(st, x, y, 12, { pal: GLUT, tempo: [100, 560], boden: A.at(0)[1] }); N.splitter(st, x, y, A.at(0)[1], 4, { stoff: 'holz', farbe: [[.06, .04, .03], [.62, .48, .32]], kraft: .6, r: [2, 6] }); leuchte(st, 'schlag', x, y, GLUT, { r: 420, s: .6 }); st.flinch(A, .5); } }); } } // TON: Herausreißen, Einschlag bei ihm
      S.er = da.er ?? S.er;
    }
    if (s.was === 'igelnackt') { S.blaest = S.schiesst = -9; zeige(st, A, [{ bis: vor, p: HANS_P.treff1 }, { bis: vor + .22, p: HANS_P.taumelt }, { bis: vor + .85, p: HANS_P.nackt }, { bis: vor + 1.3, p: HANS_P.nackt2 }], [0, 0], .02); st.after(vor, () => { stimmt(st, s.stacheln); A.clip = null; A.benommen = st.t + B.hans.nackt * WAIT; const [x, y] = A.at(1.4), b = A.at(0)[1]; N.splitter(st, x, y, b, 18, { stoff: 'holz', farbe: [[.05, .035, .03], [.44, .33, .22]], kraft: .9, r: [2, 7], liegt: 1.6 }); leuchte(st, 'schlag', x, y, GLUT, { r: 900, s: 1.2 }); st.shake(9); st.after(.35, () => laub(st, ...A.at(0), 12, .6)); f.ui.banner('Kein Stachel mehr', 'Sein Kleid ist leer. Jetzt ist er kurz schutzlos.'); }); } // TON: letzter Stachel reißt
    if (s.was === 'stachelkleid') { A.benommen = 0; if (!A.dead) zeige(st, A, [{ bis: vor * .4, p: HANS_P.duckt }, { bis: vor, p: HANS_P.igelt2, zittert: .6 }, { bis: vor + .5, p: HANS_P.igelt, sq: 1.05, gross: 1.06 }, { bis: vor + .6, p: HANS_P.straeubt, wisch: true, gross: 1.06 }, { bis: vor + .75, p: HANS_P.duckt }]); st.after(vor, () => { stimmt(st, s.stacheln); S.zorn = Math.min(1, S.zorn + .5); const [x, y] = A.at(1.7); N.glut(st, x, y, 26, { pal: GLUT, weit: 130 }); leuchte(st, 'feuer', x, y, GLUT, { r: 780, s: 1 }); st.shake(5); laub(st, ...A.at(0), 10, .7); }); } // TON: Stacheln schieben sich heraus
  },
};
