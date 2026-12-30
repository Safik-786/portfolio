# Intercity station structure and boarding hall finishing

The shared Grand Central / Bhubaneswar / Nandankanan terminal kit remains
an original game station, not a surveyed real station building or an
engineering construction plan. Existing four platforms, three track pairs,
rail clearance, platform height, fare gates, stairs and high bridge are
preserved. Train-running geometry is not changed by this architecture patch.

## Finishes and supports

Seven repeated platform canopy bays retain the measured existing column
positions. Satin-steel columns have floor plates, capped heads, joined
crossheads, knee braces and continuous ridge/eave beams. Pitched roof
panels and soffits align on the repeated grid, with finished end/ridge/eave
fascia. All platforms share instanced meshes rather than a unique object
per beam. The Puri concourse entrance canopy has symmetrical wall-mounted
tie rods and connection shoes; terminal interior ceiling beams meet the
perimeter girders and soffits. Catenary station portals have anchored mast
bases, connected headers and hangers.

The footbridge is a continuous deck carried by sixteen platform piers and
closed side girders, with repeating paired roof posts and capped roof
edges. Separate support datums for lower platform and deck prevent
unintended snapping upstairs; the elevated guards prevent falling.
The staircase flights use overlapping stone treads on continuous
stringers, with flush anti-slip nosings. The support piers are outside the
stair corridor and train envelopes; their footprints block physical
movement in the same shared station layout.

Bench cushion tops retain the calibrated height, with connected metal
underframes, base plates, pedestal stretchers and supported backs. In BBS
and Nandankanan terminal visits, nearby waiting seats can also be used
and exited at their original supported approach.

## Tickets and coach positions

Four actual floor-mounted ticket kiosks share the collision/action
coordinates INTERCITY_TICKET_KIOSKS. Purchase choices show only within
1.8 m of an actual front panel or staffed desk and on the concourse floor;
no purchase button appears remotely. Existing fare authorization, opening
ticket gates and train-ticket selection stay intact. BBS and Nandankanan
visitors can purchase a platform ticket and scan it at the existing gate.
A platform ticket does not create a new railway journey.

Coach displays mount to the connected canopy or bridge piers. S1–S4 and
C1–C5 are derived from active train class, INTERCITY_CAR_OFFSETS,
passenger-coach count and running direction. The locomotive is not
advertised as a passenger coach. A/B classes are not displayed because
the current trains do not contain those classes. Parked Puri trains
receive matching signs; arrival terminals assign signs when an actual
train service enters their visible range.

## Tests

Run node scripts/test-rail-station-structure.mjs for actual geometry, every
stair tread, bridge and underpass supports, seated-foot floor raycasts,
four kiosk footprints/proximity, Puri and terminal purchase/scan flow, and
directional coach positions. test-station-seat-alignment.mjs tests the
production avatar mesh, seat/backrest clearance and soles.
test-railway-civic-and-guardrails.mjs, test-private-bbs-platform-exit.mjs,
test-intercity-footpaths.mjs and test-intercity-visit.mjs exercise actual
entry/exit and train flows. test-rail-ticket-proximity-hud.mjs checks the
conditional bottom action row.

### Staffed railway counters
The original CC0 MakeHuman/Ara character is baked at a relaxed standing
pose with meshoptimizer (8,123 body triangles plus a tiny name badge, no
rigged copies or runtime animation). Three employees occupy the existing
staffed concourse desks at Puri, Bhubaneswar and the virtual Nandankanan
terminal. Their shared placement data fixes both feet to the real `.24`
floor, faces the customer and matches physical collision. One instanced mesh
per concourse keeps the three role-specific staff to one draw call. Self-
service ticket kiosks and unattended metro fare gates remain unobstructed;
no staff are placed in train doors or on public circulation lanes.

`node scripts/test-rail-counter-staff.mjs` checks the actual rendered
station meshes with eye-height rays, grounded soles, physical desk/NPC
collisions, ticket proximity, self-service clearance, mobile triangle
budget and resource release. The staff asset has no external runtime source.

### BBS platform-specific finish and coach positions

Bhubaneswar keeps the .92 m walking/coach-floor datum on all four platforms.
The low-profile tactile strip is now outside the bridge-pier plinth footprint;
the continuous 2.5 m lateral passenger passages remain unobstructed. A single
repeating bump texture plus sparse raised studs replaces dense tactile meshes.
The BBS-only steel fascia and coach-board supports are instanced.

BBS public return service on track 1 boards from platform 2 (the negative
doorway side), while outward arrivals on track 3 use platform 3. The assigned
coach labels match actual stopped car transforms. The private service's
driver-cab board points to its physical cab doorway at ±51.9 m. Its actual
four sleeper coach plaques are S1–S4; Vande Bharat has C1–C5. No A/B labels are
invented because these stock models have no air-conditioned A/B cars.
The per-platform title follows the assigned service, not a permanently
incorrect route label. Puri and Nandankanan use their original signs.

Run `node scripts/test-bbs-platform-finish.mjs` for actual slab/tactile raycasts,
platform boundary checks, physical coach alignment, both public return and
private driver doorway boarding. BBS ticket machines have the practical
2.45 m front-facing purchase range; other terminals retain the old range.

### Connected BBS station journeys

The BBS arrival controllers now share the same collision-planned walking
stages through the paid platform area, physical bridge/stairs, scanner,
ticket hall, metro entrance and exact scheduled bus waiting bay. A small
world-space blue arrow follows the next reachable waypoint on the actual
support surface. Manual movement cancels auto-walking; buttons can resume
the route. The arrow disappears if support is blocked. Returning from the
city preserves the previous train entitlement until the user purchases a
different ticket. A platform-only ticket authorizes the station platforms,
not the public coach doorway or private cab; the correct return fare or
driver access can be bought from an actual staffed counter or ticket kiosk.
Only BBS receives these new controls; other terminal routes are unchanged.

Run `node scripts/test-bbs-station-multimodal-return.mjs` for both complete
Puri–BBS journeys, metro and Mo Bus round trips, platform-only rejection,
repurchase, scanner crossing, actual return doorway and private throttle
driving back to Puri. The new guide does not modify the city bus scheduler.

### Phase 18 — final physical and performance audit

The BBS side sandstone return wall and interior dado now share their actual
collision footprints; avatars cannot pass through the visible side lining.
The elevator landing/cabin margins include the real door and panel thickness.
All four lift shafts share static material instance batches while their doors
and cabins still move independently (52 → 32 eligible meshes, unchanged 2,688
triangles). The thin 18–21 mm stair/platform balusters use eight smooth
radial segments rather than twelve, preserving bounds and raycast support.
Exterior two-pass glass remains intact to preserve its tested appearance;
only the lift glazing uses a single-pass flag. The detailed BBS yard is hidden after the visitor travels beyond
780 m and shown again inside 650 m. The lightweight route arrow is attached to
an independent local-frame group, so distant bus-bay guidance remains visible.

`node scripts/test-bbs-station-final-audit.mjs` verifies 2,855 rendered support
samples and 679 solid collision/fare boundaries, exact resource disposal on
service changes, retained lift geometry, and zero eligible station meshes
when far-culled. The complete local BBS yard with three active coach-board
sets and no separate train meshes has 460 eligible mesh submissions,
168,739 triangles, 7,828 instances, 96 geometries, 138 materials and 76
textures. Actual submitted render counts are frustum dependent.

The full multimodal journey regression now also asserts the station is
physically culled at distant destinations and restored when the player
returns. BBS-only responsive action controls reserve the real movement
control area and use 44 px minimum touch targets; the vehicle offer shares
that action stack. The portrait navigation cue remains clear of the map.
For real Chromium CSS/layout and WebGL submission checks, start the Vite dev
server on port 5189, then run
`CHROMIUM_EXECUTABLE=/path/to/chromium python scripts/test-bbs-station-hud-browser.py`
with Python Playwright installed. This exercises actual components and
click bindings at 1440×900 desktop, 915×412 and 667×375 mobile landscape,
and 390×844 portrait (orientation dismissed). Software/browser draw counts
are not a claim of FPS on a physical phone.

Measured in Chromium software WebGL at 1440×900: exterior 463 draws /
169,771 triangles, hall 317 / 137,107, platform 208 / 97,554. At 915×412:
exterior 463 / 169,771, hall 338 / 151,777, platform 225 / 98,114.
The hidden yard submitted zero draws at both dimensions and restored the
same retained render resources. Comparing lift-glazing two-pass and
single-pass renders: exterior pixels identical, platform mean absolute RGB
channel difference 0.134/255 and 0.572% of pixels differ by more than eight
levels; five extra transparent draws eliminated. Exterior glass is kept
two-pass. Actual React browser HUD: 48 viewport/state combinations,
60 mobile targets at least 44 px, 28 action bindings and zero measured
joystick/map/viewport button overlaps. These are render/layout measurements,
not physical-device frame rate.
