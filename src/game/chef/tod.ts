/** Gevatter Tod im Kampf. Platzhalter: Figur und eigene Schritte fehlen noch. */
import type { Chefbild } from './art.ts';

export const TOD_BILD: Chefbild = { look: { sprite: 'gloeckner', size: 5.2, shadow: 120 }, platz: id => id === 'tod' ? [9.2, .8] : undefined };
