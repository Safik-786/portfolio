import struct,json,sys,numpy as np

def load(path):
 f=open(path,'rb');f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));return j,bytearray(f.read(n))
T={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def get(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n=N[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(b,dtype=T[a['componentType']],count=a['count']*n,offset=off).reshape(-1,n)
def skin(j):return next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name']=='Skin')
orig,buf=load(sys.argv[1]);ref,rb=load(sys.argv[2]);o=skin(orig);r=skin(ref);op=get(orig,buf,o['attributes']['POSITION']);rp=get(ref,rb,r['attributes']['POSITION']);oi=get(orig,buf,o['indices']).reshape(-1,3);ri=get(ref,rb,r['indices']).reshape(-1,3)
assert [orig['nodes'][i]['name'] for i in orig['skins'][0]['joints']]==[ref['nodes'][i]['name'] for i in ref['skins'][0]['joints']]
key=lambda pts:tuple(sorted(tuple(x) for x in np.round(pts,5)))
existing={key(op[t]) for t in oi};sel=[]
for tri in ri:
 pts=rp[tri];c=pts.mean(0)
 if 1.438<c[1]<1.535 and abs(c[0])<.126 and -.070<c[2]<.130 and np.max(np.abs(pts[:,0]))<.145 and key(pts) not in existing:sel.append(tri)
print('Added',len(sel),'authentic skin triangles from the matching body',flush=True);assert 15<len(sel)<500

buf=bytearray(bytes(buf))
verts,indices=np.unique(np.array(sel).flatten(),return_inverse=True);indices=indices.astype('<u2')
def append(a,typ,component,target=None):
 a=np.ascontiguousarray(a,dtype=T[component]);buf.extend(b'\0'*((-len(buf))%4));view={'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes};
 if target:view['target']=target
 bi=len(orig['bufferViews']);orig['bufferViews'].append(view);buf.extend(a.tobytes());ac={'bufferView':bi,'componentType':component,'count':len(a),'type':typ};
 if typ=='VEC3' and component==5126:ac['min']=a.min(0).tolist();ac['max']=a.max(0).tolist()
 ai=len(orig['accessors']);orig['accessors'].append(ac);return ai
new={'material':o['material'],'attributes':{},'mode':4,'targets':[]}
for name,i in r['attributes'].items():
 a=ref['accessors'][i];new['attributes'][name]=append(get(ref,rb,i)[verts],a['type'],a['componentType'],34962)
new['indices']=append(indices,'SCALAR',5123,34963)
for target in r['targets']:
 new['targets'].append({name:append(np.zeros((len(verts),3),dtype=np.float32),ref['accessors'][i]['type'],ref['accessors'][i]['componentType'],34962) for name,i in target.items()})
orig['meshes'][0]['primitives'].append(new);orig['buffers'][0]['byteLength']=len(buf);buf.extend(b'\0'*((-len(buf))%4));js=json.dumps(orig,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
with open(sys.argv[3],'wb') as f:f.write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(buf)));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(buf),0x004e4942));f.write(buf)
