/** Gefährten als 3D-Modelle: gemeinsames Gerüst. Ein Modell formt sich je Blatt neu (`forme`), wird mit denselben Tuschelinien wie die Helden gezeichnet und bekommt über `form` dasselbe Licht der Szene (heldlicht.ts).
 *  Maße in Spielbildpunkten, geteilt durch PX. x: in Blickrichtung, y: nach oben, z: zum Betrachter, der Fuß steht im Ursprung. */
import * as T from 'three';
import { BLICK } from './haltung.ts';
import { gemeinsam, istNeuestes, neuesBild } from './held3d.ts';
import type { Zeichnung } from './heldlicht.ts';
import { Tusche } from './tusche.ts';
export const PX = 100;
/** Was die Figur gerade tut, jeweils 0 bis 1 (siehe gefaehrten.ts). */
export interface Tun { t: number; holt: number; los: number; au: number; aus: number; moment: number; lad: number; /** Eigene Geschwindigkeit in Bildpunkten je Bild. */ vx: number; vy: number }
export interface Rahmen { x: number; y: number; w: number; h: number }
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const stufe = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** Licht von links oben wie bei allen, dreht mit, wenn die Figur gespiegelt wird. */ const LICHT = { value: new T.Vector3() }; const NUR = { value: 0 }, ZEIT = { value: 0 };
/** Flache Farbflächen in zwei Tönen. farbe: GLSL, setzt `vec3 a` (im Licht), `b` (im Schatten), darf `c` nach dem Licht ändern (`nach`) und `vec4 glut` setzen (was selbst leuchtet, a: Stärke).
 *  Bekannt sind u (uv), n (Richtung), d (Licht 0/1), g (Glanz), p (Ort), vo (Ort im eigenen Maß des Teils), dazu flecken(vec3) von 0 bis 1. */
export const flaeche3d = (farbe: string, nach = '', uniforms: Record<string, { value: unknown }> = {}): T.ShaderMaterial => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { L: LICHT, nur: NUR, zeit: ZEIT, ...uniforms },
  vertexShader: 'varying vec3 vn,vp,vo;varying vec2 u;void main(){u=uv;vo=position;vp=(modelMatrix*vec4(position,1.)).xyz;vn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 vn,vp,vo;varying vec2 u;uniform vec3 L;uniform float nur,zeit;${Object.entries(uniforms).map(([k, v]) => `uniform ${typeof v.value === 'number' ? 'float' : (v.value as T.Vector3).isVector3 ? 'vec3' : 'vec4'} ${k};`).join('')}
float rau(float x){return fract(sin(x*91.7)*437.5);} float weichrau(float x){float i=floor(x),f=fract(x);return mix(rau(i),rau(i+1.),f*f*(3.-2.*f));}float r3(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.72)))*4375.85);}float flecken(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(r3(i),r3(i+e.yxx),f.x),mix(r3(i+e.xyx),r3(i+e.yyx),f.x),f.y),mix(mix(r3(i+e.xxy),r3(i+e.yxy),f.x),mix(r3(i+e.xyy),r3(i+e.yyy),f.x),f.y),f.z);}
void main(){vec3 n=normalize(vn),p=vp;if(!gl_FrontFacing)n=-n;float l=dot(n,L),d=smoothstep(-.02,.03,l-.08),g=dot(n,normalize(L+vec3(0.,.12,1.)));vec3 a=vec3(.2),b=vec3(.1);vec4 glut=vec4(0.);${farbe}
vec3 c=mix(b,a,d);${nach} if(nur>.5){gl_FragColor=vec4(glut.rgb*glut.a,glut.a);return;} gl_FragColor=vec4(mix(c,glut.rgb,min(1.,glut.a)*.92),1.);}` });

/** Fläche aus n × m Punkten, die sich jedes Bild neu formt. Sind die Ränder in Richtung n verbunden (`rund`), bekommt die Naht gemeinsame Richtungen. */
export class Haut {
  readonly mesh: T.Mesh; readonly P: Float32Array; private geo = new T.BufferGeometry(); private n: number; private m: number;
  constructor(n: number, m: number, uv: (i: number, j: number) => [number, number], mat: T.Material) {
    this.n = n; this.m = m; const U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { U.push(...uv(i, j)); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    this.P = new Float32Array((n + 1) * (m + 1) * 3); this.geo.setAttribute('position', new T.BufferAttribute(this.P, 3)); this.geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); this.geo.setIndex(I); this.mesh = new T.Mesh(this.geo, mat); this.mesh.frustumCulled = false;
  }
  fertig(): void { (this.geo.getAttribute('position') as T.BufferAttribute).needsUpdate = true; this.geo.computeVertexNormals(); const N = this.geo.getAttribute('normal') as T.BufferAttribute; for (let j = 0; j <= this.m; j++) { const a = j * (this.n + 1), b = a + this.n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
}
/** Schlauch entlang einer Linie: Stamm, Ranke, Arm, Schwanz, Seil. `lege` formt ihn, `ort` sagt danach, wo eine Stelle seiner Oberfläche liegt. uv: rundum 0 bis 1, längs `von` bis `bis`. */
export class Schlauch extends Haut {
  private F: Float32Array; private N: number; private R: number;
  constructor(n: number, ringe: number, mat: T.Material, von = 0, bis = 1) { super(n, ringe, (i, j) => [i / n, von + (bis - von) * j / ringe], mat); this.N = n; this.R = ringe; this.F = new Float32Array((ringe + 1) * 13); }
  /** linie: Punkt bei x von 0 bis 1. dick: Halbmesser bei x und Winkel w. vorn: Richtung, in die w = 0 am Anfang zeigt. */
  lege(linie: (x: number, o: T.Vector3) => unknown, dick: (x: number, w: number) => number, vorn = VORN, boden = -9): void {
    const { F, N, R, P } = this, a = t1, b = t2, t = t3, q = t4.copy(vorn), s = t5;
    for (let j = 0; j <= R; j++) { const x = j / R; linie(x, a); linie(Math.min(1, x + .5 / R), b); linie(Math.max(0, x - .5 / R), t); t.subVectors(b, t); if (t.lengthSq() < 1e-12) t.set(0, 1, 0); t.normalize(); q.addScaledVector(t, -q.dot(t)); if (q.lengthSq() < 1e-6) q.set(t.y, -t.x, 0); q.normalize(); s.crossVectors(t, q); F.set([a.x, a.y, a.z, t.x, t.y, t.z, q.x, q.y, q.z, s.x, s.y, s.z, dick(x, 0)], j * 13);
      for (let i = 0; i <= N; i++) { const w = (i % N) / N * 6.28318, r = dick(x, w), c = r * Math.cos(w), d = r * Math.sin(w), o = (j * (N + 1) + i) * 3; P[o] = a.x + q.x * c + s.x * d; P[o + 1] = Math.max(boden, a.y + q.y * c + s.y * d); P[o + 2] = a.z + q.z * c + s.z * d; } }
    this.fertig();
  }
  /** Stelle h Halbmesser von der Mitte, r: Richtung nach außen, l: Richtung längs. */
  ort(x: number, w: number, h: number, o: T.Vector3, r?: T.Vector3, l?: T.Vector3): T.Vector3 { const { F } = this, y = clamp(x) * this.R, j = Math.min(this.R - 1, Math.floor(y)), f = y - j, k = j * 13, v = (i: number): number => F[k + i]! + (F[k + 13 + i]! - F[k + i]!) * f, c = Math.cos(w), s = Math.sin(w), X = v(6) * c + v(9) * s, Y = v(7) * c + v(10) * s, Z = v(8) * c + v(11) * s, d = v(12) * h; r?.set(X, Y, Z); l?.set(v(3), v(4), v(5)); return o.set(v(0) + X * d, v(1) + Y * d, v(2) + Z * d); }
}
const VORN = new T.Vector3(0, 0, 1), t1 = new T.Vector3(), t2 = new T.Vector3(), t3 = new T.Vector3(), t4 = new T.Vector3(), t5 = new T.Vector3();
/** Mehrere feste Teile in einem Netz, mit harten Kanten. */
export function zusammen(T_: [T.BufferGeometry, T.Matrix4?][], hart = true): T.BufferGeometry { const P: number[] = [], N: number[] = [], U: number[] = []; for (const [g0, m] of T_) { const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); if (hart) g.computeVertexNormals(); const p = g.getAttribute('position').array, n = g.getAttribute('normal').array, u = g.getAttribute('uv')?.array ?? new Float32Array(p.length / 3 * 2); for (let i = 0; i < p.length; i++) { P.push(p[i]!); N.push(n[i]!); } for (let i = 0; i < u.length; i++) U.push(u[i]!); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return o; }
/** Gedrehter Körper aus Ringen [Höhe, Halbmesser] mit n Ecken, eine Ecke zeigt nach dreh. */
export const gedreht = (R: readonly (readonly [number, number])[], n: number, dreh = 0): T.BufferGeometry => { const P: number[] = [], q = (y: number, r: number, i: number) => { const w = dreh + i / n * 6.28318; return [r * Math.cos(w), y, r * Math.sin(w)]; }; for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [q(...R[j]!, i), q(...R[j]!, i + 1), q(...R[j + 1]!, i), q(...R[j + 1]!, i + 1)]; P.push(...a!, ...c!, ...b!, ...b!, ...c!, ...d!); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
/** Viele krumme Spitzen (Dornen, Zähne, Krallen) in einem Netz. uv.y: 0 am Ansatz, 1 an der Spitze. */
export class Spitzen {
  readonly mesh: T.Mesh; private geo = new T.BufferGeometry(); private P: Float32Array; private n: number;
  constructor(n: number, mat: T.Material) { this.n = n; this.P = new Float32Array(n * 13 * 3); const U: number[] = [], I: number[] = []; for (let k = 0; k < n; k++) { const o = k * 13; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; I.push(o + i, o + j, o + 6 + i, o + j, o + 6 + j, o + 6 + i, o + 6 + i, o + 6 + j, o + 12); } for (let i = 0; i < 13; i++) U.push(k / n, i < 6 ? 0 : i < 12 ? .5 : 1); } this.geo.setAttribute('position', new T.BufferAttribute(this.P, 3)); this.geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); this.geo.setIndex(I); this.mesh = new T.Mesh(this.geo, mat); this.mesh.frustumCulled = false; }
  /** a: Ansatz, r: wohin sie zeigt, l: wohin sie sich krümmt, L: Länge, d: halbe Breite. */
  setze(k: number, a: T.Vector3, r: T.Vector3, l: T.Vector3, L: number, d: number, krumm = .35): void { const { P } = this, s = t1.crossVectors(r, l).normalize(), q = t2.crossVectors(s, r), o = k * 39; for (let i = 0; i < 6; i++) { const w = i * 1.0472, c = Math.cos(w) * d, e = Math.sin(w) * d; for (let h = 0; h < 2; h++) { const f = h ? .52 : 1, H = h ? .5 * L : 0, B = h ? krumm * L * .22 : 0, z = o + (h * 6 + i) * 3; P[z] = a.x + r.x * H + q.x * (c * f + B) + s.x * e * f; P[z + 1] = a.y + r.y * H + q.y * (c * f + B) + s.y * e * f; P[z + 2] = a.z + r.z * H + q.z * (c * f + B) + s.z * e * f; } } P[o + 36] = a.x + r.x * L + q.x * krumm * L; P[o + 37] = a.y + r.y * L + q.y * krumm * L; P[o + 38] = a.z + r.z * L + q.z * krumm * L; }
  fertig(): void { (this.geo.getAttribute('position') as T.BufferAttribute).needsUpdate = true; this.geo.computeVertexNormals(); }
}
/** Feder je Zahl: kommt später an und schwingt über. */
export class Federn { readonly x: Float32Array; private v: Float32Array; private neu = true; constructor(n: number) { this.x = new Float32Array(n); this.v = new Float32Array(n); }
  zu(ziel: ArrayLike<number>, dt: number, f: (i: number) => number, d: number): void { if (this.neu) { this.neu = false; this.x.set(ziel); return; } const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < this.x.length; i++) { const w = f(i) * 6.283; let x = this.x[i]!, v = this.v[i]!; for (let k = 0; k < n; k++) { v += (w * w * (ziel[i]! - x) - 2 * d * w * v) * h; x += v * h; } this.x[i] = x; this.v[i] = v; } } }
/** Weiche Kurve durch Stützpunkte, gleichmäßig nach ihrer Nummer (nicht nach der Länge). */
export function kurve(P: ArrayLike<number>, t: number, o: T.Vector3): T.Vector3 { const n = P.length / 3, i = clamp(Math.floor(t), 0, n - 2), f = t - i, q = (k: number, c: number): number => k < 0 ? 2 * P[c]! - P[3 + c]! : k >= n ? 2 * P[(n - 1) * 3 + c]! - P[(n - 2) * 3 + c]! : P[k * 3 + c]!, c = (c: number): number => { const a = q(i - 1, c), b = q(i, c), d = q(i + 1, c), e = q(i + 2, c); return b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }; return o.set(c(0), c(1), c(2)); }
/** Zahl aus einer Reihe, dazwischen weich. */
export const aus = (R: readonly number[], t: number): number => { const i = clamp(Math.floor(t), 0, R.length - 2), f = clamp(t - i), a = R[Math.max(0, i - 1)]!, b = R[i]!, d = R[i + 1]!, e = R[Math.min(R.length - 1, i + 2)]!; return b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); };

export abstract class Modell3D {
  protected scene = new T.Scene(); private tusche = new Tusche(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); private wurf = 0; private zuletzt = -1;
  /** Ausgebaut: gleicher Körper, kräftigeres Leuchten. */ readonly stark: boolean;
  constructor(stark: boolean, kante: [number, number, number]) { this.stark = stark; this.tusche.kante.set(...kante); }
  /** Formt das Modell für dieses Blatt, dt: Zeit seit dem letzten. */ protected abstract forme(q: Tun, dt: number): void;
  /** Leuchtende Stellen in Modellmaßen mit ihrer Größe in Bildpunkten, die erste ist die wichtigste. */ protected abstract lichter(): [T.Vector3, number][];
  /** Zeichnet erst die Figur, dann nur ihr Leuchten. Jedes Bild gilt bis zum nächsten, `lege` benutzt es sofort. */
  male(q: Tun, S: number, a: Rahmen, flip: number, lege: (licht: boolean, c: HTMLCanvasElement) => void): void {
    const r = gemeinsam(), W = Math.round(a.w * S), H = Math.round(a.h * S), c = this.cam, dt = this.zuletzt < 0 ? 0 : clamp(q.t - this.zuletzt, 0, .15); this.zuletzt = q.t; if (r.domElement.width !== W || r.domElement.height !== H) { r.setPixelRatio(1); r.setSize(W, H, false); }
    this.forme(q, dt); LICHT.value.set(-.52 * flip, .62, .58).normalize(); ZEIT.value = q.t % 100; NUR.value = 0;
    c.left = -a.x / PX; c.right = (a.w - a.x) / PX; c.top = a.y / PX; c.bottom = (a.y - a.h) / PX; c.position.set(0, 20 * Math.sin(BLICK), 20 * Math.cos(BLICK)); c.rotation.set(-BLICK, 0, 0); c.updateProjectionMatrix(); neuesBild();
    this.tusche.male(r, this.scene, c, W, H, Math.max(1, S * .8), 0, this.wurf++ % 97); const l = r.domElement as Zeichnung, nr = neuesBild(); l.form = () => { if (istNeuestes(nr)) this.tusche.formbild(r); return l; }; lege(false, l);
    neuesBild(); l.form = undefined; NUR.value = 1; r.setRenderTarget(null); r.clear(); r.render(this.scene, c); NUR.value = 0; lege(true, l);
  }
  stelle(i: number): [number, number, number] | null { const q = this.lichter()[i]; if (!q) return null; const [p, r] = q; return [p.x * PX, -(p.y * Math.cos(BLICK) - p.z * Math.sin(BLICK)) * PX, r]; }
  /** Gibt frei, was sie in der Grafikkarte belegt. */ frei(): void { this.scene.traverse(o => { (o as T.Mesh).geometry?.dispose(); }); }
}
