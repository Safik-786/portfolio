# Guardrail contact: early stops and first-impact hitch

Reproduction on the previous 8708e88 build:
- Puri BMW used a 1.3845 m symmetric half-width while finished visible body width was approximately 1.033 m; its front extent was padded to 2.57 m while geometry reached 2.269 m. The G-Wagon similarly used a front extent of 2.698 m vs 2.365 m visible. This made contact appear too early.
- A repeated deterministic straight Puri sweep measured approximate 0.67 ms mean physics contact frames. A raised Bhubaneswar parapet sweep measured ~3.98 ms mean / 9.54 ms p95 (one hosted CPU; not a device FPS measurement).
- The BMW first impacted frame called the real coastal-drive pose and contact effects and took ~587 ms in one hosted run. Its scratch renderer had to run 41 full triangle raycasts across detailed licensed exterior meshes.

Changes:
- Compute asymmetric conservative road envelope once from visible closed-body coachwork/mirrors/tires, including front wheels at steering extremes and 45 mm safety pad. No hidden proxy shells or backfire effects. Preserve legacy vehicle-to-vehicle parking SAT envelopes. Copy the measured footprint to rented fleet clones.
- Preserve collision samples, swept advancement and normals for real contact; boolean refinement probes short-circuit without computing contact gradients. Index exact finite Puri corner domains, use squared distance for street/obstacle rejection, and avoid repeated candidate allocations and hidden mapped bridge projections for regional clearance.
- Exact projected triangle bins warm on scene setup and restrict scratch raycast candidates without changing surface intersection. Rotated/small/multi-material meshes fall back to the original native raycaster.
- No disabling rail collisions, scratch effects, braking, bike backing, or collision response.

Verification: all five production cars and regional clones, actual guardrail approach and first-contact distances, exact ray hit coordinates against native Three raycasts, regional mapped clearance against old projection formula, raised parapet sweep, all eight car-contact regressions, motorcycle local/regional controls, layout and gateway/road corridor tests. An optimized warmed benchmark measured the BMW first-contact effect ~22 ms (focused rerun ~17.5 ms); regional contact mean approximately 0.55–1.54 ms depending hosted load. These are indicative CPU timings with variability and do not guarantee FPS on Android or rule out GPU/streaming stalls.
