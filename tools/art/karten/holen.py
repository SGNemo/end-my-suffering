import json,sys,os,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
import os; Z=os.environ['WERK']+'/ph/'
def g(url):
    return u.urlopen(u.Request(url,headers={'User-Agent':'game-asset-build/1.0'}),timeout=60).read()
def m(n):
    try:
        f=json.loads(g('https://api.polyhaven.com/files/'+n)); 
        if 'gltf' in f and 'Diffuse' not in f:
            r=f['gltf']['1k']['gltf']; d=Z+n; os.makedirs(d,exist_ok=True); open(d+'/m.gltf','wb').write(g(r['url']))
            for k,v in r['include'].items():
                p=os.path.normpath(d+'/'+k); assert p.startswith(d+'/')
                os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(g(v['url']))
        else:
            d=Z+n; os.makedirs(d,exist_ok=True)
            for a,b in (('Diffuse','c'),('Rough','r'),('nor_gl','n')):
                open(d+f'/{b}.jpg','wb').write(g(f[a]['2k']['jpg']['url']))
        return n+' ok'
    except Exception as e: return n+' '+repr(e)[:90]
with T(8) as t: print(*t.map(m,sys.argv[1:]),sep='\n')
