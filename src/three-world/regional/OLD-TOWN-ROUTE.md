# Bhubaneswar Old Town road geography

The existing regional highway is the OSM NH316 Cuttack–Puri Bypass. The
Old Town scenic route branches onto the actual mapped Lewis Road junction
at NH316 chainage 50,801.575 m (raw northbound lane lateral -4.7 m). This
is not the former NH203 alignment erroneously labelled as present-day
NH316. Odisha Works Department lists the former NH316 stretch from
Kalpana Square to Daya Bridge and the Museum Square–Lingaraj and
Samantarapur connections.

The 9.077 km scenic route is composed of *connected, directed, public
OSM road edges*, not straight-line links or invented highway crossings.
A restricted section of Rath Road is omitted; the route goes around it
to the separate public viewing spur. Every motor approach ends on an
accessible mapped road. Where no exact visitor gate/parking is tagged,
only a mapped public road approach is asserted, not a surveyed parking
bay, ticket office or current opening/traffic advice.

| Route point | Coordinates (road approach) | Distance from NH316 |
|---|---|---:|
| Lewis Road/NH316 gateway | 20.2138671, 85.8537601 | 0 m |
| Lingaraj eastern exterior approach | 20.2380042, 85.8346945 | 3.488 km |
| Lingaraj public viewing spur | 20.2390122, 85.8339141 | 4.062 km |
| Bindu Sagar southeast shore | 20.2413614, 85.8361548 | 4.495 km |
| Ravi Talkies Square | 20.2446271, 85.8411142 | 5.281 km |
| Odisha State Museum frontage | 20.2560833, 85.8408145 | 6.711 km |
| Kalpana Square mapped junction | 20.2582467, 85.8414053 | 7.467 km |
| Bhubaneswar Station west forecourt | 20.266592, 85.8431047 | 9.077 km |

Museum frontage lies south of the mapped Kalpana Sq. junction on this
northbound route. A Kalpana Square artwork node near the museum is
separately retained and not confused with the mapped road junction.

A 6.787 km directed return-to-highway route joins the raw existing
northbound highway at 50,811.080 m, and an alternate mapped **Dibakar
Marg** connection between NH316 and Ravi Talkies is available in both
directions (~2.05 km). Return trips are independently routed; do not
assume the reverse coordinate array is a legal opposing lane.

## Heritage site references and access

- Lingaraj Temple precinct OSM way 225868292 and connected main religious
  building footprint way 364407165. Main sanctum location is an explicitly
  marked approximate point at the western wider end of the building,
  not a separately tagged or surveyed sanctum. External public viewpoint
  OSM node 11612622070 (20.2390249,85.8338499) is 6.85 m from the mapped
  unclassified spur endpoint (way 1329014326). A geotagged photograph
  confirms the eastern entrance approach within ~7 m of the public road
  endpoint. The temple compound is restricted; only external approaches
  are represented by road data. No real visitor parking was mapped within
  650 m of the precinct in the source extracts.
- Bindu Sagar relation 3181287, outer water ring 225868247 and mapped
  inner island 236407512. The public shore approach uses ways
  232447079/367555242, outside the water. No vehicle crossing the lake.
- Odisha State Museum precinct way 746487545, public frontage road
  478372941. Museum is listed by the Ministry of Culture at Kalpana
  Square/Lewis Road, BJB Nagar. The precise ticket gate is not separately
  tagged; staff/service roads marked private are excluded.
- Bhubaneswar railway station BBS node 2669102677. Public road endpoint
  1051670110, connected to the west-side forecourt via service way
  90622235, is about 20.6 m from a geotagged entrance photo; not a route
  into railway tracks or ticket-controlled platforms.

## Module and data

`oldTownRoute.js` uses the same regional x/z metre frame as NH316 and the
intercity railway, through `toRegionalMeters`. Its exports:

- `OLD_TOWN_POINTS`, `OLD_TOWN_LENGTH`, `OLD_TOWN_EXIT`, `OLD_TOWN_GATE`,
  `OLD_TOWN_GATE_LATERAL` and `oldTownAt(distance, offset)`.
- `OLD_TOWN_STOPS`: id, name, exact route chainage, mapped approach
  (`park` alias, **not a verified parking lot**), landmark center, OSM
  source node and coordinates. All have `parkingVerified:false`.
- `OLD_TOWN_LINGARAJ`, `OLD_TOWN_BINDU_SAGAR`, `OLD_TOWN_STATE_MUSEUM`,
  `OLD_TOWN_RAVI_TALKIES`, `OLD_TOWN_KALPANA`, `OLD_TOWN_BBS`: mapped
  geometry and coordinate references for scene construction.
- `OLD_TOWN_RETURN_POINTS`, `OLD_TOWN_RETURN_LENGTH`,
  `oldTownReturnAt`, `OLD_TOWN_RETURN_GATE`, `OLD_TOWN_RETURN_MERGE`
  and `OLD_TOWN_PATHS` (scenic/return/Dibakar paths).
- `OLD_TOWN_ROAD_NETWORK`: deduplicated selected public road edges,
  source way/node IDs, OSM road class and available lane/bridge/surface
  tags. Render these edges rather than stacking repeated scenic-path
  surfaces along actual cul-de-sac turning-back segments. Track/road
  heights, invented parking and scene collisions remain authored game
  design, not part of this geographic dataset.

Tests: `node scripts/test-old-town-route.mjs` validates the actual NH316
source junction, every stop, connected directed edges, route distances,
both alternative access links and mapped heritage boundaries.

## Sources, licence, and reproducibility

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  **ODbL 1.0**. Source extracted 2026-12-29 from [south OSM map API
  window](https://api.openstreetmap.org/api/0.6/map?bbox=85.835,20.198,85.865,20.234)
  and [city window](https://api.openstreetmap.org/api/0.6/map?bbox=85.824,20.225,85.869,20.274).
  The derived public database `data/bhubaneswar-old-town.json` carries
  the OSM source node/way IDs and coordinates, available under
  [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  Attribute OpenStreetMap contributors on city/regional map rendering.
  The importer reads the two snapshots, excludes prohibited motor/public
  access and restricted barriers, honours directed roads and mapped
  node-based turn restrictions, and writes only the selected geometry,
  not contributor metadata.
- Odisha Works Department [Bhubaneswar II road list](https://works.odisha.gov.in/en/design-planning-and-investigation-roads-wing/central-circle/bhubaneswar-ii)
  and [Bhubaneswar I road list](https://works.odisha.gov.in/en/design-planning-and-investigation-roads-wing/central-circle/bhubaneswar-i).
- [Government of Odisha Hindu Endowment: Lingaraj](https://hinduendowments.odisha.gov.in/temples/lingraj-temple/)
  and [Odisha Tourism](https://odishatourism.gov.in/en/places/lingaraj-temple):
  exterior viewpoint and entry rules.
- [Ministry of Culture museum directory](https://culture.gov.in/files/inline-documents/Directory_of_Indian_Museums_080620231.pdf), museum location.
- Geotagged photos used as independent *camera-location checks* (no
  photo assets copied): [Lingaraj eastern entrance](https://commons.wikimedia.org/wiki/File:Lingaraj_Temple_Entrance.jpg)
  and [Bhubaneswar station west entrance](https://commons.wikimedia.org/wiki/File:Bhubaneswar_railway_station_entry_%26_exit_(January_2019)_1.jpg).

## Playable district

- The NH316 turnoff is at chainage 50.802 km (Lewis Road); scenic route 9.077 km, directed public return 6.787 km. Seven consecutive car stops, parking/exit/reboard flow and persistent searchable map. Stops are game-authored stopping bays at mapped public road anchors, not surveyed public car parks.
- Lingaraj exterior: the main sandstone rekha deul is 54.864 m (180 ft), with four east-west aligned halls and a mapped laterite boundary. Subsidiary shrines and stone carving motifs are original architectural interpretations, not an exact inventory. The authorized public viewing platform is modeled outside the northern wall, with walkable 43-step stair and guarded deck; no sacred interiors or religious-entry exceptions are simulated.
- Bindu Sagar: actual mapped water and island outlines, original stone ghat bands, public southeast shoreline; water and island are non-walkable.
- Ravi Talkies and Kalpana Square: mapped road junction stops and generic scenic urban frontage, not surveyed street-level storefronts.
- Odisha State Museum: exterior and landscaped public forecourt inspired by the official [State Museum RTI disclosure](https://www.rtiodisha.gov.in/Pages/getDisclouser/office_id%3A277/section_id%3A2); no claim of surveyed gallery interiors.
- Bhubaneswar Railway Station: arrival at mapped west forecourt, with the existing four-platform terminal architecture reused for the visual exterior. Intercity train travel currently operates in its existing separate rail mode; the road-to-rail in-station transfer remains a future task.
- Licensed CC0 sedan/SUV and vegetation assets reused; generic stalls, landscaped frontage and buildings are authored. City structures are spatially batched; actual route edges drawn only once.
- Architecture references: [Odisha Tourism Lingaraj](https://odishatourism.gov.in/en/places/lingaraj-temple), [Incredible India Lingaraj](https://www.incredibleindia.gov.in/en/odisha/bhubaneswar/lingaraj-temple), [Odisha Annual Reference 2014 p.104](https://magazines.odisha.gov.in/orissaannualreference/2014/pdf/ora-2014.pdf#page=104).

Validation: `node scripts/test-old-town-route.mjs` verifies actual OSM graph continuity and sources; `node scripts/test-old-town-visit.mjs` verifies rendered asphalt along the outbound and return paths, measured main tower height, no sacred/water access, walking up/down the public platform and seven-stop drive/exit/reboard/return flow.
