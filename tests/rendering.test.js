const test=require("node:test");
const assert=require("node:assert/strict");
const {cadence,adaptiveQuality,sceneScale,canvasScale,startingTier,calibrate,recheck,terrainScale,boardCache,stoneDepthAllowed,depthProbe,
  stoneDetail,stoneSegments,stoneFaces,outwardFaces,gardenFaces}=require("../js/rendering.js");
const T=require("../lib/three.min.js");
const {library}=require("../js/shell.js");
const go=require("../js/go.js");

test("idle, action and wake rates do not drift on common displays",()=>{
  for(const hz of [60,90,120,144,200])for(const rate of [15,30,60]){
    const clock=cadence();
    let count=0;
    for(let i=0;i<hz*10;i++)if(clock.due(i*1000/hz,rate))count++;
    assert.equal(count,rate*10,hz+" Hz at "+rate+" fps");
  }
});

test("actions, resume and a new view render immediately without catch-up bursts",()=>{
  const clock=cadence();
  assert.equal(clock.due(0,30),true);
  assert.equal(clock.due(8,30),false);
  assert.equal(clock.due(10,60),true);
  assert.equal(clock.due(4000,60),true);
  assert.equal(clock.due(4004,60),false);
  clock.reset();
  assert.equal(clock.due(4005,60),true);
});

test("automatic effects ignore isolated cold uploads, pauses and low idle rates",()=>{
  const q=adaptiveQuality();
  for(const gap of [54,168,180,107,...Array(40).fill(33.33)])q.sample(gap,5,30);
  assert.equal(q.tier,2);
  for(let i=0;i<20;i++)q.sample(60,50,30);
  q.sample(4500,4,30);
  for(let i=0;i<15;i++)q.sample(60,50,30);
  q.reset();
  for(let i=0;i<240;i++)assert.equal(q.sample(i%3===0?40:30,4,30),false);
  assert.equal(q.tier,2);
});

test("effects step down on sustained pressure and recover only after steady play",()=>{
  const q=adaptiveQuality();
  function feed(frames,gap,cost,rate){
    let changes=0;
    for(let i=0;i<frames;i++)if(q.sample(gap,cost,rate))changes++;
    return changes;
  }
  assert.equal(feed(31,50,5,30),0);
  assert.equal(feed(1,50,5,30),1);
  assert.equal(q.tier,1);
  assert.equal(feed(96,1000/60,16,60),1);
  assert.equal(q.tier,0);
  q.reset();
  assert.equal(feed(180,34,4,30),0);
  assert.equal(feed(12,34,4,30),1);
  assert.equal(q.tier,1);
  assert.equal(feed(192,34,4,30),1);
  assert.equal(q.tier,2);
  assert.equal(feed(192,34,4,30),0);
  feed(50,50,5,30);q.restart();
  assert.equal(q.tier,2);
});

test("only moving terrain is downsampled, including on portrait screens",()=>{
  for(const [width,height] of [[1366,691],[1920,1080],[390,766]]){
    const full=terrainScale(width,height,false,2);
    assert.equal(full,Math.min(1.44,1200/width));
    for(const tier of [0,1,2]){
      const scale=terrainScale(width,height,true,tier);
      assert(scale>0&&scale<full);
      assert(width*height*scale*scale<108001);
      assert.equal(terrainScale(width,height,false,tier),full);
    }
  }
});

test("static marks survive idle frames and refresh on board, camera or projection changes",()=>{
  const camera=new T.PerspectiveCamera(),cache=boardCache(camera);
  const frame=()=>{
    const changed=cache.update();
    return [changed,cache.needsMarks(false,null,1)];
  };
  assert.deepEqual(frame(),[true,true]);
  for(let i=0;i<60;i++)assert.deepEqual(frame(),[false,false]);
  camera.position.x+=.01;camera.updateMatrixWorld(true);
  assert.deepEqual(frame(),[true,true]);
  camera.projectionMatrix.elements[8]+=.00001;
  assert.deepEqual(frame(),[true,true]);
  assert.deepEqual(frame(),[false,false]);
  cache.invalidate();
  assert.deepEqual(frame(),[true,true]);
  assert.deepEqual(frame(),[false,false]);
});

test("hover, height and the last frame of animated hints refresh only the marks",()=>{
  const cache=boardCache(new T.PerspectiveCamera());
  cache.update();
  const frame=(motion=false,point=null,depth=1)=>{
    assert.equal(cache.update(),false);
    return cache.needsMarks(motion,point,depth);
  };
  assert.equal(frame(),true);
  assert.equal(frame(),false);
  assert.equal(frame(false,"A1"),true);
  assert.equal(frame(false,"A1"),false);
  assert.equal(frame(false,"B2"),true);
  assert.equal(frame(),true);
  assert.equal(frame(false,null,.91),true);
  assert.equal(frame(false,null,.91),false);
  assert.equal(frame(true),true);
  assert.equal(frame(true),true);
  assert.equal(frame(),true);
  assert.equal(frame(),false);
});

test("stone depth prepass skips sparse, small and macro views",()=>{
  for(const level of [0,1]){
    assert.equal(stoneDepthAllowed(0,level,100),false);
    assert.equal(stoneDepthAllowed(15,level,100),false);
    assert.equal(stoneDepthAllowed(16,level,64),true);
    assert.equal(stoneDepthAllowed(81,level,63.9),false);
    assert.equal(stoneDepthAllowed(81,level,120),true);
  }
  assert.equal(stoneDepthAllowed(81,2,380),false);
});

// A timer with frame-delayed results catches a blocking read or a leaked query.
function depthTimer(){
  let current=null,next=0;
  const live=new Set(),paths=[];
  const gl={
    CURRENT_QUERY:1,QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,
    frame:0,delay:2,cost:[14,12,11,9],queries:0,peak:0,live,paths,
    getExtension:()=>({TIME_ELAPSED_EXT:4,GPU_DISJOINT_EXT:5}),
    getParameter:()=>gl.disjoint,
    getQuery:()=>current,
    createQuery(){
      const q={};live.add(q);gl.queries++;
      gl.peak=Math.max(gl.peak,live.size);
      return q;
    },
    beginQuery(type,q){current=q;},
    endQuery(){current.ready=gl.frame+gl.delay;current=null;},
    deleteQuery(q){live.delete(q);},
    getQueryParameter(q,key){
      if(key===gl.QUERY_RESULT_AVAILABLE)return gl.frame>=q.ready;
      if(gl.frame<q.ready)throw Error("premature timing read");
      return q.ns;
    },
    draw(stones,hills){
      const path=Number(stones)+2*Number(hills);
      paths.push(path);
      if(current){
        const ms=gl.cost[path];
        current.ns=(typeof ms==="function"?ms(next++):ms)*1e6;
      }
    }
  };
  const probe=depthProbe(gl);
  gl.run=(frames,view=0,stones=true,hills=true,steady=true,warming=false)=>{
    const count=paths.length;
    for(let i=0;i<frames;i++){
      gl.frame++;
      probe.draw(view,stones,hills,steady,gl.draw,warming);
    }
    assert.equal(paths.length-count,frames);
    return paths.at(-1);
  };
  return {gl,probe};
}

test("the depth probe uses existing frames, caches per view and can drop either prepass",()=>{
  const {gl,probe}=depthTimer();
  assert.equal(gl.run(12,0,false,true,true,true),2);
  assert.equal(gl.queries,8);
  assert.equal(gl.run(20,0,false,true),2);
  assert.equal(gl.queries,8);
  assert.equal(gl.run(60),3);
  assert.equal(gl.queries,56);
  gl.cost=[7,11,12,13];
  assert.equal(gl.run(60,1),0);
  assert.equal(gl.run(4),3);
  gl.cost=[13,11,8,10];
  assert.equal(gl.run(60,2),2);
  assert.equal(gl.run(32,2,true,false),1);
  assert.equal(gl.live.size,0);
  assert.ok(gl.peak<=3);
  probe.reset();
  assert.equal(gl.run(60),2);
});

test("alternating wake updates are paired fairly across competing depth draws",()=>{
  const {gl}=depthTimer();
  const cost=base=>()=>base+(gl.frame%2);
  gl.cost=[cost(10),cost(11),cost(9.5),cost(11)];
  assert.equal(gl.run(30,0,false,true),2);
  assert.deepEqual(gl.paths.slice(2,10),[0,0,2,2,2,2,0,0]);
  assert.equal(gl.queries,24);
});

test("marginal gains, outliers, unstable samples and split votes keep the original path",()=>{
  for(const cost of [9.8, i=>i===8?14:8, i=>i%2?9:5, i=>i%12<7?7:10.1]){
    const {gl}=depthTimer();
    gl.cost=[10,10,cost,10];
    assert.equal(gl.run(60),1);
    assert.equal(gl.live.size,0);
    assert.equal(gl.queries,48);
  }
});

test("alternate depth draws do not change the starting resolution",()=>{
  const {gl,probe}=depthTimer(),samples=[];
  for(let i=0;i<12;i++){
    gl.frame++;
    const alternate=probe.draw(0,false,true,true,gl.draw,true);
    assert.equal(alternate,gl.paths.at(-1)===2);
    if(i>=2)samples.push({alternate,gap:alternate?52:16,work:alternate?35:6});
  }
  assert.equal(samples.length,10);
  assert.ok(samples.filter(s=>s.alternate).length>=4);
  assert.equal(startingTier(samples),2);
});

test("a draw error propagates after releasing its query and repeated interruptions are bounded",()=>{
  const {gl,probe}=depthTimer();
  gl.run(4);
  assert.throws(()=>probe.draw(0,true,true,true,()=>{throw Error("draw failed");}),/draw failed/);
  assert.equal(gl.live.size,0);
  assert.equal(gl.getQuery(),null);
  for(let i=0;i<10;i++){
    gl.run(7);probe.cancel();
  }
  assert.equal(gl.queries,4);
  assert.equal(gl.live.size,0);
  assert.equal(gl.run(60),1);
  probe.reset();
  assert.equal(gl.run(60),3);
});

test("interaction, a view change and loss of the timer release in-flight queries",()=>{
  const {gl,probe}=depthTimer();
  gl.delay=100;
  gl.run(8);assert.equal(gl.live.size,3);
  assert.equal(gl.run(1,0,true,true,false),1);
  assert.equal(gl.live.size,0);
  gl.run(8);probe.cancel();
  assert.equal(gl.live.size,0);
  gl.run(8);gl.run(1,1);
  assert.equal(gl.live.size,0);
  gl.run(6,1);gl.disjoint=true;
  assert.equal(gl.run(1,1),1);
  assert.equal(gl.live.size,0);
  const queries=gl.queries;
  assert.equal(gl.run(10),1);
  assert.equal(gl.queries,queries);
});

test("missing, stalled or unusable GPU timers never block the board",()=>{
  for(const gl of [null,{}, {getExtension(){throw Error("unavailable");}}]){
    const probe=depthProbe(gl);
    probe.draw(0,true,true,true,(stone,hill)=>assert.deepEqual([stone,hill],[true,false]));
  }
  for(const override of [{delay:Infinity},{createQuery:()=>null},{getQuery:()=>({})},
    {beginQuery(){throw Error("lost");}},{cost:[0,NaN,0,0]}]){
    const {gl}=depthTimer();
    Object.assign(gl,override);
    assert.equal(gl.run(96),1);
    assert.ok(gl.peak<=3);
    assert.equal(gl.live.size,0);
    assert.ok(gl.queries<=3);
  }
});

test("shared stone indices keep every front face from the board corners and raised preview",()=>{
  const profile=[[0,-.19],[.24,-.17],[.46,-.03],[.44,.05],[.32,.14],[0,.19]];
  const lathe=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32);
  const p=lathe.attributes.position.array,indices=lathe.index.array;
  const out=new Uint16Array(indices.length),select=stoneFaces(p,indices);
  for(const eye of [new T.Vector3(0,28,0),new T.Vector3(7,18,19),new T.Vector3(-22,9,-12)]){
    for(const scale of [.8,1,1.22]){
      const count=select(out,eye,scale);
      assert.ok(count>0&&count<indices.length*.85);
      const vertex=(i,x,z,lift)=>{
        const k=indices[i]*3;
        return new T.Vector3(p[k]+x,(p[k+1]+.19)*scale+lift,p[k+2]+z);
      };
      for(const x of [-4,0,4])for(const z of [-4,0,4])for(const lift of [0,.048]){
        let j=0;
        for(let i=0;i<indices.length;i+=3){
          const kept=j<count&&out[j]===indices[i]&&out[j+1]===indices[i+1]&&out[j+2]===indices[i+2];
          if(kept){j+=3;continue;}
          const a=vertex(i,x,z,lift),b=vertex(i+1,x,z,lift),c=vertex(i+2,x,z,lift);
          assert.ok(b.sub(a).cross(c.sub(a)).dot(eye.clone().sub(a))<=0);
        }
        assert.equal(j,count);
      }
    }
  }
});

test("garden filtering retains triangle order and keeps both sides of a mixed growth field",()=>{
  const positions=new Float32Array(15*3),motion=new Float32Array(positions.length);
  const select=gardenFaces(T,positions,motion,[[3,6,0,0,0,1],[9,12,0,0,0,-2]]);
  const field=new Uint8Array(4*4*4),out=new Uint32Array(15);
  const draw=()=>Array.from(out.subarray(0,select(out,field,4,null)));
  const all=Array.from({length:15},(_,i)=>i);
  assert.deepEqual(draw(),all.filter(i=>i<3||i>=6));
  const prior=field.slice();
  assert.equal(select(out,field,4,null,prior),12);
  field.fill(255);
  assert.equal(select(out,field,4,null,prior),15);
  assert.equal(select(out,prior,4,null,field),15);
  assert.deepEqual(draw(),all.filter(i=>i<9||i>=12));
  for(const corner of [5,6,9,10]){
    field.fill(0);field[corner*4]=255;
    assert.deepEqual(draw(),all);
  }
  for(const value of [81,128,174]){
    field.fill(value);assert.deepEqual(draw(),all);
  }
});

test("closed solids are drawn once facing out, thin sheets once from either side",()=>{
  const {index,starts}=outwardFaces([1,-1,0]);
  assert.deepEqual(Array.from(starts),[0,3,6,12]);
  assert.deepEqual(Array.from(index),[0,1,2, 3,5,4, 6,7,8, 6,8,7]);
});

test("the growth filter keeps the outward order and both copies of a sheet",()=>{
  const positions=new Float32Array(15*3),motion=new Float32Array(positions.length);
  const faces=outwardFaces([1,-1,0,0,1]),field=new Uint8Array(4*4*4),out=new Uint32Array(faces.index.length);
  const select=gardenFaces(T,positions,motion,[[3,6,0,0,0,1],[9,12,0,0,0,-2]],faces);
  const draw=()=>Array.from(out.subarray(0,select(out,field,4,null)));
  // Black ground hides the first grove, white ground the second.
  assert.deepEqual(draw(),[0,1,2, 6,7,8,6,8,7, 9,10,11,9,11,10, 12,13,14]);
  field.fill(255);
  assert.deepEqual(draw(),[0,1,2, 3,5,4, 6,7,8,6,8,7, 12,13,14]);
  field.fill(128);
  assert.deepEqual(draw(),Array.from(faces.index));
});

test("zoom culling includes wind, growth anchors and the last partial terrain chunk",()=>{
  const p=new Float32Array(390*3),motion=new Float32Array(p.length);
  for(let i=0;i<390;i++)p[i*3]=i<384?8:1.2;
  motion[384*3+1]=.06;
  const select=gardenFaces(T,p,motion,[[387,390,.5,0,0,1]]);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4());
  const out=new Uint32Array(390),field=new Uint8Array(4*4*4).fill(255);
  const count=select(out,field,4,frustum);
  assert.deepEqual(Array.from(out.subarray(0,count)),[384,385,386,387,388,389]);
  assert.equal(select(out,field,4,null),390);
});

test("board, close and macro views reach their own level from any starting zoom",()=>{
  for(const level of [0,1,2]){
    for(const overview of [1.075,1.158,1.158*1.183,1.615])assert.equal(stoneDetail(overview,level),0);
    assert.equal(stoneDetail(2.95,level),1);
    assert.equal(stoneDetail(5.71,level),2);
  }
});

test("small reversals at both zoom boundaries do not swap geometry",()=>{
  let level=0;
  const levels=[1.8,1.9,1.81,1.72,3.9,3.68,3.79,3.5,3.7,1.68,1.6,1.7].map(zoom=>
    level=stoneDetail(zoom,level));
  assert.deepEqual(levels,[0,1,1,1,2,2,2,1,1,1,0,0]);
});

test("shared stone profiles preserve the full-resolution silhouettes and flower symmetry",()=>{
  for(const flower of [false,true]){
    const triangles=[0,1,2].map(level=>{
      const {sides,rows}=stoneSegments(level,flower);
      if(flower)assert.equal(sides%8,0);
      return sides*rows*2;
    });
    assert.deepEqual(triangles,[1280,2560,flower?7168:5120]);
  }
});

test("calibration distinguishes queue delay from CPU work and ignores isolated spikes",()=>{
  const samples=(gap,work)=>Array.from({length:10},()=>({gap,work}));
  const quick=samples(16.6,6);
  quick[0]={gap:245,work:146};
  assert.equal(startingTier(quick),2);
  assert.equal(startingTier(samples(33,6)),1);
  assert.equal(startingTier(samples(42,5)),0);
  assert.equal(startingTier(samples(33,27)),0);
  assert.equal(startingTier([]),1);
});

test("automatic 3D resolution is bounded even when a presentation screen is scaled",()=>{
  for(const [w,h,d] of [[1366,768,1],[1920,1080,1.5],[3840,2160,2],[390,844,3]]){
    const ratios=[0,1,2].map(tier=>sceneScale(w,h,d,tier));
    assert.ok(ratios[0]<ratios[1]&&ratios[1]<ratios[2]);
    for(const [tier,ratio] of ratios.entries()){
      assert.ok(w*h*ratio*ratio<=[980000,1550000,2800000][tier]+1);
    }
  }
  assert.equal(sceneScale(1366,768,1,1),1);
});

test("a fast idle board cannot override a modest starting tier",()=>{
  const q=adaptiveQuality(1);
  for(let i=0;i<360;i++)q.sample(1000/30,4,30);
  assert.equal(q.tier,1);
  q.restart(0);
  for(let i=0;i<260;i++)q.sample(1000/30,4,30);
  assert.equal(q.tier,0);
  q.restart();
  assert.equal(q.tier,0);
  for(let i=0;i<420;i++)q.sample(1000/60,4,60);
  assert.equal(q.tier,1);
});

function testFrames(t){
  const frames=new Map(),page=new EventTarget();
  let id=0;
  const bindings={document:page,
    requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},
    cancelAnimationFrame:key=>frames.delete(key)};
  for(const [key,value] of Object.entries(bindings)){
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key]);
  }
  return {frames,page,tick(){
    const [key,fn]=frames.entries().next().value;
    frames.delete(key);fn();
  }};
}

test("the GPU probe excludes the first two frames and never fills the queue",async t=>{
  const {tick,frames}=testFrames(t);
  let draws=0,checks=0,releases=0;
  const gpu={TIMEOUT_EXPIRED:1,WAIT_FAILED:2,fenceSync:()=>({}),flush(){},
    clientWaitSync:()=>++checks%2?1:0,deleteSync:()=>releases++};
  const result=calibrate(gpu,()=>draws++,()=>true,()=>{});
  tick();tick();
  assert.equal(draws,1);
  for(let i=0;i<23;i++)tick();
  assert.equal(await result,2);
  assert.equal(draws,12);
  assert.equal(releases,12);
  assert.equal(frames.size,0);
});

test("probing ends safely on tab switch, failed draw, context change or absent sync APIs",async t=>{
  const {tick,page,frames}=testFrames(t);
  let released=0;
  const gl={fenceSync:()=>({}),flush(){},clientWaitSync(){},deleteSync:()=>released++};
  const probe=calibrate(gl,()=>{},()=>true,()=>{});
  tick();page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(await probe,1);
  assert.equal(released,1);
  for(const valid of [true,false]){
    const aborted=calibrate({},()=>{throw Error("unavailable");},()=>valid,()=>{});
    tick();assert.equal(await aborted,1);
  }
  const fallback=calibrate({},()=>{},()=>true,()=>{});
  for(let i=0;i<13;i++)tick();
  assert.equal(await fallback,2);
  assert.equal(frames.size,0);
});

test("a device too slow to finish the probe starts at the lightest setting",async t=>{
  const {tick}=testFrames(t);
  t.mock.timers.enable({apis:["setTimeout"]});
  const gl={TIMEOUT_EXPIRED:1,WAIT_FAILED:2,fenceSync:()=>({}),flush(){},clientWaitSync:()=>1,deleteSync(){}};
  const probe=calibrate(gl,()=>{},()=>true,()=>{});
  tick();tick();
  t.mock.timers.tick(750);
  assert.equal(await probe,0);
  // No frame was ever offered, so there is nothing to judge the device by.
  const idle=calibrate(gl,()=>{},()=>true,()=>{});
  t.mock.timers.tick(750);
  assert.equal(await idle,1);
});

test("each light 3D level reports whether to go lighter, stay or go richer",async t=>{
  const {tick,page}=testFrames(t);
  t.mock.timers.enable({apis:["setTimeout"]});
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const run=async gap=>{
    const probe=recheck({},()=>{},()=>true,()=>{});
    for(let i=0;i<7;i++){tick();now+=gap;}
    return probe;
  };
  assert.equal(await run(16.7),1);
  assert.equal(await run(38),0);
  assert.equal(await run(50),-1);
  const stuck=recheck({fenceSync:()=>({}),flush(){},deleteSync(){},TIMEOUT_EXPIRED:1,clientWaitSync:()=>1},()=>{},()=>true,()=>{});
  tick();tick();t.mock.timers.tick(1300);
  assert.equal(await stuck,-1);
  const hidden=recheck({},()=>{},()=>true,()=>{});
  tick();page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(await hidden,0);
});

test("2D is asked for only after every 3D level stays under five frames a second",()=>{
  for(const gap of [220,350,700,1100]){
    const q=adaptiveQuality(1,-2),visited=new Set([1]);
    let elapsed=0;
    while(!q.overwhelmed&&elapsed<30000){q.sample(gap,5,30);visited.add(q.tier);elapsed+=gap;}
    assert.deepEqual([...visited],[1,0,-1,-2]);assert.ok(q.overwhelmed&&elapsed>=12000&&elapsed<24000);
    q.reset();assert.equal(q.overwhelmed,false);
  }
  // Six to twenty frames a second is slow, but it is still 3D.
  for(const gap of [160,100,50]){
    const q=adaptiveQuality(-1,-2);
    for(let i=0;i<900;i++){q.sample(gap,5,30);assert.equal(q.overwhelmed,false);}
    assert.equal(q.tier,-2);
  }
  const q=adaptiveQuality(2);
  for(let k=0;k<6;k++){
    q.sample(900,5,30);q.sample(700,5,30);
    for(let i=0;i<90;i++)q.sample(1000/30,5,30);
  }
  assert.equal(q.tier,2);assert.equal(q.overwhelmed,false);
});

test("a GPU that was busy at startup climbs back, while an emulated one stays light",()=>{
  const steady=(q,seconds)=>{for(let i=0;i<seconds*30;i++)q.sample(1000/30,4,30);};
  const real=adaptiveQuality(1,-2);real.restart(-2,0);steady(real,16);
  assert.equal(real.tier,0);
  const emulated=adaptiveQuality(1,-2);emulated.restart(-1);steady(emulated,60);
  assert.equal(emulated.tier,-1);
});

test("a level that cannot hold is retried less and less often",()=>{
  const q=adaptiveQuality(1,-2);q.restart(-1);
  const waits=[];
  for(let round=0;round<4;round++){
    while(q.tier>-2)q.sample(55,4,30);
    let wait=0;
    while(q.tier<-1){q.sample(1000/30,4,30);wait+=1000/30;}
    waits.push(wait);
  }
  for(let i=1;i<waits.length;i++)assert.ok(waits[i]>waits[i-1]*1.7,waits.join());
});

test("light 3D levels draw fewer pixels than the normal ones on every screen",()=>{
  for(const [w,h,d] of [[1366,691,1],[1920,1003,1],[3840,2060,2],[390,700,3]]){
    const ratios=[-2,-1,0].map(tier=>sceneScale(w,h,d,tier));
    assert.ok(ratios[0]<ratios[1]&&ratios[1]<ratios[2],ratios.join());
    assert.ok(w*h*ratios[0]**2<=240001&&w*h*ratios[1]**2<=430001);
  }
});

test("the processor-drawn board stays inside a smaller pixel budget",()=>{
  for(const [w,h,d] of [[1366,691,1],[1920,1003,1],[3840,2060,2],[390,700,3]]){
    const ratios=[0,1,2].map(tier=>canvasScale(w,h,d,tier));
    assert.ok(ratios[0]<ratios[1]&&ratios[1]<=ratios[2]);
    for(const [tier,ratio] of ratios.entries())
      assert.ok(w*h*ratio*ratio<=[640000,1150000,2304000][tier]+1);
  }
  assert.equal(canvasScale(1366,691,1,1),1);
});

test("new devices use automatic quality without overriding an existing manual choice",()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const saves=library(go,storage);
  assert.equal(saves.prefs.quality,"auto");
  for(const quality of ["auto","low","medium","high"]){
    saves.preferences({quality});
    assert.equal(library(go,storage).prefs.quality,quality);
  }
});
