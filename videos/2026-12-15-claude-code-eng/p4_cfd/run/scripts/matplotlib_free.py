import numpy as np
def inside_polygon(P, poly):
    """even-odd ray casting, vectorised. P (n,2), poly (m,2) closed or open."""
    x, y = P[:, 0], P[:, 1]; inside = np.zeros(len(P), bool)
    px, py = poly[:, 0], poly[:, 1]; j = len(poly) - 1
    for i in range(len(poly)):
        if py[i] != py[j]:
            c = ((py[i] > y) != (py[j] > y)) & (x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i]) + px[i])
            inside ^= c
        j = i
    return inside
