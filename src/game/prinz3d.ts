/** Der Kerzenprinz, so nah an seinem Bild wie möglich: schwarzer Mantel mit Revers und feinen Goldkanten, Sonnenbrosche, Gürtel, gestickte Ranken am Saum, Haar von dunklem Pflaume bis zu fahlen Spitzen. Haltungen und Hiebe bleiben in haltung.ts. */
import * as T from 'three';
import { flach, flaeche } from './faenger3d.ts';
import { Held3D } from './held3d.ts';
import type { Pose, V } from './haltung.ts';
import { besatz, haende, krone, type Tracht } from './prinz.ts';
type RGB = [number, number, number]; const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), v = (a: V) => new T.Vector3(...a);
const TUCH: RGB = [33, 31, 45], REVERS: RGB = [45, 42, 62], WESTE: RGB = [21, 19, 29], GOLD: RGB = [214, 158, 74], HOSE: RGB = [23, 21, 31];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Abstand zu einem Linienzug. */
const zug = (x: number, y: number, P: number[][]): number => { let m = 1; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1]!, P[i]!], dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, t = clamp(((x - a[0]!) * dx + (y - a[1]!) * dy) / (dx * dx + dy * dy)); m = Math.min(m, Math.hypot(x - a[0]! - dx * t, y - a[1]! - dy * t)); } return m; };
/** Kante des Revers: vom Kragen zur Spitze an der Schulter und hinunter zur Taille. */
const KANTE = [[.050, 1.500], [.128, 1.452], [.104, 1.424], [.126, 1.404], [.018, 1.165]], INNEN = [[.036, 1.500], [.014, 1.165]];
const RANKE = [[.062, 1.452], [.090, 1.440], [.084, 1.424], [.070, 1.432], [.074, 1.408], [.092, 1.398], [.070, 1.372], [.056, 1.330]];
const innenX = (y: number) => .014 + .022 * clamp((y - 1.165) / .335), aussenX = (y: number) => y > 1.452 ? .050 + (1.5 - y) / .048 * .078 : y > 1.404 ? .115 : .018 + (y - 1.165) / .239 * .108;
/** Oberteil: Weste mit Knopfleiste, Revers mit Goldkante und Ranke, feine Stickerei auf der Schulter. Kanten laufen weich aus, damit sie klein gezeichnet nicht flimmern. */
const jacke = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y, k = (d: number, b: number) => clamp((b + .0012 - d) / .0024); let f = TUCH;
  if (p.z > 0 && y > 1.1 && x < .2) {
    const i = innenX(y), o = aussenX(y); if (y < 1.5 && y > 1.165) { if (x < i) { f = WESTE; f = mix(f, GOLD, .8 * k(x, .0009)); for (const h of [1.345, 1.305, 1.265, 1.225]) f = mix(f, GOLD, k(Math.hypot(x, y - h), .0046)); } else if (x < o) f = REVERS; f = mix(f, GOLD, Math.max(k(zug(x, y, KANTE), .0017), .75 * k(zug(x, y, INNEN), .0010), .7 * k(zug(x, y, RANKE), .0009))); }
    else if (y < 1.165) { f = x < .014 + (1.165 - y) * .25 ? WESTE : TUCH; } }
  if (y > 1.36 && x > .150 && x < .235) { const a = (x - .150) / .085; f = mix(f, GOLD, k(Math.abs(x - .154), .0014)); f = mix(f, GOLD, .6 * k(Math.abs(x - .164), .0008)); f = mix(f, GOLD, .8 * k(zug(x, Math.abs(p.z), [[.166, .034], [.196, .012], [.222, 0]]), .0010) * (a < 1 ? 1 : 0)); }
  return f; };
/** Verlauf längs der Strähnen, dunkel am Ansatz, eine gebrochene Glanzbahn über der Stirn, fahle Spitzen. u: Strähne, v: Ansatz bis Spitze. */
function verlauf(): T.CanvasTexture {
  const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, B = g.createImageData(W, H), r = (n: number) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); };
  const S: [number, RGB][] = [[0, [56, 40, 80]], [.45, [70, 50, 98]], [.70, [104, 82, 138]], [1, [208, 194, 226]]];
  for (let x = 0; x < W; x++) { const a = r(x >> 1), b = r((x >> 2) + 40), s = .86 + .22 * a; for (let y = 0; y < H; y++) { const t = y / (H - 1); let i = 0; while (i < S.length - 2 && t > S[i + 1]![0]) i++; const [t0, f0] = S[i]!, [t1, f1] = S[i + 1]!; let f = mix(f0, f1, (t - t0) / (t1 - t0));
    const mb = .335 + .03 * Math.sin(x * .39), glanz = .42 * clamp(1.6 - Math.abs(t - mb) / (.018 + .022 * a)) * (.55 + .45 * b); f = mix(f, [186, 142, 196], clamp(glanz)); const o = (y * W + x) * 4; for (let q = 0; q < 3; q++) B.data[o + q] = Math.min(255, f[q]! * s); B.data[o + 3] = 255; } }
  g.putImageData(B, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t;
}
/** Lange, schmale Strähnen in Bündeln, dazwischen einzelne feine Haare, die weiter abstehen. */
const LANG: [number, number, number, number][] = [-1, 1].flatMap(s => ([[60, .018, .40, .25], [66, .013, .50, .35], [74, .020, .34, .7], [84, .022, .52, .9], [92, .030, .62, 1.6], [101, .034, .70, 2.0], [110, .040, .78, 2.3], [120, .042, .84, 2.1], [131, .044, .88, 1.7], [143, .046, .90, 1.1], [156, .048, .92, .3], [169, .046, .90, .05], [97, .007, .56, 2.6], [115, .008, .66, 3.0], [127, .006, .52, 3.6], [148, .007, .80, 2.4]] as number[][]).map(([w, b, l, a], i): [number, number, number, number] => [s * (w! + (s > 0 ? 1 : 0)), b!, l! * (1 + s * .02 * (i % 3 - 1)), a!]));

export class Prinz3D extends Held3D {
  protected override tracht: Tracht = { jacke, hose: () => HOSE, haende, schultern: 1.2, kopf: .93, haar: { licht: 0xffffff, schatten: 0x6f5f96, lang: LANG, verlauf }, brauen: 0x1c1026, haut: 0x8d5a86,
    stoff: { aussen: 'vec3(.128,.120,.176)', aussenTief: 'vec3(.058,.052,.096)', innen: 'vec3(.30,.17,.235)', innenTief: 'vec3(.155,.080,.130)', naht: 'c', nahtInnen: 'c', laenge: 1.0, weit: 5.5, futter: 'c=mix(c,vec3(.74,.54,.26)*(.6+.4*d),smoothstep(.017,.012,abs(min(min(u.x,1.-u.x)*3.2,1.-u.y)-.018)));',
      // Eine feine Goldkante, darüber Ranken: Stiel als Welle, Blätter als Tropfen beiderseits, zu den vorderen Ecken dichter
      muster: `float ex=min(u.x,1.-u.x)*3.2,ey=1.-u.y,ek=min(ex,ey);vec3 gold=mix(vec3(.50,.33,.15),vec3(.85,.63,.30),d);float g=smoothstep(.017,.012,abs(ek-.018));
        float vorne=smoothstep(.34,.02,min(u.x,1.-u.x)),hoch=.10+.17*vorne,px=u.x*13.,st=.055+.035*sin(px*3.1)+.02*sin(px*7.3),y=ey-st;g=max(g,.9*smoothstep(.0075,.0035,abs(y)));
        for(int i=0;i<3;i++){float f=float(i),cx=px*1.55+f*.37,id=floor(cx),z=fract(sin(id*17.3+f*5.1)*437.5);vec2 q=vec2((fract(cx)-.5)/1.55*.42,ey-st-(.035+.05*f)*(.6+z)*(hoch/.17));float a=(z-.5)*2.4;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float bl=abs(q.x)*2.2+abs(q.y)*.85+q.y*.25;g=max(g,step(ey,hoch+.05)*step(z,.35+.6*vorne)*smoothstep(.019,.013,bl)*smoothstep(.004,.008,bl));}
        c=mix(c,gold,g);` } };
  protected override schmuck(kopf: T.Vector3): void {
    besatz(n => this.welt(n), this.scene, 0x15131d, 0xc08a3e, 0x241603, true); const an = (o: T.Object3D, n: string) => { this.scene.add(o); o.traverse(q => { q.frustumCulled = false; }); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    this.setzeKrone(krone(true), v([kopf.x, kopf.y + .178, kopf.z - .006]));
    const brust = this.welt('upperChest') ? 'upperChest' : 'chest', stoff = flach(0x252333, 0x100e18, '', .35), gold = flach(0xdfa850, 0x7a4c1e, '', .3), glut = new T.MeshBasicMaterial({ color: 0xffb648 }), kern = new T.MeshBasicMaterial({ color: 0xfff0c8 });
    // Hoher offener Kragen, nach außen gebogen
    const K = (e: number) => flaeche(40, 6, (u, w) => { const a = (-148 + 296 * u) * D, r = .074 + .022 * w * w + e, vorn = Math.max(0, -Math.cos(a)); return [Math.sin(a) * r * 1.12, 1.476 + (.062 - .010 * vorn) * w - .012 * vorn, -.012 - Math.cos(a) * r * (a ? 1 : 1)]; });
    const kragen = new T.Mesh(K(0), flach(0x272537, 0x110f1a, 'c=mix(vec3(.80,.58,.28)*(.6+.4*d),c,smoothstep(.035,.06,min(1.-u.y,min(u.x,1.-u.x)*3.)));', .3)); an(kragen, brust);
    // Sonnenbrosche mit glühendem Stein
    const B = new T.Group(), stern = new T.Shape(); for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2, r = i % 4 === 0 ? (i % 8 ? .024 : .040) : i % 2 ? .0135 : .012; stern[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r * 1.12); } const s = new T.Mesh(new T.ExtrudeGeometry(stern, { depth: .006, bevelEnabled: false }), gold); s.userData.ohneLinie = true;
    const raute = (r: number, z: number, m: T.Material) => { const o = new T.Mesh(new T.OctahedronGeometry(r), m); o.scale.set(.72, 1.15, .5); o.position.z = z; o.userData.ohneLinie = true; return o; }; B.add(s, raute(.0145, .007, glut), raute(.007, .013, kern)); B.position.set(0, 1.408, this.vorn(1.408) + .004); B.rotation.x = -.12; an(B, brust);
    // Schmaler Gürtel mit runder Schnalle
    const y0 = 1.148, guertel = new T.Mesh(flaeche(48, 3, (u, w) => { const a = u * Math.PI * 2; return [Math.sin(a) * .150, y0 - .016 + .032 * w, .004 + Math.cos(a) * .118]; }), flach(0x2b2632, 0x121018, 'c=mix(vec3(.62,.43,.20)*(.6+.4*d),c,smoothstep(.05,.09,min(u.y,1.-u.y)));', .3)), schnalle = new T.Mesh(new T.CylinderGeometry(.023, .025, .012, 20).rotateX(Math.PI / 2), gold), mitte = new T.Mesh(new T.TorusGeometry(.012, .003, 6, 16), stoff); schnalle.position.set(0, y0, .126); mitte.position.set(0, y0, .133); mitte.userData.ohneLinie = schnalle.userData.ohneLinie = true; an(guertel, 'spine'); an(schnalle, 'spine'); an(mitte, 'spine');
    this.haar.welle = .55;
  }
  /** Kühler Blick, auch in der Ruhe. */
  override setze(p: Pose, t: number): void { super.setze(p, t); this.vrm.expressionManager?.setValue('angry', Math.max(.4, p.wut)); }
}
