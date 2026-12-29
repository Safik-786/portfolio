"""Build one continuous Puri–Bhubaneswar railway alignment from OSM.

Usage: python scripts/import-puri-bhubaneswar-rail-osm.py <overpass.json> <output.json>
The Overpass query (WGS84, rail only):
[out:json][timeout:90];
(
 way["railway"="rail"](19.78,85.64,20.29,85.89);
 node["railway"~"^(station|halt|stop|junction)$"](19.78,85.64,20.29,85.89);
 nwr["public_transport"="station"]["train"="yes"](19.78,85.64,20.29,85.89);
);
out body; >; out skel qt;
No active rail operations, actual live timetables or third-track claims.
"""
import heapq
import json
import math
import sys

data = json.load(open(sys.argv[1], encoding='utf8'))
elements = data['elements']
nodes = {e['id']:(e['lat'],e['lon']) for e in elements if e['type']=='node'}
# Station names/codes, engineering chainage in km, type per East Coast Railway
# rail map (2022 edition). Rail map is not an assertion of present stops.
station_defs = [
 ('PURI','Puri',498.891,'terminal'),
 ('MLT','Malatipatpur',491.768,'station'),
 ('JKDP','Janakideipur',488.822,'halt'),
 ('SIL','Sakhi Gopal',482.721,'station'),
 ('BRST','Bir Purushottampur',477.159,'station'),
 ('JPRD','Jenapur Road',473.535,'halt'),
 ('DEG','Delang',470.633,'station'),
 ('KASR','Kanas Road',466.788,'station'),
 ('MWQ','Motari Halt',463.500,'halt'),
 ('HPGM','Haripurgram Junction',458.000,'halt'),
 ('KUR','Khurda Road Junction',455.340,'junction'),
 ('RTN','Retang',447.880,'station'),
 ('SRKT','Sarkantara',443.200,'blockHalt'),
 ('LGTR','Lingaraj Temple Road',440.917,'halt'),
 ('BBS','Bhubaneswar',436.280,'terminal')
]
station_nodes = {e['tags']['ref']:e for e in elements if e['type']=='node' and
                 e.get('tags',{}).get('railway') in ('station','halt') and 'ref' in e.get('tags',{})}
origin = (19.8133408,85.8074634) # same as project's measured NH316 dataset
R = 6371008.8
def to_xy(latlon):
 lat,lon=latlon
 return (math.radians(lon-origin[1])*R*math.cos(math.radians(origin[0])), -math.radians(lat-origin[0])*R)
xy = {nid:to_xy(latlon) for nid,latlon in nodes.items()}
ways = {}
edges = []
for e in elements:
 tags=e.get('tags',{})
 if e['type']!='way' or tags.get('railway')!='rail' or tags.get('service') in ('siding','spur','yard') or tags.get('disused')=='yes':
  continue
 ways[e['id']]=tags
 for a,b in zip(e['nodes'],e['nodes'][1:]):
  if a in xy and b in xy and a!=b:
   weight=math.dist(xy[a],xy[b])
   if weight>0:edges.append((a,b,weight,e['id']))
def projection(p,a,b):
 dx,dy=b[0]-a[0],b[1]-a[1]
 t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy or 1)))
 x,y=a[0]+t*dx,a[1]+t*dy
 return math.hypot(p[0]-x,p[1]-y),t,(x,y)

# Puri and Bhubaneswar terminal pins are typically beside the tracks. Work
# with the nearest point on actual mapped railway; add a station access point
# at that projection without fabricating a gap in the physical alignment.
# Prefer the main corridor over a mapped bypass; verify Khurda Road and
# every intermediate station by projection below. The closest track to
# the KUR station pin is a different through track; forcing it would
# introduce a large loop through Bhubaneswar and back.
anchors={}
splits={}
for code in ('PURI','BBS'):
 station=station_nodes[code]
 p=to_xy((station['lat'],station['lon']))
 d,t,index,point=min(((err,t,i,q) for i,(a,b,length,w) in enumerate(edges) for err,t,q in [projection(p,xy[a],xy[b])]),key=lambda tup:tup[0])
 anchor=-len(anchors)-1
 anchors[code]=anchor
 xy[anchor]=point
 a,b,_,_=edges[index]
 nodes[anchor]=(nodes[a][0]+(nodes[b][0]-nodes[a][0])*t,nodes[a][1]+(nodes[b][1]-nodes[a][1])*t)
 splits.setdefault(index,[]).append((t,anchor))
graph={}
def add(a,b,way,length):
 graph.setdefault(a,[]).append((b,length,way))
 graph.setdefault(b,[]).append((a,length,way))
for i,(a,b,length,way) in enumerate(edges):
 cuts=[(0,a),*sorted(splits.get(i,[])),(1,b)]
 for (u,na),(v,nb) in zip(cuts,cuts[1:]):add(na,nb,way,length*(v-u))
def path_between(start,end):
 q=[(0,start)];cost={start:0};prev={}
 while q:
  d,a=heapq.heappop(q)
  if d!=cost[a]:continue
  if a==end:break
  for b,w,way in graph.get(a,[]):
   # Follow the passenger corridor, not a named bypass. Small preference
   # for main line only where two equivalent paths share many switches.
   penalty=10 if 'Bypass' in ways[way].get('name','') else 1
   if d+w*penalty<cost.get(b,math.inf):
    cost[b]=d+w*penalty;prev[b]=(a,way);heapq.heappush(q,(cost[b],b))
 if end not in prev:raise ValueError('No connected path in mapped passenger railway')
 path=[end];wids=[]
 while path[-1]!=start:
  a,w=prev[path[-1]];wids.append(w);path.append(a)
 return list(reversed(path)),list(reversed(wids))
path,wids=path_between(anchors['PURI'],anchors['BBS'])
# Remove zero-length station splitting edge at an existing real point.
clean=[path[0]];edge_ways=[]
for i,nid in enumerate(path[1:]):
 if math.dist(xy[clean[-1]],xy[nid])<.001:continue
 clean.append(nid);edge_ways.append(wids[i])
path=clean
points=[xy[n] for n in path]
chain=[0]
for p,q in zip(points,points[1:]):chain.append(chain[-1]+math.dist(p,q))
stations=[]
for code,name,official,kind in station_defs:
 s=station_nodes[code]
 coords=(s['lat'],s['lon'])
 p=to_xy(coords)
 error,distance,index,t,proj=min(
  (err,chain[i]+f*(chain[i+1]-chain[i]),i,f,q)
  for i,(a,b) in enumerate(zip(points,points[1:]))
  for err,f,q in [projection(p,a,b)]
 )
 # Require all reference stations actually close to selected track and in
 # sequence, rather than merely nearest straight-line placement.
 if error>100:raise ValueError(f'{code} {error:.1f}m from actual railway')
 if stations and distance<=stations[-1]['distanceMeters']:raise ValueError(f'Station order mismatch at {code}')
 if abs(distance/1000-(498.891-official))>1.1:raise ValueError(f'Station chainage mismatch at {code}')
 stations.append({'code':code,'name':name,'type':kind,'osmNode':s['id'],
                  'lat':coords[0],'lon':coords[1],'officialChainageKm':official,
                  'officialDistanceKm':round(498.891-official,3),
                  'distanceMeters':round(distance,3),'trackErrorMeters':round(error,3)})
out={'source':'OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright',
     'osmDate':data.get('osm3s',{}).get('timestamp_osm_base'),
     'railMap':'https://eastcoastrail.indianrailways.gov.in/uploads/files/1654685338881-ECo%20Rail%20Map%20A3_22.pdf',
     'alignment':'A connected mapped railway track, Puri to Bhubaneswar through Khurda Road Junction. Three offset game tracks are fictional.',
     'origin':list(origin),'lengthMeters':round(chain[-1],3),'officialLengthKm':62.611,
     'wayIds':sorted(set(edge_ways)),'points':[[round(lat,8),round(lon,8)] for lat,lon in (nodes[n] for n in path)],'stations':stations}
with open(sys.argv[2],'w',encoding='utf8') as f:json.dump(out,f,separators=(',',':'),ensure_ascii=False)
print(f"{len(path)} connected points, {len(set(edge_ways))} OSM ways, {chain[-1]/1000:.3f}km")
for s in stations:print(s['code'],f"{s['distanceMeters']/1000:.3f}",s['officialDistanceKm'],f"{s['trackErrorMeters']:.1f}m")
