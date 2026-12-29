"""Derive public city and passenger-terminal approach roads from two OSM extracts. © OpenStreetMap contributors ODbL 1.0. Usage: python scripts/import-airport-public-osm.py central.xml east.xml output.json. No airside data exported."""
import xml.etree.ElementTree as ET,math,heapq,collections,json,sys
roots=[ET.parse(p).getroot()for p in sys.argv[1:3]]
N={n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon']),{t.attrib['k']:t.attrib['v']for t in n.findall('tag')}) for r in roots for n in r.findall('node')}
W={w.attrib['id']:({t.attrib['k']:t.attrib['v']for t in w.findall('tag')},[n.attrib['ref']for n in w.findall('nd')]) for r in roots for w in r.findall('way')}
R=6371008.8;origin=(19.8133408,85.8074634)
def pos(p):return (math.radians(p[1]-origin[1])*R*math.cos(math.radians(origin[0])),-math.radians(p[0]-origin[0])*R)
XY={k:pos(p)for k,p in N.items()}
cost={'motorway':1,'trunk':1,'primary':1,'secondary':1.03,'tertiary':1.10,'unclassified':1.17,'residential':1.25,'living_street':1.55,'service':1.5,'trunk_link':1.04,'primary_link':1.04,'secondary_link':1.08,'tertiary_link':1.12}
prohibited={'private','no','customers','permit','destination','agricultural','forestry'}
def accessible(t):return not any(t.get(k)in prohibited for k in ['access','vehicle','motor_vehicle','motorcar'])
public_forecourt={'26764962','315123462','315123463','315123464','315123465','741810439','741810441','741810443','741810444','742043010','742043017','742043018','874555167','874555168','896085782','1208791982','1208795189','1208795190','1209072898','896085792'}
G=collections.defaultdict(list);used=set()
for wid,(t,ns)in W.items():
 if t.get('highway')not in cost or not accessible(t):continue
 # Restrict airport vicinity to explicitly identified landside road approaches.
 if any(k in N and 20.2515<=N[k][0]<=20.257 and N[k][1]<85.8205 for k in ns) and wid not in public_forecourt:continue
 if t.get('service') in {'parking_aisle','driveway','emergency_access'}:continue
 for a,b in zip(ns,ns[1:]):
  if a not in XY or b not in XY or a==b:continue
  if not accessible(N[a][2]) or not accessible(N[b][2]):continue
  d=math.dist(XY[a],XY[b]);c=cost[t['highway']]
  if d<.01:continue
  # cost bias toward main arterial, not a claim of traffic timing
  if t.get('oneway') not in ['-1','reverse']:G[a].append((b,wid,d,c))
  if t.get('oneway') not in ['yes','1','true'] and t.get('junction') not in ['roundabout','circular']:G[b].append((a,wid,d,c))
  used.add(wid)
# Respect explicit ordinary no-turn/only-turn restrictions at mapped via nodes.
restrictions=collections.defaultdict(set)
for r in roots:
 for rel in r.findall('relation'):
  t={t.attrib['k']:t.attrib['v']for t in rel.findall('tag')}
  if t.get('type')!='restriction' or not t.get('restriction'):continue
  if any(x in t.get('except','').split(';')for x in ['motor_vehicle','motorcar']):continue
  m=collections.defaultdict(list)
  for child in rel.findall('member'):m[child.attrib.get('role')].append((child.attrib['type'],child.attrib['ref']))
  if len(m['via'])==1 and m['via'][0][0]=='node' and m['from'] and m['to']:
   for _,f in m['from']:
    for _,to in m['to']:restrictions[(m['via'][0][1],f)].add((t['restriction'],to))
def route(a,b):
 start=(a,None); q=[(0,start)];dist={start:0};prev={}
 while q:
  d,key=heapq.heappop(q)
  if dist[key]!=d:continue
  n,w0=key
  if n==b:break
  for o,w,x,c in G[n]:
   rr=restrictions.get((n,w0),[])
   if any(r.startswith('no_')and w==w1 for r,w1 in rr)or any(r.startswith('only_')and w!=w1 for r,w1 in rr):continue
   k=(o,w); val=d+x*c
   if val<dist.get(k,math.inf):
    dist[k]=val;prev[k]=(key,x);heapq.heappush(q,(val,k))
 else:raise ValueError((a,b,'no route'))
 result=[key];d=0
 while result[-1]!=start:
  k,l=prev[result[-1]];result.append(k);d+=l
 result.reverse()
 return d,[k[0]for k in result],[k[1]for k in result[1:]]

stops=[
 ('bhubaneswar-station','Bhubaneswar Railway Station · west forecourt','1051670110'),
 ('airport-square','Airport Square','6985770178'),
 ('biju-patnaik-airport','Biju Patnaik International Airport · Terminal 1 public frontage','12797216044'),
 ('airport-t2','Biju Patnaik International Airport · Terminal 2 public frontage','6946528637'),
 ('state-museum','Odisha State Museum · public frontage access road','1051670144')
]
defs={key:{'id':key,'name':name,'nodeId':node,'coordinates':list(N[node][:2])}for key,name,node in stops}
network={}
def leg(a,b):
 d,ns,ways=route(defs[a]['nodeId'],defs[b]['nodeId'])
 for p,q,w in zip(ns,ns[1:],ways):
  key=tuple(sorted((p,q)))+(w,);t=W[w][0]
  item=network.setdefault(key,{'wayId':w,'nodeIds':[p,q],'points':[list(N[p][:2]),list(N[q][:2])],
   'highway':t['highway'],'name':t.get('name'),'tags':{k:t[k]for k in ['lanes','width','surface','oneway','bridge','layer','ref','ref:old','junction','access','vehicle','motor_vehicle','motorcar']if k in t},'directions':[]})
  v=1 if item['nodeIds'][0]==p else -1
  if v not in item['directions']:item['directions'].append(v)
 return {'from':a,'to':b,'lengthMeters':round(d,3),'nodeIds':ns,'wayIdsPerEdge':ways,'points':[list(N[n][:2])for n in ns]}
def combine(parts):
 allnodes=[];edges=[];mark=[];chain=0
 for i,l in enumerate(parts):
  if i==0:mark.append({'id':l['from'],'distanceMeters':0})
  if allnodes and allnodes[-1]!=l['nodeIds'][0]:raise ValueError('Disconnected legs')
  allnodes.extend(l['nodeIds']if not allnodes else l['nodeIds'][1:]);edges.extend(l['wayIdsPerEdge'])
  chain+=l['lengthMeters'];mark.append({'id':l['to'],'distanceMeters':round(chain,3)})
 return {'lengthMeters':round(sum(math.dist(XY[a],XY[b])for a,b in zip(allnodes,allnodes[1:])),3),'nodeIds':allnodes,'wayIdsPerEdge':edges,'points':[list(N[n][:2])for n in allnodes],'stops':mark}
def coords(w):
 t,ns=W[w]
 return {'wayId':w,'tags':{k:t[k]for k in ['name','building','amenity','parking','access','highway','oneway','junction']if k in t},'nodeIds':ns,'points':[list(N[n][:2])for n in ns]}
def path(*ids):return combine([leg(a,b)for a,b in zip(ids,ids[1:])])
paths={'airport-tour':path('bhubaneswar-station','airport-square','biju-patnaik-airport','airport-t2'),
       'airport-to-station':path('airport-t2','bhubaneswar-station'),
       't1-to-station':path('biju-patnaik-airport','bhubaneswar-station'),
       'museum-to-airport':path('state-museum','airport-square','biju-patnaik-airport'),
       'airport-to-museum':path('airport-t2','state-museum')}
geo={'t1':{'footprint':coords('315123467'),'publicForecourt':coords('741810439'),'accessNote':'Mapped exterior service road alongside domestic terminal, not a separately marked taxi or dropoff bay.'},
 't2':{'footprint':coords('746487546'),'publicForecourt':coords('742043017'),'accessNote':'Mapped exterior service road alongside international terminal, not a separately marked taxi or dropoff bay.'},
 'linkBuilding':coords('1337061336'),
 'surfaceParking':[coords(w)for w in ['315236390','896085790','896085791','1382221114']],
 'square':[coords(w)for w in ['746487555','1209136359','1209136371','1209136360']]}
out={'source':'OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright','sourceBBoxes':[[85.796,20.245,85.825,20.288],[85.823,20.245,85.849,20.288]],'sourceDate':'2026-12-29','origin':list(origin),'stops':list(defs.values()),'paths':paths,'roadNetwork':list(network.values()),'landmarks':geo,
 'officialReferences':['https://www.aai.aero/sites/default/files/press_release_news/Bhubaneswar%20Link%20Building.pdf#page=1','https://www.aai.aero/system/files_force/tender/FASTFOODCAFETERIA.pdf?download=1#page=19']}
with open(sys.argv[3],'w')as f:json.dump(out,f,separators=(',',':'),ensure_ascii=False)
for k,v in paths.items():print(k,v['lengthMeters'],len(v['points']),v['stops'])
