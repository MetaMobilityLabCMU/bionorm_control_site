# Videos

Nothing in this folder is tracked by git unless it is added on purpose.
Only blurred, reviewed clips with no audio belong here, under file names that
do not contain a participant ID.

To add one: copy it here under the name the page expects, then

    git add -f static/videos/<name>.mp4

| File | Where it appears | Source file |
|---|---|---|
| `level_ground_1p2mps.mp4` | Experimental protocol section, first clip | The level-ground `tcn_trt` trial clip supplied 2026-12-11 (`tcn_trt` = bio-normative controller). Representative trial recorded after the study, not one of the ten study participants. Checked 2026-12-11: face blurred in all 1302 frames, no audio; the participant code is printed in the clip's subtitle. |

To add another clip to the page, copy a `<figure class="clip">` block in the
Experiment section of `index.html` and change the file name and caption.
Clips sit side by side when there are two or three.

The intro media slot at the top of the page has no file yet; its format is still to be decided.
Until a file exists, the page shows a dashed placeholder with the file name.
GitHub rejects files over 100 MB; aim for well under 25 MB per clip.
