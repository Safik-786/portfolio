# Bhubaneswar road, station and transit finishing audit

Based on e77b6a8 and the existing map-derived topology. No street or metro routes were relocated; existing airport, mall, temple, bus terminal, and zoo visitor entrances are preserved.

## Physical floor and edge consistency

- Shared mapped-road foot surface uses the same road/sidewalk top heights as the rendered grade profile. A walking person's prior absolute floor height selects the continuous layer, including bridge ramps and the upper deck; it does not jump down/up at an overlapping street. Raised decks exclude the shoulder beyond their physical parapet. Private rail visitors and free regional drivers retain that physical height when walking.
- The BBS north connector retains its existing physically elevated road over the extended railway. Street edges, the opening of the lift, and the upper metro station shaft remain governed by existing collision and fare controls.
- City metro access paths are now solid, short grade-following instanced spans with flush joints, instead of midpoint-height flat blocks. City street lift ramps have grade-following side guards, anchored posts and base plates with open approach ends. Their collision uses the same guard placement.
- Bridge parapet splices and reflective markers remain inside the physical existing barrier; sidewalk seams and tactile crossing pads are flush, and only rendered near the player. No new barrier is placed across a real roadway, station entrance or public pedestrian approach. Flat streets do not receive indiscriminate railings; the grade-separated road edges are the priority.

## Bounded rendering and measured audit

Node/Three.js geometry audit, same positions at BBS forecourt and Rasulgarh, before/after:

| Scene sample | Visible mesh/instance batches | Submitted geometry triangles before frustum culling |
| --- | --- | --- |
| BBS transit near hub, before | 946 | 448,766 |
| BBS transit near hub, after | 816 | 449,342 |
| Rasulgarh 25 road tiles, before | 188 | 176,350 |
| Rasulgarh 25 road tiles, after | 195 | 183,118 |

These are scene-graph counts, not real GPU draw-call traces or Android frame rates. Road detail has a small bounded local geometry cost; it is not repeated across all distant tiles. Transit has ~14% fewer visible mesh/instance batches at the sampled hub. The 34 km metro alignment still retains its full shape, but only nearby structural tiles allocate InstancedMeshes (11 of 176 at the sampled hub), then dispose as the visitor moves. Shelters stream by station and batch repeated static pieces; portrait/sign textures remain separate and are released on eviction. An existing 25-tile road bound is preserved.

Regression `scripts/test-bbs-city-detail-budget.mjs` verifies physical grade in 0.1 m steps, visible parapet ray intersections, elevated edge rejection, private visitor ramp motion, open entrance center with side guard collision, bounded detail batches, and tile recycling/cleanup. No actual Android FPS, device GPU profile, or survey-quality real-world architectural reproduction is asserted.
