"""A 36-bar score for the full edit. Pulse and timbre are authored.
The two filtered breaths per bar react to measured contact exposure."""
import numpy as np,subprocess
from scipy.signal import butter,sosfilt
sr=44100
r=np.random.default_rng(4204)
x=np.zeros((sr*72,2))
src=np.fromfile('trace.bin','u1').reshape(-1,2160,12,16)[:32,:,:,15]
def add(at,y,pan=0):
 n=int(at*sr)
 m=min(len(y),len(x)-n)
 x[n:n+m]+=np.array([np.sqrt(1-pan),np.sqrt(1+pan)])*y[:m,None]
def time(d):return np.arange(round(sr*d))/sr
def freq(n):return 440*2**((n-69)/12)
def noise(t,low,high):
 return sosfilt(butter(2,[low,high],btype='band',fs=sr,output='sos'),r.normal(size=len(t)))
pi=np.pi
ch=[[50,57,60,65,76],[46,53,57,62,72],[43,50,57,58,65],[45,52,55,62,64]]
for bar in range(36):
 o=bar*2;group=((bar-4)//2)%4
 root=ch[group][0]
 if bar%2==0:
  t=time(7.4)
  for i,n in enumerate(ch[group]):
   hz=freq(n)
   v=(np.sin(2*pi*(hz*t+.026*np.sin(t*3+bar)))+.67*np.sin(2*pi*hz*1.002*t)+.21*np.sin(4*pi*hz*t))
   env=(1-np.exp(-3*t))*np.exp(-.43*t)*(.88-.12*np.cos(4*pi*t))
   add(o+.041*i,v*.038*env,(-1)**i*.59)
 if bar>=4:
  a=src[bar-4]
  for i,chop in enumerate(np.array_split(a,2)):
   t=time(1.7)
   amount=chop.mean()
   v=noise(t,320,1250+amount*5500)*np.sin(pi*t/1.7)**2
   add(o+.1+i,v*(.027+.25*amount),.52*(-1)**i)
 if bar<4:continue
 rest=20<=bar<24
 for step in ([0] if rest else [0,6,10] if bar%2==0 else [0,5,8,14]):
  t=time(.32);a=2*pi*(48*t+2.26*(1-np.exp(-49*t)))
  add(o+step*.125,.58*np.sin(a)*np.exp(-14*t)+.19*noise(t,700,5400)*np.exp(-240*t))
 if rest:continue
 for st,n,d in ([(0,0,.31),(3,12,.14),(6,0,.32),(11,7,.28),(14,10,.16)] if bar%2==0 else [(0,0,.46),(5,7,.2),(8,0,.22),(10,12,.13),(13,7,.18)]):
  f=freq(root-12+n);t=time(d+.08)
  v=2*pi*f*t+.28*(1-np.exp(-75*t))
  bass=np.tanh(1.35*np.sin(v)+.32*np.sin(2*v)+.24*np.sin(3*v)*np.exp(-10*t))
  add(o+.125*st+.016*(st%2)+.008,.28*bass*(1-np.exp(-115*t))*np.exp(-3*t)*np.clip((d+.05-t)/.08,0,1))
 for st in [4,12]:
  t=time(.29)
  signal=noise(t,560,5200)*np.exp(-20*t)+.32*np.sin(2*pi*187*t)*np.exp(-35*t)
  add(o+st*.125+.011,.25*signal,.16);add(o+st*.125+.386,.04*signal,-.58)
 for st in [2,3,6,7,9,10,14,15]:
  t=time(.21)
  add(o+st*.125+.019*(st%2),(.042 if st%2 else .091)*noise(t,5500,12400)*np.exp(-(27 if st==14 else 65)*t),.33*(-1)**st)
x[-sr:]*=np.linspace(1,0,sr)[:,None]
x=np.tanh(x*1.52)*.87
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','160k','room.mp3'],input=x.astype('<f4').tobytes(),check=True)
