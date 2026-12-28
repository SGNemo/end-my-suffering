/** Bosse als plastische Körper aus den Zeichnungen des Auftraggebers: Jede Haltung ist ein Körper mit echter Tiefe, Farbe aus seinem Posenblatt (`p_blatt_<name>`, `tools/art/posen/boss.py`), Tiefe aus `_z` (`tools/art/posen/tiefe.py`). So dreht sich die Figur wirklich, verdeckt sich selbst und nimmt Licht von allen Seiten an, sieht aber genau aus wie gezeichnet.
 *  Gewechselt wird hart wie im Anime, dazwischen halten Atem, Haar und Stoff sie lebendig: `_f` nennt je Punkt die Richtung der Fläche (R, G, für `heldlicht.ts`) und wie frei er weht (B).
 *  Nach außen wie `Held3D` (`male`, `wische`, `leuchten`), deshalb laufen `posen.ts`, Aura und Licht unverändert. Alle Orte in Kampfpunkten ab dem Fuß. */
import { BILD } from './assets.ts';
import { ladeBild } from './intro.ts';
import type { Zeichnung } from './heldlicht.ts';
import { schraffur } from './tusche.ts';
import WOLF from './blatt/altwolf.json' with { type: 'json' };
import GLOCKE from './blatt/gloeckner.json' with { type: 'json' };
import HEXE from './blatt/hexe.json' with { type: 'json' };
import KOENIGIN from './blatt/koenigin.json' with { type: 'json' };
import TOD from './blatt/tod.json' with { type: 'json' };
import FEE from './blatt/zahnfee.json' with { type: 'json' };
import FAENGER from './blatt/faenger.json' with { type: 'json' };
import BLAUBART from './blatt/blaubart.json' with { type: 'json' };
import SAND from './blatt/sandmann.json' with { type: 'json' };
import RUMPEL from './blatt/rumpel.json' with { type: 'json' };
import MARIONETTE from './blatt/marionette.json' with { type: 'json' };
import IRRLICHT from './blatt/irrlicht.json' with { type: 'json' };
import DREIZEHN from './blatt/fee.json' with { type: 'json' };
import TEUFEL from './blatt/teufel.json' with { type: 'json' };
import FROST from './blatt/frost.json' with { type: 'json' };
import HEINRICH from './blatt/heinrich.json' with { type: 'json' };
import MENSCHENFRESSER from './blatt/menschenfresser.json' with { type: 'json' };
import ILSEBILL from './blatt/ilsebill.json' with { type: 'json' };
import GEIST from './blatt/geist.json' with { type: 'json' };
import TAENZERIN from './blatt/taenzerin.json' with { type: 'json' };
import FROSCH from './blatt/froschkoenig.json' with { type: 'json' };
import KATER from './blatt/kater.json' with { type: 'json' };
import EINHORN from './blatt/einhorn.json' with { type: 'json' };
import MACHANDEL from './blatt/machandel.json' with { type: 'json' };
import HANS from './blatt/hans.json' with { type: 'json' };
import PRINZ from './blatt/prinz.json' with { type: 'json' };
import RUSS from './blatt/russ.json' with { type: 'json' };
import SCHNEID from './blatt/schneid.json' with { type: 'json' };
import TROMMLER from './blatt/tromm.json' with { type: 'json' };
import ROTKAPPE from './blatt/rot.json' with { type: 'json' };
import NIXE from './blatt/nixe.json' with { type: 'json' };
import SCHNEE from './blatt/schnee.json' with { type: 'json' };
import ROSENROT from './blatt/rosenrot.json' with { type: 'json' };
import MAUS from './blatt/maus.json' with { type: 'json' };
import GRAB from './blatt/grab.json' with { type: 'json' };

type P2 = [number, number];
interface Box { w: number; h: number; x: number; y: number }
interface Blatt { w: number; h: number; fein: number; posen: Record<string, { fuss: number[]; auge: number[][]; ort: Record<string, number[]>; r: number[]; /** Drehachse: x ab dem Fuß, Tiefe 0 bis 1. */ achse: number[]; /** Lose Glieder: Gelenk x, y, Ende x, y, halbe Breite. */ glied?: Record<string, number[]> }> }
/** Eine Haltung: welche Zeichnung `b` und wie sie steht. `lehn` schert um die Füße (oben nach rechts), `sx`/`sy` strecken, `um` spiegelt. */
export interface Blattpose { b: string; rot?: number; lehn?: number; sx?: number; sy?: number; dx?: number; dy?: number; um?: boolean; /** Drehung um die Hochachse in Grad (negativ: zum Helden hin) und Neigung (positiv: nach vorn gebeugt). */ dreh?: number; kipp?: number; /** Kopf zusätzlich zum Körper gedreht, Grad. */ kopf?: number; /** Ihr Werkzeug ist gerade unterwegs: So weit um den Ort `maul` wird es nicht gezeichnet. */ ohne?: number; /** Lose Glieder einzeln verdreht, Bogenmaß (positiv im Uhrzeigersinn). Namen wie `glied` in `boss.json`. */ glied?: Record<string, number> }
/** Wie sich eine Figur in Ruhe bewegt: `weh` Wind im Stoff (Punkte), `eil` wie schnell, `atem` (Punkte an den Schultern). `hell`: So viel bleibt von ganz hellen Stellen, damit Haut und weißes Haar im Kampflicht nicht ausbrennen. */
interface Art { weh: number; eil: number; atem: number; hell: number; /** Wie stark er sich in der Ruhe hin und her dreht. */ wiegt: number; /** Grundton der ganzen Figur, wenn sie im Licht zu blass wird. */ grund?: number; /** Schwarze Kleidung, die vor dunklem Grund verschwindet: `heb` holt die gemalten Falten aus dem Schwarz und lässt die Tuschelinien schwarz (0 bis 1; 0, wenn der Stoff selbst ganz schwarz gemalt ist), `stoff` ist der Schimmer, den die Form des Stoffs von links oben fängt. */ heb?: number; /** Zeichnung aus lauter ähnlichem Grau (0 bis 1): Schatten und Tuschelinien werden schwarz, Glanz, Augen, Stahl und Feder hell. */ klar?: number; stoff?: [number, number, number]; /** Lose Glieder baumeln an ihren Gelenken und schlagen bei jedem Ruck aus (nur Figuren mit `glied`). */ baumelt?: number; /** Wie weit der Oberkörper bei einem Wechsel nachkommt und überschwingt (1 = etwa 20 Punkte), sitzend 0. */ bieg: number }
const ART: Record<string, Art> = { ilsebill: { heb: .04, stoff: [.010, .026, .024], bieg: .9, wiegt: .6, weh: 3.4, eil: 1.1, atem: 1, hell: .86, grund: .74 },
  maus: { heb: .06, stoff: [.010, .010, .014], bieg: .8, wiegt: .4, weh: 3.4, eil: .8, atem: 1.2, hell: .80, grund: .58 }, geist: { bieg: 1.5, wiegt: 1, weh: 5, eil: .7, atem: 1.4, hell: .84, grund: .88 }, prinz: { bieg: .9, wiegt: .7, weh: 3.4, eil: 1, atem: 1, hell: 1, grund: .92 }, russ: { bieg: 1, wiegt: 1, weh: 2.6, eil: 1.3, atem: 1.1, hell: 1.05, grund: .92 }, tromm: { heb: .05, stoff: [.022, .020, .014], bieg: .7, wiegt: .5, weh: 3.2, eil: 1, atem: .9, hell: .84, grund: .62 }, rot: { heb: .05, stoff: [.034, .014, .012], bieg: 1.05, wiegt: .7, weh: 3.6, eil: 1.1, atem: 1.4, hell: .82, grund: .56 }, schneid: { bieg: .7, wiegt: .55, weh: 3, eil: .9, atem: .9, hell: .94, grund: .88 }, grab: { bieg: .8, wiegt: .8, weh: 3, eil: 1, atem: 1.2, hell: .92, grund: .80 }, tod: { bieg: 0.45, wiegt: 0.35, weh: 3.2, eil: .55, atem: .5, hell: 0.78, grund: 0.92 }, hexe: { bieg: 0.9, wiegt: 1, weh: 2.6, eil: 1.5, atem: 1.3, hell: 0.83, grund: 0.90 }, zahnfee: { heb: 1, stoff: [.075, .045, .10], bieg: 1.2, wiegt: 1.2, weh: 5.5, eil: 2.1, atem: 1, hell: 0.81, grund: 0.88 }, gloeckner: { bieg: 1.15, wiegt: 0.9, weh: 1.6, eil: 1.1, atem: 2.2, hell: 0.85, grund: 0.82 }, koenigin: { bieg: 1, wiegt: 0.8, weh: 3.4, eil: .9, atem: .8, hell: 0.88, grund: 0.83 }, altwolf: { bieg: 0.7, wiegt: 0.6, weh: 4, eil: .9, atem: 1.8, hell: 0.86, grund: 0.77 },
  faenger: { heb: 1, stoff: [.055, .085, .085], bieg: 1.3, wiegt: 1.2, weh: 3, eil: 1.3, atem: 1, hell: 0.82, grund: 0.90 }, marionette: { heb: .8, stoff: [.030, .085, .075], bieg: 1.5, wiegt: 1.4, baumelt: 1, weh: 3, eil: .8, atem: 0, hell: 0.84, grund: 0.93 }, blaubart: { heb: 0, stoff: [.038, .064, .155], bieg: 0.65, wiegt: 0.45, weh: 2.2, eil: .5, atem: .9, hell: 0.83, grund: 0.93 }, sandmann: { bieg: 1, wiegt: 0.8, weh: 2, eil: .7, atem: 1.4, hell: 0.80, grund: 0.87 }, rumpel: { bieg: 1.35, wiegt: 1.3, weh: 2.6, eil: 1.8, atem: 1.6, hell: 0.88, grund: 0.89 }, frost: { heb: .8, stoff: [.045, .075, .115], bieg: .6, wiegt: .4, weh: 2.6, eil: .6, atem: .8, hell: .86, grund: .94 }, irrlicht: { bieg: 2, wiegt: 1.5, weh: 9, eil: 2.6, atem: 0, hell: 0.80, grund: 0.72 }, fee: { bieg: 0, wiegt: .5, weh: 3.2, eil: .7, atem: 0, hell: 0.82, grund: 0.91 },
  taenzerin: { heb: .03, stoff: [.030, .008, .010], bieg: 1.3, wiegt: .5, weh: 4.2, eil: 1.3, atem: .8, hell: .84, grund: .72 },
  froschkoenig: { heb: .012, klar: .6, stoff: [.034, .048, .036], bieg: .95, wiegt: .9, weh: 1.1, eil: .9, atem: 1.1, hell: .80, grund: .54 },
  kater: { heb: .01, klar: 1, stoff: [.060, .042, .018], bieg: 1.15, wiegt: 1.1, weh: 1.2, eil: 1.2, atem: 1, hell: .74, grund: .54 },
  schnee: { heb: 0, stoff: [.010, .012, .020], bieg: 1.05, wiegt: .6, weh: 3.2, eil: .8, atem: .8, hell: .70, grund: .70 }, rosenrot: { heb: .08, stoff: [.030, .010, .018], bieg: 1.05, wiegt: .7, weh: 3.2, eil: .9, atem: .8, hell: .78, grund: .74 },
  machandel: { heb: .010, klar: .35, stoff: [.026, .032, .044], bieg: .8, wiegt: .6, weh: 4.2, eil: .8, atem: 1.6, hell: .66, grund: .62 },
  einhorn: { heb: .22, stoff: [.020, .014, .024], bieg: .7, wiegt: .5, weh: 3.2, eil: 1.1, atem: 1.7, hell: 1.5, grund: .54 },
  hans: { heb: .1, stoff: [.055, .030, .018], bieg: .85, wiegt: .7, weh: 1.4 /* Stacheln sind steif */, eil: 1.1, atem: 1.2, hell: 0.80, grund: 0.80 },
  teufel: { heb: .3, stoff: [.034, .016, .018], bieg: .5, wiegt: .2, weh: 1.8, eil: .7, atem: .6, hell: 0.70, grund: 0.74 },
  heinrich: { heb: .2, stoff: [.020, .010, .014], bieg: .6, wiegt: .45, weh: 2.6, eil: .7, atem: 1.4, hell: .72, grund: .81 },
  menschenfresser: { heb: .10, stoff: [.050, .034, .020], bieg: .35, wiegt: .35, weh: 1.6, eil: .5, atem: 1.2, hell: .80, grund: .66, baumelt: .5 },
  nixe: { heb: .30, stoff: [.012, .058, .064], bieg: 1.2, wiegt: 1, weh: 3.4, eil: .6, atem: .8, hell: 0.84, grund: 0.86 } };
const BLATT: Record<string, Blatt> = { schneid: SCHNEID, rot: ROTKAPPE, tromm: TROMMLER, ilsebill: ILSEBILL, tod: TOD, hexe: HEXE, zahnfee: FEE, gloeckner: GLOCKE, koenigin: KOENIGIN, altwolf: WOLF, faenger: FAENGER, blaubart: BLAUBART, marionette: MARIONETTE, sandmann: SAND, rumpel: RUMPEL, fee: DREIZEHN, irrlicht: IRRLICHT, frost: FROST, geist: GEIST, hans: HANS, kater: KATER, machandel: MACHANDEL, schnee: SCHNEE, rosenrot: ROSENROT, froschkoenig: FROSCH, grab: GRAB, prinz: PRINZ, russ: RUSS, teufel: TEUFEL, heinrich: HEINRICH, nixe: NIXE, maus: MAUS, einhorn: EINHORN, taenzerin: TAENZERIN, menschenfresser: MENSCHENFRESSER };
export type Blattname = 'tod' | 'ilsebill' | 'hexe' | 'zahnfee' | 'gloeckner' | 'koenigin' | 'altwolf' | 'faenger' | 'blaubart' | 'marionette' | 'sandmann' | 'rumpel' | 'fee' | 'irrlicht' | 'frost' | 'geist' | 'grab' | 'prinz' | 'russ' | 'schneid' | 'rot' | 'tromm' | 'teufel' | 'heinrich' | 'hans' | 'kater' | 'froschkoenig' | 'machandel' | 'nixe' | 'maus' | 'einhorn' | 'schnee' | 'rosenrot' | 'taenzerin' | 'menschenfresser';

/** Wie tief ein Körper ist (Kampfpunkte von ganz hinten bis ganz vorn), wie nah die Kamera steht, Maschenweite des Netzes (Bildpunkte im Blatt) und ab welchem Sprung (Anteil der Tiefe) es aufreißt. */ const TIEF = 100, NAH = 1 / 1100, MASCHE = 4, RISS = .08;
/** Das Netz liegt über der Zeichnung und wird in die Tiefe gezogen (`uZ` oben). Wo ein Arm oder Stab vor etwas anderem steht, reißt es genau an der Tuschelinie auf: `uLage` 0 zeichnet alles samt der vorderen Seite solcher Risse, 1 ihre hintere Seite, 2 was dahinter liegt (`uH`, `uZ` unten). */
const VS = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D uF,uZ; uniform vec4 uBox,uR; uniform vec2 uFuss,uG,uAchse; uniform ivec2 uN; uniform int uLage; uniform mat3 uM; uniform float uFein,uT,uWind,uBieg; uniform vec3 uA,uD; uniform vec4 uGa[5]; uniform vec2 uGb[5]; out vec2 vE,vQ,vD; flat out float vMitte;
float tief(vec2 e){ vec2 u=(uR.xy+clamp(e,vec2(1.),uR.zw-1.))/uG; return textureLod(uZ,vec2(u.x,u.y*.5+(uLage==2?.5:0.)),0.).r; }
void main(){ int c=gl_VertexID%6,k=gl_VertexID/6; vec2 m=vec2(k%uN.x,k/uN.x),ecke=vec2(c==1||c==2||c==4?1:0,c==2||c==4||c==5?1:0),ma=uR.zw/vec2(uN),e=(m+ecke)*ma; vE=e; float z=tief(e); vMitte=-1.;
 if(uLage<2){ float lo=9.,hi=-9.; for(int i=0;i<9;i++){ float d=tief((m+vec2(i%3,i/3)*.5)*ma); lo=min(lo,d); hi=max(hi,d); } if(hi-lo>${RISS}){ vMitte=(hi+lo)*.5; z=uLage==0?max(z,hi-${(RISS * .5).toFixed(4)}):min(z,lo+${(RISS * .5).toFixed(4)}); } else if(uLage==1){ gl_Position=vec4(9.,9.,9.,1.); return; } }
 vec2 u=(uR.xy+clamp(e,vec2(1.),uR.zw-1.))/uG,q=(e-uFuss)/uFein; vQ=q; for(int i=0;i<5;i++){ if(uGb[i].x<=0.) continue; vec2 a=uGa[i].xy,d=uGa[i].zw-a,v=q-a; float l=length(d); d/=l; float s=dot(v,d),R=max(0.,uGb[i].x-30.),w=smoothstep(-5.,9.+R*1.5,s)*smoothstep(uGb[i].x+7.+R*.5,uGb[i].x,abs(d.x*v.y-d.y*v.x))*smoothstep(l+26.,l+12.,s)*uGb[i].y,C=cos(w),S=sin(w); q=a+vec2(v.x*C-v.y*S,v.x*S+v.y*C); }
 float h=clamp(-q.y/240.,0.,1.2),w=textureLod(uF,u,0.).b,s=uT*uA.y*6.2831*.35,atem=sin(uT*1.55); z=(z-uAchse.y)*${TIEF.toFixed(1)}-(uLage==2?1.5:0.);
 q.y-=uA.z*atem*smoothstep(.25,.85,h); z+=uA.z*1.6*atem*smoothstep(.35,.6,h)*smoothstep(1.,.7,h);
 q-=vec2(sin(s-q.y*.030+q.x*.011)+.45*sin(s*1.7-q.y*.055+2.)-uWind*2.2,.35*sin(s*1.2-q.x*.04+1.)+abs(uWind)*-.5)*uA.x*w; z+=1.6*uA.x*w*sin(s*.9-q.y*.04+q.x*.02);
 q.x+=uBieg*h*h; q.y+=abs(uBieg)*.12*h;
 float g=uD.x*(.75+.35*h)+uD.z*smoothstep(.72,.92,h)*smoothstep(70.,30.,abs(q.x-uAchse.x)),C=cos(g),S=sin(g),x=q.x-uAchse.x; vec2 r=vec2(x*C+z*S,z*C-x*S); q.x=uAchse.x+r.x; z=r.y;
 float K=cos(uD.y),L=sin(uD.y); r=vec2(q.y*K+z*L,z*K-q.y*L); q.y=r.x; z=r.y; float n=1./(1.-clamp(z,-300.,300.)*${NAH.toFixed(6)}); q=(q-vec2(0.,-130.))*n+vec2(0.,-130.);
 vec2 p=(uM*vec3(q,1.)).xy; vD=vec2(g,uD.y); gl_Position=vec4((p.x+uBox.x)/uBox.z*2.-1.,1.-(p.y+uBox.y)/uBox.w*2.,-z/600.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int; in vec2 vE,vQ,vD; flat in float vMitte; out vec4 o; uniform highp sampler2D uC,uF,uZ,uH; uniform vec4 uR; uniform vec2 uG; uniform int uLage; uniform float uForm,uUm,uHell,uGrund,uHeb,uKlar; uniform vec3 uStoff; uniform vec3 uO;
float z(vec2 e){ vec2 u=(uR.xy+clamp(e,vec2(1.),uR.zw-1.))/uG; return texture(uZ,vec2(u.x,u.y*.5+(uLage==2?.5:0.))).r; }
void main(){ vec2 u=(uR.xy+vE)/uG; vec4 c=uLage==2?texture(uH,u):texture(uC,u); if(uO.z>0.) c.a*=smoothstep(uO.z-4.,uO.z+2.,distance(vQ,uO.xy));
 if(vMitte>0.){ float d=smoothstep(-.02,.02,z(vE)-vMitte); c.a*=uLage==0?d:1.-d; } c.a=smoothstep(.1,.9,c.a); if(c.a<.05) discard;
 vec2 g=vec2(z(vE-vec2(5.,0.))-z(vE+vec2(5.,0.)),z(vE+vec2(0.,5.))-z(vE-vec2(0.,5.)))*22.; vec3 n=vec3(texture(uF,u).rg*2.-1.,0.); n=normalize(vec3(n.xy*.8+g/(1.+length(g)),.75));
 float C=cos(vD.x),S=sin(vD.x),K=cos(vD.y),L=sin(vD.y); n=vec3(n.x*C+n.z*S,n.y,n.z*C-n.x*S); n=vec3(n.x,n.y*K-n.z*L,n.z*K+n.y*L); n.x*=uUm;
 if(uForm>.5) o=vec4(normalize(n)*.5+.5,c.a); else { if(uKlar>0.){ float l=dot(c.rgb,vec3(.3,.6,.1)); c.rgb*=mix(1.,l<.42?mix(.28,1.75,smoothstep(.10,.33,l)):1.75,uKlar); } if(uStoff.b>0.){ float l=dot(c.rgb,vec3(.3,.6,.1)),d=1.-smoothstep(.10,.34,l); vec3 m=normalize(n); c.rgb*=1.+uHeb*d*smoothstep(.09,.20,l); float weich=smoothstep(.22,.92,dot(m,normalize(vec3(-.72,.52,.34)))),rand=pow(1.-clamp(m.z,0.,1.),1.6)*smoothstep(-.5,.6,m.y+abs(m.x)*.7); c.rgb+=uStoff*d*(.12*(1.-uHeb)+weich+.9*rand)*mix(1.,smoothstep(.04,.13,l),uHeb); c.rgb*=1.+.6*(1.-d)*(1.-.7*smoothstep(.35,.75,l)); } c.rgb*=uGrund*mix(1.,uHell,smoothstep(.25,.95,dot(c.rgb,vec3(.3,.6,.1)))); c.rgb*=mix(.72,1.10,smoothstep(.10,.24,dot(n,normalize(vec3(-.55,.6,.58))))); o=c; } }`;

/** Ein Zeichner für alle, damit nur eine Leinwand auf der Grafikkarte liegt. */
let gl: WebGL2RenderingContext | null = null, U: Record<string, WebGLUniformLocation | null> = {};
function zeichner(): WebGL2RenderingContext {
  if (gl && !gl.isContextLost()) return gl; const c = document.createElement('canvas'), g = gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })!, P = g.createProgram()!;
  for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const q = g.createShader(t)!; g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error('bossblatt: ' + g.getShaderInfoLog(q)); g.attachShader(P, q); }
  g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS) && !g.isContextLost()) throw new Error('bossblatt: ' + g.getProgramInfoLog(P)); g.useProgram(P); U = {}; for (const n of ['uC', 'uKlar', 'uHeb', 'uStoff', 'uF', 'uBox', 'uR', 'uFuss', 'uG', 'uM', 'uFein', 'uT', 'uWind', 'uBieg', 'uForm', 'uUm', 'uA', 'uO', 'uHell', 'uGrund', 'uZ', 'uAchse', 'uD', 'uH', 'uN', 'uLage', 'uGa', 'uGb']) U[n] = g.getUniformLocation(P, n); g.uniform1i(U.uC!, 0); g.uniform1i(U.uF!, 1); g.uniform1i(U.uZ!, 2); g.uniform1i(U.uH!, 3); g.enable(g.DEPTH_TEST); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.bindVertexArray(g.createVertexArray()); return g;
}
/** Vom Bild auf den Kampfplatz, ab dem Fuß: a c e / b d f. */
function lage(p: Blattpose): number[] { const c = Math.cos(p.rot ?? 0), s = Math.sin(p.rot ?? 0), x = (p.sx ?? 1) * (p.um ? -1 : 1), y = p.sy ?? 1, l = -(p.lehn ?? 0) * y; return [c * x, s * x, c * l - s * y, s * l + c * y, p.dx ?? 0, p.dy ?? 0]; }
/** Zwischen zwei Haltungen derselben Zeichnung. */
export const zwischen = (a: Blattpose, b: Blattpose, k: number): Blattpose => { const m = (f: 'rot' | 'lehn' | 'dx' | 'dy' | 'sx' | 'sy' | 'dreh' | 'kipp' | 'kopf', d: number) => (a[f] ?? d) + ((b[f] ?? d) - (a[f] ?? d)) * k; return { b: k < .5 ? a.b : b.b, um: !!(k < .5 ? a : b).um, rot: m('rot', 0), lehn: m('lehn', 0), dx: m('dx', 0), dy: m('dy', 0), sx: m('sx', 1), sy: m('sy', 1), dreh: m('dreh', 0), kipp: m('kipp', 0), kopf: m('kopf', 0) }; };

export class Blattfigur {
  readonly name: string; private B: Blatt; private A: Art; private bild: (HTMLImageElement | HTMLCanvasElement)[] = []; private tex: WebGLTexture[] = []; private von: WebGL2RenderingContext | null = null; private jetzt: Blattpose = { b: 'k1' }; private wind = 0; private alt = ''; private seit = 0; private zeit = 0; private schwung = 0; private alt0 = false; private richtung = 1; private bieg = 0; private biegV = 0; private zug = 0; private lag = 0; private wo: P2 | null = null; private glied: Record<string, [number, number]> = {};
  constructor(name: Blattname) { this.name = name; this.B = BLATT[name]!; this.A = ART[name]!; }
  async lade(): Promise<this> { this.bild = await Promise.all([ladeBild(BILD[`p_blatt_${this.name}`]!), ladeBild(BILD[`p_blatt_${this.name}_f`]!), ladeBild(BILD[`p_blatt_${this.name}_z`]!), ladeBild(BILD[`p_blatt_${this.name}_h`]!)]); this.lege(); return this; }
  private lege(): void {
    const g = zeichner(); if (this.von === g && this.tex.length) return; this.von = g; this.tex = this.bild.map(b => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); g.generateMipmap(g.TEXTURE_2D); for (const [k, w] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]] as const) g.texParameteri(g.TEXTURE_2D, k, w); return t; });
  }
  /** Malt etwas auf die Zeichnungen selbst (Eisenbänder des Heinrich): `f` bekommt das ganze Blatt in Bildpunkten, immer vom Original aus. Selten aufrufen, das Blatt geht jedes Mal neu in die Grafikkarte. */
  bemale(f: (g: CanvasRenderingContext2D) => void): void {
    const o = this.original ??= this.bild[0]!, c = this.bild[0] instanceof HTMLCanvasElement ? this.bild[0] : document.createElement('canvas'); if (c.width !== o.width || c.height !== o.height) { c.width = o.width; c.height = o.height; } const g = c.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(o, 0, 0); g.globalCompositeOperation = 'source-over'; f(g); this.bild[0] = c;
    if (this.von && this.tex.length) { const q = this.von; q.activeTexture(q.TEXTURE0); q.bindTexture(q.TEXTURE_2D, this.tex[0]!); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, c); q.generateMipmap(q.TEXTURE_2D); }
  }
  private original: HTMLImageElement | HTMLCanvasElement | null = null;
  /** Gibt den Platz in der Grafikkarte frei, das nächste Bild legt ihn wieder an. */
  frei(): void { if (this.von) for (const t of this.tex) this.von.deleteTexture(t); this.tex = []; }
  /** Drehung, Neigung, Kopf in Bogenmaß: aus der Haltung, dazu der Schwung nach einem Wechsel und ein ruhiges Wiegen. */
  private wendung(p: Blattpose): [number, number, number] { const D = Math.PI / 180, l = p.lehn ?? 0, z = p.um ? -1 : 1, w = 5.5 * Math.sin(this.zeit * .83) * this.A.wiegt; /* nach hinten (vom Helden weg) nur wenig: Dort war beim Zeichnen nichts zu sehen */ const o = (p.dreh ?? 0) + Math.max(-20, Math.min(20, l * 110)) + this.schwung + w; return [z * D * (o < 0 ? -30 * Math.tanh(-o / 30) : 13 * Math.tanh(o / 13)), D * ((p.kipp ?? 0) + Math.max(0, -l) * 50), z * D * ((p.kopf ?? 0) - this.schwung * .5 + 5 * Math.sin(this.zeit * .61 + 1.3) * this.A.wiegt)]; }
  private winkel(p: Blattpose, n: string): number { return (p.glied?.[n] ?? 0) + (this.glied[n]?.[0] ?? 0); }
  /** Jedes lose Glied ist ein eigenes Pendel: Ein Ruck wirft es herum, danach schwingt es aus, keins im Takt des anderen. */
  private baumle(P: Blatt['posen'][string], D: number, ruck: number, t: number): void {
    const k = this.A.baumelt; if (!k) return; Object.keys(P.glied ?? {}).forEach((n, i) => { const g = this.glied[n] ??= [0, 0], hz = 5.4 + 1.1 * i; g[1] += ruck * k * (i % 2 ? -1 : 1) * (1 + .3 * i); const ziel = .07 * k * Math.sin(t * (.9 + .23 * i) + i * 2.1); for (let m = Math.ceil(D * 120), j = 0; j < m; j++) { const d = D / m; g[1] += ((ziel - g[0]) * hz * hz - g[1] * 2.1) * d; g[0] = Math.max(-.75, Math.min(.75, g[0] + g[1] * d)); } });
  }
  private zeichne(p: Blattpose, t: number, S: number, a: Box, form: boolean): HTMLCanvasElement {
    this.lege(); const g = zeichner(), c = g.canvas as HTMLCanvasElement, W = Math.round(a.w * S), H = Math.round(a.h * S), P = this.B.posen[p.b]!, [A, B, C, D, E, F] = lage(p) as [number, number, number, number, number, number];
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.viewport(0, 0, W, H); this.tex.forEach((q, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, q); });
    g.uniform4f(U.uBox!, a.x, a.y, a.w, a.h); g.uniform4f(U.uR!, ...P.r as [number, number, number, number]); g.uniform2f(U.uFuss!, P.fuss[0]!, P.fuss[1]!); g.uniform2f(U.uG!, this.B.w, this.B.h); g.uniform1f(U.uFein!, this.B.fein); g.uniform1f(U.uT!, t % 600); g.uniform1f(U.uWind!, this.wind); g.uniform1f(U.uBieg!, this.bieg * (p.um ? -1 : 1)); g.uniform1f(U.uForm!, +form); g.uniform1f(U.uUm!, p.um ? -1 : 1); g.uniform1f(U.uHell!, this.A.hell); g.uniform1f(U.uGrund!, this.A.grund ?? 1); g.uniform1f(U.uHeb!, this.A.heb ?? 0); g.uniform1f(U.uKlar!, this.A.klar ?? 0); g.uniform3fv(U.uStoff!, this.A.stoff ?? [0, 0, 0]); g.uniform3f(U.uA!, this.A.weh, this.A.eil, this.A.atem);
    const ga = new Float32Array(20), gb = new Float32Array(10); Object.entries(P.glied ?? {}).forEach(([n, v], i) => { ga.set(v.slice(0, 4), i * 4); gb[i * 2] = v[4]!; gb[i * 2 + 1] = this.winkel(p, n); }); g.uniform4fv(U.uGa!, ga); g.uniform2fv(U.uGb!, gb);
    const O = P.ort['maul']; g.uniform3f(U.uO!, O?.[0] ?? 0, O?.[1] ?? 0, O ? p.ohne ?? 0 : 0);
    g.uniformMatrix3fv(U.uM!, false, [A, B, 0, C, D, 0, E, F, 1]); g.uniform2f(U.uAchse!, P.achse[0]!, P.achse[1]!); g.uniform3fv(U.uD!, this.wendung(p));
    const nx = Math.ceil(P.r[2]! / MASCHE), ny = Math.ceil(P.r[3]! / MASCHE); g.uniform2i(U.uN!, nx, ny); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    for (const l of [0, 1, 2]) { g.uniform1i(U.uLage!, l); g.drawArrays(g.TRIANGLES, 0, nx * ny * 6); } return c;
  }
  /** Eine Zeichnung, höchstens bis zum nächsten Aufruf gültig. Nach einem Wechsel schwingen Haar und Stoff kurz nach. */
  male(p: Blattpose, x: number, y: number, dt: number, t: number, S: number, a: Box): HTMLCanvasElement {
    const D = Math.max(0, Math.min(.2, this.zeit ? t - this.zeit : dt)), lag = (p.lehn ?? 0) + (p.rot ?? 0) - .004 * (p.kipp ?? 0), vx = this.wo && D > 0 && (x || y) && Math.hypot(x - this.wo[0], y - this.wo[1]) > 1 ? x - this.wo[0] : 0; if (x || y) this.wo = [x, y]; this.zeit = t;
    if (p.b !== this.alt) { this.alt0 = !!this.alt; this.alt = p.b; this.seit = 0; if (this.alt0) { this.richtung = Math.abs(lag - this.lag) > .02 ? Math.sign(lag - this.lag) : -this.richtung; this.bieg -= 15 * this.richtung * this.A.bieg; } } else this.bieg -= 90 * Math.max(-.16, Math.min(.16, lag - this.lag)) * this.A.bieg; this.lag = lag;
    this.baumle(this.B.posen[p.b]!, D, (this.seit === 0 && this.alt0 ? 2.3 * this.richtung : 0) + Math.max(-1.6, Math.min(1.6, -vx * .02)), t);
    // Der Körper setzt sich in Bewegung, Schultern, Haar und Mantel kommen nach und schwingen über das Ziel hinaus
    this.bieg = Math.max(-34, Math.min(34, this.bieg - Math.max(-20, Math.min(20, vx * .10)) * this.A.bieg)); for (let n = Math.ceil(D * 120), i = 0; i < n; i++) { const d = D / n; this.biegV += (-this.bieg * 300 - this.biegV * 9) * d; this.bieg += this.biegV * d; }
    this.zug = (this.zug + Math.max(-2.6, Math.min(2.6, -vx * .02))) * Math.exp(-D * 4.5); this.seit += D; this.schwung = this.alt0 ? 24 * this.richtung * -1 * Math.exp(-this.seit * 6) * Math.cos(this.seit * 11) : 0; this.wind = 2 * Math.exp(-this.seit * 4) * Math.cos(this.seit * 12) + this.zug * (p.um ? -1 : 1);
    this.jetzt = p; const c = this.zeichne(p, t, S, a, false) as Zeichnung, w = this.wind; c.gemalt = true; const v = this.bieg; c.form = () => { this.wind = w; this.bieg = v; return this.zeichne(p, t, S, a, true); }; c.eng = false; return c;
  }
  /** Eine Zeichnung ohne Gedächtnis und ohne Flächenlicht: für Figuren, die selbst leuchten und mehrfach im Bild stehen. */
  einzeln(p: Blattpose, t: number, S: number, a: Box, wind = 0): HTMLCanvasElement { this.wind = wind; this.bieg = wind * 6 * this.A.bieg; this.jetzt = p; const c = this.zeichne(p, t, S, a, false) as Zeichnung; c.form = undefined; c.gemalt = false; return c; }
  private blatt = document.createElement('canvas');
  /** Wischbild: Die vorigen Haltungen schleifen in Schraffur hinterher, die Figur selbst zieht sich in ihre Richtung. */
  wische(p: Blattpose, alt: Blattpose[], t: number, S: number, a: Box): HTMLCanvasElement {
    const c = this.blatt, W = Math.round(a.w * S), H = Math.round(a.h * S); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d')!, n = alt.length; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    alt.forEach((q, i) => { this.jetzt = q; g.drawImage(this.zeichne(q, t, S, a, false), 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(schraffur(W, H, S, .5 + .5 * i / n, i), 0, 0); g.globalCompositeOperation = 'source-over'; });
    const l = this.male(p, 0, 0, 1 / 60, t, S, a) as Zeichnung; for (let i = 3; i > 0; i--) { g.globalAlpha = .2; g.drawImage(l, i * 9 * S * (p.um ? -1 : 1), 0); } g.globalAlpha = 1; g.drawImage(l, 0, 0); (c as Zeichnung).gemalt = true; (c as Zeichnung).form = l.form; (c as Zeichnung).eng = true; return c;
  }
  hat(n: string): boolean { return !!this.B.posen[this.jetzt.b]!.ort[n]; }
  /** Ein benannter Ort der gezeigten Haltung (`ort` in `boss.json`). */
  ort(n: string, sonst: P2): P2 { return this.hin(this.amGlied(this.B.posen[this.jetzt.b]!.ort[n] ?? sonst)); }
  /** Ein Punkt auf einem losen Glied dreht sich mit ihm, wie im Netz. */
  private amGlied(o: number[]): number[] {
    const st = (u: number, w: number, v: number) => { const k = Math.max(0, Math.min(1, (v - u) / (w - u))); return k * k * (3 - 2 * k); }; let [x, y] = o as [number, number];
    for (const [n, [ax, ay, bx, by, r]] of Object.entries(this.B.posen[this.jetzt.b]!.glied ?? {}) as [string, [number, number, number, number, number]][]) { const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, vx = x - ax, vy = y - ay, s = vx * dx + vy * dy, R = Math.max(0, r - 30), w = st(-5, 9 + R * 1.5, s) * st(r + 7 + R * .5, r, Math.abs(dx * vy - dy * vx)) * st(l + 26, l + 12, s) * this.winkel(this.jetzt, n), C = Math.cos(w), S = Math.sin(w); x = ax + vx * C - vy * S; y = ay + vx * S + vy * C; }
    return [x, y, ...o.slice(2)];
  }
  /** Von der Zeichnung auf den Kampfplatz, mit derselben Drehung wie im Netz (`VS`). */
  private hin([x0, y0, z0]: number[]): P2 {
    const [a, b, c, d, e, f] = lage(this.jetzt) as [number, number, number, number, number, number], [ax, az] = this.B.posen[this.jetzt.b]!.achse as [number, number], [gier, nick, kopf] = this.wendung(this.jetzt), st = (u: number, o: number, v: number) => { const k = Math.max(0, Math.min(1, (v - u) / (o - u))); return k * k * (3 - 2 * k); };
    const h = Math.max(0, Math.min(1.2, -y0! / 240)), g = gier * (.75 + .35 * h) + kopf * st(.72, .92, h) * st(70, 30, Math.abs(x0! - ax)); const bieg = this.bieg * (this.jetzt.um ? -1 : 1); let x = x0! + bieg * h * h - ax, z = ((z0 ?? az) - az) * TIEF, y = y0! + Math.abs(bieg) * .12 * h; [x, z] = [x * Math.cos(g) + z * Math.sin(g) + ax, z * Math.cos(g) - x * Math.sin(g)]; [y, z] = [y * Math.cos(nick) + z * Math.sin(nick), z * Math.cos(nick) - y * Math.sin(nick)];
    const n = 1 / (1 - z * NAH); x *= n; y = (y + 130) * n - 130; return [a * x + c * y + e, b * x + d * y + f];
  }
  /** Ein Ort in irgendeiner Haltung, auch wenn sie gerade nicht zu sehen ist. */
  in(p: Blattpose, n: string, sonst: P2): P2 { const alt = this.jetzt; this.jetzt = p; const o = this.ort(n, sonst); this.jetzt = alt; return o; }
  /** Augen der gezeigten Haltung, leer bei geschlossenen. */
  augen(): P2[] { return this.B.posen[this.jetzt.b]!.auge.map(v => this.hin(this.amGlied(v))); }
}
