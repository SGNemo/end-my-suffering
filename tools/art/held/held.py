"""Held: Grundmodell verkleinern und umfärben: python3 tools/art/held/held.py model.vrm assets/held.glb violett|silber
Quelle: AvatarSample_C vom VRoid Project (pixiv), geladen aus dem npm-Paket @v-idol/vidol-agent-sample-c 1.0.0 (package/model.vrm).
Lizenz laut Datei: jeder darf es nutzen, verändern, weitergeben und kommerziell verwenden, Namensnennung nicht nötig.
Mantel, Haarstacheln, Axt, Haltungen und Schattierung kommen aus src/game/held3d.ts und haltung.ts."""
import json,struct,sys,io
import numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:];V=j['bufferViews']
raw=lambda i:b[V[i].get('byteOffset',0):][:V[i]['byteLength']]
new={j2['bufferView']:k for k,j2 in enumerate(j['images'])}
def hsv(c):return np.array(c,float)/255
def bearb(k,im):
    a=np.asarray(im.convert('RGBA')).astype(float)/255;c=a[...,:3];l=c.mean(-1,keepdims=True)
    if k==5: # Iris selbst gemalt: dunkler Ring, Lidschatten, Strahlen, glühender Halbmond unten, doppelter Glanz
        H,W=l.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(float);m=a[...,3]>.5;c=np.zeros((H,W,3));A,B=(([.01,.07,.18],[.15,.95,1.]) if sys.argv[3]=='silber' else ([.22,.05,.02],[1.,.66,.08]));A=np.array(A);B=np.array(B)
        for seite in (X<W/2,X>=W/2):
            q=m&seite;x0,x1=X[q].min(),X[q].max();y0,y1=Y[q].min(),Y[q].max();u=(X-(x0+x1)/2)/((x1-x0)/2);v=(Y-(y0+y1)/2)/((y1-y0)/2);r=np.hypot(u,v);w=np.arctan2(v,u)
            st=.5+.5*np.sin(w*34+2.2*np.sin(w*5));st2=.5+.5*np.sin(w*61+1.7*np.sin(w*7));hell=np.clip(.22+.62*np.clip((v+.35)/1.1,0,1)+.20*(st-.5)+.16*(st2-.5),0,1);mond=np.exp(-((r-.66)/.17)**2)*np.clip((v+.05)/.6,0,1)
            z=A+(B-A)*hell[...,None];z=z+np.array([1.,.80,.42] if sys.argv[3]!='silber' else [.5,.9,1.])*(mond*(.55+.45*st))[...,None]*.75
            z*=(1-np.clip((r-.80)/.13,0,1)*.88)[...,None];z*=(1-np.clip((-v-.18)/.5,0,1)*.62)[...,None]
            pu=np.hypot(u*1.55,v*1.05);z*=np.clip((pu-.34)/.10,.03,1)[...,None];z+=np.array([.5,.16,.9])*(np.exp(-((pu-.47)/.05)**2)*.35)[...,None]
            g=np.clip(1.25-np.hypot((u+.34)/.24,(v+.42)/.30)*1.0,0,1)**.5;g2=np.clip(1.2-np.hypot((u-.36)/.13,(v-.42)/.13),0,1)**.5;z=z*(1-np.maximum(g,g2*.85))[...,None]+np.maximum(g,g2*.85)[...,None]
            c=np.where(q[...,None],z,c)
    if k==0: c=c*.35
    if k==17: # Jacke: schwarz, Vorderteil dunkel, Streifen leuchten, Logo weg
        H,W=l.shape[:2]; hell=np.clip((l-.35)/.3,0,1); front=np.zeros((H,W,1)); front[int(H*.2):int(H*.62),int(W*.32):int(W*.62)]=1
        dunkel=np.array([.1,.095,.17])*(.45+l*2.6); vorn=np.array([.2,.18,.3])*(.2+l*1.0); streif=dunkel*(1-hell)+np.array([1.,.78,.32])*hell
        c=vorn*front+streif*(1-front); y0,y1,x0,x1=int(H*.03),int(H*.2),int(W*.36),int(W*.6); c[y0:y1,x0:x1]=np.minimum(c[y0:y1,x0:x1],np.array([.13,.12,.21]))
        rot=(a[...,0]-a[...,1:3].max(-1)>.2)[...,None]; c=np.where(rot,np.array([1.,.78,.3]),c)
    if k==18: c=np.array([.62,.58,1.])*l*1.25
    if k==19: c=np.where(l>.55,.12,1)*np.array([.75,.7,1.])*np.minimum(l,.5)*1.2
    if k==20:
        y=np.linspace(0,1,l.shape[0])[:,None,None]
        if sys.argv[3]=='silber': c=np.array([.86,.88,1.])*(.9+.6*(l-.2))*(1-.0*y)
        else: c=np.array([.10,.085,.17])*(1+2*(l-.2))+np.array([.42,.2,1.])*np.clip((y-.6)/.4,0,1)**1.5*.9
    if k==8 or k==15:
        pass
    o=np.dstack([np.clip(c,0,1),a[...,3:]]);return Image.fromarray((o*255).astype('uint8'))
gr={8:1024,15:1024,17:1024,18:512,19:512,20:256,13:512,12:512,14:512,5:1024,6:512,7:512,0:512,4:256}
# Nur die Mimik behalten, die das Spiel braucht
BS=j['extensions']['VRM']['blendShapeMaster'];BS['blendShapeGroups']=[g for g in BS['blendShapeGroups'] if g['name'] in ('Neutral','Blink','Angry','Fun')]
for mi,m in enumerate(j['meshes']):
    nutzt=sorted({b['index'] for g in BS['blendShapeGroups'] for b in g['binds'] if b['mesh']==mi})
    for p in m['primitives']:
        if 'targets' in p:
            p['targets']=[{'POSITION':p['targets'][i]['POSITION']} for i in nutzt]
            if not nutzt:del p['targets']
        p.get('extras',{}).pop('targetNames',None);p['attributes'].pop('TANGENT',None)
    m.pop('weights',None);m.get('extras',{}).pop('targetNames',None)
    for g in BS['blendShapeGroups']:
        for q in g['binds']:
            if q['mesh']==mi:q['index']=nutzt.index(q['index'])
acc=set()
for m in j['meshes']:
    for p in m['primitives']:acc|={p['indices'],*p['attributes'].values(),*[a for t in p.get('targets',[]) for a in t.values()]}
for s in j['skins']:acc.add(s['inverseBindMatrices'])
bv={V and j['accessors'][a]['bufferView'] for a in acc if 'bufferView' in j['accessors'][a]}|{j['accessors'][a]['sparse'][k]['bufferView'] for a in acc if 'sparse' in j['accessors'][a] for k in ('indices','values')}|set(new)
out=bytearray()
for i,v in enumerate(V):
    data=raw(i) if i in bv else b''
    if i not in bv:data=b'\0'*4
    if i in new:
        k=new[i]; im=Image.open(io.BytesIO(data))
        if k in (24,9,16,21): im=Image.new('RGB',(4,4),(128,128,255))
        else:
            im=bearb(k,im)
            if k in gr: im.thumbnail((gr[k],gr[k]))
        f=io.BytesIO(); im.save(f,'WEBP',quality=88); data=f.getvalue(); j['images'][k]['mimeType']='image/webp'
    while len(out)%4:out.append(0)
    v['byteOffset']=len(out);v['byteLength']=len(data);v['buffer']=0;out+=data
while len(out)%4:out.append(0)
for m in j['materials']:m.pop('normalTexture',None)
for m in j['extensions']['VRM']['materialProperties']:
    m['textureProperties'].pop('_BumpMap',None);nm=m['name']
    if 'HAIR' in nm or 'CLOTH' in nm: m['vectorProperties']['_ShadeColor']=[.42,.36,.75,1]
for k,a in enumerate(j['accessors']):
    if k not in acc:j['accessors'][k]={'componentType':5121,'count':1,'type':'SCALAR'}
j['buffers']=[{'byteLength':len(out)}];js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(sys.argv[2],'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+bytes(out));print(len(out)/1e6)
