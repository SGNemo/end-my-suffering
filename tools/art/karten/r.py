import bpy,sys,math,json
from mathutils import Vector,Matrix
import os; Z=os.environ['WERK']+'/'
def leer():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=64; s.cycles.use_denoising=True
    s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    s.render.threads_mode='FIXED'; s.render.threads=1; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0.0; return s
def lade(n,nur=None):
    vor=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=Z+f'ph/{n}/m.gltf'); neu=[o for o in bpy.data.objects if o not in vor]
    if nur is not None:
        t=[o for o in neu if o.type=='MESH']; t.sort(key=lambda o:o.name)
        for i,o in enumerate(t):
            if i not in nur: bpy.data.objects.remove(o)
        neu=[o for o in neu if o.name in bpy.data.objects] if False else [o for o in bpy.data.objects if o not in vor]
    e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e)
    for o in neu:
        if o.parent is None: o.parent=e
    return e
def box(e):
    bpy.context.view_layer.update(); P=[]
    for o in e.children_recursive:
        if o.type=='MESH': P+=[o.matrix_world@Vector(c) for c in o.bound_box]
    return Vector([min(p[i] for p in P) for i in range(3)]),Vector([max(p[i] for p in P) for i in range(3)])
def passe(e,g,rot=(0,0,0),boden=True):
    e.rotation_euler=[math.radians(a) for a in rot]; a,b=box(e); k=g/max(b-a)*e.scale.x; e.scale=(k,)*3; a,b=box(e); m=(a+b)/2
    e.location-=Vector((m.x,m.y,a.z if boden else m.z)); bpy.context.view_layer.update()
def flaeche(pos,ziel,gr,w,f=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.size=gr; l.energy=w; l.color=f; o=bpy.data.objects.new('l',l); bpy.context.scene.collection.objects.link(o); o.location=pos; o.rotation_euler=(Vector(ziel)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); return o
def cam(pos,ziel,orto=None,brenn=70):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); o.location=pos; o.rotation_euler=(Vector(ziel)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); c.lens=brenn; c.clip_start=.01
    if orto: c.type='ORTHO'; c.ortho_scale=orto
    bpy.context.scene.camera=o; return o
def zwei(aus,B,H,key,rim):
    s=bpy.context.scene; s.render.resolution_x=B; s.render.resolution_y=H
    for n,an,ab in (('k',key,rim),('r',rim,key)):
        for l in an: l.hide_render=False
        for l in ab: l.hide_render=True
        s.render.filepath=f'{Z}r/{aus}_{n}.png'; bpy.ops.render.render(write_still=True)
def lichter():
    return [flaeche((-1.6,-2,2.6),(0,0,.3),1.2,60,(1,.86,.7)),flaeche((2,-2.5,1),(0,0,.3),2,8)],[flaeche((-1.7,1.7,1.5),(0,0,.4),.9,130),flaeche((1.9,1.4,1.2),(0,0,.4),.9,130)]
DING={ # name: (modell, groesse, drehung, teile)
 'dolch':('ornate_medieval_dagger',1.1,(0,0,0),None),'uhr':('vintage_pocket_watch',.95,(0,0,0),None),'kompass':('seadogs_compass',.8,(0,0,25),None),
 'kelch':('brass_goblets',1,(0,0,0),None),'leuchter':('brass_candleholders',1.1,(0,0,0),None),'schuessel':('wooden_bowl_01',.9,(0,0,0),None),'lampe':('vintage_oil_lamp',1.1,(0,0,0),None),
 'loewe':('lion_head',1,(0,0,0),None),'truhe':('treasure_chest',1,(0,0,20),None),'laterne':('wooden_lantern_01',1.1,(0,0,30),None),'ratte':('street_rat',1,(0,0,60),None),
 'spiegel':('ornate_mirror_01',1.1,(0,0,0),None),'stier':('bull_head',1,(0,0,0),None),'flasche':('wine_bottles_01',1.1,(0,0,0),None),'schach':('chess_set',1.1,(0,0,0),None),
 'vase':('brass_vase_03',1.1,(0,0,0),None),'lupe':('magnifying_glass_01',1,(0,0,0),None),'riegel':('gate_latch_01',1,(0,0,0),None),'brille':('round_spectacles',1,(0,0,0),None),
 'schild':('kite_shield',1.1,(0,0,0),None),'hammer':('ornate_war_hammer',1.1,(0,0,0),None),'degen':('antique_estoc',1.2,(0,0,0),None),'pferd':('horse_head',1.1,(0,0,20),None),'bueste':('marble_bust_01',1.1,(0,0,0),None),'standuhr':('mantel_clock_01',1,(0,0,0),None),'krug':('jug_01',1,(0,0,0),None),'apfel':('food_apple_01',.8,(0,0,0),None),'loeffel':('wooden_spoon',1,(0,0,0),None)}
if __name__=='__main__':
    n=sys.argv[-1]; mo,g,ro,te=DING[n]; s=leer(); s.cycles.samples=24; e=lade(mo,te); print('TEILE',n,[o.name for o in e.children_recursive if o.type=='MESH']); passe(e,g,ro); a,b=box(e); print('BOX',n,b-a)
    k,r=lichter(); cam((0,-4,1.9),(0,0,(b.z)/2),1.35); zwei('t_'+n,220,220,k,r)
