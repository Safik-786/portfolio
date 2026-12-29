# Audi R8 source and mobile adaptation
**Audi R8** by **lotus_overlord**, [original model on Sketchfab](https://sketchfab.com/3d-models/audi-r8-2dee503c05f940739ff6f9e2b3562337), licensed [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

The author-published source was retrieved from AllenAI's openly distributed Objaverse archive: [GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-123/2dee503c05f940739ff6f9e2b3562337.glb) and [per-object metadata](https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/000-123.json.gz) (entry `2dee503c05f940739ff6f9e2b3562337`: `license:"by"`, original creator `lotus_overlord`, `isDownloadable:true`).

Changes: merged material-aligned body parts, decimated and quantized an original 792,026-triangle mesh, remapped genuine panel seams, windows, wheels, emblems and exhausts to the game's physically matched independent wheel pivots; silver-blue metallic paint, anthracite wheel finish, dark glazing, lamp emission, driver/cabin fit, and supplemental recessed engine cover. Source GLB is not bundled to avoid adding an unnecessary 28 MB file. Bake with:

```sh
blender -b -t 4 -P scripts/bake-audi.py -- /path/to/source.glb "$PWD/src/three-world/assets/audiMeshData.js"
```

The car uses the author's early Audi R8 coupe geometry, not the exact later facelift from the benchmark photograph. Brand marks identify the depicted car and do not imply Audi endorsement.

The licensed coupe was subsequently modified into a working Spyder-inspired variant. The original painted body, actual front windshield, mirrors and wheels remain; the upper coupe cabin and rear glazing were clipped, and the original side windows can lower into the doors. The textile top folds into a covered rear storage shelf while the separate rear window retracts. Mechanism reference: [Audi MediaCenter, R8 press information, 2019, page 8](https://uploads.audi-mediacenter.com/system/production/uploaded_files/15424/file/bd4525980a25ef6842809522c47238ee9a688973/Press-Information_Audi_R8.pdf). The animated geometry is an original game adaptation, not Audi engineering CAD.
