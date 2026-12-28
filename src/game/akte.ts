/** Die drei Akte eines Runs und das Finale: Titelbilder und kurze Szenen zwischen den Kämpfen. Hier stehen nur Texte und wann was kommt, ohne Grafik.
 *  Ein Akt ist die Stufe des Bosses in `BOSSE` (0 bis 3), deshalb stimmt er auch auf dem langen Weg. Szenen, deren Bild noch fehlt, fallen einfach aus.
 *  Roter Faden (vom Auftraggeber bestätigt): Der Alte am Feuer zahlt jedes Zurückdrehen der Zeit mit seiner eigenen Kerze. Er hat einen Vertrag mit Gevatter Tod, das kommt in Akt 3 heraus. */
import { etappe } from '../core/map.ts';
import type { ChefId, Schauplatz } from '../core/map.ts';
import { UNTERWEGS, type Seite } from './geschichtstext.ts';
export type AktNr = 0 | 1 | 2 | 3;
export interface Akt { nr: string; name: string; /** Titelbild, `ersatz` steht dort, solange es fehlt. */ titel: Seite; ersatz?: string; }
const ruhe: Seite['fahrt'] = [1.02, [960, 540], 1.14, [960, 520]];
type Bildlicht = Pick<Seite, 'fahrt' | 'licht' | 'glut'>;
const l = (x: number, y: number, r: number, f: [number, number, number], k: number): NonNullable<Seite['licht']>[number] => ({ x, y, r, f, k });
const KERZE: [number, number, number] = [255, 190, 100], FEUER: [number, number, number] = [255, 140, 55], KALT: [number, number, number] = [120, 160, 220], GLUT: Seite['glut'] = [12, [255, 150, 60], '#ffe2b0'];
/** Fahrt und Lichter je Bild, Orte in Punkten eines Bilds von 1920 × 1080. Kommt eine neue Fassung, hier nachziehen. */
const BILDER: Record<string, Bildlicht> = {
  akt1_titel: { fahrt: [1.3, [560, 420], 1.04, [1000, 540]], licht: [l(626, 40, 380, KALT, .2), l(1458, 492, 130, KERZE, .2)] },
  akt2_titel: { fahrt: [1.02, [960, 540], 1.28, [980, 400]], licht: [l(640, 378, 170, [255, 40, 40], .26), l(1052, 281, 170, [60, 110, 255], .26), l(1337, 378, 170, KERZE, .24)] },
  akt3_titel: { fahrt: [1.35, [560, 480], 1.04, [1000, 540]], licht: [l(1270, 501, 190, KERZE, .24)] },
  akt1_stummel: { fahrt: [1.04, [960, 540], 1.4, [1360, 560]], licht: [l(456, 767, 420, FEUER, .26), l(1562, 620, 170, KERZE, .28)], glut: GLUT },
  akt1_reh: { fahrt: [1.4, [620, 660], 1.03, [960, 540]], licht: [l(950, 60, 420, KALT, .16)] },
  akt1_brot: { fahrt: [1.04, [960, 540], 1.3, [960, 480]], licht: [l(959, 238, 420, FEUER, .24)] },
  akt2_buch: { fahrt: [1.4, [560, 520], 1.04, [1000, 540]], licht: [l(739, 492, 320, KERZE, .26)] },
  akt2_spiegel: { fahrt: [1.5, [560, 460], 1.04, [960, 540]], licht: [l(1024, 195, 200, KERZE, .24), l(575, 670, 260, KALT, .16)] },
  akt2_tafel: { fahrt: [1.3, [960, 500], 1.03, [960, 540]], licht: [l(546, 410, 220, KERZE, .24), l(1393, 410, 220, KERZE, .24)] },
  akt2_magd: { fahrt: [1.3, [680, 480], 1.04, [960, 540]], licht: [l(1518, 240, 340, FEUER, .26), l(518, 40, 300, KALT, .16)] },
  akt3_unterschrift: { fahrt: [1.3, [820, 480], 1.05, [960, 520]], licht: [l(1086, 97, 420, KERZE, .24)] },
  akt3_schalter: { fahrt: [1.3, [960, 470], 1.03, [960, 540]], licht: [l(715, 637, 300, KERZE, .24), l(1655, 400, 130, [255, 60, 190], .24), l(1698, 696, 110, [255, 60, 190], .22)] },
  akt3_schlafende: { fahrt: [1.03, [960, 540], 1.22, [990, 560]], licht: [l(955, 110, 420, KALT, .16)] },
  akt1_danach: { fahrt: [1.3, [560, 520], 1.04, [1100, 480]], licht: [l(758, 745, 420, KERZE, .2)] },
  akt2_danach: { fahrt: [1.3, [560, 520], 1.04, [960, 540]], licht: [l(480, 370, 460, [170, 200, 255], .22)] },
  akt3_danach: { fahrt: [1.35, [780, 580], 1.04, [960, 540]], licht: [l(810, 626, 460, FEUER, .28)], glut: [18, [255, 150, 60], '#ffe2b0'] },
  finale_zwei_kerzen: { fahrt: [1.3, [800, 420], 1.05, [960, 500]], licht: [l(708, 205, 460, KERZE, .24), l(1160, 514, 130, KERZE, .18)] },
  finale_tee: { fahrt: [1.03, [960, 540], 1.35, [900, 470]], licht: [l(305, 443, 280, KERZE, .2), l(1655, 443, 280, KERZE, .2), l(1128, 583, 150, KERZE, .2)] },
};
export const AKTE: Record<AktNr, Akt> = [
  { nr: 'Akt 1', name: 'Das Land', titel: { bild: 'akt1_titel', text: 'Die Tinte läuft durch Wald und Felder, und sie läuft bergauf.<br>Irgendwo dort oben muss sie herkommen.', nebel: .14, ...BILDER.akt1_titel! }, ersatz: '2_bosse' },
  { nr: 'Akt 2', name: 'Die Herren', titel: { bild: 'akt2_titel', text: 'Sie haben die Welt unter sich aufgeteilt.<br>In jedem Turm brennt Licht. Eingeladen ist hier keiner.', nebel: .14, ...BILDER.akt2_titel! }, ersatz: '2_neue_bosse' },
  { nr: 'Akt 3', name: 'Der Preis', titel: { bild: 'akt3_titel', text: 'An jeder Tür hängt ein Vertrag.<br>Unterschrieben haben alle. Gelesen hat ihn vorher niemand.', nebel: .14, ...BILDER.akt3_titel! }, ersatz: '2_letzte_bosse' },
  { nr: 'Finale', name: 'Die letzte Kerze', titel: UNTERWEGS.hoehle },
];
export const aktVon = (c: ChefId): AktNr => etappe(c).stufe;
/** „Akt 2: Die Herren“, auf dem langen Weg dazu der wievielte Boss dieses Akts. */
export function aktName(route: readonly ChefId[], i: number): string {
  const s = aktVon(route[i]!), im = route.filter(c => aktVon(c) === s), a = AKTE[s]; return `${a.nr}: ${a.name}${im.length > 1 ? `, Boss ${im.indexOf(route[i]!) + 1} von ${im.length}` : ''}`;
}
/** Eine Szene. `orte`: nur dort, sonst überall im Akt. `nach`: erst, wenn das schon gesehen wurde (Namen aus `save.set.intros`). */
export interface Szene { id: string; seite: Seite; orte?: Schauplatz[]; nach?: string; }
const sz = (bild: string, text: string, mehr: Partial<Omit<Szene, 'id' | 'seite'>> = {}): Szene => ({ id: `unterwegs-${bild}`, seite: { bild, text, nebel: .1, ...(BILDER[bild] ?? { fahrt: ruhe }) }, ...mehr });
const alt = (k: keyof typeof UNTERWEGS, orte?: Schauplatz[]): Szene => ({ id: `unterwegs-${k}`, seite: UNTERWEGS[k], ...(orte ? { orte } : {}) });
const TOT = 'niederlage-tod';
/** Mitte eines Akts: Es kommt die erste, die man noch nicht kennt. Was zum roten Faden gehört, steht vorn. */
export const MITTE: Record<AktNr, Szene[]> = [
  [
    sz('akt1_stummel', 'Neben dem Alten steht noch eine Kerze, sehr kurz schon.<br>Als ihr hinseht, rückt er sie hinter sich.', { nach: TOT }),
    sz('akt1_reh', 'Das Reh trinkt weiter. Vorn ist es schon gezeichnet.<br>Gemerkt hat es das noch nicht.'),
    sz('akt1_fensterladen', 'Im Dorf heißt es, man soll die Gezeichneten nicht ansehen.<br>Alle sehen hin.'),
    alt('steg', ['wald', 'teich', 'birken', 'dorn']),
    sz('akt1_brot', 'Ein Brot, zwei Hälften, drei Hungrige.<br>Der Welpe hat so eine Art zu schauen.'),
  ], [
    sz('akt2_buch', 'Hier haben sie alle einmal gestanden, jeder auf seiner Seite.<br>Ein Umriss mehr, als Rotkappe lieb ist.'),
    sz('akt2_spiegel', 'Der Spiegel zeigt, wie es beim letzten Mal ausging.<br>Höflich ist er nicht.', { nach: TOT }),
    sz('akt2_tafel', 'Sie haben die Welt schon verteilt.<br>Gestritten wird nur noch um den Rand.'),
    alt('schloss', ['schloss', 'dach']),
    sz('akt2_magd', '„Zweite Tür links“, flüstert sie.<br>„Und ich war nie hier.“'),
  ], [
    sz('akt3_unterschrift', 'Unter einem der Verträge klebt Ruß.<br>Die Handschrift kennt ihr. Sie gehört dem Alten am Feuer.', { nach: 'unterwegs-akt1_stummel' }),
    sz('akt3_schalter', 'Drei Buchhalter, eine Kasse.<br>Es fehlt ein Zahn.'),
    sz('akt3_schlafende', 'Eine ganze Stadt ist eingeschlafen, wo sie gerade saß.<br>Der Trommler hat noch nie so leise gehen müssen.'),
    alt('rast'),
  ], [],
];
/** Nach dem Boss, je Akt einmal überhaupt: Was dort wieder echt geworden ist. */
export const DANACH: Record<AktNr, Szene[]> = [
  [sz('akt1_danach', 'Wo eben noch jemand stand, ist wieder Wiese.<br>Die Tinte fliegt davon, alles in dieselbe Richtung.')],
  [sz('akt2_danach', 'Jemand zieht die Vorhänge auf.<br>Seit wann es wieder Tage gibt, weiß keiner.')],
  [sz('akt3_danach', 'Papier brennt gut.<br>Verträge brennen besser.')], [],
];
/** Am letzten Feuer vor Gevatter Tod, eine nach der anderen. */
export const VOR_TOD: Szene[] = [
  sz('finale_zwei_kerzen', 'Eure Kerze brennt noch lang.<br>Die daneben hat das bezahlt, jedes Mal ein Stück.', { nach: TOT }),
  sz('finale_tee', 'Er hat Tee gemacht.<br>Die zweite Tasse ist noch warm.'),
];
/** In dieser Spalte der Karte liegt die Mitte eines Akts. */
export const MITTE_SPALTE = 4;
export const offen = (l: readonly Szene[], gesehen: readonly string[], ort: Schauplatz, da: (bild: string) => boolean): Szene[] => l.filter(s => !gesehen.includes(s.id) && da(s.seite.bild) && (!s.orte || s.orte.includes(ort)) && (!s.nach || gesehen.includes(s.nach)));
