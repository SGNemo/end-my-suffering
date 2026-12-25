/** Haltungen der Bosse aus gezeichneten Posen (`bossblatt.ts`), nur Zahlen. `k1` bis `k4` sind die Kampfposen des Auftraggebers, `d2`, `d3` stammen aus dem Drehblatt, `r1` bis `r4` aus dem Reaktionsblatt. Nach links geht es zum Helden, deshalb lehnt ein negatives `lehn` nach vorn. */
import type { Blattpose } from './bossblatt.ts';
const satz = <K extends string>(o: Record<K, Blattpose>): Record<K, Blattpose> => o;

/** Der Lahme Wolf: k1 lauert mit angehobenem Lauf, k2 springt, k3 beißt, k4 heult, r1 getroffen, r2 rasend mit offener Naht (ersetzt k1, solange sie offen ist), r3 leckt den Verband, r4 liegt. */
export const WOLF_P = satz({
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .985, sx: 1.004 }, senkt: { b: 'k1', lehn: -.03, sy: .965, sx: 1.01 }, geduckt: { b: 'k1', lehn: -.03, sy: .86, sx: 1.03 }, schleicht: { b: 'k1', lehn: -.06, sy: .93 }, schleicht2: { b: 'k1', lehn: .02, sy: .90, sx: 1.02 }, scharrt: { b: 'k1', lehn: -.05, sy: .95 }, scharrt2: { b: 'k1', lehn: .04, sy: .97 },
  stoesst: { b: 'k2', rot: .14, dy: -14 }, fliegt: { b: 'k2', dy: -10 }, holtAus: { b: 'k3', rot: .13, dy: -8 }, pranke: { b: 'k3', rot: -.05, sy: .93, sx: 1.02 }, knickt: { b: 'k1', lehn: -.06, sy: .84, sx: 1.03 }, hoppelt: { b: 'k1', rot: .05, sy: 1.02 },
  schnappt: { b: 'k3', lehn: -.10, sx: 1.03 }, packt: { b: 'k3', lehn: -.05, sy: .95 }, schuettelt: { b: 'k3', rot: .09, lehn: .05 }, schuettelt2: { b: 'k3', rot: -.05, lehn: -.06, sy: .95 }, reisst: { b: 'k3', rot: .12, lehn: .10 },
  treffA: { b: 'r1', lehn: .05, rot: .03 }, treffB: { b: 'r1', sy: .95 }, holtLuft: { b: 'r1', sy: .92 }, heult: { b: 'k4' }, heultB: { b: 'k4', rot: .03, sy: 1.015 }, leckt: { b: 'r3' }, leckt2: { b: 'r3', lehn: .015, sy: .988 }, kniet: { b: 'r1', lehn: -.06, sy: .82, sx: 1.03 }, liegt: { b: 'r4', sx: .97 }, ruht: { b: 'r4', sx: .97, sy: .975 },
});
/** Er belauert dich: steht lange still, atmet, senkt den Kopf. Mit offener Naht hechelt er. */
export function wolfRuhe(t: number, wild: boolean): Blattpose { if (wild) return Math.floor(t * 5) % 2 ? WOLF_P.atmet : WOLF_P.ruhe; const u = t % 5.8; return u < 2.4 ? WOLF_P.ruhe : u < 3.1 ? WOLF_P.atmet : u < 4.9 ? WOLF_P.senkt : WOLF_P.atmet; }

/** Blatt von Glöckner und Spiegelkönigin (`puppenspiel.ts`). `wisch`: schleift dieses Blatt in Schraffur hinter sich her, `bogen`: dazu zieht seine Handglocke eine Bahn. */
export type Blatt = Blattpose & { wisch?: string; bogen?: boolean };
/** Glöckner: k1 lauert, k2 holt aus, k3 schlägt von oben, k4 Glocke im Boden, r1 reißt an der Kette, r2 läutet am eigenen Helm, r3 getroffen, r4 kniet. */
export const GLOECKNER_P: Record<string, Blatt> = {
  ruhe: { b: 'k1' }, schnauft: { b: 'k1', lehn: -.03, sy: .975, sx: 1.01 }, wacht: { b: 'k2' }, bebt: { b: 'k2', lehn: -.03, sy: .97, sx: 1.01 },
  greift: { b: 'r1', lehn: .02, sy: 1.0 }, reisst: { b: 'r1', lehn: -.05, sy: .90, sx: 1.04, wisch: 'greift' }, zerrt: { b: 'r1', lehn: .06, sy: .92, sx: 1.03 },
  laeutetA: { b: 'r2', lehn: .06, sy: 1.02 }, laeutetB: { b: 'r2', lehn: -.05, sy: .95, sx: 1.02, wisch: 'laeutetA' },
  duckt: { b: 'k2', sy: .90, sx: 1.04 }, sprung: { b: 'k3' }, saust: { b: 'k3', lehn: -.14, rot: -.10, sx: 1.03 }, sitzt: { b: 'k4', wisch: 'saust', bogen: true }, stemmt: { b: 'k4', lehn: .03, sy: .97 }, zurueck: { b: 'k2', lehn: .06 },
  treff1: { b: 'r3', lehn: .07, rot: .03 }, treff2: { b: 'r3', sy: .96 }, kniet: { b: 'r4', sy: 1.02 }, sackt: { b: 'r4', lehn: -.03, sy: .97 },
};
/** Spiegelkönigin: k1 steht, k2 sammelt Scherben, k3 wirft, k4 sticht zu, r1 hält dir den Spiegel vor, r2 getroffen, r3 schutzlos mit zerbrochener Krone, r4 kniet. */
export const KOENIGIN_P: Record<string, Blatt> = {
  steht: { b: 'k1' }, lauscht: { b: 'k1', lehn: -.015 }, sammelt: { b: 'k2' }, faecher: { b: 'k2', lehn: -.02, sy: 1.02 }, holt: { b: 'k3', lehn: .09, sx: .95 }, wirft: { b: 'k3', lehn: -.03, wisch: 'holt' }, peitscht: { b: 'k3', lehn: -.06, sx: 1.03, wisch: 'holt' }, nach: { b: 'k3', lehn: .01 },
  zueckt: { b: 'k4', lehn: .10, sx: .93 }, stoesst: { b: 'k4', lehn: -.05, sx: 1.04, wisch: 'zueckt' }, greift: { b: 'k4' }, spiegelt: { b: 'r1' }, haelt: { b: 'r1', lehn: -.03, sy: 1.01 },
  treff1: { b: 'r2', lehn: .06, rot: .03 }, treff2: { b: 'r2', sy: .985 }, matt: { b: 'r3' }, bangt: { b: 'r3', lehn: .012, sy: .99 }, endet: { b: 'r4' },
};
