/** Figur des Lahmen Wolfs im Kampf: das Seitenbild des Auftraggebers als bewegliche Figur. Der Körper ist ein Netz über dem Bild (`altwolf.json`, gebaut mit `tools/art/altwolf/bauen.py`),
 *  das an Knochen hängt; Pfoten stehen auf Zielpunkten, die Beine rechnen sich daraus. Kopf, Maul, Wunde und lose Fäden liegen darüber. Alle Orte in Bildpunkten des Seitenbilds. */
import N from './altwolf.json' with { type: 'json' };
import { BILD } from './assets.ts';
import { ladeBild } from './intro.ts';
type P = [number, number]; type Knochen = keyof typeof N.knochen; type Bein = 'vn' | 'vf' | 'hn' | 'hf';
/** Fußpunkt im Seitenbild und Verkleinerung auf Kampfgröße. */ const FUSS: P = [400, 604], KLEIN = .60;
const BEINE: Bein[] = ['vn', 'vf', 'hn', 'hf'], GRAD = Math.PI / 180, NAMEN = Object.keys(N.knochen) as Knochen[];
const drehe = (p: P, m: P, w: number): P => { const c = Math.cos(w), s = Math.sin(w), x = p[0] - m[0], y = p[1] - m[1]; return [m[0] + x * c - y * s, m[1] + x * s + y * c]; };
const mix = (a: number, b: number, k: number): number => a + (b - a) * k, stufe = (a: number, b: number, x: number): number => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Haltung: Verschiebung von Schulter und Hüfte, Kopf (Grad, plus hebt die Schnauze) samt Versatz, Maul 0..1, je Pfote Versatz und Winkel, Rute in Grad. */
export interface Wolfshaltung { v: P; h: P; kopf: number; k: P; maul: number; f: Record<Bein, [number, number, number]>; rute: number; /** 1: Kopf sieht nach links zum Helden, -1: nach hinten zur eigenen Flanke. */ blick: number }
/** Ruhe: der verbundene Vorderlauf steht nur auf den Zehen. */
const RUHE = (): Wolfshaltung => ({ v: [0, 4], h: [0, 0], kopf: 0, k: [0, 6], maul: 0, f: { vn: [10, -13, -16], vf: [0, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] }, rute: 0, blick: 1 });
function misch(a: Wolfshaltung, b: Wolfshaltung, k: number): Wolfshaltung {
  if (k <= 0) return a; if (k >= 1) return b; const p = (x: P, y: P): P => [mix(x[0], y[0], k), mix(x[1], y[1], k)];
  return { v: p(a.v, b.v), h: p(a.h, b.h), kopf: mix(a.kopf, b.kopf, k), k: p(a.k, b.k), maul: mix(a.maul, b.maul, k), rute: mix(a.rute, b.rute, k), blick: mix(a.blick, b.blick, k), f: Object.fromEntries(BEINE.map(n => [n, a.f[n].map((x, i) => mix(x, b.f[n][i]!, k))])) as Wolfshaltung['f'] };
}
const LAUERT: Partial<Wolfshaltung> = { v: [26, 44], h: [10, 14], kopf: 10, k: [16, 34], maul: .15, rute: -14, f: { vn: [16, 0, 0], vf: [6, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } };
const SPRUNG: Partial<Wolfshaltung> = { v: [-34, -34], h: [-6, 6], kopf: 34, k: [-22, -8], maul: 1, rute: 26, f: { vn: [-60, -74, 24], vf: [-78, -96, 30], hn: [40, -6, -34], hf: [48, -10, -34] } };
const ZU: Partial<Wolfshaltung> = { v: [-30, 4], h: [-14, 6], kopf: 16, k: [-34, 12], maul: .06, rute: 12, f: { vn: [-34, -20, 8], vf: [-46, -8, 6], hn: [10, 0, -12], hf: [16, 0, -12] } };
/** Er kommt auf dem kranken Lauf auf und knickt ein. */ const KNICKT: Partial<Wolfshaltung> = { v: [-4, 52], h: [4, 2], kopf: -8, k: [-6, 26], maul: .1, rute: -6, f: { vn: [22, 0, -6], vf: [-14, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } };
const ZUCKT: Partial<Wolfshaltung> = { v: [18, 10], h: [12, 18], kopf: 30, k: [20, -4], maul: .45, rute: -20 };
const HEULT: Partial<Wolfshaltung> = { v: [10, -10], h: [6, 26], kopf: 74, k: [6, -22], maul: .85, rute: -24, f: { vn: [0, 0, 0], vf: [-8, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } };
const LECKT: Partial<Wolfshaltung> = { v: [6, 26], h: [-6, 6], kopf: 26, k: [70, -36], maul: .3, rute: 8, blick: -1, f: { vn: [16, -10, -16], vf: [-4, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } };
const LIEGT: Partial<Wolfshaltung> = { v: [-34, 206], h: [16, 208], kopf: 26, k: [-46, -34], maul: .4, rute: -30, f: { vn: [-70, -8, 60], vf: [-96, -4, 60], hn: [-60, -8, 50], hf: [-80, -4, 50] } };
/** Haltungen für den Kampf, dort stehen sie als einzelne Bilder still (`chef/wolf.ts`). Pfoten auf dem Boden bleiben bei 0, `vn` ist der kranke Lauf. */
export const WP = {
  /** Tief am Boden, das Gewicht hinten, alles gespannt. */ geduckt: { v: [44, 66], h: [26, 40], kopf: 16, k: [22, 40], maul: .2, rute: -30, f: { vn: [30, -10, -14], vf: [-6, 0, 0], hn: [6, 0, 0], hf: [-10, 0, 0] } },
  /** Stößt sich mit den Hinterläufen ab. */ stoesst: { v: [-30, -56], h: [-34, 6], kopf: 26, k: [-20, -14], maul: .4, rute: 20, f: { vn: [-20, -110, 34], vf: [-46, -126, 40], hn: [34, 0, -30], hf: [46, 0, -30] } },
  /** Lang gestreckt in der Luft. */ fliegt: { v: [-46, -26], h: [6, -18], kopf: 24, k: [-44, -14], maul: .85, rute: 34, f: { vn: [-96, -118, 44], vf: [-132, -150, 58], hn: [92, -52, -64], hf: [112, -66, -64] } },
  /** Über dem Opfer, die gesunde Pranke erhoben. */ holtAus: { v: [-10, -52], h: [4, 14], kopf: 34, k: [-16, -30], maul: 1, rute: 26, f: { vn: [14, -96, -30], vf: [-120, -232, 78], hn: [16, 0, -8], hf: [26, 0, -8] } },
  /** Die Pranke ist durch und steckt im Boden. */ pranke: { v: [-40, 56], h: [-20, -10], kopf: -4, k: [-48, 34], maul: .75, rute: 30, f: { vn: [26, -66, -30], vf: [-104, 2, -8], hn: [8, 0, -6], hf: [18, 0, -6] } },
  /** Kommt auf dem kranken Lauf auf und knickt ein. */ knickt: { v: [2, 84], h: [6, 2], kopf: -16, k: [-10, 40], maul: .15, rute: -16, f: { vn: [26, 0, -10], vf: [-28, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  /** Flach und lang, schleicht heran. */ schleicht: { v: [-18, 52], h: [2, 34], kopf: 12, k: [-40, 34], maul: .1, rute: -8, f: { vn: [-20, -44, 20], vf: [26, 0, -8], hn: [-26, 0, 0], hf: [40, -10, -30] } },
  schleicht2: { v: [-16, 66], h: [4, 30], kopf: 4, k: [-38, 46], maul: .25, rute: -14, f: { vn: [20, 0, -8], vf: [-54, -26, 20], hn: [40, -10, -30], hf: [-22, 0, 0] } },
  /** Maul weit auf, der Kopf schießt vor. */ schnappt: { v: [-52, 24], h: [-26, 14], kopf: 40, k: [-62, -6], maul: 1.1, rute: 22, f: { vn: [-10, -30, 10], vf: [-34, 0, 0], hn: [20, 0, -14], hf: [30, 0, -14] } },
  /** Hat gepackt: Kiefer zu, stemmt sich dagegen. */ packt: { v: [-34, 30], h: [-6, 22], kopf: 8, k: [-52, 10], maul: .2, rute: 6, f: { vn: [0, -12, -8], vf: [-46, 0, 0], hn: [14, 0, 0], hf: [28, 0, 0] } },
  schuettelt: { v: [-10, 2], h: [4, 26], kopf: 44, k: [-22, -34], maul: .24, rute: -34, blick: .72, f: { vn: [0, -12, -8], vf: [-46, 0, 0], hn: [14, 0, 0], hf: [28, 0, 0] } },
  schuettelt2: { v: [-46, 60], h: [-4, 14], kopf: -30, k: [-58, 44], maul: .2, rute: 38, f: { vn: [0, -12, -8], vf: [-46, 0, 0], hn: [14, 0, 0], hf: [28, 0, 0] } },
  /** Reißt sich los, Kopf hoch. */ reisst: { v: [26, -8], h: [22, 30], kopf: 60, k: [20, -44], maul: .7, rute: -24, f: { vn: [10, -50, -16], vf: [-30, 0, 0], hn: [10, 0, 0], hf: [14, 0, 0] } },
  /** Hüpft auf drei Beinen zurück. */ hoppelt: { v: [16, 12], h: [10, -8], kopf: 14, k: [10, 0], maul: .15, rute: 14, f: { vn: [16, -58, -30], vf: [30, -24, -20], hn: [-26, -20, 10], hf: [-16, -30, 10] } },
  /** Getroffen: Kopf herumgerissen, dann sackt er auf den kranken Lauf. */ treffA: { v: [40, 8], h: [22, 16], kopf: 52, k: [42, -24], maul: .75, rute: -38, blick: .7, f: { vn: [40, -60, -34], vf: [-6, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  treffB: { v: [26, 70], h: [12, 10], kopf: -14, k: [16, 40], maul: .35, rute: -22, f: { vn: [30, 0, -16], vf: [-16, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  /** Schont den Lauf: hebt ihn an und sieht hin. */ schont: { v: [6, 4], h: [0, 4], kopf: -26, k: [22, 44], maul: 0, rute: -10, f: { vn: [-26, -74, -40], vf: [4, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  schont2: { v: [6, 8], h: [0, 4], kopf: -30, k: [26, 52], maul: 0, rute: -10, f: { vn: [-12, -56, -62], vf: [4, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  /** Scharrt mit der gesunden Pranke. */ scharrt: { v: [2, 40], h: [4, -4], kopf: 6, k: [-6, 34], maul: .3, rute: 16, f: { vn: [16, 0, -8], vf: [-74, -18, 20], hn: [0, 0, 0], hf: [0, 0, 0] } },
  scharrt2: { v: [6, 46], h: [2, -4], kopf: 2, k: [-6, 38], maul: .35, rute: 20, f: { vn: [16, 0, -8], vf: [48, -4, -26], hn: [0, 0, 0], hf: [0, 0, 0] } },
  /** Heult. */ holtLuft: { v: [22, 48], h: [8, 10], kopf: -26, k: [10, 44], maul: .1, rute: -20, f: { vn: [16, 0, -8], vf: [0, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  heult: { v: [10, -14], h: [6, 28], kopf: 76, k: [6, -26], maul: .95, rute: -26, f: { vn: [0, -30, -20], vf: [-10, 0, 0], hn: [0, 0, 0], hf: [0, 0, 0] } },
  /** Leckt die Naht. */ leckt: LECKT, leckt2: { ...LECKT, kopf: 14, k: [80, -52], maul: .1 },
  /** Ende: Vorderläufe geben nach, er sitzt, legt sich, lässt den Kopf sinken. */ kniet: { v: [-10, 150], h: [6, 20], kopf: -6, k: [-18, 14], maul: .3, rute: -30, f: { vn: [-34, -6, 40], vf: [-52, -4, 50], hn: [0, 0, 0], hf: [0, 0, 0] } },
  liegt: { v: [-34, 196], h: [16, 204], kopf: 34, k: [-40, -56], maul: .25, rute: -26, f: { vn: [-70, -8, 60], vf: [-96, -4, 60], hn: [-60, -8, 50], hf: [-80, -4, 50] } },
  ruht: { v: [-34, 208], h: [16, 208], kopf: 20, k: [-46, -22], maul: .05, rute: -36, f: { vn: [-70, -8, 60], vf: [-96, -4, 60], hn: [-60, -8, 50], hf: [-80, -4, 50] } },
} satisfies Record<string, Partial<Wolfshaltung>>;
/** Gang auf der Stelle, u zählt Schritte: Der kranke Vorderlauf trägt nur kurz, dabei reißt er den Kopf hoch und fällt danach schwer auf den gesunden. */
function gang(H: Wolfshaltung, u: number, weit: number): void {
  const F = { vn: [.50, .32], vf: [0, .72], hn: [.76, .62], hf: [.26, .66] } as const;
  for (const n of BEINE) { const [ab, steht] = F[n], p = ((u + ab) % 1 + 1) % 1, s = p < steht ? 1 - 2 * p / steht : -1 + 2 * (p - steht) / (1 - steht), hoch = p < steht ? 0 : Math.sin(Math.PI * (p - steht) / (1 - steht)); H.f[n] = [-s * 22 * weit, -hoch * (n === 'vn' ? 34 : 22) * weit, -hoch * 26 * weit]; }
  const krank = Math.exp(-((((u + .5) % 1 + 1) % 1 - .16) ** 2) / .017), fall = Math.exp(-(((u % 1 + 1) % 1 - .16) ** 2) / .02);
  H.v[1] += (fall * 22 - krank * 10) * weit; H.k[1] += (fall * 12 - krank * 24) * weit; H.kopf += (krank * 9 - fall * 6) * weit; H.h[1] += 5 * Math.sin(u * 12.57) * weit;
}
/** Verlauf der Naht über Rücken, Flanke und wieder hinauf. */
const NAHT: P[] = [[436, 150], [438, 166], [440, 180], [439, 194], [437, 208], [440, 221], [447, 233], [457, 247], [472, 252], [492, 252], [508, 246], [520, 232], [530, 214], [537, 194], [538, 180], [533, 165], [524, 150]];
const MITTE: P = [488, 190], stelle = (s: number): P => { const x = Math.min(.9999, Math.max(0, s)) * (NAHT.length - 1), i = Math.floor(x), a = NAHT[i]!, b = NAHT[i + 1]!; return [mix(a[0], b[0], x - i), mix(a[1], b[1], x - i)]; };

/** Was der Wolf gerade tut, Zeiten in Spielsekunden. */
export interface Wolfslage { t: number; /** Angriff: Beginn, Einschlag, Rückweg. */ biss?: { t0: number; hit: number; back: number } | null; treffer?: number; tod?: number; /** Gerissene Stiche 0..14 und wann zuletzt. */ auf: number; riss: number; /** Naht ganz offen seit. */ offen?: number; leckt?: { t0: number; hit: number } | null; ruhig?: boolean; /** Augen geschlossen. */ zu?: boolean; /** Ein Bild aus `WP`, das jetzt steht, `k` unter 1: auf dem Weg dorthin oder zurück in die Ruhe. */ halt?: { h: Partial<Wolfshaltung>; k: number } | null }
export class Altwolf {
  private c = document.createElement('canvas'); private g = this.c.getContext('2d')!; private gc = document.createElement('canvas'); private gl!: WebGL2RenderingContext; private ort!: WebGLBuffer; private kopf!: HTMLImageElement; private n = 0; private pos = new Float32Array(N.v.length);
  private M: [number, number, number, number, number, number][] = [];
  /** Nach dem Malen: Augen und Wunde, vom Fußpunkt aus in Kampfgröße. */ augen: P[] = []; wunde: P = [0, 0]; maul: P = [0, 0];
  async lade(): Promise<void> {
    const [k, kopf] = await Promise.all([ladeBild(BILD.p_altwolf_koerper!), ladeBild(BILD.p_altwolf_kopf!)]); this.kopf = kopf; const gl = this.gl = this.gc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })!;
    const sh = (a: number, s: string) => { const x = gl.createShader(a)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a,b; out vec2 v; uniform vec2 g; void main(){ v=b/g; gl_Position=vec4(a,0.,1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float; in vec2 v; out vec4 o; uniform sampler2D t; void main(){ o=texture(t,v); }')); gl.linkProgram(p); gl.useProgram(p);
    gl.uniform2f(gl.getUniformLocation(p, 'g'), N.w, N.h); const puf = (n: string, d: Float32Array | null, z = 2) => { const b = gl.createBuffer()!, l = gl.getAttribLocation(p, n); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 0, 0); return b; };
    puf('b', new Float32Array(N.v)); this.ort = puf('a', null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(N.t), gl.STATIC_DRAW); this.n = N.t.length;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** Haltung aus der Lage. Rückgabe x: wie weit er gerade hin und her geht. */
  static haltung(L: Wolfslage): { H: Wolfshaltung; x: number } {
    const t = L.t, wild = L.offen !== undefined, R = (o: Partial<Wolfshaltung>): Wolfshaltung => ({ ...RUHE(), ...structuredClone(o) }); let H = RUHE(), x = 0; const at = Math.sin(t * (wild ? 5.2 : 1.9));
    H.v[1] += 2.5 * at; H.h[1] += 1.6 * at; H.kopf += 2.5 * Math.sin(t * .8); H.rute = 5 * Math.sin(t * 1.1); if (wild) { H.v[1] += 14; H.k[1] += 16; H.maul = .22 + .1 * at; H.kopf += 6; }
    // Alle paar Sekunden hinkt er ein Stück vor und wieder zurück
    const D = wild ? 3.6 : 6.4, W = wild ? .8 : 1.5, q = t % D, vor = stufe(.2, .2 + W, q), rueck = stufe(D / 2 + .2, D / 2 + .2 + W, q), geht = q < .2 + W + .1 && q > .15 || q > D / 2 + .15 && q < D / 2 + .3 + W; x = -74 * (vor - rueck); if (geht && !L.ruhig) { const G = structuredClone(H); gang(G, (q > D / 2 ? -1 : 1) * 2 * (q > D / 2 ? rueck : vor), 1); const r = q > D / 2 ? q - D / 2 : q; H = misch(H, G, Math.min(stufe(.15, .3, r), 1 - stufe(W + .1, W + .3, r))); } if (L.ruhig) x = 0;
    if (L.halt) return { H: misch(H, R(L.halt.h), L.halt.k), x };
    if (L.leckt) { const p = t - L.leckt.t0; H = misch(H, R({ ...LECKT, k: [70, -36 + 9 * Math.sin(p * 13)] }), stufe(0, L.leckt.hit * .8, p) * (1 - stufe(L.leckt.hit + 1.5, L.leckt.hit + 1.9, p))); }
    if (wild) { const p = t - L.offen!; H = misch(H, R({ ...HEULT, kopf: 74 + 3 * Math.sin(p * 40) }), stufe(.02, .3, p) * (1 - stufe(1.25, 1.6, p))); }
    if (L.treffer !== undefined) { const p = t - L.treffer; H = misch(H, R(ZUCKT), Math.max(0, stufe(-.02, .05, p) * (1 - stufe(.08, .38, p))) * .85); }
    if (L.biss) { const { t0, hit, back } = L.biss, p = t - t0; const auf = p / hit; if (p < hit + back + .55) H = auf < .4 ? misch(H, R(LAUERT), stufe(0, .3, auf)) : auf < .97 ? misch(R(LAUERT), R(SPRUNG), stufe(.4, .72, auf)) : p < hit + .12 ? R(ZU) : p < hit + back ? misch(R(ZU), R(KNICKT), stufe(hit + .12, hit + back * .9, p)) : misch(R(KNICKT), H, stufe(hit + back + .08, hit + back + .5, p)); }
    if (L.tod !== undefined) H = misch(misch(H, R(ZUCKT), .8), R(LIEGT), stufe(.02, .36, t - L.tod) ** 1.6);
    return { H, x };
  }
  private bewege(H: Wolfshaltung): void {
    const J = N.knochen, M: Partial<Record<Knochen, [P, P]>> = {}, ruecken = (p: number[]): P => { const k = Math.min(1, Math.max(0, (p[0]! - 290) / 350)); return [p[0]! + mix(H.v[0], H.h[0], k), p[1]! + mix(H.v[1], H.h[1], k)]; };
    for (const n of ['hinten', 'mitte', 'brust'] as const) M[n] = [ruecken(J[n][0]!), ruecken(J[n][1]!)];
    const mit = (n: Knochen, p: P): P => { const [a, b] = J[n] as [P, P], [c, d] = M[n]!, w = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]), q = drehe(p, a, w); return [q[0] + c[0] - a[0], q[1] + c[1] - a[1]]; };
    { const [a, b] = J.hals as [P, P], c = mit('brust', a), d = mit('brust', b), e = drehe(d, c, H.kopf * GRAD * .45); this.halsW = Math.atan2(e[1] + H.k[1] * .6 - c[1], e[0] + H.k[0] * .6 - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); this.halsP = c;
      /* Dreht er den Kopf nach hinten, klappt der Hals unter die Brust. */ M.hals = [c, drehe([e[0] + H.k[0] * .6, e[1] + H.k[1] * .6], c, (1 - H.blick) * -.85)]; }
    let wurzel = mit('hinten', J.sw0[0] as P), dreh = 0; (['sw0', 'sw1', 'sw2'] as const).forEach((n, i) => { const [a, b] = J[n] as [P, P]; dreh += H.rute * GRAD * (.5 + .4 * i); const e = drehe([wurzel[0] + b[0] - a[0], wurzel[1] + b[1] - a[1]], wurzel, dreh); M[n] = [wurzel, e]; wurzel = e; });
    for (const b of BEINE) {
      const K = (b[0] === 'v' ? [0, 1, 2] : [0, 1, 2, 3]).map(i => `${b}${i}` as Knochen), G = [J[K[0]!]![0] as P, ...K.map(k => J[k]![1] as P)], an = mit(b[0] === 'v' ? 'brust' : 'hinten', G[0]!), [fx, fy, fw] = H.f[b], m = G.length - 2, ziel: P = [G[m]![0] + fx, G[m]![1] + fy];
      // Kette vom Körper zum Gelenk über der Pfote, Knick bleibt wie im Bild
      const L = G.slice(1, m + 1).map((p, i) => Math.hypot(p[0] - G[i]![0], p[1] - G[i]![1])), Q = G.slice(0, m + 1).map((p, i): P => [p[0] + mix(an[0] - G[0]![0], fx, i / m), p[1] + mix(an[1] - G[0]![1], fy, i / m)]), lang = L.reduce((x, y) => x + y, 0), weg = Math.hypot(ziel[0] - an[0], ziel[1] - an[1]); if (weg > lang * .995) { const f = lang * .995 / weg; ziel[0] = an[0] + (ziel[0] - an[0]) * f; ziel[1] = an[1] + (ziel[1] - an[1]) * f; }
      const ran = (von: P, p: P, l: number): P => { const d = Math.hypot(p[0] - von[0], p[1] - von[1]) || 1; return [von[0] + (p[0] - von[0]) * l / d, von[1] + (p[1] - von[1]) * l / d]; };
      for (let r = 0; r < 12; r++) { Q[m] = [...ziel]; for (let i = m - 1; i >= 0; i--) Q[i] = ran(Q[i + 1]!, Q[i]!, L[i]!); Q[0] = [...an]; for (let i = 1; i <= m; i++) Q[i] = ran(Q[i - 1]!, Q[i]!, L[i - 1]!); }
      const a = G[m]!, z = G[m + 1]!, e = drehe([Q[m]![0] + z[0] - a[0], Q[m]![1] + z[1] - a[1]], Q[m]!, fw * GRAD); Q.push(e); K.forEach((k, i) => { M[k] = [Q[i]!, Q[i + 1]!]; });
    }
    this.M = NAMEN.map(n => { const [a, b] = J[n] as [P, P], [c, d] = M[n]!, w = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]), co = Math.cos(w), si = Math.sin(w); return [co, si, -si, co, c[0] - a[0] * co + a[1] * si, c[1] - a[0] * si - a[1] * co]; });
    for (let i = 0; i < N.v.length / 2; i++) { let x = 0, y = 0; const u = N.v[2 * i]!, v = N.v[2 * i + 1]!; for (let j = 4 * i; j < 4 * i + 4; j++) { const g = N.g[j]! / 255; if (!g) continue; const m = this.M[N.b[j]!]!; x += g * (m[0] * u + m[2] * v + m[4]); y += g * (m[1] * u + m[3] * v + m[5]); } this.pos[2 * i] = x; this.pos[2 * i + 1] = y; }
  }
  private halsW = 0; private halsP: P = [0, 0]; private nah = new Map<string, [number, number, number]>();
  /** Wo ein Punkt des Seitenbilds in der jetzigen Haltung liegt. */
  private punkt(p: P): P { const s = p.join(); let n = this.nah.get(s); if (!n) { let b = 1e9, k = 0; for (let i = 0; i < N.v.length / 2; i++) { const d = (N.v[2 * i]! - p[0]) ** 2 + (N.v[2 * i + 1]! - p[1]) ** 2; if (d < b) { b = d; k = i; } } this.nah.set(s, n = [k, p[0] - N.v[2 * k]!, p[1] - N.v[2 * k + 1]!]); } return [this.pos[2 * n[0]]! + n[1], this.pos[2 * n[0] + 1]! + n[2]]; }
  male(L: Wolfslage, S: number, hb: { x: number; y: number; w: number; h: number }): HTMLCanvasElement {
    const { H } = Altwolf.haltung(L), W = Math.round(hb.w * S), Hh = Math.round(hb.h * S), m = S * KLEIN, ox = S * hb.x - FUSS[0] * m, oy = S * hb.y - FUSS[1] * m, gl = this.gl, g = this.g; this.bewege(H);
    for (const c of [this.gc, this.c]) if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
    const a = new Float32Array(this.pos.length); for (let i = 0; i < a.length; i += 2) { a[i] = (this.pos[i]! * m + ox) / W * 2 - 1; a[i + 1] = 1 - (this.pos[i + 1]! * m + oy) / Hh * 2; }
    gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindBuffer(gl.ARRAY_BUFFER, this.ort); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, Hh); g.drawImage(this.gc, 0, 0); g.setTransform(m, 0, 0, m, ox, oy); this.risse(g, L); const wo = (p: P): P => [(p[0] - FUSS[0]) * KLEIN, (p[1] - FUSS[1]) * KLEIN]; this.wunde = wo(this.punkt([472, 232]));
    // Kopf sitzt am Ende des Halses
    const a0 = N.knochen.hals[0] as P, an: P = [225, 292], e = drehe(an, a0, this.halsW), p: P = [e[0] + this.halsP[0] - a0[0] + H.k[0] * .4, e[1] + this.halsP[1] - a0[1] + H.k[1] * .4], w = H.kopf * GRAD, b = Math.max(.5, Math.abs(H.blick)) * (H.blick < 0 ? -1 : 1);
    g.save(); g.translate(p[0], p[1]); g.scale(b, 1); g.rotate(w); g.translate(-an[0], -an[1]); this.rachen(g, H.maul); g.imageSmoothingQuality = 'high'; g.drawImage(this.kopf, 50, 180); if (L.zu) this.lider(g); else this.iris(g); const T = g.getTransform(), raus = (x: number, y: number): P => { const q = T.transformPoint(new DOMPoint(x, y)); return [q.x / S - hb.x, q.y / S - hb.y]; }; g.restore();
    this.augen = [raus(170, 341), raus(112, 347)]; this.maul = raus(130, 440); return this.c;
  }
  /** Unsere gemalte Wolfsiris, klein: fahler Ring, runde Pupille, heller Punkt. */
  private iris(g: CanvasRenderingContext2D): void {
    for (const [x, y, r] of [[169, 342, 7.4], [112, 347, 5.2]] as const) { const v = g.createRadialGradient(x, y, r * .3, x, y, r); v.addColorStop(0, '#f4fbff'); v.addColorStop(.55, '#b9d2e6'); v.addColorStop(.9, '#5d7f9c'); v.addColorStop(1, 'rgba(40,60,80,0)'); g.fillStyle = v; g.beginPath(); g.ellipse(x, y, r, r * .92, 0, 0, 7); g.fill(); g.fillStyle = '#04070c'; g.beginPath(); g.arc(x, y, r * .36, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .2, 0, 7); g.fill(); }
  }
  /** Geschlossene Augen: dunkles Lid mit einer Kante. */
  private lider(g: CanvasRenderingContext2D): void { for (const [x, y, r] of [[169, 342, 9.5], [112, 347, 7]] as const) { g.fillStyle = '#0c1620'; g.beginPath(); g.ellipse(x, y, r * 1.15, r * .85, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,170,190,.8)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + r * .7, x + r, y - 1); g.stroke(); } }
  /** Offenes Maul hinter der Schnauze: Rachen, Zunge, Reißzähne, Unterkiefer. */
  private rachen(g: CanvasRenderingContext2D, k: number): void {
    if (k < .04) return; const d: P = [196, 392], w = -42 * k * GRAD, r = (x: number, y: number): P => drehe([x, y], d, w), zahn = (q: P[]) => { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    const s = r(124, 440), u = r(150, 460), h = r(206, 412), mi = r(176, 424); g.fillStyle = '#2a0709'; g.beginPath(); g.moveTo(118, 436); g.lineTo(200, 384); g.lineTo(...mi); g.lineTo(...s); g.closePath(); g.fill();
    g.fillStyle = '#7a1d24'; const z = r(146, 424); g.beginPath(); g.moveTo(...r(188, 398)); g.quadraticCurveTo(...z, ...r(134, 428)); g.quadraticCurveTo(...r(140, 440), ...r(180, 416)); g.closePath(); g.fill();
    g.fillStyle = '#0d1722'; g.beginPath(); g.moveTo(...r(120, 434)); g.quadraticCurveTo(...r(156, 432), ...r(192, 396)); g.lineTo(...r(222, 398)); g.quadraticCurveTo(...h, ...u); g.quadraticCurveTo(...r(126, 462), ...r(120, 434)); g.fill(); g.strokeStyle = 'rgba(150,170,190,.7)'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#e9edf0'; zahn([r(126, 436), r(130, 412), r(138, 435)]); zahn([r(146, 432), r(150, 420), r(155, 428)]); zahn([r(160, 424), r(163, 413), r(168, 418)]);
    const o = 6 * (1 - k); zahn([[122, 434 - o], [128, 464 - o * 3], [136, 436 - o]]); zahn([[146, 436 - o], [150, 454 - o * 2], [157, 430 - o]]); zahn([[164, 422 - o], [167, 438 - o * 2], [174, 410 - o]]);
  }
  /** Die Naht: gerissene Stiche klaffen, ist sie ganz auf, steht die Wunde weit offen. */
  private risse(g: CanvasRenderingContext2D, L: Wolfslage): void {
    const leck = L.leckt ? 1 - stufe(L.leckt.hit, L.leckt.hit + 1.3, L.t - L.leckt.t0) : 0, ganz = L.offen !== undefined ? stufe(.1, .4, L.t - L.offen) : leck, s = Math.max(L.auf / 14, L.offen !== undefined ? 1 : leck > 0 ? leck : 0); if (s <= 0) return;
    const n = 30, au: P[] = [], inn: P[] = []; for (let i = 0; i <= n; i++) { const q = s * i / n, p = stelle(q), dx = MITTE[0] - p[0], dy = MITTE[1] - p[1], l = Math.hypot(dx, dy), b = (5 + 15 * ganz) * Math.min(1, Math.min(i, n - i) / 4) ** .7 * (.75 + .25 * Math.sin(i * 2.3)) * (1 + .1 * Math.sin(L.t * 6)); au.push([p[0] - dx / l * b * .28, p[1] - dy / l * b * .28]); inn.push([p[0] + dx / l * b, p[1] + dy / l * b]); }
    const A = au.map(p => this.punkt(p)), B = inn.map(p => this.punkt(p)).reverse(), bahn = (Q: P[]) => { g.beginPath(); Q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
    g.lineJoin = g.lineCap = 'round'; bahn([...A, ...B]); g.closePath(); g.fillStyle = '#4c050a'; g.fill(); g.strokeStyle = '#050608'; g.lineWidth = 4; g.stroke();
    bahn(A.map((p, i): P => { const q = B[B.length - 1 - i]!; return [mix(p[0], q[0], .42), mix(p[1], q[1], .42)]; })); g.strokeStyle = '#d3202c'; g.lineWidth = 2.6 + 5 * ganz; g.stroke(); bahn(A.map((p, i): P => { const q = B[B.length - 1 - i]!; return [mix(p[0], q[0], .3), mix(p[1], q[1], .3)]; })); g.strokeStyle = `rgba(255,150,140,${.45 + .3 * ganz})`; g.lineWidth = 1.4; g.stroke();
    // Lose Fäden, wo ein Stich gerissen ist
    g.strokeStyle = '#c9d6e2'; g.lineWidth = 2; for (let i = 0; i < Math.round(s * 14); i += 1) { const p = this.punkt(stelle((i + .5) / 14)), w = Math.sin(L.t * 3 + i * 2) * 3; g.beginPath(); g.moveTo(p[0] - 9, p[1] - 3 + (i % 3) * 2); g.quadraticCurveTo(p[0] - 12, p[1] + 8, p[0] - 8 + w, p[1] + 15 + (i % 4) * 2); g.stroke(); }
    // Blut läuft die Flanke hinab
    if (ganz > 0) { g.strokeStyle = '#8c0d16'; for (const [x, y, l, d] of [[446, 230, 74, 0], [470, 250, 60, .5], [494, 250, 92, .25], [522, 230, 56, .8]] as const) { const p = this.punkt([x, y]), k = l * ganz * (L.offen !== undefined ? stufe(d, d + 1.6, L.t - L.offen) : 1); g.lineWidth = 3.4; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + 3, p[1] + k * .5, p[0] - 2, p[1] + k); g.stroke(); } }
  }
}
