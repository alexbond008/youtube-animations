#!/bin/sh
# Re-render every clip. Run `node capture.mjs` first if .states/ is missing (setup_site needs it).
set -e
cd "$(dirname "$0")"
[ -f .states/states.js ] || node capture.mjs
nice -n 10 node render.mjs --scene site.html --out ../setup_site_1080p.mp4
nice -n 10 node render.mjs --scene site.html --stills 5.2 --stilldir .. --prefix setup_site_key && mv ../setup_site_key_5p20.png ../setup_site_key.png
nice -n 10 node render.mjs --scene terminal.html --out ../setup_terminal_1080p.mp4
nice -n 10 node render.mjs --scene pattern.html --out ../setup_pattern_1080p.mp4
nice -n 10 node render.mjs --scene disciplines.html --out ../hook_disciplines_1080p.mp4
nice -n 10 node render.mjs --scene disciplines.html --query notext=1 --out ../hook_disciplines_notext_1080p.mp4
nice -n 10 node render.mjs --scene coding_vs_eng.html --out ../hook_coding_vs_eng_1080p.mp4
