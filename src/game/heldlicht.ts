/** Licht und Schatten für die 3D-Figuren (Held und alle Erben von Held3D), damit sie in der fotorealistischen Welt stehen, ohne ihren gezeichneten Stil zu verlieren:
 *  Jedes Licht der Szene legt eine harte, helle Anime-Fläche auf die zugewandte Seite, die abgewandte wird tiefer, am Rand läuft eine Lichtkante. Dazu der Schlagschatten aus dem echten Umriss.
 *  Die Richtungen stehen in einem zweiten Bild je Blatt (`form` an der Leinwand, gezeichnet in tusche.ts): Rot rechts, Grün oben, Blau zum Betrachter. */
export type Zeichnung = HTMLCanvasElement & { /** Zeichnet die Richtungen in dieselbe Leinwand. Nur gültig, bis die Figur neu gezeichnet wird. */ form?: (() => HTMLCanvasElement) | undefined; /** Nur die Figur wirft Schatten, nicht der gemalte Bogen oder die Schraffur (Wischbilder). */ eng?: boolean; /** Plastische Figur aus einer fertigen Zeichnung (`bossblatt.ts`): ihre Farben bleiben, das Licht färbt sie nur (`maleLicht`). Ohne `form` gilt das Bild als Foto eines Gegenstands (`FS_HERO`): nur Licht, keine gezeichnete Kante. */ gemalt?: boolean };

/** Wird in FS_HERO eingesetzt. c: Farbe unter dem Licht, A: Farbe der Figur, P: Bildpunkt auf dem Schirm, M: Mitte der Figur. */
export const FORMLICHT = `
uniform sampler2D uF; uniform float uForm;
vec3 formlicht(vec3 c,vec3 A,vec2 uv,vec2 P,vec2 M,float flip){ vec4 t=texture(uF,uv); if(t.a<.02) return c; vec3 n=t.rgb/t.a*2.-1.; n.x*=flip; n=length(n)<.3?vec3(0.,0.,1.):normalize(n);
  vec3 hell=vec3(0.),kante=vec3(0.); float best=0.,schatt=0.; vec3 rund=vec3(0.);
  for(int i=0;i<uNL;i++){ vec2 m=uL[i].xy-M; float w=length(m); float k=pow(clamp(1.-w/(uL[i].z*1.35),0.,1.),1.2)*min(uL[i].w,2.4)*sst(45.,150.,w); if(k<.03) continue;
    vec3 l=normalize(vec3(uL[i].x-P.x,P.y-uL[i].y,70.+.18*w)); float d=dot(n,l), auf=sst(.36,.41,d), voll=sst(.74,.78,d), r=sst(.46,.56,1.-n.z)*sst(.30,.40,dot(normalize(n.xy+1e-4),normalize(l.xy+1e-4)));
    vec3 F=mix(uLC[i],vec3(max(uLC[i].r,max(uLC[i].g,uLC[i].b))),.34); /* Farbiges Licht bringt immer etwas Weiß mit: In reinem Rot wäre von Blau und Gold des Stoffs nichts mehr zu sehen */
    hell+=F*k*(auf*.72+voll*.38); kante+=uLC[i]*k*r; rund+=F*k; if(k>best){ best=k; schatt=1.-auf; } }
  float tief=min(best,1.)*schatt; c*=1.-.4*tief; vec3 g=(A*2.5+.035)*hell*1.25+(A*1.2+.010)*rund*.55+(A*.6+.42)*kante*1.2; // Grundfarbe bleibt erkennbar, nur die Kante darf fast weiß werden
  return c+g/(1.+.42*max(g.r,max(g.g,g.b))); }
/** Für plastische Figuren aus fertigen Zeichnungen (uForm 2): Ihre Farben, Schatten und Falten sind schon gemalt und bleiben immer erkennbar. Das Licht färbt sie nur und modelliert die gedrehte Form, die Kante leuchtet nur auf der Lichtseite. */
vec3 maleLicht(vec3 A,vec2 uv,vec2 P,vec2 M,float flip){ vec4 t=texture(uF,uv); vec3 n=t.a<.02?vec3(0.,0.,1.):t.rgb/t.a*2.-1.; n.x*=flip; n=length(n)<.3?vec3(0.,0.,1.):normalize(n);
  vec3 L=vec3(0.),kante=vec3(0.); for(int i=0;i<uNL;i++){ vec2 m=uL[i].xy-M; float w=length(m); float k=pow(clamp(1.-w/(uL[i].z*1.35),0.,1.),1.2)*min(uL[i].w,2.4)*sst(45.,150.,w); if(k<.03) continue;
    vec3 l=normalize(vec3(uL[i].x-P.x,P.y-uL[i].y,90.+.25*w)), f=mix(uLC[i],vec3(max(uLC[i].r,max(uLC[i].g,uLC[i].b))),.38); float d=dot(n,l); L+=f*k*(.18+.62*sst(-.05,.35,d)+.45*sst(.55,.70,d));
    kante+=uLC[i]*k*sst(.40,.62,1.-n.z)*sst(.25,.55,dot(normalize(n.xy+1e-4),normalize(l.xy+1e-4))); }
  L/=1.+.62*max(L.r,max(L.g,L.b)); kante/=1.+.8*max(kante.r,max(kante.g,kante.b)); return A*(.62+1.15*L)+(A*1.1+.17)*kante*1.15; }
`;

/** Schlagschatten: der Umriss, vom Licht weg auf den Boden gelegt. uFuss: Fuß am Boden, uHoch: Höhe über dem Boden, uAchse: wohin die Höhe fällt (Bildpunkte je Bildpunkt Höhe). */
export const VS_WURF = `#version 300 es
uniform vec2 uFuss,uAchse,uAnk,uSize; uniform vec4 uRect; uniform float uHoch,uScl,uSpieg; out vec2 v; out float h; out vec2 w;
void main(){ vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1), q=(c*uSize-uAnk)*uScl; v=uRect.xy+c*uRect.zw; q.x*=uSpieg; float o=-q.y+uHoch; h=o; vec2 p=uFuss+vec2(q.x,0.)+uAchse*o; w=p; gl_Position=vec4(p/vec2(960.,-540.)+vec2(-1.,1.),0.,1.); }`;
export const FS_WURF = `#version 300 es
precision highp float; in vec2 v; in float h; out vec4 o; uniform sampler2D uC; uniform float uK,uNah; uniform vec2 uWeich;
void main(){ float weit=clamp(h/420.,0.,1.), a=0.; if(uWeich.x<=0.) a=textureLod(uC,v,1.2+3.2*weit).a; else { vec2 d=uWeich*(3.+34.*weit); for(int i=0;i<16;i++){ float w=float(i)*2.4,q=sqrt(float(i)/15.); a+=texture(uC,v+d*q*vec2(cos(w),sin(w))).a; } a/=16.; if(uNah>0.) a*=1.-smoothstep(uNah*.3,uNah,h); else a*=.25+.75*smoothstep(0.,110.,h); } o=vec4(vec3(.004,.004,.012)*0.,a*uK*(1.-.72*weit)*step(-14.,h)); }`;
