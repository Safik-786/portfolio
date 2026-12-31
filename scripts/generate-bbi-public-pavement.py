"""Generate static local union of the authored terminal footprint and visitor path.
No runtime Python/GEOS dependency. Requires Shapely 2.x only for regeneration.
The Node layout exports exact coordinates, not external map requests.
"""
import json,subprocess,math
from pathlib import Path
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
root=Path(__file__).resolve().parent.parent
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {BBI_PUBLIC_LOBBIES as L} from './src/three-world/regional/bbiAirportVisit.js'; import {BBI_AIRPORT_T1 as T1} from './src/three-world/regional/bbiAirportRoute.js'; console.log(JSON.stringify(L.map(l=>({id:l.id,ring:l.ring.map(p=>[p.x-T1.center.x,p.z-T1.center.z]),path:l.path.map(p=>[p.x-T1.center.x,p.z-T1.center.z])}))))"""],cwd=root))
out={}
for l in data:
    p=l['path']
    parts=[Polygon(l['ring']),LineString(p).buffer(5.2,quad_segs=32),Point(p[0]).buffer(6.4,quad_segs=32)]
    union=unary_union(parts)
    assert union.geom_type=='Polygon' and not union.interiors and union.is_valid
    out[l['id']]=[list(x) for x in union.exterior.coords[:-1]]
    print(l['id'],round(union.area,2),'m2',len(out[l['id']]),'vertices')
assert Polygon(out[data[0]['id']]).intersection(Polygon(out[data[1]['id']])).area<1e-8
(root/'src/three-world/regional/bbiPublicPavement.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
