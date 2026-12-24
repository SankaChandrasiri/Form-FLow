# Rebuilding the 3D figure

The meshes come from BodyParts3D release 3.0 (file BodyParts3D_3.0_obj_95.zip from the publisher; one mesh per muscle and bone, male body). The STL copy used by the scripts was compared with the publisher's OBJ files on 8 parts across the body: same faces, points equal within 0.0001 mm. `tools/figure` cleans, groups, reproportions and packs them. The subscapularis is not in the data set; build.py makes it from the shoulder blade.

1. Put the BodyParts3D STL files and name lists in `tools/figure/bp3d/assets/BodyParts3D_data/`.
2. `pip install numpy scipy trimesh fast-simplification embreex`
3. In `tools/figure`: `python3 prep.py && python3 build.py && python3 skinparts.py`
4. `KEEP=.32 python3 pack.py ../../src/anim/figure/male.json`
5. `SEX=f KEEP=.32 python3 pack.py ../../src/anim/figure/female.json`
6. `npm run build:player`, then `python3 scripts/sheet3d.py out.png male 8 all` to look at every exercise.

The 2D view (`src/anim/ink.ts`) and the muscle charts are drawn from this same figure, so nothing extra is needed for them. Run `python3 scripts/figure_images.py` to refresh the pictures (add `charts` for the muscle diagram only). The diagram is one grey body plus a see-through layer per muscle, stacked in the app, with numbered pins whose places are measured from the layers.

`KEEP` sets detail: 0.32 gives about 130,000 triangles. Lower it if phones struggle.
The female body is the male scan reshaped with published proportions, not a female scan.
