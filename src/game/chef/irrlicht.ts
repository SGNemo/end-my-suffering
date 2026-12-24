/** Das Irrlicht im Kampf: Köder und echtes Licht sind dieselbe kleine Flamme. Wird das echte entdeckt, lodert es groß auf und zeigt sein Gesicht, kleine Flammen kreisen darum.
 *  Alles wird live gemalt (flache Farben, harte Kanten, wie die Flamme in den Bildern des Auftraggebers), zwölf Blätter je Sekunde. */
import { zerfaellt } from '../zerfall.ts';
import { ENEMY_POS, TEAL, clamp, w2s } from '../stage.ts';
import * as N from '../natur.ts';
import type { Actor, Pal, Selbstmaler, Stage } from '../stage.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_IRRLICHT } from '../intro_irrlicht.ts';
import { sfx } from '../audio.ts';
import { bewege, bis, takte } from '../posen.ts';
import type { Ort } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { AUGEN, augenpaar, linie, zunge } from '../irrlicht.ts';
import type { Chefbild, Look } from './art.ts';

type Ctx = CanvasRenderingContext2D;
/** Größe der kleinen Lichter gegen die große Flamme, Bild ist dasselbe. */
const KLEIN = .34, GROSS = 1.02, FARBE: V3 = [.08, .88, .76], MITTE: [number, number] = [7.4, .2], ease = (x: number) => x * x * (3 - 2 * x);
export const LICHT_LOOK: Look = { sprite: 'licht', size: 1.5, shadow: 22, float: true };

/** Umriss der Kugel, wabert langsam. */
function kugel(g: Ctx, x: number, y: number, rx: number, ry: number, t: number): void { g.beginPath(); for (let i = 0; i <= 40; i++) { const w = i / 40 * Math.PI * 2, r = 1 + .035 * Math.sin(w * 3 + t * 3.1) + .025 * Math.sin(w * 5 - t * 4.3); g.lineTo(x + Math.cos(w) * rx * r, y + Math.sin(w) * ry * r); } g.closePath(); g.fill(); }
/** Eine Flamme auf HB.w × HB.h, Kugel um 320, 322. wild: 0 ruhig .. 1 auflodernd. */
export function flamme(g: Ctx, t: number, wild: number, gesicht: boolean): void {
  const L = 1 + .22 * wild, Z = (x: number, y: number, l: number, b: number, n: number, i: number) => zunge(g, x, y, l * L, b, n, t * .62, i);
  const aussen = () => { kugel(g, 320, 326, 92, 88, t); Z(316, 330, 292, 158, .03, 0); Z(262, 318, 158, 62, -.16, 2); Z(378, 316, 172, 66, .20, 4); Z(252, 324, 98, 38, -.42, 6); Z(390, 326, 104, 40, .42, 8); };
  g.save(); g.shadowColor = 'rgba(10,220,195,.85)'; g.shadowBlur = 26; g.fillStyle = '#02907e'; aussen(); g.shadowBlur = 0; aussen();
  g.fillStyle = gesicht ? '#0fc9b3' : '#0bd6c0'; kugel(g, 320, 340, 68, 62, t + 2); Z(312, 338, 168, 104, .02, 1); Z(276, 338, 96, 38, -.10, 3); Z(364, 336, 106, 40, .14, 5);
  // Helle Schlieren steigen durch die Flamme
  g.fillStyle = 'rgba(190,255,246,.75)'; Z(334, 262, 74, 20, .10, 7); Z(296, 236, 44, 12, -.05, 9);
  if (!gesicht) { g.fillStyle = '#dcfffa'; kugel(g, 320, 352, 26, 28, t + 1); Z(320, 350, 62, 44, 0, 1.5); }
  else { const v = g.createRadialGradient(320, 348, 10, 320, 340, 84); v.addColorStop(0, '#d2fffa'); v.addColorStop(.55, 'rgba(110,240,225,.8)'); v.addColorStop(1, 'rgba(20,205,185,0)'); g.fillStyle = v; g.fillRect(220, 240, 200, 190); }
  g.restore();
  // Fetzen lösen sich an den Seiten
  g.save(); for (let i = 0; i < 5; i++) { const q = (t * .55 + i * .37) % 1, s = i % 2 ? 1 : -1; g.globalAlpha = Math.sin(Math.PI * q); g.fillStyle = i % 3 ? '#19e6cf' : '#aefff4'; zunge(g, 320 + s * (72 + 34 * q + 10 * Math.sin(t * 3 + i)), 288 - 190 * q, 26 * (1 - .5 * q), 9 * (1 - .4 * q), s * .3, t, i); } g.restore();
}
/** Gesicht auf der großen Flamme. matt: getroffen, der Mund geht auf. offen: schutzlos, das Lächeln ist weg. */
export function gesicht(g: Ctx, augen: ReturnType<typeof augenpaar>, t: number, wut: number, matt: boolean, offen: boolean): void {
  g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(320, 322); g.scale(1, .42); const v = g.createRadialGradient(0, 0, 10, 0, 0, 112); v.addColorStop(0, 'rgba(0,112,122,.62)'); v.addColorStop(.6, 'rgba(0,112,122,.42)'); v.addColorStop(1, 'rgba(0,112,122,0)'); g.fillStyle = v; g.fillRect(-120, -120, 240, 240); g.restore();
  g.save(); g.translate(320, 326); g.scale(.62, .74); g.translate(-410, -786); augen(g, t, .8 + .2 * Math.sin(t * 4.2), 1, matt ? .45 : .8 + .7 * wut);
  // Auf Spielgröße kräftiger: Iris satter, Pupille und Lidkante dicker
  for (const a of AUGEN) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(0,150,165,.62)'; linie(g, a.m); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#01141c'; g.beginPath(); g.ellipse(a.x, a.y + 1, 6, 17, a.w * .35, 0, Math.PI * 2); g.fill(); g.fillStyle = '#eafffb'; g.beginPath(); g.arc(a.x - 9, a.y - 3, 4, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#01222b'; g.lineJoin = 'round'; g.lineWidth = 3; linie(g, a.m); g.closePath(); g.stroke(); g.lineWidth = 7; linie(g, a.m.slice(0, 10)); g.stroke(); }
  g.restore();
  g.save(); g.strokeStyle = '#02343c'; g.fillStyle = '#02343c'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath();
  if (matt) { g.ellipse(322, 378, 13, 9 + 2 * Math.sin(t * 9), 0, 0, Math.PI * 2); g.fill(); } else if (offen && wut < .3) { g.moveTo(290, 384); g.quadraticCurveTo(306, 370, 320, 379); g.quadraticCurveTo(336, 387, 356, 374); g.stroke(); } else { g.moveTo(284, 365); g.quadraticCurveTo(322, 398 + 10 * wut, 361, 366); if (wut > .3) { g.quadraticCurveTo(322, 378, 284, 365); g.fill(); } g.stroke(); } g.restore();
}

/** Was die Flamme mit ihrem Körper macht. `lang`: reckt sich, `flach`: sackt zusammen, `komet`: liegt im Flug, der Schweif rechts, `spalt`: teilt sich in zwei, `ring`: ist zerteilt und züngelt um das Opfer, `docht`: nur noch ein Rest. */
type Form = 'lang' | 'flach' | 'komet' | 'spalt' | 'ring' | 'docht';
const FORMEN: Form[] = ['lang', 'flach', 'komet', 'spalt'];
/** Malt die Flamme in einer dieser Formen, mit `mit` auch das Gesicht darauf. */
function gestalt(g: Ctx, t: number, form: Form, wild: number, gross: boolean, mit: (g: Ctx) => void): void {
  const um = (x: number, y: number, w: number, sx: number, sy: number, f: () => void) => { g.save(); g.translate(x, y); g.rotate(w); g.scale(sx, sy); g.translate(-320, -y0); f(); g.restore(); }; let y0 = 412; const F = () => flamme(g, t, wild, gross);
  if (form === 'lang') { um(320, 412, .05 * Math.sin(t * 5), .74, 1.12, F); if (gross) um(320, 368, 0, .92, 1.06, () => { g.translate(0, 46); mit(g); }); }
  else if (form === 'flach') { g.fillStyle = '#02907e'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) zunge(g, 320 + s * (70 + 34 * i), 408, 66 - 14 * i, 46, s * (.9 + .3 * i), t, i + s); um(320, 418, 0, 1.36, .60, F); if (gross) um(320, 418, 0, 1.12, .74, () => mit(g)); }
  else if (form === 'komet') { y0 = 326; um(196, 326, 1.50, .80, 1.12, F); g.fillStyle = '#0bd6c0'; for (let i = 0; i < 4; i++) { const q = (t * 2.2 + i * .27) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(330 + 250 * q, 326 + 46 * Math.sin(i * 2.4 + t * 5), 34 * (1 - q * .6), 6 * (1 - q), 0, 0, 7); g.fill(); } g.globalAlpha = 1; if (gross) { y0 = 326; um(190, 330, -.10, .86, .84, () => mit(g)); } }
  else if (form === 'spalt') { g.fillStyle = '#02907e'; g.beginPath(); g.ellipse(320, 404, 128, 16 + 3 * Math.sin(t * 9), 0, 0, 7); g.fill(); for (const s of [-1, 1]) um(320 + s * 92, 416, s * .16, .66, .82, () => flamme(g, t + s * 1.7, wild, gross));
    // Jede Hälfte nimmt ein Auge mit
    if (gross) for (const s of [-1, 1]) { g.save(); g.beginPath(); g.rect(s < 0 ? 0 : 320, 0, 320, 640); g.clip(); g.translate(s * 46, 14); mit(g); g.restore(); } }
  else if (form === 'docht') { g.save(); g.strokeStyle = '#04100f'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(320, 414); g.quadraticCurveTo(314, 380, 324, 352); g.stroke(); g.strokeStyle = 'rgba(70,190,200,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(315, 410); g.quadraticCurveTo(309, 380, 319, 353); g.stroke(); g.fillStyle = '#2f7dff'; g.shadowColor = '#2f7dff'; g.shadowBlur = 22; if (wild > 0) { zunge(g, 324, 356, 92 * wild, 34, .04, t, 3); g.fillStyle = '#d8ecff'; g.shadowBlur = 0; zunge(g, 324, 354, 46 * wild, 15, .04, t, 3); } g.restore(); }
}
interface Bild extends Ort { p: Form | 'ruhe'; gross?: number; sicht?: number; /** Schweif nach links, für den Rückweg. */ um?: boolean; spur?: boolean }
const lauf = new WeakMap<Actor, { t0: number; T: Bild[]; tot: boolean }>(), laune = new WeakMap<Actor, number>(), spuren = new WeakMap<Actor, [number, number][]>();
/** Köder und echtes Licht nehmen genau dieselben Bilder. */
function zeige(st: Stage, a: Actor, T: Bild[], weg: [number, number] = [0, 0], nach = .1): void { lauf.set(a, { t0: st.t, T, tot: !!a.dead }); if (a.dead) a.mods = []; bewege(st, a, T, weg, nach); }
const GEHT = 5, GEHT_KLEIN = .8;
function jetzt(st: Stage, a: Actor): Bild | null {
  const t = st.t; if (a.dead && !lauf.get(a)?.tot) { if (a === boss) ende(st, a); else zeige(st, a, [{ bis: .10, p: 'spalt' }, { bis: .22, p: 'flach' }, { bis: .34, p: 'flach', gross: .7 }, { bis: 9, p: 'flach', gross: .1, sicht: 0 }]); }
  const L = lauf.get(a); if (!a.dead && a.clip?.n === 't' && t - a.clip.t0 < .1 && !(L && t - L.t0 < L.T.at(-1)!.bis)) { zeige(st, a, [{ bis: .12, p: 'spalt', sq: 1.08 }, { bis: .30, p: 'flach', sq: .92 }]); return lauf.get(a)!.T[0]!; }
  if (!L) return null; const q = t - L.t0; return L.T.find(s => q < s.bis) ?? (a.dead ? L.T.at(-1)! : null);
}
/** Es lodert ein letztes Mal auf, schrumpft Bild für Bild bis auf den Docht, dann löst sich ein blauer Funke und steigt davon. */
function ende(st: Stage, a: Actor): void {
  stelle(a, true, st); a.benommen = 1e9; zeige(st, a, [{ bis: .16, p: 'spalt', zittert: 1.5 }, { bis: .34, p: 'flach' }, { bis: 9, p: 'lang', gross: 1.12, sq: 1.08 }]);
  // Die Flamme geht nicht aus, sie teilt sich: lauter kleine Lichter, die über das Wasser davonziehen
  zerfaellt(st, a, { stoff: 'licht', pal: GAS, ab: .85, dur: 2.0, zieht: [0, 1], wind: [30, -90], hell: 1.8, n: 900 });
  st.after(2.5, () => { const [x, y] = a.at(0); const weg: [number, number][] = []; kreise(st, x, y + 6, 150, 2); st.run(2.5, (q, p) => { const k = Math.min(1, q * 8) * Math.min(1, (1 - p) * 3), hoch = 40 + 430 * p ** 1.25, X = x + 34 * Math.sin(q * 2.6) * p, Y = y - hoch, fl = .85 + .15 * Math.sin(q * 26); st.r.add.glow(X, Y, 64 * fl, FUNKE, .55 * k, 1); st.r.add.glow(X, Y, 13, [.86, .94, 1], 1.5 * k, 1); weg.push([X, Y]); if (weg.length > 26) weg.shift(); weg.forEach(([u, v], i) => st.r.add.glow(u, v, 3 + 9 * i / 26, FUNKE, .3 * k * i / 26, 1)); st.r.lights.push({ x: X, y: Y, r: 300, s: .7 * k * fl, c: FUNKE }); }); });
}
const FUNKE: V3 = [.16, .42, 1];

/** Was die Bühne über jedes Licht wissen muss. weit: 0 kleines Licht .. 1 große Flamme. */
interface Stand { gross: boolean; seit: number; von: number }
const stand = new WeakMap<Actor, Stand>(), weite = (a: Actor, t: number): number => { const s = stand.get(a); if (!s) return 0; const q = ease(clamp((t - s.seit) / .34)), z = s.gross ? 1 + .16 * Math.sin(Math.PI * clamp((t - s.seit) / .5)) : 0; return s.von + (z - s.von) * q; };
function stelle(a: Actor, gross: boolean, st: Stage): void { const von = weite(a, st.t); stand.set(a, { gross, seit: st.t, von }); a.size = gross ? 4 : LICHT_LOOK.size; a.shadow = gross ? 74 : LICHT_LOOK.shadow!; }

function maler(st: Stage): Selbstmaler {
  const S = Math.max(.9, 1.5 * st.r.quality), augen = augenpaar(), blatt = () => { const c = document.createElement('canvas'); c.width = Math.round(HB.w * S); c.height = Math.round(HB.h * S); return c; }, C = blatt(), nr: (number | string)[] = [-1, -1, -1];
  const neu = (platz: number, b: number | string, f: (g: Ctx) => void) => { if (nr[platz] === b) return; nr[platz] = b; const g = C.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C.width, C.height); g.setTransform(S, 0, 0, S, 0, 0); f(g); st.r.heroPic(ort(platz), C); }, ort = (platz: number): number => HB.n + (platz < 3 ? 15 : 111) + platz;
  return (a, x, y, sy, o, die, born) => {
    const t = st.t, w = weite(a, t), c = a.clip, q = c ? t - c.t0 : 0, schlag = c?.n === 'a' ? clamp(q / c.hit) * (1 - clamp((q - c.hit - c.hold) / c.back)) : 0, zuckt = c?.n === 't' && q < c.hit + c.back, J = jetzt(st, a), form = J && J.p !== 'ruhe' ? J.p : null, tot = 0, matt = !!a.dead || zuckt, offen = t < a.benommen;
    const b = Math.floor(t * 12), var_ = Math.floor(a.phase * 3) % 2, k = born * (J?.sicht ?? 1) * (a.dead ? form === 'docht' ? t - a.dead < 2.75 ? .30 : 0 : Math.min(1, (J?.gross ?? 1) * 1.2) : 1), wild = Math.max(schlag, offen ? .25 : 0);
    if (a.dead) die = 0; if (!a.dead && !st.calm && !J && !c && t > (laune.get(a) ?? 0)) { const erst = !laune.has(a); laune.set(a, t + 4 + 5 * Math.random()); if (!erst) zeige(st, a, Math.random() < .5 ? [{ bis: .16, p: 'flach' }, { bis: .7, p: 'lang' }, { bis: .84, p: 'flach' }] : [{ bis: .14, p: 'lang' }, { bis: .85, p: 'spalt' }, { bis: .99, p: 'flach' }]); }
    const docht = a.dead && form === 'docht' ? t - a.dead < 2.75 ? 1 : 0 : wild, platz = w > .35 ? 2 : form && form !== 'ring' ? 3 + Math.max(0, FORMEN.indexOf(form)) : var_;
    if (form && form !== 'ring') neu(platz, `${b}${form}${docht}${matt ? 1 : 0}${w > .35 ? 1 : 0}`, g => gestalt(g, b / 12, form, docht, w > .35, g => gesicht(g, augen, b / 12, schlag, matt, offen))); else if (form) neu(0, b, g => flamme(g, b / 12, 0, false));
    else if (w > .35) neu(2, b * 8 + (matt ? 1 : 0) + (schlag > .3 ? 2 : 0) + (offen ? 4 : 0), g => { flamme(g, b / 12, wild, true); gesicht(g, augen, b / 12, schlag, matt, offen); }); else neu(var_, b, g => flamme(g, b / 12 + var_ * 3.7, 0, false));
    // Erlischt nach oben: wird schmal und zieht sich in die Spitze zurück
    const m = (KLEIN + (GROSS - KLEIN) * w) * (1 + .14 * schlag * (1 - w)) * (J?.gross ?? 1), hoch = (26 + 30 * w) * (a.dead ? (J?.gross ?? 1) : 1), X = x, Y = y - hoch + 45 * m, mitte = Y - 134 * m, fl = .9 + .07 * Math.sin(t * 11 + a.phase) + .05 * Math.sin(t * 23 + a.phase * 3);
    st.r.lights.push({ x: X, y: mitte, r: 210 + 330 * w, s: (.55 + .45 * w + .4 * schlag) * k * fl, c: FARBE }); st.r.add.glow(X, mitte, (300 * m + 20) * fl, FARBE, (.20 + .2 * schlag) * k * (1 - .35 * w), .5); if (k <= 0 && form !== 'docht') return;
    // Widerschein auf dem nassen Boden, zieht mit
    st.r.add.glow(X + 5 * Math.sin(t * 3 + a.phase), sy + 6, (60 + 150 * w) * fl, FARBE, .26 * k, .2);
    const bild = (platz: number, bx: number, by: number, bz: number, s: number, al: number, flip: number) => st.r.sprites.push({ atlas: 'hero', f: String(ort(platz)), x: bx, y: by, z: bz, rot: o.rot, sq: o.sq, scale: s, flip, al, hi: 1, wh: o.wh * .7, die: 0, tint: o.tint, rim: [.02, .55, .48], left: false, ghost: 0 });
    // Kleine Flammen kreisen um die große, vorn und hinten
    if (w > .4 && !a.dead && form !== 'komet' && form !== 'ring') { neu(0, b, g => flamme(g, b / 12, 0, false)); for (let i = 0; i < 5; i++) { const u = t * .9 + i * 1.257, v = Math.sin(u), p = (.15 + .035 * v) * w; bild(0, X + Math.cos(u) * 158 * w, mitte + 8 + (v > 0 ? 112 : 58) * v + 179 * p + 10 * Math.sin(t * 2.3 + i * 2), sy + 30 * v, p, a.al * k * (.8 + .2 * v), i % 2 ? 1 : -1); } }
    // Zerteilt: vier Zungen kreisen eng um das Opfer, vor und hinter ihm, und ziehen sich zusammen
    if (form === 'ring') { const L = lauf.get(a)!, u0 = t - L.t0, r = 128 - 70 * clamp((u0 - .3) / .5) + 6 * Math.sin(t * 9), p = .30 + .22 * w; for (let i = 0; i < 10; i++) { const kopf = i % 5, j = i < 5 ? 0 : 1, u = u0 * 9.5 + j * Math.PI - kopf * .24, v = Math.sin(u); bild(0, x + Math.cos(u) * r, y - 34 + v * r * .30 - 24 * Math.sin(u * .5 + i) + 45 * p, sy + 60 * v, p * (1 - .15 * kopf), a.al * born * (1 - .2 * kopf), j ? 1 : -1); } return; }
    const flip = J?.um ? -1 : w > .35 || form || a.phase % 1 < .5 ? 1 : -1, al = a.al * born * (a.dead ? form === 'docht' ? clamp((GEHT - .3 - (t - a.dead)) / .8) : 1 : 1) * (J?.sicht ?? 1), Q = spuren.get(a) ?? [];
    if (J?.spur) Q.forEach(([u, v], i) => bild(platz, u, v, sy - 3 + i, m * (.7 + .1 * i), al * (.14 + .12 * i), flip)); spuren.set(a, [...Q.slice(-2), [X, Y]]);
    bild(platz, X, Y, sy, m, al, flip);
  };
}

/** Komet: sackt zusammen, reckt sich, schießt flach durch das Opfer und kommt zerfasert zurück. */
function komet(st: Stage, a: Actor, ziel: Actor, hit: number): void {
  const w = bis(a, ziel, .6), s = hit / .5; zeige(st, a, takte([{ bis: .15, p: 'flach', weg: -.03, zittert: 1 }, { bis: .28, p: 'lang', weg: -.08, z: .3, sq: 1.08 }, { bis: .36, p: 'komet', weg: .30, z: .9, spur: true, fliegt: true }, { bis: .49, p: 'komet', weg: .98, z: .35, spur: true, fliegt: true, gross: 1.12 }, { bis: .62, p: 'flach', weg: 1.02, z: .5, gross: 1.15 }, { bis: .80, p: 'spalt', weg: .96, z: .8 }, { bis: .92, p: 'lang', weg: .90, z: 1.3 }, { bis: 1.18, p: 'komet', um: true, spur: true, weg: 0, z: .5, fliegt: true }, { bis: 1.32, p: 'flach', weg: 0 }], hit), w);
  st.after(.28 * s, () => { const [x, y] = a.at(1), b = a.at(0)[1]; N.funken(st, x, y, 9, { pal: GAS, boden: b, k: .8 }); kreise(st, x, b, 150, 2); });
}
/** Umzüngeln: teilt sich, fliegt zu beiden Seiten und kreist als Zungen eng um das Opfer, bis es zündet. */
function umzuengeln(st: Stage, a: Actor, ziel: Actor, hit: number): void {
  const w = bis(a, ziel, 0, 0), s = hit / .5; zeige(st, a, takte([{ bis: .10, p: 'lang', weg: 0, z: .15 }, { bis: .18, p: 'spalt', weg: .04, sq: .92 }, { bis: .31, p: 'spalt', weg: .92, z: .7, spur: true, fliegt: true }, { bis: .96, p: 'ring', weg: 1 }, { bis: 1.08, p: 'lang', weg: .84, z: 1.1 }, { bis: 1.32, p: 'komet', um: true, spur: true, weg: 0, z: .5, fliegt: true }, { bis: 1.46, p: 'flach', weg: 0 }], hit), w);
  st.after(.31 * s, () => st.run(.6 * s, (q, p) => { const [x, y] = ziel.at(0); for (let i = 0; i < 4; i++) { const u = q * 9.5 + i * 1.57; N.feuer(st, x + Math.cos(u) * 84, y + 6 + 24 * Math.sin(u), 150, { pal: GAS, breite: 58, amp: .55 * Math.sin(Math.PI * p), saat: i * .23 }); } }));
}
let wechsel = 0, vollbild = 0, /** So lange wirbeln die Lichter, da brennt kein Gas unter ihnen. */ wirbelt = 0;

/** Alle Lichter tauchen zur Mitte, wirbeln umeinander und fliegen auf ihre Plätze. Von wo eines kommt, sieht danach niemand mehr. */
function mischen(st: Stage, A: Actor[], dur: number): void {
  A.forEach((a, i) => { const [zx, zy] = [a.x, a.y], von = alt.get(a) ?? MITTE, w0 = i / A.length * 6.283; alt.delete(a);
    st.mod(a, dur, (p, _, o) => { const rein = ease(clamp(p / .42)), raus = ease(clamp((p - .5) / .5)), w = w0 + p * 9, r = .75 * Math.sin(Math.PI * clamp(p * 1.05)); const mx = MITTE[0] + Math.cos(w) * r, my = MITTE[1] + Math.sin(w) * r * .8; const vx = von[0] + (mx - von[0]) * rein, vy = von[1] + (my - von[1]) * rein; o.x += vx + (zx - vx) * raus - zx; o.y += vy + (zy - vy) * raus - zy; o.z += .7 * Math.sin(Math.PI * p); }); });
}
/** Platz vor dem Mischen. */ const alt = new Map<Actor, [number, number]>();
let boss: Actor | undefined;

/** Gas brennt blau am Rand und fast weiß im Kern. */ const GAS: Pal = [[.80, 1, .98], [.08, .72, .86], [.02, .16, .55]], WASSER: V3 = [.05, .13, .14], NEBEL: V3 = [.24, .36, .38];
/** Ein Ring läuft über das Wasser, flach wie der Boden. */
const kreise = (st: Stage, x: number, y: number, r: number, n = 3): void => { for (let i = 0; i < n; i++) st.ring(x, y, 12, r * (1 + .25 * i), [.30, .85, .88], .9 + .2 * i, .26, .34, .16 * i); };

export const IRRLICHT_BILD: Chefbild = {
  look: LICHT_LOOK, intro: INTRO_IRRLICHT, hit: .5, abschied: 4.4,
  async lade(st) { if (!st.maler.has('licht')) st.maler.set('licht', maler(st)); },
  // Zu Beginn steht es allein und offen da, der erste Schritt teilt es auf
  aufbau(f) { const e = f.c.enemies.find(e => e.id === 'dasirrlicht'), a = e && f.st.actors.get('e' + e.uid); boss = a; vollbild = wirbelt = 0; if (!a) return; [a.x, a.y] = MITTE; stelle(a, true, f.st); stand.get(a)!.von = 1;
    // Unter jedem Licht brennt Sumpfgas auf dem Wasser, unter dem echten wie unter den Ködern gleich
    const st = f.st; let naechst = 0; st.run(1e9, () => { for (const l of st.actors.values()) { if (l.sprite === 'licht') l.geht = l === boss ? GEHT : GEHT_KLEIN; if (l.sprite !== 'licht' || l.dead || l.al < .05 || st.t < wirbelt) continue; const L = lauf.get(l), F = L && L.T.find(s => st.t - L.t0 < s.bis); if (F && (F.p === 'komet' || (F.weg ?? 0) > .1)) continue; const [x, y] = l.at(0), w = weite(l, st.t), n = w > .35 ? 3 : 1, h = 150 + 190 * w, k = Math.min(1, Math.max(0, (st.t - l.born) * 2)) * l.al;
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, s = (i * .37 + l.phase * .16) % 1; N.feuer(st, x + u * 74, y - 16 - 26 * w - 6 * (1 - u * u), h * (.62 + .38 * (1 - Math.abs(u))) * (.9 + .16 * Math.sin(st.t * 3.1 + i * 2 + l.phase)), { pal: GAS, breite: h * .40, amp: .5 * k, saat: s, tempo: .8, neigung: .10 * u }); } }
      if (st.t > naechst) { naechst = st.t + 1.1; for (const l of st.actors.values()) if (l.sprite === 'licht' && !l.dead) { const [x, y] = l.at(0); kreise(st, x, y + 8, 90 + 90 * weite(l, st.t), 1); } } }); },
  /** Zwei Angriffe im Wechsel, egal welches Licht gerade dran ist: Köder und echtes Licht greifen gleich an. */
  schlag(f, A, ziel, hit) {
    const st = f.st, p = A.at(1.2), e = ziel.at(ziel.size * .5), b = ziel.at(0)[1], voll = st.tempo < 4, k = A === boss && weite(A, st.t) > .35 ? 1.3 : 1; if (!voll || st.calm) { st.jab(A, hit, .5); N.kugel(st, p, e, hit, { r: 44 * k, pal: GAS, bogen: 70, licht: false }); } else if (wechsel = 1 - wechsel) komet(st, A, ziel, hit); else umzuengeln(st, A, ziel, hit); laune.set(A, st.t + 5);
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); if (voll && st.t > vollbild) { vollbild = st.t + 2.2; bossbild(st, x, y, FARBE, 'gas', wechsel ? 3.0 : -1.57); } N.explosion(st, x, y, { r: 170 * k, pal: GAS, rauch: NEBEL, dur: .9 }); kreise(st, x, b + 10, 260 * k); if (!voll) return; N.spritzer(st, x + 30, b - 10, { r: 150 * k, farbe: WASSER, glanz: 1, dir: -1, durch: .5, boden: b });
      // Gas brennt am Boden weiter, bis es verpufft
      st.run(1.3, (q, u) => { for (let i = 0; i < 5; i++) { const v = i / 4 * 2 - 1; N.feuer(st, x + v * 105, b + 16 - 10 * (1 - v * v), (190 - 80 * Math.abs(v)) * (1 - u) ** .6, { pal: GAS, breite: 78, amp: .7 * Math.min(1, q * 8) * (1 - u), saat: i * .21 }); } st.r.lights.push({ x, y: b - 60, r: 420, s: .8 * (1 - u), c: FARBE }); }); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, lichter = [...st.actors.values()].filter(a => a.sprite === 'licht' && !a.dead);
    if (s.was === 'lichter') {
      for (const a of lichter) alt.set(a, (s.spawned ?? []).some(e => 'e' + e.uid === a.key) ? [A.x, A.y] : [a.x, a.y]);
      stelle(A, false, st); A.benommen = 0; [A.x, A.y] = ENEMY_POS[s.wert!]!; for (const a of lichter) { a.mods = []; a.born = st.t - 1; } mischen(st, lichter, Math.max(.95, vor + .55)); { const d = Math.max(.95, vor + .55); wirbelt = st.t + d * .95; for (const a of lichter) zeige(st, a, [{ bis: d * .2, p: 'spalt' }, { bis: d * .92, p: 'lang' }, { bis: d + .1, p: 'flach' }]); } sfx.lichter();
      st.after(vor, () => { const [x, y] = w2s(...MITTE, 1.4); const b = w2s(...MITTE)[1]; N.explosion(st, x, y, { r: 175, pal: GAS, rauch: NEBEL, dur: 1 }); kreise(st, x, b, 460, 4); N.rauch(st, x, b - 40, { r: 120, weit: 220, n: 5, al: .4, steig: 14, dur: 2.2, farbe: NEBEL }); });
    }
    if (s.was === 'echt') st.after(vor, () => {
      stelle(A, true, st); if (!A.dead) zeige(st, A, [{ bis: .12, p: 'spalt' }, { bis: .55, p: 'lang', gross: 1.15, sq: 1.1 }, { bis: .70, p: 'flach' }]); A.benommen = 1e9; const [x, y] = A.at(1.9); if (st.darfBlitzen()) st.flash(x, y, 300, FARBE, 1.4, .4, 1.7); const b = A.at(0)[1]; N.explosion(st, x, y, { r: 250, pal: GAS, rauch: NEBEL, dur: 1.2 }); N.druck(st, x, b, 640, 1, NEBEL); kreise(st, x, b + 8, 620, 4); for (const d of [-1, 1]) N.spritzer(st, x + 60 * d, b, { r: 240, farbe: WASSER, glanz: 1, dir: d, durch: .5, boden: b }); N.funken(st, x, y, 26, { pal: GAS, boden: b }); st.shake(12); sfx.echt();
      // Die Köder weichen zurück
      for (const a of lichter) if (a !== A) st.mod(a, .7, (p, _, o) => { const k = Math.sin(Math.PI * p) * .5, d = Math.hypot(a.x - A.x, a.y - A.y) || 1; o.x += (a.x - A.x) / d * k; o.y += (a.y - A.y) / d * k; });
      f.ui.banner('Das echte Licht!', 'Kurz schutzlos, jetzt trifft alles härter.');
    });
  },
  /** Kleine Lichter tragen keine Leiste, sonst verriete sie das echte. Seine Lebensleiste steht fest vor der Gruppe. */
  leiste: a => a === boss ? { p: w2s(7.2, -3.7), w: 300 } : a.sprite === 'licht' ? null : undefined,
};
