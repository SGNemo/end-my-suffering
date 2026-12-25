/** Welche Gefährten ein 3D-Modell haben. Wer hier fehlt, zeigt weiter seine gezeichneten Posen. */
import { Egel3D } from './egel3d.ts';
import { Funke3D } from './funke3d.ts';
import { Ranke3D } from './ranke3d.ts';
import type { Modell3D } from './modell3d.ts';
export const MODELLE: Record<string, (stark: boolean) => Modell3D> = { egel: s => new Egel3D(s), ranke: s => new Ranke3D(s), irrlicht: s => new Funke3D(s) };
