"""Adapt RBG_illustrations' CC BY Gulfstream G600 GLB to body-space meshes.
blender -b -t 4 -P scripts/bake-jet.py -- source.glb output.js
Original: https://sketchfab.com/3d-models/gulfstream-g600-26939248896742e68d1042e4d7d3682c
Archive: https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-019/26939248896742e68d1042e4d7d3682c.glb
"""
import bpy,sys,base64,json
from array import array
source,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
keys={'mainbody':'body','window':'glass','tailWing':'tail','wing1':'wing','turbine1':'engines','turbine_connector1':'pylons'}
def encode(v,t):return base64.b64encode(array(t,v).tobytes()).decode()
result={}
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 mesh=o.data;mesh.calc_loop_triangles();world=o.matrix_world;normal_matrix=world.to_3x3().inverted().transposed()
 name=keys[mesh.materials[0].name]
 pos=[];norm=[];indices=[];seen={}
 for tri in mesh.loop_triangles:
  for i,loop in zip(tri.vertices,tri.loops):
   p=world@mesh.vertices[i].co
   n=(normal_matrix@mesh.corner_normals[loop].vector).normalized()
   k=tuple(round(v*1000) for v in (-p.x,p.z-1.20,p.y))+tuple(round(v*32767) for v in (-n.x,n.z,n.y))
   j=seen.get(k)
   if j is None:j=len(pos)//3;seen[k]=j;pos.extend(k[:3]);norm.extend(k[3:])
   indices.append(j)
 result[name]={'p':encode(pos,'h'),'n':encode(norm,'h'),'i':encode(indices,'H'),'triangles':len(indices)//3}
with open(out,'w') as f:f.write('// CC BY 4.0 RBG_illustrations; baked by scripts/bake-jet.py\nexport default '+json.dumps(result,separators=(',',':'))+';\n')
print('Triangles:',sum(d['triangles'] for d in result.values()))
