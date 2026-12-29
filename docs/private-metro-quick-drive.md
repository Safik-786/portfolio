# Private metro driving and rooftop finishing

Based on production main `131fd7e58174e9002ef9f7ec309ff74244f9f6df`. Public passenger timetables, ticketing, lifts, world layout and the existing performance policy are retained.

- Dedicated Saffix Tower driver train: a guided route remains available from the main platform; when standing beside any coach of the parked train, a single Drive train tap seats the character in the forward-facing cockpit. Doors close in 0.38s; no movement before throttle. Camera look is reset on entry.
- Private game-driver mode only: faster acceleration/braking, an automatically opened door at exact station alignment, 0.7s station wait, and a Skip station action before an approaching stop. Skipping updates the target without teleporting; closed-door and measured public-train spacing constraints remain active. Max private straight-line game speed is 144km/h when track clearance permits; curves and fleet spacing still limit actual speed. Public physics defaults remain unchanged.
- Rooftop/platform: corrected overlapping floor depth surfaces (z-fighting), continuous stone on solid slab, fine flush joints, and instanced rooftop trim. Guided walks jog across the platform. Walking follows elapsed time at 12–60 FPS using bounded sweep collision; this mitigates simulation slowdown, not a guarantee of physical handset GPU performance.
- A finished two-sided private-bay stainless support structure, connected eave/cross beams and anchored posts; the main station canopy includes extra end fascia at interrupted openings. The cab glass and frame share matching corner vertices and closed sill/header/post joints.

Measured in simulation: Tower-to-Puri stop with no public-train delays, 52.1s → 33.1s. Actual public fleet skip test passes with at least 76m distance separation. Tests also verify continuous rooftop/platform surfaces and cockpit frame rays. Real-device rendering and temperature require phone verification.

The full regression suite passed all 83 scripts, with the affected cockpit/geometry/HUD tests repeated after the final gauge update.
