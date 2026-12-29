"""Derive public road routes from three OSM map API extracts. © OpenStreetMap contributors ODbL 1.0. Usage: python scripts/import-baramunda-osm.py west.xml central.xml east.xml output.json."""
import xml.etree.ElementTree as ET,math,heapq,collections,json,sys
roots=[ET.parse(p).getroot()for p in sys.argv[1:4]]
N={n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon']),{t.attrib['k']:t.attrib['v']for t in n.findall('tag')}) for r in roots for n in r.findall('node')}
W={w.attrib['id']:({t.attrib['k']:t.attrib['v']for t in w.findall('tag')},[n.attrib['ref']for n in w.findall('nd')]) for r in roots for w in r.findall('way')}
R=6371008.8;origin=(19.8133408,85.8074634)
def pos(p):return (math.radians(p[1]-origin[1])*R*math.cos(math.radians(origin[0])),-math.radians(p[0]-origin[0])*R)
XY={k:pos(p)for k,p in N.items()}
cost={'motorway':1,'trunk':1,'primary':1,'secondary':1.03,'tertiary':1.10,'unclassified':1.17,'residential':1.25,'living_street':1.55,'service':1.5,'trunk_link':1.04,'primary_link':1.04,'secondary_link':1.08,'tertiary_link':1.12}
prohibited={'private','no','customers','permit','destination','agricultural','forestry'}
def accessible(t):return not any(t.get(k)in prohibited for k in ['access','vehicle','motor_vehicle','motorcar'])
G=collections.defaultdict(list);used=set()
for wid,(t,ns)in W.items():
 if t.get('highway')not in cost or not accessible(t):continue
 # Keep cars outside internal bus terminal service circulation.
 if wid in {'1366200403','1366200404','1366200405','1366200406','1366200407','1366200408','1366200409','1366200410','742388942','1568226270','1568226271','1568226272','1568226273','1568226274','1568226275','1568226276'}:continue
 for a,b in zip(ns,ns[1:]):
  if a not in XY or b not in XY or a==b:continue
  if not accessible(N[a][2]) or not accessible(N[b][2]):continue
  # Do not infer a car crossing through the mapped wedge barrier.
  if any(N[k][2].get('barrier') in {'wedge','bollard','block','gate','lift_gate'} and N[k][2].get('motor_vehicle')!='yes' and N[k][2].get('motorcar')!='yes' for k in [a,b]):continue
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
 ('baramunda','Baba Saheb Bhimrao Ambedkar Bus Terminal · public frontage','12652082481'),
 ('khandagiri','Khandagiri Caves · public road approach','2365788091'),
 ('udayagiri','Udayagiri Caves · public road approach','2365788091'),
 ('caves-north','Twin cave hills · north pedestrian approach','2583330944'),
 ('nh16','NH16 · mapped arterial connection near Baramunda','12094771861')
]
defs={key:{'id':key,'name':name,'nodeId':node,'coordinates':list(N[node][:2])}for key,name,node in stops}
network={}
def leg(a,b):
 d,ns,ways=route(defs[a]['nodeId'],defs[b]['nodeId'])
 for p,q,w in zip(ns,ns[1:],ways):
  key=tuple(sorted((p,q)))+(w,);t=W[w][0]
  item=network.setdefault(key,{'wayId':w,'nodeIds':[p,q],'points':[list(N[p][:2]),list(N[q][:2])],
   'highway':t['highway'],'name':t.get('name'),'tags':{k:t[k]for k in ['lanes','width','surface','oneway','bridge','layer','ref','ref:old','junction','access','vehicle','motor_vehicle','motorcar','hgv','maxheight','incline']if k in t},'directions':[]})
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
 return {'wayId':w,'tags':t,'nodeIds':ns,'points':[list(N[n][:2])for n in ns]}
def anchor(n):
 return {'nodeId':n,'coordinates':list(N[n][:2]),'tags':{k:v for k,v in N[n][2].items() if k in ['name','barrier','natural','shop','operator','ele']}}
def path(*ids):return combine([leg(a,b)for a,b in zip(ids,ids[1:])])
paths={'west-heritage-tour':path('bhubaneswar-station','baramunda','khandagiri','udayagiri'),
       'caves-to-station':path('udayagiri','bhubaneswar-station'),
       'caves-to-terminal':path('udayagiri','khandagiri','baramunda'),
       'terminal-to-station':path('baramunda','bhubaneswar-station'),
       'caves-to-nh16':path('udayagiri','nh16'),
       'nh16-to-terminal':path('nh16','baramunda'),
       'terminal-to-caves-north':path('baramunda','caves-north')}
uw=[w for w,(t,ns) in W.items() if t.get('name')=='Udayagiri Cave Walkway' and t.get('highway') in {'path','steps','footway'} and accessible(t)]
kw=['459229621','459229622','459229623','1327450801','1327450802','1327450803','1327450804']
geo={'terminal':{'precinct':coords('230580613'),'building':coords('1376418841'),'frontageRoad':coords('236379720'),'frontageAccess':coords('1366200408'),'busOnlyRoad':coords('1366200403'),
 'accessNote':'Mapped public frontage access node, not a verified taxi or parking bay. Internal terminal roads are reference only; the road named only for buses is excluded from all private-car routing. BDA describes 15.5 acres and design capacity around 2,000 daily bus trips.',
 'operatorReferences':['https://www.bda.gov.in/project-details/9','https://cm.odisha.gov.in/en/node/840','https://khordha.odisha.gov.in/en/tourism/tourist-places/bhubaneswar']},
 'caveAccess':{'southApproach':anchor('2365788091'),'northApproach':anchor('2583330944'),'southBarrier':anchor('12280792252'),
 'roadAlignment':[coords(w) for w in ['1521184855','286061181','272996689']],
 'khandagiriRoadGate':anchor('4551335417'),'udayagiriRoadGate':anchor('2896971932'),
 'accessNote':'Motor_vehicle=no at the north end and wedge barrier at south end. Keep cars outside. Mapped road alignment is provided as pedestrian approach reference, not a blanket confirmation of access permissions.'},
 'udayagiri':{'precinct':coords('247803730'),'gate':anchor('2546627724'),'ticketCounter':anchor('12280831199'),'caves':[anchor(n)for n in ['12280831200','12280757995','12280792247']], 'trails':[coords(w)for w in sorted(uw,key=int)],
 'accessNote':'Ticketed archaeology site with trails and steps, no cars inside. Hathi Kumbha mapped name refers to Hathigumpha. No mapped altitude or cave chamber geometry.'},
 'khandagiri':{'precinct':coords('247803733'),'gate':anchor('2546627640'),'temple':coords('1376147417'),'trails':[coords(w)for w in kw],
 'accessNote':'Mapped exterior gate and trails with a 66-step segment. No mapped individual cave entrances/altitudes in extract; no invented cave locations.'}}
out={'source':'OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright','sourceBBoxes':[[85.766,20.245,85.798,20.287],[85.796,20.245,85.825,20.288],[85.823,20.245,85.849,20.288]],'sourceDate':'2026-12-29','origin':list(origin),'stops':list(defs.values()),'paths':paths,'roadNetwork':list(network.values()),'landmarks':geo,'officialReferences':['https://odishatourism.gov.in/en/places/udayagiri-khandagiri-caves','https://khordha.odisha.gov.in/en/tourism/tourist-places/khandagir-udayagiri']}
with open(sys.argv[4],'w')as f:json.dump(out,f,separators=(',',':'),ensure_ascii=False)
for k,v in paths.items():print(k,v['lengthMeters'],len(v['points']),v['stops'])
