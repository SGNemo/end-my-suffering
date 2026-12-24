/** Gevatter Tod: Endboss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  sehr groß und hager, langes glattes weißes Haar, bodenlanger schwarzer Mantel mit zwei Knopfreihen, schwarze Handschuhe, Stab mit Kerzenlöscher.
 *  Die Stille ist sein Effekt: Er bewegt sich kaum, nichts pulsiert. */
import { Held3D } from './held3d.ts';
import { flach, flaeche } from './faenger3d.ts';
import { augenart, irisAus } from './auge.ts';
import { bemale, besatz, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const TOD_AUGEN = augenart({
  iris: { ...irisAus('#26303f', '#51637c'), lauf: ['#010103', '#020308', '#05080f', '#090e18', '#121b2a', '#23324a', '#48607f'], splitter: ['#010103', '#070b13'], strahl: ['#2b3a50', '#b9d0ea'], see: ['#3a5070', '#d6e6f6'], ring: '#5f7da0', himmel: '#1b2740' }, pupille: 'punkt', falten: .55,
  form: { hoch: .92, schraeg: -.34, wimpern: .12, braue: .4 }, haut: { licht: '#7a6670', schatten: '#40374a', tief: '#0e0c16', glut: '#8fa3bd' }, weiss: { oben: '#000002', unten: '#04060a' },
  haar: { dunkel: '#39445a', bahn: '#8394ac', hell: '#c8d6e6', kante: '#ffffff' }, frisur: 'wenig', schimmer: '#56657d', licht: ['#ffffff', '#dce9f8', '#6f8cb0'],
});
/** Gestreckt: so viel länger als beim Grundkörper sind Beine, Rumpf und Arme. Der Kopf bleibt, dadurch wirkt er hager. */
const BEIN = 1.36, RUMPF = 1.20, ARM = 1.30;

const P0: Pose = { x: 0, y: -10, h: [0, 0, 0], hr: [0, 0, 0], cr: [0, 0, 0], kr: [4, 1, 3], fr: [-.10, 0, 0], frr: [-12, 0, 0], fl: [.10, 0, 0], flr: [12, 0, 0], g: [-.50, 1.36, .20], az: -90, el: 82, ro: 0, l: [.33, 1.06, .06], lf: 1, sep: .3, er: [-.7, -.6, -.5], elb: [.7, 0, -.7], faust: .35, wut: 0 };
/** Haltungen: aufrecht mit aufgesetztem Stab, den Stab neigen und löschen, getroffen (nur der Kopf), am Ende gesenkt. */
export const T_POSEN = {
  ruhe: P0,
  loesch: { ...P0, cr: [-4, 3, 1], kr: [-6, 9, 4], g: [-.52, 1.44, .30], az: -84, el: 58 },
  zuck: { ...P0, cr: [3, -2, 1], kr: [12, 1, 7] },
  matt: { ...P0, cr: [2, 10, 2], kr: [4, 32, 6] },
  // Er steht über dem Opfer: tief gebeugt, zwei Finger über dem Scheitel, dann geschlossen
  ueber: { ...P0, y: -6, h: [0, 0, .06], hr: [0, 8, 0], cr: [0, 26, -4], kr: [0, 26, -6], g: [-.62, 1.30, .10], az: -90, el: 78, l: [.02, 1.30, .56], elb: [1, .1, 0], faust: .15 },
  drueckt: { ...P0, y: -6, h: [0, 0, .06], hr: [0, 8, 0], cr: [0, 28, -4], kr: [0, 30, -8], g: [-.62, 1.30, .10], az: -90, el: 78, l: [.02, 1.24, .56], elb: [1, .1, 0], faust: .8 },
  neigt: { ...P0, cr: [2, 0, 3], kr: [10, 2, 17] },
  // Er senkt den Stab, der ganze Saal wird dunkel
  senkt: { ...P0, y: -20, cr: [-6, 8, 0], kr: [-8, 12, 0], g: [-.50, 1.30, .40], az: -80, el: 28 },
  // Das Ende: die eigene Flamme in der Hand, dann zwischen den Fingern
  haelt: { ...P0, y: -4, cr: [-4, 4, 0], kr: [-10, 16, -4], l: [.20, 1.62, .42], elb: [1, -.6, 0], faust: .2 },
  loescht: { ...P0, y: -4, cr: [-4, 6, 0], kr: [-10, 22, -4], l: [.20, 1.62, .42], elb: [1, -.6, 0], faust: .9 },
} satisfies Record<string, Pose>;

type RGB = [number, number, number];
const TUCH: RGB = [25, 25, 33], NAHT: RGB = [52, 53, 68], KNOPF: RGB = [178, 160, 120], HAUT: RGB = [206, 202, 212], HOHL: RGB = [146, 142, 160], RISS: RGB = [84, 80, 98];
/** Halber Abstand der Knopfreihen. */
const KX = .052;
const rock = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y; if (p.z < 0 || x > .2) return TUCH; for (const h of [1.44, 1.365, 1.285, 1.20]) { const r = Math.hypot(x - KX, (y - h) * 1.15); if (r < .0095) return r > .0075 ? RISS : KNOPF; } return Math.abs(p.x - .083) < .0022 ? NAHT : TUCH; };
const HAAR = { licht: 0xf1f2fa, schatten: 0x9598b4, kurz: [
  // Mittelscheitel, glatt zu beiden Seiten, das Gesicht bleibt frei
  ...[1, -1].flatMap(s => [
    [.017, [0, 84, 1.06], [s * 5 - 2, 64, 1.17], [s * 8 - 4, 40, 1.25], [s * 13 - 5, 14, 1.29], [s * 16 - 5, -6, 1.30]], [.026, [180, 74, 1.05], [s * 3, 86, 1.08], [s * 26, 64, 1.14], [s * 48, 38, 1.21], [s * 56, 8, 1.23], [s * 60, -26, 1.23]], [.030, [180, 72, 1.05], [s * 40, 82, 1.09], [s * 56, 60, 1.15], [s * 66, 32, 1.21], [s * 70, 0, 1.23], [s * 72, -34, 1.24]],
    [.032, [180, 70, 1.05], [s * 80, 78, 1.09], [s * 78, 56, 1.15], [s * 86, 24, 1.21], [s * 88, -10, 1.24], [s * 88, -44, 1.36]], [.034, [180, 72, 1.05], [s * 110, 74, 1.09], [s * 102, 54, 1.15], [s * 106, 22, 1.22], [s * 108, -14, 1.30], [s * 108, -44, 1.50]],
    [.036, [0, 80, 1.05], [s * 130, 74, 1.10], [s * 130, 48, 1.17], [s * 132, 10, 1.26], [s * 132, -26, 1.42]], [.040, [0, 78, 1.05], [s * 164, 74, 1.10], [s * 164, 46, 1.17], [s * 164, 6, 1.26], [s * 164, -30, 1.42]],
    [.022, [180, 80, 1.05], [s * 3, 80, 1.10], [s * 14, 60, 1.16], [s * 30, 42, 1.22], [s * 45, 16, 1.24], [s * 52, -14, 1.24]], [.017, [0, 84, 1.06], [s * 7, 66, 1.16], [s * 17, 44, 1.23], [s * 29, 18, 1.26], [s * 38, -8, 1.25]] ] as [number, ...V[]][]),
] as [number, ...V[]][], lang: [1, -1].flatMap(s => [[52, .022, .66, 0], [61, .030, .74, 0], [70, .030, .62, .1], [84, .034, .92, .5], [98, .044, 1.16, .9], [110, .050, 1.24, 1.1], [122, .056, 1.32, .9], [136, .062, 1.28, .6], [152, .066, 1.34, .3], [170, .068, 1.28, .1]].map(([a, b, l, o]) => [s * a!, b!, l! + .03 * s, o!])) as [number, number, number, number][] };

/** Der Kerzenlöscher: Messinghütchen mit gewulstetem Rand und Ring, hängt vom Ursprung nach unten. */
function huetchen(): T.Group {
  const G = new T.Group(), M = () => flach(0xd8a94e, 0x5e421c, '', .35), prof: [number, number][] = [[.006, -.050], [.012, -.062], [.019, -.095], [.030, -.135], [.048, -.170], [.066, -.190], [.066, -.200], [.073, -.203], [.073, -.215], [.068, -.219], [.076, -.224], [.076, -.240], [.066, -.242], [.050, -.205]];
  G.add(new T.Mesh(new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), 32), M())); const ring = new T.Mesh(new T.TorusGeometry(.021, .005, 8, 20), M()); ring.position.y = -.030; G.add(ring); return G;
}
/** Langer Stab, y entlang des Schafts (0 = rechte Hand), oben ein Haken nach außen, an dem das Hütchen hängt. */
function stab(unten: number, oben: number): { g: T.Group; hut: T.Group } {
  const g = new T.Group(), S = flach(0x8d7b5e, 0x37301f, '', .3), M = flach(0xd8a94e, 0x5e421c, '', .35), R = .095, P = [v([0, -unten, 0]), v([0, 0, 0]), v([0, oben, 0])];
  for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI * 1.12; P.push(v([R - Math.cos(a) * R, oben + Math.sin(a) * R * 1.15, 0])); } const E = P[P.length - 1]!;
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P, false, 'centripetal'), 160, .0125, 10), S));
  for (const [y, r, h] of [[oben - .02, .022, .05], [oben - .065, .018, .018], [-unten + .07, .019, .10], [-unten + .135, .022, .016], [-unten + .008, .022, .022]] as const) { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 14), M); o.position.y = y; g.add(o); }
  const hut = huetchen(); hut.position.copy(E); g.add(hut); return { g, hut };
}

export class Tod3D extends Held3D {
  protected override tracht: Tracht = { jacke: rock, hose: () => TUCH, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 ? [38, 38, 48] : p.y > 1.38 && Math.abs(p.x) < .09 ? HAUT : null, haar: HAAR, iris: TOD_AUGEN, augweiss: 0x050409, haut: 0x73718c, brauen: 0x8b8da2, kante: [.30, .33, .42] };
  private lid = 0; private hut!: T.Group;
  /** Beide Enden des Stabs in Bildpunkten vom Fußpunkt aus. */
  rohr(): [number, number][] { return [-1.36, .84].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  /** Unterkante des Hütchens, dort erlischt eine Flamme. */
  loescher(): [number, number] { return this.punkt(this.hut.localToWorld(v([0, -.24, 0]))); }
  /** Spitze der linken Finger, dort brennt die Flamme, die er ausdrückt. */ finger(): [number, number] { const h = this.welt('leftHand').getWorldPosition(new T.Vector3()), m = (this.welt('leftMiddleDistal') ?? this.welt('leftHand')).getWorldPosition(new T.Vector3()); return this.punkt(m.lerp(h, .1)); }
  private pupille: T.Vector3[] = [];
  /** Beide Lichtpunkte in Bildpunkten vom Fußpunkt aus. Sie liegen vor und außerhalb der Augenknochen und gehen mit dem Kopf. */
  augen(): [number, number][] { return this.pupille.map(p => this.punkt(this.welt('head').localToWorld(p.clone()))); }
  override nimm(): void { const s = stab(1.37, .84); this.hut = s.hut; this.axt.clear(); this.axt.add(s.g); }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(k: T.Vector3): void {
    this.gesicht(k); this.pupille = ['leftEye', 'rightEye'].map(n => { const p = this.welt(n).getWorldPosition(new T.Vector3()); p.x += Math.sign(p.x - k.x) * .0234; p.y -= .003; p.z += .045; return this.welt('head').worldToLocal(p); });
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', 1.28); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF);
    h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true);
    besatz(n => this.welt(n), this.scene, 0x1b1b24, 0x34354a, 0x000000);
    // Hoher Stehkragen, vorn ein schmaler Spalt
    const brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck'), F: [number, number] = [0x191921, 0x0a0a0f];
    fest(new T.Mesh(flaeche(48, 8, (u, q) => { const a = .16 + u * (TAU - .32), c = Math.cos(a); return [Math.sin(a) * (.066 + .020 * q + .010 * q * q), N.y - .035 + (.105 + .022 * -c) * q, N.z + .006 + c * (.064 + .018 * q)]; }), flach(...F, 'c=mix(vec3(.16,.17,.23),c,smoothstep(.02,.05,min(min(u.x,1.-u.x)*3.,1.-u.y)));')), brust);
    // Mantel: enge Taille, darunter fällt er in schweren Falten bis auf den Boden und läuft dort aus
    const lang = h.position.y, O = .24, R = new T.Group(), falte = (a: number, q: number) => 1 + (.050 * Math.sin(a * 9 + .8) + .032 * Math.sin(a * 5 + 2)) * glatt(.25, 1, q);
    const ring = (a: number, q: number, plus = 0): V => { const b = glatt(0, .28, q), s = glatt(.62, 1, q) ** 2; return [Math.sin(a) * ((.120 + .035 * b + .165 * q + .20 * s) * falte(a, q) + plus), O - (lang + O - .006) * q, Math.cos(a) * ((.098 + .038 * b + .135 * q + .14 * s) * falte(a, q) + plus)]; };
    R.add(new T.Mesh(flaeche(120, 40, (u, q) => ring(u * TAU, q)), flach(...F, 'float k=.0;for(int i=0;i<4;i++){float x=i==0?.026:i==1?.105:i==2?.88:.965;k=max(k,(1.-smoothstep(.0008,.0018,abs(u.x-x)))*step(i==0?.0:.16,u.y));}c=mix(c,vec3(.13,.14,.19),k);', .42)));
    const gold = flach(0xb8a57c, 0x5a4c34, '', .3); for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const q = (.045 + i * .115) / (lang + O) * 1, a = Math.asin(KX * (1 + .12 * i) / (.120 + .035 * glatt(0, .28, q) + .165 * q)) * s, P = ring(a, q, .003), o = new T.Mesh(new T.CylinderGeometry(.0105, .0105, .007, 14), gold); o.rotation.x = Math.PI / 2; o.position.set(...P); R.add(o); }
    R.position.y = h.position.y; R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
    this.haar.welle = .12; this.haar.rock = .20;
  }
  /** Schmales, altes Gesicht: hohle Wangen, dunkle Augenhöhlen, zwei Falten zwischen den Brauen. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
      if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x += x * (.34 * g(y + .036, .022) + .55 * g(y + .062, .016) - .07 * g(y - .004, .016)) * glatt(.0, .05, p.z - k.z); p.y -= .012 * glatt(.030, -.045, y); p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
      const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { const X = Math.abs(p.x - k.x), y = p.y - k.y; if (p.z < k.z) return HAUT; for (const [a, b, c, d] of FALTEN) { let q = 9; for (let i = 0; i <= 30; i++) { const s = i / 30, fx = (1 - s) ** 2 * a[0] + 2 * s * (1 - s) * b[0] + s * s * c[0], fy = (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * b[1] + s * s * c[1]; q = Math.min(q, Math.hypot(X - fx, y - fy) / (.3 + .7 * Math.sin(Math.PI * Math.min(.95, Math.max(.05, s))))); } if (q < d) return RISS; }
        return Math.hypot((X - .034) / .023, (y - .054) / .014) < 1 || X > .040 + Math.abs(y - .002) * .6 && y < .026 && y > -.050 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .12); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); this.hut.quaternion.copy(this.root.quaternion).multiply(this.axt.quaternion).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, .02 * Math.sin(t * .8))));
    const e = this.vrm.expressionManager; e?.setValue('sad', .45); e?.setValue('angry', .15); e?.setValue('blink', Math.max(this.lid, .10));
  }
}
/** Falten, gespiegelt auf beiden Seiten: Anfang, Biegung, Ende (Seite, Höhe über dem Kopfknochen), Stärke. */
const FALTEN: [[number, number], [number, number], [number, number], number][] = [
  [[.007, .076], [.0095, .084], [.008, .093], .0009], [[.016, .041], [.032, .031], [.048, .041], .0009],
];
