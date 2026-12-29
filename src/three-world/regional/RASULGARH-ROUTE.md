# Rasulgarh / Nexus Esplanade route

Geography extracted from the OSM map API on 2026-12-29:
[map extract](https://api.openstreetmap.org/api/0.6/map?bbox=85.835,20.26,85.891,20.307).
© OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). Preserve map credit and share-alike obligations for the derived database. The source data is represented by way/node IDs, coordinates, tags and directed road edges in `data/rasulgarh.json`. Rebuild with `python scripts/import-rasulgarh-osm.py map.xml src/three-world/regional/data/rasulgarh.json`. Run `node scripts/test-rasulgarh-route.mjs` to verify continuity, directional routes and the existing coordinate frame.

## Route

- The exact existing Old Town west-forecourt endpoint is OSM node 1051670110, [20.266592, 85.8431047].
- The public frontage approach at Esplanade is node 6604465344, [20.2913706, 85.8572706]; 4.312 km of mapped road from the station. This is a **roadside waypoint, not a verified dropoff/parking bay**.
- Distinct mapped exit junction 14276865588, [20.2914454, 85.8572684], 8.32 m north of entry. Both driveways themselves have access=private and one-way direction (entrance way 703274424, exit way 1567621536). No private driveway is routed; exported private geometry is reference only.
- Rasulgarh Chowk at public roundabout node 569926383, [20.2950067, 85.8573377], chainage 4.723 km; not the incorrectly named POI node elsewhere. Ground-level roundabout and elevated NH16 flyover geometries are separately exported.
- The NH316 northern endpoint is exact node 4593964323, [20.304874, 85.8721601], chainage 7.568 km from BBS. The source NH316 alignment ends at that point, not at Rasulgarh Chowk. Some of the last route overlaps existing highway, and should be rendered only once.
- Independently directed alternate road routes are included (rather than reversing one-way roads): mall exit frontage to railway station 5.437 km; highway endpoint to mall frontage 3.368 km; Rasulgarh Square to station 5.059 km. North approach via mapped industrial/residential road and mall frontage 2.312 km.

The route computation respects mapped access tags, one-way streets, roundabout directions, and ordinary node-based turn restrictions. It does not guarantee live traffic conditions, via-way restrictions or legal access for real-world navigation.

## Mall

OSM way 1233978622 has building=yes and contains both Esplanade mall POI nodes 7159758485 and 7159763685. Its closed polygon is the mapped building footprint, not an architect's survey. The [operator's 2025 valuation report](https://www.nexusselecttrust.com/resources/assets/pdf/Detailed-Valuation-Report-Nexus-Select-Trust-Mar-25.pdf#page=282) identifies Cuttack Road east as primary access and Rasulgarh Industrial Road north. The [operator's annual report](https://www.nexusselecttrust.com/resources/assets/pdf/Annual-Report-FY2024-25.pdf#page=28) reports 604 car parking slots. There is no surveyed visitor parking layout in this extract. Mall architecture, visitor dropoff bays, and the requested metro through a middle floor are fictional game additions, not geographic facts.

## API
`RASULGARH_POINTS`, `RASULGARH_LENGTH`, `rasulgarhAt(distance,offset)`, `RASULGARH_STOPS` (esplanade, rasulgarh), `RASULGARH_GATE` (existing Old Town BBS endpoint), `RASULGARH_HIGHWAY_GATE`, `RASULGARH_HIGHWAY_EXIT` and `RASULGARH_HIGHWAY_LATERAL` (existing highway chainage/offset), `RASULGARH_PATHS` (mall-tour, mall-to-station, north-approach, highway-to-mall, square-to-station), `RASULGARH_ROAD_NETWORK`, `RASULGARH_MALL`, `RASULGARH_SQUARE`.

## Playable implementation (original game interpretation)

- From the road-side railway forecourt in Old Town, choose the next stop: Nexus Esplanade One Mall. Alternatively enter from the NH316 endpoint via the mapped public route. Continue from Esplanade to Rasulgarh Chowk and the directed NH316 rejoin.
- Mall footprint is OSM-referenced (approximately 117 × 73.4 m); facade and walking interiors are original interpretations of the developer's zinc-clad exterior and ovoid atrium photographs. Four public floors, supported wave canopy, lobby and shopfronts, real floor openings, safety rails, bronze glass moving lift, accessible ground-level visitor walkway. Actual commercial floors, tenant names, and car park layout are not surveyed.
- A **fictional Explore Odisha metro** passes through mall floor 2 and connects to a separate square station beside Rasulgarh Chowk. Two independent tracks and two reusable three-car orange trains; 444.2 m route, 30-second travel, 10-second dwell, alternating arrival at most 43 seconds. Both platform lifts, ticket purchase and scan, synchronized screen doors and train doors, physical boarding, free walking inside cars, sitting/standing, exit and return. This is not a claim of current real Bhubaneswar metro service, a real track alignment, or engineering plans.
- Road/twin-track structures use spatially batched geometry. The public road route and game-authored pedestrian approaches are kept distinct. Car remains at its road stop when travelling by metro; return by metro to reboard it. Station voices use the existing licensed trilingual synthetic voices.

Architecture references: [Forum Esplanade brochure](https://www.forumprojects.in/wp-content/uploads/2022/06/Esplanade-Brochure.pdf), [VMZINC Esplanade One](https://www.vmzinc.com/esplanade-one-mall%2C-bhubaneswar-%28india%29), [Nexus Select Trust](https://www.nexusselecttrust.com/nexus-esplanade).
Validation: `node scripts/test-rasulgarh-route.mjs` and `node scripts/test-rasulgarh-visit.mjs` verify geographic continuity, forward/alternate car routes, rendered road surface, real floor and rail collision, mall lift and square lift up/down, ticket/scan, board/ride/exit both directions, physical seat toggle, and scheduled arrival limits.
