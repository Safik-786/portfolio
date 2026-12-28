"""Add original micro-surface hair strands and restrained skin pore normals.
Usage: python refine-material-detail.py source.glb output.glb
Requires NumPy and Pillow; does not change geometry, skin weights or animation.
"""
import io,json,struct,sys
import numpy as np
from PIL import Image
with open(sys.argv[1],'rb') as f:
    magic,version,_=struct.unpack('<4sII',f.read(12));length,_=struct.unpack('<II',f.read(8));asset=json.loads(f.read(length));length,_=struct.unpack('<II',f.read(8));binary=bytearray(f.read(length))
size=512; rng=np.random.default_rng(17928);y,x=np.mgrid[0:size,0:size].astype(np.float32)/size
# Fine undulating longitudinal fibres, secondary wider locks, random grain.
phase=2*np.pi*(x*155+0.23*np.sin(y*2*np.pi)+0.07*np.sin(y*6*np.pi+x*2*np.pi))
strands=(np.sin(phase)+.28*np.sin(phase*2.0)+.11*np.sin(phase*3.0))/1.39
locks=.45*np.sin(2*np.pi*(x*15+.18*np.sin(y*2*np.pi)))
height=.040*strands+.028*locks+.010*rng.normal(size=(size,size))
def normals(h,strength):
    sy,sx=np.gradient(h);n=np.stack((-sx*strength,-sy*strength,np.ones_like(h)),axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return np.uint8(np.clip((n*.5+.5)*255,0,255))
base=np.clip(17+6*strands+4*locks+1.4*rng.normal(size=(size,size)),8,35);hair=np.uint8(np.stack((base*.95,base*.98,base*1.04),axis=-1))
# Skin detail is intentionally very subtle; avoid exaggerating complexion.
pore=rng.normal(0,.028,size=(size,size));skin=normals(pore,3.1)
def texture(name,array,mime):
    out=io.BytesIO();Image.fromarray(array).save(out,'JPEG' if mime=='image/jpeg' else 'PNG',quality=95,optimize=True);data=out.getvalue();binary.extend(b'\0'*((-len(binary))%4));view=len(asset['bufferViews']);asset['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(data)});binary.extend(data);i=len(asset['images']);asset['images'].append({'name':name,'mimeType':mime,'bufferView':view});t=len(asset['textures']);asset['textures'].append({'sampler':0,'source':i});return t
for m in asset['materials']:
    if m.get('name')=='Hair':
        p=m['pbrMetallicRoughness'];p['baseColorTexture']={'index':texture('Original dark hair-fibre color',hair,'image/jpeg')};p['baseColorFactor']=[1,1,1,1];p['roughnessFactor']=.83;p['metallicFactor']=0;m['normalTexture']={'index':texture('Original hair fibre micro-normal',normals(height,7.5),'image/jpeg'),'scale':.75}
    elif m.get('name')=='Skin':m['normalTexture']={'index':texture('Original subtle skin pore normal',skin,'image/jpeg'),'scale':.12}
asset['buffers'][0]['byteLength']=len(binary);binary.extend(b'\0'*((-len(binary))%4));header=json.dumps(asset,separators=(',',':')).encode();header+=b' '*((-len(header))%4)
with open(sys.argv[2],'wb') as f:
    f.write(struct.pack('<4sII',magic,version,12+8+len(header)+8+len(binary)));f.write(struct.pack('<II',len(header),0x4e4f534a));f.write(header);f.write(struct.pack('<II',len(binary),0x004e4942));f.write(binary)
