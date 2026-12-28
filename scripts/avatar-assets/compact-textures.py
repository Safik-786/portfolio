import struct,json,io,sys
from PIL import Image
src,dst=sys.argv[1:3];f=open(src,'rb');magic,version,total=struct.unpack('<4sII',f.read(12));n,t=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));raw=f.read(n)
normal={j['textures'][m['normalTexture']['index']]['source'] for m in j['materials'] if 'normalTexture' in m};replacements={}
for i,im in enumerate(j['images']):
 v=j['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);og=raw[off:off+v['byteLength']];img=Image.open(io.BytesIO(og));img.thumbnail((1536,1536),Image.Resampling.LANCZOS);o=io.BytesIO();alpha=img.convert('RGBA').getchannel('A').getextrema()[0]<255
 if not alpha and i not in normal:
  img.convert('RGB').save(o,'JPEG',quality=88,subsampling=0,optimize=True);mime='image/jpeg'
 else:
  img.save(o,'PNG',optimize=True);mime='image/png'
 if len(o.getvalue())<len(og):replacements[im['bufferView']]=o.getvalue();im['mimeType']=mime
out=bytearray()
for i,v in enumerate(j['bufferViews']):
 off=v.get('byteOffset',0);data=replacements.get(i,raw[off:off+v['byteLength']]);out.extend(b'\0'*((-len(out))%4));v['byteOffset']=len(out);v['byteLength']=len(data);out.extend(data)
j['buffers'][0]['byteLength']=len(out);out.extend(b'\0'*((-len(out))%4));js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
with open(dst,'wb') as f:f.write(struct.pack('<4sII',magic,version,12+8+len(js)+8+len(out)));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(out),0x004e4942));f.write(out)
