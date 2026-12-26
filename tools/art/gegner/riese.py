"""Hungriger Riese: fetter, bleicher Oger mit nackter Haut, Lendenleder, Strick und Nagelkeule."""
from leute import *
RAHMEN=(640,440,130)
def keule(g,m,eisen):
    """Baumstrunk mit rostigen Nägeln, liegt in der Hand und zeigt nach -Y."""
    P=[(.001,-.42),(.075,-.42),(.085,-.36),(.07,-.25),(.075,0),(.09,.35),(.13,.75),(.20,1.15),(.235,1.45),(.225,1.75),(.17,1.92),(.001,1.96)]; o=dreh('keule',P,m,28,.10,5); R=random.Random(3); T=[o]
    for i in range(26):
        z=R.uniform(.95,1.8); a=R.random()*6.28; r=.13+.12*weich(z,.75,1.45); d=V3((math.cos(a),math.sin(a),R.uniform(-.2,.3))); p=V3((0,0,z))+d*r*.8; T.append(rohr('nagel',[p,p+d*.10,p+d*R.uniform(.14,.2)],[.020,.018,.004],eisen,2)); k=dreh('ring',[(.0,.0),(.0,.0)],eisen,4); bpy.data.objects.remove(k)
    for z in (.62,1.98-.45): T.append(rohr('band',[(1.04*(.12 if z<1 else .232)*math.cos(t*math.pi/8),1.04*(.12 if z<1 else .232)*math.sin(t*math.pi/8),z+.01*math.sin(t*2)) for t in range(17)],.022,eisen,2))
    Q=Matrix.Translation(g)@V3((0,-1,0)).to_track_quat('Z','X').to_matrix().to_4x4()
    for t in T: t.matrix_world=Q@t.matrix_world
    return T
def wanst(V,W,J):
    """Ein einziger schwerer Bauch, der vorn über den Lendenschurz hängt, dazu ein breiter Rücken: Mit den Reglern allein entstehen eine Wespentaille und ein Ballon."""
    V=V.copy(); r=sum(W[k] for k in ('becken','bauch','brust')); o,u=J['neck01____head'][2],J['spine05____head'][2]; L=o-u; my=J['spine03____head'][1]; m=np.array([0,my-.16*L,u+.30*L]); R=np.array([.60,.66,.56])*L   # Mitte und Halbmesser des Bauchs
    d=(V-m)/R; n=np.linalg.norm(d,axis=1)+1e-6; vorn=np.clip((my+.16*L-V[:,1])/(.34*L),0,1); vorn=vorn*vorn*(3-2*vorn); h=(V[:,2]-u)/L; zone=np.clip((h+.16)/.16,0,1)*np.clip((.86-h)/.34,0,1); k=(zone*np.clip(r,0,1))*(.35+.65*vorn); Z=m+d/n[:,None]*R; V+=(Z-V)*(k*(n<1.02)*.86)[:,None]
    s=k*np.clip(1-h/.5,0,1)*vorn; V[:,2]-=s*.085*L   # nach unten sackt er durch
    b=np.clip(W['brust'],0,1); dx=(np.abs(V[:,0])-.33*L)/(.27*L); dz=(h-.80)/np.where(h<.80,.13,.24); g=np.exp(-dx*dx-dz*dz)*b*vorn; V[:,1]-=g*.10*L; V[:,2]-=g*.05*L   # schwere, hängende Brust
    c=J['head____head'].copy(); g=np.clip(W['kopf']+W['kiefer'],0,1)[:,None]; V+=(V-c)*g*np.array([.30,.26,.20])   # großer Schädel, unten breit
    for k in ('jaw____head','jaw____tail','head____tail'): J[k]=c+(J[k]-c)*np.array([1.30,1.26,1.20])
    return V
def seiten(**k): return {f'armslegs/{s}-{a.replace("_","-")}-incr':v for a,v in k.items() for s in 'lr'}
def baue():
    global A,M
    M=Mensch({**seiten(upperleg_fat=1.1,upperleg_muscle=.8,upperleg_scale_horiz=.8,upperleg_scale_depth=.8,lowerleg_fat=.9,lowerleg_muscle=1,lowerleg_scale_horiz=.8,lowerleg_scale_depth=.8,foot_scale=1.3,hand_scale=2.2,hand_fingers_diameter=1.7,upperarm_fat=1.3,upperarm_muscle=1.2,upperarm_scale_vert=.6,lowerarm_scale_vert=.7,lowerarm_muscle=1.5,lowerarm_fat=1.1,lowerarm_scale_horiz=1.3,lowerarm_scale_depth=1.3,upperarm_shoulder_muscle=1.2),'stomach/stomach-tone-decr':.6,'neck/neck-scale-horiz-incr':1.3,'neck/neck-scale-depth-incr':1.2,'neck/neck-double-incr':1.2,'neck/neck-scale-vert-decr':.6,'head/head-age-incr':.8,'head/head-fat-incr':1,'head/head-square':.5,'chin/chin-width-incr':1.2,'chin/chin-jaw-drop-incr':.6,'mouth/mouth-scale-horiz-incr':1,'mouth/mouth-lowerlip-volume-incr':1,'mouth/mouth-angles-down':1,'nose/nose-width2-incr':1,'nose/nose-flaring-incr':1,'torso/torso-scale-horiz-incr':.8,'torso/torso-scale-depth-incr':.5,'torso/torso-muscle-pectoral-incr':.4,'nose/nose-scale-horiz-incr':1.4,'nose/nose-volume-incr':.9,'chin/chin-prognathism-incr':1.2,'forehead/forehead-scale-vert-decr':.8,'expression/units/caucasian/eyebrows-left-down':1,'expression/units/caucasian/eyebrows-right-down':1,'expression/units/caucasian/mouth-open':.25},{'male-old-averagemuscle-maxweight':.6,'male-old-maxmuscle-maxweight':.4},hoehe=4.25,haut='old_caucasian_male',ton=(.74,.80,.66),hell=.72,sat=.6,rau=.62,beule=.22,spreiz=18,schmutz=.72,form=wanst)
    k=M.koerper(2); A=M.sk; leder=foto('brown_leather',.9,ton=(.75,.6,.5),hell=.55,relief=1.5); eisen=foto('metal_plate_02',.9,ton=(.60,.38,.26),hell=.5,metall=.7); h=V3(M.K['becken'][0]).z
    M.rock('lende',leder,h-.06,h-.98,.30,1.03,n=200,reihen=30,falten=.04,fetzen=3,tief=.13,zahl=17,folgt=.62,auf=k); M.rock('fetzen',foto('brown_leather',.6,ton=(.62,.5,.4),hell=.42,relief=1.6),h-.04,h-.52,.40,1.06,n=200,reihen=20,saat=9,falten=.04,fetzen=2.2,tief=.10,zahl=13,folgt=.7,auf=k,luft=.05)
    for z in (-.02,.04): M.rock('strick',foto('rough_linen',.25,ton=(.7,.55,.36),hell=.6,relief=2),h+z,h+z-.05,0,1.05,reihen=4,falten=.02,dick=.045,auf=k,luft=.05,eng=True)
    for t in keule(M.griff('R'),foto('pine_bark',.8,ton=(.8,.72,.65),hell=.7,relief=2),eisen): A.haenge(t,'hand.R')
    A.o.scale=(1.10,1.10,1.); A.o.rotation_euler=(0,0,math.radians(-56)); return A
def G(**k): return {a.replace('_','.'):b for a,b in k.items()}
STEH=lambda: plus({'becken':(4,0,-8,0,.06,-.15),'bauch':(9,0,4),'brust':(12,0,6),'hals':(-4,0,4),'kopf':(-10,0,4),'kiefer':(6,0,0),'schulter.R':(0,0,0),'arm.R':(-26,14,0),'elle.R':(-96,0,0),'hand.R':(-4,0,-6),'arm.L':(-20,-42,0),'elle.L':(-30,0,6),'hand.L':(-8,0,0),
 'z_fuss.L':(0,0,18,.10,-.22,0),'z_fuss.R':(0,0,-14,-.10,.16,0)},M.faust('R',1,1.7),M.faust('L',.45))
def ruhe(u):
    a=welle(u,2); s=welle(u); k=welle(u,1,.2)
    return plus(STEH(),{'becken':(0,0,1.2*s,.05*s,0,-.018*a),'bauch':(-1.5*a,1.2*s,0),'brust':(-2.6*a,-1.5*s,1.5*s),'schulter.L':(0,-3*max(0,a),0),'schulter.R':(0,3*max(0,a),0),'hals':(1.5*a,0,2*k),'kopf':(2*a+2*k,2*k,7*k),'kiefer':(4*max(0,-a),0,0),'arm.R':(2.5*a,0,0),'elle.R':(-2*a,0,0),'hand.R':(4*welle(u,2,-.12),0,0),'arm.L':(3*welle(u,2,-.08),0,0),'elle.L':(-5*welle(u,2,-.16),0,0),'finger1.L':(0,14*max(0,welle(u,1,-.3)),0),'finger2.L':(0,16*max(0,welle(u,1,-.36)),0)})
def haltung(z,u,f):
    Z=STEH(); hol=plus(Z,{'becken':(-10,0,14,0,.16,-.08),'bauch':(-14,0,8),'brust':(-20,0,10),'kopf':(14,0,-14),'kiefer':(16,0,0),'arm.R':(-128,6,0),'elle.R':(30,0,0),'hand.R':(26,0,0),'arm.L':(-58,-22,0),'elle.L':(-20,0,0)})
    schlag=plus(Z,{'becken':(22,0,-18,0,-.26,-.30),'bauch':(16,0,-8),'brust':(18,0,-14),'hals':(-10,0,0),'kopf':(-22,0,14),'kiefer':(22,0,0),'arm.R':(-44,4,0),'elle.R':(82,0,0),'hand.R':(26,0,0),'arm.L':(44,-24,0),'elle.L':(-20,0,0),'z_fuss.L':(0,0,0,0,-.22,0)})
    if z=='r': H=ruhe(u)
    elif z=='a': H=rechts(Z,lage(u,[(0,Z),(.18,plus(Z,{'becken':(8,0,0,0,.05,-.14),'arm.R':(20,0,0)})),(.40,hol),(.47,plus(hol,{'brust':(-4,0,3),'arm.R':(-10,0,0)})),(.6,schlag),(.70,plus(schlag,{'becken':(5,0,0,0,0,-.06),'brust':(5,0,0),'kopf':(6,0,0)})),(.80,plus(schlag,{'becken':(-3,0,0,0,0,.03),'arm.R':(-6,0,0)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,plus(Z,{'becken':(-10,0,10,0,.12,-.05),'bauch':(-10,4,8),'brust':(-14,4,12),'hals':(-10,0,8),'kopf':(-20,8,22),'kiefer':(18,0,0),'arm.L':(-30,-26,0),'elle.L':(-30,0,0),'arm.R':(14,8,0)})),(.35,plus(Z,{'becken':(4,0,3,0,.03,-.07),'brust':(9,0,-3),'kopf':(14,-4,-8),'arm.L':(-12,-6,0)})),(.7,plus(Z,{'brust':(-3,0,1),'kopf':(-3,0,2)})),(1,Z)])
    else:
        knie=plus(Z,{'becken':(10,0,6,0,.05,-.95),'bauch':(12,0,0),'brust':(10,0,0),'kopf':(24,6,0),'arm.R':(30,0,0),'elle.R':(70,0,0),'arm.L':(-16,0,0),'z_fuss.L':(0,0,0,0,-.1,0),'z_fuss.R':(50,0,0,0,.55,.12)})
        lieg=plus(Z,{'becken':(78,0,10,0,.10,-1.50),'bauch':(-6,0,0),'brust':(-6,0,0),'hals':(-8,0,16),'kopf':(-16,20,34),'kiefer':(8,0,0),'arm.R':(-110,16,0),'elle.R':(70,0,0),'hand.R':(62,0,-20),'arm.L':(-74,-34,0),'elle.L':(-16,0,0),'schenkel.L':(-3,-6,0),'schenkel.R':(-9,8,0),'bein.L':(6,0,0),'bein.R':(14,0,0),'fuss.L':(50,0,0),'fuss.R':(48,0,0),'ik:bein.L':0,'ik:bein.R':0})
        for k in ('z_fuss.L','z_fuss.R'): lieg[k]=knie[k]
        H=lage(u,[(0,plus(Z,{'kopf':(-24,0,16),'brust':(-12,0,6)})),(.27,knie),(.5,plus(lieg,{'becken':(3,0,0,0,0,-.03)})),(.6,plus(lieg,{'becken':(-4,0,0,0,0,.06),'brust':(-5,0,0)})),(.72,lieg),(1,plus(lieg,{'kiefer':(4,0,0),'finger1.L':(0,-16,0)}))])
    A.stelle(H,f)
