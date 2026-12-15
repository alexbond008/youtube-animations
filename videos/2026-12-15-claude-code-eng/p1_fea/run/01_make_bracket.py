# Models the L-shaped NEMA-17 motor mount bracket and exports bracket.step.
# Run: freecadcmd 01_make_bracket.py      (units: mm)
import FreeCAD as App, Part, os
from FreeCAD import Vector as V
HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()

T = 3.0            # sheet thickness
W = 50.0           # width (x)
D = 50.0           # base depth (y)
H = 58.0           # height of the vertical face (z)
AX_Z = 32.0        # motor axis height
BORE = 22.5        # NEMA-17 pilot bore (22 mm boss + clearance)
PITCH = 31.0       # NEMA-17 bolt square
M3 = 3.4           # M3 clearance
M4 = 4.5           # M4 clearance, base mounting holes
BASE_HOLES = [(9.0, 18.0), (41.0, 18.0), (9.0, 40.0), (41.0, 40.0)]

base = Part.makeBox(W, D, T)
wall = Part.makeBox(W, T, H)
body = base.fuse(wall).removeSplitter()

def edges_where(shape, test):
    return [e for e in shape.Edges if test(e)]

# inner bend fillet (r = 3): the edge along x at y = T, z = T
bend = edges_where(body, lambda e: abs(e.Length - W) < 1e-6 and all(abs(v.Y - T) < 1e-6 and abs(v.Z - T) < 1e-6 for v in e.Vertexes))
body = body.makeFillet(3.0, bend)
# rounded free corners: top of the wall (edges along y at z = H) and front of the base (edges along z at y = D)
top = edges_where(body, lambda e: abs(e.Length - T) < 1e-6 and all(abs(v.Z - H) < 1e-6 for v in e.Vertexes) and abs(e.Vertexes[0].X - e.Vertexes[1].X) < 1e-6)
front = edges_where(body, lambda e: abs(e.Length - T) < 1e-6 and all(abs(v.Y - D) < 1e-6 for v in e.Vertexes) and abs(e.Vertexes[0].X - e.Vertexes[1].X) < 1e-6)
body = body.makeFillet(5.0, top + front)

def cyl_y(x, z, d):  # hole through the wall, axis along y
    return Part.makeCylinder(d / 2, T + 2, V(x, -1, z), V(0, 1, 0))
def cyl_z(x, y, d):  # hole through the base, axis along z
    return Part.makeCylinder(d / 2, T + 2, V(x, y, -1), V(0, 0, 1))

cuts = [cyl_y(W / 2, AX_Z, BORE)]
for sx in (-1, 1):
    for sz in (-1, 1):
        cuts.append(cyl_y(W / 2 + sx * PITCH / 2, AX_Z + sz * PITCH / 2, M3))
for (x, y) in BASE_HOLES:
    cuts.append(cyl_z(x, y, M4))
for c in cuts:
    body = body.cut(c)
body = body.removeSplitter()
assert body.isValid() and len(body.Solids) == 1
doc = App.newDocument("bracket")
o = doc.addObject("Part::Feature", "Bracket"); o.Shape = body
doc.recompute()
Part.export([o], os.path.join(HERE, "bracket.step"))
bb = body.BoundBox
print("bracket.step written: %.1f x %.1f x %.1f mm, volume %.1f mm^3, mass %.1f g (rho 7.85 g/cm^3), %d faces" %
      (bb.XLength, bb.YLength, bb.ZLength, body.Volume, body.Volume * 7.85e-3, len(body.Faces)))
