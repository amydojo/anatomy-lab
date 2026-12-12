import numpy as np,sys
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from numpy import sin,exp,pi
sr=44100;beat=60/108;step=beat/4
rng=np.random.default_rng(31)
out=np.zeros((round(sr*96*beat),2));bass=np.zeros_like(out);duck=np.ones(len(out))
def put(s,y,pan=0,track=out):
 i=round(s*sr);n=min(len(y),len(out)-i)
 if n>0:track[i:i+n]+=y[:n,None]*np.sqrt([1-pan,1+pan])
def T(d):return np.arange(round(sr*d))/sr
def noise(t,lo,hi):return sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(t)))
def note(m):return 440*2**((m-69)/12)
def env(t,d):return np.minimum(1,t/.005)*np.clip((d-t)/.045,0,1)
t=T(.54);kick=.87*sin(2*pi*(48*t+2.8*(1-exp(-52*t))))*exp(-10*t)+.16*noise(t,1200,6800)*exp(-165*t)
t=T(.37);sn=.28*sin(2*pi*(171*t+.68*(1-exp(-65*t))))*exp(-32*t)+.44*noise(t,1050,10500)*(exp(-18*t)+.6*exp(-110*abs(t-.014)))
for bar in range(24):
 start=bar*16
 def at(j):return step*(start+j+.135*(j%2))
 br=bar in [12,13,14,15]
 kicks=[0,6,10] if bar%2==0 else [0,3,7,10,14]
 if br:kicks=[0,10] if bar==12 else ([0,6] if bar==15 else [])
 if bar==23:kicks=[0,6,8]
 for j in kicks:
  s=at(j);put(s,kick);i=round(s*sr);t=T(.25);duck[i:i+len(t)]*=1-.83*exp(-15*t)
 for j in ([4,12] if not br else [12]):
  if bar==23 and j==12:continue
  put(at(j)+.014,sn*(.52 if br else 1))
  put(at(j)+.034,sn*.19,-.54)
 if bar%4==3 and bar<23:
  for j in [11,13,14,15]:put(at(j),sn*(.18+.033*(j-10)),.4)
 for j in range(16):
  if bar==23 and j>8 or br and j%4!=2:continue
  t=T(.3);op=j==14 and bar%2==0
  y=noise(t,6700,15900)+.24*sin(2*pi*6631*t)*sin(2*pi*3149*t)
  put(at(j)+.004,y*exp(-(14 if op else 64)*t)*[.089,.039,.15,.06][j%4],.38*(-1)**j)
  if j in [3,9,11,15] and bar>1:
   put(at(j)-.006,.094*exp(-41*t)*sin(2*pi*([780,1160,925,580][j//4])*t+2*sin(2*pi*1490*t)),.48*(-1)**(j//4))
 root=[29,29,25,27,29,32,25,24][bar%8]
 seq=[(0,0,2.6),(3,12,.68),(5,0,1.53),(7,7,.8),(10,0,2.3),(13,10,.66),(15,12,.75)] if bar%2==0 else [(0,0,1.65),(3,0,2.8),(6,7,.75),(8,10,.85),(10,12,1.7),(14,7,1.5)]
 if br:seq=[(0,12,6),(10,7,3)]
 if bar==23:seq=[(0,5,5),(6,12,1),(8,5,6)]
 for j,n,length in seq:
  d=length*step;t=T(d);u=2*pi*note(root+n)*(t+.0014*(1-exp(-63*t)))
  put(at(j)+.009,.39*env(t,d)*np.tanh(1.25*sin(u)+.58*sin(2*u)+.44*sin(3*u)*exp(-12*t))*(.53 if br else 1),0,bass)
 # Electric keys with stereo repeats and a muted answering lead
 chord=[0,3,7,10,14] if root==29 else ([0,4,7,10,13] if root==24 else [0,4,7,11,14])
 for j in ([0,7,12] if br else [2,7,13] if bar%2 else [2,6,11]):
  if bar==23:continue
  d=1.6 if br else .66;t=T(d)
  for q,n in enumerate(chord):
   u=2*pi*note(root+24+n)*t;y=.058*env(t,d)*exp(-(2 if br else 6)*t)*sin(u+.8*exp(-9*t)*sin(u*2.003))
   put(at(j)+q*.004,y,(q-2)*.28);put(at(j)+beat*.75,y*.22,(2-q)*.3)
 if bar in [4,5,6,7,10,11,16,17,18,19,20,21,22]:
  for j,n in ([(1,72),(4,75),(6,77),(11,68)] if bar%2==0 else [(2,70),(5,68),(10,65)]):
   t=T(.55);u=2*pi*note(n)*(t-.0016*(1-exp(-45*t)))+.07*sin(32*t)
   y=.115*env(t,.55)*exp(-5*t)*(sin(u)+.21*sin(2*u))
   put(at(j),y,-.17);put(at(j)+.75*beat,y*.34,.6)
out+=bass*duck[:,None]
for bar in [4,12,16,20]:
 t=T(1.5);put(bar*beat*4-1.5,.085*noise(t,1400,9500)*(t/1.5)**3)
bed=out.copy()
for num in range(3):
 out=bed.copy()
 a=np.fromfile('work%d.bin'%num,'<f4').reshape(-1,6,184)
 for i in range(6):
  flex=np.linalg.norm(a[:,i,6:9]-a[:,i,9:12],axis=1)
  f=np.convolve(flex,np.ones(11)/11,'same');last=-40
  for k in range(7,len(f)-7):
   if k-last<round(26*len(a)/2880) or not f[k-1]>f[k]<=f[k+1]:continue
   last=k;u=k*96*beat/len(a);curv=np.linalg.norm(a[k+6,i,15:18]-a[k-6,i,15:18])
   t=T(.24);w=2*pi*[440,660,880,523,784,1046][i]*t
   put(u,(.028+min(.085,curv*.65))*exp(-24*t)*sin(w+2*sin(w*2.73)),(i-2.5)*.28,out)
 out[-sr:]*=np.linspace(1,0,sr)[:,None]
 mix=.72*np.tanh(out*1.45)
 print(num,np.max(abs(mix)),np.sqrt(np.mean(mix**2)))
 write('/tmp/mix%d.wav'%num,sr,(mix*32767).astype('int16'))
