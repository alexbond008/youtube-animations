#!/usr/bin/env python3
"""Collect solver output of all angles into results.json (coefficients, Cp, residuals) and
fields.json (pressure + velocity sampled on a regular grid in the wind frame; int16, delta-coded, gzip, base64).
usage: postprocess.py <cases_dir> <out_dir>"""
import sys, os, re, gzip, json, math, base64, glob
import numpy as np
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from matplotlib_free import inside_polygon   # local helper, no matplotlib needed

U_INF, C, RHO, NU = 50.0, 1.5, 1.225, 1.5e-5
PIVOT = np.array([0.25 * C, 0.0])            # the picture pitches the airfoil about the quarter chord
# window in the wind frame (flow left -> right), 16:9
X0, X1, NX = -1.2, 3.0, 560
NY = 315; DY = (X1 - X0) / NX; Y0 = -DY * NY / 2

def op(f): return gzip.open(f, 'rt') if f.endswith('.gz') else open(f)
def field(case, t, name, vec):
    f = os.path.join(case, t, name); f = f + '.gz' if os.path.exists(f + '.gz') else f
    s = op(f).read(); i = s.index('internalField'); m = re.search(r'\n(\d+)\n\(', s[i:]); n = int(m.group(1))
    body = s[i + m.end():].split('\n)\n', 1)[0]
    a = np.array(body.replace('(', ' ').replace(')', ' ').split(), float)
    return a.reshape(n, 3) if vec else a
def rot(a_deg):  # body frame -> wind frame (nose-up by alpha)
    r = math.radians(a_deg); c, s = math.cos(r), math.sin(r); return np.array([[c, s], [-s, c]])

def one(case, outline):
    alpha = float(re.search(r'alpha = ([\d.]+)', open(os.path.join(case, 'flightConditions')).read()).group(1))
    t = sorted([d for d in os.listdir(case) if d.isdigit() and d != '0'], key=int)[-1]
    # --- force coefficients
    rows = [l.split() for l in open(os.path.join(case, 'postProcessing/forceCoeffs/0/coefficient.dat')) if not l.startswith('#')]
    hdr = [l for l in open(os.path.join(case, 'postProcessing/forceCoeffs/0/coefficient.dat')) if l.startswith('# Time')][0][1:].split()
    it = np.array([float(r[0]) for r in rows]); cd = np.array([float(r[hdr.index('Cd')]) for r in rows]); cl = np.array([float(r[hdr.index('Cl')]) for r in rows])
    cm = np.array([float(r[hdr.index('CmPitch')]) for r in rows])
    conv = 'SIMPLE solution converged' in open(os.path.join(case, 'log.simpleFoam')).read()
    n_avg = 20 if conv else 200   # converged runs: last 20 iterations; the run that hit the iteration cap: last 200
    CL, CD, CM = cl[-n_avg:].mean(), cd[-n_avg:].mean(), cm[-n_avg:].mean()
    drift = float(abs(cl[-n_avg:].max() - cl[-n_avg:].min()))
    # --- residual history (initial residuals per iteration; p = first corrector)
    res = {k: [] for k in ('Ux', 'Uy', 'p', 'k', 'omega')}; seen_p = False
    for l in open(os.path.join(case, 'log.simpleFoam')):
        if l.startswith('Time ='): seen_p = False
        m = re.search(r'Solving for (\w+), Initial residual = ([\d.e+-]+)', l)
        if m and m.group(1) in res:
            if m.group(1) == 'p':
                if seen_p: continue
                seen_p = True
            res[m.group(1)].append(float(m.group(2)))
    logt = open(os.path.join(case, 'log.simpleFoam')).read()
    exec_s = float(re.findall(r'ExecutionTime = ([\d.]+) s', logt)[-1]); clock_s = float(re.findall(r'ClockTime = ([\d.]+) s', logt)[-1])
    converged = 'SIMPLE solution converged' in logt
    step = max(1, len(res['p']) // 400)
    hist = {'iter': list(range(1, len(res['p']) + 1))[::step]}
    for k in res: hist[k] = [float(f'{v:.3e}') for v in res[k][::step]]
    hstep = max(1, len(cl) // 400)
    # --- surface: p, wall shear, y+
    def raw(name):   # one .raw file per field: x y z value(s)
        return np.loadtxt(os.path.join(case, 'postProcessing/surfaceCp', t, name + '_airfoil.raw'))
    Sp, Sy = raw('p'), raw('yPlus')
    xs, ys, ps, yp = Sp[:, 0], Sp[:, 1], Sp[:, 3], Sy[:, 3]
    q = 0.5 * U_INF**2; cp_s = ps / q
    up = ys >= 0; iu = np.argsort(xs[up]); il = np.argsort(xs[~up])
    surf = {'upper': {'xc': (xs[up][iu] / C).round(5).tolist(), 'cp': cp_s[up][iu].round(4).tolist()},
            'lower': {'xc': (xs[~up][il] / C).round(5).tolist(), 'cp': cp_s[~up][il].round(4).tolist()}}
    # --- fields on a regular grid, wind frame
    Cc = field(case, t, 'C', True)[:, :2]; p = field(case, t, 'p', False); U = field(case, t, 'U', True)[:, :2]
    Rm = rot(alpha)
    gx = X0 + (np.arange(NX) + 0.5) * DY; gy = Y0 + (np.arange(NY) + 0.5) * DY
    GX, GY = np.meshgrid(gx, gy[::-1])                       # row 0 = top of the picture
    Pw = np.stack([GX.ravel(), GY.ravel()], 1)
    Pb = (Pw - PIVOT) @ Rm + PIVOT                           # wind -> body  (inverse rotation)
    near = (np.abs(Cc[:, 0] - 0.75) < 4.5) & (np.abs(Cc[:, 1]) < 3.5)
    pts = np.vstack([Cc[near], np.stack([xs, ys], 1)])
    vals = np.vstack([np.column_stack([p[near], U[near]]), np.column_stack([ps, 0 * ps, 0 * ps])])
    F = LinearNDInterpolator(pts, vals)(Pb)
    inside = inside_polygon(Pb, np.array(outline))
    bad = inside | np.isnan(F[:, 0])
    F[bad] = NearestNDInterpolator(Pb[~bad], F[~bad])(Pb[bad])   # fill the body with neighbours so upscaling stays clean
    cp = F[:, 0] / q
    Uw = F[:, 1:3] @ Rm.T                                    # body -> wind components
    Uw[inside] = 0
    speed = np.hypot(Uw[:, 0], Uw[:, 1]) / U_INF
    def q16(a, s):   # int16, delta-coded along the row-major index (wraps), gzip, base64
        q = np.clip(np.round(a * s), -32767, 32767).astype('<i2'); d = q.copy(); d[1:] = q[1:] - q[:-1]
        return base64.b64encode(gzip.compress(d.tobytes(), 9, mtime=0)).decode()
    fld = {'alpha': alpha, 'cp': q16(cp, 4000), 'u': q16(Uw[:, 0] / U_INF, 8000), 'v': q16(Uw[:, 1] / U_INF, 8000),
           'mask': base64.b64encode(np.packbits(inside).tobytes()).decode()}
    out_w = ((np.array(outline) - PIVOT) @ Rm.T + PIVOT).round(5).tolist()
    summary = {'alpha_deg': alpha, 'CL': round(float(CL), 5), 'CD': round(float(CD), 6), 'CM_c4': round(float(CM), 5),
               'L_over_D': round(float(CL / CD), 2) if abs(CL) > 1e-3 else 0.0,
               'CL_thin_airfoil': round(2 * math.pi * math.radians(alpha), 5),
               'iterations': int(it[-1]), 'converged_by_residual_control': converged, 'CL_spread_over_averaging_window': float(f'{drift:.2e}'), 'averaged_over_last_iters': n_avg,
               'solver_cpu_s': exec_s, 'solver_wall_s': clock_s,
               'cp_min': round(float(cp_s.min()), 3), 'cp_max': round(float(cp_s.max()), 3),
               'speed_max_m_s': round(float(np.hypot(U[:, 0], U[:, 1]).max()), 2),
               'yplus_avg': round(float(yp.mean()), 1), 'yplus_min': round(float(yp.min()), 1), 'yplus_max': round(float(yp.max()), 1),
               'final_residuals': {k: res[k][-1] for k in res}}
    return summary, {'residuals': hist, 'coeff_history': {'iter': it[::hstep].astype(int).tolist(), 'CL': cl[::hstep].round(5).tolist(), 'CD': cd[::hstep].round(6).tolist()},
                     'surface_cp': surf, 'outline_wind': out_w}, fld

def main(cases, out):
    air = json.load(open(os.path.join(sorted(glob.glob(cases + '/a*'))[0], 'airfoil.json')))
    S, D, Fl = [], [], []
    for case in sorted(glob.glob(cases + '/a*')):
        s, d, f = one(case, air['outline_xy_m']); S.append(s); D.append(d); Fl.append(f)
        print(f"alpha {s['alpha_deg']:4.1f} deg  CL {s['CL']:.4f}  CD {s['CD']:.5f}  L/D {s['L_over_D']:5.1f}  iters {s['iterations']}  y+ avg {s['yplus_avg']}")
    a = np.array([s['alpha_deg'] for s in S]); cl = np.array([s['CL'] for s in S])
    lin = a <= 6.01
    slope = float(np.polyfit(a[lin], cl[lin], 1)[0]); slope_all = float(np.polyfit(a, cl, 1)[0])
    th = 2 * math.pi * math.pi / 180
    verdict = {'lift_slope_per_deg_0_6': round(slope, 5), 'lift_slope_per_deg_0_10': round(slope_all, 5), 'thin_airfoil_slope_per_deg': round(th, 5),
               'slope_error_pct_0_6': round(100 * (slope / th - 1), 2), 'slope_error_pct_0_10': round(100 * (slope_all / th - 1), 2),
               'CL_at_0deg': S[0]['CL'], 'CD_min': min(s['CD'] for s in S)}
    cm = open(os.path.join(sorted(glob.glob(cases + '/a*'))[0], 'log.checkMesh')).read()
    mesh = dict(air['mesh']); mesh.update({'cells': int(re.search(r'cells:\s+(\d+)', cm).group(1)), 'points': int(re.search(r'points:\s+(\d+)', cm).group(1)),
                'max_non_orthogonality_deg': float(re.search(r'non-orthogonality Max: ([\d.]+)', cm).group(1)), 'max_skewness': float(re.search(r'Max skewness = ([\d.]+)', cm).group(1))})
    res = {'airfoil': 'NACA 0012', 'chord_m': C, 'U_inf_m_s': U_INF, 'rho_kg_m3': RHO, 'nu_m2_s': NU, 'Re': U_INF * C / NU, 'Mach_approx': round(U_INF / 340.3, 3),
           'q_inf_Pa': 0.5 * RHO * U_INF**2, 'solver': 'OpenFOAM v2606 simpleFoam (steady incompressible RANS)', 'turbulence_model': 'k-omega SST, wall functions',
           'mesh': mesh, 'cases': S, 'verdict': verdict, 'detail': D,
           'reference': {'label': 'thin-airfoil theory, CL = 2*pi*alpha', 'note': 'no measured data set was downloaded; see README'}}
    json.dump(res, open(os.path.join(out, 'results.json'), 'w'), indent=1)
    json.dump({'nx': NX, 'ny': NY, 'x0': X0, 'y0_top': Y0 + DY * NY, 'dx': DY, 'pivot': PIVOT.tolist(), 'frame': 'wind (flow left to right), metres',
               'scale': {'cp': 4000, 'u': 8000, 'v': 8000}, 'encoding': 'base64(gzip(int16 little-endian, delta along row-major index)); mask = packed bits, 1 = inside the airfoil', 'units': {'cp': '(p - p_inf) / q_inf', 'u,v': 'velocity / U_inf'}, 'fields': Fl},
              open(os.path.join(out, 'fields.json'), 'w'))
    print(f"lift slope 0-6 deg: {slope:.4f}/deg vs thin-airfoil 2*pi = {th:.4f}/deg  ({verdict['slope_error_pct_0_6']:+.1f} %)")

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
