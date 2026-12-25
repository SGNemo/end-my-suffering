/** Haltungen der Bosse aus gezeichneten Posen (`bossblatt.ts`), nur Zahlen. `k1` bis `k4` sind die Kampfposen des Auftraggebers, `d2`, `d3` stammen aus dem Drehblatt, `r1` bis `r4` aus dem Reaktionsblatt. Nach links geht es zum Helden, deshalb lehnt ein negatives `lehn` nach vorn. */
import type { Blattpose } from './bossblatt.ts';
const satz = <K extends string>(o: Record<K, Blattpose>): Record<K, Blattpose> => o;

/** Gevatter Tod: k1 steht, k2 kommt mit der Glocke, k3 hält ein Licht in der Hand, k4 neigt das Haupt. */
export const TOD_P = satz({
  ruhe: { b: 'k1' }, neigt: { b: 'k1', lehn: -.03 }, zuck: { b: 'k1', lehn: .03 }, senkt: { b: 'k2', lehn: .02 }, loesch: { b: 'k2', lehn: -.05, dx: -6 }, ueber: { b: 'k3' }, drueckt: { b: 'k3', lehn: -.03, sy: .985 }, haelt: { b: 'k3' }, matt: { b: 'k4', lehn: -.02 }, loescht: { b: 'k4' },
});
/** Knusperhexe: k1 stützt sich auf die Zuckerstange, k2 zerbricht den Lebkuchen, k3 schlägt mit der Stange, k4 wird selbst zu Lebkuchen. */
export const HEXE_P = satz({
  ruhe: { b: 'k1' }, schaut: { b: 'd2' }, kichert: { b: 'k1', sy: .975 }, duckt: { b: 'k1', lehn: -.10, sy: .87, sx: 1.05 }, huscht: { b: 'd3', um: true, lehn: -.24, sy: .93 }, hakt: { b: 'k3', lehn: -.10, dx: -8 }, reisst: { b: 'k3', lehn: .14, rot: .05 }, zeig: { b: 'k3' },
  beschwoert: { b: 'k2', lehn: .05 }, hebt: { b: 'k2', lehn: .06, sy: 1.05, sx: .98 }, bricht: { b: 'k2', lehn: -.09, sy: .94, sx: 1.03 }, schlingt: { b: 'k2', lehn: -.04, sy: .96 }, wirft: { b: 'k3', lehn: -.06 },
  treff1: { b: 'k1', lehn: .20, rot: .06 }, treff2: { b: 'k1', lehn: .10, sy: .92 }, zuck: { b: 'k1', lehn: .08, sy: .95 }, matt: { b: 'k1', lehn: -.09, sy: .90 }, starr: { b: 'k4' },
});
/** Sie steht auf die Stange gestützt. Alle paar Sekunden kichert sie in sich hinein oder sieht zur Seite. */
export function hexeRuhe(t: number): Blattpose { const u = t % 11.3 - 8.2; return u > 0 && u < 1.2 ? Math.floor(u * 6) % 2 ? HEXE_P.kichert : HEXE_P.ruhe : u >= 1.2 && u < 2.9 ? HEXE_P.schaut : HEXE_P.ruhe; }
/** Zahnfee: k1 schwebt, k2 geht mit der Zange los, k3 greift nach dir, k4 ist zu Boden gerissen. `ohne`: Ihre Zange ist gerade als echter Gegenstand unterwegs. */
export const FEE_P = satz({
  ruhe: { b: 'k1' }, zaehlt: { b: 'k3', lehn: .02 }, spannt: { b: 'k3', rot: .05 }, stuerzt: { b: 'k2', rot: -.24 }, schnappt: { b: 'k2', rot: -.08, sx: 1.04 }, pack: { b: 'k2', lehn: -.05, ohne: 24 }, reisst: { b: 'k2', lehn: .16, rot: .06, ohne: 24 }, zieh: { b: 'k2', lehn: .08, ohne: 24 }, weg: { b: 'k3', lehn: .12, rot: .08 },
  treffA: { b: 'k3', lehn: .20, rot: .14 }, treffB: { b: 'k4' }, zuck: { b: 'k1', lehn: .08 }, matt: { b: 'k4' }, faellt: { b: 'k4' },
});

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
