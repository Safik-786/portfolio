# Mature courtyard and flowering ornamental trees

The **Jacaranda Tree** by **Rico Cilliers**, with guidance by Rob Tuytel,
is published by [Poly Haven](https://polyhaven.com/a/jacaranda_tree) under
[CC0](https://polyhaven.com/license). Its original independently licensed
mesh has been adapted: root/trunk shape and branch structure are retained,
minor low branches pruned, exposed root flare enlarged, the trunk lifted
and foliage raised for head clearance. A two-stage geometric
simplification creates compact near and far meshes. The foliage card
geometry follows the source tree's leaf distribution, but **all three
green, pale pink blossom, and green-with-pink-flower spray atlases are
originally drawn in the bake script**. The blossom variants are fantasy
ornamentals inspired by cherry blossom and jarul, not claimed botanical
scans. The watermarked stock reference was used only as visual direction;
no pixels, watermark removal, or stock model extraction is involved.

Reproduction:
1. Obtain the official source using
   `https://api.polyhaven.com/files/jacaranda_tree`, selecting
   `gltf -> 1k -> gltf`. Download the glTF, its shared
   `jacaranda_tree.bin` (208,307,808 bytes, MD5
   `ae25eacd5e67ea2e9bbbaa2854b6ed99`) and the four included 1k JPG
   textures `trunk_diff`, `trunk_nor_gl`, `branches_diff`,
   `leaves_diff` into the indicated `textures/` folder.
2. Install Python dependencies `numpy scipy Pillow fast-simplification`
   (0.2.0 was used for the simplifier).
3. From the repository root:
   `python scripts/vegetation-source/bake-mature-tree.py SOURCE_DIR src/three-world/assets`.

Only the optimized outputs are committed. All three variants share a
single normalized one-metre mesh rig with bark and canopy LODs; the
material masks the leaf alpha, rather than rendering sorted transparent
canopies. Local asset size is approximately 1.4 MB in total (7,564 near triangles and 1,655 far triangles). The tree
root/footprint is grounded at the model origin. The authored temple
planting beds remain in the same locations, with a single mature tree
per smaller bed. Flowering trees are confined to exterior tower/city
garden areas and never replace sacred greenery or palms. Near/far
instanced batching refreshes every 220 ms with hysteresis and a 260 m
outer distance cap. A maximum of 32 falling petals across the two nearest
flowering trees is animated only within 24 m; reduced-motion mode disables
petals completely.
