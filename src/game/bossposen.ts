/** Haltungen der Bosse aus gezeichneten Posen (`bossblatt.ts`), nur Zahlen. `k1` bis `k4` sind die Kampfposen des Auftraggebers, `d2`, `d3` stammen aus dem Drehblatt, `r1` bis `r4` aus dem Reaktionsblatt, `s1` (Ruhe) und `s2` (Hieb) aus dem großen Seitenblatt, `a1` bis `a4` aus dem Haltungsblatt (meist: holt aus, zweiter Angriff, getroffen); `s` und `a` gelten vor allen anderen. Nach links geht es zum Helden, deshalb lehnt ein negatives `lehn` nach vorn. */
import type { Blattpose } from './bossblatt.ts';
const satz = <K extends string>(o: Record<K, Blattpose>): Record<K, Blattpose> => o;

/** Gevatter Tod: k1 steht, k2 kommt mit der Glocke, k3 hält ein Licht in der Hand, k4 neigt das Haupt, r1 getroffen, r2 taumelt, r3 kniet, r4 hebt den Stab mit der Glocke. */
export const TOD_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.02 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, neigt: { b: 's1', lehn: -.03 }, zuck: { b: 's1', lehn: .03 }, senkt: { b: 'a1' }, loesch: { b: 'a2', lehn: -.03, dx: -6 }, ueber: { b: 'k3' }, drueckt: { b: 'k3', lehn: -.03, sy: .985 }, haelt: { b: 'k3' }, loescht: { b: 'k4' },
  treff1: { b: 'a3', lehn: .03 }, treff2: { b: 'a3' }, taumelt: { b: 'r2', lehn: .03, sy: .985 }, matt: { b: 'r2' }, laeutet: { b: 'r4' }, gebietet: { b: 'r4', lehn: -.03, sy: 1.01 }, kniet: { b: 'r3' },
  schwingt: { b: 's2', lehn: -.03 },
});
/** Knusperhexe: k1 stützt sich auf die Zuckerstange, k2 zerbricht den Lebkuchen, k3 schlägt mit der Stange, k4 wird selbst zu Lebkuchen, r1 getroffen, r2 taumelt, r3 bricht als Lebkuchen in die Knie, r4 breitet die Arme aus. */
export const HEXE_P = satz({
  l1: { b: 'l1', lehn: -.03 }, l1b: { b: 'l1', lehn: .05, sy: .965, sx: 1.01 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, schaut: { b: 's1', dreh: 9, lehn: .025 }, kichert: { b: 's1', sy: .975 }, duckt: { b: 'a2', sy: .94, sx: 1.03, dx: 8 }, huscht: { b: 'a2', lehn: -.10 }, hakt: { b: 'a1', lehn: -.03 }, reisst: { b: 's2', lehn: -.05 }, zeig: { b: 's2' },
  beschwoert: { b: 'k2', lehn: .05 }, hebt: { b: 'k2', lehn: .06, sy: 1.05, sx: .98 }, bricht: { b: 'k2', lehn: -.09, sy: .94, sx: 1.03 }, schlingt: { b: 'k2', lehn: -.04, sy: .96 }, wirft: { b: 's2', lehn: -.06 },
  treff1: { b: 'a3', lehn: .05, rot: .03 }, treff2: { b: 'a3', sy: .97 }, zuck: { b: 'a3' }, matt: { b: 'r2' }, wankt: { b: 'r2', lehn: .05, rot: .02 }, starr: { b: 'k4' }, kniet: { b: 'r3' }, ruft: { b: 'r4', sy: 1.02 }, jubelt: { b: 'r4', lehn: .03, sy: .985 },
});
/** Blatt _ruhe: Alle 19 s droht ein Boss kurz (t2), später steht er ein paar Atemzüge in seiner zweiten Ruhe (t1). Sonst gilt `sonst`, seine bisherige Ruhe. */
export function mitRuhe(t: number, P: { t1: Blattpose; t1b: Blattpose; t2: Blattpose; t2b: Blattpose }, sonst: Blattpose): Blattpose { const u = t % 19; return u > 5.6 && u < 7.2 ? Math.floor(u * 1.9) % 2 ? P.t2 : P.t2b : u > 12.2 && u < 16.2 ? Math.floor(t * .9) % 2 ? P.t1b : P.t1 : sonst; }
/** Sie steht auf die Stange gestützt. Alle paar Sekunden kichert sie in sich hinein oder sieht zur Seite. */
export function hexeRuhe(t: number): Blattpose { const u = t % 11.3 - 8.2; return u > 0 && u < 1.2 ? Math.floor(u * 6) % 2 ? HEXE_P.kichert : HEXE_P.ruhe : u >= 1.2 && u < 2.9 ? HEXE_P.schaut : HEXE_P.ruhe; }
/** Zahnfee: k1 schwebt, k2 geht mit der Zange los, k3 greift nach dir, k4 ist zu Boden gerissen, r1 getroffen, r2 taumelt mit geschlossenen Flügeln, r3 kauert am Boden, r4 stößt die Zange vor. `ohne`: Ihre Zange ist gerade als echter Gegenstand unterwegs. */
export const FEE_P = satz({
  l1: { b: 'l1' }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, zaehlt: { b: 'k3', lehn: .02 }, spannt: { b: 'a1' }, stuerzt: { b: 's2', rot: -.20, lehn: -.06 }, schnappt: { b: 's2', rot: -.14, lehn: -.08 }, droht: { b: 's2' }, pack: { b: 'k2', lehn: -.05, ohne: 24 }, reisst: { b: 'k2', lehn: .16, rot: .06, ohne: 24 }, zieh: { b: 'k2', lehn: .08, ohne: 24 }, weg: { b: 'k3', lehn: .12, rot: .08 },
  treffA: { b: 'a2', lehn: .03 }, treffB: { b: 'a2', sy: .985 }, zuck: { b: 'a2' }, matt: { b: 'r2' }, faellt: { b: 'k4' }, kauert: { b: 'r3' },
});

/** Der Lahme Wolf: k1 lauert mit angehobenem Lauf, k2 springt, k3 beißt, k4 heult, r1 getroffen, r2 rasend mit offener Naht (ersetzt k1, solange sie offen ist), r3 leckt den Verband, r4 liegt. */
export const WOLF_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: .03, sy: .96, sx: 1.015 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .985, sx: 1.004 }, senkt: { b: 'a1' }, geduckt: { b: 'a1', sy: .93, sx: 1.02 }, schleicht: { b: 'a3', lehn: -.02 }, schleicht2: { b: 'a3', lehn: .02, sy: .95, sx: 1.02 }, scharrt: { b: 'k1', lehn: -.05, sy: .95 }, scharrt2: { b: 'k1', lehn: .04, sy: .97 },
  stoesst: { b: 'k2', rot: .14, dy: -14 }, fliegt: { b: 'a2', dy: -10 }, holtAus: { b: 'k3', rot: .13, dy: -8 }, pranke: { b: 'k3', rot: -.05, sy: .93, sx: 1.02 }, knickt: { b: 'k1', lehn: -.06, sy: .84, sx: 1.03 }, hoppelt: { b: 'a3', rot: .04, sy: 1.02 },
  schnappt: { b: 'k3', lehn: -.10, sx: 1.03 }, packt: { b: 'k3', lehn: -.05, sy: .95 }, schuettelt: { b: 'k3', rot: .09, lehn: .05 }, schuettelt2: { b: 'k3', rot: -.05, lehn: -.06, sy: .95 }, reisst: { b: 'k3', rot: .12, lehn: .10 },
  treffA: { b: 'a4', lehn: .05, rot: .03 }, treffB: { b: 'a4', sy: .96 }, holtLuft: { b: 'r1', sy: .92 }, heult: { b: 'k4' }, heultB: { b: 'k4', rot: .03, sy: 1.015 }, leckt: { b: 'r3' }, leckt2: { b: 'r3', lehn: .015, sy: .988 }, kniet: { b: 'r1', lehn: -.06, sy: .82, sx: 1.03 }, liegt: { b: 'r4', sx: .97 }, ruht: { b: 'r4', sx: .97, sy: .975 },
  mond: { b: 'm1' }, mond2: { b: 'm1', rot: .025, sy: 1.012 }, rast: { b: 'm2', dy: -8 }, // Blatt _moment
});
/** Er belauert dich: steht lange still, atmet, senkt den Kopf. Mit offener Naht hechelt er. */
export function wolfRuhe(t: number, wild: boolean): Blattpose { if (wild) return Math.floor(t * 5) % 2 ? WOLF_P.atmet : WOLF_P.ruhe; const u = t % 5.8; return u < 2.4 ? WOLF_P.ruhe : u < 3.1 ? WOLF_P.atmet : u < 4.9 ? WOLF_P.senkt : WOLF_P.atmet; }

/** Blatt von Glöckner und Spiegelkönigin (`puppenspiel.ts`). `wisch`: schleift dieses Blatt in Schraffur hinter sich her, `bogen`: dazu zieht seine Handglocke eine Bahn. */
export type Blatt = Blattpose & { wisch?: string; bogen?: boolean };
/** Glöckner: k1 lauert, k2 holt aus, k3 schlägt von oben, k4 Glocke im Boden, r1 reißt an der Kette, r2 läutet am eigenen Helm, r3 getroffen, r4 kniet. */
export const GLOECKNER_P: Record<string, Blatt> = {
  l1: { b: 'l1' }, l2: { b: 'l2', wisch: 'zerrt' }, // Blatt _ablauf
  ruhe: { b: 's1' }, schnauft: { b: 's1', lehn: -.03, sy: .975, sx: 1.01 }, wacht: { b: 's2' }, bebt: { b: 's2', lehn: -.03, sy: .97, sx: 1.01 },
  greift: { b: 'r1', lehn: .02, sy: 1.0 }, reisst: { b: 'r1', lehn: -.05, sy: .90, sx: 1.04, wisch: 'greift' }, zerrt: { b: 'r1', lehn: .06, sy: .92, sx: 1.03 },
  laeutetA: { b: 'r2', lehn: .06, sy: 1.02 }, laeutetB: { b: 'r2', lehn: -.05, sy: .95, sx: 1.02, wisch: 'laeutetA' },
  duckt: { b: 'k2', sy: .90, sx: 1.04 }, sprung: { b: 'a1' }, saust: { b: 's2', lehn: -.10, rot: -.10, sx: 1.03 }, sitzt: { b: 'a2', wisch: 'saust', bogen: true }, stemmt: { b: 'a2', lehn: .02, sy: .975 }, zurueck: { b: 'k2', lehn: .06 },
  treff1: { b: 'a3', lehn: .05, rot: .03 }, treff2: { b: 'a3', sy: .97 }, kniet: { b: 'r4', sy: 1.02 }, sackt: { b: 'r4', lehn: -.03, sy: .97 },
};
/** Spiegelkönigin: k1 steht, k2 sammelt Scherben, k3 wirft, k4 sticht zu, r1 hält dir den Spiegel vor, r2 getroffen, r3 schutzlos mit zerbrochener Krone, r4 kniet. */
export const KOENIGIN_P: Record<string, Blatt> = {
  l1: { b: 'l1' }, l2: { b: 'l2' }, // Blatt _ablauf
  steht: { b: 'a1' }, lauscht: { b: 'a1', lehn: -.015 }, sammelt: { b: 'k2' }, faecher: { b: 'k2', lehn: -.02, sy: 1.02 }, holt: { b: 'k3', lehn: .09, sx: .95 }, wirft: { b: 'k3', lehn: -.03, wisch: 'holt' }, peitscht: { b: 'k3', lehn: -.06, sx: 1.03, wisch: 'holt' }, nach: { b: 'k3', lehn: .01 },
  zueckt: { b: 'a2', lehn: .04 }, stoesst: { b: 'a3', lehn: -.04, sx: 1.03, wisch: 'zueckt' }, greift: { b: 'a3' }, spiegelt: { b: 'r1' }, haelt: { b: 'r1', lehn: -.03, sy: 1.01 },
  treff1: { b: 'r2', lehn: .06, rot: .03 }, treff2: { b: 'r2', sy: .985 }, matt: { b: 'r3' }, bangt: { b: 'r3', lehn: .012, sy: .99 }, endet: { b: 'r4' },
  haeltvor: { b: 'm1' }, haeltvor2: { b: 'm1', lehn: -.03, sy: 1.01 }, tobt: { b: 'm2' }, tobt2: { b: 'm2', lehn: -.03, sy: 1.02 }, // Blatt _moment
};

/** Rattenfänger: k1 spielt, k2 dreht sich im Tanz, k3 stößt mit der Flöte zu, k4 verbeugt sich ohne Hut, r1 getroffen, r2 hält sich die Ohren zu, r3 wütend, r4 lockt mit dem Finger. Die Pirouette besteht aus gespiegelten und schmaleren Fassungen von k2. */
export const FAENGER_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: .06, rot: .05 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, atmet: { b: 's1', sy: .988, sx: 1.004 }, spiel: { b: 'a1' }, wiegt: { b: 'a1', lehn: -.05, sy: .985 }, wiegt2: { b: 'a1', lehn: .05, sy: .985 }, zeig: { b: 's2' }, lauert: { b: 'r3' }, zuck: { b: 'a3' }, matt: { b: 'r2' },
  dreh1: { b: 'k2', lehn: -.03 }, dreh2: { b: 'k2', um: true, sx: .72, sy: 1.02 }, dreh3: { b: 'k2', um: true, lehn: .04 }, takt: { b: 's2', lehn: -.03 }, kreuzt: { b: 'a2', lehn: .05, sy: .98 }, gleitet: { b: 'k2', lehn: -.20, sy: .93, sx: 1.03 }, stich: { b: 's2', lehn: -.10, sy: .95, sx: 1.05, dx: -10 }, aus: { b: 'k2', lehn: .05 },
  treff1: { b: 'a3', lehn: .04, rot: .03 }, treff2: { b: 'a3', sy: .97 }, wankt: { b: 'r2', lehn: .04 }, weit: { b: 'r4', sy: 1.02 }, verbeugt: { b: 'k4' },
  lockt: { b: 'a2' },
});
/** Er spielt, dazwischen lockt er mit dem Finger, alle paar Sekunden eine halbe Drehung. */
export function faengerRuhe(t: number): Blattpose { const u = t % 12.4, P = FAENGER_P; return u > 11.2 ? [P.dreh1, P.dreh2, P.dreh3, P.dreh2][Math.floor((u - 11.2) / .3)] ?? P.dreh1 : u > 6 && u < 8.6 ? P.lockt : Math.floor(t * .9) % 2 ? P.atmet : P.ruhe; }

/** Väterchen Frost: k1 ruht auf der Laterne, k2 stößt sie vor, a1 hebt den Stab über den Kopf, a2 setzt ihn auf und streckt die Hand aus, r1 getroffen, r2 kniet mit zerbrochener Krone. */
export const FROST_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.03, sy: .985 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  steht: { b: 'k1' }, horcht: { b: 'k1', kopf: -7, dreh: -5 }, neigt: { b: 'k1', kopf: 4, lehn: -.014, sy: .992 }, lauert: { b: 'k2', lehn: .02, sy: .99 }, hebt: { b: 'a1', lehn: .02, sy: 1.01 }, stoesst: { b: 'a2', sy: .97, lehn: -.03, dreh: -5 }, haelt: { b: 'a2' }, greift: { b: 'a2', lehn: -.03, dreh: -8, sy: 1.01 }, holt: { b: 'k2', lehn: .06, dreh: 6 }, haucht: { b: 'k2', lehn: -.05, dreh: -8 }, wirft: { b: 'k2', lehn: -.07, dreh: -12, sy: .985 },
  treff1: { b: 'r1', lehn: .05, rot: .02 }, treff2: { b: 'r1', lehn: .01, sy: .985 }, matt: { b: 'r2' }, sinkt: { b: 'r2', sy: .975, lehn: -.02, kopf: 5 },
  leuchtet: { b: 'm1' }, leuchtet2: { b: 'm1', lehn: -.04, dreh: -6 }, schultert: { b: 'm2' }, holtweit: { b: 'm2', lehn: .05, sy: 1.015 }, // Blatt _moment
});
/** Nixe: k1 steht, das Kleid zerfließt zur Pfütze, der Haken hängt; k2 wirft, der Arm weit nach vorn; a1 schwingt die Kette über dem Kopf; a2 zieht mit beiden Händen; r1 getroffen; r2 sitzt im Trockenen. An `hand` von k2 und a2 beginnt die echte Kette. */
export const NIXE_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.05 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, wiegt: { b: 'k1', dreh: -7, lehn: -.008 }, schaut: { b: 'k1', kopf: -9, dreh: -3 }, neigt: { b: 'k1', kopf: 5, kipp: 3 },
  schwingt: { b: 'a1' }, holt: { b: 'a1', lehn: .05, dreh: 5 }, wirft: { b: 'k2', lehn: -.05, dreh: -8, sy: .985 }, streckt: { b: 'k2', lehn: -.02 }, hebt: { b: 'k2', lehn: .04, sy: 1.02 },
  haelt: { b: 'a2' }, stemmt: { b: 'a2', lehn: .035, sy: .985 }, reisst: { b: 'a2', lehn: .10, rot: .03, sy: .965, dreh: 7 }, wankt: { b: 'a2', lehn: -.08, dreh: -10 }, gleitet: { b: 'a2', lehn: -.14, sy: .96, dreh: -14 },
  treff1: { b: 'r1', lehn: .03 }, treff2: { b: 'r1', sy: .98 }, faellt: { b: 'r1', lehn: -.12, sy: .95 },
  liegt: { b: 'r2' }, atmet: { b: 'r2', sy: 1.012 }, blickt: { b: 'r2', kopf: -8, dreh: -4 }, sinkt: { b: 'r2', sy: .93, lehn: -.04 },
  schleppt: { b: 'm1', um: true }, schleppt2: { b: 'm1', um: true, lehn: .06, sy: .97 }, ruftflut: { b: 'm2' }, ruftflut2: { b: 'm2', sy: 1.025, lehn: -.02 }, // Blatt _moment
});
/** Teufel: k1 steht mit dem Dreizack, eine Hand in der Tasche, k2 stößt zu, r1 taumelt getroffen, r2 kniet am Dreizack, a1 holt über der Schulter aus, a2 rammt den Dreizack in den Boden. */
export const TEUFEL_P = satz({ // k1 höchstens 6 Grad drehen, sonst knickt der Stab an der Hand
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.03, sy: .985 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1', dreh: -2 }, blickt: { b: 'k1', dreh: -4, lehn: -.012 }, mustert: { b: 'k1', dreh: -2, lehn: .012, kopf: -4 }, befiehlt: { b: 'k1', dreh: -4, lehn: -.02, sy: 1.012 }, zorn: { b: 'k1', lehn: -.045 }, wiegt: { b: 'k1', lehn: .06, dreh: -8, sy: .985 },
  holt: { b: 'a1', lehn: .02 }, spannt: { b: 'a1', lehn: .05, dreh: 5, sy: .985 }, rammt: { b: 'a2', sy: .965, sx: 1.012 }, haelt: { b: 'a2' }, setztan: { b: 'k2', lehn: .05, dreh: 8, sy: .97 }, sticht: { b: 'k2', lehn: -.03, dreh: -4 }, bohrt: { b: 'k2', lehn: -.045, dreh: -7, sy: .985 },
  treff1: { b: 'r1', lehn: .03 }, treff2: { b: 'r1', sy: .985 }, zuck: { b: 'r1', lehn: .02 }, matt: { b: 'r2' }, endet: { b: 'r2', lehn: -.03, sy: .97, kipp: 5 },
  entfacht: { b: 'm1' }, entfacht2: { b: 'm1', sy: .975, lehn: -.02 }, tobt: { b: 'm2' }, tobt2: { b: 'm2', sy: 1.02, lehn: -.03, kopf: -5 }, // Blatt _moment
});
/** Eiserner Heinrich: k1 steht, das Rad an der Seite, k2 schleudert es mit gestrecktem Arm (`ohne`: das Rad ist unterwegs), a1 holt weit nach hinten aus, a2 rammt mit dem Rad als Schild, r1 getroffen, die Hand am Herzen, r2 kniet neben dem Rad. */
export const HEINRICH_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.04, sy: .975 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .995 }, schaut: { b: 'k1', dreh: -8, lehn: -.010 }, senkt: { b: 'k1', dreh: 5, kopf: -6, sy: .994 }, tobt: { b: 'k1', dreh: -9, lehn: -.030 }, tobt2: { b: 'k1', dreh: -5, lehn: -.022, sy: .985 },
  spannt: { b: 'k1', lehn: .045, dreh: 6 }, holt: { b: 'a1', lehn: .02 }, holtweit: { b: 'a1', lehn: .065, rot: .03 }, schlaegt: { b: 'k2', lehn: -.05, dx: -8 }, wirft: { b: 'k2', lehn: -.035, ohne: 49 }, wartet: { b: 'k2', lehn: -.015, ohne: 49 }, faengt: { b: 'k1', lehn: .06, sy: .98 },
  duckt: { b: 'a2', lehn: .05, sy: .97 }, rammt: { b: 'a2', lehn: -.06 }, steht: { b: 'a2', lehn: -.02 },
  treff1: { b: 'r1', lehn: .035, rot: .015 }, treff2: { b: 'r1', sy: .985 }, zuck: { b: 'r1', lehn: .02 }, fasst: { b: 'r1', lehn: -.01 }, matt: { b: 'r2' }, matt2: { b: 'r2', sy: .985, lehn: -.012 }, sinkt: { b: 'r2', sy: .955, lehn: -.035 },
  entbloesst: { b: 'm1' }, entbloesst2: { b: 'm1', sy: 1.015, lehn: .02 }, stemmt: { b: 'm2' }, stemmt2: { b: 'm2', lehn: .05, sy: 1.015 }, // Blatt _moment
});
/** Blaubart: k1 ruht auf dem Schlüssel, k2 holt aus, k3 stößt und dreht, k4 kniet vor dem zerbrochenen Schlüssel, r1 getroffen, r2 hält den Schlüssel quer, r3 befiehlt mit ausgestrecktem Arm, r4 hängt gebeugt über dem Schlüssel. */
export const BLAUBART_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.04, sy: .985 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, schaut: { b: 's1', lehn: -.018 }, prueft: { b: 's1', dreh: -8 }, grollt: { b: 's1', lehn: -.02, dreh: -8 }, heb: { b: 's1', lehn: .05 }, hol: { b: 'a1', lehn: .03 }, stoss: { b: 'a2', lehn: -.05, dx: -8 }, dreht: { b: 'a2', lehn: -.03, rot: -.03 },
  schreitet: { b: 's2', lehn: -.05 }, packt: { b: 'r3', lehn: -.05 }, hebtan: { b: 'r3', sy: 1.02 }, oeffnet: { b: 'r3', lehn: .02, sy: 1.01 }, befiehlt: { b: 'r3' },
  treff1: { b: 'a3', lehn: .03 }, treff2: { b: 'a3', sy: .98 }, zuck: { b: 'a3' }, matt: { b: 'r4' }, sinkt: { b: 'r4', lehn: -.04, sy: .95 }, liegt: { b: 'k4' },
});

/** Geist im Glas: k1 schwebt mit hängenden Ketten, k2 stürzt greifend vor, r1 getroffen, r2 wird hochgerissen und läuft unten zu Rauch aus, a1 breitet die Arme aus, a2 reißt an den Ketten. Wie groß er ist, stellt `chef/geist.ts` ein. */
export const GEIST_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', sx: 1.05, sy: .97 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  schwebt: { b: 'k1' }, senkt: { b: 'k1', lehn: -.03, kipp: 5, kopf: 8 }, mustert: { b: 'k1', dreh: -12, kopf: -10 }, reckt: { b: 'k1', sy: 1.035, sx: .985, kopf: 6 },
  ballt: { b: 'r2', lehn: .06, dreh: -8 }, stuerzt: { b: 'k2', lehn: -.05, rot: -.05 }, durch: { b: 'k2', lehn: -.12, sx: 1.06, rot: -.10 }, haelt: { b: 'k2', dreh: -10 },
  breitet: { b: 'a1', dreh: -6 }, waechst: { b: 'a1', sy: 1.04, lehn: .02 }, thront: { b: 'a1' }, reisst: { b: 'a2', lehn: -.05 }, zerrt: { b: 'a2', lehn: .05, sy: .98 },
  treff1: { b: 'r1', lehn: .06, rot: .03 }, treff2: { b: 'r1', sy: .97 }, saugt: { b: 'r2' }, saugt2: { b: 'r2', sy: 1.10, sx: .93 }, greift: { b: 'r2', lehn: -.07 }, matt: { b: 'r1', kipp: 10, sy: .96 },
  faehrt: { b: 'm1' }, faehrt2: { b: 'm1', lehn: -.05, sx: 1.04 }, rast: { b: 'm2' }, rast2: { b: 'm2', lehn: -.04, sy: 1.03 }, // Blatt _moment
});

/** Mausekönig: k1 steht mit dem Säbel auf der Schulter, k2 sticht im Ausfallschritt zu, a1 befiehlt mit ausgestrecktem Säbel, a2 zieht den Säbel an sich, r1 getroffen, r2 auf den Knien, die Krone liegt vor ihm. */
export const MAUS_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: .05, sy: .97 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  steht: { b: 'k1' }, atmet: { b: 'k1', sy: .988, sx: 1.004 }, mustert: { b: 'k1', dreh: -10, kopf: -12 }, lauscht: { b: 'k1', dreh: 4, kopf: 12, lehn: .015 }, senkt: { b: 'k1', kipp: 5, kopf: -8, lehn: -.02 },
  holt: { b: 'a2', lehn: .05, dreh: 8, sy: .97 }, sticht: { b: 'k2', lehn: -.06, dx: -8 }, zieht: { b: 'k2', dreh: -6 }, lauert: { b: 'a2', dreh: -8 },
  befiehlt: { b: 'a1', dreh: -6 }, hetzt: { b: 'a1', lehn: -.05, sy: 1.02 }, thront: { b: 'a1', sy: 1.03, dreh: 4 },
  treff1: { b: 'r1', lehn: .05, rot: .03 }, treff2: { b: 'r1', sy: .97 }, wankt: { b: 'r1', lehn: .09, dreh: 6 },
  kniet: { b: 'r2' }, sucht: { b: 'r2', kopf: -9, lehn: -.02 }, zuckt: { b: 'r2', sy: .96, sx: 1.02 }, sinkt: { b: 'r2', sy: .93, kipp: 6, kopf: 6 }, greift: { b: 'r2', lehn: -.05, dx: -4 },
  kroent: { b: 'm1' }, kroent2: { b: 'm1', sy: 1.02, kopf: -5 }, bruellt: { b: 'm2' }, bruellt2: { b: 'm2', sy: 1.025, lehn: -.03 }, // Blatt _moment
});

/** Marionette: k1 hängt an den Fäden, k2 greift im Flug, a1 hängt rücklings durch, a2 dreht sich auf der Zehe, r1 getroffen mit abgerissenen Schnüren, r2 liegt zerbrochen da, ein Arm ab, ein Auge leer. Unterarme, Unterschenkel und in a1 der Kopf sind lose Glieder (`glied`): Sie baumeln von selbst, hier stehen nur die Winkel, in denen sie verdreht sind. */
export const MARIONETTE_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', rot: .06, lehn: .04 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', rot: .025, kopf: 4 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, kopf: -4 }, // Blatt _ruhe
  haengt: { b: 'k1', dreh: -8 }, schwankt: { b: 'k1', dreh: -15, lehn: .02 }, schaut: { b: 'k1', dreh: -6, kopf: -14 }, lauscht: { b: 'k1', dreh: 4, kopf: 12, glied: { u0: -.35, u1: .25 } }, dreht: { b: 'a2', dreh: -10 },
  lahm: { b: 'k1', rot: .09, dreh: -10, kopf: 10, glied: { u0: .5, u1: -.2, s0: .22, s1: .1 } }, lahm2: { b: 'k1', rot: .06, dreh: -15, kopf: -10, glied: { u0: .62, s0: .3, s1: -.12 } }, matt: { b: 'r1', dreh: -4 }, matt2: { b: 'r1', dreh: -10, kopf: 10, glied: { u0: -.3, u1: .35, s1: .2 } },
  hoch: { b: 'a2', sy: 1.04, dreh: -10 }, faellt: { b: 'k2', rot: -.42, dreh: -12 }, landet: { b: 'r1', sy: .86, sx: 1.03, dreh: -14, kipp: 3, glied: { s0: .3, s1: -.3 } }, holt: { b: 'a1' }, schwingt: { b: 'k2', dreh: -14 }, zieht: { b: 'k2', lehn: -.04, dreh: -6, glied: { u0: .35 } },
  treff1: { b: 'r1', dreh: 8, lehn: .08, glied: { u0: .5, u1: -.4, s0: .3 } }, treff2: { b: 'r1', dreh: 4, lehn: .03, kopf: 8, glied: { u0: -.3, u1: .45, s1: -.3 } }, zuckt: { b: 'r1', lehn: .05, glied: { u1: -.4 } },
  schlaff: { b: 'a1', glied: { kopf: -.25, u0: .2 } }, knickt: { b: 'r1', sy: .92, kipp: 8, glied: { u0: -.5, u1: .9, s0: .4, s1: -.4 } }, kniet: { b: 'r1', sy: .90, sx: 1.02, dy: 34, kipp: 3, glied: { u0: -.6, u1: 1.3, s0: .95, s1: -.95 } }, liegt: { b: 'r2', dreh: -3 }, haufen: { b: 'r2', glied: { u0: .12, s1: -.08 } },
  lose: { b: 'm1' }, lose2: { b: 'm1', rot: .05, dreh: -8 }, wuetet: { b: 'm2' }, wuetet2: { b: 'm2', lehn: -.04, sy: 1.02, dreh: -6 }, // Blatt _moment
});

/** Sandmann: k1 hockt mit dem Finger am Mund, k2 greift nach den Augen, k3 bläst Sand, k4 kniet unter dem zerrissenen Sack, r1 getroffen, r2 schaut gierig in den Sack, r3 taumelt, r4 steht hoch aufgerichtet. */
export const SAND_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.05, sy: .96 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, atmet: { b: 's1', sy: .985, sx: 1.006 }, lauer: { b: 's1', lehn: -.04, sy: .97 }, steht: { b: 'r4' }, hats: { b: 'k1', sy: .93, sx: 1.03 }, kichert: { b: 'r2' }, kichert2: { b: 'r2', sy: .975, sx: 1.01 }, kramt: { b: 'r2', lehn: -.04 }, blaest: { b: 'k3' }, greif: { b: 'a2', lehn: -.03 }, pflueckt: { b: 's2', lehn: -.10, dx: -10 },
  weitaus: { b: 'r2', lehn: .16, rot: .06 }, ueber: { b: 'r2', rot: -.16, sy: 1.05 }, wuchtet: { b: 'r2', lehn: -.20, sy: .86, sx: 1.07 },
  treff1: { b: 'a3', lehn: .05 }, treff2: { b: 'a3', sy: .97 }, zuck: { b: 'a3' }, matt: { b: 'r3' }, wankt: { b: 'r3', lehn: .05 }, sucht: { b: 'k4' }, hebt: { b: 'k4', lehn: -.03, sy: .985 },
  streut: { b: 'a1' },
});

/** Rumpelstilzchen: k1 spinnt, k2 peitscht mit dem Goldfaden, k3 stampft, k4 zerrt am Fuß, r1 getroffen, r2 lauert mit gespanntem Faden, r3 sitzt im eigenen Faden verheddert, r4 tanzt. */
export const RUMPEL_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', rot: -.07, sy: 1.03 }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 's1' }, tritt: { b: 's1', lehn: -.05, sy: .965 }, tritt2: { b: 's1', lehn: .04, sy: .985 }, spinn: { b: 'k1' }, spinn2: { b: 'k1', lehn: -.035, sy: .985 }, spinn3: { b: 'k1', lehn: .03 }, zieh: { b: 's2' }, holt: { b: 'a1', lehn: .05 }, peitscht: { b: 's2', lehn: -.08, dx: -8 },
  hockt: { b: 's1', sy: .80, sx: 1.06, lehn: -.05 }, springt: { b: 'a2', rot: -.05 }, stampft: { b: 'k3', lehn: -.08, sy: .95 }, tobt1: { b: 'k3', lehn: -.04 }, tobt2: { b: 'k3', um: true, lehn: .04 }, greift: { b: 's2', lehn: -.14, dx: -10 }, jubelt: { b: 'r4' }, tanzt: { b: 'r4', um: true },
  treff1: { b: 'a3', lehn: .05 }, treff2: { b: 'a3', sy: .94, sx: 1.02 }, zuck: { b: 'a3' }, matt: { b: 'r3' }, zerrt: { b: 'k4', lehn: .03, sy: .97 }, zerrt2: { b: 'k4', lehn: -.05, rot: .04, sy: 1.02 },
});
/** Steht nie still: wippt von einem Fuß auf den anderen. Alle paar Sekunden ein kurzes Tänzchen, jedes zweite Mal ein Wutanfall. */
export function rumpelRuhe(t: number): Blattpose { const P = RUMPEL_P, u = t % 8.9 - 7.5, i = Math.floor(u * 5) % 2; if (u > 0) return Math.floor(t / 8.9) % 2 ? i ? P.tobt1 : P.tobt2 : i ? P.jubelt : P.tanzt; return [P.ruhe, P.tritt, P.ruhe, P.tritt2][Math.floor(t * 2.6) % 4]!; }

/** Die Dreizehnte Fee, immer mit ihrem Stuhl: k1 hält den Teller, k2 reicht die Rose, k3 steht auf, k4 steht ohne Stuhl mit dem zerbrochenen Teller, r1 getroffen, r2 ruft die Dornen, r3 zusammengesunken, r4 verflucht. Nie `lehn`: Der Stuhl würde sich mitbiegen. */
export const DREIZEHN_P = satz({
  l1: { b: 'l1' }, l2: { b: 'l2' }, // Blatt _ablauf
  ruhe: { b: 'k1' }, spiegelt: { b: 'k2' }, stell: { b: 'k1' }, heb: { b: 'k2' }, kipp: { b: 'r4' }, schaut: { b: 'k1' }, offen: { b: 'r2' }, zu: { b: 'k2' }, zieht: { b: 'k2' }, ruft: { b: 'r2' }, fluch: { b: 'r4' }, zuck: { b: 'r1' }, treffA: { b: 'r1' }, matt: { b: 'r3' }, steht: { b: 'k3' }, bricht: { b: 'k4' },
  verflucht: { b: 'a1' }, wirft: { b: 'a2' }, // Blatt _angriff
});

/** Schwarzes Einhorn: k1 steht mit gehobenem Huf, k2 gestreckter Galopp, a2 Galopp mit gesenktem Horn, a1 bäumt sich auf, r1 wirft den Kopf hoch, r2 auf den Knien, das Horn waagerecht. Die Speere im Rücken malt `chef/einhorn.ts`. */
export const EINHORN_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', rot: .03, sy: 1.02 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: 1.010, sx: .996 }, schaut: { b: 'k1', kopf: -8, dreh: -4 }, schuettelt: { b: 'k1', kopf: 9, rot: .02 }, wittert: { b: 'r1', lehn: -.02 },
  scharrt: { b: 'k1', rot: -.07, sy: .97, kipp: 4 }, scharrt2: { b: 'k1', rot: -.03, sy: .985, kipp: 2, dx: 5 }, senkt: { b: 'a2', sx: .93, sy: .97, rot: -.05, dx: 14 },
  galopp: { b: 'k2', dy: -10 }, galopp2: { b: 'a2', dy: 2 }, sticht: { b: 'a2', rot: -.10, lehn: -.08, dreh: -6 }, stoesst: { b: 'a2', rot: .10, lehn: -.10, dy: -14 },
  baeumt: { b: 'a1' }, baeumt2: { b: 'a1', rot: .07, sy: 1.015 }, stampft: { b: 'a2', rot: -.13, sy: .94, sx: .97 }, landet: { b: 'k1', sy: .94, sx: 1.02 },
  steckt: { b: 'r2' }, zerrt: { b: 'r2', rot: -.07, sy: 1.03, dx: 9 }, zerrt2: { b: 'r2', rot: .045, sy: .97, dx: -2 }, reisst: { b: 'r1', rot: .10, dx: 16 },
  treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .985, rot: .02 }, wankt: { b: 'r1', rot: -.06, sy: .95 }, matt: { b: 'k1', sy: .93, kipp: 8, rot: -.03 }, matt2: { b: 'k1', sy: .92, kipp: 9, rot: -.025 }, liegt: { b: 'r2', sy: .97 },
  zielt: { b: 'm1' }, zielt2: { b: 'm1', sy: .975, dx: 6 }, rast: { b: 'm2' }, rast2: { b: 'm2', rot: -.04, dy: 3 }, // Blatt _moment
});
/** Ruhe des Einhorns: steht still und schwer, schüttelt ab und zu die Mähne, scharrt oder wittert. */
export function einhornRuhe(t: number): Blattpose { const u = t % 8.3, P = EINHORN_P; return mitRuhe(t, P, u > 2.4 && u < 3.3 ? P.schaut : u > 5.0 && u < 5.7 ? Math.floor(u * 7) % 2 ? P.schuettelt : P.ruhe : u > 6.9 && u < 7.7 ? P.scharrt : Math.floor(t * .9) % 2 ? P.atmet : P.ruhe); }

/** Hans mein Igel: k1 kauert sprungbereit (Ruhe), k2 springt mit ausgestreckten Krallen, a1 dreht sich ein und schleudert, a2 steht aufrecht und spielt den Dudelsack, r1 zurückgeworfen, r2 zusammengerollt am Boden, auch als rollende Kugel. */
export const HANS_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', rot: .05, sy: .96 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .982, sx: 1.008 }, wittert: { b: 'k1', kopf: -9, lehn: -.02 }, horcht: { b: 'k1', kopf: 10, dreh: 5, sy: 1.01 }, duckt: { b: 'k1', sy: .90, sx: 1.04, lehn: -.05, kipp: 5 }, landet: { b: 'k1', sy: .86, sx: 1.06, lehn: -.04 },
  springt: { b: 'k2', lehn: -.06, dreh: -6 }, reisst: { b: 'k2', rot: -.20, lehn: -.10, dreh: -14 }, zurueck: { b: 'k2', rot: .10, lehn: .06 },
  spannt: { b: 'a1', lehn: .05, dreh: 7 }, straeubt: { b: 'a1', sy: 1.02, sx: 1.03, lehn: .02 }, schleudert: { b: 'a1', lehn: -.12, dreh: -20, sy: .96 }, haelt: { b: 'a1', lehn: -.05, dreh: -10 },
  setztan: { b: 'a2', lehn: .02, kopf: 6 }, spielt: { b: 'a2' }, spielt2: { b: 'a2', sx: 1.018, sy: 1.006, kopf: -4, lehn: -.012 },
  treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .97, rot: .03 }, taumelt: { b: 'r1', rot: .07, lehn: .04 }, matt: { b: 'r2' }, matt2: { b: 'r2', sy: .975, sx: 1.01 }, liegt: { b: 'r2', sy: .96 },
  igelt: { b: 'm1' }, igelt2: { b: 'm1', sy: .95, sx: 1.03 }, nackt: { b: 'm2' }, nackt2: { b: 'm2', lehn: .02, sy: .985, kopf: -6 }, // Blatt _moment
});
/** Die Kugel: zusammengerollt, um ihre eigene Mitte gedreht (`w` im Bogenmaß, negativ rollt sie nach links). */
export function hansKugel(w: number, k = 1): Blattpose { const x = -5, y = -68, sx = .86 * k, sy = 1.04 * k, c = Math.cos(w), s = Math.sin(w), X = x * sx, Y = y * sy; return { b: 'r2', rot: w, sx, sy, dx: -(X * c - Y * s), dy: -92 - (X * s + Y * c) }; }
/** Er sitzt nie ganz still wie ein Mensch: lange lauern, dann ein kurzer Ruck des Kopfs, wie ein Tier, das etwas hört. */
export function hansRuhe(t: number): Blattpose { const u = t % 9.1, P = HANS_P; return mitRuhe(t, P, u > 3.2 && u < 4.1 ? P.wittert : u > 4.1 && u < 4.5 ? P.duckt : u > 6.9 && u < 8.2 ? P.horcht : Math.floor(t * 1.1) % 2 ? P.atmet : P.ruhe); }

/** Die Tänzerin: `d3` ist ihre Rückansicht vom Drehblatt, damit dreht sie sich wirklich um sich selbst (`pirouette`: vorn, schmal, hinten, schmal). */
export const TAENZERIN_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.03, sy: 1.015 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: 1.012, sx: .996 }, streckt: { b: 'k1', sy: 1.03, sx: .985, kopf: -4 }, horcht: { b: 'k1', kopf: 8, lehn: -.03, dreh: 5 }, wankt1: { b: 'k1', rot: .075, lehn: .05, dreh: 4 }, wankt2: { b: 'k1', rot: -.085, lehn: -.06, dreh: -5 }, wankt3: { b: 'k1', rot: .02, lehn: -.09, kopf: 9, sy: .99 },
eng: { b: 'k1', sx: .52, sy: 1.02, lehn: .03, dreh: 9 }, hinten: { b: 'd3', sx: 1.12, sy: 1.05, dy: -7 }, eng2: { b: 'k1', sx: .56, sy: 1.02, lehn: -.03, dreh: -9 },
  hebt: { b: 'k2', sy: .97, lehn: .06, rot: .05 }, tritt: { b: 'k2', lehn: -.07, rot: -.05, dreh: -8 }, trittaus: { b: 'k2', rot: -.13, lehn: -.10, dreh: -13 }, senkt: { b: 'k2', sy: .98, rot: .08, dreh: 6 },
  springt: { b: 'a1' }, spagat: { b: 'a1', rot: -.10, sx: 1.05, sy: .97 }, schwebt: { b: 'a1', rot: .10, sy: 1.02 },
  kauert: { b: 'a2', sy: .97 }, fegt: { b: 'a2', sx: 1.06, sy: .95, lehn: -.07, dreh: -8 }, fegtaus: { b: 'a2', sx: 1.03, lehn: -.03, dreh: -14 },
  treff1: { b: 'r1', lehn: .06 }, treff2: { b: 'r1', sy: .97, rot: .05 }, kippt: { b: 'r1', rot: .22, lehn: .10 }, taumelt: { b: 'r1', rot: -.07, lehn: -.05 }, sitzt: { b: 'r2' }, sitzt2: { b: 'r2', sy: .975, sx: 1.01, kopf: 5 }, faellt: { b: 'r2', sy: .88, sx: 1.05 }, zuckt: { b: 'r2', sy: 1.05, sx: .97, rot: -.05 },
  arabeske: { b: 'm1' }, arabeske2: { b: 'm1', rot: -.05, sx: 1.02 }, tobt: { b: 'm2' }, tobt2: { b: 'm2', sy: 1.02, lehn: -.04, kopf: -5 }, // Blatt _moment
});
const DREHUNG = ['ruhe', 'eng', 'hinten', 'eng2'] as const;
/** Ansicht in einer Drehung, `u` ist die Zahl der Umdrehungen. */
export const pirouette = (u: number): Blattpose => TAENZERIN_P[DREHUNG[((Math.floor(u * 4) % 4) + 4) % 4]!];
/** Ruhe: Sie kann nicht stillstehen. Bei Tempo 0 hält sie zwei Sekunden und dreht sich dann einmal, bei Tempo 6 dreht sie sich ohne Pause. */
export function taenzerinRuhe(t: number, tempo: number, ruhig: boolean): Blattpose { const k = Math.min(1, tempo / 6), halt = 2.3 * (1 - k) ** 1.4 + (ruhig ? 1.2 : 0), dreh = (ruhig ? .9 : .52) - .24 * k, n = 1 + Math.round(1.6 * k), u = t % (halt + dreh * n), P = TAENZERIN_P, n3 = Math.floor(t / (halt + dreh * n)) % 4; return u < halt ? !ruhig && n3 === 1 && halt > .5 ? P.t2 : !ruhig && n3 === 3 && tempo < 2 ? Math.floor(t * 1.6) % 2 ? P.t1b : P.t1 : u < .18 ? P.streckt : u > halt * .45 && u < halt * .62 && tempo < 2 ? P.horcht : Math.floor(t * 2) % 2 ? P.atmet : P.ruhe : pirouette((u - halt) / dreh); }
/** Schneeweißchen: k1 steht still, die Nadel an der Schulter, a1 hält die Ranke hoch, a2 Stich aus dem Knie, r1 getroffen, r2 kniet besiegt. Rosenrot dazu a2 im Sprung mit erhobener Sichel, k2 zieht sie durch. Beide mit denselben Namen, damit sie sich im Takt bewegen. */
export const SCHNEE_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.03 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .991, sx: 1.004 }, schaut: { b: 'k1', kopf: -5, dreh: -4 }, lehnt: { b: 'k1', lehn: .035, kopf: 4, dreh: 3 }, wankt: { b: 'k1', lehn: .10, rot: .04, sy: .97, kopf: 5 }, duckt: { b: 'k1', sy: .90, sx: 1.04, lehn: -.05, kipp: 6 }, wendet: { b: 'k1', dreh: 12, lehn: .04, sx: .94 },
  zieht: { b: 'k1', lehn: .11, dreh: 5, sy: .95, kipp: -3 }, sticht: { b: 'a2', sx: 1.03, lehn: -.04, dreh: -2 }, sticht2: { b: 'a2', sx: 1.05, rot: -.10, lehn: -.05, dreh: -3 },
  eins: { b: 'a1' }, eins2: { b: 'a1', sy: .992, lehn: -.012, kopf: -2 }, treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .97, rot: .04 }, kniet: { b: 'r2' }, kniet2: { b: 'r2', sy: .975, sx: 1.008, lehn: -.015 },
  wirbelt: { b: 'm1' }, wirbelt2: { b: 'm1', lehn: -.04, sy: .985 }, droht: { b: 'm2' }, droht2: { b: 'm2', sy: 1.008, kopf: -4 }, // Blatt _moment
});
export const ROSENROT_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.05, sy: .975 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .989, sx: 1.005 }, schaut: { b: 'k1', kopf: -5, dreh: -5, lehn: -.02 }, lehnt: { b: 'k1', lehn: .045, kopf: -3, dreh: -2 }, wankt: { b: 'k1', lehn: .12, rot: .05, sy: .96, kopf: 5 }, duckt: { b: 'k1', sy: .86, sx: 1.06, lehn: -.08, kipp: 8 }, wendet: { b: 'k1', dreh: 13, lehn: .05, sx: .93 },
  holt: { b: 'k1', lehn: .13, dreh: 7, sy: .94, kipp: -3 }, springt: { b: 'a2' }, springt2: { b: 'a2', rot: .20, lehn: .08, dreh: 5 }, schneidet: { b: 'k2', lehn: -.03, dreh: -2 },
  eins: { b: 'a1' }, eins2: { b: 'a1', sy: .992, lehn: .012, kopf: -2 }, treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .97, rot: .04 }, kniet: { b: 'r2' }, kniet2: { b: 'r2', sy: .975, sx: 1.008, lehn: -.015 },
  wirbelt: { b: 'm1' }, wirbelt2: { b: 'm1', lehn: .04, sy: .985 }, droht: { b: 'm2' }, droht2: { b: 'm2', sy: 1.008, kopf: -4 }, // Blatt _moment
});
/** Ruhe der beiden: lange reglos, dann ein Blick. Wer `t` versetzt übergibt, lässt sie einander antworten. */
export function schwesternRuhe(P: { ruhe: Blattpose; atmet: Blattpose; schaut: Blattpose; lehnt: Blattpose }, t: number): Blattpose { const u = t % 10.7; return u > 3 && u < 4.5 ? P.schaut : u > 7.2 && u < 8.9 ? P.lehnt : Math.floor(t * .85) % 2 ? P.atmet : P.ruhe; }

/** Froschkönig: k1 sitzt in der Hocke, die Hand auf der Kugel, k2 springt mit gestrecktem Arm, a1 hockt ohne sie wie ein Frosch, a2 schlägt sie mit beiden Händen nach unten, r1 getroffen, r2 liegt, die Kugel auf der Brust. Die gemalte Kugel ist überall entfernt (`tools/art/posen/kugelfrei.py`), die echte kommt aus `chef/froschkoenig.ts`. */
export const FROSCH_P = satz({
  l1: { b: 'l1' }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .986, sx: 1.006 }, schaut: { b: 'k1', kopf: -8, dreh: -5 }, horcht: { b: 'k1', kopf: 9, lehn: .03, dreh: 5 }, streicht: { b: 'k1', lehn: -.05, kopf: -4, sy: .985 }, schiebt: { b: 'k1', lehn: -.13, sy: .95, sx: 1.03 }, spannt: { b: 'k1', sy: .84, sx: 1.06, lehn: .04 }, landet: { b: 'k1', sy: .82, sx: 1.08 }, faengt: { b: 'k1', lehn: .09, sy: .96 },
  hebt: { b: 'k2', lehn: .09, dreh: 8, sy: 1.02 }, wirft: { b: 'k2', lehn: -.08, rot: -.05, sx: 1.04, dreh: -5 }, nachwurf: { b: 'k2', lehn: -.05, sy: .97 }, springt: { b: 'k2', rot: .14, lehn: .05 }, faellt: { b: 'k2', rot: -.24, lehn: -.08, dreh: -10 }, greift: { b: 'k2', rot: -.10, sy: 1.05, dreh: -8 }, greift2: { b: 'k2', rot: -.03, dreh: -5 },
  lauert: { b: 'a1' }, lauert2: { b: 'a1', sy: .975, sx: 1.008 }, blaeht: { b: 'a1', sy: 1.045, sx: 1.03 }, aeugt: { b: 'a1', kopf: -8, lehn: -.03 }, duckt: { b: 'a1', sy: .85, sx: 1.07 },
  schlaegt: { b: 'a2', lehn: -.06, sy: .95, sx: 1.03 }, presst: { b: 'a2', sy: .93, sx: 1.04 }, haelt: { b: 'a2' }, zerrt: { b: 'a2', lehn: .10, sy: 1.02 }, zerrt2: { b: 'a2', lehn: .05, sy: .97 }, rutscht: { b: 'a2', kopf: -9, sy: .95, lehn: -.03 },
  treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .97, rot: .04 }, taumelt: { b: 'r1', rot: .10, lehn: .06, sy: .97 }, liegt: { b: 'r2' }, liegt2: { b: 'r2', sy: .95, sx: 1.01 },
  stemmt: { b: 'm2' }, stemmt2: { b: 'm2', sy: 1.02, lehn: .04 }, wuchtet: { b: 'm2', lehn: -.10, rot: -.10 }, hockt: { b: 'm1' }, hockt2: { b: 'm1', sy: .95, sx: 1.03 }, // Blatt _moment
});
/** Mit der Kugel ist er ein König, ruhig und stolz. `leicht`: Nur dann kann er sie aufheben (Blatt _ruhe). Ohne sie kauert er da wie ein Frosch, bläht sich und lässt sie nicht aus den Augen. */
export function froschRuhe(t: number, kugel: boolean, leicht = false): Blattpose { const P = FROSCH_P; if (kugel) { if (leicht && t % 19 > 5.6) { const R = mitRuhe(t, P, P.ruhe); if (R !== P.ruhe) return R; } const u = t % 10.7; return u > 2.4 && u < 3.9 ? P.schaut : u > 5.4 && u < 7.4 ? P.streicht : u > 8.6 && u < 9.7 ? P.horcht : Math.floor(t * .8) % 2 ? P.atmet : P.ruhe; } const u = t % 4.6; return u > 1.7 && u < 2.3 ? P.blaeht : u > 3.1 && u < 4.1 ? P.aeugt : Math.floor(t * 1.4) % 2 ? P.lauert2 : P.lauert; }
/** Frau des Fischers: k1 steht mit dem Ruder wie mit einem Zepter, k2 schlägt damit tief von der Seite, a1 hält das Netz ausgebreitet, a2 holt über dem Kopf aus, r1 getroffen und greift nach der Krone, r2 kniet, alles liegt am Boden. Wie viele Kronen sie trägt, malt `kronen()` in `chef/ilsebill.ts` auf das Blatt. */
export const ILSE_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.04, sy: .98 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .988, sx: 1.005 }, stolz: { b: 'k1', sy: 1.014, lehn: .03, kopf: 5 }, mustert: { b: 'k1', kopf: -9, dreh: -6 }, horcht: { b: 'k1', kopf: 9, dreh: 5, lehn: .02 }, will: { b: 'k1', lehn: -.05, kopf: -5, sy: .992 }, stampft: { b: 'k1', sy: .955, sx: 1.025, lehn: -.03 }, reckt: { b: 'k1', sy: 1.03, sx: .985, lehn: .04, kopf: 7 }, steht: { b: 'k1', sy: .93, sx: 1.02, lehn: -.06, kopf: -8 },
  holt: { b: 'a2' }, holtweit: { b: 'a2', lehn: .10, rot: .05, dreh: 8, sy: 1.02 }, ruft: { b: 'a2', sy: 1.04, lehn: .05, kopf: 8 }, ruft2: { b: 'a2', sy: 1.02, lehn: .02, kopf: 5 }, eilt: { b: 'a2', lehn: -.12, rot: -.05, sy: .97 }, geht: { b: 'k2', rot: .07, lehn: .05, dreh: 8 },
  fegt: { b: 'k2', lehn: -.08, sx: 1.05, sy: .96, dreh: -6 }, fegtaus: { b: 'k2', lehn: -.05, sy: .975 }, zieht: { b: 'k2', lehn: .09, dreh: 9, rot: .04 }, zieht2: { b: 'k2', lehn: .13, dreh: 11, rot: .07, sy: .97 },
  netz: { b: 'a1' }, netzholt: { b: 'a1', lehn: .10, dreh: 9, sy: .98 }, netzwirft: { b: 'a1', lehn: -.10, sx: 1.04, dreh: -8 }, netzaus: { b: 'a1', lehn: -.06, dreh: -5, sy: .985 },
  treff1: { b: 'r1', lehn: .04 }, treff2: { b: 'r1', sy: .975, rot: .03, lehn: .06 }, greift: { b: 'r1', sy: 1.02, lehn: -.03 }, greift2: { b: 'r1', sy: 1.0, lehn: .02, rot: .02 }, sinkt: { b: 'r1', sy: .90, rot: .05, lehn: .04 },
  kniet: { b: 'r2' }, kniet2: { b: 'r2', sy: .984, sx: 1.004 }, schaut: { b: 'r2', kopf: -7, lehn: -.02 },
  beschwoert: { b: 'm1' }, beschwoert2: { b: 'm1', sy: 1.015, lehn: .02 }, faucht: { b: 'm2' }, faucht2: { b: 'm2', lehn: -.05, sy: .985 }, // Blatt _moment
});
/** Ruhe: Sie hält still wie auf einem Gemälde. Je mehr Kronen, desto länger und stolzer steht sie, mit einer schaut sie sich ständig nach mehr um. Je größer der Wunsch, desto öfter beugt sie sich vor. */
export function ilseRuhe(t: number, kronen: number, gier: number): Blattpose {
  const P = ILSE_P, u = t % 9.7, i = Math.floor(t * .8) % 2; if (gier > .6 && t % 3.4 > 2.5) return P.will; const R = mitRuhe(t, P, P.ruhe); if (R !== P.ruhe) return R; if (kronen >= 3) return u > 6.2 && u < 7.6 ? P.mustert : i ? P.stolz : P.reckt; if (kronen === 2) return u > 2.6 && u < 4.4 ? P.stolz : u > 6.8 && u < 7.9 ? P.mustert : i ? P.atmet : P.ruhe;
  return u > 1.8 && u < 3.1 ? P.horcht : u > 4.3 && u < 5.4 ? P.mustert : u > 7.4 && u < 8.7 ? P.will : i ? P.atmet : P.ruhe;
}
/** Gestiefelter Kater: k1 steht lässig mit gesenktem Degen, k2 Ausfall, a1 verbeugt sich mit dem Hut in der Hand (die Wette), a2 im Sprung, r1 getroffen und der Hut fliegt, r2 liegt lang da. Sein Rückgrat ist weich: Er kippt und dreht mehr als andere. */
export const KATER_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: -.05, sy: .97 }, l2: { b: 'l2' }, // Blatt _ablauf: schleicht, landet nach dem Stoß
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .988, sx: 1.006 }, mustert: { b: 'k1', kopf: -8, dreh: -6 }, lauscht: { b: 'k1', kopf: 9, lehn: .03, dreh: 4 }, wiegt: { b: 'k1', lehn: -.05, kopf: 5, sy: .995 }, duckt: { b: 'k1', sy: .87, sx: 1.05, lehn: -.08, kipp: 7 }, landet: { b: 'k1', sy: .84, sx: 1.07, lehn: .04 }, fasst: { b: 'k1', lehn: .05, kopf: -5, sy: 1.015 },
  zieht: { b: 'k2', sx: .92, sy: 1.03, lehn: .10, dreh: 8 }, sticht: { b: 'k2', sx: 1.06, sy: .97, lehn: -.07, dreh: -3 }, stich2: { b: 'k2', sx: 1.03, sy: 1.0, lehn: -.04, rot: -.05, dreh: -4 }, stich3: { b: 'k2', sx: 1.05, sy: .95, lehn: -.06, rot: .05, dreh: 0 }, haelt: { b: 'k2', lehn: -.04, dreh: -3 },
  hebtab: { b: 'a2', rot: .16, lehn: .06 }, springt: { b: 'a2' }, stoesst: { b: 'a2', rot: -.26, lehn: -.10, dreh: -14 }, zurueck: { b: 'a2', rot: .22, lehn: .10, dreh: 10 },
  grusst: { b: 'a1', sy: 1.03, lehn: .05 }, verbeugt: { b: 'a1' }, tief: { b: 'a1', sy: .95, lehn: -.05, kopf: -5 }, sucht: { b: 'a1', sy: .88, sx: 1.03, lehn: -.10, kopf: -9 }, klopft: { b: 'a1', sy: .91, sx: 1.02, lehn: -.07, kopf: 6, rot: .02 },
  treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .97, rot: .04 }, taumelt: { b: 'r1', rot: -.06, lehn: -.05 }, taumelt2: { b: 'r1', rot: .07, lehn: .06, sy: .98 }, liegt: { b: 'r2' }, liegt2: { b: 'r2', sy: .97, sx: 1.005 },
  lockt: { b: 'm1' }, lockt2: { b: 'm1', lehn: -.025, kopf: -6 }, faucht: { b: 'm2' }, faucht2: { b: 'm2', lehn: -.05, sy: .98 }, // Blatt _moment
});
/** Ruhe: Er langweilt sich. Lange dasselbe Gewicht, dann mustert er dich, lauscht oder wiegt sich, als hätte er alle Zeit. */
export function katerRuhe(t: number): Blattpose { const u = t % 11.3, P = KATER_P; return mitRuhe(t, P, u > 2.6 && u < 4.4 ? P.mustert : u > 5.6 && u < 6.5 ? P.lauscht : u > 8.1 && u < 10.2 ? P.wiegt : Math.floor(t * .9) % 2 ? P.atmet : P.ruhe); }
/** Menschenfresser: nur Stücke von ihm. k1 Hand, die auf den Fingerspitzen steht, k2 Faust, a1 schnippender Finger, a2 flache Hand, r2 zuckende Hand mit zerrissenem Aufschlag, r1 Stiefel (gezeichnet mit gehobener Spitze, `rot` -.36 stellt ihn flach auf den Boden), g1 Gesicht, g2 Gesicht vor Schmerz. */
export const FRESSER_P = satz({
  ruhe: { b: 'k1' }, tippt: { b: 'k1', glied: { f: .13 }, dy: -2 }, tippt2: { b: 'k1', glied: { f: -.05, d: -.10 }, dy: -4 }, lauert: { b: 'k1', rot: .05, dy: -7 }, kriecht: { b: 'k1', rot: -.05, glied: { f: .10, d: .08 } }, hebt: { b: 'k1', rot: .10, glied: { f: .16, d: -.16 } }, spreizt: { b: 'k1', rot: -.03, sx: 1.05, glied: { f: .26, d: -.24 } }, stuelpt: { b: 'k1', rot: -.02, glied: { f: .16, d: -.12 } }, schliesst: { b: 'k1', glied: { f: -.20, d: .20 } },
  faust: { b: 'k2' }, faust2: { b: 'k2', rot: .05 }, schmettert: { b: 'k2', rot: -.10, sy: 1.03 }, presst: { b: 'k2', sy: .95, sx: 1.03 },
  zielt: { b: 'a1', rot: .10, glied: { z: -.34 } }, spannt: { b: 'a1', rot: .13, glied: { z: -.52 } }, schnippt: { b: 'a1', rot: -.05, glied: { z: .62 } }, zeigt: { b: 'a1', glied: { z: .30 } },
  holt: { b: 'a2', rot: .24 }, faellt: { b: 'a2', rot: .06 }, patscht: { b: 'a2', sy: .94, sx: 1.03 }, liegt: { b: 'a2' }, streicht: { b: 'a2', rot: .03 }, schlaff: { b: 'a2', rot: -.02, sy: .97 }, schlaff2: { b: 'a2', rot: .01, sy: .985 },
  zuckt: { b: 'r2', rot: .05 }, zuckt2: { b: 'r2', rot: .14 }, flieht: { b: 'r2', rot: .20, sy: 1.03 },
  steht: { b: 'r1', rot: -.36 }, wippt: { b: 'r1', rot: -.20 }, stiefelhebt: { b: 'r1', rot: .04 }, stampft: { b: 'r1', rot: -.36, sy: .96, sx: 1.02 }, rutscht: { b: 'r1', rot: -.24 }, kippt: { b: 'r1', rot: .22 },
  blickt: { b: 'g1' }, blickt2: { b: 'g1', kopf: -5, dreh: -4 }, sucht: { b: 'g1', kopf: 6, dreh: 4 }, verzerrt: { b: 'g2' }, verzerrt2: { b: 'g2', rot: -.03, kopf: -5 },
  klaubt: { b: 'm1' }, klaubt2: { b: 'm1', rot: .05 }, krallt: { b: 'm2' }, krallt2: { b: 'm2', rot: .06, sx: 1.02 }, // Blatt _moment
  l1: { b: 'l1', glied: { f: .06, d: -.05 } }, l1b: { b: 'l1', rot: -.05, sx: 1.02, glied: { f: -.10, d: .10 } }, l2: { b: 'l2' }, l2b: { b: 'l2', rot: .05, glied: { d: .08 } }, // Blatt _ablauf: tastet sich auf den Fingern vor, hängt nach dem Schlag schlaff aus
  t1: { b: 't1', glied: { f: .05, d: -.04 } }, t1b: { b: 't1', glied: { f: -.10, d: .08 } }, t2: { b: 't2', glied: { d: .06 } }, t2b: { b: 't2', rot: .04, sx: 1.03, glied: { d: -.16 } }, // Blatt _ruhe: legt sich flach hin, greift nach dir
});
/** Die Hand trommelt mit den Fingern, wartet, trommelt wieder. Der Stiefel wippt, wie jemand, der es eilig hat. Das Gesicht sucht, was ihn da gestochen hat. */
export function fresserRuhe(t: number, teil: number): Blattpose { const P = FRESSER_P; if (teil === 2) { const u = t % 3.1; return u < .7 ? P.verzerrt2 : u < 1.7 ? P.blickt : u < 2.5 ? P.blickt2 : P.sucht; } if (teil === 1) { const u = t % 3.4; return u > 1.5 && u < 2.9 && Math.floor(u * 5.6) % 2 ? P.wippt : P.steht; } const R = mitRuhe(t, P, P.ruhe); if (R !== P.ruhe) return R; const u = t % 5.2; return u < 1.5 ? [P.tippt, P.ruhe, P.tippt2, P.ruhe][Math.floor(u * 9) % 4]! : u < 3.3 ? P.ruhe : u < 4.3 ? P.lauert : P.kriecht; }

/** Vogel vom Machandelbaum: k1 sitzt mit halb offenen Schwingen (Ruhe, singt), k2 stürzt im Flug herab, a1 geduckt, eine Schwinge schlägt nach unten, a2 rüttelt mit gesenktem Kopf in der Luft, r1 im Flug getroffen, r2 liegt mit geschlossenen Augen. Die Schwingen schlagen einzeln über `glied` (`nah`, `fern`). */
export const MACHANDEL_P = satz({
  l1: { b: 'l1' }, l1b: { b: 'l1', lehn: .04, sy: .97 }, l2: { b: 'l2' }, // Blatt _ablauf
  t1: { b: 't1' }, t1b: { b: 't1', sy: .988, sx: 1.005 }, t2: { b: 't2' }, t2b: { b: 't2', lehn: -.03, sy: .988 }, // Blatt _ruhe
  ruhe: { b: 'k1' }, atmet: { b: 'k1', sy: .984, sx: 1.006 }, singt: { b: 'k1', kopf: -7, sy: 1.012, glied: { nah: -.09 } }, singt2: { b: 'k1', kopf: 5, sy: .992, glied: { nah: .07 } }, horcht: { b: 'k1', kopf: 11, dreh: 5 }, plustert: { b: 'k1', sx: 1.03, sy: 1.0, glied: { nah: -.13 } }, neigt: { b: 'k1', lehn: -.07, kopf: -9, sy: .975 },
  geht: { b: 'a1' }, duckt: { b: 'a1', sy: .91, sx: 1.03, lehn: .04, glied: { nah: .10, fern: -.08 } }, breitet: { b: 'a1', sy: 1.03, lehn: .05, glied: { nah: -.13, fern: .10 } }, fegt: { b: 'a1', lehn: -.10, dreh: -13, sy: .97, glied: { nah: .13, fern: -.10 } }, hackt: { b: 'a1', rot: -.30, lehn: -.12, dreh: -10 }, hackt2: { b: 'a1', rot: -.38, lehn: -.16, sy: .97, dreh: -14 }, landet: { b: 'a1', sy: .88, sx: 1.05 },
  hebtab: { b: 'a2', glied: { nah: .40, fern: -.40 }, sy: 1.02 }, ruettelt: { b: 'a2' }, schlagauf: { b: 'a2', glied: { nah: -.32, fern: .32 } }, schlagab: { b: 'a2', glied: { nah: .36, fern: -.36 } },
  stuerzt: { b: 'k2', glied: { nah: -.30, fern: .28 }, rot: -.16 }, gleitet: { b: 'k2' }, fliegt: { b: 'k2', glied: { nah: .34, fern: -.30 } }, steil: { b: 'k2', rot: .55, glied: { nah: .30, fern: -.26 } }, reisst: { b: 'k2', rot: -.08, lehn: -.06, dreh: -10, glied: { nah: .22, fern: -.2 } },
  treff1: { b: 'r1', lehn: .05 }, treff2: { b: 'r1', sy: .975, rot: .03, glied: { nah: .18, fern: -.18 } }, trudelt: { b: 'r1', rot: -.42, glied: { nah: -.25, fern: .25 } }, trudelt2: { b: 'r1', rot: -.85, glied: { nah: .2, fern: -.2 } }, matt: { b: 'r2' }, matt2: { b: 'r2', sy: .972, sx: 1.008 }, liegt: { b: 'r2', sy: .96 },
  schmettert: { b: 'm1' }, schmettert2: { b: 'm1', kopf: -4, sy: 1.012, glied: { nah: -.08, fern: .06 } }, stoesst: { b: 'm2' }, stoesst2: { b: 'm2', glied: { nah: .16, fern: -.12 }, rot: -.05 }, // Blatt _moment
});
/** Er singt: Auf jeden zweiten Schlag hebt sich der Hals, dazwischen sinkt er zurück. Ohne Lied steht er still, plustert sich oder horcht. */
export function machandelRuhe(t: number, singt: boolean): Blattpose { const P = MACHANDEL_P; if (singt) { const u = t % 2.24; return u < .8 ? P.singt : u < 1.12 ? P.atmet : u < 1.8 ? P.singt2 : P.neigt; } const u = t % 9.4; return mitRuhe(t, P, u > 3.0 && u < 4.3 ? P.horcht : u > 6.4 && u < 7.1 ? P.plustert : Math.floor(t * .9) % 2 ? P.atmet : P.ruhe); }
/** Flügelschlag im Rütteln: `w` läuft im Bogenmaß, die ferne Schwinge kommt eine Spur später. */
export const machandelSchlag = (w: number, k = 1): Blattpose => ({ b: 'a2', sy: 1 + .012 * Math.cos(w), glied: { nah: .36 * k * Math.sin(w), fern: -.34 * k * Math.sin(w - .35) } });
