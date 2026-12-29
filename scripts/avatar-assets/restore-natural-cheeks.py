"""Localized cheek and jaw correction on the existing packed game avatar.
Usage: python restore-natural-cheeks.py packed.glb decoded.glb revised.glb
Preserve rig, animations, materials, texture buffers, and all morph target deltas.
Only append revised skin POSITION and NORMAL accessors.
"""
import json, struct, sys
import numpy as np
def load(path):
    with open(path,'rb') as f:
        magic,version,_=struct.unpack('<4sII',f.read(12)); n,_=struct.unpack('<II',f.read(8)); j=json.loads(f.read(n))
        n,_=struct.unpack('<II',f.read(8)); return magic,version,j,f.read(n)
magic,version,j,packed=load(sys.argv[1]);_,_,decoded,data=load(sys.argv[2]);buf=bytearray(packed)
def read(index):
    a=decoded['accessors'][index];v=decoded['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5122:'<i2'}[a['componentType']])
    return np.ndarray((a['count'],3),dtype=dt,buffer=data,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*3),dt.itemsize)).copy()
def append(arr,component,normalized=False,bounds=False):
    dtype={5123:'<u2',5122:'<i2'}[component];arr=np.ascontiguousarray(arr,dtype=dtype)
    # 3 shorts per vertex padded to a 4-byte-aligned 8-byte stride.
    padded=np.pad(arr,((0,0),(0,1)));buf.extend(b'\0'*((-len(buf))%4))
    view={'buffer':0,'byteOffset':len(buf),'byteLength':padded.nbytes,'byteStride':8,'target':34962}
    v=len(j['bufferViews']);j['bufferViews'].append(view);buf.extend(padded.tobytes())
    a={'bufferView':v,'componentType':component,'count':len(arr),'type':'VEC3'}
    if normalized:a['normalized']=True
    if bounds:a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
    i=len(j['accessors']);j['accessors'].append(a);return i
def smooth(v,a,b):
    t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def sculpt(P):
    Q=P.copy();x,y,z=P.T;ax=np.abs(x)
    # Fill the hollow under the cheekbones, retaining the original slim
    # jaw, nose bridge, lips, eyelids and skull / hair silhouette.
    side=smooth(ax,.032,.047)*(1-smooth(ax,.066,.078))
    cheek=side*smooth(y,1.606,1.628)*(1-smooth(y,1.659,1.677))*smooth(z,.064,.111)
    jaw=side*smooth(y,1.584,1.611)*(1-smooth(y,1.625,1.650))*smooth(z,.045,.100)
    Q[:,0]+=np.sign(x)*(.0038*cheek+.0022*jaw)
    Q[:,2]+=.0080*cheek+.0012*jaw
    return Q
def normals(P,N):
    eps=.00012;ds=[]
    for k in range(3):
        d=np.zeros(3);d[k]=eps;ds.append((sculpt(P+d)-sculpt(P-d))/(2*eps))
    A=np.stack(ds,axis=2);B=np.linalg.inv(A).transpose(0,2,1);v=np.einsum('nij,nj->ni',B,N)
    return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-8)
skin=next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name']=='Skin')
original=read(skin['attributes']['POSITION']);scale=j['nodes'][0]['scale'][0];translation=np.array(j['nodes'][0]['translation'])
P=original.astype(float)*scale+translation;Q=sculpt(P)
quant=np.rint((Q-translation)/scale)
assert quant.min()>=0 and quant.max()<=65535
old_normals=read(skin['attributes']['NORMAL']);N=old_normals.astype(float)/32767
delta=np.linalg.norm(Q-P,axis=1);changed=delta>1e-8
n=normals(P,N);quantN=old_normals.copy();quantN[changed]=np.rint(n[changed]*32767).astype(np.int16)
skin['attributes']['POSITION']=append(quant,5123,bounds=True)
skin['attributes']['NORMAL']=append(quantN,5122,normalized=True)
assert changed.sum()>100 and delta.max()<.011
assert not changed[(P[:,1]<1.57)|(P[:,1]>1.69)|(np.abs(P[:,0])<.03)].any()
j['buffers'][0]['byteLength']=len(buf)
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
with open(sys.argv[3],'wb') as f:
    f.write(struct.pack('<4sII',magic,version,12+8+len(js)+8+len(buf)));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(buf),0x004e4942));f.write(buf)
print(f'Cheek contour: {changed.sum()} localized skin vertices, max {delta.max()*1000:.2f}mm, all other facial/body buffers retained')
