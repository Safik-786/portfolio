# Realistic avatar asset pipeline

The runtime uses the checked-in `src/three-world/assets/realistic-man.glb` (about 3.1 MiB) and the open-source recipe next to these scripts. It does not need Ara or Blender installed.

Regeneration tools: Node 20+, Python 3 with NumPy and Pillow, Ara 3D Gen 0.34.0 and gltfpack 1.3.0. Use `ARA3D_TELEMETRY=0` for local offline builds. Export the recipe at medium detail in place with only `idle,walk,run,sit_idle`. The current fitted athletic top does not require the previous oversized-shirt neckline repair. The optional `patch-neck.py` remains for earlier recipes.

Run `refine-material-detail.py source.glb detail.glb` for original hair-fibre and subtle skin-pore normal textures, then `compact-textures.py detail.glb textures.glb`. Finally run `gltfpack -i textures.glb -o realistic-man.glb -cc -kn -km -ke -ar 14 -vp 16 -vt 14 -vn 10`. Verify `node scripts/test-realistic-avatar.mjs`, `node scripts/test-vehicle-exit.mjs` and a close-up preview before replacing the runtime model.

The four in-place motion clips use body-specific speeds measured from a separate root-motion export (walk 1.609 m/s and run 3.943 m/s before 1.78 m normalization). The runtime scales cadence by actual locomotion speed. See the asset credits for the MakeHuman and CMU licenses.
