import type { ChefId } from '../../core/run.ts';
import type { Chefbild, Look } from './art.ts';
import { BLAUBART_BILD } from './blaubart.ts';
import { DREIZEHN_BILD } from './fee.ts';
import { FAENGER_BILD } from './faenger.ts';
import { GLOECKNER_BILD } from './gloeckner.ts';
import { HEINRICH_BILD } from './heinrich.ts';
import { HEXE_BILD } from './hexe.ts';
import { IRRLICHT_BILD, LICHT_LOOK } from './irrlicht.ts';
import { KOENIGIN_BILD } from './koenigin.ts';
import { MARIONETTE_BILD } from './marionette.ts';
import { RUMPEL_BILD } from './rumpel.ts';
import { SAND_BILD } from './sandmann.ts';
import { MAUS_BILD } from './maus.ts';
import { GEIST_BILD } from './geist.ts';
import { TEUFEL_BILD } from './teufel.ts';
import { TOD_BILD } from './tod.ts';
import { WOLF_BILD } from './wolf.ts';
import { FROST_BILD } from './frost.ts';
import { KATER_BILD } from './kater.ts';
import { EINHORN_BILD } from './einhorn.ts';
import { HANS_BILD } from './hans.ts';
import { NIXE_BILD } from './nixe.ts';
import { FEE_BILD } from './zahnfee.ts';

export const NEUE = { altwolf: WOLF_BILD, blaubart: BLAUBART_BILD, dasirrlicht: IRRLICHT_BILD, hexe: HEXE_BILD, marionette: MARIONETTE_BILD, rumpel: RUMPEL_BILD, sandmann: SAND_BILD, tod: TOD_BILD, zahnfee: FEE_BILD, fee: DREIZEHN_BILD, teufel: TEUFEL_BILD, frost: FROST_BILD, heinrich: HEINRICH_BILD, geist: GEIST_BILD, hans: HANS_BILD, kater: KATER_BILD, nixe: NIXE_BILD, maus: MAUS_BILD, einhorn: EINHORN_BILD } as const satisfies Partial<Record<ChefId, Chefbild>>;
/** Gegenstände in Bosskämpfen, die Leben haben. */
export const DINGE = { koeder: LICHT_LOOK, ofen: { sprite: 'ofen', size: 2.6, shadow: 95 } } as const satisfies Record<string, Look>;
export const CHEFBILD: Partial<Record<string, Chefbild>> = { ...NEUE, gloeckner: GLOECKNER_BILD, koenigin: KOENIGIN_BILD, faenger: FAENGER_BILD };
