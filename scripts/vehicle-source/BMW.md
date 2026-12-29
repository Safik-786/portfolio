# BMW convertible source

- Original title: BMW M4 Competition M Package
- Creator: 𝙎𝙍𝙏 𝙋𝙚𝙧𝙛𝙤𝙢𝙖𝙣𝙘𝙚™ (https://sketchfab.com/TheRealSRT)
- Original publication: https://sketchfab.com/3d-models/bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b
- License: Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/)
- Credited source: https://github.com/coopercodes/bmwGLB, original embedded attribution preserved in original GLB.
- Independently published attribution and SHA: https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md
- SHA256: `913ac951ba2645777c91393b86aed2def2433a807e57e626b203908aa474b8fb`

The heavy original GLB is not bundled. Recreate the derived asset with Blender 4.3:

```sh
curl -L --fail https://raw.githubusercontent.com/coopercodes/bmwGLB/main/bmw_m4_competition_m_package.glb -o /tmp/bmw-original.glb
blender -b --python scripts/bake-bmw-convertible.py -- /tmp/bmw-original.glb
```

The bake checks the original SHA before modifying anything. It cuts away the coupe roof, rear and side glazing and upper trim, reconstructs a flush deck for the retracted soft top, normalizes scales, optimizes and quantizes the source geometry and reduces existing source UV atlases. The runtime assigns premium blue physical paint, actual source wheel geometry to independent steering pivots, preserves the source cockpit and relocates the game's steering rig and player to the source driver seat. New exhaust details, soft-top seam and damage hooks are original. The adapted model is not an official BMW 430i/G23 factory scan.
