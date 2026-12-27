/** Wie der Schlag eines Bosses einschlägt: Farbe von Licht, Funken und Strich, je Boss ein Eintrag, keine zwei gleich. Ohne Eintrag der gewöhnliche Treffer. */
import type { Pal } from '../stage.ts';

export interface Treffer {
  pal: Pal;
  /** Striche durchs Bild: Winkel, Versatz in Bildpunkten, Länge. Nur, was schneidet, sticht oder peitscht. */ striche?: [number, number, number][];
  /** Wie viel Blut (sonst 1). */ blut?: number;
  /** Funken (sonst 1). */ funken?: number;
  /** Nur die Figur zeigt den Treffer, sonst nichts. */ still?: boolean;
}
export const TREFFER: Partial<Record<string, Treffer>> = {
  gloeckner: { pal: [[.96, 1, .80], [.74, .80, .20], [.26, .28, .04]], blut: .7, funken: 1.5 },
  menschenfresser: { pal: [[1, .95, .86], [.86, .62, .38], [.24, .13, .06]], blut: .5, funken: .4 },
  koenigin: { pal: [[1, .96, .96], [1, .30, .34], [.55, .02, .08]], striche: [[-1.15, -34, 300], [-.75, 6, 380], [-1.45, 44, 240]], funken: .6 },
  faenger: { pal: [[.88, 1, .94], [.20, .92, .52], [.03, .40, .22]], blut: .4, funken: .7 },
  hexe: { pal: [[1, .90, .84], [.94, .42, .40], [.42, .12, .12]], blut: .5, funken: .5 },
  rumpel: { pal: [[1, .96, .78], [1, .74, .20], [.55, .30, .03]], striche: [[.07, 0, 460]], funken: 1.2 },
  sandmann: { pal: [[1, .97, .88], [.80, .72, .54], [.32, .27, .18]], blut: .25, funken: .3 },
  blaubart: { pal: [[.84, .92, 1], [.20, .36, .90], [.03, .06, .34]], striche: [[1.5708, 0, 420]], blut: .6, funken: .5 },
  // Fäden schnüren sich ein: lange, senkrechte Schnitte
  marionette: { pal: [[.94, 1, .97], [.30, .92, .68], [.03, .34, .26]], striche: [[1.45, -42, 420], [1.60, 6, 520], [1.70, 48, 380]], blut: .6, funken: .4 },
  ilsebill: { pal: [[.93, 1, .96], [.22, .92, .66], [.02, .24, .20]], striche: [[2.98, -34, 470], [3.12, 6, 380], [2.80, 40, 260]], blut: .8, funken: .5 },
  maus: { pal: [[1, .98, .88], [.92, .84, .50], [.26, .21, .10]], striche: [[2.80, 0, 420], [2.62, 24, 260]], blut: .8, funken: .9 },
  geist: { pal: [[.95, .90, 1], [.55, .30, 1], [.10, .03, .34]], striche: [[-2.75, -30, 330], [-2.55, 18, 250]], blut: .35, funken: .6 },
  teufel: { pal: [[1, .92, .70], [1, .30, .06], [.44, .03, .01]], striche: [[-1.5708, -46, 260], [-1.5708, 0, 380], [-1.5708, 46, 260]], blut: .7, funken: 1.4 },
  // Eisen auf Eisen: rostrot, viele Funken vom Reif, dazu die Spur des Rads quer über den Körper
  heinrich: { pal: [[1, .90, .78], [.94, .24, .10], [.36, .03, .02]], blut: .9, funken: 2 },
  taenzerin: { pal: [[1, .93, .90], [1, .10, .10], [.40, .0, .03]], striche: [[-.95, -30, 340], [-.72, 12, 460], [-.50, 50, 300]], blut: 1.0, funken: .8 },
  // Zwei Schnitte über Kreuz: einer weiß und haarfein, einer rot und breit
  schwestern: { pal: [[1, .93, .96], [1, .24, .46], [.44, .03, .14]], striche: [[-.12, -16, 420], [-2.3, 10, 360]], blut: 1.1, funken: .5 },
  froschkoenig: { pal: [[1, .96, .78], [1, .74, .22], [.10, .30, .08]], striche: [[-1.5, 0, 250], [-.4, 10, 170], [-2.7, 10, 170]], blut: .7, funken: 1.3 },
  kater: { pal: [[1, .96, .82], [1, .66, .16], [.44, .20, .02]], striche: [[-1.48, -66, 300], [-1.52, -22, 340], [-1.58, 22, 340], [-1.55, 66, 300]], blut: .8, funken: 1.1 },
  hans: { pal: [[1, .90, .70], [1, .50, .14], [.42, .12, .02]], blut: .9, funken: .8 },
  frost: { pal: [[.94, .99, 1], [.34, .74, 1], [.05, .18, .42]], blut: .3, funken: .5 },
  // Kaltes Wasser und Eisen: ein langer Riss, wo der Haken durchzieht
  machandel: { pal: [[1, .96, .84], [1, .58, .24], [.34, .10, .03]], striche: [[.5, -12, 380], [.62, 16, 300]], blut: 1.0, funken: .7 },
  einhorn: { pal: [[1, .97, .96], [1, .70, .76], [.34, .10, .16]], striche: [[-.12, 0, 520]], blut: 1.1, funken: .5 },
  nixe: { pal: [[.90, 1, .97], [.12, .78, .74], [.01, .20, .24]], striche: [[.32, 0, 420]], blut: .8, funken: .7 },
  tod: { pal: [[1, 1, 1], [.7, .7, .7], [.2, .2, .2]], still: true },
  fee: { pal: [[1, .88, .84], [.78, .10, .20], [.30, .01, .06]], funken: 0, blut: 1.2 },
  zahnfee: { pal: [[1, .90, 1], [.96, .24, .78], [.40, .02, .34]], blut: .8, funken: .8 },
  altwolf: { pal: [[1, .86, .80], [.80, .12, .08], [.34, .01, .02]], striche: [[-.62, -38, 300], [-.55, 0, 360], [-.48, 38, 300]], blut: 1.6, funken: 0 },
  licht: { pal: [[.86, 1, 1], [.12, .82, .86], [.02, .30, .46]], blut: 0, funken: .6 },
};
