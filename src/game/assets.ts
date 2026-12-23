import atlas from '../../assets/atlas.json' with { type: 'json' };
import type { Atlas } from './gl.ts';
declare const __DATEIEN__: Record<string, string>;
/** Inhalt einer Datei aus assets/, zum Beispiel `datei('held.glb')` oder Musik für `decodeAudioData`. */
export const datei = (name: string): ArrayBuffer => { const d = __DATEIEN__[name]; if (!d) throw new Error(`spieldaten: ${name} fehlt`); return Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer; };
/** Lädt eine Datei, die nicht beim Start dabei ist (Musik), als Skript nach. Danach wird der Text wieder freigegeben. */
export const nachladen = (name: string): Promise<ArrayBuffer> => new Promise((gut, schlecht) => {
  const s = document.createElement('script'); s.src = `spieldaten/${name.replaceAll('.', '_')}.js`; s.onload = () => { s.remove(); try { const b = datei(name); delete __DATEIEN__[name]; gut(b); } catch (e) { schlecht(e); } }; s.onerror = () => { s.remove(); schlecht(new Error(`spieldaten: ${name} fehlt`)); }; document.head.append(s);
});
/** Alle Bilder (webp) nach Namen ohne Endung, als Adresse für `<img>`. */
export const BILD: Record<string, string> = Object.fromEntries(Object.entries(__DATEIEN__).filter(([k]) => k.endsWith('.webp')).map(([k, v]) => [k.slice(0, -5), 'data:image/webp;base64,' + v]));
export const ATLAS = atlas as unknown as Record<string, Atlas>;
export async function loadImages(onStep: (p: number) => void): Promise<Record<string, TexImageSource>> {
  const names = Object.keys(BILD).filter(k => !k.startsWith('p_') && !k.startsWith('ort_')), out: Record<string, TexImageSource> = {}; let n = 0;
  await Promise.all(names.map(async k => { const im = new Image(); im.src = BILD[k]!; await im.decode(); out[k] = im; onStep(++n / names.length); })); return out;
}
