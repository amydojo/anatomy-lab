import numpy as np,itertools as it,json,sys
from scipy.spatial import cKDTree
path=sys.argv[1]
parts=json.load(open('pool.json'))
# Shortlist from a 30 Hz support-frame scout, then run full caster qualification.
P={i:np.fromfile(f'{path}/{i}.dat','f').reshape(-1,6) for i in range(len(parts)) if json.load(open(f'{path}/{i}.json'))['time']==84}
G=[list(it.combinations([i for i in P if parts[i]['group']==g],2)) for g in [-1,1,0]]
dist={(i,j):float(np.min(np.linalg.norm(P[i][:,:3]-P[j][:,:3],axis=1))) for i,j in it.combinations(P,2)}
def bits(c):
 return int.from_bytes(np.packbits(np.bincount(c,minlength=2)>0),'little')
views=[]
for a,b in [(0,0),(1.57,.06),(.87,.78),(2.5,-.45),(.22,1.48),(-.62,.28)]:
 r=np.array([np.cos(a),0,-np.sin(a)]);u=np.array([-np.sin(a)*np.sin(b),np.cos(b),-np.cos(a)*np.sin(b)])
 views.append(np.stack([r,u]).T)
def features(M):
 p=M[:,:3]*.5;n=M[:,3:];x,y,z=p.T
 regs=np.array([(z<-.6)&(y>.35),(z<-.6)&(y<-.35),(abs(y)<.4)&(z<-1.35),(z>.2)&(x<-.6),(z>.2)&(x>.6),(z>1.23)&(abs(x)<.36),(abs(x)<.55)&(z>-.25)&(z<.62)&(abs(y)<.37)])
 def cells(mat,pitch):return bits((((mat+3)/pitch).astype(int)@np.array([1,80,6400][:mat.shape[1]])))
 return cells(p,.115),cells(n,.21),[cells(p@v,.094) for v in views],regs.mean(1),p.min(0),p.max(0)
feat={i:features(m) for i,m in P.items()}
def union(ls):
 v=0
 for q in ls:v|=q
 return v.bit_count()
def score(group):
 F=[feat[i] for i in group]
 vox,n,views,regions,lo,hi=zip(*F)
 span=(np.max(hi,0)-np.min(lo,0))/[2.54,2.24,3.59]
 scores=[]
 for masks in zip(*views):
  fill=union(masks)
  balance=min(m.bit_count() for m in masks)
  scores.append(fill+.45*balance)
 r=np.clip(np.sum(regions,0)/.095,0,1)
 return float(union(vox)/600+.58*union(n)/350+np.mean(r)+.45*span.min()+.85*(np.mean(scores)+min(scores))/840)
rank=[];num=0
for trio in it.product(*G):
 group=sum(trio,());num+=1
 if min(dist[tuple(sorted(pair))] for pair in it.combinations(group,2))<.145:continue
 if not any(feat[i][3][5]>.03 for i in trio[-1]):continue
 rank.append((score(group),group))
rank.sort(reverse=True)
print(num,len(rank),rank[:3])
chosen=[]
for _,g in rank:
 if all(len(set(g)&set(h))<=3 for h in chosen):chosen.append(g)
 if len(chosen)==6:break
json.dump(dict(total=num,feasible=len(rank),shortlist=chosen),open('rank.json','w'))
for j,g in enumerate(chosen):json.dump([parts[i] for i in g],open(f'{path}/cast{j}.json','w'))
