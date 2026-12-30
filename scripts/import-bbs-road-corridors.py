"""Generate public arterial roads from OSM API bbox exports.
Usage: python scripts/import-bbs-road-corridors.py output.json input.osm ...
Geometry © OpenStreetMap contributors, ODbL 1.0.
"""
import xml.etree.ElementTree as ET
import math,json,sys,collections,heapq
nodes={}; ways={}
for f in sys.argv[2:]:
 root=ET.parse(f).getroot()
 for n in root.findall('node'):nodes[n.attrib['id']]=[float(n.attrib['lat']),float(n.attrib['lon'])]
 for w in root.findall('way'):
  tags={t.attrib['k']:t.attrib['v'] for t in w.findall('tag')}
  ways[w.attrib['id']]=(tags,[n.attrib['ref'] for n in w.findall('nd')])
major={'trunk','primary','secondary','tertiary','motorway','trunk_link','primary_link','secondary_link','tertiary_link','motorway_link'}
blocked={'private','no','customers','permit','agricultural','forestry'}
def dist(a,b):return math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*104600)
# Include public service/local approaches at named junctions and both mall/terminal estates.
centers=[(20.2953,85.8572),(20.2914,85.8565),(20.2666,85.8431),(20.2561,85.8419),(20.2715,85.7952),(20.263,85.7908),(20.252,85.7848),(20.287,85.856)]
out=[]
for wid,(t,ns) in ways.items():
 kind=t.get('highway')
 if kind not in major|{'service','residential','unclassified','living_street'} or any(t.get(k) in blocked for k in ['access','vehicle','motor_vehicle','motorcar']):continue
 if not all(i in nodes for i in ns): continue
 if kind not in major and not any(dist(nodes[i],p)<260 for i in ns for p in centers):continue
 points=[nodes[i] for i in ns]
 if len(points)<2:continue
 out.append({'id':wid,'kind':kind,'name':t.get('name',''),'ref':t.get('ref',''),'bridge':t.get('bridge')=='yes','layer':t.get('layer','0'),'oneway':t.get('oneway') in ['yes','1','-1'],'lanes':t.get('lanes',''),'width':t.get('width',''),'junction':t.get('junction',''),'nodes':ns,'points':points})
with open(sys.argv[1],'w') as f:json.dump({'source':'© OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright','date':'2026-12-30','ways':out},f,separators=(',',':'),ensure_ascii=False)
print(len(out),'ways;',sum(len(w['points'])-1 for w in out),'edges')
