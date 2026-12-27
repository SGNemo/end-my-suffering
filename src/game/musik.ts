/**
 * Hintergrundmusik: ein Stück je Ort, nahtlos in Schleife, weich gewechselt. Eigener Regler, getrennt von den Geräuschen.
 * tools/musik/schnitt.py schneidet die fertigen Stücke zu Schleifen und nennt `ab` und `lang`.
 */
import { nachladen } from './assets.ts';
import { beiStille, klangkasten, lauscher } from './audio.ts';
/** ab: davor liegt ein Anfang, der nur einmal läuft. lang: Schleife danach in Sekunden. ein: mögliche Einstiege, reihum, damit nicht jeder Kampf gleich beginnt. g: Lautstärke am Ort. weiter: macht dort weiter, wo es aufgehört hat. */
export const STUECKE = {
  ilsebill: { ab: 10.867007, lang: 83.199977, ein: [0], g: .78, weiter: false },
  walzer: { ab: 4.2, lang: 135.664989, ein: [0], g: .9, weiter: true },
  nachtbeat: { ab: 14.735011, lang: 117.064989, ein: [0], g: .85, weiter: true },
  kampf: { ab: 21.76, lang: 147.2, ein: [0, 64, 118.4], g: .7, weiter: false },
  kampf_schloss: { ab: 10.468005, lang: 153.6, ein: [0, 25.67, 83.27], g: .7, weiter: false },
  kampf_stadt: { ab: 4.060998, lang: 160, ein: [0, 25.66, 83.26], g: .7, weiter: false },
  kampf_lebkuchen: { ab: 4.068005, lang: 158.4, ein: [0, 57.67, 121.67], g: .7, weiter: false },
  kampf_winter: { ab: 9.715011, lang: 118.399977, ein: [0, 22.415, 54.415], g: .7, weiter: false },
  kampf_dorn: { ab: 23.347007, lang: 140.8, ein: [0, 32.147, 70.547], g: .7, weiter: false },
  kampf_theater: { ab: 6.568005, lang: 121.6, ein: [0, 38.468, 76.868], g: .7, weiter: false },
  kampf_gruft: { ab: 16.848005, lang: 160, ein: [0, 25.648, 92.848], g: .7, weiter: false },
  kampf_hoelle: { ab: 25.82, lang: 147.2, ein: [0, 25.72, 76.92], g: .7, weiter: false },
  abspann: { ab: 4.049002, lang: 103.970998, ein: [0], g: .9, weiter: false },
  ereignis: { ab: 4.203991, lang: 116.757007, ein: [0], g: .85, weiter: true },
  niederlage: { ab: 4.075011, lang: 117.390998, ein: [0], g: .9, weiter: false },
  sieg: { ab: 4.088005, lang: 63.5, ein: [0], g: .9, weiter: false },
  boss: { ab: 4.062993, lang: 143.448005, ein: [0], g: .78, weiter: false },
  koenigin: { ab: 9.486009, lang: 145.375011, ein: [0], g: .78, weiter: false },
  faenger: { ab: 19.651995, lang: 125.217007, ein: [0], g: .78, weiter: false },
  altwolf: { ab: 23.16, lang: 96, ein: [0], g: .78, weiter: false },
  dasirrlicht: { ab: 5.747007, lang: 124.234989, ein: [0], g: .78, weiter: false },
  hexe: { ab: 9.990998, lang: 120, ein: [0], g: .78, weiter: false },
  rumpel: { ab: 5.496009, lang: 96, ein: [0], g: .78, weiter: false },
  sandmann: { ab: 6.79102, lang: 145.115986, ein: [0], g: .78, weiter: false },
  fee: { ab: 24.1, lang: 90.352993, ein: [0], g: .78, weiter: false },
  blaubart: { ab: 16.65, lang: 72, ein: [0], g: .78, weiter: false },
  marionette: { ab: 7.278005, lang: 140.8, ein: [0], g: .78, weiter: false },
  frost: { ab: 16.115011, lang: 115.2, ein: [0], g: .78, weiter: false },
  nixe: { ab: 19.995011, lang: 99.2, ein: [0], g: .78, weiter: false },
  heinrich: { ab: 12.936984, lang: 102.4, ein: [0], g: .78, weiter: false },
  menschenfresser: { ab: 4.943991, lang: 72, ein: [0], g: .78, weiter: false },
  hans: { ab: 16.016009, lang: 96, ein: [0], g: .78, weiter: false },
  geist: { ab: 26.112993, lang: 99.310998, ein: [0], g: .78, weiter: false },
  taenzerin: { ab: 42.492993, lang: 102.4, ein: [0], g: .78, weiter: false },
  maus: { ab: 16.817007, lang: 115.2, ein: [0], g: .78, weiter: false },
  schwestern: { ab: 12.05, lang: 108.8, ein: [0], g: .78, weiter: false },
  froschkoenig: { ab: 7.78, lang: 128, ein: [0], g: .78, weiter: false },
  kater: { ab: 17.030998, lang: 115.2, ein: [0], g: .78, weiter: false },
  machandel: { ab: 12.162993, lang: 90, ein: [0], g: .78, weiter: false },
  einhorn: { ab: 14.158005, lang: 109.713991, ein: [0], g: .78, weiter: false },
  teufel: { ab: 10.878005, lang: 98.665986, ein: [0], g: .78, weiter: false },
  zahnfee: { ab: 11.330998, lang: 76.8, ein: [0], g: .78, weiter: false },
  tod: { ab: 10.844989, lang: 150.857007, ein: [0], g: .78, weiter: false },
} as const;
export type Stueck = keyof typeof STUECKE;
/** Musik eines Bosses: sein eigenes Stück, wenn es eines unter seinem Namen gibt, sonst das allgemeine. */
export const bossMusik = (chef: string): Stueck => chef in STUECKE ? chef as Stueck : 'boss';
/** Orte, die sich ein Stück teilen. Wer hier nicht steht, nimmt `kampf_<ort>`, der Wald das allgemeine. */
const TEILT: Record<string, Stueck> = { dach: 'kampf_schloss', teich: 'kampf_winter', birken: 'kampf_dorn', hohlweg: 'kampf_dorn', thronsaal: 'kampf_theater', speicher: 'kampf_gruft', schlaf: 'kampf_gruft', hoehle: 'kampf_hoelle', brunnen: 'kampf_schloss', ballsaal: 'kampf_schloss', rosen: 'kampf_winter', dorf: 'kampf_stadt', kueste: 'kampf_gruft', machandel: 'kampf_dorn' };
/** Musik der normalen Kämpfe: das Stück des Schauplatzes, sonst das allgemeine. */
export const kampfMusik = (ort: string): Stueck => TEILT[ort] ?? (`kampf_${ort}` in STUECKE ? `kampf_${ort}` as Stueck : 'kampf');
/** Vorlauf in der Datei (RAND in klangwerk.py). Davor und danach geht das Stück periodisch weiter, deshalb stört die Stille nicht, die mp3 am Anfang einfügt. */
const RAND = .25;
interface Lauf { n: Stueck; q: AudioBufferSourceNode; g: GainNode; seit: number; von: number; }
let wunsch: Stueck | null = null, lauf: Lauf | null = null, vol = .6, bus: GainNode | null = null, duck: GainNode | null = null, leise: GainNode | null = null, wasser: BiquadFilterNode | null = null;
const puffer = new Map<Stueck, Promise<AudioBuffer>>(), stelle = new Map<Stueck, number>(), dran = new Map<Stueck, number>();

/** Wo das Stück nach t Sekunden steht: erst der Anfang, dann immer wieder die Schleife. */
export function ort(n: Stueck, t: number): number { const s = STUECKE[n]; return t < s.ab + s.lang ? t : s.ab + (t - s.ab) % s.lang; }
/** Nächster Einstieg eines Stücks, in Sekunden ab seinem Anfang. */
export function einstieg(n: Stueck): number {
  const s = STUECKE[n]; if (s.weiter) return stelle.get(n) ?? 0; const i = dran.get(n) ?? 0; dran.set(n, (i + 1) % s.ein.length); return s.ein[i]!;
}
function lade(c: AudioContext, n: Stueck): Promise<AudioBuffer> {
  let p = puffer.get(n); if (!p) { p = nachladen(`musik_${n}.mp3`).then(d => c.decodeAudioData(d)); p.catch(() => puffer.delete(n)); }
  // Entpackte Musik ist groß: höchstens drei Stücke behalten
  puffer.delete(n); puffer.set(n, p); for (const k of puffer.keys()) { if (puffer.size <= 3) break; if (k !== n && k !== lauf?.n) puffer.delete(k); } return p;
}
function stopp(c: AudioContext, aus: number): void {
  if (!lauf) return; const l = lauf, t = c.currentTime; lauf = null; stelle.set(l.n, ort(l.n, l.von + t - l.seit)); l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, aus / 4); l.q.stop(t + aus * 1.6);
}
async function abgleich(): Promise<void> {
  const c = klangkasten(); if (!c) return;
  if (!bus) { bus = c.createGain(); bus.gain.value = vol; duck = c.createGain(); leise = c.createGain(); wasser = c.createBiquadFilter(); wasser.type = 'lowpass'; wasser.Q.value = .5; wasser.frequency.value = 20000; duck.connect(wasser); wasser.connect(leise); leise.connect(bus); bus.connect(c.destination); }
  const n = vol ? wunsch : null; if (n === (lauf?.n ?? null)) return; if (!n) { stopp(c, .8); return; }
  let b: AudioBuffer; try { b = await lade(c, n); } catch (e) { console.warn('Musik fehlt', n, e); return; }
  if ((vol ? wunsch : null) !== n || lauf?.n === n) return;   // inzwischen etwas anderes gewünscht
  const s = STUECKE[n], hart = !s.weiter, von = einstieg(n), t = c.currentTime + .03; stopp(c, hart ? .5 : 1.4);
  const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; q.loop = true; q.loopStart = RAND + s.ab; q.loopEnd = RAND + s.ab + s.lang; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s.g, t + (hart ? .06 : 1)); q.connect(g); g.connect(duck!); q.start(t, RAND + von); lauf = { n, q, g, seit: t, von };
  if (n === 'walzer') setTimeout(() => { void lade(c, naechster).catch(() => {}); }, 1500);   // der nächste Kampf soll ohne Pause beginnen
}
let naechster: Stueck = 'kampf';
/** Welches Stück der nächste Kampf braucht: es wird geladen, sobald der Walzer läuft. */
export function danach(n: Stueck): void { naechster = n; }
/** Lädt ein Stück vor, das bald gebraucht wird, damit es ohne Pause beginnt. */
export function vorladen(n: Stueck): void { const c = klangkasten(); if (c && vol) void lade(c, n).catch(() => {}); }
/** Kurze Klänge zu den Intros der Helden, je Intro-Kennung eine Datei `musik_auftakt_<id>.mp3`. Ihr Schlag liegt bei SCHLAG auf dem harten Schnitt. Wer hier fehlt (Rotkappe, TON), hat ein stummes Intro. */
export const AUFTAKTE = ['prinz', 'russ', 'grab', 'schneid'] as const;
const SCHLAG = 1.05, takte = new Map<string, Promise<AudioBuffer>>();
/** Holt den Klang zu einem Intro. Das Ergebnis startet ihn (die Kurzfassung beginnt gleich mit dem Schlag) und gibt zurück, wie man ihn vorzeitig ausblendet. Die Musik schweigt so lange. */
export async function auftakt(id: string): Promise<((kurz: boolean) => () => void) | null> {
  const c = klangkasten(); if (!c || !vol || !(AUFTAKTE as readonly string[]).includes(id)) return null;
  let p = takte.get(id); if (!p) { p = nachladen(`musik_auftakt_${id}.mp3`).then(d => c.decodeAudioData(d)); p.catch(() => takte.delete(id)); takte.set(id, p); }
  let b: AudioBuffer; try { b = await p; } catch (e) { console.warn('Auftakt fehlt', id, e); return null; }
  return kurz => {
    if (!bus || !leise) return () => {}; const t = c.currentTime, von = RAND + (kurz ? SCHLAG - .02 : 0), ende = t + b.duration - von, q = c.createBufferSource(), g = c.createGain(), still = leise.gain; q.buffer = b; g.gain.value = .9; q.connect(g); g.connect(bus); q.start(t, von);
    still.cancelScheduledValues(t); still.setTargetAtTime(0, t, .08); still.setTargetAtTime(1, Math.max(t + .5, ende - 1.6), .6);
    return () => { const j = c.currentTime; if (j > ende - 1.6) return; g.gain.setTargetAtTime(0, j, .15); q.stop(j + 1); still.cancelScheduledValues(j); still.setTargetAtTime(1, j, .3); };
  };
}
/** Welches Stück jetzt laufen soll. Mehrere Aufrufe im selben Moment: der letzte zählt. */
export function musik(n: Stueck | null): void { wunsch = n; queueMicrotask(() => void abgleich()); }
export function musikLaut(v: number): void { vol = v; const c = klangkasten(); if (c && bus) bus.gain.setTargetAtTime(v, c.currentTime, .05); void abgleich(); }
/** Nach dem ersten Klick aufrufen, vorher lässt der Browser keinen Ton zu. */
export const musikWach = (): void => void abgleich();
/** Für Tests: was läuft gerade und wo. */
export const musikStand = () => ({ wunsch, laeuft: lauf?.n ?? null, stelle: lauf ? ort(lauf.n, lauf.von + (klangkasten()?.currentTime ?? 0) - lauf.seit) : 0, vol, duck: duck?.gain.value ?? 1 });
// Im Stillstand eines schweren Treffers klingt die Musik wie unter Wasser, mit dem Aufbrechen ist sie wieder da
beiStille(s => { const c = klangkasten(); if (!c || !wasser) return; const t = c.currentTime, f = wasser.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(340, t, .012); f.setTargetAtTime(20000, t + s, .09); });
// Treffer drücken die Musik kurz nach unten, damit sie nicht untergehen
lauscher.push(g => { const c = klangkasten(); if (!c || !duck || g < .55) return; const t = c.currentTime, p = duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(.62, t, .02); p.setTargetAtTime(1, t + .16, .22); });
