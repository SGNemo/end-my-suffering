/** Der Eiserne Heinrich im Kampf. Sein Zustand steht auf seiner Brust: Das äußerste Eisenband glüht, je mehr deines Schadens darin steckt, gesprungene Bänder hängen offen, und wenn keins mehr da ist, sieht man sein Herz schlagen. Nie ein Balken.
 *  Sein Angriff ist das Wagenrad: Er schleudert es, es rollt Funken schlagend über den Boden ins Ziel und kommt im Bogen zu ihm zurück. Die Glut aus seiner Brust geht vorher sichtbar über den Arm ins Rad, dann brennt der Reif. Dazwischen rammt er mit dem Rad als Schild, ohne Bänder schlägt er damit zu.
 *  Figur: gezeichnete Posen (`HEINRICH_P`), Bänder als Flicken darauf (`tools/art/posen/baender.py`). Das Rad in der Luft ist echt gerendert (`tools/art/quellen/wagenrad.py`), es gehört nur ihm. Eigene Töne fehlen noch (Ton-KI des Auftraggebers), die Stellen sind mit TON markiert. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import BAENDER from '../blatt/heinrich_baender.json' with { type: 'json' };
import { HEINRICH_P as P, mitRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_HEINRICH } from '../intro_heinrich.ts';
import { feuer, funken, glut, rauch, splitter, staub } from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
const ROT: Pal = [[1, .90, .74], [1, .24, .08], [.42, .03, .02]], EISEN: Pal = [[1, .94, .78], [1, .48, .16], [.46, .07, .02]], ROST: Pal = [[1, .72, .48], [.74, .26, .10], [.26, .07, .03]];
/** Farbe seiner Aura als Matrix wie ROSA in stage.ts: dunkles Glutrot, die leuchtende Kante aus den Bildern des Auftraggebers. */ const AURA = [.94, 0, 0, .05, 0, 0, .05, 0, .02];
/** Bildplätze ab HB.n + 190 (bis + 194): Figur, fliegendes Rad. */ const FIGUR = HB.n + 190, RAD = HB.n + 191;
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x), aus = (x: number) => 1 - (1 - x) ** 3, rnd = (a: number, b: number) => a + (b - a) * Math.random();
/** Farbe von glühendem Eisen, 0 dunkelrot bis 1 fast weiß. */
const heissFarbe = (h: number): V3 => h < .5 ? [.45 + 1.1 * h, .03 + .54 * h, .01 + .06 * h] : [1, .30 + .95 * (h - .5), .04 + .7 * (h - .5)];

interface Stand { /** Bänder, die noch sitzen */ da: number; /** Hitze im äußersten Band, Ziel und gezeigt, 0 bis 1 */ ziel: number; heiss: number; /** Glut im Rad */ rad: number; /** so lange läuft sie dorthin */ los: number; dauer: number; /** wie oft er angriff */ n: number; herz: number; /** letzter schwerer Herzschlag */ schlag: number; brust: P2[]; mitte: P2; nabe: P2; hand: P2; augen: P2[] }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { da: B.heinrich.baender, ziel: 0, heiss: 0, rad: 0, los: -9, dauer: .3, n: 0, herz: 1e9, schlag: -9, brust: [[-10, -208], [-13, -188], [-13, -172]], mitte: [-4, -198], nabe: [50, -80], hand: [35, -125], augen: [] }); return s; };
const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };
/** Herz: zwei Stöße, dann Ruhe, etwa siebzig in der Minute. */
const poch = (t: number): number => { const q = t % .86; return Math.exp(-q * 9) * Math.min(1, q * 30) + (q > .17 ? .7 * Math.exp(-(q - .17) * 8) * Math.min(1, (q - .17) * 30) : 0); };

// ---------- Eisenbänder auf der Zeichnung ----------
let laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', flicken: HTMLImageElement | null = null, bemalt = '';
/** Malt in jede seiner Zeichnungen, welche Bänder noch sitzen und wie das äußerste glüht. Nur bei einer Änderung, in groben Stufen. */
function baender(F: Blattfigur, da: number, heiss: number): void {
  const stufe = Math.round(heiss * 6), key = `${da}|${stufe}`; if (key === bemalt || !flicken) return; bemalt = key; const Q = flicken, t = document.createElement('canvas'), o = t.getContext('2d')!, erst = 4 - da;
  F.bemale(g => { for (const f of BAENDER) {
    const [x, y] = f.an as P2, ganz = f.band >= erst; g.drawImage(Q, ganz ? 0 : f.w + 2, f.y, f.w, f.h, x, y, f.w, f.h); const h = f.band === erst ? stufe / 6 : ganz ? stufe / 24 : 0; if (!ganz || h < .02) continue;
    t.width = f.w; t.height = f.h; o.drawImage(Q, 2 * (f.w + 2), f.y, f.w, f.h, 0, 0, f.w, f.h); o.globalCompositeOperation = 'source-in'; const c = heissFarbe(h); o.fillStyle = `rgb(${c.map(v => Math.round(255 * Math.min(1, v))).join()})`; o.fillRect(0, 0, f.w, f.h); o.globalCompositeOperation = 'source-over'; g.save(); // Erst nimmt die Glut dem Eisen sein Grau, dann leuchtet sie: Nur addiert würde es rosa
    g.globalAlpha = Math.min(1, .35 + h); g.globalCompositeOperation = 'multiply'; g.drawImage(t, x, y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .12 + .55 * h; g.drawImage(t, x, y); g.restore();
  } });
}

// ---------- Das Rad ----------
let radBild: HTMLImageElement | null = null, radGlut: HTMLCanvasElement | null = null, radBlatt: Zeichnung | null = null, radKey = '';
const FELD = 256, /** Anteil des Rads an seinem Feld */ VOLL = .92;
/** Zeichnet das echte Rad: Mitte x, y, Durchmesser D, `dreh` in Umdrehungen (vorwärts rollt es nach links), `heiss` 0 bis 1. */
function rad(st: Stage, x: number, y: number, z: number, D: number, dreh: number, heiss: number, al = 1): void {
  if (!radBild || al < .02) return; const c = radBlatt ??= Object.assign(document.createElement('canvas'), { width: 320, height: 290 }) as Zeichnung, i = Math.floor((dreh % 1 + 1) % 1 * 24) % 24, key = `${i}|${Math.round(heiss * 8)}`, s = D / (FELD * 2 * VOLL);
  if (key !== radKey) { radKey = key; const g = c.getContext('2d')!, q: [number, number, number, number, number, number, number, number] = [i % 6 * FELD, Math.floor(i / 6) * FELD, FELD, FELD, 32, 17, FELD, FELD]; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, 320, 290); g.drawImage(radBild, ...q); if (heiss > .05 && radGlut) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, heiss * 1.1); g.drawImage(radGlut, ...q); } c.gemalt = true; st.r.heroPic(RAD, c); }
  st.r.sprites.push({ atlas: 'hero', f: String(RAD), x, y: y + 170 * s, z, rot: 0, sq: 1, scale: s, flip: 1, al, hi: .60 + .45 * heiss, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: heissFarbe(heiss), left: false, ghost: 0 });
  if (heiss > .05) { st.r.add.glow(x, y, D * .78, EISEN[1], .42 * heiss * al, 1); st.r.lights.push({ x, y, r: 340, s: (.25 + .75 * heiss) * al, c: heissFarbe(.35 + .4 * heiss) }); }
}
/** Der Wurf: Er lässt es los, es schlägt auf dem Boden auf, rollt Funken schlagend ins Ziel, prallt ab und kommt im hohen Bogen in seine Hand zurück. Mit Glut im Reif brennt eine Spur hinter ihm. */
function wurf(st: Stage, A: Actor, z: Actor, hit: number, heiss: number): void {
  const los = hit * .46, heim = .52, [ax, ay] = A.at(0), v = figur!.in(P.wirft, 'nabe', [-107, -89]), a: P2 = [ax + v[0] * A.scale - 10, ay + v[1] * A.scale], [zx, zb] = z.at(0), D = 146 + 26 * heiss, b: P2 = [zx + 34 + z.size * 6, zb - D * .47], weg = Math.abs(a[0] - b[0]);
  zeige(st, A, [{ bis: hit * .16, p: P.holt }, { bis: hit * .38, p: P.holtweit, sq: 1.03, zittert: heiss > .3 ? 2 : 0 }, { bis: los + .07, p: P.wirft, wisch: true, weg: .05 }, { bis: hit + .05, p: P.l2, weg: .06 }, { bis: hit + heim - .02, p: P.wartet, weg: .05 }, { bis: hit + heim + .16, p: P.faengt, sq: .97 }], bis(A, z, 2.4), .2);
  st.after(los, () => { staub(st, ax - 60, ay + 6, { r: 70, al: .4 }); /* TON: Schwung, das Rad fliegt los */ });
  let zuletzt = 0, funk = 0; const spur: P2[] = [];
  st.run(hit + heim, q => {
    const dt = klemm(q - zuletzt, 0, .05); zuletzt = q; if (q < los) return;
    if (q < hit) { // hinüber: erst der Aufschlag, dann rollt es
      const u = (q - los) / (hit - los), x = a[0] + (b[0] - a[0]) * u ** 1.12, boden = ay + (zb - ay) * u, f = klemm(u / .24), y = f < 1 ? a[1] + (boden - D * .47 - a[1]) * f * f : boden - D * .47 - 9 * Math.abs(Math.sin((u - .24) * 9)) * (1 - u), dreh = weg * u / (Math.PI * D);
      spur.push([x, y]); if (spur.length > 7) spur.shift(); spur.forEach((p, i) => { if (i < spur.length - 1 && i % 2 === spur.length % 2) rad(st, p[0], p[1], boden - 2, D, dreh, heiss, .10 + .035 * i); }); rad(st, x, y, boden, D, dreh, heiss);
      if (f >= 1) { funk += dt; while (funk > .010) { funk -= .010; funken(st, x + rnd(-8, 20), boden - 3, 2, { pal: EISEN, tempo: [260, 1150], winkel: [-.85, .02], leben: [.16, .5], boden: boden + 5 }); } if (Math.random() < dt * 30) staub(st, x + 40, boden, { r: rnd(34, 60), al: .28, dur: .7 }); if (heiss > .25) { st.r.arena.spur('glut', x, boden, 26, dt * 9 * heiss); st.r.arena.spur('russ', x, boden, 24, dt * 4 * heiss); } st.r.add.glow(x + 6, boden - 4, 46, EISEN[1], .8, .4); st.r.lights.push({ x, y: boden - 10, r: 420, s: .55 + .5 * heiss, c: EISEN[1], h: 14 }); }
      if (heiss > .25) for (let i = 0; i < 4; i++) { const w = i * 1.57 + q * 21; feuer(st, x + 24 + Math.cos(w) * D * .40, y + Math.sin(w) * D * .40 + 16, (46 + 54 * heiss), { saat: i * .27, amp: .55 + .4 * heiss, neigung: .9 }); }
    } else { // zurück: vom Opfer hochgeprallt, im Bogen heim, er steht mit offener Hand
      const u = klemm((q - hit) / heim), h = ort(A, von(A).nabe), n: P2 = [ax + v[0] * A.scale - 8, h[1]], e = u ** .92, x = b[0] + (n[0] - b[0]) * e, y = b[1] + (a[1] - b[1]) * e - (190 + 40 * heiss) * Math.sin(u * Math.PI), al = A.dead ? 1 - klemm(u * 2) : 1; rad(st, x, y, zb + (ay - zb) * u + 1, D, weg / (Math.PI * D) - u * 2.6, heiss * (1 - .8 * u), al); if (Math.random() < dt * 26 * heiss) glut(st, x, y, 2, { weit: 40, steig: 60 });
    }
  });
  st.after(los + (hit - los) * .24, () => { const x = a[0] + (b[0] - a[0]) * .2; staub(st, x, ay, { r: 80, al: .45 }); splitter(st, x, ay - 4, ay + 8, 5, { kraft: .45, winkel: [-2.9, -.8] }); st.shake(4); ton(st, 'heinrich.rollt'); });
  einschlag(st, z, hit, heiss, [b[0] - 20, b[1]]);
  st.after(hit + heim, () => { if (A.dead) return; von(A).rad = 0; const [x, y] = ort(A, von(A).hand); funken(st, x, y, 8, { pal: EISEN, tempo: [80, 420], leben: [.2, .5] }); staub(st, ax + 40, ay + 6, { r: 55, al: .35 }); st.shake(3); ton(st, 'heinrich.faengt'); });
}
/** Holz und Eisen treffen: Späne, Funken, bei Glut schlägt sie als Feuer aus dem Reif. */
function einschlag(st: Stage, z: Actor, hit: number, heiss: number, wo?: P2): void {
  st.after(hit, () => { const [x, y] = wo ?? z.at(z.size * .5), b = z.at(0)[1]; funken(st, x, y + 20, 26 + Math.round(26 * heiss), { pal: EISEN, tempo: [220, 1300], winkel: [2.2, 4.4], boden: b, leben: [.3, 1] }); splitter(st, x, y, b + 8, 6, { stoff: 'holz', kraft: .7, r: [3, 9] }); staub(st, x, b, { r: 130, al: .45 }); st.shake(7 + 8 * heiss); st.stoss(.03 + .02 * heiss, x, y);
    if (heiss > .25) { st.run(.8, (_, p) => { for (const d of [-44, 0, 46]) feuer(st, x + d, b + 6, (90 + 110 * heiss) * Math.min(1, p * 8) * (1 - p) ** .7, { saat: .4 + d * .01, amp: 1 - p }); }); glut(st, x, y, Math.round(26 * heiss), { weit: 90, steig: 170 }); st.r.arena.spur('glut', x, b + 4, 70, heiss); } });
}
/** Ramme: das Rad als Schild vor sich, geduckt los, quer übers Feld hinein, dann springt er zurück. */
function ramme(st: Stage, A: Actor, z: Actor, hit: number): void {
  const [ax, ay] = A.at(0), W = bis(A, z, 2.3), T: Satz[] = [{ bis: hit * .20, p: P.spannt }, { bis: hit * .44, p: P.duckt, weg: -.05, sq: .95 }, { bis: hit, p: P.rammt, weg: 1, fliegt: true }, { bis: hit + .20, p: P.steht, weg: 1.02, gross: 1.05 }, { bis: hit + .30, p: P.steht, weg: .98 }, { bis: hit + .56, p: P.faengt, weg: .10, z: .32, fliegt: true }, { bis: hit + .70, p: P.ruhe, weg: .08, sq: .96 }];
  zeige(st, A, T, W, .2); st.after(hit * .44, () => { staub(st, ax + 30, ay + 4, { r: 100, al: .5 }); splitter(st, ax + 30, ay, ay + 10, 5, { kraft: .5, winkel: [-1.4, -.2] }); });
  let nah = 0; st.run(hit, q => { if (q < hit * .5) return; const [x, y] = A.at(0); if (q - nah > .035) { nah = q; staub(st, x + 40, y + 4, { r: 46, al: .3, dur: .6 }); funken(st, x - 60, y - 2, 3, { pal: EISEN, tempo: [160, 700], winkel: [-.8, 0], boden: y + 6 }); } }); einschlag(st, z, hit, .12); st.after(hit + .56, () => { if (!A.dead) { const [x, y] = A.at(0); staub(st, x, y + 6, { r: 80, al: .45 }); st.shake(4); } });
}
/** Ohne Bänder: Er wartet nicht mehr, bis das Rad zurückkommt. Er springt heran und schlägt es im Bogen durch das Opfer. */
function hiebImZorn(st: Stage, A: Actor, z: Actor, hit: number): void {
  zeige(st, A, [{ bis: hit * .18, p: P.tobt2, sq: .95 }, { bis: hit * .34, p: P.l1, weg: .28, fliegt: true }, { bis: hit * .48, p: P.l1b, weg: .55, fliegt: true }, { bis: hit * .62, p: P.stemmt, weg: .82, z: .5, fliegt: true }, { bis: hit * .80, p: P.stemmt2, weg: .88 }, { bis: hit, p: P.schlaegt, weg: 1, wisch: true }, { bis: hit + .26, p: P.schlaegt, weg: 1.03, gross: 1.06 }, { bis: hit + .52, p: P.holt, weg: .12, z: .3, fliegt: true }, { bis: hit + .62, p: P.tobt, weg: .06 }], bis(A, z, 2.5), .2);
  const s = z.at(z.size * .5); st.run(hit + .3, q => { const k = klemm((q - hit * .78) / (hit * .22)), al = 1 - klemm((q - hit) / .3); if (k <= 0) return; let p: P2 | null = null; for (let i = 0; i <= 14; i++) { const w = -.9 + 2.5 * i / 14 * aus(k), e: P2 = [s[0] + 60 + 170 * Math.cos(w + 2.0), s[1] - 20 - 150 * Math.sin(w + .4) * -1 * .8]; if (p) st.r.lines.seg(K.SCHWEIF, p[0], p[1], e[0], e[1], 5 + 16 * i / 14, 10, ROT[0], ROT[1], ROT[2], .55 * al * i / 14); p = e; } });
  st.after(hit * .62, () => { const [x, y] = A.at(0); staub(st, x, y + 4, { r: 90, al: .45 }); st.shake(5); }); einschlag(st, z, hit, .3);
}

// ---------- Seine Schritte ----------
/** Ein gesprungenes Band: zwei gebogene Hälften, glühend an der Bruchkante, fliegen davon, springen über den Boden und kühlen dort aus. */
function halbeBaender(st: Stage, x: number, y: number, boden: number, heiss: number): void {
  for (const d of [-1, 1]) {
    const vx = d * rnd(190, 330) - 60, vy = -rnd(330, 520), G = 1500, R = 25, S: [number, number, number, number, number][] = []; let t = 0, px = x + d * 14, py = y, v = vy, u = vx, w = rnd(5, 11) * d; // Flug in Abschnitten von Aufprall zu Aufprall
    for (let i = 0; i < 4; i++) { const ziel = boden - 8 + d * 5, T = (-v + Math.sqrt(Math.max(0, v * v + 2 * G * (ziel - py)))) / G; S.push([t, px, py, u, v]); t += T; px += u * T; py = ziel; v = -(Math.abs(v + G * T)) * .34; u *= .5; }
    const ruht = 6.5, w0 = rnd(0, 6); st.run(t + ruht, q => { const i = Math.max(0, S.findLastIndex(s => q >= s[0])), s = S[i]!, e = Math.min(q, t) - s[0], X = s[1] + s[3] * e, Y = q >= t ? boden - 8 + d * 5 : s[2] + s[4] * e + G * e * e / 2, liegt = klemm((q - t + .1) / .1), W = w0 + w * Math.min(q, t) * (1 - .3 * liegt), h = heiss * Math.exp(-q * .55), al = 1 - weich(klemm((q - t - ruht + 1.6) / 1.6)), flach = 1 - .55 * liegt; let p: P2 | null = null;
      for (let n = 0; n <= 8; n++) { const a = W + n / 8 * 2.3, k: P2 = [X + R * Math.cos(a) * 1.2, Y + R * Math.sin(a) * flach - 6]; if (p) { const c = heissFarbe(h); st.r.img.seg(K.LINE, p[0], p[1], k[0], k[1], 11, 2, [.10, .09, .09], [.07, .06, .06], [.03, .03, .03], al); if (h > .04) st.r.lines.seg(K.LINE, p[0], p[1], k[0], k[1], 5.5, 9, [1, .6 + .3 * h, .3 + .4 * h], c, ROT[2], al * h * (.5 + .5 * (n / 8))); } p = k; }
      if (h > .05) { st.r.add.glow(X, Y, 42, EISEN[1], .5 * h * al, 1 - .4 * liegt); if (q < t) st.r.lights.push({ x: X, y: Y, r: 200, s: .4 * h, c: EISEN[1] }); } });
    for (const s of S.slice(1)) st.after(s[0], () => { funken(st, s[1], boden, 5, { pal: EISEN, tempo: [80, 420], winkel: [-2.8, -.3], boden: boden + 4, leben: [.2, .5] }); /* TON: Eisen klirrt */ });
  }
}
/** Ein Band springt: Alles, was es gehalten hat, bricht auf einmal aus ihm heraus. */
function springt(st: Stage, A: Actor, i: number): void {
  const [x, y] = ort(A, von(A).brust[i]!), b = A.at(0)[1]; halbeBaender(st, x, y, b + 10, 1); funken(st, x, y, 60, { pal: EISEN, tempo: [240, 1500], leben: [.3, 1.3], boden: b + 6 }); splitter(st, x, y, b + 10, 9, { stoff: 'blech', kraft: 1.1, r: [3, 9], glut: EISEN[1] });
  st.licht(x, y, 900, EISEN[1], 2, .9); if (st.darfBlitzen()) st.flash(x, y, 240, EISEN[1], 1.2, .4, 1.6); st.welle(x, y, 680, 15, .5); st.stoss(.055, x, y); st.shake(15); st.halt(.13); glut(st, x, y, 26, { weit: 110, steig: 120 });
}
/** Die Glut läuft von der Brust über den Arm ins Rad. */
function insRad(st: Stage, A: Actor, vor: number, k: number): void {
  const s = von(A); s.los = st.t; s.dauer = vor; let l = 0;
  st.run(vor + .25, q => { const u = klemm(q / vor), e = weich(u), a = s.brust[Math.min(2, 3 - Math.max(1, s.da))]!, h = s.hand, n = s.nabe, z = (f: number): P2 => { f = klemm(f) * 2; const [p, r, g] = f < 1 ? [a, h, f] as const : [h, n, f - 1] as const, b: P2 = f < 1 ? [18 * Math.sin(g * Math.PI), 0] : [0, 0]; return ort(A, [p[0] + (r[0] - p[0]) * g + b[0], p[1] + (r[1] - p[1]) * g + b[1]]); }, al = 1 - klemm((q - vor) / .25); let v: P2 | null = null;
    for (let i = 0; i <= 12; i++) { const p = z(e - .5 + .5 * i / 12); if (v && Math.hypot(p[0] - v[0], p[1] - v[1]) > .5) st.r.lines.seg(K.LINE, v[0], v[1], p[0], p[1], 2 + 5 * i / 12, 14, EISEN[0], EISEN[1], ROT[2], al * k * i / 12); v = p; } const [x, y] = z(e); st.r.add.glow(x, y, 44, EISEN[1], .9 * al * k, 1); st.r.add.glow(x, y, 13, EISEN[0], 1.0 * al * k, 1); st.r.lights.push({ x, y, r: 320, s: .8 * al * k, c: EISEN[1] }); if (q - l > .04 && u < 1) { l = q; glut(st, x, y, 2, { weit: 20, steig: 70 }); } });
  st.after(vor, () => { const [x, y] = ort(A, s.nabe); funken(st, x, y, Math.round(10 + 18 * k), { pal: EISEN, tempo: [120, 640], boden: A.at(0)[1] + 4 }); });
}

function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), q = c?.n === 'a' ? t - c.t0 : -1, ende = c ? c.hit + c.hold + c.back : 0, schlaegt = !!c && q >= 0 && q < ende, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, frei = !s.da, zorn = klemm((t - s.herz) / .6);
  s.heiss += (s.ziel - s.heiss) * .10; if (Math.abs(s.ziel - s.heiss) < .004) s.heiss = s.ziel; baender(F, s.da, s.heiss);
  const J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), S = Math.max(.6, 1.5 * st.r.quality), b = (J?.key ?? String(Math.floor(t * (schlaegt ? 24 : 12)) * 8 + (matt ? 1 : schlaegt ? 2 : zuckt ? 3 : 0))) + bemalt; if (b !== blatt) {
    blatt = b; const U = (t + 4) % 12, R = zorn > .5 ? poch(t) > .35 ? P.tobt2 : P.tobt : st.calm ? P.ruhe : mitRuhe(t, s.da === B.heinrich.baender ? P : { ...P, t1: P.senkt, t1b: P.senkt }, U < 2.4 ? P.schaut : U > 6.5 && U < 8.6 ? P.senkt : Math.floor(t * .62) % 2 ? P.atmet : P.ruhe); // Er steht wie ein Wachposten, erst ohne Bänder zuckt er im Takt seines Herzens. Die Hand auf dem Herzen (t1) verdeckt zwei Bänder, also nur, solange alle heil sind
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, S, HB) : F.male(matt ? Math.floor(t * 1.3) % 2 ? P.matt : P.matt2 : schlaegt ? q < c!.hit * .8 ? P.holt : P.schlaegt : zuckt ? P.zuck : R, x, y, 1 / 12, t, S, HB));
    s.augen = F.augen(); s.brust = ['band1', 'band2', 'band3'].map((n, i) => F.ort(n, s.brust[i]!)); s.nabe = F.ort('nabe', s.nabe); s.hand = F.ort('hand', s.hand); s.mitte = [(s.brust[0]![0] + s.brust[1]![0]) / 2 + 4, (s.brust[0]![1] + s.brust[1]![1]) / 2];
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * 2.2), L: V3 = [1, .14, .08], lebt = wach(st, a);
  if (lebt) {
    for (const [u, v] of s.augen) { st.r.add.glow(x + u * m, y + v * m, 10 + 6 * zorn, [1, .08, .05], (matt ? .3 : .6 + .5 * zorn) * puls * born, .5); st.r.add.glow(x + u * m, y + v * m, 2.4, [1, .62, .50], (matt ? .5 : 1.1) * puls * born, .7); }
    if (s.da && s.heiss > .04) { const [u, v] = s.brust[3 - s.da]!, X = x + u * m, Y = y + v * m, h = s.heiss * (st.calm ? 1 : .92 + .08 * Math.sin(t * 6)), f = heissFarbe(h); st.r.add.glow(X, Y, 34 + 26 * h, f, .62 * h * k, .55); if (h > .5) st.r.add.glow(X, Y, 15, EISEN[0], .5 * (h - .5) * k, .4); st.r.lights.push({ x: X, y: Y, r: 230, s: .75 * h * k, c: f }); if (h > .7 && !st.calm && Math.random() < .10) funken(st, X, Y, 1, { pal: EISEN, tempo: [60, 260], winkel: [-2.4, -.7], leben: [.3, .7] }); }
    if (frei) { const p = (a.dead ? 1 - klemm((t - a.dead - .9) / .7) : 1) * (st.calm ? .5 : poch(t)), g = klemm(1 - (t - s.schlag) / .5), X = x + s.mitte[0] * m, Y = y + s.mitte[1] * m; st.r.add.glow(X, Y, 26 + 14 * p, [1, .10, .06], (.34 + .75 * p + .5 * g) * k, 1); st.r.add.glow(X, Y, 8 + 4 * p, [1, .66, .46], (.30 + .7 * p) * k, 1); st.r.lights.push({ x: X, y: Y, r: 300 + 160 * p, s: (.25 + .55 * p + .6 * g) * k, c: [1, .12, .07] }); }
    if (s.rad > .04 && t > s.los + s.dauer && !matt) { const [u, v] = s.nabe, X = x + u * m, Y = y + v * m; if (!(J && (J.s.p === P.wirft || J.s.p === P.wartet))) { st.r.add.glow(X, Y, 62, EISEN[1], .62 * s.rad * k, 1); st.r.add.glow(X, Y, 16, EISEN[0], .6 * s.rad * k, 1); st.r.lights.push({ x: X, y: Y, r: 280, s: .8 * s.rad * k, c: EISEN[1] }); if (s.rad > .25) for (const d of [-1, 1]) feuer(st, X + d * 24, Y + 34, 60 + 46 * s.rad, { saat: .3 + d * .2, amp: .7 * s.rad * k }); } }
  }
  st.r.lights.push({ x, y: y - 120, r: 420, s: (.40 + .22 * zorn) * k, c: L });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .78 * nachglut(st, a) : matt ? .3 : .76 + .16 * s.heiss + .30 * zorn + (st.calm ? 0 : zorn > .5 ? .12 * poch(t) : .04 * Math.sin(t * 2.1)), auraM: AURA });
}

/** Getroffen greift er sich an die Brust, das Rad stemmt ihn. Besiegt sinkt er auf die Knie, das Herz schlägt noch zweimal, dann zerfällt alles zu Rost. */
bewegt('heinrich', {
  geht: 4.6, augenAus: 1.7,
  treff: () => [{ bis: .14, p: P.treff1, sq: 1.02 }, { bis: .34, p: P.treff2 }],
  stirbt(st, a) {
    ton(st, 'heinrich.herz');
    const s = von(a), [x, y] = a.at(0); zeige(st, a, [{ bis: .30, p: P.treff1 }, { bis: 1.1, p: P.matt }, { bis: 9, p: P.sinkt }]); st.after(.28, () => { st.shake(8); staub(st, x, y + 6, { r: 130, al: .5 }); });
    if (s.da) st.after(.34, () => { if (s.da) springt(st, a, 3 - s.da); s.da = 0; s.ziel = s.heiss = 0; }); // was noch hielt, hält nicht mehr
    for (const q of [.55, 1.15]) st.after(q, () => { s.schlag = st.t; const [u, v] = ort(a, s.mitte); st.licht(u, v, 620, ROT[1], 1.1, .5); st.welle(u, v, 420, 6, .5); });
    zerfaellt(st, a, { stoff: 'glut', pal: ROST, ab: 1.8, dur: 2.3, zieht: [0, -1], wind: [-54, 26], schwer: 60, rauch: [.16, .08, .06], hell: 1.35, eigen: .45, n: 760 });
  },
});

let gesagt = new Set<string>();
const sage = (f: Parameters<NonNullable<Chefbild['schritt']>>[0], k: string, a: string, b: string): void => { if (!gesagt.has(k)) { gesagt.add(k); f.ui.banner(a, b); } };
export const HEINRICH_BILD: Chefbild = {
  hit: .5, abschied: 5.1,
  look: { sprite: 'heinrich', size: 3.6, scale: 1.30, shadow: 110 }, platz: id => id === 'heinrich' ? [7.4, .1] : undefined, intro: INTRO_HEINRICH,
  lade: st => laedt ??= (async () => { toeneLaden('heinrich');
    const hol = async (n: string) => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; }; [figur, flicken, radBild] = await Promise.all([new Blattfigur('heinrich').lade(), hol('p_heinrich_baender'), hol('p_heinrich_rad')]); const g = await hol('p_heinrich_rad_g');
    // Die Glut liegt als helles Bild auf Schwarz: Ihre Helligkeit wird zur Deckung
    const c = radGlut = document.createElement('canvas'); c.width = g.width; c.height = g.height; const o = c.getContext('2d', { willReadFrequently: true })!; o.drawImage(g, 0, 0); const D = o.getImageData(0, 0, c.width, c.height), d = D.data; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i]!, d[i + 1]!, d[i + 2]!); d[i + 3] = m; if (m) { const f = 255 / m; d[i]! *= f; d[i + 1]! *= f; d[i + 2]! *= f; } } o.putImageData(D, 0, 0);
    st.maler.set('heinrich', (a, x, y, sy, p, die, born) => male(st, a, x, y, sy, p, die, born));
  })(),
  aufbau(f) { toeneLaden('heinrich'); blatt = bemalt = radKey = ''; gesagt = new Set(); antreten(f.st, 'heinrich'); for (const a of f.st.actors.values()) if (a.sprite === 'heinrich') stand.delete(a); },
  schlag(f, A, ziel, hit) {
    const st = f.st, s = von(A), n = s.n++, heiss = s.rad, art = heiss > .04 ? 'wurf' : !s.da ? n % 3 === 1 ? 'wurf' : 'zorn' : n % 2 ? 'ramme' : 'wurf'; if (art === 'wurf') wurf(st, A, ziel, hit, heiss); else if (art === 'ramme') ramme(st, A, ziel, hit); else hiebImZorn(st, A, ziel, hit);
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, EISEN[1], 'rad', 3.1416); });
  },
  toene: { eisenglut: 'heinrich.glueht', bandbruch: 'heinrich.band', herzschlag: 'heinrich.herz' },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), w = (s.wert ?? 0) / 100;
    if (s.was === 'eisenglut') { if (!A.dead && !st.calm && !((A.benommen ?? 0) > st.t) && !jetzt(st, A)) zeige(st, A, [{ bis: vor + .5, p: P.entbloesst }]); st.after(vor, () => { S.ziel = w; const [x, y] = ort(A, S.brust[Math.min(2, 3 - Math.max(1, s.von ?? 3))]!); funken(st, x, y, 6 + Math.round(12 * w), { pal: EISEN, tempo: [70, 420], leben: [.25, .8] }); }); sage(f, 'glut', 'Drei Eisenbänder', 'Sie fangen einen Teil deines Schadens auf und glühen. Triff schnell genug, dann springt eins.'); }
    if (s.was === 'radlast') { A.benommen = 0; if (!A.dead) zeige(st, A, [{ bis: vor * .55, p: P.entbloesst2, zittert: .4 }, { bis: vor + .12, p: P.tobt }]); insRad(st, A, vor, .5 + .5 * w); st.after(vor * .5, () => { S.ziel = w * B.heinrich.rest; }); st.after(vor, () => { S.rad = Math.max(.3, w); }); sage(f, 'rad', 'Glut im Rad', 'Er legt den aufgefangenen Schaden in seinen nächsten Hieb. Das Eisen kühlt dabei ab.'); }
    if (s.was === 'bandbruch') st.after(vor, () => { springt(st, A, Math.min(2, 2 - (s.von ?? 0))); S.da = s.von ?? 0; S.ziel = S.heiss = S.rad = 0; A.clip = null; A.benommen = st.t + B.heinrich.baff * WAIT; st.flinch(A, 1.5); f.ui.banner(S.da ? 'Ein Eisenband springt' : 'Das letzte Eisenband springt', S.da ? 'Alles, was es aufgefangen hat, trifft ihn auf einmal. Er ist kurz schutzlos.' : 'Jetzt hält nichts mehr sein Herz.'); });
    if (s.was === 'herzbruch') { A.benommen = 0; if (!A.dead) zeige(st, A, [{ bis: vor, p: P.tobt2, zittert: .8 }, { bis: vor + .25, p: P.stemmt2, wisch: true, sq: 1.05, gross: 1.05 }, { bis: vor + 1.0, p: P.stemmt, zittert: .5, gross: 1.05 }]); st.after(vor, () => { S.da = 0; S.herz = S.schlag = st.t; const [x, y] = ort(A, S.mitte), b = A.at(0)[1]; st.welle(x, y, 760, 14, .6); st.licht(x, y, 900, ROT[1], 1.9, 1.2); st.shake(12); staub(st, x, b, { r: 200, al: .5 }); glut(st, x, y, 34, { pal: ROT, weit: 160, steig: 200 }); f.ui.banner('Sein Herz bricht', 'Er wütet und trifft härter, aber jeder schwere Herzschlag kostet ihn selbst Leben.'); }); }
    if (s.was === 'herzschlag') st.after(vor, () => { S.schlag = st.t; const [x, y] = ort(A, S.mitte); st.welle(x, y, 380, 6, .45); st.licht(x, y, 520, ROT[1], .9, .5); glut(st, x, y, 9, { pal: ROT, weit: 50, steig: -40 }); });
  },
};
