# Puri airport campus: phase 1, actual playable 999-acre ground and runway

This is an authored fictional Explore Odisha airport, inspired by the proposed
Shree Jagannath International Airport, **not an as-built or surveyed real-world
airport plan**. The project intentionally uses game-scale aviation and a
compressed regional corridor. No claim of a real operating Puri–Bhubaneswar
flight, operational layout, or real runway bearing is made.

## Measured game geometry

- Prior rectangle: x -910 to -735, z -1090 to -470; 108,500 m², 26.81 acres.
  Existing complete far coastal terrain was 2,640 × 1,510 m ≈ 985 acres, so a
  thousand-acre airport required adding terrain rather than resizing within it.
- New airfield: x -2600 to -820, z -2728 to -470 (1,780 × 2,258 m).
- Retained terminal wing: x -820 to -735, z -760 to -470 (85 × 290 m).
  The actual L-shaped union is **4,043,890 m² = 999.267 game acres**, excluding
  the outside terrain skirt. Bounding rectangle is only a broad-phase bound.
- Original southern terminal, hangar, public road approach `[-725,-520]`,
  metro arrival `[-760.5,-520]`, private home `[-850,-535]`, charter stand,
  ticket/scan/ID/stairs and shuttle locations are unchanged.
- Northern runway remains x=-850 and southern threshold z=-500; extended to
  z=-2530, paved length 2,030 m, width 36 m (42 m across both shoulders; the 36 m
  pavement is the physical runway). Lights, thresholds, continuous centerline
  and edge markings are batched. This is a virtual runway, not a real aviation
  specification. The local flight game now supports x≥-2860 and z≥-3148; its
  safety corridor extends along the new runway. Existing autonomous southern
  approach/parking points remain fixed and were re-tested.
- West apron x -1150..-955, z -780..-560, with a continuous parallel paved lane
  x -955..-937, z -2452..-550. Cross-links at z -610, -1160, -1780 and -2440
  exactly meet the previous southern apron or new runway edge. The shared
  taxi union permits the aircraft to cross real paved seams (not invisible
  shrunken rectangle barriers). A low scenic service forecourt, two modern
  service buildings and 27m observation tower are grounded beyond the west
  apron and physically excluded from the walk/drive taxi lanes.

## Site clearance / regional placement

Both coordinate systems face east +x, north -z. The authored Puri world is
translated into the compressed OSM regional map by `PURI_MAP_OFFSET`. Do not
use the outer airport rectangle for reservation: the existing regional rail
centerline was discovered within the UNUSED northeastern fringe of the old
rectangle. The new precise L-shape leaves that rail corridor outside the
airport ground. The projected BBS public terminal is about 8.77° west of
north from the existing Puri airport stand in game coordinates.

The test samples actual mapped rail segments at ≤1m, highway at ≤5m and the
existing full metro centerline. Measured minimum centerline distance from
main site: rail 48.115m (ample room for the fictional ±6m rail tracks), NH316
1,386m, metro 51m. Terminal wing rail distance 97.687m; airport's existing
metro station/approach remains intentionally inside the eastern terminal
wing. No authored landmark, road, public drop-off or tourism perimeter
intersections on sampled main-site ground. The parent repository's existing
OSM ODbL sources are unchanged (see the individual mapped road/rail docs);
no Google imagery, real operational airside layout or additional geographic
data is copied. All new airport dimensions are authored game geometry.

## Mobile terrain/geometry strategy

65 physically filled ground tiles (256m max) exactly cover the two rects
with shared edges; avatar support uses the same `airportReserved` polygon
and does not reject the internal x=-820 seam. The instanced tile pool uses
one draw call and streams a camera-window selection, quantized by tile with
conservative movement buffer. No per-frame allocation when camera stays
in the same bucket. A separate extended terrain skirt (not counted as airport
acreage) is a single merged low-poly mesh from only nearby 384m tile chunks;
new terrain reaches beyond local flight bounds north and west to the fog
horizon. Solid western paving and low service architecture use six static
instance batches; terminal detail is culled only far away, while active
private jet/charter/shuttle groups and full runway remain independent.
At ground camera test positions max 53/65 active ground tiles and up to 64
skirt tiles; 8 campus draw submissions (including ground/skirt). Existing
terminal art and interactions are unchanged. UI/Android frame rate must still
be checked on the user's device; geometric and controller regression tests
are not a live phone performance claim.

## Verification

- `node scripts/test-airport-campus-expansion.mjs`: exact area/tile union,
  mapped-route clearances, all runway and connector samples, camera-window
  tile count, physical surface rays in the distant corners, surrounding
  terrain, actual controller swept walking ~3.6km from original metro arrival
  to remote western campus, physical aircraft acceleration beyond former
  runway, manual takeoff and long-airspace autopark, no teleport.
- `node scripts/test-jet-airport.mjs`: unchanged actual jet/cockpit seated
  pilot and wheel grounding, original taxi, manual and auto-return cases.
- `node scripts/test-puri-airport-passenger.mjs`: all original actual charter
  check-in/scan/boarding stairs, shuttle, continuous flight, arrivals/claim
  and separate private pilot gate.
- `node scripts/test-airport-public-route.mjs` and `node scripts/test-bbi-airport-visit.mjs`:
  BBS public route and visitor terminal untouched.

## Phase 2 — modern terminal architectural expansion

The original 44×28m south hall remains the functional interaction anchor;
its former low domestic-scale roof is replaced, together with the 26m
concourse roof, by a true contiguous **44×98m (4,312m²)** public single-floor
terminal building. The new 44m northern visitor gallery is physically open
and walkable, not an unreachable visual shell. The terminal is an original
interpretation of a contemporary airport's curved metal canopy and glass
curtain wall, not a surveyed replica of a real airport.

- Continuous flowing roof from z=-628 to -517, 56m wide (x=-824..-768),
  supported by 18 physically grounded tapered white steel columns and
  connected swept transverse arches, continuous longitudinal curved purlins,
  silver standing seams, sealed deep curved fascia and a real visible
  central crown skylight. At the interior central spine the ivory vaulted
  soffit measures 21.68–23.83m above the same existing concourse floor. No old
  low flat ceiling or internal back wall remains. Roof top peaks at 24.4m;
  the new tall structure is still well below the raised metro.
- The long external east/west overhang projects 6m beyond the actual
  terminal wall, and the south visitor entrance has a 9m overhang; sweeping
  metal crown and tall blue glazing visibly dominate the elevation.
- A genuine four-sided curtain wall uses translucent glass and continuous
  metallic frames, with eight- and twelve-metre through-openings below
  structural headers. Each non-door wall segment, structural bearing and
  furnishing has matching collision. Northern gallery includes premium
  facing lounge seating, planted accents, floor inlays and physically hung
  high-level lighting. Existing wayfinding signs have mounted supports.
- All previous check-in, boarding gate, pilot ID, claim, staff, shuttle,
  charter stand, terminal anchor, metro, campus and runway positions remain.
  The old adjacent hangar now sits x=-1265,z=-850 on the large west campus,
  outside the taxi path, to accommodate the new gallery footprint. Actual
  metro pier footprints were tested clear of the roof and doors. The wing
  geometry uses 11 continuous indexed surfaces and 12 instanced architecture
  batches; no per-frame structural work or extra active lights.
- `node scripts/test-airport-terminal-vault.mjs` checks real roof raycast
  height at each former seam and northern hall, uninterrupted skylight, real
  glass wall with physical door openings, grounded arch supports and their
  collision, actual metro-pier spacing, old counter positions, solid north
  gallery floor and a real controller walking route from original metro
  arrival across the entire new hall. Existing jet, charter, and 999-acre
  campus tests remain required.

### Public ground and city continuity

The Puri east public pedestrian approach now rises from its measured road-edge
grade at x=-725 to the existing airport level at x=-735, with a 4.8 m physical
surface and matching side rails. Its road-end opening hands player control back
to the outside world without teleporting. Vehicles use the adjacent public road
rather than the raised pedestrian ramp. BBI's aircraft walkway, terminal
doorway and arrival forecourt share their actual continuous rendered floor
heights, including rounded joins. The terminal's public road leads into the
mapped city network.

The BBS station's physically paved forecourt now reaches the city metro approach
(railway-local z=17–34). Flight visitors approaching the railway see the
canonical terminal/yard and grade-separated public connector as well as the
city district, but cannot access the paid rail yard through unsupported
ground. The city metro approach slabs and pillar footprints use the same
physical surface and collision dimensions. Coverage is tested with mesh
raycasts, actual walking, and vehicle steps in
`scripts/test-airport-ground-continuity.mjs`.
