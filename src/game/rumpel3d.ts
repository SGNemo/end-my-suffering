/** Rumpelstilzchen: Boss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  hageres Männchen, spitze Ohren, langes strohiges Haar, zerrissenes dunkles Hemd, barfuß, zwischen den Händen ein Goldfaden. Deutlich kleiner als die Helden (GROESSE). */
import { Held3D } from './held3d.ts';
import { RUMPEL_AUGEN } from './intro_rumpel.ts';
import { bemale, type Tracht } from './prinz.ts';
import { Stoffbild, straehnen, stufe } from './modell.ts';
import BLATT from './modell/rumpel.json' with { type: 'json' };
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), v = (a: V) => new T.Vector3(...a);
/** Maßstab gegen die Helden. */ export const GROESSE = .70;

const P0: Pose = { x: 0, y: -12, h: [0, -.24, -.06], hr: [4, 18, 0], cr: [-6, 42, 5], kr: [6, 4, 13], fr: [-.17, 0, .04], frr: [-26, 0, 0], fl: [.17, 0, -.02], flr: [28, 0, 0], g: [-.20, .93, .40], az: 84, el: 8, ro: 0, l: [.22, .96, .42], lf: 0, sep: .36, er: [-1, -.35, -.3], elb: [1, -.35, -.3], faust: .55, wut: 0 };
/** Haltungen: gebückt mit gespanntem Faden, Faden reißen, getroffen. */
export const R_POSEN = {
  ruhe: P0,
  zieh: { ...P0, h: [0, -.18, 0], cr: [-10, 22, -4], kr: [-4, 2, 8], g: [-.52, 1.16, .30], lf: 1, l: [.50, .92, .34], faust: 1 },
  /** Spinnt: eine Hand zieht den Faden vom Rad, die andere führt ihn. */
  spinn: { ...P0, h: [-.02, -.32, -.08], hr: [8, -14, 0], cr: [14, -8, 5], kr: [12, -22, 10], g: [-.42, .84, .38], lf: 1, l: [.12, .74, .44], faust: .9 },
  /** Der Faden ist gerissen: sackt zusammen, Kopf hängt. */
  matt: { ...P0, h: [0, -.40, -.02], hr: [14, 12, 0], cr: [30, 14, 6], kr: [24, 10, 16], g: [-.26, .52, .34], el: -60, lf: 1, l: [.26, .50, .34], faust: .1 },
  zuck: { ...P0, h: [.04, -.18, -.08], hr: [14, -4, 5], cr: [10, -6, 9], kr: [16, -8, 14], g: [-.34, 1.1, .22], lf: 1, l: [.38, 1.16, .2], faust: .2 },
  // Peitsche: ganz weggedreht, dann schnellt er vor
  holt: { ...P0, y: 34, h: [.04, -.30, -.08], hr: [20, 6, 0], cr: [46, -4, 10], kr: [-40, 0, 6], fr: [-.24, 0, .16], fl: [.26, 0, -.14], g: [-.56, 1.42, -.26], az: -90, el: 20, lf: 1, l: [.50, 1.30, -.20], faust: 1, wut: 1 },
  peitscht: { ...P0, y: -70, h: [0, -.32, .16], hr: [0, 14, 0], cr: [-26, 34, 0], kr: [0, 0, 0], fr: [-.12, 0, .48], fl: [.14, 0, -.46], flr: [20, 46, 0], g: [-.06, 1.04, .84], az: 0, el: 10, lf: 1, l: [.36, .92, -.46], faust: 1, wut: 1 },
  // Stampfen: Hocke, Sprung mit angezogenen Beinen, Aufprall
  hockt: { ...P0, y: -40, h: [0, -.56, -.04], hr: [0, 30, 0], cr: [0, 72, 0], kr: [0, 6, 0], fr: [-.28, 0, .10], frr: [-34, 0, 0], fl: [.28, 0, .06], flr: [34, 0, 0], g: [-.46, .40, .10], lf: 1, l: [.46, .40, .10], faust: 1, wut: 1 },
  springt: { ...P0, y: -46, h: [0, .02, 0], hr: [0, -10, 0], cr: [0, -22, 0], kr: [0, 18, 0], fr: [-.26, .56, .18], frr: [-30, 20, 0], fl: [.26, .50, .10], flr: [30, 20, 0], g: [-.52, 1.70, -.04], az: -90, el: 10, lf: 1, l: [.52, 1.70, -.04], faust: 1, wut: 1 },
  stampft: { ...P0, y: -48, h: [0, -.50, .02], hr: [0, 24, 0], cr: [0, 58, 0], kr: [0, 10, 0], fr: [-.20, 0, .34], frr: [-20, 0, 0], fl: [.30, 0, -.24], flr: [40, 10, 0], g: [-.56, .82, -.26], az: -110, el: 20, lf: 1, l: [.56, .82, -.26], faust: 1, wut: 1 },
  // Wutanfall: von einem Bein aufs andere, Fäuste in der Luft
  tobt1: { ...P0, y: -14, h: [.10, -.14, 0], cr: [10, 6, 16], kr: [14, 4, 22], fr: [-.24, .38, .12], frr: [-30, 20, 0], fl: [.16, 0, 0], g: [-.46, 1.60, .10], az: -90, el: 30, lf: 1, l: [.46, .96, .26], faust: 1, wut: 1 },
  tobt2: { ...P0, y: -14, h: [-.10, -.14, 0], cr: [-10, 6, -16], kr: [-14, 4, -18], fr: [-.16, 0, 0], fl: [.24, .38, .12], flr: [30, 20, 0], g: [-.46, .96, .26], az: -90, el: -10, lf: 1, l: [.46, 1.60, .10], faust: 1, wut: 1 },
  greift: { ...P0, y: -66, h: [0, -.26, .12], hr: [0, 16, 0], cr: [0, 40, 0], kr: [0, 0, 8], fr: [-.12, 0, .34], fl: [.16, 0, -.34], flr: [20, 40, 0], g: [-.16, 1.18, .74], az: -90, el: 0, lf: 1, l: [.18, 1.06, .70], faust: 0 },
  jubelt: { ...P0, y: -18, h: [0, -.02, 0], cr: [0, -20, 0], kr: [0, -24, 8], fr: [-.16, .30, .08], frr: [-30, 30, 0], fl: [.14, .04, 0], flr: [20, 20, 0], g: [-.50, 1.66, .06], az: -90, el: 8, lf: 1, l: [.50, 1.66, .06], faust: .9 },
  treff1: { ...P0, y: 10, h: [.10, -.16, -.18], hr: [0, -20, 8], cr: [10, -36, 18], kr: [20, -40, 24], fr: [-.12, .10, .30], frr: [-10, -30, 0], fl: [.22, 0, -.20], g: [-.56, 1.34, .16], az: -90, el: 20, lf: 1, l: [.54, 1.40, 0], faust: 0 },
  treff2: { ...P0, y: -20, h: [.06, -.52, -.10], hr: [0, 20, 0], cr: [16, 66, -10], kr: [20, 40, -20], fr: [-.26, 0, .20], fl: [.28, 0, -.16], g: [-.44, .34, .30], lf: 1, l: [.26, 1.0, .36], faust: .3 },
  // Ende wie im Märchen: ein Fuß steckt, er zerrt mit beiden Händen am anderen
  zerrt: { ...P0, y: -10, h: [-.02, -.42, -.10], hr: [0, 0, -8], cr: [0, 18, -6], kr: [0, -18, 10], fr: [-.04, 0, .02], frr: [-10, 0, 0], fl: [.30, .62, .34], flr: [30, -30, 0], g: [.14, .74, .44], az: 90, el: 0, lf: 1, l: [.38, .78, .36], faust: 1, wut: 1 },
  zerrt2: { ...P0, y: -10, h: [-.04, -.36, -.18], hr: [0, -16, -14], cr: [0, -14, -12], kr: [0, -46, 14], fr: [-.04, 0, .06], frr: [-10, 0, 0], fl: [.36, .92, .30], flr: [30, -50, 0], g: [.18, 1.02, .38], az: 90, el: 0, lf: 1, l: [.44, 1.06, .30], faust: 1, wut: 1 },
} satisfies Record<string, Pose>;
/** Steht nie still: tritt von einem Fuß auf den anderen, der Kopf zuckt. Alle paar Sekunden packt ihn ein kurzer Wutanfall. */
export function rumpelRuhe(t: number): Pose {
  const u = t % 8.9 - 7.7; if (u > 0) return Math.floor(u * 6) % 2 ? R_POSEN.tobt1 : R_POSEN.tobt2;
  const R = R_POSEN.ruhe, w = Math.sin(t * 5), ruck = Math.floor(t * 1.3) % 3 - 1; return { ...R, h: [R.h[0] + .035 * Math.sign(w), R.h[1] + .02 * Math.abs(w), R.h[2]], cr: [R.cr[0], R.cr[1] + 2 * w, R.cr[2] + 5 * Math.sign(w)], kr: [R.kr[0] + 16 * ruck, R.kr[1], R.kr[2] - 7 * ruck], fr: [R.fr[0], w > .3 ? .05 : 0, R.fr[2]], fl: [R.fl[0], w < -.3 ? .05 : 0, R.fl[2]] };
}

type RGB = [number, number, number];
const HAUT: RGB = [176, 134, 102], RUNZEL: RGB = [78, 52, 38], HNAHT: RGB = [24, 20, 18];
/** Hier ist der Stoff weggerissen, die Stelle wird durchsichtig (loecher). */ const WEG: RGB = [255, 0, 255];
const zacke = (a: number, n = 1) => .5 + .5 * Math.sin(a * 5 + n) * Math.sin(a * 11 + n * 2.3) + .25 * Math.sin(a * 23 + n);
/** Sehnen und Falten längs der Glieder. a: Winkel ums Glied, l: Strecke daran entlang. */
const sehne = (a: number, l: number): RGB => { const q = a * 2.2 + .5 * Math.sin(l * 13); return Math.abs(q - Math.round(q)) < .055 && Math.sin(l * 31 + Math.round(q) * 2.1) > -.35 ? RUNZEL : HAUT; };
const hemd = (B: Stoffbild, p: T.Vector3): RGB => { const x = Math.abs(p.x), a = Math.atan2(p.y - 1.36, p.z); if (x > .345 + .06 * zacke(a, p.x > 0 ? 1 : 4)) return WEG;
  if (p.z > 0 && p.y > 1.36 && x < (p.y - 1.36) * .36 + .008 * Math.sin(p.y * 90)) return x < .003 || Math.abs(Math.abs(x - .05) - .3 * (p.y - 1.42)) < .002 ? RUNZEL : HAUT;
  if (Math.abs(x - .055 - .12 * (1.3 - p.y) - .012 * Math.sin(p.y * 40)) < .0022 && p.y < 1.33 || Math.abs(x - .155) < .002 && p.y > 1.2) return HNAHT; return p.z > 0 && x < .19 ? B.farbe('hemd', .5 + p.x / .36, (1.45 - p.y) / .52) : B.farbe('hemdh', x < .19 ? .5 + p.x / .36 : (x - .19) / .2, x < .19 ? (1.45 - p.y) / .5 : .5 + a / 6.4); };
const hose = (B: Stoffbild, p: T.Vector3): RGB => { const s = p.x > 0 ? 1 : -1, a = Math.atan2(p.x - s * .09, p.z); if (p.y < .53 + .05 * zacke(a, s)) return WEG; return B.farbe('hose', Math.abs(a) / Math.PI, 1 - (p.y - .48) / .5); };
const HAAR = { licht: 0xd4bb70, schatten: 0x7a6433, verlauf: straehnen('#5c461e'), kurz: [
  [.030, [-40, 88, 1.0], [-58, 62, 1.17], [-70, 34, 1.30], [-72, 6, 1.36], [-66, -20, 1.42]], [.030, [30, 88, 1.0], [52, 62, 1.17], [68, 34, 1.30], [72, 6, 1.36], [68, -22, 1.42]], [.016, [-10, 86, 1.02], [-34, 62, 1.19], [-46, 34, 1.26], [-48, 6, 1.24], [-40, -30, 1.22]], [.013, [10, 86, 1.02], [30, 62, 1.19], [42, 36, 1.27], [46, 10, 1.26], [42, -16, 1.24]],
  [.034, [-4, 88, 1.0], [-16, 72, 1.16], [-32, 56, 1.24], [-52, 32, 1.30], [-60, 0, 1.36]], [.034, [6, 88, 1.0], [20, 72, 1.16], [36, 56, 1.24], [54, 30, 1.31], [62, -2, 1.36]], [.022, [0, 88, 1.0], [-6, 74, 1.17], [-16, 58, 1.24], [-32, 38, 1.29], [-36, 14, 1.28]], [.022, [2, 88, 1.0], [12, 74, 1.17], [22, 60, 1.24], [36, 42, 1.29], [40, 20, 1.29]],
  [.032, [-4, 88, 1.0], [-14, 74, 1.14], [-24, 58, 1.20], [-32, 28, 1.24]], [.030, [0, 88, 1.0], [-3, 74, 1.14], [-7, 58, 1.21], [-12, 31, 1.26]], [.030, [2, 88, 1.0], [8, 74, 1.14], [13, 58, 1.21], [17, 25, 1.27]], [.032, [4, 88, 1.0], [18, 74, 1.14], [28, 58, 1.20], [35, 29, 1.25]],
  [.010, [6, 86, 1.02], [8, 64, 1.20], [12, 42, 1.30], [13, 24, 1.31], [9, 4, 1.32]], [.036, [180, 80, 1.0], [-92, 50, 1.22], [-94, 8, 1.40], [-98, -20, 1.62]], [.036, [180, 80, 1.0], [92, 50, 1.22], [94, 8, 1.40], [98, -20, 1.62]],
  [.012, [-120, 70, 1.05], [-86, 48, 1.32], [-88, 40, 1.62], [-92, 26, 2.0]], [.012, [120, 70, 1.05], [84, 50, 1.32], [88, 44, 1.58], [94, 32, 1.95]], [.010, [180, 80, 1.05], [-110, 74, 1.25], [-100, 66, 1.50], [-96, 52, 1.72]], [.010, [170, 80, 1.05], [70, 78, 1.25], [84, 72, 1.46], [92, 58, 1.70]], [.012, [150, 60, 1.05], [100, 20, 1.45], [100, 0, 1.8], [98, -8, 2.25]], [.012, [-150, 60, 1.05], [-100, 22, 1.45], [-100, 2, 1.8], [-98, -10, 2.2]] ] as [number, ...V[]][], lang: [[-70, 0.013, 0.27, 1.2], [71, 0.012, 0.306, 1.3], [-84, 0.014, 0.36, 3.4], [85, 0.014, 0.396, 3.6], [-83, 0.0168, 0.405, 0.95], [-74, 0.0168, 0.462, 2.12], [74, 0.0168, 0.421, 0.85], [83, 0.0168, 0.48, 2.02], [-97, 0.0258, 0.421, 1.95], [-88, 0.0258, 0.48, 3.12], [88, 0.0258, 0.453, 1.95], [97, 0.0258, 0.517, 3.12], [-111, 0.028, 0.47, 2.55], [-102, 0.028, 0.536, 3.72], [102, 0.028, 0.502, 2.75], [111, 0.028, 0.573, 3.92], [-118, 0.022, 0.414, 4.8], [119, 0.022, 0.432, 5.0], [-135, 0.0325, 0.502, 2.15], [-126, 0.0325, 0.573, 3.32], [126, 0.0325, 0.534, 2.25], [135, 0.0325, 0.61, 3.42], [-144, 0.024, 0.504, 3.9], [145, 0.024, 0.468, 4.2], [-161, 0.0347, 0.534, 0.75], [-152, 0.0347, 0.61, 1.92], [152, 0.0347, 0.551, 0.85], [161, 0.0347, 0.628, 2.02]] as [number, number, number, number][] };

const flach = (hell: number, dunkel: number, zusatz = '') => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { L: { value: v([-.52, .62, .58]).normalize() }, a: { value: new T.Color(hell).convertLinearToSRGB() }, b: { value: new T.Color(dunkel).convertLinearToSRGB() } },
  vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 n;varying vec2 u;uniform vec3 L,a,b;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=step(.35,dot(N,L));vec3 c=mix(b,a,d);${zusatz}gl_FragColor=vec4(c,1.);}` });
const HAUTFARBE: [number, number] = [0xb08666, 0x5f4433];
const flaeche = (n: number, m: number, f: (u: number, w: number) => V) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { P.push(...f(i / n, j / m)); U.push(i / n, j / m); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
/** Langes spitzes Ohr, s: Seite. Zeigt nach außen und etwas nach oben. */
const ohr = (s: number) => { const g = new T.Group(); g.add(new T.Mesh(flaeche(20, 18, (u, w) => { const a = u * Math.PI * 2, b = .030 * Math.sin(Math.PI * Math.min(1, w * .62 + .34)) ** .8 * (1 - w ** 3) + .0006; return [s * (.170 * w), .030 * w * w + Math.sin(a) * b, Math.cos(a) * b * .32 - .030 * w]; }), flach(...HAUTFARBE, 'float m=abs(u.x-.02-step(.5,u.x)*.96);c=mix(c,vec3(.30,.19,.14),step(.06,u.x)*step(u.x,.17)*step(.18,u.y)*step(u.y,.80));')));
  return g; };
/** Bloßer Fuß: langer Rist, fünf Zehen. Ursprung am Knöchel. */
const fuss = (s: number) => { const g = new T.Group(), m = flach(...HAUTFARBE), K = (x: number, y: number, z: number, a: number, b: number, c: number) => { const o = new T.Mesh(new T.SphereGeometry(1, 16, 12), m); o.position.set(x, y, z); o.scale.set(a, b, c); g.add(o); };
  g.add(new T.Mesh(flaeche(20, 14, (u, w) => { const a = u * Math.PI * 2, z = -.045 + .185 * w, b = .030 + .020 * Math.sin(w * 2.4), h = .058 * (1 - w) ** .8 + .016, c = Math.sin(a), k = w > .93 ? .7 : 1; return [Math.cos(a) * b * k + s * .006 * w, -.093 + (c > 0 ? c * h * 1.15 : c * .002) * k, z]; }), m));
  K(0, -.066, -.035, .030, .028, .032); K(0, -.035, 0, .033, .05, .036);
  for (let i = 0; i < 5; i++) K(-s * (.036 - .0185 * i), -.082, .148 - .010 * i - (i ? 0 : -.004), i ? .0095 : .0145, .0105, i ? .022 : .026); return g; };
/** Dünnes Glied von a nach b mit Sehnen, R: [Stelle, Dicke]. */
const glied = (a: T.Vector3, b: T.Vector3, R: [number, number][]) => { const o = new T.Mesh(new T.LatheGeometry(R.map(([t, r]) => new T.Vector2(r, t * a.distanceTo(b))), 24), flach(...HAUTFARBE, 'float q=u.x*9.+.35*sin(u.y*9.);if(abs(q-floor(q+.5))<.07*(1.-u.y*.4)&&sin(u.y*17.+floor(q+.5)*2.1)>-.45)c=vec3(.30,.19,.14);')); o.position.copy(a); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return o; };
/** Faltenlinien im Gesicht, x nach links und rechts, y über dem Kopfknochen. */
const strich = (x: number, y: number, P: [number, number][], d: number) => P.some((p, i) => { const q = P[i + 1]; if (!q) return false; const dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t) < d; });
const rund = (P: [number, number][]): [number, number][] => new T.SplineCurve(P.map(p => new T.Vector2(...p))).getPoints(14).map(p => [p.x, p.y]);
const LINIEN = ([[[.013, .046], [.026, .036], [.034, .020], [.036, .002]], [[.020, .046], [.036, .036], [.044, .018], [.043, -.006]], [[.030, .044], [.046, .036], [.054, .020]], [[.016, .054], [.028, .047], [.043, .050]], [[.018, .050], [.031, .042], [.049, .046]], [[.054, .072], [.064, .080]], [[.055, .066], [.067, .069]], [[.055, .060], [.067, .058]], [[.053, .055], [.063, .048]], [[.004, .084], [.007, .098], [.005, .110]], [[.010, .086], [.015, .098]], [[0, .116], [.018, .112], [.042, .120]], [[0, .128], [.022, .123], [.044, .131]], [[.008, -.020], [.0, -.023]]] as [number, number][][]).map(rund);
const BRAUE = rund([[.011, .078], [.024, .087], [.040, .097], [.056, .096]]), ZAHN: RGB = [206, 198, 172], MUND: RGB = [30, 16, 14];
const falten = (X: number, y: number): RGB => { const x = Math.abs(X);
  // Breites schiefes Grinsen mit Zähnen
  const m = y - .16 * X - .0015, o = 6 * X * X, u = 13.5 * X * X - .0092; if (x < .0365 && m < o + .0011 && m > u - .0011) return m > o - .0007 || m < u + .0007 || x > .034 || Math.abs((x / .0062) % 1 - .5) < .07 ? MUND : ZAHN;
  if (strich(x, y, BRAUE, .0034 * (1 - .6 * clamp((x - .02) / .04)))) return [58, 46, 24]; return LINIEN.some(l => strich(x, y, l, .0009)) ? RUNZEL : Math.hypot((x - .034) / .027, (y - .050) / .018) < 1 ? [112, 72, 56] : HAUT; };
/** Stofffetzen am Saum: schmale, spitz zulaufende Streifen rund um ein Glied. */
const fetzen = (r: number, n: number, lang: number, m: T.Material, seed: number) => new T.Mesh(flaeche(n * 6, 5, (u, w) => { const a = u * Math.PI * 2, z = Math.abs((u * n) % 1 - .5) * 2, l = lang * (.45 + .55 * (1 - z ** 1.4) * (.3 + .7 * Math.abs(Math.sin(Math.floor(u * n) * 2.7 + seed)))); return [Math.cos(a) * r * (1 + .10 * w), -l * w, Math.sin(a) * r * (1 + .10 * w)]; }), m);

/** Spinnrad nach dem Bild der Person: Speichen mit gedrechselten Griffen über die Felge hinaus, drei Beine. Ursprung in der Nabe, `gold` ist die Spule, die sich füllt. */
const NABE = .60, FELGE = .40; /** Von einer Speiche zur nächsten. */ export const TEILUNG = Math.PI / 5;
function spinnrad(): { g: T.Group; dreh: T.Group; gold: T.Mesh } {
  const g = new T.Group(), dreh = new T.Group(), H = flach(0x7a5526, 0x36230f), K = flach(0x9a6e34, 0x4a3216), D_ = flach(0x4c351a, 0x20150a), stab = (o: T.Object3D, a: V, b: V, r0: number, r1: number, m: T.Material) => { const A = v(a), B = v(b), z = new T.Mesh(new T.CylinderGeometry(r1, r0, A.distanceTo(B), 10), m); z.position.copy(A).lerp(B, .5); z.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); o.add(z); };
  dreh.add(new T.Mesh(new T.TorusGeometry(FELGE, .026, 8, 48), H)); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (r: number): V => [c * r, s * r, 0]; stab(dreh, q(.03), q(FELGE), .009, .012, K); stab(dreh, q(FELGE), q(FELGE + .10), .015, .009, K); const k = new T.Mesh(new T.SphereGeometry(.017, 10, 8), K); k.position.set(...q(FELGE + .10)); dreh.add(k); }
  const nabe = new T.Mesh(new T.CylinderGeometry(.055, .055, .10, 16), H); nabe.rotation.x = Math.PI / 2; dreh.add(nabe); const gold = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0xffc23a })); gold.userData.ohneLinie = true; dreh.add(gold); const S = flach(0x9c8646, 0x54431c); stab(g, [-.16, -NABE * .5, -.10], [-.46, .50, -.12], .016, .013, D_); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .012 + .034 * Math.sqrt(i / 26), c = Math.cos(a) * r, z = Math.sin(a) * r, l = .15 + .035 * Math.sin(i * 5.3); stab(g, [-.455 - c * 1.3 - .05, .46 - l, -.12 - z * 1.3], [-.475 + c * 2.0 + .03 * Math.sin(i * 3.1), .46 + l, -.12 + z * 2.0], .008, .004, S); } stab(g, [-.47, .435, -.12], [-.475, .465, -.12], .040, .040, K);
  stab(g, [0, .02, -.07], [-.20, -NABE, -.02], .024, .018, D_); stab(g, [0, .02, -.07], [.20, -NABE, -.02], .024, .018, D_); stab(g, [0, .02, -.07], [.02, -NABE, -.34], .024, .018, D_); stab(g, [-.13, -NABE * .64, -.04], [.13, -NABE * .64, -.04], .014, .014, D_); g.add(dreh); g.traverse(o => { o.frustumCulled = false; }); return { g, dreh, gold };
}
export class Rumpel3D extends Held3D {
  private rad = spinnrad(); private tuch!: Stoffbild;
  /** Steht das Rad neben ihm, wie weit ist es gedreht, wie voll ist die Spule (0..1), läuft der Faden zum Rad, ist er gerissen. */
  mitRad = true; winkel = 0; voll = 0; spinnt = false; gerissen = false;
  protected override tracht: Tracht = { jacke: p => hemd(this.tuch, p), hose: p => hose(this.tuch, p), haende: p => Math.abs(p.x) > .25 ? sehne(p.z * 50, p.x) : p.y < .9 ? HAUT : null, haar: HAAR, iris: RUMPEL_AUGEN, haut: 0x6b4836, brauen: 0x4c3a16, kante: [.46, .32, .06] };
  private faden = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffe07a }));
  override nimm(): void { this.axt.clear(); }
  override async lade(b: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('rumpel', BLATT); await super.lade(b); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) m.visible = false; this.faden.frustumCulled = false; this.faden.userData.ohneLinie = true; this.scene.add(this.faden, this.rad.g); }
  /** Verschiebt Eckpunkte am stehenden Körper. */
  private forme(name: RegExp, f: (p: T.Vector3) => void): void {
    this.vrm.scene.updateMatrixWorld(true); const p = new T.Vector3(), fertig = new Set<string>();
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !name.test([m.material].flat()[0]!.name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute, inv = m.matrixWorld.clone().invert(), id = (P as unknown as { data?: { uuid: string } }).data?.uuid ?? P.name + P.count + P.array.byteOffset, ix = m.geometry.index!;
      for (let i = 0; i < ix.count; i++) { const j = ix.getX(i), k = id + '/' + j; if (fertig.has(k)) continue; fertig.add(k); p.fromBufferAttribute(P, j).applyMatrix4(m.matrixWorld); f(p); p.applyMatrix4(inv); P.setXYZ(j, p.x, p.y, p.z); } P.needsUpdate = true; });
  }
  /** Nimmt Dreiecke weg, deren Ecken alle weg() erfüllen, sonst zeichnet die Tusche ihre Umrisse mit. */
  private schere(name: RegExp, weg: (p: T.Vector3) => boolean): void { const p = new T.Vector3(); this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !name.test([m.material].flat()[0]!.name)) return; const P = m.geometry.getAttribute('position'), I = m.geometry.index!; for (let i = 0; i < I.count; i += 3) if ([0, 1, 2].every(k => weg(p.fromBufferAttribute(P, I.getX(i + k)).applyMatrix4(m.matrixWorld)))) { const a = I.getX(i); I.setX(i + 1, a); I.setX(i + 2, a); } I.needsUpdate = true; }); }
  protected override schmuck(k: T.Vector3): void {
    const B = (n: string) => this.welt(n), s0 = this.scene, an = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); s0.add(o); o.updateMatrixWorld(true); B(n).attach(o); }, ort = (n: string) => B(n).getWorldPosition(new T.Vector3());
    // Gesicht: lange Nase, spitzes Kinn, hohle Wangen
    const g = (p: T.Vector3, x: number, y: number, r: number) => Math.exp(-(((Math.abs(p.x) - x) ** 2 + (p.y - k.y - y) ** 2) / (r * r)));
    this.forme(/Face_00_SKIN|FaceMouth/, p => { if (p.z < .02) return; const n = g(p, 0, .040, .014) * clamp((p.z - .075) / .02); p.z += .034 * n; p.y -= .018 * n; const c = g(p, 0, -.032, .024); p.y -= .020 * c; p.z += .010 * c; const w = g(p, .050, .012, .022); p.x -= Math.sign(p.x) * .008 * w; });
    this.forme(/Tops|Body_00_SKIN/, p => { if (Math.abs(p.x) < .17 && p.y < 1.36) { const q = 1 - .20 * clamp((1.36 - p.y) / .2); p.x *= q; p.z *= q; } }); this.forme(/Body_00_SKIN/, p => { const x = Math.abs(p.x), S = Math.sign(p.x); if (x < .17 && p.y > .85 && p.y < 1.36) { p.x *= .86; p.z *= .84; } else if (x < .2 && p.y < .9 && p.y > .13) { const q = 1 - .26 * clamp((p.y - .13) / .08); p.x = S * .088 + (p.x - S * .088) * q; p.z *= q; } }); this.forme(/Bottoms/, p => { if (p.y > .8) { const q = 1 - .13 * clamp((p.y - .8) / .1); p.x *= q; p.z *= q; } });
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as T.Material & { map?: T.CanvasTexture; shadeMultiplyTexture?: T.Texture; color: T.Color };
      if (/Shoes|FaceBrow|FaceMouth/.test(M.name)) m.visible = false; if (/Body_00_SKIN/.test(M.name) && M.map) { const n = bemale(m, M.map, p => Math.abs(p.x) > .2 ? sehne(Math.atan2(p.y - 1.37, p.z), p.x) : p.y < .6 ? sehne(Math.atan2(p.x - Math.sign(p.x) * .09, p.z), p.y) : HAUT, 1024, false); M.map = n; M.shadeMultiplyTexture = n; } if (/Tops|Bottoms/.test(M.name) && M.map) this.loecher(M);
      if (/Face_00_SKIN/.test(M.name) && M.map) { const n = bemale(m, M.map, p => p.z > .0 ? falten(p.x, p.y - k.y) : HAUT, 1024, false); M.map = n; M.shadeMultiplyTexture = n; } });
    for (const [n, s] of [['left', 1], ['right', -1]] as const) { const o = ohr(s); o.position.set(k.x + s * .070, k.y + .078, k.z - .008); o.rotation.set(0, s * 14 * D, s * 22 * D); o.scale.setScalar(.85); an(o, 'head');
      const f = ort(n + 'Foot'), F = fuss(s); F.position.copy(f); an(F, n + 'Foot'); an(glied(ort(n + 'LowerLeg'), f, [[-.10, .050], [0, .046], [.05, .047], [.16, .040], [.32, .051], [.5, .044], [.75, .029], [.94, .030], [1.02, .033]]), n + 'LowerLeg');
      an(glied(ort(n + 'LowerArm'), ort(n + 'Hand'), [[-.12, .036], [0, .036], [.06, .034], [.25, .036], [.6, .026], [.9, .022], [1.04, .026]]), n + 'LowerArm'); }
    this.schere(/Tops/, p => Math.abs(p.x) > .40); this.schere(/Bottoms/, p => p.y < .54); const T1 = flach(0x4a4038, 0x241e1b), h = ort('hips'), U = this.tuch, TAU = Math.PI * 2;
    // Kittelschoß mit Riss am Saum und Gurt mit losen Enden, aus dem Bild
    const S = new T.Mesh(U.schale(72, 10, (u, q) => { const a = u * TAU, r = 1 + .62 * q ** .8 + .06 * q * Math.sin(a * 7); return { p: [Math.sin(a) * r * .120, -.29 * q, Math.cos(a) * r * .096], b: U.uv('schoss', Math.abs((u * 3 + .4) % 2 - 1), .06 + .9 * q) }; }), U.stoff([.60, 1.05], [.07, .055, .05])); S.position.set(h.x, h.y + .13, h.z + .004); an(S, 'hips');
    const G = new T.Mesh(U.schale(48, 4, (u, q) => { const a = u * TAU, w = q * Math.PI; return { p: [Math.sin(a) * (.121 + .010 * Math.sin(w)), .013 - .026 * q + .004 * Math.sin(a * 2), Math.cos(a) * (.098 + .010 * Math.sin(w))], b: U.uv('gurt', Math.abs((u * 6) % 2 - 1), q) }; }), U.stoff([.6, 1.25])); G.position.set(h.x, h.y + .13, h.z + .004); an(G, 'hips');
    for (const [x, l, k_] of [[.030, .17, .05], [.045, .12, .09]] as const) { const e = new T.Mesh(U.schale(2, 12, (u, q) => ({ p: [x + k_ * q + (u - .5) * .016, -l * q, .104 + .055 * stufe(0, .7, q)], b: U.uv('gurt', q, u) })), U.stoff([.6, 1.25])); e.position.copy(G.position); an(e, 'hips'); }
    // Lange Arme, kurze Beine, großer Kopf
    for (const q of ['left', 'right']) for (const [n, f] of [['UpperArm', .86], ['Hand', 1.14], ['LowerLeg', .92], ['Foot', .88]] as const) for (const b of [B(q + n), this.bone(q + n)!]) b.position.multiplyScalar(f); B('head').scale.setScalar(1.20);
  }
  private loecher(M: { map?: T.CanvasTexture; shadeMultiplyTexture?: T.Texture; alphaTest: number }): void { const c = M.map!.image as HTMLCanvasElement, g = c.getContext('2d')!, d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i]! > 200 && a[i + 1]! < 60 && a[i + 2]! > 200) { a[i] = a[i + 1] = a[i + 2] = 24; a[i + 3] = 0; } g.putImageData(d, 0, 0); M.map!.needsUpdate = true; M.alphaTest = Math.max(M.alphaTest, .5); }
  private lid = 0;
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  /** Goldfaden von Hand zu Hand, hängt leicht durch. Beim Spinnen läuft er weiter bis zur Spule. */
  override setze(p: Pose, t: number): void {
    super.setze(p, t); const R = this.rad; R.g.visible = this.mitRad; R.g.position.copy(this.basis).add(v([-.98, NABE, -.10])); R.g.rotation.y = 24 * D; R.dreh.rotation.z = this.winkel; R.gold.scale.set(.062 + .13 * this.voll, .062 + .13 * this.voll, .035 + .05 * this.voll); R.gold.visible = this.voll > .01;
    this.root.updateMatrixWorld(true); R.g.updateMatrixWorld(true); const h = (s: string) => this.welt(s + 'IndexProximal').getWorldPosition(new T.Vector3()), a = h('right'), b = h('left'), c = a.clone().lerp(b, .5); c.y -= Math.max(0, .5 - a.distanceTo(b)) * .22 + .012 * Math.sin(t * 2.3);
    const e = this.vrm.expressionManager; for (const [n, w] of [['relaxed', this.gerissen ? 0 : .2], ['angry', this.gerissen ? .1 : .6], ['sad', this.gerissen ? .8 : 0], ['blink', Math.max(this.lid, .22)]] as const) e?.setValue(n, w);
    const punkte = this.spinnt && !this.mitRad ? [a.clone().add(v([-.02, 0, .02])), a, c, b] : this.spinnt ? [R.g.localToWorld(v([0, .10 + .02 * Math.sin(t * 9), .06])), a.clone().add(v([-.12, .015 * Math.sin(t * 17), .02])), a, c, b] : [a, c, b]; this.faden.visible = !this.gerissen; this.faden.geometry.dispose(); this.faden.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(punkte), 28, .0045, 5);
  }
  /** Nur das Rad, um `winkel` gedreht. Weil es zehn gleiche Speichen hat, reichen wenige Bilder für eine ganze Drehung. */
  radbilder(n: number, S: number, a: Parameters<Held3D['male']>[6], f: (i: number, c: HTMLCanvasElement) => void): void {
    this.mitRad = true; this.voll = 0; this.winkel = 0; this.male(R_POSEN.ruhe, 0, 0, 1 / 60, 0, S, a, 0); const weg = this.scene.children.filter(o => o !== this.rad.g && o.visible && !(o as T.Light).isLight); for (const o of weg) o.visible = false;
    for (let i = 0; i < n; i++) { this.rad.dreh.rotation.z = i / n * TEILUNG; this.rad.g.updateMatrixWorld(true); this.bild(Math.max(1, S * .8)); f(i, this.leinwand); } for (const o of weg) o.visible = true; this.mitRad = false;
  }
  /** Nabe des Rads und rechte Hand in Bildpunkten vom Fußpunkt aus, dort setzt das Licht an. */
  orte(): { nabe: [number, number]; hand: [number, number] } { return { nabe: this.punkt(this.rad.g.localToWorld(v([0, 0, .08]))), hand: this.punkt(this.welt('rightIndexProximal').getWorldPosition(new T.Vector3())) }; }
}
