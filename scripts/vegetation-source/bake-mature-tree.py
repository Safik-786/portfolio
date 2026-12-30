"""Adapt CC0 Poly Haven Jacaranda tree geometry to mobile LODs and original
green/cherry-blossom/ornamental flower cards. Source acquisition documented in README.
Run with Python + numpy scipy pillow fast-simplification."""
import sys,json,struct,math,io,random,pathlib
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image,ImageDraw,ImageEnhance
import fast_simplification
src=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
j=json.loads((src/'jacaranda_tree_1k.gltf').read_text());binary=np.memmap(src/'jacaranda_tree.bin',dtype='u1',mode='r')
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 return np.ndarray((a['count'],{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]),dtype={5126:'<f4',5125:'<u4',5121:'u1',5123:'<u2'}[a['componentType']],buffer=binary,offset=v.get('byteOffset',0)+a.get('byteOffset',0))
trunk=acc(6);origin=np.median(trunk[trunk[:,1]<.5],axis=0)
def normalize(p):
 q=p.astype(np.float32,copy=True);flare=1+.58*np.maximum(0,1-q[:,1]/4.7)**1.25;q[:,0]=(q[:,0]-origin[0])*.82/19.32*flare;q[:,2]=(q[:,2]-origin[2])*.82/19.32*flare
 q[:,1]=np.interp(q[:,1],[-.147,.6,2.4,5.2,19.4],[0,.032,.265,.43,1]).astype(np.float32)
 return q
def simplify_mesh(part,target,voxel):
 pidx=part*6;p=np.asarray(acc(pidx),dtype=np.float32);uv=np.asarray(acc(pidx+2),dtype=np.float32);faces=np.asarray(acc(pidx+5),dtype=np.int32).reshape(-1,3)
 # Spatial clustering first removes the many microscopic twig polygons,
 # retaining whole continuous bark topology for the final quadric simplifier.
 if part==0:
  # Discard isolated lowest twig scraps beneath the lifted canopy; the
  # source's substantial trunk limbs already reach the crown.
  keep=np.min(p[faces,1],axis=1)>3.3;faces=faces[keep]
  keys=np.floor(p/voxel).astype(np.int32)
  _,first,inverse=np.unique(keys,axis=0,return_index=True,return_inverse=True)
  faces=inverse[faces];valid=(faces[:,0]!=faces[:,1])&(faces[:,1]!=faces[:,2])&(faces[:,2]!=faces[:,0]);faces=faces[valid];p=p[first];uv=uv[first]
  _,fi=np.unique(np.sort(faces,axis=1),axis=0,return_index=True);faces=faces[np.sort(fi)]
 print('simplifying',part,len(faces),'->',target,flush=True)
 if len(faces)>target:
  v,f=fast_simplification.simplify(p.astype(np.float64),faces.astype(np.int32),target_count=target,agg=7.0)
  idx=cKDTree(p).query(v,k=1)[1];uv=uv[idx]
 else:v,f=p,faces
 v=normalize(v)
 f=np.asarray(f,dtype=np.uint32)
 if part==0:
  # Remove tiny detached twig fragments created by collapsing a scanned
  # branching network, especially below the leaf crown.
  edges=f[:,[0,1,1,2,2,0]].reshape(-1,2)
  _,labels=connected_components(coo_matrix((np.ones(len(edges)),(edges[:,0],edges[:,1])),shape=(len(v),len(v))),directed=False)
  label=labels[f[:,0]];counts=np.bincount(label,minlength=labels.max()+1)
  keep=(counts[label]>=8)&((v[f,1].mean(1)>.53)|(counts[label]>=24));f=f[keep]
 elif part==1:
  # Original irregular buttress sleeve blends the source's low split stems
  # into a fuller mature trunk while retaining its natural root flare.
  sides=20 if target>2000 else 12
  rings=[(0.006,.089,.086,0),(.025,.076,.070,.002),(.065,.063,.051,.008),(.115,.061,.047,.016),(.175,.053,.042,.020),(.226,.046,.038,.024),(.274,.025,.025,.029)]
  extra=[]
  for y,rx,rz,cx in rings:
   for i in range(sides+1):
    a=i*math.tau/sides;flute=1+.10*math.sin(5*a+.3*y)+.05*math.sin(9*a)
    extra.append((cx+rx*math.cos(a)*flute,y,-.009+rz*math.sin(a)*flute))
  extra=np.array(extra,np.float32);off=len(v);extraUV=np.array([[.235+.132*i/sides,.745-.235*y/.274] for y,rx,rz,cx in rings for i in range(sides+1)],np.float32)
  faces=[]
  for k in range(len(rings)-1):
   for i in range(sides):
    a=off+k*(sides+1)+i;b=a+sides+1;faces.extend([(a,b,a+1),(a+1,b,b+1)])
  v=np.vstack([v,extra]);uv=np.vstack([uv,extraUV]);f=np.vstack([f,np.array(faces,np.uint32)])
 cross=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
 n=np.zeros_like(v)
 for k in range(3):np.add.at(n,f[:,k],cross)
 n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8)
 return v,n,uv.astype(np.float32),f
# Original foliage atlas, each card is a textured branch spray made with
# individually shaped leaves and veins; flowers are hand-designed petals.
def atlas(kind):
 W=768;r=random.Random(803);im=Image.new('RGBA',(W,W));d=ImageDraw.Draw(im,'RGBA')
 # Branch sprays grow outward from a hidden woody central stem.
 for j in range(13):
  a=j*math.tau/13+r.uniform(-.16,.16);length=r.uniform(.27,.43)*W
  stem=np.array([W*.5,W*.53]);end=stem+np.array([math.cos(a),math.sin(a)])*length
  d.line([tuple(stem),tuple(end)],fill=(110,98,58,175),width=2)
  for k in range(14):
   t=(k+1)/15;pt=stem+(end-stem)*t
   for side in [-1,1]:
    a2=a+side*r.uniform(.62,1.32);length2=r.uniform(13,37)*(1.04-.29*t)
    center=pt+np.array([math.cos(a2),math.sin(a2)])*length2*.8+np.array([r.uniform(-13,13),r.uniform(-13,13)])
    if kind=='pink' or kind=='ornamental' and ((j%4==0 and (k>4 or r.random()<.25)) or k>12 and j%3==0):
     # Five petal flower with natural pale-to-deep pink variation.
     fr=r.uniform(9,16)
     for ii in range(5):
      th=ii*math.tau/5+a;pp=center+np.array([math.cos(th),math.sin(th)])*fr*.63
      rgb=(r.randint(222,255),r.randint(119,187),r.randint(161,212)) if kind=='ornamental' else (r.randint(235,255),r.randint(136,205),r.randint(185,235))
      d.ellipse([pp[0]-fr*.57,pp[1]-fr*.57,pp[0]+fr*.57,pp[1]+fr*.57],fill=(*rgb,255))
      d.ellipse([pp[0]-fr*.26,pp[1]-fr*.26,pp[0]+fr*.26,pp[1]+fr*.26],fill=(255,210,229,255))
     d.ellipse([center[0]-2.5,center[1]-2.5,center[0]+2.5,center[1]+2.5],fill=(205,132,69,255))
    else:
     u=np.array([math.cos(a2),math.sin(a2)]);v=np.array([-u[1],u[0]]);L=length2;B=L*r.uniform(.25,.4)
     points=[center-u*L*.58,center-u*L*.27+v*B*.58,center+u*L*.18+v*B*.66,center+u*L*.63,center+u*L*.16-v*B*.75,center-u*L*.28-v*B*.60]
     color=(r.randint(41,92),r.randint(99,173),r.randint(25,69),255)
     d.polygon([tuple(p) for p in points],fill=color)
     d.polygon([tuple(p) for p in points[:4]],fill=(min(255,color[0]+18),min(255,color[1]+22),color[2]+10,255))
     d.line([tuple(points[0]),tuple(points[3])],fill=(124,165,64,190),width=1)
 im=im.resize((512,512),Image.Resampling.LANCZOS)
 buf=io.BytesIO();im.save(buf,'PNG',optimize=True);return buf.getvalue()
def bark_texture(which,normal=False):
 p=src/'textures'/f'jacaranda_tree_{which}_{"nor_gl" if normal else "diff"}_1k.jpg'
 im=Image.open(p).convert('RGB');im=im if normal else ImageEnhance.Brightness(im).enhance(1.14);im.thumbnail((512,512),Image.Resampling.LANCZOS)
 buf=io.BytesIO();im.save(buf,'JPEG',quality=82,optimize=True);return buf.getvalue()
def foliage(voxel,seed):
 p=np.asarray(acc(12)[::5]);p=p[p[:,1]>5.2]
 cells=np.floor(p/voxel).astype(np.int32);_,inverse,counts=np.unique(cells,axis=0,return_inverse=True,return_counts=True)
 means=np.zeros((len(counts),3),np.float64);np.add.at(means,inverse,p);means/=counts[:,None]
 rng=np.random.default_rng(seed);v=[];norm=[];uv=[];idx=[]
 for c,n in zip(means,counts):
  if n<9:continue
  # Two softly tilted sprays in the denser regions, one elsewhere, using
  # cloud positions of the licensed tree as the canopy distribution.
  for k in range(1+(n>65 and voxel<1.3)):
   center=c+rng.uniform(-.16,.16,3)*voxel
   theta=rng.uniform(0,math.tau);tilt=rng.uniform(-.64,.64)
   u=np.array([math.cos(theta),0,math.sin(theta)]);w=np.array([-math.sin(theta)*math.sin(tilt),math.cos(tilt),math.cos(theta)*math.sin(tilt)])
   length=voxel*rng.uniform(1.35,1.95)
   # Broad foliage sprays overlap without a single spherical canopy.
   size=length*.77;corners=[center-u*size-w*size,center+u*size-w*size,center+u*size+w*size,center-u*size+w*size]
   g=np.cross(u,w);g/=np.linalg.norm(g)
   # Smooth upward-outward normals prevent harsh billboard lighting.
   outward=center-np.array([origin[0],10.8,origin[2]]);outward/=np.linalg.norm(outward)+1e-5
   nrm=outward+np.array([0,.7,0]);nrm/=np.linalg.norm(nrm)
   i=len(v);v.extend(corners);norm.extend([nrm]*4);uv.extend([(0,1),(1,1),(1,0),(0,0)]);idx.extend([(i,i+1,i+2),(i,i+2,i+3)])
 return normalize(np.array(v)),np.array(norm,np.float32),np.array(uv,np.float32),np.array(idx,np.uint32)
# Standard GLB with normalized root origin and explicit near/far mesh names.
data=bytearray();views=[];access=[];images=[];textures=[];materials=[];meshes=[];nodes=[]
def chunk(buf,target=None):
 while len(data)%4:data.append(0)
 v={'buffer':0,'byteOffset':len(data),'byteLength':len(buf)}
 if target:v['target']=target
 views.append(v);data.extend(buf);return len(views)-1
def accessor(a,kind,target):
 a=np.ascontiguousarray(a);n=a.shape[0];v=chunk(a.tobytes(),target)
 item={'bufferView':v,'componentType':5126 if a.dtype==np.float32 else 5125,'count':a.size if kind=='SCALAR' else n,'type':kind}
 if kind=='VEC3' and target==34962:item.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 access.append(item);return len(access)-1
def image(buf,mime):
 images.append({'bufferView':chunk(buf),'mimeType':mime});textures.append({'source':len(images)-1});return len(textures)-1
for name in ['trunk','branches']:
 t=image(bark_texture(name),'image/jpeg');m={'name':name,'pbrMetallicRoughness':{'baseColorTexture':{'index':t},'roughnessFactor':.94,'metallicFactor':0}}
 if name=='trunk':m['normalTexture']={'index':image(bark_texture(name,True),'image/jpeg'),'scale':.65}
 materials.append(m)
tex=image(atlas('green'),'image/png');materials.append({'name':'foliage','pbrMetallicRoughness':{'baseColorTexture':{'index':tex},'roughnessFactor':.82,'metallicFactor':0},'alphaMode':'MASK','alphaCutoff':.38,'doubleSided':True,'emissiveFactor':[.36,.36,.36],'emissiveTexture':{'index':tex}})
for name in ['pink','ornamental']:(out/f'mature-tree-{name}.png').write_bytes(atlas(name))
def mesh(name,mat,parts):
 p,n,uv,f=parts;p=p.astype(np.float32);n=n.astype(np.float32)
 mi=len(meshes);meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':accessor(p,'VEC3',34962),'NORMAL':accessor(n,'VEC3',34962),'TEXCOORD_0':accessor(uv,'VEC2',34962)},'indices':accessor(f.reshape(-1).astype(np.uint32),'SCALAR',34963),'material':mat}]})
 nodes.append({'name':name,'mesh':mi});print(name,len(f),'triangles',flush=True)
mesh('trunk_near',0,simplify_mesh(1,2500,.1))
mesh('branches_near',1,simplify_mesh(0,2600,.22))
mesh('canopy_near',2,foliage(1.2,102))
mesh('trunk_far',0,simplify_mesh(1,650,.1))
mesh('branches_far',1,simplify_mesh(0,550,.35))
mesh('canopy_far',2,foliage(2.0,102))
g={'asset':{'version':'2.0','generator':'Odisha Unbound mature tree adaptation','copyright':'Rico Cilliers / Poly Haven (CC0 source geometry/textures); original foliage cards by Odisha Unbound'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'images':images,'textures':textures,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
s=json.dumps(g,separators=(',',':')).encode();s+=b' ' *((4-len(s)%4)%4);data+=b'\0'*((4-len(data)%4)%4)
(out/'mature-broadleaf.glb').write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(data))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(data),b'BIN\0')+data)
