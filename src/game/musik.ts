/**
 * Hintergrundmusik: ein Stück je Ort, nahtlos in Schleife, weich gewechselt. Eigener Regler, getrennt von den Geräuschen.
 * Walzer und Nachtbeat baut tools/musik/stuecke.py, Kampf und Boss schneidet tools/musik/schnitt.py aus fertigen Stücken.
 */
import { datei } from './assets.ts';
import { klangkasten, lauscher } from './audio.ts';
/** ab: davor liegt ein Anfang, der nur einmal läuft. lang: Schleife danach in Sekunden. ein: mögliche Einstiege, reihum, damit nicht jeder Kampf gleich beginnt. g: Lautstärke am Ort. weiter: macht dort weiter, wo es aufgehört hat. */
export const STUECKE = {
  walzer: { ab: 0, lang: 83.478254, ein: [0], g: .9, weiter: true },
  nachtbeat: { ab: 0, lang: 70.243900, ein: [0], g: .85, weiter: true },
  kampf: { ab: 22, lang: 147.2, ein: [0, 64, 118.4], g: .7, weiter: false },
  boss: { ab: 4, lang: 145.6, ein: [0], g: .78, weiter: false },
} as const;
export type Stueck = keyof typeof STUECKE;
/** Vorlauf in der Datei (RAND in klangwerk.py). Davor und danach geht das Stück periodisch weiter, deshalb stört die Stille nicht, die mp3 am Anfang einfügt. */
const RAND = .25;
interface Lauf { n: Stueck; q: AudioBufferSourceNode; g: GainNode; seit: number; von: number; }
let wunsch: Stueck | null = null, lauf: Lauf | null = null, vol = .6, bus: GainNode | null = null, duck: GainNode | null = null;
const puffer = new Map<Stueck, Promise<AudioBuffer>>(), stelle = new Map<Stueck, number>(), dran = new Map<Stueck, number>();

/** Wo das Stück nach t Sekunden steht: erst der Anfang, dann immer wieder die Schleife. */
export function ort(n: Stueck, t: number): number { const s = STUECKE[n]; return t < s.ab + s.lang ? t : s.ab + (t - s.ab) % s.lang; }
/** Nächster Einstieg eines Stücks, in Sekunden ab seinem Anfang. */
export function einstieg(n: Stueck): number {
  const s = STUECKE[n]; if (s.weiter) return stelle.get(n) ?? 0; const i = dran.get(n) ?? 0; dran.set(n, (i + 1) % s.ein.length); return s.ein[i]!;
}
function lade(c: AudioContext, n: Stueck): Promise<AudioBuffer> {
  let p = puffer.get(n); if (!p) { p = c.decodeAudioData(datei(`musik_${n}.mp3`)); p.catch(() => puffer.delete(n)); }
  // Entpackte Musik ist groß: höchstens drei Stücke behalten
  puffer.delete(n); puffer.set(n, p); for (const k of puffer.keys()) { if (puffer.size <= 3) break; if (k !== n && k !== lauf?.n) puffer.delete(k); } return p;
}
function stopp(c: AudioContext, aus: number): void {
  if (!lauf) return; const l = lauf, t = c.currentTime; lauf = null; stelle.set(l.n, ort(l.n, l.von + t - l.seit)); l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, aus / 4); l.q.stop(t + aus * 1.6);
}
async function abgleich(): Promise<void> {
  const c = klangkasten(); if (!c) return;
  if (!bus) { bus = c.createGain(); bus.gain.value = vol; duck = c.createGain(); duck.connect(bus); bus.connect(c.destination); }
  const n = vol ? wunsch : null; if (n === (lauf?.n ?? null)) return; if (!n) { stopp(c, .8); return; }
  let b: AudioBuffer; try { b = await lade(c, n); } catch (e) { console.warn('Musik fehlt', n, e); return; }
  if ((vol ? wunsch : null) !== n || lauf?.n === n) return;   // inzwischen etwas anderes gewünscht
  const hart = n === 'kampf' || n === 'boss', s = STUECKE[n], von = einstieg(n), t = c.currentTime + .03; stopp(c, hart ? .5 : 1.4);
  const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; q.loop = true; q.loopStart = RAND + s.ab; q.loopEnd = RAND + s.ab + s.lang; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s.g, t + (hart ? .06 : 1)); q.connect(g); g.connect(duck!); q.start(t, RAND + von); lauf = { n, q, g, seit: t, von };
  if (n === 'walzer') setTimeout(() => { void lade(c, 'kampf').catch(() => {}); }, 1500);   // der nächste Kampf soll ohne Pause beginnen
}
/** Welches Stück jetzt laufen soll. Mehrere Aufrufe im selben Moment: der letzte zählt. */
export function musik(n: Stueck | null): void { wunsch = n; queueMicrotask(() => void abgleich()); }
export function musikLaut(v: number): void { vol = v; const c = klangkasten(); if (c && bus) bus.gain.setTargetAtTime(v, c.currentTime, .05); void abgleich(); }
/** Nach dem ersten Klick aufrufen, vorher lässt der Browser keinen Ton zu. */
export const musikWach = (): void => void abgleich();
/** Für Tests: was läuft gerade und wo. */
export const musikStand = () => ({ wunsch, laeuft: lauf?.n ?? null, stelle: lauf ? ort(lauf.n, lauf.von + (klangkasten()?.currentTime ?? 0) - lauf.seit) : 0, vol, duck: duck?.gain.value ?? 1 });
// Treffer drücken die Musik kurz nach unten, damit sie nicht untergehen
lauscher.push(g => { const c = klangkasten(); if (!c || !duck || g < .55) return; const t = c.currentTime, p = duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(.62, t, .02); p.setTargetAtTime(1, t + .16, .22); });
