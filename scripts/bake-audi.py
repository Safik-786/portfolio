"""Bake the CC BY 4.0 lotus_overlord Audi R8 into compact body-local meshes.

Usage: blender -b -t 4 -P scripts/bake-audi.py -- source.glb output.js
Source: https://sketchfab.com/3d-models/audi-r8-2dee503c05f940739ff6f9e2b3562337
Archived download: https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-123/2dee503c05f940739ff6f9e2b3562337.glb
Metadata: https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/000-123.json.gz
"""
import bpy, sys, os, json, base64, math
from mathutils import Vector
from array import array
source,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
# Source is Blender world +X across, -Y forward, +Z up, 2x nominal meter scale.
# The tires in the original source are centered on these axle coordinates.
cx=1.646; cy_front=-2.329; cy_rear=3.124
sx=.546; sz=.5208; ybase=.557
cz=(cy_front+cy_rear)/2
# Keep the low hood / bumper stock height. Small ergonomic roof stretch gives
# the game's full-size rider clearance, rather than resizing the driver.
def local_y(v):return v*ybase+max(0,v-1.32)*.012
def pos(v):return (float(v.x*sx),float(local_y(v.z)),float((cz-v.y)*sz))
# For wheels, source axial center and each rotating tire use the actual
# wheel-arch center. Body scale cancellation in the runtime pivot is known.
body_scale=(1.06,1,1.065); wheel_y=.37
wheel_pivots=[]
for front in (False,True):
 for sign in (-1,1):
  wheel_pivots.append([sign*cx*sx,wheel_y,(cz-(cy_front if front else cy_rear))*sz])
# Keys map source material/parts to independent modern Audi exterior finishes.
def classify(o):
 name=o.name; low=name.lower(); m=o.data.materials[0].name.lower()
 if low.startswith('teker'): return 'tire' if 'tyyre' in m else 'alloy'
 if 'plane_paint_0' in low:return 'paint'
 if 'plane_paint.001' in low:return 'carbon'
 if 'cylinder_paint' in low:return 'mirror'
 if 'glass.002' in m:return 'glass'
 if 'glass.003' in m:return 'headlens'
 if 'light.000' in m:return 'headlight'
 if 'led_light' in m or 'material.008' in m:return 'brakelight'
 if low.startswith('audi'):return 'chrome'
 if low.startswith('egzos'):return 'exhaust'
 if 'steel' in m or 'aliminyum' in m or 'material.010' in m:return 'metaltrim'
 if 'karbon' in m:return 'carbon'
 if 'wire' in m:return 'grille'
 return 'trim'
# Keep the detailed originals' seams, contour and component profiles. Reduce
# expensive smooth subdivision loops; disconnected parts can be kept in a
# single buffer per material. Decimate objects before bake.
budget={'paint':21000,'carbon':1700,'mirror':700,'glass':1800,'headlens':440,
'headlight':900,'brakelight':1300,'chrome':1100,'metaltrim':1600,'exhaust':1000,
'grille':1000,'trim':1400,'tire':3200,'alloy':2100}
payload={'body':{},'wheels':[{} for _ in range(4)],'wheelPivots':wheel_pivots}
class Batch:
 def __init__(self):self.p=[];self.n=[];self.i=[];self.map={}
 def vert(self,p,n):
  # Quantize/weld equivalent corners, preserving split normals.
  q=tuple(round(max(-32767,min(32767,x*10000))) for x in p)+tuple(round(max(-32767,min(32767,x*32767))) for x in n)
  idx=self.map.get(q)
  if idx is None:
   idx=len(self.p)//3;self.map[q]=idx;self.p.extend(q[:3]);self.n.extend(q[3:])
  return idx
 def tri(self,verts,normal):
  self.i.extend(self.vert(p,n) for p,n in zip(verts,normal))
 def export(self):
  conv=lambda values,code:base64.b64encode(array(code,values).tobytes()).decode()
  return {'p':conv(self.p,'h'),'n':conv(self.n,'h'),'i':conv(self.i,'H' if len(self.p)//3<65536 else 'I'),'wide':len(self.p)//3>=65536,'triangles':len(self.i)//3}
for o in objs:
 key=classify(o)
 if o.name.startswith('Plane.011_'):continue # optional source display plane, no geometry needed
 szcount=len(o.data.polygons); target=budget[key]
 if szcount>target:
  bpy.context.view_layer.objects.active=o
  mod=o.modifiers.new('Mobile LOD simplify source topology','DECIMATE');mod.ratio=max(.009,target/szcount)
  try:bpy.ops.object.modifier_apply(modifier=mod.name)
  except Exception: o.modifiers.remove(mod)
 mesh=o.data; mesh.calc_loop_triangles(); world=o.matrix_world; normal_matrix=world.to_3x3().inverted().transposed()
 # Loop normals provide source's sculpted wheel and paint curvature.
 is_wheel=key in ('alloy','tire')
 for tri in mesh.loop_triangles:
  source_pts=[world@mesh.vertices[i].co for i in tri.vertices]
  if is_wheel:
   center=sum(source_pts,Vector())/3; front=center.y<cz; sign=1 if center.x>0 else -1
   wi=(2 if front else 0)+(1 if sign>0 else 0)
   center_y=cy_front if front else cy_rear
   # Wheel meshes are localized around the pivot and independently spin;
   # round tire diameter follows the existing .37m wheel simulation.
   def wp(v):return ((v.x-sign*cx)*sx*body_scale[0],(v.z-.663)*ybase,(center_y-v.y)*ybase)
   b=payload['wheels'][wi].setdefault(key,Batch())
   vs=[wp(v) for v in source_pts]
   scale=(sx*body_scale[0],ybase,ybase)
  else:
   b=payload['body'].setdefault(key,Batch())
   vs=[pos(v) for v in source_pts]
   scale=(sx,ybase,sz)
  ns=[]
  for i in tri.loops:
   n=normal_matrix@mesh.corner_normals[i].vector
   # World axis transform has determinant +1? X,Z,-Y is proper rotation.
   n=Vector((n.x/scale[0],n.z/scale[1],-n.y/scale[2])).normalized();ns.append(tuple(n))
  b.tri(vs,ns)
 print(o.name,szcount,'->',len(mesh.loop_triangles),key)
for b in payload['body'].values():print('body batch',len(b.p)//3,len(b.i)//3)
result={'body':{k:v.export() for k,v in payload['body'].items()},'wheels':[{k:v.export() for k,v in wheel.items()} for wheel in payload['wheels']],'wheelPivots':payload['wheelPivots']}
os.makedirs(os.path.dirname(out),exist_ok=True)
with open(out,'w') as fd:fd.write('// CC BY 4.0 lotus_overlord; baked by scripts/bake-audi.py\nexport default '+json.dumps(result,separators=(',',':'))+';\n')
print('TRIANGLES:',sum(x['triangles'] for x in result['body'].values())+sum(x['triangles'] for w in result['wheels'] for x in w.values()), 'bytes:',os.path.getsize(out))
