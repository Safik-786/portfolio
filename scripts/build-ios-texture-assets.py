"""Produce memory-bounded GLBs without changing geometry, rig, or animations."""
from pathlib import Path
import io, json, struct
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]/'src/three-world/assets'
LIMITS={'realistic-man':768,'potted-polyhaven':512,'potted-kentia':512,'palm-coastal':512,'hedge':512,'street-tree':512,'tea':512}
def aligned(n): return (n+3)&~3
def generate(name,limit):
    src=ROOT/(name+'.glb'); raw=src.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    d=json.loads(raw[20:20+size]); bv=d['bufferViews']; start=28+size
    original=raw[start:start+d['buffers'][0]['byteLength']]
    changes=[]; old_pixels=new_pixels=0
    for image in d['images']:
        view=bv[image['bufferView']]; assert view['buffer']==0
        off=view.get('byteOffset',0); n=view['byteLength']
        im=Image.open(io.BytesIO(original[off:off+n])); old_pixels+=im.width*im.height
        if max(im.size)>limit:
            fmt=im.format
            im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
            out=io.BytesIO(); im.save(out,format=fmt,**({'quality':85,'optimize':True} if fmt=='JPEG' else {}))
            changes.append((off,aligned(off+n),out.getvalue(),image['bufferView']))
        new_pixels+=im.width*im.height
    data=bytearray(); cursor=0; shifts=[]; modified=set()
    for off,end,blob,i in sorted(changes):
        assert off>=cursor and off%4==0
        data.extend(original[cursor:off]); new_off=len(data)
        data.extend(blob);data.extend(b'\0'*(aligned(len(data))-len(data)))
        bv[i]['byteOffset']=new_off;bv[i]['byteLength']=len(blob)
        modified.add(i);shifts.append((off,end,len(data)-end));cursor=end
    data.extend(original[cursor:])
    def adjust(record):
        if record['buffer']!=0:return
        off=record.get('byteOffset',0);length=record['byteLength'];shift=0
        for a,b,s in shifts:
            assert off+length<=a or off>=b, 'image overlaps non-image data'
            if off>=b:shift=s
        record['byteOffset']=off+shift
        assert original[off:off+length]==data[off+shift:off+shift+length]
    for i,v in enumerate(bv):
        if i not in modified:adjust(v)
        ext=v.get('extensions',{}).get('EXT_meshopt_compression')
        if ext:adjust(ext)
    d['buffers'][0]['byteLength']=len(data)
    js=json.dumps(d,separators=(',',':')).encode();js+=b' '*(aligned(len(js))-len(js))
    data.extend(b'\0'*(aligned(len(data))-len(data)))
    output=struct.pack('<4sII',b'glTF',2,28+len(js)+len(data))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
    (ROOT/(name+'-ios.glb')).write_bytes(output)
    print(name, f'{old_pixels*4/1048576:.1f} -> {new_pixels*4/1048576:.1f} MiB decoded RGBA; {len(raw)/1048576:.2f} -> {len(output)/1048576:.2f} MiB GLB')
for name,limit in LIMITS.items():generate(name,limit)
