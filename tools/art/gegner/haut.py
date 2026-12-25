"""Echte Oberflächen: Das Ruhebild (vor) wird von foto_ki.py in ein Foto verwandelt. Hier kommt es zurück auf die Figur: Jeder Punkt merkt sich, wo er im Ruhebild lag, dort steht, wie sich seine Farbe ändert.
Es bewegt sich also mit der Figur. Was im Ruhebild verdeckt war, bekommt die mittlere Änderung seines Stoffs.
Schritte: rechne.py … vor -> foto_ki.py -> mische(name) (läuft von selbst beim Rechnen, sobald WERK/haut/<name>_foto.png da ist)."""
from basis import *
from PIL import Image
from scipy import ndimage as nd
import json,OpenEXR
H=S+'haut/'
def nummern():
    for i,m in enumerate(sorted(bpy.data.materials,key=lambda m:m.name)): m.pass_index=i+1
def kanaele(p):
    C={}
    for t in OpenEXR.File(p).parts:
        for k,c in t.channels.items(): C[k]=np.nan_to_num(np.asarray(c.pixels,np.float32),posinf=1e6)
    return lambda e: next(v for k,v in C.items() if k.endswith(e))
def vor(s,name,lang=1088):
    """Ruhebild in voller Schärfe, alle Lichter an; dazu Tiefe und Stoffnummer je Bildpunkt."""
    os.makedirs(H,exist_ok=True); nummern(); vl=s.view_layers[0]; vl.use_pass_z=True; vl.use_pass_material_index=True; r=s.render; b0,h0=r.resolution_x,r.resolution_y; s.cycles.use_denoising=True
    def rechne(f,spp,q): r.resolution_x,r.resolution_y=round(b0*f),round(h0*f); s.cycles.samples=spp; r.filepath=H+q+'.exr'; bpy.ops.render.render(write_still=True); return kanaele(H+q+'.exr')
    a=rechne(.4,1,name+'_klein')('Combined')[...,3]; y,x=np.nonzero(a>.1); f=.4*lang/max(np.ptp(y),np.ptp(x)); k=rechne(f,24,name); X=k('Combined'); a=X[...,3]; y,x=np.nonzero(a>.1)
    def auf(a0,a1,n): m=(a0+a1)//2; g=int(np.ceil((a1-a0+40)/64)*64); return m-g//2,g
    x0,w=auf(x.min(),x.max(),a.shape[1]); y0,h=auf(y.min(),y.max(),a.shape[0]); P=np.pad(X,((h,h),(w,w),(0,0))); c=P[y0+h:y0+2*h,x0+w:x0+2*w]
    L=c[...,:3]; hell=.62*.55/max(np.percentile(L[c[...,3]>.9],90),1e-3); r=np.random.default_rng(1); korn=sum(nd.gaussian_filter(r.normal(size=(h,w)),t)*t*f for t,f in ((1,.10),(2.5,.12),(6,.10),(14,.09)))[...,None]   # Bildkorn: ohne es malt das Modell glatte Haut
    g=np.clip(L*hell*np.exp(korn*1.3)+(1-c[...,3:4])*.055,0,1)**(1/2.2)
    Image.fromarray((g*255).astype('uint8')).save(H+name+'_vor.png'); json.dump(dict(x=int(x0),y=int(y0),w=int(w),h=int(h),B=a.shape[1],H=a.shape[0],hell=float(hell)),open(H+name+'.json','w')); print('VOR',name,w,h,flush=True)
def passend(a,n,h):
    """Das Foto weicht um einige Punkte ab: zurückschieben, bis Umriss, Gesicht und Falten auf der Figur liegen. h: Deckung der Figur."""
    import cv2
    grund=np.median(n[:12].reshape(-1,3),0); d=np.abs(np.sqrt(n)-np.sqrt(grund)).max(-1); frei,_=nd.label(d<.05); rand=np.unique(np.r_[frei[0],frei[-1],frei[:,0],frei[:,-1]]); fn=~np.isin(frei,rand[rand>0]); fn=nd.binary_opening(fn,iterations=2)
    g=lambda x,m:np.uint8(np.clip(np.where(m,.25+.75*np.sqrt(np.clip(x.mean(-1),0,1))*1.3,0),0,1)*255)
    A,N=(cv2.GaussianBlur(g(x,m),(0,0),2.5) for x,m in ((a,h>.5),(n,fn))); f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f.setFinestScale(3); f.setPatchSize(16); w=cv2.GaussianBlur(f.calc(A,N,None),(0,0),9); w*=np.minimum(1,28/np.maximum(np.linalg.norm(w,axis=-1,keepdims=True),1e-3))
    y,x=np.mgrid[:a.shape[0],:a.shape[1]].astype(np.float32); ix=nd.distance_transform_edt(~nd.binary_erosion(fn,iterations=4),return_distances=False,return_indices=True); n=n[ix[0],ix[1]]   # Grund durch die nächste Stelle der Figur ersetzen
    return cv2.remap(n,x+w[...,0],y+w[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0)
def mische(name,kraft=1.):
    I=json.load(open(H+name+'.json')); lin=lambda p:(np.asarray(Image.open(p).convert('RGB'),np.float32)/255)**2.2
    k=kanaele(H+name+'.exr'); Z=k('Depth.Z'); Z=Z[...,0] if Z.ndim>2 else Z; X=k('Combined'); mi=k('Index.X') ; mi=mi[...,0] if mi.ndim>2 else mi; B_,H_=I['B'],I['H']
    def lege(q): P=np.zeros((H_+2*I['h'],B_+2*I['w'],3),np.float32); P[I['y']+I['h']:I['y']+2*I['h'],I['x']+I['w']:I['x']+2*I['w']]=q; return P[I['h']:I['h']+H_,I['w']:I['w']+B_]
    aus=lambda q:np.pad(q,((I['h'],)*2,(I['w'],)*2,(0,0)))[I['y']+I['h']:I['y']+2*I['h'],I['x']+I['w']:I['x']+2*I['w']]
    a=X[...,:3]*I['hell']; n=lege(passend(aus(X[...,:3]*I['hell']),lin(H+name+'_foto.png'),aus(X[...,3:4])[...,0])); m=nd.binary_erosion(X[...,3]>.97,iterations=2)
    def we(x,s): w=nd.gaussian_filter(m.astype(np.float32),s)+1e-4; return np.stack([nd.gaussian_filter(x[...,i]*m,s)/w for i in range(3)],-1)
    e=.012; grob=(we(n,7)+e)/(we(a,7)+e); fein=(n+e)/(we(n,7)+e); gr=(n.mean(-1,keepdims=True)+e)/(we(n,7).mean(-1,keepdims=True)+e); fein=gr*(fein/gr)**.45; R=np.clip(grob,.2,3.)*np.clip(fein**1.25,.22,2.8)*(we(a,7)+e)/(we(a,1.5)+e)   # Farbe breit, Zeichnung fein
    R=np.clip(R,.12,4.)**kraft; h=np.clip(np.log(fein.mean(-1)),-1.2,1.)*.35+.5; ix=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); R=R[ix[0],ix[1]]; h=h[ix[0],ix[1]]
    mittel={int(q):[float(x) for x in np.exp(np.log(R[m&(mi==q)]).mean(0))] for q in np.unique(mi[m]) if (m&(mi==q)).sum()>200}
    def bildchen(nm,x):
        b=bpy.data.images.new(nm,B_,H_,float_buffer=True,alpha=False,is_data=True); y=np.ones((H_,B_,4),np.float32); y[...,:3]=x if x.ndim==3 else x[...,None]; b.pixels.foreach_set(y[::-1].ravel()); b.pack(); return b
    ganz=np.clip(n[ix[0],ix[1]]/(I['hell']*1.3)*np.array(TON.get(name,(1,1,1)),np.float32),.003,.9)   # Fell: die Farbe selbst statt ihrer Änderung
    mittel['ganz']={int(q):[float(x) for x in np.median(ganz[m&(mi==q)],0)] for q in np.unique(mi[m]) if (m&(mi==q)).sum()>60}; I['Z']=np.where(X[...,3]>.6,Z,900)
    return bildchen('ratio',R),bildchen('zeich',np.stack([h,np.minimum(Z,900),h*0],-1)),mittel,bildchen('ganz',ganz),I['Z']
TON=dict(pfeifratte=(.42,.46,.55))   # Fell nachträglich färben: Straßenratte fast schwarz
TIERE=('musikanten','wachhund','ratte','pfeifratte')   # Fell liegt als Foto auf dem Körper, echte Haare stehen nur am Umriss
def pelz(o,ev,P,Nz,Zt,sc,asp):
    """Körper bis unter die Haarspitzen aufdicken, Haare zur Kamera hin ausdünnen. Gibt die Tiefe zurück, unter der das Foto diesen Punkt zeigt."""
    n=len(P); hb,bb=Zt.shape; u=np.clip(((P[:,0]/sc+.5)*bb).astype(int),0,bb-1); v=np.clip(((.5-P[:,1]/(sc*asp))*hb).astype(int),0,hb-1); d=-P[:,2]-Zt[v,u]; gut=(Nz>.35)&(d>-.02)&(d<.07); med=float(np.median(d[gut])) if gut.any() else .01
    d_=np.where(gut,np.clip(d,0,2.2*med),med*.8); e=np.empty(len(o.data.edges)*2,int); o.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); deg=np.bincount(e.ravel(),minlength=n)+1e-9
    for _ in range(8): q=np.zeros(n); np.add.at(q,e[:,0],d_[e[:,1]]); np.add.at(q,e[:,1],d_[e[:,0]]); d_=.5*d_+.5*q/deg
    g=o.matrix_world.to_scale()[0]; C=np.empty(n*3); o.data.vertices.foreach_get('co',C); N=np.empty(n*3); o.data.vertices.foreach_get('normal',N); o.data.vertices.foreach_set('co',(C.reshape(-1,3)+N.reshape(-1,3)*(.62*d_/g)[:,None]).ravel()); o.data.update()
    ring=1-np.clip((Nz-.22)/.25,0,1); alt={p.vertex_group_density for p in o.particle_systems}
    for a in alt:
        G=o.vertex_groups.get(a) if a else None; w=np.ones(n)
        if G: w=np.array([next((x.weight for x in v_.groups if x.group==G.index),0.) for v_ in o.data.vertices])
        z=o.vertex_groups.new(name='ring_'+(a or 'x'))
        for i in np.nonzero(w*ring>.02)[0]: z.add([int(i)],float(w[i]*ring[i]),'REPLACE')
        for p in o.particle_systems:
            if p.vertex_group_density==a: p.vertex_group_density=z.name
    print('PELZ',o.name,round(med,3),flush=True); return np.where((d>-.05)&(d<.45),Zt[v,u],-P[:,2])
ALT=dict(waechter=1.,kerze=.8,scheuche=.9,kuechenjunge=.9,koch=.7,ritter=.7,riese=.45,lebmann=.5)   # wie getragen und fleckig
def lege(s,name,beule=.5):
    """An der Figur im Ruhebild r0 aufrufen (Zeitpunkt steht)."""
    if not os.path.exists(H+name+'_foto.png'): return
    nummern(); R,Zb,mittel,ganz,Zt=mische(name); alt=ALT.get(name,0); felle=set(); farbe={}; kam=s.camera; M=kam.matrix_world.inverted(); sc=kam.data.ortho_scale; asp=s.render.resolution_y/s.render.resolution_x; O=[o for o in s.collection.all_objects if o.type=='MESH' and not o.hide_render]; aus=[]
    for o in O:
        for q in o.modifiers:
            if q.type!='ARMATURE' and q.show_viewport: q.show_viewport=False; aus.append(q)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); fertig=set()
    for o in O:
        if o.data.name in fertig: o.data=o.data.copy(); dg.update()
        ev=o.evaluated_get(dg); me=ev.data; n=len(o.data.vertices)
        if len(me.vertices)!=n: print('ANDERS',o.name); continue
        P=np.empty(n*3,np.float32); me.vertices.foreach_get('co',P); N=np.empty(n*3,np.float32); me.vertices.foreach_get('normal',N); W=np.array(M@ev.matrix_world); P=P.reshape(-1,3)@W[:3,:3].T+W[:3,3]; N=N.reshape(-1,3)@np.linalg.inv(W[:3,:3]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); tief=-P[:,2]
        if name in TIERE and len(o.particle_systems): tief=pelz(o,ev,P,N[:,2],Zt,sc,asp); felle|={m for m in o.data.materials if m}; f_=[mittel['ganz'][m.pass_index] for m in o.data.materials if m and m.pass_index in mittel['ganz']]; farbe.update({m:mittel['ganz'].get(m.pass_index,f_[0] if f_ else (.1,.1,.1)) for m in o.data.materials if m})
        if name=='pfeifratte' and o.name.startswith('tuch'): tief=tief-99   # Halstuch: im Foto liegt dort Fell
        for nm,v in (('proj',np.stack([P[:,0]/sc+.5,P[:,1]/(sc*asp)+.5,tief],1)),('ort',P/sc),('blick',np.stack([np.abs(N[:,2])]*3,1))):
            t=o.data.attributes.new(nm,'FLOAT_VECTOR','POINT'); t.data.foreach_set('vector',v.astype(np.float32).ravel())
        fertig.add(o.data.name)
    for q in aus: q.show_viewport=True
    benutzt={m for o in O for m in o.data.materials if m}
    for m in benutzt:
        N=m.node_tree.nodes; L=m.node_tree.links; p=N.get('Principled BSDF') or next((x for x in N if x.type=='BSDF_PRINCIPLED'),None)
        if m in felle and any(x.type=='HAIR_INFO' for x in N):   # Haare am Umriss in der Farbe des Fotos
            for x in N:
                if x.type=='MIX' and not x.inputs[6].links: x.inputs[6].default_value=(*(min(.9,q*1.25) for q in farbe[m]),1)
        if not p or any(x.type=='HAIR_INFO' for x in N): continue
        def neu(t,**k):
            x=N.new(t)
            for a,b in k.items(): setattr(x,a,b)
            return x
        def rech(op,a,b): x=neu('ShaderNodeMath',operation=op,use_clamp=op=='MULTIPLY'); L.new(a,x.inputs[0]); (L.new(b,x.inputs[1]) if hasattr(b,'links') else setattr(x.inputs[1],'default_value',b)); return x.outputs[0]
        if m not in felle and not any(k in m.name.lower() for k in ('aug','iris','glut','blick','zahn','gummi','knopf')):   # Glanz wie Plastik verrät die Spielfigur
            p.inputs['Coat Weight'].default_value*=.2; metall=p.inputs['Metallic'].default_value>.3; ro=p.inputs['Roughness']; mi=neu('ShaderNodeMapRange'); mi.inputs[3].default_value=.40 if metall else .62; mi.inputs[4].default_value=.85 if metall else 1.
            if ro.links: L.new(ro.links[0].from_socket,mi.inputs[0])
            else: mi.inputs[0].default_value=ro.default_value
            L.new(mi.outputs[0],ro)
        at=neu('ShaderNodeAttribute',attribute_name='proj'); bl=neu('ShaderNodeAttribute',attribute_name='blick'); tx=[]
        for b in (R,Zb): t=neu('ShaderNodeTexImage',image=b,extension='EXTEND'); L.new(at.outputs['Vector'],t.inputs[0]); tx.append(t)
        sp=neu('ShaderNodeSeparateXYZ'); L.new(at.outputs['Vector'],sp.inputs[0]); sz=neu('ShaderNodeSeparateColor'); L.new(tx[1].outputs[0],sz.inputs[0]); d=rech('ABSOLUTE',rech('SUBTRACT',sp.outputs[2],sz.outputs[1]),0.); nah=neu('ShaderNodeMapRange'); L.new(d,nah.inputs[0]); nah.inputs[1].default_value=.05; nah.inputs[2].default_value=.13; nah.inputs[3].default_value=1; nah.inputs[4].default_value=0
        vo=neu('ShaderNodeMapRange'); L.new(bl.outputs['Fac'],vo.inputs[0]); vo.inputs[1].default_value=.12; vo.inputs[2].default_value=.38; w=rech('MULTIPLY',nah.outputs[0],vo.outputs[0])
        g=neu('ShaderNodeMix',data_type='RGBA'); L.new(w,g.inputs[0]); g.inputs[6].default_value=(*mittel.get(m.pass_index,(1,1,1)),1); L.new(tx[0].outputs[0],g.inputs[7])
        if m in felle: tx[0].image=ganz; g.inputs[6].default_value=(*farbe[m],1)
        x=neu('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',clamp_result=False); x.inputs[0].default_value=1; bc=p.inputs['Base Color']
        if m in felle: x.inputs[6].default_value=(1,1,1,1)
        elif bc.links: L.new(bc.links[0].from_socket,x.inputs[6])
        else: x.inputs[6].default_value=bc.default_value
        L.new(g.outputs[2],x.inputs[7]); k=neu('ShaderNodeMix',data_type='RGBA',blend_type='DARKEN'); k.inputs[0].default_value=1; k.inputs[7].default_value=(.92,.92,.92,1); L.new(x.outputs[2],k.inputs[6]); L.new(k.outputs[2],bc)
        hh=neu('ShaderNodeMix',data_type='FLOAT'); L.new(w,hh.inputs[0]); hh.inputs[2].default_value=.5; L.new(sz.outputs[0],hh.inputs[3]); bu=neu('ShaderNodeBump'); bu.inputs['Strength'].default_value=beule; bu.inputs['Distance'].default_value=.05; L.new(hh.outputs[0],bu.inputs['Height']); no=p.inputs['Normal']
        if no.links: L.new(no.links[0].from_socket,bu.inputs['Normal'])
        L.new(bu.outputs[0],no)
        if alt and m not in felle and not p.inputs['Metallic'].default_value>.3 and not p.inputs['Emission Strength'].links and p.inputs['Roughness'].default_value>.4:   # Stoff ist getragen: Flecken, ausgeblichene Stellen, Fasern, auch wo das Foto nicht hinreicht
            ot=neu('ShaderNodeAttribute',attribute_name='ort'); fl=neu('ShaderNodeTexNoise'); fl.inputs['Scale'].default_value=9; fl.inputs['Detail'].default_value=9; fl.inputs['Roughness'].default_value=.68; L.new(ot.outputs['Vector'],fl.inputs['Vector'])
            mr=neu('ShaderNodeMapRange'); L.new(fl.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=.33; mr.inputs[2].default_value=.66; mr.inputs[3].default_value=1-.62*alt; mr.inputs[4].default_value=1+.34*alt
            y=neu('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',clamp_result=False); st=neu('ShaderNodeMapRange'); L.new(w,st.inputs[0]); st.inputs[3].default_value=1; st.inputs[4].default_value=.4; L.new(st.outputs[0],y.inputs[0]); L.new(k.outputs[2],y.inputs[6]); L.new(mr.outputs[0],y.inputs[7]); L.new(y.outputs[2],bc)
            ma=neu('ShaderNodeMapping'); L.new(ot.outputs['Vector'],ma.inputs[0]); ma.inputs['Scale'].default_value=(1,.22,1); fa=neu('ShaderNodeTexNoise'); fa.inputs['Scale'].default_value=95; fa.inputs['Detail'].default_value=5; L.new(ma.outputs[0],fa.inputs['Vector']); b2=neu('ShaderNodeBump'); b2.inputs['Strength'].default_value=.55*alt; b2.inputs['Distance'].default_value=.05; L.new(fa.outputs[0],b2.inputs['Height']); L.new(bu.outputs[0],b2.inputs['Normal']); L.new(b2.outputs[0],no)
    print('HAUT',name,len(O),flush=True)
