/** Der gezeichnete Hieb: ein großer Pinselstrich aus Tusche und Licht, der durch die echte Welt geht. Je Waffe ein anderer Strich.
 *  Die Fläche ist gemalt und steht in Blättern zu 1/24 s, was sie anrichtet (Licht, Funken, Staub) ist echt. */
import { K } from './shaders.ts';
import * as N from './natur.ts';
import type { V3 } from './gl.ts';
import type { Pal, Stage } from './stage.ts';

type P = [number, number];
/** r Halbmesser, flach Höhe zu Breite, von/bis Grad auf dem Bogen (0 vorn, -90 oben), dick Breite des Strichs, rau 0 glatte Klinge bis 1 trockener Besen, tusche Anteil Schwarz, wo der Mittelpunkt liegt (Anteil von r hinter dem Ziel). */
interface Strich { r: number; flach: number; von: number; bis: number; dick: number; rau: number; tusche: number; zurueck: number; spaet: number; dreh: number; }
const STRICHE: Record<string, Strich[]> = {
  // Schwert: dünn, lang, messerscharf, der zweite Strich kommt von der Gegenseite nach
  schwert: [{ r: 390, flach: .46, von: -148, bis: 62, dick: 130, rau: .35, tusche: .55, zurueck: .62, spaet: 0, dreh: 0 }, { r: 300, flach: .34, von: 150, bis: -40, dick: 46, rau: .3, tusche: .1, zurueck: .5, spaet: .045, dreh: -.18 }],
  // Schaufel: ein einziger schwerer Schlag von oben, breit und mit viel Schwarz
  schaufel: [{ r: 400, flach: .95, von: -168, bis: 28, dick: 210, rau: .7, tusche: .85, zurueck: .70, spaet: 0, dreh: .06 }],
  // Besen: trockener Pinsel, fast ein ganzer Kreis um das Ziel
  besen: [{ r: 300, flach: .42, von: -205, bis: 110, dick: 150, rau: 1, tusche: .55, zurueck: .12, spaet: 0, dreh: -.10 }, { r: 210, flach: .40, von: 20, bis: -250, dick: 74, rau: .9, tusche: .2, zurueck: .12, spaet: .05, dreh: -.24 }],
  // Trommelstöcke: zwei kurze, stumpfe Striche, die sich über dem Ziel kreuzen, im Takt nacheinander
  trommel: [{ r: 300, flach: .60, von: -140, bis: 10, dick: 88, rau: .8, tusche: .6, zurueck: .58, spaet: 0, dreh: .10 }, { r: 300, flach: .60, von: 140, bis: -10, dick: 88, rau: .8, tusche: .45, zurueck: .58, spaet: .07, dreh: -.10 }],
  // Axt: ein kurzer, breiter Hieb von oben, dann reißt sie sie im engen Haken wieder heraus
  axt: [{ r: 345, flach: .78, von: -152, bis: 36, dick: 185, rau: .5, tusche: .7, zurueck: .66, spaet: 0, dreh: .04 }, { r: 190, flach: .70, von: 70, bis: -95, dick: 62, rau: .8, tusche: .35, zurueck: .40, spaet: .06, dreh: -.10 }],
  // Schere: zwei gerade, glatte Klingen, die von oben und unten im Ziel zusammenlaufen
  schere: [{ r: 370, flach: .15, von: -150, bis: 4, dick: 120, rau: .10, tusche: .4, zurueck: .18, spaet: 0, dreh: .20 }, { r: 370, flach: .15, von: 150, bis: -4, dick: 120, rau: .10, tusche: .4, zurueck: .18, spaet: 0, dreh: -.20 }],
  // Gefährten: kürzer als jeder Hieb des Helden und trockener, damit er die Hauptfigur bleibt
  beil: [{ r: 225, flach: .92, von: -150, bis: 34, dick: 84, rau: 1, tusche: .95, zurueck: .62, spaet: 0, dreh: 0 }],
  zweihand: [{ r: 250, flach: .50, von: -165, bis: 48, dick: 70, rau: 1, tusche: .9, zurueck: .55, spaet: 0, dreh: 0 }],
  kralle: [{ r: 230, flach: .62, von: -120, bis: 48, dick: 66, rau: .9, tusche: .7, zurueck: .55, spaet: 0, dreh: 0 }],
};
/** Hieb der Gefährten und alles, was keine Heldenwaffe ist */
const KLEIN: Strich[] = [{ r: 230, flach: .62, von: -140, bis: 58, dick: 74, rau: .35, tusche: .3, zurueck: .55, spaet: 0, dreh: 0 }];
const M = 44, G = Math.PI / 180, rnd = (a: number, b: number) => a + (b - a) * Math.random();

/** winkel: Richtung des Hiebs. kraft um 1. waffe null: kleiner Strich. */
export function pinselhieb(st: Stage, x: number, y: number, boden: number, winkel: number, pal: Pal, kraft = 1, waffe: string | null = null, delay = 0): void {
  if (st.tempo >= 4) return; const L = waffe ? STRICHE[waffe] ?? KLEIN : KLEIN, links = Math.cos(winkel) < 0, dreh = links ? Math.PI - winkel : winkel, sx = links ? -1 : 1, schwarz: V3 = [pal[2][0] * .10, pal[2][1] * .10, pal[2][2] * .12];
  for (const s of L) {
    const w = (waffe === 'schaufel' ? .1 : waffe === 'schere' ? .3 : .75) * dreh * sx + s.dreh * sx, c = Math.cos(w), d = Math.sin(w), saat = rnd(0, 50), k = kraft, R = s.r * k, X = x - sx * s.zurueck * R;
    const ort = (g: number, r: number): P => { const u = Math.cos(g * G) * r * sx, v = Math.sin(g * G) * r * s.flach; return [X + u * c - v * d, y + u * d + v * c]; };
    st.run(.46, q => { // zieht in zwei Blättern durch, steht, zerfasert dann von hinten
      const b = Math.floor(q * 24) / 24, da = Math.min(1, (b + .5 / 24) / .07), weg = Math.max(0, (b - .15) / .29), kopf = s.von + (s.bis - s.von) * da ** .7, Q: [P, P][] = [];
      for (let i = 0; i <= M; i++) { const u = i / M, g = s.von + (kopf - s.von) * u, dick = s.dick * k * (.10 + .90 * Math.sin(Math.PI * Math.min(1, u * .62 + .08)) ** 1.2) * (u > .9 ? Math.sqrt(Math.max(0, (1 - u) / .1)) * .9 + .1 : 1), e = R * (1 + .05 * weg); Q.push([ort(g, e - dick), ort(g, e + dick * .10)]); }
      const al = st.calm ? .6 : 1; st.r.front.band(K.HIEB, Q, [saat, weg, s.rau, s.tusche], pal[0], pal[1], schwarz, al); st.r.add.band(K.HIEB, Q, [saat, weg, s.rau, -1], pal[0], pal[1], pal[2], (b < .05 ? 1.3 : .5) * al * (1 - weg));
      const h = ort(kopf, R); if (q < .1) st.r.lights.push({ x: h[0], y: h[1], r: 620 * k, s: 1.1 * al, c: pal[1] });
    }, delay + s.spaet);
    // Was der Strich mitreißt: Funken laufen an seiner Außenkante entlang davon, wo er den Boden streift, bleibt Staub stehen
    if (!st.calm) for (let i = 1; i < 7; i++) { const g = s.von + (s.bis - s.von) * i / 7, a = ort(g, R), t = ort(g + Math.sign(s.bis - s.von) * 4, R), an = Math.atan2(t[1] - a[1], t[0] - a[0]); N.funken(st, a[0], a[1], (waffe ? 7 : 3) * k, { pal, tempo: [180, 1100], winkel: [an - .28, an + .28], leben: [.18, .75], boden: boden + 30, w: 2.4, delay: delay + s.spaet + .07 * i / 7 });
      if (waffe && a[1] > boden - 70) N.staub(st, a[0], boden + 8, { r: 120 * k, al: .6, dur: .9, n: 1, delay: delay + s.spaet + .07 * i / 7 }); }
  }
}
