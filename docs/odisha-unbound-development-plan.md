# Odisha Unbound — phased production plan

Goal: an accessible, recognizable and enjoyable Odisha 3D game, on mobile and desktop. Treat first launch, navigation and fluid camera input as release blockers. All scenes are original gameplay reconstructions informed by public map data and documented landmarks, not survey-grade replicas. Keep live Puri and existing travel routes stable.

## Phases and acceptance
1. Railway seating and driving controls: align seated avatar to physical bench surface; no clipping; custom graphite SVG brake and horn; throttle control, minimal distance-only HUD, desktop parity including all interaction keys and Settings > Help.
2. Bhubaneswar arrival: actual platform and safe train exit; ticket scans before crossing paid boundary; solid footbridge stairs/rails; route to public forecourt and mapped NH316 approach; live position on minimap independent of train chainage.
3. Bhubaneswar roadway: continuous map-aligned roads, split-level bridges with intact crossing and support, sidewalks, fields and roadside buildings; retain correct map locations. Use instancing, distance culling and bounded streamed tiles.
4. Citywide metro: mapped stop anchors, continuous guideway, two tracks, safe station access, ticket purchase and scan, boarding and disembarking, lift travel, comfortable walking and seating, connections to rail/bus/landmarks. In-game metro is fictional.
5. City buses: large original Mo Bus-inspired double-deck coach, working doors, two walkable floors with staircase, 24 usable seats, automatic stop dwell and route service, station interchanges, manual passenger controls and live map. Continuous background buses are non-boardable; use the ticketed service.
6. Baramunda ISBT: BDA documented site ~15.5 acres; mapped public approach and depot; supplied photos reference the silver curved facade, gold branding and large canopy. Spacious concourse and bus bays; preserve physical access.
7. Esplanade: documented 5.06-acre site, distinct building footprint and floor area; supplied reference facade and forecourt; retain four playable public floors, walking and vertical travel, metro/bus link.
8. Nandankanan rail: optional separate northbound continuation beyond the existing BBS endpoint; approximate mapped corridor and park access, clear fictional terminal designation, continuous rail curve, solid platforms and station boundary, zoo access.
9. Jagannath Temple: publicly documented and openly licensed architectural references, map-derived precinct, entrances and approach; original Kalinga stone wall/pillar/carving geometry, navigable courtyards/interior, stable collision and unobstructed player paths. Respect religious access restrictions and avoid pretending to know undocumented interiors.

## Release criteria
- Verify scoped route/collision/interaction tests for new features; run complete existing test suite and production build.
- Clean diff, independent coherent Git commits, no unrelated changes or force pushes; preserve rollback checkpoint.
- Push normal fast-forward, verify deployment success and exact live build assets.
- Report only verified deliveries and clearly distinguish automated checks from real-device visual and performance playtesting.
