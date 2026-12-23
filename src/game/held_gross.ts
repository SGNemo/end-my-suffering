/** Der gewählte Held groß neben Shop und Ereignissen: ein schräges Bildfeld am linken Rand mit seinem eigenen Bild, seinen leuchtenden Augen und dem Licht des Orts.
 *  Neuer Held: Bild als assets/p_gross_<id>.webp und ein Eintrag in GROSS. Fehlt er dort, bleibt das Feld weg. */
import { BILD } from './assets.ts';
import { AugenImBild, flammen } from './augen_im_bild.ts';
import type { AugeImBild, Flamme } from './augen_im_bild.ts';
import type { Augenart } from './auge.ts';
import { glut, ladeBild, lage, male } from './intro.ts';
import type { Ctx, Lage } from './intro.ts';
import { PRINZ_AUGEN } from './intro_prinz.ts';
type RGB = readonly [number, number, number];
export const FELD_B = 520, FELD_H = 1080; /** Rechte Kante des Felds oben und unten. */ const OBEN = 468, UNTEN = 372;
export interface Grossbild { /** Ausschnitt im Feld. */ lage: Lage; augen: AugeImBild[]; art: Augenart; licht?: RGB; kern?: RGB; flammen: Flamme[]; }
export const GROSS: Record<string, Grossbild> = {
  prinz: { lage: lage(340, 0, 212, -4, .92), art: PRINZ_AUGEN, flammen: [[102, 152, 26, 74], [186, 130, 18, 24], [602, 70, 24, 70], [641, 136, 20, 62]],
    augen: [{ x: 262.7, y: 473.1, R: 16.5, s: -1, m: [[245.25, 471.875], [258.75, 466], [270, 464.75], [277.5, 467.25], [279.5, 474], [259.375, 486]] }, { x: 416.9, y: 410.7, R: 17.2, s: 1, m: [[398.75, 411], [412.5, 404.25], [433.125, 399.25], [434.375, 414.5], [407.5, 424.5]] }] },
};
export class HeldGross {
  private c: HTMLCanvasElement; private maler: ((t: number) => void) | null = null; private nr = 0;
  constructor(c: HTMLCanvasElement) { this.c = c; }
  /** Zeigt den Helden, farbe ist das Licht des Orts. Danach zeichnet tick() weiter, bis weg() kommt. */
  async zeige(id: string, farbe: RGB): Promise<void> {
    const G = GROSS[id], nr = ++this.nr; if (!G) return; const b = await ladeBild(BILD['p_gross_' + id]!); if (nr !== this.nr) return; const g = this.c.getContext('2d')!, A = new AugenImBild(G.art, G.licht, G.kern), F = flammen(b, G.flammen), f = farbe.join(',');
    const kante = (o: Ctx, x: number) => { o.beginPath(); o.moveTo(OBEN + x, -20); o.lineTo(UNTEN + x, FELD_H + 20); };
    this.maler = t => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, FELD_B, FELD_H); g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(OBEN, 0); g.lineTo(UNTEN, FELD_H); g.lineTo(0, FELD_H); g.clip(); const L = G.lage; male(g, b, L); F(g, L, t, .9); A.male(g, L, G.augen, t, .8); glut(g, t * .7, 40, 5, 41, .8);
      // Licht des Orts fällt von rechts auf ihn, unten läuft das Bild ins Dunkel
      const v = g.createLinearGradient(OBEN, 0, OBEN - 330, 60); v.addColorStop(0, `rgba(${f},.34)`); v.addColorStop(1, `rgba(${f},0)`); g.globalCompositeOperation = 'screen'; g.fillStyle = v; g.fillRect(0, 0, FELD_B, FELD_H); g.globalCompositeOperation = 'source-over'; const u = g.createLinearGradient(0, FELD_H * .6, 0, FELD_H); u.addColorStop(0, 'rgba(4,3,10,0)'); u.addColorStop(1, 'rgba(4,3,10,.85)'); g.fillStyle = u; g.fillRect(0, 0, FELD_B, FELD_H); g.restore();
      g.save(); g.lineCap = 'round'; g.shadowColor = `rgb(${f})`; g.shadowBlur = 26; g.strokeStyle = `rgba(${f},.9)`; g.lineWidth = 5; kante(g, 0); g.stroke(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.stroke(); g.restore(); };
    this.maler(0); this.c.hidden = false;
  }
  tick(t: number): void { this.maler?.(t); }
  get an(): boolean { return !!this.maler; }
  weg(): void { this.nr++; this.maler = null; this.c.hidden = true; }
}
