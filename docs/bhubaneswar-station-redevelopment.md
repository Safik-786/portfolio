# Bhubaneswar railway station — phased redevelopment in Odisha Unbound

The target is a game interpretation of the supplied large station concept render, with a tall central glass atrium, sandstone Odisha architectural reliefs, branching structural columns, deep curved roof, and landscaped approach. The supplied image is explicitly a representational concept, not a measured as-built photo. Official [Indian Railways redevelopment context](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2288381&lang=1&reg=1) confirms the east and west station buildings, air concourse, elevated approaches and foot-over-bridge works; retain mapped road and rail links but do not present invented game geometry as a real survey.

## Incremental acceptance checklist

Work in the listed order. Preserve the existing functional Puri station, regional trains, fares, scans, platform arrival/boarding, bus fleet and metro. Do not publish an incomplete non-walkable shell as a finished station.

| Phase | Small deliverable | Required evidence before advancing |
|---|---|---|
| 1 | Footprint and scale | Measured world bounds; no overlap with rail/platform/roads; eye-height framing. |
| 2 | Main columns | All bases grounded, supports join roof, existing walking corridors clear. |
| 3 | Curved lattice canopy | Connected beams, continuous roof skin, clear passage, roof elevation samples. |
| 4 | Glass atrium | Coherent transparent panes, actual door apertures, no opaque walls through doors. |
| 5 | Sandstone facade | Window/stone panel alignment; consistent materials, no z-fighting. |
| 6 | Odisha relief carvings | Actual carved/embossed detail and batched geometry; visually inspect. |
| 7 | Entrance steps and ramps | Real floor support, safe step height, solid handrails, walk both directions. |
| 8 | Approach and elevated road | Connected rendered lanes and vehicle/foot support, clear grade joins and accurate map. |
| 9 | Pickup/drop-off and parking | No vehicles/bus bays blocking pedestrian path; correct grounded wheel contacts. |
| 10 | Footpaths, kerbs and dividers | Smooth walkable continuous pavement; physical separation from planted areas. |
| 11 | Gardens and trees | Raised landscaped islands, grounded planters, reusable tree LOD, no wall clipping. |
| 12 | Exterior lighting | Consistent pole heights and luminaires; no excessive real-time lights on mobile. |
| 13 | Ticket hall | Real counters, staff, four reusable vending points; contextual purchase button. |
| 14 | Waiting areas and interiors | Solid seating and seated posture, circulation, clear floor; realistic finishing. |
| 15 | Concourse, lifts and accessibility | Physical high-level passage, connected stairs/lifts and entry/exit to each platform. |
| 16 | Platforms and coach signs | Actual safe platform heights, canopy structure, track clearance, matching coach names. |
| 17 | Ticketing, metro and bus connections | Full real-controller train-to-street-to-metro/bus trip, entry/exit scan and boarding. |
| 18 | Collision, walking and performance audit | Sweep routes every 0.2 m, check support and walls, inspect both mobile/desktop layouts, profile draw calls and frame work; no device FPS claims without actual measurement. |

## Release gate
Each phase: record actual scene/geometry evidence, run targeted and adjacent integration tests, run production build, commit separately. Deploy complete coherent tested increments, verify Vercel success and exact served assets. Keep the previous functional routes until the replacement has passed the full journey. A test that merely skips a failure or asserts an arbitrary relaxed threshold is not a fix.
