"""Datasets + real fits used by nn_linear / nn_activation. Writes data/fits.json.
- S data: y = tanh(2(x-0.3)) + noise. Least-squares line (fails) and a fitted y = tanh(wx + b) (one neuron, fits).
- complex data: a two-frequency wave; a real MLP 1-16-16-16-1 (tanh hidden, linear readout) trained with Adam,
  predictions saved at several steps so the clip can show the fit improving.
usage: python fit.py   (torch + numpy)"""
import json, os
import numpy as np
import torch

rs = np.random.RandomState(7)
xs = np.linspace(-3, 3, 24) + rs.uniform(-0.06, 0.06, 24)
ys = np.tanh(2.0 * (xs - 0.3)) + rs.normal(0, 0.06, 24)
A = np.stack([xs, np.ones_like(xs)], 1)
m, c = np.linalg.lstsq(A, ys, rcond=None)[0]
# fit y = tanh(w x + b) by gradient descent
w, b = torch.tensor(0.5, requires_grad=True), torch.tensor(0.0, requires_grad=True)
X, Y = torch.tensor(xs), torch.tensor(ys)
opt = torch.optim.Adam([w, b], lr=0.05)
for _ in range(3000):
    opt.zero_grad(); l = ((torch.tanh(w * X + b) - Y) ** 2).mean(); l.backward(); opt.step()
s_data = {"x": xs.round(4).tolist(), "y": ys.round(4).tolist(), "m": round(float(m), 4), "c": round(float(c), 4),
          "w": round(float(w), 4), "b": round(float(b), 4),
          "mse_line": round(float(((A @ [m, c] - ys) ** 2).mean()), 4), "mse_tanh": round(float(l), 4)}

torch.manual_seed(3)
cx = np.sort(rs.uniform(-3, 3, 64))
f = lambda x: 0.75 * np.sin(1.9 * x) + 0.32 * np.sin(4.4 * x + 0.6)
cy = f(cx) + rs.normal(0, 0.04, cx.shape)
net = torch.nn.Sequential(torch.nn.Linear(1, 16), torch.nn.Tanh(), torch.nn.Linear(16, 16), torch.nn.Tanh(),
                          torch.nn.Linear(16, 16), torch.nn.Tanh(), torch.nn.Linear(16, 1))
opt = torch.optim.Adam(net.parameters(), lr=0.01)
CX, CY = torch.tensor(cx, dtype=torch.float32)[:, None], torch.tensor(cy, dtype=torch.float32)[:, None]
grid = np.linspace(-3.2, 3.2, 241)
G = torch.tensor(grid, dtype=torch.float32)[:, None]
keep = [0, 30, 80, 160, 300, 500, 800, 1300, 2000, 3000, 4500, 6000]
snaps = []
for step in range(6001):
    if step in keep:
        with torch.no_grad():
            snaps.append({"step": step, "loss": round(float(((net(CX) - CY) ** 2).mean()), 5), "y": net(G)[:, 0].numpy().round(4).tolist()})
    opt.zero_grad(); l = ((net(CX) - CY) ** 2).mean(); l.backward(); opt.step()
out = {"s": s_data, "complex": {"x": cx.round(4).tolist(), "y": cy.round(4).tolist(), "grid": grid.round(4).tolist(), "snaps": snaps}}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "fits.json"), "w"))
print(s_data["m"], s_data["c"], s_data["w"], s_data["b"], s_data["mse_line"], s_data["mse_tanh"])
print([(s["step"], s["loss"]) for s in snaps])
