set -e
node extend.mjs
python rank.py
python score.py
for i in 0 1 2;do
 node check.mjs $i
 ffmpeg -v error -y -i /tmp/mix$i.wav -b:a 192k work$i.mp3
done
