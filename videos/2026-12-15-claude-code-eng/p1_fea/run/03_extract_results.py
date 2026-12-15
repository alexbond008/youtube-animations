# Reads the CalculiX output (ccx/*.dat, *.frd, *.inp) and writes:
#   results.json   frequencies, 20 % check against the operating frequency, hand check, mesh counts
#   viz_data.json  surface mesh + mode-shape displacement fields + CAD tessellation for the interactive page
# Run: freecadcmd 03_extract_results.py   (uses FreeCAD only for the CAD tessellation of bracket.step)
import FreeCAD as App, Part, os, json, math, base64, re
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
CCX = os.path.join(HERE, "ccx"); JOB = "FEMMeshGmsh"
OPERATING_RPM = 3000.0
F_OP = OPERATING_RPM / 60.0
BAND = 0.20

# ---- frequencies from the .dat eigenvalue table
freqs = []
with open(os.path.join(CCX, JOB + ".dat")) as f:
    on = False
    for line in f:
        if "E I G E N V A L U E   O U T P U T" in line: on = True; continue
        if "P A R T I C I P A T I O N" in line: break
        p = line.split()
        if on and len(p) == 5 and p[0].isdigit(): freqs.append(float(p[3]))
assert len(freqs) == 6, freqs

# ---- mesh from the .inp
nodes = {}; tets = []; fixed = set(); sect = None
with open(os.path.join(CCX, JOB + ".inp")) as f:
    buf = []
    for line in f:
        s = line.strip()
        if s.startswith("**") or not s: continue
        if s.startswith("*"):
            u = s.upper()
            sect = "node" if u.startswith("*NODE,") else "el" if u.startswith("*ELEMENT") else "fix" if u.startswith("*NSET,NSET=FIXEDBOLTHOLES") else None
            buf = []; continue
        if sect == "node":
            p = s.split(","); nodes[int(p[0])] = (float(p[1]), float(p[2]), float(p[3]))
        elif sect == "el":
            buf += [int(x) for x in s.split(",") if x.strip()]
            if len(buf) >= 11: tets.append(buf[1:11]); buf = []
        elif sect == "fix":
            fixed.update(int(x) for x in s.split(",") if x.strip())
print("mesh: %d nodes, %d C3D10 elements, %d fixed nodes" % (len(nodes), len(tets), len(fixed)))

# ---- mode shapes from the .frd (DISP blocks, fixed-width records)
modes = []
with open(os.path.join(CCX, JOB + ".frd")) as f:
    cur = None
    for line in f:
        if line.startswith(" -4  DISP"): cur = {}; continue
        if cur is not None:
            if line.startswith(" -1"):
                cur[int(line[3:13])] = (float(line[13:25]), float(line[25:37]), float(line[37:49]))
            elif line.startswith(" -3"): modes.append(cur); cur = None
assert len(modes) == 6 and all(len(m) == len(nodes) for m in modes)

# ---- boundary surface of the tet mesh (faces that belong to exactly one element)
FACES = [(0, 1, 2, 3), (0, 3, 1, 2), (1, 3, 2, 0), (2, 3, 0, 1)]     # corner triple + opposite corner
MID = {(0, 1): 4, (1, 2): 5, (0, 2): 6, (0, 3): 7, (1, 3): 8, (2, 3): 9}
mid = lambda a, b: MID[(min(a, b), max(a, b))]
seen = {}
for e in tets:
    for (a, b, c, d) in FACES:
        key = tuple(sorted((e[a], e[b], e[c])))
        if key in seen: seen[key] = None
        else: seen[key] = (e[a], e[b], e[c], e[mid(a, b)], e[mid(b, c)], e[mid(a, c)], e[d])
surf = [v for v in seen.values() if v]
idx = {}; pos = []
def vid(n):
    if n not in idx: idx[n] = len(pos); pos.append(nodes[n])
    return idx[n]
tris = []; wires = set()
P = lambda n: np.array(nodes[n])
for (a, b, c, ab, bc, ca, d) in surf:
    n = np.cross(P(b) - P(a), P(c) - P(a))
    if np.dot(n, P(d) - P(a)) > 0: a, b, c, ab, bc, ca = a, c, b, ca, bc, ab      # make the normal point out of the solid
    A, B, C, AB, BC, CA = map(vid, (a, b, c, ab, bc, ca))
    tris += [(A, AB, CA), (AB, B, BC), (CA, BC, C), (AB, BC, CA)]
    for (p, m, q) in ((A, AB, B), (B, BC, C), (C, CA, A)):
        wires.add((min(p, m), max(p, m))); wires.add((min(m, q), max(m, q)))
order = sorted(idx, key=idx.get)
pos = np.array(pos, dtype=np.float32)
print("surface: %d six-node triangles -> %d display triangles, %d surface nodes, %d wire segments" % (len(surf), len(tris), len(pos), len(wires)))

b64 = lambda a: base64.b64encode(a.tobytes()).decode()
mode_out = []
for k, m in enumerate(modes):
    full = np.array([m[n] for n in sorted(m)])
    umax = float(np.linalg.norm(full, axis=1).max())
    u = np.array([m[n] for n in order]) / umax                 # normalised to max |u| = 1 over the whole part
    comp = np.abs(full).max(axis=0) / np.abs(full).max()
    mode_out.append({"n": k + 1, "freq_hz": freqs[k], "u_i16": b64(np.round(u * 32767).astype(np.int16)), "dominant_xyz": [round(float(c), 3) for c in comp]})

# ---- CAD tessellation of the STEP (for the clean part render): per-face triangles with analytic normals + B-rep edges
shape = Part.Shape(); shape.read(os.path.join(HERE, "bracket.step"))
setup = json.load(open(os.path.join(HERE, "setup.json")))
fixed_idx = [int(s[4:]) - 1 for s in setup["fixed_faces"]]
cp = []; cn = []; ci = []; cf = []
for fi, face in enumerate(shape.Faces):
    vs, ts = face.tessellate(0.02)
    base = len(cp)
    for v in vs:
        u, w = face.Surface.parameter(v)
        n = face.normalAt(u, w)
        cp.append((v.x, v.y, v.z)); cn.append((n.x, n.y, n.z)); cf.append(fi)
    flip = face.Orientation == "Reversed"
    for (a, b, c) in ts: ci.append((base + a, base + c, base + b) if flip else (base + a, base + b, base + c))
# make winding agree with the outward normal
cpa = np.array(cp); cna = np.array(cn)
ci2 = []
for (a, b, c) in ci:
    g = np.cross(cpa[b] - cpa[a], cpa[c] - cpa[a])
    ci2.append((a, c, b) if np.dot(g, cna[a] + cna[b] + cna[c]) < 0 else (a, b, c))
edges = []
for e in shape.Edges:
    pts = e.discretize(Deflection=0.02)
    edges.append([round(c, 3) for p in pts for c in (p.x, p.y, p.z)])
holes = []
for fi, face in enumerate(shape.Faces):
    s = face.Surface
    if s.__class__.__name__ == "Cylinder" and s.Radius < 12:
        c = face.BoundBox.Center
        holes.append({"face": fi, "r": round(s.Radius, 3), "center": [round(c.x, 3), round(c.y, 3), round(c.z, 3)], "axis": [round(s.Axis.x), round(s.Axis.y), round(s.Axis.z)], "fixed": fi in fixed_idx})
print("cad: %d faces, %d triangles, %d edges, fixed faces %s" % (len(shape.Faces), len(ci2), len(edges), fixed_idx))

# ---- 20 % check
lo, hi = F_OP * (1 - BAND), F_OP * (1 + BAND)
table = [{"mode": k + 1, "freq_hz": round(f, 2), "ratio_to_operating": round(f / F_OP, 2), "within_20pct": bool(lo <= f <= hi)} for k, f in enumerate(freqs)]
hit = [r["mode"] for r in table if r["within_20pct"]]
# ---- hand check: wall as a clamped-free plate strip, f1 = (1.875^2 / 2 pi) * sqrt(E t^2 / (12 rho)) / L^2
E, rho, t = 210e9, 7850.0, 3e-3
f_strip = lambda L: (1.8751 ** 2 / (2 * math.pi)) * math.sqrt(E * t * t / (12 * rho)) / L ** 2
L_wall = 0.055                      # wall above the base plate, as if the base were rigid
L_bolt = 0.055 + 0.018 - 0.0015     # wall + base up to the first bolt row (mid-plane path), base free to flex
hand = {"formula": "f1 = (1.875^2 / (2*pi)) * sqrt(E*t^2 / (12*rho)) / L^2, clamped-free strip, t = 3 mm",
        "upper_rigid_base_L_55mm_hz": round(f_strip(L_wall), 1), "lower_clamped_at_first_bolt_row_L_71.5mm_hz": round(f_strip(L_bolt), 1),
        "fe_mode1_hz": round(freqs[0], 1), "inside_bounds": bool(f_strip(L_bolt) <= freqs[0] <= f_strip(L_wall)),
        "note": "FE mode 1 is the wall rocking about the bend (y-dominant). The base flexes between the bolt rows and the bore removes stiffness, so it sits below the rigid-base value and above the long-strip value."}
res = {"part": "bracket.step", "material": {"name": "steel", "E_MPa": 210000, "nu": 0.3, "rho_kg_m3": 7850},
       "mesh": {"mesher": "gmsh (FreeCAD FEM workbench)", "element": "C3D10 (2nd-order tetrahedra)", "nodes": len(nodes), "elements": len(tets), "surface_triangles": len(surf), "char_len_mm": [setup["char_len_min"], setup["char_len_max"]]},
       "fixed": {"faces": setup["fixed_faces"], "what": "cylindrical walls of the 4 base bolt holes (M4 clearance)", "fixed_nodes": len(fixed)},
       "solver": "CalculiX 2.23 *FREQUENCY, 6 modes",
       "operating": {"rpm": OPERATING_RPM, "hz": F_OP, "band_hz": [lo, hi], "band_pct": 20},
       "modes": table, "frequencies_hz": [round(f, 2) for f in freqs],
       "verdict": "clear" if not hit else "too close", "modes_within_band": hit,
       "nearest_mode_hz": round(min(freqs, key=lambda f: abs(f - F_OP)), 2), "nearest_ratio": round(min(freqs, key=lambda f: abs(f - F_OP)) / F_OP, 2),
       "hand_check": hand,
       "caveat": "Bare bracket only. The motor's mass is not modelled; bolting a ~0.3 kg motor to the wall would lower these frequencies."}
json.dump(res, open(os.path.join(HERE, "results.json"), "w"), indent=1)
viz = {"results": res,
       "mesh": {"n_nodes": int(len(pos)), "pos_f32": b64(pos), "tri_u32": b64(np.array(tris, dtype=np.uint32)), "wire_u32": b64(np.array(sorted(wires), dtype=np.uint32)),
                "fixed_u8": b64(np.array([1 if n in fixed else 0 for n in order], dtype=np.uint8))},
       "modes": mode_out,
       "cad": {"pos_f32": b64(np.array(cp, dtype=np.float32)), "nrm_f32": b64(np.array(cn, dtype=np.float32)), "tri_u32": b64(np.array(ci2, dtype=np.uint32)),
               "face_u8": b64(np.array(cf, dtype=np.uint8)), "edges": edges, "holes": holes, "fixed_faces": fixed_idx}}
json.dump(viz, open(os.path.join(HERE, "viz_data.json"), "w"))
print("frequencies [Hz]:", ", ".join("%.1f" % f for f in freqs))
print("operating %.0f rpm = %.1f Hz, +/-20 %% band %.0f-%.0f Hz -> %s (nearest mode %.1f Hz = %.1fx operating)" % (OPERATING_RPM, F_OP, lo, hi, res["verdict"].upper(), res["nearest_mode_hz"], min(freqs, key=lambda f: abs(f - F_OP)) / F_OP))
print("hand check: clamped-free strip %.0f Hz (L = 71.5 mm) to %.0f Hz (L = 55 mm); FE mode 1 = %.1f Hz -> %s" % (f_strip(L_bolt), f_strip(L_wall), freqs[0], "inside" if hand["inside_bounds"] else "OUTSIDE"))
for m in mode_out: print("mode %d %.1f Hz dominant |u| xyz %s" % (m["n"], m["freq_hz"], m["dominant_xyz"]))
