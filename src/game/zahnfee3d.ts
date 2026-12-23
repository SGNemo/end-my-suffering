/** Die Zahnfee als Boss: auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  groß und schmal, langes glattes schwarzes Haar, enges schwarzes Kleid mit zerrissenem Saum, Zahnkette, zerfetzte Mottenflügel, verzierte Zahnzange als Stab. Dunkel, nur Kanten, Augen und Flügelaugen leuchten magenta. */
import { Held3D } from './held3d.ts';
import { flach, flaeche } from './faenger3d.ts';
import { FEE_AUGEN } from './intro_zahnfee.ts';
import { bemale, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const zuf = (i: number, k = 0) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1;
/** Gestreckt gegen den Grundkörper. */
const BEIN = 1.16, RUMPF = 1.05, ARM = 1.08;

const P0: Pose = { x: 0, y: -8, h: [.015, 0, 0], hr: [0, 0, -3], cr: [-2, 0, 3], kr: [2, 3, -11], fr: [-.06, 0, .03], frr: [-10, 0, 0], fl: [.07, 0, -.02], flr: [12, 0, 0], g: [-.235, 1.40, .235], az: -84, el: 63, ro: 0, l: [.1, 1, .2], lf: 0, sep: -.42, er: [-.8, -.6, -.1], elb: [.9, -.5, -.1], faust: .8, wut: 0 };
/** Haltungen: Zange quer vor dem Körper, zum Packen ausgestreckt, Beute hochgezogen, getroffen, zusammengesunken. */
export const Z_POSEN = {
  ruhe: P0,
  pack: { ...P0, y: -52, h: [0, -.03, .06], cr: [-6, 14, 2], kr: [-4, 2, -6], g: [-.16, 1.24, .46], az: -14, el: 12, sep: -.34, fr: [-.10, 0, -.16], fl: [.10, 0, .20] },
  zieh: { ...P0, y: -40, h: [0, 0, -.05], cr: [-10, -12, -4], kr: [-6, -8, -10], g: [-.20, 1.50, .34], az: -30, el: 58, sep: -.36, fr: [-.10, 0, -.12], fl: [.10, 0, .14] },
  zuck: { ...P0, h: [.05, -.02, -.06], cr: [10, -12, 9], kr: [14, -8, 12] },
  matt: { ...P0, h: [0, -.05, -.02], cr: [0, 20, 4], kr: [6, 32, -8] },
} satisfies Record<string, Pose>;

type RGB = [number, number, number];
const KLEID: RGB = [27, 26, 36], FALTE: RGB = [13, 12, 20], HAUT: RGB = [226, 220, 236], HOHL: RGB = [158, 146, 178], LIPPE: RGB = [120, 96, 124];
const kleid = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y; if (p.z > 0 && x < .15 && (Math.abs(y - (1.275 + .10 * x)) < .003 || Math.abs(y - (1.245 - .06 * x)) < .0022 && x > .03)) return FALTE; return KLEID; };
/** Mittelscheitel, glatt und schwer bis über die Hüfte. */
const HAAR = { licht: 0x1f1f31, schatten: 0x07070d, kurz: [1, -1].flatMap(s => [
  [.027, [0, 84, 1.06], [s * 9, 66, 1.16], [s * 15, 50, 1.21], [s * 29, 34, 1.24], [s * 44, 14, 1.25], [s * 53, -8, 1.24]], [.026, [180, 74, 1.05], [s * 3, 86, 1.08], [s * 26, 64, 1.14], [s * 48, 38, 1.21], [s * 56, 8, 1.23], [s * 60, -26, 1.23]], [.030, [180, 72, 1.05], [s * 40, 82, 1.09], [s * 56, 60, 1.15], [s * 66, 32, 1.21], [s * 70, 0, 1.23], [s * 72, -34, 1.24]],
  [.032, [180, 70, 1.05], [s * 80, 78, 1.09], [s * 78, 56, 1.15], [s * 86, 24, 1.21], [s * 88, -10, 1.24], [s * 88, -44, 1.36]], [.034, [180, 72, 1.05], [s * 110, 74, 1.09], [s * 102, 54, 1.15], [s * 106, 22, 1.22], [s * 108, -14, 1.30], [s * 108, -44, 1.50]],
  [.036, [0, 80, 1.05], [s * 130, 74, 1.10], [s * 130, 48, 1.17], [s * 132, 10, 1.26], [s * 132, -26, 1.42]], [.040, [0, 78, 1.05], [s * 164, 74, 1.10], [s * 164, 46, 1.17], [s * 164, 6, 1.26], [s * 164, -30, 1.42]],
  [.024, [180, 80, 1.05], [s * 3, 80, 1.10], [s * 14, 60, 1.17], [s * 32, 42, 1.22], [s * 47, 16, 1.24], [s * 54, -14, 1.24]] ] as [number, ...V[]][]) as [number, ...V[]][],
  lang: [1, -1].flatMap(s => [[50, .024, .60, 0], [58, .032, .72, 0], [68, .034, .80, .1], [82, .036, .92, .3], [98, .044, 1.02, .6], [110, .050, 1.10, .8], [122, .056, 1.14, .7], [136, .062, 1.12, .5], [152, .066, 1.16, .3], [170, .068, 1.12, .1], [104, .007, .86, 3.4], [128, .006, 1.0, 4.4]].map(([a, b, l, o]) => [s * a!, b!, l! + .03 * s, o!])) as [number, number, number, number][] };

/** Zahnzange: y entlang des Stabs (0 = obere Hand), oben zwei gebogene Backen, unten ein langer Dorn. */
function zange(): { g: T.Group; backen: T.Group[] } {
  const g = new T.Group(), gravur = (n: number) => `float a=u.x*${n}.,b=u.y*${n}.;float q=abs(sin(a*3.14+1.6*sin(b*2.1))*cos(b*3.14+1.3*sin(a*1.7)));c*=mix(.55,1.,smoothstep(.10,.24,q));`, S = flach(0xb9b4c8, 0x4a4660, gravur(7), .2), G = flach(0x7d788e, 0x2c293c, gravur(12), .25), K = flach(0xc9c4d8, 0x575270, '', .2);
  const dreh = (P: [number, number][], m: T.Material) => g.add(new T.Mesh(new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), 22), m));
  dreh([[.0005, -1.52], [.006, -1.30], [.012, -.62], [.0135, -.50]], K); dreh([[.0135, -.52], [.021, -.50], [.022, .02], [.024, .14]], G); dreh([[.024, .13], [.033, .16], [.052, .205], [.040, .235], [.020, .25]], S);
  for (const [y, r] of [[-.51, .026], [-.485, .024], [-.40, .0255], [-.375, .024], [-.29, .0255], [-.10, .026], [.02, .027], [.045, .026], [.13, .030]] as const) dreh([[r - .006, y - .010], [r, y - .006], [r, y + .006], [r - .006, y + .010]], K);
  const kn = new T.Mesh(new T.SphereGeometry(.043, 22, 16), S); kn.scale.set(1.05, 1, .8); kn.position.y = .245; g.add(kn);
  for (const s of [1, -1]) { const d = new T.Mesh(new T.ConeGeometry(.015, .085, 10), K); d.position.set(s * .062, .212, 0); d.rotation.z = -s * 1.95; g.add(d); }
  // Backen: aus dem Gelenk weit nach außen und oben wieder aufeinander zu, die Enden eingerollt
  const backen = [1, -1].map(s => { const B = new T.Group(), k = new T.CatmullRomCurve3(([[.012, .018, 0], [.070, .032, 0], [.128, .085, 0], [.146, .165, 0], [.118, .238, 0], [.070, .268, 0], [.032, .252, 0]] as V[]).map(([x, y, z]) => v([s * x, y, z]))), n = v([0, 0, 1]);
    B.add(new T.Mesh(flaeche(16, 44, (u, w) => { const P = k.getPoint(w), t = k.getTangent(w), q = t.clone().cross(n).normalize(), a = u * TAU, r = (.018 + .013 * Math.sin(Math.PI * Math.min(1, w * .92 + .06))) * (w > .985 ? .3 : 1); return [P.x + q.x * Math.cos(a) * r, P.y + q.y * Math.cos(a) * r, Math.sin(a) * r * .72]; }), S));
    const e = new T.Mesh(new T.CylinderGeometry(.031, .031, .036, 20), flach(0xc9c4d8, 0x575270, 'float w=length(u-.5)*2.;c*=mix(.5,1.,smoothstep(.10,.2,abs(sin(w*9.))));', .2)); e.rotation.x = Math.PI / 2; e.position.set(s * .038, .243, 0); B.add(e); B.position.set(s * .012, .258, 0); g.add(B); return B; });
  return { g, backen };
}

/** Bemalung eines Flügels: x von der Wurzel zur Spitze, y von der Vorder- zur Hinterkante. Das Auge ist reines Magenta, der Zeichner lässt es leuchten. */
function schuppen(seed: number, auge: [number, number, number]): T.CanvasTexture {
  const G = 768, c = document.createElement('canvas'); c.width = c.height = G; const g = c.getContext('2d')!, f = g.createLinearGradient(0, 0, G, 0); f.addColorStop(0, '#6f6b84'); f.addColorStop(.35, '#a5a0b8'); f.addColorStop(1, '#8a859e'); g.fillStyle = f; g.fillRect(0, 0, G, G);
  // feine Schuppen und Adern
  g.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = zuf(i, seed) * G, y = zuf(i, seed + 1) * G, l = 20 + 60 * zuf(i, seed + 2); g.strokeStyle = zuf(i, 9) > .5 ? 'rgba(205,200,224,.34)' : 'rgba(60,54,78,.34)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .55, y + l); g.stroke(); }
  g.strokeStyle = 'rgba(20,16,30,.8)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, G * (.10 + i * .06)); g.quadraticCurveTo(G * .45, G * (.02 + i * .10), G * (1 - i * .05), G * (.05 + i * .125)); g.stroke(); }
  // schwarze Flecken mit gezackten Rändern
  const fleck = (x: number, y: number, a: number, b: number, s: number, zack = 1) => { g.beginPath(); for (let i = 0; i < 44; i++) { const w = i / 44 * TAU, r = 1 + zack * (i % 2 ? .20 : -.10) * (.4 + zuf(i, s)); g.lineTo((x + Math.cos(w) * a * r) * G, (y + Math.sin(w) * b * r) * G); } g.closePath(); g.fill(); };
  g.fillStyle = '#07060c'; for (let i = 0; i < 15; i++) { const x = .22 + .72 * zuf(i, seed + 5), y = .10 + .62 * zuf(i, seed + 6); if (Math.hypot(x - auge[0], y - auge[1]) < auge[2] * 1.9) continue; fleck(x, y, .025 + .040 * zuf(i, seed + 7), .022 + .045 * zuf(i, seed + 8), seed + i); }
  // dunkler, ausgefranster Saum hinten und an der Spitze
  g.beginPath(); g.moveTo(0, G); for (let i = 0; i <= 70; i++) g.lineTo(i / 70 * G, G * (.80 - .10 * Math.sin(i / 70 * 9 + seed) - (i % 2 ? .13 * zuf(i, seed + 3) : 0))); g.lineTo(G, G); g.fill(); g.beginPath(); g.moveTo(G, 0); for (let i = 0; i <= 40; i++) g.lineTo(G * (.95 - (i % 2 ? .10 * zuf(i, seed + 4) : 0)), i / 40 * G); g.lineTo(G, G); g.fill();
  const [ax, ay, r] = auge; g.fillStyle = '#07060c'; fleck(ax, ay, r * 1.7, r * 1.8, seed + 40, .45); g.fillStyle = '#aaa5bd'; fleck(ax, ay, r * 1.34, r * 1.42, seed + 41, .3); g.fillStyle = '#07060c'; fleck(ax, ay, r * 1.14, r * 1.2, seed + 42, .3); g.fillStyle = '#ff00ff'; fleck(ax, ay, r * .84, r * .9, seed + 43, .3); g.fillStyle = '#07060c'; fleck(ax, ay, r * .36, r * .38, seed + 44, 0); g.fillStyle = '#ff00ff'; fleck(ax, ay, r * .20, r * .22, seed + 45, 0);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.flipY = false; return t;
}
const fluegelstoff = (m: T.Texture) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { m: { value: m }, an: { value: .85 }, L: { value: v([-.52, .62, .58]).normalize() } },
  vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 n;varying vec2 u;uniform vec3 L;uniform float an;uniform sampler2D m;void main(){vec3 N=normalize(n);if(N.z<0.)N=-N;vec3 c=texture2D(m,u).rgb;float a=smoothstep(.45,.8,c.r-c.g);float d=step(.50,dot(N,L));c*=mix(vec3(.50,.47,.62),vec3(.86),d);c=mix(c,mix(vec3(.16,.02,.15),vec3(1.,.10,.93),an),a);gl_FragColor=vec4(c,1.);}' });
/** Ein Flügel: vier Punkte je Kante (Seite, Höhe), Wurzel zuerst. */
function fluegel(s: number, vorn: [number, number][], hinten: [number, number][], seed: number, auge: [number, number, number], tief: number): T.Mesh {
  const k = (P: [number, number][]) => new T.CubicBezierCurve3(...P.map(([x, y]) => v([s * x, y, 0])) as [T.Vector3, T.Vector3, T.Vector3, T.Vector3]), A = k(vorn), B = k(hinten), N = 72;
  const O: number[] = [], geo = flaeche(N, 14, (u, w) => { const i = Math.round(u * N), riss = (i % 2 ? .02 : .10 + .16 * zuf(i, seed)) * glatt(.12, .4, u) + (i % 9 === 4 ? .16 * glatt(.2, .5, u) : 0), q = w * (1 - riss), e = u * (1 - .07 * (Math.round(w * 14) % 2) * glatt(.8, 1, u)), P = A.getPoint(e).lerp(B.getPoint(e), q); O.push(e, q); return [P.x, P.y, -tief * Math.sin(e * 1.9) + .05 * q * (1 - e) + .018 * Math.sin(q * 9 + e * 3)]; });
  geo.setAttribute('uv', new T.Float32BufferAttribute(O, 2)); return new T.Mesh(geo, fluegelstoff(schuppen(seed, auge)));
}
export type FeeMiene = 'mild' | 'kalt' | 'schmerz';
const MIENE: Record<FeeMiene, Record<string, number>> = { mild: { relaxed: .55, blink: .08 }, kalt: { relaxed: .25, angry: .55, blink: .10 }, schmerz: { sad: .7, angry: .3, blink: .4 } };

export class Zahnfee3D extends Held3D {
  protected override tracht: Tracht = { jacke: kleid, hose: () => KLEID, haende: p => p.y > 1.52 && Math.abs(p.x) < .09 ? HAUT : [27, 26, 36], haar: HAAR, iris: FEE_AUGEN, augweiss: 0xcfc6de, haut: 0x857aa0, brauen: 0x1a1420, kante: [.62, .05, .50] };
  miene: FeeMiene = 'mild'; /** 0 offen, 1 geschlossen. */ zange = 0; /** Leuchten der vier Flügelaugen, 0..1: oben rechts, oben links, unten rechts, unten links. */ augen4: [number, number, number, number] = [.85, .85, .85, .85];
  private lid = 0; private backen: T.Group[] = []; private schwingen: { m: T.Mesh; s: number; unten: number }[] = []; private saum!: T.Group; private vorX = 0; private schwung = 0;
  /** Beide Enden der Zange in Bildpunkten vom Fußpunkt aus: Dornspitze und Mitte zwischen den Backen. */
  rohr(): [number, number][] { return [-1.52, .47].map(y => this.punkt(this.axt.localToWorld(v([0, y, 0])))); }
  override nimm(): void { const z = zange(); this.backen = z.backen; this.axt.clear(); this.axt.add(z.g); }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(k: T.Vector3): void {
    this.gesicht(k); this.figur();
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', .90); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF); h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true);
    const brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck'), F: [number, number] = [0x1d1c28, 0x0a0912];
    // Hoher enger Kragen, oben ausgefranst
    fest(new T.Mesh(flaeche(56, 6, (u, q) => { const a = u * TAU, c = Math.cos(a), z = Math.round(u * 56) % 2 ? .012 : 0; return [Math.sin(a) * (.066 - .016 * glatt(0, .6, q)), N.y - .035 + (.108 - .020 * c - z) * q, N.z + .006 + c * (.062 - .010 * q)]; }), flach(...F)), 'neck');
    // Zahnkette
    const zahn = flach(0xf4f0fa, 0x9c94b4, '', .1), Z = new T.Group(); for (let i = -7; i <= 7; i++) { const a = i * .165, l = [.062, .034, .050, .032, .056, .030, .042, .026][Math.abs(i)]!, o = new T.Mesh(new T.ConeGeometry(.0088, l, 8), zahn); o.position.set(Math.sin(a) * .100, N.y - .050 - .040 * Math.cos(a) - l / 2, N.z + .020 + Math.max(0, Math.cos(a)) ** .45 * .116 + l * .20); o.rotation.set(Math.PI - .28 * Math.cos(a), 0, 0); Z.add(o); }
    Z.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return v([Math.sin(a) * .100, N.y - .048 - .040 * Math.cos(a), N.z + .020 + (Math.cos(a) > 0 ? Math.cos(a) ** .45 * .116 : Math.cos(a) * .09)]); }), true), 60, .0032, 6), zahn)); fest(Z, brust);
    // Kleid: eng bis zum Knie, dann ausgestellt, der Saum in langen Fetzen, darunter glimmt das Futter
    const lang = h.position.y, O = .16, R = this.saum = new T.Group(), falte = (a: number, q: number) => 1 + (.040 * Math.sin(a * 7 + .8) + .030 * Math.sin(a * 4 + 2)) * glatt(.35, 1, q);
    const ring = (a: number, q: number, plus = 0): V => { const b = glatt(0, .22, q), s = glatt(.50, 1, q); return [Math.sin(a) * ((.104 + .052 * b - .010 * glatt(.25, .55, q) + .190 * s) * falte(a, q) + plus), O - (lang + O - .004) * q, Math.cos(a) * ((.090 + .044 * b - .004 * glatt(.25, .55, q) + .130 * s) * falte(a, q) + plus)]; };
    // Fetzen: wenige breite Zungen verschiedener Länge, dazwischen schmale Risse
    const fetzen = (seed: number, tief: number) => (u: number) => { let q = 0; for (let i = 0; i < 17; i++) { const m = (i + .7 * zuf(i, seed)) / 17, b = .010 + .024 * zuf(i, seed + 1), d = Math.abs((u - m + 1.5) % 1 - .5) / b; q = Math.max(q, tief * (.25 + .75 * zuf(i, seed + 2) ** 1.6) * Math.max(0, 1 - d) ** .8); } return 1 - q - .012 * (Math.round(u * 220) % 2); }, f1 = fetzen(3, .34), f2 = fetzen(8, .16);
    R.add(new T.Mesh(flaeche(220, 34, (u, q) => ring(u * TAU, q * f1(u))), flach(...F, 'float k=0.;for(int i=0;i<5;i++){float x=i==0?.045:i==1?.16:i==2?.80:i==3?.905:.955;k=max(k,(1.-smoothstep(.0010,.0022,abs(u.x-x-.02*sin(u.y*5.+float(i)))))*step(.12+.09*float(i),u.y));}c=mix(c,vec3(.02,.015,.04),k);', .42)));
    R.add(new T.Mesh(flaeche(220, 10, (u, q) => ring(u * TAU + .05, .62 + (f2(u) - .62) * q, -.016)), flach(0xa8267e, 0x3d0f36, '', .30)));
    R.traverse(q => { q.frustumCulled = false; }); this.root.add(R);
    // Flügel sitzen zwischen den Schulterblättern
    const W = w(brust), y = N.y - .10; const dran = (m: T.Mesh, s: number, unten: number) => { m.position.set(s * .035, y - unten * .20, W.z - .105 - .02 * unten); m.frustumCulled = false; this.schwingen.push({ m, s, unten }); this.scene.add(m); m.updateMatrixWorld(true); this.welt(brust).attach(m); m.userData.ruhe = m.quaternion.clone(); };
    for (const u of [1, 0]) for (const s of [-1, 1]) dran(u ? fluegel(s, [[0, 0], [.16, -.10], [.44, -.50], [.44, -1.04]], [[0, -.20], [.05, -.40], [.10, -.80], [.24, -1.12]], 21 + s, [.60, .42, .115], .10) : fluegel(s, [[0, .02], [.30, .06], [.80, -.22], [.90, -.80]], [[0, -.36], [.18, -.46], [.40, -.70], [.68, -1.0]], 11 + s, [.60, .40, .135], .16), s, u);
    this.haar.welle = .10; this.haar.rock = .15;
  }
  /** Schmale Taille, Brust und schmale Schultern: formt das Oberteil des Grundkörpers. */
  private figur(): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Tops/.test(([m.material].flat()[0] as T.Material).name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); i4.copy(m.matrixWorld).invert(); const ix = m.geometry.index!, ids = new Set<number>(); for (let i = 0; i < ix.count; i++) ids.add(ix.getX(i));
      for (const i of ids) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = Math.abs(p.x), innen = 1 - glatt(.13, .19, x), t = innen * g(p.y - 1.15, .11); p.x *= 1 - .24 * t - .08 * innen * g(p.y - 1.34, .12); p.z *= 1 - .20 * t; if (p.z > 0) p.z += .030 * g(x - .058, .044) * g(p.y - 1.325, .050) * innen; if (x > .15) { const y0 = 1.415; p.y = y0 + (p.y - y0) * (1 - .16 * glatt(.15, .24, x)); p.z *= 1 - .16 * glatt(.15, .24, x); } p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; });
  }
  /** Schmales blasses Gesicht, dunkel um die Augen. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    // Haut an Bauch, Hals und Fingern ist auf mehrere Netze verteilt, alle bekommen Kleid und Handschuhe
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Body_00_SKIN/.test(M.name) || !M.map) return; const n = bemale(m, M.map, this.tracht.haende, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
      if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x -= x * .03 * g(y + .0, .035) * glatt(.0, .05, p.z - k.z); p.y -= .003 * glatt(.030, -.045, y); p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
      const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, q => { const X = Math.abs(q.x - k.x), y = q.y - k.y; if (q.z < k.z) return HAUT; if (X < .026 && Math.abs(y - (-.012 + 9 * X * X)) < .0012) return LIPPE; return Math.hypot((X - .034) / .024, (y - .052) / .015) < 1 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .22); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    super.setze(p, t); const h = this.bone('hips')!.position, x = this.root.position.x; this.schwung += ((this.vorX - x) * 4 - this.schwung) * .2; this.vorX = x; this.saum.position.set(-h.x, h.y, -h.z); this.saum.rotation.set(.010 * Math.sin(t * 1.3), 0, .015 * Math.sin(t * 1.1) + Math.max(-.25, Math.min(.25, this.schwung)));
    this.backen.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (.16 * this.zange - .02); });
    // Die Flügel atmen langsam, die unteren etwas später
    this.schwingen.forEach(({ m, s, unten }) => { const a = Math.sin(t * 1.15 - unten * .7); m.quaternion.copy(m.userData.ruhe as T.Quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, s * (.10 + .10 * a), s * (.03 + .035 * a)))); (m.material as T.ShaderMaterial).uniforms.an!.value = this.augen4[unten * 2 + (s < 0 ? 0 : 1)]; });
    const e = this.vrm.expressionManager, M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad', 'ih']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0));
  }
}
