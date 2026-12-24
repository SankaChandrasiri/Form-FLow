# Rebuilding the 3D figure

The meshes come from BodyParts3D release 3.0 (file BodyParts3D_3.0_obj_95.zip from the publisher; one mesh per muscle and bone, male body). The STL copy used by the scripts was compared with the publisher's OBJ files on 8 parts across the body: same faces, points equal within 0.0001 mm. `tools/figure` cleans, groups, reproportions and packs them. The subscapularis is not in the data set; build.py makes it from the shoulder blade.

1. Put the BodyParts3D STL files and name lists in `tools/figure/bp3d/assets/BodyParts3D_data/`.
2. `pip install numpy scipy trimesh fast-simplification embreex`
3. In `tools/figure`: `python3 prep.py && python3 build.py && python3 skinparts.py`
4. `KEEP=.32 python3 pack.py ../../src/anim/figure/male.json`
5. `SEX=f KEEP=.32 python3 pack.py ../../src/anim/figure/female.json`
6. `npm run build:player`, then `python3 scripts/sheet3d.py out.png male 8 all` to look at every exercise.

The 2D view (`src/anim/ink.ts`) is drawn from this same figure, so nothing extra is needed for it. Run `python3 scripts/figure_images.py` to refresh the pictures.

`KEEP` sets detail: 0.32 gives about 130,000 triangles. Lower it if phones struggle.
The female body is the male scan reshaped with published proportions, not a female scan.

## Muscle diagram and heat map
`src/components/BodyMap.tsx` stacks one grey body picture and a see-through layer per muscle. To make them again: `pip install bpy`, then in `tools/figure` run `SEX=m KEEP=1 python3 chart_mesh.py m.pkl`, `python3 chart_render.py m.pkl out/male 1100 56` (the same with `SEX=f` for female), and `python3 chart_layers.py male=out/male female=out/female`. Finish with `python3 scripts/figure_images.py charts`.

## No body part inside another
`python3 scripts/overlap.py` measures how deep hands, arms, legs and hand weights go into the body in every exercise (`SEX=female` for the other figure). After changing a movement, run `npm run build:player && python3 scripts/overlap_fix.py <id>` and build again: it stores the smallest arm corrections in `src/anim/contact.generated.json`. Soft contact of a few centimetres in deep bends is normal.
