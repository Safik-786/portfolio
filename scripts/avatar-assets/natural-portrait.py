"""Rebuild the face from the pre-sculpt source, not the repeatedly edited face.
Usage: natural-portrait.py current.glb current-decoded.glb original-decoded.glb output.glb.
All visible facial surfaces are treated together; keep existing rig, hair and outfits.
"""
import json, struct, sys
import numpy as np
def load(path):
 with open(path,'rb') as f:
  magic,version,_=struct.unpack('<4sII',f.read(12)); n,_=struct.unpack('<II',f.read(8)); j=json.loads(f.read(n))
  n,_=struct.unpack('<II',f.read(8)); return magic,version,j,f.read(n)
magic,version,j,packed=load(sys.argv[1]);_,_,d,raw=load(sys.argv[2]);_,_,base,base_raw=load(sys.argv[3]);buf=bytearray(packed)
def read(doc,raw,i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];dt=np.dtype({5123:'<u2',5122:'<i2',5126:'<f4'}[a['componentType']])
 return np.ndarray((a['count'],3),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*3),dt.itemsize)).copy()
def replace(i,arr,comp,bounds=False):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 arr=np.asarray(arr,dtype={5123:'<u2',5122:'<i2'}[comp]);padded=np.pad(arr,((0,0),(0,1)))
 assert not v.get('extensions') and v['byteStride']==8 and v['byteLength']==padded.nbytes and a['componentType']==comp and a.get('byteOffset',0)==0
 assert sum(q.get('bufferView')==a['bufferView'] for q in j['accessors'])==1
 k=v['byteOffset'];buf[k:k+padded.nbytes]=padded.tobytes()
 if bounds:a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
def smooth(v,a,b):
 q=np.clip((v-a)/(b-a),0,1);return q*q*(3-2*q)
def bell(v,m,s):return np.exp(-((v-m)/s)**2)
def sculpt(P):
 Q=P.copy();x,y,z=P.T;ax=np.abs(x)
 # Wide, soft malar volume; preserve nasolabial fold, lower lip, eyelids.
 front=smooth(z,.037,.106)
 cheek=smooth(ax,.032,.042)*(1-smooth(ax,.067,.084))*bell(y,1.642,.033)*smooth(y,1.602,1.620)*(1-smooth(y,1.665,1.682))*front
 jaw=smooth(ax,.028,.048)*(1-smooth(ax,.067,.087))*bell(y,1.608,.026)*front
 Q[:,0]+=np.sign(x)*(.0013*cheek+.0020*jaw)
 Q[:,2]+=.0020*cheek+.0015*jaw
 # Soft, friendly expression; raise lip corners smoothly, not a grin.
 smile=bell(ax,.023,.012)*bell(y,1.629,.010)*smooth(z,.104,.135)*(1-smooth(ax,.032,.043))
 Q[:,1]+=.0023*smile
 return Q
def normals(P,N):
 eps=.00012;A=np.stack([(sculpt(P+np.eye(3)[k]*eps)-sculpt(P-np.eye(3)[k]*eps))/(2*eps) for k in range(3)],axis=2);n=np.einsum('nij,nj->ni',np.linalg.inv(A).transpose(0,2,1),N);return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8)
scale=j['nodes'][0]['scale'][0];tr=np.array(j['nodes'][0]['translation']);assert tr.tolist()==base['nodes'][0]['translation'] and scale==base['nodes'][0]['scale'][0]
names={'Skin','Mouth','Skin details','Eyes','Eyebrows','Eyelashes','Teeth','Tongue'}
count=0
for p,old in zip(j['meshes'][0]['primitives'],base['meshes'][0]['primitives']):
 name=j['materials'][p['material']]['name']
 if name not in names:continue
 assert name==base['materials'][old['material']]['name']
 a=p['attributes'];o=old['attributes'];P=read(d,raw,a['POSITION']);N=read(d,raw,a['NORMAL']);B=read(base,base_raw,o['POSITION']);BN=read(base,base_raw,o['NORMAL']);assert P.shape==B.shape
 W=B.astype(float)*scale+tr
 # Previous face sculpt only touched head; blend out at the neck.
 amt=smooth(W[:,1],1.54,1.58)
 if name!='Skin': amt=np.where(W[:,1]>1.53,1.,0.)
 Q=sculpt(W);newQ=np.rint((Q-tr)/scale);newN=np.rint(normals(W,BN.astype(float)/32767)*32767)
 mask=amt>0;R=P.copy();RN=N.copy();R[mask]=np.rint(P[mask]*(1-amt[mask,None])+newQ[mask]*amt[mask,None]);nn=N[mask]*(1-amt[mask,None])+newN[mask]*amt[mask,None];RN[mask]=np.rint(nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1)*32767)
 assert np.max(np.abs(R.astype(float)-P.astype(float))*scale)<.025
 replace(a['POSITION'],R,5123,bounds=True);replace(a['NORMAL'],RN,5122);count+=np.count_nonzero(np.any(R!=P,axis=1))
print('Corrected facial vertices:',count)
j['buffers'][0]['byteLength']=len(buf);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
with open(sys.argv[4],'wb') as f:f.write(struct.pack('<4sII',magic,version,12+8+len(js)+8+len(buf)));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(buf),0x004e4942));f.write(buf)
