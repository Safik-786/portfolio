"""Bake CC-BY licensed motorcycle mechanical details to game units (meters).
Download URLs and authors: scripts/vehicle-source/MOTORCYCLES.md.
blender -b -t 4 -P scripts/bake-motorcycles.py -- sport.glb classic.glb output.js
"""
import bpy, sys,json,base64, math 
from array import array
from mathutils import Vector
import numpy as np
sport,classic,out=sys.argv[-3:]
def import_scene(f):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
 return [o for o in bpy.context.scene.objects if o.type=='MESH']
class Batch:
 def __init__(self):self.p=[];self.n=[];self.i=[];self.map={}
 def vert(self,p,n):
  q=tuple(round(max(-32767,min(32767,x*10000))) for x in p)+tuple(round(max(-32767,min(32767,x*32767))) for x in n)
  if q not in self.map:self.map[q]=len(self.p)//3;self.p.extend(q[:3]);self.n.extend(q[3:])
  return self.map[q]
 def tri(self,vs,ns):self.i.extend(self.vert(v,n) for v,n in zip(vs,ns))
 def export(self):
  conv=lambda vals,code:base64.b64encode(array(code,vals).tobytes()).decode()
  return dict(p=conv(self.p,'h'),n=conv(self.n,'h'),i=conv(self.i,'H' if len(self.p)//3<65536 else 'I'),wide=len(self.p)//3>=65536,triangles=len(self.i)//3)
result={}
def bake(o,batch,pos,normal,budget,accept=lambda _:True):
 if len(o.data.polygons)>budget:
  bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Mobile geometry','DECIMATE');mod.ratio=max(.009,budget/len(o.data.polygons))
  try:bpy.ops.object.modifier_apply(modifier=mod.name)
  except Exception:o.modifiers.remove(mod)
 m=o.data;m.calc_loop_triangles();N=o.matrix_world.to_3x3().inverted().transposed()
 for tri in m.loop_triangles:
  vs=[pos(o.matrix_world@m.vertices[i].co) for i in tri.vertices]
  if not accept(vs):continue
  ns=[normal(N@m.corner_normals[i].vector) for i in tri.loops];batch.tri(vs,ns)
objects=import_scene(sport)
front={'Object_27':'tire','Object_12':'alloy','Object_14':'alloy','Object_16':'disc','Object_17':'disc','Object_19':'disc','Object_20':'disc'}
rear={'Object_31':'tire','Object_43':'alloy','Object_44':'alloy'}
for key,objects_map,cy,cz in [('front',front,-116.6535,-37.1215),('rear',rear,114.168,-37.3895)]:
 batches={}
 for o in objects:
  if o.name not in objects_map:continue
  t=objects_map[o.name];b=batches.setdefault(t,Batch());cx=-12.883 if key=='front' else -13.306
  bake(o,b,lambda v:((v.x-cx)*.00635,(v.z-cz)*.00635,(cy-v.y)*.00635),lambda n:tuple(Vector((n.x,n.z,-n.y)).normalized()),2000 if t=='alloy' else 1600 if t=='tire' else 350)
 result[key]={k:v.export() for k,v in batches.items()}
# Original sport mechanical housing and swing arm. Only select actual central
# or aft lower components; tall concept-bike body panels are replaced by new
# custom model-specific coachwork.
batches={}
for o in objects:
 if o.name not in ['Object_37','Object_38','Object_39','Object_40']:continue
 m=batches.setdefault('engine',Batch())
 bake(o,m,lambda v:((v.x+13.25)*.00635,(v.z+89.75)*.00635,(-1.24-v.y)*.00635),lambda n:tuple(Vector((n.x,n.z,-n.y)).normalized()),2300,lambda vs:all(.17<v[1]<.64 and -.73<v[2]<.48 for v in vs))
result['sportMechanical']={k:v.export() for k,v in batches.items()}
objects=import_scene(classic)
rear_tire=next(o for o in objects if o.name.startswith('polySurface928'))
v=np.asarray([tuple(rear_tire.matrix_world@p.co) for p in rear_tire.data.vertices])
center=v.mean(0);_,vec=np.linalg.eigh(np.cov(v.T));side=vec[:,0]
if side[0]<0:side=-side
forward=np.array([0.,1.,0.]);forward-=side*forward.dot(side);forward/=np.linalg.norm(forward);up=np.cross(side,forward);up/=np.linalg.norm(up)
if up[2]<0:up=-up
# Front of the source motorcycle is +Y. Use the upright rear axle's exact
# center; vehicle local forward is +Z, up +Y.
scale=.91
def pos(v):v=np.array(v)-center;return (float(-v.dot(side)*scale),float(v.dot(up)*scale+.335),float(v.dot(forward)*scale-.72))
def normal(v):v=np.array(v);p=Vector((float(-v.dot(side)),float(v.dot(up)),float(v.dot(forward))));return tuple(p.normalized())
# Real single-cylinder block, machined cooling fins, frame, shock bodies and
# low exhaust silhouette, excluding the donor badge, body and front assembly.
bs={}
for o in objects:
 if 'polySurface763' in o.name:continue
 pts=[pos(o.matrix_world@Vector(p)) for p in o.bound_box]
 mn=[min(p[i] for p in pts) for i in range(3)];mx=[max(p[i] for p in pts) for i in range(3)]
 if mn[2]<-.95 or mx[2]>.58 or mn[1]<.12 or mx[1]>.83:continue
 if not (mn[2]>.0 or mx[2]<.55):continue
 if not (mn[1]>.34 and -.42<mn[2]<.4):continue
 key='classicEngine'
 b=bs.setdefault(key,Batch())
 bake(o,b,pos,normal,900,lambda vs:all(.12<v[1]<.83 and -.96<v[2]<.56 for v in vs))
result.update({k:v.export() for k,v in bs.items()})
with open(out,'w') as f:f.write('// See scripts/vehicle-source/MOTORCYCLES.md for licensed sources and adaptations.\nexport default '+json.dumps(result,separators=(',',':'))+';\n')
print('Tri counts',[(k,(sum(vv['triangles'] for vv in v.values()) if 'triangles' not in v else v['triangles'])) for k,v in result.items()])
