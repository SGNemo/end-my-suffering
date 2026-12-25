/** Die Geschichte in Worten: Anime-Helden kommen in eine fotorealistische Welt, um sie von den Anime-Bossen zu retten. Jemand hat sie durch Zeit und Dimensionen geschickt (hier: der Alte am Feuer).
 *  Sterben sie, dreht er die Zeit zurück, und sie versuchen es mit neuem Wissen noch einmal. Hier stehen nur Texte und Bildnamen, gezeigt wird sie von `geschichte.ts`. */
import type { Schauplatz } from '../core/map.ts';
type P = [number, number];
/** Ein Bild der Geschichte, Datei `assets/p_story_<bild>.webp`. Alle Orte in Punkten eines Bilds von 1920 × 1080. */
export interface Seite {
  bild: string; text: string; /** Vorher dreht sich die Zeit zurück. */ zurueck?: true; /** Bild, in das die Seite nach einem Moment übergeht (die Kerze geht aus). */ dann?: string;
  /** Langsame Fahrt: Vergrößerung und Bildmitte am Anfang und am Ende. */ fahrt: [number, P, number, P];
  /** Lichter, die ruhig atmen: Ort, Radius, Farbe, Stärke. */ licht?: { x: number; y: number; r: number; f: [number, number, number]; k: number }[];
  /** Nebel (Stärke) und Glut (Zahl der Funken, Farbe). */ nebel?: number; glut?: [number, [number, number, number], string];
}
export const ANFANG: Seite[] = [
  { bild: '1_welt_bricht', text: 'Eines Nachts riss auf dem Marktplatz die Wirklichkeit ein. Es klang wie Papier.<br>Heraus lief Tinte, und was sie berührte, war danach nur noch gezeichnet.', fahrt: [1.02, [960, 545], 1.14, [1110, 560]], licht: [{ x: 1130, y: 340, r: 430, f: [150, 95, 255], k: .22 }, { x: 1110, y: 860, r: 340, f: [130, 90, 230], k: .10 }], nebel: .12, glut: [12, [160, 120, 255], '#e6dcff'] },
  { bild: '2_bosse', text: 'Mit der Tinte kamen sie. Jeder nahm sich ein Stück der Welt: das Moor, das Schloss, die Stadt.<br>Gefragt haben sie niemanden.', fahrt: [1.16, [700, 480], 1.10, [1220, 480]], nebel: .5 },
  { bild: '3_ankunft', text: 'Was gezeichnet ist, lässt sich nur von Gezeichneten vertreiben.<br>Also schickte ein Alter am Feuer Helden durch Zeit und Dimensionen. Er sagte, es eilt.', fahrt: [1.03, [960, 540], 1.15, [980, 520]], licht: [{ x: 980, y: 330, r: 520, f: [190, 150, 255], k: .28 }], nebel: .3, glut: [16, [255, 170, 80], '#ffe2b0'] },
];
export const SIEG: Seite[] = [
  { bild: '4_sieg', text: 'Gevatter Tod hält die Tür auf und nickt. „Man sieht sich“, sagt er.<br>Es klingt fast höflich.', fahrt: [1.14, [900, 440], 1.04, [930, 520]], licht: [{ x: 850, y: 120, r: 620, f: [255, 205, 120], k: .30 }], glut: [14, [255, 180, 90], '#ffe9c0'] },
  { bild: '5_welt_gerettet', text: 'In der Stadt gehen die Fenster auf. Jemand beschwert sich über den Lärm.<br>Der Alte am Feuer nickt und schickt seine Helden nach Hause. Bis es wieder nach Papier klingt.', fahrt: [1.14, [820, 560], 1.03, [960, 540]], licht: [{ x: 1500, y: 0, r: 900, f: [255, 214, 150], k: .16 }] },
];
/** Beim ersten gescheiterten Run nach der Auswertung, danach dreht sich nur noch kurz die Zeit zurück. Ihr erstes Bild steht immer hinter der Auswertung. */
export const NIEDERLAGE: Seite[] = [
  { bild: '6_niederlage', text: 'Das Feuer ist fast aus. Im nassen Laub liegt nur noch, was ihr getragen habt.<br>Jemand kommt, um euch abzuholen. Er war schon unterwegs.', fahrt: [1.12, [900, 500], 1.03, [960, 540]], licht: [{ x: 445, y: 300, r: 360, f: [255, 120, 40], k: .30 }], nebel: .3, glut: [6, [255, 130, 40], '#ffd890'] },
  { bild: '7_tod_weit', text: 'Für jeden, der lebt, brennt bei Gevatter Tod eine Kerze.<br>Eure hat er sich schon herausgesucht.', fahrt: [1.03, [960, 540], 1.24, [960, 420]], glut: [8, [255, 170, 80], '#ffe2b0'] },
  { bild: '8_tod', dann: '9_tod_aus', text: '„Es ist Zeit“, sagt er und senkt den Löscher.<br>Der Alte am Feuer hört das und greift in die Glut. Zeit hat er noch.', fahrt: [1.02, [960, 540], 1.12, [1100, 500]], licht: [{ x: 1110, y: 642, r: 420, f: [255, 160, 70], k: .30 }] },
  { bild: '3_ankunft', zurueck: true, text: '„Noch einmal“, sagt der Alte. Für die Welt ist nichts davon geschehen.<br>Nur ihr wisst noch, was euch umgebracht hat.', fahrt: [1.15, [980, 520], 1.03, [960, 540]], licht: [{ x: 980, y: 330, r: 520, f: [255, 190, 120], k: .26 }], nebel: .3, glut: [16, [255, 170, 80], '#ffe2b0'] },
];
/** Was beim Zurückdrehen der Zeit rückwärts vorbeizieht: Zuerst brennt die gelöschte Kerze wieder. */
export const RUECKWAERTS = ['9_tod_aus', '8_tod', '2_bosse', '1_welt_bricht', '3_ankunft'];
/** Ein Satz über der Auswertung, je nachdem, wo der Run geendet hat. */
export const GEFALLEN: Record<Schauplatz, string> = {
  wald: 'Der Wald rückt wieder zusammen und tut so, als wäre nichts gewesen.',
  schloss: 'In den Spiegeln steht noch jemand, der so aussieht wie du. Er wartet.',
  dach: 'Auf den Dächern wird ein weiteres Fenster dunkel.',
  lebkuchen: 'Jemand räumt den Teller weg. Es riecht noch immer nach Zimt.',
  stadt: 'Hinter dem Fenster hat jemand aufgehört zu zählen.',
  schlaf: 'Die Dornen schließen sich, und es ist wieder Abend, wie seit hundert Jahren.',
  hoehle: 'Eine Kerze ist ausgegangen. Jemand stellt sie beiseite, falls man sie noch einmal braucht.',
};
