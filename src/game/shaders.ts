/** GLSL. Die Formeln stammen aus dem abgenommenen Look-Clip (schwarzer Stich, Farbe kommt nur mit dem Licht). */
import { SPUR } from './arena.ts';
import { TIEFE } from './luft.ts';
import { SCHLAG } from './impact.ts';
import { FORMLICHT } from './heldlicht.ts';
import { SCHATTEN, SCHATTENWERTE } from './schatten.ts';
export const MAX_LIGHTS = 14, MAX_SHADOWS = 10;
const HEAD = `#version 300 es
precision highp float; precision highp int;
#define sst(a,b,x) smoothstep(a,b,x)
const vec3 NACHT=vec3(.006,.006,.010); const vec3 WELT=vec3(.80,.82,.88); const vec3 PAPER=vec3(.93,.89,.80);
`;
const LIGHTS = `
uniform int uNL; uniform vec4 uL[${MAX_LIGHTS}]; uniform vec3 uLC[${MAX_LIGHTS}];
vec3 lit0(vec2 p){ vec3 o=vec3(0.); for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-p; float r=sqrt(d.x*d.x+d.y*d.y*1.7); o+=pow(clamp(1.-r/uL[i].z,0.,1.),1.7)*uL[i].w*uLC[i]; } return o; }
vec3 lit(vec3 n, vec2 p){ vec3 o=vec3(0.); for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-p; float r=sqrt(d.x*d.x+d.y*d.y*1.7); float k=pow(clamp(1.-r/uL[i].z,0.,1.),1.7);
  float nl=(n.x*d.x-n.y*d.y+n.z*110.)/sqrt(dot(d,d)+12100.); o+=k*(sst(.18,.34,nl)*.8+clamp(nl,0.,1.)*.35)*uL[i].w*uLC[i]; } return o; }
`;
export const VS_FULL = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/** Licht klein vorgerechnet: Lauf 0 Farbe, Lauf 1 Richtung. Boden und Kulissen lesen nur noch diese zwei Bilder. */
export const FS_LICHT = `${HEAD}
in vec2 v; out vec4 o; uniform int uMode; uniform float uLH[${MAX_LIGHTS}]; ${LIGHTS}
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); if(uMode==0){ o=vec4(lit0(p)*.25,1.); return; }
  if(uMode==2){ vec3 q=vec3(0.); for(int i=0;i<uNL;i++){ float R=uL[i].z, y=p.y-uL[i].y-uLH[i]*.6, b=R*.085+16.+max(y,0.)*.10, x=(p.x-uL[i].x)/b; q+=uLC[i]*uL[i].w*exp(-x*x)*(y>0.?exp(-y/(R*.34)):exp(-y*y/900.))*min(1.,520./R); } o=vec4(q*.25,1.); return; } // Spiegelung auf nassem Boden: ein Streifen unter jedem Licht
  vec3 s=vec3(0.); float w=.02; for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-p; float r=sqrt(d.x*d.x+d.y*d.y*1.7), k=pow(clamp(1.-r/uL[i].z,0.,1.),1.7)*uL[i].w; s+=k*vec3(d.x,-d.y,110.)/sqrt(dot(d,d)+12100.); w+=k; } o=vec4(s/w*.5+.5,1.); }`;
const LESEN = `uniform sampler2D uLa,uLb;
vec3 hell(vec2 p){ vec3 L=texture(uLa,vec2(p.x/1920.,1.-p.y/1080.)).rgb*4.; return L/(1.+.38*max(L.r,max(L.g,L.b))); } // starkes Licht wird weich, statt in grellem Orange auszubrennen
float seite(vec3 n,vec2 p){ vec3 d=texture(uLb,vec2(p.x/1920.,1.-p.y/1080.)).rgb*2.-1.; float nl=dot(n,d); return sst(-.25,.75,nl)*.85+clamp(nl,0.,1.)*.35; }
`;
export const FS_WORLD = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uC,uT_,uL_,uX,uY,uN,uG,uSp; uniform float uT,uDim,uNb; uniform vec3 uTint; ${LESEN}${SPUR}
uniform int uNS; uniform vec4 uS[${MAX_SHADOWS}];
vec3 sp(vec2 p){ return texture(uSp,vec2(p.x/1920.,1.-p.y/1080.)).rgb*4.; }
void main(){ vec2 uv=vec2(v.x,1.-v.y), p=uv*vec2(1920.,1080.); vec3 n1=texture(uN,p/1024.).rgb, rgb=texture(uC,uv).rgb, L=hell(p-vec2(0.,30.)); float l_=texture(uL_,uv).r/.8, wa=sst(1.08,1.2,l_), sh=min(l_,1.), G=texture(uG,uv).r;
  vec3 n=vec3(texture(uX,uv).r*2.-1.,texture(uY,uv).r*2.-1.,0.); n.xy*=1.25; n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); vec3 leer=vec3(0.); spur(p,n1,rgb,leer,leer,n,G);
  float LQ=max(L.r,max(L.g,L.b)), T=texture(uT_,uv).r/.8, nah=sst(1.25,.35,length((p-vec2(960.,600.))/vec2(1150.,520.)));
  // Schatten und Blut: ein starkes Licht wirft den Schatten von sich weg, sonst faellt er wie der vom Mond nach rechts
  float sm=0.; for(int i=0;i<uNS;i++){ vec2 d=p-uS[i].xy, f=vec2(uS[i].x/1920.,1.-(uS[i].y-40.)/1080.); float R=uS[i].z, l1=length(d/vec2(R,R*.4)); if(abs(d.x)>R*3.6||abs(d.y)>R*2.6) continue;
    vec3 a=texture(uLa,f).rgb*4., b=texture(uLb,f).rgb*2.-1.; float w=sst(.55,1.5,max(a.r,max(a.g,a.b))); vec2 e=vec2(-b.x,b.y*.6+.02), ax=mix(vec2(1.,.16),e/max(length(e),.05),w); ax/=max(length(ax),.05);
    float len=R*mix(${SCHATTENWERTE.wurf.toFixed(2)},2.3,w), u=dot(d,ax), l=clamp(u/len,0.,1.), q=length(d-ax*l*len)/(R*(.34+.26*l)); sm=max(sm,max(1.-sst(.5,1.15,l1),(1.-sst(.45-.35*l,1.15,q))*(.9-.6*l))*uS[i].w); }
  // Dunkel: der echte Boden liegt fast schwarz, nur ein Hauch der gestochenen Linien. Hell: Foto mit Relief.
  float tn=sh*(.30+.12*n1.r)*nah, w=sst(-.10,.10,tn-T)*sst(.02,.10,tn); float fl=sst(.50,.70,texture(uN,vec2(p.x*.20,p.y*.46+300.)/1024.).r); vec3 ink=NACHT+WELT*w*(.012+.05*fl)*(1.-.5*exp(-pow(length((p-vec2(1080.,630.))/vec2(760.,230.)),4.)))*(.35+.65*sst(.45,.8,sh))*(1.-.45*uDim)*(1.-.8*sm);
  vec3 dl=texture(uLb,vec2(p.x/1920.,1.-p.y/1080.)).rgb*2.-1.; dl.z*=.55; dl=normalize(dl+vec3(0.,0.,.001)); float nl=dot(n,dl), s=mix(clamp(nl,0.,1.),.55+.30*(n.y-n.x),nass); vec3 al=rgb*rgb*2.2+rgb*.55; // Streiflicht: Steine und Blaetter werfen feine Kanten
  vec3 li=al*uTint*zahm(L*(.35+1.5*s*s+.5*s)+LQ*.05)*mix(1.,.75,G)*mix(.20,1.45,sst(.22,1.15,LQ)); vec3 c=ink*(1.-sst(.05,.8,LQ)*.9)+li*(1.-.72*sm);
  // Naesse: spiegelt jedes Licht als langen, vom Relief gebrochenen Streifen
  vec3 M=zahm(sp(p+n.xy*vec2(150.,-70.))*.62+sp(p+vec2(n1.g-.5,0.)*90.)*.38); float gl=pow(clamp(dot(n,normalize(dl+vec3(0.,.25,1.))),0.,1.),22.); c+=(M*(.10+.90*sst(.55,1.,n.z+n.y*.5))*.62+L*gl*.55*(1.-.8*nass))*G*G*(1.-wa)*(1.-.6*sm);
  // Wasser: schwarz, spiegelt Licht in ziehenden Streifen
  if(wa>0.){ float r1=texture(uN,vec2(p.x*.9+uT*9.,p.y*3.4)/1024.).r, r2=texture(uN,vec2(p.x*.7-uT*7.,p.y*4.6+200.)/1024.).g; float gz=sst(.60,.66,r1*.55+r2*.55); vec3 W=hell(p-vec2((r1-.5)*70.,30.))*.35+sp(p+vec2((r1-.5)*150.,(r2-.5)*40.)); c=mix(c,vec3(.003,.006,.010)+WELT*gz*.05*(1.-.4*uDim)+W*(.34+.75*gz)*vec3(.8,.95,1.),wa); }
  c+=glut; c*=1.-.45*sm; float g=texture(uN,vec2(p.x*.42+uT*12.,p.y*1.1+uT*2.)/1024.).g; c+=(vec3(.010,.014,.022)+L*.055)*sst(.45,.9,g)*(1.-.4*uDim)*uNb;
  o=vec4(c,0.); }`;

/** Fotorealistischer Kampfplatz: gerenderte Kulisse in Lichtlagen (tools/art/platz). Grundlicht und eigene Lampen des Orts stehen fest, sechs weiße Lichter mit echten Schatten (uP, uQ) folgen den Effekten, uH ist das Wetterleuchten von hinten. */
export const FS_PLATZ = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uC,uM,uF,uH,uP,uQ,uNo,uW,uN,uSp,uLw,uLa,uLb; uniform float uT,uDim,uWind,uRegen,uSchnee; uniform vec3 uTint,uWet,uE[6]; uniform vec4 uSt[3]; ${SPUR}
uniform int uNS; uniform vec4 uS[${MAX_SHADOWS}];
vec3 sp(vec2 p){ return texture(uSp,vec2(p.x/1920.,1.-p.y/1080.)).rgb*4.; }
// Ein Schattenlicht wird zur Seite hin schwächer, damit der Rest des Platzes dunkel bleibt
uniform float uLx[6];
float ort(float x,int i){ float d=(x-uLx[i])/540.; return .16+1.06*exp(-d*d); }
uniform float uWarm; uniform vec4 uWut; uniform vec3 uMo,uDunst,uStrahl; uniform vec4 uLuft,uStr,uFe[5]; uniform vec3 uFd[5];
// Regentropfen in Pfützen: Ringe, die aufgehen und verlaufen. xy Neigung, z Helligkeit
vec3 ringe(vec2 p,float s,float t){ vec2 g=p/vec2(s,s*.55), z=floor(g), f=fract(g)-.5; float h=fract(sin(dot(z,vec2(127.1,311.7)))*43758.5), h2=fract(h*57.3), u=fract(t*(.7+.5*h2)+h), n=floor(t*(.7+.5*h2)+h); vec2 m=(vec2(fract(h*13.7+n*.37),fract(h*71.3+n*.61))-.5)*.5, d=f-m; float r=length(d), w=sin((r-u*.42)*60.)*exp(-pow((r-u*.42)*17.,2.))*(1.-u)*(1.-u); return vec3(d/max(r,.01)*w,max(w,0.)); }
// Bühne: Hinter Held und Boss tritt die Welt zurück (dunkler, ohne Dunst), damit ihr eigenes Leuchten trägt. xy Mitte, zw Ausdehnung; uBf ihre Farbe, die auf dem Boden um ihre Füße liegt, uBy ihr Fußpunkt.
uniform vec4 uBu[2]; uniform vec3 uBf[2]; uniform vec2 uBy[2];
float buehne(vec2 p){ float g=0.; for(int i=0;i<2;i++){ if(uBy[i].x<=0.) continue; vec2 d=(p-uBu[i].xy)/uBu[i].zw; g=max(g,exp(-dot(d,d)*dot(d,d))*uBy[i].x); } return g; }
// Luft zwischen den Dingen: fünf Schichten Dunst hintereinander, jede verdeckt nur, was weiter weg steht. Mondstrahlen, Lampen und jeder Effekt leuchten darin.
vec3 luft(vec3 c,vec2 p,vec2 uv,vec3 L,float bg){ float Y=-14.-22.*log(max(1.-texture(uW,vec2(clamp(uv.x,.001,.999),clamp(uv.y,.001,.998)*.72727)).r,.02)); if(Y<-3.) return c;
  vec3 e=vec3(0.); for(int i=0;i<6;i++) e+=uE[i]*ort(p.x,i); vec3 la=texture(uLa,vec2(p.x/1920.,1.-p.y/1080.)).rgb*4.; la/=1.+.5*max(la.r,max(la.g,la.b)); e=zahm(e*.034+uWet*.075+L*.09)+la*.028;
  float still=(1.-.55*uDim)*(1.-.80*bg), st=0.; if(uStr.w>0.){ float s=p.x-(540.-p.y)*uStr.x, q=(s-uStr.y)/uStr.z; st=sst(.40,.66,texture(uN,vec2(s*.42+uT*1.6*step(.01,uLuft.z),37.)/1024.).g*.62+texture(uN,vec2(s*1.3-uT*2.6*step(.01,uLuft.z),91.)/1024.).r*.42)*exp(-q*q)*sst(1000.,330.,p.y); }
  for(int i=4;i>=0;i--){ float k=float(i), y=2.6+k*2.6+k*k*.55, z=1.3+((540.-p.y)/69.-y*.5446)/.8387, vi=sst(0.,1.8,Y-y); if(vi<=0.) continue;
    float r=texture(uN,vec2(p.x*.42+y*131.+uT*uLuft.z*(1.4-.2*k),z*46.+y*57.)/1024.).g, f=texture(uN,vec2(p.x*1.15-y*71.+uT*uLuft.z*2.1,z*120.+uT*uLuft.z*.3)/1024.).r;
    float d=vi*exp(-max(z,0.)/uLuft.y)*sst(.16,.80,r*.72+f*.34)*uLuft.x; c=c*(1.-d*.55)+(uDunst*still+uStrahl*st*still*(.6+.8*f)+e)*d; }
  c+=uStrahl*st*still*.16*sst(-1.,4.,Y);
  for(int i=0;i<5;i++){ if(uFd[i].x<=0.) break; vec4 F=uFe[i]; float q=(p.y-F.y)/(F.w-F.y), x=(p.x-mix(F.x,F.z,q))/uFd[i].x; if(abs(x)>1.6||q<-.3||q>1.15) continue;
    float s=texture(uN,vec2((p.x-mix(F.x,F.z,q))*1.7+float(i)*211.,q*22.+uT*uLuft.z*.5)/1024.).g; c+=uStrahl*still*sst(1.25,.55,abs(x))*sst(-.25,.12,q)*sst(1.12,.55,q)*(.45+.9*s)*(.55-.2*q)*sst(-1.,1.,Y-mix(uFd[i].y,uFd[i].z,clamp(q,0.,1.))+1.); }
  return c; }
// Regen: feine Fäden in einer Tiefe, sichtbar fast nur, wo Licht sie trifft
float faden(vec2 p,float w,float len,float v,float s){ p.x+=p.y*.09; float c=floor(p.x/w), h=fract(sin(c*127.1+s)*43758.55), g=fract(h*91.7), y=fract((p.y-uT*v*(.85+.3*g))/(len*7.)+h*13.)*7.; return y>1.?0.:sin(y*3.14)*(1.-sst(.35,1.15,abs((fract(p.x/w)-.5-(g-.5)*.7)*w)))*step(.3,h); }
// Schnee: Flocken in einer Tiefe, sinken langsam und schaukeln. Auch sie sieht man fast nur im Licht
float flocke(vec2 p,float w,float v,float g,float s){ p.x+=uT*w*.16+sin(p.y*.006+uT*.45+s)*w*.30; float c=floor(p.x/w); p.y-=uT*v*(.8+.4*fract(sin(c*91.3+s)*4375.5)); vec2 z=vec2(c,floor(p.y/w)), f=vec2(p.x,p.y)/w-z-.5; float h=fract(sin(dot(z,vec2(127.1,311.7))+s)*43758.5), k=fract(h*57.3); f+=.62*(vec2(k,fract(h*91.7))-.5); return step(.42,h)*(.35+.65*k)*(1.-sst(g*.25,g,length(f)*w)); }
// Tiefe: Fährt die Kamera, bleibt zurück, was weiter hinten steht. uPar: Mitte und Größe der Kamera, uPar2: ihr Versatz und wie stark der Ort sich staffelt
uniform vec4 uPar; uniform vec3 uPar2;
float fern(vec2 P){ float Y=-14.-22.*log(max(1.-texture(uW,vec2(clamp(P.x/1920.,.001,.999),clamp(P.y/1080.,.001,.998)*.72727)).r,.02)); return 1./(1.+max(0.,Y-${TIEFE.ab.toFixed(2)})/${TIEFE.weit.toFixed(2)}*uPar2.z); }
vec2 hinten(vec2 p,float f){ return uPar.xy+((p-uPar.xy)*uPar.z+uPar2.xy*(1.-f))/(1.+(uPar.z-1.)*f); }
vec2 staffel(vec2 p){ float f=1.; vec2 P=p; for(int i=0;i<9;i++){ P=hinten(p,f); float g=fern(P); if(g>=f-.02) break; f=max(f-.1,g); } f=max(f,fern(P)); return hinten(p,f); }
void main(){ vec2 uv=vec2(v.x,1.-v.y), p=uv*vec2(1920.,1080.); if(uPar2.z>0.&&p.y<620.) uv=staffel(p)/vec2(1920.,1080.); vec2 pw=uv*vec2(1920.,1080.); vec3 n1=texture(uN,p/1024.).rgb;
  // Laub, Gras und Zweige gehen im Wind, Druckwellen biegen sie weg
  float wi=texture(uW,vec2(clamp(uv.x,.002,.998)*.375,(720.+clamp(uv.y,.004,.996)*270.)/990.)).r*uWind; if(wi>.02){ vec2 q=vec2(sin(uT*1.1+p.x*.011+p.y*.017)+.5*sin(uT*2.7+p.x*.035),.35*sin(uT*1.7+p.x*.02))*1.9; for(int i=0;i<3;i++){ if(uSt[i].w<=0.) continue; vec2 d=p-uSt[i].xy; float l=length(d)+1., f=l-uSt[i].z*1150.; q+=d/l*uSt[i].w*13.*exp(-f*f/26000.)*exp(-uSt[i].z*2.2); } uv-=q*wi/vec2(1920.,1080.); }
  vec3 al=texture(uC,uv).rgb, m=texture(uM,uv).rgb, fe=texture(uF,uv).rgb, h=texture(uH,uv).rgb, no=texture(uNo,uv).rgb, a=texture(uP,uv).rgb, b=texture(uQ,uv).rgb; al*=al; m*=m*.5; fe*=fe*2.; h*=h*2.; a*=a*4.; b*=b*4.;
  vec3 n=vec3(no.xy*2.-1.,0.); n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); float G=no.z; vec3 m0=m; spur(p,n1,al,m,fe,n,G); m-=max(m-m0,0.)*(1.-2.4/max(uMo.g,2.4)); // Blut, Gift, Ruß und Glut des Kampfs; ihr eigener Glanz wächst nicht mit dem Mondlicht
  float ring=0.; if(uRegen>0.&&G>.45){ vec3 w=(ringe(p,74.,uT)+ringe(p+37.,51.,uT*1.13+.4))*sst(.45,.8,G)*uRegen; n.xy+=w.xy*.55; ring=w.z; }
  float sm=0.; for(int i=0;i<uNS;i++){ vec2 d=p-uS[i].xy, f=vec2(uS[i].x/1920.,1.-(uS[i].y-40.)/1080.); float R=uS[i].z, l1=length(d/vec2(R,R*.4)); if(abs(d.x)>R*3.6||abs(d.y)>R*2.6) continue;
    vec3 A=texture(uLa,f).rgb*4., B=texture(uLb,f).rgb*2.-1.; float w=sst(.55,1.5,max(A.r,max(A.g,A.b))); vec2 e=vec2(-B.x,B.y*.6+.02), ax=mix(vec2(1.,.16),e/max(length(e),.05),w); ax/=max(length(ax),.05);
    float len=R*mix(${SCHATTENWERTE.wurf.toFixed(2)},2.3,w), u=dot(d,ax), l=clamp(u/len,0.,1.), q=length(d-ax*l*len)/(R*(.34+.26*l)); sm=max(sm,max(1.-sst(.5,1.15,l1),(1.-sst(.45-.35*l,1.15,q))*(.9-.6*l))*uS[i].w); }
  vec3 L=texture(uLw,vec2(p.x/1920.,1.-(p.y-20.)/1080.)).rgb*4.; L/=1.+.30*max(L.r,max(L.g,L.b));
  vec3 dl=texture(uLb,vec2(p.x/1920.,1.-p.y/1080.)).rgb*2.-1.; dl.z*=.6; dl=normalize(dl+vec3(0.,0.,.001)); float s=mix(clamp(dot(n,dl),0.,1.),.55+.30*(n.y-n.x),nass);
  vec3 weit=uE[0]*a.r*ort(p.x,0)+uE[1]*a.g*ort(p.x,1)+uE[2]*a.b*ort(p.x,2)+uE[3]*b.r*ort(p.x,3)+uE[4]*b.g*ort(p.x,4)+uE[5]*b.b*ort(p.x,5);
  float fl=1.+.11*sin(uT*17.+p.x*.004)+.07*sin(uT*29.+1.+p.x*.009);
  float wo=uLuft.z>0.?.42+1.15*sst(.30,.68,texture(uN,(p*vec2(.20,.36)+uT*vec2(3.2,1.1))/1024.).g):1.; // Wolken ziehen vor dem Mond vorbei
  if(uWut.a>0.){ vec3 w=uWut.rgb/max(max(uWut.r,uWut.g),max(uWut.b,.01)); float wk=uWut.a*sst(150.,520.,length((p-vec2(256.,497.))*vec2(1.,1.5))); fe=mix(fe,dot(fe,vec3(.45,.4,.15))*(w*1.9+.06),wk); m=mix(m,m*(w*1.7+.15),wk*.8); } // Wut des Bosses färbt das stehende Licht, nur rund ums Lagerfeuer bleibt es warm
  float bg=buehne(p); vec3 c=m*uTint*.46*uMo*wo*(1.-.45*uDim)*(1.-.5*sm)*(1.-.62*bg)+fe*.55*uWarm*(1.-.45*bg)*fl*(1.-.35*uDim)*(1.-.55*sm)+(al+.004)*uTint*zahm(weit*1.25+L*(.20+1.2*s*s+.45*s))*(1.-.70*sm)+h*zahm(uWet)*1.1*(1.-.4*sm);
  if(G>.03) c+=zahm(sp(p+n.xy*vec2(130.,-60.))*.6+sp(p+vec2(n1.g-.5,0.)*70.)*.4)*G*G*.42*(1.-.6*sm); // Nässe und Politur spiegeln jeden Effekt als Streifen
  c+=uDunst*sst(.62,1.,G)*(.10+.50*wo)*(1.-.55*uDim)*(1.-.6*sm)*(1.+3.*ring)+uDunst*nass*haut*.05*(1.-.5*uDim); // in Pfützen steht der helle Dunst des Himmels, Lachen glänzen ruhig mit
  c+=glut; for(int i=0;i<2;i++){ vec2 d=(p-vec2(uBu[i].x,uBy[i].y))/vec2(uBu[i].z*1.35,uBu[i].z*.46); float f=exp(-dot(d,d)); c+=uBf[i]*f*((al+.006)*(.55+.45*n1.g)+G*G*.10*exp(-d.x*d.x*3.)); } c=luft(c,pw,uv,L,bg); if(uRegen>0.) c+=(faden(p,9.,34.,1250.,1.)*.5+faden(p,15.,52.,1700.,7.)*.8+faden(p,31.,84.,2300.,3.))*uRegen*(vec3(.010,.013,.018)+weit*.16+uWet*.22+L*.05); if(uSchnee>0.) c+=(flocke(p,38.,46.,1.7,1.)*.55+flocke(p,74.,78.,2.7,5.)*.8+flocke(p,170.,140.,5.5,9.)*.75)*uSchnee*(vec3(.075,.095,.125)*(1.-.5*uDim)+weit*.30+uWet*.40+L*.30);
  c/=1.+.45*max(c.r,max(c.g,c.b)); c=pow(max(c,0.),vec3(.4545)); c=mix(c,c*c*(3.-2.*c),.35); o=vec4(c*sst(0.,.10,max(c.r,max(c.g,c.b)))+(n1.b-.5)*.006,0.); }`; // gerechnet wird in echtem Licht, erst hier in Bildwerten
/** Kulissen: je Ding ein Streifen aus sechs Feldern, der sich im Wind biegt. */
export const VS_KUL = `#version 300 es
layout(location=0) in vec2 aPos; layout(location=1) in vec4 aAt; layout(location=2) in vec2 aAnk; layout(location=3) in vec2 aScl; layout(location=4) in vec3 aW;
uniform vec2 uAtlas; uniform float uT; uniform vec4 uSt[3]; out vec2 v,vP; flat out float vF,vD;
void main(){ vec2 c=vec2(gl_VertexID&1,float(gl_VertexID>>1)/6.); vec2 q=(c*aAt.zw-aAnk)*aScl; float h=pow(max(0.,-q.y)/170.,1.5), ph=aPos.x*.0045-uT;
  float wi=.55*sin(ph*.9+aPos.y*.01)+.30*sin(ph*2.3+aPos.x)+.65*pow(max(0.,sin(aPos.x*.0021-uT*.42)),4.)*(1.+.5*sin(uT*5.+aPos.x)); float dx=aW.x*h*wi;
  for(int i=0;i<3;i++) if(uSt[i].w>0.){ vec2 d=aPos-uSt[i].xy; d.y*=1.8; float r=length(d), a=uSt[i].z-r/2400.; if(a>0.) dx+=sign(d.x+.1)*aW.x*h*uSt[i].w*3.2*exp(-r/420.)*exp(-a*3.2)*cos(a*13.); }
  float s=sin(aW.y),k=cos(aW.y); q=vec2(q.x*k-q.y*s+dx,q.x*s+q.y*k+abs(dx)*.12); vP=aPos+q; v=(aAt.xy+c*aAt.zw)/uAtlas; vF=sign(aScl.x); vD=aW.z; gl_Position=vec4(vP/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
export const FS_KUL = `${HEAD}
in vec2 v,vP; flat in float vF,vD; out vec4 o; uniform sampler2D uC,uS,uT_,uL_,uX,uY; uniform float uDim; uniform vec3 uTint; ${LESEN}
void main(){ float S=texture(uS,v).r; if(S<.02) discard; float a=clamp(S*2.-1.,0.,1.), ol=clamp(S*2.,0.,1.), l_=texture(uL_,v).r/.8, gl=sst(1.10,1.20,l_)*a, sh=min(l_,1.); vec3 rgb=texture(uC,v).rgb, L=hell(vP);
  vec3 n=vec3((texture(uX,v).r*2.-1.)*vF,texture(uY,v).r*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); float T=texture(uT_,v).r/.8, LQ=max(L.r,max(L.g,L.b)), s=seite(n,vP);
  float tn=sh*(.52+.45*dot(rgb,vec3(.33)))*vD, w=sst(-.12,.12,tn+LQ*.4*s-T)*sst(.03,.12,tn+LQ); vec3 ink=NACHT*.6+WELT*w*.17*vD*(1.-.45*uDim)*a; float k=sst(.03,.70,LQ);
  vec3 c=ink*(1.-k*.85)+rgb*uTint*(L*(.18+1.45*s*s+.25*s)+LQ*.03)*(.40+.80*sh)*(.50+.68*w)*a*k; c=mix(c,rgb,gl); o=vec4(c*ol,ol); }`;
/** Krähen in den echten Orten: Das Bild trägt drei Lichter (R von links, G von rechts, B von hinten oben), das Spiel färbt und mischt sie. */
export const FS_VOGEL = `${HEAD}
in vec2 v,vP; flat in float vF,vD; out vec4 o; uniform sampler2D uC; uniform float uDim; uniform vec3 uTint; ${LESEN}
void main(){ vec4 t=texture(uC,v); if(t.a<.02) discard; vec3 k=t.rgb*t.rgb, L=hell(vP); if(vF<0.) k.rg=k.gr; float r=clamp(-seite(vec3(-1.,0.,0.),vP)+seite(vec3(1.,0.,0.),vP),-1.,1.);
  vec3 c=vec3(.30,.38,.55)*uTint*(k.b*.030+(k.r+k.g)*.003)*(1.-.45*uDim)+L*(mix(k.r,k.g,.5+.5*r)*.22+k.b*.06+.002); c/=1.+.6*max(c.r,max(c.g,c.b)); o=vec4(pow(c,vec3(.4545))*t.a,t.a); }`;
/** Nebelband zwischen den Reihen. */
export const FS_NEBEL = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uN; uniform float uT,uDim; uniform vec4 uB; uniform vec3 uMond; ${LESEN}
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); float h=(p.y-uB.x)/(uB.y-uB.x); if(h<0.||h>1.) discard; float a=texture(uN,vec2(p.x*.33+uT*uB.z,p.y*1.15+uB.x)/1024.).g, b=texture(uN,vec2(p.x*.8-uT*uB.z*.6,p.y*2.1+uT*3.+uB.y)/1024.).r;
  float d=sst(.34,.86,a*.68+b*.36)*sst(0.,.45,h)*sst(1.,.55,h)*uB.w; vec3 L=hell(p), m=vec3(0.);
  if(uB.z>0.){ // hinten: Mondlicht im Dunst, davor stehen die Gegner als klare Umrisse
    vec2 q=(p-vec2(1420.,330.))/vec2(760.,300.); float s=p.x+p.y*.62, st=texture(uN,vec2(s*.55+uT*3.,40.)/1024.).g*.7+texture(uN,vec2(s*1.5-uT*5.,90.)/1024.).r*.4; m=uMond*(exp(-dot(q,q))*(.45+.55*b)*.75+sst(.46,.74,st)*exp(-pow((s-1660.)/430.,2.))*.55)*sst(0.,.25,h)*sst(1.,.35,h)*(1.-.65*uDim); }
  float fs=sst(.25,.8,texture(uN,vec2(p.x*1.9+uT*uB.z*.4,p.y*3.6-uT*5.)/1024.).g*.6+b*.5); o=vec4((vec3(.018,.024,.038)*(1.-.5*uDim)+L*(.09+.24*fs))*d+m,d*.62); }`;

/** Figuren: Mitte = Fußpunkt, Drehung, Stauchung, Spiegelung. */
export const VS_SPR = `#version 300 es
uniform vec2 uPos,uAnk,uSize,uAt,uAtlas,uScl; uniform float uRot,uFlip; out vec2 v,vP; out vec2 vL;
void main(){ vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); vec2 q=(c*uSize-uAnk)*uScl; q.x*=uFlip; float s=sin(uRot),k=cos(uRot); q=vec2(q.x*k-q.y*s,q.x*s+q.y*k);
  vP=uPos+q; vL=c*uSize; v=(uAt+c*uSize)/uAtlas; gl_Position=vec4(vP/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
/** Gegner und Truppen: S Umriss, T Schwelle der Gravurlinien, L gebackenes Licht, X/Y Richtung der Flaeche. Dunkel bleibt es Stich, Licht bringt Farbe. */
export const FS_FIG = `${HEAD}
in vec2 v,vP,vL; out vec4 o; uniform sampler2D uC,uS,uT,uL_,uX,uY,uR; ${LIGHTS}${SCHATTEN}
uniform float uDim,uHi,uWh,uDie,uAl,uFlip,uLeft; uniform vec4 uTintC; uniform vec3 uRim; uniform int uMode; uniform vec2 uSize;
void main(){ float S=texture(uS,v).r, a=clamp(S*2.-1.,0.,1.), ol=clamp(S*2.,0.,1.); if(ol<.01) discard; vec3 rgb=texture(uC,v).rgb; float l_=texture(uL_,v).r/.8, gl=sst(1.10,1.20,l_)*a, sh=min(l_,1.);
  float nz=0.,k_=1.,ed=0.; if(uDie>0.){ nz=texture(uR,vP*2.2/1024.).r*.8+.2*vL.y/uSize.y; k_=sst(uDie*1.15-.02,uDie*1.15+.01,nz); ed=exp(-pow((nz-uDie*1.15-.02)/.035,2.))*ol; }
  if(uMode==1){ vec3 g=ed*vec3(1.,.42,.10)*2.4+gl*rgb*rgb*.7*uAl*(1.-.4*uDim)*step(uDie,0.); g+=clamp(ol-a,0.,1.)*uHi*uRim*(1.-uWh); o=vec4(g*k_,1.); return; }
  vec3 n=vec3((texture(uX,v).r*2.-1.)*uFlip,texture(uY,v).r*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
  float q=1.-.55*uDim*(1.-uHi), lum=dot(rgb,vec3(.3,.55,.15)); vec3 L=lit(n,vP); float LQ=clamp(max(L.r,max(L.g,L.b)),0.,2.), tn=sh*(.66+.52*lum);
  float T=texture(uT,v).r/.8, w=sst(-.13,.13,tn+LQ*.42*(.4+.6*sh)-T)*sst(.04,.14,tn+LQ), k=sst(.06,.62,LQ);
  vec2 px=1.2/vec2(textureSize(uS,0)); float rim=clamp(ol*4.-clamp(texture(uS,v+vec2(px.x,0.)).r*2.,0.,1.)-clamp(texture(uS,v-vec2(px.x,0.)).r*2.,0.,1.)-clamp(texture(uS,v+vec2(0.,px.y)).r*2.,0.,1.)-clamp(texture(uS,v-vec2(0.,px.y)).r*2.,0.,1.),0.,1.);
  vec3 ik=NACHT+PAPER*w*(.36+.44*clamp(tn,0.,1.))*q*a+rim*S_RAND*(1.-.5*uDim); float nahL=.38+.62*sst(.08,.75,LQ); ik*=nahL; // ohne Licht verschwinden Figuren fast im Dunkeln
  vec3 c=rgb*((uLeft>.5?vec3(.40,.36,.42):vec3(.34,.38,.52))*sh+L*1.45*(.35+.65*sh))*(.42+.72*w)*a+L*pow(sh,3.)*.10*a+rim*.22*PAPER*nahL; c*=.55+.45*nahL; c=ik*(1.-k*.92)+clamp(c,0.,1.)*k;
  c=schattenT(c,hellAusForm(n)*.80+.10*clamp(lum*1.2,0.,1.)+.16*min(LQ,1.6),T); // dieselbe Schattenseite wie beim Helden
  c=mix(c,rgb,gl); c=mix(c,vec3(1.,.97,.9),uWh); c=mix(c,c*.35+uTintC.rgb*.7*(.4+w),uTintC.a); c*=1.-.6*uDie;
  float A=ol*k_*uAl; o=vec4(c*A,A); }`;
/** Fotorealistische Gegner (`gegnerbild.ts`): zwei Bilder, dazwischen wandert jeder Punkt seinen Weg. C Farbe in vollem Licht, L Anteile des Lichts von links, rechts und des eigenen Leuchtens, der Rest kommt von hinten. */
export const VS_GEG = `#version 300 es
uniform vec2 uPos,uScl; uniform vec4 uKa; uniform float uRot,uFlip; out vec2 vK,vP;
void main(){ vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); vK=mix(uKa.xy,uKa.zw,c); vec2 q=vK*uScl; q.x*=uFlip; float s=sin(uRot),k=cos(uRot); q=vec2(q.x*k-q.y*s,q.x*s+q.y*k); vP=uPos+q; gl_Position=vec4(vP/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
export const FS_GEG = `${HEAD}
in vec2 vK,vP; out vec4 o; uniform sampler2D uC,uL_,uV,uR,uUmg; ${LIGHTS}
uniform vec2 uBew,uPos; uniform float uSchu,uGlut,uTinte,uDim,uHi,uWh,uDie,uAl,uFlip,uQ,uVm,uFuss,uNass; uniform vec4 uTintC,uA,uB,uKa; uniform vec2 uAa,uBa,uAtlas; uniform vec3 uRim,uTint,uWet,uMond; uniform int uMode;
vec4 hol(sampler2D t,vec2 k,vec4 f,vec2 an){ vec2 p=k+an; if(p.x<.5||p.y<.5||p.x>f.z-.5||p.y>f.w-.5) return vec4(0.); return texture(t,(f.xy+p)/uAtlas); }
vec2 weg(vec2 k){ vec2 p=clamp(k+uAa,vec2(2.),uA.zw-2.), g=texture(uV,(uA.xy+p)/uAtlas).rg, m=dot(g,g)>0.?g*255./127.5-1.:vec2(0.); m*=-abs(m)*uVm; /* Blender schreibt den Weg vom nächsten Bild zurück, darum das Minus: ohne lief jede Figur zwischen zwei Bildern rückwärts und sprang dann vor */ return m*step(.04,max(abs(m.x),abs(m.y))); }
void main(){ vec2 m=weg(vK); if(uQ>.001) for(int i=0;i<5;i++) m=mix(m,weg(vK-m*uQ),i<3?1.:.5);   // welche Stelle kommt bis jetzt hierher?
  // Offene Blende: Was sich schnell bewegt (Waffe, Beine, der ganze Körper im Sprung), verwischt entlang seines Wegs
  vec2 zug=m*uSchu; zug*=min(1.,20./uFuss/(length(zug)+1e-3)); /* höchstens 20 Spielbildpunkte: Ein Topf, der 200 weit schwingt, zerriss sonst */ zug+=uBew; float weit=length(zug); int n_=weit<1.6?0:weit<14.?2:4; float qb=sst(.62,1.,uQ), a=0., w=0.; vec3 C=vec3(0.), l=vec3(0.); vec2 ka=vK-m*uQ;
  for(int i=-n_;i<=n_;i++){ vec2 k=vK+(n_>0?zug*float(i)/float(2*n_):vec2(0.)), a_=k-m*uQ, b_=k+m*(1.-uQ); vec4 A=hol(uC,a_,uA,uAa), B=hol(uC,b_,uB,uBa); float wa=A.a*(1.-qb), wb=B.a*qb; /* das nächste Bild übernimmt erst, wenn das verschobene fast dort ist, sonst steht die Figur doppelt */
    a+=wa+wb; C+=A.rgb*A.rgb*wa+B.rgb*B.rgb*wb; l+=hol(uL_,a_,uA,uAa).rgb*wa+hol(uL_,b_,uB,uBa).rgb*wb; } w=max(a,.001); C/=w; l/=w; a/=float(2*n_+1); if(n_>0) a=min(1.,a*1.6); /* der Körper bleibt fest, nur sein Rand verwischt, sonst scheint der Boden durch */ if(a<.01) discard; if(uFlip<0.) l.rg=l.gr; if(uMode==2){ if(a*uAl*(1.-uDie)<.5) discard; o=vec4(0.,0.,0.,1.); return; } float hint=clamp(1.-l.r-l.g-l.b,0.,1.);
  float k_=1.-sst(0.,1.,uDie);
  if(uMode==1){ o=vec4(C*l.b*1.6*uGlut*uAl*k_*(1.-uDie)*a,1.); return; }
  vec3 EL=vec3(.0),ER=vec3(0.),EH=vec3(0.);
  for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-vP; float r=sqrt(d.x*d.x+d.y*d.y*1.7), k=pow(clamp(1.-r/uL[i].z,0.,1.),1.5)*uL[i].w, n=sqrt(dot(d,d)+12100.); vec2 e=d/n; float v=110./n*.42; vec3 c=k*uLC[i]; EL+=c*(max(-e.x,0.)+v); ER+=c*(max(e.x,0.)+v); EH+=c*(max(-e.y,0.)*1.1+.45*abs(e.x)); }
  EH+=vec3(.30,.38,.55)*uTint*.16+uMond*7.5+uWet*1.5; EL+=uMond*.16; ER+=uMond*1.05; EL+=vec3(.30,.38,.55)*uTint*.008+uWet*.22; ER+=vec3(.30,.38,.55)*uTint*.022+uWet*.30;
  vec3 c=C*(EL*l.r+ER*l.g+EH*hint)*2.6*(1.-.45*uDim*(1.-uHi))+C*l.b*1.4*uGlut; c*=c/(c+.018)*1.04; c/=1.+.55*max(c.r,max(c.g,c.b));
  // Kante: Mond und Himmel von hinten oben, jedes Licht von seiner Seite. So hebt sich die Figur auch in der Ruhe vom Dunkel ab, und im Einschlag steht ihr Umriss im Licht.
  if(a>.5){ float b_=uFuss>0.?1./uFuss:2.; vec2 fl=vec2(uFlip,1.); float n_=.65+.7*texture(uR,vK*uFuss/260.).r, w1=2.1*b_*n_;
    float eo=(1.-(hol(uC,ka+fl*vec2(-.35,-1.)*w1*.7,uA,uAa).a+hol(uC,ka+fl*vec2(-.25,-1.)*w1*1.9,uA,uAa).a)*.5)*mix(.4,1.,sst(.15,.7,hint)), el=1.-hol(uC,ka+vec2(-1.,-.25)*fl*w1*1.15,uA,uAa).a, er=1.-hol(uC,ka+vec2(1.,-.25)*fl*w1*1.15,uA,uAa).a;
    eo*=exp(-weit*.05); el*=exp(-weit*.05); er*=exp(-weit*.05); vec3 kl=.25+.75*C/(max(C.r,max(C.g,C.b))+.02); float unten=sst(4.,70.,-vK.y*uFuss); // am Boden keine Kante, dort steht er im Schatten
    c+=kl*unten*(1.-.6*uDim*(1.-uHi))*((uMond*2.3+uWet*.8)*(eo+.30*er*sst(.1,.6,hint))+min(EL,vec3(1.6))*el*.26*sst(.1,.6,l.r)+min(ER,vec3(1.6))*er*.26*sst(.1,.6,l.g)); }
  float ti=0.; if(uTinte>0.){ float h_=max(C.r,max(C.g,C.b)), n_=min(C.r,min(C.g,C.b)); ti=1.-sst(.08,.26,(h_-n_)/(h_+.004)); c+=C*uTinte*ti*(.55+.75*min(1.,l.r*.8+l.g*.9+.35*hint))*(1.-.5*uDim*(1.-uHi)); c*=1.-.36*ti; } // Tuschezeichnung am Körper: Das Papier bleibt auch im Dunkeln und dicht am Boden knapp lesbar, fast flach, nur mit einem Hauch Lichtseite, sonst wirkt es aufgeklebt. Man erkennt es daran, dass es keine Farbe hat
  float lum=dot(C,vec3(.3,.55,.15)); if(uNass>0.) c+=uNass*(EH*.55+(EL+ER)*.35)*pow(clamp(lum*1.35,0.,1.),3.)*.5; // nasses Fell, Metall und Tuch glänzt auf, wo es hell ist
  // Ort: Die Figur bekommt das Licht, das von der Welt hinter ihr zurückkommt, ihre Farbe zieht dorthin, um ihren Rand greift die Welt herum, zum Boden hin steht sie in deren Schleier
  { vec3 U=texture(uUmg,vec2(vP.x/1920.,1.-vP.y/1080.)).rgb; U*=U; float lu=dot(U,vec3(.3,.55,.15)); vec3 ut=min(U/(lu+.003),vec3(2.2)); float lc=dot(c,vec3(.3,.55,.15)), rand=0., f_=uFuss>0.?1./uFuss:2.; for(int i=0;i<4;i++){ float w4=1.571*float(i)+.6; rand+=hol(uC,ka+vec2(cos(w4),sin(w4))*5.*f_,uA,uAa).a*.25; } rand=1.-rand;
    c+=C*U*2.; c=mix(c,lc*ut,(.55+.2*ti)*(1.-l.b)); c+=U*rand*1.4; float tief=1.-sst(6.,150.,-vK.y*uFuss), fern=1.-sst(490.,700.,uPos.y); c=mix(c,U,.13+.18*tief+.07*fern); }
  c=mix(c,uTintC.rgb*(dot(c,vec3(.33))*1.5+lum*.10),uTintC.a*.75); c=pow(max(c,0.),vec3(.4545));
  c=max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.02),0.); c=mix(c,c*c*(3.-2.*c),.75);   // kräftiger wie ein Foto: tiefe Schatten, satte eigene Farben
  c*=mix(mix(.5,1.,sst(-4.,60.,-vK.y*uFuss))*mix(.74,1.06,sst(0.,250.,-vK.y*uFuss)),1.,ti*.7);   // am Boden nimmt die Umgebung das Licht weg, sonst schwebt die Figur
  c=mix(c,vec3(1.,.97,.9),uWh*.85);
  float laub=sst(-5.,8.,vK.y*uFuss); if(laub>0.) a*=1.-laub*sst(.50,.62,texture(uR,vP/150.).r*.6+texture(uR,vP/47.).g*.4)*.7; /* Laub und Kies liegen über den Sohlen */ float A_=a*k_*uAl; o=vec4(c*A_,A_); }`;
/** Der Anime-Held: immer in voller Farbe, heller Außenrand, harte Lichtkante zur nächsten Lichtquelle. */
export const FS_HERO = `${HEAD}
in vec2 v,vP,vL; out vec4 o; uniform sampler2D uC; ${LIGHTS}${FORMLICHT}
uniform sampler2D uR; uniform float uFlip,uDim,uHi,uWh,uAl,uGhost,uAura,uStill,uT,uGemalt; uniform mat3 uAuraM; uniform vec4 uTintC; uniform vec3 uRim; uniform int uMode; uniform vec2 uAtlas,uPos;
uniform float uHell; /* wie hell es rund um die Figur ist, 0..1 */ uniform vec4 uKante; uniform vec3 uGlueht; // Zerfall (zerfall.ts): Lage der Kante, ihre Richtung, wie unruhig sie ist (0: aus)
float al(vec2 d){ return textureLod(uC,v+d/uAtlas,0.).a; }
// Weit weg von der Figur gibt es nichts zu rechnen: grobe Stufen des Bilds sagen das mit wenigen Blicken, Reichweite in Punkten der Figur
float grob(vec2 d,float weit){ return textureLod(uC,v+d/uAtlas,max(0.,log2(weit*float(textureSize(uC,0).x)/uAtlas.x))).a; }
bool leer(){ if(grob(vec2(0.),14.)>0.) return false; if(uMode<2) return true; float s=grob(vec2(0.),30.); for(int i=1;i<5;i++){ float h=float(i)*55., b=float(i)*20.; s+=grob(vec2(0.,h),45.)+grob(vec2(b,h),45.)+grob(vec2(-b,h),45.); } return s<=0.; }
// Bosse leuchten deutlich, Gefährten (Aura höchstens .3) bleiben ruhig. Wunsch des Auftraggebers: Held und Boss sofort am Leuchten erkennbar, nie wieder wegnehmen.
#define BOSS sst(.30,.42,uAura)
float rest=1.,nahK=1e3;
void main(){ if(uKante.w>0.){ float n=texture(uR,vP*1.9/1024.).r*.52+texture(uR,vP*5.3/1024.+.31).g*.30+texture(uR,vP*14./1024.+.7).b*.18; nahK=dot(vP,uKante.yz)+(n-.5)*uKante.w*1.9-uKante.x; rest=sst(0.,3.,nahK); if(rest<=0.) discard; }
  vec4 T=textureLod(uC,v,0.); float a=T.a, ol=a; if(a<=0.&&(uGhost>0.||leer())||a>.997&&uMode>0) discard;
  if(a<.997&&uMode<2&&uGhost<=0.) for(int i=0;i<12;i++){ float w=float(i)*.5236; ol=max(ol,al(vec2(cos(w),sin(w))*1.2)); }
  if(uMode==3){ /* Dunkler Grund in der Form der Aura, liegt direkt hinter der Figur: Leuchten wird nur addiert und ginge vor einer hell erleuchteten Welt unter. */ vec2 px=v*uAtlas; float n=texture(uR,vec2(px.x*2.1,px.y*1.1+uT*120.)/1024.).r, m=texture(uR,vec2(px.x*4.7+90.,px.y*2.3+uT*210.)/1024.).g, nz=n*.6+m*.4, e=0., w2=0., auf=0.;
    for(int i=0;i<8;i++){ float w=float(i)*.7854+.2; vec2 d=vec2(cos(w),sin(w)); e+=textureLod(uC,v+d*9./uAtlas,1.5).a; w2+=textureLod(uC,v+d*30./uAtlas,3.5).a; } for(int i=1;i<7;i++){ float k=float(i)/6.; auf+=textureLod(uC,v+vec2((nz-.5)*90.*k,k*(80.+70.*uAura))/uAtlas,2.+2.*k).a*(1.-k*.7); }
    float d=e*.125*.75+w2*.125*.55+sst(.18,.62,auf*.26-nz*.42+.10)*.55; d=clamp(d,0.,1.)*(1.-a)*(.30+.52*uHell)*uAl*rest*sst(0.,60.,nahK); o=vec4((uStill>.5?vec3(.02):uAuraM*vec3(.045,.016,.09))*d,d); return; }
  if(uMode==1){ float g=ol; for(int i=0;i<8;i++){ float w=float(i)*.7854; g=max(g,al(vec2(cos(w),sin(w))*5.)*.6); } vec3 x=clamp(g-a,0.,1.)*uHi*uRim;
    if(uAura>.01){ vec2 px=v*uAtlas; float ub=texture(uR,vec2(px.x*2.1+uT*9.,px.y*1.3+uT*34.)/1024.).r; x+=(uStill>.5?uAura*vec3(.80,.88,1.)*.55:uAuraM*(uAura*vec3(.93,.84,1.)*1.15*(uGemalt>.5?mix(.06+.94*sst(.46,.74,ub),.55+.45*sst(.40,.70,ub),BOSS):.06+.94*sst(.46,.74,ub))))*max(ol-a,0.)*(1.-a); } if(uGemalt>.5) x*=mix(.10,1.05,BOSS); x+=uHell*(uStill>.5?vec3(.80,.88,1.):mix(vec3(1.),uAuraM*vec3(.93,.80,1.),.72))*(max(ol-a,0.)*.95+max(g-a,0.)*.62); /* im Hellen ein geschlossener Rand in der Farbe der Aura */ // nur der glühende Umriss ist scharf, er läuft ungleich stark um die Figur, sonst wirkt sie wie ein Aufkleber
    if(uGemalt<.5&&uAura>.01&&uStill<.5){ vec2 px=v*uAtlas; float ub=texture(uR,vec2(px.x*2.1+uT*9.,px.y*1.3+uT*34.)/1024.).r; x+=uAuraM*(uAura*vec3(.80,.56,1.)*1.5*(.42+.58*sst(.40,.68,ub)))*max(ol-a,0.)*(1.-a); } /* Helden: Rand rundum geschlossen, an ihm erkennt man sie sofort */
    o=vec4(x*uAl*rest*sst(0.,60.,nahK),1.); return; }
  if(uMode==2){ vec3 x=vec3(0.); { // läuft in halber Auflösung. Schimmer: weißglühender Umriss, enger Schein, darüber ziehen Rauchflammen aus dem Umriss nach oben. Liegt immer hinter der Figur.
      vec2 px=v*uAtlas; float s1=0.,s2=0.; for(int i=0;i<10;i++){ float w=float(i)*.6283+.3; vec2 d=vec2(cos(w),sin(w)); s1+=al(d*4.5); s2+=al(d*12.); } s1*=.1; s2*=.1;
      float lang=(90.+110.*uAura)*(uGemalt>.5?.8:1.), d=0., jit=texture(uR,px/171.).b; if(uGemalt<.5){ float zunge=texture(uR,vec2(px.x*8.5+uPos.x*.4+uT*8.,uT*60.+px.y*.8)/1024.).r; lang*=mix(.95,1.7,sst(.36,.64,zunge)); } /* Helden: jede Zunge steigt verschieden hoch */ // tiefer im Bild: steht dort der Körper, steigt von ihm Rauch bis hierher. Nach oben immer weicher abgetastet.
      int sch=uAura<.3?6:12; for(int i=0;i<sch;i++){ /* schwache Auren (Gefährten) mit halb so vielen Schritten */ float k=(float(i)+jit)/float(sch), h=k*k*lang*1.05; float y=px.y+h; float n=texture(uR,vec2(px.x*1.3+uPos.x*.5,y*.8+uT*120.)/1024.).r-.5, m=texture(uR,vec2(px.x*3.4+300.,y*1.9+uT*230.)/1024.).g-.5; d+=textureLod(uC,v+vec2((n*110.+m*44.)*k,h)/uAtlas,1.5+3.*k).a*(1.-k); }
      d=clamp(d*12./float(sch)/5.2,0.,1.); float n1=texture(uR,vec2(px.x*2.3+uT*8.,px.y*.95+uT*165.)/1024.).r, n2=texture(uR,vec2(px.x*4.9-uT*12.,px.y*2.1+uT*290.)/1024.).g, nz=n1*.62+n2*.38;
      if(uGemalt>.5){ s1*=mix(.12,1.,BOSS); s2*=mix(.42,1.15,BOSS); } float flamme=sst(.0,.42,d*1.80-nz*1.08+.05), saum=flamme*(1.-flamme)*4., faden=pow(1.-abs(nz-.5)*2.,9.)*flamme;
      if(uGemalt>.5){ float r2=sst(.18,.80,nz); flamme*=mix(.62*d*sqrt(d),1.9*sqrt(d),BOSS)*(.35+1.1*r2); saum*=mix(d*.7,1.,BOSS); } /* franst nach oben aus, keine Haube */ if(uGemalt<.5){ s1*=.95+.6*sst(.35,.8,nz); /* einzelne Zungen: oben reißt die Flamme auf, unten schließt sie sich um die Schultern */ float zu=texture(uR,vec2(px.x*4.6+uT*5.,px.y*.62+uT*190.)/1024.).b, frei=1.-sst(.12,.62,d); flamme*=mix(1.,sst(.40,.62,zu)*1.5,frei); saum=max(saum*mix(1.,sst(.40,.62,zu)*1.6,frei),flamme*frei*sst(.55,.7,zu)*1.1); } vec3 au=uAura*(vec3(.52,.20,1.)*(s1*.62+s2*.26)+vec3(.30,.07,.80)*flamme*(.35+.75*d)*(uGemalt<.5?.75+1.15*sst(.36,.66,nz):.28+1.05*sst(.36,.66,nz))/* Schwaden statt einer glatten Haube */+vec3(.55,.24,1.)*saum*.34+vec3(.82,.60,1.)*faden*d*.75)*(uGemalt<.5?1.7:1.)*(1.-a); x+=uStill>.5?uAura*vec3(.80,.88,1.)*(s1*.34+s2*.22)*(1.-a):uAuraM*au; }
    o=vec4(x*(1.+.8*uHell)*uAl*rest*sst(0.,60.,nahK),1.); return; }
  vec3 A=a>.001?T.rgb/a:vec3(0.);
  if(uGhost>1.){ /* Trockener Pinsel: Der Umriss reißt in Fahnen ab, mit dem Alter bleiben nur Fäden */ vec2 h=v*uAtlas; float d=clamp(uGhost-1.,0.,1.), g=texture(uR,vec2(h.x*.30+uGhost*31.,h.y*5.+h.x*.12)/1024.).r*.6+texture(uR,vec2(h.x*.7,h.y*15.)/1024.+.37).g*.4; float w=sst(.66-.42*d,.80-.42*d,g); float q=a*w*(.35+.65*d); vec3 f=mix(A*.9,uRim*.75,.6); q*=.8; o=vec4(f*q,q); return; }
  if(uGhost>0.){ float q=a*uGhost,l=dot(A,vec3(.3,.5,.2)); if(uStill>.5){ o=vec4(A*A*1.15*q,q); return; } o=vec4(mix(uRim*.35,mix(uRim,vec3(1.),.45),l)*q,q); return; }
  if(uGemalt<.5&&uForm>.5) A*=mix(.50,1.10,sst(.05,.42,dot(A,vec3(.50,.40,.10)))); /* Kontrast der Zeichnung: Stoff fast schwarz, Gold, Haut und Haar satt. Sonst wird der Held neben seinen Gefährten grau */
  A=min(A*1.16,vec3(1.)); vec3 c=A*(1.-.12*uDim*(1.-uHi)); vec2 c0=vec2(uPos.x,uPos.y-100.); vec3 add=vec3(0.);
  if(uGemalt>.5&&uForm>.5) c=maleLicht(A/1.16,v,vP,c0,uFlip); else if(uForm>.5) c=mix(formlicht(c,A,v,vP,c0,uFlip),maleLicht(pow(A,vec3(.84))*1.12,v,vP,c0,uFlip),.72); /* auch die Helden tragen ihre Zeichnung: ihre Farben bleiben, dazu harte Anime-Flächen */
  else if(uGemalt>.5){ vec3 L=vec3(.92,.96,1.08)*(.20+.34*uHi); for(int i=0;i<uNL;i++){ float r=length(uL[i].xy-c0),k=clamp(1.-r/(uL[i].z*1.15),0.,1.); L+=k*k*min(uL[i].w,1.8)*mix(uLC[i],vec3(dot(uLC[i],vec3(.4))),.5)*.6; } float m=max(L.r,max(L.g,L.b)); if(m>1.) L*=(1.+.35*(1.-exp(1.-m)))/m; c=A/1.16*L; } // fotografierter Gegenstand: Farben bleiben, Licht nur als Licht, keine gezeichnete Kante
  else {
  bool innen=grob(vec2(0.),20.)>.997; // ringsum nur Körper: Dort liegt kein Rand, die Blicke dorthin fallen weg
  for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-c0; float r=length(d)+.001,k=clamp(1.-r/(uL[i].z*1.25),0.,1.)*min(uL[i].w,2.2); if(k<.03) continue; vec2 u=r>30.?d/r:vec2(0.,-1.); float e=innen?0.:a*(1.-al(u*4.5))+a*(1.-al(u*9.))*.35; add+=(e*.16+.22*A)*k*uLC[i]; }
  c+=min(add*.30,vec3(.16))*sst(.02,.20,dot(A,vec3(.33))+.12); // flache Farben behalten, Licht nur als Hauch
  vec3 kante=vec3(0.); if(!innen) for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-c0; float r=length(d)+.001,k=clamp(1.-r/(uL[i].z*1.1),0.,1.)*min(uL[i].w,1.6); if(k<.06||r<130.) continue; vec2 u=d/r; kante=max(kante,uLC[i]*k*step(.5,a*(1.-al(u*5.)))); } kante*=1.-.6*clamp(uAura,0.,1.); c=mix(c,min(c*.45+kante*1.5,vec3(1.)),clamp(max(kante.r,max(kante.g,kante.b))*1.5,0.,.85)); } // gezeichnete Lichtkante
  c=mix(uGemalt>.5?vec3(.01,.01,.02):mix(uRim,vec3(1.),.15)*(uForm>.5?.10+.45*uHi:.55-.2*uDim*(1.-uHi)),c,a);
  // Der Körper bleibt dunkel, bis Licht darauf fällt. Klinge, Augen und Aura leuchten selbst, die kommen aus stage.ts dazu.
  vec3 H=lit0(vP); float hq=max(H.r,max(H.g,H.b)); float grundL=.34; if(uGemalt<.5&&uForm>.5&&a>.02){ /* Führungslicht der gezeichneten Figuren: weich von vorn oben, damit Gesicht und Stoff auch ohne Effekt zu lesen sind */ vec4 t=texture(uF,v); vec3 n=t.rgb/max(t.a,.01)*2.-1.; n.x*=uFlip; grundL=.62+.34*sst(-.1,.75,dot(normalize(n+vec3(0.,0.,.001)),normalize(vec3(-.35,.55,.75)))); c+=A*vec3(.20,.22,.31)*grundL; c=min(c,A*1.55+.05)*(1.-.34*sst(.5,.95,dot(A,vec3(.3,.5,.2)))); /* helle Haut brennt sonst weiß aus */ } if(uGemalt>.5&&uForm>.5&&a>.02){ /* Mondkante: Dunkles Fell und schwarze Mäntel heben sich vom dunklen Grund ab, helle Figuren bleiben, wie sie sind */ vec4 t=texture(uF,v); vec3 n=t.rgb/max(t.a,.01)*2.-1.; n.x*=uFlip; float r=1.-clamp(n.z,0.,1.); c+=vec3(.36,.46,.66)*r*sst(-.1,.8,n.y*.75+abs(n.x)*.45)*.42*(1.-sst(.10,.42,dot(A,vec3(.33))))*a; } if(uGemalt<.5||uForm>.5) c*=uGemalt>.5?.80+.25*sst(.12,1.1,hq)+.12*uHi:grundL+(1.-grundL)*sst(.12,1.1,hq)+.25*uHi;
  if(uGemalt>.5&&uForm>.5&&a>.02){ /* Bosse: Starkes Licht hebt sonst Stoff, Haut und Haar auf dasselbe Grau. Dunkles bleibt dunkel, Helles leuchtet, und die Farbe der Zeichnung bleibt. */ float g=dot(A,vec3(.3,.5,.2)), l=dot(c,vec3(.3,.5,.2)); vec3 z=A*min(l/max(g,.03),2.3)*mix(.42,1.20,sst(.05,.40,g)); c=mix(c,z,BOSS*.86*max(sst(.15,.9,hq),uHell)); }
  if(uHell>.01&&a>.02){ /* In einer erhellten Welt darf die Figur nicht als dunkler Fleck stehen: Farben kräftiger, Kante im Licht der Aura */ vec4 t=texture(uF,v); float r=uForm>.5?1.-clamp(t.b/max(t.a,.01)*2.-1.,0.,1.):0.; float dkl=1.-sst(.18,.62,dot(A,vec3(.3,.5,.2))); /* helle Haut und Haar bleiben, wie sie sind */ c=min(c*(1.+.40*uHell*dkl),max(c,A*1.25))+A*vec3(.24,.24,.30)*uHell*dkl+mix(vec3(1.),uRim,.65)*r*r*r*.62*uHell; }
  if(a>.02){ // Aufblitzen als Negativ (Stoff weiß, Linien und Gesicht schwarz), Einfärben als Licht vom Rand: Nie wird die Figur eine glatte Fläche, sonst sieht sie durchsichtig aus
    float l=dot(A,vec3(.3,.5,.2)); vec3 t=texture(uF,v).rgb/max(texture(uF,v).a,.01)*2.-1.; float rand=uForm>.5?1.-clamp(t.z,0.,1.):.3; c=mix(c,mix(vec3(1.),uRim*.12,max(sst(.16,.36,l),1.-sst(.012,.040,l))),sst(.42,.85,uWh)); /* schwaches Aufglimmen hellt nur ihre eigenen Farben und den Rand auf, ein halb deckendes Negativ wäre grau */ c+=(A*.9+uRim*rand*rand*1.6)*uWh*(1.-sst(.42,.85,uWh)); c=mix(c,c*.8+uTintC.rgb*(rand*rand*rand*1.3+A*.75),min(1.,uTintC.a*1.4)); if(uTintC.a>.95) c=uTintC.rgb*.8; /* ganz eingefärbt: Schattenriss (Schatten der Hexe) */ }
  else { c=mix(c,vec3(1.),uWh); c=mix(c,c*.25+uTintC.rgb*.8,uTintC.a); } if(uKante.w>0.){ float g=texture(uR,vP*9./1024.).r; c*=.12+.88*sst(4.,95.,nahK); c+=uGlueht*(exp(-nahK/30.)*(.25+.9*g)+.10*exp(-nahK/110.))+mix(uGlueht,vec3(1.),.6)*exp(-nahK/4.5)*1.1; } float q=ol*uAl*rest; o=vec4(min(c,vec3(1.))*q,q); }`;

/** Effekte. Ein Stapel aus Vierecken, `kind` wählt die Form. */
export const VS_FX = `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in vec2 aL; layout(location=2) in float aK; layout(location=3) in vec4 aQ; layout(location=4) in vec3 a0; layout(location=5) in vec3 a1; layout(location=6) in vec3 a2; layout(location=7) in float aA;
out vec2 vL,vP; flat out float vK; flat out vec4 vQ; flat out vec3 v0,v1,v2; flat out float vA;
void main(){ vL=aL; vP=aP; vK=aK; vQ=aQ; v0=a0; v1=a1; v2=a2; vA=aA; gl_Position=vec4(aP/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
export const K = { LINE: 0, GLOW: 1, CRES: 2, FIRE: 3, SWIRL: 4, RING: 5, CRACK: 6, CLOUD: 7, SMOKE: 8, BLOOD: 9, DOME: 10, SHARD: 11, CUT: 12, BURST: 13, CHIP: 14, FLECK: 15, BLASE: 16, BALL: 17, LOHE: 18, SPUR: 19, /* natur.ts */ BUCH: 20, NASS: 21, STUECK: 22, KEGEL: 23, KERZE: 24, /** glühender Funke: Kopf heiß, Schweif kühl und spitz */ FUNKE: 25, /** Energie, die durch die Luft fließt (Band, u 0 Ende bis 1 Kopf) */ SCHWEIF: 26, /** gemalter Hieb (pinsel.ts), Band: u 0 Anfang bis 1 Kopf, v -1 innen bis 1 Schneide */ HIEB: 27, /** Flüssigkeit im Strahl, Band: u 0 Quelle bis 1 Kopf */ STRAHL: 28, /** Eisenkette (Band): q = Glieder, Glieder je Breite, Leuchten, Zufall */ KETTE: 40, /** Woge (Band, u quer, v -1 Kamm bis 1 Fuß): q = Zufall, Gischt, Durchlicht; q.w 1: das ganze Bild unter Wasser */ WOGE: 41 } as const;
export const FS_FX = `${HEAD}
in vec2 vL,vP; flat in float vK; flat in vec4 vQ; flat in vec3 v0,v1,v2; flat in float vA; out vec4 o; uniform sampler2D uR,uLa,uE,uF,uS,uP; uniform float uT;
vec3 ramp(float i){ return v2*pow(clamp(i*2.,0.,1.),1.5)*1.1+v1*pow(clamp(i*2.-.7,0.,1.),1.3)*1.5+v0*clamp(i*3.-1.9,0.,1.)*2.6; }
vec3 N(vec2 p){ return texture(uR,p/1024.).rgb; }
float wurf(float i){ return fract(sin(i*127.1)*43758.5453); }
/** Ein Haar des Pinsels: 0 satt, 1 trocken. Je Haar anders, entlang des Strichs wechselnd. */
float borste(float x,float u,float z){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); float a=wurf(i+z*17.),b=wurf(i+1.+z*17.); a=a*.7+.3*N(vec2(u*260.+a*900.,a*700.)).r*1.6-.1; b=b*.7+.3*N(vec2(u*260.+b*900.,b*700.)).r*1.6-.1; return mix(a,b,f); }
// Bausteine aus natur.ts: gerechnete Bildfolgen (8 × 8 Felder), Licht kommt aus der Szene
vec3 hier(vec2 p){ vec3 L=texture(uLa,vec2(p.x/1920.,1.-p.y/1080.)).rgb*4.; return L/(1.+.45*max(L.r,max(L.g,L.b))); }
vec3 feld(int a,float f,vec2 u){ u=clamp(u,.004,.996); vec2 q=(u+vec2(mod(f,8.),floor(f/8.)))/8.; return a==0?textureLod(uE,q,0.).rgb:a==1?textureLod(uF,q,0.).rgb:a==2?textureLod(uS,q,0.).rgb:textureLod(uP,q,0.).rgb; }
vec3 buch(int a,float f,vec2 u){ float g=floor(f),n=a==1?mod(g+1.,64.):min(g+1.,63.); return mix(feld(a,g,u),feld(a,n,u),f-g); }
void main(){ int k=int(vK+.5); vec3 c=vec3(0.); float al=1.;
  if(k==0){ float len=vQ.x,w=vQ.y; float d=length(vec2(max(0.,max(-vL.x,vL.x-len)),vL.y)); float core=1.-sst(w*.5-.7,w*.5+.7,d); float q=d/vQ.z; c=core*v0*3.2+v1*exp(-pow(d/(w*.9+2.),2.))*1.5+v2*exp(-d/(w*2.2+3.))*(1.-sst(.6,1.,q))*.9; }
  else if(k==1){ c=v0*pow(clamp(1.-length(vL),0.,1.),2.4); }
  else if(k==2){ float R=vQ.x,a0=vQ.y,a1=vQ.z,er=vQ.w; float r=length(vL),th=degrees(atan(vL.y,vL.x)); th=th>150.?th-360.:th; float u=clamp((th-a0)/(a1-a0+.001),0.,1.),ins=step(a0,th)*step(th,a1);
    float tp=clamp((u-.80)/.20,0.,1.),w=R*.58*pow(u,.75)*sqrt(clamp(1.-tp*tp,0.,1.))+1.,n=N(vec2(r*1.7+91.,th*1.1+37.)).b,nb=N(vec2(r*2.5+50.,th*3.)).r; float wob=R*(1.+.05*(n-.5)),vv=w>3.?(r-(wob-w))/max(w,1.):9.;
    float fd=N(vec2(vv*170.+13.,th*1.6-uT*90.)).r*.6+N(vec2(vv*420.+77.,th*3.4-uT*170.)).b*.4, body=sst(0.,.75,vv)*(1.-sst(.97,1.03,vv))*ins,i=body*(.25+.75*pow(u,1.1))*(.10+1.75*pow(sst(.28,.78,fd),1.4))*(.6+.6*n),e=exp(-pow((vv-.93)/.045,2.))*ins*sqrt(u),dis=er>0.?sst(er-.12,er+.05,nb*.75+.25*u+.02):1.;
    float I=clamp(i+e*.95,0.,1.15)*dis,tf=exp(-pow((u-.86)/.12,2.))*body*.6; c=ramp(clamp(I+tf*.6*dis,0.,1.2)); }
  else if(k==3){ vec2 q=vL; float t=uT+vQ.x; float n=N(vec2(q.x*70.+400.,q.y*150.-t*330.)).r,n2=N(vec2(q.x*60.+100.,q.y*90.-t*210.)).g; float f=clamp(1.-abs(q.x+(n2-.5)*q.y*1.3)/(pow(clamp(1.-q.y,0.,1.),.7)*.95+.02),0.,1.)*clamp(1.2-q.y*1.15,0.,1.)*sst(-.02,.1,q.y); f=clamp(f*(.5+1.1*n)-.12*q.y,0.,1.); c=ramp(f*1.15); }
  else if(k==4){ float r=length(vL),th=atan(vL.y,vL.x),n=N(vec2(cos(th)*110.+500.+r*.4,sin(th)*110.+500.-uT*260.)).g; float s=pow(.5+.5*sin(th*3.+r*.045+uT*15.+n*3.5),3.)*exp(-pow((r-70.-14.*sin(uT*9.))/48.,2.))*(.35+n); c=ramp(clamp(s*.95,0.,1.))*.75; }
  else if(k==5){ float r=length(vL),n=.7+.6*N(vP*2.).r; n=n*n*sst(.25,.6,N(vP*1.1+60.).g); float x=(r-1.)/vQ.x; c=v0*(exp(-x*x*9.)*n*1.1+exp(-x*x*1.2)*step(r,1.)*.16*n); }
  else if(k==6){ float n=N(vL*vec2(170.,80.)+vec2(400.+vQ.x,400.)).r,d=length(vL); c=v0*exp(-pow((n-.5)/.035,2.))*clamp(1.-d,0.,1.); }
  else if(k==7){ float n=N(vec2(vP.x*.8+uT*20.+vQ.x,vP.y*1.7+80.)).g; c=v0*sst(.42,.85,n)*exp(-vL.x*vL.x)*clamp(1.-vP.y/290.,0.,1.); }
  else if(k==10){ /* Schild: Platten aus Eisglas, die als Kuppel stehen. In der Mitte klar, damit der Held zu sehen bleibt. Je Platte eine eigene Neigung, ein wanderndes Licht lässt immer nur wenige aufblitzen. */
    float r=length(vL); if(r>1.13) discard; float z=sqrt(max(.03,1.16-r*r)); vec2 h=vL*2.35/pow(z,.62)+vec2(3.7,1.3); vec2 g=floor(h),f=h-g; float d1=9.,d2=9.; vec2 id=vec2(0.),zu=vec2(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 c2=vec2(float(x),float(y)); vec2 e=g+c2; vec2 w=vec2(wurf(e.x*7.+e.y*31.),wurf(e.x*17.+e.y*5.+3.)); vec2 q2=c2+.15+.7*w-f; float d=dot(q2,q2); if(d<d1){ d2=d1; d1=d; id=w; zu=q2; } else if(d<d2) d2=d; }
    float kante=1.-sst(.015,.075,sqrt(d2)-sqrt(d1)),bruch=id.x*.10,rand=sst(1.0-bruch,.96-bruch,r),fern=pow(r,2.6),wander=uT*26.; vec2 kipp=normalize(id-.5+.001); float blitz=pow(max(0.,dot(kipp,vec2(cos(wander+id.y*2.),sin(wander+id.y*2.)))),14.),schliff=.5+.5*dot(normalize(zu+.001),vec2(-.6,-.8));
    c=(v1*(fern*(.16+.75*id.y*schliff)+kante*(.10+1.15*fern))+v0*(blitz*(.22+1.1*fern)*(.3+.7*schliff)+kante*fern*fern*1.1))*rand*(.55+.45*clamp(.6-vL.y*.5,0.,1.)); }
  else if(k==12){ // Schnitt: Linse mit weißem Kern, reißt von der Mitte her auf
    float x=vL.x,y=vL.y,b=pow(max(0.,1.-x*x),1.3); float w=.16*b,n=N(vec2(x*260.+vQ.y*90.,vQ.y*300.+40.)).r; float d=abs(y)/(w+.004); float open=vQ.x*1.25,er=1.-sst(open-.15,open+.02,abs(x)*.75+n*.35); er=vQ.x>0.?1.-er:1.;
    float core=1.-sst(.75,1.,d), halo=exp(-abs(y)*5.5/(b+.05))*b, str=pow(clamp(1.-abs(y)*1.4,0.,1.),3.)*sst(.62,.9,N(vec2(x*40.+vQ.y*50.,y*520.)).b)*b; c=(core*v0*3.4+halo*v1*1.1+halo*halo*v2+str*v1*1.6)*er; }
  else if(k==13){ // Zackiger Lichtstern, frisst sich von innen auf
    float r=length(vL),an=atan(vL.y,vL.x)/6.2832; float s1=N(vec2(an*512.+vQ.x*37.,vQ.x*11.)).b,s2=N(vec2(an*1024.+vQ.x*17.,vQ.x*29.+300.)).r; float R=.28+.80*pow(s1*.62+s2*.45,2.6),p=vQ.y; float in_=1.-sst(R*.86,R,r); float n=N(vec2(an*512.,r*140.-p*190.)+vQ.x*50.).r; float hole=sst(p*1.35-.32,p*1.35-.12,r+n*.28-.05); float i=in_*hole*(1.-.5*r/max(R,.01))*(1.-p*p); c=ramp(clamp(i*1.25,0.,1.2)); c+=v1*exp(-r*r*5.)*.35*(1.-p); }
  else if(k==17){ // Feuerball: rollende Glut, außen Ruß, kühlt mit der Zeit ab
    float r=length(vL),p=vQ.y; float n=N(vL*150.+vQ.x*61.+vec2(0.,uT*150.)).g,n2=N(vL*330.+vQ.x*23.+vec2(uT*90.,uT*240.)).r; float f=n*.62+n2*.42; float d=1.-r+.55*(f-.5); float m=sst(.0,.22,d); float hot=clamp(d*1.5+.35*(f-.4)-p*1.25,0.,1.); float er=sst(p*1.15-.25,p*1.15-.05,f*.9); c=ramp(hot*1.15)*m*er*(1.-p*.6); }
  else if(k==19){ // Schweif der Klinge: Schneide weißglühend, innen Lichtfäden, hinten ausgefranst
    float t=vL.x,y=vL.y*.5+.5,n=N(vec2(y*300.+vQ.x*37.,t*46.+vQ.x*91.)).r,n2=N(vec2(y*120.+300.,t*90.-uT*200.)).g,z=pow(t,1.35);
    float wisp=vQ.y, rand=exp(-pow((1.-y)*11.,1.2))*(1.-wisp),fl=mix(sst(.02,.5,y)*(.35+.9*n),sst(.0,.4,y)*sst(1.,.55,y)*pow(sst(.42,.78,n),1.4)*1.6,wisp)*z,fr=sst(1.-z*1.05,1.1-z*.7,n2*.55+.5*y+.1); c=ramp(clamp((fl*.62+rand*1.05)*fr*sst(0.,.12,t)*z,0.,1.2)); }
  else if(k==18){ // Lohe: Flammen wie gefilmt, unten dicht und hell, oben reißen Zungen ab
    float y=vL.y,t=uT+vQ.x,s=vQ.x*37.; if(y<0.||y>1.) discard; float a=N(vec2(vL.x*46.+s,y*70.-t*150.)).g-.5, b=N(vec2(vL.x*105.+s+a*80.,y*130.-t*310.)).r-.5, e=N(vec2(vL.x*230.+s+b*60.,y*230.-t*520.)).b-.5;
    float x=vL.x+a*1.7*y+b*.55*y*y, w=.66*pow(1.-y,.62)*(.75+.5*sst(0.,.16,y))+.03, k=1.-abs(x)/w; float h=k*.95+(b*1.5+e*.8)*(.25+1.25*y)-y*.34; h=clamp(h,0.,1.3)*sst(0.,.10,y+.05*(1.-abs(x)))*sst(1.,.62,y);
    float g=clamp(h,0.,1.); c=v2*sst(.02,.40,g)*.62+v1*pow(sst(.20,.80,g),1.5)*1.05+v0*pow(sst(.55,1.,g*(1.12-.45*y)),2.)*.8; }
  else if(k==14){ // Brocken: kantiger Stein, oben Licht, Tuscherand
    float an=atan(vL.y,vL.x),r=length(vL),R=.62+.30*N(vec2(floor((an/6.2832+.5)*7.)*83.+vQ.x*50.,vQ.x*31.)).r; float cu=cos(mod(an+3.1416,.8976)-.4488),d=r*cu/R; if(d>1.) discard; float f=step(0.,-vL.y*.8+vL.x*.35+.12*N(vL*60.+vQ.x*40.).b); vec3 q=mix(v0*.35,mix(v0,v1,.55),f); q=mix(q,vec3(.02,.015,.04),sst(.70,.80,d)); al=vA; o=vec4(q*al,al); return; }
  else if(k==15){ // Fleck am Boden: unregelmäßig, feucht glänzend
    float r=length(vL),an=atan(vL.y,vL.x)/6.2832; float n=N(vec2(an*512.+vQ.x*47.,vQ.x*19.)).b,m=N(vL*46.+vQ.x*33.).g; float R=.34+.62*pow(n,1.8)+.12*(m-.5); float a=1.-sst(R-.07,R,r); float g=sst(.52,.74,N(vL*80.+vQ.x*21.+vec2(9.)).g)*sst(R,R*.45,r); al=a*vA; o=vec4((v0*(.62+.38*m)+v1*g*.55)*al,al); return; }
  else if(k==16){ // Blase: durchsichtig, dicker Rand, Glanzpunkt
    float r=length(vL); if(r>1.) discard; float ed=sst(.55,.97,r),g=1.-sst(.10,.24,length(vL-vec2(-.34,-.38))); al=vA*(1.-sst(.93,1.,r))*(.28+.72*ed+g); al=min(al,vA); vec3 q=mix(v1*1.2,v0,ed)+g*vec3(1.); o=vec4(min(q,vec3(1.))*al,al); return; }
  else if(k==8){ float d=length(vL); float n=N(vL*190.+vec2(500.+vQ.x*131.,500.+vQ.x*57.+uT*60.)).g,n2=N(vL*260.+vec2(300.+vQ.x*31.+uT*40.,300.)).r; al=clamp((1.-d)*1.7,0.,1.)*sst(.30,.62,n*.7+n2*.45-.25*d)*vA; float L=.65+.7*N(vL*190.+vec2(490.+vQ.x*131.,486.+vQ.x*57.+uT*60.)).g-.35*n; o=vec4(v0*L*al,al); return; }
  else if(k==9||k==11){ float len=vQ.x,w=vQ.y; vec2 q=vec2(max(0.,max(-vL.x,vL.x-len)),vL.y); float d=length(q)/(w*.5); if(d>1.) discard; float z=sqrt(1.-d*d); vec2 n=q/(w*.5); float sp=pow(clamp(z*.55-n.y*.75,0.,1.),6.); al=vA*(1.-sst(.86,1.,d)); if(k==9){ /* Blut leuchtet nicht: Es nimmt das Licht der Szene an, der Glanz ist klein */ vec3 L=min(hier(vP)+vec3(.26,.26,.30),vec3(1.5)); o=vec4(min(v0*(.45+.75*z)*L*1.25+(vec3(.75,.62,.60)+v0)*L*sp*sp*.42,vec3(1.))*al,al); return; } o=vec4((v0*(.45+.75*z)+vec3(1.,.75,.66)*sp*1.1)*al,al); return; }
  else if(k==20){ // Bildfolge: q = Blatt, Buch (0 Feuerball, 1 Flamme, 2 Staub), 0 Rauch / 1 Glut, Zufall
    int a=int(vQ.y+.5); vec2 u=vL*vec2(.5,.5)+.5; vec3 n=N(vL*95.+vQ.w*370.+vec2(0.,uT*14.)),n2=N(vL*210.+vQ.w*190.); u+=((n.rg-.5)*.030+(n2.rg-.5)*.012)*(a==1?vec2(.6,1.):vec2(1.)); vec3 b=buch(a,vQ.x,u);
    if(vQ.z>.5){ float e=b.r*b.r*(a==1?1.55*sst(1.,.94,vL.y*.5+.5):1.75); e*=.82+.36*n2.b; c=v2*sst(.015,.42,e)*.85+v1*pow(sst(.14,.95,e),1.25)*1.35+v0*pow(sst(.62,1.45,e),1.6)*1.5; }
    else { float d=b.g*(a==2?sst(1.,.70,vL.y*.5+.5)*sst(1.,.80,abs(vL.x)):sst(1.,.50,length(vL)+(n.r-.5)*.35)); d*=sst(0.,.55,d+.55*(n.b-.42)); al=d*vA; if(al<.004) discard; vec3 L=hier(vP),q=v0*(.10+.13*b.b+L*(.14+1.75*b.b*b.b))+v1*b.b*.10; o=vec4(min(q,vec3(1.))*al,al); return; } }
  else if(k==21){ // Flüssigkeit: q = Blatt, Glanz, Spiegelung (±1), Durchlicht
    vec3 b=buch(3,vQ.x,vL*.5+.5); float ps=vQ.x/63.,nr=N(vL*150.+v0.rb*300.+vQ.w*77.).g*.65+N(vL*420.).b*.35,dick=b.b; // Blau ist die Dicke: Dünnes scheint hell durch, Dickes ist fast schwarz
    al=sst(.10,.62,dick-.16*ps*nr)*(1.-.6*sst(.35,1.,ps)*(1.-dick)); if(al<.01) discard; vec3 m=vec3((b.rg*2.-1.)*vec2(vQ.z,1.),0.); m.z=sqrt(max(.02,1.-dot(m.xy,m.xy))); vec3 L=hier(vP)+vec3(.16,.17,.21); float h=max(0.,dot(m,normalize(vec3(-.5,-.62,.62)))),g=max(0.,dot(m,normalize(vec3(-.32,-.42,.86))));
    vec3 q=v0*L*(.16+1.2*h)*mix(1.75,.62,dick)+v0*(L+vQ.w*.5)*vQ.w*(1.-dick*.8)*.7+(vec3(.72)+v1*.4)*L*vQ.y*pow(g,38.)*1.15; al*=vA; o=vec4(min(q,vec3(1.))*al,al); return; }
  else if(k==22){ // Bruchstück: q = Zufall, Drehung, Glanz, Form (0 kantig, 1 Span, 2 Krume, 3 Fetzen)
    float an=atan(vL.y,vL.x),r=length(vL),f=vQ.w; float ek=f<.5?.8976:f<1.5?1.5708:.6283,w1=N(vec2(floor((an+3.1416)/ek)*83.+vQ.x*50.,vQ.x*31.)).r; float R=f>1.5?.70+.34*(N(vL*34.+vQ.x*60.).g-.5)*(f>2.5?2.2:1.):(.60+.42*w1)*(1.+.42*(N(vL*46.+vQ.x*77.).g-.5)); float d=f>1.5?r/R:r*cos(mod(an+3.1416,ek)-ek*.5)/R; al=(1.-sst(.90,1.02,d))*vA; if(al<.01) discard;
    float w2=N(vec2(floor((an+3.1416)/ek*.5)*57.+vQ.x*90.,7.)).g; vec2 m=vec2(cos(an+(w2-.5)*1.6),sin(an+(w2-.5)*1.6))*(f<.5?mix(.16,.86,sst(-.05,.05,d-.26-.42*w2)):sst(.12,.95,d)*.9); float cs=cos(vQ.y),sn=sin(vQ.y); m=vec2(m.x*cs-m.y*sn,m.x*sn+m.y*cs); vec3 nn=normalize(vec3(m,.55+.5*w2)); float h=max(0.,dot(nn,normalize(vec3(-.5,-.62,.6)))); vec3 L=hier(vP)+vec3(.09,.10,.13); float t=N(vL*vec2(f>.5&&f<1.5?14.:70.,90.)+vQ.x*40.).b;
    vec3 q=mix(v0,v1,h*(.55+.6*t))*L*(.30+1.05*h)+L*vQ.z*pow(max(0.,dot(nn,normalize(vec3(-.3,-.4,.87)))),18.)*1.4; o=vec4(min(q,vec3(1.))*al,al); return; }
  else if(k==23){ // Lichtkegel im Dunst: q = Breite am Anfang, Zufall
    float u=vL.x*.5+.5,b=mix(vQ.x,1.,u),x=vL.y/b; float n=N(vP*vec2(.55,.8)+vec2(uT*16.+vQ.y*300.,-uT*9.)).g*.65+N(vP*1.7-vec2(uT*22.,0.)).r*.35; c=v0*exp(-x*x*3.2)*(1.-sst(.8,1.,abs(x)))*pow(1.-u,1.3)*sst(0.,.03,u)*(.30+1.15*sst(.30,.75,n))*mix(1.,.55,b); }
  else if(k==24){ // Kerzenflamme: Fuß bei y 1, Spitze bei -1, q = Zufall, Unruhe
    float t=uT*2.1+vQ.x*50.,y=.5-vL.y*.5,z=vQ.y; float x=vL.x+z*y*y*(.35*sin(t*1.7)+.20*sin(t*4.3+1.)),h=1.-.10*z*(sin(t*3.1)+.5*sin(t*7.7)); y/=h; float w=.46*pow(max(0.,y+.02),.42)*pow(max(0.,1.-y),.78)*1.55; float d=abs(x)/(w+.001); float m=(1.-sst(.55,1.05,d))*step(y,1.); float kern=(1.-sst(.10,.75,d))*sst(.10,.42,y)*sst(1.,.60,y); c=v1*m*(.45+.55*sst(.12,.5,y))*1.1+v0*kern*1.5+vec3(.05,.12,.5)*m*sst(.32,.04,y)*.8+v2*exp(-(x*x*7.+pow((y-.45)*1.5,2.)*3.))*.30; }
  else if(k==25){ float len=max(vQ.x,.01),w=vQ.y,u=clamp(vL.x/len,0.,1.),hw=max(.42,w*.5*(.12+.88*pow(u,.7))),d=length(vec2(max(0.,max(-vL.x,vL.x-len)),vL.y)); float kern=1.-sst(hw-.45,hw+.75,d),kopf=length(vec2(vL.x-len,vL.y)),heiss=u*u;
    c=kern*(v2*1.6*(1.-heiss)+v1*1.6*u+v0*3.4*heiss*heiss)+(v1*exp(-d*d/(w*w*1.1+2.))*.42*heiss+v2*exp(-kopf/(w*1.7+1.6))*.75)*(1.-sst(.55,1.,d/vQ.z)); }
  else if(k==26){ // Band aus fließender Energie: q = Zufall, Länge, Zacken. Vorn dicht und weiß, hinten in Zungen zerrissen
    float u=vL.x,y=vL.y,t=uT*620.; vec3 n=N(vec2(u*vQ.y*.42-t,y*26.+vQ.x*700.)),n2=N(vec2(u*vQ.y*1.3-t*1.9,y*70.+vQ.x*311.)); float f=n.g*.62+n2.b*.38,r=abs(y+(n.r-.5)*vQ.z*(1.-u)*1.5); float form=pow(u,.6)*(1.-pow(u,26.)); float koerper=sst(form,form*.25,r+(1.-f)*.75*(1.-.7*u)),kern=sst(form*.42,0.,r+(.62-f)*.7*(1.-.55*u));
    c=v2*koerper*.9+v1*koerper*pow(f,1.4)*1.9+v0*kern*(.5+1.9*u*u); }
  else if(k==28){ // Flüssigkeitsstrahl: q = Zufall, wie weit abgerissen, Länge in Bildpunkten. Dicker Kopf, dünner Hals, zerfällt in Klumpen und Fäden
    float u=vL.x,w=vL.y,s=u*vQ.z; float n=N(vec2(s*1.5+vQ.x*640.,vQ.x*300.)).r, m=N(vec2(s*4.6+vQ.x*210.,vQ.x*800.+40.)).g, f=N(vec2(s*2.2+vQ.x*70.,w*60.+vQ.x*500.)).r;
    float tr=N(vec2(s*13.+vQ.x*510.,vQ.x*90.)).b, dick=(.30+.30*u*u)*(.55+1.0*sst(.30,.72,n*.5+m*.5)), klump=sst(.50,.66,m*.45+tr*.55); dick*=mix(1.,klump*1.25,sst(0.,.45,vQ.y))*(1.-sst(.35,1.,vQ.y)*.55)*sst(0.,.10,u+.04)*(1.-sst(.965,1.,u)); dick*=.86+.4*(f-.4);
    float d=abs(w)/max(dick,.001), px=fwidth(w)/max(dick,.001); al=vA*(1.-sst(1.-px*1.4,1.,d)); if(al<.004||dick<.03) discard; float ny=w/max(dick,.001), z=sqrt(max(0.,1.-ny*ny)), gl=pow(clamp(z*.62-ny*.70+(m-.5)*.55,0.,1.),9.);
    vec3 L=hier(vP)+vec3(.20,.21,.25); vec3 c=v0*L*(.30+1.0*max(0.,z*.7-ny*.5))+v0*vec3(1.4,.5,.4)*pow(1.-z,2.)*.35+(vec3(.8)+v0)*L*gl*.55; c=min(c,vec3(.95)); o=vec4(c*al,al); return; }
  else if(k==40){ // Eisenkette: Glieder abwechselnd flach und hochkant, rund und rostig
    float s=vL.x*vQ.x,i0=floor(s); float best=9.; vec3 nn=vec3(0.); float al2=0.; float px=fwidth(vL.y)*1.2+.01;
    for(int j=-1;j<2;j++){ float i=i0+float(j); if(i<0.||i>=vQ.x) continue; vec2 q=vec2((s-i-.5)*vQ.y,vL.y+.05*sin(i*2.1+vQ.w*9.)); bool flach=mod(i,2.)<.5; float A=vQ.y*.80,r=.25,d; vec2 dir; float hoch;
      if(flach){ vec2 e=vec2(sign(q.x)*max(abs(q.x)-(A-.62),0.),q.y); float l=length(e),c0=l-.60; d=abs(c0)-r; dir=e/max(l,.001)*c0/r; hoch=q.x*sign(1.)>0.?.4:.6; }
      else { vec2 e=vec2(sign(q.x)*max(abs(q.x)-(A-r*1.2),0.),q.y); d=length(e)-r*1.2; dir=e/(r*1.2); hoch=.5; }
      float a=1.-sst(-px,px,d); if(a>.02&&(al2<.5||hoch>best)){ best=hoch; al2=max(al2,a); float z=sqrt(max(0.,1.-dot(dir,dir))); nn=vec3(dir,z); } }
    if(al2<.02) discard; al=al2*vA; vec3 rau=N(vP*2.1+vQ.w*400.); float rost=sst(.42,.66,rau.r*.6+N(vP*.7+vQ.w*90.).g*.5); vec3 grund=mix(vec3(.17,.20,.22),vec3(.34,.15,.07),rost)*(.6+.8*rau.b); nn=normalize(nn+vec3(rau.rg-.5,0.)*.7);
    vec3 L=hier(vP)+vec3(.10,.17,.18); float lw=max(0.,dot(nn,normalize(vec3(-.35,-.75,.55)))),gl=pow(max(0.,dot(nn,normalize(vec3(-.25,-.62,.74)))),18.)*(1.-.6*rost); c=grund*(L+.10)*(.30+2.1*lw)+L*gl*1.7+v1*vQ.z*(pow(1.-nn.z,1.6)*.9+.16); o=vec4(min(c,vec3(1.))*al,al); return; }
  else if(k==41){ float u=vL.x;
    if(vQ.w>.5){ // unter Wasser: schwarzes Petrol, von oben wandert gebrochenes Mondlicht herein
      vec2 p=vP; float y=p.y/1080.; float a=N(vec2(p.x*.42+uT*14.,p.y*.10+uT*5.)).r,b=N(vec2(p.x*.31-uT*11.+300.,p.y*.08-uT*4.)).g; float ka=pow(1.-abs(a-b)*2.4,9.)*(1.-y)*(1.-y); vec3 f=mix(v1*.16,v2*.10,sst(0.,.8,y))+v1*ka*.55*max(0.,1.-abs(a-b)*3.); al=vA; o=vec4(f*al,al); return; }
    float y=vL.y*.5+.5; vec3 n=N(vec2(u*420.+vQ.x*600.,y*70.-uT*150.)),m=N(vec2(u*900.+vQ.x*310.,y*210.-uT*330.)); float kamm=.03+.16*N(vec2(u*300.+vQ.x*200.+uT*30.,vQ.x*400.)).g; float d=y-kamm; float e=fwidth(y)*1.5+.004; al=sst(-e,e,d)*sst(0.,.10,u)*(1.-sst(vQ.w>.1?.30:.90,vQ.w>.1?.85:1.,u))*(1.-sst(.86,1.,y+.12*(m.r-.5))); if(al<.01) discard;
    float fad=sst(.52,.74,n.r*.6+m.g*.5),sch=max((1.-sst(.0,.10+.10*m.b,d))*step(.34,m.r+.25*n.b),fad*vQ.y*(1.-sst(.1,.75,y))*.8)+sst(.74,.98,y)*step(.46,m.g)*.6; vec3 L=hier(vP)+vec3(.09,.17,.18); vec3 wa=mix(v1*vQ.z*(1.-sst(.02,.55,d))*(.5+.8*n.g),v2,.45)*(.5+L)+v2*L*.6; float gl=pow(sst(.44,.80,m.b*.55+n.b*.5),4.);
    c=mix(wa+gl*L*.7,v0*(L*.85+.06),clamp(sch,0.,1.)); al*=vA*mix(.95,1.,sch); o=vec4(min(c,vec3(1.))*al,al); return; }
  else if(k==27){ // Pinselstrich: q = Zufall, Zerfall, wie trocken, Anteil Tusche (-1: nur das Licht darüber)
    float u=vL.x,v=vL.y*.5+.5,weg=vQ.y,rau=vQ.z,wo=N(vec2(u*330.+vQ.x*61.,v*90.)).b; float haar=borste(v*26.+wo*.9,u,vQ.x)*.55+borste(v*71.,u,vQ.x+9.)*.45; // Haare des Pinsels: innen und hinten trocken
    float voll=1.20-(1.-v)*(.72+.50*rau)*mix(1.4,.85,u)-pow(1.-u,1.6)*(.45+.35*rau)-sst(.90,1.,u)*.35-weg*(1.2+.5*(1.-u)); float s=voll-haar; s=max(s,(sst(.88,.91,v)*(1.-sst(.985,1.,v+.03*wo))-.5)*max(0.,.6-weg*1.5-pow(1.-u,3.)*.5)); if(s<=0.) discard; // Die Schneide selbst hält am längsten
    float deck=sst(0.,.05,s),kante=sst(.90,.94,v+.05*(haar-.5))*sst(1.05,.55,weg*1.4),farbe=sst(vQ.w*.62-.02,vQ.w*.62+.02,v-.16*(1.-u)+.42*(haar-.5));
    if(vQ.w<0.){ c=(v0*kante*1.0+v1*sst(.45,.95,v)*(.25+.5*haar))*deck; }
    else { vec3 q=mix(v2,v1*(.55+.45*sst(.3,1.,v)),farbe); q=mix(q,mix(v1,v0,.6),step(.80,v+.34*(haar-.5))*farbe); q=mix(q,v0,kante); al=deck*vA; o=vec4(min(q,vec3(1.))*al,al); return; } }
  o=vec4(c*vA,1.); }`;

export const FS_BLUR = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec2 uDir; void main(){ vec3 c=texture(uC,v).rgb*.196; for(int i=1;i<=4;i++){ float f=float(i)*1.5; float w=i==1?.175:i==2?.121:i==3?.066:.028; c+=(texture(uC,v+uDir*f).rgb+texture(uC,v-uDir*f).rgb)*w; } o=vec4(c,1.); }`;
/** Legt den Rauch aus halber Auflösung über das Bild. */
export const FS_LAGE = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uC; void main(){ o=texture(uC,v); if(o.a+o.r+o.g+o.b<=0.) discard; }`;
export const FS_COPY = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec2 uDir; void main(){ vec3 c=texture(uC,v+uDir).rgb+texture(uC,v-uDir).rgb+texture(uC,v+vec2(uDir.x,-uDir.y)).rgb+texture(uC,v+vec2(-uDir.x,uDir.y)).rgb; o=vec4(min(c*.25,vec3(4.)),1.); }`;
export const FS_POST = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uI,uA,uB1,uB2,uB3,uR; uniform vec4 uCam; uniform vec3 uCam2; uniform vec4 uImpact; uniform float uVorn; uniform vec3 uVornC; uniform vec3 uImpC; uniform vec4 uHieb[2]; uniform float uHiebT; uniform vec4 uSchnitt[2]; uniform vec4 uWave[4]; uniform float uFade,uDark,uAb,uWinkel,uGrau,uNachK,uRest; uniform int uArt; uniform vec4 uGegen,uStille; uniform sampler2D uNach; uniform vec3 uNachC;${SCHLAG}/** Was vom Einschlagbild noch steht, wenn es verbrennt: 1 Papier, 0 Welt. b ist der glühende Rand. Ein Schnitt reißt das Blatt entlang der Klinge auf. */
float brennt(vec2 p,out float b){ vec2 d=p-uImpact.xy, n=vec2(-sin(uWinkel),cos(uWinkel)); float L=uArt==1||uArt==0?length(vec2(dot(d,n)*1.7,dot(d,vec2(n.y,-n.x))*.42)):length(d*vec2(1.,1.2));
  float f=(rr(p*.55+uImpact.w*600.)-.5)*430.+(rb(p*1.4+uImpact.w*200.)-.5)*150.+(rr(p*4.)-.5)*34., k=L+f-1750.*(1.-uRest)*(1.-.35*uRest)-40.; b=exp(-max(k,0.)/13.)*step(-3.,k)+.35*exp(-abs(k)/60.)*step(0.,-k); return step(0.,k); }
float eigen(vec2 q){ return 1.-sst(.022,.05,abs(texture(uI,q).a-.42)); } // Kennung des schlagenden Helden, siehe sprite() in gl.ts
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); float riss=0.; for(int i=0;i<2;i++) if(uSchnitt[i].w>.05){ vec2 e=vec2(cos(uSchnitt[i].z),sin(uSchnitt[i].z)),n=vec2(-e.y,e.x); float h=dot(p-uSchnitt[i].xy,n),g=uSchnitt[i].w*.13; riss=max(riss,(1.-sst(g*.75,g,abs(h)))*clamp(g*.4-.3,0.,1.)); p-=sign(h)*(e*uSchnitt[i].w+n*g); }
  p=(p-uCam.xy-uCam2.xy)/uCam.z+uCam.xy; vec2 q=vec2(p.x/1920.,1.-p.y/1080.); if(uImpact.z<=0.||uRest>0.) for(int i=0;i<4;i++) if(uWave[i].w>0.){ vec2 d=p-uWave[i].xy; d.y*=1.25; float r=length(d)+.01,x=(r-uWave[i].z)/70.; float f=exp(-x*x)*uWave[i].w; q-=vec2(d.x,-d.y/1.25)/r*f*vec2(1./1920.,1./1080.); }
  float aus=(uImpact.z<=0.||uRest>0.)&&uSchnitt[0].w>.05&&(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:1.; q=clamp(q,vec2(.0005),vec2(.9995));
  vec4 I=texture(uI,q); if(uCam.z>1.004&&(uImpact.z<=0.||uRest>0.)){ vec2 e=vec2(1.1/1920.,1.1/1080.); vec3 w=(texture(uI,q+vec2(e.x,0.)).rgb+texture(uI,q-vec2(e.x,0.)).rgb+texture(uI,q+vec2(0.,e.y)).rgb+texture(uI,q-vec2(0.,e.y)).rgb)*.25; I.rgb=max(I.rgb+clamp(I.rgb-w,-.09,.09)*min(.9,(uCam.z-1.)*7.),0.); } /* herangefahren wird das Bild sonst weich */ vec3 A=texture(uA,q).rgb; if(uAb>.0005){ vec2 s=(q-.5)*uAb; A.r=max(A.r*.6,texture(uA,q+s).r); A.b=max(A.b*.6,texture(uA,q-s).b); I.r=mix(I.r,texture(uI,q+s).r,.8); I.b=mix(I.b,texture(uI,q-s).b,.8); } vec3 hof=texture(uB1,q).rgb*.22+texture(uB2,q).rgb*.16+texture(uB3,q).rgb*.10, a=A+hof*(1.-.65*(1.-min(1.,abs(I.a-.5)*4.))); /* der weiche Hof leuchtet um die gezeichneten Figuren, nicht über ihnen: Sie bleiben dunkel in ihrer Aura */
  if(uGegen.w>0.){ float f=sst(.15,.4,I.a)*uGegen.w*(1.-sst(uGegen.z*.6,uGegen.z,length(p-uGegen.xy))); a*=(1.-.62*f)*(1.-.42*uGegen.w*(1.-sst(uGegen.z*.5,uGegen.z,length(p-uGegen.xy)))*(1.-f)); I.rgb*=1.-.12*f; } // Licht steht hinter dem Getroffenen. Er selbst wird kaum dunkler, sonst ist von Held und Boss nur ein schwarzer Fleck zu sehen
  float hf=1.-min(1.,abs(I.a-.5)*4.); a*=mix(1.,1./(1.+4.5*max(a.r,max(a.g,a.b))),hf); /* Feuerschein legt sich nicht als Schleier über gezeichnete Figuren */ if(uVorn>0.){ vec2 e=vec2(3./1920.,3./1080.); float innen=min(eigen(q+vec2(e.x,0.)),eigen(q+vec2(e.x*.5,e.y*.8))), um=eigen(q+vec2(e.x,0.))+eigen(q-vec2(e.x,0.))+eigen(q+vec2(0.,e.y))+eigen(q-vec2(0.,e.y)), f=eigen(q)*sst(.9,1.7,um)*uVorn /* der weiche Rand anderer Figuren hat zufällig dieselbe Deckkraft, nur Flächen zählen */, rand=f*(1.-innen)*(.35+.65*sst(.35,.6,texture(uR,q*vec2(3.1,2.3)).r)); a*=1.-.90*f; I.rgb=mix(I.rgb*(1.-.12*f),mix(uVornC,vec3(1.),.35),rand*.85); } // Der schlagende Held steht klar vor dem Feuer, die Kante nur dort, wo er hinschlägt
  vec3 c=1.-(1.-clamp(I.rgb,0.,1.))*exp(-a*1.15);
  if(uStille.w>0.){ float n=max(hf,1.-sst(uStille.z*.5,uStille.z,length(p-uStille.xy))*1.); float gr=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(gr)*vec3(.07,.06,.12),uStille.w*(1.-n)); c*=1.-.55*uStille.w*(1.-hf)*n; } // Stille vor dem Schlag: nur er glimmt noch
  if(uImpact.z>0.&&uRest<=0.) c=schlag(c,I,max(A.r,max(A.g,A.b)),p,q);
  else if(uRest>0.&&uImpact.z>0.){ float b; float m=brennt(p,b); if(m>0.) c=schlag(c,I,0.,p,q)*(1.-.75*b); c+=mix(uImpC,vec3(1.,.93,.80),.35+.5*sst(.5,1.,b))*b*b*1.7*(.5+.5*step(.5,uRest)); } // Das Blatt verbrennt vom Einschlag her, dahinter steht die echte Welt
  else { if(uGrau>0.){ float hoch=max(c.r,max(c.g,c.b)); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.92,.94,1.06),uGrau*(1.-hf)*(1.-sst(.9,1.3,hoch)*.3)); }
    if(uNachK>0.){ float na=texture(uNach,vec2(p.x/1920.,1.-p.y/1080.)).a, f=sst(.15,.4,na)*uNachK; c=mix(c,c*.25+uNachC*.42,f*.85); } } // Nachbild auf der Netzhaut
  c=mix(c*aus,mix(uImpC,vec3(1.),.8),riss);
  o=vec4(c*uFade*(1.-uDark),1.); }`;
