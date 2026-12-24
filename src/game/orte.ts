/** Zeichner für den Nachtkiosk: das Bild des Auftraggebers mit Neonlicht, Nebel und Nieseln darüber. */
import { BILD } from './assets.ts';

export type Ort = 'shop';
export interface Licht { x: number; y: number; r: number; s: number; c: readonly [number, number, number]; }
const STIL: Record<Ort, number> = { shop: 6 }, MAX = 40;

const VS = `#version 300 es
out vec2 v0; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v0=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v0; vec2 v; out vec4 o; uniform sampler2D uC,uM; uniform float uT,uA,uDim,uCalm,uNeon; uniform int uS,uN; uniform vec2 uP; uniform vec4 uL[${MAX}]; uniform int uK; uniform vec4 uW[8]; uniform vec3 uF[${MAX}];
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+19.)*.2; }
float sst(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){ v=v0; if(uS==6) v=vec2(.635,.347)+(v-vec2(.845,.28))/1.1; /* Theke rechts neben die Händlerin */ else if(uS>0) v+=vec2(-.243,.08); vec2 px=v*vec2(1920.,1080.); vec3 c; float T=uT;
  { vec4 m0=texture(uM,v); vec2 par=uP*(m0.g-.45)*.0065*(1.-uCalm), q=v+par;
    c=texture(uC,q).rgb; vec3 m=texture(uM,q).rgb; float fl=.5+.5*(sin(T*9.1)*.4+sin(T*14.7+1.)*.35+sin(T*5.3+2.)*.25);
    if(uS==6){ // Bild des Auftraggebers: bleibt, wie es ist. Darüber nur Licht der Röhre, Nebel und Nieseln.
      float z=step(.86,vn(vec2(T*1.1,9.)))*step(.45,h1(vec2(floor(T*13.),3.)))*(1.-uCalm); c*=mix(1.15,(1.75+.07*sin(T*2.1))*(1.-.45*z),m.r); c+=c*m.g*.35*(1.-z)+vec3(1.,.24,.78)*sst(520.,0.,length((px-vec2(1219.,375.))*vec2(.62,1.)))*.11*(1.-.6*z);
      float n=fb(px*vec2(.0022,.0055)+vec2(T*.055,-T*.012)); c+=vec3(.16,.21,.30)*sst(.42,.95,n)*sst(420.,900.,px.y)*.55; c+=vec3(.75,.16,.58)*sst(.45,.95,n)*sst(620.,60.,length((px-vec2(1200.,900.))*vec2(1.,1.4)))*.22*uNeon;
      for(int i=0;i<2;i++){ float k=float(i); vec2 g=vec2(px.x*(.030+.014*k)+px.y*.0035,px.y*.0028+T*(-2.2-.5*k)); vec2 id=floor(g); float h=h1(id+k*17.); float d=abs(fract(g.x)-.2-.6*h)*(33.-k*8.); float y=fract(g.y); c+=vec3(.45,.5,.8)*sst(1.,.2,d)*sst(0.,.1,y)*sst(.42,.1,y)*step(.74,h)*.07*(1.-uCalm*.7); } }
    if(uS==6) c*=sst(0.,.10,v.x)*(.45+.55*sst(1.12,.90,v0.x)); else c*=sst(.02,.16,v.x)*sst(1.02,.80,v0.x)*(.30+.70*sst(1.5,.55,length((v-vec2(.40,.45))*vec2(1.6,1.5)))); }
  if(uS==6) c=mix(vec3(dot(c,vec3(.3,.59,.11)))*vec3(.05,.06,.10),c,uNeon); c*=1.-uDim; o=vec4(c*uA,1.); }`;

export class Orte {
  canvas: HTMLCanvasElement; ort: Ort | null = null; dim = 0; /** Licht am Nachtkiosk, 1 an, 0 aus. */ neon = 1; calm = false; licht: Licht[] = []; /** Echte Flammen auf der Map: Fuß x, Fuß y, Höhe, Stärke. */ feuer: [number, number, number, number][] = []; private t = 0; private a = 0; private dimNow = 0; private next: Ort | null = null;
  private gl: WebGL2RenderingContext | null; private p: WebGLProgram | null = null; private tex = new Map<string, WebGLTexture>(); private u: Record<string, WebGLUniformLocation | null> = {}; private mx = 0; private my = 0; private px = 0; private py = 0;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return;
    const p = this.p = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); for (const n of ['uC', 'uM', 'uT', 'uA', 'uDim', 'uCalm', 'uNeon', 'uS', 'uN', 'uP', 'uL', 'uF', 'uK', 'uW']) this.u[n] = gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray());
    addEventListener('pointermove', e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; });
  }
  get on(): boolean { return this.ort !== null; }
  private async load(n: string): Promise<void> {
    if (this.tex.has(n) || !this.gl) return; const im = new Image(); im.src = BILD[n]!; await im.decode(); const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    const f = gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); this.tex.set(n, t);
  }
  /** Wechselt weich zu einem Ort. */
  async show(o: Ort): Promise<void> { this.next = o; await Promise.all([this.load('ort_' + o), this.load(`ort_${o}_${STIL[o] ? 'm' : 'l'}`)]); if (this.next !== o) return; this.ort = o; this.a = 0; this.dim = this.dimNow = 0; this.canvas.hidden = false; }
  hide(): void { this.next = null; this.ort = null; this.licht = []; this.feuer = []; this.canvas.hidden = true; }
  draw(dt: number, quality: number): void {
    const gl = this.gl, o = this.ort; if (!gl || !o) return; this.t += dt; this.a = Math.min(1, this.a + dt * 3); this.dimNow += (this.dim - this.dimNow) * Math.min(1, dt * 6); this.px += (this.mx - this.px) * Math.min(1, dt * 3); this.py += (this.my - this.py) * Math.min(1, dt * 3);
    const w = Math.round(1920 * quality), h = Math.round(1080 * quality); if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = h; } gl.viewport(0, 0, w, h); const u = this.u, L = this.licht.slice(0, MAX);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.get('ort_' + o)!); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.get(`ort_${o}_${STIL[o] ? 'm' : 'l'}`)!); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uC!, 0); gl.uniform1i(u.uM!, 1); gl.uniform1f(u.uT!, this.t); gl.uniform1f(u.uA!, this.a); gl.uniform1f(u.uDim!, this.dimNow); gl.uniform1f(u.uCalm!, this.calm ? 1 : 0); gl.uniform1f(u.uNeon!, this.neon); gl.uniform1i(u.uS!, STIL[o]); gl.uniform1i(u.uN!, L.length); gl.uniform2f(u.uP!, this.px, this.py);
    if (L.length) { const fl = (i: number) => 1 + (this.calm ? 0 : .06 * Math.sin(this.t * 7 + i * 2) + .05 * Math.sin(this.t * 11.3 + i)); gl.uniform4fv(u.uL!, L.flatMap((l, i) => [l.x, l.y, l.r, l.s * fl(i)])); gl.uniform3fv(u.uF!, L.flatMap(l => [...l.c])); }
    gl.uniform1i(u.uK!, Math.min(8, this.feuer.length)); if (this.feuer.length) gl.uniform4fv(u.uW!, this.feuer.slice(0, 8).flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
