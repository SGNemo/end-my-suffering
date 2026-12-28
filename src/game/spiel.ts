/** Was die Helden außer Hieb und Treffer noch spielen, je Waffe (also je Held) als Blätter wie in ablauf.ts, Zeiten in Sekunden, w in Schritten neben dem Standplatz:
 *  auftritt (Beginn jedes Kampfs), sieg, fall (statt umzukippen), geste (eine Karte wirkt, ohne dass er selbst zuschlägt) und matt (Haltung, wenn er fast besiegt ist).
 *  Prinz: alles an ihm sind Kerzen und Klinge. Totengräber: kommt aus der Erde und geht dorthin zurück. Rußgänger: kommt auf dem Besen, bleibt nur als Hut. */
import { C_FADEN, C_NADEL, C_SPRUNG, T_BILD, T_FELL, T_KNIET, T_HOCH, T_MARSCH, X_BILD, X_HOCH, X_PELZ, X_RENNT, X_SCHULTER, WAFFEN, mische, type Pose, type Waffe, type WaffenId } from './haltung.ts';
import type { Blatt, Weg } from './ablauf.ts';
import type { Blattpose } from './bossblatt.ts';
export interface Spielblatt extends Blatt { /** Anteil der Kerzen, die brennen. */ kerzen?: Weg; /** Stärke seines Leuchtens. */ aura?: Weg; /** Nur der Hut ist noch da. */ nurHut?: boolean; }
export type SpielArt = 'auftritt' | 'sieg' | 'fall' | 'geste';
export type Spiel = Record<SpielArt, Spielblatt[]> & { /** Ruhe mit wenig Leben. */ matt: Waffe; /** Der Hieb für den Zündpunkt „groll“ (fünf gesammelte Blitze): In ihm steckt die Zeichnung des besonderen Schlags. Mit voller Ladung steht er davor in der letzten Haltung von sieg. */ sonder: number; /** Zweite Zeichnung für die Ruhe: Sie wechselt sich mit der ersten ab, jedes Mal, wenn er wieder zur Ruhe kommt. */ steht?: Blattpose };
/** So lange steht das letzte Blatt. */ const BLEIBT = 1e6;

// ---------- Kerzenprinz ----------
const S = WAFFEN.schwert, SR = S.ruhe, ST = S.treff, SZ = S.zurueck, GRUSS: Pose = { ...S.kunst[4]![1], el: 90 };
/** Arm und Klinge gerade auf den Gegner, der Rest steht still. */
const ZEIGT: Pose = { ...SR, y: 78, h: [0, -.05, 0], hr: [-26, 0, 0], cr: [-34, 2, 0], kr: [36, 2, 0], g: [-.10, 1.40, .52], az: 0, el: 4, l: [.26, .98, -.26], elb: [1, 0, -.6], er: [-.8, -.7, 0], fr: [-.10, 0, .24], frr: [0, 0, 0], fl: [.12, 0, -.20], flr: [50, 0, 0], faust: .8, wut: .8 };
const S_MATT: Pose = { ...ST[2]!, y: 52, h: [.03, -.16, -.04], hr: [-14, 12, 2], cr: [-20, 26, -6], kr: [-4, 6, -6], g: [-.34, .86, .34], az: -10, el: -62, l: [.12, 1.06, .20], elb: [1, -.3, .2], fr: [-.18, 0, -.24], frr: [-44, 0, 0], fl: [.17, 0, .20], flr: [10, 0, 0], wut: .5 };
const PRINZ: Spiel = {
  auftritt: [{ bis: .20, p: ST[4]!, kerzen: 0, aura: .1 }, { bis: .50, p: ST[4]!, kerzen: [0, 1], aura: [.1, .6], tut: 'kerzen' }, { bis: .66, p: ST[5]! }, { bis: .74, p: mische(ST[5]!, GRUSS, .5) }, { bis: .98, p: GRUSS }, { bis: 1.06, p: SZ[5]! }, { bis: 1.14, p: mische(SZ[5]!, SR, .6) }],
  sieg: [{ bis: .22, p: S.krit[1]!, tut: 'staub' }, { bis: .38, p: SZ[5]!, bild: { b: 'o2', lehn: -.02 } }, { bis: BLEIBT, p: GRUSS, tut: 'zeigt', bild: { b: 't2' } }],
  fall: [{ bis: .18, p: ST[0]!, w: [0, -.8], strich: true }, { bis: .52, p: ST[1]!, w: [-.8, -1.3], tut: 'staub' }, { bis: .86, p: ST[4]!, w: -1.3, tut: 'rutscht' }, { bis: 1.25, p: ST[5]!, w: -1.3, kerzen: [1, .55], aura: [1, .7] }, { bis: 1.85, p: ST[4]!, w: -1.3, kerzen: [.55, 0], aura: [.7, .12] }, { bis: BLEIBT, p: { ...ST[4]!, h: [0, -.56, -.20], cr: [-8, 56, 0], kr: [-8, 62, 4], wut: 0 }, w: -1.3, kerzen: 0, aura: 0 }],
  geste: [{ bis: .07, p: SZ[5]! }, { bis: .42, p: ZEIGT, tut: 'zeigt' }, { bis: .50, p: mische(SZ[5]!, SR, .5) }],
  steht: { b: 't1' }, sonder: 4, matt: { ...S, ruhe: S_MATT, leben: [.012, 3.4, 5, .010, 1.9] },
};

// ---------- Totengräber ----------
const G = WAFFEN.schaufel, GR = G.ruhe, GT = G.treff, GZ = G.zurueck, HEBT = G.kunst[1]![1], STICHT = G.kunst[2]![1];
const kniet = (tief: number, bis: number): Spielblatt => ({ bis, p: GT[3]!, w: -.5, tief, tut: 'erde', aura: 1 - tief * .8 });
const GRAEBER: Spiel = {
  auftritt: [{ bis: .24, p: GR, weg: true, tut: 'wuehlt' }, { bis: .34, p: GZ[2]!, tief: 1.75, tut: 'erde' }, { bis: .46, p: GZ[2]!, tief: .85, tut: 'ausbruch' }, { bis: .64, p: GZ[3]!, tief: .1 }, { bis: .80, p: GZ[4]! }, { bis: 1.02, p: GZ[5]!, tut: 'aufprall' }],
  sieg: [{ bis: .16, p: HEBT, bild: { b: 'o1' } }, { bis: .50, p: STICHT, tut: 'aufprall', bild: { b: 't2', lehn: .05 } }, { bis: BLEIBT, p: { ...GR, h: [.02, -.10, -.18], cr: [0, 46, 0], kr: [0, 58, 0] }, bild: { b: 't2' } }],
  fall: [{ bis: .24, p: GT[0]!, w: [0, -.35], tut: 'erde' }, { bis: .50, p: GT[1]!, w: [-.35, -.5] }, { bis: .95, p: GT[3]!, w: -.5, tut: 'aufprall' }, { bis: 1.20, p: GT[4]!, w: -.5 }, kniet(.25, 1.40), kniet(.5, 1.58), kniet(.75, 1.76), { ...kniet(.98, BLEIBT), aura: 0 }],
  geste: [{ bis: .10, p: HEBT }, { bis: .46, p: STICHT, tut: 'stich' }, { bis: .54, p: mische(STICHT, GR, .6) }],
  steht: { b: 't1' }, sonder: 0, matt: { ...G, ruhe: { ...GT[1]!, y: 48, h: [.02, -.26, -.20], cr: [0, 50, 6], kr: [-6, 34, 6] }, leben: [.008, 6, 3, .020, 1.7] },
};

// ---------- Rußgänger ----------
const B = WAFFEN.besen, BR = B.ruhe, BT = B.treff, BZ = B.zurueck, TIPPT = B.kunst[6]![1];
const SCHNIPPT: Pose = { ...BR, y: 62, hr: [-6, -4, 4], cr: [6, -4, -4], kr: [-6, 6, -8], l: [.22, 1.52, .50], elb: [.9, -.8, 0], faust: .8, wut: .4 };
const VERBEUGT: Pose = { ...TIPPT, h: [.03, -.12, -.10], hr: [-10, 10, 0], cr: [-10, 34, 4], kr: [-8, 20, -6], l: [.16, 1.50, .42] };
const RUSS: Spiel = {
  auftritt: [{ bis: .34, p: { ...BZ[1]!, y: 80 }, w: [-3.6, -1.5], z: [2.5, 1.7], tut: 'russspur' }, { bis: .54, p: { ...BZ[2]!, y: 80 }, w: [-1.5, -.1], z: [1.7, .7] }, { bis: .64, p: BZ[3]!, z: [.7, .2] }, { bis: .78, p: BZ[4]!, tut: 'staub' }, { bis: .96, p: BZ[5]! }],
  sieg: [{ bis: .22, p: B.kunst[1]![1] }, { bis: .44, p: TIPPT, tut: 'schnipp' }, { bis: 1.70, p: VERBEUGT }, { bis: BLEIBT, p: VERBEUGT, bild: { b: 'o2' } }],
  fall: [{ bis: .18, p: BT[0]!, w: [0, -.6], tut: 'staub' }, { bis: .34, p: BT[2]!, w: [-.6, -1.2], z: [.5, .2] }, { bis: .84, p: BT[3]!, w: -1.4, tut: 'staub' }, { bis: 1.24, p: { ...BT[3]!, kr: [-26, -6, 12], l: [.16, 1.0, .16], elb: [1, 0, .2] }, w: -1.4, aura: [1, .4], tut: 'russ' }, { bis: 1.40, p: BT[3]!, w: -1.4, nurHut: true, aura: 0, tut: 'russ' }, { bis: 1.56, p: BT[3]!, w: -1.4, z: [0, -1.1], nurHut: true, aura: 0 }, { bis: BLEIBT, p: BT[3]!, w: -1.4, z: -1.45, nurHut: true, aura: 0, tut: 'staub' }],
  geste: [{ bis: .08, p: mische(BR, SCHNIPPT, .5) }, { bis: .40, p: SCHNIPPT, tut: 'schnipp' }, { bis: .48, p: mische(BR, SCHNIPPT, .4) }],
  sonder: 4, matt: { ...B, ruhe: { ...BR, y: 40, h: [.03, -.16, -.06], hr: [-10, 12, 4], cr: [-6, 30, 4], kr: [-10, 10, -10], fr: [-.16, 0, -.16], frr: [-36, 0, 0], fl: [.17, 0, .18], flr: [14, 0, 0], g: [-.30, 1.04, .34], az: 0, el: -88, l: [.16, .92, .16], elb: [1, 0, -.3], faust: .7, wut: .3 }, leben: [.022, 4.2, 6, .016, 2.6] },
};
// ---------- Schneider ----------
const C = WAFFEN.schere, CR = C.ruhe, CT = C.treff, CZ = C.zurueck, STEHT = CZ[4]!, GRUESST: Pose = { ...CR, y: 40, hr: [-4, 20, 0], cr: [-2, 44, 0], kr: [0, 20, 0], l: [.02, 1.26, .22] }, SITZT: Pose = { ...CT[4]!, h: [0, -.82, -.30], cr: [-10, 10, 0], kr: [0, 30, 0], g: [-.50, .10, .20], az: 0, el: -4, fr: [.10, 0, .50], fl: [.16, 0, .30], wut: 0 };
const SCHNEIDER: Spiel = {
  // Er lässt sich an einem roten Faden herunter
  auftritt: [{ bis: .34, p: C_SPRUNG, w: 0, z: [4.2, 1.2], tut: 'abseilen' }, { bis: .46, p: C_SPRUNG, w: 0, z: [1.2, .1] }, { bis: .62, p: CZ[3]!, tut: 'staub' }, { bis: .90, p: STEHT, tut: 'schnapp' }],
  sieg: [{ bis: .30, p: STEHT, tut: 'schnapp' }, { bis: 1.15, p: GRUESST }, { bis: BLEIBT, p: C_FADEN, bild: { b: 't2' } }],
  fall: [{ bis: .20, p: CT[0]!, w: [0, -.7], strich: true }, { bis: .60, p: CT[1]!, w: [-.7, -1.1], tut: 'staub' }, { bis: 1.10, p: CT[4]!, w: -1.1, aura: [1, .6], tut: 'schnapp' }, { bis: 1.7, p: SITZT, w: -1.3, aura: [.6, .1], tut: 'staub' }, { bis: BLEIBT, p: SITZT, w: -1.3, aura: 0 }],
  geste: [{ bis: .44, p: C_NADEL, tut: 'zeigt' }, { bis: .56, p: C_FADEN }],
  steht: { b: 'o2' }, sonder: 4, matt: { ...C, ruhe: { ...CT[1]!, h: [0, -.12, -.02], wut: .3 }, leben: [.010, 3.2, 4, .008, 1.8] },
};
// ---------- Rotkappe ----------
const X = WAFFEN.axt, XT = X.treff, XZ = X.zurueck;
const ROT: Spiel = {
  // Sie kommt aus dem Dunkel angerannt und bremst auf dem Knie
  auftritt: [{ bis: .40, p: X_RENNT, w: [-7, -1.2], strich: true, tut: 'schleift' }, { bis: .60, p: XZ[3]!, w: [-1.2, 0], tut: 'rutscht', bild: { b: 'l2', lehn: -.06 } }, { bis: .78, p: X_SCHULTER, w: 0 }, { bis: .96, p: XZ[4]!, w: 0, tut: 'staub' }],
  sieg: [{ bis: .30, p: X_BILD.X_TIEF, tut: 'aufprall' }, { bis: 1.05, p: X_BILD.X_KNIET }, { bis: 2.0, p: X_PELZ, tut: 'pelz' }, { bis: BLEIBT, p: X_PELZ, bild: { b: 't2' } }],
  fall: [{ bis: .20, p: XT[0]!, w: [0, -.6], strich: true }, { bis: .62, p: XT[1]!, w: [-.6, -.9], tut: 'staub' }, { bis: 1.25, p: XT[4]!, w: -.9, aura: [1, .55], tut: 'rutscht' }, { bis: 1.7, p: X_BILD.X_LIEGT, w: -1.0, aura: [.55, .08], tut: 'staub' }, { bis: BLEIBT, p: X_BILD.X_LIEGT, w: -1.0, aura: 0 }],
  geste: [{ bis: .40, p: X_HOCH, tut: 'zeigt' }, { bis: .52, p: XZ[4]! }],
  steht: { b: 't1' }, sonder: 4, matt: { ...X, ruhe: { ...XT[4]!, wut: .4 }, leben: [.014, 4.2, 5, .012, 2.1] },
};
// ---------- Trommler ----------
const TR = WAFFEN.trommel, TT = TR.treff, tritt = (bis: number, von: number, zu: number, ruht = false): Spielblatt => ({ bis, p: ruht ? TR.ruhe : T_MARSCH, w: [von, zu], tut: 'tritt' });
const TROMMLER: Spiel = {
  // Er marschiert im Takt aus dem Dunkel, vier Tritte, auf dem vierten steht er
  auftritt: [tritt(.20, -5.2, -3.4), tritt(.40, -3.4, -1.7, true), tritt(.60, -1.7, 0), { bis: .74, p: T_HOCH, w: 0 }, { bis: .98, p: T_FELL, w: 0, tut: 'schlagfell' }],
  sieg: [{ bis: .30, p: T_HOCH }, { bis: 1.05, p: T_KNIET, tut: 'wirbelt' }, { bis: 1.40, p: { ...T_KNIET, h: [0, -.46, .02] }, tut: 'schlagfell' }, { bis: 1.85, p: T_HOCH, tut: 'zeigt' }, { bis: BLEIBT, p: T_HOCH, bild: { b: 't2' } }],
  // Die Trommel verstummt: Er hält sie fest, bis er über ihr zusammensinkt
  fall: [{ bis: .22, p: TT[0]!, w: [0, -.5], strich: true }, { bis: .80, p: TT[3]!, w: [-.5, -1.0], tut: 'rutscht' }, { bis: 1.35, p: TT[4]!, w: -1.0, aura: [1, .5] }, { bis: 1.9, p: T_BILD.T_LIEGT, w: -1.1, aura: [.5, .06], tut: 'staub' }, { bis: BLEIBT, p: T_BILD.T_LIEGT, w: -1.1, aura: 0 }],
  geste: [{ bis: .14, p: T_HOCH }, { bis: .42, p: T_FELL, tut: 'schlagfell' }, { bis: .52, p: TR.ruhe }],
  steht: { b: 't1' }, sonder: 4, matt: { ...TR, ruhe: { ...TT[4]!, wut: .4 }, leben: [.014, 3.6, 4, .010, 1.9] },
};
export const SPIEL: Record<WaffenId, Spiel> = { schwert: PRINZ, axt: ROT, schaufel: GRAEBER, besen: RUSS, schere: SCHNEIDER, trommel: TROMMLER };
