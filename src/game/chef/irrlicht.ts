/** Das Irrlicht im Kampf. Platzhalter: Figur und eigene Schritte fehlen noch. */
import type { Chefbild } from './art.ts';

export const IRRLICHT_BILD: Chefbild = { look: { sprite: 'irrlichtG', size: 3.4, shadow: 60, float: true }, platz: id => id === 'dasirrlicht' ? [9.2, .8] : undefined };
