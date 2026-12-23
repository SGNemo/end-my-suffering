/** Der Lahme Wolf im Kampf. Platzhalter: Figur und eigene Schritte fehlen noch. */
import type { Chefbild } from './art.ts';

export const WOLF_BILD: Chefbild = { look: { sprite: 'wolfG', size: 3.4, shadow: 110 }, platz: id => id === 'altwolf' ? [9.2, .8] : undefined };
