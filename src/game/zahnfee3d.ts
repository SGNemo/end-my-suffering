/** Die Zahnfee als Boss: auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  groß und schmal, langes glattes schwarzes Haar, enges schwarzes Kleid mit zerrissenem Saum, Zahnkette, Mottenflügel aus ihrem Bild, verzierte Zahnzange als Stab. Dunkel, nur Kanten und Augen leuchten magenta. */
import { Held3D } from './held3d.ts';
import { Stoffbild, kurve, schmal, stufe } from './modell.ts';
import BLATT from './modell/zahnfee.json' with { type: 'json' };
import { flach, flaeche } from './faenger3d.ts';
import { BILD } from './assets.ts';
import { FEE_AUGEN } from './intro_zahnfee.ts';
import { bemale, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
import type { VRM } from '@pixiv/three-vrm';
const TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const zuf = (i: number, k = 0) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1;
/** Gestreckt gegen den Grundkörper. */
const BEIN = 1.16, RUMPF = 1.05, ARM = 1.08;

const P0: Pose = { x: 0, y: -8, h: [.015, 0, 0], hr: [0, 0, -3], cr: [-2, 0, 3], kr: [2, 3, -11], fr: [-.06, 0, .03], frr: [-10, 0, 0], fl: [.07, 0, -.02], flr: [12, 0, 0], g: [-.43, 1.30, .20], az: -88, el: 85, ro: 0, l: [.36, .98, .14], lf: 1, sep: -.42, er: [-.8, -.6, -.1], elb: [.9, -.5, -.3], faust: .15, wut: 0 };
/** Haltungen: Zange quer vor dem Körper, zum Packen ausgestreckt, Beute hochgezogen, getroffen, zusammengesunken. */
export const Z_POSEN = {
  ruhe: P0,
  pack: { ...P0, lf: 0, y: -52, h: [0, -.03, .06], cr: [-6, 14, 2], kr: [-4, 2, -6], g: [-.16, 1.24, .46], az: -14, el: 12, elb: [.9, -.5, -.1], sep: -.34, fr: [-.10, 0, -.16], fl: [.10, 0, .20] },
  zieh: { ...P0, lf: 0, y: -40, h: [0, 0, -.05], cr: [-10, -12, -4], kr: [-6, -8, -10], g: [-.20, 1.50, .34], az: -30, el: 58, elb: [.9, -.5, -.1], sep: -.36, fr: [-.10, 0, -.12], fl: [.10, 0, .14] },
  // Libelle: hängt schräg in der Luft, schießt los, steht wieder
  spannt: { ...P0, lf: 0, x: -20, y: -44, h: [0, .02, -.10], hr: [0, 10, 0], cr: [-14, 16, 6], kr: [-10, 6, -4], fr: [-.06, .22, -.34], frr: [-10, 60, 0], fl: [.08, .10, -.20], flr: [10, 50, 0], g: [-.02, 1.42, .16], az: -18, el: 34, elb: [.9, -.5, -.1], sep: -.36, faust: 1 },
  stuerzt: { ...P0, lf: 0, x: 58, y: -66, h: [0, 0, .08], hr: [0, -8, 0], cr: [-4, -12, 0], kr: [0, -34, 0], fr: [-.05, .10, -.42], frr: [-6, 70, 0], fl: [.07, .02, -.56], flr: [6, 76, 0], g: [-.14, 1.52, .44], az: -6, el: 74, sep: -.40, er: [-.9, .2, 0], elb: [.9, .1, 0], faust: 1 },
  schnappt: { ...P0, lf: 0, x: 26, y: -72, h: [0, -.02, .10], hr: [0, 6, 0], cr: [-8, 16, 4], kr: [-4, -14, -8], fr: [-.10, .20, -.36], frr: [-6, 60, 0], fl: [.10, .04, .10], flr: [14, 20, 0], g: [-.14, 1.20, .56], az: -8, el: 20, elb: [.9, -.5, -.1], sep: -.34, faust: 1 },
  reisst: { ...P0, lf: 0, x: -30, y: -50, h: [0, -.04, -.14], hr: [0, -6, -6], cr: [-14, -10, -10], kr: [-6, 22, -14], fr: [-.16, .02, .30], frr: [-20, -20, 0], fl: [.14, 0, -.10], flr: [24, 0, 0], g: [-.10, 1.18, .24], az: -10, el: 16, elb: [.9, -.5, -.1], sep: -.32, faust: 1 },
  // Ruhe: Sie dreht die Zange vor dem Gesicht und zählt die Zähne daran
  zaehlt: { ...P0, y: -22, cr: [-4, 4, 3], kr: [-10, 8, -16], g: [-.12, 1.22, .32], az: -90, el: 84, lf: 1, l: [-.02, 1.52, .34], elb: [.9, -.6, 0], er: [-.8, -.7, 0] },
  treffA: { ...P0, x: -34, y: 6, h: [.08, .04, -.12], hr: [0, -12, 10], cr: [14, -20, 14], kr: [20, -26, 18], fr: [-.08, .24, .20], frr: [0, 30, 0], fl: [.10, .12, .26], flr: [0, 40, 0], g: [-.46, 1.28, .10], az: -120, el: 30, lf: 1, l: [.52, 1.36, -.06] },
  treffB: { ...P0, x: 14, y: -20, h: [.03, .02, -.05], hr: [0, 14, 0], cr: [4, 30, 6], kr: [10, 26, -14], fr: [-.05, .20, -.16], frr: [0, 60, 0], fl: [.08, .16, -.10], flr: [0, 60, 0], g: [-.20, 1.10, .26], az: -70, el: 50, lf: 1, l: [-.10, 1.12, .22] },
  // Ende: Sie lässt sich nach hinten fallen, Arme offen, ein höfliches Lächeln
  faellt: { ...P0, x: -16, y: -10, h: [0, .10, -.02], cr: [0, -20, 0], kr: [0, -30, -10], fr: [-.05, .24, .06], frr: [0, 40, 0], fl: [.06, .16, .02], flr: [0, 50, 0], g: [-.56, 1.40, .12], az: -100, el: -40, lf: 1, l: [.58, 1.42, .06], er: [-.3, -.9, -.2], elb: [.3, -.9, -.2], faust: 0 },
  zuck: { ...P0, h: [.05, -.02, -.06], cr: [10, -12, 9], kr: [14, -8, 12] },
  matt: { ...P0, h: [0, -.05, -.02], cr: [0, 20, 4], kr: [6, 32, -8] },
} satisfies Record<string, Pose>;

type RGB = [number, number, number];
const KLEID: RGB = [27, 26, 30], HAUT: RGB = [222, 212, 224], HOHL: RGB = [120, 92, 116], LIPPE: RGB = [120, 96, 124];
/** Oberteil: nackte Schultern und Oberarme, schwarze Träger, Handschuhe bis über den Ellbogen. */
const kleid = (p: T.Vector3): RGB => { const x = Math.abs(p.x); return x > .31 || x > .098 && x < .150 ? KLEID : x > .098 || p.y > 1.30 ? HAUT : KLEID; };
/** Mittelscheitel, glatt und schwer bis über die Hüfte. */
const HAAR = { licht: 0x1e1b27, schatten: 0x08070c, kurz: [1, -1].flatMap(s => [
  [.020, [0, 82, 1.07], [s * 4 + 2, 60, 1.18], [s * 9 + 3, 38, 1.25], [s * 11 + 3, 16, 1.27], [s * 7 + 4, 2, 1.27]], [.021, [0, 82, 1.07], [s * 14, 60, 1.18], [s * 24, 36, 1.25], [s * 31, 12, 1.27], [s * 28, -6, 1.27]],
  [.027, [0, 84, 1.06], [s * 9, 66, 1.16], [s * 15, 50, 1.21], [s * 29, 34, 1.24], [s * 44, 14, 1.25], [s * 53, -8, 1.24]], [.026, [180, 74, 1.05], [s * 3, 86, 1.08], [s * 26, 64, 1.14], [s * 48, 38, 1.21], [s * 56, 8, 1.23], [s * 60, -26, 1.23]], [.030, [180, 72, 1.05], [s * 40, 82, 1.09], [s * 56, 60, 1.15], [s * 66, 32, 1.21], [s * 70, 0, 1.23], [s * 72, -34, 1.24]],
  [.032, [180, 70, 1.05], [s * 80, 78, 1.09], [s * 78, 56, 1.15], [s * 86, 24, 1.21], [s * 88, -10, 1.24], [s * 88, -44, 1.36]], [.034, [180, 72, 1.05], [s * 110, 74, 1.09], [s * 102, 54, 1.15], [s * 106, 22, 1.22], [s * 108, -14, 1.30], [s * 108, -44, 1.50]],
  [.036, [0, 80, 1.05], [s * 130, 74, 1.10], [s * 130, 48, 1.17], [s * 132, 10, 1.26], [s * 132, -26, 1.42]], [.040, [0, 78, 1.05], [s * 164, 74, 1.10], [s * 164, 46, 1.17], [s * 164, 6, 1.26], [s * 164, -30, 1.42]],
  [.024, [180, 80, 1.05], [s * 3, 80, 1.10], [s * 14, 60, 1.17], [s * 32, 42, 1.22], [s * 47, 16, 1.24], [s * 54, -14, 1.24]] ] as [number, ...V[]][]) as [number, ...V[]][],
  lang: [1, -1].flatMap(s => [[48, .016, .46, .2], [58, .022, .60, .2], [70, .024, .70, .3], [96, .036, .92, .3], [98, .044, 1.02, .6], [110, .050, 1.10, .8], [122, .056, 1.14, .7], [136, .062, 1.12, .5], [152, .066, 1.16, .3], [170, .068, 1.12, .1]].map(([a, b, l, o]) => [s * a!, b!, l! + .03 * s, o!])) as [number, number, number, number][] };

/** Zahnzange: y entlang des Stabs (0 = obere Hand), oben zwei gebogene Backen, unten ein langer Dorn. */
function zange(): { g: T.Group; backen: T.Group[] } {
  const g = new T.Group(), gravur = (n: number) => `float a=u.x*${n}.,b=u.y*${n}.;float q=abs(sin(a*3.14+1.6*sin(b*2.1))*cos(b*3.14+1.3*sin(a*1.7)));c*=mix(.55,1.,smoothstep(.10,.24,q));`, S = flach(0xd6cdb6, 0x6b6152, gravur(7), .2), G = flach(0xa89f8a, 0x4a4438, gravur(12), .25), K = flach(0xdfd6c2, 0x7a705e, '', .2);
  const dreh = (P: [number, number][], m: T.Material) => g.add(new T.Mesh(new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), 22), m));
  dreh([[.0005, -1.52], [.006, -1.30], [.012, -.62], [.0135, -.50]], K); dreh([[.0135, -.52], [.021, -.50], [.022, .02], [.024, .14]], G); dreh([[.024, .13], [.033, .16], [.052, .205], [.040, .235], [.020, .25]], S);
  for (const [y, r] of [[-.51, .026], [-.485, .024], [-.40, .0255], [-.375, .024], [-.29, .0255], [-.10, .026], [.02, .027], [.045, .026], [.13, .030]] as const) dreh([[r - .006, y - .010], [r, y - .006], [r, y + .006], [r - .006, y + .010]], K);
  const kn = new T.Mesh(new T.SphereGeometry(.043, 22, 16), S); kn.scale.set(1.05, 1, .8); kn.position.y = .245; g.add(kn);
  for (const s of [1, -1]) { const d = new T.Mesh(new T.ConeGeometry(.015, .085, 10), K); d.position.set(s * .062, .212, 0); d.rotation.z = -s * 1.95; g.add(d); }
  // Backen: aus dem Gelenk weit nach außen und oben wieder aufeinander zu, die Enden eingerollt
  const backen = [1, -1].map(s => { const B = new T.Group(), k = new T.CatmullRomCurve3(([[.012, .018, 0], [.070, .032, 0], [.128, .085, 0], [.146, .165, 0], [.118, .238, 0], [.070, .268, 0], [.032, .252, 0]] as V[]).map(([x, y, z]) => v([s * x, y, z]))), n = v([0, 0, 1]);
    B.add(new T.Mesh(flaeche(16, 44, (u, w) => { const P = k.getPoint(w), t = k.getTangent(w), q = t.clone().cross(n).normalize(), a = u * TAU, r = (.018 + .013 * Math.sin(Math.PI * Math.min(1, w * .92 + .06))) * (w > .985 ? .3 : 1); return [P.x + q.x * Math.cos(a) * r, P.y + q.y * Math.cos(a) * r, Math.sin(a) * r * .72]; }), S));
    const e = new T.Mesh(new T.CylinderGeometry(.031, .031, .036, 20), flach(0xdfd6c2, 0x7a705e, 'float w=length(u-.5)*2.;c*=mix(.5,1.,smoothstep(.10,.2,abs(sin(w*9.))));', .2)); e.rotation.x = Math.PI / 2; e.position.set(s * .038, .243, 0); B.add(e); B.position.set(s * .012, .258, 0); g.add(B); return B; });
  return { g, backen };
}

export type FeeMiene = 'mild' | 'kalt' | 'schmerz';
const MIENE: Record<FeeMiene, Record<string, number>> = { mild: { relaxed: .55, blink: .08 }, kalt: { relaxed: .25, angry: .55, blink: .10 }, schmerz: { sad: .7, angry: .3, blink: .4 } };

/** Schmale Taille, Brust und schmale Schultern: formt das Oberteil des Grundkörpers. */
export function taille(vrm: VRM): void {
  const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
  vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Tops/.test(([m.material].flat()[0] as T.Material).name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); i4.copy(m.matrixWorld).invert(); const ix = m.geometry.index!, ids = new Set<number>(); for (let i = 0; i < ix.count; i++) ids.add(ix.getX(i));
    for (const i of ids) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = Math.abs(p.x), innen = 1 - glatt(.13, .19, x), t = innen * g(p.y - 1.15, .11); p.x *= 1 - .24 * t - .08 * innen * g(p.y - 1.34, .12); p.z *= 1 - .20 * t; if (p.z > 0) p.z += .030 * g(x - .058, .044) * g(p.y - 1.325, .050) * innen; if (x > .15) { const y0 = 1.415; p.y = y0 + (p.y - y0) * (1 - .16 * glatt(.15, .24, x)); p.z *= 1 - .16 * glatt(.15, .24, x); } p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; });
}
/** Schmales blasses Gesicht, dunkel um die Augen. Orte bezogen auf den Kopfknochen. */
export function antlitz(vrm: VRM, k: T.Vector3, haende: Tracht['haende'], HAUT: RGB, HOHL: RGB, LIPPE: RGB, mund = 9, dick = .0012): void {
  // Haut an Bauch, Hals und Fingern ist auf mehrere Netze verteilt, alle bekommen Kleid und Handschuhe
  vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Body_00_SKIN/.test(M.name) || !M.map) return; const n = bemale(m, M.map, haende, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
  vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
    if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x -= x * .03 * g(y + .0, .035) * glatt(.0, .05, p.z - k.z); p.y -= .003 * glatt(.030, -.045, y); p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
    const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
    const n = bemale(m, M.map, q => { const X = Math.abs(q.x - k.x), y = q.y - k.y; if (q.z < k.z) return HAUT; if (X < .026 && Math.abs(y - (-.012 + mund * X * X)) < dick * (1 - (X / .026) ** 2 * (dick > .002 ? 1 : 0))) return LIPPE; return Math.hypot((X - .034) / .024, (y - .052) / .015) < 1 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
}

export class Zahnfee3D extends Held3D {
  protected override tracht: Tracht = { jacke: kleid, hose: () => KLEID, haende: p => Math.abs(p.x) > .31 ? KLEID : HAUT, haar: HAAR, iris: FEE_AUGEN, augweiss: 0xcfc6de, haut: 0x857aa0, brauen: 0x1a1420, kante: [.50, .05, .34], hell: [.58, .95] };
  miene: FeeMiene = 'mild'; /** 0 offen, 1 geschlossen. */ zange = 0;
  private lid = 0; private backen: T.Group[] = []; private schwingen: { m: T.Mesh; s: number; unten: number }[] = []; private saum!: T.Group; private vorX = 0; private schwung = 0;
  /** Beide Enden der Zange in Bildpunkten vom Fußpunkt aus: Dornspitze und Mitte zwischen den Backen. */
  rohr(): [number, number][] { return [-1.52, .47].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  override nimm(): void { const z = zange(); this.backen = z.backen; this.axt.clear(); this.axt.add(z.g); }
  /** 0 hängend, 1 aufgespannt. */ spannung = 0;
  /** Mitte zwischen den Backen und Halsansatz in Bildpunkten vom Fußpunkt aus. */
  orte(): { maul: [number, number]; hals: [number, number] } { return { maul: this.rohr()[1]!, hals: this.knochen('neck') }; }
  private tuch!: Stoffbild;
  override async lade(buf: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('zahnfee', BLATT); await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(k: T.Vector3): void {
    antlitz(this.vrm, k, this.tracht.haende, HAUT, HOHL, LIPPE); taille(this.vrm); this.gesicht(k); const B = this.tuch;
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', .90); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF); h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true);
    const brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck'), F: [number, number] = [0x1d1c28, 0x0a0912];
    // Hoher enger Kragen, vorn die Schließe aus dem Bild
    const kr = (a: number, q: number, plus = 0): V => { const c = Math.cos(a); return [Math.sin(a) * (.080 - .018 * glatt(0, .6, q) + plus), N.y - .035 + (.098 - .020 * c) * q, N.z + .006 + c * (.076 - .012 * q + plus)]; };
    fest(new T.Mesh(flaeche(56, 6, (u, q) => { const p = kr(u * TAU, q); if (q > .99) p[1] += Math.round(u * 56) % 2 ? -.008 : 0; return p; }), flach(...F)), 'neck'); fest(new T.Mesh(B.schale(12, 6, (u, q) => ({ p: kr((u - .5) * 1.25, 1 - q, .002), b: B.uv('kragen', u, q) })), B.stoff([.7, 1.1])), 'neck');
    // Zahnkette
    const zahn = flach(0xeee4cc, 0x958a78, '', .1), Z = new T.Group(); for (let i = -7; i <= 7; i++) { const a = i * .165, l = [.062, .034, .050, .032, .056, .030, .042, .026][Math.abs(i)]!, o = new T.Mesh(new T.ConeGeometry(.0088, l, 8), zahn); o.position.set(Math.sin(a) * .100, N.y - .018 - .040 * Math.cos(a) - l / 2, N.z + .024 + Math.max(0, Math.cos(a)) ** .45 * .116 + l * .20); o.rotation.set(Math.PI - .28 * Math.cos(a), 0, 0); Z.add(o); }
    Z.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return v([Math.sin(a) * .100, N.y - .016 - .040 * Math.cos(a), N.z + .020 + (Math.cos(a) > 0 ? Math.cos(a) ** .45 * .116 : Math.cos(a) * .09)]); }), true), 60, .0032, 6), zahn)); fest(Z, brust);
    // Maßstab: Bund bis Boden im Drehblatt (Zeile 515 bis 1090) auf Bund bis Boden am Modell
    const hy = w('hips').y, O = .13, M = (h.position.y + O) / 575, X = (y: number, P: [number, number][]) => kurve(P, y) * M, ho = (y: number) => hy + O + (515 - y) * (N.y - hy - O) / 197; schmal(this.vrm.scene, hy - .10, ho(400), .12, .72, w('spine').z);
    // Mieder, vorn mit Spitze, hinten geschnürt
    const taille_: [number, number][] = [[352, 62], [380, 63], [400, 58], [450, 45], [490, 50], [548, 58]], tz: [number, number][] = [[352, 46], [380, 60], [405, 56], [440, 41], [490, 42], [548, 52]];
    fest(B.rund(30, 20, 'mieder', 'miederh', B.stoff([.62, 1.0]), (a, q, vo) => { const y = vo ? 352 + 196 * q : 396 + 130 * q, c = Math.cos(a); return [Math.sin(a) * X(y, taille_) * 1.02, ho(y) - (vo ? 0 : 0), N.z + .012 + c * X(y, vo ? tz : [[396, 44], [526, 48]]) * 1.05]; }), brust);
    // Rock in zwei Lagen, Schnitt und Spitze aus dem Bild
    const R = this.saum = new T.Group(); R.add(B.rund(44, 30, 'rock', 'rockh', B.stoff([.55, .98], [.04, .035, .05]), (a, q) => { const y = 505 + 495 * q, r = X(y, [[505, 57], [560, 80], [650, 125], [730, 160], [800, 178], [900, 212], [1000, 218]]), f = 1 + (.026 * Math.sin(a * 9 + .8) + .018 * Math.sin(a * 5 + 2)) * q * stufe(.15, .6, Math.abs(Math.sin(a))); return [Math.sin(a) * r * f, O - (y - 515) * M, Math.cos(a) * r * f * (.94 - .22 * q)]; }));
    R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
    // Flügel aus der Rückansicht, Wurzel zwischen den Schulterblättern. Ausschnitt in Bildpunkten [links, oben, breit, hoch], Wurzel bei (290, 350)
    const W = w(brust), flug = B.stoff([.62, .92]); for (const [unten, teil, [x0, y0, b, t]] of [[1, 'unten', [60, 346, 240, 184]], [0, 'oben', [8, 126, 292, 250]]] as [number, string, [number, number, number, number]][]) for (const s of [-1, 1]) {
      const m = new T.Mesh(B.schale(20, 18, (u, q) => { const x = 290 - x0 - b * u, y = 350 - y0 - t * q, d = Math.hypot(x, y) / 300; return { p: [s * x * M, y * M, -.10 * Math.sin(d * 1.9) + .03 * Math.sin(q * 9 + d * 3) * d], b: B.uv(teil, u, q) }; }), flug);
      m.position.set(s * .016, ho(362 + 6 * unten), W.z - .085 - .02 * unten); m.frustumCulled = false; m.userData.ohneLinie = true; this.schwingen.push({ m, s, unten }); this.scene.add(m); m.updateMatrixWorld(true); this.welt(brust).attach(m); m.userData.ruhe = m.quaternion.clone(); }
    this.haar.welle = .12; this.haar.rock = .15; this.haar.dick = .02; this.haar.teilt = .08;
  }
  /** Ihr Gesicht mit dem viel zu breiten Grinsen aus der Nahaufnahme, die Augen sind die des Modells. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    const B = this.tuch; this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const Q = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(Q.name) || !Q.map) return;
      const n = bemale(m, Q.map, p => { const x = p.x - k.x, y = p.y - k.y; if (p.z < k.z) return HAUT; if (Math.hypot((Math.abs(x) - .034) / .026, (y - .053) / .0165) < 1) return HOHL; const Y = 100 + (.055 - y) * 1340; if (Y < 128 && (Y < 84 || Math.abs(x) < .012 || x > .02)) return HAUT; return B.farbe('gesicht', (120 + Math.max(-70, Math.min(70, x * 1350))) / 240, Math.min(226, Y) / 260); }, 1024, false); Q.map = n; Q.shadeMultiplyTexture = n; });
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .22); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); const h = this.bone('hips')!.position, x = this.root.position.x; this.schwung += ((this.vorX - x) * 4 - this.schwung) * .2; this.vorX = x; this.saum.position.set(-h.x, h.y, -h.z); this.saum.rotation.set(.010 * Math.sin(t * 1.3), 0, .015 * Math.sin(t * 1.1) + Math.max(-.25, Math.min(.25, this.schwung)));
    this.backen.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (.16 * this.zange - .02); });
    // Die Flügel atmen langsam, die unteren etwas später
    this.schwingen.forEach(({ m, s, unten }) => { const a = Math.sin(t * 1.15 - unten * .7); m.quaternion.copy(m.userData.ruhe as T.Quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, s * (.05 + .07 * a), s * (.012 + .018 * a + (.42 - .22 * unten) * this.spannung)))); });
    const e = this.vrm.expressionManager, M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad', 'ih']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0));
  }
}
