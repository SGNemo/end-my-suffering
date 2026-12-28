/** Das Irrlicht im Kampf: Köder und echtes Licht sind dieselbe kleine Flamme. Wird das echte entdeckt, lodert es groß auf und zeigt sein Gesicht, kleine Flammen kreisen darum.
 *  Die Gesichter sind die Zeichnungen des Auftraggebers (`p_blatt_irrlicht`, acht Posen aus beiden Blättern), ihre Flammen wehen im Zeichner. Nur die kleinen Flammen ohne Gesicht malt das Spiel. */
import { zerfaellt } from '../zerfall.ts';
import { ENEMY_POS, TEAL, clamp, w2s } from '../stage.ts';
import * as N from '../natur.ts';
import type { Actor, Pal, Selbstmaler, Stage } from '../stage.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_IRRLICHT } from '../intro_irrlicht.ts';
import { sfx, toeneLaden } from '../audio.ts';
import { bewege, bis, takte } from '../posen.ts';
import type { Ort } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { zunge } from '../irrlicht.ts';
import { Blattfigur } from '../bossblatt.ts';
import type { Blattpose } from '../bossblatt.ts';
import type { Chefbild, Look } from './art.ts';

type Ctx = CanvasRenderingContext2D;
/** Größe der kleinen Lichter gegen die große Flamme, Bild ist dasselbe. */
const KLEIN = .44, GROSS = 1, FARBE: V3 = [.08, .88, .76], MITTE: [number, number] = [7.4, .2], ease = (x: number) => x * x * (3 - 2 * x);
export const LICHT_LOOK: Look = { sprite: 'licht', size: 1.9, shadow: 30, float: true };

/** Umriss der Kugel, wabert langsam. */
function kugel(g: Ctx, x: number, y: number, rx: number, ry: number, t: number): void { g.beginPath(); for (let i = 0; i <= 40; i++) { const w = i / 40 * Math.PI * 2, r = 1 + .035 * Math.sin(w * 3 + t * 3.1) + .025 * Math.sin(w * 5 - t * 4.3); g.lineTo(x + Math.cos(w) * rx * r, y + Math.sin(w) * ry * r); } g.closePath(); g.fill(); }
/** Eine Flamme auf HB.w × HB.h, Kugel um 320, 322. wild: 0 ruhig .. 1 auflodernd. */
function flamme(g: Ctx, t: number): void {
  const wild = 0, gesicht = false;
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
/** Was das Licht gerade tut. `lang` reckt sich, `flach` sackt zusammen, `schaut` wendet das Gesicht nach vorn oder zurück, `lacht` im Flug mit wehenden Flammen, `schreit`, `angst` entdeckt oder getroffen, `ring` ist zerteilt und züngelt um das Opfer, `leer` verlischt, `trauer` ist fast fort. */
type Form = 'l1' | 'l2' | 'lang' | 'flach' | 'schaut' | 'lacht' | 'schreit' | 'angst' | 'ring' | 'leer' | 'trauer';
/** Welche Zeichnung wie steht. Köder und echtes Licht nehmen genau dieselben. zwei: zeigt das Gesicht von vorn. */
function haltung(form: Form | null, zwei: boolean, offen: boolean, t: number): Blattpose {
  const ruhe = zwei ? 'r1' : 'k1', bang = Math.floor(t / 1.7) % 2 ? 'r3' : 'k3', n = Math.sin(t * 1.3);
  if (form === 'l1' || form === 'l2') return { b: form }; // Blatt _ablauf: fliegt voran, bläst den Rauch weg
  if (form === 'lang') return { b: offen ? bang : ruhe, sy: 1.1, sx: .94 }; if (form === 'flach') return { b: offen ? 'k3' : ruhe, sy: .78, sx: 1.12 };
  if (form === 'schaut') return { b: zwei ? 'k1' : 'r1' }; if (form === 'lacht') return { b: 'k2', rot: -.10, sx: 1.06 }; if (form === 'schreit' || form === 'ring') return { b: 'r2', sx: 1.05, sy: 1.05 };
  if (form === 'angst') return { b: 'k3', lehn: -.10 }; if (form === 'leer') return { b: 'k4' }; if (form === 'trauer') return { b: 'r4' };
  return offen ? { b: bang, lehn: .03 * n } : { b: ruhe, rot: .025 * n, sy: 1 + .012 * Math.sin(t * 2.1) };
}
interface Bild extends Ort { p: Form | 'ruhe'; gross?: number; sicht?: number; /** Schweif nach links, für den Rückweg. */ um?: boolean; spur?: boolean }
const lauf = new WeakMap<Actor, { t0: number; T: Bild[]; tot: boolean }>(), laune = new WeakMap<Actor, number>(), spuren = new WeakMap<Actor, [number, number][]>();
/** Köder und echtes Licht nehmen genau dieselben Bilder. */
function zeige(st: Stage, a: Actor, T: Bild[], weg: [number, number] = [0, 0], nach = .1): void { lauf.set(a, { t0: st.t, T, tot: !!a.dead }); if (a.dead) a.mods = []; bewege(st, a, T, weg, nach); }
const GEHT = 5, GEHT_KLEIN = .8;
function jetzt(st: Stage, a: Actor): Bild | null {
  const t = st.t; if (a.dead && !lauf.get(a)?.tot) { if (a === boss) ende(st, a); else zeige(st, a, [{ bis: .12, p: 'angst', zittert: 1 }, { bis: .34, p: 'leer' }, { bis: .62, p: 'trauer', sicht: .7, z: .1 }, { bis: 9, p: 'trauer', sicht: 0 }]); }
  const L = lauf.get(a); if (!a.dead && a.clip?.n === 't' && t - a.clip.t0 < .1 && !(L && t - L.t0 < L.T.at(-1)!.bis)) { zeige(st, a, [{ bis: .16, p: 'angst', sq: 1.08 }, { bis: .30, p: 'flach', sq: .92 }]); return lauf.get(a)!.T[0]!; }
  if (!L) return null; const q = t - L.t0; return L.T.find(s => q < s.bis) ?? (a.dead ? L.T.at(-1)! : null);
}
/** Es lodert ein letztes Mal auf, schrumpft Bild für Bild bis auf den Docht, dann löst sich ein blauer Funke und steigt davon. */
function ende(st: Stage, a: Actor): void {
  stelle(a, true, st); a.benommen = 1e9; zeige(st, a, [{ bis: .16, p: 'angst', zittert: 1.5 }, { bis: .46, p: 'schreit', gross: 1.1 }, { bis: 1.15, p: 'leer', gross: 1.05 }, { bis: 9, p: 'trauer', gross: 1.05 }]);
  // Die Flamme geht nicht aus, sie teilt sich: lauter kleine Lichter, die über das Wasser davonziehen
  zerfaellt(st, a, { stoff: 'licht', pal: GAS, ab: 1.5, dur: 2.0, zieht: [0, 1], wind: [30, -90], hell: 1.8, n: 900 });
  st.after(3.0, () => { const [x, y] = a.at(0); const weg: [number, number][] = []; kreise(st, x, y + 6, 150, 2); st.run(2.5, (q, p) => { const k = Math.min(1, q * 8) * Math.min(1, (1 - p) * 3), hoch = 40 + 430 * p ** 1.25, X = x + 34 * Math.sin(q * 2.6) * p, Y = y - hoch, fl = .85 + .15 * Math.sin(q * 26); st.r.add.glow(X, Y, 64 * fl, FUNKE, .55 * k, 1); st.r.add.glow(X, Y, 13, [.86, .94, 1], 1.5 * k, 1); weg.push([X, Y]); if (weg.length > 26) weg.shift(); weg.forEach(([u, v], i) => st.r.add.glow(u, v, 3 + 9 * i / 26, FUNKE, .3 * k * i / 26, 1)); st.r.lights.push({ x: X, y: Y, r: 300, s: .7 * k * fl, c: FUNKE }); }); });
}
const FUNKE: V3 = [.16, .42, 1];

/** Was die Bühne über jedes Licht wissen muss. weit: 0 kleines Licht .. 1 große Flamme. */
interface Stand { gross: boolean; seit: number; von: number }
const stand = new WeakMap<Actor, Stand>(), weite = (a: Actor, t: number): number => { const s = stand.get(a); if (!s) return 0; const q = ease(clamp((t - s.seit) / .34)), z = s.gross ? 1 + .16 * Math.sin(Math.PI * clamp((t - s.seit) / .5)) : 0; return s.von + (z - s.von) * q; };
function stelle(a: Actor, gross: boolean, st: Stage): void { const von = weite(a, st.t); stand.set(a, { gross, seit: st.t, von }); a.size = gross ? 4 : LICHT_LOOK.size; a.shadow = gross ? 74 : LICHT_LOOK.shadow!; }

/** Jedes Licht hat seinen eigenen Platz im Bildspeicher, einer dazu für die kleinen Flammen ohne Gesicht. */ const PLAETZE = 8, FLAMME = HB.n + 15, PLATZ = HB.n + 114, platzVon = new WeakMap<Actor, number>(); let naechster = 0;
function maler(st: Stage, F: Blattfigur): Selbstmaler {
  const S = Math.max(.9, 1.5 * st.r.quality), C = document.createElement('canvas'); C.width = Math.round(HB.w * .5); C.height = Math.round(HB.h * .5); let fl = -1;
  const flammen = (t: number) => { const b = Math.floor(t * 12); if (b === fl) return; fl = b; const g = C.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C.width, C.height); g.setTransform(.5, 0, 0, .5, 0, 0); flamme(g, b / 12); st.r.heroPic(FLAMME, C); };
  return (a, x, y, sy, o, _die, born) => {
    const t = st.t, w = weite(a, t), c = a.clip, q = c ? t - c.t0 : 0, schlag = c?.n === 'a' ? clamp(q / c.hit) * (1 - clamp((q - c.hit - c.hold) / c.back)) : 0, J = jetzt(st, a), form = J && J.p !== 'ruhe' ? J.p : null, offen = t < a.benommen, zwei = a.phase % 1 < .5;
    const k = born * (J?.sicht ?? 1) * (a.dead ? form === 'leer' ? .5 : form === 'trauer' ? .22 : 1 : 1);
    if (!a.dead && !st.calm && !J && !c && t > (laune.get(a) ?? 0)) { const erst = !laune.has(a); laune.set(a, t + 4 + 5 * Math.random()); if (!erst) zeige(st, a, Math.random() < .5 ? [{ bis: .16, p: 'flach' }, { bis: .7, p: 'lang' }, { bis: .84, p: 'flach' }] : [{ bis: .12, p: 'flach' }, { bis: 1.5, p: 'schaut' }, { bis: 1.62, p: 'flach' }]); }
    let platz = platzVon.get(a); if (platz === undefined) platzVon.set(a, platz = PLATZ + naechster++ % PLAETZE);
    // Beim Wechsel der Zeichnung schwingen die Flammen kurz nach
    const L = lauf.get(a), seit = L && J ? t - L.t0 - (L.T[L.T.indexOf(J) - 1]?.bis ?? 0) : 9, P = haltung(form, zwei, offen || !!a.dead, t + a.phase * 3); st.r.heroPic(platz, F.einzeln(P, t + a.phase * 7, S * (w > .35 ? 1 : .6), HB, 1.6 * Math.exp(-seit * 4) * Math.cos(seit * 12) + (J?.fliegt ? 1.2 : 0)));
    const m = (KLEIN + (GROSS - KLEIN) * w) * (1 + .1 * schlag * (1 - w)) * (J?.gross ?? 1), hoch = 26 + 26 * w + (5 + 5 * w) * Math.sin(t * 1.9 + a.phase * 5), X = x, Y = y - hoch, mitte = Y - 171 * m, fk = .9 + .07 * Math.sin(t * 11 + a.phase) + .05 * Math.sin(t * 23 + a.phase * 3);
    st.r.lights.push({ x: X, y: mitte, r: 230 + 330 * w, s: (.55 + .45 * w + .4 * schlag) * k * fk, c: FARBE }); st.r.add.glow(X, mitte, (330 * m + 20) * fk, FARBE, (.20 + .2 * schlag) * k * (1 - .35 * w), .5); if (k <= 0) return;
    // Widerschein auf dem nassen Boden, zieht mit
    st.r.add.glow(X + 5 * Math.sin(t * 3 + a.phase), sy + 6, (80 + 150 * w) * fk, FARBE, .26 * k, .2);
    const bild = (platz: number, bx: number, by: number, bz: number, s: number, al: number, flip: number) => st.r.sprites.push({ atlas: 'hero', f: String(platz), x: bx, y: by, z: bz, rot: o.rot, sq: o.sq, scale: s, flip, al, hi: 1, wh: o.wh * .7, die: 0, tint: o.tint, rim: [.02, .55, .48], left: false, ghost: 0 });
    // Kleine Flammen kreisen um das entdeckte Licht, vorn und hinten
    if (w > .4 && !a.dead && !J?.fliegt && form !== 'ring') { flammen(t); for (let i = 0; i < 5; i++) { const u = t * .9 + i * 1.257, v = Math.sin(u), p = (.15 + .035 * v) * w; bild(FLAMME, X + Math.cos(u) * 185 * w, mitte + 8 + (v > 0 ? 122 : 64) * v + 179 * p + 10 * Math.sin(t * 2.3 + i * 2), sy + 30 * v, p, a.al * k * (.8 + .2 * v), i % 2 ? 1 : -1); } }
    // Zerteilt: zwei schreiende Gesichter jagen mit ihren Flammen eng um das Opfer, vor und hinter ihm
    if (form === 'ring') { flammen(t); const u0 = t - lauf.get(a)!.t0, r = 140 - 60 * clamp((u0 - .3) / .5) + 6 * Math.sin(t * 9), p = .30 + .22 * w; for (let i = 0; i < 10; i++) { const kopf = i % 5, j = i < 5 ? 0 : 1, u = u0 * 9.5 + j * Math.PI - kopf * .24, v = Math.sin(u), bx = x + Math.cos(u) * r, by = y - 34 + v * r * .30 - 24 * Math.sin(u * .5 + i), al = a.al * born * (1 - .2 * kopf); if (kopf) bild(FLAMME, bx, by + 45 * p, sy + 60 * v, p * (1 - .15 * kopf), al, j ? 1 : -1); else bild(platz, bx, by + 20, sy + 60 * v + 1, .42 + .16 * w, al, v > 0 ? 1 : -1); } return; }
    const flip = J?.um ? -1 : 1, al = a.al * born * (J?.sicht ?? 1), Q = spuren.get(a) ?? [];
    if (J?.spur) Q.forEach(([u, v], i) => bild(platz, u, v, sy - 3 + i, m * (.7 + .1 * i), al * (.14 + .12 * i), flip)); spuren.set(a, [...Q.slice(-2), [X, Y]]);
    bild(platz, X, Y, sy, m, al, flip);
  };
}

/** Komet: sackt zusammen, reckt sich, schießt flach durch das Opfer und kommt zerfasert zurück. */
function komet(st: Stage, a: Actor, ziel: Actor, hit: number): void {
  const w = bis(a, ziel, .6), s = hit / .5; zeige(st, a, takte([{ bis: .15, p: 'flach', weg: -.03, zittert: 1 }, { bis: .28, p: 'lang', weg: -.08, z: .3, sq: 1.08 }, { bis: .36, p: 'l1', weg: .30, z: .9, spur: true, fliegt: true }, { bis: .49, p: 'lacht', weg: .98, z: .35, spur: true, fliegt: true, gross: 1.12 }, { bis: .68, p: 'l2', weg: 1.02, z: .5, gross: 1.15 }, { bis: .80, p: 'lacht', weg: .96, z: .8 }, { bis: .92, p: 'lang', weg: .90, z: 1.3 }, { bis: 1.18, p: 'lacht', um: true, spur: true, weg: 0, z: .5, fliegt: true }, { bis: 1.32, p: 'flach', weg: 0 }], hit), w);
  st.after(.28 * s, () => { const [x, y] = a.at(1), b = a.at(0)[1]; N.funken(st, x, y, 9, { pal: GAS, boden: b, k: .8 }); kreise(st, x, b, 150, 2); });
}
/** Umzüngeln: teilt sich, fliegt zu beiden Seiten und kreist als Zungen eng um das Opfer, bis es zündet. */
function umzuengeln(st: Stage, a: Actor, ziel: Actor, hit: number): void {
  const w = bis(a, ziel, 0, 0), s = hit / .5; zeige(st, a, takte([{ bis: .06, p: 'flach', weg: 0 }, { bis: .18, p: 'schreit', weg: .04, z: .15, zittert: 1, gross: 1.12 }, { bis: .31, p: 'l1', weg: .92, z: .7, spur: true, fliegt: true }, { bis: .96, p: 'ring', weg: 1 }, { bis: 1.16, p: 'l2', weg: .84, z: 1.1 }, { bis: 1.32, p: 'lacht', um: true, spur: true, weg: 0, z: .5, fliegt: true }, { bis: 1.46, p: 'flach', weg: 0 }], hit), w);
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
  async lade(st) { if (!st.maler.has('licht')) st.maler.set('licht', maler(st, await new Blattfigur('irrlicht').lade())); },
  // Zu Beginn steht es allein und offen da, der erste Schritt teilt es auf
  aufbau(f) { toeneLaden('irrlicht'); const e = f.c.enemies.find(e => e.id === 'dasirrlicht'), a = e && f.st.actors.get('e' + e.uid); boss = a; vollbild = wirbelt = 0; if (!a) return; [a.x, a.y] = MITTE; stelle(a, true, f.st); stand.get(a)!.von = 1;
    // Unter jedem Licht brennt Sumpfgas auf dem Wasser, unter dem echten wie unter den Ködern gleich
    const st = f.st; let naechst = 0; st.run(1e9, () => { for (const l of st.actors.values()) { if (l.sprite === 'licht') l.geht = l === boss ? GEHT : GEHT_KLEIN; if (l.sprite !== 'licht' || l.dead || l.al < .05 || st.t < wirbelt) continue; const L = lauf.get(l), F = L && L.T.find(s => st.t - L.t0 < s.bis); if (F && (F.fliegt || (F.weg ?? 0) > .1)) continue; const [x, y] = l.at(0), w = weite(l, st.t), n = w > .35 ? 3 : 1, h = 150 + 190 * w, k = Math.min(1, Math.max(0, (st.t - l.born) * 2)) * l.al;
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
      stelle(A, false, st); A.benommen = 0; [A.x, A.y] = ENEMY_POS[s.wert!]!; for (const a of lichter) { a.mods = []; a.born = st.t - 1; } mischen(st, lichter, Math.max(.95, vor + .55)); { const d = Math.max(.95, vor + .55); wirbelt = st.t + d * .95; for (const a of lichter) zeige(st, a, [{ bis: d * .2, p: 'schaut' }, { bis: d * .92, p: 'lacht' }, { bis: d + .1, p: 'flach' }]); } sfx.lichter();
      st.after(vor, () => { const [x, y] = w2s(...MITTE, 1.4); const b = w2s(...MITTE)[1]; N.explosion(st, x, y, { r: 175, pal: GAS, rauch: NEBEL, dur: 1 }); kreise(st, x, b, 460, 4); N.rauch(st, x, b - 40, { r: 120, weit: 220, n: 5, al: .4, steig: 14, dur: 2.2, farbe: NEBEL }); });
    }
    if (s.was === 'echt') st.after(vor, () => {
      stelle(A, true, st); if (!A.dead) zeige(st, A, [{ bis: .10, p: 'flach' }, { bis: .85, p: 'angst', gross: 1.15, sq: 1.1 }]); A.benommen = 1e9; const [x, y] = A.at(1.9); if (st.darfBlitzen()) st.flash(x, y, 300, FARBE, 1.4, .4, 1.7); const b = A.at(0)[1]; N.explosion(st, x, y, { r: 250, pal: GAS, rauch: NEBEL, dur: 1.2 }); N.druck(st, x, b, 640, 1, NEBEL); kreise(st, x, b + 8, 620, 4); for (const d of [-1, 1]) N.spritzer(st, x + 60 * d, b, { r: 240, farbe: WASSER, glanz: 1, dir: d, durch: .5, boden: b }); N.funken(st, x, y, 26, { pal: GAS, boden: b }); st.shake(12); sfx.echt();
      // Die Köder weichen zurück
      for (const a of lichter) if (a !== A) st.mod(a, .7, (p, _, o) => { const k = Math.sin(Math.PI * p) * .5, d = Math.hypot(a.x - A.x, a.y - A.y) || 1; o.x += (a.x - A.x) / d * k; o.y += (a.y - A.y) / d * k; });
      f.ui.banner('Das echte Licht!', 'Kurz schutzlos, jetzt trifft alles härter.');
    });
  },
  /** Kleine Lichter tragen keine Leiste, sonst verriete sie das echte. Seine Lebensleiste steht fest vor der Gruppe. */
  leiste: a => a === boss ? { p: w2s(7.2, -3.7), w: 300 } : a.sprite === 'licht' ? null : undefined,
};
