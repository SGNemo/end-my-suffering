/**
 * Fähigkeiten der Gefährten. Ohne Grafik.
 * Kein Gefährte handelt nach der Uhr: Er kommt bei jedem wievielten eigenen Schlag (`every` in `TROOPS`) oder wenn die Kette ihn ruft.
 * Dazu hat jeder eine passive Fähigkeit, die immer wirkt, solange er steht, und einen großen Moment. Den laden bestimmte Glieder deiner
 * Ketten auf. Ist er voll, kommt er von allein am Ende der Kette, höchstens einer je Kette. Jede der beiden lässt sich im Run einmal ausbauen.
 */
import type { TroopId } from './data.ts';
import type { RelikId } from './relikte.ts';

export type Art = 'passiv' | 'aktiv';
export interface Gabe { text: string; /** Was der Ausbau ändert. */ plus: string; }
/** Name der passiven Regel. Sechs davon stammen von Relikten, die dasselbe tun. */
export type Regelname = RelikId | 'giftkrit' | 'gebein' | 'saft' | 'fluegel' | 'lockt' | 'zeigt' | 'standhaft' | 'scheu';
export interface Gefaehrte { /** Diese Regel fragt `combat.ts` mit `traegt()` ab. */ regel: Regelname; passiv: Gabe; aktiv: Gabe & { name: string; /** Wovon es sich auflädt. */ laedt: string; voll: number }; }

/** Zahlen der Gefährten. Mit `plus`: ausgebaut. */
export const G = {
  blutung: 9, blutungPlus: 14, blitz: 5, blitzPlus: 3, hiebe: 1, hiebePlus: 2, abfang: 2, abfangPlus: 4, sprungPlus: 1.6, ketten: 1, kettenPlus: 3,
  /** Ausgebaut braucht der große Moment so viel weniger Ladung. */ schneller: 2 / 3,
  /** Egel: Schaden je geplatzter Blutung, Anteil davon als Heilung. */ platzt: 11, heilt: .15,
  /** Priesterin: Schaden je Glied der Kette, mindestens und höchstens so viele Glieder, verteilt auf alle. */ gewitter: 11, mind: 4, hoechst: 12,
  /** Knecht: Schaden, wenn der Gegner zu groß zum Köpfen ist. */ kopf: 85,
  /** Kröte: so viele Angriffe, so viel davon zurück. */ schluckt: 3, spuckt: 1.3,
  /** Krähenhexe: So oft trifft Gift kritisch, und so viel Gift hat nach dem Schwarm jeder mindestens. */ giftkrit: .34, giftkritPlus: .5, schwarm: 10,
  /** Knochenritter: So viel Hitze bekommt, wer ihn trifft. Schaden des Flammenschwerts, verteilt auf alle. */ gebein: 5, gebeinPlus: 9, flamme: 42,
  /** Dornenranke: So viel Schild gibt ein Punkt Heilung über volles Leben hinaus. Schaden der Hecke je Gegner. */ saft: .7, saftPlus: 1.4, hecke: 20,
  /** Moorfunke: höchstens so viele Karten noch einmal. */ echo: 5,
  /** Schwanenbruder: Anteil des Abgefangenen, der zurückfliegt. Schwingenschlag: Schaden, verteilt auf alle, und Schild. */ fluegel: .6, fluegelPlus: 1.2, schwinge: 46, schwingeSchild: 14,
  /** Rehbrüderchen: So viele Angriffe lockt es auf sich. Quelle: so viele Schläge kommen doppelt so schnell. */ lockt: .08, locktPlus: .2, quelle: 3,
  /** Falada: Aufschlag auf den vordersten Gegner. Wahrheit: Aufschlag auf allen Schaden, so viele eigene Schläge lang. */ zeigt: .1, zeigtPlus: .2, wahrheit: .3, schlaege: 4,
  /** Zinnsoldat: höchstens dieser Anteil deines Lebens je Angriff. Schuss: Schaden, verteilt auf alle. */ standhaft: .2, standhaftPlus: .14, schuss: 56,
  /** Sensenscheuche: um so viel seltener greifen Gegner an. Ernte: Schaden, verteilt auf alle, und unter diesem Anteil Leben fällt jeder normale Gegner. */ scheu: 1.1, scheuPlus: 1.18, ernte: 40, reif: .25,
};
const p = (x: number) => Math.round(x * 100), aktiv = 'Lädt sich um ein Drittel schneller auf.';
export const GEFAEHRTEN: Record<TroopId, Gefaehrte> = {
  egel: { regel: 'fingerhut', passiv: { text: `Gegner können ${G.blutung} statt fünf Blutungen haben.`, plus: `Gegner können sogar ${G.blutungPlus} Blutungen haben.` },
    aktiv: { name: 'Aderlass', text: `Lässt alle Blutungen platzen und heilt dich um ${p(G.heilt)} % des Schadens.`, laedt: 'Blutungen', voll: 11, plus: aktiv } },
  priesterin: { regel: 'gabel', passiv: { text: `Jeder ${G.blitz}. Blitz trifft dreifach.`, plus: `Jeder ${G.blitzPlus}. Blitz trifft dreifach.` },
    aktiv: { name: 'Strafgericht', text: 'Ein Gewitter trifft alle. Je länger deine Kette war, desto stärker.', laedt: 'Blitze', voll: 8, plus: aktiv } },
  knecht: { regel: 'nagel', passiv: { text: 'Dein erster Hieb auf jeden Gegner trifft kritisch.', plus: 'Deine ersten zwei Hiebe auf jeden Gegner treffen kritisch.' },
    aktiv: { name: 'Kopf ab', text: 'Köpft den schwächsten Gegner. Bosse trifft er nur sehr hart.', laedt: 'deine Hiebe', voll: 9, plus: aktiv } },
  kroete: { regel: 'puppe', passiv: { text: 'Die ersten zwei Angriffe auf dich in jedem Kampf prallen ab.', plus: 'Die ersten vier Angriffe auf dich in jedem Kampf prallen ab.' },
    aktiv: { name: 'Großes Maul', text: `Schluckt die nächsten drei Angriffe und spuckt jeden sofort zurück.`, laedt: 'Treffer gegen dich', voll: 7, plus: aktiv } },
  wolf: { regel: 'stummel', passiv: { text: 'Überschüssiger Schaden springt auf den nächsten Gegner.', plus: 'Überschüssiger Schaden springt weiter und wird dabei um 60 % stärker.' },
    aktiv: { name: 'Geheul', text: 'Alle Gefährten greifen sofort an.', laedt: 'Angriffe deiner Gefährten', voll: 10, plus: aktiv } },
  irrlicht: { regel: 'spiegel', passiv: { text: 'In deiner ersten Kette jedes Kampfs darf jedes Glied einmal öfter auslösen.', plus: 'Das gilt für deine ersten drei Ketten.' },
    aktiv: { name: 'Echo', text: `Spielt bis zu ${G.echo} Karten deiner letzten Kette noch einmal ab.`, laedt: 'alle Glieder', voll: 38, plus: aktiv } },
  kraehe: { regel: 'giftkrit', passiv: { text: 'Jeder dritte Gifttreffer ist kritisch und macht doppelten Schaden.', plus: 'Jeder zweite Gifttreffer ist kritisch.' },
    aktiv: { name: 'Krähenschwarm', text: 'Verdoppelt das Gift auf allen Gegnern. Wer noch keins hat, wird vergiftet.', laedt: 'Gift', voll: 8, plus: aktiv } },
  ranke: { regel: 'saft', passiv: { text: `${p(G.saft)} % der Heilung über volles Leben hinaus werden zu Schild.`, plus: `Heilung über volles Leben hinaus wird zu ${p(G.saftPlus)} % Schild.` },
    aktiv: { name: 'Dornenhecke', text: 'Hält alle Gegner fest. Ihr nächster Angriff fällt aus.', laedt: 'Heilungen und Treffer gegen dich', voll: 5, plus: aktiv } },
  knochen: { regel: 'gebein', passiv: { text: 'Wer ihn trifft, fängt Feuer. Er selbst setzt sich einfach wieder zusammen.', plus: 'Wer ihn trifft, brennt fast doppelt so stark.' },
    aktiv: { name: 'Flammenschwert', text: 'Ein Hieb durch alle Gegner. Wer brennt, geht sofort hoch.', laedt: 'Feuer', voll: 16, plus: aktiv } },
  schwan: { regel: 'fluegel', passiv: { text: `Was dein Schild abfängt, fliegt zu ${p(G.fluegel)} % auf den Angreifer zurück.`, plus: `Was dein Schild abfängt, fliegt zu ${p(G.fluegelPlus)} % zurück.` },
    aktiv: { name: 'Schwingenschlag', text: 'Sein Flügel trifft alle Gegner und gibt dir einen großen Schild.', laedt: 'Schilde und abgefangene Treffer', voll: 6, plus: aktiv } },
  reh: { regel: 'lockt', passiv: { text: 'Lockt manche Angriffe auf sich und weicht jedem aus.', plus: 'Lockt jeden fünften Angriff auf sich und weicht jedem aus.' },
    aktiv: { name: 'Verwunschene Quelle', text: 'Deine nächsten drei Schläge kommen doppelt so schnell.', laedt: 'deine Hiebe und Ausweichen', voll: 15, plus: aktiv } },
  falada: { regel: 'zeigt', passiv: { text: `Der vorderste Gegner steckt ${p(G.zeigt)} % mehr Schaden ein.`, plus: `Der vorderste Gegner steckt ${p(G.zeigtPlus)} % mehr Schaden ein.` },
    aktiv: { name: 'Die Wahrheit', text: `Deine nächsten vier Schläge und alles, was sie auslösen, treffen um ${p(G.wahrheit)} % härter.`, laedt: 'lange Ketten, ab dem dritten Glied', voll: 26, plus: aktiv } },
  zinn: { regel: 'standhaft', passiv: { text: `Kein Angriff kostet dich mehr als ${p(G.standhaft)} % deines Lebens.`, plus: `Kein Angriff kostet dich mehr als ${p(G.standhaftPlus)} % deines Lebens.` },
    aktiv: { name: 'Legt an', text: 'Ein Schuss durch alle Gegner. Er zählt als kritischer Treffer.', laedt: 'deine Hiebe, kritische doppelt', voll: 12, plus: aktiv } },
  maeher: { regel: 'scheu', passiv: { text: `Gegner greifen ${p(G.scheu - 1)} % seltener an.`, plus: `Gegner greifen ${p(G.scheuPlus - 1)} % seltener an.` },
    aktiv: { name: 'Ernte', text: 'Mäht durch alle. Wer danach kaum noch Leben hat, fällt. Bosse nicht.', laedt: 'Blutungen, Tode und Hiebe auf mehrere', voll: 12, plus: aktiv } },
};
export const VON_REGEL = Object.fromEntries(Object.entries(GEFAEHRTEN).map(([id, g]) => [g.regel, id])) as Partial<Record<Regelname, TroopId>>;
