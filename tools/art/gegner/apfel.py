"""Giftapfel: echter Apfel, aufgerissen zu einem Maul mit fauligem Fruchtfleisch und Zähnen aus Kernen, Wurm im Auge, läuft auf Wurzeln."""
from form import *
import bmesh
RAHMEN=(320,230,60); R0=.62   # Halbmesser
K={'becken':((0,0,.30),(0,0,.62),None),'oben':((0,.42,.82),(0,-.3,1.0),'becken'),'w1':((-.22,-.50,1.02),(-.27,-.74,1.06),'oben'),'w2':((-.27,-.74,1.06),(-.33,-.90,1.15),'w1'),'stiel':((0,.05,1.30),(.06,.08,1.62),'oben')}
for q,x in (('.L',1),('.R',-1)): K.update({'bein'+q:((.20*x,0,.32),(.27*x,-.03,.17),'becken'),'fuss'+q:((.27*x,-.03,.17),(.26*x,0,.03),'bein'+q),'zeh'+q:((.26*x,0,.03),(.28*x,-.16,.02),'fuss'+q)})
MAUL=.80
def baue():
    global A
    A=Skelett('apfel',K,{'fuss.L':(2,'zeh.L'),'fuss.R':(2,'zeh.R')}); a=lade('food_apple_01')[0]; bpy.context.view_layer.update(); a.data=a.data.copy(); a.data.transform(Matrix.Translation((0,0,.20))@Matrix.Scale(1.24/.097,4)@a.matrix_world); a.matrix_world=Matrix()
    m=a.data.materials[0]; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; von=p.inputs['Base Color'].links[0].from_socket; p.inputs['Coat Weight'].default_value=.35; p.inputs['Coat Roughness'].default_value=.2
    t=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.3; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.68; L.new(t.outputs['Object'],n.inputs[0]); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.46; e[0].color=(.50,.030,.030,1); e[1].position=.62; e[1].color=(.10,.06,.025,1); L.new(n.outputs[0],r.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; h=N.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=1.7; h.inputs['Saturation'].default_value=.55; L.new(von,h.inputs['Color']); L.new(h.outputs[0],x.inputs[6]); L.new(r.outputs[0],x.inputs[7]); L.new(x.outputs[2],p.inputs['Base Color'])   # rot, mit braunen Faulstellen
    fl=stoff_teig('fleisch',(.40,.28,.10),(.13,.055,.018),.5,16,.7,.04,.04)
    # Maul: vorn ein Keil heraus, hinten hängt es zusammen
    def kante(x): return MAUL+.03*math.sin(x*17)+.02*math.sin(x*31+1)
    ob=a.copy(); ob.data=a.data.copy(); bpy.context.scene.collection.objects.link(ob)
    for o,s in ((a,-1),(ob,1)):
        b=bmesh.new(); b.from_mesh(o.data); g=b.verts[:]+b.edges[:]+b.faces[:]; q=bmesh.ops.bisect_plane(b,geom=g,plane_co=(0,0,MAUL),plane_no=(0,0,1),clear_outer=s<0,clear_inner=s>0); rd=[k for k in q['geom_cut'] if isinstance(k,bmesh.types.BMEdge)]
        for v in {v for k in rd for v in k.verts}: v.co.z=kante(v.co.x*1.3+v.co.y) if s>0 or v.co.y<.3 else v.co.z
        k0=len(b.verts); w=bmesh.ops.extrude_edge_only(b,edges=rd)['geom']; vs=[v for v in w if isinstance(v,bmesh.types.BMVert)]
        for v in vs: v.co.x*=.90; v.co.y*=.90; v.co.z+=s*.035
        fs=[k for k in w if isinstance(k,bmesh.types.BMFace)]; ed=list({k for v in vs for k in v.link_edges if all(u in vs for u in k.verts)}); w=bmesh.ops.extrude_edge_only(b,edges=ed)['geom']; v2=[v for v in w if isinstance(v,bmesh.types.BMVert)]
        for v in v2: v.co.x*=.55; v.co.y*=.55; v.co.z+=s*.16
        fs+=[k for k in w if isinstance(k,bmesh.types.BMFace)]; ed=list({k for v in v2 for k in v.link_edges if all(u in v2 for u in k.verts)}); c=b.verts.new((0,0,MAUL+s*.22))
        for k in ed: fs.append(b.faces.new((*k.verts,c)))
        for k in fs: k.material_index=1; k.smooth=True
        bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); o.data.materials.append(fl); A.haenge(o,'oben' if s>0 else 'becken')
    T=bpy.data.objects; RZ=random.Random(8); za=glatt('kern',(.10,.035,.012),.22,mantel=.8); zb=glatt('zahnig',(.52,.44,.26),.35,sss=.01)
    dg=bpy.context.evaluated_depsgraph_get()
    for s,kn,nz in ((1,'oben',15),(-1,'becken',14)):
        for i in range(nz):
            w=math.radians(-78+156*(i+.5*(s<0))/(nz-1)); d=V3((math.sin(w),-math.cos(w),0)); h=.61*.90; g=RZ.uniform(.075,.135)*(1.25 if i in(3,nz-4) else 1); p_=d*h+V3((0,0,MAUL+s*.045)); z=dreh('zahn',[(.034,-.02),(.036,.01),(.026,g*.55),(.004,g),(.001,g)],zb if RZ.random()<.7 else za,10,.05,i); z.matrix_world=Matrix.Translation(p_)@(V3((0,0,-s))+d*.18).to_track_quat('Z','X').to_matrix().to_4x4(); A.haenge(z,kn)
    # Augen: links ein Loch mit Glut, rechts kommt der Wurm heraus
    ra=stoff_teig('rand',(.10,.045,.015),(.03,.012,.006),.6,20,.8,0,.03); lo=glatt('loch',(.004,.003,.002),1)
    for x,s_ in ((.24,1.),(-.22,1.1)): o=V3((x,-math.sqrt(.60**2-x*x)+.0,1.02)); d=V3((x*.8,-1,.25)).normalized(); e=dreh('hoehle',[(.12,-.03),(.115,.012),(.085,.020),(.072,.0),(.06,-.01),(.001,-.01)],ra,24,.14,3); e.matrix_world=Matrix.Translation(o*1.0-d*.02)@d.to_track_quat('Z','X').to_matrix().to_4x4(); A.haenge(e,'oben'); e=dreh('loch',[(.074,.006),(.001,.004)],lo,20); e.matrix_world=Matrix.Translation(o-d*.015)@d.to_track_quat('Z','X').to_matrix().to_4x4(); A.haenge(e,'oben')
    e=dreh('glut',[(.001,-.03),(.030,0),(.001,.03)],leucht('blick',(.55,1.,.16),5),14); e.location=(.245,-.585,1.03); A.haenge(e,'oben'); b=rohr('braue',[(.09,-.63,1.10),(.22,-.625,1.155),(.37,-.52,1.20)],[.018,.034,.014],ra,3); A.haenge(b,'oben')
    wu=stoff_teig('wurm',(.46,.42,.17),(.24,.28,.08),.28,9,.25,.05,.03); P=[(-.20,-.42,1.02),(-.22,-.56,1.02),(-.245,-.68,1.04),(-.27,-.77,1.08),(-.305,-.84,1.13),(-.335,-.90,1.16)]; V=[];F=[];n=14; Q=[V3(P[0]).lerp(V3(P[1]),0)]
    m_=40; C=[]
    for i in range(m_+1): u=i/m_*(len(P)-1); j=min(int(u),len(P)-2); C.append(V3(P[j]).lerp(V3(P[j+1]),u-j))
    for i in range(m_+1):
        d=(C[min(m_,i+1)]-C[max(0,i-1)]).normalized(); q=d.orthogonal().normalized(); s=d.cross(q); rr=(.058+.010*math.cos(i*2*math.pi/4))*(1 if i<m_-4 else math.sqrt(max(.02,1-((i-m_+4)/4)**2))); V+=[C[i]+(q*math.cos(6.283*j/n)+s*math.sin(6.283*j/n))*rr for j in range(n)]
    w=netz('wurm',V,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m_) for j in range(n)],wu); A.binde(w,{'w1':.2,'w2':.2,'oben':.12},lambda x:x in('w1','w2','oben'),4,3); mod(w,'SUBSURF',levels=1,render_levels=1)
    for x in (-1,1): e=dreh('wa',[(.001,-.012),(.012,0),(.001,.012)],lo,8); e.location=(-.335+x*.03,-.925,1.185); A.haenge(e,'w2')
    # Stiel, welkes Blatt, Wurzelbeine
    ho=foto('pine_bark',.4,ton=(.7,.6,.5),hell=.6,relief=1.4); s=rohr('stiel',[(0,.03,1.22),(.01,.05,1.42),(.05,.08,1.60),(.09,.09,1.68)],[.028,.024,.026,.036],ho,3); A.haenge(s,'stiel'); la=glatt('laub',(.10,.10,.022),.5,sss=.01,beule=.4,korn=14); V=[];n=9
    for i in range(n+1):
        u=i/n; c=V3((.03+.36*u,.05-.06*u,1.44+.13*math.sin(u*2.6)-.16*u*u)); b_=.115*math.sin(math.pi*u**.75)+.002
        V+=[c+V3((-.02,k*b_,.035*abs(k)+.012*math.sin(u*12+k*2))) for k in (-1,-.5,0,.5,1)]
    s=netz('blatt',V,[(i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j) for i in range(n) for j in range(4)],la); mod(s,'SUBSURF',levels=1,render_levels=2); A.haenge(s,'stiel')
    for q,x in (('.L',1),('.R',-1)):
        for k in range(5):
            f=RZ.uniform(-.03,.03); g=k-2; P=[V3((.19*x+f,.0+g*.02,.36)),V3((.27*x+f*2,-.03+g*.03,.20)),V3((.26*x+f+g*.018,-.01+g*.02,.07)),V3((.27*x+g*.055,-.10-.05*(2-abs(g))+.09*(k%2),.022)),V3((.28*x+g*.085,-.20-.05*(2-abs(g))+.12*(k%2),.012))]; w=zu_netz(rohr('wurzel',P,[.040,.034,.028,.022,.006],ho,3)); A.binde(w,{},lambda y:y in('bein'+q,'fuss'+q,'zeh'+q),2,4)
    A.o.rotation_euler=(0,0,math.radians(-44)); return A
Z={'becken':(-3,0,-4,0,0,0),'oben':(-9,0,0),'z_zeh.L':(0,0,8,0,-.04,0),'z_zeh.R':(0,0,-8,0,.04,0)}; FR={'ik:fuss.L':0,'ik:fuss.R':0}
def haltung(z,u,f):
    if z=='r':   # schmatzt, trippelt, der Wurm sucht umher
        s=welle(u); a=welle(u,3); k=max(0,welle(u,2,-.1)); H=H_(Z,{'becken':(0,5*s,2*s,.03*s,0,-.012*abs(a)),'oben':(-9*k,0,1.5*s),'w1':(8*welle(u,1,.2),0,14*welle(u,1)),'w2':(10*welle(u,2,.1),0,22*welle(u,1,-.12)),'stiel':(3*welle(u,1,-.2),4*welle(u,1,-.15),0),'z_zeh.L':(0,0,0,0,0,.06*max(0,-s)**2),'z_zeh.R':(0,0,0,0,0,.06*max(0,s)**2)})
    elif z=='a':   # Satz mit offenem Maul, beißt zu und reißt
        duck=H_(Z,{'becken':(14,0,0,0,.06,-.13),'oben':(4,0,0),'w1':(0,0,-20),'w2':(0,0,-30)}); auf=H_(Z,{'becken':(-22,0,0,0,-.06,.42),'oben':(-44,0,0),**FR,'bein.L':(40,0,0),'bein.R':(56,0,0),'fuss.L':(20,0,0),'fuss.R':(10,0,0),'w1':(-30,0,0),'stiel':(20,0,0)}); biss=H_(Z,{'becken':(26,0,0,0,-.18,.06),'oben':(9,0,0),'w1':(20,0,10),'stiel':(-20,0,0),'z_zeh.L':(0,0,0,0,-.06,0),'z_zeh.R':(0,0,0,0,.10,0)})
        H=lage(u,[(0,Z),(.24,duck),(.31,duck),(.48,auf),(.58,biss),(.66,H_(biss,{'becken':(0,12,16)})),(.75,H_(biss,{'becken':(-6,-12,-12),'oben':(-6,0,0)})),(1,Z)])
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-20,-8,12,0,.10,.03),'oben':(-30,6,0),'w1':(-20,0,40),'w2':(0,0,40),'stiel':(16,0,0)})),(.35,H_(Z,{'becken':(9,5,0,0,.02,-.06),'oben':(8,0,0),'w1':(10,0,-20),'stiel':(-10,0,0)})),(.65,H_(Z,{'becken':(-3,-2,0),'oben':(-4,0,0)})),(1,Z)])
    else:   # rollt auf die Seite, das Maul klappt auf, der Wurm verkriecht sich
        kipp=H_(Z,{'becken':(-30,50,20,.10,.16,.22),'oben':(-24,0,0),**FR,'bein.L':(-30,0,0),'bein.R':(40,0,0)}); lieg=H_(Z,{'becken':(-14,104,40,.24,.22,.26),'oben':(-26,0,0),**FR,'bein.L':(-20,0,0),'bein.R':(24,0,0),'fuss.L':(30,0,0),'w1':(10,0,20,0,0,0),'w2':(20,0,30)})
        H=lage(u,[(0,Z),(.26,kipp),(.5,H_(lieg,{'becken':(0,0,0,0,0,0),'oben':(14,0,0)})),(.62,H_(lieg,{'becken':(0,16,0,.08,0,.03),'oben':(-8,0,0)})),(.76,H_(lieg,{'becken':(0,-5,0,-.02,0,0)})),(.88,lieg),(1,H_(lieg,{'w1':(0,0,0,.02,.16,0),'w2':(-10,0,-30)}))])
    A.stelle(H,f)
