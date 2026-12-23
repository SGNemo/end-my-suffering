/** GLSL. Die Formeln stammen aus dem abgenommenen Look-Clip (schwarzer Stich, Farbe kommt nur mit dem Licht). */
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

export const FS_WORLD = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uC,uD,uN; uniform float uT,uDim; uniform vec3 uTint; ${LIGHTS}
uniform int uNS; uniform vec4 uS[${MAX_SHADOWS}]; uniform vec4 uDecal[4];
void main(){ vec2 uv=vec2(v.x,1.-v.y), p=uv*vec2(1920.,1080.);
  vec3 E=texture(uC,uv).rgb*.5, D=texture(uD,uv).rgb, n1=texture(uN,p/1024.).rgb;
  vec3 img=E*(1.-.52*uDim)*vec3(1.,1.,1.+.1*uDim), LL=lit0(p);
  img+=img*LL*2.3*(.75+.5*n1.r)*uTint+LL*.035;
  float LM=clamp(max(LL.r,max(LL.g,LL.b)),0.,3.)*(.85+.3*n1.g);
  for(int i=0;i<4;i++) if(uDecal[i].w>0.){ vec2 q=(p-uDecal[i].xy)/vec2(uDecal[i].z,uDecal[i].z*.41); float n=texture(uN,q*.15+uDecal[i].xy*.01).r; float a=sst(0.,.08,n*.9-length(q)*.75+.02)*uDecal[i].w; img=mix(img,vec3(.22,.01,.03),a*.85); }
  float fo=texture(uN,vec2(p.x*.42+uT*14.,p.y+uT*2.)/1024.).g, fa=sst(.5,.95,fo)*.20*(1.-.35*uDim)*(.35+.65*sst(700.,200.,p.y)); img=mix(img,vec3(.13,.19,.30),fa);
  float sm=0.; for(int i=0;i<uNS;i++){ vec2 q=(p-uS[i].xy)/vec2(uS[i].z,uS[i].z*.4); sm=max(sm,(1.-sst(.82,1.12,length(q)))*uS[i].w); } img*=1.-.72*sm;
  float g=dot(img,vec3(.3,.5,.2)), tn=clamp(g*2.6-.27,0.,1.1);
  float w=max(sst(-.12,.12,tn*.85-D.g)*sst(0.,.10,tn)*.75, sst(-.12,.12,(tn-.62)*1.2-D.b)*.5); w=max(w,D.r*(.30+.70*clamp(g*3.2,0.,1.)));
  float k=sst(.10,.75,LM); vec3 ink=NACHT+WELT*w*(.30*(1.-.45*uDim)+.5*clamp(LM,0.,1.))*(1.-.8*sm);
  o=vec4(ink*(1.-k*.80)+clamp(img*1.25,0.,1.)*(.80+.35*w)*k,0.); }`;

/** Figuren: Mitte = Fußpunkt, Drehung, Stauchung, Spiegelung. */
export const VS_SPR = `#version 300 es
uniform vec2 uPos,uAnk,uSize,uAt,uAtlas,uScl; uniform float uRot,uFlip; out vec2 v,vP; out vec2 vL;
void main(){ vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); vec2 q=(c*uSize-uAnk)*uScl; q.x*=uFlip; float s=sin(uRot),k=cos(uRot); q=vec2(q.x*k-q.y*s,q.x*s+q.y*k);
  vP=uPos+q; vL=c*uSize; v=(uAt+c*uSize)/uAtlas; gl_Position=vec4(vP/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
export const FS_FIG = `${HEAD}
in vec2 v,vP,vL; out vec4 o; uniform sampler2D uC,uD,uN,uR; ${LIGHTS}
uniform float uDim,uHi,uWh,uDie,uAl,uFlip,uLeft; uniform vec4 uTintC; uniform vec3 uRim; uniform int uMode; uniform vec2 uSize;
void main(){ vec3 D=texture(uD,v).rgb, rgb=texture(uC,v).rgb, N=texture(uN,v).rgb; float a=D.r,ol=D.g;
  vec3 n=vec3((N.r*2.-1.)*uFlip,N.g*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
  float gl=step(.6,rgb.g)*step(.12,rgb.g-rgb.r)*step(rgb.b,rgb.g*.56)*a;
  float nz=0.,k_=1.,ed=0.; if(uDie>0.){ nz=texture(uR,vP*2.2/1024.).r*.8+.2*vL.y/uSize.y; k_=sst(uDie*1.15-.02,uDie*1.15+.01,nz); ed=exp(-pow((nz-uDie*1.15-.02)/.035,2.))*ol; }
  if(uMode==1){ vec3 g=ed*vec3(1.,.42,.10)*2.4+gl*.5*uAl*(1.-.4*uDim)*vec3(.35,.8,.08)*step(uDie,0.); g+=clamp(ol-a,0.,1.)*uHi*uRim*(1.-uWh); o=vec4(g*k_,1.); return; }
  vec3 am=(uLeft>.5?vec3(.74,.66,.72):vec3(.70,.80,1.02))*(1.-.62*uDim*(1.-uHi)); vec3 L=lit(n,vP);
  vec3 c=rgb*am+(rgb*1.25+.035)*L*a;
  float tn=clamp(dot(c,vec3(.34,.46,.20))*2.6*(uLeft>.5?1.12:1.)+.05,0.,1.15); tn=tn<.07?0.:tn;
  float wh=max(sst(-.12,.12,tn*.95-D.b),sst(-.12,.12,(tn-.6)*1.5-N.b))*sst(0.,.12,tn);
  float LQ=clamp(max(L.r,max(L.g,L.b)),0.,2.), k=sst(.10,.70,LQ);
  float rim=clamp(ol-texture(uD,v+vec2(1.3,0.)/vec2(textureSize(uD,0))).g,0.,1.)+clamp(ol-texture(uD,v-vec2(1.3,0.)/vec2(textureSize(uD,0))).g,0.,1.)+clamp(ol-texture(uD,v+vec2(0.,1.3)/vec2(textureSize(uD,0))).g,0.,1.)+clamp(ol-texture(uD,v-vec2(0.,1.3)/vec2(textureSize(uD,0))).g,0.,1.);
  vec3 ik=(NACHT+PAPER*wh*(.50+.30*tn+.3*clamp(LQ,0.,1.))*(1.-.45*uDim*(1.-uHi)))*a+min(rim,1.)*.45*PAPER*(1.-.5*uDim);
  c=ik*(1.-k*.85)+clamp(clamp(c,0.,1.)*1.35,0.,1.)*(.75+.40*wh)*k*.92;
  c=mix(c,vec3(.7,1.,.25),gl); c=mix(c,vec3(1.,.97,.9),uWh); c=mix(c,c*.25+uTintC.rgb*.8,uTintC.a); c*=1.-.6*uDie;
  float A=ol*k_*uAl; o=vec4(c*A,A); }`;
/** Der Anime-Held: immer in voller Farbe, heller Außenrand, harte Lichtkante zur nächsten Lichtquelle. */
export const FS_HERO = `${HEAD}
in vec2 v,vP,vL; out vec4 o; uniform sampler2D uC; ${LIGHTS}
uniform float uDim,uHi,uWh,uAl,uGhost; uniform vec4 uTintC; uniform vec3 uRim; uniform int uMode; uniform vec2 uAtlas,uPos;
float al(vec2 d){ return texture(uC,v+d/uAtlas).a; }
void main(){ vec4 T=texture(uC,v); float a=T.a, ol=a; for(int i=0;i<12;i++){ float w=float(i)*.5236; ol=max(ol,al(vec2(cos(w),sin(w))*2.5)); }
  if(uMode==1){ float g=ol; for(int i=0;i<8;i++){ float w=float(i)*.7854; g=max(g,al(vec2(cos(w),sin(w))*5.)*.6); } o=vec4(clamp(g-a,0.,1.)*uHi*uRim,1.); return; }
  vec3 A=a>.001?T.rgb/a:vec3(0.);
  if(uGhost>0.){ float q=a*uGhost,l=dot(A,vec3(.3,.5,.2)); o=vec4(mix(uRim*.35,mix(uRim,vec3(1.),.45),l)*q,q); return; }
  vec3 c=A*(1.-.16*uDim*(1.-uHi)); vec2 c0=vec2(uPos.x,uPos.y-100.); vec3 add=vec3(0.);
  for(int i=0;i<uNL;i++){ vec2 d=uL[i].xy-c0; float r=length(d)+.001,k=clamp(1.-r/(uL[i].z*1.25),0.,1.)*min(uL[i].w,2.2); if(k<.03) continue; vec2 u=r>30.?d/r:vec2(0.,-1.); float e=a*(1.-al(u*4.5))+a*(1.-al(u*9.))*.35; add+=(e*1.25+.10*A)*k*uLC[i]; }
  c+=add*sst(.02,.20,dot(A,vec3(.33))+.12);
  c=mix(vec3(1.,.99,.97)*(1.-.25*uDim*(1.-uHi)),c,a);
  c=mix(c,vec3(1.),uWh); c=mix(c,c*.25+uTintC.rgb*.8,uTintC.a); float q=ol*uAl; o=vec4(min(c,vec3(1.))*q,q); }`;

/** Effekte. Ein Stapel aus Vierecken, `kind` wählt die Form. */
export const VS_FX = `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in vec2 aL; layout(location=2) in float aK; layout(location=3) in vec4 aQ; layout(location=4) in vec3 a0; layout(location=5) in vec3 a1; layout(location=6) in vec3 a2; layout(location=7) in float aA;
out vec2 vL,vP; flat out float vK; flat out vec4 vQ; flat out vec3 v0,v1,v2; flat out float vA;
void main(){ vL=aL; vP=aP; vK=aK; vQ=aQ; v0=a0; v1=a1; v2=a2; vA=aA; gl_Position=vec4(aP/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
export const K = { LINE: 0, GLOW: 1, CRES: 2, FIRE: 3, SWIRL: 4, RING: 5, CRACK: 6, CLOUD: 7, SMOKE: 8, BLOOD: 9, DOME: 10, SHARD: 11 } as const;
export const FS_FX = `${HEAD}
in vec2 vL,vP; flat in float vK; flat in vec4 vQ; flat in vec3 v0,v1,v2; flat in float vA; out vec4 o; uniform sampler2D uR; uniform float uT;
vec3 ramp(float i){ return v2*pow(clamp(i*2.,0.,1.),1.5)*1.1+v1*pow(clamp(i*2.-.7,0.,1.),1.3)*1.5+v0*clamp(i*3.-1.9,0.,1.)*2.6; }
vec3 N(vec2 p){ return texture(uR,p/1024.).rgb; }
void main(){ int k=int(vK+.5); vec3 c=vec3(0.); float al=1.;
  if(k==0){ float len=vQ.x,w=vQ.y; float d=length(vec2(max(0.,max(-vL.x,vL.x-len)),vL.y)); float core=1.-sst(w*.5-.7,w*.5+.7,d); float q=d/vQ.z; c=core*v0*3.2+v1*exp(-pow(d/(w*.9+2.),2.))*1.5+v2*exp(-d/(w*2.2+3.))*(1.-sst(.6,1.,q))*.9; }
  else if(k==1){ c=v0*pow(clamp(1.-length(vL),0.,1.),2.4); }
  else if(k==2){ float R=vQ.x,a0=vQ.y,a1=vQ.z,er=vQ.w; float r=length(vL),th=degrees(atan(vL.y,vL.x)); th=th>150.?th-360.:th; float u=clamp((th-a0)/(a1-a0+.001),0.,1.),ins=step(a0,th)*step(th,a1);
    float tp=clamp((u-.80)/.20,0.,1.),w=R*.58*pow(u,.75)*sqrt(clamp(1.-tp*tp,0.,1.))+1.,n=N(vec2(r*1.7+91.,th*1.1+37.)).b,nb=N(vec2(r*2.5+50.,th*3.)).r; float wob=R*(1.+.05*(n-.5)),vv=w>3.?(r-(wob-w))/max(w,1.):9.;
    float body=sst(0.,.75,vv)*(1.-sst(.97,1.03,vv))*ins,i=body*(.25+.75*pow(u,1.1))*(.45+.85*n),e=exp(-pow((vv-.93)/.045,2.))*ins*sqrt(u),dis=er>0.?sst(er-.12,er+.05,nb*.75+.25*u+.02):1.;
    float I=clamp(i+e*.95,0.,1.15)*dis,tf=exp(-pow((u-.86)/.12,2.))*body*.6; c=ramp(clamp(I+tf*.6*dis,0.,1.2)); }
  else if(k==3){ vec2 q=vL; float t=uT+vQ.x; float n=N(vec2(q.x*70.+400.,q.y*150.-t*330.)).r,n2=N(vec2(q.x*60.+100.,q.y*90.-t*210.)).g; float f=clamp(1.-abs(q.x+(n2-.5)*q.y*1.3)/(pow(clamp(1.-q.y,0.,1.),.7)*.95+.02),0.,1.)*clamp(1.2-q.y*1.15,0.,1.)*sst(-.02,.1,q.y); f=clamp(f*(.5+1.1*n)-.12*q.y,0.,1.); c=ramp(f*1.15); }
  else if(k==4){ float r=length(vL),th=atan(vL.y,vL.x),n=N(vec2(cos(th)*110.+500.+r*.4,sin(th)*110.+500.-uT*260.)).g; float s=pow(.5+.5*sin(th*3.+r*.045+uT*15.+n*3.5),3.)*exp(-pow((r-70.-14.*sin(uT*9.))/48.,2.))*(.35+n); c=ramp(clamp(s*.95,0.,1.))*.75; }
  else if(k==5){ float r=length(vL),n=.7+.6*N(vP*2.).r; c=v0*exp(-pow((r-1.)/vQ.x,2.))*n; }
  else if(k==6){ float n=N(vL*vec2(170.,80.)+vec2(400.+vQ.x,400.)).r,d=length(vL); c=v0*exp(-pow((n-.5)/.035,2.))*clamp(1.-d,0.,1.); }
  else if(k==7){ float n=N(vec2(vP.x*.8+uT*20.+vQ.x,vP.y*1.7+80.)).g; c=v0*sst(.42,.85,n)*exp(-vL.x*vL.x)*clamp(1.-vP.y/290.,0.,1.); }
  else if(k==10){ float r=length(vL),n=N(vP*1.3+uT*40.).g; float ed=exp(-pow((r-.93)/.06,2.)),up=.35+.65*clamp(.5-vL.y*.6,0.,1.); c=v1*(ed*1.3+.10*sst(1.,.3,r)+ed*0.+.22*sst(.55,.9,n)*r)*up*step(r,1.12)+v0*exp(-pow((r-.95)/.022,2.))*up*.8; }
  else if(k==8){ float d=length(vL); float n=N(vL*190.+vec2(500.+vQ.x*131.,500.+vQ.x*57.+uT*60.)).g,n2=N(vL*260.+vec2(300.+vQ.x*31.+uT*40.,300.)).r; al=clamp((1.-d)*1.7,0.,1.)*sst(.30,.62,n*.7+n2*.45-.25*d)*vA; float L=.65+.7*N(vL*190.+vec2(490.+vQ.x*131.,486.+vQ.x*57.+uT*60.)).g-.35*n; o=vec4(v0*L*al,al); return; }
  else if(k==9||k==11){ float len=vQ.x,w=vQ.y; vec2 q=vec2(max(0.,max(-vL.x,vL.x-len)),vL.y); float d=length(q)/(w*.5); if(d>1.) discard; float z=sqrt(1.-d*d); vec2 n=q/(w*.5); float sp=pow(clamp(z*.55-n.y*.75,0.,1.),6.); al=vA*(1.-sst(.86,1.,d)); o=vec4((v0*(.45+.75*z)+vec3(1.,.75,.66)*sp*1.1)*al,al); return; }
  o=vec4(c*vA,1.); }`;

export const FS_BLUR = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec2 uDir; void main(){ vec3 c=texture(uC,v).rgb*.196; for(int i=1;i<=4;i++){ float f=float(i)*1.5; float w=i==1?.175:i==2?.121:i==3?.066:.028; c+=(texture(uC,v+uDir*f).rgb+texture(uC,v-uDir*f).rgb)*w; } o=vec4(c,1.); }`;
export const FS_COPY = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec2 uDir; void main(){ vec3 c=texture(uC,v+uDir).rgb+texture(uC,v-uDir).rgb+texture(uC,v+vec2(uDir.x,-uDir.y)).rgb+texture(uC,v+vec2(-uDir.x,uDir.y)).rgb; o=vec4(min(c*.25,vec3(4.)),1.); }`;
export const FS_POST = `${HEAD} in vec2 v; out vec4 o; uniform sampler2D uI,uA,uB1,uB2,uB3,uR; uniform vec4 uCam; uniform vec3 uCam2; uniform vec3 uImpact; uniform float uFade,uDark;
void main(){ vec2 p=vec2(v.x,1.-v.y)*vec2(1920.,1080.); p=(p-uCam.xy-uCam2.xy)/uCam.z+uCam.xy; vec2 q=vec2(p.x/1920.,1.-p.y/1080.); q=clamp(q,vec2(.0005),vec2(.9995));
  vec4 I=texture(uI,q); vec3 A=texture(uA,q).rgb, a=A+texture(uB1,q).rgb*.22+texture(uB2,q).rgb*.16+texture(uB3,q).rgb*.10;
  vec3 c=1.-(1.-clamp(I.rgb,0.,1.))*exp(-a*1.15);
  if(uImpact.z>0.){ vec2 d=(p-uImpact.xy)*vec2(1.,1.3); float r=length(d),an=atan(d.y,d.x); float k=sst(.55,.62,texture(uR,vec2(an*160.+600.,r*.05+50.)/1024.).b*.55+.35*(1.-clamp(r/1200.,0.,1.))); vec3 bg=mix(vec3(.05,.05,.075),vec3(.97,.93,.84),k); float m=max(A.r,max(A.g,A.b)); vec3 x=mix(bg,vec3(.02,0.,.03),I.a); c=mix(x,vec3(1.,.97,.86),clamp(m-.25,0.,1.)); }
  o=vec4(c*uFade*(1.-uDark),1.); }`;
