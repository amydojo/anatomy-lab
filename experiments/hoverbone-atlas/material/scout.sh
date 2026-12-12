mkdir -p "$2"
for n in {0..5};do node scout.mjs "$1" $n 6 "$2" & done
wait
