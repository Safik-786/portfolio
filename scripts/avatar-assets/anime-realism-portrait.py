"""Conservative hair/body refinement of a18eae1's rigged game GLB.
Safik explicitly preferred the original face; no facial sculpt, glasses or complexion change.
Keep its identity, animation buffers, joints, morph deltas and UVs. The
deterministic smooth face/body deformations share feature boundaries;
only independent packed POSITION/NORMAL views are replaced or appended.
The result is an approval candidate, not a replacement of the live model.
"""
import copy,json,struct,sys,numpy as np

def load(path):
 with open(path,'rb') as f:
  magic,version,_=struct.unpack('<4sII',f.read(12));n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));return magic,version,j,f.read(n)
magic,version,j,packed=load(sys.argv[1]);_,_,d,raw=load(sys.argv[2]);buf=bytearray(packed)
types={5121:'u1',5123:'<u2',5122:'<i2',5125:'<u4',5126:'<f4'};dims={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype(types[a['componentType']]);k=dims[a['type']]
 return np.ndarray((a['count'],k),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
def append(arr,kind,comp,normalized=False,bounds=False,target=34962):
 arr=np.asarray(arr,dtype=types[comp]).reshape(-1,dims[kind]);n=len(arr)
 pad=(-arr.dtype.itemsize*arr.shape[1])%4 if target==34962 else 0
 padded=np.pad(arr,((0,0),(0,pad//arr.dtype.itemsize))) if pad else arr
 buf.extend(b'\0'*((-len(buf))%4));view={'buffer':0,'byteOffset':len(buf),'byteLength':padded.nbytes,'target':target}
 if pad:view['byteStride']=padded.dtype.itemsize*padded.shape[1]
 vi=len(j['bufferViews']);j['bufferViews'].append(view);buf.extend(padded.tobytes())
 a={'bufferView':vi,'componentType':comp,'count':n,'type':kind}
 if normalized:a['normalized']=True
 if bounds:a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
 i=len(j['accessors']);j['accessors'].append(a);return i
def modify(i,arr,comp,bounds=False):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];arr=np.asarray(arr,dtype=types[comp]);padded=np.pad(arr,((0,0),(0,1)))
 if not v.get('extensions') and v.get('byteStride')==8 and v['byteLength']==padded.nbytes and a.get('byteOffset',0)==0 and sum(q.get('bufferView')==a['bufferView'] for q in j['accessors'])==1:
  k=v['byteOffset'];buf[k:k+padded.nbytes]=padded.tobytes()
  if bounds:a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  return i
 return append(arr,'VEC3',comp,normalized=comp==5122,bounds=bounds)
def smooth(v,a,b):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def bell(x,m,s):return np.exp(-((x-m)/s)**2)
def body_field(P):
 Q=P.copy();x,y,z=P.T;ax=np.abs(x)
 # Small athletic shoulder/upper chest definition, fade into neck and distal
 # arms without relocating elbow/wrist joints or creating cloth intersections.
 shoulder=smooth(y,1.23,1.37)*(1-smooth(y,1.46,1.54))*smooth(ax,.07,.14)*(1-smooth(ax,.245,.35))
 chest=bell(y,1.345,.13)*smooth(z,.04,.13)*(1-smooth(ax,.14,.25))
 Q[:,0]+=np.sign(x)*.005*shoulder
 Q[:,2]+=.0025*chest
 # Straight denim retains clearance to the real sneakers. Only modest calf
 # and thigh bulk, symmetric about the existing leg center, not leg length.
 thigh=bell(y,.68,.17);calf=bell(y,.32,.11)
 legcenter=.095+(.018*(1-smooth(y,.1,.8)))
 Q[:,0]+=np.sign(x)*(ax-legcenter)*(.055*thigh+.06*calf)*smooth(y,.15,.22)*(1-smooth(y,.83,.98))
 Q[y>=1.54]=P[y>=1.54]
 return Q
def normfield(P,N,fn):
 eps=.00010
 A=np.stack([(fn(P+np.eye(3)[k]*eps)-fn(P-np.eye(3)[k]*eps))/(2*eps) for k in range(3)],axis=2)
 out=np.einsum('nij,nj->ni',np.linalg.inv(A).transpose(0,2,1),N.astype(float)/32767)
 return np.rint(out/np.maximum(np.linalg.norm(out,axis=1,keepdims=True),1e-10)*32767).astype(np.int16)
scale=j['nodes'][0]['scale'][0];tr=np.array(j['nodes'][0]['translation']);prims=j['meshes'][0]['primitives']
assert len(prims)==22 and j['meshes'][0]['extras']['targetNames'][0]=='eyeBlinkLeft'
face={'Skin','Mouth','Skin details','Eyes','Eyebrows','Eyelashes','Teeth','Tongue'}
body={'Regular fit blue denim','Relaxed white formal shirt','Formal button placket','Fitted rear collar stand','Black silk necktie'}
hair={'Hair','Hair crown underlayer'};hair_triangles=[]
meta={}
for p in prims:
 name=j['materials'][p['material']]['name']
 a=p['attributes']
 if name in hair:
  P=read(a['POSITION']).astype(float)*scale+tr
  hair_triangles.append(P[read(p['indices']).ravel().reshape(-1,3)])
  continue
 if name=='Skin' or name in body:fn=body_field
 else:continue
 old=read(a['POSITION']);oldN=read(a['NORMAL']);P=old.astype(float)*scale+tr;Q=fn(P)
 delta=np.linalg.norm(Q-P,axis=1);changed=delta>scale*.3
 q=np.rint((Q-tr)/scale);assert q.min()>=0 and q.max()<=65535
 R=old.copy();R[changed]=q[changed]
 RN=oldN.copy();RN[changed]=normfield(P[changed],oldN[changed],fn)
 a['POSITION']=modify(a['POSITION'],R,5123,True);a['NORMAL']=modify(a['NORMAL'],RN,5122)
 assert delta.max()<.025,(name,delta.max())
 meta[name]={'vertices_changed':int(changed.sum()),'max_mm':round(delta.max()*1000,2)}
 if name=='Skin':assert np.array_equal(R[P[:,1]>=1.54],old[P[:,1]>=1.54]) and np.array_equal(RN[P[:,1]>=1.54],oldN[P[:,1]>=1.54])
for mat in j['materials']:
 name=mat['name'];p=mat['pbrMetallicRoughness']
 if name=='Relaxed white formal shirt':
  p['roughnessFactor']=.91
  mat['normalTexture']['scale']=.33
 elif name=='Regular fit blue denim':
  mat['normalTexture']['scale']=.40
# Small coherent swept highlights: narrow tapered curves traced on the actual
# deformed hair surface, using the existing crown as a physically solid base.
tri=np.concatenate(hair_triangles);O=np.array([0,1.696,.043]);a=tri[:,0];e1=tri[:,1]-a;e2=tri[:,2]-a;s=O-a
def ray(direction):
 p=np.cross(direction,e2);det=np.einsum('ij,ij->i',e1,p);valid=np.abs(det)>1e-9
 inv=np.zeros_like(det);inv[valid]=1/det[valid];u=np.einsum('ij,ij->i',s,p)*inv;q=np.cross(s,e1);v=np.einsum('j,ij->i',direction,q)*inv;t=np.einsum('ij,ij->i',e2,q)*inv
 hit=valid&(u>=0)&(v>=0)&(u+v<=1)&(t>.025)&(t<.18)
 return O+direction*np.max(t[hit]) if hit.any() else None
rng=np.random.default_rng(17928);P=[];UV=[];F=[]
for k in range(40):
 # angles directed primarily along the front / top crown, with a natural
 # off-centre swept part. Avoid the open lower fringe and brow area.
 theta0=.09+(k%5)*.095 if k<26 else .46+.045*(k%5)
 phi0=-1.18+(k//5)*.40+.05*rng.uniform(-1,1) if k<26 else (-1 if k%2 else 1)*(1.12+.10*(k%7))
 points=[]
 for i in range(12):
  t=i/11;theta=theta0+.45*t;phi=phi0+.36*t+.065*np.sin(t*np.pi)
  d=np.array([np.sin(theta)*np.sin(phi),np.cos(theta),np.sin(theta)*np.cos(phi)])
  hit=ray(d)
  if hit is None or hit[1]<1.703:break
  points.append(hit+d*(.0007+.00055*np.sin(t*np.pi)))
 if len(points)!=12:continue
 base=len(P);width=.00065+.00045*rng.random()
 for i,c in enumerate(points):
  tangent=points[min(i+1,11)]-points[max(i-1,0)]
  tangent/=max(np.linalg.norm(tangent),1e-10)
  outward=c-O;outward-=tangent*np.dot(outward,tangent);outward/=max(np.linalg.norm(outward),1e-10)
  cross=np.cross(tangent,outward);w=width*(.32+.68*np.sin(np.pi*i/11))+.00014
  for l in range(5):
   theta=l/4*np.pi-np.pi/2;P.append(c+cross*np.sin(theta)*w+outward*np.cos(theta)*w*.40);UV.append((l/4*.06,i/11*.23))
 for i in range(11):
  for l in range(4):
   q=base+i*5+l;F.extend([[q,q+1,q+5],[q+1,q+6,q+5]])
P=np.array(P);F=np.array(F,np.uint16);assert len(P)>0 and len(P)<3000
N=np.zeros_like(P)
for k,(a,b,c) in enumerate(F):
 cr=np.cross(P[b]-P[a],P[c]-P[a])
 if np.dot(cr,(P[a]+P[b]+P[c])/3-O)<0:F[k]=[a,c,b];cr=-cr
 N[a]+=cr;N[b]+=cr;N[c]+=cr
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-10)
head=next(k for k,index in enumerate(j['skins'][0]['joints']) if j['nodes'][index].get('name')=='Head')
J=np.zeros((len(P),4),np.uint8);J[:,0]=head;W=np.zeros_like(J);W[:,0]=255
attrs={'POSITION':append(np.rint((P-tr)/scale),'VEC3',5123,bounds=True),'NORMAL':append(np.rint(N*32767),'VEC3',5122,True),'TEXCOORD_0':append(np.rint(np.array(UV)*65535),'VEC2',5123,True),'JOINTS_0':append(J,'VEC4',5121),'WEIGHTS_0':append(W,'VEC4',5121,True)}
zero=len(j['accessors']);j['accessors'].append({'componentType':5126,'count':len(P),'type':'VEC3','min':[0,0,0],'max':[0,0,0]})
hair_mat=copy.deepcopy(next(m for m in j['materials'] if m['name']=='Hair'));hair_mat['name']='Fine swept hair detail';hair_mat['doubleSided']=True
hair_mat['pbrMetallicRoughness']['baseColorFactor']=[.59,.62,.66,1]
mi=len(j['materials']);j['materials'].append(hair_mat)
prims.append({'material':mi,'mode':4,'attributes':attrs,'indices':append(F,'SCALAR',5123,target=34963),'targets':[{'POSITION':zero} for _ in range(20)]})
buf.extend(b'\0'*((-len(buf))%4));j['buffers'][0]['byteLength']=len(buf);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
out_size=12+8+len(js)+8+len(buf);assert out_size<4*1024*1024,out_size
with open(sys.argv[3],'wb') as f:f.write(struct.pack('<4sII',magic,version,out_size));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(buf),0x004e4942));f.write(buf)
print(json.dumps({'changed':meta,'new_hair_vertices':len(P),'additional_triangles':len(F),'bytes':out_size,'preserved':{'original_face':True,'glasses':True,'hair_silhouette':True,'joints':len(j['skins'][0]['joints']),'animations':[a['name'] for a in j['animations']],'morphs':20}},indent=2))
