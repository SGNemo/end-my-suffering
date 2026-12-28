/** WebGL2-Zeichner: Welt, Figuren, Effekte, Leuchten. Rechnet immer in 1920 × 1080 Punkten. */
import * as S from './shaders.ts';
import { FS_FUSS, FS_SPIEGEL, FS_VORN, LUFT, STAFFEL, WIEGT } from './luft.ts';
import { FS_WURF, VS_WURF, type Zeichnung } from './heldlicht.ts';
import { K, MAX_LIGHTS, MAX_SHADOWS } from './shaders.ts';
import { Arena, NEBEL, FS_DUNST, FS_FLUSS, FS_STEMPEL, FS_ZUG, VS_STEMPEL } from './arena.ts';

export type V3 = readonly [number, number, number];
/** `fest`: gehört zum Ort und fällt nie weg, auch wenn viele Effekte leuchten. */
/** `ort`: Lampe des Kampfplatzes (setzt world.ts), steckt schon in der gerenderten Kulisse und erhellt nur Figuren und Dunst. */
import { BEFALLEN, GEGNER, PAPIER, gegnerName, type GegBild } from './gegnerbild.ts';
export interface Light { ort?: boolean; x: number; y: number; r: number; s: number; c: V3; fest?: boolean; /** Höhe über dem Boden in Bildpunkten: so weit unter dem Licht liegen Lichtpfütze und Spiegelung. Ohne Angabe 70. */ h?: number; }
const clamp1 = (v: number) => Math.max(0, Math.min(1, v));
const EINS = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export interface Sprite {
  /** Bei 'hero' ist f die Nummer der gezeichneten Heldenbilder (siehe Renderer.heroPic). */
  atlas: 'fig' | 'hero' | 'geg'; f: string; /** Nur bei 'geg': welche zwei Bilder. */ geg?: GegBild; /** So weit wandert die Figur, während die Blende offen steht (Spielbildpunkte). */ bew?: [number, number]; x: number; y: number; z: number; rot: number; sq: number; scale: number; flip: number; /** Schimmer um die Figur, 0 bis etwa 1.3. */ aura?: number; /** Färbt den Schimmer um: Zeilen einer Matrix, angewandt auf Lila. */ auraM?: number[]; /** Stiller weißer Schein ohne Flammen (Gevatter Tod). */ weiss?: boolean; /** Scheint so stark durch Rauch und Explosionen hindurch, 0 bis 1. */ vorn?: number;
  /** Zerfall (`zerfall.ts`): Lage der Kante, Richtung, Unruhe. `glueht` ist ihre Farbe. */ kante?: [number, number, number, number]; glueht?: V3;
  /** Zerfällt nicht mit, wenn die Figur vergeht. */ bleibt?: boolean;
  al: number; hi: number; wh: number; die: number; tint: [number, number, number, number]; rim: V3; left: boolean; ghost: number;
}
export interface Atlas { w: number; h: number; f: Record<string, [number, number, number, number, number, number]>; }

/** Bildausschnitt des gezeichneten Helden rund um seinen Fußpunkt. */
export const HB = { x: 320, y: 460, w: 640, h: 580, n: 5 };
const FLOATS = 19;
const kulTex = (a: string): [string, string][] => [['uC', a + '_c'], ['uS', a + '_s'], ['uT_', a + '_t'], ['uL_', a + '_l'], ['uX', a + '_x'], ['uY', a + '_y']];
const figTex = (a: string): [string, string][] => [['uC', a + '_c'], ['uS', a + '_s'], ['uT', a + '_t'], ['uL_', a + '_l'], ['uX', a + '_x'], ['uY', a + '_y'], ['uR', 'rauschen']];
/** Kulissen je Ort und Figuren je Etappe liegen in eigenen Atlanten. */
export const KULISSEN = { kueste: 'umg', wald: 'umg', moor: 'umg', schloss: 'sumg', stadt: 'tumg', lebkuchen: 'lumg', hoehle: 'humg', schlaf: 'fumg', gang: 'gumg', dach: 'dumg', theater: 'umg', hoelle: 'humg', /* nur Ersatz, solange seine Kulisse fehlt */ winter: 'umg', hohlweg: 'umg', gruft: 'humg', thronsaal: 'sumg', dorn: 'umg', teich: 'umg', speicher: 'umg', birken: 'umg', ballsaal: 'sumg', rosen: 'umg', brunnen: 'umg', machandel: 'umg', dorf: 'umg' } as const, FIGUREN = ['fig', 'sfig', 'tfig', 'lfig', 'hfig', 'dfig'] as const;
/** Orte mit fotorealistischer Kulisse: `platz_<ort>_<lage>.webp` aus tools/art/platz. Fehlt eine Lage, zeichnet der alte Weg. */
/** Wo es regnet und wie stark. */ const REGEN: Record<string, number> = { dach: 1, stadt: .8, moor: .5 }, /** Orte mit hellem Stein nehmen weniger Licht an. */ HELL: Record<string, number> = { dach: .95, stadt: .82, lebkuchen: .85, winter: .52, rosen: .56, teich: .95, brunnen: .90, dorf: .9 }, /** Wo Schnee fällt. */ SCHNEE: Record<string, number> = { winter: 1, rosen: .45 };
const LAGEN = ['c', 'm', 'f', 'h', 'p', 'q', 'n', 'w'] as const, /** Wo die sechs Schattenlichter stehen, in Bildpunkten (wie PX in lib.py). */ LICHTX = [-9, -5, -1, 3, 6.5, 10].map(x => 960 + 69 * x);
const KUL = { umg: kulTex('umg'), sumg: kulTex('sumg'), tumg: kulTex('tumg'), lumg: kulTex('lumg'), humg: kulTex('humg'), fumg: kulTex('fumg'), gumg: kulTex('gumg'), dumg: kulTex('dumg') }, FIG = { fig: figTex('fig'), sfig: figTex('sfig'), tfig: figTex('tfig'), lfig: figTex('lfig'), hfig: figTex('hfig'), dfig: figTex('dfig') };
/** Sammelt Vierecke für einen Zeichenaufruf. */
export class Batch {
  a = new Float32Array(FLOATS * 6 * 1024); n = 0; /** Hierhin gehen große Blätter Rauch und Feuer: Sie haben keine scharfen Kanten und werden in halber Auflösung gezeichnet. */ weich: Batch | undefined;
  clear(): void { this.n = 0; this.weich?.clear(); }
  private v(x: number, y: number, u: number, w: number, k: number, q: readonly number[], c0: V3, c1: V3, c2: V3, amp: number): void {
    if ((this.n + 1) * FLOATS > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a; let i = this.n++ * FLOATS;
    a[i++] = x; a[i++] = y; a[i++] = u; a[i++] = w; a[i++] = k; a[i++] = q[0] ?? 0; a[i++] = q[1] ?? 0; a[i++] = q[2] ?? 0; a[i++] = q[3] ?? 0;
    a[i++] = c0[0]; a[i++] = c0[1]; a[i++] = c0[2]; a[i++] = c1[0]; a[i++] = c1[1]; a[i++] = c1[2]; a[i++] = c2[0]; a[i++] = c2[1]; a[i++] = c2[2]; a[i++] = amp;
  }
  /** Viereck um (x,y) mit Halbachsen rx, ry; lokale Koordinaten laufen von -lx..lx, -ly..ly. */
  box(kind: number, x: number, y: number, rx: number, ry: number, lx: number, ly: number, q: readonly number[], c0: V3, c1: V3 = c0, c2: V3 = c0, amp = 1, rot = 0): void {
    if (amp <= .002) return; if (this.weich && kind === K.BUCH && Math.abs(rx * ry) > 3600) return this.weich.box(kind, x, y, rx, ry, lx, ly, q, c0, c1, c2, amp, rot);
    const s = Math.sin(rot), k = Math.cos(rot);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) this.v(x + a * rx * k - b * ry * s, y + a * rx * s + b * ry * k, a * lx, b * ly, kind, q, c0, c1, c2, amp);
  }
  /** Band zwischen zwei Linien, u läuft von 0 (Ende) bis 1 (Spitze), v quer von -1 (innen) bis 1 (außen). */
  band(kind: number, P: [[number, number], [number, number]][], q: readonly number[], c0: V3, c1: V3, c2: V3, amp: number): void {
    const n = P.length - 1; for (let i = 0; i < n; i++) { const [a, b] = P[i]!, [c, d] = P[i + 1]!, u = i / n, w = (i + 1) / n; for (const [p, x, y] of [[a, u, -1], [b, u, 1], [d, w, 1], [a, u, -1], [d, w, 1], [c, w, -1]] as const) this.v(p[0], p[1], x, y, kind, q, c0, c1, c2, amp); }
  }
  glow(x: number, y: number, r: number, c: V3, amp: number, sq = 1): void { this.box(K.GLOW, x, y, r, r * sq, 1, 1, [], c, c, c, amp); }
  seg(kind: number, x0: number, y0: number, x1: number, y1: number, w: number, reach: number, c0: V3, c1: V3, c2: V3, amp: number): void {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || .01, ux = dx / l, uy = dy / l, q = [l, w, reach];
    for (const [a, b] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]] as const) {
      const al = a ? l + reach : -reach, ac = b * reach; this.v(x0 + ux * al - uy * ac, y0 + uy * al + ux * ac, al, ac, kind, q, c0, c1, c2, amp);
    }
  }
}

interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation>; }
interface Target { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number; }

export class Renderer {
  gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; quality = 1; time = 0;
  lights: Light[] = []; shadows: [number, number, number, number][] = []; sprites: Sprite[] = [];
  /** Kulissen in vier Tiefen, je Ding 13 Zahlen (siehe VS_KUL). */
  kul: number[][] = [[], [], [], []]; ort: keyof typeof KULISSEN = 'wald'; /** Farbe des Mondlichts im Dunst. */ mond: V3 = [0, 0, 0]; stoss: [number, number, number, number][] = [];
  private kvao: WebGLVertexArrayObject; private kvbo: WebGLBuffer;
  /** Was der Kampf hinterlässt: Spuren am Boden, Rauch und Nebel in der Luft. */ readonly arena: Arena;
  img = new Batch(); front = new Batch(); add = new Batch(); lines = new Batch();
  /** Ruhiger Modus und ab Tempo 4×: Effekte erhellen den Platz schwächer, der Himmel bleibt dunkel. */ ruhig = false;
  dim = 0; tint: V3 = [1, 1, 1]; /** Wetterleuchten: Licht von hinten über den ganzen Platz, je Farbe 0 bis etwa 1, gilt für ein Bild. */ wetter: [number, number, number] = [0, 0, 0]; cam = { x: 960, y: 560, z: 1, dx: 0, dy: 0 }; impact: [number, number, number, number] = [0, 0, 0, 0]; impactC: V3 = [1, 1, 1]; /** Welches Impact-Bild (BILD in impact.ts) und in welche Richtung der Hieb geht. */ art = 0; winkel = 0; /** Ort, Radius, Stärke: Hier steht das Licht hinter den Figuren. */ gegen: [number, number, number, number] = [0, 0, 0, 0]; /** Stille vor dem Schlag: Ort des Helden, Radius, Stärke. */ stille: [number, number, number, number] = [0, 0, 0, 0]; /** Farbe weg außer am Helden, 0..1. */ grau = 0; /** Nachbild der Silhouetten: Stärke und Farbe, `merke` hält die Figuren dieses Bilds fest. */ nachK = 0; /** Das Einschlagbild verbrennt: 1 steht noch fast ganz, 0 gibt es nicht mehr. */ rest = 0; nachC: V3 = [1, 1, 1]; merke = false; /** Schnittlinien der Impact-Frames eines kritischen Hiebs: Punkt, Winkel, an. */ hieb: number[][] = []; /** Fortschritt des stehenden Blatts, 0..1. */ hiebZeit = 0; /** Bild zerschnitten: höchstens zweimal, je Punkt, Winkel, Versatz in Bildpunkten. */ schnitt: [number, number, number, number][] = []; waves: [number, number, number, number][] = []; ab = 0; fade = 1; dark = 0;
  private tex: Record<string, WebGLTexture> = {}; private atlas: Record<string, Atlas>;
  private pr: Record<string, Prog>; private vbo: WebGLBuffer; private vao: WebGLVertexArrayObject; private empty: WebGLVertexArrayObject;
  private heroTex: WebGLTexture[] = []; private t: Record<string, Target> = {}; private half: boolean;

  constructor(canvas: HTMLCanvasElement, images: Record<string, TexImageSource>, atlas: Record<string, Atlas>) {
    this.canvas = canvas; this.atlas = atlas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 fehlt'); this.gl = gl;
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.pr = {
      wurf: this.prog(VS_WURF, FS_WURF), spiegel: this.prog(VS_WURF, FS_SPIEGEL), vorn: this.prog(S.VS_FULL, FS_VORN), fuss: this.prog(S.VS_FULL, FS_FUSS), world: this.prog(S.VS_FULL, S.FS_WORLD), platz: this.prog(S.VS_FULL, S.FS_PLATZ), licht: this.prog(S.VS_FULL, S.FS_LICHT), kul: this.prog(S.VS_KUL, S.FS_KUL), vogel: this.prog(S.VS_KUL, S.FS_VOGEL), nebel: this.prog(S.VS_FULL, S.FS_NEBEL), fig: this.prog(S.VS_SPR, S.FS_FIG), geg: this.prog(S.VS_GEG, S.FS_GEG), hero: this.prog(S.VS_SPR, S.FS_HERO), fx: this.prog(S.VS_FX, S.FS_FX),
      blur: this.prog(S.VS_FULL, S.FS_BLUR), copy: this.prog(S.VS_FULL, S.FS_COPY), post: this.prog(S.VS_FULL, S.FS_POST),
      lage: this.prog(S.VS_FULL, S.FS_LAGE),
      stempel: this.prog(VS_STEMPEL, FS_STEMPEL), fluss: this.prog(S.VS_FULL, FS_FLUSS), zug: this.prog(S.VS_FULL, FS_ZUG), dunst: this.prog(S.VS_FULL, FS_DUNST),
    };
    this.arena = new Arena(gl, this.half); for (const [k, im] of Object.entries(images)) this.lege(k, im);
    // Danach zwei für den Doppelgänger, eins für die Bossfigur und zwölf feste Bilder für bewegte Teile eines Bosses (Spinnrad), dann drei für die Lichter des Irrlichts und zuletzt zwei für die Lebenslichter des Todes, fünfzehn für die Zahnfee, zum Schluss fünfzehn für die echten Gegenstände (dinge.ts, Glocke), die jeder Boss vor seinem Kampf neu belegt. Danach fünf für Blaubart (Türrahmen, Schatten, Schlüsselloch) und fünf für die Augen im Sack des Sandmanns. Ab HB.n + 60 vierzehn für die Dreizehnte Fee, ab HB.n + 74 sechzehn für die Gefährten und Moorfunken (gefaehrten.ts). Sonst: Kein Boss teilt feste Bilder mit einem anderen, sie werden nur einmal geladen
    this.heroTex = Array.from({ length: HB.n + 93 }, () => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; });
    this.empty = gl.createVertexArray()!; this.vao = gl.createVertexArray()!; this.vbo = gl.createBuffer()!;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); let o = 0;
    [2, 2, 1, 4, 3, 3, 3, 1].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, o * 4); o += n; });
    this.kvao = gl.createVertexArray()!; this.kvbo = gl.createBuffer()!; gl.bindVertexArray(this.kvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.kvbo); o = 0;
    [2, 4, 2, 2, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o * 4); gl.vertexAttribDivisor(i, 1); o += n; });
    this.target('la', 240, 135, true); this.target('lb', 240, 135, true); this.target('ls', 320, 180, true); this.target('lw', 240, 135, true); this.resize();
  }
  /** Legt ein Bild in den Bildspeicher, beim Start oder später (nachschub.ts). */
  lege(k: string, im: TexImageSource): void {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (/_[stlxyg]$|^platz_.*_w$/.test(k) && !k.startsWith('geg_')) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); const w = k === 'rauschen' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); this.tex[k] = t;
  }
  /** Gibt ein Bild wieder frei, fehlende Bilder zeichnen einfach nichts. */
  loese(k: string): void { const t = this.tex[k]; if (t) { this.gl.deleteTexture(t); delete this.tex[k]; } }
  private prog(vs: string, fs: string): Prog {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); return { p, u: {} };
  }
  /** Wartet, bis die Grafikkarte alle Programme übersetzt hat, ohne das Fenster einzufrieren. Beim allerersten Start dauert das je nach Rechner einige Sekunden. */
  async bereit(): Promise<void> {
    const gl = this.gl, ext = gl.getExtension('KHR_parallel_shader_compile');
    for (const { p, u } of Object.values(this.pr)) {
      while (ext && !gl.isContextLost() && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) await new Promise(gut => setTimeout(gut, 30));
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Shader: ' + (gl.getProgramInfoLog(p) || (gl.getAttachedShaders(p) ?? []).map(h => gl.getShaderInfoLog(h)).join(' ')));
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n)!; }
      await new Promise(gut => setTimeout(gut));
    }
  }
  /** Rechnet der Prozessor statt der Grafikkarte? Dann ist im Browser die Grafikbeschleunigung aus. */
  ohneKarte(): boolean { const gl = this.gl, e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); return /swiftshader|basic render|llvmpipe|software/i.test(n); }
  private target(k: string, w: number, h: number, hdr: boolean): void {
    const gl = this.gl, old = this.t[k]; if (old) { gl.deleteTexture(old.tex); gl.deleteFramebuffer(old.fb); }
    const tex = gl.createTexture()!, fb = gl.createFramebuffer()!; gl.bindTexture(gl.TEXTURE_2D, tex);
    if (hdr && this.half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); this.t[k] = { fb, tex, w, h };
  }
  resize(): void {
    const w = Math.round(1920 * this.quality), h = Math.round(1080 * this.quality); this.canvas.width = w; this.canvas.height = h;
    this.target('img', w, h, false); this.target('add', w, h, true); this.target('nach', w >> 1, h >> 1, false); this.target('weich', w >> 1, h >> 1, true); this.target('u0', 160, 90, true); this.target('u1', 160, 90, true);
    [[480, 270], [160, 90], [64, 36]].forEach(([a, b], i) => { this.target(`b${i}`, a!, b!, true); this.target(`c${i}`, a!, b!, true); });
  }
  private use(k: string, tex: [string, string | WebGLTexture][], nurEffekte = false): Prog['u'] {
    const gl = this.gl, p = this.pr[k]!; gl.useProgram(p.p);
    tex.forEach(([u, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, typeof t === 'string' ? this.tex[t] ?? null : t); gl.uniform1i(p.u[u]!, i); });
    if (p.u.uNL) { // uLH: Höhe über dem Boden, dort liegen Lichtpfütze und Spiegelung
      const L = this.lights.filter(l => !nurEffekte || !(l.ort || l.fest)).sort((a, b) => +!!b.fest - +!!a.fest || b.s - a.s).slice(0, MAX_LIGHTS); gl.uniform1i(p.u.uNL, L.length);
      if (L.length) { gl.uniform4fv(p.u.uL!, L.flatMap(l => [l.x, l.y, l.r, l.s])); gl.uniform3fv(p.u.uLC!, L.flatMap(l => [...l.c])); if (p.u.uLH) gl.uniform1fv(p.u.uLH, L.map(l => l.h ?? 70)); }
    }
    return p.u;
  }
  private full(t: Target | null): void { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : this.canvas.width, t ? t.h : this.canvas.height); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  private batch(b: Batch): void {
    if (!b.n) return; const gl = this.gl, u = this.use('fx', [['uR', 'rauschen'], ['uLa', this.t.la!.tex], ['uE', 'natur_explosion'], ['uF', 'natur_flamme'], ['uS', 'natur_staub'], ['uP', 'natur_spritzer']]); gl.uniform1f(u.uT!, this.time % 600);
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n * FLOATS), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, b.n);
  }
  /** Rauch und Feuer in halber Auflösung, danach in einem Zug über das Ziel gelegt. Kostet ein Viertel, die Mischung des Aufrufers muss danach neu gesetzt werden. */
  private warm = false;
  private weich(b: Batch, ziel: Target, licht: boolean, dazu: Sprite[] = []): void {
    if (!b.n && !dazu.length) return; const gl = this.gl, w = this.t.weich!; gl.bindFramebuffer(gl.FRAMEBUFFER, w.fb); gl.viewport(0, 0, w.w, w.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (licht) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.batch(b); for (const s of dazu) this.sprite(s, 2);
    if (licht) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.use('lage', [['uC', w.tex]]); this.full(ziel);
  }
  /** Liest ein Heldenbild klein aus der Grafikkarte zurück (rund 90 Punkte breit): wo die Figur ist und welche Farbe sie dort hat. Nur einmalig benutzen, das hält die Karte kurz an. */
  probe(i: number): { w: number; h: number; d: Uint8Array; bw: number; bh: number; ax: number; ay: number } | null {
    const gl = this.gl, T = this.heroTex[i], g = this.heroMass.get(i); if (!T || !g) return null; let e = 0; while (g[0] >> (e + 1) >= 80) e++; const w = Math.max(1, g[0] >> e), h = Math.max(1, g[1] >> e), d = new Uint8Array(w * h * 4), alt = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T, e); const gut = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (gut) gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, alt); gl.deleteFramebuffer(fb);
    return gut ? { w, h, d, bw: HB.w, bh: HB.h, ax: HB.x, ay: HB.y } : null;
  }
  private heroMass = new Map<number, [number, number]>(); /** Wo im Bild die Figur steht (links, oben, rechts, unten in Punkten von HB), sofern bekannt. Der leere Rest wird dann gar nicht erst gezeichnet. */ private rahmen = new Map<number, readonly [number, number, number, number]>();
  /** Ausschnitt einer Figur samt Platz für Umriss (Modus 0 und 1) oder aufsteigenden Rauch (Modus 2), passend zu den Reichweiten in FS_HERO. */
  private ausschnitt(s: Sprite, mode: number): number[] {
    const b = this.rahmen.get(+s.f); if (!b) return [0, 0, HB.w, HB.h, HB.x, HB.y]; const [x, o, u] = mode > 1 ? [110, 150 + 190 * (s.aura ?? 0), 30] : [9, 9, 9], x0 = Math.max(0, b[0] - x), y0 = Math.max(0, b[1] - o), x1 = Math.min(HB.w, b[2] + x), y1 = Math.min(HB.h, b[3] + u);
    return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0), HB.x - x0, HB.y - y0];
  }
  /** Lädt ein frisch gezeichnetes Heldenbild in Platz i. */
  heroPic(i: number, c: HTMLCanvasElement, rahmen?: readonly [number, number, number, number]): void {
    const gl = this.gl; this.heroMass.set(i, [c.width, c.height]); if (rahmen) this.rahmen.set(i, rahmen); else this.rahmen.delete(i); gl.activeTexture(gl.TEXTURE0);
    // Plätze hinter der festen Zahl entstehen beim ersten Bild (Spiegel der Königin: HB.n + 200)
    if (!this.heroTex[i]) { gl.bindTexture(gl.TEXTURE_2D, this.heroTex[i] = gl.createTexture()!); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b); }
    gl.bindTexture(gl.TEXTURE_2D, this.heroTex[i]!); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); /* weiche Stufen für den Rauch der Aura */ gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if ((c as Zeichnung).gemalt) this.gemalt.add(i); else this.gemalt.delete(i); const F = (c as Zeichnung).form; if (!F || this.quality < .4) { this.hatForm.delete(i); return; } if ((c as Zeichnung).eng) this.eng.add(i); else this.eng.delete(i); // Richtungen der Flächen für heldlicht.ts
    const b = F(); let t = this.formTex.get(i); gl.activeTexture(gl.TEXTURE0); if (!t) { t = gl.createTexture()!; this.formTex.set(i, t); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, a, w); }
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.hatForm.add(i);
  }
  private formTex = new Map<number, WebGLTexture>(); private hatForm = new Set<number>(); private gemalt = new Set<number>(); private eng = new Set<number>();
  /** Schlagschatten der 3D-Figuren aus ihrem Umriss, je Figur vom stärksten Licht weg. Die runden Schatten am Fuß bleiben. */
  private wurf(s: Sprite): void {
    if (s.ghost || s.kante || s.al < .5 || (s.geg ? s.die > .05 || this.ruhig : s.atlas !== 'hero' || !this.hatForm.has(+s.f))) return; const gl = this.gl, L = this.lights.map(l => { const w = Math.hypot(l.x - s.x, l.y - s.y + 90); return { l, k: clamp1(1 - w / (l.r * 1.6)) ** 1.2 * Math.min(l.s, 2.2) * clamp1((w - 45) / 105) }; }).sort((a, b) => b.k - a.k).slice(0, 2); if (!s.geg && (!L[0] || L[0].k < .04)) return;
    const G = s.geg && GEGNER[s.geg.n]!, K = G && G.f[s.geg!.q < .5 ? s.geg!.a : s.geg!.b]!, u = this.use('wurf', [['uC', s.geg ? `geg_${s.geg.n}_c` : this.eng.has(+s.f) ? this.formTex.get(+s.f)! : this.heroTex[+s.f]!]]);
    if (G && K) { gl.uniform2f(u.uAnk!, K[4], K[5]); gl.uniform2f(u.uSize!, K[2], K[3]); gl.uniform4f(u.uRect!, K[0] / G.w, K[1] / G.h, K[2] / G.w, K[3] / G.h); gl.uniform2f(u.uWeich!, 1 / G.w, 1 / G.h); gl.uniform1f(u.uScl!, s.scale / G.a); gl.uniform1f(u.uSpieg!, s.flip); }
    else { gl.uniform2f(u.uAnk!, HB.x, HB.y); gl.uniform2f(u.uSize!, HB.w, HB.h); gl.uniform4f(u.uRect!, 0, 0, 1, 1); gl.uniform2f(u.uWeich!, 0, 0); gl.uniform1f(u.uScl!, s.scale); gl.uniform1f(u.uSpieg!, 1); } gl.uniform2f(u.uFuss!, s.x, s.z); gl.uniform1f(u.uHoch!, Math.max(-420, s.z - s.y)); /* unter 0: steckt im Boden */ gl.bindVertexArray(this.empty);
    if (G) for (const [a, b, k, nah] of [[.42, .24, .56, 0], [.06, .09, .40, 90], [.03, .05, .85, 26]] as const) { gl.uniform2f(u.uAchse!, a, b); gl.uniform1f(u.uK!, k); gl.uniform1f(u.uNah!, nah); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }   // Mond von hinten links: ein langer weicher Schatten, dazu enge nur von den Füßen und dem Saum (`uNah`: höher Gelegenes wirft dort keinen, sonst liegt ein schwarzer Balken unter der Figur)
    gl.uniform1f(u.uNah!, 0);
    for (const { l, k } of L) { if (k < .04) continue; const hoch = Math.max(60, l.h ?? 110), dx = s.x - l.x, dy = s.z - (l.y + hoch), w = Math.hypot(dx, dy * 1.8) + 1, lang = Math.min(1.15, .35 + w / 900); gl.uniform2f(u.uAchse!, dx / w * lang, (q => Math.abs(q) < .2 ? (q < -.08 ? -.2 : .2) : q)(Math.max(-.42, Math.min(.42, dy * 1.8 / w * lang * .42)))); gl.uniform1f(u.uK!, Math.min(s.geg ? .66 : .85, .3 + k * .7) * (l === L[0]!.l ? 1 : .55)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /** Die Welt hinter den Figuren, klein und weich (`u0`): Echte Gegner nehmen daraus Farbe, Schleier und Randlicht ihrer Stelle an. */
  private umgebung(): void {
    const gl = this.gl, a = this.t.u0!, b = this.t.u1!, im = this.t.img!; gl.disable(gl.BLEND); let u = this.use('copy', [['uC', im.tex]]); gl.uniform2f(u.uDir!, .25 / a.w, .25 / a.h); this.full(a);
    for (let i = 0; i < 2; i++) { u = this.use('blur', [['uC', a.tex]]); gl.uniform2f(u.uDir!, 1 / a.w, 0); this.full(b); u = this.use('blur', [['uC', b.tex]]); gl.uniform2f(u.uDir!, 0, 1 / a.h); this.full(a); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, im.fb); gl.viewport(0, 0, im.w, im.h); gl.enable(gl.BLEND);
  }
  /** Liegen die gerechneten Bilder dieses Gegners in der Grafikkarte? */
  hatGegner(s: string): boolean { const n = gegnerName(s); return !!GEGNER[n] && ['c', 'l', 'v'].every(k => this.tex[`geg_${n}_${k}`]); }
  private gegner(s: Sprite, mode: number): void {
    const gl = this.gl, { n, a, b, q } = s.geg!, G = GEGNER[n]!, A = G.f[a]!, B = G.f[b]!, u = this.use('geg', [['uC', `geg_${n}_c`], ['uL_', `geg_${n}_l`], ['uV', `geg_${n}_v`], ['uR', 'rauschen'], ['uUmg', this.t.u0!.tex]]), sx = s.scale / Math.sqrt(s.sq) / G.a, sy = s.scale * s.sq / G.a, wx = (s.bew?.[0] ?? 0) / sx * s.flip, wy = (s.bew?.[1] ?? 0) / sy, rx = Math.abs(wx) * .5 + 2, ry = Math.abs(wy) * .5 + 2;
    gl.uniform2f(u.uBew!, wx, wy); gl.uniform1f(u.uSchu!, s.geg!.schu ?? 0); gl.uniform1f(u.uGlut!, s.geg!.glut ?? 1); gl.uniform1f(u.uTinte!, BEFALLEN.has(n) ? PAPIER : 0);
    gl.uniform2f(u.uPos!, s.x, s.y); gl.uniform2f(u.uScl!, sx, sy); gl.uniform4f(u.uKa!, Math.min(-A[4], -B[4]) - rx, Math.min(-A[5], -B[5]) - ry, Math.max(A[2] - A[4], B[2] - B[4]) + rx, Math.max(A[3] - A[5], B[3] - B[5]) + ry);
    gl.uniform4f(u.uA!, A[0], A[1], A[2], A[3]); gl.uniform4f(u.uB!, B[0], B[1], B[2], B[3]); gl.uniform2f(u.uAa!, A[4], A[5]); gl.uniform2f(u.uBa!, B[4], B[5]); gl.uniform2f(u.uAtlas!, G.w, G.h); gl.uniform1f(u.uQ!, q); gl.uniform1f(u.uVm!, G.v); gl.uniform1f(u.uFuss!, 1 / G.a);
    gl.uniform1f(u.uNass!, REGEN[this.ort] ?? 0);
    gl.uniform1f(u.uRot!, s.rot); gl.uniform1f(u.uFlip!, s.flip); gl.uniform1f(u.uDim!, this.dim); gl.uniform1f(u.uHi!, s.hi); gl.uniform1f(u.uWh!, s.wh); gl.uniform1f(u.uDie!, s.die); gl.uniform1f(u.uAl!, s.al); gl.uniform4fv(u.uTintC!, s.tint); if (u.uRim) gl.uniform3fv(u.uRim, s.rim);
    gl.uniform3fv(u.uTint!, this.tint); gl.uniform3fv(u.uMond!, this.mond); gl.uniform3fv(u.uWet!, this.ruhig ? [0, 0, 0] : this.wetter); gl.uniform1i(u.uMode!, mode); gl.bindVertexArray(this.empty); if (mode) { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return; }
    gl.colorMask(true, true, true, false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.colorMask(false, false, false, true); gl.uniform1i(u.uMode!, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.colorMask(true, true, true, true); // Die Kennung in der Deckkraft (siehe FS_POST) hart, ein weicher Rand sähe dort aus wie der Held
  }
  /** Held oder Boss: Figuren mit kräftiger Aura bleiben auch mitten in Effekten lesbar. */
  private wichtig(s: Sprite): boolean { return s.atlas === 'hero' && !s.ghost && (s.aura ?? 0) >= .3; }
  /** Deckkraft als Kennung für die Einschlagbilder: Held und Gefährten (.5) bleiben farbig, Bosse werden wie alle Gegner schwarze Umrisse mit farbiger Kontur (.57, solange das Blatt verbrennt). */
  private kennung(s: Sprite): number { return this.impact[2] && this.wichtig(s) && !s.left ? this.rest ? .57 : 1 : .5; }
  /** Wie hell Effekte die Umgebung einer Figur gerade machen, 0..1. */
  private hellUm(s: Sprite): number {
    const y = s.y - 210 * s.scale; let h = Math.max(...this.wetter) * .6; for (const l of this.lights) { if (l.fest) continue; const q = 1 - Math.hypot(l.x - s.x, (l.y - y) * 1.2) / (l.r * 1.1); if (q > 0) h += q * l.s * Math.max(...l.c) * (l.r > 500 ? .6 : .15); } return Math.min(1, Math.max(0, h - .22));
  }
  private sprite(s: Sprite, mode: number, kennung = .5): void {
    if (s.geg) return this.gegner(s, mode);
    const gl = this.gl, H = s.atlas === 'hero', pack = FIGUREN.find(k => this.atlas[k]!.f[s.f]) ?? 'fig', A = H ? { w: HB.w, h: HB.h, f: { [s.f]: this.ausschnitt(s, mode) } } as Atlas : this.atlas[pack]!, f = A.f[s.f]; if (!f) return;
    if (H && (s.al <= .003 || mode === 1 && s.hi <= .004 && (s.aura ?? 0) <= .01)) return;
    const u = H ? this.use('hero', [['uC', this.heroTex[+s.f]!], ['uR', 'rauschen'], ['uF', this.formTex.get(+s.f) ?? this.heroTex[+s.f]!]]) : this.use('fig', FIG[pack]);
    const f1 = (n: string, v: number) => { if (u[n]) gl.uniform1f(u[n]!, v); }, f2 = (n: string, a: number, b: number) => { if (u[n]) gl.uniform2f(u[n]!, a, b); };
    f2('uPos', s.x, s.y); f2('uAt', f[0], f[1]); f2('uSize', f[2], f[3]); f2('uAnk', f[4], f[5]); f2('uAtlas', A.w, A.h); f2('uScl', s.scale / Math.sqrt(s.sq), s.scale * s.sq);
    f1('uRot', s.rot); f1('uFlip', s.flip); f1('uDim', this.dim); f1('uHi', s.hi); f1('uWh', s.wh); f1('uDie', s.die); f1('uAl', s.al); f1('uLeft', s.left ? 1 : 0); f1('uGhost', s.ghost); f1('uAura', s.aura ?? 0); f1('uStill', s.weiss ? 1 : 0); if (u.uAuraM) gl.uniformMatrix3fv(u.uAuraM, true, s.auraM ?? EINS); if (H) { f1('uHell', this.wichtig(s) ? this.hellUm(s) : 0); f1('uT', this.time % 600); f1('uForm', this.hatForm.has(+s.f) ? 1 : 0); f1('uGemalt', this.gemalt.has(+s.f) ? 1 : 0); } // bei 'fig' ist uT eine Textur
    if (H) { gl.uniform4fv(u.uKante!, s.kante ?? [0, 0, 0, 0]); gl.uniform3fv(u.uGlueht!, s.glueht ?? [0, 0, 0]); }
    if (u.uTintC) gl.uniform4fv(u.uTintC, s.tint); if (u.uRim) gl.uniform3fv(u.uRim, s.rim); if (u.uMode) gl.uniform1i(u.uMode, mode);
    // Der Held bekommt im Bild eine eigene Kennung (Deckkraft .5), damit er in Einschlagbildern farbig bleibt.
    if (H && !mode) { gl.blendColor(0, 0, 0, kennung); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (H && !mode) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  private get lb(): [string, WebGLTexture][] { return [['uLa', this.t.la!.tex], ['uLb', this.t.lb!.tex]]; }
  /** Krähen an den echten Orten, gleiche 13 Zahlen wie `kul`, zwei Tiefen: 0 sitzt hinter den Figuren, 1 fliegt davor. */
  readonly vogel: number[][] = [[], []];
  private voegel(n: number): void {
    const a = this.vogel[n]!; if (!a.length || !this.tex.kraehe) return; const gl = this.gl, u = this.use('vogel', [['uC', 'kraehe'], ...this.lb]);
    gl.uniform2f(u.uAtlas!, 975, 520); gl.uniform1f(u.uT!, 0); gl.uniform1f(u.uDim!, this.dim); gl.uniform3fv(u.uTint!, this.tint); gl.uniform4fv(u.uSt!, new Array(12).fill(0));
    gl.bindVertexArray(this.kvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.kvbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, a.length / 13);
  }
  private kulisse(n: number): void {
    const a = this.kul[n]!; if (!a.length) return; const gl = this.gl, satz = KULISSEN[this.ort], A = this.atlas[satz]!, u = this.use('kul', [...KUL[satz], ...this.lb]);
    gl.uniform2f(u.uAtlas!, A.w, A.h); gl.uniform1f(u.uT!, this.time % 3600); gl.uniform1f(u.uDim!, this.dim); gl.uniform3fv(u.uTint!, this.tint); gl.uniform4fv(u.uSt!, [0, 1, 2].flatMap(i => this.stoss[i] ?? [0, 0, 0, 0]));
    gl.bindVertexArray(this.kvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.kvbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, a.length / 13);
  }
  private nebel(y0: number, y1: number, v: number, k: number): void { if (this.ort === 'hoehle' || this.ort === 'schlaf') return; /* in der Kerzenhöhle bewegt sich nur das Feuer, im schlafenden Schloss nur der Staub */ const u = this.use('nebel', [['uN', 'rauschen'], ...this.lb]); this.gl.uniform1f(u.uT!, this.time % 3600); this.gl.uniform1f(u.uDim!, this.dim); this.gl.uniform4f(u.uB!, y0, y1, v, this.hatPlatz(this.ort) ? k * .55 : k); /* die echten Orte haben ihren Dunst schon im Bild */ this.gl.uniform3fv(u.uMond!, this.mond); const gl = this.gl, t = this.t.img!, h = t.h / 1080; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.floor((1080 - y1) * h), t.w, Math.ceil((y1 - y0) * h) + 1); this.full(t); gl.disable(gl.SCISSOR_TEST); }
  private dunst(k: number): void { const gl = this.gl, u = this.use('dunst', [['uS', this.arena.dunstBild], ['uN', 'rauschen'], ['uLa', this.t.la!.tex]]); gl.uniform1f(u.uT!, this.time % 600); gl.uniform1f(u.uK!, k); gl.uniform1f(u.uDim!, this.dim); gl.uniform3fv(u.uTint!, this.tint); this.full(this.t.img!); }
  /** Liegt für diesen Ort eine fotorealistische Kulisse bereit? */
  hatPlatz(o: string): boolean { return LAGEN.every(l => this.tex[`platz_${o}_${l}`]); }
  private platz(): void {
    const gl = this.gl, b = `platz_${this.ort}_`, u = this.use('platz', [['uC', b + 'c'], ['uM', b + 'm'], ['uF', b + 'f'], ['uH', b + 'h'], ['uP', b + 'p'], ['uQ', b + 'q'], ['uNo', b + 'n'], ['uW', b + 'w'], ['uN', 'rauschen'], ['uSp', this.t.ls!.tex], ['uLw', this.t.lw!.tex], ['uSpur', this.arena.spurBild], ...this.lb]); gl.uniform4f(u.uPar!, this.cam.x, this.cam.y, this.cam.z, 0); gl.uniform3f(u.uPar2!, this.cam.dx, this.cam.dy, STAFFEL[this.ort] ?? 1); gl.uniform1f(u.uSpurK!, this.impact[2] && !this.rest ? 0 : 1); /* in Impact-Bildern stünden Lachen als helle Flecken da */
    // Jedes Licht eines Effekts verteilt sich auf die zwei nächsten Schattenlichter: Kleine bleiben örtlich, große erhellen den ganzen Platz
    const E = LICHTX.map(() => [0, 0, 0]), W = (this.ruhig ? [0, 0, 0] : this.wetter.slice()) as [number, number, number], hell = (HELL[this.ort] ?? 1) * (this.ruhig ? .5 : 1);
    for (const l of this.lights) { if (l.ort || l.fest || l.s <= 0) continue; const k = l.s * Math.min(1.9, (l.r / 620) ** 1.4) * .62, x = Math.min(LICHTX[5]!, Math.max(LICHTX[0]!, l.x)); let i = 0; while (i < 4 && x > LICHTX[i + 1]!) i++; const q = (x - LICHTX[i]!) / (LICHTX[i + 1]! - LICHTX[i]!), hint = this.ruhig ? 0 : Math.max(0, l.s * Math.min(1.4, l.r / 900) - .7) * .65;
      for (let j = 0; j < 3; j++) { E[i]![j]! += k * (1 - q) * l.c[j]!; E[i + 1]![j]! += k * q * l.c[j]!; W[j]! += hint * l.c[j]!; } }
    const summe = Math.max(...[0, 1, 2].map(j => E.reduce((a, e) => a + e[j]!, 0))), weich = 1 / (1 + .16 * summe), wm = 1 / (1 + .5 * Math.max(...W));
    this.feld = E.flatMap(e => e.map(x => x * weich * hell)); gl.uniform1fv(u.uLx!, LICHTX); gl.uniform3fv(u.uE!, this.feld); this.himmel = W.map(x => x * wm); gl.uniform3fv(u.uWet!, this.himmel); gl.uniform1f(u.uT!, this.time % 600); gl.uniform1f(u.uDim!, this.dim); gl.uniform1f(u.uWind!, 1); gl.uniform1f(u.uRegen!, REGEN[this.ort] ?? 0); gl.uniform1f(u.uSchnee!, SCHNEE[this.ort] ?? 0); gl.uniform3fv(u.uTint!, this.tint); gl.uniform4fv(u.uSt!, [0, 1, 2].flatMap(i => this.stoss[i] ?? [0, 0, 0, 0]));
    const q = LUFT[this.ort]!, F = [0, 1, 2, 3, 4].map(i => q.fenster?.[i] ?? [0, 0, 0, 0, 0, 0, 0]); gl.uniform3fv(u.uMo!, q.ton.map(x => x * q.mond * this.licht)); gl.uniform4f(u.uWut!, ...this.wut, this.wutK); gl.uniform1f(u.uWarm!, q.warm * this.lampen * this.licht); this.buehne(u as Record<string, WebGLUniformLocation>); gl.uniform3fv(u.uDunst!, q.dunst); gl.uniform3fv(u.uStrahl!, q.strahl ?? q.fensterLicht ?? [0, 0, 0]);
    gl.uniform4f(u.uLuft!, q.dicht, q.hoch, this.ruhig ? q.zug * .4 : q.zug, 0); gl.uniform4f(u.uStr!, q.neig ?? 0, q.mitte ?? 0, q.breit ?? 1, q.strahl ? 1 : 0); gl.uniform4fv(u.uFe!, F.flatMap(f => f.slice(0, 4))); gl.uniform3fv(u.uFd!, F.flatMap(f => f.slice(4)));
    const sh = this.shadows.slice(0, MAX_SHADOWS); gl.uniform1i(u.uNS!, sh.length); if (sh.length) gl.uniform4fv(u.uS!, sh.flat()); this.full(this.t.img!);
  }
  /** Held und Boss für `buehne()` in FS_PLATZ: Mitte, Ausdehnung, Farbe ihres Leuchtens, Stärke und Fußpunkt. Läuft der Figur weich nach. */
  private bu = [0, 1].map(() => ({ q: [0, 0, 1, 1], f: [0, 0, 0], y: 0, k: 0 })); private buT = 0;
  private buehne(u: Record<string, WebGLUniformLocation>): void {
    const gl = this.gl, dt = Math.max(0, Math.min(.1, this.time - this.buT)), hero = this.sprites.filter(s => s.atlas === 'hero' && !s.ghost && s.al > .2 && (s.aura ?? 0) > 0); this.buT = this.time;
    this.bu.forEach((b, i) => {
      const s = hero.filter(s => i ? +s.f > HB.n && +s.f < HB.n + 74 : +s.f < HB.n).sort((a, c) => (c.aura ?? 0) * c.al - (a.aura ?? 0) * a.al)[0], e = b.k < .02 ? 1 : 1 - Math.exp(-dt * 9);
      if (s) {
        const R = this.rahmen.get(+s.f) ?? [HB.x - 95, HB.y - 260, HB.x + 95, HB.y], w = (R[2] - R[0]) / 2 * s.scale, h = (R[3] - R[1]) / 2 * s.scale, M = s.auraM ?? EINS, C = s.weiss ? [.5, .56, .72] : [0, 1, 2].map(j => Math.max(0, M[j * 3]! * .42 + M[j * 3 + 1]! * .16 + M[j * 3 + 2]!)), g = Math.max(.01, ...C);
        const ziel = [s.x + ((R[0] + R[2]) / 2 - HB.x) * s.scale, s.y + ((R[1] + R[3]) / 2 - HB.y) * s.scale, Math.min(330, w + 120), Math.min(420, h + 130)], kf = Math.min(1, .35 + (s.aura ?? 0)) * s.al * .55;
        b.q = b.q.map((v, j) => v + (ziel[j]! - v) * e); b.f = b.f.map((v, j) => v + (C[j]! / g * kf - v) * e); b.y += (s.z - b.y) * e;
      } else b.f = b.f.map(v => v * (1 - e));
      b.k += ((s ? 1 : 0) - b.k) * (1 - Math.exp(-dt * 4)); if (dt === 0 && s) b.k = 1;
    });
    const an = this.impact[2] ? 0 : 1; gl.uniform4fv(u.uBu!, this.bu.flatMap(b => b.q)); gl.uniform3fv(u.uBf!, this.bu.flatMap(b => b.f.map(v => v * an))); gl.uniform2fv(u.uBy!, this.bu.flatMap(b => [b.k * an, b.y]));
  }
  private feld: number[] = new Array(18).fill(0); private himmel: number[] = [0, 0, 0];
  /** Spiegelbild in Pfützen und auf nassem Boden, vor den Figuren gezeichnet. */
  private spiegel(s: Sprite): void {
    if (s.ghost || s.kante || s.al < .5 || s.die > .05 || s.atlas === 'fig' || s.z - s.y > 260) return; const gl = this.gl, G = s.geg && GEGNER[s.geg.n], K = G && G.f[s.geg!.q < .5 ? s.geg!.a : s.geg!.b]; if (s.geg && !K || !s.geg && !this.heroTex[+s.f]) return;
    const u = this.use('spiegel', [['uC', s.geg ? `geg_${s.geg.n}_c` : this.heroTex[+s.f]!], ['uNo', `platz_${this.ort}_n`], ['uLa', this.t.la!.tex]]), H = !G || !K;
    gl.uniform2f(u.uAnk!, H ? HB.x : K[4], H ? HB.y : K[5]); gl.uniform2f(u.uSize!, H ? HB.w : K[2], H ? HB.h : K[3]); gl.uniform4f(u.uRect!, ...(H ? [0, 0, 1, 1] : [K[0] / G.w, K[1] / G.h, K[2] / G.w, K[3] / G.h]) as [number, number, number, number]); gl.uniform2f(u.uWeich!, H ? 0 : 1 / G.w, H ? 0 : 1 / G.h);
    const M = s.auraM ?? [1, 0, 0, 0, 1, 0, 0, 0, 1], c = [.42, .16, 1], k = (s.aura ?? 0) * (s.weiss ? 0 : .5); gl.uniform3fv(u.uAura!, [0, 1, 2].map(i => k * Math.max(0, M[i * 3]! * c[0]! + M[i * 3 + 1]! * c[1]! + M[i * 3 + 2]! * c[2]!)));
    gl.uniform1f(u.uScl!, H ? s.scale : s.scale / G.a); gl.uniform1f(u.uSpieg!, H ? 1 : s.flip); gl.uniform2f(u.uFuss!, s.x, s.z); gl.uniform1f(u.uHoch!, Math.max(-420, s.z - s.y)); gl.uniform2f(u.uAchse!, 0, .92); gl.uniform1f(u.uK!, .85); gl.uniform1f(u.uT!, LUFT[this.ort]!.zug ? this.time % 600 : 0); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  private fuss(): void {
    const k = (NEBEL[this.ort] ?? 0) * (this.ruhig ? .3 : .5); if (!k || !this.shadows.length) return; const gl = this.gl, u = this.use('fuss', [['uN', 'rauschen'], ['uLa', this.t.la!.tex]]), S = this.shadows.slice(0, 10); gl.uniform1i(u.uNS!, S.length); gl.uniform4fv(u.uS!, S.flat()); gl.uniform1f(u.uT!, this.time % 600); gl.uniform1f(u.uK!, Math.min(.62, k)); gl.uniform3fv(u.uDunst!, LUFT[this.ort]!.dunst);
    const t = this.t.img!, h = t.h / 1080; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.floor(130 * h), t.w, Math.ceil(520 * h)); this.full(t); gl.disable(gl.SCISSOR_TEST);
  }
  private vordergrund(): void {
    const b = `platz_${this.ort}_v`; if (!this.tex[b]) return; const gl = this.gl, u = this.use('vorn', [['uC', b], ['uLa', this.t.la!.tex]]), k = this.ruhig ? .3 : 1; gl.uniform1fv(u.uLx!, LICHTX); gl.uniform3fv(u.uE!, this.feld); gl.uniform3fv(u.uWet!, this.himmel); gl.uniform3fv(u.uMond!, this.mond); gl.uniform1f(u.uT!, this.time % 600); gl.uniform1f(u.uDim!, this.dim); gl.uniform1f(u.uWiegt!, (WIEGT[this.ort] ?? 0) * k);
    gl.uniform4f(u.uCam!, this.cam.x, this.cam.y, this.cam.z, 0); gl.uniform2f(u.uCam2!, this.cam.dx, this.cam.dy); this.full(this.t.img!);
  }
  /** Bosskampf nach der Hälfte (`wende.ts`): Farbe, die Lampen, Mond und Dunst annehmen, wie stark (0 bis 1) und wie hell das Licht des Orts überhaupt ist (1 = Ruhe). */ wut: V3 = [1, 1, 1]; wutK = 0; licht = 1;
  /** Wie hell die gerechneten Lampen und Fenster des Orts gerade brennen (1 = Ruhe), stellt `world.ts` ein. */ lampen = 1;
  begin(time: number): void { this.front.weich ??= new Batch(); this.add.weich ??= new Batch(); this.time = time; this.lights = []; this.shadows = []; this.sprites = []; this.img.clear(); this.front.clear(); this.add.clear(); this.lines.clear(); this.dim = 0; this.impact = [0, 0, 0, 0]; this.hieb = []; this.schnitt = []; this.waves = []; this.ab = 0; this.gegen[3] = 0; this.stille[3] = 0; this.grau = 0; this.nachK = 0; this.rest = 0; this.merke = false; this.wetter = [0, 0, 0];
    if (!this.warm) { this.warm = true; for (const b of [this.front, this.add]) b.box(K.BUCH, -9e3, 0, 90, 90, 1, 1, [0, 0, 0, 0], [0, 0, 0]); } /* einmal außerhalb des Bilds, sonst übersetzt der Treiber erst mitten in der ersten Explosion */ }
  end(): void {
    const gl = this.gl; gl.disable(gl.BLEND); this.arena.schritt(this.time, this.pr, this.tex.rauschen ?? null, this.empty, this.ort, this.stoss);
    let u = this.use('licht', []); gl.uniform1i(u.uMode!, 0); this.full(this.t.la!); gl.uniform1i(u.uMode!, 1); this.full(this.t.lb!); const platz = this.hatPlatz(this.ort);
    if (platz) { u = this.use('licht', [], true); gl.uniform1i(u.uMode!, 0); this.full(this.t.lw!); } gl.uniform1i(u.uMode!, 2); this.full(this.t.ls!);
    if (platz) this.platz(); else {
    const b0 = `boden_${this.ort === 'kueste' ? 'wald' : this.ort === 'gang' || this.ort === 'thronsaal' || this.ort === 'ballsaal' ? 'schloss' : this.ort === 'theater' || this.ort === 'speicher' ? 'wald' : this.ort === 'hoelle' || this.ort === 'gruft' ? 'hoehle' : this.ort === 'winter' || this.ort === 'hohlweg' || this.ort === 'dorn' || this.ort === 'teich' || this.ort === 'birken' || this.ort === 'rosen' || this.ort === 'brunnen' || this.ort === 'machandel' || this.ort === 'dorf' ? 'wald' : this.ort}_`; u = this.use('world', [['uC', b0 + 'c'], ['uT_', b0 + 't'], ['uL_', b0 + 'l'], ['uX', b0 + 'x'], ['uY', b0 + 'y'], ['uG', b0 + 'g'], ['uSp', this.t.ls!.tex], ['uN', 'rauschen'], ['uSpur', this.arena.spurBild], ...this.lb]); gl.uniform1f(u.uSpurK!, this.impact[2] && !this.rest ? 0 : 1); /* in Impact-Bildern stünden Lachen als helle Flecken da */
    gl.uniform1f(u.uT!, this.ort === 'hoehle' || this.ort === 'schlaf' ? 0 : this.time % 600); gl.uniform1f(u.uDim!, this.dim); gl.uniform1f(u.uNb!, this.ort === 'hoehle' || this.ort === 'schlaf' ? 0 : 1); gl.uniform3fv(u.uTint!, this.tint);
    const sh = this.shadows.slice(0, MAX_SHADOWS); gl.uniform1i(u.uNS!, sh.length); if (sh.length) gl.uniform4fv(u.uS!, sh.flat());
    this.full(this.t.img!); }
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); // Kulissen zaehlen im Impact-Frame nicht als Figur
    this.kulisse(0); this.nebel(60, 420, 16, .95); this.kulisse(1); this.nebel(170, 520, 22, .80); this.kulisse(2); this.voegel(0);
    if (this.impact[2] && !this.rest) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); /* Risse im Boden gehören nur im Einschlagbild zu den Umrissen */ this.batch(this.img); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (!this.impact[2] || this.rest) { gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.dunst(.92); }
    const sp = this.sprites.slice().sort((a, b) => a.z - b.z); if (sp.some(s => s.geg)) this.umgebung(); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); for (const s of sp) this.wurf(s); if (platz && (!this.impact[2] || this.rest)) for (const s of sp) this.spiegel(s); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const s of sp) { if (s.ghost > 1) gl.colorMask(true, true, true, false); /* Wischfahnen zählen nicht als Figur, sonst bekommen sie seinen Umriss */ if (this.wichtig(s) && (!this.impact[2] || this.rest)) { gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.sprite(s, 3); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } this.sprite(s, 0, s.tint[3] > .99 ? 0 : this.kennung(s)); /* ein Schattenriss (Hexe) zählt nicht als Figur, sonst bekommt er einen Rand und steht vor dem Feuer */ if (s.ghost > 1) gl.colorMask(true, true, true, true); } /* Impact-Frames zeigen nur Umrisse, kein Rauch davor */ if (!this.impact[2] || this.rest) { gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); /* Rauch und Splitter zählen nicht als Figur, sonst dämpfen sie das Feuer dahinter und bekommen den Umriss des Helden */ this.weich(this.front.weich!, this.t.img!, false); this.batch(this.front); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); let davor = false; for (const s of sp) if (!s.ghost) { if (s.vorn) this.sprite({ ...s, al: s.al * s.vorn }, 0, .4); else if (s.atlas === 'hero' && s.tint[3] < .99 && (this.front.weich!.n || this.front.n && ((davor ||= this.wichtig(s)) && s.aura === undefined || this.wichtig(s)))) /* auch Dinge, die vor der Figur liegen (Ranke, Kette), sonst verschwänden sie unter ihr */ this.sprite({ ...s, al: s.al * (this.gemalt.has(+s.f) ? .84 : .88) }, 0, this.kennung(s)); /* Rauch und Staub legen sich nur dünn über die gezeichneten Figuren, am wenigsten über den Helden, ihr Schwarz bleibt schwarz */ } } gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); if (!this.impact[2] || this.rest) { if (platz) this.fuss(); this.dunst(this.ruhig ? .08 : .15); } this.kulisse(3); this.voegel(1); if (platz && (!this.impact[2] || this.rest)) this.vordergrund(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const ad = this.t.add!; gl.bindFramebuffer(gl.FRAMEBUFFER, ad.fb); gl.viewport(0, 0, ad.w, ad.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); this.batch(this.lines); gl.blendEquation(gl.FUNC_ADD); this.batch(this.add); this.weich(this.add.weich!, ad, true, sp.filter(s => s.atlas === 'hero' && !s.ghost && (s.aura ?? 0) > .01)); gl.viewport(0, 0, ad.w, ad.h);
    for (const s of sp) if (!s.ghost) this.sprite(s, 1);
    gl.disable(gl.BLEND); let src = ad;
    for (let i = 0; i < 3; i++) {
      const b = this.t[`b${i}`]!, c = this.t[`c${i}`]!; u = this.use('copy', [['uC', src.tex]]); gl.uniform2f(u.uDir!, .5 / b.w, .5 / b.h); this.full(b);
      u = this.use('blur', [['uC', b.tex]]); gl.uniform2f(u.uDir!, 1 / b.w, 0); this.full(c); u = this.use('blur', [['uC', c.tex]]); gl.uniform2f(u.uDir!, 0, 1 / b.h); this.full(b); src = b;
    }
    if (this.merke) { const a = this.t.img!, b = this.t.nach!; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.fb); gl.blitFramebuffer(0, 0, a.w, a.h, 0, 0, b.w, b.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); }
    u = this.use('post', [['uNach', this.t.nach!.tex], ['uI', this.t.img!.tex], ['uA', ad.tex], ['uB1', this.t.b0!.tex], ['uB2', this.t.b1!.tex], ['uB3', this.t.b2!.tex], ['uR', 'rauschen']]);
    gl.uniform4f(u.uCam!, this.cam.x, this.cam.y, this.cam.z, 0); gl.uniform3f(u.uCam2!, this.cam.dx, this.cam.dy, 0); gl.uniform4fv(u.uImpact!, this.impact); gl.uniform3fv(u.uImpC!, this.impactC); gl.uniform1i(u.uArt!, this.art); gl.uniform1f(u.uWinkel!, this.winkel); gl.uniform4fv(u.uGegen!, this.gegen); { const V = this.impact[2] && !this.rest ? undefined : sp.find(s => s.vorn && !s.ghost); gl.uniform1f(u.uVorn!, V?.vorn ? V.vorn * V.al : 0); gl.uniform3fv(u.uVornC!, V?.rim ?? [1, 1, 1]); } gl.uniform4fv(u.uStille!, this.stille); gl.uniform1f(u.uGrau!, this.grau); gl.uniform1f(u.uNachK!, this.nachK); gl.uniform1f(u.uRest!, this.rest); gl.uniform3fv(u.uNachC!, this.nachC); gl.uniform4fv(u.uHieb!, [0, 1].flatMap(i => this.hieb[i] ?? [0, 0, 0, 0])); gl.uniform1f(u.uHiebT!, this.hiebZeit); gl.uniform4fv(u.uSchnitt!, [0, 1].flatMap(i => this.schnitt[i] ?? [0, 0, 0, 0])); gl.uniform1f(u.uAb!, this.ab); gl.uniform4fv(u.uWave!, [0, 1, 2, 3].flatMap(i => this.waves[i] ?? [0, 0, 0, 0])); gl.uniform1f(u.uFade!, this.fade); gl.uniform1f(u.uDark!, this.dark); this.full(null);
  }
}
