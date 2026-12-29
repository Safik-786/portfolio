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
