import json,sys,os,urllib.request as u
import os; Z=os.environ['WERK']+'/ph/'
g=lambda x:u.urlopen(u.Request(x,headers={'User-Agent':'game-asset-build/1.0'}),timeout=60).read()
for n in sys.argv[1:]:
    os.makedirs(Z+n,exist_ok=True); f=json.loads(g('https://api.polyhaven.com/files/'+n))
    for a,b in(('Diffuse','c'),('Rough','r'),('nor_gl','n'),('Displacement','d')):
        if a in f: open(Z+f'{n}/{b}.jpg','wb').write(g(f[a]['2k']['jpg']['url']))
