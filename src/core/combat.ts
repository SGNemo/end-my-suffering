/**
 * Kampflogik ohne Grafik. Der Kampf besteht aus Anstößen (Impulse): ein normaler Angriff, ein Treffer
 * gegen den Main, der Takt der Blutung oder ein Klick. Jeder Anstoß löst eine Kette von Schritten aus.
 * Die Darstellung spielt die Schritte nur ab, die Simulation zählt sie nur.
 */
import { B, CARDS, ENEMIES, MAX_TROOPS, TROOPS } from './data.ts';
import type { CardId, EnemyId, Spielweise, TroopId } from './data.ts';
import { Rng } from './rng.ts';
import { CHEFS } from './chef/index.ts';
import type { Regel } from './chef/art.ts';
import type { Stacheln } from './chef/hans.ts';
import { PLUS, RB } from './relikte.ts';
import type { RelikId } from './relikte.ts';
import { BOSSE } from './map.ts';
import { G, GEFAEHRTEN, VON_REGEL } from './gefaehrten.ts';
import type { Art, Regelname } from './gefaehrten.ts';

export type Source = 'main' | 'takt' | 'gifttakt' | 'feuertakt' | 'feuerstoss' | 'gegner' | HeldQuelle | CardId | TroopId;
/** Eigene Regel des Helden als Auslöser. krone: alle Kerzen brennen. toter: ein Gefallener schlägt für dich zu. schere: der Faden wird durchgeschnitten. rachen: der Wolf der Rotkappe beißt zu. trommler: der Trommelschlag. */
export type HeldQuelle = 'krone' | 'toter' | 'schere' | 'rachen' | 'trommler' | /** Der halbe Kegelbruder aus dem Ereignis. */ 'kegel';
export type StepKind =
  | 'schlag' | 'biss' | 'blitz' | 'blutung' | 'platzen' | 'sprung' | 'takt' | 'heilung' | 'schild'
  | 'ladung' | 'scherben' | 'angriff' | 'ruf'
  /** gift: Gift kommt dazu. gifttakt: Gift schadet. seuche: Gift platzt auf alle. gnade: Todesstoß. strahl: Heilung brennt. welle: Glocke trifft alle. */
  | 'gift' | 'gifttakt' | 'seuche' | 'gnade' | 'strahl' | 'welle'
  /** feuer: fängt Feuer oder wird heißer. feuertakt: brennt. feuerstoss: geht hoch und trifft die Nachbarn. */
  | 'feuer' | 'feuertakt' | 'feuerstoss'
  /** Spiegelkönigin. riss: eine lange Kette macht Risse. bruch: der Spiegel zerspringt. spiegel: er setzt sich neu zusammen. zurueck: sie heilt sich oder flickt den Spiegel mit deiner Karte. */
  | 'riss' | 'bruch' | 'spiegel' | 'zurueck'
  /** Köhler: Ein Hieb hat seine Kruste aufgebrochen, die Glut darin verbrennt den Helden. */
  | 'glut'
  /** Von der Tinte befallene Gegner, was genau steht in `tinte`. */
  | 'tinte'
  /** Rattenfänger. lied: er spielt und lockt eine Truppe oder Ratten an. ton: eine lange Kette übertönt einen Ton. befreit: der letzte Ton fällt, die Truppe kommt zurück. verklungen: es endet von selbst. */
  | 'lied' | 'ton' | 'befreit' | 'verklungen'
  /** Eigener Schritt eines Bosses aus `chef/`, was genau steht in `was`. */
  | 'chef'
  /** Schere des Schneiders: Alle Angenähten werden auf einmal getroffen. */
  | 'schere'
  /** Rotkappe: Der Wolf auf ihrem Kopf beißt zu. Zählt als Treffer. */
  | 'rachen'
  /** Trommler: Jeder vierte Hieb spielt das stärkste Glied der letzten Kette noch einmal, `echo` nennt es. Mit dem Generalmarsch alle. */
  | 'trommel'
  /** Großer Moment eines Gefährten (`by`), Folgen stehen in den Schritten danach. */
  | 'gross';

export interface EnemyState {
  uid: number; id: EnemyId; slot: number; hp: number; maxHp: number; dmg: number;
  bleed: number; gift: number; brand: number; zunder: number; hits: number; next: number; safe: boolean; armor: number;
  /** Torfmann: wann er wieder aufsteht (unendlich: schon einmal geschehen). */ auf?: number; /** Tintenhirsch: scharrt gerade, der nächste Angriff ist der Sturm. */ anlauf?: boolean; /** Weidenkerl: wann er sich das nächste Mal heilt. */ schluck?: number;
  /** Der wievielte Zug (Herold, Mundschenk). */ zug?: number; /** Vom Horn angestachelt. */ mut?: boolean; /** Henker: Kerben im Beil. */ kerbe?: number; /** Lehnstuhl: wen er hält und wie viele Treffer ihn noch lösen. Leibjäger: auf wen er zielt und wie viel Schaden ihn noch stört. */ wen?: TroopId; rest?: number;
  /** Schreiber: was ihn in der letzten Kette getroffen hat. */ notiz?: Source[]; /** Pfänder: dein Schild, den er trägt. */ pfand?: number; /** Wäger: was in den beiden Schalen liegt, und ob sein nächster Hieb doppelt zählt. */ du?: number; er?: number; gewogen?: boolean; /** Wachsmann: wie weich er ist. */ weich?: number; /** Aktenmotte: woran sie frisst. */ karte?: CardId;
}
/** Gefährten haben kein Leben: Was sie trifft, wirft sie nur kurz zurück, sie kämpfen immer bis zum Schluss mit. */
export interface TroopState { id: TroopId; next: number; /** Folgt gerade dem Lied des Rattenfängers und kämpft gegen dich, steckt im Ofen der Hexe oder hat kein Lebenslicht mehr. Sie hilft dir dann nicht. */ gelockt?: boolean; /** Vom Leibjäger getroffen: wann er wieder steht. */ zurueck?: number; /** Gemästet: um diesen Anteil stärker. */ stark?: number; /** Gesammelte Ladung für den großen Moment. */ ladung: number; /** Ausgebaut. */ passiv?: boolean; aktiv?: boolean; }

/** Wirkung auf eine Figur, mit den Werten NACH dem Schritt. */
export interface Hit { uid: number; dmg: number; hp: number; bleed: number; gift: number;
  /** Hitze und Takte bis zum Feuerstoß (0: brennt nicht). */
  brand: number; zunder: number; dead: boolean; /** Dieser eine Treffer war kritisch (Gift der Krähenhexe). */ krit?: boolean; /** Henkerschlag: Der nächste Treffer lässt die Blutung platzen. */ reif?: boolean; /** Tot, aber er steht wieder auf, wenn der Kampf so lange dauert (Torfmann). */ wartet?: boolean; /** Der Treffer ist an der Maske der Zofe zersprungen. */ maske?: true; /** Der Hieb ging halb durch den leeren Mantel. */ leer?: true; /** Der Schreiber kannte diesen Treffer schon. */ notiert?: true; /** Eine Motte frisst an dieser Karte. */ zernagt?: true; /** So viel von deinem Schild trägt der Pfänder noch, und so viel hat er hier abgefangen. */ pfand?: number; blockt?: number; /** Wie weich der Wachsmann ist (0 bis `B.tinte.weich`). */ weich?: number; }
export interface Step {
  i: number; parent: number; kind: StepKind; by: Source;
  /** Wer sich dabei bewegt. */
  actor: 'main' | TroopId | number | null;
  hits: Hit[];
  /** Karten, die in diesen Schlag hineinwirken (Donnergroll, Schwerer Schild, Offene Adern). */
  mods: CardId[];
  amount: number;
  /** Kritischer Schlag. */
  krit?: boolean;
  /** Zündpunkt eines Builds: der seltene, große Moment, auf den man hinspielt. */ zuend?: Zuend;
  /** Kritische Treffer in Folge nach diesem Schlag (Scharfes Auge). */ serie?: number;
  main: { hp: number; shield: number; charge: number; /** Höchstleben, nur in Schritten eines Bosses aus `chef/`. */ max?: number; /** Kerzenprinz: so viele Kerzen brennen. */ kerzen?: number; /** Schneider: Stiche bis jetzt. */ stiche?: number; /** Rotkappe: Sie trägt den Wolfskopf. */ wolf?: boolean; /** Trommler: der wievielte Hieb bis zum Trommelschlag (0 bis 3). */ takt?: number };
  /** Dieser Gefährte fängt den Angriff ab, `dmg` ist seine Wucht (0: ausgewichen oder geschluckt). */ troop?: { id: TroopId; dmg: number };
  onMain?: { dmg: number; blocked: number; broke: boolean; guarded: boolean };
  spawned?: EnemyState[];
  phase?: number;
  /** Nur bei 'tinte'. steht: der Torfmann kommt wieder hoch. scharrt: der Hirsch nimmt gleich Anlauf. stolpert: eine Kette hat ihn aus dem Tritt gebracht. schrei: die Alraune stirbt, hier reißt die Kette. saugt: der Weidenkerl heilt sich um `amount`. */ tinte?: 'steht' | 'scharrt' | 'stolpert' | 'schrei' | 'saugt'
    /** Akt 2. horn: der Herold bläst, `hits` sind die Angestachelten. wut: eine Hofgans ist gefallen, `hits` sind die Wütenden. packt, laesst: der Lehnstuhl greift `wen` und gibt ihn frei. zielt, verzieht: der Leibjäger legt an (auf `wen` oder den Helden) und wird gestört. zurueck: der angeschossene Gefährte `wen` steht wieder. schenkt: der Mundschenk heilt `hits` um je `amount` und mehr. prost: der Held trinkt Gift. */
    | 'horn' | 'wut' | 'packt' | 'laesst' | 'zielt' | 'verzieht' | 'zurueck' | 'schenkt' | 'prost'
    /** Akt 3. pfaendet, gibt: der Pfänder nimmt `amount` Schild und gibt ihn her. leiert: der Leierkastenmann dreht, `hits` sind die Angetriebenen. offen: die Schuldtruhe ist aufgebrochen, `amount` Zähne. wiegtdu, wiegter: die Waage schlägt für den Helden oder für ihn aus. hart: der Wachsmann ist wieder fest. nagt: die Motte frisst sich an `karten` fest. */
    | 'pfaendet' | 'gibt' | 'leiert' | 'offen' | 'wiegtdu' | 'wiegter' | 'hart' | 'nagt';
  /** Angriff des Henkers: so viele Kerben hat sein Beil danach. */ kerbe?: number; /** Schuss des Leibjägers: geht durch `wen` hindurch in den Helden. */ schuss?: true; /** Vom Horn des Herolds angestachelt. */ mut?: true; /** Dieser Hieb zählt doppelt, die Waage hat es so gewollt. */ gewogen?: true; /** So viele Siegelkäfer haben diese Heilung kleiner gemacht. */ siegel?: number;
  /** Risse im Spiegel nach dem Schritt, und welche deiner Karten er zurückwirft. */
  risse?: number; spiegelt?: CardId;
  /** Truppe, die dem Lied folgt, zurückkommt oder dich gerade angreift. */ gelockt?: TroopId; /** Töne des Lieds, die noch klingen. */ toene?: number;
  /** Nur bei 'chef': was passiert, dazu ein Wert, die betroffene Truppe und Gegner, die verschwinden. */ was?: string; wert?: number; wen?: TroopId; fort?: number[]; /** Karten, um die es geht. */ karten?: CardId[]; /** Väterchen Frost: welche Karten eingefroren sind, und von welcher der Zapfen stammt, mit dem er zuschlägt. */ eis?: CardId[]; beute?: CardId; /** Hans mein Igel: wo seine Stacheln stecken. */ stacheln?: Stacheln; /** Wessen Augen im Sack liegen. */ augen?: ('main' | TroopId)[]; /** Welche Tür (1 bis 3), und wie viele Riegel sie insgesamt hat. */ tuer?: number; von?: number;
  /** Stand der Ladung (0 bis 1) der Gefährten, die dieses Glied aufgeladen hat. Nach dem großen Moment 0. */ ladung?: Partial<Record<TroopId, number>>;
  /** Gefährten, deren passive Fähigkeit in diesem Glied gewirkt hat. */ passiv?: TroopId[];
  /** Totengräber: welcher Gefallene hier zuschlägt (null: einer aus der Erde), beim Massengrab mehrere. */ tote?: (EnemyId | null)[];
  /** Totengräber: Dieser Tote bleibt bis zum Ende des Kampfs bei ihm (Platz 0 bis 2). `steigt`: Hier steht er gerade auf. */ diener?: number; steigt?: boolean;
  /** Doppelt oder nichts: So fiel die Münze vor diesem Hieb. */ wurf?: Muenze; /** Schneider: wer gerade angenäht ist. */ naht?: number[];
  /** Rotkappe: In diesem Glied zieht sie den Wolfskopf über oder setzt ihn ab. */ pelz?: 'an' | 'ab';
  /** Trommler: welche Glieder dieser Trommelschlag noch einmal spielt, das stärkste zuerst. */ echo?: { kind: StepKind; by: Source }[];
  /** Ein eigener Schlag, der nicht trifft: `hits` ist leer, nichts reagiert darauf. */ daneben?: true;
}
/** Welcher Build gerade zündet. */
export type Zuend = 'groll' | 'henker' | 'schild' | 'meute' | 'serie' | 'sturm' | 'pest' | 'licht' | 'brand' | 'krone' | 'grab' | 'schere' | 'wolf' | 'marsch';
export interface Impulse { dt: number; t: number; cause: 'main' | 'klick' | 'trupp' | 'gegner' | 'takt' | 'ruf' | 'glocke' | 'spiegel' | 'lied' | 'chef'; steps: Step[]; }

export type Muenze = 'kopf' | 'zahl';
export interface Setup {
  hp: number; maxHp: number; cards: CardId[]; troops: { id: TroopId; passiv?: boolean; aktiv?: boolean }[];
  enemies: EnemyId[]; tier: number; seed: number; boss?: boolean; axt?: number;
  /** Gegnerstärke. Ohne Angabe die der Station `tier`. */ kraft?: { hp: number; dmg: number; /** So viel öfter greifen sie an. */ eile?: number }; zaehne?: number;
  /** Eigene Regel des Helden. */ spiel?: Spielweise; /** Münzwurf des Rußgängers vor dem Kampf, steht mit dem Kampf schon fest. */ muenze?: Muenze;
  /** Der halbe Kegelbruder kegelt mit. */ begleiter?: boolean;
  /** Getragene Relikte und verbesserte Karten. */ relikte?: RelikId[]; besser?: CardId[];
}
export interface Ev {
  step: Step; hits: number[]; bleeds: number[]; bolts: number[]; deaths: { uid: number; slot: number; bleed: number; gift: number }[]; /** Bosse, die in diesem Glied ein weiteres Fünftel ihres Lebens verloren haben. */ kerben: { uid: number; slot: number }[]; gifts: number[]; fires: number[]; blasts: number[];
  heal: number; over: number; shield: number; broke: boolean; mainHitBy: number | null; bleedDmg: number; giftDmg: number;
}

/** Bosse, deren Regeln direkt hier stehen. */
const ALTE_BOSSE: ReadonlySet<EnemyId> = new Set<EnemyId>(['gloeckner', 'koenigin', 'faenger']);

export class Combat {
  t = 0; hp: number; maxHp: number; shield = 0; charge = 0;
  enemies: EnemyState[] = []; troops: TroopState[] = [];
  cards: CardId[]; rng: Rng; tier: number; boss: boolean; phase = 1; axt: number;
  nextMain = 1.2; nextTick = B.bleedTick; nextCall = Infinity; clickReady = 0; nextGift = B.giftTick; nextFire = B.brandTick; nextBell = Infinity;
  /** Eigene Schläge (nicht die aus Ketten), Einschläge von Blitzen, ob das zweite Leben verbraucht ist. */
  /** Spiegelkönigin: Risse im Spiegel, und wann er wieder ganz ist (unendlich: er steht). */
  risse = 0; nextMirror = Infinity;
  /** Rattenfänger: nächstes Lied, wann das laufende verklingt, und bis wann er nach einem Bruch benommen ist. */
  nextLied = Infinity; liedEnde = Infinity; toene = 0; benommen = 0;
  /** Regeln des Bosses aus `chef/`, falls einer mitkämpft. */
  chef: Regel | null = null; chefUid = 0; kraft: { hp: number; dmg: number; eile?: number }; /** Zähne in deiner Tasche, nur für diesen Kampf. */ zaehne: number; /** Zähne aus aufgebrochenen Schuldtruhen, `settle` zahlt sie aus. */ schatz = 0; private gewogen = false;
  swings = 0; boltCount = 0; revived = false; /** Kritische Treffer in Folge. */ serie = 0; /** Vom Donnergroll betäubt. Erst wenn er wieder angegriffen hat, geht es noch einmal, sonst käme er nie dran. */ private starr = new Set<number>(); /** Der größte Schild, seit zuletzt einer zerbrach. */ private hoch = 0;
  totalHits = 0; onMainCount = 0; lastCard: CardId | null = null;
  over: 'sieg' | 'niederlage' | null = null;
  killer = ''; longest: Step[] = []; damageBy: Partial<Record<Source, number>> = {}; triggers: Partial<Record<Source, number>> = {};
  private uid = 1; private steps: Step[] = []; private queue: Ev[] = []; private used = new Map<string, number>();

  /** Eigene Regel des Helden. Kerzen: so viele brennen. Naht: Stiche bis jetzt und wer daran hängt. */
  readonly spiel: Spielweise | undefined; kerzen = 0; stiche = 0; naht = new Set<number>(); /** Rotkappe: ob sie gerade der Wolf ist, wie viel diese Kette für ihn zählt und welche Karten darin schon gezählt sind. */ wolf = false; private spur = 0; private gewittert = new Set<Source>(); /** Trommler: voller Schaden je Glied dieser Kette, die Glieder der letzten eigenen Kette und wie viele schnelle Hiebe noch kommen. */ private roh = new Map<Step, number[]>(); private letzte: { kind: StepKind; by: Source; wucht: number[] }[] = []; private flott = 0;
  private krits = 0; private hiebe = 0; /** Glückssträhne: gilt für den Rest dieser Kette. */ private straehne = false; /** Doppelt oder nichts fiel auf Kopf: gilt für diese ganze Kette. */ private verdoppelt = false; private toteZahl = 0; private giftZahl = 0; /** Die letzten Gefallenen, für das Massengrab. */ private gefallen: (EnemyId | null)[] = []; /** Totengräber: Tote, die bis zum Ende bei ihm bleiben. */ diener: (EnemyId | null)[] = [];
  readonly begleiter: boolean; readonly muenze: Muenze | undefined; readonly relikte: ReadonlySet<RelikId>; readonly besser: ReadonlySet<CardId>;
  /** Relikte: gezählte Blitze, schon getroffene Gegner, ob die erste Kette vorbei ist, ob die Uhr den nächsten Schlag auslöst oder gerade ausgelöst hat, Gifttakte. */
  private blitze = 0; private geritzt = new Map<number, number>(); private ketten = 0; private uhrLief = false; private uhrDran = false; private giftTakte = 0; private puppe = 0;
  constructor(s: Setup) {
    this.spiel = s.spiel; this.muenze = s.muenze; this.begleiter = !!s.begleiter; this.relikte = new Set(s.relikte); this.besser = new Set(s.besser);
    this.hp = s.hp; this.maxHp = s.maxHp; this.cards = s.cards.slice(); this.rng = new Rng(s.seed);
    this.tier = s.tier; this.boss = !!s.boss; this.axt = s.axt ?? 0; this.zaehne = s.zaehne ?? 0; this.kraft = s.kraft ?? { hp: B.tierHp[s.tier]!, dmg: B.tierDmg[s.tier]! };
    for (const x of s.troops) {
      this.troops.push({ id: x.id, next: Infinity, ladung: 0, ...(x.passiv && { passiv: true }), ...(x.aktiv && { aktiv: true }) });
    }
    s.enemies.forEach((id, i) => this.spawn(id, i));
    if (this.boss) for (const e of this.enemies) if (e.id === 'gloeckner') { e.safe = true; e.armor = 0; }
    if (this.has('glocke')) this.nextBell = B.glockeEvery / 2;
    if (s.enemies.includes('irrlichtG')) this.nextCall = 6;
    if (s.enemies.includes('faenger')) this.nextLied = B.lied.erstes;
    const b = this.enemies.find(e => CHEFS[e.id]); if (b) { this.chefUid = b.uid; this.chef = CHEFS[b.id]!.neu(this, b); }
  }

  /** Nummer des letzten Glieds der laufenden Kette. */
  /** Glieder dieser Kette ab dem n-ten, für Regeln der Bosse. */ seit(n: number): readonly Step[] { return this.steps.slice(n); }
  letzter(): number { return this.steps.length - 1; }
  has(c: CardId): boolean { return this.cards.includes(c); }
  /** Gilt diese Regel, durch ein Relikt oder die passive Fähigkeit eines Gefährten? */
  traegt(r: Regelname): boolean { return this.relikte.has(r as RelikId) || !!this.passiv(r); }
  private passiv(r: Regelname): TroopState | undefined { const id = VON_REGEL[r]; return id && this.troop(id); }
  /** Ist die passive Fähigkeit hinter dieser Regel ausgebaut? */
  private mehr(r: Regelname, n: number, plus: number): number { return this.passiv(r)?.passiv ? plus : n; }
  /** Vermerkt im Glied, dass eine passive Fähigkeit gewirkt hat. */
  private wirkt(ev: Ev, r: Regelname): void { const x = this.passiv(r); if (x && !ev.step.passiv?.includes(x.id)) (ev.step.passiv ??= []).push(x.id); }
  /** Eine Zahl aus einer Karte: verbessert ist sie größer. */
  private w(c: CardId, n: number): number { return this.besser.has(c) ? n * PLUS[c].mal : n; }
  alive(): EnemyState[] { return this.enemies.filter(e => e.hp > 0); }
  targets(): EnemyState[] { return this.alive().filter(e => !e.safe).sort((a, b) => a.slot - b.slot); }
  enemy(uid: number): EnemyState { return this.enemies.find(e => e.uid === uid)!; }
  troop(id: TroopId): TroopState | undefined { return this.troops.find(x => x.id === id && !x.gelockt); }

  spawn(id: EnemyId, slot: number, weak = 1): EnemyState {
    const d = ENEMIES[id], k = this.kraft.hp, hp = Math.round(d.hp * k * weak);
    const e: EnemyState = { uid: this.uid++, id, slot, hp, maxHp: hp, dmg: d.dmg * this.kraft.dmg, bleed: 0, gift: 0, brand: 0, zunder: 0, hits: 0,
      next: this.t + (d.every * this.rng.range(.6, 1.05) + .4 * slot) / (this.kraft.eile ?? 1), safe: false, armor: d.armor ?? 0 };
    this.enemies.push(e);
    return e;
  }

  // ---------- Werte aus Karten ----------
  mainEvery(): number {
    const frei = this.traegt('schuh') ? RB.schuh * Math.max(0, MAX_TROOPS - this.troops.length) : 0;
    return B.mainEvery * (this.traegt('blei') ? RB.blei : 1) * (this.quelle ? .5 : 1) * (this.flott ? 1 / this.w('trommelwirbel', B.takt.flott) : 1) / (1 + frei + (this.has('flink') ? this.w('flink', B.flink) : 0) + (this.has('fahrt') ? this.w('fahrt', Math.min(B.fahrtMax, this.swings * B.fahrt)) : 0));
  }
  clickEvery(): number { return this.traegt('zahnrad') ? RB.klick : B.clickEvery; }
  tickEvery(): number { return B.bleedTick / (this.has('aderlass') ? this.w('aderlass', 2) : 1); }
  /** Bei jedem wievielten eigenen Schlag kommt er? */
  troopEvery(id: TroopId): number { return Math.max(1, Math.round(TROOPS[id].every / (this.traegt('augen') ? 2 : 1) / (this.traegt('pfeife') && this.t < RB.pfeife ? 2 : 1))); }
  critChance(): number {
    return (this.has('auge') ? this.w('auge', B.auge) + Math.min(B.serieMax, this.serie * B.serie) : 0) + (this.has('schnitt') ? B.kritKarte : 0) + (this.has('donnerauge') ? B.kritKarte : 0) + (this.has('scharfrichter') ? B.scharf : 0) + (this.has('straehne') ? B.kritKarte : 0) + (this.has('russgewitter') ? B.kritKarte : 0) + (this.chef?.krit ?? 0) + (this.muenze === 'kopf' ? B.glueck.krit + (this.has('gezinkt') ? B.muenze.krit : 0) : 0);
  }
  private power(ev: Ev): number {
    return (this.verdoppelt ? this.w('doppeltnichts', B.muenze.mal) : 1) * (this.muenze === 'zahl' && this.has('kehrseite') ? 1 + this.w('kehrseite', B.muenze.zahl) : 1) * (this.traegt('kranz') ? RB.kranz : 1) * (this.has('crescendo') ? 1 + this.w('crescendo', B.crescendo) * ev.step.i : 1) * (this.has('schwarz') ? 1 + this.w('schwarz', 1 - Math.max(0, this.hp) / this.maxHp) : 1) * (this.swings <= this.wahrheit ? 1 + G.wahrheit : 1);
  }

  // ---------- Ablauf ----------
  /** Wann passiert das Nächste? */
  peek(): number {
    let t = Math.min(this.nextMain, this.nextCall, this.nextBell, this.nextMirror, this.nextLied, this.liedEnde, this.chef?.zeit?.() ?? Infinity);
    if (this.alive().some(e => e.bleed > 0)) t = Math.min(t, this.nextTick);
    if (this.alive().some(e => e.gift > 0)) t = Math.min(t, this.nextGift);
    if (this.alive().some(e => e.brand > 0)) t = Math.min(t, this.nextFire);
    for (const x of this.troops) if (x.gelockt) t = Math.min(t, x.next, x.zurueck ?? Infinity);
    for (const e of this.alive()) t = Math.min(t, e.next, this.durstig(e));
    for (const e of this.enemies) if (e.hp <= 0) t = Math.min(t, e.auf ?? Infinity);
    return Math.max(t, this.t);
  }
  canClickAt(t: number): boolean { return !this.over && t >= this.clickReady; }
  canClick(): boolean { return this.canClickAt(this.t); }

  /** Freiwilliger Eingriff: sofort ein Extraschlag. */
  click(at = this.t): Impulse | null {
    this.t = Math.max(this.t, at);
    if (!this.canClick()) return null;
    this.clickReady = this.t + this.clickEvery();
    return this.run('klick', 0, () => this.mainStrike('main', -1));
  }

  next(): Impulse | null {
    if (this.over) return null;
    const at = this.peek(), dt = at - this.t; this.t = at;
    if (this.nextMirror <= at) return this.run('spiegel', dt, () => this.mend());
    if (this.liedEnde <= at) return this.run('lied', dt, () => this.verklingen('verklungen', -1));
    if ((this.chef?.zeit?.() ?? Infinity) <= at) return this.run('chef', dt, () => this.chef!.tu!());
    if (this.nextLied <= at) return this.run('lied', dt, () => this.spiele());
    if (this.nextCall <= at) return this.run('ruf', dt, () => this.call());
    const tot = this.enemies.find(q => q.hp <= 0 && (q.auf ?? Infinity) <= at); if (tot) return this.run('gegner', dt, () => this.stehtAuf(tot));
    const heil = this.troops.find(x => (x.zurueck ?? Infinity) <= at); if (heil) return this.run('gegner', dt, () => { this.frei(heil.id); const e = this.enemies.find(q => ENEMIES[q.id].zielt)!; this.tinte('zurueck', e, -1, 0, heil.id); });
    const saft = this.alive().find(q => this.durstig(q) <= at); if (saft) return this.run('gegner', dt, () => this.saugt(saft));
    if (this.nextTick <= at && this.alive().some(e => e.bleed > 0)) {
      this.nextTick = at + this.tickEvery();
      return this.run('takt', dt, () => this.tick());
    }
    if (this.nextGift <= at && this.alive().some(e => e.gift > 0)) {
      this.nextGift = at + B.giftTick;
      this.giftTakte++;
      return this.run('takt', dt, () => this.giftTick('gifttakt', -1, this.alive(), !this.has('pestbeule') && !(this.traegt('flakon') && this.giftTakte % 2)));
    }
    if (this.nextFire <= at && this.alive().some(e => e.brand > 0)) { this.nextFire = at + B.brandTick; return this.run('takt', dt, () => this.fireTick()); }
    if (this.nextBell <= at) { this.nextBell = at + B.glockeEvery; return this.run('glocke', dt, () => this.strike('welle', 'glocke', 'main', -1, this.targets().map(e => ({ e, dmg: this.w('glocke', B.glocke) })))); }
    if (this.nextMain <= at) { if (this.quelle) this.quelle--; if (this.flott) this.flott--; this.nextMain = at + this.mainEvery(); this.uhrLief = this.uhrDran; this.uhrDran = false; return this.run('main', dt, () => this.mainStrike('main', -1)); }
    for (const x of this.troops) if (x.gelockt && x.next <= at) { x.next = at + B.lied.alle * this.rng.range(.93, 1.07); return this.run('gegner', dt, () => this.verrat(x)); }
    const e = this.alive().find(q => q.next <= at)!, sch = ENEMIES[e.id].scharrt;
    if (sch && !e.anlauf) { e.anlauf = true; e.next = at + sch / (this.kraft.eile ?? 1); return this.run('gegner', dt, () => this.tinte('scharrt', e, -1)); } if (ENEMIES[e.id].zielt && !e.anlauf) return this.run('gegner', dt, () => this.zielt(e));
    e.anlauf = false;
    this.starr.delete(e.uid);
    if (this.phase === 2 && e.id === 'gloeckner') e.dmg *= B.zorn; // Er wird wütender, Aussitzen lohnt nicht.
    e.next = at + ENEMIES[e.id].every / (this.kraft.eile ?? 1) * (this.phase === 2 && e.id === 'gloeckner' ? .82 : 1) * (this.traegt('scheu') ? this.mehr('scheu', G.scheu, G.scheuPlus) : 1) * this.rng.range(.93, 1.07);
    return this.run('gegner', dt, () => e.id === 'koenigin' ? this.reflect(e) : e.uid === this.chefUid && this.chef?.angriff?.(e) || this.hofzug(e) || this.attack(e));
  }

  private anlass: Impulse['cause'] = 'main';
  private run(cause: Impulse['cause'], dt: number, start: () => void): Impulse {
    this.anlass = cause;
    this.steps = []; this.queue = []; this.offenGlut.clear(); this.used.clear(); this.straehne = false; this.verdoppelt = false; this.spur = 0; this.gewittert.clear(); this.roh.clear();
    const hadBleed = this.alive().some(e => e.bleed > 0), hadGift = this.alive().some(e => e.gift > 0), hadFire = this.alive().some(e => e.brand > 0);
    start();
    let stumm = false; const settle = () => { while (this.queue.length && this.steps.length < B.maxReactions && this.hp > 0) { const ev = this.queue.shift()!; if (this.schreit(ev)) stumm = true; else this.react(ev); } }; settle();
    if (!stumm && this.hp > 0 && this.steps[0]?.by !== 'gegner' && !this.steps[0]?.daneben && this.moment()) settle();
    if (this.spiel === 'pelz' && this.hp > 0 && (cause === 'main' || cause === 'klick') && !this.steps[0]?.daneben && this.legtAb()) settle();
    if (this.spiel === 'takt' && (cause === 'main' || cause === 'klick') && !this.steps[0]?.daneben) this.merkt();
    const own = this.steps; if (own.length > this.longest.length) this.longest = own.slice();
    // Taschenuhr: Eine lange Kette zieht den nächsten Schlag vor. Der so ausgelöste Schlag zieht keinen weiteren nach, sonst liefe die Uhr endlos.
    const glieder = own.filter(s => s.by !== 'gegner').length; if (this.traegt('uhr') && glieder >= RB.uhrAb && !(this.uhrLief && cause === 'main') && this.targets().length) { this.nextMain = this.t; this.uhrDran = true; }
    if (glieder > 1 && cause !== 'gegner') this.ketten++;
    if (this.crack()) settle(); if (this.glueht()) settle(); if (this.stolpert(own)) settle(); if (this.hof(own)) settle();
    this.brechen(own); if (this.hp > 0 && this.chef?.kette?.(own, cause)) settle();
    if (!hadBleed && this.alive().some(e => e.bleed > 0)) this.nextTick = this.t + this.tickEvery();
    if (!hadGift && this.alive().some(e => e.gift > 0)) this.nextGift = this.t + B.giftTick;
    if (!hadFire && this.alive().some(e => e.brand > 0)) this.nextFire = this.t + B.brandTick;
    const imp = { dt, t: this.t, cause, steps: this.steps };
    this.finish(imp);
    return imp;
  }

  private finish(imp: Impulse): void {
    if (this.hp <= 0) { this.over = 'niederlage'; return; }
    const g = this.enemies.find(e => e.id === 'gloeckner' && e.hp > 0);
    if (g && this.phase === 1 && !this.alive().some(e => e.uid !== g.uid)) {
      this.phase = 2; g.safe = false; g.armor = ENEMIES.gloeckner.armor!; this.nextCall = this.t + 7; g.next = this.t + 2.5;
      const ev = this.ev('ruf', 'gegner', g.uid, -1); ev.step.phase = 2; imp.steps.push(ev.step);
    }
    // Ein Anführer ohne Leben nimmt seine Helfer mit.
    if (this.enemies.some(e => e.hp <= 0 && (e.id === 'gloeckner' || e.id === 'irrlichtG' || e.id === 'wolfG' || e.id === 'koenigin' || e.id === 'faenger' || e.uid === this.chefUid))) for (const e of this.enemies) e.hp = Math.min(e.hp, 0);
    if (!this.alive().length) this.over = 'sieg';
  }

  // ---------- Bausteine ----------
  ev(kind: StepKind, by: Source, actor: Step['actor'], parent: number): Ev {
    const step: Step = { i: this.steps.length, parent, kind, by, actor, hits: [], mods: [], amount: 0, main: { hp: this.hp, shield: this.shield, charge: this.charge } };
    return { step, hits: [], bleeds: [], bolts: [], deaths: [], kerben: [], gifts: [], fires: [], blasts: [], heal: 0, over: 0, shield: 0, broke: false, mainHitBy: null, bleedDmg: 0, giftDmg: 0 };
  }
  push(ev: Ev): void {
    ev.step.i = this.steps.length; ev.step.main = { hp: Math.max(0, this.hp), shield: this.shield, charge: this.charge, ...(ev.step.kind === 'chef' && { max: this.maxHp }), ...(this.spiel === 'kerzen' && { kerzen: this.kerzen }), ...(this.spiel === 'faden' && { stiche: this.stiche }), ...(this.spiel === 'pelz' && { wolf: this.wolf }), ...(this.spiel === 'takt' && { takt: this.swings % B.takt.ab }) };
    if (this.spiel === 'faden') ev.step.naht = [...this.naht];
    this.steps.push(ev.step); this.queue.push(ev);
    this.triggers[ev.step.by] = (this.triggers[ev.step.by] ?? 0) + 1;
    if (ev.step.by in CARDS && ev.step.by !== 'schwer') this.lastCard = ev.step.by as CardId;
  }
  /** Werte eines Gegners nach einem Treffer. */
  private stand(e: EnemyState, dmg: number): Hit { return { uid: e.uid, dmg, hp: e.hp, bleed: e.bleed, gift: e.gift, brand: e.brand, zunder: e.zunder, dead: e.hp <= 0, ...(e.hp > 0 && e.bleed > 0 && this.has('henker') && e.hits >= this.ab('henker', 5) - 1 && { reif: true }), ...(e.hp <= 0 && e.auf !== undefined && e.auf < Infinity && { wartet: true }), ...(e.pfand !== undefined && { pfand: e.pfand }), ...(ENEMIES[e.id].weich && { weich: e.weich ?? 0 }) }; }
  private kerben = new Map<number, number>();
  /** Köhler, deren Kruste in dieser Kette aufgebrochen ist. */ private offenGlut = new Set<number>();
  /** Die Glut schlägt zurück, zuerst gegen den Schild. Sie bringt nie um und zählt nicht als Treffer eines Gegners. */
  private glueht(): boolean {
    let ja = false;
    for (const uid of this.offenGlut) {
      const e = this.enemy(uid); if (e.hp <= 0 || this.hp <= 1) continue; const d = Math.max(1, Math.round(ENEMIES[e.id].glut! * this.kraft.dmg)), had = this.shield, blocked = Math.min(had, d), dmg = Math.min(d - blocked, Math.ceil(this.hp) - 1);
      this.shield -= blocked; this.hp -= dmg; const ev = this.ev('glut', 'gegner', uid, this.steps.length - 1); ev.broke = had > 0 && this.shield === 0; ev.step.onMain = { dmg, blocked, broke: ev.broke, guarded: false }; ev.step.amount = d; this.push(ev); ja = true;
    }
    return ja;
  }
  // ---------- Von der Tinte befallen ----------
  private tinte(was: NonNullable<Step['tinte']>, e: EnemyState, parent: number, amount = 0, wen?: TroopId, wer: EnemyState[] = [e]): Step { const ev = this.ev('tinte', 'gegner', e.uid, parent); ev.step.tinte = was; ev.step.amount = amount; if (wen) ev.step.wen = wen; for (const x of wer) ev.step.hits.push(this.stand(x, 0)); this.push(ev); return ev.step; }
  /** Ein Gefährte, der festgehalten wurde oder am Boden lag, kämpft wieder mit. */
  private frei(id: TroopId): void { const x = this.troops.find(q => q.id === id); if (!x) return; x.gelockt = false; delete x.zurueck; x.next = Infinity; }
  /** Der Leibjäger legt an, am liebsten auf einen Gefährten, der dem Helden im Weg steht. */
  private zielt(e: EnemyState): void { const da = this.troops.filter(x => !x.gelockt); e.anlauf = true; e.rest = e.maxHp * B.tinte.zittert; e.wen = da.length ? this.rng.pick(da).id : undefined; e.next = this.t + ENEMIES[e.id].zielt! / (this.kraft.eile ?? 1); this.tinte('zielt', e, -1, 0, e.wen); }
  /** Züge des Hofstaats, die kein Angriff sind. */
  private hofzug(e: EnemyState): boolean {
    const d = ENEMIES[e.id], andere = this.alive().filter(x => x !== e);
    if (d.horn) { const z = e.zug ?? 0; e.zug = z + 1; if (z % 3 || !andere.length) return false; for (const x of andere) x.mut = true; this.tinte('horn', e, -1, 0, undefined, andere); return true; }
    if (d.packt && !e.wen) { const da = this.troops.filter(x => !x.gelockt); if (!da.length) return false; const x = this.rng.pick(da); x.gelockt = true; x.next = Infinity; e.wen = x.id; e.rest = d.packt; this.tinte('packt', e, -1, d.packt, x.id); return true; }
    if (d.schenkt) {
      const z = e.zug ?? 0; e.zug = z + 1;
      if (z % 3 === 2) { const n = Math.max(1, Math.round(e.dmg * B.tinte.becher)), dmg = Math.min(n, Math.ceil(this.hp) - 1); if (dmg <= 0) return false; this.hp -= dmg; const s = this.tinte('prost', e, -1, n); s.onMain = { dmg, blocked: 0, broke: false, guarded: false }; return true; }
      const durst = andere.filter(x => x.hp < x.maxHp && !x.safe); if (z % 3 || !durst.length) return false; let mehr = 0; for (const x of durst) { const n = Math.min(x.maxHp - x.hp, Math.max(1, Math.round(x.maxHp * d.schenkt))); x.hp += n; mehr = Math.max(mehr, n); } this.tinte('schenkt', e, -1, mehr, undefined, durst); return true;
    }
    if (d.pfaendet && this.shield > 0) { const n = this.shield; this.shield = 0; e.pfand = (e.pfand ?? 0) + n; this.tinte('pfaendet', e, -1, n); return true; }
    if (d.leiert) { const z = e.zug ?? 0; e.zug = z + 1; if (z % 3 === 2 || !andere.length) return false; for (const x of andere) x.next = this.t + Math.max(0, x.next - this.t) * (1 - d.leiert); this.tinte('leiert', e, -1, 0, undefined, andere); return true; }
    if (d.wiegt) {
      const z = e.zug ?? 0; e.zug = z + 1; if (z % 3 !== 2) return false; const du = (e.du ?? 0) * B.tinte.gewicht > (e.er ?? 0); e.du = e.er = 0; if (du) this.gewogen = true; else e.gewogen = true;
      this.tinte(du ? 'wiegtdu' : 'wiegter', e, -1); return true;
    }
    if (d.frisst && !e.karte) { const satt = this.alive().map(x => x.karte), da = this.cards.filter(c => (this.damageBy[c] ?? 0) > 0 && !satt.includes(c)); if (!da.length) return false; e.karte = this.rng.pick(da); this.tinte('nagt', e, -1).karten = [e.karte]; return true; }
    return false;
  }
  /** Was eine Kette am Hofstaat auslöst: Der Stuhl lässt los, der Leibjäger verzieht, die Gänse werden wütend. */
  private hof(own: Step[]): boolean {
    if (this.hp <= 0) return false; let ja = false; const treffer = own.filter(s => s.by !== 'gegner').flatMap(s => s.hits).filter(h => h.dmg > 0);
    for (const e of this.enemies) {
      const d = ENEMIES[e.id]; if (d.packt && e.wen) { e.rest! -= treffer.filter(h => h.uid === e.uid).length; if (e.hp <= 0 || e.rest! <= 0) { const w = e.wen; delete e.wen; this.frei(w); this.tinte('laesst', e, this.steps.length - 1, 0, w); e.next = Math.max(e.next, this.t + d.every * .6); ja = true; } }
      if (d.zielt && e.anlauf && e.hp > 0) { e.rest! -= treffer.reduce((n, h) => n + (h.uid === e.uid ? h.dmg : 0), 0); if (e.rest! <= 0) { e.anlauf = false; e.next = this.t + d.every / (this.kraft.eile ?? 1); this.tinte('verzieht', e, this.steps.length - 1, 0, e.wen); ja = true; } }
      if (e.pfand && (e.hp <= 0 || own.some(s => s.krit && s.by !== 'gegner' && s.hits.some(h => h.uid === e.uid)))) { const n = e.pfand; e.pfand = 0; this.shield = Math.min(this.shieldCap(), this.shield + n); this.tinte('gibt', e, this.steps.length - 1, n); ja = true; }
      if (d.schreibt && this.anlass !== 'takt') { const q = [...new Set(own.filter(s => s.by !== 'gegner' && s.hits.some(h => h.uid === e.uid && h.dmg > 0)).map(s => s.by))]; if (q.length) e.notiz = q; }
      if (d.schatz && e.hp <= 0 && !e.zug) { e.zug = 1; const n = Math.max(B.tinte.rest, d.schatz - Math.floor(this.t / B.tinte.verfall)); this.schatz += n; this.tinte('offen', e, this.steps.length - 1, n); ja = true; }
    }
    const tot = treffer.filter(h => h.dead && ENEMIES[this.enemy(h.uid).id].zorn).map(h => this.enemy(h.uid)); if (tot.length) { const da = this.alive().filter(x => ENEMIES[x.id].zorn); for (const x of da) { x.dmg *= 1 + ENEMIES[x.id].zorn! * tot.length; x.next = Math.min(x.next, this.t + .5 + .3 * x.slot); } if (da.length) { this.tinte('wut', tot[0]!, this.steps.length - 1, 0, undefined, da); ja = true; } }
    return ja;
  }
  /** Der Torfmann kommt wieder hoch, sauber von allem, was auf ihm lag. Steht sonst keiner mehr, ist der Kampf vorher schon gewonnen. */
  private stehtAuf(e: EnemyState): void { e.auf = Infinity; e.hp = Math.max(1, Math.round(e.maxHp * ENEMIES[e.id].wieder!)); e.bleed = e.gift = e.brand = e.zunder = e.hits = 0; this.naht.delete(e.uid); e.next = this.t + ENEMIES[e.id].every * .6 / (this.kraft.eile ?? 1); this.tinte('steht', e, -1); }
  /** Der Todesschrei: Was in dieser Kette noch gekommen wäre, kommt nicht mehr. */
  private schreit(ev: Ev): boolean { const d = ev.deaths.find(x => ENEMIES[this.enemy(x.uid).id].schrei); if (!d || !this.alive().length) return false; this.queue = []; this.tinte('schrei', this.enemy(d.uid), ev.step.i); this.queue = []; return true; }
  /** Eine eigene Kette, die lang genug ist und den Hirsch trifft, während er scharrt, nimmt ihm den Anlauf. */
  private stolpert(own: Step[]): boolean {
    if (this.hp <= 0) return false; const eigene = own.filter(s => s.by !== 'gegner'); if (eigene.length < B.tinte.kette) return false; let ja = false;
    for (const e of this.alive()) if (e.anlauf && ENEMIES[e.id].scharrt && eigene.some(s => s.hits.some(h => h.uid === e.uid && h.dmg > 0))) { e.anlauf = false; e.next = this.t + ENEMIES[e.id].every / (this.kraft.eile ?? 1); this.tinte('stolpert', e, this.steps.length - 1); ja = true; }
    return ja;
  }
  /** Wann sich der Weidenkerl das nächste Mal heilt. */
  private durstig(e: EnemyState): number { return ENEMIES[e.id].saft && e.hp < e.maxHp || e.weich ? e.schluck ?? Infinity : Infinity; }
  private saugt(e: EnemyState): void { if (e.weich) { e.weich = 0; this.tinte('hart', e, -1); return; } const n = Math.min(e.maxHp - e.hp, Math.max(1, Math.round(e.maxHp * ENEMIES[e.id].saft!))); e.hp += n; e.schluck = this.t + B.tinte.schluck; this.tinte('saugt', e, -1, n); }
  hurt(ev: Ev, e: EnemyState, dmg: number, physical: boolean): number {
    if (e.hp <= 0) return 0;
    dmg *= this.power(ev) * (1 + (this.troops.find(x => x.id === ev.step.by)?.stark ?? 0) + (ev.step.by in TROOPS || ev.step.by === 'toter' || ev.step.by === 'massengrab' ? (this.has('trommel') ? B.trommelHart : 0) + (this.has('leitwolf') ? B.leitHart : 0) : 0)); if (this.spiel === 'takt') { const l = this.roh.get(ev.step); if (l) l.push(dmg); else this.roh.set(ev.step, [dmg]); } if (e.id === 'koenigin') dmg *= this.offen ? B.spiegel.auf : B.spiegel.zu; if (e.id === 'faenger') dmg *= this.t < this.benommen ? B.lied.auf : this.gelockt() ? B.lied.zu : 1; if (this.chef?.schaden) dmg = this.chef.schaden(e, dmg, ev.step);
    if (this.traegt('zeigt') && e.uid === this.targets()[0]?.uid) dmg *= 1 + this.mehr('zeigt', G.zeigt, G.zeigtPlus);
    const D = ENEMIES[e.id], maske = !!D.maske && this.anlass !== 'takt' && ev.step.by !== 'gegner' && !this.used.has(`maske:${e.uid}`), leer = !!D.leer && physical; if (maske) { this.used.set(`maske:${e.uid}`, 1); dmg *= 1 - D.maske!; } if (leer) dmg *= 1 - D.leer!;
    const eigen = ev.step.by !== 'gegner', notiert = !!D.schreibt && eigen && this.anlass !== 'takt' && !!e.notiz?.includes(ev.step.by), motte = this.enemies.find(q => q.hp > 0 && q.karte === ev.step.by); if (notiert) dmg *= 1 - D.schreibt!; if (motte) dmg *= 1 - ENEMIES[motte.id].frisst!; if (e.weich) dmg *= 1 + D.weich! * e.weich;
    if (physical) { dmg = Math.max(1, dmg - e.armor); if (ENEMIES[e.id].glut) this.offenGlut.add(e.uid); }
    dmg = Math.max(1, Math.round(dmg)); const blockt = e.pfand && !ev.step.krit ? Math.min(e.pfand, dmg) : 0; if (blockt) { e.pfand! -= blockt; dmg -= blockt; }
    if (D.weich) { e.schluck = this.t + B.tinte.haertet; if ((e.weich ?? 0) < B.tinte.weich) { e.weich = (e.weich ?? 0) + 1; e.next += B.tinte.zaeh; } }
    const real = Math.min(dmg, e.hp);
    this.damageBy[ev.step.by] = (this.damageBy[ev.step.by] ?? 0) + real;
    e.hp -= real; if (D.wiegt) e.du = (e.du ?? 0) + real / e.maxHp; if (ENEMIES[e.id].saft) e.schluck = this.t + B.tinte.ruhe; if (e.hp <= 0 && ENEMIES[e.id].wieder) e.auf ??= this.t + B.tinte.liegt;
    ev.step.hits.push({ ...this.stand(e, dmg), ...(maske && { maske: true as const }), ...(leer && { leer: true as const }), ...(notiert && { notiert: true as const }), ...(motte && { zernagt: true as const }), ...(blockt && { blockt }) });
    ev.step.amount += dmg;
    // Ein Boss, der ein Fünftel verliert, zählt für `ernte`, `funke`, `rausch`, Wolf und Moorfunke wie ein Toter. Jedes Fünftel nur einmal, auch wenn er sich heilt.
    if (e.hp > 0 && (e.uid === this.chefUid || ALTE_BOSSE.has(e.id))) {
      const n = Math.floor((1 - e.hp / e.maxHp) * B.kerben); if (n > (this.kerben.get(e.uid) ?? 0)) { this.kerben.set(e.uid, n); ev.kerben.push({ uid: e.uid, slot: e.slot }); }
    }
    if (e.hp <= 0) {
      ev.deaths.push({ uid: e.uid, slot: e.slot, bleed: e.bleed, gift: e.gift });
      // Kerzenstummel: der Rest springt weiter, im selben Glied. Kraft und Relikte stecken schon drin.
      const n = this.traegt('stummel') && dmg - real >= 1 ? this.targets().sort((a, b) => Math.abs(a.slot - e.slot) - Math.abs(b.slot - e.slot))[0] : undefined; if (n) { this.wirkt(ev, 'stummel'); this.hurt(ev, n, (dmg - real) / this.power(ev) * this.mehr('stummel', 1, G.sprungPlus), false); }
    }
    return real;
  }
  strike(kind: StepKind, by: Source, actor: Step['actor'], parent: number, on: { e: EnemyState; dmg: number }[], mods: CardId[] = [], krit = false): void {
    const ev = this.ev(kind, by, actor, parent); ev.step.mods = mods; if (krit) ev.step.krit = true;
    for (const { e, dmg } of on) {
      if (e.hp <= 0) continue;
      e.hits++; this.totalHits++;
      if (e.hp > 0) ev.hits.push(e.uid);
      this.hurt(ev, e, dmg, true);
    }
    if (ev.step.hits.length) this.push(ev);
  }
  /** Ein eigener Schlag ins Leere. Er steht nur im Verlauf und löst nichts aus. */
  private fehlschlag(wer: 'main' | TroopId): boolean {
    if (!this.chef?.daneben?.(wer)) return false; const { step } = this.ev(wer === 'priesterin' ? 'blitz' : wer === 'egel' || wer === 'wolf' ? 'biss' : wer === 'kraehe' ? 'gift' : 'schlag', wer, wer, -1); step.daneben = true; this.steps.push(step); return true;
  }
  /** Ein Axthieb. Nur by = 'main' ist ein eigener Schlag, alles andere kommt aus einer Kette. */
  private mainStrike(by: Source, parent: number, focus?: EnemyState | null, mult = 1): void {
    const ts = this.targets(); if (!ts.length || by === 'main' && this.fehlschlag('main')) return;
    const a = focus && focus.hp > 0 && !focus.safe ? focus : this.chef?.ziel?.('main', ts) ?? ts[0]!;
    const near = ts.filter(e => e !== a).sort((x, y) => Math.abs(x.slot - a.slot) - Math.abs(y.slot - a.slot));
    let d = B.mainDmg + this.axt + (this.has('schleif') ? this.w('schleif', B.schleif) : 0); const mods: CardId[] = [];
    if (by === 'main') this.swings++; const gewogen = by === 'main' && this.gewogen; if (gewogen) { this.gewogen = false; mult *= ENEMIES.waeger.wiegt!; }
    const all = by === 'main' && this.has('wirbel') && this.swings % this.ab('wirbel', 4) === 0, chance = this.critChance(), blei = this.traegt('blei');
    if (all) mods.push('wirbel');
    // Donnergroll sammelt, bis er voll ist. Dann steckt alles in einem einzigen Hieb.
    const voll = this.charge >= B.grollCap; if (voll) { d += this.w('groll', B.grollHieb); this.charge = 0; mods.push('groll'); }
    if (this.has('schwer') && this.shield > 0) { d += this.shield * this.w('schwer', B.schwer); mods.push('schwer'); }
    // Kehrseite und Doppelt oder nichts: Die Münze entscheidet, wie hart er trifft.
    if (this.muenze === 'zahl' && this.has('kehrseite')) mods.push('kehrseite');
    const wurf: Muenze | undefined = this.has('doppeltnichts') && ++this.hiebe % B.muenze.wurf === 0 ? this.rng.chance(this.has('gezinkt') ? this.w('gezinkt', B.muenze.gezinkt) : B.glueck.kopf) ? 'kopf' : 'zahl' : undefined;
    if (wurf) { mods.push('doppeltnichts'); if (wurf === 'kopf') this.verdoppelt = true; }
    const ritz = this.geritzt.get(a.uid) ?? 0, nagel = this.traegt('nagel') && ritz < this.mehr('nagel', G.hiebe, G.hiebePlus), krit = all || (chance > 0 && this.rng.chance(chance)) || nagel || wurf === 'kopf'; this.geritzt.set(a.uid, ritz + 1);
    // Scharfes Auge: Jeder dritte kritische Treffer in Folge geht durch alle.
    this.serie = krit ? this.serie + 1 : 0; const reihe = krit && this.has('auge') && this.serie % B.serieAb === 0; if (reihe) d *= B.serieMal;
    d *= mult * (krit ? this.has('scharfrichter') ? this.w('scharfrichter', B.kritScharf) : B.krit : 1) * (krit && this.muenze === 'kopf' && this.has('gezinkt') ? B.muenze.wucht : 1) * (this.traegt('maske') ? RB.maske : 1);
    const wide = this.has('schwung'), share = all || blei || reihe ? near.map(() => 1) : wide ? [1, this.besser.has('schwung') ? 1 : B.cleave] : [B.cleave];
    this.strike('schlag', by, 'main', parent, [{ e: a, dmg: d }, ...near.slice(0, share.length).map((e, k) => ({ e, dmg: d * share[k]! }))], mods, krit); const g = this.queue.at(-1); if (g?.step.by === by && g.step.kind === 'schlag') { if (wurf) g.step.wurf = wurf; if (gewogen) g.step.gewogen = true; if (voll) { g.step.zuend = 'groll'; if (a.hp > 0 && !this.starr.has(a.uid)) { this.starr.add(a.uid); a.next = Math.max(a.next, this.t) + ENEMIES[a.id].every * B.grollStarr / (this.kraft.eile ?? 1); } } else if (reihe) g.step.zuend = 'serie'; if (this.has('auge')) g.step.serie = this.serie; } if (nagel && g?.step.by === by) this.wirkt(g, 'nagel'); if (by === 'main' && g?.step.by === by) { if (this.quelle) this.wirkt(g, 'lockt'); if (this.swings <= this.wahrheit) this.wirkt(g, 'zeigt'); }
  }
  private bolt(by: Source, actor: Step['actor'], parent: number, on: EnemyState[], dmg: number): void {
    const ev = this.ev('blitz', by, actor, parent);
    for (const e of on) {
      if (e.hp <= 0 || e.safe) continue;
      ev.bolts.push(e.uid); const stark = this.traegt('gabel') && ++this.blitze % this.mehr('gabel', RB.blitz, G.blitzPlus) === 0; if (stark) this.wirkt(ev, 'gabel');
      this.hurt(ev, e, dmg * (stark ? RB.blitzMal : 1) * (ENEMIES[e.id].boltRes ?? 1), false);
    }
    if (this.has('sturmauge') && ev.bolts.length) {
      const from = this.enemy(ev.bolts[0]!), next = this.targets().filter(e => !on.includes(e)).sort((a, b) => +(b.bleed > 0) - +(a.bleed > 0) || Math.abs(a.slot - from.slot) - Math.abs(b.slot - from.slot))[0] ?? (from.hp > 0 ? from : undefined);
      if (next) { ev.step.mods.push('sturmauge'); if (next !== from) ev.bolts.push(next.uid); this.hurt(ev, next, dmg * this.w('sturmauge', B.sturmauge) * (ENEMIES[next.id].boltRes ?? 1), false); }
    }
    if (ev.step.hits.length) this.push(ev);
  }
  private bleed(kind: StepKind, by: Source, actor: Step['actor'], parent: number, on: { e: EnemyState; n: number }[]): void {
    const ev = this.ev(kind, by, actor, parent);
    for (const { e, n } of on) {
      if (e.hp <= 0 || e.safe) continue;
      const deep = this.has('adern') && e.bleed > 0;
      if (deep && !ev.step.mods.includes('adern')) ev.step.mods.push('adern');
      e.bleed = this.has('adern') ? e.bleed + n + (deep ? this.w('adern', 1) : 0) : Math.max(e.bleed, Math.min(this.traegt('fingerhut') ? this.mehr('fingerhut', RB.blutung, G.blutungPlus) : B.bleedCap, e.bleed + n)); if (e.bleed > B.bleedCap) this.wirkt(ev, 'fingerhut');
      ev.bleeds.push(e.uid);
      ev.step.hits.push(this.stand(e, 0));
    }
    if (ev.bleeds.length) this.push(ev);
  }
  private heal(by: Source, parent: number, n: number): void {
    if (this.wolf && by !== 'zweites') return; // Als Wolf heilt sie sich nicht.
    const siegel = by === 'zweites' ? 0 : this.alive().filter(e => ENEMIES[e.id].klebt).length; n = Math.max(1, Math.round(n * (1 - Math.min(B.tinte.versiegelt, siegel * ENEMIES.siegelkaefer.klebt!))));
    const ev = this.ev('heilung', by, 'main', parent), real = Math.min(n, this.maxHp - this.hp);
    this.hp += real; ev.heal = n; ev.over = n - real; ev.step.amount = n; if (siegel) ev.step.siegel = siegel; this.push(ev);
  }
  shieldCap(): number { return B.shieldCap * (this.has('bollwerk') ? this.w('bollwerk', 2) : 1); }
  private gainShield(by: Source, actor: Step['actor'], parent: number, n: number): void {
    if (this.traegt('maske')) return;
    const ev = this.ev('schild', by, actor, parent), k = this.has('bollwerk') ? this.w('bollwerk', 2) : 1; n = Math.max(1, Math.round(n * k)); if (k > 1) ev.step.mods.push('bollwerk');
    this.shield = Math.min(this.shieldCap(), this.shield + n); this.hoch = Math.max(this.hoch, this.shield); ev.shield = n; ev.step.amount = n; this.push(ev);
  }
  private tick(): void {
    const ev = this.ev('takt', 'takt', null, -1);
    for (const e of this.alive()) if (e.bleed > 0) {
      const d = e.bleed * B.bleedDmg * (ENEMIES[e.id].bleedRes ?? 1);
      ev.bleedDmg += this.hurt(ev, e, d, false);
    }
    if (ev.step.hits.length) this.push(ev);
  }
  private call(): void {
    const free = [0, 1, 2, 3, 4].filter(s => !this.alive().some(e => e.slot === s)), rats = this.alive().filter(e => e.id === 'ratte').length;
    const g = this.alive().find(e => e.id === 'gloeckner' || e.id === 'irrlichtG');
    this.nextCall = this.t + (g?.id === 'irrlichtG' ? 7 : 7.5);
    if (!g || rats >= 2 || !free.length) return;
    const ev = this.ev('ruf', 'gegner', g.uid, -1);
    const e = this.spawn('ratte', free[0]!, B.rufRatte); ev.step.spawned = [{ ...e }]; this.push(ev);
  }

  /** Ein Gefährte handelt. `mit`: Er kommt zu deinem Schlag, dann kann er auch danebenschlagen. */
  private troopAct(id: TroopId, parent: number, focus: EnemyState | null, mit = false): void {
    const ts = this.targets(), z = focus ?? this.chef?.ziel?.(id, ts), e = z ?? ts[0]; if (!e || mit && this.fehlschlag(id)) return;
    if (id === 'egel') {
      this.strike('biss', 'egel', 'egel', parent, [{ e, dmg: B.egel }]);
      if (e.hp > 0) this.bleed('blutung', 'egel', null, this.steps.length - 1, [{ e, n: 1 }]);
    } else if (id === 'priesterin') this.bolt('priesterin', 'priesterin', parent, [e], B.priestBolt);
    else if (id === 'knecht') this.strike('schlag', 'knecht', 'knecht', parent, [{ e, dmg: B.knecht }]);
    else if (id === 'wolf') this.strike('biss', 'wolf', 'wolf', parent, [{ e, dmg: B.wolf }]);
    else if (id === 'irrlicht') this.repeat(parent);
    else if (id === 'kraehe') this.poison('kraehe', 'kraehe', parent, [{ e, n: B.kraehe }]);
    else if (id === 'ranke') this.strike('schlag', 'ranke', 'ranke', parent, [{ e, dmg: B.ranke }]);
    else if (id === 'reh' || id === 'falada' || id === 'zinn') this.strike('schlag', id, id, parent, [{ e, dmg: B[id] }]);
    else if (id === 'schwan') { this.strike('schlag', id, id, parent, [{ e, dmg: B.schwan }]); this.gainShield(id, null, this.steps.length - 1, B.schwanSchild); }
    else if (id === 'maeher') { this.strike('schlag', id, id, parent, ts.map(q => ({ e: q, dmg: B.maeher }))); this.bleed('blutung', id, null, this.steps.length - 1, ts.slice(0, 2).map(q => ({ e: q, n: 1 }))); }
    else if (id === 'knochen') {
      this.strike('schlag', 'knochen', 'knochen', parent, [{ e, dmg: B.knochen }]);
      if (e.hp > 0) this.ignite('knochen', null, this.steps.length - 1, [{ e, n: B.knochenGlut }]);
    }
  }
  /** Das Irrlicht wiederholt die letzte Karte auf den vordersten Gegner. */
  private repeat(parent: number): void { const c = this.lastCard ?? this.cards[0]; if (c) this.zuenden(c, parent, 'irrlicht'); }
  /** Löst den Effekt einer Karte ohne ihre Bedingung aus, als sie selbst oder als Irrlicht. */
  zuenden(c: CardId, parent: number, wer: CardId | 'irrlicht' = c): void {
    const ts = this.targets(), e = ts[0]; if (!e) return;
    const by: Source = wer, me = wer === 'irrlicht' ? wer : null, last = c;
    if (c === 'klinge' || c === 'wunde' || c === 'adern' || c === 'ansteckung') this.bleed('blutung', by, me, parent, ts.slice(0, 2).map(q => ({ e: q, n: 1 })));
    else if (c === 'gewitter' || c === 'funke' || c === 'funkenpanzer' || c === 'groll') this.bolt(by, me, parent, [e], B.boltDmg);
    else if (c === 'himmel') this.bolt(by, me, parent, ts.some(q => q.bleed) ? ts.filter(q => q.bleed) : [e], B.himmel);
    else if (c === 'henker') { const q = ts.slice().sort((a, b) => b.bleed - a.bleed)[0]!; if (q.bleed) this.burst(by, parent, q); else this.bolt(by, me, parent, [e], B.boltDmg); }
    else if (c === 'durst' || c === 'ernte') this.heal(by, parent, B.ernte);
    else if (c === 'haut' || c === 'ueberfluss' || c === 'schwer') this.gainShield(by, me, parent, B.haut);
    else if (c === 'scherben') this.shards(by, parent);
    else if (CARDS[c].farbe === 'feuer') this.ignite(by, me, parent, [{ e, n: B.hitze }]);
    else if (CARDS[c].makes.includes('gift')) this.poison(by, me, parent, [{ e, n: B.giftklinge }]);
    else if (c === 'donnerauge' || c === 'himmelszorn' || c === 'sturmauge') this.bolt(by, me, parent, [e], B.boltDmg);
    else if (c === 'schnitt') this.bleed('blutung', by, me, parent, [{ e, n: 1 }]);
    else if (CARDS[c].eigen && CARDS[c].farbe === 'blutung') this.bleed('blutung', by, me, parent, ts.slice(0, 2).map(q => ({ e: q, n: 1 })));
    else if (CARDS[c].eigen && CARDS[c].farbe === 'blitz') this.bolt(by, me, parent, [e], B.boltDmg);
    else if (CARDS[c].eigen && CARDS[c].farbe === 'schild') this.gainShield(by, me, parent, B.haut);
    else if (c === 'zweites' || c === 'zehren') this.heal(by, parent, B.ernte);
    else this.mainStrike(by, parent);
    this.lastCard = last;
  }
  /** Eine Blutung platzt, je mehr Stapel, desto stärker je Stapel. Die Hälfte bleibt stehen, davon leben die anderen Karten. */
  private burst(by: Source, parent: number, e: EnemyState): void {
    const ev = this.ev('platzen', by, by === 'irrlicht' ? 'irrlicht' : null, parent), d = e.bleed * (by === 'kochblut' ? this.w('kochblut', B.burstPerStack) : B.burstPerStack) * (1 + B.burstMehr * e.bleed) * (ENEMIES[e.id].bleedRes ?? 1);
    if (by === 'henker' && e.bleed >= B.urteil) ev.step.zuend = 'henker'; e.bleed = Math.floor(e.bleed / 2); ev.bleedDmg = this.hurt(ev, e, d, false); this.push(ev);
  }
  private poison(by: Source, actor: Step['actor'], parent: number, on: { e: EnemyState; n: number }[]): void {
    const ev = this.ev('gift', by, actor, parent);
    for (const { e, n } of on) {
      if (e.hp <= 0 || e.safe) continue;
      e.gift = Math.min(B.giftCap, e.gift + n); ev.gifts.push(e.uid);
      ev.step.hits.push(this.stand(e, 0));
    }
    if (ev.gifts.length) this.push(ev);
  }
  /** Gift schadet. Beim normalen Takt verfliegt danach ein Stapel, beim Giftgewitter nicht. */
  private giftTick(by: Source, parent: number, on: EnemyState[], fade: boolean): void {
    const ev = this.ev('gifttakt', by, null, parent);
    for (const e of on) if (e.hp > 0 && e.gift > 0) {
      const d = e.gift * B.giftDmg * (this.has('pestbeule') ? this.w('pestbeule', B.pest) : 1) * (by === 'giftblitz' ? this.w('giftblitz', 1) : 1) * (ENEMIES[e.id].giftRes ?? 1), krit = this.traegt('giftkrit') && this.rng.chance(this.mehr('giftkrit', G.giftkrit, G.giftkritPlus)); if (fade) e.gift--;
      ev.giftDmg += this.hurt(ev, e, krit ? d * 2 : d, false); if (krit) { this.wirkt(ev, 'giftkrit'); ev.step.hits.find(h => h.uid === e.uid)!.krit = true; }
    }
    if (ev.step.hits.length) this.push(ev);
  }
  private ignite(by: Source, actor: Step['actor'], parent: number, on: { e: EnemyState; n: number }[]): void {
    const ev = this.ev('feuer', by, actor, parent);
    for (const { e, n } of on) {
      if (e.hp <= 0 || e.safe) continue;
      if (!e.brand) e.zunder = this.has('lunte') ? 1 : B.lunte;
      e.brand = Math.min(B.brandCap, e.brand + n); ev.fires.push(e.uid);
      ev.step.hits.push(this.stand(e, 0));
    }
    if (ev.fires.length) this.push(ev);
  }
  /** Alles, was brennt, brennt einen Takt weiter. Ist die Lunte ab, folgt der Feuerstoß. */
  private fireTick(): void {
    const ev = this.ev('feuertakt', 'feuertakt', null, -1), burning = this.alive().filter(e => e.brand > 0);
    for (const e of burning) { e.zunder--; this.hurt(ev, e, e.brand * B.brandDmg * this.hell() * (ENEMIES[e.id].fireRes ?? 1), false); }
    this.push(ev);
    for (const e of burning) if (e.hp > 0 && e.zunder <= 0) this.blast(ev.step.i, e);
  }
  private blast(parent: number, e: EnemyState): void {
    const ev = this.ev('feuerstoss', 'feuerstoss', e.uid, parent), d = e.brand * B.feuerstoss * this.hell() * (this.has('lunte') ? this.w('lunte', B.kurz) : 1); if (e.brand >= B.brandGross) ev.step.zuend = 'brand'; e.brand = 0; e.zunder = 0;
    const near = this.targets().filter(q => q !== e).sort((a, b) => Math.abs(a.slot - e.slot) - Math.abs(b.slot - e.slot)).slice(0, 2);
    for (const q of [e, ...near]) { ev.blasts.push(q.uid); this.hurt(ev, q, d * (q === e || this.traegt('zunder') ? 1 : B.stossNachbar) * (ENEMIES[q.id].fireRes ?? 1), false); }
    this.push(ev);
  }
  private plague(parent: number, e: EnemyState): void {
    const n = Math.ceil(e.gift / 2), ev = this.ev('seuche', 'pestbombe', e.uid, parent); ev.step.zuend = 'pest'; e.gift -= n;
    for (const q of this.targets()) this.hurt(ev, q, n * this.w('pestbombe', B.pestbombe) * (ENEMIES[q.id].giftRes ?? 1), false);
    if (ev.step.hits.length) this.push(ev);
  }
  private kann(x: TroopState): boolean { return !x.gelockt && (TROOPS[x.id].every > 0 || x.id === 'ranke'); }
  /** Irgendeine Truppe, die angreifen kann, möglichst nicht dieselbe. */
  private anyTroop(not: Source | null): TroopId | null {
    const c = this.troops.filter(x => this.kann(x)), o = c.filter(x => x.id !== not), l = o.length ? o : c;
    return l.length ? this.rng.pick(l).id : null;
  }
  /** `wucht`: wie groß der zerbrochene Schild war. */
  private shards(by: Source, parent: number, wucht = 0): void {
    const ev = this.ev('scherben', by, by === 'irrlicht' ? 'irrlicht' : 'main', parent); if (wucht >= B.schildGross) ev.step.zuend = 'schild';
    for (const e of this.targets()) this.hurt(ev, e, this.w('scherben', B.scherben + B.scherbenJe * wucht), false);
    if (ev.step.hits.length) this.push(ev);
  }
  // ---------- Spiegelkönigin ----------
  get offen(): boolean { return this.nextMirror < Infinity; }
  private queen(): EnemyState | undefined { return this.alive().find(e => e.id === 'koenigin'); }
  /** Nach einer langen Kette bekommt der Spiegel Risse. Beim letzten zerspringt er, und die Scherben treffen alle Gegner. */
  private crack(): boolean {
    const q = this.queen(), n = Math.floor(this.steps.filter(s => s.by !== 'gegner').length / B.spiegel.kette); if (!q || this.offen || !n || this.hp <= 0) return false;
    this.risse = Math.min(B.spiegel.risse, this.risse + Math.min(2, n));
    const ev = this.ev('riss', 'gegner', q.uid, this.steps.length - 1); ev.step.risse = this.risse; this.push(ev); if (this.risse < B.spiegel.risse) return false;
    this.nextMirror = this.t + B.spiegel.offen; q.next = this.nextMirror + 1.4;
    const b = this.ev('bruch', 'gegner', q.uid, ev.step.i); b.step.risse = this.risse;
    for (const e of this.targets()) this.hurt(b, e, B.spiegel.scherben, false);
    this.push(b); return true;
  }
  /** Der Spiegel setzt sich wieder zusammen, und sie wird wütender. Ein Platz frei? Dann rollt ein Apfel herein. */
  private mend(): void {
    this.nextMirror = Infinity; this.risse = 0; const q = this.queen(); if (!q) return; q.dmg *= B.spiegel.zorn;
    const ev = this.ev('spiegel', 'gegner', q.uid, -1), frei = [0, 1, 2, 3].filter(s => !this.alive().some(e => e.slot === s)); ev.step.risse = 0;
    if (frei.length > 1) ev.step.spawned = [{ ...this.spawn('apfel', frei[0]!, .8) }];
    this.push(ev);
  }
  /** Sie benutzt deine letzte Karte: Heilung heilt sie, Schild flickt einen Riss, alles andere trifft dich. */
  private reflect(q: EnemyState): void {
    const c = this.lastCard, art = c ? CARDS[c].farbe : null;
    if (c && (art === 'heilung' && q.hp < q.maxHp || art === 'schild' && this.risse > 0)) {
      const ev = this.ev('zurueck', 'gegner', q.uid, -1); ev.step.spiegelt = c;
      if (art === 'schild') this.risse--; else { const n = Math.min(q.maxHp - q.hp, Math.round(q.maxHp * B.spiegel.heilt)); q.hp += n; ev.step.amount = n; }
      ev.step.risse = this.risse; ev.step.hits.push({ uid: q.uid, dmg: 0, hp: q.hp, bleed: q.bleed, gift: q.gift, brand: q.brand, zunder: q.zunder, dead: false }); this.push(ev); return;
    }
    this.attack(q, c ?? undefined);
  }
  // ---------- Rattenfänger ----------
  gelockt(): TroopState | undefined { return this.troops.find(x => x.gelockt); }
  private faenger(): EnemyState | undefined { return this.alive().find(e => e.id === 'faenger'); }
  /** Er spielt: Eine Truppe läuft zu ihm über, bis das Lied bricht oder verklingt. Folgt ihm keine, kommen Ratten. */
  private spiele(): void {
    const f = this.faenger(); this.nextLied = this.t + B.lied.pause; if (!f) { this.nextLied = Infinity; return; }
    f.dmg *= B.lied.zorn; f.next = Math.max(f.next, this.t + 2); const ev = this.ev('lied', 'gegner', f.uid, -1), da = this.troops.filter(x => !x.gelockt);
    if (da.length) { const x = this.rng.pick(da); x.gelockt = true; x.next = this.t + 1.3; this.liedEnde = this.t + B.lied.dauer; this.nextLied = Infinity; ev.step.gelockt = x.id; this.toene = ev.step.toene = B.lied.toene; }
    else { const frei = [0, 1, 2, 3].filter(s => !this.alive().some(e => e.slot === s)); if (!frei.length) return; ev.step.spawned = frei.slice(0, 2).map(s => ({ ...this.spawn('pfeifratte', s, .7) })); }
    this.push(ev);
  }
  private verklingen(kind: 'befreit' | 'verklungen', parent: number): void {
    const x = this.gelockt(), f = this.faenger(); this.liedEnde = Infinity; if (!x) return; x.gelockt = false; x.next = this.t + (TROOPS[x.id].every ? 1.2 : Infinity); this.nextLied = this.t + B.lied.pause; if (!f) return;
    const ev = this.ev(kind, 'gegner', f.uid, parent); ev.step.gelockt = x.id; if (kind === 'befreit') { this.benommen = this.t + B.lied.benommen; f.next = Math.max(f.next, this.benommen); } this.push(ev);
  }
  /** Je `kette` eigene Glieder einer Kette verstummt ein Ton, höchstens zwei je Kette. Beim letzten ist die Truppe frei. */
  private brechen(own: Step[]): void {
    const x = this.gelockt(), f = this.faenger(), n = Math.min(2, Math.floor(own.filter(s => s.by !== 'gegner').length / B.lied.kette)); if (!x || !f || !n || this.hp <= 0) return;
    this.toene = Math.max(0, this.toene - n); const ev = this.ev('ton', 'gegner', f.uid, this.steps.length - 1); ev.step.toene = this.toene; ev.step.gelockt = x.id; this.push(ev);
    if (!this.toene) this.verklingen('befreit', ev.step.i);
  }
  /** Die verführte Truppe greift dich an. Was dich trifft, zählt wie ein Treffer vom Rattenfänger. */
  private verrat(x: TroopState): void { const f = this.faenger(); if (f) this.attack({ ...f, dmg: B.lied.verrat * this.kraft.dmg }, undefined, x.id); }
  attack(e: EnemyState, spiegelt?: CardId, verrat?: TroopId): void {
    const ev = this.ev('angriff', 'gegner', verrat ?? e.uid, -1); if (verrat) ev.step.gelockt = verrat; const living = this.troops.filter(x => !x.gelockt); if (spiegelt) ev.step.spiegelt = spiegelt;
    const D = ENEMIES[e.id], aas = D.aas ?? 0, nurDich = !!(aas || D.kerbt || D.zielt), mut = !!e.mut && !verrat, dmg = Math.max(1, Math.round(e.dmg * (e.gewogen ? D.wiegt! : 1) * (mut ? 1 + ENEMIES.herold.horn! : 1) * (1 + (D.kerbt ?? 0) * (e.kerbe ?? 0)) * (1 + aas * (1 - Math.max(0, this.hp) / this.maxHp)) * this.rng.range(.85, 1.15) * (this.wolf && this.has('wolfsstunde') ? 1 + B.pelz.weh : 1))), fell = this.has('fell') ? Math.max(1, dmg - this.w('fell', B.fell)) : dmg, grenze = this.traegt('standhaft') ? Math.max(1, Math.round(this.maxHp * this.mehr('standhaft', G.standhaft, G.standhaftPlus))) : Infinity, own = Math.min(fell, grenze);
    if (e.gewogen) { e.gewogen = false; ev.step.gewogen = true; } if (mut) { e.mut = false; ev.step.mut = true; } if (D.kerbt) ev.step.kerbe = e.kerbe = Math.min(B.tinte.kerben, (e.kerbe ?? 0) + 1);
    if (D.zielt) { ev.step.schuss = true; const x = this.troops.find(q => q.id === e.wen && !q.gelockt); delete e.wen; if (x) { x.gelockt = true; x.next = Infinity; x.zurueck = this.t + B.tinte.weg; ev.step.wen = x.id; } }
    // Das Reh lockt Angriffe auf sich und weicht jedem aus, auch dem, der ihm ohnehin galt.
    const reh = verrat ? undefined : this.troop('reh'); const flink = () => { this.wirkt(ev, 'lockt'); ev.step.troop = { id: 'reh', dmg: 0 }; ev.step.amount = 0; this.push(ev); };
    if (reh && !D.zielt && this.rng.chance(this.mehr('lockt', G.lockt, G.locktPlus))) { flink(); return; }
    if (!verrat && !nurDich && living.length && this.rng.chance(B.troopTarget)) {
      const x = this.rng.pick(living); if (x === reh) { flink(); return; } ev.step.troop = { id: x.id, dmg }; ev.step.amount = dmg; this.push(ev);
      // Der Knochenritter fällt auseinander, setzt sich zusammen und steckt dabei den Angreifer an.
      const z = x.id === 'knochen' && this.enemies.find(q => q.uid === e.uid && q.hp > 0 && !q.safe); if (z) { this.wirkt(ev, 'gebein'); this.ignite('knochen', null, ev.step.i, [{ e: z, n: this.mehr('gebein', G.gebein, G.gebeinPlus) }]); } return;
    }
    this.onMainCount++;
    // Großes Maul: Die Kröte schluckt den Angriff und spuckt ihn zurück. Er zählt trotzdem als Treffer gegen dich.
    if (this.schluckt > 0 && this.troop('kroete')) {
      this.schluckt--; ev.step.troop = { id: 'kroete', dmg: 0 }; ev.step.onMain = { dmg: 0, blocked: 0, broke: false, guarded: true }; ev.step.amount = dmg; ev.mainHitBy = e.uid; this.push(ev);
      const z = this.enemies.find(q => q.uid === e.uid && q.hp > 0 && !q.safe) ?? this.targets()[0]; if (z) { const s = this.ev('strahl', 'kroete', 'kroete', ev.step.i); this.hurt(s, z, dmg * G.spuckt, false); this.push(s); } return;
    }
    if (this.traegt('puppe') && this.puppe++ < this.mehr('puppe', RB.puppe, G.abfangPlus)) { this.wirkt(ev, 'puppe'); const k = this.troop('kroete'); if (k) ev.step.troop = { id: 'kroete', dmg: 0 }; ev.step.onMain = { dmg: 0, blocked: k ? 0 : own, broke: false, guarded: !!k }; } else {
      if (own < fell) this.wirkt(ev, 'standhaft'); const had = this.shield, blocked = Math.min(this.shield, own); this.shield -= blocked; this.hp -= own - blocked;
      ev.broke = had > 0 && this.shield === 0; ev.step.onMain = { dmg: own - blocked, blocked, broke: ev.broke, guarded: false }; if (D.wiegt) e.er = (e.er ?? 0) + (own - blocked) / this.maxHp;
      if (this.hp <= 0 && this.has('zweites') && !this.revived) { this.revived = true; this.hp = 1; ev.step.amount = own; this.push(ev); this.heal('zweites', ev.step.i, this.maxHp * this.w('zweites', B.zweites)); return; }
      if (this.hp <= 0) this.killer = ENEMIES[e.id].name;
    }
    ev.step.amount = dmg; ev.mainHitBy = e.uid; this.push(ev);
    const ab = ev.step.onMain!.blocked; if (ab > 0 && this.hp > 0 && this.troop('schwan')) { const z = this.enemies.find(q => q.uid === e.uid && q.hp > 0 && !q.safe) ?? this.targets()[0]; if (z) { const s = this.ev('strahl', 'schwan', 'schwan', ev.step.i); this.hurt(s, z, ab * this.mehr('fluegel', G.fluegel, G.fluegelPlus), false); this.push(s); } }
  }

  // ---------- Kettenreaktionen ----------
  /** Einmal je Anstoß und Gegner (bzw. je Anstoß, wenn es den Main betrifft). Der Nachhall erlaubt zweimal. */
  /** Ist die Kette voll, darf nichts mehr auslösen. */
  private free(k: Source, uid: number): boolean { return this.steps.length < B.maxReactions && (this.used.get(`${k}:${uid}`) ?? 0) < this.oft(k); }
  /** Wie oft darf ein Glied je Kette auslösen? Bleibt immer endlich. */
  private oft(k: Source): number { return 1 + (this.straehne && k in CARDS ? this.w('straehne', 1) : 0) + (this.has('nachhall') ? this.w('nachhall', 1) : 0) + (this.traegt('herz') ? 1 : 0) + (this.traegt('spiegel') && this.ketten < this.mehr('spiegel', G.ketten, G.kettenPlus) ? 1 : 0) + (k === 'leitwolf' && this.besser.has('leitwolf') ? 1 : 0); }
  /** Beim wievielten Mal löst die Karte aus? */
  private ab(c: CardId, n: number): number { return this.besser.has(c) ? PLUS[c].mal : n; }
  private use(k: Source, uid: number): void { const key = `${k}:${uid}`; this.used.set(key, (this.used.get(key) ?? 0) + 1); }
  private once(k: Source, uid = 0): boolean { if (!this.free(k, uid)) return false; this.use(k, uid); return true; }
  private fresh(k: Source, uids: number[]): EnemyState[] {
    return [...new Set(uids)].map(u => this.enemy(u)).filter(e => e.hp > 0 && !e.safe && this.free(k, e.uid));
  }
  private mark(k: Source, es: EnemyState[]): EnemyState[] { for (const e of es) this.use(k, e.uid); return es; }

  // ---------- Große Momente der Gefährten ----------
  /** Wie oft jeder Gefährte seinen großen Moment hatte. */ momente: Partial<Record<TroopId, number>> = {};
  private schluckt = 0; /** Verwunschene Quelle: so viele schnelle Schläge noch. */ private quelle = 0; /** Die Wahrheit: gilt bis zu diesem eigenen Schlag. */ private wahrheit = -1; private letzteKarten: CardId[] = [];
  private voll(x: TroopState): number { return Math.max(1, Math.round(GEFAEHRTEN[x.id].aktiv.voll * (this.traegt('augen') ? 2 : 1) * (x.aktiv ? G.schneller : 1) / (this.has('trommel') ? this.w('trommel', B.trommel) : 1))); }
  /** Was dieses Glied auflädt. Gegnerische Glieder laden nur die Kröte. */
  private laden(ev: Ev): void {
    const s = ev.step; if (s.kind === 'gross' || s.kind === 'chef') return;
    for (const x of this.troops) if (!x.gelockt && !(x.id === 'kroete' && this.schluckt)) {
      const n = x.id === 'egel' ? ev.bleeds.length : x.id === 'priesterin' ? ev.bolts.length : x.id === 'knecht' ? +(s.kind === 'schlag' && s.actor === 'main') : x.id === 'kroete' ? +(ev.mainHitBy !== null)
        : x.id === 'kraehe' ? ev.gifts.length : x.id === 'knochen' ? ev.fires.length + ev.blasts.length : x.id === 'ranke' ? +(ev.mainHitBy !== null) + +(ev.heal > 0)
        : x.id === 'schwan' ? +(ev.shield > 0) + +((s.onMain?.blocked ?? 0) > 0) : x.id === 'reh' ? +(s.kind === 'schlag' && s.actor === 'main') + +(s.troop?.id === 'reh')
        : x.id === 'falada' ? +(s.by !== 'gegner' && s.i >= 2) : x.id === 'zinn' ? s.kind === 'schlag' && s.actor === 'main' ? s.krit ? 2 : 1 : 0
        : x.id === 'maeher' ? +(ev.bleeds.length > 0) + +(ev.hits.length > 1) + 2 * (ev.deaths.length + ev.kerben.length)
        : x.id === 'wolf' ? +(s.by in TROOPS && s.actor === s.by || s.by === 'toter' || s.by === 'massengrab') : +(s.by !== 'gegner'), voll = this.voll(x);
      if (n && x.ladung < voll) { x.ladung = Math.min(voll, x.ladung + n); (s.ladung ??= {})[x.id] = x.ladung / voll; }
    }
  }
  /** Am Ende einer Kette: Der erste volle Gefährte hat seinen großen Moment. Höchstens einer je Kette, die anderen warten. */
  private moment(): boolean {
    const karten = [...new Set(this.steps.map(s => s.by).filter((b): b is CardId => b in CARDS))]; if (karten.length) this.letzteKarten = karten;
    const ts = this.targets(); if (!ts.length || this.steps.length >= B.maxReactions - 1) return false;
    const x = this.troops.find(q => !q.gelockt && q.ladung >= this.voll(q) && (q.id !== 'egel' || ts.some(e => e.bleed > 0)) && (q.id !== 'irrlicht' || this.letzteKarten.length > 0) && (q.id !== 'wolf' || this.troops.some(t => !t.gelockt))); if (!x) return false;
    const n = this.steps.length, ev = this.ev('gross', x.id, x.id, n - 1); x.ladung = 0; this.momente[x.id] = (this.momente[x.id] ?? 0) + 1; ev.step.ladung = { [x.id]: 0 };
    if (x.id === 'egel') {
      let summe = 0; for (const e of ts.filter(q => q.bleed > 0)) { const d = e.bleed * G.platzt * (ENEMIES[e.id].bleedRes ?? 1); e.bleed = 0; summe += this.hurt(ev, e, d, false); }
      this.push(ev); this.heal('egel', ev.step.i, summe * G.heilt); return true;
    }
    if (x.id === 'priesterin') { const d = Math.min(G.hoechst, Math.max(G.mind, n)) * G.gewitter / Math.sqrt(ts.length); for (const e of ts) { ev.bolts.push(e.uid); this.hurt(ev, e, d * (ENEMIES[e.id].boltRes ?? 1), false); } }
    if (x.id === 'knecht') { const e = ts.slice().sort((a, b) => a.hp - b.hp)[0]!, gross = e.id in BOSSE || e.id === 'ofen'; ev.hits.push(e.uid); this.hurt(ev, e, gross ? G.kopf : e.hp, false); }
    if (x.id === 'kroete') this.schluckt = G.schluckt;
    if (x.id === 'kraehe') for (const e of ts) { e.gift = Math.min(B.giftCap, Math.max(G.schwarm, e.gift * 2)); ev.gifts.push(e.uid); ev.step.hits.push(this.stand(e, 0)); }
    if (x.id === 'reh') { this.quelle = G.quelle; this.nextMain = Math.min(this.nextMain, this.t + this.mainEvery()); }
    if (x.id === 'falada') this.wahrheit = this.swings + G.schlaege;
    if (x.id === 'schwan' || x.id === 'zinn') { if (x.id === 'zinn') ev.step.krit = true; for (const e of ts) { ev.hits.push(e.uid); this.hurt(ev, e, (x.id === 'zinn' ? G.schuss : G.schwinge) / Math.sqrt(ts.length), false); } }
    if (x.id === 'maeher') for (const e of ts) { const d = G.ernte / Math.sqrt(ts.length), boss = e.id in BOSSE || e.id === 'ofen' || e.uid === this.chefUid; ev.hits.push(e.uid); this.hurt(ev, e, !boss && e.hp - d <= e.maxHp * G.reif ? e.hp : d, false); }
    // Die Hecke hält fest: Jeder Gegner verpasst genau einen Angriff. Was ein Boss sonst noch tut, läuft weiter.
    if (x.id === 'ranke') for (const e of ts) { ev.hits.push(e.uid); this.hurt(ev, e, G.hecke, false); e.next = Math.max(e.next, this.t) + ENEMIES[e.id].every / (this.kraft.eile ?? 1); }
    if (x.id === 'knochen') for (const e of ts) { ev.hits.push(e.uid); this.hurt(ev, e, G.flamme / Math.sqrt(ts.length), false); }
    this.push(ev); const p = ev.step.i; if (x.id === 'schwan') this.gainShield('schwan', null, p, G.schwingeSchild);
    if (x.id === 'knochen') for (const e of ts) if (e.hp > 0 && e.brand > 0) this.blast(p, e);
    if (x.id === 'wolf') for (const t of this.troops) if (!t.gelockt) { if (t.id === 'kroete') this.gainShield('kroete', 'kroete', p, B.kroeteSchild); else this.troopAct(t.id, p, null); }
    if (x.id === 'irrlicht') for (const c of this.letzteKarten.slice(0, G.echo)) if (this.steps.length < B.maxReactions) this.zuenden(c, p);
    return true;
  }

  private react(ev: Ev): void {
    const p = ev.step.i; this.laden(ev); this.eigen(ev, p);
    if (ev.hits.length) {
      let from = p;
      if (this.has('klinge')) {
        const on = this.mark('klinge', this.fresh('klinge', ev.hits));
        if (on.length) { this.bleed('blutung', 'klinge', null, p, on.map(e => ({ e, n: this.w('klinge', 1) }))); from = this.steps.length - 1; }
      }
      if (this.has('giftklinge')) {
        const on = this.mark('giftklinge', this.fresh('giftklinge', ev.hits));
        if (on.length) this.poison('giftklinge', null, p, on.map(e => ({ e, n: this.w('giftklinge', B.giftklinge) })));
      }
      if (this.has('oel')) {
        const on = this.mark('oel', this.fresh('oel', ev.hits).filter(e => e.brand > 0)); if (on.length) this.ignite('oel', null, p, on.map(e => ({ e, n: this.w('oel', B.hitze) })));
      }
      if (ev.step.krit) {
        const on = this.fresh('schnitt', ev.hits);
        if (this.has('schnitt') && on.length) this.bleed('blutung', 'schnitt', null, p, this.mark('schnitt', on).map(e => ({ e, n: this.w('schnitt', 3) })));
        const z = this.fresh('donnerauge', ev.hits)[0] ?? this.targets()[0];
        if (this.has('donnerauge') && z && this.once('donnerauge')) this.bolt('donnerauge', null, p, [z], this.w('donnerauge', B.boltDmg));
      }
      if (this.has('himmel') && ev.hits.some(u => this.enemy(u).bleed > 0)) {
        const on = this.mark('himmel', this.fresh('himmel', this.targets().filter(e => e.bleed > 0).map(e => e.uid)));
        if (on.length) this.bolt('himmel', null, from, on, this.w('himmel', B.himmel));
      }
      if (this.has('henker')) for (const u of ev.hits) {
        const e = this.enemy(u);
        if (e.hp > 0 && e.bleed > 0 && e.hits >= this.ab('henker', 5) && this.once('henker', u)) { e.hits = 0; this.burst('henker', p, e); }
      }
      if (this.has('gewitter') && this.totalHits >= 3) {
        this.totalHits %= 3;
        const e = this.fresh('gewitter', ev.hits)[0] ?? this.targets()[0];
        if (e && this.once('gewitter')) this.bolt('gewitter', null, p, [e], this.w('gewitter', B.boltDmg));
      }
    }
    if (ev.hits.length && this.has('gnade')) for (const u of ev.hits) {
      const e = this.enemy(u);
      if (e.hp > 0 && e.hp <= e.maxHp * this.w('gnade', B.gnade) && this.once('gnade', u)) { const g = this.ev('gnade', 'gnade', 'main', p); this.hurt(g, e, e.hp, false); this.push(g); }
    }
    if (ev.step.by === 'main') {
      // Gefährten kommen zu deinem Schlag. Versetzt gezählt, damit nicht alle auf einmal kommen.
      this.troops.forEach((x, i) => { if (!x.gelockt && TROOPS[x.id].every && (this.swings + i) % this.troopEvery(x.id) === 0 && this.once(x.id, -7)) this.troopAct(x.id, p, null, true); });
      if (this.has('fackel') && this.swings === 1 && this.once('fackel')) this.ignite('fackel', 'main', p, this.targets().map(e => ({ e, n: this.w('fackel', B.fackel) })));
      if (this.has('brandaxt') && this.swings % 2 === 0) { const on = this.mark('brandaxt', this.fresh('brandaxt', ev.hits)); if (on.length) this.ignite('brandaxt', null, p, on.map(e => ({ e, n: this.w('brandaxt', B.hitze) }))); }
      if (this.has('klingentanz') && this.once('klingentanz')) this.mainStrike('klingentanz', p, null, this.w('klingentanz', B.tanz));
      if (this.has('doppel') && this.swings % 3 === 0 && this.once('doppel')) this.mainStrike('doppel', p, null, this.w('doppel', 1));
      if (this.has('meute') && this.swings % this.ab('meute', 3) === 0 && this.once('meute')) {
        const l = this.troops.filter(x => this.kann(x)); l.forEach((x, i) => { const n = this.steps.length; this.troopAct(x.id, p, null); if (!i && l.length > 1 && this.steps[n]) this.steps[n]!.zuend = 'meute'; });
      }
    }
    if (this.has('leitwolf') && (ev.step.by in TROOPS && ev.step.actor === ev.step.by || ev.step.by === 'toter') && ev.step.by !== 'kroete' && this.targets().length && this.once('leitwolf')) {
      const t = this.anyTroop(ev.step.by); if (t) this.troopAct(t, p, null);
    }
    if (ev.step.kind === 'takt' && this.has('blutmond')) {
      const e = this.targets().find(q => q.bleed > 0); if (e && this.once('blutmond')) this.mainStrike('blutmond', p, e, this.w('blutmond', B.blutmond));
    }
    if (ev.bleeds.length && this.has('eiter')) {
      const on = this.mark('eiter', this.fresh('eiter', ev.bleeds)); if (on.length) this.poison('eiter', null, p, on.map(e => ({ e, n: this.w('eiter', B.eiter) })));
    }
    if (ev.fires.length && this.has('stichflamme')) for (const e of this.fresh('stichflamme', ev.fires)) if (e.gift > 0 && this.once('stichflamme', e.uid)) {
      const g = this.ev('feuerstoss', 'stichflamme', e.uid, p), n = e.gift; e.gift = 0; this.hurt(g, e, n * this.w('stichflamme', B.stichflamme) * (ENEMIES[e.id].giftRes ?? 1), false); this.push(g);
    }
    if (ev.blasts.length) {
      if (this.has('kochblut')) for (const e of this.fresh('kochblut', ev.blasts)) if (e.bleed > 0 && this.once('kochblut', e.uid)) this.burst('kochblut', p, e);
      if (this.has('funkenflug')) { const on = this.mark('funkenflug', this.fresh('funkenflug', this.targets().map(e => e.uid))); if (on.length) this.ignite('funkenflug', ev.blasts[0]!, p, on.map(e => ({ e, n: this.w('funkenflug', B.hitze) }))); }
      if (this.has('phoenix') && this.once('phoenix')) { this.heal('phoenix', p, this.w('phoenix', B.phoenix)); this.mainStrike('phoenix', p, null, this.w('phoenix', 1)); }
    }
    if (ev.gifts.length && this.has('pestbombe')) {
      const e = this.fresh('pestbombe', ev.gifts).find(q => q.gift >= B.pestAb); if (e && this.once('pestbombe')) this.plague(p, e);
    }
    if (ev.bleeds.length && this.troop('knecht')) {
      const e = this.fresh('knecht', ev.bleeds).find(q => q.bleed >= 5);
      if (e && this.once('knecht')) this.troopAct('knecht', p, e);
    }
    if (ev.bolts.length) {
      if (this.troop('priesterin') && ev.step.by !== 'priesterin') {
        const on = this.mark('priesterin', this.fresh('priesterin', ev.bolts));
        if (on.length) this.bolt('priesterin', 'priesterin', p, on, B.priestBolt);
      }
      if (this.has('giftblitz')) {
        const on = this.mark('giftblitz', this.fresh('giftblitz', ev.bolts).filter(e => e.gift > 0)); if (on.length) this.giftTick('giftblitz', p, on, false);
      }
      this.boltCount += ev.bolts.length;
      if (this.has('himmelszorn') && this.boltCount >= B.zornAlle && this.targets().length && this.once('himmelszorn')) { this.boltCount = 0; const n = this.steps.length; this.bolt('himmelszorn', null, p, this.targets(), this.w('himmelszorn', B.himmelszorn)); if (this.steps[n]) this.steps[n]!.zuend = 'sturm'; }
      if (this.has('blitzbrand')) { const on = this.mark('blitzbrand', this.fresh('blitzbrand', ev.bolts)); if (on.length) this.ignite('blitzbrand', null, p, on.map(e => ({ e, n: this.w('blitzbrand', B.hitze) }))); }
      if (this.has('wunde')) {
        const on = this.mark('wunde', this.fresh('wunde', ev.bolts));
        if (on.length) this.bleed('blutung', 'wunde', null, p, on.map(e => ({ e, n: this.w('wunde', 1) })));
      }
      if (this.has('groll') && this.charge < B.grollCap && this.once('groll')) {
        const c = this.ev('ladung', 'groll', 'main', p), n = B.grollPer * ev.bolts.length;
        this.charge = Math.min(B.grollCap, this.charge + n); c.step.amount = n; this.push(c);
      }
    }
    if (ev.bleedDmg > 0 && this.has('durst') && this.once('durst')) this.heal('durst', p, ev.bleedDmg * this.w('durst', B.durst));
    if (ev.heal > 0) {
      const z = this.targets()[0];
      if (this.has('zehren') && z && this.once('zehren')) { const g = this.ev('strahl', 'zehren', 'main', p); this.hurt(g, z, Math.min(this.w('zehren', B.zehrenMax), ev.heal * this.w('zehren', B.zehren)), false); if (g.step.amount >= B.lichtGross) g.step.zuend = 'licht'; this.push(g); }
      if (ev.over > 0 && this.has('ueberfluss') && this.once('ueberfluss')) this.gainShield('ueberfluss', 'main', p, ev.over * this.w('ueberfluss', B.ueberfluss));
      if (this.troop('egel') && this.targets().length && this.once('egel')) this.troopAct('egel', p, null);
      if (ev.over > 0 && this.traegt('saft')) { this.gainShield('ranke', null, p, ev.over * this.mehr('saft', G.saft, G.saftPlus)); (this.steps.at(-1)!.passiv ??= []).push('ranke'); }
      if (this.troop('ranke') && this.targets().length && this.once('ranke')) this.troopAct('ranke', p, null);
    }
    if (ev.mainHitBy !== null) {
      if (this.has('haut') && this.once('haut')) this.gainShield('haut', 'main', p, this.w('haut', B.haut));
      if (this.has('krallen') && this.once('krallen')) this.poison('krallen', null, p, [{ e: this.enemy(ev.mainHitBy), n: Math.round(this.w('krallen', B.krallen)) }]);
      if (this.has('vergeltung') && this.once('vergeltung')) this.mainStrike('vergeltung', p, this.enemy(ev.mainHitBy), this.w('vergeltung', 1));
    }
    if (ev.mainHitBy !== null && this.troop('ranke') && this.targets().length && this.once('ranke')) { const e = this.enemy(ev.mainHitBy); this.troopAct('ranke', p, e.hp > 0 && !e.safe ? e : null); }
    if (ev.shield > 0 && this.has('funkenpanzer') && this.targets().length && this.once('funkenpanzer'))
      this.bolt('funkenpanzer', null, p, [this.rng.pick(this.targets())], this.w('funkenpanzer', B.boltDmg));
    if (ev.broke) {
      const hoch = this.hoch; this.hoch = 0;
      if (this.has('scherben') && this.once('scherben')) this.shards('scherben', p, hoch);
      if (this.has('funkenpanzer') && this.targets().length && this.once('funkenpanzer')) { const n = this.steps.length; this.bolt('funkenpanzer', null, p, this.targets(), this.w('funkenpanzer', B.boltDmg + B.funkenJe * hoch)); if (hoch >= B.schildGross && !this.has('scherben') && this.steps[n]) this.steps[n]!.zuend = 'schild'; }
      if (this.troop('kroete') && this.once('kroete')) this.gainShield('kroete', 'kroete', p, B.kroeteSchild);
    }
    for (const d of ev.deaths) {
      const near = this.naechste(d.slot);
      if (this.has('ansteckung') && near.length && d.bleed > 0 && this.once('ansteckung', d.uid)) this.bleed('sprung', 'ansteckung', d.uid, p, near.slice(0, this.ab('ansteckung', 2)).map(e => ({ e, n: d.bleed })));
      if (this.has('sporen') && near.length && d.gift > 0 && this.once('sporen', d.uid)) this.poison('sporen', d.uid, p, near.map(e => ({ e, n: Math.round(this.w('sporen', d.gift)) })));
      this.beute(d, p);
    }
    for (const d of ev.kerben) {
      const e = this.enemy(d.uid); if (this.has('sporen') && e.gift > 0 && this.once('sporen', d.uid)) this.poison('sporen', d.uid, p, this.targets().map(q => ({ e: q, n: Math.max(1, Math.round(this.w('sporen', e.gift * B.sporen))) })));
      this.beute(d, p);
    }
  }
  // ---------- Eigene Regeln der Helden ----------
  private eigen(ev: Ev, p: number): void {
    const s = ev.step;
    if (this.begleiter && s.by === 'main' && this.swings % B.kegel.takt === 0 && this.steps.length < B.maxReactions && this.once('kegel')) this.strike('schlag', 'kegel', null, p, this.targets().map(e => ({ e, dmg: B.kegel.wurf * this.reife() })));
    if (this.spiel === 'kerzen') {
      if (ev.hits.length && s.kind === 'schlag' && s.actor === 'main') this.zuendeAn(1, p, ev.hits);
      if (ev.blasts.length && this.has('dochtschere') && this.once('dochtschere')) this.zuendeAn(Math.round(this.w('dochtschere', B.kerzen.docht)), p, ev.blasts, 'dochtschere');
      if ((s.onMain?.dmg ?? 0) > 0 && this.kerzen > 0) {
        this.kerzen--; s.main.kerzen = this.kerzen; const e = this.enemies.find(q => q.uid === ev.mainHitBy); if (this.has('heisswachs') && e && this.once('heisswachs')) this.ignite('heisswachs', 'main', p, [{ e, n: Math.round(this.w('heisswachs', B.kerzen.wachs)) }]);
      }
    }
    if (s.krit && s.actor === 'main' && ev.hits.length) {
      if (this.has('straehne') && !this.straehne) { this.straehne = true; s.mods.push('straehne'); }
      if (this.has('russgewitter') && ++this.krits % B.muenze.ab === 0) { const ts = this.targets(); if (ts.length) this.bolt('russgewitter', 'main', p, Array.from({ length: B.muenze.blitze }, (_, i) => ts[i % ts.length]!), this.w('russgewitter', B.muenze.blitz)); }
    }
    if (this.spiel === 'tote') {
      for (const d of ev.deaths) this.toter(this.enemy(d.uid).id, d.slot, p); for (const d of ev.kerben) this.toter(null, d.slot, p);
      if (s.by === 'main') this.diener.forEach((wer, i) => { if ((this.swings + i) % B.tote.takt === 0 && this.once('toter', i)) this.dient(wer, i, p); });
      if (s.kind === 'gifttakt' && this.has('faulboden')) { this.giftZahl += s.hits.length; const n = this.ab('faulboden', B.tote.boden); if (this.giftZahl >= n && this.once('faulboden')) { this.giftZahl %= n; this.toter(null, this.targets()[0]?.slot ?? 0, p, true); } }
      if (s.by === 'toter') {
        if (this.has('leichengift') && ev.hits.length) { const e = this.enemy(ev.hits[0]!); if (e.hp > 0) this.poison('leichengift', null, p, [{ e, n: Math.round(this.w('leichengift', B.tote.gift) * this.reife()) }]); }
        const neu = s.diener === undefined || !!s.steigt; // Wer schon bei ihm steht, steht nicht noch einmal auf
        if (neu && this.has('frischeerde')) { const l: Partial<Record<TroopId, number>> = {}; for (const x of this.troops) if (!x.gelockt) { const v = this.voll(x); if (x.ladung < v) { x.ladung = Math.min(v, x.ladung + v * this.w('frischeerde', B.tote.erde)); l[x.id] = x.ladung / v; } } if (Object.keys(l).length) { s.mods.push('frischeerde'); s.ladung = { ...s.ladung, ...l }; } }
        if (neu && this.has('massengrab') && this.toteZahl % B.tote.grabAb === 0) {
          const ts = this.targets(); if (ts.length) { this.strike('schlag', 'massengrab', null, p, Array.from({ length: B.tote.grabHiebe }, (_, i) => ({ e: ts[i % ts.length]!, dmg: this.w('massengrab', B.tote.grab) * this.reife() }))); const g = this.queue.at(-1); if (g?.step.by === 'massengrab') { g.step.tote = this.gefallen.slice(-B.tote.grabHiebe); g.step.zuend = 'grab'; } }
        }
      }
    }
    if (this.spiel === 'takt') {
      if (s.by === 'main' && this.swings % B.takt.ab === 0) this.trommelt(p);
      if (s.kind === 'trommel' && this.has('zugabe')) for (const d of [...ev.deaths, ...ev.kerben]) if (this.once('zugabe', d.uid)) { this.trommelt(p, this.w('zugabe', 1), 'zugabe'); break; }
    }
    if (this.spiel === 'pelz' && s.by !== 'gegner') this.wittert(s.by, p);
    if (this.spiel === 'faden' && ev.bleeds.length) {
      for (const u of ev.bleeds) if (this.enemy(u).hp > 0) this.naht.add(u); this.stiche += ev.bleeds.length; s.main.stiche = this.stiche; s.naht = [...this.naht];
      if (this.has('doppelnaht') && s.by !== 'doppelnaht' && this.once('doppelnaht')) { const z = this.targets().find(e => !ev.bleeds.includes(e.uid)) ?? this.targets()[0]; if (z) this.bleed('blutung', 'doppelnaht', null, p, [{ e: z, n: this.w('doppelnaht', 1) }]); }
      if (this.stiche >= (this.has('meisterschere') ? this.ab('meisterschere', B.faden.meister) : B.faden.stiche) && this.once('schere')) this.schneide(p);
    }
    if (s.by === 'main' && this.has('feinenadel') && this.swings % 2 === 0 && ev.hits.length && this.once('feinenadel')) {
      const a = this.enemy(ev.hits[0]!), l = [a, ...this.naechste(a.slot).filter(e => e !== a).slice(0, 1)].filter(e => e.hp > 0); if (l.length) this.bleed('blutung', 'feinenadel', null, p, l.map(e => ({ e, n: this.w('feinenadel', B.faden.nadel) })));
    }
  }
  /** Merkt sich die Glieder dieser Kette mit ihrem Schaden, das stärkste zuerst. Trommelschläge zählen nicht, sonst wüchsen sie an sich selbst, Gnadenstoß und große Momente auch nicht: Sie nehmen kleinen Gegnern alles Leben. */
  private merkt(): void {
    const l = this.steps.filter(s => s.by !== 'gegner' && s.kind !== 'trommel' && s.kind !== 'gnade' && s.kind !== 'gross' && this.roh.has(s)).map(s => ({ kind: s.kind, by: s.by, wucht: this.roh.get(s)!.slice().sort((a, b) => b - a) }));
    if (l.length) this.letzte = l.sort((a, b) => b.wucht[0]! - a.wucht[0]!);
  }
  /** Der Trommelschlag. Was er wiederholt, löst aus wie das Original: ein Blitz wie ein Blitz, ein Hieb wie ein Hieb. */
  private trommelt(p: number, mal = 1, durch?: CardId): void {
    const s = this.letzte[0]; if (!s || !this.targets().length || this.steps.length >= B.maxReactions) return;
    const i = this.steps.length; this.echo('trommler', p, [s], B.takt.mal * mal, durch); const t = this.steps[i]; if (!t) return;
    if (this.has('generalmarsch') && !durch && this.letzte.length > 1) { this.echo('generalmarsch', i, this.letzte.slice(0, B.takt.glieder), this.w('generalmarsch', B.takt.marsch)); const g = this.steps[i + 1]; if (g?.by === 'generalmarsch') g.zuend = 'marsch'; }
    else if (t.amount >= B.takt.gross * (B.mainDmg + this.axt)) t.zuend = 'marsch';
    if (durch) return; if (this.has('trommelwirbel')) this.flott = B.takt.wirbel;
    if (this.has('gleichschritt') && this.once('gleichschritt')) { let t = this.anyTroop(null); for (let k = this.besser.has('gleichschritt') ? 2 : 1; t && k > 0; k--) { const n = this.steps.length; this.troopAct(t, i, null); this.steps[n]?.mods.push('gleichschritt'); const o = this.anyTroop(t); t = o === t ? null : o; } }
    if (this.has('donnerfell') && this.targets().length && this.once('donnerfell')) this.bolt('donnerfell', 'main', i, this.targets().slice(0, 1), this.w('donnerfell', B.takt.fell));
  }
  private echo(by: Source, p: number, l: typeof this.letzte, mal: number, durch?: CardId): void {
    const ts = this.targets(), ev = this.ev('trommel', by, 'main', p), k = this.power(ev), summe = ts.map(() => 0); if (durch) ev.step.mods.push(durch);
    for (const s of l) s.wucht.slice(0, ts.length).forEach((d, i) => { summe[i]! += d; (s.kind === 'blitz' ? ev.bolts : ev.hits).push(ts[i]!.uid); if (s.kind === 'platzen') ev.bleedDmg += d * mal; });
    ts.forEach((e, i) => { if (summe[i]) this.hurt(ev, e, summe[i]! * mal / k, ev.hits.includes(e.uid)); }); ev.step.echo = l.map(({ kind, by }) => ({ kind, by })); this.push(ev);
  }
  /** Jedes Glied zählt für den Wolf. Reicht es, zieht sie seinen Kopf über, danach beißt er bei jedem vierten zu. */
  private wittert(by: Source, p: number): void {
    const vor = this.spur, neu = this.has('vomweg') && by in CARDS && !this.gewittert.has(by); if (neu) this.gewittert.add(by);
    this.spur += neu ? this.w('vomweg', B.pelz.neu) : 1; const wach = !this.wolf && this.spur >= B.pelz.ab; if (wach) this.wolf = true;
    if (!this.wolf || Math.floor(this.spur / B.pelz.takt) === Math.floor(vor / B.pelz.takt)) return;
    this.beisst('rachen', p, B.pelz.biss, wach);
  }
  private beisst(by: Source, p: number, dmg: number, wach = false): void {
    const a = this.targets()[0]; if (!a || this.steps.length >= B.maxReactions) { if (wach) this.steps[p]!.pelz = 'an'; return; }
    const n = this.has('reisszahn') ? this.naechste(a.slot).filter(e => e !== a)[0] : undefined, i = this.steps.length, d = (dmg + this.axt) * Math.max(1, this.kraft.hp) ** B.pelz.waechst * (this.has('wolfsstunde') ? this.w('wolfsstunde', B.pelz.scharf) : 1);
    this.strike('rachen', by, 'main', p, [{ e: a, dmg: d }, ...n ? [{ e: n, dmg: d * this.w('reisszahn', B.pelz.nachbar) }] : []], n ? ['reisszahn'] : []); const s = this.steps[i]; if (!s) return;
    if (wach) { s.pelz = 'an'; s.zuend = 'wolf'; }
  }
  /** Ende einer eigenen Kette: War sie lang genug, bleibt der Wolf, sonst setzt sie ihn ab. Liefert, ob noch etwas auszulösen ist. */
  private legtAb(): boolean {
    if (!this.wolf) return false; const p = this.steps.length - 1, n = this.steps.length;
    if (this.spur >= B.pelz.ab && this.has('grossezaehne') && this.targets().length) { this.beisst('grossezaehne', p, this.w('grossezaehne', B.pelz.jeGlied) * this.spur); return this.steps.length > n; }
    if (this.spur >= B.pelz.ab || this.has('wolfsstunde')) return false;
    this.wolf = false; this.spur = -99; const s = this.steps[p]; if (this.has('korb')) { this.heal('korb', p, this.w('korb', B.pelz.korb)); this.steps.at(-1)!.pelz = 'ab'; return true; }
    if (s) { s.pelz = 'ab'; s.main.wolf = false; } return false;
  }
  /** Kerzen gehen an. Brennen alle, stehen alle Gegner in Flammen und die Krone beginnt von vorn. */
  private zuendeAn(n: number, p: number, ziele: number[], durch?: CardId): void {
    const vor = this.kerzen, s = this.steps[p]!; this.kerzen = Math.min(B.kerzen.zahl, vor + n); s.main.kerzen = this.kerzen; if (durch) s.mods.push(durch);
    if (this.kerzen > vor && this.has('wachsklinge')) { const on = this.mark('wachsklinge', this.fresh('wachsklinge', ziele).slice(0, 1)); if (on.length) this.ignite('wachsklinge', null, p, on.map(e => ({ e, n: this.w('wachsklinge', B.kerzen.klinge) }))); }
    if (this.kerzen < B.kerzen.zahl || !this.targets().length || !this.once('krone')) return;
    this.kerzen = this.has('ewigeslicht') ? Math.round(this.w('ewigeslicht', B.kerzen.bleibt)) : 0; const i = this.steps.length;
    this.ignite('krone', 'main', p, this.targets().map(e => ({ e, n: B.kerzen.hitze }))); const k = this.steps[i]; if (k) { k.zuend = 'krone'; if (this.has('ewigeslicht')) k.mods.push('ewigeslicht'); }
    if (this.has('laternenglas') && this.once('laternenglas')) this.gainShield('laternenglas', 'main', i, this.w('laternenglas', B.kerzen.glas));
  }
  /** Je mehr Kerzen brennen, desto stärker ist sein Feuer, mit den passenden Karten. */
  private hell(): number { return 1 + this.kerzen * ((this.has('dochtschere') ? B.kerzen.dochtHell : 0) + (this.has('ewigeslicht') ? B.kerzen.ewigHell : 0)); }
  /** Wer stärkere Gegner fällt, bekommt stärkere Tote. */
  private reife(): number { return Math.max(1, this.kraft.hp) ** B.tote.waechst; }
  /** Ein Gefallener steht auf und schlägt für dich zu, wie ein Gefährte. Der erste (mit „Keiner bleibt liegen“ die ersten drei) bleibt bis zum Ende. */
  private toter(wer: EnemyId | null, slot: number, p: number, erde = false): void {
    const e = this.naechste(slot)[0]; if (!e || this.steps.length >= B.maxReactions) return; this.toteZahl++; this.gefallen.push(wer); if (this.gefallen.length > 3) this.gefallen.shift();
    this.strike('schlag', 'toter', null, p, [{ e, dmg: B.tote.hieb * this.reife() + (erde ? e.gift * B.tote.gaert : 0) }]); const g = this.queue.at(-1); if (g?.step.by !== 'toter') return; g.step.tote = [wer];
    if (!erde && this.diener.length < (this.has('keinerliegt') ? B.tote.mehr : 1)) { g.step.diener = this.diener.length; g.step.steigt = true; this.diener.push(wer); }
  }
  /** Einer, der bei ihm geblieben ist, schlägt mit. */
  private dient(wer: EnemyId | null, i: number, p: number): void {
    const e = this.targets()[0]; if (!e || this.steps.length >= B.maxReactions) return;
    this.strike('schlag', 'toter', null, p, [{ e, dmg: B.tote.dient * this.reife() * (this.has('keinerliegt') ? this.w('keinerliegt', 1) : 1) }]); const g = this.queue.at(-1); if (g?.step.by === 'toter') { g.step.tote = [wer]; g.step.diener = i; }
  }
  /** Die Schere trifft alle Angenähten auf einmal. Sie bluten weiter. */
  private schneide(p: number): void {
    const on = this.targets().filter(e => this.naht.has(e.uid)); this.stiche = 0; this.naht.clear(); if (!on.length) return;
    const ev = this.ev('schere', 'schere', 'main', p); ev.step.zuend = 'schere'; if (this.has('meisterschere')) ev.step.mods.push('meisterschere');
    for (const e of on) ev.bleedDmg += this.hurt(ev, e, (B.faden.schnitt + B.faden.je * e.bleed) * (this.has('meisterschere') ? B.faden.scharf : 1) * (ENEMIES[e.id].bleedRes ?? 1), false); this.push(ev); const i = ev.step.i;
    if (this.has('flickwerk') && this.once('flickwerk')) this.gainShield('flickwerk', 'main', i, this.w('flickwerk', B.faden.flick));
    if (this.has('kupferfaden') && this.once('kupferfaden')) { const l = on.filter(e => e.hp > 0); if (l.length) this.bolt('kupferfaden', 'main', i, l, this.w('kupferfaden', B.faden.blitz)); }
  }
  private naechste(slot: number): EnemyState[] { return this.targets().sort((a, b) => Math.abs(a.slot - slot) - Math.abs(b.slot - slot)); }
  /** Was auf einen Tod wartet, oder auf ein verlorenes Fünftel eines Bosses. */
  private beute(d: { uid: number; slot: number }, p: number): void {
    const near = this.naechste(d.slot);
    if (this.has('ernte') && this.once('ernte')) this.heal('ernte', p, this.w('ernte', B.ernte));
    if (!near.length) return;
    if (this.has('funke')) { const e = this.fresh('funke', near.map(q => q.uid))[0]; if (e) { this.mark('funke', [e]); this.bolt('funke', d.uid, p, [e], this.w('funke', B.funke)); } }
    if (this.troop('wolf') && this.once('wolf')) this.troopAct('wolf', p, near[0]!);
    if (this.has('rausch') && this.once('rausch')) this.mainStrike('rausch', p, null, this.w('rausch', 1));
    if (this.troop('irrlicht') && this.once('irrlicht')) this.repeat(p);
  }
}
