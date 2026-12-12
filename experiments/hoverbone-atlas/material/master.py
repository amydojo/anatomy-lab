import subprocess as sp,json,os
def level(file):
 txt=sp.run(['ffmpeg','-hide_banner','-i',file,'-af','loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
 r=json.loads(txt[txt.rfind('{'):txt.rfind('}')+1]);return float(r['input_i']),float(r['input_tp'])
stats={}
for key in ['A','B','C','original']:
 f='/tmp/'+key+'.wav';g=0;out=key+'.mp3'
 for _ in range(4):
  lu,tp=level(out if _ else f);g+=-15-lu
  if _ and abs(lu+15)<.04:break
  sp.run(['ffmpeg','-loglevel','error','-y','-i',f,'-af',f'volume={g}dB','-b:a','192k',out],check=True)
 lu,tp=level(out);stats[key]=dict(lufs=lu,truePeak=tp,gain=g);print(key,stats[key],flush=True)
 assert abs(lu+15)<.06 and tp<-1
json.dump(stats,open('levels.json','w'))
