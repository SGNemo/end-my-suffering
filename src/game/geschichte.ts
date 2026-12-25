/** Erzählt die Geschichte in ganzen Bildern: Anfang, Sieg, Niederlage. Texte und Fahrten stehen in `geschichtstext.ts`.
 *  Jede Seite bleibt stehen, bis jemand klickt. Bewegt werden nur Ausschnitt, Licht, Nebel und Glut, das Bild selbst bleibt unverändert. */
import { BILD } from './assets.ts';
import { glut, nebel, schein, type Ctx } from './intro.ts';
import type { Seite } from './geschichtstext.ts';
import type { UI } from './ui.ts';
const W = 1920, H = 1080, BLENDE = 1.1, FAHRT = 16, sanft = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
interface Blatt { s: Seite; b: HTMLImageElement; t: number; }
export class Geschichte {
  an = false; private g: Ctx; private c: HTMLCanvasElement; private jetzt: Blatt | null = null; private davor: Blatt | null = null; private dunkel = 0; private steht = false;
  constructor(c: HTMLCanvasElement) { this.c = c; this.g = c.getContext('2d')!; }
  /** Zeigt die Seiten nacheinander, „Überspringen“ beendet sie. */
  async erzaehle(ui: UI, seiten: Seite[], ruhig: boolean, los: string, klick: () => void): Promise<void> {
    try { for (const [i, s] of seiten.entries()) {
      await this.blatt(s, 0, ruhig); const letzte = i === seiten.length - 1;
      const k = await ui.choose({ title: '', sub: s.text, cls: 'frei erzaehlt', opts: [{ html: `<span>${letzte ? los : 'Weiter'}</span>`, cls: 'blaettern' }, ...(letzte ? [] : [{ html: 'Überspringen', cls: 'lassen' }])] });
      klick(); if (k) break;
    } } finally { this.weg(); }
  }
  /** Legt ein Bild hinter das, was danach kommt. dunkel: 0..1. */
  async blatt(s: Seite, dunkel: number, ruhig: boolean): Promise<void> {
    const b = new Image(); b.src = BILD[`p_story_${s.bild}`] ?? ''; await b.decode().catch(() => {}); if (!b.naturalWidth) console.warn('Bild der Geschichte fehlt', s.bild);   // der Text steht dann vor Schwarz
    this.davor = ruhig ? null : this.jetzt; this.jetzt = { s, b, t: ruhig ? FAHRT * .5 : 0 }; this.dunkel = dunkel; this.steht = ruhig; this.an = true; this.male(); this.c.hidden = false;
  }
  weg(): void { this.an = false; this.jetzt = this.davor = null; this.c.hidden = true; this.g.clearRect(0, 0, W, H); }
  takt(dt: number): void { if (!this.jetzt || this.steht) return; this.jetzt.t += dt; if (this.davor) { this.davor.t += dt; if (this.jetzt.t > BLENDE) this.davor = null; } this.male(); }
  private male(): void {
    const g = this.g, j = this.jetzt!; g.globalAlpha = 1; g.fillStyle = '#020203'; g.fillRect(0, 0, W, H); if (this.davor) this.seite(this.davor, 1);
    this.seite(j, this.steht ? 1 : sanft(j.t / BLENDE)); if (this.dunkel) { g.fillStyle = `rgba(2,2,5,${this.dunkel})`; g.fillRect(0, 0, W, H); }
  }
  private seite({ s, b, t }: Blatt, k: number): void {
    if (k <= 0) return; const g = this.g, u = sanft(t / FAHRT), [z0, a, z1, e] = s.fahrt, z = z0 + (z1 - z0) * u, halb = (m: number, n: number): number => Math.min(n - n / 2 / z, Math.max(n / 2 / z, m)), mx = halb(a[0] + (e[0] - a[0]) * u, W), my = halb(a[1] + (e[1] - a[1]) * u, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-mx, -my);
    // Das Bild füllt immer die ganze Fläche, auch wenn es nicht genau 16:9 ist
    if (b.naturalWidth) { const f = Math.max(W / b.naturalWidth, H / b.naturalHeight), w = b.naturalWidth * f, h = b.naturalHeight * f; g.globalAlpha = k; g.imageSmoothingQuality = 'high'; g.drawImage(b, (W - w) / 2, (H - h) / 2, w, h); }
    for (const [i, l] of (s.licht ?? []).entries()) schein(g, l.x, l.y, l.r, l.f, k * l.k * (.8 + .14 * Math.sin(t * 1.3 + i) + .06 * Math.sin(t * 3.1 + 2 * i)));
    g.restore(); if (s.nebel) { nebel(g, t, H * .42, H * .62, s.nebel * k, 26); nebel(g, t + 9, H * .66, H * .46, s.nebel * .7 * k, 44); } if (s.glut) glut(g, t * .6, s.glut[0], 4, 31, .7 * k, s.glut[1], s.glut[2]);
  }
}
