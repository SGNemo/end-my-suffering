import atlas from '../../assets/atlas.json' with { type: 'json' };
import type { Atlas } from './gl.ts';
declare const __DATEIEN__: Record<string, string>;
/** Inhalt einer Datei aus assets/, zum Beispiel `datei('held.glb')` oder Musik für `decodeAudioData`. */
export const datei = (name: string): ArrayBuffer => { const d = __DATEIEN__[name]; if (!d) throw new Error(`spieldaten: ${name} fehlt`); return Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer; };
/** Lädt eine Datei, die nicht beim Start dabei ist (Musik, Bilder späterer Etappen), als Skript nach. Danach wird der Text wieder freigegeben. */
const hole = (datei: string): Promise<void> => new Promise((gut, schlecht) => {
  const s = document.createElement('script'); s.src = `spieldaten/${datei}`; s.onload = () => { s.remove(); gut(); }; s.onerror = () => { s.remove(); schlecht(new Error(`spieldaten: ${datei} fehlt`)); }; document.head.append(s);
});
export const nachladen = async (name: string): Promise<ArrayBuffer> => { await hole(`${name.replaceAll('.', '_')}.js`); const b = datei(name); delete __DATEIEN__[name]; return b; };
/** Alle Bilder (webp) nach Namen ohne Endung, als Adresse für `<img>`. */
export const BILD: Record<string, string> = Object.fromEntries(Object.entries(__DATEIEN__).filter(([k]) => k.endsWith('.webp')).map(([k, v]) => [k.slice(0, -5), 'data:image/webp;base64,' + v]));
/** Lädt ein Skript mit Bildern nach und liefert ihre Namen. */
export const skript = async (d: string): Promise<string[]> => { await hole(d); return Object.keys(__DATEIEN__).filter(k => k.endsWith('.webp') && !(k.slice(0, -5) in BILD)).map(k => { const n = k.slice(0, -5); BILD[n] = 'data:image/webp;base64,' + __DATEIEN__[k]!; return n; }); };
/** Bild außerhalb des Hauptprogramms entpackt, damit beim Hochladen nichts stockt. */
export async function bitmap(adresse: string): Promise<ImageBitmap> { const t = atob(adresse.slice(adresse.indexOf(',') + 1)), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
export const ATLAS = atlas as unknown as Record<string, Atlas>;
export async function loadImages(onStep: (p: number) => void): Promise<Record<string, TexImageSource>> {
  const names = Object.keys(BILD).filter(k => !k.startsWith('p_') && !k.startsWith('ort_')), out: Record<string, TexImageSource> = {}; let n = 0;
  await Promise.all(names.map(async k => { const im = new Image(); im.src = BILD[k]!; await im.decode(); out[k] = im; onStep(++n / names.length); })); return out;
}
