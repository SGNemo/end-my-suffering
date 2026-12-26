"""python formen.py <bild.png rgba oder grau> <ziel.npy> [saat] [schritte] [fuehrung]"""
import os,sys,time,json,numpy as np,torch; sys.path.insert(0,os.environ['WERK']+'/repo'); torch.set_num_threads(4)
from PIL import Image; from safetensors.torch import load_file
from scipy import ndimage as nd
from transformers import Dinov2Model, Dinov2Config
from triposg.models.transformers import TripoSGDiTModel
from triposg.schedulers import RectifiedFlowScheduler
G=os.environ['WERK']+'/gewichte/'; D=torch.bfloat16
bild,ziel=sys.argv[1:3]; saat=int((sys.argv+[0]*9)[3] or 42); N=int((sys.argv+[0]*9)[4] or 30); cfg=float((sys.argv+[0]*9)[5] or 7)
B=np.asarray(Image.open(bild).convert('RGB')).astype(np.float32); g=np.median(np.r_[B[:20].reshape(-1,3),B[-20:].reshape(-1,3)],0); m=np.abs(B-g).max(2)>26; m=nd.binary_opening(m,iterations=2); L,n=nd.label(m); s=nd.sum(m,L,range(1,n+1)); m=L==np.argmax(s)+1; a=nd.gaussian_filter(m.astype(float),.8)[...,None]
B=B*a+255*(1-a); y,x=np.where(m); h,w=y.max()-y.min()+1,x.max()-x.min()+1; S=int(max(h,w)*1.2); q=np.full((S,S,3),255,np.float32); q[(S-h)//2:(S-h)//2+h,(S-w)//2:(S-w)//2+w]=B[y.min():y.max()+1,x.min():x.max()+1]; q=Image.fromarray(q.astype(np.uint8)); q.resize((512,512)).save(ziel+'.png')
P=json.load(open(G+'feature_extractor_dinov2/preprocessor_config.json')); print(P)
sz=P['size'].get('shortest_edge',224); c=P.get('crop_size',{}).get('height',224) if P.get('do_center_crop') else sz; t=np.asarray(q.resize((sz,sz),3)).astype(np.float32)/255; o=(sz-c)//2; t=t[o:o+c,o:o+c]; t=torch.tensor((t-P['image_mean'])/P['image_std']).permute(2,0,1)[None].float()
with torch.inference_mode():
    d=Dinov2Model.from_pretrained(G+'image_encoder_dinov2',dtype=torch.float32); e=d.eval()(t).last_hidden_state.to(D); del d; print('Bildmerkmale',e.shape,flush=True)
    torch.set_default_dtype(D); T=TripoSGDiTModel(**{k:v for k,v in json.load(open(G+'transformer/config.json')).items() if k[0]!='_'}); torch.set_default_dtype(torch.float32); W=load_file(G+'transformer/diffusion_pytorch_model.safetensors'); print(T.load_state_dict({k:v.to(D) for k,v in W.items()},strict=False)); del W; T.eval()
    sch=RectifiedFlowScheduler.from_pretrained(G+'scheduler'); sch.set_timesteps(N); z=torch.randn(1,2048,64,generator=torch.Generator().manual_seed(saat)); E=torch.cat([torch.zeros_like(e),e]); t0=time.time()
    for i,ti in enumerate(sch.timesteps):
        v=T(torch.cat([z,z]).to(D),ti.expand(2).to(D),encoder_hidden_states=E,return_dict=False)[0].float(); u,k=v.chunk(2); z=sch.step(u+cfg*(k-u),ti,z,return_dict=False)[0]; print(i,round(time.time()-t0,1),flush=True)
np.save(ziel,z.numpy()); print('fertig')
