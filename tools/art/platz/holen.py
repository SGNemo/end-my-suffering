import json,urllib.request,concurrent.futures as f,os,sys
A={'User-Agent':'generic-client'}
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=A)))
def dl(u,p,s=None):
  if os.path.exists(p) and os.path.getsize(p)==(s or os.path.getsize(p)): return
  os.makedirs(os.path.dirname(p),exist_ok=True); d=urllib.request.urlopen(urllib.request.Request(u,headers=A)).read(); open(p,'wb').write(d)
M='fir_sapling_medium dead_tree_trunk dead_tree_trunk_02 dead_quiver_trunk island_tree_01 island_tree_03 tree_small_02 tree_stump_01 root_cluster_01 pine_roots rock_moss_set_01 rock_moss_set_02 boulder_01 fern_02 grass_medium_01 grass_medium_02 gothic_statue large_iron_gate wooden_lantern_01 stone_fire_pit dry_branches_medium_01 street_lamp_01 wine_barrel_01 wooden_crate_01 large_castle_door Chandelier_01 brass_candleholders marble_bust_01 lion_head shrub_03 WoodenChair_01 brass_goblets wooden_bowl_01 rock_face_01 rock_face_02 namaqualand_cliff_01 wooden_candlestick industrial_wall_sconce Shelf_01 GothicCommode_01 vintage_grandfather_clock_01 ornate_mirror_01 fancy_picture_frame_01 painted_wooden_cabinet nettle_plant modular_fort_01 fir_tree_01 pine_tree_01 tree_stump_02 root_cluster_02 single_root bark_debris_01 moss_01 rock_07 rock_09 stone_01 shrub_01 shrub_02 shrub_04 celandine_01 periwinkle_plant weed_plant_02 dandelion_01 wooden_barrels_01 wooden_crate_02 wooden_bucket_01 wooden_bucket_02 wicker_basket_01 wicker_basket_02 brass_pot_01 brass_pot_02 pot_enamel_01 kite_shield antique_estoc ornate_war_hammer spinning_wheel_01 treasure_chest horse_statue_01 book_encyclopedia_set_01 decorative_book_set_01 GothicBed_01 GothicCabinet_01 WoodenTable_01 painted_wooden_bench brass_vase_03 ceramic_vase_01 wine_bottles_01 jug_01 vintage_oil_lamp Lantern_01 lantern_chandelier_01 wooden_axe rusted_spade_01 food_apple_01 coastal_cliff_01 namaqualand_boulder_02 namaqualand_boulder_04 modular_wooden_pier wooden_picnic_table compost_bags old_tyre dining_chair_02 flower_gazania ArmChair_01 Ottoman_01 coast_rocks_01 street_lamp_02 cannon_01 croissant bananas mountainside'.split()
T='volcanic_rock_tiles rock_tile_floor forest_leaves_03 mud_forest brown_mud_rocks_01 brown_mud_03 cobblestone_floor_08 castle_wall_slates medieval_blocks_02 mossy_brick grey_roof_tiles_02 dark_wood marble_01 pine_bark bark_brown_02 plastered_stone_wall beige_wall_001 stone_wall slab_tiles dark_rock snow_03 rock_face_03 roof_slates_02 roof_07 wood_planks_dirt red_carpet velour_velvet fabric_pattern_07 cobblestone_floor_04 grassy_cobblestone mossy_cobblestone brown_mud_leaves_01 monastery_stone_floor medieval_blocks_05 medieval_wall_02 old_stone_wall_02 broken_brick_wall red_brick_plaster_patch_02 plaster_brick_01 damaged_plaster medieval_wood old_wood_floor forest_ground_04 leaves_forest_ground mossy_rock rock_pitted_mossy clay_roof_tiles_02 riet_01 burned_ground_01 castle_brick_broken_06 moss_wood muddy_tracks red_slate_roof_tiles_01 herringbone_parquet cliff_side'.split()
jobs=[]
def meta(n,t):
  try: d=j('https://api.polyhaven.com/files/'+n)
  except Exception as e: return print('FEHLT',n,e) or []
  if t:
    o=[]
    for k,z in (('Diffuse','c'),('nor_gl','n'),('Rough','r'),('Displacement','h')):
      if k in d: q=d[k]['2k']['jpg']; o.append((q['url'],f'tex/{n}_{z}.jpg',q['size']))
      else: print('kein',k,n)
    return o
  b=d['blend']['1k']['blend']; return [(b['url'],f'mod/{n}/{n}.blend',b['size'])]+[(x['url'],f'mod/{n}/{p}',x['size']) for p,x in b.get('include',{}).items()]
with f.ThreadPoolExecutor(16) as e:
  for r in e.map(lambda a:meta(*a),[(m,0) for m in M]+[(t,1) for t in T]): jobs+=r
  list(e.map(lambda a:dl(*a),jobs))
