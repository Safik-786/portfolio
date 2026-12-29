"""Sculpt the existing CC0-derived avatar without replacing its rig or clips.

Usage: python crown-and-lean-portrait.py packed.glb decoded-copy.glb revised.glb
Only edited base attributes and new crown underlayer are appended to the packed
asset. Existing animation, morph deltas, joint weights, textures remain intact.
"""
import copy,io,json,struct,sys
from PIL import Image
import numpy as np
from scipy.spatial.transform import Rotation
def load(path):
 with open(path,'rb') as f:
  magic,version,_=struct.unpack('<4sII',f.read(12));n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));return j,f.read(n)
j,packed=load(sys.argv[1]);decoded,data=load(sys.argv[2]);buf=bytearray(packed)
types={5126:'<f4',5125:'<u4',5123:'<u2',5122:'<i2',5121:'u1',5120:'i1'};dims={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(i):
 a=decoded['accessors'][i];v=decoded['bufferViews'][a['bufferView']];dt=np.dtype(types[a['componentType']]);d=dims[a['type']]
 return np.ndarray((a['count'],d),dtype=dt,buffer=data,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*d),dt.itemsize)).copy()
def append(a,kind,component,normalized=False,target=34962,bounds=False):
 a=np.ascontiguousarray(a,dtype=types[component]);d=dims[kind];a=a.reshape(-1,d);n=len(a)
 pad=(-a.dtype.itemsize*d)%4 if target==34962 else 0
 arr=a if pad==0 else np.pad(a,((0,0),(0,pad//a.dtype.itemsize)))
 buf.extend(b'\0'*((-len(buf))%4))
 view={'buffer':0,'byteOffset':len(buf),'byteLength':arr.nbytes,'target':target}
 if pad:view['byteStride']=a.dtype.itemsize*d+pad
 v=len(j['bufferViews']);j['bufferViews'].append(view);buf.extend(arr.tobytes())
 entry={'bufferView':v,'componentType':component,'count':n,'type':kind}
 if normalized:entry['normalized']=True
 if bounds:entry.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 i=len(j['accessors']);j['accessors'].append(entry);return i
s=j['nodes'][0]['scale'][0];t=np.array(j['nodes'][0]['translation']);prims=j['meshes'][0]['primitives']
def world(p):return read(p['attributes']['POSITION']).astype(float)*s+t
def pack_pos(P):
 q=np.rint((P-t)/s)
 if q.min()<0 or q.max()>65535:return append((P-t)/s,'VEC3',5126,bounds=True)
 return append(q,'VEC3',5123,bounds=True)
def g(v,m,w):return np.exp(-((v-m)/w)**2)
def smooth(v,a,b):
 v=np.clip((v-a)/(b-a),0,1);return v*v*(3-2*v)
# The lower cheek is leaner and the angular jaw and chin are naturally defined.
# Keep edits around eyes and nose smooth, so eyelids/lips retain their topology.
def face(P):
 Q=P.copy();x,y,z=P.T;ax=np.abs(x)
 front=smooth(z,.032,.118);on=smooth(y,1.555,1.590)*(1-smooth(y,1.708,1.752))
 jaw=g(y,1.615,.035)*front;cheek=g(y,1.642,.024)*front
 Q[:,0]=x*(1-on*(.108*jaw+.075*cheek))
 Q[:,2]+=on*(.0025*g(ax,.054,.026)*g(y,1.675,.017)*front-.0060*g(ax,.052,.023)*g(y,1.641,.021)*front)
 Q[:,2]+=on*.0044*g(ax,0,.027)*g(y,1.604,.016)*front
 # Keep a defined bridge and natural mouth instead of a round baby face.
 Q[:,0]-=x*.045*g(ax,0,.028)*g(y,1.651,.025)*front
 Q[:,2]+=on*.0018*g(ax,0,.024)*g(y,1.666,.018)*front
 Q[:,2]+=on*.0026*g(ax,0,.032)*g(y,1.627,.010)*front
 Q[:,1]-=.0018*g(ax,0,.035)*g(y,1.598,.020)*front
 Q[:,2]+=on*.0018*g(ax,.028,.022)*g(y,1.693,.008)*front
 return Q
# Joint-space radial sleeve shaping and chest flattening, not changed bone or
# animation positions. The shoulder and hand positions remain bind-compatible.
world_nodes={}
def calc(i,mat):
 n=j['nodes'][i];local=np.eye(4);local[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));local[:3,3]=n.get('translation',[0,0,0]);m=mat@local;world_nodes[i]=m
 for c in n.get('children',[]):calc(c,m)
for i in j['scenes'][0]['nodes']:calc(i,np.eye(4))
joint_names=[j['nodes'][i].get('name','') for i in j['skins'][0]['joints']]
def bone(name):return world_nodes[j['skins'][0]['joints'][joint_names.index(name)]][:3,3]
def body(P,J,W):
 Q=P.copy();x,y,z=P.T
 torso=smooth(y,1.03,1.12)*(1-smooth(y,1.46,1.53))
 left=np.zeros(len(P))
 for side in ['Left','Right']:
  arm_indices=[joint_names.index(side+n) for n in ['Shoulder','Arm','ForeArm','Hand']]
  armw=np.sum(W*np.isin(J,arm_indices[:3]),axis=1)
  if side=='Left':left=armw
  else:right=armw
 bodyw=(1-np.clip(left+right,0,1))*(1-smooth(np.abs(x),.18,.29))
 chest=torso*(.09+.035*g(y,1.37,.13))*bodyw
 Q[:,0]-=x*chest
 Q[:,2]-=(z-.012)*torso*(.11+.055*g(y,1.37,.12))*bodyw
 for side,armw in [('Left',left),('Right',right)]:
  a,b,c=bone(side+'Arm'),bone(side+'ForeArm'),bone(side+'Hand')
  def projection(A,B):
   d=B-A;u=np.clip(((P-A)@d)/np.dot(d,d),0,1);proj=A+u[:,None]*d
   return proj,u,np.sum((P-proj)**2,axis=1)
  ab,u,da=projection(a,b);bc,v,db=projection(b,c);upper=da<=db;proj=np.where(upper[:,None],ab,bc)
  shrink=np.where(upper,.17,.13)*(1-np.where(upper,0,smooth(v,.72,1)))
  radial=(P-proj)*((armw*shrink)[:,None])
  # A little less deltoid bulk, while the bone pivot remains unchanged.
  shoulder=.009*g(y,1.43,.085)*armw
  Q-=radial;Q[:,0]-=np.sign(x)*shoulder
 # Reduce thigh bulk and hip depth, maintaining pelvis, knee and foot pivots.
 for side in ['Left','Right']:
  leg_ids=[joint_names.index(side+n) for n in ['UpLeg','Leg']]
  legw=np.sum(W*np.isin(J,leg_ids),axis=1)
  a,b,c=bone(side+'UpLeg'),bone(side+'Leg'),bone(side+'Foot')
  def closest(A,B):
   d=B-A;u=np.clip(((P-A)@d)/np.dot(d,d),0,1);q=A+u[:,None]*d
   return q,u,np.sum((P-q)**2,axis=1)
  ab,u,da=closest(a,b);bc,v,db=closest(b,c);upper=da<=db;proj=np.where(upper[:,None],ab,bc)
  amount=np.where(upper,.205,.13)*(1-np.where(upper,0,smooth(v,.76,1.0)))
  amount*=1-smooth(y,.88,1.05)
  Q-=(P-proj)*(legw*amount)[:,None]
 hip=g(y,1.005,.087)*(1-smooth(y,1.08,1.14))*(1-smooth(np.abs(x),.17,.29))
 Q[:,0]-=x*.055*hip
 Q[:,2]-=(z-.01)*.065*hip
 return Q
def hair_shape(P):
 Q=P.copy();x,y,z=P.T
 up=smooth(y,1.71,1.790);fr=smooth(z,.105,.155)*(1-smooth(y,1.70,1.751))
 Q[:,1]+= .014*up+.021*fr
 Q[:,0]+= x*.015*up-x*.075*smooth(np.abs(x),.055,.095)*smooth(z,.07,.145)
 Q[:,2]+= (z-.05)*.055*up - .003*fr
 return Q
def normal_transform(P,N,func):
 eps=.0002;ds=[]
 for k in range(3):
  d=np.zeros(3);d[k]=eps;ds.append((func(P+d)-func(P-d))/(2*eps))
 A=np.stack(ds,axis=2)
 try:B=np.linalg.inv(A).transpose(0,2,1);v=np.einsum('nij,nj->ni',B,N)
 except np.linalg.LinAlgError:v=N
 return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-8)
face_names={'Skin','Mouth','Skin details','Eyes','Eyebrows','Eyelashes','Teeth','Tongue'}
body_names={'Skin','Relaxed white formal shirt','Formal button placket','Black silk necktie','Regular fit blue denim'}
hair=next(p for p in prims if j['materials'][p['material']]['name']=='Hair')
skin=next(p for p in prims if j['materials'][p['material']]['name']=='Skin')
skinP=world(skin);hairP=world(hair)
for p in prims:
 name=j['materials'][p['material']]['name']
 if name not in face_names|body_names|{'Hair'}:continue
 P=world(p);J=read(p['attributes']['JOINTS_0']);W=read(p['attributes']['WEIGHTS_0']).astype(float)/255
 def sculpt(v):
  q=face(v) if name in face_names else v.copy()
  if name in body_names:q=body(q,J,W)
  if name=='Relaxed white formal shirt':
   # preserve a fabric allowance around the hip at the loose hem.
   hem=g(v[:,1],1.018,.053);q[:,2]+=(v[:,2]-.01)*.065*hem;q[:,0]+=v[:,0]*.025*hem
  if name=='Hair':q=hair_shape(q)
  return q
 Q=sculpt(P)
 if name=='Skin':skinQ=Q.copy()
 N=read(p['attributes']['NORMAL']).astype(float)/32767;newN=normal_transform(P,N,sculpt)
 p['attributes']['POSITION']=pack_pos(Q);p['attributes']['NORMAL']=append(np.rint(newN*32767),'VEC3',5122,normalized=True)
 print(name,'vertices',len(P),'max change mm',round(np.max(np.linalg.norm(Q-P,axis=1))*1000,2))
# A continuous scalp-fitted underlayer: raycast against actual cranial triangles.
# Old tapered locks sit above it; the layer avoids gaps and interpenetration at
# every rear/top camera angle, not just painting the scalp black.
index=read(skin['indices']).reshape(-1,3);tri=skinP[index];tri=tri[tri[:,:,1].min(1)>1.585]
O=np.array([0,1.684,.051]);A=tri[:,0];e1=tri[:,1]-A;e2=tri[:,2]-A;tv=O-A;qv=np.cross(tv,e1)
def ray(theta,phi):
 D=np.array([np.sin(theta)*np.sin(phi),np.cos(theta),np.sin(theta)*np.cos(phi)])
 h=np.cross(D,e2);det=np.einsum('ij,ij->i',e1,h);ok=np.abs(det)>1e-10
 inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);u=inv*np.einsum('ij,ij->i',tv,h);v=inv*(qv@D);r=inv*np.einsum('ij,ij->i',e2,qv)
 good=ok&(u>=-.00001)&(v>=-.00001)&(u+v<=1.00001)&(r>0)
 if not good.any():raise RuntimeError(('missing scalp',theta,phi))
 return O+D*r[good].max(),D
def limit(phi):
 # Hairline follows forehead, behind temples, and the high rear nape.
 return np.deg2rad(82-26*np.cos(phi)+7*max(-np.cos(phi),0)+2.8*np.sin(2*phi+.4)*max(np.cos(phi),0))
def surface(f,phi):
 theta=f*limit(phi);base,D=ray(theta,phi)
 # Directional ridges are subtly swept rather than a perfect helmet.
 ff=np.clip(f,0,1)
 ridge=(.0011*np.sin(31*phi+10*f+.5*np.sin(4*phi))+.00045*np.sin(57*phi-8*f))*(max(0,np.sin(np.pi*ff))**.7)*smooth(ff,0,.08)
 off=.0034+.0075*(1-ff**2)+.0025*g(ff,.32,.27)*max(np.cos(phi),0)+ridge
 return base+D*off,D
P=[surface(0,0)[0]];UV=[(0,.0)];F=[];rings=30;segments=120
for k in range(1,rings+1):
 f=k/rings
 for i in range(segments):
  phi=i*2*np.pi/segments;point,_=surface(f,phi);P.append(point);UV.append((i/segments*.7,f*.85))
for i in range(segments):F.append([0,1+i,1+(i+1)%segments])
for k in range(rings-1):
 a=1+k*segments;b=a+segments
 for i in range(segments):
  l=(i+1)%segments;F.extend([[a+i,b+i,a+l],[a+l,b+i,b+l]])
# Layered narrow three-dimensional locks, with tapered free ends rather than
# the old broad chunky clumps. Back and sides follow a natural crown sweep;
# front strands sweep sideways and forward into a textured fringe.
rng=np.random.default_rng(736)
for k in range(54):
 frontlock=k>=42
 phi0=k*2*np.pi/42+rng.uniform(-.024,.024) if not frontlock else -1.06+(k-42)*2.12/11+rng.uniform(-.025,.025)
 start=.07+rng.uniform(0,.45);end=.79+rng.uniform(0,.19)
 sweep=.18+.38*rng.random()
 if frontlock:
  start=.12+rng.uniform(0,.35);end=1.13+.24*rng.random();sweep=.30+.37*rng.random()
 elif np.cos(phi0)>.60:
  end+=.06+.10*rng.random()
 n=15;w=5;base=len(P);basewidth=(.0050+.0025*rng.random()) if frontlock else (.0037+.0022*rng.random())
 for i in range(n):
  u=i/(n-1);f=start+(end-start)*u;phi=phi0+sweep*u+.035*np.sin(np.pi*u)
  q,D=surface(f,phi)
  width=basewidth*(.40+.60*np.sin(np.pi*u))*(1-.94*u)
  for m in range(w):
   v=2*m/(w-1)-1;angle=v*width/max(.023,np.linalg.norm(q[[0,2]]-O[[0,2]]))
   qq,_=surface(f,phi+angle)
   lift=(.0015+.0070*(1-v*v)*np.sin(np.pi*u))*(1-.66*u)
   if frontlock:lift+=.0065*np.sin(np.pi*u)*(1-v*v)
   P.append(qq+D*lift);UV.append((m/(w-1)*.12,u*.85))
 for i in range(n-1):
  for m in range(w-1):
   a=base+i*w+m;b=a+w;F.extend([[a,b,a+1],[a+1,b,b+1]])
# Raised, asymmetrical swept quiff and wispy temples. These narrow locks
# have an actual curved shape and varied free tips, rather than a uniform cap.
for k in range(12):
 rootx=-.052+k*.0093+rng.uniform(-.002,.002)
 root=np.array([rootx,1.784+.011*(1-abs(rootx)/.075),.080+.012*rng.random()])
 tipx=np.clip(rootx+.014+.024*rng.random(),-.075,.073)
 tip=np.array([tipx,1.721+.020*rng.random()+.007*abs(tipx)/.075,.153-.012*(abs(tipx)/.075)**2])
 c1=root+np.array([-.010,.023,.039]);c2=tip+np.array([-.024,.030,.004])
 base=len(P);n=16;around=6
 for i in range(n):
  u=i/(n-1);v=1-u;point=v**3*root+3*v*v*u*c1+3*v*u*u*c2+u**3*tip
  axis=3*v*v*(c1-root)+6*v*u*(c2-c1)+3*u*u*(tip-c2);axis/=np.linalg.norm(axis)
  across=np.cross(axis,[0,0,1]);across/=max(np.linalg.norm(across),1e-8);normal=np.cross(across,axis);normal/=max(np.linalg.norm(normal),1e-8)
  width=(.0034+.0019*rng.random())*(.04+.96*np.sin(np.pi*u*.85))*(1-u)**.55+.00012
  for m in range(around):
   angle=m*2*np.pi/around;P.append(point+across*np.cos(angle)*width+normal*np.sin(angle)*width*.32);UV.append((m/around*.16,u*.95))
 for i in range(n-1):
  for m in range(around):
   a=base+i*around+m;b=base+i*around+(m+1)%around;c=a+around;d=b+around;F.extend([[a,b,c],[b,d,c]])
P=np.asarray(P);F=np.asarray(F,dtype=np.uint16);normals=np.zeros_like(P)
for fi,(a,b,c) in enumerate(F):
 cr=np.cross(P[b]-P[a],P[c]-P[a]);center=(P[a]+P[b]+P[c])/3
 if np.dot(cr,center-O)<0:cr=-cr;F[fi]=[a,c,b]
 normals[a]+=cr;normals[b]+=cr;normals[c]+=cr
normals/=np.maximum(1e-9,np.linalg.norm(normals,axis=1,keepdims=True));head=joint_names.index('Head')
J=np.zeros((len(P),4),dtype=np.uint8);J[:,0]=head;W=np.zeros_like(J);W[:,0]=255
attrs={'POSITION':pack_pos(P),'NORMAL':append(np.rint(normals*32767),'VEC3',5122,True),'TEXCOORD_0':append(np.rint(np.asarray(UV)*65535),'VEC2',5123,True),'JOINTS_0':append(J,'VEC4',5121),'WEIGHTS_0':append(W,'VEC4',5121,True)}
zero=len(j['accessors']);j['accessors'].append({'componentType':5126,'count':len(P),'type':'VEC3','min':[0,0,0],'max':[0,0,0]})
hm=j['materials'][hair['material']];hm['pbrMetallicRoughness'].update(baseColorFactor=[.70,.72,.76,1],roughnessFactor=.74)
hm.setdefault('extensions',{})['KHR_materials_specular']={'specularFactor':.22}
hm['normalTexture']['scale']=.48
# Same fine-fibre texture, opaque root coverage; original locks retain their texture.
cap=copy.deepcopy(hm);cap['name']='Hair crown underlayer';cap['pbrMetallicRoughness']['baseColorFactor']=[.56,.58,.63,1];cap['normalTexture']['scale']=.38
cap_index=len(j['materials']);j['materials'].append(cap)
prims.append({'material':cap_index,'mode':4,'attributes':attrs,'indices':append(F.flatten(),'SCALAR',5123,target=34963),'targets':[{'POSITION':zero} for _ in hair['targets']]})
# A fitted rear collar stand bridges the visible gap between the body of
# the white shirt and its raised collar. It is generated against the actual
# deformed neck, weighted from the nearest skin vertices, not a floating ring.
from scipy.spatial import cKDTree
tris=skinQ[index];necktris=tris[(tris[:,:,1].min(1)>1.39)&(tris[:,:,1].max(1)<1.65)]
na=necktris[:,0];ne1=necktris[:,1]-na;ne2=necktris[:,2]-na
neckP=[];neckUV=[];neckF=[];levels=10;steps=58
for iy in range(levels+1):
 yf=iy/levels;level=1.460+.109*yf;origin=np.array([0,level,.016])
 for ix in range(steps+1):
  u=ix/steps;phi=np.pi*.43+u*np.pi*1.14;D=np.array([np.sin(phi),0,np.cos(phi)])
  nv=origin-na;nh=np.cross(D,ne2);det=np.einsum('ij,ij->i',ne1,nh);ok=np.abs(det)>1e-10
  inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);uu=inv*np.einsum('ij,ij->i',nv,nh);nq=np.cross(nv,ne1);vv=inv*(nq@D);rr=inv*np.einsum('ij,ij->i',ne2,nq)
  valid=ok&(uu>=-1e-5)&(vv>=-1e-5)&(uu+vv<=1.00001)&(rr>0)
  if not valid.any():raise RuntimeError(('neck bridge ray',level,phi))
  neckP.append(origin+D*(rr[valid].max()+.0025));neckUV.append((u,yf))
for iy in range(levels):
 for ix in range(steps):
  a=iy*(steps+1)+ix;b=a+steps+1;neckF.extend([[a,b,a+1],[a+1,b,b+1]])
neckP=np.array(neckP);neckF=np.asarray(neckF,dtype=np.uint16);nn=np.zeros_like(neckP)
for fi,(a,b,c) in enumerate(neckF):
 q=np.cross(neckP[b]-neckP[a],neckP[c]-neckP[a]);out=(neckP[a]+neckP[b]+neckP[c])/3;out[1]=0;out[2]-=.016
 if q@out<0:q=-q;neckF[fi]=[a,c,b]
 nn[a]+=q;nn[b]+=q;nn[c]+=q
nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-8)
near=cKDTree(skinQ).query(neckP)[1]
neckJ=read(skin['attributes']['JOINTS_0'])[near];neckW=read(skin['attributes']['WEIGHTS_0'])[near]
# These two original attribute accessors still reference the unchanged source.
neckattrs={'POSITION':pack_pos(neckP),'NORMAL':append(np.rint(nn*32767),'VEC3',5122,True),'TEXCOORD_0':append(np.rint(np.asarray(neckUV)*65535),'VEC2',5123,True),'JOINTS_0':append(neckJ,'VEC4',5121),'WEIGHTS_0':append(neckW,'VEC4',5121,True)}
neckzero=len(j['accessors']);j['accessors'].append({'componentType':5126,'count':len(neckP),'type':'VEC3','min':[0,0,0],'max':[0,0,0]})
fabric=copy.deepcopy(next(m for m in j['materials'] if m['name']=='Relaxed white formal shirt'));fabric['name']='Fitted rear collar stand'
# A white cloth color is consistent at this small unprinted fabric edge.
fabric['pbrMetallicRoughness'].pop('baseColorTexture',None);fabric['pbrMetallicRoughness']['baseColorFactor']=[.95,.95,.93,1]
mi=len(j['materials']);j['materials'].append(fabric)
prims.append({'material':mi,'mode':4,'attributes':neckattrs,'indices':append(neckF.flatten(),'SCALAR',5123,target=34963),'targets':[{'POSITION':neckzero} for _ in hair['targets']]})
if 'KHR_materials_specular' not in j['extensionsUsed']:j['extensionsUsed'].append('KHR_materials_specular')
for m in j['materials']:
 if m['name']=='Skin':
  m['pbrMetallicRoughness']['baseColorFactor']=[.90,.76,.71,1]
  m.setdefault('extensions',{})['KHR_materials_specular']={'specularFactor':.35}
 elif m['name']=='Eyes':
  texinfo=m['pbrMetallicRoughness']['baseColorTexture'];oldtex=j['textures'][texinfo['index']];im=j['images'][oldtex['source']];v=j['bufferViews'][im['bufferView']]
  rgb=np.asarray(Image.open(io.BytesIO(packed[v['byteOffset']:v['byteOffset']+v['byteLength']])).convert('RGB')).astype(float)
  yy,xx=np.indices(rgb.shape[:2]);mask=np.zeros(rgb.shape[:2])
  for cx,cy in [(722,303),(301,719)]:
   distance=np.sqrt((xx-cx)**2+(yy-cy)**2)
   mask=np.maximum(mask,(1-smooth(distance,110,123))*smooth(distance,30,39))
  lum=rgb.mean(2);tinted=lum[:,:,None]*np.array([.48,.32,.22])[None,None,:]
  rgb=rgb*(1-mask[:,:,None])+tinted*mask[:,:,None]
  img=io.BytesIO();Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(img,format='JPEG',quality=84,optimize=True)
  buf.extend(b'\0'*((-len(buf))%4));view=len(j['bufferViews']);contents=img.getvalue();j['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':len(contents)});buf.extend(contents)
  newimage=len(j['images']);j['images'].append({'name':'Natural dark brown iris','bufferView':view,'mimeType':'image/jpeg'})
  newtex=len(j['textures']);j['textures'].append({**oldtex,'source':newimage});texinfo['index']=newtex
  m['pbrMetallicRoughness']['roughnessFactor']=.31
  m.setdefault('extensions',{})['KHR_materials_specular']={'specularFactor':.18}
 elif m['name']=='Eyebrows':
  m['pbrMetallicRoughness']['baseColorFactor']=[.25,.20,.18,.97]
 elif m['name']=='Clear eyeglass lenses':
  m['pbrMetallicRoughness']['baseColorFactor']=[.97,.98,1,.006]
  m['pbrMetallicRoughness']['roughnessFactor']=.24
  m.setdefault('extensions',{})['KHR_materials_specular']={'specularFactor':0.0}
print('Crown vertices',len(P),'faces',len(F),'bounds',P.min(0),P.max(0),'head joint',head)
buf.extend(b'\0'*((-len(buf))%4));j['buffers'][0]['byteLength']=len(buf);h=json.dumps(j,separators=(',',':')).encode();h+=b' '*((-len(h))%4)
with open(sys.argv[3],'wb') as out:
 out.write(struct.pack('<4sII',b'glTF',2,28+len(h)+len(buf)));out.write(struct.pack('<II',len(h),0x4e4f534a));out.write(h);out.write(struct.pack('<II',len(buf),0x004e4942));out.write(buf)
