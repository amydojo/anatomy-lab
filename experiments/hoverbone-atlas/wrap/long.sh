mkdir -p long
for s in 18 20;do for a in .46 .65 .25;do
 id=long/$s-$a-.012
 TAKE=$id node qualify.mjs 6 $s $a .49 .18 -.09 0 84 .012 3 > $id.log &
done;done;wait
