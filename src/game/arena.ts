/** Die Arena merkt sich den Kampf: Blut, Gift und Ruß liegen als Schicht auf dem Boden, Rauch, Gas und Nebel hängen als Dunst in der Luft.
 *  Beides sind kleine Bilder in der Grafikkarte, die 30-mal je Sekunde Spielzeit weitergerechnet werden, unabhängig davon, wie viele Effekte es gab.
 *  Boden (`spur`): R Blut, G Gift, B Ruß, A Glut. Flüssigkeit fließt auseinander und sucht sich Rinnen, Glut erlischt, das Übrige bleibt bis zum Ende des Kampfs.
 *  Luft (`qualm`): R Rauch, G Giftgas, B Nebel und Staub, A Hitze (steigt). Wind und Druckwellen schieben alles, Nebel fließt langsam zurück.
 *  Farbe und Nässe des Bodens setzt der Baustein `SPUR` in FS_PLATZ und FS_WORLD vor der Beleuchtung, deshalb spiegeln Lachen jeden Effekt von selbst. */

/** Der Bodenstreifen, den die Spuren abdecken: oberer Rand und Höhe in Bildpunkten. */
const OBEN = 480, HOCH = 600, TAKT = 1 / 30;
/** Nebel je Ort. In der Kerzenhöhle und im schlafenden Schloss steht die Luft. */
export const NEBEL: Record<string, number> = { kueste: .55, wald: 1.15, moor: 1.35, stadt: 1, lebkuchen: .85, dach: .6, theater: .45, winter: .8, rosen: .7, dorn: 1, birken: 1.2, machandel: .9, teich: 1.05, brunnen: 1, schloss: .5, gang: .55, schlaf: 0, hoehle: 0, hoelle: .35, hohlweg: 1.05, dorf: .95, gruft: .5, thronsaal: .55, speicher: .4, ballsaal: .35 };
/** Wie lange etwas bleibt, in Sekunden bis auf ein Drittel. */
const DAUER = { blut: 150, gift: 30, russ: 240, glut: 2.8, rauch: 9, gas: 1.9, hitze: 1.6 };

const KOPF = `#version 300 es
precision highp float; precision highp int;
#define sst(a,b,x) smoothstep(a,b,x)
`, f = (x: number) => x.toFixed(5), rest = (s: number) => f(Math.exp(-TAKT / s));
export const VS_STEMPEL = `#version 300 es
layout(location=0) in vec4 aO; layout(location=1) in vec4 aS; layout(location=2) in vec4 aC; uniform vec2 uY; out vec2 v; flat out vec4 vS,vC;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1., q=c*aO.zw; float s=sin(aS.x),k=cos(aS.x); vec2 p=aO.xy+vec2(q.x*k-q.y*s,q.x*s+q.y*k); v=c; vS=aS; vC=aC; gl_Position=vec4(p.x/960.-1.,1.-(p.y-uY.x)/uY.y*2.,0.,1.); }`;
export const FS_STEMPEL = `${KOPF}
in vec2 v; flat in vec4 vS,vC; out vec4 o; uniform sampler2D uN;
void main(){ float r=length(v); if(r>1.) discard; float n=texture(uN,v*.09+vS.y).g, m=texture(uN,v*.23+vS.y*1.7).r; float a=vS.z>.5?(1.-r*r)*(1.-r*r)*(.45+1.1*n):1.-sst(.50,.72,r+(n-.5)*.75+(m-.5)*.40); o=vC*a*sst(1.,.85,r); }`;
/** Boden: Dickes fließt ins Dünne, der Untergrund leitet ungleich, so entstehen Zungen statt Kreise. Nach hinten ist der Boden verkürzt. */
export const FS_FLUSS = `${KOPF}
in vec2 v; out vec4 o; uniform sampler2D uS,uN; uniform vec2 uZ;
float leit(vec2 q){ q.y*=${f(HOCH / 1920 * 2.2)}; return .10+1.1*1.6*sst(.44,.66,texture(uN,q*2.6).r*.5+texture(uN,q*7.3).g*.5); }
void main(){ vec4 c=texture(uS,v), s=c; for(int i=0;i<4;i++){ vec2 d=i==0?vec2(uZ.x,0.):i==1?vec2(-uZ.x,0.):i==2?vec2(0.,uZ.y):vec2(0.,-uZ.y); vec4 b=texture(uS,v+d); vec2 h=max(c.rg,b.rg), k=clamp((h-.17)*1.6,0.,1.)*leit(v+d*.5)*(i<2?.23:.075); s.rg+=(b.rg-c.rg)*min(k,vec2(.24)); }
  s*=vec4(${rest(DAUER.blut)},${rest(DAUER.gift)},${rest(DAUER.russ)},${rest(DAUER.glut)}); o=clamp(s,0.,1.7); }`;
/** Luft: alles treibt mit Wind, Wirbeln und Druckwellen, Heißes steigt. */
export const FS_ZUG = `${KOPF}
in vec2 v; out vec4 o; uniform sampler2D uS,uN; uniform float uT,uNebel; uniform vec4 uSt[3];
float psi(vec2 p){ return texture(uN,vec2(p.x*.22+uT*5.,p.y*.34-uT*3.)/1024.).g*.7+texture(uN,vec2(p.x*.6-uT*9.,p.y*.8+uT*4.)/1024.).r*.3; }
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); float a=psi(p); vec2 w=vec2(psi(p+vec2(0.,14.))-a,a-psi(p+vec2(14.,0.)))*620.; vec4 c=texture(uS,v);
  w+=vec2(-16.,0.); w.y-=c.a*150.+c.r*10.; w.x+=sin(p.y*.012+uT*.7)*8.;
  for(int i=0;i<3;i++) if(uSt[i].w>0.&&uSt[i].z<1.2){ vec2 d=p-uSt[i].xy; float l=length(d)+1.,g=l-uSt[i].z*900.; w+=d/l*vec2(1.,.45)*uSt[i].w*(c.g>.05?190.:430.)*exp(-g*g/22000.)*exp(-uSt[i].z*2.4); }
  vec4 s=texture(uS,v-vec2(w.x/1920.,-w.y/1080.)*${f(TAKT)}); s*=vec4(${rest(DAUER.rauch)},${rest(DAUER.gas)},1.,${rest(DAUER.hitze)});
  float b=sst(.36,.72,texture(uN,vec2(p.x*.30+uT*9.,p.y*.9+uT*1.5)/1024.).g*.65+texture(uN,vec2(p.x*.8-uT*6.,p.y*1.7)/1024.).r*.35)*sst(380.,610.,p.y)*sst(1080.,820.,p.y);
  s.b+=(uNebel*b*(1.-min(1.,s.a*2.))-s.b)*(s.b>uNebel*b?.022:.012); s*=sst(0.,60.,p.y); o=clamp(s,0.,2.2); }`;
/** Der Dunst im Bild: hinter den Figuren voll, davor nur ein Schleier. Selbst dunkel, hell wird er im Licht der Szene. */
export const FS_DUNST = `${KOPF}
in vec2 v; out vec4 o; uniform sampler2D uS,uN,uLa; uniform float uT,uK,uDim; uniform vec3 uTint;
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); vec3 n1=texture(uN,vec2(p.x*1.1+uT*18.,p.y*1.5+uT*26.)/1024.).rgb, n2=texture(uN,vec2(p.x*2.9+uT*30.,p.y*3.3+uT*44.)/1024.).rgb;
  vec4 s=texture(uS,v+(n1.rg-.5)*vec2(.030,.045)+(n2.rg-.5)*vec2(.010,.015)); float z=n1.b*.65+n2.b*.35; vec3 d=s.rgb*sst(.18,.80,z+vec3(.22,.16,.26)*min(s.rgb,vec3(1.)))*1.25;
  vec3 L=texture(uLa,v).rgb*4.; L/=1.+.55*max(L.r,max(L.g,L.b)); vec3 A=vec3(.165,.183,.230)*uTint*(1.-.5*uDim)*(.55+.75*z);
  float g=d.r+d.g+d.b; if(g<.004) discard; vec3 c=(d.r*(vec3(.72,.68,.68)*A+vec3(.40,.37,.36)*L)+d.g*(vec3(.23,.115,.36)*(.6+.7*z)+vec3(.20,.12,.27)*L)+d.b*(A*1.15+vec3(.34,.36,.40)*L))/g;
  float a=(1.-exp(-(d.r*1.05+min(d.g,.8)*.72+d.b*.62)))*uK; o=vec4(c*(.75+.5*z)*a,a); }`;
/** Für die Boden-Shader: ändert Farbe, Relief und Nässe dort, wo etwas liegt. `n1` ist Rauschen am Ort, `glut` leuchtet selbst. */
export const SPUR = `
uniform sampler2D uSpur; uniform float uSpurK; vec3 glut=vec3(0.); float nass=0.; vec3 haut=vec3(1.);
// Eine Lache ist glatt, deshalb würde sie als ganze Fläche mit jedem Licht aufspringen. Sie nimmt Licht gedämpft an und hängt nicht am Winkel.
vec3 zahm(vec3 l){ return mix(l,l*haut*.95/(1.+1.9*max(l.r,max(l.g,l.b))),nass); }
vec4 spurAn(vec2 p){ return texture(uSpur,vec2(p.x/1920.,1.-(p.y-${f(OBEN)})/${f(HOCH)}))*sst(488.,530.,p.y)*sst(870.,790.,p.y); } // nur wo die Figuren stehen, davor und dahinter liegen Mauern und Wasser
vec3 faerbe(vec3 c,vec3 z,float a){ float l=dot(c,vec3(.35,.45,.20)); return mix(c,(l*1.15+max(c.r,max(c.g,c.b))*.35)*z,a); }
void spur(vec2 p,vec3 n1,inout vec3 a,inout vec3 b,inout vec3 d,inout vec3 n,inout float G){ if(uSpurK<.5||p.y<${f(OBEN)}) return; vec3 k3=texture(uN,vec2(p.x*3.3,p.y*7.6)/1024.+.17).rgb, k4=texture(uN,vec2(p.x*9.,p.y*21.)/1024.).rgb; vec2 q=p+(texture(uN,vec2(p.x*.55,p.y*.9)/1024.+.4).rg-.5)*vec2(60.,74.)+(n1.rg-.5)*vec2(34.,16.)+(k3.rg-.5)*vec2(30.,13.)+(k4.rg-.5)*vec2(13.,6.); vec4 s=spurAn(q); if(s.r+s.g+s.b+s.a<.01) return;
  float r=sst(.8,.2,s.b*.7+(n1.b-.5)*.5); r=(1.-r)*sst(.02,.35,s.b); a*=1.-.80*r; b*=1.-.62*r; d*=1.-.62*r; G*=1.-.7*r;
  float e=(n1.g-.5)*.30+(k3.r-.5)*.34+(k4.b-.5)*.30, h1=s.r*(1.+e*3.2), rinne=sst(.50,.16,sqrt(dot(a,vec3(.35,.45,.20)))), h2=h1*mix(.42,1.55,rinne), bl=sst(.055,.12,h2)*(.62+.38*sst(.10,.38,h2)), gi=sst(.05,.16,s.g*(1.+e*3.))*(1.-.6*bl), dick=sst(.16,.62,h1+s.g*.8); // läuft in die Vertiefungen, dünn scheint der Boden durch
  float saum=sst(.055,.12,h2)*(1.-sst(.13,.30,h2)); vec3 Zb=mix(vec3(.74,.020,.022),vec3(.44,.005,.009),dick)*(1.-.45*saum), Zg=vec3(.52,.13,.95); a=faerbe(a+.012*bl,Zb,bl*.93); b=faerbe(b+.0015*bl,Zb*1.5,bl*.90); d=faerbe(d,Zb*1.2,bl*.90); a=faerbe(a+.012*gi,Zg,gi*.8); b=faerbe(b,Zg*1.3,gi*.75); d=faerbe(d,Zg,gi*.75);
  float w=max(bl,gi); nass=w; haut=mix(vec3(.82,.58,1.),vec3(1.,.44,.40),bl/(bl+gi+.001)); vec2 g=vec2(spurAn(q+vec2(5.,0.)).r-spurAn(q-vec2(5.,0.)).r,spurAn(q+vec2(0.,4.)).r-spurAn(q-vec2(0.,4.)).r); n.xy=mix(n.xy,n.xy*(1.-.85*dick)+vec2(-g.x,g.y)*.9,w); n.z=sqrt(max(.04,1.-min(.96,dot(n.xy,n.xy)))); b+=Zb*bl*(.010+.034*sst(.30,.72,k3.r*.6+n1.g*.4))+vec3(.22,.19,.21)*bl*pow(clamp(g.y*2.2+(k3.g-.42)*1.5,0.,1.),4.)*sst(.45,.7,k4.r)*.30+Zg*gi*.016; G=mix(G,.34+.20*dick,w);
  if(s.a>.01){ vec3 k1=texture(uN,vec2(p.x*2.6,p.y*6.)/1024.).rgb, k2=texture(uN,vec2(p.x*7.,p.y*15.)/1024.+.3).rgb; float ri=pow(1.-min(1.,abs(k1.r-.5)*7.),2.)*.75+pow(1.-min(1.,abs(k2.g-.5)*6.),3.)*.55, gl=min(1.3,s.a)*ri*sst(.40,.62,k1.b*.6+n1.r*.4+.16*s.a); glut=vec3(.95,.15,.012)*gl*.8+vec3(1.,.55,.14)*pow(gl,3.)*1.1; } } // Glut sitzt nur in den Ritzen
`;

export type Fluss = 'blut' | 'gift' | 'russ' | 'glut'; export type Luft = 'rauch' | 'gas' | 'staub' | 'hitze';
const F: Record<Fluss, number> = { blut: 0, gift: 1, russ: 2, glut: 3 }, L: Record<Luft, number> = { rauch: 0, gas: 1, staub: 2, hitze: 3 };
interface Ziel { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number; }
interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation>; }
interface Feld { a: Ziel; b: Ziel; neu: number[]; /** Was noch wächst: Stempel und Zahl der Schritte, die fehlen. */ wird: { s: number[]; n: number }[]; }
/** Flecken laufen über so viele Schritte ein, statt in einem Bild dazustehen. */ const WACHS = 9;

export class Arena {
  private boden: Feld; private luft: Feld; private vao: WebGLVertexArrayObject; private vbo: WebGLBuffer; private alt = -1; private offen = 0; private frisch = true; /** Solange nichts auf dem Boden liegt, wird er nicht gerechnet. */ private nass = false; private gl: WebGL2RenderingContext;
  constructor(gl: WebGL2RenderingContext, half: boolean) {
    this.gl = gl; const ziel = (w: number, h: number): Ziel => { const tex = gl.createTexture()!, fb = gl.createFramebuffer()!; gl.bindTexture(gl.TEXTURE_2D, tex); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { fb, tex, w, h }; };
    this.boden = { a: ziel(1280, 400), b: ziel(1280, 400), neu: [], wird: [] }; this.luft = { a: ziel(320, 180), b: ziel(320, 180), neu: [], wird: [] };
    this.vao = gl.createVertexArray()!; this.vbo = gl.createBuffer()!; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); [0, 1, 2].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); });
  }
  get spurBild(): WebGLTexture { return this.boden.a.tex; }
  get dunstBild(): WebGLTexture { return this.luft.a.tex; }
  /** Neuer Kampf, sauberer Boden, klare Luft. */
  leer(): void { this.frisch = true; this.boden.neu = []; this.boden.wird = []; this.luft.neu = []; }
  /** Etwas landet auf dem Boden. r ist die halbe Breite, `lang` zieht den Fleck in Richtung `rot`. */
  spur(was: Fluss, x: number, y: number, r: number, menge = 1, lang = 1, rot = 0): void { const weich = was === 'glut' || was === 'russ' ? 1 : 0; this.stempel(this.boden, F[was], x, y, r * lang, r * .42, rot, weich, menge);
    if (!weich && r > 16) for (let i = 0, n = 4 + r / 9; i < n; i++) { const w = Math.random() * 6.283, d = r * (.85 + .9 * Math.random() ** 2), k = 2.5 + 7 * Math.random() ** 3; this.stempel(this.boden, F[was], x + Math.cos(w) * d * lang, y + Math.sin(w) * d * .42, k * (1 + .5 * Math.abs(Math.cos(w))), k * .5, 0, 0, .3); } } // Spritzer rundherum
  /** Etwas verteilt sich in der Luft. */
  qualm(was: Luft, x: number, y: number, r: number, menge = 1, platt = .8): void { this.stempel(this.luft, L[was], x, y, r, r * platt, 0, 1, menge); }
  private stempel(f: Feld, k: number, x: number, y: number, rx: number, ry: number, rot: number, weich: number, menge: number): void { if (f.neu.length > 12 * 600 || f.wird.length > 400 || !(menge > 0)) return; const waechst = f === this.boden && !weich, c = [0, 0, 0, 0]; c[k] = waechst ? menge / WACHS : menge; const s = [x, y, rx, ry, rot, Math.random() * 7, weich, 0, ...c]; if (waechst) f.wird.push({ s, n: WACHS }); else f.neu.push(...s); }

  /** Rechnet Boden und Luft bis zur Spielzeit `t` weiter. */
  schritt(t: number, pr: Record<string, Prog>, rauschen: WebGLTexture | null, leer: WebGLVertexArrayObject, ort: string, stoss: readonly (readonly [number, number, number, number])[]): void {
    const gl = this.gl, nebel = NEBEL[ort] ?? 0; let dt = t - this.alt; if (this.alt < 0 || dt < 0 || dt > 1) dt = 0; this.alt = t; this.offen = Math.min(4 * TAKT, this.offen + dt);
    if (this.frisch) { this.frisch = false; this.nass = false; gl.clearColor(0, 0, 0, 0); for (const z of [this.boden.a, this.boden.b, this.luft.a, this.luft.b]) { gl.bindFramebuffer(gl.FRAMEBUFFER, z.fb); gl.clear(gl.COLOR_BUFFER_BIT); } this.laufe(this.luft, pr.zug!, rauschen, leer, t, nebel, stoss, 40); }
    const n = Math.floor(this.offen / TAKT + 1e-6); if (n) this.boden.wird = this.boden.wird.filter(w => { const m = Math.min(n, w.n), s = w.s.slice(); for (let i = 8; i < 12; i++) s[i]! *= m; this.boden.neu.push(...s); return (w.n -= m) > 0; });
    this.nass ||= this.boden.neu.length > 0; this.praege(this.boden, pr.stempel!, rauschen, OBEN, HOCH); this.praege(this.luft, pr.stempel!, rauschen, 0, 1080);
    if (!n) return; this.offen -= n * TAKT; if (this.nass) this.laufe(this.boden, pr.fluss!, rauschen, leer, t, 0, [], n); this.laufe(this.luft, pr.zug!, rauschen, leer, t, nebel, stoss, n);
  }
  private praege(f: Feld, p: Prog, rauschen: WebGLTexture | null, y0: number, h: number): void {
    if (!f.neu.length) return; const gl = this.gl; gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rauschen); gl.uniform1i(p.u.uN!, 0); gl.uniform2f(p.u.uY!, y0, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.a.fb); gl.viewport(0, 0, f.a.w, f.a.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f.neu), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.neu.length / 12); gl.disable(gl.BLEND); f.neu = [];
  }
  private laufe(f: Feld, p: Prog, rauschen: WebGLTexture | null, leer: WebGLVertexArrayObject, t: number, nebel: number, stoss: readonly (readonly [number, number, number, number])[], n: number): void {
    const gl = this.gl; gl.useProgram(p.p); gl.uniform1i(p.u.uS!, 0); gl.uniform1i(p.u.uN!, 1); if (p.u.uZ) gl.uniform2f(p.u.uZ, 1 / f.a.w, 1 / f.a.h); if (p.u.uT) gl.uniform1f(p.u.uT, t % 600); if (p.u.uNebel) gl.uniform1f(p.u.uNebel, nebel); if (p.u.uSt) gl.uniform4fv(p.u.uSt, [0, 1, 2].flatMap(i => stoss[i] ?? [0, 0, 0, 0]));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rauschen); gl.activeTexture(gl.TEXTURE0); gl.viewport(0, 0, f.a.w, f.a.h); gl.bindVertexArray(leer);
    for (let i = 0; i < n; i++) { gl.bindTexture(gl.TEXTURE_2D, f.a.tex); gl.bindFramebuffer(gl.FRAMEBUFFER, f.b.fb); gl.drawArrays(gl.TRIANGLES, 0, 3); [f.a, f.b] = [f.b, f.a]; }
  }
}
