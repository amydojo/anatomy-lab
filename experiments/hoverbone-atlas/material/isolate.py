"""Split the unmodified 003 score before bus saturation. Preserve its RNG sequence."""
from pathlib import Path
import sys,numpy as np

folder=Path(sys.argv[1] if len(sys.argv)>1 else '../wrap')
src=(folder/'score.py').read_text().replace('for num in range(3):','for num in range(1):').replace("np.fromfile('work%d.bin'%num","np.fromfile(folder/('work%d.bin'%num)")
src=src.replace('def put(s,y,pan=0,track=out):',"""stems={k:np.zeros_like(out) for k in 'drums hats pins keys lead lift riders'.split()}
def put(s,y,pan=0,track=out):""")
src=src.replace('def T(d):',""" if n>0 and track is not bass:stems[voice][i:i+n]+=y[:n,None]*np.sqrt([1-pan,1+pan])
def T(d):""")
for target,name in [(' for j in kicks:', 'drums'),('  put(at(j)+.004','hats'),('   put(at(j)-.006','pins'),(' # Electric','keys'),(' if bar in [4','lead'),('for bar in [4','lift'),('for num in range','riders')]:
 src=src.replace(target,' '*(len(target)-len(target.lstrip()))+'voice="'+name+'"\n'+target)
exec(src[:src.index(' out[-sr:]*=')])
stems['bass']=bass*duck[:,None]
assert np.max(np.abs(sum(stems.values())-out))<1e-10
np.savez('/tmp/stems.npz',**{k:v.astype('f') for k,v in stems.items()})
