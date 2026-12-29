# Executive private jet model
**Gulfstream G600** by **RBG_illustrations**, [original Sketchfab model](https://sketchfab.com/3d-models/gulfstream-g600-26939248896742e68d1042e4d7d3682c), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Retrieved from the openly distributed [AllenAI Objaverse GLB archive](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-019/26939248896742e68d1042e4d7d3682c.glb). [Per-object metadata](https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/000-019.json.gz) entry `26939248896742e68d1042e4d7d3682c` confirms author RBG_illustrations, `license:"by"`, `isDownloadable:true`.
Changes: compact quantized geometry (7,138 triangles), proper body-space meter scale/conversion, pearl and ink bronze livery, cabin transparent glass, original independent cockpit and executive seating details, grounded animated/retracting landing wheels, functional game controls and scenery. The original small windshield is smoothly enlarged along with adjacent body coordinates so the in-game pilot camera has an actual line of sight; hidden native wing/pylon spans are clipped only inside the cabin above the floor to accommodate the interior view. The underlying silhouette is the licensed artist model. The aircraft and airport are stylized arcade-scale civilian game simulations, not branded airline services or operational aircraft training.
Bake:
```sh
blender -b -t 4 -P scripts/bake-jet.py -- /path/to/source.glb "$PWD/src/three-world/assets/jetMeshData.js"
```
