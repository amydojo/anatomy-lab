// KINETIC SCORE 001. V046 source master 0–96s: 44.1kHz, 2048-point STFT,
// 512-sample hop, mean band amplitude per 0.5s, per-band p95 normalization,
// clipped and quantized 0–15. Spectral envelopes, not separated stems.
export const BANDS=["d61b2d93e72a3da4f84d4eb4f84d4eb6f96e6fc7f96e7ec6fa8f6ec7f96e7fc7f96e6fd8fa8f7ec7b4284974f97e7fc8f73d4da5f84d4ea4f73d4da3e73c3c94d61b2c83d62c3d93e73c3c94a4040100aa8869aaa98869a9a98869a9a98869a9","b5182c97c6283b96e74b4eb5d63a4da9e96c5fc8c659ccb6dd9b5fcac65d7bc8e96c5fdbddbb9dbab3879978e9bc9ebde73a4eb8e73b4c96e63b3da4d62a3b87b5182c95c5292a73d62a3ef8b3131103ebfa6fcbeafa6fcbeafa6fcbeafa6fdb","7314165b8329f8777538497474383b8fb8695b99af48df9788885b9f755efc98b7695b9fa8aa7c9a6245665598bd7e9f9537387da6383976743838637429295b7314265483262753642737c952030103bafa5faab9e96eaabafa7eabb9fa6fbb","212222233446556977787888766767abcecdbeceba9affce9feabdceba9ffcdcbcbbacbcbffecece61137557cffecedf8888777879776667666665556544444322233334333334444445568541000003bdbdbfcfcecececfcfcffecfbdcecfcc"];
export const BAND_HZ=[[35,130],[130,650],[650,3000],[3000,11000]];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const idle=()=>[{engaged:false,u:0},{engaged:false,u:0}];
export function features(t){const p=clamp(t*2-.5,0,191),i=Math.floor(p),j=Math.min(i+1,191),u=smooth(p-i);return BANDS.map(b=>clamp((parseInt(b[i],16)*(1-u)+parseInt(b[j],16)*u)/15));}
export function gesture(t,boost=false,variant=1){
 const [low,body,mid,air]=features(t),beat=2*Math.PI*2*t,bar=2*Math.PI*t/2;
 if(boost||t>=88.5||(t>=39.5&&t<43.5)||(t>=76&&t<80))return idle();
 const carve=smooth((t-2)/2)*(1-smooth((t-14)/2))+.72*smooth((t-47)/2)*(1-smooth((t-74)/2));
 const sync=smooth((t-16)/2)*(1-smooth((t-38)/2))+.8*smooth((t-44)/2)*(1-smooth((t-48)/2))+.9*smooth((t-80)/1);
 const gain=(.50+.34*low+.08*body)*smooth(t/.45),lag=(.50+.20*mid)*Math.PI;
 const phrase=.13*Math.sin(bar/2)+.10*carve*Math.sin(bar/4);
 const lead=variant===0?0:variant===2?.045:.022;
 const phase=beat+lead*4*Math.PI,detail=sync*(.035+.115*air),sub=.10*carve;
 const a=gain*Math.sin(phase)+detail*Math.sin(2*phase+.45)+sub*Math.sin(phase/2)+phrase;
 const b=gain*Math.sin(phase+lag)+detail*Math.sin(2*phase+1.9)-sub*Math.sin(phase/2+.4)+phrase;
 return [{engaged:true,u:clamp(a,-1,1)},{engaged:true,u:clamp(b,-1,1)}];
}
