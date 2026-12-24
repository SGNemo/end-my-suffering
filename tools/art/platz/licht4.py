from lib import *
def vier(M=.5,F=1.,B=1.,Sk=1.,feuer=(-10.2,2.6),lampen=((-5.92,5.2,2.1),),blitz=(4.2,-.3),lf=(1,.52,.2),mond=(6,14,13),wolke=(-9,16,13)):
    m=licht('SUN',mond,(.55,.68,1),1.6*M,.03,(0,0,0),'M'); f=[licht('POINT',(*feuer,1.0),(1,.42,.12),420*F,.35,name='F')]+[licht('POINT',p,lf,70*F,.08,name='F') for p in lampen]
    pass
    s=licht('SUN',wolke,(.72,.82,1),3.4*Sk,.05,(0,0,0),'S')
    return {'M':([m],(.35,.45,.75),.06*M),'F':(f,(0,0,0),0),'S':([s],(.5,.62,1),.30*Sk)}
