/**
 * Baukasten für Bosse mit eigenen Regeln: je Boss eine Datei in diesem Ordner, eingetragen in `index.ts`. `combat.ts` ruft die Haken unten auf und
 * weiß sonst nichts vom Boss. Seinen Zustand hält der Boss selbst (Variablen in `neu`), der Bildschirm liest nur, was in den Schritten steht.
 * Eigene Schritte: `const ev = c.ev('chef', 'gegner', boss.uid, -1); ev.step.was = 'naht'; ev.step.wert = 3; c.push(ev);`
 */
import { B } from '../data.ts';
import type { CardId, TroopId } from '../data.ts';
import type { Combat, EnemyState, Ev, Impulse, Step } from '../combat.ts';

export interface Regel {
  /** Zeitpunkt des nächsten eigenen Ereignisses auf der Kampfuhr (`c.t`), sonst unendlich. `tu` läuft dann als eigener Anstoß und muss den Zeitpunkt weiterschieben. */
  zeit?(): number; tu?(): void;
  /** Statt des normalen Angriffs. Liefert false, wenn er doch normal zuschlagen soll. */
  angriff?(boss: EnemyState): boolean;
  /** Schaden an irgendeinem Gegner verändern, bevor Rüstung und Runden dazukommen. */
  schaden?(e: EnemyState, dmg: number, step: Step): number;
  /** Nach jeder Kette mit allen Gliedern, auch einzelnen Schlägen. `cause` sagt, wer sie angestoßen hat. Liefert true, wenn neue Schritte weitere Reaktionen auslösen sollen. */
  kette?(schritte: Step[], cause: Impulse['cause']): boolean;
  /** Zusätzliche Chance auf kritische Hiebe, solange er kämpft. */ krit?: number;
  /** Geht dieser eigene Schlag von Held oder Truppe daneben? Wird je Schlag genau einmal gefragt, Glieder aus Ketten fragen nicht. */
  daneben?(wer: 'main' | TroopId): boolean;
  /** Wen Held oder Truppe von selbst angreifen. Ohne Antwort der vorderste. */
  ziel?(wer: 'main' | TroopId, frei: EnemyState[]): EnemyState | undefined;
}
export interface Chefart {
  /** Regeln für einen Kampf. `c.enemies` ist schon gefüllt, `boss` ist seine Figur. */
  neu(c: Combat, boss: EnemyState): Regel;
  /** Je eigenem Schritt (`step.was`): Sekunden bis zum nächsten Schritt und bis zum Einschlag. Jeder eigene Schritt braucht hier einen Eintrag, darüber findet die Leiste seinen Boss. Namen deshalb je Boss verschieden. */
  takt?: Record<string, readonly [number, number]>;
  /** Eigene Schritte, die dein Verdienst sind: Sie stehen in der Leiste links. */
  eigen?: readonly string[];
  /** Zeile in der Leiste für einen eigenen Schritt. */
  text?(s: Step): string;
}

/** Ein eigener Schritt des Bosses. Mit `c.push` geht er in die Kette. */
export function schritt(c: Combat, was: string, boss: EnemyState, parent = -1): Ev { const ev = c.ev('chef', 'gegner', boss.uid, parent); ev.step.was = was; return ev; }
/** Heilt einen Gegner und trägt es in den Schritt ein (`amount`, neues Leben in `hits`). */
export function heilen(_c: Combat, ev: Ev, e: EnemyState, n: number): void {
  n = Math.min(e.maxHp - e.hp, Math.round(n)); e.hp += n; ev.step.amount = n; ev.step.hits.push({ uid: e.uid, dmg: 0, hp: e.hp, bleed: e.bleed, gift: e.gift, brand: e.brand, zunder: e.zunder, dead: false });
}
/** Eine Karte, die gerade nicht wirkt, und ihr Platz unter den eigenen Karten. */
export interface Pause { c: CardId; i: number; }
/** Setzt eine Karte aus, bis `einsetzen` alle zurückholt. Der Run bleibt unberührt, `c.cards` gilt nur für diesen Kampf. */
export function aussetzen(c: Combat, weg: Pause[], k: CardId): void {
  const i = c.cards.indexOf(k); c.cards.splice(i, 1); weg.push({ c: k, i }); if (c.lastCard === k) c.lastCard = null; if (k === 'glocke') c.nextBell = Infinity;
}
/** Alle ausgesetzten Karten kommen an ihren Platz zurück. Liefert sie in der Reihenfolge, in der sie weg waren. */
export function einsetzen(c: Combat, weg: Pause[]): CardId[] {
  const k = weg.map(w => w.c); for (const w of weg.splice(0).reverse()) c.cards.splice(w.i, 0, w.c); if (k.includes('glocke')) c.nextBell = c.t + B.glockeEvery / 2; return k;
}
