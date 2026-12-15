#!/usr/bin/env python3
"""Runs every ngspice job for the p2_amp b-roll and collects the real numbers.

  python3 simulate.py            (needs `ngspice` on PATH; brew install ngspice)

Outputs (all next to this file):
  run.log          every command line + the untouched ngspice stdout
  variants/*.cir   generated decks (same circuit as amp.cir, different CIN / level / frequency)
  data/*.csv       raw ngspice wrdata output
  results.json     the numbers and curves the page and the animations read
"""
import json, math, os, re, subprocess, shlex, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
os.makedirs('variants', exist_ok=True); os.makedirs('data', exist_ok=True)
LOG = open('run.log', 'w')

def log(s=''):
    LOG.write(s + '\n'); LOG.flush()

def sh(cmd):
    """run a command, log the command line and its real output, return stdout"""
    log('$ ' + cmd)
    out = subprocess.run(shlex.split(cmd), capture_output=True, text=True)
    txt = out.stdout + out.stderr
    log(txt.rstrip()); log()
    return txt

BASE = open('amp.cir').read()
CIRCUIT = BASE.split('.control')[0]            # component lines + .model, shared by every variant

def deck(name, cin, vpk, freq, control):
    c = CIRCUIT.replace('CIN  in  b   100n', f'CIN  in  b   {cin}')
    c = c.replace('SIN(0 100m 1k)', f'SIN(0 {vpk*1000:g}m {freq:g})')
    assert cin in c and f'{vpk*1000:g}m' in c
    path = f'variants/{name}.cir'
    open(path, 'w').write(c + '.control\nset wr_singlescale\nset wr_vecnames\n' + control + '.endc\n.end\n')
    return path

def read_wr(path):
    rows = [l.split() for l in open(path) if l.strip()]
    names = rows[0]; cols = list(zip(*[[float(x) for x in r] for r in rows[1:]]))
    return {n: list(c) for n, c in zip(names, cols)}

def cross(f, y, level, lo=True):
    """log-interpolated frequency where y crosses `level` (first rising crossing from the low end)"""
    k = y.index(max(y))                               # low corner: left of the peak; high corner: right of it
    idx = range(1, k + 1) if lo else range(k + 1, len(f))
    for i in idx:
        a, b = (y[i-1], y[i])
        if (a - level) * (b - level) <= 0 and a != b:
            u = (level - a) / (b - a)
            return 10 ** (math.log10(f[i-1]) + u * (math.log10(f[i]) - math.log10(f[i-1])))
    return None

def at(f, y, f0):
    for i in range(1, len(f)):
        if f[i] >= f0:
            u = (math.log10(f0) - math.log10(f[i-1])) / (math.log10(f[i]) - math.log10(f[i-1]))
            return y[i-1] + u * (y[i] - y[i-1])

def run_ac(tag, cin):
    p = deck(f'ac_{tag}', cin, 0.1, 1000,
             f'op\nprint v(b) v(c) v(e) v(e2) @q1[ic] @q1[ib]\nac dec 100 1 100meg\n'
             f'let gain_db = vdb(out)\nlet zin = mag(v(b)/i(vin))\nwrdata data/ac_{tag}.csv gain_db zin\n')
    txt = sh(f'ngspice -b {p}')
    d = read_wr(f'data/ac_{tag}.csv'); f = d[list(d)[0]]; g = d['gain_db']
    op = {k: float(v) for k, v in re.findall(r'^(v\(\w+\)|@q1\[\w+\]) = (\S+)', txt, re.M)}
    gmax = max(g); band = [(x, y) for x, y in zip(f, g) if 20 <= x <= 20000]
    r = dict(cin=cin, gain_1k_db=at(f, g, 1000), gain_82_db=at(f, g, 82), gain_20_db=at(f, g, 20), gain_20k_db=at(f, g, 20000),
             gain_max_db=gmax, f_low_3db=cross(f, g, gmax - 3, True), f_high_3db=cross(f, g, gmax - 3, False),
             zin_1k_ohm=at(f, d['zin'], 1000), op=op,
             bode=dict(f=[x for x, _ in band], db=[round(y, 4) for _, y in band]))
    r['gain_1k_vv'] = 10 ** (r['gain_1k_db'] / 20)
    return r

def run_tran(tag, cin, vpk, freq, keep_wave):
    per = 1 / freq; step = per / 400; tstop = 0.6 + 4 * per; tstart = 0.6
    p = deck(f'tran_{tag}', cin, vpk, freq,
             f'tran {step:.6g} {tstop:.6g} {tstart:.6g} {step:.6g}\nlinearize v(in) v(out)\n'
             f'wrdata data/tran_{tag}.csv v(in) v(out)\nfourier {freq:g} v(out)\n')
    txt = sh(f'ngspice -b {p}')
    d = read_wr(f'data/tran_{tag}.csv'); t = d[list(d)[0]]; vo = d['v(out)']; vi = d['v(in)']
    thd = float(re.search(r'THD:\s*([\d.eE+-]+)\s*%', txt).group(1))
    fund = float(re.search(r'^\s*1\s+\S+\s+(\S+)', txt.split('Harmonic Frequency')[1], re.M).group(1))
    r = dict(vin_pk=vpk, freq=freq, vout_max=max(vo), vout_min=min(vo), thd_pct=thd, fund_pk=fund)
    if keep_wave:
        n = 801                                    # two periods, 400 pts each
        r['t_ms'] = [round((x - t[0]) * 1000, 5) for x in t[:n]]
        r['vin'] = [round(x, 5) for x in vi[:n]]; r['vout'] = [round(x, 5) for x in vo[:n]]
    return r

log(f'# p2_amp run log, {datetime.datetime.now().isoformat(timespec="seconds")}')
ver = sh('ngspice --version')

# 1. the deck exactly as written from the schematic
log('# ---- 1. original circuit, as drawn'); orig_txt = sh('ngspice -b amp.cir')

# 2. which CIN puts the -3 dB corner under 20 Hz?  sweep standard values
log('# ---- 2. CIN sweep (AC only): smallest standard value with f(-3 dB) <= 20 Hz')
sweep = []
for cin in ['100n', '220n', '470n', '1u', '2.2u', '4.7u', '10u']:
    r = run_ac(f'cin_{cin}', cin); sweep.append({k: r[k] for k in ('cin', 'f_low_3db', 'gain_82_db', 'gain_20_db', 'gain_1k_db')})
    log(f'#   CIN={cin:>5}  f(-3dB)={r["f_low_3db"]:8.2f} Hz   gain@82Hz={r["gain_82_db"]:6.2f} dB   gain@20Hz={r["gain_20_db"]:6.2f} dB')
FIX = next(s['cin'] for s in sweep if s['f_low_3db'] <= 20)
log(f'#   -> fix: CIN = {FIX}\n')
open('amp_fixed.cir', 'w').write(BASE.replace('CIN  in  b   100n', f'CIN  in  b   {FIX}')
                                 .replace('single 9 V supply', f'single 9 V supply (CIN 100n -> {FIX})'))
log('# ---- 3. fixed circuit'); fixed_txt = sh('ngspice -b amp_fixed.cir')

# 3. full data for both circuits
res = dict(ngspice=ver.strip().splitlines()[1].strip(' *'), fix_cin=FIX, cin_sweep=sweep, circuits={})
LEVELS = [0.05 + 0.025 * i for i in range(19)]      # 50 mV .. 500 mV peak
for tag, cin in (('orig', '100n'), ('fixed', FIX)):
    log(f'# ---- 4. {tag}: AC 1 Hz - 100 MHz, then 1 kHz transient at {len(LEVELS)} input levels')
    c = run_ac(tag, cin)
    c['levels'] = [run_tran(f'{tag}_1k_{round(v*1000)}mV', cin, v, 1000, True) for v in LEVELS]
    log(f'# ---- 5. {tag}: does it clip at other notes? 82 Hz (low E), 330 Hz (high E), 1.2 kHz, 5 kHz')
    c['grid'] = [run_tran(f'{tag}_{f:g}Hz_{round(v*1000)}mV', cin, v, f, False)
                 for f in (82, 330, 1200, 5000) for v in (0.1, 0.2, 0.3, 0.5)]
    # clipping onset: first level where THD passes 5 % (linear interpolation between simulated levels)
    L = c['levels']; c['clip_onset_mv'] = None
    for a, b in zip(L, L[1:]):
        if a['thd_pct'] < 5 <= b['thd_pct']:
            c['clip_onset_mv'] = 1000 * (a['vin_pk'] + (5 - a['thd_pct']) / (b['thd_pct'] - a['thd_pct']) * (b['vin_pk'] - a['vin_pk']))
    c['vout_ceiling'] = max(l['vout_max'] for l in L); c['vout_floor'] = min(l['vout_min'] for l in L)
    res['circuits'][tag] = c
    log(f'# {tag}: gain@1k {c["gain_1k_db"]:.2f} dB (x{c["gain_1k_vv"]:.1f}), -3 dB at {c["f_low_3db"]:.1f} Hz and {(c["f_high_3db"] or 0)/1e6:.1f} MHz, gain@20k {c["gain_20k_db"]:.2f} dB, '
        f'82 Hz {c["gain_82_db"]:.2f} dB, THD@100mV {L[2]["thd_pct"]:.2f} %, THD@500mV {L[-1]["thd_pct"]:.1f} %, '
        f'5 % THD at {c["clip_onset_mv"]:.0f} mV, output ceiling {c["vout_ceiling"]:+.2f} V / floor {c["vout_floor"]:+.2f} V, Zin@1k {c["zin_1k_ohm"]:.0f} ohm\n')

res['raw_log'] = dict(orig=orig_txt, fixed=fixed_txt)
json.dump(res, open('results.json', 'w'), indent=1)
print(open('run.log').read()[-1800:])
