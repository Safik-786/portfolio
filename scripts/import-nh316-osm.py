"""Extract a northbound NH316 alignment, Puri to Rasulgarh, from OSM relation 3281634.
Usage: python scripts/import-nh316-osm.py relation.xml output.json
Retain only geometry and OSM way IDs, never contributor metadata.
"""
import sys, math, json, xml.etree.ElementTree as ET
root=ET.parse(sys.argv[1]).getroot()
nodes={n.attrib["id"]:(float(n.attrib["lat"]),float(n.attrib["lon"])) for n in root.findall("node")}
ways={w.attrib["id"]:[n.attrib["ref"] for n in w.findall("nd")] for w in root.findall("way")}
relation=next(r for r in root.findall("relation") if r.attrib["id"]=="3281634")
members=[m.attrib["ref"] for m in relation.findall("member") if m.attrib["type"]=="way"]
# Geographic endpoints are checked against the OSM data rather than assuming
# the relation's member order (which contains a few out-of-order entries).
start=min(nodes,key=lambda n:math.hypot(nodes[n][0]-19.8133408,nodes[n][1]-85.8074634))
end=min(nodes,key=lambda n:math.hypot(nodes[n][0]-20.304874,nodes[n][1]-85.8721601))
# Follow directed road members, exclude the unrelated Puri–Konark and
# Satpada sections. Dijkstra resolves short alternative branches.
import heapq
origin=nodes[start];lat0,lon0=origin
R=6371008.8
def local(n):
 lat,lon=nodes[n];return (math.radians(lon-lon0)*R*math.cos(math.radians(lat0)), -math.radians(lat-lat0)*R)
def dist(a,b):
 ax,az=local(a);bx,bz=local(b);return math.hypot(bx-ax,bz-az)
graph={}
for wid in members:
 ids=ways[wid]
 for a,b in zip(ids,ids[1:]):
  if all(19.80<=nodes[n][0]<=20.31 and 85.79<=nodes[n][1]<=85.88 for n in (a,b)):
   graph.setdefault(a,[]).append((b,dist(a,b),wid))
q=[(0,start)];cost={start:0};prev={}
while q:
 d,a=heapq.heappop(q)
 if d!=cost[a]:continue
 if a==end:break
 for b,w,way in graph.get(a,[]):
  if d+w<cost.get(b,math.inf):cost[b]=d+w;prev[b]=(a,way);heapq.heappush(q,(d+w,b))
if end not in prev:raise SystemExit("No continuous directed OSM route")
path=[end];used=set()
while path[-1]!=start:
 a,w=prev[path[-1]];used.add(w);path.append(a)
path.reverse()
# Local road-centre approximation from lane centre shifted to its right.
# Keep the true northbound data to permit later high-accuracy paired lane fitting.
coords=[list(nodes[n]) for n in path]
out={"source":"OpenStreetMap contributors","license":"ODbL-1.0","relation":3281634,"sourceUrl":"https://www.openstreetmap.org/relation/3281634","alignment":"northbound carriageway, Puri southern highway gateway to Rasulgarh","origin":list(origin),"lengthMeters":round(cost[end],1),"wayIds":sorted(used,key=int),"points":coords}
with open(sys.argv[2],"w") as f:json.dump(out,f,separators=(",",":"))
print("points",len(coords),"km",round(cost[end]/1000,3),"ways",len(used))
