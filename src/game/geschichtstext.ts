/** Die Geschichte in Worten: Anime-Helden kommen in eine fotorealistische Welt, um sie von den Anime-Bossen zu retten. Jemand hat sie durch Zeit und Dimensionen geschickt (hier: der Alte am Feuer).
 *  Sterben sie, dreht er die Zeit zurück, und sie versuchen es mit neuem Wissen noch einmal. Hier stehen nur Texte und Bildnamen, gezeigt wird sie von `geschichte.ts`. */
import type { Schauplatz } from '../core/map.ts';
import type { TroopId } from '../core/data.ts';
import type { HeldId } from './helden.ts';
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
  { bild: '2_bosse', text: 'Mit der Tinte kamen sie. Gefragt haben sie niemanden.<br>Jeder nahm sich ein Stück der Welt: das Moor, das Schloss, die Stadt.', fahrt: [1.24, [760, 630], 1.01, [960, 540]], licht: [{ x: 1345, y: 110, r: 190, f: [230, 60, 190], k: .12 }, { x: 930, y: 380, r: 260, f: [170, 180, 210], k: .08 }], nebel: .2 },
  { bild: '2_neue_bosse', text: 'Danach kam noch jemand. Und noch jemand.<br>Sogar der Teufel war dabei. Er wirkte selbst überrascht.', fahrt: [1.2, [960, 400], 1.01, [960, 540]], licht: [{ x: 1185, y: 255, r: 440, f: [160, 90, 255], k: .2 }, { x: 1415, y: 735, r: 130, f: [90, 210, 255], k: .3 }], nebel: .14, glut: [10, [160, 120, 255], '#e6dcff'] },
  { bild: '2_letzte_bosse', text: 'Zuletzt kam der Rest. Einer davon war größer als die Häuser.<br>Im Dorf löschte man alle Lichter und war sehr still. Nur ein Fenster hat jemand vergessen.', fahrt: [1.4, [1180, 320], 1.01, [960, 540]], licht: [{ x: 96, y: 548, r: 190, f: [255, 165, 70], k: .26 }, { x: 600, y: 862, r: 170, f: [255, 200, 90], k: .22 }, { x: 860, y: 150, r: 420, f: [150, 180, 220], k: .12 }], nebel: .16 },
  { bild: '3_ankunft', text: 'Was gezeichnet ist, lässt sich nur von Gezeichneten vertreiben.<br>Also schickte ein Alter am Feuer Helden durch Zeit und Dimensionen. Er sagte, es eilt.', fahrt: [1.02, [960, 550], 1.14, [1000, 560]], licht: [{ x: 1038, y: 470, r: 250, f: [255, 150, 60], k: .30 }], nebel: .16, glut: [16, [255, 170, 80], '#ffe2b0'] },
];
export const SIEG: Seite[] = [
  { bild: '4_sieg', text: 'Gevatter Tod hält die Tür auf und nickt. „Man sieht sich“, sagt er.<br>Es klingt fast höflich.', fahrt: [1.02, [960, 540], 1.14, [1060, 510]], licht: [{ x: 1440, y: 300, r: 520, f: [255, 214, 140], k: .16 }], glut: [10, [255, 200, 110], '#ffe9c0'] },
  { bild: '5_welt_gerettet', text: 'In der Stadt ist wieder Morgen. Jemand beschwert sich über den Lärm.<br>Der Alte am Feuer schickt seine Helden nach Hause. Bis es wieder nach Papier klingt.', fahrt: [1.02, [960, 545], 1.2, [860, 620]], licht: [{ x: 620, y: 160, r: 700, f: [255, 220, 160], k: .12 }] },
];
/** Nach dem langen Weg sind alle Bosse fort: Statt des Morgens in der Stadt sitzen die Helden noch einmal am Feuer. */
export const SIEG_LANG: Seite[] = [
  SIEG[0]!,
  { bild: '5_ende_lang', text: 'In der Nacht danach sitzen sie noch einmal am Feuer. Zu vertreiben ist niemand mehr.<br>Der Kerzenprinz hat die Krone abgenommen. Sie war schwerer, als sie aussah.', fahrt: [1.4, [960, 694], 1.08, [960, 580]], licht: [{ x: 960, y: 905, r: 320, f: [255, 130, 50], k: .34 }, { x: 805, y: 595, r: 110, f: [255, 170, 80], k: .24 }, { x: 1305, y: 220, r: 460, f: [255, 190, 100], k: .1 }], nebel: .12, glut: [8, [255, 150, 60], '#ffe2b0'] },
];
/** Letztes Bild nach jedem Sieg: was der Held tut, mit dem man gespielt hat. Im Dunkel der Bilder steht der Text. */
export const ENDE: Record<HeldId, Seite> = {
  prinz: { bild: 'ende_prinz', text: 'In jedem Fenster brennt wieder ein Licht. Der Kerzenprinz hat nachgezählt.<br>Das letzte aus seiner Krone gibt er einer Statue. Sie hat nicht darum gebeten.', fahrt: [1.03, [960, 545], 1.24, [1080, 470]], licht: [{ x: 1162, y: 440, r: 230, f: [255, 175, 80], k: .3 }, { x: 990, y: 255, r: 130, f: [255, 170, 80], k: .2 }], nebel: .1, glut: [5, [255, 170, 80], '#ffe9c0'] },
  grab: { bild: 'ende_grab', text: 'Ein Loch hat der Totengräber noch gegraben. Diesmal kommt ein Baum hinein.<br>Er bleibt sitzen, bis sich das erste Blatt rührt. Eilig hat er es nicht.', fahrt: [1.3, [700, 430], 1.02, [960, 540]], licht: [{ x: 1350, y: 520, r: 460, f: [255, 185, 95], k: .16 }, { x: 640, y: 278, r: 80, f: [80, 170, 255], k: .26 }], nebel: .18 },
  russ: { bild: 'ende_russ', text: 'Der Rußgänger sitzt auf dem höchsten Dach und hält seine Münze in der Hand.<br>Geworfen hat er sie heute nicht. Er will den Tag nicht verderben.', fahrt: [1.28, [820, 400], 1.02, [960, 540]], licht: [{ x: 872, y: 658, r: 100, f: [255, 200, 90], k: .34 }, { x: 1300, y: 290, r: 620, f: [215, 130, 200], k: .14 }], nebel: .1 },
  tromm: { bild: 'ende_tromm', text: 'Auf dem Feld liegen nur noch Fahnen. Die Trommel steht im Regenwasser, und auf ihrem Fell trinkt ein Spatz.<br>Der Trommler hat die Stöcke weggelegt. Er wartet, bis der Kleine fertig ist.', fahrt: [1.5, [800, 740], 1.02, [960, 540]], licht: [{ x: 990, y: 435, r: 380, f: [255, 190, 90], k: .22 }], nebel: .14 },
  rot: { bild: 'ende_rot', text: 'Rotkappe sitzt wieder vor Großmutters Haus. Der Korb ist doch noch angekommen.<br>Der Wolf schläft neben ihr, und diesmal lässt sie ihn.', fahrt: [1.45, [1250, 500], 1.03, [960, 540]], licht: [{ x: 1075, y: 255, r: 420, f: [255, 190, 100], k: .24 }], nebel: .10, glut: [4, [255, 170, 90], '#ffe2b0'] },
  schneid: { bild: 'ende_schneid', text: 'Einer musste den Riss wieder zunähen. Der Schneider hat rotes Garn genommen.<br>Man soll ruhig sehen, dass hier einmal etwas offen war.', fahrt: [1.5, [1000, 400], 1.03, [960, 540]], licht: [{ x: 930, y: 420, r: 420, f: [190, 205, 255], k: .22 }], glut: [6, [200, 210, 255], '#ffffff'] },
};
/** Der Alte und Gevatter Tod nach dem Sieg, sobald das Bild da ist. */
export const ALTE_FREUNDE: Seite = { bild: 'finale_alter_und_tod', text: 'Der Alte und der Tod kennen sich schon länger. Heute reden sie nicht über das Geschäft.<br>Die Kerze zwischen ihnen ist kurz. Aber sie brennt.', fahrt: [1.35, [960, 760], 1.03, [960, 540]], licht: [{ x: 961, y: 907, r: 420, f: [255, 140, 55], k: .26 }, { x: 868, y: 724, r: 130, f: [255, 190, 100], k: .24 }], nebel: .1, glut: [12, [255, 150, 60], '#ffe2b0'] };
/** Alle Seiten nach einem Sieg. */
export const nachSieg = (lang: boolean, held: HeldId, da: (bild: string) => boolean): Seite[] => [...(lang ? SIEG_LANG : SIEG), ...(da(ALTE_FREUNDE.bild) ? [ALTE_FREUNDE] : []), ENDE[held]];
/** Unterwegs, jedes Bild nur einmal überhaupt. Steg, Schloss, Rast und Höhle setzt `akte.ts` in die Akte, die Gefährten kommen, wenn zum ersten Mal drei mitziehen. */
export const UNTERWEGS = {
  steg: { bild: 'weg_moor', text: 'Weiter geht es über einen Steg. Wer ihn gebaut hat, ist nicht zurückgekommen.<br>Der Rußgänger geht voran. Er sagt, er habe Glück.', fahrt: [1.3, [820, 470], 1.04, [1000, 540]], licht: [{ x: 1066, y: 310, r: 230, f: [255, 180, 80], k: .22 }, { x: 1060, y: 1020, r: 160, f: [255, 150, 60], k: .14 }], nebel: .24 },
  schloss: { bild: 'weg_schloss', text: 'Das Tor steht offen. Das ist selten ein gutes Zeichen.<br>Auf den Stufen liegen Scherben. In jeder schaut einer von euch zurück, etwas zu spät.', fahrt: [1.25, [960, 440], 1.2, [960, 660]], licht: [{ x: 960, y: 330, r: 420, f: [255, 40, 40], k: .22 }, { x: 692, y: 600, r: 120, f: [255, 180, 80], k: .22 }], nebel: .2, glut: [8, [255, 70, 60], '#ffc0b0'] },
  rast: { bild: 'rast', text: 'Eine Nacht lang will niemand etwas von ihnen.<br>Der Egel sitzt ein Stück abseits. Gebeten hat ihn keiner darum, aber alle sind froh.', fahrt: [1.35, [970, 640], 1.02, [960, 545]], licht: [{ x: 970, y: 740, r: 380, f: [255, 140, 55], k: .28 }, { x: 770, y: 272, r: 110, f: [180, 90, 255], k: .22 }], nebel: .12, glut: [14, [255, 150, 60], '#ffe2b0'] },
  hoehle: { bild: 'weg_hoehle', text: 'Das hier ist die letzte Höhle. Drinnen brennt für jeden, der lebt, eine Kerze.<br>Der Kerzenprinz hat seine eigenen mitgebracht.', fahrt: [1.02, [960, 545], 1.2, [930, 430]], licht: [{ x: 880, y: 190, r: 260, f: [255, 180, 80], k: .26 }], nebel: .16, glut: [6, [255, 180, 90], '#ffe9c0'] },
  meute: { bild: 'meute', text: 'Drei sollten mitkommen.<br>Dass die anderen trotzdem nachlaufen, war nicht abgesprochen.', fahrt: [1.25, [960, 420], 1.01, [960, 540]], licht: [{ x: 1104, y: 90, r: 260, f: [170, 200, 240], k: .16 }, { x: 1416, y: 316, r: 130, f: [190, 90, 255], k: .26 }], nebel: .24 },
  meute_neu: { bild: 'meute_neu', text: 'Einer hat nur einen Flügel, vom Pferd ist bloß der Kopf geblieben.<br>Über die Brücke wollten sie trotzdem alle mit.', fahrt: [1.28, [1120, 430], 1.01, [960, 540]], licht: [{ x: 715, y: 529, r: 120, f: [70, 235, 140], k: .24 }, { x: 1351, y: 219, r: 130, f: [255, 130, 40], k: .28 }, { x: 1260, y: 395, r: 110, f: [150, 210, 255], k: .22 }, { x: 490, y: 259, r: 150, f: [190, 205, 235], k: .16 }], nebel: .22 },
} satisfies Record<string, Seite>;
/** Beim dritten Gefährten: Ist einer von der Brücke dabei, kommt ihr Bild, sonst das der ersten neun. */
const BRUECKE: readonly TroopId[] = ['falada', 'reh', 'schwan', 'zinn', 'maeher'];
export const meute = (dabei: readonly TroopId[]): keyof typeof UNTERWEGS => dabei.some(t => BRUECKE.includes(t)) ? 'meute_neu' : 'meute';
/** Beim ersten gescheiterten Run nach der Auswertung, danach dreht sich nur noch kurz die Zeit zurück. Ihr erstes Bild steht immer hinter der Auswertung. */
export const NIEDERLAGE: Seite[] = [
  { bild: '6_niederlage', text: 'Das Feuer ist fast aus. Weiter seid ihr diesmal nicht gekommen.<br>Jemand kommt, um euch abzuholen. Er war schon unterwegs.', fahrt: [1.18, [960, 620], 1.03, [960, 530]], licht: [{ x: 967, y: 765, r: 260, f: [255, 110, 40], k: .28 }, { x: 960, y: 318, r: 150, f: [255, 140, 60], k: .26 }], nebel: .2, glut: [6, [255, 130, 40], '#ffd890'] },
  { bild: '7_tod_weit', text: 'Für jeden, der lebt, brennt bei Gevatter Tod eine Kerze.<br>Eure hat er sich schon herausgesucht.', fahrt: [1.03, [960, 540], 1.24, [960, 420]], glut: [8, [255, 170, 80], '#ffe2b0'] },
  { bild: '8_tod', dann: '9_tod_aus', text: '„Es ist Zeit“, sagt er und senkt den Löscher.<br>Bei ihm ist es immer Zeit.', fahrt: [1.02, [960, 540], 1.12, [1100, 500]], licht: [{ x: 1110, y: 642, r: 420, f: [255, 160, 70], k: .30 }] },
  { bild: 'ofenhueter', text: 'Weit weg an einem Feuer hebt ein Alter den Kopf.<br>„Nein“, sagt er und greift in die Glut. Zeit hat er noch. Ein wenig.', fahrt: [1.04, [960, 540], 1.22, [1180, 420]], licht: [{ x: 1290, y: 980, r: 520, f: [255, 120, 45], k: .2 }], glut: [14, [255, 140, 60], '#ffd9a0'] },
  { bild: 'zeit_zurueck', zurueck: true, text: '„Noch einmal“, sagt der Alte. Für die Welt ist nichts davon geschehen.<br>Nur ihr wisst noch, was euch umgebracht hat.', fahrt: [1.2, [1040, 610], 1.03, [970, 550]], licht: [{ x: 980, y: 700, r: 330, f: [255, 170, 70], k: .26 }, { x: 980, y: 890, r: 240, f: [255, 130, 50], k: .24 }], nebel: .16, glut: [16, [255, 170, 80], '#ffe2b0'] },
];
/** Was beim Zurückdrehen der Zeit rückwärts vorbeizieht: Zuerst brennt die gelöschte Kerze wieder. */
export const RUECKWAERTS = ['9_tod_aus', '8_tod', '2_bosse', '1_welt_bricht', 'zeit_zurueck'];
/** Ein Satz über der Auswertung, je nachdem, wo der Run geendet hat. */
export const GEFALLEN: Record<Schauplatz, string> = {
  wald: 'Der Wald rückt wieder zusammen und tut so, als wäre nichts gewesen.',
  schloss: 'In den Spiegeln steht noch jemand, der so aussieht wie du. Er wartet.',
  dach: 'Auf den Dächern wird ein weiteres Fenster dunkel.',
  theater: 'Der Vorhang fällt. In der ersten Reihe klatscht jemand, sehr langsam.',
  lebkuchen: 'Jemand räumt den Teller weg. Es riecht noch immer nach Zimt.',
  stadt: 'Hinter dem Fenster hat jemand aufgehört zu zählen.',
  ballsaal: 'Die Tänzerin dreht sich weiter, über die Kerze hinweg, im Kreis, immer im Kreis.',
  thronsaal: 'Der Kater ritzt einen letzten Strich in den Thron und setzt den Hut wieder auf.',
  kueste: 'Draußen schlagen die Wellen gegen das Holz. Sie wünscht sich schon den Nächsten.',
  speicher: 'Oben auf dem Speicher wird es still. Dann trippelt es, erst eine Maus, dann alle.',
  gruft: 'Der Geist sucht zwischen den Regalen, bis er eine Flasche in deiner Größe findet.',
  hoelle: 'Der Teufel lehnt sich zurück und schreibt deinen Namen ins Buch, ganz unten, mit Bleistift.',
  schlaf: 'Die Dornen schließen sich, und es ist wieder Abend, wie seit hundert Jahren.',
  winter: 'Über deinen Spuren liegt schon neuer Schnee. Neben seinen liegt nie welcher.',
  hohlweg: 'Auf der Straße dreht sich ein Rad, ganz langsam, und bleibt dann stehen.',
  dorf: 'Er macht einen einzigen Schritt und ist sieben Meilen weiter. Im letzten Haus löscht jemand schnell das Licht.',
  dorn: 'In den Dornen hängt eine Laterne mehr. Weiter hinten spielt wieder jemand Dudelsack.',
  rosen: 'Im Garten blühen zwei Rosenbüsche. An einem hängt jetzt eine Blüte mehr.',
  brunnen: 'Er nimmt die goldene Kugel auf den Arm und klopft noch einmal an die Tür. Niemand macht auf.',
  machandel: 'In der Küche ist noch gedeckt. Ein Platz mehr, seit heute Nacht.',
  birken: 'Im Zelt der Jäger brennt noch Licht. Eine Lanze mehr steckt im Boden.',
  teich: 'Am Ufer steht ein Paar Schuhe mehr. Es sind deine.',
  hoehle: 'Eine Kerze ist ausgegangen. Jemand stellt sie beiseite, falls man sie noch einmal braucht.',
};
