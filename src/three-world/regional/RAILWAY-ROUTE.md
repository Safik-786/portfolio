# Puri–Bhubaneswar intercity rail alignment

**Reference geography:** 63.091 km measured along one connected OpenStreetMap
passenger-track route (429 points, 35 OSM ways); the East Coast Railway
engineering map gives 62.611 km of station chainage. The slight difference
reflects track selection, station-polygon/point placement and engineering
datum rather than an assertion about current train timetables.

The existing app's Puri Grand Central Railway is a fictional city landmark.
Its world-space exit should transition to the regional real-coordinate
railway origin, not redraw the real alignment to meet the local city layout.
The regional end station is similarly real-coordinate Bhubaneswar BBS; any
game-city connector is a separate authored transition.

## Station sequence

The East Coast Railway map's values are transcribed as data for station
identity and distances, not copied as an image. Sarkantara is an engineering
block-halt reference (not a simulated passenger ticket destination).

| Code | Station | Official km from Puri | Mapped-rail km |
|---|---|---:|---:|
| PURI | Puri | 0.000 | 0.000 |
| MLT | Malatipatpur | 7.123 | 7.358 |
| JKDP | Janakideipur | 10.069 | 10.388 |
| SIL | Sakhi Gopal | 16.170 | 16.399 |
| BRST | Bir Purushottampur | 21.732 | 22.014 |
| JPRD | Jenapur Road | 25.356 | 25.724 |
| DEG | Delang | 28.258 | 28.707 |
| KASR | Kanas Road | 32.103 | 32.405 |
| MWQ | Motari Halt | 35.391 | 35.885 |
| HPGM | Haripurgram Junction | 40.891 | 41.811 |
| KUR | Khurda Road Junction | 43.551 | 43.798 |
| RTN | Retang | 51.011 | 51.421 |
| SRKT | Sarkantara (block halt) | 55.691 | 55.345 |
| LGTR | Lingaraj Temple Road | 57.974 | 58.523 |
| BBS | Bhubaneswar | 62.611 | 63.091 |

The source station coordinates are OSM mapped public-transport station or
halt nodes. Their projected gameplay stop positions lie within 61.3 m of
those nodes on the selected track. Stops on track 0 or 2 use the same
chainage, with the appropriate track offset.

## Fictional gameplay

The three parallel tracks are a user-requested fictional design. The render
uses a 6 m track-centre separation and three offsets from the measured centre
line, not actual third-line construction or real signaling. Track 0 is
northbound (toward Bhubaneswar, increasing chainage); track 2 is southbound
(toward Puri, decreasing chainage). Track 1 is shared and may be used by
one game-dispatched service at a time; it should receive a direction lock
and occupancy checks in the game controller, not opposing reservations.
The track geometry, speeds, schedules, fares and express stop plans are
fictional simulation features.

Exports in `regionalRailwayRoute.js`:
- `REGIONAL_RAIL_LENGTH`, `REGIONAL_RAIL_CENTERLINE`, `REGIONAL_RAIL_TRACKS`.
- `regionalRailwayAt(distanceMeters, trackIndex=1, direction=1)` returns
  x/z, continuous centre chainage, unit travel tangent, consistent
  centreline normal, and gameplay yaw in the same convention as NH316.
- `REGIONAL_RAIL_STATIONS`, `REGIONAL_RAIL_PASSENGER_STATIONS` retain
  source IDs, official chainage, geometry distance, coordinates and name.
- `regionalRailStationPoint(code, trackIndex, direction)`,
  `regionalRailwayTrip(fromCode,toCode,{service:'express'|'local'})`.
- `regionalRailwayTileRange(index)`, `desiredRegionalRailwayTiles(distance,
  {behind,ahead,direction})` and `regionalRailwayFloatingOrigin(distance)`
  support bounded regional rendering.
- `regionalRailwayNearest(x,z)` identifies reference centerline chainage.

## Sources and licensing

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  **Open Database Licence 1.0**, query date 2026-12-29. Derived geographic
  database `data/puri-bhubaneswar-rail.json` retains OSM way IDs, station
  node IDs, exact geographic points and source metadata and is provided
  under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  Credit the contributors on any regional map or visible scene info.
- [East Coast Railway engineering map, A3 2022 edition](https://eastcoastrail.indianrailways.gov.in/uploads/files/1654685338881-ECo%20Rail%20Map%20A3_22.pdf),
  official station codes, chainages and block-halt identity.
- [Indian Railways station list](https://indianrailways.gov.in/station_name.pdf),
  station names/codes/categories for reference. No train timetable or live
  operations are derived from this data.

Reproduce the OSM derived dataset using the public Overpass query embedded
in `scripts/import-puri-bhubaneswar-rail-osm.py`. It filters siding/spur/yard
ways, follows connected rail edges rather than straight-line station
interpolation, penalizes a named bypass and verifies the actual route
passes every intermediate station in the correct order. The closest
single OSM track to a station pin is not always the appropriate through
track, so the selected continuous track is verified against projected
stations and the official chainage instead of jumping tracks.

## Current gameplay alignment (compact world)

The geographic source above remains for reference and attribution, not the
active gameplay route. In Explore Odisha the intercity tracks now share the
same compact coordinate system as the road map. The approximately 16.8 km
north-monotonic alignment runs west of NH316, with a rounded approach from
Grand Central Railway and to the mapped Bhubaneswar railway station. Three
intermediate stops (Sakhigopal, Pipili and Dhauli) replace the long real-world
detour; both services stop there briefly. The Vande Bharat runs faster.
Original source points and station metadata remain available as references.
A lightweight companion route is visible when travelling on either transport
mode; it is not an additional physics or traffic simulation.
