/** Die Knusperhexe im Kampf. Platzhalter: Figur und eigene Schritte fehlen noch. */
import type { Chefbild } from './art.ts';

export const HEXE_BILD: Chefbild = { look: { sprite: 'scheuche', size: 3.4, shadow: 70 }, platz: id => id === 'hexe' ? [9.2, .8] : undefined };
