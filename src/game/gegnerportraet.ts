/** Hinterhalt: Die fotorealistischen Gegner aus dem Kampf treten als Schattenrisse hinter den Stämmen hervor, erst dann fällt Licht auf sie.
 *  Eine einzige Leinwand mit eigenem Zeichner. Von jedem Atlas kommen nur Ruhe und Gang in die Grafikkarte, entpackt wird nebenher: So stockt nichts, während der Bildschirm schon steht. */
import { BILD, bitmap } from './assets.ts';
import { GEGNER, gegnerBild, gegnerName, type GegBild } from './gegnerbild.ts';
type Kasten = [x: number, y: number, w: number, h: number, ax: number, ay: number];
interface Blatt { t: WebGLTexture[]; f: Record<string, Kasten>; w: number; h: number; hoch: number; gang: boolean }
interface Figur { n: string; id: string; x: number; y: number; k: number; phase: number; ab: number }
/** Wo sie am Ende stehen (Fuß, bei 1920 Breite) und wie groß, die Hinteren zuerst. */
const PLAETZE: Record<number, [x: number, y: number, k: number][]> = { 1: [[1000, 1015, 1.12]], 2: [[1170, 965, .94], [780, 1025, 1.1]], 3: [[960, 950, .88], [1200, 1005, .94], [660, 1030, 1.06]], 4: [[870, 940, .80], [1130, 945, .82], [1270, 1015, .92], [620, 1030, 1]], 5: [[830, 935, .76], [1050, 930, .74], [1270, 950, .80], [1080, 1025, .92], [630, 1035, .96]] };
/** Auftritt in Sekunden: so lange geht einer, so viel später kommt der Nächste, so lange braucht das Licht. */
const GEHT = 2.7, ABSTAND = .4, LICHT = 1.5;
const VS = `#version 300 es
uniform vec4 uO,uK; out vec2 vK,vP; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vK=mix(uK.xy,uK.zw,q); vP=uO.xy+vK*uO.zw; gl_Position=vec4(vP.x/960.-1.,1.-vP.y/540.,0.,1.); }`;
/** Schieben zwischen zwei Bildern wie in `FS_GEG`, das Licht dagegen gehört nur diesem Wald: rot von hinten, wenig von vorn. */
const FS = `#version 300 es
precision highp float; in vec2 vK,vP; out vec4 o; uniform sampler2D uC,uL,uV; uniform vec4 uA,uB; uniform vec2 uAa,uBa,uAtlas; uniform float uQ,uVm,uAl,uHell,uAn,uZeit,uFuss,uPx;
vec4 hol(sampler2D t,vec2 k,vec4 f,vec2 an){ vec2 p=k+an; if(p.x<.5||p.y<.5||p.x>f.z-.5||p.y>f.w-.5) return vec4(0.); return texture(t,(f.xy+p)/uAtlas); }
vec2 weg(vec2 k){ vec2 p=clamp(k+uAa,vec2(2.),uA.zw-2.), g=texture(uV,(uA.xy+p)/uAtlas).rg, m=dot(g,g)>0.?g*255./127.5-1.:vec2(0.); m*=-abs(m)*uVm; return m*step(.04,max(abs(m.x),abs(m.y))); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
void main(){ vec2 m=weg(vK); if(uQ>.001) for(int i=0;i<5;i++) m=mix(m,weg(vK-m*uQ),i<3?1.:.5);
  vec2 a_=vK-m*uQ,b_=vK+m*(1.-uQ); float qb=smoothstep(.62,1.,uQ); vec4 A=hol(uC,a_,uA,uAa),B=hol(uC,b_,uB,uBa); float wa=A.a*(1.-qb),wb=B.a*qb,a=wa+wb; if(a<.01) discard;
  vec3 C=(A.rgb*A.rgb*wa+B.rgb*B.rgb*wb)/a, l=(hol(uL,a_,uA,uAa).rgb*wa+hol(uL,b_,uB,uBa).rgb*wb)/a; float hint=clamp(1.-l.r-l.g-l.b,0.,1.);
  vec3 E=l.r*vec3(1.05,.62,.48)*(.55+.75*uAn)+l.g*vec3(1.,.26,.15)*(.30+.35*uAn)+hint*vec3(1.75,.36,.20)*(1.+.5*uAn); vec3 c=C*E*2.5+C*l.b*1.5; c*=c/(c+.016); c/=1.+.5*max(c.r,max(c.g,c.b));
  // Rand im Gegenlicht: von oben am stärksten, zum Boden hin keiner
  float w=2.4*uPx, eo=1.-hol(uC,a_+vec2(-.2,-1.)*w,uA,uAa).a, es=1.-.5*(hol(uC,a_+vec2(-1.,-.2)*w,uA,uAa).a+hol(uC,a_+vec2(1.,-.2)*w,uA,uAa).a), hoch=smoothstep(20.,300.,uFuss-vP.y);
  vec3 rand=vec3(1.,.20,.09)*(eo*.9+es*.55)*hoch; vec3 dunkel=vec3(.007,.002,.002)+C*vec3(.03,.008,.006);
  c=mix(dunkel+rand*.16,c+rand*(.55+.4*uAn),uHell);
  // Die Füße stehen im roten Dunst
  float d=smoothstep(125.,-15.,uFuss-vP.y)*(.35+.6*ns(vP*vec2(.006,.014)+vec2(uZeit*.22,0.))); c=mix(c,vec3(.030,.004,.005),clamp(d,0.,.9));
  a*=uAl; o=vec4(sqrt(max(c,0.))*a,a); }`;
const FS_BODEN = `#version 300 es
precision highp float; in vec2 vK,vP; out vec4 o; uniform float uAl; void main(){ float r=length(vK); o=vec4(0.,0.,0.,uAl*.9*pow(max(0.,1.-r),1.4)); }`;
const glatt = (a: number, b: number, x: number): number => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

export class Rotte {
  readonly canvas = document.createElement('canvas'); private gl: WebGL2RenderingContext | null; private p: WebGLProgram | null = null; private boden: WebGLProgram | null = null; private orte = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private blatt = new Map<string, Blatt>(); private figuren: Figur[] = []; private seit = 0; private lauf = 0; private bereit = false;
  constructor(quality: number) { this.canvas.width = Math.round(1920 * quality); this.canvas.height = Math.round(1080 * quality); this.canvas.className = 'rotte'; this.gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true }); }
  private prog(fs: string): WebGLProgram { const gl = this.gl!, p = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error('rotte: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); this.orte.set(p, new Map()); return p; }
  private u(p: WebGLProgram, n: string): WebGLUniformLocation | null { const m = this.orte.get(p)!; if (!m.has(n)) m.set(n, this.gl!.getUniformLocation(p, n)); return m.get(n)!; }
  /** Holt die Bilder und lässt sie auftreten, sobald alle da sind. */
  async kommt(ids: string[]): Promise<void> {
    const gl = this.gl, lauf = ++this.lauf; this.bereit = false; this.seit = 0; if (!gl) return; if (!this.p) { this.p = this.prog(FS); this.boden = this.prog(FS_BODEN); gl.bindVertexArray(gl.createVertexArray()); }
    const da = ids.filter(id => GEGNER[gegnerName(id)] && BILD[`geg_${gegnerName(id)}_c`]).slice(0, 5), P = PLAETZE[da.length] ?? [];
    for (const n of new Set(da.map(gegnerName))) { const b = await this.lade(n, () => lauf === this.lauf); if (lauf !== this.lauf) return; if (b) this.blatt.set(n, b); }
    // Wer vorn steht, kommt zuletzt an; gleiche Gegner sind im Ablauf versetzt
    this.figuren = da.map((id, i) => ({ id, n: gegnerName(id), x: P[i]![0], y: P[i]![1], k: P[i]![2] * 2.1 * (280 / this.blatt.get(gegnerName(id))!.hoch) ** .35, phase: i * .37 % 1, ab: i * ABSTAND })); this.bereit = true;
  }
  private async lade(n: string, gilt: () => boolean): Promise<Blatt | null> {
    const gl = this.gl!, G = GEGNER[n]!, namen = Object.keys(G.f).filter(k => /^[rgh]\d/.test(k)), zw = Math.max(...namen.map(k => G.f[k]![2])) + 8, zh = Math.max(...namen.map(k => G.f[k]![3])) + 8, S = Math.ceil(Math.sqrt(namen.length * zh / zw)), W = S * zw, H = Math.ceil(namen.length / S) * zh, t: WebGLTexture[] = [], f: Record<string, Kasten> = {};
    const weg = (): null => { t.forEach(x => gl.deleteTexture(x)); return null; };
    for (const [s, k] of [['c', 1], ['l', 2], ['v', 4]] as const) {
      const b = await bitmap(BILD[`geg_${n}_${s}`]!); if (!gilt()) { b.close(); return weg(); }
      const x = gl.createTexture()!; t.push(x); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W / k, H / k); for (const [a, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, a, w);
      const teile = await Promise.all(namen.map(m => { const q = G.f[m]!; return createImageBitmap(b, q[0] / k, q[1] / k, q[2] / k, q[3] / k, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); })); b.close(); if (!gilt()) { teile.forEach(q => q.close()); return weg(); }
      gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); teile.forEach((q, i) => { const m = namen[i]!, o = G.f[m]!, X = i % S * zw + 4, Y = Math.floor(i / S) * zh + 4; gl.texSubImage2D(gl.TEXTURE_2D, 0, X / k, Y / k, gl.RGBA, gl.UNSIGNED_BYTE, q); q.close(); f[m] = [X, Y, o[2], o[3], o[4], o[5]]; });
    }
    return { t, f, w: W, h: H, hoch: G.f.r0![5] / G.a, gang: !!G.zu.g };
  }
  /** `an`: wie sehr „Kämpfen“ gerade gemeint ist, dann fällt mehr Licht auf sie. */
  male(dt: number, maus: [number, number], an: number, ruhig: boolean): void {
    const gl = this.gl; if (!gl || !this.p) return; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!this.bereit) return; if (ruhig) this.seit = Math.max(this.seit, 9); else this.seit += dt;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const mx = (maus[0] - 960) / 960;
    for (const F of this.figuren) {
      const B = this.blatt.get(F.n)!, t = this.seit - F.ab; if (t <= 0) continue;
      // Sie gehen gleichmäßig und werden erst auf dem letzten Schritt langsamer. Wer keinen Gang hat (Tiere), steht schon da und kommt nur aus dem Dunkel
      const u = Math.min(1, t / GEHT), q = B.gang ? u < .7 ? u / .85 : 1 - (1 - u) ** 2 / .51 : 1, k = F.k * (.62 + .38 * q), x = F.x + (1 - q) * 300 + mx * -14 * F.k, y = F.y - (1 - q) * 105;
      const hell = glatt(B.gang ? GEHT * .45 : .7, (B.gang ? GEHT * .45 : .7) + LICHT, t), al = glatt(0, .7, t);
      this.schatten(x + 14, y - 6, B.hoch * k * .42 + 60, 17 * k + 8, al * (.4 + .6 * hell));
      const ruhe = gegnerBild(F.id, Math.max(0, t - GEHT * .9), F.phase, null, 0)!; if (B.gang && u < 1) { const N = GEGNER[F.n]!.zu.g!, g = q * 2.3 % 1 * N, i = Math.floor(g) % N; this.eins(B, { n: F.n, a: 'g' + i, b: 'g' + (i + 1) % N, q: g - Math.floor(g) }, x, y, k, al, hell, an); const w = glatt(.90, 1, u); if (w > 0) this.eins(B, ruhe, x, y, k, w, hell, an); } else this.eins(B, ruhe, x, y, k, al, hell, an);
    }
  }
  private schatten(x: number, y: number, rx: number, ry: number, al: number): void { const gl = this.gl!, p = this.boden!; gl.useProgram(p); gl.uniform4f(this.u(p, 'uO'), x, y, rx, ry); gl.uniform4f(this.u(p, 'uK'), -1, -1, 1, 1); gl.uniform1f(this.u(p, 'uAl'), al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  private eins(B: Blatt, b: GegBild, x: number, y: number, k: number, al: number, hell: number, an: number): void {
    const gl = this.gl!, p = this.p!, G = GEGNER[b.n]!, A = B.f[b.a]!, N = B.f[b.b]!, z = k / G.a; gl.useProgram(p); B.t.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.u(p, ['uC', 'uL', 'uV'][i]!), i); }); gl.activeTexture(gl.TEXTURE0);
    const f = (n: string, v: number): void => gl.uniform1f(this.u(p, n), v); gl.uniform4f(this.u(p, 'uO'), x, y, z, z); gl.uniform4f(this.u(p, 'uK'), -Math.max(A[4], N[4]), -Math.max(A[5], N[5]), Math.max(A[2] - A[4], N[2] - N[4]), Math.max(A[3] - A[5], N[3] - N[5]));
    gl.uniform4f(this.u(p, 'uA'), A[0], A[1], A[2], A[3]); gl.uniform4f(this.u(p, 'uB'), N[0], N[1], N[2], N[3]); gl.uniform2f(this.u(p, 'uAa'), A[4], A[5]); gl.uniform2f(this.u(p, 'uBa'), N[4], N[5]); gl.uniform2f(this.u(p, 'uAtlas'), B.w, B.h);
    f('uQ', b.q); f('uVm', G.v); f('uAl', al); f('uHell', hell); f('uAn', an); f('uZeit', this.seit); f('uFuss', y); f('uPx', 1 / z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** Bilder aus der Grafikkarte nehmen. */
  leere(): void { this.lauf++; this.bereit = false; this.figuren = []; for (const b of this.blatt.values()) b.t.forEach(t => this.gl!.deleteTexture(t)); this.blatt.clear(); }
}
