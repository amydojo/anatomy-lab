import numpy as np,json,sys
from pathlib import Path
D=Path(sys.argv[1])
xyz=np.fromfile(D/'p','<f4').reshape(-1,3)[np.fromfile(D/'i','<u4').reshape(-1,3)]*20.
q=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])
a=np.linalg.norm(q,axis=1)
g=np.random.default_rng(10204)
seeds=[]
for i in range(360):
 # Area-weighted initial conditions with extra attention to less exposed surfaces.
 x,y,z=xyz.mean(1).T/2
 weight=a*(1+1.2*((abs(x)<.56)&(abs(z-.2)<.42)&(abs(y)<.5))+.4*(z>.35))
 j=g.choice(len(a),p=weight/weight.sum())
 axis=g.normal(size=3)
 if i%4==0:axis=axis*.2+np.eye(3)[i%3]
 seeds.append(dict(axis=axis.tolist(),origin=xyz[j].mean(0).tolist(),normal=(q[j]/a[j]).tolist(),amp=g.uniform(.1,.95),dir=int(g.choice([-1,1])),phase=g.uniform(-2,2),rate=g.uniform(.16,.51),drive=g.uniform(.46,.57)))
json.dump(seeds,open(D/'pool.json','w'))
