/** Boden der Wegkarte: echter Boden von oben (tools/art/wege/boden.py), im Dunkeln. Licht geben die Laterne an der Maus, der Held und die Felder.
 *  Die Münzen der Felder werden in den Boden gelegt, bekommen also dasselbe Licht und werfen echte Schatten. */
import { BILD } from './assets.ts';

export type Wegort = 'wald' | 'schloss' | 'dach' | 'stadt' | 'lebkuchen' | 'hoehle' | 'schlaf' | 'theater' | 'hoelle' | 'winter' | 'hohlweg' | 'gruft' | 'dorn' | 'teich' | 'thronsaal' | 'speicher' | 'ballsaal';
/** x, y in Bildpunkten, h Höhe über dem Boden, r Reichweite, s Stärke. Die ersten drei werfen Schatten. */
export interface Weglicht { x: number; y: number; h: number; r: number; s: number; c: readonly [number, number, number]; }
export interface Muenze { x: number; y: number; r: number; /** Platz im Streifen weg_muenze_*. */ art: number; }
const MAX = 24;
/** Stehendes Licht, Farbe des Nebels, Nässe, ob das Grundlicht flackert (Kerzen), Glut in der Luft. */
const ART: Record<Wegort, { mond: number; nebel: [number, number, number]; nass: number; flacker: number; staub: [number, number, number]; /** Wie kalt das Grundlicht ist: 0 Kerzen und Abendrot, 1 Mondnacht. */ kalt: number; /** Wie stark Lichter den Boden treffen, ohne Angabe 1. Heller Boden braucht weniger. */ licht?: number }> = {
  wald: { mond: 0.26, nebel: [.20, .27, .42], nass: .35, flacker: 0, staub: [.75, .95, .55], kalt: 1, licht: .58 }, schloss: { mond: 0.78, nebel: [.26, .16, .36], nass: .5, flacker: 0, staub: [.85, .75, 1], kalt: 0.7 },
  dach: { mond: 0.4, nebel: [.18, .24, .44], nass: .5, flacker: 0, staub: [.9, .85, .7], kalt: 0.85 }, stadt: { mond: 0.5, nebel: [.12, .30, .28], nass: 1, flacker: 0, staub: [.45, 1, .75], kalt: 0.6 },
  dorn: { mond: 0.34, nebel: [.22, .25, .40], nass: .3, flacker: 0, staub: [1, .62, .28], kalt: .9, licht: .62 },
  teich: { mond: 0.5, nebel: [.08, .24, .25], nass: 1, flacker: 0, staub: [.55, 1, .92], kalt: .9 },
  winter: { mond: 0.7, nebel: [.20, .30, .44], nass: .3, flacker: 0, staub: [.80, .92, 1], kalt: 1, licht: .55 },
  lebkuchen: { mond: 0.69, nebel: [.32, .20, .38], nass: .3, flacker: 0, staub: [1, .75, .85], kalt: 0.7 }, hoehle: { mond: 0.93, nebel: [0, 0, 0], nass: .3, flacker: 1, staub: [1, .6, .25], kalt: 0 }, schlaf: { mond: 0.97, nebel: [.16, .06, .05], nass: .2, flacker: 0, staub: [1, .72, .42], kalt: 0 },
  theater: { mond: 0.8, nebel: [.08, .20, .21], nass: .3, flacker: 0, staub: [1, .74, .40], kalt: 0.5 },
  thronsaal: { mond: 1, nebel: [.16, .12, .06], nass: .15, flacker: .6, staub: [1, .72, .30], kalt: .35 },
  ballsaal: { mond: 1, nebel: [.09, .10, .19], nass: .2, flacker: .5, staub: [.74, .82, 1], kalt: .55 },
  speicher: { mond: .95, nebel: [.07, .10, .17], nass: .15, flacker: 0, staub: [.70, .84, 1], kalt: .55 },
  gruft: { mond: 1.05, nebel: [.10, .07, .19], nass: .25, flacker: 0, staub: [.62, .42, 1], kalt: .6 },
  hoelle: { mond: 0.95, nebel: [.16, .05, .04], nass: .15, flacker: 1, staub: [1, .45, .15], kalt: 0 },
  hohlweg: { mond: 0.5, nebel: [.26, .10, .11], nass: .4, flacker: 0, staub: [1, .50, .24], kalt: 1, licht: .7 },
};
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uM,uC,uN; uniform float uKalt,uT,uA,uMond,uNass,uFl,uCalm; uniform vec3 uNe,uSt; uniform int uZ; uniform vec4 uL[${MAX}],uF[${MAX}];
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+19.)*.2; }
float hoch(vec2 p){ return (textureLod(uN,p/vec2(1920.,1080.),0.).b*2.5-.5)*120.; }
void main(){
  vec2 px=v*vec2(1920.,1080.); vec3 nt=texture(uN,v).rgb, c=pow(texture(uC,v).rgb,vec3(2.2)), m=pow(texture(uM,v).rgb,vec3(2.2)); vec3 n=vec3(nt.r*2.-1.,1.-nt.g*2.,0.); n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); n=normalize(n); float h=(nt.b*2.5-.5)*120.;
  float fl=1.+uFl*(1.-uCalm)*(.34*(vn(px*.012+vec2(uT*2.6,uT*1.9))-.5)+.16*(vn(px*.02+uT*7.)-.5)); float wo=smoothstep(.30,.72,fb(px*.0016+vec2(-uT*.012,uT*.005))); vec3 nacht=mix(m,vec3(dot(m,vec3(.3,.55,.15)))*vec3(.62,.82,1.32),uKalt*.8); vec3 a=nacht*nacht/(nacht+.10)*uMond*fl*(.10+.34*wo), nebel=vec3(0.);
  float nass=uNass*smoothstep(8.,-9.,h), j=h1(gl_FragCoord.xy*.71);
  for(int i=0;i<uZ;i++){ vec4 l=uL[i],f=uF[i]; vec3 d=vec3(l.xy-px,l.z-h); float q=dot(d.xy,d.xy)/(f.w*f.w); if(q>9.) continue; float at=l.w/((1.+q*2.2)*(1.+q)), s=1.; vec3 L=normalize(d); float di=max(dot(n,L),0.);
    if(i<3&&at>.02){ for(int k=0;k<11;k++){ float t=(float(k)+.35+.65*j)/11.; t*=t*.75+.25; vec3 p=vec3(px,h)+d*t; float u=hoch(p.xy)-p.z-1.5; s=min(s,1.-smoothstep(0.,5.+22.*t,u)); } s=mix(s,1.,.10); }
    vec3 H=normalize(L+vec3(0.,0.,1.)); float gl=pow(max(dot(n,H),0.),mix(22.,90.,nass))*(.10+1.1*nass); a+=f.rgb*at*s*(c*di*2.1+gl*.55*di); nebel+=f.rgb*l.w*exp(-q*1.6); }
  float ne=fb(vec2(px.x*.0021-uT*.022,px.y*.0036+uT*.009)), n2=fb(vec2(px.x*.0052+uT*.03,px.y*.0075-uT*.012)); a+=(uNe*.15+nebel*(.014+uNe*.06))*smoothstep(.42,.85,ne)*(.45+n2);
  // Glühwürmchen, Staub: wenige Punkte, die langsam wandern
  for(int i=0;i<2;i++){ float k=float(i); vec2 g=px/(170.+90.*k)+vec2(uT*(.05+.03*k),-uT*(.07+.02*k)), id=floor(g), w=fract(g)-.5-.32*vec2(sin(uT*.7+h1(id)*40.),cos(uT*.6+h1(id+3.)*40.)); float z=step(.74,h1(id+k*9.))*(.5+.5*sin(uT*(1.1+h1(id+7.))+h1(id)*30.)); a+=uSt*z*z*(exp(-dot(w,w)*(9000.-3000.*k))*.8+exp(-dot(w,w)*700.)*.05); }
  float vg=smoothstep(1.25,.35,length((v-vec2(.46,.47))*vec2(1.5,1.75))); a*=.22+.78*vg; a=a*(1.+a*.35)/(1.+a); o=vec4(pow(max(a,0.),vec3(1./2.2))*uA+(j-.5)/255.,1.); }`;

const lade = async (n: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; };
export class Wegboden {
  canvas: HTMLCanvasElement; licht: Weglicht[] = []; calm = false; /** Maus in Bildpunkten der Bühne, weich nachgezogen. */ maus = { x: 960, y: 1200 }; private ziel = { x: 960, y: 1300 }; private da = 0;
  private gl: WebGL2RenderingContext | null; private u: Record<string, WebGLUniformLocation | null> = {}; private tex: WebGLTexture[] = []; private ort: Wegort | null = null; private t = 0; private a = 0; private lauf = 0;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return; const p = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); for (const n of ['uM', 'uC', 'uN', 'uKalt', 'uT', 'uA', 'uMond', 'uNass', 'uFl', 'uCalm', 'uNe', 'uSt', 'uZ', 'uL', 'uF']) this.u[n] = gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray());
    ['uM', 'uC', 'uN'].forEach((n, i) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); gl.uniform1i(this.u[n]!, i); this.tex.push(t); });
    addEventListener('pointermove', e => { const r = document.querySelector('#spiel')!.getBoundingClientRect(); this.ziel = { x: (e.clientX - r.left) / r.width * 1920, y: (e.clientY - r.top) / r.height * 1080 }; });
  }
  get on(): boolean { return this.ort !== null; }
  /** Legt die Münzen in den Boden und zeigt ihn. */
  async show(o: Wegort, muenzen: Muenze[]): Promise<void> {
    const gl = this.gl, nr = ++this.lauf; if (!gl) return; const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d', { willReadFrequently: false })!;
    const bilder = await Promise.all((['m', 'c', 'n'] as const).map(async k => [await lade(`weg_${o}_${k}`), await lade(`weg_muenze_${k}`)] as const)); if (nr !== this.lauf) return;
    bilder.forEach(([b, z], i) => {
      g.globalAlpha = 1; g.drawImage(b, 0, 0, 1920, 1080);
      for (const m of muenzen) { const q = m.r * 2.32; if (i < 2) { const s = g.createRadialGradient(m.x + 5, m.y + 8, m.r * .7, m.x + 5, m.y + 8, m.r * 1.45); s.addColorStop(0, '#000000cc'); s.addColorStop(1, '#00000000'); g.fillStyle = s; g.fillRect(m.x - m.r * 2, m.y - m.r * 2, m.r * 4, m.r * 4); } g.drawImage(z, m.art * 240, 0, 240, 240, m.x - q / 2, m.y - q / 2, q, q); }
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]!); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    });
    this.ort = o; this.a = 0; this.da = 0; this.canvas.hidden = false;
  }
  hide(): void { this.lauf++; this.ort = null; this.licht = []; this.canvas.hidden = true; }
  draw(dt: number, quality: number): void {
    const gl = this.gl, o = this.ort; if (!gl || !o) return; const A = ART[o], u = this.u; this.t += dt; this.a = Math.min(1, this.a + dt * 1.8); this.da = Math.min(1, this.da + dt * .8); const z = Math.min(1, dt * 7); this.maus.x += (this.ziel.x - this.maus.x) * z; this.maus.y += (this.ziel.y - this.maus.y) * z;
    const w = Math.round(1920 * quality), h = Math.round(1080 * quality); if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = h; } gl.viewport(0, 0, w, h);
    const fl = (i: number) => this.calm ? 1 : 1 + .05 * Math.sin(this.t * 7.3 + i * 2) + .04 * Math.sin(this.t * 12.1 + i * 5) + .03 * Math.sin(this.t * 19 + i), L = [{ x: this.maus.x, y: this.maus.y, h: 120, r: 300, s: 1.35 * this.da, c: [1, .60, .28] as const }, ...this.licht].slice(0, MAX);
    gl.uniform1f(u.uT!, this.t % 900); gl.uniform1f(u.uA!, this.a); gl.uniform1f(u.uMond!, A.mond); gl.uniform1f(u.uKalt!, A.kalt); gl.uniform1f(u.uNass!, A.nass); gl.uniform1f(u.uFl!, A.flacker); gl.uniform1f(u.uCalm!, this.calm ? 1 : 0); gl.uniform3fv(u.uNe!, A.nebel); gl.uniform3fv(u.uSt!, A.staub);
    gl.uniform1i(u.uZ!, L.length); gl.uniform4fv(u.uL!, L.flatMap((l, i) => [l.x, l.y, l.h, l.s * fl(i) * (A.licht ?? 1)])); gl.uniform4fv(u.uF!, L.flatMap(l => [...l.c, l.r])); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
