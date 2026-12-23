/** Rumpelstilzchen im Kampf. Platzhalter: Figur und eigene Schritte fehlen noch. */
import type { Chefbild } from './art.ts';

export const RUMPEL_BILD: Chefbild = { look: { sprite: 'scheuche', size: 2.2, shadow: 50 }, platz: id => id === 'rumpel' ? [9.2, .8] : undefined };
