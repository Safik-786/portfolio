"""Audit that the user's preferred face, existing rig and motion stayed exact."""
import json,struct,sys,numpy as np
def load(path):
 with open(path,'rb') as f:
  f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));return j,f.read(n)
def arr(j,raw,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5121:'u1',5123:'<u2',5122:'<i2',5125:'<u4',5126:'<f4'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
 return np.ndarray((a['count'],k),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
a,ab=load(sys.argv[1]);b,bb=load(sys.argv[2]);assert a['nodes']==b['nodes'] and a['skins']==b['skins'] and a['animations']==b['animations']
for anim in a['animations']:
 for sm in anim['samplers']:
  for k in ('input','output'):assert np.array_equal(arr(a,ab,sm[k]),arr(b,bb,sm[k]))
assert a['meshes'][0]['extras']==b['meshes'][0]['extras']
s=a['nodes'][0]['scale'][0];ty=a['nodes'][0]['translation'][1]
count=0
unchanged={'Mouth','Skin details','Eyes','Eyebrows','Eyelashes','Teeth','Tongue','Matte black eyeglass frames','Clear eyeglass lenses','Hair','Hair crown underlayer'}
for i,p in enumerate(a['meshes'][0]['primitives']):
 q=b['meshes'][0]['primitives'][i];m=a['materials'][p['material']];name=m['name']
 assert p['targets']==q['targets']
 for k in ('JOINTS_0','WEIGHTS_0','TEXCOORD_0'):
  assert (k in p['attributes'])==(k in q['attributes'])
  if k in p['attributes']:assert np.array_equal(arr(a,ab,p['attributes'][k]),arr(b,bb,q['attributes'][k]))
 if name=='Skin':
  old=arr(a,ab,p['attributes']['POSITION']);mask=old[:,1]*s+ty>=1.54
  for k in ('POSITION','NORMAL'):assert np.array_equal(arr(a,ab,p['attributes'][k])[mask],arr(b,bb,q['attributes'][k])[mask]),k
  assert m==b['materials'][q['material']]
  count+=int(mask.sum())
 elif name in unchanged:
  for k in ('POSITION','NORMAL'):assert np.array_equal(arr(a,ab,p['attributes'][k]),arr(b,bb,q['attributes'][k])),(name,k)
  assert m==b['materials'][q['material']],name
  count+=arr(a,ab,p['attributes']['POSITION']).shape[0]
print(f'PASS {count} existing face, glasses and hair vertices/normals preserved, exact 69-joint rig and original clip sampler data; face materials unchanged.')
