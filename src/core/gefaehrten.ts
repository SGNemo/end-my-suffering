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
export type Regelname = RelikId | 'giftkrit' | 'gebein' | 'saft';
export interface Gefaehrte { /** Diese Regel fragt `combat.ts` mit `traegt()` ab. */ regel: Regelname; passiv: Gabe; aktiv: Gabe & { name: string; /** Wovon es sich auflädt. */ laedt: string; voll: number }; }

/** Zahlen der Gefährten. Mit `plus`: ausgebaut. */
export const G = {
  blutung: 9, blutungPlus: 14, blitz: 5, blitzPlus: 3, hiebe: 1, hiebePlus: 2, abfang: 2, abfangPlus: 4, sprungPlus: 1.6, ketten: 1, kettenPlus: 3,
  /** Ausgebaut braucht der große Moment so viel weniger Ladung. */ schneller: 2 / 3,
  /** Egel: Schaden je geplatzter Blutung, Anteil davon als Heilung. */ platzt: 11, heilt: .25,
  /** Priesterin: Schaden je Glied der Kette, mindestens und höchstens so viele Glieder, verteilt auf alle. */ gewitter: 11, mind: 4, hoechst: 12,
  /** Knecht: Schaden, wenn der Gegner zu groß zum Köpfen ist. */ kopf: 85,
  /** Kröte: so viele Angriffe, so viel davon zurück. */ schluckt: 3, spuckt: 1.8,
  /** Krähenhexe: So oft trifft Gift kritisch, und so viel Gift hat nach dem Schwarm jeder mindestens. */ giftkrit: .25, giftkritPlus: .5, schwarm: 10,
  /** Knochenritter: Mit so viel Leben setzt er sich zusammen, so oft je Kampf. Schaden des Flammenschwerts, verteilt auf alle. */ gebein: .5, auf: 1, aufPlus: 2, flamme: 42,
  /** Dornenranke: So viel Schild gibt ein Punkt Heilung über volles Leben hinaus. Schaden der Hecke je Gegner. */ saft: 1, saftPlus: 2, hecke: 20,
  /** Moorfunke: höchstens so viele Karten noch einmal. */ echo: 5,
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
    aktiv: { name: 'Großes Maul', text: `Schluckt die nächsten drei Angriffe und spuckt jeden sofort zurück.`, laedt: 'Treffer gegen dich', voll: 5, plus: aktiv } },
  wolf: { regel: 'stummel', passiv: { text: 'Überschüssiger Schaden springt auf den nächsten Gegner.', plus: 'Überschüssiger Schaden springt weiter und wird dabei um 60 % stärker.' },
    aktiv: { name: 'Geheul', text: 'Alle Gefährten greifen sofort an.', laedt: 'Angriffe deiner Gefährten', voll: 10, plus: aktiv } },
  irrlicht: { regel: 'spiegel', passiv: { text: 'In deiner ersten Kette jedes Kampfs darf jedes Glied einmal öfter auslösen.', plus: 'Das gilt für deine ersten drei Ketten.' },
    aktiv: { name: 'Echo', text: `Spielt bis zu ${G.echo} Karten deiner letzten Kette noch einmal ab.`, laedt: 'alle Glieder', voll: 38, plus: aktiv } },
  kraehe: { regel: 'giftkrit', passiv: { text: 'Jeder vierte Gifttreffer ist kritisch und macht doppelten Schaden.', plus: 'Jeder zweite Gifttreffer ist kritisch.' },
    aktiv: { name: 'Krähenschwarm', text: 'Verdoppelt das Gift auf allen Gegnern. Wer noch keins hat, wird vergiftet.', laedt: 'Gift', voll: 12, plus: aktiv } },
  ranke: { regel: 'saft', passiv: { text: 'Heilung über volles Leben hinaus wird zu Schild.', plus: 'Heilung über volles Leben hinaus wird zu doppelt so viel Schild.' },
    aktiv: { name: 'Dornenhecke', text: 'Hält alle Gegner fest. Ihr nächster Angriff fällt aus.', laedt: 'Heilungen und Treffer gegen dich', voll: 5, plus: aktiv } },
  knochen: { regel: 'gebein', passiv: { text: 'Fällt er um, setzt er sich einmal je Kampf wieder zusammen.', plus: 'Setzt sich zweimal je Kampf wieder zusammen.' },
    aktiv: { name: 'Flammenschwert', text: 'Ein Hieb durch alle Gegner. Wer brennt, geht sofort hoch.', laedt: 'Feuer', voll: 16, plus: aktiv } },
};
export const VON_REGEL = Object.fromEntries(Object.entries(GEFAEHRTEN).map(([id, g]) => [g.regel, id])) as Partial<Record<Regelname, TroopId>>;
