# Live car minimap

The foreground `CoastalMap` switches to `DrivingMinimap` when the current
vehicle state is driving. Walking, railway and air maps, and the existing
expanded map/destination selector remain unchanged. It uses the same compact
Odisha world-coordinate frame as the car, not a separate geographic projection.
Puri's created city streets are explicitly authored game geometry; the city
roads in Bhubaneswar come from the existing licensed OSM road data and mapped
district approaches. NH316 and grade-separated/service roads use the existing
world's geometry and compact route. The simulation is not real-world navigation
or a replica of Google's map artwork.

- Default heading-up view follows the vehicle at a lower-center anchor.
- Pointer drag freezes the map bearing and center. The car continues moving
  through that view. Recenter uses the current vehicle pose and restores follow.
- +/- zoom retains the current center; tapping the map expands the existing
  region/landmark destination chooser. Heading changes follow shortest-angle
  interpolation and reduced-motion mode disables animated transforms.
- Current named road, nearby side roads and public POIs are visible; major roads
  and raised flyovers have distinct widths/casing. Unnamed OSM roads are not
  assigned invented street names. Live route overlay and compact next geometric
  bend/remaining distance appear only when a destination is selected, using
  the existing route planner geometry. The geometric cue is not a real traffic
  or turn-by-turn navigation service.
- Road data is indexed once in 96-metre cells. Per-view cap 680 nearby line
  segments, grouped by width/hierarchy into a small number of SVG paths. The
  map uses a stable world transform for scrolling, at most four road labels
  and up to seven total non-overlapping visible road/POI labels. Spatial
  window recalculates only on a cell or zoom change. Existing route selection
  guide is reused while the car stays near it, replanned if off-route.

Source: `data/bbs-road-corridors.json` and the existing district route data.
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL 1.0; source road geometry and existing world-authored additions are
separate. No Google tiles, API or external map server. The map includes inline
OSM attribution and does not change driving physics or access rules.

Run `node scripts/test-driving-live-map.mjs` for actual CoastalMap SSR mode
selection, OSM source vertices/names, bridge hierarchy, heading-up and pan math,
route cue and rendering limits at 44 representative locations × five zooms.
