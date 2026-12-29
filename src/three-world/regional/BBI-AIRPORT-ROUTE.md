# Biju Patnaik International Airport (BBI) public passenger road connection

Geography is derived from two overlapping OSM map API extracts on 2026-12-29:
[central](https://api.openstreetmap.org/api/0.6/map?bbox=85.796,20.245,85.825,20.288)
and [east](https://api.openstreetmap.org/api/0.6/map?bbox=85.823,20.245,85.849,20.288).
© OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright).
Preserve attribution and database share-alike requirements. Reproduce with
`python scripts/import-airport-public-osm.py central.xml east.xml src/three-world/regional/data/airport-public.json`;
verify using `node scripts/test-airport-public-route.mjs`.

## City and passenger-side approach

- Existing BBS west forecourt node 1051670110 [20.266592,85.8431047] to Airport Square OSM roundabout node 6985770178 [20.2523824,85.8246989]: 3.001 km.
- Airport Square to domestic Terminal 1 public frontage node 12797216044 [20.2545332,85.8169397] along the mapped landside service road 741810439: 1.313 km; chainage 4.315 km from BBS.
- T1 to international Terminal 2 public frontage node 6946528637 [20.2528742,85.817315] along public passenger approach roads including way 742043017: 0.221 km; chainage 4.536 km from BBS.
- T2 to BBS independently directed return: 3.948 km. T1-to-BBS route 4.169 km.
- Old Town museum frontage node 1051670144 [20.2560833,85.8408145] to Airport Square and T1: 4.084 km. T2-to-museum route 3.297 km.
- These are public terminal frontage roadway waypoints, not surveyed taxi stands, parking bays, or guaranteed legal stops. Where the OSM road has one-way or roundabout directions, routing uses those directions, and mapped turn restrictions and access constraints are checked. Near terminal buildings the road graph is limited to explicitly identified landside passenger approaches, not airport operational roads. No secure airside details, runway, operational facilities or access paths are exported. Not a real-world navigation or access guarantee.

## Passenger terminal buildings

T1 domestic mapped building polygon 315123467; T2 international mapped building polygon 746487546; adjoining connecting-building mapped polygon 1337061336. The [AAI link building opening notice](https://www.aai.aero/sites/default/files/press_release_news/Bhubaneswar%20Link%20Building.pdf#page=1) confirms the 2024 T1/T2 connection; no secure interior details are included in this game geography. The [AAI public passenger concession document](https://www.aai.aero/system/files_force/tender/FASTFOODCAFETERIA.pdf?download=1#page=19) confirms public passenger car parking outside T1. OSM maps a public access=yes surface car park (315236390) and three other parking polygons (896085790, 896085791, 1382221114), with access conditions not individually established for the latter. The game may model visible public terminal facades and exterior forecourts, with fictional interior and vehicle-flow details clearly distinguished from geographic source data.

## Integration API

`BBI_AIRPORT_POINTS`, `BBI_AIRPORT_LENGTH`, `bbiAirportAt(distance,offset)`, `BBI_AIRPORT_STOPS` (airport-square, biju-patnaik-airport, airport-t2), `BBI_AIRPORT_GATE` exact Old Town BBS endpoint, `BBI_AIRPORT_MUSEUM_GATE` existing museum stop, `BBI_AIRPORT_RETURN_POINTS`, `BBI_AIRPORT_RETURN_LENGTH`, `bbiAirportReturnAt(distance,offset)`, `BBI_AIRPORT_PATHS` (airport-tour, airport-to-station, t1-to-station, museum-to-airport, airport-to-museum), `BBI_AIRPORT_ROAD_NETWORK`, `BBI_AIRPORT_T1`, `BBI_AIRPORT_T2`, `BBI_AIRPORT_LINK_BUILDING`, `BBI_AIRPORT_PARKING`, `BBI_AIRPORT_SQUARE`. Shared Puri-origin metre coordinate frame.

## Public visitor experience
The game adds Airport Square, T1 and T2 as distinct connected driving stops, with the same directed public return to Bhubaneswar Railway Station. The modular glass/steel frontage is informed by the [Odisha Energy Conservation Department description](https://eicelectricityodisha.nic.in/ECONS/detail_pages/airport.aspx) and the public [Wikimedia Commons T1 exterior photograph](https://commons.wikimedia.org/wiki/File:T1,_Biju_Patnaik_Airport,_Bhubaneswar,_Odisha.jpg). The curated visitor galleries are deliberately fictional, non-operational exhibit spaces, not a reconstruction of terminal interiors or any restricted area. The mapped link building is a closed exterior representation; no airside access is modeled. Parking and roads are public map geometry, and the stopping points and wayfinding provide a fictional tourism experience. Test the complete regional driving/walking and return flow using `node scripts/test-bbi-airport-visit.mjs`.
