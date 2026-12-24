"""Vierbeiner mit echtem Fell: Hund, Katze und Esel aus freien Grundformen (Quaternius, CC0), eigenes Skelett, eigene Ranken."""
from form import *
HUND={'becken':((0,.95,1.80),(0,.2,1.80),None),'brust':((0,.2,1.80),(0,-.9,1.75),'becken'),'hals':((0,-.95,1.85),(0,-1.65,2.45),'brust'),'kopf':((0,-1.65,2.45),(0,-2.35,2.42),'hals'),'kiefer':((0,-1.75,2.32),(0,-2.25,2.28),'kopf'),'s1':((0,1.05,2.05),(0,1.40,2.45),'becken'),'s2':((0,1.40,2.45),(0,1.22,3.0),'s1')}
for q,x in (('.L',1),('.R',-1)): HUND.update({'ohr'+q:((.17*x,-1.80,2.80),(.24*x,-1.86,3.1),'kopf'),'schenkel'+q:((.26*x,.80,1.65),(.32*x,.62,1.0),'becken'),'bein'+q:((.32*x,.62,1.0),(.32*x,1.20,.62),'schenkel'+q),'lauf'+q:((.32*x,1.20,.62),(.33*x,1.02,.10),'bein'+q),'zeh'+q:((.33*x,1.02,.10),(.33*x,.72,.04),'lauf'+q),'arm'+q:((.26*x,-.98,1.55),(.30*x,-.82,1.0),'brust'),'elle'+q:((.30*x,-.82,1.0),(.31*x,-.92,.16),'arm'+q),'hand'+q:((.31*x,-.92,.16),(.31*x,-1.18,.05),'elle'+q)})
IKH={'lauf.L':(3,'zeh.L'),'lauf.R':(3,'zeh.R'),'elle.L':(2,'hand.L'),'elle.R':(2,'hand.R')}; LOSE={'ik:'+k:0 for k in IKH}
RH={'becken':.62,'brust':.62,'hals':.42,'kopf':.40,'kiefer':.16,'ohr':.14,'s1':.2,'s2':.2,'schenkel':.34,'bein':.24,'lauf':.18,'zeh':.18,'arm':.28,'elle':.2,'hand':.2}
NORM=1.15   # Haare, die zu flach liegen, stecken auf der Brust und am Rücken in der Haut
def hund(name,F,farbe,bauch,lang=.010,n=1500,kinder=26,mesh=('husky','Cube'),dick=.0045,auge=None):
    """F: Größe. Liefert Skelett und Netz, das Fell geht mit."""
    o=tier(*mesh)
    for v in o.data.vertices:
        c=v.co
        if c.z<.89 and -1.7<c.y<-.99: c.y+=.27
        if c.y>1.02 and c.z>1.9 and mesh[0]=='husky': c.y-=.05
    ha=haar('fell_'+name,farbe,.5,.45); hb=haar('unten_'+name,bauch,.5,.4); na=glatt('nase_'+name,(.012,.010,.010),.22,mantel=.6); ga=glatt('auge_'+name,(.015,.010,.006),.05,mantel=1) if auge is None else auge
    haut=glatt('haut_'+name,tuple(x*.7 for x in farbe),.8)
    for i,m in enumerate(list(o.data.materials)): o.data.materials[i]=haut
    A=Skelett(name,{k:v for k,v in HUND.items()},IKH); A.binde(o,RH,None,5); mod(o,'SUBSURF',levels=1,render_levels=1)
    kl=lambda c:weich(-c.y,1.95,2.35) # Schnauze kurz
    gruppe(o,'dicht',lambda c,n_:1-weich(-c.y,2.24,2.36)); gruppe(o,'lang',lambda c,n_:max(.16,(1-.75*weich(-c.y,1.6,2.0))*(.38+.62*weich(c.z,.7,1.5))*(1+.0*c.z)*(.75+.25*noise.noise(c*2.3))))
    gruppe(o,'hell',lambda c,n_:(1-weich(-c.y,2.24,2.36))*weich(-n_.z,.2,.7)*(c.z>.9))
    fell(o,n,lang,ha,kinder,dick,'dicht',.012,.55,zug=(0,.75,-.35),laenge='lang',normal=NORM); fell(o,n//4,lang,hb,kinder,dick,'hell',.012,.55,zug=(0,.6,-.6),laenge='lang',normal=.3,saat=5)
    a=dreh('nase',[(.001,-.07),(.07,-.04),(.08,.02),(.05,.06),(.001,.07)],na,16); a.location=(0,-2.40,2.50); a.scale=(1,.8,.8); A.haenge(a,'kopf')
    if auge is not False:
        for x in (-1,1): e=dreh('auge',[(.001,-.05),(.04,-.03),(.052,0),(.04,.03),(.001,.05)],ga,14); e.location=(x*.165,-1.99,2.66); A.haenge(e,'kopf')
    return A,o
def um_leib(A,o,y0,y1,runden,r=.05,saat=1,knochen=('becken','brust','hals'),mitte=1.8,rose=(),z1=None):
    """Ranke um den Leib eines Vierbeiners, dazu Rosen auf dem Rücken: rose = [(Stelle 0..1, Größe)]."""
    from mathutils.bvhtree import BVHTree
    T=BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons]); P=[]; n=int(runden*16)
    for i in range(n+1):
        u=i/n; a=runden*6.283*u+saat; y=y0+(y1-y0)*u+.08*math.sin(i*1.3); m=mitte+((z1 or mitte)-mitte)*u; d=V3((math.sin(a),0,math.cos(a))); t=T.ray_cast(V3((0,y,m))+d*2,-d); P.append((t[0] if t[0] and (t[0]-V3((0,y,m))).length<.95 else V3((0,y,m))+d*.55)+d*r*.9)
    s,do,l=pflanze(); R=[]
    for u,g in rose:
        k=max(P,key=lambda p:p.z-6*abs(p.y-(y0+(y1-y0)*u))); R.append((k+V3((0,0,r)),g))
    for w in ranke(P,s,do,r,saat,blatt_=l,rose=R,dichte=.12):
        if w.type=='CURVE': w=zu_netz(w)
        A.binde(w,RH,lambda x:x in knochen,2,3)
from mathutils import noise
