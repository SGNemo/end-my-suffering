/** Der Totengräber: dritter Held auf demselben Grundkörper (assets/held.glb), Aussehen nach den Bildern der Person:
 *  Kapuze, langer zerfetzter Umhang, Seilgürtel, helle Haare, Bartstoppeln, Schaufel. Dunkel, nur Kanten und Augen glimmen kaltblau. */
import { Held3D, Mantel } from './held3d.ts';
import { augenart, irisAus } from './auge.ts';
import { bemale, schaft, type Stoff, type Tracht } from './prinz.ts';
import type { Pose, Szene, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), sanft = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Seine Augen, für Intro und Modell. */
export const ART_GRAB = augenart({ iris: irisAus('#1496ff', '#5a62ff'), haut: { licht: '#8f93a4', schatten: '#3c4258', tief: '#0d1120', glut: '#3f86d8' }, haar: { dunkel: '#141a26', bahn: '#39465a', hell: '#7f90a6', kante: '#d4e6f4' }, schimmer: '#3a6aa8', licht: ['#eefaff', '#62c4ff', '#1560ff'] });

/** Zwei Töne nach dem Licht, innen fast schwarz. zusatz: GLSL, das c ändert (u = uv, d = 1 im Licht). */
const flach = (hell: number, dunkel: number, zusatz = '', innen = false) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { L: { value: v([-.52, .62, .58]).normalize() }, a: { value: new T.Color(hell).convertLinearToSRGB() }, b: { value: new T.Color(dunkel).convertLinearToSRGB() } },
  vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 n;varying vec2 u;uniform vec3 L,a,b;void main(){vec3 N=normalize(n);bool ri=!gl_FrontFacing;if(ri)N=-N;float d=step(.5,dot(N,L));vec3 c=mix(b,a,d);${zusatz}${innen ? 'if(ri)c=vec3(.012,.014,.03);' : ''}gl_FragColor=vec4(c,1.);}` });
const flaeche = (n: number, m: number, f: (u: number, w: number) => V) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { P.push(...f(i / n, j / m)); U.push(i / n, j / m); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };

type RGB = [number, number, number];
const TUCH: RGB = [42, 39, 41], TUCH2: RGB = [20, 20, 28], HOSE: RGB = [50, 45, 38], HOSE2: RGB = [28, 25, 23], STIEFEL: RGB = [44, 32, 26], WICKEL: RGB = [62, 50, 44], WICKEL2: RGB = [30, 23, 22], HAUT: RGB = [186, 150, 128], HAUTTIEF: RGB = [104, 74, 64], STOPPEL: RGB = [112, 92, 82];
/** Kittel mit Falten, Unterarme umwickelt. */
const kittel = (p: T.Vector3): RGB => { const x = Math.abs(p.x); if (x > .34) return ((x * 34 + p.z * 5) % 1 + 1) % 1 < .16 ? WICKEL2 : WICKEL; return Math.abs(Math.sin(p.x * 60 + p.y * 9)) > .97 && p.y < 1.4 ? TUCH2 : TUCH; };
const zuf = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
/** Gesicht: im Schatten der Kapuze, harte Nase, eingefallene Wangen, Stoppeln. y ab dem Kopfknochen. */
const gesicht = (k: T.Vector3) => (p: T.Vector3): RGB | null => { const x = p.x - k.x, a = Math.abs(x), y = p.y - k.y; if (y < -.10) return HAUTTIEF; if (p.z < k.z - .02) return HAUTTIEF;
  const bart = y < .001 + Math.max(0, a - .036) * .5 && !(a < .021 && Math.abs(y + .0135) < .0045); if (y > .036 - a * .12 || y < -.055) return HAUTTIEF; if (x > .0015 && x < .011 && y > .004) return HAUTTIEF; if (a > .034 && y > -.004 - (a - .034) * .4 && y < .030 - (a - .034) * 1.1 && a < .058 && (a - .034) * 1.3 > .020 - y) return HAUTTIEF;
  if (bart) { const s = Math.floor((x + y * .22 * Math.sign(x)) * 620), z = zuf(s, 3), r = ((y * 95 + z * 7) % 1 + 1) % 1; if (((x + y * .22 * Math.sign(x)) * 620 % 1 + 1) % 1 < .42 && r < .58) return STOPPEL; } return HAUT; };
const HAAR = { licht: 0xaaa9ac, schatten: 0x5d5c66, lang: [] as [number, number, number, number][] };
const UMHANG: Stoff = { aussen: 'vec3(.066,.082,.128)', aussenTief: 'vec3(.018,.022,.046)', innen: 'vec3(.034,.042,.074)', innenTief: 'vec3(.010,.012,.026)', naht: 'c', nahtInnen: 'c', laenge: 1.22, weit: 3,
  weg: 'u.y>.985-(.03+.24*(.5+.5*sin(u.x*31.+1.))*(.35+.65*sin(u.x*11.+2.)*sin(u.x*11.+2.)))*pow(1.-abs(fract(u.x*15.+.35*sin(u.x*23.))-.5)*2.,.8)-.03*sin(u.y*60.+u.x*90.)*step(.75,u.y)||length((fract(vec2(u.x*7.,u.y*9.))-.5)*vec2(1.,.45))<.075*step(.86,fract(sin(floor(u.x*7.)*12.9+floor(u.y*9.)*78.2)*437.5))*step(.45,u.y)' };

/** Umhang als Stoff: hängt am Hals, fällt über Schultern und Arme bis zu den Waden, vorn offen. */
class Umhang extends Mantel {
  private los: T.Matrix4; private hals: T.Vector3;
  constructor(H: Held3D) { super(UMHANG, 33, 20); this.los = H.welt('chest').matrixWorld.clone().invert(); this.hals = H.welt('neck').getWorldPosition(new T.Vector3()); }
  protected override traeger(H: Held3D): T.Matrix4 { return H.welt('chest').matrixWorld.clone().multiply(this.los); }
  protected override anker(h: T.Matrix4, s: number, z: number): T.Vector3 { const a = (-158 + 316 * s / (this.SP - 1)) * D, l = z * this.len / (this.ZE - 1), k = Math.min(1, l / .17), f = Math.max(0, l - .17), rx = .072 + .150 * k + .16 * f, rz = .070 + .075 * k + .20 * f; return new T.Vector3(Math.sin(a) * rx, .028 - .085 * k * k - f, -Math.cos(a) * rz - .012).add(this.hals).applyMatrix4(h); }
  protected override breite(z: number): number { const l = z * this.len / (this.ZE - 1), k = Math.min(1, l / .17), f = Math.max(0, l - .17); return 316 * D * (.071 + .125 * k + .16 * f) / (this.SP - 1); }
  protected override koerper(H: Held3D): [T.Vector3, T.Vector3, number][] { const o = (n: string) => H.welt(n).getWorldPosition(new T.Vector3()), K = this.beine(H); K.push([o('chest'), o('hips'), .135], [o('leftUpperArm'), o('rightUpperArm'), .066]); for (const s of ['left', 'right']) { const a = o(s + 'UpperArm'), b = o(s + 'LowerArm'), c = o(s + 'Hand'); K.push([a, b, .064], [b, c, .054]); } return K; }
}

/** Spitze Kapuze, vorn als Bogen offen, unten breit auf den Schultern. Nullpunkt = Kopfknochen. */
function kapuze(): T.Mesh {
  const g = flaeche(56, 26, (u, w) => { const auf = (-2.5 + 58 * sanft(.30, .52, w) - 44 * sanft(.74, .97, w)) * D, a = Math.PI + (u * 2 - 1) * (Math.PI - auf), r = Math.sin(Math.min(1, w / .52) * Math.PI / 2) ** .72, unten = sanft(.70, 1, w), s = Math.sin(a), c = Math.cos(a), falte = .004 * Math.sin(a * 7 + w * 9) * unten + .003 * Math.sin(w * 26 + s * 3) * (1 - Math.abs(c));
    const rand = Math.max(0, 1 - Math.min(u, 1 - u) * 14); return [s * ((.147 + .053 * unten) * r + falte + .004 * rand) * (1 - .10 * Math.sin(Math.min(1, w / .4) * Math.PI)), .285 + .040 * Math.max(0, 1 - w / .16) - .385 * w ** 1.12 - .014 * rand * sanft(.1, .3, w), .002 + .030 * (1 - w) + c * ((.158 + .012 * unten) * r + falte) + rand * .020 * (1 - unten)]; });
  const m = new T.Mesh(g, flach(0x000000, 0x000000, 'c=mix(vec3(.018,.022,.046),vec3(.066,.082,.128),d);float e=min(u.x,1.-u.x);c=mix(vec3(.13,.19,.30)*(.45+.55*d),c,smoothstep(.008,.013,e));', true)); m.frustumCulled = false; return m;
}
/** Graue Strähnen, die unter der Kapuze in die Stirn und an den Wangen herunterhängen: Ansatz x, y, Spitze x, y, Breite. */
const STRAEHNEN = [[-.074, .095, -.092, -.040, .018], [-.060, .112, -.080, .066, .020], [-.042, .118, -.054, .066, .020], [-.022, .122, -.024, .054, .020], [.000, .122, .006, .018, .020], [.022, .120, .026, .056, .018], [.046, .114, .056, .064, .020], [.066, .100, .088, -.045, .020]];
function straehnen(): T.Group { const G = new T.Group(), m = flach(0xb9b8ba, 0x66656e, 'c=mix(c,c*.62,step(.80,abs(fract(u.x*3.+.4*sin(u.y*5.))-.5)*2.)*step(u.y,.9));'); for (const [x0, y0, x1, y1, b] of STRAEHNEN as [number, number, number, number, number][]) { const o = new T.Mesh(flaeche(4, 12, (u, w) => { const x = x0 + (x1 - x0) * w ** 1.3, k = (u - .5) * 2, br = b * .5 * Math.sqrt(1 - w ** 2.2), X = x + k * br, r = .104 - .10 * Math.min(1, Math.abs(X) / .098) ** 2.6; return [X, y0 + (y1 - y0) * w, r + .010 * Math.sin(w * 3.1) + .005 * (1 - k * k)]; }), m); o.frustumCulled = false; G.add(o); } return G; }
/** Seil um die Hüfte, zweimal gewunden, mit Knoten und zwei hängenden Enden. */
function seil(): T.Group {
  const G = new T.Group(), M = flach(0x8a7a5e, 0x3c3328), rohr = (P: T.Vector3[], r: number, zu: boolean) => { for (const q of [0, Math.PI]) { const K = new T.CatmullRomCurve3(P, zu), L = K.getLength(), n = Math.round(L * 260), Q = Array.from({ length: n }, (_, i) => { const t = i / (zu ? n : n - 1), p = K.getPoint(t), d = K.getTangent(t), a = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y); if (a.lengthSq() < .01) a.set(1, 0, 0); a.normalize(); const b = d.clone().cross(a), w = t * L * 190 + q; return p.addScaledVector(a, Math.cos(w) * r * .55).addScaledVector(b, Math.sin(w) * r * .55); }), o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Q, zu), n * 2, r * .62, 5, zu), M); o.frustumCulled = false; G.add(o); } };
  for (const [y, k] of [[.012, .10], [-.016, -.12]] as const) rohr(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return v([Math.sin(a) * .146, y + k * .12 * Math.sin(a) , Math.cos(a) * .122]); }), .011, true);
  rohr([v([.07, .0, .118]), v([.085, -.03, .128]), v([.092, -.12, .13]), v([.088, -.25, .125])], .010, false); rohr([v([.06, .0, .12]), v([.05, -.04, .13]), v([.052, -.10, .132]), v([.060, -.18, .128])], .010, false); rohr([v([.045, .012, .122]), v([.065, .022, .138]), v([.085, .0, .134]), v([.065, -.022, .138])], .012, true);
  return G;
}
/** Schaufel: y entlang des Stiels (0 = Griff in der rechten Hand, unten das Blatt), x zur Kante. */
function schaufel(): T.Group {
  const G = new T.Group(), holz = flach(0x6b5236, 0x2a2018, 'c*=.82+.18*step(.35,fract(u.x*9.+.6*sin(u.y*14.)));'), stahl = flach(0x8fa3b4, 0x2d3a48), teil = (g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g, m); o.frustumCulled = false; G.add(o); return o; }, rohr = (P: V[], r: number, m: T.Material) => teil(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(v)), 24, r, 8), m);
  rohr([[-.052, .0, 0], [.052, .0, 0]], .0135, holz); for (const s of [-1, 1]) rohr([[s * .054, -.012, 0], [s * .055, .04, 0], [s * .040, .10, 0], [s * .010, .145, 0], [0, .19, 0]], .0085, stahl);
  const st = teil(new T.CylinderGeometry(.0145, .0155, .74, 12), holz); st.position.y = .52; const h = teil(new T.CylinderGeometry(.020, .0165, .17, 12), stahl); h.position.y = .86;
  // Blatt: gewölbt, oben breite Schultern, unten rund zulaufend, helle Schneide und Rostflecken
  teil(flaeche(16, 20, (a, w) => { const x = a * 2 - 1, b = .116 * (w < .40 ? 1 - .04 * Math.sin(w * 7.8) : 1 - ((w - .40) / .60) ** 1.7) + .0005; return [x * b, .925 + .325 * w - .012 * (1 - x * x) * (1 - w), .020 * x * x * (1 - .5 * w) - .012]; }), flach(0x73889a, 0x263240, 'float e=abs(u.x-.5)*2.;float r=sin(u.x*9.+3.*sin(u.y*7.+1.))*sin(u.y*8.+2.5*sin(u.x*8.))+.25*sin(u.x*41.+u.y*13.)*sin(u.y*37.-u.x*9.);c=mix(c,vec3(.12,.12,.15),step(.80,r)*.6);c=mix(c,vec3(.72,.88,.98),step(.94,max(e,(u.y-.5)*2.)));'));
  rohr([[0, .90, .008], [0, 1.0, .004], [0, 1.13, -.006]], .0125, stahl); return G;
}

/** Kurze Lederstiefel mit umgeschlagenem Rand, darüber bauscht sich die Hose. */
function schuhe(roh: (n: string) => T.Object3D, szene: T.Scene): void {
  const leder = flach(0x3f2f26, 0x1f1815, 'c*=1.-.35*step(.86,sin(u.y*34.+3.*sin(u.x*12.)));', true), rand = flach(0x4c3a2e, 0x281e19, 'c*=1.-.35*step(.90,sin(u.x*40.+3.*sin(u.y*5.)));', true), hose = flach(0x423e35, 0x201e1c, 'c*=1.-.40*step(.88,sin(u.y*17.+2.6*sin(u.x*19.)));', true);
  for (const s of ['left', 'right']) { const o = (n: string) => roh(s + n).getWorldPosition(new T.Vector3()), f = o('Foot'), k = o('LowerLeg'), a = f.clone().lerp(k, -.06), B = roh(s + 'LowerLeg'); a.z += .004;
    for (const [R, m] of [[[[0, .056], [.10, .052], [.18, .058], [.24, .054], [.34, .062], [.44, .066]], leder], [[[.36, .066], [.365, .080], [.44, .079], [.53, .086], [.535, .070]], rand], [[[.50, .062], [.52, .082], [.60, .090], [.72, .086], [.86, .078], [1.0, .066]], hose]] as [[number, number][], T.Material][]) { const x = schaft(a, k, R, m, 1.12); x.frustumCulled = false; szene.add(x); x.updateMatrixWorld(true); B.attach(x); } }
}

/** Schoß des Kittels und der Überwurf mit Falten auf den Schultern: beide folgen in jedem Bild den Knochen, damit nichts durch sie hindurchsticht. */
class Kittel {
  private schoss: T.BufferGeometry; private wurf: T.BufferGeometry; private static A = 44; private static B = 12;
  constructor(s: T.Scene) {
    const mach = (m: T.Material) => { const g = flaeche(Kittel.A, Kittel.B, () => [0, 0, 0]), o = new T.Mesh(g, m); o.frustumCulled = false; s.add(o); return g; };
    this.schoss = mach(flach(0, 0, 'float k=u.x*6.2832,z=sin(k*4.+2.2*sin(u.y*2.4+k*2.));c=mix(vec3(.058,.052,.066),vec3(.150,.138,.150),d);c=mix(c,vec3(.030,.026,.042),step(.93,abs(z))*step(.12,u.y));c=mix(c,vec3(.115,.085,.062),step(.80+.10*sin(k*13.),u.y)*.6*d);', true));
    this.wurf = mach(flach(0, 0, 'float k=u.x*6.2832,z=sin(k*5.+7.*u.y+1.6*sin(k*3.));c=mix(vec3(.022,.027,.052),vec3(.078,.098,.150),d);c=mix(c,vec3(.012,.014,.030),step(.90,z)*step(.08,u.y));c=mix(c,vec3(.115,.150,.225),step(.955,-z)*step(u.y,.9)*d);', true));
  }
  lege(H: Held3D): void {
    const o = (n: string) => H.welt(n).getWorldPosition(new T.Vector3()), { A, B } = Kittel, q = new T.Vector3(), setz = (g: T.BufferGeometry, f: (a: number, w: number, i: number) => T.Vector3) => { const P = g.getAttribute('position') as T.BufferAttribute; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const p = f((i % A) / A * TAU, j / B, i % A); P.setXYZ(j * (A + 1) + i, p.x, p.y, p.z); } P.needsUpdate = true; g.computeVertexNormals(); };
    const h = o('hips'), rahmen = (l: string, r: string, u: string, v: string) => { const Y = o(v).sub(o(u)).normalize(), X = o(l).sub(o(r)); X.addScaledVector(Y, -X.dot(Y)).normalize(); return [X, Y, X.clone().cross(Y)] as const; }, [X, Y, Z] = rahmen('leftUpperLeg', 'rightUpperLeg', 'hips', 'spine'), L = [o('leftUpperLeg'), o('leftLowerLeg'), o('leftFoot')] as const, R = [o('rightUpperLeg'), o('rightLowerLeg'), o('rightFoot')] as const, bein = (K: readonly [T.Vector3, T.Vector3, T.Vector3], f: number) => f < 1 ? K[0].clone().lerp(K[1], f) : K[1].clone().lerp(K[2], f - 1);
    setz(this.schoss, (a, w, i) => { const s = Math.sin(a), c = Math.cos(a), f = Math.max(0, w * 1.42 - .18) * (1 - .10 * zuf(i, 7) * (w > .95 ? 1 : 0) - .13 * (w > .95 ? i % 3 === 0 ? 1 : 0 : 0)), rx = .158 + .02 * w, rz = .140 + .045 * w; q.copy(h).addScaledVector(Y, .10 - .10 * Math.min(1, w * 5)); if (f <= 0) return q.addScaledVector(X, s * rx).addScaledVector(Z, c * rz);
      const l = bein(L, f), r = bein(R, f), k = s * .5 + .5, m = r.clone().lerp(l, k), falt = .014 * w * Math.sin(a * 5 + w); /* gespannt zwischen beiden Beinen, außen um jedes herum */ const vorn = (K: readonly [T.Vector3, T.Vector3, T.Vector3]) => K[1].clone().sub(K[0]).normalize().cross(X).normalize(), N = vorn(R).lerp(vorn(L), k).normalize(); /* gehobenes Knie: der Stoff liegt darauf */
      m.addScaledVector(X, s * (.104 + .030 * w + falt)).addScaledVector(N, c * (.118 + .030 * w + falt)); const u = q.clone().addScaledVector(X, s * rx).addScaledVector(Z, c * rz); u.y = m.y; return m.lerp(u, .35 * (1 - w)); });
    const [bx, by, bz] = rahmen('leftUpperArm', 'rightUpperArm', 'chest', 'neck'), n = o('neck'), S = { l: [o('leftUpperArm'), o('leftLowerArm')], r: [o('rightUpperArm'), o('rightLowerArm')] };
    setz(this.wurf, (a, w, i) => { const s = Math.sin(a), c = Math.cos(a), e = Math.abs(s) ** 1.6, spitz = w > .95 ? .022 * zuf(i, 3) + (i % 4 === 1 ? .028 : 0) : 0, wulst = .008 * Math.sin(a * 5 + w * 8) * Math.sin(w * 3.1); q.copy(n).addScaledVector(bx, s * (.078 + .150 * w ** .8 + wulst)).addScaledVector(bz, c * (.074 + (c > 0 ? .075 : .085) * w ** .7 + wulst) - .004).addScaledVector(by, .035 - .045 * w - .150 * w * w - spitz - .05 * w * Math.max(0, c));
      const K = s > 0 ? S.l : S.r, arm = K[0]!.clone().lerp(K[1]!, .62 * w), d = K[1]!.clone().sub(K[0]!).normalize(), aus = bx.clone().multiplyScalar(Math.sign(s)).addScaledVector(by, .9).addScaledVector(bz, c * 1.4); aus.addScaledVector(d, -aus.dot(d)).normalize(); arm.addScaledVector(aus, .072 + wulst); arm.y -= spitz; return q.lerp(arm, e * Math.min(1, w * 1.5)); });
  }
}

export class Graeber3D extends Held3D {
  protected override tracht: Tracht = { jacke: kittel, hose: p => p.y < .13 ? STIEFEL : Math.abs(Math.sin(p.y * 47 + p.x * 21 + 2 * Math.sin(p.y * 19))) > .975 ? HOSE2 : HOSE, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 ? HAUT : Math.abs(p.x) < .2 && p.y > 1.3 ? HAUTTIEF : null, haar: HAAR, iris: ART_GRAB, haut: 0x7a5448, brauen: 0x5c5a5c, kante: [.05, .30, .62], stoff: UMHANG };
  protected override neuerMantel(): Mantel { return new Umhang(this); }
  override readonly blank = false;
  /** Auch in der Nahaufnahme bleiben die Lider schwer. */
  override szene(ziel: HTMLCanvasElement, s: Szene, farbe: number): void { super.szene(ziel, { ...s, zu: Math.max(.34, s.zu) }, farbe); }
  /** Nur der Rand des Blatts leuchtet: links hinunter, um die Spitze, rechts hinauf. */
  protected override schneide(k: number): T.Vector3 { const x = k * 2 - 1, a = Math.abs(x), w = a > .7 ? .40 * (1 - (a - .7) / .3) : .40 + .60 * (1 - a / .7) ** .59; return new T.Vector3(Math.sign(x) * .116 * Math.min(1, a / .7), .925 + .325 * w, 0); }
  override nimm(): void { this.axt.clear(); this.axt.add(schaufel()); }
  protected override schmuck(k: T.Vector3): void {
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return; const n = bemale(m, M.map, gesicht(k), 2048, false); M.map = n; M.shadeMultiplyTexture = n; });
    // Kantiger Kiefer: der Grundkörper hat ein schmales, junges Kinn
    const fertig = new Set<T.BufferAttribute>(), q = new T.Vector3(); this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Face/i.test([m.material].flat()[0]!.name + m.name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); const inv = m.matrixWorld.clone().invert(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const w = sanft(k.y + .022, k.y - .030, q.y) * sanft(k.z - .02, k.z + .03, q.z); if (w <= 0) continue; q.x = k.x + (q.x - k.x) * (1 + .26 * w); q.y -= .006 * w; q.applyMatrix4(inv); P.setXYZ(i, q.x, q.y, q.z); } P.needsUpdate = true; });
    // Der Hals gehört zu drei Teilen des Körpers mit gemeinsamer Textur
    const koerper: T.Mesh[] = []; this.vrm.scene.traverse(o => { if (/^Bodybaked/.test(o.name) && (o as T.Mesh).isMesh) koerper.push(o as T.Mesh); }); type Bild = { map?: T.Texture; shadeMultiplyTexture?: T.Texture }; const haut = koerper.filter(m => /Body_00_SKIN/.test([m.material].flat()[0]!.name)), bild = (m: T.Mesh) => [m.material].flat() as unknown as Bild[];
    for (const m of haut) { if (/_2$/.test(m.name)) continue; const alt = bild(m)[0]!.map!, n = bemale(m, alt, p => Math.abs(p.x) < .2 && p.y > 1.3 ? HAUTTIEF : null, 1024, false); for (const h of haut) for (const q of bild(h)) if (q.map === alt) { q.map = n; if (q.shadeMultiplyTexture) q.shadeMultiplyTexture = n; } }
    schuhe(n => this.welt(n), this.scene); this.kittel = new Kittel(this.scene);
    const fest = (o: T.Object3D, n: string, x: number, y: number, z: number) => { o.position.set(x, y, z); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    fest(kapuze(), 'head', k.x, k.y, k.z); fest(straehnen(), 'head', k.x, k.y, k.z); const n = this.welt('neck').getWorldPosition(new T.Vector3()); fest(new T.Mesh(flaeche(28, 6, (u, w) => { const a = u * TAU, r = .058 + .034 * w + .004 * Math.sin(w * 16 + Math.sin(a * 2)); return [Math.sin(a) * r, .062 - .115 * w - .012 * Math.max(0, Math.cos(a)) , Math.cos(a) * r * 1.04]; }), flach(0x1b2130, 0x090b14)), 'neck', n.x, n.y, n.z + .004); const h = this.welt('hips').getWorldPosition(new T.Vector3()); fest(seil(), 'hips', h.x, h.y + .10, h.z + .004);
  }
  private kittel?: Kittel;
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .5); this.kittel?.lege(this); }
  override setze(p: Pose, t: number): void { super.setze(p, t); const e = this.vrm.expressionManager; e?.setValue('angry', .9); e?.setValue('blink', Math.max(this.lid, .26)); }
  private lid = 0;
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; a[7] = Math.max(a[7], .26); return super.male(...a); }
}
