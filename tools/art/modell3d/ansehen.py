"""python ansehen.py <figur.glb> <bild.png>: links welcher Knochen welche Stelle bewegt (grau = Umhang), dazu <bild>_kopf.png mit dem bemalten Kopf rundum."""
import sys,json,struct,numpy as np,colorsys
from bauen import zeichne
from PIL import Image
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bi=b[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5123:np.uint16,5121:np.uint8,5120:np.int8,5125:np.uint32}[a['componentType']]; c={'VEC3':3,'VEC2':2,'VEC4':4,'SCALAR':1}[a['type']]; s=v.get('byteStride',c*t().nbytes)//t().nbytes
    return np.frombuffer(bi,t,a['count']*s,v['byteOffset']).reshape(-1,s)[:,:c]
p=j['meshes'][0]['primitives'][0]; e=j['nodes'][0]['extras']; l=e['lage']; V=acc(p['attributes']['POSITION'])/65535*l[3]+np.array(l[:3]); J=acc(p['attributes']['JOINTS_0']); W=acc(p['attributes']['WEIGHTS_0'])/255.; F=acc(p['indices']).reshape(-1,3)
nb=len(e['knochen']); K=np.array([colorsys.hsv_to_rgb((i*.381)%1,.9,1) for i in range(nb)]); C=np.zeros((len(V),3))
for k in range(4): C+=W[:,k:k+1]*np.where((J[:,k]<nb)[:,None],K[np.minimum(J[:,k],nb-1)],[.35,.35,.35])
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
o=[]
for w in (0,55,90,180,235,270,300):
    a=np.radians(w); r=np.array([np.cos(a),0,-np.sin(a)]); d=np.array([np.sin(a),0,np.cos(a)]); P=np.stack([V@r/.0025+190,730-V[:,1]/.0025,V@d],1); t,i,ba=zeichne(P,F,380,750); q=i>=0; im=np.zeros((750,380,3)); im[q]=(C[F[i[q]]]*ba[q][...,None]).sum(1)*(.35+.65*np.abs(fn[i[q]]@d))[:,None]; o.append(im)
import io
v=j['bufferViews'][j['images'][0]['bufferView']]; T=np.asarray(Image.open(io.BytesIO(bi[v['byteOffset']:v['byteOffset']+v['byteLength']])).convert('RGB')); UV=acc(p['attributes']['TEXCOORD_0'])/65535.; h=[]
for w in (0,30,60,90,-60,140):
    a=np.radians(w); r=np.array([np.cos(a),0,-np.sin(a)]); d=np.array([np.sin(a),0,np.cos(a)]); P=np.stack([V@r/.0008+260,(1.83-V[:,1])/.0008,V@d/.0008],1); t,i,ba=zeichne(P,F,520,640); q=i>=0; uv=(UV[F[i[q]]]*ba[q][...,None]).sum(1); im=np.zeros((640,520,3),np.uint8); im[q]=T[(uv[:,1]*2047).astype(int).clip(0,2047),(uv[:,0]*2047).astype(int).clip(0,2047)]; h.append(im)
Image.fromarray(np.hstack(h)).save(sys.argv[2].replace('.png','_kopf.png'))
Image.fromarray((np.hstack(o)*255).clip(0,255).astype(np.uint8)).save(sys.argv[2])
