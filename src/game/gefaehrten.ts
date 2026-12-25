/** Die Gefährten hinter dem Helden. Ziel (Entscheidung des Auftraggebers, 25.12.): alle als 3D-Modelle (`modelle.ts`). Wer noch keins hat, zeigt Bilder des Auftraggebers (Posen oder bewegliche Netze, `tools/art/gefaehrten/bauen.py`), nie nachgezeichnet.
 *  Aufladung zeigt sich an der Figur selbst: `ladung` 0..1 lässt ihre leuchtenden Stellen nacheinander angehen. Der große Moment steht in `moment()`. */
import egel from './gefaehrten/egel.json' with { type: 'json' }; import priesterin from './gefaehrten/priesterin.json' with { type: 'json' }; import knecht from './gefaehrten/knecht.json' with { type: 'json' }; import kroete from './gefaehrten/kroete.json' with { type: 'json' }; import irrlicht from './gefaehrten/irrlicht.json' with { type: 'json' };
import wolf from './gefaehrten/wolf.json' with { type: 'json' };
import posen from './gefaehrten/posen.json' with { type: 'json' };
import type { TroopId } from '../core/data.ts';
import { BILD } from './assets.ts';
import * as blitz from './blitz.ts';
import * as fx from './fx.ts';
import { HB } from './gl.ts';
import type { V3 } from './gl.ts';
import { MODELLE } from './modelle.ts';
import type { Modell3D } from './modell3d.ts';
import * as N from './natur.ts';
import { ICE, RED, clamp, w2s } from './stage.ts';
import type { Actor, Pal, Pose, Stage } from './stage.ts';
import { WESEN } from './wesen.ts';

type P = [number, number]; type M = [number, number, number, number, number, number];
/** Je Knochen: Drehung in Grad (plus: im Uhrzeigersinn), Versatz in Bildpunkten der Vorlage, Größe. Größe erbt sich nicht. */
type Stellung = Record<string, [rot: number, dx?: number, dy?: number, s?: number]>;
interface Netz { w: number; h: number; null: number[]; teile: number; fuss: number[]; knochen: Record<string, unknown[]>; lagen: { v: number[]; t: number[]; b: number[]; g: number[] }[] }
const GRAD = Math.PI / 180, stufe = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Was die Figur gerade tut: ausholen, zuschlagen, getroffen, bewusstlos, in der Luft, großer Moment (jeweils 0..1). */
interface Lage { t: number; holt: number; los: number; au: number; aus: number; luft: number; moment: number; lad: number; /** Großer Moment: Zeit bis zum Einschlag, 0..1, danach mehr. */ vor?: number }

interface Art { netz: Netz; /** Spielbildpunkte je Bildpunkt der Vorlage. */ m: number; farbe: V3; hell: V3; /** Wo Licht sitzt: Knochen, Ort in der Vorlage, Größe. */ licht: [string, number, number, number][]; pose: (l: Lage) => Stellung;
  /** Was nachschwingt, je Knochen: Schwingungen je Sekunde, Dämpfung (1 = kein Überschwingen), wie stark ihn der eigene Schwung mitreißt (Grad je Bildpunkt und Bild). */ lose: Record<string, [f: number, d: number, zug: number]>;
  /** Weiches, das sich in sich biegt statt sich als Ganzes zu drehen (Stoff, Haar, Schwanz): Knochen, Ausschlag am Ende in Bildpunkten der Vorlage, Tempo, Wellen auf der Länge. */ weich: [string, number, number, number][];
  /** Wo der Atem den Körper weitet: Ort, Radien, Ausschlag, Tempo. */ atem: [number, number, number, number, number, number][];
  /** Kleine Dinge, die er nebenbei tut, im Wechsel: Blick, Gewicht verlagern, wittern. */ geste: [dauer: number, Stellung][] }
const misch = (l: Lage, S: Record<'holt' | 'los' | 'au' | 'aus' | 'moment', Stellung>, ruhe: Stellung): Stellung => {
  const o: Record<string, [number, number, number, number]> = {}, dazu = (q: Stellung, k: number) => { if (k) for (const n in q) { const [r, x = 0, y = 0, s = 1] = q[n]!, z = o[n] ??= [0, 0, 0, 1]; z[0] += r * k; z[1] += x * k; z[2] += y * k; z[3] *= 1 + (s - 1) * k; } };
  dazu(ruhe, 1 - l.aus); for (const n of ['holt', 'los', 'au', 'aus', 'moment'] as const) dazu(S[n], l[n]); return o;
};
/** Wer von Anfang an gezeichnete Posen hat, braucht kein bewegliches Netz, nur seine Farben. */
const nurPosen = (farbe: V3, hell: V3): Art => ({ netz: { w: 1, h: 1, null: [0, 0], teile: 1, fuss: [0, 0], knochen: {}, lagen: [] }, m: 1, farbe, hell, licht: [], pose: () => ({}), lose: {}, weich: [], atem: [], geste: [] });
const ARTEN: Record<string, Art> = {
  kraehe: nurPosen([.62, .22, 1], [.88, .70, 1]), knochen: nurPosen([1, .46, .10], [1, .84, .48]), ranke: nurPosen([.36, .95, .20], [.80, 1, .60]),
  // Steht aus dem Liegen auf wie eine Schlange, holt nach hinten aus und schnellt vor. Der Bauch füllt sich von unten mit Blut.
  egel: { netz: egel as unknown as Netz, m: .205, farbe: [.92, .02, .02], hell: [1, .10, .07], licht: [['k6', 930, 520, 60], ['k5', 860, 620, 46]],
    lose: { k7: [2.6, .5, 0], k8: [2.5, .45, 0], k9: [2.4, .42, 0], k10: [2.3, .4, 0], k11: [2.2, .38, 0], k12: [2.4, .4, 0] }, weich: [], atem: [[770, 545, 120, 80, 7, 2.4], [838, 400, 70, 90, 5, 2.4]], geste: [[2.4, { k9: [-7], k10: [-16], k11: [-14], k12: [-12] }], [1.8, { k8: [6], k10: [14], k11: [12], k12: [8], k13: [0, 0, 0, 1.1] }]],
    pose: l => misch(l, {
      holt: { k6: [-9], k7: [-14], k8: [-15], k9: [-10], k10: [16], k11: [14] }, los: { k5: [6], k6: [20, 10], k7: [26], k8: [24], k9: [6], k10: [-26], k11: [-24], k12: [-14, 0, 0, 1.12], k13: [0, 0, 0, 1.25] },
      au: { k6: [-10], k7: [-12], k8: [-10], k10: [18], k12: [12] }, aus: { k5: [14], k6: [44], k7: [36], k8: [14], k9: [-12], k10: [-38], k11: [-30], k12: [-6] }, moment: { k6: [-7], k7: [-10], k9: [8], k10: [-16], k11: [-20], k13: [0, 0, 0, 1.3] },
    }, { ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`k${i + 6}`, [2.6 * Math.sin(l.t * 1.5 - i * .55) + (i > 4 ? 2 * Math.sin(l.t * .7) : 0)]])), k5: [0, 0, 0, 1 + .13 * l.lad + .02 * Math.sin(l.t * 2.4)], k6: [2.2 * Math.sin(l.t * 1.5), 0, 0, 1 + .16 * l.lad + .025 * Math.sin(l.t * 2.4 - .8)], k7: [2.4 * Math.sin(l.t * 1.5 - .5), 0, 0, 1 + .10 * l.lad * l.lad] }) },
  // Kaum Bewegung, nur Schleier, Schirm und Schleppe. Am Schirm leuchtet eine Rippe nach der anderen.
  priesterin: { netz: priesterin as unknown as Netz, m: .335, farbe: [.22, .55, 1], hell: [.75, .93, 1], licht: [['schirm', 608, 123, 60], ['schirm', 541, 230, 34]],
    lose: { schirm: [1.5, .5, .10], haar: [1.3, .32, .6], zug: [1.0, .4, .5], arm: [1.8, .5, .15], hand: [2.2, .42, .2], kopf: [2.0, .7, 0] }, weich: [['haar', 14, 1.7, 1.1], ['zug', 19, 1.2, .9], ['saum', 8, 1.1, 1.4]], atem: [[232, 255, 60, 50, 2.6, 1.6]], geste: [[3.4, { kopf: [-7], schirm: [5], arm: [-10], hand: [-8] }], [3, { kopf: [6], rumpf: [1.6, 2, 0], schirm: [-4] }]],
    pose: l => misch(l, {
      holt: { rumpf: [-4, -4, 6], schirm: [-11], kopf: [5], arm: [6] }, los: { rumpf: [5, 6, 0], schirm: [15, 4, -16], kopf: [-3], arm: [-34], hand: [-18] },
      au: { rumpf: [-9, -8, 5], kopf: [-7], schirm: [-9], arm: [14], haar: [18] }, aus: { rock: [0, 0, 262, 1.2], rumpf: [15, 10, 322], kopf: [20], schirm: [8, 0, 20], arm: [-30], haar: [-14] }, moment: { rumpf: [-5, 0, -6], kopf: [-9], schirm: [12, 0, -26], arm: [-52], hand: [-20], haar: [26], zug: [-10] },
    }, { rumpf: [.8 * Math.sin(l.t * .9), 0, 1.6 * Math.sin(l.t * 1.6)], kopf: [1.4 * Math.sin(l.t * .9 - .6)], schirm: [1.8 * Math.sin(l.t * .75 + 1)], haar: [6 * Math.sin(l.t * 1.3)], zug: [3 * Math.sin(l.t * .8)], arm: [1.2 * Math.sin(l.t * .9 - 1)] }) },
  // Reißt das Beil über den Kopf und lässt es fallen. Die Schneide glüht von unten nach oben auf.
  knecht: { netz: knecht as unknown as Netz, m: .355, farbe: [1, .16, .50], hell: [1, .74, .86], licht: [['beil', 860, 640, 60], ['kopf', 675, 105, 16]],
    lose: { mantel: [1.35, .34, .55], schoss: [1.6, .36, .45], kopf: [2.3, .62, 0], beil: [2.6, .5, .1] }, weich: [['mantel', 21, 1.5, 1.0], ['schoss', 13, 1.7, .9]], atem: [[125, 235, 70, 70, 4, 1.5]], geste: [[2.8, { rumpf: [2.2, 5, 3], kopf: [-7], unterarm: [-5], beil: [4] }], [2.2, { kopf: [8], rumpf: [-1.5, -4, 0] }], [1.6, { unterarm: [-16], beil: [15], kopf: [4] }]],
    pose: l => misch(l, {
      holt: { rumpf: [-9, -8, 6], kopf: [5], unterarm: [-112], beil: [-88], mantel: [8], schoss: [-6] }, los: { rumpf: [17, 14, 12], kopf: [-8], unterarm: [-8], beil: [-58], mantel: [-16], schoss: [10] },
      au: { rumpf: [-10, -9, 4], kopf: [-9], unterarm: [-10], beil: [-6], mantel: [10] }, aus: { bein: [0, 0, 100], rumpf: [20, 0, 178], kopf: [24], unterarm: [-32, 0, -10], beil: [8], mantel: [-6, 0, -86], schoss: [0, 0, -86] }, moment: { rumpf: [-6], unterarm: [-20], beil: [-10] },
    }, { rumpf: [.8 * Math.sin(l.t * 1.5), 0, 2.4 * Math.sin(l.t * 1.5)], kopf: [1.6 * Math.sin(l.t * .8)], mantel: [2.2 * Math.sin(l.t * 1.1)], schoss: [2 * Math.sin(l.t * 1.1 - .7)], unterarm: [-.8 * Math.sin(l.t * 1.5)] }) },
  // Atmet wie ein Berg, das Maul klappt auf. Die Risse gehen vom Rücken zum Kopf an.
  kroete: { netz: kroete as unknown as Netz, m: .215, farbe: [.12, .95, .80], hell: [.75, 1, .94], licht: [['kopf', 957, 188, 26], ['rumpf', 610, 330, 90], ['kiefer', 960, 340, 50]],
    lose: { kopf: [1.9, .55, 0], kiefer: [2.6, .4, .2], arm: [2, .6, 0] }, weich: [], atem: [[560, 380, 300, 190, 12, 1.1], [800, 330, 130, 80, 13, 4.4]], geste: [[2.6, { kopf: [-5, 0, -6], kiefer: [4] }], [1.4, { kiefer: [11, 0, 2], kopf: [-4] }], [3, { kopf: [5, 4, 6], rumpf: [.8, 6, 0] }]],
    pose: l => misch(l, {
      holt: { rumpf: [3, -10, 34], kopf: [7, -6, 10], kiefer: [2] }, los: { rumpf: [-6, 14, -22], kopf: [-15, 6, -10], kiefer: [27, 0, 6] },
      au: { rumpf: [-3, -14, 16], kopf: [-8], kiefer: [8] }, aus: { rumpf: [2, 0, 84], kopf: [11, 4, 44], kiefer: [4], arm: [6, 0, 20], knie: [0, -10, 40] }, moment: { rumpf: [-4, 0, -8], kopf: [-22, -4, -14], kiefer: [40, -4, 8] },
    }, { rumpf: [.5 * Math.sin(l.t * 1.1), 0, 5 * Math.sin(l.t * 1.1), 1 + .012 * Math.sin(l.t * 1.1)], kopf: [1.3 * Math.sin(l.t * 1.1 - .7)], kiefer: [1.2 + 1.2 * Math.sin(l.t * 2.2)] }) },
  // Lauert geduckt, springt mit offenem Fang. Das Mondlicht läuft vom Schwanz über den Rücken zum Kopf, zuletzt die Augen. Im großen Moment heult er.
  wolf: { netz: wolf as unknown as Netz, m: .215, farbe: [.56, .70, 1], hell: [.95, .98, 1], licht: [['kopf', 1067, 242, 22], ['hals', 850, 190, 60], ['rumpf', 520, 210, 70]],
    lose: { schwanz: [1.7, .35, .5], spitze: [1.4, .28, .7], kette1: [1.5, .22, .9], kette2: [1.7, .2, .9], hals: [2.6, .6, 0], kopf: [2.8, .55, 0], kiefer: [3.4, .5, 0] }, weich: [['schwanz', 13, 2.1, .7], ['spitze', 32, 2.1, 1]], atem: [[470, 270, 210, 110, 9, 2.6]], geste: [[2.2, { hals: [-9], kopf: [-8] }], [2.4, { hals: [8], kopf: [10], kiefer: [3] }], [1.5, { schwanz: [18], spitze: [14], kopf: [-3] }]],
    pose: l => { const f = Math.min(1, l.luft / .5) * (1 - l.aus), a = Math.sin(l.t * 1.7); return misch({ ...l, los: l.los * (1 - l.moment) ** 2 }, {
      holt: { rumpf: [3, -26, 34], hals: [10], kopf: [-6], kiefer: [6], schwanz: [16], hoberN: [22], hunterN: [-42], hpfoteN: [17], hoberF: [22], hunterF: [-42], hpfoteF: [17], voberN: [34], vunterN: [-58], vpfoteN: [21], voberF: [34], vunterF: [-58], vpfoteF: [21] },
      los: { rumpf: [-7, 26, -18], hals: [4], kopf: [-12, 6, 0], kiefer: [30], schwanz: [34], spitze: [12], hoberN: [30], hunterN: [12], hpfoteN: [26], hoberF: [24], hunterF: [12], hpfoteF: [26], voberN: [-46], vunterN: [-14], voberF: [-58], vunterF: [-10] },
      au: { rumpf: [-4, -18, 8], hals: [-8], kopf: [-12], kiefer: [12], schwanz: [-14] },
      aus: { rumpf: [2, 0, 196], hals: [34], kopf: [-8], schwanz: [16], spitze: [20], hoberN: [-52], hunterN: [-16], hpfoteN: [20], hoberF: [-60], hunterF: [-18], hpfoteF: [20], voberN: [-74], vunterN: [-6], vpfoteN: [40], voberF: [-82], vunterF: [2], vpfoteF: [40], kette1: [40], kette2: [20] },
      moment: { rumpf: [-4, 0, 4], hals: [-30], kopf: [-32], kiefer: [20], schwanz: [-10], kette1: [30] },
    }, { rumpf: [0, 0, 3 * a, 1 + .008 * a], hals: [1.6 * Math.sin(l.t * .9)], kopf: [1.8 * Math.sin(l.t * .9 - .8)], schwanz: [4 * Math.sin(l.t * 1.1) + 16 * f], spitze: [6 * Math.sin(l.t * 1.1 - .9)], kette1: [5 * Math.sin(l.t * 1.6)], kette2: [5 * Math.sin(l.t * 1.6 - .8)],
      hoberN: [20 * f], hunterN: [14 * f], hoberF: [12 * f], hunterF: [10 * f], voberN: [-24 * f], vunterN: [20 * f], voberF: [-34 * f], vunterF: [24 * f] }); } },
  // Schwebende Grablaterne, die Kette schwingt nach. Glied für Glied wird die Kette grün.
  irrlicht: { netz: irrlicht as unknown as Netz, m: .275, farbe: [.25, 1, .34], hell: [.82, 1, .72], licht: [['flamme', 672, 380, 70], ['g3', 824, 400, 26]],
    lose: { ring: [1.15, .22, .5], ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`g${i}`, [1.5 + .1 * i, .24, .12]])) } as Art['lose'], weich: [['flamme', 22, 7, .8]], atem: [], geste: [[2, { ring: [7] }], [2.4, { ring: [-6], flamme: [0, 0, -6, 1.12] }]],
    pose: l => { const w = (i: number) => Math.sin(l.t * 1.7 - i * .6), z = l.holt * 16 - l.los * 26 + l.au * 14; return misch(l, {
      holt: { ring: [16] }, los: { ring: [-22], flamme: [0, 0, -8, 1.3] }, au: { ring: [20], flamme: [0, 0, 0, .7] }, aus: { ring: [-74, -260, 415], g0: [78], g1: [20], g2: [66], g3: [-8], g5: [10], flamme: [0, 0, 0, .3] }, moment: { flamme: [0, 0, -26, 1.55] },
    }, { ring: [3.4 * Math.sin(l.t * 1.7)], flamme: [2 * Math.sin(l.t * 6.1), 0, 0, .86 + .22 * l.lad + .05 * Math.sin(l.t * 11) + .04 * Math.sin(l.t * 17)], ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`g${i}`, [(i ? 2.4 : 1) * w(i + 1) - z * .35 * Math.min(1, i * .4) - (i ? 0 : 3.4 * Math.sin(l.t * 1.7))]])) }); } },
};
const mal = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const auf = (m: M, x: number, y: number): P => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// ---------- Gezeichnete Posen (tools/art/posen/einbauen.py) ----------
/** Wer hier einen Eintrag hat, wechselt zwischen gezeichneten Posen, statt sein eines Bild zu verbiegen. Haltungen in ARTEN gelten dann nicht mehr, Farben und große Momente schon. */
interface Blatt { r: number[]; fuss: number[]; licht: number[][]; weh: number[] }
interface Satz { w: number; h: number; fein: number; posen: Record<string, Blatt> }
const POSEN = posen as unknown as Record<string, Satz>, NX = 12, NY = 12;
/** Wie weit loser Stoff, Haar und Ketten wehen und wie sehr sich der Körper biegt (Spielbildpunkte). */
const WEHT: Record<string, [weh: number, bieg: number]> = { egel: [2, 7], priesterin: [6, 3.5], knecht: [3, 2.5], kroete: [1, 1.5], wolf: [3.5, 2], irrlicht: [3.5, 3], kraehe: [5, 3], knochen: [3, 2], ranke: [2.5, 6] };
/** Welche Pose zur Lage passt. Der Henkersknecht sammelt sich im großen Moment erst auf dem Knie und springt dann. */
function poseVon(id: string, l: Lage, S: Satz): string {
  const da = (...n: string[]) => n.find(q => S.posen[q]) ?? 'ruhe'; if (l.aus > .3) return da('liegt'); if (l.aus > .02) return da('matt', 'treff');
  if (l.vor !== undefined) { if (id === 'knecht' ? l.vor < .34 : l.moment > .2) return da('moment'); if (id === 'knecht' && l.vor >= 1) return da('los'); }
  return l.los > .4 ? da('los') : l.holt > .15 ? da('holt') : l.au > .5 ? da('treff', 'holt') : l.au > .04 ? da('matt') : nebenbei(l, S);
}
/** Gezeichnete Kleinigkeiten in der Ruhe (`geste1`, …): alle paar Sekunden eine andere. Die erste ist kurz (Blinzeln, Zucken), die übrigen hält er. */
function nebenbei(l: Lage, S: Satz): string {
  let z = 0; while (S.posen[`geste${z + 1}`]) z++; if (!z) return 'ruhe';
  const n = Math.floor(l.t / 3.7), q = l.t - n * 3.7, g = (n * 5 + 1) % (z + 1); return g === z ? 'ruhe' : q < (g ? 1.5 : .22) ? `geste${g + 1}` : 'ruhe';
}
/** Beim Wechsel der Pose schwingt der Körper: Neigung und Streckung als Federn, damit das neue Blatt nicht starr einrastet. */
interface Schwung { pose: string; lehn: [number, number]; streck: [number, number] }
const STOSS: Record<string, [lehn: number, streck: number]> = { ruhe: [-.5, -.7], holt: [-1.5, -1.1], los: [3.4, 1.9], moment: [.4, 2.2], treff: [-3.2, -1.2], matt: [.8, -.8], liegt: [0, -1.6], rast: [0, -.4] };
function schwung(q: Schwung, pose: string, vx: number, dt: number): void {
  if (q.pose !== pose) { const [a, b] = STOSS[pose] ?? [0, 0]; q.pose = pose; q.lehn[1] += a; q.streck[1] += b; }
  const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, feder = (z: [number, number], ziel: number, f: number, d: number) => { const w = f * 6.28; for (let i = 0; i < n; i++) { z[1] += (w * w * (ziel - z[0]) - 2 * d * w * z[1]) * h; z[0] += z[1] * h; } };
  feder(q.lehn, pose === 'liegt' ? 0 : -.012 * vx, 2.3, .34); feder(q.streck, 0, 3.4, .36);
}

// ---------- Zeichner: eine Leinwand für alle ----------
let gl: WebGL2RenderingContext, leinwand: HTMLCanvasElement, prog: WebGLProgram; const U: Record<string, WebGLUniformLocation | null> = {};
const VS = '#version 300 es\nin vec2 a,b; out vec2 v; void main(){ v=b; gl_Position=vec4(a,0.,1.); }', FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D c,m; uniform vec3 f; uniform vec4 q; /* Ladung, Leben, Zeit, nur Licht */ uniform vec2 l; uniform vec4 r; /* Pose im Bogen, z = 0: altes Bild */
void main(){ vec2 u=r.z>0.?r.xy+v*r.zw:v; float w=texture(m,u).b; u+=w*vec2(sin(v.y*46.+q.z*8.)*.012,sin(v.x*38.+q.z*6.3)*.006)*(r.z>0.?r.zw:vec2(1.)); vec2 z=r.z>0.?u:vec2(u.x,(u.y+l.x)/l.y); vec4 C=texture(c,z,-.7), D=texture(c,z,1.6); C.rgb=clamp(C.rgb+.75*(C.rgb-D.rgb/max(D.a,.05)*C.a),0.,C.a); // klein gezeichnet bleiben die Tuschelinien sonst nicht stehen
  vec3 k=texture(m,u).rgb;
  float an=q.y*smoothstep(k.g-.035,k.g+.012,q.x+.02), front=an*exp(-max(0.,q.x-k.g)*9.)*step(.03,k.g)*step(.01,q.x); // die Stelle, die gerade angeht, ist am hellsten
  if(q.w<.5){ C.rgb=mix(C.rgb,C.rgb*C.rgb*2.6/max(C.a,.05),.55); o=vec4(C.rgb*(1.-(r.z>0.?.5:.94)*min(1.,k.r*1.5)*(1.-an)),C.a); return; } float hof=texture(m,u,2.6).r+texture(m,u,3.8).r, s=clamp((k.r*1.3+hof*.85)*(.9+.6*front)*an,0.,1.)*C.a; // Kern und weicher Hof
  vec3 g=C.a>.01?C.rgb/C.a:vec3(0.); o=vec4((r.z>0.?max(g*1.25,f*mix(.7,.45,k.r)):max(g*1.6,f*(.75+.6*k.r)))*s,s); } // gezeichnete Posen behalten im Leuchten ihr Gesicht`;
function vorbereiten(): void {
  leinwand = document.createElement('canvas'); gl = leinwand.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })!; const sh = (a: number, s: string) => { const x = gl.createShader(a)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('Gefährten: ' + gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(prog, 0, 'a'); gl.bindAttribLocation(prog, 1, 'b'); gl.linkProgram(prog); gl.useProgram(prog); for (const n of ['c', 'm', 'f', 'q', 'l', 'r']) U[n] = gl.getUniformLocation(prog, n); gl.uniform1i(U.c!, 0); gl.uniform1i(U.m!, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
const bild = async (n: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; };
function textur(i: HTMLImageElement, pm: boolean): WebGLTexture { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
class Figur {
  private c: WebGLTexture; private l: WebGLTexture; private lagen: { vao: WebGLVertexArrayObject; ort: WebGLBuffer; pos: Float32Array; n: number }[]; private X: Record<string, M> = {};
  readonly art: Art; readonly farbe: HTMLImageElement; readonly satz: Satz | undefined; private pose = 'ruhe'; readonly id: string; private gitter?: { vao: WebGLVertexArrayObject; ort: WebGLBuffer; pos: Float32Array; n: number }; private weg: (x: number, y: number) => P = (x, y) => [x, y];
  /** Hat ein 3D-Modell (modelle.ts): dann braucht sie keine Bilder. */ readonly raum: boolean; readonly stark: boolean;
  constructor(id: string, art: Art, farbe?: HTMLImageElement, licht?: HTMLImageElement, stark = false) {
    this.id = id; this.art = art; this.farbe = farbe!; this.stark = stark; this.raum = !!MODELLE[id]; this.satz = this.raum ? undefined : POSEN[id + (stark ? '2' : '')]; if (this.raum) { this.c = this.l = null!; this.lagen = []; return; }
    const Z = art.netz; this.c = textur(farbe!, true); this.l = textur(licht!, false); if (this.satz) { this.lagen = []; this.baueGitter(); return; }
    this.lagen = Z.lagen.map(L => { const vao = gl.createVertexArray()!, ort = gl.createBuffer()!, pos = new Float32Array(L.v.length); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ort); gl.bufferData(gl.ARRAY_BUFFER, pos.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L.v.map((q, i) => q / (i % 2 ? Z.h : Z.w))), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(L.t), gl.STATIC_DRAW); return { vao, ort, pos, n: L.t.length }; });
  }
  private baueGitter(): void {
    const uv: number[] = [], t: number[] = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { uv.push(i / NX, j / NY); if (i < NX && j < NY) { const a = j * (NX + 1) + i, b = a + NX + 1; t.push(a, a + 1, b, a + 1, b + 1, b); } }
    const vao = gl.createVertexArray()!, ort = gl.createBuffer()!, pos = new Float32Array(uv.length); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ort); gl.bufferData(gl.ARRAY_BUFFER, pos.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), gl.STATIC_DRAW); this.gitter = { vao, ort, pos, n: t.length };
  }
  /** Eine gezeichnete Pose: Sie steht, aber der Körper biegt sich, atmet, federt nach, und Loses weht. */
  malePose(l: Lage, q: Schwung, S: number, lege: (licht: boolean, c: HTMLCanvasElement) => void): void {
    const Z = this.satz!, B = Z.posen[this.pose = q.pose]!, G = this.gitter!, W = Math.round(HB.w * S), H = Math.round(HB.h * S), [, , w, h] = B.r as [number, number, number, number], [fx, fy] = B.fuss as P, f = 1 / Z.fein, hoch = Z.posen.ruhe!.r[3]! * f, lebt = 1 - l.aus, [weh, bieg] = WEHT[this.id]!, wild = 1 + 1.4 * Math.max(l.los, l.au, l.moment), fehlt = l.aus > .3 && q.pose !== 'liegt'; if (leinwand.width !== W || leinwand.height !== H) { leinwand.width = W; leinwand.height = H; }
    const kipp = fehlt ? -84 * GRAD * stufe(.3, 1, l.aus) : 0, c = Math.cos(kipp), s = Math.sin(kipp), wo = (x: number, y: number, los: number): P => {
      let X = (x - fx) * f, Y = (y - fy) * f; const u = clamp(-Y / hoch, 0, 1.6), breit = X / hoch; // u: Höhe über dem Boden, was oben ist, kommt später an
      Y *= 1 + q.streck[0] * .9 + .011 * lebt * Math.sin(l.t * 1.9 - u); X *= 1 - q.streck[0] * .6 + .008 * lebt * Math.sin(l.t * 1.9 - u - .6);
      X += u ** 1.5 * (q.lehn[0] * hoch * .5 + bieg * lebt * Math.sin(l.t * 1.1 - 1.1 * u)); if (this.id === 'irrlicht') Y += 2.5 * lebt * Math.sin(l.t * 1.7);
      if (los) { const a = los * weh * lebt * wild; X += a * (.8 * Math.sin(l.t * 2.7 - breit * 5 - u * 4) + .35 * Math.sin(l.t * 4.6 - u * 7 + 1)); Y += a * .55 * Math.sin(l.t * 3.1 - breit * 7 + .8); } return [X * c - Y * s, X * s + Y * c - (fehlt ? 18 * l.aus : 0)]; };
    this.weg = (x, y) => wo(x, y, 0); for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) { const [x, y] = wo(i / NX * w, j / NY * h, B.weh[k]! / 99); G.pos[k * 2] = 2 * (HB.x + x) / HB.w - 1; G.pos[k * 2 + 1] = 1 - 2 * (HB.y + y) / HB.h; }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.ort); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.pos); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.l); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.c); gl.uniform3fv(U.f!, [...this.art.farbe]); gl.uniform4f(U.r!, B.r[0]! / Z.w, B.r[1]! / Z.h, w / Z.w, h / Z.h); gl.bindVertexArray(G.vao);
    for (const licht of [false, true]) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(U.q!, l.lad, 1 - l.aus, l.t % 100, licht ? 1 : 0); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0); lege(licht, leinwand); }
  }
  /** Leuchtende Stelle i, vom Fuß aus in Spielbildpunkten, dazu ihre Größe. */
  stelle(i: number): [number, number, number] | null {
    if (!this.satz) { const q = this.art.licht[i]; if (!q) return null; return [...this.ort(q[0], q[1], q[2]), q[3] * this.art.m]; }
    const L = this.satz.posen[this.pose]!.licht, q = L[i]; return q ? [...this.weg(q[0]!, q[1]!), q[2]! / this.satz.fein] : null;
  }
  /** Bildpunkt der Vorlage, vom Fuß aus in Spielbildpunkten, so wie die Figur gerade steht. */
  ort(k: string, x: number, y: number): P { const Z = this.art.netz, [u, v] = auf(this.X[k] ?? [1, 0, 0, 1, 0, 0], x - Z.null[0]!, y - Z.null[1]!); return [(u - Z.fuss[0]!) * this.art.m, (v - Z.fuss[1]!) * this.art.m]; }
  /** Zeichnet Figur und Licht in ihre beiden Plätze. */
  male(l: Lage, st: Stellung, S: number, lege: (licht: boolean, c: HTMLCanvasElement, rahmen: [number, number, number, number]) => void): void {
    const R: [number, number, number, number] = [1, 1, -1, -1];
    const Z = this.art.netz, erbe: Record<string, M> = {}, W = Math.round(HB.w * S), H = Math.round(HB.h * S), m = this.art.m; if (leinwand.width !== W || leinwand.height !== H) { leinwand.width = W; leinwand.height = H; }
    for (const [n, [von, ax, ay, bx, by]] of Object.entries(Z.knochen) as [string, [string, number, number, number, number]][]) {
      const [r = 0, dx = 0, dy = 0, s = 1] = st[n] ?? [], c = Math.cos(r * GRAD), z = Math.sin(r * GRAD); let q: M = [c, z, -z, c, ax + dx - c * ax + z * ay, ay + dy - z * ax - c * ay]; if (von) q = mal(erbe[von]!, q); erbe[n] = q; const mx = (ax + bx) / 2, my = (ay + by) / 2; this.X[n] = s === 1 ? q : mal(q, [s, 0, 0, s, mx * (1 - s), my * (1 - s)]);
    }
    const na = Object.keys(Z.knochen), lebt = 1 - l.aus, wild = 1 + 1.2 * Math.max(l.los, l.au, l.moment), W2 = this.art.weich.map(([n, a, w, k]) => { const [, ax, ay, bx, by] = Z.knochen[n] as [string, number, number, number, number], L = Math.hypot(bx - ax, by - ay); return { i: na.indexOf(n), ax, ay, tx: (bx - ax) / L, ty: (by - ay) / L, L, a: a * lebt * wild, w, k: k * 6.28 }; }), A = this.art.atem.map(([x, y, rx, ry, a, w]) => ({ x, y, rx, ry, a: a * lebt * Math.sin(l.t * w) }));
    const K = na.map(n => this.X[n]!), kx = 2 * m / HB.w, ky = -2 * m / HB.h, ox = 2 * HB.x / HB.w - 1 - Z.fuss[0]! * kx, oy = 1 - 2 * HB.y / HB.h - Z.fuss[1]! * ky;
    Z.lagen.forEach((L, i) => { const p = this.lagen[i]!; for (let j = 0, n = L.v.length / 2; j < n; j++) { let x = L.v[j * 2]!, y = L.v[j * 2 + 1]!, u = 0, v = 0, dx = 0, dy = 0;
      for (const b of A) { const p = (x - b.x) / b.rx, q = (y - b.y) / b.ry, e = p * p + q * q; if (e < 6) { const f = b.a * Math.exp(-e) * 1.6; dx += p * f; dy += q * f; } }
      for (const b of W2) { let g = 0; for (let w = j * 4; w < j * 4 + 4; w++) if (L.b[w] === b.i) g += L.g[w]! / 100; if (g < .02) continue; const s = Math.min(1.4, Math.max(0, ((x - b.ax) * b.tx + (y - b.ay) * b.ty) / b.L)), f = g * b.a * s ** 1.4 * (Math.sin(l.t * b.w - s * b.k) + .35 * Math.sin(l.t * b.w * 1.7 - s * b.k * 1.6 + 1)); dx -= b.ty * f; dy += b.tx * f; }
      x += dx; y += dy; for (let w = j * 4; w < j * 4 + 4; w++) { const g = L.g[w]! / 100; if (!g) continue; const q = K[L.b[w]!]!; u += g * (q[0] * x + q[2] * y + q[4]); v += g * (q[1] * x + q[3] * y + q[5]); } const X = p.pos[j * 2] = u * kx + ox, Y = p.pos[j * 2 + 1] = v * ky + oy; if (X < R[0]) R[0] = X; if (Y < R[1]) R[1] = Y; if (X > R[2]) R[2] = X; if (Y > R[3]) R[3] = Y; } gl.bindBuffer(gl.ARRAY_BUFFER, p.ort); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.pos); });
    const rahmen: [number, number, number, number] = [(R[0] + 1) / 2 * HB.w, (1 - R[3]) / 2 * HB.h, (R[2] + 1) / 2 * HB.w, (1 - R[1]) / 2 * HB.h];
    gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.l); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.c); gl.uniform3fv(U.f!, [...this.art.farbe]); gl.uniform4f(U.r!, 0, 0, 0, 0);
    for (const licht of [false, true]) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(U.q!, l.lad, 1 - l.aus, l.t % 100, licht ? 1 : 0); this.lagen.forEach((p, i) => { gl.uniform2f(U.l!, i, Z.teile); gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, 0); }); lege(licht, leinwand, rahmen); }
  }
}
const figuren = new Map<string, Figur>();
/** Kleiner Gegner mit demselben Aussehen. */ const GLEICH: Record<string, string> = { irrlichtG: 'irrlicht', wolfG: 'wolf' };

// ---------- Im Kampf ----------
interface Stand { platz: number; blatt: number; ladung: number; ziel: number; moment: { t0: number; hit: number; dauer: number } | null; tot: boolean; ort: P; flip: number; zuletzt: number; /** Je losem Knochen Winkel und Geschwindigkeit. */ feder: Record<string, [number, number]>; tempo: P; schwung: Schwung; gezeigt?: string; /** Der Knochenritter ist gerade zerfallen und setzt sich wieder zusammen, seit wann. */ zerlegt?: number; /** Dornen, die bei den Gegnern aus dem Boden stehen: Ort, Größe, seit wann. */ hecke?: { x: number; y: number; k: number; t0: number }[] }
const stand = new WeakMap<Actor, Stand>(); let naechster = 0;
/** Je Platz auf der Bühne ein eigener Körper, damit zwei gleiche Figuren sich nicht dieselben Federn teilen. */
const koerper = new Map<string, Modell3D>();
const modellVon = (F: Figur, s: Stand): Modell3D => { const k = `${s.platz}:${F.id}:${F.stark}`; let m = koerper.get(k); if (!m) { for (const [alt, q] of koerper) if (alt.startsWith(`${s.platz}:`)) { q.frei(); koerper.delete(alt); } koerper.set(k, m = MODELLE[F.id]!(F.stark)); } return m; };
/** Leuchtende Stelle i, vom Fuß aus in Spielbildpunkten, dazu ihre Größe. */
const stelleVon = (F: Figur, s: Stand, i: number): [number, number, number] | null => F.raum ? modellVon(F, s).stelle(i) : F.stelle(i);
const vonAct = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { platz: HB.n + 74 + 2 * (naechster++ % 8), blatt: -1, ladung: 0, ziel: 0, moment: null, tot: false, ort: [a.x, a.y], flip: 1, zuletzt: 0, feder: {}, tempo: [0, 0], schwung: { pose: 'ruhe', lehn: [0, 0], streck: [0, 0] } }); return s; };
/** Wer ausgebaut ist, sieht anders aus: Bilder `p_pose_<id>2`, Eintrag `<id>2` in posen.json. Bis sie geladen sind oder wenn es keine gibt, bleibt das normale Aussehen. */
let laedt = false; const artVon = (a: Actor): Figur | undefined => {
  const g = GLEICH[a.sprite] ?? a.sprite; if (MODELLE[g]) return figuren.get(a.stark ? g + '2' : g);
  const n = a.sprite + '2', F = a.stark ? figuren.get(n) : undefined; if (a.stark && !F && !laedt && POSEN[n] && BILD['p_pose_' + n]) { laedt = true; void ladeAusgebaute().catch(() => {}).finally(() => { laedt = false; }); }
  return F ?? figuren.get(GLEICH[a.sprite] ?? a.sprite);
};
/** Die leuchtende Stelle auf dem Schirm. */
const herz = (a: Actor, i = 0): P => { const F = artVon(a), s = stand.get(a); if (!F || !s) return a.at(a.size * .6); const p = stelleVon(F, s, i) ?? stelleVon(F, s, 0)!; return [s.ort[0] + p[0] * s.flip * a.scale, s.ort[1] + p[1] * a.scale]; };

/** Haltung samt der Kleinigkeit, die er gerade nebenbei tut. Alle paar Sekunden eine andere, nie während er kämpft. */
function geste(A: Art, l: Lage, phase: number): Stellung {
  const o = A.pose(l), ruhig = (1 - l.holt) * (1 - l.los) * (1 - l.au) * (1 - l.aus) * (1 - l.moment); if (ruhig < .02 || !A.geste.length) return o;
  const takt = 6.3 + phase % 1 * 2.4, n = Math.floor(l.t / takt), q = l.t - n * takt, [dauer, G] = A.geste[(n * 7 + 3) % A.geste.length]!, k = 1.35 * ruhig * stufe(0, dauer * .32, q) * (1 - stufe(dauer * .62, dauer, q)); if (k < .002) return o;
  for (const b in G) { const [r, x = 0, y = 0, s = 1] = G[b]!, [R, X = 0, Y = 0, S = 1] = o[b] ?? [0]; o[b] = [R + r * k, X + x * k, Y + y * k, S * (1 + (s - 1) * k)]; } return o;
}
/** Lose Teile folgen ihrer Haltung wie an einer Feder: Sie kommen später an, schwingen über und werden von Sprüngen mitgerissen. straff: Im Schlag folgen Arme und Waffe fast sofort, damit der Einschlag sitzt, nur Stoff und Haar bleiben lose. */
function schwinge(A: Art, s: Stand, z: Stellung, dt: number, still: boolean, straff: number): Stellung {
  if (still) return z; const [vx, vy] = s.tempo, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n;
  for (const b in A.lose) { const [f, d, zug] = A.lose[b]!, alt = z[b] ?? [0], ziel = alt[0] + zug * (vx * 1.6 + vy * .8), q = s.feder[b] ??= [ziel, 0], w = f * 6.28 * (zug < .4 ? straff : 1); for (let i = 0; i < n; i++) { q[1] += (w * w * (ziel - q[0]) - 2 * d * w * q[1]) * h; q[0] += q[1] * h; } z[b] = [q[0], alt[1] ?? 0, alt[2] ?? 0, alt[3] ?? 1]; } return z;
}
function zeichne(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, born: number): void {
  const F = artVon(a)!, s = vonAct(a), t = st.t, c = a.clip, A = F.art, m = a.scale, flip = a.flip * (o.dreh ?? 1) * (GLEICH[a.sprite] ? -1 : 1), tot = !!a.dead && !a.left, dt = Math.min(.1, Math.max(0, t - s.zuletzt)), vx = dt ? clamp((x - s.ort[0]) / dt / 60, -14, 14) * flip : s.tempo[0], vy = dt ? clamp((y - s.ort[1]) / dt / 60, -14, 14) : s.tempo[1]; s.ort = [x, y]; s.tempo = [vx, vy]; s.flip = flip; s.zuletzt = t;
  if (a.dead && !s.tot) { s.tot = true; s.moment = null; s.ziel = 0; } if (!a.dead) s.tot = false;
  if (!a.left) s.ziel = s.ladung = .5; else { const d = s.ziel - s.ladung; s.ladung += d * Math.min(1, dt * (d > 0 ? 9 : 5)); if (Math.abs(d) < .003) s.ladung = s.ziel; }
  let holt = 0, los = 0, au = 0, mo = 0; if (c?.n === 'a' && !a.dead) { const q = t - c.t0, u = q / c.hit; holt = stufe(0, .5, u) * (1 - stufe(.68, 1, u)); los = stufe(.7, 1, u) * (1 - stufe(c.hit + c.hold + c.back * .3, c.hit + c.hold + c.back, q)); }
  if (c?.n === 't' && !a.dead) { const q = t - c.t0; au = stufe(-.02, .05, q) * (1 - stufe(.12, .42, q)); }
  if (s.moment) { const q = t - s.moment.t0; if (q > s.moment.dauer) s.moment = null; else mo = stufe(s.moment.hit * .6, s.moment.hit, q) * (1 - stufe(s.moment.dauer - .35, s.moment.dauer, q)); }
  const z0 = s.zerlegt === undefined ? 9 : t - s.zerlegt; if (z0 >= 1.5) delete s.zerlegt;
  const aus = a.dead ? stufe(0, .5, t - a.dead) ** 1.4 : z0 < 1.5 ? stufe(0, .16, z0) * (1 - stufe(1, 1.4, z0)) : 0, still0 = !!a.dead && t - a.dead > .9, l: Lage = { t: t + a.phase * 3, holt, los, au, aus, luft: o.z, moment: mo, lad: s.ladung, ...(s.moment ? { vor: (t - s.moment.t0) / s.moment.hit } : {}) };
  if (F.satz) schwung(s.schwung, poseVon(F.id, l, F.satz), vx, dt);
  const neu = F.satz && s.gezeigt !== s.schwung.pose, haltung = F.satz || F.raum ? {} : schwinge(A, s, geste(A, l, a.phase), dt, still0, 1 + 2.4 * Math.max(holt, los, mo));
  // In Ruhe zwölf Blätter je Sekunde wie beim Helden, in schnellen Bewegungen doppelt so viele. Bewusstlose werden nicht mehr neu gemalt.
  const still = a.dead && t - a.dead > .9, b = still ? -2 : Math.floor(t * (c || a.dead || mo || Math.abs(s.schwung.lehn[1]) > .25 ? 24 : 12) + s.platz * .17 /* nicht alle im selben Bild */) * 2 + (c ? 1 : 0); if (b !== s.blatt || neu) { s.blatt = b; s.gezeigt = s.schwung.pose; const S = Math.max(.6, (F.raum ? 1.5 /* wie der Held, damit die gemeinsame Leinwand ihre Größe behält */ : 1.6) * st.r.quality), lege = (licht: boolean, bild: HTMLCanvasElement, rahmen?: [number, number, number, number]) => st.r.heroPic(s.platz + (licht ? 1 : 0), bild, rahmen); if (F.raum) modellVon(F, s).male({ ...l, vx: s.tempo[0], vy: s.tempo[1] }, S, HB, flip, lege); else if (F.satz) F.malePose(l, s.schwung, S, lege); else F.male(l, haltung, S, lege); }
  const k = born * a.al * (1 - aus) * (tot ? 0 : 1), voll = s.ladung > .985 ? 1 : 0, puls = st.calm ? 1 : 1 + (.05 + .13 * voll) * Math.sin(t * (voll ? 6.5 : 2.6) + a.phase), glut = (.16 + .62 * s.ladung + .35 * voll + 1.1 * mo) * puls;
  if (k > .02) { [0, 1, 2].forEach(i => { const p = stelleVon(F, s, i); if (!p) return; const X = x + p[0] * flip * m, Y = y + p[1] * m, r = F.satz || F.raum ? p[2] : A.licht[i]![3]; st.r.add.glow(X, Y, r * (1 + .6 * mo) * m, A.farbe, (i ? .05 : .09) * glut * k, .9); if (!i) st.r.lights.push({ x: X, y: Y, r: 170 + 130 * s.ladung + 300 * mo, s: Math.min(1.5, .20 * glut + .05) * k, c: A.farbe, h: Math.max(20, sy - Y) }); }); }
  const farbig = [0, 1, 2].flatMap(i => [.36, .10, .50].map(q => q * A.farbe[i]!)), al = a.al * born * (tot ? 1 - aus : 1), gemein = { atlas: 'hero' as const, x, y, rot: o.rot * (a.dead ? .25 : F.satz || F.raum ? .35 : .75), sq: o.sq, scale: m, flip, wh: o.wh, die: 0, tint: o.tint, rim: A.farbe.map(q => q * (.10 + .10 * voll + (F.raum ? .1 /* sein Körper bekommt das Licht der Szene schon über seine Form */ : .5) * mo)) as unknown as V3, left: false };
  st.r.sprites.push({ ...gemein, f: String(s.platz), z: sy, al: al * (a.dead ? 1 - .15 * aus : 1), hi: Math.max(o.hi, .30 + .2 * s.ladung) * (1 - aus), ghost: 0, aura: (.05 + .08 * s.ladung + .16 * voll + (a.sprite === 'wolf' ? .08 : .4) * mo) * puls * (1 - aus), auraM: farbig });
  if (k > .02) st.r.sprites.push({ ...gemein, f: String(s.platz + 1), z: sy + .05, al, hi: 1, wh: 0, rim: A.hell.map((h, i) => A.farbe[i]! * .65 + h * .35) as unknown as V3, ghost: Math.min(1, .95 * k * puls), aura: 0, weiss: F.raum /* Modelle leuchten in ihren eigenen Farben */ });
  // Dieselben Ranken brechen bei jedem Gegner aus dem Boden und ziehen sich danach zurück.
  if (s.hecke) { for (const h of s.hecke) { const q = t - h.t0, g = stufe(0, .16, q) * (1 - stufe(.62, .95, q)); if (g < .02) continue; const p = { ...gemein, f: String(s.platz), x: h.x, y: h.y, rot: 0, sq: g * (1 + .08 * Math.sin(q * 30) * Math.exp(-q * 6)), scale: m * h.k * Math.sqrt(g), wh: 0, tint: gemein.tint };
    st.r.sprites.push({ ...p, z: h.y + 2, al: 1, hi: .8, ghost: 0, aura: .2, auraM: farbig }, { ...p, f: String(s.platz + 1), z: h.y + 2.05, al: 1, hi: 1, rim: A.hell, ghost: .9, aura: 0 }); } if (t - s.hecke[0]!.t0 > 1) delete s.hecke; }
}
/** Lädt das Aussehen der Ausgebauten beim ersten Zeichnen, sobald ihr Paket da ist (`ausbauBilder` in nachschub.ts). */
async function ladeAusgebaute(): Promise<void> {
  await Promise.all(Object.keys(ARTEN).map(async n => { if (MODELLE[n] || !POSEN[n + '2'] || figuren.has(n + '2') || !BILD[`p_pose_${n}2`]) return; const [c, l] = await Promise.all([bild(`p_pose_${n}2`), bild(`p_pose_${n}2_l`)]); if (!gl) vorbereiten(); if (!figuren.has(n + '2')) figuren.set(n + '2', new Figur(n, ARTEN[n]!, c, l, true)); }));
}
/** Lädt alle sechs und meldet sie auf der Bühne an. Bis dahin stehen die alten Bilder da. */
export async function ladeGefaehrten(st: Stage): Promise<void> {
  for (const n of Object.keys(MODELLE)) for (const k of [false, true]) if (!figuren.has(n + (k ? '2' : ''))) figuren.set(n + (k ? '2' : ''), new Figur(n, ARTEN[n]!, undefined, undefined, k));
  const B = await Promise.all(Object.keys(ARTEN).filter(n => !MODELLE[n]).map(async n => [n, await bild((POSEN[n] ? 'p_pose_' : 'p_gef_') + n), await bild(`${POSEN[n] ? 'p_pose_' : 'p_gef_'}${n}_l`)] as const)); if (!gl) vorbereiten(); for (const [n, c, l] of B) if (!figuren.has(n)) figuren.set(n, new Figur(n, ARTEN[n]!, c, l));
  for (const n of [...Object.keys(ARTEN), ...Object.keys(GLEICH)]) st.maler.set(n, (a, x, y, sy, o, die, born) => zeichne(st, a, x, y, sy, o, born * (a.left ? 1 : 1 - die)));
  const alt = st.priestTip.bind(st); st.priestTip = a => a.sprite === 'priesterin' && stand.has(a) ? herz(a) : alt(a);
}
/** Hat diese Figur ihr neues Bild schon? */ export const istNeu = (sprite: string): boolean => figuren.has(sprite);
/** Ruhebild als Leinwand, für Umrisse (Lebkuchen, Röntgen), dazu Größe und Fußpunkt in Spielbildpunkten. */
export function gefaehrtBild(id: string): { bild: HTMLCanvasElement; b: number; h: number; ax: number; ay: number } | null {
  const F = figuren.get(id); if (!F) return null; const c = document.createElement('canvas'); if (F.raum) { const S = 2, m = MODELLE[id]!(false); c.width = HB.w * S; c.height = HB.h * S; m.male({ t: 0, holt: 0, los: 0, au: 0, aus: 0, moment: 0, lad: .4, vx: 0, vy: 0 }, S, HB, 1, (licht, b) => { if (!licht) c.getContext('2d')!.drawImage(b, 0, 0); }); m.frei(); return { bild: c, b: HB.w, h: HB.h, ax: HB.x, ay: HB.y }; } if (F.satz) { const { r, fuss } = F.satz.posen.ruhe!, f = 1 / F.satz.fein, [x, y, w, h] = r as [number, number, number, number]; c.width = w; c.height = h; c.getContext('2d')!.drawImage(F.farbe, x, y, w, h, 0, 0, w, h); return { bild: c, b: w * f, h: h * f, ax: fuss[0]! * f, ay: fuss[1]! * f }; }
  const { netz: Z, m } = F.art, h = F.farbe.height / Z.teile; c.width = F.farbe.width; c.height = h; const g = c.getContext('2d')!; for (let i = 0; i < Z.teile; i++) g.drawImage(F.farbe, 0, i * h, c.width, h, 0, 0, c.width, h);
  return { bild: c, b: Z.w * m, h: Z.h * m, ax: Z.fuss[0]! * m, ay: Z.fuss[1]! * m };
}

/** Neuer Ladestand. Ein Funke fliegt vom auslösenden Glied zur Figur, dann geht dort das nächste Stück an. */
export function laden(st: Stage, a: Actor, wert: number, von: P): void {
  if (a.dead) return; const s = vonAct(a), auf_ = wert > s.ziel + .001; if (!auf_) { s.ziel = wert; return; } const F = artVon(a), pal: Pal = F ? [F.art.hell, F.art.farbe, F.art.farbe] : [[1, 1, 1], [.80, .88, 1], [.40, .46, .62]], voll = wert >= .999 && s.ziel < .999; s.ziel = wert;
  if (st.tempo < 3.5) { st.stream(von, () => herz(a), pal, voll ? 10 : 4, .28); if (voll) st.after(.28, () => { const [x, y] = herz(a); st.licht(x, y, 420, pal[1], 1.3, .7); N.glut(st, x, y, 12, { pal, weit: 40, steig: 70, dur: 1.1 }); }); }
}
/** Eine passive Fähigkeit hat gewirkt: Die Figur glimmt kurz, mehr nicht. */
export function passiv(st: Stage, a: Actor): void { const F = artVon(a), c: V3 = F?.art.farbe ?? [.80, .88, 1]; st.mod(a, .5, (p, _, o) => { o.hi = Math.max(o.hi, 1 - p); }); const [x, y] = herz(a); st.licht(x, y, 260, c, .8, .45); }
/** Der Knochenritter fällt auseinander, seine Augen gehen aus. Dann fängt das Feuer wieder an zu brennen, und er steht auf. */
export function zusammen(st: Stage, a: Actor): void {
  vonAct(a).zerlegt = st.t; const [x, y] = a.at(0); N.splitter(st, x, y - 90, y, 12, { stoff: 'knochen', kraft: .7, r: [5, 14], liegt: .6 }); N.splitter(st, x, y - 80, y, 6, { stoff: 'blech', kraft: .7, r: [5, 12], liegt: .6 }); N.staub(st, x, y, { r: 130, al: .5, dur: .9, delay: .1 });
  st.after(1, () => { const [u, v] = a.at(.8), pal: Pal = [[1, .84, .48], [1, .46, .10], [.5, .12, .02]]; N.glut(st, u, v, 22, { pal, weit: 70, steig: 130, dur: 1.1 }); N.funken(st, u, v, 14, { pal, k: .6, boden: y }); st.licht(u, v, 760, [1, .46, .10], 1.5, .8); });
}
/** Fällt in Ohnmacht: sinkt zusammen, sein Licht geht aus, er bleibt bis zum Ende des Kampfs liegen. */
export function ohnmacht(st: Stage, a: Actor): void { const [x, y] = a.at(0); WESEN[a.sprite]?.stirbt(st, x, y, .45); N.staub(st, x, y, { r: 130, al: .5, dur: 1, delay: .4 }); }

/** Der große Moment: Es wird dunkel, er tritt vor den Helden, ein starkes Licht, zurück. `vor`: Sekunden bis zum Einschlag. */
export function moment(st: Stage, a: Actor, ziele: Actor[], vor: number, treffe: (a: Actor, k: number) => void): void {
  const id = a.sprite as TroopId, s = vonAct(a), F = artVon(a), farbe: V3 = F?.art.farbe ?? [.80, .88, 1], hell: V3 = F?.art.hell ?? [1, 1, 1], pal: Pal = [hell, farbe, farbe.map(v => v * .4) as unknown as V3], ganz = st.tempo < 3.5, dauer = vor + (id === 'ranke' ? 1.25 : .85); s.moment = { t0: st.t, hit: vor, dauer }; s.ziel = 1; const leise = () => void st.darfBlitzen(); // ein starkes Licht reicht: kein Einschlagbild über den ganzen Schirm
  if (ganz) { st.dimTo = .9; st.after(vor + .02, () => { st.dimTo = .9; }); st.after(vor + .5, () => { st.dimTo = 0; }); }
  const licht = (x: number, y: number, r = 1000, k = 1.7, d = .8) => st.licht(x, y, r, farbe, k, d);
  if (id === 'knecht' && ziele[0]) {
    // Springt über das halbe Feld, das Beil fällt von oben
    const z = ziele[0], tx = z.x - 1.5 - z.size * .22 - a.x, ty = z.y - .1 - a.y; st.act(a, vor, .35, .26);
    st.mod(a, dauer + .15, (_, q, o) => { const hin = q < vor ? stufe(vor * .3, vor, q) : 1 - stufe(vor + .38, dauer + .12, q), u = q < vor ? stufe(vor * .3, vor, q) : stufe(vor + .38, dauer + .12, q); o.x += tx * hin; o.y += ty * hin; o.z += (q < vor ? 3.4 : 1.3) * 4 * u * (1 - u); if (q >= vor) o.sq -= .16 * Math.exp(-(q - vor) * 11) * Math.cos((q - vor) * 24); o.hi = 1; });
    st.after(vor, () => { const [x, y] = z.at(z.size * .55), b = z.at(0)[1]; leise(); treffe(z, 0); fx.treffer(st, z, { big: true, power: 1.7, krit: true, pal, winkel: 1.35 }); fx.bluten(st, z, 1.5, 1, 1.2); st.slash(z, true, pal, 1); N.druck(st, x, b, 620, 1); N.splitter(st, x, b - 8, b, 22, { stoff: 'stein', kraft: 1, r: [4, 13] }); licht(x, y, 1100, 2, .9); st.halt(.11); st.stoss(.06, x, y); st.shake(16); });
    return;
  }
  st.act(a, vor, .35, .35);
  if (ganz) { const tx = (id === 'priesterin' ? -2.9 : id === 'kroete' ? -2.4 : -2.9) - a.x, ty = -1.2 - a.y; st.mod(a, dauer + .2, (_, q, o) => { const u = q < vor ? stufe(0, vor * .85, q) : stufe(vor + .45, dauer + .2, q), k = q < vor ? u : 1 - u; o.x += tx * k; o.y += ty * k; if (!a.float) o.z += (id === 'priesterin' ? 0 : .8) * 4 * u * (1 - u); if (id === 'priesterin') o.z += .55 * k; o.hi = id === 'wolf' ? .55 : 1; }); }
  const nun = (): P => herz(a);
  if (id === 'egel') {
    // Alle Wunden brechen auf, das Blut fliegt in seinen Bauch
    ziele.forEach((z, k) => st.after(vor + .06 * k, () => { leise(); fx.platzen(st, z); fx.bluten(st, z, 1.1, -1, 1.3); treffe(z, k); const [x, y] = z.at(z.size * .5); st.stream([x, y], nun, RED, 22, .5); st.stream([x, y - 30], nun, RED, 14, .6, .08); }));
    st.after(vor, () => { const [x, y] = nun(); licht(x, y, 900, 1.5, 1); st.shake(9); }); st.after(vor + .6, () => { const [x, y] = nun(); N.spritzer(st, x, y, { r: 110, farbe: [.5, .01, .03], glanz: 1 }); st.licht(x, y, 520, farbe, 1.4, .5); });
  } else if (id === 'priesterin') {
    // Ihr Schirm zieht das Gewitter an, dann schlägt es überall ein
    st.run(vor, (q, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 130 * p, farbe, 1.2 * p, .8); st.r.lights.push({ x, y, r: 700 * p, s: 1.3 * p, c: farbe }); void q; });
    st.after(vor, () => { const [x, y] = nun(); st.arc(() => nun(), ziele, .05, .35); if (st.darfBlitzen()) st.flash(x, y, 240, farbe, 1.2, .35, 1.4); st.shake(14); });
    ziele.forEach((z, k) => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; blitz.entladung(st, x, y, b, vor + .05 + .05 * k, ICE, k % 2 ? 'boden' : blitz.naechste(), k ? 1.1 : 1.5); st.after(vor + .05 + .05 * k, () => { treffe(z, k); fx.funkenschlag(st, z, 0); N.rauch(st, x, b - 20, { r: 70, n: 3, weit: 60, al: .5, farbe: [.40, .46, .60], steig: 60, dur: 1.4 }); if (!k) licht(x, y, 1300, 2, .7); }); });
  } else if (id === 'kroete') {
    // Reißt das Maul auf und saugt den Dunst des Felds ein
    st.after(vor * .5, () => { for (let i = 0; i < 5; i++) { const w = -.5 + i * .25; st.stream([nun()[0] + 420 * Math.cos(w), nun()[1] + 60 + 260 * Math.sin(w)], () => herz(a, 2), pal, 9, .5, .05 * i); } });
    st.run(dauer - .2, (q) => { const [x, y] = herz(a, 2), k = stufe(vor * .6, vor, q) * (1 - stufe(dauer - .5, dauer - .2, q)); N.kegel(st, x, y, x + 520, y + 30, 330, farbe, .55 * k, .2); });
    st.after(vor, () => { const [x, y] = herz(a, 2), b = a.at(0)[1]; licht(x, y, 1000, 1.7, 1); N.druck(st, x, b, 520, .8); N.splitter(st, x, b - 8, b, 16, { stoff: 'stein', kraft: .8, r: [4, 12] }); st.shake(12); });
  } else if (id === 'irrlicht') {
    // Die Flamme sprengt das Glas und springt auf den Helden über
    st.after(vor, () => { const [x, y] = nun(); if (st.darfBlitzen()) st.flash(x, y, 260, farbe, 1.2, .4, 1.4); N.funken(st, x, y, 26, { pal, k: .9 }); st.stream([x, y], () => st.hero.at(1.6), pal, 26, .45); licht(x, y, 1100, 1.8, 1); st.shake(8); st.after(.42, () => { const [u, v] = st.hero.at(1.5); st.licht(u, v, 620, farbe, 1.5, .6); N.glut(st, u, v, 18, { pal, weit: 60, steig: 110, dur: 1.2 }); }); });
    st.run(dauer - .15, q => { const [x, y] = nun(), k = stufe(vor * .8, vor, q) * (1 - stufe(dauer - .5, dauer - .15, q)); if (k > .02 && !F?.raum) N.feuer(st, x, y + 40, 250 * k, { breite: 74 * k, pal, amp: .9 * k, saat: .37 }); });
  } else if (id === 'kraehe') {
    // Ein Schwarm Krähen stürzt aus dem Himmel über ihr auf jeden Gegner, wo er einschlägt, steht giftiger Dunst
    st.run(vor, (_, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 150 * p, farbe, 1.1 * p, .8); st.r.lights.push({ x, y, r: 760 * p, s: 1.2 * p, c: farbe }); });
    const voegel = ganz ? ziele.flatMap((z, k) => Array.from({ length: Math.max(2, Math.ceil(9 / ziele.length)) }, (_, i) => ({ z, los: vor - .5 + .05 * k + .045 * i, hoch: 190 + 70 * ((i * 7 + k * 3) % 5), seit: -90 + 45 * ((i * 3 + k) % 5), s: .44 + .07 * (i % 3), n: i * 1.7 }))) : [];
    st.run(dauer + .4, q => { for (const v of voegel) { const u = (q - v.los) / .55; if (u < 0 || u > 1.9) continue; const [hx, hy] = nun(), [zx, zy] = v.z.at(v.z.size * .55), w = Math.min(u, 1), r = Math.max(0, u - 1), x = hx + (zx - hx) * w + v.seit * Math.sin(3.14 * w) + 620 * r, y = hy + (zy - hy) * w * w - v.hoch * Math.sin(3.14 * w) - 520 * r * (1 + r); st.world.flug.push({ x, y, s: v.s * (1 + .25 * w), n: 2 + Math.floor(st.t * 15 + v.n) % 4 }); } });
    st.after(vor, () => { const [x, y] = nun(); licht(x, y, 1000, 1.6, 1); st.shake(8); });
    ziele.forEach((z, k) => st.after(vor + .05 + .07 * k, () => { leise(); treffe(z, k); fx.vergiften(st, z); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; N.splitter(st, x, y, b, 8, { stoff: 'fetzen', farbe: [[.02, .02, .03], [.16, .13, .22]], r: [4, 11], kraft: .7 }); N.rauch(st, x, b - 30, { r: 80, n: 4, weit: 60, al: .55, farbe: [.42, .20, .62], steig: 40, dur: 1.7 }); st.r.arena.qualm('gas', x, b - 30, 120, .5); if (k < 3) st.licht(x, y, 620, farbe, 1.3, .8); }));
  } else if (id === 'knochen') {
    // Das Schwert fängt Feuer, dann rennt er mitten durch alle hindurch und ist wieder zurück
    const weit = Math.max(...ziele.map(z => z.x), a.x + 3) - .1 - a.x, tief = ziele.reduce((s_, z) => s_ + z.y, 0) / Math.max(1, ziele.length) - a.y;
    st.mod(a, dauer + .2, (_, q, o) => { const v = (q - vor + .10) / .30, k = v < 0 ? 0 : v < 1 ? v : 1 - stufe(vor + .42, dauer + .15, q); o.x += (weit + 1.4) * k * (ganz ? 1 : 0) + (ganz ? 0 : weit * k); o.y += (tief + 1.2) * k; o.hi = 1; if (v > 1 && k > 0) o.z += .9 * 4 * k * (1 - k); });
    st.run(vor + .3, (q, p) => { const [x, y] = vonAct(a).ort /* wo er gerade wirklich steht, mitten im Lauf */; if (q > vor * .35) N.feuer(st, x + 26, y - 175, 190 * Math.min(1, p * 1.6), { breite: 58, pal, amp: .7, saat: .61, neigung: q > vor - .1 && q < vor + .2 ? -.5 : 0 }); });
    ziele.forEach((z, k) => st.after(vor + .05 + .05 * k, () => { leise(); treffe(z, k); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; if (!k) st.slash(z, true, pal, 0); N.funken(st, x, y, 16, { pal, boden: b, winkel: [-1.1, .3] }); N.glut(st, x, y, 9, { pal, weit: 60, steig: 90, dur: 1.2 }); if (!k) { licht(x, y, 1250, 2, .9); st.stoss(.05, x, y); st.halt(.08); } }));
    st.after(vor, () => st.shake(14));
  } else if (id === 'ranke') {
    // Sie krallt sich in die Erde, die Wurzeln laufen unter dem Feld hindurch und brechen bei jedem Gegner heraus
    st.after(vor * .45, () => { for (const z of ziele) wurzeln(st, a, z, vor * .55); });
    st.after(vor, () => { vonAct(a).hecke = ziele.map((z, k) => { const [x, y] = z.at(0); return { x: x - 6, y: y + 5, k: Math.min(1.25, .42 + z.size * .16) * (k % 2 ? .94 : 1), t0: st.t + .03 * k }; }); const [x, y] = nun(); licht(x, y, 900, 1.3, 1); st.shake(13); });
    ziele.forEach((z, k) => st.after(vor + .03 * k, () => { leise(); treffe(z, k); const [x, b] = z.at(0); N.splitter(st, x, b - 10, b, 12, { stoff: 'holz', kraft: .9, r: [4, 13] }); N.splitter(st, x, b - 8, b, 8, { stoff: 'stein', kraft: .8, r: [4, 11] }); N.staub(st, x, b, { r: 170, al: .7, dur: 1.1 }); if (k < 3) st.licht(x, b - 60, 620, farbe, 1.3, 1); }));
  } else {
    // Wolfswelpe: heult, und alle hören es
    st.after(vor, () => { const [x, y] = ganz ? w2s(-2.6, -1.2, a.size) : a.at(a.size); st.ring(x, y, 30, 620, farbe, .8, .8, .8); st.ring(x, y, 30, 460, farbe, .8, .8, .6, .16); st.welle(x, y, 760, 14, .7); licht(x, y, 1000, 1.6, 1); const [u, v] = F ? herz(a) : [x + 26, y + 6]; N.rauch(st, u + 26, v - 34, { r: 40, n: 4, weit: 26, al: .55, farbe: [.70, .78, .92], steig: 50, zieht: 70, dur: 1.5, sanft: true }); st.shake(7); });
  }
}
/** Wurzeln laufen unter der Erde von `a` zu `z`: Der Boden bricht der Reihe nach auf. */
export function wurzeln(st: Stage, a: Actor, z: Actor, dauer: number): void {
  const [x0, y0] = a.at(0), [x1, y1] = z.at(0); for (let i = 1; i <= 6; i++) st.after(dauer * i / 6.5, () => { const u = i / 6.5, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + 9 * Math.sin(i * 2.6); N.staub(st, x, y, { r: 62, al: .55, dur: .7 }); N.splitter(st, x, y - 4, y, 3, { stoff: i % 2 ? 'stein' : 'holz', kraft: .45, r: [3, 8], liegt: .5 }); st.licht(x, y - 14, 260, [.36, .95, .20], .9, .3); });
}
