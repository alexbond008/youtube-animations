#!/usr/bin/env python3
"""writes <case>/flightConditions for an angle of attack: the free stream is rotated, the mesh is not."""
import sys, math
case, a = sys.argv[1], float(sys.argv[2]); U = 50.0; r = math.radians(a)
open(case + '/flightConditions', 'w').write(
    f'// alpha = {a:g} deg, U = {U:g} m/s, sea level\n'
    f'Uinf ({U*math.cos(r):.8f} {U*math.sin(r):.8f} 0);\n'
    f'liftDir ({-math.sin(r):.8f} {math.cos(r):.8f} 0);\n'
    f'dragDir ({math.cos(r):.8f} {math.sin(r):.8f} 0);\n')
