/** Impact-Frames: je Waffe und je Element ein eigenes Bild, gerechnet im letzten Durchgang (FS_POST).
 *  Blatt (uImpact.z): 1 und 2 zeigt jeder schwere Treffer. 3 (steht) und 4 (frisst sich weiter, uHiebT 0..1) kommen nur beim Finale dazu: kritischer Hieb, letztes Glied einer langen Kette.
 *  Der Held bleibt farbig, alle anderen Figuren sind Silhouetten. uWinkel ist die Richtung des Hiebs. */
export const BILD = { tusche: 0, schwert: 1, schaufel: 2, besen: 3, blitz: 4, feuer: 5, blut: 6, gift: 7, glocke: 8, glas: 9, rose: 16, zange: 17, kralle: 18, gas: 19 } as const;
export type Bild = keyof typeof BILD;

export const SCHLAG = `
const vec3 PAPIER=vec3(.97,.95,.90), TINTE=vec3(.025,.02,.045);
float rr(vec2 p){ return texture(uR,p/1024.).r; } float rb(vec2 p){ return texture(uR,p/1024.).b; }
float hz(float n){ return fract(sin(n*127.1+uImpact.w*31.7)*43758.5453); }
/* Verästelte Linien, die vom Einschlag nach außen laufen: n Strahlen, b Breite in der Mitte, z wie zackig, weit wie lang */
float zacken(vec2 d,float n,float b,float z,float weit){ float r=length(d)+1., a=atan(d.y,d.x)/6.2832*n, m=0.;
  for(int i=-1;i<2;i++){ float c=floor(a)+float(i), k=mod(c,n), lang=weit*(.35+.75*hz(k+9.)), ziel=c+.5+.5*(hz(k)-.5)+z*(rr(vec2(r*1.5,k*71.+uImpact.w*400.))-.5)+z*.5*(rb(vec2(r*2.6,k*37.))-.5);
    float w=b*(1.-r/lang); if(w<=0.) continue; m=max(m,1.-sst(w-1.2,w+1.2,abs(a-ziel)/n*6.2832*r)); } return m; }
/* Große eckige Brocken, die auf die Kamera zufliegen. x Fläche, y Kante */
vec2 brocken(vec2 d,float weit,float von,float bis){ vec2 o=vec2(0.); for(int i=0;i<7;i++){ float f=float(i)+20., w=mix(von,bis,hz(f)), t=hz(f+3.)*6.3, s=(16.+74.*hz(f+5.)*hz(f+6.))*(.7+.5*weit); vec2 k=d-vec2(cos(w),sin(w))*(190.+520.*hz(f+1.))*weit; k=mat2(cos(t),-sin(t),sin(t),cos(t))*k;
    float e=max(abs(k.x)*1.15+.32*k.y,abs(k.y)*1.05)-s; if(e<0.) o=vec2(1.,max(step(-4.,e),step(abs(k.x-.25*k.y+s*.2),2.)*step(k.y,s*.3))); } return o; }
vec3 schlag(vec3 bild,vec4 I,float m,vec2 p,vec2 q){
  vec2 d=p-uImpact.xy, e=vec2(cos(uWinkel),sin(uWinkel)), nr=vec2(-e.y,e.x); float ph=uImpact.z, s=uImpact.w, r=length(d*vec2(1.,1.25)), an=atan(d.y*1.25,d.x)/6.2832, l=dot(d,e), h=dot(d,nr), g=1.-clamp(r/1500.,0.,1.);
  float fig=sst(.15,.4,I.a), held=1.-min(1.,abs(I.a-.5)*4.), gross=ph>3.5?uHiebT:0.; vec3 C=uImpC, x; bool auf=ph>3.5, lang=ph>2.5;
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
    else { x=TINTE*(lang?.6:1.)+C*schein*(lang&&!auf?.35:.75); x=mix(x,TINTE*.4,fig); x=mix(x,kontur,rand*(lang?clamp(.35+1.4*g,0.,1.):1.)); x=mix(x,lang&&!auf?C:PAPIER,z); } }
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
  else { // Tusche: Strahlen auf Papier, dann umgekehrt in der Farbe des Elements
    float n=rb(vec2(an*1024.+s*300.,r*.045+50.+s*90.))*.55+rr(vec2(an*2048.+600.,r*.02))*.22, strich=sst(.52,.57,n+.30*g-.02), kern=1.-sst(90.,150.,r+130.*(n-.4));
    if(ph<1.5){ x=mix(PAPIER,TINTE,max(strich*(1.-kern),0.)); x=mix(x,TINTE,fig); x=mix(x,PAPIER,clamp(m*.9-.5,0.,1.)*(1.-fig)); }
    else { x=mix(TINTE,C,strich); x=mix(x,PAPIER,max(kern,sst(.70,.78,n+.30*g))); x=mix(x,TINTE,fig*.92); x=mix(x,mix(C,PAPIER,.75),clamp(m-.35,0.,1.)); } }
  return mix(x,min(I.rgb*1.1,vec3(1.)),held); }
`;
