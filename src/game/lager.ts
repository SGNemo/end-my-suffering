/** Lagerplatz hinter allen Auswahlbildschirmen eines Runs: eine echte Szene (tools/art/wege/lager.py), deren Lichter hier gemischt werden.
 *  Mond steht, das Feuer flackert, und was die Maus zeigt, wird angestrahlt. */
import { STEIN } from './schein.ts';
import { BILD } from './assets.ts';

/** `ort:<name>` ist der fotorealistische Kampfplatz selbst (tools/art/platz), leicht unscharf: Die gezeigte Karte wirft ihr Licht mit echten Schatten in ihn hinein. */
export type Platz = 'feuer' | 'wahl' | `ort:${string}`;
/** Licht von vorn: Mitte x und Breite in Bildpunkten, Stärke, Farbe. */
export interface Strahl { x: number; r: number; s: number; c: readonly [number, number, number]; }
/** Fuß des Feuers und Höhe der Flamme im Bild (gibt lager.py aus), Unschärfe der Flamme. */
const FEUER: Record<string, [number, number, number, number]> = { feuer: [960, 596, 330, 0], wahl: [960, 752, 330, 2.], ort: [960, 1240, 330, 2.] }, MAX = 8;
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uM,uF,uS,uB,uQ,uY,uH; uniform float uOrt; uniform float uT,uA,uFe,uMo,uGo,uCalm; uniform vec4 uO; uniform vec2 uP; uniform int uZ; uniform vec4 uL[${MAX}]; uniform vec3 uC[${MAX}];
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+19.)*.2; }
vec3 lin(sampler2D s,vec2 u){ return pow(texture(s,u).rgb,vec3(2.2)); }
float blatt(vec2 u,float f){ u=clamp(u,.004,.996); f=mod(f,64.); vec2 a=(u+vec2(mod(floor(f),8.),floor(f/8.)))/8.; f=mod(f+1.,64.); vec2 b=(u+vec2(mod(floor(f),8.),floor(f/8.)))/8.; return mix(textureLod(uB,a,uO.w).r,textureLod(uB,b,uO.w).r,fract(f)); }
void main(){ vec2 u=(v-.5)*.985+.5+uP*vec2(.0035,.002)*(1.-uCalm)*smoothstep(1.,.3,v.y), px=v*vec2(1920.,1080.); float q=1.-uCalm;
  float fl=uFe*(1.+q*(.10*sin(uT*7.1)+.07*sin(uT*12.7+1.)+.05*sin(uT*21.3+2.)+.16*(vn(vec2(uT*3.1,2.))-.5)));
  vec3 wa=mix(vec3(1.,.86,.72),vec3(1.,.95,.78),uGo), c=lin(uM,u)*uMo*vec3(.62,.80,1.12)+lin(uF,u+vec2(q*.0009*sin(uT*9.),0.))*fl*wa*1.05; vec3 s=lin(uS,u), l=vec3(0.);
  for(int i=0;i<uZ;i++){ float d=(px.x-uL[i].x)/uL[i].y; l+=uC[i]*uL[i].z*exp(-d*d*1.6); } c+=s*l;
  if(uOrt>.5){ vec2 w=(v-.5)*.97+.5+uP*vec2(.006,.0035)*q; float un=1.1+1.5*smoothstep(.55,1.,v.y); vec3 al=textureLod(uY,w,un).rgb,m=textureLod(uM,w,un).rgb,fe=textureLod(uF,w,un).rgb,h=textureLod(uH,w,un).rgb,a=textureLod(uS,w,un).rgb,b=textureLod(uQ,w,un).rgb; al*=al; m*=m; fe*=fe; h*=h; a*=a*4.; b*=b*4.;
    float ff=1.+q*(.11*sin(uT*7.+px.x*.004)+.07*sin(uT*12.+1.)); vec3 g=vec3(0.); for(int i=0;i<uZ;i++){ vec3 k=uC[i]*uL[i].z; for(int j=0;j<6;j++){ float x=j==0?339.:j==1?615.:j==2?891.:j==3?1167.:j==4?1408.:1650., d=(x-uL[i].x)/520., e=j<3?(j==0?a.r:j==1?a.g:a.b):(j==3?b.r:j==4?b.g:b.b); g+=k*e*exp(-d*d); } }
    float wl=q*.5*max(0.,sin(uT*.31)*sin(uT*.83+1.)*sin(uT*.47)); c=m*.62*vec3(.85,.95,1.15)+fe*1.1*ff+h*vec3(.5,.68,1.)*(.5+wl)+(al+.004)*g*1.05; vec2 ti=(px-vec2(330.,80.))/vec2(620.,120.); c*=1.-.72*exp(-dot(ti,ti)); }
  float n=fb(vec2(px.x*.0017-uT*.014,px.y*.0042+uT*.006)); c+=(vec3(.045,.07,.13)*uMo+vec3(.13,.05,.014)*fl*(1.-uOrt)*exp(-length((px-uO.xy)/vec2(900.,420.))*1.4))*smoothstep(.36,.9,n)*smoothstep(1080.,420.,px.y)*.9;
  vec2 f=(px-uO.xy)/uO.z; // Flamme aus drei Zungen: die große in der Mitte, zwei kleinere davor und versetzt
  if(uOrt<.5&&uFe>.02&&abs(f.x)<.8&&f.y>-1.7&&f.y<.1){ float e=0.; for(int i=0;i<3;i++){ float k=float(i), g=i==0?1.:i==1?.62:.50; vec2 w=vec2((f.x-(i==0?0.:i==1?-.13:.15))/(.80*g),(f.y-.02*k)/(1.45*g)); vec2 z=vec2((i==1?-w.x:w.x)*(1.+.55*max(0.,-w.y))+.5,.95+w.y); z.x+=(vn(vec2(z.y*5.-uT*3.2,k*9.+uT*.7))-.5)*.16*(1.-z.y);
      if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){ float q2=blatt(z,uT*mix(26.+3.*k,13.,uCalm)+k*23.), hh=1.-z.y; q2=max(0.,q2-.10-.30*hh-.50*hh*hh)*1.35; e=max(e,q2*smoothstep(.985,.86,z.y)*smoothstep(.5,.32,abs(z.x-.5))); } }
    e*=min(1.15,.55+.5*fl); c=c*(1.-.75*smoothstep(.12,.5,e))+vec3(.95,.13,.012)*smoothstep(.01,.30,e)*.85+vec3(1.,.36,.045)*smoothstep(.14,.52,e)*1.7+vec3(1.,.72,.26)*pow(smoothstep(.38,.95,e),1.6)*4.2; }
  c+=vec3(1.,.40,.10)*fl*(1.-uOrt)*.10*exp(-dot(f-vec2(0.,-.35),f-vec2(0.,-.35))*1.1);
  float gl=uOrt<.5&&uFe<.25?(1.-uFe*4.):0.; vec2 g=(px-uO.xy+vec2(0.,-6.))/vec2(uO.z*.42,uO.z*.10); c+=vec3(1.,.22,.04)*gl*exp(-dot(g,g))*(.35+.4*vn(px*.05+uT*.6)); // erloschen: nur noch Glut und Rauch
  c+=vec3(.12,.14,.18)*gl*exp(-pow((f.x-.5*sin(f.y*1.3+uT*.25)*max(0.,-f.y)*.35)/(.10+max(0.,-f.y)*.22),2.))*smoothstep(0.,-.25,f.y)*smoothstep(-2.6,-.4,f.y)*fb(vec2(f.x*3.,f.y*1.6+uT*.5));
  for(int i=0;i<3;i++){ float k=float(i); vec2 r=vec2(px.x/(150.+60.*k)+.35*sin(uT*.6+k+px.y*.004),px.y/(210.+70.*k)+uT*(.34+.13*k)), id=floor(r), w2=fract(r)-.5-.3*vec2(sin(uT*1.3+h1(id)*40.),h1(id+3.)-.5); float an=step(.80,h1(id+k*7.))*exp(-pow((px.x-uO.x)/520.,2.))*smoothstep(uO.y+30.,uO.y-120.,px.y)*smoothstep(-100.,300.,px.y); c+=vec3(1.,.42,.10)*min(fl,1.6)*an*exp(-dot(w2,w2)*(2600.-600.*k))*1.3; }
  c*=.30+.70*smoothstep(1.3,.35,length((v-.5)*vec2(1.35,1.5))); c=c*(1.+c*.30)/(1.+c*.85); o=vec4(pow(max(c,0.),vec3(1./2.2))*uA+(h1(gl_FragCoord.xy)-.5)/255.,1.); }`;

export class Lager {
  canvas: HTMLCanvasElement; strahl: Strahl[] = []; calm = false; feuer = 1; mond = .2; /** 1: goldenes Licht nach einem Sieg. */ gold = 0;
  private gl: WebGL2RenderingContext | null; private u: Record<string, WebGLUniformLocation | null> = {}; private tex = new Map<string, WebGLTexture>(); private ort: Platz | null = null; private t = 0; private a = 0; private fe = 1; private mo = .3; private ist: Strahl[] = []; private p = [0, 0]; private z = [0, 0]; private lauf = 0;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return; const p = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); for (const n of ['uM', 'uF', 'uS', 'uB', 'uQ', 'uY', 'uH', 'uOrt', 'uT', 'uA', 'uFe', 'uMo', 'uGo', 'uCalm', 'uO', 'uP', 'uZ', 'uL', 'uC']) this.u[n] = gl.getUniformLocation(p, n); ['uM', 'uF', 'uS', 'uB', 'uQ', 'uY', 'uH'].forEach((n, i) => gl.uniform1i(this.u[n]!, i)); gl.bindVertexArray(gl.createVertexArray());
    addEventListener('pointermove', e => { this.z = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });
  }
  get on(): boolean { return this.ort !== null; }
  private async lade(n: string): Promise<WebGLTexture> {
    const da = this.tex.get(n); if (da) return da; const i = new Image(); i.src = BILD[n]!; await i.decode(); const gl = this.gl!, t = this.tex.get(n) ?? gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const mip = n.startsWith('natur') || n.startsWith('platz'); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); this.tex.set(n, t); return t;
  }
  /** Bilder in der Reihenfolge der Texturen. */
  private lagen(o: Platz): string[] { const p = 'platz_' + o.slice(4); return o.startsWith('ort:') ? [p + '_m', p + '_f', p + '_p', 'natur_flamme', p + '_q', p + '_c', p + '_h'] : [`lager_${o}_m`, `lager_${o}_f`, `lager_${o}_s`, 'natur_flamme']; }
  /** Der Kampfplatz als Hintergrund, wenn seine Bilder da sind, sonst der Lagerplatz. */
  static kampfplatz(ort: string): Platz { return ['c', 'm', 'f', 'h', 'p', 'q'].every(k => BILD[`platz_${ort}_${k}`]) ? `ort:${ort}` : 'wahl'; }
  /** Zeigt den Platz. Steht er schon, ändern sich nur Feuer und Mond, und zwar weich. */
  async show(o: Platz, feuer = 1, mond = o === 'feuer' ? .16 : .10, gold = 0): Promise<void> {
    if (!this.gl) return; this.feuer = feuer; this.mond = mond; this.gold = gold; this.strahl = []; const nr = ++this.lauf; if (this.ort === o) return; await Promise.all(this.lagen(o).map(n => this.lade(n))); if (nr !== this.lauf) return;
    if (this.ort?.startsWith('ort:')) { for (const n of this.lagen(this.ort)) if (n.startsWith('platz') && !o.endsWith(this.ort.slice(4))) { this.gl.deleteTexture(this.tex.get(n) ?? null); this.tex.delete(n); } }
    this.ort = o; this.a = 0; this.fe = feuer * .5; this.mo = mond; this.ist = []; this.canvas.hidden = false;
  }
  /** Heller Boden (Schnee) wirft mehr Licht zurück, ein Lichtblitz wäre dort weiß. */
  get daempft(): number { const o = String(this.ort ?? ''); return Math.min(1, (STEIN[o.slice(4) as keyof typeof STEIN] ?? 1) ** 3); }
  hide(): void { this.lauf++; this.ort = null; this.strahl = []; this.canvas.hidden = true; }
  draw(dt: number, quality: number): void {
    const gl = this.gl, o = this.ort; if (!gl || !o) return; const u = this.u, k = Math.min(1, dt * 7), z = Math.min(1, dt * 3); this.t += dt; this.a = Math.min(1, this.a + dt * 2.4); this.fe += (this.feuer - this.fe) * z; this.mo += (this.mond - this.mo) * z; this.p[0]! += (this.z[0]! - this.p[0]!) * z; this.p[1]! += (this.z[1]! - this.p[1]!) * z;
    // Strahler gehen weich an und aus, jeder an seinem Platz
    const L = this.ist = this.strahl.slice(0, MAX).map((s, i) => { const a = this.ist[i] ?? { ...s, s: 0 }; return { x: s.x, r: s.r, c: s.c, s: a.s + (s.s - a.s) * k }; });
    const w = Math.round(1920 * quality), h = Math.round(1080 * quality); if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = h; } gl.viewport(0, 0, w, h); this.lagen(o).forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex.get(n)!); });
    gl.uniform1f(u.uT!, this.t % 1200); gl.uniform1f(u.uA!, this.a); gl.uniform1f(u.uFe!, this.fe); gl.uniform1f(u.uMo!, this.mo); gl.uniform1f(u.uGo!, this.gold); gl.uniform1f(u.uCalm!, this.calm ? 1 : 0); gl.uniform4fv(u.uO!, FEUER[o] ?? FEUER.ort!); gl.uniform1f(u.uOrt!, o.startsWith('ort:') ? 1 : 0); gl.uniform2fv(u.uP!, this.p); gl.uniform1i(u.uZ!, L.length); if (L.length) { gl.uniform4fv(u.uL!, L.flatMap(l => [l.x, l.r, l.s, 0])); gl.uniform3fv(u.uC!, L.flatMap(l => [...l.c])); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
