/** Die Augen schlagen auf: Zeitablauf der Großaufnahme. Gezeichnet wird in Blättern zu 1/24 s wie im Anime, die Kamera läuft dazwischen weich weiter.
 *  Ablauf (q 0..1): geschlossen im Dunkeln, Licht drückt durch den Spalt, das Lid reißt auf, ein Einschlagbild, die Pupille zieht sich zusammen, der Blick verengt sich, Licht weht aus den Augen, zuletzt springt der Blick zum Gegner. */
import { Augenbild, HELD, fa, misch } from './auge.ts';
import type { Augenart, Stellung } from './auge.ts';
type G = CanvasRenderingContext2D; type P = [number, number]; type Farbe = readonly [number, number, number];
const clamp = (x: number) => Math.min(1, Math.max(0, x)), TAU = Math.PI * 2, zufall = (i: number, k: number) => Math.abs(Math.sin(i * 73.7 + k * 31.3) * 43758.5) % 1;
/** Wert auf einer Zeitachse aus [q, Wert], dazwischen weich. */
const spur = (K: readonly (readonly [number, number])[], q: number): number => { let i = 0; while (i < K.length - 1 && q >= K[i + 1]![0]) i++; if (i === K.length - 1) return K[i]![1]; const [a, x] = K[i]!, [b, y] = K[i + 1]!, u = clamp((q - a) / (b - a)); return x + (y - x) * u * u * (3 - 2 * u); };
/** Wann das Lid aufreißt, Anteil der ganzen Aufnahme. */
export const AUF = .22;
const LID = [[0, .97], [.12, 1.02], [.18, .90], [.22, .62], [.27, -.20], [.34, -.14], [.46, .05], [.62, .17], [.80, .15], [.86, .30], [.93, .12], [1, .16]] as const;
const PUPILLE = [[0, 1.5], [.27, 1.5], [.33, .42], [.40, .66], [.47, .54], [.60, .62], [.84, .60], [.90, .46], [1, .5]] as const;
const LICHT = [[0, 0], [.14, .10], [.22, .6], [.28, 1.3], [.36, .62], [.50, .72], [.80, .92], [.90, .9], [1, .8]] as const, DUNKEL = [[0, .90], [.17, .86], [.27, .50], [.40, .74], [.80, .82], [1, .86]] as const, WEHEN = [[0, 0], [.24, 0], [.34, .55], [.60, .85], [1, 1]] as const;
const BLICK_X = [[0, -.16], [.30, -.16], [.36, 0], [.84, 0], [.89, .30], [1, .27]] as const, BLICK_Y = [[0, .22], [.28, .18], [.36, 0], [1, 0]] as const, HEBT = [[0, 0], [.22, 0], [.29, 1], [.42, .45], [.8, .62], [1, .7]] as const;

export class Augenfilm {
  private bild: Augenbild; private blatt = document.createElement('canvas'); private schein = document.createElement('canvas'); private nr = -1;
  private W: number; private H: number; private einzeln: boolean; private L: Augenart['licht'];
  /** einzeln: ein Auge füllt das Bild (16:9), sonst beide im Streifen. art: wessen Augen, ohne Angabe die des Helden. */
  constructor(W: number, H: number, einzeln: boolean, art = HELD) { this.L = art.licht; this.W = W; this.H = H; this.einzeln = einzeln; this.bild = new Augenbild(W, H, einzeln, art); this.blatt.width = W; this.blatt.height = H; this.schein.width = W >> 2; this.schein.height = H >> 2; }
  /** Vor jeder Aufnahme: das nächste Bild wird sicher neu gezeichnet. */
  neu(): void { this.nr = -1; }
  /** dauer in Sekunden legt fest, wie viele Blätter es gibt. negativ: darf ein Einschlagbild zeigen. */
  zeichne(g: G, q: number, dauer: number, farbe: Farbe, negativ: boolean): void {
    const { W, H } = this, nr = Math.floor(q * dauer * 24); if (nr !== this.nr) { this.nr = nr; this.male(clamp((nr + .5) / 24 / dauer), nr, farbe, negativ); }
    // Kamera: kriecht heran, springt beim Aufreißen, zittert kurz nach und wirft sich am Ende dem Blick hinterher
    const a = this.bild.augen[0]!, stoß = clamp((q - AUF) / .06), nach = Math.exp(-Math.max(0, q - AUF - .04) * 14) * stoß, wurf = clamp((q - .84) / .16), z = this.einzeln ? 1.07 + .03 * q + .13 * stoß * (1 - .35 * clamp((q - .28) / .2)) + .08 * clamp((q - .4) / .44) + .10 * wurf * wurf : 1.03 + .05 * stoß + .05 * q, sx = Math.sin(q * 190) * 15 * nach * (this.einzeln ? 1 : .35), sy = Math.cos(q * 233) * 11 * nach * (this.einzeln ? 1 : .35);
    const E = W / this.bild.breit, x = this.einzeln ? W / 2 + a.x * E * .8 : W / 2, y = H / 2 + a.y * E * .8; g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.translate(x + sx - 34 * wurf * wurf * (this.einzeln ? 1 : 0), y + sy); g.rotate(this.einzeln ? .022 * (1 - stoß) - .012 * wurf : 0); g.scale(z, z); g.drawImage(this.blatt, -x, -y);
    if (wurf > 0 && wurf < 1) { g.globalAlpha = .24 * Math.sin(Math.PI * wurf); for (const d of [-26, 26, -52]) g.drawImage(this.blatt, -x + d * E, -y); } g.restore();
  }
  private male(q: number, nr: number, farbe: Farbe, negativ: boolean): void {
    const g = this.blatt.getContext('2d')!, B = this.bild, { W, H } = this, t = nr / 24, licht = spur(LICHT, q) * (1 + .10 * (zufall(nr, 1) - .5)), offen = q > AUF, zittern = offen && q < .84 ? .012 : 0;
    const b: Stellung = { zu: spur(LID, q) + (q < .18 ? .02 * (nr % 2) : 0), x: spur(BLICK_X, q) + zittern * (zufall(nr, 2) - .5) * 2, y: spur(BLICK_Y, q) + zittern * (zufall(nr, 3) - .5) * 2, pup: spur(PUPILLE, q) + (offen ? .05 * (zufall(nr, 4) - .5) : 0), dreh: .5 * q + (offen ? .35 * Math.exp(-(q - AUF) * 9) : 0) }, zorn = q < .2 ? .25 + q : spur([[.2, .4], [.28, -.1], [.5, .9], [1, 1.15]], q);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.save(); B.stell(g); B.gesicht(g, b, zorn); this.welle(g, q, b);
    // Licht aus dem Auge: ein Teil weht hinter den Haaren, ein Teil davor
    const wehen = spur(WEHEN, q); g.save(); this.dunkel(g, spur(DUNKEL, q), licht); g.restore(); if (wehen > 0) this.faeden(g, b, t, wehen, licht, farbe, 0, 26);
    B.haare(g, { t: t * 1.0, stark: .45 + 1.1 * clamp((q - AUF) * 6), hebt: spur(HEBT, q) }); g.save(); this.dunkel(g, spur(DUNKEL, q) * .55, licht, true); g.restore();
    this.leuchten(g, licht, farbe); if (wehen > 0) this.faeden(g, b, t, wehen, licht * .9, farbe, 26, 56); this.funken(g, q, t, licht, farbe); this.spalt(g, q, farbe, b); g.restore();
    // Überstrahlen: helle Stellen weich vergrößert darüber
    const k = this.schein.getContext('2d')!; k.globalCompositeOperation = 'copy'; k.drawImage(this.blatt, 0, 0, W >> 2, H >> 2); k.globalCompositeOperation = 'multiply'; k.drawImage(this.schein, 0, 0); k.drawImage(this.schein, 0, 0); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; const s = clamp(.30 * licht); for (const [d, a] of [[8, .9], [28, .5]] as const) { g.globalAlpha = s * a; for (const [x, y] of [[d, d * .6], [-d, d * .3], [0, -d]] as const) g.drawImage(this.schein, x * W / 1600, y * W / 1600, W, H); } g.globalAlpha = 1;
    // Einschlagbild: genau ein Blatt, Farben umgekehrt und auf die Trefferfarbe gezogen
    if (negativ && q > AUF + .045 && (nr - .5) / 24 * q / ((nr + .5) / 24) <= AUF + .045) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'color'; g.fillStyle = `rgb(${farbe.map(v => Math.round(255 * v)).join(',')})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#d8c0d8'; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
  }
  /** Alles außer den Augen versinkt im Dunkeln. */
  private dunkel(g: G, a: number, licht: number, ganz = false): void {
    const [p, r] = this.bild.augen as [Auge, Auge], F = (x: number, y: number, R: number, s: number) => { const v = g.createRadialGradient(x, y, R * (ganz ? .2 : .9), x, y, R * (2.7 + .9 * licht)); v.addColorStop(0, `rgba(7,2,18,${licht > .2 ? 0 : a * .75})`); v.addColorStop(1, `rgba(7,2,18,${s})`); return v; };
    if (this.einzeln) { g.fillStyle = F(p.x, p.y, p.R, a); g.fillRect(-1300, -900, 2600, 1800); } else { g.fillStyle = F(p.x, p.y, p.R, a); g.fillRect(0, -900, 1300, 1800); g.fillStyle = F(r.x, r.y, r.R, a); g.fillRect(-1300, -900, 1300, 1800); }
  }
  /** Ein Lichtring läuft beim Aufreißen durch die Iris und über das Gesicht. */
  private welle(g: G, q: number, b: Stellung): void {
    const u = (q - AUF - .03) / .20; if (u <= 0 || u >= 1) return; g.globalCompositeOperation = 'lighter'; for (const a of this.bild.augen) { const r = a.R * (.3 + 1.1 * (1 - (1 - u) ** 2)), d = a.R * (.26 * (1 - u) + .03), v = g.createRadialGradient(a.x + b.x * a.R, a.y, Math.max(0, r - d * 2), a.x + b.x * a.R, a.y, r + d * .4); v.addColorStop(0, fa(this.L[2], 0)); v.addColorStop(.75, fa(this.L[1], .40 * (1 - u) ** 2)); v.addColorStop(.9, fa(misch(this.L[0], '#ffffff', .6), .55 * (1 - u) ** 2)); v.addColorStop(1, fa(this.L[2], 0)); g.fillStyle = v; g.beginPath(); g.arc(a.x + b.x * a.R, a.y, r + d, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
  }
  private leuchten(g: G, licht: number, f: Farbe): void {
    g.globalCompositeOperation = 'lighter'; for (const a of this.bild.augen) for (const [r, s, c] of [[1.25, .20, this.L[1]], [2.6, .17, this.L[2]], [5, .11, hex(f, 60, 150)]] as const) { const v = g.createRadialGradient(a.x, a.y + a.R * .15, 0, a.x, a.y, a.R * r); v.addColorStop(0, fa(c, s * licht)); v.addColorStop(.45, fa(c, s * licht * .4)); v.addColorStop(1, fa(c, 0)); g.fillStyle = v; g.fillRect(a.x - a.R * r, a.y - a.R * r, 2 * a.R * r, 2 * a.R * r); } g.globalCompositeOperation = 'source-over';
  }
  /** Feine Lichtfäden wie Plasma: jeder beginnt am Rand der Iris, zieht nach außen und oben und verwirbelt. orte: andere Augen, zum Beispiel in einem fertigen Bild. */
  faeden(g: G, b: Stellung, t: number, k: number, licht: number, f: Farbe, von: number, bis: number, orte: readonly { x: number; y: number; s: 1 | -1; R: number }[] = this.bild.augen): void {
    g.globalCompositeOperation = 'lighter'; const rand = f.map(v => Math.round(70 + 185 * v)).join(',');
    for (const a of orte) for (let i = von; i < bis; i++) {
      const s = a.s, z = (n: number) => zufall(i + (s > 0 ? 0 : 100), n), x0 = a.x + (b.x + s * (.95 + 1.15 * z(1))) * a.R, y0 = a.y + (-.28 + .62 * z(2) - .30 * z(1)) * a.R, leben = (t * (1.6 + 1.2 * z(3)) + z(4)) % 1, L = a.R * (1.5 + 3.4 * z(5) ** 1.5) * k, w = a.R * (.018 + .085 * z(6) ** 3), kern = i % 3 === 0, N = 16, l: P[] = [], r: P[] = [];
      for (let j = 0; j <= N; j++) { const u = j / N, wir = u * u * a.R * .55, X = x0 + s * L * u * (.86 - .30 * u) + wir * (Math.sin(u * 5.2 - t * 15 + z(7) * 6) * .7 + Math.sin(u * 11 - t * 23 + z(8) * 6) * .3), Y = y0 - L * (.16 * u + .62 * u * u) + wir * Math.cos(u * 6.1 - t * 17 + z(9) * 6) * .8, d = w * Math.sin(Math.PI * Math.min(1, u * .92 + .08)) ** .7 * (1 - u * .75) * (1 + .7 * Math.sin(u * 9 - leben * TAU)); l.push([X - d * .6, Y - d]); r.push([X + d * .6, Y + d]); }
      const e = l[N]!, v = g.createLinearGradient(x0, y0, e[0], e[1]), h = licht * (.30 + .70 * Math.sin(Math.PI * leben)) * (kern ? .75 : .34); v.addColorStop(0, fa(this.L[0], h * .5)); v.addColorStop(.18, fa(this.L[1], h)); v.addColorStop(.5, fa(this.L[2], h * .6)); v.addColorStop(1, `rgba(${rand},0)`); g.fillStyle = v; g.beginPath(); l.forEach(p => g.lineTo(...p)); for (let j = N; j >= 0; j--) g.lineTo(...r[j]!); g.fill();
    } g.globalCompositeOperation = 'source-over';
  }
  /** Glut steigt auf, je näher am Auge, desto heller. */
  private funken(g: G, q: number, t: number, licht: number, f: Farbe): void {
    if (q < AUF) return; g.globalCompositeOperation = 'lighter'; const c = f.map(v => Math.round(120 + 135 * v)).join(','); for (const a of this.bild.augen) for (let i = 0; i < 26; i++) { const z = (n: number) => zufall(i + (a.s > 0 ? 200 : 300), n), u = (t * (1.1 + z(1)) + z(2)) % 1, x = a.x + a.s * a.R * (.3 + (1 + 3 * z(3)) * u) + Math.sin(u * 9 + i) * a.R * .14, y = a.y + a.R * (.3 - z(4) * .4 - (1.2 + 1.8 * z(5)) * u * u), r = a.R * (.010 + .022 * z(6) ** 2) * (1 - u * .6), h = licht * Math.sin(Math.PI * u); g.save(); g.translate(x, y); g.rotate(-a.s * (.5 + u)); g.fillStyle = fa(misch(this.L[1], this.L[2], .5), .25 * h); g.beginPath(); g.ellipse(0, 0, r * 5, r * 2.6, 0, 0, TAU); g.fill(); g.fillStyle = i % 3 ? fa(this.L[0], h) : `rgba(${c},${h})`; g.beginPath(); g.ellipse(0, 0, r * 2.2, r * .8, 0, 0, TAU); g.fill(); g.restore(); } g.globalCompositeOperation = 'source-over';
  }
  /** Licht drückt durch den Spalt des Lids, beim Aufreißen und beim letzten Blick zieht es als Streifen quer durchs Bild. */
  private spalt(g: G, q: number, f: Farbe, b: Stellung): void {
    const vor = clamp((q - .06) / .14) * clamp((AUF - q) / .03), blitz = Math.exp(-(((q - AUF - .05) / .045) ** 2)), ende = clamp((q - .84) / .06), s = Math.max(blitz, .75 * ende); if (vor <= 0 && s < .02) return; g.globalCompositeOperation = 'lighter'; const c = hex(f, 90, 165);
    for (const a of this.bild.augen) {
      if (vor > 0) for (const [d, h] of [[.20, .25], [.09, .55], [.03, 1]] as const) { g.fillStyle = fa(d < .05 ? misch(this.L[0], '#ffffff', .4) : this.L[1], h * vor); const X = (u: number) => a.x + a.s * a.R * u, Y = (v: number) => a.y + a.R * v; g.beginPath(); g.moveTo(X(-1.7), Y(.72)); g.bezierCurveTo(X(-.6), Y(.82 - d), X(.7), Y(.78 - d), X(1.9), Y(.10)); g.bezierCurveTo(X(.7), Y(.78 + d), X(-.6), Y(.82 + d), X(-1.7), Y(.72)); g.fill(); }
      if (s >= .02) for (const [L, d, h, k] of [[6.5, .24, .16, c], [5, .10, .42, misch(this.L[1], this.L[2], .5)], [3.6, .028, .95, misch(this.L[0], '#ffffff', .6)]] as const) { const x = a.x + b.x * a.R, y = a.y + a.R * .06, w = a.R * L * (.5 + .5 * s), links = ende > 0 ? 1.5 : 1, v = g.createLinearGradient(x - w * links, 0, x + w, 0), m = links / (links + 1); v.addColorStop(0, fa(k, 0)); v.addColorStop(m, fa(k, h * s)); v.addColorStop(1, fa(k, 0)); g.fillStyle = v; g.beginPath(); g.moveTo(x - w * links, y); g.quadraticCurveTo(x, y - a.R * d * 2, x + w, y); g.quadraticCurveTo(x, y + a.R * d * 2, x - w * links, y); g.fill(); }
    } g.globalCompositeOperation = 'source-over';
  }
}
/** Farbe 0..1 als #rrggbb, aufgehellt. */
const hex = (f: Farbe, a: number, b: number): string => '#' + f.map(v => Math.round(Math.min(255, a + b * v)).toString(16).padStart(2, '0')).join('');
type Auge = { x: number; y: number; s: 1 | -1; R: number };
