/** Blaubart: Boss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  großer, breiter Edelmann, hüftlanger schwarzer Bart mit blau glimmenden Spitzen, zurückgekämmtes langes Haar, bodenlanger Umhang mit Pelzkragen, vor sich ein brusthoher Schlüssel.
 *  Er verzieht nie eine Miene und bewegt sich ohne Eile. */
import { Held3D } from './held3d.ts';
import { flach, flaeche } from './faenger3d.ts';
import { BLAU_AUGEN } from './intro_blaubart.ts';
import { bemale, type Tracht } from './prinz.ts';
import { mische, type Pose, type V } from './haltung.ts';
import * as T from 'three';
const TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const zuf = (i: number, k = 0) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1;
const dreh = (d: T.Vector3, p: T.Vector3, d0: V, p0: V) => { const B = (d: T.Vector3, p: T.Vector3) => { const x = d.clone().normalize(), y = p.clone().addScaledVector(x, -p.dot(x)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); }; return B(d, p).multiply(B(v(d0), v(p0)).invert()); };
/** Gestreckt gegen den Grundkörper. SCHULTER macht ihn breit. */
const BEIN = 1.24, RUMPF = 1.12, ARM = 1.14, SCHULTER = 1.34;
/** Schlüssel: Ursprung am Schaft gleich unter dem Kopf, der Bart zeigt nach +y. Länge bis zur Spitze und bis zur Oberkante des Kopfs. */
const SPITZE = .84, KOPF = .395;

/** Der Schlüssel steht senkrecht vor ihm, der Bart nach unten. */
const P0: Pose = { x: 0, y: -6, h: [0, 0, 0], hr: [0, 0, 0], cr: [0, 3, 0], kr: [0, 5, 0], fr: [-.12, 0, 0], frr: [-14, 0, 0], fl: [.12, 0, 0], flr: [14, 0, 0], g: [0, SPITZE + .004, .33], az: 0, el: -90, ro: 90, l: [.3, 1, .1], lf: 0, sep: -.12, er: [-.9, -.5, -.1], elb: [.9, -.5, -.1], faust: .3, wut: 0 };
/** Haltungen: Hände auf dem Schlüssel, Schlüssel heben, in die Luft stoßen, drehen, getroffen (kaum), aufgerissen, matt. */
export const B_POSEN = {
  ruhe: P0,
  heb: { ...P0, y: -26, cr: [-4, -4, 0], kr: [-6, 4, 0], g: [-.16, 1.22, .40], az: -30, el: -34, ro: 90, sep: -.24 },
  hol: { ...P0, y: -38, h: [0, 0, -.05], cr: [-22, -5, 0], kr: [-8, 4, 0], g: [-.24, 1.36, .24], az: -16, el: 4, ro: 0, sep: -.22, fr: [-.12, 0, -.03], fl: [.12, 0, .04] },
  stoss: { ...P0, y: -46, h: [0, -.03, .06], cr: [-6, 7, 0], kr: [-4, 5, 0], g: [-.16, 1.34, .56], az: -10, el: 3, ro: 0, sep: -.22, fr: [-.12, 0, .06], fl: [.12, 0, -.05] },
  dreht: { ...P0, y: -46, h: [0, -.03, .06], cr: [-5, 8, 0], kr: [-4, 7, 4], g: [-.16, 1.34, .57], az: -10, el: 3, ro: 180, sep: -.22, fr: [-.12, 0, .06], fl: [.12, 0, -.05] },
  zuck: { ...P0, cr: [5, -3, 2], kr: [6, 2, 3] },
  matt: { ...P0, h: [0, -.03, 0], cr: [0, 17, 3], kr: [4, 26, 5] },
  // Ein einziger Schritt über das ganze Feld
  schreitet: { ...P0, y: -64, h: [0, -.05, .10], hr: [0, 6, 0], cr: [-4, 4, 0], kr: [0, 6, 0], fr: [-.10, .02, .56], frr: [-4, -12, 0], fl: [.10, .10, -.50], flr: [6, 40, 0], g: [-.34, 1.12, -.04], az: 0, el: -64, l: [.30, 1.0, .0], lf: 1, faust: .7 },
  // Vor dem Opfer: die Linke an der Kehle, der Schlüssel wartet erhoben, dann dreht er ihn in der Luft
  packt: { ...P0, y: -70, h: [0, -.04, .08], cr: [10, 6, 0], kr: [-4, 12, 0], fr: [-.12, 0, .16], fl: [.12, 0, -.16], g: [-.42, 1.34, .02], az: 20, el: 62, ro: 0, l: [.02, 1.40, .66], lf: 1, elb: [.6, -.6, 0], faust: .6 },
  hebtan: { ...P0, y: -70, h: [0, .01, .02], cr: [14, -6, 0], kr: [-6, -8, 0], fr: [-.12, 0, .10], fl: [.12, 0, -.12], g: [-.34, 1.78, .10], az: 0, el: 34, ro: 0, l: [.02, 1.52, .66], lf: 1, elb: [.6, -.7, 0], faust: .6 },
  oeffnet: { ...P0, y: -70, h: [0, .01, .02], cr: [14, -5, 0], kr: [-6, -6, 6], fr: [-.12, 0, .10], fl: [.12, 0, -.12], g: [-.34, 1.78, .12], az: 0, el: 34, ro: 180, l: [.02, 1.54, .66], lf: 1, elb: [.6, -.7, 0], faust: .6 },
  // Getroffen: nur Kopf und Schulter geben nach, dann sieht er langsam wieder her
  treff1: { ...P0, y: 6, h: [.02, 0, -.05], hr: [6, 0, 0], cr: [22, -8, 6], kr: [40, -6, 12] },
  treff2: { ...P0, y: -4, cr: [6, 6, 2], kr: [-18, 14, -4] },
  // Selten: Er sieht zu seinen Türen hinüber oder hebt den Schlüssel ans Licht
  schaut: { ...P0, y: 10, cr: [14, 0, 0], kr: [44, -4, 0] },
  prueft: { ...P0, y: -14, cr: [0, 4, 0], kr: [-10, 14, 6], g: [-.20, 1.24, .42], az: 0, el: 88, ro: 60, l: [.10, 1.22, .40], lf: 1, faust: .7 },
  // Das Ende: auf ein Knie, der Schlüssel fällt ihm aus der Hand
  sinkt: { ...P0, y: -24, h: [0, -.44, 0], hr: [0, 8, 0], cr: [0, 24, 4], kr: [0, 22, 6], fr: [-.16, 0, .34], frr: [-10, 0, 0], fl: [.16, 0, -.34], flr: [10, 60, 0], g: [-.10, .86, .42], az: -30, el: -76, l: [.14, .96, .34], lf: 1, faust: .6 },
  liegt: { ...P0, y: -30, h: [0, -.52, 0], hr: [0, 14, 0], cr: [0, 40, 6], kr: [0, 28, 8], fr: [-.16, 0, .34], frr: [-10, 0, 0], fl: [.16, 0, -.34], flr: [10, 60, 0], g: [-.38, .07, .66], az: -40, el: 0, ro: 90, l: [.06, 1.02, .30], lf: 1, faust: .2 },
} satisfies Record<string, Pose>;
/** Sein Hieb ohne Eile. q: Sekunden seit Beginn, hit: Einschlag, halt: so lange bleibt der Schlüssel gedreht, zur: Rückweg. Der Schlüssel dreht sich mit dem Einschlag. */
export function schlagPose(q: number, hit: number, halt: number, zur: number): Pose {
  const K: [number, Pose][] = [[0, B_POSEN.ruhe], [hit * .18, B_POSEN.heb], [hit * .36, B_POSEN.hol], [hit * .50, B_POSEN.stoss], [hit * .58, B_POSEN.stoss], [hit, B_POSEN.dreht], [hit + halt, B_POSEN.dreht], [hit + halt + zur * .55, B_POSEN.heb], [hit + halt + zur, B_POSEN.ruhe]];
  let i = 0; while (i < K.length - 2 && q >= K[i + 1]![0]) i++; const [a, A] = K[i]!, [b, C] = K[i + 1]!; return mische(A, C, glatt(a, b, q));
}

type RGB = [number, number, number];
const SAMT: RGB = [17, 18, 28], NAHT: RGB = [40, 46, 78], HAUT: RGB = [202, 187, 183], HOHL: RGB = [128, 113, 128], RISS: RGB = [92, 78, 92], HAARF: RGB = [16, 17, 25];
const rock = (p: T.Vector3): RGB => { const x = Math.abs(p.x); return p.z > 0 && p.y < 1.45 && (x < .0025 || Math.abs(x - .075) < .002) ? NAHT : SAMT; };
/** Vom Haaransatz straff nach hinten, die langen Strähnen fallen erst hinter den Ohren. */
const HAAR = { licht: 0x1b1d2b, schatten: 0x07080f, kurz: [
  [.030, [0, 52, 1.07], [0, 64, 1.13], [0, 84, 1.13], [180, 68, 1.12], [180, 34, 1.12]],
  ...[1, -1].flatMap(s => [
    [.030, [s * 16, 55, 1.06], [s * 20, 66, 1.13], [s * 60, 78, 1.13], [s * 158, 64, 1.12], [s * 168, 26, 1.12]], [.030, [s * 33, 52, 1.06], [s * 42, 63, 1.13], [s * 78, 70, 1.13], [s * 140, 56, 1.12], [s * 155, 16, 1.13]],
    [.030, [s * 50, 43, 1.06], [s * 60, 53, 1.13], [s * 88, 58, 1.13], [s * 126, 44, 1.13], [s * 142, 4, 1.15]], [.028, [s * 61, 30, 1.07], [s * 71, 40, 1.13], [s * 94, 44, 1.14], [s * 120, 28, 1.14], [s * 130, -10, 1.17]],
    [.026, [s * 66, 14, 1.08], [s * 78, 24, 1.13], [s * 99, 28, 1.14], [s * 116, 10, 1.15], [s * 122, -26, 1.20]] ] as [number, ...V[]][]),
] as [number, ...V[]][], lang: [1, -1].flatMap(s => [[98, .026, .46, .5], [108, .034, .54, .6], [120, .040, .58, .5], [134, .046, .60, .4], [150, .050, .62, .2], [170, .052, .60, .1]].map(([a, b, l, o]) => [s * a!, b!, l! + .02 * s, o!])) as [number, number, number, number][] };

/** Der brusthohe Schlüssel: Kopf mit drei Durchbrüchen und blauem Stein, runder Schaft, unten der Schlüsselbart. */
function schluessel(): T.Group {
  const G = new T.Group(), rille = 'float q=min(min(abs(length(u-vec2(-.082,-.205))-.052),abs(length(u-vec2(.082,-.205))-.052)),abs(length(u-vec2(0.,-.272))-.024));c*=mix(.52,1.,smoothstep(.16,.34,abs(sin(q*150.))));', S = flach(0x8b8d9c, 0x3a3c4c, '', .2), M = flach(0x82848f, 0x343645, rille, .2);
  // Kopf, nach -y
  const s = new T.Shape(), P: [number, number][] = [[.034, 0], [.046, -.026], [.030, -.052], [.066, -.074], [.128, -.104], [.160, -.160], [.156, -.214], [.126, -.262], [.082, -.292], [.042, -.316], [0, -.325]]; s.moveTo(...P[0]!); s.splineThru([...P.slice(1), ...P.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])].map(([x, y]) => new T.Vector2(x, y))); s.closePath();
  for (const [x, y, r] of [[-.082, -.200, .050], [.082, -.200, .050], [0, -.272, .023]] as const) { const h = new T.Path(); h.absellipse(x, y, r, r, 0, TAU, true); s.holes.push(h); }
  const kopf = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .030, bevelEnabled: true, bevelSize: .007, bevelThickness: .010, bevelSegments: 2, curveSegments: 20 }), M); kopf.position.set(0, -.070, -.015); G.add(kopf);
  for (const k of [-1, 1]) { const b = new T.Mesh(new T.TorusGeometry(.022, .009, 8, 18, 3.9), S); b.position.set(k * .100, -.070 - .160, 0); b.rotation.z = k > 0 ? 2.6 : -3.4; G.add(b); }
  const stein = new T.Mesh(new T.SphereGeometry(.026, 18, 14), flach(0x2c50ff, 0x0c1c8c, 'c+=vec3(.25,.35,.5)*smoothstep(.86,.97,dot(N,normalize(vec3(-.4,.6,.8))));', .1)); stein.scale.z = .7; stein.position.set(0, -.070 - .128, .022); G.add(stein); const s2 = stein.clone(); s2.position.z = -.022; G.add(s2);
  const rund = (p: [number, number][], m = S) => G.add(new T.Mesh(new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), 22), m));
  rund([[.016, -.075], [.040, -.066], [.043, -.050], [.030, -.040], [.036, -.026], [.036, -.012], [.026, 0], [.022, .03], [.0215, SPITZE - .085], [.028, SPITZE - .080], [.028, SPITZE - .050], [.022, SPITZE - .046], [.022, SPITZE], [.0005, SPITZE]]);
  // Bart: zwei Zinken mit Kerbe, zur Seite +x
  const b = new T.Shape(); ([[.016, .53], [.040, .53], [.046, .554], [.104, .554], [.112, .57], [.112, .612], [.080, .612], [.066, .628], [.066, .664], [.080, .680], [.112, .680], [.112, .742], [.100, .752], [.016, .752]] as [number, number][]).forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.closePath();
  const z = new T.Mesh(new T.ExtrudeGeometry(b, { depth: .026, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 1 }), flach(0x82848f, 0x343645, 'float e=abs(sin((abs(u.y-.645)-u.x*.6)*170.));c*=mix(.55,1.,smoothstep(.2,.4,e));', .2)); z.position.z = -.013; G.add(z); return G;
}

export class Blaubart3D extends Held3D {
  protected override tracht: Tracht = { jacke: rock, hose: () => SAMT, haende: p => p.y > 1.38 && Math.abs(p.x) < .09 || Math.abs(p.x) > .5 && p.y > 1.2 ? HAUT : null, haar: HAAR, iris: BLAU_AUGEN, augweiss: 0xb9bfdc, haut: 0x746a80, brauen: 0x0b0b12, kante: [.05, .13, .66] };
  /** Hände liegen auf dem Schlüssel, er steht am Boden. */ steht = true;
  private lid = 0; private bart = new T.Group(); private kinn = new T.Vector3(); private schwer = new T.Vector2(); private vor = new T.Vector2(); private robe = new T.Group();
  override nimm(): void { this.axt.clear(); this.axt.add(schluessel()); }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  /** Spitze und Kopfmitte des Schlüssels in Bildpunkten vom Fußpunkt aus. */
  schluessel(): { spitze: [number, number]; kopf: [number, number]; stein: [number, number] } { const o = (y: number, z = 0) => this.punkt(this.axt.localToWorld(v([0, y, z]))); return { spitze: o(SPITZE), kopf: o(-.27), stein: o(-.198, -.03) }; }
  /** Die leuchtenden Bartspitzen in Bildpunkten vom Fußpunkt aus. */
  spitzen(): [number, number][] { return [[-.045, -.43], [0, -.50], [.045, -.43]].map(([x, y]) => this.punkt(this.bart.localToWorld(v([x!, y!, .15])))); }

  protected override schmuck(k: T.Vector3): void {
    this.gesicht(k);
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', SCHULTER); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF); h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true);
    const brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck'), F: [number, number] = [0x14151f, 0x07080e];
    // Weite Ärmel mit blauem Futter: hängen nach unten durch
    for (const s of ['left', 'right'] as const) { const A = w(s + 'LowerArm'), B = w(s + 'Hand'), O = w(s + 'UpperArm'), g = Math.sign(A.x); for (const innen of [0, 1]) fest(new T.Mesh(flaeche(30, 14, (u, q) => { const a = u * TAU, x = A.x + (B.x - A.x) * (-.25 + 1.12 * q), r = .056 + .036 * glatt(.1, 1, q) - innen * .005, c = Math.cos(a); return [x, A.y + (c > 0 ? c * r * .92 : c * (r + .085 * glatt(.3, 1, q))), A.z + Math.sin(a) * r]; }), innen ? flach(0x16246e, 0x0a1038, '', .3) : flach(...F, 'c=mix(vec3(.10,.15,.36),c,smoothstep(.03,.05,1.-u.y));')), s + 'LowerArm');
      fest(new T.Mesh(flaeche(26, 10, (u, q) => { const a = u * TAU, x = O.x - g * .03 + (A.x - O.x + g * .05) * q, r = .080 - .018 * q; return [x, O.y - .006 + Math.cos(a) * r, O.z + Math.sin(a) * r]; }), flach(...F)), s + 'UpperArm'); }
    // Gewand vorn und Umhang darüber, vorn offen. Beide hängen an der Hüfte und schwingen kaum
    const lang = h.position.y, sch = Math.abs(w('leftUpperArm').x), top = N.y - .02 - lang, falte = (a: number, q: number) => 1 + (.034 * Math.sin(a * 11 + .8) + .030 * Math.sin(a * 6 + 2)) * glatt(.2, 1, q);
    const kleid = (a: number, q: number): V => { const s = glatt(.6, 1, q) ** 2; return [Math.sin(a) * (.158 + .16 * q + .06 * s) * falte(a, q), .30 - (lang + .294) * q, Math.cos(a) * (.128 + .11 * q + .04 * s) * falte(a, q)]; };
    this.robe.add(new T.Mesh(flaeche(110, 34, (u, q) => kleid(u * TAU, q)), flach(...F, 'float k=0.;for(int i=0;i<4;i++){float x=i==0?.035:i==1?.105:i==2?.90:.965;k=max(k,1.-smoothstep(.0008,.0020,abs(u.x-x)));}c=mix(c,vec3(.06,.08,.19),k);', .42)));
    const umhang = (u: number, q: number, plus = 0): V => { const oe = 1.02 - .50 * glatt(.45, 1, q), a = oe + u * (TAU - 2 * oe), e = glatt(0, .14, q), s = glatt(.55, 1, q) ** 1.7; return [Math.sin(a) * ((sch * .62 + (sch * .62 + .01) * e + .15 * q + .17 * s) * falte(a, q) + plus), top - (lang + top - .008) * q, Math.cos(a) * ((.085 + .085 * e + .13 * q + .15 * s) * falte(a, q) + plus) - .015]; };
    this.robe.add(new T.Mesh(flaeche(130, 42, (u, q) => umhang(u, q)), flach(...F, 'float e=min(u.x,1.-u.x);c=mix(vec3(.07,.11,.32),c,smoothstep(.004,.008,e));', .44)), new T.Mesh(flaeche(130, 20, (u, q) => umhang(u, q, -.012)), flach(0x10164a, 0x080b24, '', .3)));
    this.robe.traverse(q => { q.frustumCulled = false; }); this.root.add(this.robe);
    // Pelzkragen: ein Wulst um Hals und Schultern, darauf dichte Zotteln in vier Reihen
    const pelz = (a: number, b: number, plus: number): T.Vector3 => { const c = Math.cos(a), R = sch * .80 + .010, r = .062 - .010 * Math.max(0, c); return v([Math.sin(a) * (R + Math.cos(b) * (r + plus)), N.y - .004 - .050 * Math.max(0, c) - .035 * Math.abs(Math.sin(a)) + Math.sin(b) * (r + plus) * .86, N.z - .004 + c * (.105 + Math.cos(b) * (r * .9 + plus))]); };
    const K = new T.Group(), dunkel = flach(0x12131c, 0x06070c, '', .35), blau = flach(0x1c2c74, 0x0b1030, '', .25); K.add(new T.Mesh(flaeche(60, 14, (u, q) => { const p = pelz(.55 + u * (TAU - 1.10), q * TAU, 0); return [p.x, p.y, p.z]; }), dunkel));
    for (let i = 0; i < 330; i++) { const a = .62 + (i * .618034 % 1) * (TAU - 1.24), b = -.9 + 2.9 * zuf(i, 2), l = .048 + .036 * zuf(i, 3), p = pelz(a, b, -.006), q = pelz(a + .10 * (zuf(i, 4) - .5), b - .35, l), d = q.clone().sub(p); d.y -= .012; const o = new T.Mesh(new T.ConeGeometry(.016 + .006 * zuf(i, 5), d.length(), 5), b > .75 && zuf(i, 6) > .35 ? blau : dunkel); o.position.copy(p).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(v([0, 1, 0]), d.normalize()); K.add(o); }
    fest(K, brust);
    // Bart: beginnt an Kiefer und Wangen, breit über der Brust, unten in lange Spitzen zerteilt. Er hängt immer senkrecht vom Kinn und schwingt schwer nach
    this.kinn.set(0, k.y - .002, k.z + .058); const zacke = (u: number) => { let q = 0; for (let i = 0; i < 9; i++) { const m = (i + .5) / 9, d = Math.abs(u - m) * 9; if (d < .5) q = (1 - d * 2) ** .85 * (.55 + .45 * zuf(i, 9)); } return q; };
    const L = .47, form = (u: number, q: number, plus = 0): V => { const x = u * 2 - 1, br = .060 + .040 * glatt(0, .35, q) + .012 * glatt(.3, .6, q) - .050 * glatt(.66, 1.05, q), ab = L * q * (1 + .20 * zacke(u) * glatt(.72, 1, q) - .10 * x * x * glatt(.5, 1, q)); return [x * br, .038 * (1 - q) * (x * x) - ab, (.030 + .115 * glatt(0, .42, q) - .010 * glatt(.6, 1, q)) - (.050 - .010 * q) * x * x * (1 - .3 * q) + .004 * Math.sin(u * 40) + plus]; };
    const glimmt = 'float st=.5+.5*sin(u.x*47.+3.*sin(u.x*19.));c=mix(c*(.55+.45*smoothstep(.25,.4,st)),c,.4);float b=smoothstep(.60,.80,u.y+.13*(st-.5)+.05*sin(u.x*83.));c=mix(c,mix(vec3(.030,.055,.40),vec3(.10,.22,1.),smoothstep(.74,.98,u.y+.12*(st-.5))),b);';
    this.bart.add(new T.Mesh(flaeche(90, 40, (u, q) => form(u, q)), flach(0x171923, 0x090a11, glimmt, .35)), new T.Mesh(flaeche(40, 20, (u, q) => { const p = form(u, q * .92, -.030); p[0] *= .94; return p; }), flach(0x0c0d14, 0x06070c, glimmt, .3)));
    this.bart.traverse(q => { q.frustumCulled = false; }); this.kinn.sub(k); this.scene.add(this.bart);
    this.haar.welle = .08; this.haar.rock = .20;
  }
  /** Hageres Gesicht, Bart bis über die Wangen, tiefe Augenhöhlen, Falten zwischen den Brauen und neben der Nase. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
      if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x += x * (.24 * g(y + .036, .022) + .34 * g(y + .062, .016)) * glatt(.0, .05, p.z - k.z); p.y -= .012 * glatt(.030, -.045, y); p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
      const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { const x = p.x - k.x, X = Math.abs(x), y = p.y - k.y; if (p.z < k.z - .02) return HAUT;
        // Bartansatz: von den Koteletten schräg zum Mundwinkel, mit kurzen Stoppeln als Rand
        const rand = .006 * Math.abs(((X * 260) % 2) - 1), linie = X > .030 ? .000 + (X - .030) * 1.15 : -.012 - (.030 - X) * .5; if (y < linie + rand && !(X < .017 && y > -.016)) return HAARF; if (X < .036 && Math.abs(y - (.0185 - 21 * X * X)) < .0042 + .10 * X - .0016 * Math.abs(((X * 420) % 2) - 1)) return HAARF; if (X > .012 && X < .054 && Math.abs(y - (.0695 + (X - .012) * .36)) < .0042 * (1 - .75 * ((X - .012) / .042) ** 2)) return HAARF; if (y > (X < .030 ? .124 + X * .62 : .1426 - (X - .030) * 1.5) - .004 * Math.abs(((X * 300) % 2) - 1)) return HAARF; if (X < .014 && Math.abs(y - .002) < .0011) return RISS;
        for (const [a, b, c, d] of FALTEN) { let q = 9; for (let i = 0; i <= 30; i++) { const s = i / 30, fx = (1 - s) ** 2 * a[0] + 2 * s * (1 - s) * b[0] + s * s * c[0], fy = (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * b[1] + s * s * c[1]; q = Math.min(q, Math.hypot(X - fx, y - fy) / (.3 + .7 * Math.sin(Math.PI * Math.min(.95, Math.max(.05, s))))); } if (q < d) return RISS; }
        return Math.hypot((X - .034) / .025, (y - .054) / .016) < 1 || X > .046 && y < .030 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .10); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); const h = this.bone('hips')!.position; this.robe.position.set(-h.x, h.y, -h.z); this.robe.rotation.set(.004 * Math.sin(t * .9), 0, .006 * Math.sin(t * .7));
    if (this.steht) { // Beide Hände liegen übereinander auf dem Kopf des Schlüssels
      const y = SPITZE + KOPF + .004, z = p.g[2]; this.axt.position.set(p.g[0], SPITZE + .004, z);
      for (const s of [-1, 1]) { const sd = s < 0 ? 'right' : 'left'; this.glied(sd + 'UpperArm', sd + 'LowerArm', sd + 'Hand', sd + 'Shoulder', v([p.g[0] + s * .092, y + (s < 0 ? .036 : .018), z - .022]), v([s * .9, -.35, -.35]), [s, 0, 0], [0, 0, -1]); this.set(sd + 'Hand', dreh(v([-s * .95, -.12, .24]), v([0, 1, .15]), [s, 0, 0], [0, 1, 0]), sd + 'LowerArm'); this.finger(sd, .16); }
    }
    const e = this.vrm.expressionManager; e?.setValue('angry', .32); e?.setValue('blink', Math.max(this.lid, .16));
    // Der Bart hängt vom Kinn: folgt dem Kopf nur im Ort, seine Neigung kommt aus dem Schwung
    const D = Math.PI / 180, gier = (p.y + p.kr[0]) * D; this.root.updateMatrixWorld(true); this.bart.position.copy(this.welt('head').getWorldPosition(new T.Vector3())).add(this.kinn.clone().applyEuler(new T.Euler(p.kr[1] * D, gier, 0, 'YXZ')));
    const o = new T.Vector2(this.bart.position.x - this.basis.x, this.bart.position.z), d = this.vor.lengthSq() ? o.clone().sub(this.vor) : new T.Vector2(); this.vor.copy(o); this.schwer.x += (Math.max(-.3, Math.min(.3, d.x * 9)) - this.schwer.x) * .16; this.schwer.y += (Math.max(-.3, Math.min(.3, d.y * 9)) - this.schwer.y) * .16;
    this.bart.rotation.set(this.schwer.y - .03 + .010 * Math.sin(t * 1.9), (p.y + p.kr[0] * .5 + p.cr[0] * .5) * D, -this.schwer.x + .012 * Math.sin(t * 1.1), 'YXZ'); this.bart.updateMatrixWorld(true);
  }
}
/** Falten, gespiegelt auf beiden Seiten: Anfang, Biegung, Ende (Seite, Höhe über dem Kopfknochen), Stärke. */
const FALTEN: [[number, number], [number, number], [number, number], number][] = [
  [[.007, .074], [.0100, .084], [.0085, .096], .0010], [[.016, .040], [.030, .031], [.048, .040], .0009], [[.016, .026], [.026, .020], [.031, .006], .0009],
];
