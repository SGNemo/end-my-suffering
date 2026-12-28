/** Die Zahnfee im Kampf: Ihre Zange packt zu und zeigt das Opfer als Röntgenbild (`roentgen.ts`). Gezogene Karten hängen sichtbar an ihrem Halsband, jeder Zahn daran ist ein Hieb Halt. Figur: ihre gezeichneten Posen (`bossposen.ts`).
 *  Die Figur ist gezeichnet, ihre Effekte sind echt: Zange, Scherenarm, Zähne und Motten sind fotorealistische Bilder aus `tools/art/quellen/zange.py`, Staub, Funken und Rauch kommen aus `natur.ts`. Magenta ist nur Licht. */
import type { Zeichnung } from '../heldlicht.ts';
import { zerfaellt } from '../zerfall.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, takte, wach, zeige, nachglut } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { B, CARDS, STUFEN } from '../../core/data.ts';
import type { CardId } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { BILD } from '../assets.ts';
import { sfx } from '../audio.ts';
import { HB } from '../gl.ts';
import { CARD_ICONS, icon } from '../icons.ts';
import { INTRO_ZAHNFEE } from '../intro_zahnfee.ts';
import * as N from '../natur.ts';
import { aufnahme, aufnehmen } from '../roentgen.ts';
import { K } from '../shaders.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { Blattfigur } from '../bossblatt.ts';
import { FEE_P as ZP } from '../bossposen.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const ROSA: Pal = [[1, .86, .98], [1, .12, .82], [.42, .02, .36]];
/** Farbe ihrer Aura als Matrix, wie ROSA in stage.ts. */ const AURA = [0, 0, .52, 0, 0, .04, 0, 0, .42];
/** Bildplätze: Figur, Zange in Stufen, Glied des Scherenarms, Karten am Halsband (im Tod vier Motten), Röntgenbild, vier Zähne. */ const FIGUR = HB.n + 2, ZANGE = HB.n + 20, STUFE = 5, GLIED = HB.n + 25, KARTE = HB.n + 26, MOTTE = KARTE, RBILD = HB.n + 30, ZAHN = HB.n + 31;
const STAHL: Pal = [[1, .97, .92], [1, .70, .42], [.60, .20, .10]], STAUB: [number, number, number] = [.36, .34, .36], LICHT: [number, number, number] = [1, .16, .78];
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x), aus = (x: number) => 1 - (1 - x) ** 3, mix = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** `platz`: welcher Bildplatz welche Karte zeigt. `da`: ab wann sie am Halsband hängt. `ruck`: letzter Ruck am Band. */
interface Stand { karten: { id: CardId; platz: number; da: number }[]; halt: number; ruck: number; wucht: number; hals: P2; maul: P2; fort: boolean }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { karten: [], halt: 0, ruck: -9, wucht: 0, hals: [0, -200], maul: [-90, -190], fort: false }); return s; };
const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };

// ---------- Echte Gegenstände ----------
/** Ein vorgerendertes Bild, Drehpunkt bei p. */
const ding = (st: Stage, f: number, x: number, y: number, z: number, scale: number, rot: number, al = 1, hi = .5): void => { st.r.sprites.push({ atlas: 'hero', f: String(f), x, y, z, rot, sq: 1, scale, flip: 1, al, hi, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); };
let blaetter: HTMLCanvasElement[] = [];
async function dinge(st: Stage): Promise<void> {
  const i = new Image(); i.src = BILD['p_fee_dinge']!; await i.decode(); blaetter = Array.from({ length: 14 }, (_, k) => { const c = document.createElement('canvas'); c.width = HB.w; c.height = HB.h; c.getContext('2d')!.drawImage(i, k % 5 * HB.w, Math.floor(k / 5) * HB.h, HB.w, HB.h, 0, 0, HB.w, HB.h); return c; });
  for (let k = 0; k < 10; k++) (blaetter[k] as Zeichnung).gemalt = true; for (let k = 0; k < STUFE; k++) st.r.heroPic(ZANGE + k, blaetter[k]!); st.r.heroPic(GLIED, blaetter[5]!); for (let k = 0; k < 4; k++) st.r.heroPic(ZAHN + k, blaetter[6 + k]!);
}
/** Ein echter Zahn, s Punkte hoch. */
const zahn = (st: Stage, x: number, y: number, s: number, i: number, rot: number, al = 1, z = 1.15e4): void => ding(st, ZAHN + i % 4, x, y, z, s / 215, rot, al, .3);
/** Zähne prasseln aufs Pflaster, springen, rollen aus und bleiben kurz liegen. */
function prasseln(st: Stage, x: number, y: number, boden: number, n: number, kraft: number, s: [number, number] = [20, 34]): void {
  const r = (a: number, b: number) => a + (b - a) * Math.random(), Z = Array.from({ length: n }, (_, i) => { const a = r(-2.9, -.25), v = r(220, 820) * kraft; return { i, x: x + r(-30, 30) * kraft, y: y + r(-8, 8), u: Math.cos(a) * v, v: Math.sin(a) * v, w: r(0, 6.28), d: r(-13, 13), s: r(...s), b: boden + r(-16, 44), ruht: false }; }); let vor = 0; const dur = 2.4;
  st.run(dur, q => { const dt = Math.min(.05, q - vor); vor = q; const al = 1 - klemm((q - dur + .5) / .5);
    for (const z of Z) { if (!z.ruht) { z.v += 1500 * dt; z.x += z.u * dt; z.y += z.v * dt; z.w += z.d * dt; const u = z.b - z.s * .3; if (z.y > u && z.v > 0) { z.y = u; if (z.v < 120) z.ruht = true; z.v *= -.42; z.u *= .6; z.d *= -.55; } }
      const h = klemm((z.b - z.y) / 300); st.r.shadows.push([z.x + 8 * h, z.b + 2, z.s * (.55 + .5 * h), .7 * (1 - h) * al]); zahn(st, z.x, z.y, z.s, z.i, z.w, al, z.ruht ? z.b : 1.15e4); } });
}

// ---------- Karten ----------
export const karten = new Map<CardId, HTMLCanvasElement>();
/** Eine Karte als kleines Bild: dunkle Fläche, Rand in der Farbe ihrer Seltenheit, ihre Zeichen. Oberkante in der Mitte des Fußpunkts. */
export async function karte(id: CardId): Promise<void> {
  if (karten.has(id)) return; const c = document.createElement('canvas'); c.width = HB.w * 2; c.height = HB.h * 2; const g = c.getContext('2d')!, X = HB.x * 2, Y = HB.y * 2, b = 164, h = 226, [a, z] = CARD_ICONS[id];
  g.fillStyle = '#100c18'; g.strokeStyle = STUFEN[CARDS[id].stufe].farbe; g.lineWidth = 9; g.beginPath(); g.roundRect(X - b / 2, Y + 4, b, h, 16); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.beginPath(); g.roundRect(X - b / 2 + 12, Y + 16, b - 24, h - 24, 9); g.stroke();
  const male = async (n: string, x: number, y: number, s: number) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon(n).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ')); await i.decode(); g.drawImage(i, x - s / 2, y - s / 2, s, s); };
  try { if (a) await male(a, X, Y + 56, 62); await male(z, X, Y + (a ? 150 : 117), a ? 108 : 128); } catch { /* ohne Zeichen bleibt die leere Karte */ } karten.set(id, c);
}
const zeigeKarte = (st: Stage, platz: number, p: P2, m: number, rot: number, al: number, z = 1e4): void => { st.r.sprites.push({ atlas: 'hero', f: String(KARTE + platz), x: p[0], y: p[1], z, rot, sq: 1, scale: .5 * m, flip: 1, al, hi: 1, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [1, .12, .82], left: false, ghost: 0 }); };

// ---------- Halsband ----------
/** Verlauf des Halsbands, u von -1 bis 1. Je mehr Karten daran hängen, desto tiefer hängt es durch. */
function band(st: Stage, a: Actor, u: number): P2 { const s = von(a), n = klemm(s.karten.reduce((q, k) => q + klemm((st.t - k.da) / .3), 0) / 3), d = Math.exp(-(st.t - s.ruck) * 4) * s.wucht; return ort(a, [s.hals[0] + u * (46 + 26 * n) + d * 9 * Math.sin((st.t - s.ruck) * 30 + u * 2), s.hals[1] + 14 + (30 + 34 * n) * (1 - u * u) + d * 7 * Math.sin((st.t - s.ruck) * 38)]); }
const STELLE = [0, -.62, .62];
function halsband(st: Stage, a: Actor, sy: number, al: number): void {
  const s = von(a), da = s.karten[0]?.da ?? Infinity; if (st.t < da) return; al *= klemm((st.t - da) / .25); const L = st.r.lines, n = 22; for (let i = 0; i < n; i++) { const p = band(st, a, i / n * 2 - 1), q = band(st, a, (i + 1) / n * 2 - 1); L.seg(K.LINE, p[0], p[1], q[0], q[1], 1.6, 9, ...ROSA, .85 * al); }
  // Je Zahn ein Hieb Halt
  for (let i = 0; i < s.halt; i++) { const u = (i + .5) / B.zahnfee.halt * 1.84 - .92, p = band(st, a, u); zahn(st, p[0], p[1] + 9, 19, i, .25 * Math.sin(i * 2.4), al, sy + 1); }
  s.karten.forEach((k, i) => { const h = klemm((st.t - k.da) / .3); if (h <= 0) return; const p = band(st, a, STELLE[i]!); zeigeKarte(st, k.platz, [p[0], p[1] + 9], .86 * a.scale, (st.calm ? 0 : .05 * Math.sin(st.t * 1.7 + i * 2)) + .35 * Math.exp(-(st.t - Math.max(s.ruck, k.da)) * 3) * Math.sin((st.t - Math.max(s.ruck, k.da)) * 11), al * h, sy + 2 + i); });
}

// ---------- Zange ----------
/** Scherenarm aus Flachstahl zwischen Zange und Hand. Er streckt sich, indem sich die Kreuze flacher legen. `voll`: Länge ganz ausgefahren. */
function scherenarm(st: Stage, a: P2, b: P2, voll: number, al: number): void {
  const L = 118, n = Math.max(1, Math.ceil(voll / (L * .92))), d = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / (d || 1), dy = (b[1] - a[1]) / (d || 1), r = Math.atan2(dy, dx), w = Math.acos(klemm(d / (n * L), .08, .98)); if ((b[0] - a[0]) < 8) return;
  for (let i = 0; i < n; i++) { const u = d * (i + .5) / n; for (const s of [-1, 1]) ding(st, GLIED, a[0] + dx * u, a[1] + dy * u, 1.09e4 + s, L / 560, r + s * w, al, .75); }
}
/** Die große Zange schnellt aus ihrer Hand zum Ziel, packt nach `hit` Sekunden, hält kurz und kehrt zurück. */
function zugriff(st: Stage, a: Actor, ziel: () => P2, hit: number, halten: number, zurueck: number, m = 1): void {
  st.run(hit + halten + zurueck, q => {
    const h = ort(a, von(a).maul), z = ziel(), hin = q < hit, k = hin ? aus(klemm(q / (hit * .78))) : 1 - weich(klemm((q - hit - halten) / zurueck)), p = mix(h, z, k), zu = hin ? klemm((q - hit * .62) / (hit * .38)) : 1, al = klemm(q / .06) * (q > hit + halten ? 1 - klemm((q - hit - halten) / zurueck) ** 2 : 1), r = Math.atan2(h[1] - z[1], h[0] - z[0]), zittern = !hin && q < hit + halten && !st.calm ? 1.6 * Math.sin(q * 90) : 0;
    const g = m * (.72 + .28 * k), c = Math.cos(r), d = Math.sin(r); ding(st, ZANGE + Math.round(zu * (STUFE - 1)), p[0] + zittern, p[1], 1.1e4, g, r, al, .55); scherenarm(st, [p[0] + c * 300 * g, p[1] + d * 300 * g], h, Math.hypot(h[0] - z[0], h[1] - z[1]) - 300 * m, al);
    st.r.lights.push({ x: p[0], y: p[1] - 40, r: 420, s: .55 * al, c: LICHT });
  });
}
/** Das Opfer als Röntgenbild, solange die Zange es hält. */
function durchleuchten(st: Stage, z: Actor, dauer: number): void {
  const b = aufnahme(z === st.hero ? 'held' : z.sprite); if (!b) return; st.r.heroPic(RBILD, b); const alt = z.al; st.dimTo = Math.max(st.dimTo, .7); let fertig = false;
  const ende = () => { if (!fertig) { fertig = true; z.al = alt; st.dimTo = 0; } }; st.after(dauer, ende);
  st.run(dauer, (q, u) => { if (!fertig) z.al = .001; const [x, y] = z.at(0), an = q < .05 && !st.calm ? .7 : 1, al = an * (1 - klemm((u - .82) / .18) * .4), w = st.calm ? 0 : 2.4 * Math.sin(q * 80) * (1 - u); st.r.sprites.push({ atlas: 'hero', f: String(RBILD), x: x + w, y, z: 1.15e4, rot: 0, sq: 1, scale: z.scale, flip: 1, al, hi: .8, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [.62, .66, 1], left: false, ghost: 0 }); st.r.lights.push({ x, y: y - 90, r: 420, s: .35 * al, c: [.62, .66, 1] }); });
}

// ---------- Figur ----------
let laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', augen: P2[] = [];
/** Sie bewegt sich wie eine Libelle: steht in der Luft, schießt in harten Winkeln, steht wieder. */
let art = 1, laune = 0;
bewegt('zahnfee', {
  treff: () => [{ bis: .12, p: ZP.treffA, miene: 'schmerz', z: .35, rot: .10, zittert: 1.2 }, { bis: .32, p: ZP.treffB }],
  stirbt: (st, a) => {
    zeige(st, a, [{ bis: .18, p: ZP.treffA, miene: 'schmerz', z: .4, rot: .12, zittert: 2 }, { bis: .70, p: ZP.faellt, sq: .94 }, { bis: 9, p: ZP.kauert }]);
    st.after(1.3, () => motten(st, a));
    zerfaellt(st, a, { stoff: 'licht', pal: [[1, .90, .98], [1, .38, .80], [.34, .04, .26]], ab: 1.1, dur: 2.2, zieht: [0, -1], wind: [24, -120], rauch: [.34, .26, .34], hell: 1.15, n: 700 });
  }, geht: 4.6, augenAus: 1.05,
});
/** Staub von den Flügeln, wo sie die Richtung wechselt. */
const flaum = (st: Stage, a: Actor, dx: number, dy: number, z: number): void => { const [x, y] = w2s(a.x + dx, a.y + dy, z + 1.4); N.staub(st, x, y, { r: 90, al: .45, dur: .8, farbe: [.44, .36, .46], k: .7 }); st.licht(x, y, 360, LICHT, .7, .22); };
/** Sturzflug: drei harte Haken durch die Luft, dann mit der Zange voran ins Opfer. Sie hält es kurz fest und ist wieder weg. */
function sturz(st: Stage, a: Actor, ziel: Actor, hit: number): void {
  const w = bis(a, ziel, 2.0), s = hit / .5; zeige(st, a, takte([
    { bis: .11, p: ZP.spannt, miene: 'kalt', weg: -.05, z: .5, sq: 1.08 }, { bis: .20, p: ZP.spannt, wisch: true, miene: 'kalt', weg: .14, z: 2.1, rot: .12 }, { bis: .30, p: ZP.stuerzt, wisch: true, miene: 'kalt', weg: .36, z: .9, rot: -.12 }, { bis: .36, p: ZP.spannt, miene: 'kalt', weg: .44, z: 2.0 },
    { bis: .42, p: ZP.l1, miene: 'kalt', weg: .74, z: 1.1, fliegt: true, gross: 1.03 }, { bis: .48, p: ZP.stuerzt, wisch: true, miene: 'kalt', weg: .98, z: .35, fliegt: true, gross: 1.05 }, { bis: .72, p: ZP.schnappt, miene: 'kalt', weg: 1, z: .30, zittert: 1.4, sq: .9, gross: 1.1 }, { bis: .92, p: ZP.l2, wisch: true, miene: 'kalt', weg: .90, z: .7, gross: 1.06 },
    { bis: 1.02, p: ZP.spannt, wisch: true, miene: 'mild', weg: .52, z: 2.2 }, { bis: 1.12, p: ZP.spannt, wisch: true, miene: 'mild', weg: .26, z: .8 }, { bis: 1.24, p: ZP.spannt, miene: 'mild', weg: 0, z: .9 }], hit), w, .25 * s);
  for (const [t, k, z] of [[.11, .14, 2.1], [.20, .36, .9], [.30, .44, 2], [.92, .52, 2.2], [1.02, .26, .8]] as const) st.after(t * s, () => flaum(st, a, w[0] * k, w[1] * k, z));
}
/** Alle 1/12 Sekunde ein neues Blatt. Im Tod zerfällt sie zu Motten, sie stirbt ja nicht wirklich. */
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), q = c?.n === 'a' ? t - c.t0 : -1, packt = !!c && q >= 0 && q < c.hit + c.hold + c.back * .35, zieht = !!c && q >= 0 && !packt && q < c.hit + c.hold + c.back, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead;
  const J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), b = J?.key ?? String(Math.floor(t * (packt || zieht ? 24 : 12)) * 8 + (matt ? 1 : packt ? 3 : zieht ? 2 : zuckt ? 4 : 0)); if (b !== blatt) {
    blatt = b; const S = Math.max(.6, 1.5 * st.r.quality);
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, S, HB) : F.male(matt ? ZP.matt : packt ? ZP.pack : zieht ? ZP.zieh : zuckt ? ZP.zuck : ZP.ruhe, x, y, 1 / 12, t, S, HB)); augen = F.augen(); s.maul = F.ort('maul', [-73, -83]); s.hals = F.ort('hals', [-2, -190]); }
  if (eigen) die = 0;
  // Sie steht nie ganz still in der Luft, alle paar Sekunden zählt sie Zähne oder schießt ein Stück zur Seite
  if (!a.dead && !matt && !st.calm) { y -= 13 + 6 * Math.sin(t * 2.3); if (!J && !matt && !c && t > laune) { laune = t + 6.5; if (Math.floor(t) % 2) zeige(st, a, [{ bis: 1.5, p: ZP.zaehlt, miene: 'mild' }], [0, 0], .12); else zeige(st, a, [{ bis: .10, p: ZP.spannt, z: .7 }, { bis: .20, p: ZP.spannt, weg: 1, z: .3 }, { bis: .34, p: ZP.spannt, weg: 1.3, z: .9 }, { bis: .46, p: ZP.spannt, weg: 0, z: .4 }], [1.1, .5], .2); } }
  const L: [number, number, number] = [.85, .16, .66], k = (1 - die) * born * da, m = a.scale * (J?.gross ?? 1), puls = st.calm ? 1 : .9 + .1 * Math.sin(t * 3.1);
  if (wach(st, a) && (J || !matt)) for (const [u, v] of augen) { st.r.add.glow(x + u * m, y + v * m, 11, [1, .10, .82], .6 * puls, .45); st.r.add.glow(x + u * m, y + v * m, 3.2, [1, .80, .98], 1.4 * puls, .7); }
  st.r.lights.push({ x, y: y - 130, r: 430, s: .42 * k, c: L }); st.r.add.glow(x, y + 4, 170, L, .13 * k, .16);
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: o.rot, sq: o.sq, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .55), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .78 * nachglut(st, a) : matt ? .2 : .78 + .07 * s.karten.length + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA });
  if (!a.dead) halsband(st, a, sy, born);
}
/** Echte Motten kreisen um sie wie um eine Laterne, die Bahn mal vor, mal hinter ihr. Am Ende gehen sie in ihrem Schwarm auf. */
const FALTER = HB.n + 130;
function umkreist(st: Stage, a: Actor): void {
  const M = Array.from({ length: st.calm ? 4 : 9 }, (_, i) => ({ ph: i * 2.39, v: .55 + .13 * (i * 7 % 5), rx: 120 + 24 * (i * 5 % 6), h: 90 + 34 * (i * 3 % 7), s: .10 + .022 * (i * 4 % 5), f: 8 + i % 4 }));
  for (let k = 0; k < 4 && blaetter.length; k++) { const c = blaetter[10 + k]! as Zeichnung; c.gemalt = true; st.r.heroPic(FALTER + k, c); }
  st.run(1e9, () => { if (a.dead || a.al < .05) return; const [x, y] = a.at(0), t = st.t; for (const [i, m] of M.entries()) { const w = m.ph + t * m.v * (i % 2 ? 1 : -1), hin = Math.sin(w), px = x + m.rx * Math.cos(w) + 14 * Math.sin(t * 2.7 + i * 1.9), py = y - m.h + 16 * hin + 11 * Math.sin(t * 5.1 + i * 2.3), f = [0, 1, 2, 1, 0, 3][Math.floor(t * m.f * 1.6 + i) % 6]!;
    ding(st, FALTER + f, px, py, y + (hin > 0 ? 8 : -8), m.s * (1 + .18 * hin), .5 * Math.cos(w * 1.3 + i) * (i % 2 ? 1 : -1), 1, .75 + .25 * hin); } });
}
/** Motten steigen auf, wo sie stand. */
function motten(st: Stage, a: Actor): void {
  const [x, y] = a.at(0), r = (u: number, v: number) => u + (v - u) * Math.random(), M = Array.from({ length: st.calm ? 12 : 34 }, (_, i) => ({ x: x + r(-85, 85), y: y - r(15, 260), vx: r(120, 520) * (i % 2 ? 1 : -1), vy: -r(60, 330), d: r(.05, .8), f: r(9, 14), s: r(.085, .15) }));
  for (let k = 0; k < 4 && blaetter.length; k++) st.r.heroPic(MOTTE + k, blaetter[10 + k]!); N.rauch(st, x, y - 120, { r: 120, weit: 90, n: 4, steig: 60, al: .55, dur: 1.9, farbe: [.30, .25, .30], delay: .15 }); N.staub(st, x, y, { r: 190, al: .5, dur: 1.5, farbe: STAUB, delay: .3 }); st.licht(x, y - 150, 620, LICHT, 1.1, 1.8);
  // Flügelschlag: offen, halb, zu, halb
  st.run(3.6, q => { for (const [i, n] of M.entries()) { const k = (q - n.d) / 2.7; if (k <= 0 || k >= 1) continue; const f = [0, 1, 2, 1, 0, 3][Math.floor(q * n.f * 1.8 + i) % 6]!, w = k * k * (1.6 - .6 * k), px = n.x + n.vx * w + 26 * Math.sin(q * 3.4 + i) * Math.min(1, k * 4), py = n.y + n.vy * (.35 * k + .65 * w) + 12 * Math.sin(q * 8 + i); ding(st, MOTTE + f, px, py, 1.1e4 + i, n.s, (n.vx / 520) * .8 + .35 * Math.sin(q * 4 + i), Math.min(1, k * 9, (1 - k) * 3.5), .55); } st.r.lights.push({ x, y: y - 220, r: 760, s: .5 * (1 - q / 3.6), c: LICHT }); });
}

/** Der lange Griff: Sie holt aus, stößt die Zange vor und stemmt sich dann mit dem ganzen Körper nach hinten. */
function greiftAus(st: Stage, a: Actor, hit: number, halten: number, zurueck: number): void {
  const s = Math.min(1, hit / .3); zeige(st, a, [{ bis: hit * .16, p: ZP.spannt, miene: 'kalt', z: .35 }, { bis: hit * .16 + .07 * s, p: ZP.pack, wisch: true, miene: 'kalt', weg: 1 }, { bis: hit + .06, p: ZP.pack, miene: 'kalt', weg: 1 }, { bis: hit + .13, p: ZP.reisst, wisch: true, miene: 'kalt', weg: -.4, z: .15 }, { bis: hit + halten, p: ZP.reisst, miene: 'kalt', weg: -.4, z: .15, zittert: 1.6 }, { bis: hit + halten + zurueck, p: ZP.zieh, miene: 'kalt', weg: -.7, z: .5, fliegt: true }], [-.6, 0], .2);
}
/** Maßstab der Zange, damit sie das Opfer ganz umfasst. */
const griff = (z: Actor): number => klemm(z.size * z.scale * .5, .7, 1.7);
const brust = (z: Actor): P2 => z.at(z.size * .5);
/** Stahl schlägt zu: Funken, Knochensplitter, Staub unter den Füßen. */
function packen(st: Stage, z: Actor, k: number): void {
  const [x, y] = brust(z), b = z.at(0)[1]; N.funken(st, x + 40, y - 20, 22, { pal: STAHL, boden: b, tempo: [240, 1150], k }); N.splitter(st, x, y, b, 7, { stoff: 'knochen', r: [4, 11], kraft: .7, k }); N.staub(st, x, b, { r: 210 * k, al: .6, farbe: STAUB, k }); st.welle(x, y, 420 * k, 12 * k, .4); st.licht(x + 30, y - 40, 720, LICHT, 1.1 * k, .5);
}
export const FEE_BILD: Chefbild = {
  look: { sprite: 'zahnfee', size: 4.1, scale: 1.32, shadow: 82 }, platz: id => id === 'zahnfee' ? [7.0, .4] : undefined, intro: INTRO_ZAHNFEE,
  raeume: () => { karten.clear(); figur?.frei(); },
  lade: st => laedt ??= (async () => { const f = await new Blattfigur('zahnfee').lade(); await dinge(st); figur = f; st.maler.set('zahnfee', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  hit: .5, abschied: 4.1,
  aufbau(f) { blatt = ''; art = 1; laune = f.st.t + 5; antreten(f.st, 'zahnfee'); { const A = [...f.st.actors.values()].find(a => a.sprite === 'zahnfee'); if (A) umkreist(f.st, A); } void aufnehmen(f.st, f.c.troops.map(t => t.id)); for (const c of f.c.cards) void karte(c); },
  schlag(f, A, ziel, hit) { const st = f.st, voll = st.tempo < 4 && !st.calm; art = voll ? 1 - art : 0; sfx.zange(hit);
    if (art) sturz(st, A, ziel, hit); else { greiftAus(st, A, hit, .40, .30); zugriff(st, A, () => brust(ziel), hit, .40, .30, griff(ziel)); }
    st.after(hit, () => { durchleuchten(st, ziel, .44); packen(st, ziel, .8); const [x, y] = brust(ziel); bossbild(st, x, y, LICHT, 'zange', art ? 2.7 : 3.0); }); },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), K_ = s.karten ?? [];
    if (s.was === 'zange') {
      const id = K_.at(-1)!, platz = [0, 1, 2].find(p => !S.karten.some(k => k.platz === p)) ?? 0, halt = .56, zur = .44, z = () => brust(st.hero); greiftAus(st, A, vor, halt, zur); sfx.zange(vor); zugriff(st, A, z, vor, halt, zur, griff(st.hero)); const da = st.t + vor + halt + zur; S.karten.push({ id, platz, da });
      st.after(vor, () => {
        const c = karten.get(id); if (c) st.r.heroPic(KARTE + platz, c); durchleuchten(st, st.hero, halt - .08); packen(st, st.hero, 1); st.shake(9);
        // Die Karte kommt aus der Brust und wird zum Halsband gezogen
        st.run(halt + zur, q => { const k = weich(klemm((q - halt) / zur)), e = band(st, A, STELLE[S.karten.findIndex(k => k.platz === platz)] ?? 0), a = z(), g = klemm((q - halt + .16) / .2), v = mix([a[0], a[1] - 62], [e[0], e[1] + 9], k); zeigeKarte(st, platz, [v[0], v[1] - 60 * Math.sin(k * Math.PI)], (1.5 - .54 * k) * aus(g), .12 * Math.sin(q * 9) * (1 - k), g, 1.2e4); st.r.add.glow(v[0], v[1] + 34, 80, ROSA[1], .35 * g); });
      });
      st.after(vor + halt + zur, () => { S.halt = s.wert!; S.ruck = st.t; S.wucht = .8; sfx.halsband(); });
      f.ui.banner(`„${CARDS[id].name}“ ist weg`, S.karten.length > 1 ? `${S.karten.length} Karten hängen an ihrem Halsband.` : 'Sie hängt am Halsband. Deine Hiebe reißen es ab, Klicks am stärksten.');
    }
    if (s.was === 'locker') st.after(vor, () => {
      const alt = S.halt, w = s.krit ? 2.2 : 1, b = w2s(A.x, A.y)[1]; for (let i = s.wert!; i < alt; i++) { const p = band(st, A, (i + .5) / B.zahnfee.halt * 1.84 - .92); prasseln(st, p[0], p[1], b, 1, .45 + .12 * w, [24, 30]); }
      S.halt = s.wert!; S.ruck = st.t; S.wucht = w; sfx.locker(!!s.krit); if (s.krit) { const p = band(st, A, 0); N.funken(st, p[0], p[1], 16, { pal: STAHL, boden: b, tempo: [160, 700], k: .8 }); st.licht(p[0], p[1], 420, LICHT, .9, .4); }
    });
    if (s.was === 'perlen') st.after(vor, () => {
      const alt = S.karten.map((k, i) => ({ ...k, von: band(st, A, STELLE[i]!) })), p = band(st, A, 0); S.karten = []; S.halt = 0; A.benommen = st.t + B.zahnfee.baff * WAIT; A.clip = null; zeige(st, A, [{ bis: .16, p: ZP.treffA, z: .3, zittert: 1.5 }, { bis: 1.0, p: ZP.faellt }]);
      if (st.darfBlitzen()) st.flash(p[0], p[1], 240, ROSA[1], 1.3, .34, 1.6); st.halt(.10); st.stoss(.035, p[0], p[1]); st.welle(p[0], p[1], 460, 9, .45); st.flinch(A, 1.6); st.shake(10); sfx.perlen();
      const b = w2s(A.x, A.y)[1]; prasseln(st, p[0], p[1], b, st.calm ? 12 : 30, 1, [22, 40]); N.splitter(st, p[0], p[1], b, 14, { stoff: 'knochen', r: [4, 12], kraft: 1 }); N.funken(st, p[0], p[1], 30, { pal: STAHL, boden: b, tempo: [260, 1300] }); N.rauch(st, p[0], p[1] + 30, { r: 95, weit: 110, n: 3, steig: 40, al: .5, dur: 1.4, farbe: STAUB }); N.staub(st, p[0], b, { r: 330, al: .7, farbe: STAUB }); st.licht(p[0], p[1], 1000, LICHT, 1.5, 1.1);
      alt.forEach((k, i) => st.run(.62 + .08 * i, (_, u) => { const w = weich(u), z = brust(st.hero), v = mix([k.von[0], k.von[1] + 9], [z[0], z[1] - 30], w); zeigeKarte(st, k.platz, [v[0], v[1] - (110 + 40 * i) * Math.sin(u * Math.PI)], (1 + .5 * Math.sin(u * Math.PI)) * (u > .85 ? (1 - u) / .15 : 1), -6.28 * w * (i % 2 ? 1 : -1), 1, 1.2e4); st.r.add.glow(v[0], v[1], 70, ROSA[1], .4 * (1 - u)); }));
      f.ui.banner('Das Halsband reißt', `${s.wert === 1 ? 'Deine Karte ist' : `${s.wert} Karten sind`} zurück und ${s.wert === 1 ? 'zündet' : 'zünden'} sofort. Sie ist verdutzt, jetzt trifft alles härter.`);
    });
  },
};
