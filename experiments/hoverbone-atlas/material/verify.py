import numpy as np,subprocess as sp,json
from scipy import signal
from scipy.io.wavfile import read
def pcm(f):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',f,'-ar','44100','-ac','1','-f','f32le','-']),'<f4')
def high(x):return signal.sosfilt(signal.butter(4,4000,fs=44100,btype='high',output='sos'),x)
S=np.load('/tmp/stems.npz')
q=high(S['drums'].mean(axis=1))
r={}
for k in 'A B C original'.split():
 a=pcm(k+'.mp3')
 assert len(a)==2352000
 y=high(a);lag=[]
 for i,j in [(0,7),(8,15),(16,24)]:
  s=slice(round(i*44100*240/108),round(j*44100*240/108))
  corr=signal.correlate(y[s],q[s],method='fft');lag.append(int(corr.argmax()+1-len(q[s])))
 print(k,lag);assert max(map(abs,lag))<=1
 r[k]=dict(frames=len(a),kickSnareLagSamples=lag)
for k,y in S.items():
 sr,a=read('solo-'+k+'.wav')
 assert np.any(a) and sr==44100
 f,w=signal.welch(y.mean(1),44100,nperseg=8192)
 r[k]=dict(highPercent=round(100*float(w[f>1500].sum()/w.sum()),2),rmsDb=round(20*float(np.log10(np.sqrt(np.mean(y**2)))),2))
json.dump(r,open('sound-check.json','w'))
