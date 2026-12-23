/** Bilder hinter Map und Ereignissen: ein eigener kleiner Zeichner. Jeder Ort hat seinen eigenen Stil und lebt ein wenig. */
import { BILD } from './assets.ts';

export type Ort = 'karte' | 'schloss' | 'stadt' | 'lebkuchen' | 'hoehle' | 'schlaf' | 'brunnen' | 'riesenkind' | 'suppe' | 'fuchs' | 'galgen' | 'shop';
export interface Licht { x: number; y: number; r: number; s: number; c: readonly [number, number, number]; }
const STIL: Record<Ort, number> = { karte: 0, schloss: 0, stadt: 0, lebkuchen: 0, hoehle: 0, schlaf: 0, brunnen: 1, riesenkind: 2, suppe: 3, fuchs: 4, galgen: 5, shop: 6 }, MAX = 40;

const VS = `#version 300 es
out vec2 v0; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v0=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v0; vec2 v; out vec4 o; uniform sampler2D uC,uM; uniform float uT,uA,uDim,uCalm,uNeon; uniform int uS,uN; uniform vec2 uP; uniform vec4 uL[${MAX}]; uniform int uK; uniform vec4 uW[8]; uniform vec3 uF[${MAX}];
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+19.)*.2; }
float sst(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){ v=v0; if(uS==6) v=vec2(.635,.347)+(v-vec2(.845,.28))/1.1; /* Theke rechts neben die Händlerin */ else if(uS>0) v+=vec2(-.243,.08); vec2 px=v*vec2(1920.,1080.); vec3 c; float T=uT;
  if(uS==0){ float d=sst(.30,1.,v.y), sk=sst(.27,.12,v.y); vec2 q=v+uP*(.0012+.0085*d)*(1.-uCalm); q=(q-.5)*.985+.5;
    q+=sk*vec2(.0035*sin(T*.05+v.y*9.),0.)+sk*(vec2(vn(px*.004+T*.05),vn(px*.004+T*.05+40.))-.5)*.010; c=texture(uC,q).rgb; vec3 e=texture(uM,q).rgb; float see=sst(1.,.80,length((px-vec2(1120.,703.))/vec2(530.,40.)));
    c*=1.+see*(.55*sst(.55,.8,vn(vec2(px.x*.022,px.y*.32-T*1.1)))-.12); c*=1.+sst(.55,.9,c.r-c.b*.6)*.35*(vn(vec2(T*3.,px.y*.02))-.5)*(1.-uCalm);
    vec3 a=vec3(0.); for(int i=0;i<uN;i++){ vec2 z=(px-uL[i].xy)*vec2(1.,1.25); float r=dot(z,z)/(uL[i].z*uL[i].z); a+=uF[i]*uL[i].w*(exp(-r)+.10*exp(-r*.22)); } c+=e*a*1.15;
    float n=fb(vec2(px.x*.0019-T*.018,px.y*.0062+T*.004)), band=exp(-pow((px.y-470.)/70.,2.))*.6+exp(-pow((px.y-650.)/60.,2.))*.8+exp(-pow((px.y-860.)/80.,2.)); c+=(vec3(.085,.115,.175)+a*.22)*sst(.40,.85,n)*band*(.55+.45*sst(200.,700.,px.x));
    for(int i=0;i<uK;i++){ vec2 z=vec2(px.x-uW[i].x,uW[i].y-px.y)/uW[i].z; if(abs(z.x)<1.&&z.y>-.2&&z.y<1.5){ float s=float(i)*7.3, n1=fb(vec2(z.x*1.7+s,z.y*1.5-T*1.7)), n2=fb(vec2(z.x*4.2-s,z.y*2.8-T*2.9)); float x=z.x+(n1-.5)*1.05*z.y+(n2-.5)*.22, w=.40*pow(max(0.,1.18-z.y),.62)*sst(-.10,.22,z.y);
      float h=clamp(1.-abs(x)/max(w,.02),0.,1.); h=clamp(h*(1.35-z.y*.55)-n2*z.y*.95,0.,1.); c=mix(c,vec3(0.),h*.35); c+=(vec3(1.,.30,.045)*h*1.5+vec3(1.,.72,.30)*pow(h,2.2)*1.9)*uW[i].w; } }
    float vg=sst(1.35,.45,length((v-.5)*vec2(1.6,1.75))); c*=.35+.65*vg; }
  else { vec4 m0=texture(uM,v); vec2 par=uP*(m0.g-.45)*.0065*(1.-uCalm), q=v+par;
    if(uS==2){ float f=floor(T*5.); q+=(vec2(vn(px*.02+f*7.),vn(px*.02+f*7.+90.))-.5)*.0016*(1.-uCalm); q.y+=(q.y-.86)*m0.b*.012*sin(T*1.15); }
    if(uS==3){ q.x+=sin(px.y*.03+T*3.)*.0012*m0.b; }
    if(uS==4){ T=floor(T*8.)/8.; q=(floor(v*vec2(320.,180.))+.5)/vec2(320.,180.); }
    c=texture(uC,q).rgb; vec3 m=texture(uM,q).rgb; float fl=.5+.5*(sin(T*9.1)*.4+sin(T*14.7+1.)*.35+sin(T*5.3+2.)*.25);
    if(uS==1){ c+=m.b*c*(1.1*sin(T*1.7+h1(floor(px/36.))*40.))*(1.-uCalm*.7)*.9; c+=vec3(.10,.42,.62)*m.r*.32*(.5+.5*sin(px.x*.05+sin(px.y*.09+T*1.3)*2.+T*1.8));
      for(int i=0;i<3;i++){ float s=float(i)*37.+3.,per=7.+s*.05,u=fract(T/per+s*.13); vec2 a=vec2(300.+500.*h1(vec2(s,floor(T/per+s*.13))),40.),d=px-a-vec2(900.,260.)*u*2.2; d=vec2(dot(d,normalize(vec2(900.,260.))),dot(d,normalize(vec2(-260.,900.)))); c+=vec3(1.,.9,.6)*exp(-abs(d.y)*.9)*sst(-170.,0.,d.x)*sst(5.,0.,d.x)*sst(0.,.05,u)*sst(.4,.2,u)*float(i==0); } }
    else if(uS==2){ c*=1.+m.r*.35*sin(T*2.1); float nb=fb(vec2(px.x*.0022-T*.03,px.y*.006+T*.006)); c+=vec3(.10,.105,.12)*sst(.45,.85,nb)*sst(520.,900.,px.y)*(1.-uCalm*.5); }
    else if(uS==3){ c*=1.+m.r*.28*(fl-.5)*(1.-uCalm*.6); vec2 g=vec2((px.x-930.)/190.,(770.-px.y)/560.); float wd=.55+.5*g.y,s=fb(vec2(g.x*1.5/wd+sin(g.y*4.-T)*.25,g.y*2.6-T*.55))*sst(1.,.2,abs(g.x)/wd)*sst(-.02,.12,g.y)*sst(1.05,.35,g.y); vec2 r=mat2(.7071,.7071,-.7071,.7071)*px/13.; float dt=length(fract(r)-.5); c=mix(c,vec3(.20,.46,.12),sst(.03,-.03,dt-.66*sqrt(max(0.,s-.20)))*.75);
      for(int i=0;i<5;i++){ float n=float(i),u=fract(T*(.5+.13*n)+n*.37); vec2 p=vec2(830.+n*48.+16.*sin(n*9.),(792.-70.*u)); float d=length(px-p)/(6.+5.*fract(n*.61)); c=mix(c,vec3(.03,.0,.05),sst(1.25,1.1,d)*sst(1.,.9,u)); c=mix(c,vec3(.55,.86,.28),sst(1.,.85,d)*sst(1.,.9,u)); } }
    else if(uS==4){ c*=1.+m.r*.45*(fl-.4)*(1.-uCalm*.6); vec2 g=floor(v*vec2(320.,180.)); for(int i=0;i<4;i++){ float n=float(i); vec2 p=vec2(90.+n*38.+10.*sin(T*.5+n*2.),70.+30.*sin(n*5.)+9.*cos(T*.7+n)); float on=step(.25,sin(T*1.3+n*2.4)); if(length(g-floor(p))<.8) c=mix(c,vec3(.80,.50,.20),on); else if(length(g-floor(p))<2.3) c+=vec3(.14,.07,.02)*on; } }
    else if(uS==6){ // Bild des Auftraggebers: bleibt, wie es ist. Darüber nur Licht der Röhre, Nebel und Nieseln.
      float z=step(.86,vn(vec2(T*1.1,9.)))*step(.45,h1(vec2(floor(T*13.),3.)))*(1.-uCalm); c*=mix(1.15,(1.75+.07*sin(T*2.1))*(1.-.45*z),m.r); c+=c*m.g*.35*(1.-z)+vec3(1.,.24,.78)*sst(520.,0.,length((px-vec2(1219.,375.))*vec2(.62,1.)))*.11*(1.-.6*z);
      float n=fb(px*vec2(.0022,.0055)+vec2(T*.055,-T*.012)); c+=vec3(.16,.21,.30)*sst(.42,.95,n)*sst(420.,900.,px.y)*.55; c+=vec3(.75,.16,.58)*sst(.45,.95,n)*sst(620.,60.,length((px-vec2(1200.,900.))*vec2(1.,1.4)))*.22*uNeon;
      for(int i=0;i<2;i++){ float k=float(i); vec2 g=vec2(px.x*(.030+.014*k)+px.y*.0035,px.y*.0028+T*(-2.2-.5*k)); vec2 id=floor(g); float h=h1(id+k*17.); float d=abs(fract(g.x)-.2-.6*h)*(33.-k*8.); float y=fract(g.y); c+=vec3(.45,.5,.8)*sst(1.,.2,d)*sst(0.,.1,y)*sst(.42,.1,y)*step(.74,h)*.07*(1.-uCalm*.7); } }
    else { float n=fb(px*.0045+vec2(T*.10,-T*.05)),n2=vn(px*.012-T*.2); c*=mix(1.,.62+.85*n,m.b); c*=1.+m.r*.22*sin(T*.9)+.10*(n2-.5); vec2 d=px-vec2(827.,377.); float an=atan(d.y,d.x),ry=sst(.45,.8,vn(vec2(an*7.+T*.05,T*.13)))*sst(1500.,120.,length(d)); c+=vec3(1.,.70,.32)*ry*.06; vec2 s=vec2(px.x*.012+sin(px.y*.004+T*.2),px.y*.012-T*.10); float dd=length(fract(s)-.5),hh=h1(floor(s)); c+=vec3(1.,.85,.55)*sst(.05,.0,dd)*step(.86,hh)*ry*2.; }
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
    const f = n === 'ort_fuchs' ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); this.tex.set(n, t);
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
