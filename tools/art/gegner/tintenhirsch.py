"""Tintenhirsch (Foto des Auftraggebers): alter Hirsch, Kopf und Geweih sind zur Tuschezeichnung geworden. Er scharrt (`s`, Schleife), rennt mit gesenktem Geweih, bäumt sich auf und wirft sich hinein. Die erste Hälfte des Todes ist ein Sturz auf die Vorderläufe, `stolpert` in tinte.ts benutzt sie mit."""
from fotofigur import *
RAHMEN=(700,430,85); ZU=ZU+[('s',14)]
IK={'roehre.L':(2,'hand.L'),'roehre.R':(2,'hand.R'),'lauf.L':(3,'zeh.L'),'lauf.R':(3,'zeh.R')}; LOSE={'ik:'+k:0 for k in IK}
def baue():
    global A
    A,o,K=figur('tintenhirsch',2.6,IK,relief=.7,fleck=.6); A.o.rotation_euler=(0,0,math.radians(-74)); A.o.location=(.95,0,0); return A
Z={'becken':(0,0,0,0,0,-.05),'hals':(-12,0,0),'kopf':(-4,0,0),'z_hand.L':(0,0,0,0,-.04,0),'z_zeh.R':(0,0,0,0,-.04,0)}
def haltung(z,u,f):
    if z=='r':   # Flanken pumpen, der Kopf wiegt schwer unter dem Geweih, einmal je Runde schüttelt er ihn
        a=welle(u,2); s=welle(u); k=weich((u-.46)/.06)-weich((u-.66)/.08); w=k*welle(u,8)
        H=H_(Z,{'becken':(.4*a,.8*s,.8*s,.015*s,0,-.010*a),'bauch':(-.5*a,0,0),'brust':(-.8*a,0,-1*s),'hals':(2.2*a-4*k,1.5*w,5*welle(u,1,-.1)),'kopf':(-1.8*a,5*w,4*welle(u,1,-.18)+4*w),'s1':(4*a,0,10*welle(u,3)),'z_hand.R':(18*k*max(0,welle(u,2,.1)),0,0,0,0,.05*k*max(0,welle(u,2,.1)))})
    elif z=='s':   # Kopf tief, der nahe Vorderlauf reißt die Erde auf: schnell zurück, langsam vor
        p=(u*2)%1; vor=weich(p/.45); weg=weich((p-.45)/.22)-0.; y=-.30*vor+.52*weg-.22*weich((p-.70)/.30); hoch=.20*math.sin(math.pi*min(1,p/.45))+.07*math.sin(math.pi*max(0,min(1,(p-.72)/.28))); s=welle(u,2,-.1)
        H=H_(Z,{'becken':(5+1*s,0,0,0,.08-.03*s,-.05),'brust':(4+1.5*s,0,0,0,0,-.05),'hals':(-2+3*s,0,3*welle(u)),'kopf':(1-3*s,2*welle(u,2),3*welle(u)),'s1':(-20,0,12*welle(u,2)),'z_hand.L':(26*math.sin(math.pi*min(1,p/.45))+10*weg*(1-weich((p-.70)/.3)),0,0,0,y,hoch),'z_zeh.L':(0,0,0,0,.08,0),'z_hand.R':(0,0,0,0,-.08,0)})
    elif z=='a':
        tief=H_(Z,{'becken':(6,0,0,0,.10,-.06),'brust':(5,0,0,0,0,-.05),'hals':(-5,0,0),'kopf':(2,0,0),'s1':(-26,0,0)})
        baeumt=H_(Z,{'becken':(-23,0,0,0,.14,-.08),'bauch':(-3,0,0),'brust':(-4,0,0),'hals':(12,0,0),'kopf':(8,0,0),'s1':(-10,0,0),'elle.L':(-50,0,0),'elle.R':(-40,0,0),'roehre.L':(100,0,0),'roehre.R':(90,0,0),'z_hand.L':(70,0,0,0,.06,.62),'z_hand.R':(66,0,0,0,-.06,.52)})
        ramme=H_(Z,{'becken':(10,0,0,0,-.42,.06),'brust':(5,0,0,0,0,-.03),'hals':(-4,0,0),'kopf':(6,0,0),'s1':(26,0,0),'z_hand.L':(-10,0,0,0,-.34,.0),'z_hand.R':(-6,0,0,0,-.50,.02),'z_zeh.L':(50,0,0,0,.42,.30),'z_zeh.R':(56,0,0,0,.30,.38)})
        reisst=H_(Z,{'becken':(-5,0,0,0,-.18,-.02),'brust':(-6,0,0),'hals':(-28,0,8),'kopf':(-22,4,8),'z_hand.L':(0,0,0,0,-.24,0),'z_hand.R':(10,0,0,0,-.30,.05)})
        H=lage(u,[(0,Z),(.14,tief),(.30,H_(tief,{'becken':(0,0,0,0,-.06,0)})),(.47,baeumt),(.6,ramme),(.70,reisst),(.82,H_(Z,{'hals':(-6,0,2),'becken':(2,0,0,0,.02,-.05)})),(1,Z)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-3,-4,5,0,.14,-.04),'brust':(-4,0,6),'hals':(-24,0,14),'kopf':(-14,12,12),'s1':(-20,0,0),'z_hand.L':(16,0,0,0,.08,.10)})),(.4,H_(Z,{'becken':(3,2,0,0,.04,-.08),'hals':(10,0,-4),'kopf':(8,-5,0)})),(1,Z)])
    else:   # die Vorderläufe knicken ein, Geweih in die Erde, dann sinkt er in sich zusammen, der Kopf liegt auf
        knie=H_(Z,{'becken':(25,2,0,0,-.10,-.22),'bauch':(4,0,0),'brust':(6,0,0),'hals':(-46,0,8),'kopf':(-20,6,6),'elle.L':(-50,0,0),'elle.R':(-46,0,0),'roehre.L':(105,0,0),'roehre.R':(105,0,0),'z_hand.L':(90,0,0,0,.36,.12),'z_hand.R':(94,0,0,0,.46,.12),'s1':(20,0,0)})
        VOR={k:knie[k] for k in ('elle.L','elle.R','roehre.L','roehre.R')}
        lieg=H_(Z,VOR,{'becken':(-8,-8,0,.04,-.06,-1.20),'bauch':(0,0,0),'brust':(2,0,0),'hals':(4,0,-4),'kopf':(-26,-6,0),'s1':(-10,0,0),'z_hand.L':(90,0,0,0,.30,.06),'z_hand.R':(94,0,0,0,.38,.06),'schenkel.L':(-24,0,0),'schenkel.R':(-24,0,0),'bein.L':(36,0,0),'bein.R':(36,0,0),'lauf.L':(-24,0,0),'lauf.R':(-24,0,0),'z_zeh.L':(50,0,0,0,-.78,.05),'z_zeh.R':(50,0,0,0,-.88,.05)})
        H=lage(u,[(0,H_(Z,{'hals':(-14,0,8),'kopf':(-10,8,6)})),(.27,knie),(.40,H_(knie,{'becken':(2,0,0,0,-.04,-.04),'hals':(4,0,0)})),(.62,lieg),(.72,H_(lieg,{'becken':(0,3,0,0,0,.04),'hals':(-5,0,0)})),(.84,lieg),(1,lieg)])
    A.stelle(H,f)
