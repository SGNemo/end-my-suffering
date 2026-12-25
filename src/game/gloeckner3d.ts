/** Der Glöckner als 3D-Modell: Koloss aus rissigem Stein mit eigenem Körper (`koerper.ts`) an den Knochen des Grundmodells, Glocke als Helm, zerrissenes schwarzes Gewand mit Strick, Ketten und Eisen an den Armen, Handglocke als Keule. Stein, Gesicht, Bronze, Tuch und Strick sind aus den Bildern des Auftraggebers (`tools/art/modelle/gloeckner.py`). */
import { Held3D } from './held3d.ts';
import { Stoffbild, kurve, stufe } from './modell.ts';
import { gehaengt, haut, type Muskel } from './koerper.ts';
import BLATT from './modell/gloeckner.json' with { type: 'json' };
import { flach } from './faenger3d.ts';
import { GLOCKE_AUGEN } from './intro_glocke_spiegel.ts';
import type { Tracht } from './prinz.ts';
import type { V } from './haltung.ts';
import type { KPose } from './koenigin3d.ts';
import * as T from 'three';
const TAU = Math.PI * 2;

const P0: KPose = { x: 0, y: -26, h: [0, -.05, 0], hr: [0, 4, 0], cr: [0, 16, 0], kr: [-10, 6, 0], fr: [-.21, 0, .06], frr: [-24, 0, 0], fl: [.23, 0, -.04], flr: [26, 0, 0], g: [-.54, .72, .22], az: -78, el: -36, ro: 0, l: [.58, .68, .18], lf: 1, sep: -.4, er: [-.9, 0, -.5], elb: [.9, 0, -.5], faust: .7, wut: 0 };
export const G_POSEN = {
  ruhe: P0, schnauft: { ...P0, h: [0, -.075, 0], cr: [0, 21, 0], kr: [-10, 12, 0], g: [-.55, .69, .24], l: [.59, .65, .20] },
  wacht: { ...P0, y: -40, h: [0, -.10, 0], cr: [14, 14, 0], kr: [-14, 4, 0], g: [-.12, .84, .50], az: 86, el: 24, er: [-.9, -.3, 0], l: [.16, .92, .52], elb: [.9, -.2, 0], fr: [-.28, 0, .14], fl: [.28, 0, -.12] },
  bebt: { ...P0, y: -40, h: [0, -.12, 0], cr: [14, 18, 0], kr: [-14, 8, 0], g: [-.12, .82, .50], az: 86, el: 27, er: [-.9, -.3, 0], l: [.16, .91, .52], elb: [.9, -.2, 0], fr: [-.28, 0, .14], fl: [.28, 0, -.12] },
  // Er greift in die Kette über sich und reißt sie herunter
  greift: { ...P0, y: -40, h: [0, .02, 0], cr: [-10, -8, -4], kr: [-6, -26, 0], l: [-.26, 1.84, .32], elb: [.9, .2, .1], g: [-.56, .76, .10], fr: [-.24, 0, .10], fl: [.24, 0, -.10] },
  reisst: { ...P0, y: -46, h: [0, -.20, .02], cr: [18, 22, 6], kr: [-14, 2, 0], l: [.10, 1.02, .52], elb: [.9, -.1, 0], g: [-.58, .70, .10], fr: [-.30, 0, .18], fl: [.30, 0, -.16], wisch: 'greift' },
  zerrt: { ...P0, y: -44, h: [.03, -.17, -.04], cr: [24, 14, 8], kr: [-18, 0, 0], l: [.20, .90, .50], elb: [.9, -.1, 0], g: [-.58, .72, .10], fr: [-.30, 0, .18], fl: [.30, 0, -.16] },
  // Er schlägt sich die Handglocke gegen den Helm
  laeutetA: { ...P0, y: -30, cr: [-8, 4, -6], kr: [-6, 2, 8], g: [-.62, 1.52, .20], az: -110, el: 66, er: [-.9, -.3, -.2] },
  laeutetB: { ...P0, y: -30, h: [.02, -.08, 0], cr: [6, 16, 4], kr: [0, 12, 12], g: [-.52, 1.46, .22], az: 70, el: 52, er: [-.9, -.3, -.2], wisch: 'laeutetA' },
  duckt: { ...P0, y: -44, h: [0, -.30, -.02], hr: [0, 12, 0], cr: [10, 34, 0], kr: [-12, 4, 0], g: [-.34, .66, .50], az: -30, el: -8, l: [.52, .52, .30], fr: [-.28, 0, .16], fl: [.28, .03, -.20], flr: [20, 24, 0] },
  sprung: { ...P0, y: -46, h: [0, .02, 0], cr: [0, -14, 0], kr: [-6, 10, 0], g: [-.06, 1.86, -.02], az: 120, el: 24, er: [-.9, .3, .1], l: [.12, 1.80, .02], elb: [.9, .3, .1], fr: [-.22, .18, .12], frr: [-10, 40, 0], fl: [.22, .22, -.24], flr: [10, 60, 0] },
  saust: { ...P0, y: -50, h: [0, -.06, .06], cr: [0, 20, 0], kr: [-4, 8, 0], g: [-.06, 1.40, .66], az: -10, el: 46, er: [-.9, 0, .2], l: [.12, 1.34, .62], elb: [.9, 0, .2], fr: [-.24, .10, .26], fl: [.24, .10, -.20], flr: [10, 40, 0] },
  sitzt: { ...P0, y: -54, h: [0, -.34, .08], hr: [0, 16, 0], cr: [0, 44, 0], kr: [-6, 6, 0], g: [-.10, .56, .70], az: -6, el: -52, er: [-.9, -.1, 0], l: [.16, .60, .62], elb: [.9, -.1, 0], fr: [-.30, 0, .34], fl: [.30, .02, -.26], flr: [24, 24, 0], wisch: 'saust', bogen: true },
  stemmt: { ...P0, y: -52, h: [0, -.28, .02], hr: [0, 10, 0], cr: [6, 34, 0], kr: [-10, 0, 0], g: [-.12, .62, .64], az: -6, el: -54, er: [-.9, -.1, 0], l: [.18, .64, .58], elb: [.9, -.1, 0], fr: [-.30, 0, .30], fl: [.30, .02, -.24], flr: [24, 18, 0] },
  zurueck: { ...P0, y: -40, h: [0, -.10, 0], cr: [8, 6, 0], kr: [-12, 4, 0], g: [-.50, .86, .34], az: -40, el: 10, l: [.60, .96, .10], fr: [-.24, .14, .14], frr: [-14, 30, 0], fl: [.24, .18, -.14], flr: [16, 40, 0] },
  treff1: { ...P0, y: -14, h: [.10, -.06, -.10], hr: [0, -4, -4], cr: [14, -16, -10], kr: [20, -18, -12], g: [-.62, .86, .06], az: -100, el: -20, l: [.66, .96, .06], fr: [-.22, 0, .16], fl: [.26, 0, -.18] },
  treff2: { ...P0, y: -20, h: [.05, -.14, -.05], cr: [10, 26, -8], kr: [12, 16, -10], g: [-.58, .68, .14], l: [.54, .66, .26], fr: [-.24, 0, .10], fl: [.26, 0, -.12] },
  // Ende: auf ein Knie, die Handglocke als Stütze
  kniet: { ...P0, y: -34, h: [0, -.46, .02], hr: [0, 6, 0], cr: [0, 26, 0], kr: [-4, 18, 0], g: [-.34, .92, .44], az: -90, el: -86, er: [-.9, -.2, -.1], l: [.40, .50, .34], fr: [-.26, 0, .34], frr: [-10, 0, 0], fl: [.24, .04, -.34], flr: [10, 66, 0] },
  sackt: { ...P0, y: -34, h: [0, -.50, .02], hr: [0, 8, 0], cr: [2, 40, 2], kr: [0, 38, 4], g: [-.34, .90, .44], az: -90, el: -86, er: [-.9, -.2, -.1], l: [.38, .40, .36], fr: [-.26, 0, .34], frr: [-10, 0, 0], fl: [.24, .04, -.34], flr: [10, 66, 0] },
} satisfies Record<string, KPose>;

const EISEN: [number, number] = [0x55565c, 0x1b1b20], KNOCHEN = ['hips', 'spine', 'chest', 'neck', 'head', ...['left', 'right'].flatMap(s => ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map(n => s + n))];
/** Eine Kette entlang der Punkte: Glieder abwechselnd längs und quer. */
function kette(P: T.Vector3[], r: number, m: T.Material): T.Group { const G = new T.Group(), g = new T.TorusGeometry(r, r * .32, 6, 12), x = new T.Vector3(1, 0, 0); g.scale(1.45, 1, 1); for (let i = 0; i + 1 < P.length; i++) { const o = new T.Mesh(g, m), d = P[i + 1]!.clone().sub(P[i]!); o.position.copy(P[i]!).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(x, d.normalize()).multiply(new T.Quaternion().setFromAxisAngle(x, i % 2 ? Math.PI / 2 : .2)); G.add(o); } return G; }

export class Gloeckner3D extends Held3D {
  protected override tracht: Tracht = { jacke: () => [40, 40, 44], hose: () => [40, 40, 44], haende: () => [90, 90, 90], haar: { licht: 0, schatten: 0, kurz: [], lang: [] }, iris: GLOCKE_AUGEN, augweiss: 0x202020, haut: 0x606060, brauen: 0, kante: [.30, .42, .05], hell: [.42, .62] };
  private tuch!: Stoffbild; private saum!: T.Group; private steh = 1; private haengt: { o: T.Object3D; am: string; ort: T.Vector3 }[] = []; private vorX = 0; private schwung = 0;
  override nimm(): void {
    this.axt.clear(); const B = this.tuch, G = new T.Group(), dreh = (P: [number, number][], m: T.Material) => { const o = new T.Mesh(new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), 28), m); G.add(o); return o; }, holz = flach(0x6e4436, 0x2c1a18, 'c*=.82+.18*step(.25,fract(u.y*9.+.4*sin(u.x*12.)));', .1), guss = B.stoff([.60, 1.12]);
    dreh([[.0005, -.24], [.034, -.23], [.026, -.19], [.026, .28], [.030, .30]], holz); dreh([[.030, .27], [.050, .285], [.050, .31], [.034, .325], [.052, .34]], flach(0xb98a3e, 0x4a3312, '', .2));
    const P: [number, number][] = [[338, .046], [343, .098], [356, .132], [385, .150], [440, .156], [500, .163], [550, .182], [590, .214], [612, .226]]; G.add(new T.Mesh(B.schale(40, 18, (u, q) => { const y = 340 + 272 * q, r = kurve(P, y) + .006 * Math.exp(-(((y - 575) / 5) ** 2)) + .005 * Math.exp(-(((y - 385) / 5) ** 2)), a = u * TAU; return { p: [Math.sin(a) * r, y / 1000, Math.cos(a) * r], b: B.uv('helm', Math.abs(((u * 2) % 1) * 2 - 1), .05 + .85 * q) }; }), guss));
    const k = new T.Mesh(new T.SphereGeometry(.062, 18, 14), flach(0xc79a48, 0x4a3312, '', .2)); k.position.y = .615; G.add(k); G.traverse(q => { q.frustumCulled = false; }); this.axt.add(G);
  }
  override async lade(buf: ArrayBuffer): Promise<void> { this.tuch = await Stoffbild.lade('gloeckner', BLATT); await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(): void {
    const B = this.tuch, w = (n: string): T.Vector3 => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    this.vrm.scene.traverse(o => { if ((o as T.Mesh).isMesh) o.visible = false; });
    // Knochen: kurze Beine, breite Schultern, lange Arme, Kopf tief zwischen den Schultern nach vorn
    const BEIN = .82, h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', 3.3); streck(s + 'LowerArm', 1.62); streck(s + 'Hand', 1.20); streck(s + 'UpperLeg', 1.7); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); }
    streck('neck', .72); for (const b of [this.welt('head'), this.bone('head')]) if (b) { b.position.y *= 1.18; b.position.z -= .13; } h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true); this.steh = h.position.y;
    const H = w('hips'), C = w('chest'), N = w('neck'), K = w('head'), M: Muskel[] = [], brust = 'chest', a = (p: T.Vector3, x = 0, y = 0, z = 0): V => [p.x + x, p.y + y, p.z + z];
    // Rumpf und Hals, das meiste davon steckt unter dem Gewand
    M.push({ k: 'hips', a: a(H, 0, .02), r: .19, s: [1.15, .9, .92] }, { k: 'spine', a: a(H, 0, .18), r: .20, s: [1.15, 1, .95] }, { k: brust, a: a(C, 0, .10, .02), r: .26, s: [1.22, .85, .88] }, { k: brust, a: a(N, 0, -.04, -.05), r: .20, s: [1.5, .62, .85] }, { k: 'neck', a: a(N, 0, -.02, .0), b: a(K, 0, .02, -.02), r: [.125, .105] });
    // Kopf: schwerer Kiefer, breite Nase, tiefe Brauen
    M.push({ k: 'head', a: a(K, 0, .085, .02), r: .115, s: [.92, 1.1, 1] }, { k: 'head', a: a(K, -.045, -.005, .055), b: a(K, .045, -.005, .055), r: .062, s: [1, .9, 1.1], hart: true }, { k: 'head', a: a(K, -.03, -.040, .085), b: a(K, .03, -.040, .085), r: .034, hart: true }, { k: 'head', a: a(K, 0, .075, .125), b: a(K, 0, .045, .150), r: [.016, .025], s: [1.25, 1, 1], hart: true }, { k: 'head', a: a(K, -.055, .100, .100), b: a(K, .055, .100, .100), r: .024, hart: true }, { k: 'head', a: a(K, -.03, .015, .125), b: a(K, .03, .015, .125), r: .018, hart: true });
    for (const s of ['left', 'right'] as const) { const z = s === 'left' ? 1 : -1, S = w(s + 'UpperArm'), E = w(s + 'LowerArm'), F = w(s + 'Hand'), U = w(s + 'UpperLeg'), L = w(s + 'LowerLeg'), f = w(s + 'Foot'), m = (p: T.Vector3, q: T.Vector3, k: number, x = 0, y = 0, d = 0): V => { const o = p.clone().lerp(q, k); return [o.x + x * z, o.y + y, o.z + d]; };
      M.push({ k: 'head', a: a(K, z * .108, .055, -.005), r: .026, s: [.5, 1.3, .9], hart: true }, // Ohr
        { k: brust, a: a(N, z * .10, -.02, -.03), b: m(S, S, 0, -.10, .02, -.02), r: [.10, .13] }, { k: brust, a: a(C, z * .14, .10, .12), r: .13, s: [1.1, .8, .7] }, // Nacken, Brust
        { k: s + 'UpperArm', a: m(S, E, .06, 0, .015), r: .158, s: [1.05, 1.05, 1.0] }, { k: s + 'UpperArm', a: m(S, E, .30, 0, 0, .035), b: m(S, E, .72, 0, 0, .040), r: [.105, .092], hart: true }, { k: s + 'UpperArm', a: m(S, E, .25, 0, 0, -.05), b: m(S, E, .80, 0, 0, -.035), r: [.100, .078], hart: true }, { k: s + 'UpperArm', a: m(S, E, .9), b: m(S, E, 1), r: .080 },
        { k: s + 'LowerArm', a: m(E, F, .02), b: m(E, F, .22, 0, .012), r: [.082, .108] }, { k: s + 'LowerArm', a: m(E, F, .22, 0, .010), b: m(E, F, .90), r: [.108, .070] },
        // Faust um den Stiel: Handrücken, vier Finger, Daumen
        { k: s + 'Hand', a: m(F, F, 0, .035, .004), b: m(F, F, 0, .085, .012), r: [.070, .078], s: [1, .70, 1.05] });
      for (let i = 0; i < 4; i++) { const d = .056 - .037 * i; M.push({ k: s + 'Hand', a: m(F, F, 0, .120, .010, d), b: m(F, F, 0, .150, -.030, d), r: [.027, .025], hart: true }, { k: s + 'Hand', a: m(F, F, 0, .150, -.030, d), b: m(F, F, 0, .098, -.072, d), r: [.025, .022], hart: true }); }
      M.push({ k: s + 'Hand', a: m(F, F, 0, .03, -.02, .070), b: m(F, F, 0, .100, -.050, .088), r: [.034, .026], hart: true },
        { k: s + 'UpperLeg', a: m(U, L, .02, .0, 0, 0), b: m(U, L, .80, .005, 0, .012), r: [.150, .100] }, { k: s + 'UpperLeg', a: m(U, L, .45, .03, 0, .05), r: .095, s: [.9, 1.7, .8], hart: true }, { k: s + 'LowerLeg', a: m(L, f, 0, 0, .01, .035), r: .078, hart: true }, { k: s + 'LowerLeg', a: m(L, f, .10, 0, 0, -.015), b: m(L, f, .45, .005, 0, -.030), r: [.090, .098] }, { k: s + 'LowerLeg', a: m(L, f, .45, 0, 0, -.02), b: m(L, f, 1), r: [.090, .066] },
        { k: s + 'Foot', a: [f.x, .060, f.z - .02], b: [f.x + z * .012, .045, f.z + .13], r: [.062, .056], s: [1.15, .85, 1] }); for (let i = 0; i < 5; i++) M.push({ k: s + 'Foot', a: [f.x + z * (-.042 + .024 * i), .034, f.z + .15], b: [f.x + z * (-.046 + .026 * i), .026, f.z + .205 - .010 * i], r: [.026, i ? .019 : .026], hart: true }); }
    this.scene.add(gehaengt(haut(M, KNOCHEN, .045, .0165), B.hautstoff('stein', .17, { teil: 'gesicht', feld: [K.x - .135, K.y - .110, .27, .240], ab: K.z + .03 }), KNOCHEN.map(n => this.welt(n))));
    // Gewand über der Brust: weiter Ausschnitt, an den Achseln offen
    const oben = N.y - .02, unten = H.y + .03, T0 = B.stoff([.55, 1.02], [.05, .05, .06]); fest(new T.Mesh(B.schale(72, 26, (u, q) => { const A = u * TAU, c = Math.cos(A), s = Math.sin(A), ax = Math.abs(s) ** 6, tief = c > 0 ? .17 * Math.exp(-((s / .50) ** 4)) : .03, y1 = oben + .120 - tief - ax * .27 + .010 * Math.sin(A * 23) * Math.sin(A * 7), y = y1 + (unten - y1) * q, k = (y - unten) / (oben - unten), rx = kurve([[0, .235], [.3, .245], [.65, .325], [.85, .345], [1.0, .335], [1.25, .27]], k), rz = kurve([[0, .205], [.3, .215], [.65, .262], [.85, .268], [1.0, .245], [1.25, .16]], k); return { p: [s * rx, y, (H.z + C.z) / 2 + .005 + c * rz + .012 * Math.sin(y * 34 + s * 3) * .6], b: B.uv('tuch', .06 + .62 * Math.abs(((u * 2) % 1) * 2 - 1), .34 + .62 * q) }; }), T0), brust);
    // Strick um die Hüfte, das hängende Ende steckt im Bild des Rocks
    const seil = B.stoff([.62, 1.10]); for (const [y, r] of [[.035, 1], [.003, 1.02]] as const) fest(new T.Mesh(B.schale(90, 7, (u, q) => { const A = u * TAU, b = q * TAU, R0 = .021; return { p: [Math.sin(A) * (.243 * r + Math.cos(b) * R0), H.y + y + Math.sin(b) * R0, H.z + Math.cos(A) * (.214 * r + Math.cos(b) * R0)], b: B.uv('seil', q, Math.abs((u * 6) % 2 - 1)) }; }), seil), 'hips'); const kn = new T.Mesh(new T.SphereGeometry(.036, 12, 10), flach(0xb39a6c, 0x5a4830, 'c*=.72+.28*step(.4,fract(u.y*5.+u.x*6.));', .1)); kn.position.set(-.02, H.y + .015, H.z + .232); kn.scale.set(1.2, 1, .7); fest(kn, 'hips');
    // Rock bis zu den Schienbeinen, Riss für Riss aus dem Bild
    const R = this.saum = new T.Group(), O = .03, lang = h.position.y - .20; R.add(B.rund(40, 22, 'rock', 'rockh', B.stoff([.52, 1.0], [.03, .03, .035]), (A, q) => { const f = 1 + .05 * Math.sin(A * 7 + 1) * q; return [Math.sin(A) * kurve([[0, .240], [.12, .300], [.4, .345], [1, .375]], q) * f, O - lang * q, Math.cos(A) * kurve([[0, .212], [.12, .250], [.4, .285], [1, .335]], q) * f]; })); R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
    // Glockenhelm mit Krempe und Öse
    const D = new T.Group(), guss = B.stoff([.58, 1.12]); D.add(new T.Mesh(B.schale(56, 24, (u, q) => { const A = u * TAU, r = q < .70 ? .148 * Math.sin(Math.min(1, q / .60) * Math.PI / 2) ** .92 : .148 + .078 * ((q - .70) / .30) ** .8, y = q < .60 ? .165 * Math.cos(q / .60 * Math.PI / 2) ** .8 + .012 : q < .70 ? .012 * (.70 - q) / .10 : -.052 * (q - .70) / .30; return { p: [Math.sin(A) * r, y, Math.cos(A) * r * 1.03], b: B.uv('helm', Math.abs(((u * 2 + .5) % 1) * 2 - 1), .02 + .95 * Math.min(1, q)) }; }), guss));
    const oese = new T.Mesh(new T.TorusGeometry(.028, .009, 8, 16), flach(0xb98a3e, 0x4a3312, '', .2)); oese.position.y = .205; oese.scale.set(.9, 1.35, 1); D.add(oese); const nupsi = new T.Mesh(new T.SphereGeometry(.013, 10, 8), oese.material); nupsi.position.y = .255; D.add(nupsi); D.position.set(K.x, K.y + .156, K.z + .016); D.rotation.x = .04; fest(D, 'head');
    // Ketten um die Unterarme, Eisen am Handgelenk, lose Enden
    const eisen = flach(...EISEN, '', .15), rost = flach(0x6a4a3c, 0x241613, '', .2); for (const s of ['left', 'right'] as const) { const E = w(s + 'LowerArm'), F = w(s + 'Hand'), ax = F.clone().sub(E), L = ax.length(), G = new T.Group(); ax.normalize(); for (const [q, r, k] of [[.20, .124, .12], [.42, .122, -.10], [.62, .112, .14]] as const) { const n = 16; G.add(kette(Array.from({ length: n + 1 }, (_, i) => { const A = i / n * TAU; return new T.Vector3(Math.sin(A) * r, L * q + k * .12 * Math.sin(A + 1), Math.cos(A) * r); }), .0185, rost)); }
      const M0 = new T.Mesh(new T.LatheGeometry([[.074, -.030], [.090, -.026], [.090, .026], [.074, .030]].map(([r, y]) => new T.Vector2(r, y)), 24), eisen); M0.position.y = L * .86; G.add(M0); G.position.copy(E); G.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax); fest(G, s + 'LowerArm');
      for (const [q, n] of [[.42, 5], [.86, 8]] as const) { const o = kette(Array.from({ length: n + 1 }, (_, i) => new T.Vector3(0, -i * .038, 0)), .0155, rost); o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); this.haengt.push({ o, am: s + 'LowerArm', ort: this.welt(s + 'LowerArm').worldToLocal(E.clone().addScaledVector(ax, L * q).add(new T.Vector3(0, 0, -.10))) }); } }
  }
  /** Orte seiner Effekte in Bildpunkten vom Fußpunkt aus: Mitte der Handglocke, Faust an der Kette. */
  orte(): Record<string, [number, number]> { return { glocke: this.punkt(this.axt.localToWorld(new T.Vector3(0, .50, 0))), kette: this.punkt(this.welt('leftHand').getWorldPosition(new T.Vector3())) }; }
  /** Augen im Schatten der Krempe. */
  auge(): [number, number][] { return [-.046, .046].map(x => this.punkt(this.welt('head').localToWorld(new T.Vector3(-x, .092, -.130)))); }
  override setze(p: KPose, t: number): void {
    super.setze(p, t); const h = this.bone('hips')!.position, x = this.root.position.x, tief = h.y / this.steh; this.schwung += ((this.vorX - x) * 4 - this.schwung) * .2; this.vorX = x;
    const S = this.saum; S.position.set(-h.x, h.y, -h.z); S.scale.set(1 + (1 - tief) * .55, .25 * (1 - tief) + tief, 1 + (1 - tief) * .8); S.rotation.set(.010 * Math.sin(t * 1.1), 0, .016 * Math.sin(t * .9) + Math.max(-.25, Math.min(.25, this.schwung)));
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind); const v = new T.Vector3(); for (const [i, q] of this.haengt.entries()) { q.o.position.copy(this.welt(q.am).localToWorld(v.copy(q.ort))); q.o.rotation.set(.05 * Math.sin(this.uhr * 1.7 + i), 0, .06 * Math.sin(this.uhr * 1.3 + i * 2) + Math.max(-.6, Math.min(.6, this.schwung * 1.6))); } this.uhr += dt; }
  private uhr = 0;
}
