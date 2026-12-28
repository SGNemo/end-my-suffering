/** Wer bewegt sich wie: je Waffe (also je Held) der Weg zum Gegner, das Nachstehen, der Rückweg, die kritischen Hiebe und wie er Treffer einsteckt, als Listen gezeichneter Blätter.
 *  Prinz: schnell und gerade, ein Strich quer übers Feld. Totengräber: schwer, rennt mit schleifender Schaufel oder verschwindet im Boden. Rußgänger: springt, rutscht, löst sich in Ruß auf und reitet auf dem Besen heim. Schneider: wirft die Nadel und lässt sich vom Faden ziehen, hin wie zurück. Rotkappe: jagt. Sie rennt tief geduckt, die Schneide schleift Funken aus dem Boden, der Rest ist ein Satz. Trommler: marschiert. Jeder Tritt sitzt auf einem Schlag und schickt eine kleine Welle in den Boden, dazwischen steht er still.
 *  Hier stehen nur Zahlen, Haltungen kommen aus haltung.ts, gezeichnet wird in stage.ts. */
import { C_FADEN, C_NADEL, C_SPRUNG, T_FELL, T_RENNT, T_LUFT, T_HOCH, T_MARSCH, T_SATZ, X_BILD, X_HOCH, X_PELZ, X_RENNT, X_SCHULTER, WAFFEN, haltung, mische, type Pose, type WaffenId } from './haltung.ts';
import type { Blattpose } from './bossblatt.ts';
/** Fester Wert oder Bewegung von, bis innerhalb des Blatts. */ export type Weg = number | readonly [number, number];
/** Was beim Aufschlagen des Blatts passiert (heldfx.ts). */
export type Zeichen = 'staub' | 'erde' | 'wuehlt' | 'ausbruch' | 'aufprall' | 'russ' | 'russbahn' | 'russspur' | 'rutscht' | 'pflug' | /* Schneider */ 'nadel' | 'nadelhoch' | 'faden' | 'stramm' | 'schnapp' | 'abseilen' | /* Rotkappe */ 'schleift' | 'laub' | 'pelz' | /* Trommler */ 'tritt' | 'schlagfell' | 'wirbelt' | /* spiel.ts */ 'kerzen' | 'zeigt' | 'stich' | 'schnipp';
export interface Blatt {
  /** Ende des Blatts: Anteil des Abschnitts, nach dem Einschlag und bei Treffern Sekunden. */ bis: number;
  /** Zeit auf der Achse des Hiebs oder eine feste Haltung. */ p: number | Pose; /** Anderer Hieb als der laufende. */ h?: number;
  /** Anteil des Wegs, 0 Anfang bis 1 Ende. Bei Treffern stattdessen Schritte neben dem Standplatz. */ w?: Weg; /** Statt w: Abstand zum Ziel, negativ davor. */ an?: number;
  z?: Weg; /** So tief steckt er im Boden. */ tief?: number; /** Gar nicht zu sehen. */ weg?: boolean;
  strich?: boolean; wisch?: boolean; dehn?: number; /** Der Hut fliegt, 0 bis 1. */ hut?: Weg; tut?: Zeichen;
  /** Genau diese Zeichnung, statt der nächstliegenden zur Haltung p (heldblatt.ts). */ bild?: Blattpose;
}
/** Er kommt immer von vorn und schaut nach rechts (Wunsch des Auftraggebers), nie gespiegelt von der anderen Seite. hieb: fester Hieb, sonst wird gelost. */
export interface Kettenhieb { b: Blatt[]; hieb?: number; }
export interface Ablauf {
  /** Je Hieb, u = 0 bis 1 vom Start bis zum Einschlag. */ anlauf: Blatt[][]; /** Weitere Hiebe in derselben Kette, der Reihe nach: Er steht schon am Gegner und kommt jedes Mal anders. */ kette: Kettenhieb[];
  /** Nach dem Einschlag, in Sekunden, für alle Hiebe oder einzeln. */ nach: Blatt[]; nachHieb?: Record<number, Blatt[]>; /** w = 0 am Gegner, 1 zu Hause. */ rueck: Blatt[];
  /** Je Ablauf: nach dem Lauern bis zum Einschlag (0 bis 1), danach (0 bis 1). */ krit: { vor: Blatt[]; nach: Blatt[] }[];
  /** Leicht, schwer, Schild. */ treff: [Blatt[], Blatt[], Blatt[]]; /** Zweiter Ablauf mit Schild, wechselt sich mit dem ersten ab: Er weicht aus. */ weicht?: Blatt[]; /** Hiebe, die keinen Bogen der Waffe zeigen. */ ohneBogen?: number[];
}
const WISCH: Blatt = { bis: 1, p: 1.74, w: 1, wisch: true }, lose = (z: Pose, wut = 1): Pose => ({ ...z, wut }), dreh = (z: Pose, grad: number): Pose => ({ ...z, y: z.y + grad });
/** Derselbe Schritt mit dem anderen Bein vorn. */
const q = (b: string, lehn = 0, o: Partial<Blattpose> = {}): Blattpose => ({ b, lehn, ...o });
const andersrum = (z: Pose): Pose => ({ ...z, fr: [-z.fl[0], z.fl[1], z.fl[2]], frr: [-z.flr[0], z.flr[1], 0], fl: [-z.fr[0], z.fr[1], z.fr[2]], flr: [-z.frr[0], z.frr[1], 0] });

// ---------- Kerzenprinz ----------
const S = WAFFEN.schwert, SR = S.ruhe, ST = S.treff, SZ = S.zurueck;
const strich = (hoch: number): Blatt[] => [{ bis: .14, p: 1.2 }, { bis: .42, p: 1.13 }, { bis: .57, p: 1.36, w: .82, z: hoch * .7, strich: true, ...(hoch < .5 ? { bild: q('l1', .06) } : {}) }, { bis: .72, p: 1.47, w: 1, z: hoch * .94 }, { bis: .88, p: 1.5, w: 1, z: hoch }, WISCH];
const PRINZ: Ablauf = {
  anlauf: [strich(1.15), strich(.05), strich(0),
    [{ bis: .12, p: 1.2 }, { bis: .28, p: 1.13 }, { bis: .40, p: 1.36, w: [.05, .36], z: .12, bild: q('l1', .03) }, { bis: .52, p: 1.43, w: [.36, .66], z: .2, bild: q('b1', .05) }, { bis: .64, p: 1.5, w: [.66, .88], z: .2, bild: q('l1', .05) }, { bis: .76, p: 1.56, w: [.88, 1], z: .02, bild: q('l2', -.05), tut: 'rutscht' }, { bis: .88, p: 1.62, w: 1 }, WISCH],
    [{ bis: .12, p: 1.2 }, { bis: .32, p: 1.13 }, { bis: .44, p: 1.36, an: -2.1, strich: true }, { bis: .56, p: 1.76, h: 1, an: -2 }, { bis: .72, p: 1.76, h: 2, an: -1.4, z: .9, strich: true }, { bis: .88, p: 1.67, w: 1, strich: true }, WISCH]],
  kette: [
    { hieb: 2, b: [{ bis: .22, p: 1.36 }, { bis: .56, p: 1.36, w: 1, z: .7, strich: true }, { bis: .80, p: 1.5, w: 1, z: [.7, .2] }, WISCH] },
    { hieb: 0, b: [{ bis: .20, p: 1.36 }, { bis: .50, p: 1.5, an: -1.1, z: [1.7, 2.3], strich: true }, { bis: .80, p: 1.62, w: 1, z: [2.0, .9] }, WISCH] },
    { b: [{ bis: .3, p: 1.36 }, { bis: .74, p: 1.5, w: 1, z: .3, strich: true }, WISCH] }],
  nach: [{ bis: .05, p: 1.76 }, { bis: .13, p: 1.90 }, { bis: .26, p: 1.86 }, { bis: .34, p: 1.97 }, { bis: 9, p: 2.1 }],
  rueck: [{ bis: .10, p: SZ[0]!, w: 0 }, { bis: .19, p: SZ[1]!, w: .30, z: 1.25, strich: true }, { bis: .30, p: SZ[1]!, w: .56, z: 1.55 }, { bis: .38, p: SZ[2]!, w: .82, z: .85 }, { bis: .46, p: SZ[3]!, w: .93 }, { bis: .53, p: SZ[3]!, w: .97 }, { bis: .66, p: SZ[3]!, w: 1 }, { bis: .76, p: SZ[4]!, w: 1 }, { bis: .93, p: SZ[5]!, w: 1 }, { bis: 1, p: mische(SZ[5]!, SR, .6), w: 1 }],
  krit: [
    { vor: [{ bis: .2, p: S.krit[1]!, w: 1, strich: true }, { bis: 1, p: S.krit[1]!, w: 1, dehn: 1.12 }], nach: [{ bis: .40, p: S.krit[1]!, w: 1 }, { bis: 1, p: S.krit[2]!, w: 1 }] },
    { vor: [{ bis: .2, p: 1.47, h: 0, w: 1, z: 2, strich: true }, { bis: .47, p: 1.5, h: 0, w: 1, z: 2.5 }, { bis: .74, p: 1.5, h: 0, w: 1, z: 2.5 }, { ...WISCH, h: 0 }], nach: [{ bis: .1, p: 1.76, h: 0, w: 1 }, { bis: .44, p: 1.9, h: 0, w: 1 }, { bis: 1, p: 2.1, h: 0, w: 1 }] },
    { vor: [...[1, 0, 2, 1, 0].map((h, i): Blatt => ({ bis: .74 * (i + 1) / 5, p: 1.76, h, an: [-2.1, -1.2, -2.7, -1.5, -2.3][i]!, z: [.1, 1.4, .1, 1.0, 0][i]!, strich: true })), { bis: 1, p: S.krit[1]!, w: 1, dehn: 1.12 }], nach: [{ bis: .40, p: S.krit[1]!, w: 1 }, { bis: 1, p: S.krit[2]!, w: 1 }] },
    // Der stille Schnitt: Er steht schon hinter ihnen, erst dann trifft es sie
    { vor: [{ bis: .09, p: S.krit[1]!, w: .55, strich: true, dehn: 1.12 }, { bis: .17, p: S.krit[1]!, w: 1, strich: true, dehn: 1.12 }, { bis: .34, p: S.krit[2]!, w: 1 }, { bis: .86, p: SZ[5]!, w: 1 }, { bis: 1, p: mische(SZ[5]!, SR, .6), w: 1 }], nach: [{ bis: 1, p: mische(SZ[5]!, SR, .6), w: 1 }] }],
  treff: [
    [{ bis: .10, p: ST[0]!, w: [0, -.7], strich: true }, { bis: .22, p: ST[0]!, w: [-.7, -1.05], tut: 'staub' }, { bis: .34, p: ST[1]!, w: [-1.05, -1.2] }, { bis: .56, p: ST[2]!, w: -1.2 }, { bis: .64, p: lose(SZ[5]!, .5), w: [-1, -.5] }, { bis: .72, p: mische(SZ[5]!, SR, .6), w: [-.4, 0] }],
    [{ bis: .22, p: ST[3]!, w: [0, -1.6], z: [.2, .42], strich: true }, { bis: .30, p: ST[3]!, w: [-1.6, -2], z: [.4, .1] }, { bis: .46, p: ST[4]!, w: [-2, -2.4], tut: 'rutscht' }, { bis: .66, p: ST[4]!, w: -2.4 }, { bis: .88, p: ST[5]!, w: -2.4 }, { bis: .97, p: SZ[2]!, w: [-1.8, -.8], z: .3, strich: true }, { bis: 1.06, p: SZ[4]!, w: 0, tut: 'staub' }, { bis: 1.18, p: SZ[5]!, w: 0 }],
    [{ bis: .30, p: ST[6]!, w: [0, -.9], tut: 'rutscht' }, { bis: .40, p: mische(ST[6]!, SR, .35), w: [-.9, -.5], bild: q('w1', .02) }, { bis: .50, p: mische(SZ[5]!, SR, .5), w: [-.4, 0] }]],
  weicht: [{ bis: .12, p: ST[6]!, w: [0, -1.1], z: [.05, .22], strich: true, bild: q('w2', -.08) }, { bis: .34, p: ST[6]!, w: [-1.1, -1.4], bild: q('w2', -.03), tut: 'staub' }, { bis: .44, p: SZ[5]!, w: [-1.3, -.5], bild: q('l1', .03) }, { bis: .54, p: mische(SZ[5]!, SR, .5), w: [-.4, 0], bild: q('l2', -.03) }],
};

// ---------- Totengräber ----------
const G = WAFFEN.schaufel, GR = G.ruhe, GT = G.treff, GZ = G.zurueck;
/** Schwerer Lauf: vier Schritte, die Schaufel schleift hinterher. ab, bis: Zeitanteile. */
const rennt = (h: number, ab: number, bis: number): Blatt[] => { const a = haltung(G, h, 1.3), b = andersrum(a), n = 5, f = (i: number) => (i / n) ** 1.25; return Array.from({ length: n }, (_, i): Blatt => ({ bis: ab + (bis - ab) * (i + 1) / n, p: i % 2 ? b : a, w: [f(i), f(i + 1)], z: [.0, .10], bild: i % 2 ? q('b1', .03) : q('l1', .06), ...(i === 0 ? { tut: 'pflug' as const } : {}) })); };
const stapft = (h: number): Blatt[] => [{ bis: .16, p: 1.13 }, ...rennt(h, .16, .62), { bis: .72, p: 1.5, w: 1, tut: 'staub', bild: q('l2', -.05) }, { bis: .90, p: 1.5, w: 1, bild: h ? q('k2', .05, { sy: 1.03 }) : q('o1', .02, { sy: 1.03 }) }, WISCH];
const GRAEBER: Ablauf = {
  anlauf: [stapft(0), stapft(1),
    [{ bis: .12, p: 1.13 }, { bis: .20, p: 1.36, tief: .7, tut: 'erde' }, { bis: .28, p: 1.36, tief: 1.7 }, { bis: .80, p: 1.36, w: [0, 1], weg: true, tut: 'wuehlt' }, { bis: .90, p: 1.5, w: 1, tief: 1.2, tut: 'erde' }, { ...WISCH, z: .5, tut: 'ausbruch' }],
    [{ bis: .14, p: 1.13 }, ...rennt(3, .14, .56), { bis: .66, p: 1.36, w: 1 }, { bis: .90, p: 1.52, w: 1, tut: 'aufprall' }, WISCH],
    [{ bis: .12, p: 1.13 }, ...rennt(0, .12, .44), { bis: .54, p: 1.36, w: 1 }, { bis: .62, p: 1.42, w: 1, tut: 'aufprall' }, { bis: .70, p: 1.49, w: 1 }, { bis: .78, p: 1.56, w: 1, tut: 'aufprall' }, { bis: .90, p: 1.64, w: 1 }, WISCH]],
  kette: [
    { hieb: 1, b: [{ bis: .34, p: 1.36, w: [0, 1] }, { bis: .78, p: 1.5, w: 1 }, WISCH] },
    { hieb: 0, b: [{ bis: .24, p: 1.36, tief: .9, tut: 'erde' }, { bis: .58, p: 1.36, w: [0, 1], weg: true }, { bis: .82, p: 1.5, w: 1, tief: .7, tut: 'erde' }, WISCH] },
    { b: [{ bis: .34, p: 1.36, w: [0, 1] }, { bis: .78, p: 1.5, w: 1, tut: 'staub' }, WISCH] }],
  nach: [{ bis: .05, p: 1.76 }, { bis: .24, p: 1.90 }, { bis: 9, p: 2.2 }], nachHieb: { 2: [{ bis: .05, p: 1.76, z: .6 }, { bis: .22, p: 1.9, z: [.8, .7] }, { bis: .30, p: 2.0, z: .3 }, { bis: 9, p: 2.28, tut: 'aufprall' }] },
  rueck: [{ bis: .10, p: GZ[0]!, w: 0 }, { bis: .17, p: GZ[1]!, w: 0, tief: .7, tut: 'erde' }, { bis: .24, p: GZ[1]!, w: 0, tief: 1.7 }, { bis: .56, p: GZ[1]!, w: [0, 1], weg: true, tut: 'wuehlt' }, { bis: .62, p: GZ[2]!, w: 1, tief: 1.9, tut: 'erde' }, { bis: .69, p: GZ[2]!, w: 1, tief: .9 }, { bis: .77, p: GZ[3]!, w: 1 }, { bis: .87, p: GZ[4]!, w: 1 }, { bis: 1, p: GZ[5]!, w: 1, tut: 'aufprall', bild: q('l2') }],
  krit: [
    { vor: [{ bis: .2, p: G.krit[1]!, w: 1, strich: true, tut: 'pflug' }, { bis: 1, p: G.krit[1]!, w: 1, dehn: 1.12 }], nach: [{ bis: .5, p: G.krit[1]!, w: 1 }, { bis: 1, p: G.krit[2]!, w: 1, tut: 'aufprall' }] },
    { vor: [{ bis: .12, p: GZ[1]!, tief: .8, tut: 'erde' }, { bis: .2, p: GZ[1]!, tief: 1.8 }, { bis: .74, p: GZ[1]!, w: [0, 1], weg: true, tut: 'wuehlt' }, { ...WISCH, h: 2, z: .9, tut: 'ausbruch' }], nach: [{ bis: .1, p: 1.76, h: 2, w: 1, z: 1.2 }, { bis: .44, p: 1.9, h: 2, w: 1, z: [1.7, 1.4] }, { bis: .54, p: 1.64, h: 0, w: 1, z: .8 }, { bis: 1, p: 1.9, h: 0, w: 1, tut: 'aufprall' }] },
    { vor: [{ bis: .14, p: 1.36, h: 1, w: .9, strich: true }, { bis: .28, p: 1.5, h: 1, an: -2 }, { bis: .40, p: 1.76, h: 1, an: -2, tut: 'staub' }, { bis: .52, p: 1.5, h: 0, an: -2 }, { bis: .62, p: 1.76, h: 0, an: -2, tut: 'aufprall' }, { bis: .80, p: 1.5, h: 0, an: -2, z: .5 }, { bis: 1, p: 1.74, h: 0, an: -2, wisch: true }], nach: [{ bis: .5, p: 1.9, h: 0, an: -2 }, { bis: 1, p: 2.2, h: 0, an: -2 }] }],
  treff: [
    [{ bis: .20, p: GT[0]!, w: [0, -.35], tut: 'erde' }, { bis: .50, p: GT[1]!, w: -.35 }, { bis: .60, p: mische(GT[1]!, GR, .5), w: -.2 }, { bis: .68, p: mische(GT[1]!, GR, .8), w: 0 }],
    [{ bis: .26, p: GT[2]!, w: [0, -1.1], tut: 'pflug' }, { bis: .62, p: GT[3]!, w: -1.1, tut: 'aufprall' }, { bis: .90, p: GT[4]!, w: -1.1 }, { bis: 1.02, p: GZ[3]!, w: -.9 }, { bis: 1.12, p: GZ[4]!, w: [-.6, -.1] }, { bis: 1.24, p: GZ[5]!, w: 0, tut: 'aufprall' }],
    [{ bis: .34, p: GT[5]!, w: [0, -.4], tut: 'erde' }, { bis: .46, p: mische(GT[5]!, GR, .5), w: -.2, bild: q('w1', .02) }, { bis: .56, p: GZ[5]!, w: 0, bild: q('l2') }]],
  weicht: [{ bis: .10, p: GT[3]!, w: [0, -.25], bild: q('w2', .02, { sy: .94 }), tut: 'staub' }, { bis: .40, p: GT[3]!, w: -.25, bild: q('w2') }, { bis: .50, p: GT[4]!, w: -.15, bild: q('w2', -.04, { sy: 1.05 }) }, { bis: .60, p: GZ[5]!, w: 0, bild: q('l2') }],
};

// ---------- Rußgänger ----------
const B = WAFFEN.besen, BR = B.ruhe, BT = B.treff, BZ = B.zurueck;
const kreisel = [1.36, 1.43, 1.50, 1.56, 1.62].map(t => haltung(B, 3, t)), rolle = (x: number): Pose => ({ ...BT[2]!, x });
const RUSS: Ablauf = {
  anlauf: [
    [{ bis: .12, p: 1.2 }, { bis: .20, p: 1.13, tut: 'russ' }, { bis: .48, p: 1.13, w: [0, 1], weg: true, tut: 'russbahn' }, { bis: .68, p: 1.5, w: 1, z: [2.0, 2.3], tut: 'russ' }, { bis: .88, p: 1.56, w: 1, z: [2.1, 1.0] }, WISCH],
    [{ bis: .16, p: 1.13 }, { bis: .28, p: 1.36, w: [0, .32], bild: q('l1', .05) }, { bis: .50, p: 1.36, w: [.32, .62], tut: 'rutscht', bild: q('l2', -.08) }, { bis: .88, p: 1.5, w: [.62, 1], tut: 'rutscht' }, WISCH],
    [{ bis: .12, p: 1.13 }, { bis: .24, p: haltung(B, 2, 1.36), w: [.0, .28], bild: q('l1', .04) }, { bis: .36, p: andersrum(haltung(B, 2, 1.36)), w: [.28, .56], z: .1, bild: q('b1', .06) }, { bis: .50, p: 1.36, w: [.56, .66], tut: 'staub' }, { bis: .72, p: 1.5, w: [.66, .92], z: [.3, .8] }, { bis: .88, p: 1.62, w: [.92, 1], z: .6 }, { ...WISCH, z: .3 }],
    [{ bis: .12, p: 1.13 }, ...kreisel.slice(0, 4).map((p, i): Blatt => ({ bis: .22 + .10 * i, p, w: [.2 * i, .2 * (i + 1)], z: [.3 + .25 * i, .55 + .25 * i], ...(i ? {} : { tut: 'russspur' as const }) })), { bis: .62, p: dreh(kreisel[0]!, 360), w: [.8, .9], z: 1.3 }, { bis: .72, p: dreh(kreisel[2]!, 360), w: [.9, 1], z: 1.1 }, { bis: .88, p: 1.62, w: 1, z: [.9, .4] }, WISCH],
    [{ bis: .12, p: 1.13, tut: 'russ' }, { bis: .26, p: 1.13, w: [0, 1], weg: true, tut: 'russbahn' }, { bis: .42, p: 1.76, h: 0, an: -1.9, tut: 'russ' }, { bis: .48, p: 1.13, an: 0, weg: true }, { bis: .64, p: 1.76, h: 3, an: -1.5, z: 1.1, tut: 'russ' }, { bis: .70, p: 1.13, an: 0, weg: true }, { bis: .88, p: 1.5, w: 1, tut: 'russ' }, WISCH]],
  kette: [
    { hieb: 0, b: [{ bis: .26, p: rolle(-110), an: -1.9, z: [.5, 1.6] }, { bis: .52, p: rolle(-235), an: -1.4, z: [1.7, 2.1] }, { bis: .80, p: 1.62, w: 1, z: [1.6, .5] }, WISCH] },
    { b: [{ bis: .16, p: 1.13, tut: 'russ' }, { bis: .46, p: 1.13, w: [0, 1], weg: true }, { bis: .80, p: 1.5, w: 1, z: .4 }, WISCH] },
    { hieb: 1, b: [{ bis: .30, p: 1.13, bild: q('o1', -.03) }, { bis: .80, p: 1.5, w: [0, 1], tut: 'rutscht' }, WISCH] }],
  nach: PRINZ.nach, nachHieb: { 2: [{ bis: .07, p: 1.76, z: .3 }, { bis: .24, p: 1.9, z: [.35, .3] }, { bis: .32, p: rolle(-160), z: .8 }, { bis: 9, p: 2.28, tut: 'staub' }] },
  rueck: [{ bis: .09, p: BZ[0]!, w: 0 }, { bis: .20, p: BZ[1]!, w: [0, .12], z: [.2, 1.0], tut: 'russspur' }, { bis: .42, p: BZ[1]!, w: [.12, .56], z: [1.0, 1.6] }, { bis: .62, p: BZ[2]!, w: [.56, .96], z: [1.6, .8] }, { bis: .71, p: BZ[3]!, w: 1, z: [.8, .2] }, { bis: .81, p: BZ[4]!, w: 1, tut: 'staub' }, { bis: .91, p: BZ[5]!, w: 1 }, { bis: 1, p: mische(BZ[5]!, { ...BR, el: BR.el + 360 }, .6), w: 1 }],
  krit: [
    { vor: [{ bis: .2, p: B.krit[1]!, w: 1, z: .3, strich: true, tut: 'russbahn' }, { bis: 1, p: B.krit[1]!, w: 1, z: .3 }], nach: [{ bis: .36, p: B.krit[1]!, w: 1, z: .3 }, { bis: .46, p: BZ[3]!, w: 1, z: .3 }, { bis: 1, p: B.krit[2]!, w: 1, tut: 'staub' }] },
    { vor: [{ bis: .1, p: 1.13, h: 0, tut: 'russ' }, { bis: .24, p: 1.13, h: 0, w: [0, 1], weg: true, tut: 'russbahn' }, { bis: .5, p: 1.5, h: 0, w: 1, z: [2.9, 3.1] }, { bis: .74, p: 1.5, h: 0, w: 1, z: [3.1, 2.8] }, { ...WISCH, h: 0 }], nach: [{ bis: .1, p: 1.76, h: 0, w: 1 }, { bis: .44, p: 1.9, h: 0, w: 1 }, { bis: 1, p: 2.1, h: 0, w: 1 }] },
    { vor: [...[0, 1, 3, 2, 4].map((h, i): Blatt => ({ bis: .74 * (i + 1) / 5, p: 1.76, h, an: [-1.6, -2.5, -1.3, -2.1, -1.7][i]!, z: [.2, 0, 1.5, .5, 1.0][i]!, ...(i < 2 ? { tut: 'russ' as const } : {}) })), { bis: 1, p: B.krit[1]!, w: 1, z: .3, strich: true }], nach: [{ bis: .36, p: B.krit[1]!, w: 1, z: .3 }, { bis: .46, p: BZ[3]!, w: 1, z: .3 }, { bis: 1, p: B.krit[2]!, w: 1, tut: 'staub' }] }],
  treff: [
    [...[0, 1, 2, 3].map((i): Blatt => ({ bis: .08 * (i + 1), p: dreh(BT[0]!, 120 * i), w: [-.35 * i, -.35 * (i + 1)], z: .08, hut: [.22 * i, .22 * (i + 1)], ...(i ? {} : { tut: 'russ' as const }) })), { bis: .56, p: BT[1]!, w: -1.4, hut: [.88, 1] }, { bis: .66, p: mische(BT[1]!, BR, .5), w: [-1.1, -.5] }, { bis: .74, p: mische(BT[1]!, BR, .85), w: [-.4, 0] }],
    [{ bis: .09, p: BT[0]!, w: [0, -.5], z: .2, hut: [0, .12], tut: 'russ' }, { bis: .18, p: rolle(-90), w: [-.5, -1.1], z: .3, hut: [.12, .3] }, { bis: .27, p: rolle(-180), w: [-1.1, -1.7], z: .25, hut: [.3, .46] }, { bis: .36, p: rolle(-270), w: [-1.7, -2.1], z: .05, hut: [.46, .62] }, { bis: .60, p: BT[3]!, w: -2.2, hut: [.62, 1], tut: 'staub' }, { bis: .84, p: BT[3]!, w: -2.2 }, { bis: 1.00, p: BT[4]!, w: [-2.0, -.8], z: [.3, .7] }, { bis: 1.08, p: BT[4]!, w: [-.8, 0], z: [.7, .1] }, { bis: 1.18, p: BZ[5]!, w: 0, tut: 'staub' }],
    // Er lässt sich aufs Knie fallen und fängt es mit dem Besenstiel über dem Kopf ab
    [{ bis: .10, p: BT[5]!, w: [0, -.3], tut: 'staub', bild: q('w1', -.02, { sy: .95 }) }, { bis: .36, p: BT[5]!, w: -.3, bild: q('w1') }, { bis: .46, p: mische(BT[5]!, BR, .5), w: -.2, bild: q('b3', -.04) }, { bis: .56, p: mische(BT[5]!, BR, .85), w: 0 }]],
  // Er lehnt sich weit zurück, hält den Hut fest und lässt es über sich hinwegziehen, danach steht er da, als wäre nichts gewesen
  weicht: [{ bis: .12, p: BT[1]!, w: [0, -.5], strich: true, tut: 'russ', bild: q('w2', .04) }, { bis: .40, p: BT[1]!, w: [-.5, -.9], bild: q('w2', -.05), tut: 'rutscht' }, { bis: .50, p: mische(BT[1]!, BR, .5), w: [-.8, -.1], bild: q('l1', .04) }, { bis: .74, p: BR, w: 0, bild: q('o2') }],
  ohneBogen: [2],
};
// ---------- Schneider ----------
const C = WAFFEN.schere, CR = C.ruhe, CT = C.treff, CZ = C.zurueck, amFaden = (von: number, bis: number, hoch = .5): Blatt => ({ bis, p: C_SPRUNG, w: [von, 1], z: [hoch * .5, hoch], strich: true });
const SCHNEIDER: Ablauf = {
  ohneBogen: [0, 1, 2, 3, 4], // Eine Schere zieht keinen Bogen, sie fällt zu: zwei Striche in pinsel.ts
  anlauf: [
    // Er wirft die Nadel, der Faden spannt sich, dann zieht er ihn hin
    [{ bis: .30, p: C_NADEL, tut: 'nadel' }, { bis: .42, p: C_FADEN }, amFaden(0, .72), { bis: .88, p: 1.62, w: 1 }, WISCH],
    [{ bis: .12, p: 1.13 }, { bis: .26, p: C_NADEL, tut: 'nadelhoch' }, { bis: .50, p: C_SPRUNG, w: [0, .8], z: [.6, 2.3], strich: true }, { bis: .72, p: C_SPRUNG, w: [.8, 1], z: [2.4, 2.5] }, { bis: .88, p: 1.62, w: 1, z: [2.2, .6] }, WISCH],
    // Zwei ruhige Schritte, dann erst wirft er
    [{ bis: .20, p: 1.13, w: [0, .14], bild: q('l1', .02) }, { bis: .40, p: C_NADEL, w: .14, tut: 'nadel' }, amFaden(.14, .70, .12), { bis: .88, p: 1.62, w: 1 }, WISCH],
    [{ bis: .24, p: C_NADEL, tut: 'nadel' }, { bis: .56, p: C_FADEN, tut: 'stramm' }, amFaden(0, .74), { bis: .88, p: 1.62, w: 1 }, WISCH],
    [{ bis: .20, p: C_NADEL, tut: 'nadel' }, { bis: .50, p: C_FADEN, tut: 'stramm' }, { bis: .72, p: C_SPRUNG, w: [0, 1], z: [.6, 2.0], strich: true }, { bis: .88, p: 1.62, w: 1, z: [1.9, .7] }, WISCH]],
  kette: [
    { hieb: 2, b: [{ bis: .34, p: C_NADEL, tut: 'nadel' }, { bis: .80, p: 1.62, w: [0, 1], strich: true }, WISCH] },
    { hieb: 1, b: [{ bis: .40, p: C_SPRUNG, an: -1.0, z: [.6, 1.9], tut: 'nadelhoch' }, { bis: .80, p: C_SPRUNG, w: 1, z: [2.0, .7] }, WISCH] },
    { hieb: 3, b: [{ bis: .46, p: C_FADEN, tut: 'stramm' }, { bis: .82, p: 1.5, w: 1 }, WISCH] }],
  nach: [{ bis: .05, p: 1.76 }, { bis: .20, p: 1.90 }, { bis: 9, p: 2.28 }],
  rueck: [{ bis: .14, p: CZ[0]!, w: 0 }, { bis: .24, p: CZ[1]!, w: [0, .2], z: [.2, .6], tut: 'faden' }, { bis: .50, p: CZ[1]!, w: [.2, .9], z: [.6, .5], strich: true }, { bis: .58, p: CZ[2]!, w: 1, z: .2 }, { bis: .72, p: CZ[3]!, w: 1, tut: 'staub', bild: q('l2', -.04) }, { bis: .92, p: CZ[4]!, w: 1 }, { bis: 1, p: CR, w: 1 }],
  krit: [
    { vor: [{ bis: .2, p: C.krit[1]!, w: 1, strich: true, tut: 'faden' }, { bis: 1, p: C.krit[1]!, w: 1, dehn: 1.1 }], nach: [{ bis: .5, p: C.krit[1]!, w: 1 }, { bis: 1, p: C.krit[2]!, w: 1 }] },
    { vor: [{ bis: .16, p: C_NADEL, tut: 'nadelhoch' }, { bis: .36, p: C_SPRUNG, w: [0, 1], z: [1, 2.9], strich: true }, { bis: .74, p: C_SPRUNG, w: 1, z: [2.9, 2.7] }, { ...WISCH, h: 1 }], nach: [{ bis: .1, p: 1.76, h: 1, w: 1 }, { bis: .44, p: 1.9, h: 1, w: 1 }, { bis: 1, p: 2.2, h: 1, w: 1 }] },
    { vor: [...[2, 3, 1, 0, 2].map((h, i): Blatt => ({ bis: .74 * (i + 1) / 5, p: 1.76, h, an: [-2.2, -1.3, -2.6, -1.6, -2.0][i]!, z: [0, .8, .3, 1.2, 0][i]!, strich: true, ...(i % 2 ? {} : { tut: 'faden' as const }) })), { bis: 1, p: C.krit[1]!, w: 1, dehn: 1.1 }], nach: [{ bis: .5, p: C.krit[1]!, w: 1 }, { bis: 1, p: C.krit[2]!, w: 1 }] }],
  treff: [
    [{ bis: .16, p: CT[0]!, w: [0, -.8], strich: true }, { bis: .46, p: CT[2]!, w: [-.8, -.9], tut: 'staub' }, { bis: .60, p: CZ[4]!, w: [-.8, -.1], bild: q('l1') }, { bis: .70, p: CR, w: 0 }],
    [{ bis: .22, p: CT[3]!, w: [0, -1.7], z: [.2, .4], strich: true }, { bis: .36, p: CT[1]!, w: [-1.7, -2.1], tut: 'staub' }, { bis: .74, p: CT[4]!, w: -2.1, tut: 'schnapp' }, { bis: .92, p: CT[2]!, w: -2.0, bild: q('o1', -.03) }, { bis: 1.06, p: C_SPRUNG, w: [-1.8, -.1], z: .3, strich: true }, { bis: 1.18, p: CZ[4]!, w: 0, tut: 'staub', bild: q('l2', -.04) }],
    // Er fängt es zwischen den offenen Schneiden, dann schnappen sie zu
    [{ bis: .10, p: CT[5]!, w: [0, -.4], bild: q('w1', -.06) }, { bis: .34, p: CT[5]!, w: -.4, tut: 'schnapp', bild: q('w1') }, { bis: .48, p: C_FADEN, w: [-.4, -.1], tut: 'stramm' }, { bis: .58, p: CR, w: 0 }]],
  // Ein einziger knapper Schritt aus dem Weg, die Schere aus der Bahn gehoben, dann geht er zurück
  weicht: [{ bis: .12, p: CT[2]!, w: [0, -.8], strich: true, bild: q('w2', -.06) }, { bis: .40, p: CT[2]!, w: -.8, tut: 'staub', bild: q('w2') }, { bis: .58, p: CZ[4]!, w: [-.8, 0], bild: q('l1', .02) }, { bis: .64, p: CR, w: 0 }],
};
// ---------- Rotkappe ----------
const X = WAFFEN.axt, XR = X.ruhe, XT = X.treff, XZ = X.zurueck, jagt = (von: number, bis: number, ab: number, zu: number): Blatt[] => [{ bis: ab + (zu - ab) * .5, p: X_RENNT, w: [von, (von + bis) / 2], z: [0, .10], tut: 'schleift' }, { bis: zu, p: X_RENNT, w: [(von + bis) / 2, bis], z: [.10, 0], strich: true }];
const ROT: Ablauf = {
  anlauf: [
    [{ bis: .16, p: 1.13 }, ...jagt(0, .55, .16, .50), { bis: .72, p: X_HOCH, w: [.55, 1], z: [.4, 1.5], tut: 'staub', strich: true }, { bis: .90, p: 1.62, w: 1, z: [1.4, .3] }, WISCH],
    [{ bis: .12, p: 1.13, bild: q('l1') }, ...jagt(0, .85, .12, .62), { bis: .78, p: X_SCHULTER, w: [.85, 1] }, { bis: .90, p: 1.5, w: 1 }, WISCH],
    [{ bis: .14, p: 1.13, bild: q('l1') }, ...jagt(0, 1, .14, .72), { bis: .90, p: 1.5, w: 1, tut: 'rutscht', bild: q('l2', -.05) }, WISCH],
    [{ bis: .12, p: 1.13, bild: q('l1') }, ...jagt(0, .45, .12, .40), { bis: .62, p: X_HOCH, w: [.45, .95], z: [.6, 2.6], tut: 'staub', strich: true }, { bis: .78, p: 1.5, w: [.95, 1], z: 2.7 }, { bis: .90, p: 1.62, w: 1, z: [2.3, .7] }, WISCH],
    [{ bis: .22, p: X_PELZ }, ...jagt(0, 1, .22, .72), { bis: .90, p: 1.62, w: 1 }, WISCH]],
  kette: [
    { hieb: 2, b: [{ bis: .36, p: X_RENNT, w: [0, 1], tut: 'schleift' }, { bis: .80, p: 1.5, w: 1 }, WISCH] },
    { hieb: 0, b: [{ bis: .40, p: X_HOCH, an: -.9, z: [.5, 1.6], strich: true }, { bis: .80, p: 1.62, w: 1, z: [1.6, .5] }, WISCH] },
    { hieb: 1, b: [{ bis: .42, p: X_SCHULTER, an: -.7, bild: q('o1', -.03) }, { bis: .80, p: 1.5, w: [.6, 1], strich: true }, WISCH] },
    { hieb: 4, b: [{ bis: .34, p: X_SCHULTER, w: [0, 1] }, { bis: .80, p: 1.62, w: 1 }, WISCH] }],
  nach: [{ bis: .06, p: 1.76 }, { bis: .22, p: 1.90 }, { bis: 9, p: 2.28 }],
  rueck: [{ bis: .12, p: XZ[0]!, w: 0 }, { bis: .40, p: XZ[1]!, w: [0, .45], z: [0, .12], tut: 'laub' }, { bis: .56, p: XZ[2]!, w: [.45, .72], strich: true }, { bis: .70, p: XZ[1]!, w: [.72, 1], strich: true }, { bis: .84, p: XZ[3]!, w: 1, tut: 'rutscht', bild: q('l2', -.06) }, { bis: .94, p: XZ[4]!, w: 1 }, { bis: 1, p: XR, w: 1 }],
  krit: [
    { vor: [{ bis: .22, p: X_RENNT, w: [0, 1], strich: true, tut: 'schleift' }, { bis: 1, p: X.krit[1]!, w: 1, dehn: 1.1 }], nach: [{ bis: .5, p: X.krit[1]!, w: 1 }, { bis: 1, p: X.krit[2]!, w: 1 }] },
    { vor: [{ bis: .16, p: XT[4]!, tut: 'staub' }, { bis: .40, p: X_HOCH, w: [0, 1], z: [.8, 3.2], strich: true }, { bis: .76, p: X_HOCH, w: 1, z: [3.2, 3.0] }, { ...WISCH, h: 0 }], nach: [{ bis: .12, p: 1.76, h: 0, w: 1 }, { bis: .48, p: 1.9, h: 0, w: 1 }, { bis: 1, p: 2.2, h: 0, w: 1 }] },
    { vor: [...[2, 1, 4, 0, 2].map((h, i): Blatt => ({ bis: .76 * (i + 1) / 5, p: 1.76, h, an: [-1.8, -1.1, -2.2, -1.2, -1.7][i]!, z: [0, .2, 0, .9, 0][i]!, strich: true, ...(i % 2 ? {} : { tut: 'laub' as const }) })), { bis: 1, p: X.krit[1]!, w: 1, dehn: 1.08 }], nach: [{ bis: .5, p: X.krit[1]!, w: 1 }, { bis: 1, p: X.krit[2]!, w: 1 }] }],
  treff: [
    [{ bis: .14, p: XT[0]!, w: [0, -.6], strich: true }, { bis: .40, p: XT[1]!, w: [-.6, -.7], tut: 'staub' }, { bis: .58, p: XT[2]!, w: [-.7, -.2] }, { bis: .70, p: XR, w: 0 }],
    [{ bis: .20, p: XT[3]!, w: [0, -1.5], z: [.3, .5], strich: true }, { bis: .70, p: XT[4]!, w: [-1.5, -2.2], tut: 'rutscht' }, { bis: .86, p: XT[2]!, w: -2.1 }, { bis: 1.08, p: X_RENNT, w: [-2.0, -.1], strich: true, tut: 'laub' }, { bis: 1.18, p: XZ[4]!, w: 0, tut: 'staub' }],
    // Der Axtstiel hält dagegen
    [{ bis: .10, p: XT[5]!, w: [0, -.5], tut: 'staub', bild: q('d1', -.07, { sy: .97 }) }, { bis: .36, p: XT[5]!, w: -.5, bild: q('d1') }, { bis: .48, p: XT[1]!, w: [-.5, -.1], bild: q('l2', .02) }, { bis: .58, p: XR, w: 0 }]],
  // Ein Satz zurück mit angezogenen Beinen, sie landet geduckt mit der Hand am Boden und ist sofort wieder da
  weicht: [{ bis: .22, p: XT[2]!, w: [0, -1.5], z: [.2, .9], strich: true, tut: 'laub', bild: q('d2', -.05) }, { bis: .42, p: X_BILD.X_KNIET, w: -1.7, tut: 'rutscht', bild: q('l1') }, { bis: .56, p: X_RENNT, w: [-1.6, -.1], strich: true }, { bis: .66, p: XZ[4]!, w: 0, bild: q('l2', -.04) }],
};
// ---------- Trommler ----------
/** marsch: n Tritte von `von` nach `bis`, jeder rückt schnell vor und steht dann auf dem Schlag. */
const TR = WAFFEN.trommel, TT = TR.treff, TZ = TR.zurueck, marsch = (von: number, bis: number, ab: number, zu: number, n: number): Blatt[] => Array.from({ length: n }, (_, i): Blatt[] => { const d = (zu - ab) / n, a = ab + d * i, w0 = von + (bis - von) * i / n, w1 = von + (bis - von) * (i + 1) / n; return [{ bis: a + d * .55, p: T_MARSCH, w: [w0, w1], z: [.10, 0], strich: true }, { bis: a + d, p: i % 2 ? TR.ruhe : T_MARSCH, w: w1, tut: 'tritt' }]; }).flat();
const TROMMLER: Ablauf = {
  ohneBogen: [4],
  anlauf: [
    [{ bis: .10, p: 1.13 }, ...marsch(0, 1, .10, .66, 3), { bis: .88, p: T_HOCH, w: 1 }, WISCH],
    // Er rennt, der Stoß kommt aus vollem Lauf
    [{ bis: .10, p: 1.13 }, { bis: .30, p: T_RENNT, w: [0, .34], z: [.05, .2], strich: true, tut: 'tritt', bild: q('l1', .03) }, { bis: .50, p: T_RENNT, w: [.34, .68], z: [.2, .05], strich: true, tut: 'tritt', bild: q('b3', .03) }, { bis: .70, p: T_RENNT, w: [.68, 1], z: [.05, .1], strich: true, tut: 'tritt', bild: q('l1', .06) }, { bis: .90, p: 1.5, w: 1 }, WISCH],
    // Ein Schlag aufs Fell, und die Welle trägt ihn hin
    [{ bis: .22, p: T_HOCH }, { bis: .36, p: T_FELL, tut: 'schlagfell' }, { bis: .56, p: T_SATZ, w: [0, 1], z: [.2, .3], strich: true }, { bis: .88, p: 1.5, w: 1, tut: 'tritt' }, WISCH],
    [{ bis: .10, p: 1.13 }, ...marsch(0, .5, .10, .42, 2), { bis: .62, p: T_LUFT, w: [.5, 1], z: [.5, 2.2], tut: 'schlagfell', strich: true }, { bis: .88, p: 1.5, w: 1, z: [2.3, .8] }, WISCH],
    [{ bis: .10, p: 1.13 }, ...marsch(0, .92, .10, .60, 3), { bis: .88, p: 1.5, w: .92 }, { ...WISCH, w: .92 }]],
  kette: [
    { hieb: 2, b: [{ bis: .30, p: 1.13, an: -.4, tut: 'tritt' }, { bis: .82, p: 1.5, w: 1 }, WISCH] },
    { hieb: 1, b: [{ bis: .34, p: T_RENNT, an: -.6, tut: 'tritt', bild: q('l1', .04) }, { bis: .82, p: 1.5, w: [.7, 1], strich: true }, WISCH] },
    { hieb: 0, b: [{ bis: .30, p: T_MARSCH, w: 1, tut: 'tritt' }, { bis: .84, p: T_HOCH, w: 1 }, WISCH] },
    { hieb: 4, b: [{ bis: .32, p: T_HOCH, an: -.5, tut: 'wirbelt' }, { bis: .84, p: 1.5, an: -.5 }, WISCH] }],
  nach: [{ bis: .06, p: 1.76 }, { bis: .26, p: 1.90 }, { bis: 9, p: 2.28 }],
  rueck: [{ bis: .16, p: TZ[0]!, w: 0 }, { bis: .24, p: T_FELL, w: 0, tut: 'schlagfell' }, { bis: .50, p: TZ[1]!, w: [0, .82], z: [.4, 1.0], strich: true }, { bis: .64, p: TZ[2]!, w: [.82, .90], tut: 'rutscht', bild: q('l2', -.05) }, { bis: .76, p: T_MARSCH, w: [.90, .96], tut: 'tritt' }, { bis: .90, p: T_MARSCH, w: [.96, 1], tut: 'tritt' }, { bis: 1, p: TR.ruhe, w: 1 }],
  krit: [
    { vor: [{ bis: .30, p: T_SATZ, w: [0, 1], z: .2, strich: true }, { bis: 1, p: TR.krit[1]!, w: 1, dehn: 1.1, tut: 'schlagfell' }], nach: [{ bis: .5, p: TR.krit[1]!, w: 1 }, { bis: 1, p: TR.krit[2]!, w: 1 }] },
    { vor: [{ bis: .16, p: T_FELL, tut: 'schlagfell' }, { bis: .40, p: T_SATZ, w: [0, 1], z: [.8, 3.0], strich: true }, { bis: .76, p: T_LUFT, w: 1, z: [3.0, 2.8] }, { ...WISCH, h: 0 }], nach: [{ bis: .12, p: 1.76, h: 0, w: 1 }, { bis: .48, p: 1.9, h: 0, w: 1 }, { bis: 1, p: 2.2, h: 0, w: 1 }] },
    { vor: [...[1, 2, 1, 0, 4].map((h, i): Blatt => ({ bis: .76 * (i + 1) / 5, p: 1.76, h, an: [-2.0, -1.5, -1.8, -1.2, -1.6][i]!, strich: true, tut: i % 2 ? 'tritt' : 'wirbelt' })), { bis: 1, p: TR.krit[1]!, w: 1, dehn: 1.08 }], nach: [{ bis: .5, p: TR.krit[1]!, w: 1 }, { bis: 1, p: TR.krit[2]!, w: 1 }] }],
  treff: [
    [{ bis: .16, p: TT[0]!, w: [0, -.5], strich: true }, { bis: .40, p: TT[1]!, w: [-.5, -.6], tut: 'rutscht' }, { bis: .58, p: TT[2]!, w: [-.6, 0], tut: 'tritt' }, { bis: .68, p: TR.ruhe, w: 0 }],
    [{ bis: .24, p: TT[3]!, w: [0, -1.4], z: [.2, .3], strich: true }, { bis: .74, p: TT[4]!, w: [-1.4, -1.9], tut: 'rutscht' }, { bis: .90, p: TT[2]!, w: [-1.9, -1.0], tut: 'tritt' }, { bis: 1.06, p: TT[2]!, w: [-1.0, 0], tut: 'tritt' }, { bis: 1.18, p: TR.ruhe, w: 0 }],
    // Er reißt die Trommel hoch, der Hieb schlägt aufs Fell
    [{ bis: .10, p: TT[5]!, w: [0, -.3], tut: 'schlagfell', bild: q('w1', -.06) }, { bis: .36, p: TT[5]!, w: -.3, bild: q('w1') }, { bis: .48, p: T_FELL, w: -.3, bild: q('l2') }, { bis: .58, p: TR.ruhe, w: [-.3, 0], tut: 'tritt' }]],
  // Ein Schritt zurück auf dem Schlag, die Trommel aus der Bahn, ein Schritt vor auf dem nächsten
  weicht: [{ bis: .14, p: TT[1]!, w: [0, -1.0], strich: true, tut: 'tritt', bild: q('w2', -.05) }, { bis: .42, p: TT[1]!, w: -1.0, bild: q('w2') }, { bis: .56, p: T_MARSCH, w: [-1.0, 0], tut: 'tritt' }, { bis: .64, p: TR.ruhe, w: 0 }],
};
export const ABLAUF: Record<WaffenId, Ablauf> = { schwert: PRINZ, axt: ROT, schaufel: GRAEBER, besen: RUSS, schere: SCHNEIDER, trommel: TROMMLER };
/** Das Blatt zur Zeit u und wie weit es ist, 0 bis 1. Hinter dem Ende null. */
export function folge(L: Blatt[], u: number): { b: Blatt; i: number; k: number; dauer: number } | null { let ab = 0; for (let i = 0; i < L.length; i++) { const b = L[i]!; if (u < b.bis) return { b, i, k: Math.max(0, (u - ab) / (b.bis - ab)), dauer: b.bis - ab }; ab = b.bis; } return null; }
export const wert = (w: Weg | undefined, k: number, sonst = 0): number => w === undefined ? sonst : typeof w === 'number' ? w : w[0] + (w[1] - w[0]) * k;
