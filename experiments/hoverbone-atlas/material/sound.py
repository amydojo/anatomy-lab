"""Material & Groove. Score over the 003 rhythm section, same 24 bars and swing."""
import numpy as np, json
from scipy.signal import butter,sosfilt,find_peaks
from scipy.io.wavfile import write
from numpy import sin,exp,pi,tanh
S=np.load('/tmp/stems.npz')
sr=44100;beat=60/108;step=beat/4;N=round(96*beat*sr)
def T(d):return np.arange(round(sr*d))/sr
def note(m):return 440*2**((m-69)/12)
def env(t,d,a=.006,r=.06):return np.clip(t/a,0,1)*np.clip((d-t)/r,0,1)
def put(s,y,pan=0):
 i=round(s*sr);n=min(len(y),N-i)
 if n>0:bus[i:i+n]+=y[:n,None]*np.sqrt([1-pan,1+pan])
def filt(y,hz,kind='lowpass'):return sosfilt(butter(2,hz,fs=sr,btype=kind,output='sos'),y,axis=0)
def output(name,y):
 y=y.copy();y[-sr:]*=np.linspace(1,0,sr)[:,None]
 write('/tmp/'+name+'.wav',sr,(.72*tanh(1.45*y)).astype('f'))
output('original',sum(S.values()))
# Four full bars for subtractive listening. Individual channels retain mix balance.
a=round(32*beat*sr);b=round(48*beat*sr)
for name,y in S.items():
 write('solo-'+name+'.wav',sr,(np.clip(y[a:b]*.75,-1,1)*32767).astype('<i2'))
A=np.fromfile('work0.bin','<f4').reshape(-1,6,184)
for v in 'ABC':
 rng=np.random.default_rng(109+ord(v))
 def burst(t,hz):return filt(rng.normal(size=len(t)),hz,'bandpass')
 bus=np.zeros((N,2));duck=np.ones(N)
 drum=S['drums'];hats=S['hats']
 rootline={'A':[29,29,29,32,25,25,27,24],'B':[29,29,25,25,32,32,27,27],'C':[29,29,32,29,29,29,27,24]}[v]
 count=0
 for bar in range(24):
  def at(j):return step*(16*bar+j+.135*(j%2))
  thin=12<=bar<16
  root=rootline[bar%8]
  if bar==23:root=29
  hits=[0,6,10] if bar%2==0 else [0,3,7,10,14]
  if thin:hits={12:[0,10],15:[0,6]}.get(bar,[])
  if bar==23:hits=[0,6,8]
  for j in hits:
   t=T(.28);i=round(sr*at(j));q=duck[i:i+len(t)];q*=1-.85*exp(-17*t[:len(q)])
  if v=='A':
   pattern=([(0,0,2.7),(3,12,.86),(6,0,2.45),(10,7,1.38),(12,10,.85),(14,12,1.15)],[(0,0,2),(3,7,1.46),(5,10,.9),(7,0,3.64),(12,12,1.46),(15,-2,.64)])[bar%2]
  elif v=='B':
   pattern=([(0,0,5.45),(7,7,2),(10,0,4.7)],[(2,0,4.42),(7,12,1.9),(10,7,1.9),(13,0,2.74)])[bar%2]
  else:
   pattern=([(0,0,1.62),(2,0,.64),(3,12,1),(6,7,1.6),(9,10,.88),(10,0,2.57),(14,7,.82),(15,12,.67)],[(0,0,2.33),(3,0,.86),(5,7,1.32),(7,10,1.2),(10,12,1.24),(12,0,.91),(14,0,1.73)])[bar%2]
  if thin:pattern=[(0,0,5),(10,7,2.9)] if bar in [12,14] else ([(6,12,1),(10,7,1),(11,10,1.3)] if bar==15 else [])
  if bar==23:pattern=[(0,0,3),(6,7,1.44),(8,0,6.5)]
  for j,n,l in pattern:
   d=l*step;t=T(d);freq=note(root+n)
   glide=(-.18 if n>8 else .12) if v!='B' else -.07
   u=2*pi*freq*(t+glide*.035*(1-exp(-t/.035)))
   if v=='A':
    y=.46*tanh(1.31*sin(u+.76*exp(-16*t)*sin(u))+.48*sin(2*u)+.27*sin(3*u)*exp(-7*t))
   elif v=='B':y=.51*(sin(u)+.28*sin(2*u)+.13*sin(3*u))*exp(-.77*t)
   else:y=.42*tanh(1.62*sin(u)+.68*sin(2*u)+.41*sin(3*u+.45)*exp(-7*t)+.32*sin(5*u)*exp(-26*t))
   put(at(j)+.012,y*env(t,d,.008 if v!='B' else .023,min(.13,d*.34)))
  # Chord voices move together with slow attacks, no bright FM transients.
  minor=root in [29,27];pitches=[3 if minor else 4,10 if minor else 11,14,19]
  slots={'A':[7,13] if bar%2==0 else [2],'B':[6] if bar%2==0 else [3,13],'C':[3,11] if bar%2==1 else [7]}[v]
  if thin:slots=[0,10] if bar!=15 else [0]
  if bar==23:slots=[8]
  for j in slots:
   d=1.38 if thin else {'A':.26,'B':1.18,'C':.21}[v]
   t=T(d)
   for q,n in enumerate(pitches):
    u=2*pi*note(root+12+n)*t
    y=(sin(u)+.44*sin(u*1.004+.4)+.19*sin(2*u))*env(t,d,.036 if v!='B' else .078,.58*d)
    y*=.05 if v=='B' else .064
    put(at(j)+.013,y,(q-1.5)*.32)
    if v=='B':
     for tap in range(1,6):put(at(j)+beat*.75*tap,y*(.57**tap),.6*(-1)**tap)
  if v=='C' and not thin and bar!=23:
   for j in [1,5,8,11,15] if bar%2 else [2,5,7,13]:
    t=T(.14);rim=burst(t,[340,2600]);y=.17*rim*exp(-43*t)+.097*sin(2*pi*(119*t+.51*(1-exp(-80*t))))*exp(-39*t)
    put(at(j)+.005,y,(-1)**j*.4);put(at(j)+.024,y*.34,.42)
  if v=='B' and not thin:
   t=T(.28)
   for j in [5,15] if bar%2 else [3,9]:
    y=.13*burst(t,[340,2900])*exp(-21*t)
    put(at(j),y,-.5);put(at(j)+.75*beat,y*.53,.63)
  if v=='A' and bar in (5,9,17,21):
   t=T(.43);u=2*pi*note(53)*(t+.004*exp(-8*t));put(at(10),.087*env(t,.43,.042,.18)*sin(u+.61*sin(u)),-.3)
 bus*=duck[:,None]
 # The players are unpitched now. Friction swells on pod compression in a turn.
 for i in range(6):
  s=np.linalg.norm(A[:,i,6:9]-A[:,i,9:12],axis=1)
  peaks=find_peaks(-np.convolve(s,np.ones(11)/11,'same'),distance=56,prominence=.001)[0]
  for k in peaks:
   if k<14 or k>=len(A)-14:continue
   bend=np.linalg.norm(A[k+12,i,15:18]-A[k-12,i,15:18])
   if bend<.058:continue
   count+=1;t=T(.15);rub=burst(t,[450,2450+140*i])*env(t,.15,.011,.09)*exp(-17*t)
   put(k*96*beat/len(A),rub*min(1,bend*4)*{'A':.075,'B':.051,'C':.14}[v],(i-2.5)*.28)
 y=bus+drum+hats*({'A':1,'B':.8,'C':1}[v])+S['lift']*.61
 output(v,y);print(v,count)
