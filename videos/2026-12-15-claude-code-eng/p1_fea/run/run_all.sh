#!/bin/sh
# Re-runs the whole analysis and rewrites run.log (real command lines, real output, wall times).
# FREECAD_BIN defaults to the macOS app bundle; set it to the folder that holds freecadcmd / gmsh / ccx elsewhere.
cd "$(dirname "$0")" || exit 1
BIN="${FREECAD_BIN:-/Applications/FreeCAD.app/Contents/Resources/bin}"
step() {
  echo "\$ $*"
  s=$(python3 -c 'import time; print(time.time())')
  "$@" 2>&1 | sed -e 's/\x1b\[[0-9;]*m//g' | grep -v -e '^\s*$' -e 'Transfer' -e 'WorkSession' -e 'Step File Name' -e "^\[{'ccx_elset" -e '^FreeCAD 1' -e 'FreeCAD contributors' -e 'free and open-source' -e '^\*\*\*\*' -e 'ShapeType'
  python3 -c "import time,sys; print('(wall %.1f s)' % (time.time() - float(sys.argv[1])))" "$s"
  echo
}
{
  echo "# modal analysis of bracket.step, $(date '+%Y-%m-%d %H:%M')"
  echo "# $("$BIN/freecadcmd" --version 2>/dev/null | head -1), $("$BIN/gmsh" --version 2>&1 | head -1 | sed 's/^/gmsh /'), CalculiX $("$BIN/ccx" -v 2>&1 | grep -m1 -i version | sed 's/.*Version //')"
  echo
  step "$BIN/freecadcmd" 01_make_bracket.py
  step "$BIN/freecadcmd" 02_modal_fem.py
  echo "\$ cat ccx/ccx_stdout.log"; cat ccx/ccx_stdout.log | grep -v '^\s*$'; echo
  echo "\$ sed -n '/E I G E N V A L U E   O/,/N U M B E R/p' ccx/FEMMeshGmsh.dat"; sed -n '/E I G E N V A L U E   O/,/N U M B E R/p' ccx/FEMMeshGmsh.dat | grep -v -e '^\s*$' -e 'N U M B E R'; echo
  step "$BIN/freecadcmd" 03_extract_results.py
} > run.log
rm -rf __pycache__
cat run.log
