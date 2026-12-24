/** Bewegliche Figur aus einem Bild des Auftraggebers: Teile (Arme, Kopf, Gewand, Scherben …) sind Netze an Knochen, gebaut mit `tools/art/puppen/bauen.py`.
 *  Nichts wird nachgezeichnet. Eine Haltung sagt je Knochen nur Drehung (Grad), Versatz und Streckung. Alle Orte in Bildpunkten der Vorlage. */
import { ladeBild } from './intro.ts';
export type P = [number, number];
interface Teil { name: string; v: number[]; u: number[]; t: number[]; k: number[]; g: number[] }
export interface Puppennetz { w: number; h: number; fuss: number[]; knochen: Record<string, (string | number | null)[]>; teile: Teil[] }
/** Drehung in Grad, Versatz x und y (im Raum des Elternknochens), Streckung x und y. */
export interface Glied { r?: number; x?: number; y?: number; sx?: number; sy?: number }
export type Haltung = Record<string, Glied>;
/** Was ein gezeichnetes Blatt über die Haltung hinaus kann. */
export interface Extra {
  /** Kleiner gezeichnet, damit weite Haltungen in die Fläche passen (1 ist normal), der Zeichner vergrößert es wieder. */ fern?: number;
  /** Verkürzung wie in einer Weitwinkelaufnahme: Was nahe am Ort liegt (Knochen, Punkt der Vorlage, Umkreis, Stärke), kommt der Kamera entgegen. */ linsen?: [string, P, number, number][];
  /** Wischbild: Die Figur wird in Bahnen von der Haltung `aus` her nachgezogen, `k` wie weit zurück. */ wisch?: { aus: Haltung; k: number };
  /** Klinge oder Keule zieht einen gemalten Bogen: Ort außen und innen, Haltungen von der ersten bis zur letzten. */ bogen?: { knochen: string; aussen: P; innen: P; aus: Haltung; farbe: string; kern: string; von: number; bis: number };
}
type M = [number, number, number, number, number, number];
const mal = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
export const stufe = (a: number, b: number, x: number): number => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Mischt zwei Haltungen Glied für Glied. */
export function misch(a: Haltung, b: Haltung, k: number): Haltung {
  if (k <= 0) return a; if (k >= 1) return b; const o: Haltung = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const p = a[n] ?? {}, q = b[n] ?? {}, z = (f: keyof Glied, d = 0) => (p[f] ?? d) + ((q[f] ?? d) - (p[f] ?? d)) * k; o[n] = { r: z('r'), x: z('x'), y: z('y'), sx: z('sx', 1), sy: z('sy', 1) }; }
  return o;
}
/** Legt eine Haltung auf eine andere drauf (Atmen, Zittern). */
export function dazu(a: Haltung, b: Haltung): Haltung { const o = { ...a }; for (const n in b) { const p = a[n] ?? {}, q = b[n]!; o[n] = { r: (p.r ?? 0) + (q.r ?? 0), x: (p.x ?? 0) + (q.x ?? 0), y: (p.y ?? 0) + (q.y ?? 0), sx: (p.sx ?? 1) * (q.sx ?? 1), sy: (p.sy ?? 1) * (q.sy ?? 1) }; } return o; }

export class Puppe {
  readonly c = document.createElement('canvas'); private g = this.c.getContext('2d')!; private gc = document.createElement('canvas'); private gl?: WebGL2RenderingContext; private n = 0; private ort!: WebGLBuffer; private namen: string[]; private pos: Float32Array; private mat = new Map<string, M>(); private al!: WebGLUniformLocation; private von: { name: string; a: number; n: number }[] = [];
  readonly N: Puppennetz; readonly klein: number;
  constructor(N: Puppennetz, klein: number) { this.N = N; this.klein = klein; this.namen = Object.keys(N.knochen); this.pos = new Float32Array(N.teile.reduce((s, t) => s + t.v.length, 0)); }
  /** Gibt Zeichner und Leinwände frei, `lade` baut sie neu. */
  frei(): void { this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gc = document.createElement('canvas'); this.c.width = this.c.height = 1; this.von = []; }
  async lade(bild: string): Promise<void> {
    const b = await ladeBild(bild); this.von = []; const N = this.N, gl = this.gl = this.gc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true })!;
    const sh = (a: number, s: string) => { const x = gl.createShader(a)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a,b; out vec2 v; uniform vec2 g; void main(){ v=b/g; gl_Position=vec4(a,0.,1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float; in vec2 v; out vec4 o; uniform sampler2D t; uniform float al; void main(){ o=texture(t,v)*al; }')); gl.linkProgram(p); gl.useProgram(p);
    gl.uniform2f(gl.getUniformLocation(p, 'g'), N.w, N.h); this.al = gl.getUniformLocation(p, 'al')!;
    const puf = (n: string, d: Float32Array | null) => { const q = gl.createBuffer()!, l = gl.getAttribLocation(p, n); gl.bindBuffer(gl.ARRAY_BUFFER, q); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return q; };
    puf('b', new Float32Array(N.teile.flatMap(t => t.u))); this.ort = puf('a', null); const ix: number[] = []; let o = 0; for (const t of N.teile) { this.von.push({ name: t.name, a: ix.length, n: t.t.length }); for (const i of t.t) ix.push(i + o); o += t.v.length / 2; } this.n = ix.length;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** Wo ein Punkt der Vorlage jetzt liegt, vom Fußpunkt aus in Kampfgröße. */
  punkt(knochen: string, p: P): P { const m = this.mat.get(knochen)!, [X, Y] = this.woelbe(m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]); return [(X - this.N.fuss[0]!) * this.klein, (Y - this.N.fuss[1]!) * this.klein]; }
  /** Drehung eines Knochens im Bild, in Grad. */
  winkel(knochen: string): number { const m = this.mat.get(knochen)!; return Math.atan2(m[1], m[0]) * 180 / Math.PI; }
  private linsen: number[][] = [];
  private woelbe(X: number, Y: number): P { for (const [x, y, r, k] of this.linsen as [number, number, number, number][]) { const d = ((X - x) ** 2 + (Y - y) ** 2) / (r * r); if (d < 1) { const f = 1 + k * (1 - d) ** 2; X = x + (X - x) * f; Y = y + (Y - y) * f; } } return [X, Y]; }
  stelle(H: Haltung): void {
    this.mat.clear(); for (const n of this.namen) { const [e, x, y] = this.N.knochen[n] as [string | null, number, number], h = H[n] ?? {}, w = (h.r ?? 0) * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), a = h.sx ?? 1, b = h.sy ?? 1, m: M = [c * a, s * a, -s * b, c * b, 0, 0]; m[4] = x + (h.x ?? 0) - m[0] * x - m[2] * y; m[5] = y + (h.y ?? 0) - m[1] * x - m[3] * y; this.mat.set(n, e ? mal(this.mat.get(e)!, m) : m); }
  }
  /** Zeichnet die Haltung in Kampfgröße. box: Fläche mit Fußpunkt, sicht: Deckkraft je Teil (0 lässt es weg). */
  male(H: Haltung, S: number, box: { x: number; y: number; w: number; h: number }, sicht: Record<string, number> = {}, X_: Extra = {}): HTMLCanvasElement {
    const fern = X_.fern ?? 1; const W = Math.round(box.w * S), Hh = Math.round(box.h * S), gl = this.gl!, m = this.klein * S * fern, ox = box.x * S - this.N.fuss[0]! * m, oy = box.y * S - this.N.fuss[1]! * m;
    if (this.c.width !== W || this.c.height !== Hh) { this.c.width = this.gc.width = W; this.c.height = this.gc.height = Hh; }
    const a = this.pos, orte = (h: Haltung): Float32Array => {
      this.stelle(h); const Q = this.namen.map(n => this.mat.get(n)!), z = new Float32Array(a.length); let o = 0;
      for (const t of this.N.teile) for (let i = 0; i < t.v.length; i += 2) { const x = t.v[i]!, y = t.v[i + 1]!, j = i / 2 * 3; let X = 0, Y = 0; for (let q = 0; q < 3; q++) { const g = t.g[j + q]!; if (!g) continue; const K = Q[t.k[j + q]!]!; X += g * (K[0] * x + K[2] * y + K[4]); Y += g * (K[1] * x + K[3] * y + K[5]); } z[o++] = X; z[o++] = Y; }
      return z;
    };
    let weg: P[] = []; const B = X_.bogen, N_ = 14; let innen: P[] = [];
    const roh = (n: string, p: P): P => { const M = this.mat.get(n)!; return [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]]; };
    if (B) for (let i = 0; i <= N_; i++) { this.stelle(misch(B.aus, H, B.von + (B.bis - B.von) * i / N_)); weg.push(roh(B.knochen, B.aussen)); innen.push(roh(B.knochen, B.innen)); }
    const w = X_.wisch, stufen = w ? [.33, .66, 1].map(k => orte(misch(H, w.aus, w.k * k))) : [], jetzt = orte(H);
    if (w) for (let i = 0; i < jetzt.length; i += 2) {
      // Bahnen quer zur Bewegung: manche Streifen hängen weit zurück, andere sind schon da
      const l = stufen[2]!, dx = l[i]! - jetzt[i]!, dy = l[i + 1]! - jetzt[i + 1]!, d = Math.hypot(dx, dy); if (d < 14) continue;
      const quer = (jetzt[i]! * -dy + jetzt[i + 1]! * dx) / d, n = Math.sin(quer * .071 + 1.3) * .6 + Math.sin(quer * .163) * .4, k = Math.max(0, n - .1) / .9 * Math.min(1, d / 90), v = k * 3, j = Math.min(2, Math.floor(v)), f = v - j, von = j ? stufen[j - 1]! : jetzt, zu = stufen[j]!;
      jetzt[i] = von[i]! + (zu[i]! - von[i]!) * f; jetzt[i + 1] = von[i + 1]! + (zu[i + 1]! - von[i + 1]!) * f;
    }
    this.linsen = (X_.linsen ?? []).map(([n, p, r, k]) => [...roh(n, p), r, k]); for (let i = 0; i < jetzt.length; i += 2) { const [X, Y] = this.woelbe(jetzt[i]!, jetzt[i + 1]!); a[i] = (X * m + ox) / W * 2 - 1; a[i + 1] = 1 - (Y * m + oy) / Hh * 2; }
    weg = weg.map(p => this.woelbe(...p)); innen = innen.map(p => this.woelbe(...p));
    gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindBuffer(gl.ARRAY_BUFFER, this.ort); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    for (const v of this.von) { const al = sicht[v.name] ?? 1; if (al <= 0) continue; gl.uniform1f(this.al, al); gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_SHORT, v.a * 2); }
    const g = this.g; g.clearRect(0, 0, W, Hh);
    if (B) { // Der Bogen der Waffe: vorn breit, hinten spitz, in Bahnen ausgefranst
      const pt = (i: number, k: number): P => { const u = i / N_, d = Math.min(1, u * 1.15) ** 1.4, q = .5 + (k - .5) * d, A = weg[i]!, I = innen[i]!; return [(I[0] + (A[0] - I[0]) * q) * m + ox, (I[1] + (A[1] - I[1]) * q) * m + oy]; };
      const band = (a: number, b: number, ab: number, farbe: string, al: number) => { g.globalAlpha = al; g.fillStyle = farbe; g.beginPath(); for (let i = ab; i <= N_; i++) g.lineTo(...pt(i, b)); for (let i = N_; i >= ab; i--) g.lineTo(...pt(i, a)); g.closePath(); g.fill(); };
      band(0, 1, 2, B.farbe, .82); band(.62, .98, 4, B.kern, .95); for (let j = 0; j < 7; j++) { const k = .06 + j * .135; band(k, k + .035 + .03 * (j % 3), 3 + (j * 5) % 7, j % 3 ? '#0a0a08' : B.kern, .85); } g.globalAlpha = 1;
    }
    g.drawImage(this.gc, 0, 0); return this.c;
  }
}
