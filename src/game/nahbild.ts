/** Nahaufnahme vor einem kritischen Hieb: ein Bild wie aus einem Anime. Erst Umriss vor Farbe, dann schlägt das Bild heran, Augen oder Klinge blitzen auf, am Ende wird es zerschnitten.
 *  Die Figur wird einmal gezeichnet (held3d.szene), danach bewegt sich nur noch das fertige Bild. */
import type { Held3D } from './held3d.ts';
import { SZENEN } from './haltung.ts';
import { Augenfilm } from './augenfilm.ts';
import type { Augenart } from './auge.ts';
import type { Schein } from './helden.ts';
import { BILD } from './assets.ts';
type P2 = [number, number]; type Farbe = readonly [number, number, number];
const W = 1600, H = 900, clamp = (x: number) => Math.min(1, Math.max(0, x)), aus = (x: number) => 1 - (1 - clamp(x)) ** 3;
const leinwand = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
/** Wohin die Strahlen zeigen und wie das Bild zerschnitten wird (Grad), passend zum Hieb auf dem Feld. */
const ART: { mitte: P2; schnitt: number }[] = [{ mitte: [.56, .50], schnitt: -8 }, { mitte: [.52, .34], schnitt: 78 }, { mitte: [.44, .2], schnitt: 14 }];
export const ARTEN = ART.length;
/** Gezeichnete Pose des Auftraggebers statt des Modells (tools/art/posen/nah.py krit). ort: ihr Bildpunkt, der in der Bildmitte liegt, hoehe: ihre Höhe gegen die des Bilds, dreh: Grad. augen und klinge in Bildpunkten der Pose. */
export interface Zeichnung { bild: string; ort: P2; hoehe: number; dreh?: number; augen: P2[]; klinge?: [P2, P2] }

export class Nahbild {
  private figur = leinwand(); private umriss = leinwand(); private fertig = leinwand(); private augen: P2[] = []; private klinge: P2[] = []; private art = 0; private f: Farbe = [1, .4, .7]; private umkehr = true; private film?: Augenfilm; private dauer = .5;
  private iris: Augenart; private schein: Schein;
  private gemalt: (Zeichnung & { im: HTMLImageElement } | null)[];
  /** nah: je Art (1 aus der Luft, 2 viele Schnitte) eine Zeichnung. Wo keine steht oder sie noch lädt, zeichnet das Modell. */
  constructor(augen: Augenart, schein: Schein, nah: (Zeichnung | null)[] = []) { this.iris = augen; this.schein = schein; this.gemalt = nah.map(z => { if (!z || !BILD[z.bild]) return null; const im = new Image(); im.src = BILD[z.bild]!; return { ...z, im }; }); }
  baue(held: Held3D, art: number, farbe: Farbe, umkehr: boolean, dauer: number): void {
    this.dauer = dauer; this.art = art; this.f = farbe; this.umkehr = umkehr; const s = SZENEN[art];
    if (!s) { this.vorbereiten(); this.film!.neu(); return; } // die Augen sind ganz gemalt, siehe augenfilm.ts
    const c = farbe.map(v => Math.round(110 + 145 * v)); const z = this.gemalt[art]; let augen = s.augen;
    if (z?.im.complete && z.im.naturalHeight) { const g = this.figur.getContext('2d')!, m = z.hoehe * H / z.im.naturalHeight, w = (z.dreh ?? 0) * Math.PI / 180, ort = ([a, b]: P2): P2 => { const u = (a - z.ort[0]) * m, v = (b - z.ort[1]) * m; return [.5 + (u * Math.cos(w) - v * Math.sin(w)) / W, .5 + (u * Math.sin(w) + v * Math.cos(w)) / H]; };
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.translate(W / 2, H / 2); g.rotate(w); g.scale(m, m); g.drawImage(z.im, -z.ort[0], -z.ort[1]); g.setTransform(1, 0, 0, 1, 0, 0); augen = z.augen.map(ort); this.klinge = z.klinge?.map(ort) ?? [];
    } else { held.szene(this.figur, s, c[0]! << 16 | c[1]! << 8 | c[2]!); this.klinge = held.blank ? s.klinge ?? [] : []; } this.augen = augen;
    const g = this.umriss.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(this.figur, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#05030b'; g.fillRect(0, 0, W, H);
    // Schatten von unten und außen, damit Augen und Klinge das Hellste sind
    const k = this.figur.getContext('2d')!, v = k.createLinearGradient(0, H * .5, 0, H); v.addColorStop(0, 'rgba(6,3,16,0)'); v.addColorStop(1, 'rgba(6,3,16,.72)'); k.globalCompositeOperation = 'source-atop'; k.fillStyle = v; k.fillRect(0, 0, W, H);
    // Gesicht im Halbdunkel, nur um die Augen bleibt es hell
    const m = this.fertig.getContext('2d')!, r = 60; m.globalAlpha = 1; m.globalCompositeOperation = 'copy'; m.fillStyle = `rgba(44,4,66,.22)`; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'destination-out'; for (const [a, b] of augen) { m.save(); m.translate(a * W, b * H); m.rotate(-.18); m.scale(1, .5); const h = m.createRadialGradient(0, 0, r * .45, 0, 0, r); h.addColorStop(0, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = h; m.fillRect(-r, -r, 2 * r, 2 * r); m.restore(); } m.globalCompositeOperation = 'source-over'; k.drawImage(this.fertig, 0, 0); k.globalCompositeOperation = 'source-over';
  }
  /** Malt die Haut der Großaufnahme vorab, damit der erste kritische Hieb nicht stockt. */
  vorbereiten(): void { this.film ??= new Augenfilm(1280, 720, true, this.iris); }
  private rgb(a: number, hell = 0): string { return `rgba(${this.f.map(v => Math.round(255 * (v + (1 - v) * hell))).join(',')},${a})`; }
  /** Strahlen vom Rand zur Mitte, spitz, ungleich lang. wurf wechselt etwa vierzehnmal je Sekunde. */
  private strahlen(g: CanvasRenderingContext2D, [x, y]: P2, wurf: number, farbe: string, n: number, nah: number): void {
    const z = (i: number, k: number) => Math.abs(Math.sin(i * 127.1 + k * 311.7 + wurf * 74.7) * 43758.5) % 1; g.fillStyle = farbe; g.beginPath();
    for (let i = 0; i < n; i++) { const a = (i + z(i, 1)) / n * Math.PI * 2, b = .004 + .022 * z(i, 2) ** 2, r = (nah + .55 * z(i, 3)) * W * .5, R = W * 1.2; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .75); g.lineTo(x + Math.cos(a - b) * R, y + Math.sin(a - b) * R); g.lineTo(x + Math.cos(a + b) * R, y + Math.sin(a + b) * R); } g.fill();
  }
  private stern(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, farbe: string, dreh = 0): void {
    g.save(); g.translate(x, y); g.rotate(dreh); g.globalAlpha = a; const v = g.createRadialGradient(0, 0, 0, 0, 0, r * .7); v.addColorStop(0, '#fff'); v.addColorStop(.12, farbe); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.fillStyle = '#fff'; for (const [l, b] of [[r * 1.7, r * .035], [r * .035, r * .8]] as const) { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, 0, 0, -b); g.quadraticCurveTo(0, 0, l, 0); g.quadraticCurveTo(0, 0, 0, b); g.quadraticCurveTo(0, 0, -l, 0); g.fill(); } g.restore();
  }
  /** q: 0..1 Nahaufnahme, danach bis 1.4 fallen die Hälften auseinander. Liefert false, wenn alles vorbei ist. */
  zeichne(ziel: HTMLCanvasElement, q: number): boolean {
    if (q >= 1.4) return false; if (ziel.width !== W) { ziel.width = W; ziel.height = H; } const z = ziel.getContext('2d')!; if (q < 1) { this.bild(z, q); return true; }
    const p = clamp((q - 1) / .4), w = ART[this.art]!.schnitt * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), d = 30 + 620 * p * p, L = W * 2; if (q - 1 < .4) this.bild(this.fertig.getContext('2d')!, .999);
    z.globalCompositeOperation = 'source-over'; z.globalAlpha = 1; z.clearRect(0, 0, W, H);
    for (const v of [-1, 1]) { z.save(); z.translate(W / 2 + v * (c * d * .22 - s * d * .8), H / 2 + v * (s * d * .22 + c * d * .8)); z.rotate(w); z.beginPath(); z.rect(-L, v < 0 ? -L : 0, 2 * L, L); z.clip(); z.rotate(-w); z.globalAlpha = 1 - p * p; z.drawImage(this.fertig, -W * .54, -H * .54, W * 1.08, H * 1.08); z.restore(); }
    z.save(); z.translate(W / 2, H / 2); z.rotate(w); z.globalAlpha = 1 - p; z.fillStyle = '#fff'; z.fillRect(-L, -4 - 10 * (1 - p), 2 * L, 8 + 20 * (1 - p)); z.restore(); return true;
  }
  private bild(g: CanvasRenderingContext2D, q: number): void {
    if (this.art === 0) { g.save(); g.scale(W / 1280, H / 720); this.film!.zeichne(g, q, this.dauer, this.f, this.umkehr); g.restore(); return; }
    const { mitte: [mx, my] } = ART[this.art]!, x = mx * W, y = my * H, wurf = Math.floor(q * 7), dreh = (.05 - .05 * aus(q / .3)) * (this.art === 1 ? -1 : 1), zoom = q < .16 ? 1 + .04 * q / .16 : 1.04 + (this.art === 1 ? .42 : .20) * aus((q - .16) / .16) + .10 * clamp((q - .3) / .7);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const figur = (b: HTMLCanvasElement, s: number, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(dreh); g.scale(s, s); g.drawImage(b, -x, -y); g.restore(); };
    if (q < .16) { // Umriss vor der Farbe des Treffers
      g.fillStyle = this.umkehr ? this.rgb(1) : '#0a0614'; g.fillRect(0, 0, W, H); this.strahlen(g, [x, y], wurf, this.umkehr ? '#05030b' : this.rgb(.6), 90, .5); figur(this.umriss, zoom); this.leuchten(g, q, zoom, dreh, x, y); return;
    }
    g.fillStyle = '#030208'; g.fillRect(0, 0, W, H); const v = g.createRadialGradient(x, y, 0, x, y, W * .62); const e = this.schein.hieb[1], eigen = (a: number) => `rgba(${e.map((w, i) => Math.round(255 * (w * .8 + this.f[i] * .2) * .85)).join(',')},${a})`; v.addColorStop(0, eigen(.62)); v.addColorStop(.6, eigen(.16)); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    this.strahlen(g, [x, y], wurf + 3, this.rgb(.8), 80, .62);
    if (q < .30) for (let i = 1; i < 4; i++) figur(this.figur, zoom * (1 + .05 * i), .22); // Heranschlagen verwischt
    figur(this.figur, zoom); this.strahlen(g, [x, y], wurf + 40, this.rgb(.95, .55), 26, .86); this.leuchten(g, q, zoom, dreh, x, y);
  }
  /** Das Leuchten zieht wie Rauch vom Auge nach außen und oben: gezeichnete Bänder, die mit jedem Blatt anders wehen. */
  private glut(g: CanvasRenderingContext2D, x: number, y: number, R: number, seite: number, wurf: number, k: number): void {
    const z = (i: number) => Math.abs(Math.sin(i * 57.3 + wurf * 31.1 + seite) * 43758.5) % 1;
    for (const [l, d, o, f] of [[4.6, .46, 0, `rgba(${this.schein.rauch[0]},${.42 * k})`], [3.7, .30, .06, `rgba(${this.schein.rauch[1]},${.62 * k})`], [2.7, .13, .02, `rgba(${this.schein.rauch[2]},${.9 * k})`], [2.4, .10, -.42, `rgba(${this.schein.rauch[3]},${.5 * k})`]] as const) {
      const L = l * R * (.85 + .3 * z(l)), h = -L * (.30 + .12 * z(l + 1)), w = R * .5 * (z(l + 2) - .5), X = x + seite * R * .62, Y = y + (o - .12) * R; g.fillStyle = f; g.beginPath(); g.moveTo(X, Y + d * R);
      g.bezierCurveTo(X + seite * L * .35, Y + d * R + w * .3, X + seite * L * .6, Y + h * .35 + w, X + seite * L, Y + h); g.bezierCurveTo(X + seite * L * .55, Y + h * .45 + w - d * R * .9, X + seite * L * .3, Y - d * R * 1.1, X, Y - d * R); g.quadraticCurveTo(X - seite * R * .3, Y, X, Y + d * R); g.fill();
    }
  }
  /** Aufblitzen der Augen, ein Glanz läuft die Klinge entlang. */
  private leuchten(g: CanvasRenderingContext2D, q: number, zoom: number, dreh: number, x: number, y: number): void {
    const c = Math.cos(dreh), s = Math.sin(dreh), m = zoom, ort = ([a, b]: P2): P2 => { const u = (a * W - x) * m, v = (b * H - y) * m; return [x + c * u - s * v, y + s * u + c * v]; }; g.globalCompositeOperation = 'lighter';
    const auge = this.art === 2 ? .42 : .2, k = q < .16 ? 1 : .75 + .5 * Math.exp(-(((q - .40) / .10) ** 2)), [l, r] = this.augen.map(ort) as [P2, P2], wurf = Math.floor(q * 7);
    [l, r].forEach(([u, v], i) => { const R = 120 * auge, g0 = g.createRadialGradient(u, v, 0, u, v, R * 2.4); g0.addColorStop(0, `rgba(${this.schein.hof[0]},${.16 * k})`); g0.addColorStop(.35, `rgba(${this.schein.hof[1]},${.22 * k})`); g0.addColorStop(1, `rgba(${this.schein.hof[2]},0)`); g.fillStyle = g0; g.fillRect(u - R * 3, v - R * 3, R * 6, R * 6); this.glut(g, u, v, R * (.7 + .5 * clamp(q / .4)), i ? 1 : -1, wurf, k); });
    const b = Math.exp(-(((q - .40) / .07) ** 2)); if (q < .16 || b > .05) for (const [u, v] of [l, r]) this.stern(g, u, v, 210 * auge, q < .16 ? .8 : b, `rgba(${this.schein.hof[3]},.55)`);
    if (this.klinge.length === 2) { const p = clamp((q - .28) / .5); if (p > 0 && p < 1) { const [a, b] = this.klinge.map(ort) as [P2, P2], u = a[0] + (b[0] - a[0]) * p, v = a[1] + (b[1] - a[1]) * p; this.stern(g, u, v, 260 * Math.sin(Math.PI * p) + 40, .95, this.rgb(.7), .5); } }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}
