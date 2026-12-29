/** Fotorealistische Gegner: echte 3D-Figuren, vorgerechnet mit `tools/art/gegner/`. Je Bild Farbe, drei Lichtanteile und der Weg jedes Punkts bis zum nächsten Bild,
 *  der Zeichner (`FS_GEG`) schiebt damit zwischen zwei Bildern weiter: Die Bewegung fließt, ohne dass Bilder ineinander blenden. */
import daten from '../../assets/gegner.json' with { type: 'json' };
import { EINSCHLAG, FALL, RUNDE, type Clip } from './figures.ts';
type Kasten = [x: number, y: number, w: number, h: number, ax: number, ay: number, /** Ort seines eigenen Lichts gegen den Fuß, in Spielbildpunkten. */ lx?: number, ly?: number];
export interface GegAtlas { w: number; h: number; /** Bildpunkte je Spielbildpunkt. */ a: number; /** Größter Weg in Bildpunkten. */ v: number; zu: Record<string, number>; /** Stellen der Bilder im Ablauf, 0 bis 1: eng um den Hieb. Fehlt sie, liegen sie gleich weit auseinander. */ zeit?: Record<string, number[]>; /** Nach diesen Bildern geht es so schnell weiter (Waffe im Hieb), dass Schieben verschmiert: dort springt das Bild. */ eilig?: string[]; f: Record<string, Kasten> }
export const GEGNER = daten as unknown as Record<string, GegAtlas>;
/** Atlas zu einem Sprite: `ratte0` bis `ratte2` teilen sich `ratte`. */
export const gegnerName = (s: string): string => GEGNER[s] ? s : s.replace(/\d$/, '');
/** Bild a, nächstes Bild b, q dazwischen. */
export interface GegBild { n: string; a: string; b: string; q: number; /** Wie viele Bilder weit die Blende offen steht: Schnelles verwischt wie auf einem Foto. */ schu?: number; /** Wie stark leuchtet, was an ihm selbst glüht, 1 = wie gerechnet. */ glut?: number }
/** Eine Bewegung außer der Reihe: `reihe` von Bildern, `u` sagt je Zeit (0 bis 1), welche Stelle. `fest`: Kein Treffer unterbricht sie. */
export interface Film { reihe: string; t0: number; dur: number; u: (p: number) => number; fest?: boolean }
export const TODZEIT = FALL * 2;
/** Ruhe in Sekunden je Schleife, wenn sie von `RUNDE` abweicht: Echte Figuren atmen langsamer als gezeichnete. */
const RUHIG: Record<string, number> = { ratte: 3.4 };
export const ruheZeit = (sprite: string): number => RUHIG[gegnerName(sprite).replace(/\d$/, '')] ?? (RUNDE[sprite] ?? 1.7) * 1.6;
/** Welches Bild des Angriffs im Flug steht: Tiere strecken sich, wer eine Waffe trägt, bleibt geduckt. */
const SPRUNG: Record<string, number> = { ratte: .46, pfeifratte: .46, moorkroete: .47, gummi: .46, apfel: .46, wachhund: .47, spindelspinne: .47 };
/** Figuren, die selbst Licht geben. */
export const LAMPE: Record<string, { r: number; s: number; c: [number, number, number] }> = { kerze: { r: 210, s: .24, c: [1, .50, .20] }, waechter: { r: 220, s: .26, c: [.22, .95, .50] }, koehler: { r: 210, s: .22, c: [1, .40, .10] } };
export function gegnerLampe(b: GegBild): [number, number] | null { const G = GEGNER[b.n]!, A = G.f[b.a]!, B = G.f[b.b]!; return A[6] === undefined || B[6] === undefined ? null : [A[6] + (B[6] - A[6]) * b.q, A[7]! + (B[7]! - A[7]!) * b.q]; }
const stelle = (Z: number[] | undefined, u: number, N: number): number => { if (!Z) return u * (N - 1); let i = 0; while (i < N - 2 && u > Z[i + 1]!) i++; return i + (u - Z[i]!) / (Z[i + 1]! - Z[i]!); };
/** Ruhe, Angriff, Treffer, Gang … und die Stelle darin, um Sprünge von Bewegung zu unterscheiden. */
export const wo = (b: GegBild): [string, number] => [b.a[0]!, +b.a.slice(1) + b.q];
/** Von der Tinte befallen (`tinte.ts`): Der gezeichnete Teil ihres Körpers behält im Dunkeln einen Rest Helligkeit, nie so viel wie der Held. */
export const BEFALLEN: ReadonlySet<string> = new Set(['torfmann', 'tintenhirsch', 'galgenrabe', 'alraune', 'weidenkerl', 'herold', 'zofe', 'henker', 'hofgans', 'lehnstuhl', 'leibjaeger', 'leermantel', 'mundschenk', 'schreiber', 'pfaender', 'siegelkaefer', 'leierkastenmann', 'schuldtruhe', 'waeger', 'wachsmann', 'aktenmotte', 'riese', 'scheuche', 'ritter', 'kerze', 'lebmann', 'waechter', 'koch', 'kuechenjunge']), PAPIER = .34;
/** So lange blendet eine Haltung in die nächste, in Sekunden. Der Treffer sitzt sofort. */
export const BLENDE: Record<string, number> = { a: .045, g: .10, r: .16, h: .22, t: .035, d: .04, s: .14 };
export function gegnerBild(sprite: string, t: number, phase: number, clip: Clip | null, dead: number, sprung?: number, /** Wo im Doppelschritt, eine ganze Zahl je Runde. */ gang?: number, film?: Film | null): GegBild | null {
  const n = gegnerName(sprite), G = GEGNER[n]; if (!G) return null;
  const reihe = (z: string, u: number): GegBild => { const N = G.zu[z]!, x = stelle(G.zeit?.[z], Math.max(0, Math.min(1, u)), N), i = Math.min(N - 2, Math.floor(x)); return { n, a: z + i, b: z + (i + 1), q: G.eilig?.includes(z + i) ? Math.round(x - i) : x - i }; };
  if (dead && !(film?.fest && t < film.t0 + film.dur)) return reihe('d', (t - dead) / TODZEIT);
  if (film?.reihe === 's' && G.zu.s && !clip && t < film.t0 + film.dur) { const N = G.zu.s, x = film.u((t - film.t0) / film.dur) * N, i = Math.floor(x) % N; return { n, a: 's' + i, b: 's' + (i + 1) % N, q: x - Math.floor(x) }; }   // Scharren läuft im Kreis
  if (film && G.zu[film.reihe] && t < film.t0 + film.dur && (film.fest || !clip)) return reihe(film.reihe, film.u(Math.max(0, (t - film.t0) / film.dur)));
  if (gang !== undefined && G.zu.g) { const N = G.zu.g, x = (gang % 1 + 1) % 1 * N, i = Math.floor(x) % N; return { n, a: 'g' + i, b: 'g' + (i + 1) % N, q: x - Math.floor(x) }; }
  if (sprung !== undefined) { const h = SPRUNG[n] ?? .28, f = (sprung - .2) / .62; return reihe('a', sprung < .2 ? sprung * 1.2 : f < 1 ? .24 + (h - .24) * Math.sin(Math.PI * f) : .24 * (1 - sprung) / .18); }   // Sätze zurück nach Hause: ducken, fliegen, abfedern
  if (clip) {
    const q = t - clip.t0;
    if (clip.n === 't') { /* der Schlag steht kurz in ihm, dann richtet er sich auf */ if (q < clip.hit + clip.back) return reihe('t', Math.max(0, q - .07) / (clip.hit + clip.back - .07)); }
    else if (q < clip.hit + clip.hold + clip.back) return reihe('a', q < clip.hit ? EINSCHLAG * q / clip.hit : q < clip.hit + clip.hold ? EINSCHLAG + .06 * (q - clip.hit) / Math.max(.01, clip.hold) : EINSCHLAG + .06 + (.94 - EINSCHLAG) * (q - clip.hit - clip.hold) / clip.back);
  }
  // Zwei Ruhen im Wechsel (Ratte: aufrecht, dann schnüffelnd am Boden), je Figur versetzt, damit gleiche Gegner nie gleich dastehen. Beide fangen gleich an
  if (G.zu.h) { const R = ruheZeit(sprite), H = 5.2, W = 2 * R + H, u = ((t / R + phase) * R % W + W) % W; if (u >= 2 * R) { const N = G.zu.h, x = (u - 2 * R) / H * N, i = Math.min(N - 1, Math.floor(x)); return { n, a: 'h' + i, b: i + 1 < N ? 'h' + (i + 1) : 'r0', q: x - i }; } phase = u / R; t = 0; }
  const N = G.zu.r!, T = ruheZeit(sprite), x = ((t / T + phase) % 1 + 1) % 1 * N, i = Math.floor(x) % N; return { n, a: 'r' + i, b: 'r' + (i + 1) % N, q: x - Math.floor(x) };
}
