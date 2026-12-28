"""Create a relaxed formal button-up and black tie from the character's own skinned body.
The source is a clothed-at-the-waist adult avatar with arms/torso exposed in the build input.
Only the finished clothed character is shipped. Every vertex inherits the original skin weights.
Usage: python formal-developer-shirt.py source.glb matching-collar-reference.glb finished.glb
"""
import io,json,struct,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
with open(sys.argv[1],'rb') as f:
    magic,version,_=struct.unpack('<4sII',f.read(12));n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));raw=f.read(n)
binary=bytearray(raw);types={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'};dims={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n=dims[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(raw,dtype=types[a['componentType']],count=a['count']*n,offset=off).reshape(-1,n).copy()
def append_view(data,target=None):
    binary.extend(b'\0'*((-len(binary))%4));v={'buffer':0,'byteOffset':len(binary),'byteLength':len(data)}
    if target:v['target']=target
    i=len(j['bufferViews']);j['bufferViews'].append(v);binary.extend(data);return i
def append(a,kind,comp,target=34962):
    a=np.ascontiguousarray(a,dtype=types[comp]);v=append_view(a.tobytes(),target);entry={'bufferView':v,'componentType':comp,'count':len(a),'type':kind}
    if kind=='VEC3' and comp==5126:entry.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    i=len(j['accessors']);j['accessors'].append(entry);return i
def image_texture(img,name,mime='image/png'):
    out=io.BytesIO();img.save(out,'PNG' if mime=='image/png' else 'JPEG',quality=93,optimize=True);v=append_view(out.getvalue());i=len(j['images']);j['images'].append({'name':name,'mimeType':mime,'bufferView':v});t=len(j['textures']);j['textures'].append({'source':i,'sampler':0});return t
# A neutral, fine vertical rib-knit, matching the user's cream-white crew neck.
size=1024;y,x=np.mgrid[:size,:size];rib=np.sin(x*2*np.pi/8);shade=np.clip(246+.6*rib,0,255);fabric=np.uint8(np.stack((shade,shade-1,shade-4),axis=-1));canvas=Image.fromarray(fabric)
normal=np.uint8(np.stack((128+4*np.cos(x*2*np.pi/8),np.full_like(x,128),np.full_like(x,253)),axis=-1));ntex=image_texture(Image.fromarray(normal),'Fine woven cotton normal','image/jpeg');plain=image_texture(canvas,'White cotton','image/jpeg')
# A subtle button placket down the centre; the tie overlaps the upper buttons.
print_canvas=canvas.copy();d=ImageDraw.Draw(print_canvas)
d.rectangle((497,0,527,1024),fill=(243,243,240));d.line((498,0,498,1024),fill=(211,212,209),width=2);d.line((526,0,526,1024),fill=(227,228,224),width=2)
for by in (125,300,475,650,825,997):d.ellipse((509,by-5,517,by+4),fill=(225,225,220),outline=(190,191,187))
printed=image_texture(print_canvas,'White front button placket','image/jpeg')
def material(name,tex):
    i=len(j['materials']);j['materials'].append({'name':name,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'baseColorTexture':{'index':tex},'metallicFactor':0,'roughnessFactor':.94},'normalTexture':{'index':ntex,'scale':.25},'doubleSided':True});return i
mat_plain=material('Relaxed white formal shirt',plain);mat_print=material('Formal button placket',printed)
# Glasses must be clear prescription-style, not tinted sunglasses.
for m in j['materials']:
    if m.get('name')=='Sunglasses frame':m['name']='Matte black eyeglass frames';m['pbrMetallicRoughness'].update(baseColorFactor=[.006,.006,.007,1],metallicFactor=.06,roughnessFactor=.48)
    elif m.get('name')=='Sunglasses lenses':m['name']='Clear eyeglass lenses';m['pbrMetallicRoughness'].update(baseColorFactor=[.88,.94,1,.065],metallicFactor=0,roughnessFactor=.09);m['alphaMode']='BLEND';m['doubleSided']=True
skin=next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name']=='Skin');A={k:read(v) for k,v in skin['attributes'].items()};p=A['POSITION'];norm=A['NORMAL'];tri=read(skin['indices']).reshape(-1,3);c=p[tri].mean(axis=1);nn=norm[tri].mean(axis=1)
# Character's rest shoulder/wrist positions are from the generated rig. Select torso and both sleeves without hands or head.
# Torso base is just inside the jeans waistband. A crew collar scoops a little lower in front.
xx=np.abs(c[:,0]);yy=c[:,1];zz=c[:,2];torso=(xx<.255)&(yy>.96)&(yy<1.565)
neck_open=(xx<.082)&(yy>np.where(zz>.025,1.445,1.49)); # Neck is clipped continuously below, not by removing entire faces.
elbow=np.array([.38175,1.23155,.01467]);wrist=np.array([.51485,1.10453,.20359]);fore=wrist-elbow;sp=np.column_stack((xx,yy,zz));along=((sp-elbow)@fore)/(fore@fore)
arm=(xx>.16)&(yy>1.02)&(yy<1.565)&(along<.93)&(xx<.56)
select=torso|arm
# Only frontal chest triangles use the print. The sleeves and back have clean rib-knit material.
front=select&(nn[:,2]>.24)&(xx<.222)&(yy>1.025)&(yy<1.46)
print('long-sleeve surface triangles',int(select.sum()),'printed front',int(front.sum()));assert select.sum()>900 and front.sum()>100
# Regular fit rather than a muscular compression top: modest material ease around torso and arms.
position=p.copy();torso_vertex=np.abs(p[:,0])<.245;ease=np.where(torso_vertex,.018,.012).astype(np.float32);position+=norm*ease[:,None]
# Slight extra room across the lower sides, with the true skin weights kept intact.
def neck_cut(v):
    return min(1.565,1.507+.044*(abs(v[0])/.074)**2.6+.018*np.clip((.025-v[2])/.080,0,1))-v[1]
def skin_mix(j1,w1,j2,w2,t):
    acc={}
    for joint,weight,f in [(j1,w1,1-t),(j2,w2,t)]:
        for q,w in zip(joint,weight):acc[int(q)]=acc.get(int(q),0)+float(w)*f
    top=sorted(acc.items(),key=lambda z:-z[1])[:4];q=np.zeros(4,dtype=j1.dtype);w=np.zeros(4,dtype=np.float32)
    for k,(a,b) in enumerate(top):q[k]=a;w[k]=b
    w/=max(w.sum(),1e-8);return q,w
def vertex(i):return (p[i].copy(),norm[i].copy(),A['JOINTS_0'][i].copy(),A['WEIGHTS_0'][i].copy())
def interpolate(a,b,t):
    q,w=skin_mix(a[2],a[3],b[2],b[3],t);return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,q,w)
front_surface=[]
for selected,mat,printed_part in [(select&~front,mat_plain,False),(front,mat_print,True)]:
    positions=[];normals=[];uv=[];joints=[];weights=[];idx=[]
    for original in tri[selected]:
        polygon=[vertex(int(i)) for i in original];clipped=[]
        for a,b in zip(polygon,polygon[1:]+polygon[:1]):
            sa,sb=neck_cut(a[0]),neck_cut(b[0]);inside_a=sa>=0;inside_b=sb>=0
            if inside_a:clipped.append(a)
            if inside_a!=inside_b:clipped.append(interpolate(a,b,sa/(sa-sb)))
        if len(clipped)<3:continue
        base=len(positions)
        for v,n,ji,we in clipped:
            n=n/max(np.linalg.norm(n),1e-9)
            # Regular-fit knit: hang from the chest, not the body's waist/muscles.
            ease=.022 if abs(v[0])<.245 else .018;pos=v+n*ease
            if abs(v[0])<.225 and 1.055<v[1]<1.395:
                y=float(v[1]);upper=np.clip((1.395-y)/.100,0,1);upper=upper*upper*(3-2*upper)
                # A nearly straight torso envelope, no V-shaped taper.
                rx=.184+.006*np.clip((y-1.1)/.22,0,1);rz=.135;cz=.035;dx=pos[0];dz=pos[2]-cz;dist=np.sqrt((dx/rx)**2+(dz/rz)**2)
                if .10<dist<1:pos[0]=dx*(1+(1/dist-1)*upper);pos[2]=cz+dz*(1+(1/dist-1)*upper)
                ell=np.array([pos[0]/(rx*rx),0,(pos[2]-cz)/(rz*rz)],np.float32);ell/=max(np.linalg.norm(ell),1e-9);n=n*(1-.72*upper)+ell*(.72*upper);n/=max(np.linalg.norm(n),1e-9)
            positions.append(pos);normals.append(n);joints.append(ji);weights.append(we)
            if printed_part:uv.append(((v[0]+.222)/.444,(1.46-v[1])/.435))
            else:uv.append((v[0]*2.9,-v[1]*2.9))
        for k in range(1,len(clipped)-1):idx.extend([base,base+k,base+k+1])
    positions=np.array(positions,np.float32);normals=np.array(normals,np.float32)
    if printed_part:front_surface=positions.copy()
    attrs={'POSITION':append(positions,'VEC3',5126),'NORMAL':append(normals,'VEC3',5126),'TEXCOORD_0':append(np.array(uv,np.float32),'VEC2',5126)}
    for k,data in [('JOINTS_0',joints),('WEIGHTS_0',weights)]:
        a=j['accessors'][skin['attributes'][k]];attrs[k]=append(np.array(data),a['type'],a['componentType'])
    zero=append(np.zeros_like(positions),'VEC3',5126);j['meshes'][0]['primitives'].append({'material':mat,'attributes':attrs,'indices':append(np.array(idx,dtype=np.uint32),'SCALAR',5125,34963),'mode':4,'targets':[{'POSITION':zero} for _ in skin['targets']]})
# Smooth the cut neckline and cuffs with skinned rib bindings, and continue
# the shirt over the jeans waistband with a tailored, untucked hem.
N=64
skin_ids=np.unique(tri);skin_pos=p[skin_ids];hip_joint=next(k for k,i in enumerate(j['skins'][0]['joints']) if j['nodes'][i].get('name')=='Hips')
def band(rows,kind):
    points=np.array([pt for row in rows for pt in row],dtype=np.float32);normal=np.zeros_like(points);faces=[];UV=[]
    for row in range(len(rows)):
        for k in range(N):
            UV.append((k/N,row/(len(rows)-1)))
            if row+1<len(rows):
                a=row*N+k;b=row*N+(k+1)%N;c=a+N;d=b+N;faces.extend([[a,c,b],[b,c,d]])
    for a,b,c in faces:
        v=np.cross(points[b]-points[a],points[c]-points[a]);normal[a]+=v;normal[b]+=v;normal[c]+=v
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-8)
    # Outward normals are essential to avoid dark seams, especially at the collar.
    if np.mean(np.sum(normal[:N,[0,2]]*(points[:N,[0,2]]-np.array([0,.025])),axis=1))<0 and kind!='cuff':normal=-normal;faces=[[a,c,b] for a,b,c in faces]
    JJ=[];WW=[]
    for row,pt in enumerate(points):
        i=skin_ids[np.argmin(np.sum((skin_pos-pt)**2,axis=1))];joint=A['JOINTS_0'][i].copy();weight=A['WEIGHTS_0'][i].copy()
        if kind=='hem':
            t=(row//N)/(len(rows)-1);acc={int(a):float(b)*(1-t*.92) for a,b in zip(joint,weight) if b>0};acc[hip_joint]=acc.get(hip_joint,0)+t*.92;top=sorted(acc.items(),key=lambda z:-z[1])[:4];joint=np.zeros(4,dtype=joint.dtype);weight=np.zeros(4,dtype=np.float32)
            for k,(a,b) in enumerate(top):joint[k]=a;weight[k]=b
            weight/=max(weight.sum(),1e-8)
        JJ.append(joint);WW.append(weight)
    attrs={'POSITION':append(points,'VEC3',5126),'NORMAL':append(normal,'VEC3',5126),'TEXCOORD_0':append(np.array(UV,dtype=np.float32),'VEC2',5126)}
    for name,data in [('JOINTS_0',JJ),('WEIGHTS_0',WW)]:attrs[name]=append(np.array(data),'VEC4',j['accessors'][skin['attributes'][name]]['componentType'])
    z=append(np.zeros_like(points),'VEC3',5126);j['meshes'][0]['primitives'].append({'material':mat_plain,'attributes':attrs,'indices':append(np.array(faces,dtype=np.uint16).flatten(),'SCALAR',5123,34963),'mode':4,'targets':[{'POSITION':z} for _ in skin['targets']]})
a=np.arange(N)*2*np.pi/N
# Wide enough to conceal the triangle-cut edge, with a clean crew-shaped inner rim.
neck=[]
for t in [0,.16,.65,1]:
    rx=.079+.045*t;rz=.054+.047*t;front=np.maximum(0,np.cos(a));back=np.maximum(0,-np.cos(a));y=1.505-.046*front+.006*back-.037*t
    neck.append(np.column_stack((rx*np.sin(a),y,.023+rz*np.cos(a))))
# Bridge the shoulder-to-collar transition. The folded collar overlays this thin white fabric.
band(neck,'neck')
hem=[]
for t in np.linspace(0,1,7):
    rx=.184+.005*t;rz=.135+.003*t;cy=.035-.012*t;y=1.137-.148*t+.004*np.cos(2*a)
    hem.append(np.column_stack((rx*np.sin(a),y,cy+rz*np.cos(a))))
band(hem,'hem')
# Remove only the top waistband triangles that remain completely inside the
# shirt. The visible denim starts below the hem; this prevents poke-through.
for jeans in j['meshes'][0]['primitives']:
    if j['materials'][jeans['material']]['name'] not in ('Baggy jeans','Trousers'):continue
    # All original denim primitives still reference the source buffer.
    vertices=read(jeans['attributes']['POSITION']);tris=read(jeans['indices']).reshape(-1,3)
    remaining=tris[vertices[tris,1].mean(axis=1)<=1.042]
    if len(remaining):jeans['indices']=append(remaining.astype(np.uint32).flatten(),'SCALAR',5125,34963)
    else:jeans['indices']=append(np.array([0,0,0],dtype=np.uint32),'SCALAR',5125,34963)

for side in [-1,1]:
    e=elbow.copy();w=wrist.copy();e[0]*=side;w[0]*=side;axis=w-e;unit=axis/np.linalg.norm(axis);u=np.cross(unit,[0,1,0]);u/=np.linalg.norm(u);v=np.cross(unit,u);rows=[]
    for t in [.86,.93,.99]:
        center=e+axis*t;r=.040-.006*(t-.86)/.13;rows.append(center+np.outer(np.cos(a),u)*r+np.outer(np.sin(a),v)*r*.88)
    band(rows,'cuff')
# Recover the matching sculpted dress-shirt collar (not the truncated under-jacket
# tie). The collar reference is the SAME character, with the same rig and body.
with open(sys.argv[2],'rb') as f:
    f.read(12);n,_=struct.unpack('<II',f.read(8));ref=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));refbuf=f.read(n)
def rread(i):
    a=ref['accessors'][i];v=ref['bufferViews'][a['bufferView']];n=dims[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(refbuf,dtype=types[a['componentType']],count=a['count']*n,offset=o).reshape(-1,n).copy()
assert [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]==[ref['nodes'][i]['name'] for i in ref['skins'][0]['joints']]
collar=next(p for p in ref['meshes'][0]['primitives'] if ref['materials'][p['material']]['name']=='Shirt and tie');ca={k:rread(v) for k,v in collar['attributes'].items()};ct=rread(collar['indices']).reshape(-1,3);cc=ca['POSITION'][ct].mean(1);cu=ca['TEXCOORD_0'][ct].mean(1)
tex=ref['materials'][collar['material']]['pbrMetallicRoughness']['baseColorTexture']['index'];im=ref['images'][ref['textures'][tex]['source']];bv=ref['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0);picture=np.array(Image.open(io.BytesIO(refbuf[o:o+bv['byteLength']])).convert('RGB'));hh,ww=picture.shape[:2];brightness=picture[np.clip((cu[:,1]*hh).astype(int),0,hh-1),np.clip((cu[:,0]*ww).astype(int),0,ww-1)].mean(1)
selected=ct[(brightness>150)&(cc[:,1]>1.38)&(np.abs(cc[:,0])<.15)&((cc[:,1]>1.416)|(np.abs(cc[:,0])>.035))];vi,ix=np.unique(selected.flatten(),return_inverse=True);assert 200<len(selected)<1500
cp=ca['POSITION'][vi].copy();cn=ca['NORMAL'][vi];cp+=cn*.006
# A clear, slightly raised collar sits above the relaxed shirt, not below it.
cp[:,2]+=np.where(cp[:,2]>.055,.010,0);attrs={'POSITION':append(cp,'VEC3',5126),'NORMAL':append(cn,'VEC3',5126),'TEXCOORD_0':append(ca['TEXCOORD_0'][vi],'VEC2',5126)}
for k in ['JOINTS_0','WEIGHTS_0']:attrs[k]=append(ca[k][vi],'VEC4',ref['accessors'][collar['attributes'][k]]['componentType'])
zero=append(np.zeros_like(cp),'VEC3',5126);j['meshes'][0]['primitives'].append({'material':mat_plain,'attributes':attrs,'indices':append(ix.astype(np.uint16),'SCALAR',5123,34963),'mode':4,'targets':[{'POSITION':zero} for _ in skin['targets']]})
# A full-length original black silk tie, formed over the actual shirt surface
# with a centre crease, triangular knot and body-specific skin weights.
tie_mat=len(j['materials']);j['materials'].append({'name':'Black silk necktie','pbrMetallicRoughness':{'baseColorFactor':[.008,.009,.011,1],'metallicFactor':.04,'roughnessFactor':.63},'doubleSided':True})
rows=[(1.509,.019),(1.479,.026),(1.447,.013),(1.414,.013),(1.37,.016),(1.32,.020),(1.27,.025),(1.22,.033),(1.17,.038),(1.12,.042),(1.09,.043),(1.055,.001)]
ps=[];ns=[];uv=[];jj=[];ww=[];faces=[]
for row,(y,half) in enumerate(rows):
    # Interpolated frontal clearance, plus a tiny ridge along the silk fold.
    nearby=front_surface[(np.abs(front_surface[:,0])<.085)&(np.abs(front_surface[:,1]-y)<.035)]
    z=max(.145,float(np.max(nearby[:,2]))+.008) if len(nearby) else (.115 if y>1.46 else .163)
    if y>=1.437:z=max(.132,min(.163,z))
    for column,sx in enumerate([-1,0,1]):
        point=np.array([half*sx,y,z+(.004 if column==1 else 0)],np.float32);ps.append(point);ns.append([0,0,1]);uv.append([column/2,row/(len(rows)-1)]);ii=skin_ids[np.argmin(np.sum((skin_pos-point)**2,axis=1))];jj.append(A['JOINTS_0'][ii]);ww.append(A['WEIGHTS_0'][ii])
    if row+1<len(rows):
        for col in [0,1]:a=row*3+col;b=a+1;c=a+3;d=c+1;faces.extend([[a,c,b],[b,c,d]])
ps=np.array(ps,np.float32);attrs={'POSITION':append(ps,'VEC3',5126),'NORMAL':append(np.array(ns,np.float32),'VEC3',5126),'TEXCOORD_0':append(np.array(uv,np.float32),'VEC2',5126)}
for k,data in [('JOINTS_0',jj),('WEIGHTS_0',ww)]:attrs[k]=append(np.array(data),'VEC4',j['accessors'][skin['attributes'][k]]['componentType'])
zero=append(np.zeros_like(ps),'VEC3',5126);j['meshes'][0]['primitives'].append({'material':tie_mat,'attributes':attrs,'indices':append(np.array(faces,dtype=np.uint16).flatten(),'SCALAR',5123,34963),'mode':4,'targets':[{'POSITION':zero} for _ in skin['targets']]})
j['buffers'][0]['byteLength']=len(binary);binary.extend(b'\0'*((-len(binary))%4));js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
with open(sys.argv[3],'wb') as f:
    f.write(struct.pack('<4sII',magic,version,12+8+len(js)+8+len(binary)));f.write(struct.pack('<II',len(js),0x4e4f534a));f.write(js);f.write(struct.pack('<II',len(binary),0x004e4942));f.write(binary)
