/** Der Rattenfänger: Boss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  breiter Hut mit Feder, langer zerfetzter Mantel mit Rautenfutter, helles Haar, lange weiße Flöte. Dunkel, nur Kanten und Augen glimmen grün. */
import { Held3D } from './held3d.ts';
import { augenart, irisAus } from './auge.ts';
import { bemale, besatz, type Tracht } from './prinz.ts';
import { Stoffbild, straehnen } from './modell.ts';
import BLATT from './modell/faenger.json' with { type: 'json' };
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, v = (a: V) => new T.Vector3(...a);

const P0: Pose = { x: 0, y: -14, h: [-.03, -.012, 0], hr: [6, 0, -3], cr: [4, -3, 4], kr: [16, 4, 7], fr: [-.15, 0, .06], frr: [-22, 0, 0], fl: [.17, 0, -.03], flr: [30, 0, 0], g: [-.35, .90, .13], az: 62, el: -60, ro: 0, l: [.34, .84, .05], lf: 1, sep: .3, er: [-1, 0, -.35], elb: [.8, 0, -.6], faust: .3, wut: 0 };
/** Haltungen: gelassen mit gesenkter Flöte, spielen, mit der Flöte zeigen, getroffen, benommen. */
export const F_POSEN = {
  ruhe: P0,
  spiel: { ...P0, hr: [4, 0, 0], cr: [2, -4, 2], kr: [6, 12, -3], g: [-.13, 1.17, .30], az: -34, el: -58, lf: 0, sep: -.17, er: [-.9, -.5, 0], elb: [.9, -.4, .1] },
  lauer: { ...P0, y: -10, h: [0, -.10, .04], cr: [10, 14, 5], kr: [12, 18, 8], fr: [-.18, 0, .20], fl: [.20, 0, -.18], g: [-.40, 1.05, .30], az: 40, el: -20 },
  zeig: { ...P0, h: [0, -.03, .04], hr: [-6, 2, 0], cr: [-10, 4, -4], kr: [2, 6, 6], g: [-.38, 1.27, .40], az: -14, el: 6, fr: [-.15, 0, .18], fl: [.14, 0, -.12] },
  zuck: { ...P0, h: [.04, -.08, -.07], hr: [16, -12, 5], cr: [6, -20, 9], kr: [14, -8, 14], g: [-.38, 1.0, .20], az: 50, el: -30 },
  matt: { ...P0, h: [0, -.42, .02], hr: [10, 20, 4], cr: [6, 28, 8], kr: [10, 28, 14], fr: [-.18, 0, .30], frr: [-20, 0, 0], fl: [.20, 0, -.34], flr: [24, 50, 0], g: [-.30, .78, .34], az: 10, el: -78, l: [.22, .92, .34], faust: .4 },
  // Tänzer: auf der Fußspitze, ein Bein angezogen, die Flöte als Taktstock
  dreh1: { ...P0, y: 96, h: [0, .03, 0], cr: [16, -12, 8], kr: [30, -10, 6], fr: [-.03, .05, 0], frr: [0, 34, 0], fl: [.16, .44, .02], flr: [60, 40, 0], g: [-.56, 1.60, .06], az: -90, el: 46, lf: 1, l: [.58, 1.36, -.06], faust: .1 },
  dreh2: { ...P0, y: 216, h: [0, .03, 0], cr: [16, -12, -8], kr: [30, -10, -6], fr: [-.03, .05, 0], frr: [0, 34, 0], fl: [.16, .44, .02], flr: [60, 40, 0], g: [-.58, 1.52, 0], az: -90, el: 20, lf: 1, l: [.58, 1.46, 0], faust: .1 },
  dreh3: { ...P0, y: 312, h: [0, .01, .02], cr: [10, -8, 0], kr: [30, 0, 0], fr: [-.03, .04, 0], frr: [0, 28, 0], fl: [.20, .30, -.18], flr: [40, 50, 0], g: [-.50, 1.66, -.10], az: -120, el: 40, lf: 1, l: [.56, 1.30, .10], faust: .1 },
  takt: { ...P0, y: -64, h: [0, -.20, .12], hr: [0, 6, 0], cr: [-16, 4, -6], kr: [0, 2, -6], fr: [-.10, 0, .46], frr: [0, 0, 0], fl: [.12, 0, -.46], flr: [24, 40, 0], g: [-.10, 1.34, .74], az: 0, el: 26, lf: 1, l: [.36, 1.42, -.56], elb: [.7, -.4, -.4], faust: .1, wut: 1 },
  // Gleitender Schritt, dann der Stoß
  kreuzt: { ...P0, y: -34, h: [0, -.10, -.06], cr: [36, 0, 8], kr: [-8, 6, -4], fr: [.10, 0, .20], frr: [-10, 0, 0], fl: [-.06, 0, -.18], flr: [40, 36, 0], g: [-.46, 1.36, -.30], az: 10, el: 4, lf: 1, l: [.18, 1.30, .56], faust: .1, wut: .8 },
  gleitet: { ...P0, y: -80, h: [0, -.34, .02], hr: [0, 12, 0], cr: [8, 22, 0], kr: [0, 0, 0], fr: [-.08, 0, .56], frr: [0, -10, 0], fl: [.10, .06, -.70], flr: [0, 66, 0], g: [-.26, 1.0, -.46], az: 0, el: -4, lf: 1, l: [.22, 1.16, .60], faust: .1, wut: 1 },
  stich: { ...P0, y: -82, h: [0, -.32, .26], hr: [0, 14, 0], cr: [-22, 28, 0], kr: [0, 2, 0], fr: [-.08, 0, .66], frr: [0, 0, 0], fl: [.10, .02, -.62], flr: [0, 56, 0], g: [-.05, 1.06, .98], az: 0, el: 2, lf: 1, l: [.22, 1.34, -.62], elb: [.4, .6, -.6], faust: .1, wut: 1 },
  /** Steht nach dem Stoß, dreht dem Opfer schon den Rücken zu. */ aus: { ...P0, y: 24, h: [0, -.02, 0], cr: [22, -6, 6], kr: [-40, 8, 8], fr: [-.05, 0, .10], fl: [.08, .02, -.14], flr: [40, 40, 0], g: [-.52, .92, .16], az: -80, el: -34, lf: 1, l: [.20, 1.02, .24], faust: .2 },
  grinst: { ...P0, y: -6, h: [.02, -.02, 0], cr: [6, -4, 8], kr: [6, 22, 16], lf: 1, l: [.03, 1.62, .20], elb: [.9, .1, 0], faust: .3, g: [-.44, 1.0, .12] },
  wirbelt: { ...P0, y: -10, h: [-.02, 0, 0], cr: [-4, -4, 2], kr: [-20, 8, 0], g: [-.42, 1.30, .22], az: -90, el: 4 },
  treff1: { ...P0, y: 16, h: [.08, -.05, -.16], hr: [10, -14, 6], cr: [22, -32, 18], kr: [26, -40, 22], fr: [-.10, 0, .16], fl: [.30, .22, -.20], flr: [30, 30, 0], g: [-.60, 1.32, .02], az: -80, el: 40, lf: 1, l: [.58, 1.42, -.04], faust: 0 },
  treff2: { ...P0, y: -26, h: [.04, -.26, -.08], hr: [0, 16, 0], cr: [14, 40, -8], kr: [10, 46, -10], fr: [-.18, 0, .28], fl: [.22, 0, -.30], flr: [20, 46, 0], g: [-.44, .60, .22], az: -30, el: -40, lf: 1, l: [.04, 1.46, .30], elb: [.9, .2, 0], faust: .5 },
  weit: { ...P0, y: -16, h: [0, 0, 0], cr: [0, -14, 0], kr: [0, -10, 4], fr: [-.06, 0, .10], fl: [.08, 0, -.08], g: [-.64, 1.36, .04], az: -90, el: 10, lf: 1, l: [.64, 1.36, .04], faust: .1 },
  verbeugt: { ...P0, y: -30, h: [0, -.12, -.16], hr: [0, 30, 0], cr: [0, 82, 0], kr: [0, 74, 0], fr: [-.08, 0, .26], frr: [0, -12, 0], fl: [.14, 0, -.20], flr: [30, 0, 0], g: [-.60, 1.0, -.10], az: -100, el: 16, lf: 1, l: [.02, .92, .26], elb: [.9, -.3, 0], faust: .3 },
} satisfies Record<string, Pose>;
/** Lässig, im Takt wippend. Alle paar Sekunden wirbelt die Flöte durch die Finger, dann zieht er den Hut. */
export function faengerRuhe(t: number): Pose {
  const u = t % 10.7 - 8.4; if (u > 0) return u < .95 ? { ...F_POSEN.wirbelt, el: 4 - Math.floor(u * 12) * 72 } : F_POSEN.grinst;
  const R = F_POSEN.ruhe, w = Math.sin(t * 2.6), v = Math.sin(t * 1.3); return { ...R, h: [R.h[0] + .022 * v, R.h[1] - .012 * Math.abs(w), R.h[2]], hr: [R.hr[0], R.hr[1], R.hr[2] - 3 * v], cr: [R.cr[0] + 3 * v, R.cr[1], R.cr[2] + 3 * v], kr: [R.kr[0], R.kr[1] + 2 * w, R.kr[2] - 3 * v], fl: [R.fl[0], .02 * Math.max(0, w), R.fl[2]], flr: [R.flr[0], 14 * Math.max(0, w), 0] };
}

/** Zwei Töne nach dem Licht. zusatz: GLSL, das c ändert (u = uv, d = 1 im Licht). */
export const flach = (hell: number, dunkel: number, zusatz = '', schwelle = .5) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { L: { value: v([-.52, .62, .58]).normalize() }, a: { value: new T.Color(hell).convertLinearToSRGB() }, b: { value: new T.Color(dunkel).convertLinearToSRGB() } },
  vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 n;varying vec2 u;uniform vec3 L,a,b;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=step(${schwelle.toFixed(2)},dot(N,L));vec3 c=mix(b,a,d);${zusatz}gl_FragColor=vec4(c,1.);}` });

/** Seine Augen am Modell, Farben aus der Nahaufnahme. */
export const F_AUGEN = augenart({ iris: irisAus('#2fe58a', '#0a6a48'), pupille: 'ringe', form: { hoch: .80, schraeg: .30, wimpern: 1, braue: .8 }, haar: { dunkel: '#4d565c', bahn: '#8d989c', hell: '#cfd8d8', kante: '#5ff0a8' }, schimmer: '#5ff0a8' });
type RGB = [number, number, number];
const WESTE: RGB = [26, 28, 31];
/** Gehrock, Weste und Halstuch vorn, Rücken und Ärmel aus dem Bild. */
const rock = (B: Stoffbild, p: T.Vector3): RGB => { const x = Math.abs(p.x); if (x > .185) return B.farbe('aermel', Math.abs(((x - .185) * 3.2) % 2 - 1), .5 + Math.atan2(p.y - 1.4, p.z) / 6.4); return p.z > .012 ? B.farbe('rock', .5 + p.x / .35, (1.485 - p.y) / .50) : B.farbe('ruecken', .5 + p.x / .36, (1.46 - p.y) / .50); };
const HAAR = { licht: 0xc6cdd0, schatten: 0x76828a, verlauf: straehnen('#5a666e'), lang: [[-60, 0.024, 0.27, 0.3], [61, 0.024, 0.297, 0.3], [-79, 0.0168, 0.279, 0.55], [-70, 0.0168, 0.325, 1.72], [70, 0.0168, 0.263, 0.75], [79, 0.0168, 0.307, 1.92], [-95, 0.0246, 0.325, 1.15], [-86, 0.0246, 0.379, 2.32], [86, 0.0246, 0.356, 1.25], [95, 0.0246, 0.415, 2.42], [-113, 0.0291, 0.341, 1.35], [-104, 0.0291, 0.397, 2.52], [104, 0.0291, 0.387, 1.55], [113, 0.0291, 0.452, 2.72], [-122, 0.024, 0.306, 3.2], [123, 0.022, 0.36, 3.6], [-139, 0.0325, 0.372, 0.95], [-130, 0.0325, 0.433, 2.12], [130, 0.0325, 0.418, 1.25], [139, 0.0325, 0.488, 2.42], [-161, 0.0336, 0.387, 0.15], [-152, 0.0336, 0.452, 1.32], [152, 0.0336, 0.402, 0.25], [161, 0.0336, 0.47, 1.42]] as [number, number, number, number][] };

/** Fläche aus Ringen: f(Winkel 0..1, Höhe 0..1) liefert den Ort. */
export const flaeche = (n: number, m: number, f: (u: number, w: number) => V) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { P.push(...f(i / n, j / m)); U.push(i / n, j / m); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
/** Breiter Filzhut: weite Krempe, links tief, rechts hochgeschlagen, eingedrückte Krone, Band und eine große Feder. */
function hut(): T.Group {
  const G = new T.Group(), TAU = Math.PI * 2, F: [number, number] = [0x24292b, 0x0b0e10];
  G.add(new T.Mesh(flaeche(64, 12, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), r = .108 + (.235 + .05 * Math.abs(s)) * w; return [s * r, (s > 0 ? .070 * s * s : -.030 * s * s) * w * w - (.030 * Math.max(0, c) + .010) * w * w + .006 * Math.sin(a * 3 + 1) * w, c * r * .92]; }), flach(...F, 'c=mix(vec3(.12,.46,.28)*(.45+.55*d),c,smoothstep(.0,.030,1.-u.y));')));
  G.add(new T.Mesh(flaeche(40, 14, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), k = Math.max(0, w - .62) / .38, r = (.116 - .016 * w) * Math.sqrt(Math.max(0, 1 - k ** 2.6)) + .001; return [s * r, .135 * Math.min(1, w / .8) + .012 * Math.sin(k * 1.57) - .040 * k * Math.exp(-((s * r / .035) ** 2)), c * r * 1.05]; }), flach(...F)));
  G.add(new T.Mesh(flaeche(40, 1, (u, w) => { const a = u * TAU, r = .1185 - .003 * w; return [Math.sin(a) * r, .004 + .038 * w, Math.cos(a) * r * 1.05]; }), flach(0x3a4346, 0x161b1d)));
  // Eine große Feder und ein paar Daunen am Ansatz stecken rechts im Band
  const feder = (l: number, b: number, hoch: number, z: number, x0 = .104) => { const K = new T.CubicBezierCurve3(v([x0, .015, z]), v([x0 - .005, hoch * .75, z]), v([x0 + l * .45, hoch * 1.35, z - .02]), v([x0 + l, hoch * .92, z - .05])), o = new T.Mesh(flaeche(4, 40, (u, w) => { const P = K.getPoint(w), t = K.getTangent(w), q = b * Math.sin(Math.PI * Math.min(1, w * .86 + .13)) ** .75, e = (u - .5) * 2, k = q * e * (e < 0 ? 1.25 : .8); return [P.x - t.y * k - t.x * Math.abs(k) * .9, P.y + t.x * k - t.y * Math.abs(k) * .9, P.z + .25 * Math.abs(k)]; }), flach(0x2f9f6c, 0x125038, 'float m=abs(u.x-.5)*2.;c*=.62+.62*u.y;c=mix(c,vec3(.55,.98,.76),smoothstep(.72,1.,m)*(.35+.65*u.y));c=mix(vec3(.04,.18,.12),c,smoothstep(.03,.10,m));', .15)); o.userData.ohneLinie = true; G.add(o); };
  feder(.27, .036, .155, .035); feder(.10, .020, .10, .045); feder(.08, .016, .13, .025);
  return G;
}
/** Lange weiße Querflöte, y entlang des Rohrs (0 = rechte Hand, unten das Mundstück). */
function floete(): T.Group {
  const G = new T.Group(), rohr = (r0: number, r1: number, y0: number, y1: number, m: T.Material, x = 0) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r0, y1 - y0, 14), m); o.position.set(x, (y0 + y1) / 2, 0); G.add(o); return o; }, W = flach(0xe6ebec, 0x8b979c, 'float m=abs(fract(u.x*2.)-.35);c=mix(c,vec3(.98),smoothstep(.10,.05,m)*d);', .1), S = flach(0x3c4a48, 0x121a1a), Z = flach(0xcfdad4, 0x6d807a);
  rohr(.0135, .0135, -.42, .50, W); rohr(.0135, .021, .50, .555, W); for (const y of [-.41, -.30, -.285, .10, .43]) rohr(.0165, .0165, y - .005, y + .005, Z);
  for (let i = 0; i < 9; i++) { const o = new T.Mesh(new T.CylinderGeometry(.0085, .0085, .007, 10), i % 3 === 1 ? Z : S); o.rotation.z = Math.PI / 2; o.position.set(.015, .135 + .032 * i, 0); G.add(o); } rohr(.0028, .0028, .12, .41, S, .0175);
  return G;
}
export type Miene = 'grins' | 'ernst' | 'wut' | 'schmerz';
const MIENE: Record<Miene, Record<string, number>> = { grins: { relaxed: .45, angry: .35, ih: .22, blink: .22 }, ernst: { angry: .2, blink: .25 }, wut: { angry: .9, ih: .35 }, schmerz: { sad: .7, blink: .45, ih: .3 } };

export class Faenger3D extends Held3D {
  protected override tracht: Tracht = { jacke: p => rock(this.tuch, p), hose: () => WESTE, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 ? [226, 214, 206] : null, haar: HAAR, iris: F_AUGEN, haut: 0x5f6a72, brauen: 0x6d7779, kante: [.05, .34, .20],
    stoff: { aussen: 'vec3(.105,.118,.125)', aussenTief: 'vec3(.035,.045,.050)', innen: 'vec3(.10,.17,.135)', innenTief: 'vec3(.045,.085,.068)', naht: 'c', nahtInnen: 'c', laenge: .92, weit: 5,
      futter: 'vec2 z=vec2(u.x*15.+u.y*8.,u.x*15.-u.y*8.);vec2 q=abs(fract(z)-.5);c=mix(c,mix(vec3(.16,.30,.22),vec3(.34,.56,.42),d),smoothstep(.455,.475,max(q.x,q.y)));',
      weg: 'u.y>.985-(.04+.27*(.5+.5*sin(u.x*23.+1.))*(.4+.6*sin(u.x*9.+2.)*sin(u.x*9.+2.)))*pow(1.-abs(fract(u.x*11.+.35*sin(u.x*19.))-.5)*2.,.8)-.03*sin(u.y*60.+u.x*90.)*step(.75,u.y)' } };
  miene: Miene = 'grins'; protected tuch!: Stoffbild;
  override async lade(b: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('faenger', BLATT); await super.lade(b); }
  override nimm(): void { this.axt.clear(); this.axt.add(floete()); }
  protected override schmuck(k: T.Vector3): void {
    // Schatten der Krempe auf Stirn und Augen, wie in der Nahaufnahme
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return; const n = bemale(m, M.map, p => p.z > -.02 && p.y > k.y + .034 + .10 * p.x ? [118, 98, 96] : null, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
    besatz(n => this.welt(n), this.scene, 0x1b1f21, 0x39423f, 0x000000);
    // Schwerer Schal in zwei Lagen um den Hals
    const n = this.welt('neck').getWorldPosition(new T.Vector3()), B = this.tuch, TAU = Math.PI * 2, stoff = B.stoff([.62, 1.15]);
    for (const [y, r, d, kipp, s] of [[.012, .088, .036, .030, 1], [.052, .074, .030, -.016, 2]] as const) { const o = new T.Mesh(B.schale(48, 14, (u, q) => { const a = u * TAU, b = q * TAU, c = Math.cos(a), R = r + d * Math.cos(b) * .62 + .004 * Math.sin(a * 5 + s * 2); return { p: [Math.sin(a) * R * 1.12, y + d * Math.sin(b) - kipp * Math.max(0, c) - .010 * c, c * R + .004], b: B.uv('schal', Math.abs((u * 5 + s * .3) % 2 - 1), Math.abs(q * 2 - 1)) }; }), stoff); o.position.copy(n); o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt('upperChest').attach(o); }
    const h = hut(); h.position.set(k.x, k.y + .158, k.z - .004); h.rotation.set(-17 * D, 0, 13 * D, 'ZXY'); h.scale.setScalar(1.05); h.traverse(q => { q.frustumCulled = false; }); this.scene.add(h); h.updateMatrixWorld(true); this.welt('head').attach(h);
  }
  /** Beide Enden der Flöte in Bildpunkten vom Fußpunkt aus. */
  rohr(): [number, number][] { return [-.42, .55].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  /** Kaum Wind in der Gasse: Der lange Mantel soll beide Beine umrahmen, statt ganz zur Seite zu wehen. */
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .4); }
  private lid = 0;
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void { super.setze(p, t); const e = this.vrm.expressionManager; const M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad', 'ih']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0)); }
}
