/** Haltungen und Hiebe des Helden. x = linke Seite der Figur, y = oben, z = nach vorn, in Metern; Drehungen [links/rechts, vor/zurück, seitlich] in Grad. */
export type V = [number, number, number];
export interface Pose {
  /** Überschlag nach vorn. */ x: number;   /** Drehung der ganzen Figur, 90 = genau zum Gegner. */ y: number; /** Hüfte (Abstand zum Stand), Drehung von Hüfte, Brust, Kopf. */ h: V; hr: V; cr: V; kr: V;
  /** Füße rechts/links mit Drehung. */ fr: V; frr: V; fl: V; flr: V; /** Rechte Hand am Stiel, Richtung des Stiels (Seite, Höhe), Drehung der Schneide. */ g: V; az: number; el: number; ro: number;
  /** Linke Hand, wenn frei (lf 1), sonst im Abstand sep am Stiel. */ l: V; lf: number; sep: number; /** Wohin die Ellbogen zeigen. */ er: V; elb: V; faust: number; /** 0 ruhig, 1 Kampf. */ wut: number;
}
const RUHE: Pose = { x: 0, y: 48, h: [.035, -.03, 0], hr: [-16, -2, 4], cr: [-4, -6, -5], kr: [-26, 6, -8], fr: [-.13, 0, -.06], frr: [-42, 0, 0], fl: [.14, 0, .13], flr: [14, 0, 0], g: [-.13, 1.2, .3], az: -6, el: 152, ro: 0, l: [.2, .93, .06], lf: 1, sep: .3, er: [-.75, -.7, .1], elb: [.8, 0, -.7], faust: .5, wut: .15 };
const p = (o: Partial<Pose>): Pose => ({ ...RUHE, y: 74, hr: [0, 0, 0], cr: [0, 0, 0], kr: [-14, 0, 0], h: [0, -.05, 0], lf: 0, sep: .34, er: [-.8, -.7, -.2], elb: [.7, -.8, 0], faust: 1, wut: 1, az: 0, ...o });
export type Key = [number, Pose];
export interface Waffe { ruhe: Pose; /** Kunststück in der Ruhe, Sekunden ab Beginn. */ kunst: Key[]; hiebe: Key[][]; ende: Key[]; /** Kritischer Treffer: lauern, durchgezogen, Klinge abschlagen. */ krit: Pose[]; spur: [[number, number], [number, number]]; zurueck: Pose[]; }
/** Zeitachse aller Hiebe: 1.13 Anlauf, 1.30 Absprung, 1.74 Einschlag, 2.40 Rücksprung, 3.15 Stand. */
const HIEBE: Key[][] = [
  [ // von oben, aus dem Sprung
    [1.13, p({ h: [0, -.40, -.08], hr: [-30, 24, 0], cr: [-46, 42, 0], kr: [-10, -6, 0], g: [-.26, .84, -.02], el: 196, az: -10, sep: .3, fr: [-.18, 0, -.5], frr: [-40, 30, 0], fl: [.16, 0, .38] })],
    [1.30, p({ h: [0, .0, .05], hr: [-18, 10, 0], cr: [-26, 0, 0], g: [-.2, 1.5, .12], el: 205, fr: [-.13, .02, -.42], frr: [0, 55, 0], fl: [.12, .3, .2], flr: [0, 25, 0] })],
    [1.50, p({ h: [0, .06, 0], hr: [-20, -8, 0], cr: [-24, -24, 0], kr: [-14, 12, 0], g: [-.12, 1.82, -.02], el: 218, sep: .26, fr: [-.13, .42, -.42], frr: [0, 75, 0], fl: [.12, .5, .16], flr: [0, 30, 0], elb: [.8, .2, .6], er: [-.8, .2, .6] })],
    [1.64, p({ h: [0, .0, .05], hr: [-6, 12, 0], cr: [-4, 10, 0], g: [-.08, 1.72, .36], el: 128, sep: .28, fr: [-.13, .22, -.45], frr: [0, 60, 0], fl: [.12, .2, .4], flr: [0, -10, 0] })],
    [1.74, p({ h: [0, -.42, .12], hr: [12, 30, 0], cr: [18, 54, 0], kr: [4, 0, 0], g: [-.03, .84, .72], el: -6, sep: .3, fr: [-.17, 0, -.78], frr: [-25, 48, 0], fl: [.14, 0, .56] })],
    [1.90, p({ h: [0, -.47, .12], hr: [16, 34, 0], cr: [24, 62, 0], kr: [4, -4, 0], g: [0, .58, .66], el: -26, sep: .3, fr: [-.17, 0, -.78], frr: [-25, 50, 0], fl: [.14, 0, .56] })],
    [2.28, p({ h: [0, -.42, .10], hr: [10, 24, 0], cr: [16, 44, 0], kr: [-4, 0, 0], g: [0, .7, .58], el: -24, sep: .3, fr: [-.16, 0, -.6], frr: [-25, 38, 0], fl: [.14, 0, .46], wut: .6 })]],
  [ // einhändig von unten hoch, Axt endet lässig auf der Schulter
    [1.13, p({ h: [0, -.2, -.02], hr: [-40, 8, 0], cr: [-58, 14, 0], g: [-.42, .92, -.22], el: -160, ro: 180, lf: 1, l: [.3, 1.0, .45], fr: [-.18, 0, -.3], frr: [-50, 0, 0], fl: [.14, 0, .26] })],
    [1.30, p({ h: [0, -.16, .05], hr: [-40, 12, 0], cr: [-56, 16, 0], g: [-.44, .86, -.26], el: -152, ro: 180, lf: 1, l: [.32, 1.12, .48], fr: [-.16, .02, -.44], frr: [-10, 50, 0], fl: [.13, .16, .3] })],
    [1.50, p({ h: [0, -.14, .08], hr: [-34, 14, 0], cr: [-48, 18, 0], g: [-.46, .8, -.2], el: -146, ro: 180, lf: 1, l: [.34, 1.16, .44], fr: [-.15, .26, -.46], frr: [0, 70, 0], fl: [.13, .16, .42], flr: [0, 5, 0] })],
    [1.64, p({ h: [0, -.24, .08], hr: [-14, 14, 0], cr: [-18, 16, 0], g: [-.36, .74, .22], el: -86, ro: 180, lf: 1, l: [.42, 1.1, .2], fr: [-.17, .05, -.52], frr: [-20, 40, 0], fl: [.14, 0, .46] })],
    [1.74, p({ h: [0, -.1, .12], hr: [18, 2, 0], cr: [30, -8, 0], kr: [-4, 4, 0], g: [-.1, 1.2, .62], el: 14, ro: 180, lf: 1, l: [.52, 1.12, -.12], fr: [-.16, 0, -.5], frr: [-20, 42, 0], fl: [.14, 0, .4] })],
    [1.88, p({ h: [0, -.02, .12], hr: [30, -6, 0], cr: [44, -18, 0], kr: [-4, 4, 0], g: [.06, 1.72, .36], el: 96, ro: 180, lf: 1, l: [.5, 1.02, -.2], fr: [-.15, 0, -.46], frr: [-20, 46, 0], fl: [.14, 0, .36] })],
    [2.28, p({ h: [0, -.05, .06], hr: [18, -2, 0], cr: [26, -10, 0], kr: [-12, 6, 0], g: [-.06, 1.5, .34], el: 126, ro: 200, lf: 1, l: [.42, .96, -.05], fr: [-.15, 0, -.4], frr: [-26, 30, 0], fl: [.14, 0, .3], wut: .5 })]],
  [ // flacher Wirbel
    [1.13, p({ y: 74, h: [0, -.2, 0], hr: [-34, 6, 0], cr: [-60, 8, 0], g: [-.36, 1.12, .0], az: -150, el: 8, ro: 90, sep: .28, fr: [-.2, 0, -.26], frr: [-50, 0, 0], fl: [.16, 0, .24] })],
    [1.30, p({ y: 90, h: [0, -.06, .02], hr: [-28, 6, 0], cr: [-50, 6, 0], g: [-.34, 1.2, .1], az: -130, el: 6, ro: 90, sep: .28, fr: [-.14, .05, -.4], frr: [-10, 50, 0], fl: [.12, .25, .2] })],
    [1.52, p({ y: 250, h: [0, .0, 0], hr: [-16, 4, 0], cr: [-30, 2, 0], g: [-.26, 1.28, .3], az: -80, el: 6, ro: 90, sep: .28, fr: [-.12, .42, -.24], frr: [0, 60, 0], fl: [.12, .34, .12], flr: [0, 30, 0] })],
    [1.66, p({ y: 380, h: [0, -.12, 0], hr: [-6, 8, 0], cr: [-10, 6, 0], g: [-.16, 1.2, .46], az: -46, el: 2, ro: 90, sep: .28, fr: [-.16, .1, -.4], frr: [0, 40, 0], fl: [.14, .06, .3] })],
    [1.74, p({ y: 434, h: [0, -.26, .06], hr: [16, 12, 0], cr: [28, 14, 0], kr: [4, 4, 0], g: [-.02, 1.04, .6], az: 12, el: -4, ro: 90, sep: .28, fr: [-.2, 0, -.5], frr: [-30, 34, 0], fl: [.18, 0, .42] })],
    [1.92, p({ y: 446, h: [0, -.3, .06], hr: [34, 10, 0], cr: [56, 12, 0], kr: [-8, 4, 0], g: [.26, 1.0, .46], az: 92, el: -2, ro: 90, sep: .28, fr: [-.2, 0, -.5], frr: [-30, 40, 0], fl: [.18, 0, .42] })],
    [2.28, p({ y: 438, h: [0, -.26, .04], hr: [28, 8, 0], cr: [46, 10, 0], kr: [-10, 4, 0], g: [.26, 1.02, .44], az: 96, el: 0, ro: 90, sep: .28, fr: [-.2, 0, -.46], frr: [-30, 34, 0], fl: [.18, 0, .4], wut: .5 })]],
  [ // Salto, die Axt schlägt mit der ganzen Drehung ein
    [1.13, p({ h: [0, -.26, -.04], hr: [-20, 16, 0], cr: [-30, 24, 0], g: [-.24, 1.0, .1], el: 200, sep: .3, fr: [-.17, 0, -.3], frr: [-40, 0, 0], fl: [.15, 0, .24] })],
    [1.30, p({ x: 20, h: [0, -.02, 0], hr: [-14, 10, 0], cr: [-20, 6, 0], g: [-.16, 1.5, .24], el: 176, sep: .3, fr: [-.13, .1, -.34], frr: [0, 60, 0], fl: [.12, .3, .1], flr: [0, 30, 0] })],
    [1.50, p({ x: 190, h: [0, .1, 0], hr: [-10, 40, 0], cr: [-12, 50, 0], kr: [-10, 40, 0], g: [-.1, 1.3, .5], el: 150, sep: .28, fr: [-.13, .62, .1], frr: [0, 40, 0], fl: [.12, .66, .2], flr: [0, 40, 0] })],
    [1.64, p({ x: 318, h: [0, .02, 0], hr: [-6, 10, 0], cr: [-4, 8, 0], g: [-.08, 1.6, .4], el: 112, sep: .28, fr: [-.13, .3, -.2], frr: [0, 50, 0], fl: [.12, .26, .3], flr: [0, 0, 0] })],
    [1.74, p({ x: 360, h: [0, -.36, .08], hr: [10, 28, 0], cr: [16, 50, 0], kr: [4, 0, 0], g: [-.03, .84, .62], el: -10, sep: .3, fr: [-.2, 0, -.6], frr: [-25, 40, 0], fl: [.18, 0, .46] })],
    [1.90, p({ x: 360, h: [0, -.42, .08], hr: [14, 32, 0], cr: [22, 58, 0], kr: [4, -4, 0], g: [0, .6, .56], el: -28, sep: .3, fr: [-.2, 0, -.6], frr: [-25, 42, 0], fl: [.18, 0, .46] })],
    [2.28, p({ x: 360, h: [0, -.36, .06], hr: [10, 24, 0], cr: [16, 44, 0], kr: [-4, -6, 0], g: [0, .66, .56], el: -24, sep: .3, fr: [-.2, 0, -.6], frr: [-25, 38, 0], fl: [.18, 0, .44], wut: .6 })]],
  [ // drei Schnitte in einem Atemzug, der letzte einhändig
    [1.13, p({ h: [0, -.16, 0], hr: [-34, 6, 0], cr: [-56, 8, 0], g: [-.4, 1.0, -.08], el: -150, ro: 180, lf: 1, l: [.32, 1.05, .4], fr: [-.18, 0, -.26], frr: [-50, 0, 0], fl: [.15, 0, .24] })],
    [1.36, p({ h: [0, -.04, .02], hr: [20, 0, 0], cr: [36, -6, 0], g: [.02, 1.5, .4], el: 70, ro: 180, lf: 1, l: [.46, 1.1, -.1], fr: [-.14, .1, -.4], frr: [-10, 50, 0], fl: [.12, .2, .24] })],
    [1.46, p({ h: [0, .0, .02], hr: [0, -6, 0], cr: [4, -10, 0], g: [-.1, 1.62, .32], el: 130, ro: 200, lf: 1, l: [.44, 1.2, .1], fr: [-.13, .26, -.4], frr: [0, 60, 0], fl: [.12, .3, .2] })],
    [1.60, p({ h: [0, -.12, .06], hr: [16, 16, 0], cr: [30, 26, 0], g: [.02, 1.0, .5], el: -40, ro: 330, lf: 1, l: [.46, 1.1, -.1], fr: [-.16, .06, -.48], frr: [-15, 45, 0], fl: [.14, .04, .4] })],
    [1.67, p({ h: [0, -.2, .08], hr: [-6, 12, 0], cr: [-14, 14, 0], g: [-.28, .9, .34], el: -66, ro: 520, lf: 1, l: [.42, 1.12, .2], fr: [-.17, 0, -.54], frr: [-20, 42, 0], fl: [.15, 0, .44] })],
    [1.74, p({ h: [0, -.12, .12], hr: [18, 2, 0], cr: [32, -6, 0], kr: [-4, 4, 0], g: [-.08, 1.24, .52], el: 18, ro: 540, lf: 1, l: [.5, 1.05, -.14], fr: [-.16, 0, -.52], frr: [-20, 42, 0], fl: [.14, 0, .42] })],
    [1.90, p({ h: [0, -.02, .12], hr: [30, -6, 0], cr: [46, -18, 0], kr: [-10, 6, 0], g: [.06, 1.64, .3], el: 104, ro: 540, lf: 1, l: [.48, .98, -.2], fr: [-.15, 0, -.48], frr: [-20, 46, 0], fl: [.14, 0, .38] })],
    [2.28, p({ h: [0, -.05, .06], hr: [18, -2, 0], cr: [26, -10, 0], kr: [-16, 8, 0], g: [-.06, 1.46, .34], el: 128, ro: 560, lf: 1, l: [.42, .94, -.05], fr: [-.15, 0, -.4], frr: [-26, 30, 0], fl: [.14, 0, .3], wut: .4 })]],
];
const ENDE: Key[] = [
  [2.42, p({ h: [0, -.22, 0], hr: [-6, 12, 0], cr: [-8, 16, 0], g: [-.12, 1.1, .42], el: 60, lf: 1, l: [.36, 1.0, .1], fr: [-.16, 0, -.3], fl: [.14, 0, .28], wut: .3 })],
  [2.62, p({ y: 66, h: [0, .04, 0], hr: [-10, -6, 0], cr: [-10, -8, 0], g: [-.16, 1.4, .38], el: 110, lf: 1, l: [.42, 1.06, -.02], fr: [-.13, .22, -.24], frr: [-10, 40, 0], fl: [.12, .34, .1], flr: [0, 20, 0], wut: .3 })],
  [2.87, p({ y: 56, h: [.01, -.15, 0], hr: [-14, 8, 2], cr: [-8, 10, -3], kr: [-20, 6, -4], g: [-.14, 1.14, .32], el: 150, az: -6, lf: 1, l: [.3, .9, .1], fr: [-.14, 0, -.12], frr: [-36, 0, 0], fl: [.14, 0, .16], wut: .2 })], [3.15, RUHE]];
const r = (o: Partial<Pose>): Pose => ({ ...RUHE, ...o });
/** Axt hochwerfen, einmal kreisen lassen, wieder auf die Schulter. */
const KUNST: Key[] = [[0, RUHE], [.25, r({ h: [.02, -.07, 0], g: [-.2, 1.1, .34], el: 140 })], [.55, r({ h: [.03, -.01, 0], kr: [-8, -4, -4], cr: [-14, -8, -3], g: [-.3, 1.24, .42], el: 40, er: [-.9, -.6, -.2] })], [.80, r({ kr: [-10, 0, -4], cr: [-16, -6, -3], g: [-.36, 1.2, .4], el: -90, er: [-.9, -.5, -.2] })], [1.02, r({ kr: [-12, 0, -4], cr: [-14, -6, -3], g: [-.36, 1.24, .38], el: -220, er: [-.9, -.5, -.2] })], [1.30, r({ kr: [-18, -4, -6], cr: [-8, -8, -4], g: [-.24, 1.42, .34], el: -300 + 100 })], [1.50, r({ h: [.03, -.06, 0], kr: [-26, 8, -8], g: [-.13, 1.17, .3], el: -208 })], [1.9, r({ el: -208 })]];
// ---------- Schwert ----------
/** Ruhe: das Schwert liegt quer hinter dem Nacken, beide Hände lässig darüber. */
const S_RUHE: Pose = { ...RUHE, y: 40, h: [.045, -.03, 0], hr: [-14, -4, 5], cr: [-2, -8, -5], kr: [-22, 8, -9], g: [-.42, 1.45, -.10], az: 92, el: 5, ro: 180, l: [.40, 1.47, -.08], lf: 1, er: [-.5, -1, -.2], elb: [.5, -1, -.2], faust: .7 };
const s = (o: Partial<Pose>): Pose => p({ sep: -.13, ...o }), S_AX = (K: Key[], tiefer = .08): Key[] => K.map(([t, q]) => [t, { ...q, sep: -.13, h: [q.h[0], q.h[1] - (t > 1.7 || t < 1.2 ? tiefer : 0), q.h[2]] }]);
const S_HIEBE: Key[][] = [
  [ // Fallhieb: tief geduckt, hoch in die Luft, senkrecht durch
    [1.13, s({ h: [0, -.42, -.10], hr: [-34, 22, 0], cr: [-52, 40, 0], kr: [-8, -8, 0], g: [-.22, .80, -.12], el: 188, az: -8, fr: [-.18, 0, -.52], frr: [-40, 30, 0], fl: [.16, 0, .40] })],
    [1.36, s({ h: [0, -.20, .10], hr: [-30, 38, 0], cr: [-44, 56, 0], kr: [-8, -20, 0], g: [-.30, .98, -.22], el: 184, fr: [-.14, .22, -.62], frr: [0, 70, 0], fl: [.13, .12, .42], flr: [0, -5, 0] })],
    [1.50, s({ h: [0, .08, 0], hr: [-16, -14, 0], cr: [-20, -34, 0], kr: [-14, 24, 0], g: [-.10, 1.84, -.10], el: 208, fr: [-.13, .46, -.48], frr: [0, 85, 0], fl: [.13, .56, .22], flr: [0, 25, 0], elb: [.8, .2, .6], er: [-.8, .2, .6] })],
    [1.62, s({ h: [0, -.05, .05], hr: [-6, 12, 0], cr: [-4, 10, 0], g: [-.08, 1.74, .36], el: 112, fr: [-.13, .22, -.5], frr: [0, 60, 0], fl: [.12, .2, .4], flr: [0, -10, 0] })],
    [1.74, s({ h: [0, -.46, .14], hr: [12, 32, 0], cr: [18, 58, 0], kr: [4, -4, 0], g: [-.04, .86, .76], el: 4, fr: [-.17, 0, -.86], frr: [-25, 52, 0], fl: [.14, 0, .60] })],
    [1.90, s({ h: [0, -.52, .14], hr: [16, 36, 0], cr: [24, 66, 0], kr: [4, -10, 0], g: [0, .50, .64], el: -22, fr: [-.17, 0, -.86], frr: [-25, 54, 0], fl: [.14, 0, .60] })],
    [2.28, s({ h: [0, -.48, .12], hr: [14, 32, 0], cr: [22, 58, 0], kr: [0, -6, 0], g: [0, .54, .64], el: -24, fr: [-.17, 0, -.84], frr: [-25, 50, 0], fl: [.14, 0, .58], wut: .6 })]],
  [ // Ziehhieb: Klinge an der linken Hüfte, eine Hand, steigt schräg nach oben durch
    [1.13, s({ h: [0, -.46, -.04], hr: [28, 20, 0], cr: [54, 38, 0], kr: [-22, -12, 0], g: [.20, .84, .08], el: 186, az: 14, ro: 180, lf: 1, l: [.24, .82, -.10], er: [-.6, -.4, .8], fr: [-.16, 0, .42], frr: [0, 0, 0], fl: [.17, 0, -.56], flr: [40, 34, 0] })],
    [1.36, s({ h: [0, -.36, .10], hr: [28, 34, 0], cr: [54, 54, 0], kr: [-22, -20, 0], g: [.20, .84, .08], el: 188, az: 14, ro: 180, lf: 1, l: [.24, .82, -.10], er: [-.6, -.4, .8], fr: [-.15, .08, .52], frr: [0, -10, 0], fl: [.16, .14, -.62], flr: [20, 66, 0] })],
    [1.50, s({ h: [0, -.44, .06], hr: [34, 24, 0], cr: [64, 42, 0], kr: [-26, -14, 0], g: [.22, .80, .10], el: 192, az: 14, ro: 180, lf: 1, l: [.26, .82, -.10], er: [-.6, -.4, .8], fr: [-.16, 0, .50], frr: [0, 0, 0], fl: [.17, 0, -.66], flr: [40, 44, 0] })],
    [1.62, s({ h: [0, -.40, .12], hr: [8, 20, 0], cr: [14, 28, 0], kr: [-10, -8, 0], g: [-.02, .74, .50], el: 288, ro: 180, lf: 1, l: [.36, .92, -.20], fr: [-.16, 0, .54], frr: [0, 0, 0], fl: [.17, 0, -.68], flr: [40, 46, 0] })],
    [1.74, s({ h: [0, -.32, .18], hr: [-14, 12, 0], cr: [-32, 8, 0], kr: [0, 0, 0], g: [-.22, 1.18, .66], el: 376, ro: 180, lf: 1, l: [.42, 1.02, -.34], fr: [-.16, 0, .56], frr: [0, 0, 0], fl: [.17, 0, -.70], flr: [40, 48, 0] })],
    [1.90, s({ h: [0, -.24, .16], hr: [-30, 0, 0], cr: [-60, -10, 0], kr: [-2, 6, 0], g: [-.40, 1.66, .10], el: 432, ro: 180, lf: 1, l: [.34, 1.00, -.28], fr: [-.16, 0, .54], frr: [0, 0, 0], fl: [.17, 0, -.68], flr: [40, 44, 0] })],
    [2.28, s({ h: [0, -.22, .14], hr: [-28, 0, 0], cr: [-56, -8, 0], kr: [-4, 6, 0], g: [-.42, 1.62, .06], el: 440, ro: 180, lf: 1, l: [.34, .98, -.24], fr: [-.16, 0, .52], frr: [0, 0, 0], fl: [.17, 0, -.64], flr: [40, 40, 0], wut: .5 })]],
  S_AX(HIEBE[2]!).map(([t, q]): Key => [t, { ...q, ro: 50 }]), S_AX(HIEBE[3]!), S_AX(HIEBE[4]!)];
/** Rückweg: abstoßen, zwei Blätter in der Luft, tiefe Landung mit Hand am Boden, aufrichten, Klinge ausschlagen. */
const S_ZURUECK: Pose[] = [
  s({ h: [0, -.44, -.10], hr: [-8, 24, 0], cr: [-6, 40, 0], kr: [0, -14, 0], g: [-.10, .72, .50], el: -14, fr: [-.17, 0, -.50], frr: [-30, 40, 0], fl: [.15, 0, .46], flr: [0, 0, 0] }),
  s({ x: -14, h: [0, .02, -.10], hr: [-20, -14, 0], cr: [-30, -4, 0], kr: [-8, 4, 0], g: [-.36, .96, .36], el: -34, lf: 1, l: [.46, 1.26, .26], fr: [-.14, .52, .06], frr: [0, 40, 0], fl: [.14, .30, .56], flr: [0, -24, 0] }),
  s({ x: -4, h: [0, .02, -.05], hr: [-26, 6, 0], cr: [-46, 14, 0], kr: [-6, -8, 0], g: [-.52, 1.06, -.12], el: 206, lf: 1, l: [.46, 1.16, .34], fr: [-.15, .34, -.34], frr: [0, 50, 0], fl: [.14, .36, .40], flr: [0, -10, 0] }),
  s({ h: [0, -.62, -.12], hr: [-26, 34, 0], cr: [-40, 52, 0], kr: [-4, -34, 0], g: [-.52, .84, -.40], el: 166, lf: 1, l: [.20, .08, .40], elb: [.8, .2, -.2], faust: .2, fr: [-.22, 0, -.36], frr: [-50, 30, 0], fl: [.22, 0, .52] }),
  s({ h: [0, -.34, -.08], hr: [-24, 14, 0], cr: [-40, 20, 0], kr: [-8, -10, 0], g: [-.46, .98, .20], el: 60, az: -30, lf: 1, l: [.32, .84, .20], fr: [-.18, 0, -.30], frr: [-46, 10, 0], fl: [.17, 0, .36] }),
  s({ y: 58, h: [.02, -.08, 0], hr: [-22, 0, 2], cr: [-34, -4, 0], kr: [-14, 4, -4], g: [-.56, .98, .20], el: -40, az: -40, lf: 1, l: [.26, .84, .02], elb: [.8, 0, -.6], fr: [-.15, 0, -.14], frr: [-44, 0, 0], fl: [.15, 0, .20], flr: [10, 0, 0], faust: .5, wut: .4 })];
const S_KRIT: Pose[] = [
  s({ h: [0, -.46, .06], hr: [30, 26, 0], cr: [58, 44, 0], kr: [-24, -26, 0], g: [.20, .82, .10], el: 190, az: 14, ro: 180, lf: 1, l: [.26, .82, -.10], er: [-.6, -.4, .8], fr: [-.16, 0, .50], frr: [0, 0, 0], fl: [.17, 0, -.66], flr: [40, 44, 0] }),
  s({ h: [0, -.54, .14], hr: [-24, 26, 0], cr: [-52, 40, 0], kr: [6, 16, 0], g: [-.40, .74, .78], el: -4, az: -12, ro: 180, lf: 1, l: [.30, .84, -.42], elb: [.6, .4, -.6], fr: [-.16, 0, .62], frr: [0, 0, 0], fl: [.17, 0, -.84], flr: [40, 54, 0] }),
  s({ h: [0, -.10, .02], hr: [-14, 2, 0], cr: [-26, -4, 0], kr: [-6, 14, 0], g: [-.56, .98, .10], el: -48, az: -30, lf: 1, l: [.26, .84, .02], elb: [.8, 0, -.6], fr: [-.15, 0, .22], frr: [0, 0, 0], fl: [.16, 0, -.24], flr: [36, 6, 0], wut: .5 })];
/** Kamera und Haltung für ein Bild der Nahaufnahme. Punkte in Metern, die Figur schaut nach +z. */
type P2 = [number, number];
export interface Szene { p: Pose; von: V; nach: V; fov: number; roll: number; dicke?: number; wind?: number; licht?: V; /** Lider, 0 offen. */ zu: number; /** Augen und Schneide im Bild, 0..1 von links oben, für das Aufblitzen. */ augen: P2[]; klinge?: [P2, P2]; }
const n = (o: Partial<Pose>): Pose => s({ y: 0, lf: 1, ro: 180, ...o });
export const SZENEN: (Szene | null)[] = [
  null, // die Augen malt auge.ts
  { p: n({ h: [0, -.10, 0], hr: [-10, 2, 0], cr: [-16, 4, 0], kr: [-8, 16, -3], g: [-.30, 1.06, .46], az: -30, el: -6, l: [.30, .84, .06], elb: [.9, 0, -.5], fr: [-.20, 0, .20], frr: [-20, 0, 0], fl: [.20, 0, -.16], flr: [24, 0, 0] }), von: [-.06, .62, 1.18], nach: [-.06, 1.06, .1], fov: 62, roll: 4, zu: 0, licht: [2.2, 2.4, .8], wind: 14, augen: [[.490, .245], [.522, .238]], klinge: [[.34, .32], [-.02, .05]] },
  { p: n({ h: [0, -.20, 0], hr: [-14, 6, 0], cr: [-24, 16, 0], kr: [-4, 14, 0], g: [-.36, 1.24, .32], az: 86, el: 2, l: [.34, 1.24, .36], elb: [.8, -.4, .2] }), von: [.16, 1.12, .92], nach: [.02, 1.27, .1], fov: 30, roll: -14, zu: 0, licht: [2.6, 1.8, .4], augen: [[.383, .178], [.483, .207]], klinge: [[.06, .19], [.92, .45]] },
];
const S_KUNST: Key[] = [[0, S_RUHE], [.45, { ...S_RUHE, cr: [-20, -2, 0], g: [-.46, 1.20, .22], az: 20, el: 80, l: [.24, .90, .04], elb: [.8, 0, -.7] }], [.75, { ...S_RUHE, cr: [-20, -2, 0], g: [-.46, 1.12, .30], az: 0, el: -100, l: [.24, .90, .04], elb: [.8, 0, -.7] }], [1.05, { ...S_RUHE, cr: [-20, -2, 0], g: [-.46, 1.16, .28], az: 0, el: -280, l: [.24, .90, .04], elb: [.8, 0, -.7] }], [1.6, { ...S_RUHE, cr: [-24, -4, 0], g: [-.52, 1.00, .22], az: -30, el: -390, l: [.24, .90, .04], elb: [.8, 0, -.7] }], [2.3, { ...S_RUHE, el: S_RUHE.el - 360 }]];
/** spur: wo die Lichtspur an der Waffe ansetzt, je [Höhe am Stiel, Richtung Schneide], innen und außen. */
/** Schaufel (Totengräber). Ruhe: gebeugt, beide Hände auf dem Griff, das Blatt steckt vor ihm im Boden. Kunststück: Er zieht sie heraus und rammt sie zurück. Hiebe wie beim Schwert. */
const G_RUHE: Pose = { x: 0, y: 26, h: [0, -.07, -.10], hr: [0, 12, 0], cr: [0, 30, 0], kr: [-4, 14, 0], fr: [-.19, 0, -.04], frr: [-28, 0, 0], fl: [.19, 0, .02], flr: [28, 0, 0], g: [-.02, 1.20, .30], az: 0, el: -90, ro: 90, l: [.05, 1.225, .30], lf: 1, sep: .3, er: [-.8, -1, -.1], elb: [1, -.5, .1], faust: .75, wut: .1 };
const G_KUNST: Key[] = [[0, G_RUHE], [.5, { ...G_RUHE, h: [0, -.03, -.08], cr: [0, 14, 0], kr: [-8, 6, 0], g: [-.04, 1.42, .30], l: [.04, 1.445, .30] }], [.8, { ...G_RUHE, h: [0, -.02, -.08], cr: [0, 10, 0], kr: [-10, 4, 0], g: [-.04, 1.46, .30], l: [.04, 1.485, .30] }], [.92, { ...G_RUHE, h: [0, -.12, -.10], cr: [0, 36, 0], kr: [-4, 18, 0], g: [-.02, 1.14, .30], l: [.05, 1.165, .30] }], [1.7, G_RUHE]];
/** Besen (Rußgänger). Ruhe: Gewicht auf einem Bein, Besen über der rechten Schulter, linke Hand in der Tasche. Kunststück: Er lässt ihn kurz von der Schulter federn. Hiebe: B_HIEBE. */
const B_RUHE: Pose = { x: 0, y: 30, h: [.03, -.015, 0], hr: [-14, 0, 4], cr: [-10, -4, -4], kr: [-24, 5, -5], fr: [-.13, 0, -.02], frr: [-42, 0, 0], fl: [.13, 0, .06], flr: [4, 0, 0], g: [-.37, 1.27, -.05], az: 97, el: 29, ro: 0, l: [.165, .985, .085], lf: 1, sep: .3, er: [-.7, -.8, -.2], elb: [1, -.1, -.35], faust: .7, wut: 0 };
const B_KUNST: Key[] = [[0, B_RUHE], [.4, { ...B_RUHE, g: [-.37, 1.23, -.03], el: 24, cr: [-10, 0, -4] }], [.7, { ...B_RUHE, g: [-.38, 1.33, -.02], el: 48, kr: [-24, -4, -8] }], [1.0, { ...B_RUHE, g: [-.37, 1.25, -.05], el: 26, cr: [-10, -1, -4] }], [1.5, B_RUHE]];
/** Hiebe mit dem Besen. bz: beide Hände am Stiel. be: eine Hand, die linke bleibt gelassen in der Jackentasche. */
const bz = (o: Partial<Pose>): Pose => p({ sep: .36, ...o }), be = (o: Partial<Pose>): Pose => { const [a, b, c] = o.h ?? [0, -.05, 0]; return p({ lf: 1, l: [.175 + a, .985 + b, .06 + c], elb: [1, -.1, -.4], faust: .7, ...o }); };
const B_HIEBE: Key[][] = [
  [ // Klatsche: Sprung, der Besen kommt flach von oben
    [1.13, bz({ h: [0, -.40, -.08], hr: [-28, 22, 0], cr: [-44, 38, 0], kr: [-10, -6, 0], g: [-.28, .86, -.04], el: 172, az: -14, fr: [-.18, 0, -.48], frr: [-40, 30, 0], fl: [.16, 0, .38] })],
    [1.36, bz({ h: [0, -.04, .06], hr: [-22, 16, 0], cr: [-30, 12, 0], kr: [-10, 0, 0], g: [-.24, 1.36, .02], el: 160, fr: [-.14, .10, -.50], frr: [0, 65, 0], fl: [.13, .30, .28], flr: [0, 10, 0] })],
    [1.50, bz({ h: [0, .08, 0], hr: [-18, -14, 0], cr: [-22, -32, 0], kr: [-14, 22, 0], g: [-.14, 1.78, -.06], el: 172, fr: [-.13, .50, -.40], frr: [0, 85, 0], fl: [.13, .58, .16], flr: [0, 35, 0], elb: [.8, .2, .6], er: [-.8, .2, .6] })],
    [1.62, bz({ h: [0, -.02, .05], hr: [-6, 8, 0], cr: [-4, 6, 0], g: [-.10, 1.70, .34], el: 88, fr: [-.13, .24, -.46], frr: [0, 60, 0], fl: [.12, .22, .40], flr: [0, -10, 0] })],
    [1.74, bz({ h: [0, -.42, .14], hr: [10, 28, 0], cr: [16, 50, 0], kr: [4, -4, 0], g: [-.06, .86, .60], el: -12, fr: [-.17, 0, -.80], frr: [-25, 48, 0], fl: [.14, 0, .56] })],
    [1.90, bz({ h: [0, -.47, .14], hr: [14, 32, 0], cr: [22, 56, 0], kr: [4, -10, 0], g: [-.02, .70, .56], el: -19, fr: [-.17, 0, -.80], frr: [-25, 50, 0], fl: [.14, 0, .56] })],
    [2.28, bz({ h: [0, -.42, .12], hr: [12, 28, 0], cr: [18, 48, 0], kr: [0, -6, 0], g: [-.02, .74, .56], el: -17, fr: [-.17, 0, -.78], frr: [-25, 46, 0], fl: [.14, 0, .54], wut: .6 })]],
  [ // Kehrer: tief über den Boden, vorn an ihm vorbei, linke Hand in der Tasche
    [1.13, be({ h: [0, -.20, -.04], hr: [-14, 8, 0], cr: [-44, 14, -4], kr: [8, -4, 0], g: [-.50, .92, -.16], az: -150, el: -20, er: [-.9, -.2, -.4], fr: [-.19, 0, -.34], frr: [-46, 10, 0], fl: [.17, 0, .26] })],
    [1.36, be({ h: [0, -.18, .04], hr: [-14, 12, 0], cr: [-48, 18, -4], kr: [10, -6, 0], g: [-.52, .90, -.14], az: -156, el: -18, er: [-.9, -.2, -.4], fr: [-.18, .06, -.42], frr: [-20, 40, 0], fl: [.16, .10, .36], flr: [0, -10, 0] })],
    [1.50, be({ h: [0, -.24, .04], hr: [-14, 12, 0], cr: [-46, 20, -4], kr: [10, -8, 0], g: [-.54, .84, -.02], az: -128, el: -24, er: [-.9, -.2, -.4], fr: [-.19, 0, -.46], frr: [-40, 30, 0], fl: [.17, 0, .42] })],
    [1.62, be({ h: [0, -.28, .08], hr: [-4, 14, 0], cr: [-20, 24, 0], kr: [4, -10, 0], g: [-.46, .78, .32], az: -66, el: -26, fr: [-.19, 0, -.52], frr: [-34, 36, 0], fl: [.17, 0, .46] })],
    [1.74, be({ h: [0, -.28, .12], hr: [8, 14, 0], cr: [14, 24, 0], kr: [-4, -8, 0], g: [-.16, .80, .56], az: -6, el: -22, fr: [-.18, 0, -.56], frr: [-30, 40, 0], fl: [.17, 0, .48] })],
    [1.90, be({ h: [0, -.22, .10], hr: [14, 8, 0], cr: [32, 12, 0], kr: [-14, 0, 0], g: [.06, .96, .50], az: 52, el: -8, fr: [-.18, 0, -.54], frr: [-32, 38, 0], fl: [.17, 0, .46] })],
    [2.28, be({ h: [0, -.20, .08], hr: [12, 6, 0], cr: [28, 8, 0], kr: [-16, 4, 0], g: [.04, 1.00, .48], az: 58, el: -4, fr: [-.18, 0, -.50], frr: [-34, 32, 0], fl: [.17, 0, .42], wut: .5 })]],
  [ // Stoß: die Borsten voran ins Gesicht
    [1.13, bz({ h: [0, -.24, -.16], hr: [-34, 4, 0], cr: [-56, 4, 0], kr: [16, 2, 0], g: [-.34, 1.10, -.42], el: 4, az: 8, er: [-.8, .1, -.7], fr: [-.18, 0, -.44], frr: [-54, 6, 0], fl: [.16, 0, .22] })],
    [1.36, bz({ h: [0, -.18, -.04], hr: [-36, 8, 0], cr: [-60, 8, 0], kr: [18, 0, 0], g: [-.36, 1.12, -.46], el: 3, az: 8, er: [-.8, .1, -.7], fr: [-.17, .06, -.50], frr: [-20, 40, 0], fl: [.15, .12, .40], flr: [0, -14, 0] })],
    [1.50, bz({ h: [0, -.22, -.06], hr: [-36, 6, 0], cr: [-62, 6, 0], kr: [18, 0, 0], g: [-.36, 1.10, -.50], el: 4, az: 8, er: [-.8, .1, -.7], fr: [-.18, 0, -.52], frr: [-44, 24, 0], fl: [.16, 0, .42] })],
    [1.62, bz({ h: [0, -.28, .10], hr: [-10, 14, 0], cr: [-18, 18, 0], kr: [6, -4, 0], g: [-.26, 1.10, .12], el: 6, az: 4, fr: [-.18, 0, -.66], frr: [-32, 42, 0], fl: [.16, 0, .56] })],
    [1.74, bz({ h: [0, -.34, .24], hr: [20, 18, 0], cr: [36, 26, 0], kr: [-10, -8, 0], g: [-.14, 1.10, .66], el: 8, az: 0, sep: .16, fr: [-.17, 0, -.78], frr: [-26, 50, 0], fl: [.16, 0, .66] })],
    [1.90, bz({ h: [0, -.36, .26], hr: [22, 20, 0], cr: [40, 28, 0], kr: [-12, -10, 0], g: [-.12, 1.10, .72], el: 12, az: 0, sep: .16, fr: [-.17, 0, -.80], frr: [-26, 52, 0], fl: [.16, 0, .66] })],
    [2.28, bz({ h: [0, -.32, .20], hr: [16, 16, 0], cr: [28, 22, 0], kr: [-10, -6, 0], g: [-.14, 1.08, .60], el: 10, az: 0, sep: .18, fr: [-.17, 0, -.76], frr: [-28, 46, 0], fl: [.16, 0, .62], wut: .5 })]],
  [ // Wirbel: ganze Drehung in der Luft, der Besen steht weit ab und schlägt mit der Drehung ein
    [1.13, bz({ y: 40, h: [0, -.34, -.04], hr: [-26, 14, 0], cr: [-50, 22, 0], kr: [20, -6, 0], g: [-.40, .98, -.10], az: -120, el: 4, fr: [-.18, 0, -.34], frr: [-44, 16, 0], fl: [.16, 0, .28] })],
    [1.36, bz({ y: 110, h: [0, -.02, 0], hr: [-20, 0, 0], cr: [-40, -4, 0], kr: [10, 4, 0], g: [-.40, 1.22, .10], az: -100, el: 10, fr: [-.13, .16, -.36], frr: [0, 60, 0], fl: [.12, .36, .14], flr: [0, 20, 0] })],
    [1.50, bz({ y: 250, h: [0, .06, 0], hr: [-12, -4, 0], cr: [-24, -8, 0], kr: [16, 6, 0], g: [-.34, 1.30, .30], az: -72, el: 6, fr: [-.13, .46, -.22], frr: [0, 60, 0], fl: [.12, .58, .14], flr: [0, 30, 0] })],
    [1.62, bz({ y: 372, h: [0, 0, .04], hr: [-6, 6, 0], cr: [-12, 8, 0], kr: [8, 0, 0], g: [-.28, 1.22, .40], az: -48, el: -2, fr: [-.13, .22, -.36], frr: [0, 60, 0], fl: [.12, .22, .32], flr: [0, 0, 0] })],
    [1.74, bz({ y: 434, h: [0, -.36, .10], hr: [10, 20, 0], cr: [20, 34, 0], kr: [-4, -4, 0], g: [-.08, .98, .58], az: 0, el: -10, fr: [-.19, 0, -.64], frr: [-28, 44, 0], fl: [.17, 0, .50] })],
    [1.90, bz({ y: 446, h: [0, -.40, .10], hr: [20, 22, 0], cr: [38, 34, 0], kr: [-14, -8, 0], g: [.08, .92, .52], az: 40, el: -14, sep: .26, fr: [-.19, 0, -.64], frr: [-30, 46, 0], fl: [.17, 0, .50] })],
    [2.28, bz({ y: 440, h: [0, -.34, .08], hr: [16, 18, 0], cr: [30, 28, 0], kr: [-14, -4, 0], g: [.06, .94, .50], az: 44, el: -12, sep: .26, fr: [-.19, 0, -.60], frr: [-30, 40, 0], fl: [.17, 0, .48], wut: .5 })]],
  [ // Rausfeger: von unten nach oben durch, der Schwung legt den Besen fast wieder auf die Schulter, linke Hand in der Tasche
    [1.13, be({ h: [0, -.16, -.06], hr: [-14, 4, 0], cr: [-34, 8, 0], kr: [4, 0, 0], g: [-.44, .92, -.30], el: 208, fr: [-.18, 0, -.30], frr: [-46, 6, 0], fl: [.16, 0, .22] })],
    [1.36, be({ h: [0, -.10, .02], hr: [-14, 8, 0], cr: [-36, 14, 0], kr: [6, -4, 0], g: [-.44, .94, -.32], el: 204, fr: [-.17, .10, -.40], frr: [-10, 50, 0], fl: [.15, .18, .32], flr: [0, -8, 0] })],
    [1.50, be({ h: [0, -.24, .02], hr: [-12, 12, 0], cr: [-32, 24, 0], kr: [6, -10, 0], g: [-.44, .88, -.14], el: 222, fr: [-.18, 0, -.46], frr: [-40, 28, 0], fl: [.16, 0, .40] })],
    [1.62, be({ h: [0, -.28, .08], hr: [-4, 14, 0], cr: [-12, 26, 0], kr: [0, -10, 0], g: [-.38, .96, .20], el: 318, fr: [-.18, 0, -.50], frr: [-34, 36, 0], fl: [.16, 0, .44] })],
    [1.74, be({ h: [0, -.18, .14], hr: [8, 6, 0], cr: [16, 6, 0], kr: [-4, 4, 0], g: [-.24, 1.16, .56], el: 372, fr: [-.17, 0, -.50], frr: [-28, 44, 0], fl: [.16, 0, .42] })],
    [1.90, be({ h: [0, -.08, .12], hr: [10, -4, 0], cr: [20, -12, 0], kr: [-8, 10, 0], g: [-.26, 1.56, .34], el: 440, fr: [-.16, 0, -.46], frr: [-26, 46, 0], fl: [.15, 0, .38] })],
    [2.28, be({ h: [0, -.08, .06], hr: [0, -2, 0], cr: [4, -8, 0], kr: [-14, 6, 0], g: [-.34, 1.42, .20], el: 474, fr: [-.16, 0, -.38], frr: [-32, 34, 0], fl: [.15, 0, .30], wut: .4 })]],
];
export const WAFFEN = { besen: { ruhe: B_RUHE, kunst: B_KUNST, hiebe: B_HIEBE, ende: ENDE, krit: S_KRIT, spur: [[1.02, .02], [1.32, .02]], zurueck: S_ZURUECK },  schaufel: { ruhe: G_RUHE, kunst: G_KUNST, hiebe: S_HIEBE, ende: ENDE, krit: S_KRIT, spur: [[.93, .02], [1.24, .02]], zurueck: S_ZURUECK }, axt: { ruhe: RUHE, kunst: KUNST, hiebe: HIEBE, ende: ENDE, krit: S_KRIT, spur: [[.72, .08], [.88, .36]], zurueck: S_ZURUECK }, schwert: { ruhe: S_RUHE, kunst: S_KUNST, hiebe: S_HIEBE, ende: ENDE, krit: S_KRIT, spur: [[.92, .02], [1.30, .02]], zurueck: S_ZURUECK } } satisfies Record<string, Waffe>;
export type WaffenId = keyof typeof WAFFEN;

const F = Object.keys(RUHE) as (keyof Pose)[], flach = (z: Pose): number[] => F.flatMap(k => z[k] as number | V), rund = (a: number[]): Pose => { let i = 0; const o: Record<string, unknown> = {}; for (const k of F) o[k] = Array.isArray(RUHE[k]) ? [a[i++], a[i++], a[i++]] : a[i++]; return o as unknown as Pose; };
/** Getroffen: zwei Haltungen aus der Ruhe der Waffe, damit Griff und Waffe je Held stimmen. art 0 der Kopf reißt weg, Oberkörper weicht aus; 1 Schlag in den Magen, er klappt zusammen und verliert den Stand; 2 er stemmt sich gegen den Schlag. */
export function getroffen(w: Waffe, art: number): Pose {
  const r = w.ruhe, d = (v: V, a: number, b: number, c: number): V => [v[0] + a, v[1] + b, v[2] + c], o: Pose = { ...r, wut: 1 };
  if (art === 0) return { ...o, y: 58, h: d(r.h, -.02, -.20, -.26), hr: [-30, -22, 8], cr: [-38, -36, 10], kr: [-34, -26, 20], fl: [.18, .10, .34], flr: [16, -26, 0], fr: [-.18, 0, -.44], frr: [-42, 26, 0], g: d(r.g, -.06, -.10, -.14), l: [.62, 1.30, .22], lf: 1 };
  if (art === 1) return { ...o, y: 66, h: [0, -.20, -.30], hr: [0, 22, 0], cr: [6, 50, 4], kr: [0, 34, 0], fr: [-.16, .05, .10], frr: [-20, -24, 0], fl: [.16, .02, .30], flr: [10, -28, 0], g: d(r.g, .02, -.34, .16), l: [.12, .92, .34], lf: 1 };
  return { ...o, y: 62, h: [0, -.26, -.06], hr: [-6, 14, 0], cr: [-8, 24, 0], kr: [-8, 8, 0], fr: [-.18, 0, -.46], frr: [-40, 24, 0], fl: [.16, 0, .36], flr: [6, 0, 0], g: d(r.g, .06, -.20, .10), l: [.10, 1.22, .46], lf: 1 };
}
export const mische = (a: Pose, b: Pose, k: number): Pose => { const A = flach(a), B = flach(b); return rund(A.map((x, i) => x + (B[i]! - x) * k)); };
/** Weiche Bahn durch alle Haltungen, ohne Überschwingen. */
function spur(K: Key[], t: number): Pose {
  if (t <= K[0]![0]) return K[0]![1]; const n = K.length - 1; if (t >= K[n]![0]) return K[n]![1]; let i = 0; while (K[i + 1]![0] < t) i++;
  const T = (j: number) => K[Math.min(n, Math.max(0, j))]![0], P = [i - 1, i, i + 1, i + 2].map(j => flach(K[Math.min(n, Math.max(0, j))]![1])), h = T(i + 1) - T(i), u = (t - T(i)) / h;
  const m = (a: number, b: number, c: number, h0: number, h1: number) => { if (h0 <= 0 || h1 <= 0) return 0; const d0 = (b - a) / h0, d1 = (c - b) / h1; return d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1); };
  return rund(P[1]!.map((b, k) => { const c = P[2]![k]!, m0 = m(P[0]![k]!, b, c, T(i) - T(i - 1), h), m1 = m(b, c, P[3]![k]!, h, T(i + 2) - T(i + 1)), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * c + (u3 - u2) * h * m1; }));
}
const nah = (x: number, zu: number) => x + 360 * Math.round((zu - x) / 360);
/** Haltung zur Zeit t der Hieb-Zeitachse. */
export function haltung(w: Waffe, hieb: number, t: number): Pose {
  const H = w.hiebe[hieb % w.hiebe.length]!, l = H[H.length - 1]![1]; return spur([...H, ...w.ende.map(([q, z]): Key => [q, { ...z, x: nah(z.x, l.x), y: nah(z.y, l.y), ro: nah(z.ro, l.ro - 1) }])], t);
}
/** Ruhe mit Gewichtsverlagerung und Blick; kunst = Sekunden seit Beginn des Kunststücks oder -1. Atmen macht der Körper selbst. */
export function ruhe(w: Waffe, t: number, kunst = -1): Pose {
  const o = structuredClone(kunst >= 0 ? spur(w.kunst, kunst) : w.ruhe), a = Math.sin(t * .8), b = Math.sin(t * .8 - .7), c = Math.sin(t * .37);
  o.h[0] += .014 * a; o.h[1] += .006 * a; o.hr[2] += 1.6 * a; o.cr[2] -= 2 * b; o.cr[0] += 2 * c; o.kr[0] += 7 * c; o.kr[2] += 2.5 * b; o.g[0] += .008 * b; o.el += 1.5 * b; return o;
}

/** Bildpunkte je Meter, Blick leicht von oben, Drehpunkt für den Überschlag. */
export const PPM = 124, BLICK = 7 * Math.PI / 180, MITTE = .98;
/** Wo der Fuß und die Schneide der Klinge im Bild sind, bezogen auf den Fußpunkt des Helden. Rechnet nur, zeichnet nichts. */
export function klinge(p: Pose, w: Waffe): [[number, number], [number, number]] {
  const D = Math.PI / 180, e = p.el * D, a = p.az * D, r = p.ro * D, s: V = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], b0: V = [Math.sin(a) * Math.sin(e), -Math.cos(e), Math.cos(a) * Math.sin(e)], q: V = [s[1] * b0[2] - s[2] * b0[1], s[2] * b0[0] - s[0] * b0[2], s[0] * b0[1] - s[1] * b0[0]];
  const ort = (l: number, w: number): [number, number] => { const [x, y0, z0] = [0, 1, 2].map(i => p.g[i]! + s[i]! * l + (b0[i]! * Math.cos(r) + q[i]! * Math.sin(r)) * w) as V, u = p.x * D, y = MITTE + (y0 - MITTE) * Math.cos(u) - z0 * Math.sin(u), z = (y0 - MITTE) * Math.sin(u) + z0 * Math.cos(u), c = p.y * D, X = x * Math.cos(c) + z * Math.sin(c), Z = -x * Math.sin(c) + z * Math.cos(c); return [X * PPM, -(y * Math.cos(BLICK) - Z * Math.sin(BLICK)) * PPM]; };
  return [ort(...w.spur[0]), ort(...w.spur[1])];
}
