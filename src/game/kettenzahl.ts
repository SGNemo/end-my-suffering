/**
 * Die laufende Kette als brennende Zahl in der Bildmitte: Sie zählt mit jedem Treffer hoch, wird größer und heißer, je länger und stärker die Kette ist,
 * und verbrennt an ihrem Ende von unten nach oben zu Glut. Nur Anzeige, sie bekommt fertige Summen aus `fight.ts`.
 */
const W = 1240, H = 560, MX = W / 2, MY = 285, HALT = .62, BRENNT = .62;
interface Funke { x: number; y: number; vx: number; vy: number; t: number; l: number; r: number; h: number; }
type RGB = [number, number, number];
/** Farbe der Schrift von kalt (Knochen) bis heiß (weiß): oben, Mitte, unten, Schein. */
const HITZE: [number, RGB, RGB, RGB, RGB][] = [
  [0, [255, 240, 208], [230, 196, 134], [150, 104, 62], [120, 66, 24]], [.35, [255, 236, 170], [255, 178, 66], [196, 82, 18], [255, 110, 20]],
  [.7, [255, 246, 208], [255, 170, 52], [226, 58, 12], [255, 84, 10]], [1, [255, 255, 246], [255, 222, 128], [255, 92, 20], [255, 104, 24]]];
const farbe = (h: number, i: 1 | 2 | 3 | 4): RGB => { let k = 0; while (k < HITZE.length - 2 && h > HITZE[k + 1]![0]) k++; const a = HITZE[k]!, b = HITZE[k + 1]!, q = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return [0, 1, 2].map(j => a[i][j]! + (b[i][j]! - a[i][j]!) * q) as RGB; };
const css = (c: RGB, a = 1): string => `rgba(${c.map(Math.round).join(',')},${a})`;
let punkt: HTMLCanvasElement | null = null;
/** Weicher heißer Fleck, einmal gemalt und danach nur noch gestempelt. */
function fleck(): HTMLCanvasElement { if (punkt) return punkt; punkt = document.createElement('canvas'); punkt.width = punkt.height = 64; const g = punkt.getContext('2d')!, v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,238,190,1)'); v.addColorStop(.22, 'rgba(255,150,46,.75)'); v.addColorStop(.6, 'rgba(230,60,8,.22)'); v.addColorStop(1, 'rgba(120,10,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return punkt; }

export class Kettenzahl {
  private c: HTMLCanvasElement; private g: CanvasRenderingContext2D; private F: Funke[] = []; private uhr = -1; private an = false; private summe = 0; private steht = 0; private glieder = 0; private stoss = 0; private hitze = 0; private zu = -1; private zeile = ''; private rekord = 0; private neu = false;
  /** Die Schrift liegt fertig in einem eigenen Bild und wird nur neu gemalt, wenn sich die Zahl oder ihre Hitze ändert. */ private schrift = document.createElement('canvas'); private stand = ''; private P: [number, number][] = [];
  constructor(c: HTMLCanvasElement) { this.c = c; c.width = W; c.height = H; this.g = c.getContext('2d')!; this.schrift.width = W; this.schrift.height = H; }
  /** Neuer Run: Der Rekord beginnt von vorn. */ vergiss(): void { this.rekord = 0; this.weg(); }
  weg(): void { this.an = false; this.zu = -1; this.F = []; this.c.hidden = true; }
  beginnt(): void { if (this.an && this.zu < 0) this.weg(); this.summe = this.steht = this.glieder = this.hitze = 0; this.neu = false; this.zeile = ''; this.zu = -1; this.an = false; this.stand = ''; }
  /** Ein Glied hat getroffen. wucht: Schaden der ganzen Kette gemessen am Leben, das drüben steht (0..1). */
  trifft(schaden: number, glieder: number, wucht: number): void {
    if (schaden <= 0) return; this.summe += schaden; this.glieder = glieder; if (glieder < 2) return;
    if (!this.an) { this.an = true; this.steht = 0; this.c.hidden = false; } this.zu = -1; this.stoss = 1; this.hitze = Math.min(1, .62 * Math.min(1, (glieder - 1) / 8) + .55 * Math.min(1, wucht * 2.4)); this.glut(Math.round(10 + 30 * this.hitze), 1);
  }
  /** Die Kette ist vorbei: kurz stehen lassen, dann verbrennt sie. */
  endet(glieder: number): void {
    if (!this.an) return; this.zu = 0; this.steht = this.summe; this.neu = glieder >= 4 && this.summe > this.rekord && this.rekord > 0; if (glieder >= 3) this.rekord = Math.max(this.rekord, this.summe);
    this.zeile = this.neu ? 'Deine stärkste Kette' : glieder > 2 ? `${glieder} Glieder` : ''; this.stoss = glieder > 2 ? 1.5 : .6; if (glieder > 3) this.glut(Math.round(30 + 60 * this.hitze), 1.7);
  }
  private glut(n: number, k: number): void { for (let i = 0; i < n && this.F.length < 260; i++) { const p = this.P[Math.floor(Math.random() * this.P.length)] ?? [MX + (Math.random() - .5) * 200, MY], a = Math.atan2(p[1] - MY - 40, p[0] - MX) + (Math.random() - .5), v = (60 + 260 * Math.random() ** 2) * k; this.F.push({ x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70 * k, t: 0, l: .35 + .8 * Math.random(), r: 1.6 + 4.5 * Math.random() ** 3, h: Math.random() * 6 }); } }
  private male(): void {
    const s = String(Math.round(this.steht)), z = `${s}|${Math.round(this.hitze * 12)}|${this.zeile}`; if (z === this.stand) return; this.stand = z;
    const g = this.schrift.getContext('2d')!, h = this.hitze, px = Math.round(118 + 118 * h), v = g.createLinearGradient(0, MY - px * .42, 0, MY + px * .36); g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `${px}px "Pirata One",serif`;
    g.shadowColor = css(farbe(h, 4), .55 + .4 * h); g.shadowBlur = 18 + 46 * h; g.lineWidth = px * .11; g.strokeStyle = '#0a0506'; g.strokeText(s, MX, MY); g.shadowBlur = 0; g.strokeText(s, MX, MY);
    v.addColorStop(0, css(farbe(h, 1))); v.addColorStop(.5, css(farbe(h, 2))); v.addColorStop(1, css(farbe(h, 3))); g.fillStyle = v; g.fillText(s, MX, MY);
    // Risse aus Glut in der Schrift, damit sie geschmiedet wirkt und nicht gedruckt
    g.save(); g.globalCompositeOperation = 'source-atop'; const b = g.measureText(s).width / 2; for (let i = 0; i < 9 + 3 * s.length; i++) { let x = MX - b + 2 * b * ((i * .618) % 1), y = MY + px * (.42 - .3 * ((i * .37) % 1)); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (((i * 7 + k * 5) % 9) - 4) * px * .012; y -= px * (.05 + .04 * ((i + k) % 3)); g.lineTo(x, y); } g.lineWidth = 1.2 + 1.6 * h; g.strokeStyle = i % 3 ? 'rgba(40,10,4,.55)' : css(farbe(1, 1), .75 * h); g.stroke(); } g.restore();
    if (this.zeile) { g.font = `${this.neu ? 50 : 42}px "Pirata One",serif`; g.lineWidth = 9; g.shadowColor = '#000'; g.shadowBlur = 12; g.strokeStyle = '#0a0506'; const y = MY + px * .42 + 34; g.strokeText(this.zeile, MX, y); g.shadowBlur = 0; g.fillStyle = this.neu ? '#ffd27a' : '#e9dcc0'; g.fillText(this.zeile, MX, y); }
    const d = g.getImageData(Math.floor(MX - b), Math.floor(MY - px * .4), Math.max(1, Math.ceil(2 * b)), Math.ceil(px * .8)); this.P = []; for (let i = 0; i < 700; i++) { const x = Math.floor(Math.random() * d.width), y = Math.floor(Math.random() * d.height); if (d.data[(y * d.width + x) * 4]! > 120) this.P.push([MX - b + x, MY - px * .4 + y]); }
  }
  /** Je Bild einmal. t: Spieluhr, tempo: wie schnell sie gerade läuft, tief: Eine Meldung steht oben, die Zahl weicht nach unten aus. */
  zeichne(t: number, tempo: number, tief: boolean): void {
    const dt = this.uhr < 0 ? 0 : Math.max(0, Math.min(.1, (t - this.uhr) / Math.max(1, tempo) ** .55)); this.uhr = t; if (!this.an || this.c.hidden && this.zu >= 0) return;
    this.c.style.top = tief ? '210px' : '';
    this.steht += (this.summe - this.steht) * (1 - Math.exp(-dt * 26)); if (this.summe - this.steht < .6) this.steht = this.summe; this.stoss *= Math.exp(-dt * 11); if (this.zu >= 0) this.zu += dt;
    this.male(); const g = this.g, q = this.zu < 0 ? 0 : Math.max(0, (this.zu - HALT) / BRENNT), h = this.hitze, z = 1 + .24 * this.stoss + (this.zu < 0 ? 0 : .04 * Math.min(1, this.zu / HALT)); if (q >= 1 && !this.F.length) { this.an = false; this.c.hidden = true; return; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const zit = h > .45 && this.zu < HALT ? (h - .45) * 5 + 6 * this.stoss : 5 * this.stoss, dx = Math.sin(t * 71) * zit, dy = Math.cos(t * 83) * zit * .6;
    if (q < 1) {
      g.save(); g.translate(MX + dx, MY + dy); g.scale(z, z); g.rotate(-.035); g.translate(-MX, -MY);
      const rand = MY + 190 - 400 * q * q * (3 - 2 * q); // Verbrennt von unten her entlang einer gezackten Kante
      if (q > 0) { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let x = W; x >= 0; x -= 14) g.lineTo(x, rand + 26 * Math.sin(x * .031 + 2) + 13 * Math.sin(x * .093 + t * 3) + 6 * Math.sin(x * .27)); g.closePath(); g.clip(); }
      g.drawImage(this.schrift, 0, 0); if (this.stoss > .25) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.75, this.stoss * .6); g.drawImage(this.schrift, 0, 0); } g.restore();
      if (q > 0) for (const p of this.P) if (Math.abs(p[1] - rand) < 16 && Math.random() < .35 && this.F.length < 300) this.F.push({ x: p[0], y: p[1], vx: (Math.random() - .4) * 90, vy: -40 - 150 * Math.random(), t: 0, l: .4 + .8 * Math.random(), r: 2 + 5 * Math.random() ** 2, h: Math.random() * 6 });
      if (this.zu < 0 && h > .3 && Math.random() < dt * 70 * h) this.glut(1, .5);
    }
    g.globalCompositeOperation = 'lighter'; const S = fleck(); this.F = this.F.filter(f => (f.t += dt) < f.l); for (const f of this.F) { f.vx *= Math.exp(-dt * 2.6); f.vy = f.vy * Math.exp(-dt * 2.2) - 60 * dt; f.x += (f.vx + 26 * Math.sin(f.h + f.t * 7)) * dt; f.y += f.vy * dt; const k = 1 - f.t / f.l, r = f.r * (1.6 + 2 * k); g.globalAlpha = Math.min(1, k * 1.6); g.drawImage(S, f.x - r, f.y - r, 2 * r, 2 * r); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}
