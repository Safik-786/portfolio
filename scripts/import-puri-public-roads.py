"""Extract public OSM road geometry; no user/contributor information.
Usage: python scripts/import-puri-public-roads.py puri.osm output.json
Source: https://api.openstreetmap.org/api/0.6/map?bbox=85.78,19.78,85.89,19.86
"""
import json, sys, xml.etree.ElementTree as ET
from pathlib import Path
root=ET.parse(sys.argv[1]).getroot()
nodes={n.attrib['id']:[float(n.attrib['lat']),float(n.attrib['lon'])] for n in root.findall('node')}
classes={'trunk','primary','secondary','tertiary','trunk_link','primary_link','secondary_link','tertiary_link','unclassified'}
roads=[];used=set();water=[];parking=[];buildings=[];temple=None
for w in root.findall('way'):
 t={a.attrib['k']:a.attrib['v'] for a in w.findall('tag')}
 ids=[a.attrib['ref'] for a in w.findall('nd')]
 if len(ids)<2 or not all(n in nodes for n in ids):continue
 wid=w.attrib['id']
 if wid=='90630369':temple=[nodes[n] for n in ids]
 if t.get('building') not in (None,'no','construction','roof') and len(ids)>=4 and ids[0]==ids[-1]:
  # Public building massing, never addresses/names/occupants.
  pts=[nodes[n] for n in ids[:-1]]
  if len(pts)>=3 and len(pts)<=80:
   buildings.append({'id':wid,'points':pts,'levels':t.get('building:levels','')})
 if t.get('amenity')=='parking' and t.get('access') not in ('private','no'):
  parking.append({'id':wid,'name':t.get('name','Public parking area'),'points':[nodes[n] for n in ids]})
 if t.get('natural')=='coastline' or wid=='111811811':
  water.append({'id':wid,'kind':'coast' if t.get('natural')=='coastline' else 'river','name':t.get('name',''),'points':[nodes[n] for n in ids]})
 if t.get('highway') not in classes:continue
 if any(t.get(k) in ('no','private') for k in ('access','motor_vehicle','motorcar')):continue
 direction=-1 if t.get('oneway')=='-1' else 1 if t.get('oneway') in ('yes','1','true') or t.get('junction')=='roundabout' else 0
 # Retain full connected OSM ways crossing the requested bbox.
 roads.append({'id':wid,'name':t.get('name') or t.get('ref') or '', 'class':t['highway'],'direction':direction,'bridge':t.get('bridge','no')!='no','nodes':ids})
 used.update(ids)
anchors={'temple-road':{'node':'570577093','name':'Jagannath Temple approach'},'beach':{'node':'8108050748','name':'Golden Beach · VIP Road'},'west':{'node':'8087486747','name':'Western beach · Ring Road'},'east':{'node':'480974265','name':'Eastern beach · Marine Drive'},'bypass':{'node':'8076846327','name':'Baliguali · NH316'},'highway':{'node':'7897032378','name':'NH316 northbound'},'grand':{'node':'569928563','name':'Grand Road'},'gateway':{'node':'5810079833','name':'Ring Road · NH316 junction'},'setu':{'node':'11779980271','name':'Shree Setu parking approach'}}
assert temple and all(a['node'] in used for a in anchors.values())
# Keep only the mapped streetscape near the road network, with bounded
# geometry and no data unrelated to the geographic preview.
import math, collections
def local(p):return (p[1]*104635,p[0]*111195)
grid=collections.defaultdict(list)
for r in roads:
 for a,b in zip(r['nodes'],r['nodes'][1:]):
  x,z=local(nodes[a]);u,v=local(nodes[b])
  for gx in range(math.floor(min(x,u)/100),math.floor(max(x,u)/100)+1):
   for gz in range(math.floor(min(z,v)/100),math.floor(max(z,v)/100)+1):grid[(gx,gz)].append((x,z,u,v))
def clearance(x,z):
 best=1e9
 for dx in [-1,0,1]:
  for dz in [-1,0,1]:
   for a,b,c,d in grid.get((math.floor(x/100)+dx,math.floor(z/100)+dz),[]):
    xx=c-a;zz=d-b;t=max(0,min(1,((x-a)*xx+(z-b)*zz)/(xx*xx+zz*zz or 1)))
    best=min(best,math.hypot(x-a-xx*t,z-b-zz*t))
 return best
tp=[local(p) for p in temple];tx=[a for a,b in tp];tz=[b for a,b in tp]
selected=[]
for b in buildings:
 pts=[local(p) for p in b['points']];x=sum(p[0] for p in pts)/len(pts);z=sum(p[1] for p in pts)/len(pts)
 if min(tx)-15<x<max(tx)+15 and min(tz)-15<z<max(tz)+15:continue
 dist=clearance(x,z)
 if 7<dist<65 and min(clearance(*q) for q in pts)>5.5:
  try:h=max(3,min(30,float(b['levels'])*3.1))
  except:h=4.2+(int(b['id'])%5)*1.45
  selected.append((dist,{'id':b['id'],'points':b['points'],'height':round(h,1)}))
buildings=[b for _,b in sorted(selected,key=lambda x:x[0])[:1100]]

target=Path(sys.argv[2])
ordered=sorted(used,key=int);mid=len(ordered)//2
def write(path,data):
 with path.open('w') as f:json.dump(data,f,separators=(',',':'))
write(target,{'source':'OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright','bounds':[19.78,85.78,19.86,85.89],'roads':roads,'anchors':anchors,'templeFootprint':temple,'water':water,'parking':parking})
write(target.with_name('puriNodesA.json'),{k:nodes[k] for k in ordered[:mid]})
write(target.with_name('puriNodesB.json'),{k:nodes[k] for k in ordered[mid:]})
write(target.with_name('puriBuildings.json'),buildings)

print(len(roads),'ways,',len(used),'nodes,',len(buildings),'street buildings')
