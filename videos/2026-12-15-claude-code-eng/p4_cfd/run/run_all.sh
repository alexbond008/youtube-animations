#!/bin/bash
# NACA 0012 angle-of-attack sweep with OpenFOAM (simpleFoam, k-omega SST). Writes run_log.txt.
# usage: ./run_all.sh            (needs `openfoam` on PATH: brew install gerlero/openfoam/openfoam)
set -e
cd "$(dirname "$0")"
PY=${PYTHON:-python3}
ANGLES="0 2 4 6 8 10"
LOG=run_log.txt
say() { echo "$@" | tee -a $LOG; }
run() { say ""; say "\$ python3 ${*:2}"; local t0=$(date +%s); "$@" 2>&1 | tee -a $LOG; say "  [wall $(( $(date +%s) - t0 )) s]"; }
: > $LOG
say "# p4_cfd run log, $(date '+%Y-%m-%d %H:%M:%S %Z'), $(sysctl -n machdep.cpu.brand_string), $(openfoam -c 'echo OpenFOAM-$WM_PROJECT_VERSION')"
T0=$(date +%s)
rm -rf cases; mkdir -p cases/mesh
run $PY scripts/gen_mesh.py case_template
cp -r case_template/. cases/mesh/; $PY scripts/set_alpha.py cases/mesh 0
say ""; say "\$ blockMesh && checkMesh"
t0=$(date +%s)
openfoam -c "cd cases/mesh && blockMesh > log.blockMesh 2>&1 && checkMesh > log.checkMesh 2>&1"
grep -E "^    (points|faces|cells|hexahedra):|Max aspect|non-orthogonality|skewness" cases/mesh/log.checkMesh | tee -a $LOG
say "  [wall $(( $(date +%s) - t0 )) s]"
for a in $ANGLES; do
  d=cases/a$(printf %02d $a); cp -r cases/mesh $d; $PY scripts/set_alpha.py $d $a
done
rm -rf cases/mesh
one() {
  d=cases/a$(printf %02d $1); t0=$(date +%s)
  nice -n 10 openfoam -c "cd $d && potentialFoam > log.potentialFoam 2>&1 && simpleFoam > log.simpleFoam 2>&1"
  it=$(grep -c '^Time = ' $d/log.simpleFoam)
  echo "alpha $1 deg: simpleFoam finished, $it iterations, wall $(( $(date +%s) - t0 )) s, $(tail -1 $d/postProcessing/forceCoeffs/0/coefficient.dat | awk '{printf "Cd %.5f Cl %.4f", $2, $5}')"
}
export -f one
say ""; say "\$ for a in $ANGLES: potentialFoam && simpleFoam   (4 at a time, nice -n 10, 1 core each)"
t0=$(date +%s)
echo $ANGLES | tr ' ' '\n' | xargs -P 4 -I{} bash -c 'one {}' | tee -a $LOG
say "  [wall $(( $(date +%s) - t0 )) s]"
for a in $ANGLES; do d=cases/a$(printf %02d $a)
  say ""; say "--- $d/log.simpleFoam (first and last iteration) ---"
  awk '/^Time = 1$/,/ExecutionTime/' $d/log.simpleFoam | tee -a $LOG
  say "..."
  tail -22 $d/log.simpleFoam | grep -v '^$' | tee -a $LOG
done
run $PY scripts/postprocess.py cases .
run $PY scripts/mesh_edges.py cases/a00 .
say ""; say "total wall $(( $(date +%s) - T0 )) s"
