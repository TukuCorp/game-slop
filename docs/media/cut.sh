#!/usr/bin/env bash
# Cut the README media from capture.py's clips: bash docs/media/cut.sh <capture-dir>   (needs ffmpeg)
set -euo pipefail
in=$1; out=$(cd "$(dirname "$0")" && pwd)
gif() { # name width fps colours clip:start:length ...
  local name=$1 w=$2 fps=$3 colours=$4; shift 4
  local args=() chain='' join='' i=0 clip start len
  for part in "$@"; do
    IFS=: read -r clip start len <<<"$part"
    args+=(-i "$in/$clip.webm")
    chain+="[$i:v]trim=$start:$(awk "BEGIN{print $start+$len}"),setpts=PTS-STARTPTS,fps=$fps,scale=$w:-2:flags=lanczos,setsar=1[v$i];"
    join+="[v$i]"; i=$((i+1))
  done
  ffmpeg -y -loglevel error "${args[@]}" -filter_complex "$chain$join concat=n=$i:v=1,split[a][b];[a]palettegen=max_colors=$colours[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" "$out/$name.gif"
}
still() { ffmpeg -y -loglevel error -i "$in/$1.webm" -ss "$2" -frames:v 1 -vf scale=1280:-2:flags=lanczos -q:v 3 "$out/$1.jpg"; }
gif eras 640 10 96 opening:12.6:2.4 niagara-wall:0.6:1.5 denmark-wall:3.8:1.6 europe-wall:2:1.6 vietnam-wall:2:1.6 asia-wall:0.6:1.6
gif boss 640 10 96 denmark-boss:3:5
still ny-wall 1; still niagara-wall 1; still denmark-wall 5; still europe-wall 3; still vietnam-wall 3; still asia-wall 1
still niagara-boss 1; still asia-boss 5   # opening a boss early leaves a countdown label on the others
ffmpeg -y -loglevel error -i "$in/title.png" -q:v 3 "$out/title.jpg"
