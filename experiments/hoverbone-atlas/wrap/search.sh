mkdir -p takes
for s in 20 24 22 18;do
 for a in .25 .46 .65;do for k in .012 .068;do
 id=takes/$s-$a-$k
 TAKE=$id node qualify.mjs 6 $s $a .49 .18 -.09 0 48 $k 3 > $id.log &
 done;done
 wait
done
