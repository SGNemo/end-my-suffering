/** Augen des Lahmen Wolfs in unserem gemalten Augenstil, aber als Tier: runde kleine Pupille, breiter schwarzer Lidrand mit Tränenrinne, dunkle Augenwinkel, Fell statt Haut, weder Wimpern noch Braue.
 *  Aus den äußeren Augenwinkeln zieht weißer Rauch. streifen() malt beide Augen groß, iris() und rauch() setzen dasselbe in ein fertiges Bild. */
import { augenart, fa, irisAus, malGlanz, malIris, misch } from './auge.ts'; import { Augenfilm } from './augenfilm.ts';
type G = CanvasRenderingContext2D; type P = [number, number]; type Seite = 1 | -1;
const TAU = Math.PI * 2, z = (i: number, k: number) => Math.abs(Math.sin(i * 57.3 + k * 113.9) * 43758.5) % 1, clamp = (x: number) => Math.min(1, Math.max(0, x)), glatt = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const blatt = (w: number, h: number): [HTMLCanvasElement, G] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
export const ART = augenart({ iris: { ...irisAus('#c4d6e4', '#5c86b4'), lauf: ['#060c16', '#142436', '#3c5a74', '#8fb2ca', '#cfe4f2', '#f2faff', '#ffffff'], splitter: ['#0a1622', '#55748c'], strahl: ['#9fc0d6', '#ffffff'], see: ['#dff0fb', '#ffffff'], saum: ['#6f93ab', '#f0f9ff'], ring: '#a8d4f4', glanz: '#cfeaff' }, licht: ['#ffffff', '#e6f3ff', '#9cbcd8'] });

/** Weiche Kurve durch alle Punkte. */
function kurve(g: G, p: P[], weiter = false): void { if (!weiter) g.moveTo(...p[0]!); else g.lineTo(...p[0]!); for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } }
/** Iris mit Pupille, Halbmesser R in der Mitte eines Blatts von 3R. */
export function iris(R: number): HTMLCanvasElement {
  const [c, g] = blatt(R * 3, R * 3); g.translate(R * 1.5, R * 1.5); for (const l of ['boden', 'strahlen', 'glas'] as const) malIris(g, R, l, ART);
  for (const [r, f] of [[.37, '#5f8299'], [.345, '#f4fbff'], [.31, '#03060c']] as const) { g.fillStyle = f; g.beginPath(); g.arc(0, 0, R * r, 0, TAU); g.fill(); }
  g.lineWidth = R * .12; g.strokeStyle = '#03070d'; g.beginPath(); g.arc(0, 0, R * .95, 0, TAU); g.stroke(); return c;
}
/** Lichtpunkte über dem Schatten des Lids, wie bei allen unseren Augen. */
export const glanz = (g: G, R: number): void => malGlanz(g, R, ART);

// ---- Rauch
let schwaden: HTMLCanvasElement[] | undefined;
/** Vier Rauchfetzen aus Rauschen: faserig, innen dicht, außen aufgelöst. */
function fetzen(): HTMLCanvasElement[] {
  if (schwaden) return schwaden; const N = 160, zahl = (x: number, y: number, s: number) => Math.abs(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453) % 1;
  const rausch = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y), u = glatt(0, 1, x - X), v = glatt(0, 1, y - Y), a = zahl(X, Y, s), b = zahl(X + 1, Y, s), c = zahl(X, Y + 1, s), d = zahl(X + 1, Y + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const viel = (x: number, y: number, s: number) => .64 * rausch(x, y, s) + .27 * rausch(x * 2.1, y * 2.1, s + 1) + .09 * rausch(x * 4.3, y * 4.3, s + 2);
  return schwaden = [0, 1, 2, 3].map(n => { const [c, g] = blatt(N, N), d = g.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N * 2 - 1, y = j / N * 2 - 1, wx = viel(x * 2 + 9, y * 2 + 5, n * 10), wy = viel(x * 2 + 31, y * 2 + 17, n * 10 + 4), f = viel(x * 1.3 + wx * 2.3, y * 1.3 + wy * 2.3, n * 10 + 7), faser = 1 - Math.abs(2 * f - 1), q = clamp(1 - Math.hypot(x, y)), k = (j * N + i) * 4; d.data[k] = 236; d.data[k + 1] = 244; d.data[k + 2] = 255; d.data[k + 3] = 255 * (.16 + .84 * clamp((faser - .46) * 1.9) ** 1.4) * glatt(0, .8, q); } g.putImageData(d, 0, 0); return c; });
}
/** Weißer Rauch aus einem Augenwinkel: zieht nach außen und oben, wird breiter und löst sich auf. x, y: Austritt, R: Halbmesser der Iris, weit: Länge der Fahne in R. */
export function rauch(g: G, x: number, y: number, s: Seite, R: number, t: number, k: number, weit = 5.4): void {
  if (k <= 0) return; const F = fetzen(), n = 46; g.save(); g.globalCompositeOperation = 'screen'; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) { const j = i + (s > 0 ? 0 : 60), u = (t * (.34 + .16 * z(j, 1)) + i / n) % 1, L = R * weit * u, sch = Math.sin(u * 5.5 - t * 2.4 + z(j, 2) * 1.6) * R * .42 * u, X = x + s * (L * (.86 - .26 * u) + sch * .5), Y = y - L * (.10 + .50 * u) + sch, r = R * (.20 + 1.15 * u ** .9) * (.75 + .5 * z(j, 3));
    g.globalAlpha = clamp(k * (.44 * (1 - u) ** 1.2) * glatt(0, .08, u)); g.save(); g.translate(X, Y); g.rotate(s * (-.45 - .9 * u + (z(j, 4) - .5) * 1.4 + t * .5 * (z(j, 5) - .5))); g.scale(1.6, .85); g.drawImage(F[j % 4]!, -r, -r, 2 * r, 2 * r); g.restore(); }
  g.restore();
}

// ---- Augenstreifen
const OBEN: P[] = [[-1.70, .92], [-1.32, .46], [-.84, .04], [-.22, -.30], [.50, -.50], [1.15, -.62], [1.68, -.74]], UNTEN: P[] = [[1.68, -.74], [1.52, -.16], [1.12, .42], [.48, .80], [-.28, .93], [-1.04, .90], [-1.70, .92]];
export class Wolfsblick {
  readonly blatt: HTMLCanvasElement; private g: G; private fell: HTMLCanvasElement; private iris = iris(240); private faden = new Augenfilm(64, 64, true, ART); private augen: { x: number; y: number; s: Seite; R: number }[];
  private W: number; private H: number;
  constructor(W: number, H: number) { this.W = W; this.H = H; [this.blatt, this.g] = blatt(W, H); const R = W * .062; this.augen = [{ x: W / 2 + W * .225, y: H * .53, s: 1, R }, { x: W / 2 - W * .225, y: H * .53, s: -1, R }]; const [f, o] = blatt(W, H); this.fell = f; this.malFell(o); }
  /** Fell: große Büschel in Wuchsrichtung, vom Nasenrücken nach außen. Heller Fleck über jedem Auge und auf den Wangen wie in der Vorlage. */
  private malFell(g: G): void {
    const { W, H } = this, R = this.augen[0]!.R; g.fillStyle = '#04060b'; g.fillRect(0, 0, W, H); const B: { x: number; y: number; i: number }[] = []; for (let i = 0; i < 2600; i++) B.push({ x: (z(i, 1) - .5) * W * 1.06, y: (z(i, 2) * 1.3 - .15) * H, i }); const lauf = (b: { x: number; y: number }) => { const q = Math.abs(b.x) / R, v = (b.y - H * .53) / R, u = v > .55 + .22 * (q - W * .225 / R); return u ? 100 + q + v * .5 : q * .75 - v; }; B.sort((a, b) => lauf(b) - lauf(a)); // was weiter vorn im Wuchs liegt zuerst, die Spitzen decken den nächsten Ansatz
    for (const { x, y, i } of B) {
      const s = x < 0 ? -1 : 1, q = (Math.abs(x) - W * .225) / R, v = (y - H * .53) / R, mitte = clamp(1 - Math.abs(x) / (R * 1.5)), unten = v > .55 + .22 * q;
      // Wuchs: auf dem Nasenrücken nach oben, über den Augen nach oben außen, auf den Wangen nach außen unten
      const w = mitte > 0 ? -1.5 + (1 - mitte) * .6 : unten ? .42 - .12 * q + .25 * z(i, 3) : -.78 + .16 * q + .3 * (z(i, 3) - .5), dx = Math.cos(w) * s, dy = Math.sin(w), l = R * (.75 + 1.05 * z(i, 4)), b = R * (.03 + .062 * z(i, 5));
      const fleck = Math.exp(-(((q + .75 - .35 * (v + 1.2)) / .85) ** 2) - ((v + 1.28) / .42) ** 2), wange = unten ? glatt(.9, 1.5, v - .22 * q) * glatt(-2.4, -.8, q) : 0, licht = Math.exp(-Math.hypot(q * .7, v) * .75), hell = clamp(.10 + .16 * z(i, 6) + .62 * Math.max(fleck, wange * .8) + .22 * licht);
      const X = W / 2 + x, bx = -dy * b, by = dx * b, ex = X + dx * l, ey = y + dy * l, kx = X + dx * l * .5 + bx * 1.2 * s, ky = y + dy * l * .5 + by * 1.2 * s, form = (d: number) => { g.beginPath(); g.moveTo(X - bx * d, y - by * d); g.quadraticCurveTo(kx - bx * d, ky - by * d, ex, ey); g.quadraticCurveTo(kx + bx * d, ky + by * d, X + bx * d, y + by * d); g.fill(); };
      g.fillStyle = '#020307'; form(1.6); const f = misch('#0b1019', '#8793a2', hell), v2 = g.createLinearGradient(X, y, ex, ey); v2.addColorStop(0, misch(f, '#020307', .75)); v2.addColorStop(.55, f); v2.addColorStop(1, misch(f, '#dcecfa', .18 + .25 * licht)); g.fillStyle = v2; form(1);
    }
    // Nasenrücken und Rand liegen im Dunkeln
    const m = g.createLinearGradient(W / 2 - R * 2.2, 0, W / 2 + R * 2.2, 0); m.addColorStop(0, 'rgba(2,3,8,0)'); m.addColorStop(.5, 'rgba(2,3,8,.62)'); m.addColorStop(1, 'rgba(2,3,8,0)'); g.fillStyle = m; g.fillRect(0, 0, W, H);
    // Narbe über dem linken Auge, wie in der Vorlage: ein langer Riss und ein kurzer quer
    const a = this.augen[1]!, riss = (p: P[], d: number) => { const n = p.length - 1; for (const [k, f] of [[1.7, '#07060a'], [1, '#5b4a4e'], [.4, '#8d7577']] as const) { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => g.lineTo(a.x + x * R, a.y + (y - d * k * Math.sin(Math.PI * (i + .35) / (n + .7))) * R)); [...p].reverse().forEach(([x, y], i) => g.lineTo(a.x + (x + d * k * .8) * R, a.y + (y + d * k * Math.sin(Math.PI * (i + .35) / (n + .7))) * R)); g.closePath(); g.fill(); } };
    riss([[1.55, -2.0], [1.28, -1.5], [1.34, -1.2], [.98, -.86], [.80, -.62]], .065); riss([[.55, .95], [.36, 1.3], [.42, 1.6], [.12, 2.1]], .065); riss([[2.1, -1.55], [1.6, -1.38], [1.0, -1.28], [.5, -1.02]], .055);
  }
  /** t: Sekunden, auf: 0 geschlossen .. 1 offen, k: Leuchten. */
  male(t: number, auf: number, k: number): HTMLCanvasElement {
    const { g, W, H } = this; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.fell, 0, 0); g.fillStyle = `rgba(1,2,6,${.78 - .50 * k})`; g.fillRect(0, 0, W, H);
    for (const a of this.augen) { g.save(); g.translate(a.x, a.y); g.scale(a.s * a.R, a.R); this.auge(g, a.s, auf, k); g.restore(); }
    g.globalCompositeOperation = 'lighter'; for (const a of this.augen) for (const [r, h, f] of [[1.25, .20, '#ffffff'], [2.7, .24, '#a9cdec'], [5, .15, '#5b86b4']] as const) { const y = a.y + a.R * .2, v = g.createRadialGradient(a.x, y, 0, a.x, y, a.R * r); v.addColorStop(0, fa(f, h * k)); v.addColorStop(.45, fa(f, h * .4 * k)); v.addColorStop(1, fa(f, 0)); g.fillStyle = v; g.fillRect(a.x - a.R * r, y - a.R * r, 2 * a.R * r, 2 * a.R * r); }
    // Pupille und Lichtpunkte bleiben über dem Leuchten scharf
    g.globalCompositeOperation = 'source-over'; for (const a of this.augen) { g.save(); g.translate(a.x, a.y); g.scale(a.s * a.R, a.R); this.offen(g, auf); g.clip(); g.globalAlpha = clamp(k * 1.3); g.fillStyle = '#03060c'; g.beginPath(); g.arc(0, .02, .30, 0, TAU); g.fill(); g.scale(a.s, 1); glanz(g, .96); g.restore(); }
    for (const a of this.augen) { g.save(); this.faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, .8, .55 * k * auf, [.8, .9, 1], 0, 26, [{ x: a.x + a.s * a.R * .45, y: a.y - a.R * .30, s: a.s, R: a.R * .9 }]); g.restore(); }
    return this.blatt;
  }
  /** Rauch aus beiden Augen, darf über den Streifen hinaus: g liegt so, dass der Streifen bei (0, 0) beginnt. */
  dampf(g: G, t: number, k: number): void { for (const a of this.augen) rauch(g, a.x + a.s * a.R * 1.05, a.y - a.R * .20, a.s, a.R, t, k); }
  private lid(auf: number): P[] { const u = [...UNTEN].reverse(); return OBEN.map(([x, y], i): P => { const q = u[i]!; return [x + (q[0] - x) * (1 - auf) * .9, y + (q[1] - y) * (1 - auf) * .97]; }); }
  private offen(g: G, auf: number): void { g.beginPath(); kurve(g, this.lid(auf)); kurve(g, UNTEN, true); g.closePath(); }
  private auge(g: G, s: Seite, auf: number, k: number): void {
    // Schwarzer Lidrand, innen läuft er als Tränenrinne zur Schnauze, außen spitz nach oben
    g.fillStyle = '#010205'; g.beginPath(); kurve(g, [[-3.05, 2.1], [-2.35, 1.0], [-1.72, .22], [-1.02, -.36], [-.25, -.74], [.62, -.98], [1.45, -1.10], [2.55, -1.40]]); kurve(g, [[2.55, -1.40], [2.10, -.50], [1.52, .48], [.68, 1.10], [-.30, 1.24], [-1.25, 1.22], [-2.05, 1.40], [-3.05, 2.1]], true); g.fill();
    if (auf > .02) { g.save(); this.offen(g, auf); g.clip(); g.fillStyle = '#0a1420'; g.fillRect(-3, -2, 6, 4); const w = g.createRadialGradient(0, .1, .9, 0, .1, 1.9); w.addColorStop(0, `rgba(120,160,195,${.42 * k})`); w.addColorStop(1, 'rgba(20,34,52,0)'); g.fillStyle = w; g.fillRect(-3, -2, 6, 4);
      g.imageSmoothingQuality = 'high'; g.save(); g.scale(s, 1); g.drawImage(this.iris, -1.5, -1.48, 3, 3); g.restore();
      // Harter Schlagschatten des Oberlids, am Unterlid ein feuchter heller Saum
      const O = this.lid(auf); g.fillStyle = 'rgba(3,8,20,.66)'; g.beginPath(); kurve(g, O.map(([x, y]): P => [x, y - .5])); kurve(g, O.map(([x, y], i): P => [x, y + .10 + .26 * Math.sin(Math.PI * i / 6)]).reverse(), true); g.fill();
      const saum = g.createLinearGradient(-1.1, 0, 1.6, 0); saum.addColorStop(0, 'rgba(226,242,255,0)'); saum.addColorStop(.35, 'rgba(226,242,255,.8)'); saum.addColorStop(.75, 'rgba(226,242,255,.8)'); saum.addColorStop(1, 'rgba(226,242,255,0)'); g.strokeStyle = saum; g.lineWidth = .045; g.beginPath(); kurve(g, UNTEN.slice(1, 6).map(([x, y]): P => [x, y - .03])); g.stroke(); g.restore(); }
    // Schmales Kantenlicht auf dem unteren Lidrand
    const kante = g.createLinearGradient(-1.2, 0, 1.6, 0); kante.addColorStop(0, 'rgba(170,205,235,0)'); kante.addColorStop(.5, `rgba(170,205,235,${.5 * k})`); kante.addColorStop(1, 'rgba(170,205,235,0)'); g.strokeStyle = kante; g.lineWidth = .03; g.beginPath(); kurve(g, [[1.62, .22], [.70, 1.0], [-.30, 1.12], [-1.2, 1.10]]); g.stroke();
  }
}
