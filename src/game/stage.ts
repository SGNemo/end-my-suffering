/** Bühne: Figuren, Posen und Effekte über der Zeit. Kennt keine Spielregeln. */
import { sfx } from './audio.ts';
import { Schwung } from './schwung.ts';
import { lid, lidWeg, lidstand } from './lid.ts';
import type { Blinzeln } from './lid.ts';
import { AUF, Augenfilm } from './augenfilm.ts';
import { K } from './shaders.ts';
import { pinselhieb } from './pinsel.ts';
import { weg } from './blitz.ts';
import { HB, Renderer } from './gl.ts';
import { ARTEN, Nahbild } from './nahbild.ts';
import { G_WURF, WAFFEN, haltung, klinge, ruhe } from './haltung.ts';
import { ABLAUF, folge, wert, type Blatt } from './ablauf.ts';
import { SPIEL, type SpielArt, type Spielblatt } from './spiel.ts';
import { zeichen } from './heldfx.ts';
import type { Zeichnung } from './heldlicht.ts';
import type { Pose as Haltung3D } from './haltung.ts';
import type { Pose as Haltung, WaffenId } from './haltung.ts';
import type { Held3D } from './held3d.ts';
import { HELDEN, type HeldEintrag } from './helden.ts';
import { FAENGER_P, HEXE_P, TOD_P, faengerRuhe, hexeRuhe } from './bossposen.ts';
import { flamme, wolfsaugen, type Regel } from './heldregel.ts';
import { fell } from './trommel.ts';
import { eigenesEnde, jetzt, maleSatz, wach, nachglut } from './posen.ts';
import type { Blattfigur, Blattpose } from './bossblatt.ts';
import { anhaltend } from './fx.ts';
import { ahnung, reif } from './zuendpunkt.ts';
import { ofenGlut } from './ofen.ts';
import { WESEN, atmen, sterben, zucken, TROCKEN } from './wesen.ts';
import { FALL, ZERFALL, clipOver, frameOf } from './figures.ts';
import { befallen } from './tinte.ts';
import { BLENDE, GEGNER, gegnerBild, gegnerLampe, LAMPE, ruheZeit, wo, type Film, type GegBild } from './gegnerbild.ts';
import * as N from './natur.ts';
import { World } from './world.ts';
import { STAFFEL, TIEFE } from './luft.ts';
import type { Clip } from './figures.ts';
import { Kamera } from './kamera.ts';
import { loest, type Laeuft } from './zerfall.ts';
import { BILD, type Bild } from './impact.ts';
import type { Atlas, Sprite, V3 } from './gl.ts';

const EL = 33 * Math.PI / 180, SE = Math.sin(EL), CE = Math.cos(EL), PPU = 69;
export const w2s = (x: number, y: number, z = 0): [number, number] => [960 + PPU * x, 540 - PPU * (y * SE + (z - 1.3) * CE)];
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (t: number) => t * t * (3 - 2 * t);
const rnd = (a = 0, b = 1) => a + (b - a) * Math.random();

export type Pal = readonly [V3, V3, V3];
export const GOLD: Pal = [[1, .95, .80], [1, .62, .16], [.95, .22, .05]], ICE: Pal = [[.92, .98, 1], [.25, .62, 1], [.16, .14, .95]],
  STORM: Pal = [[1, .97, .88], [1, .68, .28], [.80, .24, .10]], TEAL: Pal = [[.88, 1, .98], [.10, .88, .80], [.03, .38, .55]],
  LEAF: Pal = [[.95, 1, .82], [.45, .95, .38], [.10, .45, .16]], RED: Pal = [[1, .82, .74], [1, .16, .10], [.62, .02, .06]], MIST: Pal = [[.92, 1, .96], [.45, .95, .82], [.20, .30, .75]];
/** Eigene Farbe des Helden: Aura und Schweif der Axt. */
const BLICK_S = 1;
/** Ein gezeichnetes Blatt des Helden. */
export interface Riss { x: number; y: number; w: number; }
interface Stand { z0: Haltung; x: number; y: number; z: number; blatt: number; /** Schraffierter Weg von/nach. */ strich?: [{ x: number; y: number }, { x: number; y: number }]; /** Wischbild. */ wisch?: boolean; /** Länge der Klinge. */ dehn?: number; /** Hieb, dessen Bogen das Wischbild malt. */ hieb?: number; /** So tief steckt er im Boden. */ tief?: number; /** Nicht zu sehen. */ weg?: boolean; hut?: number; /** Augen zu. */ zu?: boolean; /** Anteil brennender Kerzen, Stärke der Aura, nur der Hut (spiel.ts). */ kerzen?: number; aura?: number; nurHut?: boolean; /** Genau diese Zeichnung (ablauf.ts). */ bild?: Blattpose; }
/** Farbe seiner Hiebe, wechselt mit dem Helden (setzeHeld). */
export let AURA: Pal = HELDEN.prinz.schein.hieb;
/** Aura des Rattenfängers. */ const LIMETTE = [0, .504, 0, 0, 0, .576, 0, 0, .2592];
/** Lila zu Rosa (Knusperhexe). */
const ROSA = [0, 0, .8, 0, .336, .048, 0, 0, .368];
/** Farbe des Lieds. */ export const LIED: Pal = [[.88, 1, .94], [.20, .92, .52], [.03, .40, .22]];
export const FIRE = w2s(-10.2, 2.6, .35);

/** Vorübergehende Bewegung einer Figur. */
interface Mod { t0: number; dur: number; f: (p: number, q: number, o: Pose) => void; }
export interface Pose { x: number; y: number; z: number; rot: number; sq: number; wh: number; hi: number; tint: [number, number, number, number]; /** -1: dreht sich solange um, etwa auf dem Heimweg. */ dreh?: number; /** Wo im Satz des Heimwegs, 0 bis 1. */ sprung?: number; /** Wo im Doppelschritt, für Gegner mit Gangbildern. */ gang?: number; /** Festes Bild der Figur, etwa im Sprung: a0 bis a6, t0, t1. */ bild?: string; /** Licht, das im Sprung mitgeht, damit man ihn im Dunkeln verfolgen kann. */ mit?: number; }
export class Actor {
  key: string; sprite: string; x: number; y: number; scale: number; flip: number; left: boolean; size: number; float: boolean;
  /** Anhaltende Zustände, nur für die Anzeige: Stapel Blutung und Gift, Hitze, Takte bis zum Feuerstoß. */
  bleed = 0; gift = 0; brand = 0; zunder = 0; /** Henkerschlag steht kurz bevor. */ reif = false; /** Köhler: wann seine Kruste zuletzt aufbrach. */ offen?: number; /** Liegt tot da und steht vielleicht wieder auf (Torfmann): Er verblasst nicht. */ wartet = false; /** Vom Horn des Herolds oder vom Tod einer anderen Hofgans angestachelt (`tinte.ts`). */ mut = false; /** Bewegung außer der Reihe, siehe `Film`. */ film: Film | null = null;
  /** Gefährte mit ausgebauter Fähigkeit, er sieht dann anders aus (`gefaehrten.ts`). */ stark = false;
  /** Wo er zuletzt wirklich stand (Fuß am Boden, im Feld), samt Anlauf und Satz. `x`, `y` sind sein Platz. */ ort: [number, number] | null = null; /** Wo seine Leiste gerade steht (`bars()` in `fight.ts`) und seit wann. */ leiste: [number, number] | null = null; leisteT = 0;
  /** Schild, den der Pfänder trägt; wie weich der Wachsmann ist, und wie weit er schon zusammengesackt ist (`tinte.ts`). */ pfand?: number; weich?: number; sackt?: number; mods: Mod[] = []; /** So viele Sekunden bleibt er nach dem Tod zu sehen und zeichnet sein Ende selbst, ohne Zerfall. */ geht = 0; /** Läuft sein Zerfall (`zerfall.ts`)? `gemalt`: womit er zuletzt gezeichnet war. */ zerfall: Laeuft | null = null; gemalt: Sprite[] | null = null; /** Figur mit eigenem Zeichner statt Bildern aus dem Atlas (Bosse in `chef/`). */ zeichner: ((st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number) => void) | null = null; /** Festes Bild statt Bewegung, zum Beispiel der Spiegel mit seinen Rissen. */ fest = ''; /** Schein um die Figur. */ schein: V3 | null = null; /** Töne des Lieds, die über einer verführten Truppe kreisen. */ toene = 0; /** Rattenfänger: spielt bis, benommen bis. */ spielt = 0; benommen = 0; /** Ofen der Knusperhexe: jemand sitzt drin, letztes Klopfen. */ voll = false; klopft = 0; dead = 0; born = -9; phase = rnd(0, 6); al = 1; shadow: number; hi = 0; clip: Clip | null = null;
  constructor(o: { key: string; sprite: string; x: number; y: number; left: boolean; size?: number; scale?: number; flip?: number; float?: boolean; shadow?: number }) {
    this.key = o.key; this.sprite = o.sprite; this.x = o.x; this.y = o.y; this.left = o.left; this.size = o.size ?? 1.9; this.scale = o.scale ?? 1; this.flip = o.flip ?? 1; this.float = !!o.float; this.shadow = o.shadow ?? 48;
  }
  /** Bildpunkt auf Höhe z. */
  at(z: number): [number, number] { return w2s(this.x, this.y, z); }
  /** Bildpunkt auf Höhe z dort, wo er gerade wirklich ist, auch mitten im Angriff. */
  jetzt(z: number): [number, number] { return this.ort ? w2s(this.ort[0], this.ort[1], z) : this.at(z); }
}
/** Der Held: Bildfolge aus dem Look-Clip, in Clip-Sekunden. */
interface HeroMove { t0: number; from: number; tx: number; ty: number; hit: number; leave: number; speed: number; chainFrom: { x: number; y: number } | null; back: number; hieb: number; krit: boolean; /** Welcher kritische Ablauf, -1 keiner. */ art: number; /** Wo das Ziel steht. */ zx: number; /** Der wievielte Hieb in dieser Kette, 0 der erste. */ folge: number; }
/** Spitze des Schirms der Priesterin, wenn sie ihn hebt (aus dem Modell abgelesen). */
const TIPX = -.19, TIPY = -.69, TIPZ = 3.72;
/** Zeichnet eine Figur selbst, statt sie aus dem Atlas zu nehmen. x, y: Fuß auf dem Schirm mit Höhe, sy: Fuß am Boden. Eigene Bilder gehen über `heroPic` in die Plätze ab HB.n + 3. */
export type Selbstmaler = (a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number) => void;
interface Fx { t0: number; dur: number; /** Einmaliger Schritt (after), der noch aussteht: darf bei hohem Tempo auf langsamen Rechnern nicht verloren gehen. */ offen?: boolean; f: (q: number, p: number) => void; }

/** Anteil des Anlaufs, den ein kritischer Hieb lauert, bevor er durchzieht. Die Augen brauchen länger, der Hieb danach bleibt gleich schnell. */ const KRIT_LOS = .56, KRIT_LOS_AUGE = .65, /** Der stille Schnitt des Schwerts: Er ist längst durch, der Einschlag kommt erst danach. */ KRIT_LOS_STILL = .34, STILL = 3; /** Wie lange die Impact-Frames eines kritischen Hiebs stehen, in Sekunden: mit Nahaufnahme davor (höchstens alle 8 s) und ohne. */ const KRIT_BILD = .46, KRIT_BILD_KURZ = .2;
const HERO = { x: -5, y: -.3 };
export const TROOP_POS: [number, number][] = [[-7.4, 2.1], [-8.4, -3.3], [-11.2, -2.4]];
export const ENEMY_POS: [number, number][] = [[4.2, -.3], [6.2, 2.4], [6.6, -2.7], [8.8, 2.5], [9.7, -.9]];

export class Stage {
  r: Renderer; world: World; t = 0; actors = new Map<string, Actor>(); fx: Fx[] = []; hero: Actor; atlas: Record<string, Atlas>;
  calm = false; dimTo = 0; private dimNow = 0; private shakes: { t0: number; s: number }[] = []; private punch: { t0: number; a: number; x: number; y: number }[] = [];
  move: HeroMove | null = null; heroAlive = true; heroVisible = true; shield = 0; /** Gesammelte Ladung des Donnergrolls, 0 bis 1. */ charge = 0; /** Kritische Treffer in Folge. */ serie = 0; ready = false; stageTint: V3 = [1, 1, 1];
  private pics: { x: number; y: number; t: number }[] = []; private pic = 0; private lastDt = 0; private blink = 0; private nextBlink = 2; hieb = 0;
  held: Held3D; /** Wie stark der Build ist, 0..1: mehr Hiebe, größere Schweife, Aura. */ macht = 0;
  veil = 0; private veilNow = 0; fire = 1;

  /** Figuren, die sich selbst zeichnen, nach Sprite-Name. */ maler = new Map<string, Selbstmaler>();
  /** Rattenfänger, wird erst vor seinem Kampf geladen. */ faenger: Blattfigur | null = null; private fBlatt = ''; private fGlut: [number, number][] = []; private fRohr: [number, number][] = [];
  constructor(r: Renderer, atlas: Record<string, Atlas>, held: Held3D) { setTimeout(() => this.nahbild.vorbereiten(), 1200);
    this.r = r; this.held = held; this.atlas = atlas; this.world = new World(atlas, (x, y, z = 0) => { const [a, b] = w2s(x, y, z), k = STAFFEL[this.world.ort] ?? 1, f = 1 / (1 + Math.max(0, y - TIEFE.ab) / TIEFE.weit * k), c = r.cam, zb = 1 + (c.z - 1) * f; return f > .999 ? [a, b] : [c.x + ((a - c.x) * zb + c.dx * (f - 1)) / c.z, c.y + ((b - c.y) * zb + c.dy * (f - 1)) / c.z]; });
    this.hero = new Actor({ key: 'main', sprite: '0', x: HERO.x, y: HERO.y, left: true, size: 2.95, shadow: 62 });
  }
  wer: HeldEintrag = HELDEN.prinz;
  /** Tauscht den spielenden Helden: Figur, Waffe, Augen und Farben. */
  setzeHeld(figur: Held3D, wer: HeldEintrag): void { this.held = figur; this.wer = wer; this.waffe = wer.waffe; AURA = wer.schein.hieb; this.move = null; this.kunst = 5; this.ruht = this.t; this.kritNaechste = Math.floor(Math.random() * this.arten); this.nahbild = new Nahbild(wer.augen, wer.schein, wer.nah); const n = this.nahbild; setTimeout(() => n.vorbereiten(), 1200); this.blickFilm = undefined; }
  /** Das Bild schließt sich wie ein Lid (Sandmann). */ private lidB: Blinzeln | null = null;
  blinzeln(b: Omit<Blinzeln, 't0'>): void { this.lidB = { ...b, t0: this.t }; }
  /** Bildpunkt eines Orts auf dem Boden. */ wo(x: number, y: number, z = 0): [number, number] { return w2s(x, y, z); }
  /** So weit zieht jemand den Helden gerade von seinem Platz (Nixe), in Metern. */ zug = 0;
  /** Stand der eigenen Regel des Helden (heldregel.ts). */ regel: Regel | null = null;
  /** Kerzen seiner Krone auf dem Schirm, von vorn. */ kerzenOrte(): [number, number][] { const [x, y] = this.heldOrt; return this.glut.kerzen.map(([u, v]) => [x + u, y + v]); }
  reset(): void { this.zug = 0; this.r.licht = 1; this.r.wutK = 0; this.regel = null; this.fire = 1; const ruf = document.querySelector<HTMLElement>('#ruf'); if (ruf) ruf.hidden = true; this.lidB = null; lidWeg(); this.krone = 1; this.actors.clear(); this.fx = []; this.move = null; this.spiel = null; this.siegt = false; this.matt = false; this.heroAlive = true; this.shield = 0; this.charge = this.serie = 0; this.flecken = []; this.landet = []; this.r.arena.leer(); this.wellen = []; this.einschlag = null; this.riss = null; this.nahKrit = -1e9; this.rest = 0; this.lupe = 0; this.geplant = []; this.stillen = []; this.nachbilder = []; this.bebt.clear(); this.kamera.leer(); this.hero.mods = []; this.dimTo = 0; this.shakes = []; this.punch = []; this.hero.x = HERO.x; this.hero.y = HERO.y; }
  actor(key: string): Actor { return key === 'main' ? this.hero : this.actors.get(key) ?? this.hero; }
  /** Angriffsbewegung: `hit` Sekunden bis zum Einschlag, danach `hold` halten und `back` zurueck. */
  act(a: Actor, hit: number, back = .35, hold = .08): void { a.film = null; a.clip = { n: 'a', t0: this.t, hit, back, hold }; }
  mod(a: Actor, dur: number, f: Mod['f'], delay = 0): void { a.mods.push({ t0: this.t + delay, dur, f }); }
  run(dur: number, f: Fx['f'], delay = 0): void { this.fx.push({ t0: this.t + delay, dur, f }); }
  after(delay: number, f: () => void): void { const x: Fx = { t0: this.t + delay, dur: 1e-3, offen: true, f: () => { if (x.offen) { x.offen = false; f(); } } }; this.fx.push(x); }
  /** Trifft seine eigene Fähigkeit einen Boss, wird er bis dahin nicht ganz weiß, sondern glimmt im Licht des Raums auf. */ glimmt: Actor | null = null; glimmtBis = 0;
  /** Bis dahin wackelt und stößt das Bild nur sacht: gewöhnlicher Hieb eines Bosses. */ sachtBis = 0;
  shake(s: number, delay = 0): void { if (this.t < this.sachtBis) s *= .4; this.shakes.push({ t0: this.t + delay, s: this.calm ? s * .35 : s }); }

  // ---------- Kamera und Zeit für Einschläge ----------
  /** Kurzer Stillstand bei schweren Treffern, in Spielsekunden. warp() verlangsamt so lange die Uhr. */
  private rest = 0; private blitzT = -1e9; einschlag: { x: number; y: number; c: V3; t0: number; dur: number; bild: Bild; winkel: number; /** Lange Fassung beim Finale: Linien, an denen es schneidet. */ linien?: Riss[] | undefined; /** Figuren schon als Nachbild gemerkt. */ gemerkt?: boolean; } | null = null; private wellen: { x: number; y: number; r: number; s: number; t0: number; dur: number }[] = [];
  /** Wie viel schneller als normal gerade gespielt wird, setzt main.ts. */ tempo = 1;
  halt(s: number): void { if (this.t < this.sachtBis) return; if (this.tempo < 2.5) this.rest = Math.max(this.rest, s); }
  /** Impact-Frames eines kritischen Hiebs, der gerade einschlägt: `halt` in Spielsekunden, dazu die Schnittlinien. Sonst null. */
  get kritBild(): { L: Riss[]; halt: number } | null { const m = this.move; return m?.krit && this.kritLinien && this.tempo < 2.5 && Math.abs(this.t - m.t0 - m.hit) < .09 ? { L: this.kritLinien, halt: this.kritHalt } : null; }
  private frei = false; private blattDa = false; private kritLinien: Riss[] | null = null; private kritHalt = 0;
  warp(dt: number): number { if (this.rest <= 0) { if (this.lupe <= 0) return dt; this.lupe -= dt / this.tempo; return dt * .28; } const d = Math.min(this.rest, dt); this.rest -= d; return dt - d * .9; }
  /** Schutz vor Flackern: ganze Bildwechsel höchstens etwa dreimal je echter Sekunde. */
  darfBlitzen(): boolean { const t = performance.now(); if (t - this.blitzT < 340) return false; this.blitzT = t; return true; }
  // ---------- Trefferstufen ----------
  // Leicht: nur der Getroffene kippt in Weiß und Schwarz. Schwer: zwei Blätter übers ganze Feld, Stillstand, Stoß der Kamera. Finale: die volle Folge mit vier Blättern.
  kamera = new Kamera(); /** Wie weit die laufende Kette ist, 0..1: jedes Glied stößt etwas härter. */ kette = 0; /** Wie viele Glieder sie hat, 0 ohne Kette. */ glieder = 0;
  private vollT = -1e9; /** Spielzeiten, zu denen die laufende Kette ihre Impact-Bilder zeigt (bildplan.ts). */ geplant: number[] = []; /** Einstellung „Lichtblitze: Ruhig“. Anders als `calm` nicht schon ab Tempo 4×. */ ruhig = false;
  /** Im ruhigen Modus und bei Tempo 8× steht nie ein ganzes Bild. */ get ohneBilder(): boolean { return this.ruhig || this.tempo >= 8; }
  /** Darf gerade ein ganzes Bild stehen? Ab Tempo 4× nur noch, was der Plan nennt. */
  darfVoll(finale: boolean): boolean {
    const t = performance.now(); if (this.ohneBilder || this.tempo > 2.5 && t - this.vollT < 1200) return false;
    // Was der Plan der Kette nennt, darf sofort, alles andere nur, wenn kurz davor keins stand und gleich keins kommt
    if (!finale && !this.geplant.some(b => Math.abs(b - this.t) < .06 * Math.max(1, this.tempo)) && (this.tempo > 2.5 || t - this.vollT < 600 || this.geplant.some(b => b > this.t && b - this.t < .5 * this.tempo))) return false; if (!this.darfBlitzen()) return false; this.vollT = t; return true; }
  /** Echte Sekunden seit dem letzten ganzen Bild. */ get ohneBildSeit(): number { return (performance.now() - this.vollT) / 1000; }
  /** Bild der Waffe des Helden. */ get waffenbild(): Bild { return this.waffe === 'schaufel' ? 'schaufel' : this.waffe === 'besen' ? 'besen' : this.waffe === 'schere' ? 'schere' : this.waffe === 'axt' ? 'axt' : this.waffe === 'trommel' ? 'trommel' : 'schwert'; } /** Schaufel, Besen und Trommelstöcke schneiden nicht. */ get schneidet(): boolean { return this.waffe !== 'schaufel' && this.waffe !== 'besen' && this.waffe !== 'trommel'; }
  /** Der Getroffene bebt, solange die Zeit steht. */ private bebt = new Map<string, { t0: number; dur: number; k: number }>();
  /** Zeitlupe nach dem letzten Gegner, in echten Sekunden. Farbe hat dann nur noch der Held. */ private lupe = 0; private lupeVon = 1;
  /** Kurze Zeitlupe nach einem kritischen Treffer, in echten Sekunden. */ traege(s: number): void { if (this.tempo < 2.5 && !this.calm && this.lupe <= 0) { this.lupe = s; this.lupeVon = 0; } }
  schluss(s = .75): void { if (this.tempo < 2.5 && !this.calm) { this.lupe = this.lupeVon = s; const [x, y] = w2s(this.hero.x + 1.4, this.hero.y, 1); this.kamera.fahrt(this.t, x, y, .14, .02, .16, .5); } }
  /** Stille vor dem Schlag: alles schwarz, nur der Held glimmt. */ private stillen: { von: number; bis: number; k: number }[] = [];
  still(in_: number, dauer: number, k = 1): void { if (this.tempo < 2.5 && !this.calm) this.stillen.push({ von: this.t + in_, bis: this.t + in_ + dauer, k }); }
  private gegen = { t0: -9, x: 0, y: 0 }; /** Das Licht eines Einschlags steht hinter den Figuren. */ gegenlicht(x: number, y: number): void { this.gegen = { t0: this.t, x, y }; }
  /** Bilder des Helden, die nach einem schnellen Satz noch stehen. */ private nachbilder: { platz: number; x: number; y: number; z: number; t0: number }[] = []; private nachPlatz = 0;
  private lagen: HTMLElement[] | null = null; private lagenBei = '';
  welle(x: number, y: number, r: number, s: number, dur: number): void { this.world.druck(x, y + 50, s / 13, this.t); if (!this.calm) this.wellen.push({ x, y, r, s, t0: this.t, dur }); }
  stoss(a: number, x: number, y: number): void { if (this.calm) return; if (this.t < this.sachtBis) a *= .22; this.punch.push({ t0: this.t, a, x, y }); this.kamera.fahrt(this.t, x, y, a * (this.tempo > 2.5 ? .9 : 1.9 + .7 * this.kette), .012, .03, .55); }
  licht(x: number, y: number, r: number, c: V3, s: number, dur: number, delay = 0): void { this.run(dur, (_, p) => { const k = (1 - p) ** 1.7 * (this.calm ? .55 : 1); this.r.lights.push({ x, y, r, s: s * k, c }); this.r.add.glow(x, y, r * .28, c, .55 * s * k * .6); }, delay); }
  /** Flecken am Boden, bleiben liegen und trocknen. art 0 Blut, 1 Gift. */
  /** Blut, Gift und Brandstellen gehören der Arena (arena.ts) und bleiben liegen, nur andere Flüssigkeiten verblassen wie bisher. */
  private landet: { x: number; y: number; r: number; art: number; t0: number }[] = [];
  private lande(t: number): void { const A = this.r.arena; this.landet = this.landet.filter(f => { if (t < f.t0) return true; if (f.art > 1) { A.spur('russ', f.x, f.y, f.r * 1.7, .7); A.spur('glut', f.x, f.y, f.r * 1.4, .55); } else A.spur(f.art ? 'gift' : 'blut', f.x, f.y, f.r * 1.6, .46, 1.15, rnd(-.2, .2)); return false; }); }
  private flecken: { x: number; y: number; r: number; art: number; t0: number; s: number; farbe?: V3 | undefined }[] = [];
  /** art: 0 Blut, 1 Gift, 2 Brandfleck. */
  /** Fleck am Boden, art: 0 Blut, 1 Gift, 2 Brandfleck, mit farbe jede andere Flüssigkeit. */
  fleck(x: number, y: number, r: number, art: number, delay: number, farbe?: V3): void {
    if (!farbe) { this.landet.push({ x, y, r, art, t0: this.t + delay }); return; }
    this.flecken.push({ x, y, r, art, t0: this.t + delay, s: rnd(0, 90), farbe }); if (this.flecken.length > 70) this.flecken.splice(0, this.flecken.length - 70); }

  // ---------- Held ----------
  /** Farbe des Elements, das der laufende Hieb trägt. */ private klinge: Pal | null = null;
  /** Nie zweimal derselbe Hieb. Mit dem Build kommen Salto und Dreifachschnitt dazu. */
  /** Richtung, in der der laufende Hieb trifft. */ get winkel(): number { const w = this.w.winkel[this.hieb % this.w.winkel.length]!; return w; } /** Ein weiterer Hieb in derselben Kette. */ get inKette(): boolean { return !!this.move?.folge; }
  private waehle(): number { const n = this.macht > .6 ? 5 : this.macht > .28 ? 4 : 3, i = Math.floor(Math.random() * (n - 1)); return i >= this.hieb % n ? i + 1 : i; }
  /** Startet einen Hieb. Liefert die Sekunden bis zum Einschlag. */
  strike(target: Actor, speed: number, hit: number, pal: Pal | null = null, hieb = -1, krit = false): number { this.klinge = pal; this.spiel = null; this.gezeigt = ''; if (this.treff) { const dx = this.hero.x - HERO.x; this.treff = null; this.mod(this.hero, .1, (p, _, o) => { o.x += dx * (1 - p); }); }
    const away = this.move && (this.t - this.move.t0 < this.move.leave + .15 || this.hero.x > HERO.x + 1.2) ? { x: this.hero.x, y: this.hero.y } : null; if (away && away.x > target.x + .5) krit = false;
    const nah = krit && !away && hit > .5 && !!this.nahBereit(), vorher = this.kritNaechste, art = krit ? this.kritArt = vorher === STILL && !nah ? Math.floor(Math.random() * ARTEN) : vorher : -1, durch = art === 0 || art === 2 || art === STILL, tx = durch ? Math.min(11, Math.max(target.x + 2.4, ...[...this.actors.values()].filter(a => !a.left).map(a => a.x + 1.7))) : target.x - (krit ? 1.55 : 2.35) - (target.size > 3 ? .7 : 0), ty = durch ? target.y - .35 : target.y, folge = away ? this.move!.folge + 1 : 0, K_ = away && !krit ? ABLAUF[this.waffe].kette[(folge - 1) % ABLAUF[this.waffe].kette.length]! : null;
    if (nah) { this.nahKrit = this.t; const p = pal ?? AURA; this.los = art === STILL ? KRIT_LOS_STILL : art ? KRIT_LOS : KRIT_LOS_AUGE; this.nahS = hit * this.los; if (art !== STILL) this.nahbild.baue(this.held, art, p[1], this.darfBlitzen(), this.nahS / this.tempo); } else if (krit) this.los = KRIT_LOS; if (krit && !(vorher === STILL && art !== STILL)) this.kritNaechste = (art + 1 + Math.floor(Math.random() * (this.arten - 1))) % this.arten;
    if (!this.calm && this.tempo < 2.5) { const [zx, zy] = target.at(target.size * .5); if (krit) this.kamera.fahrt(this.t + hit * this.los, zx, zy, .11, hit * (1 - this.los), .02, .3); else this.kamera.fahrt(this.t, zx, zy, away ? .02 : .04, hit, .01, .4); if (art === STILL) { this.still(hit * this.los - .17, .17); this.still(hit * this.los, hit * (1 - this.los), .72); } else if (krit && art !== 2) this.still(hit - .13, .13); }
    const from = away ? 1.36 : 1.13, v = (1.74 - from) / hit;
    this.move = { t0: this.t, from, tx, ty, hit, leave: hit + (krit ? .62 : .42) / speed, speed: v, chainFrom: away, back: .92 / Math.max(1, speed * .8), hieb: this.hieb = art === 1 ? 0 : hieb < 0 ? K_?.hieb ?? this.waehle() : hieb, krit, art, zx: target.x, folge };
    if (krit) this.durchziehen(art, target, away ?? HERO, { x: tx, y: ty }, hit, pal ?? AURA);
    if (!away) this.dust(HERO.x, HERO.y, hit * .44); if (this.waffe === 'schwert' || this.waffe === 'axt') { const mv = this.move, b = mv.leave + mv.back * .1; this.after(b, () => { if (this.move === mv) this.dust(tx, ty, 0); }); for (const [p, w] of [[.38, .9], [.46, .5], [.53, .2]] as const) this.after(mv.leave + mv.back * p, () => { if (this.move === mv) this.dust(HERO.x + w, HERO.y, 0); }); }
    return hit;
  }
  /** Welche Waffe der Held trägt. Haltung, Hiebe und Aussehen stehen in haltung.ts. */
  waffe: WaffenId = 'schwert'; private get w() { return WAFFEN[this.waffe]; } private ruht = 0; private kunst = 5; private kunstQ = -1;
  /** Ruhe: Atmen und Wind, nach ein paar ruhigen Sekunden ein Kunststück mit der Waffe. */
  private ruhe(): Haltung {
    if (this.move) { this.ruht = this.t; this.kunst = 4.5; } const q = this.t - this.ruht - this.kunst, L = this.w.kunst[this.w.kunst.length - 1]![0]; if (q > L) this.kunst += L + rnd(5, 8); if (this.waffe === 'schaufel' && q >= G_WURF && this.kunstQ < G_WURF && q < L) { const [x, y] = w2s(HERO.x, HERO.y); N.splitter(this, x - 30, y - 190, y, 12, { k: .7, kraft: .55, winkel: [-2.9, -2.1] }); N.staub(this, x + 30, y, { r: 110, al: .6, dur: .9 }); } this.kunstQ = q; return this.matt ? ruhe(SPIEL[this.waffe].matt, this.t) : this.charge >= 1 ? ruhe({ ...this.w, ruhe: SPIEL[this.waffe].sieg.at(-1)!.p as typeof this.w.ruhe }, this.t) : ruhe(this.w, this.t, q > 0 && q < L && this.heroAlive ? q : -1);
  }
  private ruhT = 0; private ruhAb = 0; private ruhN = 0; private ruhK = 5;
  /** Seine zweite Zeichnung für die Ruhe: Nach jedem Hieb, Treffer und Kunststück steht er anders da als davor. Angeschlagen, voll geladen und während eines Kunststücks nicht. */
  private zweite(): Blattpose | undefined {
    const B = SPIEL[this.waffe].steht; if (!B || !this.heroAlive) return; const neu = this.t - this.ruhT > .2; if (neu || this.kunst !== this.ruhK) { this.ruhN++; if (neu) this.ruhAb = this.t; } this.ruhT = this.t; this.ruhK = this.kunst;
    if (this.ruhN % 2 && this.t - this.ruhAb < .45 && !this.matt && this.charge < 1) return { b: 'k1' }; /* bis die Federn ruhen, sonst huscht eine falsche Zeichnung durch */ if (this.ruhN % 2 || this.matt || this.charge >= 1 || this.kunstQ > 0) return; if (this.waffe === 'schaufel' && !this.calm && this.t - this.krumeT > .5) { this.krumeT = this.t + rnd(0, .3); const [x, y] = w2s(HERO.x, HERO.y); N.splitter(this, x + 78, y - 58, y, 5, { k: .25, kraft: .12, r: [7, 14], stoff: 'krume', liegt: .5, winkel: [1.2, 1.9] }); } /* Erde rieselt ihm aus der Hand */ return B;
  } private krumeT = 0;
  private schwung = new Schwung(); private schwungT = 0; private schwungB = '';
  /** Legt die Zwischenphasen über das Blatt (schwung.ts). Bei hohem Tempo und wenn er nicht zu sehen ist, steht das Blatt für sich. */
  private heroPose(): Stand {
    const s = this.blattPose(), dt = this.t - this.schwungT; this.schwungT = this.t; const F = this.schwung; if (this.tempo > 2.5 || s.weg || s.nurHut || dt > .2) { F.frei(); return s; } if (dt <= 0 && this.letzt) return this.letzt;
    const key = `${this.move?.t0 ?? 0}|${s.blatt}`, neu = key !== this.schwungB, art = this.move ? 0 : this.treff ? 1 : 2; this.schwungB = key; if (s.wisch && !neu) return this.letzt = s; const hart = neu && (!!s.wisch || !!s.strich || art === 1 && s.blatt % 20 === 0);
    const T = this.waffe === 'schaufel' ? .72 : this.waffe === 'besen' ? 1.1 : this.waffe === 'schere' ? 1.06 : this.waffe === 'axt' ? 1.14 : this.waffe === 'trommel' ? 1.2 : 1, z0 = F.mit(s.z0, dt, art === 2 ? T * .7 : T, hart), [x, y, z, tief] = F.ort([s.x, s.y, s.z, s.tief ?? 0], dt, !!s.wisch || !!s.strich); return this.letzt = { ...s, z0, x, y, z, tief: tief > .03 ? tief : undefined };
  }
  private letzt: Stand | null = null;
  private blattPose(): Stand {
    const m = this.move; if (m) { const p = (this.t - m.t0 - m.leave) / m.back; this.ruht = this.t; this.kunst = 4.5; if (p >= 1) this.move = null; }
    return (this.move && this.blattZeit(this.move, this.t - this.move.t0)) ?? this.treffZeit() ?? this.spielZeit() ?? { z0: this.ruhe(), x: HERO.x, y: HERO.y, z: 0, blatt: Math.floor(this.t * 8), bild: this.zweite() };
  }
  /** Fast besiegt: andere Ruhe. */ matt = false; /** Der Kampf ist gewonnen, sobald er wieder steht, spielt er seinen Sieg. */ siegt = false;
  private spiel: { art: SpielArt; t0: number; n: number; /** Noch nicht freigegeben, das erste Blatt wartet. */ wartet: boolean } | null = null; private spielN = 0; private gesteT = -9;
  /** Spielt etwas aus spiel.ts. Ein Hieb oder Treffer bricht es ab, nur sein Fall bleibt. */
  spiele(art: SpielArt, wartet = false): void {
    if (this.spiel?.art === 'fall' || art === 'auftritt' && (this.calm || this.tempo > 2.5)) return; if (art === 'geste') { if (this.move || this.treff || this.spiel || !this.heroAlive || this.calm || this.t - this.gesteT < .8) return; this.gesteT = this.t; }
    if (art === 'auftritt' && this.spiel?.wartet) { this.spiel.wartet = false; this.spiel.t0 = this.t; sfx.held(this.waffe, art); return; } this.spiel = { art, t0: this.t, n: ++this.spielN, wartet }; this.gezeigt = ''; if (!wartet) sfx.held(this.waffe, art);
  }
  /** Er fällt, jeder auf seine Art. */ faellt(): void { if (!this.heroAlive) return; this.heroAlive = false; this.move = null; this.treff = null; this.spiele('fall'); this.after(1.2, () => { this.dimTo = 1; }); }
  private spielZeit(): Stand | null {
    if (this.siegt && this.heroAlive && this.spiel?.art !== 'sieg') this.spiele('sieg'); const T = this.spiel; if (!T) return null; if (T.wartet) T.t0 = this.t; const q = this.t - T.t0, F = folge(SPIEL[this.waffe][T.art], q); this.ruht = this.t; this.kunst = 4.5; if (!F) { this.spiel = null; return null; }
    const { k, i } = F, b = F.b as Spielblatt, x = HERO.x + wert(b.w, k), S: Stand = { z0: typeof b.p === 'number' ? this.w.ruhe : b.p, x, y: HERO.y, z: wert(b.z, k), blatt: 500 + T.n % 2 * 40 + i, kerzen: wert(b.kerzen, k, 1), aura: wert(b.aura, k, 1), nurHut: b.nurHut, tief: b.tief, weg: b.weg, bild: b.bild };
    if (b.strich && !this.calm) S.strich = [{ x: x + 1.1, y: HERO.y }, { x, y: HERO.y }]; if (!T.wartet) this.tut(b, `s${T.n}|${i}`, S, S, F.dauer); return S;
  }
  /** Der Held steckt ein. schwer 0..1, ab .5 der schwere Ablauf. Wie er einsteckt, steht je Held in ablauf.ts. Ein eigener Hieb läuft bis kurz nach seinem Einschlag durch, danach holt ihn ein Treffer aus dem Rückweg. Viele kleine Treffer hintereinander zählen als einer. */
  private treff: { t0: number; k: number; art: 0 | 1 | 2; weicht: boolean; n: number; /** Wo er stand, Abstand zum Platz. */ von: { x: number; y: number } } | null = null; private treffN = 0; /** Treffer auf den Schild, jedem zweiten weicht er aus. */ private schildN = 0; private treffT = -9;
  /** Liefert false, wenn der Treffer in einem eben gezeigten untergeht und nur klein aufblitzen soll. */ getroffen(k: number, block = false): boolean {
    if (!this.heroAlive) return true; const neu = this.t - this.treffT > .34 || this.t - this.treffT < .001 || k >= .5 && this.t - this.treffT > .2; if (neu) this.treffT = this.t; const q = this.treff ? this.t - this.treff.t0 : 9, T = this.treff, art = block ? 2 : k >= .5 ? 1 : 0, m = this.move;
    const blitz = neu && !this.calm && this.darfBlitzen(); if (blitz && this.t < this.sachtBis) this.mod(this.hero, .2, (p, _, o) => { o.wh = Math.max(o.wh, .42 * (1 - p)); }); /* gewöhnlicher Bosshieb: glimmt nur auf */ else if (blitz) { this.mod(this.hero, .06, (_, _q, o) => { o.wh = 1; }); this.halt(art === 1 ? .10 : art === 2 ? .04 : .06); }
    if (m && (!neu || this.t - m.t0 < m.hit + .2)) { this.mod(this.hero, .26, (p, _, o) => { const a = Math.sin(Math.PI * Math.min(1, p * 1.7)) * (1 - p) * (neu ? 1 : .4); o.x -= .55 * (.5 + k) * a; o.rot -= .10 * (.5 + k) * a; }); return neu; }
    if (T && q > .01 && q < (T.art === 1 ? 1.24 : .74) && !(art === 1 && T.art !== 1)) return neu;
    this.move = null; this.spiel = null; this.treff = { t0: this.t, k, art, weicht: art === 2 && !!ABLAUF[this.waffe].weicht && this.schildN++ % 2 === 1, n: ++this.treffN, von: m ? { x: this.hero.x - HERO.x, y: this.hero.y - HERO.y } : { x: 0, y: 0 } }; this.gezeigt = ''; return neu;
  }
  private treffZeit(): Stand | null {
    const T = this.treff; if (!T) return null; const q = this.t - T.t0, F = folge(T.weicht ? ABLAUF[this.waffe].weicht! : ABLAUF[this.waffe].treff[T.art], q); this.ruht = this.t; this.kunst = 4.5; if (!F) { this.treff = null; return null; }
    const s = this.calm ? .5 : 1, { b, k, i } = F, r = (1 - clamp(q / .45)) ** 2, x = HERO.x + wert(b.w, 1 - (1 - k) ** 2) * s * (T.art === 1 ? .72 : 1) /* sonst rutscht er in seine Gefährten */ + T.von.x * r, y = HERO.y + T.von.y * r, S: Stand = { z0: typeof b.p === 'number' ? this.w.ruhe : b.p, x, y, z: wert(b.z, k) * s, blatt: 400 + T.n % 2 * 40 + i, hut: wert(b.hut, k), bild: b.bild, zu: i < 2 && T.art !== 2 };
    if (b.strich && s === 1) S.strich = [{ x: x + 1.1, y }, { x, y }]; this.tut(b, `t${T.n}|${i}`, S, S, F.dauer); return S;
  }
  /** Fußpunkt des Helden auf dem Schirm, solange er unterwegs ist. */ heldOrt: [number, number] = [0, 0]; get unterwegs(): boolean { return !!this.move || !!this.treff || !!this.spiel; }
  private gezeigt = '';
  /** Löst aus, was zu einem Blatt gehört, genau einmal. */
  private tut(b: Blatt, key: string, von: { x: number; y: number }, bis: { x: number; y: number }, dauer: number): void { if (key === this.gezeigt) return; this.gezeigt = key; if (b.tut && !this.calm) zeichen(this, b.tut, von, bis, wert(b.z, 0), dauer); }
  /** Setzt ein Blatt aus ablauf.ts um. A, E: Anfang und Ende des Wegs. ab: erste Nummer der Blätter dieses Abschnitts. */
  private stelle(F: NonNullable<ReturnType<typeof folge>>, m: HeroMove, A: { x: number; y: number }, E: { x: number; y: number }, ab: number, sek: number): Stand {
    const { b, i, k } = F, h = b.h ?? m.hieb, z = typeof b.p === 'number' ? haltung(this.w, h, b.p) : b.p, ort = (w: number) => b.an !== undefined ? { x: m.zx + b.an, y: m.ty } : { x: A.x + (E.x - A.x) * w, y: A.y + (E.y - A.y) * w }, w = wert(b.w, k), o = ort(w);
    this.tut(b, `${m.t0}|${ab + i}`, ort(wert(b.w, 0)), ort(wert(b.w, 1)), F.dauer * sek);
    const alt = b.an !== undefined ? { x: m.zx - b.an, y: m.ty } : A; return { z0: z, ...o, z: wert(b.z, k), blatt: ab + i, hieb: h, ...(b.strich ? { strich: [alt, o] } : {}), ...(b.wisch ? { wisch: true } : {}), ...(b.dehn ? { dehn: b.dehn } : {}), ...(b.tief ? { tief: b.tief } : {}), ...(b.weg ? { weg: true } : {}), ...(b.bild ? { bild: b.bild } : {}) } as Stand;
  }
  /** Kritische Hiebe haben drei Abläufe: 0 quer durchs Feld, 1 senkrecht aus der Luft, 2 viele Schnitte aus allen Richtungen. Erst Linien und Stille, beim Einschlag reißt das Bild entlang der Linien auf. */
  private durchziehen(art: number, ziel: Actor, von: { x: number; y: number }, bis: { x: number; y: number }, hit: number, pal: Pal): void {
    const [ax, ay] = w2s(von.x, von.y, .95), [bx, by] = w2s(bis.x, bis.y, .95), [zx, zy] = ziel.at(ziel.size * .5), los = hit * this.los, rest = hit - los;
    const linie = (x: number, y: number, w: number, ab: number, dauer: number, b = 2.6) => { const c = Math.cos(w), s = Math.sin(w); this.run(hit + .02 - ab, (q, p) => { const a = -1250, e = a + 2500 * Math.min(1, q / Math.max(.03, dauer)); this.r.front.seg(K.LINE, x + c * a, y + s * a, x + c * e, y + s * e, b * (1 - .45 * p), 5, [1, 1, 1], pal[1], pal[2], 1); }, ab); };
    const STILLE = art === STILL, L: Riss[] = art === 1 ? [{ x: zx, y: zy, w: Math.PI / 2 + .10 }] : art === 2 ? [{ x: zx, y: zy, w: -.42 }, { x: zx, y: zy, w: .62 }] : [{ x: (ax + bx) / 2, y: (ay + by) / 2, w: Math.atan2(by - ay, bx - ax) - .07 }];
    if (art === 2) { for (let i = 0; i < 7; i++) { const l = i < 2 ? L[i]! : { x: zx + rnd(-130, 130), y: zy + rnd(-70, 60), w: rnd(-1.3, 1.3) }; linie(l.x, l.y, l.w, los + rest * .72 * i / 7, rest * .1, i < 2 ? 2.8 : 1.6); } } else linie(L[0]!.x, L[0]!.y, L[0]!.w, STILLE ? hit - .1 : art === 1 ? hit - rest * .26 : los, STILLE ? .04 : rest * (art === 1 ? .2 : .3), STILLE ? 1.8 : 2.6);
    // Erst stehen die Impact-Frames, dann reißt das Bild auf und die Kamera fällt zurück. Während des Stillstands läuft die Uhr mit einem Zehntel.
    this.kritLinien = L; this.kritHalt = this.nahNeu ? KRIT_BILD : KRIT_BILD_KURZ; const steht = this.tempo < 2.5 ? this.kritHalt * .1 : 0;
    if (!this.calm) { this.after(hit + steht, () => { if (!this.schneidet) { this.kamera.ruck(this.t, this.waffe === 'schaufel' ? 1.57 : -.5, 46); this.shake(22); return; } /* nur Klingen zerschneiden das Bild */ this.riss = { L, t0: this.t, c: pal[1], k: art === 2 ? .62 : 1 }; }); if (this.nahNeu) this.after(hit + steht, () => { this.stoss(.04, zx, zy); this.shake(20); this.welle(zx, zy, 760, 26, .42); }); }
  }
  private riss: { L: Riss[]; t0: number; c: V3; k: number } | null = null; private kritArt = 0; /** Steht vorher fest, weil die Augen mehr Zeit brauchen. */ private kritNaechste = Math.floor(Math.random() * ARTEN); /** Wie viele Abläufe es gibt. Den stillen Schnitt kann nur das Schwert. */ private get arten(): number { return this.waffe === 'schwert' ? ARTEN + 1 : ARTEN; } /** Der eben gestartete Hieb ist der stille Schnitt. */ get stiller(): boolean { return this.nahNeu && this.kritArt === STILL; } private los = KRIT_LOS;
  // Nahaufnahme vor dem kritischen Hieb, nur ab und zu, damit sie etwas Besonderes bleibt.
  private nahbild = new Nahbild(HELDEN.prinz.augen, HELDEN.prinz.schein); private nahKrit = -1e9; private nahS = 1; private nahAn = false;
  /** Zeigt der nächste kritische Hieb die Nahaufnahme? Davon hängt ab, wie lange er ausholt. */
  nahBereit(): boolean | 'auge' { return !this.calm && this.tempo <= 2.5 && this.t - this.nahKrit > 8 * this.tempo && (this.kritNaechste === 0 || this.kritNaechste === STILL ? 'auge' : true); }
  /** Wann in der eben gestarteten Nahaufnahme etwas aufblitzt, in Sekunden. */ get nahBlitz(): number { return this.kritArt === 0 ? this.nahS * AUF : .05; }
  get kritLos(): number { return this.los; }
  /** Hat der eben gestartete Hieb eine Nahaufnahme? */ get nahNeu(): boolean { return this.t - this.nahKrit < .01; }
  private nahaufnahme(): void { const c = document.querySelector<HTMLCanvasElement>('#nah'); if (!c) return; const q = this.kritArt === STILL ? -1 : (this.t - this.nahKrit) / this.nahS, an = q >= 0 && this.nahbild.zeichne(c, q); if (an !== this.nahAn) { this.nahAn = an; c.hidden = !an; } }
  private kritZeit(m: HeroMove, q: number): Stand | null {
    if (q >= m.leave) return null; const u = q / m.hit, W = this.w, von: { x: number; y: number } = m.chainFrom ?? HERO, da = { x: m.tx, y: m.ty }, n = q - m.hit, L = (m.leave - m.hit) / .62, rest = (u - this.los) / (1 - this.los);
    if (u < .09 && !m.chainFrom) return { z0: haltung(W, 1, 1.2), ...von, z: 0, blatt: 1 }; if (u < this.los) return { z0: W.krit[0]!, ...von, z: 0, blatt: 2 };
    const K_ = ABLAUF[this.waffe].krit[m.art]!; return n < 0 ? this.stelle(folge(K_.vor, Math.min(.999, rest))!, m, von, da, 200, m.hit * (1 - this.los)) : this.stelle(folge(K_.nach, Math.min(.999, n / (.62 * L)))!, m, von, da, 230, .62 * L);
  }
  /** Der Hieb als Folge gezeichneter Blätter statt fließender Bewegung. Was wann steht, sagt je Held ablauf.ts. */
  private blattZeit(m: HeroMove, q: number): Stand {
    const K_ = m.krit ? this.kritZeit(m, q) : null; if (K_) return K_; const da = { x: m.tx, y: m.ty }, von = m.chainFrom ?? HERO, W = ABLAUF[this.waffe];
    if (q < m.hit) return this.stelle(folge(m.chainFrom ? W.kette[(m.folge - 1) % W.kette.length]!.b : W.anlauf[m.hieb % W.anlauf.length]!, Math.min(.999, q / m.hit))!, m, von, da, m.chainFrom ? 20 : 1, m.hit);
    if (q < m.leave) return this.stelle(folge(W.nachHieb?.[m.hieb] ?? W.nach, q - m.hit)!, m, da, da, 40, 1);
    return this.stelle(folge(W.rueck, clamp((q - m.leave) / m.back, 0, .999))!, m, da, HERO, 60, m.back);
  }
  /** Lichtspur, die genau dem Weg der Klinge folgt. Mit dem Build wird sie größer und mehrfarbig. */
  private schweif(): void {
    const m = this.move; if (!m || m.krit || ABLAUF[this.waffe].ohneBogen?.includes(m.hieb)) return; const q = this.t - m.t0, nach = q - m.hit, vor = m.hit * .12; if (nach > .2 || nach < -vor) return; const N = 26, P: [[number, number], [number, number]][] = [], k = this.macht;
    const kopf = Math.min(1.80, 1.5 + .24 * (nach + vor) / vor), ab = 1.48 + (kopf - 1.48) * clamp((nach - .03) / .17); const [x, y] = w2s(m.tx, m.ty, m.chainFrom ? 0 : wert(ABLAUF[this.waffe].anlauf[m.hieb]?.at(-1)?.z, 1)); for (let i = 0; i <= N; i++) { const H = haltung(this.w, m.hieb, ab + (kopf - ab) * i / N), [u, v] = klinge(H, this.w); P.push([[x + u[0], y + u[1]], [x + v[0], y + v[1]]]); }
    if (P.length < 4) return; const al = nach > 0 ? Math.max(0, 1 - nach / .2) : 1, weit = (f: number, g: number): typeof P => P.map(([a, b]) => [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]]), A = this.r.add;
    A.band(K.SPUR, weit(-.5 - .5 * k, 1.02 + .3 * k), [m.t0 % 50], ...(this.klinge ?? AURA), 1.15 * al);
    if (k > .22) A.band(K.SPUR, weit(-.2, 1.5 + .9 * k), [m.t0 % 50 + 7, 1], [1, 1, 1], this.klinge?.[1] ?? [.42, .5, 1], this.klinge?.[2] ?? [.10, .14, .9], .9 * al);
    if (k > .55) A.band(K.SPUR, weit(.3, 2.3 + .7 * k), [m.t0 % 50 + 13, 1], [1, .96, .82], [1, .72, .30], [.62, .16, .42], .55 * al);
    const s = P[P.length - 1]![1]; this.r.lights.push({ x: s[0], y: s[1], r: 420 + 300 * k, s: .8 * al, c: this.wer.schein.licht });
  }
  private nahT = -1e9;
  /** Selten und nur bei starkem Build: kurzer Blick in die Augen, bevor er zuschlägt. Liefert die Sekunden, die das dauert, oder 0. */
  blick(pal: Pal): number {
    if (this.macht < .3 || this.calm || this.tempo > 1.5 || this.move || this.t - this.nahT < 24) return 0; this.nahT = this.t; const box = document.querySelector<HTMLElement>('#blick'); if (!box) return 0;
    const rgb = pal[1].map(v => Math.round(255 * v)).join(','); (this.blickFilm ??= new Augenfilm(1920, 380, false, this.wer.augen)).neu(); this.blickF = pal[1]; this.blickNeg = this.darfBlitzen(); box.style.setProperty('--c', rgb); this.blickT = this.t; return BLICK_S;
  }
  private blickT = -1e9; private blickFilm?: Augenfilm; private blickF: V3 = [1, 1, 1]; private blickNeg = false;
  /** Läuft mit der Spieluhr, damit Pause und Tempo auch hier gelten. */
  private blickBild(): void { const box = document.querySelector<HTMLElement>('#blick'); if (!box) return; const q = (this.t - this.blickT) / BLICK_S; if (q < 0 || q > 1) { if (!box.hidden) box.hidden = true; return; } box.hidden = false; const e = 1 - (1 - clamp(q / .12)) ** 3, a = clamp((q - .92) / .08); box.style.setProperty('--h', String(e * (1 - a * a))); this.blickFilm!.zeichne(box.querySelector('canvas')!.getContext('2d')!, q, BLICK_S, this.blickF, this.blickNeg); }

  /** Aura um den Helden, wächst mit dem Build. */
  private aura(x: number, y: number, da = 1): void {
    if (da < .05) return; const k = this.macht * da, w = this.move ? 1.25 : 1, C = this.wer.schein.klinge; this.r.add.glow(x, y + 4, 150 + 90 * k, C[2], (.14 + .26 * k) * w * da, .16); this.r.lights.push({ x, y: y - 90, r: 330 + 260 * k, s: (.12 + .22 * k) * da, c: this.wer.schein.licht });
    const n = Math.floor((3 + 7 * k) * da); for (let i = 0; i < n; i++) { const z = this.t * (.35 + .07 * (i % 4)) + i * .618, f = z % 1, sd = Math.floor(z) * 7.3 + i * 3.1, px = x + 80 * Math.sin(sd) + 14 * Math.sin(this.t * 2 + i), py = y - 60 - 230 * f; this.r.lines.seg(K.LINE, px, py, px + 2 * Math.sin(i), py - 3 - 3 * k, 1.3 * (1 - f) + .4, 7, ...C, .8 * Math.sin(Math.PI * f)); } // Funken im Rauch
  }

  // ---------- Effekte ----------
  bolt(pts: [number, number][], pal: Pal, amp: number, w: number, jag: number, branches: number): void {
    const L = this.r.lines;
    const put = (P: [number, number][], w0: number, a: number) => { for (let i = 0; i + 1 < P.length; i++) L.seg(K.LINE, P[i]![0], P[i]![1], P[i + 1]![0], P[i + 1]![1], w0, 10 + w0 * 7, pal[0], pal[1], pal[2], a); };
    for (let i = 0; i + 1 < pts.length; i++) {
      const M = weg(pts[i]!, pts[i + 1]!, jag, 13); put(M, w, amp);
      const len = Math.hypot(pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1]), ang = Math.atan2(pts[i + 1]![1] - pts[i]![1], pts[i + 1]![0] - pts[i]![0]);
      for (let b = 0; b < branches; b++) { const p = M[Math.floor(rnd(.1, .86) * (M.length - 1))]!, a = ang + (Math.random() < .5 ? -1 : 1) * rnd(.35, 1), l = len * rnd(.08, .26), e: [number, number] = [p[0] + l * Math.cos(a), p[1] + l * Math.sin(a)]; put(weg(p, e, jag * 1.2, 12), w * .34, amp * .85); }
    }
  }
  sparks(x: number, y: number, n: number, pal: Pal, o: { sp?: [number, number]; ang?: [number, number]; life?: [number, number]; grav?: number; w?: number; drag?: number } = {}, delay = 0): void {
    const sp = o.sp ?? [200, 1000], ang = o.ang ?? [0, 6.28], life = o.life ?? [.2, .65], g = o.grav ?? 900, d = o.drag ?? 3.1, w = o.w ?? 3;
    const P = Array.from({ length: Math.ceil(n * 1.5) }, () => { const a = rnd(...ang); return { c: Math.cos(a), s: Math.sin(a), v: rnd(...sp), l: rnd(...life), w: (.3 + .85 * Math.random() ** 2.6) * w, z: rnd(.014, .024) }; });
    this.run(life[1], q => { for (const p of P) { if (q > p.l) continue; const f = (z: number) => { const k = p.v * (1 - Math.exp(-d * z)) / d; return [x + p.c * k, y + p.s * k + g * z * z / 2] as const; }; const a = f(Math.max(0, q - p.z)), b = f(q), k = 1 - q / p.l; this.r.lines.seg(K.FUNKE, a[0], a[1], b[0], b[1], Math.max(.7, p.w * k), 8, pal[0], pal[1], pal[2], Math.min(1, k * 2.2)); } }, delay);
  }
  dust(wx: number, wy: number, delay: number): void {
    const [x, y] = w2s(wx, wy), s = rnd(0, 50);
    this.run(.5, (q, p) => { for (let i = 0; i < 4; i++) { const r = 34 + 70 * q; this.r.img.box(K.SMOKE, x + (i - 1.5) * (26 + 120 * q), y - 6 - 14 * q, r, r * .7, 1, 1, [i + s], [.33, .28, .34], undefined, undefined, .5 * (1 - p)); } }, delay);
  }
  smoke(x: number, y: number, dur: number, col: V3, al: number, r0: number, rise: number): void {
    const s = rnd(0, 90); this.run(dur, (q, p) => { for (let j = 0; j < 3; j++) { const r = r0 + 75 * q; this.r.front.box(K.SMOKE, x + (j - 1) * 30, y - 30 - rise * q - j * 18, r, r, 1, 1, [s + j], col, undefined, undefined, al * (1 - p) * Math.min(1, q * 8)); } });
  }
  flash(x: number, y: number, r: number, c: V3, amp: number, dur: number, light = 0, delay = 0, sq = 1): void {
    this.run(dur, (q, p) => { const k = (1 - p) ** 1.6 * (this.calm ? .55 : 1); this.r.add.glow(x, y, r, c, amp * k, sq); if (light) this.r.lights.push({ x, y, r: 620, s: light * k, c }); }, delay);
  }
  ring(x: number, y: number, r0: number, r1: number, c: V3, dur: number, sq = .42, amp = 1.2, delay = 0): void {
    this.run(dur, (q, p) => { const r = r0 + (r1 - r0) * (1 - Math.exp(-p * 3.2)); this.r.add.box(K.RING, x, y, r * 1.2, r * 1.2 * sq, 1.2, 1.2, [.05 + 8 / r], c, undefined, undefined, amp * (1 - p)); }, delay);
  }
  /** art: 0 von oben, 1 von unten, 2 flacher Wirbel. */
  slash(a: Actor, big: boolean, pal: Pal = GOLD, art = 0): void {
    const [x, y] = a.at(a.size * .5); pinselhieb(this, x, y, a.at(0)[1], (a.left ? -1 : 1) * [.55, -.5, .1][art]! + (a.left ? Math.PI : 0), pal, big ? 1.15 : .72);
  }
  flinch(a: Actor, k: number, white = true): void {
    if (white && a === this.glimmt && this.t < this.glimmtBis) { white = false; this.mod(a, .5, (p, _, o) => { o.wh = Math.max(o.wh, .30 * (1 - p) ** 2); }); }
    if (a !== this.hero && !this.calm) { if (this.rest > .02) this.bebt.set(a.key, { t0: performance.now(), dur: Math.min(520, this.rest * 1000 / this.tempo), k: Math.min(1.5, k) }); if (white) this.mod(a, .1, (_, q, o) => { if (q > .042) { o.wh = 0; o.tint = [.01, .01, .03, .95]; } else o.wh = 1; }, .001); }
    if (a === this.hero && !this.getroffen(k > .9 ? .7 : .3)) { white = false; k *= .3; }
    if (a !== this.hero && !a.dead && (!a.clip || a.clip.n === 't' || clipOver(a.clip, this.t))) a.clip = { n: 't', t0: this.t, hit: WESEN[a.sprite] ? .13 + .07 * Math.min(2, k) : .13, back: this.r.hatGegner(a.sprite) ? .52 : .13, hold: 0 };
    if (white && zucken(this, a, k)) return;
    const d = a.left ? -1 : 1; this.mod(a, .45, (p, q, o) => { o.x += d * .45 * k * Math.exp(-q * 8); o.rot += d * .14 * k * Math.exp(-q * 9) * Math.cos(q * 26); if (white && q < .07 && !this.calm) o.wh = 1; });
  }
  /** Kettenblitz der Priesterin: vom Schirm zum ersten Ziel und weiter. */
  arc(from: () => [number, number], to: Actor[], stagger: number, hold: number, pal: Pal = ICE): void {
    const pts = to.map(a => a.at(a.size * .5));
    pts.forEach((b, i) => {
      const t0 = i * stagger; this.run(.13 + hold + (pts.length - 1 - i) * stagger, (q) => {
        const p = clamp(q / .13), a = i ? pts[i - 1]! : from(), n = i ? 5 : 9, C: [number, number][] = [];
        for (let k = 0; k <= Math.max(1, Math.round(n * p)); k++) { const u = k / n; C.push(i ? [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 46 * Math.sin(Math.PI * u)] : [a[0] + (b[0] - a[0]) * u, (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * (Math.min(a[1], b[1]) - 215) + u * u * b[1]]); }
        const am = q < .25 ? 1.1 : .6; for (let k = 1; k < C.length - 1; k++) { C[k]![0] += rnd(-9, 9); C[k]![1] += rnd(-9, 9); } this.bolt(C, pal, am, 5.5, .13, 0); this.bolt(C, pal, am * .6, 2, .22, Math.random() < .5 ? 1 : 0);
        const h = C[C.length - 1]!; if (p < 1) this.r.add.glow(h[0], h[1], 120, [.6, .85, 1], 2.4);
        else { const k = Math.exp(-(q - .13) * 8); this.r.add.glow(b[0], b[1], 170, [.3, .6, 1], 2.2 * k + .3); this.r.lights.push({ x: b[0], y: b[1] - 20, r: 520, s: 1.8 * (.35 + .65 * k), c: [.22, .52, 1] }); for (let j = 0; j < 3; j++) { const a1 = rnd(0, 6.28), a2 = a1 + rnd(.8, 2); this.bolt([[b[0] + 44 * Math.cos(a1), b[1] + 62 * Math.sin(a1)], [b[0] + 44 * Math.cos(a2), b[1] + 62 * Math.sin(a2)]], pal, .75, 2, .28, 0); } }
      }, t0);
      this.sparks(b[0], b[1], 36, pal, { sp: [250, 1200], grav: 500, drag: 2.8, life: [.2, .6] }, t0 + .13); this.after(t0 + .13, () => this.shake(6));
    });
  }
  priestCharge(a: Actor, dur: number): void {
    this.act(a, .16, .35, Math.max(.1, dur - .3));
    this.run(dur, (q) => {
      const ch = Math.min(1, q * 7) * (1 - seg(q, dur - .2, dur)), [tx, ty] = this.priestTip(a); const R = 170, R_ = this.r;
      R_.add.box(K.SWIRL, tx, ty, R, R * .62, R, R, [], ...ICE, ch); R_.add.glow(tx, ty, 130, [.25, .5, 1], ch); R_.add.glow(tx, ty, 34, [.8, .95, 1], 2.6 * ch); R_.lights.push({ x: tx, y: ty + 40, r: 520, s: 1.7 * ch, c: [.22, .5, 1] });
      for (let j = 0; j < 4; j++) { const an = rnd(0, 6.28), l = rnd(50, 135) * ch; this.bolt([[tx, ty], [tx + l * Math.cos(an), ty + l * Math.sin(an) * .8]], ICE, .7 * ch, 1.8, .22, 0); }
    });
  }
  /** Schirmspitze in der gehobenen Haltung. */
  priestTip(a: Actor): [number, number] { return w2s(a.x + TIPX, a.y + TIPY, TIPZ); }
  /** Lichtstrom zwischen zwei Punkten, etwa Heilung vom Gegner zum Helden. */
  stream(a: [number, number], b: () => [number, number], pal: Pal, n: number, dur: number, delay = 0): void {
    // Drei Zungen flechten sich umeinander und treffen gemeinsam ein. Der Kopf leuchtet und wirft sein Licht auf den Boden, über den er zieht
    const Z = Array.from({ length: Math.min(4, 2 + Math.round(n / 14)) }, (_, i) => ({ d: .05 * i, o: i ? rnd(-150, 10) : -50, j: rnd(18, 40) * (i % 2 ? -1 : 1), s: rnd(0, 6.28), w: i ? rnd(9, 15) : 21 })), M = 18; let vor = 0;
    this.run(dur, (q, p) => { const e = b(), D = Math.hypot(e[0] - a[0], e[1] - a[1]), nah = clamp(D / 260); for (const z of Z) {
      const f = (v: number): [number, number] => { const u = ease(clamp(v)), h = Math.sin(Math.PI * u); return [a[0] + (e[0] - a[0]) * u, a[1] + (e[1] - a[1]) * u + (z.o * h + z.j * Math.sin(u * 9 + z.s) * h) * nah]; };
      const k = (p - z.d) / (.72 - z.d * .5), kopf = clamp(k), ende = clamp(k - .38); if (k <= 0 || ende >= 1 || kopf - ende < .01) continue; const an = 1 - clamp((k - 1) / .38), P: [[number, number], [number, number]][] = [];
      for (let i = 0; i <= M; i++) { const v = ende + (kopf - ende) * i / M, m = f(v), n0 = f(v - .012), n1 = f(v + .012), dx = n1[0] - n0[0], dy = n1[1] - n0[1], l = Math.hypot(dx, dy) || 1, w = z.w * 2.1 * (.35 + .65 * i / M); P.push([[m[0] + dy / l * w, m[1] - dx / l * w], [m[0] - dy / l * w, m[1] + dx / l * w]]); }
      const h = f(kopf); this.r.add.band(K.SCHWEIF, P, [z.s * .15, D * (kopf - ende), 1], ...pal, an); if (k < 1) { this.r.add.glow(h[0], h[1], z.w * 3.2, pal[1], .75); this.r.add.glow(h[0], h[1], z.w * 1.1, pal[0], 1.2); if (z === Z[0]) { this.r.lights.push({ x: h[0], y: h[1], r: 430, s: .95, c: pal[1] }); if (q - vor > .035) { vor = q; this.sparks(h[0], h[1], 2, pal, { sp: [20, 170], grav: 260, life: [.2, .55], w: 2.2 }); } } }
    } }, delay);
  }
  heal(a: Actor, delay = 0): void {
    const [x, y] = w2s(a.x, a.y), M = 16, Z = [0, 1, 2].map(i => ({ w: i * 2.09 + rnd(-.3, .3), d: i * .09, b: rnd(13, 20), h: rnd(230, 310), s: rnd(0, 6) })); // drei Lichtbänder winden sich an ihm hoch
    this.run(1, (_, p) => { for (const z of Z) { const k = (p - z.d) * 1.75, kopf = clamp(k), ende = clamp(k - .55); if (k <= 0 || ende >= 1 || kopf - ende < .02) continue;
      const f = (v: number): [number, number] => { const w = z.w + v * 5.2, r = 84 * (1 - .45 * v); return [x + Math.cos(w) * r, y - 6 - z.h * v ** .85 + Math.sin(w) * r * .24]; }, P: [[number, number], [number, number]][] = [];
      for (let i = 0; i <= M; i++) { const v = ende + (kopf - ende) * i / M, m = f(v), n = f(v + .015), dx = n[0] - m[0], dy = n[1] - m[1], l = Math.hypot(dx, dy) || 1, w = z.b * (.35 + .65 * i / M); P.push([[m[0] + dy / l * w, m[1] - dx / l * w], [m[0] - dy / l * w, m[1] + dx / l * w]]); }
      this.r.add.band(K.SCHWEIF, P, [z.s, 420 * (kopf - ende), 1], ...LEAF, .8 * (1 - clamp((k - 1) / .5))); }
      const s = Math.sin(Math.PI * p); this.r.add.glow(x, y - 90, 170, [.35, .9, .35], .5 * s); this.r.lights.push({ x, y: y - 90, r: 420, s: 1.1 * s, c: [.45, 1, .45] }); }, delay);
  }
  shieldUp(a: Actor): void { const [x, y] = w2s(a.x, a.y, 1.35); this.flash(x, y, 190, [.1, .8, .75], 1.1, .45, 1.3); this.ring(x, y, 60, 150, [.2, 1, .9], .4, 1, 1.0); }
  shards(from: Actor, to: Actor[]): void {
    const [x, y] = w2s(from.x, from.y, 1.35), T = to.map(a => a.at(a.size * .5)); this.flash(x, y, 260, [.3, .95, .9], 2, .3, 2); this.sparks(x, y, 40, TEAL, { sp: [200, 900] });
    const P = Array.from({ length: 34 }, (_, i) => ({ t: T[i % Math.max(1, T.length)]!, o: rnd(-70, 70), d: rnd(0, .1), w: rnd(5, 12) }));
    this.run(.36, q => { for (const p of P) { const k = clamp((q - p.d) / .24); if (k <= 0 || k >= 1) continue; const px = x + (p.t[0] - x) * k, py = y + (p.t[1] + p.o - y) * k, a = Math.atan2(p.t[1] + p.o - y, p.t[0] - x); this.r.front.seg(K.SHARD, px - 22 * Math.cos(a), py - 22 * Math.sin(a), px, py, p.w, p.w * .5 + 1, [.35, .95, .9], TEAL[1], TEAL[2], 1); this.r.lines.seg(K.LINE, px - 60 * Math.cos(a), py - 60 * Math.sin(a), px, py, 2, 14, ...TEAL, .7); } });
    this.after(.24, () => { for (const p of T) { this.flash(p[0], p[1], 130, [.3, .95, .9], 1.5, .25, 1); this.sparks(p[0], p[1], 16, TEAL, { sp: [150, 800] }); } this.shake(9); });
  }
  /** Truppe springt ein Ziel an und kehrt zurück. */
  lunge(a: Actor, to: Actor, hit: number, back = .32, high = 1.3, vorn = 0): void {
    this.act(a, hit, back); const gap = (to.left ? 1 : -1) * (.9 + to.size * .28 + vorn), tx = to.x + gap - a.x, ty = to.y - a.y - .05;
    this.mod(a, hit + back + .1, (_, q, o) => { const out = q < hit, p = out ? ease(clamp(q / hit)) ** 1.3 : 1 - ease(clamp((q - hit - .1) / back)); o.x += tx * p; o.y += ty * p; o.z += high * 4 * p * (1 - p) * (out ? 1 : .6); o.rot += (a.left ? 1 : -1) * (out ? .09 * Math.sin(p * 3.1) : -.03 * p); o.hi = 1; });
  }
  /** Das Bild reißt entlang schräger Linien auf, wenn der Spiegel bricht. */
  zerreissen(x: number, y: number, c: V3): void { if (!this.calm) this.riss = { L: [{ x, y, w: -.52 }, { x, y, w: .74 }], t0: this.t, c, k: .8 }; }
  /** Aus dem Spiegel tritt der Held selbst, dunkel und seitenverkehrt, und schlägt mit der Karte zu, die zuletzt gespielt wurde. */
  doppel(aus: Actor, ziel: Actor, hit: number, c: V3): void {
    const S = Math.max(.6, 1.2 * this.r.quality), [hx, hy] = w2s(this.hero.x, this.hero.y), art = Math.floor(rnd(0, 3)); [1.36, 1.86].forEach((q, i) => this.r.heroPic(HB.n + i, this.held.male(haltung(this.w, art, q), hx, hy, 0, this.t, S, HB, 0)));
    const nah = { x: ziel.x + 2.5, y: ziel.y }, da = { x: aus.x - .5, y: aus.y - .3 }, dunkel: [number, number, number, number] = [c[0] * .14, c[1] * .14, c[2] * .16, .92], raus = hit * .62, bleibt = .34;
    const bild = (k: number, wx: number, wy: number, z: number, al: number, ghost: number, wh = 0) => { const [x, y] = w2s(wx, wy, z), sy = w2s(wx, wy)[1]; this.r.sprites.push({ atlas: 'hero', f: String(HB.n + k), x, y, z: sy, rot: 0, sq: 1, scale: 1, flip: -1, al, hi: 1, wh, die: 0, tint: dunkel, rim: c, left: false, ghost }); this.r.lights.push({ x, y: y - 90, r: 380, s: .8 * al, c }); this.r.add.glow(x, y + 4, 130, c, .30 * al, .2); };
    this.run(hit + bleibt, q => {
      if (q < raus) { const p = clamp(q / (raus * .7)), e = 1 - (1 - p) ** 3; bild(0, da.x - 1.1 * e, da.y - .3 * e, 0, clamp(p * 1.6), 0); return; }
      if (q < hit) { const p = (q - raus) / (hit - raus), n = 5; for (let i = 0; i < n; i++) { const f = p * (i + 1) / n; bild(0, da.x - 1.1 + (nah.x - da.x + 1.1) * f, da.y + (nah.y - da.y) * f, .6 * Math.sin(Math.PI * f), 1, i === n - 1 ? 0 : .2 + .1 * i); } return; }
      const n = q - hit; bild(1, nah.x, nah.y, 0, 1 - clamp((n - .2) / .14), 0, n < .04 && !this.calm ? 1 : 0);
    });
    this.after(hit + .22, () => { const [x, y] = w2s(nah.x, nah.y, 1.2), P = Array.from({ length: 26 }, () => ({ x: x + rnd(-45, 45), y: y + rnd(-95, 85), a: rnd(0, 6.28), v: rnd(60, 360), w: rnd(5, 13) })); this.run(.55, (q, p) => { for (const s of P) { const px = s.x + Math.cos(s.a) * s.v * q, py = s.y + Math.sin(s.a) * s.v * q + 420 * q * q, b = s.a + q * 6; this.r.front.seg(K.SHARD, px - 13 * Math.cos(b), py - 13 * Math.sin(b), px + 9 * Math.cos(b), py + 9 * Math.sin(b), s.w, s.w * .5, [.5, .6, .75], c, c, 1 - p); } }); });
  }
  /** Gegner stößt kurz nach vorn. */
  jab(a: Actor, hit: number, reach: number): void {
    this.act(a, hit); const d = a.left ? 1 : -1; this.mod(a, hit + .35, (_, q, o) => { const back = q < hit * .55 ? ease(q / (hit * .55)) : 0, fw = q >= hit * .55 ? (q < hit ? ease((q - hit * .55) / (hit * .45)) : 1 - ease(clamp((q - hit) / .35))) : 0; o.x += d * (reach * fw - .35 * back); o.rot += d * (.08 * fw - .06 * back); o.sq += -.06 * back + .05 * fw; o.z += .5 * 4 * fw * (1 - fw); o.hi = 1; });
  }
  /** Wer fällt, verändert den Platz: Unter Lebendigem wächst eine Lache, Trockenes lässt eine Staubwolke stehen. */
  private sinkt(a: Actor): void { const [x, y] = a.at(0), A = this.r.arena, g = .6 + a.size * .35; if (TROCKEN.has(a.sprite)) { this.after(FALL, () => { for (let i = 0; i < 4; i++) A.qualm('staub', x + rnd(-70, 70) * g, y - 20, 120 * g, .4, .5); }); return; }
    for (let i = 0; i < 6; i++) this.after(FALL * .6 + i * .28, () => A.spur('blut', x + rnd(-26, 26) * g, y + rnd(-2, 14), (34 + 9 * i) * g, .26, 1.25, rnd(-.12, .12))); }
  die(a: Actor, delay = 0): void {
    this.after(delay, () => { a.dead = this.t; a.clip = null; if (a.sprite === 'tod' || a.geht || a.sprite === 'sandmann') return; /* gehen ohne Funken: der eine still, der andere als Sand */ this.sinkt(a); if (sterben(this, a, FALL)) return; const [x, y] = a.at(a.size * .4), P = Array.from({ length: 70 }, () => ({ b: rnd(FALL - .05, FALL + .5), l: rnd(.35, .75), x: x + rnd(-45, 55) * a.size * .5, y: y + rnd(-60, 70) * a.size * .5, v: rnd(50, 180), s: rnd(0, 6), w: rnd(1.5, 4.5) }));
      this.run(1.6, q => { for (const p of P) { const k = q - p.b; if (k < 0 || k > p.l) continue; const f = (z: number) => [p.x + 30 * z + 18 * Math.sin(p.s + z * 6), p.y - p.v * z] as const, u = f(Math.max(0, k - .05)), v = f(k); this.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], p.w * (1 - k / p.l), 12, ...GOLD, .9); } }); });
  }

  // ---------- Bild ----------
  update(dt: number): void { this.adt += dt; this.t += dt; this.lastDt += dt; if (this.t > this.nextBlink) { this.blink = 1; this.nextBlink = this.t + rnd(2, 5.5); } this.blink = Math.max(0, this.blink - dt * 7); const k = 1 - Math.exp(-dt * 9); this.dimNow += (this.dimTo - this.dimNow) * k; this.veilNow += (this.veil - this.veilNow) * (1 - Math.exp(-dt * 6)); this.fx = this.fx.filter(f => this.t - f.t0 < f.dur || (f.dur <= .001 && this.t - f.t0 < (f.offen ? 2 : .2))); }
  draw(): void {
    if (this.lidB) { const b = this.lidB; lid(lidstand(b, this.t), this.calm); if (this.t > b.t0 + b.zu + b.dunkel + b.auf) { this.lidB = null; lidWeg(); } }
    const r = this.r, t = this.t; r.begin(t); r.ruhig = this.calm; r.dim = this.dimNow; if (this.move?.krit && !this.calm) { const u = (t - this.move.t0) / this.move.hit; if (u > this.los && u < 1) { r.dim = 1; const [x, y] = w2s(this.hero.x, this.hero.y, 1); r.lights.push({ x: x - 60, y: y - 60, r: 420, s: 1.1, c: (this.klinge ?? AURA)[1] }); } } r.tint = this.stageTint; r.dark = this.veilNow;
    // Lagerfeuer
    if (this.world.ort !== 'schlaf') { const fl = 1 + .10 * Math.sin(t * 17) + .06 * Math.sin(t * 29 + 1); r.lights.push({ x: FIRE[0], y: FIRE[1] - 20, r: 640 + 120 * (this.fire - 1), s: .52 * fl * (1 - .35 * this.dimNow) * this.fire, c: [1, .54, .24], fest: true });
    const fh = 85 * (1 + .25 * (this.fire - 1)); this.fireQuad(FIRE[0], FIRE[1] + 20, 60 * (.8 + .2 * this.fire), fh);
    for (let i = 0; i < 12; i++) { const k = (t * .45 + i * .618) % 1, xo = Math.sin(i * 5.3) * 16, f = (z: number) => [FIRE[0] + xo + 26 * Math.sin(i * 2 + z * 7) * z, FIRE[1] - 30 - 190 * z] as const, a = f(k), b = f(k + .02); r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], 2.6 * (1 - k), 9, [1, .8, .4], [1, .5, .1], [.8, .2, .02], .55 * Math.min(1, this.fire)); } }
    this.lande(t); this.flecken = this.flecken.filter(f => t - f.t0 < 11); for (const f of this.flecken) { const q = t - f.t0; if (q < 0) continue; const g = 1 - Math.exp(-q * 26), R = f.r * (.4 + .6 * g) * 1.5, al = .92 * (1 - clamp((q - 7) / 4)), nass = Math.max(0, 1 - q / 5); r.img.box(K.FLECK, f.x, f.y, R, R * .42, 1, 1, [f.s], f.farbe ? [f.farbe[0] * .5, f.farbe[1] * .5, f.farbe[2] * .5] : f.art > 1 ? [.035, .03, .05] : f.art ? [.20, .05, .40] : [.30, .008, .02], f.farbe ? [(.35 + .65 * f.farbe[0]) * nass, (.35 + .65 * f.farbe[1]) * nass, (.35 + .65 * f.farbe[2]) * nass] : f.art > 1 ? [.16 * nass, .10 * nass, .08 * nass] : f.art ? [.72 * nass, .45 * nass, nass] : [.95 * nass, .30 * nass, .28 * nass], undefined, al); }
    const live = this.fx.slice(); for (const f of live) { const q = t - f.t0; if (q >= 0 && (q < f.dur || f.dur <= .001)) f.f(q, clamp(q / f.dur)); }
    // Die Kamera steht vor der Welt fest: Was in der Kulisse brennt oder sitzt, rückt mit ihrer Tiefe mit
    let sh = 0; for (const s of this.shakes) { const q = t - s.t0; if (q >= 0 && q < .45) sh += s.s * Math.exp(-q * 10); } this.shakes = this.shakes.filter(s => t - s.t0 < .45);
    this.kamera.steht(this.calm || this.tempo > 2.5); const L = this.kamera.lage(t); r.cam = { x: L.x, y: L.y, z: L.z, dx: L.dx, dy: L.dy };
    this.world.draw(r, t, this.dimNow, r.lights.reduce((m, l) => Math.max(m, l.r > 500 ? l.s : 0), 0));
    // Figuren
    this.blickBild(); this.nahaufnahme(); if (this.heroVisible) this.drawHero(); this.adt = Math.min(.1, this.adt); for (const a of this.actors.values()) { const n = r.sprites.length, l = r.lights.length; this.drawActor(a); if (a.zerfall) loest(this, a, n, l); } this.adt = 0;
    // Kamera
    let zo = 1;
    this.punch = this.punch.filter(p => t - p.t0 < .6); zo += sh * .0012;
    this.wellen = this.wellen.filter(w => t - w.t0 < w.dur); for (const w of this.wellen.slice(-4)) { const p = (t - w.t0) / w.dur; if (p >= 0) r.waves.push([w.x, w.y, w.r * (.12 + .88 * (1 - (1 - p) ** 2.2)), w.s * (1 - p) * Math.min(1, p * 7) /* anfangs wäre sie nur eine Lupe */]); }
    let ab = 0; for (const p of this.punch) ab += p.a * Math.exp(-(t - p.t0) * 11); r.ab = Math.min(.016, ab * .22);
    // Lange Impact-Frames gehören dem Bild allein: Balken, Knöpfe und Log treten so lange zurück (bleiben aber anklickbar)
    const frei = !!this.einschlag?.linien && this.einschlag.dur > 300 / this.tempo && performance.now() - this.einschlag.t0 <= this.einschlag.dur; if (frei !== this.frei) { this.frei = frei; document.querySelector('#hud')?.classList.toggle('impact', frei); }
    const blatt = !!this.einschlag && performance.now() - this.einschlag.t0 <= this.einschlag.dur + (this.riss ? 0 : 125 / this.tempo); if (blatt !== this.blattDa) { this.blattDa = blatt; document.querySelector('#hud')?.classList.toggle('einschlagbild', blatt); }
    if (this.einschlag) { const e = this.einschlag, q = performance.now() - e.t0; if (q > e.dur) { const n = 1 - (q - e.dur) / 260, z = Math.floor((q - e.dur) * this.tempo / 42); if (!this.riss && z < 5) { r.rest = [1, .86, .66, .42, .18][z]!; r.art = BILD[e.bild]; r.winkel = e.winkel; r.impact = [e.x, e.y, e.linien ? 4 : 2, .37]; r.impactC = e.c; r.hieb = [0, 1].map(j => { const l = e.linien?.[j]; return l ? [l.x, l.y, l.w, 1] : [0, 0, 0, 0]; }); r.hiebZeit = 1; } else // Blatt für Blatt verbrennt das Bild und gibt die Welt frei
         if (n <= 0 || !this.riss) this.einschlag = null; else { r.nachK = n * n * .8; r.nachC = [e.c[0] * .7 + .1, e.c[1] * .7 + .05, e.c[2] * .7 + .15]; } } else { r.art = BILD[e.bild]; r.winkel = e.winkel; if (!e.gemerkt) { e.gemerkt = true; r.merke = true; } if (e.linien) { const p = q / e.dur, B = e.dur > 300 / this.tempo ? [.11, .33, .70] : [.2, .5, 1]; let i = 0; while (i < 3 && p >= B[i]!) i++; const a = i ? B[i - 1]! : 0; // Blatt für Blatt, die Tusche wechselt nur alle 1/12 s
        r.impact = [e.x, e.y, i + 1, (Math.floor(q / 83) * .37 + .13) % 1]; r.hieb = [0, 1].map(j => { const l = e.linien![j]; return l ? [l.x, l.y, l.w, 1] : [0, 0, 0, 0]; }); r.hiebZeit = (p - a) / ((B[i] ?? 1) - a); zo += .035 * p; } else r.impact = [e.x, e.y, q < e.dur * .42 ? 1 : 2, Math.random()]; r.impactC = e.c; } }
    r.cam = { x: L.x, y: L.y, z: L.z + zo - 1, dx: L.dx + sh * Math.sin(t * 72 + 1), dy: L.dy + sh * .7 * Math.cos(t * 93) };
    // Balken und Zahlen gehen mit der Kamera mit
    const lage = L.z < 1.002 && Math.abs(L.dx) + Math.abs(L.dy) < .6 ? '' : `matrix(${L.z.toFixed(4)},0,0,${L.z.toFixed(4)},${(L.x * (1 - L.z) + L.dx).toFixed(1)},${(L.y * (1 - L.z) + L.dy).toFixed(1)})`; if (lage !== this.lagenBei) { this.lagenBei = lage; for (const e of this.lagen ??= [...document.querySelectorAll<HTMLElement>('#bars,#pops')]) e.style.transform = lage; }
    { const q = t - this.gegen.t0; if (q >= 0 && q < .34) r.gegen = [this.gegen.x, this.gegen.y, 330, 1 - (q / .34) ** 2]; }
    this.stillen = this.stillen.filter(s => t < s.bis); for (const s of this.stillen) if (t >= s.von) r.stille = [this.heldOrt[0], this.heldOrt[1] - 95, 250, Math.max(r.stille[3], s.k * clamp((t - s.von) / .04 + .25))]; if (this.lupe > 0 && this.lupeVon) r.grau = clamp(this.lupe / (this.lupeVon * .35));
    if (this.riss) { const q = t - this.riss.t0, R = this.riss; if (q > .42) this.riss = null; else { const v = 105 * R.k * (q < .2 ? 1 - .25 * q / .2 : .75 * (1 - (q - .2) / .22) ** 2); r.schnitt = R.L.map(l => [l.x, l.y, l.w, v]); r.impactC = this.einschlag ? r.impactC : R.c; } }
    r.end();
  }
  private fireQuad(x: number, y: number, hw: number, hh: number): void {
    // Lokale Koordinaten: u -1.3..1.3, v von 0 (unten) bis 1.2 (oben)
    const add = this.r.add, n0 = add.n; add.box(K.FIRE, x, y - hh, hw, hh, 1.3, .6, [0], [1, .9, .6], [1, .5, .08], [.9, .14, .02], .9 * this.fire);
    for (let i = n0; i < add.n; i++) { const o = i * 19 + 3; add.a[o] = .6 - add.a[o]!; }
  }
  private pose(a: Actor): Pose {
    const o: Pose = { x: a.x, y: a.y, z: 0, rot: 0, sq: 1, wh: 0, hi: a.hi, tint: [0, 0, 0, 0] };
    a.mods = a.mods.filter(m => this.t - m.t0 < m.dur); for (const m of a.mods) { const q = this.t - m.t0; if (q >= 0) m.f(q / m.dur, q, o); } const b = this.bebt.get(a.key); if (b) { const q = performance.now() - b.t0; if (q > b.dur) this.bebt.delete(a.key); else o.x += (Math.floor(q / 40) % 2 ? 1 : -1) * .085 * b.k * (1 - .6 * q / b.dur); } return o;
  }
  private adt = 0;
  /** Zeichnet den Rattenfänger live, alle 1/12 Sekunde ein neues Blatt wie beim Helden. Er leuchtet limettengrün. */
  private drawFaenger(a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
    const F = this.faenger; if (!F) return; const t = this.t, c = a.clip, schlag = c && c.n === 'a' && t - c.t0 > c.hit * .45, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, spielt = t < a.spielt, S = Math.max(.6, 1.5 * this.r.quality);
    const J = jetzt(this, a), b = J?.key ?? String(Math.floor(t * 12) * 8 + (matt ? 1 : spielt ? 2 : schlag ? 3 : zuckt ? 4 : 0)), da = J?.sicht ?? 1, lebt = wach(this, a), ende = eigenesEnde(a); if (ende) die = 0; if (b !== this.fBlatt) {
      this.fBlatt = b; const Q = FAENGER_P, p = matt ? Q.matt : spielt ? Math.floor(t * 1.6) % 2 ? Q.wiegt : Q.wiegt2 : schlag ? Q.zeig : zuckt ? Q.zuck : this.calm ? Q.ruhe : faengerRuhe(t);
      this.r.heroPic(HB.n + 2, J ? maleSatz(F, J, x, y, 1 / 12, t, S, HB) : F.male(p, x, y, 1 / 12, t, S, HB)); this.fGlut = F.augen(); this.fRohr = [F.ort('rohr0', [-80, -170]), F.ort('rohr1', [0, -190])]; }
    if (!a.dead && this.fRohr.length) { const [p, q] = this.fRohr as [[number, number], [number, number]], m = a.scale * (J?.gross ?? 1); this.r.lines.seg(K.LINE, x + p[0] * m, y + p[1] * m, x + q[0] * m, y + q[1] * m, 1.2, 12, [.90, 1, .95], [.34, .80, .56], [.04, .30, .16], spielt || schlag ? .8 : .42); }
    if (lebt && !spielt && (J || !matt)) for (const [u, v] of this.fGlut) { this.r.add.glow(x + u * a.scale * (J?.gross ?? 1), y + v * a.scale * (J?.gross ?? 1), 10, [.16, .95, .52], .55, .45); this.r.add.glow(x + u * a.scale * (J?.gross ?? 1), y + v * a.scale * (J?.gross ?? 1), 3.2, [.80, 1, .90], 1.5, .7); }
    const L: V3 = [.18, .82, .38], k = (1 - die) * born * da; this.r.lights.push({ x, y: y - 130, r: 420, s: (.34 + (spielt ? .5 : 0)) * k, c: L }); this.r.add.glow(x, y + 4, 190, L, .16 * k, .16);
    this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot - (a.dead && !ende ? -.9 * clamp((t - a.dead) / FALL) : 0), sq: o.sq, scale: a.scale * (J?.gross ?? 1), flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .85 * nachglut(this, a) : matt ? .25 : .85 + (spielt ? .25 : 0) + (this.calm ? 0 : .05 * Math.sin(t * 3)), auraM: LIMETTE });
  }
  /** Knusperhexe, wird erst vor ihrem Kampf geladen. */ hexe: Blattfigur | null = null; private hSchatten = 2.6; private hSchattenT = 0; private hBlatt = ''; private hGlut: [number, number][] = [];
  /** Zeichnet die Knusperhexe live, alle 1/12 Sekunde ein neues Blatt. Sie bleibt dunkel, nur Umriss und Augen glühen rosa. */
  private drawHexe(a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
    const F = this.hexe; if (!F) return; const t = this.t, c = a.clip, schlag = !!c && c.n === 'a' && t - c.t0 > c.hit * .45, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, S = Math.max(.6, 1.5 * this.r.quality), J = jetzt(this, a), b = J?.key ?? String(Math.floor(t * 12) * 8 + (matt ? 1 : schlag ? 3 : zuckt ? 4 : 0)), da = J?.sicht ?? 1, lebt = wach(this, a), ende = eigenesEnde(a); if (ende) die = 0;
    if (b !== this.hBlatt) { this.hBlatt = b; const P = matt ? HEXE_P.matt : schlag ? HEXE_P.zeig : zuckt ? HEXE_P.zuck : hexeRuhe(this.calm ? t % 8 : t); this.r.heroPic(HB.n + 2, J ? maleSatz(F, J, x, y, 1 / 12, t, S, HB) : F.male(P, x, y, 1 / 12, t, S, HB)); this.hGlut = F.augen(); }
    const k = (1 - die) * born * da, L: V3 = [1, .30, .62], puls = this.calm ? 1 : .88 + .12 * Math.sin(t * 4.2);
    if (lebt && (J || !matt)) for (const [u, v] of this.hGlut) { this.r.add.glow(x + u * a.scale * (J?.gross ?? 1), y + v * a.scale * (J?.gross ?? 1), 13, [1, .16, .56], .62 * puls, .45); this.r.add.glow(x + u * a.scale * (J?.gross ?? 1), y + v * a.scale * (J?.gross ?? 1), 3.6, [1, .82, .94], 1.5 * puls, .7); }
    this.r.lights.push({ x, y: y - 110, r: 400, s: .34 * k, c: L }); this.r.add.glow(x, y + 4, 170, L, .16 * k, .16);
    if (!a.dead) { // Ihr Schatten ist riesig: Das Fenster hinter ihr wirft ihn an die Bäume. Er wächst, wenn sie zuschlägt
      const ziel = J && !zuckt ? 3.3 : matt ? 1.7 : 2.6, dt = Math.min(.1, Math.max(0, t - this.hSchattenT)); this.hSchattenT = t; this.hSchatten += (ziel - this.hSchatten) * (1 - Math.exp(-dt * 7)); const w = this.calm ? 0 : .02 * Math.sin(Math.floor(t * 12) / 12 * 1.7);
      this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x: x + 26, y: y + 10, z: sy - 60, rot: w, sq: 1 + w, scale: a.scale * this.hSchatten, flip: 1, al: .74 * a.al * born * da, hi: 0, wh: 0, die: 0, tint: [.015, .004, .012, 1], rim: [.34, .05, .18], left: false, ghost: 0, aura: 0 }); }
    this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot - (a.dead && !ende ? -.9 * clamp((t - a.dead) / FALL) : 0), sq: o.sq, scale: a.scale * (J?.gross ?? 1), flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? .85 * nachglut(this, a) : matt ? .25 : .75 + (this.calm ? 0 : .05 * Math.sin(t * 3)), auraM: ROSA });
  }
  /** Gevatter Tod, wird erst vor seinem Kampf geladen. */ tod: Blattfigur | null = null; private tBlatt = ''; private tGlut: [number, number][] = [];
  /** Zeichnet Gevatter Tod live, nur sechs Blätter je Sekunde. Er steht fast still: weißer Schein und Augen bleiben gleich hell, nichts pulsiert, nichts schwebt. */
  private drawTod(a: Actor, x: number, y: number, sy: number, o: Pose, born: number): void {
    const F = this.tod; if (!F) return; if (!jetzt(this, a)) x = w2s(a.x + (o.x - a.x) * .15, a.y)[0]; const t = this.t, c = a.clip, schlag = !!c && c.n === 'a' && t - c.t0 > c.hit * .45, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, S = Math.max(.6, 1.7 * this.r.quality), J = jetzt(this, a), b = J?.key ?? String(Math.floor(t * 6) * 8 + (matt ? 1 : schlag ? 3 : zuckt ? 4 : 0)), lebt = wach(this, a), ende = eigenesEnde(a);
    if (b !== this.tBlatt) { this.tBlatt = b; const P = matt ? TOD_P.matt : schlag ? TOD_P.loesch : zuckt ? TOD_P.zuck : TOD_P.ruhe; this.r.heroPic(HB.n + 2, J ? maleSatz(F, J, x, y, 1 / 12, t, S, HB) : F.male(P, x, y, 1 / 6, t, S, HB)); this.tGlut = F.augen(); }
    const weg = a.dead && !ende ? clamp((t - a.dead - .2) / 1.2) : 0, k = (1 - weg) * born * (J?.sicht ?? 1), m = a.scale * (J?.gross ?? 1), L: V3 = [.72, .80, 1]; // besiegt bleibt er stehen und verlischt
    if (lebt && (J || !matt)) for (const [u, v] of this.tGlut) { this.r.add.glow(x + u * m, y + v * m, 6, [.80, .88, 1], .28, .5); this.r.add.glow(x + u * m, y + v * m, 2.4, [1, 1, 1], 1.9, .8); }
    this.world.steht = k > .5 ? [x, y, 62 * m, 250 * m] : null; this.r.lights.push({ x, y: y - 190, r: 460, s: .55 * k, c: L }); // die Augen bleiben schwarz, nur der Punkt leuchtet
    this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot * .3, sq: 1, scale: m, flip: 1, al: a.al * k, hi: Math.max(o.hi, .8), wh: o.wh, die: 0, tint: o.tint, rim: [.30, .34, .46], left: false, ghost: 0, aura: a.dead ? .72 * nachglut(this, a) : matt ? .2 : .72, weiss: true });
  }
  /** Eine Note aus Licht: Kopf, Hals, Fähnchen. */
  /** Ist der laufende Angriff des Bosses ein starker? Nur dann zeigt `bossbild()` ein Einschlagbild. */ stark = false;
  /** Zeichnet Noten als echte Gegenstände (Rattenfänger, `chef/faenger.ts`). */ echteNote: ((x: number, y: number, s: number, amp: number, rot: number, dreh: number) => void) | null = null;
  note(x: number, y: number, s: number, c: Pal, amp: number, rot = 0, dreh = 0): void {
    if (this.echteNote) return this.echteNote(x, y, s, amp, rot, dreh);
    const A = this.r.add, u = Math.cos(rot), v = Math.sin(rot), q = (a: number, b: number): [number, number] => [x + (a * u - b * v) * s, y + (a * v + b * u) * s], h0 = q(.42, 0), h1 = q(.42, -2.3), f = q(1.25, -1.5), g = q(1.05, -.95);
    A.box(K.GLOW, x, y, s * 1.25, s * .95, 1, 1, [], c[0], undefined, undefined, 2.2 * amp, rot - .4); A.glow(x, y - s, s * 3.4, c[1], .22 * amp); this.r.lines.seg(K.LINE, h0[0], h0[1], h1[0], h1[1], s * .22, 9, ...c, amp); this.r.lines.seg(K.LINE, h1[0], h1[1], f[0], f[1], s * .30, 9, ...c, amp); this.r.lines.seg(K.LINE, f[0], f[1], g[0], g[1], s * .16, 9, ...c, amp * .8);
  }
  /** Noten ziehen in einer Welle von a nach b. */
  noten(a: [number, number], b: () => [number, number], n: number, dur: number, c: Pal, delay = 0, hoch = 90): void {
    const N = Array.from({ length: n }, (_, i) => ({ d: .45 * i / n, o: rnd(-1, 1), g: rnd(8, 13), p: rnd(0, 6) })); this.run(dur, (_, p) => { const e = b(); for (const s of N) { const k = (p - s.d) / .55; if (k <= 0 || k >= 1) continue; const w = ease(k); this.note(a[0] + (e[0] - a[0]) * w, a[1] + (e[1] - a[1]) * w - hoch * Math.sin(k * 3.14) + 34 * s.o * Math.sin(k * 9 + s.p), s.g, c, Math.min(1, 5 * k, 5 * (1 - k)), .25 * Math.sin(k * 8 + s.p), s.p); } }, delay);
  }
  /** Truppe wechselt den Platz und schaut in die andere Richtung. */
  wechsle(a: Actor, x: number, y: number, links: boolean, dur: number, delay = 0): void {
    const dx = a.x - x, dy = a.y - y; a.x = x; a.y = y; if (delay) this.mod(a, delay, (_, __, o) => { o.x += dx; o.y += dy; }); this.mod(a, dur, (p, q, o) => { const k = 1 - ease(p); o.x += dx * k; o.y += dy * k; o.z += .14 * Math.abs(Math.sin(q * 9)) * Math.min(1, 4 * k); }, delay); this.after(delay, () => { a.left = links; a.flip = links ? 1 : -1; });
  }
  /** Was ein echter Gegner zuletzt zeigte: daraus folgen Bewegungsunschärfe und die kurze Blende, wenn die Haltung wechselt. */
  private zuletzt = new WeakMap<Actor, { b: GegBild; t: number; x: number; y: number; flip: number; alt?: GegBild; af: number; ab: number; dur: number }>();
  /** Bewegung seit dem letzten Bild (Blende 1/100 s offen) und das alte Bild, solange es noch ausblendet. */
  private fluss(a: Actor, b: GegBild, x: number, y: number, flip: number): { bew: [number, number]; alt?: GegBild; af: number; k: number } {
    const t = this.t, v = this.zuletzt.get(a), m = v ?? { b, t, x, y, flip, af: flip, ab: -9, dur: .1 }; if (!v) this.zuletzt.set(a, m); const dt = t - m.t; let bew: [number, number] = [0, 0]; b.schu = 0;
    if (v && dt > 1e-4) { const [z, i] = wo(b), [z0, i0] = wo(m.b), offen = Math.min(1, .01 / dt) * (this.calm ? .5 : 1), N = b.a[0] === 'g' ? 10 : 0, d = N ? (i - i0 + N * 1.5) % N - N / 2 : i - i0;
      if (z !== z0 || flip !== m.flip || Math.abs(d) > 9 && dt < .05) { if (dt < .12) { m.alt = m.b; m.af = m.flip; m.ab = t; m.dur = BLENDE[z] ?? .1; } } else b.schu = Math.min(.8, Math.abs(d) * offen);
      const dx = (x - m.x) * offen, dy = (y - m.y) * offen, l = Math.hypot(dx, dy), g = Math.min(1, 13 / (l + 1e-3)); if (dt < .12 && l > 1) bew = [dx * g, dy * g]; }
    m.b = b; m.t = t; m.x = x; m.y = y; m.flip = flip; const k = Math.min(1, (t - m.ab) / m.dur); if (k >= 1) m.alt = undefined; return { bew, alt: m.alt, af: m.af, k };
  }
  private drawActor(a: Actor): void {
    const t = this.t, o = this.pose(a), fall = a.dead ? t - a.dead : 0, aus = a.wartet ? Infinity : FALL + (WESEN[a.sprite]?.liegt ?? 0), die = fall > aus ? clamp((fall - aus) / ZERFALL, .01) : 0; if (fall > (a.geht ? a.geht : a.sprite === 'tod' ? 1.5 : aus + ZERFALL + .03)) return; if (a.clip && clipOver(a.clip, t)) { a.clip = null; if (this.r.hatGegner(a.sprite)) a.phase = -t / ruheZeit(a.sprite); /* Ruhe beginnt am Anfang, sonst springt das Bild */ }
    const br = Math.sin(t * 2.6 + a.phase), born = clamp((t - a.born) / .5); o.sq *= 1 + .006 * br; if (a.float) o.z += .16 * br;
    a.ort = [o.x, o.y]; const [x, y] = w2s(o.x, o.y, o.z), [sx, sy] = w2s(o.x, o.y); const eigen = this.maler.get(a.sprite), hexe = a.sprite === 'hexe', tod = a.sprite === 'tod', boss = hexe || tod || a.sprite === 'faenger', geg = this.r.hatGegner(a.sprite) ? gegnerBild(a.sprite, t, a.phase, a.clip, a.dead, o.sprung, o.gang, a.film) : null, f = boss || eigen || a.zeichner || geg ? '' : a.fest || (o.bild && !a.dead ? `${a.sprite}_${o.bild}` : frameOf(a.sprite, t, a.phase, a.clip, a.dead));
    if (a.schein) { const c = a.schein, k = (1 - die) * (.85 + .15 * Math.sin(t * 5)); this.r.lights.push({ x, y: y - a.size * 30, r: 380, s: .75 * k, c }); this.r.add.glow(x, y - a.size * 28, a.size * 58, c, .34 * k, 1.1); }
    this.r.shadows.push([sx + 8, sy + 2, a.shadow * (geg ? .8 : 1) * (1 - .1 * Math.min(4, o.z)), (geg ? .7 : 1) * (1 - die) * born]);
    atmen(this, a, x, y, this.adt);
    if (o.mit) this.r.lights.push({ x: x - 30, y: y - a.size * 45, r: 230 + 40 * a.size, s: o.mit * Math.min(.85, 2 / a.size), c: a.left ? [.62, .76, 1] : [.95, .80, .62] });
    if (!a.dead && (a.bleed || a.gift || a.brand)) anhaltend(this, a, x, y, this.adt); if (a.reif && !a.dead && a.bleed) reif(this, a);
    if (GEGNER[a.sprite]) befallen(this, a, x, y); if (a.toene && !a.dead) for (let i = 0; i < a.toene; i++) { const w = t * 1.5 + i * 6.283 / Math.max(3, a.toene), k = .72 + .28 * Math.sin(w); this.note(x + 62 * Math.cos(w), y - a.size * 58 - 34 + 15 * Math.sin(w), 9 * (.8 + .3 * k), LIED, .55 + .45 * k, 0, i); }
    if (eigen) return eigen(a, x, y, sy, o, die, born);
    if (a.zeichner) return a.zeichner(this, a, x, y, sy, o, die, born);
    if (a.sprite === 'ofen') ofenGlut(this, a, (1 - die) * born, 0, 0);
    if (tod) return this.drawTod(a, x, y, sy, o, born);
    if (hexe) return this.drawHexe(a, x, y, sy, o, die, born);
    if (boss) return this.drawFaenger(a, x, y, sy, o, die, born);
    if (a.key === 'irrlicht' || a.sprite === 'irrlichtG') { const g = a.sprite === 'irrlichtG'; const c: V3 = g ? [.55, 1, .35] : [.35, .95, .85]; this.r.lights.push({ x, y: y - 60, r: 280, s: .4 * (1 - die), c }); this.r.add.glow(x, y - 70, 120, c, .38 * (1 - die)); }
    // Köhler: Die Risse in seiner Kruste atmen, nach einem Hieb brechen sie weit auf und kühlen langsam wieder ab
    const heiss = a.sprite === 'koehler' ? (.62 + .22 * Math.sin(t * 1.7 + a.phase * 6) + .10 * Math.sin(t * 7.3 + a.phase) + 3.4 * Math.exp(-Math.max(0, t - (a.offen ?? -9)) * 1.1)) * (a.dead ? Math.max(0, 1 - fall * .9) : 1) : 1; if (geg && heiss !== 1) geg.glut = heiss;
    const lampe = geg && gegnerLampe(geg), L = lampe && LAMPE[geg.n];   // was die Figur selbst leuchten lässt, geht mit ihr mit
    if (lampe && L && (!a.dead || fall < .4)) { const u = x + lampe[0] * a.scale * a.flip * (o.dreh ?? 1), v = y + lampe[1] * a.scale, k = born * (1 + .08 * Math.sin(t * 15 + a.phase) + .05 * Math.sin(t * 23)) * (a.dead ? 1 - fall / .4 : 1) * heiss; this.r.lights.push({ x: u, y: v + 20, r: L.r, s: L.s * k, c: L.c }); this.r.add.glow(u, v, L.r * .16, L.c, .5 * k); }
    else if (a.sprite === 'kerze' && !a.dead && !geg) { const [u, v] = w2s(o.x - .1, o.y, o.z + 2.35), k = born * (1 + .08 * Math.sin(t * 15 + a.phase)); this.r.lights.push({ x: u, y: v + 20, r: 300, s: .5 * k, c: [1, .66, .30] }); this.r.add.glow(u, v, 46, [1, .62, .24], .5 * k); }
    // Echte Figuren neigen und stauchen sich selbst, das ganze Bild kippt höchstens noch ein wenig.
    if (geg) { o.rot *= .22; o.sq = 1 + (o.sq - 1) * .3; }
    const flip = a.flip * (o.dreh ?? 1), F = geg && this.fluss(a, geg, x, y, flip);
    if (F?.alt) this.r.sprites.push({ atlas: 'geg', geg: { ...F.alt, schu: 0 }, f, x, y, z: sy - .01, rot: o.rot, sq: o.sq, scale: a.scale, flip: F.af, al: a.al * born * Math.min(1, 2 - 2 * F.k), hi: o.hi, wh: o.wh, die, tint: o.tint, rim: [1, .66, .25], left: a.left, ghost: 0, bew: F.bew });
    this.r.sprites.push({ atlas: geg ? 'geg' : 'fig', ...(geg ? { geg } : {}), ...(F ? { bew: F.bew } : {}), f, x, y, z: sy, rot: o.rot, sq: o.sq, scale: a.scale, flip, al: a.al * born * (F?.alt ? Math.min(1, .15 + 1.7 * F.k) : 1), hi: o.hi, wh: o.wh, die, tint: o.tint, rim: a.left ? [.35, .68, 1] : [1, .66, .25], left: a.left, ghost: 0 });
  }
  /** Neu gezeichnet wird bei jedem neuen Blatt und dazwischen 24-mal je Sekunde (Ruhe 17-mal), bei hohem Tempo nur 8-mal. */
  /** Der Held ohne Waffe, Arme und Beine gespreizt wie ein Lebkuchenmann, dazu seine Augen (Bildpunkte ab Fuß). Die Leinwand gehört der Figur, gleich kopieren. */
  heldGespreizt(): { bild: HTMLCanvasElement; augen: [number, number][] } {
    const [x, y] = w2s(this.hero.x, this.hero.y), H = this.held, p: Haltung3D = { ...this.w.ruhe, y: 0, h: [0, 0, 0], hr: [0, 0, 0], cr: [0, 0, 0], kr: [0, 0, 0], fr: [-.24, 0, 0], frr: [-24, 0, 0], fl: [.24, 0, 0], flr: [24, 0, 0], g: [-.62, 1.16, .06], l: [.62, 1.16, .06], lf: 1, er: [-.6, -.6, -.2], elb: [.6, -.6, -.2] };
    H.axt.visible = false; const bild = H.male(p, x, y, .4, this.t, 1, HB, 0); H.axt.visible = true; return { bild, augen: H.leuchten().augen };
  }
  /** Der Held in seiner Ruhehaltung, dazu die Orte seiner Knochen, Augen und Klinge (Bildpunkte ab Fuß). S: Bildpunkte je Spielbildpunkt. */
  heldRuhig(S: number): { bild: HTMLCanvasElement; ort: (n: string) => [number, number]; augen: [number, number][]; klinge: [number, number][] } {
    const [x, y] = w2s(this.hero.x, this.hero.y), H = this.held, bild = H.male(this.w.ruhe, x, y, .4, this.t, S, HB, 0), l = H.leuchten(); return { bild, ort: n => H.knochen(n), augen: l.augen, klinge: l.schneide.filter(q => q[2]).map(([u, v]) => [u, v]) };
  }
  private malen(p: Stand, x: number, y: number): void {
    const halte = p.blatt + '|' + (this.move?.t0 ?? 0), neu = halte !== this.halte; if (!neu && this.t - this.pics[this.pic]!.t < (this.tempo > 2.5 || p.wisch ? .12 : this.move || this.treff || this.spiel ? .038 : .058)) return; this.halte = halte;
    this.pic = (this.pic + 1) % HB.n; const S = Math.max(.6, 1.5 * this.r.quality), b = p.zu ? .92 : this.blink > .5 ? 1 - (this.blink - .5) * .5 : this.blink * 2, m = this.move; let c: HTMLCanvasElement; this.held.dehn = p.dehn ?? 1; this.held.los = p.hut ?? 0; this.held.nurHut = !!p.nurHut; this.held.wolf = !!this.regel?.wolf; this.held.wolfSeit = this.regel ? this.t - this.regel.seit : 9; this.held.taktGross = !!this.regel?.gross; this.held.takt = this.regel?.spiel === 'takt' && !this.siegt ? this.t - this.regel.haut : null;
    if (p.wisch && m) { const n = p.hieb ?? m.hieb, h = (t: number) => haltung(this.w, n, t), ohne = !!ABLAUF[this.waffe].ohneBogen?.includes(n), F = (this.klinge ?? AURA)[1].map(v => Math.round(255 * v)).join(','); c = this.held.wische(p.z0, [h(1.53), h(1.62)], ohne ? [] : Array.from({ length: 19 }, (_, i) => h(1.49 + .25 * i / 18)), x, y, this.t, S, HB, ['#120a26', `rgb(${F})`, '#ffffff']); }
    else { this.held.tief = p.tief ?? 0; this.held.vorlage = p.bild ?? null; c = this.held.male(p.z0, x, y, this.lastDt, this.t, S, HB, b); this.held.vorlage = null; this.glut = this.held.leuchten(); this.dampf = this.held.rauch(); } if (p.tief) c = this.versenkt(c, S, p.tief); this.lastDt = 0; this.pics[this.pic] = { x, y, t: this.t };
    // Erst die Wischfahnen, dann das Blatt: Figur und Lichtrelief teilen sich eine Leinwand, danach stünde dort das Relief
    if (neu && p.strich && !p.weg && !p.tief && !this.calm && this.tempo < 2.5) { const [A, B] = p.strich, platz = HB.n + 90 + this.nachPlatz; this.nachPlatz = (this.nachPlatz + 1) % 3; this.nachbilder = this.nachbilder.filter(n => n.platz !== platz); const G = c as Zeichnung, F = G.form; delete G.form; this.r.heroPic(platz, c); if (F) G.form = F; for (let i = 0; i < 3; i++) { const f = .18 + .26 * i, X = A.x + (B.x - A.x) * f, Y = A.y + (B.y - A.y) * f, [u, v] = w2s(X, Y, p.z * f); this.nachbilder.push({ platz, x: u, y: v, z: w2s(X, Y)[1] - 12 + i, t0: this.t + .05 * i }); } }
    this.r.heroPic(this.pic, c);
  }
  private grube = document.createElement('canvas');
  /** Schneidet ab, was unter der Erde steckt, mit krümeligem Rand. */
  private versenkt(c: HTMLCanvasElement, S: number, tief: number): HTMLCanvasElement {
    const z = this.grube, w = c.width, h = Math.max(0, Math.min(c.height, (HB.y - tief * PPU * CE) * S)); if (z.width !== w || z.height !== c.height) { z.width = w; z.height = c.height; } const g = z.getContext('2d')!; g.clearRect(0, 0, w, z.height); g.save(); g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 80; i++) g.lineTo(w * i / 80, h + (4 * Math.sin(i * 2.3) + 3 * Math.sin(i * 5.1)) * S); g.lineTo(w, 0); g.closePath(); g.clip(); g.drawImage(c, 0, 0); g.restore(); const F = (c as Zeichnung).form; (z as Zeichnung).eng = (c as Zeichnung).eng ?? false; (z as Zeichnung).form = F && (() => { const l = F(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, z.height); g.drawImage(l, 0, 0, w, h, 0, 0, w, h); g.restore(); return z; }); return z;
  }
  private dampf: [number, number] | null = null; private halte = ''; private glut: ReturnType<Held3D['leuchten']> = { kerzen: [], augen: [], schneide: [] };
  /** Was am Helden selbst leuchtet: Kerzen, Augen und Klinge. Der Körper bleibt sonst im Dunkeln. */
  /** Anteil der Kerzen in seiner Krone, die brennen. Gevatter Tod löscht sie. */ krone = 1;
  /** Der Rußgänger schnippt in der Ruhe eine Münze und fängt sie wieder. */
  private muenze(x: number, y: number): void {
    if (this.t - this.ruht > this.kunst - .2) return; const hand = this.held.wurfhand(); if (!hand) return; const q = this.t % 2.6, [u, v] = hand, p = clamp(q / 1.05), h = 4 * p * (1 - p) * 120, dreh = Math.abs(Math.cos(q * 21)), X = x + u + 8, Y = y + v - 12 - h, w = p < 1 ? 1.2 + 6 * dreh : 1.4;
    for (let i = -2; i <= 2; i++) { const b = w * Math.sqrt(1 - (i / 2.6) ** 2); this.r.lines.seg(K.LINE, X - b, Y + i * 1.9, X + b, Y + i * 1.9, 1.4, 2, [1, .93, .66], [1, .68, .24], [.6, .3, .05], .95); } if (p < 1 && dreh > .93) this.r.add.glow(X, Y, 22, [1, .75, .35], 1.1);
  }
  private glimmen(p: Stand, x: number, y: number): void {
    if (this.hero.al < .3) return; // ganz verdeckt, etwa in der Knospe der Fee
    if (p.wisch || p.strich || p.nurHut) return; const da = p.aura ?? 1, A = this.r.add, k = this.macht * da, zu = (1 - this.blink * .9) * da, G = this.glut, frei = (v: number) => !p.tief || v < -p.tief * PPU * CE, augen = G.augen.filter(e => frei(e[1])), s = G.schneide.map(([u, v, f]): [number, number, number] => [u, v, frei(v) ? f : 0]), kerzen = G.kerzen;
    if (this.waffe === 'besen' && !this.move && !this.treff && !this.spiel && !this.matt && !this.calm) this.muenze(x, y);
    if (this.regel?.spiel === 'kerzen') kerzen.forEach(([u, v], i) => { if (Math.min(i, 4) < Math.ceil(5 * (p.kerzen ?? 1) - .01)) flamme(this, i, x + u, y + v); });
    else kerzen.forEach(([u, v], i) => { if (i >= Math.ceil(kerzen.length * Math.min(this.krone, p.kerzen ?? 1) - .01)) return; const seit = this.t - this.treffT; if (seit < .5 + i * .09 && this.treffN && !this.calm) { if (seit > .42 + i * .09) A.glow(x + u, y + v - 2, 15, [1, .8, .4], 1.6); return; } /* Ein Treffer bläst die Krone aus, die Kerzen gehen nacheinander wieder an */ const f = this.calm ? 1 : .86 + .09 * Math.sin(this.t * 11 + i * 2.1) + .05 * Math.sin(this.t * 23 + i * 4.7); A.glow(x + u, y + v - 2, 24 * f, [1, .5, .14], .55 * f, .6); A.glow(x + u, y + v - 2, 5.5, [1, .84, .45], 1.7 * f, .9); });
    // Dünne graue Fahne, die beim Steigen breiter wird und verblasst
    if (this.dampf) for (let i = 0; i < 12; i++) { const z = (this.calm ? 0 : this.t * .26) + i / 12, q = z % 1, n = Math.floor(z) * 12 + i, r = 17 + 36 * q; this.r.front.box(K.SMOKE, x + this.dampf[0] + 30 * q + 9 * Math.sin(q * 6 + this.t * .9) * q, y + this.dampf[1] - 4 - 92 * q, r, r * 1.15, 1, 1, [n * 3.7 % 90], [.74, .71, .84], undefined, undefined, 1.25 * Math.min(1, q * 8) * (1 - q)); }
    for (const [u, v] of augen) { const g = this.waffe === 'schaufel' ? 1.7 : 1; /* Unter der Kapuze sind die Augen das Erste, was man von ihm sieht */ A.glow(x + u, y + v, (6 + 5 * k) * g, this.wer.schein.auge[0], (.3 + .3 * k) * zu * g, .45); A.glow(x + u, y + v, 1.8 * g, this.wer.schein.auge[1], .9 * zu, .7); }
    const D = this.held.fell(); if (D.length) fell(this, D, x, y, this.regel?.takt ?? 0, this.regel ? this.t - this.regel.schlag : 9); const W = this.held.wolfsaugen(); if (W.length) wolfsaugen(this, W, x, y);
    for (let i = 0; i + 1 < s.length; i++) if (s[i]![2] && s[i + 1]![2]) { const g = this.held.glanz, o = [x + s[i]![0], y + s[i]![1], x + s[i + 1]![0], y + s[i + 1]![1]] as const, z = Math.min(1, .15 + da); this.r.lines.seg(K.LINE, ...o, .9 * g, 11 + 10 * k, ...this.wer.schein.klinge, (.6 + .35 * k) * z * g); if (g > 1) this.r.lines.seg(K.LINE, ...o, .5, 30 + 12 * k, this.wer.schein.klinge[1], this.wer.schein.klinge[1], this.wer.schein.klinge[2], .55 * z); /* weiter Schein um die gezeichnete Waffe */ }
    const m = this.move, e = s.findLast(q => q[2]), q = m ? (this.t - m.t0) / m.hit : 1; if (e && q < .8) { A.glow(x + e[0], y + e[1], 26 + 60 * q, this.wer.schein.klinge[1], .75 * q); A.glow(x + e[0], y + e[1], 9, this.wer.schein.klinge[0], 1.1 * q); } // Aufladen der Klinge
  }
  private drawHero(): void {
    const p0 = this.heroPose(), p = this.zug ? { ...p0, x: p0.x + this.zug } : p0, a = this.hero; a.x = p.x; a.y = p.y; const o = this.pose(a); o.z += p.z - (p.tief ?? 0); const [x, y] = w2s(o.x, o.y, o.z), [sx, sy] = w2s(o.x, o.y); this.heldOrt = [x, y]; if (p.weg) { if (this.waffe === 'schaufel') this.r.lights.push({ x: sx, y: sy - 6, r: 430, s: 1.5, c: this.wer.schein.licht, h: 24 }); return; } // Unter der Erde sieht man nur sein Licht wandern
    this.malen(p, x, y);
    this.nachbilder = this.nachbilder.filter(n => this.t - n.t0 < .36); if (!this.blattDa) for (const n of this.nachbilder) { const q = Math.max(0, this.t - n.t0) / .36; this.r.sprites.push({ atlas: 'hero', f: String(n.platz), x: n.x - 14 * q * q, y: n.y, z: n.z, rot: 0, sq: 1, scale: 1, flip: 1, al: 1, hi: 0, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: this.wer.schein.klinge[1], left: true, ghost: 1.02 + .66 * (1 - q) ** 1.3 }); }
    if (!p.tief) this.aura(sx, y, p.aura); this.schweif();
    if ((p.tief ?? 0) < 1) this.r.shadows.push([sx + 8, sy + 2, 62 * (1 - .1 * Math.max(0, o.z)), 1]); const base: Omit<Sprite, 'x' | 'y' | 'z' | 'ghost'> = { atlas: 'hero', f: String(this.pic), rot: o.rot, sq: o.sq, scale: 1, flip: 1, al: a.al, hi: o.hi, wh: o.wh, die: 0, tint: o.tint, rim: this.wer.schein.licht, left: true };
    if (p.strich) { const [A, B] = p.strich, n = 5; for (let i = 0; i < n; i++) { const f = i / n, [gx, gy] = w2s(A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, p.z * f); this.r.sprites.push({ ...base, x: gx, y: gy, z: sy - 9 + i, ghost: 1.12 + .6 * f, al: 1 }); } }
    const mv = this.move, mq = mv ? this.t - mv.t0 : -1, vorn = mv ? .82 * (mv.folge ? 1 : clamp((mq - mv.hit + .1) / .06)) * clamp((mv.leave + .12 - mq) / .12) : 0; /* im Schlag steht er vor dem Feuer, nicht dahinter */ this.r.sprites.push({ ...base, x, y, z: sy, ghost: 0, vorn, auraM: this.wer.schein.aura, aura: (p.aura ?? 1) * (.8 + .5 * this.macht) * (1 + .6 * vorn) /* im hellen Treffer mehr, sonst geht sie unter */ * (p.wisch ? .5 : 1) * (1 + (this.calm ? 0 : .06 * Math.sin(this.t * 3.1))) }); this.glimmen(p, x, y);
    if (this.shield > 0 && this.heroAlive) { const k = clamp(.45 + this.shield / 45), [cx, cy] = w2s(o.x, o.y, o.z + 1.35); this.r.add.box(K.DOME, cx, cy, 132, 150, 1.15, 1.15, [], TEAL[0], TEAL[1], TEAL[2], .75 * k); this.r.lights.push({ x: cx + 30, y: cy, r: 300, s: .45 * k, c: [.15, .85, .8] }); }
    if ((this.charge > 0 || this.serie > 0) && this.heroAlive) { const [cx, cy] = w2s(o.x + .55, o.y, o.z + 1.1); ahnung(this, cx, cy, this.charge, this.serie); }
    if (this.charge > 0) { const [cx, cy] = w2s(o.x + .55, o.y, o.z + .35), k = clamp(this.charge, .2); if (Math.random() < .3 + k * .5) { const an = rnd(0, 6.28), l = rnd(30, 80); this.bolt([[cx, cy], [cx + l * Math.cos(an), cy + l * Math.sin(an)]], GOLD, .7, 1.8, .22, 0); } }
    const aus = this.heroAlive || !this.spiel ? 0 : clamp((this.t - this.spiel.t0 - 1.2) / .8); if (aus) this.r.lights.push({ x: sx + 100, y: sy - 140, r: 280, s: .85 * aus, c: this.wer.schein.licht }); // letzter Schein, damit man sieht, was von ihm bleibt
    if (this.ready && !this.move && this.heroAlive) { const k = .5 + .5 * Math.sin(this.t * 3); this.r.add.box(K.RING, sx, sy, 100, 42, 1.2, 1.2, [.06], [1, .72, .3], undefined, undefined, .35 + .35 * k); }
  }
}
