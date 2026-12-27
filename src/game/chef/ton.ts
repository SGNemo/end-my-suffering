/** Geräusche der Bosse aus ihrem Blatt (`AUFNAHMEN`). Solange das Blatt lädt, bleiben sie stumm. */
import { sfx } from '../audio.ts';
import { fassungen, type Bosston } from '../aufnahmen.ts';
import type { Stage } from '../stage.ts';

/** `bis`: Sekunden der Bühne bis zum Einschlag, der Anlauf der Aufnahme wird passend gekürzt. Geräusche ohne Einschlag (dritte Zahl 0) beginnen sofort. */
export const ton = (st: Stage, n: Bosston, bis = 0, g = .9): void => sfx.chef(n, { g, ...(fassungen(n)![0]![2] ? { schlag: bis / st.tempo } : {}) });
