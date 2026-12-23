/** Alle spielbaren Helden. Wer dazukommt, braucht hier einen Eintrag (HELDEN) und ein Auswahlbild (tools/wahlbild.mjs), Auswahl, Kampf und Intro richten sich danach.
 *  Die Helden unterscheiden sich bisher nur im Aussehen, die Regeln in src/core kennen sie nicht. */
import { Held3D } from './held3d.ts';
import { ART_GRAB, Graeber3D } from './graeber3d.ts';
import { HELD, type Augenart } from './auge.ts';
import { INTRO_PRINZ } from './intro_prinz.ts';
import { INTRO_GRAB } from './intro_grab.ts';
import type { Intro } from './intro.ts';
import type { WaffenId } from './haltung.ts';
type V3 = [number, number, number];
/** Farben, in denen ein Held leuchtet. */
export interface Schein {
  /** Spur und Einschlag seiner Hiebe: Kern, Farbe, Rand. */ hieb: [V3, V3, V3];
  /** Färbt die Aura um: Zeilen einer Matrix, angewandt auf das Lila des Kerzenprinzen. Ohne Angabe Lila. */ aura?: number[];
  /** Augen im Kampf: Hof und Kern. */ auge: [V3, V3];
  /** Schneide der Waffe: Kern, Farbe, Rand. */ klinge: [V3, V3, V3];
  /** Licht, das ein Hieb auf die Umgebung wirft. */ licht: V3;
  /** Rauch aus den Augen in der Nahaufnahme, von außen nach innen und die Nebenflamme, als „r,g,b“. */ rauch: [string, string, string, string];
  /** Schein ums Auge in der Nahaufnahme: innen, Mitte, außen, Stern. */ hof: [string, string, string, string];
}
export interface HeldEintrag { name: string; /** Ein Satz für die Auswahl. */ satz: string; /** Hintergrundfarbe der Auswahl. */ farbe: string; /** Bild für die Auswahl, ohne Endung. */ bild: string; /** Kleine Figur auf der Map (held.mjs, Art karte, beschnitten auf 400 Höhe). */ karte: string; figur: () => Held3D; waffe: WaffenId; augen: Augenart; intro: Intro; schein: Schein; }
export const HELDEN = {
  prinz: {
    name: 'Der Kerzenprinz', satz: 'Trägt sein Licht als Krone und das Schwert ganz beiläufig.', farbe: '#a878ff', bild: 'p_wahl_prinz', karte: 'p_heldkarte', figur: () => new Held3D(), waffe: 'schwert', augen: HELD, intro: INTRO_PRINZ,
    schein: { hieb: [[1, 1, 1], [.66, .44, 1], [.26, .07, .95]], auge: [[1, .55, .12], [1, .88, .55]], klinge: [[.92, .86, 1], [.5, .3, 1], [.2, .06, .8]], licht: [.55, .38, 1], rauch: ['255,54,110', '255,140,30', '255,240,180', '255,150,60'], hof: ['255,196,70', '255,110,40', '255,40,90', '255,190,60'] },
  },
  grab: {
    name: 'Der Totengräber', satz: 'Hebt die Gräber aus, bevor der Kampf beginnt. Das spart Zeit.', farbe: '#5aa0ff', bild: 'p_wahl_grab', karte: 'p_heldkarte_grab', figur: () => new Graeber3D(), waffe: 'schaufel', augen: ART_GRAB, intro: INTRO_GRAB,
    schein: { hieb: [[1, 1, 1], [.34, .52, 1], [.06, .16, .95]], aura: [.3, .3, 0, 0, .4, .45, 0, 0, 1], auge: [[.10, .42, 1], [.62, .88, 1]], klinge: [[.86, .95, 1], [.24, .48, 1], [.05, .16, .75]], licht: [.30, .50, 1], rauch: ['60,60,255', '30,120,255', '190,235,255', '70,160,255'], hof: ['90,180,255', '40,110,255', '50,50,255', '80,170,255'] },
  },
} satisfies Record<string, HeldEintrag>;
export type HeldId = keyof typeof HELDEN;
export const HELD_IDS = Object.keys(HELDEN) as HeldId[];
/** Eintrag zu einer gespeicherten Kennung, unbekannte ergeben den Kerzenprinzen. */
export const heldId = (s: string): HeldId => s in HELDEN ? s as HeldId : 'prinz';
