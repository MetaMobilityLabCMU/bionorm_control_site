# bionorm_control_site

Project page for "Normative, Biomechanics-Informed Labels Reduce Annotation
Burden of Task-Generalizable Hip Exoskeleton Control".

### To preview on Windows:
double-click `preview.bat`: it starts a
small local web server with PowerShell (nothing to install) and opens the page.
Keep its window open while you look; close it or press Ctrl+C to stop.

### To preview on Mac:
double-click `preview.command` (if macOS says it cannot be run, run
`chmod +x preview.command` once in Terminal).

### To preview on any system with Python:
`python3 -m http.server`, then http://localhost:8000.
Opening `index.html` directly does not work: browsers block the 3D model and
the chart data on pages opened from a file.

## Status: draft, not public
Before going public:
- remove the draft banner and the `noindex` line at the top of `index.html`;
- replace every dashed "pending" box and placeholder note;
- confirm author affiliations, logo use, and the citation entry;
- check every number against the current paper revision
  (built from `Revs/202612101419_FirstWebsiteBuild`).

## Footage
No video is committed by default (`.gitignore` blocks it). See
`static/videos/README.md` for the file names the page expects and how to add a
blurred, reviewed clip.

## Layout
- `index.html`, `static/css/site.css`, `static/js/site.js`: the page.
- `static/js/charts.js`: label explorer and results viewer (plain SVG, no libraries).
- `static/data/tracking_group.json`: group-level tracking curves for the results viewer (no participant-level data).
- `static/js/label-math.js`: the label math, checked against the training code's output (`node tools/check_label_math.js`).
- `static/data/label_lookup_state.json`: fitted plane coefficients and test curves for the label explorer; see `tools/README.md`.
- `static/images/`: logos and the viewer poster. The `fig_*.png` paper figures are no longer used by the page and can be deleted.
- `static/models/exo_v2.glb`: web version of the exoskeleton CAD model.
- `static/vendor/`: third-party viewer code, see `THIRD_PARTY.md`.
- `tools/`: notes and scripts used to build the assets. Nothing in it runs on the site.
