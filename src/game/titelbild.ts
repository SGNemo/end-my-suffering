/** Hauptmenü als lebende Szene: das Titelbild des Auftraggebers (unverändert), in Ebenen zerlegt mit tools/art/titel/ebenen.py. Der Zeichner bewegt nur
 *  Wolken, Dunst und Stoff, legt Licht darüber (Wetterleuchten hinter den Bossen, Kerzenkrone, Dorf) und setzt den geschmiedeten Schriftzug und die Kerzen
 *  des Menüs davor. Orte in Punkten von 1920 × 1080. */
import { BILD } from './assets.ts';
import { ladeBild } from './intro.ts';

/** Eine Kerze je Menüpunkt: Docht x und y, `an` sagt, wie hell sie brennen soll. */
export interface Kerze { x: number; y: number; an: number }
/** Worauf die Maus zeigt: los = Krone lodert, lang = alle Bosse wachen auf, herd = das Dorf leuchtet. */
export type Regung = 'los' | 'lang' | 'herd' | '';
const MAX = 6, BILDER = ['p_titelbild', 'titel_h', 'titel_m', 'titel_n', 'titel_schrift', 'titel_kerzen'];
/** Schriftzug: links, oben, breit, hoch. */
const SCHRIFT = [74, 26, 850, 442] as const;
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC,uH,uM,uN,uS,uK; uniform float uT,uA; uniform vec2 uP; uniform vec4 uW,uR,uO,uL[${MAX}]; uniform int uZ; uniform float uG,uV;
const vec2 G=vec2(1920.,1080.);
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+19.)*.2; }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
/** Kerzenflamme: Fuß, Höhe, Versatz. Tropfen mit hellem Kern und blauem Fuß, die Spitze weht und züngelt. */
vec3 flamme(vec2 p,vec2 fuss,float h,float s){ vec2 u=(fuss-p)/h; float y=u.y; if(y<-.25||y>1.7) return vec3(0.); float z=max(y,0.); float ze=1.+.10*sin(uT*8.3+s*2.)+.16*(vn(vec2(uT*4.+s*9.,s))-.5); y/=ze; u.x+=z*z*(.10*sin(uT*2.1+s*3.)+.16*(vn(vec2(uT*2.3+s*5.,z*1.6))-.5)); float b=.155*pow(max(0.,y+.06),.42)*pow(max(0.,1.-y),.80)*1.9; float d=abs(u.x)-b, f=smoothstep(.045,-.075,d)*smoothstep(-.10,.05,y)*smoothstep(1.03,.80,y), k=smoothstep(.0,-.11,d)*smoothstep(.02,.22,y)*smoothstep(.95,.35,y);
  return vec3(1.,.44,.09)*f*1.5*(.55+.45*smoothstep(0.,.3,y))+vec3(1.,.82,.46)*k*2.6+vec3(.10,.22,1.)*smoothstep(.05,-.05,d)*exp(-pow((y-.03)/.09,2.))*.5+vec3(1.,.40,.08)*.10*exp(-dot(vec2(u.x,u.y-.4),vec2(u.x,u.y-.4))*5.); }
void main(){ vec2 p=v*G, q=(p-G*.5)/1.022+G*.5; vec3 c;
  float boe=.6+.4*sin(uT*.43)+.35*sin(uT*1.1+1.);
  // Vordergrund: Fels und Helden, Haar, Mantel und Schal wehen
  vec2 a=q+uP*vec2(-9.,-4.); float w=texture(uM,a/G).b; vec2 aw=a+w*vec2(sin(uT*2.3-a.x*.035+a.y*.012)*4.6+sin(uT*3.9-a.x*.06)*1.8,cos(uT*2.0-a.x*.03)*3.2)*(.5+.5*boe); float V=texture(uM,aw/G).r;
  // Hintergrund: Bosse atmen, der Kopf mehr als der Saum
  vec2 b=q+uP*vec2(3.,1.5); float hoch=smoothstep(560.,60.,b.y)*smoothstep(820.,1000.,b.x); b+=vec2(sin(uT*.42+b.x*.0045)*4.5,sin(uT*.61+b.x*.006)*2.6)*hoch*(1.+uR.y);
  float B=texture(uM,b/G).g, Bw=textureLod(uM,b/G,5.).g; vec3 hi=texture(uC,b/G).rgb; float vb=texture(uM,b/G).r;
  // Wolken ziehen: das Bild wird entlang des Winds verschoben, zwei Lagen im Wechsel
  float him=smoothstep(395.,300.,b.y)*(1.-smoothstep(.0,.10,max(Bw,textureLod(uM,b/G,6.3).g))); if(him>.01){ vec2 fl=vec2(-46.,5.*sin(b.x*.004)); float f1=fract(uT/9.),f2=fract(uT/9.+.5); vec3 k1=textureLod(uC,(b+fl*(f1-.5))/G,0.).rgb,k2=textureLod(uC,(b+fl*(f2-.5))/G,0.).rgb; hi=mix(hi,mix(k1,k2,abs(f1*2.-1.)),him); }
  vec3 nb=texture(uN,b/G).rgb; vec2 re=(nb.gb-.5)*2.; // Relief; Wasser kräuselt sich
  float see=nb.r*(1.-V)*step(700.,b.y); if(see>.02) hi=mix(hi,texture(uC,(b+vec2(sin(b.y*.9+uT*1.7)*2.2+sin(b.y*.37-uT*1.1)*2.,0.)*see)/G).rgb,.8);
  hi=mix(hi,texture(uH,b/G).rgb,smoothstep(.02,.3,vb)); c=lin(hi);
  // Wetterleuchten hinter den Bossen: Wolken glühen von innen, sie selbst bleiben schwarze Umrisse mit hellem Rand
  vec2 bl=vec2(uW.x,150.); float wolk=fb(vec2(b.x*.0042-uT*.02,b.y*.008)+uW.z), fern=length((b-bl)*vec2(1.,1.5)), bs=uW.y*exp(-fern*fern/360000.)+uW.w*.22; vec3 KA=vec3(.55,.70,1.);
  float obenh=smoothstep(520.,250.,b.y); c*=1.+(bs*7.+uW.y*1.2)*(1.-B*.92)*mix(.55,1.,obenh); c+=KA*bs*obenh*(1.-B)*smoothstep(.30,.75,wolk)*.42;
  float rand=B*(1.-smoothstep(.55,1.,textureLod(uM,(b+vec2(0.,-5.))/G,2.5).g)); c+=KA*rand*(bs*.9+.03);
  c*=1.+uW.y*2.2*max(0.,-re.y*.8+re.x*sign(b.x-uW.x)*.4)*(1.-obenh)*(1.-B);
  // Der Blitz selbst, fern und verästelt, hinter allem
  if(uW.w>.01&&b.y<430.){ float by=b.y/430., bx=uW.x+(vn(vec2(by*7.+uW.z,3.))-.5)*190.*by+(vn(vec2(by*23.+uW.z,9.))-.5)*52.+(vn(vec2(by*70.,uW.z))-.5)*15., d=abs(b.x-bx), z2=step(.35,by)*abs(b.x-bx-(by-.35)*(180.+60.*sin(uW.z))-(vn(vec2(by*31.,uW.z+5.))-.5)*50.)+step(by,.35)*900.; float l=1.5/(1.+d*d*.5)+.10*exp(-d*.045)+(.5/(1.+z2*z2*.9))*smoothstep(.85,.4,by); c+=KA*l*uW.w*3.2*(1.-smoothstep(.0,.6,B))*smoothstep(430.,370.,b.y); }
  // Augen, Spiegel und Flöte der Bosse
  float pu=.85+.15*sin(uT*.8), wa=uR.y;
  vec2 e1=b-vec2(1308.,177.),e2=b-vec2(1331.,169.),e3=b-vec2(1016.,290.),e4=b-vec2(1039.,286.),e5=b-vec2(1690.,175.),e6=b-vec2(1775.,330.);
  c+=vec3(.55,.72,1.)*(exp(-dot(e1,e1)/60.)+exp(-dot(e2,e2)/50.)+(.16+.05*wa)*exp(-dot(e1,e1)/1800.))*pu*(.8+1.5*wa)+vec3(.85,.72,.10)*(exp(-dot(e3,e3)/40.)+exp(-dot(e4,e4)/40.)+(.12+.05*wa)*exp(-dot(e3,e3)/1600.))*(.5+1.1*wa)
    +lin(hi)*(vec3(2.6,.35,.5)*exp(-dot(e5,e5)/14000.)*(.35+.25*sin(uT*.7)+2.6*wa)+vec3(.3,2.4,1.1)*exp(-dot(e6,e6)/9000.)*(.3+.2*sin(uT*.9+1.)+2.6*wa))*B+lin(hi)*B*wa*1.6;
  // Dorf im Tal: Fenster glimmen, beim Herdfeuer wird es warm
  vec2 dv=(b-vec2(1335.,652.))/vec2(125.,42.); float dn=exp(-dot(dv,dv)); c+=lin(hi)*vec3(3.4,1.5,.5)*dn*(.35+.1*sin(uT*1.3)+3.2*uR.z)+vec3(1.,.42,.12)*dn*uR.z*.09;
  // Dunst zieht durchs Tal und um die Bosse
  float ho=smoothstep(330.,470.,b.y)*smoothstep(820.,560.,b.y), ne=fb(vec2(b.x*.0028-uT*.022,b.y*.0085+uT*.004)), n2=fb(vec2(b.x*.0055+uT*.03,b.y*.014)+31.); vec3 du=vec3(.115,.15,.215)*(1.+uW.y*2.4+uW.w*3.)+vec3(.30,.13,.05)*dn*uR.z*2.; c=mix(c,du*.62,ho*smoothstep(.36,.82,ne*.65+n2*.35)*.72); c+=du*.20*smoothstep(700.,1000.,b.y)*smoothstep(1000.,300.,b.x)*smoothstep(.45,.9,n2);
  // Vordergrund davor, im Licht der Kerzenkrone
  float fk=1.+.10*sin(uT*7.3)+.07*sin(uT*12.1+1.)+.20*(vn(vec2(uT*3.,4.))-.5), kr=(.42+1.9*uR.x)*fk; vec2 kp=vec2(1145.,495.)-uP*vec2(-9.,-4.);
  if(V>.003){ vec3 f=lin(texture(uC,aw/G).rgb), n=texture(uN,aw/G).rgb; vec2 r=(n.gb-.5)*2.; vec2 zl=vec2(1145.,560.)-aw; float dl=length(zl*vec2(1.,.8)); vec2 zn=zl/max(dl,1.); float fels=smoothstep(860.,900.,aw.y+abs(aw.x-1145.)*.02);
    f*=1.+vec3(1.9,.95,.30)*kr*exp(-dl/330.)*(.45+1.5*max(0.,dot(r,-zn)));
    f*=1.+KA*(uW.y*1.5+uW.w*2.)*(.35+2.*max(0.,r.y*.9+r.x*sign(uW.x-aw.x)*.5)); 
    float vr=1.-textureLod(uM,(aw+vec2(0.,-4.))/G,1.8).r; f+=KA*vr*vr*(uW.y*.16+uW.w*.30+.004); c=mix(c,f,V); }
  vec2 kd=q-kp; c+=vec3(1.,.46,.13)*kr*(.20*exp(-dot(kd,kd)/1500.)+.075*exp(-dot(kd,kd)/16000.));
  if(abs(kd.x)<60.&&kd.y<30.&&kd.y>-120.){ for(int i=0;i<6;i++){ vec2 k=i==0?vec2(1121.,495.):i==1?vec2(1131.,500.):i==2?vec2(1138.,487.):i==3?vec2(1147.,500.):i==4?vec2(1158.,491.):vec2(1168.,498.); c+=flamme(q-kp+vec2(1145.,495.),k+vec2(0.,5.),20.+30.*uR.x,float(i))*(.30+.5*uR.x); } }
  // Links ruht das Bild, damit das Menü lesbar bleibt
  c*=mix(.42,1.,smoothstep(330.,960.,p.x+(p.y-540.)*.12)); c*=1.28*(.55+.45*smoothstep(1.32,.42,length((v-vec2(.56,.47))*vec2(1.3,1.35))));
  // Kerzen des Menüs beleuchten Dunst und Schriftzug
  vec3 WA=vec3(1.,.50,.16); float ks=0.; for(int i=0;i<uZ;i++){ vec2 d=p-uL[i].xy+vec2(0.,24.); float g=uL[i].z*fk*uV; c+=WA*g*(.085*exp(-dot(d,d)/2600.)+.030*exp(-dot(d,d)/42000.)*(.6+.8*ne)); ks+=g*exp(-length(d*vec2(.6,1.))/360.); }
  // Schriftzug aus Eisen: kaltes Licht vom Himmel, warmes von den Kerzen, Glut in den Rissen
  vec2 su=(p-uP*vec2(5.,2.5)-uO.xy)/uO.zw; if(uV>.003&&su.x>-.05&&su.x<1.05&&su.y>-.05&&su.y<1.1){ float sch=textureLod(uS,su-vec2(.008,.020),3.).a; c*=1.-.72*sch*uV; vec4 s=texture(uS,su); vec4 sw=textureLod(uS,su,4.); float at=.55+.45*vn(vec2(su.x*5.-uT*.16,su.y*3.+uT*.22));
    vec3 GL=vec3(1.,.24,.035); c+=GL*sw.b*at*(.16+.3*ks)*uV; if(s.a>.003){ vec3 t=pow(s.rgb/s.a,vec3(2.2)); vec2 md=(su-.5-uP*.5)*vec2(1.6,1.); float gl=exp(-dot(md,md)*7.); vec3 e=t.r*mix(KA,vec3(.9,.92,1.),.4)*(.95+.8*gl+uW.y*1.5+uW.w*2.6)+t.g*WA*(.42+1.5*ks+.25*gl)+GL*pow(t.b,1.2)*at*(1.7+2.*ks); e+=vec3(1.,.75,.4)*pow(t.b,3.)*at*.8; c=mix(c,e,s.a*uV); } }
  // Kerzen selbst: Wachs leuchtet von innen
  for(int i=0;i<uZ;i++){ vec2 d=(p-uL[i].xy)/(.56*uG); float g=uL[i].z*uV; vec2 ku=(d+vec2(75.,60.))/vec2(150.,240.); if(ku.x>.01&&ku.x<.99&&ku.y>.01&&ku.y<.99){ vec4 k=textureLod(uK,vec2((ku.x+float(int(uL[i].w)%3))/3.,ku.y),.6); if(k.a>.003){ vec3 t=pow(k.rgb/k.a,vec3(2.2)); c=mix(c,t.r*vec3(1.,.56,.22)*g*fk*1.25+t.g*KA*(.13+uW.y*.5+uW.w*.8)+t.b*WA*.16*(ks+.3),k.a*uV); } c+=vec3(1.,.3,.05)*exp(-dot(d-vec2(1.,2.),d-vec2(1.,2.))/9.)*(1.-g)*.5*uV; }
    if(g>.02&&abs(d.x)<120.&&d.y<30.&&d.y>-190.) c+=flamme(p,uL[i].xy+vec2(1.,2.),(30.+30.*g)*uG*min(1.,g*3.),uL[i].w+9.)*min(1.,g*1.6); }
  // Funken aus Krone und Kerzen
  for(int i=0;i<3;i++){ float k=float(i); vec2 r=vec2(p.x/(170.+70.*k)+.35*sin(uT*.5+k+p.y*.004),p.y/(230.+80.*k)+uT*(.20+.08*k)), id=floor(r), w2=fract(r)-.5-.3*vec2(sin(uT*1.1+h1(id)*40.),h1(id+3.)-.5); float an=step(.86-.10*uR.x,h1(id+k*7.))*(exp(-pow((p.x-1145.)/330.,2.))*smoothstep(760.,420.,p.y)*(.5+uR.x)+.5*ks); c+=vec3(1.,.40,.09)*an*exp(-dot(w2,w2)*(15000.-3500.*k))*2.2; }
  c=c*(1.+c*.30)/(1.+c*.80); o=vec4(pow(max(c,0.),vec3(1./2.2))*uA+(h1(gl_FragCoord.xy+fract(uT))-.5)/200.,1.); }`;

export class Titelszene {
  calm = false; regung: Regung = ''; kerzen: Kerze[] = []; /** Größe der Kerzen. */ mass = 1; /** Schriftzug und Kerzen treten zurück, solange die Einstellungen offen sind. */ zurueck = false; private vorn = 1; readonly canvas: HTMLCanvasElement;
  private auf = 0; private gl: WebGL2RenderingContext | null; private u: Record<string, WebGLUniformLocation | null> = {}; private tex: WebGLTexture[] = []; private da: Promise<void> | undefined; private an = false;
  private t = 40; private a = 0; private z = [0, 0]; private p = [0, 0]; private r = [0, 0, 0]; private g: number[] = []; private naechst = 3.2; private seit = 99; private bx = 700; private saat = 1; private stark = .5;
  constructor(canvas: HTMLCanvasElement) { this.canvas = canvas; this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); addEventListener('pointermove', e => { this.z = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }); }
  get on(): boolean { return this.an; }
  private async lade(): Promise<void> {
    const gl = this.gl!, p = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'Shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); for (const n of ['uC', 'uH', 'uM', 'uN', 'uS', 'uK', 'uT', 'uA', 'uP', 'uW', 'uR', 'uO', 'uL', 'uZ', 'uG', 'uV']) this.u[n] = gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray());
    const B = await Promise.all(BILDER.map(n => ladeBild(BILD[n]!)));
    B.forEach((b, i) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 4 || i === 5); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.tex.push(t); gl.uniform1i(this.u[['uC', 'uH', 'uM', 'uN', 'uS', 'uK'][i]!]!, i); });
  }
  async show(): Promise<void> { if (!this.gl) return; await (this.da ??= this.lade()); if (!this.an) { this.an = true; this.auf = performance.now(); this.g = []; this.canvas.hidden = false; } }
  hide(): void { this.an = false; this.kerzen = []; this.regung = ''; this.canvas.hidden = true; }
  draw(dt: number, quality: number): void {
    const gl = this.gl; if (!gl || !this.an) return; const u = this.u, ruhig = this.calm, k = Math.min(1, dt * 5), z = Math.min(1, dt * 2.6);
    this.a = Math.min(1, (performance.now() - this.auf) / 1100); if (!ruhig) { this.t += dt; for (const i of [0, 1]) this.p[i]! += (this.z[i]! - this.p[i]!) * z; }
    (['los', 'lang', 'herd'] as const).forEach((n, i) => { this.r[i]! += ((this.regung === n ? 1 : 0) - this.r[i]!) * Math.min(1, dt * 3.2); }); this.kerzen.forEach((l, i) => { this.g[i] = (this.g[i] ?? 0) + (l.an - (this.g[i] ?? 0)) * k; });
    // Wetterleuchten alle 6 bis 13 s: flackert sanft auf und klingt lange nach, nur manchmal mit einem Blitz. Im ruhigen Modus keins.
    let leucht = 0, blitz = 0; this.seit += dt; if (!ruhig) { this.naechst -= dt; if (this.naechst < 0) { this.naechst = 6 + Math.random() * 7; this.seit = 0; this.saat = Math.random() * 90; this.stark = .55 + Math.random() * .45; this.bx = Math.random() < .5 ? 980 + Math.random() * 760 : 380 + Math.random() * 480; } const s = this.seit; leucht = this.stark * (Math.min(1, s / .10) * Math.exp(-s * 1.5) * (.75 + .25 * Math.sin(s * 23)) + .55 * Math.exp(-Math.pow((s - .55) / .16, 2))); blitz = this.stark > .72 ? Math.min(1, s / .05) * Math.exp(-s * 5.5) * (.8 + .2 * Math.sin(s * 41)) : 0; }
    const w = Math.round(1920 * quality), h = Math.round(1080 * quality); if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = h; } gl.viewport(0, 0, w, h);
    const L = this.kerzen.slice(0, MAX); gl.uniform1f(u.uT!, this.t % 3600); gl.uniform1f(u.uA!, this.a * this.a * (3 - 2 * this.a)); gl.uniform2fv(u.uP!, this.p); gl.uniform4f(u.uW!, this.bx, leucht, this.saat, blitz); gl.uniform4f(u.uR!, this.r[0]!, this.r[1]!, this.r[2]!, 0); gl.uniform4fv(u.uO!, SCHRIFT); gl.uniform1i(u.uZ!, L.length); gl.uniform1f(u.uG!, this.mass); this.vorn += ((this.zurueck ? 0 : 1) - this.vorn) * Math.min(1, dt * 7); gl.uniform1f(u.uV!, this.vorn); if (L.length) gl.uniform4fv(u.uL!, L.flatMap((l, i) => [l.x, l.y, this.g[i] ?? 0, i]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Nur für Prüfbilder: Wetterleuchten jetzt, an dieser Stelle. */
  leuchte(x: number, stark = 1): void { this.bx = x; this.stark = stark; this.seit = .06; this.naechst = 9; }
}
