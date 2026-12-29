/** Spielt einen Kampf auf der Bühne ab: holt Anstöße aus der Kampflogik und zeigt sie Glied für Glied. */
import { AUF } from './augenfilm.ts';
import { Combat } from '../core/combat.ts';
import type { EnemyState, Impulse, Step } from '../core/combat.ts';
import { B, CARDS, ENEMIES, TROOPS } from '../core/data.ts';
import type { CardId, EnemyId, TroopId } from '../core/data.ts';
import { WAIT, flott, raff, plan, signature, tempo } from '../core/pace.ts';
import { aufatmen, umschwung, wankt } from './wende.ts';
import { fuse } from '../core/fusion.ts';
import type { Glied } from '../core/fusion.ts';
import { GEFAEHRTEN } from '../core/gefaehrten.ts';
import * as GEF from './gefaehrten.ts';
import { dumpf, sfx } from './audio.ts';
import type { Bild } from './impact.ts';
import { bildplan } from './bildplan.ts';
import { COL } from './icons.ts';
import { gliedLabel } from './log.ts';
import * as FAENGER from './chef/faenger.ts';
import * as KOENIGIN from './chef/koenigin.ts';
import { AURA, Actor, ENEMY_POS, GOLD, ICE, LEAF, LIED, RED, Stage, TEAL, TROOP_POS, w2s } from './stage.ts';
import * as fx from './fx.ts';
import { SPIEL } from './spiel.ts';
import * as REGEL from './heldregel.ts';
import { GEISTGLUT, ladeSchaedel, raeumtAb, rollt } from './kegelbruder.ts';
import { BERNSTEIN, schnappt } from './rachen.ts';
import { GELB, kies } from './trommel.ts';
import { faengtPfand, insLeere, maskeFaengt, notiert, PROST, schiesst, tinte, versiegelt, weicher, zernagt } from './tinte.ts';
import { zuendet } from './zuendpunkt.ts';
import { WESEN, anlauf, trifft, verbrennt, wirkt } from './wesen.ts';
import type { UI } from './ui.ts';
import { CHEFBILD, DINGE, NEUE } from './chef/index.ts';
import { ton } from './chef/ton.ts';
import { daneben } from './chef/sandmann.ts';
import type { Chefbild, Look } from './chef/art.ts';
import { TREFFER } from './chef/treffer.ts';
import { faehigkeit, raumlicht } from './raumlicht.ts';
import type { Schauplatz } from '../core/map.ts';
import type { Ort } from './world.ts';

const LOOK: Record<EnemyId, Look> = {
  ratte: { sprite: 'ratte', size: 1.7, shadow: 42 }, scheuche: { sprite: 'scheuche', size: 3, shadow: 40 }, moorkroete: { sprite: 'moorkroete', size: 1.7, shadow: 66 },
  riese: { sprite: 'riese', size: 4.6, shadow: 92 }, wolfG: { sprite: 'wolfG', size: 2.2, scale: 1.3, shadow: 76 }, irrlichtG: { sprite: 'irrlichtG', size: 2.8, shadow: 40, float: true }, gloeckner: CHEFBILD.gloeckner!.look,
  apfel: { sprite: 'apfel', size: 2.0, shadow: 50 }, kerze: { sprite: 'kerze', size: 3, shadow: 42 }, ritter: { sprite: 'ritter', size: 2.9, shadow: 58 }, koenigin: CHEFBILD.koenigin!.look,
  pfeifratte: { sprite: 'pfeifratte', size: 1.7, shadow: 42 }, waechter: { sprite: 'waechter', size: 2.9, shadow: 62 }, musikanten: { sprite: 'musikanten', size: 3.8, shadow: 78 }, faenger: { sprite: 'faenger', size: 3.6, scale: 1.16, shadow: 74 },
  lebmann: { sprite: 'lebmann', size: 2.5, shadow: 54 }, gummi: { sprite: 'gummi', size: 2.8, shadow: 84 }, nussknacker: { sprite: 'nussknacker', size: 3.0, shadow: 54 },
  altwolf: NEUE.altwolf.look, ilsebill: NEUE.ilsebill.look, dasirrlicht: NEUE.dasirrlicht.look, hexe: NEUE.hexe.look, rumpel: NEUE.rumpel.look, tod: NEUE.tod.look, zahnfee: NEUE.zahnfee.look, sandmann: NEUE.sandmann.look, fee: NEUE.fee.look, blaubart: NEUE.blaubart.look, marionette: NEUE.marionette.look, teufel: NEUE.teufel.look, geist: NEUE.geist.look, frost: NEUE.frost.look, heinrich: NEUE.heinrich.look, schwestern: NEUE.schwestern.look, hans: NEUE.hans.look, kater: NEUE.kater.look, froschkoenig: NEUE.froschkoenig.look, nixe: NEUE.nixe.look, maus: NEUE.maus.look, einhorn: NEUE.einhorn.look, taenzerin: NEUE.taenzerin.look, menschenfresser: NEUE.menschenfresser.look, machandel: NEUE.machandel.look,
  kuechenjunge: { sprite: 'kuechenjunge', size: 2.6, shadow: 52 }, wachhund: { sprite: 'wachhund', size: 2.0, shadow: 70 }, koch: { sprite: 'koch', size: 3.4, shadow: 76 }, roggenmuhme: { sprite: 'roggenmuhme', size: 2.9, shadow: 62 }, spindelspinne: { sprite: 'spindelspinne', size: 1.9, shadow: 110 }, butzemann: { sprite: 'butzemann', size: 2.7, shadow: 66 }, koehler: { sprite: 'koehler', size: 2.8, shadow: 68 },
  torfmann: { sprite: 'torfmann', size: 2.8, shadow: 60 }, tintenhirsch: { sprite: 'tintenhirsch', size: 2.9, shadow: 104 }, galgenrabe: { sprite: 'galgenrabe', size: 1.5, shadow: 54 }, alraune: { sprite: 'alraune', size: 1.8, shadow: 48 }, weidenkerl: { sprite: 'weidenkerl', size: 3.4, shadow: 88 },
  herold: { sprite: 'herold', size: 2.9, shadow: 56 }, zofe: { sprite: 'zofe', size: 2.7, shadow: 66 }, henker: { sprite: 'henker', size: 3.1, shadow: 78 }, hofgans: { sprite: 'hofgans', size: 1.9, shadow: 62 }, lehnstuhl: { sprite: 'lehnstuhl', size: 2.6, shadow: 96 }, leibjaeger: { sprite: 'leibjaeger', size: 3.1, shadow: 68 }, leermantel: { sprite: 'leermantel', size: 2.6, shadow: 58 }, mundschenk: { sprite: 'mundschenk', size: 2.8, shadow: 84 },
  schreiber: { sprite: 'schreiber', size: 2.7, shadow: 62 }, pfaender: { sprite: 'pfaender', size: 3.1, shadow: 84 }, siegelkaefer: { sprite: 'siegelkaefer', size: 1.2, shadow: 78 }, leierkastenmann: { sprite: 'leierkastenmann', size: 2.8, shadow: 68 }, schuldtruhe: { sprite: 'schuldtruhe', size: 1.9, shadow: 104 }, waeger: { sprite: 'waeger', size: 3.2, shadow: 64 }, wachsmann: { sprite: 'wachsmann', size: 3.1, shadow: 78 }, aktenmotte: { sprite: 'aktenmotte', size: 1.3, shadow: 60 }, ...DINGE,
};
const T_LOOK: Record<TroopId, { sprite: string; size: number; shadow: number; float?: boolean }> = {
  egel: { sprite: 'egel', size: 1.2, shadow: 50 }, priesterin: { sprite: 'priesterin', size: 2.4, shadow: 44 }, knecht: { sprite: 'knecht', size: 2.6, shadow: 52 }, kroete: { sprite: 'kroete', size: 1.6, shadow: 68 }, wolf: { sprite: 'wolf', size: 1.5, shadow: 54 }, irrlicht: { sprite: 'irrlicht', size: 2.2, shadow: 32, float: true },
  kraehe: { sprite: 'kraehe', size: 2.4, shadow: 46 }, knochen: { sprite: 'knochen', size: 2.6, shadow: 54 }, ranke: { sprite: 'ranke', size: 1.8, shadow: 74 },
  schwan: { sprite: 'schwan', size: 2.5, shadow: 60 }, reh: { sprite: 'reh', size: 2.2, shadow: 62 }, falada: { sprite: 'falada', size: 2.0, shadow: 60, float: true }, zinn: { sprite: 'zinn', size: 2.5, shadow: 46 }, maeher: { sprite: 'maeher', size: 2.5, shadow: 58 },
};
/** Plätze der Gefährten: Hohe zuerst nach hinten neben den Helden, Flache davor, so verdeckt keiner den anderen. */
const HOCH: TroopId[] = ['knochen', 'schwan', 'knecht', 'maeher', 'zinn', 'kraehe', 'priesterin', 'falada', 'irrlicht', 'reh', 'ranke', 'kroete', 'egel', 'wolf'];
const platzVon = (id: TroopId, troops: { id: TroopId }[]): [number, number] => TROOP_POS[HOCH.filter(h => troops.some(t => t.id === h)).indexOf(id)] ?? TROOP_POS[0]!;
export function placeTroops(st: Stage, troops: { id: TroopId; passiv?: boolean; aktiv?: boolean }[]): void {
  troops.forEach(t => { const p = platzVon(t.id, troops); if (!st.actors.has(t.id)) { const a = new Actor({ key: t.id, x: p[0], y: p[1], left: true, ...T_LOOK[t.id] }); a.born = st.t; st.actors.set(t.id, a); } st.actors.get(t.id)!.stark = !!(t.passiv || t.aktiv); });
}
/** Wo der Spiegel der Königin steht. */
const SPIEGEL: [number, number] = [7.2, 2.2], GLAS: typeof GOLD = [[.95, .99, 1], [.50, .78, 1], [.24, .22, .85]];
const SCHLOSS: EnemyId[] = ['apfel', 'kerze', 'ritter', 'koenigin'], STADT: EnemyId[] = ['pfeifratte', 'waechter', 'musikanten', 'faenger'], SCHLAF: EnemyId[] = ['kuechenjunge', 'wachhund', 'koch', 'fee'];
/** Kulisse je Schauplatz. */
export const ORT: Record<Schauplatz, Ort> = { kueste: 'kueste', wald: 'wald', machandel: 'machandel', schloss: 'schloss', stadt: 'stadt', lebkuchen: 'lebkuchen', hoehle: 'hoehle', schlaf: 'schlaf', dach: 'dach', theater: 'theater', hoelle: 'hoelle', winter: 'winter', hohlweg: 'hohlweg', gruft: 'gruft', dorn: 'dorn', teich: 'teich', thronsaal: 'thronsaal', speicher: 'speicher', birken: 'birken', ballsaal: 'ballsaal', rosen: 'rosen', brunnen: 'brunnen', dorf: 'dorf' };
/** Hierhin läuft eine Truppe, die dem Lied folgt. */
const DRUEBEN: [number, number] = [6.4, -.9];
const place = (slot: number, id: EnemyId, all: EnemyId[]): [number, number] => {
  const eigen = all.map(e => CHEFBILD[e]).find(Boolean)?.platz?.(id, slot); if (eigen) return eigen;
  if (all.includes('faenger')) return id === 'faenger' ? [9.2, .8] : ([[3.9, 1.0], [4.6, -2.9], [6.2, 2.8], [8.4, -3.0]] as const)[slot] as [number, number] ?? ENEMY_POS[slot]!;
  if (all.includes('koenigin')) return id === 'koenigin' ? [9.7, .7] : ([[4.4, .5], [5.6, -2.7], [3.9, 2.7], [8.3, -2.9]] as const)[slot] as [number, number] ?? ENEMY_POS[slot]!;
  if (id === 'gloeckner') return [7.2, 1.0]; if (all.includes('gloeckner') && slot === 3) return [8.3, -1.9]; if (all.includes('gloeckner') && slot === 1) return [5.6, 2.7]; if (id === 'riese') return [6.6, .4]; if (all.includes('riese') && slot === 1) return [4.5, -2.7]; if (id === 'wolfG') return [5.4, -.3]; if (id === 'irrlichtG') return [7.2, .3];
  return ENEMY_POS[slot]!;
};
const ek = (uid: number) => 'e' + uid;
/** Glieder, bei denen er eine Geste macht, wenn er gerade steht. */ const GESTE = new Set<string>(['blitz', 'ladung', 'feuer', 'feuerstoss', 'gift', 'seuche', 'blutung', 'platzen', 'schild']);
/** Wer unter dem Hieb nach Holz und Knochen klingt. */ const HOLZ = new Set(['scheuche', 'nussknacker', 'ritter', 'wurzler', 'spindelspinne']);
const farbe = (h: string): [number, number, number] => /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number] : [1, .62, .16];
/** Welches Impact-Bild zu einem Glied gehört: beim Helden das seiner Waffe, sonst das seines Elements. */
function bildVon(s: Glied, st: Stage): Bild {
  if (s.fusion) return /feuer|flamme/.test(s.fusion) ? 'feuer' : 'blitz';
  switch (s.kind) {
    case 'schlag': return s.actor === 'main' ? st.waffenbild : s.by === 'toter' || s.by === 'massengrab' ? 'schaufel' : 'tusche'; case 'schere': return 'schere'; case 'rachen': return 'rachen'; case 'trommel': return 'trommel'; case 'gnade': return st.waffenbild;
    case 'blitz': case 'ladung': return 'blitz'; case 'feuer': case 'feuertakt': case 'feuerstoss': return 'feuer';
    case 'blutung': case 'takt': case 'platzen': case 'biss': return 'blut'; case 'gift': case 'gifttakt': case 'seuche': return 'gift'; default: return 'tusche';
  }
}
export class Fight {
  c: Combat; st: Stage; ui: UI; seen: Set<string>; all: EnemyId[]; wantClick = false; skip = false; clicks = 0; newChains = 0;
  hp = new Map<string, { hp: number; max: number; bleed: number; gift: number; brand: number; zunder: number; left: boolean }>(); mainHp: number; /** Höchstleben, wie es der letzte Schritt nennt. */ mainMax: number; mainShield = 0; ended = false;
  sleep: (s: number) => Promise<void>; auto: () => boolean;
  constructor(c: Combat, st: Stage, ui: UI, seen: Set<string>, sleep: (s: number) => Promise<void>, auto: () => boolean, ort?: Schauplatz) {
    this.c = c; this.st = st; this.ui = ui; this.seen = seen; this.sleep = sleep; this.auto = auto; this.all = c.enemies.map(e => e.id); this.mainHp = c.hp; this.mainMax = c.maxHp;
    this.bild = this.all.map(e => CHEFBILD[e]).find(Boolean) ?? null; st.world.setze(this.all.includes('blaubart') ? 'gang' : ort && ort !== 'wald' ? ORT[ort] : this.all.some(e => SCHLAF.includes(e)) ? 'schlaf' : this.all.some(e => STADT.includes(e)) ? 'stadt' : this.all.some(e => SCHLOSS.includes(e)) ? 'schloss' : this.all.some(e => e === 'moorkroete' || e === 'irrlichtG' || e === 'dasirrlicht' || e === 'gloeckner') ? 'moor' : 'wald'); placeTroops(st, c.troops);
    for (const e of c.enemies) this.enter(e, .12 * e.slot);
    if (this.all.includes('koenigin')) { const a = new Actor({ key: 'spiegel', sprite: 'spiegel', x: SPIEGEL[0], y: SPIEGEL[1], left: false, size: 3.8, shadow: 70 }); a.fest = 'spiegel_0'; a.born = st.t; st.actors.set('spiegel', a); }
    this.bild?.aufbau?.(this); st.spiele('auftritt', true); REGEL.beginnt(st, c.spiel, ek);  if (c.begleiter) void ladeSchaedel(st.r);
  }
  /** Darstellung des Bosses aus `chef/`. */ bild: Chefbild | null;
  enter(e: EnemyState, delay: number): void {
    const [x, y] = place(e.slot, e.id, this.all), l = LOOK[e.id], a = new Actor({ key: ek(e.uid), x, y, left: false, ...l, sprite: e.id === 'ratte' ? `ratte${e.uid % 3}` : l.sprite });
    if (this.st.r.hatGegner(a.sprite)) { const v = [0, .07, -.07, .035, -.035][e.uid % 5]!; a.scale *= 1 + v; a.size *= 1 + v; a.phase = e.uid * 1.37; } // Kein Tier gleicht dem anderen: Größe und Zeitpunkt der Ruhe
    a.born = this.st.t + delay; this.st.actors.set(a.key, a); this.st.mod(a, .5, (p, _, o) => { o.x += 2.4 * (1 - p) ** 3; }, delay); this.hp.set(a.key, { hp: e.hp, max: e.maxHp, bleed: e.bleed, gift: e.gift, brand: e.brand, zunder: e.zunder, left: false });
  }
  click(): void { if (!this.ended) this.wantClick = true; }
  /** Der Spiegel zeigt seine Risse. 7 heißt zerbrochen: Dann ist die Königin schutzlos und leuchtet. */
  private spiegel(risse: number, offen = false): void { const a = this.st.actors.get('spiegel'); if (!a) return; a.fest = `spiegel_${offen ? 7 : Math.min(6, risse)}`; const q = this.koenigin(); if (q) KOENIGIN.schutzlos(this.st, offen); }
  /** Zurück ans Lager: Die Truppe gehört wieder dir. */
  private heim(id: TroopId, delay = 0): void { const a = this.st.actors.get(id); if (!a) return; a.toene = 0; a.schein = null; if (a.left) return; const p = platzVon(id, this.c.troops); this.st.wechsle(a, p[0], p[1], true, .9, delay); }
  private koenigin(): Actor | undefined { return [...this.st.actors.values()].find(a => a.sprite === 'koenigin'); }
  /** Farbe der Karte, die gespiegelt wird. */
  private kartenfarbe(id: CardId): [number, number, number] { const h = COL[CARDS[id].farbe]; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]; }
  private actorOf(s: Step): Actor { return s.actor === null ? this.st.hero : typeof s.actor === 'number' ? this.st.actor(ek(s.actor)) : this.st.actor(s.actor); }

  async play(): Promise<void> {
    const c = this.c; this.st.spiele('auftritt'); { const g = [...this.hp.keys()].map(k => this.st.actor(k)), z = g.find(a => a.sprite === this.bild?.look.sprite) ?? g[0]; if (z && !this.st.calm && this.st.tempo < 2.5) this.st.kamera.auftakt(this.st.t, ...z.at(z.size * .55)); } await this.sleep(.9);
    while (!c.over) {
      if (this.skip) { const i = c.next(); if (!i) break; if (!i.steps.length) continue; this.seen.add(signature(i)); const G = fuse(i.steps); this.ui.log.impuls(G, false); for (const g of G) this.ui.log.glied(g); continue; }
      const wait = Math.max(0, (c.peek() - c.t) * WAIT); let el = 0; const benommen = () => [...this.st.actors.values()].some(a => (a.benommen ?? 0) > this.st.t); // Ein benommener Boss liegt so lange, wie es im Kampf gilt
      while (el < wait && !this.skip && !(this.wantClick && c.canClickAt(c.t + el / WAIT))) { const d = Math.min(.05, wait - el); await this.sleep(d * (benommen() ? 1 : raff(el + (c.t < 1 ? .8 : 0) /* zu Beginn geht es sofort los */))); el += d; this.st.ready = c.canClickAt(c.t + el / WAIT); }
      if (this.skip) continue;
      let imp: Impulse | null = null; const at = Math.min(c.peek(), c.t + el / WAIT);
      if (this.wantClick || (this.auto() && Math.random() < .3)) { if (c.canClickAt(at)) { imp = c.click(at); this.clicks++; } this.wantClick = false; }
      imp ??= c.next(); if (!imp) break; /* Ein Boss kann aussetzen, wenn er nichts zu tun findet. */ if (!imp.steps.length) continue; this.st.ready = c.canClick(); await this.show(imp);
    }
    this.ended = true; this.st.ready = false; if (c.over === 'sieg') { this.st.dimTo = 0; this.st.siegt = true; if (this.st.regel) this.st.regel.kerzen = 5; REGEL.entlaesst(this.st); aufatmen(this.st, !!this.bild, Math.max(1.3, !this.skip && this.bild?.abschied || 0)); } await this.sleep(c.over === 'sieg' ? Math.max(1.3, !this.skip && this.bild?.abschied || 0) : 1.1);
  }

  private async show(imp: Impulse): Promise<void> {
    this.blickt(imp); const { rate, isNew } = tempo(imp, this.seen); this.seen.add(signature(imp)); const long = imp.steps.length >= 3; let sum = 0;
    if (isNew) { this.newChains++; sfx.neu(); }
    const G = fuse(imp.steps), P = plan(G, rate, this.st.nahBereit()); let t = 0; this.ui.chainStart(G, isNew); let notiert = 0; const drueben = Math.max(1, ...[...this.hp.values()].map(h => h.max)); let bisher = 0, nr = 0; const notiere = (bis: number) => { while (notiert <= bis) { const g = G[notiert++]!; this.ui.chainStep(g); if (g.by === 'gegner') continue; const d = g.hits.reduce((a, h) => a + h.dmg, 0); nr += g.parts?.length ?? 1; bisher += d; this.ui.kettenTreffer(d, nr, bisher / drueben); } }; const g0 = G[0]!, wild = g0.kind === 'schlag' && g0.actor === 'main' && !g0.krit && (!!g0.fusion || G.length >= 5);
    if (wild) { const b = this.st.blick(g0.fusion === 'flammenhieb' ? fx.FEUER : g0.fusion === 'donnerhieb' ? fx.DONNER : AURA); if (b) { sfx.blick(b * AUF); await this.sleep(b); } } this.stand.clear();
    // Volle Folge: Zündpunkt des Builds, letzter Treffer einer langen eigenen Kette, dazu immer der Schlag, der den Kampf gewinnt
    const sieg = this.c.over === 'sieg' ? G.findLastIndex(g => g.hits.some(h => h.dead)) : -1, st = this.st, B_ = bildplan(G, P.treffer, st.tempo, sieg); st.geplant = [...B_.keys()].map(i => st.t + P.treffer[i]!); for (const [i, s] of B_) if (s === 'gross' && i > 0) st.still(P.treffer[i]! - .12, .12, .85);
    const letzt = G.findLastIndex(g => g.by !== 'gegner' && g.hits.some(h => h.dmg > 0)); // dort sitzt das ganze Gewicht der Kette
    for (const [i, s] of G.entries()) {
      if (P.start[i]! > t) { await this.sleep(P.start[i]! - t); t = P.start[i]!; } if (this.skip) break;
      st.glieder = G.length; const vor = this.vor = P.treffer[i]! - P.start[i]!; st.after(vor, () => { st.kette = G.length > 2 ? i / (G.length - 1) : 0; }); if (B_.get(i) === 'gross') this.finale(s, vor, i === sieg); if (i === letzt) this.schwer(G, vor); this.zuende(s, vor); this.st.after(vor, () => { notiere(i); this.st.dimTo = long && s.kind === 'blitz' ? .8 : long ? .35 : 0; });
      if (s.fusion) this.fusion(s, rate); else this.step(s, rate, s.i); if (B_.get(i) === 'schwer') { const z = s.hits.find(h => h.dmg > 0); if (z) st.after(vor, () => fx.schwer(st, st.actor(ek(z.uid)), bildVon(s, st), s.kind === 'schlag' && !s.fusion ? AURA[1] : farbe(gliedLabel(s).col), s.kind === 'schlag' ? st.winkel : -.6)); } sum += s.hits.reduce((a, h) => a + h.dmg, 0);
    }
    if (!this.skip) await this.sleep(P.ende - t);
    notiere(G.length - 1); if (this.skip) { this.st.dimTo = 0; return; }
    this.ui.kettenEnde(imp.steps.filter(s => s.by !== 'gegner').length);
    this.st.kamera.schaut(); if (isNew) await this.sleep(.35); this.st.dimTo = 0; st.kette = st.glieder = 0;
    const b = this.chefda(); if (b && !this.gekippt && !this.c.over && b.stand.hp > 0 && b.stand.hp <= b.stand.max * .5 && b.a.benommen <= st.t) await this.kippt(b.a);
  }

  /** Der Boss dieses Kampfs, solange er steht. */ private gekippt = false;
  /** Der Kampf kippt, siehe `wende.ts`. */ async kippt(a = this.chefda()?.a): Promise<void> { if (!a) return; this.gekippt = true; const st = this.st, w = umschwung(st, a); if (!w) return; sfx.bass(); st.after(.5, () => sfx.schwung()); await this.sleep(w); }
  private chefda(): { a: Actor; stand: { hp: number; max: number } } | null { const s = this.bild?.look.sprite; if (!s) return null; if (s === 'licht') { const e = this.c.enemies.find(e => e.id === 'dasirrlicht'), h = e && this.hp.get(ek(e.uid)), a = [...this.st.actors.values()].find(a => a.sprite === s && !a.dead); return h && a ? { a, stand: h } : null; } for (const a of this.st.actors.values()) if (a.sprite === s && !a.dead) { const h = this.hp.get(a.key); return h ? { a, stand: h } : null; } return null; }
  /** Was die eigene Kette jedem genommen hat, schiebt ihn auf ihrem letzten Treffer zurück. */
  private schwer(G: Glied[], vor: number): void {
    const D = new Map<number, number>(); for (const g of G) if (g.by !== 'gegner') for (const h of g.hits) D.set(h.uid, (D.get(h.uid) ?? 0) + h.dmg);
    this.st.after(vor + .03, () => { for (const [uid, d] of D) { const h = this.hp.get(ek(uid)), a = this.st.actors.get(ek(uid)); if (h && a) wankt(this.st, a, Math.min(1, h.max > 260 ? (d / h.max - .035) / .11 : (d / h.max - .2) / .6)); } });
  }

  /** Die Kamera schaut zu dem, an dem gleich etwas geschieht: bei deiner Kette zum Ziel, bei seinem Angriff zu dir. */
  private blickt(imp: Impulse): void {
    const eigen = imp.steps.find(s => s.by !== 'gegner' && s.hits.some(h => h.dmg)), fremd = imp.steps.find(s => s.kind === 'angriff');
    if (eigen) this.st.kamera.schaut(this.st.actor(ek(eigen.hits.find(h => h.dmg)!.uid)).at(1)[0]); else if (fremd) this.st.kamera.schaut(700);
  }

  /** Zündpunkt des Builds auf dem Einschlag dieses Glieds, dazu die Serie des Scharfen Auges. */
  private zuende(g: Glied, vor: number): void {
    for (const s of g.parts ?? [g]) {
      REGEL.schritt(this.st, s, vor, ek);
      if (s.serie !== undefined) this.st.after(vor, () => { this.st.serie = s.serie!; });
      const z = s.zuend; if (z) this.st.after(z === 'schild' ? 0 : vor, () => { if (z === 'schild' || z === 'meute') this.st.spiele('geste'); if (zuendet(this.st, z, s.hits.map(h => this.st.actor(ek(h.uid))))) { sfx.bass(); sfx.zuend(z); } });
    }
  }
  /** Volle Folge der Impact-Frames auf dem Einschlag dieses Glieds. Ein kritischer Hieb bringt sie schon selbst mit. */
  private finale(s: Glied, vor: number, sieg: boolean): void {
    const st = this.st, t = s.hits.find(h => sieg ? h.dead : h.dmg > 0); if (t && !(s.krit && s.kind === 'schlag')) st.after(vor, () => { const steht = fx.finale(st, st.actor(ek(t.uid)), bildVon(s, st), s.kind === 'schlag' && !s.fusion ? AURA[1] : farbe(gliedLabel(s).col), s.kind === 'schlag' ? st.winkel : -.6); if (steht) sfx.finale(steht); });
    if (sieg) st.after(vor + .03, () => st.schluss(this.bild ? 1.25 : .75));
  }
  /** Ladung und passive Fähigkeiten eines Glieds: Der Funke fliegt von dort los, wo das Glied einschlägt. */
  private gefaehrten(s: Step): void {
    const st = this.st, z = s.hits[0], von = z ? st.actors.get(ek(z.uid)) : undefined;
    if (s.ladung) st.after(this.vor, () => { for (const [k, v] of Object.entries(s.ladung!)) { const w = st.actors.get(k); if (w) GEF.laden(st, w, v, (von ?? st.hero).at(1.3)); } });
    for (const k of s.passiv ?? []) { const w = st.actors.get(k); if (w) st.after(this.vor, () => s.troop?.id === 'knochen' && k === 'knochen' ? GEF.zusammen(st, w) : GEF.passiv(st, w)); }
  }
  /** Eine Fusion ist ein einziger Angriff mit eigenem Bild und Ton. Schaden und Werte sind die Summe ihrer Teile. */
  private fusion(g: Glied, rate: number): void {
    const st = this.st, id = g.fusion!, hieb = g.parts!.find(p => p.kind === 'schlag' && p.actor === 'main'), T = g.hits.map(h => st.actor(ek(h.uid))), hit = this.vor, t0 = T[0]!;
    let nah = false; if (hieb) { st.strike(t0, flott(rate), hit, id === 'flammenhieb' ? fx.FEUER : id === 'donnerhieb' ? fx.DONNER : null, -1, !!hieb.krit); nah = this.schwung(!!hieb.krit, hit); }
    for (const p of g.parts!) this.gefaehrten(p);
    const w = st.actors.get('priesterin'); if (w && g.parts!.some(p => p.by === 'priesterin')) st.priestCharge(w, .5);
    T.forEach((a, k) => st.after(hit + .045 * k, () => {
      if (hieb) { fx.treffer(st, a, { big: !k, power: 1.3, pal: id === 'flammenhieb' ? fx.FEUER : fx.DONNER, krit: !!hieb.krit, held: k ? undefined : st.macht }); fx.bluten(st, a, k ? .4 : .9); }
      fx.fusion(st, id, a, k); st.flinch(a, k ? 1 : 2); this.apply(g, k); if (!k) { if (hieb?.krit) this.kritton(nah, flott(rate)); sfx.fusion(id); }
    }));
    st.after(hit, () => this.main(g));
  }

  /** Holt aus. Gibt zurück, ob davor eine Nahaufnahme läuft, dann steht das Einschlagbild länger. */
  private schwung(krit: boolean, hit: number): boolean { const nah = krit && this.st.nahNeu; if (this.st.stiller) { sfx.sog(hit * this.st.kritLos); sfx.klick(hit - .1); } else if (krit && this.st.nahNeu) sfx.blick(this.st.nahBlitz); if (krit && hit > .4) this.st.after(hit * this.st.kritLos, () => sfx.schwung()); else sfx.schwung(); return nah; }
  /** Klang des kritischen Einschlags: Schwert auf dem Schlag, tiefer Schlag, sobald das stehende Bild aufbricht. */
  private kritton(nah: boolean, sp: number): void { dumpf((nah ? .45 : .2) / sp); sfx.bass(); sfx.krit(nah, (nah ? .45 : .2) / sp); if (this.st.waffe === 'schere') sfx.scherenkrit(); }
  /** Sekunden bis zum Einschlag des laufenden Schritts. */ private vor = .35;
  /** Schritte überlappen sich. Ein älterer darf die Werte eines neueren nicht überschreiben. */
  private stand = new Map<string, number>();
  private neuer(key: string, i: number): boolean { if ((this.stand.get(key) ?? -1) > i) return false; this.stand.set(key, i); return true; }

  private apply(s: Step, k: number): void {
    const h = s.hits[k]!, key = ek(h.uid), b = this.hp.get(key)!, a = this.st.actor(key); if (this.neuer(key, s.i)) { b.hp = h.hp; b.bleed = h.bleed; b.gift = h.gift; b.brand = h.brand; b.zunder = h.zunder; a.bleed = h.bleed; a.gift = h.gift; a.brand = h.brand; a.zunder = h.zunder; a.reif = !!h.reif; }
    if (h.dmg) this.ui.pop(a.at(a.size + .35), s.krit || h.krit ? `${h.dmg}!` : String(h.dmg), h.krit ? { ...gliedLabel(s), col: COL.krit } : gliedLabel(s), !!h.krit || s.kind === 'schlag' && s.actor === 'main' && k === 0 || s.kind === 'platzen' || s.kind === 'feuerstoss' && k === 0 || !!s.krit || !!(s as Glied).fusion);
    if (h.dmg && a.sprite === 'koenigin' && this.st.actors.get('spiegel')?.fest !== 'spiegel_7' && s.kind !== 'bruch') { const p = a.at(1.9); this.st.ring(p[0] - 60, p[1], 40, 130, GLAS[1], .3, 1, .9); }
    if (h.maske) { maskeFaengt(this.st, a); this.ui.pop(a.at(a.size * .7), 'Maske', { name: '', icon: '', col: '#c9cbd6' }, false); } if (h.leer) insLeere(this.st, a);
    if (s.gewogen && s.actor === 'main' && !k) this.ui.pop(this.st.hero.at(3.3), 'doppelt', { name: '', icon: '', col: '#ffd9a0' }, false);
    if (h.notiert) { notiert(this.st, a); this.ui.pop(a.at(a.size * .7), 'notiert', { name: '', icon: '', col: '#c9cbd6' }, false); } if (h.zernagt) zernagt(this.st, a); if (h.blockt) { faengtPfand(this.st, a); this.ui.pop(a.at(a.size * .7), `−${h.blockt}`, { name: '', icon: 'schild', col: COL.schild }, false); }
    if (h.pfand !== undefined && this.neuer(key + 'p', s.i)) a.pfand = h.pfand; if (h.weich !== undefined && h.weich !== (a.weich ?? 0) && this.neuer(key + 'w', s.i)) weicher(this.st, a, h.weich);
    if (h.dead) { a.wartet = !!h.wartet; fx.faellt(this.st, a, bildVon(s, this.st), farbe(gliedLabel(s).col)); this.st.die(a, .12); sfx.tod(); if (a.sprite === 'koenigin') { a.schein = null; const m = this.st.actors.get('spiegel'); if (m) { m.schein = null; this.st.after(1.25, () => { m.fest = 'spiegel_7'; }); this.st.die(m, 1.9); } } }
  }
  private main(s: Step): void { if (!this.neuer('main', s.i)) return; this.mainHp = s.main.hp; if (s.main.max) this.mainMax = s.main.max; this.mainShield = s.main.shield; this.st.shield = s.main.shield; this.st.charge = s.main.charge / B.grollCap; this.st.matt = this.mainHp > 0 && this.mainHp < this.mainMax * .3; if (this.mainHp <= 0 && this.c.over === 'niederlage') this.st.faellt(); }

  private step(s: Step, rate: number, n: number): void {
    const st = this.st, A = this.actorOf(s), T = s.hits.map(h => st.actor(ek(h.uid))), sp = flott(rate), irr = s.by === 'irrlicht';
    if (irr) { const w = st.actor('irrlicht'); st.act(w, .2, .3); wirkt(st, w); st.mod(w, .5, (p, _, o) => { o.z += .7 * Math.sin(p * 3.14); o.hi = 1; }); const p = w.at(1.6); st.flash(p[0], p[1], 170, [.40, 1, .45], 1.2, .4, 1.3); if (T[0]) st.stream(p, () => T[0]!.at(1.2), LEAF, 14, .4); }
    const vor = this.vor; this.gefaehrten(s);
    const each = (delay: number, stag: number, f: (a: Actor, k: number) => void) => T.forEach((a, k) => st.after(delay + stag * k, () => { f(a, k); this.apply(s, k); }));
    if (s.daneben) { this.insLeere(s, A, sp); return; }
    if (GESTE.has(s.kind) && (s.actor === null || s.actor === 'main')) st.spiele('geste'); // eine Karte wirkt: Er zeigt, dass es seine ist
    // Jede Fähigkeit eines Bosses lässt den Raum in seiner Farbe aufgehen
    if (this.bild && /^(chef|ruf|bruch|spiegel|zurueck|lied|ton|befreit)$/.test(s.kind)) { const C = A?.sprite === this.bild.look.sprite ? A : [...st.actors.values()].find(a => a.sprite === this.bild!.look.sprite), w = s.wen ?? s.gelockt; if (C) faehigkeit(st, C, s.kind === 'chef' ? s.was ?? '' : s.kind, w ? st.actor(w) : st.hero, this.vor); }
    switch (s.kind) {
      case 'schlag': {
        if (s.by === 'toter' || s.by === 'massengrab') { // Gefallene schlagen für den Totengräber zu, je einer neben seinem Ziel. TON: Erde bricht auf, ein Toter ächzt
          const auf = Math.min(.14, vor * .35), hit = vor - auf, look = (id: EnemyId) => LOOK[id]; T.forEach((a, k) => { const d = T.length > 1 ? .1 * k : 0; st.after(d, () => {
            const bleibt = s.diener !== undefined, w = bleibt ? REGEL.diener(st, s.diener!, s.tote?.[k] ?? null, look) : REGEL.steigtAuf(st, s.tote?.[k] ?? null, look, Math.max(-2.6, a.x - 3 - .5 * k), a.y + [.5, -.9, 1.2][k % 3]!); st.after(auf, () => { if (!anlauf(st, w, a, hit, sp)) st.lunge(w, a, hit, .4 / sp, 1); });
            st.after(vor, () => { if (!trifft(st, w, a)) { st.slash(a, false); } fx.treffer(st, a, { big: k === 0, power: .8, pal: REGEL.GEIST }); sfx.hieb(true); st.flinch(a, 1.2); this.apply(s, k); }); if (!bleibt) REGEL.sinktEin(st, w, vor + .32 / sp); }); }); break;
        }
        if (s.by === 'kegel') { // Der halbe Kegelbruder kegelt mit. TON: Rollen und Klappern
          rollt(st, T, vor).forEach((t, k) => st.after(t, () => { const a = T[k]!; raeumtAb(st, a, k); fx.treffer(st, a, { big: k === 0, power: .95, pal: GEISTGLUT, winkel: -.2 }); if (k === 0) sfx.hieb(true); st.flinch(a, 1.4); this.apply(s, k); })); break;
        }
        if (s.actor === 'main') {
          const hit = st.strike(T[0]!, sp, this.vor, s.krit ? fx.KRIT : s.mods.includes('groll') ? fx.DONNER : null, s.zuend === 'groll' ? SPIEL[st.waffe].sonder : -1, !!s.krit); const nah = this.schwung(!!s.krit, hit);
          const pal = s.krit ? fx.KRIT : s.mods.includes('groll') ? fx.DONNER : s.mods.includes('schwer') ? TEAL : GOLD, w = st.winkel, viele = T.length > 3;
          each(hit, .03, (a, k) => { if (k === 0) { fx.treffer(st, a, { big: true, power: (s.mods.length ? 1.3 : 1) * (s.krit ? 1.2 : 1), krit: !!s.krit, pal: pal === GOLD ? fx.STAHL : pal, winkel: w, held: st.macht }); if (s.krit) this.kritton(nah, sp); else { sfx.waffe(st.waffe); sfx.bass(); } if (HOLZ.has(a.sprite)) sfx.bruchholz(); } else fx.treffer(st, a, { pal, winkel: w }); st.flinch(a, k ? .8 : 1.5); fx.bluten(st, a, k ? viele ? .2 : .4 : s.krit ? 1.4 : .9); }); st.after(hit, () => this.main(s));
        } else { const hit = .3 / sp; if (A.sprite === 'ranke') { st.jab(A, hit, .15); GEF.wurzeln(st, A, T[0]!, hit); } else if (!anlauf(st, A, T[0]!, hit, sp)) st.lunge(A, T[0]!, hit, .34 / sp, 1.6); sfx.schwung(); each(hit, 0, a => { GEF.hieb(st, A, a); if (!trifft(st, A, a)) { st.slash(a, false); fx.treffer(st, a, { big: true, power: .9 }); } sfx.hieb(true); st.flinch(a, 1.3); fx.bluten(st, a, .7); }); }
        break;
      }
      case 'schere': {
        each(vor, .03, (a, k) => { fx.treffer(st, a, { big: k === 0, power: 1.25, pal: fx.BLUT, winkel: -.1 }); st.flinch(a, 1.5); fx.bluten(st, a, 1); this.ui.bleedPulse(a.key); }); sfx.schere(vor / st.tempo); st.after(vor, () => sfx.platzen()); break; }
      case 'trommel': { // TON: der Trommelschlag, bis dahin der dumpfe Schlag. Der Schlag selbst und seine Welle stehen in heldregel.ts, hier kommt an, was er wiederholt
        const E = s.echo ?? [], blitzt = E.some(e => e.kind === 'blitz'), gross = !!s.zuend; if (blitzt) T.forEach((a, k) => fx.himmel(st, a, vor + .04 * k, undefined, k === 0, undefined, gross ? 1.5 : 1.2));
        each(vor, .04, (a, k) => { const [x, y] = a.at(0); fx.treffer(st, a, { big: k === 0, power: gross ? 1.5 : 1.15, pal: GELB, winkel: -.3, biss: true }); kies(st, x, y, gross ? 1.2 : .9); for (let i = 0; i < (gross ? 3 : 2); i++) st.after(.07 * i, () => st.ring(x, y, 26, 210 + 90 * i, GELB[1], .34, 1 - .2 * i, .30)); st.flinch(a, 1.4); });
        /* Was sonst noch in ihm steckt, prasselt danach in seinen eigenen Farben nieder */ const a = T[0]; if (a && gross) E.slice(1, 7).forEach((e, i) => st.after(vor + .10 + .07 * i, () => { const l = gliedLabel({ ...s, kind: e.kind, by: e.by }), c = farbe(l.col), z = T[i % T.length]!; fx.treffer(st, z, { power: .55, pal: [[1, 1, 1], c, c], winkel: -1 + .5 * i, biss: true }); st.flinch(z, .5); }));
        st.after(vor, () => { sfx.bass(); if (blitzt) sfx.blitz(n); }); break; }
      case 'rachen': { // TON: Der Wolf beißt zu, bis dahin der Biss der Gefährten
        const spaet = Math.min(.16, vor); T.forEach((a, k) => { const [x, y] = a.at(a.size * .5); schnappt(st, x, y, a.at(0)[1], (k ? .72 : 1) * (s.zuend === 'wolf' ? 1 : s.by === 'grossezaehne' ? .95 : .78), vor - spaet + .04 * k, spaet); });
        each(vor, .04, (a, k) => { fx.treffer(st, a, { big: k === 0, power: 1.15, pal: BERNSTEIN, winkel: .5, biss: true }); st.flinch(a, 1.5); fx.bluten(st, a, .8, 1, .8); }); st.after(vor, () => { sfx.biss(); sfx.bass(); }); break; }
      case 'biss': { const hit = .22 / sp; if (!anlauf(st, A, T[0]!, hit, sp)) st.lunge(A, T[0]!, hit, .28 / sp, A.key === 'egel' ? 1.9 : 1.1); each(hit, 0, a => { GEF.hieb(st, A, a); if (!trifft(st, A, a)) { st.slash(a, false, A.key === 'egel' ? RED : GOLD); fx.treffer(st, a, { pal: A.key === 'egel' ? fx.BLUT : GOLD }); fx.bluten(st, a, .35, 1, .7); } sfx.biss(); st.flinch(a, .8); }); break; }
      case 'blitz': {
        if (s.by === 'priesterin') { st.priestCharge(A, .55 + .1 * T.length); st.arc(() => st.priestTip(A), T, .1, .3); T.forEach((a, k) => fx.funkenschlag(st, a, .13 + .1 * k)); each(.13, .1, a => { st.flinch(a, .5); }); T.forEach((_, k) => st.after(.13 + .1 * k, () => sfx.arc(n + k))); }
        else { const stag = Math.min(.14, .1 * Math.max(1, rate)); T.forEach((a, k) => fx.himmel(st, a, .06 + stag * k, undefined, k === 0, undefined, 1 + .3 * st.kette)); each(.06, stag, a => { st.flinch(a, .7); }); T.forEach((_, k) => st.after(.06 + stag * k, () => sfx.blitz(n + k))); }
        break;
      }
      case 'blutung': case 'sprung': {
        if (s.kind === 'sprung') for (const a of T) st.stream(A.at(1), () => a.at(1), RED, 12, .32);
        each(s.kind === 'sprung' ? .22 : .04, .04, a => { fx.blutung(st, a); this.ui.bleedPulse(a.key); }); st.after(s.kind === 'sprung' ? .22 : .04, () => sfx.blut(n)); break;
      }
      case 'platzen': each(.1, 0, a => { fx.platzen(st, a); st.flinch(a, 1.6); sfx.platzen(); }); break;
      case 'takt': each(.05, .03, a => fx.blutTakt(st, a)); sfx.blutTakt(); break;
      case 'heilung': {
        const src = s.by === 'durst' ? [...this.hp].find(([k, b]) => !b.left && st.actors.has(k)) : null; if (src) st.stream(st.actor(src[0]).at(1), () => st.hero.at(1.4), LEAF, 16, .45); st.heal(st.hero, .08); fx.heilt(st, s.amount); sfx.heil(n); if (s.siegel) versiegelt(st, st.hero, s.siegel);
        st.after(.15, () => { this.main(s); this.ui.pop(st.hero.at(3.3), `+${s.amount}`, { name: '', icon: 'herz', col: COL.heilung }, false); }); break;
      }
      case 'schild': { if (s.actor !== 'main' && s.actor !== null) { const w = A; st.act(w, .16, .3); wirkt(st, w); st.mod(w, .4, (p, _, o) => { o.sq += .12 * Math.sin(p * 6.3); o.hi = 1; }); st.stream(w.at(1), () => st.hero.at(1.4), TEAL, 14, .3); } st.after(.1, () => { this.main(s); st.shieldUp(st.hero); fx.schirmt(st, s.amount); sfx.schild(n); this.ui.pop(st.hero.at(3.3), `+${s.amount}`, { name: '', icon: 'schild', col: COL.schild }, false); }); break; }
      case 'ladung': { const p = st.hero.at(1.0); st.flash(p[0] + 30, p[1], 130, [1, .7, .2], 1.3, .35, 1); st.sparks(p[0] + 30, p[1], 14, GOLD, { sp: [60, 420] }); this.main(s); break; }
      case 'scherben': st.shards(irr ? st.actor('irrlicht') : st.hero, T); sfx.scherben(); each(.24, 0, a => st.flinch(a, .8)); break;
      case 'ruf': {
        const p = A.at(A.size * .7); st.act(A, .12, .5, .3); if (this.bild?.ruf && A.sprite === this.bild.look.sprite) this.bild.ruf(this, A, !!s.phase); else st.flash(p[0], p[1], 260, [.5, 1, .35], 1.6, .5, 1.6);
        if (s.phase) { this.ui.banner('Zweite Phase', 'Jetzt kämpft er selbst. Seine Glocke schwächt Hiebe, Blutung und Gift.'); const x0 = A.x; st.run(1.2, (_, q) => { A.x = x0 - 2.2 * q * q * (3 - 2 * q); }); }
        for (const e of s.spawned ?? []) this.enter(e, .2); break;
      }
      case 'gift': if (s.actor === 'kraehe' && T[0]) { const hit = .3 / sp; anlauf(st, A, T[0], hit, sp); each(hit, .04, a => { fx.vergiften(st, a); st.flinch(a, .5); this.ui.bleedPulse(a.key, 'gift'); }); st.after(hit, () => sfx.gift(n)); break; }
        if (typeof s.actor === 'number') for (const a of T) st.stream(A.at(1), () => a.at(1), VENOM, 10, .3); each(typeof s.actor === 'number' ? .2 : .04, .04, a => { fx.vergiften(st, a); this.ui.bleedPulse(a.key, 'gift'); }); sfx.gift(n); break;
      case 'gifttakt': each(.05, .03, (a, k) => fx.giftTakt(st, a, s.hits[k]!.gift)); sfx.giftTakt(); break;
      case 'seuche': fx.seuche(st, A); sfx.seuche(); each(.14, .04, a => { st.flinch(a, 1); fx.vergiften(st, a); }); break;
      case 'gnade': { const hit = st.strike(T[0]!, sp, this.vor, fx.KRIT); sfx.schwung(); each(hit, 0, a => { fx.treffer(st, a, { big: true, power: 1.4, krit: true, winkel: st.winkel }); st.flinch(a, 1.8); fx.bluten(st, a, 1.4, 1, 1.2); sfx.hieb(true, true); }); break; }
      case 'gross': { const id = s.by as TroopId, T_ = TROOPS[id]; this.ui.pop(A.at(A.size + .9), GEFAEHRTEN[id].aktiv.name, { name: '', icon: '', col: COL[T_.farbe] }, true); sfx.neu(); sfx.gefaehrte(id, vor / st.tempo); GEF.moment(st, A, T, vor, (a, k) => { st.flinch(a, k ? 1.4 : 1.8); this.apply(s, k); }); break; }
      case 'strahl': if (s.actor === 'schwan') { st.act(A, .12, .3); GEF.federn(st, A, T[0]!, .2); each(.2, 0, a => { st.flinch(a, .8); fx.treffer(st, a, { power: .6 }); }); sfx.schwung(); break; } if (s.actor === 'kroete') st.act(A, .1, .35); fx.strahl(st, s.actor === 'kroete' ? A : st.hero, T[0]!, .08); each(.10, 0, a => st.flinch(a, .8)); sfx.strahl(); break;
      case 'welle': { const p = st.hero.at(2.4); sfx.glocke(); fx.welle(st, p[0], p[1]); each(.3, .05, a => { fx.treffer(st, a); st.flinch(a, 1); }); break; }
      case 'feuer': { const sprung = typeof s.actor === 'number'; if (sprung) for (const a of T) st.stream(A.at(1), () => a.at(1), fx.FEUER, 16, .3); each(sprung ? .2 : .04, .04, (a, k) => { fx.brand(st, a, s.hits[k]!.brand, T.length); this.ui.bleedPulse(a.key, 'feuer'); }); st.after(sprung ? .2 : .04, () => sfx.feuer(n)); break; }
      case 'feuertakt': each(.05, .03, (a, k) => fx.brandTakt(st, a, s.hits[k]!.brand)); sfx.feuerTakt(); break;
      case 'feuerstoss': st.after(.06, () => { fx.feuerstoss(st, A, A.brand || 4); sfx.feuerstoss(); }); each(.06, .05, (a, k) => st.flinch(a, k ? 1.1 : 1.8)); break;
      case 'riss': { const m = st.actor('spiegel'); st.after(this.vor, () => { this.spiegel(s.risse!); const p = m.at(2.1); KOENIGIN.riss(st, m); st.flinch(m, .5, false); sfx.riss(); this.ui.pop(m.at(4.2), `${s.risse} von ${B.spiegel.risse}`, { name: '', icon: 'scherben', col: '#a9dcff' }, false); }); break; }
      case 'bruch': {
        const m = st.actor('spiegel'), p = m.at(2.1); st.act(A, .2, .6, .5);
        st.run(this.vor, (_, q) => st.r.lights.push({ x: p[0], y: p[1], r: 700, s: 1.3 * q * q, c: GLAS[1] }));
        st.after(this.vor, () => { this.spiegel(6, true); if (st.darfBlitzen()) st.flash(p[0], p[1], 300, [.6, .82, 1], 1.3, .3, 1.9); st.zerreissen(p[0], p[1], GLAS[1]); st.halt(.14); st.stoss(.05, p[0], p[1]); st.welle(p[0], p[1], 760, 15, .6); KOENIGIN.birst(st, m, T, .3); st.shake(16); sfx.bruch(); this.ui.banner('Der Spiegel bricht', 'Jetzt ist sie schutzlos. Alles trifft sie mit voller Wucht.'); });
        T.forEach((a, k) => st.after(this.vor + .3, () => { st.flinch(a, 1.2); this.apply(s, k); })); break;
      }
      case 'spiegel': { const m = st.actor('spiegel'), p = m.at(2.1); st.act(A, .3, .6, .4); KOENIGIN.beschwoert(st, 1.3, true); KOENIGIN.heilt(st, m, .45); st.after(.45, () => { this.spiegel(0); if (st.darfBlitzen()) st.flash(p[0], p[1], 260, GLAS[1], 1, .4, 1); }); sfx.spiegel(); this.ui.pop(A.at(4.6), 'wütender', { name: '', icon: 'schaedel', col: '#ff6a4a' }, false); for (const e of s.spawned ?? []) this.enter(e, .5); break; }
      case 'zurueck': { const m = st.actor('spiegel'), heilt = s.amount > 0, pal = heilt ? LEAF : TEAL; KOENIGIN.beschwoert(st, .9); st.act(A, this.vor, .4); const p = m.at(2.1); st.flash(p[0], p[1], 200, pal[1], 1.4, .4, 1.3); if (heilt) { st.stream(p, () => A.at(2), pal, 18, .45); each(this.vor, 0, a => st.heal(a)); st.after(this.vor, () => this.ui.pop(A.at(4.6), `+${s.amount}`, { name: '', icon: 'herz', col: COL.heilung }, false)); sfx.heil(n); } else { each(this.vor, 0, () => {}); st.stream(A.at(2), () => p, pal, 18, .45); st.after(this.vor, () => { this.spiegel(s.risse ?? 0); st.ring(p[0], p[1], 40, 170, pal[1], .4, 1.2, 1); }); sfx.schild(n); } this.ui.pop(m.at(4.4), CARDS[s.spiegelt!].name, { name: '', icon: 'getroffen', col: '#d9c8ff' }, false); break; }
      case 'lied': {
        st.act(A, .3, .4); A.spielt = st.t + 2.4; const p: [number, number] = [A.at(2.4)[0] - 50, A.at(2.4)[1]]; sfx.lied(); { const w = s.gelockt ? st.actor(s.gelockt) : null; FAENGER.lied(st, A, w && (() => w.at(1.8)), this.vor); }
        if (s.gelockt) { const w = st.actor(s.gelockt); st.after(this.vor + .35, () => { w.schein = [.10, .60, .34]; w.toene = s.toene ?? 0; st.wechsle(w, DRUEBEN[0], DRUEBEN[1], false, 1.1, .1); }); this.ui.banner('Das Lied beginnt', `${TROOPS[s.gelockt].name} läuft zu ihm über. Lange Ketten bringen die Töne zum Verstummen.`); }
        else { for (const e of s.spawned ?? []) this.enter(e, .5); this.ui.banner('Das Lied beginnt', 'Niemand hört zu, den du kennst. Dafür kommen die Ratten.'); }
        break; }
      case 'ton': { const w = st.actor(s.gelockt!), p = w.at(w.size + .7); st.after(this.vor, () => { w.toene = s.toene!; FAENGER.ton(st, w); st.flinch(A, .4, false); sfx.ton(s.toene!); this.ui.pop(w.at(w.size + 1.3), s.toene ? `noch ${s.toene} ${s.toene === 1 ? 'Ton' : 'Töne'}` : 'verstummt', { name: '', icon: 'getroffen', col: '#4fe69a' }, false); }); break; }
      case 'befreit': { const w = st.actor(s.gelockt!), p = A.at(2.2); st.after(this.vor, () => { A.spielt = 0; A.benommen = st.t + B.lied.benommen * WAIT; A.clip = null; this.heim(s.gelockt!, .1); if (st.darfBlitzen()) st.flash(p[0], p[1], 280, LIED[1], 1.4, .35, 1.8); st.zerreissen(p[0], p[1], LIED[1]); st.halt(.12); st.stoss(.045, p[0], p[1]); FAENGER.gebrochen(st, A); st.flinch(A, 2); st.after(1, () => st.heal(w, .3)); st.shake(13); sfx.befreit(); this.ui.banner('Das Lied ist gebrochen', `${TROOPS[s.gelockt!].name} ist wieder bei dir. Der Rattenfänger ist benommen, jetzt trifft alles härter.`); }); break; }
      case 'verklungen': this.heim(s.gelockt!, .1); st.noten(A.at(2.4), () => [A.at(2.4)[0], A.at(2.4)[1] - 260], 4, 1.1, LIED); break;
      case 'angriff': this.attack(s, A, sp); break;
      case 'glut': { const hit = this.vor, om = s.onMain!; verbrennt(st, A, st.hero, hit); st.after(hit, () => { st.flinch(st.hero, .35); this.ui.pop(st.hero.at(3.3), om.dmg ? `−${om.dmg}` : 'Schild', om.dmg ? { name: '', icon: '', col: '#ff8a3a' } : { name: '', icon: 'schild', col: COL.schild }, false); if (om.broke) { sfx.scherben(); const p = st.hero.at(1.4); st.sparks(p[0], p[1], 40, TEAL, { sp: [200, 900] }); } this.main(s); }); break; }
      case 'tinte': { tinte(st, A, s, st.hero, T); each(this.vor, s.tinte === 'horn' || s.tinte === 'wut' ? .05 : 0, a => { if (s.tinte === 'schenkt' && a !== A) this.ui.pop(a.at(a.size + .35), 'trinkt', { name: '', icon: '', col: COL.heilung }, false); });
        const W: Partial<Record<NonNullable<Step['tinte']>, string>> = { horn: 'Zum Angriff', wut: 'wütend', packt: 'packt zu', laesst: 'lässt los', zielt: 'legt an', verzieht: 'verzieht', prost: 'Zum Wohl', pfaendet: 'gepfändet', gibt: 'Schild zurück', leiert: 'schneller', wiegtdu: 'zu leicht', wiegter: 'zu schwer', hart: 'wieder hart', nagt: `frisst ${s.karten?.[0] ? CARDS[s.karten[0]].name : ''}`, offen: `+${s.amount} ${s.amount === 1 ? 'Zahn' : 'Zähne'}` }, w = W[s.tinte!]; if (w && !(A.dead && !['wut', 'offen', 'gibt'].includes(s.tinte!))) this.ui.pop((s.tinte === 'wut' ? T[0] ?? A : A).at((s.tinte === 'wut' ? T[0] ?? A : A).size + .35), w, { name: '', icon: '', col: '#c9cbd6' }, false);
        if (s.tinte === 'prost') st.after(PROST, () => { if (s.onMain?.dmg) { this.ui.pop(st.hero.at(3.3), `−${s.onMain.dmg}`, { name: '', icon: '', col: '#b06cff' }, false); fx.heldTreffer(st, Math.min(1, s.onMain.dmg / this.c.maxHp * 4), false); this.ui.hurt(s.onMain.dmg / this.c.maxHp); } this.main(s); }); if (s.tinte === 'saugt' && s.amount) this.ui.pop(A.at(A.size + .35), `+${s.amount}`, { name: '', icon: '', col: COL.heilung }, false);
        if (s.tinte === 'pfaendet' || s.tinte === 'gibt') st.after(s.tinte === 'gibt' ? .5 : .42, () => this.main(s));
        if (s.tinte === 'schrei') this.ui.pop(st.hero.at(3.3), 'Kette reißt', { name: '', icon: '', col: '#c9cbd6' }, false); if (s.tinte === 'stolpert') this.ui.pop(A.at(A.size + .35), 'stolpert', { name: '', icon: '', col: '#c9cbd6' }, false); break; }
      case 'chef': {
        for (const e of s.spawned ?? []) this.enter(e, 0); for (const u of s.fort ?? []) { const a = st.actors.get(ek(u)); if (a) { st.die(a, this.vor); this.hp.delete(a.key); } }
        st.stark = true; { const n = this.bild?.toene?.[s.was!]; if (n) ton(st, n, this.vor); } this.bild?.schritt?.(this, s, A, this.vor); each(this.vor, .04, a => { if (s.amount) st.flinch(a, .8); }); st.after(this.vor, () => this.main(s)); break;
      }
    }
    if (!['schlag', 'heilung', 'schild', 'ladung', 'angriff'].includes(s.kind) && s.by !== 'gegner') this.main(s);
  }

  /** Ein Schlag daneben (Sandmann): Der Hieb läuft, aber er trifft nur Sand. */
  private insLeere(s: Step, A: Actor, sp: number): void {
    const st = this.st, z = this.c.chefUid === undefined ? undefined : st.actors.get(ek(this.c.chefUid)); if (!z) return; let hit = this.vor;
    if (s.actor === 'main') { hit = st.strike(z, sp, this.vor); this.schwung(false, hit); } else if (s.kind === 'blitz') st.priestCharge(A, .5); else { hit = .3 / sp; st.lunge(A, z, hit, .34 / sp, 1.4); sfx.schwung(); }
    st.after(hit, () => { daneben(st, z); this.ui.pop(z.at(z.size + .6), 'daneben', { name: '', icon: 'getroffen', col: '#a9a2b8' }, false); });
  }

  /** Was jeder Hieb des Bosses in diesem Kampf angerichtet hat. */ private hiebe: number[] = []; /** Hiebe seit dem letzten starken, dazwischen liegen immer mindestens zwei gewöhnliche. */ private seitStark = 9;
  private attack(s: Step, A: Actor, sp: number): void {
    const st = this.st, tgt = s.troop ? st.actor(s.troop.id) : st.hero, big = A.size > 3, karte = s.spiegelt, hit = karte ? this.vor : (this.bild?.schlag && A.sprite === this.bild.look.sprite && this.bild.hit || WESEN[A.sprite]?.hit || (big ? .36 : .26)) / sp, far = A.sprite === 'irrlichtG' || A.sprite === 'faenger' || A.sprite === 'licht';
    // Stark ist, was deutlich mehr anrichtet als seine letzten drei Hiebe (höchstens jeder dritte), nach fünf Sekunden ohne Impact-Bild auch ein gewöhnlicher Hieb gegen den Helden, dazu alles, was jemanden fällt oder den Helden ins Wanken bringt
    const chef = this.bild?.look.sprite === A.sprite, wucht = s.troop ? s.troop.dmg : (s.onMain?.dmg ?? 0) + (s.onMain?.blocked ?? 0), zuletzt = this.hiebe.slice(-3), schnitt = zuletzt.reduce((a, b) => a + b, 0) / Math.max(1, zuletzt.length), not = this.c.maxHp * .25;
    if (chef) { this.seitStark++; st.stark = this.hiebe.length > 0 && (this.seitStark > 2 && wucht >= schnitt * 1.35 || this.seitStark > 1 && st.ohneBildSeit > 5 && !!s.onMain?.dmg && wucht >= schnitt * .95) || !!s.onMain?.dmg && s.main.hp <= not && s.main.hp + s.onMain.dmg > not; this.hiebe.push(wucht); if (st.stark) this.seitStark = 0; }
    const raum = chef && !karte && raumlicht(st, A, tgt, hit, st.stark); if (raum && !st.stark) st.sachtBis = st.t + hit + .35;
    if (karte) { const m = st.actor('spiegel'), c = this.kartenfarbe(karte), p = m.at(2.1); st.act(A, hit * .5, .4); st.flash(p[0], p[1], 230, c, 1.5, .5, 1.6); KOENIGIN.spiegelt(st, hit + .5); KOENIGIN.riss(st, m); st.doppel(m, tgt, hit, c); sfx.spiegel(); st.after(hit * .75, () => sfx.schwung()); this.ui.pop(m.at(4.4), CARDS[karte].name, { name: '', icon: 'getroffen', col: COL[CARDS[karte].farbe] }, false); }
    else if (this.bild?.schlag && A.sprite === this.bild.look.sprite) this.bild.schlag(this, A, tgt, hit);
    else if (s.schuss) schiesst(st, A, tgt, s.wen && st.actors.get(s.wen), hit); else if (anlauf(st, A, tgt, hit, sp)) { /* eigener Anlauf */ } else if (far || A.sprite === 'koenigin') st.jab(A, hit, .5); else if (big) { st.lunge(A, tgt, hit, .4 / sp, .5, A.sprite === 'altwolf' ? 1.7 : 0); } else st.lunge(A, tgt, hit, .32 / sp, .8);
    if (!karte && A.sprite !== 'altwolf' && !(chef && this.bild?.schlag)) sfx.ausholen(hit / st.tempo);
    if (A.sprite === 'altwolf') { sfx.knurrt(.7); st.after(hit, () => sfx.wolfsbiss()); } else if (far && !this.bild?.schlag && !WESEN[A.sprite]) st.stream(A.at(1.5), () => tgt.at(1.3), LEAF, 18, hit + .12);
    if (s.onMain?.guarded) { const p = st.hero; st.mod(tgt, .7, (_, q, o) => { const k = Math.min(1, q / .12) * (1 - Math.min(1, Math.max(0, (q - .35) / .3))); o.x += (p.x + 1.3 - tgt.x) * k; o.y += (p.y - .2 - tgt.y) * k; o.z += .8 * 4 * k * (1 - k); o.hi = 1; }); }
    if (s.troop?.id === 'reh' && !s.troop.dmg) { GEF.weicht(st, tgt, hit); st.after(hit, () => { this.ui.pop(tgt.at(tgt.size + .3), 'weicht aus', { name: '', icon: '', col: '#5cf0b0' }, false); this.main(s); }); return; }
    st.after(hit, () => {
      const [x, y] = tgt.at(tgt.size * .5), om = s.onMain, art = karte ? undefined : TREFFER[A.sprite]; if (!chef && om?.dmg && !om.guarded && om.dmg >= this.c.maxHp * (st.ohneBildSeit > 4 ? .03 : .09)) fx.schwer(st, st.hero, 'tusche', [1, .24, .14], 2.9); /* auch er steckt sichtbar schwere Hiebe ein */ sfx.autsch(); if (trifft(st, A, tgt, !!om?.blocked)) st.flinch(tgt, big ? 1.1 : .6, false); else { st.shake(raum ? st.stark ? 14 : 6 : big ? 14 : 7); if (raum) { /* Licht und Stoff kommen aus raumlicht.ts */ } else if (!art?.still) { st.flash(x, y, 150, om?.blocked ? [.2, .95, .9] : art?.pal[1] ?? [1, .42, .22], 1.3, .3, 1.1); st.sparks(x, y, Math.round((big ? 34 : 16) * (om?.blocked ? 1 : art?.funken ?? 1)), om?.blocked ? TEAL : art?.pal ?? GOLD, { sp: [160, 800], ang: [2.2, 4.2] }); } st.flinch(tgt, raum && !st.stark ? .5 : big ? 1.1 : .6); }
      if (s.gewogen) this.ui.pop(A.at(A.size + .3), 'doppelt', { name: '', icon: '', col: '#c9cbd6' }, false); if ((s.mut || s.gewogen) && !A.sprite.startsWith('hofgans')) A.mut = false; if (s.kerbe) this.ui.pop(A.at(A.size + .3), s.kerbe >= B.tinte.kerben ? 'volles Beil' : `${s.kerbe}. Kerbe`, { name: '', icon: '', col: '#c9cbd6' }, false);
      if (s.troop?.dmg) this.ui.pop(tgt.at(tgt.size + .3), 'fängt ab', { name: '', icon: '', col: '#ffc79a' }, false);
      if (om && !om.guarded) { if (om.dmg) this.ui.pop(st.hero.at(3.3), `−${om.dmg}`, { name: '', icon: '', col: '#ff6a4a' }, big); else this.ui.pop(st.hero.at(3.3), 'Schild', { name: '', icon: 'schild', col: COL.schild }, false); if (om.broke) { sfx.scherben(); const p = st.hero.at(1.4); st.sparks(p[0], p[1], 40, TEAL, { sp: [200, 900] }); } fx.heldTreffer(st, Math.min(1, om.dmg / this.c.maxHp * 5 + (big ? .35 : 0)), !om.dmg, art, raum && !st.stark); if (om.dmg) this.ui.hurt(om.dmg / this.c.maxHp, raum && !st.stark); }
      this.main(s);
    });
  }

  /** Lebensleisten für die Anzeige. */
  /** Die Leiste geht mit, wenn einer zum Schlag losläuft, statt allein auf seinem Platz stehen zu bleiben. Weich, damit sie beim Zucken nicht zittert. */
  private leistenort(a: Actor): [number, number] {
    const o = a.dead ? a.leiste ?? [a.x, a.y] : a.ort ?? [a.x, a.y], l = a.leiste, k = 1 - Math.exp(-Math.min(.2, Math.max(0, this.st.t - a.leisteT)) * 16); a.leisteT = this.st.t;
    return a.leiste = l ? [l[0] + (o[0] - l[0]) * k, l[1] + (o[1] - l[1]) * k] : [o[0], o[1]];
  }
  bars(): { key: string; x: number; y: number; w: number; p: number; sh: number; bleed: number; gift: number; brand: number; zunder: number; left: boolean; boss: boolean }[] {
    const out = [], st = this.st, h = w2s(-5 + st.zug, -.3);
    out.push({ key: 'main', x: h[0], y: h[1] + 40, w: 150, p: this.mainHp / this.mainMax, sh: this.mainShield / this.c.shieldCap(), bleed: 0, gift: 0, brand: 0, zunder: 0, left: true, boss: false });
    for (const [k, b] of this.hp) { const a = st.actors.get(k); if (!a || !a.al || b.hp <= 0) continue; const L = this.bild?.leiste?.(a); if (L === null) continue; const [x, y] = L?.p ?? w2s(...this.leistenort(a)), chef = a.sprite === this.bild?.look.sprite, big = chef || a.size > 3; out.push({ key: k, x, y: L ? y : y + (big ? 34 : 20), w: L ? L.w : big ? 190 : b.left ? 84 : 96, p: b.hp / b.max, sh: 0, bleed: b.bleed, gift: b.gift, brand: b.brand, zunder: b.zunder, left: b.left, boss: !!L || a.sprite === 'gloeckner' || a.sprite === 'koenigin' || a.sprite === 'faenger' || chef }); }
    return out;
  }
}
const VENOM: typeof GOLD = [[.93, .8, 1], [.66, .3, 1], [.3, .06, .62]];
const STORM_: typeof GOLD = [[1, 1, .92], [1, .84, .30], [.95, .50, .08]];
export { ENEMIES, ICE };
