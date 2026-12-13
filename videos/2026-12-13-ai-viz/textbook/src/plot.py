"""Real matplotlib + seaborn figure for matplotlib_plot_1080p.mp4 (synthetic data only).

Writes one PNG per video frame while the lines draw in (left -> right), plus meta.json with
the mouse-cursor path (figure pixels) and the status-bar text from matplotlib's own
Axes.format_coord. Default styles: no seaborn theme, no custom colours.

    uv run --no-project --with matplotlib --with seaborn python plot.py [out_dir]
"""
import json
import os
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import seaborn as sns  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".plot")
os.makedirs(OUT, exist_ok=True)
FPS = 30000 / 1001
DUR = 6.0
DRAW0, DRAW1 = 0.35, 2.35  # lines draw in over 2 s
CUR0 = 2.7  # cursor enters

# ---- synthetic data: pressure falls along a branching airway, with small bumps at junctions
rng = np.random.default_rng(7)
n = 120
idx = np.arange(n)
ref = 6.0 + 30.0 * np.exp(-idx / 55.0) + 1.6 * np.sin(idx / 6.5) * np.exp(-idx / 90.0)
pred = ref + rng.normal(0, 0.75, n) + 0.4 * np.sin(idx / 3.1)
err = pred - ref
bins = np.linspace(-2.5, 2.5, 21)
hist_max = np.histogram(err, bins=bins)[0].max()

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.2, 3.6), dpi=222, gridspec_kw={"width_ratios": [1.65, 1]})
(ln_ref,) = ax1.plot([], [], label="CFD reference")
sc_pred = ax1.scatter([], [], s=6, color="C1", label="GNN prediction", zorder=3)
ax1.set_xlim(-3, n + 2)
ax1.set_ylim(0, 42)
ax1.set_xlabel("Node index")
ax1.set_ylabel("Pressure (Pa)")
ax1.set_title("Predicted vs reference airway pressure")
ax1.legend(handles=[sc_pred, ln_ref], loc="upper right")
ax2.set_title("Error")


def draw_hist(e):
    for p in list(ax2.patches):
        p.remove()
    if len(e):
        sns.histplot(x=e, bins=bins, ax=ax2, color="C0")
    ax2.set_xlim(bins[0], bins[-1])
    ax2.set_ylim(0, hist_max * 1.15)
    ax2.set_xlabel("Prediction error (Pa)")
    ax2.set_ylabel("Count")


draw_hist(err)
fig.tight_layout()
W, H = fig.canvas.get_width_height()


def set_progress(u):
    """u in [0,1]: reveal nodes left -> right (the line ends on a fractional node)."""
    xe = u * (n - 1)
    k = int(np.floor(xe))
    xs = list(idx[: k + 1])
    ys = list(ref[: k + 1])
    if u > 0 and k < n - 1:
        f = xe - k
        xs.append(xe)
        ys.append(ref[k] + (ref[k + 1] - ref[k]) * f)
    ln_ref.set_data(xs if u > 0 else [], ys if u > 0 else [])
    m = int(np.floor(xe)) + 1 if u > 0 else 0
    sc_pred.set_offsets(np.c_[idx[:m], pred[:m]] if m else np.empty((0, 2)))
    draw_hist(err[:m])


ease = lambda t: 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2  # noqa: E731
N = round(DUR * FPS)
f_end = int(np.ceil(DRAW1 * FPS))
for f in range(f_end + 1):
    t = f / FPS
    u = 0.0 if t <= DRAW0 else min(1.0, (t - DRAW0) / (DRAW1 - DRAW0))
    set_progress(u)
    fig.savefig(os.path.join(OUT, f"p_{f:04d}.png"), dpi=222, facecolor="white")

# ---- cursor path in data coords of ax1 (enters from the lower right, glides along the curve)
def to_px(ax, x, y):
    X, Y = ax.transData.transform((x, y))
    return float(X), float(H - Y)


keys = [  # (time, node x, pressure y) ; first key is outside the axes (screen coords given later)
    (3.35, 92.0, 7.0),
    (4.10, 70.0, ref[70] + 3.0),
    (5.10, 41.0, ref[41] + 2.2),
    (5.80, 38.0, ref[38] + 1.6),
]
start_px = (W * 0.70, H * 1.06)  # below the figure (on the toolbar)
cursor = []
for f in range(N):
    t = f / FPS
    if t < CUR0:
        cursor.append(None)
        continue
    if t < keys[0][0]:
        u = ease((t - CUR0) / (keys[0][0] - CUR0))
        p1 = to_px(ax1, keys[0][1], keys[0][2])
        X = start_px[0] + (p1[0] - start_px[0]) * u
        Y = start_px[1] + (p1[1] - start_px[1]) * u
    else:
        for (t0, x0, y0), (t1, x1, y1) in zip(keys, keys[1:]):
            if t <= t1:
                u = ease((t - t0) / (t1 - t0))
                x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
                break
        else:
            x, y = keys[-1][1], keys[-1][2]
        X, Y = to_px(ax1, x, y)
    # status text: matplotlib's own format_coord when the pointer is over ax1
    xd, yd = ax1.transData.inverted().transform((X, H - Y))
    inside = ax1.bbox.contains(X, H - Y)
    cursor.append({"x": X, "y": Y, "status": ax1.format_coord(xd, yd) if inside else ""})

json.dump({"W": W, "H": H, "fps": FPS, "dur": DUR, "lastDrawFrame": f_end, "cursor": cursor},
          open(os.path.join(OUT, "meta.json"), "w"))
print("figure", W, H, "frames", f_end + 1, "->", OUT)
