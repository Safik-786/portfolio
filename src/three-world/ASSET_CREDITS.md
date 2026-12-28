# Third-party 3D assets

- Casual man, animated: Quaternius, [Animated Men Pack](https://quaternius.com/packs/animatedmen.html), CC0. Converted GLB from [CodePawl Quaternius GLB dataset](https://huggingface.co/datasets/codepawl/quaternius-glb), path engine/animatedmen__Male_Casual/animatedmen__Male_Casual.glb. Only idle, walk and run animations are used.
- Oak veneer and floor tiles: Poly Haven, [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01), [Floor Tiles 02](https://polyhaven.com/a/floor_tiles_02), CC0. 
- Interior HDRI: Poly Haven, [Lythwood Room](https://polyhaven.com/a/lythwood_room), CC0.
- [Poly Haven license](https://polyhaven.com/license).
- Research reference: [three-player-controller](https://github.com/hh-hang/three-player-controller). Camera and movement are implemented locally; no repository code is copied.
- Technology logos: existing react-icons dependency; logos identify technologies, not endorsements.
- All room geometry and interactions are original, built for this portfolio.

- Atmospheric coastal sky: Three.js Sky shader; the previously downloaded beach HDRI is retained only as an unused reference, not displayed.
- Coastal sand diffuse, normal, roughness: Poly Haven, [Aerial Beach 01](https://polyhaven.com/a/aerial_beach_01), CC0. These are embedded local textures; scenery, villas, palms and water geometry are original.

## Reusable botanical assets
- [Diffuse Transmission Plant](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/DiffuseTransmissionPlant): original asset Rico Cilliers / Poly Haven, CC0; materials and animation Eric Chadwick, Darmstadt Graphics Group GmbH, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Rendering uses the static mesh and removes the embedded lights.
- [Kenney potted plant via OpenPlan3D](https://github.com/laanlabs/openPlan3D): CC0, original Kenney asset. Local tabletop plant.
- [Coconut Palm Tree](https://mint.gg/free-3d-models/coconut-palm-tree), [Potted Kentia Palm](https://mint.gg/free-3d-models/potted-kentia-palm), [Oak Tree](https://mint.gg/free-3d-models/oak-tree), [Boxwood Hedge Section](https://mint.gg/free-3d-models/boxwood-hedge-section): Mint's published CC0 models. Downloaded as self-contained GLBs.
- Research also reviewed [Shapespark's optimized CC0 plant kits](https://github.com/shapespark/shapespark-assets) and [StarKnightt/island](https://github.com/StarKnightt/island) (MIT). No code/assets copied from those two.

## Realistic playable avatar
- Generated specifically for this portfolio with [Ara 3D Gen](https://github.com/olatunde85/3d-gen), npm `ara3d@0.34.0` (MIT), using the CC0 MakeHuman body, skin, hair and clothing assets. Recipe: `scripts/realistic-avatar.recipe.json` (no proprietary person scan). Optimized with [meshoptimizer/gltfpack](https://github.com/zeux/meshoptimizer), preserving the 69-joint skin and facial morph targets.
- Walk, run and chair sitting clips: CMU Graphics Lab Motion Capture Database. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Used as part of the playable portfolio, not sold as motion data. See [Ara's asset license](https://github.com/olatunde85/3d-gen/blob/main/scripts/ASSETS_LICENSE.txt). The old CC0 Quaternius model remains the fallback.
