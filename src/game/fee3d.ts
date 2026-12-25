/** Die Dreizehnte Fee: auf demselben Grundkörper wie der Held (assets/held.glb), Aussehen nach dem Ganzkörperbild der Person:
 *  schöne, kalte Frau, langes silbernes Haar im lockeren Zopf über der Schulter, schlichtes schwarzes Seidenkleid mit Schleppe, leerer Teller auf dem Schoß.
 *  Sie sitzt den ganzen Kampf auf einem haushohen Stuhl voller Dornen. Erst besiegt steht sie auf (`steh`). Keine Flügel. */
import { Held3D } from './held3d.ts';
import { flach, flaeche } from './faenger3d.ts';
import { DREIZEHN_AUGEN } from './intro_fee.ts';
import type { Tracht } from './prinz.ts';
import { antlitz, taille } from './koerperform.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const zuf = (i: number, k = 0) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1;
/** Gestreckt gegen den Grundkörper. */
const BEIN = 1.12, RUMPF = 1.04;
/** Höhe des Podests, der Sitzfläche und der Lehne in Metern. */
const PODEST = .30, SITZ = .84, LEHNE = 2.72, KNICK = 1.35;
/** Hüfthöhe im Sitzen, gemessen am Boden. Im Stand rechnet `setze` sie aus dem Körper. */
const HUEFTE = SITZ + .12;

const P0: Pose = { x: 0, y: -26, h: [0, 0, 0], hr: [0, 0, 0], cr: [-4, -10, 4], kr: [-5, -16, 7], fr: [-.09, PODEST, .50], frr: [-4, 0, 0], fl: [.09, PODEST, .50], flr: [4, 0, 0], g: [-.50, 1.30, .40], az: -90, el: 0, ro: 0, l: [.50, 1.17, .34], lf: .7, sep: .33, er: [-.6, -.75, -.3], elb: [.85, -.4, -.4], faust: .30, wut: 0 };
/** Haltungen: sitzen, Teller abstellen, zusehen wie der Fluch fällt, getroffen, benommen, aufgestanden. */
export const DF_POSEN = {
  ruhe: P0,
  stell: { ...P0, cr: [2, -16, 5], kr: [8, -30, 4], g: [-.54, 1.36, .36], az: -90, el: 4, lf: 1, er: [-.5, -.8, -.3] },
  fluch: { ...P0, cr: [-3, 0, 0], kr: [-7, -14, 0], g: [-.30, 1.42, .34], az: -50, el: 60, lf: 1 },
  zuck: { ...P0, h: [.02, 0, -.03], cr: [-9, 8, 5], kr: [-12, 10, 8] },
  matt: { ...P0, cr: [16, 6, 5], kr: [30, 8, 12] },
  // Knospe: Die Hand liegt offen in der Luft, dann schließt sie sich, sonst rührt sich nichts
  offen: { ...P0, cr: [2, -20, 4], kr: [2, -30, -3], g: [-.58, 1.34, .40], az: -90, el: 0, faust: 0, er: [-.4, -.9, -.2] },
  zu: { ...P0, h: [0, 0, .03], cr: [10, -14, 6], kr: [16, -26, 8], g: [-.50, 1.44, .40], az: -90, el: 40, faust: 1, er: [-.6, -.8, -.2] },
  zieht: { ...P0, h: [0, 0, -.03], cr: [-7, 12, -5], kr: [-9, -26, -8], g: [-.24, 1.36, .30], az: -60, el: 60, faust: 1, er: [-.95, -.2, -.2] },
  // Teller: Sie hebt ihn hoch vor sich, sieht ihn an und kippt ihn aus
  heb: { ...P0, cr: [-5, -14, 0], kr: [-13, -20, -4], g: [-.42, 1.72, .34], az: -90, el: 6, er: [-.9, -.3, -.2] },
  kipp: { ...P0, h: [0, 0, .05], cr: [9, -20, 9], kr: [10, -34, 10], g: [-.60, 1.50, .42], az: -90, el: -66, er: [-.5, .5, -.4] },
  schaut: { ...P0, h: [0, 0, -.02], cr: [-7, 4, -4], kr: [-10, -30, -9], g: [-.52, 1.22, .36], az: -90, el: -80, l: [.13, 1.42, .20], er: [-.6, -.7, -.2] },
  // Ruhe: Sie hält sich den blanken Teller wie einen Spiegel vor
  spiegelt: { ...P0, cr: [-2, -6, 0], kr: [2, -14, 9], g: [-.24, 1.48, .44], az: -60, el: 78, l: [.10, 1.50, .20], er: [-.9, -.5, -.1] },
  // Getroffen: Der Kopf fliegt zur Seite, dann sieht sie langsam zurück, die Hand in der Lehne
  treffA: { ...P0, h: [.06, .02, -.08], hr: [0, 8, 6], cr: [-20, 24, 16], kr: [-24, 40, 26], g: [-.34, 1.40, .16], az: -40, el: 50, l: [.46, 1.16, .30], er: [-.9, .1, -.3], faust: 0 },
  treffB: { ...P0, h: [.03, 0, .02], cr: [16, 10, 10], kr: [22, -8, 16], g: [-.30, 1.10, .34], az: 60, el: -10, l: [.50, 1.17, .34], faust: .9 },
  // Ende: Sie stützt sich hoch, steht mit gesenktem Kopf, dann hebt sie ihn ein letztes Mal
  stuetzt: { ...P0, h: [0, .06, .10], cr: [26, 0, 0], kr: [20, -6, 0], g: [-.50, 1.18, .40], az: -60, el: 0, l: [.50, 1.17, .36], er: [-.8, .4, -.5], elb: [.8, .4, -.5], faust: .9 },
  gesenkt: { ...P0, cr: [8, 0, 0], kr: [30, -4, 0], fr: [-.07, PODEST, .62], fl: [.07, PODEST, .62], g: [-.24, 1.10, .80], l: [.24, 1.10, .80], az: -90, el: -80, faust: .1 },
  erhoben: { ...P0, h: [0, .02, 0], cr: [-10, 0, 0], kr: [-22, -6, 0], fr: [-.07, PODEST, .62], fl: [.07, PODEST, .62], g: [-.50, 1.36, .84], l: [.50, 1.36, .80], az: -90, el: 20, er: [-.4, -.9, -.2], elb: [.4, -.9, -.2], faust: 0 },
  steht: { ...P0, kr: [2, -8, 0], fr: [-.07, PODEST, .62], fl: [.07, PODEST, .62], g: [-.165, 1.36, .84], l: [.200, 1.405, .735] },
} satisfies Record<string, Pose>;

type RGB = [number, number, number];
const SEIDE: RGB = [24, 25, 33], FALTE: RGB = [12, 12, 18], HAUT: RGB = [232, 220, 218], HOHL: RGB = [190, 166, 172], LIPPE: RGB = [150, 106, 110], F: [number, number] = [0x1c1e29, 0x090a10], SILBER: [number, number] = [0xd6d3e2, 0x7f7a96];
/** Seidenfalten laufen flach unter der Brust zusammen, sonst ist das Kleid schlicht. */
const kleid = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y; return p.z > 0 && x < .13 && (Math.abs(y - (1.262 + .16 * x)) < .002 || Math.abs(y - (1.20 - .10 * x)) < .0018 && x > .035) ? FALTE : SEIDE; };
/** Mittelscheitel. Rechts fällt es offen, links läuft alles zum Zopf. */
const HAAR = { licht: 0xdad7e6, schatten: 0x8782a0, kurz: [1, -1].flatMap(s => [
  [.026, [0, 84, 1.06], [s * 10, 66, 1.17], [s * 20, 48, 1.22], [s * 36, 28, 1.25], [s * 50, 4, 1.25], [s * 58, -22, 1.22]], [.030, [180, 76, 1.05], [s * 20, 80, 1.09], [s * 40, 58, 1.16], [s * 54, 30, 1.22], [s * 62, 0, 1.24], [s * 66, -30, 1.23]],
  [.034, [180, 72, 1.05], [s * 62, 80, 1.09], [s * 72, 56, 1.16], [s * 80, 24, 1.23], [s * 82, -10, 1.26], [s * 82, -42, 1.32]], [.036, [180, 72, 1.05], [s * 104, 74, 1.09], [s * 100, 52, 1.16], [s * 104, 20, 1.23], [s * 106, -14, 1.30], [s * 104, -44, 1.42]],
  [.038, [0, 80, 1.05], [s * 130, 74, 1.10], [s * 130, 48, 1.17], [s * 132, 10, 1.26], [s * 132, -26, 1.40]], [.040, [0, 78, 1.05], [s * 164, 74, 1.10], [s * 164, 46, 1.17], [s * 164, 6, 1.26], [s * 164, -30, 1.40]],
  [.012, [180, 82, 1.06], [s * 2, 78, 1.12], [s * 9, 56, 1.20], [s * 20, 34, 1.25], [s * 30, 8, 1.26], [s * 34, -18, 1.24]],
] as [number, ...V[]][]) as [number, ...V[]][],
  lang: [[-52, .026, .52, .4], [-62, .034, .62, .3], [-76, .038, .70, .3], [-92, .044, .78, .4], [-110, .050, .84, .4], [-128, .056, .86, .3], [-150, .060, .86, .2], [-172, .058, .84, .1], [-44, .006, .50, 1.6]] as [number, number, number, number][] };

/** Der Zopf: drei Strähnen, die sich vorn über der Schulter kreuzen, unten ein Band und ein lockeres Ende. Weg in Metern vom Halsansatz aus. */
function zopf(): T.Group {
  const G = new T.Group(), M = flach(...SILBER, 'float s=abs(fract(u.x*7.)-.5);c*=mix(.80,1.,smoothstep(.03,.12,s));', .30), w = new T.CatmullRomCurve3(([[.055, .115, .000], [.098, .055, .065], [.108, -.03, .118], [.100, -.13, .138], [.092, -.24, .140], [.088, -.34, .138]] as V[]).map(v)), n = 11;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const q = (i + (s > 0 ? .5 : 0)) / n, P = w.getPoint(q), t = w.getTangent(q), k = 1 - .30 * q + .10 * Math.sin(q * 3), o = new T.Mesh(new T.SphereGeometry(1, 16, 12), M); o.scale.set(.0235 * k, .040 * k, .023 * k);
    o.position.copy(P).add(v([s * .0165 * k, 0, .004])); o.quaternion.setFromUnitVectors(v([0, -1, 0]), t.clone().normalize()).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, s * .66))); G.add(o);
  }
  const e = w.getPoint(1); const b = new T.Mesh(new T.CylinderGeometry(.021, .021, .018, 14), flach(0x1a1a22, 0x08080c)); b.position.copy(e).add(v([0, -.008, 0])); G.add(b);
  G.add(new T.Mesh(flaeche(20, 12, (a, q) => { const r = (.016 + .030 * Math.sin(Math.PI * Math.min(1, q * .9 + .08))) * (1 - .75 * glatt(.6, 1, q)); return [e.x - .012 * q + Math.sin(a * TAU) * r, e.y - .012 - .155 * q, e.z + Math.cos(a * TAU) * r * .7]; }), M)); return G;
}
/** Leerer weißer Teller, Drehpunkt an der rechten Hand, y zeigt zur anderen Hand. */
export function teller(): T.Group {
  const g = new T.Group(), P = ([[0, .004], [.095, .004], [.108, .012], [.158, .024], [.165, .021], [.155, .014], [.10, -.004], [0, -.006]] as [number, number][]).map(([x, y]) => new T.Vector2(x, y)), m = new T.Mesh(new T.LatheGeometry(P, 48), flach(0xe9e2dc, 0xa79a9c, '', .30)); m.rotation.z = Math.PI / 2; m.position.y = .165; g.add(m); return g;
}
const HOLZ: [number, number] = [0x170e0e, 0x0a0607], KANTE: [number, number] = [0x251612, 0x100808], POLSTER: [number, number] = [0x150b0c, 0x0a0506];
/** Dornenranke durch die Punkte, Knospen an den genannten Stellen glimmen an der Spitze. */
function dornen(P: V[], dick: number, seed: number, knospen: number[] = []): T.Group {
  const G = new T.Group(), k = new T.CatmullRomCurve3(P.map(v)), M = flach(0x57492a, 0x231c12, '', .42), L = k.getLength(), n = Math.round(L / .085), Z = v([0, 1, 0]);
  G.add(new T.Mesh(flaeche(8, Math.round(L * 40), (u, q) => { const O = k.getPointAt(q), t = k.getTangentAt(q), a = t.clone().cross(v([.31, .2, .93])).normalize(), b = t.clone().cross(a), r = dick * (1 - .55 * q) * (1 + .12 * Math.sin(q * L * 60)), w = u * TAU; return [O.x + (a.x * Math.cos(w) + b.x * Math.sin(w)) * r, O.y + (a.y * Math.cos(w) + b.y * Math.sin(w)) * r, O.z + (a.z * Math.cos(w) + b.z * Math.sin(w)) * r]; }), M));
  for (let i = 1; i < n; i++) { const q = i / n, O = k.getPointAt(q), t = k.getTangentAt(q), a = t.clone().cross(v([.31, .2, .93])).normalize().applyAxisAngle(t, zuf(i, seed) * TAU), l = dick * (2.2 + 1.6 * zuf(i, seed + 1)) * (1 - .4 * q), d = a.clone().addScaledVector(t, .45).normalize(), c = new T.Mesh(new T.ConeGeometry(dick * .42, l, 6), M); c.position.copy(O).addScaledVector(d, dick * .6 + l / 2); c.quaternion.setFromUnitVectors(Z, d); G.add(c); }
  for (const q of knospen) { const O = k.getPointAt(q), t = k.getTangentAt(q), d = v([.2 * Math.sin(seed + q * 9), 1, .35]).normalize().lerp(t, q > .95 ? .5 : 0).normalize(), g = new T.Group(), s = dick * 3.6; g.add(new T.Mesh(flaeche(18, 12, (u, w) => { const a = u * TAU, r = .52 * Math.sin(Math.PI * Math.min(1, .10 + .86 * w)) ** .8 * (1 - .30 * w) * (1 + .10 * Math.sin(a * 3 + w * 4)); return [Math.cos(a) * r * s, w * 1.75 * s, Math.sin(a) * r * s]; }), flach(0x7a2618, 0x2c0c0d, 'c=mix(c,vec3(1.,.46,.14),smoothstep(.62,1.,u.y)*.85);c*=mix(.6,1.,smoothstep(.02,.10,abs(fract(u.x*3.+u.y*.9)-.5)));'))); g.position.copy(O); g.quaternion.setFromUnitVectors(Z, d); G.add(g); }
  return G;
}
/** Der Stuhl: geschnitztes dunkles Holz, gepolsterte Lehne, zwei hohe Pfosten, Armlehnen mit Schnecken, zwei Stufen davor. Schaut nach +z. */
function stuhl(): T.Group {
  const G = new T.Group(), quader = (x: number, y: number, z: number, b: number, h: number, t: number, F_ = HOLZ, zu = '') => { const m = new T.Mesh(new T.BoxGeometry(b, h, t), flach(...F_, zu)); m.position.set(x, y, z); G.add(m); return m; }, schnitz = 'float r=min(min(u.x,1.-u.x)*1.,min(u.y,1.-u.y)*3.);c*=mix(.45,1.,smoothstep(.012,.03,abs(r-.14)));float q=abs(sin(u.y*26.)*.30+(u.x-.5));c=mix(c*1.35,c,smoothstep(.02,.07,q)*step(.14,r)+step(r,.14));';
  const form = (P: [number, number][], tief: number, z: number, F_: [number, number], zu = '') => { const s = new T.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: tief, bevelEnabled: true, bevelSize: .012, bevelThickness: .014, bevelSegments: 1 }), flach(...F_, zu)); m.position.z = z; G.add(m); };
  const stein: [number, number] = [0x2b2426, 0x120e11]; quader(0, .075, .32, 2.05, .15, 1.75, stein); quader(0, .225, .20, 1.62, .15, 1.45, stein);
  quader(0, PODEST + .20, -.02, 1.02, .40, .74, HOLZ, schnitz); quader(0, SITZ - .06, .03, 1.0, .13, .76, POLSTER);
  // Lehne: Rahmen, Polster mit Rauten und Knöpfen, darüber die geschnitzte Krone
  const bogen = (b: number, h: number, u: number, n = 22): [number, number][] => [[-b, u], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * b, h + Math.sin(a) * b * .62] as [number, number]; }), [b, u]];
  form(bogen(.54, LEHNE - .62, SITZ - .1), .10, -.50, HOLZ, 'c*=.9;'); form(bogen(.42, LEHNE - .66, SITZ), .03, -.385, POLSTER, 'vec2 r=vec2(u.x+u.y*.72,u.x-u.y*.72)*4.4;vec2 f=abs(fract(r)-.5);float e=min(.5-f.x,.5-f.y);c*=mix(.42,1.,smoothstep(.02,.10,e));c=mix(vec3(.09,.05,.05),c,smoothstep(.06,.09,length(vec2(.5)-f)));');
  const krone: [number, number][] = []; const o = LEHNE - .62, n = 60; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), z = .115 + .055 * Math.abs(Math.sin(a * 7)) + .30 * Math.exp(-(((a - Math.PI / 2) / .30) ** 2)) + .10 * Math.exp(-((Math.abs(a - Math.PI / 2) - .62) ** 2) / .008); krone.push([Math.cos(a) * (.54 + z * .5), o + Math.sin(a) * (.335 + z)]); } for (let i = n; i >= 0; i--) { const a = Math.PI * (1 - i / n); krone.push([Math.cos(a) * .47, o + Math.sin(a) * .30]); } form(krone, .09, -.45, KANTE, 'float w=atan(u.y-2.1,u.x),l=length(u-vec2(0.,2.1));c*=mix(.5,1.,smoothstep(.10,.32,abs(sin(w*16.+sin(l*30.)*1.2))));c*=mix(.6,1.,smoothstep(.006,.014,abs(l-.50)));');
  for (const s of [-1, 1]) {
    quader(s * .60, LEHNE * .5 + .02, -.42, .15, LEHNE - .30, .16, HOLZ, schnitz); quader(s * .60, LEHNE - .11, -.42, .21, .07, .22, KANTE); quader(s * .60, PODEST + .92, -.42, .20, .05, .21, KANTE); quader(s * .60, LEHNE - .52, -.42, .19, .04, .20, KANTE);
    const f = new T.Mesh(new T.LatheGeometry(([[0, 0], [.05, .0], [.035, .03], [.075, .09], [.07, .14], [.03, .22], [0, .29]] as [number, number][]).map(([x, y]) => new T.Vector2(x, y)), 18), flach(...KANTE)); f.position.set(s * .60, LEHNE - .075, -.42); G.add(f);
    // Armlehnen mit eingerollten Enden
    quader(s * .60, PODEST + .40, .02, .17, .80, .80, HOLZ, schnitz); quader(s * .60, PODEST + .84, .0, .21, .10, .86, KANTE); quader(s * .60, PODEST + .05, .06, .23, .10, .92, KANTE);
    const r = new T.Mesh(new T.CylinderGeometry(.105, .105, .22, 24), flach(...KANTE, 'float w=length(u-.5)*2.;c*=mix(.5,1.,smoothstep(.12,.3,abs(sin(w*8.+atan(u.y-.5,u.x-.5)*.5))));')); r.rotation.z = Math.PI / 2; r.position.set(s * .60, PODEST + .86, .43); G.add(r);
  }
  // Dornen: an den Pfosten hinauf, über die Krone, um die Armlehnen und über die Stufen
  const A = (s: number, y0: number, y1: number, um: number, ph: number, r = .115): V[] => Array.from({ length: Math.round(um * 5) + 1 }, (_, i) => { const q = i / Math.round(um * 5), a = q * um * TAU + ph; return [s * .60 + Math.sin(a) * r, y0 + (y1 - y0) * q, -.42 + Math.cos(a) * (r + .01)]; });
  G.add(dornen([[-1.05, .0, .75], [-.88, .20, .45], [-.76, .5, .1], ...A(-1, 1.0, 2.45, 3, .6)], .021, 1, [.42, .74, .997]), dornen([[.95, .16, .85], [.84, .30, .55], [.75, .6, .1], ...A(1, 1.1, 2.55, 3.4, 2.4)], .023, 2, [.36, .58, .83, .997]), dornen([...A(-1, 1.9, 2.4, 1, 3, .10), [-.42, 2.50, -.33], [-.22, 2.64, -.32], [.02, 2.70, -.32], [.20, 2.60, -.31]], .015, 3, [.997]), dornen([[.55, 2.2, -.32], [.42, 2.38, -.31], [.30, 2.2, -.33], [.37, 1.95, -.335], [.30, 1.75, -.33]], .012, 4, [.997]), dornen([[-.52, 1.3, -.34], [-.36, 1.55, -.34], [-.40, 1.85, -.345], [-.27, 2.1, -.34]], .012, 5, [.997]));
  G.add(dornen([[-.95, .02, 1.0], [-.78, .30, .80], [-.70, .62, .50], [-.76, 1.02, .34], [-.60, 1.30, .22], [-.47, 1.10, .08], [-.52, .8, .1]], .019, 6, [.55]), dornen([[1.0, .02, 1.05], [.80, .34, .78], [.71, .75, .47], [.52, 1.05, .40], [.62, 1.31, .20], [.76, 1.0, .05]], .019, 7, [.62]), dornen([[-1.02, .02, 1.12], [-.6, .20, 1.16], [-.3, .05, 1.32], [.2, .06, 1.44]], .016, 8, [.997]));
  // Die Lehne ist gedrungen, damit nicht der Stuhl, sondern sie den Platz füllt
  G.updateMatrixWorld(true); const alle: T.Mesh[] = []; G.traverse(o => { if ((o as T.Mesh).isMesh) alle.push(o as T.Mesh); });
  const flachgelegt = alle.map(o => { const m = new T.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material), P = m.geometry.getAttribute('position'); m.userData = o.userData; for (let i = 0; i < P.count; i++) if (P.getY(i) > KNICK) P.setY(i, KNICK + (P.getY(i) - KNICK) * .68); return m; }); G.clear(); G.add(...flachgelegt);
  return G;
}

export type FeeMiene = 'ruhig' | 'kalt' | 'schmerz';
const MIENE: Record<FeeMiene, Record<string, number>> = { ruhig: { blink: .14 }, kalt: { angry: .30, blink: .20 }, schmerz: { sad: .55, angry: .2, blink: .45 } };
/** Mittellinie des Rocks im Sitzen und im Stehen: Höhe, Tiefe, halbe Breite, wie weit die Seiten herabfallen. */
type Q = [number, number, number, number];
const SITZT: Q[] = [[1.14, -.015, .125, .10], [1.05, .13, .175, .13], [1.045, .32, .215, .17], [1.00, .53, .225, .20], [.84, .625, .235, .20], [.62, .69, .27, .17], [.40, .80, .40, .10], [.315, 1.0, .56, .035], [.19, 1.10, .66, .03], [.16, 1.20, .74, .025], [.03, 1.30, .84, .02], [.015, 1.62, 1.02, .01]];
const STEHT: Q[] = [[1.42, .70, .125, .14], [1.32, .72, .165, .17], [1.20, .735, .185, .19], [1.02, .745, .20, .20], [.84, .755, .215, .20], [.62, .775, .25, .19], [.40, .84, .38, .10], [.315, 1.0, .56, .035], [.19, 1.10, .66, .03], [.16, 1.20, .74, .025], [.03, 1.30, .84, .02], [.015, 1.62, 1.02, .01]];

export class Fee3D extends Held3D {
  protected override tracht: Tracht = { jacke: kleid, hose: () => SEIDE, haende: p => p.y > 1.52 && Math.abs(p.x) < .09 || Math.abs(p.x) > .60 ? HAUT : SEIDE, haar: HAAR, iris: DREIZEHN_AUGEN, augweiss: 0xd8c6bc, haut: 0xb08a90, brauen: 0x8f8a9c, kante: [.95, .34, .07] };
  miene: FeeMiene = 'ruhig'; /** 0 sitzt, 1 steht. */ steh = 0; /** Teller in der Hand. */ hat = true;
  private lid = 0; private rock!: T.Mesh; private gestellt = -1;
  override nimm(): void { this.axt.clear(); this.axt.add(teller()); }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) this.scene.remove(m); }
  protected override schmuck(k: T.Vector3): void {
    antlitz(this.vrm, k, this.tracht.haende, HAUT, HOHL, LIPPE, -2); taille(this.vrm);
    const w = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), fest = (o: T.Object3D, n: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    const h = this.bone('hips')!, mehr = (w('hips').y - .095) * (BEIN - 1), streck = (n: string, f: number) => { for (const b of [this.welt(n), this.bone(n)]) b?.position.multiplyScalar(f); };
    for (const s of ['left', 'right']) { streck(s + 'UpperArm', .90); streck(s + 'LowerLeg', BEIN); streck(s + 'Foot', BEIN); }
    for (const n of ['spine', 'chest', 'upperChest', 'neck']) streck(n, RUMPF); h.position.y += mehr; this.welt('hips').position.y += mehr; this.scene.updateMatrixWorld(true);
    const brust = this.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', N = w('neck');
    // Hoher Kragen mit schmaler Rüsche
    fest(new T.Mesh(flaeche(64, 6, (u, q) => { const a = u * TAU, r = .050 + .022 * (1 - q) ** 2 + .006 * glatt(.8, 1, q) * (1 + Math.sin(a * 17)); return [N.x + Math.sin(a) * r, N.y - .020 + .098 * q + .005 * glatt(.8, 1, q) * Math.sin(a * 17), N.z + .012 + Math.cos(a) * r * 1.02 + .006 * q]; }), flach(...F)), 'neck');
    const Z = zopf(); Z.position.set(N.x, N.y, N.z); fest(Z, brust);
    // Weite Ärmel, die am Handgelenk aufgehen und nach unten fallen
    for (const s of ['left', 'right'] as const) { const A = w(s + 'LowerArm'), E = w(s + 'Hand'), z = Math.sign(E.x - A.x), l = Math.abs(E.x - A.x); fest(new T.Mesh(flaeche(32, 14, (u, q) => { const a = u * TAU, r = .046 + .052 * glatt(.15, 1, q), t = Math.max(0, -Math.cos(a)); return [A.x + z * (-.02 + (l + .012) * q), A.y + Math.cos(a) * r - .055 * t * glatt(.4, 1, q), A.z + Math.sin(a) * r * .82]; }), flach(...F)), s + 'LowerArm'); }
    this.rock = new T.Mesh(this.seide(0), flach(...F, 'float x=u.x-.5,w=abs(fract(x*(8.-3.*u.y)+.5*sin(u.y*5.+x*9.)+.3*sin(x*37.))-.5);c+=vec3(.022,.024,.038)*smoothstep(.36,.49,w)*smoothstep(.12,.5,u.y)*(.4+.6*sin(x*23.+u.y*4.)*sin(x*23.+u.y*4.));', .46)); const S = stuhl(); for (const o of [this.rock, S]) { o.traverse(q => { q.frustumCulled = false; }); this.root.add(o); }
    this.haar.welle = .25; this.haar.rock = .15;
  }
  /** Rock und Schleppe: ein Tuch über Schoß und Knien, das über die Stufen fällt. */
  private seide(k: number): T.BufferGeometry {
    const M = SITZT.map((a, i) => a.map((x, j) => x + (STEHT[i]![j]! - x) * k) as Q), C = new T.CatmullRomCurve3(M.map(q => v([0, q[0], q[1]]))), n = M.length - 1, breit = new T.CatmullRomCurve3(M.map((q, i) => v([q[2], q[3], i / n]))), knie = 1 - k;
    return flaeche(110, 66, (u, q) => {
      const O = C.getPoint(q), t = C.getTangent(q), B = breit.getPoint(q), a = (u - .5) * 2 * 1.95, s = Math.sin(Math.min(1.57, Math.abs(a))) * Math.sign(a), N = v([0, t.z, -t.y]).normalize(), unten = glatt(.45, .8, q), rand = Math.max(0, Math.abs(a) - 1.57), f = (Math.sin(a * 7.5 + .8 * Math.sin(q * 5)) * .6 + Math.sin(a * 13 + 2 + q * 3) * .4) * (.006 + .030 * unten * (1 - .55 * glatt(.8, 1, q)));
      const beule = knie * .040 * glatt(.05, .30, q) * (1 - glatt(.30, .55, q)) * (Math.exp(-(((s * B.x - .10) / .06) ** 2)) + Math.exp(-(((s * B.x + .10) / .06) ** 2)) - .8), d = -B.y * (1 - Math.cos(Math.min(1.57, Math.abs(a)))) - rand * .18 * (1 - unten) + f + beule, zack = q > .98 ? .03 * Math.sin(a * 9) : 0;
      return [s * B.x * (1 + .05 * Math.sin(q * 11 + a) * unten), Math.max(.008, O.y + N.y * d), O.z + N.z * d + zack - .10 * unten * s * s]; });
  }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind * .10); }
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { this.lid = a[7]; return super.male(...a); }
  override setze(p: Pose, t: number): void {
    const h = this.bone('hips')!, k = this.steh; this.stand ??= h.position.y; const y = (HUEFTE - this.stand) * (1 - k) + (PODEST - .01) * k, z = -.05 + .72 * k;
    super.setze({ ...p, h: [p.h[0], p.h[1] + y, p.h[2] + z] }, t); this.axt.visible = this.hat;
    if (Math.abs(k - this.gestellt) > .004) { this.gestellt = k; this.rock.geometry.dispose(); this.rock.geometry = this.seide(k); }
    const e = this.vrm.expressionManager, M = MIENE[this.miene]; for (const n of ['relaxed', 'angry', 'sad']) e?.setValue(n, M[n] ?? 0); e?.setValue('blink', Math.max(this.lid, M.blink ?? 0));
  }
  private stand?: number;
}
