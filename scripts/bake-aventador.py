# Rebuild the attributed Arion Digital Aventador from its CC BY 4.0 GLB.
# Usage: python scripts/bake-aventador.py /path/to/lamborghini.glb
# See src/three-world/ASSET_CREDITS.md for exact source and adaptation.
import struct,json,base64,sys,numpy as np
from PIL import Image
from pathlib import Path
src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]/'src/three-world/assets'
b=src.read_bytes(); n=struct.unpack_from('<I',b,12)[0]; d=json.loads(b[20:20+n]); binary=b[20+n+8:]
def acc(i):
 a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]; width={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]; start=v.get('byteOffset',0)+a.get('byteOffset',0); size=np.dtype(dtype).itemsize; stride=v.get('byteStride',width*size)
 return np.ndarray(shape=(a['count'],width),dtype=dtype,buffer=binary,offset=start,strides=(stride,size)).copy()
def enc(a,dtype): return base64.b64encode(np.asarray(a,dtype=dtype).tobytes()).decode()
def xform(v):
 x,y,z=v.T.copy(); p=np.empty_like(v); scale=np.empty_like(v);
 scale[:,0]=.01072; p[:,0]=x*scale[:,0]
 # Match actual rolling stock, then provide realistic seated headroom in the upper third.
 scale[:,1]=np.where(y<70,.01025,.01335); p[:,1]=np.where(y<70,y*.01025,.7175+(y-70)*.01335)
 back,front=-146.734321594,128.172599792
 scale[:,2]=np.where(z<back,.77/(243.035430908+back),np.where(z>front,.77/(246.405212402-front),2.84/(front-back)))
 p[:,2]=np.where(z<back,-1.42+(z-back)*scale[:,2],np.where(z>front,1.42+(z-front)*scale[:,2],-1.42+(z-back)*scale[:,2]))
 return p,scale
meshes=[]
for i,m in enumerate(d['meshes']):
 p=m['primitives'][0]; a=p['attributes']; pos=acc(a['POSITION']); normal=acc(a['NORMAL']);uv=acc(a['TEXCOORD_0']); idx=acc(p['indices']).reshape(-1)
 if i<2:
  pos,s=xform(pos); normal/=s
  if i==0:
   # Remove only the source's separate right-hand-drive cockpit objects.
   # The existing interactive game cabin, wheel and animated driver remain.
   parent=list(range(len(pos)))
   def root(k):
    while parent[k]!=k:
     parent[k]=parent[parent[k]];k=parent[k]
    return k
   def union(j,k):parent[root(j)]=root(k)
   seen={}
   for j,pv in enumerate(np.round(pos*10000).astype(int)):
    key=tuple(pv)
    if key in seen:union(j,seen[key])
    else:seen[key]=j
   tris=idx.reshape(-1,3)
   for tri in tris:union(int(tri[0]),int(tri[1]));union(int(tri[0]),int(tri[2]))
   groups={}
   for j,tri in enumerate(tris):groups.setdefault(root(int(tri[0])),[]).append(j)
   retain=np.ones(len(tris),bool)
   for faces in groups.values():
    bounds=pos[tris[faces].ravel()];lo,hi=bounds.min(0),bounds.max(0)
    internal=lo[0]>-.89 and hi[0]<.89 and lo[2]>-.25 and hi[2]<1.30 and lo[1]<1.10
    if internal:retain[faces]=False
   idx=tris[retain].reshape(-1)
   print('Removed duplicate source cockpit triangles:',np.count_nonzero(~retain))
 else:
  min_,max_=pos.min(axis=0),pos.max(axis=0);center=(min_+max_)/2; r=(max_[1]-min_[1])/2
  # Pivot local geometry stays round, no body scaling distortion.
  s=np.array([.01072,.36/r,.36/r],np.float32);pos=(pos-center)*s;normal/=s
 normal/=np.linalg.norm(normal,axis=1)[:,None]
 # 16-bit position and normal quantization; maximum position round-off .05 mm.
 meshes.append(dict(name=m['name'],p=enc(np.round(pos*10000),'<i2'),n=enc(np.round(normal*32767),'<i2'),uv=enc(np.round(np.clip(uv,0,1)*65535),'<u2'),idx=enc(idx,'<u2')))
 print(m['name'],pos.min(axis=0),pos.max(axis=0),len(idx)//3)
(out/'aventador.geometry.js').write_text('// Adapted Lamborghini Aventador by Arion Digital (CC BY 4.0). See ASSET_CREDITS.md.\n// Quantized geometry from the author credited GLB; vehicle-local coordinates.\nexport default '+json.dumps(meshes,separators=(',',':'))+'\n')
# Recolour yellow painted atlas, preserving dark rubber, black trim, red taillights and white headlights.
for i,v in enumerate(d['images']):
 bv=d['bufferViews'][v['bufferView']];data=binary[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
 import io
 im=Image.open(io.BytesIO(data))
 if i==0:
  rgb=im.convert('RGB'); hsv=np.array(rgb.convert('HSV')); h,s,l=hsv[:,:,0],hsv[:,:,1],hsv[:,:,2]; mask=(h>20)&(h<50)&(s>100)&(l>60)
  # Gold/yellow paint to saturated bright Verde Mantis green with preserved highlights.
  h[mask]=np.round(90+(h[mask].astype(float)-29)*.18).clip(0,255).astype(np.uint8)
  s[mask]=(s[mask]*.93).astype(np.uint8); l[mask]=(l[mask]*.72).astype(np.uint8)
  Image.fromarray(hsv,'HSV').convert('RGB').save(out/'aventador-verde.jpg',quality=90,optimize=True)
  # Isolate original red taillight UV pixels, not disconnected lamp geometry.
  a=np.asarray(rgb,dtype=np.int16);yy,xx=np.ogrid[:a.shape[0],:a.shape[1]]
  red=(a[:,:,0]>a[:,:,1]*1.5)&(a[:,:,0]>a[:,:,2]*1.5)&(a[:,:,0]>55)&(yy>1500)&(yy<1660)&(xx>1060)&(xx<1480)
  emit=np.zeros(a.shape[:2],np.uint8);emit[red]=np.clip(a[:,:,0][red]*1.6,0,255).astype(np.uint8)
  Image.fromarray(emit,'L').convert('RGB').save(out/'aventador-brake.png',optimize=True)
 else:
  im.save(out/'aventador-metal-rough.png',optimize=True)
