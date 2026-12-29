"""Adapt the CC BY 4.0 BMW M4 Competition M Package into an open convertible.
Run via Blender: blender -b --python scripts/bake-bmw-convertible.py -- SOURCE.glb
Original source is credited in ASSET_CREDITS.md; do not substitute a different source.
"""
import bpy,bmesh,math,sys,base64,json,struct,hashlib
from array import array
from pathlib import Path
from mathutils import Matrix,Vector
SOURCE_SHA='913ac951ba2645777c91393b86aed2def2433a807e57e626b203908aa474b8fb'
source=Path(sys.argv[sys.argv.index('--')+1])
assert hashlib.sha256(source.read_bytes()).hexdigest()==SOURCE_SHA, 'Unexpected source asset; verify attribution separately'
out=Path(__file__).resolve().parents[1]/'src/three-world/assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
objects=[o for o in bpy.data.objects if o.type=='MESH']
for o in objects:
 M=o.matrix_world.copy();o.parent=None;o.matrix_world=Matrix.Identity(4);o.data.transform(M)
# Physical dimensions: 4.75 m bumper-to-bumper, 2.08 m across mirrors, 2.83 m wheelbase.
S=.24; SX=1.065; SZ=1.07; XC=-.674; YC=.2083
def world(p):return Vector(((p.x-XC)*S,p.z*S,-(p.y-YC)*S))
def body(p):
 w=world(p); return (w.x/SX,w.y,w.z/SZ)
def norm(v):
 n=Vector((v.x*SX,v.z,-v.y*SZ)).normalized();return tuple(n)
# One winding-preserving surgical trim. The original windshield remains;
# the side/rear panes, roof, headliner, antenna and C-pillar skin are removed.
def belt(y):
 if y<2.7:return 4.12+max(0,y)*.045
 return min(4.54,4.24+(y-2.7)*.06)
def roof(p):
 return -.34<p.y<8.20 and p.z>belt(p.y)
def front_glass(p):
 return p.y<=-.47 and abs(p.x-XC)<(3.1-max(0,p.y+2.35)*.27)
def seat(p):
 return (-3.36<p.x<-1.13 or -.18<p.x<1.99) and .3<p.y<5.83 and p.z<5.24
def steer_part(p):
 return .06<p.x<1.74 and -1.22<p.y<-.38 and 3.01<p.z<4.52
# Body material code; original source artwork only on selected UV atlases.
materials={
 4:'dark',5:'grille',6:'paint',7:'paint',8:'leather',9:'radiator',
 10:'interior',11:'dark',12:'dark',13:'headglass',14:'logo',15:'dash',16:'chrome',
 17:'tail',18:'leather',19:'leather',20:'lights',21:'engine',22:'grille',
 23:'carbon',24:'trim',25:'glass',26:'logo',27:'led',28:'paint',29:'chrome',30:'grille',
 32:'caliper',33:'rim',34:'tire'}
# Mesh position keys deduplicate original split triangles; UV and source normals
# retained. Geometry is quantized to 0.1 mm, normals 1/127 and UV 1/8192.
class Buffer:
 def __init__(self):
  self.p=array('h');self.n=array('b');self.uv=array('h');self.idx=[];self.keys={}
 def vert(self,p,n,uv):
  pp=tuple(max(-32767,min(32767,round(x*10000))) for x in p)
  nn=tuple(max(-127,min(127,round(x*127))) for x in n)
  tt=tuple(max(-32767,min(32767,round(x*8192))) for x in uv)
  key=pp+nn+tt
  if key not in self.keys:
   self.keys[key]=len(self.p)//3;self.p.extend(pp);self.n.extend(nn);self.uv.extend(tt)
  self.idx.append(self.keys[key])
 def out(self):
  def enc(a):return base64.b64encode(a.tobytes()).decode()
  wide=len(self.p)//3>65535
  return dict(p=enc(self.p),n=enc(self.n),uv=enc(self.uv),i=enc(array('I' if wide else 'H',self.idx)),wide=wide,triangles=len(self.idx)//3)
from collections import defaultdict
buffers=defaultdict(Buffer)
wheelCenters={}
for side in [-1,1]:
 for front in [-1,1]:
  # Exact source wheel centres measured at original tyre geometry.
  x=XC+side*(3.291 if front>0 else 3.377)
  y=-5.688 if front>0 else 6.105
  z=1.570 if front>0 else 1.536
  wheelCenters[(side,front)]=world(Vector((x,y,z)))
for o in objects:
 n=int(o.name.split('_')[-1]);mesh=o.data
 bad=set()
 # Cull whole faces above the coupe beltline and remove jagged floating scraps.
 for f in mesh.polygons:
  coords=[mesh.vertices[i].co for i in f.vertices];c=sum(coords,Vector())/len(coords)
  remove=False
  if n in (32,33,34):pass
  elif n==25:remove=not front_glass(c)
  elif n in (4,6,7,11,12,22,23,24,28):remove=roof(c)
  else:remove=roof(c) and not(n in (8,10,14,18,19) and seat(c))
  if n not in (32,33,34,25,8,10,14,18,19):
   # remove rear upper-body/roof crumbs; source deck cover starts at y 5.7.
   if any(5.68<p.y<8.58 and p.z>4.63 for p in coords):remove=True
   if n in (4,23) and c.y>8.62 and c.z>4.41:remove=True
   if c.y>8.35 and c.z>4.36 and abs(c.x-XC)>2.42:remove=True
   if 5.67<c.y<8.25 and c.z>4.49 and n not in (6,7,28):remove=True
  if n in (4,6,7,23,24,29) and c.y>9.82 and abs(c.x-XC)<1.10 and c.z<1.68:remove=True
  if n in (4,6,7,11,12,22,23,24,28) and c.y>7.95 and c.z>4.5 and abs(c.x-XC)>2.35:remove=True
  if remove:bad.add(f.index)
 # Weld the source's repeated triangle corners, then preserve the main
 # silhouette and narrow lamp/grille features at a smaller web-game budget.
 ratios={4:.44,5:.62,6:.67,7:.62,8:.44,9:1,10:.43,11:.43,12:.43,13:.65,14:.67,15:1,16:1,17:.8,18:.65,19:.55,20:.52,21:.28,22:.48,23:.55,24:.47,25:.88,26:.70,27:.62,28:.65,29:.75,30:.6,32:.53,33:.44,34:.70}
 if n not in (6,7,28,25):
  bm=bmesh.new();bm.from_mesh(mesh)
  if bad:bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index in bad],context='FACES')
  bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00012)
  bm.to_mesh(mesh);bm.free()
  for f in mesh.polygons:f.use_smooth=True
  mesh.update();bad=set()
  if len(mesh.polygons)>250:
   bpy.context.view_layer.objects.active=o
   mod=o.modifiers.new('Web game detail budget','DECIMATE');mod.ratio=ratios[n]
   bpy.ops.object.modifier_apply(modifier=mod.name);mesh=o.data
 mesh.calc_loop_triangles()
 uv_layer=mesh.uv_layers.active.data if mesh.uv_layers.active else None
 for t in mesh.loop_triangles:
  if t.polygon_index in bad:continue
  coords=[mesh.vertices[i].co for i in t.vertices];c=sum(coords,Vector())/3
  section='body';center=None
  if n in (32,33,34):
   side=1 if c.x>XC else -1;front=1 if c.y<YC else -1
   if n==32:section=f'brake_{side}_{front}'
   else:section=f'wheel_{side}_{front}'
   center=wheelCenters[(side,front)]
  elif n in (10,11,14,19) and steer_part(c):section='steering'
  code=materials[n];buf=buffers[(section,code)]
  for vi,li in zip(t.vertices,t.loops):
   p=mesh.vertices[vi].co
   if center is not None:
    q=world(p)-center;pout=tuple(q);nor=Vector((mesh.corner_normals[li].vector.x,mesh.corner_normals[li].vector.z,-mesh.corner_normals[li].vector.y)).normalized()
   else:pout=body(p);nor=norm(mesh.corner_normals[li].vector)
   uv=uv_layer[li].uv if uv_layer else (0,0)
   # Blender UV origin is bottom-left; preserve original source glTF texture convention
   # by using flipY=true on the extracted source maps.
   buf.vert(pout,nor,uv)
# Explicit open roof tonneau / folding-roof deck. This is our original
# reconstructed surface, connected to the source trunk and quarter panels.
rows=[(5.64,2.50,4.44),(5.92,2.63,4.54),(6.28,2.78,4.62),(6.78,2.82,4.64),(7.40,2.80,4.60),(7.95,2.73,4.49),(8.32,2.64,4.44)]
grid=[];N=26
for y,w,z in rows:
 grid.append([Vector((XC+(k*2/N-1)*w,y,z+.06*(1-(k*2/N-1)**2))) for k in range(N+1)])
buf=buffers[('body','paint')]
for j in range(len(rows)-1):
 for i in range(N):
  pts=[grid[j][i],grid[j][i+1],grid[j+1][i],grid[j+1][i+1]]
  for ia,ib,ic in [(0,1,2),(2,1,3)]:
   a,b,c=[pts[k] for k in (ia,ib,ic)];n=(b-a).cross(c-a).normalized()
   for p in (a,b,c):buf.vert(body(p),norm(n),(0,0))
# UV geometry is deterministic with no runtime asset parser or network dependence.
data={};tri=0
for (section,code),buf in buffers.items():
 if not buf.idx:continue
 d=buf.out();tri+=d['triangles'];data.setdefault(section,[]).append(dict(material=code,**d))
data['wheelCenters']={f'{s}_{f}':[round(v,6) for v in c] for (s,f),c in wheelCenters.items()}
data['steeringCenter']=[.349,.902,.227]
(out/'bmwConvertibleMeshData.js').write_text('// Generated from CC BY 4.0 SRT Perfomance model by scripts/bake-bmw-convertible.py.\nexport default '+json.dumps(data,separators=(',',':'))+'\n')
# Original source atlases, reduced to 512px for web; no real-world logo
# reconstruction from screenshots. Convert images with Blender image scale.
raw=source.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);bin_data=raw[20+n+8:]
for name,idx in [('grille',0),('interior',1),('logo',2),('dash',3),('lights',5),('trim',7),('led',8),('rim',10),('tire',11)]:
 image=g['images'][idx];view=g['bufferViews'][image['bufferView']];file=out/f'bmw-{name}.png'
 file.write_bytes(bin_data[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']])
 img=bpy.data.images.load(str(file))
 mw,mh=img.size;scale=min(1,512/max(mw,mh))
 if scale<1:
  img.scale(max(1,round(mw*scale)),max(1,round(mh*scale)))
  img.filepath_raw=str(file);img.file_format='PNG';img.save()
 bpy.data.images.remove(img)
print(f'Baked {tri:,} source triangles into {sum(len(x) for x in data.values() if isinstance(x,list))} mesh sections.')
