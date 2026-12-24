/** Der Sandmann: Boss auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  kahl, aschgrau, sehr lange Arme, staubiger schwarzer Mantel mit weiten Ärmeln, auf dem Rücken ein riesiger offener Sack. Er hockt immer.
 *  Ein Auge ist trüb, das andere sieht aus wie das des Helden vor ihm (`auge()`). `voll` füllt den Sack, `sack` sind die Augen darin. */
import { Held3D } from './held3d.ts';
import { flach, flaeche } from './faenger3d.ts';
import { iris } from './auge.ts';
import type { Augenart } from './auge.ts';
import { SAND_TRUEB, irisbild, sackauge, sandAuge } from './intro_sandmann.ts';
import { bemale, type Tracht } from './prinz.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** So viel länger als beim Grundkörper sind die Arme. */ const ARM = 1.30;

const P0: Pose = { x: 0, y: -34, h: [0, -.56, -.10], hr: [0, 16, 0], cr: [6, 46, 0], kr: [4, 8, 4], fr: [-.20, 0, .10], frr: [-24, 0, 0], fl: [.20, 0, .06], flr: [26, 0, 0], g: [.10, .815, .47], az: 90, el: 0, ro: 0, l: [.30, .20, .40], lf: 1, sep: .3, er: [-.75, -1, .35], elb: [.9, .1, -.3], faust: .12, wut: 0 };
/** Haltungen: Finger am Mund, lauern, nach dem Opfer greifen, getroffen, geblendet. */
export const S_POSEN = {
  ruhe: P0,
  lauer: { ...P0, h: [0, -.60, -.04], cr: [2, 54, 0], kr: [0, -2, 9], g: [-.30, .46, .56], l: [.34, .16, .46] },
  greif: { ...P0, y: -58, h: [0, -.46, .06], cr: [-6, 52, -4], kr: [-4, 0, 6], fr: [-.18, 0, .30], fl: [.20, 0, -.16], g: [-.10, .92, .98], er: [-1, -.2, 0], l: [.40, .40, .10] },
  zuck: { ...P0, h: [.04, -.54, -.18], cr: [10, 26, 6], kr: [18, -6, 14], g: [-.26, .72, .46], l: [.36, .30, .30] },
  matt: { ...P0, h: [0, -.62, -.06], cr: [2, 62, 5], kr: [2, 34, 10], g: [-.09, .62, .50], l: [.10, .60, .52], elb: [1, -.6, 0], faust: .3 },
  // Wie er kämpft: aufgerichtet über dem Gesicht, das Auge zwischen den Fingern, zurückgezogen an die Brust
  pflueckt: { ...P0, y: -62, h: [0, -.20, .20], hr: [0, 18, 0], cr: [-8, 26, -6], kr: [-2, 6, 12], fr: [-.14, 0, .42], frr: [-10, 0, 0], fl: [.18, 0, -.26], flr: [10, 20, 0], g: [-.02, 1.34, .92], er: [-1, .3, 0], l: [.42, .95, -.20], elb: [1, .3, -.4] },
  hats: { ...P0, y: -40, h: [0, -.34, -.04], hr: [0, 6, 0], cr: [8, 30, 6], kr: [16, 12, 14], fr: [-.18, 0, .28], fl: [.20, 0, -.18], g: [-.04, 1.14, .36], er: [-1, -.4, .1], l: [.12, 1.02, .40], elb: [1, -.2, 0], faust: .5 },
  // Der Sack als Keule: `sack` ist seine Richtung am Bild, von den Händen aus in Grad (0 zum Gegner, 90 nach oben, 180 von ihm weg)
  weitaus: { ...P0, y: 8, h: [.10, -.34, -.10], hr: [24, 8, 0], cr: [34, 14, 10], kr: [-46, 0, 8], fr: [-.34, 0, .16], frr: [-40, 0, 0], fl: [.30, 0, -.06], flr: [30, 0, 0], g: [.36, .98, .20], er: [-.4, -.6, .6], l: [.52, 1.02, .02], elb: [1, .2, -.2], faust: 1, sack: 172 },
  ueber: { ...P0, y: -26, h: [0, -.08, .02], hr: [0, -6, 0], cr: [6, -14, 0], kr: [-10, -8, 0], fr: [-.20, 0, .26], fl: [.24, .04, -.20], g: [-.02, 1.72, .12], er: [-1, .2, .2], l: [.14, 1.76, .06], elb: [1, .2, .2], faust: 1, sack: 96 },
  wuchtet: { ...P0, y: -66, h: [0, -.42, .26], hr: [0, 26, 0], cr: [-10, 34, 0], kr: [0, -16, 6], fr: [-.16, 0, .56], frr: [0, 0, 0], fl: [.18, 0, -.42], flr: [10, 40, 0], g: [-.06, .92, .74], er: [-1, -.2, 0], l: [.08, .84, .66], elb: [1, -.2, 0], faust: 1, sack: -8 },
  // Getroffen: der Kopf fliegt weg, dann wirft er sich schützend um den Sack
  treff1: { ...P0, y: -10, h: [.12, -.42, -.24], hr: [14, -16, 8], cr: [20, -26, 18], kr: [30, -26, 20], fr: [-.30, .16, .30], frr: [-20, -30, 0], fl: [.24, 0, -.10], g: [-.52, 1.10, .36], er: [-1, .2, 0], l: [.62, .90, .14], elb: [1, .4, 0], faust: 0 },
  treff2: { ...P0, y: 26, h: [.06, -.60, -.06], hr: [10, 18, 0], cr: [30, 36, 10], kr: [-50, 16, -8], g: [.24, 1.0, .28], er: [-.6, -.6, .6], l: [.52, .74, .10], elb: [1, .3, 0], faust: .2 },
  // Seltenes Kichern: beide Hände vor dem Mund, die Schultern hoch
  kichert: { ...P0, h: [0, -.55, -.08], cr: [2, 34, -6], kr: [-6, -6, -14], g: [.04, .92, .40], l: [.14, .90, .42], elb: [1, -.1, .2], er: [-1, -.1, .2], faust: .5 },
  kramt: { ...P0, y: 4, h: [0, -.42, -.04], cr: [24, 6, 10], kr: [44, -20, 8], g: [.02, .74, .40], l: [.30, 1.46, -.12], elb: [1, .5, -.2] },
  // Das Ende: Er sucht den Sand am Boden, hebt eine Handvoll, sie zerrinnt
  sucht: { ...P0, y: -44, h: [0, -.64, .06], hr: [0, 30, 0], cr: [0, 58, 0], kr: [0, -4, 0], g: [-.30, .10, .72], er: [-1, .2, 0], l: [.30, .08, .66], elb: [1, .2, 0], faust: .1, sack: 200 },
  hebt: { ...P0, y: -40, h: [0, -.44, 0], hr: [0, 4, 0], cr: [0, 12, 0], kr: [0, 14, 0], g: [-.12, .92, .52], er: [-1, -.6, .1], l: [.08, .92, .52], elb: [1, -.6, .1], faust: .25 },
} satisfies Record<string, Pose & { sack?: number }>;

type RGB = [number, number, number];
const TUCH: RGB = [27, 27, 34], NAHT: RGB = [50, 50, 62], HAUT: RGB = [210, 194, 170], HOHL: RGB = [158, 144, 130], LINIE: RGB = [66, 56, 54], HOSE: RGB = [21, 21, 27];
const rock = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y; if (p.z < 0 || x > .2) return TUCH; return Math.abs(x - .02 - Math.max(0, y - 1.2) * .22) < .0022 || Math.abs(x - .052 - Math.max(0, y - 1.2) * .22) < .0016 ? NAHT : TUCH; };

/** Fläche, deren Punkte jedes Bild neu gelegt werden. */
class Huelle {
  mesh: T.Mesh; private g: T.BufferGeometry; private n: number; private m: number;
  constructor(n: number, m: number, mat: T.Material) { this.n = n; this.m = m; this.g = flaeche(n, m, (u, w) => [u, w, 0]); this.mesh = new T.Mesh(this.g, mat); this.mesh.frustumCulled = false; }
  lege(f: (u: number, w: number) => T.Vector3): void { const P = this.g.getAttribute('position') as T.BufferAttribute, { n, m } = this; for (let j = 0, k = 0; j <= m; j++) for (let i = 0; i <= n; i++, k++) { const q = f(i / n, j / m); P.setXYZ(k, q.x, q.y, q.z); } P.needsUpdate = true; this.g.computeVertexNormals(); const N = this.g.getAttribute('normal') as T.BufferAttribute; for (let j = 0; j <= m; j++) { const a = j * (n + 1), b = a + n; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b); N.setXYZ(a, x, y, z); N.setXYZ(b, x, y, z); } }
}
/** Umriss des Sacks: Höhe, Halbmesser, Versatz nach hinten und zur Seite. 0 Boden, Bauch, Hals, Rand. */
const PROFIL: readonly (readonly [number, number, number, number])[] = [[-.60, .02, -.36, .26], [-.57, .19, -.38, .27], [-.45, .34, -.41, .28], [-.25, .425, -.42, .27], [-.04, .405, -.39, .23], [.11, .29, -.32, .15], [.20, .175, -.25, .07], [.27, .165, -.22, .03], [.35, .23, -.21, .02], [.42, .32, -.21, .02]];
const profil = (q: number): [number, number, number, number] => { const x = q * (PROFIL.length - 1), i = Math.min(PROFIL.length - 2, Math.max(0, Math.floor(x))), t = x - i, P = (j: number) => PROFIL[Math.min(PROFIL.length - 1, Math.max(0, j))]!; return [0, 1, 2, 3].map(k => { const a = P(i - 1)[k]!, b = P(i)[k]!, c = P(i + 1)[k]!, d = P(i + 2)[k]!; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); }) as [number, number, number, number]; };
/** Orte der Augen in der Öffnung (Seite, Tiefe, Größe). Die ersten sind die größten, dort liegen die gestohlenen. */
export const SACKORTE: readonly (readonly [number, number, number])[] = [[-.06, -.06, 1], [.56, -.30, .90], [-.62, -.22, .88], [.18, -.74, .80], [-.30, -.78, .72], [.74, .18, .6], [-.74, .22, .56], [.32, .30, .6], [-.30, .40, .54], [.62, -.80, .5]];

export type SandMiene = 'ruhig' | 'gier' | 'schmerz' | 'blind';
const MIENE: Record<SandMiene, Record<string, number>> = { ruhig: { relaxed: .45, angry: .55, blink: .12 }, gier: { relaxed: .4, angry: .95, blink: .02 }, schmerz: { sad: .6, angry: .3, blink: .55, ih: .2 }, blind: { sad: .7, blink: 1 } };

export class Sandmann3D extends Held3D {
  protected override tracht: Tracht = { jacke: rock, hose: () => HOSE, haende: p => Math.abs(p.x) > .5 && p.y > 1.2 || p.y > 1.38 && Math.abs(p.x) < .09 ? HAUT : null, haar: { licht: 0xd2c2aa, schatten: 0x6d6262, kurz: [], lang: [] }, iris: SAND_TRUEB, augweiss: 0xaab2b8, haut: 0x857c84, brauen: 0x14161c, kante: [.34, .38, .44],
    stoff: { aussen: 'vec3(.108,.108,.136)', aussenTief: 'vec3(.045,.045,.060)', innen: 'vec3(.075,.075,.095)', innenTief: 'vec3(.032,.032,.043)', naht: 'c', nahtInnen: 'c', laenge: .66, weit: 3 } };
  miene: SandMiene = 'ruhig'; /** Wie prall der Sack ist, 0..1. */ voll = .3; /** 0 zu, 1 aufgerissen: hängt schlaff nach dem Riss. */ leer = 0;
  private lid = 0; private aermel: { s: 'left' | 'right'; h: Huelle }[] = []; private beutel!: Huelle; private schlund!: Huelle; private pendel = new T.Vector2(); private tempo = new T.Vector2(); private vor = new T.Vector2(); private sm = new T.Matrix4(); private dt = 0;
  override nimm(): void { this.axt.clear(); }
  /** Das leuchtende Auge bekommt die Iris des Helden, der vor ihm steht. */
  auge(art: Augenart): void {
    const l = iris(sandAuge(art)), t = iris(SAND_TRUEB), c = document.createElement('canvas'); c.width = l.width; c.height = l.height; const g = c.getContext('2d')!, h = c.width / 2; g.drawImage(t, 0, 0); g.fillStyle = 'rgba(206,214,218,.42)'; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.clearRect(h, 0, h, c.height); g.drawImage(l, h, 0, h, c.height, h, 0, h, c.height);
    this.vrm.scene.traverse(o => { const M = [(o as T.Mesh).material].flat()[0] as unknown as { name: string; map: T.CanvasTexture } | undefined; if (M && /EyeIris/.test(M.name)) { M.map.image = c; M.map.needsUpdate = true; } });
  }
  protected override schmuck(k: T.Vector3): void {
    this.gesicht(k); const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); }, streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'LowerArm', ARM); streck(s + 'Hand', ARM); for (const b of [this.welt(s + 'Hand'), this.bone(s + 'Hand')!]) b.scale.setScalar(1.16); }
    const brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck'), F: [number, number] = [0x1d1d25, 0x0b0b10];
    // Hoher Kragen, hinten weit abstehend, vorn offen
    fest(new T.Mesh(flaeche(56, 8, (u, q) => { const a = .42 + u * (TAU - .84), c = Math.cos(a), hinten = .5 - .5 * c; return [Math.sin(a) * (.070 + .030 * q + .040 * q * q), N.y - .040 + (.085 + .085 * hinten) * q, N.z + .004 + c * (.070 + .020 * q + .050 * q * q * hinten)]; }), flach(...F, 'c=mix(vec3(.44,.46,.52)*(.35+.65*d),c,smoothstep(.015,.04,min(min(u.x,1.-u.x)*3.,1.-u.y)));')), brust);
    const M = flach(...F, 'c=mix(vec3(.30,.31,.37)*(.4+.6*d),c,smoothstep(.0,.022,1.-u.y));if(!gl_FrontFacing)c*=.35;', .46); for (const s of ['left', 'right'] as const) { const h = new Huelle(30, 16, M); this.aermel.push({ s, h }); this.scene.add(h.mesh); }
    this.beutel = new Huelle(110, 60, flach(0x7f7c6d, 0x3d3b34, 'float hals=smoothstep(.36,.62,u.y);float f=abs(fract(u.x*17.+.5*sin(u.y*8.+u.x*20.))-.5)*2.;float lang=.35+.65*abs(sin(floor(u.x*17.+.5*sin(u.y*8.+u.x*20.))*2.7));c*=mix(1.,.52,step(1.-.20*hals*lang,f)*step(1.-lang*.78,u.y)*hals);c*=mix(.62,1.,smoothstep(.0,.004,abs(u.y-.665)-.004));c=mix(c*1.5,c,smoothstep(.0,.018,1.-u.y));', .34)); this.schlund = new Huelle(110, 10, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){vec3 c=mix(vec3(.23,.22,.19),vec3(.016,.015,.022),smoothstep(.0,.42,u.y));gl_FragColor=vec4(c,1.);}' })); this.scene.add(this.beutel.mesh, this.schlund.mesh);
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (m.isMesh && /FaceBrow/.test([m.material].flat()[0]!.name)) m.visible = false; });
  }
  /** Hageres, altes Gesicht: hohle Wangen, dunkle Augenhöhlen, Falten. Orte bezogen auf den Kopfknochen. */
  private gesicht(k: T.Vector3): void {
    const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2)), haut: { map?: T.Texture; shadeMultiplyTexture?: T.Texture }[] = []; let leib: T.Texture | undefined;
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
      if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x += x * (.42 * g(y + .036, .022) + .50 * g(y + .062, .016) - .10 * g(y - .004, .016)) * glatt(0, .05, p.z - k.z); p.y -= .016 * glatt(.030, -.045, y); { const n = g(x, .010) * g(y - .024, .016) * glatt(.06, .085, p.z - k.z); p.z += .012 * n; p.y -= .008 * n; } p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
      const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (/Body_00_SKIN/.test(M.name) && M.map) { if (!leib) { const c = document.createElement('canvas'), h = c.getContext('2d')!; c.width = c.height = 1024; h.fillStyle = `rgb(${HAUT})`; h.fillRect(0, 0, 1024, 1024); leib = M.map.clone(); leib.image = c; } leib = bemale(m, leib, q => q.y < 1.25 && Math.abs(q.x) < .45 ? HOSE : null, 1024, false); haut.push(M); } if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, q => { const X = Math.abs(q.x - k.x), y = q.y - k.y; if (q.z < k.z) return HAUT; for (const [a, b, c, d] of FALTEN) { let r = 9; for (let i = 0; i <= 30; i++) { const s = i / 30, fx = (1 - s) ** 2 * a[0] + 2 * s * (1 - s) * b[0] + s * s * c[0], fy = (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * b[1] + s * s * c[1]; r = Math.min(r, Math.hypot(X - fx, y - fy) / (.3 + .7 * Math.sin(Math.PI * Math.min(.95, Math.max(.05, s))))); } if (r < d) return LINIE; }
        return Math.hypot((X - .034) / .024, (y - .056) / .016) < 1 || X > .040 + Math.abs(y - .002) * .6 && y < .026 && y > -.050 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; }); for (const M of haut) M.map = M.shadeMultiplyTexture = leib;
  }
  override schritt(dt: number, wind = 0): void { this.dt = dt; super.schritt(dt, wind * .25); this.stoff(dt); }
  /** Augen im Sack, die ersten sind die gestohlenen. auf: 0 zu, 1 offen. */ drin: { iris: HTMLCanvasElement; f: readonly [number, number, number]; auf: number }[] = [];
  private bildC = document.createElement('canvas'); private alt = irisbild(SAND_TRUEB, true);
  /** Figur, darüber die Augen in der Öffnung des Sacks: vorn die gestohlenen groß in der Farbe des Besitzers, dahinter seine alte Sammlung, trüb und halb geschlossen. */
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement {
    this.lid = a[7]; const b = super.male(...a), t = a[4], S = a[5], A = a[6], c = this.bildC, g = c.getContext('2d')!; if (c.width !== b.width || c.height !== b.height) { c.width = b.width; c.height = b.height; } g.globalCompositeOperation = 'copy'; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-atop'; if (this.leer > .6) return c;
    const O = this.sackorte(); for (let i = O.length - 1; i >= 0; i--) { const [x, y, r] = O[i]!, d = this.drin[i], w = [-.12, .24, -.3, .1, .35, -.25, .3, .12, -.2, .4][i]!, bl = (t * .37 + i * .29) % 1; if (d) { if (d.auf > 0) sackauge(g, d.iris, d.f, (A.x + x) * S, (A.y + y) * S, 6.6 * r * S, w, d.auf * (bl < .05 ? Math.abs(bl / .025 - 1) : 1), .8); } else sackauge(g, this.alt, [64, 68, 72], (A.x + x) * S, (A.y + y) * S, 4.6 * r * S, w, (bl < .07 ? Math.abs(bl / .035 - 1) : 1) * .62, .12); }
    return c;
  }
  /** Richtung des Sacks, wenn er ihn schwingt (Grad, siehe `S_POSEN`), sonst hängt er im Nacken. */ private schwung: number | null = null;
  override setze(p: Pose & { sack?: number }, t: number): void {
    super.setze(p, t); this.schwung = p.sack ?? null; const e = this.vrm.expressionManager, M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad', 'ih']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0));
    // Rechte Hand: am Mund steht nur der Zeigefinger, beim Greifen öffnet sie sich
    const mund = p.g[1] > .7 && p.g[2] < .8 && p.lf === 1 && this.miene === 'ruhig', z = new T.Vector3(0, 0, -1); for (const f of ['Index', 'Middle', 'Ring', 'Little']) ['Proximal', 'Intermediate', 'Distal'].forEach((n, i) => { const k = mund ? f === 'Index' ? .04 : 1 : .30; this.bone('right' + f + n)?.quaternion.setFromAxisAngle(z, k * [68, 82, 50][i]! * D); }); const d = mund ? -.6 : .5; ([['Metacarpal', 18], ['Proximal', 34], ['Distal', 40]] as const).forEach(([n, k]) => this.bone('rightThumb' + n)?.quaternion.setFromAxisAngle(new T.Vector3(0, -1, 0), -d * k * D));
  }
  /** Ärmel und Sack folgen den Knochen, der Sack pendelt nach. */
  private stoff(dt: number): void {
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), hoch = v([0, 1, 0]);
    for (const { s, h } of this.aermel) { const A = w(s + 'UpperArm'), E = w(s + 'LowerArm'), H = w(s + 'Hand'), u = H.clone().sub(E).normalize(), auf = Math.max(0, u.y), ende = mix(.98, .62, auf), S = A.clone().lerp(E, .30), K = new T.CatmullRomCurve3([S, A.clone().lerp(E, .72), E, E.clone().lerp(H, ende * .5), E.clone().lerp(H, ende)], false, 'centripetal'), seit = hoch.clone().cross(u); if (seit.lengthSq() < .01) seit.set(1, 0, 0); seit.normalize();
      h.lege((a, q) => { const P = K.getPoint(q), t = K.getTangent(q), n1 = seit.clone().addScaledVector(t, -seit.dot(t)).normalize(), n2 = t.clone().cross(n1), W = a * TAU, r = (.062 + .020 * glatt(0, .4, q) + .085 * glatt(.38, 1, q)) * (1 + .07 * Math.sin(W * 5 + q * 4) * q), o = n1.multiplyScalar(Math.cos(W)).addScaledVector(n2, Math.sin(W)), unten = .5 - .5 * o.y; P.addScaledVector(o, r); P.y -= (.16 + .12 * auf) * glatt(.30, 1, q) * unten * unten * (1 - .25 * Math.abs(Math.sin(W * 2.5))); if (P.y < this.boden + .015) P.y = this.boden + .015; return P; }); }
    // Sack: hängt im Nacken, Bauch auf dem Rücken
    const N = w('neck'), ruck = new T.Vector2(N.x, N.y).sub(this.vor); if (ruck.length() > 1.2) ruck.set(0, 0); this.vor.set(N.x, N.y); this.tempo.addScaledVector(ruck, -9).addScaledVector(this.pendel, -60 * dt).multiplyScalar(Math.exp(-5 * dt)); this.pendel.addScaledVector(this.tempo, dt).clampLength(0, .35);
    N.y += .03; if (this.schwung !== null) N.copy(w('rightHand').lerp(w('leftHand'), .5)); const Q = new T.Quaternion().setFromEuler(this.schwung === null ? new T.Euler(.02, this.root.rotation.y * .75, this.pendel.x * .8, 'YXZ') : new T.Euler(0, 0, -this.schwung * D - Math.PI / 2, 'YXZ')); if (this.schwung !== null) Q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.5, 0, 0))); const R = this.sm.compose(N, Q, v([1, 1, 1])), prall = .80 + .30 * this.voll, L = this.leer;
    const ort = (a: number, q: number, innen = 0): T.Vector3 => { const [y, r, z, x] = profil(q), W = a * TAU, s = Math.sin(W), c = Math.cos(W), bauch = 1 - glatt(.50, .72, q), rand = glatt(.80, 1, q), falte = 1 + rand * (.075 * Math.sin(W * 5 + 1) + .035 * Math.sin(W * 9)) + .035 * (1 - bauch) * Math.sin(W * 13) + .012 * bauch * Math.sin(W * 3 + y * 9), k = mix(1, prall * (1 - .42 * L), bauch) * falte * (1 - innen), Y = mix(y, y < .2 ? y * (.86 + .22 * this.voll) - .10 * L : y - .24 * L * rand, 1);
      return v([x * mix(1, prall, bauch) + s * r * k, Y + rand * (-.135 * c + .020 * Math.sin(W * 5 + 2.4)) - .05 * this.pendel.y * bauch, z * mix(1, prall, bauch) + c * r * k * .92]).applyMatrix4(R); };
    this.beutel.lege((a, q) => { const P = ort(a, q); if (P.y < this.boden + .02) P.y = this.boden + .02; return P; });
    this.schlund.lege((a, q) => { const r = ort(a, 1 - .16 * q, .004 + .10 * q), m = v([.02, .31 - .24 * L, -.215]).applyMatrix4(R); return q < .5 ? r : r.lerp(m, (q - .5) * 2); });
    this.mund = (x, z) => { const W = Math.atan2(x, z), r = Math.min(1, Math.hypot(x, z)), P = ort(W / TAU, .97), m = v([.02, .34 - .24 * L, -.215]).applyMatrix4(R); return m.lerp(P, r * .86); };
  }
  private mund: (x: number, z: number) => T.Vector3 = () => new T.Vector3();
  /** Orte der Augen im Sack in Bildpunkten vom Fußpunkt aus, dazu ihre Größe. */
  sackorte(): [number, number, number][] { return SACKORTE.map(([x, z, r]) => [...this.punkt(this.mund(x, z)), r]); }
  /** Beide Augen im Gesicht, das leuchtende zuerst. */
  augen(): [number, number][] { return ['leftEye', 'rightEye'].map(n => { const p = this.welt(n).getWorldPosition(new T.Vector3()), k = this.welt('head'), l = k.worldToLocal(p.clone()); l.z += Math.sign(l.z || 1) * 0; return this.punkt(k.localToWorld(l)); }); }
  /** Unterkante des Ärmels und Spitze der Hand, dort rieselt Sand. */
  sand(): [number, number][] { return ['right', 'left'].map(s => { const E = this.welt(s + 'LowerArm').getWorldPosition(new T.Vector3()), H = this.welt(s + 'Hand').getWorldPosition(new T.Vector3()); const p = E.y < H.y ? E.lerp(H, .1) : E.lerp(H, .92); p.y -= E.y < H.y ? .12 : .10; return this.punkt(p); }); }
  hand(): [number, number] { return this.knochen('rightHand'); }
}
/** Falten, gespiegelt auf beiden Seiten: Anfang, Biegung, Ende (Seite, Höhe über dem Kopfknochen), Stärke. */
const FALTEN: [[number, number], [number, number], [number, number], number][] = [
  [[.006, .070], [.0105, .084], [.007, .098], .0015], [[.010, .070], [.028, .077], [.056, .092], .0026], [[.0, -.0225], [.016, -.026], [.031, -.0165], .0012], [[.016, .041], [.032, .030], [.050, .041], .0010], [[.020, .034], [.034, .024], [.050, .032], .0008], [[.018, .014], [.028, .004], [.027, -.012], .0010], [[.056, .058], [.066, .056], [.074, .048], .0009],
];
