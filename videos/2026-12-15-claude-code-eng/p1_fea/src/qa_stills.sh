#!/bin/sh
# Exports QA stills from the final encodes into ../qa plus 2x2 contact sheets, and prints each clip's stream info.
cd "$(dirname "$0")/.." || exit 1
FF="${FFMPEG:-ffmpeg}"
mkdir -p qa
for f in p1_*.mp4; do echo "$f $(ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate,duration,color_space -of csv=p=0 "$f")"; done > qa/probe.txt
q() { n=$1; f=$2; shift 2; for t in "$@"; do "$FF" -y -loglevel error -ss "$t" -i "$f" -frames:v 1 "qa/${n}_${t}s.png"; done; }
q part p1_part_1080p.mp4 0.3 1.5 3.5 5.5 7.4
q resonance p1_resonance_1080p.mp4 0.6 2.2 3.6 5.4 6.6 7.8 9.9
q fem p1_fem_setup_1080p.mp4 2 4.7 6.6 8 10.5 13.9
q run p1_run_1080p.mp4 1 4.2 7 10 13.9
q tour p1_modes_tour_1080p.mp4 0.5 2 4 6 8 11.5 16.5 20 22.5 25.3 29.9
q hero p1_mode_hero_1080p.mp4 0.4 1.5 3.4 5.2 7.9
q hero_notext p1_mode_hero_notext_1080p.mp4 0.4 1.5 3.4 5.2 7.9
sheet() { out=$1; shift; "$FF" -y -loglevel error -i "qa/$1" -i "qa/$2" -i "qa/$3" -i "qa/$4" -filter_complex "[0]scale=960:540[a];[1]scale=960:540[b];[2]scale=960:540[c];[3]scale=960:540[d];[a][b][c][d]xstack=inputs=4:layout=0_0|960_0|0_540|960_540" "qa/$out"; }
sheet sheet_1.png part_0.3s.png part_7.4s.png fem_6.6s.png fem_13.9s.png
sheet sheet_2.png tour_6s.png tour_8s.png tour_20s.png tour_25.3s.png
sheet sheet_3.png hero_notext_3.4s.png hero_5.2s.png resonance_5.4s.png run_13.9s.png
sheet sheet_4.png tour_0.5s.png tour_4s.png tour_16.5s.png tour_29.9s.png
sheet sheet_5.png resonance_3.6s.png resonance_7.8s.png fem_10.5s.png hero_7.9s.png
echo qa-done > qa/done.txt
