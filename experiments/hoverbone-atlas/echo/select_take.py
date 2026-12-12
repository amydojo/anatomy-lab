import numpy as np,json,sys,hashlib
from scipy.spatial import cKDTree
from pathlib import Path
from collections import Counter
D=Path(sys.argv[1])
def raw(key,dtype='<f4'):
 return np.fromfile(D/key,dtype)
X=raw('p').reshape(-1,3)*20.
I=raw('i','<u4').reshape(-1,3)
V=raw('n').reshape(-1,3)
B=raw('boxes').reshape(10,8,3).astype('d')
tri=X[I]
cent=tri.mean(1)
normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
area=np.linalg.norm(normal,axis=1)*.5
normal/=np.maximum(1e-10,area[:,None]*2)
hidden=raw('occlusion','u1')==6
x,y,z=cent.T/2
zones={'canal vicinity':(abs(x)<.55)&(z>-.25)&(z<.62)&(abs(y)<.37),'left process region':(x<-.63)&(z>.24),'right process region':(x>.63)&(z>.24),'spinous tip':(abs(x)<.36)&(z>1.23),'upper endplate':(z<-.60)&(y>.35),'lower endplate':(z<-.60)&(y<-.35),'front':z<-1.35,'six directions occluded':hidden}
centree=cKDTree(cent)
stats={}; paths={}; samples={}; hit={}; reject=Counter()
for i in range(240):
 s=json.load(open(D/f'{i}.json'))
 if not s['ok']:reject[s['error']]+=1;continue
 a=raw(f'{i}.sample').reshape(4320,10)
 paths[i]=raw(f'{i}.path').reshape(8640,3).astype('d')
 q=raw(f'{i}.pose').reshape(2160,163)
 M=q[:,3:].reshape(-1,10,4,4)
 radius=np.linalg.norm(B@M[:,:,:3,:3]+M[:,:,3:4,:3]-q[:,None,None,:3],axis=-1).max()
 idx=a[:,6].astype(int);w=a[:,7:,None]
 assert np.equal(idx,a[:,6]).all() and idx.min()>=0 and idx.max()<len(tri)
 err=np.linalg.norm((tri[idx]*w).sum(1)-a[:,:3],axis=1).max()
 agree=((V[I[idx]]*w).sum(1)*a[:,3:6]).sum(1).min()
 assert np.array_equal(q[:,:3],paths[i][3::4])
 if not (radius<.06 and agree>0 and err<.0001 and abs(w.sum(1)-1).max()<1e-5 and w.min()>=-1e-6):reject['anchor or rig']+=1;continue
 s.update(radius=float(radius),error=float(err),normalDot=float(agree));stats[i]=s;samples[i]=a
 # Rank the footprint of each ride by nearby, similarly oriented surface area.
 near=np.unique(centree.query(a[::4,:3],k=32,distance_upper_bound=.093)[1]);near=near[near<len(cent)]
 distance,j=cKDTree(a[:,:3]).query(cent[near])
 hit[i]=near[(distance<.09)&((normal[near]*a[j,3:6]).sum(1)>.5)]
print(len(stats),'verified',reject,flush=True)
left=set(stats);groups=[];gaps=[];refusals=0
weights=area*(1+hidden*1.6+.8*zones['canal vicinity'])
visits=np.zeros(len(area),int)
def add_group():
 global refusals
 group=[];gap=100
 for _ in range(6):
  merit=weights/(1.+visits)**2
  for j in sorted(left,key=lambda j:(-merit[hit[j]].sum(),j)):
   g=min((np.linalg.norm(paths[j]-paths[k],axis=1).min() for k in group),default=100.)
   if g<.19:refusals+=1;continue
   gap=min(gap,g);group.append(j);left.remove(j);visits[hit[j]]+=1;break
  else:raise ValueError('assembly failed')
 groups.append(group);gaps.append(float(gap))
for k in range(32):add_group()
# Order by surface responsibility. One chapter for the body, one for the arch and one for the inner wall.
def topic(g):
 h=np.unique(np.concatenate([hit[i] for i in g]))
 return float(np.mean(z[h])+.95*np.mean(hidden[h])+2*np.mean(zones['canal vicinity'][h]))
order=sorted(range(len(groups)),key=lambda i:topic(groups[i]))
groups=[groups[i] for i in order];gaps=[gaps[i] for i in order]
for k in range(min(6,(len(left)-6)//6)):add_group()
print('passes',len(groups),'min',min(gaps),flush=True)
def digest(data):
 return hashlib.sha256(data).hexdigest()
def assess(chapters):
 ids=sum([groups[k] for k in chapters],[])
 a=np.concatenate([samples[i] for i in ids])
 idx=a[:,6].astype(int); unique=np.unique(idx)
 d,j=cKDTree(a[:,:3]).query(cent)
 covered=(d<.09)&((normal*a[j,3:6]).sum(1)>.5)
 def frac(mask):return round(float(area[covered&mask].sum()/area[mask].sum()),6)
 r=[stats[i] for i in ids]
 vals={k:max(v[k] for v in r) for k in ['maxContactStep','radius','error','closure','maxInput','maxJump','maxStep','intrusion']}
 vals['minGap']=min(gaps[k] for k in chapters)
 vals['clearance']=vals['minGap']-2*vals['radius']
 vals['normalDot']=min(v['normalDot'] for v in r)
 vals['travel']=sum(v['dist'] for v in r)
 assert vals['clearance']>.07
 # A sheltered excursion needs an exposed second on either side and at
 # least 12 successive sampled nose contacts inside the sheltered patch.
 runs=0;entrants=0
 for i in ids:
  occ=hidden[samples[i][::2,6].astype(int)]
  edges=np.where(np.diff(np.r_[False,occ,False]))[0].reshape(-1,2)
  n=sum(1 for l,h in edges if h-l>=12 and l>=60 and h<=len(occ)-60 and not occ[l-60:l].any() and not occ[h:h+60].any())
  entrants+=int(n>0);runs+=n
 return dict(excursions=runs,returningRides=entrants,chapters=chapters,riders=len(ids),ticks=len(ids)*8640,seconds=len(chapters)*36,contacts=len(a),distinctFaces=len(unique),touchedArea=float(area[unique].sum()/area.sum()),footprint=frac(np.ones(len(area),bool)),features={k:{'footprint':frac(v),'contacts':int(v[idx].sum()),'faces':int(v.sum())} for k,v in zones.items()},unassisted=True,anchorDigest=digest(a[:,6:].copy().tobytes()),**vals)
cuts={'T12.32':list(range(32)),'Inner':list(range(24,32)),'Outer':list(range(8)),'Coda':list(range(32,len(groups)))}
if not cuts['Coda']:cuts.pop('Coda')
report=dict(verified=len(stats),rejections=dict(reject),pairRefusals=refusals,groups=groups,gaps=gaps,cuts={name:assess(l) for name,l in cuts.items()})
print(report['cuts']['T12.32'],flush=True)
# GPU-ready contact records: exact float positions, quantized direction and surface exposure.
contacts=np.empty((len(groups),2160,6,2),dtype=[('p','<f4',3),('n','i1',3),('h','u1')])
for k,g in enumerate(groups):
 for m,i in enumerate(g):
  a=samples[i].reshape(2160,2,10)
  contacts[k,:,m]['p']=a[:,:,:3];contacts[k,:,m]['n']=np.rint(a[:,:,3:6]*127)
  contacts[k,:,m]['h']=hidden[a[:,:,6].astype(int)]
contacts.tofile('trace.bin')
# 72 actual rig poses per pass, plus a high temporal resolution opening.
def poses(k):
 return np.stack([raw(f'{i}.pose').reshape(2160,163)[:,3:] for i in groups[k]],axis=1)
with open('cast.bin','wb') as out:
 for k in range(len(groups)):poses(k)[::30].tofile(out)
 poses(0)[:480:2].tofile(out)
for name in ['cast.bin','trace.bin']:report[name]=digest(Path(name).read_bytes())
json.dump(report,open('receipt.json','w'),indent=1)
