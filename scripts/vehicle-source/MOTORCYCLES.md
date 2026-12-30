# Motorcycle asset provenance

The three motorcycle game variants are reference-inspired adaptations, not official BMW, Royal Enfield or Kawasaki CAD models. No paid assets or model generations were purchased.

- **Free Concept Sport Bike**, **3DHorse**, [original Sketchfab model](https://sketchfab.com/3d-models/free-concept-sport-bike-57b48aa4e3e441868123f47a7145fe87), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Objaverse GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-018/57b48aa4e3e441868123f47a7145fe87.glb), [per-model metadata](https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/000-018.json.gz).
- **Classic Motorcycle**, **DeclanLea14**, [original Sketchfab model](https://sketchfab.com/3d-models/classic-motorcycle-f246ff1a68d3459892f9420b744a58b6), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Objaverse GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-110/f246ff1a68d3459892f9420b744a58b6.glb), [per-model metadata](https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/000-110.json.gz).

Both archive entries mark the models downloadable with license `by`. Adaptations: decimated, reoriented and quantized source wheels, discs and selected mechanical components; separately articulated wheels; original bespoke coachwork, tank, exhaust, livery, front lights, controls and seats styled after photographs of a BMW S1000RR, Royal Enfield Classic 350 and Kawasaki Z900. Manufacturer names are used for visual identification only, not endorsement. The exact photographs are styling references; this is a fan-made game interpretation.

Reproduce the compact mesh data with:

```sh
blender -b -t 4 -P scripts/bake-motorcycles.py -- sport.glb classic.glb src/three-world/assets/motorcycleMeshes.js
```

Engine foley: six **original procedural** audio loops based on the four-stroke combustion pulse frequency, distinct exhaust resonances for the S1000RR inline four, Classic 350 single and Z900 inline four, RPM crossfades and throttle-dependent filtering. No real motorcycle recording is claimed. Reproduce with `python scripts/render-motorcycle-audio.py`.
