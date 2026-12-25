/** Der Totengräber: dritter Held auf demselben Grundkörper (assets/held.glb), Aussehen nach den Bildern der Person:
 *  Kapuze, langer zerfetzter Umhang, Seilgürtel, helle Haare, Bartstoppeln, Schaufel. Dunkel, nur Kanten und Augen glimmen kaltblau. */
import { Held3D, Mantel } from './held3d.ts';
import { augenart, irisAus } from './auge.ts';
import type { Stoff, Tracht } from './prinz.ts';
import { belege, feiner, gesicht, hautbild, lochform, ohneKleid, rohr, schossstoff, schuh, stoff, weich, type Haut, type Ort, type Ring, type Schuhform, type Sprosse } from './gewand3d.ts';
import haut from './haut/graeber.json' with { type: 'json' };
import type { V } from './haltung.ts';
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
const zuf = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
const HAUT: RGB = [186, 150, 128], HAUTTIEF: RGB = [104, 74, 64], HT = haut as unknown as Haut & { arm: Sprosse[]; bein: Sprosse[] };
const UMHANG: Stoff = { aussen: 'vec3(.066,.082,.128)', aussenTief: 'vec3(.018,.022,.046)', innen: 'vec3(.034,.042,.074)', innenTief: 'vec3(.010,.012,.026)', naht: 'c', nahtInnen: 'c', laenge: 1.22, weit: 3 };

/** Umhang als Stoff: hängt am Hals, fällt über Schultern und Arme bis zu den Waden, vorn offen. */
class Umhang extends Mantel {
  private los: T.Matrix4; private hals: T.Vector3;
  constructor(H: Held3D) { super(UMHANG, 33, 20); this.los = H.welt('chest').matrixWorld.clone().invert(); this.hals = H.welt('neck').getWorldPosition(new T.Vector3()); }
  protected override traeger(H: Held3D): T.Matrix4 { return H.welt('chest').matrixWorld.clone().multiply(this.los); }
  protected override anker(h: T.Matrix4, s: number, z: number): T.Vector3 { const a = (-158 + 316 * s / (this.SP - 1)) * D, l = z * this.len / (this.ZE - 1), k = Math.min(1, l / .17), f = Math.max(0, l - .17), rx = .072 + .150 * k + .16 * f, rz = .070 + .075 * k + .20 * f; return new T.Vector3(Math.sin(a) * rx, .028 - .085 * k * k - f, -Math.cos(a) * rz - .012).add(this.hals).applyMatrix4(h); }
  protected override breite(z: number): number { const l = z * this.len / (this.ZE - 1), k = Math.min(1, l / .17), f = Math.max(0, l - .17); return 316 * D * (.071 + .125 * k + .16 * f) / (this.SP - 1); }
  protected override koerper(H: Held3D): [T.Vector3, T.Vector3, number][] { const o = (n: string) => H.welt(n).getWorldPosition(new T.Vector3()), K = this.beine(H); K.push([o('chest'), o('hips'), .152], [o('leftUpperArm'), o('rightUpperArm'), .066]); for (const s of ['left', 'right']) { const a = o(s + 'UpperArm'), b = o(s + 'LowerArm'), c = o(s + 'Hand'); K.push([a, b, .080], [b, c, .058]); } return K; }
}

/** Spitze Kapuze, vorn als Bogen offen, unten breit auf den Schultern. Nullpunkt = Kopfknochen. */
function kapuze(karte: T.Texture): T.Mesh {
  const g = flaeche(56, 26, (u, w) => { const auf = (-2.5 + 58 * sanft(.30, .52, w) - 44 * sanft(.74, .97, w)) * D, a = Math.PI + (u * 2 - 1) * (Math.PI - auf), r = Math.sin(Math.min(1, w / .52) * Math.PI / 2) ** .56, unten = sanft(.70, 1, w), s = Math.sin(a), c = Math.cos(a), falte = .004 * Math.sin(a * 7 + w * 9) * unten + .003 * Math.sin(w * 26 + s * 3) * (1 - Math.abs(c));
    const rand = Math.max(0, 1 - Math.min(u, 1 - u) * 14); return [s * ((.147 + .053 * unten) * r + falte + .004 * rand) * (1 - .10 * Math.sin(Math.min(1, w / .4) * Math.PI)), .290 + .012 * Math.max(0, 1 - w / .10) - .385 * w ** 1.12 - .014 * rand * sanft(.1, .3, w), .002 + .038 * (1 - w) + c * ((.158 + .012 * unten) * r + falte) + rand * .020 * (1 - unten)]; });
  belege(g, HT.ort.kapuze!, (u, w) => [1 - Math.abs(2 * u - 1), w]); const m = new T.Mesh(g, stoff(karte, { schatten: [.50, .54, .72], zusatz: 'if(!gl_FrontFacing)c=vec3(.012,.014,.03);' })); m.frustumCulled = false; return m;
}
/** Seil um die Hüfte, zweimal gewunden, mit Knoten und zwei hängenden Enden. */
function seil(): T.Group {
  const G = new T.Group(), M = flach(0x8a7a5e, 0x3c3328), rohr = (P: T.Vector3[], r: number, zu: boolean) => { for (const q of [0, Math.PI]) { const K = new T.CatmullRomCurve3(P, zu), L = K.getLength(), n = Math.round(L * 260), Q = Array.from({ length: n }, (_, i) => { const t = i / (zu ? n : n - 1), p = K.getPoint(t), d = K.getTangent(t), a = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y); if (a.lengthSq() < .01) a.set(1, 0, 0); a.normalize(); const b = d.clone().cross(a), w = t * L * 190 + q; return p.addScaledVector(a, Math.cos(w) * r * .55).addScaledVector(b, Math.sin(w) * r * .55); }), o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Q, zu), n * 2, r * .62, 5, zu), M); o.frustumCulled = false; G.add(o); } };
  for (const [y, k] of [[.012, .10], [-.016, -.12]] as const) rohr(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return v([Math.sin(a) * .146, y + k * .12 * Math.sin(a) , Math.cos(a) * .122]); }), .011, true);
  rohr([v([.045, .012, .122]), v([.065, .022, .138]), v([.085, .0, .134]), v([.065, -.022, .138])], .012, true);
  return G;
}
/** Schaufel: y entlang des Stiels (0 = Griff in der rechten Hand, unten das Blatt), x zur Kante. */
function schaufel(karte: T.Texture): T.Group {
  const G = new T.Group(), holz = flach(0x6b5236, 0x2a2018, 'c*=.82+.18*step(.35,fract(u.x*9.+.6*sin(u.y*14.)));'), stahl = flach(0x8fa3b4, 0x2d3a48), teil = (g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g, m); o.frustumCulled = false; G.add(o); return o; }, rohr = (P: V[], r: number, m: T.Material) => teil(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(v)), 24, r, 8), m);
  rohr([[-.052, .0, 0], [.052, .0, 0]], .0135, holz); for (const s of [-1, 1]) rohr([[s * .054, -.012, 0], [s * .055, .04, 0], [s * .040, .10, 0], [s * .010, .145, 0], [0, .19, 0]], .0085, stahl);
  const st = teil(new T.CylinderGeometry(.0145, .0155, .74, 12), holz); st.position.y = .52; belege(st.geometry, HT.ort.stiel!, (u, w) => [Math.abs(u * 4 % 2 - 1), 1 - w]); st.material = stoff(karte); const h = teil(new T.CylinderGeometry(.020, .0165, .17, 12), stahl); h.position.y = .86;
  // Blatt: gewölbt, oben breite Schultern, unten rund zulaufend, helle Schneide und Rostflecken
  const bl = flaeche(16, 20, (a, w) => { const x = a * 2 - 1, b = .116 * (w < .40 ? 1 - .04 * Math.sin(w * 7.8) : 1 - ((w - .40) / .60) ** 1.7) + .0005; return [x * b, .925 + .325 * w - .012 * (1 - x * x) * (1 - w), .020 * x * x * (1 - .5 * w) - .012]; }); belege(bl, HT.ort.blatt!); teil(bl, stoff(karte, { schatten: [.52, .60, .72], zusatz: `vec2 q=(u-vec2(${HT.ort.blatt!.slice(0, 2).join()}))/vec2(${HT.ort.blatt!.slice(2).join()});c=mix(c,vec3(.72,.88,.98),step(.93,max(abs(q.x-.5)*2.,(q.y-.5)*2.)));` }));
  rohr([[0, .90, .008], [0, 1.0, .004], [0, 1.13, -.006]], .0125, stahl); return G;
}

/** Schoß des Kittels und der Überwurf mit Falten auf den Schultern: beide folgen in jedem Bild den Knochen, damit nichts durch sie hindurchsticht. */
class Kittel {
  private schoss: T.BufferGeometry; private wurf: T.BufferGeometry; private static A = 44; private static B = 12;
  constructor(s: T.Scene, karte: T.Texture) {
    const mach = (m: T.Material, ort: Ort, f: (u: number, w: number) => [number, number], form?: T.Material) => { const g = flaeche(Kittel.A, Kittel.B, () => [0, 0, 0]), o = new T.Mesh(g, m); belege(g, ort, f); o.frustumCulled = false; if (form) o.userData.form = form; s.add(o); return g; };
    // Vorn liegt die Zeichnung über 240 Grad, hinten gespiegelt
    this.schoss = mach(stoff(karte, { loch: true, zusatz: 'if(!gl_FrontFacing)c*=.18;' }), HT.ort.schoss!, (u, w) => { const a = u > .5 ? u - 1 : u; return [Math.abs(a) <= 1 / 3 ? .5 + a * 1.5 : 1 - Math.abs((u - 1 / 3) * 3), w]; }, lochform(karte));
    this.wurf = mach(stoff(karte, { schatten: [.50, .54, .72], zusatz: 'if(!gl_FrontFacing)c*=.15;' }), HT.ort.wurf!, (u, w) => [u, w]);
  }
  lege(H: Held3D): void {
    const o = (n: string) => H.welt(n).getWorldPosition(new T.Vector3()), { A, B } = Kittel, q = new T.Vector3(), setz = (g: T.BufferGeometry, f: (a: number, w: number, i: number) => T.Vector3) => { const P = g.getAttribute('position') as T.BufferAttribute; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const p = f((i % A) / A * TAU, j / B, i % A); P.setXYZ(j * (A + 1) + i, p.x, p.y, p.z); } P.needsUpdate = true; g.computeVertexNormals(); };
    const h = o('hips'), rahmen = (l: string, r: string, u: string, v: string) => { const Y = o(v).sub(o(u)).normalize(), X = o(l).sub(o(r)); X.addScaledVector(Y, -X.dot(Y)).normalize(); return [X, Y, X.clone().cross(Y)] as const; }, [X, Y, Z] = rahmen('leftUpperLeg', 'rightUpperLeg', 'hips', 'spine'), L = [o('leftUpperLeg'), o('leftLowerLeg'), o('leftFoot')] as const, R = [o('rightUpperLeg'), o('rightLowerLeg'), o('rightFoot')] as const, bein = (K: readonly [T.Vector3, T.Vector3, T.Vector3], f: number) => f < 1 ? K[0].clone().lerp(K[1], f) : K[1].clone().lerp(K[2], f - 1);
    setz(this.schoss, (a, w, i) => { const s = Math.sin(a), c = Math.cos(a), f = Math.max(0, w * 1.42 - .18) * (1 - .10 * zuf(i, 7) * (w > .95 ? 1 : 0) - .13 * (w > .95 ? i % 3 === 0 ? 1 : 0 : 0)), rx = .158 + .02 * w, rz = .140 + .045 * w; q.copy(h).addScaledVector(Y, .10 - .10 * Math.min(1, w * 5)); if (f <= 0) return q.addScaledVector(X, s * rx).addScaledVector(Z, c * rz);
      const l = bein(L, f), r = bein(R, f), k = s * .5 + .5, m = r.clone().lerp(l, k), falt = .014 * w * Math.sin(a * 5 + w); /* gespannt zwischen beiden Beinen, außen um jedes herum */ const vorn = (K: readonly [T.Vector3, T.Vector3, T.Vector3]) => K[1].clone().sub(K[0]).normalize().cross(X).normalize(), N = vorn(R).lerp(vorn(L), k).normalize(); /* gehobenes Knie: der Stoff liegt darauf */
      m.addScaledVector(X, s * (.104 + .030 * w + falt)).addScaledVector(N, c * (.118 + .030 * w + falt)); const u = q.clone().addScaledVector(X, s * rx).addScaledVector(Z, c * rz); u.y = m.y; return m.lerp(u, .35 * (1 - w)); });
    const [bx, by, bz] = rahmen('leftUpperArm', 'rightUpperArm', 'chest', 'neck'), n = o('neck'), S = { l: [o('leftUpperArm'), o('leftLowerArm')], r: [o('rightUpperArm'), o('rightLowerArm')] };
    setz(this.wurf, (a, w, i) => { const s = Math.sin(a), c = Math.cos(a), e = Math.abs(s) ** 1.6, spitz = w > .95 ? .022 * zuf(i, 3) + (i % 4 === 1 ? .028 : 0) : 0, wulst = .008 * Math.sin(a * 5 + w * 8) * Math.sin(w * 3.1); q.copy(n).addScaledVector(bx, s * (.078 + .150 * w ** .8 + wulst)).addScaledVector(bz, c * (.074 + (c > 0 ? .075 : .085) * w ** .7 + wulst) - .004).addScaledVector(by, .035 - .045 * w - .150 * w * w - spitz - .05 * w * Math.max(0, c));
      const K = s > 0 ? S.l : S.r, arm = K[0]!.clone().lerp(K[1]!, .62 * w), d = K[1]!.clone().sub(K[0]!).normalize(), aus = bx.clone().multiplyScalar(Math.sign(s)).addScaledVector(by, .9).addScaledVector(bz, c * 1.4); aus.addScaledVector(d, -aus.dot(d)).normalize(); arm.addScaledVector(aus, .098 + wulst); arm.y -= spitz; return q.lerp(arm, e * Math.min(1, w * 1.5)); });
  }
}

/** Maße: Schulter bis Handgelenk in Anteilen, Bein von der Sohle an. */
const PX = .0017, ARM = [0, .15, .32, .5, .57, .59, .70, .85, 1], beinY = (y: number) => .09 + (1270 - y) * .00172, SCHUH: Schuhform = { S: [[861, 1300, 1322, 8], [857, 1262, 1325, 24], [845, 1250, 1325, 31], [820, 1248, 1322, 33], [800, 1256, 1320, 32], [780, 1268, 1326, 33], [760, 1280, 1335, 36], [740, 1292, 1338, 37], [722, 1305, 1338, 31], [711, 1320, 1336, 10]], px: PX, x: 828, y: [1244, 1342], von: 706, bis: 866, spann: [800, 1282], sohle: 1338 * PX };
export class Graeber3D extends Held3D {
  protected override tracht: Tracht = { jacke: () => [42, 39, 41], hose: () => [50, 45, 38], haende: p => Math.abs(p.x) > .5 && p.y > 1.2 ? HAUT : Math.abs(p.x) < .2 && p.y > 1.3 ? HAUTTIEF : null, haar: { licht: 0x34353f, schatten: 0x1a1b24, kurz: [], lang: [] }, iris: ART_GRAB, haut: 0x7a5448, brauen: 0x5c5a5c, kante: [.05, .30, .62], stoff: UMHANG };
  private karte!: T.Texture; private kittel?: Kittel; private zu?: T.IUniform<number>;
  override async lade(buf: ArrayBuffer): Promise<void> { this.karte = await hautbild('graeber'); await super.lade(buf); }
  protected override neuerMantel(): Mantel { const m = new Umhang(this); schossstoff(m, this.karte, HT.ort.umhang!, [.055, .062, .095], [.012, .014, .03], false); return m; }
  override readonly blank = false;
  /** Nur der Rand des Blatts leuchtet: links hinunter, um die Spitze, rechts hinauf. */
  protected override schneide(k: number): T.Vector3 { const x = k * 2 - 1, a = Math.abs(x), w = a > .7 ? .40 * (1 - (a - .7) / .3) : .40 + .60 * (1 - a / .7) ** .59; return new T.Vector3(Math.sign(x) * .116 * Math.min(1, a / .7), .925 + .325 * w, 0); }
  override nimm(): void { this.axt.clear(); this.axt.add(schaufel(this.karte)); }
  protected override schmuck(k: T.Vector3): void {
    // Kantiger Kiefer: der Grundkörper hat ein schmales, junges Kinn
    const fertig = new Set<T.BufferAttribute>(), q = new T.Vector3(); this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Face/i.test([m.material].flat()[0]!.name + m.name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); const inv = m.matrixWorld.clone().invert(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const w = sanft(k.y + .022, k.y - .030, q.y) * sanft(k.z - .02, k.z + .03, q.z); if (w <= 0) continue; q.x = k.x + (q.x - k.x) * (1 + .26 * w); q.y -= .006 * w; q.applyMatrix4(inv); P.setXYZ(i, q.x, q.y, q.z); } P.needsUpdate = true; });
    ohneKleid(this); /* Haut und Ohren des Grundkörpers verschwinden im Dunkel der Kapuze, das Gesicht ist die Zeichnung */ this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (m.isMesh && /Face/i.test([m.material].flat()[0]!.name + m.name)) m.visible = false; }); const o = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), X = (x: number, y: number, z: number) => new T.Vector3(x, y, z), ganz = (n: string) => stoff(this.karte, { ort: HT.ort[n]! }), fest = (m: T.Object3D, n: string, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); this.scene.add(m); m.traverse(c => { c.frustumCulled = false; }); m.updateMatrixWorld(true); this.welt(n).attach(m); };
    const h = o('hips'), n = o('neck');
    // Rumpf bis zum Hals, das meiste davon liegt unter dem Überwurf
    const R: Ring[] = [[1.50, .055, .055, 0], [1.44, .13, .075, .02], [1.38, .185, .10, .05], [1.30, .178, .112, .12], [1.20, .160, .112, .42], [1.12, .146, .110, .70], [1.05, .142, .112, .88], [.98, .148, .118, .98], [.88, .15, .12, .74]].map(([y, b, t, w]) => ({ m: X(0, y!, .002), x: X(1, 0, 0), z: X(0, 0, 1), b: b!, t: t!, v: w! })), hoehe = [0, 1.15, 1.231, 1.301];
    this.scene.add(rohr(feiner(R, 3), HT.ort.rumpf!, ['hips', 'spine', 'chest', 'upperChest'].map(b => this.welt(b)), p => { for (let i = 3; i > 0; i--) if (p.y > hoehe[i]! - .04) return [i - 1, i, weich(hoehe[i]! - .04, hoehe[i]! + .04, p.y)]; return [0, 1, 0]; }, ganz('rumpf'), 48, 2.25));
    for (const s of ['left', 'right']) { const l = s === 'left' ? 1 : -1, A = o(s + 'UpperArm'), E = o(s + 'LowerArm'), F = o(s + 'Hand'), arm = (f: number) => f < .5 ? A.clone().lerp(E, f * 2) : E.clone().lerp(F, f * 2 - 1);
      const ra: Ring[] = HT.arm.map(([w, , b, t], i) => ({ m: arm(ARM[i]!), x: X(0, 1, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: w })), e = ra[ra.length - 1]!; ra.push({ ...e, b: e.b * .7, t: e.t * .7, m: e.m.clone() });
      this.scene.add(rohr(feiner(ra, 3), HT.ort.arm!, [this.welt(s + 'UpperArm'), this.welt(s + 'LowerArm')], p => [0, 1, weich(-.04, .04, (p.x - E.x) * l)], ganz('arm'), 28, 2.1, l < 0));
      const H = o(s + 'UpperLeg'), K = o(s + 'LowerLeg'), f = o(s + 'Foot'), rb: Ring[] = HT.bein.map(([w, y, b, t]) => { const Y = beinY(y), m = Y > K.y ? K.clone().lerp(H, (Y - K.y) / (H.y - K.y)) : f.clone().lerp(K, (Y - f.y) / (K.y - f.y)); m.y = Y; return { m, x: X(l, 0, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: w }; });
      this.scene.add(rohr(feiner(rb, 3), HT.ort.bein!, ['hips', s + 'UpperLeg', s + 'LowerLeg', s + 'Foot'].map(b => this.welt(b)), p => p.y > H.y - .12 ? [0, 1, weich(H.y + .02, H.y - .12, p.y) || 0] : p.y > .3 ? [1, 2, 1 - weich(K.y - .05, K.y + .05, p.y)] : [2, 3, 1 - weich(f.y - .01, f.y + .05, p.y)], ganz('bein'), 32, 2.2, l < 0)); fest(schuh(this.karte, HT.ort.schuh!, f, l, SCHUH), s + 'Foot'); }
    this.kittel = new Kittel(this.scene, this.karte);
    const G = gesicht(this, this.karte, HT.ort.gesicht!, { b: 500, h: 640, x: 248, y: 252, m: .00033, augen: [[128, 254], [368, 254]], lid: [.38, .30, .29] }); fest(G.mesh, 'head'); this.zu = G.zu;
    fest(kapuze(this.karte), 'head', k.x, k.y, k.z);
    fest(new T.Mesh(flaeche(28, 6, (u, w) => { const a = u * TAU, r = .058 + .034 * w + .004 * Math.sin(w * 16 + Math.sin(a * 2)); return [Math.sin(a) * r, .062 - .115 * w - .012 * Math.max(0, Math.cos(a)) , Math.cos(a) * r * 1.04]; }), flach(0x1b2130, 0x090b14)), 'neck', n.x, n.y, n.z + .004); fest(seil(), 'hips', h.x, h.y + .10, h.z + .004);
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .5); this.kittel?.lege(this); if (this.zu) this.zu.value = this.vrm.expressionManager?.getValue('blink') ?? 0; }
}
