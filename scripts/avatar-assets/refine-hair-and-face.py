"""Refine the existing skinned hair to a compact, layered, black fringe.
Keep the existing head rig, skinning and blendshapes; add fine tapered
locks (head-weighted) and reduce oversize eyeglass fronts.
Usage: python refine-hair-and-face.py dressed.glb refined.glb
"""
import json,struct,sys
import numpy as np
with open(sys.argv[1],'rb') as f:
    magic,version,_=struct.unpack('<4sII',f.read(12));n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));raw=f.read(n)
buf=bytearray(raw);types={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'};dims={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(raw,dtype=types[a['componentType']],count=a['count']*dims[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,dims[a['type']]).copy()
def add(a,kind,comp,target=34962):
    a=np.ascontiguousarray(a,dtype=types[comp]);buf.extend(b'\0'*((-len(buf))%4));v=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes,'target':target});buf.extend(a.tobytes());entry={'bufferView':v,'componentType':comp,'count':len(a),'type':kind}
    if comp==5126 and kind=='VEC3':entry.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    i=len(j['accessors']);j['accessors'].append(entry);return i
prims=j['meshes'][0]['primitives'];hair=next(p for p in prims if j['materials'][p['material']]['name']=='Hair')
pos=read(hair['attributes']['POSITION']);ids=np.unique(read(hair['indices']));orig=pos[ids].copy();x,y,z=orig.T
# Compact crown, shorten the heavy side lock, give the fringe a softer slope.
front=np.clip((z-.075)/.075,0,1);center=np.exp(-((x+.022)/.055)**2);lower=np.clip((1.785-y)/.055,0,1)
pos[ids,1]=y-.012*np.clip((y-1.755)/.055,0,1)-.014*front*center*lower+.012*np.clip((1.694-y)/.05,0,1)
pos[ids,0]=x*(1-.035*np.clip((y-1.73)/.07,0,1))
hair['attributes']['POSITION']=add(pos,'VEC3',5126)
for p in prims:
    if j['materials'][p['material']]['name'] not in ('Matte black eyeglass frames','Clear eyeglass lenses'):continue
    pp=read(p['attributes']['POSITION']);idx=np.unique(read(p['indices']));v=pp[idx].copy();f=np.clip((v[:,2]-.06)/.075,0,1);v[:,0]*=1-.13*f;v[:,1]=1.678+(v[:,1]-1.678)*(1-.16*f);v[:,2]-=.015*f;pp[idx]=v;p['attributes']['POSITION']=add(pp,'VEC3',5126)
# Tapered layered fringe, designed from the hairline and brow heights of
# this exact head (metres). Locks follow smooth curves, not solid tubes.
rng=np.random.default_rng(908);P=[];UV=[];faces=[];N=8;R=13
for layer in range(2):
    for k in range(13):
        rootx=-.065+k*.010+float(rng.uniform(-.003,.003))
        root=np.array([rootx,1.775+.012*(1-abs(rootx)/.075)+layer*.002,.103+layer*.007])
        tipx=rootx+.014+float(rng.uniform(-.014,.012));tipy=1.701+float(rng.uniform(.0,.014))+(layer*.009)+.009*abs(tipx)/.08
        tip=np.array([tipx,tipy,.155-.015*(abs(tipx)/.08)**1.8+layer*.002])
        c1=root+np.array([-.008,-.009,.030]);c2=tip+np.array([-.008,.025,.003])
        base=len(P)
        for i in range(R):
            t=i/(R-1);u=1-t;center=u**3*root+3*u*u*t*c1+3*u*t*t*c2+t**3*tip
            axis=3*u*u*(c1-root)+6*u*t*(c2-c1)+3*t*t*(tip-c2);axis/=np.linalg.norm(axis)
            across=np.cross(axis,[0,0,1]);across/=np.linalg.norm(across);normal=np.cross(across,axis);normal/=np.linalg.norm(normal)
            width=(.0058+float(rng.uniform(-.0004,.0004)))*(0.35+0.65*np.sin(np.pi*t*.87))*(1-t)**.45+.00015
            thickness=width*.27
            for n in range(N):
                a=2*np.pi*n/N;P.append(center+across*np.cos(a)*width+normal*np.sin(a)*thickness);UV.append((n/N,t))
                if i+1<R:
                    a0=base+i*N+n;b=base+i*N+(n+1)%N;c=a0+N;d=b+N;faces.extend([[a0,b,c],[b,d,c]])
P=np.array(P,np.float32);norms=np.zeros_like(P);faces=np.array(faces,np.uint16)
for a,b,c in faces:
    n=np.cross(P[b]-P[a],P[c]-P[a]);norms[a]+=n;norms[b]+=n;norms[c]+=n
norms/=np.maximum(np.linalg.norm(norms,axis=1,keepdims=True),1e-8)
head=next(k for k,i in enumerate(j['skins'][0]['joints']) if j['nodes'][i].get('name')=='Head')
joint_template=j['accessors'][hair['attributes']['JOINTS_0']]['componentType'];joint=np.zeros((len(P),4),dtype=types[joint_template]);joint[:,0]=head;w=np.zeros((len(P),4),np.float32);w[:,0]=1
attrs={'POSITION':add(P,'VEC3',5126),'NORMAL':add(norms,'VEC3',5126),'TEXCOORD_0':add(UV,'VEC2',5126),'JOINTS_0':add(joint,'VEC4',joint_template),'WEIGHTS_0':add(w,'VEC4',5126)}
zero=add(np.zeros_like(P),'VEC3',5126);prims.append({'material':hair['material'],'mode':4,'attributes':attrs,'indices':add(faces.flatten(),'SCALAR',5123,34963),'targets':[{'POSITION':zero} for _ in hair['targets']]})
j['buffers'][0]['byteLength']=len(buf);buf.extend(b'\0'*((-len(buf))%4));js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
with open(sys.argv[2],'wb') as f:f.write(struct.pack('<4sII',magic,version,12+8+len(js)+8+len(buf)));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(buf),0x004e4942));f.write(buf)
