/** Die Knusperhexe: Boss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  kleine gebeugte alte Frau, Kopftuch und Dutt, gestricktes Schultertuch, lange Schürze, Zuckerstange als Stock, rosa glühende Augen. */
import { Held3D } from './held3d.ts';
import { Stoffbild, Umlage, kurve, schmal, stufe } from './modell.ts';
import BLATT from './modell/hexe.json' with { type: 'json' };
import { flach, flaeche } from './faenger3d.ts';
import { augenart, irisAus } from './auge.ts';
import { bemale, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Ihre Augen, groß im Intro und klein am Modell. */
export const HEXE_AUGEN = augenart({ iris: irisAus('#ff3fa6', '#9a4dff'), pupille: 'oval', falten: 1, form: { hoch: 1.12, schraeg: -.42, wimpern: .3, braue: .38 }, haut: { licht: '#c08d98', schatten: '#5b414c', tief: '#1e1220', glut: '#ff5a9c' }, weiss: { oben: '#5a3450', unten: '#ffd9ea' }, haar: { dunkel: '#2c2833', bahn: '#5d5866', hell: '#a39cab', kante: '#ff9cc8' }, frisur: 'keine', schimmer: '#c23a78', licht: ['#ffe6f4', '#ff86c6', '#ff2f8e'] });
/** Beine gekürzt, damit sie klein ist: so viel des Ober- und Unterschenkels bleibt. */
const BEIN = .80;
const P0: Pose = { x: 0, y: -12, h: [0, -.02, -.05], hr: [0, 12, 0], cr: [0, 24, 0], kr: [2, 2, 3], fr: [-.075, 0, .02], frr: [-10, 0, 0], fl: [.075, 0, .02], flr: [10, 0, 0], g: [-.31, .82, .20], az: 0, el: 90, ro: 0, l: [.17, .85, .32], lf: 1, sep: .085, er: [-.8, -.7, -.2], elb: [.8, -.7, -.2], faust: .8, wut: 0 };
/** Haltungen: auf den Stock gestützt, Stock heben und deuten, lauern, getroffen, zusammengesunken. */
export const H_POSEN = {
  ruhe: P0,
  zeig: { ...P0, y: -30, cr: [-8, 20, 0], kr: [-4, 8, 0], g: [-.22, 1.10, .42], az: -30, el: 28, lf: 1, l: [.20, .68, .24] },
  lauer: { ...P0, cr: [6, 54, 4], kr: [10, -4, 12], h: [0, -.025, -.06] },
  zuck: { ...P0, h: [.05, -.03, -.10], cr: [-14, 14, 8], kr: [-10, -8, 14] },
  matt: { ...P0, h: [0, -.03, -.07], cr: [6, 58, 6], kr: [8, 34, 12] },
  // Ruhe: kichert in sich hinein, dreht dann viel zu weit den Kopf
  kichert: { ...P0, h: [0, -.05, -.07], cr: [0, 62, -6], kr: [-6, -8, 16], g: [-.075, .78, .36], lf: 1, l: [.03, 1.24, .24], elb: [.8, -.7, .2], faust: .3 },
  dreht: { ...P0, cr: [10, 50, 0], kr: [-62, -10, -14] },
  // Bricht die Lebkuchenfigur: hoch über den Kopf, dann übers Knie
  hebt: { ...P0, y: -26, h: [0, .01, -.02], cr: [0, -16, 0], kr: [-8, -20, 0], g: [-.24, 1.62, .22], az: -90, el: 12, lf: 1, l: [.24, 1.62, .22], faust: .9, wut: .6 },
  bricht: { ...P0, y: -34, h: [0, -.03, .02], cr: [0, 74, 0], kr: [-6, 22, -8], g: [-.24, .82, .44], az: -90, el: -16, lf: 1, l: [.24, .82, .44], faust: 1, wut: 1 },
  // Huscht tief übers Feld, hakt mit der Krücke ein, reißt das Opfer heran
  duckt: { ...P0, y: -58, h: [0, -.03, -.06], cr: [0, 88, 0], kr: [0, 4, 10], g: [-.24, .58, .02], az: 0, el: 8, lf: 1, l: [.20, .52, .40], faust: .2, wut: .8 },
  huscht: { ...P0, y: -78, h: [0, -.03, .10], cr: [0, 92, 0], kr: [0, -4, 0], g: [-.24, .74, -.28], az: 0, el: 16, lf: 1, l: [.16, .72, .66], faust: 0, wut: 1 },
  hakt: { ...P0, y: -80, h: [0, -.03, .14], cr: [0, 56, 0], kr: [0, 0, 0], g: [-.06, 1.14, .80], az: 0, el: 10, lf: 1, l: [.26, .96, -.36], faust: .2, wut: 1 },
  reisst: { ...P0, y: -40, h: [.04, -.03, -.12], cr: [-34, -22, 10], kr: [-34, -4, 8], g: [-.44, 1.18, -.04], az: -40, el: 34, lf: 1, l: [.40, 1.14, .16], faust: .2, wut: 1 },
  wirft: { ...P0, y: -62, h: [0, -.03, .06], cr: [-18, 34, 0], kr: [-6, -6, -6], lf: 1, l: [.06, 1.22, .70], elb: [.5, -.8, 0], faust: 0 },
  beschwoert: { ...P0, y: -20, cr: [0, -4, 0], kr: [-6, -14, 0], g: [-.34, 1.54, .26], az: -20, el: 74, lf: 1, l: [.42, 1.48, .18], faust: 0, wut: .8 },
  schlingt: { ...P0, y: -30, h: [0, -.03, 0], cr: [0, 58, 0], kr: [0, 16, 0], lf: 1, g: [-.12, 1.04, .34], l: [.03, 1.22, .28], elb: [.8, -.5, .2], faust: .4, wut: 1 },
  treff1: { ...P0, y: 4, h: [.06, -.02, -.14], cr: [-22, -26, 16], kr: [-18, -36, 22], g: [-.42, 1.14, .24], az: -60, el: 44, lf: 1, l: [.44, 1.24, .10], faust: 0 },
  treff2: { ...P0, y: -30, h: [.04, -.03, -.08], cr: [12, 90, -10], kr: [16, 62, -16], g: [-.075, .82, .40], lf: 1, l: [.28, .70, .30], faust: .1 },
  /** Ende: mitten in der Gebärde hart geworden. */ starr: { ...P0, y: -8, h: [0, -.01, -.02], cr: [8, 6, -12], kr: [12, -28, 18], g: [-.38, 1.12, .30], az: -26, el: 66, lf: 1, l: [.36, 1.46, .16], elb: [.9, -.4, 0], faust: 0 },
  // Ruft den Ofen herbei, jubelt, wankt, bricht in die Knie
  ruft: { ...P0, y: -20, cr: [0, -8, 0], kr: [-6, -18, 0], g: [-.38, 1.56, .22], az: -20, el: 74, l: [.44, 1.50, .16], faust: 0, wut: .8 },
  jubelt: { ...P0, y: -6, h: [0, 0, -.03], cr: [6, -14, 4], kr: [10, -26, 6], g: [-.42, 1.34, .16], az: -40, el: 60, l: [.40, 1.44, .10], faust: .5, wut: .5 },
  wankt: { ...P0, y: 6, h: [.03, -.05, -.04], cr: [6, 40, 10], kr: [14, 24, 16], g: [-.26, .82, .28], l: [.20, 1.16, .34], elb: [.9, -.6, .1], faust: .3 },
  kniet: { ...P0, y: -26, h: [0, -.34, -.04], cr: [4, 46, 6], kr: [6, 34, 10], fr: [-.075, .02, -.20], frr: [40, 0, 0], fl: [.075, .02, -.22], flr: [40, 0, 0], g: [-.28, .64, .30], l: [.14, .30, .42], faust: .2 },
} satisfies Record<string, Pose>;
/** Harmlos auf den Stock gestützt. Alle paar Sekunden kichert sie in sich hinein, und dann dreht sich nur der Kopf, viel zu weit. */
export function hexeRuhe(t: number): Pose {
  const R = H_POSEN.ruhe, u = t % 11.3 - 8.9; if (u > 0) { const K = u < 1.2 ? H_POSEN.kichert : H_POSEN.dreht, z = u < 1.2 ? Math.floor(u * 12) % 2 : 0; return { ...K, h: [K.h[0], K.h[1] + .014 * z, K.h[2]], cr: [K.cr[0], K.cr[1] - 5 * z, K.cr[2]] }; }
  return { ...R, cr: [R.cr[0], R.cr[1] + 1.8 * Math.sin(t * 1.5), R.cr[2]], kr: [R.kr[0] + 3 * Math.sin(t * .7), R.kr[1], R.kr[2] + 2 * Math.sin(t * .9)] };
}

type RGB = [number, number, number];
const BLUSE: RGB = [36, 33, 41], HAUT: RGB = [190, 180, 180], HOHL: RGB = [92, 66, 72];
const bluse = (): RGB => BLUSE;
const HAAR = { licht: 0xa3a3a9, schatten: 0x6b6b74, kurz: [
  // Mittelscheitel unter dem Tuch, zu beiden Seiten am Gesicht herab
  ...[1, -1].flatMap(s => [
    [.030, [0, 78, 1.08], [s * 10, 62, 1.16], [s * 30, 42, 1.21], [s * 46, 16, 1.23], [s * 54, -10, 1.24], [s * 58, -34, 1.24]], [.034, [0, 76, 1.07], [s * 26, 62, 1.15], [s * 48, 42, 1.20], [s * 62, 14, 1.23], [s * 68, -14, 1.24], [s * 70, -38, 1.26]],
    [.036, [0, 74, 1.06], [s * 50, 60, 1.13], [s * 74, 36, 1.18], [s * 84, 8, 1.21], [s * 88, -20, 1.24], [s * 88, -42, 1.30]], [.036, [180, 70, 1.05], [s * 100, 56, 1.12], [s * 108, 26, 1.17], [s * 112, -6, 1.20], [s * 114, -30, 1.26]] ] as [number, ...V[]][]),
] as [number, ...V[]][], lang: [1, -1].flatMap(s => [[50, .019, .30, .5], [58, .026, .37, .6], [66, .022, .33, .8], [76, .024, .26, .9]].map(([a, b, l, o]) => [s * a!, b!, l! + .025 * s, o!])) as [number, number, number, number][] };

/** Kopftuch: liegt eng über dem Haar, vorn gerade über der Stirn, die Ecken stehen seitlich ab, hinten geknotet. Mitte = Kopfmitte. */
function tuch(B: Stoffbild): T.Group {
  const G = new T.Group(), F: [number, number] = [0x4f525d, 0x31333d];
  G.add(new T.Mesh(flaeche(56, 18, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), tief = 1.12 + 1.16 * (1 - c) / 2 + .66 * s * s, h = w * tief, r = h < 1.57 ? Math.sin(h) ** .82 : 1 - .20 * (h - 1.57) ** 1.2 * (1 - c) / 1.6, ecke = .24 * glatt(.80, 1, w) * Math.exp(-(((Math.abs(s) - .97) / .10) ** 2)) * (c < .35 ? 1 : .5), k = 1 + ecke + .012 * Math.sin(a * 9) * w; return [s * r * .101 * k, Math.cos(h) * .124 + .003 - ecke * .03, c * r * .118 * (1 + .25 * ecke)]; }), flach(...F, 'c*=mix(.86,1.,smoothstep(.02,.05,abs(u.y-.55-.10*sin(u.x*12.6))));c=mix(c*.55,c,smoothstep(.0,.035,1.-u.y));')));
  // Dutt aus dem Bild, schaut oben aus dem Tuch
  const d = new T.Mesh(B.schale(26, 18, (u, q) => { const a = u * TAU, h = q * Math.PI, x = Math.sin(h) * Math.sin(a), y = Math.cos(h), z = Math.sin(h) * Math.cos(a); return { p: [x * .056, y * .044, z * .054], b: B.uv('dutt', .5 + .44 * x, .5 - .44 * y) }; }), B.stoff([.7, 1.05])); d.position.set(0, .134, -.034); G.add(d);
  // Knoten und zwei Zipfel im Nacken
  for (const s of [-1, 1]) G.add(new T.Mesh(flaeche(2, 6, (u, w) => [s * (.012 + .055 * w) + (u - .5) * .05 * Math.sin(Math.PI * (.15 + .75 * w)), -.055 - .085 * w, -.112 - .03 * w], ), flach(...F)));
  return G;
}
/** Zuckerstange, y entlang des Stocks (0 = rechte Hand), oben der Haken nach links im Bild. */
function stange(unten: number): T.Group {
  const G = new T.Group(), oben = .10, R = .058, P: T.Vector3[] = [v([0, -unten, 0]), v([0, 0, 0]), v([0, oben, 0])]; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 1.08; P.push(v([0, oben + Math.sin(a) * R, R - Math.cos(a) * R])); } P.push(v([0, oben - .055, 2 * R + .004]));
  const K = new T.CatmullRomCurve3(P, false, 'centripetal'), L = K.getLength(), g = new T.TubeGeometry(K, 150, .0155, 12), n = (L / .088).toFixed(1); // Streifen laufen schräg um die Stange
  G.add(new T.Mesh(g, flach(0xe6ddd6, 0x9a8c8c, `float s=fract(u.x*${n}+u.y);c=mix(c,mix(vec3(.38,.05,.07),vec3(.74,.13,.17),d),step(s,.46));if(u.x<.035)c=mix(vec3(.12,.07,.05),vec3(.30,.19,.14),d);`, .1))); return G;
}
export type HexeMiene = 'mild' | 'lauer' | 'wut' | 'schmerz';
const MIENE: Record<HexeMiene, Record<string, number>> = { mild: { relaxed: .5, sad: .25, blink: .40 }, lauer: { relaxed: .3, angry: .45, blink: .28 }, wut: { angry: .9, ih: .4 }, schmerz: { sad: .7, blink: .5, ih: .3 } };

export class Hexe3D extends Held3D {
  protected override tracht: Tracht = { jacke: bluse, hose: () => BLUSE, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 || p.y > 1.38 && Math.abs(p.x) < .09 ? HAUT : null, haar: HAAR, iris: HEXE_AUGEN, haut: 0x6a4c5a, brauen: 0x6b6876, kante: [.30, .12, .20], hell: [.60, .74] };
  miene: HexeMiene = 'mild'; private rock!: T.Group; private lid = 0; private schwung = 0; private steh = 0; private vorX = 0;
  /** Beide Enden der Zuckerstange in Bildpunkten vom Fußpunkt aus. */
  rohr(): [number, number][] { return [-.79, .10].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  override nimm(): void { this.axt.clear(); this.axt.add(stange(.805)); }
  override async lade(buf: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('hexe', BLATT); await super.lade(buf); this.haar.dick = .035; this.haar.teilt = .10; this.haar.welle = .7; for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(k: T.Vector3): void {
    const B = this.tuch, fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    this.gesicht(k); this.runzle(k);
    const t = tuch(B); t.position.set(k.x, k.y + .108, k.z - .006); t.rotation.x = -.10; t.scale.set(1.20, 1.12, 1.16); fest(t, 'head');
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck'), hy = w('hips').y;
    schmal(this.vrm.scene, hy - .10, w('chest').y + .06, .15, .62, w('spine').z);
    // Maßstab: Bund bis Boden im Drehblatt (Zeile 545 bis 1277) auf Bund bis Boden am Modell
    const h = this.bone('hips')!, weg = (hy - .095) * (1 - BEIN), bund = .10, M = (h.position.y - weg + bund) / 732, X = (y: number, P: [number, number][]) => kurve(P, y) * M, hoch = (y: number) => hy + bund + (545 - y) / 245 * (N.y - hy - bund);
    // Mieder
    const mieder = B.schale(40, 14, (u, q) => { const a = u * TAU, y = 396 + 214 * q, c = Math.cos(a), r = X(y, [[396, 92], [450, 106], [500, 99], [545, 92], [610, 96]]); return { p: [Math.sin(a) * r, hoch(y), N.z + .008 + c * r * (c > 0 ? .98 + .16 * Math.exp(-(((y - 455) / 40) ** 2)) : .80)], b: c > 0 ? B.uv('mieder', .5 + .5 * Math.sin(a), (y - 400) / 156) : B.uv('stoff', .5 + .5 * Math.sin(a), q) }; }); fest(new T.Mesh(mieder, B.stoff()), brust);
    // Schultertuch: liegt auf den Schultern und geht mit den Armen mit
    const TV: [number, number][] = [[250, 66], [275, 104], [300, 160], [340, 192], [420, 214], [480, 226], [580, 228]], J = w('leftUpperArm');
    for (const vo of [true, false]) { const g = B.schale(44, 18, (u, q) => { const a = ((u - .5) * 184 + (vo ? 0 : 180)) * D, y = vo ? 262 + 218 * q : 252 + 328 * q, s = Math.sin(a), c = Math.cos(a), r = X(y, TV) * (vo ? 1.02 : 1), t = X(y, [[250, 60], [285, 94], [340, 118], [450, 126], [580, 120]]) * (c > 0 ? 1.12 : 1.12); return { p: [s * r, hoch(y) + .012 + .030 * stufe(.3, 1, Math.abs(s)) * stufe(0, .25, q), N.z + .004 + c * t + .012 * Math.sin(a * 7) * q * M * 100 * .1], b: B.uv(vo ? 'tuchv' : 'tuchh', .5 + .5 * (vo ? s : -s), vo ? (y - 250) / 230 : (y - 262) / 318) }; });
      const o = new Umlage(g, B.stoff([.62, 1.08], [.10, .10, .12]), this.welt(brust), (['left', 'right'] as const).map(s => [this.welt(s + 'UpperArm'), this.welt(s + 'LowerArm')] as [T.Object3D, T.Object3D]), p => .75 * stufe(.06, .20, Math.abs(p.x)) * stufe(J.y + .04, J.y - .10, p.y)); this.umlage.push(o); this.scene.add(o.mesh); }
    // Aufschläge an den Ärmeln
    for (const s of ['left', 'right'] as const) { const e = w(s + 'LowerArm'), H = w(s + 'Hand'), ax = H.clone().sub(e), L = ax.length(), o = new T.Mesh(B.schale(28, 5, (u, q) => { const a = u * TAU, r = .044 + .012 * q + .006 * Math.sin(Math.PI * q); return { p: [Math.cos(a) * r, L * (.70 + .27 * q), Math.sin(a) * r], b: B.uv('aufschlag', Math.abs(u * 2 - 1), .12 + .8 * q) }; }), B.stoff([.66, 1.15])); o.position.copy(e); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax.normalize()); fest(o, s + 'LowerArm'); }
    // Kopf etwas größer, Beine kürzer: aus dem großen schlanken Grundkörper wird eine alte Frau
    for (const b of [this.welt('head'), this.bone('head')!]) b.scale.setScalar(1.20);
    for (const s of ['left', 'right']) for (const n of ['LowerLeg', 'Foot']) for (const b of [this.welt(s + n), this.bone(s + n)!]) b.position.multiplyScalar(BEIN);
    h.position.y -= weg; const R = this.rock = new T.Group();
    // Rock und Schürze hängen senkrecht von der Hüfte, unabhängig davon, wie tief sie sich beugt
    R.add(B.rund(40, 26, 'rock', 'rockh', B.stoff(), (a, q, vo) => { const y = 545 + (vo ? 691 : 701) * q, r = X(y, [[545, 101], [570, 110], [620, 135], [700, 163], [900, 212], [1100, 254], [1246, 266]]), f = 1 + (.020 * Math.sin(a * 11 + 1) + .014 * Math.sin(a * 7)) * q * stufe(.2, .7, Math.abs(Math.sin(a))); return [Math.sin(a) * r * f, bund - (y - 545) * M, Math.cos(a) * r * f * (.92 - .10 * q)]; }));
    R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
  }
  private tuch!: Stoffbild; private umlage: Umlage[] = [];
  /** Breitere Wangen und Kiefer, schwere Tränensäcke, lange gebogene Nase. */
  private runzle(k: T.Vector3): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(); this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Face/i.test(m.name + (m.parent?.name ?? ''))) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); i4.copy(m.matrixWorld).invert();
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y, z = p.z - k.z, g = (a: number, b: number) => Math.exp(-((a / b) ** 2)), vorn = glatt(.0, .05, z);
        p.x += x * (.34 * g(y + .012, .026) + .16 * g(y - .02, .03)); p.y -= .004 * g(y + .02, .02) * vorn; const n = g(x, .0095) * g(y - NASE, .014) * glatt(.06, .085, z); p.z += .016 * n; p.y -= .006 * n; p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; });
  }
  /** Haut aus dem Bild: Falten, Grinsen, eingefallene Wangen. Um die Augen dunkel, dort sitzen die leuchtenden des Modells. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    const B = this.tuch; this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { const x = p.x - k.x, y = p.y - k.y; if (p.z < k.z) return HAUT; if (Math.hypot((Math.abs(x) - .035) / .025, (y - .053) / .0135) < 1) return HOHL; const Y0 = 90 + (.055 - y) * 1010, X = Math.max(-50, Math.min(50, x * 1080)) * (1 - .55 * stufe(62, 42, Y0)); return B.farbe('gesicht', (72 + X) / 144, Math.max(46, Math.min(176, Y0)) / 190); }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); const h = this.bone('hips')!.position, x = this.root.position.x; this.schwung += ((this.vorX - x) * 4 - this.schwung) * .2; this.vorX = x; this.rock.position.set(-h.x, h.y, -h.z); const tief = Math.min(1, h.y / (this.steh ||= h.y)); this.rock.scale.set(1 + (1 - tief) * .5, tief, 1 + (1 - tief) * .7); this.rock.rotation.set(.012 * Math.sin(t * 1.3), 0, .02 * Math.sin(t * 1.1) + Math.max(-.25, Math.min(.25, this.schwung)));
    this.scene.updateMatrixWorld(true); for (const o of this.umlage) o.setze();
    const e = this.vrm.expressionManager, M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad', 'ih']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0));
  }
}
/** Höhe der Nasenspitze über dem Kopfknochen. */
const NASE = .021;
