# Explore Odisha — performance release

Stable rollback: `stable-2026-12-29-odisha-city` (`5f8b10f0e766d07872e077d5bf89a6bd101fb24e`).

## Quality-preserving changes
- Mobile Auto/Low targets 30 FPS; High and desktop Auto target 60 FPS. Indoor static overlays render at 10 FPS while simulation retains its configured cadence. Active movement and vehicle interaction retain the regular budget.
- Throttled HUD updates, cached riding targets and parked vehicle transforms, and avoided redundant active vehicle updates.
- A* uses a heap and spatial collision probes without changing collision rules or route ordering.
- Exterior visuals are hidden only from enclosed tower rooms when no exterior portal/window intersects the camera frustum. Existing geometry and materials remain unchanged. Large opaque distant glazing batches are spatially tiled for culling.
- Best-effort shader warmup during loading, when supported. No model, texture, world layout, or gameplay assets removed or simplified.

## Verification
- All 81 regression scripts passed, including performance policy, transport, lifts, temples, navigation, character/vehicle behavior and tourism access.
- 21 room routes, with 245 colliders, matched the stable baseline exactly (SHA-256 `c0654a27a586045c2591f6100e2ccbc6370340ffc5ffcde1721ec6f54bff40cb`). Three runs of each route: median CPU pathfinding 22.72 ms → 3.77 ms; p95 62.78 ms → 9.33 ms (same test environment). Coastal static geometry total: 382,344 triangles in both builds.
- `node scripts/benchmark-three-world.mjs` reproduces the CPU and geometric-frustum proxy measurements; these are not physical-device GPU measurements.
- Add `?perf=1` to `/3d` for FPS, p95 frame interval, calls, triangles, CPU render submission time and DPR. Physical-device thermal/fps validation remains necessary; actual temperature and zero-lag claims cannot be verified from the test computer.
