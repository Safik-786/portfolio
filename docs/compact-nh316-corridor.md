# Continuous Puri–Bhubaneswar game corridor

The existing Puri city is retained. Its northeast boulevard junction (near
Innovation City, map landmark 7) now has a drivable northern approach to NH316.
The highway's fictional distance from the gateway to Bhubaneswar Old Town is
about 10.2 km, rather than the real-world reference's 61.5 km to Rasulgarh.
The route passes Sakhigopal Temple, Dasia Bauri Pitha, Pipili Chandua Market,
and Dhauli, then reaches Bhubaneswar. Rasulgarh and other city roads continue
beyond the first Bhubaneswar entrance.

The original OpenStreetMap source data is unchanged, attributed under ODbL.
Only long empty country intervals are shortened. Existing visitor compounds,
market streets, and Bhubaneswar roads retain their local geometry; local
buildings and their collision/navigation logic are reused. Geometry is
streamed as before; the city exterior remains visible briefly across the
highway transition, then is culled. The four-lane road has real-size lane widths.
Roadside approach signs identify the existing visitor turnoffs.

The unified map uses the same game-world road coordinates, retains city
landmarks, and supports pan/pinch zoom and direct destination navigation.
The railway remains the original full-length, independent streamed journey
with all existing stations and train behavior; its line and live position
are projected into the compressed road map, not rescaled in gameplay.
The current helipad/local flight functionality is preserved.

## Channelized Puri bypass

The northeast junction retains the original two-lane boulevard and adds a
separate curved two-way slip road that merges into a four-lane NH approach.
A raised rounded triangular garden and original bronze civic statue occupy
the enclosed traffic island. The island is physically excluded from driving
and walking; road geometry, navigation, guardrails, map paths, vegetation
reservations and metro pier exclusions all use the same junction layout.

Mobile gameplay defaults to fullscreen landscape. A user gesture is required
by browsers for native fullscreen and the subsequent orientation lock.
If the browser does not allow automatic entry after loading, the loading
screen offers one enter-landscape action; Settings → Landscape On/Off
persists the player's preference. The lock is always released on exit.

## Free-driving extension and one city map

The original city's swept car-footprint collision and drivetrain also control
cars on the extended NH and existing destination roads. Both carriageways
work in both directions; braking can transition to reverse, and planted
dividers have paved turning gaps. No turnoff confirmation or fixed lane
progress is required. The same car pose is preserved across the Puri
boundary when returning, and the original city remains visible within
the exterior fog range. Geometry still streams to protect mobile performance.

The city map draws the extended road, all existing regional road branches,
railway and destination markers in the original city's coordinate system.
It is the same persistent map and destination list everywhere on the road.
Bidirectional road-graph routing handles missed turns and return journeys.

## Metro passenger and private driving

The automatic service shifts Track 2's docking point so all six boarding
doors are on the paid side of the moved fare gate, clear of the lift.
The station still has a real animated ticket barrier before the boarding
area. The rooftop bridge passes above the fare boundary; its endpoint
remains in the unpaid concourse.

Passengers begin inside a clear vestibule, never get trapped by closing
doors, and can walk through all three coaches, select all 42 seats and
stand again. The cabin camera has character, exterior and eye-level views.
While driving the private metro, Track 1 is exclusively reserved for it.
Public operation continues on Track 2, and Track 1 resumes its normal
timetable when the private consist returns to the Saffix Tower bay.

### Highway visual and pedestrian update
Six narrow 3.1 m lanes (three each way), 1.6 m planted centre divider and 1.2 m paved shoulders; local foot verges and farm strips remain separate from car collision geometry. Four authored grade-separated junctions serve Sakhigopal, Dasia Bauri, Pipili and Dhauli: the NH main lanes climb a 6.1 m deck, while local service lanes and crossroad remain at ground level. This is a gameplay illustration of proposed highway improvements, not a survey or a claim that the real NH316 is already six lanes. Shared map includes service roads, both carriageways remain connected to visitor roads. Tall open-licensed instanced coconut palms surround Sakhigopal. Walking is independent of car road clearance, uses the actual oriented car footprint in free-drive mode, and preserves public precinct collision boundaries. Terrain/road tiles follow the pedestrian when travelling away from the parked car.

### Spacious passenger cabins and Grand Central platform finish
Metro coaches have a 3.36 m envelope, approximately 2.7 m clear central headroom, shallower seat banks, elevated handles, wide continuous gangways and aligned screen doors. Both intercity trains use a 3.40 m envelope, approx. 2.9 m central headroom, 1.8 m clear standing aisle and widened vestibule connections, while preserving wheel gauge, service timetable, seats and berths. Walk/run input and collision-aware camera positions interpolate between articulated coach frames. Exterior-only scenery and unrelated fleets are culled by range while inside; active meshes and textures remain unchanged in quality. Four platform slabs have non-overlapping structural and finish layers, aligned stone joints, planter flowers around existing columns, and numbered train/service signs. Station entry queues both recorded multilingual public-address clips without buying a ticket; the return platform is announced at Bhubaneswar. All geometry and walkable heights remain in physical game metres.
