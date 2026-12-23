import type { ChefId } from '../../core/run.ts';
import type { Chefbild, Look } from './art.ts';
import { HEXE_BILD } from './hexe.ts';
import { IRRLICHT_BILD } from './irrlicht.ts';
import { RUMPEL_BILD } from './rumpel.ts';
import { TOD_BILD } from './tod.ts';
import { WOLF_BILD } from './wolf.ts';

export const NEUE = { altwolf: WOLF_BILD, dasirrlicht: IRRLICHT_BILD, hexe: HEXE_BILD, rumpel: RUMPEL_BILD, tod: TOD_BILD } as const satisfies Partial<Record<ChefId, Chefbild>>;
/** Gegenstände in Bosskämpfen, die Leben haben. */
export const DINGE = { koeder: { sprite: 'irrlichtG', size: 1.5, shadow: 24, float: true }, ofen: { sprite: 'scheuche', size: 2.4, shadow: 70 } } as const satisfies Record<string, Look>;
export const CHEFBILD: Partial<Record<string, Chefbild>> = NEUE;
