#!/usr/bin/env python3
"""Reads the blockMesh polyMesh of a case and writes mesh.json: the unique cell edges of the z=0 plane near
the airfoil (float32 base64: x1 y1 x2 y2 d, d = distance of the edge midpoint from the surface, metres)."""
import sys, os, re, gzip, json, base64
import numpy as np
from scipy.spatial import cKDTree
def rd(f):
    f = f + '.gz' if os.path.exists(f + '.gz') else f
    return (gzip.open(f, 'rt') if f.endswith('.gz') else open(f)).read()
def main(case, out):
    pm = os.path.join(case, 'constant/polyMesh')
    s = rd(os.path.join(pm, 'points')); m = re.search(r'\n(\d+)\n\(', s); n = int(m.group(1))
    P = np.array(s[m.end():].split('\n)\n', 1)[0].replace('(', ' ').replace(')', ' ').split(), float).reshape(n, 3)
    s = rd(os.path.join(pm, 'faces')); m = re.search(r'\n(\d+)\n\(', s); nf = int(m.group(1))
    F = np.array(re.findall(r'4\((\d+) (\d+) (\d+) (\d+)\)', s[m.end():]), int)
    assert len(F) == nf, (len(F), nf)
    z0 = P[:, 2] < 1e-9
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]])
    E = E[z0[E[:, 0]] & z0[E[:, 1]]]; E = np.unique(np.sort(E, 1), axis=0)
    A, B = P[E[:, 0], :2], P[E[:, 1], :2]; M = 0.5 * (A + B)
    keep = (M[:, 0] > -2.6) & (M[:, 0] < 4.6) & (np.abs(M[:, 1]) < 2.3)
    A, B, M = A[keep], B[keep], M[keep]
    air = json.load(open(os.path.join(case, 'airfoil.json')))
    o = np.array(air['outline_xy_m']); dense = np.vstack([o[i] + (o[(i + 1) % len(o)] - o[i]) * t for i in range(len(o)) for t in np.linspace(0, 1, 20, endpoint=False)])
    d = cKDTree(dense).query(M)[0]
    order = np.argsort(d)
    arr = np.column_stack([A, B, d])[order].astype('<f4')
    nc = int(re.search(r'cells:\s+(\d+)', open(os.path.join(case, 'log.checkMesh')).read()).group(1))
    json.dump({'cells': nc, 'points_total': int(n), 'edges_in_window': int(len(arr)), 'window': [-2.6, 4.6, -2.3, 2.3], 'first_cell_height_m': air['mesh']['first_cell_height_m'],
               'outline': air['outline_xy_m'], 'edges_f32': base64.b64encode(arr.tobytes()).decode()}, open(os.path.join(out, 'mesh.json'), 'w'))
    print(f'mesh.json: {nc} cells, {len(arr)} edges in the plot window')
if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
