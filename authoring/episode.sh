#!/bin/bash
# Records an episode from its script to the MP3, and checks what speech recognition hears.
#   bash authoring/episode.sh <voice folder> <module id> <episode id>
# Lines already spoken are kept, so running it again after changing a line is quick.
set -e
v=$1 m=$2 e=$3
run() { node authoring/record.mjs "$v" "$m" "$e" "$@"; }
side() { # side <parts> <job>: the parts of a job, side by side
  local pids=()
  for n in $(seq "$1"); do run "$2" "$n/$1" > "$v/$2-$n.log" 2>&1 & pids+=($!); done
  for p in "${pids[@]}"; do wait "$p"; done
}
side 10 speak
run redo
side 4 speak
rm -f "$v"/cuts/*.wav "$v"/cuts/heard-*.txt
run cut
run join
pids=()
for n in 1 2 3 4 5 6 7 8; do
  powershell -NoProfile -ExecutionPolicy Bypass -File authoring/hear.ps1 "$v/cuts" $n 8 > "$v/hear-$n.log" 2>&1 & pids+=($!)
done
powershell -NoProfile -ExecutionPolicy Bypass -File authoring/to-mp3.ps1 "$v/$e.wav" "public/audio/$e.mp3" 48000 & pids+=($!)
for p in "${pids[@]}"; do wait "$p"; done
run compare | tail -${LINES_SHOWN:-25}
ls -l "public/audio/$e.mp3"
# Recorded, so it can go live: no longer a draft, and its real length.
node -e '
const fs = require("fs"), [m, id] = process.argv.slice(1), f = `content/episodes/${m}.json`
const all = JSON.parse(fs.readFileSync(f, "utf8")), e = all.find((x) => x.id === id)
delete e.status
e.minutes = Math.round(e.seconds / 60)
fs.writeFileSync(f, JSON.stringify(all, null, 2) + "\n")
console.log(id, e.minutes, "min, ready")' "$m" "$e"
