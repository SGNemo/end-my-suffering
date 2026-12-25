/** Macht aus der gerenderten Figur eine Zeichnung: flache Farbflächen, Tuschelinien an Kanten und Falten, harte Lichtkante.
 *  Dazu die Wischbilder: Schraffur für schnelle Wege und der gemalte Bogen der Waffe. */
import * as T from 'three';
const FAKTOR = 2;
const FS = `precision highp float; varying vec2 u; uniform vec3 kante;uniform sampler2D uF,uN,uT; uniform vec2 px; uniform float dicke,wackel,wurf; uniform vec2 weite;
float tief(vec2 p){ float d=texture2D(uT,p).r; return weite.x>0.?(d>=1.?59.9:weite.x*weite.y/(weite.y-d*(weite.y-weite.x))):d*59.9; }
vec4 punkt(vec2 p){ vec4 f=texture2D(uF,p); float a=f.a, d=tief(p), k=0.; vec3 n=texture2D(uN,p).rgb*2.-1.;
  for(int i=0;i<4;i++){ vec2 o=(i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(.7,.7):vec2(.7,-.7))*px*dicke; float a1=tief(p+o),a2=tief(p-o);
    k=max(k,smoothstep(.022,.05,max(a1,a2)*2.-(a1+a2)-0.*d)*step(.5,a)*step(abs(a1-a2),59.)); k=max(k,smoothstep(.03,.07,max(max(a1,a2)-d,0.)-abs(a1-a2)*.0)*step(max(a1,a2),40.)*step(d,min(a1,a2)+.03));
    vec3 n1=texture2D(uN,p+o).rgb*2.-1., n2=texture2D(uN,p-o).rgb*2.-1.; if(max(a1,a2)<40.) k=max(k,smoothstep(.75,1.15,distance(n1,n2))*.85); }
  vec2 L=vec2(-.62,.78)*px*dicke*2.6; float aus=1.-texture2D(uF,p+L).a, vorn=smoothstep(.10,.16,tief(p+L)-d); float r=max(aus,vorn*step(tief(p+L),40.));
  vec3 c=a>.01?f.rgb/a:vec3(0.); float h=dot(c,vec3(.3,.5,.2)); c=mix(c,mix(c*1.35+kante,vec3(1.),.10),r*(1.-smoothstep(.55,.85,h))); float haut=smoothstep(.10,.15,c.r-c.b)*(1.-smoothstep(.30,.36,c.r-c.b))*step(.6,h); /* auf heller Haut braune statt schwarze Linien, sonst werden Finger zu Klumpen */ c=mix(c,mix(c*.10+vec3(.018,.012,.04),c*vec3(.50,.32,.40),haut),k*(1.-.25*haut)); return vec4(c*a,a); }
void main(){ vec4 s=vec4(0.); vec2 g=u/px*.03, q=u+wackel*px*vec2(sin(g.y*1.7+wurf*2.4)+.6*sin(g.y*4.1+g.x+wurf*5.),sin(g.x*1.9+wurf*3.1)+.6*sin(g.x*4.7-g.y+wurf*1.3)); for(int i=0;i<4;i++) s+=punkt(q+(vec2(mod(float(i),2.),floor(float(i)/2.))-.5)*px); gl_FragColor=s*.25; }`;

/** Richtung jeder Fläche für heldlicht.ts. Helle Haut wird geglättet, sonst zerfällt das Gesicht in Flecken. */
const FS_FORM = `precision highp float; varying vec2 u; uniform sampler2D uF,uN; uniform vec2 px;
void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 q=u+(vec2(mod(float(i),2.),floor(float(i)/2.))-.5)*px; float a=texture2D(uF,q).a; vec3 c=texture2D(uF,q).rgb/max(a,.01), n=texture2D(uN,q).rgb*2.-1.; if(length(n)<.3||n.x<-.99) n=vec3(0.,0.,1.); float h=dot(c,vec3(.3,.5,.2)), haut=smoothstep(.06,.12,c.r-c.b)*step(.55,h);
  n=normalize(mix(n,vec3(n.x*.5,n.y*.25,1.),haut*.85)); s+=vec4((n*.5+.5)*a,a); } gl_FragColor=s*.25; }`;

/** Zwischenbilder, für alle Figuren dieselben. */
let farbe: T.WebGLRenderTarget | undefined, form: T.WebGLRenderTarget | undefined;
export class Tusche {
  private nm = new T.MeshNormalMaterial({ side: T.DoubleSide }); private szene = new T.Scene(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat = new T.ShaderMaterial({ uniforms: { uF: { value: null }, uN: { value: null }, uT: { value: null }, px: { value: new T.Vector2() }, dicke: { value: 1 }, kante: { value: new T.Vector3(.20, .16, .34) }, wackel: { value: 0 }, wurf: { value: 0 }, weite: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS, depthTest: false, depthWrite: false, blending: T.NoBlending });
  private formMat = new T.ShaderMaterial({ uniforms: { uF: { value: null }, uN: { value: null }, px: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS_FORM, depthTest: false, depthWrite: false, blending: T.NoBlending }); private formSzene?: T.Scene;
  /** Richtungen des zuletzt gezeichneten Bilds, in dieselbe Leinwand. */
  formbild(r: T.WebGLRenderer): void { if (!farbe || !form) return; if (!this.formSzene) { this.formSzene = new T.Scene(); this.formSzene.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.formMat)); } const u = this.formMat.uniforms; u.uF!.value = farbe.texture; u.uN!.value = form.texture; u.px!.value.set(1 / farbe.width, 1 / farbe.height); r.setRenderTarget(null); r.render(this.formSzene, this.cam); }
  /** Farbe des Kantenlichts. */ get kante(): T.Vector3 { return this.mat.uniforms.kante!.value as T.Vector3; }
  private loch = new Map<T.Texture, T.Material>();
  /** Zeichnet nur die Form. Durchsichtige Stellen der Kleidung (oberer Kragenrand, Wimpern) bleiben frei, sonst bekämen sie Linien. Was userData.ohneLinie trägt (Flammen, Gold der Krone), bekommt nie welche. userData.form ersetzt die Form, etwa für ausgefranste Säume. */
  private formen(r: T.WebGLRenderer, s: T.Scene, c: T.Camera): void {
    const alt: [T.Mesh, T.Material | T.Material[]][] = [], weg: T.Mesh[] = []; s.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; if (m.userData.ohneLinie) { if (m.visible) { m.visible = false; weg.push(m); } return; } const q = [m.material].flat()[0] as T.Material & { map?: T.Texture }; alt.push([m, m.material]); let n: T.Material = (m.userData.form as T.Material | undefined) ?? this.nm;
      if (q.map?.image && (q.alphaTest > 0 || q.transparent)) { const k = this.loch.get(q.map); if (k) n = k; else { const t = q.map; n = new T.MeshNormalMaterial({ side: T.DoubleSide }); n.onBeforeCompile = h => { h.uniforms.loch = { value: t }; h.vertexShader = 'varying vec2 vL;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=uv;'); h.fragmentShader = 'varying vec2 vL;uniform sampler2D loch;\n' + h.fragmentShader.replace('void main() {', 'void main() { if(texture2D(loch,vL).a<.5) discard;'); }; this.loch.set(t, n); } }
      m.material = n; });
    r.render(s, c); for (const [m, q] of alt) m.material = q; for (const m of weg) m.visible = true;
  }
  constructor() { this.szene.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.mat)); }
  /** dicke: Strichstärke in Bildpunkten der fertigen Leinwand. */
  male(r: T.WebGLRenderer, s: T.Scene, c: T.Camera, w: number, h: number, dicke: number, wackel = 0, wurf = 0): void {
    const W = w * FAKTOR, H = h * FAKTOR; if (!farbe || farbe.width !== W || farbe.height !== H) {
      farbe?.dispose(); form?.dispose(); farbe = new T.WebGLRenderTarget(W, H, { colorSpace: T.SRGBColorSpace }); (farbe as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; // Farben so ausgeben wie auf den Bildschirm
      form = new T.WebGLRenderTarget(W, H, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(W, H, T.FloatType) }); }
    r.setRenderTarget(farbe); r.clear(); r.render(s, c); r.setRenderTarget(form!); r.clear(); this.formen(r, s, c); r.setRenderTarget(null);
    const u = this.mat.uniforms; u.uF!.value = farbe.texture; u.uN!.value = form!.texture; u.uT!.value = form!.depthTexture; u.px!.value.set(1 / W, 1 / H); u.dicke!.value = dicke * FAKTOR * .5; u.wackel!.value = wackel * dicke; u.wurf!.value = wurf; const p = c as T.PerspectiveCamera; u.weite!.value.set(p.isPerspectiveCamera ? p.near : 0, p.far); r.render(this.szene, this.cam);
  }
}

/** Schraffur als Maske: schräge, ungleich lange Striche. dicht 0..1. */
const masken = new Map<string, HTMLCanvasElement>();
export function schraffur(w: number, h: number, S: number, dicht: number, wurf: number): HTMLCanvasElement {
  const key = [w, h, S.toFixed(2), dicht.toFixed(1), wurf].join(); let c = masken.get(key); if (c) return c; if (masken.size > 24) masken.clear();
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; let s = wurf * 977 + 13; const z = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#fff';
  for (let y = -h * .1; y < h * 1.1; y += (4 + 4 * z()) * S) for (let x = -60 * S * z(); x < w;) { const l = (50 + 150 * z()) * S, d = (1 + 3.4 * dicht * z()) * S, y0 = y + (z() - .5) * 4 * S; g.beginPath(); g.moveTo(x, y0 + l * .06); g.quadraticCurveTo(x + l * .5, y0 - d, x + l, y0 - l * .06); g.quadraticCurveTo(x + l * .5, y0 + d, x, y0 + l * .06); g.fill(); x += l * (1.05 + (1 - dicht) * z()); }
  masken.set(key, c); return c;
}
/** Gemalter Bogen der Waffe: flache Fläche mit heller Kante, läuft nach hinten spitz aus. P: von alt nach neu, je [innen, außen]. */
export function bogen(g: CanvasRenderingContext2D, P: [[number, number], [number, number]][], farben: [string, string, string], wild = false): void {
  const n = P.length - 1; if (n < 2) return; const zug = (a: number, b: number, f: string) => { g.beginPath(); P.forEach(([i, o], k) => { const t = Math.pow(k / n, .6), m = b - (b - a) * t; g[k ? 'lineTo' : 'moveTo'](i[0] + (o[0] - i[0]) * m, i[1] + (o[1] - i[1]) * m); }); for (let k = n; k >= 0; k--) { const [i, o] = P[k]!; g.lineTo(i[0] + (o[0] - i[0]) * b, i[1] + (o[1] - i[1]) * b); } g.closePath(); g.fillStyle = f; g.fill(); };
  const strich = (m: number, a: number, e: number, d: number, f: string) => { const rand = (r: (k: number) => number, k: number): [number, number] => { const [i, o] = P[k]!, q = r(k); return [i[0] + (o[0] - i[0]) * q, i[1] + (o[1] - i[1]) * q]; }, w = (k: number) => d * Math.sin(Math.PI * (k - a) / Math.max(1, e - a)); g.beginPath(); for (let k = a; k <= e; k++) g[k === a ? 'moveTo' : 'lineTo'](...rand(q => m + w(q), k)); for (let k = e; k >= a; k--) g.lineTo(...rand(q => m - w(q), k)); g.closePath(); g.fillStyle = f; g.fill(); };
  // Kein glatter Sichelmond: jedes Haar des Pinsels zieht seine eigene Linie, innen setzen sie später an und reißen früher ab
  const haar = (k: number) => Math.abs(Math.sin(k * 57.3 + 1.7) * 9137.5) % 1, borsten = (a: number, b: number, zahl: number, f: string, satt: number) => { for (let k = 0; k < zahl; k++) { const r = (k + haar(k + zahl)) / zahl, m = a + (b - a) * r, an = Math.floor(n * (1 - satt * r) * .75 * haar(k * 3 + zahl)), aus = n - Math.floor(n * .22 * (1 - r) * haar(k * 7 + 5)); strich(m, an, Math.max(an + 2, aus), (b - a) / zahl * (.7 + 1.1 * haar(k * 5 + 9)), f); } };
  borsten(-.35, 1.06, 26, farben[0], .55); zug(.52, 1.05, farben[0]); borsten(.12, 1.02, 22, farben[1], .8); zug(.74, 1.03, farben[1]); borsten(.62, .99, 9, farben[2], .9); zug(.90, 1.0, farben[2]);
  // Trockener Pinsel: Fasern neben dem Strich
  if (wild) { const z = (k: number) => Math.abs(Math.sin(k * 91.7 + 2.1) * 437.5) % 1; for (let k = 0; k < 11; k++) { const m = 1.07 + .5 * z(k), a = Math.floor(n * .55 * z(k + 20)), e = n - Math.floor(n * .3 * z(k + 40)); strich(m, a, e, .012 + .05 * z(k + 60), farben[k % 4 === 1 ? 2 : 1]); } for (let k = 0; k < 4; k++) strich(-.5 - .5 * z(k + 80), Math.floor(n * .5 * z(k + 7)), n, .05, farben[0]); }
}
