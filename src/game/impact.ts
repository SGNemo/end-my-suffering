/** Impact-Frames: je Waffe und je Element ein eigenes Bild, gerechnet im letzten Durchgang (FS_POST).
 *  Blatt (uImpact.z): 1 und 2 zeigt jeder schwere Treffer. 3 (steht) und 4 (frisst sich weiter, uHiebT 0..1) kommen nur beim Finale dazu: kritischer Hieb, letztes Glied einer langen Kette.
 *  Der Held bleibt farbig, alle anderen Figuren sind Silhouetten. uWinkel ist die Richtung des Hiebs. */
export const BILD = { tusche: 0, schere: 40, netz: 37, schwert: 1, schaufel: 2, besen: 3, blitz: 4, feuer: 5, blut: 6, gift: 7, glocke: 8, glas: 9, lebkuchen: 10, noten: 11, gold: 12, sand: 13, schloss: 14, stille: 15, rose: 16, zange: 17, kralle: 18, gas: 19, faden: 22, dreizack: 20, eis: 21, haken: 24, rad: 23, flasche: 27, striche: 28, horn: 29, stachel: 33, kreise: 34, muehlstein: 35, schwinge: 38, schaedel: 30, schwestern: 32, kugel: 31, riese: 36 } as const;
export type Bild = keyof typeof BILD;

export const SCHLAG = `
const vec3 PAPIER=vec3(.97,.95,.90), TINTE=vec3(.025,.02,.045);
float rr(vec2 p){ return texture(uR,p/1024.).r; } float rb(vec2 p){ return texture(uR,p/1024.).b; }
float hz(float n){ return fract(sin(n*127.1+uImpact.w*31.7)*43758.5453); }
/* Zackenlinie aus geraden Stücken */
float knick(float x,float k){ float i=floor(x); return mix(hz(i+k*13.),hz(i+1.+k*13.),x-i); }
/* Verästelte Linien, die vom Einschlag nach außen laufen: n Strahlen, b Breite in der Mitte, z wie zackig, weit wie lang */
float zacken(vec2 d,float n,float b,float z,float weit){ float r=length(d)+1., a=atan(d.y,d.x)/6.2832*n, m=0.;
  for(int i=-1;i<2;i++){ float c=floor(a)+float(i), k=mod(c,n), lang=weit*(.35+.75*hz(k+9.)), ziel=c+.5+.5*(hz(k)-.5)+z*.72*(knick(r/(70.+60.*hz(k+4.)),k)-.5)+z*.22*(knick(r/23.,k+31.)-.5);
    float w=b*(1.-r/lang)*(.75+.5*hz(floor(r/60.)+k*3.)); if(w>0.) m=max(m,1.-sst(w-1.2,w+1.2,abs(a-ziel)/n*6.2832*r));
    for(int j=0;j<2;j++){ float s=hz(k+19.+float(j)*7.), ab=lang*(.16+.34*s), q=r-ab; if(q<0.||q>lang*.42) continue; float zw=ziel+(s>.5?1.:-1.)*q/(q+260.)*(.75+.4*s)+z*.35*(knick(r/31.,k+60.+float(j)*9.)-.5), u=b*.45*(1.-q/(lang*.42)); m=max(m,1.-sst(u-1.1,u+1.1,abs(a-zw)/n*6.2832*r)); } } return m; }
/* Große eckige Brocken, die auf die Kamera zufliegen. x Fläche, y Kante */
vec2 brocken(vec2 d,float weit,float von,float bis){ vec2 o=vec2(0.); for(int i=0;i<7;i++){ float f=float(i)+20., w=mix(von,bis,hz(f)), t=hz(f+3.)*6.3, s=(16.+74.*hz(f+5.)*hz(f+6.))*(.7+.5*weit); vec2 k=d-vec2(cos(w),sin(w))*(190.+520.*hz(f+1.))*weit; k=mat2(cos(t),-sin(t),sin(t),cos(t))*k;
    float e=-1e4; for(int j=0;j<6;j++){ float g=(float(j)+.6*hz(f*3.+float(j)))*1.0472; e=max(e,dot(k,vec2(cos(g),sin(g)))-s*(.62+.5*hz(f*5.+float(j)*3.))); } if(e<0.){ vec2 l=d-vec2(cos(w),sin(w))*(190.+520.*hz(f+1.))*weit; float rau=rr(k*2.2+f*90.)-.5; // Felsbrocken aus Flächen: eine im Licht mit trockenem Strich, der Rest Tinte, dazu eine Kante
      float licht=-dot(l,vec2(.55,.83))+s*.05+rau*s*.30, strich=step(.40,rb(vec2(dot(l,vec2(.83,-.55))*6.+f*50.,dot(l,vec2(.55,.83))*.35))); o=vec2(1.,max(step(0.,licht),step(-2.5,e)*step(-s*.4,licht))); } } return o; }
vec3 schlag(vec3 bild,vec4 I,float m,vec2 p,vec2 q){
  vec2 d=p-uImpact.xy, e=vec2(cos(uWinkel),sin(uWinkel)), nr=vec2(-e.y,e.x); float ph=uImpact.z, s=uImpact.w, r=length(d*vec2(1.,1.25)), an=atan(d.y*1.25,d.x)/6.2832, l=dot(d,e), h=dot(d,nr), g=1.-clamp(r/1500.,0.,1.);
  float fig=sst(.15,.4,I.a), held=(1.-min(1.,abs(I.a-.5)*4.))*(1.-sst(.525,.55,I.a)) /* .57: Boss, während das Blatt verbrennt */, gross=ph>3.5?uHiebT:0.; vec3 C=uImpC, x; bool auf=ph>3.5, lang=ph>2.5;
  vec2 px=vec2(nr.x,-nr.y)*vec2(1./1920.,1./1080.)*5.; float rand=clamp(fig*(2.-sst(.15,.4,texture(uI,q+px).a)-sst(.15,.4,texture(uI,q-px).a)),0.,1.); vec3 kontur=mix(C,PAPIER,.45);
  if(uArt==1&&lang||uArt==0&&lang){ // Schwert, stehende Blätter: der Schnitt im Schwarz glüht auf und frisst sich ins Bild
    x=TINTE*.6; float hell=0.,saum=0.,wisch=0.;
    for(int i=0;i<2;i++) if(uHieb[i].w>.5){ vec2 u=vec2(cos(uHieb[i].z),sin(uHieb[i].z)),v_=vec2(-u.y,u.x),w=p-uHieb[i].xy; float L=dot(w,u),H=dot(w,v_);
      float rau=rb(vec2(L*.35+s*700.,H*.9+s*300.)), fein=rr(vec2(L*.05+s*500.,H*3.+40.)), sp=1.-pow(clamp(abs(L)/1500.,0.,1.),1.6), br=(auf?mix(15.,30.,uHiebT):mix(4.,11.,uHiebT))*sp*(i==0?1.:.7), k=br*(.7+.75*rau);
      hell=max(hell,1.-sst(k*.75,k+1.5,abs(H))); saum=max(saum,exp(-abs(H)/(br*(auf?4.2:2.6)+4.))*sp); float weit=(auf?330.:190.)*sp; wisch=max(wisch,sst(.60,.68,fein+.34*(1.-clamp(abs(H)/weit,0.,1.))-.06)*(1.-sst(weit*.55,weit,abs(H)))); }
    x=mix(x,C*(auf?.95:.6),wisch*(auf?.9:.7)); x+=C*saum*(auf?.85:.55); if(auf) x=max(x,C*.16*g); x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.35+1.4*g,0.,1.)); x=mix(x,PAPIER,hell); }
  else if(uArt==1){ // Schwert: erst nur der Schnitt im Schwarz, dann ist das Bild in zwei Hälften geteilt, hell und dunkel, und verrutscht
    float sp=pow(max(0.,1.-abs(l)/1500.),1.3), haar=rr(vec2(l*.05+s*500.,h*3.)), weit=ph<1.5?230.:420., streif=sst(.60,.67,haar+.36*(1.-clamp(abs(h)/weit,0.,1.))-.06)*(1.-sst(weit*.5,weit,abs(h)));
    float br=(ph<1.5?34.:15.)*sp*(.72+.6*rb(vec2(l*.4+s*300.,7.)))+1.5, hell=1.-sst(br*.8,br+1.5,abs(h));
    if(ph<1.5){ x=mix(TINTE*.6,C,streif*.85); x=mix(x,TINTE*.3,fig); x=mix(x,kontur,rand); x=mix(x,PAPIER,hell); }
    else { vec2 v2=q+vec2(e.x,-e.y)*sign(h)*vec2(1./1920.,1./1080.)*26.; float f2=sst(.15,.4,texture(uI,v2).a), oben=step(h,0.); x=mix(TINTE,PAPIER,oben); x=mix(x,mix(C,TINTE,oben),streif*.9); x=mix(x,mix(PAPIER,TINTE,oben),f2); x=mix(x,C*.35+.65,1.-sst(br*2.4,br*2.4+2.,abs(h))); x=mix(x,PAPIER,hell); held=0.; I=texture(uI,v2); held=1.-min(1.,abs(I.a-.5)*4.); } }
  else if(uArt==2){ // Schaufel: die Erde bricht in Keilen aus dem Boden
    vec2 b=d-vec2(0.,78.); float w=atan(b.x,-b.y), R=length(b), keil=0., kern=0.; for(int i=0;i<2;i++){ float n=i==0?4.6:9.3, a=w*n+float(i)*.37, c=floor(a), t=abs(fract(a)-.5)*2., L=(i==0?760.:430.)*(.45+.75*hz(c+float(i)*40.))*(1.-.42*abs(w))*(ph<1.5?.72:1.+.35*gross); float z=L*(1.-t*.92)+26.*(rb(vec2(w*300.,R*.6))-.5); keil=max(keil,step(R,z)*step(abs(w),1.5)); kern=max(kern,step(R,z*.55)*step(abs(w),1.3)); }
    vec2 bo=vec2(b.x,b.y*2.5); float riss=b.y>-14.?zacken(bo,11.,ph<1.5?20.:30.+24.*gross,.55,1500.):0., unten=sst(-10.,10.,b.y); vec2 st=brocken(b,ph<1.5?.62:1.+.5*gross,-2.75,-.4);
    if(ph<1.5){ x=mix(PAPIER,TINTE,max(keil*(1.-kern*.0),riss)); x=mix(x,TINTE,fig); x=mix(x,TINTE,st.x); x=mix(x,PAPIER,st.x*st.y); }
    else if(!lang){ x=TINTE; x=mix(x,C,keil); x=mix(x,PAPIER,kern); x=mix(x,C,riss); x=mix(x,TINTE,fig); x=mix(x,TINTE,st.x); x=mix(x,PAPIER,st.x*st.y); }
    else { float glut=exp(-R/(260.+300.*gross)); x=TINTE*.6+C*glut*(auf?.75:.35)*(.4+.6*unten); x=mix(x,auf?mix(C,PAPIER,sst(.0,1.,glut*1.6)):C,riss); x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.3+1.3*g,0.,1.)); x=mix(x,TINTE*.8,st.x); x=mix(x,C,st.x*st.y); } }
  else if(uArt==3){ // Besen: ein Wirbel aus Ruß und Borstenstrichen, darin Glut
    float dr=an+.26*log(r/90.+.12)+(lang?.05*gross:0.), n=rr(vec2(dr*1024.+s*300.,r*.05+s*90.)), f=rb(vec2(dr*3072.+s*100.,r*.03)), wolke=n*.7+f*.42+.22*(rb(p*.9+s*300.)-.5), russ=sst(.50,.60,wolke+.34*g-.10), auge=1.-sst(60.,110.,r+90.*(n-.5)), funke=step(.80,rb(floor(vec2(dr*150.,r*.05+s*20.))*37.))*step(.55,n)*(1.-sst(.0,.42,length(fract(vec2(dr*150.,r*.05+s*20.))-.5)));
    if(ph<1.5){ x=mix(PAPIER,TINTE,russ*(1.-auge)); x=mix(x,TINTE,fig); x=mix(x,C,rand*.8); }
    else if(!lang){ x=mix(TINTE,C*.78,russ); x=mix(x,PAPIER,max(auge,sst(.74,.80,wolke+.30*g-.04))); x=mix(x,TINTE,fig*.95); x=mix(x,PAPIER,funke*(1.-fig)); }
    else { float faden=sst(auf?.60-.1*gross:.68,auf?.70-.1*gross:.74,wolke+.24*g); x=TINTE*.6; x=mix(x,C*(auf?.95:.6),faden); x=mix(x,PAPIER,max(funke,auf?auge+sst(.80,.88,wolke+.30*g):0.)); x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.35+1.4*g,0.,1.)); } }
  else if(uArt==4){ // Blitz: das ganze Feld als Negativ, dann nur noch die Entladung
    float seil=(rr(vec2(p.y*1.3,s*900.))-.5)*260.*min(1.,abs(d.y)/260.)+(rb(vec2(p.y*2.9,s*500.))-.5)*70., dv=d.y<0.?abs(d.x-seil):1e4, b=ph<1.5?13.:lang?(auf?16.+20.*gross:6.):22., mast=1.-sst(b-1.5,b+1.5,dv), z=max(mast,zacken(d,9.,b*1.25,1.15,ph<1.5?900.:1500.)), schein=exp(-dv/(b*4.))+.8*exp(-r/(lang?200.+260.*gross:240.));
    if(ph<1.5){ float u=dot(I.rgb,vec3(.35,.45,.2))+m*.4; x=PAPIER*(1.-clamp(u*2.6,0.,.94)); x=mix(x,1.-min(I.rgb*2.4,1.),fig*.9); x=mix(x,TINTE,z); }
    else { x=TINTE*(lang?.6:1.)+C*schein*(lang&&!auf?.35:.75); x=mix(x,TINTE*.4,fig); x=mix(x,kontur,rand*(lang?clamp(.35+1.4*g,0.,1.):1.)); x=mix(x,lang&&!auf?C:PAPIER,max(mast,z*(1.-fig))); /* nur der Hauptstrahl läuft über die Figur, sonst verschluckt ihn das Weiß */ } }
  else if(uArt==5){ // Feuer: das Bild verbrennt wie Papier von der Mitte her
    float brand=r-420.*(rr(p*1.15+s*500.)-.5)-150.*(rb(p*1.7+s*200.)-.5), R=ph<1.5?250.:lang?(auf?760.+620.*gross:700.):560., k=brand-R, innen=1.-step(0.,k), glut=exp(-abs(k)/16.), kohle=1.-sst(0.,ph<1.5?70.:150.,k); vec3 heiss=mix(C,vec3(1.,.93,.62),.75);
    float zunge=sst(.42,.62,rr(vec2(p.x*2.1,p.y*.75+s*700.))+.55*(1.-clamp(r/R,0.,1.))-.12), flug=step(.93,rb(floor(p/9.+s*40.)*53.))*(1.-innen)*sst(700.,60.,k);
    if(lang){ x=TINTE*.6; x=mix(x,C*(auf?.8:.35),innen*zunge*(auf?1.:.6)); x+=heiss*glut*(auf?1.:.7); x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.35+1.4*g,0.,1.)); }
    else { x=mix(PAPIER,vec3(.10,.045,.03),kohle); x=mix(x,ph<1.5?TINTE:mix(C,heiss,zunge),innen); x=mix(x,TINTE,fig*(ph<1.5?1.-innen:1.)); if(ph<1.5) x=mix(x,C,rand*innen); x=mix(x,heiss,clamp(glut*1.3-.15,0.,1.)*(1.-fig*.5)); }
    x=mix(x,heiss,flug*.9); }
  else if(uArt==6){ // Blut: alles weiß, nur Silhouetten und ein Spritzer, dann umgekehrt
    vec2 u=d/(length(d)+1.); float vorn=.5+.5*dot(u,e), n=rr(vec2(an*1024.*2.+s*400.,s*77.))*.75+rb(vec2(an*1024.*3.,s*31.))*.35, R=(110.+620.*pow(vorn,1.6)*pow(n,1.7)*1.5)*(ph<1.5?.8:1.+.3*gross), sp=1.-sst(-5.,5.,length(d)-R);
    for(int i=0;i<2;i++){ float zz=i==0?74.:33.; vec2 c=floor((p+s*500.)/zz), f=fract((p+s*500.)/zz)-.5; float a=rb(c*61.+float(i)*300.), w=clamp(1.-length(d)/(520.+760.*vorn),0.,1.); sp=max(sp,1.-sst(-.04,.04,length(f-.25*(vec2(rr(c*17.),rb(c*23.))-.5))-.44*sst(.62,1.,a+.5*w*vorn-.12)*w)); }
    vec3 rot=mix(C,vec3(.55,0.,.02),.35);
    if(ph<1.5){ x=mix(PAPIER,rot,sp); x=mix(x,TINTE,fig); }
    else if(!lang){ x=mix(rot,PAPIER,sp); x=mix(x,TINTE,fig); }
    else { x=mix(TINTE*.6,rot*(auf?1.1:.75),sp); x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.35+1.4*g,0.,1.)); } }
  else if(uArt==7){ // Gift: Tinte läuft in Wasser auseinander
    vec2 u=p*.17+s*400., w=vec2(rr(u)-.5,rr(u*1.1+vec2(310.,170.))-.5)*620.; w+=vec2(rr((p+w)*.4+77.)-.5,rr((p+w)*.4+500.)-.5)*120.; float n=rr((p+w)*.16+s*200.), f=n*1.15+.75*(1.-r/(ph<1.5?620.:lang?(auf?980.+420.*gross:900.):980.))-.62, tinte_=sst(.0,.035,f), saum=exp(-pow(f/.05,2.)), ringe=sst(.80,.98,sin(f*(lang?46.:62.))*.5+.5)*tinte_;
    if(ph<1.5){ x=mix(PAPIER,TINTE,tinte_); x=mix(x,C,saum*.95); x=mix(x,C*.75,ringe*.55); x=mix(x,TINTE,fig*(1.-tinte_)); x=mix(x,kontur,rand*tinte_); }
    else if(!lang){ x=mix(TINTE,C*.82,tinte_); x=mix(x,PAPIER,saum); x=mix(x,TINTE,ringe*.7); x=mix(x,TINTE,fig); }
    else { x=TINTE*.6+C*saum*(auf?1.:.6); x=mix(x,C*(auf?.95:.5),ringe); x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.35+1.4*g,0.,1.)); } }
  else if(uArt==8){ // Glocke: Der Schlag steht als Ringe in der Luft, der Boden springt
    float w=an*6.2832, zitt=26.*sin(w*9.+s*20.)+34.*(rr(vec2(an*2048.,s*300.))-.5), R=length(d*vec2(1.,1.15))+zitt*sst(60.,500.,r), ring=0., weit=ph<1.5?760.:1500.;
    for(int i=0;i<6;i++){ float q=(ph<1.5?90.:150.)*pow(1.62,float(i)), b=(ph<1.5?15.:26.)*(1.+.35*float(i))*(.55+.8*rb(vec2(an*1024.*2.+float(i)*200.,s*60.))); ring=max(ring,(1.-sst(b-1.5,b+1.5,abs(R-q)))*step(q,weit)); }
    float kern=1.-sst(ph<1.5?70.:120.,ph<1.5?74.:126.,R), spr=zacken(vec2(d.x,d.y*2.2),13.,ph<1.5?12.:20.,.8,1400.)*sst(-10.,30.,d.y), strich=sst(.55,.60,rb(vec2(an*1024.*2.+s*300.,R*.02+s*90.))*.7+.3*g);
    if(ph<1.5){ x=mix(PAPIER,TINTE,max(max(ring,spr),kern)); x=mix(x,C,strich*.55*(1.-ring)*(1.-kern)); x=mix(x,TINTE,fig); x=mix(x,PAPIER,rand*.9); }
    else { x=mix(TINTE,C*.8,strich*.8); x=mix(x,PAPIER,max(max(ring,kern),spr)); x=mix(x,TINTE,fig*.96); x=mix(x,C,rand); } }
  else if(uArt==9){ // Glas: Das Bild selbst ist gesprungen, jede Scherbe zeigt ein anderes Stück davon
    vec2 z=vec2(an*17.,log(r/46.+1.)*2.7), c0=floor(z), best=vec2(0.); float d1=9.,d2=9.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 c=c0+vec2(float(i),float(j)), k=vec2(mod(c.x+17.,17.),c.y); vec2 o=c+.5+.75*(vec2(hz(k.x*7.+k.y*13.),hz(k.x*11.+k.y*5.+3.))-.5)-z; float l=dot(o,o); if(l<d1){ d2=d1; d1=l; best=k; } else d2=min(d2,l); }
    float kante=1.-sst(.02,.075,(sqrt(d2)-sqrt(d1))*clamp(r/160.,.35,3.)), a=hz(best.x*3.+best.y*29.); vec2 v2=q+(vec2(a,hz(best.x+best.y*41.))-.5)*vec2(.09,.13)*(ph<1.5?.5:1.); vec4 I2=texture(uI,v2); float f2=sst(.15,.4,I2.a), hell=step(ph<1.5?.52:.66,a), ton=step(.82,hz(best.x*19.+best.y*3.)), kern=1.-sst(26.,30.,r);
    x=mix(TINTE,PAPIER,hell); x=mix(x,C,ton); x=mix(x,mix(mix(PAPIER,C,.35),TINTE,max(hell,ton)),f2); x=mix(x,ph<1.5?TINTE:PAPIER,kante); x=mix(x,PAPIER,kern); held*=1.-sst(500.,200.,r)*.0; }
  else if(uArt==13){ // Sandmann: ein Lid aus Sandkörnern schließt sich um den Einschlag, zuletzt bleibt nur ein Spalt
    float hoch=(ph<1.5?300.:64.)*(1.-pow(clamp(abs(d.x)/(ph<1.5?940.:1250.),0.,1.),2.)), k=abs(d.y+.05*abs(d.x)-14.)-hoch, korn=rb(floor(p/3.)*3.7+s*300.), innen=step(k/(ph<1.5?230.:150.)+.02,korn-.5), strahl=sst(.60,.66,rr(vec2(an*1024.*2.+s*300.,r*.04))+.22*g), wimper=step(0.,k)*step(k,130.*rb(vec2(an*1024.*3.,s*90.)))*step(.62,rb(vec2(an*1024.*4.+40.,s*60.)));
    x=mix(TINTE,ph<1.5?PAPIER:C,innen); x=mix(x,ph<1.5?C*.62:PAPIER,innen*strahl*(ph<1.5?.8:1.)); x=mix(x,C*.55,wimper*(1.-innen)); x=mix(x,TINTE,fig*innen); x=mix(x,C*.8,rand*(1.-innen)); }
  else if(uArt==22){ // Marionette: gespannte Fäden von oben zerschneiden das Bild in Streifen, die gegeneinander verrutscht sind, im Einschlag laufen sie zusammen
    float t2=clamp((d.y+620.)/620.,0.,1.), eng=mix(1.,ph<1.5?.16:.05,t2*t2), u=d.x/max(eng,.02)/(ph<1.5?210.:150.)+.5, nr2=floor(u), f=abs(fract(u)-.5)*2., br=(ph<1.5?.05:.10)+.05*hz(nr2+3.), weit=1.-sst(5.,6.,abs(nr2)), oben=1.-sst(-6.,26.,d.y);
    float fad=sst(1.-br-.02,1.-br,f)*weit*oben, st2=step(.5,hz(nr2*7.+floor(ph)*3.))*weit*oben, dreh=rb(vec2(d.y*.9+nr2*90.,f*40.)), knoten=1.-sst(0.,3.,length(d*vec2(1.,1.3))-(ph<1.5?34.:58.)-14.*rb(vec2(an*1024.,s*90.))), wehe=sst(.62,.68,rb(vec2(d.x*2.4+s*300.,d.y*.05+s*60.))*.8+.26*g)*step(0.,d.y);
    x=mix(ph<1.5?PAPIER:TINTE,ph<1.5?C:C*.55,st2*.85); x=mix(x,ph<1.5?TINTE:C,wehe*.8); x=mix(x,ph<1.5?TINTE:PAPIER,fad*step(.28,dreh)); x=mix(x,ph<1.5?TINTE:PAPIER,knoten); x=mix(x,ph<1.5?TINTE:mix(TINTE,PAPIER,held*.0),fig); x=mix(x,kontur,rand*step(1.5,ph)); }
  else if(uArt==14){ // Blaubart: das Schlüsselloch steht riesig im Schwarz, dahinter ist es hell
    vec2 u=d/(ph<1.5?1.:2.1)+vec2(0.,40.); float kopf=length(u)-118., bart=max(abs(u.x)-(40.+.24*max(u.y,0.)),max(-u.y,u.y-300.)), k=min(kopf,bart), auf_=1.-sst(-1.5,1.5,k), schein=exp(-max(k,0.)/90.), linie=sst(.71,.74,rr(vec2(p.x*3.+s*400.,p.y*.035))+.12*exp(-max(k,0.)/200.));
    x=mix(TINTE,C*.75,linie*exp(-max(k,0.)/420.)); x+=C*schein*.35; x=mix(x,ph<1.5?PAPIER:mix(C,PAPIER,.12),auf_); x=mix(x,TINTE,fig*auf_); x=mix(x,mix(C,PAPIER,.3),rand*(1.-auf_)*clamp(.3+g,0.,1.)); x=mix(x,ph<1.5?C:PAPIER,(1.-sst(2.,4.5,abs(k)))); }
  else if(uArt==15){ // Gevatter Tod: Schwarz und eine einzige weiße Linie. Sonst nichts.
    float sp=1.-pow(clamp(abs(d.x)/(ph<1.5?1500.:420.),0.,1.),1.5), z=(1.-sst(1.6*sp,1.6*sp+1.3,abs(d.y)))*step(.01,sp); x=TINTE*.35; x=mix(x,PAPIER*.28,rand); x=mix(x,PAPIER,z); held*=.0; }
  else if(uArt==10){ // Lebkuchen: Das Bild ist Gebäck und bricht entzwei, Zuckerguss folgt der Bruchkante
    float zick=(abs(fract(l/170.+s)-.5)-.25)*190.+60.*(rb(vec2(l*.3+s*300.,5.))-.5), hh=h-zick, sp=ph<1.5?7.:40., seite=step(0.,hh), riss=1.-sst(sp-1.5,sp+1.5,abs(hh)), u=abs(hh)-sp, guss=sst(26.,28.,u)*(1.-sst(40.,42.,u)), krume=sst(.60,.63,rb(p*.55+seite*200.)*.7+.3*rr(p*1.7)), tropf=1.-sst(9.,11.,length(vec2(mod(l+40.*seite,86.)-43.,u-70.)));
    vec2 br=brocken(d,ph<1.5?.6:1.2,0.,6.28); vec3 a_=mix(PAPIER,TINTE,krume), b_=mix(C,TINTE,krume);
    if(ph<1.5){ x=mix(a_,b_,seite); x=mix(x,TINTE,guss+tropf); x=mix(x,TINTE,riss); }
    else { x=mix(mix(TINTE,C*.55,krume),mix(C,PAPIER,krume*.8),seite); x=mix(x,PAPIER,max(guss,tropf)); x=mix(x,PAPIER,riss); }
    x=mix(x,ph<1.5?TINTE:C*.4,br.x); x=mix(x,PAPIER,br.y); x=mix(x,TINTE,fig); x=mix(x,PAPIER,rand*.9); }
  else if(uArt==11){ // Lied: Fünf Notenlinien reißen durchs Bild, die Noten sitzen darauf wie Einschüsse
    float w=ph<1.5?1.:1.55, sch=l/300.+s*6., mitte=(70.*sin(sch)+26.*sin(sch*2.3))*(1.-exp(-abs(l)/260.)), ab=(17.+abs(l)*.055)*w, y=(h-mitte)/ab, lin=0.; for(int i=-2;i<3;i++) lin=max(lin,1.-sst(.07*w,.07*w+.07,abs(y-float(i))+.05*(rr(vec2(l*.6,float(i)*40.))-.5)));
    float note=0.; for(int i=0;i<13;i++){ float f=float(i), L=(f-6.)*118.+50.*(hz(f)-.5), sL=L/300.+s*6., M=(70.*sin(sL)+26.*sin(sL*2.3))*(1.-exp(-abs(L)/260.)), A=(17.+abs(L)*.055)*w, lage=floor(hz(f+20.)*5.)-2.; vec2 k=vec2(l-L,h-M-lage*A); k=vec2(k.x*.94-k.y*.34,k.x*.34+k.y*.94); note=max(note,1.-sst(.92,1.,length(k/vec2(A*.78,A*.54)))); float hoch=lage>0.?-1.:1.; note=max(note,step(abs(l-L-A*.62*hoch*-1.),A*.09)*step(0.,(h-M-lage*A)*hoch)*step((h-M-lage*A)*hoch,A*3.2)); }
    float stral=sst(.60,.66,rb(vec2(l*.03+s*200.,h*.9))*.75+.3*g), voll=max(lin,note);
    if(ph<1.5){ x=mix(PAPIER,C,stral*.45); x=mix(x,TINTE,voll); x=mix(x,TINTE,fig); x=mix(x,PAPIER,rand*.9); }
    else { x=mix(TINTE,C*.55,stral); x=mix(x,PAPIER,voll); x=mix(x,TINTE,fig*.96); x=mix(x,C,rand); } }
  else if(uArt==12){ // Goldfaden: Alles ist ein Knäuel, das sich um den Einschlag zuzieht
    float fad=0., dick=0.; for(int i=0;i<4;i++){ float f=float(i), dir=mod(f,2.)*2.-1., R=length(d*vec2(1.,1.+.5*hz(f+2.))-vec2(60.*(hz(f)-.5),50.*(hz(f+7.)-.5))), A=atan(d.y+20.*f,d.x)/6.2832, sp=fract(A*dir*(1.+mod(f,3.))+log(R+30.)*(1.5+.5*f)+.10*sin(R*.013+f*2.+s*9.)), b=.045+.10*hz(f+11.); fad=max(fad,1.-sst(b,b+.03,abs(sp-.5))); dick=max(dick,1.-sst(b*.3,b*.3+.03,abs(sp-.5))); }
    float kern=1.-sst(ph<1.5?34.:60.,ph<1.5?37.:63.,r), rau=sst(.55,.6,rb(p*.2+s*90.)*.8+.25*g);
    if(ph<1.5){ x=mix(PAPIER,C,rau*.5); x=mix(x,TINTE,fad); x=mix(x,C,dick); x=mix(x,TINTE,kern); x=mix(x,TINTE,fig); x=mix(x,PAPIER,rand*.9); }
    else { x=mix(TINTE,C*.35,rau); x=mix(x,C,fad); x=mix(x,PAPIER,dick); x=mix(x,PAPIER,kern); x=mix(x,TINTE,fig*.96); x=mix(x,PAPIER,rand); } }
  else if(uArt==16){ // Rose: Blütenblätter schließen sich als Wirbel um den Einschlag, Dornen am Rand
    float w=an*5.+log(r/34.+1.)*(ph<1.5?1.15:1.55)+s*3., b=floor(w), f=fract(w), lage=floor(log(r/34.+1.)*2.6+f*.9), n=rr(vec2(an*2048.,r*.35+s*300.))-.5, ton=hz(mod(b,5.)*3.+lage*17.), rippe=1.-sst(.010,.030,abs(f-.5)*(.5+.5*hz(lage))+.25*abs(n)*.1), saum=1.-sst(.03,.075,min(f,1.-f)+n*.05), dorn=sst(.80,.84,fract(an*46.+lage*.37))*sst(.18,.0,min(f,1.-f)), kern=1.-sst(30.,34.,r);
    x=mix(ph<1.5?PAPIER:TINTE,ph<1.5?mix(PAPIER,C,.75):C,step(.45,ton)*(.55+.45*g)); x=mix(x,TINTE,max(max(saum,dorn),rippe*.4)*(ph<1.5?1.:.0)); x=mix(x,PAPIER,max(saum,dorn)*(ph<1.5?0.:1.)*(.4+.6*g)); x=mix(x,TINTE,max(fig*(ph<1.5?1.:.96),kern)); x=mix(x,ph<1.5?C:PAPIER,rand); }
  else if(uArt==17){ // Zange: zwei gezahnte Backen aus Schwarz schließen sich über dem Bild
    float za=abs(fract(l/118.+.25)-.5)*2., fein=(rr(vec2(l*.8,h*.3+s*200.))-.5)*14., spalt=(ph<1.5?118.:26.)+(ph<1.5?150.:54.)*pow(abs(l)/900.,1.5)+(h>0.?1.:-1.)*(za-.5)*(ph<1.5?96.:44.)+fein, zu=sst(-2.,2.,abs(h)-spalt), rille=sst(.60,.66,rb(vec2(l*.12+s*500.,abs(h)*2.6))*.8+.22*g)*zu, schein=exp(-max(0.,abs(h)-spalt)/34.)*zu;
    x=mix(ph<1.5?PAPIER:C,TINTE,zu); x=mix(x,C,rille*(ph<1.5?.55:.35)); x=mix(x,ph<1.5?C:PAPIER,schein*step(.5,rb(vec2(l*.5,h*.6)))); x=mix(x,PAPIER,(ph<1.5?0.:1.)*(1.-sst(8.,13.,spalt-abs(h)))*(1.-zu)); x=mix(x,mix(TINTE,PAPIER,zu*.9),fig); }
  else if(uArt==18){ // Kralle: vier Risse nebeneinander reißen das Bild auf
    float riss=0., rand2=0.; for(int i=0;i<4;i++){ float f=float(i)-1.5, bieg=l*l*.00022+f*92.*(1.+.10*l/600.), L=clamp((l+640.+90.*f)/1280.,0.,1.), sp=pow(sin(3.1416*L),.7), br=(ph<1.5?17.:40.)*sp*(.65+.75*rb(vec2(l*.45+f*300.,s*200.))), q2=abs(h-bieg)-br+(rr(vec2(l*1.6,f*90.+s*80.))-.5)*16.; if(sp<.02) continue; riss=max(riss,1.-sst(-1.5,1.5,q2)); rand2=max(rand2,(1.-sst(4.,16.,q2))*step(.35,rb(vec2(l*.9,h*.9)))); }
    float fell=sst(.60,.66,rr(vec2(l*.06+s*300.,h*2.2))*.8+.30*g); if(ph<1.5){ x=mix(TINTE,C*.55,fell*.6); x=mix(x,TINTE*.4,fig); x=mix(x,kontur,rand); x=mix(x,PAPIER,max(riss,rand2*.7)); } else { x=mix(PAPIER,mix(C,TINTE,.45),fell); x=mix(x,TINTE,fig); x=mix(x,TINTE,max(riss,rand2)); x=mix(x,PAPIER,(1.-fig)*0.+rand*riss); } }
  else if(uArt==19){ // Brennendes Gas: ein Hohlraum aus Licht, Zungen schlagen nach oben weg
    vec2 u=d*vec2(1.,d.y<0.?.62:1.35); float w=rr(vec2(an*1024.*2.+s*300.,r*.10+s*90.))*.65+rb(vec2(an*2048.,r*.16+s*50.))*.35, R=length(u)*(1.35-.95*w), k0=ph<1.5?150.:330., innen=1.-sst(k0-3.,k0+3.,R), ring=exp(-pow((R-k0)/(ph<1.5?26.:44.),2.)), r2=1.-sst(3.,7.,abs(R-k0*1.42)-6.*w), r3=1.-sst(2.,6.,abs(R-k0*1.9)-9.*w*w);
    if(ph<1.5){ x=mix(TINTE,C,ring); x=mix(x,PAPIER,innen); x=mix(x,C*.8,max(r2,r3*.7)); x=mix(x,TINTE,fig*innen); x=mix(x,kontur,rand*(1.-innen)); } else { x=mix(PAPIER,C,sst(.0,1.,ring)*.9); x=mix(x,TINTE,innen); x=mix(x,C,innen*sst(.52,.58,w+.25*(1.-R/k0))); x=mix(x,TINTE,max(r2,r3)); x=mix(x,mix(TINTE,PAPIER,innen),fig); } }
  else if(uArt==20){ // Dreizack: drei Zinken mit Widerhaken stoßen von unten durchs ganze Bild
    float zk=0., rnd3=0.; for(int i=0;i<3;i++){ float f=float(i)-1., kopf=(i==1?-330.:-150.)*(ph<1.5?.72:1.12), X=d.x-f*(ph<1.5?150.:205.)-f*max(0.,d.y)*.10, t=d.y-kopf, br=clamp(t*.17,0.,ph<1.5?15.:24.)+(rr(vec2(X*.4+f*200.,d.y*.5+s*300.))-.5)*7., bart=clamp((t-10.)*.42,0.,46.)*step(t,150.); float w=abs(X)-max(br,bart); if(t<0.) w=length(vec2(X,t)); zk=max(zk,1.-sst(-1.5,1.5,w)); rnd3=max(rnd3,exp(-max(w,0.)/(ph<1.5?20.:42.))); }
    float zieh=sst(.58,.65,rr(vec2(d.x*2.1+s*500.,d.y*.05))*.8+.26*g*step(-260.,d.y)), riss=d.y>40.?zacken(vec2(d.x,(d.y-60.)*2.6),9.,ph<1.5?9.:16.,.6,1300.):0.;
    if(ph<1.5){ x=mix(TINTE,C*.75,zieh*sst(-500.,500.,d.y)); x=mix(x,TINTE*.3,fig); x=mix(x,C,max(rnd3*.8,riss)); x=mix(x,kontur,rand); x=mix(x,PAPIER,zk); } else { x=mix(PAPIER,C,clamp(zieh*.85+sst(-200.,620.,d.y)*.55,0.,1.)); x=mix(x,C*.75,rnd3*.7); x=mix(x,TINTE,max(riss,fig)); x=mix(x,TINTE,zk*(1.-fig)); x=mix(x,PAPIER,zk*fig); } }
  else if(uArt==24){ // Nixe: Das Bild läuft voll. Eine schräge Wasserlinie schneidet durch den Einschlag, darunter ist alles schwarz und verzerrt, von oben fährt der Haken herein
    float w=ph<1.5?1.:1.5, li=d.y-(ph<1.5?40.:-70.)+.10*d.x+16.*sin(d.x*.012+s*30.)+9.*sin(d.x*.031+s*70.)-120.*exp(-d.x*d.x/26000.), unten=sst(-2.,2.,li), tief=clamp(li/520.,0.,1.);
    float ring=abs(fract((length(vec2(d.x,max(li,0.)*2.4))-20.)/(70.+60.*tief)+.12*rb(vec2(d.x*.4+s*300.,li*.3)))-.5)*2., wel=sst(.86-.10*tief,.90-.10*tief,ring)*(1.-tief)*unten, gischt=step(li,0.)*step(.60+.0016*max(-li,0.),rb(floor(vec2(d.x*.9,li)/2.)*2.9+s*200.))*exp(-max(-li,0.)/110.);
    vec2 k=(d-vec2(0.,-96.*w))/w; float schaft=max(abs(k.x-6.)-(6.+3.*sin(k.y*.03)),max(k.y-2.,-620.-k.y)), bog=abs(length(k-vec2(-34.,0.))-40.)-(9.-5.*clamp((-34.-k.x)/40.,0.,1.)); bog=max(bog,-k.y); float spitz=max(abs(k.x+74.)-(6.+.24*(k.y+46.)*step(-46.,k.y)),max(-k.y-46.,k.y)); float hak=1.-sst(-1.,1.,min(schaft,min(bog,spitz)));
    float str=step(.70,rr(vec2(p.x*2.6+s*500.,p.y*.03))+.20*g)*step(li,0.); x=mix(ph<1.5?PAPIER:TINTE,ph<1.5?TINTE:C,unten); x=mix(x,ph<1.5?C*.8:C*.6,str*(1.-unten)); x=mix(x,ph<1.5?C:PAPIER,wel); x=mix(x,ph<1.5?TINTE:PAPIER,gischt); x=mix(x,ph<1.5?TINTE:PAPIER,hak*(1.-unten*.85)); x=mix(x,ph<1.5?mix(TINTE,C,unten*.7):TINTE,fig); x=mix(x,kontur,rand*step(1.5,ph)); }
  else if(uArt==28){ // Gestiefelter Kater: seine Strichliste, vier Kratzer und einer quer, reißen das Bild auf
    float w=ph<1.5?1.:1.45+.35*gross, q=0., glut_=0.;
    for(int i=0;i<5;i++){ float n=float(i), sch=i==4?-1.02:.07*(n-1.5)+.09, cs=cos(sch), sn=sin(sch); vec2 b=d/w-(i==4?vec2(0.):vec2((n-1.5)*98.,10.*(hz(n+3.)-.5))); b=vec2(b.x*cs+b.y*sn,-b.x*sn+b.y*cs); float L=(i==4?330.:235.+50.*hz(n+7.)), v=b.y/L, br=(i==4?17.:21.)*pow(max(0.,1.-v*v),.65)*(1.-.35*v), rau=(rr(vec2(b.x*3.+n*90.,b.y*.35+s*200.))-.5)*11., k=1.-sst(-1.5,1.5,abs(b.x+9.*sin(v*2.6))-br+rau); q=max(q,k); glut_=max(glut_,exp(-max(0.,abs(b.x)-br)/26.)*step(abs(v),1.05)); }
    float fas=rr(vec2(d.x*.55+s*300.,d.y*.05))*.75+.25*g;
    if(ph<1.5){ x=mix(TINTE,C*.7,clamp(glut_*.9,0.,1.)); x=mix(x,TINTE*.3,fig); x=mix(x,kontur,rand); x=mix(x,PAPIER,q); } else { x=mix(PAPIER,C,clamp(glut_*.85+sst(.55,.62,fas)*.8,0.,1.)); x=mix(x,TINTE,fig); x=mix(x,TINTE,q*(1.-fig)); x=mix(x,PAPIER,q*fig); } }
  else if(uArt==27){ // Geist im Glas: Eine riesige Flasche steht um das Opfer, draußen ist nichts mehr, Sprünge laufen vom Einschlag durchs Glas
    vec2 u=(d+vec2(0.,ph<1.5?-30.:-10.))/(ph<1.5?1.:1.55); float bauch=length(max(abs(u-vec2(0.,40.))-vec2(120.,130.),0.))-90., hals=max(abs(u.x)-(52.+30.*sst(-150.,-120.,u.y)),max(u.y-0.,-u.y-460.)), lippe=max(abs(u.x)-70.,abs(u.y+462.)-20.), k=min(min(bauch,hals),lippe), in_=1.-sst(-1.5,1.5,k), wand=1.-sst(5.,7.5,abs(k+9.)), wolke=rr(p*.55+vec2(0.,s*300.))*.7+rb(p*1.3+s*200.)*.4, rauch=sst(.52,.58,wolke+.22*sst(-300.,200.,u.y)-.10), spr=zacken(d,8.,ph<1.5?5.:8.,1.1,520.)*in_, glanz=in_*(1.-sst(5.,7.,abs(u.x+150.+.00045*(u.y-40.)*(u.y-40.))))*step(abs(u.y-10.),130.);
    float drall=sst(.62,.68,rr(vec2((an+.22*log(r/90.+.2))*1024.+s*200.,r*.04))+.18*g);
    if(ph<1.5){ x=mix(TINTE,C*.55,drall); x=mix(x,mix(PAPIER,C,rauch*.8),in_); x=mix(x,TINTE,fig*in_); x=mix(x,kontur,rand*(1.-in_)); x=mix(x,TINTE,max(wand,spr)); x=mix(x,PAPIER,glanz); }
    else { x=mix(PAPIER,C,drall*.8); x=mix(x,mix(TINTE,C*.6,rauch),in_); x=mix(x,mix(TINTE,C,in_),fig); x=mix(x,PAPIER,max(wand*in_,spr)); x=mix(x,PAPIER,glanz); } }
  else if(uArt==37){ // Netz: Maschen schlagen über dem Einschlag zusammen, zur Mitte hin zieht es sich eng, an den Kreuzungen sitzen Knoten
    float R=length(d*vec2(1.,1.18)), A=atan(d.y*1.18,d.x), weit=ph<1.5?470.:1500., zug=ph<1.5?.62:auf?.40-.08*gross:.48, u=pow(R/weit,zug)*(ph<1.5?9.:15.), w=A/6.2832*(ph<1.5?22.:30.)+.25*sin(A*3.+s*20.);
    vec2 n=vec2(w+u,w-u)+.16*vec2(rb(d*.7+s*300.)-.5,rr(d*.6+s*170.)-.5), f=abs(fract(n)-.5), gr=vec2(length(vec2(dFdx(n.x),dFdy(n.x))),length(vec2(dFdx(n.y),dFdy(n.y)))); vec2 px_=(.5-f)/max(gr,vec2(1e-4)); float dick=(ph<1.5?3.2:5.)*(.75+.5*rb(d*1.3+90.)), da=step(R,weit*(.72+.3*hz(floor(w)))), faser=step(.30,rr(vec2(px_.x*20.,R*2.)));
    float netz=max(1.-sst(dick-1.2,dick+1.2,px_.x),1.-sst(dick-1.2,dick+1.2,px_.y))*da, kn=(1.-sst(dick*2.-1.,dick*2.+1.5,length(px_)))*da, schwung=sst(.56,.64,rr(vec2(dot(d,nr)*1.6+s*400.,l*.10))*.75+.30*g); netz=max(netz*max(faser,.55),kn);
    if(ph<1.5){ x=mix(PAPIER,C,schwung*.35); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); x=mix(x,mix(TINTE,PAPIER,fig),step(.5,netz)); }
    else { x=mix(TINTE,C*.5,schwung*.8); x=mix(x,C,exp(-R/150.)*.8); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); x=mix(x,mix(PAPIER,C,.12+.5*sst(300.,1200.,R)),step(.5,netz)); x=mix(x,PAPIER,kn); } }
  else if(uArt==30){ // Mausekönig: Ein riesiges Gebiss klappt um das Opfer zu, oben und unten eine Reihe Zähne, dahinter Knochen mit Rissen
    vec2 u=vec2(d.x*.985+d.y*.17,d.y*.985-d.x*.17); float weit=ph<1.5?250.:ph<2.5?165.:auf?132.-60.*gross:132., zahn=0., bein=0., furche=0.;
    for(int i=0;i<2;i++){ float sg=i==0?-1.:1., T=i==0?92.:80., b=u.x+(i==0?0.:38.), n=floor(b/T), xi=(b/T-n)*2.-1., eck=step(.5,abs(abs(n+.5)-2.)*-1.+1.), lang=(96.+26.*hz(n+40.+sg*9.)+46.*eck), kante=weit-.00034*u.x*u.x+8.*hz(n*3.+sg), v=u.y*sg-kante, spitz=mix(pow(abs(xi),4.)*26.,abs(xi)*46.,eck);
      float z=sst(-1.5,1.5,v-spitz)*(1.-sst(.90,.95,abs(xi))); float k=sst(-2.,2.,v-lang*(.84+.16*xi*xi)); zahn=max(zahn,z*(1.-k)); bein=max(bein,k); furche=max(furche,(1.-sst(.02,.07,abs(xi-.35-.2*hz(n+7.))))*z*(1.-k)*step(v,lang*.7)); }
    float rau=rr(p*.6+s*90.), riss=bein*(1.-sst(1.,3.,abs(rb(vec2(u.x*.55+s*300.,u.y*.5))-.5)*90.)), schatt=step(.56,rau*.5+.5*sst(260.,760.,abs(u.y)));
    if(ph<1.5){ x=mix(TINTE,C*.42,step(.6,rau)*g*(1.-bein)); x=mix(x,PAPIER,zahn); x=mix(x,mix(PAPIER,C*.5,schatt),bein); x=mix(x,TINTE,max(riss,furche)); x=mix(x,C,fig*(1.-max(zahn,bein))); x=mix(x,TINTE,fig*max(zahn,bein)); }
    else { x=mix(C,PAPIER,step(.52,rau*.6+.4*g)*(1.-bein)); x=mix(x,TINTE,zahn); x=mix(x,mix(TINTE,C*.36,1.-schatt),bein); x=mix(x,PAPIER,max(riss*.8,furche)); x=mix(x,TINTE,fig); x=mix(x,PAPIER,rand); } }
  else if(uArt==31){ // Froschkönig: Die goldene Kugel steht riesig im Bild und drückt sich in den Stein, der Boden springt in Schollen auseinander
    float W=ph<1.5?210.:lang?300.+(auf?90.*gross:0.):265.; vec2 u=d+vec2(0.,ph<1.5?70.:40.); float R=length(u), ball=1.-sst(-1.5,1.5,R-W), n1=(u.x*-.56+u.y*-.66)/W, tiefk=sqrt(max(0.,1.-min(1.,R*R/(W*W)))), hell=n1+.55*tiefk, rau=rr(p*.6+s*90.);
    float band=ball*(1.-sst(3.,5.,abs(abs(u.y*.94+u.x*.34-.00055*u.x*u.x+W*.16)-W*.10))), glanz=ball*(1.-sst(.0,.02,length((u+vec2(W*.42,W*.46))*vec2(1.,1.5)/W)-.17));
    float sek=floor(an*13.), rr1=hz(sek*3.+1.), rad_=abs(fract(an*13.)-.5), boden=sst(-.12,.10,d.y/(R+1.)+.06), spalt=(1.-sst(1.5,3.5,rad_*R*.483-(2.+7.*rr1)*clamp((R-W)/300.,0.,1.)-.6))*boden;
    float ring_=W*(1.25+.75*rr1), quer=(1.-sst(2.,4.5,abs(R-ring_-60.*rad_)))*boden, quer2=(1.-sst(1.5,3.5,abs(R-ring_*1.75+80.*rad_)))*boden, bruch=max(spalt,max(quer,quer2))*(1.-ball)*step(R,ph<1.5?700.:1500.), scholle=step(.5,hz(sek+floor((R-ring_)/170.)*7.+4.)*.8+.25*rau)*boden;
    if(ph<1.5){ x=mix(TINTE,C*.40,scholle*step(.35,g)); x=mix(x,PAPIER,bruch); x=mix(x,C,fig*(1.-ball)); vec3 gold=mix(TINTE,C,step(.28,hell+.10*(rau-.5))); gold=mix(gold,PAPIER,step(.92,hell+.06*(rau-.5))); x=mix(x,gold,ball); x=mix(x,TINTE,max(band*.9,fig*ball*.92)); x=mix(x,PAPIER,glanz); }
    else { x=mix(PAPIER,C,scholle*step(.4,g)*.75); x=mix(x,TINTE,bruch); vec3 gold=mix(PAPIER,C*.8,step(.30,hell)); gold=mix(gold,TINTE,step(.86,hell)); x=mix(x,gold,ball); x=mix(x,TINTE,band*.6); x=mix(x,TINTE,fig); x=mix(x,PAPIER,max(rand,glanz*.8)); x=mix(x,TINTE,(1.-sst(3.,6.,abs(R-W)))*(1.-fig)); } }
  else if(uArt==21){ // Eis: Ein Kristall mit sechs Armen schießt durchs Bild, dazwischen friert es in Platten zu
    float R=length(d), A=atan(d.y,d.x)+.35, w=abs(mod(A,1.0472)-.5236), u=R*cos(w), v=R*sin(w), weit=ph<1.5?430.:1250., arm=1.-sst(1.5,3.5,v-(ph<1.5?9.:15.)*max(0.,1.-u/weit)), ast=0.;
    float z=(u-v*.62)/74., fz=abs(fract(z)-.5)*74., lang=(1.-u/weit)*(46.+150.*hz(floor(z)+3.)); if(v<lang&&u<weit) ast=1.-sst(1.5,3.5,fz-(ph<1.5?4.:7.)*(1.-v/max(1.,lang))); float fein=1.-sst(1.,2.5,abs(fract((u+v*.62)/19.)-.5)*19.-1.6*(1.-min(1.,abs(v-lang*.5)/60.))); float kr=max(arm,max(ast,fein*step(v,lang*.8)*step(u,weit*.8)*.6));
    float pl=hz(floor(z)*3.+floor(v/90.)+floor(A/1.0472)*17.), rau=rr(p*.5+s*90.), kern=1.-sst(16.,20.,R);
    if(ph<1.5){ x=mix(PAPIER,C,step(.62,pl+.25*g)*.55); x=mix(x,TINTE,kr); x=mix(x,TINTE,fig); x=mix(x,PAPIER,kern); } else { x=mix(TINTE,C*.42,step(.45,pl*.8+.3*rau)*g); x=mix(x,C,ast*.8); x=mix(x,PAPIER,max(arm,max(kern,kr*.75*g))); x=mix(x,TINTE,fig*.95); x=mix(x,PAPIER,rand); } }
  else if(uArt==23){ // Wagenrad: Reif, Speichen und Nabe stempeln sich ins Bild, ein Stück Reif fehlt, dort bricht es auf
    float R=length(d), A=atan(d.y,d.x)+uWinkel*.0+s*6.3, rau=(rr(p*.9+s*120.)-.5)*13., W=ph<1.5?300.:lang?470.+(auf?150.*gross:0.):400., lueck=abs(mod(A+3.1416,6.2832)-3.1416), offen=sst(.32,.40,lueck+.05*(rb(vec2(R*.7,s*300.))-.5)), kranz=1.-sst(-1.5,1.5,abs(R-W*.86)-W*.085+rau*.5), reif=1.-sst(-1.5,1.5,abs(R-W)-W*.030+rau*.3);
    float sw=abs(mod(A+.2618,.5236)-.2618)*R, sp=(1.-sst(-1.5,1.5,sw-W*(.034-.012*R/W)+rau*.25))*step(R,W*.80)*step(lueck>.42?0.:W*(.42+.12*hz(9.)),lueck>.42?1.:W*.6-R*1.001+W*.0+.5), nabe=1.-sst(-1.5,1.5,R-W*.17+rau*.3), loch=1.-sst(-1.5,1.5,R-W*.06), rad=max(max(kranz,reif)*offen,max(sp,nabe))*(1.-loch);
    float gl=exp(-abs(R-W)/(ph<1.5?30.:64.))*offen, wisch=sst(.56,.64,rr(vec2(R*2.3+s*400.,A*26.))*.75+.40*(1.-clamp(abs(R-W)/260.,0.,1.))-.10)*step(W,R), bruch=(1.-offen)*zacken(d,7.,16.,.8,1400.);
    if(ph<1.5){ x=mix(TINTE,C,max(gl*.9,wisch*.7)); x=mix(x,TINTE*.3,fig); x=mix(x,kontur,rand); x=mix(x,PAPIER,max(rad,bruch)); } else { x=mix(PAPIER,C,clamp(gl+wisch*.8,0.,1.)); x=mix(x,TINTE,fig); x=mix(x,TINTE,max(rad,bruch)*(1.-fig)); x=mix(x,PAPIER,max(rad,bruch)*fig); } }
  else if(uArt==29){ // Horn: eine einzige gedrehte Lanze quer durchs Bild, darum bricht der Wald in senkrechte Stämme auf
    float hl=ph<1.5?34.-l:90.+60.*gross-l, br=(ph<1.5?.052:.085+.012*gross)*max(hl,0.)+(ph<1.5?1.:3.), hq_=h/br, kn=step(0.,hl)*step(abs(hq_),1.-.05*sin(log(1.+max(hl,0.)/90.)*19.+hq_*1.4)); /* l und h: längs und quer zum Stoß. Das Horn läuft spitz auf das Ziel zu und wird nach hinten breiter, bis aus dem Bild */
    float win=log(1.+max(hl,0.)/90.)*3.+asin(clamp(hq_,-1.,1.))*.42, dreh=max(step(.80,fract(win)),step(.62,hq_*sign(nr.y+.001)+.5*(rb(vec2(l*.05,h*.4))-.5))*step(.30,fract(win*1.)));
    float sp=floor(p.x/86.), st=step(.60,hz(sp+3.))*step(abs(fract(p.x/86.)-.5+.05*sin(p.y*.012+sp)),.14+.16*hz(sp+9.)), kerb=step(.60,rr(vec2(p.x*.004+sp,p.y*.05)))*step(.45,rb(vec2(p.x*.03,p.y*.06+sp)));
    float weg_=1.-sst(180.,330.+90.*gross,r+120.*(rb(p*.6)-.5)), loch=1.-sst(22.,30.,r+14.*(rb(p*2.)-.5));
    if(ph<1.5){ x=mix(PAPIER,TINTE,kn*(1.-dreh)); x=mix(x,TINTE,fig); x=mix(x,C,loch*(1.-fig)); }
    else { x=mix(TINTE,mix(PAPIER*.86,TINTE,kerb),st*(1.-weg_)); x=mix(x,C,weg_*(1.-st)*.55*sst(.30,.62,rb(vec2(an*900.,r*.03)))); x=mix(x,PAPIER,kn); x=mix(x,TINTE,kn*dreh*.94); x=mix(x,TINTE,fig*.95); x=mix(x,kontur,rand); x=mix(x,PAPIER,loch*(1.-fig)); } }
  else if(uArt==34){ // Tänzerin: Ihre Kreise schleifen sich Bahn um Bahn ins Papier, eine Sichel schlägt hindurch
    vec2 b=vec2(d.x,d.y*1.9+60.); float R=length(b), A=atan(b.y,b.x)/6.2832+.5, weit=ph<1.5?330.:760.+240.*gross, ri=0., lauf=0.;
    for(int i=0;i<8;i++){ float n=float(i), rad_=weit*(.16+.115*n)+9.*sin(A*12.6+n*2.), von=hz(n+2.), la=.45+.5*hz(n+12.), w=fract(A-von), an_=step(w,la), dick=(3.+13.*hz(n+22.))*(ph<1.5?1.:1.8)*pow(max(0.,1.-w/la),.45), rau=(rr(vec2(A*1500.+n*70.,R*.9))-.5)*9.; ri=max(ri,an_*(1.-sst(-1.5,1.5,abs(R-rad_)-dick+rau))); lauf=max(lauf,an_*exp(-abs(R-rad_)/34.)*(1.-w/la)); }
    vec2 u=vec2(l,h); float sich=length(u-vec2(-150.,0.))-(ph<1.5?250.:520.), k2=length(u-vec2(-215.,18.))-(ph<1.5?262.:535.), si=(1.-sst(-1.5,1.5,sich))*sst(-1.5,1.5,k2)*step(-40.,u.x), dreh_=sst(.56,.63,rr(vec2(A*1024.+R*.10+s*200.,R*.05))*.8+.24*g);
    if(ph<1.5){ x=mix(PAPIER,C,clamp(lauf*.35,0.,1.)); x=mix(x,TINTE,ri); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); x=mix(x,C,si); }
    else { x=mix(TINTE,C*.55,dreh_*.8); x=mix(x,C,clamp(lauf*.8,0.,1.)); x=mix(x,PAPIER,ri*(1.-fig)); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); x=mix(x,PAPIER,si); } }
  else if(uArt==32){ // Schwestern: Weiß und Schwarz drehen sich umeinander, jede Hälfte trägt die Blütenblätter der anderen
    float R=length(d), A=atan(d.y,d.x)+s*.6, weit=ph<1.5?330.:760.+200.*gross, dr=A+uWinkel+2.6*(1.-exp(-R/300.))-(ph<1.5?0.:.9), w=mod(dr,6.2832)-3.1416, rauh=(rb(vec2(R*.02+s*80.,A*3.))-.5)*.16, halb=smoothstep(-.012,.012,sin(w+rauh)), blatt=0., kante=0.;
    for(int i=0;i<3;i++){ float r0=(ph<1.5?.42:.55)*(110.+130.*float(i)), n=5.+2.*float(i), a=A*n/6.2832+hz(float(i)+4.)*3.+R*.0016, c=floor(a), u=(fract(a)-.5)*6.2832*R/n, v=R-r0*(1.5+.5*hz(c+float(i)*13.)), g_=26.+12.*float(i), q=length(vec2(u*1.1+v*.35,v*.8-abs(u)*.35))/(g_*(.8+.5*hz(c+7.))); blatt=max(blatt,1.-smoothstep(.94,1.,q)); kante=max(kante,(1.-smoothstep(.06,.12,abs(q-.72)))*step(q,1.)*step(0.,u)); }
    float rand_=1.-smoothstep(weit*.92,weit,R+60.*(rb(p*.7)-.5)), naht=1.-smoothstep(.02,.05,abs(sin(w+rauh))*min(1.,R/120.)), loch=1.-sst(20.,26.,r+12.*(rb(p*2.)-.5)); vec3 W=mix(TINTE,PAPIER,halb), Z=mix(PAPIER,C,1.-halb);
    if(ph<1.5){ x=mix(PAPIER,W,rand_); x=mix(x,mix(PAPIER,TINTE,halb),blatt*rand_); x=mix(x,TINTE,fig); x=mix(x,C,loch*(1.-fig)); }
    else { x=mix(TINTE,W,rand_); x=mix(x,mix(PAPIER,C,halb),blatt*(1.-kante)*rand_); x=mix(x,C,naht*rand_); x=mix(x,TINTE,fig*.95); x=mix(x,kontur,rand); x=mix(x,PAPIER,loch*(1.-fig)); } }
  else if(uArt==33){ // Stacheln: ein Fächer langer, geringelter Spitzen schießt in Hiebrichtung durchs Papier
    vec2 b=d+e*(ph<1.5?300.:620.+160.*gross); float A=atan(dot(b,nr),dot(b,e)), R=length(b), sp=0., ring=0., weit=ph<1.5?420.:980.+260.*gross;
    for(int i=0;i<2;i++){ float n=i==0?9.:17., a=A*n+float(i)*.4, c=floor(a), t=abs(fract(a)-.5-.3*(hz(c+float(i)*20.)-.5)), L=weit*(.62+.55*hz(c+float(i)*40.)), br=.36*(1.-R/L); float k=step(t,br)*step(abs(A),1.35)*step(60.,R); if(k>sp){ sp=k; ring=step(.52,fract(R/(L*.24)+hz(c)))*step(R,L*.86); } }
    float loch=1.-sst(26.,34.,r+20.*(rb(p*2.)-.5));
    if(ph<1.5){ x=mix(PAPIER,TINTE,sp*(1.-.0*ring)); x=mix(x,PAPIER*.92,sp*ring*.55); x=mix(x,TINTE,fig); x=mix(x,C,loch*(1.-fig)); }
    else { x=mix(TINTE,C*(.25+.75*g),sst(.55,.62,rr(vec2(A*900.,R*.05))+.25*g-.05)*(1.-sp)*.6); x=mix(x,mix(C,TINTE,.0),sp); x=mix(x,PAPIER,sp*ring); x=mix(x,TINTE,fig*.95); x=mix(x,kontur,rand); x=mix(x,PAPIER,loch*(1.-fig)); } }
  else if(uArt==40){ // Schere: zwei riesige Klingen fallen um das Ziel zu, zurück bleibt eine Naht, die aufspringt
    float t=ph<1.5?.34:.05, kl=0., licht=0., gr=0.; vec2 v_=vec2(l+430.,h); for(int i=0;i<2;i++){ float sg=i==0?1.:-1.; vec2 u=vec2(cos(t),sin(t)*sg); float a=dot(v_,u), c=dot(v_,vec2(-u.y,u.x))*sg, br=92.*pow(max(0.,1.-a/1250.),.62);
      float k=step(-60.,a)*step(a,1250.)*step(0.,c)*step(c,br); kl=max(kl,k); licht=max(licht,k*max(step(c,br*.16),step(.56,rb(vec2(a*.05+s*300.,c*4.)))*step(br*.55,c)*.8)); float ring=abs(length(vec2((a+330.)/1.35,c*-1.-118.))-92.); gr=max(gr,max(step(ring,24.),step(abs(c+max(0.,-a-40.)*.34),20.)*step(a,-20.)*step(-250.,a))); }
    float weit=auf?18.+95.*uHiebT:0., sp=pow(max(0.,1.-abs(l)/1400.),.7), kante=weit*sp*(.8+.5*rb(vec2(l*.6+s*200.,3.))), spalt=1.-sst(kante-1.5,kante+1.5,abs(h)), zn=l/64., zf=(fract(zn)-.5)*64., hh=abs(h)-kante*.9, st_=min(abs(zf-h*.42),abs(zf+h*.42)), stich=(1.-sst(4.,6.5,st_))*step(abs(h),46.)*step(abs(l),1250.); if(auf) stich=(1.-sst(4.,6.5,min(abs(zf-hh*.5),abs(zf+hh*.5))))*step(0.,hh)*step(hh,30.)*step(abs(l),1250.);
    if(ph<1.5){ x=mix(PAPIER,C,.92*sst(.60,.66,rr(vec2(l*.04+s*500.,h*2.4))+.34*(1.-clamp(abs(h)/260.,0.,1.))-.08)); x=mix(x,TINTE,fig); x=mix(x,TINTE,max(kl,gr)); x=mix(x,PAPIER,licht); }
    else if(!lang){ x=mix(TINTE,C*.55,.5*g); x=mix(x,TINTE*.4,fig); x=mix(x,kontur,rand); x=mix(x,PAPIER,max(kl,gr)); x=mix(x,TINTE,licht*.85); x=mix(x,C,stich*(1.-kl)); }
    else { x=TINTE*.6+C*.35*exp(-abs(h)/(auf?190.:80.))*sp; x=mix(x,TINTE*.35,fig); x=mix(x,kontur,rand*clamp(.35+1.4*g,0.,1.)); if(auf){ x=mix(x,mix(C,PAPIER,sst(1.,.2,abs(h)/(kante+1.))),spalt*step(abs(l),1390.)); } else x=mix(x,PAPIER,(1.-sst(1.5,3.5,abs(h)))*sp); x=mix(x,mix(C,PAPIER,auf?.75:.35),stich); } }
  else if(uArt==36){ // Menschenfresser: Von oben kommt etwas, das größer ist als das Bild. Winkel über 0: eine Stiefelsohle mit Profil, sonst eine Hand, deren Finger sich schließen
    float rau=rr(p*.7+s*90.), K_=ph<1.5?.92:lang?1.18+.22*gross:1.06; vec2 u=d/K_; float sohle=0.,profil=0.;
    if(uWinkel>0.){ vec2 v=mat2(.93,-.37,.37,.93)*u; float b=150.+42.*sin(clamp((v.x+520.)/1040.,0.,1.)*6.2832+2.6), vorn=max(abs(v.x+150.)-370.,abs(v.y)-b), hacke=max(abs(v.x-400.)-120.,abs(v.y)-128.); vorn=max(vorn,length((v+vec2(330.,0.))*vec2(1.,1.12))-240.-step(-330.,v.x)*900.);
      float w=min(vorn,hacke)+10.*(rau-.5); sohle=1.-sst(-2.,2.,w); float zick=abs(fract((v.x+abs(abs(v.y)-60.)*.55)/62.)-.5); profil=sohle*sst(.17,.21,zick)*step(w,-16.); }
    else for(int i=0;i<5;i++){ float n=float(i), a=i==4?2.2:-2.35+.42*n, L=i==4?380.:560.-40.*abs(n-1.4); vec2 f=vec2(cos(a),sin(a)), sp=f*(ph<1.5?70.:36.); vec2 w=u-sp-vec2(40.,-30.); float t=clamp(dot(w,f),0.,L*1.9); vec2 k=w-f*t; k+=vec2(-f.y,f.x)*46.*sin(min(t/L,1.)*3.1)*(i==4?-1.:1.); float br=30.+44.*sst(0.,L*.8,t)+8.*sin(t/70.); float q_=1.-sst(-2.,2.,length(k)-br+5.*(rau-.5)); sohle=max(sohle,q_); profil=max(profil,q_*(1.-sst(1.5,3.5,abs(abs(k.x*f.y-k.y*f.x)-br*.55)))*step(rau,.62)); }
    float sek=floor(an*17.), spalt=(1.-sst(1.5,3.5,abs(fract(an*17.)-.5)*r*.37-(1.+6.*hz(sek))*clamp((r-240.)/420.,0.,1.)))*(1.-sohle)*step(260.,r), staubk=step(.60,rr(vec2(an*700.,r*.03+s*40.))+.35*g-.05)*(1.-sohle);
    if(ph<1.5){ x=mix(PAPIER,C*.75,staubk*.55); x=mix(x,TINTE,spalt); x=mix(x,TINTE,sohle); x=mix(x,C,profil); x=mix(x,TINTE*.2,fig*(1.-sohle)); x=mix(x,PAPIER,rand*sohle); }
    else { x=mix(TINTE,C*.55,staubk*(.35+.5*g)); x=mix(x,PAPIER,spalt*.9); x=mix(x,PAPIER,sohle); x=mix(x,TINTE,profil); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); } }
  else if(uArt==38){ // Schwinge: ein Fächer aus Schwungfedern schlägt quer übers Bild, ihre Spitzen brennen
    vec2 q=vec2(l+640.,h+430.); float R=length(q), A=atan(q.y,q.x)+(ph<1.5?.10:0.), B=.118, a=A/B, c=floor(a), f=abs(fract(a)-.5)*B*R, W=(ph<1.5?980.:1240.+90.*gross)+150.*sin(c*.9+.6)-60.*hz(c+3.), u=R/W, br=.046*R*sqrt(max(0.,1.-u*u*u*u))*sst(120.,420.,R)+(rr(vec2(R*1.4,c*70.+s*90.))-.5)*12.;
    float feder=(1.-sst(-1.5,1.5,f-br))*step(-.35,A)*step(A,1.35)*step(R,W), kiel=1.-sst(1.,3.,f-4.5*(1.-u)), fahne=step(.80,fract((R-f*1.5)/27.+.4*rb(vec2(c*50.,R*.3))))*step(.22,f/max(br,1.)), brand=sst(.62,.70,u+.20*(rr(vec2(R*.8,f*3.+c*60.))-.5));
    if(ph<1.5){ x=mix(TINTE,C*.5,sst(.60,.66,rr(vec2(R*.05+s*300.,A*900.))*.8+.3*g)*.6); x=mix(x,PAPIER,feder); x=mix(x,TINTE,feder*max(kiel,fahne)); x=mix(x,C,feder*brand*.9); x=mix(x,TINTE*.4,fig); x=mix(x,kontur,rand); }
    else { x=mix(PAPIER,C,sst(.60,.66,rr(vec2(R*.05+s*300.,A*900.))*.8+.3*g)*.8); x=mix(x,TINTE,feder); x=mix(x,PAPIER,feder*max(kiel,fahne)*(1.-brand)); x=mix(x,C,feder*brand); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); } }
  else if(uArt==35){ // Mühlstein: eine schwere Scheibe mit geschwungenen Mahlfurchen, Loch in der Mitte, darunter reißt der Hof auf
    vec2 b=d*vec2(1.,1.42); float R=length(b), A=atan(b.y,b.x)+hz(3.)*.5, W=ph<1.5?270.:430.+130.*gross, rau=(rr(p*.8+s*140.)-.5)*16., stein=1.-sst(-2.,2.,R-W*(1.-.05*step(.72,rb(vec2(A*160.+s*70.,40.))))+rau), auge=1.-sst(-2.,2.,R-W*.27+rau*.5), rille=0.;
    float a=A/.7854+R/W*.75, c=floor(a), f=fract(a); for(int i=0;i<3;i++){ float n=float(i), k=abs(f-.10-.30*n)*.7854*R; rille=max(rille,(1.-sst(1.,3.,k-W*(.020-.004*n)+rau*.16))*step(W*(.36+.17*n),R)*step(R,W*.93)); }
    float rand_=1.-sst(1.,3.,abs(R-W*.96)-3.5), sprung=(1.-sst(1.,3.,abs(b.x+.25*b.y+(knick(b.y/46.,5.)-.5)*58.)-3.-5.*gross))*step(1.5,ph)*step(0.,b.y), riss=zacken(vec2(d.x,d.y*1.9),13.,ph<1.5?13.:26.+16.*gross,.75,1500.)*(1.-stein); vec2 st=brocken(d+vec2(0.,-40.),ph<1.5?.8:1.15+.4*gross,-3.0,-.14)*(1.-stein);
    float kerbe=max(max(rille,sprung),max(auge,rand_*.0)), licht=sst(.35,.62,rb(p*.45+s*60.)+.30*dot(normalize(b+.01),vec2(-.55,.6)));
    if(ph<1.5){ x=mix(PAPIER,TINTE,max(riss,st.x)); x=mix(x,PAPIER,st.x*st.y); x=mix(x,TINTE,fig); x=mix(x,TINTE,stein); x=mix(x,PAPIER,stein*max(rille,rand_)); x=mix(x,C,auge); }
    else { x=mix(TINTE,C*(.22+.7*g),sst(.56,.63,rr(vec2(an*2048.,r*.03))+.22*g)*.75); x=mix(x,PAPIER,riss); x=mix(x,C*.9,st.x); x=mix(x,TINTE,st.x*(1.-st.y)); x=mix(x,TINTE,fig); x=mix(x,kontur,rand); x=mix(x,mix(PAPIER*.74,PAPIER,licht),stein); x=mix(x,TINTE,stein*kerbe); x=mix(x,C,stein*(auge*.9+rand_*.9)); } }
  else { // Tusche: Strahlen auf Papier, dann umgekehrt in der Farbe des Elements
    float n=rb(vec2(an*1024.+s*300.,r*.045+50.+s*90.))*.55+rr(vec2(an*2048.+600.,r*.02))*.22, strich=sst(.52,.57,n+.30*g-.02), kern=1.-sst(90.,150.,r+130.*(n-.4));
    if(ph<1.5){ x=mix(PAPIER,TINTE,max(strich*(1.-kern),0.)); x=mix(x,TINTE,fig); x=mix(x,PAPIER,clamp(m*.9-.5,0.,1.)*(1.-fig)); }
    else { x=mix(TINTE,C,strich); x=mix(x,PAPIER,max(kern,sst(.70,.78,n+.30*g))); x=mix(x,TINTE,fig*.92); x=mix(x,mix(C,PAPIER,.75),clamp(m-.35,0.,1.)); } }
  return mix(x,min(I.rgb*1.1,vec3(1.)),held); }
`;
