import numpy as np,glob,json,shutil
from pathlib import Path
rank=[]
for f in sorted(glob.glob('takes/.*.log')):
 if not Path(f).stat().st_size:continue
 m=json.load(open(f))
 if not m['ok']:continue
 stem=f[:-4]
 a=np.fromfile(stem+'.bin','<f4').reshape(-1,6,184)
 x,y,z=(a[:,:,12:24].reshape(-1,6,2,6)[:,:,:,:3].reshape(-1,3)-m['origin']).T
 # Vertical diptych with two open chambers and a pinched exchange
 for tilt in np.arange(-.8,.81,.1):
  v=z*np.cos(tilt)-y*np.sin(tilt)
  H=np.histogram2d(x,v,bins=(110,76),range=[[-.8,.8],[-.55,.55]])[0]>0
  balance=(H&H[::-1,::-1]).sum()/H.sum()
  holes=min(np.min(np.hypot(x-i*.34,v)) for i in [-1,1])
  pinch=np.percentile(abs(v[abs(x)<.04]),95)
  score=H.sum()/1700+balance+3*holes-2*pinch
  rank.append((score,stem,tilt,holes,pinch))
for row in sorted(rank,reverse=True)[:6]:print(row)
score,stem,tilt,holes,pinch=max(rank)
for ext in ['.bin','.anchors','.json']:shutil.copy(stem+ext,'work'+ext)
json.dump(dict(take=stem,tilt=tilt,score=score),open('view.json','w'))
