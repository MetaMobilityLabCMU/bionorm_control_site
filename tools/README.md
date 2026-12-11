# Tools

How the site's assets were made. None of this runs on the website.

## Exoskeleton CAD model (`static/models/exo_v2.glb`)
Source: the SolidWorks glTF export `20261109ExoV2Consolidated.glb`
(189 MB, about 3.4 million triangles). Two steps, using
[glTF Transform](https://gltf-transform.dev/):

    npm i @gltf-transform/core@4 @gltf-transform/extensions@4
    node tools/strip_names.mjs 20261109ExoV2Consolidated.glb stripped.glb
    npx @gltf-transform/cli@4 optimize stripped.glb static/models/exo_v2.glb \
        --compress draco --texture-compress webp \
        --simplify-ratio 0.25 --simplify-error 0.0005 --instance false

`strip_names.mjs` clears part, mesh and material names (they carry vendor
part numbers) and removes the exported camera. Result: about 7.3 MB. (`--instance false` avoids a "Mesh is missing primitive index
association" error that the viewer logs for instanced meshes.)
The geometry itself is still complete, fasteners and circuit boards included.
After replacing the file, bump the `?v=` number on its `src` in `index.html`.

## Figures (`static/images/fig_*.png`)
From paper revision `Revs/202612101419_FirstWebsiteBuild/.../Figures`:
- `fig_label_synthesis.png`, `fig_hardware.png`, `fig_experimental_setup.png`: copied as they are.
- `fig_online_tracking.png`, `fig_metabolics.png`: `pdftocairo -png -singlefile -scale-to-x 2400 -scale-to-y -1 <pdf> <out>`.
- `fig_controller_training.png`: `rsvg-convert -w 2000 -b white` from `Figures/Fig3/Fig3_TCNTraining.svg`,
  with three text labels changed for the site copy only ("synthetic labels" to
  "bio-normative labels", "zero torque" to "no assistance", "torque on" to
  "assistance on"). The source SVG was not changed.

## Viewer poster (`static/images/cad_poster.jpg`)
Frame 20 of the `ExoV2_360YaxisRotate` render sequence, placed on white,
cropped square and resized to 1100 px.

## Results viewer data (`static/data/tracking_group.json`)
Group mean, +/- 1 SD and label curves (101 points over the gait cycle, right leg, N = 10)
taken from the Exo Study Viewer exports of 2026-11-13 (`SynthPaper/Figures/Fig5/Fig4_curves.json`),
with participant IDs and per-participant values removed. R2 and RMSE are typed in from
Table II of paper revision 202612101419. Re-export before launch: the slow speed bin
changed after Nov 13. The metabolic numbers are typed into `static/js/charts.js` from the
paper's Results text.

## Label explorer data (`static/data/label_lookup_state.json`)
A copy of `label_state_export.json`, written on 2026-12-10 by the export
script the Cursor agent added to the exo_ros viewer. It holds the six fitted planes
(`a*incline + b*speed + c`, with their 44 source points), a `meta` block, and 16 test
curves computed by the training code. Source model:
`experiments/2026101300/train_0/update/epoch10/epoch10.tar` (the deployed controller).

`static/js/label-math.js` rebuilds the label in the browser. Check it against the
Python curves with

    node tools/check_label_math.js

Last result: 16 of 16 curves agree, worst difference 1.8e-15 N·m/kg.

The only edit to the copy: `meta.model_path` has its leading server folders removed. `meta` also
carries `magnitude_scale`, `speed_zero_rule` and `slider_range`; the page reads the first and last.

## Label origin graphic (`static/images/label_origin.svg`)
Drawn by `python tools/build_label_origin.py` from two files:
- `tools/data/level_ground_source_curves.json`: the 32 stride-averaged level-ground hip moment
  curves, read out of the label pipeline's own plot
  (`2026092100_label_pipeline_12/.../02_keypoints/pass2_after_replace/overview_LG0p0deg_2d.svg`);
- `static/data/label_lookup_state.json`: feature values and plane coefficients.
The features marked in that pipeline plot equal the deployed planes' source values for all
32 level-ground conditions, so the plot and the deployed fit agree there.
Feature colours and shapes are the same as in `static/js/charts.js`; change both together.

## Intro animation (`static/js/intro.js`)
Five captioned scenes, about 34 seconds, looping; plain SVG driven by one clock, so any moment
can be drawn on its own. It pauses off screen, has a Play/Pause button and step dots, and shows
still scenes when the visitor's system asks for reduced motion. Data shown is real:
`static/data/intro_curves.json` (five of the level-ground source curves) and labels computed by
`label-math.js` from `label_lookup_state.json`. The lab, walker, controller and device-box
drawings are schematic. Captions are the `SCENES` list at the top of the file.
