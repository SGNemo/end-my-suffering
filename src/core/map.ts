/** Die Karte eines Runs: verzweigte Wege von links nach rechts, alles vorab sichtbar. Ohne Grafik. */
import { ERWACHEN } from './data.ts';
import type { EnemyId, TroopId } from './data.ts';
import { Rng } from './rng.ts';

export type NodeKind = 'kampf' | 'ereignis' | 'besonders' | 'feuer' | 'shop' | 'boss';
export interface Path { kind: NodeKind; enemies: EnemyId[]; reward?: TroopId; event?: string; /** Rätselfeld: Man sieht vorher nicht, was wartet. Ohne `event` ist es ein Hinterhalt mit `enemies`. */ raetsel?: boolean; }
/** Ein Feld. `row` ist die Spur (0 oben bis 3 unten), `next` die Felder, zu denen Wege führen. */
export interface MapNode extends Path { id: number; col: number; row: number; next: number[]; /** Wie viele Spalten die Karte hat. */ von: number; /** Ein Bossfeld, das wie ein anderes Feld aussehen soll. */ tarnung?: 'shop'; }
/** So viele Felder hat eine normale Etappe. */
export const STAGES = 9, ROWS = 4, FIRE_COL = STAGES - 2, BOSS_COL = STAGES - 1;

const FIGHTS: EnemyId[][][] = [
  [['ratte', 'ratte'], ['scheuche'], ['ratte', 'ratte']],
  [['ratte', 'ratte', 'ratte'], ['scheuche', 'ratte'], ['moorkroete', 'ratte'], ['galgenrabe', 'galgenrabe', 'galgenrabe'], ['torfmann', 'ratte']],
  [['ratte', 'ratte', 'ratte', 'ratte'], ['scheuche', 'scheuche'], ['moorkroete', 'ratte', 'ratte'], ['roggenmuhme', 'ratte', 'ratte'], ['tintenhirsch'], ['alraune', 'alraune', 'ratte'], ['torfmann', 'alraune']],
  [['ratte', 'ratte', 'ratte', 'ratte', 'ratte'], ['riese'], ['roggenmuhme', 'scheuche'], ['roggenmuhme', 'moorkroete'], ['koehler', 'ratte'], ['weidenkerl'], ['tintenhirsch', 'ratte'], ['torfmann', 'moorkroete']],
  [['riese', 'ratte'], ['ratte', 'ratte', 'scheuche', 'scheuche'], ['moorkroete', 'moorkroete', 'ratte'], ['roggenmuhme', 'scheuche', 'ratte', 'ratte'], ['koehler', 'scheuche', 'ratte'], ['weidenkerl', 'alraune'], ['tintenhirsch', 'galgenrabe', 'galgenrabe'], ['torfmann', 'torfmann', 'alraune']],
];
/** Welche Kampfgruppe in welcher Spalte. */
const GROUP = [0, 1, 2, 2, 3, 4, 4];
const BOSS: EnemyId[] = ['ratte', 'scheuche', 'ratte', 'ratte', 'gloeckner'];
/** Zweite Etappe: das Scherbenschloss. */
const SCHLOSS: EnemyId[][][] = [
  [['apfel', 'apfel', 'apfel'], ['kerze', 'kerze'], ['kerze', 'apfel', 'apfel'], ['hofgans', 'hofgans', 'hofgans']],
  [['ritter', 'apfel'], ['kerze', 'apfel', 'apfel', 'apfel'], ['kerze', 'kerze', 'apfel'], ['herold', 'apfel', 'apfel'], ['zofe', 'apfel']],
  [['ritter', 'kerze'], ['apfel', 'apfel', 'apfel', 'apfel', 'apfel'], ['kerze', 'kerze', 'apfel', 'apfel'], ['mundschenk', 'zofe'], ['hofgans', 'hofgans', 'hofgans', 'hofgans']],
  [['ritter', 'ritter'], ['ritter', 'kerze', 'apfel'], ['kerze', 'kerze', 'kerze'], ['henker', 'herold'], ['leermantel', 'leermantel'], ['lehnstuhl', 'kerze']],
  [['ritter', 'ritter', 'apfel'], ['ritter', 'kerze', 'kerze'], ['ritter', 'apfel', 'apfel', 'apfel'], ['henker', 'mundschenk'], ['ritter', 'herold', 'zofe'], ['lehnstuhl', 'leermantel']],
];
/** Zweite Etappe, anderer Weg: der Lebkuchenwald. */
const LEBKUCHEN: EnemyId[][][] = [
  [['lebmann', 'lebmann', 'lebmann'], ['gummi', 'gummi'], ['gummi', 'lebmann', 'lebmann'], ['hofgans', 'hofgans', 'hofgans']],
  [['nussknacker', 'lebmann'], ['gummi', 'lebmann', 'lebmann', 'lebmann'], ['gummi', 'gummi', 'lebmann'], ['zofe', 'lebmann'], ['mundschenk', 'lebmann', 'lebmann']],
  [['nussknacker', 'gummi'], ['lebmann', 'lebmann', 'lebmann', 'lebmann', 'lebmann'], ['gummi', 'gummi', 'lebmann', 'lebmann'], ['lehnstuhl', 'lebmann'], ['leermantel', 'gummi']],
  [['nussknacker', 'nussknacker'], ['nussknacker', 'gummi', 'lebmann'], ['gummi', 'gummi', 'gummi'], ['henker', 'lebmann'], ['nussknacker', 'mundschenk']],
  [['nussknacker', 'nussknacker', 'lebmann'], ['nussknacker', 'gummi', 'gummi'], ['nussknacker', 'lebmann', 'lebmann', 'lebmann'], ['henker', 'gummi', 'lebmann'], ['lehnstuhl', 'nussknacker']],
];
/** Zweite Etappe, anderer Weg: das verlassene Theater. Requisiten, die sich noch bewegen. */
const THEATER: EnemyId[][][] = [
  [['kerze', 'kerze'], ['lebmann', 'lebmann', 'lebmann'], ['kerze', 'lebmann', 'lebmann'], ['leermantel', 'lebmann']],
  [['nussknacker', 'kerze'], ['ritter', 'lebmann'], ['kerze', 'kerze', 'lebmann'], ['zofe', 'kerze'], ['leermantel', 'leermantel']],
  [['ritter', 'kerze'], ['spindelspinne', 'kerze', 'lebmann'], ['kerze', 'kerze', 'lebmann', 'lebmann'], ['lehnstuhl', 'kerze'], ['herold', 'leermantel', 'lebmann']],
  [['ritter', 'nussknacker'], ['spindelspinne', 'nussknacker'], ['kerze', 'kerze', 'kerze'], ['henker', 'leermantel'], ['lehnstuhl', 'zofe']],
  [['ritter', 'nussknacker', 'kerze'], ['spindelspinne', 'spindelspinne', 'kerze'], ['ritter', 'ritter', 'lebmann'], ['henker', 'herold', 'zofe'], ['lehnstuhl', 'leermantel', 'kerze']],
];
/** Zweite Etappe, anderer Weg: der Hohlweg. Das leere Geleit der Kutsche, Nachtwächter und Vogelscheuchen vom Feld daneben, gleiche Stärken wie im Schloss. */
const HOHLWEG: EnemyId[][][] = [
  [['scheuche', 'scheuche'], ['waechter', 'ratte'], ['scheuche', 'ratte', 'ratte'], ['hofgans', 'hofgans', 'hofgans']],
  [['ritter', 'ratte'], ['waechter', 'roggenmuhme'], ['roggenmuhme', 'scheuche', 'ratte'], ['herold', 'scheuche'], ['leermantel', 'ratte']],
  [['ritter', 'scheuche'], ['koehler', 'scheuche'], ['scheuche', 'scheuche', 'ratte', 'ratte'], ['henker'], ['hofgans', 'hofgans', 'hofgans', 'hofgans']],
  [['ritter', 'ritter'], ['koehler', 'waechter'], ['waechter', 'roggenmuhme', 'scheuche'], ['henker', 'waechter'], ['ritter', 'herold']],
  [['ritter', 'ritter', 'ratte'], ['butzemann', 'roggenmuhme', 'scheuche'], ['waechter', 'waechter', 'roggenmuhme'], ['henker', 'leermantel', 'ratte'], ['leermantel', 'leermantel', 'waechter']],
];
/** Zweite Etappe, anderer Weg: das geduckte Dorf. Der Nachtwächter ist geblieben, sonst nur, was auf den Feldern steht und in leeren Kammern wohnt. Gleiche Stärken wie im Hohlweg. */
const DORF: EnemyId[][][] = [
  [['scheuche', 'scheuche'], ['waechter', 'ratte'], ['roggenmuhme', 'ratte', 'ratte'], ['hofgans', 'hofgans', 'hofgans']],
  [['butzemann', 'ratte'], ['waechter', 'roggenmuhme'], ['scheuche', 'scheuche', 'ratte'], ['henker'], ['leermantel', 'ratte']],
  [['butzemann', 'scheuche'], ['waechter', 'waechter'], ['roggenmuhme', 'scheuche', 'ratte', 'ratte'], ['hofgans', 'hofgans', 'hofgans', 'hofgans'], ['lehnstuhl', 'ratte']],
  [['musikanten', 'waechter'], ['butzemann', 'roggenmuhme'], ['waechter', 'roggenmuhme', 'scheuche'], ['henker', 'scheuche'], ['leermantel', 'waechter']],
  [['butzemann', 'butzemann', 'ratte'], ['musikanten', 'roggenmuhme', 'scheuche'], ['waechter', 'waechter', 'roggenmuhme'], ['henker', 'waechter'], ['lehnstuhl', 'butzemann']],
];
/** Zweite Etappe, anderer Weg: der Saal des Zauberers. Sein Hofstaat dient jetzt dem Kater, die Ratten stehen auf dem Speiseplan. Gleiche Stärken wie im Schloss. */
const THRONSAAL: EnemyId[][][] = [
  [['kerze', 'kerze'], ['ratte', 'ratte', 'ratte'], ['kerze', 'ratte', 'ratte'], ['zofe', 'ratte'], ['hofgans', 'hofgans', 'hofgans']],
  [['ritter', 'ratte'], ['kerze', 'ratte', 'ratte', 'ratte'], ['waechter', 'kerze'], ['herold', 'kerze', 'ratte'], ['mundschenk', 'ratte']],
  [['ritter', 'kerze'], ['waechter', 'waechter'], ['kerze', 'kerze', 'ratte', 'ratte'], ['mundschenk', 'zofe'], ['lehnstuhl', 'ratte']],
  [['ritter', 'ritter'], ['ritter', 'waechter'], ['butzemann', 'kerze', 'kerze'], ['henker', 'herold'], ['lehnstuhl', 'zofe']],
  [['ritter', 'ritter', 'ratte'], ['ritter', 'kerze', 'kerze'], ['riese', 'ritter'], ['henker', 'mundschenk'], ['ritter', 'herold', 'zofe'], ['lehnstuhl', 'leermantel']],
];
/** Dritte Etappe: die stille Stadt. */
const STADT: EnemyId[][][] = [
  [['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['waechter', 'pfeifratte'], ['waechter', 'pfeifratte', 'pfeifratte'], ['aktenmotte', 'aktenmotte', 'aktenmotte'], ['schreiber', 'pfeifratte']],
  [['musikanten'], ['waechter', 'butzemann'], ['waechter', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['leierkastenmann', 'pfeifratte', 'pfeifratte'], ['wachsmann']],
  [['musikanten', 'pfeifratte'], ['waechter', 'waechter', 'pfeifratte'], ['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['schreiber', 'leierkastenmann'], ['pfaender', 'pfeifratte']],
  [['musikanten', 'waechter'], ['butzemann', 'waechter', 'pfeifratte', 'pfeifratte'], ['musikanten', 'pfeifratte', 'pfeifratte'], ['pfaender', 'waechter'], ['schreiber', 'wachsmann']],
  [['musikanten', 'musikanten'], ['musikanten', 'butzemann', 'pfeifratte'], ['butzemann', 'butzemann', 'waechter'], ['pfaender', 'leierkastenmann', 'waechter'], ['wachsmann', 'schreiber', 'aktenmotte']],
];
/** Dritte Etappe, anderer Weg: das schlafende Schloss. Gleiche Stärken wie in der Stadt. */
const DORNEN: EnemyId[][][] = [
  [['kuechenjunge', 'kuechenjunge', 'kuechenjunge', 'kuechenjunge'], ['wachhund', 'kuechenjunge'], ['wachhund', 'kuechenjunge', 'kuechenjunge'], ['aktenmotte', 'aktenmotte', 'aktenmotte'], ['siegelkaefer', 'siegelkaefer', 'siegelkaefer']],
  [['koch'], ['wachhund', 'wachhund'], ['wachhund', 'kuechenjunge', 'kuechenjunge', 'kuechenjunge'], ['wachsmann'], ['schreiber', 'siegelkaefer']],
  [['koch', 'kuechenjunge'], ['wachhund', 'wachhund', 'kuechenjunge'], ['spindelspinne', 'kuechenjunge', 'kuechenjunge', 'kuechenjunge'], ['schuldtruhe', 'siegelkaefer'], ['schreiber', 'wachhund']],
  [['koch', 'spindelspinne'], ['wachhund', 'wachhund', 'kuechenjunge', 'kuechenjunge'], ['koch', 'kuechenjunge', 'kuechenjunge'], ['wachsmann', 'wachhund'], ['pfaender', 'siegelkaefer', 'siegelkaefer']],
  [['koch', 'koch'], ['koch', 'spindelspinne', 'kuechenjunge'], ['spindelspinne', 'spindelspinne', 'wachhund'], ['pfaender', 'schreiber'], ['wachsmann', 'wachsmann']],
];
/** Dritte Etappe, dritter Weg: die Hölle. Küche, Hunde und Kerzen gehören dem Teufel, gleiche Stärken wie in der Stadt. */
const HOELLE: EnemyId[][][] = [
  [['kerze', 'kerze', 'kerze'], ['wachhund', 'kerze'], ['wachhund', 'kuechenjunge', 'kuechenjunge'], ['siegelkaefer', 'siegelkaefer', 'siegelkaefer'], ['schreiber', 'kerze']],
  [['koch'], ['wachhund', 'wachhund'], ['wachhund', 'kerze', 'kerze'], ['wachsmann'], ['schuldtruhe']],
  [['koch', 'kerze'], ['wachhund', 'wachhund', 'kerze'], ['kerze', 'kerze', 'kerze', 'kerze'], ['pfaender', 'kerze'], ['schuldtruhe', 'siegelkaefer', 'siegelkaefer']],
  [['koch', 'wachhund'], ['wachhund', 'wachhund', 'kerze', 'kerze'], ['koehler', 'koehler'], ['pfaender', 'wachhund'], ['leierkastenmann', 'koehler']],
  [['koch', 'koch'], ['koch', 'koehler', 'kerze'], ['wachhund', 'wachhund', 'koehler'], ['pfaender', 'wachsmann'], ['leierkastenmann', 'koch']],
];
/** Dritte Etappe, fünfter Weg: der alte Speicher. Seine Ratten, dazu Nussknacker, die übergelaufen sind, gleiche Stärken wie in der Stadt. */
const SPEICHER: EnemyId[][][] = [
  [['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['waechter', 'nussknacker'], ['nussknacker', 'pfeifratte', 'pfeifratte'], ['aktenmotte', 'aktenmotte', 'aktenmotte'], ['aktenmotte', 'aktenmotte', 'pfeifratte']],
  [['koch'], ['spindelspinne', 'nussknacker', 'pfeifratte'], ['waechter', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['schuldtruhe'], ['schreiber', 'aktenmotte']],
  [['koch', 'pfeifratte'], ['butzemann', 'nussknacker', 'pfeifratte'], ['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['schuldtruhe', 'pfeifratte'], ['schreiber', 'nussknacker']],
  [['koch', 'nussknacker'], ['waechter', 'waechter', 'pfeifratte', 'pfeifratte'], ['nussknacker', 'nussknacker', 'nussknacker'], ['pfaender', 'pfeifratte', 'pfeifratte'], ['schreiber', 'schuldtruhe']],
  [['koch', 'koch'], ['koch', 'spindelspinne', 'pfeifratte'], ['nussknacker', 'spindelspinne', 'butzemann', 'pfeifratte'], ['pfaender', 'schuldtruhe'], ['leierkastenmann', 'nussknacker', 'nussknacker']],
];
/** Dritte Etappe, siebter Weg: der Bootsschuppen. Ihr herbeigewünschter Hofstaat, Wächter, Köche und Musikanten, dazu die Ratten, die immer da waren. Gleiche Stärken wie in der Stadt. */
const KUESTE: EnemyId[][][] = [
  [['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['waechter', 'pfeifratte'], ['waechter', 'kuechenjunge', 'kuechenjunge'], ['siegelkaefer', 'siegelkaefer', 'siegelkaefer'], ['schreiber', 'pfeifratte']],
  [['koch'], ['musikanten'], ['spindelspinne', 'waechter'], ['schuldtruhe'], ['leierkastenmann', 'pfeifratte', 'pfeifratte']],
  [['koch', 'kuechenjunge'], ['musikanten', 'pfeifratte'], ['waechter', 'waechter', 'pfeifratte'], ['pfaender', 'pfeifratte'], ['schuldtruhe', 'waechter']],
  [['koch', 'waechter'], ['musikanten', 'waechter'], ['spindelspinne', 'waechter', 'pfeifratte', 'pfeifratte'], ['leierkastenmann', 'musikanten'], ['pfaender', 'waechter']],
  [['koch', 'koch'], ['musikanten', 'koch'], ['waechter', 'waechter', 'spindelspinne'], ['pfaender', 'schuldtruhe'], ['leierkastenmann', 'koch']],
];
/** Dritte Etappe, vierter Weg: die Flaschengruft. Was sich in alten Kellern hält, gleiche Stärken wie in der Stadt. */
const GRUFT: EnemyId[][][] = [
  [['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['waechter', 'kerze'], ['kerze', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['siegelkaefer', 'siegelkaefer', 'siegelkaefer'], ['aktenmotte', 'aktenmotte', 'aktenmotte']],
  [['koch'], ['spindelspinne', 'waechter'], ['kerze', 'kerze', 'pfeifratte', 'pfeifratte'], ['wachsmann'], ['schreiber', 'siegelkaefer']],
  [['koch', 'pfeifratte'], ['waechter', 'waechter', 'pfeifratte'], ['kerze', 'kerze', 'kerze', 'pfeifratte'], ['wachsmann', 'kerze'], ['schuldtruhe', 'siegelkaefer']],
  [['koch', 'butzemann'], ['spindelspinne', 'waechter', 'pfeifratte', 'pfeifratte'], ['koch', 'kerze', 'pfeifratte', 'pfeifratte'], ['schreiber', 'wachsmann'], ['siegelkaefer', 'siegelkaefer', 'siegelkaefer', 'siegelkaefer', 'siegelkaefer']],
  [['koch', 'koch'], ['koch', 'butzemann', 'pfeifratte'], ['spindelspinne', 'spindelspinne', 'butzemann'], ['wachsmann', 'wachsmann'], ['pfaender', 'schreiber', 'aktenmotte']],
];
/** Dritte Etappe, sechster Weg: der verlassene Ballsaal. Die Musikanten spielen noch, Köche und Wächter haben nie Feierabend bekommen. Gleiche Stärken wie in der Stadt. */
const BALLSAAL: EnemyId[][][] = [
  [['kerze', 'kerze', 'kerze'], ['waechter', 'kerze'], ['waechter', 'kuechenjunge', 'kuechenjunge'], ['aktenmotte', 'aktenmotte', 'aktenmotte'], ['leierkastenmann', 'kerze']],
  [['musikanten'], ['waechter', 'waechter'], ['kerze', 'kerze', 'kuechenjunge', 'kuechenjunge'], ['leierkastenmann', 'kerze', 'kerze'], ['schreiber', 'kuechenjunge']],
  [['musikanten', 'kerze'], ['waechter', 'waechter', 'kuechenjunge'], ['kerze', 'kerze', 'kerze', 'kuechenjunge'], ['pfaender', 'kerze'], ['leierkastenmann', 'musikanten']],
  [['musikanten', 'waechter'], ['waechter', 'waechter', 'kuechenjunge', 'kuechenjunge'], ['musikanten', 'kerze', 'kerze'], ['pfaender', 'leierkastenmann'], ['schreiber', 'waechter', 'aktenmotte']],
  [['musikanten', 'musikanten'], ['musikanten', 'waechter', 'kuechenjunge'], ['waechter', 'waechter', 'waechter'], ['pfaender', 'musikanten'], ['leierkastenmann', 'waechter', 'waechter']],
];
/** Zweite Etappe, anderer Weg: der Brunnengarten. Rüstungen und Kerzen vom alten Hof, Ratten und Vogelscheuchen aus dem verwilderten Park. Gleiche Stärken wie im Schloss. */
const BRUNNEN: EnemyId[][][] = [
  [['kerze', 'kerze'], ['moorkroete', 'ratte'], ['kerze', 'ratte', 'ratte'], ['hofgans', 'hofgans', 'hofgans']],
  [['ritter', 'ratte'], ['moorkroete', 'moorkroete'], ['kerze', 'scheuche', 'scheuche'], ['zofe', 'ratte'], ['mundschenk', 'ratte']],
  [['ritter', 'kerze'], ['moorkroete', 'moorkroete', 'ratte', 'ratte'], ['kerze', 'kerze', 'moorkroete'], ['hofgans', 'hofgans', 'hofgans', 'hofgans'], ['lehnstuhl', 'ratte']],
  [['ritter', 'ritter'], ['ritter', 'moorkroete', 'moorkroete'], ['kerze', 'kerze', 'kerze'], ['herold', 'ritter'], ['leermantel', 'zofe']],
  [['ritter', 'ritter', 'ratte'], ['ritter', 'kerze', 'kerze'], ['riese', 'moorkroete', 'moorkroete'], ['henker', 'mundschenk'], ['ritter', 'hofgans', 'hofgans', 'hofgans']],
];
/** Vierte Etappe: die Kerzenhöhle, nur drei Kämpfe lang. */
const HOEHLE: EnemyId[][][] = [
  [['kerze', 'kerze', 'kerze'], ['waechter', 'kerze', 'kerze']],
  [['ritter', 'kerze', 'kerze'], ['waechter', 'waechter', 'kerze']],
  [['ritter', 'ritter', 'kerze'], ['musikanten', 'kerze', 'kerze']],
];
/** Schauplatz im Kampf und auf der Karte. */
export type Schauplatz = 'wald' | 'kueste' | 'schloss' | 'stadt' | 'lebkuchen' | 'hoehle' | 'schlaf' | 'dach' | 'theater' | 'hoelle' | 'winter' | 'hohlweg' | 'gruft' | 'dorn' | 'teich' | 'thronsaal' | 'speicher' | 'birken' | 'ballsaal' | 'rosen' | 'brunnen' | 'machandel' | 'dorf';
interface Etappe {
  /** Welche Etappe des Runs er beenden kann (0 bis 3). */ stufe: 0 | 1 | 2 | 3;
  name: string; ort: Schauplatz; fights: EnemyId[][][]; boss: EnemyId[];
  /** Kampf, Figur und Intro sind fertig. Vorher wird er nicht ausgelost. */ bereit?: boolean;
  /** Felder bis zum Boss, ihn eingeschlossen. Sonst neun. */ felder?: number;
  /** Kommt erst nach so vielen Einkäufen im Shop, über alle Runs. */ einkaeufe?: number;
  /** Als was sich das Bossfeld auf der Karte ausgibt. */ tarnung?: 'shop';
}
/** Alle Bosse mit ihrer Etappe. Der letzte Name in `boss` ist der Boss selbst, davor steht sein Gefolge. */
export const BOSSE = {
  gloeckner:   { stufe: 0, name: 'Wald und Moor', ort: 'wald', fights: FIGHTS, boss: BOSS, bereit: true },
  altwolf:     { stufe: 0, name: 'Wald und Moor', ort: 'wald', fights: FIGHTS, boss: ['altwolf'], bereit: true },
  dasirrlicht: { stufe: 0, name: 'Wald und Moor', ort: 'wald', fights: FIGHTS, boss: ['dasirrlicht'], bereit: true },
  frost:       { stufe: 0, name: 'Das erfrorene Dorf', ort: 'winter', fights: FIGHTS, boss: ['frost'], bereit: true },
  hans:        { stufe: 0, name: 'Der Dornenwald', ort: 'dorn', fights: FIGHTS, boss: ['hans'], bereit: true },
  nixe:        { stufe: 0, name: 'Der stille Teich', ort: 'teich', fights: FIGHTS, boss: ['nixe'], bereit: true },
  machandel:   { stufe: 0, name: 'Der Machandelhof', ort: 'machandel', fights: FIGHTS, boss: ['machandel'], bereit: true },
  einhorn:     { stufe: 0, name: 'Der Birkenwald', ort: 'birken', fights: FIGHTS, boss: ['einhorn'], bereit: true },
  schwestern:  { stufe: 0, name: 'Der Rosengarten', ort: 'rosen', fights: FIGHTS, boss: ['schwestern'], bereit: true },
  koenigin:    { stufe: 1, name: 'Das Scherbenschloss', ort: 'schloss', fights: SCHLOSS, boss: ['kerze', 'kerze', 'koenigin'], bereit: true },
  hexe:        { stufe: 1, name: 'Der Lebkuchenwald', ort: 'lebkuchen', fights: LEBKUCHEN, boss: ['hexe'], bereit: true },
  sandmann:    { stufe: 1, name: 'Die Schlossdächer', ort: 'dach', fights: SCHLOSS, boss: ['sandmann'], bereit: true },
  blaubart:    { stufe: 1, name: 'Das Scherbenschloss', ort: 'schloss', fights: SCHLOSS, boss: ['blaubart'], bereit: true },
  marionette:  { stufe: 1, name: 'Das verlassene Theater', ort: 'theater', fights: THEATER, boss: ['marionette'], bereit: true },
  heinrich:    { stufe: 1, name: 'Der Hohlweg', ort: 'hohlweg', fights: HOHLWEG, boss: ['heinrich'], bereit: true },
  menschenfresser: { stufe: 1, name: 'Das geduckte Dorf', ort: 'dorf', fights: DORF, boss: ['menschenfresser'], bereit: true },
  kater:       { stufe: 1, name: 'Der Saal des Zauberers', ort: 'thronsaal', fights: THRONSAAL, boss: ['kater'], bereit: true },
  froschkoenig: { stufe: 1, name: 'Der Brunnengarten', ort: 'brunnen', fights: BRUNNEN, boss: ['froschkoenig'], bereit: true },
  faenger:     { stufe: 2, name: 'Die stille Stadt', ort: 'stadt', fights: STADT, boss: ['pfeifratte', 'pfeifratte', 'faenger'], bereit: true },
  rumpel:      { stufe: 2, name: 'Die stille Stadt', ort: 'stadt', fights: STADT, boss: ['rumpel'], bereit: true },
  zahnfee:     { stufe: 2, name: 'Die stille Stadt', ort: 'stadt', fights: STADT, boss: ['zahnfee'], einkaeufe: ERWACHEN, tarnung: 'shop', bereit: true },
  fee:         { stufe: 2, name: 'Das schlafende Schloss', ort: 'schlaf', fights: DORNEN, boss: ['fee'], bereit: true },
  teufel:      { stufe: 2, name: 'Die Hölle', ort: 'hoelle', fights: HOELLE, boss: ['teufel'], bereit: true },
  geist:       { stufe: 2, name: 'Die Flaschengruft', ort: 'gruft', fights: GRUFT, boss: ['geist'], bereit: true },
  ilsebill:    { stufe: 2, name: 'Der Bootsschuppen', ort: 'kueste', fights: KUESTE, boss: ['ilsebill'], bereit: true },
  maus:        { stufe: 2, name: 'Der alte Speicher', ort: 'speicher', fights: SPEICHER, boss: ['maus'], bereit: true },
  taenzerin:   { stufe: 2, name: 'Der verlassene Ballsaal', ort: 'ballsaal', fights: BALLSAAL, boss: ['taenzerin'], bereit: true },
  tod:         { stufe: 3, name: 'Die Kerzenhöhle', ort: 'hoehle', fights: HOEHLE, boss: ['tod'], felder: 5, bereit: true },
} as const satisfies Partial<Record<EnemyId, Etappe>>;
export type ChefId = keyof typeof BOSSE;
export const CHEF_IDS = Object.keys(BOSSE) as ChefId[];
export const etappe = (c: ChefId): Etappe => BOSSE[c];
export const felder = (c: ChefId): number => etappe(c).felder ?? STAGES;
/** Der Weg eines Runs: je Etappe wird ein Boss ausgelost, Gevatter Tod steht am Ende. Der lange Weg nimmt alle. Bosse, die noch nicht fertig sind, fehlen, ebenso solche, für die noch Einkäufe fehlen (`alle` nimmt sie zum Testen trotzdem). */
export function auslosen(seed: number, lang = false, alle = false, einkaeufe = 0): ChefId[] {
  const rng = new Rng(seed ^ 0x3c6ef372);
  return [0, 1, 2, 3].flatMap(s => { const l = rng.shuffle(CHEF_IDS.filter(c => etappe(c).stufe === s && (alle || etappe(c).bereit && einkaeufe >= (etappe(c).einkaeufe ?? 0)))); return lang ? l : l.slice(0, 1); });
}

/** Kampfgruppen einer Etappe für eine Spalte, auch für Kämpfe in Ereignissen. */
export const kampfgruppen = (c: ChefId, col: number): EnemyId[][] => etappe(c).fights[felder(c) < STAGES ? Math.min(col, etappe(c).fights.length - 1) : GROUP[col] ?? 4]!;

/** Diese beiden trifft man als Gegner, sie kommen nur auf eigenen Feldern mit. */
const SPEZIAL: TroopId[] = ['wolf', 'irrlicht'];
export function buildMap(seed: number, pool: TroopId[], unlocked: TroopId[], events: string[], chef: ChefId = 'gloeckner', akt = 0): MapNode[] {
  const E = etappe(chef), L = felder(chef), FEUER = L - 2, kurz = L < STAGES, rng = new Rng(seed ^ 0x51ed270b ^ akt * 0x2f6e2b1), nodes: MapNode[] = [], grid = new Map<string, MapNode>();
  const at = (col: number, row: number): MapNode => {
    let n = grid.get(`${col},${row}`); if (!n) { n = { id: nodes.length, col, row, next: [], von: L, kind: 'kampf', enemies: [] }; nodes.push(n); grid.set(`${col},${row}`, n); } return n;
  };
  // Vier Wanderer laufen los und hinterlassen Wege. Wege kreuzen sich nie, sie treffen sich nur auf Feldern.
  const starts = rng.shuffle([0, 1, 2, 3]).slice(0, 3); starts.push(rng.pick(starts));
  for (const s of starts) {
    let row = s;
    for (let col = 0; col < FEUER - 1; col++) {
      const from = at(col, row), ok = [-1, 0, 1].map(d => row + d).filter(t => t >= 0 && t < ROWS && !(t !== row && grid.get(`${col},${t}`)?.next.some(i => nodes[i]!.row === row)));
      const fresh = ok.filter(t => !from.next.some(i => nodes[i]!.row === t)), to = at(col + 1, rng.pick(fresh.length ? fresh : ok));
      if (!from.next.includes(to.id)) from.next.push(to.id); row = to.row;
    }
  }
  const last = nodes.filter(n => n.col === FEUER - 1), mid = 1.5;
  const fire = at(FEUER, mid), boss = at(L - 1, mid); for (const n of last) n.next = [fire.id]; fire.next = [boss.id]; fire.kind = 'feuer'; boss.kind = 'boss'; boss.enemies = [...E.boss]; if (E.tarnung) boss.tarnung = E.tarnung;

  // Felder füllen, Spalte für Spalte. Nach einem besonderen Feld kommt nie dasselbe noch einmal.
  const parents = (n: MapNode) => nodes.filter(p => p.next.includes(n.id)), siblings = (n: MapNode) => parents(n).flatMap(p => p.next.map(i => nodes[i]!)).filter(x => x !== n);
  const free = (n: MapNode, k: NodeKind) => n.kind === 'kampf' && ![...parents(n), ...n.next.map(i => nodes[i]!)].some(x => x.kind === k);
  const put = (k: NodeKind, from: number, to: number, set?: (n: MapNode) => void): boolean => {
    const c = rng.shuffle(nodes.filter(n => n.col >= from && n.col <= to && free(n, k))); if (!c.length) return false;
    // Geschwister sollen verschieden sein, damit eine Gabelung eine echte Wahl ist.
    const n = c.find(x => !siblings(x).some(y => y.kind === k)) ?? c[0]!; n.kind = k; set?.(n); return true;
  };
  const special = rng.shuffle(SPEZIAL).sort((a, b) => +unlocked.includes(a) - +unlocked.includes(b));
  if (!E.stufe) special.forEach(t => put('besonders', 3, 5, n => { n.reward = t; n.enemies = t === 'wolf' ? ['wolfG', 'ratte'] : ['ratte', 'irrlichtG']; }));
  // Zweite Etappe: Der Leibjäger wartet auf einem eigenen Feld, für ihn gibt es eine verbesserte Karte.
  if (E.stufe === 1) put('besonders', 3, 5, n => { n.enemies = ['leibjaeger']; });
  // Dritte Etappe: ebenso der Wäger.
  if (E.stufe === 2) put('besonders', 3, 5, n => { n.enemies = ['waeger']; });
  if (kurz) { put('shop', FEUER - 1, FEUER - 1); put('ereignis', 1, 1, n => { n.event = rng.pick(events); }); } else { put('shop', 3, 4); put('shop', 5, FEUER - 1); }
  const ev = rng.shuffle(events), inner = nodes.filter(n => n.col >= 2 && n.col < FEUER).length; let e = 0;
  if (!kurz) { put('ereignis', 2, 2, n => { n.event = ev[e++ % ev.length]!; });
  while (e < Math.min(ev.length, Math.round(inner * .36)) && put('ereignis', 2, FEUER - 1, n => { n.event = ev[e++ % ev.length]!; }));
  put('feuer', 4, 5); }
  for (const n of nodes) if (n.kind === 'kampf') n.enemies = rng.pick<EnemyId[]>(E.fights[kurz ? n.col : GROUP[n.col]!]!);
  // In manchen Kämpfen wartet ein Gefährte, den man vorher schon sieht.
  // Etwa die Hälfte der Ereignisse zeigt sich nicht vorher, höchstens eins davon je Karte ist ein Hinterhalt.
  if (!kurz) { const l = rng.shuffle(nodes.filter(n => n.kind === 'ereignis')).slice(0, Math.ceil(nodes.filter(n => n.kind === 'ereignis').length / 2)); for (const n of l) n.raetsel = true; const h = l[0]; if (h && rng.chance(.7)) { delete h.event; h.enemies = rng.pick<EnemyId[]>(E.fights[GROUP[h.col]!]!); } }
  const troops = rng.shuffle(pool.filter(t => !SPEZIAL.includes(t)));
  for (const n of rng.shuffle(nodes.filter(x => x.kind === 'kampf' && x.col >= (kurz ? 1 : 3) && x.col < FEUER)).slice(0, 2)) { const t = troops.pop(); if (t) n.reward = t; }
  return nodes;
}
