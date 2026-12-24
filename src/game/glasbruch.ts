/** Eine gemalte Figur wird zu Glas und zerspringt: Das fertige Bild wird in Scherben geschnitten, jede fliegt, dreht sich und blitzt für sich. Gehört der Spiegelkönigin (Spiegelschritt und Ende). */
interface Scherbe { p: [number, number][]; x: number; y: number; vx: number; vy: number; w: number; dreh: number; kipp: number; d: number }
export class Glasbruch {
  readonly c = document.createElement('canvas'); private q = document.createElement('canvas'); private S: Scherbe[] = []; private risse: [number, number, number, number, number][] = [];
  /** Merkt sich das Bild und schneidet es in etwa n Scherben, vom Punkt (mx, my) aus gesehen. */
  nimm(bild: HTMLCanvasElement, n: number, mx: number, my: number, saat = 1): void {
    const { width: W, height: H } = bild, r = (i: number) => { const s = Math.sin(i * 91.7 + saat * 17.3) * 43758.5453; return s - Math.floor(s); };
    this.c.width = this.q.width = W; this.c.height = this.q.height = H; this.q.getContext('2d')!.drawImage(bild, 0, 0); this.S = []; this.risse = [];
    // Nur dort schneiden, wo sie ist
    const k = document.createElement('canvas'); k.width = 64; k.height = 58; const kg = k.getContext('2d', { willReadFrequently: true })!; kg.drawImage(bild, 0, 0, 64, 58); const D = kg.getImageData(0, 0, 64, 58).data, voll: [number, number][] = []; for (let i = 0; i < 64 * 58; i++) if (D[i * 4 + 3]! > 60) voll.push([i % 64, Math.floor(i / 64)]); if (!voll.length) return;
    const K = Array.from({ length: n }, (_, i): [number, number] => { const v = voll[Math.floor(r(i) * voll.length)]!; return [(v[0] + r(i + 500)) / 64 * W, (v[1] + r(i + 900)) / 58 * H]; });
    K.forEach((a, i) => {
      let p: [number, number][] = [[0, 0], [W, 0], [W, H], [0, H]];
      for (const [j, b] of K.entries()) { if (j === i) continue; const nx = b[0] - a[0], ny = b[1] - a[1], m = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2, o: [number, number][] = [], f = (q: [number, number]) => q[0] * nx + q[1] * ny - m;
        for (let z = 0; z < p.length; z++) { const u = p[z]!, v = p[(z + 1) % p.length]!, fu = f(u), fv = f(v); if (fu <= 0) o.push(u); if (fu * fv < 0) { const t = fu / (fu - fv); o.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } p = o; if (!p.length) break; }
      if (p.length < 3) return; const dx = a[0] - mx, dy = a[1] - my, l = Math.hypot(dx, dy) + 1, s = .5 + r(i + 40);
      this.S.push({ p, x: a[0], y: a[1], vx: dx / l * 210 * s + dx * .5, vy: dy / l * 170 * s + dy * .35 - 60 * r(i + 60), w: (r(i + 70) - .5) * 3.4, dreh: 1.5 + 5 * r(i + 80), kipp: r(i + 90) * 6.28, d: l });
      p.forEach((u, z) => { const v = p[(z + 1) % p.length]!; this.risse.push([u[0], u[1], v[0], v[1], Math.hypot((u[0] + v[0]) / 2 - mx, (u[1] + v[1]) / 2 - my)]); });
    });
  }
  /** Risse laufen von der Mitte über sie, rot durchleuchtet. k von 0 bis 1. */
  reisst(k: number, S: number): HTMLCanvasElement {
    const g = this.c.getContext('2d')!, { width: W, height: H } = this.c, weit = k * H * .62; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.drawImage(this.q, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(150,170,200,${.16 * k})`; g.fillRect(0, 0, W, H); g.lineCap = 'round'; for (const [breit, farbe] of [[7, 'rgba(255,30,50,.35)'], [2.6, '#ff4a5c'], [1.1, '#fff']] as const) { g.strokeStyle = farbe; g.lineWidth = breit * S; g.beginPath(); for (const [a, b, c, d, r] of this.risse) if (r < weit) { g.moveTo(a, b); const u = Math.min(1, (weit - r) / 60); g.lineTo(a + (c - a) * u, b + (d - b) * u); } g.stroke(); } return this.c;
  }
  /** Die Scherben q Sekunden nach dem Bruch. fall: wie stark sie fallen, al: Deckkraft. */
  fliegt(q: number, S: number, fall: number, al: number): HTMLCanvasElement {
    const g = this.c.getContext('2d')!, { width: W, height: H } = this.c; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    // Erst ein harter Ruck auseinander, dann hängt alles in der Luft und sinkt
    const weg = 1 - Math.exp(-q * 4.2) + q * .12;
    for (const s of this.S) { const k = Math.cos(s.kipp * Math.min(1, q * 2) + s.dreh * q * .8), x = s.x + s.vx * weg * S, y = s.y + (s.vy * weg + fall * q * q * (120 + 80 * Math.abs(s.w))) * S, kl = 1 - .45 * Math.min(1, q);
      g.setTransform(1, 0, 0, 1, x, y); g.rotate(s.w * weg); g.scale((Math.abs(k) * .85 + .15) * kl, kl); g.translate(-s.x, -s.y); g.save(); g.beginPath(); for (const p of s.p) g.lineTo(...p); g.closePath(); g.globalAlpha = al; g.clip(); g.drawImage(this.q, 0, 0); g.globalCompositeOperation = 'source-atop'; const hell = Math.max(0, 1 - Math.abs(k - .75) * 5); g.fillStyle = `rgba(${200 + 55 * hell | 0},${205 + 50 * hell | 0},235,${.14 + .72 * hell})`; g.fillRect(0, 0, W, H); g.restore();
      // Schnittkante: nur dort, wo auch Figur ist
      g.globalAlpha = al * .8; g.globalCompositeOperation = 'source-atop'; g.strokeStyle = hell > .3 ? '#fff' : '#ff3a50'; g.lineWidth = 2.4 * S; g.stroke(); g.globalCompositeOperation = 'source-over'; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; return this.c;
  }
}
