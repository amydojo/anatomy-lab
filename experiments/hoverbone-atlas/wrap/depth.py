import numpy as np,json
for f in ['../ballet/work','work0']:
 scale=json.load(open(f+'.json'))['scale']
 p=np.fromfile(f+'.bin','<f4').reshape(-1,184)[:,12:24].reshape(-1,6)[:,:3]*10/scale
 print(f,np.sqrt(np.linalg.eigvalsh(np.cov(p.T))[0]))
