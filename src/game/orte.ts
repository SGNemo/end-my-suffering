/** Bilder hinter Map und Ereignissen: ein eigener kleiner Zeichner. Jeder Ort hat seinen eigenen Stil und lebt ein wenig. */
import { BILD } from './assets.ts';

export type Ort = 'karte' | 'brunnen' | 'riesenkind' | 'suppe' | 'fuchs' | 'galgen' | 'shop';
export interface Licht { x: number; y: number; r: number; s: number; c: readonly [number, number, number]; }
const STIL: Record<Ort, number> = { karte: 0, brunnen: 1, riesenkind: 2, suppe: 3, fuchs: 4, galgen: 5, shop: 6 }, MAX = 40;

const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC,uM; uniform float uT,uA,uDim,uCalm; uniform int uS,uN; uniform vec2 uP; uniform vec4 uL[${MAX}]; uniform vec3 uF[${MAX}];
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+19.)*.2; }
float sst(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){ vec2 px=v*vec2(1920.,1080.); vec3 c; float T=uT;
  if(uS==0){ c=texture(uC,v).rgb; float e=texture(uM,v).r, nb=fb(px*.006+vec2(T*.03,0.));
    vec3 base=vec3(.16,.155,.20)*e*(.55+.5*nb)+vec3(.006,.005,.010), a=vec3(0.); float k=0.;
    for(int i=0;i<uN;i++){ vec2 d=(px-uL[i].xy)*vec2(1.,1.35); float q=exp(-dot(d,d)/(uL[i].z*uL[i].z))*uL[i].w; a+=uF[i]*q; k+=q; }
    c=base+c*a*(1.05+.35*e)+a*a*.02; float fog=sst(.42,.85,fb(vec2(px.x*.0016-T*.012,px.y*.005+3.)))*sst(1150.,1700.,px.x); c+=vec3(.05,.085,.075)*fog*(.5+k);
    float vg=sst(1.35,.45,length((v-.5)*vec2(1.7,1.9))); c*=.25+.75*vg; }
  else { vec4 m0=texture(uM,v); vec2 par=uP*(m0.g-.45)*.0065*(1.-uCalm), q=v+par;
    if(uS==2){ float f=floor(T*5.); q+=(vec2(vn(px*.02+f*7.),vn(px*.02+f*7.+90.))-.5)*.0016*(1.-uCalm); q.y+=(q.y-.86)*m0.b*.012*sin(T*1.15); }
    if(uS==3){ q.x+=sin(px.y*.03+T*3.)*.0012*m0.b; }
    if(uS==4){ T=floor(T*8.)/8.; q=(floor(v*vec2(320.,180.))+.5)/vec2(320.,180.); }
    c=texture(uC,q).rgb; vec3 m=texture(uM,q).rgb; float fl=.5+.5*(sin(T*9.1)*.4+sin(T*14.7+1.)*.35+sin(T*5.3+2.)*.25);
    if(uS==1){ c+=m.b*c*(1.1*sin(T*1.7+h1(floor(px/36.))*40.))*(1.-uCalm*.7)*.9; c+=vec3(.10,.42,.62)*m.r*.32*(.5+.5*sin(px.x*.05+sin(px.y*.09+T*1.3)*2.+T*1.8));
      for(int i=0;i<3;i++){ float s=float(i)*37.+3.,per=7.+s*.05,u=fract(T/per+s*.13); vec2 a=vec2(300.+500.*h1(vec2(s,floor(T/per+s*.13))),40.),d=px-a-vec2(900.,260.)*u*2.2; d=vec2(dot(d,normalize(vec2(900.,260.))),dot(d,normalize(vec2(-260.,900.)))); c+=vec3(1.,.9,.6)*exp(-abs(d.y)*.9)*sst(-170.,0.,d.x)*sst(5.,0.,d.x)*sst(0.,.05,u)*sst(.4,.2,u)*float(i==0); } }
    else if(uS==2){ c*=1.+m.r*.35*sin(T*2.1); for(int i=0;i<3;i++){ float u=fract(T*.16+float(i)/3.); vec2 z=vec2(455.+u*150.+sin(u*7.)*18.,560.-u*330.),d=(px-z)/(20.+26.*u); d+=(vec2(vn(px*.05),vn(px*.05+50.))-.5)*.25; float s=min(max(abs(d.x)-.8,abs(abs(d.y)-.8)),max(abs(d.y)-.8,abs(d.x+d.y)*.707)); c=mix(c,vec3(1.,.95,.8),sst(.26,.12,s)*sst(0.,.12,u)*sst(1.,.7,u)*(.55+.6*vn(px*.35))); } }
    else if(uS==3){ c*=1.+m.r*.28*(fl-.5)*(1.-uCalm*.6); vec2 g=vec2((px.x-700.)/230.,(560.-px.y)/520.); float wd=.55+.5*g.y,s=fb(vec2(g.x*1.5/wd+sin(g.y*4.-T)*.25,g.y*2.6-T*.55))*sst(1.,.2,abs(g.x)/wd)*sst(-.02,.12,g.y)*sst(1.05,.35,g.y); vec2 r=mat2(.7071,.7071,-.7071,.7071)*px/13.; float dt=length(fract(r)-.5); c=mix(c,vec3(.62,1.,.28),sst(.03,-.03,dt-.78*sqrt(max(0.,s-.16)))*.92);
      for(int i=0;i<5;i++){ float n=float(i),u=fract(T*(.5+.13*n)+n*.37); vec2 p=vec2(590.+n*58.+20.*sin(n*9.),(612.-90.*u)); float d=length(px-p)/(9.+7.*fract(n*.61)); c=mix(c,vec3(.03,.0,.05),sst(1.25,1.1,d)*sst(1.,.9,u)); c=mix(c,vec3(.78,1.,.45),sst(1.,.85,d)*sst(1.,.9,u)); } }
    else if(uS==4){ c*=1.+m.r*.45*(fl-.4)*(1.-uCalm*.6); vec2 g=floor(v*vec2(320.,180.)); for(int i=0;i<9;i++){ float n=float(i); vec2 p=vec2(24.+n*33.+10.*sin(T*.5+n*2.),70.+30.*sin(n*5.)+9.*cos(T*.7+n)); float on=step(.25,sin(T*1.3+n*2.4)); if(length(g-floor(p))<.8) c=mix(c,vec3(1.,.93,.45),on); else if(length(g-floor(p))<2.3) c+=vec3(.30,.26,.05)*on; } }
    else if(uS==6){ float s=step(.035,h1(vec2(floor(T*11.),3.)))*.5+.5, z=step(.78,vn(vec2(T*1.4,9.))); c*=mix(1.,mix(1.05+.05*sin(T*31.),.42+.6*s,z*(1.-uCalm)),m.r); c*=1.+.05*sin(T*2.3+px.x*.004);
      float w=m.b; if(w>.02){ vec2 r=vec2((vn(vec2(px.x*.01,px.y*.09-T*1.1))-.5)*.012,0.)*w; c=mix(c,texture(uC,q+r).rgb,.8); vec2 g=px/vec2(70.,26.); vec2 id=floor(g); float a=fract(T*.9+h1(id)); float d=abs(length((fract(g)-.5)*vec2(1.,1.))-a*.45); c+=vec3(.5,.7,1.)*sst(.06,.0,d)*(1.-a)*w*step(.72,h1(id+floor(T*.9+h1(id))))*.35*(1.-uCalm); }
      for(int i=0;i<3;i++){ float n=float(i); vec2 g=vec2(px.x*(.030+.012*n)+px.y*.0035,px.y*.0028+T*(-2.6-.5*n)); vec2 id=floor(vec2(g.x,g.y)); float h=h1(id+n*17.); float d=abs(fract(g.x)-.2-.6*h)*(33.-n*7.); float y=fract(g.y); c+=vec3(.45,.55,1.)*sst(1.1,.2,d)*sst(0.,.1,y)*sst(.42,.1,y)*step(.62,h)*(.20-.04*n)*(1.-uCalm*.7); } }
    else { float n=fb(px*.0045+vec2(T*.10,-T*.05)),n2=vn(px*.012-T*.2); c*=mix(1.,.62+.85*n,m.b); c*=1.+m.r*.22*sin(T*.9)+.10*(n2-.5); vec2 d=px-vec2(1035.,240.); float an=atan(d.y,d.x),ry=sst(.45,.8,vn(vec2(an*7.+T*.05,T*.13)))*sst(1500.,120.,length(d)); c+=vec3(1.,.70,.32)*ry*.13; vec2 s=vec2(px.x*.012+sin(px.y*.004+T*.2),px.y*.012-T*.10); float dd=length(fract(s)-.5),hh=h1(floor(s)); c+=vec3(1.,.85,.55)*sst(.05,.0,dd)*step(.86,hh)*ry*2.; }
    float rt=uS==4?floor(v.x*40.)/40.:v.x; c*=mix(1.,.10,sst(.50,.72,rt)); c*=.35+.65*sst(1.5,.55,length((v-vec2(.38,.52))*vec2(1.5,1.6))); }
  c*=1.-uDim; o=vec4(c*uA,1.); }`;

export class Orte {
  canvas: HTMLCanvasElement; ort: Ort | null = null; dim = 0; calm = false; licht: Licht[] = []; private t = 0; private a = 0; private dimNow = 0; private next: Ort | null = null;
  private gl: WebGL2RenderingContext | null; private p: WebGLProgram | null = null; private tex = new Map<string, WebGLTexture>(); private u: Record<string, WebGLUniformLocation | null> = {}; private mx = 0; private my = 0; private px = 0; private py = 0;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return;
    const p = this.p = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); for (const n of ['uC', 'uM', 'uT', 'uA', 'uDim', 'uCalm', 'uS', 'uN', 'uP', 'uL', 'uF']) this.u[n] = gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray());
    addEventListener('pointermove', e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; });
  }
  get on(): boolean { return this.ort !== null; }
  private async load(n: string): Promise<void> {
    if (this.tex.has(n) || !this.gl) return; const im = new Image(); im.src = BILD[n]!; await im.decode(); const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    const f = n === 'ort_fuchs' ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); this.tex.set(n, t);
  }
  /** Wechselt weich zu einem Ort. */
  async show(o: Ort): Promise<void> { this.next = o; await Promise.all([this.load('ort_' + o), this.load(o === 'karte' ? 'ort_karte_l' : `ort_${o}_m`)]); if (this.next !== o) return; this.ort = o; this.a = 0; this.dim = this.dimNow = 0; this.canvas.hidden = false; }
  hide(): void { this.next = null; this.ort = null; this.licht = []; this.canvas.hidden = true; }
  draw(dt: number, quality: number): void {
    const gl = this.gl, o = this.ort; if (!gl || !o) return; this.t += dt; this.a = Math.min(1, this.a + dt * 3); this.dimNow += (this.dim - this.dimNow) * Math.min(1, dt * 6); this.px += (this.mx - this.px) * Math.min(1, dt * 3); this.py += (this.my - this.py) * Math.min(1, dt * 3);
    const w = Math.round(1920 * quality), h = Math.round(1080 * quality); if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = h; } gl.viewport(0, 0, w, h); const u = this.u, L = this.licht.slice(0, MAX);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.get('ort_' + o)!); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.get(o === 'karte' ? 'ort_karte_l' : `ort_${o}_m`)!); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uC!, 0); gl.uniform1i(u.uM!, 1); gl.uniform1f(u.uT!, this.t); gl.uniform1f(u.uA!, this.a); gl.uniform1f(u.uDim!, this.dimNow); gl.uniform1f(u.uCalm!, this.calm ? 1 : 0); gl.uniform1i(u.uS!, STIL[o]); gl.uniform1i(u.uN!, L.length); gl.uniform2f(u.uP!, this.px, this.py);
    if (L.length) { const fl = (i: number) => 1 + (this.calm ? 0 : .06 * Math.sin(this.t * 7 + i * 2) + .05 * Math.sin(this.t * 11.3 + i)); gl.uniform4fv(u.uL!, L.flatMap((l, i) => [l.x, l.y, l.r, l.s * fl(i)])); gl.uniform3fv(u.uF!, L.flatMap(l => [...l.c])); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
