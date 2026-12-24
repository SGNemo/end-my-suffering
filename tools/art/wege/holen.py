"""Vorlagen von Poly Haven (CC0): python3 holen.py <werk> <modell oder textur> …"""
import json, sys, os, urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
MODELLE = json.loads(u.urlopen(u.Request('https://api.polyhaven.com/assets?t=models', headers={'User-Agent': 'game-asset-build/1.0'})).read())
Z = sys.argv[1]+'/ph/'
g = lambda url: u.urlopen(u.Request(url, headers={'User-Agent': 'game-asset-build/1.0'}), timeout=90).read()
def m(n):
    d = Z+n
    if os.path.exists(d+'/fertig'): return n+' da'
    try:
        f = json.loads(g('https://api.polyhaven.com/files/'+n)); os.makedirs(d, exist_ok=True)
        if n in MODELLE:
            r = f['gltf'].get('2k', f['gltf']['1k'])['gltf']; open(d+'/m.gltf', 'wb').write(g(r['url']))
            for k, v in r['include'].items():
                p = os.path.normpath(d+'/'+k); assert p.startswith(d+'/'); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(g(v['url']))
        else:
            for a, b in (('Diffuse', 'c'), ('Rough', 'r'), ('Displacement', 'h')): open(d+f'/{b}.jpg', 'wb').write(g(f[a]['2k']['jpg']['url']))
        open(d+'/fertig', 'w').close(); return n+' ok'
    except Exception as e: return n+' '+repr(e)[:90]
with T(8) as t: print(*t.map(m, sys.argv[2:]), sep='\n')
