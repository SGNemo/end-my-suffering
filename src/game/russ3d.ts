/** Der Rußgänger: spielbarer Held auf demselben Grundkörper wie der Kerzenprinz, Aussehen nach den beiden Bildern der Person:
 *  hoher schiefer Zylinder mit grauem Band, kurzes schwarzes Haar, weißer Schal, schwarze Zweireiher-Jacke mit Silberknöpfen, Rußflecken, Besen. Farbe nur im violetten Licht der Augen und Kanten. */
import { Held3D } from './held3d.ts';
import { augenart } from './auge.ts';
import { flach, flaeche } from './faenger3d.ts';
import { bemale, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), clamp = (x: number) => Math.min(1, Math.max(0, x)); type RGB = [number, number, number];

/** Ruhe: Gewicht auf einem Bein, Besen über der rechten Schulter, linke Hand in der Tasche. */
export const RUSS_RUHE: Pose = { x: 0, y: 30, h: [.03, -.015, 0], hr: [-14, 0, 4], cr: [-10, -4, -4], kr: [-24, 5, -5], fr: [-.13, 0, -.02], frr: [-42, 0, 0], fl: [.13, 0, .06], flr: [4, 0, 0], g: [-.37, 1.27, -.05], az: 97, el: 29, ro: 0, l: [.215, .90, -.01], lf: 1, sep: .3, er: [-.7, -.8, -.2], elb: [.9, 0, -.7], faust: .7, wut: 0 };

/** Unsere Augen in seinem Violett, gleich wie im Intro (ART_RUSS). */
const AUGEN = augenart({ iris: { lauf: ['#0a0630', '#1c0a6e', '#4a14d8', '#9a2cff', '#d24cff', '#f48cff', '#ffe0ff'], splitter: ['#1a0860', '#5a18c8'], strahl: ['#b04cff', '#ffd0ff'], see: ['#f49cff', '#fff6ff'], ring: '#5a3cff', himmel: '#4c6cff', saum: ['#8a2cff', '#e89cff'], glanz: '#a8c8ff' } });

const TUCH: RGB = [30, 29, 40], NAHT: RGB = [66, 62, 88], TIEF: RGB = [18, 17, 26], HOSE: RGB = [25, 24, 34], SILBER: RGB = [206, 208, 222], DUNKEL: RGB = [96, 98, 116], RUSS: RGB = [84, 62, 66];
/** Fleckiges Muster 0..1 für Ruß. */
const fleck = (x: number, y: number, z: number) => { const r = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return q - Math.floor(q); }, n = (u: number, w: number) => { const i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, F = f * f * (3 - 2 * f), H = g * g * (3 - 2 * g); return (r(i, j) * (1 - F) + r(i + 1, j) * F) * (1 - H) + (r(i, j + 1) * (1 - F) + r(i + 1, j + 1) * F) * H; }; return .55 * n(x * 260 + z * 90 + 50, y * 230 + 50) + .45 * n(x * 640 + 9, y * 600 + z * 300 + 9); };
/** Zweireiher: breites Revers bis zur Brust, Vorderkante links übereinandergeschlagen, zwei Reihen Silberknöpfe. x > 0 ist seine linke Seite. */
const KNOPF = [1.365, 1.31, 1.255, 1.20];
const jacke = (p: T.Vector3): RGB => { const x = p.x, a = Math.abs(x), y = p.y; if (p.z < 0 || a > .17) return TUCH;
  for (const [i, h] of KNOPF.entries()) { const q = Math.hypot(a - (.078 - .006 * i), y - h); if (q < .0125) return q < .003 || q > .0085 && q < .0102 ? DUNKEL : SILBER; if (q < .0155) return TIEF; }
  const o = Math.max(0, y - 1.335) * .52; /* Ausschnitt */ if (y > 1.335 && a < o) return [198, 200, 214];
  const r = o + .046 * clamp((y - 1.335) / .06) * (y > 1.44 ? 1 + (1.47 - y) * 3 : 1); /* Revers */ if (y > 1.335 && y < 1.49 && Math.abs(a - r) < .0026 || y > 1.33 && Math.abs(a - o) < .0024) return NAHT; if (y > 1.425 && y < 1.43 && a > o && a < r) return NAHT;
  if (y < 1.338 && Math.abs(x + .045 - (1.338 - y) * .05) < .0022) return NAHT; return TUCH; };
/** Kurzes, zerzaustes Haar: [Breite, Punkte als Winkel zur Seite, Höhe, Abstand]. Oben sitzt der Hut, deshalb zählen Pony, Schläfen und Nacken. */
const KURZ: [number, ...V[]][] = [
  [.024, [4, 80, 1.0], [2, 52, 1.16], [-3, 24, 1.26], [-7, -2, 1.29], [-3, -20, 1.27]], [.019, [4, 80, 1.0], [-12, 52, 1.16], [-17, 26, 1.25], [-22, 4, 1.27], [-20, -8, 1.27]], [.019, [4, 80, 1.0], [15, 52, 1.16], [18, 26, 1.25], [17, 6, 1.27], [10, -10, 1.28]],
  [.022, [2, 80, 1.0], [-28, 50, 1.16], [-34, 24, 1.24], [-39, 0, 1.24], [-34, -14, 1.24]], [.022, [2, 80, 1.0], [30, 50, 1.16], [35, 24, 1.24], [40, 2, 1.24], [33, -16, 1.24]], [.024, [0, 80, 1.0], [-48, 50, 1.16], [-55, 20, 1.23], [-61, -10, 1.23], [-54, -30, 1.26]], [.024, [0, 80, 1.0], [48, 50, 1.16], [56, 20, 1.23], [62, -12, 1.23], [54, -34, 1.27]],
  [.012, [-20, 70, 1.1], [-46, 30, 1.27], [-50, 2, 1.27], [-44, -22, 1.30]], [.012, [20, 70, 1.1], [44, 30, 1.27], [49, 0, 1.27], [42, -20, 1.31]],
  ...[-1, 1].flatMap(s => ([[.026, 72, 14, -20, -38, 1.34], [.030, 86, 12, -16, -30, 1.48], [.030, 100, 12, -24, -44, 1.40], [.018, 94, 18, -4, -12, 1.70], [.032, 116, 8, -28, -52, 1.36], [.018, 110, 14, -14, -28, 1.72], [.034, 134, 6, -32, -60, 1.38], [.020, 128, 10, -26, -44, 1.70], [.036, 154, 4, -36, -64, 1.36], [.020, 146, 4, -36, -56, 1.62], [.036, 174, 2, -38, -66, 1.34]] as number[][]).map(([b, w, h1, h2, h3, q], i): [number, ...V[]] => [b!, [180, 78, 1.0], [s * w!, 46, 1.15], [s * w!, h1!, 1.22], [s * (w! + 2), h2!, 1.20 + (q! - 1.3) * .45], [s * (w! + (i % 2 ? 6 : -3) * (s > 0 ? 1 : .7)), h3! + (s > 0 ? 0 : 4), q!]])) ];

const teil = (G: T.Group, g: T.BufferGeometry, m: T.Material, glatt = false) => { const o = new T.Mesh(g, m); if (glatt) o.userData.ohneLinie = true; G.add(o); return o; };
/** Hoher schiefer Zylinder: nach oben weiter, leicht geknickt, seitlich aufgebogene Krempe, zerknittertes graues Band. rauch: Ort, an dem der Rauch austritt. */
function zylinder(): { g: T.Group; rauch: T.Vector3 } {
  const G = new T.Group(), F: [number, number] = [0x211f2c, 0x0b0a11], H = .285, rohr = (w: number) => .112 - .010 * Math.sin(w * 2.6) + .036 * w * w, neig = (w: number) => -.042 * w ** 1.25;
  teil(G, flaeche(64, 10, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), r = .106 + .080 * w; return [s * r * 1.05, (.052 * s * s - .012 * c * c) * w * w + .010 * Math.sin(w * 3.1), c * r * 1.06]; }), flach(...F, 'c=mix(vec3(.46,.34,.80)*(.35+.65*d),c,smoothstep(.0,.045,1.-u.y));'));
  teil(G, flaeche(48, 16, (u, w) => { const a = u * TAU, r = rohr(w) + .0014 * Math.sin(a * 5 + w * 9); return [Math.sin(a) * r + neig(w), H * w + .010 * w * Math.sin(a), Math.cos(a) * r * 1.05]; }), flach(...F, 'c=mix(vec3(.46,.34,.80)*(.35+.65*d),c,smoothstep(.0,.022,1.-u.y));c+=vec3(.05,.04,.09)*smoothstep(.93,1.,sin(u.x*6.283+4.6))*d;'));
  teil(G, flaeche(48, 5, (u, w) => { const a = u * TAU, r = rohr(1) * (1 - w) + .0005; return [Math.sin(a) * r + neig(1), H + .010 * Math.sin(a) * (1 - w) - .016 * Math.min(1, w * 4), Math.cos(a) * r * 1.05]; }), flach(0x15141e, 0x07060c));
  teil(G, flaeche(64, 8, (u, w) => { const a = u * TAU, q = w * .25, r = rohr(q) + .0065 + .0035 * Math.sin(w * 15 + 1.4 * Math.sin(a * 2)); return [Math.sin(a) * r + neig(q), .004 + H * q + .005 * Math.sin(a * 2 + 1), Math.cos(a) * r * 1.05]; }), flach(0xa9aabd, 0x5a5a72, 'float f=u.y*3.+.35*sin(u.x*12.566+1.);c*=1.-.34*smoothstep(.10,.03,abs(fract(f)-.5));'));
  return { g: G, rauch: v([.10, H * .30, .03]) };
}
/** Dick gewickelter Schal: drei schräg übereinanderliegende Lagen mit Falten. */
function schal(): T.Group {
  const G = new T.Group(), M = flach(0xf0f0f8, 0x8d8ba8, 'float f=u.y*2.+.5*sin(u.x*12.566)+.25*sin(u.x*31.);float k=smoothstep(.07,.02,abs(fract(f)-.5));c=mix(c,vec3(.36,.34,.48),k*.75);', .30);
  const lage = (y: number, rx: number, rz: number, d: number, kipp: number, dreh: number) => teil(G, flaeche(60, 14, (u, w) => { const a = u * TAU, b = w * TAU, s = Math.sin(a), c = Math.cos(a), q = d * (1 + .16 * Math.sin(a * 3 + dreh) + .07 * Math.sin(a * 7 + dreh * 2)), r = q * (.72 + .05 * Math.sin(b * 3 + a * 2)); return [s * (rx + r * Math.cos(b)), y + q * Math.sin(b) + kipp * s + .016 * Math.sin(a * 2 + dreh) - .020 * Math.max(0, c), c * (rz + r * Math.cos(b))]; }), M);
  lage(.000, .098, .092, .036, .012, 0); lage(.036, .086, .080, .033, -.014, 2.2); lage(.068, .074, .070, .026, .010, 4.1); return G;
}
/** Besen, y entlang des Stiels (0 = rechte Hand), Borsten oben als breiter Fächer in x. */
function besen(): T.Group {
  const G = new T.Group(), holz = flach(0x6b4729, 0x3a2519, 'c*=1.-.18*step(.8,sin(u.x*30.+u.y*9.));', .2), dunkel = flach(0x2b2836, 0x121019), st = new T.Mesh(new T.CylinderGeometry(.0125, .0145, 1.42, 10), holz); st.position.y = .37; G.add(st);
  const kopf = new T.Mesh(new T.BoxGeometry(.20, .045, .058), dunkel); kopf.position.y = 1.08; G.add(kopf); const hals = new T.Mesh(new T.CylinderGeometry(.021, .018, .07, 10), dunkel); hals.position.y = 1.03; G.add(hals);
  const B = flach(0xa87440, 0x6a4326, 'float h=fract(sin(floor(u.x*64.)*12.99)*437.5);c*=.72+.42*h;c*=.80+.30*u.y;if(u.y>.90+.10*h)discard;', .1);
  teil(G, flaeche(96, 10, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), f = 1 + 1.05 * w ** .8; return [s * .097 * f, 1.10 + .245 * w - .055 * w * s * s, c * .026 * (1 + .9 * w)]; }), B); const deckel = teil(G, flaeche(40, 4, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), q = 1 - w; return [s * .19 * q, 1.318 - .050 * s * s * q * q, c * .047 * q]; }), flach(0x9a6c3a, 0x5c3a22, 'c*=.8+.4*fract(sin(floor(u.x*40.)*7.3+floor(u.y*4.)*3.1)*91.7);', .1)); deckel.userData.ohneLinie = true; return G;
}

export class Russ3D extends Held3D {
  /** Hier steigt der Rauch auf (Ort am Hut). */ private rauchOrt = new T.Vector3(); private hut!: T.Group;
  protected override tracht: Tracht = { jacke, hose: () => HOSE, haar: { licht: 0x1d1b2a, schatten: 0x0b0a12, kurz: KURZ, lang: [] }, iris: AUGEN, haut: 0x7c5a78, brauen: 0x17131f, kante: [.20, .13, .42],
    haende: p => p.y < 1 ? HOSE : Math.abs(p.x) > .5 && p.y > 1.2 ? fleck(p.x * .5, p.z * .6, p.y * .3) > .66 ? [116, 86, 84] : [226, 190, 178] : null,
    stoff: { aussen: 'vec3(.118,.114,.157)', aussenTief: 'vec3(.055,.050,.085)', innen: 'vec3(.09,.08,.13)', innenTief: 'vec3(.045,.04,.07)', naht: 'c', nahtInnen: 'c', laenge: .27 } };
  override nimm(): void { this.axt.clear(); const b = besen(); b.traverse(q => { q.frustumCulled = false; }); this.axt.add(b); }
  protected override schmuck(k: T.Vector3): void {
    // Ruß im Gesicht und Schatten der Krempe über den Augen
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { if (p.z < -.02) return null; const y = p.y - k.y, x = p.x; if (y > .072 + .06 * x) return [150, 116, 120]; for (const [a, b, r] of [[.042, .030, .021], [.052, .002, .018], [-.050, .018, .015], [-.040, -.010, .013], [.030, -.022, .009]] as V[]) { const q = Math.hypot(x - a, (y - b) * .8) / r; if (q < 1 && fleck(x, y, 0) > .44 + .40 * q * q) return RUSS; } return null; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
    const an = (o: T.Object3D, b: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(b).attach(o); }, ort = (n: string) => this.welt(n).getWorldPosition(new T.Vector3());
    const z = zylinder(); this.hut = z.g; this.rauchOrt = z.rauch; z.g.position.set(k.x, k.y + .150, k.z - .006); z.g.rotation.set(-12 * D, 0, 13 * D, 'ZXY'); an(z.g, 'head');
    const s = schal(), h = ort('neck'); s.position.set(h.x, h.y - .004, h.z + .012); s.rotation.x = .10; an(s, 'neck');
    // Hosenbeine fallen glatt bis über den Schnürstiefel, weiße Manschetten schauen aus den Ärmeln
    const rohr = (a: T.Vector3, b: T.Vector3, R: [number, number][], m: T.Material, bein: string, tief = 1) => { const l = a.distanceTo(b), o = new T.Mesh(new T.LatheGeometry(R.map(([t, r]) => new T.Vector2(r, t * l)), 28), m); o.position.copy(a); o.quaternion.setFromUnitVectors(v([0, 1, 0]), b.clone().sub(a).normalize()); o.scale.z = tief; an(o, bein); };
    const leder = flach(0x1b1a25, 0x0c0b12), hose = flach(0x191822, 0x0d0c14), weiss = flach(0xd6d6e6, 0x77748f), tuch = flach(0x1e1d28, 0x0e0d16);
    for (const q of ['left', 'right']) { const f = ort(q + 'Foot'), n = ort(q + 'LowerLeg'), a = f.clone().lerp(n, -.06); a.z += .004;
      rohr(a, n, [[0, .055], [.12, .051], [.30, .053], [.40, .056]], leder, q + 'LowerLeg', 1.12); rohr(a, n, [[.26, .056], [.265, .066], [.34, .063], [.52, .064], [.80, .066], [.98, .063], [1.10, .066]], hose, q + 'LowerLeg', 1.10);
      const d = ort(q + 'Hand'), e = ort(q + 'LowerArm'); rohr(e, d, [[.60, .042], [.605, .047], [.90, .047], [.905, .036]], tuch, q + 'LowerArm'); rohr(e, d, [[.89, .036], [.895, .043], [.975, .044], [.98, .034]], weiss, q + 'LowerArm'); }
  }
  /** Wo der Rauch austritt, in Bildpunkten vom Fußpunkt aus. */
  rauch(): [number, number] { return this.punkt(this.hut.localToWorld(this.rauchOrt.clone())); }
  /** Schwere Lider: müde und gelassen, im Kampf offener. */
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { a[7] = Math.max(a[7], .34 * (1 - a[0].wut)); return super.male(...a); }
}
