/* SCOUT 004: offline, geometry-pinned optical prior. Original implementation. */
const api=(function scoutModule(){
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(1e-12,len(a))),dist=(a,b)=>len(sub(a,b)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),EPS=1e-6;
// Unsigned exact triangle distance; not a solid-inside test. Degenerate triangles use edges.
function segmentD2(p,a,b){const ab=sub(b,a),t=clamp(dot(sub(p,a),ab)/Math.max(1e-30,dot(ab,ab)),0,1),d=sub(p,add(a,mul(ab,t)));return dot(d,d);}
function triangleD2(p,a,b,c){const ab=sub(b,a),ac=sub(c,a),n=cross(ab,ac),n2=dot(n,n);if(n2>1e-26){const ap=sub(p,a),t=dot(ap,n)/n2,q=sub(ap,mul(n,t)),aa=dot(ab,ab),bb=dot(ab,ac),cc=dot(ac,ac),det=aa*cc-bb*bb;if(det>1e-26){const u=(cc*dot(q,ab)-bb*dot(q,ac))/det,v=(aa*dot(q,ac)-bb*dot(q,ab))/det;if(u>=0&&v>=0&&u+v<=1)return t*t*n2;}}return Math.min(segmentD2(p,a,b),segmentD2(p,b,c),segmentD2(p,c,a));}
function distanceOracle(parts){const trees=parts.map(part=>{const {positions:p,indices:ix}=part,N=ix.length/3,lo=new Float32Array(N*3),hi=new Float32Array(N*3),center=new Float32Array(N*3),ids=Array.from({length:N},(_,i)=>i);
for(let i=0;i<N;i++)for(let k=0;k<3;k++){const a=p[ix[i*3]*3+k],b=p[ix[i*3+1]*3+k],c=p[ix[i*3+2]*3+k];lo[i*3+k]=Math.min(a,b,c);hi[i*3+k]=Math.max(a,b,c);center[i*3+k]=(a+b+c)/3;}
function build(list){const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];for(const i of list)for(let k=0;k<3;k++){l[k]=Math.min(l[k],lo[i*3+k]);h[k]=Math.max(h[k],hi[i*3+k]);}if(list.length<=16)return {l,h,ids:list};let k=0;for(let j=1;j<3;j++)if(h[j]-l[j]>h[k]-l[k])k=j;list.sort((a,b)=>center[a*3+k]-center[b*3+k]||a-b);const mid=list.length>>1;return {l,h,left:build(list.slice(0,mid)),right:build(list.slice(mid))};}return {p,ix,root:build(ids)};});let calls=0,triangles=0;
const boxD2=(x,b)=>x.reduce((s,v,k)=>s+Math.max(b.l[k]-v,0,v-b.h[k])**2,0);
function distance(p){calls++;let best=Infinity;for(const t of trees){const vertex=(i,j)=>{const k=t.ix[i*3+j]*3;return [t.p[k],t.p[k+1],t.p[k+2]];};function visit(b){if(boxD2(p,b)>=best)return;if(b.ids){for(const i of b.ids){triangles++;best=Math.min(best,triangleD2(p,vertex(i,0),vertex(i,1),vertex(i,2)));}}else{const a=boxD2(p,b.left),c=boxD2(p,b.right);if(a<c){visit(b.left);visit(b.right);}else{visit(b.right);visit(b.left);}}}visit(t.root);}return Math.sqrt(best);}
return {distance,stats:()=>({calls,triangles})};}
const directions=[];for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])if(x||y||z)directions.push(unit([x,y,z]));
const candidates=directions.flatMap((d,k)=>[.16,.27].map(radius=>({id:k*2+(radius===.27?1:0),d,radius})));
const key=(p,cell)=>p.map(x=>Math.round(x/cell)).join(",");
function scout(world,oracle,{radius=.004,cell=.035}={}){
let rays=0,localDistances=0,atlasHits=0,certificates=0,failed=0;
function clearance(p){localDistances++;return oracle.distance(p);}
function visible(a,b){const d=sub(b,a),L=len(d);if(L<1e-7)return true;rays++;const hit=world.ray(a,unit(d),L);return !hit||hit.distance>=L-1e-6;}
function geometry(state,eye){const d=clearance(eye);if(d<radius+EPS)return null;const p=state.p;if(!visible(p,eye))return null;const f=unit(state.f||[0,0,-1]),n=unit(state.n||[0,1,0]),side=unit(cross(f,n));const witnesses=[add(p,mul(f,.035)),add(p,mul(f,-.035)),add(p,mul(n,.012)),add(p,mul(side,.016)),add(p,mul(side,-.016))];const subject=witnesses.reduce((s,x)=>s+Number(visible(x,eye)),0);const forward=Number(visible(add(p,mul(f,.075)),eye))+Number(visible(add(p,mul(f,.13)),eye));return {clearance:d,subject,forward,score:subject*2+forward+Math.min(d,.12)*5};}
function segment(a,b,balls=[],depth=0){const mid=mul(add(a,b),.5),half=dist(a,b)/2;for(const x of balls){if(x.clearance-EPS>=dist(x.eye,mid)+half+radius){atlasHits++;certificates++;return true;}}
const d=clearance(mid);if(d<radius+EPS){failed++;return false;}if(d-EPS>=half+radius){certificates++;return true;}if(depth>=12||half<.0002){failed++;return false;}return segment(a,mid,balls,depth+1)&&segment(mid,b,balls,depth+1);}
function build(states,{adaptive=false}={}){const tiles=new Map();for(const st of states){const k=key(st.p,cell);if(tiles.has(k))continue;const nodes=[];for(const c of candidates){const eye=add(st.p,mul(c.d,c.radius)),g=geometry(st,eye);if(g)nodes.push({...g,id:c.id,eye});}
if(adaptive&&nodes.length>0&&nodes.length<candidates.length){const ranked=nodes.slice().sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,4);for(const node of ranked){const v=unit(sub(node.eye,st.p));for(const dx of [[.22,0,0],[0,.22,0],[0,0,.22]])for(const sign of [-1,1]){const d=unit(add(v,mul(dx,sign))),eye=add(st.p,mul(d,.27)),g=geometry(st,eye);if(g&&!nodes.some(x=>dist(x.eye,eye)<.004))nodes.push({...g,id:null,eye});}}}
nodes.sort((a,b)=>b.score-a.score||(a.id??99)-(b.id??99));const edges=[];for(let i=0;i<Math.min(nodes.length,12);i++)for(let j=i+1;j<Math.min(nodes.length,12);j++){const a=nodes[i],b=nodes[j];if(dist(a.eye,b.eye)<=.20&&segment(a.eye,b.eye,nodes))edges.push([i,j]);}tiles.set(k,{p:st.p.slice(),nodes,edges});}return [...tiles.values()];}
function nearest(tiles,p){let best=null,d=cell*2;for(const tile of tiles){const q=dist(tile.p,p);if(q<d){best=tile;d=q;}}return best;}
function select(state,previous,tiles,mode){const tile=mode==="A"?null:nearest(tiles,state.p),rank=tile?tile.nodes.filter(x=>x.id!==null).map(x=>x.id):[],order=mode==="A"?candidates:candidates.slice().sort((a,b)=>{let x=rank.indexOf(a.id),y=rank.indexOf(b.id);return (x<0?999:x)-(y<0?999:y)||a.id-b.id;});let best=null,checked=0;const balls=mode==="C"&&tile?tile.nodes:[];for(const c of order){const eye=add(state.p,mul(c.d,c.radius)),g=geometry(state,eye);checked++;if(g&&g.subject===5&&(!previous||segment(previous,eye,balls))){const score=g.score-(previous?dist(previous,eye)*3:0);if(!best||score>best.score)best={...g,eye,id:c.id,score};}if(mode!=="A"&&best&&checked>=6)break;}return best?{...best,checked,tile:!!tile}:null;}
return {build,select,segment,geometry,stats:()=>({rays,localDistances,atlasHits,certificates,failed})};
}
return {distanceOracle,scout,triangleD2,candidates};
})();
export const {distanceOracle,scout,triangleD2,candidates}=api;
