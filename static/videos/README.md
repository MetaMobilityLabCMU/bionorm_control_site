# Videos

Nothing in this folder is tracked by git unless it is added on purpose.
Only blurred, reviewed clips with no audio belong here, under file names that
do not contain a participant ID.

To add one: copy it here under the name the page expects, then

    git add -f static/videos/<name>.mp4

| File | Where it appears | Source file |
|---|---|---|
| `ExperimentalProtocol.mp4` | Experimental protocol section | Rendered from `walking_conditions.kdenlive` (in this folder, not tracked): the three `tcn_trt` trial clips together, then each in turn (`tcn_trt` = bio-normative controller). Representative trials recorded after the study, not the ten study participants. The three source clips were checked for face blur on 2026-12-17; the rendered file itself has not been checked. The participant code is printed in the clips' subtitle. |

To add another clip to the page, copy a `<figure class="clip">` block in the
Experiment section of `index.html` and change the file name and caption.
Clips sit side by side when there are two or three.

The intro media slot at the top of the page has no file yet; its format is still to be decided.
Until a file exists, the page shows a dashed placeholder with the file name.
GitHub rejects files over 100 MB; aim for well under 25 MB per clip.
