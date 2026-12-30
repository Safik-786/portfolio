# Realistic avatar asset pipeline

The runtime uses the checked-in `src/three-world/assets/realistic-man.glb` (about 2.78 MiB) and the open-source recipe next to these scripts. It does not need Ara or Blender installed.

Regeneration tools: Node 20+, Python 3 with NumPy and Pillow, Ara 3D Gen 0.34.0 and gltfpack 1.3.0. Use `ARA3D_TELEMETRY=0` for local offline builds. Export the recipe at medium detail in place with only `idle,walk,run,sit_idle`. The current recipe uses standard healthy proportions. Export `scripts/realistic-avatar.recipe.json` and `scripts/avatar-assets/collar-reference.recipe.json` using the matching body at medium detail; these are intermediate references only. Run `formal-developer-shirt.py source.glb matching-collar-reference.glb dressed.glb` to construct the relaxed button-up with matching folded collar, original black silk tie and clear black frames. Ship only the dressed asset. The earlier `developer-shirt.py` and `patch-neck.py` remain for older recipes.

Run `refine-hair-and-face.py dressed.glb refined.glb` for the compact dark fringe and closer-fitting glasses. Run `refine-material-detail.py refined.glb detail.glb` for black hair-fibre, indigo denim twill, and subtle skin-pore normal textures, then `compact-textures.py detail.glb textures.glb`. Finally run `gltfpack -i textures.glb -o realistic-man.glb -cc -kn -km -ke -ar 14 -vp 16 -vt 14 -vn 10`. Verify `node scripts/test-realistic-avatar.mjs`, `node scripts/test-vehicle-exit.mjs` and a close-up preview before replacing the runtime model.

The four in-place motion clips use body-specific speeds measured from a separate root-motion export (walk 1.515 m/s and run 3.713 m/s before 1.78 m normalization). The runtime shortens the full sprint into a phase-aligned walking/running blend with a 3.6 m/s jog limit, reduced pelvis motion, and smoothed skinned shoe-contact correction. Regression samples steady gait at 30 and 60 FPS. See the asset credits for the MakeHuman and CMU licenses.

## Fitted crown and lean portrait revision
The original packed avatar at Git commit a1838b25b389a70b16b0fbde9e04b12481d0cfc1 is the input. Do not apply the sculpt repeatedly to an already revised GLB. The original CC0-derived head and body are retained; this revision changes base geometry, material lighting and localized clothing fit while preserving the original skeleton, animations and facial morph deltas.
```sh
git show a1838b25b389a70b16b0fbde9e04b12481d0cfc1:src/three-world/assets/realistic-man.glb > /tmp/portrait-base.glb
node scripts/avatar-assets/decode-meshopt.mjs /tmp/portrait-base.glb /tmp/portrait-decoded.glb
python scripts/avatar-assets/crown-and-lean-portrait.py /tmp/portrait-base.glb /tmp/portrait-decoded.glb /tmp/portrait-revised.glb
```
The sculpt uses NumPy, SciPy and Pillow. It raycasts the actual skull for a continuous head-weighted crown underlayer and tapered locks, reforms the lower face, uses a natural dark iris and black hair material, reshapes torso/sleeve/denim around existing bones, and fits the rear shirt collar. The original compressed animation and skin buffers remain intact. Run `node scripts/test-avatar-crown.mjs` for actual skinned crown/rear coverage in rest, idle, walk and run, plus avatar gait and jet-ski grip/vehicle-exit tests.

## Natural cheek contour
The existing packed avatar at commit `012275d` is the input to this small, one-time correction. Retain the original hair, glasses, eyes, mouth, rig, clips, textures and facial morph targets. The sculpt fills the hollow below each cheekbone and gently rounds the lower jaw (510 vertices, maximum displacement 10.75 mm), without changing the rest of the body. Do not apply it repeatedly.
```sh
git show 012275d:src/three-world/assets/realistic-man.glb > /tmp/avatar-face-before.glb
node scripts/avatar-assets/decode-meshopt.mjs /tmp/avatar-face-before.glb /tmp/face-base-decoded.glb
python scripts/avatar-assets/restore-natural-cheeks.py /tmp/avatar-face-before.glb /tmp/face-base-decoded.glb /tmp/avatar-face-after.glb
```
Verify avatar, crown, locomotion, vehicle seating and both religious wardrobe variants. Close-up visual verification remains necessary on a functioning WebGL browser.

## Natural portrait refinement
Subsequent refinements use the original pre-portrait face (`a1838b2`), not an accumulated cheek sculpt. `natural-portrait.py` corrects all eight related facial surfaces using the original topology, blends into the unchanged neck and keeps the current hair, glasses, materials, skeleton, motion clips, clothes and morph deltas. It replaces only existing uncompressed face position/normal buffers, preserving the mobile asset budget. Verify the actual geometry using a close-up render as well as all avatar regressions.

## Original-face styling and animation pass

The original deployed avatar at `a18eae1618baa113782a64aa26778c623604f097` is the only input. Preserve the original face, cheek and jaw proportions, face materials, glasses, existing hair silhouette, rig, morphs and all four animation clips. The earlier more strongly sculpted face was rejected and must not be shipped. The conservative pass adds tapered fine hair strands to the existing hair surface, makes small cloth/body refinements below the neck, and provides a reversible timed blink overlay in the player. Keep the GLB under 4 MiB and regression-test actual gait and rider IK. No change to global lighting or boost speed.

```sh
node scripts/avatar-assets/decode-meshopt.mjs original.glb decoded.glb
python scripts/avatar-assets/anime-realism-portrait.py original.glb decoded.glb revised.glb
node scripts/avatar-assets/decode-meshopt.mjs revised.glb revised-decoded.glb
python scripts/avatar-assets/verify-preserved-face.py decoded.glb revised-decoded.glb
node scripts/avatar-assets/pose-preview.mjs revised.glb revised-decoded.glb posed.glb
blender -b --python scripts/avatar-assets/render-portrait-preview.py -- posed.glb portrait.png front
```

The pose preview exports the exact skinned Idle clip frame for offline rendering, not a live game screenshot. The movement audit samples actual `makePlayer` gait at fixed 30/60 simulation Hz and reports shoe-contact slide proxies; it is not a device FPS benchmark. Use `node scripts/avatar-assets/audit-movement.mjs`.
