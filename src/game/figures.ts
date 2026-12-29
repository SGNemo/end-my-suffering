/** Bewegungen der Gegner und Truppen: waehlt zu jeder Zeit das passende gezeichnete Bild. */
/** r Ruhe, a Angriff, t Treffer, d Tod. */
export interface Clip { n: 'a' | 't'; t0: number; hit: number; back: number; hold: number; }
const RUHE = 10, TOD = 6;
export const AT = [.12, .24, .36, .47, .6, .73, .87], EINSCHLAG = .6;
/** So lange faellt eine Figur, bevor sie zu Glut zerfaellt. */
export const FALL = .42, ZERFALL = .62;
export const RUNDE: Record<string, number> = { riese: 3.6, gloeckner: 2.6, wolfG: 1.9, moorkroete: 2.2, kroete: 2.4, scheuche: 3.0, knecht: 2.0, egel: 1.5, priesterin: 2.2, irrlicht: 1.6, irrlichtG: 1.7, koenigin: 3.0, ritter: 3.6, kerze: 3.2, apfel: 1.2, pfeifratte: 1.1, waechter: 4.2, musikanten: 2.4, lebmann: 3.0, gummi: 1.8, nussknacker: 2.2, kuechenjunge: 4.0, wachhund: 3.4, koch: 4.4, roggenmuhme: 2.8, spindelspinne: 2.3, butzemann: 3.0, koehler: 3.2, herold: 3.4, zofe: 3.1, henker: 3.8, hofgans: 1.9, lehnstuhl: 3.6, leibjaeger: 3.4, leermantel: 3.0, mundschenk: 3.2, schreiber: 3.0, pfaender: 3.6, siegelkaefer: 1.8, leierkastenmann: 3.0, schuldtruhe: 3.4, waeger: 4.0, wachsmann: 3.8, aktenmotte: 1.6, torfmann: 3.6, tintenhirsch: 2.9, galgenrabe: 1.8, alraune: 2.0, weidenkerl: 4.2 };
export function frameOf(sprite: string, t: number, phase: number, clip: Clip | null, dead: number): string {
  if (dead) return `${sprite}_d${Math.min(TOD - 1, Math.floor((t - dead) / FALL * TOD))}`;
  if (clip) {
    const q = t - clip.t0;
    if (clip.n === 't') { if (q < clip.hit) return `${sprite}_t0`; if (q < clip.hit + clip.back) return `${sprite}_t1`; }
    else if (q < clip.hit + clip.hold + clip.back) {
      const u = q < clip.hit ? EINSCHLAG * q / clip.hit : q < clip.hit + clip.hold ? EINSCHLAG : EINSCHLAG + (1 - EINSCHLAG) * (q - clip.hit - clip.hold) / clip.back;
      let i = -1; while (i + 1 < AT.length && AT[i + 1]! - .055 <= u) i++; if (i >= 0) return `${sprite}_a${i}`;
    }
  }
  const T = RUNDE[sprite] ?? 1.3; return `${sprite}_r${Math.floor(((t + phase * T) / T % 1 + 1) % 1 * RUHE)}`;
}
export const clipOver = (c: Clip, t: number): boolean => t - c.t0 >= c.hit + c.hold + c.back;
