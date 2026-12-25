/** Die Spiegelkönigin als 3D-Modell (Grundkörper `assets/held.glb`): schwarzes hochgeschlossenes Kleid mit weiten Ärmeln, Scherben am Saum, Scherbenkrone über einem roten Ring, Glas im Gesicht. Kleid, Scherben und Handspiegel sind aus dem Blatt des Auftraggebers geschnitten (`tools/art/modelle/koenigin.py`). */
import { Held3D } from './held3d.ts';
import { Stoffbild, kurve, schmal, stufe } from './modell.ts';
import BLATT from './modell/koenigin.json' with { type: 'json' };
import { flach, flaeche } from './faenger3d.ts';
import { SPIEGEL_AUGEN } from './intro_glocke_spiegel.ts';
import { antlitz, taille } from './koerperform.ts';
import type { Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const TAU = Math.PI * 2, zuf = (i: number, k = 0) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1;
const BEIN = 1.14, RUMPF = 1.04, ARM = 1.04;
/** offen: rechte Hand geöffnet. in: was sie hält. wisch: schleift diese Haltung hinter sich her. fehlt: 1 = Krone zerbrochen, die Scherben treiben davon. miene: Ausdruck. */
export type KPose = Pose & { offen?: number; in?: 'spiegel' | 'dolch'; wisch?: string; bogen?: boolean; bruch?: number; miene?: string };

const P0: KPose = { x: 0, y: -16, h: [0, 0, 0], hr: [0, 0, 2], cr: [4, -3, -2], kr: [-10, -5, 3], fr: [-.06, 0, .04], frr: [-10, 0, 0], fl: [.07, 0, -.02], flr: [12, 0, 0], g: [-.33, .98, .08], az: -10, el: -14, ro: 0, l: [.02, 1.13, .27], lf: 1, sep: -.4, er: [-.8, -.3, -.5], elb: [.9, -.35, -.3], faust: .12, wut: 0 };
export const K_POSEN = {
  steht: P0,
  lauscht: { ...P0, kr: [26, -4, 8], cr: [12, -3, -2] },
  // Zwischen ihren Händen kreisen die Scherben
  sammelt: { ...P0, y: -34, cr: [4, 2, -2], kr: [-4, 4, 2], g: [-.30, 1.42, .34], az: -60, el: 78, er: [-.8, -.6, 0], l: [-.05, 1.12, .42], elb: [.8, -.6, 0], faust: .1, wut: .4 },
  faecher: { ...P0, y: -26, h: [0, .02, 0], cr: [0, -14, 0], kr: [-4, -14, 0], g: [-.62, 1.46, .16], az: -80, el: 60, er: [-.5, -.8, -.2], l: [.62, 1.44, .16], elb: [.5, -.8, -.2], faust: 0, wut: .6 },
  holt: { ...P0, y: -46, h: [.03, -.04, -.08], cr: [42, -8, -6], kr: [-34, 0, 0], g: [.20, 1.52, -.10], az: 60, el: 60, er: [-.3, .6, -.8], l: [.02, 1.22, .44], elb: [.9, -.4, 0], fr: [-.12, 0, .18], fl: [.12, 0, -.20], faust: .2, wut: .8 },
  wirft: { ...P0, y: -58, h: [-.05, -.08, .12], cr: [-30, 12, 4], kr: [24, -6, -4], g: [-.34, 1.44, .62], az: -20, el: 70, er: [-.9, -.2, 0], l: [.46, 1.18, -.22], elb: [.7, .2, -.6], fr: [-.12, 0, .34], frr: [-4, 0, 0], fl: [.12, .02, -.36], flr: [36, 30, 0], faust: .1, wut: 1, wisch: 'holt', miene: 'ruft' },
  peitscht: { ...P0, y: -40, h: [-.02, -.06, .06], cr: [-44, 6, 8], kr: [32, -4, -6], g: [-.60, 1.30, .22], az: -60, el: 66, er: [-.6, .4, 0], l: [.40, 1.30, -.20], elb: [.8, .1, -.5], fr: [-.18, 0, .24], fl: [.16, .02, -.28], flr: [30, 40, 0], faust: 0, wut: 1, wisch: 'holt', miene: 'ruft' },
  nach: { ...P0, y: -40, h: [-.02, -.04, .04], cr: [-20, 4, 4], kr: [12, -4, -2], g: [-.40, 1.22, .46], az: -30, el: 60, er: [-.9, -.3, 0], l: [.36, 1.08, -.06], elb: [.8, 0, -.5], fr: [-.12, 0, .22], fl: [.12, 0, -.24], flr: [24, 20, 0], wut: .5 },
  zueckt: { ...P0, y: -50, h: [.02, -.06, -.10], cr: [46, -4, -4], kr: [-36, 0, 0], g: [.02, 1.30, -.06], az: -10, el: 6, er: [-.6, .5, -.6], l: [.02, 1.26, .42], elb: [.9, -.3, 0], fr: [-.12, 0, .16], fl: [.12, 0, -.22], in: 'dolch', offen: 1, wut: .9 },
  stoesst: { ...P0, y: -66, h: [-.04, -.14, .20], cr: [-36, 16, 4], kr: [30, -10, -4], g: [-.20, 1.28, .72], az: -8, el: -6, er: [-.9, .1, 0], l: [.42, 1.16, -.34], elb: [.6, .3, -.7], fr: [-.12, 0, .44], fl: [.12, .02, -.44], flr: [42, 20, 0], in: 'dolch', offen: 1, wut: 1, wisch: 'zueckt', miene: 'ruft' },
  greift: { ...P0, y: -60, h: [-.03, -.10, .14], cr: [-24, 14, 4], kr: [18, -6, -4], g: [-.22, 1.24, .64], az: -8, el: -4, er: [-.9, 0, 0], l: [.34, 1.02, -.12], elb: [.8, .1, -.6], fr: [-.12, 0, .36], fl: [.12, .02, -.36], flr: [38, 20, 0], in: 'dolch', offen: 1, wut: .8 },
  // Beide Hände am Rahmen, das Glas zeigt zum Helden
  spiegelt: { ...P0, y: -48, cr: [0, -2, 0], kr: [-6, 4, 4], g: [-.17, 1.30, .46], az: 0, el: 90, er: [-.9, -.5, 0], l: [.12, 1.22, .34], elb: [.9, -.5, 0], faust: .8, in: 'spiegel', offen: .8, wut: .7 },
  haelt: { ...P0, y: -48, h: [0, -.02, .03], cr: [0, 4, 0], kr: [-8, 6, 5], g: [-.17, 1.32, .52], az: 0, el: 88, er: [-.9, -.5, 0], l: [.12, 1.24, .40], elb: [.9, -.5, 0], faust: .8, in: 'spiegel', offen: .8, wut: .5 },
  treff1: { ...P0, y: -8, h: [.08, -.02, -.10], hr: [0, 0, -6], cr: [12, -16, -14], kr: [26, -18, -10], g: [-.22, 1.40, .30], az: -50, el: 70, er: [-.8, -.4, 0], l: [.62, 1.06, -.04], elb: [.6, 0, -.6], fr: [-.10, .10, .16], frr: [-14, 0, 0], fl: [.12, 0, -.20], flr: [24, 0, 0], wut: 0, miene: 'schmerz' },
  treff2: { ...P0, y: -20, h: [.04, -.06, -.04], cr: [14, 14, -8], kr: [18, 16, -8], g: [-.10, 1.22, .28], az: -30, el: 60, er: [-.8, -.4, 0], l: [.46, 1.00, .02], elb: [.7, 0, -.6], wut: 0, miene: 'schmerz' },
  // Schutzlos: Die Krone ist zerbrochen, sie hält sich das Gesicht
  matt: { ...P0, y: -30, h: [.02, -.05, -.02], cr: [8, 16, -8], kr: [10, 22, -12], g: [-.16, .98, .26], az: -20, el: 20, er: [-.8, -.4, -.2], l: [.12, 1.50, .22], elb: [.9, -.4, .1], faust: .3, bruch: 1, wut: 0, miene: 'schmerz' },
  bangt: { ...P0, y: -30, h: [.025, -.06, -.02], cr: [9, 18, -9], kr: [11, 25, -13], g: [-.16, .97, .26], az: -20, el: 20, er: [-.8, -.4, -.2], l: [.12, 1.49, .22], elb: [.9, -.4, .1], faust: .35, bruch: 1, wut: 0, miene: 'schmerz' },
  // Ende: sitzt am Boden, Hände im Schoß
  endet: { ...P0, y: -34, h: [0, -.66, -.06], hr: [0, 4, 0], cr: [8, 12, -4], kr: [14, 18, -10], fr: [-.10, .02, -.26], frr: [0, 70, 0], fl: [.12, .02, -.30], flr: [10, 70, 0], g: [-.10, .50, .30], az: -10, el: 10, er: [-.9, -.2, -.2], l: [.08, .48, .32], elb: [.9, -.2, -.2], faust: .2, bruch: 2, wut: 0, miene: 'schmerz' },
} satisfies Record<string, KPose>;

type RGB = [number, number, number];
const KLEID: RGB = [33, 34, 37], HAUT: RGB = [226, 206, 204], HOHL: RGB = [186, 142, 146], LIPPE: RGB = [112, 16, 30];
/** Glatt bis über die Hüfte, Scheitel seitlich, eine breite Strähne fällt über die Nase auf die gläserne Seite. */
const HAAR = { licht: 0x24222b, schatten: 0x09080d, kurz: [
  [.030, [0, 84, 1.07], [-2, 66, 1.20], [-3, 46, 1.27], [-6, 24, 1.31], [-12, 2, 1.32], [-20, -20, 1.29]], [.026, [0, 84, 1.07], [4, 64, 1.20], [5, 42, 1.27], [0, 20, 1.31], [-7, 0, 1.31], [-12, -10, 1.29]],
  [.030, [0, 84, 1.06], [-14, 64, 1.18], [-22, 42, 1.25], [-31, 18, 1.28], [-40, -8, 1.27], [-46, -26, 1.24]], [.028, [0, 84, 1.06], [12, 66, 1.18], [17, 48, 1.25], [28, 28, 1.28], [41, 6, 1.27], [52, -18, 1.24]], [.024, [0, 84, 1.06], [8, 64, 1.19], [11, 42, 1.27], [19, 20, 1.30], [30, 0, 1.29], [36, -10, 1.27]],
  ...[1, -1].flatMap(s => [[.026, [180, 74, 1.05], [s * 3, 86, 1.08], [s * 26, 64, 1.14], [s * 48, 38, 1.21], [s * 56, 8, 1.23], [s * 60, -26, 1.23]], [.030, [180, 72, 1.05], [s * 40, 82, 1.09], [s * 56, 60, 1.15], [s * 66, 32, 1.21], [s * 70, 0, 1.23], [s * 72, -34, 1.24]],
    [.032, [180, 70, 1.05], [s * 80, 78, 1.09], [s * 78, 56, 1.15], [s * 86, 24, 1.21], [s * 88, -10, 1.24], [s * 88, -44, 1.36]], [.034, [180, 72, 1.05], [s * 110, 74, 1.09], [s * 102, 54, 1.15], [s * 106, 22, 1.22], [s * 108, -14, 1.30], [s * 108, -44, 1.50]],
    [.036, [0, 80, 1.05], [s * 130, 74, 1.10], [s * 130, 48, 1.17], [s * 132, 10, 1.26], [s * 132, -26, 1.42]], [.040, [0, 78, 1.05], [s * 164, 74, 1.10], [s * 164, 46, 1.17], [s * 164, 6, 1.26], [s * 164, -30, 1.42]] ]) ] as [number, ...V[]][],
  lang: [1, -1].flatMap(s => [[62, .016, .52, .2], [74, .020, .64, .3], [98, .036, .86, .4], [100, .044, .98, .7], [112, .050, 1.06, .9], [124, .056, 1.10, .8], [138, .062, 1.08, .6], [154, .066, 1.12, .4], [171, .068, 1.08, .1]].map(([a, b, l, o]) => [s * a!, b!, l! + .03 * s, o!])) as [number, number, number, number][] };
const MIENE: Record<string, Record<string, number>> = { kalt: { relaxed: 0, angry: .35, blink: .12 }, ruft: { angry: .7, aa: .45 }, schmerz: { sad: .7, ih: .25, blink: .25 } };
const K_KANTE: V = [.62, .05, .09];

interface Scherbe { o: T.Object3D; ort: T.Vector3; dreh: T.Euler; weg: V; i: number }
export class Koenigin3D extends Held3D {
  protected override tracht: Tracht = { jacke: () => KLEID, hose: () => KLEID, haende: p => Math.abs(p.x) > .56 ? HAUT : KLEID, haar: HAAR, iris: SPIEGEL_AUGEN, augweiss: 0xe8d8da, haut: 0xc2a4a8, brauen: 0x120e14, kante: K_KANTE, hell: [.58, .82], schultern: 1.0 };
  private tuch!: Stoffbild; private lid = 0; private saum!: T.Group; private steh = 1; private vorX = 0; private schwung = 0; private halt!: Record<'spiegel' | 'dolch', T.Object3D>; private kron: Scherbe[] = []; private treibt: Scherbe[] = []; private ring!: T.Mesh; private handauf = .1;
  override nimm(): void {
    this.axt.clear(); const B = this.tuch;
    // Was sie hält: Handspiegel und eine lange Scherbe als Dolch
    const sp = new T.Group(), [, , sb, sh] = BLATT.teile.spiegel as [number, number, number, number], H = .74, g = B.platte('spiegel', H * sb / sh, H, .022); g.position.set(-.17, -H * .5, .0); sp.add(g); const d = this.scherbe('s1', .46); d.position.y = -.10; d.scale.x = .5; const D = new T.Group(); D.add(d); this.halt = { spiegel: sp, dolch: D }; for (const o of [sp, D]) { o.visible = false; o.traverse(q => { q.frustumCulled = false; }); this.axt.add(o); }
  }
  override async lade(buf: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('koenigin', BLATT); await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override finger(s: 'left' | 'right', k: number): void { super.finger(s, s === 'right' ? this.handauf : k); }
  /** Eine Scherbe aus dem Blatt, mit Dicke. Ursprung unten. */
  private scherbe(n: string, h: number): T.Group { const [, , b, H] = BLATT.teile[n as 's0'] as [number, number, number, number]; return this.tuch.stein(n, h * b / H, h, h * .30); }
  protected override schmuck(k: T.Vector3): void {
    antlitz(this.vrm, k, this.tracht.haende, HAUT, HOHL, LIPPE, -3, .0042); taille(this.vrm); const B = this.tuch;
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', .92); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF); h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true); this.steh = h.position.y; k = w('head');
    const N = w('neck'), F: [number, number] = [0x25242a, 0x0d0c11];
    // Stehkragen mit gezacktem Rand
    fest(new T.Mesh(flaeche(56, 6, (u, q) => { const a = u * TAU, c = Math.cos(a), r = .080 - .020 * stufe(0, .6, q); return [Math.sin(a) * r, N.y - .035 + (.100 - .020 * c) * q - (q > .99 && Math.round(u * 56) % 2 ? .009 : 0), N.z + .006 + c * (r - .004 + .004 * q)]; }), flach(...F)), 'neck');
    // Rock, Scherben am Saum teils gemalt, teils echt. Bund bis Boden im Bild (Zeile 498 bis 1182) auf Bund bis Boden am Modell
    const hy = w('hips').y, O = .12, M = (h.position.y + O) / 684, X = (y: number) => kurve([[498, 50], [515, 56], [560, 80], [650, 104], [750, 120], [850, 142], [950, 172], [1050, 212], [1120, 246], [1184, 274]], y) * M; schmal(this.vrm.scene, hy - .10, hy + O + .04, .15, .74, w('spine').z);
    const ort = (a: number, y: number): V => { const q = (y - 498) / 686, r = X(y), f = 1 + (.030 * Math.sin(a * 7 + .8) + .02 * Math.sin(a * 4 + 2)) * q * q; return [Math.sin(a) * r * f, O - (y - 498) * M, Math.cos(a) * r * f * (.92 - .10 * q) + .01]; };
    const R = this.saum = new T.Group(); R.add(B.rund(44, 30, 'rock', 'rock', B.stoff([.52, .84], [.03, .03, .04]), (a, q) => ort(a, 498 + 686 * q)));
    // Echte Scherben wachsen ringsum aus dem Saum, unten liegen sie auf
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + .1 * zuf(i), tief = i % 3 !== 1, y = tief ? 1150 : 1010 + 90 * zuf(i, 2), g = this.scherbe(['s1', 's3', 's0', 's4', 's2'][i % 5]!, (tief ? .20 + .10 * zuf(i, 1) : .15 + .07 * zuf(i, 1))), p = ort(a, y); g.position.set(p[0] * .97, p[1] - .04, p[2] * .97); g.rotation.set(tief ? .95 + .35 * zuf(i, 3) : .30, a, (zuf(i, 4) - .5) * .7, 'YXZ'); R.add(g); }
    R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
    // Einige lösen sich und schweben um sie
    for (let i = 0; i < 9; i++) { const o = this.scherbe(i % 2 ? 's5' : 's2', .05 + .07 * zuf(i, 5)), a = i * 2.4, r = .50 + .22 * zuf(i, 6), s = { o, ort: new T.Vector3(Math.sin(a) * r, .30 + .55 * zuf(i, 7), Math.cos(a) * r * .8), dreh: new T.Euler(0, a, .4 * (zuf(i, 8) - .5)), weg: [0, 0, 0] as V, i }; o.traverse(q => { q.frustumCulled = false; }); this.root.add(o); this.treibt.push(s); }
    // Weite Ärmel, zum Handgelenk hin offen
    for (const s of ['left', 'right'] as const) { const e = w(s + 'LowerArm'), H = w(s + 'Hand'), ax = H.clone().sub(e), L = ax.length(), o = new T.Mesh(B.schale(30, 8, (u, q) => { const a = u * TAU, r = .040 + .034 * q ** 1.6, u2 = Math.max(0, Math.cos(a)) * .045 * q * q; return { p: [Math.sin(a) * r, L * (.10 + .84 * q) + u2 * .5, Math.cos(a) * r + u2], b: B.uv('stoff', Math.abs(u * 2 - 1), q) }; }), B.stoff([.62, 1.05], [.06, .05, .07])); o.position.copy(e); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax.normalize()); fest(o, s + 'LowerArm'); }
    // Krone: sieben Scherben schweben über einem roten Ring
    const K = new T.Group(); K.position.set(k.x, k.y + .232, k.z - .016); K.rotation.x = -.16; this.ring = new T.Mesh(new T.TorusGeometry(.128, .0055, 8, 48), new T.MeshBasicMaterial({ color: 0xff2434 })); this.ring.rotation.x = Math.PI / 2; this.ring.userData.ohneLinie = true; K.add(this.ring);
    for (let i = -4; i <= 4; i++) { const a = i * .44, g = this.scherbe(i === 0 ? 'k0' : Math.abs(i) < 3 ? 's5' : 'k1', [.168, .128, .140, .098, .085][Math.abs(i)]!); g.position.set(Math.sin(a) * .134, -.030, Math.cos(a) * .134); g.rotation.set(.16, a, 0, 'YXZ'); K.add(g); this.kron.push({ o: g, ort: g.position.clone(), dreh: g.rotation.clone(), weg: [Math.sin(a) * .16 + .05 * (zuf(i + 5) - .5), .05 + .10 * zuf(i + 5, 1), Math.cos(a) * .10], i: i + 5 }); } fest(K, 'head');
    // Glas in ihrer rechten Gesichtshälfte
    for (const [x, y, z, h, r, n] of [[-.052, .062, .083, .056, .25, 's5'], [-.036, .092, .089, .044, -.3, 'k1'], [-.066, .034, .068, .040, -.2, 's2'], [-.058, .010, .066, .030, .4, 's5'], [-.030, .072, .094, .018, .1, 's5']] as const) { const g = this.scherbe(n, h); g.position.set(k.x + x * 1.12, k.y + y, k.z + z + .058); g.rotation.set(-.05, -.50, r, 'YXZ'); fest(g, 'head'); }
    this.haar.welle = .16; this.haar.rock = .10; this.haar.dick = .05; this.haar.teilt = .08;
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .22); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  /** Orte, von denen ihre Effekte ausgehen, in Bildpunkten vom Fußpunkt aus. */
  orte(): Record<string, [number, number]> { return { hand: this.punkt(this.axt.getWorldPosition(new T.Vector3())) }; }
  override setze(q: Pose, t: number): void {
    const p = q as KPose; this.handauf = p.offen ?? .12; super.setze(p, t); const h = this.bone('hips')!.position, x = this.root.position.x, tief = h.y / this.steh; this.schwung += ((this.vorX - x) * 4 - this.schwung) * .2; this.vorX = x;
    // Rock: folgt der Hüfte, am Boden breitet er sich aus
    const S = this.saum; S.position.set(-h.x, h.y, -h.z); S.scale.set(1 + (1 - tief) * .9, .12 * (1 - tief) + tief, 1 + (1 - tief) * .9); S.rotation.set(.006 * Math.sin(t * 1.3), 0, .010 * Math.sin(t * 1.1) + Math.max(-.22, Math.min(.22, this.schwung)));
    for (const n of ['spiegel', 'dolch'] as const) this.halt[n].visible = p.in === n;
    const b = p.bruch ?? 0; this.ring.visible = !b; for (const { o, ort, dreh, weg, i } of this.kron) { o.visible = b < 2; o.position.set(ort.x + weg[0] * b, ort.y + weg[1] * b + .004 * Math.sin(t * 1.6 + i), ort.z + weg[2] * b); o.rotation.set(dreh.x + b * (zuf(i, 9) - .5) * 1.6, dreh.y, dreh.z + b * (zuf(i, 8) - .5) * 2, 'YXZ'); }
    for (const { o, ort, i, dreh } of this.treibt) { const u = t * .25 + i * 1.7; o.position.set(ort.x + .03 * Math.sin(u), (ort.y + .06 * Math.sin(u * 1.3)) * (.25 + .75 * tief), ort.z); o.rotation.set(.2 * Math.sin(u), dreh.y + u * .5, dreh.z); }
    const e = this.vrm.expressionManager, m = MIENE[p.miene ?? 'kalt']!; for (const n of ['relaxed', 'angry', 'sad', 'ih', 'aa']) e?.setValue(n, m[n] ?? 0); e?.setValue('blink', Math.max(this.lid, m.blink ?? 0));
  }
}
