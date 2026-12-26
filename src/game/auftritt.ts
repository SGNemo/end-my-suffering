/** Lebendes Szenenbild für die letzte Einstellung eines Intros: ein Bild des Auftraggebers mit echter Tiefe, eigenem Licht und Nebel.
 *  Das Bild selbst ist die volle Helligkeit. In Ruhe bleibt davon nur ein Rest (`ruhe`), jedes Licht holt seine Umgebung aus dem Dunkel, auch das Randlicht der Figur und der Nebel folgen ihm.
 *  Die Karte (`tools/art/auftritt/szenen.py`) sagt je Bildpunkt, wie nah er ist (Fahrt und Verschiebung) und wie stark er weht. Was in den zwölf Bildern geschieht, steht in `auftritte.ts`. */
import { BILD } from './assets.ts';
import { H, W, ladeBild } from './intro.ts';
import type { Ctx } from './intro.ts';
export type RGB = readonly [number, number, number]; type P = [number, number];
/** Licht im Bild: Ort und Reichweite in Bildpunkten bei 2000 Breite, Farbe 0..1 (weiß zeigt das Bild, wie es ist), Stärke; negativ löscht. */
export interface Licht { x: number; y: number; r: number; f: RGB; k: number }
export interface Stand {
  /** Bildpunkt in der Mitte und Vergrößerung (.96 zeigt das ganze Bild). */ x: number; y: number; z: number;
  /** Verschiebung naher gegen ferne Dinge in Bildpunkten, und wie viel stärker Nahes wächst (Kamera fährt hinein). */ quer?: number; tief?: number;
  /** Rest des Bilds ohne Licht. */ ruhe: RGB; licht: Licht[];
  /** Farbe und Stärke des Nebels. */ nebel?: RGB; dunst?: number; /** Wehen in Bildpunkten. */ weht?: number;
  /** Lose Figur: Drehpunkt, Drehung in Bogenmaß, Größe, Versatz, Randlicht. */ fig?: { x: number; y: number; w?: number; s?: number; sy?: number; dx?: number; dy?: number; kante?: number };
}
const NL = 24, VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`, FS = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uB,uF,uK; uniform vec4 uC,uD; uniform vec3 uR,uN; uniform float uT; uniform vec4 uL[${NL}]; uniform vec3 uLf[${NL}]; uniform int uZ; uniform vec4 uP,uQ; uniform float uM;
const vec2 G=vec2(2000.,1125.);
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y); }
float fbm(vec2 p){ return .55*vn(p)+.28*vn(p*2.1+7.)+.17*vn(p*4.3+19.); }
vec3 li(vec3 c){ return pow(c,vec3(2.2)); }
vec2 hin(vec2 q,float z){ float d=z-.5; return vec2(uD.x*d,0.)+(q-uC.xy)*uD.y*d; }
vec2 wehen(vec2 q,float g){ float a=q.y*.016-uT*3.1,b=q.x*.011+uT*2.3; return g*uD.z*vec2(sin(a)+.5*sin(a*1.9+b),.35*sin(b*1.3+a*.6)); }
vec3 schein(vec2 q){ vec3 s=vec3(0.); for(int i=0;i<uZ;i++){ vec2 d=(q-uL[i].xy)/uL[i].z; s+=uLf[i]*uL[i].w/(1.+dot(d,d)*3.)*smoothstep(1.9,.6,length(d)); } return s; }
void main(){
  vec2 s=vec2(gl_FragCoord.x,${H}.-gl_FragCoord.y), p=(s-vec2(${W / 2}.,${H / 2}.))/uC.z+uC.xy, q=p; float z=.5;
  for(int i=0;i<4;i++){ z=textureLod(uK,q/G,0.).r; q=p-hin(q,z); }
  vec4 k=textureLod(uK,q/G,0.); vec2 u=(q-(uM<.5?wehen(q,k.g):vec2(0.)))/G; vec3 b=li(texture(uB,clamp(u,.001,.999)).rgb), l=max(uR+schein(q),0.), c=b*l;
  // Nebel liegt hinten dichter und am Boden, er leuchtet nur, wo Licht ist
  float n=uN.x+uN.y+uN.z>0.?uD.w*fbm(q*vec2(.0022,.0046)+vec2(uT*.055,uT*.012))*smoothstep(.75,.05,z)*(.35+.65*smoothstep(300.,900.,q.y)):0.; c+=uN*n*n*(l*.9+.02);
  if(uM>.5){ vec2 m=uP.xy, d=p-hin(p,uP.z)-m-uQ.xy; float a=-uP.w; vec2 r=vec2(cos(a)*d.x-sin(a)*d.y,sin(a)*d.x+cos(a)*d.y)/vec2(uQ.z,uQ.w)+m; r-=wehen(r,textureLod(uK,r/G,0.).g); vec2 v=r/G;
    if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.){ vec4 f=texture(uF,v); if(f.a>.002){ vec3 fl=max(uR*1.15+schein(r),0.), e=li(f.rgb/f.a)*fl; float A=0.; vec2 g=vec2(0.); for(int i=0;i<8;i++){ float w=float(i)*.7854; vec2 y=vec2(cos(w),sin(w)); float t=textureLod(uF,v+y*7./G,1.).a; A+=t; g-=y*t; } A/=8.; float kn=smoothstep(.96,.45,A)*uM; vec3 rl=vec3(0.); if(kn>.01){ vec2 nn=normalize(g+1e-4); for(int i=0;i<uZ;i++){ vec2 y=uL[i].xy-r; float dl=length(y); rl+=max(uLf[i]*uL[i].w,0.)*pow(max(dot(nn,y/(dl+1.)),0.),1.5)*exp(-dl/(uL[i].z*1.4)); } } e+=rl*kn*.55; c=mix(c,e,f.a); } } }
  c=c*(1.+c*.22)/(1.+c*.42); o=vec4(pow(max(c,0.),vec3(1./2.2))+(h1(gl_FragCoord.xy+fract(uT))-.5)/220.,1.); }`;
const NAMEN = ['uB', 'uF', 'uK', 'uC', 'uD', 'uR', 'uN', 'uT', 'uL', 'uLf', 'uZ', 'uP', 'uQ', 'uM'] as const;
let z: { c: HTMLCanvasElement; gl: WebGL2RenderingContext; u: Record<string, WebGLUniformLocation | null> } | undefined;
/** Ein Zeichner für alle Szenen. */
function zeichner(): NonNullable<typeof z> {
  if (z && !z.gl.isContextLost()) return z; const c = document.createElement('canvas'); c.width = W; c.height = H; const gl = c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true })!, p = gl.createProgram()!, u: Record<string, WebGLUniformLocation | null> = {};
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
  gl.linkProgram(p); gl.useProgram(p); for (const n of NAMEN) u[n] = gl.getUniformLocation(p, n); gl.uniform1i(u.uB!, 0); gl.uniform1i(u.uF!, 1); gl.uniform1i(u.uK!, 2); gl.bindVertexArray(gl.createVertexArray()); return z = { c, gl, u };
}
export class Szenenbild {
  private bilder: HTMLImageElement[]; private tex: (WebGLTexture | null)[] = []; private wo?: WebGL2RenderingContext; private nah: Uint8ClampedArray; private st!: Stand; private zf = .5;
  private constructor(b: HTMLImageElement[]) { this.bilder = b; const c = document.createElement('canvas'); c.width = 400; c.height = 225; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b[1]!, 0, 0, 400, 225); this.nah = g.getImageData(0, 0, 400, 225).data; }
  /** fig: Punkt an den Füßen der losen Figur, seine Entfernung gilt für sie ganz. */
  static async lade(boss: string, fig?: P): Promise<Szenenbild> { const n = 'p_intro_' + boss, s = new Szenenbild(await Promise.all([n + '_ort', n + '_karte', ...fig ? [n + '_figur'] : []].map(x => ladeBild(BILD[x]!)))); if (fig) s.zf = s.tiefe(...fig); return s; }
  private tiefe(x: number, y: number): number { const i = Math.min(399, Math.max(0, x / 5 | 0)), j = Math.min(224, Math.max(0, y / 5 | 0)); return this.nah[(j * 400 + i) * 4]! / 255; }
  /** Bildpunkt der Szene auf der Leinwand, nach `male`. lose: gehört zur Figur. */
  p(x: number, y: number, lose = false): P {
    const S = this.st, f = S.fig; let d = this.tiefe(x, y);
    if (lose && f) { const w = f.w ?? 0, a = (x - f.x) * (f.s ?? 1), b = (y - f.y) * (f.s ?? 1) * (f.sy ?? 1); x = f.x + (f.dx ?? 0) + Math.cos(w) * a - Math.sin(w) * b; y = f.y + (f.dy ?? 0) + Math.sin(w) * a + Math.cos(w) * b; d = this.zf; }
    d -= .5; const X = x + (S.quer ?? 0) * d + (x - S.x) * (S.tief ?? 0) * d, Y = y + (y - S.y) * (S.tief ?? 0) * d; return [(X - S.x) * S.z + W / 2, (Y - S.y) * S.z + H / 2];
  }
  male(g: Ctx, t: number, S: Stand): void {
    this.st = S; const { c, gl, u } = zeichner();
    if (this.wo !== gl) { this.wo = gl; this.tex = [0, 2, 1].map(i => { const b = this.bilder[i]; if (!b) return null; const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return x; }); }
    this.tex.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x ?? this.tex[0]!); });
    const f = this.tex[1] ? S.fig : undefined, L = S.licht.filter(l => l.k !== 0).slice(0, NL); gl.viewport(0, 0, W, H); gl.uniform4f(u.uC!, S.x, S.y, S.z, 0); gl.uniform4f(u.uD!, S.quer ?? 0, S.tief ?? 0, S.weht ?? 0, S.dunst ?? 0); gl.uniform3f(u.uR!, ...S.ruhe); gl.uniform3f(u.uN!, ...S.nebel ?? [0, 0, 0]); gl.uniform1f(u.uT!, t); gl.uniform1i(u.uZ!, L.length);
    if (L.length) { gl.uniform4fv(u.uL!, L.flatMap(l => [l.x, l.y, l.r, l.k])); gl.uniform3fv(u.uLf!, L.flatMap(l => [...l.f])); }
    gl.uniform1f(u.uM!, f ? Math.max(.51, f.kante ?? 1) : 0); if (f) { gl.uniform4f(u.uP!, f.x, f.y, this.zf, f.w ?? 0); gl.uniform4f(u.uQ!, f.dx ?? 0, f.dy ?? 0, f.s ?? 1, (f.s ?? 1) * (f.sy ?? 1)); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(c, 0, 0);
  }
  frei(): void { for (const x of this.tex) if (x) this.wo?.deleteTexture(x); this.tex = []; this.wo = undefined; }
}
