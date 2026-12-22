const test=require("node:test");
const assert=require("node:assert/strict");
const {filmClock,bounded,scale,emulates}=require("../js/runtime.js");
const {create}=require("../js/preparation.js");
const Shell=require("../js/shell.js");
const Go=require("../js/go.js");

test("a silent or disconnected film advances from the current shot",()=>{
  const advance=filmClock();
  let elapsed=advance(0,.015,1.22);
  assert.equal(elapsed,1.22);
  for(const pos of [null,undefined,NaN,Infinity,-30])elapsed=advance(elapsed,.02,pos);
  assert.ok(Math.abs(elapsed-1.32)<1e-7);
  assert.ok(advance(elapsed,.02,.1)>elapsed);
});

test("short audio clock quantisation preserves sync but a stopped driver cannot trap either film",()=>{
  for(const length of [5,7.01]){
    const advance=filmClock();
    let t=0;
    for(let i=0;i<6;i++)t=advance(t,.016,0);
    assert.equal(t,0);
    t=advance(t,.016,.1);
    assert.equal(t,.1);
    for(let i=0;i<60*(length+.3);i++)t=advance(t,1/60,.1);
    assert.ok(t>=length);
  }
});

test("film time never rewinds and tab gaps do not skip the rest of a shot",()=>{
  const advance=filmClock();
  assert.equal(advance(1,.016,.97),1);
  assert.equal(advance(1,70,null),1.22);
  assert.equal(advance(1,-.2,null),1);
  assert.equal(advance(1.22,.016,1.25),1.25);
});

test("a late completion cannot invoke a fallback twice",async()=>{
  let finish,count=0;
  const pending=new Promise(resolve=>{finish=resolve;});
  assert.equal(await bounded(pending,6,()=>count++),false);
  finish();await Promise.resolve();
  assert.equal(count,1);
  assert.equal(await bounded(Promise.resolve(),20,()=>count++),true);
  assert.equal(await bounded(Promise.reject(Error("unavailable")),20,()=>count++),false);
  assert.equal(count,2);
  assert.equal(bounded(null,1),null);
});

test("losing a WebGL context while compiling releases waiters and cancels later GPU work",async()=>{
  let queries=0,ready=0;
  const gpu={
    extensions:{has:()=>true},getRenderTarget:()=>null,info:{programs:[]},
    compile(){this.info.programs.push({isReady:()=>{queries++;return false},getUniforms:()=>assert.fail()});},
    setDrawingBufferSize(){assert.fail("no buffer resize on lost context")}
  };
  const prep=create(gpu,{},()=>ready++);
  const work=prep.prepare("board",[[{}]]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(queries>0);
  prep.abandon();const last=queries;
  prep.resize(999,900,2);prep.abandon();
  await work;
  assert.equal(last,queries);assert.equal(ready,0);
  assert.deepEqual(prep.ready,{menu:true,board:true,ending:true});
});

test("a stalled renderer can switch over even when its pending promise never settles",async()=>{
  const gpu={extensions:{has:()=>true},getRenderTarget:()=>null,info:{programs:[]},compile:()=>new Promise(()=>{})};
  const prep=create(gpu,{},()=>assert.fail());
  const work=prep.prepare("menu",[[{}]]);
  prep.abandon();await work;
  assert.equal(prep.ready.board,true);
});

test("ordinary sizes retain resolution while very large surfaces stay inside the pixel budget",()=>{
  assert.equal(scale(390,844,1.6),1.6);
  for(const [w,h] of [[3840,2160],[16000,400],[420,18000],[9000,9000]]){
    const ratio=scale(w,h,2);
    assert.ok(ratio>0&&Math.max(w,h)*ratio<=4096);
    assert.ok(w*h*ratio*ratio<=8388608.001);
  }
});

test("software rasterisers are recognised while real graphics chips keep 3D",()=>{
  const gl=(plain,unmasked)=>({RENDERER:1,getParameter:key=>key===1?plain:unmasked,
    getExtension:()=>unmasked?{UNMASKED_RENDERER_WEBGL:2}:null});
  for(const name of [
    "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
    "ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "llvmpipe (LLVM 15.0.7, 256 bits)","Apple Software Renderer"
  ]){
    assert.equal(emulates(gl("WebKit WebGL",name)),true);
    assert.equal(emulates(gl(name)),true);
  }
  for(const name of [
    "ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164E) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "Apple GPU","Mali-G57","Adreno (TM) 640"
  ])assert.equal(emulates(gl("WebKit WebGL",name)),false);
  assert.equal(emulates(gl("WebKit WebGL")),false);
  assert.equal(emulates({getParameter(){throw Error("lost")}}),false);
});

test("blocked storage retains a playable in-memory match without claiming it was persisted",()=>{
  const saves=Shell.library(Go,{getItem(){throw Error("blocked")},setItem(){throw Error("full")}});
  const s={modelContent:{qi:"qi-journey",mode:"play"},privateContent:{moves:["D4","E5"]}};
  assert.equal(saves.keep(s),false);assert.equal(saves.persisted,false);
  assert.deepEqual(saves.game.board,{D4:"B",E5:"W"});
});

test("corrupt display and audio settings do not disable essential controls",()=>{
  const saves=Shell.library(Go,{getItem(k){return k.endsWith(".options")?
    JSON.stringify({sound:{},motion:"no",quality:[],effects:-200}):"not json";}});
  assert.equal(saves.prefs.sound,true);
  assert.equal(saves.prefs.motion,true);assert.equal(saves.prefs.quality,"auto");
  assert.equal(saves.prefs.effects,80);assert.equal(saves.game,null);
});