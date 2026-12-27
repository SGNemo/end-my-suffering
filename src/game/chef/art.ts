/** Wie ein Boss auf dem Bildschirm aussieht: je Boss eine Datei in diesem Ordner, eingetragen in `index.ts`. Die Regeln dazu stehen in `src/core/chef/`. */
import type { EnemyId } from '../../core/data.ts';
import type { Step } from '../../core/combat.ts';
import type { Bosston } from '../aufnahmen.ts';
import type { Fight } from '../fight.ts';
import type { Intro } from '../intro.ts';
import type { Actor, Stage } from '../stage.ts';

export interface Look { sprite: string; size: number; scale?: number; shadow?: number; flip?: number; float?: boolean }
export interface Chefbild {
  look: Look;
  /** Wo Figuren in seinem Kampf stehen. Ohne Antwort der gewöhnliche Platz. */
  platz?(id: EnemyId, slot: number): [number, number] | undefined;
  /** Läuft vor dem Kampf, `intro.lade` schon beim Betreten der Etappe. */
  intro?: Intro;
  /** Gibt nach seiner Etappe frei, was `lade` und `aufbau` für ihn gemalt haben. */ raeume?(): void;
  /** Eigenes Modell laden und an die Bühne hängen. Wird beim Betreten der Etappe angestoßen und vor dem Kampf abgewartet. */
  lade?(st: Stage): Promise<void>;
  /** Einmal, wenn alle Figuren stehen. */
  aufbau?(f: Fight): void;
  /** Lebensleiste an einem festen Ort (Bildpunkte, Breite). null: keine Leiste, ohne Antwort die gewöhnliche unter der Figur. */
  leiste?(a: Actor): { p: [number, number]; w: number } | null | undefined;
  /** Eigene Bewegung für seinen normalen Angriff, `hit` Sekunden bis zum Einschlag. Der Treffer selbst (Zahl, Zucken, Funken) kommt danach von allein. */
  schlag?(f: Fight, A: Actor, ziel: Actor, hit: number): void;
  /** Sekunden bis zum Einschlag seines normalen Angriffs bei Tempo 1 (sonst .36), höchstens .5. */ hit?: number;
  /** So lange bleibt der Kampf nach dem Sieg noch stehen, damit sein Ende zu sehen ist (sonst .7). */ abschied?: number;
  /** Er ruft Verstärkung (Schritt `ruf`), `phase`: Jetzt kämpft er selbst. */
  ruf?(f: Fight, A: Actor, phase: boolean): void;
  /** Zeigt einen eigenen Schritt (`s.was`). `vor`: Sekunden bis zum Einschlag, `A`: wer sich bewegt. Nur lesen, was im Schritt steht. */
  schritt?(f: Fight, s: Step, A: Actor, vor: number): void;
  /** Geräusch zu einem eigenen Schritt (`s.was`), der Einschlag liegt bei `vor`. */ toene?: Readonly<Record<string, Bosston>>;
}
