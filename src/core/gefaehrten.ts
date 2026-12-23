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
export interface Gefaehrte { /** Bis das Relikt mit derselben Wirkung wegfällt, nutzt `combat.ts` dessen Regel. */ regel: RelikId; passiv: Gabe; aktiv: Gabe & { name: string; /** Wovon es sich auflädt. */ laedt: string; voll: number }; }

/** Zahlen der Gefährten. Mit `plus`: ausgebaut. */
export const G = {
  blutung: 9, blutungPlus: 14, blitz: 5, blitzPlus: 3, hiebe: 1, hiebePlus: 2, abfang: 2, abfangPlus: 4, sprungPlus: 1.6, ketten: 1, kettenPlus: 3,
  /** Ausgebaut braucht der große Moment so viel weniger Ladung. */ schneller: 2 / 3,
  /** Egel: Schaden je geplatzter Blutung, Anteil davon als Heilung. */ platzt: 11, heilt: .25,
  /** Priesterin: Schaden je Glied der Kette, mindestens und höchstens so viele Glieder, verteilt auf alle. */ gewitter: 11, mind: 4, hoechst: 12,
  /** Knecht: Schaden, wenn der Gegner zu groß zum Köpfen ist. */ kopf: 85,
  /** Kröte: so viele Angriffe, so viel davon zurück. */ schluckt: 3, spuckt: 1.8,
  /** Moorfunke: höchstens so viele Karten noch einmal. */ echo: 5,
};
const p = (x: number) => Math.round(x * 100), aktiv = 'Lädt sich um ein Drittel schneller auf.';
export const GEFAEHRTEN: Record<TroopId, Gefaehrte> = {
  egel: { regel: 'fingerhut', passiv: { text: `Gegner können ${G.blutung} statt 5 Blutungen haben.`, plus: `Gegner können sogar ${G.blutungPlus} Blutungen haben.` },
    aktiv: { name: 'Aderlass', text: `Lässt alle Blutungen platzen und heilt dich um ${p(G.heilt)} % des Schadens.`, laedt: 'Blutungen', voll: 11, plus: aktiv } },
  priesterin: { regel: 'gabel', passiv: { text: `Jeder ${G.blitz}. Blitz trifft dreifach.`, plus: `Jeder ${G.blitzPlus}. Blitz trifft dreifach.` },
    aktiv: { name: 'Strafgericht', text: 'Ein Gewitter trifft alle. Je länger deine Kette war, desto stärker.', laedt: 'Blitze', voll: 8, plus: aktiv } },
  knecht: { regel: 'nagel', passiv: { text: 'Dein erster Hieb auf jeden Gegner trifft kritisch.', plus: 'Deine ersten zwei Hiebe auf jeden Gegner treffen kritisch.' },
    aktiv: { name: 'Kopf ab', text: 'Köpft den schwächsten Gegner. Bosse trifft er nur sehr hart.', laedt: 'deine Hiebe', voll: 9, plus: aktiv } },
  kroete: { regel: 'puppe', passiv: { text: 'Die ersten zwei Angriffe auf dich in jedem Kampf prallen ab.', plus: 'Die ersten vier Angriffe auf dich in jedem Kampf prallen ab.' },
    aktiv: { name: 'Großes Maul', text: `Schluckt die nächsten ${G.schluckt} Angriffe und spuckt jeden sofort zurück.`, laedt: 'Treffer gegen dich', voll: 5, plus: aktiv } },
  wolf: { regel: 'stummel', passiv: { text: 'Überschüssiger Schaden springt auf den nächsten Gegner.', plus: 'Überschüssiger Schaden springt weiter und wird dabei um 60 % stärker.' },
    aktiv: { name: 'Geheul', text: 'Alle Gefährten greifen sofort an.', laedt: 'Angriffe deiner Gefährten', voll: 10, plus: aktiv } },
  irrlicht: { regel: 'spiegel', passiv: { text: 'In deiner ersten Kette jedes Kampfs darf jedes Glied einmal öfter auslösen.', plus: 'Das gilt für deine ersten drei Ketten.' },
    aktiv: { name: 'Echo', text: `Spielt bis zu ${G.echo} Karten deiner letzten Kette noch einmal ab.`, laedt: 'alle Glieder', voll: 38, plus: aktiv } },
};
export const VON_REGEL = Object.fromEntries(Object.entries(GEFAEHRTEN).map(([id, g]) => [g.regel, id])) as Partial<Record<RelikId, TroopId>>;
