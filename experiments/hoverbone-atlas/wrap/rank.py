import numpy as np,glob,json,shutil,os
from scipy.spatial import cKDTree
results=[]
for f in sorted(glob.glob('takes/*.log')+glob.glob('long/*.log')):
 if not os.path.getsize(f):continue
 m=json.load(open(f));results.append(m)
 if not m['ok']:continue
 p=np.fromfile(f[:-4]+'.bin','<f4').reshape(-1,6,184)[:,:,12:24].reshape(-1,6,2,6)[:,:,:,:3]*10/m['scale']
 a=p[::6,:,0].astype(float);a[:,:,2]+=.9
 angles=np.unwrap(np.arctan2(a[:,:,2],a[:,:,1]),axis=0)
 m['turns']=((angles[-1]-angles[0])/6.283).tolist()
 m['volume']=np.linalg.det(np.cov(a.reshape(-1,3).T))**.5
 m['throat']=int(((a[:,:,2]>.51)&(abs(a[:,:,1])<.3)).sum())
 m['ranges']=np.ptp(a.reshape(-1,3),axis=0).tolist()
 best=(-1,0)
 for u in np.arange(.24,1.42,.08):
  v=a.reshape(-1,3)@np.array([[np.cos(u),0,np.sin(u)],[0,1,0],[-np.sin(u),0,np.cos(u)]])
  pairs=cKDTree(v[:,:2]).query_pairs(.015,output_type='ndarray')
  i,j=pairs.T
  mask=(abs(v[i,2]-v[j,2])>.42)&(i%6!=j%6)
  blocks=len(set(map(tuple,np.round(v[i[mask],:2]*12))))
  best=max(best,(blocks,float(u)))
 m['cells'],m['yaw']=best
 m['score']=float(m['volume']*100+best[0]*.045+3*min(m['turns'])+min(1,m['throat']/150))
 m['take']=f[:-4]
 print(f,m['ranges'],m['throat'],best,m['score'])
json.dump(results,open('search.json','w'))
for i,m in enumerate(sorted([m for m in results if m['ok']],key=lambda m:-m['score'])[:3]):
 print('selected',i,m['take'])
 for ext in ['.anchors','.bin']:shutil.copy(m['take']+ext,'work'+str(i)+ext)
 json.dump(m,open('work'+str(i)+'.json','w'))
