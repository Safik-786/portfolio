"""Derive a directed public road network from two official OSM map API extracts.

South: https://api.openstreetmap.org/api/0.6/map?bbox=85.835,20.198,85.865,20.234
City:  https://api.openstreetmap.org/api/0.6/map?bbox=85.824,20.225,85.869,20.274
Usage: python scripts/import-bhubaneswar-old-town-osm.py south.xml city.xml output.json

Coordinates and node/way references derive from OSM ODbL 1.0. No contributor
metadata, historical access-route guesses, fabricated paths or driving advice.
"""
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
G=collections.defaultdict(list);used=set()
for wid,(t,ns)in W.items():
 if t.get('highway')not in cost or not accessible(t):continue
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

# Exterior approach points deliberately avoid the restricted temple compound,
# the closed portion of Rath Road, museum staff roads and tracks at BBS.
stops=[
 ('nh316','NH316 · Old Town gateway','4714939529'),
 ('lingaraj','Lingaraj Temple · eastern public road approach','293464310'),
 ('lingaraj-view','Lingaraj public viewing platform approach','12296076048'),
 ('bindu-sagar','Bindu Sagar · southeast shore approach','2408001978'),
 ('ravi-talkies','Ravi Talkies Square','12751886133'),
 ('state-museum','Odisha State Museum · public frontage access road','1051670144'),
 ('kalpana','Kalpana Square','293463405'),
 ('bhubaneswar-station','Bhubaneswar Railway Station · west forecourt','1051670110')
]
stopdefs={key:{'id':key,'name':name,'nodeId':node,'coordinates':list(N[node][:2])}for key,name,node in stops}
stopdefs['nh316-return']={'id':'nh316-return','name':'NH316 northbound rejoin','nodeId':'4714939526','coordinates':list(N['4714939526'][:2])}
stopdefs['dibakar-gateway']={'id':'dibakar-gateway','name':'NH316 · Dibakar Marg gateway','nodeId':'13127794976','coordinates':list(N['13127794976'][:2])}
stopdefs['dibakar-return']={'id':'dibakar-return','name':'NH316 · Dibakar northbound rejoin','nodeId':'2949599098','coordinates':list(N['2949599098'][:2])}

network={}
def leg(a,b):
 d,ns,ways=route(stopdefs[a]['nodeId'],stopdefs[b]['nodeId'])
 # Keep edge identities and direction for audit and reusable road rendering.
 for p,q,w in zip(ns,ns[1:],ways):
  key=tuple(sorted((p,q)))+(w,)
  t=W[w][0]
  item=network.setdefault(key,{'wayId':w,'nodeIds':[p,q],'points':[list(N[p][:2]),list(N[q][:2])],
   'highway':t.get('highway'),'name':t.get('name'),'tags':{k:t[k]for k in ['lanes','width','surface','oneway','bridge','layer','ref','ref:old']if k in t},
   'directions':[]})
  direction=1 if item['nodeIds'][0]==p else -1
  if direction not in item['directions']:item['directions'].append(direction)
 return {'from':a,'to':b,'lengthMeters':round(d,3),'nodeIds':ns,'wayIdsPerEdge':ways,'points':[list(N[n][:2])for n in ns]}

main_ids=[s[0]for s in stops]
legs=[leg(a,b)for a,b in zip(main_ids,main_ids[1:])]
paths={}
def combine(parts):
 allnodes=[];edges=[];mark=[]
 chain=0
 for i,l in enumerate(parts):
  if i==0:mark.append({'id':l['from'],'distanceMeters':0})
  if allnodes and allnodes[-1]!=l['nodeIds'][0]:raise ValueError('Disconnected legs')
  allnodes.extend(l['nodeIds']if not allnodes else l['nodeIds'][1:])
  edges.extend(l['wayIdsPerEdge']);chain+=l['lengthMeters']
  mark.append({'id':l['to'],'distanceMeters':round(chain,3)})
 exact=sum(math.dist(XY[a],XY[b])for a,b in zip(allnodes,allnodes[1:]))
 return {'start':parts[0]['from'],'end':parts[-1]['to'],'lengthMeters':round(exact,3),'nodeIds':allnodes,
         'wayIdsPerEdge':edges,'points':[list(N[n][:2])for n in allnodes],'stops':mark}
paths['heritage-tour']=combine(legs)
paths['return-to-highway']=combine([leg('bhubaneswar-station','nh316-return')])
paths['dibakar-in']=combine([leg('dibakar-gateway','ravi-talkies')])
paths['dibakar-out']=combine([leg('ravi-talkies','dibakar-return')])
# Reverse approaches are independently routed, rather than reversing
# the coordinates of one-way streets, for optional local city traversal.
reverse_legs=[leg(b,a)for a,b in zip(main_ids[1:-1],main_ids[2:])]
# Include temple frontage to previous highway junction as mapped northbound
# rejoin (not a reverse drive against the original highway entry).
reverse_legs.append(leg('lingaraj','nh316-return'))

def ring(wid):
 return {'wayId':wid,'points':[list(N[n][:2])for n in W[wid][1]]}
geo={
 'lingaraj':{
  'precinct':ring('225868292'),'worshipBuilding':ring('364407165'),
  'mainSanctumEstimate':{'coordinates':[20.23845,85.83359],'note':'Approximate western wider end of OSM worship-building footprint, not a separately mapped sanctum'},
  'eastGateReference':{'coordinates':[20.238036,85.834642],'source':'https://commons.wikimedia.org/wiki/File:Lingaraj_Temple_Entrance.jpg','note':'Photo camera location, not surveyed gate'},
  'publicViewpoint':{'nodeId':'11612622070','coordinates':list(N['11612622070'][:2]),'accessRoadWayId':'1329014326','publicRoadEndNodeId':'12296076048'},
  'accessNote':'Only the exterior road and outside public viewing platform are included. OSM Rath Road beyond the east approach is access=no. No surveyed visitor parking claimed.'},
 'binduSagar':{'relationId':'3181287','outer':ring('225868247'),'innerIslands':[ring('236407512')],
              'publicApproachNodeId':'2408001978','accessNote':'Mapped public residential shore road; no vehicle route over water.'},
 'museum':{'precinct':ring('746487545'),'publicApproachNodeId':'1051670144','accessWayId':'478372941',
           'accessNote':'Public museum frontage service way, exact visitor gate not separately tagged.'},
 'raviTalkies':{'nodeId':'12751886133','coordinates':list(N['12751886133'][:2])},
 'kalpana':{'squareNodeId':'12307438049','coordinates':list(N['12307438049'][:2]),'roadJunctionNodeId':'293463405',
            'artworkNodeId':'1051794831','artworkCoordinates':list(N['1051794831'][:2])},
 'bhubaneswarStation':{'stationNodeId':'2669102677','stationCoordinates':list(N['2669102677'][:2]),
                      'publicApproachNodeId':'1051670110','publicServiceWayId':'90622235',
                      'entrancePhotoReference':[20.266767,85.843169],
                      'entrancePhotoSource':'https://commons.wikimedia.org/wiki/File:Bhubaneswar_railway_station_entry_%26_exit_(January_2019)_1.jpg','note':'Roadside west forecourt only, not railway platform/track access.'}
}
out={'source':'OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright',
     'sourceDate':'2026-12-29','sourceBBoxes':[[85.835,20.198,85.865,20.234],[85.824,20.225,85.869,20.274]],
     'origin':list(origin),'stops':list(stopdefs.values()),'paths':paths,'mainLegs':legs,'reverseLegs':reverse_legs,
     'roadNetwork':list(network.values()),'landmarks':geo,
     'officialReferences':[
      'https://works.odisha.gov.in/en/design-planning-and-investigation-roads-wing/central-circle/bhubaneswar-ii',
      'https://hinduendowments.odisha.gov.in/temples/lingraj-temple/',
      'https://odishatourism.gov.in/en/places/lingaraj-temple',
      'https://culture.gov.in/files/inline-documents/Directory_of_Indian_Museums_080620231.pdf',
      'https://works.odisha.gov.in/en/design-planning-and-investigation-roads-wing/central-circle/bhubaneswar-i'
     ]}
with open(sys.argv[3],'w',encoding='utf8')as f:json.dump(out,f,separators=(',',':'),ensure_ascii=False)
for key,path in paths.items():print(key,round(path['lengthMeters']/1000,3),'km',len(path['points']),'points')
print('unique mapped road edges',len(network))
