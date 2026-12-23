import atlas from '../../assets/atlas.json' with { type: 'json' };
import type { Atlas } from './gl.ts';
declare const __BILDER__: Record<string, string>; declare const __HELD__: string;
/** Das 3D-Modell des Helden (VRM). */
export const heldDaten = (): ArrayBuffer => Uint8Array.from(atob(__HELD__), c => c.charCodeAt(0)).buffer;
export const BILD: Record<string, string> = __BILDER__;
export const ATLAS = atlas as unknown as Record<string, Atlas>;
export async function loadImages(onStep: (p: number) => void): Promise<Record<string, TexImageSource>> {
  const names = Object.keys(BILD).filter(k => !k.startsWith('p_') && !k.startsWith('ort_')), out: Record<string, TexImageSource> = {}; let n = 0;
  await Promise.all(names.map(async k => { const im = new Image(); im.src = BILD[k]!; await im.decode(); out[k] = im; onStep(++n / names.length); })); return out;
}
