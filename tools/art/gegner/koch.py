"""Schlafwandelnder Koch: fett, Augen zu, fleckige Schürze, eingesunkene Haube, Hackbeil, von Dornen umwachsen."""
from leute import *
RAHMEN=(450,340,85)
def baue():
    global A,M
    M=Mensch({'stomach/stomach-pregnant-incr':2.1,'hip/hip-scale-horiz-incr':.6,'neck/neck-double-incr':1.3,'neck/neck-scale-horiz-incr':.8,'nose/nose-volume-incr':1,'nose/nose-scale-horiz-incr':.8,ZU_[0]:1,ZU_[1]:1,'expression/units/caucasian/mouth-open':.45},{'male-old-averagemuscle-maxweight':1.25},hoehe=2.75,ton=(.80,.80,.72),hell=.72,sat=.55,rau=.45,spreiz=14,schmutz=.5)
    M.zieh('outfits','male_casualsuit01',(.30,.26,.24),.8,.4); M.zieh('shoes','shoes04',(.5,.45,.4),.35); M.koerper(1); A=M.sk; h=V3(M.K['becken'][0]).z; b=V3(M.K['hals'][0]).z; fleck=foto('rough_linen',.30,ton=(.80,.70,.52),hell=.62,sat=.1,relief=.35); N=fleck.node_tree.nodes; L=fleck.node_tree.links; p=N['Principled BSDF']; von=p.inputs['Base Color'].links[0].from_socket; n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.6; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.7; t=N.new('ShaderNodeTexCoord'); L.new(t.outputs['Object'],n.inputs[0]); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.42; e[0].color=(1,1,1,1); e[1].position=.60; e[1].color=(.20,.07,.035,1); L.new(n.outputs[0],r.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(von,x.inputs[6]); L.new(r.outputs[0],x.inputs[7]); L.new(x.outputs[2],p.inputs['Base Color'])
    M.rock('schuerze',fleck,h+.52,h-.95,.10,1.17,n=200,reihen=34,falten=.05,schlitz=None,fetzen=3,flare=.0,tief=.12,zahl=15,folgt=.90)
    K=M.K; k=V3(K['kopf'][1]); w=foto('rough_linen',.35,ton=(.85,.80,.68),hell=.72,sat=.1,relief=.35); haube=dreh('haube',[(.235,-.06),(.245,0),(.24,.10),(.235,.14),(.30,.22),(.37,.34),(.38,.46),(.30,.56),(.15,.60),(.001,.60)],w,56,.045,3); R=random.Random(4)
    for v in haube.data.vertices:
        c=v.co; a=math.atan2(c.y,c.x); f=weich(c.z,.10,.3); s=1+.07*f*math.sin(a*17)+.05*f*math.sin(a*7+1); c.x*=s; c.y*=s; c.x+=.24*weich(c.z,.15,.6)**1.3; c.y+=.06*f; c.z-=.16*weich(c.z,.2,.6)*weich(c.x,-.1,.5)
    mod(haube,'SUBSURF',levels=1,render_levels=1); haube.scale=(.70*2.75/3,.70*2.75/3,.78*2.75/3); haube.location=V3((0,V3(K['kopf'][0]).y-.035,k.z-.09)); haube.rotation_euler=(math.radians(-10),math.radians(4),0); A.haenge(haube,'kopf')
    b_=lade('hatchet') if False else None; st=stahl(.5,.8); T=[dreh('griff',[(.001,-.16),(.035,-.16),(.03,0),(.034,.18),(.001,.18)],foto('dark_wood',.4,hell=.7),14),blatt('beil',[(.02,.17),(.02,.66),(-.12,.72),(-.36,.70),(-.38,.20),(-.20,.17)],.04,st,(-.02,.43))]; in_hand(M,'R',T)
    T=baum(M); wickel(M,h+.62,b-.35,1.6,.034,2,.4,T=T,rose=None); um_glied(M,'arm.L',.165,2.2,.022,5); um_glied(M,'elle.L',.12,2.4,.02,6); um_glied(M,'bein.R',.15,2.5,.022,8)
    A.o.rotation_euler=(0,0,math.radians(-56)); return A
def steh(): return H_({'becken':(2,0,-6,0,.02,-.06),'bauch':(2,0,0),'brust':(8,0,0),'hals':(-6,6,0),'kopf':(-14,12,6),'kiefer':(4,0,0),'arm.R':(-8,20,0),'elle.R':(-34,0,0),'hand.R':(-14,0,0),'arm.L':(-52,-8,0),'elle.L':(-30,0,0),'hand.L':(38,0,0)},M.faust('R'),M.faust('L',.25),fuesse((0,0,20,.05,-.10,0),(0,0,-16,-.05,.12,0)))
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # schwankt im Schlaf, sackt weg und fängt sich
        a=welle(u,2); s=welle(u); n=max(0,welle(u,1,-.2))**3; H=H_(Z,{'becken':(1.5*s,3*s,0,.07*s,.02*a,-.01*a),'bauch':(-1.5*a,-2*s,0),'brust':(-2.4*a+5*n,-2.5*welle(u,1,-.06),0),'hals':(8*n,3*welle(u,1,-.12),0),'kopf':(16*n+2*a,7*welle(u,1,-.16),4*s),'kiefer':(4*max(0,-a),0,0),'arm.L':(4*welle(u,1,-.15)+5*n,2*s,0),'elle.L':(-4*welle(u,2,-.2),0,0),'hand.L':(9*welle(u,1,-.3),0,0),'arm.R':(5*welle(u,1,-.2),3*s,0),'elle.R':(-4*welle(u,1,-.28),0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-8,-4,18,0,.12,-.05),'brust':(-16,0,14),'hals':(-14,0,0),'kopf':(-20,-14,-16),'kiefer':(10,0,0),'arm.R':(-150,8,0),'elle.R':(-34,0,0),'arm.L':(-20,-10,0)}); hieb=H_(Z,{'becken':(20,0,-18,0,-.24,-.22),'bauch':(12,0,-6),'brust':(20,0,-14),'hals':(-14,0,0),'kopf':(6,-10,14),'arm.R':(-44,0,0),'elle.R':(20,0,0),'hand.R':(16,0,0),'arm.L':(74,-22,0),'elle.L':(0,0,0),'z_fuss.L':(0,0,0,0,-.30,0)})
        H=rechts(Z,lage(u,[(0,Z),(.4,hol),(.48,H_(hol,{'arm.R':(-6,0,0)})),(.6,hieb),(.72,H_(hieb,{'becken':(4,0,0,0,0,-.05),'kopf':(14,0,0)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-10,6,12,0,.13,-.05),'bauch':(-8,4,0),'brust':(-16,6,8),'hals':(-22,0,0),'kopf':(-34,-14,14),'kiefer':(14,0,0),'arm.L':(-20,-24,0),'arm.R':(16,16,0)})),(.42,H_(Z,{'becken':(5,-3,0,0,.02,-.07),'brust':(9,-4,0),'kopf':(16,8,0),'arm.L':(18,4,0)})),(.72,H_(Z,{'brust':(-3,2,0),'kopf':(-6,-4,0)})),(1,Z)])
    else:   # kippt schlafend nach hinten
        kipp=H_(Z,{'becken':(-36,-6,10,0,.42,-.45),'bauch':(8,0,0),'brust':(6,0,0),'hals':(-10,0,0),'kopf':(-30,-10,0),'arm.L':(-50,-30,0),'arm.R':(-60,30,0),'z_fuss.L':(-24,0,0,0,-.05,.06)}); lieg=H_(Z,{'becken':(-88,0,16,0,.55,-1.10),'bauch':(2,0,0),'brust':(0,0,0),'hals':(-8,-6,14),'kopf':(-14,-12,30),'kiefer':(6,0,0),'arm.R':(10,56,0),'elle.R':(24,0,0),'arm.L':(54,-46,0),'elle.L':(20,0,0),'schenkel.L':(-14,-10,0),'schenkel.R':(-6,12,0),'bein.L':(26,0,0),'bein.R':(10,0,0),'fuss.L':(-8,0,0),**FREI}); lieg.update({k:kipp[k] for k in ('z_fuss.L','z_fuss.R')})
        H=lage(u,[(0,H_(Z,{'kopf':(-30,0,0)})),(.26,kipp),(.5,lieg),(.59,H_(lieg,{'becken':(3,0,0,0,0,.05),'bauch':(-4,0,0),'arm.L':(-14,0,0)})),(.72,lieg),(1,H_(lieg,{'kopf':(0,6,8),'bauch':(-3,0,0)}))])
    A.stelle(H,f)
