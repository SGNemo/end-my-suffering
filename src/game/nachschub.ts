import { BILD, bitmap, skript } from './assets.ts';
import { ORTPAKETE, PAKETE, paketVon } from './pakete.ts';
import type { Renderer } from './gl.ts';
import * as R from '../core/run.ts';
/** Lädt die Bilder der Etappen und Bosse im Hintergrund. Heruntergeladen wird jederzeit, in die Grafikkarte kommen sie nur, wenn kein Kampf läuft (`ruhig`), damit dort nichts stockt, oder wenn jemand darauf wartet. */
const fertig = new Map<string, Promise<void>>(), da = new Set<string>(); let r: Renderer, ruhig = (): boolean => true, eilig = 0;
export function nachschub(renderer: Renderer, istRuhig: () => boolean): void { r = renderer; ruhig = istRuhig; }
const warte = (ms: number): Promise<void> => new Promise(gut => setTimeout(gut, ms));
let reihe: Promise<unknown> = Promise.resolve();
/** Eins nach dem anderen, mit Luft dazwischen, damit die Map weiterläuft. Wartet jemand, alle zugleich. */
const einzeln = (f: () => Promise<void>): Promise<void> => { if (eilig) return f(); const p = reihe.then(async () => { while (!ruhig() && !eilig) await warte(150); await f(); await warte(eilig ? 0 : 60); }); reihe = p.catch(() => {}); return p; };
function paket(p: string): Promise<void> {
  let l = fertig.get(p); if (!l) {
    l = (async () => {
      await Promise.all(((globalThis as { __P?: Record<string, string[]> }).__P?.[p] ?? []).map(skript)); const namen = Object.keys(BILD).filter(n => paketVon(n) === p);
      await Promise.all(namen.filter(n => !/^(p|ort)_/.test(n)).map(n => einzeln(async () => { const b = await bitmap(BILD[n]!); r.lege(n, b); b.close(); }))); da.add(p);
    })(); fertig.set(p, l); l.catch(() => fertig.delete(p));
  } return l;
}
const pakete = (c: R.ChefId): string[] => [...ORTPAKETE[R.etappe(c).ort] ?? [], ...PAKETE[c] ? [c] : []];
/** Im Hintergrund alles holen, was die Etappe dieses Bosses braucht. */
export const vorrat = async (c: R.ChefId): Promise<void> => { await Promise.all(pakete(c).map(paket)); };
export const istDa = (c: R.ChefId): boolean => pakete(c).every(p => da.has(p));
/** Dasselbe, aber sofort: Es wird darauf gewartet. */
async function sofort(f: () => Promise<unknown>): Promise<void> { eilig++; try { await f(); } finally { eilig--; } }
export const brauche = (c: R.ChefId): Promise<void> => sofort(() => vorrat(c));
/** Für Tests und Aufnahmen. */
export const alles = (): Promise<void> => sofort(() => Promise.all(Object.keys(PAKETE).map(paket)));
