/** Der gewählte Held groß in Shop und Ereignissen (und ihm gegenüber die Zahnfee als Händlerin, Einträge mit `gegen`): steht links im selben Bild wie der Ort und läuft nach rechts und unten weich ins Dunkel.
 *  Sein Bild bleibt unverändert, darüber liegen unsere leuchtenden Augen (sie folgen der Maus), Flammen, Glut und das Licht des Orts.
 *  Neuer Held: Eintrag in GROSS mit Bild, Lage und Augen. Fehlt er dort, bleibt die linke Seite dunkel. */
import { BILD } from './assets.ts';
import { AugenImBild, flammen } from './augen_im_bild.ts';
import type { AugeImBild, Flamme } from './augen_im_bild.ts';
import type { Augenart } from './auge.ts';
import { ART_GRAB } from './graeber3d.ts';
import { glut, ladeBild, lage, male } from './intro.ts';
import type { Ctx, Lage } from './intro.ts';
import { AUGEN as AUGEN_GRAB } from './intro_grab.ts';
import { ART_RUSS, AUGEN as AUGEN_RUSS } from './intro_russ.ts';
import { PRINZ_AUGEN } from './intro_prinz.ts';
import { ZAHNFEE_AUGEN } from './zahnfee.ts';
type RGB = readonly [number, number, number];
/** Fläche #gross in index.html. */ const B = 900, H = 1080;
export interface Grossbild { /** Bild in assets, ohne Endung. */ bild: string; lage: Lage; augen: AugeImBild[]; art: Augenart; licht?: RGB; kern?: RGB; flammen: Flamme[]; /** Stärke der fliegenden Glut. */ glut: number; /** Steht rechts auf der Bühne (Fläche #gegen): beide Seiten laufen weich aus. */ gegen?: boolean; /** Lichtfäden an den Augen, 0 bis 1. */ faeden?: number; /** Wie stark die Augen leuchten, ohne Angabe 1. */ glanz?: number; }
export const GROSS: Record<string, Grossbild> = {
  prinz: { bild: 'p_gross_prinz', lage: lage(0, 0, -70, -20, 1.08), art: PRINZ_AUGEN, glut: .8, flammen: [[102, 152, 26, 74], [186, 130, 18, 24], [602, 70, 24, 70], [641, 136, 20, 62]],
    augen: [{ x: 262.7, y: 473.1, R: 16.5, s: -1, m: [[245.25, 471.875], [258.75, 466], [270, 464.75], [277.5, 467.25], [279.5, 474], [259.375, 486]] }, { x: 416.9, y: 410.7, R: 17.2, s: 1, m: [[398.75, 411], [412.5, 404.25], [433.125, 399.25], [434.375, 414.5], [407.5, 424.5]] }] },
  grab: { bild: 'p_intro_grab_nah', lage: lage(0, 0, -60, -40, 1.02), art: ART_GRAB, licht: [30, 130, 255], kern: [150, 225, 255], glut: 0, flammen: [], augen: AUGEN_GRAB.map(a => ({ ...a, m: a.m.map(([x, y]): [number, number] => [x, y]) })) },
  russ: { bild: 'p_intro_russ_nah', lage: lage(0, 0, -50, -10, 1.02), art: ART_RUSS, licht: [160, 80, 255], kern: [235, 190, 255], glut: 0, flammen: [], augen: AUGEN_RUSS },
  zahnfee: { bild: 'p_gross_zahnfee', gegen: true, faeden: 0, glanz: .3, lage: lage(400, 0, 470, -10, .92), art: ZAHNFEE_AUGEN, licht: [255, 60, 190], kern: [255, 190, 240], glut: 0, flammen: [],
    augen: [{ x: 315.3, y: 353, R: 20.5, s: -1, m: [[294.6, 354], [300.5, 350.5], [317.1, 347.5], [334.3, 349.3], [336, 354.6], [333.7, 364], [324.2, 371.2], [314.7, 373], [305.3, 370.6], [297, 362.9]] }, { x: 465.9, y: 314.5, R: 20.5, s: 1, m: [[444.5, 318.2], [448.7, 314.6], [465.3, 308.7], [485.4, 306.3], [487.2, 311], [486, 321.7], [479.5, 330.6], [466.4, 334.7], [454.6, 332.4], [446.3, 325.9]] }] },
};
const verlauf = (g: Ctx, x0: number, y0: number, x1: number, y1: number, stufen: [number, number][], f = '0,0,0'): CanvasGradient => { const v = g.createLinearGradient(x0, y0, x1, y1); for (const [o, a] of stufen) v.addColorStop(o, `rgba(${f},${a})`); return v; };
export class HeldGross {
  private c: HTMLCanvasElement; private maler: ((t: number) => void) | null = null; private nr = 0; private ziel: [number, number] = [.6, .2]; private blick: [number, number] = [0, 0]; private glanz = 0; private auf = 0; private zuletzt = 0;
  constructor(c: HTMLCanvasElement) { this.c = c; addEventListener('pointermove', e => { this.ziel = [Math.max(-1, Math.min(1, e.clientX / innerWidth * 2.4 - .7)), Math.max(-1, Math.min(1, e.clientY / innerHeight * 2 - .8))]; }); }
  /** Zeigt den Helden, farbe ist das Licht des Orts. Danach zeichnet tick() weiter, bis weg() kommt. */
  async zeige(id: string, farbe: RGB, ruhig = false): Promise<void> {
    const G = GROSS[id], nr = ++this.nr; if (!G) return; const b = await ladeBild(BILD[G.bild]!); if (nr !== this.nr) return;
    const g = this.c.getContext('2d')!, A = new AugenImBild(G.art, G.licht, G.kern), F = flammen(b, G.flammen), f = farbe.join(','), L = G.lage, R = L.x + b.width * L.s; // rechter Rand seines Bilds
    // Alles, was sich nicht bewegt, wird einmal gerechnet: Rand und Licht des Orts
    const rechts = G.gegen ? verlauf(g, L.x, 0, R, 0, [[0, 0], [.10, .45], [.20, 1], [.84, 1], [.93, .5], [1, 0]]) : verlauf(g, R - 330, 0, R, 0, [[0, 1], [.5, .72], [1, 0]]), unten = verlauf(g, 0, 0, 0, H, [[0, 1], [.60, 1], [.86, .5], [1, .22]]), licht = g.createRadialGradient(720, 420, 40, 720, 420, 560); licht.addColorStop(0, `rgba(${f},.42)`); licht.addColorStop(1, `rgba(${f},0)`);
    this.zuletzt = 0; this.glanz = ruhig ? 1 : 0; this.auf = 0; this.blick = ruhig ? [0, 0] : [-.3, .3];
    this.maler = t => { const dt = Math.max(0, Math.min(.1, t - this.zuletzt)); this.zuletzt = t; if (!ruhig) { const w = 1 - Math.exp(-dt * 7); this.blick[0] += (this.ziel[0] - this.blick[0]) * w; this.blick[1] += (this.ziel[1] - this.blick[1]) * w; this.glanz = Math.min(1, this.glanz + dt * 1.6); this.auf = Math.max(0, this.auf - dt * 1.5); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, B, H); male(g, b, L); F(g, L, t, .9);
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = licht; g.fillRect(0, 0, B, H); g.globalCompositeOperation = 'source-over'; A.male(g, L, G.augen, t, this.glanz * (G.faeden ?? 1), this.blick, this.glanz * (G.glanz ?? 1) * (1 + .7 * this.auf)); if (G.glut) glut(g, t * .7, 34, 5, 41, G.glut);
      g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = rechts; g.fillRect(0, 0, B, H); g.fillStyle = unten; g.fillRect(0, 0, B, H); g.globalCompositeOperation = 'source-over'; };
    this.maler(0); this.c.hidden = false;
  }
  /** Die Augen leuchten kurz auf, etwa wenn eine Wahl fällt. */
  leuchte(): void { this.auf = 1; }
  tick(t: number): void { this.maler?.(t); }
  get an(): boolean { return !!this.maler; }
  weg(): void { this.nr++; this.maler = null; this.c.hidden = true; }
}
