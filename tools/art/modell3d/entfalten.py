"""python entfalten.py <z.npy> <ziel.glb> [tiefe 9]: Form aus dem Latent, grob nach fein nur nahe der Oberflaeche."""
import os,sys,time,json,numpy as np,torch,trimesh; sys.path.insert(0,os.environ['WERK']+'/repo'); torch.set_num_threads(4)
from safetensors.torch import load_file; from skimage.measure import marching_cubes; from scipy import ndimage as nd
from triposg.models.autoencoders import TripoSGVAEModel
G=os.environ['WERK']+'/gewichte/vae/'; z=torch.tensor(np.load(sys.argv[1])).float(); T=int((sys.argv+[0]*5)[3] or 9); R=1.005
v=TripoSGVAEModel(**{k:w for k,w in json.load(open(G+'config.json')).items() if k[0]!='_'}); print(v.load_state_dict(load_file(G+'diffusion_pytorch_model.safetensors'),strict=False)); v=v.eval(); t0=time.time()
with torch.inference_mode():
    zz=v.post_quant(z); kv=None
    def frage(I,n):
        global kv; o=[]
        for i in range(0,len(I),40000):
            q=torch.tensor(I[i:i+40000]/n*2*R-R).float(); s,kv=v.decoder(zz,v.embedder(q).float(),kv); o.append(s.float()[0,:,0].numpy())
        return np.concatenate(o)
    n=64; I=np.stack(np.meshgrid(*[np.arange(n+1)]*3,indexing='ij'),-1).reshape(-1,3); g=frage(I,n).reshape((n+1,)*3); print('grob',g.min(),g.max(),time.time()-t0,flush=True)
    while n<2**T:
        n*=2; x=np.arange(n+1)/2; h=nd.zoom(g,(n+1)/(g.shape[0]),order=1) if 0 else nd.map_coordinates(g,np.meshgrid(x,x,x,indexing='ij'),order=1).astype(np.float32)
        s=g>0; nah=nd.binary_dilation(s,iterations=1)&nd.binary_dilation(~s,iterations=1); K=np.argwhere(nah); fein=np.zeros((n+1,)*3,bool)
        for a in (-1,0,1):
            for b in (-1,0,1):
                for c in (-1,0,1): fein[tuple(np.clip(K*2+[a,b,c],0,n).T)]=True
        I=np.argwhere(fein); w=frage(I,n); h[fein]=w; g=h; print(n,len(I),round(time.time()-t0),flush=True)
V,F,_,_=marching_cubes(g,0); V=V/n*2*R-R; m=trimesh.Trimesh(V,F); 
if m.volume<0: m.invert()
L=trimesh.graph.connected_component_labels(m.face_adjacency,node_count=len(m.faces)); c=np.bincount(L); m.update_faces(c[L]>len(m.faces)*.002); m.remove_unreferenced_vertices(); print(m.bounds,len(m.faces)); m.export(sys.argv[2])
