import numpy as np,json,sys
from scipy.spatial import cKDTree
from pathlib import Path
# Estimate surface coverage by area of triangles whose centroids are within
# 0.045 at scale 10 of the nearest recorded contact, filtered by normal agreement.
root=Path(sys.argv[1])
p=np.fromfile(root/'p','f').reshape(-1,3)*10
tri=p[np.fromfile(root/'i','<u4').reshape(-1,3)]
c=tri.mean(1)
n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
area=np.linalg.norm(n,axis=1)*.5
n/=np.maximum(1e-9,area[:,None]*2)
def calc(f):
 a=np.fromfile(f+'.bin','<f4').reshape(-1,6,184)[:,:,12:24].reshape(-1,6)
 m=json.load(open(f+'.json'))
 P=a[:,:3]*10/m['scale'];N=a[:,3:]
 d,idx=cKDTree(P).query(c)
 covered=(d<.045)&((n*N[idx]).sum(1)>.5)
 ang=np.arctan2(N[:,0],N[:,2])
 h=np.histogram2d(ang,N[:,1],bins=[12,6],range=[[-np.pi,np.pi],[-1,1]])[0].flatten()
 h=h[h>0]/len(N)
 x,y,z=P.T
 zones=[(z<-.6)&(y>.35),(z<-.6)&(y<-.35),(abs(y)<.4)&(z<-1.35),(z>.2)&(x<-.6),(z>.2)&(x>.6),(z>1.23)&(abs(x)<.36),(abs(x)<.55)&(z>-.25)&(z<.62)&(abs(y)<.37)]
 views=[]
 for az,el in [(0,0),(1.57,.06),(.87,.78),(2.5,-.45),(.22,1.48),(-.62,.28)]:
  r=np.array([np.cos(az),0,-np.sin(az)]);u=np.array([-np.sin(az)*np.sin(el),np.cos(el),-np.cos(az)*np.sin(el)])
  grid=P@np.stack([r,u]).T
  views.append(len(set(map(tuple,np.floor(grid/.094).astype(int)))))
 return dict(coverage=float(area[covered].sum()/area.sum()),normalEntropy=float(-(h*np.log(h)).sum()/np.log(72)),ranges=np.ptp(P,axis=0).tolist(),zones=[int(g.sum()) for g in zones],views=views,spread=np.sqrt(np.linalg.eigvalsh(np.cov(P.T))).tolist(),triangles=len(set(np.fromfile(f+'.anchors','<f4')[::4])))
records={}
for f in sys.argv[2:]:
 m=calc(f);print(f,m);records[Path(f).name]=m
json.dump(records,open('coverage.json','w'))
