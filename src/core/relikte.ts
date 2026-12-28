/**
 * Relikte und verbesserte Karten. Ohne Grafik.
 * Relikte ändern die Regeln, nach denen Ketten laufen, und sind selbst nie ein Glied. Man behält alle bis zum Ende des Runs.
 * Nur die stärksten (`haken`) haben einen Nachteil. Jedes ist ein greifbarer Gegenstand. Zahlen stehen in `RB`.
 */
import type { CardId, Sig } from './data.ts';

export type RelikId = 'uhr' | 'stummel' | 'schuh' | 'fingerhut' | 'zahnrad' | 'spiegel' | 'pfeife' | 'nagel' | 'puppe' | 'flakon' | 'zunder' | 'gabel' | 'beutel' | 'laterne' | 'blatt' | 'wuerfel'
  | 'herz' | 'maske' | 'kranz' | 'augen' | 'blei';
export interface Relikt { id: RelikId; name: string; text: string; /** Der Nachteil, nur bei den stärksten. */ haken?: string; /** Wird nur angeboten, wenn eine Karte oder Truppe das erzeugt. */ braucht?: Sig; }

export const RB = {
  uhrAb: 8, schuh: .25, blutung: 9, klick: 3.5, pfeife: 10, puppe: 2, blitz: 5, blitzMal: 3, stoss: 1, zaehne: 1.5, ruhe: 2, karten: 4, chance: .15, chanceMax: .95,
  herz: 1 / 3, maske: 1.7, kranz: 1.3, kranzPreis: .08, blei: 1.8,
};
const p = (x: number) => Math.round(x * 100);
export const RELIKTE: Record<RelikId, Relikt> = {
  uhr:       { id: 'uhr', name: 'Stehengebliebene Taschenuhr', text: `Nach jeder Kette ab ${RB.uhrAb} Gliedern schlägst du sofort noch einmal zu.` },
  stummel:   { id: 'stummel', name: 'Kerzenstummel', text: 'Schaden, der über den Tod eines Gegners hinausgeht, springt auf den nächsten.' },
  schuh:     { id: 'schuh', name: 'Einzelner Kinderschuh', text: `Für jeden freien Platz in deiner Truppe schlägst du ${p(RB.schuh)} % schneller zu. Fällt jemand im Kampf, zählt das sofort.` },
  fingerhut: { id: 'fingerhut', name: 'Blutiger Fingerhut', text: `Gegner können ${RB.blutung} statt 5 Blutungen gleichzeitig haben.`, braucht: 'blutung' },
  zahnrad:   { id: 'zahnrad', name: 'Rostiges Zahnrad', text: 'Dein Extraschlag per Klick ist doppelt so schnell wieder bereit.' },
  spiegel:   { id: 'spiegel', name: 'Gesprungener Handspiegel', text: 'In deiner ersten Kette jedes Kampfs darf jedes Glied einmal öfter auslösen.' },
  pfeife:    { id: 'pfeife', name: 'Knochenpfeife', text: `In den ersten ${RB.pfeife} Sekunden jedes Kampfs handeln deine Truppen doppelt so oft.`, braucht: 'trupp' },
  nagel:     { id: 'nagel', name: 'Sargnagel', text: 'Dein erster Hieb auf jeden Gegner trifft immer kritisch.' },
  puppe:     { id: 'puppe', name: 'Strohpuppe', text: `Die ersten zwei Angriffe auf dich in jedem Kampf treffen die Puppe statt dich.` },
  flakon:    { id: 'flakon', name: 'Versiegeltes Fläschchen', text: 'Dein Gift verfliegt nur noch halb so schnell.', braucht: 'gift' },
  zunder:    { id: 'zunder', name: 'Verkohlte Zunderdose', text: 'Ein Feuerstoß trifft auch die Nachbarn mit voller Kraft.', braucht: 'feuer' },
  gabel:     { id: 'gabel', name: 'Verschmorte Gabel', text: `Jeder ${RB.blitz}. Blitz schlägt dreimal so hart ein.`, braucht: 'blitz' },
  beutel:    { id: 'beutel', name: 'Beutel aus Haut', text: `Jeder Sieg bringt ${p(RB.zaehne - 1)} % mehr Zähne.` },
  laterne:   { id: 'laterne', name: 'Blinde Laterne', text: 'Nach jedem Sieg erholst du dich doppelt so gut.' },
  blatt:     { id: 'blatt', name: 'Angenagtes Kartenblatt', text: `Bei jeder normalen Kartenwahl liegen ${RB.karten} statt drei Karten vor dir.` },
  wuerfel:   { id: 'wuerfel', name: 'Gezinkter Würfel', text: `Unsichere Antworten in Ereignissen klappen ${p(RB.chance)} % öfter.` },
  herz:      { id: 'herz', name: 'Herz im Einmachglas', text: 'Jedes Glied deiner Ketten darf einmal öfter auslösen.', haken: 'Du verlierst sofort ein Drittel deines Höchstlebens.' },
  maske:     { id: 'maske', name: 'Henkersmaske', text: `Deine Hiebe treffen ${p(RB.maske - 1)} % härter.`, haken: 'Du bekommst keine Schilde mehr.' },
  kranz:     { id: 'kranz', name: 'Dornenkranz', text: `Alles, was du und deine Truppen tun, macht ${p(RB.kranz - 1)} % mehr Schaden.`, haken: `Jeder Kampf kostet dich zu Beginn ${p(RB.kranzPreis)} % deines Höchstlebens.` },
  augen:     { id: 'augen', name: 'Halskette aus Augen', text: 'Deine Truppen handeln doppelt so oft.', haken: 'Ihr großer Moment braucht doppelt so lange.', braucht: 'trupp' },
  blei:      { id: 'blei', name: 'Bleihandschuh', text: 'Jeder deiner Hiebe trifft alle Gegner voll.', haken: 'Von selbst schlägst du nur noch gut halb so oft zu.' },
};
/** Zurzeit findet man keine Relikte: Ihre Wirkungen werden zu Fähigkeiten der Gefährten. An allen Fundorten gibt es solange eine verbesserte Karte. */
export const RELIKTE_AN: boolean = false;
export const RELIK_IDS = Object.keys(RELIKTE) as RelikId[];

/** Verbesserte Karten: `mal` vervielfacht die Zahl der Karte (oder ersetzt sie, siehe `combat.ts`), `text` sagt, was sich ändert. */
export const PLUS: Record<CardId, { mal: number; text: string }> = {
  klinge: { mal: 2, text: 'Das Ziel blutet doppelt' }, adern: { mal: 2, text: 'Zwei Tropfen extra' }, durst: { mal: 1.6, text: 'Heilt 60 % mehr' }, henker: { mal: 3, text: 'Schon beim dritten Treffer' },
  ansteckung: { mal: 5, text: 'Springt auf alle Gegner' }, gewitter: { mal: 1.6, text: 'Der Blitz trifft 60 % härter' }, himmel: { mal: 1.6, text: 'Die Blitze treffen 60 % härter' }, wunde: { mal: 2, text: 'Das Ziel blutet doppelt' },
  groll: { mal: 1.5, text: 'Der Hieb trifft um die Hälfte härter' }, funke: { mal: 1.6, text: 'Der Blitz trifft 60 % härter' }, rausch: { mal: 1.6, text: 'Der Hieb trifft 60 % härter' }, ernte: { mal: 1.6, text: 'Heilt 60 % mehr' },
  vergeltung: { mal: 1.6, text: 'Der Hieb trifft 60 % härter' }, haut: { mal: 2, text: 'Doppelt so viel Schild' }, ueberfluss: { mal: 1.5, text: 'Der Rest wird dreifach zum Schild' }, funkenpanzer: { mal: 1.6, text: 'Der Blitz trifft 60 % härter' },
  schwer: { mal: 1.6, text: 'Der Schild zählt 60 % mehr' }, scherben: { mal: 1.6, text: 'Die Scherben treffen 60 % härter' }, flink: { mal: 1.7, text: 'Du schlägst 60 % schneller zu' }, schleif: { mal: 1.6, text: '24 Schaden mehr' },
  auge: { mal: 1.5, text: 'Fast jeder zweite Schlag trifft kritisch' }, fell: { mal: 1.75, text: 'Jeder Treffer tut um 7 weniger weh' }, trommel: { mal: 1.25, text: 'Gefährten laden sich um zwei Drittel schneller auf' }, giftklinge: { mal: 1.5, text: 'Um die Hälfte mehr Gift' }, krallen: { mal: 1.67, text: 'Zwei Drittel mehr Gift' },
  doppel: { mal: 1.6, text: 'Der Hieb trifft 60 % härter' }, schwung: { mal: 1, text: 'Auch der dritte wird voll getroffen' }, fahrt: { mal: 1.5, text: 'Jeder Schlag beschleunigt dich um die Hälfte mehr' }, gnade: { mal: 1.5, text: 'Tötet schon bei einem Fünftel Leben' }, meute: { mal: 2, text: 'Schon beim zweiten Schlag' },
  schnitt: { mal: 5 / 3, text: 'Blutet fünffach statt dreifach' }, donnerauge: { mal: 1.6, text: 'Der Blitz trifft 60 % härter' }, eiter: { mal: 1.5, text: 'Um die Hälfte mehr Gift' }, sporen: { mal: 1.5, text: 'Beim Springen wächst das Gift um die Hälfte' }, giftblitz: { mal: 1.6, text: 'Dieser Takt schadet 60 % mehr' },
  brandaxt: { mal: 1.5, text: 'Um die Hälfte mehr Hitze' }, fackel: { mal: 1.6, text: '60 % mehr Hitze' }, oel: { mal: 1.5, text: 'Um die Hälfte mehr Hitze' }, funkenflug: { mal: 1.5, text: 'Um die Hälfte mehr Hitze' }, blitzbrand: { mal: 1.5, text: 'Um die Hälfte mehr Hitze' },
  kochblut: { mal: 1.5, text: 'Die Blutung platzt um die Hälfte stärker' }, stichflamme: { mal: 1.5, text: 'Verpufft um die Hälfte stärker' }, lunte: { mal: 1.4, text: 'Doppelt so starker Feuerstoß' }, phoenix: { mal: 1.5, text: 'Heilung und Hieb um die Hälfte stärker' },
  aderlass: { mal: 1.5, text: 'Dreimal so oft' }, sturmauge: { mal: 1.5, text: 'Der zweite Einschlag trifft 50 % härter' }, pestbeule: { mal: 1.34, text: 'Gift schadet doppelt' }, bollwerk: { mal: 1.5, text: 'Dreimal so viel Schild' },
  klingentanz: { mal: 1.5, text: 'Der zweite Hieb trifft 50 % härter' }, scharfrichter: { mal: 4 / 3, text: 'Vierfacher Schaden' }, leitwolf: { mal: 2, text: 'Es greifen noch zwei Gefährten an' }, zehren: { mal: 1.5, text: 'Dreimal so stark' },
  crescendo: { mal: 1.5, text: '22 % je Glied' }, blutmond: { mal: 1.5, text: 'Der Hieb trifft 50 % härter' }, himmelszorn: { mal: 1.6, text: 'Die Blitze treffen 60 % härter' }, pestbombe: { mal: 1.5, text: 'Platzt um die Hälfte stärker' },
  wirbel: { mal: 3, text: 'Schon beim dritten Schlag' }, zweites: { mal: 2, text: 'Du stehst mit vollem Leben auf' }, nachhall: { mal: 2, text: 'Jedes Glied sogar dreimal' }, glocke: { mal: 1.6, text: 'Trifft 60 % härter' }, schwarz: { mal: 1.5, text: 'Kurz vor dem Tod zweieinhalbmal so viel Schaden' },
  wachsklinge: { mal: 2, text: 'Doppelt so viel Hitze' }, heisswachs: { mal: 1.75, text: 'Drei Viertel mehr Hitze' }, laternenglas: { mal: 1.75, text: 'Drei Viertel mehr Schild' }, dochtschere: { mal: 1.5, text: 'Drei Kerzen gehen an' }, ewigeslicht: { mal: 4 / 3, text: 'Vier Kerzen bleiben an' },
  gezinkt: { mal: 1.2, text: 'Kopf in neun von zehn Kämpfen' }, kehrseite: { mal: 1.5, text: 'Bei Zahl macht alles zweieinhalbmal so viel Schaden' }, straehne: { mal: 2, text: 'Jede Karte darf sogar zweimal mehr auslösen' }, russgewitter: { mal: 1.6, text: 'Die Blitze treffen 60 % härter' }, doppeltnichts: { mal: 4 / 3, text: 'Bei Kopf vierfacher Schaden für die ganze Kette' },
  frischeerde: { mal: 1.75, text: 'Drei Viertel mehr Ladung' }, leichengift: { mal: 1.6, text: '60 % mehr Gift' }, faulboden: { mal: 6, text: 'Schon beim sechsten Mal' }, massengrab: { mal: 1.6, text: 'Alle drei treffen 60 % härter' }, keinerliegt: { mal: 1.75, text: 'Sie schlagen um drei Viertel härter zu' },
  feinenadel: { mal: 2, text: 'Beide bluten vierfach' }, flickwerk: { mal: 1.75, text: 'Drei Viertel mehr Schild' }, doppelnaht: { mal: 2, text: 'Der zweite blutet doppelt' }, kupferfaden: { mal: 1.6, text: 'Der Blitz trifft 60 % härter' }, meisterschere: { mal: 5, text: 'Schon nach fünf Stichen' },
  reisszahn: { mal: 1.75, text: 'Drei Viertel mehr Schaden am Nachbarn' }, korb: { mal: 1.75, text: 'Drei Viertel mehr Heilung' }, vomweg: { mal: 1.5, text: 'Sie zählt dreifach' }, grossezaehne: { mal: 1.6, text: 'Der Biss trifft 60 % härter' }, wolfsstunde: { mal: 1.25, text: 'Er beißt noch ein Viertel härter zu' },
  trommelwirbel: { mal: 1.4, text: 'Sie kommen fast dreimal so schnell' }, gleichschritt: { mal: 1, text: 'Zwei Gefährten greifen mit an' }, donnerfell: { mal: 1.6, text: 'Der Blitz trifft 60 % härter' }, zugabe: { mal: 1.5, text: 'Die Zugabe trifft 50 % härter' }, generalmarsch: { mal: 1.4, text: 'Sie kommt 40 % stärker zurück' },
};
