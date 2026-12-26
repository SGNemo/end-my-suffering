/** Haltungen des Totengräbers als echtes 3D-Modell (`modell3d.ts`), jede nach einer Zeichnung des Auftraggebers gestellt: K Kampf, H Hiebe, B Bewegung, M Moment, R Reaktion, gezählt von links.
 *  Anders als in `haltung.ts` steht hier alles, wie man es im Bild sieht: x nach rechts zum Gegner, y nach oben, z zur Kamera, Drehungen 0 = zur Kamera, 90 = zum Gegner (y der Haltung ist immer 0).
 *  Er steht nie auf dem Schaufelblatt: Beide Stiefel sind am Boden, sonst reißt jeder Angriff das Bein erst herunter (Kritik des Auftraggebers).
 *  Neben den Zeichnungen ansehen: `MODELL3D=1 node tools/held.mjs bild.png vorlage schaufel`. */
import type { Key, Pose, V, Waffe } from './haltung.ts';

type Bau = Partial<Pose> & { /** Brust: Drehung, vorgebeugt, seitlich; die Hüfte folgt zum Teil. */ b: V };
const st = ({ b, ...o }: Bau): Pose => ({ x: 0, y: 0, h: [0, -.10, 0], hr: [b[0] * .7, b[1] * .35, b[2] * .4], cr: b, kr: [38, -6, 0], fr: [-.30, 0, .04], frr: [-20, 0, 0], fl: [.30, 0, -.02], flr: [42, 0, 0], g: [0, 1.1, .3], az: 90, el: 0, ro: 8, l: [.3, 1, .3], lf: 0, sep: .46, er: [-.8, -.3, .4], elb: [.5, -.8, .2], faust: .8, rutsch: 0, wut: 1, ...o });
const auf = (z: Pose, o: Partial<Pose>): Pose => ({ ...z, ...o });

const K1 = st({ b: [30, 17, 0], h: [.0, .0, -.02], kr: [36, 0, 0], fr: [-.17, 0, .06], frr: [4, 0, 0], fl: [.17, 0, -.10], flr: [46, 0, 0], g: [.13, 1.19, .30], el: -89, ro: 0, lf: 1, l: [.17, 1.235, .30], er: [-.9, -.5, .2], elb: [.9, -.5, .1], faust: .75, wut: .1 });
const K2 = st({ b: [8, 6, 0], h: [-.03, -.10, 0], kr: [36, -6, 0], fr: [-.32, 0, .02], frr: [-46, 0, 0], fl: [.32, 0, .06], flr: [22, 0, 0], g: [-.35, 1.37, .16], az: 104, el: 34, sep: .13, er: [-.5, -.6, .7], elb: [-.1, -.9, .5], rutsch: .14 });
const K3 = st({ b: [40, 34, 0], h: [.02, -.14, 0], kr: [40, -4, 0], fr: [-.38, 0, .04], frr: [-14, 0, 0], fl: [.40, 0, 0], flr: [48, 0, 0], g: [-.16, 1.16, .34], az: 86, el: -25, sep: .50, er: [-.8, .5, .2], elb: [.6, -.7, .3], rutsch: .27 });
const H1 = st({ b: [44, 44, 0], h: [.02, -.14, -.04], kr: [42, 4, 0], fr: [-.37, 0, .06], frr: [-10, 0, 0], fl: [.35, 0, -.10], flr: [46, 0, 0], g: [.05, 1.10, .34], el: -66, sep: .44, er: [-.9, .4, .2], elb: [.7, -.4, .3] });
const H2 = st({ b: [40, 2, 0], h: [-.02, -.17, 0], kr: [34, -8, 0], fr: [-.48, 0, .04], frr: [-8, 0, 0], fl: [.46, 0, 0], flr: [54, 0, 0], g: [.40, 1.28, .32], el: 27, sep: .15, er: [-.3, -.9, .4], elb: [.4, -.8, -.2], rutsch: .44 });
const H3 = st({ b: [34, -14, 0], h: [.03, -.02, 0], kr: [36, -14, 0], fr: [-.26, 0, .04], frr: [4, 0, 0], fl: [.40, .24, 0], flr: [40, 30, 0], g: [.42, 1.52, .34], el: 60, sep: .13, er: [-.2, -.9, .4], elb: [.6, -.7, .2], rutsch: .50 });
const B1 = st({ b: [52, 40, 0], h: [.10, -.14, 0], kr: [46, -4, 0], fr: [-.36, .10, .06], frr: [60, 46, 0], fl: [.26, .04, -.04], flr: [70, 4, 0], g: [-.30, 1.00, .22], el: -54, lf: 1, l: [.52, 1.02, .26], er: [-.9, .3, -.2], elb: [.3, -.9, .1], faust: .35, rutsch: .32 });
/** Derselbe Schritt mit dem anderen Bein vorn. */ const B1b = auf(B1, { h: [.10, -.10, 0], fr: [.24, .04, .08], frr: [70, 4, 0], fl: [-.34, .12, -.06], flr: [60, 46, 0], cr: [44, 40, 0], l: [.42, .94, .30] });
const B2 = st({ b: [26, 26, 0], h: [0, -.20, 0], kr: [38, -4, 0], fr: [-.26, 0, .06], fl: [.26, 0, -.04], g: [-.06, 1.60, .24], az: 90, el: 116, lf: 1, l: [.38, 1.14, .46], er: [-.8, -.3, .3], elb: [.8, -.5, .2], faust: .2, rutsch: .45 });
const B3 = st({ b: [18, 8, 0], h: [0, -.12, 0], kr: [34, -4, 0], fr: [-.42, 0, .04], frr: [-38, 0, 0], fl: [.42, 0, .04], flr: [28, 0, 0], g: [-.18, .98, .34], el: 41, sep: .50, er: [-.9, -.3, .1], elb: [.8, -.6, .1], rutsch: .25 });
const M2 = st({ b: [36, 12, 0], h: [.02, .02, 0], kr: [40, 0, 0], fr: [-.28, .06, .06], frr: [20, 30, 0], fl: [.28, .30, -.02], flr: [40, 34, 0], g: [.02, 1.86, .12], az: 90, el: -18, sep: .44, er: [-.9, .1, .3], elb: [.8, .2, .5], rutsch: .24 });
const M3 = st({ b: [20, 14, 0], h: [0, -.10, 0], kr: [36, -4, 0], fr: [-.28, 0, .04], fl: [.32, .10, 0], flr: [40, 20, 0], g: [-.12, 1.42, .30], az: -88, el: 46, sep: -.44, er: [-.8, -.6, .2], elb: [.8, -.5, .2], rutsch: .86 });
const R1 = st({ b: [16, -20, 8], h: [-.04, -.14, 0], kr: [30, -24, 8], fr: [-.38, 0, .04], frr: [-30, 0, 0], fl: [.36, 0, 0], flr: [34, 0, 0], g: [-.36, .86, .18], el: -46, lf: 1, l: [.42, 1.12, .28], er: [-.9, -.2, -.2], elb: [.5, -.8, .1], faust: .2, rutsch: .36 });
const R2 = st({ b: [44, 34, 0], h: [-.06, -.52, 0], kr: [40, 8, 0], fr: [-.30, .02, .12], frr: [40, 70, 0], fl: [.24, 0, -.08], flr: [50, 0, 0], g: [.34, .92, .30], el: -88, ro: 0, sep: .2, er: [-.4, -.8, .4], elb: [.4, -.8, -.1], rutsch: .30 });
/** Zum Vergleich neben den Zeichnungen (held.mjs vorlage). */
export const VORLAGE: Record<string, Pose> = { k1: K1, k2: K2, k3: K3, h1: H1, h2: H2, h3: H3, b1: B1, b2: B2, b3: B3, m2: M2, m3: M3, r1: R1, r2: R2 };

/** Zwischenhaltungen, die auf keiner Zeichnung stehen, aber von einer zur nächsten führen. */
const HOLT = auf(K2, { h: [-.10, -.20, 0], cr: [2, 10, 0], g: [-.40, 1.30, .14] }), OBEN = auf(M2, { fr: [-.32, 0, .06], frr: [0, 10, 0], h: [-.03, -.02, 0], cr: [30, 0, 0], g: [-.06, 1.84, .10], el: 108, sep: .26 }), FAELLT = auf(M2, { h: [.05, -.06, 0], cr: [40, 24, 0], g: [.16, 1.68, .30], el: 24, sep: .30, fr: [-.34, 0, .06], frr: [0, 8, 0], fl: [.36, .06, -.04], flr: [46, 6, 0], er: [-.6, -.3, .5] });
const FLACH = auf(H1, { h: [.05, -.24, 0], cr: [46, 52, 0], fr: [-.42, 0, .06], fl: [.42, 0, -.06], g: [.18, .88, .34], el: -46, kr: [42, 2, 0], rutsch: .08 }), TIEFER = auf(FLACH, { h: [.05, -.28, 0], g: [.18, .82, .34], el: -44, cr: [48, 56, 0] });
/** Über der rechten Schulter getragen und weit ausgeholt. */ const WEIT = st({ b: [-8, 10, 0], h: [-.08, -.16, 0], kr: [34, -6, 0], fr: [-.42, 0, .04], frr: [-20, 0, 0], fl: [.38, 0, 0], flr: [38, 0, 0], g: [-.16, 1.20, .34], az: -76, el: 30, sep: .26, rutsch: .14, er: [-.8, -.4, .5], elb: [.5, -.8, .3] }), TRAEGT = auf(WEIT, { cr: [16, 30, 0], h: [.08, -.14, 0], fr: [-.34, .10, .06], frr: [50, 46, 0], fl: [.28, .02, -.02], flr: [66, 0, 0] }), QUER = auf(K3, { cr: [16, 14, 0], g: [.06, 1.16, .46], az: 6, el: 8, sep: .24, rutsch: .26, fr: [-.46, 0, .04], fl: [.44, 0, 0] });
const DURCH = auf(H2, { h: [.04, -.20, 0], cr: [64, 10, 0], g: [.40, 1.20, .18], az: 124, el: 18, sep: .2, rutsch: .36 });
const STECHT = auf(H1, { h: [.02, -.04, -.02], cr: [40, 22, 0], kr: [40, 4, 0], fr: [-.24, 0, .06], fl: [.24, 0, -.10], g: [.12, 1.36, .32], el: -86, ro: 0, sep: .30 }), SINKT = auf(STECHT, { h: [.02, -.28, -.02], cr: [42, 42, 0], g: [.14, 1.06, .32] });
const LAEDT = auf(K3, { h: [.02, -.28, 0], cr: [44, 46, 0], g: [-.02, .84, .36], el: -26 }), SCHIPPT = auf(H2, { cr: [38, 14, 0], g: [.22, 1.12, .36], el: 14, sep: .30, rutsch: .30 }), WIRFT = auf(H3, { h: [0, -.06, 0], cr: [24, -16, 0], fl: [.40, 0, 0], flr: [44, 0, 0], g: [.26, 1.50, .32], el: 84 });
const HIEBE: Key[][] = [
  // Grabschlag: über den Kopf und mit dem Blatt in den Boden
  [[1.13, HOLT], [1.30, B1], [1.36, B1], [1.50, OBEN], [1.62, FAELLT], [1.74, FLACH], [1.90, TIEFER], [2.28, H1]],
  // Breitseite: über der Schulter getragen, waagerecht durch
  [[1.13, WEIT], [1.30, TRAEGT], [1.36, TRAEGT], [1.50, WEIT], [1.62, QUER], [1.74, H2], [1.90, DURCH], [2.28, auf(H2, { cr: [52, 8, 0], g: [.32, 1.16, .30], el: 12, wut: .5 })]],
  // Aus dem Grab: Schaufel voran nach oben
  [[1.13, STECHT], [1.36, SINKT], [1.50, SINKT], [1.62, auf(H2, { h: [0, -.16, 0], cr: [34, 20, 0], g: [.16, 1.10, .36], el: 20 })], [1.74, H3], [1.90, auf(H3, { h: [.02, .04, 0], cr: [30, -20, 0], g: [.36, 1.62, .32], el: 74 })], [2.28, B3]],
  // Aushub: einstechen, hebeln, Erde ins Gesicht
  [[1.13, K3], [1.30, B1], [1.36, B1], [1.50, auf(H1, { g: [.12, .98, .34] })], [1.62, LAEDT], [1.74, SCHIPPT], [1.90, WIRFT], [2.28, B3]],
  // Zuschaufeln: dreimal draufgeklopft
  [[1.13, HOLT], [1.30, B1], [1.36, OBEN], [1.42, FLACH], [1.49, FAELLT], [1.56, FLACH], [1.64, OBEN], [1.74, FLACH], [1.90, TIEFER], [2.28, H1]],
];
const KOMMT = auf(K1, { fr: [-.24, 0, .06], fl: [.22, 0, -.08], h: [0, -.04, 0], cr: [28, 14, 0], g: [.13, 1.34, .30], l: [.17, 1.385, .30], wut: .5 }), SETZT = auf(KOMMT, { h: [0, -.08, 0], cr: [32, 28, 0], g: [.13, 1.14, .30], l: [.17, 1.185, .30] });
export const G_WURF3D = 1.12;
export const GRAB3D: Waffe & { lauf: Pose[]; matt: Pose; sieg: Pose } = {
  ruhe: K1, kunst: [[0, K1], [.25, KOMMT], [.42, SETZT], [.72, H1], [.95, LAEDT], [G_WURF3D, auf(H3, { h: [0, -.06, 0], fl: [.34, 0, 0], flr: [40, 0, 0], cr: [14, -10, 0], g: [.02, 1.40, .34], el: 112 })], [1.4, auf(H3, { h: [0, -.08, 0], fl: [.34, 0, 0], flr: [40, 0, 0], cr: [16, -4, 0], g: [.02, 1.36, .34], el: 118 })], [1.85, KOMMT], [2.0, SETZT], [2.5, K1]],
  hiebe: HIEBE, ende: [[2.45, auf(B3, { wut: .4 })], [2.75, KOMMT], [2.9, SETZT], [3.15, K1]],
  krit: [auf(HOLT, { h: [-.12, -.32, 0], cr: [-4, 18, 0], fr: [-.42, 0, .04], fl: [.38, 0, 0] }), auf(H2, { h: [.08, -.30, 0], cr: [46, 24, 0], g: [.50, 1.18, .30], el: 14, fr: [-.54, 0, .04], frr: [10, 0, 0] }), auf(H1, { wut: .5 })],
  spur: [[.88, .02], [1.24, .02]],
  zurueck: [STECHT, SINKT, B2, M3, KOMMT, SETZT],
  treff: [R1, auf(B3, { h: [-.03, -.18, 0], cr: [20, 14, 0], kr: [36, 0, 0] }), auf(R1, { h: [-.12, -.24, 0], cr: [12, -30, 12], kr: [28, -26, 12], l: [.36, 1.24, .30] }), auf(R2, { kr: [42, 20, 0], cr: [42, 42, 0] }), R2, auf(K3, { h: [-.04, -.24, 0], cr: [34, 24, 0], g: [.02, .92, .44], az: 84, el: 58, sep: .44 })],
  leben: [.004, 3, 6, .012, .62], winkel: [1.3, .05, -1.3, -.9, 1.3],
  lauf: [B1, B1b], matt: auf(SETZT, { h: [0, -.18, -.02], cr: [34, 40, 4], kr: [40, 10, 4] }), sieg: auf(K1, { cr: [30, 26, 0], kr: [38, 14, 0] }),
};
