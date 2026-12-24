# SDXL auf dem Prozessor mit Stilvorlage (geteilte Selbstaufmerksamkeit), Aufruf über lauf.py, siehe LIES.md
import torch,sys,time,json,os,math
import torch.nn.functional as F
from diffusers import StableDiffusionXLPipeline,DPMSolverMultistepScheduler
from diffusers.image_processor import VaeImageProcessor
from PIL import Image
D=os.environ['WERK']
torch.set_num_threads(4)
def ada(x,r):
    m,s=x.mean(1,keepdim=True),x.std(1,keepdim=True)+1e-5
    rm,rs=r.mean(1,keepdim=True),r.std(1,keepdim=True)+1e-5
    return (x-m)/s*rs+rm
class Ref:
    modus=''; staerke=1.0; ada=1.0; lager={}
    ebenen=('up_blocks',)
    def __init__(s,name): s.name=name; s.selbst='attn1' in name
    def __call__(s,attn,h,encoder_hidden_states=None,attention_mask=None,temb=None,**k):
        res=h
        e=h if encoder_hidden_states is None else encoder_hidden_states
        q,ke,v=attn.to_q(h),attn.to_k(e),attn.to_v(e)
        B=h.shape[0]; H=attn.heads
        sp=lambda x:x.view(x.shape[0],-1,H,x.shape[-1]//H).transpose(1,2)
        an=s.selbst and Ref.modus!='' and s.name.startswith(tuple(Ref.ebenen))
        if an and Ref.modus=='lern':
            st=lambda x:(x.mean(1,keepdim=True),x.std(1,keepdim=True)+1e-5)
            Ref.lager[s.name]=[ke.clone(),v.clone(),*st(q),*st(ke)]
        if an and Ref.modus=='nutz':
            rk,rv,qm,qs,km,ks=Ref.lager[s.name]; ex=lambda x:x.expand(B,-1,-1)
            ad=lambda x,m,d:(x-x.mean(1,keepdim=True))/(x.std(1,keepdim=True)+1e-5)*d+m
            f=Ref.ada; q=q*(1-f)+ad(q,qm,qs)*f; kk=ke*(1-f)+ad(ke,km,ks)*f
            K=torch.cat([kk,ex(rk)],1);V=torch.cat([v,ex(rv)],1); n=kk.shape[1]
            m=torch.zeros(1,1,1,K.shape[1],dtype=q.dtype); m[...,n:]=math.log(max(Ref.staerke,1e-6))
            o=F.scaled_dot_product_attention(sp(q),sp(K),sp(V),attn_mask=m)
        else: o=F.scaled_dot_product_attention(sp(q),sp(ke),sp(v))
        o=o.transpose(1,2).reshape(B,-1,q.shape[-1])
        return attn.to_out[1](attn.to_out[0](o))
def lade():
    p=StableDiffusionXLPipeline.from_pretrained(D+'/modell/sdxl',torch_dtype=torch.bfloat16)
    p.vae.to(torch.float32)
    p.unet.set_attn_processor({n:Ref(n) for n in p.unet.attn_processors})
    p.unet.to(memory_format=torch.channels_last)
    p.scheduler=DPMSolverMultistepScheduler.from_config(p.scheduler.config,use_karras_sigmas=True,algorithm_type='dpmsolver++')
    return p
@torch.inference_mode()
def kodiere(p,im):
    x=VaeImageProcessor().preprocess(im).float()
    return p.vae.encode(x).latent_dist.mode()*p.vae.config.scaling_factor
NEG="photo, photorealistic, 3d render, anime, manga, smooth airbrush, blurry, text, watermark, frame, bright background, extra fingers, deformed hands"
RT="thick visible gouache brush strokes, angular planes of color, dark ink outlines, black background"
STIL="gouache painting, thick angular brush strokes, dark ink outlines, stylized animated series character, "
@torch.inference_mode()
def lerne(p,name,pfad,w,h,schritte):
    """Merkmale der Stilvorlage je Schritt einmal rechnen und ablegen"""
    o=f'{D}/lager/{name}_{w}x{h}_{schritte}'
    if os.path.exists(o+'/fertig'): return o
    os.makedirs(o,exist_ok=True); r=kodiere(p,Image.open(pfad).convert('RGB').resize((w,h),Image.LANCZOS))
    ra,_,rc,_=p.encode_prompt(RT,device='cpu',num_images_per_prompt=1,do_classifier_free_guidance=False)
    p.scheduler.set_timesteps(schritte); rn=torch.randn(r.shape,generator=torch.Generator().manual_seed(7)); ids=torch.tensor([[h,w,0,0,h,w]],dtype=torch.bfloat16)
    for i,t in enumerate(p.scheduler.timesteps):
        Ref.modus='lern'; Ref.lager={}; p.scheduler._step_index=None
        x=p.scheduler.add_noise(r,rn,t[None]); 
        p.unet(x.to(torch.bfloat16),t,encoder_hidden_states=ra.to(torch.bfloat16),added_cond_kwargs={'text_embeds':rc.to(torch.bfloat16),'time_ids':ids}); torch.save(Ref.lager,f'{o}/{i}.pt')
    Ref.modus=''; Ref.lager={}; open(o+'/fertig','w'); return o
@torch.inference_mode()
def bild(p,prompt,neg,w,h,saat,schritte=20,cfg=6.0,lager=None,staerke=.7,ada=1.0,von=0,bis=1.0,init=None,noise=1.0,maske=None):
    t0=time.time(); dt=torch.bfloat16
    a,b,c,d=p.encode_prompt(prompt,negative_prompt=neg,device='cpu',num_images_per_prompt=1)
    g=torch.Generator().manual_seed(saat); p.scheduler.set_timesteps(schritte); ts=p.scheduler.timesteps; n0=0
    rausch=torch.randn(1,4,h//8,w//8,generator=g)
    if init is not None:
        n0=int(round(schritte*(1-noise))); ts=ts[n0:]; p.scheduler.set_begin_index(n0); x=p.scheduler.add_noise(init,rausch,ts[:1])
    else: x=rausch*p.scheduler.init_noise_sigma
    ids=torch.tensor([[h,w,0,0,h,w]],dtype=dt)
    for i,t in enumerate(ts):
        u=(i+n0)/schritte; Ref.modus='nutz' if lager and von<=u<=bis else ''; Ref.staerke=staerke; Ref.ada=ada
        if Ref.modus: Ref.lager=torch.load(f'{lager}/{i+n0}.pt',mmap=True)
        xi=p.scheduler.scale_model_input(x,t)
        o=p.unet(torch.cat([xi,xi]).to(dt),t,encoder_hidden_states=torch.cat([b,a]).to(dt),added_cond_kwargs={'text_embeds':torch.cat([d,c]).to(dt),'time_ids':ids.repeat(2,1)}).sample.float()
        e=o[0:1]+cfg*(o[1:2]-o[0:1]); r=.6; e=r*e*(o[1:2].std()/e.std())+(1-r)*e
        x=p.scheduler.step(e,t,x).prev_sample.float()
        if maske is not None:
            y=p.scheduler.add_noise(init,rausch,ts[i+1:i+2]) if i+1<len(ts) else init
            x=maske*x+(1-maske)*y
        if i==2: print('je Schritt',round((time.time()-t0)/3,1),flush=True)
    Ref.modus=''; y=p.vae.decode(x/p.vae.config.scaling_factor).sample
    print('fertig',round(time.time()-t0,1),flush=True); return VaeImageProcessor().postprocess(y)[0]
