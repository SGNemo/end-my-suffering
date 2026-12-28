/** Glut statt Schwarzblende: Ein Bildschirm verbrennt vom Klick her, und durch das verkohlte Blatt brennt sich der nächste frei.
 *  `zu` schließt, `auf` öffnet. `auf` darf jeder neue Bildschirm rufen, ohne vorher zu fragen: Ist nichts zu, passiert nichts.
 *  Dasselbe Feuer frisst auch ein einzelnes Bild (`Brandbild`), zum Beispiel den besiegten Boss. */
type RGB = readonly [number, number, number];
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.3; a*=.5; } return s; }
// Glühende Kante: weiß, dann Farbe, dann Rot. k ist der Abstand zur Brandlinie.
vec3 kante(float k,vec3 c,float n){ float h=exp(-k*k*2600.)*1.5, m=exp(-abs(k)*21.)*(.55+.9*n), w=exp(-abs(k)*6.)*.20; return vec3(1.,.93,.80)*h+c*m*1.5+mix(c,vec3(1.,.16,.02),.55)*w; }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float uP,uQ,uT; uniform vec2 uO,uR; uniform vec3 uC;
${NOISE}
void main(){ vec2 px=v*vec2(1920.,1080.); float n=fb(px*.0052+uT*.02), z=fb(px*.028+vec2(0.,uT*.25)); float d=length((px-uO)*vec2(1.,1.12))/uR.x, f=d*.80+(n-.5)*.62+(z-.5)*.07;
  float a=uP*1.62-.42-f, b=uQ*1.62-.42-(length((px-uO)*vec2(1.,1.12))/uR.x*.80+(fb(px*.0061+31.)-.5)*.62+(z-.5)*.07);
  float deck=smoothstep(0.,.012,a)*(1.-smoothstep(-.012,0.,b)); vec3 g=vec3(0.);
  if(uP<1.) g+=kante(a,uC,z); if(uQ>0.) g+=kante(b,uC,z)*step(.0,a);
  // Im Kohlepapier glimmen Risse nach, dicht hinter der Kante am hellsten
  float riss=pow(1.-abs(2.*fb(px*.011+5.)-1.),9.); g+=deck*riss*uC*(.85*exp(-max(a,0.)*3.2)+.35*exp(-max(-b,0.)*5.)*step(.001,uQ))*(.6+.5*sin(uT*9.+n*30.));
  // Funken steigen von der Kante auf
  for(int i=0;i<2;i++){ float q=float(i); vec2 s=vec2(px.x/(64.+30.*q)+.5*sin(uT*1.7+px.y*.011+q),px.y/(92.+40.*q)+uT*(2.6+q)), id=floor(s), w=fract(s)-.5-.6*(vec2(h1(id+q),h1(id+7.))-.5); float nah=exp(-abs(uQ>0.?b:a)*5.); g+=mix(uC,vec3(1.,.8,.5),.5)*step(.72,h1(id+q*9.))*nah*exp(-dot(w*vec2(1.5,.8),w*vec2(1.5,.8))*420.)*2.2; }
  g=g/(1.+g*.35); vec3 kohle=vec3(.012,.009,.012)*(.6+n); o=vec4(kohle*deck+g,clamp(max(deck,max(g.r,max(g.g,g.b))*.55),0.,1.)); }`;
const FB = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float uP,uT; uniform vec2 uO,uR; uniform vec3 uC; uniform sampler2D uI;
${NOISE}
void main(){ vec2 px=v*uR; vec4 c=texture(uI,v); float n=fb(px*.0085), z=fb(px*.035+vec2(0.,uT*.3)); float f=length((px-uO)/uR.y)*.62+(n-.5)*.85+(z-.5)*.10, a=uP*1.75-.50-f;
  float weg=smoothstep(0.,.014,a), ver=smoothstep(-.17,0.,a); vec3 k=c.rgb*mix(1.,.10,ver); vec3 g=kante(a,uC,z)*step(.001,uP)*c.a;
  g+=c.a*(1.-weg)*ver*pow(1.-abs(2.*fb(px*.02+9.)-1.),7.)*uC*1.1; float flug=c.a*weg*step(.84,vn(px*.11+vec2(sin(px.y*.02+uT)*2.,uT*5.)))*exp(-a*5.); g+=uC*flug*1.3;
  g=g/(1.+g*.3); o=vec4(k*c.a*(1.-weg)+g,clamp(max(c.a*(1.-weg),max(g.r,g.g)*.6),0.,1.)); }`;

class Zeichner {
  gl: WebGL2RenderingContext; u: Record<string, WebGLUniformLocation | null> = {};
  constructor(c: HTMLCanvasElement, fs: string) {
    const gl = this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })!; if (!gl) throw new Error('WebGL'); const p = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); for (const n of ['uP', 'uQ', 'uT', 'uO', 'uR', 'uC', 'uI']) this.u[n] = gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray());
  }
  male(p: number, q: number, t: number, o: readonly [number, number], r: readonly [number, number], c: RGB): void { const { gl, u } = this; gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.uniform1f(u.uP!, p); gl.uniform1f(u.uQ!, q); gl.uniform1f(u.uT!, t); gl.uniform2f(u.uO!, ...o); gl.uniform2f(u.uR!, ...r); gl.uniform3f(u.uC!, ...c); gl.drawArrays(gl.TRIANGLES, 0, 3); }
}
export const GLUT: RGB = [1, .42, .09];
/** Wie lange das Verbrennen und das Freibrennen dauern, in Sekunden. */
const ZU = .42, AUF = .72;
export class Brand {
  private z: Zeichner | null = null; private ist: 'offen' | 'zu' | 'auf' = 'offen'; private nr = 0; private o: [number, number] = [960, 540]; private r: [number, number] = [1100, 0]; private c: RGB = GLUT; private t = 0; private angst = 0;
  ruhig = false; aus = false; private canvas: HTMLCanvasElement;
  constructor(canvas: HTMLCanvasElement) { this.canvas = canvas; }
  private ort(x: number, y: number): void { this.o = [x, y]; this.r = [Math.max(...[[0, 0], [1920, 0], [0, 1080], [1920, 1080]].map(([a, b]) => Math.hypot(a! - x, (b! - y) * 1.12))), 0]; }
  private lauf(dauer: number, f: (k: number) => void): Promise<boolean> {
    const nr = ++this.nr, an = performance.now(); return new Promise(res => { const bild = (): void => { if (nr !== this.nr) return res(false); const s = (performance.now() - an) / 1000, k = Math.min(1, s / dauer); this.t += 1 / 60; f(k); if (k < 1) requestAnimationFrame(bild); else res(true); }; bild(); });
  }
  /** Verbrennt, was zu sehen ist. Danach ist alles schwarz, bis `auf` kommt. */
  async zu(x = 960, y = 540, farbe: RGB = GLUT): Promise<void> {
    if (this.aus || this.ist === 'zu') return; const c = this.canvas; this.ist = 'zu'; this.c = farbe; c.hidden = false; clearTimeout(this.angst); this.angst = window.setTimeout(() => this.auf(), 20000);
    if (!this.ruhig) try { this.z ??= new Zeichner(c, FS); } catch { this.z = null; }
    this.ort(x, y); if (this.ruhig || !this.z) { c.style.background = '#030204'; await this.lauf(.25, k => { c.style.opacity = String(k); }); return; }
    c.style.background = ''; c.style.opacity = '1'; await this.lauf(ZU, k => this.z!.male(k * (.55 + .45 * k), 0, this.t, this.o, this.r, this.c));
  }
  /** Brennt den neuen Bildschirm frei, von (x, y) aus. */
  auf(x = this.o[0], y = this.o[1]): void {
    if (this.ist !== 'zu') return; this.ist = 'auf'; clearTimeout(this.angst); const c = this.canvas, weg = (gut: boolean): void => { if (gut) { this.ist = 'offen'; c.hidden = true; } };
    // Ein Bild warten: Der neue Bildschirm soll stehen, bevor man ihn sieht
    requestAnimationFrame(() => requestAnimationFrame(() => { if (this.ist !== 'auf') return; if (this.ruhig || !this.z) { void this.lauf(.35, k => { c.style.opacity = String(1 - k); }).then(weg); return; } this.ort(x, y); void this.lauf(AUF, k => this.z!.male(1, k * (.45 + .55 * k), this.t, this.o, this.r, this.c)).then(weg); }));
  }
  get dicht(): boolean { return this.ist === 'zu'; }
}
/** Ein Bild, das verbrennt. `bis` lässt einen Rest stehen. */
export class Brandbild {
  private z: Zeichner | null = null; private c: HTMLCanvasElement; private an = 0;
  constructor(c: HTMLCanvasElement, bild: HTMLImageElement, schnitt: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    this.c = c; try { this.z = new Zeichner(c, FB); } catch { return; } const gl = this.z.gl, l = document.createElement('canvas'); l.width = c.width; l.height = c.height; const g = l.getContext('2d')!, k = Math.max(l.width / bild.naturalWidth, l.height / bild.naturalHeight), w = bild.naturalWidth * k, h = bild.naturalHeight * k; g.drawImage(bild, (l.width - w) / 2, (l.height - h) * .2, w, h); schnitt(g, l.width, l.height);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); this.male(0);
  }
  male(p: number, farbe: RGB = GLUT, ort: readonly [number, number] = [.5, .95]): void { this.z?.male(p, 0, performance.now() / 1000, [ort[0] * this.c.width, ort[1] * this.c.height], [this.c.width, this.c.height], farbe); }
  /** Ruhe, dann Brand. Läuft von selbst, bis das Bild aus dem Dokument verschwindet. */
  brenne(warte: number, dauer: number, bis: number, farbe: RGB): void { this.an = performance.now(); const bild = (): void => { if (!this.c.isConnected) { this.z?.gl.getExtension('WEBGL_lose_context')?.loseContext(); return; } const s = (performance.now() - this.an) / 1000 - warte, k = Math.max(0, Math.min(1, s / dauer)); this.male(bis * (1 - (1 - k) ** 1.7), farbe); requestAnimationFrame(bild); }; bild(); }
}
