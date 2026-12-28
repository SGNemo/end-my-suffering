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
import { ART_TROMM, AUGEN as AUGEN_TROMM } from './intro_tromm.ts';
import { ART_ROT, AUGEN as AUGEN_ROT } from './intro_rot.ts';
import { ART_SCHNEID, AUGEN as AUGEN_SCHNEID } from './intro_schneid.ts';
import { AUGEN as AUGEN_PRINZ, FLAMMEN_NAH, PRINZ_AUGEN } from './intro_prinz.ts';
import { ZAHNFEE_AUGEN } from './zahnfee.ts';
type RGB = readonly [number, number, number]; const TAU = Math.PI * 2;
/** Fläche #gross in index.html. */ const B = 900, H = 1080;
export interface Grossbild { /** Bild in assets, ohne Endung. */ bild: string; lage: Lage; augen: AugeImBild[]; art: Augenart; licht?: RGB; kern?: RGB; flammen: Flamme[]; /** Stärke der fliegenden Glut. */ glut: number; /** Steht rechts auf der Bühne (Fläche #gegen): beide Seiten laufen weich aus. */ gegen?: boolean; /** Das Bild ist freigestellt: Licht fällt nur auf die Figur. */ frei?: boolean; /** Lichtfäden an den Augen, 0 bis 1. */ faeden?: number; /** Wie stark die Augen leuchten, ohne Angabe 1. */ glanz?: number; }
const rund = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 12 }, (_, i) => [x + r * Math.cos(i * TAU / 12), y + r * Math.sin(i * TAU / 12)]);
/** Die Zahnfee hinter der Theke, freigestellt ohne ihre Flügel (`tools/art/posen/haendlerin.py`). Drei Gesichter in genau derselben Haltung: Im Shop lächelt sie nur, 2 und 3 gehören zu `erwachen()` in main.ts. */
const FEE = { gegen: true, frei: true, faeden: 0, lage: lage(384, 424, 465, 300, 1.1), art: ZAHNFEE_AUGEN, licht: [255, 60, 190], kern: [255, 190, 240], glut: 0, flammen: [] } satisfies Partial<Grossbild>;
export const GROSS: Record<string, Grossbild> = {
  prinz: { bild: 'p_intro_prinz_nah', lage: lage(579, 700, 400, 545, .96), art: PRINZ_AUGEN, glut: .8, flammen: [...FLAMMEN_NAH], augen: AUGEN_PRINZ },
  grab: { bild: 'p_intro_grab_nah', lage: lage(0, 0, -60, -40, 1.02), art: ART_GRAB, licht: [30, 130, 255], kern: [150, 225, 255], glut: 0, flammen: [], augen: AUGEN_GRAB.map(a => ({ ...a, m: a.m.map(([x, y]): [number, number] => [x, y]) })) },
  russ: { bild: 'p_intro_russ_nah', lage: lage(0, 0, -50, -10, 1.02), art: ART_RUSS, licht: [160, 80, 255], kern: [235, 190, 255], glut: 0, flammen: [], augen: AUGEN_RUSS },
  schneid: { bild: 'p_intro_schneid_nah', lage: lage(0, 0, -50, -70, 1.02), art: ART_SCHNEID, licht: [255, 50, 60], kern: [255, 190, 180], glut: 0, flammen: [], augen: AUGEN_SCHNEID.map(a => ({ ...a, m: a.m.map(([x, y]): [number, number] => [x, y]) })) },
  tromm: { bild: 'p_intro_tromm_nah', lage: lage(0, 0, -30, 20, 1.02), art: ART_TROMM, licht: [255, 190, 40], kern: [255, 236, 160], glut: .4, flammen: [], augen: AUGEN_TROMM.map(a => ({ ...a, m: a.m.map(([x, y]): [number, number] => [x, y]) })) },
  rot: { bild: 'p_intro_rot_nah', lage: lage(0, 0, -20, -30, 1.02), art: ART_ROT, licht: [255, 80, 20], kern: [255, 200, 130], glut: .4, flammen: [], augen: AUGEN_ROT.map(a => ({ ...a, m: a.m.map(([x, y]): [number, number] => [x, y]) })) },
  zahnfee: { ...FEE, bild: 'p_gross_zahnfee', glanz: .3, augen: [{ x: 321.5, y: 423, R: 17.5, s: -1, m: [[304, 414], [312, 412.5], [322, 412], [332, 415], [338, 420], [337, 432], [330, 439], [318, 441], [308, 436], [303, 425]] }, { x: 446, y: 424, R: 17.5, s: 1, m: [[431, 421], [437, 416], [446, 413], [456, 412.5], [462, 415], [463, 425], [459, 435], [450, 441], [440, 440], [432, 433]] }] },
  zahnfee2: { ...FEE, bild: 'p_gross_zahnfee_2', glanz: .55, augen: [{ x: 321.5, y: 423, R: 17, s: -1, m: [[306, 420], [322, 420], [331, 422], [337, 425.5], [333, 433], [322, 437], [312, 434], [307, 427]] }, { x: 446.5, y: 422, R: 17, s: 1, m: [[432, 425.5], [440, 421.5], [447, 420], [462, 419.5], [460, 428], [454, 434], [446, 437], [437, 433]] }] },
  zahnfee3: { ...FEE, bild: 'p_gross_zahnfee_3', glanz: 1.1, augen: [{ x: 323, y: 427, R: 14, s: -1, m: rund(323, 427, 13) }, { x: 445.5, y: 427, R: 14, s: 1, m: rund(445.5, 427, 13) }] },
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
    const rechts = G.gegen ? verlauf(g, L.x, 0, R, 0, [[0, 0], [.10, .45], [.20, 1], [.84, 1], [.93, .5], [1, 0]]) : verlauf(g, R - 330, 0, R, 0, [[0, 1], [.5, .72], [1, 0]]), unten = verlauf(g, 0, 0, 0, H, [[0, 1], [.74, 1], [.9, .5], [1, .22]]), licht = g.createRadialGradient(720, 420, 40, 720, 420, 560); licht.addColorStop(0, `rgba(${f},.42)`); licht.addColorStop(1, `rgba(${f},0)`);
    this.zuletzt = 0; this.glanz = ruhig ? 1 : 0; this.auf = 0; this.blick = ruhig ? [0, 0] : [-.3, .3];
    this.maler = t => { const dt = Math.max(0, Math.min(.1, t - this.zuletzt)); this.zuletzt = t; if (!ruhig) { const w = 1 - Math.exp(-dt * 7); this.blick[0] += (this.ziel[0] - this.blick[0]) * w; this.blick[1] += (this.ziel[1] - this.blick[1]) * w; this.glanz = Math.min(1, this.glanz + dt * 1.6); this.auf = Math.max(0, this.auf - dt * 1.5); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, B, H); male(g, b, L); F(g, L, t, .9);
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = licht; g.fillRect(0, 0, B, H); if (G.frei) { g.globalCompositeOperation = 'destination-in'; male(g, b, L); } g.globalCompositeOperation = 'source-over'; A.male(g, L, G.augen, t, this.glanz * (G.faeden ?? 1), this.blick, this.glanz * (G.glanz ?? 1) * (1 + .7 * this.auf)); if (G.glut) glut(g, t * .7, 34, 5, 41, G.glut);
      g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = rechts; g.fillRect(0, 0, B, H); g.fillStyle = unten; g.fillRect(0, 0, B, H); g.globalCompositeOperation = 'source-over'; };
    this.maler(0); this.c.hidden = false;
  }
  /** Die Augen leuchten kurz auf, etwa wenn eine Wahl fällt. */
  leuchte(): void { this.auf = 1; }
  tick(t: number): void { this.maler?.(t); }
  get an(): boolean { return !!this.maler; }
  weg(): void { this.nr++; this.maler = null; this.c.hidden = true; }
}
