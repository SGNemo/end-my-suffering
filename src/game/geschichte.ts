/** Erzählt die Geschichte in ganzen Bildern: Anfang, Sieg, Niederlage. Texte und Fahrten stehen in `geschichtstext.ts`.
 *  Jede Seite bleibt stehen, bis jemand klickt. Bewegt werden nur Ausschnitt, Licht, Nebel und Glut, das Bild selbst bleibt unverändert. */
import { BILD } from './assets.ts';
import { sfx } from './audio.ts';
import { glut, nebel, schein, type Ctx } from './intro.ts';
import { RUECKWAERTS, type Seite } from './geschichtstext.ts';
import type { UI } from './ui.ts';
const W = 1920, H = 1080, BLENDE = 1.1, FAHRT = 16, SPULEN = 3.1, sanft = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
interface Blatt { s: Seite; b: HTMLImageElement; dann?: HTMLImageElement; t: number; }
export class Geschichte {
  an = false; private g: Ctx; private c: HTMLCanvasElement; private jetzt: Blatt | null = null; private davor: Blatt | null = null; private dunkel = 0; private steht = false;
  private spult: { b: HTMLImageElement[]; t: number; fertig: () => void } | null = null;
  constructor(c: HTMLCanvasElement) { this.c = c; this.g = c.getContext('2d')!; }
  /** Zeigt die Seiten nacheinander, „Überspringen“ beendet sie. */
  async erzaehle(ui: UI, seiten: Seite[], ruhig: boolean, los: string, klick: () => void): Promise<void> {
    try { for (const [i, s] of seiten.entries()) {
      if (s.zurueck) await this.zurueck(ruhig); await this.blatt(s, 0, ruhig); const letzte = i === seiten.length - 1;
      const k = await ui.choose({ title: '', sub: s.text, cls: 'frei erzaehlt', opts: [{ html: `<span>${letzte ? los : 'Weiter'}</span>`, cls: 'blaettern' }, ...(letzte ? [] : [{ html: 'Überspringen', cls: 'lassen' }])] });
      klick(); if (k) break;
    } } finally { this.weg(); }
  }
  /** Titel eines Akts. Beim ersten Mal steht er mit seinem Text, bis jemand klickt, später zieht er nach einem Moment von selbst vorbei. */
  async akt(ui: UI, nr: string, name: string, s: Seite, kurz: boolean, ruhig: boolean, klick: () => void): Promise<void> {
    let uhr = 0; try { await this.blatt(s, 0, ruhig); const w = ui.choose({ title: `<small>${nr}</small>${name}`, sub: kurz ? '' : s.text, cls: `frei erzaehlt akttitel ${kurz ? 'kurz' : ''}`, opts: [{ html: kurz ? '' : '<span>Weiter</span>', cls: 'blaettern' }] });
      if (kurz) uhr = window.setTimeout(() => document.querySelector<HTMLElement>('.akttitel:not(.weg) .blaettern')?.click(), 2600); await w; if (!kurz) klick(); } finally { clearTimeout(uhr); this.weg(); }
  }
  /** Die Zeit dreht sich zurück: Die Bilder ziehen rückwärts vorbei, eine Uhr aus Glut läuft gegen den Zeiger, Funken fallen ins Feuer zurück. Ein Klick überspringt, im ruhigen Modus entfällt es. */
  async zurueck(ruhig: boolean): Promise<void> {
    if (ruhig) return; sfx.geschichte('zurueck'); const b = RUECKWAERTS.map(n => { const i = new Image(); i.src = BILD[`p_story_${n}`] ?? ''; return i; }); await Promise.all(b.map(i => i.decode().catch(() => {})));
    this.jetzt = this.davor = null; this.steht = false; this.an = true; this.c.hidden = false; await new Promise<void>(gut => { this.spult = { b, t: 0, fertig: gut }; this.c.onclick = gut as () => void; this.spule(); }); this.spult = null; this.c.onclick = null;
  }
  private spule(): void {
    const { b, t } = this.spult!, g = this.g, u = Math.min(1, t / SPULEN), lauf = sanft(u), s = lauf * (b.length - 1), i = Math.min(b.length - 2, Math.floor(s)), k = sanft((s - i - .25) / .5), z = 1.03 + .1 * (1 - lauf); g.globalAlpha = 1; g.fillStyle = '#020203'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); for (const [m, a] of [[b[i]!, 1], [b[i + 1]!, k]] as const) if (m.naturalWidth && a) { const f = Math.max(W / m.naturalWidth, H / m.naturalHeight), w = m.naturalWidth * f, h = m.naturalHeight * f; g.globalAlpha = a; g.drawImage(m, (W - w) / 2, (H - h) / 2, w, h); } g.restore();
    const an = sanft(u / .15) * sanft((1 - u) / .18); g.fillStyle = `rgba(3,2,5,${.42 * an})`; g.fillRect(0, 0, W, H); const R = 300, w = -lauf * Math.PI * 6; schein(g, W / 2, H / 2, 620, [255, 130, 45], .4 * an);
    g.save(); g.translate(W / 2, H / 2); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.shadowColor = '#ff8a2a'; g.shadowBlur = 26; g.strokeStyle = '#ffc47a'; g.globalAlpha = an;
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke(); for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6, r = n % 3 ? R - 24 : R - 46; g.lineWidth = n % 3 ? 3 : 6; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (R - 10), Math.sin(a) * (R - 10)); g.stroke(); }
    for (const [l, d, a] of [[R - 70, 7, w], [R - 150, 11, w / 12 - 1.1]] as const) { for (let n = 0; n < 7; n++) { g.globalAlpha = an * (n ? .16 * (1 - n / 7) : 1); const q = a + n * .05 * Math.min(1, u * 6); g.lineWidth = d; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(q) * l, -Math.cos(q) * l); g.stroke(); } } g.restore();
    glut(g, 60 - t * 5, 46, 5, 57, an, [255, 140, 50], '#ffdca0');
  }
  /** Legt ein Bild hinter das, was danach kommt. dunkel: 0..1. */
  async blatt(s: Seite, dunkel: number, ruhig: boolean): Promise<void> {
    const b = new Image(); b.src = BILD[`p_story_${s.bild}`] ?? ''; await b.decode().catch(() => {}); if (!b.naturalWidth) console.warn('Bild der Geschichte fehlt', s.bild);   // der Text steht dann vor Schwarz
    let dann: HTMLImageElement | undefined; if (s.dann) { dann = new Image(); dann.src = BILD[`p_story_${s.dann}`] ?? ''; await dann.decode().catch(() => {}); }
    this.davor = ruhig ? null : this.jetzt; this.jetzt = { s, b, dann, t: ruhig ? FAHRT * .5 : 0 }; this.dunkel = dunkel; this.steht = ruhig; this.an = true; this.male(); this.c.hidden = false;
  }
  weg(): void { this.an = false; this.jetzt = this.davor = null; this.c.hidden = true; this.g.clearRect(0, 0, W, H); }
  takt(dt: number): void { if (this.spult) { this.spult.t += dt; this.spule(); if (this.spult.t >= SPULEN) this.spult.fertig(); return; } if (!this.jetzt || this.steht) return; this.jetzt.t += dt; if (this.davor) { this.davor.t += dt; if (this.jetzt.t > BLENDE) this.davor = null; } this.male(); }
  private male(): void {
    const g = this.g, j = this.jetzt!; g.globalAlpha = 1; g.fillStyle = '#020203'; g.fillRect(0, 0, W, H); if (this.davor) this.seite(this.davor, 1);
    this.seite(j, this.steht ? 1 : sanft(j.t / BLENDE)); if (this.dunkel) { g.fillStyle = `rgba(2,2,5,${this.dunkel})`; g.fillRect(0, 0, W, H); }
  }
  private seite({ s, b, dann, t }: Blatt, k: number): void {
    if (k <= 0) return; const g = this.g, u = sanft(t / FAHRT), [z0, a, z1, e] = s.fahrt, z = z0 + (z1 - z0) * u, halb = (m: number, n: number): number => Math.min(n - n / 2 / z, Math.max(n / 2 / z, m)), mx = halb(a[0] + (e[0] - a[0]) * u, W), my = halb(a[1] + (e[1] - a[1]) * u, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-mx, -my);
    // Das Bild füllt immer die ganze Fläche, auch wenn es nicht genau 16:9 ist. dann: Es geht nach einem Moment in ein zweites über
    const d = dann ? sanft((t - 2.6) / .9) : 0; for (const [m, a] of [[b, 1], [dann, d]] as const) if (m?.naturalWidth && a) { const f = Math.max(W / m.naturalWidth, H / m.naturalHeight), w = m.naturalWidth * f, h = m.naturalHeight * f; g.globalAlpha = k * a; g.imageSmoothingQuality = 'high'; g.drawImage(m, (W - w) / 2, (H - h) / 2, w, h); }
    for (const [i, l] of (s.licht ?? []).entries()) schein(g, l.x, l.y, l.r, l.f, k * (1 - d) * l.k * (.8 + .14 * Math.sin(t * 1.3 + i) + .06 * Math.sin(t * 3.1 + 2 * i)));
    g.restore(); if (s.nebel) { nebel(g, t, H * .42, H * .62, s.nebel * k, 26); nebel(g, t + 9, H * .66, H * .46, s.nebel * .7 * k, 44); } if (s.glut) glut(g, t * .6, s.glut[0], 4, 31, .7 * k, s.glut[1], s.glut[2]);
  }
}
