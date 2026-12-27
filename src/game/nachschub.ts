import { BILD, bitmap, skript } from './assets.ts';
import { ORTPAKETE, PAKETE, paketVon } from './pakete.ts';
import type { Renderer } from './gl.ts';
import * as R from '../core/run.ts';
/** Lädt die Bilder der Etappen und Bosse im Hintergrund. Heruntergeladen wird jederzeit, in die Grafikkarte kommen sie nur, wenn kein Kampf läuft (`ruhig`), damit dort nichts stockt, oder wenn jemand darauf wartet. */
const fertig = new Map<string, Promise<void>>(), da = new Set<string>(), geholt = new Set<string>(); let r: Renderer, ruhig = (): boolean => true, eilig = 0;
export function nachschub(renderer: Renderer, istRuhig: () => boolean): void { r = renderer; ruhig = istRuhig; }
const warte = (ms: number): Promise<void> => new Promise(gut => setTimeout(gut, ms));
let reihe: Promise<unknown> = Promise.resolve();
/** Eins nach dem anderen, mit Luft dazwischen, damit die Map weiterläuft. Wartet jemand, alle zugleich. */
const einzeln = (f: () => Promise<void>): Promise<void> => { if (eilig) return f(); const p = reihe.then(async () => { while (!ruhig() && !eilig) await warte(150); await f(); await warte(eilig ? 0 : 60); }); reihe = p.catch(() => {}); return p; };
function paket(p: string): Promise<void> {
  let l = fertig.get(p); if (!l) {
    l = (async () => {
      if (!geholt.has(p)) await Promise.all(((globalThis as { __P?: Record<string, string[]> }).__P?.[p] ?? []).map(skript)); geholt.add(p); const namen = Object.keys(BILD).filter(n => paketVon(n) === p);
      await Promise.all(namen.filter(n => !/^(p|ort|weg|lager|laden|wahl|wahlort|karte)_/.test(n)).map(n => einzeln(async () => { const b = await bitmap(BILD[n]!); r.lege(n, b); b.close(); }))); da.add(p);
    })(); fertig.set(p, l); l.catch(() => fertig.delete(p));
  } return l;
}
const pakete = (c: R.ChefId): string[] => [...ORTPAKETE[R.etappe(c).ort] ?? [], ...PAKETE[c] ? [c] : []];
/** Im Hintergrund alles holen, was die Etappe dieses Bosses braucht. */
export const vorrat = async (c: R.ChefId): Promise<void> => { await Promise.all(pakete(c).map(paket)); };
/** Bilder der Ereignisse. `jetzt`: Es wird darauf gewartet. */
export const ereignisBilder = (jetzt: boolean): Promise<void> => jetzt ? sofort(() => paket('ereignisse')) : paket('ereignisse');
/** Bilder der Geschichte, Anfang bis Niederlage. `jetzt`: Es wird darauf gewartet. */
export const geschichtsBilder = (jetzt: boolean): Promise<void> => jetzt ? sofort(() => paket('geschichte')) : paket('geschichte');
/** Aussehen ausgebauter Gefährten. */
export const ausbauBilder = (): Promise<void> => paket('ausbau');
/** Gefährten, die erst nach einigen Runs frei werden. `jetzt`: Es wird darauf gewartet. */
export const freundeBilder = (jetzt: boolean): Promise<void> => jetzt ? sofort(() => paket('freunde')) : paket('freunde');
/** Schneider und die eigenen Karten der Helden. `jetzt`: Es wird darauf gewartet. */
export const heldenBilder = (jetzt: boolean): Promise<void> => jetzt ? sofort(() => paket('helden')) : paket('helden');
/** Fotos der Builds im Herdfeuer. `jetzt`: Es wird darauf gewartet. */
export const herdBilder = (jetzt: boolean): Promise<void> => jetzt ? sofort(() => paket('herd')) : paket('herd');
export const istDa = (c: R.ChefId): boolean => pakete(c).every(p => da.has(p));
/** Gibt aus der Grafikkarte frei, was keiner dieser Bosse und ihrer Etappen braucht. Kommt es wieder dran, lädt es wie beim ersten Mal. */
export function raeume(bleibt: R.ChefId[]): void { const n = new Set(bleibt.flatMap(pakete)); for (const p of [...da]) if (!n.has(p) && !['ereignisse', 'geschichte', 'ausbau', 'freunde', 'helden', 'herd'].includes(p)) { da.delete(p); fertig.delete(p); for (const k of Object.keys(BILD)) if (paketVon(k) === p) r.loese(k); } }
/** Dasselbe, aber sofort: Es wird darauf gewartet. */
async function sofort(f: () => Promise<unknown>): Promise<void> { eilig++; try { await f(); } finally { eilig--; } }
export const brauche = (c: R.ChefId): Promise<void> => sofort(() => vorrat(c));
/** Für Tests und Aufnahmen. */
export const alles = (): Promise<void> => sofort(() => Promise.all(Object.keys(PAKETE).map(paket)));
