set -eu
dir=$(mktemp -d)
echo "Search data in $dir"
python generate.py
bash scout.sh pool.json "$dir"
python rank.py "$dir"
for n in {0..5}; do
 TAKE="$dir/c$n" node qualify.mjs "$dir/cast$n.json" >"$dir/c$n.log" &
done
wait
for n in {0..5};do node check.mjs "$dir/c$n";done
node survey.mjs "$dir"
node -e 'const fs=require("fs"); fs.writeFileSync("finalists.json", JSON.stringify(Array.from({length:6},(_,i)=>JSON.parse(fs.readFileSync(process.argv[1]+"/c"+i+".log")))))' "$dir"
python measure.py "$dir" "${1:-../wrap}/work0" "$dir"/c{0..5}
cmp "$dir/cast0.json" cast.json
