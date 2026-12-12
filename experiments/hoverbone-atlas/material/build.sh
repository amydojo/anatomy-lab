set -eu
# Recreate the control recording separately. The 003 tree is read-only.
dir=$(mktemp -d)
echo "Reference files in $dir"
cp ../wrap/score.py "$dir"
(cd ../wrap && TAKE="$dir/work0" node qualify.mjs 6 20 .65 .49 .18 -.09 0 84 .012 3)
node extend.mjs
TAKE=work0 node qualify.mjs cast.json
node check.mjs
python isolate.py "$dir"
python sound.py
python master.py
python verify.py
if [ "${1:-}" = search ]; then bash search.sh "$dir"; fi
