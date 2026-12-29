"""Bake AlexMatei's CC BY Rolls Royce Phantom into a mobile rig-ready mesh.
Run: blender -b --python scripts/bake-phantom.py -- <original.glb> <data.js>
Source: https://sketchfab.com/3d-models/rolls-royce-phantom-676190b0cb4042eb9b548e31f3552ead
Archived licensed GLB: AllenAI Objaverse 1.0 glbs/000-113/676190b0cb4042eb9b548e31f3552ead.glb.
"""
import bpy, mathutils, sys, math, json, base64, array
from collections import defaultdict
argv=sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=argv[0])
# Blender source: X lateral, -Y forward, Z up; source silver clay has one
# material, so individual author-sculpted parts get automotive materials.
body_map={4:0,5:0,7:1,9:2,11:2,12:2,14:2,16:1,18:3,20:0,22:0,24:4,26:5,28:5,30:5,32:5,34:2,36:0,42:5,44:2,46:2,48:1,50:2,72:2,76:1,78:1,80:1}
wheel_map={38:(0,6),40:(1,6),52:(0,2),54:(0,7),56:(1,2),58:(1,7),60:(0,7),62:(0,2),64:(1,7),66:(1,2)}
targets={4:19000,5:3800,7:2100,9:7800,11:2400,12:380,14:500,16:1500,18:450,20:1900,22:2800,24:650,26:400,28:900,30:500,32:900,34:1000,36:1800,38:1800,40:1800,42:550,44:350,46:1200,48:1300,50:350,52:2500,54:1400,56:2500,58:1400,60:1800,62:900,64:1800,66:900,72:1200,76:300,78:150,80:150}
sx,sy,sz=.145,.162,.113
scale_x,scale_z=1.065,1.24
# Source tyre centers measured from the separated tyre axle meshes.
axles=[(-13.9005,-2.8605),(10.266,-2.8605)]
center_x=5.47
wheel_radius=2.7075*sy
def point(v):return (v.x*sx,(v.z+5.568)*sy,-v.y*sz)
def bake_normal(n, wheel=False):
 v=mathutils.Vector((n.x/(sx*(scale_x if wheel else 1)), n.z/sy, -n.y/(sy if wheel else sz)));v.normalize(); return tuple(v)
def wheel_point(v,axle,side):
 y,z=axles[axle];return ((v.x-side*center_x)*sx*scale_x,(v.z-z)*sy,-(v.y-y)*sy)
def b64(typ,vals):return base64.b64encode(array.array(typ,vals).tobytes()).decode()
def payload(v,n,idx,mat):return {'material':mat,'p':b64('h',(int(round(x*10000)) for x in v)),'n':b64('h',(max(-32767,min(32767,int(round(x*32767)))) for x in n)),'i':b64('I',idx)}
# Aggregate by palette to keep draw calls low. Each axle contains independent
# left and right parts; transform them around exact wheel centers.
bags=defaultdict(lambda:[[],[],[]])
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
for ob in objs:
 number=int(ob.name.split('_')[1])
 if number not in targets:continue
 mw=ob.matrix_world.copy();ob.parent=None;ob.matrix_world=mw
 bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 count=len(ob.data.polygons)
 if count>targets[number]:
  mod=ob.modifiers.new('Mobile shape-preserving decimation','DECIMATE');mod.ratio=targets[number]/count;mod.use_collapse_triangulate=True
  bpy.ops.object.modifier_apply(modifier=mod.name)
 me=ob.data;me.calc_loop_triangles()
 # A local mapping per target bag preserves smooth indexed normals.
 mappings=defaultdict(dict)
 for tri in me.loop_triangles:
  if number in wheel_map:
   axle,mat=wheel_map[number]
   side=1 if sum(me.vertices[i].co.x for i in tri.vertices)>0 else -1
   key=('wheel',axle,side,mat)
  else:
   mat=body_map[number];key=('body',mat)
  vs,ns,inds=bags[key];mapping=mappings[key]
  for i in tri.vertices:
   if i not in mapping:
    v=me.vertices[i];mapping[i]=len(vs)//3
    vs.extend(wheel_point(v.co,axle,side) if key[0]=='wheel' else point(v.co));ns.extend(bake_normal(v.normal,key[0]=='wheel'))
   inds.append(mapping[i])
 print(number,count,'->',len(me.loop_triangles),flush=True)
body=[];wheels={}
for key,(v,n,i) in sorted(bags.items()):
 if key[0]=='body':body.append(payload(v,n,i,key[1]))
 else:wheels.setdefault(f'{key[1]}:{key[2]}',[]).append(payload(v,n,i,key[3]))
data={'body':body,'wheels':wheels,'wheelRadius':wheel_radius,'wheelCenters':[[side*center_x*sx,wheel_radius,-a[0]*sz] for side in [-1,1] for a in axles]}
with open(argv[1],'w') as f:f.write('export default '+json.dumps(data,separators=(',',':'))+'\n')
print('triangles',sum(len(b[2])//3 for b in bags.values()),'vertices',sum(len(b[0])//3 for b in bags.values()),flush=True)
