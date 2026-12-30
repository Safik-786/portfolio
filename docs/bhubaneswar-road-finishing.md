# Bhubaneswar road and flyover finishing

## Reference and scope
The game preserves its existing Odisha world coordinate system. Google Maps was visually reviewed for Rasulgarh Square, the NH16 alignment and Cuttack Road/Esplanade approach. The playable vector data is **OpenStreetMap** (ODbL 1.0), not copied Google imagery or proprietary map tiles. Source: https://www.openstreetmap.org/copyright. Road centerlines and bridge tags retrieved 30 Dec 2026 from OSM map bounds 85.774,20.249,85.807,20.284; 85.803,20.249,85.836,20.285; 85.835,20.257,85.872,20.283; 85.835,20.283,85.872,20.304. Full OSM ways can extend outside these bounds. Script: `scripts/import-bbs-road-corridors.py`.

- 829 mapped public arterial, connector, and selected local approach ways; 6,015 source edges.
- Rasulgarh Chowk mapped roundabout and approach arms; both NH16 elevated carriageways and mapped connectors.
- Bomikhal/Saheed Nagar branching bridge alignments, Satya Nagar flyover, Mausima flyover, NH16 west near Fire Station/Baramunda/Khandagiri, Alugadi and Acharya Vihar flyovers.
- Ground-level roads link railway station, Kalpana, Esplanade, Rasulgarh and Baramunda, integrating earlier OSM scenic routes and station/mall approaches.
- The BDA ISBT traffic/access document provides an independent reference for approach roads: https://cms.bhubaneswarone.in/uploadDocuments/Notice/Notice20230314_222858.pdf. Existing public station access, private-driveway limitations and destination scenes preserved.

Road width is derived from width/lane tags where available, otherwise gameplay class defaults. Bridge vertical profiles are smoothly reconstructed from connected bridge nodes up to 6.5 m above the road; precise elevations, lane markings, curb details, bridge structural dimensions and street furniture are **game-authored approximations**, not engineering surveys. The junction crossings are simulated finishing, not mapped traffic-control instructions. Short bridge tags are not automatically interpreted as tall flyovers.

## Implementation and finishing
One spatially indexed road source supplies rendered road surfaces and collision elevation, with graded ramps, concrete decks, parapets, supports selected away from lower roadway, curb/pavement, lane/edge paint, crosswalk stripes and street lamps. Old constant-height Rasulgarh flyover removed; no second ground-only duplicate of elevated mapped segments. The existing bus route samples follow the mapped bridge elevation. Regional car physics checks a height-matched road clearance to keep upper/lower decks separate, and the scrolling minimap includes nearby mapped roads. Source segment index and roads are prepared on demand; instanced scenery streams 25 tiles, with unchanged tiles and origin skipped. No promise of exact geometry or real-device FPS without playtesting.

## Verification
Run `node scripts/test-bbs-road-corridors.mjs` for named flyover height/ramp slopes, rendered surface vs collision, mapped junction, public approaches, and streaming tile lifetime. Run the existing city, Rasulgarh, and open region regressions and production build before deployment.
