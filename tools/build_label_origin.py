#!/usr/bin/env python3
"""Draws static/images/label_origin.svg: where the feature planes come from.

Panel 1: stride-averaged level-ground hip moment from the open dataset at five
speeds, with the four features marked. Panel 2: one feature (extension peak
magnitude) for every source condition, with the fitted plane's lines.
Feature colours and shapes match the interactive explorer (static/js/charts.js).

    python tools/build_label_origin.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
state = json.loads((ROOT / "static/data/label_lookup_state.json").read_text(encoding="utf-8"))
src = json.loads((ROOT / "tools/data/level_ground_source_curves.json").read_text(encoding="utf-8"))
P = state["planes"]
SCALE = state["meta"].get("magnitude_scale", 0.001)   # planes store N·mm/kg

FEAT = {  # same as charts.js
    "max": ("Extension peak", "#0aa5a1", "circle"),
    "max2min_zero": ("First zero crossing", "#e07b00", "diamond"),
    "min": ("Flexion peak", "#8f55d6", "square"),
    "min2max_zero": ("Second zero crossing", "#c93f6e", "triangle"),
}
INK, INK2, INK3, GRID, AXIS = "#16191d", "#4a5158", "#6f777f", "#e3e7ea", "#9aa3aa"
W, H = 360, 700
out = []
add = out.append


def marker(shape, x, y, r, color, hollow=False):
    fill = "#fff" if hollow else color
    st = f'fill="{fill}" stroke="{color if hollow else "#fff"}" stroke-width="{1.5 if hollow else 1.5}"'
    if shape == "circle":
        return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" {st}/>'
    if shape == "square":
        return f'<rect x="{x - r:.1f}" y="{y - r:.1f}" width="{2 * r}" height="{2 * r}" {st}/>'
    q = r * 1.25
    if shape == "diamond":
        d = f"M{x:.1f} {y - q:.1f}L{x + q:.1f} {y:.1f}L{x:.1f} {y + q:.1f}L{x - q:.1f} {y:.1f}Z"
    else:
        d = f"M{x:.1f} {y - q:.1f}L{x + q:.1f} {y + q * 0.85:.1f}L{x - q:.1f} {y + q * 0.85:.1f}Z"
    return f'<path d="{d}" {st}/>'


def text(x, y, s, cls="t", anchor="start", extra=""):
    add(f'<text x="{x:.1f}" y="{y:.1f}" class="{cls}" text-anchor="{anchor}" {extra}>{s}</text>')


def fmt(v, d=1):
    return ("−" if v < 0 else "") + f"{abs(v):.{d}f}"


add(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" '
    'aria-label="Where the feature planes come from: hip moment curves from an open dataset with four features marked, '
    'and one feature plotted for every source condition with its fitted plane.">')
add("<style>text{font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;fill:#4a5158}"
    ".h{font-size:15px;font-weight:700;fill:#16191d}.t{font-size:12.5px}.s{font-size:12px;fill:#6f777f}"
    ".k{font-size:12.5px;fill:#16191d}</style>")

# ---------------- Panel 1: source curves with features -----------------------
x0, x1, y0, y1 = 50, 346, 62, 262
speeds_shown = [0.6, 0.9, 1.2, 1.5, 1.8]
idx = [src["speeds"].index(s) for s in speeds_shown]
lo = min(min(src["moment"][i]) for i in idx)
hi = max(max(src["moment"][i]) for i in idx)
lo, hi = lo - 0.08, hi + 0.12
X = lambda p: x0 + (x1 - x0) * p / 100
Y = lambda v: y1 - (y1 - y0) * (v - lo) / (hi - lo)

text(8, 20, "1. Hip moment in an open dataset", "h")
text(8, 38, "Level ground, lighter to darker: 0.6, 0.9, 1.2, 1.5, 1.8 m/s", "s")
for t in (-1.0, -0.5, 0.0, 0.5, 1.0, 1.5):
    if lo <= t <= hi:
        add(f'<line x1="{x0}" x2="{x1}" y1="{Y(t):.1f}" y2="{Y(t):.1f}" stroke="{AXIS if t == 0 else GRID}"/>')
        text(x0 - 6, Y(t) + 4, fmt(t), "s", "end")
for p in (0, 20, 40, 60, 80, 100):
    text(X(p), y1 + 16, str(p), "s", "middle")
text((x0 + x1) / 2, y1 + 32, "Gait cycle (%)", "t", "middle")
text(13, (y0 + y1) / 2, "Hip moment (N·m/kg)", "t", "middle", f'transform="rotate(-90 13 {(y0 + y1) / 2})"')

grays = ["#c3c9ce", "#a3abb2", "#7f8890", "#5b646c", "#2f363c"]
key_of = {"max": ("max_mag", "max_pct"), "min": ("min_mag", "min_pct"),
          "max2min_zero": (None, "max2min_zero_pct"), "min2max_zero": (None, "min2max_zero_pct")}
inc = P["max_mag"]["x_coords"]; spd = P["max_mag"]["y_coords"]
for g, i, s in zip(grays, idx, speeds_shown):
    pts = " ".join(f"{X(p):.1f},{Y(v):.1f}" for p, v in zip(src["gait_pct"], src["moment"][i]))
    add(f'<polyline points="{pts}" fill="none" stroke="{g}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>')
for i, s in zip(idx, speeds_shown):
    cell = next(j for j in range(len(inc)) if inc[j] == 0 and abs(spd[j] - s) < 1e-9)   # features as fitted
    for f, (mk, pk) in key_of.items():
        v = P[mk]["z_vals"][cell] * SCALE if mk else 0.0
        add(marker(FEAT[f][2], X(P[pk]["z_vals"][cell] % 100), Y(v), 4.5, FEAT[f][1]))

# feature key
ky = y1 + 56
for n, f in enumerate(FEAT):
    cx = 14 + (n % 2) * 176; cy = ky + (n // 2) * 22
    add(marker(FEAT[f][2], cx, cy - 4, 5, FEAT[f][1]))
    text(cx + 12, cy, FEAT[f][0], "k")

# ---------------- Panel 2: one feature across all source conditions ----------
top = ky + 62
text(8, top, "2. One feature, every condition", "h")
text(8, top + 18, "Extension peak magnitude in each source condition", "s")
x0, x1, y0, y1 = 50, 346, top + 36, top + 206
m = P["max_mag"]
vals = [z * SCALE for z in m["z_vals"]]
s_lo, s_hi = 0.4, 2.35
plane = lambda i, s: (m["a"] * i + m["b"] * s + m["c"]) * SCALE
v_lo, v_hi = 0.0, max(max(vals), plane(18, s_hi)) * 1.05
X = lambda s: x0 + (x1 - x0) * (s - s_lo) / (s_hi - s_lo)
Y = lambda v: y1 - (y1 - y0) * (v - v_lo) / (v_hi - v_lo)
for t in (0.0, 0.5, 1.0, 1.5, 2.0):
    if t <= v_hi:
        add(f'<line x1="{x0}" x2="{x1}" y1="{Y(t):.1f}" y2="{Y(t):.1f}" stroke="{AXIS if t == 0 else GRID}"/>')
        text(x0 - 6, Y(t) + 4, fmt(t), "s", "end")
for s in (0.5, 1.0, 1.5, 2.0):
    text(X(s), y1 + 16, f"{s:.1f}", "s", "middle")
text((x0 + x1) / 2, y1 + 32, "Walking speed (m/s)", "t", "middle")
text(13, (y0 + y1) / 2, "N·m/kg", "t", "middle", f'transform="rotate(-90 13 {(y0 + y1) / 2})"')
c = FEAT["max"][1]
add(f'<clipPath id="c2"><rect x="{x0}" y="{y0 - 4}" width="{x1 - x0}" height="{y1 - y0 + 4}"/></clipPath>')
for i_deg, dash, lab in ((0, "", "plane at 0°"), (18, "5 4", "plane at 18\u00b0")):
    add(f'<line clip-path="url(#c2)" x1="{X(0.5):.1f}" y1="{Y(plane(i_deg, 0.5)):.1f}" x2="{X(2.25):.1f}" y2="{Y(plane(i_deg, 2.25)):.1f}" '
        f'stroke="{c}" stroke-width="2" {"stroke-dasharray=" + chr(34) + dash + chr(34) if dash else ""}/>')
    sx = 1.62 if i_deg == 0 else 0.5
    text(X(sx) + 6, Y(plane(i_deg, sx)) + (16 if i_deg == 0 else -10), lab, "s")
for i_deg, s, v in zip(m["x_coords"], m["y_coords"], vals):
    add(marker("circle", X(s), Y(v), 3.5, c, hollow=i_deg > 0))
ly = y1 + 54
add(marker("circle", 14, ly - 4, 4, c)); text(26, ly, "Level ground", "k")
add(marker("circle", 130, ly - 4, 4, c, hollow=True)); text(142, ly, "Inclines, 5° to 18°", "k")
text(8, ly + 24, "A plane over speed and incline is fitted to each", "s")
text(8, ly + 40, "of the six features (peak sizes and all four timings).", "s")
add("</svg>")
(ROOT / "static/images/label_origin.svg").write_text("\n".join(out), encoding="utf-8")
print("wrote static/images/label_origin.svg")
