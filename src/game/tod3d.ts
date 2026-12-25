/** Gevatter Tod: Endboss auf demselben Grundkörper wie der Held (assets/held.glb). Kleidung, Schulterplatten, Stab und Glocke sind aus dem Drehblatt des Auftraggebers geschnitten (`tools/art/modelle/tod.py`) und liegen als Stoff auf runden Formen.
 *  Die Stille ist sein Effekt: Er bewegt sich kaum, nichts pulsiert. */
import { Held3D, Mantel } from './held3d.ts';
import { Stoffbild, kurve, schmal, stufe } from './modell.ts';
import BLATT from './modell/tod.json' with { type: 'json' };
import { flach, flaeche } from './faenger3d.ts';
import { augenart, irisAus } from './auge.ts';
import { bemale, type Stoff, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), D = Math.PI / 180;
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
  // Getroffen: der Oberkörper weicht zurück, die Hand fährt vor die Brust, dann hält er sich am Stab
  treff1: { ...P0, y: -26, h: [.03, -.01, -.05], hr: [-3, -10, 0], cr: [-14, -16, 4], kr: [-16, -18, 8], l: [.14, 1.42, .34], elb: [1, -.5, 0], faust: .1 },
  treff2: { ...P0, y: 8, h: [.02, -.03, -.02], hr: [4, 6, -2], cr: [16, 10, -5], kr: [24, 12, -8], l: [.06, 1.34, .30], elb: [1, -.6, -.2], faust: .55, fl: [.16, 0, .14] },
  taumelt: { ...P0, y: -14, h: [-.06, -.07, 0], hr: [8, -6, 4], cr: [24, -8, 9], kr: [30, -6, 14], g: [-.44, 1.30, .30], az: -84, el: 78, l: [.36, .98, .20], faust: .7, fl: [.20, 0, -.16] },
  // Er sinkt am Stab auf ein Knie
  kniet: { ...P0, y: -24, h: [-.02, -.56, -.04], hr: [6, 0, 0], cr: [22, 0, 4], kr: [30, 0, 8], fr: [-.10, .02, -.30], frr: [48, 0, 0], fl: [.10, .02, -.42], flr: [52, 6, 0], g: [-.40, 1.10, .34], az: -90, el: 86, l: [.12, .74, .34], elb: [1, -.3, 0], faust: .5 },
  // Er hebt den Stab und läutet, dann streckt er die Hand über das Feld
  laeutet: { ...P0, y: -6, cr: [-8, 6, 0], kr: [-10, 10, 2], g: [-.44, 1.74, .34], az: -86, el: 70, l: [.36, 1.02, .02] },
  gebietet: { ...P0, y: 10, cr: [-3, 12, -2], kr: [-2, 18, -4], g: [-.56, 1.40, .04], az: -96, el: 84, l: [.60, 1.52, .42], elb: [.6, -.8, -.3], faust: .06 },
} satisfies Record<string, Pose>;

type RGB = [number, number, number];
const TUCH: RGB = [27, 26, 32], HAUT: RGB = [206, 202, 212], STAHL: RGB = [62, 61, 72];
/** Drehblatt: Bildpunkte je Meter, Mitte der Vorderansicht, Bodenlinie. Damit liegt jeder Bildpunkt an seinem Ort am Körper. */
const PM = 573, hoch = (y: number): number => (1460 - y) / PM;
const HAAR = { licht: 0xf4f4fa, schatten: 0xa4a6bc, kurz: [
  // Mittelscheitel, glatt zu beiden Seiten, das Gesicht bleibt frei
  ...[1, -1].flatMap(s => [
    [.026, [180, 74, 1.05], [s * 3, 86, 1.08], [s * 26, 64, 1.14], [s * 48, 38, 1.21], [s * 56, 8, 1.23], [s * 60, -26, 1.23]], [.030, [180, 72, 1.05], [s * 40, 82, 1.09], [s * 56, 60, 1.15], [s * 66, 32, 1.21], [s * 70, 0, 1.23], [s * 72, -34, 1.24]],
    [.032, [180, 70, 1.05], [s * 80, 78, 1.09], [s * 78, 56, 1.15], [s * 86, 24, 1.21], [s * 88, -10, 1.24], [s * 88, -44, 1.36]], [.034, [180, 72, 1.05], [s * 110, 74, 1.09], [s * 102, 54, 1.15], [s * 106, 22, 1.22], [s * 108, -14, 1.30], [s * 108, -44, 1.50]],
    [.036, [0, 80, 1.05], [s * 130, 74, 1.10], [s * 130, 48, 1.17], [s * 132, 10, 1.26], [s * 132, -26, 1.42]], [.040, [0, 78, 1.05], [s * 164, 74, 1.10], [s * 164, 46, 1.17], [s * 164, 6, 1.26], [s * 164, -30, 1.42]],
    [.022, [180, 80, 1.05], [s * 3, 80, 1.10], [s * 14, 60, 1.16], [s * 30, 42, 1.22], [s * 45, 16, 1.24], [s * 52, -14, 1.24]] ] as [number, ...V[]][]),
] as [number, ...V[]][], lang: [1, -1].flatMap(s => [[50, .017, .44, 0], [60, .020, .50, 0], [68, .015, .36, 0], [104, .040, .66, .1], [112, .044, .78, .2], [124, .050, .84, .15], [138, .056, .88, .1], [153, .060, .94, .05], [170, .062, .98, 0]].map(([a, b, l, o]) => [s * a!, b!, l! + .03 * s, o!])) as [number, number, number, number][] };

/** Umhang aus dem Bild der Rückseite: liegt als Koller auf den Schultern, darunter frei fallender, zerrissener Stoff. */
const VON = 408, LANG = (1335 - VON) / PM, STOFF: Stoff = { aussen: 'vec3(.1)', aussenTief: 'vec3(.05)', innen: 'vec3(.1)', innenTief: 'vec3(.05)', naht: 'vec3(.1)', nahtInnen: 'vec3(.1)', laenge: LANG, weit: 2.3 };
class Umhang extends Mantel {
  private los: T.Matrix4; private z: number;
  constructor(H: Held3D, B: Stoffbild) {
    super(STOFF, 33, 24); this.los = H.welt('chest').matrixWorld.clone().invert(); this.z = H.welt('neck').getWorldPosition(new T.Vector3()).z; const g = this.mesh.geometry, i = g.index!, U = g.getAttribute('uv') as T.BufferAttribute; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); }
    for (let k = 0; k < U.count; k++) U.setXY(k, ...B.uv('umhang', 1 - U.getX(k), Math.max(.012, (VON + U.getY(k) * LANG * PM - 665) / 665))); this.mesh.material = B.stoff([.55, 1.1], [.115, .085, .125]); this.innen.visible = false; this.mesh.userData.form = undefined;
  }
  private mass(z: number): [number, number] { const y = VON + z / (this.ZE - 1) * LANG * PM; return [kurve([[VON, .085], [430, .19], [465, .275], [520, .315], [640, .36], [900, .50], [1250, .64], [1335, .66]], y), kurve([[VON, .085], [440, .13], [520, .17], [700, .21], [900, .26], [1335, .36]], y)]; }
  protected override traeger(H: Held3D): T.Matrix4 { return H.welt('chest').matrixWorld.clone().multiply(this.los); }
  protected override anker(h: T.Matrix4, s: number, z: number): T.Vector3 { const a = (-116 + 232 * s / (this.SP - 1)) * D, [x, t] = this.mass(z), f = 1 + .03 * Math.sin(s * 1.9) * z / this.ZE; return new T.Vector3(Math.sin(a) * x * f, hoch(VON) - z * this.len / (this.ZE - 1), this.z - Math.cos(a) * t * f).applyMatrix4(h); }
  protected override breite(z: number): number { const [x, t] = this.mass(z); return 232 * D * (x + t) / 2 / (this.SP - 1); }
  protected override koerper(H: Held3D): [T.Vector3, T.Vector3, number][] { const o = (n: string) => H.welt(n).getWorldPosition(new T.Vector3()), K = this.beine(H); for (const b of K) b[2] = .15; K.push([o('chest'), o('hips'), .15], [o('leftUpperArm'), o('rightUpperArm'), .09], [o('hips'), o('hips').add(new T.Vector3(0, -.8, 0)), .19]); for (const s of ['left', 'right']) { const a = o(s + 'UpperArm'), b = o(s + 'LowerArm'), c = o(s + 'Hand'); K.push([a, b, .10], [b, c, .06]); } return K; }
}

export class Tod3D extends Held3D {
  protected override tracht: Tracht = { jacke: () => TUCH, hose: () => TUCH, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 ? STAHL : p.y > 1.38 && Math.abs(p.x) < .09 ? HAUT : null, haar: { ...HAAR, verlauf: () => this.tuch.stueck('haar') }, iris: TOD_AUGEN, augweiss: 0x050409, haut: 0x8d8a9e, brauen: 0x3a3742, kante: [.30, .33, .42], hell: [.52, .92] };
  private lid = 0; private hut!: T.Group; private tuch!: Stoffbild; private schultern: { g: T.Group; s: 'left' | 'right'; ort: T.Vector3 }[] = [];
  /** Beide Enden des Stabs in Bildpunkten vom Fußpunkt aus. */
  rohr(): [number, number][] { return [-1.42, .95].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  /** Unterkante der Glocke, dort erlischt eine Flamme. */
  loescher(): [number, number] { return this.punkt(this.hut.localToWorld(v([0, -.32, 0]))); }
  /** Spitze der linken Finger, dort brennt die Flamme, die er ausdrückt. */ spitze(): [number, number] { const h = this.welt('leftHand').getWorldPosition(new T.Vector3()), m = (this.welt('leftMiddleDistal') ?? this.welt('leftHand')).getWorldPosition(new T.Vector3()); return this.punkt(m.lerp(h, .1)); }
  private pupille: T.Vector3[] = [];
  /** Beide Lichtpunkte in Bildpunkten vom Fußpunkt aus. Sie liegen vor und außerhalb der Augenknochen und gehen mit dem Kopf. */
  augen(): [number, number][] { return this.pupille.map(p => this.punkt(this.welt('head').localToWorld(p.clone()))); }
  /** Stab: Kopf und Glocke aus dem Bild, Schaft und Ringe rund. y entlang des Schafts, 0 = rechte Hand. */
  override nimm(): void {
    const B = this.tuch, g = new T.Group(), gold = flach(0xb08a48, 0x4a3518, 'c=mix(c,vec3(.93,.80,.50),smoothstep(.93,.97,sin(u.x*6.283+2.2))*d*.6);', .35), teil = (P: [number, number][], y: number) => { const o = new T.Mesh(new T.LatheGeometry(P.map(([r, h]) => new T.Vector2(r, h)), 16), gold); o.position.y = y; g.add(o); };
    teil([[.0135, -1.36], [.0125, 0], [.0125, .52]], 0); for (const y of [.455, .225, -1.285]) teil([[.013, -.035], [.020, -.026], [.015, -.014], [.024, 0], [.015, .014], [.020, .026], [.013, .035]], y); teil([[0, -.10], [.017, -.045], [.021, -.03], [.013, 0]], -1.36);
    const kopf = B.platte('stab', 190 / PM, 276 / PM, .034, .56); kopf.position.y = .49; kopf.scale.x = -1; g.add(kopf);
    const hut = this.hut = new T.Group(), eisen = flach(0x4c4c5a, 0x1c1c24); for (let i = 0; i < 6; i++) { const o = new T.Mesh(new T.TorusGeometry(.0085, .0032, 6, 10), eisen); o.scale.y = 1.5; o.rotation.y = i % 2 * Math.PI / 2; o.position.y = -.012 - i * .023; hut.add(o); }
    const prof: [number, number][] = [[.05, 0], [.12, .012], [.16, .30], [.24, .40], [.36, .47], [.55, .50], [.72, .60], [.82, .78], [.86, .96], [.90, .90]]; hut.add(new T.Mesh(B.schale(28, prof.length - 1, (u, w) => { const [y, r] = prof[Math.round(w * (prof.length - 1))]!, a = u * TAU; return { p: [Math.sin(a) * r * .068, -.146 - y * .164, Math.cos(a) * r * .068], b: B.uv('glocke', .5 + .47 * r * Math.sin(a), y) }; }), B.stoff([.62, 1.15])));
    hut.position.set(.079, .63, 0); g.add(hut); g.traverse(q => { q.frustumCulled = false; }); this.axt.clear(); this.axt.add(g);
  }
  override async lade(buf: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('tod', BLATT); await super.lade(buf); }
  protected override neuerMantel(): Mantel { return new Umhang(this, this.tuch); }
  protected override schmuck(k: T.Vector3): void {
    this.gesicht(k); this.pupille = ['leftEye', 'rightEye'].map(n => { const p = this.welt(n).getWorldPosition(new T.Vector3()); p.x += Math.sign(p.x - k.x) * .0234; p.y -= .003; p.z += .045; return this.welt('head').worldToLocal(p); });
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    schmal(this.vrm.scene, w('hips').y - .10, w('chest').y + .06, .15, .5, w('spine').z);
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', 1.28); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF);
    h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true); const B = this.tuch, stoff = B.stoff([.60, 1.12]), brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck');
    // Robe: vorn das Bild der Vorderseite an seinem Ort, seitlich und hinten die Faltenbahn der Seitenansicht
    const robe = (y0: number, y1: number, X: [number, number][], Z: [number, number][], falten: number): T.Group => { const G = new T.Group(), VORN = 64 * D, ort = (a: number, y: number): V => { const f = 1 + falten * (.020 * Math.sin(a * 9 + .8) + .014 * Math.sin(a * 5 + 2)) * stufe(.2, .9, Math.abs(Math.sin(a / 2))) * stufe(y0, y1, y); return [Math.sin(a) * kurve(X, y) / PM * f, hoch(y), N.z + .012 + Math.cos(a) * kurve(Z, y) * f * (Math.cos(a) < 0 ? .72 : 1)]; };
      G.add(new T.Mesh(B.schale(36, 40, (u, q) => { const a = (u * 2 - 1) * VORN, y = y0 + (y1 - y0) * q, p = ort(a, y); return { p, b: B.uv('robe', (224 + p[0] * PM) / 450, (y - 372) / 980) }; }), stoff));
      G.add(new T.Mesh(B.schale(60, 40, (u, q) => { const a = VORN + u * (TAU - 2 * VORN), y = y0 + (y1 - y0) * q, m = Math.abs((u * 3) % 2 - 1); return { p: ort(a, y), b: B.uv('seite', .06 + .88 * m, y > 1290 ? (y - 760) / 592 : .02 + .80 * stufe(300, 1290, y)) }; }), stoff)); return G; };
    fest(robe(372, 850, [[372, 50], [402, 60], [432, 96], [470, 102], [505, 96], [560, 104], [700, 109], [765, 112], [850, 126]], [[372, .070], [402, .085], [445, .145], [500, .158], [600, .158], [735, .142], [765, .138], [850, .150]], 0), brust);
    const R = robe(738, 1352, [[738, 113], [900, 145], [1100, 180], [1352, 212]], [[738, .143], [900, .175], [1100, .225], [1352, .285]], 1); R.position.y = 0; const G = new T.Group(); G.position.y = 0; G.add(R); this.rocks = G; this.steh = h.position.y; R.traverse(q => { q.frustumCulled = false; }); this.root.add(G);
    // Zerrissener Koller hinten über dem Umhang
    fest(new T.Mesh(B.schale(36, 8, (u, q) => { const a = (88 + 184 * u) * D, y = 430 + 238 * q; return { p: [Math.sin(a) * kurve([[430, .19], [480, .30], [668, .37]], y), hoch(y), N.z + Math.cos(a) * kurve([[430, .135], [500, .185], [668, .225]], y)], b: B.uv('kragen', u, Math.max(.02, (y - 566) / 102)) }; }), B.stoff([.55, 1.1], [.09, .08, .10])), brust);
    // Hoher Stehkragen mit zwei Spitzen
    fest(new T.Mesh(flaeche(48, 8, (u, q) => { const a = (50 + u * 260) * D, c = Math.cos(a), vorn = stufe(-.2, .55, c); return [Math.sin(a) * (.085 + .155 * q * (.75 + .25 * vorn) + .02 * vorn * q), hoch(412) + (hoch(326 + 14 * vorn) - hoch(412)) * q, N.z + .01 + c * (.085 + .06 * q)]; }), flach(0x1d1c24, 0x0c0b10, 'if(!gl_FrontFacing)c=mix(vec3(.10,.085,.115),vec3(.20,.17,.22),d);float e=min(min(u.x,1.-u.x)*5.,1.-u.y);c=mix(vec3(.30,.28,.34),c,smoothstep(.03,.05,abs(e-.07)));')), brust);
    // Schultern: Platte mit Schädel, Lasche, darunter die Fetzen. Sie hängen an der Brust und gehen mit dem Arm ein Stück mit (setze)
    const platte = B.stoff([.55, 1.2]); for (const s of ['left', 'right'] as const) { const z = Math.sign(w(s + 'UpperArm').x), J = new T.Vector3(z * .172, w(s + 'UpperArm').y, N.z + .015), g = new T.Group();
      const lage = (teil: string, x0: number, y0: number, b: number, t: number, X: [number, number][], Z: [number, number][], m: T.Material, w0 = 86) => g.add(new T.Mesh(B.schale(30, 14, (u, q) => { const a = (u * 2 - 1) * w0 * D, y = y0 + t * q, x = kurve(X, y), tz = Math.sin(a) * kurve(Z, y), c = Math.max(0, Math.cos(a)) ** .8; return { p: [z * (.12 + (x - .12) * c) - J.x, hoch(y) - J.y, tz], b: B.uv(teil, (tz * PM + x0) / b, q) }; }), m));
      lage('fetzen', 95, 505, 190, 163, [[505, .325], [668, .385]], [[505, .125], [668, .178]], B.stoff([.55, 1.1])); lage('lasche', 54, 505, 112, 72, [[505, .350], [577, .392]], [[505, .100], [577, .104]], platte); lage('schulter', 78, 382, 164, 154, [[382, .165], [392, .225], [410, .272], [440, .315], [480, .345], [536, .378]], [[382, .03], [400, .080], [430, .118], [465, .145], [536, .148]], platte);
      g.traverse(q => { q.frustumCulled = false; }); this.scene.add(g); this.schultern.push({ g, s, ort: this.welt(brust).worldToLocal(J.clone()) });
      // Armschiene
      const e = w(s + 'LowerArm'), H = w(s + 'Hand'), ax = H.clone().sub(e), L = ax.length(), o = new T.Mesh(B.schale(32, 10, (u, q) => { const a = u * TAU, r = .062 - .016 * q; return { p: [Math.cos(a) * r, L * (.18 + .84 * q), Math.sin(a) * r], b: B.uv('schiene', .03 + .95 * q, Math.abs((u * 2) % 1 * 2 - 1)) }; }), B.stoff([.6, 1.25])); o.position.copy(e); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax.normalize()); fest(o, s + 'LowerArm');
    }
    this.brust = brust; this.haar.welle = .12; this.haar.rock = .24; this.haar.dick = .07; this.haar.teilt = .10;
  }
  private brust = 'chest'; private rocks!: T.Group; private steh = 1;
  /** Sein Gesicht aus dem Bild, dazu schmalere Wangen und ein längeres Kinn. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2)), B = this.tuch;
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
      if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x += x * (.34 * g(y + .036, .022) + .55 * g(y + .062, .016) - .07 * g(y - .004, .016)) * stufe(.0, .05, p.z - k.z); p.y -= .012 * stufe(.030, -.045, y); p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
      const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { const x = p.x - k.x, y = p.y - k.y; if (p.z < k.z) return HAUT; const Y0 = 92 + (.055 - y) * 730, Y = Math.max(82, Y0), X = Math.max(-36, Math.min(36, x * 560)) * (1 - .62 * stufe(98, 80, Y0)); if (Math.hypot((Math.abs(x) - .036) / .026, (y - .054) / .013) < 1) return [30, 27, 36]; return B.farbe('gesicht', (64 + X) / 128, Y / 180); }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .12); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); this.hut.quaternion.copy(this.root.quaternion).multiply(this.axt.quaternion).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, .02 * Math.sin(t * .8))));
    const tief = this.bone('hips')!.position.y / this.steh; this.rocks.scale.set(1 + (1 - tief) * .5, tief, 1 + (1 - tief) * 1.5); this.rocks.position.set(-this.bone('hips')!.position.x * .8, 0, 0); const e = this.vrm.expressionManager; e?.setValue('sad', .20); e?.setValue('angry', .45); e?.setValue('blink', Math.max(this.lid, .10));
    // Schulterstücke: Lage der Brust, dazu ein Teil der Armhebung
    this.scene.updateMatrixWorld(true); const b = this.welt(this.brust), q = this.root.quaternion.clone().multiply(this.W.get(this.bone('upperChest') ? 'upperChest' : 'chest')!); for (const { g, s, ort } of this.schultern) { g.position.copy(b.localToWorld(ort.clone())); const arm = this.welt(s + 'LowerArm').getWorldPosition(new T.Vector3()).sub(this.welt(s + 'UpperArm').getWorldPosition(new T.Vector3())).normalize().applyQuaternion(q.clone().invert()), dreh = new T.Quaternion().setFromUnitVectors(new T.Vector3(s === 'left' ? .1 : -.1, -1, 0).normalize(), arm); g.quaternion.copy(q).multiply(new T.Quaternion().slerp(dreh, .5)); }
  }
}
