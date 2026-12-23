/** Bühne: Figuren, Posen und Effekte über der Zeit. Kennt keine Spielregeln. */
import { lid, lidWeg, lidstand } from './lid.ts';
import type { Blinzeln } from './lid.ts';
import { AUF, Augenfilm } from './augenfilm.ts';
import { K } from './shaders.ts';
import { weg } from './blitz.ts';
import { HB, Renderer } from './gl.ts';
import { ARTEN, Nahbild } from './nahbild.ts';
import { WAFFEN, getroffen, haltung, klinge, mische, ruhe } from './haltung.ts';
import type { Pose as Haltung3D } from './haltung.ts';
import type { Pose as Haltung, WaffenId } from './haltung.ts';
import type { Held3D } from './held3d.ts';
import { HELDEN, type HeldEintrag } from './helden.ts';
import { F_POSEN } from './faenger3d.ts';
import type { Faenger3D } from './faenger3d.ts';
import { H_POSEN } from './hexe3d.ts';
import { T_POSEN, type Tod3D } from './tod3d.ts';
import type { Hexe3D } from './hexe3d.ts';
import { anhaltend } from './fx.ts';
import { ofenGlut } from './ofen.ts';
import { WESEN, atmen, sterben, zucken } from './wesen.ts';
import { FALL, ZERFALL, clipOver, frameOf } from './figures.ts';
import { World } from './world.ts';
import type { Clip } from './figures.ts';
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
interface Riss { x: number; y: number; w: number; }
interface Stand { z0: Haltung; x: number; y: number; z: number; blatt: number; /** Schraffierter Weg von/nach. */ strich?: [{ x: number; y: number }, { x: number; y: number }]; /** Wischbild. */ wisch?: boolean; /** Länge der Klinge. */ dehn?: number; }
/** Farbe seiner Hiebe, wechselt mit dem Helden (setzeHeld). */
export let AURA: Pal = HELDEN.prinz.schein.hieb;
/** Aura des Rattenfängers. */ const LIMETTE = [0, .504, 0, 0, 0, .576, 0, 0, .2592];
/** Lila zu Rosa (Knusperhexe). */
const ROSA = [0, 0, .8, 0, .336, .048, 0, 0, .368];
/** Farbe des Lieds. */ export const LIED: Pal = [[.88, 1, .94], [.20, .92, .52], [.03, .40, .22]];
export const FIRE = w2s(-10.2, 2.6, .35);

/** Vorübergehende Bewegung einer Figur. */
interface Mod { t0: number; dur: number; f: (p: number, q: number, o: Pose) => void; }
export interface Pose { x: number; y: number; z: number; rot: number; sq: number; wh: number; hi: number; tint: [number, number, number, number]; /** -1: dreht sich solange um, etwa auf dem Heimweg. */ dreh?: number; /** Festes Bild der Figur, etwa im Sprung: a0 bis a6, t0, t1. */ bild?: string; /** Licht, das im Sprung mitgeht, damit man ihn im Dunkeln verfolgen kann. */ mit?: number; }
export class Actor {
  key: string; sprite: string; x: number; y: number; scale: number; flip: number; left: boolean; size: number; float: boolean;
  /** Anhaltende Zustände, nur für die Anzeige: Stapel Blutung und Gift, Hitze, Takte bis zum Feuerstoß. */
  bleed = 0; gift = 0; brand = 0; zunder = 0;
  mods: Mod[] = []; /** So viele Sekunden bleibt er nach dem Tod zu sehen und zeichnet sein Ende selbst, ohne Zerfall. */ geht = 0; /** Figur mit eigenem Zeichner statt Bildern aus dem Atlas (Bosse in `chef/`). */ zeichner: ((st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number) => void) | null = null; /** Festes Bild statt Bewegung, zum Beispiel der Spiegel mit seinen Rissen. */ fest = ''; /** Schein um die Figur. */ schein: V3 | null = null; /** Töne des Lieds, die über einer verführten Truppe kreisen. */ toene = 0; /** Rattenfänger: spielt bis, benommen bis. */ spielt = 0; benommen = 0; /** Ofen der Knusperhexe: jemand sitzt drin, letztes Klopfen. */ voll = false; klopft = 0; dead = 0; born = -9; phase = rnd(0, 6); al = 1; shadow: number; hi = 0; clip: Clip | null = null;
  constructor(o: { key: string; sprite: string; x: number; y: number; left: boolean; size?: number; scale?: number; flip?: number; float?: boolean; shadow?: number }) {
    this.key = o.key; this.sprite = o.sprite; this.x = o.x; this.y = o.y; this.left = o.left; this.size = o.size ?? 1.9; this.scale = o.scale ?? 1; this.flip = o.flip ?? 1; this.float = !!o.float; this.shadow = o.shadow ?? 48;
  }
  /** Bildpunkt auf Höhe z. */
  at(z: number): [number, number] { return w2s(this.x, this.y, z); }
}
/** Der Held: Bildfolge aus dem Look-Clip, in Clip-Sekunden. */
interface HeroMove { t0: number; from: number; tx: number; ty: number; hit: number; leave: number; speed: number; chainFrom: { x: number; y: number } | null; back: number; hieb: number; krit: boolean; /** Welcher kritische Ablauf, -1 keiner. */ art: number; /** Wo das Ziel steht. */ zx: number; }
/** Spitze des Schirms der Priesterin, wenn sie ihn hebt (aus dem Modell abgelesen). */
const TIPX = -.19, TIPY = -.69, TIPZ = 3.72;
/** Zeichnet eine Figur selbst, statt sie aus dem Atlas zu nehmen. x, y: Fuß auf dem Schirm mit Höhe, sy: Fuß am Boden. Eigene Bilder gehen über `heroPic` in die Plätze ab HB.n + 3. */
export type Selbstmaler = (a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number) => void;
interface Fx { t0: number; dur: number; /** Einmaliger Schritt (after), der noch aussteht: darf bei hohem Tempo auf langsamen Rechnern nicht verloren gehen. */ offen?: boolean; f: (q: number, p: number) => void; }

/** Anteil des Anlaufs, den ein kritischer Hieb lauert, bevor er durchzieht. Die Augen brauchen länger, der Hieb danach bleibt gleich schnell. */ const KRIT_LOS = .56, KRIT_LOS_AUGE = .65; /** Wie lange die Impact-Frames eines kritischen Hiebs stehen, in Sekunden: mit Nahaufnahme davor (höchstens alle 8 s) und ohne. */ const KRIT_BILD = .46, KRIT_BILD_KURZ = .2;
const HERO = { x: -5, y: -.3 };
export const TROOP_POS: [number, number][] = [[-7.4, 2.1], [-8.4, -3.3], [-11.2, -2.4]];
export const ENEMY_POS: [number, number][] = [[4.2, -.3], [6.2, 2.4], [6.6, -2.7], [8.8, 2.5], [9.7, -.9]];

export class Stage {
  r: Renderer; world: World; t = 0; actors = new Map<string, Actor>(); fx: Fx[] = []; hero: Actor; atlas: Record<string, Atlas>;
  calm = false; dimTo = 0; private dimNow = 0; private shakes: { t0: number; s: number }[] = []; private punch: { t0: number; a: number; x: number; y: number }[] = [];
  private move: HeroMove | null = null; heroAlive = true; heroVisible = true; shield = 0; charge = 0; ready = false; stageTint: V3 = [1, 1, 1];
  private pics: { x: number; y: number; t: number }[] = []; private pic = 0; private lastDt = 0; private blink = 0; private nextBlink = 2; hieb = 0;
  held: Held3D; /** Wie stark der Build ist, 0..1: mehr Hiebe, größere Schweife, Aura. */ macht = 0;
  veil = 0; private veilNow = 0; heroDown = 0; fire = 1;

  /** Figuren, die sich selbst zeichnen, nach Sprite-Name. */ maler = new Map<string, Selbstmaler>();
  /** Rattenfänger, wird erst vor seinem Kampf geladen. */ faenger: Faenger3D | null = null; private fBlatt = -1; private fGlut: [number, number][] = []; private fRohr: [number, number][] = [];
  constructor(r: Renderer, atlas: Record<string, Atlas>, held: Held3D) { setTimeout(() => this.nahbild.vorbereiten(), 1200);
    this.r = r; this.held = held; this.atlas = atlas; this.world = new World(atlas, w2s);
    this.hero = new Actor({ key: 'main', sprite: '0', x: HERO.x, y: HERO.y, left: true, size: 2.95, shadow: 62 });
  }
  wer: HeldEintrag = HELDEN.prinz;
  /** Tauscht den spielenden Helden: Figur, Waffe, Augen und Farben. */
  setzeHeld(figur: Held3D, wer: HeldEintrag): void { this.held = figur; this.wer = wer; this.waffe = wer.waffe; AURA = wer.schein.hieb; this.move = null; this.kunst = 5; this.ruht = this.t; this.nahbild = new Nahbild(wer.augen, wer.schein); const n = this.nahbild; setTimeout(() => n.vorbereiten(), 1200); this.blickFilm = undefined; }
  /** Das Bild schließt sich wie ein Lid (Sandmann). */ private lidB: Blinzeln | null = null;
  blinzeln(b: Omit<Blinzeln, 't0'>): void { this.lidB = { ...b, t0: this.t }; }
  /** Bildpunkt eines Orts auf dem Boden. */ wo(x: number, y: number, z = 0): [number, number] { return w2s(x, y, z); }
  reset(): void { this.lidB = null; lidWeg(); this.krone = 1; this.actors.clear(); this.fx = []; this.move = null; this.heroDown = 0; this.heroAlive = true; this.shield = 0; this.charge = 0; this.flecken = []; this.wellen = []; this.einschlag = null; this.riss = null; this.nahKrit = -1e9; this.rest = 0; this.hero.mods = []; this.dimTo = 0; this.shakes = []; this.punch = []; this.hero.x = HERO.x; this.hero.y = HERO.y; }
  actor(key: string): Actor { return key === 'main' ? this.hero : this.actors.get(key) ?? this.hero; }
  /** Angriffsbewegung: `hit` Sekunden bis zum Einschlag, danach `hold` halten und `back` zurueck. */
  act(a: Actor, hit: number, back = .35, hold = .08): void { a.clip = { n: 'a', t0: this.t, hit, back, hold }; }
  mod(a: Actor, dur: number, f: Mod['f'], delay = 0): void { a.mods.push({ t0: this.t + delay, dur, f }); }
  run(dur: number, f: Fx['f'], delay = 0): void { this.fx.push({ t0: this.t + delay, dur, f }); }
  after(delay: number, f: () => void): void { const x: Fx = { t0: this.t + delay, dur: 1e-3, offen: true, f: () => { if (x.offen) { x.offen = false; f(); } } }; this.fx.push(x); }
  shake(s: number, delay = 0): void { this.shakes.push({ t0: this.t + delay, s: this.calm ? s * .35 : s }); }

  // ---------- Kamera und Zeit für Einschläge ----------
  /** Kurzer Stillstand bei schweren Treffern, in Spielsekunden. warp() verlangsamt so lange die Uhr. */
  private rest = 0; private blitzT = -1e9; einschlag: { x: number; y: number; c: V3; t0: number; dur: number; /** Lange Fassung beim kritischen Hieb: Linien, an denen er schneidet. */ linien?: Riss[]; } | null = null; private wellen: { x: number; y: number; r: number; s: number; t0: number; dur: number }[] = [];
  /** Wie viel schneller als normal gerade gespielt wird, setzt main.ts. */ tempo = 1;
  halt(s: number): void { if (this.tempo < 2.5) this.rest = Math.max(this.rest, s); }
  /** Impact-Frames eines kritischen Hiebs, der gerade einschlägt: `halt` in Spielsekunden, dazu die Schnittlinien. Sonst null. */
  get kritBild(): { L: Riss[]; halt: number } | null { const m = this.move; return m?.krit && this.kritLinien && this.tempo < 2.5 && Math.abs(this.t - m.t0 - m.hit) < .09 ? { L: this.kritLinien, halt: this.kritHalt } : null; }
  private frei = false; private kritLinien: Riss[] | null = null; private kritHalt = 0;
  warp(dt: number): number { if (this.rest <= 0) return dt; const d = Math.min(this.rest, dt); this.rest -= d; return dt - d * .9; }
  /** Schutz vor Flackern: ganze Bildwechsel höchstens etwa dreimal je echter Sekunde. */
  darfBlitzen(): boolean { const t = performance.now(); if (t - this.blitzT < 340) return false; this.blitzT = t; return true; }
  welle(x: number, y: number, r: number, s: number, dur: number): void { this.world.druck(x, y + 50, s / 13, this.t); if (!this.calm) this.wellen.push({ x, y, r, s, t0: this.t, dur }); }
  stoss(a: number, x: number, y: number): void { if (!this.calm) this.punch.push({ t0: this.t, a, x, y }); }
  licht(x: number, y: number, r: number, c: V3, s: number, dur: number, delay = 0): void { this.run(dur, (_, p) => { const k = (1 - p) ** 1.7 * (this.calm ? .55 : 1); this.r.lights.push({ x, y, r, s: s * k, c }); this.r.add.glow(x, y, r * .28, c, .55 * s * k * .6); }, delay); }
  /** Flecken am Boden, bleiben liegen und trocknen. art 0 Blut, 1 Gift. */
  private flecken: { x: number; y: number; r: number; art: number; t0: number; s: number; farbe?: V3 | undefined }[] = [];
  /** art: 0 Blut, 1 Gift, 2 Brandfleck. */
  /** Fleck am Boden, art: 0 Blut, 1 Gift, 2 Brandfleck, mit farbe jede andere Flüssigkeit. */
  fleck(x: number, y: number, r: number, art: number, delay: number, farbe?: V3): void { this.flecken.push({ x, y, r, art, t0: this.t + delay, s: rnd(0, 90), farbe }); if (this.flecken.length > 70) this.flecken.splice(0, this.flecken.length - 70); }

  // ---------- Held ----------
  /** Farbe des Elements, das der laufende Hieb trägt. */ private klinge: Pal | null = null;
  /** Nie zweimal derselbe Hieb. Mit dem Build kommen Salto und Dreifachschnitt dazu. */
  private waehle(): number { const n = this.macht > .6 ? 5 : this.macht > .28 ? 4 : 3, i = Math.floor(Math.random() * (n - 1)); return i >= this.hieb % n ? i + 1 : i; }
  /** Startet einen Hieb. Liefert die Sekunden bis zum Einschlag. */
  strike(target: Actor, speed: number, hit: number, pal: Pal | null = null, hieb = -1, krit = false): number { this.klinge = pal; if (this.treff) { const dx = this.hero.x - HERO.x; this.treff = null; this.mod(this.hero, .1, (p, _, o) => { o.x += dx * (1 - p); }); }
    const away = this.move && (this.t - this.move.t0 < this.move.leave + .15 || this.hero.x > HERO.x + 1.2) ? { x: this.hero.x, y: this.hero.y } : null; if (away && away.x > target.x + .5) krit = false;
    const art = krit ? this.kritArt = this.kritNaechste : -1, durch = art === 0 || art === 2, tx = durch ? Math.min(11, Math.max(target.x + 2.4, ...[...this.actors.values()].filter(a => !a.left).map(a => a.x + 1.7))) : target.x - (krit ? 1.55 : 2.35) - (target.size > 3 ? .7 : 0), ty = durch ? target.y - .35 : target.y;
    if (krit && !away && hit > .5 && this.nahBereit()) { this.nahKrit = this.t; const p = pal ?? AURA; this.los = art ? KRIT_LOS : KRIT_LOS_AUGE; this.nahS = hit * this.los; this.nahbild.baue(this.held, art, p[1], this.darfBlitzen(), this.nahS / this.tempo); } else if (krit) this.los = KRIT_LOS; if (krit) this.kritNaechste = (art + 1 + Math.floor(Math.random() * (ARTEN - 1))) % ARTEN;
    const from = away ? 1.36 : 1.13, v = (1.74 - from) / hit;
    this.move = { t0: this.t, from, tx, ty, hit, leave: hit + (krit ? .62 : .42) / speed, speed: v, chainFrom: away, back: .92 / Math.max(1, speed * .8), hieb: this.hieb = art === 1 ? 0 : hieb < 0 ? this.waehle() : hieb, krit, art, zx: target.x };
    if (krit) this.durchziehen(art, target, away ?? HERO, { x: tx, y: ty }, hit, pal ?? AURA);
    if (!away) this.dust(HERO.x, HERO.y, hit * .44); const mv = this.move, b = mv.leave + mv.back * .1; this.after(b, () => { if (this.move === mv) this.dust(tx, ty, 0); }); for (const [p, w] of [[.38, .9], [.46, .5], [.53, .2]] as const) this.after(mv.leave + mv.back * p, () => { if (this.move === mv) this.dust(HERO.x + w, HERO.y, 0); });
    // Aufladen der Klinge
    this.run(hit * .55, (q, p) => { const [x, y] = w2s(this.hero.x, this.hero.y, 1.0); this.r.add.glow(x - 30, y + 40, 110, [.5, .3, 1], .7 * p); });
    return hit;
  }
  /** Welche Waffe der Held trägt. Haltung, Hiebe und Aussehen stehen in haltung.ts. */
  waffe: WaffenId = 'schwert'; private get w() { return WAFFEN[this.waffe]; } private ruht = 0; private kunst = 5;
  /** Ruhe: Atmen und Wind, nach ein paar ruhigen Sekunden ein Kunststück mit der Waffe. */
  private ruhe(): Haltung {
    if (this.move) { this.ruht = this.t; this.kunst = 4.5; } const q = this.t - this.ruht - this.kunst, L = this.w.kunst[this.w.kunst.length - 1]![0]; if (q > L) this.kunst += L + rnd(6, 10); return ruhe(this.w, this.t, q > 0 && q < L && this.heroAlive ? q : -1);
  }
  private heroPose(): Stand {
    const m = this.move; if (m) { const p = (this.t - m.t0 - m.leave) / m.back; this.ruht = this.t; this.kunst = 4.5; if (p >= 1) this.move = null; }
    return (this.move && this.blattZeit(this.move, this.t - this.move.t0)) ?? this.treffZeit() ?? { z0: this.ruhe(), x: HERO.x, y: HERO.y, z: 0, blatt: Math.floor(this.t * 8) };
  }
  /** Der Held steckt ein. schwer 0..1: leichte Treffer reißen ihn herum, ab .5 klappt er zusammen und rutscht zurück. Ein eigener Hieb läuft immer weiter, dann zuckt er nur; viele kleine Treffer hintereinander zählen als einer. */
  private treff: { t0: number; k: number; art: 0 | 1 | 2; n: number } | null = null; private treffN = 0; private treffT = -9;
  /** Liefert false, wenn der Treffer in einem eben gezeigten untergeht und nur klein aufblitzen soll. */ getroffen(k: number, block = false): boolean {
    if (!this.heroAlive) return true; const neu = this.t - this.treffT > .34 || this.t - this.treffT < .001 || k >= .5 && this.t - this.treffT > .2; if (neu) this.treffT = this.t; const q = this.treff ? this.t - this.treff.t0 : 9, T = this.treff, art = block ? 2 : k >= .5 ? 1 : 0;
    if (this.move) { this.mod(this.hero, .22, (p, _, o) => { o.x -= .30 * (.5 + k) * Math.sin(Math.PI * Math.min(1, p * 1.6)) * (1 - p) * (neu ? 1 : .4); }); return neu; }
    if (T && q > .01 && q < (T.art === 1 ? 1.1 : .7) && !(art === 1 && T.art !== 1)) return neu;
    this.treff = { t0: this.t, k, art, n: ++this.treffN }; if (art) for (const [d, x] of art === 1 ? [[.16, -.9], [.26, -1.35], [.36, -1.6]] as const : [[.03, -.2], [.12, -.5]] as const) { const n = this.treffN; this.after(d, () => { if (this.treff?.n === n) this.dust(HERO.x + x, HERO.y, 0); }); }
    return neu;
  }
  private treffZeit(): Stand | null {
    const T = this.treff; if (!T) return null; const q = this.t - T.t0, W = this.w, b = 40 + T.n % 2 * 10, bei = (z0: Haltung, x: number, blatt: number, z = 0): Stand => ({ z0, x: HERO.x + x, y: HERO.y, z, blatt: b + blatt }), aus = (a: number, e: number) => 1 - (1 - clamp((q - a) / (e - a))) ** 3;
    this.ruht = this.t; this.kunst = 4.5; const Z = W.zurueck, s = this.calm ? .5 : 1;
    if (T.art === 0) { const x = -.95 * s * aus(0, .16); if (q < .22) return bei(getroffen(W, 0), x, 0); if (q < .33) return bei(mische(getroffen(W, 0), W.ruhe, .45), x * .8, 1); if (q < .44) return bei(mische(getroffen(W, 0), W.ruhe, .8), x * .35, 2); }
    else if (T.art === 2) { const x = -.85 * s * aus(.02, .24); if (q < .30) return bei(getroffen(W, 2), x, 0); if (q < .40) return bei(mische(getroffen(W, 2), W.ruhe, .5), x * .65, 1); if (q < .48) return bei(mische(getroffen(W, 2), W.ruhe, .8), x * .3, 2); }
    else { const x = -1.75 * s * aus(0, .42); if (q < .15) return bei(getroffen(W, 1), x, 0, .30 * Math.sin(Math.PI * q / .15) * s); if (q < .40) return bei(Z[3]!, x, 1); if (q < .54) return bei(Z[4]!, x, 2); if (q < .62) return bei(Z[5]!, x * .82, 3); if (q < .74) return bei(mische(Z[5]!, W.ruhe, .35), x * .45, 4, .26); if (q < .84) return bei(mische(Z[5]!, W.ruhe, .7), x * .12, 5); }
    this.treff = null; return null;
  }
  /** Kritische Hiebe haben drei Abläufe: 0 quer durchs Feld, 1 senkrecht aus der Luft, 2 viele Schnitte aus allen Richtungen. Erst Linien und Stille, beim Einschlag reißt das Bild entlang der Linien auf. */
  private durchziehen(art: number, ziel: Actor, von: { x: number; y: number }, bis: { x: number; y: number }, hit: number, pal: Pal): void {
    const [ax, ay] = w2s(von.x, von.y, .95), [bx, by] = w2s(bis.x, bis.y, .95), [zx, zy] = ziel.at(ziel.size * .5), los = hit * this.los, rest = hit - los;
    const linie = (x: number, y: number, w: number, ab: number, dauer: number, b = 2.6) => { const c = Math.cos(w), s = Math.sin(w); this.run(hit + .02 - ab, (q, p) => { const a = -1250, e = a + 2500 * Math.min(1, q / Math.max(.03, dauer)); this.r.front.seg(K.LINE, x + c * a, y + s * a, x + c * e, y + s * e, b * (1 - .45 * p), 5, [1, 1, 1], pal[1], pal[2], 1); }, ab); };
    const L: Riss[] = art === 1 ? [{ x: zx, y: zy, w: Math.PI / 2 + .10 }] : art === 2 ? [{ x: zx, y: zy, w: -.42 }, { x: zx, y: zy, w: .62 }] : [{ x: (ax + bx) / 2, y: (ay + by) / 2, w: Math.atan2(by - ay, bx - ax) - .07 }];
    if (art === 2) { for (let i = 0; i < 7; i++) { const l = i < 2 ? L[i]! : { x: zx + rnd(-130, 130), y: zy + rnd(-70, 60), w: rnd(-1.3, 1.3) }; linie(l.x, l.y, l.w, los + rest * .72 * i / 7, rest * .1, i < 2 ? 2.8 : 1.6); } } else linie(L[0]!.x, L[0]!.y, L[0]!.w, art === 1 ? hit - rest * .26 : los, rest * (art === 1 ? .2 : .3));
    // Erst stehen die Impact-Frames, dann reißt das Bild auf und die Kamera fällt zurück. Während des Stillstands läuft die Uhr mit einem Zehntel.
    this.kritLinien = L; this.kritHalt = this.nahNeu ? KRIT_BILD : KRIT_BILD_KURZ; const steht = this.tempo < 2.5 ? this.kritHalt * .1 : 0;
    if (!this.calm) { this.after(hit + steht, () => { this.riss = { L, t0: this.t, c: pal[1], k: art === 2 ? .62 : 1 }; }); if (this.nahNeu) this.after(hit + steht, () => { this.stoss(.04, zx, zy); this.shake(20); this.welle(zx, zy, 760, 26, .42); }); }
  }
  private riss: { L: Riss[]; t0: number; c: V3; k: number } | null = null; private kritArt = 0; /** Steht vorher fest, weil die Augen mehr Zeit brauchen. */ private kritNaechste = Math.floor(Math.random() * ARTEN); private los = KRIT_LOS;
  // Nahaufnahme vor dem kritischen Hieb, nur ab und zu, damit sie etwas Besonderes bleibt.
  private nahbild = new Nahbild(HELDEN.prinz.augen, HELDEN.prinz.schein); private nahKrit = -1e9; private nahS = 1; private nahAn = false;
  /** Zeigt der nächste kritische Hieb die Nahaufnahme? Davon hängt ab, wie lange er ausholt. */
  nahBereit(): boolean | 'auge' { return !this.calm && this.tempo <= 2.5 && this.t - this.nahKrit > 8 * this.tempo && (this.kritNaechste === 0 ? 'auge' : true); }
  /** Wann in der eben gestarteten Nahaufnahme etwas aufblitzt, in Sekunden. */ get nahBlitz(): number { return this.kritArt === 0 ? this.nahS * AUF : .05; }
  get kritLos(): number { return this.los; }
  /** Hat der eben gestartete Hieb eine Nahaufnahme? */ get nahNeu(): boolean { return this.t - this.nahKrit < .01; }
  private nahaufnahme(): void { const c = document.querySelector<HTMLCanvasElement>('#nah'); if (!c) return; const q = (this.t - this.nahKrit) / this.nahS, an = q >= 0 && this.nahbild.zeichne(c, q); if (an !== this.nahAn) { this.nahAn = an; c.hidden = !an; } }
  private kritZeit(m: HeroMove, q: number): Stand | null {
    if (q >= m.leave) return null; const u = q / m.hit, W = this.w, von = m.chainFrom ?? HERO, da = { x: m.tx, y: m.ty }, n = q - m.hit, L = (m.leave - m.hit) / .62, rest = (u - this.los) / (1 - this.los);
    if (u < .09 && !m.chainFrom) return { z0: haltung(W, 1, 1.2), ...von, z: 0, blatt: 1 }; if (u < this.los) return { z0: W.krit[0]!, ...von, z: 0, blatt: 2 };
    if (m.art === 1) { const H = (t: number) => haltung(W, 0, t), hoch = 2.5; return rest < .2 ? { z0: H(1.47), ...da, z: hoch * .8, blatt: 3, strich: [von, da] } : rest < .74 ? { z0: H(1.5), ...da, z: hoch, blatt: rest < .47 ? 4 : 5 } : n < 0 ? { z0: H(1.74), ...da, z: 0, blatt: 6, wisch: true } : { z0: H(n < .06 ? 1.76 : n < .44 * L ? 1.9 : 2.1), ...da, z: 0, blatt: n < .06 ? 7 : n < .44 * L ? 8 : 9 }; }
    if (m.art === 2 && n < 0 && rest < .74) { const i = Math.floor(rest / .74 * 5), s = i % 2 ? 1 : -1, ort = { x: m.zx + s * (1.5 + .3 * i), y: m.ty + (i % 3 - 1) * .5 }, alt = { x: m.zx - s * 1.6, y: m.ty }; return { z0: haltung(W, [1, 0, 2, 1, 0][i]!, 1.76), ...ort, z: [.1, 1.2, .3, .9, 0][i]!, blatt: 3 + i, strich: [alt, ort] }; }
    const b = m.art === 2 ? 10 : 3; return rest < .2 && m.art === 0 ? { z0: W.krit[1]!, ...da, z: 0, blatt: b, strich: [von, da] } : { z0: W.krit[n < .40 * L ? 1 : 2]!, ...da, z: 0, blatt: n < .40 * L ? b + 1 : b + 2, dehn: n < 0 ? 1.12 : 1 };
  }
  /** Der Hieb als Folge gezeichneter Blätter statt fließender Bewegung: geduckt halten, Strich quer übers Feld, Pose halten, Wischbild, Einschlag halten. */
  private blattZeit(m: HeroMove, q: number): Stand {
    const K_ = m.krit ? this.kritZeit(m, q) : null; if (K_) return K_;
    const u = q / m.hit, da = { x: m.tx, y: m.ty }, von = m.chainFrom ?? HERO, auf = (f: number) => ({ x: m.tx + (HERO.x - m.tx) * f, y: m.ty + (HERO.y - m.ty) * f });
    const zu = (tq: number, blatt: number, o: Partial<Stand> = {}): Stand => ({ z0: haltung(this.w, m.hieb, tq), ...da, z: 0, blatt, ...o }), hoch = [1.15, .05, .12, 1.2, .3][m.hieb] ?? .3;
    if (q < m.hit) {
      if (m.chainFrom) return u < .3 ? zu(1.36, 1, { ...von }) : u < .74 ? zu(1.5, 2, { z: hoch * .6 }) : zu(1.74, 3, { wisch: true });
      return u < .42 ? zu(u < .14 ? 1.2 : 1.13, u < .14 ? 1 : 2, { ...von }) : u < .57 ? zu(1.36, 3, { strich: [von, da], x: von.x + (m.tx - von.x) * .82, y: von.y + (m.ty - von.y) * .82, z: hoch * .7 })
        : u < .88 ? zu(u < .72 ? 1.47 : 1.5, u < .72 ? 4 : 5, { z: hoch * (u < .72 ? .94 : 1) }) : zu(1.74, 6, { wisch: true });
    }
    const n = q - m.hit; if (q < m.leave) return n < .05 ? zu(1.76, 7) : n < .13 ? zu(1.90, 8) : n < .26 ? zu(1.86, 9) : n < .34 ? zu(1.97, 10) : zu(2.1, 11);
    // Rückweg: abstoßen, Luft, Luft, tiefe Landung, rutschen, aufrichten, Klinge ausschlagen
    const p = (q - m.leave) / m.back, R = this.w.zurueck, r = (i: number, blatt: number, o: Partial<Stand>): Stand => ({ z0: R[i]!, ...HERO, z: 0, blatt, ...o });
    return p < .10 ? r(0, 12, da) : p < .19 ? r(1, 13, { ...auf(.30), z: 1.25, strich: [da, auf(.30)] }) : p < .30 ? r(1, 14, { ...auf(.56), z: 1.55 }) : p < .38 ? r(2, 15, { ...auf(.82), z: .85 })
      : p < .46 ? r(3, 16, auf(.93)) : p < .53 ? r(3, 17, auf(.97)) : p < .66 ? r(3, 18, HERO) : p < .76 ? r(4, 19, HERO) : p < .93 ? r(5, 20, HERO) : { ...r(5, 21, HERO), z0: mische(R[5]!, this.w.ruhe, .6) };
  }
  /** Lichtspur, die genau dem Weg der Klinge folgt. Mit dem Build wird sie größer und mehrfarbig. */
  private schweif(): void {
    const m = this.move; if (!m || m.krit) return; const q = this.t - m.t0, nach = q - m.hit, vor = m.hit * .12; if (nach > .2 || nach < -vor) return; const N = 26, P: [[number, number], [number, number]][] = [], k = this.macht;
    const kopf = Math.min(1.80, 1.5 + .24 * (nach + vor) / vor), ab = 1.48 + (kopf - 1.48) * clamp((nach - .03) / .17); const [x, y] = w2s(m.tx, m.ty); for (let i = 0; i <= N; i++) { const [u, v] = klinge(haltung(this.w, m.hieb, ab + (kopf - ab) * i / N), this.w); P.push([[x + u[0], y + u[1]], [x + v[0], y + v[1]]]); }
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
  private aura(x: number, y: number): void {
    const k = this.macht, w = this.move ? 1.25 : 1; if (this.heroDown) return; this.r.add.glow(x, y + 4, 150 + 90 * k, [.34, .16, 1], (.14 + .26 * k) * w, .16); this.r.lights.push({ x, y: y - 90, r: 330 + 260 * k, s: .12 + .22 * k, c: [.45, .3, 1] });
    const n = Math.floor(3 + 7 * k); for (let i = 0; i < n; i++) { const z = this.t * (.35 + .07 * (i % 4)) + i * .618, f = z % 1, sd = Math.floor(z) * 7.3 + i * 3.1, px = x + 80 * Math.sin(sd) + 14 * Math.sin(this.t * 2 + i), py = y - 60 - 230 * f; this.r.lines.seg(K.LINE, px, py, px + 2 * Math.sin(i), py - 3 - 3 * k, 1.3 * (1 - f) + .4, 7, [1, .95, 1], [.6, .36, 1], [.3, .1, .9], .8 * Math.sin(Math.PI * f)); } // Funken im Rauch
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
    const P = Array.from({ length: n }, () => { const a = rnd(...ang); return { c: Math.cos(a), s: Math.sin(a), v: rnd(...sp), l: rnd(...life), w: rnd(.45, 1.15) ** 1.6 * w, z: rnd(.018, .042) }; });
    this.run(life[1], q => { for (const p of P) { if (q > p.l) continue; const f = (z: number) => { const k = p.v * (1 - Math.exp(-d * z)) / d; return [x + p.c * k, y + p.s * k + g * z * z / 2] as const; }; const a = f(Math.max(0, q - p.z)), b = f(q), k = 1 - q / p.l; this.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], Math.max(.7, p.w * k), 12, pal[0], pal[1], pal[2], Math.min(1, k * 2.2)); } }, delay);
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
    const fy = art === 1 ? -1 : art === 2 ? .62 : 1, ro = art === 1 ? .12 : art === 2 ? .10 : -.12;
    const [x, y] = w2s(a.x - .9, a.y, Math.min(2.2, a.size * .55 + .55)), R = big ? 262 : 150;
    this.run(.42, q => {
      const p = Math.min(1, q / .08), a1 = -128 + 196 * ease(p), a0 = -128 + 178 * ease(clamp((q - .08) / .34)) * .6, er = seg(q, .17, .42) * 1.05;
      this.r.add.box(K.CRES, x, y, R * 1.35, R * 1.35 * .92 * fy, R * 1.35, R * 1.35, [R, a0, a1, er], pal[0], pal[1], pal[2], 1, ro);
      if (big) this.r.add.box(K.CRES, x + 4, y + 4, 190 * 1.35, 190 * 1.13 * fy, 190 * 1.35, 190 * 1.35, [190, a0 + 6, a1 - 5, Math.min(1.05, er * 1.25)], [1, .9, .75], [.9, .87, .8], [.45, .44, .5], .5, ro);
    });
  }
  flinch(a: Actor, k: number, white = true): void {
    if (a === this.hero && !this.getroffen(k > .9 ? .7 : .3)) { white = false; k *= .3; }
    if (a !== this.hero && !a.dead && (!a.clip || a.clip.n === 't' || clipOver(a.clip, this.t))) a.clip = { n: 't', t0: this.t, hit: WESEN[a.sprite] ? .13 + .07 * Math.min(2, k) : .13, back: .13, hold: 0 };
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
    const P = Array.from({ length: n }, () => ({ d: rnd(0, .4), o: rnd(-120, 40), j: rnd(-26, 26), w: rnd(1.5, 4) }));
    this.run(dur, (_, p) => { const e = b(); for (const s of P) { const f = (z: number): [number, number] => { const u = ease(clamp(z)); return [a[0] + (e[0] - a[0]) * u + s.j * Math.sin(u * 3.14), a[1] + (e[1] - a[1]) * u + s.o * 4 * u * (1 - u) + s.j * (1 - u)]; }; const k = (p - s.d) / .6; if (k <= 0 || k >= 1) continue; const u = f(k - .07), v = f(k); this.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], s.w, 14, ...pal, 1); } }, delay);
  }
  heal(a: Actor, delay = 0): void {
    const [x, y] = w2s(a.x, a.y), P = Array.from({ length: 22 }, () => ({ x: rnd(-60, 60), v: rnd(120, 300), d: rnd(0, .35), w: rnd(1.5, 3.5), h: rnd(-20, 40) }));
    this.run(.9, q => { for (const p of P) { const k = q - p.d; if (k < 0 || k > .55) continue; const Y = y + p.h - p.v * k; this.r.lines.seg(K.LINE, x + p.x, Y + 14, x + p.x, Y, p.w * (1 - k / .55), 12, ...LEAF, 1); } this.r.add.glow(x, y - 60, 170, [.35, .9, .35], .8 * Math.sin(Math.PI * Math.min(1, q / .9))); this.r.lights.push({ x, y: y - 90, r: 420, s: 1.1 * Math.sin(Math.PI * Math.min(1, q / .9)), c: [.45, 1, .45] }); }, delay);
    this.ring(x, y, 30, 130, [.35, .9, .35], .5, .42, .9, delay);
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
  die(a: Actor, delay = 0): void {
    this.after(delay, () => { a.dead = this.t; a.clip = null; if (a.sprite === 'tod' || a.geht || a.sprite === 'sandmann') return; /* gehen ohne Funken: der eine still, der andere als Sand */ if (sterben(this, a, FALL)) return; const [x, y] = a.at(a.size * .4), P = Array.from({ length: 70 }, () => ({ b: rnd(FALL - .05, FALL + .5), l: rnd(.35, .75), x: x + rnd(-45, 55) * a.size * .5, y: y + rnd(-60, 70) * a.size * .5, v: rnd(50, 180), s: rnd(0, 6), w: rnd(1.5, 4.5) }));
      this.run(1.6, q => { for (const p of P) { const k = q - p.b; if (k < 0 || k > p.l) continue; const f = (z: number) => [p.x + 30 * z + 18 * Math.sin(p.s + z * 6), p.y - p.v * z] as const, u = f(Math.max(0, k - .05)), v = f(k); this.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], p.w * (1 - k / p.l), 12, ...GOLD, .9); } }); });
  }

  // ---------- Bild ----------
  update(dt: number): void { this.adt += dt; this.t += dt; this.lastDt += dt; if (this.t > this.nextBlink) { this.blink = 1; this.nextBlink = this.t + rnd(2, 5.5); } this.blink = Math.max(0, this.blink - dt * 7); const k = 1 - Math.exp(-dt * 9); this.dimNow += (this.dimTo - this.dimNow) * k; this.veilNow += (this.veil - this.veilNow) * (1 - Math.exp(-dt * 6)); this.fx = this.fx.filter(f => this.t - f.t0 < f.dur || (f.dur <= .001 && this.t - f.t0 < (f.offen ? 2 : .2))); }
  draw(): void {
    if (this.lidB) { const b = this.lidB; lid(lidstand(b, this.t), this.calm); if (this.t > b.t0 + b.zu + b.dunkel + b.auf) { this.lidB = null; lidWeg(); } }
    const r = this.r, t = this.t; r.begin(t); r.dim = this.dimNow; if (this.move?.krit && !this.calm) { const u = (t - this.move.t0) / this.move.hit; if (u > this.los && u < 1) { r.dim = 1; const [x, y] = w2s(this.hero.x, this.hero.y, 1); r.lights.push({ x: x - 60, y: y - 60, r: 420, s: 1.1, c: (this.klinge ?? AURA)[1] }); } } r.tint = this.stageTint; r.dark = this.veilNow;
    // Lagerfeuer
    if (this.world.ort !== 'schlaf') { const fl = 1 + .10 * Math.sin(t * 17) + .06 * Math.sin(t * 29 + 1); r.lights.push({ x: FIRE[0], y: FIRE[1] - 20, r: 640 + 120 * (this.fire - 1), s: .52 * fl * (1 - .35 * this.dimNow) * this.fire, c: [1, .54, .24], fest: true });
    const fh = 85 * (1 + .25 * (this.fire - 1)); this.fireQuad(FIRE[0], FIRE[1] + 20, 60 * (.8 + .2 * this.fire), fh);
    for (let i = 0; i < 12; i++) { const k = (t * .45 + i * .618) % 1, xo = Math.sin(i * 5.3) * 16, f = (z: number) => [FIRE[0] + xo + 26 * Math.sin(i * 2 + z * 7) * z, FIRE[1] - 30 - 190 * z] as const, a = f(k), b = f(k + .02); r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], 2.6 * (1 - k), 9, [1, .8, .4], [1, .5, .1], [.8, .2, .02], .55); } }
    this.flecken = this.flecken.filter(f => t - f.t0 < 11); for (const f of this.flecken) { const q = t - f.t0; if (q < 0) continue; const g = 1 - Math.exp(-q * 26), R = f.r * (.4 + .6 * g) * 1.5, al = .92 * (1 - clamp((q - 7) / 4)), nass = Math.max(0, 1 - q / 5); r.img.box(K.FLECK, f.x, f.y, R, R * .42, 1, 1, [f.s], f.farbe ? [f.farbe[0] * .5, f.farbe[1] * .5, f.farbe[2] * .5] : f.art > 1 ? [.035, .03, .05] : f.art ? [.20, .05, .40] : [.30, .008, .02], f.farbe ? [(.35 + .65 * f.farbe[0]) * nass, (.35 + .65 * f.farbe[1]) * nass, (.35 + .65 * f.farbe[2]) * nass] : f.art > 1 ? [.16 * nass, .10 * nass, .08 * nass] : f.art ? [.72 * nass, .45 * nass, nass] : [.95 * nass, .30 * nass, .28 * nass], undefined, al); }
    const live = this.fx.slice(); for (const f of live) { const q = t - f.t0; if (q >= 0 && (q < f.dur || f.dur <= .001)) f.f(q, clamp(q / f.dur)); }
    this.world.draw(r, t, this.dimNow, r.lights.reduce((m, l) => Math.max(m, l.r > 500 ? l.s : 0), 0));
    // Figuren
    this.blickBild(); this.nahaufnahme(); if (this.heroVisible) this.drawHero(); this.adt = Math.min(.1, this.adt); for (const a of this.actors.values()) this.drawActor(a); this.adt = 0;
    // Kamera
    let sh = 0, zo = 1; for (const s of this.shakes) { const q = t - s.t0; if (q >= 0 && q < .45) sh += s.s * Math.exp(-q * 10); } this.shakes = this.shakes.filter(s => t - s.t0 < .45);
    for (const p of this.punch) zo += p.a * Math.exp(-(t - p.t0) * 9); this.punch = this.punch.filter(p => t - p.t0 < .6); zo += sh * .0012;
    this.wellen = this.wellen.filter(w => t - w.t0 < w.dur); for (const w of this.wellen.slice(-4)) { const p = (t - w.t0) / w.dur; if (p >= 0) r.waves.push([w.x, w.y, w.r * (1 - (1 - p) ** 2.2), w.s * (1 - p)]); }
    let ab = 0; for (const p of this.punch) ab += p.a * Math.exp(-(t - p.t0) * 11); r.ab = Math.min(.016, ab * .22);
    // Lange Impact-Frames gehören dem Bild allein: Balken, Knöpfe und Log treten so lange zurück (bleiben aber anklickbar)
    const frei = !!this.einschlag?.linien && this.einschlag.dur > 300 / this.tempo && performance.now() - this.einschlag.t0 <= this.einschlag.dur; if (frei !== this.frei) { this.frei = frei; document.querySelector('#hud')?.classList.toggle('impact', frei); }
    if (this.einschlag) { const e = this.einschlag, q = performance.now() - e.t0; if (q > e.dur) this.einschlag = null; else { if (e.linien) { const p = q / e.dur, B = e.dur > 300 / this.tempo ? [.11, .33, .70] : [.2, .5, 1]; let i = 0; while (i < 3 && p >= B[i]!) i++; const a = i ? B[i - 1]! : 0; // Blatt für Blatt, die Tusche wechselt nur alle 1/12 s
        r.impact = [e.x, e.y, i + 1, (Math.floor(q / 83) * .37 + .13) % 1]; r.hieb = [0, 1].map(j => { const l = e.linien![j]; return l ? [l.x, l.y, l.w, 1] : [0, 0, 0, 0]; }); r.hiebZeit = (p - a) / ((B[i] ?? 1) - a); zo += .035 * p; } else r.impact = [e.x, e.y, q < e.dur * .42 ? 1 : 2, Math.random()]; r.impactC = e.c; } }
    r.cam = { x: 1060, y: 600, z: zo, dx: sh * Math.sin(t * 72 + 1), dy: sh * .7 * Math.cos(t * 93) };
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
    a.mods = a.mods.filter(m => this.t - m.t0 < m.dur); for (const m of a.mods) { const q = this.t - m.t0; if (q >= 0) m.f(q / m.dur, q, o); } return o;
  }
  private adt = 0;
  /** Zeichnet den Rattenfänger live, alle 1/12 Sekunde ein neues Blatt wie beim Helden. Er leuchtet limettengrün. */
  private drawFaenger(a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
    const F = this.faenger; if (!F) return; const t = this.t, c = a.clip, schlag = c && c.n === 'a' && t - c.t0 > c.hit * .45, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, spielt = t < a.spielt, S = Math.max(.6, 1.5 * this.r.quality);
    const b = Math.floor(t * 12) * 8 + (matt ? 1 : spielt ? 2 : schlag ? 3 : zuckt ? 4 : 0); if (b !== this.fBlatt) {
      this.fBlatt = b; const P = matt ? F_POSEN.matt : spielt ? F_POSEN.spiel : schlag ? F_POSEN.zeig : zuckt ? F_POSEN.zuck : F_POSEN.ruhe, w = Math.sin(t * 1.7);
      F.miene = matt || zuckt ? 'schmerz' : schlag ? 'wut' : spielt ? 'ernst' : 'grins'; const p = spielt ? { ...P, hr: [P.hr[0] + 6 * Math.sin(t * 2.6), P.hr[1], P.hr[2] + 3 * Math.sin(t * 2.6)] as typeof P.hr } : P === F_POSEN.ruhe ? { ...P, cr: [P.cr[0], P.cr[1] + 1.6 * w, P.cr[2]] as typeof P.cr } : P;
      this.r.heroPic(HB.n + 2, F.male(p, x, y, 1 / 12, t, S, HB, spielt || (t + 1.3) % 4.7 < .09 ? 1 : 0)); this.fGlut = F.leuchten().augen; this.fRohr = F.rohr(); }
    if (!a.dead && this.fRohr.length) { const [p, q] = this.fRohr as [[number, number], [number, number]], m = a.scale; this.r.lines.seg(K.LINE, x + p[0] * m, y + p[1] * m, x + q[0] * m, y + q[1] * m, 1.2, 12, [.90, 1, .95], [.34, .80, .56], [.04, .30, .16], spielt || schlag ? .8 : .42); }
    if (!a.dead && !spielt && !matt) for (const [u, v] of this.fGlut) { this.r.add.glow(x + u * a.scale, y + v * a.scale, 10, [.16, .95, .52], .55, .45); this.r.add.glow(x + u * a.scale, y + v * a.scale, 3.2, [.80, 1, .90], 1.5, .7); }
    const L: V3 = [.18, .82, .38], k = (1 - die) * born; this.r.lights.push({ x, y: y - 130, r: 420, s: (.34 + (spielt ? .5 : 0)) * k, c: L }); this.r.add.glow(x, y + 4, 190, L, .16 * k, .16);
    this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot - (a.dead ? -.9 * clamp((t - a.dead) / FALL) : 0), sq: o.sq, scale: a.scale, flip: 1, al: a.al * born, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? 0 : matt ? .25 : .75 + (spielt ? .35 : 0) + (this.calm ? 0 : .05 * Math.sin(t * 3)), auraM: LIMETTE });
  }
  /** Knusperhexe, wird erst vor ihrem Kampf geladen. */ hexe: Hexe3D | null = null; private hBlatt = -1; private hGlut: [number, number][] = []; private hStock: [number, number][] = [];
  /** Zeichnet die Knusperhexe live, alle 1/12 Sekunde ein neues Blatt. Sie bleibt dunkel, nur Umriss und Augen glühen rosa. */
  private drawHexe(a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
    const F = this.hexe; if (!F) return; const t = this.t, c = a.clip, schlag = !!c && c.n === 'a' && t - c.t0 > c.hit * .45, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, S = Math.max(.6, 1.5 * this.r.quality), b = Math.floor(t * 12) * 8 + (matt ? 1 : schlag ? 3 : zuckt ? 4 : 0);
    if (b !== this.hBlatt) { this.hBlatt = b; const w = Math.sin(t * 1.5), R = H_POSEN.ruhe, P = matt ? H_POSEN.matt : schlag ? H_POSEN.zeig : zuckt ? H_POSEN.zuck : { ...R, cr: [R.cr[0], R.cr[1] + 1.8 * w, R.cr[2]] as typeof R.cr, kr: [R.kr[0] + 3 * Math.sin(t * .7), R.kr[1], R.kr[2] + 2 * Math.sin(t * .9)] as typeof R.kr };
      F.miene = matt || zuckt ? 'schmerz' : schlag ? 'wut' : 'mild'; this.r.heroPic(HB.n + 2, F.male(P, x, y, 1 / 12, t, S, HB, (t + 1.3) % 5.3 < .09 ? 1 : 0)); this.hGlut = F.leuchten().augen; this.hStock = F.rohr(); }
    const k = (1 - die) * born, L: V3 = [1, .30, .62], puls = this.calm ? 1 : .88 + .12 * Math.sin(t * 4.2);
    if (!a.dead && this.hStock.length) { const [p, q] = this.hStock as [[number, number], [number, number]], m = a.scale; this.r.lines.seg(K.LINE, x + p[0] * m, y + p[1] * m, x + q[0] * m, y + q[1] * m, 1.1, 10, [1, .80, .88], [1, .22, .50], [.40, .02, .20], schlag ? .7 : .28); }
    if (!a.dead && !matt) for (const [u, v] of this.hGlut) { this.r.add.glow(x + u * a.scale, y + v * a.scale, 13, [1, .16, .56], .62 * puls, .45); this.r.add.glow(x + u * a.scale, y + v * a.scale, 3.6, [1, .82, .94], 1.5 * puls, .7); }
    this.r.lights.push({ x, y: y - 110, r: 400, s: .34 * k, c: L }); this.r.add.glow(x, y + 4, 170, L, .16 * k, .16);
    this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot - (a.dead ? -.9 * clamp((t - a.dead) / FALL) : 0), sq: o.sq, scale: a.scale, flip: 1, al: a.al * born, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? 0 : matt ? .25 : .75 + (this.calm ? 0 : .05 * Math.sin(t * 3)), auraM: ROSA });
  }
  /** Gevatter Tod, wird erst vor seinem Kampf geladen. */ tod: Tod3D | null = null; private tBlatt = -1; private tGlut: [number, number][] = [];
  /** Zeichnet Gevatter Tod live, nur sechs Blätter je Sekunde. Er steht fast still: weißer Schein und Augen bleiben gleich hell, nichts pulsiert, nichts schwebt. */
  private drawTod(a: Actor, x: number, y: number, sy: number, o: Pose, born: number): void {
    const F = this.tod; if (!F) return; x = w2s(a.x + (o.x - a.x) * .15, a.y)[0]; const t = this.t, c = a.clip, schlag = !!c && c.n === 'a' && t - c.t0 > c.hit * .45, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, S = Math.max(.6, 1.7 * this.r.quality), b = Math.floor(t * 6) * 8 + (matt ? 1 : schlag ? 3 : zuckt ? 4 : 0);
    if (b !== this.tBlatt) { this.tBlatt = b; const P = matt ? T_POSEN.matt : schlag ? T_POSEN.loesch : zuckt ? T_POSEN.zuck : T_POSEN.ruhe; this.r.heroPic(HB.n + 2, F.male(P, x, y, 1 / 6, t, S, HB, (t + 1.3) % 9.1 < .17 ? 1 : 0)); this.tGlut = F.augen(); }
    const weg = a.dead ? clamp((t - a.dead - .2) / 1.2) : 0, k = (1 - weg) * born, m = a.scale, L: V3 = [.72, .80, 1]; // besiegt bleibt er stehen und verlischt
    if (!a.dead && !matt) for (const [u, v] of this.tGlut) { this.r.add.glow(x + u * m, y + v * m, 6, [.80, .88, 1], .28, .5); this.r.add.glow(x + u * m, y + v * m, 2.4, [1, 1, 1], 1.9, .8); }
    this.r.lights.push({ x, y: y - 190, r: 460, s: .55 * k, c: L }); // die Augen bleiben schwarz, nur der Punkt leuchtet
    this.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot * .3, sq: 1, scale: m, flip: 1, al: a.al * k, hi: Math.max(o.hi, .8), wh: o.wh, die: 0, tint: o.tint, rim: [.30, .34, .46], left: false, ghost: 0, aura: a.dead ? 0 : matt ? .2 : .36, weiss: true });
  }
  /** Eine Note aus Licht: Kopf, Hals, Fähnchen. */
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
  private drawActor(a: Actor): void {
    const t = this.t, o = this.pose(a), fall = a.dead ? t - a.dead : 0, aus = FALL + (WESEN[a.sprite]?.liegt ?? 0), die = fall > aus ? clamp((fall - aus) / ZERFALL, .01) : 0; if (fall > (a.geht ? a.geht : a.sprite === 'tod' ? 1.5 : aus + ZERFALL + .03)) return; if (a.clip && clipOver(a.clip, t)) a.clip = null;
    const br = Math.sin(t * 2.6 + a.phase), born = clamp((t - a.born) / .5); o.sq *= 1 + .006 * br; if (a.float) o.z += .16 * br;
    const [x, y] = w2s(o.x, o.y, o.z), [sx, sy] = w2s(o.x, o.y); const eigen = this.maler.get(a.sprite), hexe = a.sprite === 'hexe', tod = a.sprite === 'tod', boss = hexe || tod || a.sprite === 'faenger', f = boss || eigen || a.zeichner ? '' : a.fest || (o.bild && !a.dead ? `${a.sprite}_${o.bild}` : frameOf(a.sprite, t, a.phase, a.clip, a.dead));
    if (a.schein) { const c = a.schein, k = (1 - die) * (.85 + .15 * Math.sin(t * 5)); this.r.lights.push({ x, y: y - a.size * 30, r: 380, s: .75 * k, c }); this.r.add.glow(x, y - a.size * 28, a.size * 58, c, .34 * k, 1.1); }
    this.r.shadows.push([sx + 8, sy + 2, a.shadow * (1 - .1 * Math.min(4, o.z)), (1 - die) * born]);
    atmen(this, a, x, y, this.adt);
    if (o.mit) this.r.lights.push({ x: x - 30, y: y - a.size * 45, r: 230 + 40 * a.size, s: o.mit * Math.min(.85, 2 / a.size), c: a.left ? [.62, .76, 1] : [.95, .80, .62] });
    if (!a.dead && (a.bleed || a.gift || a.brand)) anhaltend(this, a, x, y, this.adt);
    if (a.toene && !a.dead) for (let i = 0; i < a.toene; i++) { const w = t * 1.5 + i * 6.283 / Math.max(3, a.toene), k = .72 + .28 * Math.sin(w); this.note(x + 62 * Math.cos(w), y - a.size * 58 - 34 + 15 * Math.sin(w), 9 * (.8 + .3 * k), LIED, .55 + .45 * k, 0, i); }
    if (eigen) return eigen(a, x, y, sy, o, die, born);
    if (a.zeichner) return a.zeichner(this, a, x, y, sy, o, die, born);
    if (a.sprite === 'ofen') ofenGlut(this, a, (1 - die) * born, 0, 0);
    if (tod) return this.drawTod(a, x, y, sy, o, born);
    if (hexe) return this.drawHexe(a, x, y, sy, o, die, born);
    if (boss) return this.drawFaenger(a, x, y, sy, o, die, born);
    if (a.key === 'irrlicht' || a.sprite === 'irrlichtG') { const g = a.sprite === 'irrlichtG'; const c: V3 = g ? [.55, 1, .35] : [.35, .95, .85]; this.r.lights.push({ x, y: y - 60, r: 280, s: .4 * (1 - die), c }); this.r.add.glow(x, y - 70, 120, c, .38 * (1 - die)); }
    if (a.sprite === 'kerze' && !a.dead) { const [u, v] = w2s(o.x - .1, o.y, o.z + 2.35), k = born * (1 + .08 * Math.sin(t * 15 + a.phase)); this.r.lights.push({ x: u, y: v + 20, r: 300, s: .5 * k, c: [1, .66, .30] }); this.r.add.glow(u, v, 46, [1, .62, .24], .5 * k); }
    this.r.sprites.push({ atlas: 'fig', f, x, y, z: sy, rot: o.rot, sq: o.sq, scale: a.scale, flip: a.flip * (o.dreh ?? 1), al: a.al * born, hi: o.hi, wh: o.wh, die, tint: o.tint, rim: a.left ? [.35, .68, 1] : [1, .66, .25], left: a.left, ghost: 0 });
  }
  private blatt = ''; /** Neu gezeichnet wird nur, wenn ein neues Blatt dran ist. Dazwischen steht das Bild, gehaltene Posen bekommen alle 1/8 Sekunde ein neues Blatt für Haar und Mantel. */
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
    const s = `${this.move?.t0 ?? 0}|${p.blatt}|${Math.floor(this.t * 12)}`; const halte = p.blatt + '|' + (this.move?.t0 ?? 0), neu = halte !== this.halte; if (!neu && (s === this.blatt || this.t - this.pics[this.pic]!.t < .12)) return; this.blatt = s; this.halte = halte;
    this.pic = (this.pic + 1) % HB.n; const S = Math.max(.6, 1.5 * this.r.quality), b = this.treff && this.treff.art !== 2 && p.blatt % 10 < 3 ? .92 : this.blink > .5 ? 1 - (this.blink - .5) * .5 : this.blink * 2, m = this.move; let c: HTMLCanvasElement; this.held.dehn = p.dehn ?? 1;
    if (p.wisch && m) { const h = (t: number) => haltung(this.w, m.hieb, t), F = (this.klinge ?? AURA)[1].map(v => Math.round(255 * v)).join(','); c = this.held.wische(p.z0, [h(1.53), h(1.62)], Array.from({ length: 19 }, (_, i) => h(1.49 + .25 * i / 18)), x, y, this.t, S, HB, ['#120a26', `rgb(${F})`, '#ffffff']); }
    else { c = this.held.male(p.z0, x, y, this.lastDt, this.t, S, HB, b); this.glut = this.held.leuchten(); this.dampf = this.held.rauch(); } this.lastDt = 0; this.pics[this.pic] = { x, y, t: this.t }; this.r.heroPic(this.pic, c);
  }
  private dampf: [number, number] | null = null; private halte = ''; private glut: ReturnType<Held3D['leuchten']> = { kerzen: [], augen: [], schneide: [] };
  /** Was am Helden selbst leuchtet: Kerzen, Augen und Klinge. Der Körper bleibt sonst im Dunkeln. */
  /** Anteil der Kerzen in seiner Krone, die brennen. Gevatter Tod löscht sie. */ krone = 1;
  private glimmen(p: Stand, x: number, y: number): void {
    if (this.hero.al < .3) return; // ganz verdeckt, etwa in der Knospe der Fee
    if (this.heroDown || p.wisch || p.strich) return; const A = this.r.add, k = this.macht, zu = 1 - this.blink * .9, { augen, schneide: s, kerzen } = this.glut;
    kerzen.forEach(([u, v], i) => { const f = this.calm ? 1 : .86 + .09 * Math.sin(this.t * 11 + i * 2.1) + .05 * Math.sin(this.t * 23 + i * 4.7); A.glow(x + u, y + v - 2, 24 * f, [1, .5, .14], .55 * f, .6); A.glow(x + u, y + v - 2, 5.5, [1, .84, .45], 1.7 * f, .9); });
    // Dünne graue Fahne, die beim Steigen breiter wird und verblasst
    if (this.dampf) for (let i = 0; i < 12; i++) { const z = (this.calm ? 0 : this.t * .26) + i / 12, q = z % 1, n = Math.floor(z) * 12 + i, r = 17 + 36 * q; this.r.front.box(K.SMOKE, x + this.dampf[0] + 30 * q + 9 * Math.sin(q * 6 + this.t * .9) * q, y + this.dampf[1] - 4 - 92 * q, r, r * 1.15, 1, 1, [n * 3.7 % 90], [.74, .71, .84], undefined, undefined, 1.25 * Math.min(1, q * 8) * (1 - q)); }
    for (const [u, v] of augen) { A.glow(x + u, y + v, 13 + 8 * k, this.wer.schein.auge[0], (.42 + .3 * k) * zu, .45); A.glow(x + u, y + v, 3.5, this.wer.schein.auge[1], 1.1 * zu, .7); }
    if (this.waffe !== 'axt') for (let i = 0; i + 1 < s.length; i++) if (s[i]![2] && s[i + 1]![2]) this.r.lines.seg(K.LINE, x + s[i]![0], y + s[i]![1], x + s[i + 1]![0], y + s[i + 1]![1], .9, 11 + 10 * k, ...this.wer.schein.klinge, .6 + .35 * k);
  }
  private drawHero(): void {
    const p = this.heroPose(), a = this.hero; a.x = p.x; a.y = p.y; const o = this.pose(a); o.z += p.z; const [x, y] = w2s(o.x, o.y, o.z), [sx, sy] = w2s(o.x, o.y);
    this.malen(p, x, y);
    this.aura(sx, y); this.schweif();
    this.r.shadows.push([sx + 8, sy + 2, 62 * (1 - .1 * o.z), 1]); const base: Omit<Sprite, 'x' | 'y' | 'z' | 'ghost'> = { atlas: 'hero', f: String(this.pic), rot: o.rot - 1.35 * ease(this.heroDown), sq: o.sq, scale: 1, flip: 1, al: a.al, hi: o.hi, wh: o.wh, die: 0, tint: o.tint, rim: this.wer.schein.licht, left: true };
    if (p.strich) { const [A, B] = p.strich, n = 5; for (let i = 0; i < n; i++) { const f = i / n, [gx, gy] = w2s(A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, p.z * f); this.r.sprites.push({ ...base, x: gx, y: gy, z: sy - 9 + i, ghost: 1.12 + .6 * f, al: 1 }); } }
    this.r.sprites.push({ ...base, x, y, z: sy, ghost: 0, auraM: this.wer.schein.aura, aura: this.heroDown ? 0 : (.55 + .65 * this.macht) * (p.wisch ? .5 : 1) * (1 + (this.calm ? 0 : .06 * Math.sin(this.t * 3.1))) }); this.glimmen(p, x, y);
    if (this.shield > 0 && !this.heroDown) { const k = clamp(.45 + this.shield / 45), [cx, cy] = w2s(o.x, o.y, o.z + 1.35); this.r.add.box(K.DOME, cx, cy, 132, 150, 1.15, 1.15, [], TEAL[0], TEAL[1], TEAL[2], .75 * k); this.r.lights.push({ x: cx + 30, y: cy, r: 300, s: .45 * k, c: [.15, .85, .8] }); }
    if (this.charge > 0) { const [cx, cy] = w2s(o.x + .55, o.y, o.z + .35), k = clamp(this.charge / 40, .25); this.r.add.glow(cx, cy, 90 + 50 * k, [1, .7, .2], .9 * k); if (Math.random() < .3 + k * .5) { const an = rnd(0, 6.28), l = rnd(30, 80); this.bolt([[cx, cy], [cx + l * Math.cos(an), cy + l * Math.sin(an)]], GOLD, .7, 1.8, .22, 0); } }
    if (this.ready && !this.move) { const k = .5 + .5 * Math.sin(this.t * 3); this.r.add.box(K.RING, sx, sy, 100, 42, 1.2, 1.2, [.06], [1, .72, .3], undefined, undefined, .35 + .35 * k); }
  }
}
