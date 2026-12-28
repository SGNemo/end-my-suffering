/** Helden im Kampf als plastische Körper aus den gezeichneten Posen des Auftraggebers (`bossblatt.ts`, seine Wahl vom 25.12.: „alle drei so bauen“). Abläufe, Zeiten und Effekte bleiben, wie sie sind:
 *  Jede Haltung, die `stage.ts` verlangt, wird der nächstliegenden Zeichnung zugeordnet (Listen je Waffe unten). Nahaufnahmen, Röntgen- und Lebkuchenbild nutzen weiter das 3D-Grundmodell. */
import { Blattfigur, type Blattname, type Blattpose } from './bossblatt.ts';
import { Graeber3D } from './graeber3d.ts';
import { C_FADEN, C_NADEL, C_SPRUNG, FELDER, T_BILD, T_FELL, T_RENNT, T_LUFT, T_KNIET, T_HOCH, T_MARSCH, T_SATZ, WAFFEN, X_BILD, X_HOCH, X_PELZ, X_RENNT, X_SCHULTER, flach, haltung, type Pose, type Waffe } from './haltung.ts';
import type { Held3D } from './held3d.ts';
import type { Zeichnung } from './heldlicht.ts';
import { Prinz3D } from './prinz3d.ts';
import { Rot3D } from './rot3d.ts';
import { Russ3D } from './russ3d.ts';
import { Schneid3D } from './schneid3d.ts';
import { Trommler3D } from './trommler3d.ts';
import { SPIEL } from './spiel.ts';

/** Wie schwer jeder Wert beim Vergleich zählt: Strecken in Metern, Winkel in Grad. Gewicht und Waffe entscheiden, die Drehung zum Betrachter kaum. */
const MASS = FELDER.flatMap(([k, n]) => Array<number>(n).fill(({ x: .02, y: .008, h: 7, hr: .012, cr: .016, kr: .004, fr: 2, frr: .003, fl: 2, flr: .003, g: 3, az: .006, el: .010, ro: 0, l: .6, lf: .4, sep: .5, er: .1, elb: .1, faust: .1, wut: .2 } as Record<string, number>)[k] ?? 0));
/** Diese Winkel dürfen beliebig oft herum sein: el -270 ist dasselbe wie 90. */
const RUND = FELDER.flatMap(([k, n]) => Array<boolean>(n).fill(k === 'az' || k === 'el' || k === 'x'));
const gerade = (z: Pose): Pose => z.y < 0 ? { ...z, y: -z.y } : z;
type Muster = [Pose, Blattpose][]; const q = (b: string, lehn = 0, o: Partial<Blattpose> = {}): Blattpose => ({ b, lehn, ...o });
/** Die sieben Blätter eines Hiebs: Anlauf, Lauf, Schwung, Zug, Einschlag, Nachhall, Ende. */
const ZEITEN = [1.13, 1.36, 1.5, 1.62, 1.74, 1.9, 2.28], hieb = (w: Waffe, h: number, B: Blattpose[]): Muster => ZEITEN.map((t, i) => [haltung(w, h, t), B[i]!]), je = (P: Pose[], B: Blattpose[]): Muster => P.map((p, i) => [p, B[i]!]);

// ---------- Totengräber ----------
const G = WAFFEN.schaufel, H = (h: number, t: number) => haltung(G, h, t);
const AUS: Blattpose = { b: 'k2', lehn: -.07, sy: .975 }, SCHWUNG: Blattpose = { b: 'k2', lehn: .05, sy: 1.03 }, ZIEHT: Blattpose = { b: 'k2', lehn: .16 }, RENNT: Blattpose = { b: 'b1', lehn: .03 }, SCHULTERT: Blattpose = { b: 'o1', lehn: -.04 }, SCHWINGT: Blattpose = { b: 'o2', lehn: .05, kipp: 2 }, STEIGT: Blattpose = { b: 'b2', lehn: .02 };
const STICH: Blattpose = { b: 'h2', lehn: .07, sx: 1.03 }, NACH: Blattpose = { b: 'h2', lehn: .01, sy: .98 }, HOCH: Blattpose = { b: 'h3', lehn: .02, sy: 1.02 }, BODEN: Blattpose = { b: 'h1', lehn: .06, sy: .97, kipp: 3 }, STAND: Blattpose = { b: 'b3' }, STECKT: Blattpose = { b: 'k4', lehn: .06 }, KNIET: Blattpose = { b: 'r2' };
/** Aus den Blättern „moment“: m1 Kräfte sammeln, m2 besonderer Schlag, m3 Sprung zurück (beim Rußgänger: Ritt auf dem Besen). */
const SAMMELT: Blattpose = { b: 'm1' }, HEBT: Blattpose = { b: 'm2', lehn: .02 };
const GRAEBER: Muster = [
  [G.ruhe, { b: 'k1' }], [G.kunst[1]![1], { b: 'k4', lehn: -.03, sy: 1.02 }], [G.kunst[2]![1], { b: 't2', lehn: .05 }], ...G.kunst.slice(3, -1).map(([, z]): [Pose, Blattpose] => [z, { b: 'k3', lehn: -.10, kipp: -4 }]),
  ...[0, 1, 2, 3, 4].flatMap((h): [Pose, Blattpose][] => [[H(h, 1.13), h === 0 || h === 3 ? SCHULTERT : AUS], [H(h, 1.36), RENNT], [H(h, 1.5), h === 1 || h === 2 ? SCHWUNG : HEBT], [H(h, 1.62), ZIEHT], ...(h === 1 ? [[H(h, 1.74), STICH], [H(h, 1.9), SCHWINGT], [H(h, 2.28), { ...SCHWINGT, lehn: -.02 }]] : h === 2 ? [[H(h, 1.74), HOCH], [H(h, 1.9), HOCH], [H(h, 2.28), STAND]] : [[H(h, 1.74), BODEN], [H(h, 1.9), BODEN], [H(h, 2.28), STECKT]]) as [Pose, Blattpose][]]),
  [G.krit[0]!, SAMMELT], [G.krit[1]!, { b: 'h2', lehn: .12, sx: 1.05 }], [G.krit[2]!, STECKT],
  [G.treff[0]!, { b: 'r1' }], [G.treff[1]!, { b: 'r1', lehn: .08, sy: .97 }], [G.treff[2]!, { b: 'r1', lehn: -.16 }], [G.treff[3]!, KNIET], [G.treff[4]!, { ...KNIET, sy: 1.03, lehn: .04 }], [G.treff[5]!, { b: 'w1', lehn: -.06, kipp: -2 }],
  [G.zurueck[0]!, STECKT], [G.zurueck[1]!, { b: 'k4', sy: .94 }], [G.zurueck[2]!, { b: 'm3', lehn: -.05 }], [G.zurueck[3]!, { b: 'm3', lehn: .03 }], [G.zurueck[4]!, { b: 'r4' }], [G.zurueck[5]!, { b: 'k1', sy: .97 }],
  [SPIEL.schaufel.sieg.at(-1)!.p as Pose, { b: 'm1', lehn: .02 }],
];

// ---------- Kerzenprinz ----------
const S = WAFFEN.schwert, SM = SPIEL.schwert;
const PRINZ: Muster = [
  [S.ruhe, q('k1')], ...je(S.kunst.slice(1).map(k => k[1]), [q('b3', -.04), q('b3'), q('t1'), q('m1') /* Schwertgruß */, q('t1'), q('t1', .02), q('k1')]).filter(m => m[1]),
  ...hieb(S, 0, [q('o1', -.05, { sy: .97 }), q('h2', -.06), q('h2', -.12, { sy: 1.04 }), q('h2', .10), q('h1', .14, { sx: 1.03 }), q('o2', .07), q('o2', .02)]),
  ...hieb(S, 1, [q('k2'), q('b1', .04), q('k2', .04, { sy: .96 }), q('k2', .14), q('h1', -.02, { sy: 1.03 }), q('h1', -.08), q('b3', -.04)]),
  ...hieb(S, 2, [q('b3', -.06), q('b1', .06), q('b3', -.10, { sx: .97 }), q('h3', .02), q('h3', .10, { sx: 1.05 }), q('h3', .05), q('h1', .04)]),
  ...hieb(S, 3, [q('o1', -.03), q('b1', .04), q('b2', -.06), q('b2', .08), q('h1', .08), q('o2', .06), q('o2')]),
  ...hieb(S, 4, [q('k2', .02), q('b1', .06), q('h2', -.04), q('h2', .06), q('h3', .07), q('m2', .05), q('m2')]),
  ...je(S.krit, [q('m1'), q('h1', .15, { sx: 1.05 }), q('o2', .02)]),
  ...je(S.treff, [q('r1'), q('r2', .03), q('r2', -.05), q('r1', -.20), q('r3'), q('r2', .02, { sy: .96 }), q('w1', -.07, { kipp: -2 })]),
  ...je(S.zurueck, [q('h1', .03, { sy: .97 }), q('m3', -.03), q('m3', -.12), q('l2', -.04, { sy: .97 }), q('l2', .02), q('b3')]),
  [SM.geste[1]!.p as Pose, q('m2')], [SM.sieg.at(-1)!.p as Pose, q('m1')], [SM.matt.ruhe, q('r2')], [SM.fall.at(-1)!.p as Pose, q('r3', .03, { sy: .97 })],
];

// ---------- Rußgänger ----------
const B = WAFFEN.besen, BM = SPIEL.besen;
const RUSS: Muster = [
  [B.ruhe, q('k1')], ...je(B.kunst.slice(1).map(k => k[1]), [q('b3', -.04), q('b2'), q('b3', .04), q('b2', -.04), q('k1', .03), q('r4'), q('r4'), q('k1')]).filter(m => m[1]),
  ...hieb(B, 0, [q('o1', -.02), q('b1', .05), q('o1', -.08, { sy: 1.03 }), q('k2', .10), q('h1', .12, { sx: 1.04 }), q('h1', .06), q('h1')]),
  ...hieb(B, 1, [q('b3', -.04), q('b1', .08), q('h3', -.08), q('h3', -.02), q('h3', .06, { sx: 1.05 }), q('h3', .03), q('h3')]),
  ...hieb(B, 2, [q('k2'), q('b1', .05), q('b3', .06), q('h2', -.14), q('h2', .03, { sx: 1.05 }), q('h2'), q('b3', -.04)]),
  ...hieb(B, 3, [q('o1', .02), q('b1', .04), q('b2', -.06), q('b2', .08), q('h1', .06), q('h1'), q('b2', .02)]),
  ...hieb(B, 4, [q('b1'), q('b1', .06), q('m2', -.08), q('m2', .06), q('h1', -.10, { sy: 1.03 }), q('k2', -.06), q('o2', -.03)]),
  ...je(B.krit, [q('m1'), q('h1', .15, { sx: 1.05 }), q('b3', -.04)]),
  ...je(B.treff, [q('r1'), q('r2'), q('r1', -.25), q('r3'), q('h3', -.04), q('b3', -.08, { kipp: -3 })]),
  ...je(B.zurueck, [q('b1', .05), q('m3', -.05), q('k4', .04), q('b2', -.04), q('l2', -.05), q('k1', .02, { sy: .97 })]),
  [BM.geste[1]!.p as Pose, q('r4')], [BM.sieg[2]!.p as Pose, q('m1', .02)], [BM.matt.ruhe, q('r2')], [BM.fall[3]!.p as Pose, q('r3', .04)],
];

// ---------- Schneider ----------
const C = WAFFEN.schere, CM = SPIEL.schere;
const SCHNEID: Muster = [
  [C.ruhe, q('k1')], [C_NADEL, q('k2', .02)], [C_FADEN, q('m1')], [C_SPRUNG, q('m2', .03)], ...je(C.kunst.slice(1).map(k => k[1]), [q('m1', -.01), q('m1', .01), q('m1'), q('h1'), q('h1'), q('k1')]),
  ...hieb(C, 0, [q('k2', .03), q('m2', .04), q('o1', -.05), q('o1', .06), q('h2', .04, { sx: 1.03 }), q('h2', .01), q('h1')]),
  ...hieb(C, 1, [q('k3', -.03), q('m2'), q('m2', -.05), q('k3', .10), q('k4', .13, { sy: .97 }), q('k4', .10, { sy: .96 }), q('b2')]),
  ...hieb(C, 2, [q('o1'), q('k2', .05), q('k2', .05), q('k4'), q('k4', .05, { sx: 1.05 }), q('k4', .02), q('l2')]),
  ...hieb(C, 3, [q('m1', -.03), q('m1', -.06), q('k3', -.04), q('k3', .08), q('h2', .07, { sx: 1.03 }), q('h2', .03), q('h1')]),
  ...hieb(C, 4, [q('m1', -.04), q('m1', -.06), q('m2', -.05), q('m2', .06), q('m2', .14, { sx: 1.03 }), q('k4', .08), q('l2', -.03)]),
  ...je(C.krit, [q('m1'), q('h2', .08, { sx: 1.06 }), q('h1')]), ...je(C.treff, [q('r1'), q('r2', .02), q('b1'), q('r1', -.16), q('b2'), q('m1', -.08, { kipp: -3 })]),
  ...je(C.zurueck, [q('h1', .02), q('m2', .02), q('m2'), q('b2'), q('h1'), q('k1')]), [CM.sieg[1]!.p as Pose, q('r4')], [CM.matt.ruhe, q('r2')], [CM.fall.at(-1)!.p as Pose, q('r3')],
];

// ---------- Rotkappe ----------
/** l1 geduckte Startlage, l2 bremst, o1 holt aus, d1 wehrt ab, d2 Satz zurück, t1 und t2 stehen, r1 Knie (auch angeschlagen), r2 liegt, h1 quer durch, h2 hoch im Satz, b1 geduckter Lauf, b2 Lauf mit der Axt auf der Schulter, m1 Hand am Wolfskopf, m2 Ausfall. */
const X = WAFFEN.axt, XM = SPIEL.axt;
const RT = [q('k1', -.14, { kipp: -4 }), q('k2', -.06), q('b2', -.05), q('k1', -.24, { kipp: -6 }), q('r1'), q('h2', -.08, { kipp: -3 })];
const ROT: Muster = [
  [X.ruhe, q('k1')], [X_BILD.X_TIEF, q('k2')], [X_BILD.X_QUER, q('h1')], [X_HOCH, q('h2')], [X_RENNT, q('b1', .02)], [X_SCHULTER, q('b2')], [X_BILD.X_STOSS, q('m2')], [X_PELZ, q('m1')], [X_BILD.X_KNIET, q('r1')], [X_BILD.X_LIEGT, q('r2')],
  ...hieb(X, 0, [q('r1', -.03), q('b2', .05), q('h2', -.05, { sy: 1.03 }), q('h2', .10), q('k2', .06, { sx: 1.04, kipp: 3 }), q('k2', .02, { sy: .98 }), q('r1')]),
  ...hieb(X, 1, [q('b1', .04), q('b2', .06), q('o1', -.04), q('o1', .10), q('h1', .07, { sx: 1.05 }), q('h1', .12), q('l2', .02)]),
  ...hieb(X, 2, [q('b1', .06), q('b1', .10), q('b1', -.02), q('k2', .08), q('m2', .05, { sx: 1.04 }), q('h2', .02), q('l2', -.03)]),
  ...hieb(X, 3, [q('b1', .04), q('h2', .02), q('h2', -.08, { sy: 1.04 }), q('h2', .12), q('k2', .10, { sx: 1.05, kipp: 4 }), q('k2', .05, { sy: .97 }), q('r1')]),
  ...hieb(X, 4, [q('m1', .02), q('b1', .08), q('o1', -.06), q('m2', .03), q('m2', .12, { sx: 1.05 }), q('h1', .08), q('m2', -.02)]),
  ...je(X.krit, [q('m1'), q('m2', .13, { sx: 1.07 }), q('k1', -.03)]), ...je(X.treff, RT),
  ...je(X.zurueck, [q('r1', .02), q('b1', .05), q('b2', .03), q('r1', -.05), q('k2', -.03), q('k1')]), [XM.fall.at(-1)!.p as Pose, q('r2')],
];
/** Mit dem Wolfskopf hat sie eigene Zeichnungen: w1 lauert, w2 springt mit den Händen voran (Axt auf dem Rücken), w3 tiefer Hieb, w4 Satz mit der Axt, w5 heult, w6 getroffen, w7 zieht ihn über, w8 nimmt ihn ab. Nur besiegt (r2) fällt er ab. */
const WOLF: Record<string, Blattpose> = { k1: q('w1'), k2: q('w3', .02), h1: q('w3'), h2: q('w4'), b1: q('w2'), b2: q('w2', .03), m1: q('w5'), m2: q('w3', .04), r1: q('w1', 0, { sy: .97 }), l1: q('w1', .04, { sy: .94 }), l2: q('w3', -.05), o1: q('w4'), d1: q('w6', .06), d2: q('w4', -.08), t1: q('w1'), t2: q('w5') };
const alsWolf = new Map<Blattpose, Blattpose>(), UEBER = q('w7'), HEULT = q('w5'), AB = q('w8');
/** Zeichnungen, die für einen Augenblick dem Kopf weichen: Wer gerade zuschlägt oder rennt, tut das weiter. */ const RUHIG = new Set(['k1', 'r1', 'm1', 't1', 't2']);
/** seit: Sekunden, seit sie ihn übergezogen oder abgesetzt hat. */
function wolf(b: Blattpose, an: boolean, seit: number): Blattpose {
  const T = RT.includes(b); if (!T && RUHIG.has(b.b)) { if (an && seit < .95) return seit < .3 ? UEBER : HEULT; if (!an && seit < .7) return AB; }
  const W = an ? T ? q('w6') : WOLF[b.b] : undefined; if (!W) return b;
  let z = alsWolf.get(b); if (!z) { z = { ...b, ...W, lehn: (T ? .5 : 1) * (b.lehn ?? 0) + (W.lehn ?? 0) }; alsWolf.set(b, z); } return z;
}

// ---------- Trommler ----------
/** l1 rennt, l2 bremst, o2 schwingt aus, w1 Trommel als Schild, w2 weicht aus, t1 dreht den Stock, t2 hebt die Hand, k1 steht, ein Stock oben, k2 tiefer Ausfall, r1 umklammert die Trommel (die Mütze fliegt), r2 über ihr zusammengesunken, h1 Stoß geradeaus, h2 und m1 beide Stöcke hoch gekreuzt, b1 Marschtritt, b2 Satz, m2 hämmert auf das Fell, b3 rennt mit der Trommel auf dem Rücken, b4 landet auf einem Knie, h3 stößt mit beiden Stöcken, h4 schlägt mit der Rückhand, m3 springt hoch, m4 kniet vor der abgestellten Trommel. */
const D = WAFFEN.trommel, DM = SPIEL.trommel, DT = [q('k1', -.12, { kipp: -4 }), q('k2', -.05), q('b1', .02), q('r1', -.06), q('r1', .05, { sy: .97 }), q('m1', -.05, { kipp: -3 })];
const TROMM: Muster = [
  [D.ruhe, q('k1')], [T_MARSCH, q('b1')], [T_SATZ, q('b2')], [T_HOCH, q('m1')], [T_FELL, q('m2')], [T_RENNT, q('b3', .02)], [T_LUFT, q('m3')], [T_KNIET, q('m4')], [T_BILD.T_STOSS, q('h1')], [T_BILD.T_AUSFALL, q('k2')], [T_BILD.T_DECKT, q('r1')], [T_BILD.T_LIEGT, q('r2')],
  ...hieb(D, 0, [q('b1', .02), q('b1', .05), q('h2', -.06, { sy: 1.03 }), q('h2', .10), q('k2', .08, { sx: 1.05, kipp: 4 }), q('k2', .03, { sy: .98 }), q('o2', .02)]),
  ...hieb(D, 1, [q('b3', .02), q('b3', .06), q('h1', -.10), q('h1', -.02), q('h3', .05, { sx: 1.05 }), q('h3', .02), q('l2', .02)]),
  ...hieb(D, 2, [q('b1', .04), q('k2', -.03), q('k2', -.09), q('h4', .04, { sx: 1.03 }), q('h4', -.02), q('h2', -.05), q('k1', -.02)]),
  ...hieb(D, 3, [q('b2', .02), q('m3', .06), q('m3', -.08, { sy: 1.03 }), q('h2', .13), q('k2', .12, { sx: 1.06, kipp: 5 }), q('k2', .06, { sy: .96 }), q('o2')]),
  ...hieb(D, 4, [q('b1', .02), q('m1', -.02), q('m1', -.06, { sy: 1.05 }), q('m1', .08), q('m4', .04, { sy: .97, kipp: 3 }), q('m4'), q('m4', -.02)]),
  ...je(D.krit, [q('m1', -.03, { sy: 1.03 }), q('m4', .05, { sx: 1.04, kipp: 3 }), q('k1')]), ...je(D.treff, DT),
  ...je(D.zurueck, [q('m1', .03), q('b2', -.10), q('b4', -.03), q('b1'), q('k1'), q('k1')]), [DM.fall.at(-1)!.p as Pose, q('r2')],
];
/** Der Trommelschlag seiner Regel: Wo er auch gerade steht, hebt er kurz beide Stöcke und schlägt aufs Fell. seit: Sekunden seit dem Schlag, davor negativ. */
const FELL_VOR = q('m1', -.05, { sy: 1.03 }), FELL = q('m2', .08, { sy: .97, kipp: 3 }), FELL_AUS = q('m2', .02), KNIET_VOR = q('m1', -.08, { sy: 1.05 }), KNIET_FELL = q('m4', .05, { sy: .96, kipp: 3 }), KNIET_AUS = q('m4'),
  /** gross: Für den Generalmarsch stellt er die Trommel ab und kniet davor. */ schlagfell = (seit: number, gross: boolean): Blattpose | null => seit < -.26 || seit > (gross ? .85 : .42) ? null : seit < -.03 ? gross ? KNIET_VOR : FELL_VOR : seit < .12 ? gross ? KNIET_FELL : FELL : gross ? KNIET_AUS : FELL_AUS;

/** Zeichnungen, in denen er steht. */
const LAUFT = new Set(['k1', 'k2', 'b3', 'r4', 'm1', 'o1', 't1', 't2']);
type Zahlen = [number[], Blattpose][];
const zahlen = (M: Muster): Zahlen => M.map(([z, b]) => [flach(gerade(z)), b]);
/** alt: Was gerade steht, bleibt im Zweifel stehen, sonst flackert er zwischen zwei Zeichnungen. */
function naechste(Z: Zahlen, z: Pose, alt: Blattpose | null): Blattpose { const a = flach(gerade(z)); let d = Infinity, b = Z[0]![1]; for (const [m, q] of Z) { let s = 0; for (let i = 0; i < m.length; i++) { const v = a[i]! - m[i]!; s += ((RUND[i] ? v - 360 * Math.round(v / 360) : v) * MASS[i]!) ** 2; } if (q === alt) s *= .7; if (s < d) { d = s; b = q; } } return b; }

/** Zeichnungen, in denen er nach links schaut. Sie werden gespiegelt: Helden schauen immer nach rechts zum Gegner (Wunsch des Auftraggebers), nur wer nach Hause läuft oder reitet, schaut dorthin. */
const LINKS: Partial<Record<Blattname, string[]>> = { prinz: ['k1', 'r2', 'r4', 'w2'], schneid: ['k1', 'h1', 'r4'] };
/** Ab dieser Drehung des Körpers (Grad) reitet er heim. Kleine Ausschläge der Federn drehen ihn nicht um. */ const HEIM = -40;

type Bau = new () => Held3D;
/** steigt: Zeichnung für alles, was halb im Boden steckt. schritte: womit er schnell nach vorn kommt, mehrere wechseln sich Schritt für Schritt ab. */
const gezeichnet = (Grund: Bau, name: Blattname, M: Muster, steigt?: Blattpose, ...schritte: Blattpose[]): Bau => { const Z = zahlen(M), links = new Set(LINKS[name]), L = schritte.length ? schritte : [{ b: 'b1', lehn: .05 }]; return class extends Grund {
  F = new Blattfigur(name); steht: Blattpose | null = null; override readonly glanz = 1.6; private vorX = 0; private laufBis = -1;
  override async lade(buf: ArrayBuffer): Promise<void> { await Promise.all([super.lade(buf), this.F.lade()]); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { if (this.nurHut) return super.male(...a); const [p, x, y, dt, t, S, w] = a, roh = this.steht = steigt && this.tief > .45 ? steigt : this.vorlage ?? this.rennt(naechste(Z, p, this.steht), x, dt, t), b = (this.takt !== null && roh.b[0] !== 'r' && roh.b !== 'm4' && schlagfell(this.takt, this.taktGross)) || (this.wolf || this.wolfSeit < 1 ? wolf(roh, this.wolf, this.wolfSeit) : roh), c = this.F.male((p.y < HEIM) !== links.has(b.b) ? { ...b, um: true } : b, x, y, dt, t, S, w) as Zeichnung; c.gemalt = false; return c; }
  /** Wer schnell nach vorn kommt, rennt: Aufrechte Zeichnungen würden sonst über den Boden gleiten. */
  private rennt(b: Blattpose, x: number, dt: number, t: number): Blattpose { const v = dt > 0 && dt < .2 ? (x - this.vorX) / dt : 0; this.vorX = x; if (v > 420) this.laufBis = t + .06; return t < this.laufBis && LAUFT.has(b.b) ? L[Math.floor(t / .11) % L.length]! : b; }
  override leuchten(): ReturnType<Held3D['leuchten']> { const F = this.F, [x0, y0] = F.ort('blatt', [0, -80]), [x1, y1] = F.ort('spitze', [30, -60]), k = Math.min(1, (Math.hypot(x1 - x0, y1 - y0) / 90) ** 2) /* kurze Köpfe wie der Besen glühen sonst weiß */, kerzen: [number, number][] = []; for (let i = 0; F.hat('kerze' + i); i++) kerzen.push(F.ort('kerze' + i, [0, 0])); return { kerzen, augen: F.augen(), schneide: Array.from({ length: 9 }, (_, i) => [x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8, k]) }; }
  /** Die Augen des Wolfskopfs, solange sie ihn trägt. */ override wolfsaugen(): [number, number][] { return this.F.hat('w0') ? [this.F.ort('w0', [0, -200]), this.F.ort('w1', [0, -200])] : []; }
  /** Das Fell seiner Trommel: Mitte und die beiden Enden der langen Achse. */ override fell(): [number, number][] { return this.F.hat('fell') ? [this.F.ort('fell', [40, -100]), this.F.ort('fell0', [0, -100]), this.F.ort('fell1', [80, -100])] : []; }
  override rauch(): [number, number] | null { return this.nurHut || !this.F.hat('hut') ? super.rauch() : this.F.ort('hut', [0, -200]); }
  override knochen(n: string): [number, number] { return n === 'head' ? this.kopf() : /Hand|Arm/.test(n) ? this.F.ort('blatt', [0, -90]) : /Foot|Leg/.test(n) ? [0, -20] : [0, -110]; }
  override wurfhand(): [number, number] | null { return this.F.hat('hand') ? this.F.ort('hand', [0, -90]) : null; }
  override kopf(): [number, number] { const [u, v] = this.F.augen()[0] ?? [10, -130]; return [u, v - 6]; }
  override frei(): void { super.frei(); this.F.frei(); }
}; };
export const GraeberBlatt = gezeichnet(Graeber3D, 'grab', GRAEBER, STEIGT, { b: 'l1', lehn: .04 }, RENNT), PrinzBlatt = gezeichnet(Prinz3D, 'prinz', PRINZ, undefined, { b: 'l1', lehn: .04 }, { b: 'b1', lehn: .05 }), RussBlatt = gezeichnet(Russ3D, 'russ', RUSS, undefined, { b: 'l1', lehn: .04 }, { b: 'b1', lehn: .05 }), SchneidBlatt = gezeichnet(Schneid3D, 'schneid', SCHNEID, undefined, { b: 'm2', lehn: .05 }), RotBlatt = gezeichnet(Rot3D, 'rot', ROT, undefined, { b: 'b1', lehn: .05 }), TrommlerBlatt = gezeichnet(Trommler3D, 'tromm', TROMM, undefined, { b: 'l1', lehn: .03 }, { b: 'b3', lehn: .03 });
