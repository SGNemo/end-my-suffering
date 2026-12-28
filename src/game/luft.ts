import type { V3 } from './gl.ts';
/** Luft je Kampfplatz: Dunst in fünf Schichten zwischen den Dingen, Mondstrahlen und wie hell der Mond in Ruhe scheint. Gerechnet in FS_PLATZ mit der Entfernung aus `platz_<ort>_w` (tools/art/platz/tiefe.py). */
export interface Luft {
  /** Wie hell das stehende Mondlicht ist (1 = wie gerechnet) und seine Tönung. */ mond: number; ton: V3;
  /** Wie hell die eigenen Lampen des Orts sind. */ warm: number;
  /** Farbe des Dunsts, wie dicht, wie hoch er steht (Meter), wie schnell er zieht (Bildpunkte je Sekunde). */ dunst: V3; dicht: number; hoch: number; zug: number;
  /** Mondstrahlen durch Kronen und Wolken: Farbe, Neigung auf dem Bild, Mitte und halbe Breite in Bildpunkten. */ strahl?: V3; neig?: number; mitte?: number; breit?: number;
  /** Strahlen aus Fenstern: oben x, y, unten x, y, halbe Breite, Entfernung oben und unten (y der Szene). */ fenster?: [number, number, number, number, number, number, number][]; fensterLicht?: V3;
}
const L = (l: Luft): Luft => l;
export const LUFT: Record<string, Luft> = {
  wald: L({ warm: 1.5, mond: 4.6, ton: [.80, .97, 1.24], dunst: [.022, .036, .064], dicht: .42, hoch: 2.6, zug: 9, strahl: [.410, .536, .737], neig: .41, mitte: 1010, breit: 430 }),
  moor: L({ warm: 1.4, mond: 4.3, ton: [.76, 1.04, 1.12], dunst: [.016, .042, .050], dicht: .50, hoch: 2.1, zug: 12, strahl: [.240, .408, .456], neig: .28, mitte: 1010, breit: 420 }),
  stadt: L({ warm: 1.6, mond: 6, ton: [.84, 1.02, 1.08], dunst: [.012, .042, .032], dicht: .42, hoch: 3, zug: 7, strahl: [.088, .182, .172], neig: -.38, mitte: 900, breit: 700 }),
  lebkuchen: L({ warm: 1.35, mond: 4.6, ton: [.98, .90, 1.22], dunst: [.036, .018, .044], dicht: .40, hoch: 2.4, zug: 8, strahl: [.210, .186, .345], neig: .34, mitte: 900, breit: 560 }),
  dach: L({ warm: 1.35, mond: 3, ton: [.88, 1, 1.12], dunst: [.016, .028, .050], dicht: .40, hoch: 3.4, zug: 16, strahl: [.112, .154, .230], neig: -.12, mitte: 760, breit: 520 }),
  // Petrol über schwarzem Wasser: Der Dunst liegt flach auf dem Teich, warm ist nur die eine Laterne
  // Ein großer blasser Mond steht am Ende der Spur, sein rosiger Schein liegt im Dunst zwischen den weißen Stämmen
  // Kaltes Blau unter dem Wacholder, warm ist nur die Küche, in der noch gedeckt ist
  machandel: L({ warm: 1.7, mond: 4.4, ton: [.82, .97, 1.22], dunst: [.020, .034, .060], dicht: .40, hoch: 2.2, zug: 7, strahl: [.330, .450, .640], neig: .30, mitte: 820, breit: 420 }),
  birken: L({ warm: 1.55, mond: 4.4, ton: [1.08, .93, 1.12], dunst: [.046, .034, .050], dicht: .46, hoch: 2.2, zug: 6, strahl: [.420, .320, .400], neig: .22, mitte: 1330, breit: 420 }),
  teich: L({ warm: 1.6, mond: 3.4, ton: [.78, 1.06, 1.08], dunst: [.008, .030, .034], dicht: .40, hoch: 1.6, zug: 5, strahl: [.080, .172, .176], neig: -.30, mitte: 1180, breit: 520 }),
  // Blaue Stunde über Schnee: Der Boden wirft viel zurück, deshalb wenig Mond, dafür kräftige Fenster
  // Kaltes Licht steht nur hinter dem Tunnel, davor glimmt der Meiler
  brunnen: L({ warm: 1.5, mond: 3.8, ton: [.84, 1.06, 1.02], dunst: [.012, .030, .022], dicht: .40, hoch: 2.0, zug: 6, strahl: [.150, .270, .230], neig: .26, mitte: 1330, breit: 380 }),
  dorn: L({ warm: 1.7, mond: 4.2, ton: [.82, .95, 1.22], dunst: [.024, .032, .056], dicht: .44, hoch: 2.4, zug: 8, strahl: [.250, .330, .470], neig: .30, mitte: 1330, breit: 330 }),
  rosen: L({ warm: 1.7, mond: 2.7, ton: [.98, .88, 1.16], dunst: [.030, .022, .040], dicht: .40, hoch: 2.4, zug: 5, strahl: [.170, .120, .185], neig: -.24, mitte: 1010, breit: 460 }),
  winter: L({ warm: 1.5, mond: 2.6, ton: [.80, .95, 1.22], dunst: [.018, .030, .050], dicht: .40, hoch: 2.6, zug: 8, strahl: [.110, .150, .215], neig: .30, mitte: 1050, breit: 520 }),
  schloss: L({ warm: 1.7, mond: 2.6, ton: [.96, .97, 1.12], dunst: [.013, .011, .032], dicht: .26, hoch: 5, zug: 3, fensterLicht: [.050, .048, .125], fenster: [[1000, 130, 900, 560, 150, 13, 2], [1330, 130, 1210, 560, 110, 13, 2], [690, 130, 590, 560, 110, 13, 2]] }),
  gang: L({ warm: 1.9, mond: 2.6, ton: [.94, .98, 1.12], dunst: [.022, .022, .040], dicht: .30, hoch: 5, zug: 3, fensterLicht: [.090, .120, .217], fenster: [[354, 150, 540, 620, 105, 12, 1]] }),
  schlaf: L({ warm: 1.1, mond: 2.3, ton: [.90, .98, 1.35], dunst: [.024, .019, .030], dicht: .30, hoch: 6, zug: 0, fensterLicht: [.120, .050, .020], fenster: [[378, 150, 215, 640, 100, 11, 0], [809, 150, 646, 640, 105, 11, 0], [1123, 150, 960, 640, 100, 11, 0], [1468, 150, 1305, 640, 95, 11, 0], [1843, 150, 1680, 640, 90, 11, 0]] }),
  hoehle: L({ warm: 1.15, mond: 1.7, ton: [1, .98, .96], dunst: [.018, .012, .010], dicht: .15, hoch: 5, zug: 0, strahl: [.060, .082, .135], neig: .16, mitte: 1180, breit: 230 }),
  theater: L({ warm: 1.5, mond: 3.4, ton: [.84, 1.04, 1.10], dunst: [.010, .034, .038], dicht: .32, hoch: 4.4, zug: 4, strahl: [.130, .300, .320], neig: -.30, mitte: 1060, breit: 420 }),
  hoelle: L({ warm: 1.25, mond: 2.6, ton: [.96, .94, 1.14], dunst: [.034, .012, .012], dicht: .30, hoch: 4, zug: 4, strahl: [.110, .150, .250], neig: .10, mitte: 235, breit: 120 }),
  // Kaltes Mondlicht durch kahle Buchen, tief im Weg steht roter Dunst
  hohlweg: L({ warm: 1.5, mond: 4.4, ton: [.84, .95, 1.24], dunst: [.036, .014, .018], dicht: .42, hoch: 2.8, zug: 7, strahl: [.250, .300, .430], neig: .34, mitte: 1190, breit: 360 }),
  dorf: L({ warm: 1.6, mond: 4.3, ton: [.80, .97, 1.22], dunst: [.020, .026, .040], dicht: .40, hoch: 2.4, zug: 6, strahl: [.200, .270, .410], neig: .30, mitte: 860, breit: 330 }),
  // Ein einziger Mondstrahl fällt durch das Loch im Gewölbe auf die Wurzeln
  thronsaal: L({ warm: 1.35, mond: 2.4, ton: [.94, .98, 1.10], dunst: [.034, .026, .014], dicht: .36, hoch: 4, zug: 4, strahl: [.300, .200, .075], neig: .20, mitte: 700, breit: 190 }),
  ballsaal: L({ warm: 1.35, mond: 2.0, ton: [.90, .98, 1.20], dunst: [.016, .021, .044], dicht: .32, hoch: 4, zug: 2.5, strahl: [.130, .175, .330], neig: .16, mitte: 1010, breit: 210 }),
  kueste: L({ warm: 1.3, mond: 1.7, ton: [.82, 1.06, 1.10], dunst: [.010, .030, .032], dicht: .34, hoch: 3.6, zug: 9, strahl: [.110, .240, .235], neig: .22, mitte: 760, breit: 260 }),
  speicher: L({ warm: 1.35, mond: 2.4, ton: [.86, .98, 1.22], dunst: [.012, .022, .040], dicht: .30, hoch: 3.4, zug: 3, strahl: [.170, .230, .360], neig: .20, mitte: 985, breit: 190 }),
  gruft: L({ warm: 1.3, mond: 2.6, ton: [.98, .92, 1.20], dunst: [.022, .014, .042], dicht: .34, hoch: 3.6, zug: 4, strahl: [.200, .180, .380], neig: .16, mitte: 1330, breit: 170 }),
};

/** Echte Tiefe bei Kamerafahrten: Hinter der Tiefe `ab` (dort endet das Feld) bleibt die Welt zurück, bei `ab + weit` bewegt sie sich nur noch halb so schnell wie die Figuren. */
export const TIEFE = { ab: 2.6, weit: 8 };
/** Wie stark sich ein Ort staffelt, 1 ist üblich. 0, wo ein Boss fest in der Kulisse steckt (Menschenfresser im Loch der Hauswand). */
export const STAFFEL: Record<string, number> = { dorf: 0 };
/** Orte, deren Vordergrund im Wind schwankt (Bildpunkte). */
export const WIEGT: Record<string, number> = { birken: 4, brunnen: 4, machandel: 4, teich: 6, wald: 5, moor: 9, lebkuchen: 3, winter: 2, rosen: 2, hohlweg: 4, dorn: 4, dorf: 2 };
const KOPF = `#version 300 es
precision highp float; float sst(float a,float b,float x){ return smoothstep(a,b,x); }
uniform sampler2D uLa; vec3 hell(vec2 p){ vec3 L=texture(uLa,vec2(p.x/1920.,1.-p.y/1080.)).rgb*4.; return L/(1.+.45*max(L.r,max(L.g,L.b))); }
vec3 ton(vec3 c){ c/=1.+.45*max(c.r,max(c.g,c.b)); return pow(max(c,0.),vec3(.4545)); }`;
/** Unscharfe Dinge dicht vor der Kamera (tools/art/platz/vordergrund.py): fast schwarz, Kanten leuchten im Mond und in jedem Effekt von der richtigen Seite. Bei Kamerafahrten rücken sie schneller weg als die Welt dahinter. */
export const FS_VORN = `${KOPF}
in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec3 uE[6],uWet,uMond; uniform float uLx[6],uT,uDim,uWiegt; uniform vec4 uCam; uniform vec2 uCam2;
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.), q=uCam.xy+(p-uCam.xy)/(1.+.75*(uCam.z-1.))-uCam2*.6; float frei=p.y>540.?(1080.-q.y)/540.:q.y/540.;
  q.x+=uWiegt*frei*(sin(uT*.8+q.x*.004)+.4*sin(uT*2.1+q.x*.013)); vec2 u=clamp(q/vec2(1920.,1080.),vec2(.001),vec2(.999)); float a=texture(uC,vec2(u.x,.5+u.y*.499)).r; if(a<.004) discard; vec3 k=texture(uC,vec2(u.x,u.y*.499)).rgb; k*=k;
  vec3 l=vec3(0.),r=vec3(0.); for(int i=0;i<6;i++){ float w=sst(-240.,240.,uLx[i]-p.x), n=exp(-abs(uLx[i]-p.x)/1100.); l+=uE[i]*(1.-w)*n; r+=uE[i]*w*n; } vec3 h=hell(p);
vec3 c=k.r*(l*.26+r*.03+h*.80)+k.g*(uMond*1.8*(1.-.5*uDim)+l*.04+r*.24+uWet*.20+h*.22)+k.b*((l+r)*.035+uMond*.35+uWet*.05+h*.14); c/=1.+12.*max(c.r,max(c.g,c.b)); /* bleibt dunkel, auch im hellsten Blitz */ o=vec4(ton(c)*a,a); }`;
/** Nebel um die Füße: Figuren stehen im Dunst statt vor ihm. */
export const FS_FUSS = `${KOPF}
in vec2 v; out vec4 o; uniform sampler2D uN; uniform vec4 uS[10]; uniform int uNS; uniform float uT,uK; uniform vec3 uDunst;
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); float d=0.; for(int i=0;i<uNS;i++){ float R=max(uS[i].z,46.); vec2 e=(p-uS[i].xy-vec2(0.,2.))/vec2(R*2.3,R*.46); d=max(d,exp(-dot(e,e))*min(1.,uS[i].w*1.4)); } if(d<.02) discard;
  float a=texture(uN,vec2(p.x*.55+uT*13.,p.y*1.7-uT*2.)/1024.).g, b=texture(uN,vec2(p.x*1.3-uT*9.,p.y*3.1+uT*4.)/1024.).r; d*=sst(.28,.78,a*.66+b*.38)*uK; o=vec4(ton(uDunst*.5+hell(p)*.05)*d,d); }`;
/** Spiegelbild einer Figur in Pfützen und auf nassem Stein, mit VS_WURF gezeichnet. */
export const FS_SPIEGEL = `${KOPF}
in vec2 v; in float h; in vec2 w; out vec4 o; uniform sampler2D uC,uNo; uniform float uK,uT; uniform vec2 uWeich; uniform vec3 uAura;
void main(){ if(h<-6.) discard; vec3 n=texture(uNo,clamp(w/vec2(1920.,1080.),0.,1.)).rgb; float G=sst(.22,.85,n.b); if(G<.02) discard; vec2 e=uWeich.x>0.?uWeich*16.:vec2(.012); vec2 s=v+(n.rg-.5)*e*2.6+e*.35*vec2(sin(w.y*.21+uT*2.1),0.);
  vec4 c=vec4(0.); float A=0.; for(int i=-2;i<=2;i++) c+=texture(uC,s+vec2(0.,e.y*.5*float(i)))*.2; if(uWeich.x<=0.) A=textureLod(uC,s,4.6).a; float f=G*exp(-max(h,0.)/210.)*uK; vec3 L=hell(w-vec2(0.,40.)); if(uWeich.x>0.) c.rgb*=c.a;
  o=vec4((c.rgb*(L*.75+.10)+uAura*A*.5*(1.-c.a*.6))*f,c.a*f*.75); }`;
