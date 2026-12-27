/** Welcher Boss welche Regeln hat. Glöckner, Spiegelkönigin und Rattenfänger stehen aus der Zeit davor direkt in `combat.ts`. */
import type { EnemyId } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { BLAUBART } from './blaubart.ts';
import { EINHORN } from './einhorn.ts';
import { FEE } from './fee.ts';
import { FROST } from './frost.ts';
import { HEINRICH } from './heinrich.ts';
import { GEIST } from './geist.ts';
import { MACHANDEL } from './machandel.ts';
import { HANS } from './hans.ts';
import { HEXE } from './hexe.ts';
import { ILSEBILL } from './ilsebill.ts';
import { MENSCHENFRESSER } from './menschenfresser.ts';
import { IRRLICHT } from './irrlicht.ts';
import { FROSCHKOENIG } from './froschkoenig.ts';
import { KATER } from './kater.ts';
import { MARIONETTE } from './marionette.ts';
import { MAUS } from './maus.ts';
import { NIXE } from './nixe.ts';
import { RUMPEL } from './rumpel.ts';
import { SANDMANN } from './sandmann.ts';
import { SCHWESTERN } from './schwestern.ts';
import { TAENZERIN } from './taenzerin.ts';
import { TEUFEL } from './teufel.ts';
import { TOD } from './tod.ts';
import { WOLF } from './wolf.ts';
import { ZAHNFEE } from './zahnfee.ts';

export const CHEFS: Partial<Record<EnemyId, Chefart>> = { ilsebill: ILSEBILL, altwolf: WOLF, dasirrlicht: IRRLICHT, hexe: HEXE, rumpel: RUMPEL, tod: TOD, zahnfee: ZAHNFEE, sandmann: SANDMANN, fee: FEE, blaubart: BLAUBART, marionette: MARIONETTE, teufel: TEUFEL, frost: FROST, heinrich: HEINRICH, geist: GEIST, hans: HANS, nixe: NIXE, kater: KATER, maus: MAUS, einhorn: EINHORN, taenzerin: TAENZERIN, schwestern: SCHWESTERN, froschkoenig: FROSCHKOENIG, machandel: MACHANDEL, menschenfresser: MENSCHENFRESSER };
/** Eigene Schritte aller Bosse, für Takt und Leiste. */
const alle = Object.values(CHEFS);
export const chefTakt = (was: string | undefined): readonly [number, number] => alle.map(c => c.takt?.[was!]).find(Boolean) ?? [.9, .3];
/** Zeile in der Leiste. */
export const chefText = (s: Step): string => alle.find(c => c.takt?.[s.was!])?.text?.(s) ?? s.was ?? '';
export const chefEigen = (was: string | undefined): boolean => alle.some(c => c.eigen?.includes(was!));
