/** Die Knusperhexe: Boss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  kleine gebeugte alte Frau, Kopftuch und Dutt, gestricktes Schultertuch, lange Schürze, Zuckerstange als Stock, rosa glühende Augen. */
import { Held3D } from './held3d.ts';
import { flach, flaeche } from './faenger3d.ts';
import { augenart, irisAus } from './auge.ts';
import { bemale, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Ihre Augen, groß im Intro und klein am Modell. */
export const HEXE_AUGEN = augenart({ iris: irisAus('#ff3fa6', '#9a4dff'), pupille: 'oval', falten: 1, form: { hoch: 1.12, schraeg: -.42, wimpern: .3, braue: .38 }, haut: { licht: '#c08d98', schatten: '#5b414c', tief: '#1e1220', glut: '#ff5a9c' }, weiss: { oben: '#5a3450', unten: '#ffd9ea' }, haar: { dunkel: '#2c2833', bahn: '#5d5866', hell: '#a39cab', kante: '#ff9cc8' }, frisur: 'keine', schimmer: '#c23a78', licht: ['#ffe6f4', '#ff86c6', '#ff2f8e'] });
/** Beine gekürzt, damit sie klein ist: so viel des Ober- und Unterschenkels bleibt. */
const BEIN = .64;
const P0: Pose = { x: 0, y: -12, h: [0, -.02, -.05], hr: [0, 12, 0], cr: [0, 50, 0], kr: [2, 0, 3], fr: [-.075, 0, .02], frr: [-10, 0, 0], fl: [.075, 0, .02], flr: [10, 0, 0], g: [-.075, .70, .36], az: 0, el: 90, ro: 0, l: [.1, .7, .3], lf: 0, sep: .085, er: [-.8, -.7, -.2], elb: [.8, -.7, -.2], faust: .8, wut: 0 };
/** Haltungen: auf den Stock gestützt, Stock heben und deuten, lauern, getroffen, zusammengesunken. */
export const H_POSEN = {
  ruhe: P0,
  zeig: { ...P0, y: -30, cr: [-8, 20, 0], kr: [-4, 8, 0], g: [-.22, .98, .42], az: -30, el: 28, lf: 1, l: [.20, .56, .24] },
  lauer: { ...P0, cr: [6, 54, 4], kr: [10, -4, 12], h: [0, -.025, -.06] },
  zuck: { ...P0, h: [.05, -.03, -.10], cr: [-14, 14, 8], kr: [-10, -8, 14] },
  matt: { ...P0, h: [0, -.03, -.07], cr: [6, 58, 6], kr: [8, 34, 12] },
  // Ruhe: kichert in sich hinein, dreht dann viel zu weit den Kopf
  kichert: { ...P0, h: [0, -.05, -.07], cr: [0, 62, -6], kr: [-6, -8, 16], g: [-.075, .66, .36], lf: 1, l: [.03, 1.12, .24], elb: [.8, -.7, .2], faust: .3 },
  dreht: { ...P0, cr: [10, 50, 0], kr: [-62, -10, -14] },
  // Bricht die Lebkuchenfigur: hoch über den Kopf, dann übers Knie
  hebt: { ...P0, y: -26, h: [0, .01, -.02], cr: [0, -16, 0], kr: [-8, -20, 0], g: [-.24, 1.50, .22], az: -90, el: 12, lf: 1, l: [.24, 1.50, .22], faust: .9, wut: .6 },
  bricht: { ...P0, y: -34, h: [0, -.03, .02], cr: [0, 74, 0], kr: [-6, 22, -8], g: [-.24, .70, .44], az: -90, el: -16, lf: 1, l: [.24, .70, .44], faust: 1, wut: 1 },
  // Huscht tief übers Feld, hakt mit der Krücke ein, reißt das Opfer heran
  duckt: { ...P0, y: -58, h: [0, -.03, -.06], cr: [0, 88, 0], kr: [0, 4, 10], g: [-.24, .46, .02], az: 0, el: 8, lf: 1, l: [.20, .40, .40], faust: .2, wut: .8 },
  huscht: { ...P0, y: -78, h: [0, -.03, .10], cr: [0, 92, 0], kr: [0, -4, 0], g: [-.24, .62, -.28], az: 0, el: 16, lf: 1, l: [.16, .60, .66], faust: 0, wut: 1 },
  hakt: { ...P0, y: -80, h: [0, -.03, .14], cr: [0, 56, 0], kr: [0, 0, 0], g: [-.06, 1.02, .80], az: 0, el: 10, lf: 1, l: [.26, .84, -.36], faust: .2, wut: 1 },
  reisst: { ...P0, y: -40, h: [.04, -.03, -.12], cr: [-34, -22, 10], kr: [-34, -4, 8], g: [-.44, 1.06, -.04], az: -40, el: 34, lf: 1, l: [.40, 1.02, .16], faust: .2, wut: 1 },
  wirft: { ...P0, y: -62, h: [0, -.03, .06], cr: [-18, 34, 0], kr: [-6, -6, -6], lf: 1, l: [.06, 1.10, .70], elb: [.5, -.8, 0], faust: 0 },
  beschwoert: { ...P0, y: -20, cr: [0, -4, 0], kr: [-6, -14, 0], g: [-.34, 1.42, .26], az: -20, el: 74, lf: 1, l: [.42, 1.36, .18], faust: 0, wut: .8 },
  schlingt: { ...P0, y: -30, h: [0, -.03, 0], cr: [0, 58, 0], kr: [0, 16, 0], lf: 1, g: [-.12, .92, .34], l: [.03, 1.10, .28], elb: [.8, -.5, .2], faust: .4, wut: 1 },
  treff1: { ...P0, y: 4, h: [.06, -.02, -.14], cr: [-22, -26, 16], kr: [-18, -36, 22], g: [-.42, 1.02, .24], az: -60, el: 44, lf: 1, l: [.44, 1.12, .10], faust: 0 },
  treff2: { ...P0, y: -30, h: [.04, -.03, -.08], cr: [12, 90, -10], kr: [16, 62, -16], g: [-.075, .70, .40], lf: 1, l: [.28, .58, .30], faust: .1 },
  /** Ende: mitten in der Gebärde hart geworden. */ starr: { ...P0, y: -8, h: [0, -.01, -.02], cr: [8, 6, -12], kr: [12, -28, 18], g: [-.38, 1.00, .30], az: -26, el: 66, lf: 1, l: [.36, 1.34, .16], elb: [.9, -.4, 0], faust: 0 },
} satisfies Record<string, Pose>;
/** Harmlos auf den Stock gestützt. Alle paar Sekunden kichert sie in sich hinein, und dann dreht sich nur der Kopf, viel zu weit. */
export function hexeRuhe(t: number): Pose {
  const R = H_POSEN.ruhe, u = t % 11.3 - 8.9; if (u > 0) { const K = u < 1.2 ? H_POSEN.kichert : H_POSEN.dreht, z = u < 1.2 ? Math.floor(u * 12) % 2 : 0; return { ...K, h: [K.h[0], K.h[1] + .014 * z, K.h[2]], cr: [K.cr[0], K.cr[1] - 5 * z, K.cr[2]] }; }
  return { ...R, cr: [R.cr[0], R.cr[1] + 1.8 * Math.sin(t * 1.5), R.cr[2]], kr: [R.kr[0] + 3 * Math.sin(t * .7), R.kr[1], R.kr[2] + 2 * Math.sin(t * .9)] };
}

type RGB = [number, number, number];
const BLUSE: RGB = [30, 27, 34], NAHT: RGB = [92, 84, 100], SCHURZ: RGB = [124, 126, 146], SCHURZ_L: RGB = [74, 74, 92], KNOPF: RGB = [170, 162, 176], HAUT: RGB = [172, 140, 134], HOHL: RGB = [146, 112, 112];
/** Bluse mit Kragen und Knöpfen, darüber der Latz der Schürze mit zwei Trägern. */
const bluse = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y; if (p.z > 0 && x < .2 && y > 1) { if (y < 1.30 && x < .098) return x > .092 || y > 1.293 ? SCHURZ_L : SCHURZ; if (y < 1.47 && x > .066 && x < .094) return x > .070 && x < .090 ? SCHURZ : SCHURZ_L; for (const h of [1.34, 1.38, 1.42]) if (Math.hypot(x, y - h) < .006) return KNOPF; if (y > 1.44 && Math.abs(x - (y - 1.44) * .9) < .003) return NAHT; } return BLUSE; };
const HAAR = { licht: 0xa7a4b4, schatten: 0x565464, kurz: [
  // Glatt nach hinten gestrichen, nur an den Schläfen unter dem Tuch sichtbar
  [.030, [10, 62, 1.10], [34, 48, 1.14], [62, 26, 1.17], [84, 2, 1.16], [100, -14, 1.12]], [.030, [-10, 62, 1.10], [-34, 48, 1.14], [-62, 26, 1.17], [-84, 2, 1.16], [-100, -14, 1.12]],
  [.026, [14, 66, 1.08], [48, 46, 1.14], [74, 16, 1.18], [92, -10, 1.16], [106, -24, 1.10]], [.026, [-14, 66, 1.08], [-48, 46, 1.14], [-74, 16, 1.18], [-92, -10, 1.16], [-106, -24, 1.10]],
  [.024, [6, 60, 1.11], [24, 50, 1.14], [48, 34, 1.16], [70, 12, 1.17], [90, -8, 1.13]], [.024, [-6, 60, 1.11], [-24, 50, 1.14], [-48, 34, 1.16], [-70, 12, 1.17], [-90, -8, 1.13]],
] as [number, ...V[]][], lang: [] };

const strick = 'float m=abs(fract(u.y*13.+.18*sin(u.x*170.))-.5);float q=abs(fract(u.x*44.)-.5);c*=mix(.62,1.,smoothstep(.08,.2,m))*mix(.74,1.,smoothstep(.06,.18,q));';
/** Kopftuch: liegt eng über dem Haar, vorn gerade über der Stirn, die Ecken stehen seitlich ab, hinten geknotet. Mitte = Kopfmitte. */
function tuch(): T.Group {
  const G = new T.Group(), F: [number, number] = [0x8790a6, 0x434a60];
  G.add(new T.Mesh(flaeche(56, 18, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), tief = 1.38 + .52 * (1 - c) / 2 + .42 * s * s, h = w * tief, r = Math.sin(Math.min(h, 1.57)) ** .82, ecke = .24 * glatt(.80, 1, w) * Math.exp(-(((Math.abs(s) - .97) / .10) ** 2)) * (c < .35 ? 1 : .5), k = 1 + ecke + .012 * Math.sin(a * 9) * w; return [s * r * .101 * k, Math.cos(h) * .124 + .003 - ecke * .03, c * r * .118 * (1 + .25 * ecke)]; }), flach(...F, 'c*=mix(.88,1.,smoothstep(.06,.12,abs(fract(u.x*11.+.6*sin(u.y*5.))-.5)*step(.25,u.y)+step(u.y,.25)));c=mix(c*.55,c,smoothstep(.0,.035,1.-u.y));')));
  // Dutt, der oben aus dem Tuch schaut, mit gedrehten Strähnen
  const H = flach(0xb0adbd, 0x5a5868, 'float m=abs(fract(u.x*9.+u.y*2.4)-.5);c*=mix(.55,1.,smoothstep(.05,.14,m));'), d = new T.Mesh(new T.SphereGeometry(.045, 26, 18), H); d.scale.set(1.08, .86, 1); d.position.set(0, .146, -.024); G.add(d); const r = new T.Mesh(new T.TorusGeometry(.036, .012, 10, 26), H); r.rotation.x = Math.PI / 2; r.position.set(0, .121, -.020); G.add(r);
  // Knoten und zwei Zipfel im Nacken
  for (const s of [-1, 1]) G.add(new T.Mesh(flaeche(2, 6, (u, w) => [s * (.012 + .055 * w) + (u - .5) * .05 * Math.sin(Math.PI * (.15 + .75 * w)), -.055 - .085 * w, -.112 - .03 * w], ), flach(...F)));
  return G;
}
/** Zuckerstange, y entlang des Stocks (0 = rechte Hand), oben der Haken nach links im Bild. */
function stange(unten: number): T.Group {
  const G = new T.Group(), oben = .10, R = .058, P: T.Vector3[] = [v([0, -unten, 0]), v([0, 0, 0]), v([0, oben, 0])]; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 1.08; P.push(v([0, oben + Math.sin(a) * R, R - Math.cos(a) * R])); } P.push(v([0, oben - .055, 2 * R + .004]));
  const K = new T.CatmullRomCurve3(P, false, 'centripetal'), L = K.getLength(), g = new T.TubeGeometry(K, 150, .0155, 12), n = (L / .052).toFixed(1); // Streifen laufen schräg um die Stange
  G.add(new T.Mesh(g, flach(0xf4e6ea, 0xa78a98, `float s=fract(u.x*${n}+u.y);c=mix(c,mix(vec3(.42,.04,.14),vec3(.90,.14,.32),d),step(s,.46));`, .1))); return G;
}
export type HexeMiene = 'mild' | 'lauer' | 'wut' | 'schmerz';
const MIENE: Record<HexeMiene, Record<string, number>> = { mild: { relaxed: .5, sad: .25, blink: .40 }, lauer: { relaxed: .3, angry: .45, blink: .28 }, wut: { angry: .9, ih: .4 }, schmerz: { sad: .7, blink: .5, ih: .3 } };

export class Hexe3D extends Held3D {
  protected override tracht: Tracht = { jacke: bluse, hose: () => BLUSE, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 || p.y > 1.38 && Math.abs(p.x) < .09 ? HAUT : null, haar: HAAR, iris: HEXE_AUGEN, haut: 0x6a4c5a, brauen: 0x6b6876, kante: [.40, .06, .22] };
  miene: HexeMiene = 'mild'; private rock!: T.Group; private lid = 0; private schwung = 0; private vorX = 0;
  /** Beide Enden der Zuckerstange in Bildpunkten vom Fußpunkt aus. */
  rohr(): [number, number][] { return [-.67, .10].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  override nimm(): void { this.axt.clear(); this.axt.add(stange(.685)); }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(k: T.Vector3): void {
    const fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    this.gesicht(k); this.runzle(k);
    const t = tuch(); t.position.set(k.x, k.y + .108, k.z - .006); t.rotation.x = -.10; t.scale.setScalar(1.10); fest(t, 'head');
    // Schultertuch: Kragen um Hals und Brust, dazu je ein Stück, das mit dem Oberarm geht
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', F: [number, number] = [0x787286, 0x38334a], S = w('leftUpperArm'), hals = w('neck');
    fest(new T.Mesh(flaeche(72, 16, (u, q) => { const a = .62 + .10 * q + u * (TAU - 1.24 - .20 * q), s = Math.sin(a), c = Math.cos(a), A = glatt(0, .55, q), buckel = glatt(.2, -1, c), zack = q > .93 ? .5 * (Math.round(u * 72) % 2) : 0; return [s * (.070 + (Math.abs(S.x) + .085 - .070) * A + .01 * q), hals.y + .045 - .055 * A + .050 * buckel * Math.sin(Math.PI * Math.min(1, q * 1.4)) - .20 * Math.max(0, q - .30) / .7 * (c > 0 ? 1.05 : 1.2) - .02 * zack, hals.z + c * (.072 + .095 * A + .012 * q) + .010 - .055 * buckel * Math.sin(Math.PI * q)]; }), flach(...F, strick)), brust);
    for (const s of ['left', 'right'] as const) { const A = w(s + 'UpperArm'), E = w(s + 'LowerArm'), z = Math.sign(E.x - A.x); fest(new T.Mesh(flaeche(28, 12, (u, q) => { const a = u * TAU, r = (.070 + .020 * Math.sin(Math.PI * .5 * q)) * Math.min(1, .25 + q * 5), zack = q > .92 ? .014 * (Math.round(u * 28) % 2) : 0; return [A.x + z * (-.035 + .23 * q - zack), A.y + .004 + Math.cos(a) * r, A.z + Math.sin(a) * r * 1.02]; }), flach(...F, strick.replace('44.', '18.').replace('13.', '9.'))), s + 'UpperArm'); }
    // Kopf etwas größer, Beine kürzer: aus dem großen schlanken Grundkörper wird eine kleine alte Frau
    for (const b of [this.welt('head'), this.bone('head')!]) b.scale.setScalar(1.24);
    for (const s of ['left', 'right']) for (const n of ['LowerLeg', 'Foot']) for (const b of [this.welt(s + n), this.bone(s + n)!]) b.position.multiplyScalar(BEIN);
    const h = this.bone('hips')!, weg = (w('hips').y - .095) * (1 - BEIN); h.position.y -= weg;
    // Rock und Schürze hängen senkrecht von der Hüfte, unabhängig davon, wie tief sie sich beugt
    const lang = h.position.y - .075, R = this.rock = new T.Group(), falte = (a: number, q: number) => 1 + (.045 * Math.sin(a * 11 + 1) + .03 * Math.sin(a * 7)) * q, ring = (a: number, q: number, plus: number): V => { const b = glatt(0, .30, q); return [Math.sin(a) * ((.118 + .055 * b + .085 * q) * falte(a, q) + plus), .10 - (lang + .10) * q, Math.cos(a) * ((.105 + .050 * b + .085 * q) * falte(a, q) + plus)]; };
    R.add(new T.Mesh(flaeche(80, 24, (u, q) => ring(u * TAU, q, 0)), flach(0x26222c, 0x0f0c14)));
    R.add(new T.Mesh(flaeche(40, 22, (u, q) => ring((u - .5) * 2.15 * (1 - .06 * q), q * .80, .014 + .006 * q)), flach(0x7c7e92, 0x464860, 'float e=min(min(u.x,1.-u.x)*1.4,1.-u.y);c*=mix(.62,1.,smoothstep(.010,.016,abs(e-.030)));c*=mix(.72,1.,smoothstep(.02,.05,abs(fract(u.x*6.+.25*sin(u.y*4.))-.5)+smoothstep(.75,.2,u.y)));')));
    R.add(new T.Mesh(flaeche(48, 2, (u, q) => { const a = u * TAU; return [Math.sin(a) * .142, .075 - .034 * q, Math.cos(a) * .128]; }), flach(0x676980, 0x3a3b50))); R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
  }
  /** Breitere Wangen und Kiefer, schwere Tränensäcke, lange gebogene Nase. */
  private runzle(k: T.Vector3): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(); this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Face/i.test(m.name + (m.parent?.name ?? ''))) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); i4.copy(m.matrixWorld).invert();
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y, z = p.z - k.z, g = (a: number, b: number) => Math.exp(-((a / b) ** 2)), vorn = glatt(.0, .05, z);
        p.x += x * (.34 * g(y + .012, .026) + .16 * g(y - .02, .03)); p.y -= .004 * g(y + .02, .02) * vorn; const n = g(x, .0095) * g(y - NASE, .014) * glatt(.06, .085, z); p.z += .016 * n; p.y -= .006 * n; p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; });
  }
  /** Altes Gesicht: fahle Haut, Falten als feine Linien, längere Nase, schmalere Lippen. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { const x = Math.abs(p.x - k.x), y = p.y - k.y; if (p.z < k.z) return HAUT; for (const [a, b, c, d] of FALTEN) { let q = 9; for (let i = 0; i <= 40; i++) { const s = i / 40, X = (1 - s) ** 2 * a[0] + 2 * s * (1 - s) * b[0] + s * s * c[0], Y = (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * b[1] + s * s * c[1]; q = Math.min(q, Math.hypot(x - X, y - Y) / (.35 + .65 * Math.sin(Math.PI * Math.min(.95, Math.max(.05, s))))); } if (q < d) return [80, 52, 60]; } const u = Math.hypot((x - .032) / .021, (y - .052) / .012), w = Math.hypot((x - .045) / .012, (y - .012) / .024); return Math.min(u, w) < 1 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); const h = this.bone('hips')!.position, x = this.root.position.x; this.schwung += ((this.vorX - x) * 4 - this.schwung) * .2; this.vorX = x; this.rock.position.set(-h.x, h.y, -h.z); this.rock.rotation.set(.012 * Math.sin(t * 1.3), 0, .02 * Math.sin(t * 1.1) + Math.max(-.25, Math.min(.25, this.schwung)));
    const e = this.vrm.expressionManager, M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad', 'ih']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0));
  }
}
/** Höhe der Nasenspitze über dem Kopfknochen. */
const NASE = .021;
/** Falten, gespiegelt auf beiden Seiten: Anfang, Biegung, Ende (Seite, Höhe über dem Kopfknochen), Stärke. */
const FALTEN: [[number, number], [number, number], [number, number], number][] = [
  [[.015, .026], [.033, .018], [.034, -.012], .0016], [[.010, .050], [.030, .034], [.052, .050], .0014], [[.014, .042], [.032, .027], [.050, .040], .0011], [[.054, .060], [.064, .054], [.072, .042], .0012], [[.055, .066], [.068, .066], [.078, .058], .0012], [[.055, .054], [.060, .044], [.064, .034], .0010],
  [[0, .112], [.024, .118], [.056, .102], .0014], [[0, .124], [.026, .131], [.058, .115], .0014], [[0, .100], [.018, .106], [.040, .100], .0011], [[.006, .076], [.011, .087], [.007, .098], .0013], [[.047, .026], [.051, .008], [.042, -.010], .0012], [[.022, -.004], [.028, -.014], [.022, -.026], .0013],
  [[.007, .064], [.0065, .046], [.0118, .026], .0010], [[.0118, .026], [.0165, .017], [.0085, .0135], .0014] ];
