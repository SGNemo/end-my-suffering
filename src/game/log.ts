/** Kampf-Log: schreibt mit, wer wen trifft. Links steht, was du und deine Gefährten austeilen, rechts, was ihr einsteckt. Ohne Bildschirm, damit es testbar bleibt. */
import type { Source, Step } from '../core/combat.ts';
import { CARDS, ENEMIES, TROOPS } from '../core/data.ts';
import type { CardId, EnemyId, TroopId } from '../core/data.ts';
import { FUSION } from '../core/fusion.ts';
import type { FusionId, Glied } from '../core/fusion.ts';
import { chefEigen, chefText } from '../core/chef/index.ts';
import { GEFAEHRTEN } from '../core/gefaehrten.ts';
import { CARD_ICONS, COL, TROOP_ICON } from './icons.ts';

const TINTE: Record<NonNullable<Step['tinte']>, string> = { steht: 'steht wieder auf', scharrt: 'nimmt Anlauf', stolpert: 'stolpert über deine Kette', schrei: 'schreit, deine Kette reißt', saugt: 'saugt sich voll', horn: 'bläst ins Horn, alle schlagen härter zu', wut: 'ist tot, die anderen werden wütend', packt: 'hält einen Gefährten fest', laesst: 'lässt los', zielt: 'legt an', verzieht: 'verzieht den Schuss', zurueck: 'hat keinen mehr am Boden', schenkt: 'schenkt den anderen ein', prost: 'gibt dir Gift zu trinken', pfaendet: 'pfändet deinen Schild', gibt: 'gibt deinen Schild wieder her', leiert: 'dreht die Kurbel, alle anderen werden schneller', offen: 'bricht auf und spuckt Zähne aus', wiegtdu: 'wiegt: Dein nächster Hieb zählt doppelt', wiegter: 'wiegt: Sein nächster Hieb zählt doppelt', hart: 'ist wieder hart', nagt: 'frisst sich an einer Karte fest' };
export interface Label { name: string; icon: string; col: string; zwei?: string; /** Bild im Medaillon: Karte oder Gefährte. */ bild?: string; }
/** Zwei Zeichen und eine Farbe je Fusion. */
const FUSION_BILD: Record<FusionId, [string, string, string]> = {
  roterblitz: ['blitz', 'feuer', '#ff4526'], pestblitz: ['blitz', 'gift', '#c77dff'], blutfeuer: ['feuer', 'tropfen', '#ff3a1c'], pestfeuer: ['feuer', 'gift', '#d45cff'],
  flammenhieb: ['axt', 'feuer', COL.feuer], donnerhieb: ['axt', 'blitz', COL.blitz],
};
export const gliedLabel = (g: Glied): Label => { if (g.kind === 'gross') return { ...label(g.by), name: GEFAEHRTEN[g.by as TroopId].aktiv.name }; if (g.daneben) return { name: 'Daneben', icon: 'getroffen', col: '#8a8398' }; if (g.kind === 'bruch') return { name: 'Spiegel bricht', icon: 'scherben', col: '#a9dcff' }; if (g.kind === 'ton') return { name: 'Ton verstummt', icon: 'getroffen', col: '#4fe69a' }; if (g.kind === 'befreit') return { name: 'Lied gebrochen', icon: 'getroffen', col: '#4fe69a' }; if (g.kind === 'riss') return { name: `Riss ${g.risse}`, icon: 'scherben', col: '#7fb4dc' }; if (g.kind === 'chef') return { name: chefText(g), icon: 'getroffen', col: '#e8dcc0' }; if (!g.fusion) return label(g.by); const [a, b, col] = FUSION_BILD[g.fusion]; return { name: FUSION[g.fusion].name, icon: a, zwei: b, col }; };
export function label(by: Source): Label {
  if (by === 'main') return { name: 'Hieb', icon: 'axt', col: COL.treffer }; if (by === 'takt') return { name: 'Blutung', icon: 'tropfen', col: COL.blutung };
  if (by === 'gifttakt') return { name: 'Gift', icon: 'gift', col: COL.gift };
  if (by === 'feuertakt') return { name: 'Feuer', icon: 'feuer', col: COL.feuer }; if (by === 'feuerstoss') return { name: 'Feuerstoß', icon: 'feuer', col: COL.feuer };
  if (by === 'krone') return { name: 'Lichterkrone', icon: 'kerze', col: COL.feuer }; if (by === 'toter') return { name: 'Ein Toter steht auf', icon: 'grab', col: '#7fb0ff' }; if (by === 'kegel') return { name: 'Der Schädel rollt', icon: 'schaedel', col: '#5fe0d0' }; if (by === 'rachen') return { name: 'Der Wolf beißt zu', icon: 'wolfskopf', col: '#ff8a3c' }; if (by === 'trommler') return { name: 'Trommelschlag', icon: 'fell', col: '#ffc832' }; if (by === 'schere') return { name: 'Die Schere', icon: 'schere', col: COL.blutung };
  if (by === 'gegner') return { name: 'Getroffen', icon: 'getroffen', col: '#b9672f' };
  if (by in TROOPS) { const t = TROOPS[by as TroopId]; return { name: t.name, icon: TROOP_ICON[t.id], col: COL[t.farbe], bild: `p_${t.id}` }; }
  const c = CARDS[by as CardId]; return { name: c.name, icon: CARD_ICONS[c.id][1], col: COL[c.farbe], bild: `karte_${c.id}` };
}

export interface Link { l: Label; krit: boolean; mods: Label[]; }
export interface Zeile {
  seite: 'aus' | 'ein'; key: string; /** Wie oft dasselbe hintereinander kam. */ mal: number; neu: boolean;
  /** Links: die Kette. `an` ist das Glied, das gerade trifft. */ links: Link[]; an: number; dmg: number; heal: number; schild: number;
  /** Rechts: wer wen trifft. */ text: string; block: number;
}
export interface Kampf { titel: string; zeilen: Zeile[]; aus: number; ein: number; }

/** Risse und Scherben des Spiegels sind Folge der eigenen Kette, sie stehen links. */
const eigen = (g: Glied): boolean => g.by !== 'gegner' || g.kind === 'riss' || g.kind === 'bruch' || g.kind === 'ton' || g.kind === 'befreit' || g.kind === 'chef' && chefEigen(g.was), kritisch = (g: Glied): boolean => !!g.krit;
/** Dieselbe Kette hat denselben Schlüssel, egal wie viele Gegner sie trifft. */
const schluessel = (G: Glied[]): string => { const k: string[] = G[0] && !eigen(G[0]) ? ['getroffen'] : []; for (const g of G) if (eigen(g) && g.kind !== 'riss' && g.kind !== 'ton') { const n = gliedLabel(g).name + (kritisch(g) ? '!' : ''); if (k.at(-1) !== n) k.push(n); } return k.join('>'); };

export class Buch {
  kaempfe: Kampf[] = []; private namen = new Map<number, EnemyId>(); private reihe: Zeile | null = null; private key = ''; private neu = false; private ausloeser = false;
  leer(): void { this.kaempfe = []; }
  kampf(titel: string, gegner: { uid: number; id: EnemyId }[]): void { this.kaempfe.push({ titel, zeilen: [], aus: 0, ein: 0 }); this.namen.clear(); for (const e of gegner) this.namen.set(e.uid, e.id); this.reihe = null; }
  /** Beginn einer Kette. Danach folgt `glied` für jedes Glied, sobald es trifft. */
  impuls(G: Glied[], neu: boolean): void { this.reihe = null; this.key = schluessel(G); this.neu = neu; this.ausloeser = !!G[0] && !eigen(G[0]); }
  /** Trägt ein Glied ein und liefert die Zeile, die sich dadurch geändert hat. */
  glied(g: Glied): Zeile {
    const k = this.kaempfe.at(-1)!; for (const e of g.spawned ?? []) this.namen.set(e.uid, e.id);
    if (!eigen(g)) return this.gegner(k, g);
    const l = gliedLabel(g), krit = kritisch(g); let z = this.reihe;
    if (!z) {
      // Dasselbe noch einmal: Zeile hochzählen, statt andere wegzuschieben. Einzelne Treffer und Ticks auch, wenn ein, zwei Zeilen dazwischen liegen.
      const eigene = k.zeilen.filter(x => x.seite === 'aus'), alt = eigene.slice(this.key.includes('>') ? -1 : -3).reverse().find(x => x.key === this.key && !this.neu);
      if (alt) { alt.mal++; alt.links = []; z = alt; } else k.zeilen.push(z = { seite: 'aus', key: this.key, mal: 1, neu: this.neu, links: [], an: -1, dmg: 0, heal: 0, schild: 0, text: '', block: 0 });
      this.reihe = z; if (this.ausloeser) z.links.push({ l: label('gegner'), krit: false, mods: [] });
    }
    const v: Link = { l, krit, mods: [] }; z.links.push(v); // Jeder Treffer ist ein eigenes Glied, auch zweimal dasselbe
    for (const m of g.mods) if (!v.mods.some(x => x.name === label(m).name)) v.mods.push(label(m));
    z.an = z.links.length - 1; const d = g.hits.reduce((a, h) => a + h.dmg, 0); z.dmg += d; k.aus += d; if (g.kind === 'heilung') z.heal += g.amount; if (g.kind === 'schild') z.schild += g.amount;
    return z;
  }
  private gegner(k: Kampf, g: Step): Zeile {
    const o = g.onMain, t = g.troop, wer = typeof g.actor === 'number' && this.namen.has(g.actor) ? ENEMIES[this.namen.get(g.actor)!].name : 'Gegner', wen = t ? TROOPS[t.id].name : 'dich';
    const karte = g.spiegelt && CARDS[g.spiegelt].name, text = g.kind === 'chef' ? chefText(g) : g.kind === 'lied' ? g.gelockt ? `${TROOPS[g.gelockt].name} folgt seinem Lied` : 'Sein Lied ruft Ratten' : g.kind === 'verklungen' ? `${TROOPS[g.gelockt!].name} kommt zurück` : g.gelockt ? `${TROOPS[g.gelockt].name} greift dich an` : g.kind === 'spiegel' ? 'Der Spiegel ist wieder ganz' : g.kind === 'zurueck' ? `Sie spiegelt ${karte}` : karte ? `Spiegelbild trifft ${wen}` : g.kind === 'ruf' ? g.phase ? 'Zweite Phase' : 'Verstärkung kommt' : t || o?.guarded ? `${wer}: ${wen} fängt ab` : g.kind === 'glut' ? `${wer}: Glut verbrennt dich` : g.kind === 'tinte' ? `${wer} ${TINTE[g.tinte!]}` : `${wer} trifft ${wen}`, d = o?.dmg ?? 0;
    k.ein += d; const letzte = k.zeilen.filter(x => x.seite === 'ein').at(-1); let z = letzte;
    if (z && z.key === text && g.kind !== 'ruf') z.mal++; else k.zeilen.push(z = { seite: 'ein', key: text, mal: 1, neu: false, links: [], an: -1, dmg: 0, heal: 0, schild: 0, text, block: 0 });
    z.dmg += d; z.block += o?.blocked ?? 0; return z;
  }
}
