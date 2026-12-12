#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?use a new output directory}
mkdir -p "$out"
test -z "$(ls -A "$out")" || { echo "Choose a fresh output directory"; exit 1; }
pids=()
node survey.mjs "$out"
python seed.py "$out"
workers=${WORKERS:-7}
for ((i=0;i<workers;i++)); do
 node qualify.mjs "$out" "$i" 240 "$workers" > "$out/$i.log" &
 pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
node check.mjs "$out"
OPENBLAS_NUM_THREADS=1 python select_take.py "$out"
python room.py
node clock-test.mjs "$out"
