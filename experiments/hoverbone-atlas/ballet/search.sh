set -e
mkdir -p takes
for A in .49 .55 .59; do
 for B in .22 .27; do
 for R in .07 .12 .17; do
 id=takes/$A-$B-$R
 TAKE=$id node qualify.mjs 6 10 $A .55 $B -.089 -.006 20 .072 $R > $id.log &
 done
 done
 wait
done
