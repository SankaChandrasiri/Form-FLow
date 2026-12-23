# Rebuilding the 3D figure

The meshes come from BodyParts3D (one mesh per muscle and bone, male body). `tools/figure` cleans, groups, reproportions and packs them.

1. Put the BodyParts3D STL files and name lists in `tools/figure/bp3d/assets/BodyParts3D_data/`.
2. `pip install numpy scipy trimesh fast-simplification embreex`
3. In `tools/figure`: `python3 prep.py && python3 build.py && python3 skinparts.py`
4. `KEEP=.32 python3 pack.py ../../src/anim/figure/male.json`
5. `SEX=f KEEP=.32 python3 pack.py ../../src/anim/figure/female.json`
6. `npm run build:player`, then `python3 scripts/sheet3d.py out.png male 8 all` to look at every exercise.

The 2D view (`src/anim/ink.ts`) and the muscle charts are drawn from this same figure, so nothing extra is needed for them. Run `python3 scripts/figure_images.py` to refresh the pictures.

`KEEP` sets detail: 0.32 gives about 115,000 triangles. Lower it if phones struggle.
The female body is the male scan reshaped with published proportions, not a female scan.
