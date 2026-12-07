// OVERTURE 005: static, anatomy-relative studio installations. Presentation only.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const cache=new WeakMap();
// Measured default DIRECTOR 96s trajectory, sampled at 2Hz in the actual browser.
// Locations are installed once in world space; frameTime records provenance, not an animation key.
const measured={
  "cranium": [
    {
      "p": [
        -0.091364,
        0.741213,
        -1.60969
      ],
      "q": [
        0.06155,
        0.532546,
        -1.160478
      ],
      "r": 0.58,
      "power": 3.1,
      "frameTime": 1.6,
      "scale": 3
    },
    {
      "p": [
        0.649996,
        1.633546,
        0.514853
      ],
      "q": [
        0.236002,
        1.178384,
        0.401503
      ],
      "r": 0.7,
      "power": 3.8,
      "frameTime": 7.52,
      "scale": 3
    },
    {
      "p": [
        -0.049466,
        0.360508,
        1.92079
      ],
      "q": [
        0.045013,
        0.051122,
        1.385285
      ],
      "r": 0.7,
      "power": 4.1,
      "frameTime": 12.64,
      "scale": 3
    },
    {
      "p": [
        -0.349003,
        -1.560222,
        0.52267
      ],
      "q": [
        -0.284707,
        -1.017051,
        0.656368
      ],
      "r": 0.63,
      "power": 3,
      "frameTime": 17.12,
      "scale": 3
    }
  ],
  "femur": [
    {
      "p": [
        -0.114918,
        0.324768,
        0.033791
      ],
      "q": [
        -0.057617,
        0.128084,
        0.097375
      ],
      "r": 0.24,
      "power": 3,
      "frameTime": 45.12,
      "scale": 1
    },
    {
      "p": [
        -0.095753,
        0.292659,
        0.787421
      ],
      "q": [
        -0.175223,
        0.06485,
        0.720987
      ],
      "r": 0.28,
      "power": 4,
      "frameTime": 47.52,
      "scale": 1
    },
    {
      "p": [
        -0.441513,
        0.021103,
        0.387131
      ],
      "q": [
        -0.206304,
        0.037513,
        0.335748
      ],
      "r": 0.27,
      "power": 3.4,
      "frameTime": 54.08,
      "scale": 1
    },
    {
      "p": [
        -0.364662,
        -0.272686,
        0.470611
      ],
      "q": [
        -0.202034,
        -0.097721,
        0.545215
      ],
      "r": 0.28,
      "power": 3.6,
      "frameTime": 58.08,
      "scale": 1
    }
  ],
  "ilium": [
    {
      "p": [
        -0.118198,
        0.251793,
        -0.007196
      ],
      "q": [
        0.070801,
        0.125976,
        0.245384
      ],
      "r": 0.38,
      "power": 3.1,
      "frameTime": 65.12,
      "scale": 3
    },
    {
      "p": [
        -0.277985,
        0.24552,
        1.194144
      ],
      "q": [
        -0.079338,
        0.03876,
        0.899499
      ],
      "r": 0.46,
      "power": 3.8,
      "frameTime": 69.12,
      "scale": 3
    },
    {
      "p": [
        -0.723081,
        -0.364293,
        1.496582
      ],
      "q": [
        -0.424939,
        -0.386161,
        1.791689
      ],
      "r": 0.47,
      "power": 4.2,
      "frameTime": 73.12,
      "scale": 3
    },
    {
      "p": [
        -0.054633,
        -0.724205,
        1.0537
      ],
      "q": [
        -0.339457,
        -0.60005,
        1.26434
      ],
      "r": 0.42,
      "power": 3.5,
      "frameTime": 77.12,
      "scale": 3
    }
  ]
};
export function createInstallation(T){
 const records=measured[T.id];if(!records)throw Error('Unqualified lighting territory '+T.id);
 return records.map(l=>{const s=T.scale/l.scale;return {...l,p:mul(l.p,s),q:mul(l.q,s),r:l.r*s};});
}
export function installation(T){let x=cache.get(T);if(!x){x=createInstallation(T);cache.set(T,x);}return x;}
export function viewLighting(T,cam,board,mix=1,ride=0){
 const lights=installation(T),B=cam.marrowBasis,origin=[cam.target.x,cam.target.y,cam.target.z],view=p=>{const d=sub(p,origin);return [dot(d,B.slice(0,3)),dot(d,B.slice(3,6)),dot(d,B.slice(6,9))];};
 const pos=[],target=[],power=[];
 for(const l of lights){pos.push(...view(l.p),l.r);target.push(...view(l.q),l.power);}
 const shadow=[board.gimbal,...board.decks.map(d=>d.pod)].map((p,i)=>[...view(p),i===0?.012:.018]).flat();
 const fixedKey=unit([-.55,.8,.65]);return {mix,ride,pos,target,shadow,key:[dot(fixedKey,B.slice(0,3)),dot(fixedKey,B.slice(3,6)),dot(fixedKey,B.slice(6,9))]};
}

// Shared world-space installation; RIDE retains a bounded navigation fill and its existing contact shade.
export function lightingProfile({enabled,screen,performing,mode,fullTrailer,threshold=0}){
 if(!enabled||!['ride','territory'].includes(screen))return null;
 if(performing&&mode==='overture'){
  if(!fullTrailer)return null;
  const ride=Math.max(0,Math.min(1,threshold));return {mix:1-.38*ride,ride};
 }
 if(mode==='overture'||mode==='handoff')return null;
 return {mix:.62,ride:1};
}

// CONTINUITY 007: fixed studio bounce/rim intensity is graded by editorial phrase,
// never by performer location or camera tracking. No new fixtures or shadow maps.
const smooth=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
const phrase=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
export function cinematicGrade(t,ride=0,enabled=true){
 if(!enabled||!Number.isFinite(t))return [0,0,0,0];
 const w=Math.max(phrase(t,9,10.5,15.5,16.5),phrase(t,35,36,43.2,44),phrase(t,47,48,49.5,50.5),phrase(t,59,60,63.4,64),phrase(t,67,68,69.5,70.5),phrase(t,73,74,77,78),phrase(t,88,89,94,96));
 const finale=phrase(t,79.5,80.5,89,92);
 const k=1-Math.max(0,Math.min(1,ride));
 return [k*(.065+.16*w+.115*finale),k*(.12+.13*w+.18*finale),k*(.12+.17*finale+.09*w),k*.65];
}
