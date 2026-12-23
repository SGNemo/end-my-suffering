/** Alle Inhalte und Zahlen der Demo. Balancing passiert nur hier. */

export type Sig = 'treffer' | 'blutung' | 'blitz' | 'schild' | 'heilung' | 'tod';

export type CardId =
  | 'klinge' | 'adern' | 'durst' | 'henker' | 'ansteckung' | 'gewitter' | 'himmel' | 'wunde' | 'groll'
  | 'funke' | 'rausch' | 'ernte' | 'vergeltung' | 'haut' | 'ueberfluss' | 'funkenpanzer' | 'schwer' | 'scherben';
export type TroopId = 'egel' | 'priesterin' | 'knecht' | 'kroete' | 'wolf' | 'irrlicht';
export type EnemyId =
  | 'ratte' | 'scheuche' | 'moorkroete' | 'riese' | 'wolfG' | 'irrlichtG' | 'gloeckner';

export interface Card {
  id: CardId; name: string; wenn: string; dann: string;
  /** Signale, auf die die Karte wartet, und Signale, die sie erzeugt. */
  on: Sig[]; makes: Sig[];
  farbe: Sig;
}

export const CARDS: Record<CardId, Card> = {
  klinge:       { id: 'klinge', name: 'Rostige Klinge', wenn: 'ein Treffer sitzt', dann: 'blutet das Ziel', on: ['treffer'], makes: ['blutung'], farbe: 'blutung' },
  adern:        { id: 'adern', name: 'Offene Adern', wenn: 'ein Blutender erneut blutet', dann: 'gibt es einen Tropfen extra, ohne Obergrenze', on: ['blutung'], makes: ['blutung'], farbe: 'blutung' },
  durst:        { id: 'durst', name: 'Blutdurst', wenn: 'Blutung Schaden macht', dann: 'heilst du dich', on: ['blutung'], makes: ['heilung'], farbe: 'heilung' },
  henker:       { id: 'henker', name: 'Henkerschlag', wenn: 'der fünfte Treffer auf ein Ziel sitzt', dann: 'platzt seine ganze Blutung auf einmal', on: ['treffer', 'blutung'], makes: ['blutung', 'tod'], farbe: 'blutung' },
  ansteckung:   { id: 'ansteckung', name: 'Ansteckung', wenn: 'ein Blutender stirbt', dann: 'springt seine Blutung auf zwei Nachbarn', on: ['blutung', 'tod'], makes: ['blutung'], farbe: 'blutung' },
  gewitter:     { id: 'gewitter', name: 'Gewitterluft', wenn: 'der dritte Treffer sitzt', dann: 'schlägt ein Blitz ein', on: ['treffer'], makes: ['blitz'], farbe: 'blitz' },
  himmel:       { id: 'himmel', name: 'Roter Himmel', wenn: 'ein Blutender getroffen wird', dann: 'schlagen Blitze in alle Blutenden ein', on: ['treffer', 'blutung'], makes: ['blitz'], farbe: 'blitz' },
  wunde:        { id: 'wunde', name: 'Brennende Wunde', wenn: 'ein Blitz trifft', dann: 'blutet das Ziel', on: ['blitz'], makes: ['blutung'], farbe: 'blutung' },
  groll:        { id: 'groll', name: 'Donnergroll', wenn: 'ein Blitz trifft', dann: 'wird dein nächster Schlag stärker', on: ['blitz'], makes: ['treffer'], farbe: 'blitz' },
  funke:        { id: 'funke', name: 'Leichenfunke', wenn: 'ein Gegner stirbt', dann: 'trifft ein Blitz den nächsten', on: ['tod'], makes: ['blitz'], farbe: 'blitz' },
  rausch:       { id: 'rausch', name: 'Blutrausch', wenn: 'ein Gegner stirbt', dann: 'schlägst du sofort noch einmal zu', on: ['tod'], makes: ['treffer'], farbe: 'treffer' },
  ernte:        { id: 'ernte', name: 'Ernte', wenn: 'ein Gegner stirbt', dann: 'heilst du dich', on: ['tod'], makes: ['heilung'], farbe: 'heilung' },
  vergeltung:   { id: 'vergeltung', name: 'Vergeltung', wenn: 'du getroffen wirst', dann: 'schlägst du sofort zurück', on: [], makes: ['treffer'], farbe: 'treffer' },
  haut:         { id: 'haut', name: 'Zähe Haut', wenn: 'du getroffen wirst', dann: 'bekommst du einen kleinen Schild', on: [], makes: ['schild'], farbe: 'schild' },
  ueberfluss:   { id: 'ueberfluss', name: 'Überfluss', wenn: 'Heilung über volles Leben geht', dann: 'wird sie zum Schild', on: ['heilung'], makes: ['schild'], farbe: 'schild' },
  funkenpanzer: { id: 'funkenpanzer', name: 'Funkenpanzer', wenn: 'du einen Schild bekommst', dann: 'schlägt ein Blitz ein', on: ['schild'], makes: ['blitz'], farbe: 'blitz' },
  schwer:       { id: 'schwer', name: 'Schwerer Schild', wenn: 'du mit Schild zuschlägst', dann: 'triffst du um den Schildwert härter', on: ['schild'], makes: ['treffer'], farbe: 'schild' },
  scherben:     { id: 'scherben', name: 'Scherbenhaut', wenn: 'dein Schild bricht', dann: 'treffen Scherben alle Gegner', on: ['schild'], makes: ['tod'], farbe: 'schild' },
};
export const CARD_IDS = Object.keys(CARDS) as CardId[];
/** Karten, die ohne jede andere Karte schon etwas tun. */
export const START_CARDS: CardId[] = ['klinge', 'gewitter', 'vergeltung', 'haut', 'funke', 'rausch'];

export interface Troop {
  id: TroopId; name: string; selbst: string; kette: string;
  on: Sig[]; makes: Sig[]; hp: number; every: number; unlock?: string; farbe: Sig;
}
export const TROOPS: Record<TroopId, Troop> = {
  egel:       { id: 'egel', name: 'Blutegel', selbst: 'Beißt langsam, das Ziel blutet.', kette: 'Du heilst dich: beißt sofort zu.', on: ['heilung'], makes: ['treffer', 'blutung'], hp: 34, every: 4.6, farbe: 'blutung' },
  priesterin: { id: 'priesterin', name: 'Sturmpriesterin', selbst: 'Ruft ab und zu einen Blitz.', kette: 'Ein Blitz trifft: schickt einen zweiten hinterher.', on: ['blitz'], makes: ['blitz'], hp: 30, every: 5.6, farbe: 'blitz' },
  knecht:     { id: 'knecht', name: 'Henkersknecht', selbst: 'Schlägt selten, aber hart.', kette: 'Ein Gegner hat fünf Blutungen: schlägt sofort auf ihn.', on: ['blutung'], makes: ['treffer'], hp: 44, every: 6.2, farbe: 'treffer' },
  kroete:     { id: 'kroete', name: 'Steinkröte', selbst: 'Fängt jeden dritten Treffer für dich ab. Er zählt trotzdem als Treffer gegen dich.', kette: 'Dein Schild bricht: gibt sofort einen neuen.', on: ['schild'], makes: ['schild'], hp: 90, every: 0, farbe: 'schild' },
  wolf:       { id: 'wolf', name: 'Lahmer Wolf', selbst: 'Beißt schnell und schwach.', kette: 'Ein Gegner stirbt: springt sofort den nächsten an.', on: ['tod'], makes: ['treffer'], hp: 38, every: 2.9, unlock: 'Besiege den Lahmen Wolf im Wald.', farbe: 'treffer' },
  irrlicht:   { id: 'irrlicht', name: 'Irrlicht', selbst: 'Wiederholt alle fünf Sekunden die letzte Karte.', kette: 'Ein Gegner stirbt: wiederholt sofort.', on: ['tod'], makes: ['treffer', 'blitz', 'blutung'], hp: 26, every: 5.0, unlock: 'Besiege das Irrlicht im Moor.', farbe: 'heilung' },
};
export const TROOP_IDS = Object.keys(TROOPS) as TroopId[];
export const BASE_TROOPS: TroopId[] = ['egel', 'priesterin', 'knecht', 'kroete'];
export const MAX_TROOPS = 3;

export interface Enemy {
  id: EnemyId; name: string; hp: number; dmg: number; every: number; hinweis: string;
  bleedRes?: number; boltRes?: number; armor?: number;
}
export const ENEMIES: Record<EnemyId, Enemy> = {
  ratte:      { id: 'ratte', name: 'Topfdeckelratte', hp: 36, dmg: 4, every: 4.4, hinweis: 'Klein, schnell, kommt nie allein' },
  scheuche:   { id: 'scheuche', name: 'Vogelscheuche', hp: 92, dmg: 7, every: 5.0, hinweis: 'Aus Stroh: Blutung wirkt nur halb', bleedRes: .5 },
  moorkroete: { id: 'moorkroete', name: 'Moorkröte', hp: 100, dmg: 8, every: 5.4, hinweis: 'Nass und zäh: Blitze wirken nur halb', boltRes: .5 },
  riese:      { id: 'riese', name: 'Hungriger Riese', hp: 215, dmg: 18, every: 6.8, hinweis: 'Schlägt selten, aber hart' },
  wolfG:      { id: 'wolfG', name: 'Lahmer Wolf', hp: 230, dmg: 9, every: 2.9, hinweis: 'Beißt schnell. Besiegt kommt er mit dir' },
  irrlichtG:  { id: 'irrlichtG', name: 'Irrlicht', hp: 170, dmg: 9, every: 3.6, hinweis: 'Ruft Ratten ins Moor. Besiegt kommt es mit dir' },
  gloeckner:  { id: 'gloeckner', name: 'Der Glöckner im Moor', hp: 620, dmg: 14, every: 5.0, hinweis: 'Läutet erst eine Meute herbei, dann schützt ihn die Glocke: Hiebe und Blutung wirken schwächer', armor: 2, bleedRes: .75 },
};

/** Stellschrauben des Kampfs. */
export const B = {
  mainHp: 100, mainDmg: 9, cleave: .5, mainEvery: 3.0,
  clickEvery: 7,
  bleedTick: 3.0, bleedDmg: 1.5, bleedCap: 5,
  boltDmg: 15, funke: 20, himmel: 8, zorn: 1.05, priestBolt: 8,
  burstPerStack: 4.5,
  durst: .2, ernte: 14, grollPer: 11, grollCap: 66,
  haut: 5, kroeteSchild: 6, shieldCap: 45,
  scherben: 16, ueberfluss: .9, schwer: .8,
  egel: 5, knecht: 15, wolf: 6,
  troopTarget: .28,
  maxReactions: 20,
  /** Gegnerstärke je Etappe (Leben, Schaden). */
  tierHp: [.85, 1.1, 1.45, 1.75, 2.1, 2.4, 2.7, 1, 2.05], tierDmg: [1, 1.25, 1.45, 1.6, 1.8, 1.95, 2.1, 1, 1.75],
};

/** Herdfeuer: dauerhaftes Upgrade in drei Stufen. */
export const HEARTH = [
  { cost: 25, hp: 30, axt: 1 },
  { cost: 130, hp: 40, axt: 2 },
  { cost: 480, hp: 80, axt: 5 },
];
