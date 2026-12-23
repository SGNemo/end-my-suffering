import sys
from r import *
n=sys.argv[-1]; mo,g,ro,te=DING.get(n,(None,)*4)
s=leer(); s.cycles.samples=80
EXTRA={'kelch1':('brass_goblets',1.05,(0,0,0),[1]),'kerze1':('brass_candleholders',1.1,(0,0,0),[2]),'flasche1':('wine_bottles_01',1.15,(0,0,12),[2]),'koenig':('chess_set',1.1,(0,0,0),[5]),'springer':('chess_set',1,(0,0,-60),[7]),'dolch1':('ornate_medieval_dagger',1.25,(0,0,0),[0]),'schild1':('kite_shield',1.2,(0,0,18),None),'kompass1':('seadogs_compass',1.1,(50,0,20),None),'loeffel1':('wooden_spoon',1.1,(0,0,0),None)}
if n in EXTRA: mo,g,ro,te=EXTRA[n]
e=lade(mo,te); passe(e,g,ro); a,b=box(e); k,r=lichter()
for l in k: l.data.energy*=1.7
cam((0,-4,1.4),(0,0,b.z/2),1.35); zwei('g_'+n,900,900,k,r)
