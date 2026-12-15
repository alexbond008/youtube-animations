# Modal (frequency) analysis of bracket.step in FreeCAD's FEM workbench, headless.
# Run: freecadcmd 02_modal_fem.py
# STEP -> FEM analysis (steel, fixed base bolt holes) -> gmsh 2nd-order tets -> CalculiX *FREQUENCY (6 modes)
import FreeCAD as App, Part, ObjectsFem, Fem, os, sys, time, json, shutil, subprocess
from femmesh.gmshtools import GmshTools
from femtools import ccxtools
HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
BIN = os.path.join(App.getHomePath(), "bin")
WORK = os.path.join(HERE, "ccx")
os.makedirs(WORK, exist_ok=True)
N_MODES = 6
t0 = time.time()

doc = App.newDocument("modal")
shape = Part.Shape(); shape.read(os.path.join(HERE, "bracket.step"))
part = doc.addObject("Part::Feature", "Bracket"); part.Shape = shape
doc.recompute()
bb = shape.BoundBox
print("[step] bracket.step: 1 solid, %d faces, %.1f x %.1f x %.1f mm, volume %.1f mm^3" % (len(shape.Faces), bb.XLength, bb.YLength, bb.ZLength, shape.Volume))

analysis = ObjectsFem.makeAnalysis(doc, "Analysis")

solver = ObjectsFem.makeSolverCalculiXCcxTools(doc, "CalculiX")
solver.AnalysisType = "frequency"
solver.EigenmodesCount = N_MODES
solver.EigenmodeLowLimit = 0.0
solver.EigenmodeHighLimit = 1.0e6
solver.WorkingDir = WORK
solver.SplitInputWriter = False
analysis.addObject(solver)

mat = ObjectsFem.makeMaterialSolid(doc, "Steel")
m = mat.Material
m["Name"] = "Steel-Generic"; m["YoungsModulus"] = "210000 MPa"; m["PoissonRatio"] = "0.30"; m["Density"] = "7850 kg/m^3"
mat.Material = m
analysis.addObject(mat)
print("[material] steel: E = 210000 MPa, nu = 0.30, rho = 7850 kg/m^3")

# fixed faces: the cylindrical walls of the base mounting holes (axis along z, r = 2.25 mm)
fixed_faces = []
for i, f in enumerate(shape.Faces):
    s = f.Surface
    if s.__class__.__name__ == "Cylinder" and abs(s.Radius - 2.25) < 1e-3 and abs(abs(s.Axis.z) - 1) < 1e-6:
        fixed_faces.append("Face%d" % (i + 1))
fix = ObjectsFem.makeConstraintFixed(doc, "FixedBoltHoles")
fix.References = [(part, tuple(fixed_faces))]
analysis.addObject(fix)
print("[fixed] %d base bolt-hole faces: %s" % (len(fixed_faces), ", ".join(fixed_faces)))

mesh = ObjectsFem.makeMeshGmsh(doc, "FEMMeshGmsh")
mesh.Shape = part if hasattr(mesh, "Shape") else None
mesh.ElementOrder = "2nd"
mesh.CharacteristicLengthMax = 2.0
mesh.CharacteristicLengthMin = 0.6
mesh.ElementDimension = "3D"
analysis.addObject(mesh)
doc.recompute()
tm = time.time()
gm = GmshTools(mesh)
gm.gmsh_bin = os.path.join(BIN, "gmsh")
err = gm.create_mesh()
if err: print("[gmsh] messages:", err)
fm = mesh.FemMesh
print("[gmsh] 2nd-order tetrahedra (C3D10): %d nodes, %d volume elements, %d surface triangles, %.1f s" % (fm.NodeCount, fm.VolumeCount, fm.FaceCount, time.time() - tm))
doc.recompute()

fea = ccxtools.FemToolsCcx(analysis, solver)
fea.ccx_binary = os.path.join(BIN, "ccx")
fea.update_objects()
fea.setup_working_dir(WORK)
msg = fea.check_prerequisites()
if msg: print("[prereq]", msg); sys.exit(1)
fea.write_inp_file()
inp = fea.inp_file_name
print("[inp] wrote", os.path.relpath(inp, HERE))
ts = time.time()
p = subprocess.run([fea.ccx_binary, "-i", os.path.splitext(inp)[0]], cwd=WORK, capture_output=True, text=True)
open(os.path.join(WORK, "ccx_stdout.log"), "w").write(p.stdout + p.stderr)
print("[ccx] exit %d, %.1f s (stdout in ccx/ccx_stdout.log)" % (p.returncode, time.time() - ts))
doc.saveAs(os.path.join(HERE, "bracket_modal.FCStd"))
json.dump({"fixed_faces": fixed_faces, "nodes": fm.NodeCount, "tets": fm.VolumeCount, "surface_tris": fm.FaceCount,
           "char_len_max": 2.0, "char_len_min": 0.6, "inp": os.path.relpath(inp, HERE)}, open(os.path.join(HERE, "setup.json"), "w"), indent=1)
print("[done] total %.1f s" % (time.time() - t0))
