#!/bin/sh
# Build time-lapse: progress PNGs crossfaded, ending on the finished figure (key still).
# sh timelapse.sh <out.mp4> <hold seconds per shot> <final hold> img1 img2 ... imgN(final)
set -e
FFMPEG=${FFMPEG:-ffmpeg}
OUT=$1; HOLD=$2; LAST=$3; shift 3
N=$#; XF=0.35
inputs=""; filter=""; i=0
for img in "$@"; do
  i=$((i+1))
  d=$HOLD; [ $i -eq $N ] && d=$LAST
  inputs="$inputs -loop 1 -framerate 30000/1001 -t $d -i $img"
done
prev="[0:v]"; off=0; j=1
while [ $j -lt $N ]; do
  off=$(echo "$off + $HOLD - $XF" | bc)
  filter="$filter${prev}[$j:v]xfade=transition=fade:duration=$XF:offset=$off[x$j];"
  prev="[x$j]"; j=$((j+1))
done
filter="${filter}${prev}scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p[v]"
$FFMPEG -y -loglevel error $inputs -filter_complex "$filter" -map "[v]" -r 30000/1001 -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -an -movflags +faststart "$OUT"
echo "wrote $OUT"
