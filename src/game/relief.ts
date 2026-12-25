/** Gefährten als plastische Körper aus den Zeichnungen des Auftraggebers: Jede Pose ist ein Netz mit echter Tiefe (`p_pose_<id>_z`, `tools/art/posen/tiefe_gef.py`), Farbe und Licht kommen aus ihrem Posenblatt.
 *  So dreht sich die Figur wirklich, verdeckt sich selbst und nimmt Licht von allen Seiten an, sieht aber genau aus wie gezeichnet. Zwei Lagen: die Zeichnung und dahinter, was ihre vorderen Teile verdecken (`_h`), dazwischen reißt das Netz an Tiefensprüngen auf.
 *  Gezeichnet wird in eine gemeinsame Leinwand: erst die Figur, dann nur ihr Leuchten. Verwandt mit `bossblatt.ts`. */
import type { Zeichnung } from './heldlicht.ts';

/** Wie der Körper gerade steht. Winkel im Bogenmaß, Strecken in Spielbildpunkten. */
export interface Stand3 { /** Zeit */ t: number; /** Ladung 0 bis 1 */ lad: number; /** 1 wach, 0 ohnmächtig */ lebt: number; /** Drehung um die Hochachse, plus: zum Gegner hin (vom Betrachter weg, nur wenig: dort ist nichts gezeichnet) */ gier: number; /** Neigung nach vorn */ nick: number; /** Kopf zusätzlich gedreht */ kopf: number; /** Schert um die Füße, oben nach vorn */ lehn: number; streck: number; /** langsames Biegen, Wehen des Losen, Atem */ bieg: number; weh: number; atem: number; /** Fahrtwind, zieht alles Lose nach hinten */ wind: number; hebt: number }
export interface Pose3 { r: number[]; fuss: number[]; achse: number[]; weh: number[] }
interface Box { x: number; y: number; w: number; h: number }
const NAH = 1 / 1000, MASCHE = 5, RISS = .08, N = 13;
const VS = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D uZ,uW; uniform vec4 uBox,uR; uniform vec2 uFuss,uG,uAchse,uD2; uniform ivec2 uN; uniform int uLage; uniform float uFein,uT,uHoch,uTief,uHebt; uniform vec4 uD,uB; out vec2 vE; out vec3 vD; flat out float vMitte;
float tief(vec2 e){ vec2 u=(uR.xy+clamp(e,vec2(1.),uR.zw-1.))/uG; return textureLod(uZ,vec2(u.x,u.y*.5+(uLage==2?.5:0.)),0.).r; }
void main(){ int c=gl_VertexID%6,k=gl_VertexID/6; vec2 m=vec2(k%uN.x,k/uN.x),ecke=vec2(c==1||c==2||c==4?1:0,c==2||c==4||c==5?1:0),ma=uR.zw/vec2(uN),e=(m+ecke)*ma; vE=e; float z=tief(e); vMitte=-1.;
 if(uLage<2){ float lo=9.,hi=-9.; for(int i=0;i<9;i++){ float d=tief((m+vec2(i%3,i/3)*.5)*ma); lo=min(lo,d); hi=max(hi,d); } if(hi-lo>${RISS}){ vMitte=(hi+lo)*.5; z=uLage==0?max(z,hi-${(RISS / 2).toFixed(4)}):min(z,lo+${(RISS / 2).toFixed(4)}); } else if(uLage==1){ gl_Position=vec4(9.,9.,9.,1.); return; } }
 vec2 q=(e-uFuss)/uFein; float h=clamp(-q.y/uHoch,0.,1.3),w=textureLod(uW,(e/uR.zw*${N - 1}.+.5)/${N}.,0.).r; z=(z-uAchse.y)*uTief-(uLage==2?1.:0.); float ax=(uAchse.x-uFuss.x)/uFein;
 // Atem: die Brust weitet sich, die Schultern heben sich eine Spur später
 float a1=sin(uT*1.9),a2=sin(uT*1.9-.7),brust=smoothstep(.25,.55,h)*smoothstep(1.05,.65,h); q.x=ax+(q.x-ax)*(1.-uD2.y*.6+.022*uB.z*a1*brust); z*=1.+.06*uB.z*a1*brust; q.y*=1.+uD2.y; q.y-=uB.z*1.6*a2*smoothstep(.35,.9,h);
 // Loses weht als laufende Welle, Fahrtwind zieht es nach hinten
 float s=uT*2.7-q.x*.05-h*4.; q+=vec2(sin(s)+.45*sin(s*1.7-h*3.+1.)-uB.w*1.8,.55*sin(s*1.15+.8)-abs(uB.w)*.4)*uB.y*w; z+=1.5*uB.y*w*sin(s*.9+1.7);
 q.x+=pow(h,1.5)*(uD2.x*uHoch*.5+uB.x*sin(uT*1.1-1.1*h));
 float g=uD.x*(.62+.45*h)+uD.z*smoothstep(.62,.85,h)*smoothstep(.45,.2,abs(q.x-ax)/uHoch),C=cos(g),S=sin(g),x=q.x-ax; vec2 r=vec2(x*C+z*S,z*C-x*S); q.x=ax+r.x; z=r.y;
 float ne=uD.y*(.4+.8*h),K=cos(ne),L=sin(ne); r=vec2(q.y*K+z*L,z*K-q.y*L); q.y=r.x; z=r.y; vec2 mi=vec2(0.,-uHoch*.55); q=(q-mi)/(1.-clamp(z,-250.,250.)*${NAH})+mi; q.y-=uHebt;
 vD=vec3(g,ne,h); gl_Position=vec4((q.x+uBox.x)/uBox.z*2.-1.,1.-(q.y+uBox.y)/uBox.w*2.,-z/600.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int; in vec2 vE; in vec3 vD; flat in float vMitte; out vec4 o; uniform highp sampler2D uC,uM,uZ,uH; uniform vec4 uR,uL; uniform vec2 uG; uniform vec3 uF; uniform int uLage,uArt;
float z(vec2 e){ vec2 u=(uR.xy+clamp(e,vec2(1.),uR.zw-1.))/uG; return texture(uZ,vec2(u.x,u.y*.5+(uLage==2?.5:0.))).r; }
void main(){ vec2 u=(uR.xy+vE)/uG; vec4 c=uLage==2?texture(uH,u):texture(uC,u,-.6); float a=c.a; if(vMitte>0.){ float d=smoothstep(-.02,.02,z(vE)-vMitte); a*=uLage==0?d:1.-d; } a=smoothstep(.12,.88,a); if(a<.05) discard;
 vec3 k=uLage==2?vec3(0.,1.,0.):texture(uM,u).rgb; float an=uL.y*smoothstep(k.g-.035,k.g+.012,uL.x+.02),front=an*exp(-max(0.,uL.x-k.g)*9.)*step(.03,k.g)*step(.01,uL.x); // Ladung: die Stelle, die gerade angeht, ist am hellsten
 if(uArt==1){ float hof=uLage==2?0.:texture(uM,u,2.6).r+texture(uM,u,3.8).r,s=clamp((k.r*1.3+hof*.85)*(.9+.6*front)*an,0.,1.); s*=a; o=vec4(max(c.rgb*1.25,uF*mix(.7,.45,k.r))*s,s); return; }
 vec2 g=vec2(z(vE-vec2(4.,0.))-z(vE+vec2(4.,0.)),z(vE+vec2(0.,4.))-z(vE-vec2(0.,4.)))*20.,g2=vec2(z(vE-vec2(12.,0.))-z(vE+vec2(12.,0.)),z(vE+vec2(0.,12.))-z(vE-vec2(0.,12.)))*7.; g=g/(1.+length(g))*.55+g2/(1.+.6*length(g2)); vec3 n=normalize(vec3(g,.72));
 float C=cos(vD.x),S=sin(vD.x),K=cos(vD.y),L=sin(vD.y); n=vec3(n.x*C+n.z*S,n.y,n.z*C-n.x*S); n=vec3(n.x,n.y*K-n.z*L,n.z*K+n.y*L); if(uArt==2){ o=vec4((normalize(n)*.5+.5)*a,a); return; }
 vec3 b=c.rgb; if(uLage<2) b=clamp(b+.6*(b-texture(uC,u,1.6).rgb)*step(.9,a),0.,1.); // klein gezeichnet bleiben die Tuschelinien sonst nicht stehen
 b=mix(b,b*b*1.7,.55*(1.-smoothstep(.30,.65,dot(b,vec3(.3,.6,.1))))); // Schwarz bleibt schwarz, wenn das Licht der Szene darauf fällt
 b*=mix(.66,1.14,smoothstep(.02,.16,dot(n,normalize(vec3(-.55*uL.w,.6,.58)))-.10)); o=vec4(b*(1.-.5*min(1.,k.r*1.5)*(1.-an))*a,a); }`;
let gl: WebGL2RenderingContext | null = null, U: Record<string, WebGLUniformLocation | null> = {};
function zeichner(): WebGL2RenderingContext {
  if (gl && !gl.isContextLost()) return gl; const c = document.createElement('canvas'), g = gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })!, P = g.createProgram()!;
  for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const q = g.createShader(t)!; g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error('relief: ' + g.getShaderInfoLog(q)); g.attachShader(P, q); }
  g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS) && !g.isContextLost()) throw new Error('relief: ' + g.getProgramInfoLog(P)); g.useProgram(P); U = {}; for (let i = 0; i < g.getProgramParameter(P, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(P, i)!.name; U[n] = g.getUniformLocation(P, n); } ['uC', 'uM', 'uZ', 'uH', 'uW'].forEach((n, i) => g.uniform1i(U[n]!, i)); g.enable(g.DEPTH_TEST); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.bindVertexArray(g.createVertexArray()); return g;
}
export class Relief {
  private tex: WebGLTexture[] = []; private von: WebGL2RenderingContext | null = null; private weh = new Map<Pose3, WebGLTexture>(); private bilder: HTMLImageElement[]; private Z: { w: number; h: number; fein: number }; private hoch: number; private tief: number;
  /** bilder: Farbe, Licht, Tiefe, Dahinter. ruhe: die Pose, an der Höhe und Tiefe des Körpers gemessen werden. */
  constructor(bilder: HTMLImageElement[], Z: { w: number; h: number; fein: number }, ruhe: Pose3) { this.bilder = bilder; this.Z = Z; this.hoch = ruhe.fuss[1]! / Z.fein; this.tief = .5 * Math.sqrt(ruhe.r[2]! * ruhe.r[3]!) / Z.fein; }
  private lege(g: WebGL2RenderingContext): void {
    if (this.von === g) return; this.von = g; this.weh.clear(); this.tex = this.bilder.map(b => { const t = g.createTexture()!; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); g.generateMipmap(g.TEXTURE_2D); for (const [k, w] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]] as const) g.texParameteri(g.TEXTURE_2D, k, w); return t; });
  }
  private wehen(g: WebGL2RenderingContext, P: Pose3): WebGLTexture {
    let t = this.weh.get(P); if (t) return t; this.weh.set(P, t = g.createTexture()!); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, N, N, 0, g.RED, g.UNSIGNED_BYTE, new Uint8Array(P.weh.map(q => q / 99 * 255))); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); for (const [k, w] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]] as const) g.texParameteri(g.TEXTURE_2D, k, w); return t;
  }
  /** Zeichnet die Figur und danach ihr Leuchten. Das Bild gilt nur bis zum nächsten Aufruf, die Flächenrichtungen (`form`) gehören zur Figur. */
  male(P: Pose3, q: Stand3, S: number, a: Box, flip: number, farbe: readonly number[], lege: (licht: boolean, c: HTMLCanvasElement) => void): void {
    const g = zeichner(); this.lege(g); const c = g.canvas as Zeichnung, W = Math.round(a.w * S), H = Math.round(a.h * S), { w, h, fein } = this.Z; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.viewport(0, 0, W, H);
    g.activeTexture(g.TEXTURE4); const weh = this.wehen(g, P); g.bindTexture(g.TEXTURE_2D, weh); this.tex.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); });
    g.uniform4f(U.uBox!, a.x, a.y, a.w, a.h); g.uniform4f(U.uR!, ...P.r as [number, number, number, number]); g.uniform2f(U.uFuss!, P.fuss[0]!, P.fuss[1]!); g.uniform2f(U.uG!, w, h); g.uniform2f(U.uAchse!, P.achse[0]!, P.achse[1]!); g.uniform1f(U.uFein!, fein); g.uniform1f(U.uT!, q.t % 600); g.uniform1f(U.uHoch!, this.hoch); g.uniform1f(U.uTief!, this.tief); g.uniform1f(U.uHebt!, q.hebt);
    g.uniform4f(U.uD!, q.gier, q.nick, q.kopf, 0); g.uniform2f(U.uD2!, q.lehn, q.streck); g.uniform4f(U.uB!, q.bieg, q.weh, q.atem, q.wind); g.uniform4f(U.uL!, q.lad, q.lebt, 0, flip); g.uniform3f(U.uF!, farbe[0]!, farbe[1]!, farbe[2]!);
    const nx = Math.ceil(P.r[2]! / MASCHE), ny = Math.ceil(P.r[3]! / MASCHE); g.uniform2i(U.uN!, nx, ny); const zeichne = (art: number) => { if (art === 1) g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); else g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.uniform1i(U.uArt!, art); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); for (const l of [0, 1, 2]) { g.uniform1i(U.uLage!, l); g.drawArrays(g.TRIANGLES, 0, nx * ny * 6); } };
    zeichne(0); c.gemalt = true; c.form = () => { zeichne(2); return c; }; lege(false, c); c.form = undefined; zeichne(1); lege(true, c);
  }
  /** Ein Bildpunkt der Pose (ab ihrer Ecke) mit seiner Tiefe, vom Fuß aus in Spielbildpunkten, so wie der Körper gerade steht. Dieselbe Rechnung wie im Netz, ohne Wehen. */
  ort(P: Pose3, q: Stand3, px: number, py: number, pz?: number): [number, number] {
    const f = this.Z.fein, H = this.hoch, st = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, ax = (P.achse[0]! - P.fuss[0]!) / f; let x = (px - P.fuss[0]!) / f, y = (py - P.fuss[1]!) / f, z = ((pz ?? P.achse[1]!) - P.achse[1]!) * this.tief; const h = Math.max(0, Math.min(1.3, -y / H));
    x = ax + (x - ax) * (1 - q.streck * .6); y *= 1 + q.streck; x += h ** 1.5 * (q.lehn * H * .5 + q.bieg * Math.sin(q.t * 1.1 - 1.1 * h)); const g = q.gier * (.62 + .45 * h) + q.kopf * st(.62, .85, h) * st(.45, .2, Math.abs(x - ax) / H), X = x - ax; [x, z] = [ax + X * Math.cos(g) + z * Math.sin(g), z * Math.cos(g) - X * Math.sin(g)];
    const n = q.nick * (.4 + .8 * h); [y, z] = [y * Math.cos(n) + z * Math.sin(n), z * Math.cos(n) - y * Math.sin(n)]; const k = 1 / (1 - z * NAH), m = -H * .55; return [x * k, (y - m) * k + m - q.hebt];
  }
}
