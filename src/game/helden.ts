/** Alle spielbaren Helden. Wer dazukommt, braucht hier einen Eintrag (HELDEN) und ein Auswahlbild (tools/wahlbild.mjs), Auswahl, Kampf und Intro richten sich danach.
 *  Die Helden unterscheiden sich im Aussehen und in höchstens einer eigenen Spielweise (`spiel`: eigene Regel und eigene Karten in data.ts). Die Regeln in src/core kennen nur die Spielweise, nicht den Helden. */
import { Held3D } from './held3d.ts';
import { ART_GRAB, Graeber3D } from './graeber3d.ts';
import { GraeberBlatt, PrinzBlatt, RussBlatt, RotBlatt, SchneidBlatt, TrommlerBlatt } from './heldblatt.ts';
import { Russ3D } from './russ3d.ts';
import { ART_RUSS, INTRO_RUSS } from './intro_russ.ts';
import { HELD, type Augenart } from './auge.ts';
import { Trommler3D } from './trommler3d.ts';
import { ART_TROMM, INTRO_TROMM } from './intro_tromm.ts';
import { Rot3D } from './rot3d.ts';
import { ART_ROT, INTRO_ROT } from './intro_rot.ts';
import { Schneid3D } from './schneid3d.ts';
import { ART_SCHNEID, INTRO_SCHNEID } from './intro_schneid.ts';
import type { Spielweise } from '../core/data.ts';
import { Prinz3D } from './prinz3d.ts';
import { INTRO_PRINZ } from './intro_prinz.ts';
import { INTRO_GRAB } from './intro_grab.ts';
import type { Zeichnung } from './nahbild.ts';
import type { Intro } from './intro.ts';
import type { WaffenId } from './haltung.ts';
import { geschafft, type Meta, type Tat } from '../core/herdfeuer.ts';
/** Zum Vergleichen: `#allesaltmodell` zeigt im Kampf die früheren 3D-Modelle (`ALTMODELL=1` vor den Werkzeugen). */
const ALT = typeof location !== 'undefined' && location.hash.includes('altmodell');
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
export interface HeldEintrag { name: string; /** Was man tun muss, damit er mitkommt. Ohne Angabe ist er von Anfang an dabei. */ tat?: Tat; /** Ein Satz für die Auswahl. */ satz: string; /** Hintergrundfarbe der Auswahl. */ farbe: string; /** Bild für die Auswahl, ohne Endung. */ bild: string; /** Kleine Figur auf der Map (held.mjs, Art karte, beschnitten auf 400 Höhe). */ karte: string; figur: () => Held3D; waffe: WaffenId; augen: Augenart; intro: Intro; schein: Schein; /** Gezeichnete Posen für die Nahaufnahme vor kritischen Hieben, je Art. */ nah?: (Zeichnung | null)[]; /** Eigene Regel und eigene Karten (`Spielweise` in data.ts). */ spiel: Spielweise; }
export const HELDEN = {
  prinz: {
    name: 'Der Kerzenprinz', satz: 'Jeder Hieb zündet eine Kerze seiner Krone an. Brennen alle fünf, brennen auch die Gegner.', spiel: 'kerzen', farbe: '#a878ff', bild: 'p_wahl_prinz', karte: 'p_heldkarte', figur: () => ALT ? new Prinz3D() : new PrinzBlatt(), waffe: 'schwert', augen: HELD, intro: INTRO_PRINZ,
    nah: [null, { bild: 'p_nah_prinz_1', ort: [520, 430], hoehe: 1.14, augen: [[513, 261], [586, 263]], klinge: [[457, 368], [1272, 284]] }, { bild: 'p_nah_prinz_2', ort: [1065, 514], hoehe: .97, augen: [[714, 256], [760, 262]], klinge: [[1148, 434], [1978, 340]] }],
    schein: { hieb: [[1, 1, 1], [.66, .44, 1], [.26, .07, .95]], auge: [[1, .55, .12], [1, .88, .55]], klinge: [[.92, .86, 1], [.5, .3, 1], [.2, .06, .8]], licht: [.55, .38, 1], rauch: ['255,54,110', '255,140,30', '255,240,180', '255,150,60'], hof: ['255,196,70', '255,110,40', '255,40,90', '255,190,60'] },
  },
  grab: {
    name: 'Der Totengräber', tat: { text: 'Besiege den ersten Boss.', ziel: 1, stand: m => m.wins }, satz: 'Wer durch ihn fällt, schlägt noch einmal für ihn zu. Der Erste bleibt und kämpft bis zum Ende mit.', spiel: 'tote', farbe: '#5aa0ff', bild: 'p_wahl_grab', karte: 'p_heldkarte_grab', figur: () => ALT ? new Graeber3D() : new GraeberBlatt(), waffe: 'schaufel', augen: ART_GRAB, intro: INTRO_GRAB,
    nah: [null, { bild: 'p_nah_grab_1', ort: [600, 470], hoehe: 1.12, augen: [[565, 388], [627, 388]] }, { bild: 'p_nah_grab_2', ort: [860, 480], hoehe: 1.12, augen: [[812, 183], [866, 193]], klinge: [[960, 690], [1290, 830]] }],
    schein: { hieb: [[1, 1, 1], [.34, .52, 1], [.06, .16, .95]], aura: [.22, .22, 0, 0, .3, .34, 0, 0, .78], auge: [[.10, .42, 1], [.62, .88, 1]], klinge: [[.86, .95, 1], [.24, .48, 1], [.05, .16, .75]], licht: [.30, .50, 1], rauch: ['60,60,255', '30,120,255', '190,235,255', '70,160,255'], hof: ['90,180,255', '40,110,255', '50,50,255', '80,170,255'] },
  },
  russ: {
    name: 'Der Rußgänger', tat: { text: 'Schaffe eine Kette aus 16 Gliedern.', ziel: 16, stand: m => m.bestChain }, satz: 'Wirft vor jedem Kampf eine Münze und hat bei Ereignissen mehr Glück.', farbe: '#c46cff', bild: 'p_wahl_russ', karte: 'p_heldkarte_russ', figur: () => ALT ? new Russ3D() : new RussBlatt(), waffe: 'besen', augen: ART_RUSS, intro: INTRO_RUSS, spiel: 'glueck',
    nah: [null, { bild: 'p_nah_russ_1', ort: [620, 640], hoehe: 1.08, augen: [[565, 560], [634, 553]] }, { bild: 'p_nah_russ_2', ort: [769, 558], hoehe: 1.21, augen: [[418, 385], [480, 371]] }],
    schein: { hieb: [[1, 1, 1], [.78, .36, 1], [.42, .05, .85]], aura: [1.25, .1, .02, 0, .75, 0, .05, 0, .9], auge: [[.62, .12, 1], [.95, .72, 1]], klinge: [[.97, .88, 1], [.66, .30, 1], [.34, .06, .75]], licht: [.66, .34, 1], rauch: ['120,40,255', '190,60,255', '250,215,255', '215,110,255'], hof: ['205,120,255', '150,50,255', '90,30,255', '200,110,255'] },
  },
  schneid: {
    name: 'Der Schneider', tat: { text: 'Besiege zwei verschiedene Bosse.', ziel: 2, stand: m => m.chefs.length }, satz: 'Jede Blutung ist ein Stich. Beim zehnten schneidet seine Schere alle Angenähten auf einmal.', spiel: 'faden', farbe: '#ff3a50', bild: 'p_wahl_schneid', karte: 'p_heldkarte_schneid', figur: () => ALT ? new Schneid3D() : new SchneidBlatt(), waffe: 'schere', augen: ART_SCHNEID, intro: INTRO_SCHNEID,
    nah: [null, { bild: 'p_nah_schneid_1', ort: [440, 240], hoehe: 1.18, augen: [[428, 99], [466, 105]], klinge: [[470, 262], [775, 200]] }, { bild: 'p_nah_schneid_2', ort: [700, 340], hoehe: 1.5, augen: [[636, 343], [684, 349]], klinge: [[650, 160], [1015, 125]] }],
    schein: { hieb: [[1, 1, 1], [1, .24, .32], [.72, .02, .08]], aura: [1.7, .3, .28, 0, .16, 0, .02, 0, .085], auge: [[1, .08, .14], [1, .66, .62]], klinge: [[1, .94, .94], [1, .26, .32], [.6, .02, .08]], licht: [1, .28, .32], rauch: ['190,10,40', '255,40,60', '255,214,205', '255,90,90'], hof: ['255,110,100', '255,40,60', '170,10,40', '255,100,100'] },
  },
  rot: {
    name: 'Rotkappe', tat: { text: 'Besiege drei verschiedene Bosse.', ziel: 3, stand: m => m.chefs.length }, satz: 'Nach acht Gliedern wird sie zum Wolf und beißt bei jedem vierten zu. Nach einer kürzeren Kette schläft er wieder ein.', spiel: 'pelz', farbe: '#ff7a34', bild: 'p_wahl_rot', karte: 'p_heldkarte_rot', figur: () => ALT ? new Rot3D() : new RotBlatt(), waffe: 'axt', augen: ART_ROT, intro: INTRO_ROT,
    nah: [null, { bild: 'p_nah_rot_1', ort: [760, 330], hoehe: 1.3, augen: [[509, 138], [564, 132]], klinge: [[1215, 345], [1345, 200]] }, { bild: 'p_nah_rot_2', ort: [680, 330], hoehe: 1.4, augen: [[603, 145], [653, 158]], klinge: [[981, 185], [1077, 53]] }],
    schein: { hieb: [[1, 1, 1], [1, .46, .14], [.78, .10, .01]], aura: [1.7, .3, .28, .28, .30, .08, .02, 0, .03], auge: [[1, .40, .06], [1, .84, .50]], klinge: [[1, .95, .86], [1, .46, .14], [.62, .10, .01]], licht: [1, .44, .16], rauch: ['190,40,10', '255,96,24', '255,232,190', '255,130,50'], hof: ['255,170,80', '255,90,24', '190,40,8', '255,140,60'] },
  },
  tromm: {
    name: 'Der Trommler', tat: { text: 'Besiege vier verschiedene Bosse.', ziel: 4, stand: m => m.chefs.length }, satz: 'Jeder vierte Hieb ist ein Trommelschlag. Er wiederholt das stärkste Glied deiner letzten Kette.', spiel: 'takt', farbe: '#ffc832', bild: 'p_wahl_tromm', karte: 'p_heldkarte_tromm', figur: () => ALT ? new Trommler3D() : new TrommlerBlatt(), waffe: 'trommel', augen: ART_TROMM, intro: INTRO_TROMM,
    nah: [null, { bild: 'p_nah_tromm_1', ort: [610, 330], hoehe: 1.3, augen: [[633, 173], [673, 175]], klinge: [[800, 150], [640, 16]] }, { bild: 'p_nah_tromm_2', ort: [560, 400], hoehe: 1.2, augen: [[496, 127], [541, 130]], klinge: [[442, 585], [644, 650]] }],
    schein: { hieb: [[1, 1, 1], [1, .76, .18], [.72, .36, .02]], aura: [1.7, .3, .28, .90, .42, .20, .05, 0, .06], auge: [[1, .66, .06], [1, .94, .60]], klinge: [[1, .97, .84], [1, .74, .16], [.62, .32, .02]], licht: [1, .74, .24], rauch: ['190,120,10', '255,180,24', '255,244,200', '255,205,60'], hof: ['255,220,100', '255,176,30', '180,110,8', '255,210,80'] },
  },
} satisfies Record<string, HeldEintrag>;
export type HeldId = keyof typeof HELDEN;
export const HELD_IDS = Object.keys(HELDEN) as HeldId[];
/** Eintrag zu einer gespeicherten Kennung, unbekannte ergeben den Kerzenprinzen. */
export const heldId = (s: string): HeldId => s in HELDEN ? s as HeldId : 'prinz';
/** Wer schon mitkommt. */
export const offeneHelden = (m: Meta): HeldId[] => HELD_IDS.filter(id => { const t = (HELDEN[id] as HeldEintrag).tat; return !t || geschafft(m, t); });
