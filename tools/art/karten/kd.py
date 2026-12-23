import sys
from r import *
D={'axt':('wooden_axe_03',1.2,(0,0,0),None),'beil':('hatchet',1.2,(0,0,0),None),'axt2':('wooden_axe_02',1.2,(0,0,0),None),'katana':('antique_katana_01',1.25,(0,0,0),None),'machete':('machete',1.25,(0,0,0),None),'granat':('food_pomegranate_01',1,(0,0,30),None),
'reiter':('horse_statue_01',1.2,(0,0,30),None),'muschel':('lambis_shell',1.1,(20,0,40),None),'pusteblume':('dandelion_01',1.2,(0,0,0),None),'topf':('brass_pot_01',1.05,(0,0,30),None),'kanone':('cannon_01',1.15,(0,0,50),None),'maske':('old_gas_mask',1.05,(0,0,20),None),'fels':('boulder_01',1.1,(0,0,20),None),
'saebel':('wooden_handle_saber',1.25,(0,0,0),None),'keule':('ornate_medieval_mace',1.25,(0,0,0),None),'diya':('brass_diya_lantern',1.15,(0,0,0),None),'hammer':('ornate_war_hammer',1.25,(0,0,0),None),'degen':('antique_estoc',1.3,(0,0,0),None),'apfel':('food_apple_01',.95,(0,0,0),None),'stier':('bull_head',1.1,(0,0,0),None),'pferd':('horse_head',1.15,(0,0,20),None),
'koenig':('chess_set',1.15,(0,0,0),['piece_king_black']),'springer':('chess_set',1.1,(0,0,-60),['piece_knight_black_01']),'bauer':('chess_set',1,(0,0,0),['piece_pawn_black_01']),'bueste':('marble_bust_01',1.15,(0,0,0),None),'lupe':('magnifying_glass_01',1.15,(0,0,0),None),'feuerstelle':('stone_fire_pit',1.15,(0,0,0),None),'spiegelk':('ornate_mirror_01',1.15,(0,0,0),None)}
if __name__=='__main__':
    n=sys.argv[-1]; s=leer(); s.cycles.samples=40; k,r=lichter(); h=None
    if n in D:
        m,g,ro,te=D[n]; idx=None
        if te:
            import json; names=sorted(x['name'] for x in json.load(open(Z+f'ph/{m}/m.gltf'))['nodes'] if 'mesh' in x); idx=[names.index(q) for q in te]
        e=lade(m,idx); passe(e,g,ro); a,b=box(e)
        d=b-a
        if n not in('pusteblume',) and d.z<.35*max(d.x,d.y): # liegende Waffen aufstellen
            e.rotation_euler=(math.radians(90),0,0); passe(e,g,(90,0,0)); a,b=box(e); d=b-a
            if d.x>d.z: passe(e,g,(90,90,0)); a,b=box(e)
        elif d.z>1.6*max(d.x,d.y) and d.y>1.5*d.x and not te: passe(e,g,(0,0,90)); a,b=box(e)
        if n=='machete': passe(e,g,(0,0,90)); a,b=box(e)
        h=b.z
    else:
        src=open(os.path.dirname(os.path.abspath(__file__))+'/glas.py').read(); a=src.index('def mat'); b=src.index('k,r=lichter'); exec(src[a:b])
        if n=='trommel':
            holz=mat((.10,.035,.02),Roughness=.45); fell=mat((.50,.40,.28),Roughness=.7); seil=mat((.45,.36,.24),Roughness=.9)
            dreh([(.40,.02),(.47,.2),(.47,.55),(.40,.73)],holz); dreh([(.001,.76),(.36,.76),(.42,.735),(.425,.66)],fell)
            for z0 in(.10,.66): dreh([(.445,z0-.035),(.475,z0-.03),(.475,z0+.03),(.445,z0+.035)],mat((.4,.25,.08),Metallic=1,Roughness=.35))
            c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=.011; sp=c.splines.new('POLY'); M=24; sp.points.add(M)
            for i in range(M+1): t=2*math.pi*i/M; z0=.10 if i%2 else .66; sp.points[i].co=(.487*math.cos(t),.487*math.sin(t),z0,1)
            o=bpy.data.objects.new('c',c); s.collection.objects.link(o); c.materials.append(seil); h=.78
        elif n=='fackel':
            dreh([(.001,0),(.045,.0),(.06,.7),(.001,.7)],mat((.09,.045,.02),Roughness=.8)); 
            for i in range(7): dreh([(.05,.62+i*.05),(.12+.02*math.sin(i*2),.635+i*.05),(.12+.02*math.sin(i*2),.665+i*.05),(.05,.68+i*.05)],mat((.13,.09,.06),Roughness=.95))
            h=1.05
        elif n in('blutglas','giftglas'):
            f=(.35,.0,.01) if n=='blutglas' else (.18,.02,.5)
            dreh([(.001,0),(.2,0),(.29,.04),(.33,.18),(.31,.34),(.2,.47),(.105,.56),(.095,.74),(.13,.77),(.13,.8),(.10,.8),(.075,.74),(.085,.56),(.18,.45),(.285,.33),(.305,.18),(.27,.07),(.18,.03),(.001,.03)],mat((1,1,1),Transmission_Weight=1,Roughness=.03,IOR=1.45))
            dreh([(.001,.035),(.17,.036),(.262,.075),(.298,.18),(.279,.32),(.235,.385),(.001,.385)],mat(f,Transmission_Weight=.75,Roughness=.05,IOR=1.33,Emission_Color=(*f,1),Emission_Strength=.25))
            dreh([(.001,.70),(.074,.70),(.09,.80),(.105,.87),(.09,.9),(.001,.9)],mat((.16,.08,.04),Roughness=.9)); h=.9
        elif n=='sichel':
            import bmesh; bm=bmesh.new(); N=48; vs=[]
            for i in range(N+1):
                t=i/N; a=math.radians(200-235*t); w=.105*(1-t)**.7*(1 if t>.05 else .6)+.002; R0=.42
                p=(R0*math.cos(a),R0*math.sin(a)*1.08+.62); q=((R0+w)*math.cos(a),(R0+w)*math.sin(a)*1.08+.62); vs.append([bm.verts.new((q[0],-.011*(1-t)-.001,q[1])),bm.verts.new((q[0],.011*(1-t)+.001,q[1])),bm.verts.new((p[0],0,p[1]))])
            for i in range(N):
                A,B=vs[i],vs[i+1]; bm.faces.new((A[0],B[0],B[2],A[2])); bm.faces.new((A[1],A[2],B[2],B[1])); bm.faces.new((A[0],A[1],B[1],B[0]))
            me=bpy.data.meshes.new('s'); bm.to_mesh(me); o=bpy.data.objects.new('s',me); s.collection.objects.link(o); me.materials.append(mat((.42,.43,.45),Metallic=1,Roughness=.3))
            dreh([(.001,0),(.038,.0),(.045,.05),(.034,.15),(.040,.26),(.030,.36),(.001,.36)],mat((.12,.055,.025),Roughness=.55)); g=[x for x in s.objects if x.type=='MESH'][-1]; g.location=(-.41,0,.13)
            dreh([(.001,.33),(.043,.33),(.043,.40),(.022,.47),(.001,.47)],mat((.35,.22,.08),Metallic=1,Roughness=.35)); [x for x in s.objects if x.type=='MESH'][-1].location=(-.41,0,.13); h=1.1
        elif n=='herzfrei':
            z=open(os.path.dirname(os.path.abspath(__file__))+'/zusatz.py').read(); a=z.index("    mb=bpy"); b=z.index("; h=.93"); import textwrap; exec(textwrap.dedent(z[a:b])); h=.62
    for l in k: l.data.energy*=1.7
    cam((0,-4,1.4),(0,0,h/2),1.4); zwei('g_'+n,700,700,k,r)
