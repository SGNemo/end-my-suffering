/** Alle Inhalte und Zahlen der Demo. Balancing passiert nur hier. */

export type Sig = 'treffer' | 'blutung' | 'blitz' | 'schild' | 'heilung' | 'tod' | 'gift' | 'krit' | 'trupp' | 'feuer';

/** Seltenheiten, von häufig bis fast nie. Ab Episch verändert jede Karte die Regeln eines ganzen Builds. */
export type Stufe = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export const STUFEN: Record<Stufe, { name: string; rang: number; farbe: string }> = {
  common:    { name: 'Gewöhnlich', rang: 0, farbe: '#a49db0' },
  rare:      { name: 'Selten', rang: 1, farbe: '#5b9dff' },
  epic:      { name: 'Episch', rang: 2, farbe: '#b765ff' },
  legendary: { name: 'Legendär', rang: 3, farbe: '#ff9c2e' },
  mythic:    { name: 'Mythisch', rang: 4, farbe: '#ff3d5a' },
};
/** Eine Karte ist frei, sobald EINE der Bedingungen erfüllt ist. Ohne Bedingung ist sie es ab dem ersten Run. */
export interface Ab { runs?: number; etappe?: number; siege?: number; }

export type CardId =
  | 'klinge' | 'adern' | 'durst' | 'henker' | 'ansteckung' | 'gewitter' | 'himmel' | 'wunde' | 'groll'
  | 'funke' | 'rausch' | 'ernte' | 'vergeltung' | 'haut' | 'ueberfluss' | 'funkenpanzer' | 'schwer' | 'scherben'
  | 'flink' | 'schleif' | 'auge' | 'fell' | 'trommel' | 'giftklinge' | 'krallen'
  | 'doppel' | 'schwung' | 'fahrt' | 'gnade' | 'meute' | 'schnitt' | 'donnerauge' | 'eiter' | 'sporen' | 'giftblitz'
  | 'brandaxt' | 'fackel' | 'oel' | 'funkenflug' | 'blitzbrand' | 'kochblut' | 'stichflamme' | 'lunte' | 'phoenix'
  | 'aderlass' | 'sturmauge' | 'pestbeule' | 'bollwerk' | 'klingentanz' | 'scharfrichter' | 'leitwolf' | 'zehren'
  | 'crescendo' | 'blutmond' | 'himmelszorn' | 'pestbombe' | 'wirbel' | 'zweites'
  | 'nachhall' | 'glocke' | 'schwarz' | EigenId;
/** Karten, die nur ein bestimmter Held finden kann (`eigen` an der Karte). */
export type EigenId =
  | 'wachsklinge' | 'heisswachs' | 'laternenglas' | 'dochtschere' | 'ewigeslicht'
  | 'gezinkt' | 'kehrseite' | 'straehne' | 'russgewitter' | 'doppeltnichts'
  | 'frischeerde' | 'leichengift' | 'faulboden' | 'massengrab' | 'keinerliegt'
  | 'feinenadel' | 'flickwerk' | 'doppelnaht' | 'kupferfaden' | 'meisterschere'
  | 'reisszahn' | 'korb' | 'vomweg' | 'grossezaehne' | 'wolfsstunde'
  | 'trommelwirbel' | 'gleichschritt' | 'donnerfell' | 'zugabe' | 'generalmarsch';
/** Eigene Regel eines Helden. kerzen: Krone des Kerzenprinzen. glueck: Münze des Rußgängers. tote: Gräber des Totengräbers. faden: Naht des Schneiders. pelz: Wolf der Rotkappe. takt: Trommelschlag des Trommlers. */
export type Spielweise = 'kerzen' | 'glueck' | 'tote' | 'faden' | 'pelz' | 'takt';
export type TroopId = 'egel' | 'priesterin' | 'knecht' | 'kroete' | 'wolf' | 'irrlicht' | 'kraehe' | 'knochen' | 'ranke' | 'schwan' | 'reh' | 'falada' | 'zinn' | 'maeher';
export type EnemyId =
  | 'ratte' | 'scheuche' | 'moorkroete' | 'riese' | 'wolfG' | 'irrlichtG' | 'gloeckner'
  | 'apfel' | 'kerze' | 'ritter' | 'koenigin' | 'lebmann' | 'gummi' | 'nussknacker'
  | 'pfeifratte' | 'waechter' | 'musikanten' | 'faenger'
  | 'altwolf' | 'ilsebill' | 'dasirrlicht' | 'hexe' | 'rumpel' | 'tod' | 'zahnfee' | 'sandmann' | 'fee' | 'blaubart' | 'marionette' | 'teufel' | 'geist' | 'frost' | 'heinrich' | 'hans' | 'nixe' | 'kater' | 'maus' | 'einhorn' | 'taenzerin' | 'schwestern' | 'froschkoenig' | 'machandel' | 'menschenfresser' | 'kuechenjunge' | 'wachhund' | 'koch' | 'roggenmuhme' | 'spindelspinne' | 'butzemann' | 'koehler' | 'torfmann' | 'tintenhirsch' | 'galgenrabe' | 'alraune' | 'weidenkerl' | 'herold' | 'zofe' | 'henker' | 'hofgans' | 'lehnstuhl' | 'leibjaeger' | 'leermantel' | 'mundschenk' | 'schreiber' | 'pfaender' | 'siegelkaefer' | 'leierkastenmann' | 'schuldtruhe' | 'waeger' | 'wachsmann' | 'aktenmotte' | 'koeder' | 'ofen';

export interface Card {
  id: CardId; name: string; stufe: Stufe;
  /** Leer heißt: wirkt immer. */
  wenn: string; dann: string;
  ab?: Ab;
  /** Build-Unlocker: Welches Kernelement wird stark verstärkt? */
  staerkt?: string;
  /** Signale, auf die die Karte wartet, und Signale, die sie erzeugt. */
  on: Sig[]; makes: Sig[];
  farbe: Sig;
  /** Nur der Held mit dieser Spielweise kann sie finden, dafür ohne Freischalten. */ eigen?: Spielweise;
}

export const CARDS: Record<CardId, Card> = {
  klinge:       { id: 'klinge', name: 'Rostige Klinge', stufe: 'common', wenn: 'ein Treffer sitzt', dann: 'blutet das Ziel', on: ['treffer'], makes: ['blutung'], farbe: 'blutung' },
  adern:        { id: 'adern', name: 'Offene Adern', stufe: 'rare', wenn: 'ein Blutender erneut blutet', dann: 'gibt es einen Tropfen extra, ohne Obergrenze', on: ['blutung'], makes: ['blutung'], farbe: 'blutung' },
  durst:        { id: 'durst', name: 'Blutdurst', stufe: 'rare', wenn: 'Blutung Schaden macht', dann: 'heilst du dich', on: ['blutung'], makes: ['heilung'], farbe: 'heilung' },
  henker:       { id: 'henker', name: 'Henkerschlag', stufe: 'rare', wenn: 'der fünfte Treffer auf ein Ziel sitzt', dann: 'platzt seine Blutung, je mehr, desto stärker. Die Hälfte bleibt', on: ['treffer', 'blutung'], makes: ['blutung', 'tod'], farbe: 'blutung' },
  ansteckung:   { id: 'ansteckung', name: 'Ansteckung', stufe: 'rare', wenn: 'ein Blutender stirbt', dann: 'springt seine Blutung auf zwei Nachbarn', on: ['blutung', 'tod'], makes: ['blutung'], farbe: 'blutung' },
  gewitter:     { id: 'gewitter', name: 'Gewitterluft', stufe: 'common', wenn: 'der dritte Treffer sitzt', dann: 'schlägt ein Blitz ein', on: ['treffer'], makes: ['blitz'], farbe: 'blitz' },
  himmel:       { id: 'himmel', name: 'Roter Himmel', stufe: 'rare', wenn: 'ein Blutender getroffen wird', dann: 'schlagen Blitze in alle Blutenden ein', on: ['treffer', 'blutung'], makes: ['blitz'], farbe: 'blitz' },
  wunde:        { id: 'wunde', name: 'Brennende Wunde', stufe: 'rare', wenn: 'ein Blitz trifft', dann: 'blutet das Ziel', on: ['blitz'], makes: ['blutung'], farbe: 'blutung' },
  groll:        { id: 'groll', name: 'Donnergroll', stufe: 'rare', wenn: 'ein Blitz trifft', dann: 'lädst du dich auf. Nach vier Blitzen steckt alles in einem gewaltigen Hieb, der den Gegner betäubt', on: ['blitz'], makes: ['treffer'], farbe: 'blitz' },
  funke:        { id: 'funke', name: 'Leichenfunke', stufe: 'common', wenn: 'ein Gegner stirbt oder ein Boss ein Fünftel Leben verliert', dann: 'trifft ein Blitz den nächsten', on: ['tod'], makes: ['blitz'], farbe: 'blitz' },
  rausch:       { id: 'rausch', name: 'Blutrausch', stufe: 'common', wenn: 'ein Gegner stirbt oder ein Boss ein Fünftel Leben verliert', dann: 'schlägst du sofort noch einmal zu', on: ['tod'], makes: ['treffer'], farbe: 'treffer' },
  ernte:        { id: 'ernte', name: 'Ernte', stufe: 'common', wenn: 'ein Gegner stirbt oder ein Boss ein Fünftel Leben verliert', dann: 'heilst du dich', on: ['tod'], makes: ['heilung'], farbe: 'heilung' },
  vergeltung:   { id: 'vergeltung', name: 'Vergeltung', stufe: 'common', wenn: 'du getroffen wirst', dann: 'schlägst du sofort zurück', on: [], makes: ['treffer'], farbe: 'treffer' },
  haut:         { id: 'haut', name: 'Zähe Haut', stufe: 'common', wenn: 'du getroffen wirst', dann: 'bekommst du einen kleinen Schild', on: [], makes: ['schild'], farbe: 'schild' },
  ueberfluss:   { id: 'ueberfluss', name: 'Überfluss', stufe: 'rare', wenn: 'Heilung über volles Leben geht', dann: 'wird der Rest doppelt zum Schild', on: ['heilung'], makes: ['schild'], farbe: 'schild' },
  funkenpanzer: { id: 'funkenpanzer', name: 'Funkenpanzer', stufe: 'rare', wenn: 'du einen Schild bekommst', dann: 'schlägt ein Blitz ein. Zerbricht er, trifft der Blitz alle', on: ['schild'], makes: ['blitz'], farbe: 'blitz' },
  schwer:       { id: 'schwer', name: 'Schwerer Schild', stufe: 'rare', wenn: 'du mit Schild zuschlägst', dann: 'triffst du um den Schildwert härter', on: ['schild'], makes: ['treffer'], farbe: 'schild' },
  scherben:     { id: 'scherben', name: 'Scherbenhaut', stufe: 'rare', wenn: 'dein Schild bricht', dann: 'treffen Scherben alle Gegner. Je größer er war, desto härter', on: ['schild'], makes: ['tod'], farbe: 'schild' },
  // Ohne Element: Tempo, Wucht, Truppen
  flink:        { id: 'flink', name: 'Flinke Hände', stufe: 'common', wenn: '', dann: 'schlägst du ein Drittel schneller zu', on: [], makes: ['treffer'], farbe: 'treffer' },
  schleif:      { id: 'schleif', name: 'Schleifstein', stufe: 'common', wenn: '', dann: 'machen deine Hiebe 15 Schaden mehr', on: [], makes: [], farbe: 'treffer' },
  auge:         { id: 'auge', name: 'Scharfes Auge', stufe: 'common', wenn: '', dann: 'trifft fast jeder dritte Schlag kritisch, nach jedem Krit noch öfter. Der dritte in Folge trifft alle', on: [], makes: ['krit'], farbe: 'krit' },
  fell:         { id: 'fell', name: 'Dickes Fell', stufe: 'common', wenn: '', dann: 'tut dir jeder Treffer um 4 weniger weh', on: [], makes: [], farbe: 'schild' },
  trommel:      { id: 'trommel', name: 'Kriegstrommel', stufe: 'common', wenn: '', dann: 'treffen deine Gefährten 40 % härter und laden sich ein Drittel schneller auf', on: ['trupp'], makes: ['trupp'], farbe: 'trupp', ab: { runs: 1 } },
  doppel:       { id: 'doppel', name: 'Doppelschlag', stufe: 'rare', wenn: 'dein dritter Schlag sitzt', dann: 'schlägst du sofort noch einmal zu', on: ['treffer'], makes: ['treffer'], farbe: 'treffer' },
  schwung:      { id: 'schwung', name: 'Weiter Schwung', stufe: 'rare', wenn: '', dann: 'trifft dein Hieb den Nachbarn voll und einen dritten halb', on: [], makes: ['treffer'], farbe: 'treffer' },
  fahrt:        { id: 'fahrt', name: 'In Fahrt', stufe: 'rare', wenn: 'du zuschlägst', dann: 'wirst du in diesem Kampf mit jedem Mal schneller', on: ['treffer'], makes: ['treffer'], farbe: 'treffer' },
  gnade:        { id: 'gnade', name: 'Gnadenstoß', stufe: 'rare', wenn: 'ein Treffer den Gegner fast tötet', dann: 'stirbt er sofort', on: ['treffer'], makes: ['tod'], farbe: 'tod', ab: { runs: 2 } },
  meute:        { id: 'meute', name: 'Meute', stufe: 'rare', wenn: 'dein dritter Schlag sitzt', dann: 'greifen alle Gefährten gemeinsam an', on: ['treffer', 'trupp'], makes: ['trupp'], farbe: 'trupp', ab: { runs: 1 } },
  schnitt:      { id: 'schnitt', name: 'Tiefer Schnitt', stufe: 'rare', wenn: 'ein Schlag kritisch trifft', dann: 'blutet das Ziel dreifach. Dazu 10 % mehr kritische Treffer', on: ['krit'], makes: ['blutung', 'krit'], farbe: 'blutung' },
  donnerauge:   { id: 'donnerauge', name: 'Donnerauge', stufe: 'rare', wenn: 'ein Schlag kritisch trifft', dann: 'schlägt ein Blitz ein. Dazu 10 % mehr kritische Treffer', on: ['krit'], makes: ['blitz', 'krit'], farbe: 'blitz' },
  // Gift: stapelt sich ohne Grenze, tickt schnell und verfliegt mit jedem Tick
  giftklinge:   { id: 'giftklinge', name: 'Giftige Klinge', stufe: 'common', wenn: 'ein Treffer sitzt', dann: 'vergiftet er das Ziel', on: ['treffer'], makes: ['gift'], farbe: 'gift' },
  krallen:      { id: 'krallen', name: 'Krötenhaut', stufe: 'common', wenn: 'du getroffen wirst', dann: 'vergiftet sich der Angreifer an dir', on: [], makes: ['gift'], farbe: 'gift' },
  eiter:        { id: 'eiter', name: 'Eitrige Wunde', stufe: 'rare', wenn: 'ein Gegner blutet', dann: 'wird er auch vergiftet', on: ['blutung'], makes: ['gift'], farbe: 'gift' },
  sporen:       { id: 'sporen', name: 'Sporenwolke', stufe: 'rare', wenn: 'ein Vergifteter stirbt oder ein Boss ein Fünftel Leben verliert', dann: 'springt sein Gift auf alle', on: ['gift', 'tod'], makes: ['gift'], farbe: 'gift' },
  giftblitz:    { id: 'giftblitz', name: 'Giftgewitter', stufe: 'rare', wenn: 'ein Blitz einen Vergifteten trifft', dann: 'tickt sein Gift sofort', on: ['blitz', 'gift'], makes: ['gift'], farbe: 'gift' },
  // Feuer: eine Lunte. Brennt drei Takte, wird durch jedes Anzünden heißer und geht dann hoch
  brandaxt:     { id: 'brandaxt', name: 'Brandklinge', stufe: 'common', wenn: 'dein zweiter Schlag sitzt', dann: 'fängt das Ziel Feuer. Nach drei Takten geht es hoch', on: ['treffer'], makes: ['feuer'], farbe: 'feuer' },
  fackel:       { id: 'fackel', name: 'Fackelwurf', stufe: 'common', wenn: 'dein erster Schlag im Kampf sitzt', dann: 'brennen alle Gegner lichterloh', on: [], makes: ['feuer'], farbe: 'feuer' },
  oel:          { id: 'oel', name: 'Öl ins Feuer', stufe: 'rare', wenn: 'ein Brennender getroffen wird', dann: 'brennt er heißer', on: ['treffer', 'feuer'], makes: ['feuer'], farbe: 'feuer' },
  funkenflug:   { id: 'funkenflug', name: 'Funkenflug', stufe: 'rare', wenn: 'ein Feuerstoß losgeht', dann: 'fangen alle Gegner sofort wieder Feuer', on: ['feuer'], makes: ['feuer'], farbe: 'feuer' },
  blitzbrand:   { id: 'blitzbrand', name: 'Blitzbrand', stufe: 'rare', wenn: 'ein Blitz trifft', dann: 'fängt das Ziel Feuer', on: ['blitz'], makes: ['feuer'], farbe: 'feuer' },
  kochblut:     { id: 'kochblut', name: 'Kochendes Blut', stufe: 'rare', wenn: 'ein Feuerstoß einen Blutenden trifft', dann: 'platzt seine Blutung. Die Hälfte bleibt', on: ['feuer', 'blutung'], makes: ['blutung', 'tod'], farbe: 'feuer' },
  stichflamme:  { id: 'stichflamme', name: 'Stichflamme', stufe: 'rare', wenn: 'ein Vergifteter Feuer fängt', dann: 'verpufft sein ganzes Gift auf einmal', on: ['gift', 'feuer'], makes: ['tod'], farbe: 'feuer' },
  // Episch: Build-Unlocker
  lunte:        { id: 'lunte', name: 'Kurze Lunte', stufe: 'epic', wenn: '', dann: 'geht dein Feuer schon nach einem Takt hoch und stößt um die Hälfte stärker', on: ['feuer'], makes: ['feuer'], farbe: 'feuer', ab: { runs: 2 }, staerkt: 'Feuer' },
  aderlass:     { id: 'aderlass', name: 'Aderlass', stufe: 'epic', wenn: '', dann: 'tickt deine Blutung doppelt so oft', on: ['blutung'], makes: ['blutung'], farbe: 'blutung', ab: { runs: 2 }, staerkt: 'Blutung' },
  sturmauge:    { id: 'sturmauge', name: 'Sturmauge', stufe: 'epic', wenn: 'ein Blitz einschlägt', dann: 'springt er weiter, am liebsten auf einen Blutenden. Ist keiner da, trifft er noch einmal', on: ['blitz'], makes: ['blitz'], farbe: 'blitz', ab: { runs: 2 }, staerkt: 'Blitz' },
  klingentanz:  { id: 'klingentanz', name: 'Klingentanz', stufe: 'epic', wenn: 'du zuschlägst', dann: 'folgt sofort ein zweiter Hieb mit voller Kraft', on: ['treffer'], makes: ['treffer'], farbe: 'treffer', ab: { runs: 2 }, staerkt: 'Schläge' },
  bollwerk:     { id: 'bollwerk', name: 'Bollwerk', stufe: 'epic', wenn: '', dann: 'bekommst du doppelt so viel Schild und kannst doppelt so viel tragen', on: ['schild'], makes: ['schild'], farbe: 'schild', ab: { runs: 3 }, staerkt: 'Schild' },
  pestbeule:    { id: 'pestbeule', name: 'Pestbeule', stufe: 'epic', wenn: '', dann: 'verfliegt dein Gift nicht mehr und schadet um die Hälfte mehr', on: ['gift'], makes: ['gift'], farbe: 'gift', ab: { runs: 3 }, staerkt: 'Gift' },
  scharfrichter:{ id: 'scharfrichter', name: 'Scharfrichter', stufe: 'epic', wenn: '', dann: 'machen kritische Treffer dreifachen Schaden und kommen öfter', on: ['krit'], makes: ['krit'], farbe: 'krit', ab: { runs: 4 }, staerkt: 'Kritische Treffer' },
  leitwolf:     { id: 'leitwolf', name: 'Leitwolf', stufe: 'epic', wenn: 'ein Gefährte angreift', dann: 'greift sofort noch einer an. Alle treffen mehr als doppelt so hart', on: ['trupp'], makes: ['trupp'], farbe: 'trupp', ab: { runs: 4 }, staerkt: 'Gefährten' },
  zehren:       { id: 'zehren', name: 'Zehrendes Licht', stufe: 'epic', wenn: 'du dich heilst', dann: 'trifft das Licht den vordersten Gegner doppelt so stark', on: ['heilung'], makes: ['tod'], farbe: 'heilung', ab: { runs: 4 }, staerkt: 'Heilung' },
  // Legendär
  phoenix:      { id: 'phoenix', name: 'Phönix', stufe: 'legendary', wenn: 'ein Feuerstoß losgeht', dann: 'heilst du dich und schlägst sofort zu', on: ['feuer'], makes: ['heilung', 'treffer'], farbe: 'feuer', ab: { etappe: 8, runs: 6 }, staerkt: 'Feuer' },
  crescendo:    { id: 'crescendo', name: 'Crescendo', stufe: 'legendary', wenn: 'deine Kette weiterläuft', dann: 'macht jedes Glied 15 % mehr Schaden als das davor', on: ['treffer'], makes: [], farbe: 'treffer', ab: { etappe: 8, runs: 6 }, staerkt: 'Lange Ketten' },
  blutmond:     { id: 'blutmond', name: 'Blutmond', stufe: 'legendary', wenn: 'Blutung Schaden macht', dann: 'schlägst du sofort auf einen Blutenden', on: ['blutung'], makes: ['treffer'], farbe: 'blutung', ab: { etappe: 8, runs: 6 }, staerkt: 'Blutung' },
  himmelszorn:  { id: 'himmelszorn', name: 'Himmelszorn', stufe: 'epic', wenn: 'der sechste Blitz einschlägt', dann: 'schlagen Blitze in alle Gegner ein', on: ['blitz'], makes: ['blitz'], farbe: 'blitz', ab: { runs: 3 }, staerkt: 'Blitz' },
  pestbombe:    { id: 'pestbombe', name: 'Pestbombe', stufe: 'epic', wenn: 'ein Gegner zehn Gift hat', dann: 'platzt die Hälfte davon und trifft alle', on: ['gift'], makes: ['tod'], farbe: 'gift', ab: { runs: 3 }, staerkt: 'Gift' },
  wirbel:       { id: 'wirbel', name: 'Wirbelsturm', stufe: 'legendary', wenn: 'du zum vierten Mal zuschlägst', dann: 'triffst du alle Gegner, immer kritisch', on: ['treffer'], makes: ['treffer', 'krit'], farbe: 'krit', ab: { etappe: 8, runs: 6 }, staerkt: 'Schläge' },
  zweites:      { id: 'zweites', name: 'Zweites Leben', stufe: 'legendary', wenn: 'du sterben würdest', dann: 'stehst du mit halbem Leben wieder auf. Danach zerbricht die Karte', on: [], makes: ['heilung'], farbe: 'heilung', ab: { etappe: 8, runs: 8 }, staerkt: 'Überleben' },
  // Mythisch
  glocke:       { id: 'glocke', name: 'Glocke des Glöckners', stufe: 'mythic', wenn: 'zehn Sekunden um sind', dann: 'läutet sie und trifft alle Gegner', on: [], makes: ['treffer'], farbe: 'treffer', ab: { siege: 1, runs: 25 }, staerkt: 'Jeden Treffer' },
  nachhall:     { id: 'nachhall', name: 'Endloser Nachhall', stufe: 'mythic', wenn: 'eine Kette läuft', dann: 'darf jedes Glied zweimal auslösen', on: ['treffer'], makes: [], farbe: 'blitz', ab: { siege: 2, runs: 30 }, staerkt: 'Alle Ketten' },
  schwarz:      { id: 'schwarz', name: 'Schwarzes Herz', stufe: 'mythic', wenn: 'dir Leben fehlt', dann: 'machst du mehr Schaden, kurz vor dem Tod doppelt so viel', on: [], makes: [], farbe: 'tod', ab: { siege: 3, runs: 35 }, staerkt: 'Jeden Schaden' },
  // Eigene Karten der Helden: Nur wer die Regel dazu hat, findet sie. Sie müssen nicht freigeschaltet werden.
  wachsklinge:   { id: 'wachsklinge', name: 'Wachsklinge', stufe: 'common', wenn: 'eine Kerze deiner Krone angeht', dann: 'fängt das Ziel Feuer', on: ['treffer'], makes: ['feuer'], farbe: 'feuer', eigen: 'kerzen' },
  heisswachs:    { id: 'heisswachs', name: 'Heißes Wachs', stufe: 'common', wenn: 'ein Treffer eine deiner Kerzen löscht', dann: 'steht der Angreifer in Flammen', on: [], makes: ['feuer'], farbe: 'feuer', eigen: 'kerzen' },
  laternenglas:  { id: 'laternenglas', name: 'Laternenglas', stufe: 'rare', wenn: 'alle deine Kerzen brennen', dann: 'bekommst du einen Schild, der sie schützt', on: [], makes: ['schild'], farbe: 'schild', eigen: 'kerzen' },
  dochtschere:   { id: 'dochtschere', name: 'Dochtschere', stufe: 'rare', wenn: 'ein Feuerstoß losgeht', dann: 'gehen zwei Kerzen an. Jede macht dein Feuer 8 % stärker', on: ['feuer'], makes: ['feuer'], farbe: 'feuer', eigen: 'kerzen' },
  ewigeslicht:   { id: 'ewigeslicht', name: 'Ewiges Licht', stufe: 'epic', wenn: 'deine Krone alle in Brand steckt', dann: 'bleiben drei Kerzen an. Jede macht dein Feuer 12 % stärker', on: [], makes: ['feuer'], farbe: 'feuer', eigen: 'kerzen', staerkt: 'Feuer' },
  gezinkt:       { id: 'gezinkt', name: 'Gezinkte Münze', stufe: 'common', wenn: '', dann: 'zeigt deine Münze in drei von vier Kämpfen Kopf, und Kopf wirkt stärker', on: [], makes: ['krit'], farbe: 'krit', eigen: 'glueck' },
  kehrseite:     { id: 'kehrseite', name: 'Kehrseite', stufe: 'common', wenn: 'deine Münze auf Zahl fällt', dann: 'macht in diesem Kampf alles doppelten Schaden', on: [], makes: [], farbe: 'treffer', eigen: 'glueck' },
  straehne:      { id: 'straehne', name: 'Glückssträhne', stufe: 'rare', wenn: 'eine Kette kritisch trifft', dann: 'darf jede Karte in ihr noch einmal auslösen. Dazu 10 % mehr kritische Treffer', on: ['krit'], makes: [], farbe: 'krit', eigen: 'glueck' },
  russgewitter:  { id: 'russgewitter', name: 'Rußgewitter', stufe: 'rare', wenn: 'der dritte kritische Treffer sitzt', dann: 'schlagen drei Blitze ein. Dazu 10 % mehr kritische Treffer', on: ['krit'], makes: ['blitz'], farbe: 'blitz', eigen: 'glueck' },
  doppeltnichts: { id: 'doppeltnichts', name: 'Doppelt oder nichts', stufe: 'epic', wenn: 'du zum fünften Mal zuschlägst', dann: 'fliegt die Münze noch einmal. Bei Kopf macht die ganze Kette dreifachen Schaden', on: ['treffer'], makes: ['treffer'], farbe: 'krit', eigen: 'glueck', staerkt: 'Schläge' },
  frischeerde:   { id: 'frischeerde', name: 'Frische Erde', stufe: 'common', wenn: 'ein Toter für dich aufsteht', dann: 'laden sich deine Gefährten auf', on: ['tod'], makes: ['trupp'], farbe: 'trupp', eigen: 'tote' },
  leichengift:   { id: 'leichengift', name: 'Leichengift', stufe: 'common', wenn: 'ein Toter für dich zuschlägt', dann: 'vergiftet er das Ziel', on: ['tod'], makes: ['gift'], farbe: 'gift', eigen: 'tote' },
  faulboden:     { id: 'faulboden', name: 'Fauler Boden', stufe: 'rare', wenn: 'Gift zum zehnten Mal schadet', dann: 'schlägt ein Toter aus der Erde zu, je mehr Gift, desto härter', on: ['gift'], makes: ['trupp', 'treffer'], farbe: 'gift', eigen: 'tote' },
  massengrab:    { id: 'massengrab', name: 'Massengrab', stufe: 'rare', wenn: 'der dritte Tote für dich aufsteht', dann: 'greifen alle drei gemeinsam an', on: ['tod'], makes: ['trupp', 'treffer'], farbe: 'trupp', eigen: 'tote' },
  keinerliegt:   { id: 'keinerliegt', name: 'Keiner bleibt liegen', stufe: 'epic', wenn: '', dann: 'bleiben die ersten drei Besiegten bis zum Ende bei dir, statt nur einer', on: ['tod'], makes: ['trupp'], farbe: 'trupp', eigen: 'tote', staerkt: 'Tote' },
  feinenadel:    { id: 'feinenadel', name: 'Feine Nadel', stufe: 'common', wenn: 'dein zweiter Schlag sitzt', dann: 'bluten das Ziel und sein Nachbar doppelt', on: ['treffer'], makes: ['blutung'], farbe: 'blutung', eigen: 'faden' },
  flickwerk:     { id: 'flickwerk', name: 'Flickwerk', stufe: 'common', wenn: 'deine Schere schneidet', dann: 'bekommst du einen Schild', on: ['blutung'], makes: ['schild'], farbe: 'schild', eigen: 'faden' },
  doppelnaht:    { id: 'doppelnaht', name: 'Doppelte Naht', stufe: 'rare', wenn: 'ein Gegner blutet', dann: 'blutet ein zweiter mit. Ist keiner da, blutet er doppelt', on: ['blutung'], makes: ['blutung'], farbe: 'blutung', eigen: 'faden' },
  kupferfaden:   { id: 'kupferfaden', name: 'Kupferfaden', stufe: 'rare', wenn: 'deine Schere schneidet', dann: 'läuft ein Blitz am Faden durch alle', on: ['blutung'], makes: ['blitz'], farbe: 'blitz', eigen: 'faden' },
  meisterschere: { id: 'meisterschere', name: 'Meisterschere', stufe: 'epic', wenn: '', dann: 'schneidet deine Schere schon nach sechs Stichen und um die Hälfte härter', on: ['blutung'], makes: ['blutung'], farbe: 'blutung', eigen: 'faden', staerkt: 'Blutung' },
  reisszahn:     { id: 'reisszahn', name: 'Reißzahn', stufe: 'common', wenn: 'der Wolf zubeißt', dann: 'trifft er auch den Nachbarn', on: ['treffer'], makes: ['treffer'], farbe: 'treffer', eigen: 'pelz' },
  korb:          { id: 'korb', name: 'Großmutters Korb', stufe: 'common', wenn: 'du den Wolfskopf absetzt', dann: 'heilst du dich', on: [], makes: ['heilung'], farbe: 'heilung', eigen: 'pelz' },
  vomweg:        { id: 'vomweg', name: 'Vom Weg ab', stufe: 'rare', wenn: 'eine Karte in einer Kette zum ersten Mal auslöst', dann: 'zählt sie für den Wolf doppelt', on: ['treffer'], makes: ['treffer'], farbe: 'treffer', eigen: 'pelz' },
  grossezaehne:  { id: 'grossezaehne', name: 'Große Zähne', stufe: 'rare', wenn: 'eine Kette als Wolf endet', dann: 'beißt er noch einmal zu, je länger die Kette, desto härter', on: ['treffer'], makes: ['treffer'], farbe: 'treffer', eigen: 'pelz' },
  wolfsstunde:   { id: 'wolfsstunde', name: 'Wolfsstunde', stufe: 'epic', wenn: 'der Wolf erwacht', dann: 'bleibt er bis zum Ende des Kampfs und beißt härter zu. Dafür tut dir jeder Treffer mehr weh', on: ['treffer'], makes: ['treffer'], farbe: 'treffer', eigen: 'pelz', staerkt: 'Lange Ketten' },
  trommelwirbel: { id: 'trommelwirbel', name: 'Trommelwirbel', stufe: 'common', wenn: 'die Trommel schlägt', dann: 'kommen deine nächsten drei Hiebe doppelt so schnell', on: ['treffer'], makes: ['treffer'], farbe: 'treffer', eigen: 'takt' },
  gleichschritt: { id: 'gleichschritt', name: 'Gleichschritt', stufe: 'common', wenn: 'die Trommel schlägt', dann: 'greift ein Gefährte mit an', on: ['treffer'], makes: ['trupp'], farbe: 'trupp', eigen: 'takt' },
  donnerfell:    { id: 'donnerfell', name: 'Donnerfell', stufe: 'rare', wenn: 'die Trommel schlägt', dann: 'schlägt ein starker Blitz ein', on: ['treffer'], makes: ['blitz'], farbe: 'blitz', eigen: 'takt' },
  zugabe:        { id: 'zugabe', name: 'Zugabe', stufe: 'rare', wenn: 'ein Gegner durch den Trommelschlag fällt oder ein Boss ein Fünftel Leben verliert', dann: 'folgt sofort noch ein Trommelschlag', on: ['treffer', 'tod'], makes: ['treffer'], farbe: 'treffer', eigen: 'takt' },
  generalmarsch: { id: 'generalmarsch', name: 'Generalmarsch', stufe: 'epic', wenn: 'die Trommel schlägt', dann: 'kommt danach die ganze letzte Kette noch einmal, halb so stark', on: ['treffer'], makes: ['treffer', 'blitz'], farbe: 'blitz', eigen: 'takt', staerkt: 'Trommelschläge' },
};
/** Alle Karten, die nur dieser Held findet. */
export const eigene = (s: Spielweise | undefined): CardId[] => s ? CARD_IDS.filter(c => CARDS[c].eigen === s) : [];
export const CARD_IDS = Object.keys(CARDS) as CardId[];
/** Karten, die ohne jede andere Karte schon etwas tun. */
export const START_CARDS: CardId[] = ['klinge', 'gewitter', 'vergeltung', 'haut', 'funke', 'rausch', 'giftklinge', 'auge', 'brandaxt', 'fackel'];

export interface Troop {
  id: TroopId; name: string; /** Was er tut und wann er kommt. */ ruf: string;
  on: Sig[]; makes: Sig[]; /** Kommt bei jedem wievielten eigenen Schlag, 0: greift nicht an. */ every: number; unlock?: string; farbe: Sig;
}
export const TROOPS: Record<TroopId, Troop> = {
  egel:       { id: 'egel', name: 'Blutegel', ruf: 'Beißt bei jedem zweiten deiner Schläge und wenn du dich heilst. Das Ziel blutet.', on: ['trupp', 'heilung'], makes: ['trupp', 'treffer', 'blutung'], every: 2, farbe: 'blutung' },
  priesterin: { id: 'priesterin', name: 'Sturmpriesterin', ruf: 'Ruft bei jedem dritten deiner Schläge einen Blitz und schickt jedem deiner Blitze einen hinterher.', on: ['trupp', 'blitz'], makes: ['trupp', 'blitz'], every: 3, farbe: 'blitz' },
  knecht:     { id: 'knecht', name: 'Henkersknecht', ruf: 'Schlägt bei jedem dritten deiner Schläge hart zu und immer, wenn ein Gegner fünf Blutungen hat.', on: ['trupp', 'blutung'], makes: ['trupp', 'treffer'], every: 3, farbe: 'treffer' },
  kroete:     { id: 'kroete', name: 'Steinkröte', ruf: 'Gibt dir sofort einen neuen Schild, wenn deiner bricht.', on: ['trupp', 'schild'], makes: ['trupp', 'schild'], every: 0, farbe: 'schild' },
  wolf:       { id: 'wolf', name: 'Wolfswelpe', ruf: 'Beißt bei jedem zweiten deiner Schläge. Stirbt ein Gegner oder verliert ein Boss ein Fünftel Leben, beißt er sofort noch einmal.', on: ['trupp', 'tod'], makes: ['trupp', 'treffer'], every: 2, unlock: 'Besiege den Wolfswelpen im Wald.', farbe: 'treffer' },
  irrlicht:   { id: 'irrlicht', name: 'Moorfunke', ruf: 'Wiederholt deine letzte Karte, bei jedem dritten deiner Schläge und wenn ein Gegner stirbt oder ein Boss ein Fünftel Leben verliert.', on: ['trupp', 'tod'], makes: ['trupp', 'treffer', 'blitz', 'blutung'], every: 3, unlock: 'Besiege den Moorfunken im Moor.', farbe: 'heilung' },
  kraehe:     { id: 'kraehe', name: 'Krähenhexe', ruf: 'Vergiftet bei jedem dritten deiner Schläge den vordersten Gegner.', on: ['trupp', 'gift'], makes: ['trupp', 'gift'], every: 3, unlock: 'Besiege 60 Gegner.', farbe: 'gift' },
  ranke:      { id: 'ranke', name: 'Dornenranke', ruf: 'Schlägt zurück, wenn du getroffen wirst, und jedes Mal, wenn du dich heilst.', on: ['trupp', 'heilung'], makes: ['trupp', 'treffer', 'schild'], every: 0, unlock: 'Stehe vor dem ersten Boss.', farbe: 'heilung' },
  knochen:    { id: 'knochen', name: 'Knochenritter', ruf: 'Schlägt bei jedem vierten deiner Schläge zu und setzt das Ziel in Brand.', on: ['trupp', 'feuer'], makes: ['trupp', 'treffer', 'feuer'], every: 4, unlock: 'Besiege drei verschiedene Bosse.', farbe: 'feuer' },
  schwan:     { id: 'schwan', name: 'Schwanenbruder', ruf: 'Schlägt bei jedem vierten deiner Schläge mit dem Flügel zu und gibt dir einen Schild.', on: ['trupp', 'schild'], makes: ['trupp', 'treffer', 'schild'], every: 4, unlock: 'Löse eine Kette mit 20 Gliedern aus.', farbe: 'schild' },
  reh:        { id: 'reh', name: 'Rehbrüderchen', ruf: 'Stößt bei jedem dritten deiner Schläge mit dem Geweih zu.', on: ['trupp', 'treffer'], makes: ['trupp', 'treffer'], every: 3, unlock: 'Kaufe zehnmal im Shop ein.', farbe: 'heilung' },
  falada:     { id: 'falada', name: 'Falada', ruf: 'Fährt bei jedem vierten deiner Schläge als Geist durch den vordersten Gegner.', on: ['trupp', 'treffer'], makes: ['trupp', 'treffer'], every: 4, unlock: 'Besiege fünf verschiedene Bosse.', farbe: 'treffer' },
  zinn:       { id: 'zinn', name: 'Zinnsoldat', ruf: 'Stürmt bei jedem fünften deiner Schläge mit dem Bajonett vor.', on: ['trupp', 'treffer'], makes: ['trupp', 'treffer'], every: 5, unlock: 'Besiege 140 Gegner.', farbe: 'schild' },
  maeher:     { id: 'maeher', name: 'Sensenscheuche', ruf: 'Mäht bei jedem fünften deiner Schläge durch alle Gegner. Die vorderen zwei bluten.', on: ['trupp', 'blutung'], makes: ['trupp', 'treffer', 'blutung'], every: 5, unlock: 'Besiege dreimal den ersten Boss.', farbe: 'feuer' },
};
export const TROOP_IDS = Object.keys(TROOPS) as TroopId[];
export const BASE_TROOPS: TroopId[] = ['egel', 'priesterin', 'knecht', 'kroete'];
export const MAX_TROOPS = 3;

export interface Enemy {
  id: EnemyId; name: string; hp: number; dmg: number; every: number; hinweis: string;
  bleedRes?: number; fireRes?: number; giftRes?: number; boltRes?: number; armor?: number;
  /** Trifft ihn ein Hieb, bricht seine Kruste auf: So viel Schaden brennt am Ende der Kette zurück, einmal je Kette, nie tödlich. Gift, Blutung, Blitz und Feuer lassen sie zu. */ glut?: number;
  /** Von der Tinte befallen, je Gegner eine Regel (Schritt `tinte` in combat.ts). Torfmann: steht einmal mit diesem Anteil seines Lebens wieder auf, wenn dann noch jemand steht. */ wieder?: number;
  /** Tintenhirsch: scharrt so viele Sekunden, bevor er losrennt. Eine Kette dazwischen bringt ihn aus dem Tritt. */ scharrt?: number;
  /** Herold: bläst bei jedem dritten Mal ins Horn statt zuzuschlagen. Der nächste Hieb aller anderen trifft um diesen Anteil härter. */ horn?: number;
  /** Zofe: So viel vom ersten Hieb oder Blitz jeder Kette zerspringt an ihrer Porzellanmaske. */ maske?: number;
  /** Henker: trifft immer den Helden, jeder Hieb hinterlässt eine Kerbe im Beil und macht den nächsten um diesen Anteil härter (höchstens `B.tinte.kerben`). */ kerbt?: number;
  /** Hofgans: Stirbt eine, werden alle übrigen um diesen Anteil stärker und beißen sofort. */ zorn?: number;
  /** Lehnstuhl: packt einen Gefährten und hält ihn, bis ihn so viele Treffer aus eigenen Ketten erwischt haben oder er fällt. */ packt?: number;
  /** Leibjäger: zielt so viele Sekunden. Nimmt er dabei `B.tinte.zittert` seines Lebens als Schaden, verzieht er, sonst geht der Bolzen durch einen Gefährten in den Helden. */ zielt?: number;
  /** Leermantel: So viel von jedem Hieb geht durch ihn hindurch. Blitz, Feuer, Gift und Blutung treffen voll. */ leer?: number;
  /** Mundschenk: schenkt den anderen reihum ein, sie heilen diesen Anteil ihres Lebens. Bei jedem dritten Mal trinkt der Held: Gift, das am Schild vorbeigeht und nie tötet. */ schenkt?: number;
  /** Schreiber: notiert, was ihn in deiner letzten Kette getroffen hat. Dieselbe Karte oder derselbe Gefährte trifft ihn in der nächsten um diesen Anteil schwächer. */ schreibt?: number;
  /** Pfänder: nimmt dir den ganzen Schild und trägt ihn selbst, bis ihn ein kritischer Treffer oder sein Tod zurückgibt. */ pfaendet?: true;
  /** Siegelkäfer: Jeder lebende macht deine Heilung um diesen Anteil kleiner (höchstens `B.tinte.versiegelt`). */ klebt?: number;
  /** Leierkastenmann: dreht an zwei von drei Zügen die Kurbel. Alle anderen warten dann um diesen Anteil kürzer bis zu ihrem Angriff. */ leiert?: number;
  /** Schuldtruhe: so viele Zähne liegen darin. Alle `B.tinte.verfall` Sekunden einer weniger, mindestens `B.tinte.rest`. */ schatz?: number;
  /** Wäger: legt bei jedem dritten Zug deinen Schaden gegen seinen. Wer mehr geschafft hat, dessen nächster Hieb zählt so viel. */ wiegt?: number;
  /** Wachsmann: Jeder Treffer macht ihn weicher, um so viel stärker wirkt der nächste. Trifft ihn eine Weile nichts, wird er wieder hart. */ weich?: number;
  /** Aktenmotte: frisst sich an einer deiner Karten fest, sie trifft um diesen Anteil schwächer, solange die Motte lebt. */ frisst?: number;
  /** Galgenrabe: hackt nie auf Gefährten und um so viel härter, je weniger Leben der Held noch hat. */ aas?: number;
  /** Alraune: Ihr Todesschrei reißt die laufende Kette ab, solange noch ein anderer Gegner steht. */ schrei?: true;
  /** Weidenkerl: heilt je Schluck diesen Anteil, solange ihn nichts trifft. */ saft?: number;
}
export const ENEMIES: Record<EnemyId, Enemy> = {
  ratte:      { id: 'ratte', name: 'Topfdeckelratte', hp: 36, dmg: 4, every: 4.4, hinweis: 'Klein, schnell, kommt nie allein' },
  scheuche:   { id: 'scheuche', name: 'Vogelscheuche', hp: 92, dmg: 7, every: 5.0, hinweis: 'Aus Stroh: blutet nur halb, brennt aber lichterloh', bleedRes: .5, fireRes: 1.5 },
  moorkroete: { id: 'moorkroete', name: 'Moorkröte', hp: 100, dmg: 8, every: 5.4, hinweis: 'Nass und zäh: Blitze und Feuer wirken nur halb', boltRes: .5, fireRes: .5 },
  riese:      { id: 'riese', name: 'Hungriger Riese', hp: 215, dmg: 18, every: 6.8, hinweis: 'Schlägt selten, aber hart' },
  wolfG:      { id: 'wolfG', name: 'Wolfswelpe', hp: 230, dmg: 9, every: 2.9, hinweis: 'Beißt schnell. Besiegt kommt er mit dir' },
  irrlichtG:  { id: 'irrlichtG', name: 'Moorfunke', hp: 170, dmg: 9, every: 3.6, hinweis: 'Ruft Ratten ins Moor. Besiegt kommt er mit dir' },
  gloeckner:  { id: 'gloeckner', name: 'Der Glöckner im Moor', hp: 620, dmg: 14, every: 5.0, hinweis: 'Läutet erst eine Meute herbei, dann schützt ihn die Glocke: Hiebe, Blutung und Gift wirken schwächer', armor: 2, bleedRes: .75, giftRes: .8 },
  // Zweite Etappe: das Scherbenschloss
  apfel:      { id: 'apfel', name: 'Bissiger Apfel', hp: 34, dmg: 4.5, every: 4.0, hinweis: 'Selbst vergiftet: Gift wirkt nur halb', giftRes: .5 },
  kerze:      { id: 'kerze', name: 'Kerzendiener', hp: 88, dmg: 7, every: 4.8, hinweis: 'Aus Wachs: blutet nur halb, brennt aber lichterloh', bleedRes: .5, fireRes: 1.5 },
  ritter:     { id: 'ritter', name: 'Hohler Ritter', hp: 165, dmg: 14, every: 6.2, hinweis: 'Niemand drin: Blutung und Gift wirken nur halb, Blitze umso mehr', armor: 2, bleedRes: .5, giftRes: .5, boltRes: 1.4 },
  koenigin:   { id: 'koenigin', name: 'Die Spiegelkönigin', hp: 640, dmg: 13, every: 4.6, hinweis: 'Ihr Spiegel schluckt Schaden und wirft deine letzte Karte zurück. Nur lange Ketten machen Risse' },
  // Zweite Etappe, anderer Weg: der Lebkuchenwald
  lebmann:    { id: 'lebmann', name: 'Angebissener Lebkuchenmann', hp: 32, dmg: 4.5, every: 3.9, hinweis: 'Trocken wie Zunder: Feuer wirkt stärker, bluten kann er kaum', fireRes: 1.4, bleedRes: .5 },
  gummi:      { id: 'gummi', name: 'Gummibär', hp: 98, dmg: 7, every: 4.9, hinweis: 'Zäh und klebrig: Blitze wirken nur halb, Gift umso mehr', boltRes: .5, giftRes: 1.4 },
  nussknacker: { id: 'nussknacker', name: 'Nussknacker', hp: 160, dmg: 14, every: 6.1, hinweis: 'Aus Hartholz: Blutung und Gift wirken nur halb, dafür brennt er gut', armor: 2, bleedRes: .5, giftRes: .5, fireRes: 1.4 },
  // Dritte Etappe: die stille Stadt
  pfeifratte: { id: 'pfeifratte', name: 'Pfeifratte', hp: 36, dmg: 4.5, every: 3.9, hinweis: 'Trägt Frack und pfeift falsch. Kommt in Scharen' },
  waechter:   { id: 'waechter', name: 'Nachtwächter', hp: 120, dmg: 9, every: 5.2, hinweis: 'Schläft im Stehen, seine Laterne nicht: Feuer wirkt nur halb, Blitze umso mehr', fireRes: .5, boltRes: 1.4 },
  musikanten: { id: 'musikanten', name: 'Die Stadtmusikanten', hp: 190, dmg: 14, every: 6.0, hinweis: 'Vier Tiere, ein Turm: zäh, aber Gift steckt alle an', armor: 2, giftRes: 1.5 },
  faenger:    { id: 'faenger', name: 'Der Rattenfänger', hp: 560, dmg: 13, every: 4.4, hinweis: 'Sein Lied lockt einen deiner Gefährten zu ihm. Eine lange Kette holt sie zurück' },
  // Dritte Etappe, anderer Weg: das schlafende Schloss
  kuechenjunge: { id: 'kuechenjunge', name: 'Küchenjunge', hp: 36, dmg: 4.5, every: 3.9, hinweis: 'Schläft im Stehen. Die Dornen auf ihm brennen gut', fireRes: 1.4 },
  wachhund:   { id: 'wachhund', name: 'Schlafender Wachhund', hp: 112, dmg: 8, every: 4.6, hinweis: 'Knurrt im Traum: Blitze wirken nur halb, dafür blutet er stark', boltRes: .5, bleedRes: 1.4 },
  koch:       { id: 'koch', name: 'Der Koch', hp: 195, dmg: 17, every: 7.2, hinweis: 'Holt seit hundert Jahren zur Ohrfeige aus. Sie kommt selten, aber sie kommt', armor: 2, giftRes: 1.4 },
  // Nach Fotos des Auftraggebers, geliehen von vielen Orten
  roggenmuhme: { id: 'roggenmuhme', name: 'Roggenmuhme', hp: 104, dmg: 8, every: 5.2, hinweis: 'Holt Kinder aus dem Kornfeld. Gift wirkt nur halb, dafür brennt ihr Strohkleid lichterloh', giftRes: .5, fireRes: 1.5 },
  spindelspinne: { id: 'spindelspinne', name: 'Spindelspinne', hp: 122, dmg: 6, every: 3.2, hinweis: 'Schnell auf acht Beinen. Aus Holz: blutet nur halb, aber Blitze spalten sie', bleedRes: .5, boltRes: 1.4 },
  butzemann:  { id: 'butzemann', name: 'Butzemann', hp: 160, dmg: 12, every: 5.6, hinweis: 'Seine Lumpen dämpfen jeden Hieb, aber Gift zieht tief hinein', armor: 2, giftRes: 1.4 },
  koehler:    { id: 'koehler', name: 'Köhler', hp: 130, dmg: 9, every: 5.6, hinweis: 'Unter der Kruste glüht er noch. Jede Kette mit einem Hieb gegen ihn verbrennt dich, Gift, Blutung und Blitze nicht. Feuer wirkt kaum', fireRes: .4, glut: 1.6 },
  // Erste Etappe, von der Tinte befallen
  torfmann:   { id: 'torfmann', name: 'Torfmann', hp: 96, dmg: 8, every: 5.2, hinweis: 'Das Moor gibt ihn nicht her: Er steht einmal wieder auf, solange noch ein anderer steht. Fällt er zuletzt, bleibt er liegen', wieder: .35 },
  tintenhirsch: { id: 'tintenhirsch', name: 'Tintenhirsch', hp: 150, dmg: 23, every: 5.0, hinweis: 'Scharrt erst, dann rennt er los und trifft sehr hart. Eine Kette ab drei Gliedern, die ihn trifft, bringt ihn vorher aus dem Tritt', scharrt: 3 },
  galgenrabe: { id: 'galgenrabe', name: 'Galgenrabe', hp: 38, dmg: 4.2, every: 4.2, hinweis: 'Kommt selten allein und hackt immer auf dich, nie auf Gefährten. Je weniger Leben du hast, desto härter', aas: .9 },
  alraune:    { id: 'alraune', name: 'Alraune', hp: 68, dmg: 5, every: 4.6, hinweis: 'Klein und zäh. Ihr Todesschrei reißt deine laufende Kette ab, außer sie fällt als Letzte', schrei: true },
  weidenkerl: { id: 'weidenkerl', name: 'Weidenkerl', hp: 184, dmg: 15, every: 7.0, hinweis: 'Schwer und langsam. Heilt sich, solange ihn nichts trifft. Feuer wirkt doppelt', fireRes: 2, saft: .022 },
  // Akt 2: der Hof, ebenfalls von der Tinte befallen.
  herold:     { id: 'herold', name: 'Herold', hp: 92, dmg: 7, every: 4.6, hinweis: 'Hält wenig aus, aber jeder dritte Atemzug gehört dem Horn. Danach schlagen alle anderen härter zu', horn: .6 },
  zofe:       { id: 'zofe', name: 'Zofe', hp: 104, dmg: 8, every: 4.2, hinweis: 'Der erste Treffer jeder Kette zerspringt an ihrer Porzellanmaske. Lange Ketten treffen sie besser als einzelne harte Hiebe', maske: .8 },
  henker:     { id: 'henker', name: 'Henker', hp: 172, dmg: 13, every: 6.6, hinweis: 'Schlägt selten und immer auf dich. Jeder Hieb ist eine Kerbe im Beil, und jede Kerbe macht den nächsten schwerer', armor: 1, kerbt: .25 },
  hofgans:    { id: 'hofgans', name: 'Hofgans', hp: 40, dmg: 4.2, every: 3.8, hinweis: 'Kommt nie allein und beißt schnell. Stirbt eine, werden die anderen wütend', zorn: .25 },
  lehnstuhl:  { id: 'lehnstuhl', name: 'Lehnstuhl', hp: 158, dmg: 11, every: 5.6, hinweis: 'Packt einen Gefährten und hält ihn fest. Triff den Stuhl viermal, dann lässt er los. Holz und Polster brennen gut', bleedRes: .5, fireRes: 1.4, packt: 4 },
  leibjaeger: { id: 'leibjaeger', name: 'Leibjäger', hp: 250, dmg: 20, every: 4.0, hinweis: 'Zielt lange. Genug Schaden in dieser Zeit, und er verzieht. Sonst geht der Bolzen durch einen Gefährten hindurch in dich', zielt: 3.4 },
  leermantel: { id: 'leermantel', name: 'Leerer Mantel', hp: 98, dmg: 10, every: 5.0, hinweis: 'Niemand drin: Hiebe gehen halb durch ihn hindurch. Blitz und Feuer treffen ihn voll', bleedRes: .5, leer: .5 },
  mundschenk: { id: 'mundschenk', name: 'Mundschenk', hp: 146, dmg: 9, every: 4.8, hinweis: 'Schenkt den anderen ein, dann heilen sie. Bei jedem dritten Mal trinkst du mit: Gift, das kein Schild aufhält', giftRes: .5, schenkt: .14 },
  // Akt 3: das Amt, das die Schulden eintreibt, ebenfalls von der Tinte befallen.
  schreiber:  { id: 'schreiber', name: 'Schreiber', hp: 128, dmg: 10, every: 5.0, hinweis: 'Schreibt mit, was ihn trifft. Was in deiner letzten Kette stand, trifft ihn in der nächsten nur halb. Wechsle ab', schreibt: .5 },
  pfaender:   { id: 'pfaender', name: 'Pfänder', hp: 200, dmg: 15, every: 6.0, hinweis: 'Nimmt dir deinen Schild weg und trägt ihn selbst. Ein kritischer Treffer holt ihn zurück', armor: 1, pfaendet: true },
  siegelkaefer: { id: 'siegelkaefer', name: 'Siegelkäfer', hp: 40, dmg: 4.6, every: 4.0, hinweis: 'Kommt in Scharen und versiegelt deine Wunden: Jeder, der noch lebt, macht deine Heilung kleiner', klebt: .2 },
  leierkastenmann: { id: 'leierkastenmann', name: 'Leierkastenmann', hp: 118, dmg: 7, every: 3.6, hinweis: 'Schlägt kaum zu. Aber solange er dreht, greifen alle anderen schneller an', leiert: .6 },
  schuldtruhe: { id: 'schuldtruhe', name: 'Schuldtruhe', hp: 205, dmg: 11, every: 5.6, hinweis: 'Zäh und gepanzert. Bricht sie auf, bekommst du Zähne, umso mehr, je schneller du warst. Holz brennt gut', armor: 3, bleedRes: .5, giftRes: .5, fireRes: 1.4, schatz: 9 },
  waeger:     { id: 'waeger', name: 'Wäger', hp: 330, dmg: 17, every: 3.8, hinweis: 'Zwei Schalen, dein Schaden gegen seinen. Wer beim Ausschlag mehr geschafft hat, dessen nächster Hieb zählt doppelt', wiegt: 2 },
  wachsmann:  { id: 'wachsmann', name: 'Wachsmann', hp: 200, dmg: 14, every: 5.4, hinweis: 'Jeder Treffer macht ihn weicher und langsamer, Feuer schmilzt ihn. Lässt du ihn in Ruhe, wird er wieder hart', armor: 2, bleedRes: .5, fireRes: 1.5, weich: .06 },
  aktenmotte: { id: 'aktenmotte', name: 'Aktenmotte', hp: 38, dmg: 4.3, every: 3.9, hinweis: 'Kommt in Scharen. Frisst sich an einer deiner Karten fest: Die trifft nur halb so hart, bis die Motte tot ist', fireRes: 1.5, frisst: .5 },
  // Ausgeloste Bosse mit eigenen Regeln in chef/.
  altwolf:    { id: 'altwolf', name: 'Der Lahme Wolf', hp: 880, dmg: 19, every: 5.0, hinweis: 'Seine Naht reißt unter Treffern auf. Dann steckt er mehr ein und wird schneller' },
  dasirrlicht: { id: 'dasirrlicht', name: 'Das Irrlicht', hp: 990, dmg: 20.5, every: 4.6, hinweis: 'Nur ein Licht ist echt. Ketten über viele Lichter finden es' },
  hexe:       { id: 'hexe', name: 'Die Knusperhexe', hp: 575, dmg: 13, every: 4.6, hinweis: 'Mästet deine Gefährten und holt sich den stärksten. Brich den Ofen auf' },
  rumpel:     { id: 'rumpel', name: 'Rumpelstilzchen', hp: 650, dmg: 16, every: 4.2, hinweis: 'Spinnt deine Zähne zu Gold, das ihn heilt. Kritische Treffer reißen den Faden' },
  tod:        { id: 'tod', name: 'Gevatter Tod', hp: 960, dmg: 15.5, every: 5.6, hinweis: 'Löscht ein Lebenslicht nach dem anderen. Triffst du ihn hart genug, geht eins wieder an' },
  zahnfee:    { id: 'zahnfee', name: 'Die Zahnfee', hp: 630, dmg: 14, every: 4.4, hinweis: 'Zieht dir Karten und trägt sie als Halsband. Deine Hiebe, vor allem Klicks, reißen es ab' },
  sandmann:   { id: 'sandmann', name: 'Der Sandmann', hp: 620, dmg: 13, every: 4.6, hinweis: 'Stiehlt Augen: Wem eins fehlt, der trifft nur jedes zweite Mal. Starke Ketten reißen seinen Sack auf' },
  fee:        { id: 'fee', name: 'Die Dreizehnte Fee', hp: 680, dmg: 11, every: 3.2, hinweis: 'Jede deiner Ketten deckt einen Teller, ihre Angriffe auch. Wer den dreizehnten deckt, bestimmt, wen der Fluch trifft' },
  blaubart:   { id: 'blaubart', name: 'Blaubart', hp: 680, dmg: 14.4, every: 5.0, hinweis: 'Drei Türen schützen ihn. Jede deiner Karten und jeder Gefährte öffnet je Tür nur einen Riegel' },
  marionette: { id: 'marionette', name: 'Die Marionette', hp: 690, dmg: 15, every: 4.6, hinweis: 'Hängt an fünf Fäden. Lange Ketten schneiden sie durch, sonst knüpfen die Hände sie wieder an' },
  teufel:     { id: 'teufel', name: 'Der Teufel mit den drei goldenen Haaren', hp: 720, dmg: 13, every: 4.6, hinweis: 'In jedem goldenen Haar steckt eine Kraft. Eine starke Kette reißt das Haar aus, das gerade glüht' },
  geist:      { id: 'geist', name: 'Der Geist im Glas', hp: 700, dmg: 12, every: 4.4, hinweis: 'Er wächst die ganze Zeit und schlägt immer härter zu. Dein Schaden drückt ihn zurück, bis ihn seine Flasche einsaugt' },
  frost:      { id: 'frost', name: 'Väterchen Frost', hp: 830, dmg: 18, every: 4.8, hinweis: 'Friert deine Karten ein und schlägt mit dem zu, was sie ausgelöst hätten. Ketten tauen das Eis, dann stürzt alles auf ihn' },
  menschenfresser: { id: 'menschenfresser', name: 'Der Menschenfresser', hp: 790, dmg: 14.5, every: 4.4, hinweis: 'Zu groß für das Bild. Deine Ketten vertreiben erst seine Hand, dann seinen Stiefel. Dann stolpert er, und sein Gesicht ist schutzlos' },
  heinrich:   { id: 'heinrich', name: 'Der Eiserne Heinrich', hp: 670, dmg: 11.7, every: 4.8, hinweis: 'Seine Eisenbänder fangen deinen Schaden auf, sein nächster Hieb gibt ihn zurück. Triff ihn vorher hart genug, dann springt ein Band' },
  hans:       { id: 'hans', name: 'Hans mein Igel', hp: 780, dmg: 13.8, every: 4.6, hinweis: 'Spickt euch mit seinen Stacheln, dann trifft er härter. Deine Ketten schleudern sie zurück. Hat er keinen mehr, ist er schutzlos' },
  kater:      { id: 'kater', name: 'Der Gestiefelte Kater', hp: 700, dmg: 11, every: 4.2, hinweis: 'Wettet, dass du deine längste Kette nicht wiederholst. Schaffst du es doch, ist er schutzlos. Und trau ihm nicht, wenn er tot aussieht' },
  nixe:       { id: 'nixe', name: 'Die Nixe im Teich', hp: 785, dmg: 17.5, every: 4.8, hinweis: 'Zieht dich an ihrem Haken in den Teich. Ketten ziehen dagegen, bis sie selbst an Land liegt' },
  ilsebill:   { id: 'ilsebill', name: 'Die Frau des Fischers', hp: 900, dmg: 17, every: 4.2, hinweis: 'Ihr ist nichts genug. Jede Kette macht sie gieriger, bis der nächste Wunsch in Erfüllung geht: noch eine Krone. Nach der dritten wünscht sie sich zu viel und verliert alles' },
  maus:       { id: 'maus', name: 'Der Mausekönig', hp: 745, dmg: 12, every: 4.4, hinweis: 'Jeder wache Kopf auf seinen Schultern frisst ein Glied deiner Kette und schläft dann satt ein. Schlafen alle, fällt seine Krone' },
  machandel:  { id: 'machandel', name: 'Der Vogel vom Machandelbaum', hp: 1050, dmg: 23, every: 4.6, hinweis: 'Singt drei Strophen, dann fällt der Mühlstein. Jede andere Art von Treffer setzt eine Feder in Brand. Brennen alle sechs, stürzt er ab' },
  einhorn:    { id: 'einhorn', name: 'Das Schwarze Einhorn', hp: 900, dmg: 21.5, every: 4.6, hinweis: 'Nimmt Anlauf auf dich. Deine Ketten drängen es zu einer Birke hin, dort rennt es sich fest. Dann treibt jede Kette einen Speer tiefer' },
  taenzerin:  { id: 'taenzerin', name: 'Die Tänzerin in den roten Schuhen', hp: 900, dmg: 16, every: 4.2, hinweis: 'Dreht sich immer schneller. Steht sie auf der Spitze, bringen deine Ketten sie zu Fall: je schneller sie war, desto tiefer stürzt sie' },
  schwestern: { id: 'schwestern', name: 'Schneeweißchen und Rosenrot', hp: 850, dmg: 17, every: 4.4, hinweis: 'Zwei Schwestern, ein Leben. Vorn steht immer nur eine. Lange Ketten zwingen sie zum Tausch, beim dritten Mal reißt die Ranke, die sie verbindet' },
  froschkoenig: { id: 'froschkoenig', name: 'Der Froschkönig', hp: 790, dmg: 15, every: 4.4, hinweis: 'Seine goldene Kugel wird mit jedem Glied deiner Ketten schwerer. Wird sie zu schwer, begräbt sie den, bei dem sie gerade liegt. Deine Ketten stoßen sie zu ihm zurück' },
  koeder:     { id: 'koeder', name: 'Kleines Licht', hp: 34, dmg: 5.8, every: 6.4, hinweis: 'Lockt deine Gefährten an. Echt ist es nicht' },
  ofen:       { id: 'ofen', name: 'Der Ofen', hp: 160, dmg: 0, every: 99, hinweis: 'Brich ihn auf, bevor es gar ist', fireRes: .5 },
};

/** Stellschrauben des Kampfs. */
export const B = {
  /** Pakt aus einem Ereignis: so viel stärker ist der nächste Kampf. */
  pakt: { hp: 1.35, dmg: 1.25 },
  /** Von der Tinte befallen. liegt: Sekunden, bis der Torfmann wieder steht. kette: Glieder, die den Hirsch aus dem Tritt bringen. ruhe und schluck: so lange darf den Weidenkerl nichts treffen, bis er sich heilt, danach alle so viele Sekunden. ruhe ist kürzer als `mainEvery`: Wer nur zuschlägt, lässt ihm zwischen zwei Hieben einen Schluck, Blutung, Gift, Feuer und lange Ketten lassen ihm keinen. */
  tinte: { liegt: 3.4, kette: 3, ruhe: 2, schluck: 1.6, /** Kerben im Beil des Henkers, höchstens. */ kerben: 4, /** Anteil seines Lebens, der den Leibjäger beim Zielen stört, und so viele Sekunden fällt ein getroffener Gefährte aus. */ zittert: .11, weg: 7, /** Gift im Becher, Anteil an der Wucht des Mundschenks. */ becher: .8, /** So viel Heilung nehmen Siegelkäfer höchstens. */ versiegelt: .8, /** Schuldtruhe: alle so viele Sekunden ein Zahn weniger, aber nie unter `rest`. */ verfall: 4, rest: 2, /** Wäger: So schwer wiegt dein Schaden (Anteil an seinem Leben) gegen seinen (Anteil an deinem). */ gewicht: .55, /** Wachsmann: höchstens so oft weicher, so viele Sekunden wartet er dabei je Mal länger, und nach so vielen Sekunden Ruhe ist er wieder hart. */ weich: 8, zaeh: .15, haertet: 3.4 },
  mainHp: 87, mainDmg: 9, cleave: .5, mainEvery: 3.0,
  clickEvery: 7,
  bleedTick: 3.0, bleedDmg: 1.5, bleedCap: 5,
  boltDmg: 20.5, funke: 42, himmel: 22, zorn: 1.05, priestBolt: 12,
  /** Platzende Blutung: Schaden je Stapel, und um so viel wächst er mit jedem Stapel. Ab `urteil` Stapeln ist es ein Zündpunkt. */ burstPerStack: 5, burstMehr: .05, urteil: 5,
  durst: .09, ernte: 22, /** Donnergroll: Ladung je Blitz, voll, und was der eine Hieb dann mehr macht. */ grollPer: 30, grollCap: 100, grollHieb: 1200, /** Um diesen Anteil seines Abstands verspätet sich der Getroffene. */ grollStarr: .7,
  haut: 5, kroeteSchild: 3, shieldCap: 45,
  /** Scherben: Schaden, dazu je Punkt des zerbrochenen Schilds, auch beim Funkenpanzer. Ab `schildGross` ist es ein Zündpunkt. */ scherben: 18, scherbenJe: .7, funkenJe: .8, schildGross: 13, ueberfluss: 2, schwer: .8,
  egel: 6, knecht: 18, wolf: 19, kraehe: 20, knochen: 7, knochenGlut: 1, ranke: 20, schwan: 12, schwanSchild: 4, reh: 9, falada: 17, zinn: 24, maeher: 9,
  troopTarget: .1,
  flink: .35, schleif: 15, fell: 4, trommel: 1.33, trommelHart: .4, leitHart: 1.5, fahrt: .26, fahrtMax: 1.3, gnade: .14,
  /** Rußgänger: Chance auf Kopf beim Münzwurf vor jedem Kampf, Chance auf Krits bei Kopf, Aufschlag auf Chancen in Ereignissen und ihre Obergrenze. */
  glueck: { kopf: .5, krit: .15, ereignis: .1, hoechstens: .95 },
  /** Kerzenprinz: Kerzen der Krone, Hitze für alle, wenn sie voll brennt, und was die Karten daraus machen. Dochtschere: so viele Kerzen gehen an. Ewiges Licht: so viele bleiben an. Bei beiden: so viel stärker wird sein Feuer je brennender Kerze. */
  kerzen: { zahl: 5, hitze: 2, klinge: 2, wachs: 6, glas: 14, docht: 2, bleibt: 3, dochtHell: .08, ewigHell: .12 },
  /** Rußgänger: Gezinkte Münze (Chance auf Kopf, bei Kopf noch mehr und härtere Krits), Kehrseite (Aufschlag auf allen Schaden bei Zahl), Rußgewitter (beim wievielten Krit, Blitze, Schaden), Doppelt oder nichts (bei jedem wievielten Hieb, wie stark bei Kopf). */
  /** Halber Kegelbruder (Ereignis): bei jedem so vielten eigenen Hieb ein Wurf auf alle. */ kegel: { takt: 3, wurf: 9 },
  muenze: { gezinkt: .75, krit: .36, wucht: 1.7, zahl: 1, ab: 3, blitze: 3, blitz: 16, wurf: 5, mal: 3 },
  /** Totengräber: Wer bei ihm bleibt, schlägt bei jedem so vielten eigenen Schlag mit, so hart, und so viele bleiben mit „Keiner bleibt liegen“. Schlag eines Toten, der gerade aufsteht, und wie er mit der Stärke der Gegner wächst. Frische Erde: Anteil der Ladung. Leichengift: Gift. Fauler Boden: nach so vielen Gifttreffern. Massengrab: beim wievielten Toten, wie viele, wie hart. */
  tote: { takt: 2, dient: 12, mehr: 3, hieb: 4, waechst: 1.55, erde: .6, gift: 20, boden: 10, gaert: 10, grabAb: 3, grabHiebe: 3, grab: 45 },
  /** Schneider: Stiche bis zum Schnitt, Schaden des Schnitts, dazu je Blutung. Flickwerk: Schild. Kupferfaden: Blitz. Meisterschere: Stiche. Feine Nadel: Blutungen. */
  faden: { stiche: 10, schnitt: 45, je: 4, flick: 10, blitz: 60, meister: 6, scharf: 1.5, nadel: 2 },
  /** Rotkappe: So viele Glieder wecken den Wolf, beim wievielten Glied er zubeißt, wie hart. Reißzahn: Anteil für den Nachbarn. Großmutters Korb: Heilung. Vom Weg ab: So viel zählt eine neue Karte. Große Zähne: Schaden je Glied. Wolfsstunde: So viel mehr tut ein Treffer weh, so viel härter beißt er. waechst: wie der Biss mit der Stärke der Gegner wächst. */
  pelz: { ab: 8, takt: 4, biss: 56, nachbar: .8, korb: 28, neu: 2, jeGlied: 3, weh: .12, scharf: 1.35, waechst: .1 },
  /** Trommler: beim wievielten Hieb die Trommel schlägt, wie stark das Glied dabei zurückkommt, ab wie vielen eigenen Hieben an Schaden es ein Zündpunkt ist. Trommelwirbel: so viele Hiebe, so viel schneller. Donnerfell: Blitz. Generalmarsch: Anteil je Glied und höchstens so viele Glieder. */
  takt: { ab: 4, mal: 3, gross: 14, wirbel: 3, flott: 2, fell: 90, marsch: .5, glieder: 12 },
  krit: 2, kritScharf: 3, auge: .32, /** Serie: so viel wahrscheinlicher je kritischem Treffer in Folge, höchstens, und beim wievielten er durch alle geht und wie stark. */ serie: .08, serieMax: .4, serieAb: 3, serieMal: 1.25, kritKarte: .1, scharf: .15,
  giftTick: 2, pest: 1.5, giftDmg: 1.4, giftCap: 100, giftklinge: 3, krallen: 8, eiter: 5, /** Anteil des Gifts, den ein Boss beim Verlust eines Fünftels an alle verteilt, auch an sich. */ sporen: .5,
  tanz: 1, sturmauge: 1.25, zehren: 2, zehrenMax: 36, lichtGross: 16, crescendo: .15, blutmond: 1, zornAlle: 6, himmelszorn: 45, pestAb: 10, pestbombe: 12, zweites: .5,
  brandTick: 2.4, lunte: 3, brandCap: 30, hitze: 2, fackel: 5, kurz: 1.5, brandDmg: 2.2, feuerstoss: 15, stossNachbar: .5, /** Ab so viel Brand ist der Feuerstoß ein Zündpunkt. */ brandGross: 6, stichflamme: 6, phoenix: 16,
  glockeEvery: 10, glocke: 14,
  /** Spiegelkönigin: Glieder für einen Riss (doppelt so viele machen zwei), Risse bis zum Bruch, Sekunden ohne Spiegel, Schaden mit und ohne Spiegel, Scherben beim Bruch. */
  spiegel: { kette: 6, risse: 6, offen: 7, zu: .4, auf: 1.5, scherben: 30, heilt: .03, zorn: 1.12 },
  /** Rattenfänger: Sekunden bis zum ersten Lied, bis zum nächsten, Dauer; Töne, Glieder je Ton; Schaden auf ihn mit Lied und benommen; Sekunden benommen; Angriff der verführten Truppe und ihr Abstand; Zorn je Lied. */
  lied: { erstes: 5, pause: 7, dauer: 15, toene: 5, kette: 6, zu: .6, auf: 1.5, benommen: 5, verrat: 7, alle: 2.6, zorn: 1.1 },
  /** Lahmer Wolf: Stiche der Naht, höchstens gerissene je Kette, Sekunden offen; Schaden auf ihn zu und offen; Abstand und Stärke seiner Bisse, solange sie offen ist; Heilung beim Lecken. */
  wolfchef: { stiche: 14, jeKette: 4, offen: 9, zu: .75, auf: 1.6, schnell: .45, biss: .7, heilt: .03 },
  /** Irrlicht: Köder, so viele Lichter muss eine Kette treffen, Sekunden entdeckt; Schaden versteckt und entdeckt; Chance des Helden auf das echte Licht mit und ohne Truppen; Zorn je Runde. */
  irrchef: { koeder: 4, treffer: 3, offen: 5, zu: .42, auf: 1.5, held: .5, allein: .4, zorn: 1.1 },
  /** Knusperhexe: Sekunden bis zum ersten Füttern, Abstand, Pause nach dem Ofen, Backzeit; Bissen bis zum Ofen; Stärke je Bissen; Heilung mit und ohne Truppe; Schaden auf sie bei Ofen und benommen. */
  hexe: { erstes: 3, abstand: 3.5, pause: 6, backzeit: 11, gaenge: 2, stark: .3, heilt: .12, selbst: .07, zorn: 1.15, zu: .7, auf: 1.5, benommen: 5 },
  /** Rumpelstilzchen: Sekunden bis zum ersten Griff, Spinnzeit, Pause; Anteil der Zähne und mindestens; Heilung mit Stroh, je Zahn, höchstens; Chance auf Krits gegen ihn und wie viele den Faden reißen; Sekunden baff und Schaden dann. */
  rumpel: { erstes: 4, dauer: 4.5, pause: 3, anteil: .34, mindestens: 3, stroh: .02, jeZahn: .006, hoechstens: .12, krit: .06, faden: 2, baff: 4, auf: 1.5 },
  /** Zahnfee: Karten am Halsband (höchstens, und nie mehr als ein Drittel), Sekunden bis zur ersten Zange, Abstand, Pause nach dem Riss; Halt des Halsbands, so viel nehmen Hieb und Klick; Schaden auf sie mit Halsband und baff, Sekunden baff, Zorn je Karte. */
  zahnfee: { karten: 3, erstes: 3, abstand: 4, pause: 1.5, halt: 5, hieb: 1, klick: 2, zu: .75, auf: 1.5, baff: 4, zorn: 1.06 },
  /** Sandmann: Sekunden bis zum ersten Auge, Abstand, so lange bleibt eins im Sack; Anteil seines Lebens, den eine Kette für den Riss braucht; sein Angriff wächst je Auge; Sekunden geblendet, Schaden auf ihn dann, Pause danach. */
  sandmann: { erstes: 3, abstand: 4, bleibt: 14, riss: .04, stark: .12, blind: 4, auf: 1.5, pause: 2 },
  /** Dreizehnte Fee: Teller, so viele deckt sie je Angriff und um so viel mehr je Runde; Schaden auf sie, wenn sie benommen ist, Sekunden benommen, Zorn je Fluch. */
  fee: { teller: 13, je: 3, mehr: .5, auf: 1.5, baff: 4, zorn: 1.08 },
  /** Blaubart: Riegel je Tür, höchstens so viele gehen je Kette auf (sonst fällt eine Tür in einem Schlag), nach so vielen Sekunden ohne neuen Riegel rostet einer durch; Schaden auf ihn mit Tür, kurz schutzlos und nach der dritten Tür; Sekunden schutzlos; Abstand seiner Angriffe je offener Tür, Zorn nach der dritten; Schaden eines Schattens. */
  blaubart: { riegel: 5, jeKette: 2, rost: 8, zu: .6, auf: 1.5, ohne: 1.2, schutzlos: 4, schnell: .85, zorn: 1.15, schatten: 14 },
  /** Marionette: Fäden; so viele Glieder braucht eine Kette für den ersten bis letzten, um so viel weniger je Knoten darin, aber nie unter `mindestens`; alle so vielen Sekunden knüpfen die Hände einen neu; Schaden auf ihn mit allen Fäden, mehr je durchtrenntem, und am Boden; Sekunden am Boden; je Arm schwächer, je Bein langsamer; Zorn je neuer Runde. */
  marionette: { faeden: 5, kette: [4, 7, 9, 11, 13], locker: 1, mindestens: 3, knoten: 4, zu: .6, jeFaden: .08, auf: 1.5, liegt: 5, schwach: .85, lahm: 1.12, zorn: 1.12 },
  /** Teufel: Sekunden bis zum ersten Haar, so lange glüht eins, Pause nach einem Riss; Anteil seines Lebens, den eine Kette zum Ausreißen braucht, wie sehr schwächere lockern und mindestens je Kette, ab welchem Anteil man es sieht; Schaden auf ihn mit Hochmut und schutzlos, Sekunden schutzlos; Abstand der Flammen und ihr Anteil an seinem Hieb; Anteil des Schadens, den der Zins zurückholt, höchstens dieser Teil seines Lebens; je Haar Zorn und Abstand seiner Hiebe, dazu Zorn ohne Haare. */
  teufel: { erstes: 2.5, dauer: 6, pause: .5, riss: .05, locker: .2, zupf: .02, spuerbar: .4, zu: .45, auf: 1.5, baff: 3.5, flammen: 2, glut: .4, zins: .6, hoechstens: .08, zorn: 1.1, schnell: .92, kahl: 1.1 },
  /** Väterchen Frost: Karten im Eis (höchstens, und nie mehr als ein Drittel), Sekunden bis zur ersten, Abstand, Pause nach dem Eissturz; Eis je Karte, so viel taut höchstens je Kette; so viele Zapfen hängen höchstens, Schaden je Zapfen beim Sturz, sein Angriff mit Zapfen; Schaden auf ihn mit Eis und baff, Sekunden baff. */
  frost: { karten: 2, erstes: 3, abstand: 4.5, pause: 2, eis: 9, jeKette: 6, zapfen: 7, sturz: 9, hieb: 1.3, zu: .8, auf: 1.45, baff: 4 },
  /** Nixe: Sekunden bis zum ersten Haken, Pause bis zum nächsten; wo der Held am Anfang steht (0: sie liegt an Land, 100: er ist im Teich); Abstand ihrer Rucke und wie weit jeder zieht, Zorn je neuem Haken; so weit zieht jedes Glied einer eigenen Kette zurück, höchstens so weit je Kette; Schaden auf sie im Wasser und an Land, Sekunden an Land; ihr Hieb unter Wasser und wie viel sie dabei trinkt. */
  nixe: { erstes: 3, pause: 2.5, anfang: 50, takt: 2, ruck: 10.5, zorn: 1.08, jeGlied: 3, jeKette: 13, zu: .75, auf: 1.5, liegt: 4, unter: 1.5, trinkt: .05 },
  /** Schwarzes Einhorn: Sekunden bis zum ersten Anlauf, Abstand danach, ohne Birken; so lange nimmt es Anlauf; so viele Glieder drängen es bis zur Birke; Birken, Sekunden, die es steckt, Pause danach; Speere, Schaden je Speer als Anteil seines Lebens, je tiefem Speer so viel verwundbarer; Wucht des Sturms auf den ersten und auf den zweiten; Schaden auf es sonst und solange es steckt; ins Leere gerannt so lange benommen; Zorn nach der letzten Birke. */
  machandel: { erstes: 2.4, strophen: 3, dauer: 3.1, pause: 3.2, federn: 6, jeStrophe: 2, restMax: 3, sturz: .06, liegt: 3.2, wucht: 1.6, zweiter: .8, zu: .8, auf: 1.45 },
  einhorn: { erstes: 3, abstand: 5, eilig: 3.5, anlauf: 3.6, weg: 12, muede: 3, wegMin: 3, birken: 3, steckt: 3.6, pause: 3, speere: 3, stich: .04, jeSpeer: .08, sturm: 1.35, zweiter: .7, zu: .75, auf: 1.4, baff: 2, zorn: 1.12 },
  /** Schneeweißchen und Rosenrot. kette: so viele Glieder zwingen sie zum Tausch, mit jeder zu kurzen Kette eins weniger, nie unter mindestens. erstes, dauer: so lange warten sie, bis sie von selbst tauschen. wickel: beim wievielten erzwungenen Tausch die Ranke reißt, getrennt: so lange sind sie dann schutzlos.
   *  zu, auf, los: Schaden im Stand, frisch nach dem Tausch (offen Sekunden) und getrennt. nadel (zweimal), sichel, reigen (beide): Anteil ihres Schadens. atem: Pause nach einem erzwungenen Tausch, danach: nach dem eigenen. */
  schwestern: { kette: 6, mindestens: 2, faengt: 2, erstes: 7, dauer: 7, wickel: 3, getrennt: 3.6, zu: .8, auf: 1.25, los: 1.5, offen: 2.2, nadel: .56, sichel: 1.05, reigen: .62, atem: 1, danach: 2.6, pause: .8, zorn: 1.12 },
  /** Eiserner Heinrich: Bänder; Anteil des Schadens, den eins auffängt; bei so viel Aufgefangenem (Anteil seines Lebens) springt es; mal so viel davon trifft ihn dann. Ab dieser Hitze (Prozent) legt er sie ins Rad, sein Hieb wächst bei voller Hitze um so viel, so viel bleibt danach im Eisen, und um so viel spröder wird es; sichtbare Stufen der Hitze. Schaden auf ihn kurz nach einem Bruch und ohne Bänder, Sekunden schutzlos; Abstand seiner Hiebe je gesprungenem Band. Ohne Bänder: Zorn, Sekunden zwischen zwei Herzschlägen, Leben je Schlag. */
  /** Menschenfresser: Sekunden, bis die Hand zupackt, bis der Stiefel davonschreitet; vertrieben (voll bei 100) je Glied, je Prozent Schaden, höchstens je Kette; so viel mehr nach jedem Sturz, so viel weniger nach jedem Fehlschlag; Schaden auf Hand, Stiefel, Gesicht; Schaden beim Sturz (Anteil seines Lebens), Sekunden schutzlos; Wucht des Tritts, wenn er zupackt oder davonschreitet, Pause danach. */
  menschenfresser: { hand: 15, stiefel: 13, jeGlied: 2.4, jeSchaden: 2.2, jeKette: 26, jeRunde: .12, milder: .8, handZu: .85, stiefelZu: .75, gesicht: 1.6, sturz: .04, baff: 4.2, tritt: 1.12, wucht: 1.6, danach: 2.2 },
  heinrich: { baender: 3, faengt: .4, band: .07, zurueck: 1.5, spuerbar: 12, rad: .8, rest: .35, sproede: .93, stufe: 25, auf: 1.4, ohne: 1.1, baff: 3, schnell: .9, wut: 1.2, puls: 2.5, bricht: .015 },
  /** Geist im Glas: so viel muss er unter eine Größe fallen, bis sie zählt (sonst flackert es); Größe am Anfang (0 bis 1), so viel wächst er je Sekunde, so stark drückt ihn der Anteil seines Lebens, den du ihm nimmst, höchstens je Kette; so oft hält die Flasche, Sekunden darin, Größe danach je Mal, kleiner wird er ohne Flasche nicht, Pause vor seinem nächsten Hieb; je Größe sein Hieb und der Schaden auf ihn; Anteil je Treffer der Woge (sie trifft zweimal); Schaden auf ihn in der Flasche und ohne sie, Zorn ohne sie. */
  /** Froschkönig: Sekunden, bis er die Kugel zum ersten Mal rollt; Gewicht (voll bei 100) je Glied, höchstens je Kette, je Hieb von ihm; Glieder, um sie zurückzustoßen (dazu eins je `stufe` Gewicht); Sekunden, bis er sie leicht wieder loswird, dazu bei vollem Gewicht; Sekunden Aufschub, wenn sie bei dir voll ist; sein Hieb ohne Kugel, dazu mit voller Kugel; Hieb, wenn sie dich begräbt, Abstand danach; Schaden an ihm, wenn sie ihn begräbt (Anteil seines Lebens), Schaden auf ihn sonst und schutzlos, Sekunden schutzlos, Pause danach. */
  froschkoenig: { erstes: 2.5, jeGlied: 1.7, jeKette: 18, jeHieb: 8, stoss: 5, stufe: 20, haelt: 2.8, muehe: 2.6, gnade: 1.8, leer: .85, rad: .5, wucht: 1.9, danach: 2, sturz: .06, zu: .8, auf: 1.45, baff: 3.4, pause: 1.5 },
  /** Mausekönig: Köpfe am Anfang und wie viele am Ende noch aufwachen; nach so vielen Sekunden wachen wieder so viele auf; höchstens so viele Glieder fressen sie je Kette; so viele Glieder braucht ein Kopf höchstens (am Anfang eins, je Kniefall eins mehr); Anteil, der von einem gefressenen Glied ankommt, und von allen übrigen; Sekunden ohne Krone, Schaden dann, Pause danach, Zorn je Mal; Hieb = grund + jeKopf je wachem Kopf; jeder wievielte Hieb das Rudel ist, ab wie vielen Köpfen, Anteil je Treffer (es trifft zweimal). */
  /** Frau des Fischers: Ihr Wunsch (voll bei 100) wächst je Glied, höchstens je Kette, je eigenem Hieb; sichtbare Stufen. Je Krone (0 bis 3) ihr Hieb und der Schaden auf sie, ohne Krone liegt sie schutzlos; Schaden beim Sturz (Anteil ihres Lebens), Sekunden am Boden, Pause bis zum nächsten Hieb, Zorn danach. */
  ilsebill: { jeGlied: 4, jeKette: 34, jeHieb: 9, stufe: 34, wucht: [.6, .85, 1.1, 1.35], nimmt: [1.5, .9, .8, .65], sturz: .07, liegt: 3.6, pause: .9, zorn: 1.08 },
  maus: { koepfe: 7, bleiben: 5, weckt: 1.8, jeWecken: 2, jeKette: 3, hunger: 3, bissen: .35, zu: .95, kniet: 3.4, auf: 1.5, pause: .7, zorn: 1.12, grund: .6, jeKopf: .08, rudelJeder: 2, rudelAb: 3, rudel: .65 },
  geist: { spiel: .05, anfang: .35, waechst: .09, druck: 5.4, jeKette: .3, haelt: 2, drin: [3, 2.6], heraus: [.75, .95], rest: .25, pause: .7, wucht: [.8, .95, 1.1, 1.3, 1.5], zu: [.75, .8, .85, .95, 1.05], woge: .7, auf: 1.5, ohne: 1.1, zorn: 1.2 },
  /** Hans mein Igel: Stacheln im Kleid; so viele stecken nach einem Hieb und nach der Salve im Opfer; Sekunden bis zur ersten Sackpfeife, Abstand, Pause nach dem Nachwachsen, so lange bläst er; Wucht der Salve; je steckendem Stachel um so viel härter; so viele fliegen je Kette höchstens zurück, Schaden je Stachel; Schaden auf ihn mit vollem Kleid und nackt, Sekunden nackt, Zorn je neuem Kleid. */
  hans: { kleid: 12, je: 2, salve: 5, erstes: 3, abstand: 7, pause: 3, dauer: 1.6, wucht: 1.2, weh: .05, jeKette: 4, wurf: 7, zu: .7, auf: 1.5, nackt: 4.5, zorn: 1.1 },
  /** Gestiefelter Kater: Sekunden bis zur ersten Wette, so lange gilt sie, Pause danach, so weit schaut er zurück; Striche mindestens und meistens; Schaden je Strich bei verlorener Wette (Anteil seines Lebens) und höchstens; sein Hieb je offenem Strich und höchstens; Abstand zum nächsten Hieb; Schaden auf ihn sonst und schutzlos, Sekunden schutzlos; tot gestellt: so viel Leben steckt noch in ihm, Sekunden, so viel heilt er, danach zorniger. */
  kater: { erstes: 3, dauer: 8, pause: 2.5, merkt: 12, mindestens: 3, meistens: 25, strich: .006, meistSchaden: .06, jeStrich: .12, hoechstens: .9, danach: 2.4, zu: .75, auf: 1.45, baff: 3.5, rest: .12, liegt: 3, lebt: .25, zorn: 1.1 },
  /** Tänzerin in den roten Schuhen: Sekunden bis zum ersten Mal auf der Spitze, so lange dreht sie sich, so lange balanciert sie, höchstes Tempo; Glieder bis zum Sturz am Anfang, je Sturz mehr, je Tempo weniger, mindestens; Anteil ihres Lebens beim Sturz und je Tempo dazu; Sekunden schutzlos, bis zum nächsten Hieb danach; um so viel öfter schlägt sie je Tempo zu, Wucht des Reigens je Treffer, Zorn je Sturz; Schaden auf sie sonst und am Boden. */
  taenzerin: { erstes: 2.5, dreht: 3.2, steht: 3.4, max: 6, halt: 20, gewarnt: 3, leichter: 2.4, mindestens: 2, sturz: .01, jeTempo: .010, liegt: 3.2, pause: 1.2, schneller: .09, reigen: .62, zorn: 1.08, zu: .75, auf: 1.35 },
  /** Gevatter Tod: Lichter, Sekunden bis zum ersten und zwischen zweien, Höchstleben je Heldenkerze, Zorn, wenn nur noch eine brennt. */
  tod: { lichter: 6, erstes: 7, abstand: 6, kerze: .1, zorn: 1.12 },
  /** Langer Weg mit allen Bossen: um wie viele normale Etappen die Gegner je Etappe stärker werden, Anteil davon beim Tod, und wie viel härter sie ab der vierten Etappe je Etappe zusätzlich zuschlagen. `eile`: so viel öfter schlagen sie ab der dritten Etappe je Etappe zu, denn mit vielen, auch verbesserten Karten dauern Kämpfe dort nur noch wenige Sekunden auf der Kampfuhr. */
  langweg: { tempo: .6, tod: .21, wucht: 1.06, eile: 1.05 },
  maxReactions: 20, /** In so viele Teile zerfällt das Leben eines Bosses für alles, was sonst auf einen Tod wartet. */ kerben: 5, rufRatte: .55,
  /** Gegnerstärke je Etappe (Leben, Schaden). */
  tierHp: [1.36, 2, 2.58, 3.02, 3.45, 4.16, 4.77, 1, 5.84, /* zweite Etappe */ 9.57, 10.27, 11.12, 11.8, 12.61, 13.76, 14.76, 1, 16.71, /* dritte Etappe */ 23.13, 24.59, 26.42, 27.89, 29.69, 31.53, 33.9, 1, 46.31, /* Kerzenhöhle */ 43.96, 47.34, 50.71, 1, 58.13],
  tierDmg: [1.29, 1.8, 2.06, 2.27, 2.57, 2.79, 3, 1, 2.57, 4.09, 4.25, 4.41, 4.51, 4.69, 4.87, 5.06, 1, 7.64, 7.85, 8.28, 8.7, 9.14, 9.22, 9.55, 10, 1, 11.67, 11.12, 11.54, 11.98, 1, 15.12],
};

/** Wie oft eine Seltenheit im Angebot liegt: am Anfang eines Runs und vor dem Boss. Dazwischen steigt es gleichmäßig. */
export const CHANCE: Record<Stufe, [number, number]> = { common: [68, 34], rare: [30, 40], epic: [6, 20], legendary: [1, 9], mythic: [.3, 4] };

/** Herdfeuer: dauerhafte Upgrades in kleinen Stufen, `kosten` je Stufe in Glut, `wert` je Stufe dazu. */
export type StufenId = 'leben' | 'hieb' | 'beutel' | 'weitblick' | 'rast';
export const HERD: Record<StufenId, { name: string; /** Was eine Stufe bringt, `#` ist der Wert. */ text: string; kosten: number[]; wert: number[] }> = {
  leben:     { name: 'Zähes Leben', text: '+# Leben', kosten: [9, 17, 28, 43, 62, 87, 123, 174, 241, 325], wert: [16, 18, 24, 28, 30, 26, 20, 16, 14, 12] },
  hieb:      { name: 'Harte Hand', text: '+# Schaden je Hieb', kosten: [12, 25, 40, 63, 94, 141, 207, 302], wert: [1, 1, 1, 2, 2, 2, 1, 1] },
  beutel:    { name: 'Volle Taschen', text: 'Du beginnst mit # Zähnen mehr', kosten: [16, 45, 101], wert: [5, 5, 6] },
  weitblick: { name: 'Weitblick', text: 'Zu Beginn # Mal fünf statt drei Karten zur Wahl', kosten: [22, 69, 157], wert: [1, 1, 1] },
  rast:      { name: 'Tiefer Schlaf', text: 'Lagerfeuer heilen # % mehr', kosten: [19, 56, 129], wert: [8, 8, 9] },
};
/** Ist alles andere gekauft, nimmt das Feuer weiter Glut: je Stufe etwas Leben, ohne Ende, jede teurer. */
export const EWIG = { kosten: 300, mehr: 60, leben: 5 };
export const STUFEN_IDS = Object.keys(HERD) as StufenId[];
/** Preis des nächsten freigekauften Builds, egal welcher es ist. */
export const BUILD_PREIS = [28, 55, 95, 155, 240];
/** Finsternis: schwerere Fassungen des Wegs, eine nach der anderen frei. Jede bringt alles mit, was die davor schon hatten. */
export const FINSTERNIS = {
  hp: 1.3, dmg: 1.25, /** So viel weniger heilt ein Lagerfeuer (Anteil am Höchstleben). */ rast: .25, laden: 1.5, bossDmg: 1.25, bossEile: 1.1, /** Mehr Glut je Stufe. */ glut: .25,
  stufen: [
    { regel: 'Alle Gegner haben 30 % mehr Leben.', lohn: 'Du beginnst mit einer zweiten Karte.' },
    { regel: 'Alle Gegner schlagen 25 % härter zu.', lohn: 'Deine erste Karte ist schon verbessert.' },
    { regel: 'Lagerfeuer heilen deutlich weniger.', lohn: 'Du beginnst mit einem zweiten Gefährten.' },
    { regel: 'Bei der Zahnfee kostet alles die Hälfte mehr.', lohn: 'Du beginnst mit einer epischen Karte.' },
    { regel: 'Bosse schlagen noch härter und schneller zu.', lohn: 'Du beginnst mit „Zweites Leben“.' },
  ],
} as const;

/** So viel vom Höchstleben heilt jeder gewonnene Kampf. Nach einem Boss ist das Leben immer voll (`weiter()` in `run.ts`). */
export const NACH_KAMPF = .15;

// ---------- Shop ----------
/** Ab so vielen Einkäufen bei ihr, über alle Runs gezählt, kann die Zahnfee als Boss kommen. */
export const ERWACHEN = 5;
/** Zähne je gewonnenem Kampf, nach Etappe. */
export const ZAEHNE = [4, 5, 6, 6, 7, 7, 8, 0, 12, 7, 7, 8, 8, 8, 9, 9, 0, 14, 9, 9, 9, 10, 10, 10, 11, 0, 16, 11, 12, 12, 0, 0];
/** Preise im Shop in Zähnen. `besonders` ist der Zuschlag für besondere Gegner, `heilt` der Anteil am Höchstleben. */
export const LADEN = { karte: { common: 13, rare: 18, epic: 25, legendary: 32, mythic: 40 } as Record<Stufe, number>, karten: 4, heilung: 12, heilt: .3, truppe: 22, tausch: 14, besser: 16, relikt: 24, haken: 30, relikte: 2, besonders: 4 };
