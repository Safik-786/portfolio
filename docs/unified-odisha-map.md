# Connected Odisha navigation map

- Every existing city landmark and metro station row is a direct route button. Metro rows reach the street-side lift approach or the public drop-off instead of attempting to drive onto elevated tracks.
- Puri corridor and Bhubaneswar destinations are visible in the same list without typing. A regional destination selects the full Odisha overview; Puri and Follow buttons retain detailed local views.
- Puri, NH316, regional streets and the intercity railway share a metre coordinate frame. The authored city is translated so its motorway gateway exactly coincides with highway chainage zero. The blue route continues through the seam and the route bar counts both portions.
- The train HUD uses the same overview and a player-centred compact map. Rail green, metro orange, roads cream, current route blue; the tower helipad and current flight position are shown in the common map. Dashed station-transfer marks denote the existing scene handoff rather than nonexistent physical tracks or roads.
- The actual 3D worlds remain streamed separately to preserve performance. The map does not add new rail-to-road gameplay transfers or an intercity helicopter flight controller; local sightseeing remains supported.
- Verify: `node scripts/test-direct-map-selection.mjs` tests 18 drivable local destinations, every selectable row, selected states, exact coordinate/blue-route seam, full journey distance, train marker and helipad. Existing HUD and map-navigation tests continue to apply.
